// Estrutura do banco de dados do app.
// Cada tabela vira uma aba da planilha bd_local_de_crime (mesmo nome).
// Tipos de campo: text, textarea, number, datetime, enum, enumlist, gps, ref.
// "list" aponta para a lista de opções "Tabela|campo" da aba cfg_listas.

export const TABLES = {
  Ocorrencia: {
    label: 'Ocorrência',
    fields: [
      { k: 'bu', label: 'Nº do BU', type: 'text', req: true, inputmode: 'numeric' },
      { k: 'natureza', label: 'Natureza', type: 'enum', list: 'Ocorrencia|natureza', req: true },
      { k: 'dh_fato', label: 'Data e hora do fato (aproximada)', type: 'datetime' },
      { k: 'historico_acionamento', label: 'Histórico informado no acionamento', type: 'textarea' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  Local: {
    label: 'Local',
    parent: 'ocorrencia_id',
    prefix: 'L',
    fields: [
      { k: 'rotulo', label: 'Rótulo', type: 'text', group: 'Identificação' },
      { k: 'rep', label: 'REP / protocolo', type: 'text', group: 'Identificação' },
      { k: 'tipo_local', label: 'Tipo de local', type: 'enum', list: 'Local|tipo_local', group: 'Identificação' },
      { k: 'status', label: 'Status', type: 'enum', list: 'Local|status', group: 'Identificação' },
      { k: 'peritos', label: 'Equipe pericial', type: 'text', group: 'Identificação' },
      { k: 'dh_acionamento', label: 'Acionamento', type: 'datetime', group: 'Horários' },
      { k: 'dh_saida', label: 'Saída da base', type: 'datetime', group: 'Horários' },
      { k: 'dh_chegada', label: 'Chegada ao local', type: 'datetime', group: 'Horários' },
      { k: 'dh_liberacao', label: 'Liberação do local', type: 'datetime', group: 'Horários' },
      { k: 'gps', label: 'Coordenadas', type: 'gps', group: 'Endereço' },
      { k: 'endereco', label: 'Endereço / via', type: 'text', group: 'Endereço' },
      { k: 'municipio', label: 'Município', type: 'enum', list: 'Local|municipio', group: 'Endereço' },
      { k: 'bairro', label: 'Bairro / localidade', type: 'text', group: 'Endereço' },
      { k: 'referencia', label: 'Ponto de referência do endereço', type: 'text', group: 'Endereço' },
      { k: 'zona', label: 'Zona', type: 'enum', list: 'Local|zona', group: 'Endereço' },
      { k: 'tipo_ambiente', label: 'Tipo de ambiente', type: 'enum', list: 'Local|tipo_ambiente', group: 'Condições' },
      { k: 'condicoes_climaticas', label: 'Condições climáticas', type: 'enumlist', list: 'Local|condicoes_climaticas', group: 'Condições' },
      { k: 'iluminacao', label: 'Iluminação', type: 'enumlist', list: 'Local|iluminacao', group: 'Condições' },
      { k: 'visibilidade', label: 'Visibilidade', type: 'enum', list: 'Local|visibilidade', group: 'Condições' },
      { k: 'condicoes_seguranca', label: 'Condições de segurança', type: 'enum', list: 'Local|condicoes_seguranca', group: 'Condições' },
      { k: 'padrao_busca', label: 'Padrão de busca', type: 'enum', list: 'Local|padrao_busca', group: 'Condições' },
      { k: 'descricao_geral', label: 'Descrição geral do local', type: 'textarea', group: 'Descrição e dinâmica' },
      { k: 'dinamica_preliminar', label: 'Dinâmica preliminar (no local)', type: 'textarea', group: 'Descrição e dinâmica' },
      { k: 'dinamica_final', label: 'Dinâmica final (na análise)', type: 'textarea', group: 'Descrição e dinâmica' },
      { k: 'observacoes', label: 'Observações', type: 'textarea', group: 'Descrição e dinâmica' },
    ],
  },

  Preservacao: {
    label: 'Isolamento e preservação',
    parent: 'local_id',
    single: true,
    fields: [
      { k: 'orgao', label: 'Órgãos presentes', type: 'enumlist', list: 'Preservacao|orgao' },
      { k: 'viatura', label: 'Viatura(s)', type: 'text' },
      { k: 'responsavel', label: 'Responsável pela preservação', type: 'text' },
      { k: 'isolamento', label: 'Isolamento', type: 'enum', list: 'Preservacao|isolamento' },
      { k: 'alteracoes', label: 'Alterações constatadas', type: 'enumlist', list: 'Preservacao|alteracoes' },
      { k: 'primeiro_a_entrar', label: 'Primeiro a entrar na cena', type: 'text' },
      { k: 'manuseio_pertences', label: 'Manuseio / coleta prévia de pertences', type: 'textarea' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  CompTransito: {
    label: 'Via e sinalização (trânsito)',
    parent: 'local_id',
    single: true,
    fields: [
      { k: 'tipologia', label: 'Tipologia do sinistro', type: 'enum', list: 'CompTransito|tipologia' },
      { k: 'tipo_via', label: 'Tipo de via', type: 'enum', list: 'CompTransito|tipo_via' },
      { k: 'tracado', label: 'Traçado', type: 'enumlist', list: 'CompTransito|tracado' },
      { k: 'perfil_longitudinal', label: 'Perfil longitudinal', type: 'enum', list: 'CompTransito|perfil_longitudinal' },
      { k: 'declividade_pct', label: 'Declividade (%)', type: 'number' },
      { k: 'pavimento', label: 'Pavimento', type: 'enum', list: 'CompTransito|pavimento' },
      { k: 'estado_pavimento', label: 'Estado do pavimento', type: 'enumlist', list: 'CompTransito|estado_pavimento' },
      { k: 'separacao_sentidos', label: 'Separação dos sentidos', type: 'enum', list: 'CompTransito|separacao_sentidos' },
      { k: 'num_faixas', label: 'Nº de faixas', type: 'number' },
      { k: 'largura_pista_m', label: 'Largura da pista (m)', type: 'number' },
      { k: 'acostamento', label: 'Acostamento', type: 'enumlist', list: 'CompTransito|acostamento' },
      { k: 'sinalizacao_vertical', label: 'Sinalização vertical', type: 'enumlist', list: 'CompTransito|sinalizacao_vertical' },
      { k: 'sinalizacao_horizontal', label: 'Sinalização horizontal', type: 'enumlist', list: 'CompTransito|sinalizacao_horizontal' },
      { k: 'semaforo', label: 'Semáforo', type: 'enum', list: 'CompTransito|semaforo' },
      { k: 'velocidade_regulamentada_kmh', label: 'Velocidade regulamentada (km/h)', type: 'number' },
      { k: 'obstaculos_visuais', label: 'Obstáculos visuais', type: 'textarea' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  Veiculo: {
    label: 'Veículo',
    plural: 'Veículos (UT)',
    parent: 'local_id',
    prefix: 'UT',
    fields: [
      { k: 'rotulo', label: 'Rótulo', type: 'text' },
      { k: 'especie', label: 'Espécie', type: 'enum', list: 'Veiculo|especie' },
      { k: 'marca_modelo', label: 'Marca / modelo', type: 'text' },
      { k: 'cor', label: 'Cor', type: 'text' },
      { k: 'placa', label: 'Placa', type: 'text' },
      { k: 'posicao_final', label: 'Posição final e orientação', type: 'textarea' },
      { k: 'regioes_dano', label: 'Regiões com danos', type: 'enumlist', list: 'Veiculo|regioes_dano' },
      { k: 'tipo_dano', label: 'Tipos de dano', type: 'enumlist', list: 'Veiculo|tipo_dano' },
      { k: 'descricao_danos', label: 'Descrição dos danos', type: 'textarea' },
      { k: 'pneus', label: 'Pneumáticos', type: 'enum', list: 'Veiculo|pneus' },
      { k: 'tacografo', label: 'Tacógrafo', type: 'enum', list: 'Veiculo|tacografo' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  Envolvido: {
    label: 'Envolvido',
    plural: 'Envolvidos',
    parent: 'local_id',
    prefix: 'ENV',
    fields: [
      { k: 'rotulo', label: 'Rótulo', type: 'text' },
      { k: 'papel', label: 'Papel', type: 'enum', list: 'Envolvido|papel' },
      { k: 'nome', label: 'Identificação (opcional)', type: 'text' },
      { k: 'sexo', label: 'Sexo', type: 'enum', list: 'Envolvido|sexo' },
      { k: 'faixa_etaria', label: 'Faixa etária aparente', type: 'enum', list: 'Envolvido|faixa_etaria' },
      { k: 'veiculo_id', label: 'Veículo associado', type: 'ref', ref: 'Veiculo' },
      { k: 'posicao', label: 'Posição', type: 'enum', list: 'Envolvido|posicao' },
      { k: 'equipamento_seguranca', label: 'Equipamento de segurança', type: 'enumlist', list: 'Envolvido|equipamento_seguranca' },
      { k: 'vestes', label: 'Vestes', type: 'textarea' },
      { k: 'sinais_tanatologicos', label: 'Sinais tanatológicos', type: 'enumlist', list: 'Envolvido|sinais_tanatologicos' },
      { k: 'tipo_lesao', label: 'Lesões aparentes', type: 'enumlist', list: 'Envolvido|tipo_lesao' },
      { k: 'regiao_anatomica', label: 'Regiões atingidas', type: 'enumlist', list: 'Envolvido|regiao_anatomica' },
      { k: 'descricao_lesoes', label: 'Descrição das lesões', type: 'textarea' },
      { k: 'pertences', label: 'Pertences', type: 'textarea' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  Vestigio: {
    label: 'Vestígio',
    plural: 'Vestígios',
    parent: 'local_id',
    prefix: 'V',
    fields: [
      { k: 'rotulo', label: 'Rótulo', type: 'text' },
      { k: 'tipo', label: 'Tipo', type: 'enum', list: 'Vestigio|tipo' },
      { k: 'descricao', label: 'Descrição e localização', type: 'textarea' },
      { k: 'suporte', label: 'Suporte / superfície', type: 'text' },
      { k: 'comprimento_m', label: 'Comprimento (m)', type: 'number' },
      { k: 'largura_m', label: 'Largura (m)', type: 'number' },
      { k: 'quantidade', label: 'Quantidade', type: 'number' },
      { k: 'veiculo_id', label: 'Veículo relacionado', type: 'ref', ref: 'Veiculo' },
      { k: 'envolvido_id', label: 'Envolvido relacionado', type: 'ref', ref: 'Envolvido' },
      { k: 'coletado', label: 'Coletado', type: 'enum', list: 'Vestigio|coletado' },
      { k: 'lacre', label: 'Lacre', type: 'text' },
      { k: 'destino', label: 'Destino', type: 'enum', list: 'Vestigio|destino' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  PontoRef: {
    label: 'Ponto de referência',
    plural: 'Pontos de referência',
    parent: 'local_id',
    prefix: 'PR-',
    fields: [
      { k: 'rotulo', label: 'Rótulo', type: 'text' },
      { k: 'papel', label: 'Papel', type: 'enum', list: 'PontoRef|papel',
        help: 'PR-A é a origem (0,0). PR-B define o eixo X. Os demais são de controle e são medidos como qualquer vestígio.' },
      { k: 'dist_origem_m', label: 'Distância até a origem PR-A (m) — só para o Eixo', type: 'number' },
      { k: 'descricao', label: 'Descrição do ponto fixo', type: 'textarea' },
      { k: 'gps', label: 'Coordenadas (opcional)', type: 'gps' },
    ],
  },

  Medida: {
    label: 'Medida',
    plural: 'Medidas',
    parent: 'local_id',
    fields: [
      { k: 'metodo', label: 'Método', type: 'enum', list: 'Medida|metodo' },
      { k: 'alvo_id', label: 'Ponto medido (vestígio, veículo, envolvido ou PR)', type: 'ref', ref: 'ALVO' },
      { k: 'ref1_id', label: 'Referência 1 (PR ou ponto já medido)', type: 'ref', ref: 'PONTO', show: 'tri' },
      { k: 'dist1_m', label: 'Distância à referência 1 (m)', type: 'number', show: 'tri' },
      { k: 'ref2_id', label: 'Referência 2 (PR ou ponto já medido)', type: 'ref', ref: 'PONTO', show: 'tri' },
      { k: 'dist2_m', label: 'Distância à referência 2 (m)', type: 'number', show: 'tri' },
      { k: 'lado', label: 'Lado', type: 'enum', list: 'Medida|lado', show: 'tri' },
      { k: 'ref3_id', label: 'Referência 3 (controle, opcional)', type: 'ref', ref: 'PONTO', show: 'tri' },
      { k: 'dist3_m', label: 'Distância à referência 3 (m)', type: 'number', show: 'tri' },
      { k: 'ref4_id', label: 'Referência 4 (controle, opcional)', type: 'ref', ref: 'PONTO', show: 'tri' },
      { k: 'dist4_m', label: 'Distância à referência 4 (m)', type: 'number', show: 'tri' },
      { k: 'x_m', label: 'X (m) — ao longo de PR-A → PR-B', type: 'number', show: 'xy' },
      { k: 'y_m', label: 'Y (m) — positivo à esquerda de PR-A → PR-B', type: 'number', show: 'xy' },
      { k: 'descricao', label: 'O que foi medido', type: 'text', show: 'avulsa' },
      { k: 'valor_m', label: 'Valor (m)', type: 'number', show: 'avulsa' },
      { k: 'observacoes', label: 'Observações', type: 'textarea' },
    ],
  },

  Relato: {
    label: 'Relato',
    plural: 'Relatos',
    parent: 'local_id',
    fields: [
      { k: 'fonte', label: 'Fonte', type: 'enum', list: 'Relato|fonte' },
      { k: 'identificacao', label: 'Identificação da fonte (opcional)', type: 'text' },
      { k: 'relato', label: 'Relato', type: 'textarea' },
    ],
  },
};

// Tabelas filhas exibidas na tela do local, na ordem.
export const LOCAL_LISTS = ['Veiculo', 'Envolvido', 'Vestigio', 'PontoRef', 'Medida', 'Relato'];

// Colunas de controle presentes em todas as abas.
export const META_KEYS = ['id', 'created_at', 'updated_at', 'deleted'];

export function fieldsOf(table) {
  return TABLES[table].fields;
}

export function columnsOf(table) {
  const t = TABLES[table];
  const cols = ['id'];
  if (t.parent) cols.push(t.parent);
  for (const f of t.fields) cols.push(f.k);
  cols.push('created_at', 'updated_at', 'deleted');
  return cols;
}

export function isTransito(ocorrencia, local) {
  const n = (ocorrencia && ocorrencia.natureza) || '';
  const t = (local && local.tipo_local) || '';
  return /tr[âa]nsito/i.test(n) || /tr[âa]nsito/i.test(t);
}
