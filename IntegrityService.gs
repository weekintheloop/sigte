/**
 * IntegrityService.gs
 * Minimal but robust IntegrityService implementation to validate basic data integrity
 * across SIG-TE sheets. Designed to be tolerant to varying sheet headers and to
 * return a consistent shape expected by tests and reporting code.
 *
 * Responsibilities:
 *  - check(): run lightweight integrity checks (presence of sheets, duplicate keys heuristic)
 *  - calculateCriticality(results): return severity string based on detected problems
 *  - formatProblems(problems, categoria): format a problems summary for reports
 *
 * This implementation prefers to use SchemaService and DataService when available,
 * but falls back to safe defaults and non-throwing behavior when dependencies are missing.
 */

var IntegrityService = IntegrityService || (function () {

  // Sheets that are not essential for core functionality and can be ignored during integrity checks.
  const OPTIONAL_SHEETS = [
    // AI Sheets
    'AI_Predictions', 'AI_Anomaly_Detection', 'AI_Route_Optimization', 'AI_Student_Risk_Analysis',
    'AI_Maintenance_Prediction', 'AI_Behavior_Patterns', 'AI_Performance_Correlation', 'AI_Weather_Impact',
    'AI_Training_Data', 'AI_Model_Performance',
    // Advanced Monitoring Sheets
    'Real_Time_Tracking', 'GPS_Coordinates', 'Speed_Monitoring', 'Fuel_Efficiency', 'Driver_Performance',
    'Vehicle_Diagnostics', 'Route_Efficiency', 'Student_Boarding_Times', 'Weather_Conditions', 'Traffic_Analysis',
    'Safety_Metrics', 'Environmental_Impact',
    // Quality Management Sheets
    'Quality_Indicators', 'Customer_Satisfaction', 'Service_Level_Agreements', 'Compliance_Audits',
    'Risk_Assessment', 'Continuous_Improvement', 'Benchmarking', 'Performance_KPIs',
    // System & Security Sheets
    'Logs', 'Auditoria_Logins', 'Permissões_Sistema', 'Backup_Status', 'Security_Events',
    // Legacy Sheets
    'Backup', 'ConfiguraçãoSistema', 'Intervenções'
  ];

  // Helper: safe logger
  function _log(level, msg, meta) {
    try {
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent(level || 'INFO', 'IntegrityService', msg, meta || {});
      } else if (typeof console !== 'undefined') {
        if (level === 'ERROR') console.error('[IntegrityService] ' + msg, meta || {});
        else if (level === 'WARN') console.warn('[IntegrityService] ' + msg, meta || {});
        else console.log('[IntegrityService] ' + msg, meta || {});
      }
    } catch (e) { /* swallow */ }
  }

  /**
   * Run integrity checks across sheets.
   * Returns an object with { success: boolean, data: { sheetsChecked, problems: {...} } }
   */
  function check(options) {
    options = options || {};
    var result = {
      success: true,
      timestamp: new Date().toISOString(),
      data: {
        sheetsChecked: [],
        problems: {
          duplicates: [],
          missingRequiredHeaders: [],
          orphanReferences: [],
          other: []
        }
      }
    };

    try {
      // Get sheet definitions from SchemaService if available
      var sheets = [];
      if (typeof SchemaService !== 'undefined' && typeof SchemaService.getAllSheetData === 'function') {
        try {
          sheets = SchemaService.getAllSheetData().map(s => ({ key: s.sheetKey, name: s.sheetName, headers: s.headers }));
        } catch (e) {
          _log('WARN', 'SchemaService.getAllSheetData failed, falling back to SchemaService.SHEET_NAMES', { error: e && e.message });
        }
      }

      // If SchemaService not available or returned empty, build minimal fallback
      if (!sheets || sheets.length === 0) {
        try {
          if (typeof SchemaService !== 'undefined' && SchemaService.SHEET_NAMES && SchemaService.SHEET_HEADERS) {
            sheets = Object.keys(SchemaService.SHEET_NAMES).map(k => ({ key: k, name: SchemaService.SHEET_NAMES[k], headers: SchemaService.SHEET_HEADERS[k] || [] }));
          }
        } catch (e) { /* ignore */ }
      }

      // If no schema information, attempt to read from spreadsheet (best-effort)
      if ((!sheets || sheets.length === 0) && typeof SpreadsheetApp !== 'undefined' && typeof CONFIG !== 'undefined' && CONFIG && CONFIG.SPREADSHEET_ID) {
        try {
          var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
          var allSheets = ss.getSheets();
          sheets = allSheets.map(function(s) {
            var name = s.getName();
            var lastCol = Math.max(1, s.getLastColumn());
            var headers = [];
            try {
              var vals = s.getRange(1,1,1,lastCol).getValues();
              headers = vals && vals[0] ? vals[0].map(h => (h === null || typeof h === 'undefined' ? '' : String(h).trim())) : [];
            } catch (e) {
              headers = [];
            }
            return { key: name, name: name, headers: headers };
          });
        } catch (e) {
          _log('WARN', 'Unable to read spreadsheet for integrity checks', { error: e && e.message });
        }
      }

      // Record checked sheets
            // Filter out optional sheets before performing checks
      const sheetsToProcess = sheets.filter(s => OPTIONAL_SHEETS.indexOf(s.name) === -1);
      result.data.sheetsChecked = sheetsToProcess.map(s => s.name);

      // Use DataService to fetch rows for heuristics if available
      var dataServiceAvailable = (typeof DataService !== 'undefined' && (typeof DataService.getEntityData === 'function' || typeof DataService.getByEntity === 'function'));
      var fetchRows = function(sheetName, maxRows) {
        maxRows = maxRows || 200;
        try {
          if (dataServiceAvailable) {
            if (typeof DataService.getEntityData === 'function') {
              var resp = DataService.getEntityData(sheetName, { limit: maxRows });
              if (resp && resp.success && Array.isArray(resp.data)) return resp.data;
              if (Array.isArray(resp)) return resp;
            }
            if (typeof DataService.getByEntity === 'function') {
              var r2 = DataService.getByEntity(sheetName, { limit: maxRows });
              if (r2 && r2.success && Array.isArray(r2.data)) return r2.data;
              if (Array.isArray(r2)) return r2;
            }
          } else if (typeof SpreadsheetApp !== 'undefined' && typeof CONFIG !== 'undefined' && CONFIG && CONFIG.SPREADSHEET_ID) {
            var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
            var sheet = ss.getSheetByName(sheetName);
            if (sheet) {
              var lastRow = Math.min(201, Math.max(1, sheet.getLastRow()));
              var lastCol = Math.max(1, sheet.getLastColumn());
              var values = sheet.getRange(2, 1, Math.max(0, lastRow-1), lastCol).getValues();
              var hdrs = sheet.getRange(1,1,1,lastCol).getValues()[0] || [];
              return values.map(function(r) {
                var obj = {};
                for (var i=0;i<hdrs.length;i++) {
                  if (hdrs[i]) obj[String(hdrs[i]).trim()] = r[i];
                }
                return obj;
              });
            }
          }
        } catch (e) {
          _log('WARN', 'fetchRows failed for ' + sheetName, { error: e && e.message });
        }
        return [];
      };

      // Heuristic checks per sheet
            sheetsToProcess.forEach(function(sheet) {
        try {
          var rows = fetchRows(sheet.name, 200);
          // Duplicate detection: if there is an ID-like header, check duplicates
          var idCandidates = sheet.headers.filter(h => /id|ra|registro|numero/i.test(h)).slice(0,2);
          if (idCandidates.length > 0 && rows && rows.length > 0) {
            idCandidates.forEach(function(idField) {
              var seen = Object.create(null);
              rows.forEach(function(r, idx) {
                try {
                  var val = r && (r[idField] !== undefined ? r[idField] : r[idField.toLowerCase()]);
                  if (val !== undefined && val !== null && val !== '') {
                    var key = String(val);
                    if (seen[key]) {
                      // record duplicate
                      result.data.problems.duplicates.push({
                        sheet: sheet.name,
                        field: idField,
                        value: key,
                        firstRow: seen[key],
                        duplicateRow: idx + 2
                      });
                    } else {
                      seen[key] = idx + 2;
                    }
                  }
                } catch (e) { /* ignore individual row parsing errors */ }
              });
            });
          }

          // Missing required headers heuristic: if schema exists, compare
          if (typeof SchemaService !== 'undefined' && SchemaService.getSchema) {
            // map entity name -> try to find matching entity in SchemaService
            try {
              var matchedEntity = null;
              // If sheet.key corresponds to a key in SchemaService.SHEET_NAMES, find entity
              Object.keys(SchemaService.ENTITY_TO_SHEET || {}).forEach(function(entity) {
                var mapped = SchemaService.ENTITY_TO_SHEET[entity];
                if (!matchedEntity) {
                  // mapped may be a human-readable name or a key
                  var possibleName = mapped;
                  if (SchemaService.SHEET_NAMES && SchemaService.SHEET_NAMES[possibleName]) possibleName = SchemaService.SHEET_NAMES[possibleName];
                  if (possibleName && String(possibleName).toLowerCase() === String(sheet.name).toLowerCase()) {
                    matchedEntity = entity;
                  }
                }
              });

              if (matchedEntity) {
                var schema = SchemaService.getSchema(matchedEntity) || {};
                var requiredFields = Object.keys(schema).filter(function(k) { return schema[k] && schema[k].required; }).map(function(k) { return (SchemaService.FIELD_ALIASES && SchemaService.FIELD_ALIASES[matchedEntity] && SchemaService.FIELD_ALIASES[matchedEntity][k]) || k; });
                var missing = requiredFields.filter(function(f) { return sheet.headers.indexOf(f) === -1; });
                if (missing && missing.length > 0) {
                  result.data.problems.missingRequiredHeaders.push({ sheet: sheet.name, missing: missing });
                }
              }
            } catch (e) {
              _log('WARN', 'Schema-based missing header check failed for ' + sheet.name, { error: e && e.message });
            }
          }

        } catch (e) {
          result.data.problems.other.push({ sheet: sheet.name, error: String(e && e.message) });
        }
      });

      // Final success heuristic: success = true if no critical problems found
      var criticalCount = (result.data.problems.duplicates && result.data.problems.duplicates.length) + (result.data.problems.missingRequiredHeaders && result.data.problems.missingRequiredHeaders.length);
      result.success = criticalCount === 0;
      return result;
    } catch (err) {
      _log('ERROR', 'IntegrityService.check failed', { error: err && err.message });
      return { success: false, error: String(err) };
    }
  }

  /**
   * Calculate criticality string for a set of results
   * returns one of: 'LOW','MEDIUM','HIGH','CRITICAL'
   */
  function calculateCriticality(results) {
    try {
      if (!results || !results.data || !results.data.problems) return 'LOW';
      var problems = results.data.problems;
      var score = 0;
      score += (problems.duplicates || []).length * 3;
      score += (problems.missingRequiredHeaders || []).length * 4;
      score += (problems.orphanReferences || []).length * 2;
      score += (problems.other || []).length * 1;
      if (score === 0) return 'LOW';
      if (score <= 3) return 'MEDIUM';
      if (score <= 10) return 'HIGH';
      return 'CRITICAL';
    } catch (e) {
      return 'MEDIUM';
    }
  }

  /**
   * Format problems into a report structure
   */
  function formatProblems(problems, categoria) {
    try {
      categoria = categoria || 'Integrity';
      var total = 0;
      var criticos = 0;
      var items = [];
      if (!problems) problems = {};
      Object.keys(problems).forEach(function(key) {
        var arr = problems[key] || [];
        total += arr.length;
        arr.forEach(function(p) {
          var severity = (key === 'duplicates' || key === 'missingRequiredHeaders') ? 'CRITICO' : 'WARN';
          if (severity === 'CRITICO') criticos++;
          items.push(Object.assign({ tipo: key, severidade: severity }, p));
        });
      });
      return { categoria: categoria, total: total, criticos: criticos, items: items };
    } catch (e) {
      return { categoria: categoria, total: 0, criticos: 0, items: [], error: String(e) };
    }
  }

  return {
    check: check,
    calculateCriticality: calculateCriticality,
    formatProblems: formatProblems
  };

})();
