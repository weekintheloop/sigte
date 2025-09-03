/**
 * LegacyHelpers.gs
 * Backwards-compatible helper functions expected by older test suites and legacy callers.
 * Provide safe wrappers that delegate to modern services when available.
 */

function createMissingSheetsAndSyncForms() {
  try {
    // Prefer modern FormInitializationService implementation
    if (typeof FormInitializationService !== 'undefined') {
      if (typeof FormInitializationService.createMissingSheetsAndSyncForms === 'function') {
        return FormInitializationService.createMissingSheetsAndSyncForms();
      }
      if (typeof FormInitializationService.createMissingSheets === 'function') {
        // older method name fallback
        return FormInitializationService.createMissingSheets();
      }
    }

    // Fallback to CreateMissingSheets module if present
    if (typeof CreateMissingSheets !== 'undefined') {
      if (typeof CreateMissingSheets.createMissingSheetsAndSyncForms === 'function') {
        return CreateMissingSheets.createMissingSheetsAndSyncForms();
      }
      if (typeof CreateMissingSheets.run === 'function') {
        return CreateMissingSheets.run();
      }
    }

    // Try other common legacy function names
    var candidates = ['syncFormsWithSheets', 'syncForms', 'createSheetsAndForms', 'createMissingSheets'];
    for (var i = 0; i < candidates.length; i++) {
      var fn = candidates[i];
      if (typeof this[fn] === 'function') {
        return this[fn]();
      }
      if (typeof globalThis !== 'undefined' && typeof globalThis[fn] === 'function') {
        return globalThis[fn]();
      }
    }

    // If nothing found, log and return a safe failure object
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('WARN', 'LegacyHelpers.createMissingSheetsAndSyncForms', 'No implementation found to create/migrate sheets/forms');
    } else if (typeof console !== 'undefined' && console.warn) {
      console.warn('LegacyHelpers.createMissingSheetsAndSyncForms: No implementation found to create/migrate sheets/forms');
    }

    return { success: false, error: 'No implementation available for createMissingSheetsAndSyncForms' };
  } catch (e) {
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('ERROR', 'LegacyHelpers.createMissingSheetsAndSyncForms', e && e.message ? e.message : String(e), { stack: e && e.stack ? e.stack : null });
    } else if (typeof console !== 'undefined' && console.error) {
      console.error('LegacyHelpers.createMissingSheetsAndSyncForms error:', e);
    }
    return { success: false, error: String(e) };
  }
}

// Ensure global exposure for environments that expect the function as a property
try {
  if (typeof globalThis !== 'undefined') {
    globalThis.createMissingSheetsAndSyncForms = createMissingSheetsAndSyncForms;
  } else if (typeof this !== 'undefined') {
    this.createMissingSheetsAndSyncForms = createMissingSheetsAndSyncForms;
  }
} catch (e) {
  // ignore
}
