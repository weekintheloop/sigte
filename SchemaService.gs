/**
 * @fileoverview SchemaService - A fonte única da verdade para a estrutura de dados do SIG-TE.
 * Define abas, cabeçalhos, tipos de dados, regras de validação e aliases.
 * Este serviço estabelece um "Contrato de Dados" para toda a aplicação.
 */

const SchemaService = (function() {

  const SHEET_NAMES = {
    // === DADOS PRINCIPAIS (7 abas) ===
    EVENTOS: 'Eventos',
    INCIDENTES: 'Incidentes',
    ESCOLAS: 'Escolas',
    MONITORES: 'Monitores',
    ALUNOS_CPF: 'Alunos_CPF',
    ALUNOS: 'Alunos',
    SECRETARIOS: 'Secretários',

    // === OPERAÇÕES DIÁRIAS (8 abas) ===
    FREQUENCIA: 'Frequência',
    FREQUENCIA_DETALHADA: 'Frequência_Detalhada',
    VIAGENS: 'Viagens',
    ROTAS: 'Rotas',
    ONIBUS: 'Ônibus',
    CHECKLIST_DIARIO: 'Checklist_Diário',
    COMUNICADOS: 'Comunicados',
    EMERGENCIAS: 'Emergências',

    // === GESTÃO FINANCEIRA (6 abas) ===
    MANUTENCAO_VEICULOS: 'Manutenção_Veículos',
    COMBUSTIVEL_CONSUMO: 'Combustível_Consumo',
    DISTANCIAS_PERCORRIDAS: 'Distâncias_Percorridas',
    CUSTOS_OPERACIONAIS: 'Custos_Operacionais',
    ORCAMENTO_ANUAL: 'Orçamento_Anual',
    CONTRATOS_FORNECEDORES: 'Contratos_Fornecedores',

    // === ANÁLISE EDUCACIONAL (8 abas) ===
    ATIVIDADES_EXTRACURRICULARES: 'atividades_extracurriculares',
    DESEMPENHO_ESCOLAR: 'Desempenho_Escolar',
    FREQUENCIA_ACADEMICA: 'Frequência_Acadêmica',
    EVASAO_ESCOLAR: 'Evasão_Escolar',
    RENDIMENTO_TURMAS: 'Rendimento_Turmas',
    NECESSIDADES_ESPECIAIS: 'Necessidades_Especiais',
    INTERVENCOES_PEDAGOGICAS: 'Intervenções_Pedagógicas',
    AVALIACOES_COMPORTAMENTAIS: 'Avaliações_Comportamentais',
    PROJETOS_EXTRACURRICULARES: 'Projetos_Extracurriculares',

    // === INTELIGÊNCIA ARTIFICIAL (10 abas) ===
    AI_PREDICTIONS: 'AI_Predictions',
    AI_ANOMALY_DETECTION: 'AI_Anomaly_Detection',
    AI_ROUTE_OPTIMIZATION: 'AI_Route_Optimization',
    AI_STUDENT_RISK_ANALYSIS: 'AI_Student_Risk_Analysis',
    AI_MAINTENANCE_PREDICTION: 'AI_Maintenance_Prediction',
    AI_BEHAVIOR_PATTERNS: 'AI_Behavior_Patterns',
    AI_PERFORMANCE_CORRELATION: 'AI_Performance_Correlation',
    AI_WEATHER_IMPACT: 'AI_Weather_Impact',
    AI_TRAINING_DATA: 'AI_Training_Data',
    AI_MODEL_PERFORMANCE: 'AI_Model_Performance',

    // === MONITORAMENTO AVANÇADO (12 abas) ===
    REAL_TIME_TRACKING: 'Real_Time_Tracking',
    GPS_COORDINATES: 'GPS_Coordinates',
    SPEED_MONITORING: 'Speed_Monitoring',
    FUEL_EFFICIENCY: 'Fuel_Efficiency',
    DRIVER_PERFORMANCE: 'Driver_Performance',
    VEHICLE_DIAGNOSTICS: 'Vehicle_Diagnostics',
    ROUTE_EFFICIENCY: 'Route_Efficiency',
    STUDENT_BOARDING_TIMES: 'Student_Boarding_Times',
    WEATHER_CONDITIONS: 'Weather_Conditions',
    TRAFFIC_ANALYSIS: 'Traffic_Analysis',
    SAFETY_METRICS: 'Safety_Metrics',
    ENVIRONMENTAL_IMPACT: 'Environmental_Impact',

    // === GESTÃO DE QUALIDADE (8 abas) ===
    QUALITY_INDICATORS: 'Quality_Indicators',
    CUSTOMER_SATISFACTION: 'Customer_Satisfaction',
    SERVICE_LEVEL_AGREEMENTS: 'Service_Level_Agreements',
    COMPLIANCE_AUDITS: 'Compliance_Audits',
    RISK_ASSESSMENT: 'Risk_Assessment',
    CONTINUOUS_IMPROVEMENT: 'Continuous_Improvement',
    BENCHMARKING: 'Benchmarking',
    PERFORMANCE_KPIS: 'Performance_KPIs',

    // === SISTEMA E SEGURANÇA (6 abas) ===
    LOGS: 'Logs',
    AUDITORIA_LOGINS: 'Auditoria_Logins',
    PERMISSOES_SISTEMA: 'Permissões_Sistema',
    CONFIGURACOES: 'Configurações',
    BACKUP_STATUS: 'Backup_Status',
    SECURITY_EVENTS: 'Security_Events',

    // === ABAS LEGADAS (mantidas para compatibilidade) ===
    BACKUP: 'Backup',
    CONFIG_SISTEMA: 'ConfiguraçãoSistema',
    INTERVENCOES: 'Intervenções'
  };

  const SHEET_HEADERS = {
    // === DADOS PRINCIPAIS (7 abas) ===
    EVENTOS: ["ID_Evento", "Timestamp", "Tipo_Evento", "Descrição", "Usuário_Responsável", "Detalhes_Adicionais", "Data_Evento", "Horário_Início", "Horário_Fim", "Local", "Participantes_Esperados", "Status_Evento", "Custo_Estimado", "Responsável_Organização"],
    INCIDENTES: ["ID_Incidente", "Timestamp", "ID_Viagem", "ID_Rota", "ID_Veiculo", "ID_Monitor", "Tipo_Incidente", "Descrição_Ocorrência", "Gravidade", "Status_Resolução", "Partes_Envolvidas", "Ação_Tomada", "Custo_Impacto", "Tempo_Resolução", "Preventivo_Aplicado"],
    ESCOLAS: ["ID_Escola", "Nome_Escola", "Endereço_Completo", "Telefone", "Email_Diretoria", "Coordenadas_GPS", "Status_Escola", "Data_Cadastro", "Diretor_Nome", "Vice_Diretor", "Coordenador_Pedagógico", "Total_Alunos", "Turnos_Funcionamento", "Infraestrutura_Acessibilidade"],
    MONITORES: ["ID_Monitor", "Nome_Completo", "CPF", "Telefone", "Email", "Endereço", "Data_Contratação", "Status_Atividade", "ID_Rota_Atribuída", "Certificações", "Experiência_Anos", "Avaliação_Performance", "Salário_Base", "Benefícios", "Observações_RH"],
    ALUNOS_CPF: ["RA", "CPF_Aluno", "CPF_Responsavel_1", "CPF_Responsavel_2", "Data_Cadastro_CPF", "Status_Verificação", "Observações_Segurança"],
    ALUNOS: ["RA", "Nome_Completo", "Data_Nascimento", "Nome_Mae", "Nome_Pai", "Endereço", "Telefone_Responsavel", "Escola_Ano_Turma", "ID_Rota", "Ponto_Embarque", "Horário_Embarque", "Período", "Status_Cadastro", "Necessidades_Especiais", "Observações", "Necessita_Acompanhante", "Email_Responsavel", "Telefone_Emergência", "Plano_Saúde", "Medicamentos_Uso", "Alergias", "Restrições_Alimentares"],
    SECRETARIOS: ["ID_Secretario", "Nome_Completo", "Email", "Telefone", "Escola_Vinculada", "Nível_Acesso", "Status", "Data_Cadastro", "Horário_Trabalho", "Funções_Responsabilidades", "Supervisor_Direto", "Salário_Base"],
    
    // === OPERAÇÕES DIÁRIAS (8 abas) ===
    FREQUENCIA: ["Timestamp", "Data_Frequência", "ID_Rota", "ID_Monitor", "Celular_Monitor", "Nome_Aluno", "RA_Aluno", "Status_Frequência", "Observações", "Nome_Escola", "Período", "Horário", "Qtd_Presentes", "Qtd_Ausentes", "Temperatura_Clima", "Condições_Via", "Atrasos_Minutos"],
    FREQUENCIA_DETALHADA: ["ID_Frequência_Detalhada", "ID_Frequência", "RA_Aluno", "Status_Ida", "Status_Volta", "Justificativa", "Observações_Adicionais", "Status_Frequência", "Horário_Embarque_Real", "Horário_Desembarque_Real", "Ponto_Embarque", "Comportamento_Aluno", "Intercorrências"],
    VIAGENS: ["ID_Viagem", "ID_Rota", "ID_Onibus", "ID_Monitor", "Data_Viagem", "Período", "Horário_Saída_Real", "Horário_Chegada_Real", "Ocorrências", "Status_Viagem", "KM_Percorridos", "Combustível_Gasto", "Passageiros_Transportados", "Condições_Climáticas", "Estado_Veículo_Pré", "Estado_Veículo_Pós"],
    ROTAS: ["ID_Rota", "Nome_Rota", "Descrição_Itinerário", "Horário_Início", "Horário_Fim", "ID_Onibus", "ID_Monitor_Titular", "ID_Monitor_Suplente", "Capacidade_Máxima", "Status_Rota", "Nome_Escola", "Turno", "Distância_Total_KM", "Tempo_Estimado_Minutos", "Pontos_Embarque", "Coordenadas_GPS_Rota", "Nível_Dificuldade", "Observações_Especiais"],
    ONIBUS: ["ID_Onibus", "Placa", "Modelo", "Ano_Fabricação", "Capacidade_Passageiros", "Data_Última_Inspeção", "Status_Onibus", "Capacidade_Total", "Tipo_Combustível", "Consumo_Médio_KM_L", "Próxima_Revisão", "Seguro_Vigência", "IPVA_Status", "Licenciamento_Status", "Acessibilidade_PCD"],
    CHECKLIST_DIARIO: ["ID_Checklist", "Data", "ID_Rota", "ID_Monitor", "ID_Veiculo", "Verificação_Pneus", "Verificação_Freios", "Verificação_Luzes", "Verificação_Combustível", "Verificação_Documentos", "Verificação_Equipamentos_Segurança", "Limpeza_Veículo", "Status_Geral", "Observações", "Responsável_Verificação"],
    COMUNICADOS: ["ID_Comunicado", "Data_Criação", "Título", "Conteúdo", "Destinatários", "Canal_Comunicação", "Prioridade", "Status_Envio", "Data_Envio", "Taxa_Leitura", "Feedback_Recebido", "Responsável_Criação"],
    EMERGENCIAS: ["ID_Emergencia", "Timestamp", "Tipo_Emergência", "Localização", "ID_Rota", "ID_Veiculo", "ID_Monitor", "Descrição", "Ação_Imediata", "Órgãos_Acionados", "Status_Resolução", "Tempo_Resposta_Minutos", "Consequências", "Relatorio_Final"],
    
    // === GESTÃO FINANCEIRA (6 abas) ===
    MANUTENCAO_VEICULOS: ["ID_Manutencao", "Data", "ID_Veiculo", "Tipo_Manutenção", "Descrição_Serviço", "Fornecedor", "Custo_Total", "Custo_Pecas", "Custo_Mão_de_Obra", "KM_Veiculo", "Próxima_Manutenção_KM", "Garantia_Serviço", "Status_Pagamento", "Nota_Fiscal"],
    COMBUSTIVEL_CONSUMO: ["ID_Abastecimento", "Data", "ID_Veiculo", "Litros_Abastecidos", "Valor_Total", "Valor_Por_Litro", "Posto_Combustível", "KM_Atual", "KM_Anterior", "Consumo_KM_L", "Tipo_Combustível", "Responsável_Abastecimento"],
    DISTANCIAS_PERCORRIDAS: ["ID_Registro", "Data", "ID_Rota", "ID_Veiculo", "KM_Inicial", "KM_Final", "KM_Percorridos", "Tempo_Viagem_Minutos", "Velocidade_Média", "Paradas_Realizadas", "Condições_Via", "Observações"],
    CUSTOS_OPERACIONAIS: ["ID_Custo", "Data", "Categoria_Custo", "Subcategoria", "Descrição", "Valor", "Centro_Custo", "ID_Veiculo", "ID_Rota", "Fornecedor", "Forma_Pagamento", "Status_Aprovação", "Responsável_Aprovação"],
    ORCAMENTO_ANUAL: ["ID_Orcamento", "Ano_Fiscal", "Categoria", "Subcategoria", "Valor_Orçado", "Valor_Realizado", "Percentual_Execução", "Variação", "Justificativa_Variação", "Responsável_Categoria", "Data_Última_Atualização"],
    CONTRATOS_FORNECEDORES: ["ID_Contrato", "Nome_Fornecedor", "CNPJ", "Tipo_Serviço", "Valor_Contrato", "Data_Início", "Data_Fim", "Status_Contrato", "Responsável_Gestão", "Cláusulas_Especiais", "Penalidades", "Renovação_Automática"],
    
    // === ANÁLISE EDUCACIONAL (8 abas) ===
    DESEMPENHO_ESCOLAR: ["ID_Analise", "Data", "RA_Aluno", "Nome_Aluno", "Escola", "Serie_Ano", "Nota_Média", "Frequência_Escolar_Percent", "Frequência_Transporte_Percent", "Correlação_Score", "Observações_Professor", "Recomendações", "Status_Acompanhamento"],
    FREQUENCIA_ACADEMICA: ["ID_Registro", "Data", "RA_Aluno", "Nome_Aluno", "Escola", "Presença_Escola", "Presença_Transporte", "Justificativa_Ausência", "Impacto_Aprendizagem", "Ação_Necessária", "Responsável_Acompanhamento"],
    EVASAO_ESCOLAR: ["ID_Caso", "Data_Identificação", "RA_Aluno", "Nome_Aluno", "Escola", "Fatores_Risco", "Score_Risco_Evasão", "Intervenções_Realizadas", "Status_Caso", "Data_Última_Presença", "Contato_Família_Realizado", "Resultado_Intervenção"],
    RENDIMENTO_TURMAS: ["ID_Analise", "Data", "Escola", "Turma", "Serie", "Total_Alunos", "Media_Notas", "Taxa_Aprovação", "Taxa_Reprovação", "Taxa_Abandono", "Frequência_Média_Transporte", "Correlação_Transporte_Rendimento", "Observações_Coordenação"],
    NECESSIDADES_ESPECIAIS: ["ID_Necessidade", "RA_Aluno", "Nome_Aluno", "Tipo_Necessidade", "Descrição_Detalhada", "Adaptações_Necessárias_Transporte", "Equipamentos_Especiais", "Acompanhante_Necessário", "Medicamentos", "Procedimentos_Emergência", "Responsavel_Medico", "Data_Avaliação"],
    INTERVENCOES_PEDAGOGICAS: ["ID_Intervencao", "Data", "RA_Aluno", "Nome_Aluno", "Escola", "Tipo_Intervenção", "Motivo", "Ação_Realizada", "Responsável_Intervenção", "Resultado_Esperado", "Data_Avaliação", "Resultado_Obtido", "Status_Intervenção"],
    AVALIACOES_COMPORTAMENTAIS: ["ID_Avaliacao", "Data", "RA_Aluno", "Nome_Aluno", "ID_Rota", "ID_Monitor", "Comportamento_Observado", "Nível_Gravidade", "Ação_Tomada", "Comunicação_Família", "Medidas_Preventivas", "Follow_Up_Necessário"],
    PROJETOS_EXTRACURRICULARES: ["ID_Projeto", "Nome_Projeto", "Escola", "Responsável_Professor", "Data_Início", "Data_Fim", "Participantes_RA", "Transporte_Necessário", "Horários_Especiais", "Recursos_Necessários", "Orçamento", "Status_Projeto"],
    
    // === INTELIGÊNCIA ARTIFICIAL (10 abas) ===
    AI_PREDICTIONS: ["ID_Predicao", "Timestamp", "Modelo_Usado", "Tipo_Predição", "Input_Data", "Output_Predição", "Confiança_Score", "Validação_Real", "Acurácia", "Feedback_Usuario", "Ação_Sugerida"],
    AI_ANOMALY_DETECTION: ["ID_Anomalia", "Timestamp", "Tipo_Anomalia", "Entidade_Afetada", "ID_Entidade", "Score_Anomalia", "Descrição_Anomalia", "Causa_Provável", "Impacto_Estimado", "Ação_Recomendada", "Status_Investigação"],
    AI_ROUTE_OPTIMIZATION: ["ID_Otimizacao", "Data", "ID_Rota_Original", "Rota_Otimizada", "Redução_Tempo_Minutos", "Redução_Combustível_Litros", "Redução_Custo_Reais", "Algoritmo_Usado", "Fatores_Considerados", "Status_Implementação", "Feedback_Monitor"],
    AI_STUDENT_RISK_ANALYSIS: ["ID_Analise", "Data", "RA_Aluno", "Score_Risco_Evasão", "Score_Risco_Comportamental", "Score_Risco_Acadêmico", "Fatores_Risco_Identificados", "Recomendações_IA", "Prioridade_Intervenção", "Status_Acompanhamento"],
    AI_MAINTENANCE_PREDICTION: ["ID_Predicao", "Data", "ID_Veiculo", "Componente_Analisado", "Probabilidade_Falha", "Tempo_Estimado_Falha_Dias", "Custo_Manutenção_Preventiva", "Custo_Manutenção_Corretiva", "Recomendação_Ação", "Status_Implementação"],
    AI_BEHAVIOR_PATTERNS: ["ID_Padrao", "Data_Análise", "Tipo_Entidade", "ID_Entidade", "Padrão_Identificado", "Frequência_Ocorrência", "Tendência", "Impacto_Operacional", "Recomendação_Otimização", "Confiança_Análise"],
    AI_PERFORMANCE_CORRELATION: ["ID_Correlacao", "Data", "Variavel_1", "Variavel_2", "Coeficiente_Correlação", "Significância_Estatística", "Interpretação", "Ação_Sugerida", "Impacto_Potencial", "Status_Validação"],
    AI_WEATHER_IMPACT: ["ID_Analise", "Data", "Condições_Climáticas", "Temperatura", "Precipitação_MM", "Vento", "Impacto_Frequência", "Impacto_Tempo_Viagem", "Impacto_Consumo_Combustível", "Recomendações_Operacionais"],
    AI_TRAINING_DATA: ["ID_Dataset", "Data_Criacao", "Tipo_Modelo", "Fonte_Dados", "Tamanho_Dataset", "Features_Incluidas", "Target_Variable", "Qualidade_Dados", "Status_Preprocessamento", "Uso_Modelo"],
    AI_MODEL_PERFORMANCE: ["ID_Modelo", "Nome_Modelo", "Versao", "Data_Treinamento", "Acurácia", "Precisão", "Recall", "F1_Score", "MAE", "RMSE", "Status_Modelo", "Data_Última_Validação"],
    
    // === MONITORAMENTO AVANÇADO (12 abas) ===
    REAL_TIME_TRACKING: ["ID_Tracking", "Timestamp", "ID_Veiculo", "ID_Rota", "Latitude", "Longitude", "Velocidade_KMH", "Direção", "Status_Motor", "Nível_Combustível", "Temperatura_Motor", "Passageiros_Bordo"],
    GPS_COORDINATES: ["ID_Coordenada", "Timestamp", "ID_Veiculo", "Latitude", "Longitude", "Altitude", "Precisão_Metros", "Velocidade", "Direção", "Satélites_Conectados", "Qualidade_Sinal"],
    SPEED_MONITORING: ["ID_Monitoramento", "Timestamp", "ID_Veiculo", "ID_Rota", "Velocidade_Atual", "Limite_Velocidade", "Excesso_Velocidade", "Duração_Excesso_Segundos", "Localização", "Ação_Tomada"],
    FUEL_EFFICIENCY: ["ID_Eficiencia", "Data", "ID_Veiculo", "KM_Percorridos", "Litros_Consumidos", "Eficiência_KM_L", "Benchmark_Modelo", "Variação_Benchmark", "Fatores_Influência", "Recomendações_Melhoria"],
    DRIVER_PERFORMANCE: ["ID_Avaliacao", "Data", "ID_Monitor", "ID_Rota", "Score_Pontualidade", "Score_Seguranca", "Score_Economia_Combustivel", "Score_Relacionamento", "Incidentes_Periodo", "Feedback_Passageiros", "Plano_Desenvolvimento"],
    VEHICLE_DIAGNOSTICS: ["ID_Diagnostico", "Timestamp", "ID_Veiculo", "Sistema_Analisado", "Status_Sistema", "Codigo_Erro", "Descrição_Problema", "Severidade", "Ação_Requerida", "Custo_Estimado_Reparo"],
    ROUTE_EFFICIENCY: ["ID_Analise", "Data", "ID_Rota", "Tempo_Planejado_Minutos", "Tempo_Real_Minutos", "Variação_Tempo", "Combustível_Planejado", "Combustível_Real", "Variação_Combustível", "Fatores_Impacto", "Otimizações_Sugeridas"],
    STUDENT_BOARDING_TIMES: ["ID_Embarque", "Data", "RA_Aluno", "ID_Rota", "Ponto_Embarque", "Horário_Previsto", "Horário_Real", "Tempo_Espera_Segundos", "Tempo_Embarque_Segundos", "Dificuldades_Observadas", "Melhorias_Sugeridas"],
    WEATHER_CONDITIONS: ["ID_Clima", "Data", "Hora", "Temperatura", "Umidade", "Precipitação_MM", "Velocidade_Vento", "Visibilidade_KM", "Condições_Via", "Impacto_Operacional", "Alertas_Meteorológicos"],
    TRAFFIC_ANALYSIS: ["ID_Analise", "Data", "Hora", "ID_Rota", "Segmento_Via", "Intensidade_Tráfego", "Velocidade_Média", "Tempo_Congestionamento", "Causas_Lentidão", "Rotas_Alternativas", "Impacto_Cronograma"],
    SAFETY_METRICS: ["ID_Metrica", "Data", "Tipo_Métrica", "ID_Rota", "ID_Veiculo", "Valor_Métrica", "Benchmark", "Status_Segurança", "Incidentes_Relacionados", "Ações_Preventivas", "Responsável_Monitoramento"],
    ENVIRONMENTAL_IMPACT: ["ID_Impacto", "Data", "ID_Veiculo", "ID_Rota", "Emissão_CO2_KG", "Consumo_Combustível_L", "Distância_KM", "Eficiência_Ambiental", "Compensação_Carbono", "Iniciativas_Sustentabilidade"],
    
    // === GESTÃO DE QUALIDADE (8 abas) ===
    QUALITY_INDICATORS: ["ID_Indicador", "Data", "Nome_Indicador", "Valor_Atual", "Meta_Estabelecida", "Variação", "Tendência", "Responsável_Indicador", "Ação_Melhoria", "Status_Meta"],
    CUSTOMER_SATISFACTION: ["ID_Pesquisa", "Data", "Tipo_Respondente", "ID_Respondente", "Pergunta", "Resposta", "Score_Satisfação", "Comentarios", "Categoria_Feedback", "Ação_Necessária"],
    SERVICE_LEVEL_AGREEMENTS: ["ID_SLA", "Servico", "Métrica", "Meta_SLA", "Valor_Atual", "Status_Cumprimento", "Penalidade_Descumprimento", "Data_Medição", "Responsável_SLA", "Plano_Ação"],
    COMPLIANCE_AUDITS: ["ID_Auditoria", "Data", "Tipo_Auditoria", "Área_Auditada", "Auditor_Responsável", "Conformidades_Encontradas", "Não_Conformidades", "Ações_Corretivas", "Prazo_Correção", "Status_Auditoria"],
    RISK_ASSESSMENT: ["ID_Risco", "Data_Identificação", "Categoria_Risco", "Descrição_Risco", "Probabilidade", "Impacto", "Score_Risco", "Medidas_Mitigação", "Responsável_Mitigação", "Status_Risco"],
    CONTINUOUS_IMPROVEMENT: ["ID_Melhoria", "Data_Proposta", "Área_Melhoria", "Descrição_Proposta", "Benefícios_Esperados", "Custo_Implementação", "Responsável_Implementação", "Status_Proposta", "Data_Implementação", "Resultados_Obtidos"],
    BENCHMARKING: ["ID_Benchmark", "Data", "Métrica_Comparada", "Valor_SIG_TE", "Valor_Benchmark", "Variação", "Posição_Ranking", "Oportunidades_Melhoria", "Plano_Ação"],
    PERFORMANCE_KPIS: ["ID_KPI", "Data", "Nome_KPI", "Valor_Atual", "Meta", "Variação", "Tendência_30_Dias", "Responsável_KPI", "Frequência_Medição", "Status_Meta"],
    
    // === SISTEMA E SEGURANÇA (6 abas) ===
    LOGS: ["Timestamp", "Nível", "Serviço", "Mensagem", "Detalhes", "Usuario", "IP", "UserAgent", "Sessão_ID", "Request_ID", "Response_Time_MS", "Status_Code"],
    AUDITORIA_LOGINS: ["ID_Login", "Timestamp", "Usuario", "Email", "IP_Address", "User_Agent", "Status_Login", "Tentativas_Falhas", "Localização_Geográfica", "Dispositivo", "Sessão_Duração"],
    PERMISSOES_SISTEMA: ["ID_Permissao", "Usuario", "Email", "Perfil_Acesso", "Módulos_Permitidos", "Ações_Permitidas", "Data_Concessão", "Data_Expiração", "Responsável_Concessão", "Status_Permissão"],
    CONFIGURACOES: ["ID_Config", "Módulo", "Parâmetro", "Valor_Atual", "Valor_Padrao", "Descrição", "Data_Alteração", "Usuário_Alteração", "Impacto_Alteração", "Status_Config"],
    BACKUP_STATUS: ["ID_Backup", "Data_Backup", "Tipo_Backup", "Tamanho_MB", "Duração_Minutos", "Status_Backup", "Localização_Backup", "Responsável_Backup", "Integridade_Verificada", "Data_Retenção"],
    SECURITY_EVENTS: ["ID_Evento", "Timestamp", "Tipo_Evento", "Severidade", "Usuário_Afetado", "IP_Origem", "Descrição_Evento", "Ação_Tomada", "Status_Investigação", "Impacto_Segurança"],
    
    // === ABAS LEGADAS (mantidas para compatibilidade) ===
    BACKUP: ["ID_Backup_Legacy", "Data", "Status"],
    CONFIG_SISTEMA: ["Parâmetro", "Valor"],
    INTERVENCOES: ["ID_Intervenção", "Timestamp", "ID_Aluno", "Nome_Aluno", "Fatores_Risco", "Ação_Sugerida", "Status", "Responsavel", "Observações"]
  };

  /**
   * @const {Object.<string, EntitySchema>} SCHEMAS
   * @description Central repository for all entity schemas.
   */
  const SCHEMAS = {
    Aluno: {
      ID_Aluno: { type: 'string', required: true, label: 'ID Aluno' },
      RA: { type: 'string', required: true, label: 'RA' },
      CPF: { type: 'cpf', required: false, label: 'CPF' },
      Nome_Completo: { type: 'string', required: true, label: 'Nome Completo' },
      Data_Nascimento: { type: 'date', required: true, label: 'Data de Nascimento' },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
      Nome_Escola: { type: 'string', required: true, label: 'Escola' },
      ID_Rota: { type: 'string', required: true, label: 'Rota' },
      Status: { type: 'select', required: true, label: 'Status', options: ['ATIVO', 'INATIVO', 'MATRICULADO', 'AFASTADO'], defaultValue: 'MATRICULADO' },
      Necessita_Acompanhante: { type: 'boolean', required: false, label: 'Necessita Acompanhante', defaultValue: false },
      Endereco_Residencial: { type: 'string', required: false, label: 'Endereço' },
    },
    Escola: {
      ID_Escola: { type: 'string', required: true, label: 'ID Escola' },
      Nome_Escola: { type: 'string', required: true, label: 'Nome da Escola' },
      Endereco_Completo: { type: 'string', required: false, label: 'Endereço Completo' },
      Telefone: { type: 'phone', required: false, label: 'Telefone' },
      Email_Diretoria: { type: 'string', required: false, label: 'E-mail da Diretoria' },
      Coordenadas_GPS: { type: 'string', required: false, label: 'Coordenadas GPS' },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
    },
    Rota: {
      ID_Rota: { type: 'string', required: true, label: 'ID Rota' },
      Nome_Rota: { type: 'string', required: true, label: 'Nome da Rota' },
      ID_Monitor: { type: 'string', required: true, label: 'Monitor' },
      ID_Onibus: { type: 'string', required: true, label: 'Ônibus' },
      Nome_Escola: { type: 'string', required: true, label: 'Escola' },
      Turno: { type: 'select', required: true, label: 'Turno', options: ['MANHA', 'TARDE', 'NOITE'] },
      Status_Rota: { type: 'select', required: true, label: 'Status', options: ['ATIVA', 'INATIVA', 'MANUTENCAO'], defaultValue: 'ATIVA' },
      Horario_Ida: { type: 'time', required: false, label: 'Horário de Ida' },
      Horario_Volta: { type: 'time', required: false, label: 'Horário de Volta' },
      Distancia_KM: { type: 'number', required: false, label: 'Distância (KM)' },
      Vagas_Ocupadas: { type: 'number', required: false, label: 'Vagas Ocupadas', validation: { readonly: true } },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
    },
    Monitor: {
      ID_Monitor: { type: 'string', required: true, label: 'ID Monitor' },
      Nome_Completo: { type: 'string', required: true, label: 'Nome Completo' },
      Celular: { type: 'phone', required: true, label: 'Celular' },
      Status: { type: 'select', required: true, label: 'Status', options: ['ATIVO', 'INATIVO', 'LICENCA'], defaultValue: 'ATIVO' },
      ID_Rota_Atribuida: { type: 'string', required: false, label: 'Rota Atribuída' },
      Data_Contratacao: { type: 'date', required: false, label: 'Data de Contratação' },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
    },
    Onibus: {
      ID_Onibus: { type: 'string', required: true, label: 'ID Ônibus' },
      Placa: { type: 'string', required: true, label: 'Placa' },
      Modelo: { type: 'string', required: false, label: 'Modelo' },
      Capacidade_Total: { type: 'number', required: true, label: 'Capacidade Total' },
      Status_Veiculo: { type: 'select', required: true, label: 'Status', options: ['ATIVO', 'MANUTENCAO', 'INATIVO'], defaultValue: 'ATIVO' },
      Ano_Fabricacao: { type: 'number', required: false, label: 'Ano de Fabricação' },
      Ultima_Revisao: { type: 'date', required: false, label: 'Última Revisão' },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
    },
    Secretario: {
      ID_Secretario: { type: 'string', required: true, label: 'ID Secretário' },
      Nome_Secretario: { type: 'string', required: true, label: 'Nome Completo' },
      Celular: { type: 'phone', required: true, label: 'Celular' },
      Nome_Escola: { type: 'string', required: true, label: 'Escola' },
      Status: { type: 'select', required: true, label: 'Status', options: ['ATIVO', 'INATIVO', 'LICENCA'], defaultValue: 'ATIVO' },
      Data_Contratacao: { type: 'date', required: false, label: 'Data de Contratação' },
      Ativo: { type: 'boolean', required: true, defaultValue: true, label: 'Ativo' },
    },
    Frequencia: {
        ID_Frequencia: { type: 'string', required: true, label: 'ID Frequência' },
        ID_Aluno: { type: 'string', required: true, label: 'Aluno' },
        ID_Rota: { type: 'string', required: true, label: 'Rota' },
        Nome_Escola: { type: 'string', required: true, label: 'Escola' },
        Data: { type: 'date', required: true, label: 'Data' },
        Tipo_Viagem: { type: 'select', required: true, label: 'Período', options: ['IDA', 'VOLTA'] },
        Status_Frequencia: { type: 'select', required: true, label: 'Status', options: ['PRESENTE', 'AUSENTE', 'JUSTIFICADO'] },
        Timestamp_Registro: { type: 'datetime', required: true, label: 'Timestamp Registro', validation: { readonly: true } },
    },
    // Schemas for primary and operational entities
    Evento: {
      ID_Evento: { type: 'string', required: true, label: 'ID Evento' },
      Timestamp: { type: 'datetime', required: true, label: 'Timestamp', validation: { readonly: true } },
      Tipo_Evento: { type: 'select', required: true, label: 'Tipo de Evento', options: ['REUNIAO', 'TREINAMENTO', 'MANUTENCAO_PROGRAMADA', 'OUTRO'] },
      Descricao: { type: 'string', required: true, label: 'Descrição' },
      Usuario_Responsavel: { type: 'string', required: true, label: 'Usuário Responsável' },
      Data_Evento: { type: 'date', required: false, label: 'Data do Evento' },
      Horario_Inicio: { type: 'time', required: false, label: 'Horário de Início' },
      Status_Evento: { type: 'select', required: true, label: 'Status', options: ['AGENDADO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'], defaultValue: 'AGENDADO' },
    },
    Incidente: {
      ID_Incidente: { type: 'string', required: true, label: 'ID Incidente' },
      Timestamp: { type: 'datetime', required: true, label: 'Timestamp', validation: { readonly: true } },
      ID_Viagem: { type: 'string', required: true, label: 'ID Viagem' },
      ID_Rota: { type: 'string', required: true, label: 'ID Rota' },
      ID_Veiculo: { type: 'string', required: true, label: 'ID Veículo' },
      ID_Monitor: { type: 'string', required: true, label: 'ID Monitor' },
      Tipo_Incidente: { type: 'select', required: true, label: 'Tipo de Incidente', options: ['MECANICO', 'COMPORTAMENTAL', 'ACIDENTE', 'ATRASO', 'OUTRO'] },
      Descricao_Ocorrencia: { type: 'string', required: true, label: 'Descrição' },
      Gravidade: { type: 'select', required: true, label: 'Gravidade', options: ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA'] },
      Status_Resolucao: { type: 'select', required: true, label: 'Status', options: ['ABERTO', 'EM_ANDAMENTO', 'RESOLVIDO', 'FECHADO'], defaultValue: 'ABERTO' },
    },
    Viagem: {
      ID_Viagem: { type: 'string', required: true, label: 'ID Viagem' },
      ID_Rota: { type: 'string', required: true, label: 'ID Rota' },
      ID_Onibus: { type: 'string', required: true, label: 'ID Ônibus' },
      ID_Monitor: { type: 'string', required: true, label: 'ID Monitor' },
      Data_Viagem: { type: 'date', required: true, label: 'Data da Viagem' },
      Periodo: { type: 'select', required: true, label: 'Período', options: ['IDA', 'VOLTA'] },
      Status_Viagem: { type: 'select', required: true, label: 'Status da Viagem', options: ['PLANEJADA', 'EM_CURSO', 'CONCLUIDA', 'CANCELADA'], defaultValue: 'PLANEJADA' },
      KM_Percorridos: { type: 'number', required: false, label: 'KM Percorridos' },
      Passageiros_Transportados: { type: 'number', required: false, label: 'Passageiros' },
    },
    Manutencao: {
      ID_Manutencao: { type: 'string', required: true, label: 'ID Manutenção' },
      Data: { type: 'date', required: true, label: 'Data' },
      ID_Veiculo: { type: 'string', required: true, label: 'Veículo' },
      Tipo_Manutencao: { type: 'select', required: true, label: 'Tipo', options: ['PREVENTIVA', 'CORRETIVA', 'EMERGENCIAL'] },
      Descricao_Servico: { type: 'string', required: true, label: 'Descrição do Serviço' },
      Custo_Total: { type: 'number', required: true, label: 'Custo Total' },
      Status_Pagamento: { type: 'select', required: false, label: 'Status Pagamento', options: ['PENDENTE', 'PAGO', 'ATRASADO'], defaultValue: 'PENDENTE' },
    },
    ConsumoCombustivel: {
      ID_Abastecimento: { type: 'string', required: true, label: 'ID Abastecimento' },
      Data: { type: 'date', required: true, label: 'Data' },
      ID_Veiculo: { type: 'string', required: true, label: 'Veículo' },
      Litros_Abastecidos: { type: 'number', required: true, label: 'Litros Abastecidos' },
      Valor_Total: { type: 'number', required: true, label: 'Valor Total' },
      KM_Atual: { type: 'number', required: true, label: 'KM Atual' },
    },
    DesempenhoEscolar: {
      ID_Analise: { type: 'string', required: true, label: 'ID Análise' },
      Data: { type: 'date', required: true, label: 'Data' },
      RA_Aluno: { type: 'string', required: true, label: 'RA Aluno' },
      Nota_Media: { type: 'number', required: false, label: 'Nota Média' },
      Frequencia_Escolar_Percent: { type: 'percentage', required: false, label: 'Frequência Escolar (%)' },
      Frequencia_Transporte_Percent: { type: 'percentage', required: false, label: 'Frequência Transporte (%)' },
      Status_Acompanhamento: { type: 'select', required: true, label: 'Status', options: ['NORMAL', 'ATENCAO', 'CRITICO'], defaultValue: 'NORMAL' },
    },
    EvasaoEscolar: {
      ID_Caso: { type: 'string', required: true, label: 'ID Caso' },
      Data_Identificacao: { type: 'date', required: true, label: 'Data de Identificação' },
      RA_Aluno: { type: 'string', required: true, label: 'RA Aluno' },
      Fatores_Risco: { type: 'string', required: false, label: 'Fatores de Risco' },
      Score_Risco_Evasao: { type: 'number', required: false, label: 'Score de Risco' },
      Status_Caso: { type: 'select', required: true, label: 'Status do Caso', options: ['MONITORAMENTO', 'INTERVENCAO', 'RESOLVIDO', 'EVADIU'], defaultValue: 'MONITORAMENTO' },
    },
    AtividadeExtracurricular: {
      ID: { type: 'string', required: true, label: 'ID', validation: { readonly: true } },
      Numero_Solicitacao: { type: 'string', required: true, label: 'Número da Solicitação', validation: { readonly: true } },
      Timestamp: { type: 'datetime', required: true, label: 'Data da Solicitação', validation: { readonly: true } },
      Status: { type: 'select', required: true, label: 'Status', options: ['SOLICITADO', 'APROVADO_DIRETOR', 'APROVADO_CRE', 'APROVADO_TRANSPORTE', 'REJEITADO', 'CONCLUIDO'], defaultValue: 'SOLICITADO', validation: { readonly: true } },
      Nome_Escola: { type: 'select', required: true, label: 'Escola', entity: 'Escola', valueField: 'Nome_Escola', textField: 'Nome_Escola' },
      Nome_Solicitante: { type: 'string', required: true, label: 'Nome do Solicitante' },
      Email_Solicitante: { type: 'email', required: true, label: 'Email do Solicitante' },
      Nome_Atividade: { type: 'string', required: true, label: 'Nome da Atividade' },
      Data_Atividade: { type: 'date', required: true, label: 'Data da Atividade' },
      Horario_Inicio: { type: 'time', required: true, label: 'Horário de Início' },
      Horario_Fim: { type: 'time', required: true, label: 'Horário de Fim' },
      Endereco_Destino: { type: 'string', required: true, label: 'Endereço de Destino' },
      Link_Itinerario: { type: 'url', required: false, label: 'Link do Itinerário (Google Maps)' },
      Qtd_Estudantes: { type: 'number', required: true, label: 'Quantidade de Estudantes' },
      Qtd_Professores: { type: 'number', required: true, label: 'Quantidade de Professores' },
      Descricao_Atividade: { type: 'textarea', required: false, label: 'Descrição da Atividade' },
      Comentarios: { type: 'textarea', required: false, label: 'Comentários Adicionais' }
    },
  };

  /**
   * @const {Object.<string, Function>} FORMATTERS
   * @description Central repository for dropdown text formatters.
   */
  const FORMATTERS = {
    Rotas: (item) => `${item.ID_Rota} - ${item.Nome_Rota} (${item.Nome_Escola} - ${item.Turno})`,
    Monitores: (item) => `${item.Nome_Completo} (${item.Celular})`,
    Alunos: (item) => `${item.Nome_Completo} (RA: ${item.RA})`,
    Onibus: (item) => `${item.Placa} - ${item.Modelo}`
  };

  /**
   * Alignment layer between UI entities and spreadsheet headers.
   */
  // ENTITY_TO_SHEET now maps logical entity names to the actual human-readable sheet names
  // (e.g., 'Aluno' -> 'Alunos') so consumers that compare against sheet names work correctly.
  const ENTITY_TO_SHEET = {
    Aluno: SHEET_NAMES.ALUNOS,
    Rota: SHEET_NAMES.ROTAS,
    Monitor: SHEET_NAMES.MONITORES,
    Secretario: SHEET_NAMES.SECRETARIOS,
    Onibus: SHEET_NAMES.ONIBUS,
    Frequencia: SHEET_NAMES.FREQUENCIA,
    Evento: SHEET_NAMES.EVENTOS,
    Incidente: SHEET_NAMES.INCIDENTES,
    Escola: SHEET_NAMES.ESCOLAS,
    Viagem: SHEET_NAMES.VIAGENS,
    Manutencao: SHEET_NAMES.MANUTENCAO_VEICULOS,
    ConsumoCombustivel: SHEET_NAMES.COMBUSTIVEL_CONSUMO,
    DesempenhoEscolar: SHEET_NAMES.DESEMPENHO_ESCOLAR,
    EvasaoEscolar: SHEET_NAMES.EVASAO_ESCOLAR,
    AtividadeExtracurricular: SHEET_NAMES.ATIVIDADES_EXTRACURRICULARES,
  };

  /**
   * FIELD_ALIASES maps logical schema field names to actual sheet header names when they differ.
   * Only specify differences; identical names are resolved directly.
   */
  const FIELD_ALIASES = {
    Aluno: {
      // UI/schema -> SHEET_HEADERS.ALUNOS
      ID_Aluno: 'RA',
      CPF: 'CPF_Aluno',
      Endereco_Residencial: 'Endereco',
      Nome_Escola: 'Escola_Ano_Turma', // consolidated field in current headers
      Status: 'Status_Cadastro',
      Necessita_Acompanhante: 'Necessidades_Especiais',
      Data_Nascimento: 'Data_Nascimento',
      ID_Rota: 'ID_Rota',
    },
    Rota: {
      Vagas_Ocupadas: 'Capacidade_Maxima', // best-effort mapping; calculated elsewhere
      Horario_Ida: 'Horario_Inicio',
      Horario_Volta: 'Horario_Fim',
      ID_Onibus: 'ID_Onibus',
      ID_Monitor: 'ID_Monitor_Titular',
      Status_Rota: 'Status_Rota',
    },
    Monitor: {
      Celular: 'Telefone',
      Status: 'Status_Atividade',
    },
    Secretario: {
      Nome_Secretario: 'Nome_Completo',
      Nome_Escola: 'Escola_Vinculada',
      Celular: 'Telefone',
    },
    Onibus: {
      Capacidade_Total: 'Capacidade_Passageiros',
      Status_Veiculo: 'Status_Onibus',
      Ultima_Revisao: 'Data_Ultima_Inspecao',
    },
    Frequencia: {
      ID_Frequencia: 'ID_Frequencia_Detalhada',
      ID_Aluno: 'RA_Aluno',
      Tipo_Viagem: 'Periodo',
      Timestamp_Registro: 'Timestamp',
      Status_Frequencia: 'Status_Frequencia',
    }
  };

  // --- END OF CENTRALIZED SCHEMA DEFINITION ---


  /**
   * Returns headers for a given sheet key.
   * @param {string} sheetKey One of keys in SHEET_NAMES/SHEET_HEADERS (e.g., 'ALUNOS').
   * @returns {string[]|null}
   */
  const getSheetHeaders = (sheetKeyOrName) => {
    try {
      // Prefer live headers from the spreadsheet when running inside GAS and CONFIG available.
      // This makes the heuristics adapt to the real sheet structure while keeping a static fallback.
      try {
        if (typeof SpreadsheetApp !== 'undefined' && typeof CONFIG !== 'undefined' && CONFIG && CONFIG.SPREADSHEET_ID) {
          // Resolve the human-readable sheet name (accept either key or name)
          let sheetName = null;
          if (SHEET_HEADERS[sheetKeyOrName]) {
            // caller passed a sheet key (e.g., 'ESCOLAS')
            const key = sheetKeyOrName;
            sheetName = SHEET_NAMES[key] || null;
          } else {
            // caller may have provided the human-readable name already
            const foundKey = Object.keys(SHEET_NAMES).find(k => SHEET_NAMES[k] === sheetKeyOrName);
            sheetName = foundKey ? sheetKeyOrName : sheetKeyOrName;
          }
          if (sheetName) {
            const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
            const sheet = ss.getSheetByName(sheetName);
            if (sheet) {
              const lastCol = Math.max(1, sheet.getLastColumn());
              const values = sheet.getRange(1, 1, 1, lastCol).getValues();
              if (values && values[0]) {
                return values[0].map(h => (h === null || typeof h === 'undefined' ? '' : String(h).trim()));
              }
            }
          }
        }
      } catch (liveErr) {
        // If live read fails (permissions, runtime not GAS, etc.), fall back to static headers below.
      }

      // Static fallback: support both sheet key and human-readable name
      if (SHEET_HEADERS[sheetKeyOrName]) return SHEET_HEADERS[sheetKeyOrName];
      const key = Object.keys(SHEET_NAMES).find(k => SHEET_NAMES[k] === sheetKeyOrName);
      if (key && SHEET_HEADERS[key]) return SHEET_HEADERS[key];
      return null;
    } catch (e) {
      return null;
    }
  };

  /**
   * Normalize a logical entity record to an array matching the spreadsheet header order.
   * Uses aliases when names differ and fills missing fields with null/default.
   * @param {string} entityName e.g., 'Aluno'
   * @param {Object} record key/value pairs using logical schema names
   * @returns {{header:string[], row:any[]}} normalized row ready to be appended
   */
  const normalizeToHeaders = (entityName, record) => {
    const sheetKey = ENTITY_TO_SHEET[entityName];
    const headers = getSheetHeaders(sheetKey) || [];
    const schema = SCHEMAS[entityName] || {};
    const alias = (FIELD_ALIASES[entityName] || {});

    const row = headers.map((header) => {
      // Try direct match by header name first
      if (record.hasOwnProperty(header)) return record[header];
      // Try reverse alias lookup
      const logicalKey = Object.keys(alias).find((k) => alias[k] === header);
      if (logicalKey && record.hasOwnProperty(logicalKey)) return record[logicalKey];
      // Try case-insensitive match
      const ciKey = Object.keys(record).find((k) => k.toLowerCase() === header.toLowerCase());
      if (ciKey) return record[ciKey];
      // Fallback to default from schema if present
      const logicalFromSchema = Object.keys(schema).find((k) => (alias[k] || k) === header);
      if (logicalFromSchema && schema[logicalFromSchema] && schema[logicalFromSchema].hasOwnProperty('defaultValue')) {
        return schema[logicalFromSchema].defaultValue;
      }
      return null;
    });

    return { header: headers, row };
  };

  /**
   * Validate alignment between SCHEMAS and SHEET_HEADERS, returning diagnostics without throwing.
   * Enhanced: provides suggestions for alias mappings, fuzzy matches and severity classification.
   * @returns {{success:boolean, details:Object}} details include per-entity missing/extraneous fields and suggestions
   */
  const validateAlignment = () => {

    // Helper: normalize header text for fuzzy comparison
    const normalize = (s) => {
      if (!s && s !== '') return '';
      return String(s).toLowerCase().replace(/[\s\-_\.]+/g, '').replace(/[^a-z0-9]/g, '');
    };

    // Helper: Levenshtein distance (iterative)
    const levenshtein = (a, b) => {
      a = a || '';
      b = b || '';
      const al = a.length;
      const bl = b.length;
      if (al === 0) return bl;
      if (bl === 0) return al;
      const matrix = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
      for (let i = 0; i <= al; i++) matrix[i][0] = i;
      for (let j = 0; j <= bl; j++) matrix[0][j] = j;
      for (let i = 1; i <= al; i++) {
        for (let j = 1; j <= bl; j++) {
          const cost = a[i - 1] === b[j - 1] ? 0 : 1;
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,      // deletion
            matrix[i][j - 1] + 1,      // insertion
            matrix[i - 1][j - 1] + cost // substitution
          );
        }
      }
      return matrix[al][bl];
    };

    // Scoring function: lower is better (distance ratio)
    const similarityScore = (s1, s2) => {
      const n1 = normalize(s1);
      const n2 = normalize(s2);
      if (n1.length === 0 && n2.length === 0) return 0;
      const dist = levenshtein(n1, n2);
      const maxLen = Math.max(n1.length, n2.length) || 1;
      return dist / maxLen; // 0..1 where 0 means identical
    };

    const details = {};

    Object.keys(ENTITY_TO_SHEET).forEach((entity) => {
      const sheetKey = ENTITY_TO_SHEET[entity];
      const headers = getSheetHeaders(sheetKey) || [];
      const schema = SCHEMAS[entity] || {};
      const alias = FIELD_ALIASES[entity] || {};
      const logicalToHeader = (k) => alias[k] || k;
      const schemaProjected = Object.keys(schema).map(logicalToHeader);

      // direct differences
      const missingInHeaders = schemaProjected.filter(h => !headers.includes(h));
      const extraInHeaders = headers.filter(h => !schemaProjected.includes(h));

      // Build suggestion list: try to match missing schema header names to extra sheet headers
      const suggestions = [];
      missingInHeaders.forEach(missing => {
        let best = { candidate: null, score: 1.0 };
        extraInHeaders.forEach(extra => {
          const score = similarityScore(missing, extra);
          if (score < best.score) {
            best = { candidate: extra, score };
          }
        });

        // Accept suggestion if similarity is high enough (threshold)
        // threshold 0.35 is conservative; adjust if necessary
        if (best.candidate && best.score <= 0.35) {
          // Find logical key that produced the missing projection (reverse alias or direct)
          const logicalKey = Object.keys(schema).find(k => (alias[k] || k) === missing) || null;
          suggestions.push({
            missingHeader: missing,
            suggestedHeader: best.candidate,
            similarity: 1 - best.score,
            logicalKey: logicalKey
          });
        } else {
          suggestions.push({
            missingHeader: missing,
            suggestedHeader: null,
            similarity: null,
            logicalKey: Object.keys(schema).find(k => (alias[k] || k) === missing) || null
          });
        }
      });

      // Also attempt to detect likely aliases not yet declared: reverse matches where schema logical names exist
      const aliasCandidates = {};
      Object.keys(schema).forEach(logical => {
        const projected = logicalToHeader(logical);
        if (!headers.includes(projected)) {
          // Try to find a header that closely matches either logical or label
          const label = (schema[logical] && schema[logical].label) ? schema[logical].label : logical;
          let best = { candidate: null, score: 1.0, reason: null };
          headers.forEach(h => {
            const s1 = similarityScore(projected, h);
            const s2 = similarityScore(label, h);
            const chosen = s1 <= s2 ? { score: s1, reason: 'projected' } : { score: s2, reason: 'label' };
            if (chosen.score < best.score) {
              best = { candidate: h, score: chosen.score, reason: chosen.reason };
            }
          });
          if (best.candidate && best.score <= 0.35) {
            aliasCandidates[logical] = { header: best.candidate, confidence: 1 - best.score, reason: best.reason };
          }
        }
      });

      // Severity classification
      const severity = (missingInHeaders.length > 0) ? (missingInHeaders.length > 3 ? 'critical' : 'warning') : (extraInHeaders.length > 0 ? 'info' : 'ok');

      details[entity] = {
        sheetKey,
        missingInHeaders,
        extraInHeaders,
        headerCount: headers.length,
        schemaFieldCount: Object.keys(schema).length,
        suggestions,
        aliasCandidates,
        severity
      };
    });

    const success = Object.values(details).every((d) => d.missingInHeaders.length === 0 && d.extraInHeaders.length === 0);
    return { success, details };
  };

  /**
   * Returns the schema for a given entity.
   * @param {string} entityName - The name of the entity (e.g., 'Aluno', 'Rota').
   * @returns {EntitySchema | null} The schema object or null if not found.
   */
  const getSchema = (entityName) => {
    return SCHEMAS[entityName] || null;
  };

  /**
   * Resolve the actual sheet name for a logical entity.
   * @param {string} entityName One of SCHEMAS keys (e.g., 'Aluno')
   * @returns {string|null} The sheet name (e.g., 'Alunos') or null
   */
  const getSheetName = (entityName) => {
    try {
      // ENTITY_TO_SHEET may store either the sheet key (e.g., 'ALUNOS') or the human-readable sheet name (e.g., 'Alunos').
      const mapped = ENTITY_TO_SHEET[entityName];
      if (!mapped) return null;
      // If mapped is a sheet key present in SHEET_NAMES, return the human-readable name
      if (SHEET_NAMES[mapped]) return SHEET_NAMES[mapped];
      // If mapped already looks like a human-readable name, return it directly
      const isValue = Object.values(SHEET_NAMES).indexOf(mapped) !== -1;
      if (isValue) return mapped;
      // As a last resort, if entityName itself maps to a key in SHEET_NAMES, return that
      if (SHEET_NAMES[entityName]) return SHEET_NAMES[entityName];
      return null;
    } catch (e) {
      return null;
    }
  };

  /**
   * Map a sheet header-keyed record to logical schema keys using aliases.
   * @param {string} entityName
   * @param {Object} record header-keyed object
   * @returns {Object} logical-keyed object
   */
  const mapFromHeaders = (entityName, record) => {
    const schema = SCHEMAS[entityName] || {};
    const alias = FIELD_ALIASES[entityName] || {};
    // Build header->logical map: prefer explicit alias reverse, then direct matches
    const reverse = {};
    Object.keys(schema).forEach((logical) => {
      const header = alias[logical] || logical;
      reverse[header] = logical;
    });
    const logicalObj = {};
    Object.keys(record || {}).forEach((header) => {
      const logical = reverse[header] || Object.keys(reverse).find(k => k.toLowerCase() === header.toLowerCase() && reverse[k]) && reverse[Object.keys(reverse).find(k => k.toLowerCase() === header.toLowerCase())];
      if (logical) {
        logicalObj[logical] = record[header];
      } else {
        // keep unmapped header as-is to not lose data (optional)
        logicalObj[header] = record[header];
      }
    });
    return logicalObj;
  };

  /**
   * Returns the dropdown formatter for a given entity type.
   * @param {string} entityType - The type of the entity for the dropdown.
   * @returns {Function | null} The formatter function or null.
   */
  const getFormatter = (entityType) => {
    return FORMATTERS[entityType] || ((item) => item.text || item.value);
  };

  /**
   * Returns a comprehensive list of all sheets to be created, including their names and headers.
   * @returns {Array<{sheetKey: string, sheetName: string, headers: string[]}>}
   */
  const getAllSheetData = () => {
    return Object.keys(SHEET_NAMES).map(sheetKey => {
      const sheetName = SHEET_NAMES[sheetKey];
      const headers = SHEET_HEADERS[sheetKey] || [];
      return { sheetKey, sheetName, headers };
    }).filter(s => s.headers.length > 0); // Filter out sheets with no headers defined
  };

  return {
    // Export core constants so external modules can rely on canonical sheet names/headers
    SHEET_NAMES,
    SHEET_HEADERS,
    SCHEMAS,
    ENTITY_TO_SHEET,
    FIELD_ALIASES,

    // Functional API
    getSchema,
    getFormatter,
    getSheetHeaders,
    getSheetName,
    normalizeToHeaders,
    validateAlignment,
    mapFromHeaders,
    getAllSheetData, // Expose the new function
  };
})();
 /**
 * Exposes SchemaService.getSchema to be callable from the frontend.
 * @param {string} entityName The name of the entity.
 * @returns {Object} The schema for the entity.
 */
function getSchema(entityName) {
  return SchemaService.getSchema(entityName);
}

/**
 * Exposes a lightweight alignment report to the frontend or for logs.
 * @returns {Object} alignment report
 */
function getSchemaAlignmentReport() {
  try {
    return SchemaService.validateAlignment();
  } catch (e) {
    return { success: false, error: String(e) };
  }
}
