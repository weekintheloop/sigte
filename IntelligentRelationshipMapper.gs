/**
 * @file IntelligentRelationshipMapper.gs
 * @description Mapeador inteligente de relacionamentos para descobrir e visualizar conexões aproximadas no SIG-TE
 * @version 1.0.0
 */

/**
 * @namespace IntelligentRelationshipMapper
 * @description Serviço para mapear e descobrir relacionamentos inteligentes entre entidades
 */
const IntelligentRelationshipMapper = {

  /**
   * @summary Descobre relacionamentos aproximados entre entidades
   * @param {Object} sourceEntity - Entidade de origem
   * @param {Array} targetEntities - Entidades alvo para buscar relacionamentos
   * @param {Object} config - Configuração da busca
   * @returns {Object} Mapa de relacionamentos descobertos
   */
  discoverApproximateRelationships(sourceEntity, targetEntities, config = {}) {
    try {
      const {
        similarityThreshold = 0.7,
        maxRelationships = 20,
        includeIndirect = true,
        weightFactors = {
          geographic: 0.3,
          temporal: 0.2,
          categorical: 0.3,
          behavioral: 0.2
        }
      } = config;

      const relationships = [];

      // Analisar cada entidade alvo
      targetEntities.forEach(target => {
        if (target.id === sourceEntity.id) return;

        const similarity = this._calculateEntitySimilarity(sourceEntity, target, weightFactors);
        
        if (similarity.score >= similarityThreshold) {
          relationships.push({
            target: target,
            similarity: similarity.score,
            factors: similarity.factors,
            type: this._determineRelationshipType(sourceEntity, target, similarity),
            strength: this._calculateRelationshipStrength(similarity),
            confidence: similarity.confidence,
            suggestions: this._generateRelationshipSuggestions(sourceEntity, target, similarity)
          });
        }
      });

      // Ordenar por relevância
      relationships.sort((a, b) => b.similarity - a.similarity);

      // Limitar resultados
      const limitedRelationships = relationships.slice(0, maxRelationships);

      // Descobrir relacionamentos indiretos se habilitado
      let indirectRelationships = [];
      if (includeIndirect) {
        indirectRelationships = this._discoverIndirectRelationships(
          sourceEntity, 
          limitedRelationships, 
          targetEntities,
          config
        );
      }

      return {
        success: true,
        data: {
          source: sourceEntity,
          direct: limitedRelationships,
          indirect: indirectRelationships,
          summary: {
            totalFound: relationships.length,
            directCount: limitedRelationships.length,
            indirectCount: indirectRelationships.length,
            avgSimilarity: this._calculateAverageSimilarity(limitedRelationships),
            strongConnections: limitedRelationships.filter(r => r.strength === 'strong').length
          }
        }
      };

    } catch (error) {
      LoggerService.logEvent('error', '[IntelligentRelationshipMapper] Erro ao descobrir relacionamentos', {
        sourceEntity: sourceEntity.id,
        error: error.message
      });
      return { success: false, message: error.message };
    }
  },

  /**
   * @summary Cria mapa de influência entre entidades
   * @param {Array} entities - Lista de entidades
   * @param {Object} influenceConfig - Configuração do mapa de influência
   * @returns {Object} Mapa de influência
   */
  createInfluenceMap(entities, influenceConfig = {}) {
    try {
      const {
        influenceFactors = ['frequency', 'impact', 'reach'],
        timeWindow = '30d',
        includeProjections = true
      } = influenceConfig;

      const influenceMap = {
        nodes: [],
        edges: [],
        clusters: [],
        metrics: {}
      };

      // Calcular influência de cada entidade
      entities.forEach(entity => {
        const influence = this._calculateEntityInfluence(entity, entities, influenceFactors, timeWindow);
        
        influenceMap.nodes.push({
          id: entity.id,
          name: entity.name,
          type: entity.type,
          influence: influence.score,
          factors: influence.factors,
          reach: influence.reach,
          impact: influence.impact,
          position: this._calculateInfluencePosition(influence)
        });
      });

      // Mapear conexões de influência
      influenceMap.nodes.forEach(source => {
        influenceMap.nodes.forEach(target => {
          if (source.id !== target.id) {
            const connection = this._calculateInfluenceConnection(source, target, entities);
            
            if (connection.strength > 0.1) {
              influenceMap.edges.push({
                source: source.id,
                target: target.id,
                strength: connection.strength,
                type: connection.type,
                direction: connection.direction,
                confidence: connection.confidence
              });
            }
          }
        });
      });

      // Detectar clusters de influência
      influenceMap.clusters = this._detectInfluenceClusters(influenceMap.nodes, influenceMap.edges);

      // Calcular métricas globais
      influenceMap.metrics = this._calculateInfluenceMetrics(influenceMap);

      // Gerar projeções se habilitado
      if (includeProjections) {
        influenceMap.projections = this._generateInfluenceProjections(influenceMap, timeWindow);
      }

      return {
        success: true,
        data: influenceMap
      };

    } catch (error) {
      LoggerService.logEvent('error', '[IntelligentRelationshipMapper] Erro ao criar mapa de influência', {
        entityCount: entities.length,
        error: error.message
      });
      return { success: false, message: error.message };
    }
  },

  /**
   * @summary Analisa padrões de interação entre entidades
   * @param {Array} interactions - Dados de interações
   * @param {Object} patternConfig - Configuração da análise
   * @returns {Object} Padrões descobertos
   */
  analyzeInteractionPatterns(interactions, patternConfig = {}) {
    try {
      const {
        timeGranularity = 'hour',
        minPatternStrength = 0.5,
        includeSeasonality = true,
        detectAnomalies = true
      } = patternConfig;

      const patterns = {
        temporal: {},
        frequency: {},
        clustering: {},
        anomalies: [],
        predictions: {}
      };

      // Análise temporal
      patterns.temporal = this._analyzeTemporalPatterns(interactions, timeGranularity);

      // Análise de frequência
      patterns.frequency = this._analyzeFrequencyPatterns(interactions);

      // Análise de clustering
      patterns.clustering = this._analyzeClusteringPatterns(interactions);

      // Detectar anomalias se habilitado
      if (detectAnomalies) {
        patterns.anomalies = this._detectInteractionAnomalies(interactions, patterns);
      }

      // Análise de sazonalidade se habilitado
      if (includeSeasonality) {
        patterns.seasonality = this._analyzeSeasonalityPatterns(interactions);
      }

      // Gerar predições baseadas nos padrões
      patterns.predictions = this._generateInteractionPredictions(patterns, interactions);

      // Filtrar padrões por força mínima
      const filteredPatterns = this._filterPatternsByStrength(patterns, minPatternStrength);

      return {
        success: true,
        data: filteredPatterns,
        insights: this._generatePatternInsights(filteredPatterns)
      };

    } catch (error) {
      LoggerService.logEvent('error', '[IntelligentRelationshipMapper] Erro ao analisar padrões', {
        interactionCount: interactions.length,
        error: error.message
      });
      return { success: false, message: error.message };
    }
  },

  /**
   * @summary Sugere novas conexões baseadas em padrões existentes
   * @param {Object} currentNetwork - Rede atual de relacionamentos
   * @param {Object} suggestionConfig - Configuração das sugestões
   * @returns {Object} Sugestões de novas conexões
   */
  suggestNewConnections(currentNetwork, suggestionConfig = {}) {
    try {
      const {
        maxSuggestions = 10,
        confidenceThreshold = 0.6,
        diversityFactor = 0.3,
        includeReasons = true
      } = suggestionConfig;

      const suggestions = [];

      // Analisar lacunas na rede
      const networkGaps = this._identifyNetworkGaps(currentNetwork);

      // Gerar sugestões baseadas em similaridade
      const similarityBasedSuggestions = this._generateSimilarityBasedSuggestions(
        currentNetwork, 
        networkGaps
      );

      // Gerar sugestões baseadas em padrões
      const patternBasedSuggestions = this._generatePatternBasedSuggestions(
        currentNetwork,
        networkGaps
      );

      // Gerar sugestões baseadas em comunidades
      const communityBasedSuggestions = this._generateCommunityBasedSuggestions(
        currentNetwork,
        networkGaps
      );

      // Combinar todas as sugestões
      const allSuggestions = [
        ...similarityBasedSuggestions,
        ...patternBasedSuggestions,
        ...communityBasedSuggestions
      ];

      // Calcular pontuação final para cada sugestão
      allSuggestions.forEach(suggestion => {
        suggestion.finalScore = this._calculateSuggestionScore(suggestion, currentNetwork);
        
        if (includeReasons) {
          suggestion.reasons = this._generateSuggestionReasons(suggestion, currentNetwork);
        }
      });

      // Filtrar por confiança e diversificar
      const filteredSuggestions = allSuggestions
        .filter(s => s.confidence >= confidenceThreshold)
        .sort((a, b) => b.finalScore - a.finalScore);

      const diversifiedSuggestions = this._diversifySuggestions(
        filteredSuggestions, 
        diversityFactor, 
        maxSuggestions
      );

      return {
        success: true,
        data: {
          suggestions: diversifiedSuggestions,
          summary: {
            totalGenerated: allSuggestions.length,
            highConfidence: filteredSuggestions.length,
            selected: diversifiedSuggestions.length,
            avgConfidence: this._calculateAverageConfidence(diversifiedSuggestions)
          },
          networkAnalysis: {
            gaps: networkGaps,
            density: this._calculateNetworkDensity(currentNetwork),
            clustering: this._calculateNetworkClustering(currentNetwork)
          }
        }
      };

    } catch (error) {
      LoggerService.logEvent('error', '[IntelligentRelationshipMapper] Erro ao sugerir conexões', {
        error: error.message
      });
      return { success: false, message: error.message };
    }
  },

  // ==================== MÉTODOS PRIVADOS ====================

  /**
   * @private
   * @summary Calcula similaridade entre duas entidades
   */
  _calculateEntitySimilarity(entity1, entity2, weightFactors) {
    const factors = {};
    let totalScore = 0;
    let confidence = 0;

    // Similaridade geográfica
    if (entity1.location && entity2.location) {
      factors.geographic = this._calculateGeographicSimilarity(entity1.location, entity2.location);
      totalScore += factors.geographic * weightFactors.geographic;
      confidence += weightFactors.geographic;
    }

    // Similaridade temporal
    if (entity1.schedule && entity2.schedule) {
      factors.temporal = this._calculateTemporalSimilarity(entity1.schedule, entity2.schedule);
      totalScore += factors.temporal * weightFactors.temporal;
      confidence += weightFactors.temporal;
    }

    // Similaridade categórica
    if (entity1.categories && entity2.categories) {
      factors.categorical = this._calculateCategoricalSimilarity(entity1.categories, entity2.categories);
      totalScore += factors.categorical * weightFactors.categorical;
      confidence += weightFactors.categorical;
    }

    // Similaridade comportamental
    if (entity1.behavior && entity2.behavior) {
      factors.behavioral = this._calculateBehavioralSimilarity(entity1.behavior, entity2.behavior);
      totalScore += factors.behavioral * weightFactors.behavioral;
      confidence += weightFactors.behavioral;
    }

    return {
      score: confidence > 0 ? totalScore / confidence : 0,
      factors,
      confidence: confidence / Object.values(weightFactors).reduce((a, b) => a + b, 0)
    };
  },

  /**
   * @private
   * @summary Calcula similaridade geográfica entre duas localizações
   */
  _calculateGeographicSimilarity(location1, location2) {
    // Implementação simplificada - em produção usar fórmula de Haversine
    const distance = Math.sqrt(
      Math.pow(location1.lat - location2.lat, 2) + 
      Math.pow(location1.lng - location2.lng, 2)
    );
    
    // Normalizar distância para similaridade (0-1)
    const maxDistance = 0.1; // ~11km aproximadamente
    return Math.max(0, 1 - (distance / maxDistance));
  },

  /**
   * @private
   * @summary Calcula similaridade temporal entre horários
   */
  _calculateTemporalSimilarity(schedule1, schedule2) {
    let overlapScore = 0;
    let totalPeriods = 0;

    // Comparar cada dia da semana
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].forEach(day => {
      if (schedule1[day] && schedule2[day]) {
        const overlap = this._calculateTimeOverlap(schedule1[day], schedule2[day]);
        overlapScore += overlap;
        totalPeriods++;
      }
    });

    return totalPeriods > 0 ? overlapScore / totalPeriods : 0;
  },

  /**
   * @private
   * @summary Calcula sobreposição entre dois períodos de tempo
   */
  _calculateTimeOverlap(period1, period2) {
    const start1 = this._timeToMinutes(period1.start);
    const end1 = this._timeToMinutes(period1.end);
    const start2 = this._timeToMinutes(period2.start);
    const end2 = this._timeToMinutes(period2.end);

    const overlapStart = Math.max(start1, start2);
    const overlapEnd = Math.min(end1, end2);
    
    if (overlapStart >= overlapEnd) return 0;
    
    const overlapDuration = overlapEnd - overlapStart;
    const totalDuration = Math.max(end1, end2) - Math.min(start1, start2);
    
    return overlapDuration / totalDuration;
  },

  /**
   * @private
   * @summary Converte horário para minutos
   */
  _timeToMinutes(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  },

  /**
   * @private
   * @summary Calcula similaridade categórica
   */
  _calculateCategoricalSimilarity(categories1, categories2) {
    const set1 = new Set(categories1);
    const set2 = new Set(categories2);
    
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
  },

  /**
   * @private
   * @summary Determina tipo de relacionamento baseado na similaridade
   */
  _determineRelationshipType(entity1, entity2, similarity) {
    if (similarity.score > 0.8) return 'strong';
    if (similarity.score > 0.6) return 'moderate';
    if (similarity.score > 0.4) return 'weak';
    return 'potential';
  },

  /**
   * @private
   * @summary Calcula força do relacionamento
   */
  _calculateRelationshipStrength(similarity) {
    if (similarity.score > 0.8) return 'strong';
    if (similarity.score > 0.6) return 'moderate';
    return 'weak';
  },

  /**
   * @private
   * @summary Gera sugestões para o relacionamento
   */
  _generateRelationshipSuggestions(entity1, entity2, similarity) {
    const suggestions = [];

    // Sugestões baseadas nos fatores de similaridade
    Object.entries(similarity.factors).forEach(([factor, score]) => {
      if (score > 0.7) {
        switch (factor) {
          case 'geographic':
            suggestions.push('Considere coordenar atividades devido à proximidade geográfica');
            break;
          case 'temporal':
            suggestions.push('Horários similares permitem sincronização de atividades');
            break;
          case 'categorical':
            suggestions.push('Categorias em comum sugerem possível colaboração');
            break;
          case 'behavioral':
            suggestions.push('Padrões comportamentais similares indicam compatibilidade');
            break;
        }
      }
    });

    return suggestions;
  },

  /**
   * @private
   * @summary Descobre relacionamentos indiretos
   */
  _discoverIndirectRelationships(sourceEntity, directRelationships, allEntities, config) {
    const indirectRelationships = [];
    const maxHops = config.maxIndirectHops || 2;
    const minIndirectStrength = config.minIndirectStrength || 0.3;

    // Para cada relacionamento direto, buscar conexões de segundo nível
    directRelationships.forEach(directRel => {
      const intermediateEntity = directRel.target;
      
      // Buscar relacionamentos do intermediário
      const secondLevelRels = this.discoverApproximateRelationships(
        intermediateEntity,
        allEntities.filter(e => e.id !== sourceEntity.id && e.id !== intermediateEntity.id),
        { ...config, maxRelationships: 5 }
      );

      if (secondLevelRels.success) {
        secondLevelRels.data.direct.forEach(secondLevel => {
          const indirectStrength = directRel.similarity * secondLevel.similarity;
          
          if (indirectStrength >= minIndirectStrength) {
            indirectRelationships.push({
              target: secondLevel.target,
              path: [sourceEntity, intermediateEntity, secondLevel.target],
              strength: indirectStrength,
              hops: 2,
              confidence: Math.min(directRel.confidence, secondLevel.confidence)
            });
          }
        });
      }
    });

    return indirectRelationships;
  }
};

 // Registrar o serviço
if (typeof ServiceRegistry !== 'undefined') {
  ServiceRegistry.registerService({
    group: 'OPTIONAL_SERVICES',
    config: {
      name: 'IntelligentRelationshipMapper',
      service: function () { return IntelligentRelationshipMapper; },
      validator: function (s) { return s && typeof s.discoverApproximateRelationships === 'function'; },
      timeout: 2000,
      retries: 1
    },
    prepend: false
  });
}
