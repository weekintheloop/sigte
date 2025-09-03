
/**
 * @file WebApp_enhanced.gs
 * @description Versão aprimorada do WebApp com função doPost para submissão de dados
 * @version 2.1.0
 */

/**
 * Função doGet simplificada e otimizada para SIG-TE
 * Ativa todos os sistemas avançados e serve o index.html
 */
function doGet(e) {
  // MODO DE TESTE: Se o parâmetro de URL ?page=test estiver presente,
  // carrega o index.html diretamente sem a ativação completa do sistema.
  if (e && e.parameter && e.parameter.page === 'test') {
    try {
      LoggerService.logEvent('info', 'WebApp', 'Carregando em MODO DE TESTE.');
      return HtmlService.createTemplateFromFile('index')
        .evaluate()
        .setTitle('SIG-TE [MODO DE TESTE]')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
        .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    } catch (testError) {
      return _createFallbackErrorPage('Erro no Modo de Teste', 'Não foi possível carregar a página de teste.', testError.message);
    }
  }

  try {
    // Executa a inicialização do sistema através do SystemActivation central.
    // Isso garante que todos os serviços (ServiceRegistry, DataService, DropdownService, AuthService, etc.)
    // estejam ativados antes de renderizar o template do frontend.
    var activationResult;
    try {
      if (typeof activateCompleteSIGTESystem === 'function') {
        activationResult = activateCompleteSIGTESystem();
      } else if (typeof SystemActivation !== 'undefined' && SystemActivation.activateCompleteSIGTESystem) {
        activationResult = SystemActivation.activateCompleteSIGTESystem();
      }
    } catch (activationErr) {
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent('error', 'WebApp', 'Erro ao ativar o sistema completo', { message: activationErr && activationErr.message ? activationErr.message : String(activationErr) });
      }
      // Se a ativação falhar de forma crítica, mostramos uma página de erro de fallback
      return _createFallbackErrorPage('Erro na Ativação do Sistema', 'Falha ao ativar os serviços necessários para o SIG-TE.', activationErr && activationErr.message ? activationErr.message : String(activationErr));
    }

    // Se a ativação retornou um objeto indicando falha crítica, usar a página de erro apropriada
    if (activationResult && activationResult.success === false) {
      return createErrorPage(activationResult);
    }

    // Se a ativação retornou estado DEGRADED, carregar modo limitado
    if (activationResult && activationResult.state === 'DEGRADED') {
      return loadApplicationWithLimitedServices(activationResult);
    }

    // No caminho saudável: criar template para index e avaliar para executar scriptlets do lado servidor
    var template = HtmlService.createTemplateFromFile('index');

    // Expor alguns dados de inicialização no template para uso em scriptlets (index.html)
    // Não adicionamos dados sensíveis; somente metadados de ativação e atalhos úteis.
    try {
      template.SIGTE_INIT = activationResult || {};

      // Inicializa o estado de autenticação como não autenticado.
      // A autenticação agora é opcional e tratada no lado do cliente via interação do usuário.
      template.USER_AUTH = {
        authenticated: false,
        user: null,
        message: 'Usuário não autenticado.'
      };

    } catch (initError) {
      LoggerService.logEvent('error', '[WebApp] Erro na inicialização do template', { error: initError.message });
      // Mesmo com erro, define um estado de autenticação padrão para evitar que a página quebre
      template.USER_AUTH = {
        authenticated: false,
        user: null,
        message: 'Erro na inicialização: ' + initError.message
      };
    }

    // Avaliar template e retornar HTML
    return template.evaluate()
      .setTitle('SIG-TE - Sistema Integrado de Gestão de Transporte Escolar')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');

  } catch (error) {
    LoggerService.logEvent('error', '[WebApp] Erro crítico em doGet', { error: error.message });
    return _createFallbackErrorPage('Erro do Sistema', 'Erro interno do servidor', error.message);
  }
}

/**
 * @description Cria uma página de erro HTML formatada para exibir falhas de inicialização.
 * @param {Object} result - O objeto de resultado da falha de inicialização.
 * @returns {HtmlService.HtmlOutput} A página de erro HTML.
 */
function createErrorPage(result) {
  let errorDetails = 'Não há detalhes disponíveis.';
  if (result && result.results) {
      const criticalFailures = result.results.critical.filter(r => r.status === 'failure');
      if (criticalFailures.length > 0) {
          errorDetails = 'Falha em serviços críticos: ' + criticalFailures.map(f => `${f.name} (${f.message})`).join(', ');
      } else {
          const importantFailures = result.results.important.filter(r => r.status === 'failure');
          if (importantFailures.length > 0) {
             errorDetails = 'Falha em serviços importantes: ' + importantFailures.map(f => `${f.name} (${f.message})`).join(', ');
          }
      }
  } else if (result && result.details) {
      errorDetails = result.details;
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Erro de Inicialização do Sistema</title>
        <style>
          body { font-family: Arial, sans-serif; background-color: #f4f4f4; color: #333; text-align: center; padding: 50px; }
          .container { background-color: #fff; padding: 30px; border-radius: 8px; box-shadow: 0 0 15px rgba(0,0,0,0.1); display: inline-block; }
          h1 { color: #d9534f; }
          p { font-size: 1.1em; }
          .details { margin-top: 20px; padding: 15px; background-color: #f9f2f4; border: 1px solid #d9534f; border-radius: 5px; text-align: left; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Ocorreu um Erro Crítico</h1>
          <p>O Sistema Integrado de Gestão de Transporte Escolar (SIG-TE) não pôde ser iniciado.</p>
          <div class="details">
            <strong>Detalhes do Erro:</strong>
            <p>${errorDetails}</p>
          </div>
          <p style="margin-top: 25px;">Por favor, contate o suporte técnico.</p>
        </div>
      </body>
    </html>
  `;
  return HtmlService.createHtmlOutput(html)
      .setTitle('Erro de Inicialização do Sistema')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * NOVA FUNÇÃO: Processa requisições POST do frontend
 * Esta função é chamada quando o frontend envia dados via POST
 * @param {Object} e - Evento de requisição HTTP POST
 * @returns {Object} Resposta JSON com resultado da operação
 */
function doPost(e) {
  const requestStartTime = Date.now();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ErrorHandler.handleError(new Error('Requisição POST inválida ou sem conteúdo.'), 'doPost', 'INVALID_REQUEST');
    }

    _safeWebAppLog('info', 'Iniciando doPost: Processando submissão de dados', {
      contentLength: e.postData.length,
      contentType: e.postData.type,
      timestamp: new Date().toISOString()
    });

    let postData;
    try {
      postData = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return ErrorHandler.handleError(parseError, 'doPost', 'INVALID_JSON');
    }

    if (!postData.action) {
      return ErrorHandler.handleError(new Error('Ação não especificada nos dados POST.'), 'doPost', 'NO_ACTION');
    }

    _safeWebAppLog('info', `Processando ação: ${postData.action}`, {
      dataKeys: Object.keys(postData.data || {}),
      action: postData.action
    });

    // Processar diferentes tipos de ação
    var result;
    switch (postData.action) {
      case 'saveFrequencia':
        result = processFrequenciaSubmission(postData.data);
        break;
      
      case 'saveAluno':
        result = processAlunoSubmission(postData.data);
        break;
      
      case 'saveRota':
        result = processRotaSubmission(postData.data);
        break;
      
      case 'saveVeiculo':
        result = processVeiculoSubmission(postData.data);
        break;
      
      case 'saveMonitor':
        result = processMonitorSubmission(postData.data);
        break;
      
      case 'getAlunosByRota':
        result = getAlunosByRota(postData.data.rotaId);
        break;
      
      case 'getDashboardData':
        result = getDashboardData();
        break;
      
      case 'logUserLogout':
        result = AuthService.logUserLogout(postData.data);
        break;
      
      case 'generateLoginActivityReport':
        result = LoginAuditService.generateLoginActivityReport();
        break;
      
      case 'exportAuditReport':
        result = LoginAuditService.exportAuditReport();
        break;
      
      case 'runLoginTests':
        result = runAllLoginTests();
        break;
      
      case 'getLoginStatistics':
        result = AuthService.getLoginStatistics();
        break;
      
      case 'performSecurityHealthCheck':
        result = performSecurityHealthCheck();
        break;


      case 'generateSmartInsights':
        try {
          // Preparar dados básicos para a IA: dashboard + amostra de abas relevantes (FREQUENCIA, ALUNOS, ONIBUS)
          var dashboardResult = getDashboardData();
          var dataForAI = { dashboard: (dashboardResult && dashboardResult.data) ? dashboardResult.data : {} };

          try {
            var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
            var sheetNames = ['FREQUENCIA', 'ALUNOS', 'ONIBUS'];
            sheetNames.forEach(function(name) {
              var sh = ss.getSheetByName(name);
              if (sh) {
                var values = sh.getDataRange().getValues();
                if (values && values.length > 1) {
                  var headers = values[0].map(function(h){ return String(h || '').trim(); });
                  // Pegar apenas as últimas 200 linhas para não sobrecarregar
                  var rows = values.slice(1);
                  if (rows.length > 200) rows = rows.slice(rows.length - 200);
                  var objs = rows.map(function(r) {
                    var obj = {};
                    for (var i = 0; i < headers.length; i++) {
                      var key = headers[i] || ('col_' + i);
                      obj[key] = r[i];
                    }
                    return obj;
                  });
                  dataForAI[name.toLowerCase()] = objs;
                } else {
                  dataForAI[name.toLowerCase()] = [];
                }
              }
            });
          } catch (sheetErr) {
            _safeWebAppLog('warn', 'Não foi possível carregar algumas abas para AI: ' + (sheetErr && sheetErr.message ? sheetErr.message : sheetErr));
            // continuar mesmo que falhe a leitura de planilhas
          }

          if (typeof AIIntegrationService !== 'undefined' && AIIntegrationService.generateSmartInsights) {
            var aiResult = AIIntegrationService.generateSmartInsights(dataForAI, 'dashboard');
            result = aiResult;
          } else {
            result = { success: false, message: 'Serviço de IA não disponível', error: 'NO_AI_SERVICE' };
          }
        } catch (aiErr) {
          _safeWebAppLog('error', 'Erro na geração de SmartInsights: ' + (aiErr && aiErr.message ? aiErr.message : aiErr));
          result = { success: false, message: 'Erro ao gerar insights inteligentes', error: 'SMART_INSIGHTS_ERROR' };
        }
        break;

      case 'generateDiagnosticReport':
        // Gera relatório diagnóstico via GeminiReportService (aceita opções: id_rota, nome_escola, range_datas)
        try {
          if (typeof GeminiReportService !== 'undefined' && GeminiReportService.generateDiagnosticReport) {
            var reportResult = GeminiReportService.generateDiagnosticReport(postData.data || {});
            // Garantir que report seja string para transporte ao frontend
            if (reportResult && reportResult.report && typeof reportResult.report !== 'string') {
              try {
                reportResult.report = JSON.stringify(reportResult.report, null, 2);
              } catch (e) {
                reportResult.report = String(reportResult.report);
              }
            }
            result = reportResult;
          } else {
            result = { success: false, message: 'Serviço de relatório não disponível', error: 'NO_REPORT_SERVICE' };
          }
        } catch (reportError) {
          _safeWebAppLog('error', 'Erro ao gerar relatório diagnóstico: ' + reportError.message);
          result = { success: false, message: 'Erro ao gerar relatório diagnóstico: ' + reportError.message, error: 'REPORT_GENERATION_ERROR' };
        }
        break;
      
      default:
        _safeWebAppLog('warn', `Ação não reconhecida: ${postData.action}`);
        result = {
          success: false,
          message: `Ação '${postData.action}' não é suportada`,
          error: 'UNSUPPORTED_ACTION'
        };
    }

    // Log do resultado
    const processingTime = Date.now() - requestStartTime;
    _safeWebAppLog('info', `Ação ${postData.action} processada em ${processingTime}ms`, {
      success: result.success,
      processingTime: processingTime
    });

    // Retornar resposta JSON
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (criticalError) {
    return ErrorHandler.handleError(criticalError, 'doPost', 'INTERNAL_SERVER_ERROR');
  }
}

/**
 * Processa submissão de frequência
 * @param {Object} data - Dados da frequência
 * @returns {Object} Resultado da operação
 */
function processFrequenciaSubmission(data) {
  try {
    _safeWebAppLog('info', 'Processando submissão de frequência', {
      rota: data.rota,
      data: data.data,
      alunosCount: data.alunos ? data.alunos.length : 0
    });

    if (!data.rota || !data.data || !data.alunos) {
      return _createErrorResponse('Dados obrigatórios não fornecidos (rota, data, alunos)', 'MISSING_REQUIRED_DATA');
    }

    const SPREADSHEET_ID = CONFIG.SPREADSHEET_ID;
    let spreadsheet;
    
    try {
      spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    } catch (spreadsheetError) {
      _safeWebAppLog('error', 'Erro ao acessar planilha: ' + spreadsheetError.message);
      return _createErrorResponse('Erro ao acessar a planilha de dados', 'SPREADSHEET_ACCESS_ERROR', spreadsheetError.message);
    }

    var frequenciaSheet = spreadsheet.getSheetByName('FREQUENCIA');
    if (!frequenciaSheet) {
      frequenciaSheet = spreadsheet.insertSheet('FREQUENCIA');
      frequenciaSheet.getRange(1, 1, 1, 6).setValues([[
        'ID_Frequencia', 'Data', 'Rota', 'Aluno_ID', 'Nome_Aluno', 'Presente'
      ]]);
    }

    const rowsToInsert = data.alunos.map(aluno => [
      Utilities.getUuid(),
      data.data,
      data.rota,
      aluno.id || '',
      aluno.nome || '',
      aluno.presente ? 'SIM' : 'NÃO'
    ]);

    if (rowsToInsert.length > 0) {
      frequenciaSheet.getRange(frequenciaSheet.getLastRow() + 1, 1, rowsToInsert.length, 6).setValues(rowsToInsert);
      _safeWebAppLog('info', `Frequência salva com sucesso: ${rowsToInsert.length} registros inseridos`);
      return {
        success: true,
        message: `Frequência salva com sucesso! ${rowsToInsert.length} alunos registrados.`,
        data: {
          registrosInseridos: rowsToInsert.length,
          rota: data.rota,
          data: data.data
        }
      };
    } else {
      return _createErrorResponse('Nenhum aluno foi fornecido para registro de frequência', 'NO_STUDENTS_PROVIDED');
    }

  } catch (error) {
    _safeWebAppLog('error', 'Erro ao processar frequência: ' + error.message);
    return _createErrorResponse('Erro ao salvar frequência', 'FREQUENCIA_SAVE_ERROR', error.message);
  }
}

/**
 * Processa submissão de aluno
 * @param {Object} data - Dados do aluno
 * @returns {Object} Resultado da operação
 */
function processAlunoSubmission(data) {
  try {
    _safeWebAppLog('info', 'Processando submissão de aluno', { nome: data.nome, escola: data.escola });
    if (typeof DataService !== 'undefined' && DataService.saveEntityData) {
      return DataService.saveEntityData('alunos', data);
    }
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const alunosSheet = spreadsheet.getSheetByName('ALUNOS');
    if (!alunosSheet) {
      return _createErrorResponse('Aba ALUNOS não encontrada', 'SHEET_NOT_FOUND');
    }
    const newId = 'ALU' + Date.now();
    alunosSheet.appendRow([
      newId, data.nome || '', data.escola || '', data.serie || '', 
      data.endereco || '', data.responsavel || '', data.telefone || '', data.rota || ''
    ]);
    return { success: true, message: 'Aluno cadastrado com sucesso!', data: { id: newId, nome: data.nome } };
  } catch (error) {
    return _createErrorResponse('Erro ao salvar aluno', 'ALUNO_SAVE_ERROR', error.message);
  }
}

/**
 * Processa submissão de rota
 * @param {Object} data - Dados da rota
 * @returns {Object} Resultado da operação
 */
function processRotaSubmission(data) {
  try {
    _safeWebAppLog('info', 'Processando submissão de rota', { nome: data.nome, veiculo: data.veiculo });
    if (typeof DataService !== 'undefined' && DataService.saveEntityData) {
      return DataService.saveEntityData('rotas', data);
    }
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const rotasSheet = spreadsheet.getSheetByName('ROTAS');
    if (!rotasSheet) {
      return _createErrorResponse('Aba ROTAS não encontrada', 'SHEET_NOT_FOUND');
    }
    const newId = 'ROT' + Date.now();
    rotasSheet.appendRow([
      newId, data.nome || '', data.veiculo || '', data.monitor || '', 
      data.horario || '', data.observacoes || ''
    ]);
    return { success: true, message: 'Rota cadastrada com sucesso!', data: { id: newId, nome: data.nome } };
  } catch (error) {
    return _createErrorResponse('Erro ao salvar rota', 'ROTA_SAVE_ERROR', error.message);
  }
}

/**
 * Processa submissão de veículo
 * @param {Object} data - Dados do veículo
 * @returns {Object} Resultado da operação
 */
function processVeiculoSubmission(data) {
  try {
    _safeWebAppLog('info', 'Processando submissão de veículo', { placa: data.placa, modelo: data.modelo });
    if (typeof DataService !== 'undefined' && DataService.saveEntityData) {
      return DataService.saveEntityData('onibus', data);
    }
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const veiculosSheet = spreadsheet.getSheetByName('ONIBUS');
    if (!veiculosSheet) {
      return _createErrorResponse('Aba ONIBUS não encontrada', 'SHEET_NOT_FOUND');
    }
    const newId = 'VEI' + Date.now();
    veiculosSheet.appendRow([
      newId, data.placa || '', data.modelo || '', data.capacidade || '', 
      data.ano || '', data.status || 'ATIVO', data.observacoes || ''
    ]);
    return { success: true, message: 'Veículo cadastrado com sucesso!', data: { id: newId, placa: data.placa } };
  } catch (error) {
    return _createErrorResponse('Erro ao salvar veículo', 'VEICULO_SAVE_ERROR', error.message);
  }
}

/**
 * Processa submissão de monitor
 * @param {Object} data - Dados do monitor
 * @returns {Object} Resultado da operação
 */
function processMonitorSubmission(data) {
  try {
    _safeWebAppLog('info', 'Processando submissão de monitor', { nome: data.nome, telefone: data.telefone });
    if (typeof DataService !== 'undefined' && DataService.saveEntityData) {
      return DataService.saveEntityData('monitores', data);
    }
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const monitoresSheet = spreadsheet.getSheetByName('MONITORES');
    if (!monitoresSheet) {
      return _createErrorResponse('Aba MONITORES não encontrada', 'SHEET_NOT_FOUND');
    }
    const newId = 'MON' + Date.now();
    monitoresSheet.appendRow([
      newId, data.nome || '', data.telefone || '', data.email || '', 
      data.endereco || '', data.observacoes || ''
    ]);
    return { success: true, message: 'Monitor cadastrado com sucesso!', data: { id: newId, nome: data.nome } };
  } catch (error) {
    return _createErrorResponse('Erro ao salvar monitor', 'MONITOR_SAVE_ERROR', error.message);
  }
}

/**
 * Obtém alunos por rota
 * @param {string} rotaId - ID da rota
 * @returns {Object} Lista de alunos da rota
 */
function getAlunosByRota(rotaId) {
  try {
    _safeWebAppLog('info', 'Buscando alunos por rota', { rotaId: rotaId });

    if (typeof DataService !== 'undefined' && DataService.getEntityData) {
      const alunosResult = DataService.getEntityData('alunos');
      if (alunosResult.success) {
        const alunosDaRota = alunosResult.data
          .filter(aluno => aluno.rota === rotaId)
          .map(aluno => ({ id: aluno.id, nome: aluno.nome, presente: true }));
        return { success: true, data: alunosDaRota };
      }
    }

    const spreadsheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const alunosSheet = spreadsheet.getSheetByName('ALUNOS');
    if (!alunosSheet) {
      return _createErrorResponse('Aba ALUNOS não encontrada', 'SHEET_NOT_FOUND');
    }

    const data = alunosSheet.getDataRange().getValues();
    const headers = data.shift();
    const rotaIndex = headers.indexOf('Rota');
    const nomeIndex = headers.indexOf('Nome');
    const idIndex = headers.indexOf('ID_Aluno');

    if (rotaIndex === -1 || nomeIndex === -1 || idIndex === -1) {
      return _createErrorResponse('Colunas necessárias não encontradas na planilha (Rota, Nome, ID_Aluno)', 'MISSING_COLUMNS');
    }

    const alunosDaRota = data
      .filter(row => row[rotaIndex] === rotaId)
      .map(row => ({ id: row[idIndex], nome: row[nomeIndex], presente: true }));

    return { success: true, data: alunosDaRota };

  } catch (error) {
    return _createErrorResponse('Erro ao buscar alunos por rota', 'GET_ALUNOS_ERROR', error.message);
  }
}

/**
 * Obtém dados do dashboard
 * @returns {Object} Dados do dashboard
 */
// include(filename) definido mais abaixo com logging seguro (_safeWebAppLog).
// Removida a definição simples duplicada para evitar conflitos de função.

/**
 * Cria um objeto de resposta de erro padronizado.
 * @param {string} message - A mensagem de erro amigável.
 * @param {string} errorCode - O código de erro técnico.
 * @param {string} [details] - Detalhes técnicos adicionais.
 * @returns {{success: boolean, message: string, error: string, details?: string}}
 */
function _createErrorResponse(message, errorCode, details) {
  const response = {
    success: false,
    message: message,
    error: errorCode
  };
  if (details) {
    response.details = details;
  }
  return response;
}

function getDashboardData() {
  try {
    _safeWebAppLog('info', 'Buscando dados do dashboard');
    if (typeof DataService !== 'undefined' && DataService.getDashboardData) {
      return DataService.getDashboardData();
    }
    return {
      success: true,
      data: { totalAlunos: 0, totalRotas: 0, totalVeiculos: 0, totalMonitores: 0, frequenciaHoje: 0 }
    };
  } catch (error) {
    return _createErrorResponse('Erro ao buscar dados do dashboard', 'DASHBOARD_ERROR', error.message);
  }
}

/**
 * Processa uma consulta do chatbot vinda do frontend.
 * @param {string} query A consulta do usuário.
 * @returns {{success: boolean, response: string, tool: string|null}}
 */
function query(query) {
  try {
    // Adiciona log para a chamada da função global
    _safeWebAppLog('info', 'Função global query() chamada.', { query: query });

    // Validação para garantir que o ChatbotService está disponível
    if (typeof ChatbotService === 'undefined' || !ChatbotService.processQuery) {
      _safeWebAppLog('error', 'ChatbotService não está disponível ou processQuery não foi encontrado.');
      return { success: false, response: 'O serviço de chatbot não está disponível no momento.', tool: null };
    }

    // Chama o método processQuery do ChatbotService
    const result = ChatbotService.processQuery(query);
    return result;

  } catch (e) {
    // Log de erro centralizado
    _safeWebAppLog('error', 'Erro na função global query()', { error: e.message, stack: e.stack });
    return { success: false, response: 'Ocorreu um erro inesperado ao processar sua pergunta.', tool: null };
  }
}

/**
 * Carrega aplicação com serviços limitados quando inicialização parcial
 * @param {Object} initResult - Resultado da inicialização parcial
 * @returns {HtmlOutput} Interface com funcionalidade limitada
 */
function _loadApplicationWithLimitedServices(initResult) {
  try {
    var htmlFile = HtmlService.createHtmlOutputFromFile('index');
    htmlFile.setTitle('SIG-TE - Modo Limitado');
    
    // Adicionar aviso sobre modo limitado
    var limitedModeScript = '<script>' +
      'window.SIGTE_LIMITED_MODE = true;' +
      'window.SIGTE_INIT_RESULT = ' + JSON.stringify(initResult) + ';' +
      "console.warn('SIG-TE rodando em modo limitado - algumas funcionalidades podem não estar disponíveis');" +
      '</script>';
    
    // Injetar script no HTML (método alternativo)
    var originalContent = htmlFile.getContent();
    var modifiedContent = originalContent.replace('</head>', limitedModeScript + '</head>');
    
    return HtmlService.createHtmlOutput(modifiedContent)
      .setTitle('SIG-TE - Modo Limitado');
      
  } catch (error) {
    _safeWebAppLog('error', 'Erro ao carregar modo limitado: ' + (error && error.message ? error.message : error));
    return _createFallbackErrorPage('Erro no Modo de Recuperação', 
      'Nem mesmo o modo limitado pôde ser carregado.', error && error.message ? error.message : String(error));
  }
}

/**
 * Cria página de erro de fallback quando tudo mais falha
 * @param {string} title - Título do erro
 * @param {string} message - Mensagem principal
 * @param {string} details - Detalhes técnicos
 * @returns {HtmlOutput} Página de erro
 */
/**
 * Escapes HTML special characters to prevent XSS and malformed HTML errors.
 * @param {string} text The text to escape.
 * @returns {string} The escaped text.
 */
function _escapeHtml(text) {
  if (typeof text !== 'string') {
    try {
      text = String(text);
    } catch (e) {
      return '';
    }
  }
  return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
}

function _createFallbackErrorPage(title, message, details) {
  const errorHtml = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>SIG-TE - ${title}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
        .error-container { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 600px; margin: 0 auto; }
        .error-icon { font-size: 48px; color: #e74c3c; text-align: center; margin-bottom: 20px; }
        .error-title { color: #2c3e50; font-size: 24px; margin-bottom: 15px; text-align: center; }
        .error-message { color: #34495e; font-size: 16px; line-height: 1.6; margin-bottom: 20px; }
        .error-details { background: #ecf0f1; padding: 15px; border-radius: 4px; font-family: monospace; font-size: 12px; color: #7f8c8d; word-break: break-all; }
        .retry-button { background: #3498db; color: white; padding: 12px 24px; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; margin-top: 20px; width: 100%; }
        .retry-button:hover { background: #2980b9; }
      </style>
    </head>
    <body>
      <div class="error-container">
        <div class="error-icon">⚠️</div>
        <h1 class="error-title">${_escapeHtml(title)}</h1>
        <p class="error-message">${_escapeHtml(message)}</p>
        <button class="retry-button" onclick="window.location.reload()">🔄 Tentar Novamente</button>
        <details style="margin-top: 20px;">
          <summary style="cursor: pointer; color: #7f8c8d;">Detalhes Técnicos</summary>
          <div class="error-details">${_escapeHtml(details)}</div>
        </details>
        <p style="text-align: center; color: #95a5a6; font-size: 12px; margin-top: 30px;">
          SIG-TE v2.1 - Sistema de Transporte Escolar<br>
          Timestamp: ${new Date().toISOString()}
        </p>
      </div>
    </body>
    </html>
  `;
  
  return HtmlService.createHtmlOutput(errorHtml).setTitle(`SIG-TE - ${title}`);
}

/**
 * Log seguro que funciona mesmo antes da inicialização completa
 * @param {string} level - Nível do log
 * @param {string} message - Mensagem
 * @param {Object} metadata - Metadados opcionais
 */
function _safeWebAppLog(level, message, metadata = {}) {
  try {
    if (typeof LoggerService !== 'undefined' && LoggerService && LoggerService.logEvent) {
      LoggerService.logEvent(level, 'WebApp', message, metadata);
    }
  } catch (error) {
    // Silencioso em produção
  }
}

/**
 * Helper de template para incluir arquivos HTML parciais em templates GAS.
 * Uso no HTML: <?= include('styles'); ?> irá injetar o conteúdo de `styles.html`.
 * @param {string} filename O nome do arquivo a ser incluído (sem a extensão .html).
 * @returns {string} O conteúdo do arquivo HTML.
 */
function include(filename) {
  const cacheKey = 'include_' + filename;
  const cachedContent = AppCacheService.get(cacheKey);

  if (cachedContent != null) {
    return cachedContent;
  }

  try {
    const content = HtmlService.createHtmlOutputFromFile(filename).getContent();
    // Cache por 6 horas, um tempo razoável para arquivos estáticos
    AppCacheService.put(cacheKey, content, 21600);
    return content;
  } catch (e) {
    _safeWebAppLog('error', 'Error in include(' + filename + '): ' + e.message);
    return '<div style="color:red; border:1px solid red; padding:10px; margin:10px;">Erro ao incluir arquivo: ' + filename + '. Detalhes: ' + e.message + '</div>';
  }
}

function getCreppNotifications(options) {
  try {
    _safeWebAppLog('info', 'getCreppNotifications chamado', { options: options || {} });
    if (typeof NotificationService !== 'undefined' && NotificationService.getNotifications) {
      return NotificationService.getNotifications(options || {});
    }
    return { success: false, message: 'NotificationService não disponível', error: 'NO_NOTIFICATION_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em getCreppNotifications: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao obter notificações', error: 'GET_NOTIFICATIONS_ERROR' };
  }
}

/**
 * Exposed API: Executa verificação de risco de evasão e retorna alertas
 * Usado pelo frontend via google.script.run.runCreppDropoutRiskCheck()
 * @returns {{success: boolean, data?: any[], message?: string}}
 */
function runCreppDropoutRiskCheck() {
  try {
    _safeWebAppLog('info', 'runCreppDropoutRiskCheck chamado');
    if (typeof NotificationService !== 'undefined' && NotificationService.runDropoutRiskCheck) {
      return NotificationService.runDropoutRiskCheck();
    }
    return { success: false, message: 'NotificationService não disponível', error: 'NO_NOTIFICATION_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em runCreppDropoutRiskCheck: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao executar verificação de evasão', error: 'RUN_DROPOUT_CHECK_ERROR' };
  }
}

/**
 * Exposed API: Submete uma nova solicitação de atividade extracurricular
 * Usado pelo frontend via google.script.run.submitExtracurricularRequest(requestData)
 * @param {Object} requestData - Dados da solicitação
 * @returns {{success: boolean, data?: any, message?: string}}
 */
function submitExtracurricularRequest(requestData) {
  try {
    _safeWebAppLog('info', 'submitExtracurricularRequest chamado', { hasData: !!requestData });
    if (typeof ExtracurricularService !== 'undefined' && ExtracurricularService.submitRequest) {
      return ExtracurricularService.submitRequest(requestData);
    }
    return { success: false, message: 'ExtracurricularService não disponível', error: 'NO_EXTRACURRICULAR_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em submitExtracurricularRequest: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao submeter solicitação', error: 'SUBMIT_REQUEST_ERROR' };
  }
}

/**
 * Exposed API: Obtém lista de solicitações de atividades extracurriculares
 * Usado pelo frontend via google.script.run.getExtracurricularRequests(filters)
 * @param {Object} filters - Filtros opcionais
 * @returns {{success: boolean, data?: any[], message?: string}}
 */
function getExtracurricularRequests(filters) {
  try {
    _safeWebAppLog('info', 'getExtracurricularRequests chamado', { filters: filters || {} });
    if (typeof ExtracurricularService !== 'undefined' && ExtracurricularService.listRequests) {
      return ExtracurricularService.listRequests(filters || {});
    }
    return { success: false, message: 'ExtracurricularService não disponível', error: 'NO_EXTRACURRICULAR_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em getExtracurricularRequests: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao obter solicitações', error: 'GET_REQUESTS_ERROR' };
  }
}

/**
 * Exposed API: Obtém solicitações pendentes de aprovação
 * Usado pelo frontend via google.script.run.getPendingApprovals()
 * @returns {{success: boolean, data?: any[], message?: string}}
 */
function getPendingApprovals() {
  try {
    _safeWebAppLog('info', 'getPendingApprovals chamado');
    if (typeof ExtracurricularService !== 'undefined' && ExtracurricularService.listRequests) {
      const result = ExtracurricularService.listRequests({ status: 'pendente' });
      if (result.success && result.data) {
        // Filtrar apenas as que precisam de aprovação do usuário atual
        const currentUser = Session.getActiveUser().getEmail();
        const pendingForUser = result.data.filter(request => {
          const nextApprover = ExtracurricularService.getNextApprover(request);
          return nextApprover === currentUser;
        });
        return { success: true, data: pendingForUser };
      }
      return result;
    }
    return { success: false, message: 'ExtracurricularService não disponível', error: 'NO_EXTRACURRICULAR_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em getPendingApprovals: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao obter aprovações pendentes', error: 'GET_PENDING_APPROVALS_ERROR' };
  }
}

/**
 * Exposed API: Aprova uma solicitação de atividade extracurricular
 * Usado pelo frontend via google.script.run.approveExtracurricularRequest(requestId, comments)
 * @param {string} requestId - ID da solicitação
 * @param {string} comments - Comentários da aprovação
 * @returns {{success: boolean, data?: any, message?: string}}
 */
function approveExtracurricularRequest(requestId, comments) {
  try {
    _safeWebAppLog('info', 'approveExtracurricularRequest chamado', { requestId: requestId });
    if (typeof ExtracurricularService !== 'undefined' && ExtracurricularService.approveRequest) {
      return ExtracurricularService.approveRequest(requestId, comments || '');
    }
    return { success: false, message: 'ExtracurricularService não disponível', error: 'NO_EXTRACURRICULAR_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em approveExtracurricularRequest: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao aprovar solicitação', error: 'APPROVE_REQUEST_ERROR' };
  }
}

/**
 * Exposed API: Rejeita uma solicitação de atividade extracurricular
 * Usado pelo frontend via google.script.run.rejectExtracurricularRequest(requestId, comments)
 * @param {string} requestId - ID da solicitação
 * @param {string} comments - Comentários da rejeição
 * @returns {{success: boolean, data?: any, message?: string}}
 */
function rejectExtracurricularRequest(requestId, comments) {
  try {
    _safeWebAppLog('info', 'rejectExtracurricularRequest chamado', { requestId: requestId });
    if (typeof ExtracurricularService !== 'undefined' && ExtracurricularService.rejectRequest) {
      return ExtracurricularService.rejectRequest(requestId, comments || '');
    }
    return { success: false, message: 'ExtracurricularService não disponível', error: 'NO_EXTRACURRICULAR_SERVICE' };
  } catch (e) {
    _safeWebAppLog('error', 'Erro em rejectExtracurricularRequest: ' + (e && e.message ? e.message : e));
    return { success: false, message: 'Falha ao rejeitar solicitação', error: 'REJECT_REQUEST_ERROR' };
  }
}

/**
 * Get list of routes for frontend
 * @returns {Object} Response with route data
 */
function getRotaList() {
  try {
    if (typeof RotaService !== 'undefined' && RotaService.getAllRotas) {
      return RotaService.getAllRotas();
    }
    return { success: false, message: 'Serviço de rotas não disponível', data: [] };
  } catch (error) {
    return { success: false, message: 'Erro ao carregar rotas: ' + error.message, data: [] };
  }
}

/**
 * Update existing route
 * @param {Object} rotaData - Route data to update
 * @returns {Object} Response with operation result
 */
function updateRota(rotaData) {
  try {
    if (typeof RotaService !== 'undefined' && RotaService.updateRota) {
      return RotaService.updateRota(rotaData);
    }
    return { success: false, message: 'Serviço de rotas não disponível' };
  } catch (error) {
    return { success: false, message: 'Erro ao atualizar rota: ' + error.message };
  }
}

/**
 * Delete route by ID
 * @param {string} id - Route ID to delete
 * @returns {Object} Response with operation result
 */
function deleteRota(id) {
  try {
    if (typeof RotaService !== 'undefined' && RotaService.deleteRota) {
      return RotaService.deleteRota(id);
    }
    return { success: false, message: 'Serviço de rotas não disponível' };
  } catch (error) {
    return { success: false, message: 'Erro ao excluir rota: ' + error.message };
  }
}

/**
 * Process AI chat message
 * @param {string} message - User message
 * @param {Object} context - User context
 * @returns {Object} AI response
 */
function processMessage(message, context) {
  try {
    if (typeof ChatbotService !== 'undefined' && ChatbotService.processMessage) {
      return ChatbotService.processMessage(message, context);
    }
    return { 
      success: false, 
      message: 'Serviço de chat não disponível',
      response: 'Desculpe, o assistente de IA não está disponível no momento.'
    };
  } catch (error) {
    return { 
      success: false, 
      message: 'Erro no processamento da mensagem: ' + error.message,
      response: 'Ocorreu um erro ao processar sua mensagem.'
    };
  }
}
