/**
 * @file IntegrationTests.gs
 * @description Testes de integração ponta-a-ponta que executam contra o ambiente real do Google Apps Script.
 * Observações:
 * - Estes testes NÃO usam mocks. Eles criam planilhas temporárias reais, executam funções de integração
 *   (ex: createAllMissingSheets) e removem a planilha ao final para limpeza.
 * - Execute manualmente a partir do editor do Apps Script (Executar -> executar função -> runCreateMissingSheetsIntegration).
 */

function runCreateMissingSheetsIntegration() {
  Logger.log('--- Iniciando teste de integração: createAllMissingSheets (ambiente REAL) ---');

  // Salva contexto original
  const originalConfigId = (typeof CONFIG !== 'undefined' && CONFIG.SPREADSHEET_ID) ? CONFIG.SPREADSHEET_ID : undefined;

  // Criar planilha temporária para o teste
  let tempSs;
  try {
    tempSs = SpreadsheetApp.create('SIG-TE Integration Test - ' + new Date().toISOString());
  } catch (e) {
    Logger.log('❌ Não foi possível criar planilha de teste: ' + e.message);
    throw e;
  }

  const tempId = tempSs.getId();
  Logger.log('📋 Planilha de teste criada: ' + tempSs.getName() + ' (' + tempId + ')');

  // Atribui temporariamente o id de teste ao CONFIG para execução integrada
  if (typeof CONFIG === 'undefined') {
    CONFIG = {};
  }
  CONFIG.SPREADSHEET_ID = tempId;

  let report;
  try {
    // Executa criação/atualização de abas e dados sintéticos
    report = createAllMissingSheets();
    Logger.log('📊 Relatório createAllMissingSheets: ' + JSON.stringify(report, null, 2));
  } catch (e) {
    Logger.log('❌ Erro executando createAllMissingSheets: ' + e.message);
    report = { success: false, error: e.message };
  }

  // Verificar presença das abas esperadas (usa o mesmo fallback de CreateMissingSheets)
  const expectedSheets = [
    'Eventos','Incidentes','Escolas','Monitores','Alunos_CPF','Alunos','Secretários',
    'Frequência','Viagens','Rotas','Ônibus','Logs','Configurações',
    'AI_Models','AI_Training_Data','AI_Results','AI_Metrics','AI_Insights','AI_Predictions','AI_Anomalies','AI_Recommendations',
    'Dashboard_Metrics','Performance_KPIs','User_Interactions','System_Health','Notification_Queue','Search_Analytics'
  ];

  const missingSheets = [];
  expectedSheets.forEach(name => {
    const s = tempSs.getSheetByName(name);
    if (!s) missingSheets.push(name);
  });

  if (missingSheets.length === 0) {
    Logger.log('✅ Todas as abas esperadas foram encontradas na planilha de teste.');
  } else {
    Logger.log('⚠️ Abas faltando na planilha de teste: ' + missingSheets.join(', '));
  }

  // Verificar que Utilities.formatDate foi usado sem erro (createAllMissingSheets deveria ter criado células com data)
  try {
    const escolasSheet = tempSs.getSheetByName('Escolas');
    if (escolasSheet) {
      const lastRow = escolasSheet.getLastRow();
      if (lastRow > 1) {
        Logger.log('✅ Dados sintéticos foram inseridos na aba Escolas (linhas: ' + lastRow + ').');
      } else {
        Logger.log('⚠️ Nenhum dado sintético encontrado na aba Escolas (getLastRow() <= 1).');
      }
    } else {
      Logger.log('⚠️ Aba Escolas não encontrada para validação de dados sintéticos.');
    }
  } catch (e) {
    Logger.log('⚠️ Falha ao validar uso de Utilities.formatDate/getLastRow: ' + e.message);
  }

  // Limpeza: mover planilha para a lixeira (DriveApp) quando disponível
  try {
    if (typeof DriveApp !== 'undefined' && DriveApp.getFileById) {
      DriveApp.getFileById(tempId).setTrashed(true);
      Logger.log('🗑️ Planilha de teste movida para a lixeira: ' + tempId);
    } else {
      Logger.log('ℹ️ DriveApp não disponível no ambiente atual; a planilha de teste permanece ativa: ' + tempId);
    }
  } catch (e) {
    Logger.log('⚠️ Falha ao mover a planilha de teste para a lixeira: ' + e.message);
  }

  // Restaurar CONFIG original
  if (typeof originalConfigId !== 'undefined') {
    CONFIG.SPREADSHEET_ID = originalConfigId;
  } else {
    delete CONFIG.SPREADSHEET_ID;
  }

  Logger.log('--- Teste de integração concluído ---');
  return {
    report,
    missingSheets,
    testSpreadsheetId: tempId
  };
}
