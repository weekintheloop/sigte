/**
 * @file PessoalService.gs
 * @description Service for managing personnel data with enhanced validation.
 */

const PessoalService = (function() {
  
  /**
   * @description Gets the list of personnel.
   * @returns {{success: boolean, data: Array<Object>, message?: string}}
   */
  function getPessoalList() {
    try {
      if (typeof DataManager === 'undefined') {
        throw new Error('DataManager não está disponível.');
      }
      return DataManager.getByEntity('pessoal');
    } catch (error) {
      Logger.log('Error in PessoalService.getPessoalList: ' + error.message);
      return { success: false, message: 'Erro ao carregar lista de pessoal.', data: [] };
    }
  }

  /**
   * @description Saves personnel data with validation.
   * @param {Object} data - Personnel data to save
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function savePessoal(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Pessoal', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      // Simular salvamento dos dados
      Logger.log('Salvando dados do pessoal: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Funcionário salvo com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in PessoalService.savePessoal: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao salvar o funcionário: ${error.message}`
      };
    }
  }

  /**
   * @description Updates personnel data with validation.
   * @param {Object} data - Personnel data to update
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function updatePessoal(data) {
    try {
      const { isValid, errors } = UnifiedValidationService.validate('Pessoal', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      // Simular atualização dos dados
      Logger.log('Atualizando dados do pessoal: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Funcionário atualizado com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in PessoalService.updatePessoal: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao atualizar o funcionário: ${error.message}`
      };
    }
  }

  // Public API
  return {
    getPessoalList: getPessoalList,
    savePessoal: savePessoal,
    updatePessoal: updatePessoal
  };
})();

// Global functions for frontend access
function getPessoalList() {
  return PessoalService.getPessoalList();
}

function savePessoal(data) {
  return PessoalService.savePessoal(data);
}

function updatePessoal(data) {
  return PessoalService.updatePessoal(data);
}
