/**
 * @file ExecuteTriggers.gs
 * @description Helper script to execute createAllTriggers and manage SIG-TE system triggers
 * @version 1.0.0
 */

/**
 * @summary Executa a criação de todos os gatilhos do SIG-TE
 * @description Função principal para executar createAllTriggers e verificar o status
 */
function executeSIGTETriggers() {
  try {
    console.log('=== INICIANDO CONFIGURAÇÃO DE GATILHOS SIG-TE ===');
    
    // 1. Verificar se todos os serviços necessários estão disponíveis
    const requiredServices = [
      'LoggerService',
      'DataService', 
      'NotificationService',
      'GeminiService',
      'MonitoringService',
      'PerformanceOptimizationService'
    ];
    
    console.log('Verificando disponibilidade dos serviços...');
    const missingServices = [];
    
    for (const service of requiredServices) {
      try {
        if (typeof eval(service) === 'undefined') {
          missingServices.push(service);
        }
      } catch (error) {
        missingServices.push(service);
      }
    }
    
    if (missingServices.length > 0) {
      console.warn('⚠️ Serviços não encontrados:', missingServices.join(', '));
      console.log('Continuando com a criação dos gatilhos básicos...');
    }
    
    // 2. Executar createAllTriggers
    console.log('Executando createAllTriggers()...');
    createAllTriggers();
    
    // 3. Verificar gatilhos criados
    console.log('Verificando gatilhos criados...');
    listCurrentTriggers();
    
    console.log('✅ CONFIGURAÇÃO DE GATILHOS CONCLUÍDA COM SUCESSO');
    
    return {
      success: true,
      message: 'Todos os gatilhos foram configurados com sucesso',
      missingServices: missingServices
    };
    
  } catch (error) {
    console.error('❌ ERRO na configuração de gatilhos:', error.message);
    console.error('Stack trace:', error.stack);
    
    return {
      success: false,
      message: error.message,
      error: error.stack
    };
  }
}

/**
 * @summary Lista todos os gatilhos ativos no projeto
 * @description Função para verificar quais gatilhos estão configurados
 */
function listCurrentTriggers() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    
    console.log(`\n=== GATILHOS ATIVOS (${triggers.length}) ===`);
    
    if (triggers.length === 0) {
      console.log('Nenhum gatilho encontrado.');
      return;
    }
    
    triggers.forEach((trigger, index) => {
      const handlerFunction = trigger.getHandlerFunction();
      const triggerSource = trigger.getTriggerSource();
      const eventType = trigger.getEventType();
      
      console.log(`${index + 1}. ${handlerFunction}`);
      console.log(`   - Tipo: ${triggerSource} / ${eventType}`);
      
      if (triggerSource === ScriptApp.TriggerSource.CLOCK) {
        // Para gatilhos baseados em tempo, mostrar mais detalhes
        console.log(`   - ID: ${trigger.getUniqueId()}`);
      }
      console.log('');
    });
    
  } catch (error) {
    console.error('Erro ao listar gatilhos:', error.message);
  }
}

/**
 * @summary Remove todos os gatilhos do projeto
 * @description Função de limpeza para remover todos os gatilhos (usar com cuidado)
 */
function removeAllTriggers() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    
    console.log(`Removendo ${triggers.length} gatilhos...`);
    
    triggers.forEach(trigger => {
      ScriptApp.deleteTrigger(trigger);
      console.log(`Removido: ${trigger.getHandlerFunction()}`);
    });
    
    console.log('✅ Todos os gatilhos foram removidos.');
    
  } catch (error) {
    console.error('❌ Erro ao remover gatilhos:', error.message);
  }
}

/**
 * @summary Testa a execução de um gatilho específico
 * @description Executa manualmente uma função de gatilho para teste
 * @param {string} handlerName - Nome da função do gatilho a ser testada
 */
function testTriggerHandler(handlerName) {
  try {
    console.log(`Testando handler: ${handlerName}`);
    
    switch (handlerName) {
      case 'runNightlyAudit':
        runNightlyAudit();
        break;
      case 'runWeeklyRouteOptimization':
        runWeeklyRouteOptimization();
        break;
      case 'runRegularChecks':
        runRegularChecks();
        break;
      case 'runAIAnalysis':
        runAIAnalysis();
        break;
      default:
        throw new Error(`Handler '${handlerName}' não reconhecido`);
    }
    
    console.log(`✅ Teste do handler '${handlerName}' concluído`);
    
  } catch (error) {
    console.error(`❌ Erro no teste do handler '${handlerName}':`, error.message);
  }
}
