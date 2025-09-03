/**
 * @file ReposicaoAulaService.gs
 * @description Service for managing class replacement data.
 */

const ReposicaoAulaService = (function() {

  /**
   * @description Gets the necessary data for the class replacement form.
   * It fetches routes, students, and striking teachers to return a filtered list of students.
   * @returns {{success: boolean, data: Object, message?: string}}
   */
  function getFormData() {
    try {
      const routesResult = RotaService.getRotaList();
      const studentsResult = AlunoService.getAlunoList();
      const strikingTeachersResult = DataManager.getByEntity('professores_greve');

      if (!routesResult.success || !studentsResult.success || !strikingTeachersResult.success) {
        throw new Error('Failed to load required data.');
      }

      const strikingTeacherIds = strikingTeachersResult.data.map(teacher => teacher.id_professor);
      
      const affectedStudents = studentsResult.data.filter(student => strikingTeacherIds.includes(student.id_professor));

      return {
        success: true,
        data: {
          allRoutes: routesResult.data,
          affectedStudents: affectedStudents
        }
      };

    } catch (error) {
      Logger.log('Error in ReposicaoAulaService.getFormData: ' + error.message);
      return { success: false, message: 'Erro ao carregar dados para o formulário de reposição.' };
    }
  }

  /**
   * @description Saves the class replacement data to the spreadsheet.
   * @param {Object} data - The replacement data from the form.
   * @returns {{success: boolean, message: string}}
   */
  function saveReposicao(data) {
    try {
      // Validate incoming data (to be implemented)
      if (!data || !data.dias || !data.rotas) {
        throw new Error('Dados de reposição inválidos.');
      }

      // Save data to a new sheet or specific segment
      const result = DataManager.saveEntityData('reposicoes_aula', data);

      if (!result.success) {
        throw new Error(result.message || 'Falha ao salvar os dados da reposição.');
      }

      return { success: true, message: 'Reposição de aula salva com sucesso!' };

    } catch (error) {
      Logger.log('Error in ReposicaoAulaService.saveReposicao: ' + error.message);
      return { success: false, message: 'Erro ao salvar reposição de aula.' };
    }
  }

  // Public API
  return {
    getFormData: getFormData,
    saveReposicao: saveReposicao
  };
})();

// Global functions for frontend access
function getReposicaoFormData() {
  return ReposicaoAulaService.getFormData();
}

function saveReposicaoAula(data) {
  return ReposicaoAulaService.saveReposicao(data);
}
