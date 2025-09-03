/**
 * @file PromptService.gs
 * @description Serviço integrado para gerenciar prompts de IA do sistema SIG-TE.
 * Inclui repositório de prompts e lógica de processamento.
 * @version 2.0.0
 */

const PROMPT_FRAMEWORK = {
  prompts: [
    // === Prompts Operacionais ===
    {
      id: 1,
      title: 'Adicionar Aluno Rapidamente',
      prompt: 'Adicionar aluno: {nome}, escola: {escola}, rota: {rota}.',
      category: 'Alunos',
      type: 'Operacional',
      keywords: ['adicionar', 'aluno', 'novo', 'cadastrar'],
      output: 'json'
    },
    {
      id: 2,
      title: 'Atualizar Status da Rota',
      prompt: 'Atualizar status da rota {id_rota} para {novo_status}.',
      category: 'Rotas',
      type: 'Operacional',
      keywords: ['atualizar', 'status', 'rota'],
      output: 'json'
    },
    {
      id: 3,
      title: 'Registrar Incidente',
      prompt: 'Registrar incidente na rota {id_rota}: {descricao_incidente}.',
      category: 'Incidentes',
      type: 'Operacional',
      keywords: ['incidente', 'registrar', 'problema'],
      output: 'json'
    },

    // === Prompts Analíticos ===
    {
      id: 10,
      title: 'Auditoria de Rota',
      prompt: 'Realize uma auditoria completa da rota {id_rota}, verificando a consistência dos dados dos alunos, capacidade do veículo, e frequência recente. Forneça um resumo com pontos de atenção.',
      category: 'Rotas',
      type: 'Analítico',
      keywords: ['auditoria', 'rota', 'verificar', 'consistência'],
      output: 'markdown'
    },
    {
      id: 11,
      title: 'Análise de Ocupação',
      prompt: 'Analise a ocupação de todas as rotas da escola {nome_escola} nos últimos 30 dias. Identifique rotas com subutilização (<60%) ou sobrecarga (>95%) e sugira otimizações.',
      category: 'Rotas',
      type: 'Analítico',
      keywords: ['ocupação', 'análise', 'rotas', 'escola', 'otimização'],
      output: 'markdown'
    },
    {
      id: 12,
      title: 'Previsão de Demanda para Escola',
      prompt: 'Gere um relatório preditivo de demanda e capacidade para a escola {nome_escola}, considerando dados históricos, novas matrículas e a regra do acompanhante. Forneça recomendações de alocação de recursos.',
      category: 'Escolas',
      type: 'Analítico',
      keywords: ['previsão', 'demanda', 'escola', 'relatório'],
      output: 'markdown'
    },
    {
      id: 13,
      title: 'Causa Raiz de Problemas na Rota',
      prompt: 'Investigar a causa raiz de problemas recorrentes na rota {id_rota}, analisando dados de incidentes, frequência e feedback dos monitores.',
      category: 'Rotas',
      type: 'Analítico',
      keywords: ['causa raiz', 'problemas', 'rota', 'investigar'],
      output: 'markdown'
    },

    // === Prompts de Geração ===
    {
      id: 20,
      title: 'Gerar Comunicado para Pais',
      prompt: 'Escreva um comunicado para os pais dos alunos da rota {id_rota} sobre a seguinte situação: {descricao_situacao}. Use um tom claro e objetivo.',
      category: 'Comunicação',
      type: 'Geração',
      keywords: ['comunicado', 'pais', 'aviso', 'escrever'],
      output: 'text'
    }
  ]
};

/**
 * @namespace PromptService
 * @description Encapsula a lógica para interagir com os prompts integrados.
 */
if (typeof globalThis.PromptService === 'undefined') {
  globalThis.PromptService = (function() {

  /**
   * Retorna todos os prompts disponíveis no framework.
   * Útil para funcionalidades como a paleta de comandos.
   *
   * @returns {Array<Object>} Uma lista de todos os objetos de prompt.
   */
  function getAllPrompts() {
    try {
      if (!PROMPT_FRAMEWORK || !PROMPT_FRAMEWORK.prompts) {
        throw new Error('Repositório de prompts não está definido ou está malformado.');
      }
      return PROMPT_FRAMEWORK.prompts;
    } catch (error) {
      LoggerService.logEvent('error', `[PromptService] Falha ao buscar todos os prompts: ${error.message}`);
      return [];
    }
  }

  /**
   * Retorna prompts contextuais com base em uma categoria (seção do sistema).
   * Mapeia categorias mais genéricas para as categorias do framework.
   *
   * @param {string} category - A categoria ou seção atual (ex: 'Rotas', 'Alunos').
   * @returns {Array<Object>} Uma lista de prompts filtrados pela categoria.
   */
  function getContextualPrompts(category) {
    try {
      const allPrompts = getAllPrompts();
      if (!category) {
        // Retorna prompts genéricos ou de 'Boas-vindas' se nenhuma categoria for fornecida
        return allPrompts.filter(p => p.category === 'Geral' || !p.category);
      }

      // O frontend pode enviar nomes de seção como 'gerenciamento-rotas'. Normalizamos para 'Rotas'.
      const normalizedCategory = _normalizeCategory(category);

      const filteredPrompts = allPrompts.filter(p => _normalizeCategory(p.category) === normalizedCategory);
      
      LoggerService.logEvent('info', `[PromptService] Fornecendo ${filteredPrompts.length} prompts para a categoria '${normalizedCategory}'.`);
      return filteredPrompts;

    } catch (error) {
      LoggerService.logEvent('error', `[PromptService] Falha ao buscar prompts para a categoria '${category}': ${error.message}`);
      return [];
    }
  }

  /**
   * Normaliza o nome da categoria para correspondência.
   * Converte 'gerenciamento-rotas' para 'Rotas', por exemplo.
   * @private
   */
  function _normalizeCategory(categoryName) {
    if (!categoryName) return '';
    const lowerCaseName = categoryName.toLowerCase();
    if (lowerCaseName.includes('rota')) return 'rotas';
    if (lowerCaseName.includes('aluno')) return 'alunos';
    if (lowerCaseName.includes('escola')) return 'escolas';
    if (lowerCaseName.includes('incidente')) return 'incidentes';
    if (lowerCaseName.includes('comunicacao')) return 'comunicação';
    // Capitaliza a primeira letra para correspondência exata se não houver regra
    return categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase();
  }


  // Expor as funções públicas
  return {
    getAllPrompts: getAllPrompts,
    getContextualPrompts: getContextualPrompts
  };

})();
  // Se já existir, apenas registra que não redeclaramos
} else {
  Logger.log('PromptService já definida - pulando redeclaração');
}

// --- Funções Expostas para o Frontend --- //

/**
 * Função global para ser chamada pelo `google.script.run` a partir do frontend.
 * @param {string} category A seção do sistema para a qual obter prompts.
 * @returns {Array<Object>} A lista de prompts contextuais.
 */
function getContextualPrompts(category) {
  return PromptService.getContextualPrompts(category);
}

/**
 * Função global para obter todos os prompts, para a paleta de comandos.
 * @returns {Array<Object>} A lista completa de prompts.
 */
function getAllPrompts() {
  return PromptService.getAllPrompts();
}
