/**
 * @file RotaService.gs
 * @description Service for managing route data with enhanced validation.
 */

const RotaService = (function() {
  
  /**
   * @description Gets the list of routes.
   * @returns {{success: boolean, data: Array<Object>, message?: string}}
   */
  function getRotaList() {
    try {
      if (typeof DataManager === 'undefined') {
        throw new Error('DataManager não está disponível.');
      }
      return DataManager.getByEntity('rotas');
    } catch (error) {
      Logger.log('Error in RotaService.getRotaList: ' + error.message);
      return { success: false, message: 'Erro ao carregar lista de rotas.', data: [] };
    }
  }

  /**
   * @description Saves route data with validation.
   * @param {Object} data - Route data to save
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function saveRota(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Rota', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      return DataManager.create('rotas', data);

    } catch (error) {
      Logger.log('Error in RotaService.saveRota: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao salvar a rota: ${error.message}`
      };
    }
  }

  /**
   * @description Updates route data with validation.
   * @param {Object} data - Route data to update
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function updateRota(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Rota', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      if (!data.id) {
        return { success: false, message: 'ID da rota é necessário para atualização.' };
      }
      return DataManager.update('rotas', data.id, data);

    } catch (error) {
      Logger.log('Error in RotaService.updateRota: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao atualizar a rota: ${error.message}`
      };
    }
  }

  /**
   * @description Deletes a route by its ID.
   * @param {string} id - The ID of the route to delete.
   * @returns {{success: boolean, message: string}}
   */
  function deleteRota(id) {
    try {
      if (!id) {
        return { success: false, message: 'ID da rota é necessário para exclusão.' };
      }
      // Tenta excluir diretamente pelo id informado
      let result = DataManager.delete('rotas', id);
      if (result && result.success) {
        return result;
      }

      // Caso o id informado seja o ID_Rota (campo de negócio), localizar o id interno
      const listResp = DataManager.getByEntity('rotas');
      if (!listResp || !listResp.success) {
        return { success: false, message: 'Não foi possível carregar rotas para exclusão.' };
      }

      const match = (listResp.data || []).find(r => r && (r.ID_Rota === id || r.id === id));
      const internalId = match && match.id ? match.id : null;
      if (!internalId) {
        return { success: false, message: 'Rota não encontrada para exclusão.' };
      }

      return DataManager.delete('rotas', internalId);
    } catch (error) {
      Logger.log('Error in RotaService.deleteRota: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao excluir a rota: ${error.message}`
      };
    }
  }

  /**
   * @description Gets a single route by its ID.
   * @param {string} id The ID of the route.
   * @returns {{success: boolean, data: Object, message?: string}}
   */
  function getRotaById(id) {
    try {
      if (!id) {
        return { success: false, message: 'ID da rota é necessário.' };
      }
      return DataManager.getById('rotas', id);
    } catch (error) {
      Logger.log('Error in RotaService.getRotaById: ' + error.message);
      return { success: false, message: 'Erro ao buscar rota por ID.' };
    }
  }

  // Public API
  return {
    getRotaList: getRotaList,
    saveRota: saveRota,
    updateRota: updateRota,
    deleteRota: deleteRota,
    getRotaById: getRotaById
  };
})();

// Global functions for frontend access
function getRotaList() {
  return RotaService.getRotaList();
}

function saveRota(data) {
  return RotaService.saveRota(data);
}

function updateRota(data) {
  return RotaService.updateRota(data);
}

function deleteRota(id) {
  return RotaService.deleteRota(id);
}

function getRotaById(id) {
  return RotaService.getRotaById(id);
}
