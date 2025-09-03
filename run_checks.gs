/**
 * @file run_checks.gs
 * @description Runner temporário para executar verificações de prontidão.
 */
function executeProductionCheck() {
  Logger.log('Iniciando verificação de prontidão para produção...');
  try {
    const report = runProductionReadinessCheck();
    Logger.log('Relatório de Prontidão:\n' + JSON.stringify(report, null, 2));
  } catch (e) {
    Logger.log('Falha ao executar a verificação de prontidão: ' + e.toString());
  }
}
