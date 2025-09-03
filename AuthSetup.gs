/**
 * @file AuthSetup.gs
 * @description Script de configuração inicial para o sistema de autenticação do SIG-TE
 * @version 1.0.0
 */

/**
 * Configura o sistema de autenticação completo.
 * Execute esta função uma vez após a implementação.
 */
function setupAuthenticationSystem() {
  const setup = {
    timestamp: new Date(),
    steps: [],
    success: true
  };

  try {
    // 1. Verificar e criar planilha de logs
    setup.steps.push(setupLogsSheet());
    
    // 2. Configurar permissões iniciais
    setup.steps.push(setupInitialPermissions());
    
    // 3. Testar sistema de autenticação
    setup.steps.push(testAuthenticationSystem());
    
    // 4. Configurar triggers de limpeza
    setup.steps.push(setupCleanupTriggers());
    
    // 5. Gerar relatório inicial
    setup.steps.push(generateInitialReport());

    const failedSteps = setup.steps.filter(step => !step.success);
    setup.success = failedSteps.length === 0;

    LoggerService.logEvent('info', '[AuthSetup] Configuração do sistema de autenticação', {
      success: setup.success,
      totalSteps: setup.steps.length,
      failedSteps: failedSteps.length
    });

    return setup;

  } catch (error) {
    LoggerService.logEvent('error', '[AuthSetup] Erro na configuração', { error: error.message });
    return {
      timestamp: new Date(),
      success: false,
      error: error.message,
      steps: setup.steps
    };
  }
}

/**
 * Configura a planilha de logs.
 */
function setupLogsSheet() {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    let logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      logsSheet = ss.insertSheet('Logs');
      const headers = ['Timestamp', 'Nivel', 'Servico', 'Mensagem', 'Detalhes', 'Usuario', 'IP', 'UserAgent'];
      logsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      logsSheet.setFrozenRows(1);
      logsSheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      
      // Formatação condicional para níveis de log
      const range = logsSheet.getRange(2, 2, 1000, 1); // Coluna Nivel
      const rules = [
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo('ERROR')
          .setBackground('#fee2e2')
          .setFontColor('#dc2626')
          .setRanges([range])
          .build(),
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo('WARN')
          .setBackground('#fef3c7')
          .setFontColor('#d97706')
          .setRanges([range])
          .build(),
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo('INFO')
          .setBackground('#dbeafe')
          .setFontColor('#2563eb')
          .setRanges([range])
          .build()
      ];
      logsSheet.setConditionalFormatRules(rules);
    }

    return {
      step: 'setupLogsSheet',
      success: true,
      message: 'Planilha de logs configurada com sucesso'
    };

  } catch (error) {
    return {
      step: 'setupLogsSheet',
      success: false,
      message: 'Erro ao configurar planilha de logs: ' + error.message
    };
  }
}

/**
 * Configura permissões iniciais do sistema.
 */
function setupInitialPermissions() {
  try {
    // Registrar configuração inicial de permissões
    const permissionsConfig = {
      admin: ['read:all', 'write:all', 'delete:all', 'manage:users', 'view:reports'],
      secretario: ['read:students', 'write:students', 'read:routes', 'view:reports'],
      monitor: ['read:routes', 'write:incidents', 'read:students'],
      user: ['read:basic']
    };

    LoggerService.logEvent('info', '[AuthSetup] Configuração de permissões inicializada', { permissionsConfig });

    return {
      step: 'setupInitialPermissions',
      success: true,
      message: 'Permissões iniciais configuradas'
    };

  } catch (error) {
    return {
      step: 'setupInitialPermissions',
      success: false,
      message: 'Erro ao configurar permissões: ' + error.message
    };
  }
}

/**
 * Testa o sistema de autenticação.
 */
function testAuthenticationSystem() {
  try {
    const testResults = runAllLoginTests();
    
    return {
      step: 'testAuthenticationSystem',
      success: testResults.summary.failed === 0,
      message: `Testes executados: ${testResults.summary.passed}/${testResults.summary.total} passaram`,
      details: testResults
    };

  } catch (error) {
    return {
      step: 'testAuthenticationSystem',
      success: false,
      message: 'Erro nos testes: ' + error.message
    };
  }
}

/**
 * Configura triggers de limpeza automática.
 */
function setupCleanupTriggers() {
  try {
    // Remover triggers existentes de limpeza
    const triggers = ScriptApp.getProjectTriggers();
    triggers.forEach(trigger => {
      if (trigger.getHandlerFunction() === 'runLogCleanup') {
        ScriptApp.deleteTrigger(trigger);
      }
    });

    // Criar trigger para limpeza semanal de logs
    ScriptApp.newTrigger('runLogCleanup')
      .timeBased()
      .everyWeeks(1)
      .onWeekDay(ScriptApp.WeekDay.SUNDAY)
      .atHour(3)
      .create();

    return {
      step: 'setupCleanupTriggers',
      success: true,
      message: 'Triggers de limpeza configurados'
    };

  } catch (error) {
    return {
      step: 'setupCleanupTriggers',
      success: false,
      message: 'Erro ao configurar triggers: ' + error.message
    };
  }
}

/**
 * Gera relatório inicial do sistema.
 */
function generateInitialReport() {
  try {
    const report = LoginAuditService.generateLoginActivityReport();
    const securityCheck = performSecurityHealthCheck();

    LoggerService.logEvent('info', '[AuthSetup] Relatório inicial gerado', {
      loginReport: report.success,
      securityStatus: securityCheck.status
    });

    return {
      step: 'generateInitialReport',
      success: true,
      message: 'Relatório inicial gerado com sucesso'
    };

  } catch (error) {
    return {
      step: 'generateInitialReport',
      success: false,
      message: 'Erro ao gerar relatório: ' + error.message
    };
  }
}

/**
 * Função de limpeza automática de logs (executada por trigger).
 */
function runLogCleanup() {
  try {
    const retentionDays = CONFIG.LOGGING?.ROTATION_DAYS || 30;
    const result = LoginAuditService.cleanOldLogs(retentionDays);
    
    LoggerService.logEvent('info', '[AuthSetup] Limpeza automática de logs executada', {
      success: result.success,
      deletedCount: result.deletedCount || 0
    });

  } catch (error) {
    LoggerService.logEvent('error', '[AuthSetup] Erro na limpeza automática', { error: error.message });
  }
}

/**
 * Verifica status do sistema de autenticação.
 */
function checkAuthSystemStatus() {
  const status = {
    timestamp: new Date(),
    components: {},
    overall: 'HEALTHY'
  };

  try {
    // Verificar AuthService
    status.components.authService = {
      available: typeof AuthService !== 'undefined',
      healthy: false
    };

    if (status.components.authService.available) {
      const authInit = AuthService.initialize();
      status.components.authService.healthy = authInit.success;
    }

    // Verificar LoginAuditService
    status.components.loginAuditService = {
      available: typeof LoginAuditService !== 'undefined',
      healthy: false
    };

    if (status.components.loginAuditService.available) {
      const auditInit = LoginAuditService.initialize();
      status.components.loginAuditService.healthy = auditInit.success;
    }

    // Verificar planilha de logs
    status.components.logsSheet = {
      accessible: false,
      rowCount: 0
    };

    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const logsSheet = ss.getSheetByName('Logs');
      if (logsSheet) {
        status.components.logsSheet.accessible = true;
        status.components.logsSheet.rowCount = logsSheet.getLastRow();
      }
    } catch (error) {
      status.components.logsSheet.error = error.message;
    }

    // Verificar segurança
    const securityCheck = performSecurityHealthCheck();
    status.components.security = {
      status: securityCheck.status,
      checks: securityCheck.checks
    };

    // Determinar status geral
    const unhealthyComponents = Object.values(status.components)
      .filter(comp => comp.healthy === false || comp.accessible === false || comp.status === 'CRITICAL');

    if (unhealthyComponents.length > 0) {
      status.overall = unhealthyComponents.length > 2 ? 'CRITICAL' : 'DEGRADED';
    }

    return status;

  } catch (error) {
    status.overall = 'CRITICAL';
    status.error = error.message;
    return status;
  }
}
