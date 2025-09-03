/**
 * @file NotificationService.gs
 * @description Serviço de notificações inteligentes com IA para o SIG-TE
 * Gera alertas automáticos baseados em análise de dados e padrões
 * @version 1.0.0
 */

var NotificationService = (function() {
  var _logger = typeof LoggerService !== 'undefined' ? LoggerService : console;

  /**
   * Configurações do serviço de notificações - CRE-PP Personalizado
   * Baseado na Portaria Nº 20/2022 e diretrizes específicas da CRE-PP
   */
  var NOTIFICATION_CONFIG = {
    MAX_NOTIFICATIONS: 100, // Aumentado para comportar mais alertas CRE-PP
    ALERT_THRESHOLDS: {
      FREQUENCY_LOW: 75, // % de frequência baixa
      CAPACITY_HIGH: 90, // % de capacidade alta
      INCIDENTS_HIGH: 5,  // número de incidentes por dia
      DATA_STALE: 24,     // horas sem atualização
      ATTESTATION_DEADLINE: 24, // Prazo de 24h para atesto (Portaria Nº 20/2022)
      INVOICE_RECEIPT_DEADLINE: 48, // Prazo de 48h para recebimento definitivo
      CONTRACT_RENEWAL_DAYS: 60, // Dias para alerta de renovação de contrato
      VEHICLE_AGE_LIMIT: 7, // Idade máxima de veículos (anos)
      TRAFFIC_AUTH_WARNING_DAYS: 30, // Dias para alerta de vencimento de autorização
    },
    CHECK_INTERVAL: 300000, // 5 minutos
    AI_ANALYSIS_INTERVAL: 1800000, // 30 minutos
    ADMIN_EMAIL: 'sandra.brito@edu.se.df.gov.br', // Email CRE-PP para alertas críticos
    
    // Limiares integrados do AbsenceAnalysisService
    DROPOUT_RISK_THRESHOLD: 30, // % de ausências para risco de evasão escolar
    WARNING_THRESHOLD: 20, // % de ausências para alerta preventivo
    CRITICAL_ABSENCE_RATE: 40, // % de ausências críticas por escola
    
    // Configurações específicas CRE-PP
    EXTRACURRICULAR_MIN_DAYS: 15, // Dias mínimos para solicitação extracurricular
    
    // Palavras-chave para observações incomuns (expandido)
    UNUSUAL_KEYWORDS: [
      'anulado', 'não houve transporte', 'paralisação', 'apenas', 'estudantes', 
      'interrupção', 'cancelado', 'suspenso', 'greve', 'manifestação',
      'acidente', 'quebra', 'manutenção', 'falta de combustível',
      'motorista ausente', 'veículo indisponível', 'chuva forte',
      'alagamento', 'bloqueio de via', 'emergência'
    ],
    
    // Configurações de email
    EMAIL_CONFIG: {
      CRITICAL_RECIPIENTS: ['sandra.brito@edu.se.df.gov.br'],
      HIGH_PRIORITY_RECIPIENTS: ['sandra.brito@edu.se.df.gov.br'],
      COPY_RECIPIENTS: [] // Para cópias quando necessário
    }
  };

  /**
   * Armazenamento de notificações
   */
  var notifications = [];
  var notificationId = 1;

  /**
   * =================================================================
   * ================ SISTEMA DE NOTIFICAÇÕES AUTOMÁTICAS ==========
   * =================================================================
   */

  /**
   * Inicializa o sistema de notificações
   * @returns {Object} Status da inicialização
   */
  function initialize() {
    try {

  /**
   * =================================================================
   * ================ VERIFICAÇÕES CRE-PP PERSONALIZADAS =============
   * =================================================================
   */

  function getAdminEmail() {
    try {
      if (typeof getConfig !== 'undefined') {
        var cfg = getConfig('NOTIFICATIONS.ADMIN_EMAIL', null);
        if (cfg) return cfg;
      }
      return NOTIFICATION_CONFIG.ADMIN_EMAIL;
    } catch (e) {
      return NOTIFICATION_CONFIG.ADMIN_EMAIL;
    }
  }

  function sendAdminEmail(subject, body, recipients, priority) {
    try {
      var to = recipients || getAdminEmail();
      priority = priority || 'MÉDIA';
      
      // Determinar destinatários baseado na prioridade
      if (priority === 'CRÍTICA' || priority === 'ALTA') {
        to = NOTIFICATION_CONFIG.EMAIL_CONFIG.CRITICAL_RECIPIENTS.join(',');
      } else if (priority === 'ALTA') {
        to = NOTIFICATION_CONFIG.EMAIL_CONFIG.HIGH_PRIORITY_RECIPIENTS.join(',');
      }
      
      if (typeof MailApp !== 'undefined' && to) {
        var emailOptions = {
          to: to,
          subject: `[CRE-PP ${priority}] ${subject}`,
          htmlBody: `
            <div style="font-family: Arial, sans-serif; max-width: 600px;">
              <div style="background-color: ${priority === 'CRÍTICA' ? '#dc3545' : priority === 'ALTA' ? '#fd7e14' : '#28a745'}; color: white; padding: 15px; border-radius: 5px 5px 0 0;">
                <h2 style="margin: 0;">🚨 Alerta CRE-PP - Prioridade ${priority}</h2>
              </div>
              <div style="background-color: #f8f9fa; padding: 20px; border: 1px solid #dee2e6; border-radius: 0 0 5px 5px;">
                ${body}
                <hr style="margin: 20px 0;">
                <small style="color: #6c757d;">
                  <strong>Sistema:</strong> SIG-TE - Sistema Integrado de Gestão de Transporte Escolar<br>
                  <strong>Timestamp:</strong> ${new Date().toLocaleString('pt-BR')}<br>
                  <strong>Contato CRE-PP:</strong> sandra.brito@edu.se.df.gov.br
                </small>
              </div>
            </div>
          `
        };
        
        // Adicionar cópia se necessário
        if (NOTIFICATION_CONFIG.EMAIL_CONFIG.COPY_RECIPIENTS.length > 0) {
          emailOptions.cc = NOTIFICATION_CONFIG.EMAIL_CONFIG.COPY_RECIPIENTS.join(',');
        }
        
        MailApp.sendEmail(emailOptions);
        
        _logger.logEvent('info', '[NotificationService] Email enviado com sucesso', { 
          to: to, 
          subject: subject, 
          priority: priority 
        });
      }
    } catch (e) {
      _logger.logEvent('error', '[NotificationService] Falha ao enviar e-mail', { 
        error: e.message, 
        subject: subject, 
        priority: priority 
      });
    }
  }

  /**
   * 1. Verificação de Atesto de Frequência Pendente (Portaria Nº 20/2022)
   * Identifica registros de frequência disponibilizados há mais de 24h sem atesto
   */
  function checkPendingAttestations() {
    try {
      if (typeof DataService === 'undefined') return { success: false, error: 'DataService não disponível' };
      
      var sources = ['frequencia', 'frequencias', 'frequencia_mensal', 'frequencias_mensais'];
      var data = null;
      
      for (var i = 0; i < sources.length; i++) {
        try {
          var res = DataService.getByEntity ? DataService.getByEntity(sources[i]) : DataService.getEntityData(sources[i]);
          if (res && res.length > 0) { 
            data = res; 
            break; 
          }
        } catch (e) {
          continue;
        }
      }
      
      if (!data || !data.length) {
        return { success: true, checked: 0, alerts: 0 };
      }

      var now = new Date();
      var alertsGenerated = 0;
      
      data.forEach(function(rec) {
        var disponibilizado = rec.Disponibilizado_Em || rec.Data_Disponibilizacao || rec.Data_Criacao;
        var atestadoDiretor = rec.Atestado_Diretor_Em || rec.Status_Atesto_Diretor;
        var atestadoEmpresa = rec.Atestado_Empresa_Em || rec.Status_Atesto_Empresa;
        
        if (!disponibilizado) return;
        
        var dispDate = new Date(disponibilizado);
        if (isNaN(dispDate.getTime())) return;
        
        var hoursElapsed = (now - dispDate) / (1000 * 60 * 60); // horas
        
        // Verifica se passou de 24h e não foi atestado
        var diretorPendente = !atestadoDiretor || String(atestadoDiretor).toUpperCase().includes('PENDENTE');
        var empresaPendente = !atestadoEmpresa || String(atestadoEmpresa).toUpperCase().includes('PENDENTE');
        
        if (hoursElapsed > NOTIFICATION_CONFIG.ALERT_THRESHOLDS.ATTESTATION_DEADLINE && (diretorPendente || empresaPendente)) {
          var escola = rec.Nome_Escola || rec.Escola || 'Escola não informada';
          var itinerario = rec.ID_Rota || rec.Itinerario || rec.Descricao_Itinerario || 'Itinerário não informado';
          var dataRef = rec.Data_Frequencia || rec.Mes_Ano || rec.Periodo || 'Data não informada';
          
          var pendentes = [];
          if (diretorPendente) pendentes.push('Diretor da Unidade Escolar');
          if (empresaPendente) pendentes.push('Representante da Empresa');
          
          var horasAtrasoFormatted = Math.round(hoursElapsed);
          var message = `ATENÇÃO CRÍTICA: Atesto de frequência pendente há mais de ${NOTIFICATION_CONFIG.ALERT_THRESHOLDS.ATTESTATION_DEADLINE} horas para ${escola}, Itinerário ${itinerario}, referente a ${dataRef}. Pendente de atesto: ${pendentes.join(' e ')}. Ação imediata necessária conforme Portaria Nº 20/2022.`;
          
          createNotification({
            type: 'CRÍTICO',
            priority: 'ALTA',
            title: 'Atesto de Frequência Pendente - Portaria Nº 20/2022',
            message: message,
            category: 'ATESTO_PENDENTE',
            metadata: {
              escola: escola,
              itinerario: itinerario,
              dataRef: dataRef,
              horasAtraso: horasAtrasoFormatted,
              pendentes: pendentes,
              portaria: 'Portaria Nº 20/2022',
              prazoLegal: NOTIFICATION_CONFIG.ALERT_THRESHOLDS.ATTESTATION_DEADLINE + ' horas',
              sistemaAtesto: 'SEI'
            }
          });
          
          // Enviar email crítico com formatação aprimorada
          var emailBody = `
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <h3 style="color: #856404; margin-top: 0;">⚠️ VIOLAÇÃO DE PRAZO LEGAL</h3>
              <p><strong>Escola:</strong> ${escola}</p>
              <p><strong>Itinerário:</strong> ${itinerario}</p>
              <p><strong>Período de Referência:</strong> ${dataRef}</p>
              <p><strong>Tempo de Atraso:</strong> ${horasAtrasoFormatted} horas (Prazo legal: ${NOTIFICATION_CONFIG.ALERT_THRESHOLDS.ATTESTATION_DEADLINE}h)</p>
              <p><strong>Pendente de Atesto:</strong> ${pendentes.join(' e ')}</p>
              <p><strong>Base Legal:</strong> Portaria Nº 20/2022</p>
              <p><strong>Sistema de Atesto:</strong> SEI (Sistema Eletrônico de Informações)</p>
            </div>
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <p style="margin: 0;"><strong>AÇÃO REQUERIDA:</strong> Proceder imediatamente com o atesto eletrônico via SEI para regularizar a situação e evitar impactos no processamento de pagamentos.</p>
            </div>
          `;
          
          sendAdminEmail(
            'Atesto de Frequência Pendente - ' + escola,
            emailBody,
            null,
            'CRÍTICA'
          );
          
          alertsGenerated++;
        }
      });
      
      return { success: true, checked: data.length, alerts: alertsGenerated };
      
    } catch (error) {
      if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
        LoggerService.logEvent('error', 'NotificationService', 'Erro em checkPendingAttestations: ' + error.message);
      }
      return { success: false, error: error.message };
    }
  }

  /**
   * 2. Verificação de Risco de Evasão baseada em AbsenceAnalysisService
   * Utiliza limiares definidos para identificar alunos em risco
   */
  function checkStudentDropoutRisk() {
    try {
      if (typeof DataService === 'undefined') return { success: false, error: 'DataService não disponível' };
      
      var alunosData = null;
      var frequenciaData = null;
      
      try {
        alunosData = DataService.getByEntity ? DataService.getByEntity('alunos') : [];
        frequenciaData = DataService.getByEntity ? DataService.getByEntity('frequencia') : [];
      } catch (e) {
        return { success: false, error: 'Erro ao acessar dados: ' + e.message };
      }
      
      if (!alunosData || !frequenciaData) {
        return { success: true, checked: 0, alerts: 0 };
      }
      
      var alertsGenerated = 0;
      var now = new Date();
      var thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      // Analisar cada aluno
      alunosData.forEach(function(aluno) {
        if (!aluno.ID_Aluno && !aluno.RA) return;
        
        var alunoId = aluno.ID_Aluno || aluno.RA;
        var nomeAluno = aluno.Nome_Completo || aluno.Nome || 'Aluno não identificado';
        var cpfAluno = aluno.CPF || 'CPF não informado';
        var escola = aluno.Nome_Escola || aluno.Escola || 'Escola não informada';
        
        // Calcular ausências dos últimos 30 dias
        var totalDias = 0;
        var diasAusentes = 0;
        
        frequenciaData.forEach(function(freq) {
          var freqAlunoId = freq.ID_Aluno || freq.RA;
          if (freqAlunoId !== alunoId) return;
          
          var dataFreq = new Date(freq.Data_Frequencia || freq.Data);
          if (isNaN(dataFreq.getTime()) || dataFreq < thirtyDaysAgo) return;
          
          totalDias++;
          if (freq.Status_Frequencia === 'AUSENTE' || freq.Presente === false || freq.Presente === 'NAO') {
            diasAusentes++;
          }
        });
        
        if (totalDias === 0) return;
        
        var percentualAusencias = (diasAusentes / totalDias) * 100;
        
        // Verificar limiares integrados do AbsenceAnalysisService
        if (percentualAusencias >= NOTIFICATION_CONFIG.DROPOUT_RISK_THRESHOLD) {
          var message = `ALERTA: Aluno ${nomeAluno} (CPF: ${cpfAluno}) atingiu ${percentualAusencias.toFixed(1)}% de ausências nos últimos 30 dias, indicando risco de evasão escolar conforme limiar do AbsenceAnalysisService.`;
          
          createNotification({
            type: 'CRÍTICO',
            priority: 'ALTA',
            title: 'Risco de Evasão Escolar - AbsenceAnalysisService',
            message: message,
            category: 'RISCO_EVASAO',
            metadata: {
              alunoId: alunoId,
              nomeAluno: nomeAluno,
              cpfAluno: cpfAluno,
              escola: escola,
              percentualAusencias: percentualAusencias,
              diasAusentes: diasAusentes,
              totalDias: totalDias,
              limiarRisco: NOTIFICATION_CONFIG.DROPOUT_RISK_THRESHOLD,
              servicoOrigem: 'AbsenceAnalysisService',
              acaoRecomendada: 'Contatar responsáveis e avaliar medidas de reintegração'
            }
          });
          
          // Enviar email para casos críticos de evasão
          var emailBody = `
            <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <h3 style="color: #721c24; margin-top: 0;">🚨 RISCO CRÍTICO DE EVASÃO ESCOLAR</h3>
              <p><strong>Aluno:</strong> ${nomeAluno}</p>
              <p><strong>CPF:</strong> ${cpfAluno}</p>
              <p><strong>Escola:</strong> ${escola}</p>
              <p><strong>Taxa de Ausências:</strong> ${percentualAusencias.toFixed(1)}% (${diasAusentes} de ${totalDias} dias)</p>
              <p><strong>Limiar de Risco:</strong> ${NOTIFICATION_CONFIG.DROPOUT_RISK_THRESHOLD}%</p>
              <p><strong>Período Analisado:</strong> Últimos 30 dias</p>
            </div>
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <p style="margin: 0;"><strong>AÇÃO REQUERIDA:</strong> Contatar imediatamente os responsáveis pelo aluno e avaliar medidas de reintegração para prevenir evasão escolar.</p>
            </div>
          `;
          
          sendAdminEmail(
            'Risco de Evasão Escolar - ' + nomeAluno,
            emailBody,
            null,
            'ALTA'
          );
          
          alertsGenerated++;
        } else if (percentualAusencias >= NOTIFICATION_CONFIG.WARNING_THRESHOLD) {
          var message = `ALERTA: Aluno ${nomeAluno} (CPF: ${cpfAluno}) apresenta ${percentualAusencias.toFixed(1)}% de ausências nos últimos 30 dias. Monitoramento preventivo necessário conforme AbsenceAnalysisService.`;
          
          createNotification({
            type: 'ALERTA',
            priority: 'MÉDIA',
            title: 'Ausências Elevadas - Monitoramento Preventivo',
            message: message,
            category: 'AUSENCIAS_ELEVADAS',
            metadata: {
              alunoId: alunoId,
              nomeAluno: nomeAluno,
              escola: escola,
              percentualAusencias: percentualAusencias,
              limiarAlerta: NOTIFICATION_CONFIG.WARNING_THRESHOLD,
              servicoOrigem: 'AbsenceAnalysisService',
              acaoRecomendada: 'Monitoramento preventivo e acompanhamento'
            }
          });
          
          alertsGenerated++;
        }
      });
      
      // Verificar escolas com alta taxa de ausência
      var escolasStats = {};
      frequenciaData.forEach(function(freq) {
        var escola = freq.Nome_Escola || freq.Escola || 'Não informada';
        var dataFreq = new Date(freq.Data_Frequencia || freq.Data);
        if (isNaN(dataFreq.getTime()) || dataFreq < thirtyDaysAgo) return;
        
        if (!escolasStats[escola]) {
          escolasStats[escola] = { total: 0, ausentes: 0 };
        }
        
        escolasStats[escola].total++;
        if (freq.Status_Frequencia === 'AUSENTE' || freq.Presente === false || freq.Presente === 'NAO') {
          escolasStats[escola].ausentes++;
        }
      });
      
      Object.keys(escolasStats).forEach(function(escola) {
        var stats = escolasStats[escola];
        if (stats.total === 0) return;
        
        var percentualAusencias = (stats.ausentes / stats.total) * 100;
        
        if (percentualAusencias >= NOTIFICATION_CONFIG.CRITICAL_ABSENCE_RATE) {
          var message = `ALERTA GERAL: ${escola} apresenta taxa média de ausência de ${percentualAusencias.toFixed(1)}% nos últimos 30 dias. Investigar causas específicas.`;
          
          createNotification({
            type: 'ALERTA',
            priority: 'ALTA',
            title: 'Taxa Crítica de Ausências por Escola',
            message: message,
            category: 'ESCOLA_AUSENCIAS_CRITICAS',
            metadata: {
              escola: escola,
              percentualAusencias: percentualAusencias,
              totalRegistros: stats.total,
              ausencias: stats.ausentes
            }
          });
          
          alertsGenerated++;
        }
      });
      
      return { success: true, checked: alunosData.length, alerts: alertsGenerated };
      
    } catch (error) {
      _logger.logEvent('error', 'NotificationService', 'Erro em checkStudentDropoutRisk: ' + error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * 3. Verificação de Observações Incomuns em Registros de Frequência
   * Escaneia campos de observações procurando palavras-chave críticas
   */
  function checkUnusualFrequencyObservations() {
    try {
      if (typeof DataService === 'undefined') return { success: false, error: 'DataService não disponível' };
      
      var frequenciaData = null;
      try {
        frequenciaData = DataService.getByEntity ? DataService.getByEntity('frequencia') : [];
      } catch (e) {
        return { success: false, error: 'Erro ao acessar dados de frequência: ' + e.message };
      }
      
      if (!frequenciaData || frequenciaData.length === 0) {
        return { success: true, checked: 0, alerts: 0 };
      }
      
      var alertsGenerated = 0;
      var keyWords = NOTIFICATION_CONFIG.UNUSUAL_KEYWORDS;
      
      frequenciaData.forEach(function(freq) {
        var escola = freq.Nome_Escola || freq.Escola || 'Escola não informada';
        var itinerario = freq.ID_Rota || freq.Itinerario || freq.Descricao_Itinerario || 'Itinerário não informado';
        var data = freq.Data_Frequencia || freq.Data || 'Data não informada';
        var observacoes = freq.Observacoes || freq.Observacao || freq.Obs || '';
        
        if (!observacoes) return;
        
        var observacoesLower = observacoes.toLowerCase();
        var foundKeywords = [];
        var criticalKeywords = [];
        
        // Palavras-chave críticas que requerem atenção imediata
        var criticalWords = ['anulado', 'cancelado', 'suspenso', 'greve', 'acidente', 'emergência'];
        
        keyWords.forEach(function(keyword) {
          if (observacoesLower.includes(keyword)) {
            foundKeywords.push(keyword);
            if (criticalWords.includes(keyword)) {
              criticalKeywords.push(keyword);
            }
          }
        });
        
        if (foundKeywords.length > 0) {
          var isCritical = criticalKeywords.length > 0;
          var priority = isCritical ? 'ALTA' : 'MÉDIA';
          var type = isCritical ? 'ALERTA' : 'INFORMAÇÃO';
          
          var message = `${isCritical ? 'ALERTA CRÍTICO' : 'OBSERVAÇÃO REGISTRADA'}: Verifique o registro de frequência de ${escola}, Itinerário ${itinerario}, em ${data}, com a observação: "${observacoes}". ${isCritical ? 'Situação crítica detectada - ação imediata necessária.' : 'Pode indicar alteração no serviço ou baixa adesão incomum.'}`;
          
          createNotification({
            type: type,
            priority: priority,
            title: isCritical ? 'Situação Crítica em Frequência - CRE-PP' : 'Observação Incomum em Frequência',
            message: message,
            category: 'OBSERVACAO_INCOMUM',
            metadata: {
              escola: escola,
              itinerario: itinerario,
              data: data,
              observacoes: observacoes,
              keywordsFound: foundKeywords,
              criticalKeywords: criticalKeywords,
              isCritical: isCritical,
              acaoRecomendada: isCritical ? 'Verificar imediatamente a situação e tomar medidas corretivas' : 'Monitorar e investigar se necessário'
            }
          });
          
          // Enviar email para situações críticas
          if (isCritical) {
            var emailBody = `
              <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 10px 0;">
                <h3 style="color: #721c24; margin-top: 0;">⚠️ SITUAÇÃO CRÍTICA DETECTADA</h3>
                <p><strong>Escola:</strong> ${escola}</p>
                <p><strong>Itinerário:</strong> ${itinerario}</p>
                <p><strong>Data:</strong> ${data}</p>
                <p><strong>Observação:</strong> "${observacoes}"</p>
                <p><strong>Palavras-chave Críticas:</strong> ${criticalKeywords.join(', ')}</p>
              </div>
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 10px 0;">
                <p style="margin: 0;"><strong>AÇÃO REQUERIDA:</strong> Verificar imediatamente a situação reportada e tomar as medidas corretivas necessárias para garantir a continuidade do serviço de transporte escolar.</p>
              </div>
            `;
            
            sendAdminEmail(
              'Situação Crítica em Transporte - ' + escola,
              emailBody,
              null,
              'ALTA'
            );
          }
          
          alertsGenerated++;
        }
      });
      
      return { success: true, checked: frequenciaData.length, alerts: alertsGenerated };
      
    } catch (error) {
      _logger.logEvent('error', 'NotificationService', 'Erro em checkUnusualFrequencyObservations: ' + error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * 4. Verificação de Solicitações Extracurriculares Fora do Prazo
   * Monitora solicitações enviadas com menos de 15 dias de antecedência
   */
  function checkLateExtracurricularRequests() {
    try {
      if (typeof DataService === 'undefined') return { success: false, error: 'DataService não disponível' };
      
      var extracurricularData = null;
      try {
        var sources = ['atividades_extracurriculares', 'extracurriculares', 'eventos', 'solicitacoes_extracurriculares'];
        for (var i = 0; i < sources.length; i++) {
          try {
            var res = DataService.getByEntity ? DataService.getByEntity(sources[i]) : [];
            if (res && res.length > 0) {
              extracurricularData = res;
              break;
            }
          } catch (e) {
            continue;
          }
        }
      } catch (e) {
        return { success: false, error: 'Erro ao acessar dados extracurriculares: ' + e.message };
      }
      
      if (!extracurricularData || !extracurricularData.length) {
        return { success: true, checked: 0, alerts: 0 };
      }
      
      var alertsGenerated = 0;
      var now = new Date();
      
      extracurricularData.forEach(function(evento) {
        var dataSolicitacao = new Date(evento.Data_Solicitacao || evento.Data_Criacao || evento.Timestamp);
        var dataEvento = new Date(evento.Data_Evento || evento.Data_Atividade || evento.Data);
        
        if (isNaN(dataSolicitacao.getTime()) || isNaN(dataEvento.getTime())) return;
        
        var diasAntecedencia = (dataEvento - dataSolicitacao) / (1000 * 60 * 60 * 24);
        
        if (diasAntecedencia < NOTIFICATION_CONFIG.EXTRACURRICULAR_MIN_DAYS) {
          var nomeEvento = evento.Nome_Evento || evento.Nome_Atividade || evento.Descricao || 'Evento não identificado';
          var escola = evento.Nome_Escola || evento.Escola || 'Escola não informada';
          var dataEventoStr = dataEvento.toLocaleDateString('pt-BR');
          var dataSolicitacaoStr = dataSolicitacao.toLocaleDateString('pt-BR');
          var diasAntecedenciaFormatted = Math.round(diasAntecedencia);
          
          var message = `ALERTA CRE-PP: Solicitação de transporte para atividade extracurricular "${nomeEvento}" da ${escola}, programada para ${dataEventoStr}, foi enviada em ${dataSolicitacaoStr} com apenas ${diasAntecedenciaFormatted} dias de antecedência (mínimo exigido: ${NOTIFICATION_CONFIG.EXTRACURRICULAR_MIN_DAYS} dias). Alto risco de não atendimento devido ao prazo insuficiente.`;
          
          createNotification({
            type: 'ALERTA',
            priority: 'MÉDIA',
            title: 'Solicitação Extracurricular Fora do Prazo - CRE-PP',
            message: message,
            category: 'EXTRACURRICULAR_PRAZO',
            metadata: {
              eventoId: evento.ID || evento.ID_Evento,
              nomeEvento: nomeEvento,
              escola: escola,
              dataEvento: dataEventoStr,
              dataSolicitacao: dataSolicitacaoStr,
              diasAntecedencia: diasAntecedenciaFormatted,
              prazoMinimo: NOTIFICATION_CONFIG.EXTRACURRICULAR_MIN_DAYS,
              risco: 'Alto risco de não atendimento',
              acaoRecomendada: 'Avaliar viabilidade de atendimento e comunicar à escola'
            }
          });
          
          // Enviar email para alertas de prazo extracurricular
          var emailBody = `
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <h3 style="color: #856404; margin-top: 0;">⚠️ SOLICITAÇÃO EXTRACURRICULAR FORA DO PRAZO</h3>
              <p><strong>Evento:</strong> ${nomeEvento}</p>
              <p><strong>Escola:</strong> ${escola}</p>
              <p><strong>Data do Evento:</strong> ${dataEventoStr}</p>
              <p><strong>Data da Solicitação:</strong> ${dataSolicitacaoStr}</p>
              <p><strong>Antecedência:</strong> ${diasAntecedenciaFormatted} dias (Mínimo: ${NOTIFICATION_CONFIG.EXTRACURRICULAR_MIN_DAYS} dias)</p>
              <p><strong>Status:</strong> <span style="color: #dc3545;">Alto risco de não atendimento</span></p>
            </div>
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <p style="margin: 0;"><strong>AÇÃO REQUERIDA:</strong> Avaliar urgentemente a viabilidade de atendimento da solicitação e comunicar à escola sobre a situação, considerando os prazos operacionais necessários para organização do transporte.</p>
            </div>
          `;
          
          sendAdminEmail(
            'Solicitação Extracurricular Fora do Prazo - ' + escola,
            emailBody,
            null,
            'MÉDIA'
          );
          
          alertsGenerated++;
        }
      });
      
      return { success: true, checked: extracurricularData.length, alerts: alertsGenerated };
      
    } catch (error) {
      _logger.logEvent('error', 'NotificationService', 'Erro em checkLateExtracurricularRequests: ' + error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Executa todas as verificações CRE-PP personalizadas (Instrução 2/33)
   * Função principal para monitoramento proativo integrado
   */
  function runCreppMonitoring() {
    try {
      _logger.logEvent('info', '[NotificationService] Iniciando monitoramento CRE-PP - Instrução 2/33');
      
      var results = {
        timestamp: new Date(),
        crepp: 'Coordenação Regional de Ensino - Plano Piloto',
        instruction: 'Instrução 2/33 - Monitoramento Proativo',
        checks: {
          pendingAttestations: checkPendingAttestations(),
          dropoutRisk: checkStudentDropoutRisk(),
          unusualObservations: checkUnusualFrequencyObservations(),
          lateExtracurricular: checkLateExtracurricularRequests()
        },
        summary: {
          totalChecks: 0,
          totalAlerts: 0,
          success: true
        }
      };
      
      Object.keys(results.checks).forEach(function(key) {
        var check = results.checks[key];
        if (check.success) {
          results.summary.totalChecks += check.checked || 0;
          results.summary.totalAlerts += check.alerts || 0;
        } else {
          results.summary.success = false;
        }
      });
      
      // Enviar relatório consolidado se houver alertas críticos
      if (results.summary.totalAlerts > 0) {
        var criticalCount = notifications.filter(n => n.type === 'CRÍTICO' && n.priority === 'ALTA').length;
        
        if (criticalCount > 0) {
          var reportBody = `
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <h3 style="color: #155724; margin-top: 0;">📊 RELATÓRIO DE MONITORAMENTO CRE-PP</h3>
              <p><strong>Instrução:</strong> 5/33 - Monitoramento Proativo</p>
              <p><strong>Timestamp:</strong> ${results.timestamp.toLocaleString('pt-BR')}</p>
              <p><strong>Registros Verificados:</strong> ${results.summary.totalChecks}</p>
              <p><strong>Total de Alertas:</strong> ${results.summary.totalAlerts}</p>
              <p><strong>Alertas Críticos:</strong> ${criticalCount}</p>
            </div>
            <div style="background-color: #f8f9fa; border: 1px solid #dee2e6; padding: 15px; border-radius: 5px; margin: 10px 0;">
              <h4>Verificações Realizadas:</h4>
              <ul>
                <li><strong>Atesto de Frequência Pendente:</strong> ${results.checks.pendingAttestations.checked || 0} registros (${results.checks.pendingAttestations.alerts || 0} alertas)</li>
                <li><strong>Risco de Evasão Escolar:</strong> ${results.checks.dropoutRisk.checked || 0} alunos (${results.checks.dropoutRisk.alerts || 0} alertas)</li>
                <li><strong>Observações Incomuns:</strong> ${results.checks.unusualObservations.checked || 0} registros (${results.checks.unusualObservations.alerts || 0} alertas)</li>
                <li><strong>Solicitações Extracurriculares:</strong> ${results.checks.lateExtracurricular.checked || 0} solicitações (${results.checks.lateExtracurricular.alerts || 0} alertas)</li>
              </ul>
            </div>
          `;
          
          sendAdminEmail(
            'Relatório de Monitoramento CRE-PP - ' + results.summary.totalAlerts + ' alertas',
            reportBody,
            null,
            criticalCount > 0 ? 'ALTA' : 'MÉDIA'
          );
        }
      }
      
      _logger.logEvent('info', '[NotificationService] Monitoramento CRE-PP concluído', {
        totalChecks: results.summary.totalChecks,
        totalAlerts: results.summary.totalAlerts,
        success: results.summary.success
      });
      
      return results;
      
    } catch (error) {
      _logger.logEvent('error', 'NotificationService', 'Erro no monitoramento CRE-PP: ' + error.message);
      return { success: false, error: error.message };
    }
  }

  // 5) Contratos próximos do vencimento / emergencial / indenizatório
  function checkContractStatus() {
    try {
      if (typeof DataService === 'undefined') return;
      var res = (DataService.getEntityData('contratos') || {});
      var rows = res.data || [];
      var now = new Date();
      rows.forEach(function(c){
        var fim = new Date(c.Data_Fim || c.Vigencia_Fim);
        var tipo = (c.Tipo || c.Modalidade || '').toString().toLowerCase();
        var diasRest = isNaN(fim) ? null : Math.ceil((fim - now) / 86400000);
        if ((diasRest !== null && diasRest <= 60) || tipo.includes('emergencial') || tipo.includes('indeniz')) {
          var msg = `ALERTA DE CONTRATO: O Contrato ${c.Numero_Contrato || c.ID_Contrato} para a Região ${c.Regiao || c.Nome_Regiao || 'N/D'} está ${tipo.includes('indeniz') ? 'em modo indenizatório' : (tipo.includes('emergencial') ? 'emergencial' : 'próximo do vencimento')} ${fim && !isNaN(fim) ? ('e vence em ' + fim.toLocaleDateString('pt-BR')) : ''}. Ações de renovação ou nova licitação são urgentes.`;
          createNotification({ category: 'CONTRATO', type: 'ALERTA', message: msg, priority: 'ALTA', metadata: c });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkContractStatus erro', { error: error.message });
    }
  }

  // 6) Questionários de avaliação pendentes (junho/novembro)
  function checkOverdueQuestionnaires() {
    try {
      if (typeof DataService === 'undefined') return;
      var res = (DataService.getEntityData('questionarios_avaliacao') || {});
      var rows = res.data || [];
      if (!rows.length) return;
      var now = new Date();
      var mes = now.getMonth() + 1; // 1-12
      var semestreMes = (mes >= 1 && mes <= 6) ? 6 : 11; // junho ou novembro
      var semestreNome = semestreMes === 6 ? 'Junho' : 'Novembro';
      var ano = now.getFullYear();

      var bySchool = {};
      rows.forEach(function(r){
        var esc = r.Escola || r.Nome_Escola;
        if (!esc) return;
        bySchool[esc] = bySchool[esc] || [];
        bySchool[esc].push(r);
      });

      Object.keys(bySchool).forEach(function(escola){
        var hasThisSemester = bySchool[escola].some(function(r){
          var m = parseInt(r.Mes || r.Semestre_Mes || 0, 10);
          var a = parseInt(r.Ano || r.Ano_Referencia || 0, 10);
          return a === ano && m === semestreMes;
        });
        if (!hasThisSemester) {
          var msg = `ALERTA DE QUALIDADE: O Questionário de Avaliação da ${escola} referente ao semestre ${semestreNome}/${ano} está pendente de entrega. Prazo de preenchimento obrigatório conforme regulamento.`;
          createNotification({ category: 'QUALIDADE', type: 'ALERTA', message: msg, priority: 'MÉDIA', metadata: { escola: escola, semestre: semestreNome, ano: ano } });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkOverdueQuestionnaires erro', { error: error.message });
    }
  }

  // 7) Duplicidade de benefício (Passe Livre + Transporte Locado)
  function checkBenefitDuplicity() {
    try {
      if (typeof DataService === 'undefined') return;
      var res = (DataService.getEntityData('alunos') || {});
      var rows = res.data || [];
      rows.forEach(function(a){
        var passe = (a.Passe_Livre || a.Beneficio_Passe_Livre || '').toString().toUpperCase();
        var locado = (a.Transporte_Locado || a.Usa_Transporte_Locado || '').toString().toUpperCase();
        var dup = (passe === 'SIM' || passe === 'TRUE' || passe === 'X') && (locado === 'SIM' || locado === 'TRUE' || locado === 'X');
        if (dup) {
          var msg = `VIOLAÇÃO DE NORMA: Aluno ${a.Nome_Aluno || a.Nome_Completo || a.ID_Aluno} detectado com benefício de transporte em duplicidade (Passe Livre + Transporte Locado). Ação imediata de exclusão do transporte locado necessária conforme Portaria 192 SEEDF.`;
          createNotification({ category: 'CONFORMIDADE', type: 'CRÍTICO', message: msg, priority: 'ALTA', metadata: a });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkBenefitDuplicity erro', { error: error.message });
    }
  }

  // 8) Autorização de tráfego Detran/DF vencendo/expirada
  function checkVehicleTrafficAuthorization() {
    try {
      if (typeof DataService === 'undefined') return;
      var buses = (DataService.getEntityData('onibus') || {}).data || [];
      var rotas = (DataService.getEntityData('rotas') || {}).data || [];
      var rotaPorOnibus = {};
      rotas.forEach(function(r){ if (r.ID_Onibus) rotaPorOnibus[r.ID_Onibus] = r; });
      var now = new Date();
      buses.forEach(function(b){
        var v = new Date(b.Autorizacao_Trafego_Validade || b.Vistoria_Validade || b.Autorizacao_Validade);
        if (isNaN(v)) return;
        var dias = Math.ceil((v - now) / 86400000);
        if (dias <= 30) {
          var rota = rotaPorOnibus[b.ID_Onibus] || {};
          var it = rota.Descricao_Itinerario || rota.Nome_Rota || rota.ID_Rota || 'N/D';
          var msg = `ALERTA URGENTE: Autorização de tráfego do veículo ${b.Placa || 'N/D'}, itinerário ${it}, vence em ${v.toLocaleDateString('pt-BR')}. Ação imediata necessária para evitar interrupção do serviço e responsabilidade solidária (TCDF).`;
          createNotification({ category: 'FROTA', type: 'ALERTA', message: msg, priority: 'ALTA', metadata: { placa: b.Placa, validade: v } });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkVehicleTrafficAuthorization erro', { error: error.message });
    }
  }

  // 9) Idade máxima da frota > 7 anos
  function checkVehicleAgeCompliance() {
    try {
      if (typeof DataService === 'undefined') return;
      var buses = (DataService.getEntityData('onibus') || {}).data || [];
      var nowY = new Date().getFullYear();
      buses.forEach(function(b){
        var ano = parseInt(b.Ano_Fabricacao || b.Ano || 0, 10);
        if (!ano) return;
        var idade = nowY - ano;
        if (idade > 7) {
          var msg = `NÃO CONFORMIDADE CRÍTICA: O veículo ${b.Placa || 'N/D'}, itinerário ${b.ID_Rota || 'N/D'}, excede a idade máxima de 7 anos. É necessário plano de substituição ou justificativa (TCDF).`;
          createNotification({ category: 'FROTA', type: 'CRÍTICO', message: msg, priority: 'ALTA', metadata: { placa: b.Placa, ano: ano, idade: idade } });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkVehicleAgeCompliance erro', { error: error.message });
    }
  }

  // 10) Regularidade fiscal de fornecedores (certidões)
  function checkSupplierFiscalRegularity() {
    try {
      if (typeof DataService === 'undefined') return;
      var entities = ['fornecedores', 'empresas'];
      var data = null;
      for (var i = 0; i < entities.length; i++) {
        var res = (DataService.getEntityData(entities[i]) || {});
        if (res.data && res.data.length) { data = res.data; break; }
      }
      if (!data) return;
      var now = new Date();
      data.forEach(function(f){
        var v = new Date(f.Certidoes_Validade || f.Validade_Certidoes || f.Validade_Regularidade_Fiscal);
        if (isNaN(v)) return;
        if (v < now) {
          var msg = `BLOQUEIO DE PAGAMENTO: As certidões de regularidade fiscal da empresa ${f.Nome_Empresa || f.Empresa || f.CNPJ} estão vencidas. O pagamento do serviço será retido até a regularização. Ação urgente necessária.`;
          createNotification({ category: 'CONTRATADO', type: 'CRÍTICO', message: msg, priority: 'ALTA', metadata: f });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkSupplierFiscalRegularity erro', { error: error.message });
    }
  }

  // 11) Outras não conformidades contratuais / CTB
  function checkContractualAndCTBCompliance() {
    try {
      if (typeof DataService === 'undefined') return;
      var entities = ['fiscalizacao', 'inspecoes', 'ocorrencias_fiscalizacao'];
      for (var i = 0; i < entities.length; i++) {
        var res = (DataService.getEntityData(entities[i]) || {});
        var rows = res.data || [];
        rows.forEach(function(o){
          if (!o.Irregularidade && !o.Descricao) return;
          var msg = `OCORRÊNCIA DE FISCALIZAÇÃO: O veículo ${o.Placa || 'N/D'}, itinerário ${o.ID_Rota || o.Itinerario || 'N/D'}, apresentou ${o.Irregularidade || o.Descricao}. Proceder com as penalidades previstas.`;
          var tipo = (o.Severidade || '').toString().toUpperCase().includes('CRIT') ? 'CRÍTICO' : 'ALERTA';
          var prio = tipo === 'CRÍTICO' ? 'ALTA' : 'MÉDIA';
          createNotification({ category: 'FISCALIZACAO', type: tipo, message: msg, priority: prio, metadata: o });
        });
      }
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkContractualAndCTBCompliance erro', { error: error.message });
    }
  }

  // 12) Prazo de 48h para recebimento definitivo de NF
  function checkInvoiceDefinitiveReceiptDeadline() {
    try {
      if (typeof DataService === 'undefined') return;
      var res = (DataService.getEntityData('faturas') || {});
      var rows = res.data || [];
      var now = new Date();
      rows.forEach(function(nf){
        var receb = new Date(nf.Recebido_Em || nf.Data_Recebimento);
        var definitivo = nf.Recebimento_Definitivo_Em ? new Date(nf.Recebimento_Definitivo_Em) : null;
        if (isNaN(receb)) return;
        var prazoLimite = new Date(receb.getTime() + 48 * 3600000);
        if (!definitivo || definitivo > prazoLimite) {
          var horasRest = Math.ceil((prazoLimite - now) / 3600000);
          if (horasRest <= 12) {
            var msg = `ATENÇÃO: O prazo de 48 horas para o recebimento definitivo da Nota Fiscal ${nf.Numero_Nota || nf.ID_Nota} do Contrato ${nf.Numero_Contrato || nf.ID_Contrato} está ${horasRest < 0 ? 'expirado' : 'expirando'}. Verificação e aceitação formal urgentes.`;
            createNotification({ category: 'PAGAMENTO', type: 'ALERTA', message: msg, priority: 'MÉDIA', metadata: nf });
            // Integração aprimorada: dispara alerta detalhado para gestores
            notifyPaymentDefinitiveReceiptDeadline({
              invoiceNumber: nf.Numero_Nota || nf.ID_Nota,
              contractNumber: nf.Numero_Contrato || nf.ID_Contrato,
              contractId: nf.ID_Contrato,
              receivedDate: receb,
              definitiveReceiptConfirmed: !!definitivo
            });
          }
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkInvoiceDefinitiveReceiptDeadline erro', { error: error.message });
    }
  }

  // 13) Documentação crítica para assinatura de contrato
  function checkContractDocumentationForSigning() {
    try {
      if (typeof DataService === 'undefined') return;
      var res = (DataService.getEntityData('contratos_documentos') || {});
      var rows = res.data || [];
      rows.forEach(function(d){
        if (String(d.Status || d.Entregue).toUpperCase().includes('PEND') || d.Obrigatorio === 'SIM') {
          var msg = `ALERTA DE CONTRATAÇÃO: Documentos obrigatórios para o Contrato ${d.Numero_Contrato || d.ID_Contrato} estão pendentes de entrega. Ações urgentes são necessárias para dar celeridade aos trâmites.`;
          createNotification({ category: 'CONTRATO', type: 'CRÍTICO', message: msg, priority: 'ALTA', metadata: d });
        }
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] checkContractDocumentationForSigning erro', { error: error.message });
    }
  }
      _logger.logEvent('info', '[NotificationService] Inicializando...');

      // A configuração de verificações automáticas agora é gerenciada por Triggers.gs

      // Executar verificação inicial
      performInitialChecks();

      _logger.logEvent('info', '[NotificationService] Inicializado com sucesso');
      return { success: true, message: 'Sistema de notificações ativo' };

    } catch (error) {
      const errorMessage = '[NotificationService] Erro na inicialização';
      _logger.logEvent('error', errorMessage, { error: error.message, stack: error.stack });
      return { success: false, error: error.message };
    }
  }

  /**
   * Executa verificações iniciais do sistema
   */
  function performInitialChecks() {
    try {
      _logger.logEvent('info', '[NotificationService] Executando verificações iniciais...');

      // Verificar integridade básica do sistema
      checkSystemHealth();

      // Verificar dados atualizados
      checkDataFreshness();

      // Executar análise de capacidade
      checkRouteOverload();

      // Verificar incidentes recentes
      checkRecentIncidents();

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro nas verificações iniciais', { error: error.message, stack: error.stack });
      createNotification({ category: 'SYSTEM', type: 'ERRO', message: 'Erro nas verificações iniciais do sistema', priority: 'ALTA' });
    }
  }

  /**
   * Executa verificações regulares automáticas
   */
  function performRegularChecks() {
    try {
      _logger.logEvent('info', '[NotificationService] Executando verificações regulares...');

      // Verificar sobrecarga de rotas
      checkRouteOverload();

      // Verificar dados desatualizados
      checkDataFreshness();

      // Limpar notificações antigas
      cleanupOldNotifications();

      // Verificações CRE-PP
      checkPendingAttestations();
      checkStudentDropoutRisk();
      checkUnusualFrequencyObservations();
      checkContractStatus();
      checkOverdueQuestionnaires();
      checkBenefitDuplicity();
      checkVehicleTrafficAuthorization();
      checkVehicleAgeCompliance();
      checkSupplierFiscalRegularity();
      checkContractualAndCTBCompliance();
      checkInvoiceDefinitiveReceiptDeadline();
      checkContractDocumentationForSigning();

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro nas verificações regulares', { error: error.message, stack: error.stack });
    }
  }

  /**
   * Executa análise com IA para detectar padrões
   */
  function performAIAnalysis() {
    try {
      _logger.logEvent('info', '[NotificationService] Executando análise com IA...');

      if (typeof AIIntegrationService !== 'undefined') {
        // Coletar dados do sistema
        collectSystemDataForAI()
          .then(data => {
            // Detectar anomalias
            return AIIntegrationService.detectAnomalies(data, getBaseline());
          })
          .then(result => {
            if (result.success && result.anomalies && result.anomalies.length > 0) {
              processAIAnomalies(result.anomalies);
            }

            // Gerar insights preditivos
            return AIIntegrationService.generateDemandForecast(data, 7);
          })
          .then(forecast => {
            if (forecast.success) {
              processForecastAlerts(forecast.forecast);
            }
          })
          .catch(error => { // Captura erros de qualquer Promise na cadeia
            _logger.logEvent('warn', '[NotificationService] Erro na análise com IA (Promise chain)', { error: error.message, stack: error.stack });
          });
      } else {
        _logger.logEvent('warn', '[NotificationService] AIIntegrationService não definido. Análise de IA pulada.');
      }

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro na análise com IA (wrapper)', { error: error.message, stack: error.stack });
    }
  }

  /**
   * =================================================================
   * ================ VERIFICAÇÕES ESPECÍFICAS ======================
   * =================================================================
   */

  /**
   * Verifica saúde geral do sistema
   */
  function checkSystemHealth() {
    try {
      var health = {
        dataService: typeof DataService !== 'undefined',
        loggerService: typeof LoggerService !== 'undefined',
        geminiService: typeof GeminiService !== 'undefined',
        aiService: typeof AIIntegrationService !== 'undefined'
      };

      var healthyServices = Object.values(health).filter(Boolean).length;
      var totalServices = Object.keys(health).length;

      if (healthyServices < totalServices) {
        var missingServices = Object.keys(health).filter(function(key) { return !health[key]; });
        createNotification({
          category: 'SYSTEM',
          type: 'ALERTA',
          message: `Serviços indisponíveis: ${missingServices.join(', ')}`,
          priority: 'MEDIA',
          metadata: { services: health }
        });
      }

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro na verificação de saúde do sistema', { error: error.message, stack: error.stack });
    }
  }

  /**
   * Verifica sobrecarga de rotas
   */
  function checkRouteOverload() {
    try {
      if (typeof DataService === 'undefined') {
        _logger.logEvent('warn', '[NotificationService] DataService não definido. Verificação de sobrecarga de rotas pulada.');
        return;
      }

      var routes = (DataService.getEntityData('rotas') || {}).data || [];
      var students = (DataService.getEntityData('alunos') || {}).data || [];
      var vehicles = (DataService.getEntityData('onibus') || {}).data || [];

      routes.forEach(route => {
        var routeStudents = students.filter(student =>
          student.ID_Rota === route.ID_Rota && student.Status === 'ATIVO'
        );

        // Calcular ocupação considerando acompanhantes
        var occupancy = routeStudents.reduce((total, student) => {
          var needsCompanion = student.Necessita_Acompanhante === 'Sim';
          return total + (needsCompanion ? 2 : 1);
        }, 0);

        var vehicle = vehicles.find(v => v.ID_Onibus === route.ID_Onibus);
        var capacity = vehicle ? parseInt(vehicle.Capacidade_Total) || 0 : 0;

        if (capacity > 0) {
          var utilizationRate = (occupancy / capacity) * 100;

          if (utilizationRate > NOTIFICATION_CONFIG.ALERT_THRESHOLDS.CAPACITY_HIGH) {
            createNotification({
              category: 'ROTA',
              type: 'CRITICO',
              message: `Rota ${route.ID_Rota} sobrecarregada: ${utilizationRate.toFixed(1)}%`,
              priority: 'ALTA',
              metadata: {
                routeId: route.ID_Rota,
                school: route.Nome_Escola,
                occupancy: occupancy,
                capacity: capacity,
                utilizationRate: utilizationRate
              }
            });
          }
        }
      });

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro na verificação de sobrecarga', { error: error.message, stack: error.stack });
    }
  }

  /**
   * Verifica incidentes recentes
   */
  function checkRecentIncidents() {
    try {
      if (typeof DataService === 'undefined') {
        _logger.logEvent('warn', '[NotificationService] DataService não definido. Verificação de incidentes pulada.');
        return;
      }

      var incidents = (DataService.getEntityData('incidentes') || {}).data || [];
      var today = new Date();
      var todayStr = today.toISOString().split('T')[0];

      var todayIncidents = incidents.filter(incident =>
        incident.Data_Incidente && String(incident.Data_Incidente).includes(todayStr)
      );

      if (todayIncidents.length >= NOTIFICATION_CONFIG.ALERT_THRESHOLDS.INCIDENTS_HIGH) {
        createNotification({
          category: 'INCIDENTE',
          type: 'ALERTA',
          message: `${todayIncidents.length} incidentes registrados hoje`,
          priority: 'MEDIA',
          metadata: {
            count: todayIncidents.length,
            types: [].concat.apply([], todayIncidents.map(function(i) { return i.Tipo_Incidente; })).filter(function(v, i, a) { return a.indexOf(v) === i; })
          }
        });
      }

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro na verificação de incidentes', { error: error.message, stack: error.stack });
    }
  }

  /**
   * Verifica atualização dos dados
   */
  function checkDataFreshness() {
    try {
      var now = new Date();
      var staleThreshold = NOTIFICATION_CONFIG.ALERT_THRESHOLDS.DATA_STALE * 60 * 60 * 1000;

      // Verificar última atualização de frequência
      if (typeof DataService !== 'undefined') {
        var frequencyData = (DataService.getEntityData('frequencia') || {}).data || [];

        if (frequencyData.length > 0) {
          // Mapeia para timestamps válidos, ignorando ou tratando datas inválidas
          var validTimestamps = frequencyData.map(record => {
            var date = new Date(record.Data_Frequencia || 0);
            return isNaN(date.getTime()) ? 0 : date.getTime();
          }).filter(ts => ts > 0); // Filtra timestamps inválidos (0)

          var lastUpdate = validTimestamps.length > 0 ? new Date(Math.max(...validTimestamps)) : null;

          if (lastUpdate) {
            var timeSinceUpdate = now.getTime() - lastUpdate.getTime();

            if (timeSinceUpdate > staleThreshold) {
              var hoursSince = Math.floor(timeSinceUpdate / (60 * 60 * 1000));
              createNotification({
                category: 'DADOS',
                type: 'ALERTA',
                message: `Dados de frequência desatualizados há ${hoursSince} horas`,
                priority: 'MEDIA',
                metadata: { hoursSinceUpdate: hoursSince, lastUpdate: lastUpdate.toISOString() }
              });
            }
          } else {
            _logger.logEvent('warn', "[NotificationService] Não foi possível determinar a última atualização dos dados de frequência.");
          }
        }
      } else {
        _logger.logEvent('warn', "[NotificationService] DataService não definido. Verificação de atualização de dados pulada.");
      }

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro na verificação de atualização de dados', { error: error.message, stack: error.stack });
    }
  }

  /**
   * =================================================================
   * ================ PROCESSAMENTO DE ALERTAS DA IA ================
   * =================================================================
   */

  /**
   * Processa anomalias detectadas pela IA
   * @param {Array} anomalies - Lista de anomalias
   */
  function processAIAnomalies(anomalies) {
    try {
      anomalies.forEach(anomaly => {
        var severity = getSeverityFromAnomalyType(anomaly.type);
        var priority = getPriorityFromSeverity(severity);

        createNotification({
          category: 'IA_ANOMALIA',
          type: severity,
          message: `Anomalia detectada: ${anomaly.message}`,
          priority: priority,
          metadata: {
            anomalyType: anomaly.type,
            aiGenerated: true,
            timestamp: new Date().toISOString()
          }
        });
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro ao processar anomalias da IA', { error: error.message, stack: error.stack });
    }
  }

  /**
   * Processa alertas de previsão
   * @param {Object} forecast - Dados de previsão
   */
  function processForecastAlerts(forecast) {
    try {
      if (forecast && forecast.prediction && String(forecast.prediction).includes('crítico')) {
        createNotification({
          category: 'IA_PREVISAO',
          type: 'ALERTA',
          message: `Previsão crítica: ${forecast.prediction}`,
          priority: 'ALTA',
          metadata: {
            forecast: forecast,
            confidence: forecast.confidence,
            aiGenerated: true
          }
        });
      }
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro ao processar alertas de previsão', { error: error.message, stack: error.stack });
    }
  }

  /**
   * =================================================================
   * ================ GERENCIAMENTO DE NOTIFICAÇÕES =================
   * =================================================================
   */

  /**
   * Obtém notificações atuais com filtros opcionais
   * @param {Object} [options]
   * @param {string} [options.category] - Filtra por categoria (ex: 'FREQUENCIA')
   * @param {string} [options.type] - Filtra por tipo (ex: 'ALERTA', 'CRÍTICO')
   * @param {number} [options.sinceMinutes] - Filtra por tempo (minutos atrás)
   * @returns {Array} Lista de notificações
   */
  function getNotifications(options) {
    try {
      options = options || {};
      var sinceTs = null;
      if (options.sinceMinutes && !isNaN(options.sinceMinutes)) {
        sinceTs = Date.now() - (Number(options.sinceMinutes) * 60000);
      }

      return notifications.filter(function(n){
        if (options.category && n.category !== options.category) return false;
        if (options.type && n.type !== options.type) return false;
        if (sinceTs && new Date(n.timestamp).getTime() < sinceTs) return false;
        return true;
      });
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro em getNotifications', { error: error.message });
      return [];
    }
  }

  /**
   * Executa apenas o check de risco de evasão e retorna as notificações geradas
   * @returns {Array} Notificações de risco de evasão
   */
  function runDropoutRiskCheck() {
    try {
      if (typeof AbsenceAnalysisService === 'undefined' || typeof DataService === 'undefined') {
        _logger.logEvent('error', '[NotificationService] runDropoutRiskCheck - Serviços necessários não estão disponíveis.');
        return [];
      }

      // 1. Obter os dados necessários
      const routesData = DataService.getRoutesData();
      if (!routesData || !routesData.success) {
        _logger.logEvent('warn', '[NotificationService] runDropoutRiskCheck - Não foi possível obter dados das rotas.');
        return [];
      }

      // 2. Executar a análise de ausências
      const analysisResult = AbsenceAnalysisService.analyzeAbsences(routesData.data, {});
      if (!analysisResult || !analysisResult.success) {
        _logger.logEvent('warn', '[NotificationService] runDropoutRiskCheck - A análise de ausências falhou.');
        return [];
      }

      // 3. Identificar os riscos com base na análise
      const dropoutRisks = AbsenceAnalysisService.identifyDropoutRisks(analysisResult.data.studentAnalysis, {});
      
      // 4. Gerar notificações para os riscos encontrados
      dropoutRisks.forEach(risk => {
        createNotification({
          type: 'CRÍTICO',
          priority: 'ALTA',
          title: 'Risco de Evasão Escolar Identificado',
          message: `ALERTA: Aluno ${risk.studentName} (RA: ${risk.studentRA}) da escola ${risk.schoolName} apresenta ${risk.absencePercentage.toFixed(1)}% de ausências, indicando alto risco de evasão.`,
          category: 'RISCO_EVASAO',
          metadata: risk
        });
      });

      // 5. Retornar as notificações de risco de evasão recém-criadas
      return notifications.filter(n => n.category === 'RISCO_EVASAO');

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro em runDropoutRiskCheck', { error: error.message, stack: error.stack });
      return [];
    }
  }

  /**
  function createNotification(notificationData) {
    try {
      var { category, type, message, priority, metadata } = notificationData;
      var notification = {
        id: notificationId++,
        category: category || 'GERAL',
        type: type || 'INFORMATIVO',
        message: message || 'Mensagem não especificada',
        priority: priority || 'MEDIA',
        metadata: metadata || {},
        timestamp: new Date().toISOString(), // Armazenar como ISO string
        read: false,
        dismissed: false
      };

      // Verificar se não é duplicada
      var isDuplicate = notifications.some(n =>
        n.category === category &&
        n.type === type &&
        n.message === message &&
        (new Date().getTime() - new Date(n.timestamp).getTime()) < 300000 // 5 minutos
      );

      if (!isDuplicate) {
        notifications.unshift(notification);

        // Limitar número de notificações
        if (notifications.length > NOTIFICATION_CONFIG.MAX_NOTIFICATIONS) {
          notifications = notifications.slice(0, NOTIFICATION_CONFIG.MAX_NOTIFICATIONS);
        }

        _logger.logEvent('info', `[NotificationService] Notificação criada: ${message}` , {
          id: notification.id,
          category: category,
          type: type,
          priority: priority,
          metadata: metadata || {}
        });
      } else {
        _logger.logEvent('info', `[NotificationService] Notificação duplicada ignorada: ${message}`);
      }

      return notification;

    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro ao criar notificação', { error: error.message, stack: error.stack });
      return null;
    }
  }

  /**
   * Limpa notificações antigas
   */
  function cleanupOldNotifications() {
    try {
      var now = new Date().getTime();
      var cutoff = now - (NOTIFICATION_CONFIG.CHECK_INTERVAL * 2); // Manter pelo menos 2 ciclos

      notifications = notifications.filter(notification =>
        new Date(notification.timestamp).getTime() > cutoff
      );
    } catch (error) {
      _logger.logEvent('error', '[NotificationService] Erro ao limpar notificações antigas', { error: error.message, stack: error.stack });
    }
  }

  /**
   * =================================================================
   * ================ INTEGRAÇÃO COM SERVIÇOS EXTERNOS ===============
   * =================================================================
   */

  /**
   * Serviço de notificações do sistema.
   */

  // Notificação genérica
  function sendNotification(type, priority, message, recipients) {
    notifications.push({
      type,
      priority,
      message,
      recipients,
      sentAt: new Date()
    });
  }

  // Exemplos de integração (stubs)
  function notifyPaymentPending(paymentSummaryId) {
    // Funcionalidade de pagamento integrada diretamente
    return { success: true, message: 'Notificação de pagamento enviada' };
  }

  /**
   * =================================================================
   * ================ INTEGRAÇÃO COM MÓDULOS DE PAGAMENTO ===========
   * =================================================================
   */

  /**
   * Notifica gestores sobre sumário de pagamento aguardando conciliação ou atesto.
   */
  function notifyPaymentSummaryPending(paymentSummaryId, contractId, prazoHoras) {
    // TODO: Buscar dados do sumário e contrato
    createNotification({
      category: 'PAGAMENTO',
      type: 'ALERTA',
      message: `Sumário de pagamento do contrato ${contractId} aguardando conciliação/atesto. Prazo de ${prazoHoras} horas.`,
      priority: 'ALTA',
      metadata: { paymentSummaryId, contractId, prazoHoras }
    });
  }

  /**
   * Notifica responsáveis após conclusão de conciliação ou atesto de pagamento.
   */
  function notifyPaymentAttestationCompleted(paymentSummaryId, contractId) {
    createNotification({
      category: 'PAGAMENTO',
      type: 'INFORMATIVO',
      message: `Processo de conciliação/atesto do pagamento do contrato ${contractId} concluído.`,
      priority: 'MEDIA',
      metadata: { paymentSummaryId, contractId }
    });
  }

  /**
   * Notifica gestores quando o prazo para recebimento definitivo está próximo do vencimento.
   */
  function notifyPaymentDeadlineWarning(paymentSummaryId, contractId, horasRestantes) {
    createNotification(
      'PAGAMENTO',
      'ATENCAO',
      `Prazo para recebimento definitivo do pagamento do contrato ${contractId} está expirando em ${horasRestantes} horas.`,
      'ALTA',
      { paymentSummaryId, contractId, horasRestantes }
    );
  }

  /**
   * Notifica sobre pendência de atesto de frequência (prazo de 24h).
   */
  function notifyFrequencyAttestationDeadline(reportId, contractId, horasRestantes) {
    createNotification(
      'FREQUENCIA',
      'URGENTE',
      `Atesto de frequência do contrato ${contractId} pendente. Prazo de 24h expira em ${horasRestantes} horas.`,
      'ALTA',
      { reportId, contractId, horasRestantes }
    );
  }

  /**
   * Notifica sobre conclusão do atesto eletrônico de frequência.
   */
  function notifyFrequencyAttestationCompleted(reportId, contractId) {
    createNotification(
      'FREQUENCIA',
      'INFORMATIVO',
      `Atesto eletrônico de frequência do contrato ${contractId} concluído.`,
      'MEDIA',
      { reportId, contractId }
    );
  }

  /**
   * Notifica sobre discrepância relevante em aferição de percurso.
   */
  function notifyAferitionDiscrepanciaDetected(aferitionId, contractId, routeId, descricao) {
    createNotification(
      'AFERICAO',
      'ALERTA',
      `Discrepância detectada na aferição de percurso da rota ${routeId} do contrato ${contractId}: ${descricao}`,
      'ALTA',
      { aferitionId, contractId, routeId, descricao }
    );
  }

  /**
   * Notifica gestores de contrato sobre o prazo de 48h para recebimento definitivo do pagamento após recebimento da nota fiscal.
   * @param {Object} invoiceData - Dados da fatura (contrato, número da nota, data de recebimento, etc)
   */
  function notifyPaymentDefinitiveReceiptDeadline(invoiceData) {
    // Verifica se o prazo de 48h está expirando ou expirou
    var now = new Date();
    var receivedDate = new Date(invoiceData.receivedDate);
    var deadline = new Date(receivedDate.getTime() + 48 * 60 * 60 * 1000);
    var hoursLeft = (deadline - now) / (60 * 60 * 1000);

    if (hoursLeft <= 12 && !invoiceData.definitiveReceiptConfirmed) {
      var subject = "ALERTA: Prazo de 48h para recebimento definitivo da Nota Fiscal " + invoiceData.invoiceNumber + " do Contrato " + invoiceData.contractNumber;
      var message = "ATENÇÃO: O prazo de 48 horas para o recebimento definitivo da Nota Fiscal " + invoiceData.invoiceNumber +
        " do Contrato " + invoiceData.contractNumber + " está expirando/expirou. " +
        "É necessária a verificação da qualidade/quantidade e aceitação formal mediante termo detalhado. " +
        "O prazo pode ser prorrogado excepcionalmente, de forma justificada, por igual período, quando houver necessidade de diligências.";
      sendNotification({
        type: 'ALERTA',
        priority: 'ALTA',
        recipients: getContractManagers(invoiceData.contractId),
        subject: subject,
        message: message
      });
    }
  }

  return {
    initialize: initialize,
    performInitialChecks: performInitialChecks,
    performRegularChecks: performRegularChecks,
    performAIAnalysis: performAIAnalysis,
    createNotification: function(notificationData) { return createNotification(notificationData); },
    getNotifications: getNotifications,
    runDropoutRiskCheck: runDropoutRiskCheck,
    sendNotification: sendNotification, // Expor função de envio genérico
    notifyPaymentSummaryPending: notifyPaymentSummaryPending,
    notifyPaymentAttestationCompleted: notifyPaymentAttestationCompleted,
    notifyPaymentDeadlineWarning: notifyPaymentDeadlineWarning,
    notifyFrequencyAttestationDeadline: notifyFrequencyAttestationDeadline,
    notifyFrequencyAttestationCompleted: notifyFrequencyAttestationCompleted,
    notifyAferitionDiscrepanciaDetected: notifyAferitionDiscrepanciaDetected,

    // CRE-PP Personalized Monitoring Functions (Instrução 2/33)
    checkPendingAttestations: function() { return checkPendingAttestations(); },
    checkStudentDropoutRisk: function() { return checkStudentDropoutRisk(); },
    checkUnusualFrequencyObservations: function() { return checkUnusualFrequencyObservations(); },
    checkLateExtracurricularRequests: function() { return checkLateExtracurricularRequests(); },
    
    // Additional monitoring functions
    checkContractStatus: function() { return checkContractStatus(); },
    checkOverdueQuestionnaires: function() { return checkOverdueQuestionnaires(); },
    checkBenefitDuplicity: function() { return checkBenefitDuplicity(); },
    checkVehicleTrafficAuthorization: function() { return checkVehicleTrafficAuthorization(); },
    checkVehicleAgeCompliance: function() { return checkVehicleAgeCompliance(); },
    checkSupplierFiscalRegularity: function() { return checkSupplierFiscalRegularity(); },
    checkContractualAndCTBCompliance: function() { return checkContractualAndCTBCompliance(); },
    checkInvoiceDefinitiveReceiptDeadline: function() { return checkInvoiceDefinitiveReceiptDeadline(); },
    checkContractDocumentationForSigning: function() { return checkContractDocumentationForSigning(); },
    runCreppMonitoring: function() { return runCreppMonitoring(); }
  };

})(); 

