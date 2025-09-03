/**
 * @file SmartUIComponents.gs
 * @description Componentes de interface inteligentes para melhorar relações aproximadas e UX no SIG-TE
 * @version 1.0.0
 */

/**
 * @namespace SmartUIComponents
 * @description Componentes de UI que se adaptam e sugerem ações baseadas em contexto
 */
const SmartUIComponents = {

  /**
   * @summary Gera HTML para autocomplete inteligente com sugestões contextuais
   * @param {string} fieldId - ID do campo
   * @param {Object} config - Configuração do autocomplete
   * @returns {string} HTML do componente
   */
  createSmartAutocomplete(fieldId, config) {
    const {
      placeholder = 'Digite para buscar...',
      entityType = 'generic',
      contextualSuggestions = true,
      fuzzySearch = true,
      maxSuggestions = 8
    } = config;

    return `
      <div class="smart-autocomplete-container" data-field-id="${fieldId}">
        <div class="input-wrapper">
          <input 
            type="text" 
            id="${fieldId}"
            class="smart-autocomplete-input"
            placeholder="${placeholder}"
            autocomplete="off"
            data-entity-type="${entityType}"
            data-fuzzy-search="${fuzzySearch}"
            data-max-suggestions="${maxSuggestions}"
          />
          <i class="fas fa-search input-icon"></i>
          <div class="loading-indicator" style="display: none;">
            <i class="fas fa-spinner fa-spin"></i>
          </div>
        </div>
        
        <div class="suggestions-dropdown" style="display: none;">
          <div class="suggestions-header">
            <span class="suggestions-title">Sugestões</span>
            <span class="suggestions-count">0 encontrados</span>
          </div>
          
          <div class="suggestions-list"></div>
          
          ${contextualSuggestions ? `
          <div class="contextual-suggestions">
            <div class="section-title">
              <i class="fas fa-lightbulb"></i>
              Sugestões Inteligentes
            </div>
            <div class="contextual-list"></div>
          </div>
          ` : ''}
          
          <div class="suggestions-footer">
            <small class="text-muted">
              Use ↑↓ para navegar, Enter para selecionar
            </small>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * @summary Cria componente de relacionamentos visuais
   * @param {string} containerId - ID do container
   * @param {Object} relationshipData - Dados dos relacionamentos
   * @returns {string} HTML do componente
   */
  createRelationshipVisualizer(containerId, relationshipData) {
    const { entities, connections, centerEntity } = relationshipData;

    return `
      <div class="relationship-visualizer" id="${containerId}">
        <div class="visualizer-header">
          <h4 class="visualizer-title">
            <i class="fas fa-project-diagram"></i>
            Relacionamentos de ${centerEntity.name}
          </h4>
          <div class="visualizer-controls">
            <button class="btn-icon" onclick="SmartUIComponents.expandRelationships('${containerId}')">
              <i class="fas fa-expand-arrows-alt"></i>
            </button>
            <button class="btn-icon" onclick="SmartUIComponents.resetView('${containerId}')">
              <i class="fas fa-redo"></i>
            </button>
          </div>
        </div>
        
        <div class="relationship-canvas" data-entities='${JSON.stringify(entities)}' data-connections='${JSON.stringify(connections)}'>
          <svg class="relationship-svg" width="100%" height="400">
            <!-- Relacionamentos serão renderizados aqui via JavaScript -->
          </svg>
        </div>
        
        <div class="relationship-legend">
          <div class="legend-item">
            <div class="legend-color primary"></div>
            <span>Relacionamento Direto</span>
          </div>
          <div class="legend-item">
            <div class="legend-color secondary"></div>
            <span>Relacionamento Indireto</span>
          </div>
          <div class="legend-item">
            <div class="legend-color suggested"></div>
            <span>Sugestão de Conexão</span>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * @summary Gera painel de ações contextuais inteligentes
   * @param {Object} context - Contexto atual
   * @param {Array} suggestedActions - Ações sugeridas
   * @returns {string} HTML do painel
   */
  createSmartActionPanel(context, suggestedActions) {
    const actionsHtml = suggestedActions.map(action => `
      <div class="smart-action-card ${action.priority}" data-action="${action.action}">
        <div class="action-icon">
          <i class="${action.icon || 'fas fa-cog'}"></i>
        </div>
        <div class="action-content">
          <h5 class="action-title">${action.label}</h5>
          <p class="action-description">${action.description}</p>
          ${action.shortcut ? `<small class="action-shortcut">${action.shortcut}</small>` : ''}
        </div>
        <div class="action-controls">
          <button class="btn-primary btn-sm" onclick="SmartUIComponents.executeAction('${action.action}', ${JSON.stringify(context).replace(/"/g, '&quot;')})">
            Executar
          </button>
          ${action.learnMore ? `
          <button class="btn-link btn-sm" onclick="SmartUIComponents.showActionHelp('${action.action}')">
            <i class="fas fa-question-circle"></i>
          </button>
          ` : ''}
        </div>
      </div>
    `).join('');

    return `
      <div class="smart-action-panel">
        <div class="panel-header">
          <h4 class="panel-title">
            <i class="fas fa-magic"></i>
            Ações Sugeridas
          </h4>
          <button class="btn-icon" onclick="SmartUIComponents.refreshSuggestions()">
            <i class="fas fa-sync-alt"></i>
          </button>
        </div>
        
        <div class="actions-container">
          ${actionsHtml}
        </div>
        
        <div class="panel-footer">
          <small class="text-muted">
            Sugestões baseadas no contexto atual e padrões de uso
          </small>
        </div>
      </div>
    `;
  },

  /**
   * @summary Cria componente de filtros inteligentes
   * @param {Array} smartFilters - Filtros sugeridos
   * @param {Object} currentFilters - Filtros ativos
   * @returns {string} HTML dos filtros
   */
  createSmartFilters(smartFilters, currentFilters = {}) {
    const filtersHtml = smartFilters.map(filter => {
      const isActive = currentFilters[filter.type] === filter.value;
      
      return `
        <div class="smart-filter ${isActive ? 'active' : ''}" data-filter-type="${filter.type}" data-filter-value="${filter.value}">
          <div class="filter-content">
            <span class="filter-label">${filter.label}</span>
            <small class="filter-description">${filter.description}</small>
          </div>
          <div class="filter-controls">
            <button class="filter-toggle ${isActive ? 'active' : ''}" 
                    onclick="SmartUIComponents.toggleFilter('${filter.type}', '${filter.value}')">
              <i class="fas ${isActive ? 'fa-check' : 'fa-plus'}"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="smart-filters-container">
        <div class="filters-header">
          <h5 class="filters-title">
            <i class="fas fa-filter"></i>
            Filtros Inteligentes
          </h5>
          <button class="btn-link btn-sm" onclick="SmartUIComponents.clearAllFilters()">
            Limpar Todos
          </button>
        </div>
        
        <div class="filters-list">
          ${filtersHtml}
        </div>
        
        <div class="active-filters-summary" style="display: ${Object.keys(currentFilters).length > 0 ? 'block' : 'none'}">
          <strong>Filtros Ativos:</strong>
          <div class="active-filters-tags">
            ${Object.entries(currentFilters).map(([type, value]) => `
              <span class="filter-tag">
                ${this._getFilterLabel(type, value)}
                <i class="fas fa-times" onclick="SmartUIComponents.removeFilter('${type}')"></i>
              </span>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  /**
   * @summary Gera componente de feedback contextual
   * @param {Object} feedback - Dados do feedback
   * @returns {string} HTML do feedback
   */
  createContextualFeedback(feedback) {
    const { type, message, suggestions, nextSteps, relatedActions, learningTips } = feedback;
    
    const iconMap = {
      success: 'fas fa-check-circle',
      error: 'fas fa-exclamation-circle',
      warning: 'fas fa-exclamation-triangle',
      info: 'fas fa-info-circle'
    };

    return `
      <div class="contextual-feedback ${type}">
        <div class="feedback-header">
          <i class="${iconMap[type]}"></i>
          <span class="feedback-message">${message}</span>
        </div>
        
        ${suggestions && suggestions.length > 0 ? `
        <div class="feedback-section">
          <h6 class="section-title">Sugestões:</h6>
          <ul class="suggestions-list">
            ${suggestions.map(suggestion => `
              <li class="suggestion-item">
                <i class="fas fa-lightbulb"></i>
                ${suggestion}
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}
        
        ${nextSteps && nextSteps.length > 0 ? `
        <div class="feedback-section">
          <h6 class="section-title">Próximos Passos:</h6>
          <div class="next-steps">
            ${nextSteps.map((step, index) => `
              <div class="step-item">
                <span class="step-number">${index + 1}</span>
                <span class="step-text">${step}</span>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}
        
        ${relatedActions && relatedActions.length > 0 ? `
        <div class="feedback-section">
          <h6 class="section-title">Ações Relacionadas:</h6>
          <div class="related-actions">
            ${relatedActions.map(action => `
              <button class="btn-outline btn-sm" onclick="SmartUIComponents.executeRelatedAction('${action.id}')">
                <i class="${action.icon}"></i>
                ${action.label}
              </button>
            `).join('')}
          </div>
        </div>
        ` : ''}
        
        ${learningTips && learningTips.length > 0 ? `
        <div class="feedback-section learning-tips">
          <h6 class="section-title">
            <i class="fas fa-graduation-cap"></i>
            Dicas de Uso:
          </h6>
          <div class="tips-list">
            ${learningTips.map(tip => `
              <div class="tip-item">
                <i class="fas fa-arrow-right"></i>
                ${tip}
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}
      </div>
    `;
  },

  /**
   * @summary Cria componente de busca inteligente
   * @param {string} searchId - ID do componente de busca
   * @param {Object} config - Configuração da busca
   * @returns {string} HTML da busca inteligente
   */
  createIntelligentSearch(searchId, config) {
    const {
      placeholder = 'Busca inteligente...',
      showFilters = true,
      showSuggestions = true,
      recentSearches = true
    } = config;

    return `
      <div class="intelligent-search-container" id="${searchId}">
        <div class="search-input-wrapper">
          <div class="search-input-container">
            <i class="fas fa-search search-icon"></i>
            <input 
              type="text" 
              class="intelligent-search-input"
              placeholder="${placeholder}"
              autocomplete="off"
            />
            <button class="search-clear-btn" style="display: none;">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          ${showFilters ? `
          <button class="search-filters-toggle" onclick="SmartUIComponents.toggleSearchFilters('${searchId}')">
            <i class="fas fa-sliders-h"></i>
            Filtros
          </button>
          ` : ''}
        </div>
        
        <div class="search-results-container" style="display: none;">
          <div class="results-header">
            <span class="results-count">0 resultados</span>
            <div class="results-controls">
              <button class="btn-icon" onclick="SmartUIComponents.exportSearchResults('${searchId}')">
                <i class="fas fa-download"></i>
              </button>
            </div>
          </div>
          
          <div class="results-tabs">
            <button class="results-tab active" data-tab="all">Todos</button>
            <button class="results-tab" data-tab="exact">Exatos</button>
            <button class="results-tab" data-tab="approximate">Aproximados</button>
            <button class="results-tab" data-tab="related">Relacionados</button>
          </div>
          
          <div class="results-content">
            <div class="results-list" data-tab-content="all"></div>
            <div class="results-list" data-tab-content="exact" style="display: none;"></div>
            <div class="results-list" data-tab-content="approximate" style="display: none;"></div>
            <div class="results-list" data-tab-content="related" style="display: none;"></div>
          </div>
        </div>
        
        ${showSuggestions ? `
        <div class="search-suggestions" style="display: none;">
          <div class="suggestions-header">
            <span class="suggestions-title">Você quis dizer:</span>
          </div>
          <div class="suggestions-list"></div>
        </div>
        ` : ''}
        
        ${recentSearches ? `
        <div class="recent-searches" style="display: none;">
          <div class="recent-header">
            <span class="recent-title">Buscas Recentes:</span>
            <button class="btn-link btn-sm" onclick="SmartUIComponents.clearRecentSearches('${searchId}')">
              Limpar
            </button>
          </div>
          <div class="recent-list"></div>
        </div>
        ` : ''}
      </div>
    `;
  },

  // ==================== MÉTODOS DE INTERAÇÃO ====================

  /**
   * @summary Executa uma ação sugerida
   * @param {string} actionId - ID da ação
   * @param {Object} context - Contexto da ação
   */
  executeAction(actionId, context) {
    try {
      // Log da ação
      LoggerService.logEvent('info', '[SmartUIComponents] Executando ação sugerida', {
        actionId,
        context
      });

      // Executar ação baseada no ID
      switch (actionId) {
        case 'check_attendance':
          this._executeAttendanceCheck(context);
          break;
        case 'view_route':
          this._executeViewRoute(context);
          break;
        case 'add_contact':
          this._executeAddContact(context);
          break;
        case 'optimize_route':
          this._executeRouteOptimization(context);
          break;
        case 'contact_guardian':
          this._executeContactGuardian(context);
          break;
        default:
          console.warn(`Ação não reconhecida: ${actionId}`);
      }

    } catch (error) {
      LoggerService.logEvent('error', '[SmartUIComponents] Erro ao executar ação', {
        actionId,
        error: error.message
      });
    }
  },

  /**
   * @summary Alterna filtro inteligente
   * @param {string} filterType - Tipo do filtro
   * @param {string} filterValue - Valor do filtro
   */
  toggleFilter(filterType, filterValue) {
    try {
      const currentFilters = this._getCurrentFilters();
      
      if (currentFilters[filterType] === filterValue) {
        delete currentFilters[filterType];
      } else {
        currentFilters[filterType] = filterValue;
      }
      
      this._applyFilters(currentFilters);
      this._updateFilterUI(currentFilters);

    } catch (error) {
      LoggerService.logEvent('error', '[SmartUIComponents] Erro ao alternar filtro', {
        filterType,
        filterValue,
        error: error.message
      });
    }
  },

  /**
   * @summary Atualiza sugestões baseadas no contexto
   */
  refreshSuggestions() {
    try {
      const currentContext = this._getCurrentContext();
      const suggestions = UXEnhancementService.generateSmartSuggestions(
        currentContext.entityType,
        currentContext.data,
        currentContext.userContext
      );

      if (suggestions.success) {
        this._updateSuggestionsUI(suggestions.data);
      }

    } catch (error) {
      LoggerService.logEvent('error', '[SmartUIComponents] Erro ao atualizar sugestões', {
        error: error.message
      });
    }
  },

  // ==================== MÉTODOS PRIVADOS ====================

  /**
   * @private
   * @summary Obtém o contexto atual da interface
   */
  _getCurrentContext() {
    return {
      entityType: document.body.getAttribute('data-current-entity') || 'generic',
      data: JSON.parse(document.body.getAttribute('data-current-data') || '{}'),
      userContext: JSON.parse(document.body.getAttribute('data-user-context') || '{}')
    };
  },

  /**
   * @private
   * @summary Obtém filtros ativos
   */
  _getCurrentFilters() {
    const filtersData = sessionStorage.getItem('smartFilters');
    return filtersData ? JSON.parse(filtersData) : {};
  },

  /**
   * @private
   * @summary Aplica filtros aos dados
   */
  _applyFilters(filters) {
    // Implementar lógica de aplicação de filtros
    sessionStorage.setItem('smartFilters', JSON.stringify(filters));
    
    // Disparar evento para atualizar a interface
    document.dispatchEvent(new CustomEvent('filtersChanged', {
      detail: { filters }
    }));
  },

  /**
   * @private
   * @summary Atualiza interface dos filtros
   */
  _updateFilterUI(filters) {
    // Atualizar botões de filtro
    document.querySelectorAll('.smart-filter').forEach(filterEl => {
      const filterType = filterEl.getAttribute('data-filter-type');
      const filterValue = filterEl.getAttribute('data-filter-value');
      const isActive = filters[filterType] === filterValue;
      
      filterEl.classList.toggle('active', isActive);
      
      const toggleBtn = filterEl.querySelector('.filter-toggle');
      toggleBtn.classList.toggle('active', isActive);
      toggleBtn.querySelector('i').className = `fas ${isActive ? 'fa-check' : 'fa-plus'}`;
    });

    // Atualizar resumo de filtros ativos
    const summaryEl = document.querySelector('.active-filters-summary');
    if (summaryEl) {
      const hasActiveFilters = Object.keys(filters).length > 0;
      summaryEl.style.display = hasActiveFilters ? 'block' : 'none';
      
      if (hasActiveFilters) {
        const tagsContainer = summaryEl.querySelector('.active-filters-tags');
        tagsContainer.innerHTML = Object.entries(filters).map(([type, value]) => `
          <span class="filter-tag">
            ${this._getFilterLabel(type, value)}
            <i class="fas fa-times" onclick="SmartUIComponents.removeFilter('${type}')"></i>
          </span>
        `).join('');
      }
    }
  },

  /**
   * @private
   * @summary Obtém label do filtro
   */
  _getFilterLabel(type, value) {
    const labelMap = {
      frequency_range: `Frequência: ${value}`,
      region: `Região: ${value}`,
      school: `Escola: ${value}`,
      route: `Rota: ${value}`
    };
    
    return labelMap[type] || `${type}: ${value}`;
  }
};

// Registrar o serviço
if (typeof ServiceRegistry !== 'undefined') {
  ServiceRegistry.registerService({
    group: 'OPTIONAL_SERVICES',
    config: {
      name: 'SmartUIComponents',
      service: function() { return typeof SmartUIComponents !== 'undefined' ? SmartUIComponents : null; },
      validator: function(s) { return s && typeof s.createSmartAutocomplete === 'function'; },
      timeout: 2000,
      retries: 1
    }
  });
}
