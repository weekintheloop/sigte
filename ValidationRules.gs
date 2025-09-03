/**
 * @file ValidationRules.gs
 * @description Central repository for all client-side form validation rules in the SIG-TE system.
 * This object is intended to be included in the main HTML file before the main script.
 */

const SIGTEValidationRules = {
  /**
   * Validation rules for the Extracurricular Activity form.
   */
  atividadeextracurricular: {
    rules: {
      Nome_Solicitante: { required: true, minlength: 3 },
      Email_Solicitante: { required: true, email: true },
      Telefone_Solicitante: { required: true, phone: true },
      Nome_Atividade: { required: true, minlength: 5 },
      Tipo_Atividade: { required: true },
      Descricao_Atividade: { required: true, minlength: 20 },
      Objetivo_Atividade: { required: true, minlength: 20 },
      Data_Atividade: { required: true, date: true },
      Horario_Inicio: { required: true, time: true },
      Horario_Fim: { required: true, time: true },
      Endereco_Destino: { required: true, minlength: 10 },
      Link_Itinerario: { required: false, url: true },
      Qtd_Estudantes: { required: true, number: true, min: 1 },
      Qtd_Professores: { required: true, number: true, min: 1 },
      Tipo_Transporte: { required: true },
      Veiculos_Necessarios: {
        required: {
          depends: function(element) {
            return document.getElementById('Tipo_Transporte')?.value === 'Ônibus';
          }
        },
        number: true,
        min: 1
      }
    },
    messages: {
      Nome_Solicitante: 'Por favor, informe o nome do solicitante.',
      Email_Solicitante: 'Por favor, informe um email válido.',
      Telefone_Solicitante: 'Por favor, informe um telefone válido.',
      Nome_Atividade: 'O nome da atividade deve ter pelo menos 5 caracteres.',
      Tipo_Atividade: 'Selecione o tipo da atividade.',
      Descricao_Atividade: 'A descrição deve ter pelo menos 20 caracteres.',
      Objetivo_Atividade: 'O objetivo deve ter pelo menos 20 caracteres.',
      Data_Atividade: 'Informe uma data válida.',
      Horario_Inicio: 'Informe um horário de início válido.',
      Horario_Fim: 'Informe um horário de fim válido.',
      Endereco_Destino: 'O endereço de destino deve ter pelo menos 10 caracteres.',
      Link_Itinerario: 'Por favor, insira uma URL válida (ex: http://maps.google.com/...).',
      Qtd_Estudantes: 'Informe um número válido de estudantes (mínimo 1).',
      Qtd_Professores: 'Informe um número válido de professores (mínimo 1).',
      Tipo_Transporte: 'Selecione o tipo de transporte.',
      Veiculos_Necessarios: 'Informe a quantidade de ônibus necessários.'
    }
  },

  /**
   * Validation rules for the Class Replacement form.
   */
  reposicaoaula: {
    rules: {
      cre: { required: true },
      instituicao: { required: true },
      data_reposicao: { required: true, date: true },
      justificativa: { required: true, minlength: 15 }
    },
    messages: {
      cre: 'Selecione a CRE responsável.',
      instituicao: 'Informe o nome da instituição.',
      data_reposicao: 'Informe uma data válida para a reposição.',
      justificativa: 'A justificativa deve ter pelo menos 15 caracteres.'
    }
  },

  /**
   * Validation rules for the Optional Holiday form.
   */
  pontofacultativo: {
    rules: {
      dias_ponto_facultativo: { required: true },
      rotas_envolvidas: { required: true }
    },
    messages: {
      dias_ponto_facultativo: 'Selecione pelo menos um dia para o ponto facultativo.',
      rotas_envolvidas: 'Selecione pelo menos uma rota afetada.'
    }
  }
};
