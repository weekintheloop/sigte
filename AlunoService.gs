/**
 * @file AlunoService.gs
 * @description Service for managing student data with enhanced validation.
 */

const AlunoService = (function() {
  
  /**
   * @description Gets the list of students.
   * @returns {{success: boolean, data: Array<Object>, message?: string}}
   */
  function getAlunoList() {
    try {
      if (typeof DataManager === 'undefined') {
        throw new Error('DataManager não está disponível.');
      }
      return DataManager.getByEntity('alunos');
    } catch (error) {
      Logger.log('Error in AlunoService.getAlunoList: ' + error.message);
      return { success: false, message: 'Erro ao carregar lista de alunos.', data: [] };
    }
  }

  /**
   * @description Saves student data with validation.
   * @param {Object} data - Student data to save
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function saveAluno(data) {
    try {
      // Validar dados usando o serviço unificado
      const { isValid, errors } = UnifiedValidationService.validate('Aluno', data);

      if (!isValid) {
        // Extrai a primeira mensagem de erro para simplificar
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      // Simular salvamento dos dados
      Logger.log('Salvando dados do aluno: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Aluno salvo com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in AlunoService.saveAluno: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao salvar o aluno: ${error.message}`
      };
    }
  }

  /**
   * @description Updates student data with validation.
   * @param {Object} data - Student data to update
   * @returns {{success: boolean, message: string, errors?: Array}}
   */
  function updateAluno(data) {
    try {
      // Validar dados usando o serviço unificado
      const { isValid, errors } = UnifiedValidationService.validate('Aluno', data);

      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return {
          success: false,
          message: `Erro de validação: ${firstError}`,
          errors: errors
        };
      }

      Logger.log('Atualizando dados do aluno: ' + JSON.stringify(data));

      return {
        success: true,
        message: 'Aluno atualizado com sucesso!'
      };

    } catch (error) {
      Logger.log('Error in AlunoService.updateAluno: ' + error.message);
      return {
        success: false,
        message: `Ocorreu um erro inesperado ao atualizar o aluno: ${error.message}`
      };
    }
  }

  // Public API
  return {
    getAlunoList: getAlunoList,
    saveAluno: saveAluno,
    updateAluno: updateAluno
  };
})();

// Global functions for frontend access
function getAlunoList() {
  return AlunoService.getAlunoList();
}

function saveAluno(data) {
  return AlunoService.saveAluno(data);
}

function updateAluno(data) {
  return AlunoService.updateAluno(data);
}
