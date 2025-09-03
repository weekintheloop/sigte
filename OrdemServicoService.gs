/**
 * Serviço para gerenciamento de Ordens de Serviço do Transporte Escolar
 * Baseado no formato da Secretaria de Estado de Educação do Distrito Federal
 */

const OrdemServicoService = {
  
  /**
   * Cria uma nova Ordem de Serviço
   */
  criarOrdemServico(dados) {
    try {
      // Validar dados obrigatórios
      this.validarDados(dados);
      
      // Gerar número da OS
      const numeroOS = this.gerarNumeroOS(dados.cre);
      
      // Criar objeto da OS
      const ordemServico = {
        numero: numeroOS,
        dataEmissao: new Date(),
        dataReposicao: dados.dataReposicao,
        cre: dados.cre,
        assunto: dados.assunto || 'REPOSIÇÃO DE AULA',
        totalDias: dados.totalDias,
        justificativa: dados.justificativa,
        observacoes: dados.observacoes,
        instituicao: dados.instituicao,
        percursos: dados.percursos,
        empresa: dados.empresa,
        contrato: dados.contrato,
        tipoServico: dados.tipoServico || 'TRANSPORTE DE ALUNO REPOSIÇÃO DE AULA',
        veiculos: dados.veiculos,
        valorKm: dados.valorKm || 7.17,
        kmPercurso: dados.kmPercurso,
        horarios: dados.horarios,
        totalKm: this.calcularTotalKm(dados.kmPercurso, dados.totalDias),
        representanteEmpresa: dados.representanteEmpresa,
        representanteUniae: dados.representanteUniae,
        status: 'ATIVA',
        criadoEm: new Date(),
        criadoPor: Session.getActiveUser().getEmail()
      };
      
      // Salvar no banco de dados
      const id = this.salvarOrdemServico(ordemServico);
      
      return {
        success: true,
        data: { ...ordemServico, id },
        message: `Ordem de Serviço ${numeroOS} criada com sucesso`
      };
      
    } catch (error) {
      console.error('Erro ao criar ordem de serviço:', error);
      return {
        success: false,
        message: 'Erro ao criar ordem de serviço: ' + error.message
      };
    }
  },
  
  /**
   * Valida os dados obrigatórios da OS
   */
  validarDados(dados) {
    const camposObrigatorios = [
      'cre', 'dataReposicao', 'totalDias', 'justificativa',
      'instituicao', 'percursos', 'empresa', 'contrato',
      'kmPercurso', 'representanteEmpresa', 'representanteUniae'
    ];
    
    for (const campo of camposObrigatorios) {
      if (!dados[campo]) {
        throw new Error(`Campo obrigatório não informado: ${campo}`);
      }
    }
  },
  
  /**
   * Gera número sequencial da OS
   */
  gerarNumeroOS(cre) {
    const ano = new Date().getFullYear();
    const sheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID).getSheetByName('OrdemServico');
    
    if (!sheet) {
      // Criar planilha se não existir
      this.criarPlanilhaOrdemServico();
    }
    
    // Buscar último número da OS para o CRE e ano
    const dados = sheet.getDataRange().getValues();
    let ultimoNumero = 0;
    
    for (let i = 1; i < dados.length; i++) {
      const numeroOS = dados[i][0]; // Coluna A: número da OS
      if (numeroOS && numeroOS.includes(ano) && numeroOS.includes(cre)) {
        const numero = parseInt(numeroOS.split('/')[0]);
        if (numero > ultimoNumero) {
          ultimoNumero = numero;
        }
      }
    }
    
    const proximoNumero = String(ultimoNumero + 1).padStart(4, '0');
    return `${proximoNumero}/${ano} - SEE/${cre}/UNIAE`;
  },
  
  /**
   * Calcula o total de KM baseado nos percursos e dias
   */
  calcularTotalKm(kmPercurso, totalDias) {
    if (Array.isArray(kmPercurso)) {
      const totalKmDia = kmPercurso.reduce((sum, km) => sum + parseFloat(km), 0);
      return totalKmDia * totalDias;
    } else {
      return parseFloat(kmPercurso) * totalDias;
    }
  },
  
  /**
   * Salva a OS na planilha
   */
  salvarOrdemServico(ordemServico) {
    const sheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID).getSheetByName('OrdemServico');
    
    const linha = [
      ordemServico.numero,
      ordemServico.dataEmissao,
      ordemServico.dataReposicao,
      ordemServico.cre,
      ordemServico.assunto,
      ordemServico.totalDias,
      ordemServico.justificativa,
      ordemServico.observacoes,
      ordemServico.instituicao,
      JSON.stringify(ordemServico.percursos),
      ordemServico.empresa,
      ordemServico.contrato,
      ordemServico.tipoServico,
      JSON.stringify(ordemServico.veiculos),
      ordemServico.valorKm,
      JSON.stringify(ordemServico.kmPercurso),
      JSON.stringify(ordemServico.horarios),
      ordemServico.totalKm,
      ordemServico.representanteEmpresa,
      ordemServico.representanteUniae,
      ordemServico.status,
      ordemServico.criadoEm,
      ordemServico.criadoPor
    ];
    
    sheet.appendRow(linha);
    return sheet.getLastRow() - 1; // ID baseado na linha
  },
  
  /**
   * Cria a planilha para armazenar as Ordens de Serviço
   */
  criarPlanilhaOrdemServico() {
    const spreadsheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID);
    const sheet = spreadsheet.insertSheet('OrdemServico');
    
    // Cabeçalhos
    const headers = [
      'Número OS', 'Data Emissão', 'Data Reposição', 'CRE', 'Assunto',
      'Total Dias', 'Justificativa', 'Observações', 'Instituição',
      'Percursos', 'Empresa', 'Contrato', 'Tipo Serviço', 'Veículos',
      'Valor KM', 'KM Percurso', 'Horários', 'Total KM',
      'Representante Empresa', 'Representante UNIAE', 'Status',
      'Criado Em', 'Criado Por'
    ];
    
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  },
  
  /**
   * Lista todas as Ordens de Serviço
   */
  listarOrdensServico(filtros = {}) {
    try {
      const sheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID).getSheetByName('OrdemServico');
      
      if (!sheet) {
        return { success: true, data: [] };
      }
      
      const dados = sheet.getDataRange().getValues();
      const headers = dados[0];
      const ordensServico = [];
      
      for (let i = 1; i < dados.length; i++) {
        const linha = dados[i];
        const os = {
          id: i,
          numero: linha[0],
          dataEmissao: linha[1],
          dataReposicao: linha[2],
          cre: linha[3],
          assunto: linha[4],
          totalDias: linha[5],
          justificativa: linha[6],
          observacoes: linha[7],
          instituicao: linha[8],
          percursos: this.parseJSON(linha[9]),
          empresa: linha[10],
          contrato: linha[11],
          tipoServico: linha[12],
          veiculos: this.parseJSON(linha[13]),
          valorKm: linha[14],
          kmPercurso: this.parseJSON(linha[15]),
          horarios: this.parseJSON(linha[16]),
          totalKm: linha[17],
          representanteEmpresa: linha[18],
          representanteUniae: linha[19],
          status: linha[20],
          criadoEm: linha[21],
          criadoPor: linha[22]
        };
        
        // Aplicar filtros
        if (this.aplicarFiltros(os, filtros)) {
          ordensServico.push(os);
        }
      }
      
      return {
        success: true,
        data: ordensServico.reverse() // Mais recentes primeiro
      };
      
    } catch (error) {
      console.error('Erro ao listar ordens de serviço:', error);
      return {
        success: false,
        message: 'Erro ao listar ordens de serviço: ' + error.message
      };
    }
  },
  
  /**
   * Aplica filtros na listagem
   */
  aplicarFiltros(os, filtros) {
    if (filtros.cre && os.cre !== filtros.cre) return false;
    if (filtros.status && os.status !== filtros.status) return false;
    if (filtros.empresa && os.empresa !== filtros.empresa) return false;
    if (filtros.instituicao && !os.instituicao.toLowerCase().includes(filtros.instituicao.toLowerCase())) return false;
    
    return true;
  },
  
  /**
   * Busca uma OS específica por ID
   */
  buscarOrdemServico(id) {
    try {
      const sheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID).getSheetByName('OrdemServico');
      
      if (!sheet || id < 1) {
        return { success: false, message: 'Ordem de serviço não encontrada' };
      }
      
      const linha = sheet.getRange(id + 1, 1, 1, 23).getValues()[0];
      
      const os = {
        id: id,
        numero: linha[0],
        dataEmissao: linha[1],
        dataReposicao: linha[2],
        cre: linha[3],
        assunto: linha[4],
        totalDias: linha[5],
        justificativa: linha[6],
        observacoes: linha[7],
        instituicao: linha[8],
        percursos: this.parseJSON(linha[9]),
        empresa: linha[10],
        contrato: linha[11],
        tipoServico: linha[12],
        veiculos: this.parseJSON(linha[13]),
        valorKm: linha[14],
        kmPercurso: this.parseJSON(linha[15]),
        horarios: this.parseJSON(linha[16]),
        totalKm: linha[17],
        representanteEmpresa: linha[18],
        representanteUniae: linha[19],
        status: linha[20],
        criadoEm: linha[21],
        criadoPor: linha[22]
      };
      
      return { success: true, data: os };
      
    } catch (error) {
      console.error('Erro ao buscar ordem de serviço:', error);
      return {
        success: false,
        message: 'Erro ao buscar ordem de serviço: ' + error.message
      };
    }
  },
  
  /**
   * Atualiza o status de uma OS
   */
  atualizarStatus(id, novoStatus) {
    try {
      const sheet = SpreadsheetApp.openById(CONFIG.SHEETS.MAIN_ID).getSheetByName('OrdemServico');
      
      if (!sheet || id < 1) {
        return { success: false, message: 'Ordem de serviço não encontrada' };
      }
      
      sheet.getRange(id + 1, 21).setValue(novoStatus); // Coluna U: Status
      
      return {
        success: true,
        message: `Status da OS atualizado para: ${novoStatus}`
      };
      
    } catch (error) {
      console.error('Erro ao atualizar status da OS:', error);
      return {
        success: false,
        message: 'Erro ao atualizar status: ' + error.message
      };
    }
  },
  
  /**
   * Gera relatório das Ordens de Serviço
   */
  gerarRelatorio(filtros = {}) {
    try {
      const resultado = this.listarOrdensServico(filtros);
      
      if (!resultado.success) {
        return resultado;
      }
      
      const ordensServico = resultado.data;
      
      // Estatísticas
      const stats = {
        total: ordensServico.length,
        ativas: ordensServico.filter(os => os.status === 'ATIVA').length,
        concluidas: ordensServico.filter(os => os.status === 'CONCLUÍDA').length,
        canceladas: ordensServico.filter(os => os.status === 'CANCELADA').length,
        totalKm: ordensServico.reduce((sum, os) => sum + (os.totalKm || 0), 0),
        valorTotal: ordensServico.reduce((sum, os) => sum + ((os.totalKm || 0) * (os.valorKm || 0)), 0)
      };
      
      return {
        success: true,
        data: {
          ordensServico,
          estatisticas: stats
        }
      };
      
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      return {
        success: false,
        message: 'Erro ao gerar relatório: ' + error.message
      };
    }
  },
  
  /**
   * Utilitário para fazer parse de JSON com fallback
   */
  parseJSON(str) {
    try {
      return JSON.parse(str);
    } catch (e) {
      return str;
    }
  },

  /**
   * Geocodifica um endereço usando o GoogleMapsService.
   * @param {string} address O endereço a ser validado.
   * @returns {object} O resultado da geocodificação.
   */
  geocodeAddress(address) {
    if (!address) {
      return { success: false, message: 'Endereço não fornecido.' };
    }
    try {
      const result = GoogleMapsService.geocode(address);
      if (result) {
        return {
          success: true,
          data: {
            formatted_address: result.formatted_address,
            location: result.geometry.location,
            place_id: result.place_id
          },
          message: 'Endereço validado com sucesso!'
        };
      } else {
        return { success: false, message: 'Não foi possível validar o endereço.' };
      }
    } catch (error) {
      Logger.log(`Erro na geocodificação do endereço '${address}': ${error.message}`);
      return { success: false, message: `Erro ao geocodificar: ${error.message}` };
    }
  },

  /**
   * Calcula os detalhes de uma rota (distância e duração) entre dois pontos.
   * @param {string} origin O endereço de partida.
   * @param {string} destination O endereço de destino.
   * @returns {object} Os detalhes da rota.
   */
  calculateRouteDetails(origin, destination) {
    if (!origin || !destination) {
      return { success: false, message: 'Origem e destino são obrigatórios.' };
    }
    try {
      const result = GoogleMapsService.getDirections(origin, destination);
      if (result && result.legs && result.legs.length > 0) {
        const leg = result.legs[0];
        return {
          success: true,
          data: {
            distance: leg.distance, // { text: '1.2 km', value: 1234 }
            duration: leg.duration, // { text: '5 mins', value: 300 }
            start_address: leg.start_address,
            end_address: leg.end_address
          },
          message: 'Rota calculada com sucesso!'
        };
      } else {
        return { success: false, message: 'Não foi possível calcular a rota.' };
      }
    } catch (error) {
      Logger.log(`Erro no cálculo da rota de '${origin}' para '${destination}': ${error.message}`);
      return { success: false, message: `Erro ao calcular rota: ${error.message}` };
    }
  },

  /**
   * Retorna o objeto de direções completo para renderização no mapa.
   */
  getRouteForDisplay(origin, destination) {
    return GoogleMapsService.getDirections(origin, destination);
  },

  /**
   * Obtém uma rota otimizada para uma lista de pontos de parada.
   * @param {object} routeRequest Objeto contendo {origin, destination, waypoints}.
   * @returns {object} Um objeto com o resultado da otimização.
   */
  getOriginalRouteDetails(routeRequest) {
    const { origin, destination, waypoints } = routeRequest;
    if (!origin || !destination) {
      return { success: false, message: 'Origem e destino são obrigatórios.' };
    }
    try {
      const result = GoogleMapsService.getDirections(origin, destination, waypoints);
      if (result && result.legs && result.legs.length > 0) {
        const totalDistance = result.legs.reduce((acc, leg) => acc + leg.distance.value, 0);
        return {
          success: true,
          data: {
            distanceMeters: totalDistance,
          }
        };
      } else {
        return { success: false, message: 'Não foi possível calcular a rota original.' };
      }
    } catch (error) {
      Logger.log(`Erro ao calcular a rota original: ${error.message}`);
      return { success: false, message: `Erro ao processar rota original: ${error.message}` };
    }
  },

  /**
   * Obtém sugestões de autocomplete de endereço.
   * @param {string} input O texto parcial do endereço.
   * @param {string} sessionToken O token de sessão para o autocomplete.
   * @returns {object} As sugestões de endereço.
   */
  getAutocompleteSuggestions(input, sessionToken) {
    if (!input || !sessionToken) {
      return { success: false, message: 'Input e session token são obrigatórios.' };
    }
    try {
      const result = GoogleMapsService.getPlaceAutocomplete(input, sessionToken);
      if (result.error) {
        return { success: false, message: `Erro no autocomplete: ${result.message}` };
      }
      return { success: true, data: result.predictions };
    } catch (error) {
      Logger.log(`Erro ao buscar sugestões de autocomplete: ${error.message}`);
      return { success: false, message: `Erro no servidor: ${error.message}` };
    }
  },

  getOptimizedRoute(routeRequest) {
    const { origin, destination, waypoints } = routeRequest;

    if (!origin || !destination || !waypoints || waypoints.length === 0) {
      return { success: false, message: 'Origem, destino e ao menos um ponto de parada são obrigatórios.' };
    }

    try {
      const result = GoogleMapsService.optimizeRoute(origin, destination, waypoints);
      if (result && result.routes && result.routes.length > 0) {
        const optimizedRoute = result.routes[0];
        return {
          success: true,
          data: {
            distanceMeters: optimizedRoute.distanceMeters,
            duration: optimizedRoute.duration,
            optimizedWaypointOrder: optimizedRoute.optimizedIntermediateWaypointIndex,
            polyline: optimizedRoute.polyline
          },
          message: 'Rota otimizada com sucesso!'
        };
      } else {
        return { success: false, message: 'Não foi possível otimizar a rota.' };
      }
    } catch (error) {
      Logger.log(`Erro ao otimizar rota: ${error.message}`);
      return { success: false, message: `Erro ao processar otimização: ${error.message}` };
    }
  }
};
