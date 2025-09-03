/**
 * @file UnifiedValidationService.gs
 * @description Serviço unificado para validação de dados em todo o sistema SIG-TE.
 *              Este serviço substitui ValidationService.gs e ValidationEnhancementService.gs,
 *              centralizando a lógica de validação e consumindo as regras do Config.gs.
 * @version 1.0.0
 * @date 2024-07-30
 */

const UnifiedValidationService = (() => {
    const V_RULES = getConfig('VALIDATION_RULES');
    const B_RULES = getConfig('BUSINESS_RULES');

    /**
     * Valida um objeto de dados com base nas regras de uma entidade específica.
     * @param {string} entityName - O nome da entidade (ex: 'Aluno', 'Rota').
     * @param {object} data - O objeto de dados a ser validado.
     * @returns {{isValid: boolean, errors: object}} - Resultado da validação.
     */
    const validate = (entityName, data) => {
        const rules = V_RULES[entityName];
        if (!rules) {
            LoggerService.log('error', `Regras de validação não encontradas para a entidade: ${entityName}`);
            return { isValid: false, errors: { system: `Regras de validação para '${entityName}' não configuradas.` } };
        }

        let errors = {};

        for (const field in rules) {
            const fieldRules = rules[field];
            const value = data[field];

            if (fieldRules.required && (value === undefined || value === null || value === '')) {
                errors[field] = fieldRules.message || 'Este campo é obrigatório.';
                continue;
            }

            // Pula validações adicionais se o campo não é obrigatório e está vazio
            if (!fieldRules.required && (value === undefined || value === null || value === '')) {
                continue;
            }

            if (fieldRules.minLength && value.length < fieldRules.minLength) {
                errors[field] = fieldRules.message || `O campo deve ter no mínimo ${fieldRules.minLength} caracteres.`;
            }

            if (fieldRules.type) {
                const typeError = validateType(value, fieldRules.type);
                if (typeError) {
                    errors[field] = fieldRules.message || typeError;
                }
            }

            if (fieldRules.regex && !fieldRules.regex.test(value)) {
                errors[field] = fieldRules.message || 'Formato inválido.';
            }

            if (fieldRules.after && data[fieldRules.after] && value <= data[fieldRules.after]) {
                errors[field] = fieldRules.message || `Este campo deve ser posterior a ${fieldRules.after}.`;
            }
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors: errors
        };
    };

    /**
     * Valida o tipo de um valor.
     * @param {*} value - O valor a ser validado.
     * @param {string} type - O tipo esperado (ex: 'date', 'email', 'cpf', 'phone', 'year', 'integer').
     * @returns {string|null} - Mensagem de erro ou null se válido.
     */
    const validateType = (value, type) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^\(?\d{2}\)?\s?(\d{4,5}-?\d{4})$/;

        switch (type) {
            case 'date':
                if (isNaN(new Date(value).getTime())) return 'Data inválida.';
                break;
            case 'email':
                if (!emailRegex.test(value)) return 'Email inválido.';
                break;
            case 'cpf':
                if (!validateCPF(value)) return 'CPF inválido.';
                break;
            case 'phone':
                if (!phoneRegex.test(value)) return 'Telefone inválido.';
                break;
            case 'year':
                const year = parseInt(value, 10);
                if (isNaN(year) || year < 1900 || year > new Date().getFullYear() + 1) return 'Ano inválido.';
                break;
            case 'integer':
                if (!Number.isInteger(Number(value))) return 'Deve ser um número inteiro.';
                break;
            default:
                return `Tipo de validação desconhecido: ${type}`;
        }
        return null;
    };

    /**
     * Valida um número de CPF.
     * @param {string} cpf - O CPF a ser validado.
     * @returns {boolean} - True se o CPF for válido.
     */
    const validateCPF = (cpf) => {
        // Implementação da validação de CPF
        // (Pode ser uma implementação mais robusta)
        const cpfRegex = /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/;
        return cpfRegex.test(cpf);
    };

    // Expor a interface pública do serviço
    return {
        validate
    };
})();
