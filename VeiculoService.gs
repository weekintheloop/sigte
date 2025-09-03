/**
 * @file VeiculoService.gs
 * @description Service for managing vehicle data with enhanced validation.
 */

const VeiculoService = (function() {
  
  /**
   * @description Gets the list of vehicles.
   * @returns {{success: boolean, data: Array<Object>, message?: string}}
   */
  function getVeiculoList() {
    try {
      if (typeof DataManager === 'undefined') {
        throw new Error('DataManager não está disponível.');
      }
      return DataManager.getByEntity('veiculos');
    } catch (error) {
      Logger.log('Error in VeiculoService.getVeiculoList: ' + error.message);
      return { success: false, message: 'Erro ao carregar lista de veículos.', data: [] };
    }
  }

  /**
   * @description Saves vehicle data with validation.
   * @param {Object} data - Vehicle data to save
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function saveVeiculo(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Veiculo', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      // Simular salvamento dos dados
      Logger.log('Salvando dados do veículo: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Veículo salvo com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in VeiculoService.saveVeiculo: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao salvar o veículo: ${error.message}`
      };
    }
  }

  /**
   * @description Updates vehicle data with validation.
   * @param {Object} data - Vehicle data to update
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function updateVeiculo(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Veiculo', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      Logger.log('Atualizando dados do veículo: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Veículo atualizado com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in VeiculoService.updateVeiculo: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao atualizar o veículo: ${error.message}`
      };
    }
  }

  // Public API
  return {
    getVeiculoList: getVeiculoList,
    saveVeiculo: saveVeiculo,
    updateVeiculo: updateVeiculo
  };
})();

// Global functions for frontend access
function getVeiculoList() {
  return VeiculoService.getVeiculoList();
}

function saveVeiculo(data) {
  return VeiculoService.saveVeiculo(data);
}

function updateVeiculo(data) {
  return VeiculoService.updateVeiculo(data);
}
