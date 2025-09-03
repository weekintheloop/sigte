/**
 * @file SecurityHelper.gs
 * @description Funções auxiliares de segurança e utilitários para o sistema de autenticação
 * @version 1.0.0
 */

/**
 * Valida se um email tem formato válido.
 * @param {string} email - Email para validar.
 * @returns {boolean} True se válido.
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Gera hash seguro para dados sensíveis usando SHA-256.
 * @param {string} data - Dados para hash.
 * @returns {string} Hash dos dados.
 */
function secureHash(data) {
  if (!data) return '';
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data)
    .map(byte => (byte + 256).toString(16).slice(-2))
    .join('');
}

/**
 * Verifica força da senha.
 * @param {string} password - Senha para verificar.
 * @returns {Object} Resultado da verificação.
 */
function checkPasswordStrength(password) {
  const result = {
    score: 0,
    feedback: [],
    strong: false
  };

  if (!password) {
    result.feedback.push('Senha é obrigatória');
    return result;
  }

  if (password.length >= 8) {
    result.score += 1;
  } else {
    result.feedback.push('Senha deve ter pelo menos 8 caracteres');
  }

  if (/[A-Z]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Adicione pelo menos uma letra maiúscula');
  }

  if (/[a-z]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Adicione pelo menos uma letra minúscula');
  }

  if (/\d/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Adicione pelo menos um número');
  }

  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Adicione pelo menos um caractere especial');
  }

  result.strong = result.score >= 4;
  
  if (result.strong) {
    result.feedback = ['Senha forte'];
  }

  return result;
}

/**
 * Sanitiza entrada de usuário para prevenir XSS.
 * @param {string} input - Entrada para sanitizar.
 * @returns {string} Entrada sanitizada.
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') {
    return String(input || '');
  }
  
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Verifica se IP está na lista de IPs permitidos.
 * @param {string} ip - IP para verificar.
 * @returns {boolean} True se permitido.
 */
function isAllowedIP(ip) {
  // Lista de IPs permitidos (configurar conforme necessário)
  const allowedIPs = [
    '127.0.0.1',
    'localhost',
    'Sistema Interno'
  ];
  
  return allowedIPs.includes(ip) || ip.startsWith('192.168.') || ip.startsWith('10.');
}

/**
 * Gera token de sessão seguro.
 * @returns {string} Token de sessão.
 */
function generateSecureToken() {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2);
  const uuid = Utilities.getUuid();
  
  return Utilities.base64Encode(`${timestamp}-${random}-${uuid}`);
}

/**
 * Verifica se sessão é válida baseada no tempo.
 * @param {Date} loginTime - Horário do login.
 * @param {number} timeoutMs - Timeout em milissegundos.
 * @returns {boolean} True se sessão válida.
 */
function isSessionValid(loginTime, timeoutMs = 3600000) { // 1 hora padrão
  if (!loginTime) return false;
  
  const now = new Date();
  const sessionAge = now - new Date(loginTime);
  
  return sessionAge < timeoutMs;
}

/**
 * Limita tentativas de login por usuário.
 * @param {string} userEmail - Email do usuário.
 * @returns {Object} Status das tentativas.
 */
function checkLoginAttempts(userEmail) {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      return { allowed: true, attempts: 0 };
    }

    const data = logsSheet.getDataRange().getValues();
    const headers = data[0];
    const userIndex = headers.indexOf('Usuario');
    const messageIndex = headers.indexOf('Mensagem');
    const timestampIndex = headers.indexOf('Timestamp');

    // Verificar tentativas de login nas últimas 15 minutos
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    
    const recentAttempts = data.slice(1)
      .filter(row => {
        const rowDate = new Date(row[timestampIndex]);
        return row[userIndex] === userEmail && 
               rowDate >= fifteenMinutesAgo &&
               (row[messageIndex].includes('Login') || row[messageIndex].includes('Erro na autenticação'));
      });

    const maxAttempts = CONFIG.SECURITY?.MAX_LOGIN_ATTEMPTS || 5;
    
    return {
      allowed: recentAttempts.length < maxAttempts,
      attempts: recentAttempts.length,
      maxAttempts: maxAttempts,
      lockedUntil: recentAttempts.length >= maxAttempts ? 
        new Date(Date.now() + (CONFIG.SECURITY?.LOCKOUT_DURATION_MS || 900000)) : null
    };

  } catch (error) {
    LoggerService.logEvent('error', '[SecurityHelper] Erro ao verificar tentativas de login', { error: error.message });
    return { allowed: true, attempts: 0 }; // Permitir em caso de erro
  }
}

/**
 * Registra tentativa de login falhada.
 * @param {string} userEmail - Email do usuário.
 * @param {string} reason - Motivo da falha.
 */
function logFailedLoginAttempt(userEmail, reason) {
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    let logsSheet = ss.getSheetByName('Logs');
    
    if (!logsSheet) {
      logsSheet = ss.insertSheet('Logs');
      const headers = ['Timestamp', 'Nivel', 'Servico', 'Mensagem', 'Detalhes', 'Usuario', 'IP', 'UserAgent'];
      logsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    const failureData = [
      new Date(),
      'WARN',
      'AuthService',
      'Tentativa de login falhada',
      JSON.stringify({
        reason: reason,
        userEmail: userEmail,
        timestamp: new Date().toISOString()
      }),
      userEmail || 'Desconhecido',
      'Sistema Interno',
      'Google Apps Script'
    ];

    logsSheet.appendRow(failureData);

  } catch (error) {
    console.error('[SecurityHelper] Erro ao registrar tentativa falhada:', error.message);
  }
}

/**
 * Obtém configurações de segurança atuais.
 * @returns {Object} Configurações de segurança.
 */
function getSecurityConfig() {
  return {
    authenticationEnabled: CONFIG.SECURITY?.ENABLE_AUTHENTICATION || true,
    sessionTimeout: CONFIG.SECURITY?.SESSION_TIMEOUT_MS || 3600000,
    maxLoginAttempts: CONFIG.SECURITY?.MAX_LOGIN_ATTEMPTS || 5,
    lockoutDuration: CONFIG.SECURITY?.LOCKOUT_DURATION_MS || 900000,
    auditLogEnabled: CONFIG.SECURITY?.ENABLE_AUDIT_LOG || true,
    requireHttps: CONFIG.SECURITY?.REQUIRE_HTTPS || true
  };
}

/**
 * Verifica integridade do sistema de segurança.
 * @returns {Object} Resultado da verificação.
 */
function performSecurityHealthCheck() {
  const checks = {
    timestamp: new Date(),
    status: 'HEALTHY',
    checks: {}
  };

  try {
    // Verificar AuthService
    checks.checks.authService = {
      available: typeof AuthService !== 'undefined',
      initialized: false
    };

    if (checks.checks.authService.available) {
      try {
        const initResult = AuthService.initialize();
        checks.checks.authService.initialized = initResult.success;
      } catch (error) {
        checks.checks.authService.error = error.message;
        checks.status = 'DEGRADED';
      }
    } else {
      checks.status = 'CRITICAL';
    }

    // Verificar LoginAuditService
    checks.checks.loginAuditService = {
      available: typeof LoginAuditService !== 'undefined',
      initialized: false
    };

    if (checks.checks.loginAuditService.available) {
      try {
        const initResult = LoginAuditService.initialize();
        checks.checks.loginAuditService.initialized = initResult.success;
      } catch (error) {
        checks.checks.loginAuditService.error = error.message;
      }
    }

    // Verificar acesso à planilha de logs
    checks.checks.logsAccess = {
      accessible: false
    };

    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const logsSheet = ss.getSheetByName('Logs');
      checks.checks.logsAccess.accessible = !!logsSheet;
      checks.checks.logsAccess.rowCount = logsSheet ? logsSheet.getLastRow() : 0;
    } catch (error) {
      checks.checks.logsAccess.error = error.message;
      checks.status = 'DEGRADED';
    }

    // Verificar configurações de segurança
    const securityConfig = getSecurityConfig();
    checks.checks.securityConfig = {
      valid: securityConfig.authenticationEnabled && 
             securityConfig.sessionTimeout > 0 &&
             securityConfig.maxLoginAttempts > 0
    };

  } catch (error) {
    checks.status = 'CRITICAL';
    checks.error = error.message;
  }

  return checks;
}
