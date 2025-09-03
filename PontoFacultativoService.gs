/**
 * @fileoverview Serviço para gerenciar a lógica de negócio dos pontos facultativos.
 */

/**
 * Namespace para o serviço de Ponto Facultativo.
 * @namespace
 */
const PontoFacultativoService = (() => {
  const SPREADSHEET_ID = getConfig('SPREADSHEET_ID');
  const LOG_SHEET_NAME = 'Log_PontoFacultativo'; // Aba para salvar os registros

  /**
   * Retorna os dados necessários para popular o formulário de ponto facultativo.
   *
   * @returns {GoogleAppsScript.Content.TextOutput} JSON com os dados para o formulário.
   */
  function getPontoFacultativoFormData() {
    try {
      // Busca todas as rotas e alunos usando o DataManager
      const allRoutes = DataManager.getByEntity('rotas');
      const allStudents = DataManager.getByEntity('alunos');

      if (!allRoutes.success || !allStudents.success) {
        throw new Error('Falha ao buscar dados de rotas ou alunos.');
      }

      const data = {
        allRoutes: allRoutes.data,
        allStudents: allStudents.data
      };

      return AppUtil.createJsonResponse({ success: true, data });
    } catch (error) {
      Logger.log(`Erro em getPontoFacultativoFormData: ${error.message}`);
      return AppUtil.createJsonResponse({ success: false, message: error.message });
    }
  }

  /**
   * Salva os dados do planejamento de ponto facultativo na planilha.
   *
   * @param {object} data - Os dados do formulário.
   * @returns {GoogleAppsScript.Content.TextOutput} JSON com o resultado da operação.
   */
  function savePontoFacultativo(data) {
    if (!data || !data.dias || !data.rotas) {
      return AppUtil.createJsonResponse({ success: false, message: 'Dados inválidos.' });
    }

    try {
      const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(LOG_SHEET_NAME);
      if (!sheet) {
        // Cria a aba de log se não existir
        SpreadsheetApp.openById(SPREADSHEET_ID).insertSheet(LOG_SHEET_NAME).getRange('A1:D1').setValues([['DataRegistro', 'DiaFacultativo', 'ID_Rota', 'AlunosVinculados']]);
      }

      const timestamp = new Date();
      const rows = [];

      data.dias.forEach(dia => {
        data.rotas.forEach(idRota => {
          // Aqui, a lógica para buscar alunos da rota específica seria necessária.
          // Por simplicidade, estamos apenas registrando a rota e o dia.
          rows.push([timestamp, new Date(dia), idRota, 'N/A']); // Placeholder para alunos
        });
      });

      if (rows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      }

      return AppUtil.createJsonResponse({ success: true, message: 'Ponto facultativo salvo com sucesso!' });
    } catch (error) {
      Logger.log(`Erro em savePontoFacultativo: ${error.message}`);
      return AppUtil.createJsonResponse({ success: false, message: `Erro ao salvar na planilha: ${error.message}` });
    }
  }

  return {
    getPontoFacultativoFormData,
    savePontoFacultativo
  };
})();
