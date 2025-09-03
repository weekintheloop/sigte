/**
 * @file Triggers.gs
 * @description Manages all time-based triggers for proactive system operations in SIG-TE.
 * @version 1.0.0
 */

const NIGHTLY_AUDIT_HANDLER = 'runNightlyAudit';
const WEEKLY_OPTIMIZATION_HANDLER = 'runWeeklyRouteOptimization';
const REGULAR_CHECKS_HANDLER = 'runRegularChecks';
const AI_ANALYSIS_HANDLER = 'runAIAnalysis';
const INTERVENTION_WORKFLOW_HANDLER = 'runInterventionWorkflowTrigger';

/**
 * Creates a time-based trigger to run the nightly audit function every day.
 * This function is meant to be run manually once to set up the trigger.
 */
/**
 * @summary Gerencia a criação e execução de gatilhos (triggers) baseados em tempo para auditorias e otimizações.
 * @description Cria o gatilho de auditoria noturna e o gatilho de otimização de rota semanal.
 */
function createAllTriggers() {
  deleteTriggers_(); // Limpa gatilhos existentes para evitar duplicatas
  createNightlyTrigger();
  createWeeklyRouteOptimizationTrigger();
  createNotificationTriggers();
  createDailyInterventionTrigger();
  LoggerService.logEvent('info', '[Triggers] Todos os gatilhos de automação foram criados com sucesso.');
}

/**
 * @summary Cria o gatilho para a auditoria noturna.
 * @description Configura um gatilho para executar a função `runNightlyAudit` diariamente às 2h.
 */
function createNightlyTrigger() {

  // Create a new trigger to run every day between 2am and 3am.
  ScriptApp.newTrigger(NIGHTLY_AUDIT_HANDLER)
    .timeBased()
    .everyDays(1)
    .atHour(2)
    .inTimezone('America/Sao_Paulo')
    .create();
  LoggerService.logEvent('info', '[Triggers] Gatilho de auditoria noturna criado com sucesso.');
}

/**
 * @summary Cria o gatilho para a otimização de rotas semanal.
 * @description Configura um gatilho para executar `runWeeklyRouteOptimization` todo domingo às 3h.
 */
function createWeeklyRouteOptimizationTrigger() {
  ScriptApp.newTrigger(WEEKLY_OPTIMIZATION_HANDLER)
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(3)
    .inTimezone('America/Sao_Paulo')
    .create();
  LoggerService.logEvent('info', '[Triggers] Gatilho de otimização de rotas semanal criado com sucesso.');
}

/**
 * Deletes all triggers associated with the project to prevent duplicates.
 * @private
 */
function deleteTriggers_() {
  const triggers = ScriptApp.getProjectTriggers();
  const knownHandlers = [
    NIGHTLY_AUDIT_HANDLER,
    WEEKLY_OPTIMIZATION_HANDLER,
    REGULAR_CHECKS_HANDLER,
    AI_ANALYSIS_HANDLER,
    INTERVENTION_WORKFLOW_HANDLER
  ];

  for (const trigger of triggers) {
    const handlerFunction = trigger.getHandlerFunction();
    if (knownHandlers.includes(handlerFunction)) {
      ScriptApp.deleteTrigger(trigger);
      LoggerService.logEvent('info', `[Triggers] Gatilho existente para '${handlerFunction}' foi deletado.`);
    }
  }
}

/**
 * The main function executed by the nightly trigger.
 * It runs a full system diagnostic and sends notifications for critical issues.
 */
function runNightlyAudit() {
  try {
    Logger.log('Nightly audit started.');

    // 1. Initialize necessary services
    if (typeof NotificationService === 'undefined' || typeof GeminiReportService === 'undefined') {
        Logger.log('ERROR: Required services (NotificationService, GeminiReportService) are not available. Audit cannot run.');
        return;
    }

    // 2. Generate the diagnostic report using GeminiReportService
    // We can use a generic prompt or a specific one for nightly audits.
    // For now, let's use the main diagnostic report.
    const report = GeminiReportService.generateDiagnosticReport();

    if (!report || !report.success) {
      Logger.log('Failed to generate diagnostic report. Audit terminated.');
      return;
    }

    // 3. Process the report for notifications
    // We will add a new method to NotificationService to handle this and send emails.
    NotificationService.processAuditReportAndNotify(report.data);

    Logger.log('Nightly audit completed successfully.');

  } catch (error) {
    Logger.log(`[CRITICAL] Nightly audit failed: ${error.message}\n${error.stack}`);
    // Optionally, send a direct email    // Se a auditoria falhar, envia um e-mail de alerta para o administrador.
    const adminEmail = 'admin@sistemagestaoescolar.com.br';
    const subject = 'Falha Crítica na Auditoria Noturna do SIG-TE';
    const body = `O processo de auditoria noturna falhou em ${new Date().toLocaleString('pt-BR')}. Erro: ${error.message}`;
    MailApp.sendEmail(adminEmail, subject, body);
  }
}

/**
 * @summary Executa a tarefa de otimização de rotas semanal.
 * @description Esta função é chamada pelo gatilho semanal. Ela gera um relatório de otimização 
 * de rotas e notifica o administrador se houver sugestões de melhoria.
 */
/**
 * @summary Cria os gatilhos para o serviço de notificações.
 * @description Configura gatilhos para verificações regulares (a cada 5 min) e análise de IA (a cada 30 min).
 */
function createNotificationTriggers() {
  // Gatilho para verificações regulares
  ScriptApp.newTrigger(REGULAR_CHECKS_HANDLER)
    .timeBased()
    .everyHours(1)
    .create();
  LoggerService.logEvent('info', '[Triggers] Gatilho de verificação regular (1 hora) criado.');

  // Gatilho para análise de IA
  ScriptApp.newTrigger(AI_ANALYSIS_HANDLER)
    .timeBased()
    .everyHours(6)
    .create();
  LoggerService.logEvent('info', '[Triggers] Gatilho de análise de IA (6 horas) criado.');
}

function runWeeklyRouteOptimization() {
  try {
    LoggerService.logEvent('info', '[Triggers] Iniciando otimização de rotas semanal.');
    
    // 1. Coletar os dados necessários
    const routesResult = DataService.getEntityData('rotas');
    if (!routesResult.success) throw new Error('Falha ao buscar dados das rotas.');
    const routesData = routesResult.data;

    const vehiclesResult = DataService.getEntityData('onibus');
    if (!vehiclesResult.success) throw new Error('Falha ao buscar dados dos ônibus.');
    const vehiclesData = vehiclesResult.data;

    const studentsResult = DataService.getEntityData('alunos');
    if (!studentsResult.success) throw new Error('Falha ao buscar dados dos alunos.');
    const studentsData = studentsResult.data;

    // 2. Gerar o relatório de otimização de rotas
    const reportResult = GeminiService.generateRouteOptimizationReport(routesData, vehiclesData, studentsData);

    if (reportResult && reportResult.success) {
      LoggerService.logEvent('info', `[Triggers] Relatório de otimização gerado com sucesso.`);
      NotificationService.processOptimizationReportAndNotify(reportResult.report);
      LoggerService.logEvent('info', '[Triggers] Notificação de otimização de rotas enviada para processamento.');
    } else {
      throw new Error(reportResult.message || 'Falha ao gerar o relatório de otimização de rotas.');
    }

    LoggerService.logEvent('info', '[Triggers] Otimização de rotas semanal concluída com sucesso.');

  } catch (error) {
    LoggerService.logEvent('error', '[Triggers] Erro durante a otimização de rotas semanal.', { error: error.message, stack: error.stack });

    // Enviar e-mail de alerta em caso de falha
    const adminEmail = 'admin@sistemagestaoescolar.com.br';
    const subject = 'Falha Crítica na Otimização de Rotas Semanal do SIG-TE';
    const body = `O processo de otimização de rotas falhou em ${new Date().toLocaleString('pt-BR')}. Erro: ${error.message}`;
    MailApp.sendEmail(adminEmail, subject, body);
  }
}

/**
 * @summary Executa verificações regulares do sistema.
 * @description Esta função é chamada a cada 5 minutos para verificar o status dos serviços críticos.
 */
function runRegularChecks() {
  try {
    LoggerService.logEvent('info', '[Triggers] Iniciando verificações regulares do sistema.');
    
    // 1. Verificar conectividade dos serviços críticos
    const criticalServices = ['DataService', 'NotificationService', 'GeminiService'];
    const serviceStatus = {};
    
    for (const service of criticalServices) {
      try {
        // Verificar se o serviço está disponível
        if (typeof eval(service) !== 'undefined') {
          serviceStatus[service] = 'ONLINE';
        } else {
          serviceStatus[service] = 'OFFLINE';
        }
      } catch (error) {
        serviceStatus[service] = 'ERROR';
        LoggerService.logEvent('warning', `[Triggers] Serviço ${service} apresentou erro: ${error.message}`);
      }
    }
    
    // 2. Verificar integridade básica dos dados
    const dataIntegrityCheck = DataService.validateDataIntegrity();
    
    // 3. Log do status geral
    const offlineServices = Object.entries(serviceStatus).filter(([_, status]) => status !== 'ONLINE');
    if (offlineServices.length > 0) {
      LoggerService.logEvent('warning', '[Triggers] Serviços com problemas detectados:', { 
        services: offlineServices,
        dataIntegrity: dataIntegrityCheck 
      });
      
      // Notificar apenas se houver problemas críticos
      if (offlineServices.length >= 2) {
        NotificationService.sendCriticalAlert('Múltiplos serviços offline detectados', {
          services: offlineServices,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    LoggerService.logEvent('info', '[Triggers] Verificações regulares concluídas.');
    
  } catch (error) {
    LoggerService.logEvent('error', '[Triggers] Erro durante verificações regulares.', { 
      error: error.message, 
      stack: error.stack 
    });
  }
}

/**
 * @summary Executa análise de IA periódica do sistema.
 * @description Esta função é chamada a cada 30 minutos para análises inteligentes e otimizações.
 */
/**
 * @summary Cria o gatilho para o workflow de intervenção diário.
 * @description Configura um gatilho para executar `runInterventionWorkflowTrigger` todo dia às 8h.
 */
function createDailyInterventionTrigger() {
  ScriptApp.newTrigger(INTERVENTION_WORKFLOW_HANDLER)
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .inTimezone('America/Sao_Paulo')
    .create();
  LoggerService.logEvent('info', '[Triggers] Gatilho de workflow de intervenção diário criado com sucesso.');
}

/**
 * @summary Função de gatilho para o workflow de intervenção.
 * @description Chama o serviço de gerenciamento de intervenções.
 */
function runInterventionWorkflowTrigger() {
  try {
    LoggerService.logEvent('info', '[Triggers] Iniciando workflow de intervenção diário.');
    AbsenceAnalysisService.runInterventionWorkflow();
    LoggerService.logEvent('info', '[Triggers] Workflow de intervenção diário concluído com sucesso.');
  } catch (error) {
    LoggerService.logEvent('error', '[Triggers] Erro durante o workflow de intervenção.', { 
      error: error.message, 
      stack: error.stack 
    });
  }
}

function runAIAnalysis() {
  try {
    LoggerService.logEvent('info', '[Triggers] Iniciando análise de IA periódica.');
    
    // 1. Coletar métricas do sistema
    const systemMetrics = {
      timestamp: new Date().toISOString(),
      activeUsers: DataService.getActiveUsersCount(),
      systemLoad: MonitoringService.getSystemLoad(),
      errorRate: LoggerService.getRecentErrorRate(),
      performanceMetrics: PerformanceOptimizationService.getCurrentMetrics()
    };
    
    // 2. Executar análise de IA usando GeminiService
    const analysisPrompt = `Analise as seguintes métricas do sistema SIG-TE e forneça insights sobre:
    1. Performance geral do sistema
    2. Possíveis gargalos ou problemas
    3. Recomendações de otimização
    4. Alertas de segurança ou estabilidade
    
    Métricas: ${JSON.stringify(systemMetrics, null, 2)}`;
    
    const aiAnalysis = GeminiService.generateAnalysis(analysisPrompt);
    
    if (aiAnalysis && aiAnalysis.success) {
      LoggerService.logEvent('info', '[Triggers] Análise de IA concluída com sucesso.');
      
      // 3. Processar recomendações da IA
      const recommendations = aiAnalysis.data.recommendations || [];
      
      // 4. Aplicar otimizações automáticas se aplicável
      if (recommendations.length > 0) {
        PerformanceOptimizationService.applyAutomaticOptimizations(recommendations);
        
        // 5. Notificar sobre insights importantes
        const criticalInsights = recommendations.filter(rec => rec.priority === 'high');
        if (criticalInsights.length > 0) {
          NotificationService.sendAIInsightsNotification(criticalInsights);
        }
      }
      
    } else {
      LoggerService.logEvent('warning', '[Triggers] Falha na análise de IA:', aiAnalysis.message);
    }
    
    LoggerService.logEvent('info', '[Triggers] Análise de IA periódica concluída.');
    
  } catch (error) {
    LoggerService.logEvent('error', '[Triggers] Erro durante análise de IA.', { 
      error: error.message, 
      stack: error.stack 
    });
  }
}
