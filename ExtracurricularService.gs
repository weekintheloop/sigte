/**
 * @file ExtracurricularService.gs
 * @description Serviço para gerenciar solicitações de atividades extracurriculares
 * Inclui submissão, aprovação e integração com notificações
 * @version 1.0.0
 * @author SIG-TE Team
 */

var ExtracurricularService = (function() {
  var _logger = typeof LoggerService !== 'undefined' ? LoggerService : console;
  var _dataService = typeof DataService !== 'undefined' ? DataService : null;
  var _notificationService = typeof NotificationService !== 'undefined' ? NotificationService : null;

  /**
   * Configurações do serviço
   */
  var CONFIG = {
    MIN_ADVANCE_DAYS: 15,
    MAX_ADVANCE_DAYS: 90,
    MAX_DURATION_HOURS: 12,
    MIN_STUDENTS: 5,
    MAX_STUDENTS: 50,
    
    STATUS: {
      DRAFT: 'RASCUNHO',
      SUBMITTED: 'ENVIADA',
      UNDER_REVIEW: 'EM_ANALISE',
      APPROVED_SCHOOL: 'APROVADA_ESCOLA',
      APPROVED_CRE: 'APROVADA_CRE',
      APPROVED_TRANSPORT: 'APROVADA_TRANSPORTE',
      REJECTED: 'REJEITADA',
      CANCELLED: 'CANCELADA',
      COMPLETED: 'CONCLUIDA'
    },
    
    ACTIVITY_TYPES: {
      EDUCATIONAL: 'EDUCACIONAL',
      CULTURAL: 'CULTURAL',
      SPORTS: 'ESPORTIVA',
      FIELD_TRIP: 'VISITA_TECNICA',
      COMPETITION: 'COMPETICAO',
      OTHER: 'OUTROS'
    },
    
    APPROVAL_LEVELS: {
      SCHOOL_DIRECTOR: 'schoolDirector',
      CRE_COORDINATOR: 'creCoordinator',
      TRANSPORT_MANAGER: 'transportManager'
    },
    
    PRIORITY: {
      LOW: 'BAIXA',
      MEDIUM: 'MEDIA',
      HIGH: 'ALTA',
      URGENT: 'URGENTE'
    }
  };

  /**
   * Inicializa o serviço
   */
  function initialize() {
    try {
      _logger.logEvent('info', '[ExtracurricularService] Inicializando serviço');
      
      if (!_dataService) {
        throw new Error('DataService não disponível');
      }
      
      createDataStructure();
      
      _logger.logEvent('info', '[ExtracurricularService] Serviço inicializado com sucesso');
      return { success: true, message: 'Serviço inicializado' };
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro na inicialização', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Cria estrutura de dados necessária
   */
  function createDataStructure() {
    try {
      var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = spreadsheet.getSheetByName('atividades_extracurriculares');
      
      if (!sheet) {
        sheet = spreadsheet.insertSheet('atividades_extracurriculares');
        
        var headers = [
          'ID', 'Numero_Solicitacao', 'Timestamp', 'Status', 'Prioridade',
          'Nome_Escola', 'Codigo_Escola', 'Endereco_Escola', 'Contato_Escola',
          'Nome_Solicitante', 'Cargo_Solicitante', 'Email_Solicitante', 'Telefone_Solicitante',
          'Nome_Atividade', 'Tipo_Atividade', 'Descricao_Atividade', 'Objetivo_Atividade',
          'Data_Atividade', 'Horario_Inicio', 'Horario_Fim', 'Endereco_Destino', 'Link_Itinerario', 'Contato_Destino',
          'Distancia_Estimada', 'Qtd_Estudantes', 'Qtd_Professores', 'Total_Participantes',
          'Tipo_Transporte', 'Veiculos_Necessarios', 'Requisitos_Especiais', 'Necessidades_Acessibilidade',
          'Aprovacao_Diretor', 'Data_Aprovacao_Diretor', 'Comentarios_Diretor', 'Aprovador_Diretor',
          'Aprovacao_CRE', 'Data_Aprovacao_CRE', 'Comentarios_CRE', 'Aprovador_CRE',
          'Aprovacao_Transporte', 'Data_Aprovacao_Transporte', 'Comentarios_Transporte', 'Aprovador_Transporte',
          'Formularios_Autorizacao', 'Documentos_Seguro', 'Comentarios', 'Motivo_Rejeicao',
          'Criado_Por', 'Modificado_Por', 'Data_Modificacao'
        ];
        
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
        sheet.setFrozenRows(1);
      }
      
      return { success: true };
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro ao criar estrutura', { error: error.message });
      throw error;
    }
  }

  /**
   * Submete nova solicitação
   */
  function submitRequest(requestData) {
    try {
      _logger.logEvent('info', '[ExtracurricularService] Submetendo nova solicitação');
      
      var validation = validateRequest(requestData);
      if (!validation.isValid) {
        return { success: false, errors: validation.errors };
      }
      
      var request = createRequestStructure();
      Object.assign(request, requestData);
      
      request.id = generateRequestId();
      request.requestNumber = generateRequestNumber();
      request.status = CONFIG.STATUS.SUBMITTED;
      request.timestamp = new Date();
      request.priority = calculatePriority(request.activityDate);
      
      var saveResult = saveRequest(request);
      if (!saveResult.success) {
        return saveResult;
      }
      
      sendSubmissionNotifications(request);

      // Disparar verificação imediata de prazos extracurriculares no NotificationService
      try {
        if (typeof NotificationService !== 'undefined' && NotificationService.checkLateExtracurricularRequests) {
          NotificationService.checkLateExtracurricularRequests();
        }
      } catch (e) {
        _logger.logEvent('warn', '[ExtracurricularService] Falha ao disparar verificação de prazos extracurriculares', { error: e.message });
      }
      
      return {
        success: true,
        requestId: request.id,
        requestNumber: request.requestNumber,
        message: 'Solicitação submetida com sucesso'
      };
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro ao submeter', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  /**
   * Valida dados da solicitação
   */
  function validateRequest(requestData) {
    var errors = [];
    
    if (!requestData.schoolName) errors.push('Nome da escola é obrigatório');
    if (!requestData.requesterName) errors.push('Nome do solicitante é obrigatório');
    if (!requestData.requesterEmail) errors.push('Email do solicitante é obrigatório');
    if (!requestData.activityName) errors.push('Nome da atividade é obrigatório');
    if (!requestData.activityDate) errors.push('Data da atividade é obrigatória');
    if (!requestData.destinationAddress) errors.push('Endereço de destino é obrigatório');
    
    if (requestData.activityDate) {
      var activityDate = new Date(requestData.activityDate);
      var today = new Date();
      var daysAdvance = Math.ceil((activityDate - today) / (1000 * 60 * 60 * 24));
      
      if (daysAdvance < CONFIG.MIN_ADVANCE_DAYS) {
        errors.push(`Atividade deve ser solicitada com pelo menos ${CONFIG.MIN_ADVANCE_DAYS} dias de antecedência`);
      }
    }
    
    if (requestData.studentsCount && requestData.studentsCount < CONFIG.MIN_STUDENTS) {
      errors.push(`Número mínimo de estudantes é ${CONFIG.MIN_STUDENTS}`);
    }
    
    if (requestData.requesterEmail && !isValidEmail(requestData.requesterEmail)) {
      errors.push('Email do solicitante inválido');
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Cria estrutura de solicitação
   */
  function createRequestStructure() {
    return {
      id: null,
      requestNumber: null,
      timestamp: new Date(),
      schoolName: '',
      schoolCode: '',
      requesterName: '',
      requesterEmail: '',
      activityName: '',
      activityType: CONFIG.ACTIVITY_TYPES.EDUCATIONAL,
      activityDate: null,
      destinationAddress: '',
      itineraryLink: '',
      studentsCount: 0,
      status: CONFIG.STATUS.DRAFT,
      priority: CONFIG.PRIORITY.MEDIUM,
      approvals: {
        schoolDirector: { approved: false, date: null, comments: '', approver: '' },
        creCoordinator: { approved: false, date: null, comments: '', approver: '' },
        transportManager: { approved: false, date: null, comments: '', approver: '' }
      },
      createdBy: '',
      lastModified: new Date()
    };
  }

  /**
   * Processa aprovação
   */
  function approveRequest(requestId, approvalLevel, approverData) {
    try {
      var request = getRequestById(requestId);
      if (!request.success) return request;
      
      var requestData = request.data;
      
      requestData.approvals[approvalLevel] = {
        approved: true,
        date: new Date(),
        comments: approverData.comments || '',
        approver: approverData.approverName || ''
      };
      
      updateRequestStatus(requestData);
      requestData.lastModified = new Date();
      
      var updateResult = updateRequest(requestData);
      if (!updateResult.success) return updateResult;
      
      sendApprovalNotifications(requestData, approvalLevel);
      
      return {
        success: true,
        message: 'Aprovação registrada com sucesso',
        newStatus: requestData.status
      };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Rejeita solicitação
   */
  function rejectRequest(requestId, rejectionData) {
    try {
      var request = getRequestById(requestId);
      if (!request.success) return request;
      
      var requestData = request.data;
      requestData.status = CONFIG.STATUS.REJECTED;
      requestData.rejectionReason = rejectionData.reason || '';
      requestData.lastModified = new Date();
      
      var updateResult = updateRequest(requestData);
      if (!updateResult.success) return updateResult;
      
      sendRejectionNotifications(requestData, rejectionData);
      
      return { success: true, message: 'Solicitação rejeitada' };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Funções auxiliares
   */
  function calculatePriority(activityDate) {
    var today = new Date();
    var daysAdvance = Math.ceil((new Date(activityDate) - today) / (1000 * 60 * 60 * 24));
    
    if (daysAdvance <= 15) return CONFIG.PRIORITY.URGENT;
    if (daysAdvance <= 30) return CONFIG.PRIORITY.HIGH;
    if (daysAdvance <= 60) return CONFIG.PRIORITY.MEDIUM;
    return CONFIG.PRIORITY.LOW;
  }

  function generateRequestId() {
    return 'EXT_' + new Date().getTime() + '_' + Math.random().toString(36).substr(2, 9);
  }

  function generateRequestNumber() {
    var year = new Date().getFullYear();
    var month = String(new Date().getMonth() + 1).padStart(2, '0');
    
    try {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('atividades_extracurriculares');
      var lastRow = sheet.getLastRow();
      var sequence = lastRow > 1 ? lastRow : 1;
      
      return `${year}${month}${String(sequence).padStart(4, '0')}`;
    } catch (error) {
      return `${year}${month}0001`;
    }
  }

  function isValidEmail(email) {
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function updateRequestStatus(request) {
    var approvals = request.approvals;
    
    if (approvals.schoolDirector.approved && approvals.creCoordinator.approved && approvals.transportManager.approved) {
      request.status = CONFIG.STATUS.APPROVED_TRANSPORT;
    } else if (approvals.schoolDirector.approved && approvals.creCoordinator.approved) {
      request.status = CONFIG.STATUS.APPROVED_CRE;
    } else if (approvals.schoolDirector.approved) {
      request.status = CONFIG.STATUS.APPROVED_SCHOOL;
    } else {
      request.status = CONFIG.STATUS.UNDER_REVIEW;
    }
  }

  /**
   * Busca solicitação por ID
   */
  function getRequestById(requestId) {
    try {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('atividades_extracurriculares');
      var data = sheet.getDataRange().getValues();
      
      for (var i = 1; i < data.length; i++) {
        if (data[i][0] === requestId) {
          var requestData = parseRowToRequest(data[i]);
          return { success: true, data: requestData };
        }
      }
      
      return { success: false, error: 'Solicitação não encontrada' };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Converte linha da planilha em objeto
   */
  function parseRowToRequest(row) {
    return {
      id: row[0],
      requestNumber: row[1],
      timestamp: row[2],
      status: row[3],
      priority: row[4],
      schoolName: row[5],
      schoolCode: row[6],
      requesterName: row[9],
      requesterEmail: row[11],
      activityName: row[13],
      activityType: row[14],
      activityDate: row[17],
      destinationAddress: row[20],
      itineraryLink: row[21],
      studentsCount: row[24],
      approvals: {
        schoolDirector: { approved: row[30], date: row[31], comments: row[32], approver: row[33] },
        creCoordinator: { approved: row[34], date: row[35], comments: row[36], approver: row[37] },
        transportManager: { approved: row[38], date: row[39], comments: row[40], approver: row[41] }
      },
      rejectionReason: row[45],
      createdBy: row[46],
      lastModified: row[48]
    };
  }

  /**
   * Salva solicitação
   */
  function saveRequest(request) {
    try {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('atividades_extracurriculares');
      
      var rowData = [
        request.id, request.requestNumber, request.timestamp, request.status, request.priority,
        request.schoolName, request.schoolCode || '', request.schoolAddress || '', request.schoolContact || '',
        request.requesterName, request.requesterRole || '', request.requesterEmail, request.requesterPhone || '',
        request.activityName, request.activityType, request.activityDescription || '', request.activityObjective || '',
        request.activityDate, request.activityStartTime || '', request.activityEndTime || '', 
        request.destinationAddress, request.itineraryLink || '', request.destinationContact || '', request.estimatedDistance || 0,
        request.studentsCount, request.accompanyingTeachers || 0, request.totalParticipants || request.studentsCount,
        request.transportType || 'ONIBUS', request.vehiclesNeeded || 1, request.specialRequirements || '', 
        request.accessibilityNeeds || false,
        false, null, '', '', false, null, '', '', false, null, '', '',
        request.authorizationForms || false, request.insuranceDocuments || false,
        request.comments || '', request.rejectionReason || '',
        request.createdBy, request.lastModifiedBy || request.createdBy, request.lastModified
      ];
      
      sheet.appendRow(rowData);
      return { success: true };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Atualiza solicitação existente
   */
  function updateRequest(requestData) {
    try {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('atividades_extracurriculares');
      var data = sheet.getDataRange().getValues();
      
      for (var i = 1; i < data.length; i++) {
        if (data[i][0] === requestData.id) {
          var rowData = [
            requestData.id, requestData.requestNumber, requestData.timestamp, requestData.status, requestData.priority,
            requestData.schoolName, requestData.schoolCode || '', requestData.schoolAddress || '', requestData.schoolContact || '',
            requestData.requesterName, requestData.requesterRole || '', requestData.requesterEmail, requestData.requesterPhone || '',
            requestData.activityName, requestData.activityType, requestData.activityDescription || '', requestData.activityObjective || '',
            requestData.activityDate, requestData.activityStartTime || '', requestData.activityEndTime || '',
            requestData.destinationAddress, requestData.itineraryLink || '', requestData.destinationContact || '', requestData.estimatedDistance || 0,
            requestData.studentsCount, requestData.accompanyingTeachers || 0, requestData.totalParticipants || requestData.studentsCount,
            requestData.transportType || 'ONIBUS', requestData.vehiclesNeeded || 1, requestData.specialRequirements || '',
            requestData.accessibilityNeeds || false,
            requestData.approvals.schoolDirector.approved, requestData.approvals.schoolDirector.date,
            requestData.approvals.schoolDirector.comments, requestData.approvals.schoolDirector.approver,
            requestData.approvals.creCoordinator.approved, requestData.approvals.creCoordinator.date,
            requestData.approvals.creCoordinator.comments, requestData.approvals.creCoordinator.approver,
            requestData.approvals.transportManager.approved, requestData.approvals.transportManager.date,
            requestData.approvals.transportManager.comments, requestData.approvals.transportManager.approver,
            requestData.authorizationForms || false, requestData.insuranceDocuments || false,
            requestData.comments || '', requestData.rejectionReason || '',
            requestData.createdBy, requestData.lastModifiedBy || requestData.createdBy, requestData.lastModified
          ];
          
          sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
          return { success: true };
        }
      }
      
      return { success: false, error: 'Solicitação não encontrada' };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Lista solicitações com filtros
   */
  function listRequests(filters) {
    try {
      var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('atividades_extracurriculares');
      var data = sheet.getDataRange().getValues();
      var requests = [];
      
      for (var i = 1; i < data.length; i++) {
        var request = parseRowToRequest(data[i]);
        
        if (filters) {
          if (filters.status && request.status !== filters.status) continue;
          if (filters.schoolName && request.schoolName.toLowerCase().indexOf(filters.schoolName.toLowerCase()) === -1) continue;
          if (filters.priority && request.priority !== filters.priority) continue;
        }
        
        requests.push(request);
      }
      
      return { success: true, data: requests, count: requests.length };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Envia notificações de submissão
   */
  function sendSubmissionNotifications(request) {
    try {
      if (!_notificationService) return;
      
      _notificationService.createNotification({
        type: 'INFORMAÇÃO',
        priority: request.priority === CONFIG.PRIORITY.URGENT ? 'ALTA' : 'MÉDIA',
        title: 'Nova Solicitação de Atividade Extracurricular',
        message: `Nova solicitação "${request.activityName}" da ${request.schoolName} para ${new Date(request.activityDate).toLocaleDateString('pt-BR')}`,
        category: 'EXTRACURRICULAR_SUBMISSION',
        metadata: {
          requestId: request.id,
          requestNumber: request.requestNumber,
          schoolName: request.schoolName,
          activityName: request.activityName
        }
      });
      
      // Email de confirmação
      if (typeof MailApp !== 'undefined' && request.requesterEmail) {
        var emailBody = `
          <div style="font-family: Arial, sans-serif; max-width: 600px;">
            <div style="background-color: #28a745; color: white; padding: 15px; border-radius: 5px 5px 0 0;">
              <h2 style="margin: 0;">✅ Solicitação Recebida - SIG-TE</h2>
            </div>
            <div style="background-color: #f8f9fa; padding: 20px; border: 1px solid #dee2e6; border-radius: 0 0 5px 5px;">
              <p>Prezado(a) ${request.requesterName},</p>
              <p>Sua solicitação foi recebida com sucesso!</p>
              <p><strong>Número:</strong> ${request.requestNumber}</p>
              <p><strong>Atividade:</strong> ${request.activityName}</p>
              <p><strong>Data:</strong> ${new Date(request.activityDate).toLocaleDateString('pt-BR')}</p>
              <p><strong>Status:</strong> ${request.status}</p>
              <hr>
              <small>Sistema SIG-TE - ${new Date().toLocaleString('pt-BR')}</small>
            </div>
          </div>
        `;
        
        MailApp.sendEmail({
          to: request.requesterEmail,
          subject: `[SIG-TE] Solicitação ${request.requestNumber} - ${request.activityName}`,
          htmlBody: emailBody
        });
      }
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro ao enviar notificações', { error: error.message });
    }
  }

  /**
   * Envia notificações de aprovação
   */
  function sendApprovalNotifications(request, approvalLevel) {
    try {
      if (!_notificationService) return;
      
      var levelName = approvalLevel === 'schoolDirector' ? 'Diretor' : 
                     approvalLevel === 'creCoordinator' ? 'CRE' : 'Transporte';
      
      _notificationService.createNotification({
        type: 'INFORMAÇÃO',
        priority: 'MÉDIA',
        title: `Aprovação ${levelName} - ${request.activityName}`,
        message: `Solicitação ${request.requestNumber} aprovada pelo ${levelName}. Status atual: ${request.status}`,
        category: 'EXTRACURRICULAR_APPROVAL',
        metadata: {
          requestId: request.id,
          approvalLevel: approvalLevel,
          newStatus: request.status
        }
      });
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro ao enviar notificação de aprovação', { error: error.message });
    }
  }

  /**
   * Envia notificações de rejeição
   */
  function sendRejectionNotifications(request, rejectionData) {
    try {
      if (!_notificationService) return;
      
      _notificationService.createNotification({
        type: 'ALERTA',
        priority: 'ALTA',
        title: `Solicitação Rejeitada - ${request.activityName}`,
        message: `Solicitação ${request.requestNumber} foi rejeitada. Motivo: ${rejectionData.reason}`,
        category: 'EXTRACURRICULAR_REJECTION',
        metadata: {
          requestId: request.id,
          rejectionReason: rejectionData.reason
        }
      });
      
    } catch (error) {
      _logger.logEvent('error', '[ExtracurricularService] Erro ao enviar notificação de rejeição', { error: error.message });
    }
  }

  /**
   * Monitora solicitações pendentes
   */
  function monitorPendingRequests() {
    try {
      var pendingRequests = listRequests({ status: CONFIG.STATUS.UNDER_REVIEW });
      if (!pendingRequests.success) return pendingRequests;
      
      var alertsGenerated = 0;
      var now = new Date();
      
      pendingRequests.data.forEach(function(request) {
        var daysPending = Math.ceil((now - new Date(request.timestamp)) / (1000 * 60 * 60 * 24));
        
        if (daysPending > 3) { // Alerta após 3 dias pendente
          if (_notificationService) {
            _notificationService.createNotification({
              type: 'ALERTA',
              priority: 'MÉDIA',
              title: 'Solicitação Pendente há ' + daysPending + ' dias',
              message: `Solicitação ${request.requestNumber} (${request.activityName}) está pendente há ${daysPending} dias`,
              category: 'EXTRACURRICULAR_PENDING',
              metadata: {
                requestId: request.id,
                daysPending: daysPending
              }
            });
          }
          alertsGenerated++;
        }
      });
      
      return { success: true, checked: pendingRequests.count, alerts: alertsGenerated };
      
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Determina o próximo aprovador para uma solicitação
   * @param {Object} request - Dados da solicitação
   * @returns {string|null} Email do próximo aprovador ou null se não há mais aprovadores
   */
  function getNextApprover(request) {
    if (!request || !request.approvalHistory) return null;
    
    var approvalHistory = request.approvalHistory;
    var schoolDirectorApproved = approvalHistory.some(function(approval) {
      return approval.level === 'school_director' && approval.status === 'approved';
    });
    
    var creCoordinatorApproved = approvalHistory.some(function(approval) {
      return approval.level === 'cre_coordinator' && approval.status === 'approved';
    });
    
    // Se diretor da escola ainda não aprovou
    if (!schoolDirectorApproved) {
      return request.schoolDirectorEmail || null;
    }
    
    // Se coordenador CRE ainda não aprovou
    if (!creCoordinatorApproved) {
      return request.creCoordinatorEmail || null;
    }
    
    // Se ambos aprovaram, próximo é o gerente de transporte
    return request.transportManagerEmail || null;
  }

  // API pública
  return {
    initialize: initialize,
    submitRequest: submitRequest,
    approveRequest: approveRequest,
    rejectRequest: rejectRequest,
    getRequestById: getRequestById,
    listRequests: listRequests,
    monitorPendingRequests: monitorPendingRequests,
    getNextApprover: getNextApprover,
    CONFIG: CONFIG
  };

})();
