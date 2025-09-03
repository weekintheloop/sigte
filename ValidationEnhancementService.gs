/**
 * @file ValidationEnhancementService.gs
 * @description Serviço aprimorado para validação de formulários e mensagens detalhadas
 */

const ValidationEnhancementService = (function() {
  
  /**
   * Configurações de validação para cada tipo de formulário
   */
  const VALIDATION_RULES = {
    ALUNO: {
      required: ['Nome_Aluno', 'RA', 'CPF_Aluno', 'Data_Nascimento', 'Endereco_Aluno'],
      patterns: {
        CPF_Aluno: /^\d{3}\.\d{3}\.\d{3}-\d{2}$/,
        RA: /^\d{6,10}$/,
        Email_Responsavel: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      },
      messages: {
        Nome_Aluno: 'Nome do aluno é obrigatório',
        RA: 'RA deve conter entre 6 e 10 dígitos',
        CPF_Aluno: 'CPF deve estar no formato XXX.XXX.XXX-XX',
        Data_Nascimento: 'Data de nascimento é obrigatória',
        Endereco_Aluno: 'Endereço do aluno é obrigatório',
        Email_Responsavel: 'Email deve ter um formato válido'
      }
    },
    ROTA: {
      required: ['Nome_Rota', 'Horario_Saida', 'Horario_Chegada', 'ID_Onibus'],
      patterns: {
        Horario_Saida: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
        Horario_Chegada: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
      },
      messages: {
        Nome_Rota: 'Nome da rota é obrigatório',
        Horario_Saida: 'Horário de saída deve estar no formato HH:MM',
        Horario_Chegada: 'Horário de chegada deve estar no formato HH:MM',
        ID_Onibus: 'Seleção do ônibus é obrigatória'
      }
    },
    VEICULO: {
      required: ['Placa', 'Modelo', 'Ano', 'Capacidade'],
      patterns: {
        Placa: /^[A-Z]{3}-?\d{4}$|^[A-Z]{3}\d[A-Z]\d{2}$/,
        Ano: /^\d{4}$/,
        Capacidade: /^\d+$/
      },
      messages: {
        Placa: 'Placa deve estar no formato ABC-1234 ou ABC1D23',
        Modelo: 'Modelo do veículo é obrigatório',
        Ano: 'Ano deve conter 4 dígitos',
        Capacidade: 'Capacidade deve ser um número válido'
      }
    },
    PESSOAL: {
      required: ['Nome', 'CPF', 'Cargo', 'Telefone'],
      patterns: {
        CPF: /^\d{3}\.\d{3}\.\d{3}-\d{2}$/,
        Telefone: /^\(\d{2}\)\s\d{4,5}-\d{4}$/,
        Email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      },
      messages: {
        Nome: 'Nome é obrigatório',
        CPF: 'CPF deve estar no formato XXX.XXX.XXX-XX',
        Cargo: 'Cargo é obrigatório',
        Telefone: 'Telefone deve estar no formato (XX) XXXXX-XXXX',
        Email: 'Email deve ter um formato válido'
      }
    }
  };

  /**
   * Valida os dados de um formulário
   * @param {Object} data - Dados do formulário
   * @param {string} entityType - Tipo da entidade (ALUNO, ROTA, etc.)
   * @returns {Object} Resultado da validação
   */
  function validateFormData(data, entityType) {
    const rules = VALIDATION_RULES[entityType];
    if (!rules) {
      return {
        success: false,
        message: 'Tipo de entidade não reconhecido',
        errors: []
      };
    }

    const errors = [];
    const warnings = [];

    // Validar campos obrigatórios
    rules.required.forEach(field => {
      if (!data[field] || data[field].toString().trim() === '') {
        errors.push({
          field: field,
          message: rules.messages[field] || `Campo ${field} é obrigatório`
        });
      }
    });

    // Validar padrões (regex)
    Object.keys(rules.patterns).forEach(field => {
      if (data[field] && !rules.patterns[field].test(data[field])) {
        errors.push({
          field: field,
          message: rules.messages[field] || `Formato inválido para ${field}`
        });
      }
    });

    // Validações específicas por tipo
    switch (entityType) {
      case 'ALUNO':
        if (data.Data_Nascimento) {
          const birthDate = new Date(data.Data_Nascimento);
          const today = new Date();
          const age = today.getFullYear() - birthDate.getFullYear();
          
          if (age < 3 || age > 18) {
            warnings.push({
              field: 'Data_Nascimento',
              message: 'Idade fora da faixa típica para transporte escolar (3-18 anos)'
            });
          }
        }
        break;
        
      case 'ROTA':
        if (data.Horario_Saida && data.Horario_Chegada) {
          const saida = new Date(`2000-01-01 ${data.Horario_Saida}`);
          const chegada = new Date(`2000-01-01 ${data.Horario_Chegada}`);
          
          if (chegada <= saida) {
            errors.push({
              field: 'Horario_Chegada',
              message: 'Horário de chegada deve ser posterior ao horário de saída'
            });
          }
        }
        break;
        
      case 'VEICULO':
        if (data.Ano) {
          const currentYear = new Date().getFullYear();
          const vehicleYear = parseInt(data.Ano);
          
          if (vehicleYear > currentYear + 1) {
            errors.push({
              field: 'Ano',
              message: 'Ano do veículo não pode ser futuro'
            });
          } else if (vehicleYear < 1990) {
            warnings.push({
              field: 'Ano',
              message: 'Veículo muito antigo - verificar condições de segurança'
            });
          }
        }
        break;
    }

    return {
      success: errors.length === 0,
      message: errors.length === 0 ? 
        'Dados validados com sucesso' : 
        `${errors.length} erro(s) encontrado(s)`,
      errors: errors,
      warnings: warnings
    };
  }

  /**
   * Gera mensagem de sucesso personalizada
   * @param {string} entityType - Tipo da entidade
   * @param {string} operation - Operação realizada (create, update, delete)
   * @param {Object} data - Dados processados
   * @returns {string} Mensagem de sucesso
   */
  function generateSuccessMessage(entityType, operation, data) {
    const entityNames = {
      ALUNO: 'aluno',
      ROTA: 'rota',
      VEICULO: 'veículo',
      PESSOAL: 'funcionário'
    };

    const operationNames = {
      create: 'cadastrado',
      update: 'atualizado',
      delete: 'removido'
    };

    const entityName = entityNames[entityType] || 'registro';
    const operationName = operationNames[operation] || 'processado';

    let identifier = '';
    switch (entityType) {
      case 'ALUNO':
        identifier = data.Nome_Aluno ? ` "${data.Nome_Aluno}"` : '';
        break;
      case 'ROTA':
        identifier = data.Nome_Rota ? ` "${data.Nome_Rota}"` : '';
        break;
      case 'VEICULO':
        identifier = data.Placa ? ` (${data.Placa})` : '';
        break;
      case 'PESSOAL':
        identifier = data.Nome ? ` "${data.Nome}"` : '';
        break;
    }

    return `${entityName.charAt(0).toUpperCase() + entityName.slice(1)}${identifier} ${operationName} com sucesso!`;
  }

  /**
   * Gera mensagem de erro detalhada
   * @param {string} entityType - Tipo da entidade
   * @param {string} operation - Operação que falhou
   * @param {Error} error - Erro ocorrido
   * @returns {string} Mensagem de erro
   */
  function generateErrorMessage(entityType, operation, error) {
    const entityNames = {
      ALUNO: 'aluno',
      ROTA: 'rota',
      VEICULO: 'veículo',
      PESSOAL: 'funcionário'
    };

    const operationNames = {
      create: 'cadastrar',
      update: 'atualizar',
      delete: 'remover'
    };

    const entityName = entityNames[entityType] || 'registro';
    const operationName = operationNames[operation] || 'processar';

    let specificMessage = '';
    if (error.message.includes('duplicate')) {
      specificMessage = ' - Registro já existe no sistema';
    } else if (error.message.includes('permission')) {
      specificMessage = ' - Sem permissão para realizar esta operação';
    } else if (error.message.includes('network')) {
      specificMessage = ' - Problema de conexão';
    }

    return `Erro ao ${operationName} ${entityName}${specificMessage}. Tente novamente.`;
  }

  // API pública
  return {
    validateFormData: validateFormData,
    generateSuccessMessage: generateSuccessMessage,
    generateErrorMessage: generateErrorMessage,
    VALIDATION_RULES: VALIDATION_RULES
  };
})();

// Funções globais para acesso do frontend
function validateFormData(data, entityType) {
  return ValidationEnhancementService.validateFormData(data, entityType);
}

function generateSuccessMessage(entityType, operation, data) {
  return ValidationEnhancementService.generateSuccessMessage(entityType, operation, data);
}

function generateErrorMessage(entityType, operation, error) {
  return ValidationEnhancementService.generateErrorMessage(entityType, operation, error);
}
