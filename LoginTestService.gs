/**
 * @file LoginTestService.gs
 * @description Testes para o sistema de autenticação e auditoria de logins do SIG-TE
 * @version 1.0.0
 */

/**
 * Executa todos os testes do sistema de login.
 * @returns {Object} Resultado dos testes.
 */
function runAllLoginTests() {
  const results = {
    timestamp: new Date(),
    tests: [],
    summary: { passed: 0, failed: 0, total: 0 }
  };

  // Lista de testes a executar
  const tests = [
    { name: 'testAuthServiceInitialization', func: testAuthServiceInitialization },
    { name: 'testUserAuthentication', func: testUserAuthentication },
    { name: 'testPermissionSystem', func: testPermissionSystem },
    { name: 'testLoginLogging', func: testLoginLogging },
    { name: 'testLoginAuditService', func: testLoginAuditService },
    { name: 'testLoginStatistics', func: testLoginStatistics }
  ];

  tests.forEach(test => {
    try {
      const result = test.func();
      results.tests.push({
        name: test.name,
        status: result.success ? 'PASSED' : 'FAILED',
        message: result.message,
        details: result.details || {}
      });
      
      if (result.success) {
        results.summary.passed++;
      } else {
        results.summary.failed++;
      }
    } catch (error) {
      results.tests.push({
        name: test.name,
        status: 'ERROR',
        message: error.message,
        details: { stack: error.stack }
      });
      results.summary.failed++;
    }
    results.summary.total++;
  });

  // Log dos resultados
  LoggerService.logEvent('info', '[LoginTestService] Testes de login executados', {
    passed: results.summary.passed,
    failed: results.summary.failed,
    total: results.summary.total
  });

  return results;
}

/**
 * Testa a inicialização do AuthService.
 */
function testAuthServiceInitialization() {
  try {
    if (typeof AuthService === 'undefined') {
      return { success: false, message: 'AuthService não está definido' };
    }

    const initResult = AuthService.initialize();
    if (!initResult.success) {
      return { success: false, message: 'Falha na inicialização: ' + initResult.message };
    }

    return { success: true, message: 'AuthService inicializado com sucesso' };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Testa a autenticação de usuário.
 */
function testUserAuthentication() {
  try {
    const authResult = AuthService.authenticate();
    
    if (!authResult.success) {
      return { success: false, message: 'Falha na autenticação: ' + authResult.message };
    }

    if (!authResult.user || !authResult.user.email) {
      return { success: false, message: 'Dados do usuário incompletos' };
    }

    return { 
      success: true, 
      message: 'Autenticação funcionando corretamente',
      details: { userEmail: authResult.user.email, role: authResult.user.role }
    };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Testa o sistema de permissões.
 */
function testPermissionSystem() {
  try {
    const testUser = {
      email: 'test@example.com',
      role: 'admin',
      permissions: ['read:all', 'write:all']
    };

    const hasReadPermission = AuthService.hasPermission(testUser, 'read:all');
    const hasWritePermission = AuthService.hasPermission(testUser, 'write:all');
    const hasInvalidPermission = AuthService.hasPermission(testUser, 'invalid:permission');

    if (!hasReadPermission || !hasWritePermission || hasInvalidPermission) {
      return { success: false, message: 'Sistema de permissões não está funcionando corretamente' };
    }

    return { success: true, message: 'Sistema de permissões funcionando corretamente' };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Testa o registro de logins na planilha.
 */
function testLoginLogging() {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      return { success: false, message: 'Planilha de logs não encontrada' };
    }

    const initialRowCount = logsSheet.getLastRow();
    
    // Simular um login de teste
    const testUser = {
      email: 'test.login@sigte.com',
      name: 'Usuário Teste',
      role: 'user',
      permissions: ['read:basic'],
      sessionId: 'test-session-' + Date.now(),
      loginTime: new Date()
    };

    AuthService.logUserLogin(testUser);
    
    const finalRowCount = logsSheet.getLastRow();
    
    if (finalRowCount <= initialRowCount) {
      return { success: false, message: 'Log de login não foi registrado na planilha' };
    }

    return { 
      success: true, 
      message: 'Registro de login funcionando corretamente',
      details: { initialRows: initialRowCount, finalRows: finalRowCount }
    };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Testa o LoginAuditService.
 */
function testLoginAuditService() {
  try {
    if (typeof LoginAuditService === 'undefined') {
      return { success: false, message: 'LoginAuditService não está definido' };
    }

    const initResult = LoginAuditService.initialize();
    if (!initResult.success) {
      return { success: false, message: 'Falha na inicialização do LoginAuditService' };
    }

    const reportResult = LoginAuditService.generateLoginActivityReport();
    if (!reportResult.success) {
      return { success: false, message: 'Falha ao gerar relatório de atividade' };
    }

    return { success: true, message: 'LoginAuditService funcionando corretamente' };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Testa as estatísticas de login.
 */
function testLoginStatistics() {
  try {
    const stats = AuthService.getLoginStatistics();
    
    if (typeof stats.totalLogins !== 'number' || 
        typeof stats.uniqueUsers !== 'number' || 
        typeof stats.todayLogins !== 'number') {
      return { success: false, message: 'Estatísticas de login com formato inválido' };
    }

    return { 
      success: true, 
      message: 'Estatísticas de login funcionando corretamente',
      details: stats
    };
  } catch (error) {
    return { success: false, message: 'Erro no teste: ' + error.message };
  }
}

/**
 * Executa teste de carga simulando múltiplos logins.
 * @param {number} userCount - Número de usuários para simular.
 */
function runLoginLoadTest(userCount = 10) {
  try {
    const startTime = new Date();
    const results = [];

    for (let i = 0; i < userCount; i++) {
      const testUser = {
        email: `testuser${i}@sigte.com`,
        name: `Usuário Teste ${i}`,
        role: i % 3 === 0 ? 'admin' : i % 2 === 0 ? 'secretario' : 'user',
        permissions: AuthService.getPermissionsForRole(i % 3 === 0 ? 'admin' : i % 2 === 0 ? 'secretario' : 'user'),
        sessionId: `load-test-${i}-${Date.now()}`,
        loginTime: new Date()
      };

      const loginStart = new Date();
      AuthService.logUserLogin(testUser);
      const loginEnd = new Date();

      results.push({
        user: testUser.email,
        duration: loginEnd - loginStart,
        success: true
      });
    }

    const endTime = new Date();
    const totalDuration = endTime - startTime;

    LoggerService.logEvent('info', '[LoginTestService] Teste de carga concluído', {
      userCount: userCount,
      totalDuration: totalDuration,
      averageDuration: totalDuration / userCount
    });

    return {
      success: true,
      userCount: userCount,
      totalDuration: totalDuration,
      averageDuration: totalDuration / userCount,
      results: results
    };

  } catch (error) {
    LoggerService.logEvent('error', '[LoginTestService] Erro no teste de carga', { error: error.message });
    return { success: false, message: 'Erro no teste de carga: ' + error.message };
  }
}

/**
 * Limpa dados de teste da planilha de logs.
 */
function cleanTestData() {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      return { success: false, message: 'Planilha de logs não encontrada' };
    }

    const data = logsSheet.getDataRange().getValues();
    const headers = data[0];
    const userIndex = headers.indexOf('Usuario');
    
    let deletedCount = 0;
    
    // Remover linhas de teste (de trás para frente)
    for (let i = data.length - 1; i >= 1; i--) {
      const userEmail = data[i][userIndex];
      if (userEmail && (userEmail.includes('test') || userEmail.includes('teste'))) {
        logsSheet.deleteRow(i + 1);
        deletedCount++;
      }
    }

    LoggerService.logEvent('info', '[LoginTestService] Dados de teste limpos', { deletedCount: deletedCount });

    return {
      success: true,
      deletedCount: deletedCount,
      message: `${deletedCount} registros de teste removidos`
    };

  } catch (error) {
    LoggerService.logEvent('error', '[LoginTestService] Erro ao limpar dados de teste', { error: error.message });
    return { success: false, message: 'Erro na limpeza: ' + error.message };
  }
}
