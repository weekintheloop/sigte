/**
 * @file LoginAuditService.gs
 * @description Serviço de auditoria e análise de logins para o SIG-TE
 * @version 1.0.0
 */

if (typeof globalThis.LoginAuditService === 'undefined') {
  globalThis.LoginAuditService = (function() {
    'use strict';

    /**
     * Inicializa o serviço de auditoria de logins.
     * @returns {Object} Status da inicialização.
     */
    function initialize() {
      try {
        LoggerService.logEvent('info', '[LoginAuditService] Serviço de auditoria de logins inicializado.');
        return { success: true, message: 'LoginAuditService inicializado.' };
      } catch (e) {
        console.error('[LoginAuditService] Falha na inicialização: ' + e.message);
        return { success: false, message: 'Falha na inicialização: ' + e.message };
      }
    }

    /**
     * Gera relatório de atividade de logins.
     * @param {Object} options - Opções do relatório.
     * @returns {Object} Relatório de atividade.
     */
    function generateLoginActivityReport(options = {}) {
      try {
        const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
        const logsSheet = ss.getSheetByName('Logs');
        
        if (!logsSheet) {
          return { success: false, message: 'Planilha de logs não encontrada.' };
        }

        const data = logsSheet.getDataRange().getValues();
        const headers = data[0];
        const timestampIndex = headers.indexOf('Timestamp');
        const userIndex = headers.indexOf('Usuario');
        const messageIndex = headers.indexOf('Mensagem');
        const detailsIndex = headers.indexOf('Detalhes');

        // Filtrar apenas logins
        const loginEntries = data.slice(1)
          .filter(row => row[messageIndex] && row[messageIndex].includes('Login realizado'))
          .map(row => ({
            timestamp: new Date(row[timestampIndex]),
            user: row[userIndex],
            details: row[detailsIndex] ? JSON.parse(row[detailsIndex]) : {}
          }));

        // Análise por período
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const thisWeek = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));
        const thisMonth = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));

        const todayLogins = loginEntries.filter(entry => entry.timestamp >= today);
        const weekLogins = loginEntries.filter(entry => entry.timestamp >= thisWeek);
        const monthLogins = loginEntries.filter(entry => entry.timestamp >= thisMonth);

        // Usuários mais ativos
        const userActivity = {};
        loginEntries.forEach(entry => {
          if (!userActivity[entry.user]) {
            userActivity[entry.user] = { count: 0, lastLogin: entry.timestamp, role: entry.details.role || 'unknown' };
          }
          userActivity[entry.user].count++;
          if (entry.timestamp > userActivity[entry.user].lastLogin) {
            userActivity[entry.user].lastLogin = entry.timestamp;
          }
        });

        const topUsers = Object.entries(userActivity)
          .sort(([,a], [,b]) => b.count - a.count)
          .slice(0, 10)
          .map(([email, data]) => ({ email, ...data }));

        // Análise por horário
        const hourlyActivity = new Array(24).fill(0);
        loginEntries.forEach(entry => {
          const hour = entry.timestamp.getHours();
          hourlyActivity[hour]++;
        });

        const peakHour = hourlyActivity.indexOf(Math.max(...hourlyActivity));

        return {
          success: true,
          report: {
            summary: {
              totalLogins: loginEntries.length,
              uniqueUsers: Object.keys(userActivity).length,
              todayLogins: todayLogins.length,
              weekLogins: weekLogins.length,
              monthLogins: monthLogins.length,
              peakHour: peakHour
            },
            topUsers: topUsers,
            hourlyActivity: hourlyActivity,
            recentActivity: loginEntries.slice(-20).reverse()
          }
        };

      } catch (error) {
        LoggerService.logEvent('error', '[LoginAuditService] Erro ao gerar relatório', { error: error.message });
        return { success: false, message: 'Erro ao gerar relatório: ' + error.message };
      }
    }

    /**
     * Detecta atividades suspeitas de login.
     * @returns {Object} Relatório de segurança.
     */
    function detectSuspiciousActivity() {
      try {
        const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
        const logsSheet = ss.getSheetByName('Logs');
        
        if (!logsSheet) {
          return { success: false, message: 'Planilha de logs não encontrada.' };
        }

        const data = logsSheet.getDataRange().getValues();
        const headers = data[0];
        const timestampIndex = headers.indexOf('Timestamp');
        const userIndex = headers.indexOf('Usuario');
        const messageIndex = headers.indexOf('Mensagem');

        const loginEntries = data.slice(1)
          .filter(row => row[messageIndex] && row[messageIndex].includes('Login realizado'))
          .map(row => ({
            timestamp: new Date(row[timestampIndex]),
            user: row[userIndex]
          }));

        const alerts = [];
        const now = new Date();
        const last24Hours = new Date(now.getTime() - (24 * 60 * 60 * 1000));

        // Detectar múltiplos logins em pouco tempo
        const userLoginTimes = {};
        loginEntries.forEach(entry => {
          if (!userLoginTimes[entry.user]) {
            userLoginTimes[entry.user] = [];
          }
          userLoginTimes[entry.user].push(entry.timestamp);
        });

        Object.entries(userLoginTimes).forEach(([user, times]) => {
          const recent = times.filter(time => time >= last24Hours);
          if (recent.length > 10) {
            alerts.push({
              type: 'MULTIPLE_LOGINS',
              user: user,
              count: recent.length,
              message: `Usuário ${user} fez ${recent.length} logins nas últimas 24 horas`
            });
          }
        });

        // Detectar logins fora do horário comercial
        const offHoursLogins = loginEntries.filter(entry => {
          const hour = entry.timestamp.getHours();
          return hour < 6 || hour > 22;
        });

        if (offHoursLogins.length > 0) {
          alerts.push({
            type: 'OFF_HOURS_LOGIN',
            count: offHoursLogins.length,
            message: `${offHoursLogins.length} logins detectados fora do horário comercial`
          });
        }

        return {
          success: true,
          alerts: alerts,
          summary: {
            totalAlerts: alerts.length,
            riskLevel: alerts.length > 5 ? 'HIGH' : alerts.length > 2 ? 'MEDIUM' : 'LOW'
          }
        };

      } catch (error) {
        LoggerService.logEvent('error', '[LoginAuditService] Erro na detecção de atividades suspeitas', { error: error.message });
        return { success: false, message: 'Erro na análise: ' + error.message };
      }
    }

    /**
     * Limpa logs antigos baseado na configuração de retenção.
     * @param {number} retentionDays - Dias de retenção (padrão: 90).
     * @returns {Object} Resultado da limpeza.
     */
    function cleanOldLogs(retentionDays = 90) {
      try {
        const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
        const logsSheet = ss.getSheetByName('Logs');
        
        if (!logsSheet) {
          return { success: false, message: 'Planilha de logs não encontrada.' };
        }

        const data = logsSheet.getDataRange().getValues();
        const headers = data[0];
        const timestampIndex = headers.indexOf('Timestamp');

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

        let deletedCount = 0;
        
        // Percorrer de trás para frente para evitar problemas com índices
        for (let i = data.length - 1; i >= 1; i--) {
          const rowDate = new Date(data[i][timestampIndex]);
          if (rowDate < cutoffDate) {
            logsSheet.deleteRow(i + 1); // +1 porque getDataRange é 0-indexed mas deleteRow é 1-indexed
            deletedCount++;
          }
        }

        LoggerService.logEvent('info', '[LoginAuditService] Limpeza de logs concluída', { 
          deletedCount: deletedCount,
          retentionDays: retentionDays 
        });

        return {
          success: true,
          deletedCount: deletedCount,
          message: `${deletedCount} logs antigos removidos.`
        };

      } catch (error) {
        LoggerService.logEvent('error', '[LoginAuditService] Erro na limpeza de logs', { error: error.message });
        return { success: false, message: 'Erro na limpeza: ' + error.message };
      }
    }

    /**
     * Exporta relatório de auditoria para uma nova aba.
     * @returns {Object} Resultado da exportação.
     */
    function exportAuditReport() {
      try {
        const report = generateLoginActivityReport();
        if (!report.success) {
          return report;
        }

        const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
        const reportSheetName = `Auditoria_Login_${Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy_MM_dd')}`;
        
        // Remover aba anterior se existir
        const existingSheet = ss.getSheetByName(reportSheetName);
        if (existingSheet) {
          ss.deleteSheet(existingSheet);
        }

        const reportSheet = ss.insertSheet(reportSheetName);

        // Cabeçalho do relatório
        reportSheet.getRange('A1').setValue('RELATÓRIO DE AUDITORIA DE LOGINS - SIG-TE');
        reportSheet.getRange('A1').setFontSize(14).setFontWeight('bold');
        reportSheet.getRange('A2').setValue(`Gerado em: ${new Date()}`);

        // Resumo
        let row = 4;
        reportSheet.getRange(`A${row}`).setValue('RESUMO EXECUTIVO').setFontWeight('bold');
        row++;
        reportSheet.getRange(`A${row}`).setValue('Total de Logins:').setFontWeight('bold');
        reportSheet.getRange(`B${row}`).setValue(report.report.summary.totalLogins);
        row++;
        reportSheet.getRange(`A${row}`).setValue('Usuários Únicos:').setFontWeight('bold');
        reportSheet.getRange(`B${row}`).setValue(report.report.summary.uniqueUsers);
        row++;
        reportSheet.getRange(`A${row}`).setValue('Logins Hoje:').setFontWeight('bold');
        reportSheet.getRange(`B${row}`).setValue(report.report.summary.todayLogins);
        row++;
        reportSheet.getRange(`A${row}`).setValue('Horário de Pico:').setFontWeight('bold');
        reportSheet.getRange(`B${row}`).setValue(`${report.report.summary.peakHour}:00h`);

        // Usuários mais ativos
        row += 2;
        reportSheet.getRange(`A${row}`).setValue('USUÁRIOS MAIS ATIVOS').setFontWeight('bold');
        row++;
        reportSheet.getRange(`A${row}:D${row}`).setValues([['Email', 'Total Logins', 'Último Login', 'Papel']]);
        reportSheet.getRange(`A${row}:D${row}`).setFontWeight('bold');
        
        report.report.topUsers.forEach(user => {
          row++;
          reportSheet.getRange(`A${row}:D${row}`).setValues([[
            user.email,
            user.count,
            user.lastLogin,
            user.role
          ]]);
        });

        reportSheet.autoResizeColumns(1, 4);
        
        LoggerService.logEvent('info', '[LoginAuditService] Relatório de auditoria exportado', { sheetName: reportSheetName });

        return {
          success: true,
          sheetName: reportSheetName,
          message: 'Relatório exportado com sucesso.'
        };

      } catch (error) {
        LoggerService.logEvent('error', '[LoginAuditService] Erro ao exportar relatório', { error: error.message });
        return { success: false, message: 'Erro na exportação: ' + error.message };
      }
    }

    // Interface pública
    return {
      initialize: initialize,
      generateLoginActivityReport: generateLoginActivityReport,
      detectSuspiciousActivity: detectSuspiciousActivity,
      cleanOldLogs: cleanOldLogs,
      exportAuditReport: exportAuditReport
    };

  })();
} else {
  Logger.log('LoginAuditService já definido - pulando redeclaração');
}
