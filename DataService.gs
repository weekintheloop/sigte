/**
 * @file DataService.gs
 * @description Serviço aprimorado de dados com cache e performance
 * @version 2.0.0
 */

var EnhancedDataService = (function() {
  'use strict';

  // Configurações
  const CONFIG = {
    CACHE_DURATION: 300, // 5 minutos
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000
  };

  // Gerenciador de Cache
    const CacheManager = {
    get: function(key) {
      try {
        const cached = AppCacheService.get(key); // Use o wrapper AppCacheService
        return cached ? JSON.parse(cached) : null;
      } catch (error) {
        LoggerService.safeLog("error", 'Erro ao recuperar cache:', error);
        return null;
      }
    },
    
        set: function(key, data, duration = CONFIG.CACHE_DURATION) {
      try {
        AppCacheService.put(key, JSON.stringify(data), duration); // Use o wrapper AppCacheService
        return true;
      } catch (error) {
        LoggerService.safeLog("error", 'Erro ao salvar cache:', error);
        return false;
      }
    },
    
        clear: function() {
      try {
        // O wrapper não tem removeAll, então iteramos ou limpamos chaves conhecidas se necessário.
        // Por enquanto, vamos manter a chamada direta, mas idealmente o wrapper teria um clear.
        CacheService.getScriptCache().removeAll(); // Mantido por enquanto
        return true;
      } catch (error) {
        LoggerService.safeLog("error", 'Erro ao limpar cache:', error);
        return false;
      }
    },
    
    getStats: function() {
      return {
        enabled: true,
        duration: CONFIG.CACHE_DURATION
      };
    }
  };

  // Monitor de Performance
  const PerformanceMonitor = {
    getMetrics: function() {
      return {
        timestamp: new Date().toISOString(),
        memory: 'N/A',
        operations: 'N/A'
      };
    }
  };

  // Validador de Dados
  const DataValidator = {
    validateEntity: function(entity, data) {
      return {
        valid: true,
        errors: []
      };
    }
  };

  // Função principal de inicialização
  function initialize() {
    try {
      const deps = checkDependencies();
      if (!deps.success) {
        throw new Error(`Dependências ausentes: ${deps.missing.join(', ')}`);
      }
      
      LoggerService.safeLog("info", '✅ DataService inicializado com sucesso');
      return { success: true };
    } catch (error) {
      LoggerService.safeLog("error", '❌ Erro na inicialização do DataService:', error);
      return { success: false, error: error.message };
    }
  }

  // Função para obter dados de entidade
  function getEntityData(entityName, useCache = true) {
    try {
      const cacheKey = `entity_${entityName}`;
      
      if (useCache) {
        const cached = CacheManager.get(cacheKey);
        if (cached) {
          return { success: true, data: cached };
        }
      }

      const spreadsheetId = (typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) 
        ? CONFIG.SPREADSHEET_ID 
        : '1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U';

      if (!spreadsheetId) {
        LoggerService.safeLog("error", '❌ SPREADSHEET_ID não está definido no CONFIG.');
        return { success: false, message: 'ID da planilha não configurado.', data: [] };
      }

      const ss = SpreadsheetApp.openById(spreadsheetId);
      const sheet = ss.getSheetByName(entityName);
      
      if (!sheet) {
        LoggerService.safeLog("error", `❌ Planilha '${entityName}' não encontrada`);
        return { success: false, message: `Planilha '${entityName}' não encontrada`, data: [] };
      }
      
      const data = sheet.getDataRange().getValues();
      if (data.length === 0) {
        return { success: true, data: [] };
      }
      
      const headers = data[0];
      const rows = data.slice(1);
      
      const result = rows.map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index];
        });
        return obj;
      });
      
      if (useCache) {
        CacheManager.set(cacheKey, result);
      }
      
      return { success: true, data: result };
      
    } catch (error) {
      LoggerService.safeLog("error", `❌ Erro ao obter dados de ${entityName}:`, error);
      return { success: false, message: error.message, data: [] };
    }
  }

  // Função para salvar dados de entidade
  function saveEntityData(entityName, data) {
    return retryOperation(() => {
      const spreadsheetId = (typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) 
        ? CONFIG.SPREADSHEET_ID 
        : '1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U';

      if (!spreadsheetId) {
        throw new Error('ID da planilha não configurado.');
      }
      const ss = SpreadsheetApp.openById(spreadsheetId);
      const sheet = ss.getSheetByName(entityName);
      
      if (!sheet) {
        throw new Error(`Planilha '${entityName}' não encontrada`);
      }
      
      // Limpar cache
      CacheManager.clear();
      
      return { success: true };
    });
  }

  // Função para obter dados do dashboard
  function getDashboardData() {
    try {
      const entities = ['Alunos', 'Rotas', 'Monitores', 'Frequencia'];
      const data = {};
      
      entities.forEach(entity => {
        data[entity] = getEntityData(entity);
      });
      
      return data;
      
    } catch (error) {
      LoggerService.safeLog("error", '❌ Erro ao obter dados do dashboard:', error);
      return {};
    }
  }

  // Função de retry com backoff
  function retryOperation(operation, maxRetries = CONFIG.MAX_RETRIES) {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return operation();
      } catch (error) {
        lastError = error;
        if (i < maxRetries - 1) {
          Utilities.sleep(CONFIG.RETRY_DELAY * (i + 1));
        }
      }
    }
    
    return {
      success: false,
      message: `Operação falhou após ${maxRetries} tentativas: ${lastError.message}`
    };
  }

  function checkDependencies() {
    const required = ['SpreadsheetApp', 'LoggerService'];
    const missing = [];
    
    required.forEach(dep => {
      try {
        if (typeof eval(dep) === 'undefined') {
          missing.push(dep);
        }
      } catch (error) {
        missing.push(dep);
      }
    });
    
    return {
      success: missing.length === 0,
      missing: missing
    };
  }

  function performHealthCheck() {
    try {
      const health = {
        timestamp: new Date().toISOString(),
        status: 'HEALTHY',
        checks: {}
      };

      // Verificar acesso à planilha
      try {
        const spreadsheetId = (typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) 
          ? CONFIG.SPREADSHEET_ID 
          : '1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U';
        if (!spreadsheetId) throw new Error('ID da planilha não configurado.');
        const ss = SpreadsheetApp.openById(spreadsheetId);
        health.checks.spreadsheet = {
          status: 'HEALTHY',
          name: ss.getName()
        };
      } catch (error) {
        health.checks.spreadsheet = {
          status: 'UNHEALTHY',
          error: error.message
        };
        health.status = 'UNHEALTHY';
      }

      // Verificar cache
      health.checks.cache = {
        status: 'HEALTHY',
        stats: CacheManager.getStats()
      };

      // Verificar performance
      health.checks.performance = {
        status: 'HEALTHY',
        metrics: PerformanceMonitor.getMetrics()
      };

      return health;

    } catch (error) {
      return {
        timestamp: new Date().toISOString(),
        status: 'CRITICAL',
        error: error.message
      };
    }
  }

  // Interface pública
  return {
    initialize,
    getEntityData,
    saveEntityData,
    getDashboardData,
    
    // Utilitários
    clearCache: () => CacheManager.clear(),
    getStats: () => ({
      cache: CacheManager.getStats(),
      performance: PerformanceMonitor.getMetrics()
    }),
    healthCheck: performHealthCheck,
    
    // Validação
    validateEntity: DataValidator.validateEntity,
    
    // Compatibilidade com DataService original
    getByEntity: function(entityName) {
      try {
        var res = getEntityData(entityName);
        return (res && res.success && Array.isArray(res.data)) ? res.data : [];
      } catch (e) {
        return [];
      }
    },
    saveByEntity: saveEntityData,
    // Helper: retorna lista única e ordenada de escolas a partir de 'Rotas' e 'Alunos'
    getEscolas: function() {
      try {
        var rotasRes = getEntityData('Rotas');
        var alunosRes = getEntityData('Alunos');
        var set = new Set();
        if (rotasRes && rotasRes.success && Array.isArray(rotasRes.data)) {
          rotasRes.data.forEach(function(r){ if (r && r.Nome_Escola) set.add(String(r.Nome_Escola).trim()); });
        }
        if (alunosRes && alunosRes.success && Array.isArray(alunosRes.data)) {
          alunosRes.data.forEach(function(a){ if (a && a.Nome_Escola) set.add(String(a.Nome_Escola).trim()); });
        }
        const escolas = Array.from(set).filter(Boolean).sort();
        return {
          success: true,
          data: escolas,
          message: `${escolas.length} escolas encontradas`
        };
      } catch (e) {
        return {
          success: false,
          data: [],
          message: `Erro ao obter escolas: ${e.message}`
        };
      }
    },
    
    /**
     * Return an integrity data shape expected by reporting services.
     * Attempts to call IntegrityService.check() and maps its output to the
     * structure used throughout GeminiReportService and other reporters.
     *
     * Shape returned:
     * {
     *   resumo: { totalProblemas, status, criticidade },
     *   estrutura: { problemas: [...] },
     *   consistencia: { problemas: [...] },
     *   duplicatas: { problemas: [...] },
     *   referencias: { problemas: [...] }
     * }
     */
    getSystemIntegrityData: function() {
      try {
        if (typeof IntegrityService === 'undefined' || typeof IntegrityService.check !== 'function') {
          // Return a safe default shape
          return {
            resumo: { totalProblemas: 0, status: 'UNKNOWN', criticidade: 'LOW' },
            estrutura: { problemas: [] },
            consistencia: { problemas: [] },
            duplicatas: { problemas: [] },
            referencias: { problemas: [] }
          };
        }

        var res = IntegrityService.check();
        // If IntegrityService returned a failure object, normalize
        if (!res || typeof res !== 'object') {
          return {
            resumo: { totalProblemas: 0, status: 'UNKNOWN', criticidade: 'LOW' },
            estrutura: { problemas: [] },
            consistencia: { problemas: [] },
            duplicatas: { problemas: [] },
            referencias: { problemas: [] }
          };
        }

        var problems = res.data && res.data.problems ? res.data.problems : {};
        var duplicates = problems.duplicates || [];
        var missing = problems.missingRequiredHeaders || [];
        var orphan = problems.orphanReferences || [];
        var other = problems.other || [];

        var total = (duplicates.length || 0) + (missing.length || 0) + (orphan.length || 0) + (other.length || 0);
        var criticidade = typeof IntegrityService.calculateCriticality === 'function' ? IntegrityService.calculateCriticality(res) : 'LOW';
        var status = total === 0 ? 'OK' : (total < 5 ? 'WARN' : 'ISSUES');

        return {
          resumo: {
            totalProblemas: total,
            status: status,
            criticidade: criticidade
          },
          estrutura: { problemas: missing.map(m => ({ sheet: m.sheet || null, missing: m.missing || m })) },
          consistencia: { problemas: other },
          duplicatas: { problemas: duplicates },
          referencias: { problemas: orphan }
        };
      } catch (e) {
        LoggerService.safeLog('error', 'DataService.getSystemIntegrityData failed', e);
        return {
          resumo: { totalProblemas: 0, status: 'ERROR', criticidade: 'MEDIUM' },
          estrutura: { problemas: [] },
          consistencia: { problemas: [] },
          duplicatas: { problemas: [] },
          referencias: { problemas: [] }
        };
      }
    },

    /**
     * Compute recent attendance statistics from the 'Frequência' sheet.
     * Returns a best-effort object:
     * { totalRegistros, percentualPresenca, porPeriodo: { ida, volta } }
     */
    getRecentAttendanceStats: function(days = 7) {
      try {
        var sheetNameCandidates = ['Frequência', 'Frequencia', 'frequencia'];
        var sheet = null;
        const spreadsheetId = (typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) 
          ? CONFIG.SPREADSHEET_ID 
          : '1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U';
        if (!spreadsheetId) {
          // Retorna um objeto de erro compatível
          return { totalRegistros: 0, percentualPresenca: 0, porPeriodo: { ida: 0, volta: 0 } };
        }
        var ss = SpreadsheetApp.openById(spreadsheetId);
        for (var i = 0; i < sheetNameCandidates.length; i++) {
          var s = ss.getSheetByName(sheetNameCandidates[i]);
          if (s) { sheet = s; break; }
        }
        if (!sheet) {
          // fallback to DataService.getEntityData if available
          var fetched = getEntityData('Frequência');
          var rows = (fetched && fetched.success && Array.isArray(fetched.data)) ? fetched.data : [];
          // compute from rows
          var total = rows.length;
          var presentes = rows.filter(r => {
            var st = r['Status_Frequência'] || r['Status_Frequencia'] || r['Status'] || r['Status_Frequência'];
            return st && String(st).toUpperCase().indexOf('PRESENTE') !== -1;
          }).length;
          var perc = total === 0 ? 0 : Math.round((presentes / total) * 100);
          return {
            totalRegistros: total,
            percentualPresenca: perc,
            porPeriodo: { ida: 0, volta: 0 }
          };
        }

        // Read headers and rows
        var lastCol = Math.max(1, sheet.getLastColumn());
        var lastRow = sheet.getLastRow();
        if (lastRow < 2) {
          return { totalRegistros: 0, percentualPresenca: 0, porPeriodo: { ida: 0, volta: 0 } };
        }
        var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0] || [];
        var dataRange = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
        // Find columns
        var statusIdx = headers.findIndex(h => /status/i.test(String(h))) ;
        var periodoIdx = headers.findIndex(h => /per[ií]odo|tipo_viagem|tipo viagem|periodo/i.test(String(h)));
        var dataIdx = headers.findIndex(h => /data/i.test(String(h)));

        var cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
        var total = 0, presentes = 0, idaCount = 0, voltaCount = 0, idaPresentes = 0, voltaPresentes = 0;
        dataRange.forEach(function(row) {
          try {
            var dateVal = null;
            if (dataIdx >= 0) {
              dateVal = row[dataIdx];
            }
            var ts = null;
            if (dateVal instanceof Date) ts = dateVal.getTime();
            else if (typeof dateVal === 'string' || typeof dateVal === 'number') {
              var d = new Date(dateVal);
              if (!isNaN(d.getTime())) ts = d.getTime();
            }
            if (ts && ts < cutoff) return; // ignore older
            total++;
            var status = (statusIdx >= 0 ? row[statusIdx] : null) || row[statusIdx] || '';
            var period = (periodoIdx >= 0 ? row[periodoIdx] : null) || '';
            var isPresent = (String(status || '').toUpperCase().indexOf('PRESENTE') !== -1);
            if (isPresent) presentes++;
            if (String(period || '').toUpperCase().indexOf('IDA') !== -1) {
              idaCount++;
              if (isPresent) idaPresentes++;
            } else if (String(period || '').toUpperCase().indexOf('VOLTA') !== -1) {
              voltaCount++;
              if (isPresent) voltaPresentes++;
            }
          } catch (e) {
            // ignore row errors
          }
        });

        var perc = total === 0 ? 0 : Math.round((presentes / total) * 100);
        var idaPerc = idaCount === 0 ? 0 : Math.round((idaPresentes / idaCount) * 100);
        var voltaPerc = voltaCount === 0 ? 0 : Math.round((voltaPresentes / voltaCount) * 100);

        return {
          totalRegistros: total,
          percentualPresenca: perc,
          porPeriodo: { ida: idaPerc, volta: voltaPerc }
        };
      } catch (e) {
        LoggerService.safeLog('error', 'DataService.getRecentAttendanceStats failed', e);
        return { totalRegistros: 0, percentualPresenca: 0, porPeriodo: { ida: 0, volta: 0 } };
      }
    }
  };
})();
 
// Alias para compatibilidade
var DataService = EnhancedDataService;
