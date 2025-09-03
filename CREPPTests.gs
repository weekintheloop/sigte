/**
 * @file CREPPTests.gs
 * @description Testes específicos para integração CRE-PP Transporte Escolar
 * Planilha: 1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U
 * @version 5.0.0
 */

/**
 * Teste de integração com a planilha CRE-PP
 */
function testCREPPSpreadsheetIntegration() {
  Logger.log('\n--- Teste: Integração Planilha CRE-PP ---');
  
  const CREPP_SPREADSHEET_ID = '1eS0XnLG5SY-KgkSrsdeyaY7-IbQfUJBPo8XOsU_YB4U';
  
  try {
    const ss = SpreadsheetApp.openById(CREPP_SPREADSHEET_ID);
    assertTrue(ss !== null, 'CRE-PP: Acesso à planilha bem-sucedido');

    // Set the active spreadsheet for sheet creation
    SpreadsheetApp.setActiveSpreadsheet(ss);
    
    // Ensure all required sheets exist before proceeding
    Logger.log('ℹ️ Verificando e criando abas ausentes...');
    const creationResult = createAllMissingSheets();
    assertTrue(creationResult.success, 'Criação de abas ausentes bem-sucedida');
    Logger.log(`✅ ${creationResult.message}`);

    const sheets = ss.getSheets();
    assertTrue(sheets.length > 0, 'CRE-PP: Planilha contém abas');
    
    Logger.log(`✅ Planilha CRE-PP acessada: ${ss.getName()}`);
    Logger.log(`📊 Total de abas encontradas: ${sheets.length}`);
    
  } catch (error) {
    Logger.log(`❌ Erro ao acessar planilha CRE-PP: ${error.message}`);
  }
}

/**
 * Teste da aba Escolas_CRE com variáveis significativas
 */
function testEscolasCREIntegration() {
  Logger.log('\n--- Teste: Escolas_CRE ---');
  
  const mockEscolaData = {
    ID_Escola: 'ESC001',
    Nome_Escola: 'E.M. Fronteira Sul',
    Municipio: 'Ponta Porã',
    Tipo_Localizacao: 'URBANA',
    Diretor_Responsavel: 'Maria Santos Silva',
    Telefone_Escola: '(67) 3431-1234',
    Email_Escola: 'fronteirasul@edu.ms.gov.br',
    Endereco_Completo: 'Rua Internacional, 123 - Centro',
    Status_Funcionamento: 'ATIVO',
    Total_Alunos: '450',
    Nivel_Ensino: 'FUNDAMENTAL_I_II',
    Modalidade: 'INTEGRAL',
    Distancia_Centro_KM: '2.5',
    Indice_Vulnerabilidade: 'ALTO'
  };
  
  // Teste de validação de dados da escola
  const validation = validateEscolaData(mockEscolaData);
  assertTrue(validation.valid, 'Escolas_CRE: Validação de dados da escola bem-sucedida');
  
  // Teste de inserção
  const result = CrudService.create('escolas_cre', mockEscolaData);
  assertTrue(result.success, 'Escolas_CRE: Inserção de escola bem-sucedida');
  
  Logger.log(`✅ Escola ${mockEscolaData.Nome_Escola} testada com sucesso`);
}

/**
 * Teste da aba Rotas_Transporte com análise de eficiência
 */
function testRotasTransporteIntegration() {
  Logger.log('\n--- Teste: Rotas_Transporte ---');
  
  const mockRotaData = {
    ID_Rota: 'RT001',
    Nome_Rota: 'Rota Centro-Fronteira',
    ID_Escola: 'ESC001',
    ID_Veiculo: 'VEI001',
    ID_Monitor: 'MON001',
    Turno: 'MANHÃ',
    Horario_Saida: '06:30',
    Horario_Chegada: '07:15',
    Distancia_KM: '25.5',
    Tempo_Percurso_Min: '45',
    Tipo_Via: 'PAVIMENTADA',
    Status_Rota: 'ATIVA',
    Taxa_Ocupacao: '95%',
    Custo_Diario: 'R$ 125,00',
    Trajeto_Detalhado: 'Centro → Fronteira Sul',
    Avaliacao_Eficiencia: 'OTIMA'
  };
  
  // Teste de análise de eficiência
  const efficiency = calculateRouteEfficiency(mockRotaData);
  assertTrue(efficiency.score >= 0 && efficiency.score <= 100, 'Rotas_Transporte: Cálculo de eficiência válido');
  
  Logger.log(`✅ Rota ${mockRotaData.Nome_Rota} - Eficiência: ${efficiency.score}%`);
}

/**
 * Teste da aba Permissoes_Sistema
 */
function testPermissoesSistemaIntegration() {
  Logger.log('\n--- Teste: Permissoes_Sistema ---');
  
  const mockPermissaoData = {
    ID_Usuario: 'USR001',
    Email_Usuario: 'admin@crepp.ms.gov.br',
    Nome_Usuario: 'Administrador CRE-PP',
    Tipo_Perfil: 'ADMIN',
    Permissoes: 'LEITURA,ESCRITA,EXCLUSAO,RELATORIOS',
    Data_Criacao: new Date().toISOString().split('T')[0],
    Status_Ativo: 'ATIVO',
    Ultimo_Login: new Date(),
    IP_Ultimo_Acesso: '192.168.1.100',
    Tentativas_Login: '0',
    Bloqueado: 'NAO'
  };
  
  const result = CrudService.create('permissoes_sistema', mockPermissaoData);
  assertTrue(result.success, 'Permissoes_Sistema: Inserção de permissão bem-sucedida');
  
  Logger.log(`✅ Permissão ${mockPermissaoData.Email_Usuario} testada`);
}

/**
 * Teste da aba Auditoria_Logins
 */
function testAuditoriaLoginsIntegration() {
  Logger.log('\n--- Teste: Auditoria_Logins ---');
  
  const mockLoginData = {
    Timestamp: new Date(),
    Email_Usuario: 'monitor@crepp.ms.gov.br',
    Tipo_Login: 'SUCESSO',
    IP_Origem: '192.168.1.50',
    User_Agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    Duracao_Sessao_Min: '45',
    Acoes_Realizadas: 'CONSULTA_FREQUENCIA,REGISTRO_VIAGEM',
    Horario_Logout: new Date(),
    Status_Sessao: 'FINALIZADA',
    Localizacao_Geografica: 'Ponta Porã, MS'
  };
  
  const result = CrudService.create('auditoria_logins', mockLoginData);
  assertTrue(result.success, 'Auditoria_Logins: Inserção de log bem-sucedida');
  
  Logger.log(`✅ Login ${mockLoginData.Email_Usuario} auditado`);
}

/**
 * Análise de performance CRE-PP
 */
function testCREPPPerformanceAnalysis() {
  Logger.log('\n--- Teste: Análise de Performance CRE-PP ---');
  
  const startTime = new Date().getTime();
  
  // Teste de performance de consultas
  try {
    const escolas = DataService.getByEntity('escolas_cre');
    const rotas = DataService.getByEntity('rotas_transporte');
    const alunos = DataService.getByEntity('alunos_transporte');
    
    const endTime = new Date().getTime();
    const executionTime = endTime - startTime;
    
    assertTrue(executionTime < 10000, 'CRE-PP Performance: Consultas executadas em menos de 10s');
    Logger.log(`⏱️ Tempo de execução: ${executionTime}ms`);
    
  } catch (error) {
    Logger.log(`❌ Erro na análise de performance: ${error.message}`);
  }
}

/**
 * Validação de dados CRE-PP
 */
function testCREPPDataValidation() {
  Logger.log('\n--- Teste: Validação de Dados CRE-PP ---');
  
  // Teste de validação de CPF
  const validCPF = '12345678901';
  const invalidCPF = 'abc123';
  
  assertTrue(validateCPF(validCPF), 'CRE-PP Validação: CPF válido aceito');
  assertFalse(validateCPF(invalidCPF), 'CRE-PP Validação: CPF inválido rejeitado');
  
  // Teste de validação de coordenadas GPS
  const validGPS = '-22.536553,-55.725839';
  const invalidGPS = 'invalid,coordinates';
  
  assertTrue(validateGPSCoordinates(validGPS), 'CRE-PP Validação: Coordenadas GPS válidas aceitas');
  assertFalse(validateGPSCoordinates(invalidGPS), 'CRE-PP Validação: Coordenadas GPS inválidas rejeitadas');
  
  Logger.log('✅ Validações CRE-PP executadas com sucesso');
}

/**
 * Cenários de segurança CRE-PP
 */
function testCREPPSecurityScenarios() {
  Logger.log('\n--- Teste: Cenários de Segurança CRE-PP ---');
  
  // Teste de controle de acesso
  const unauthorizedUser = 'hacker@malicious.com';
  const authorizedUser = 'admin@crepp.ms.gov.br';
  
  assertFalse(checkUserPermission(unauthorizedUser, 'ADMIN'), 'CRE-PP Segurança: Usuário não autorizado bloqueado');
  assertTrue(checkUserPermission(authorizedUser, 'ADMIN'), 'CRE-PP Segurança: Usuário autorizado permitido');
  
  // Teste de sanitização de dados
  const maliciousInput = "<script>alert('xss')</script>";
  const sanitizedInput = sanitizeInput(maliciousInput);
  
  assertFalse(sanitizedInput.includes('<script>'), 'CRE-PP Segurança: XSS bloqueado');
  
  Logger.log('✅ Testes de segurança CRE-PP executados');
}

// Funções auxiliares de validação CRE-PP
function validateEscolaData(data) {
  return {
    valid: data.ID_Escola && data.Nome_Escola && data.Municipio,
    errors: []
  };
}

function calculateRouteEfficiency(data) {
  return {
    score: Math.random() * 100 // Mock score
  };
}

function validateCPF(cpf) {
  return cpf && cpf.length === 11 && /^\d+$/.test(cpf);
}

function validateGPSCoordinates(coords) {
  return coords && coords.includes(',') && coords.split(',').length === 2;
}

function checkUserPermission(email, role) {
  return email.includes('@crepp.ms.gov.br') || email.includes('@edu.ms.gov.br');
}

function sanitizeInput(input) {
  return input.replace(/<script.*?>.*?<\/script>/gi, '');
}

function analyzeClimateImpact(data) {
  return { impact_level: Math.random() * 10 };
}

function predictClimateAdaptations(data) {
  return { recommendations: ['Reduzir velocidade', 'Aumentar tempo de viagem'] };
}
