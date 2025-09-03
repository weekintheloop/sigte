/**
 * CompatibilityShims.gs
 * Shims integrados de compatibilidade e funcionalidades legadas.
 * Inclui funcionalidades do LegacyCompatibilityService.gs
 * @version 2.0.0
 */

/* LoggerService shim -> delegates to console if real LoggerService missing */
if (typeof globalThis.LoggerService === 'undefined') {
  globalThis.LoggerService = {
    logEvent(level, contextOrMessage, messageOrMeta, meta) {
      try {
        // Support both LoggerService.logEvent(level, message, meta) and (level, context, message, meta)
        let msg = messageOrMeta !== undefined ? messageOrMeta : contextOrMessage;
        let data = meta !== undefined ? meta : (messageOrMeta !== undefined ? meta : {});
        if (typeof console !== 'undefined' && typeof console.log === 'function') {
          console.log(`[${(level || 'INFO').toString().toUpperCase()}] ${String(msg)}`, data || {});
        }
      } catch (e) {
        // swallow
      }
    },
    safeLog(level, message, meta) {
      try {
        this.logEvent(level, message, meta);
      } catch (e) {}
    }
  };
}

/* CacheManager shim -> uses AppCacheService wrapper if available */
if (typeof globalThis.CacheManager === 'undefined') {
  globalThis.CacheManager = (function() {
    const hasAppCacheService = (typeof AppCacheService !== 'undefined');
    const scriptCache = null; // Will use AppCacheService methods directly

    function generateKey(key) {
      try {
        if (!key) return null;
        return 'cm:' + String(key);
      } catch (e) { return String(key); }
    }

    return {
      generateKey,
      get(key) {
        try {
          const k = generateKey(key);
          if (hasAppCacheService) {
            const v = AppCacheService.get(k);
            return v ? v : null;
          }
          return null;
        } catch (e) { return null; }
      },
      set(key, value, ttlSeconds) {
        try {
          const k = generateKey(key);
          if (hasAppCacheService) {
            AppCacheService.put(k, value, Math.max(60, Math.floor(ttlSeconds || 300)));
            return true;
          }
          return false;
        } catch (e) { return false; }
      },
      delete(key) {
        try {
          const k = generateKey(key);
          if (hasAppCacheService) {
            AppCacheService.remove(k);
            return true;
          }
          return false;
        } catch (e) { return false; }
      },
      clear() {
        // Not supported by CacheService safely; noop
        return false;
      },
      getStats() {
        return { supported: !!scriptCache };
      }
    };
  })();
}

/* PromptManager shim -> lightweight prompt utilities */
if (typeof globalThis.PromptManager === 'undefined') {
  globalThis.PromptManager = {
    validatePrompt(prompt) {
      try {
        if (!prompt || typeof prompt !== 'string') return { valid: false, reason: 'empty' };
        // Basic length check
        if (prompt.length > 4000) return { valid: false, reason: 'too_long' };
        return { valid: true };
      } catch (e) { return { valid: false, reason: String(e) }; }
    },
    optimizePrompt(prompt) {
      try {
        // Simple trimming optimization
        return prompt ? prompt.trim() : prompt;
      } catch (e) { return prompt; }
    },
    buildPrompt(templateName, params) {
      try {
        // If PromptService exists with templates, prefer it
        if (typeof PromptService !== 'undefined' && typeof PromptService.getAllPrompts === 'function') {
          const all = PromptService.getAllPrompts() || [];
          const t = all.find(p => p.id === templateName || p.name === templateName);
          if (t && t.template) {
            let out = t.template;
            Object.keys(params || {}).forEach(k => {
              out = out.split(`{${k}}`).join(String(params[k]));
            });
            return out;
          }
        }
        // Fallback: JSON stringify params + name
        return `${templateName}\n\n${JSON.stringify(params || {}, null, 2)}`;
      } catch (e) {
        return `${templateName}\n\n${String(e)}`;
      }
    }
  };
}

/* RateLimiter shim -> simple token-bucket / delay mechanism */
if (typeof globalThis.RateLimiter === 'undefined') {
  globalThis.RateLimiter = (function() {
    let lastCall = 0;
    const minInterval = 50; // ms between calls by default

    async function sleep(ms) {
      if (typeof Utilities !== 'undefined' && typeof Utilities.sleep === 'function') {
        try { Utilities.sleep(ms); return; } catch (e) {}
      }
      return new Promise(resolve => setTimeout(resolve, ms));
    }

    return {
      async waitForSlot(customMinInterval) {
        const interval = typeof customMinInterval === 'number' ? customMinInterval : minInterval;
        const now = Date.now();
        const elapsed = now - lastCall;
        if (elapsed < interval) {
          await sleep(interval - elapsed);
        }
        lastCall = Date.now();
      },
      sleep
    };
  })();
}

/* CacheService/CacheManager compatibility helpers already created above */

/* Safe global getter helper (for diagnostics) */
if (typeof globalThis.CompatibilityDiagnostics === 'undefined') {
  globalThis.CompatibilityDiagnostics = {
    isDefined(name) {
      try { return typeof globalThis[name] !== 'undefined'; } catch (e) { return false; }
    },
    listMissing(names) {
      return (names || []).filter(n => !this.isDefined(n));
    }
  };
}

/* === FUNCIONALIDADES INTEGRADAS DO LEGACYCOMPATIBILITYSERVICE === */

// CrudService shim integrado (do LegacyCompatibilityService.gs)
if (typeof globalThis.CrudService === 'undefined') {
  globalThis.CrudService = {
    create(entity, data, userInfo) {
      try {
        if (typeof AdvancedCrudService !== 'undefined' && typeof AdvancedCrudService.createOrUpdate === 'function') {
          return AdvancedCrudService.createOrUpdate(entity, data, userInfo);
        }
        return { success: false, message: 'AdvancedCrudService not available' };
      } catch (e) {
        return { success: false, message: String(e) };
      }
    },

    read(entity, id, options) {
      try {
        if (typeof DataService !== 'undefined' && typeof DataService.getEntityData === 'function') {
          const res = DataService.getEntityData(entity, options || {});
          if (res && res.success && Array.isArray(res.data)) {
            const idField = (AdvancedCrudService && typeof AdvancedCrudService._getIdFieldForEntity === 'function')
              ? AdvancedCrudService._getIdFieldForEntity(entity)
              : null;
            if (idField) {
              const found = res.data.find(item => item[idField] === id);
              return { success: !!found, data: found || null };
            }
          }
          return { success: false, message: 'Unable to locate record' };
        }
        return { success: false, message: 'DataService not available' };
      } catch (e) {
        return { success: false, message: String(e) };
      }
    },

    update(entity, id, data, userInfo) {
      try {
        if (typeof AdvancedCrudService !== 'undefined') {
          if (AdvancedCrudService._getIdFieldForEntity && !data) data = {};
          if (AdvancedCrudService._getIdFieldForEntity) {
            const idField = AdvancedCrudService._getIdFieldForEntity(entity);
            if (idField && !data[idField]) data[idField] = id;
          }
          if (typeof AdvancedCrudService.createOrUpdate === 'function') {
            return AdvancedCrudService.createOrUpdate(entity, data, userInfo);
          }
        }
        return { success: false, message: 'AdvancedCrudService not available' };
      } catch (e) {
        return { success: false, message: String(e) };
      }
    },

    delete(entity, id, userInfo) {
      try {
        if (typeof AdvancedCrudService !== 'undefined' && typeof AdvancedCrudService.devareWithValidation === 'function') {
          return AdvancedCrudService.devareWithValidation(entity, id, userInfo);
        }
        if (typeof AdvancedCrudService !== 'undefined' && typeof AdvancedCrudService.createOrUpdate === 'function') {
          const idField = AdvancedCrudService._getIdFieldForEntity ? AdvancedCrudService._getIdFieldForEntity(entity) : null;
          const payload = idField ? { [idField]: id, Status: 'INATIVO' } : { id: id, Status: 'INATIVO' };
          return AdvancedCrudService.createOrUpdate(entity, payload, userInfo);
        }
        return { success: false, message: 'Delete not available' };
      } catch (e) {
        return { success: false, message: String(e) };
      }
    },

    bulkOperation(entity, dataArray, options) {
      try {
        if (typeof AdvancedCrudService !== 'undefined' && typeof AdvancedCrudService.bulkOperation === 'function') {
          const operation = (options && options.operation) || 'create';
          return AdvancedCrudService.bulkOperation(entity, dataArray, operation, options && options.userInfo);
        }
        return { success: false, message: 'AdvancedCrudService.bulkOperation not available' };
      } catch (e) {
        return { success: false, message: String(e) };
      }
    }
  };

  // Expose also as plain global for older environments
  try {
    if (typeof this !== 'undefined' && typeof this.CrudService === 'undefined') {
      this.CrudService = globalThis.CrudService;
    }
  } catch (e) {}
}
