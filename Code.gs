/**
 * Garante que o sistema está inicializado antes de executar qualquer lógica.
 * Se a inicialização falhar, registra um erro.
 */
function ensureInitialized() {
  try {
    if (typeof InitializationService === 'undefined') {
      throw new Error('InitializationService não está disponível.');
    }
    
    if (!InitializationService.isInitialized()) {
      console.log('Sistema não inicializado. Executando inicialização...');
      InitializationService.initialize();
    }
  } catch (error) {
    const errorMessage = 'Falha na inicialização do sistema: ' + error.message;
    console.error(errorMessage);
    
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('error', 'Erro de inicialização', { error: error.message });
    }
    
    throw new Error(errorMessage);
  }
}

/**
 * Server-side function to get form configuration for frontend calls.
 * This function is called by FormBuilder.gs through google.script.run.
 */
function getFormConfiguration(formName) {
  try {
    ensureInitialized();
    
    if (typeof FormInitializationService === 'undefined') {
      throw new Error('FormInitializationService não está disponível.');
    }
    
    return FormInitializationService.getFormConfiguration(formName);
  } catch (error) {
    const errorMessage = 'Erro ao obter configuração do formulário: ' + error.message;
    
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('error', 'Erro em getFormConfiguration', { 
        formName: formName, 
        error: error.message 
      });
    }
    
    return { 
      success: false, 
      message: errorMessage 
    };
  }
}

/**
 * @OnlyCurrentDoc
 *
 * O código abaixo define funções que podem ser chamadas pelo servidor MCP
 * para interagir com o ambiente do Google Apps Script.
 */

/**
 * Retorna uma lista de arquivos no projeto Apps Script atual.
 * @returns {Array<string>} Uma lista de nomes de arquivos.
 */
function listProjectFiles() {
  // Esta é uma função de exemplo. A implementação real dependerá
  // das capacidades do servidor MCP para interagir com o Clasp ou APIs do Apps Script.
  // Por enquanto, vamos simular a listagem de arquivos do projeto.
  // Em um cenário real, isso poderia ser implementado usando a API do Apps Script
  // ou uma ferramenta de linha de comando como 'clasp'.
  // Esta função é um placeholder para a lógica que o MCP irá invocar.
  return [
    'Code.gs',
    'appsscript.json',
    // Adicione outros arquivos .html ou .gs aqui se existirem.
  ];
}

/**
 * Lê o conteúdo de um arquivo específico no projeto Apps Script.
 * @param {string} filename O nome do arquivo a ser lido.
 * @returns {string} O conteúdo do arquivo.
 */
function getProjectFileContent(filename) {
  // Simulação. A implementação real requer a API do Apps Script para ler o conteúdo do arquivo.
  // O servidor MCP lidaria com a chamada à API apropriada.
  if (filename === 'appsscript.json') {
    return JSON.stringify(JSON.parse(DriveApp.getFileById(ScriptApp.getScriptId()).getBlob().getDataAsString())['mcp'], null, 2);
  }
  if (filename === 'Code.gs') {
    return DriveApp.getFileById(ScriptApp.getScriptId()).getBlob().getDataAsString();
  }
  return `Conteúdo do arquivo '${filename}' não encontrado.`;
}

/**
 * Lista arquivos na pasta pública configurada do Google Drive.
 * @returns {Array<{name: string, id: string}>|string} Uma lista de objetos de arquivo ou uma mensagem de erro.
 */
function listPublicFiles() {
  try {
    const folder = DriveApp.getFolderById(CONFIG.PUBLIC_FOLDER_ID);
    const files = folder.getFiles();
    const fileList = [];
    while (files.hasNext()) {
      const file = files.next();
      fileList.push({
        name: file.getName(),
        id: file.getId()
      });
    }
    return fileList;
  } catch (e) {
    return `Erro ao acessar a pasta com ID ${CONFIG.PUBLIC_FOLDER_ID}: ${e.toString()}`;
  }
}

/**
 * Cria um arquivo JSON na pasta pública configurada.
 * @param {string} filename O nome do arquivo (ex: 'dados.json').
 * @param {object} jsonContent O objeto JSON a ser salvo.
 * @returns {{name: string, id: string}|string} Um objeto com nome e ID do arquivo criado ou uma mensagem de erro.
 */
function createJsonFileInPublicFolder(filename, jsonContent) {
  try {
    if (!filename.endsWith('.json')) {
      return 'O nome do arquivo deve terminar com .json';
    }
    const folder = DriveApp.getFolderById(CONFIG.PUBLIC_FOLDER_ID);
    const content = JSON.stringify(jsonContent, null, 2);
    const file = folder.createFile(filename, content, MimeType.JSON);
    return {
      name: file.getName(),
      id: file.getId()
    };
  } catch (e) {
    return `Erro ao criar o arquivo JSON: ${e.toString()}`;
  }
}

/**
 * Inclui o conteúdo CSS do arquivo styles.html
 * @returns {string} O conteúdo CSS sem as tags <style>
 */
function includeCSS() {
  try {
    const cacheKey = 'css_content_styles';
    var cached = AppCacheService.get(cacheKey);
    if (cached) {
      return cached;
    }
    
    var content = HtmlService.createTemplateFromFile('styles').evaluate().getContent();
    AppCacheService.put(cacheKey, content.replace(/<\/?style[^>]*>/gi, '').trim(), 3600);
    
    return content.replace(/<\/?style[^>]*>/gi, '').trim();
  } catch (e) {
    Logger.log('Erro ao carregar CSS: ' + e.toString());
    return '/* Erro ao carregar CSS */';
  }
}

/**
 * Adiciona um menu personalizado à planilha ao abrir.
 */
function onOpen() {
  try {
    ensureInitialized();
    
    // Verifica se está executando no contexto correto (Google Sheets)
    if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.getActiveSpreadsheet) {
      var ui = SpreadsheetApp.getUi();
      if (ui) {
        ui.createMenu('SIG-TE Menu')
          .addItem('Verify Data Population', 'runDataPopulationVerification')
          .addToUi();
      }
    }
  } catch (e) {
    // Log do erro sem interromper a execução
    console.log('onOpen() não pode ser executado neste contexto: ' + e.toString());
  }
}

/**
 * Função para ser executada pelo menu para verificar a população de dados.
 * Chama o serviço de validação para gerar o relatório.
 */
function runDataPopulationVerification() {
  ensureInitialized();
  
  const isUiAvailable = (() => {
    try {
      return SpreadsheetApp.getUi() !== null;
    } catch (e) {
      return false;
    }
  })();

  try {
    Logger.log('Iniciando a verificação de população de dados...');
    
    if (typeof UnifiedValidationService !== 'undefined' && typeof UnifiedValidationService.verifyDataPopulation === 'function') {
      const result = UnifiedValidationService.verifyDataPopulation();
      const message = `Verificação concluída. Status: ${result.status}. Detalhes nos logs.`;
      Logger.log(message);
      if (isUiAvailable) {
        SpreadsheetApp.getUi().alert(message);
      }
    } else {
      const errorMessage = 'Erro: UnifiedValidationService.verifyDataPopulation não está definido.';
      Logger.log(errorMessage);
      if (isUiAvailable) {
        SpreadsheetApp.getUi().alert(errorMessage);
      }
    }
  } catch (e) {
    const errorMessage = `Erro ao executar a verificação de população de dados: ${e.message}`;
    Logger.log(errorMessage, { error: e.stack });
    if (isUiAvailable) {
      SpreadsheetApp.getUi().alert('Ocorreu um erro durante a verificação. Consulte os logs.');
    }
  }
}

/**
 * @description Global accessor for DropdownService.getDropdownData.
 * @param {string} entity The entity for which to get dropdown data.
 * @returns {object} The dropdown data.
 */
function getDropdownData(entity) {
  // Validação do parâmetro entity
  if (!entity || typeof entity !== 'string' || entity.trim() === '') {
    Logger.log('Error: Invalid entity parameter for getDropdownData: ' + entity);
    return { success: false, data: [], message: 'Invalid entity parameter.' };
  }
  
  if (typeof DropdownService !== 'undefined' && DropdownService.getDropdownData) {
    return DropdownService.getDropdownData(entity);
  } else {
    Logger.log('Error: DropdownService is not available.');
    return { success: false, data: [], message: 'Dropdown service not available.' };
  }
}

/**
 * @description Global accessor for DataManager.getByEntity.
 * @param {string} entity The entity name.
 * @param {string} id The ID of the entity to retrieve.
 * @returns {object} The entity data.
 */
function getByEntity(entity, id) {
  if (typeof DataManager !== 'undefined' && DataManager.getByEntity) {
    return DataManager.getByEntity(entity, id);
  } else {
    Logger.log('Error: DataManager is not available.');
    return { success: false, data: null, message: 'Data manager service not available.' };
  }
}

