/**
 * @file DataManager.gs
 * @description Gerenciador de dados que atua como interface entre o frontend e o DataService
 * Fornece compatibilidade com as chamadas esperadas pelos testes
 */

var DataManager = (function() {
  'use strict';

  /**
   * Inicializa o DataManager
   */
  function initialize() {
    try {
      // Inicializar o DataService se necessário
      if (typeof DataService !== 'undefined' && DataService.initialize) {
        var result = DataService.initialize();
        if (!result.success) {
          throw new Error(result.message);
        }
      }
      
      LoggerService.logEvent('info', '[DataManager] Initialized successfully');
      return { success: true, message: 'DataManager initialized' };
      
    } catch (error) {
      LoggerService.logEvent('error', '[DataManager] Failed to initialize', {
        error: error.message,
        stack: error.stack
      });
      return { success: false, message: error.message };
    }
  }

  /**
   * Busca dados por entidade
   * @param {string} entity - Nome da entidade
   * @param {Object} options - Opções de filtro
   * @returns {Object} Resultado da busca
   */
  function getByEntity(entity, options = {}) {
    try {
      if (typeof DataService === 'undefined') {
        throw new Error('DataService not available');
      }
      
      return DataService.getEntityData(entity, options);
      
    } catch (error) {
      LoggerService.logEvent('error', `[DataManager] Error in getByEntity for ${entity}`, {
        error: error.message,
        stack: error.stack,
        options: options
      });
      return { 
        success: false, 
        message: error.message, 
        data: [] 
      };
    }
  }

  /**
   * Busca rotas por escola (compatibilidade com frontend)
   * @param {string} schoolName - Nome da escola
   * @returns {Object} Resultado da busca
   */
  function getRoutesBySchool(schoolName) {
    try {
      if (!schoolName) {
        return { success: false, message: 'Nome da escola é obrigatório', data: [] };
      }
      
      var result = getByEntity('rotas', { escola: schoolName });
      if (result.success) {
        LoggerService.logEvent('info', `[DataManager] Found ${result.data.length} routes for school: ${schoolName}`);
      }
      
      return result;
      
    } catch (error) {
      LoggerService.logEvent('error', `[DataManager] Error getting routes for school ${schoolName}`, {
        error: error.message,
        stack: error.stack
      });
      return { 
        success: false, 
        message: error.message, 
        data: [] 
      };
    }
  }

  /**
   * Busca dados do dashboard
   * @returns {Object} Dados do dashboard
   */
  function getDashboardData() {
    try {
      if (typeof DataService !== 'undefined' && DataService.getDashboardData) {
        return DataService.getDashboardData();
      }
      
      // Fallback básico
      return {
        success: true,
        data: {
          totalAlunos: 0,
          totalRotas: 0,
          totalMonitores: 0,
          totalOnibus: 0,
          onibusCriticos: 0,
          alunosPorEscola: {},
          onibusComOcupacao: []
        }
      };
      
    } catch (error) {
      LoggerService.logEvent('error', '[DataManager] Error getting dashboard data', {
        error: error.message,
        stack: error.stack
      });
      return { 
        success: false, 
        message: error.message 
      };
    }
  }

  /**
   * Valida dados de uma entidade
   * @param {string} entity - Nome da entidade
   * @param {Object} data - Dados para validar
   * @returns {Object} Resultado da validação
   */
  function validateEntity(entity, data) {
    try {
      if (typeof DataService !== 'undefined' && DataService.validateEntity) {
        return DataService.validateEntity(entity, data);
      }
      
      // Fallback básico
      return {
        isValid: true,
        errors: [],
        suggestions: [],
        fieldErrors: {}
      };
      
    } catch (error) {
      LoggerService.logEvent('error', `[DataManager] Error validating entity ${entity}`, {
        error: error.message,
        stack: error.stack
      });
      return {
        isValid: false,
        errors: [error.message],
        suggestions: [],
        fieldErrors: { general: error.message }
      };
    }
  }

  /**
   * Limpa o cache de dados
   * @param {string} pattern - Padrão para limpeza seletiva
   */
  function clearCache(pattern) {
    try {
      if (typeof DataService !== 'undefined' && DataService.clearCache) {
        var result = DataService.clearCache();
        if (result.success) {
            LoggerService.logEvent('info', '[DataManager] Cache cleared via DataService.');
        } else {
            LoggerService.logEvent('warn', '[DataManager] Failed to clear cache via DataService.', { message: result.message });
        }
      }
    } catch (error) {
      LoggerService.logEvent('error', '[DataManager] Error clearing cache', {
        error: error.message,
        stack: error.stack
      });
    }
  }

  /**
   * Funções integradas do ActionProcessor.gs
   */
  function createErrorResponse(message, code) {
    try {
      LoggerService.logEvent('ERROR', 'DataManager.createErrorResponse', message, { code: code || 'ERROR' });
    } catch (e) {
      // fallback silencioso
    }
    return { success: false, message: String(message), error: code || 'ERROR' };
  }

  function saveEntityData(entity, data) {
    try {
      if (!entity) return createErrorResponse('Parâmetro entity é obrigatório', 'VALIDATION_ERROR');
      if (typeof DataService !== 'undefined' && DataService.saveEntityData) {
        return DataService.saveEntityData(entity, data);
      }
      return createErrorResponse(`Salvamento da entidade '${entity}' não disponível`, 'SAVE_UNAVAILABLE');
    } catch (error) {
      return createErrorResponse(`Erro ao salvar entidade '${entity}': ${error && error.message ? error.message : error}`, 'SAVE_ERROR');
    }
  }

  function getSystemStatus() {
    try {
      const status = {
        timestamp: new Date().toISOString(),
        version: '2.0.0',
        services: {},
        overall: 'HEALTHY'
      };

      const services = ['DataService', 'LoggerService', 'DropdownService', 'SearchManager', 'GeminiService', 'ValidationService'];
      services.forEach(name => {
        try {
          const available = (function () { try { return typeof this[name] !== 'undefined'; } catch (e) { return false; } }).call(this);
          status.services[name] = { available: available, status: available ? 'HEALTHY' : 'UNAVAILABLE' };
          if (!available) status.overall = 'DEGRADED';
        } catch (e) {
          status.services[name] = { available: false, status: 'UNAVAILABLE', error: e && e.message };
          status.overall = 'DEGRADED';
        }
      });

      return { success: true, data: status };
    } catch (error) {
      return createErrorResponse('Erro ao verificar status do sistema', 'STATUS_ERROR');
    }
  }

  // Interface pública
  return {
    initialize: initialize,
    getByEntity: getByEntity,
    getRoutesBySchool: getRoutesBySchool,
    getDashboardData: getDashboardData,
    validateEntity: validateEntity,
    clearCache: clearCache,
    createErrorResponse: createErrorResponse,
    saveEntityData: saveEntityData,
    getSystemStatus: getSystemStatus
  };

})();

// Função global para compatibilidade com testes
function getRoutesBySchool(schoolName) {
  return DataManager.getRoutesBySchool(schoolName);
}

// Remove duplicate declaration. If needed, use:
// if (typeof CONFIG === 'undefined') {
//   var CONFIG = { /* ...initial config... */ };
// }
