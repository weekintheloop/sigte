/**
 * @file ErrorHandler.gs
 * @description Módulo centralizado para tratamento de erros no backend.
 * @version 1.0.0
 */

/**
 * @namespace ErrorHandler
 * @description Encapsula a lógica de tratamento de erros.
 */
const ErrorHandler = (function() {

  /**
   * @typedef {Object} ErrorResponse
   * @property {boolean} success - Sempre `false` para erros.
   * @property {string} message - Mensagem de erro amigável para o usuário.
   * @property {string} error - Código de erro técnico.
   * @property {string} [details] - Detalhes técnicos do erro (opcional).
   */

  /**
   * Mapeamento de tipos de erro para respostas padronizadas.
   * @private
   */
  const ERROR_MAP = {
    'INVALID_REQUEST': { message: 'Requisição inválida', code: 'INVALID_REQUEST' },
    'NO_POST_DATA': { message: 'Nenhum dado foi enviado na requisição', code: 'NO_POST_DATA' },
    'INVALID_JSON': { message: 'Dados JSON inválidos', code: 'INVALID_JSON' },
    'NO_ACTION': { message: 'Ação não especificada', code: 'NO_ACTION' },
    'UNSUPPORTED_ACTION': { message: 'Ação não suportada', code: 'UNSUPPORTED_ACTION' },
    'INTERNAL_SERVER_ERROR': { message: 'Erro interno do servidor', code: 'INTERNAL_SERVER_ERROR' },
    'SPREADSHEET_ACCESS_ERROR': { message: 'Erro ao acessar a planilha de dados', code: 'SPREADSHEET_ACCESS_ERROR' },
    'SHEET_NOT_FOUND': { message: 'Aba não encontrada na planilha', code: 'SHEET_NOT_FOUND' },
    'MISSING_REQUIRED_DATA': { message: 'Dados obrigatórios não fornecidos', code: 'MISSING_REQUIRED_DATA' },
    'DEFAULT': { message: 'Ocorreu um erro inesperado', code: 'UNEXPECTED_ERROR' }
  };

  /**
   * Loga um erro de forma segura, verificando a existência do LoggerService.
   * @private
   * @param {string} context - O contexto onde o erro ocorreu (ex: 'doPost').
   * @param {Error} error - O objeto de erro.
   * @param {Object} [additionalInfo={}] - Informações adicionais para o log.
   */
  function _safeLogError(context, error, additionalInfo = {}) {
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('error', `[${context}] ${error.message}`, {
        stack: error.stack,
        ...additionalInfo
      });
    }
  }

  /**
   * Manipula um erro, logando-o e retornando uma resposta JSON padronizada.
   * @param {Error} error - O objeto de erro capturado.
   * @param {string} context - O contexto da operação (ex: 'doPost', 'processFrequencia').
   * @param {string} [errorType='DEFAULT'] - O tipo de erro para mapeamento.
   * @returns {GoogleAppsScript.Content.TextOutput} Resposta JSON de erro.
   */
  function handleError(error, context, errorType = 'DEFAULT') {
    // Garantir que temos um Error object
    var errObj = error instanceof Error ? error : (error ? new Error(String(error)) : new Error('Unknown error'));
    _safeLogError(context, errObj);

    const errorInfo = ERROR_MAP[errorType] || ERROR_MAP['DEFAULT'];

    /** @type {ErrorResponse} */
    const response = {
      success: false,
      message: errorInfo.message,
      error: errorInfo.code
      // intentionally omitting stack/details from public response to avoid leaking internals
    };

    var payload = JSON.stringify(response);

    // Se ContentService não estiver disponível (por exemplo em testes), retornar string simples
    if (typeof ContentService === 'undefined' || !ContentService.createTextOutput) {
      return payload;
    }

    return ContentService
      .createTextOutput(payload)
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Expor a função pública
  return {
    handleError: handleError
  };

})();
