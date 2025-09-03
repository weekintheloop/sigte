/**
 * @file run_tests.gs
 * @description Runner for executing the entire test suite.
 */
function runTestSuite() {
  Logger.log('🚀 Iniciando a suíte de testes completa...');
  try {
    if (typeof runAllCREPPTests === 'function') {
      const testResults = runAllCREPPTests();
      Logger.log('✅ Suíte de testes concluída.');
      Logger.log('Resultados:\n' + JSON.stringify(testResults, null, 2));
    } else {
      Logger.log('❌ Erro: A função runAllCREPPTests() não foi encontrada.');
    }
  } catch (e) {
    Logger.log('💥 Falha crítica ao executar a suíte de testes: ' + e.toString());
    Logger.log('Stack: ' + e.stack);
  }
}

/**
 * Execute all tests - main entry point
 */
async function executeAllTests() {
  Logger.log('🧪 Executando todos os testes...');
  try {
    const results = await runAllCREPPTests();
    Logger.log('📊 Resultados dos testes:');
    Logger.log(`Total: ${results.total}, Passou: ${results.passed}, Falhou: ${results.failed}`);
    return results;
  } catch (error) {
    Logger.log('❌ Erro ao executar testes: ' + error.toString());
    throw error;
  }
}
