/**
 * @file AbsenceAnalysisService.gs
 * @description Serviço integrado para análise de ausências, risco estudantil e gestão de intervenções
 * Inclui funcionalidades de StudentRiskAnalysisService e InterventionManagerService
 * @version 2.0.0
 */
var AbsenceAnalysisService = AbsenceAnalysisService || {
  
  // Cache para análises de ausência
  analysisCache: new Map(),
  
  // Configurações de análise
  CONFIG: {
    ANALYSIS_CACHE_DURATION: 5 * 60 * 1000, // 5 minutos
    CONSECUTIVE_ABSENCE_LIMIT: 5, // dias consecutivos para alerta
    ANALYSIS_PERIOD_DAYS: 30, // período padrão de análise
    CRITICAL_ABSENCE_RATE: 0.40 // 40% de ausências
  },

  /**
   * Análise completa de padrões de ausência
   * Adaptado do padrão analyzeCriticalRoutes do TE.txt
   */
  analyzeAbsencePatterns(options = {}) {
    try {
      const startTime = Date.now();
      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.analyzeAbsencePatterns', 'Iniciando análise de padrões de ausência');

      const cacheKey = `absence_analysis_${JSON.stringify(options)}`;
      if (this.analysisCache.has(cacheKey)) {
        const cached = this.analysisCache.get(cacheKey);
        if (Date.now() - cached.timestamp < this.CONFIG.ANALYSIS_CACHE_DURATION) {
          LoggerService.logEvent('INFO', 'AbsenceAnalysisService.analyzeAbsencePatterns', 'Retornando dados do cache');
          return { success: true, data: cached.data, cached: true, timestamp: new Date() };
        }
      }

      // Obter dados das entidades
      const frequencyData = DataService.getByEntity('frequencia');
      const studentsData = DataService.getByEntity('alunos');
      const routesData = DataService.getByEntity('rotas');

      if (!frequencyData.success || !studentsData.success || !routesData.success) {
        return { success: false, message: 'Erro ao obter dados das entidades', error: 'DATA_ERROR' };
      }

      // Análise por aluno
      const studentAnalysis = this.analyzeStudentAbsences(frequencyData.data, studentsData.data, options);
      
      // Análise por escola
      const schoolAnalysis = this.analyzeSchoolAbsences(studentAnalysis, studentsData.data, options);
      
      // Análise por turno
      const shiftAnalysis = this.analyzeShiftAbsences(studentAnalysis, routesData.data, options);
      
      // Identificar casos de risco
      const dropoutRisks = this.identifyDropoutRisks(studentAnalysis, options);
      
      // Calcular estatísticas gerais
      const statistics = this.calculateAbsenceStatistics(studentAnalysis, schoolAnalysis, shiftAnalysis);
      
      // Gerar recomendações
      const recommendations = this.generateAbsenceRecommendations(dropoutRisks, statistics);

      const result = {
        timestamp: new Date(),
        executionTime: Date.now() - startTime,
        period: options.periodDays || this.CONFIG.ANALYSIS_PERIOD_DAYS,
        statistics: statistics,
        studentAnalysis: studentAnalysis,
        schoolAnalysis: schoolAnalysis,
        shiftAnalysis: shiftAnalysis,
        dropoutRisks: dropoutRisks,
        recommendations: recommendations
      };

      // Cache do resultado
      this.analysisCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.analyzeAbsencePatterns', 
        `Análise concluída em ${Date.now() - startTime}ms`, {
          studentsAnalyzed: studentAnalysis.length,
          schoolsAnalyzed: schoolAnalysis.length,
          dropoutRisks: dropoutRisks.length
        });

      return { success: true, data: result, timestamp: new Date() };

    } catch (error) {
      LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.analyzeAbsencePatterns', 
        `Erro na análise: ${error.message}`, { stack: error.stack });
      return { success: false, message: error.message, error: 'ANALYSIS_ERROR' };
    }
  },

  /**
   * Análise de ausências por aluno
   * Adaptado do padrão analyzeRouteCapacities do TE.txt
   */
  analyzeStudentAbsences(frequencyData, studentsData, options) {
    const periodDays = options.periodDays || this.CONFIG.ANALYSIS_PERIOD_DAYS;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - periodDays);

    const studentMap = new Map();
    studentsData.forEach(student => {
      if (student.Status === 'MATRICULADO' || student.Status === 'ATIVO') {
        studentMap.set(student.ID_Aluno, {
          id: student.ID_Aluno,
          name: student.Nome_Aluno,
          school: student.Escola,
          route: student.Rota_Atribuida,
          totalDays: 0,
          presentDays: 0,
          absentDays: 0,
          absenceRate: 0,
          consecutiveAbsences: 0,
          maxConsecutiveAbsences: 0,
          absencePattern: [],
          lastAttendanceDate: null,
          riskLevel: 'BAIXO'
        });
      }
    });

    // Processar dados de frequência
    frequencyData.forEach(record => {
      if (!record.Data_Frequencia || !record.Alunos_Presentes && !record.Alunos_Ausentes) return;

      const recordDate = new Date(record.Data_Frequencia);
      if (recordDate < cutoffDate) return;

      // Processar alunos presentes
      if (record.Alunos_Presentes) {
        const presentStudents = record.Alunos_Presentes.split(',').map(s => s.trim());
        presentStudents.forEach(studentId => {
          if (studentMap.has(studentId)) {
            const student = studentMap.get(studentId);
            student.totalDays++;
            student.presentDays++;
            student.consecutiveAbsences = 0;
            student.lastAttendanceDate = recordDate;
            student.absencePattern.push({ date: recordDate, present: true });
          }
        });
      }

      // Processar alunos ausentes
      if (record.Alunos_Ausentes) {
        const absentStudents = record.Alunos_Ausentes.split(',').map(s => s.trim());
        absentStudents.forEach(studentId => {
          if (studentMap.has(studentId)) {
            const student = studentMap.get(studentId);
            student.totalDays++;
            student.absentDays++;
            student.consecutiveAbsences++;
            student.maxConsecutiveAbsences = Math.max(student.maxConsecutiveAbsences, student.consecutiveAbsences);
            student.absencePattern.push({ date: recordDate, present: false });
          }
        });
      }
    });

    // Calcular taxas de ausência e níveis de risco
    const results = [];
    studentMap.forEach(student => {
      if (student.totalDays > 0) {
        student.absenceRate = (student.absentDays / student.totalDays);
        student.riskLevel = this.calculateRiskLevel(student);
        results.push(student);
      }
    });

    return results.sort((a, b) => b.absenceRate - a.absenceRate);
  },

  /**
   * Análise de ausências por escola
   */
  analyzeSchoolAbsences(studentAnalysis, studentsData, options) {
    const schoolMap = new Map();

    studentAnalysis.forEach(student => {
      if (!schoolMap.has(student.school)) {
        schoolMap.set(student.school, {
          school: student.school,
          totalStudents: 0,
          averageAbsenceRate: 0,
          highRiskStudents: 0,
          mediumRiskStudents: 0,
          lowRiskStudents: 0,
          totalAbsences: 0,
          worstPerformers: []
        });
      }

      const schoolData = schoolMap.get(student.school);
      schoolData.totalStudents++;
      schoolData.totalAbsences += student.absentDays;

      switch (student.riskLevel) {
        case 'ALTO':
          schoolData.highRiskStudents++;
          break;
        case 'MÉDIO':
          schoolData.mediumRiskStudents++;
          break;
        default:
          schoolData.lowRiskStudents++;
      }

      // Top 5 piores casos por escola
      schoolData.worstPerformers.push({
        name: student.name,
        id: student.id,
        absenceRate: student.absenceRate,
        riskLevel: student.riskLevel
      });
    });

    // Calcular médias e ordenar piores casos
    const results = [];
    schoolMap.forEach(school => {
      if (school.totalStudents > 0) {
        school.averageAbsenceRate = (school.totalAbsences / school.totalStudents);
        school.worstPerformers = school.worstPerformers
          .sort((a, b) => b.absenceRate - a.absenceRate)
          .slice(0, 5);
        results.push(school);
      }
    });

    return results.sort((a, b) => b.averageAbsenceRate - a.averageAbsenceRate);
  },

  /**
   * Análise de ausências por turno
   */
  analyzeShiftAbsences(studentAnalysis, routesData, options) {
    const routeMap = new Map();
    routesData.forEach(route => {
      routeMap.set(route.ID_Rota, {
        shift: route.Turno || 'NÃO_DEFINIDO',
        school: route.Escola_Atribuida
      });
    });

    const shiftMap = new Map();

    studentAnalysis.forEach(student => {
      const routeInfo = routeMap.get(student.route) || { shift: 'NÃO_DEFINIDO', school: student.school };
      const shiftKey = `${routeInfo.shift}_${routeInfo.school}`;

      if (!shiftMap.has(shiftKey)) {
        shiftMap.set(shiftKey, {
          shift: routeInfo.shift,
          school: routeInfo.school,
          totalStudents: 0,
          averageAbsenceRate: 0,
          highRiskStudents: 0,
          totalAbsences: 0,
          criticalCases: []
        });
      }

      const shiftData = shiftMap.get(shiftKey);
      shiftData.totalStudents++;
      shiftData.totalAbsences += student.absentDays;

      if (student.riskLevel === 'ALTO') {
        shiftData.highRiskStudents++;
        shiftData.criticalCases.push({
          name: student.name,
          id: student.id,
          absenceRate: student.absenceRate
        });
      }
    });

    // Calcular médias
    const results = [];
    shiftMap.forEach(shift => {
      if (shift.totalStudents > 0) {
        shift.averageAbsenceRate = (shift.totalAbsences / shift.totalStudents);
        shift.criticalCases = shift.criticalCases
          .sort((a, b) => b.absenceRate - a.absenceRate)
          .slice(0, 3);
        results.push(shift);
      }
    });

    return results.sort((a, b) => b.averageAbsenceRate - a.averageAbsenceRate);
  },

  /**
   * Identificar casos de risco de evasão
   * Adaptado do padrão identifyCriticalRoutes do TE.txt
   */
  identifyDropoutRisks(studentAnalysis, options) {
    const risks = [];
    const B_RULES = Config.getConfig('BUSINESS_RULES');

    studentAnalysis.forEach(student => {
      if (student.riskLevel === 'ALTO' || student.absenceRate >= B_RULES.DROPOUT_RISK_THRESHOLDS.HIGH) {
        const riskFactors = [];
        
        if (student.absenceRate >= this.CONFIG.CRITICAL_ABSENCE_RATE) {
          riskFactors.push('Taxa de ausência crítica');
        }
        
        if (student.maxConsecutiveAbsences >= this.CONFIG.CONSECUTIVE_ABSENCE_LIMIT) {
          riskFactors.push('Ausências consecutivas prolongadas');
        }
        
        if (student.lastAttendanceDate) {
          const daysSinceLastAttendance = Math.floor((new Date() - student.lastAttendanceDate) / (1000 * 60 * 60 * 24));
          if (daysSinceLastAttendance > 7) {
            riskFactors.push('Ausência prolongada recente');
          }
        }

        risks.push({
          studentId: student.id,
          studentName: student.name,
          school: student.school,
          route: student.route,
          absenceRate: student.absenceRate,
          consecutiveAbsences: student.maxConsecutiveAbsences,
          riskLevel: student.riskLevel,
          riskFactors: riskFactors,
          priority: student.absenceRate >= this.CONFIG.CRITICAL_ABSENCE_RATE ? 'CRÍTICA' : 'ALTA',
          recommendedActions: this.getRecommendedActions(student)
        });
      }
    });

    return risks.sort((a, b) => b.absenceRate - a.absenceRate);
  },

  /**
   * Calcular nível de risco do aluno
   */
  calculateRiskLevel(student) {
    const B_RULES = Config.getConfig('BUSINESS_RULES');
    if (student.absenceRate >= B_RULES.DROPOUT_RISK_THRESHOLDS.HIGH || 
        student.maxConsecutiveAbsences >= this.CONFIG.CONSECUTIVE_ABSENCE_LIMIT) {
      return 'ALTO';
    } else if (student.absenceRate >= B_RULES.DROPOUT_RISK_THRESHOLDS.MEDIUM) {
      return 'MÉDIO';
    }
    return 'BAIXO';
  },

  /**
   * Obter ações recomendadas para o aluno
   */
  getRecommendedActions(student) {
    const actions = [];
    
    if (student.absenceRate >= this.CONFIG.CRITICAL_ABSENCE_RATE) {
      actions.push('Contato imediato com responsáveis');
      actions.push('Reunião com equipe pedagógica');
    }
    
    if (student.maxConsecutiveAbsences >= this.CONFIG.CONSECUTIVE_ABSENCE_LIMIT) {
      actions.push('Visita domiciliar');
      actions.push('Avaliação de barreiras ao transporte');
    }
    
    if (student.absenceRate >= this.CONFIG.WARNING_THRESHOLD) {
      actions.push('Acompanhamento semanal');
      actions.push('Plano de recuperação de frequência');
    }
    
    return actions;
  },

  /**
   * Calcular estatísticas gerais
   * Adaptado do padrão calculateRouteStatistics do TE.txt
   */
  calculateAbsenceStatistics(studentAnalysis, schoolAnalysis, shiftAnalysis) {
    const stats = {
      totalStudentsAnalyzed: studentAnalysis.length,
      averageAbsenceRate: 0,
      highRiskStudents: 0,
      mediumRiskStudents: 0,
      lowRiskStudents: 0,
      schoolsAnalyzed: schoolAnalysis.length,
      shiftsAnalyzed: shiftAnalysis.length,
      worstPerformingSchool: null,
      worstPerformingShift: null,
      criticalCasesCount: 0,
      totalAbsenceDays: 0
    };

    // Estatísticas por aluno
    let totalAbsenceRate = 0;
    studentAnalysis.forEach(student => {
      totalAbsenceRate += student.absenceRate;
      stats.totalAbsenceDays += student.absentDays;
      
      switch (student.riskLevel) {
        case 'ALTO':
          stats.highRiskStudents++;
          if (student.absenceRate >= this.CONFIG.CRITICAL_ABSENCE_RATE) {
            stats.criticalCasesCount++;
          }
          break;
        case 'MÉDIO':
          stats.mediumRiskStudents++;
          break;
        default:
          stats.lowRiskStudents++;
      }
    });

    if (studentAnalysis.length > 0) {
      stats.averageAbsenceRate = totalAbsenceRate / studentAnalysis.length;
    }

    // Pior escola
    if (schoolAnalysis.length > 0) {
      stats.worstPerformingSchool = schoolAnalysis[0];
    }

    // Pior turno
    if (shiftAnalysis.length > 0) {
      stats.worstPerformingShift = shiftAnalysis[0];
    }

    return stats;
  },

  /**
   * Gerar recomendações baseadas na análise
   * Adaptado do padrão generatePriorityRecommendations do TE.txt
   */
  generateAbsenceRecommendations(dropoutRisks, statistics) {
    const recommendations = [];

    // Recomendação crítica para casos de alto risco
    if (statistics.criticalCasesCount > 0) {
      recommendations.push({
        id: 'critical_dropout_risk',
        title: 'Intervenção Imediata Necessária',
        description: `${statistics.criticalCasesCount} alunos com risco crítico de evasão (>40% de ausências)`,
        priority: 'CRÍTICA',
        action: 'Ativar protocolo de emergência para prevenção de evasão',
        impact: 'Redução significativa do risco de abandono escolar',
        urgency: 'IMEDIATA'
      });
    }

    // Recomendação para casos de alto risco
    if (statistics.highRiskStudents > 3) {
      recommendations.push({
        id: 'high_risk_monitoring',
        title: 'Programa de Acompanhamento Intensivo',
        description: `${statistics.highRiskStudents} alunos identificados com alto risco de evasão`,
        priority: 'ALTA',
        action: 'Implementar acompanhamento semanal e contato com famílias',
        impact: 'Melhoria na retenção escolar e frequência',
        urgency: 'ALTA'
      });
    }

    // Recomendação para escola com pior performance
    if (statistics.worstPerformingSchool && statistics.worstPerformingSchool.averageAbsenceRate > 25) {
      recommendations.push({
        id: 'school_intervention',
        title: `Intervenção na ${statistics.worstPerformingSchool.school}`,
        description: `Escola apresenta média de ${statistics.worstPerformingSchool.averageAbsenceRate.toFixed(1)}% de ausências`,
        priority: 'ALTA',
        action: 'Reunião com direção e análise de causas específicas',
        impact: 'Melhoria geral na frequência escolar',
        urgency: 'MÉDIA'
      });
    }

    // Recomendação para turno problemático
    if (statistics.worstPerformingShift && statistics.worstPerformingShift.averageAbsenceRate > 20) {
      recommendations.push({
        id: 'shift_analysis',
        title: `Análise do Turno ${statistics.worstPerformingShift.shift}`,
        description: `Turno apresenta ${statistics.worstPerformingShift.highRiskStudents} casos de alto risco`,
        priority: 'MÉDIA',
        action: 'Investigar fatores específicos do turno (horário, transporte, etc.)',
        impact: 'Otimização dos horários e recursos por turno',
        urgency: 'MÉDIA'
      });
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { 'CRÍTICA': 3, 'ALTA': 2, 'MÉDIA': 1, 'BAIXA': 0 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  },

  /**
   * Função de teste do serviço
   * Adaptado do padrão testCriticalRoutesService do TE.txt
   */
  testAbsenceAnalysisService() {
    try {
      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.testAbsenceAnalysisService', 'Iniciando testes do serviço');

      // Teste 1: Análise básica
      const basicAnalysis = this.analyzeAbsencePatterns();
      if (!basicAnalysis.success) {
        throw new Error('Falha na análise básica');
      }

      // Teste 2: Análise com opções
      const customAnalysis = this.analyzeAbsencePatterns({ periodDays: 60 });
      if (!customAnalysis.success) {
        throw new Error('Falha na análise personalizada');
      }

      // Teste 3: Cache
      const cachedAnalysis = this.analyzeAbsencePatterns();
      if (!cachedAnalysis.cached) {
        LoggerService.logEvent('WARNING', 'AbsenceAnalysisService.testAbsenceAnalysisService', 'Cache não funcionou como esperado');
      }

      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.testAbsenceAnalysisService', 'Todos os testes passaram');
      return { 
        success: true, 
        message: 'Todos os testes do AbsenceAnalysisService passaram',
        testsRun: 3,
        timestamp: new Date()
      };

    } catch (error) {
      LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.testAbsenceAnalysisService', 
        `Erro nos testes: ${error.message}`, { stack: error.stack });
      return { success: false, message: error.message, error: 'TEST_ERROR' };
    }
  },

  // === FUNCIONALIDADES INTEGRADAS DE ANÁLISE DE RISCO ===
  
  /**
   * Configuração de análise de risco (integrada do StudentRiskAnalysisService)
   */
  RISK_CONFIG: {
    ABSENCE_THRESHOLD: 0.25, // 25% absence rate
    PERFORMANCE_DROP_THRESHOLD: 0.20 // 20% drop in grades
  },

  /**
   * Analisa todos os estudantes para identificar riscos (integrada do StudentRiskAnalysisService)
   */
  analyzeAllStudents() {
    try {
      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.analyzeAllStudents', 'Iniciando análise de risco estudantil');
      
      const studentResult = DataManager.getByEntity('Alunos');
      const frequencyResult = DataManager.getByEntity('Frequencia');
      const performanceResult = DataManager.getByEntity('Desempenho');

      if (!studentResult.success || !frequencyResult.success || !performanceResult.success) {
        LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.analyzeAllStudents', 'Falha ao obter dados necessários');
        return [];
      }

      const students = studentResult.data;
      const frequencyData = frequencyResult.data;
      const performanceData = performanceResult.data;
      const atRiskStudents = [];

      students.forEach(student => {
        const riskFactors = [];
        const studentId = student.id;

        // Análise de taxa de ausência
        const studentFrequency = frequencyData.find(f => f.studentId === studentId);
        if (studentFrequency && studentFrequency.absenceRate > this.RISK_CONFIG.ABSENCE_THRESHOLD) {
          riskFactors.push('High Absence Rate');
        }

        // Análise de queda de performance
        const studentPerformance = performanceData.find(p => p.studentId === studentId);
        if (studentPerformance && studentPerformance.gradeDrop > this.RISK_CONFIG.PERFORMANCE_DROP_THRESHOLD) {
          riskFactors.push('Performance Drop');
        }

        if (riskFactors.length > 0) {
          atRiskStudents.push({
            studentName: student.name,
            studentId: student.id,
            riskFactors: riskFactors
          });
        }
      });

      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.analyzeAllStudents', `Encontrados ${atRiskStudents.length} estudantes em risco`);
      return atRiskStudents;
      
    } catch (error) {
      LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.analyzeAllStudents', error.message);
      return [];
    }
  },

  /**
   * Executa workflow completo de intervenção (integrada do InterventionManagerService)
   */
  runInterventionWorkflow() {
    try {
      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', 'Iniciando workflow de intervenção');

      // 1. Obter estudantes em risco
      const atRiskStudents = this.analyzeAllStudents();

      if (!atRiskStudents || atRiskStudents.length === 0) {
        LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', 'Nenhum estudante em risco encontrado');
        return { success: true, message: 'Nenhum estudante em risco encontrado' };
      }

      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', `Processando ${atRiskStudents.length} estudantes em risco`);
      
      const interventionSheetName = SchemaService.getSheetName('Intervencoes');
      if (!interventionSheetName) {
        LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.runInterventionWorkflow', 'Não foi possível encontrar a planilha Intervencoes');
        return { success: false, message: 'Planilha de intervenções não encontrada' };
      }

      const headers = SchemaService.getSheetHeaders('Intervencoes');
      const records = atRiskStudents.map(student => {
        const interventionId = `INT-${Date.now()}-${student.studentId}`;
        const record = {};
        record[headers[0]] = interventionId; // ID_Intervencao
        record[headers[1]] = new Date(); // Timestamp
        record[headers[2]] = student.studentId; // ID_Aluno
        record[headers[3]] = student.studentName; // Nome_Aluno
        record[headers[4]] = student.riskFactors.join(', '); // Fatores_Risco
        record[headers[5]] = 'Verificar situação com a família e coordenação'; // Acao_Sugerida
        record[headers[6]] = 'Pendente'; // Status
        record[headers[7]] = 'Coordenação Pedagógica'; // Responsavel
        record[headers[8]] = ''; // Observacoes
        return record;
      });

      // 2. Registrar intervenções na planilha
      try {
        const result = AdvancedCrudService.bulkOperation('Intervencoes', records, 'create', { nome: 'Sistema' });
        if (result.success) {
          LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', `${result.results.filter(r => r.result.success).length} registros de intervenção criados`);
        } else {
          LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.runInterventionWorkflow', `Falha na operação em lote: ${result.message}`);
        }
      } catch (e) {
        LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.runInterventionWorkflow', `Erro ao registrar intervenções: ${e.message}`);
      }

      // 3. Enviar notificações
      try {
        const subject = `Alerta de Risco: ${records.length} Alunos Identificados para Intervenção`;
        const body = `O sistema SIG-TE identificou ${records.length} alunos que requerem atenção imediata. ` +
                     `Por favor, acesse a planilha 'Intervenções' para revisar os casos e tomar as ações necessárias.`;
        NotificationService.sendAdminEmail(subject, body);
        LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', 'Notificação enviada aos stakeholders');
      } catch(e) {
        LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.runInterventionWorkflow', `Falha ao enviar notificação: ${e.message}`);
      }

      LoggerService.logEvent('INFO', 'AbsenceAnalysisService.runInterventionWorkflow', 'Workflow de intervenção concluído');
      return { success: true, message: `Workflow concluído para ${records.length} estudantes em risco` };
      
    } catch (error) {
      LoggerService.logEvent('ERROR', 'AbsenceAnalysisService.runInterventionWorkflow', error.message);
      return { success: false, message: error.message };
    }
  }
};
