/**
 * @file AuthService.gs
 * @description Serviço de autenticação e autorização para o SIG-TE com Google OAuth e registro de logins.
 * @version 2.0.0
 */

if (typeof globalThis.AuthService === 'undefined') {
  globalThis.AuthService = (function() {
  'use strict';

  /**
   * Inicializa o serviço de autenticação.
   * @returns {Object} Status da inicialização.
   */
  function initialize() {
    try {
      // Use um log seguro caso o LoggerService não esteja pronto
      if (typeof LoggerService !== 'undefined' && LoggerService && typeof LoggerService.logEvent === 'function') {
        LoggerService.logEvent('info', '[AuthService] Authentication Service initialized successfully.');
      } else {
        console.log('[INFO] [AuthService] Authentication Service initialized successfully.');
      }
      return { success: true, message: 'AuthService initialized.' };
    } catch (e) {
      console.error('[AuthService] Initialization failed: ' + e.message);
      return { success: false, message: 'AuthService initialization failed: ' + e.message };
    }
  }

  /**
   * Autentica um usuário com Google OAuth ou credenciais locais.
   * Aceita tanto { email, password } quanto { idToken } (id_token do Google Identity).
   * @param {Object} credentials - As credenciais do usuário ou idToken.
   * @returns {Object} Resultado da autenticação.
   */
  function authenticate(credentials) {
    try {
      // 1) Se veio um idToken (Google Identity), validar e autenticar por email
      if (credentials && credentials.idToken) {
        try {
          const payload = verifyIdToken(String(credentials.idToken));
          if (!payload || !payload.email) {
            logFailedLoginAttempt(payload && payload.email ? payload.email : '', 'id_token inválido');
            return { success: false, message: 'id_token inválido' };
          }

          const email = payload.email;
          // Buscar usuário no repositório (compatibilizar com formatos retornados)
          const secretariesResult = DataService.getByEntity('SECRETARIOS');
          const monitorsResult = DataService.getByEntity('MONITORES');

          const secretaries = (secretariesResult && secretariesResult.success && Array.isArray(secretariesResult.data)) ? secretariesResult.data :
                               (Array.isArray(secretariesResult) ? secretariesResult : []);
          const monitors = (monitorsResult && monitorsResult.success && Array.isArray(monitorsResult.data)) ? monitorsResult.data :
                           (Array.isArray(monitorsResult) ? monitorsResult : []);

          const allUsers = [...secretaries, ...monitors];
          const userRecord = allUsers.find(u => u.Email && u.Email.toLowerCase() === email.toLowerCase());

          if (!userRecord) {
            // usuário válido no Google mas não cadastrado no sistema
            logFailedLoginAttempt(email, 'Usuário não cadastrado no sistema');
            return { success: false, message: 'Usuário autenticado pelo Google, mas não possui conta no sistema.' };
          }

          const userRole = determineUserRole(userRecord.Email);
          const user = {
            email: userRecord.Email,
            name: userRecord.Nome || userRecord.Email.split('@')[0],
            role: userRole,
            permissions: getPermissionsForRole(userRole),
            loginTime: new Date(),
            sessionId: generateSecureToken()
          };

          logUserLogin(user);
          return { success: true, user: user, message: 'Usuário autenticado via Google.' };

        } catch (err) {
          logFailedLoginAttempt('', 'Erro na validação do id_token: ' + err.message);
          return { success: false, message: 'Erro na validação do id_token: ' + err.message };
        }
      }

      // 2) Caso normal: email + password (legacy)
      const email = credentials ? credentials.email : null;
      const password = credentials ? credentials.password : null;

      if (!email || !password) {
        logFailedLoginAttempt(email || '', 'Credenciais ausentes');
        return { success: false, message: 'Email e senha são obrigatórios.' };
      }

      const loginAttempts = checkLoginAttempts(email);
      if (!loginAttempts.allowed) {
        logFailedLoginAttempt(email, 'Muitas tentativas de login');
        return {
          success: false,
          message: `Muitas tentativas de login. Tente novamente após ${new Date(loginAttempts.lockedUntil).toLocaleTimeString('pt-BR')}.`
        };
      }

      const secretariesResult = DataService.getByEntity('SECRETARIOS');
      const monitorsResult = DataService.getByEntity('MONITORES');

      if (!secretariesResult.success || !monitorsResult.success) {
        return Utils.handleError('Erro ao acessar dados de usuários.', 'AuthService.authenticate');
      }

      const allUsers = [...(secretariesResult.data || []), ...(monitorsResult.data || [])];
      const userRecord = allUsers.find(u => u.Email && u.Email.toLowerCase() === email.toLowerCase());

      if (!userRecord || userRecord.Senha !== password) {
        logFailedLoginAttempt(email, 'Credenciais inválidas');
        return { success: false, message: 'Email ou senha inválidos.' };
      }

      const userRole = determineUserRole(userRecord.Email);
      const user = {
        email: userRecord.Email,
        name: userRecord.Nome || userRecord.Email.split('@')[0],
        role: userRole,
        permissions: getPermissionsForRole(userRole),
        loginTime: new Date(),
        sessionId: generateSecureToken()
      };

      logUserLogin(user);

      return {
        success: true,
        user: user,
        message: 'Usuário autenticado com sucesso.'
      };

    } catch (error) {
      logFailedLoginAttempt((credentials && credentials.email) ? credentials.email : '', 'Erro no sistema: ' + error.message);
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent('error', '[AuthService] Erro na autenticação', { error: error.message });
      }
      return {
        success: false,
        message: 'Erro na autenticação: ' + error.message
      };
    }
  }

  /**
   * Verifica a validade de um id_token JWT emitido pelo Google e retorna o payload.
   * Lança erro se o token for inválido.
   * @param {string} idToken
   * @returns {Object} payload do token (email, sub, exp, etc.)
   */
  function verifyIdToken(idToken) {
    if (!idToken) throw new Error('idToken ausente');
    // Preferir usar tokeninfo (simples) — exige UrlFetchApp
    try {
      const CLIENT_ID = PropertiesService.getScriptProperties().getProperty('GOOGLE_AUTH_CLIENT_ID');
      if (!CLIENT_ID) throw new Error('GOOGLE_AUTH_CLIENT_ID não configurado nas Script Properties');
      const url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
      const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      const code = resp.getResponseCode ? resp.getResponseCode() : (resp.getResponseCode && resp.getResponseCode());
      const text = resp.getContentText && typeof resp.getContentText === 'function' ? resp.getContentText() : (resp.getContentText || '');
      const obj = text ? JSON.parse(text) : null;
      if (!obj) throw new Error('Resposta inválida do tokeninfo');
      // Verificações mínimas
      if (obj.aud !== CLIENT_ID) throw new Error('Token audience inválido');
      if (obj.iss !== 'accounts.google.com' && obj.iss !== 'https://accounts.google.com') throw new Error('Issuer inválido');
      if (obj.exp && (parseInt(obj.exp, 10) * 1000) < Date.now()) throw new Error('Token expirado');
      return obj;
    } catch (e) {
      throw new Error('Falha ao validar id_token: ' + (e && e.message ? e.message : String(e)));
    }
  }

  /**
   * Verifica se um usuário tem uma determinada permissão.
   * @param {Object} user - O objeto do usuário.
   * @param {string} permission - A permissão a ser verificada.
   * @returns {boolean} True se o usuário tiver a permissão, false caso contrário.
   */
  function hasPermission(user, permission) {
    if (!user || !Array.isArray(user.permissions)) {
      return false;
    }
    return user.permissions.includes(permission);
  }

  /**
   * Determina o papel do usuário baseado no email.
   * @param {string} email - Email do usuário.
   * @returns {string} Papel do usuário.
   */
  function determineUserRole(email) {
    if (!email) return 'guest';
    
    // Administradores do sistema
    const adminEmails = [
      'admin@sigte.com',
      'administrador@florianopolis.sc.gov.br'
    ];
    
    if (adminEmails.includes(email.toLowerCase())) {
      return 'admin';
    }
    
    // Secretários escolares
    if (email.includes('escola') || email.includes('secretaria')) {
      return 'secretario';
    }
    
    // Monitores
    if (email.includes('monitor')) {
      return 'monitor';
    }
    
    // Usuário padrão
    return 'user';
  }
  
  /**
   * Obtém permissões baseadas no papel do usuário.
   * @param {string} role - Papel do usuário.
   * @returns {string[]} Lista de permissões.
   */
  function getPermissionsForRole(role) {
    const permissions = {
      'admin': ['read:all', 'write:all', 'delete:all', 'manage:users', 'view:reports'],
      'secretario': ['read:students', 'write:students', 'read:routes', 'view:reports'],
      'monitor': ['read:routes', 'write:incidents', 'read:students'],
      'user': ['read:basic'],
      'guest': []
    };
    
    return permissions[role] || permissions['guest'];
  }
  
  /**
   * Registra o login do usuário na planilha de logs.
   * @param {Object} user - Dados do usuário.
   */
  function logUserLogin(user) {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      let logsSheet = ss.getSheetByName('Logs');
      
      // Criar aba de logs se não existir
      if (!logsSheet) {
        logsSheet = ss.insertSheet('Logs');
        const headers = ['Timestamp', 'Nivel', 'Servico', 'Mensagem', 'Detalhes', 'Usuario', 'IP', 'UserAgent'];
        logsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        logsSheet.setFrozenRows(1);
        logsSheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      }
      
      // Obter informações da sessão
      const userAgent = 'Google Apps Script';
      const ip = 'Sistema Interno';
      
      // Registrar login
      const loginData = [
        new Date(),
        'INFO',
        'AuthService',
        'Login realizado com sucesso',
        JSON.stringify({
          email: user.email,
          role: user.role,
          sessionId: user.sessionId,
          permissions: user.permissions
        }),
        user.email,
        ip,
        userAgent
      ];
      
      logsSheet.appendRow(loginData);
      
      // Log no sistema também
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent('info', '[AuthService] Login registrado', {
          user: user.email,
          role: user.role,
          sessionId: user.sessionId
        });
      }
      
    } catch (error) {
      console.error('[AuthService] Erro ao registrar login:', error.message);
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent('error', '[AuthService] Erro ao registrar login', { error: error.message });
      }
    }
  }
  
  /**
   * Registra logout do usuário.
   * @param {Object} user - Dados do usuário.
   */
  function logUserLogout(user) {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const logsSheet = ss.getSheetByName('Logs');
      
      if (logsSheet) {
        const logoutData = [
          new Date(),
          'INFO',
          'AuthService',
          'Logout realizado',
          JSON.stringify({
            email: user.email,
            sessionId: user.sessionId,
            sessionDuration: new Date() - user.loginTime
          }),
          user.email,
          'Sistema Interno',
          'Google Apps Script'
        ];
        
        logsSheet.appendRow(logoutData);
      }
      
    } catch (error) {
      console.error('[AuthService] Erro ao registrar logout:', error.message);
    }
  }
  
  /**
   * Obtém histórico de logins de um usuário.
   * @param {string} userEmail - Email do usuário.
   * @param {number} limit - Limite de registros (padrão: 50).
   * @returns {Array} Histórico de logins.
   */
  function getUserLoginHistory(userEmail, limit = 50) {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const logsSheet = ss.getSheetByName('Logs');
      
      if (!logsSheet) {
        return [];
      }
      
      const data = logsSheet.getDataRange().getValues();
      const headers = data[0];
      const userIndex = headers.indexOf('Usuario');
      const messageIndex = headers.indexOf('Mensagem');
      
      if (userIndex === -1) {
        return [];
      }
      
      // Filtrar logins do usuário
      const userLogins = data.slice(1)
        .filter(row => row[userIndex] === userEmail && 
                      (row[messageIndex].includes('Login') || row[messageIndex].includes('Logout')))
        .slice(-limit)
        .map(row => {
          const logEntry = {};
          headers.forEach((header, index) => {
            logEntry[header] = row[index];
          });
          return logEntry;
        });
      
      return userLogins;
      
    } catch (error) {
      LoggerService.logEvent('error', '[AuthService] Erro ao obter histórico de logins', { error: error.message });
      return [];
    }
  }
  
  /**
   * Verifica tentativas de login para prevenção de ataques de força bruta.
   * @param {string} email - Email do usuário.
   * @returns {Object} Status das tentativas de login.
   */
  function checkLoginAttempts(email) {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      let attemptsSheet = ss.getSheetByName('LoginAttempts');
      
      // Criar aba se não existir
      if (!attemptsSheet) {
        attemptsSheet = ss.insertSheet('LoginAttempts');
        const headers = ['Email', 'Attempts', 'LastAttempt', 'LockedUntil'];
        attemptsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        attemptsSheet.setFrozenRows(1);
      }
      
      const data = attemptsSheet.getDataRange().getValues();
      const now = new Date();
      
      // Procurar registro do usuário
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] === email) {
          const attempts = data[i][1] || 0;
          const lockedUntil = data[i][3] ? new Date(data[i][3]) : null;
          
          // Verificar se ainda está bloqueado
          if (lockedUntil && now < lockedUntil) {
            return { allowed: false, attempts: attempts, lockedUntil: lockedUntil };
          }
          
          // Verificar limite de tentativas (5 tentativas em 15 minutos)
          if (attempts >= 5) {
            const lockTime = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutos
            attemptsSheet.getRange(i + 1, 4).setValue(lockTime);
            return { allowed: false, attempts: attempts, lockedUntil: lockTime };
          }
          
          return { allowed: true, attempts: attempts };
        }
      }
      
      // Usuário não encontrado - primeira tentativa
      return { allowed: true, attempts: 0 };
      
    } catch (error) {
      console.error('[AuthService] Erro ao verificar tentativas de login:', error.message);
      return { allowed: true, attempts: 0 }; // Permitir em caso de erro
    }
  }
  
  /**
   * Registra tentativa de login falhada.
   * @param {string} email - Email do usuário.
   * @param {string} reason - Motivo da falha.
   */
  function logFailedLoginAttempt(email, reason) {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      let attemptsSheet = ss.getSheetByName('LoginAttempts');
      let logsSheet = ss.getSheetByName('Logs');
      
      // Criar aba de tentativas se não existir
      if (!attemptsSheet) {
        attemptsSheet = ss.insertSheet('LoginAttempts');
        const headers = ['Email', 'Attempts', 'LastAttempt', 'LockedUntil'];
        attemptsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        attemptsSheet.setFrozenRows(1);
      }
      
      const now = new Date();
      const data = attemptsSheet.getDataRange().getValues();
      let userRowIndex = -1;
      
      // Procurar registro do usuário
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] === email) {
          userRowIndex = i + 1;
          break;
        }
      }
      
      if (userRowIndex > 0) {
        // Atualizar registro existente
        const currentAttempts = data[userRowIndex - 1][1] || 0;
        attemptsSheet.getRange(userRowIndex, 2).setValue(currentAttempts + 1);
        attemptsSheet.getRange(userRowIndex, 3).setValue(now);
      } else {
        // Criar novo registro
        attemptsSheet.appendRow([email, 1, now, null]);
      }
      
      // Registrar no log geral
      if (logsSheet) {
        const logData = [
          now,
          'WARNING',
          'AuthService',
          'Tentativa de login falhada',
          JSON.stringify({ email: email, reason: reason }),
          email,
          'Sistema Interno',
          'Google Apps Script'
        ];
        logsSheet.appendRow(logData);
      }
      
    } catch (error) {
      console.error('[AuthService] Erro ao registrar tentativa falhada:', error.message);
    }
  }
  
  /**
   * Gera token seguro para sessão.
   * @returns {string} Token seguro.
   */
  function generateSecureToken() {
    try {
      // Gerar token usando timestamp + random + hash simples
      const timestamp = new Date().getTime();
      const random = Math.random().toString(36).substring(2);
      const userAgent = 'GAS'; // Google Apps Script
      
      // Criar hash simples (não criptográfico, mas suficiente para sessões)
      const combined = timestamp + random + userAgent;
      let hash = 0;
      for (let i = 0; i < combined.length; i++) {
        const char = combined.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Converter para 32bit integer
      }
      
      return Math.abs(hash).toString(36) + random;
      
    } catch (error) {
      console.error('[AuthService] Erro ao gerar token:', error.message);
      // Fallback simples
      return new Date().getTime().toString(36) + Math.random().toString(36).substring(2);
    }
  }

  /**
   * Obtém estatísticas de login do sistema.
   * @returns {Object} Estatísticas de login.
   */
  function getLoginStatistics() {
    try {
      const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
      const logsSheet = ss.getSheetByName('Logs');
      
      if (!logsSheet) {
        return { totalLogins: 0, uniqueUsers: 0, lastLogin: null };
      }
      
      const data = logsSheet.getDataRange().getValues();
      const headers = data[0];
      const userIndex = headers.indexOf('Usuario');
      const messageIndex = headers.indexOf('Mensagem');
      const timestampIndex = headers.indexOf('Timestamp');
      
      const loginEntries = data.slice(1)
        .filter(row => row[messageIndex] && row[messageIndex].includes('Login realizado'));
      
      const uniqueUsers = new Set(loginEntries.map(row => row[userIndex])).size;
      const lastLogin = loginEntries.length > 0 ? 
        loginEntries[loginEntries.length - 1][timestampIndex] : null;
      
      return {
        totalLogins: loginEntries.length,
        uniqueUsers: uniqueUsers,
        lastLogin: lastLogin,
        todayLogins: loginEntries.filter(row => {
          const loginDate = new Date(row[timestampIndex]);
          const today = new Date();
          return loginDate.toDateString() === today.toDateString();
        }).length
      };
      
    } catch (error) {
      LoggerService.logEvent('error', '[AuthService] Erro ao obter estatísticas de login', { error: error.message });
      return { totalLogins: 0, uniqueUsers: 0, lastLogin: null, todayLogins: 0 };
    }
  }

  /**
   * Retorna o GOOGLE_AUTH_CLIENT_ID guardado nas Script Properties.
   * Útil para o frontend obter o client_id dinamicamente via google.script.run.
   */
  function getGoogleClientId() {
    try {
      return PropertiesService.getScriptProperties().getProperty('GOOGLE_AUTH_CLIENT_ID') || '';
    } catch (e) {
      return '';
    }
  }

  // Interface pública
  return {
    initialize: initialize,
    authenticate: authenticate,
    getGoogleClientId: getGoogleClientId,
    hasPermission: hasPermission,
    logUserLogin: logUserLogin,
    logUserLogout: logUserLogout,
    getUserLoginHistory: getUserLoginHistory,
    getLoginStatistics: getLoginStatistics,
    determineUserRole: determineUserRole,
    getPermissionsForRole: getPermissionsForRole,
    checkLoginAttempts: checkLoginAttempts,
    logFailedLoginAttempt: logFailedLoginAttempt,
    generateSecureToken: generateSecureToken
  };

})();
  // Se já existir, apenas registra que não redeclaramos
} else {
  Logger.log('AuthService já definida - pulando redeclaração');
}

/**
 * Wrapper exposto ao client-side (google.script.run) para autenticar via id_token.
 * Recebe o id_token (JWT) enviado pelo frontend (Google Identity Services)
 * e delega para AuthService.authenticate({ idToken }).
 *
 * @param {string} idToken
 * @returns {Object} Resultado da autenticação (mesmo shape retornado por authenticate)
 */
function serverAuthenticate(idToken) {
  try {
    if (!idToken) return { success: false, message: 'idToken ausente' };
    // Delegar para o authenticate interno que já suporta idToken
    return authenticate({ idToken: idToken });
  } catch (e) {
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('error', '[AuthService] serverAuthenticate failed', { error: e && e.message ? e.message : String(e) });
    }
    return { success: false, message: 'Erro ao autenticar: ' + (e && e.message ? e.message : String(e)) };
  }
}
