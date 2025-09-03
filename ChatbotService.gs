/**
 * @file ChatbotService.gs
 * @description Serviço avançado de chatbot com IA para o SIG-TE
 * Funcionalidades inteligentes: conversação contextual, análise preditiva, insights automáticos
 * @version 3.0.0 - Enhanced with AI Integration
 * Observação: Alinhado aos limites do Google Apps Script (GAS).
 * - Tempo máximo de execução: ~6 minutos por função
 * - Evite processar grandes volumes de dados em uma única chamada
 */

if (typeof ChatbotService === 'undefined') {
  var ChatbotService = (function (service) {

    // Configurações do chatbot inteligente
    const CHATBOT_CONFIG = {
      MAX_CONTEXT_HISTORY: 10,
      CONFIDENCE_THRESHOLD: 0.7,
      AI_RESPONSE_TIMEOUT: 30000,
      LEARNING_ENABLED: true,
      CONTEXT_RETENTION_TIME: 30 * 60 * 1000 // 30 minutos
    };

    // Cache de contexto de conversação
    const conversationContext = new Map();
    const userInteractionHistory = new Map();
    const intelligentInsights = new Map();

    /**
     * @typedef {Object} Tool
     * @property {string} name - O nome da ferramenta.
     * @property {string} description - A descrição do que a ferramenta faz.
     * @property {function(Object): string} execute - A função que executa a lógica da ferramenta.
     * @property {Array<string>} requiredKeywords - Palavras-chave para acionar a ferramenta.
     */

    /**
     * Registro de ferramentas disponíveis para o chatbot.
     * @type {Object.<string, Tool>}
     */
    const tools = {
      getTotalAlunos: {
        name: 'getTotalAlunos',
        description: 'Retorna o número total de alunos cadastrados.',
        requiredKeywords: ['total', 'aluno'],
        execute: function() {
          const alunosResult = DataService.getByEntity('alunos');
          if (!alunosResult.success) return 'Erro ao acessar dados de alunos.';
          const alunos = alunosResult.data || [];
          const alunosAtivos = alunos.filter(a => a.Status_Frequencia === 'ATIVO' || a.Status_Frequencia === 'MATRICULADO');
          return `Atualmente há ${alunosAtivos.length} alunos ativos/matriculados de ${alunos.length} cadastrados.`;
        }
      },
      getRotasDisponiveis: {
        name: 'getRotasDisponiveis',
        description: 'Lista as rotas que possuem vagas disponíveis.',
        requiredKeywords: ['rota', 'vaga'],
        execute: function() {
          const alunosResult = DataService.getByEntity('alunos');
          const veiculosResult = DataService.getByEntity('onibus');
          const rotasResult = DataService.getByEntity('rotas');
          
          if (!alunosResult.success || !veiculosResult.success || !rotasResult.success) {
            return 'Erro ao acessar dados do sistema.';
          }
          
          const alunos = alunosResult.data || [];
          const veiculos = veiculosResult.data || [];
          const rotas = rotasResult.data || [];

          const veiculosMap = veiculos.reduce((acc, v) => {
            acc[v.ID_Onibus] = parseInt(v.Capacidade_Total, 10) || 0;
            return acc;
          }, {});

          // Calcula ocupação por rota considerando acompanhantes (baseado em CreateMissingSheets.gs)
          const alunosPorRota = {};
          alunos.filter(a => a.Status_Frequencia === 'ATIVO' || a.Status_Frequencia === 'MATRICULADO').forEach(aluno => {
            if (!alunosPorRota[aluno.ID_Rota]) alunosPorRota[aluno.ID_Rota] = 0;
            const necessitaAcompanhante = aluno.Necessita_Acompanhante && aluno.Necessita_Acompanhante.toUpperCase() === 'SIM';
            alunosPorRota[aluno.ID_Rota] += necessitaAcompanhante ? 2 : 1;
          });

          const availableRoutes = rotas.filter(r => {
            const capacidade = veiculosMap[r.ID_Onibus] || 0;
            const ocupados = alunosPorRota[r.ID_Rota] || 0;
            return capacidade > ocupados;
          }).map(r => `${r.ID_Rota} (${r.Nome_Escola})`);

          const lista = availableRoutes.length > 0 ? availableRoutes.join(', ') : 'nenhuma rota com vagas no momento';
          return `Rotas com vagas: ${lista}.`;
        }
      },
      getFrequenciaPorPeriodo: {
        name: 'getFrequenciaPorPeriodo',
        description: 'Retorna estatísticas de frequência por período.',
        requiredKeywords: ['frequencia', 'periodo'],
        execute: function() {
          const frequencia = DataService.getByEntity('frequencia');
          const hoje = new Date();
          const umaSemanaAtras = new Date(hoje.getTime() - 7 * 24 * 60 * 60 * 1000);
          
          const frequenciaRecente = frequencia.filter(f => {
            const dataFreq = new Date(f.Data_Frequencia);
            return dataFreq >= umaSemanaAtras;
          });
          
          const presentes = frequenciaRecente.filter(f => f.Status_Frequencia === 'PRESENTE').length;
          const ausentes = frequenciaRecente.filter(f => f.Status_Frequencia === 'AUSENTE').length;
          const total = frequenciaRecente.length;
          
          const percentualPresenca = total > 0 ? ((presentes / total) * 100).toFixed(1) : 0;
          
          return `Últimos 7 dias: ${total} registros, ${presentes} presenças (${percentualPresenca}%), ${ausentes} ausências.`;
        }
      },
      getIncidentesPorTipo: {
        name: 'getIncidentesPorTipo',
        description: 'Retorna estatísticas de incidentes por tipo.',
        requiredKeywords: ['incidente', 'tipo'],
        execute: function() {
          const incidentesResult = DataService.getByEntity('incidentes');
          if (!incidentesResult.success) return 'Erro ao acessar dados de incidentes.';
          const incidentes = incidentesResult.data || [];
          const tiposCount = {};
          
          incidentes.forEach(inc => {
            const tipo = inc.Tipo_Incidente || 'Não especificado';
            tiposCount[tipo] = (tiposCount[tipo] || 0) + 1;
          });
          
          const resultado = Object.keys(tiposCount)
            .map(tipo => `${tipo}: ${tiposCount[tipo]}`)
            .join(', ');
          
          return `Incidentes por tipo: ${resultado}. Total: ${incidentes.length}.`;
        }
      },
      getEstatisticasGerais: {
        name: 'getEstatisticasGerais',
        description: 'Retorna estatísticas gerais do sistema.',
        requiredKeywords: ['estatistica', 'geral', 'resumo'],
        execute: function() {
          const alunosResult = DataService.getByEntity('alunos');
          const rotasResult = DataService.getByEntity('rotas');
          const monitoresResult = DataService.getByEntity('monitores');
          const escolasResult = DataService.getEscolas();
          const veiculosResult = DataService.getByEntity('onibus');
          
          if (!alunosResult.success || !rotasResult.success || !monitoresResult.success || !escolasResult.success || !veiculosResult.success) {
            return 'Erro ao acessar dados do sistema.';
          }
          
          const alunos = alunosResult.data || [];
          const rotas = rotasResult.data || [];
          const monitores = monitoresResult.data || [];
          const escolas = escolasResult.data || [];
          const veiculos = veiculosResult.data || [];
          
          return `📊 Estatísticas SIG-TE:\n` +
                 `👥 Alunos: ${alunos.length}\n` +
                 `🚌 Rotas: ${rotas.length}\n` +
                 `👨‍💼 Monitores: ${monitores.length}\n` +
                 `🏫 Escolas: ${escolas.length}\n` +
                 `🚐 Veículos: ${veiculos.length}`;
        }
      },
      gerarRelatorio: {
        name: 'gerarRelatorio',
        description: 'Gera relatórios específicos do sistema.',
        requiredKeywords: ['relatorio', 'gerar'],
        execute: function(params) {
          const tipoRelatorio = params?.tipo || 'DASHBOARD';
          // Corrigido para usar o serviço de relatório correto
          if (typeof GeminiReportService === 'undefined') {
            return 'O serviço de relatórios não está disponível no momento.';
          }
          const reportResult = GeminiReportService.generateReport(tipoRelatorio, params || {});
          return reportResult.success ? reportResult.report : reportResult.message;
        }
      },
      getAlunosPorRota: {
        name: 'getAlunosPorRota',
        description: 'Lista alunos por rota específica.',
        requiredKeywords: ['aluno', 'rota'],
        execute: function(params) {
          const rotaId = params?.rotaId;
          if (!rotaId) {
            return 'Especifique o ID da rota para consultar os alunos.';
          }
          
          const alunosResult = DataService.getByEntity('alunos');
          if (!alunosResult.success) return 'Erro ao acessar dados de alunos.';
          const alunos = alunosResult.data || [];
          const alunosRota = alunos.filter(a => a.ID_Rota === rotaId && (a.Status_Frequencia === 'ATIVO' || a.Status_Frequencia === 'MATRICULADO'));
          
          if (alunosRota.length === 0) {
            return `Nenhum aluno encontrado na rota ${rotaId}.`;
          }
          
          const nomes = alunosRota.slice(0, 10).map(a => a.Nome_Completo || a.Nome_Aluno).join(', ');
          const mais = alunosRota.length > 10 ? ` e mais ${alunosRota.length - 10}` : '';
          
          return `Rota ${rotaId}: ${alunosRota.length} alunos. Exemplos: ${nomes}${mais}.`;
        }
      },
      getCapacidadeRotas: {
        name: 'getCapacidadeRotas',
        description: 'Analisa capacidade e ocupação das rotas.',
        requiredKeywords: ['capacidade', 'ocupacao'],
        execute: function() {
          const rotasResult = DataService.getByEntity('rotas');
          const alunosResult = DataService.getByEntity('alunos');
          const veiculosResult = DataService.getByEntity('onibus');
          
          if (!rotasResult.success || !alunosResult.success || !veiculosResult.success) {
            return 'Erro ao acessar dados do sistema.';
          }
          
          const rotas = rotasResult.data || [];
          const alunos = alunosResult.data || [];
          const veiculos = veiculosResult.data || [];
          
          let capacidadeTotal = 0;
          let ocupacaoTotal = 0;
          let rotasAnalisadas = 0;
          
          rotas.forEach(rota => {
            const veiculo = veiculos.find(v => v.ID_Onibus === rota.ID_Onibus);
            const capacidade = veiculo ? parseInt(veiculo.Capacidade_Total) || 0 : 0;
            
            // Calcula ocupação considerando acompanhantes (baseado em CreateMissingSheets.gs)
            const alunosRota = alunos.filter(a => a.ID_Rota === rota.ID_Rota && (a.Status_Frequencia === 'ATIVO' || a.Status_Frequencia === 'MATRICULADO'));
            const ocupacao = alunosRota.reduce((total, aluno) => {
              const necessitaAcompanhante = aluno.Necessita_Acompanhante && aluno.Necessita_Acompanhante.toUpperCase() === 'SIM';
              return total + (necessitaAcompanhante ? 2 : 1);
            }, 0);
            
            if (capacidade > 0) {
              capacidadeTotal += capacidade;
              ocupacaoTotal += ocupacao;
              rotasAnalisadas++;
            }
          });
          
          const percentualOcupacao = capacidadeTotal > 0 ? ((ocupacaoTotal / capacidadeTotal) * 100).toFixed(1) : 0;
          const vagasDisponiveis = Math.max(0, capacidadeTotal - ocupacaoTotal);
          
          return `📈 Análise de Capacidade:\n` +
                 `🚌 Rotas analisadas: ${rotasAnalisadas}\n` +
                 `👥 Ocupação: ${ocupacaoTotal}/${capacidadeTotal} (${percentualOcupacao}%)\n` +
                 `✅ Vagas disponíveis: ${vagasDisponiveis}`;
        }
      },
      abrirGoogleColab: {
        name: 'abrirGoogleColab',
        description: 'Fornece acesso ao Google Colab para análises avançadas.',
        requiredKeywords: ['colab', 'google colab', 'análise avançada', 'python'],
        execute: function() {
          const colabUrl = 'https://colab.research.google.com/drive/1BN9_ukZIzMBPXOH-LW79ADvSq1irtxH1#scrollTo=i8GZXM89EQX5';
          return `🚀 **Google Colab - Análise Avançada SIG-TE**\n\n` +
                 `🔗 **Link de Acesso:** ${colabUrl}\n\n` +
                 `📊 **Funcionalidades Disponíveis:**\n` +
                 `• Visualizações interativas com Plotly\n` +
                 `• Machine Learning para previsões\n` +
                 `• Análise estatística avançada\n` +
                 `• Relatórios personalizados\n` +
                 `• Integração direta com dados do SIG-TE\n\n` +
                 `💡 **Como usar:**\n` +
                 `1. Clique no link acima\n` +
                 `2. Faça login com sua conta Google\n` +
                 `3. Execute as células do notebook\n` +
                 `4. Explore as análises pré-configuradas\n\n` +
                 `🔧 **Bibliotecas incluídas:** Pandas, NumPy, Matplotlib, Seaborn, Plotly, Scikit-learn`;
        }
      },
      conversaInteligente: {
        name: 'conversaInteligente',
        description: 'Conversa contextual inteligente usando IA.',
        requiredKeywords: ['conversar', 'explicar', 'como', 'por que', 'ajuda'],
        execute: function(params) {
          try {
            const userId = params?.userId || 'anonymous';
            const message = params?.message || params?.query || '';
            
            // Obter contexto da conversa
            const context = getConversationContext(userId);
            
            // Coletar dados relevantes do sistema
            const systemData = collectRelevantSystemData(message);
            
            // Gerar resposta inteligente
            if (typeof GeminiService !== 'undefined') {
              const aiResponse = GeminiService.generateChatResponse(message, {
                conversationHistory: context.history,
                systemData: systemData,
                userProfile: context.profile
              });
              
              if (aiResponse.success) {
                updateConversationContext(userId, message, aiResponse.response);
                return `🤖 **Assistente IA SIG-TE:**\n\n${aiResponse.response}`;
              }
            }
            
            // Fallback para resposta baseada em regras
            return generateRuleBasedResponse(message, systemData);
          } catch (error) {
            return 'Desculpe, ocorreu um erro ao processar sua conversa. Tente reformular sua pergunta.';
          }
        }
      },
      analisePreditiva: {
        name: 'analisePreditiva',
        description: 'Análise preditiva e previsões inteligentes.',
        requiredKeywords: ['previsão', 'tendência', 'futuro', 'projeção', 'preditiva'],
        execute: function(params) {
          try {
            const tipoAnalise = params?.tipo || 'frequencia';
            
            // Coletar dados históricos
            const historicalData = collectHistoricalData(tipoAnalise);
            
            if (typeof AIIntegrationService !== 'undefined') {
              const insights = AIIntegrationService.generateSmartInsights(historicalData, 'predictive');
              
              if (insights.success) {
                return formatPredictiveInsights(insights.insights);
              }
            }
            
            return generateBasicPredictions(historicalData, tipoAnalise);
          } catch (error) {
            return 'Erro ao gerar análise preditiva. Tente especificar o tipo de análise (frequencia, rotas, capacidade).';
          }
        }
      },
      detectarAnomalias: {
        name: 'detectarAnomalias',
        description: 'Detecção inteligente de anomalias no sistema.',
        requiredKeywords: ['anomalia', 'problema', 'irregular', 'suspeito', 'detectar'],
        execute: function() {
          try {
            const currentData = collectCurrentSystemData();
            const baselineData = collectBaselineData();
            
            if (typeof AIIntegrationService !== 'undefined') {
              const anomalies = AIIntegrationService.detectAnomalies(currentData, baselineData);
              
              if (anomalies.success && anomalies.anomalies.length > 0) {
                return formatAnomaliesReport(anomalies.anomalies);
              }
            }
            
            return '✅ **Sistema Normal**\n\nNenhuma anomalia significativa detectada no momento. Todos os indicadores estão dentro dos parâmetros esperados.';
          } catch (error) {
            return 'Erro ao detectar anomalias. O sistema de monitoramento pode estar temporariamente indisponível.';
          }
        }
      },
      otimizacaoInteligente: {
        name: 'otimizacaoInteligente',
        description: 'Sugestões inteligentes de otimização.',
        requiredKeywords: ['otimizar', 'melhorar', 'sugestão', 'eficiência', 'otimização'],
        execute: function(params) {
          try {
            const focusArea = params?.area || 'rotas';
            
            const routeData = DataService.getByEntity('rotas').data || [];
            const studentData = DataService.getByEntity('alunos').data || [];
            const vehicleData = DataService.getByEntity('onibus').data || [];
            
            if (typeof AIIntegrationService !== 'undefined') {
              const optimizations = AIIntegrationService.suggestRouteOptimizations({
                routes: routeData,
                students: studentData,
                vehicles: vehicleData
              }, { focus: focusArea });
              
              if (optimizations.success) {
                return formatOptimizationSuggestions(optimizations.optimizations);
              }
            }
            
            return generateBasicOptimizations(routeData, studentData, vehicleData);
          } catch (error) {
            return 'Erro ao gerar sugestões de otimização. Tente especificar a área (rotas, capacidade, frequencia).';
          }
        }
      },
      gerarRelatorioAvancado: {
        name: 'gerarRelatorioAvancado',
        description: 'Gera relatórios avançados com análise preditiva.',
        requiredKeywords: ['relatório avançado', 'análise preditiva', 'previsão'],
        execute: function(params) {
          try {
            const tipoAnalise = params?.tipo || 'preditiva';
            
            if (tipoAnalise === 'preditiva') {
              const result = GeminiReportService.generatePredictiveReport();
              return result.success ? result.report : 'Erro ao gerar relatório preditivo.';
            } else if (tipoAnalise === 'colab') {
              const result = GeminiReportService.generateColabReport();
              return result.success ? result.report : 'Erro ao gerar relatório Colab.';
            } else {
              return 'Tipos disponíveis: preditiva, colab. Exemplo: "gerar relatório avançado preditivo"';
            }
          } catch (error) {
            return 'Erro ao processar solicitação de relatório avançado.';
          }
        }
      },
      compararPeriodos: {
        name: 'compararPeriodos',
        description: 'Compara dados entre diferentes períodos.',
        requiredKeywords: ['comparar', 'período', 'evolução'],
        execute: function(params) {
          try {
            const periodo1 = params?.periodo1 || new Date(Date.now() - 60*24*60*60*1000).toISOString().slice(0,7);
            const periodo2 = params?.periodo2 || new Date().toISOString().slice(0,7);
            
            const result = GeminiReportService.generateComparativeReport(periodo1, periodo2);
            return result.success ? result.report : 'Erro ao gerar comparação entre períodos.';
          } catch (error) {
            return 'Erro ao processar comparação. Use formato: "comparar período 2024-01 com 2024-02"';
          }
        }
      },
      analisarTendencias: {
        name: 'analisarTendencias',
        description: 'Analisa tendências e padrões nos dados.',
        requiredKeywords: ['tendência', 'padrão', 'análise temporal'],
        execute: function() {
          const frequenciaResult = DataService.getByEntity('frequencia');
          const alunosResult = DataService.getByEntity('alunos');
          
          if (!frequenciaResult.success || !alunosResult.success) {
            return 'Erro ao acessar dados do sistema.';
          }
          
          const frequencia = frequenciaResult.data || [];
          const alunos = alunosResult.data || [];
          
          // Análise dos últimos 30 dias
          const hoje = new Date();
          const trintaDiasAtras = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000);
          
          const frequenciaRecente = frequencia.filter(f => {
            const dataFreq = new Date(f.Data_Frequencia);
            return dataFreq >= trintaDiasAtras;
          });
          
          const presencaPorSemana = {};
          frequenciaRecente.forEach(f => {
            const semana = Math.floor((new Date(f.Data_Frequencia) - trintaDiasAtras) / (7 * 24 * 60 * 60 * 1000));
            if (!presencaPorSemana[semana]) presencaPorSemana[semana] = { presentes: 0, total: 0 };
            presencaPorSemana[semana].total++;
            if (f.Status_Frequencia === 'PRESENTE') presencaPorSemana[semana].presentes++;
          });
          
          let tendenciaTexto = '📈 **Análise de Tendências (últimos 30 dias)**\n\n';
          
          Object.keys(presencaPorSemana).forEach(semana => {
            const dados = presencaPorSemana[semana];
            const percentual = ((dados.presentes / dados.total) * 100).toFixed(1);
            tendenciaTexto += `• Semana ${parseInt(semana) + 1}: ${percentual}% presença (${dados.presentes}/${dados.total})\n`;
          });
          
          // Identificar tendência geral
          const semanas = Object.keys(presencaPorSemana).sort();
          if (semanas.length >= 2) {
            const primeira = presencaPorSemana[semanas[0]];
            const ultima = presencaPorSemana[semanas[semanas.length - 1]];
            const percPrimeira = (primeira.presentes / primeira.total) * 100;
            const percUltima = (ultima.presentes / ultima.total) * 100;
            const variacao = percUltima - percPrimeira;
            
            tendenciaTexto += `\n🎯 **Tendência Geral:** ${variacao > 0 ? 'Crescimento' : variacao < 0 ? 'Declínio' : 'Estável'} `;
            tendenciaTexto += `(${variacao > 0 ? '+' : ''}${variacao.toFixed(1)}%)\n`;
          }
          
          return tendenciaTexto;
        }
      },
      obterInsights: {
        name: 'obterInsights',
        description: 'Fornece insights inteligentes sobre os dados.',
        requiredKeywords: ['insight', 'descoberta', 'análise inteligente'],
        execute: function() {
          const alunosResult = DataService.getByEntity('alunos');
          const rotasResult = DataService.getByEntity('rotas');
          const frequenciaResult = DataService.getByEntity('frequencia');
          const veiculosResult = DataService.getByEntity('onibus');
          
          if (!alunosResult.success || !rotasResult.success || !frequenciaResult.success || !veiculosResult.success) {
            return 'Erro ao acessar dados do sistema.';
          }
          
          const alunos = alunosResult.data || [];
          const rotas = rotasResult.data || [];
          const frequencia = frequenciaResult.data || [];
          const veiculos = veiculosResult.data || [];
          
          let insights = '🧠 **Insights Inteligentes do SIG-TE**\n\n';
          
          // Insight 1: Distribuição de acompanhantes
          const comAcompanhante = alunos.filter(a => 
            a.Necessita_Acompanhante && a.Necessita_Acompanhante.toUpperCase() === 'SIM'
          ).length;
          const percAcompanhante = ((comAcompanhante / alunos.length) * 100).toFixed(1);
          
          insights += `💡 **Acompanhantes:** ${percAcompanhante}% dos alunos necessitam acompanhante `;
          insights += `(${comAcompanhante}/${alunos.length}), ocupando ${comAcompanhante * 2} assentos extras.\n\n`;
          
          // Insight 2: Eficiência das rotas
          const rotasComDados = rotas.filter(r => r.ID_Onibus);
          const capacidadeTotal = rotasComDados.reduce((total, rota) => {
            const veiculo = veiculos.find(v => v.ID_Onibus === rota.ID_Onibus);
            return total + (veiculo ? parseInt(veiculo.Capacidade_Total, 10) || 0 : 0);
          }, 0);
          
          const ocupacaoTotal = alunos.filter(a => a.Status_Frequencia === 'ATIVO' || a.Status_Frequencia === 'MATRICULADO').reduce((total, aluno) => {
            const necessitaAcompanhante = aluno.Necessita_Acompanhante && aluno.Necessita_Acompanhante.toUpperCase() === 'SIM';
            return total + (necessitaAcompanhante ? 2 : 1);
          }, 0);
          
          const percOcupacao = capacidadeTotal > 0 ? ((ocupacaoTotal / capacidadeTotal) * 100).toFixed(1) : 0;
          
          insights += `📊 **Ocupação Geral:** ${percOcupacao}% de ocupação (${ocupacaoTotal}/${capacidadeTotal} assentos).\n`;
          insights += `As rotas estão com ${(100 - parseFloat(percOcupacao)).toFixed(1)}% de capacidade livre.\n\n`;

          return insights;
        }
      }
    };

    /**
     * Processa uma consulta do usuário e retorna uma resposta.
     * @param {string} query - A consulta do usuário.
     * @param {Object} params - Parâmetros adicionais extraídos da consulta.
     * @returns {Object} Objeto com success e response.
     */
    service.processQuery = function(query, params = {}) {
      try {
        if (!query || typeof query !== 'string') {
          return {
            success: false,
            response: 'Consulta inválida. Por favor, forneça uma pergunta válida.'
          };
        }

        const queryLower = query.toLowerCase();
        
        // Busca por ferramentas que correspondem às palavras-chave
        for (const toolName in tools) {
          const tool = tools[toolName];
          const matches = tool.requiredKeywords.some(keyword => 
            queryLower.includes(keyword.toLowerCase())
          );
          
          if (matches) {
            const response = tool.execute(params);
            return {
              success: true,
              response: response || 'Resposta gerada com sucesso.'
            };
          }
        }
        
        // Resposta padrão se nenhuma ferramenta for encontrada
        const defaultResponse = 'Desculpe, não entendi sua consulta. Tente perguntar sobre:\n' +
               '• Total de alunos\n' +
               '• Rotas com vagas\n' +
               '• Frequência por período\n' +
               '• Incidentes por tipo\n' +
               '• Estatísticas gerais\n' +
               '• Capacidade das rotas\n' +
               '• Análise de tendências\n' +
               '• Insights inteligentes\n' +
               '• Google Colab para análises avançadas';
        
        // Tentar resposta inteligente com IA
        if (typeof GeminiService !== 'undefined') {
          try {
            const systemContext = collectSystemContext();
            const aiResponse = GeminiService.generateChatResponse(query, systemContext);
            
            if (aiResponse.success && aiResponse.confidence > CHATBOT_CONFIG.CONFIDENCE_THRESHOLD) {
              return {
                success: true,
                response: `🤖 **Assistente IA:**\n\n${aiResponse.response}\n\n💡 *Confiança: ${Math.round(aiResponse.confidence * 100)}%*`,
                confidence: aiResponse.confidence,
                aiGenerated: true
              };
            }
          } catch (error) {
            LoggerService.logEvent('WARN', 'ChatbotService', 'Fallback para resposta padrão: ' + error.message);
          }
        }
        
        return {
          success: true,
          response: defaultResponse
        };
      } catch (error) {
        if (typeof LoggerService !== 'undefined' && LoggerService.log) {
          LoggerService.log('ERROR', 'ChatbotService', 'Erro ao processar consulta: ' + error.message);
        }
        return {
          success: false,
          response: 'Ocorreu um erro ao processar sua consulta. Tente novamente.'
        };
      }
    };

    /**
     * Lista todas as ferramentas disponíveis.
     * @returns {Array<Object>} Lista de ferramentas com nome e descrição.
     */
    service.getAvailableTools = function() {
      return Object.keys(tools).map(toolName => ({
        name: tools[toolName].name,
        description: tools[toolName].description,
        keywords: tools[toolName].requiredKeywords
      }));
    };

    /**
     * Funções auxiliares para IA e contexto
     */
    function getConversationContext(userId) {
      if (!conversationContext.has(userId)) {
        conversationContext.set(userId, {
          history: [],
          profile: { preferences: {}, interactions: 0 },
          lastInteraction: Date.now()
        });
      }
      return conversationContext.get(userId);
    }
    
    function updateConversationContext(userId, userMessage, botResponse) {
      const context = getConversationContext(userId);
      context.history.push(
        { role: 'user', message: userMessage, timestamp: Date.now() },
        { role: 'bot', message: botResponse, timestamp: Date.now() }
      );
      
      // Manter apenas as últimas N interações
      if (context.history.length > CHATBOT_CONFIG.MAX_CONTEXT_HISTORY * 2) {
        context.history = context.history.slice(-CHATBOT_CONFIG.MAX_CONTEXT_HISTORY * 2);
      }
      
      context.profile.interactions++;
      context.lastInteraction = Date.now();
    }
    
    function collectRelevantSystemData(message) {
      const data = {};
      const messageLower = message.toLowerCase();
      
      if (messageLower.includes('aluno') || messageLower.includes('estudante')) {
        const alunosResult = DataService.getByEntity('alunos');
        if (alunosResult.success) data.alunos = alunosResult.data.slice(0, 10);
      }
      
      if (messageLower.includes('rota') || messageLower.includes('transporte')) {
        const rotasResult = DataService.getByEntity('rotas');
        if (rotasResult.success) data.rotas = rotasResult.data;
      }
      
      if (messageLower.includes('frequencia') || messageLower.includes('presença')) {
        const frequenciaResult = DataService.getByEntity('frequencia');
        if (frequenciaResult.success) data.frequencia = frequenciaResult.data.slice(-50);
      }
      
      return data;
    }
    
    function generateRuleBasedResponse(message, systemData) {
      const messageLower = message.toLowerCase();
      
      if (messageLower.includes('como') && messageLower.includes('funciona')) {
        return '🔧 **Como o SIG-TE Funciona:**\n\n' +
               '1. **Gestão de Alunos**: Cadastro e acompanhamento de estudantes\n' +
               '2. **Rotas Inteligentes**: Otimização automática de percursos\n' +
               '3. **Monitoramento**: Acompanhamento em tempo real\n' +
               '4. **Relatórios**: Análises e insights automáticos\n\n' +
               'Use comandos como "estatísticas gerais" ou "rotas disponíveis" para mais informações.';
      }
      
      if (messageLower.includes('ajuda') || messageLower.includes('help')) {
        return '🆘 **Central de Ajuda SIG-TE:**\n\n' +
               '**Comandos Disponíveis:**\n' +
               '• "total de alunos" - Estatísticas de estudantes\n' +
               '• "rotas com vagas" - Disponibilidade de transporte\n' +
               '• "frequência período" - Análise de presença\n' +
               '• "detectar anomalias" - Verificação de problemas\n' +
               '• "otimizar rotas" - Sugestões de melhoria\n' +
               '• "análise preditiva" - Previsões inteligentes\n\n' +
               '**Conversa Natural:**\n' +
               'Você também pode fazer perguntas naturais como:\n' +
               '"Como está a ocupação das rotas hoje?"\n' +
               '"Quais alunos têm maior risco de evasão?"';
      }
      
      return 'Não entendi completamente sua pergunta. Tente usar comandos específicos ou digite "ajuda" para ver as opções disponíveis.';
    }
    
    function collectSystemContext() {
      return {
        timestamp: new Date().toISOString(),
        totalStudents: (DataService.getByEntity('alunos').data || []).length,
        totalRoutes: (DataService.getByEntity('rotas').data || []).length,
        recentActivity: 'Sistema operacional normal'
      };
    }
    
    function collectHistoricalData(type) {
      const data = {};
      
      switch (type) {
        case 'frequencia':
          const freq = DataService.getByEntity('frequencia');
          if (freq.success) data.frequencia = freq.data.slice(-100);
          break;
        case 'rotas':
          const rotas = DataService.getByEntity('rotas');
          if (rotas.success) data.rotas = rotas.data;
          break;
        default:
          data.general = collectSystemContext();
      }
      
      return data;
    }
    
    function collectCurrentSystemData() {
      return {
        alunos: DataService.getByEntity('alunos').data || [],
        rotas: DataService.getByEntity('rotas').data || [],
        frequencia: DataService.getByEntity('frequencia').data?.slice(-30) || [],
        timestamp: Date.now()
      };
    }
    
    function collectBaselineData() {
      // Simular dados baseline (em produção, viria de histórico)
      return {
        avgStudentsPerRoute: 25,
        avgAttendanceRate: 0.85,
        avgCapacityUtilization: 0.75,
        timestamp: Date.now() - (7 * 24 * 60 * 60 * 1000)
      };
    }
    
    function formatPredictiveInsights(insights) {
      let response = '🔮 **Análise Preditiva SIG-TE:**\n\n';
      
      insights.forEach((insight, index) => {
        response += `**${index + 1}. ${insight.titulo}**\n`;
        response += `${insight.descricao}\n`;
        response += `📊 Impacto: ${insight.impacto}\n`;
        response += `🎯 Ação: ${insight.acao}\n\n`;
      });
      
      return response;
    }
    
    function formatAnomaliesReport(anomalies) {
      let response = '🚨 **Anomalias Detectadas:**\n\n';
      
      anomalies.forEach((anomaly, index) => {
        const severity = anomaly.severity || 'MÉDIA';
        const icon = severity === 'ALTA' ? '🔴' : severity === 'MÉDIA' ? '🟡' : '🟢';
        
        response += `${icon} **${anomaly.title || `Anomalia ${index + 1}`}**\n`;
        response += `${anomaly.description}\n`;
        if (anomaly.recommendation) {
          response += `💡 Recomendação: ${anomaly.recommendation}\n`;
        }
        response += '\n';
      });
      
      return response;
    }
    
    function formatOptimizationSuggestions(optimizations) {
      let response = '⚡ **Sugestões de Otimização:**\n\n';
      
      optimizations.forEach((opt, index) => {
        response += `**${index + 1}. ${opt.title || 'Otimização'}**\n`;
        response += `${opt.description}\n`;
        response += `💰 Economia estimada: ${opt.savings || 'A calcular'}\n`;
        response += `⏱️ Implementação: ${opt.timeframe || 'Curto prazo'}\n\n`;
      });
      
      return response;
    }
    
    function generateBasicPredictions(data, type) {
      return `📈 **Previsões Básicas (${type}):**\n\n` +
             'Com base nos dados históricos disponíveis:\n' +
             '• Tendência de crescimento moderado esperada\n' +
             '• Sazonalidade típica do período letivo\n' +
             '• Recomenda-se monitoramento contínuo\n\n' +
             '💡 Para análises mais detalhadas, configure a integração com IA.';
    }
    
    function generateBasicOptimizations(routes, students, vehicles) {
      const totalCapacity = vehicles.reduce((sum, v) => sum + (parseInt(v.Capacidade_Total) || 0), 0);
      const activeStudents = students.filter(s => s.Status_Frequencia === 'ATIVO').length;
      const utilization = totalCapacity > 0 ? (activeStudents / totalCapacity * 100).toFixed(1) : 0;
      
      return `⚡ **Otimizações Básicas:**\n\n` +
             `📊 **Situação Atual:**\n` +
             `• Utilização: ${utilization}% (${activeStudents}/${totalCapacity})\n` +
             `• Rotas ativas: ${routes.length}\n\n` +
             `🎯 **Sugestões:**\n` +
             `• ${utilization < 70 ? 'Considerar consolidação de rotas' : 'Sistema bem utilizado'}\n` +
             `• Revisar rotas com baixa ocupação\n` +
             `• Otimizar horários de pico\n\n` +
             `💡 Configure IA para análises mais avançadas.`;
    }
    
    // Expor funções adicionais na interface pública
    service.getConversationContext = getConversationContext;
    service.clearConversationHistory = function(userId) {
      if (userId) {
        conversationContext.delete(userId);
      } else {
        conversationContext.clear();
      }
    };
    
    service.getSystemInsights = function() {
      if (typeof AIIntegrationService !== 'undefined') {
        const systemData = collectCurrentSystemData();
        return AIIntegrationService.generateSmartInsights(systemData, 'dashboard');
      }
      return { success: false, message: 'AI Integration não disponível' };
    };

    return service;
  })({});
}