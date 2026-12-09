// Fase 3: cálculo de velocidade. Cada método tem fonte, entradas, cálculo em faixa,
// orientação de medição e texto de metodologia para o laudo.
// Unidades internas: m, m/s, graus. Resultados exibidos em km/h.
export const G = 9.8; // valor adotado na fonte principal (Lino Leite, cap. 9)
const rad = (g) => (g * Math.PI) / 180;
const kmh = (ms) => ms * 3.6;
const ms = (k) => k / 3.6;
const n = (v) => { if (v === '' || v === null || v === undefined) return null; const x = +String(v).replace(',', '.'); return isNaN(x) ? null : x; };
const f1 = (x) => (x === null || !isFinite(x) ? '—' : x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const frases = (l) => l.map((x) => (/[.!?]$/.test(x) ? x : x + '.')).join(' ');
const f2 = (x) => (x === null || !isFinite(x) ? '—' : x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export const FONTE_NEGRINI = 'NEGRINI NETO, O.; KLEINÜBING, R. Dinâmica dos Acidentes de Trânsito: análises, reconstruções e prevenção. 4. ed. Campinas: Millennium';
export const FONTE_LINO_PPP = 'ALMEIDA, Lino Leite de. Método comparativo PPP x PNE para análise de atropelamentos. POLITEC, Cuiabá-MT, 2007';
export const FONTE_LINO = 'ALMEIDA, Lino Leite de. Manual de Perícias em Acidentes de Trânsito. Campinas: Millennium, 2010';

// Avalia fn em todas as combinações dos extremos (min/max) das entradas em faixa.
function faixa(p, chavesFaixa, fn) {
  const combos = chavesFaixa.reduce((acc, k) => acc.flatMap((c) => [{ ...c, [k]: n(p[k + '_min']) }, { ...c, [k]: n(p[k + '_max'] ?? p[k + '_min']) }]), [{}]);
  const vals = combos.map((c) => fn({ ...p, ...c })).filter((v) => v !== null && isFinite(v));
  if (!vals.length) return null;
  return { min: Math.min(...vals), max: Math.max(...vals) };
}

export const METODOS = [
  {
    id: 'frenagem',
    titulo: 'Frenagem / deslizamento até a parada ou até a velocidade residual',
    fonte: `${FONTE_LINO}, cap. 9, eq. 9.01 a 9.06 (Torricelli e conservação da energia, com aclive/declive)`,
    formula: 'V₀ = √( Vf² + Σ 2·g·d·(k + sen θ) )   θ > 0 aclive, θ < 0 declive',
    entradas: [
      { k: 'd1', label: 'Trecho 1: comprimento de frenagem (m)', tipo: 'm', medida: true },
      { k: 'k1', label: 'Trecho 1: coeficiente de atrito', tipo: 'faixa' },
      { k: 't1', label: 'Trecho 1: inclinação (graus; + aclive, − declive)', tipo: 'num', padrao: 0 },
      { k: 'd2', label: 'Trecho 2 (outro pavimento, opcional): comprimento (m)', tipo: 'm', medida: true, opcional: true },
      { k: 'k2', label: 'Trecho 2: coeficiente de atrito', tipo: 'faixa', opcional: true },
      { k: 't2', label: 'Trecho 2: inclinação (graus)', tipo: 'num', padrao: 0, opcional: true },
      { k: 'vf', label: 'Velocidade ao fim da frenagem (km/h): se colidiu, é a velocidade de impacto, calculada por outro método (PCQM, danos, para-brisa, projeção); 0 só se parou sem colidir', tipo: 'faixa', padrao: 0 },
    ],
    calcular(p) {
      const keys = ['k1', 'vf'].concat(n(p.d2) ? ['k2'] : []);
      return faixa(p, keys, (q) => {
        let s = (q.vf ? ms(q.vf) : 0) ** 2;
        for (const i of [1, 2]) {
          const d = n(q['d' + i]); if (!d) continue;
          const k = q['k' + i]; if (k === null) return null;
          s += 2 * (n(q.g) || G) * d * (k + Math.sin(rad(n(q['t' + i]) || 0)));
        }
        return s > 0 ? kmh(Math.sqrt(s)) : null;
      });
    },
    medir: [
      'Meça cada marca de frenagem de cada roda, do início (inclusive o trecho mais claro de transição) ao fim, por medida direta com trena (Medida avulsa).',
      'Se as marcas dianteiras e traseiras se sobrepõem, a distância percorrida pelo veículo é o comprimento da marca mais longa menos a distância entre eixos.',
      'Marcas interrompidas no mesmo pavimento: some os trechos. Pavimentos diferentes: um trecho para cada.',
      'Meça a inclinação longitudinal com inclinômetro (ou prancheta e prumo: sen θ = cateto oposto ÷ hipotenusa).',
      'Registre tipo e estado do pavimento (seco, molhado, desgastado) e dos pneus para escolher a faixa de k. Se possível, faça teste de frenagem no local.',
      'Veículo com ABS deixa marcas claras e pontilhadas, não contínuas: nesse caso use o método "Frenagem com freios ABS".',
    ],
    texto(p, r) {
      return `Velocidade estimada pelo Princípio da Conservação da Energia (equação de Torricelli), considerando o percurso de frenagem de ${f2(n(p.d1))} m${n(p.d2) ? ` e ${f2(n(p.d2))} m em segundo pavimento` : ''}, coeficiente de atrito entre ${f2(n(p.k1_min))} e ${f2(n(p.k1_max))}${n(p.t1) ? `, inclinação de ${f1(n(p.t1))}°` : ''} e velocidade ao fim do percurso de ${f1(n(p.vf_min) || 0)} a ${f1(n(p.vf_max) || n(p.vf_min) || 0)} km/h (ALMEIDA, 2010, cap. 9). Resultado: velocidade mínima no início da frenagem entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
  },
  {
    id: 'frenagem_abs',
    titulo: 'Frenagem com freios ABS (marcas intermitentes)',
    fonte: `${FONTE_NEGRINI}, cap. VIII, item 8.1, eq. 8.16 (atrito efetivo de ABS)`,
    formula: 'k_ABS = k_L + (2/π)·k   com k_L = 0,3 (atrito limiar de ABS, parâmetro experimental dos autores)\nV₀ = √( Vf² + 2·g·d·(k_ABS + sen θ) )',
    ressalva: 'Método controverso. NEGRINI NETO e KLEINÜBING propõem o atrito efetivo de ABS com um parâmetro experimental (k_L = 0,3) admitido como constante; ALMEIDA (2010, cap. 9, item 9) registra que o cálculo com ABS ainda é ponto de discussão e prefere o PCQM gráfico. Declare a ressalva no laudo e, se possível, confirme com outro método.',
    entradas: [
      { k: 'd', label: 'Distância total de frenagem, incluindo os vazios entre as marcas (m)', tipo: 'm', medida: true },
      { k: 'k', label: 'Coeficiente de atrito convencional do pavimento', tipo: 'faixa' },
      { k: 't', label: 'Inclinação (graus; + aclive, − declive)', tipo: 'num', padrao: 0 },
      { k: 'vf', label: 'Velocidade ao fim da frenagem (km/h; 0 se parou)', tipo: 'faixa', padrao: 0 },
    ],
    kabs(k) { return 0.3 + (2 / Math.PI) * k; },
    calcular(p) {
      const d = n(p.d); if (!d) return null;
      return faixa(p, ['k', 'vf'], (q) => { if (q.k === null) return null; const s2 = (q.vf ? ms(q.vf) : 0) ** 2 + 2 * (n(q.g) || G) * d * (this.kabs(q.k) + Math.sin(rad(n(q.t) || 0))); return s2 > 0 ? kmh(Math.sqrt(s2)) : null; });
    },
    detalhe(p) { const a = n(p.k_min), b = n(p.k_max ?? p.k_min); return a === null ? [] : [`Atrito efetivo de ABS: ${f2(this.kabs(a))} a ${f2(this.kabs(b))}`]; },
    medir: [
      'Procure as marcas olhando rente ao solo, no sentido contrário ao da luz; à noite, use iluminação rasante. Luz forense (UV) revela a borracha (NEGRINI, cap. VIII, item 8).',
      'As marcas de ABS são claras e pontilhadas. Meça do início da primeira à última marca: os vazios também são frenagem.',
      'Confirme que o veículo tem ABS (ficha técnica, luz no painel, sensores nas rodas).',
      'Examine os pneus: depois da frenagem eles mostram sinais de terem freado.',
    ],
    texto(p, r) { return `Velocidade estimada a partir da frenagem com sistema antitravamento (ABS), com distância de ${f2(n(p.d))} m e atrito efetivo de ABS calculado pela eq. 8.16 de NEGRINI NETO e KLEINÜBING (cap. VIII), a partir de coeficiente convencional entre ${f2(n(p.k_min))} e ${f2(n(p.k_max ?? p.k_min))}: entre ${f1(r.min)} e ${f1(r.max)} km/h. Ressalva: o cálculo de velocidade por frenagem ABS é tema ainda em discussão na literatura (ALMEIDA, 2010, cap. 9); o parâmetro de atrito limiar (0,3) é experimental.`; },
  },
  {
    id: 'curva',
    titulo: 'Velocidade crítica em curva (derrapagem lateral / saída de pista em curva)',
    fonte: `${FONTE_LINO}, cap. 13, eq. 13.2 a 13.4`,
    formula: 'R = (D² + d²) ÷ (2·d), com D = metade da corda e d = flecha;  V = √( R·g·(k + tg θ) )',
    entradas: [
      { k: 'corda', label: 'Corda medida sobre a marca ou o eixo da curva (m)', tipo: 'm', medida: true },
      { k: 'flecha', label: 'Flecha (distância do meio da corda à curva) (m)', tipo: 'm', medida: true },
      { k: 'raio', label: 'Ou raio já conhecido (m) — deixa a corda e a flecha de lado', tipo: 'm', opcional: true },
      { k: 'k', label: 'Coeficiente de atrito lateral', tipo: 'faixa' },
      { k: 'sup', label: 'Superelevação para dentro da curva (graus)', tipo: 'num', padrao: 0 },
    ],
    raio(p) {
      if (n(p.raio)) return n(p.raio);
      const D = n(p.corda) / 2, d = n(p.flecha);
      return D && d ? (D * D + d * d) / (2 * d) : null;
    },
    calcular(p) {
      const R = this.raio(p); if (!R) return null;
      return faixa(p, ['k'], (q) => kmh(Math.sqrt(R * G * (q.k + Math.tan(rad(n(q.sup) || 0))))));
    },
    medir: [
      'Escolha o trecho inicial da marca de derrapagem (antes de frenagem forte) ou, para a velocidade limite da curva, o eixo da faixa percorrida.',
      'Estique a trena entre dois pontos da marca: essa é a corda. No meio da corda, meça na perpendicular até a marca: essa é a flecha.',
      'Repita com outra corda para conferir o raio.',
      'Meça a superelevação (inclinação transversal) com inclinômetro, voltada para dentro da curva.',
    ],
    texto(p, r) {
      return `Raio de curvatura de ${f2(this.raio(p))} m${n(p.raio) ? '' : `, obtido pela corda de ${f2(n(p.corda))} m e flecha de ${f2(n(p.flecha))} m`}, coeficiente de atrito entre ${f2(n(p.k_min))} e ${f2(n(p.k_max))} e superelevação de ${f1(n(p.sup) || 0)}°. A velocidade limite para descrever a curva sem derrapar, pela igualdade entre a força de atrito e a força centrípeta (ALMEIDA, 2010, cap. 13), está entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
  },
  {
    id: 'lancamento',
    titulo: 'Lançamento do veículo (queda em depressão, ribanceira ou rampa)',
    fonte: `${FONTE_LINO}, cap. 12, eq. 12.6 e 12.7 (princípio da independência dos movimentos)`,
    formula: 'Vi = X ÷ cos θ · √( g ÷ (2·(H + X·tg θ)) )   θ > 0 rampa para cima, θ < 0 para baixo',
    entradas: [
      { k: 'X', label: 'Alcance horizontal: do ponto de saída ao primeiro toque no solo (m)', tipo: 'm', medida: true },
      { k: 'H', label: 'Altura de queda: do bordo da pista ao ponto de toque (m)', tipo: 'm', medida: true },
      { k: 'th', label: 'Inclinação da pista na saída (graus)', tipo: 'faixa', padrao: 0 },
    ],
    calcular(p) {
      const X = n(p.X), H = n(p.H); if (!X || H === null) return null;
      return faixa(p, ['th'], (q) => {
        const t = rad(q.th || 0), den = 2 * (H + X * Math.tan(t));
        return den > 0 ? kmh((X / Math.cos(t)) * Math.sqrt(G / den)) : null;
      });
    },
    medir: [
      'Localize o ponto de saída (último contato com a pista) e o primeiro ponto de toque no solo (marca de impacto, não a posição final).',
      'Meça X na horizontal e H na vertical. Em terreno acidentado, use trena e nível, ou duas medidas com prumo.',
      'Meça a inclinação da pista no ponto de saída com inclinômetro. Na dúvida, informe uma faixa.',
    ],
    texto(p, r) {
      return `Velocidade de saída da pista calculada pela composição de movimento horizontal uniforme e queda livre (ALMEIDA, 2010, cap. 12), com alcance horizontal de ${f2(n(p.X))} m, altura de queda de ${f2(n(p.H))} m e inclinação de ${f1(n(p.th_min) || 0)}° a ${f1(n(p.th_max) ?? n(p.th_min) ?? 0)}°: entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
  },
  {
    id: 'motoqueiro',
    titulo: 'Motocicleta pelo lançamento do condutor',
    fonte: `${FONTE_LINO}, cap. 12, item 5 (ângulo de lançamento de 10° a 15°, segundo Stephens apud Aragão)`,
    formula: 'Vmoto = X · √( g ÷ (2·(H + X·tg θ)) )',
    entradas: [
      { k: 'X', label: 'Alcance: do centro da moto (assento) no impacto ao primeiro toque do condutor no solo (m)', tipo: 'm', medida: true },
      { k: 'H', label: 'Altura do piso à cintura do condutor sentado (m)', tipo: 'm', padrao: 0.95 },
      { k: 'th', label: 'Ângulo de lançamento (graus)', tipo: 'faixa', padrao: [10, 15] },
    ],
    calcular(p) {
      const X = n(p.X), H = n(p.H); if (!X || !H) return null;
      return faixa(p, ['th'], (q) => kmh(X * Math.sqrt(G / (2 * (H + X * Math.tan(rad(q.th)))))));
    },
    medir: [
      'Identifique o sítio de colisão e o primeiro toque do condutor no solo (sangue, marcas de arrasto, vegetação amassada), não a posição final do corpo.',
      'Meça X na horizontal, ao longo da direção do lançamento.',
      'H: altura do piso à cintura do condutor sentado em moto semelhante (em geral 0,90 a 1,10 m).',
      'O resultado é a velocidade da moto no instante da colisão; some a frenagem anterior com o método de frenagem (velocidade final = este resultado).',
    ],
    texto(p, r) {
      return `Velocidade da motocicleta no instante da colisão estimada pelo lançamento do condutor (ALMEIDA, 2010, cap. 12, item 5), com alcance de ${f2(n(p.X))} m, altura de ${f2(n(p.H))} m e ângulo de lançamento entre ${f1(n(p.th_min))}° e ${f1(n(p.th_max))}°: entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
  },
  {
    id: 'danos_auto',
    titulo: 'Velocidade de danos (automóvel contra obstáculo fixo)',
    fonte: `${FONTE_LINO}, cap. 9, item 3, Tabela 9.02 (Endo)`,
    formula: 'Faixa tabelada pelo tipo de avaria; é uma parcela de energia, a somar com as demais (eq. 9.03)',
    entradas: [{ k: 'avaria', label: 'Avaria mais grave observada', tipo: 'lista', opcoes: [
      ['Entortar para-choque', 5, 5], ['Quebrar para-choque', 10, 10], ['Quebrar para-choque e grade do radiador', 15, 20],
      ['Quebrar para-choque, faróis, afundar grade, amassar capô, deformar lataria anterior', 20, 30],
      ['… deformar lataria anterior até encostar no motor sem deslocá-lo', 30, 40],
      ['… encostar no motor sem deslocá-lo e deformar suspensão', 40, 50],
      ['Afundar grade do radiador e colmeia', 40, 45], ['Arrancar suspensão', 40, 45], ['Arrancar roda diretriz', 40, 45],
      ['Partir longarina', 50, 60], ['Arrancar roda motriz', 50, 60], ['Arrancar motor dos calços / deslocar motor', 60, 70]] }],
    calcular(p) { const o = this.entradas[0].opcoes.find((x) => x[0] === p.avaria); return o ? { min: o[1], max: o[2] } : null; },
    medir: ['Fotografe e descreva as deformações da parte frontal; meça a profundidade da deformação a partir da posição original do para-choque.', 'Use apenas como parcela complementar, nunca isoladamente (ALMEIDA, 2010, cap. 9).'],
    texto(p, r) { return `Parcela de velocidade correspondente às avarias ("${p.avaria}"), estimada pela Tabela 9.02 de ALMEIDA (2010, cap. 9): ${f1(r.min)} a ${f1(r.max)} km/h. Valor aproximado, usado apenas como parcela de energia.`; },
  },
  {
    id: 'danos_moto',
    titulo: 'Velocidade de danos (motocicleta: encurtamento entre eixos)',
    fonte: `${FONTE_LINO}, cap. 9, item 4, eq. 9.08 (Fricke) e 9.09 (Irureta)`,
    formula: 'V = 1,6·X + 12 (Fricke)  e  V = (5/3)·X + 5 (Irureta), X em cm',
    entradas: [{ k: 'X', label: 'Encurtamento da distância entre eixos (cm)', tipo: 'num' }],
    calcular(p) { const X = n(p.X); if (!X) return null; const a = 1.6 * X + 12, b = (5 / 3) * X + 5; return { min: Math.min(a, b), max: Math.max(a, b) }; },
    medir: ['Meça a distância entre eixos da moto danificada e compare com a especificação do modelo (manual ou moto igual).', 'Choques frontais contra obstáculo ou veículo; parcela aproximada.'],
    texto(p, r) { return `Encurtamento de ${f1(n(p.X))} cm na distância entre eixos da motocicleta, correspondente, pelas equações de Fricke e de Irureta (apud ALMEIDA, 2010, cap. 9), a velocidade de danos entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
  },
  {
    id: 'soma',
    titulo: 'Soma de parcelas de velocidade (energia)',
    fonte: `${FONTE_LINO}, cap. 9, eq. 9.03`,
    formula: 'V = √( V₁² + V₂² + … + Vn² )',
    entradas: [1, 2, 3, 4].map((i) => ({ k: 'v' + i, label: `Parcela ${i} (km/h)`, tipo: 'faixa', opcional: i > 2 })),
    calcular(p) {
      const ks = [1, 2, 3, 4].map((i) => 'v' + i).filter((k) => n(p[k + '_min']) !== null);
      if (!ks.length) return null;
      return faixa(p, ks, (q) => Math.sqrt(ks.reduce((s, k) => s + (q[k] || 0) ** 2, 0)));
    },
    medir: ['Use quando o veículo dissipou energia em etapas: frenagem, danos, deslizamento após o impacto, lançamento.', 'Só some parcelas do mesmo veículo e quando não houver grande perda de massa ou carga (ALMEIDA, 2010, cap. 9).'],
    texto(p, r) { return `Velocidade total pela soma quadrática das parcelas de energia (ALMEIDA, 2010, cap. 9, eq. 9.03): entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
  },
  {
    id: 'kmedio',
    titulo: 'Coeficiente de atrito médio de veículos acoplados',
    fonte: `${FONTE_LINO}, cap. 9, eq. 9.10`,
    formula: 'k = (k₁·m₁ + k₂·m₂) ÷ (m₁ + m₂)',
    unidade: '',
    entradas: [
      { k: 'k1', label: 'k do veículo 1', tipo: 'faixa' }, { k: 'm1', label: 'Massa do veículo 1 (kg)', tipo: 'num' },
      { k: 'k2', label: 'k do veículo 2', tipo: 'faixa' }, { k: 'm2', label: 'Massa do veículo 2 (kg)', tipo: 'num' },
    ],
    calcular(p) { const m1 = n(p.m1), m2 = n(p.m2); if (!m1 || !m2) return null; return faixa(p, ['k1', 'k2'], (q) => (q.k1 * m1 + q.k2 * m2) / (m1 + m2)); },
    medir: ['Use quando, após a colisão, os veículos se deslocam juntos (acoplados) até parar. Depois use o resultado como k no método de frenagem.'],
    texto(p, r) { return `Coeficiente de atrito médio ponderado pelas massas (ALMEIDA, 2010, cap. 9, eq. 9.10): entre ${f2(r.min)} e ${f2(r.max)}.`; },
  },

  {
    id: 'pcqm1d',
    titulo: 'Conservação da quantidade de movimento em linha (colisão traseira, frontal ou contra animal)',
    fonte: `${FONTE_NEGRINI}, cap. VII, exercício 3.1 (PCQM unidimensional)`,
    formula: 'm₁·v₁ + m₂·v₂ = m₁·u₁ + m₂·u₂  →  v₁ = (m₁·u₁ + m₂·u₂ − m₂·v₂) ÷ m₁\nVelocidades no mesmo sentido de V1 são positivas; em sentido contrário, negativas.',
    entradas: [
      { k: 'm1', label: 'Massa de V1 (kg), com ocupantes e carga', tipo: 'num' },
      { k: 'm2', label: 'Massa de V2 ou do corpo atingido (kg)', tipo: 'num' },
      { k: 'v2', label: 'Velocidade de V2 antes do impacto (km/h; 0 se parado; negativa se vinha em sentido contrário)', tipo: 'faixa', padrao: 0 },
      { k: 'u1', label: 'Velocidade de V1 logo após o impacto (km/h; use o cálculo de frenagem pós-impacto)', tipo: 'faixa' },
      { k: 'u2', label: 'Velocidade de V2 logo após o impacto (km/h; igual a u1 se saíram acoplados)', tipo: 'faixa' },
    ],
    calcular(p) {
      const m1 = n(p.m1), m2 = n(p.m2); if (!m1 || !m2) return null;
      return faixa(p, ['v2', 'u1', 'u2'], (q) => (q.u1 === null || q.u2 === null ? null : (m1 * q.u1 + m2 * q.u2 - m2 * (q.v2 || 0)) / m1));
    },
    medir: [
      'Massas: peso em ordem de marcha do documento ou ficha técnica, mais ocupantes e carga. Registre a origem do dado.',
      'Velocidades pós-impacto: calcule com o método de frenagem/deslizamento sobre o percurso do sítio de colisão até a posição final de cada veículo (com o k adequado: rodas travadas, rolando, tombado).',
      'O sítio de colisão precisa estar bem definido (sulcagem, mudança brusca das marcas, fragmentos): é dele que se medem os percursos pós-impacto.',
      'Este método vale para colisões em linha. Colisões em ângulo exigem o PCQM em duas dimensões.',
    ],
    texto(p, r) { return `Velocidade de V1 no instante do impacto calculada pelo Princípio da Conservação da Quantidade de Movimento (NEGRINI NETO e KLEINÜBING, cap. VII), com massas de ${f1(n(p.m1))} kg e ${f1(n(p.m2))} kg e velocidades pós-impacto obtidas pelos percursos até a imobilização: entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
  },
  {
    id: 'pcqm2d',
    titulo: 'Conservação da quantidade de movimento em duas dimensões (colisão em ângulo)',
    fonte: `${FONTE_LINO}, cap. 11 (método PCQM gráfico), resolvido aqui pelas componentes x e y; ${FONTE_NEGRINI}`,
    formula: 'Antes = depois, em cada eixo:\nx: m₁·v₁·cos α₁ + m₂·v₂·cos α₂ = m₁·u₁·cos β₁ + m₂·u₂·cos β₂\ny: m₁·v₁·sen α₁ + m₂·v₂·sen α₂ = m₁·u₁·sen β₁ + m₂·u₂·sen β₂\nv₁ = (Px·sen α₂ − Py·cos α₂) ÷ (m₁·sen(α₂ − α₁))   v₂ = (Py·cos α₁ − Px·sen α₁) ÷ (m₂·sen(α₂ − α₁))\nÂngulos medidos no sentido anti-horário a partir do eixo X (adote o eixo X na direção de entrada de V1).',
    entradas: [
      { k: 'm1', label: 'Massa de V1 (kg), com ocupantes e carga', tipo: 'num' },
      { k: 'm2', label: 'Massa de V2 (kg), com ocupantes e carga', tipo: 'num' },
      { k: 'a1', label: 'Ângulo de entrada de V1 (graus; 0 se o eixo X é a direção de V1)', tipo: 'num', padrao: 0 },
      { k: 'a2', label: 'Ângulo de entrada de V2 (graus, anti-horário a partir do eixo X)', tipo: 'faixa' },
      { k: 'b1', label: 'Ângulo de saída de V1 (graus): direção do sítio de colisão à posição final', tipo: 'faixa' },
      { k: 'u1', label: 'Velocidade de V1 logo após o impacto (km/h; frenagem/deslizamento pós-impacto)', tipo: 'faixa' },
      { k: 'b2', label: 'Ângulo de saída de V2 (graus)', tipo: 'faixa' },
      { k: 'u2', label: 'Velocidade de V2 logo após o impacto (km/h)', tipo: 'faixa' },
    ],
    _resolve(q) {
      const m1 = n(q.m1), m2 = n(q.m2); if (!m1 || !m2 || [q.a2, q.b1, q.b2, q.u1, q.u2].some((x) => x === null || x === undefined)) return null;
      const a1 = rad(n(q.a1) || 0), a2 = rad(q.a2), b1 = rad(q.b1), b2 = rad(q.b2);
      const Px = m1 * q.u1 * Math.cos(b1) + m2 * q.u2 * Math.cos(b2), Py = m1 * q.u1 * Math.sin(b1) + m2 * q.u2 * Math.sin(b2);
      const s = Math.sin(a2 - a1); if (Math.abs(s) < Math.sin(rad(15))) return null;
      const v1 = (Px * Math.sin(a2) - Py * Math.cos(a2)) / (m1 * s), v2 = (Py * Math.cos(a1) - Px * Math.sin(a1)) / (m2 * s);
      const ec = (m, v) => 0.5 * m * ms(v) ** 2;
      return { v1, v2, dE: ec(m1, v1) + ec(m2, v2) - ec(m1, q.u1) - ec(m2, q.u2), P: Math.hypot(Px, Py) / 3.6 };
    },
    _faixa(p, c) { return faixa(p, ['a2', 'b1', 'u1', 'b2', 'u2'], (q) => { const r = this._resolve(q); return r ? r[c] : null; }); },
    calcular(p) { return this._faixa(p, 'v1'); },
    detalhe(p) {
      const v2 = this._faixa(p, 'v2'), dE = this._faixa(p, 'dE'); const out = [];
      if (n(p.a2_min) !== null && Math.abs(Math.sin(rad(n(p.a2_min) - (n(p.a1) || 0)))) < Math.sin(rad(15))) out.push('As direções de entrada são quase paralelas (menos de 15°): use o método em linha.');
      if (v2) out.push(`Velocidade de V2 no impacto: ${f1(v2.min)} a ${f1(v2.max)} km/h`);
      if (dE) out.push(dE.min < 0 ? 'ATENÇÃO: em parte da faixa a energia depois do impacto ficou maior que a de antes (energia dissipada negativa). Reveja ângulos, massas e percursos pós-impacto.' : `Energia dissipada nas deformações: ${f1(dE.min / 1000)} a ${f1(dE.max / 1000)} kJ (deve ser positiva)`);
      const neg = this._faixa(p, 'v1'); if (neg && neg.min < 0) out.push('Velocidade negativa indica sentido de entrada contrário ao informado: confira os ângulos.');
      return out;
    },
    medir: [
      'Sítio de colisão bem definido: é a origem de todos os ângulos e percursos.',
      'Adote um eixo X no local (normalmente a direção de V1 antes do impacto) e meça os ângulos de entrada de cada veículo pelas marcas, pela via ou pela sede dos danos.',
      'Ângulo de saída: direção do sítio de colisão ao centro de massa de cada veículo na posição final (ou pela marca pós-impacto). Use transferidor sobre o croqui em escala ou as coordenadas da tela de medidas.',
      'Percursos pós-impacto de cada veículo, do sítio à posição final, para calcular u₁ e u₂ (frenagem, rolamento, deslizamento tombado). Use "usar resultado de outro cálculo".',
      'Massas: peso em ordem de marcha mais ocupantes e carga.',
      'Fotografe as marcas de saída de cada veículo e o giro (rotação) que eles sofreram.',
    ],
    texto(p, r) { const v2 = this._faixa(p, 'v2'); return `Velocidades no instante da colisão calculadas pelo Princípio da Conservação da Quantidade de Movimento em duas dimensões (ALMEIDA, 2010, cap. 11; NEGRINI NETO e KLEINÜBING), decompondo as quantidades de movimento nos eixos x e y, com massas de ${f1(n(p.m1))} kg e ${f1(n(p.m2))} kg, ângulos de entrada de ${f1(n(p.a1) || 0)}° e ${f1(n(p.a2_min))}°, ângulos de saída de ${f1(n(p.b1_min))}° a ${f1(n(p.b1_max ?? p.b1_min))}° e ${f1(n(p.b2_min))}° a ${f1(n(p.b2_max ?? p.b2_min))}°, e velocidades pós-impacto obtidas pelos percursos até a imobilização. V1: ${f1(r.min)} a ${f1(r.max)} km/h${v2 ? `; V2: ${f1(v2.min)} a ${f1(v2.max)} km/h` : ''}.`; },
  },
  {
    id: 'evitabilidade',
    titulo: 'Evitabilidade (distância de parada × distância disponível)',
    fonte: `${FONTE_NEGRINI}, cap. VII, itens 2, 3.1 e 6 (método da cinemática reversa; tempos de reação segundo Taoka)`,
    formula: 'Distância disponível: D = V₀·t + d_frenagem (ou medida pela visibilidade)\nDistância de parada: dp = V·t + V² ÷ (2·k·g)\nVelocidade-limite: V = k·g·(−t + √(t² + 2·D ÷ (k·g)))\nImpacto na velocidade permitida: V′ = √(2·k·g·(dp − D))',
    entradas: [
      { k: 'v0', label: 'Velocidade de tráfego de V1 antes da reação (km/h; resultado da frenagem)', tipo: 'faixa' },
      { k: 'df', label: 'Frenagem de V1 antes do sítio de colisão (m)', tipo: 'm', medida: true },
      { k: 'dd', label: 'Ou distância disponível medida (ponto de percepção ao sítio, pela visibilidade) (m)', tipo: 'm', medida: true, opcional: true },
      { k: 'tr', label: 'Tempo de percepção e reação (s)', tipo: 'faixa', padrao: [0.75, 1.5], presets: [
        ['Evento esperado, condições favoráveis (0,5 a 0,75 s)', 0.5, 0.75],
        ['Esperado em condições adversas, ou inesperado em condições favoráveis (0,75 a 1,5 s)', 0.75, 1.5],
        ['Inesperado em condições adversas (1,5 a 1,8 s)', 1.5, 1.8]] },
      { k: 'k', label: 'Coeficiente de atrito', tipo: 'faixa' },
      { k: 'vp', label: 'Velocidade máxima permitida ou compatível com o local (km/h)', tipo: 'num' },
    ],
    _g(p) { return n(p.g) || G; },
    _disp(q) { return n(q.dd) ? n(q.dd) : (q.v0 === null ? null : ms(q.v0) * q.tr + (n(q.df) || 0)); },
    calcular(p) {
      const g = this._g(p);
      return faixa(p, ['v0', 'tr', 'k'], (q) => {
        const D = this._disp(q); if (!D || q.tr === null || !q.k) return null;
        const a = q.k * g; return kmh(a * (-q.tr + Math.sqrt(q.tr * q.tr + (2 * D) / a)));
      });
    },
    detalhe(p) {
      const g = this._g(p), vp = n(p.vp);
      const D = faixa(p, ['v0', 'tr'], (q) => this._disp(q));
      const out = [];
      if (D) out.push(`Distância disponível (percepção → sítio): ${f1(D.min)} a ${f1(D.max)} m`);
      if (vp) {
        const dp = faixa(p, ['tr', 'k'], (q) => (q.k ? ms(vp) * q.tr + ms(vp) ** 2 / (2 * q.k * g) : null));
        if (dp) out.push(`Distância de parada a ${f1(vp)} km/h: ${f1(dp.min)} a ${f1(dp.max)} m`);
        const folga = faixa(p, ['v0', 'tr', 'k'], (q) => { const d = this._disp(q); return d && q.k ? d - (ms(vp) * q.tr + ms(vp) ** 2 / (2 * q.k * g)) : null; });
        if (folga) {
          const conc = folga.min >= 0 ? 'evitavel' : folga.max < 0 ? 'inevitavel' : 'indeterminado';
          out.push(conc === 'evitavel' ? `Na velocidade de ${f1(vp)} km/h o veículo pararia antes do sítio em toda a faixa considerada: acidente EVITÁVEL nessa velocidade.`
            : conc === 'inevitavel' ? `Mesmo a ${f1(vp)} km/h o veículo não pararia antes do sítio em toda a faixa considerada: acidente INEVITÁVEL para esse condutor nessa velocidade.`
            : `Dentro da faixa de parâmetros, o resultado muda de evitável para inevitável: conclusão INDETERMINADA; restrinja os parâmetros ou declare a limitação.`);
          const vi = faixa(p, ['v0', 'tr', 'k'], (q) => { const d = this._disp(q); if (!d || !q.k) return null; const x = 2 * q.k * g * ((ms(vp) * q.tr + ms(vp) ** 2 / (2 * q.k * g)) - d); return x > 0 ? kmh(Math.sqrt(x)) : 0; });
          if (vi && vi.max > 0) out.push(`Velocidade com que atingiria o sítio trafegando a ${f1(vp)} km/h: ${f1(vi.min)} a ${f1(vi.max)} km/h.`);
          this._conc = conc;
        }
      }
      return out;
    },
    medir: [
      'Ponto de percepção: quando há marca de frenagem, ele fica a V₀·t antes do início da marca (o app calcula). Sem frenagem, só é possível pela visibilidade: meça do sítio de colisão até o ponto de onde o condutor poderia ver o perigo (raio visual, obstáculos, curvas, iluminação).',
      'Meça a frenagem anterior ao sítio de colisão separadamente da frenagem pós-impacto.',
      'Tempo de reação (Negrini, cap. VII, item 6): até 0,75 s para evento esperado em condições favoráveis; 0,75 a 1,5 s para evento esperado em condições adversas ou inesperado em condições favoráveis; 1,5 s ou mais para evento inesperado em condições adversas (Taoka admite cerca de 1,8 s).',
      'Registre as condições de visibilidade e iluminação no horário do fato para justificar a faixa de tempo de reação.',
      'Velocidade permitida: placa no trecho ou limite do CTB, art. 61, para a via sem sinalização.',
    ],
    texto(p, r) {
      const det = this.detalhe(p);
      return `Análise de evitabilidade pelo método da cinemática reversa (NEGRINI NETO e KLEINÜBING, cap. VII), com tempo de percepção e reação entre ${f2(n(p.tr_min))} e ${f2(n(p.tr_max))} s e coeficiente de atrito entre ${f2(n(p.k_min))} e ${f2(n(p.k_max))}. ${frases(det)} A velocidade máxima com que o condutor conseguiria parar antes do sítio de colisão está entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
  },
  {
    id: 'parabrisa',
    titulo: 'Atropelamento: velocidade pelo rompimento do para-brisa',
    fonte: `${FONTE_LINO}, cap. 17, eq. 17.2`,
    formula: 'V = √( 2·R·A·d ÷ m )   R em N/cm², A = π·r² em cm², d (afundamento) em m, m em kg\nÉ a parcela de velocidade gasta para romper o vidro: velocidade mínima no impacto.',
    entradas: [
      { k: 'm', label: 'Massa do veículo atropelador (kg)', tipo: 'num' },
      { k: 'diam', label: 'Diâmetro da área de quebramento do para-brisa (cm)', tipo: 'faixa' },
      { k: 'afund', label: 'Afundamento médio do para-brisa (cm)', tipo: 'faixa' },
      { k: 'R', label: 'Resistência à compressão do vidro (kgf/cm², dado do fabricante)', tipo: 'faixa' },
    ],
    calcular(p) {
      const m = n(p.m); if (!m) return null;
      return faixa(p, ['diam', 'afund', 'R'], (q) => (q.diam && q.afund && q.R ? kmh(Math.sqrt((2 * q.R * 9.8 * Math.PI * (q.diam / 2) ** 2 * (q.afund / 100)) / m)) : null));
    },
    medir: [
      'Meça o diâmetro da região de quebramento (a "teia" em torno do ponto de impacto) em duas direções e use a faixa entre elas.',
      'Meça o afundamento no centro da região: régua apoiada nas bordas íntegras do vidro e trena até o ponto mais fundo, por dentro ou por fora.',
      'Fotografe com escala, de frente e de perfil.',
      'A resistência à compressão do vidro depende do fabricante: registre marca e gravação do vidro (canto inferior) para obter o dado. O livro usa 245 a 250 kgf/cm² nos exemplos.',
      'O resultado é só a parcela gasta no rompimento: é uma velocidade mínima de impacto.',
    ],
    texto(p, r) { return `Velocidade mínima de impacto estimada pela energia necessária ao rompimento do para-brisa (ALMEIDA, 2010, cap. 17), considerando massa de ${f1(n(p.m))} kg, quebramento com diâmetro entre ${f1(n(p.diam_min))} e ${f1(n(p.diam_max ?? p.diam_min))} cm, afundamento entre ${f1(n(p.afund_min))} e ${f1(n(p.afund_max ?? p.afund_min))} cm e resistência do vidro entre ${f1(n(p.R_min))} e ${f1(n(p.R_max ?? p.R_min))} kgf/cm²: entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
  },
  {
    id: 'atropelamento',
    titulo: 'Atropelamento: causa determinante (método PPP × PNE)',
    fonte: `${FONTE_LINO_PPP}; exercícios compilados de ARAGÃO, R. F. Acidentes de Trânsito: aspectos técnicos e jurídicos; velocidades de pedestre de Casteel e Moss`,
    formula: 'Tempo base: tb = travessia ÷ V pedestre   Velocidade no impacto: Vic = √(Vt² − 2·k·g·df)\nTempo de frenagem antes do sítio: tf = (Vt − Vic) ÷ (k·g)   tr = tb − tf\nPPP = df + Vt·tr (tr ≥ 0)  ou  df − (Vt·|tr| − ½·k·g·tr²) (tr < 0)\nPNE = V·tp + V² ÷ (2·k·g)   PNEc com a menor entre Vt e a de placa; PNEv com Vt',
    entradas: [
      { k: 'xp', label: 'Travessia do pedestre: do bordo da pista até o sítio de colisão (m)', tipo: 'm', medida: true },
      { k: 'vped', label: 'Velocidade do pedestre (m/s)', tipo: 'faixa', padrao: [1.75, 2.0], presets: [
        ['5 a 9 anos (2,42 m/s)', 2.42, 2.42], ['10 a 14 anos (2,11)', 2.11, 2.11], ['15 a 19 anos (2,08)', 2.08, 2.08], ['20 a 24 anos (1,86)', 1.86, 1.86],
        ['25 a 34 anos (1,97)', 1.97, 1.97], ['35 a 44 anos (1,94)', 1.94, 1.94], ['45 a 54 anos (1,75)', 1.75, 1.75], ['55 a 64 anos (1,67)', 1.67, 1.67],
        ['Acima de 65 anos (1,47)', 1.47, 1.47], ['Idade desconhecida: média masculina (2,00)', 2.0, 2.0], ['Idade desconhecida: média feminina (1,75)', 1.75, 1.75], ['Idade e sexo desconhecidos (1,75 a 2,00)', 1.75, 2.0]] },
      { k: 'vt', label: 'Velocidade total do veículo antes da frenagem (km/h; resultado do cálculo de frenagem)', tipo: 'faixa' },
      { k: 'df', label: 'Frenagem anterior ao sítio de colisão (m; 0 se não houve)', tipo: 'm', medida: true, padrao: 0 },
      { k: 'k', label: 'Coeficiente de atrito', tipo: 'faixa' },
      { k: 'tp', label: 'Tempo de percepção e reação (s)', tipo: 'faixa', padrao: [1.0, 1.0], presets: [
        ['Dia, sem interferências (1,0 s)', 1.0, 1.0], ['Noite, ou chuva de dia (1,5 s)', 1.5, 1.5], ['Faixa entre os dois (1,0 a 1,5 s)', 1.0, 1.5]] },
      { k: 'vp', label: 'Velocidade de placa ou da via (km/h)', tipo: 'num' },
    ],
    _g(p) { return n(p.g) || G; },
    _ponto(q, g) {
      const vt = ms(q.vt), df = n(q.df) || 0, a = q.k * g, xp = n(q.xp);
      if (!vt || !a || !xp || !q.vped) return null;
      const v2 = vt * vt - 2 * a * df; if (v2 < 0) return null;
      const vic = Math.sqrt(v2), tb = xp / q.vped, tf = (vt - vic) / a, tr = tb - tf;
      const ppp = tr >= 0 ? df + vt * tr : df - (vt * -tr - 0.5 * a * tr * tr);
      const pne = (v) => v * q.tp + (v * v) / (2 * a);
      const vp = n(q.vp) ? ms(n(q.vp)) : vt;
      return { vic, tb, tf, tr, ppp, pnec: pne(Math.min(vt, vp)), pnev: pne(vt) };
    },
    _faixa(p, campo) { const g = this._g(p); return faixa(p, ['vped', 'vt', 'k', 'tp'], (q) => { const r = this._ponto(q, g); return r ? r[campo] : null; }); },
    calcular(p) { const r = this._faixa(p, 'vic'); return r && { min: kmh(r.min), max: kmh(r.max) }; },
    detalhe(p) {
      const F = (c) => this._faixa(p, c), ppp = F('ppp'), pnec = F('pnec'), pnev = F('pnev'), tb = F('tb');
      if (!ppp || !pnec) return [];
      const fx = (r, u) => (Math.abs(r.max - r.min) < 0.05 ? `${f1(r.min)} ${u}` : `${f1(r.min)} a ${f1(r.max)} ${u}`);
      const out = [
        `Tempo base (travessia do pedestre): ${fx(tb, 's')}`,
        `PPP (onde o veículo estava quando o pedestre entrou na pista): ${fx(ppp, 'm')} antes do sítio de colisão`,
        `PNEc (não escapada na velocidade de comparação): ${fx(pnec, 'm')}`,
        `PNEv (não escapada na velocidade real): ${fx(pnev, 'm')}`];
      const dif = (a, b) => faixa(p, ['vped', 'vt', 'k', 'tp'], (q) => { const r = this._ponto(q, this._g(p)); return r ? r[a] - r[b] : null; });
      const d1 = dif('ppp', 'pnec');
      if (d1.max < 0) out.push('PPP menor que o PNEc em toda a faixa: o condutor não conseguiria parar nem na velocidade de comparação. Causa determinante pelo método: ENTRADA INOPINADA DO PEDESTRE.');
      else if (d1.min < 0) out.push('A comparação PPP × PNEc muda de sinal dentro da faixa: conclusão INDETERMINADA. Restrinja os parâmetros ou declare a limitação.');
      else {
        out.push('PPP maior ou igual ao PNEc em toda a faixa: o condutor tinha condições de perceber, reagir e parar. Causa atribuída ao condutor.');
        const vt = n(p.vt_min), vp = n(p.vp); const d2 = dif('pnev', 'ppp');
        if (vp && vt > vp && d2.min > 0) out.push('Velocidade real acima da de placa e PNEv maior que o PPP: causa determinante VELOCIDADE EXCESSIVA.');
        else if (vp && vt > vp && d2.max > 0) out.push('PNEv × PPP muda de sinal dentro da faixa: não é possível afirmar se a velocidade excessiva foi determinante.');
        else out.push((n(p.df) || 0) > 0 ? 'Velocidade excessiva descartada como determinante e houve reação materializada (frenagem): causa determinante PERCEPÇÃO/REAÇÃO TARDIA do condutor.' : 'Velocidade excessiva descartada como determinante e não houve reação materializada: causa determinante AUSÊNCIA DE REAÇÃO do condutor.');
      }
      return out;
    },
    medir: [
      'Sítio de colisão: fragmentos, calçado, marcas de arrasto do pedestre, mudança nas marcas de frenagem. Ele define tudo o mais.',
      'Travessia do pedestre: do meio-fio (ou linha de bordo, ou limite do acostamento, ou limite da pista não pavimentada) até o sítio de colisão, perpendicular à via.',
      'Sentido da travessia: lesões, sede do impacto no veículo, sentido de projeção do corpo e testemunhas.',
      'Idade e sexo do pedestre: do BU ou do IML, para escolher a velocidade de caminhada (Casteel e Moss). Se houver indício de que corria, registre: a tabela é para passo normal.',
      'Frenagem: meça separadamente o trecho antes e depois do sítio de colisão. A velocidade total vem do método de frenagem com o comprimento total.',
      'Visibilidade e iluminação no horário do fato, para justificar o tempo de percepção e reação.',
      'Velocidade de placa no trecho (fotografe a placa) ou limite do CTB, art. 61.',
    ],
    texto(p, r) {
      const det = this.detalhe(p);
      return `Análise do atropelamento pelo método comparativo PPP × PNE (ALMEIDA, 2007), com travessia do pedestre de ${f2(n(p.xp))} m a ${f2(n(p.vped_min))}–${f2(n(p.vped_max ?? p.vped_min))} m/s (Casteel e Moss), velocidade total do veículo de ${f1(n(p.vt_min))}–${f1(n(p.vt_max ?? p.vt_min))} km/h, frenagem anterior ao sítio de colisão de ${f2(n(p.df) || 0)} m, coeficiente de atrito ${f2(n(p.k_min))}–${f2(n(p.k_max ?? p.k_min))} e tempo de percepção e reação ${f2(n(p.tp_min))}–${f2(n(p.tp_max ?? p.tp_min))} s. Velocidade no instante do atropelamento: ${f1(r.min)} a ${f1(r.max)} km/h. ${frases(det)}`;
    },
  },
];

export const metodo = (id) => METODOS.find((m) => m.id === id) || null;
export const fmtFaixa = (r, m) => (!r ? '—' : m && m.id === 'kmedio' ? `${f2(r.min)} a ${f2(r.max)}` : Math.abs(r.max - r.min) < 0.05 ? `${f1(r.min)} km/h` : `${f1(r.min)} a ${f1(r.max)} km/h`);

// Coeficientes de atrito pneu x pavimento (frenagem com rodas travadas).
// ALMEIDA (2010), cap. 9, Tabela 9.10; fonte original: NHTSA (1986). Conferida pelo perito em 08/12/2026.
// [superfície, seco <50 km/h, seco >50, molhado <50, molhado >50]
export const ATRITO = [
  ['Concreto novo e rugoso', [0.80, 1.20], [0.70, 1.00], [0.50, 0.80], [0.40, 0.75]],
  ['Concreto desgastado', [0.60, 0.80], [0.60, 0.75], [0.45, 0.70], [0.45, 0.65]],
  ['Concreto polido', [0.55, 0.75], [0.50, 0.65], [0.45, 0.65], [0.45, 0.60]],
  ['Asfalto novo', [0.80, 1.20], [0.65, 1.00], [0.50, 0.80], [0.45, 0.75]],
  ['Asfalto usado', [0.60, 0.80], [0.55, 0.70], [0.45, 0.70], [0.40, 0.65]],
  ['Asfalto polido', [0.55, 0.75], [0.45, 0.65], [0.45, 0.65], [0.40, 0.60]],
  ['Asfalto com excesso de alcatrão', [0.50, 0.60], [0.35, 0.60], [0.30, 0.60], [0.25, 0.55]],
  ['Cascalho compacto', [0.55, 0.85], [0.50, 0.80], [0.40, 0.80], [0.40, 0.60]],
  ['Cascalho solto', [0.40, 0.70], [0.40, 0.70], [0.45, 0.75], [0.45, 0.75]],
  ['Tijolo novo e rugoso', [0.75, 0.95], [0.60, 0.85], [0.50, 0.75], [0.45, 0.70]],
  ['Tijolo polido', [0.60, 0.80], [0.55, 0.75], [0.40, 0.70], [0.40, 0.60]],
  ['Rocha triturada', [0.55, 0.75], [0.55, 0.75], [0.55, 0.75], [0.55, 0.75]],
  ['Cinza compactada, escórias', [0.50, 0.70], [0.50, 0.70], [0.65, 0.75], [0.65, 0.75]],
  ['Neve compacta', [0.30, 0.55], [0.35, 0.55], [0.30, 0.60], [0.30, 0.60]],
  ['Neve solta', [0.10, 0.25], [0.10, 0.20], [0.30, 0.60], [0.30, 0.60]],
  ['Gelo', [0.10, 0.25], [0.07, 0.20], [0.05, 0.10], [0.05, 0.10]],
];
export const ATRITO_FONTE = 'ALMEIDA (2010), cap. 9, Tabela 9.10; fonte original: NHTSA, National Highway Traffic Safety Administration (1986)';
export const OUTROS_K = [
  ['Motocicleta deslizando tombada sobre asfalto', 0.55, 0.70], ['Metal (lataria) sobre asfalto', 0.40, 0.50],
  ['Corpo humano deslizando sobre asfalto', 0.80, 1.10], ['Rolamento livre, sem frenagem', 0.01, 0.02],
];

// Aplicabilidade de cada método: requisitos que o local precisa ter (o perito confere no local),
// locais ideais e limitações. Baseado nas mesmas fontes de cada método.
const APLICABILIDADE = {
  pcqm2d: {
    requisitos: [
      'Colisão em ângulo entre dois veículos (direções de entrada diferindo em pelo menos 15°).',
      'Sítio de colisão bem definido.',
      'Direções de entrada de cada veículo determináveis (via, marcas, sede dos danos).',
      'Posições finais não alteradas e trajetórias pós-impacto identificáveis (direção e percurso).',
      'Massas conhecidas.',
    ],
    ideais: ['Cruzamentos e interceptações (colisões transversais ou oblíquas).', 'Veículos que se separam com trajetórias bem marcadas, ou que seguem acoplados.', 'Pouco giro após o impacto.'],
    limitacoes: [
      'Com direções de entrada quase paralelas (colisão traseira ou frontal), o sistema fica mal condicionado: use o método em linha, com uma velocidade obtida por outro método.',
      'Erros pequenos nos ângulos de saída geram erros grandes nas velocidades: use faixas de ângulo.',
      'Giros fortes e capotamentos dissipam energia não computada nas velocidades pós-impacto: o resultado tende a ser mínimo.',
      'Não considera impulsos externos durante o impacto (meio-fio, poste, terceiro veículo).',
      'Confira sempre a energia dissipada: se sair negativa, algum dado está errado.',
    ],
  },
  frenagem: {
    requisitos: [
      'Marcas de frenagem visíveis, com início e fim identificáveis.',
      'Marcas atribuíveis com segurança ao veículo (bitola, alinhamento com os rodados, continuidade até a posição final ou até o sítio de colisão).',
      'Tipo e estado do pavimento identificáveis, para escolher o coeficiente de atrito.',
      'Inclinação longitudinal mensurável.',
      'Se a frenagem terminou em colisão, velocidade de impacto (Vf) calculada por outro método. Sem ela, usando Vf = 0, o resultado fica abaixo da velocidade real: a energia gasta no impacto fica de fora, e o número só garante que o veículo estava a pelo menos aquela velocidade (limite inferior).',
    ],
    ideais: ['Trecho reto, pavimento homogêneo, seco e limpo (sem areia, óleo ou barro).', 'Marca contínua até a parada, em local preservado.'],
    limitacoes: [
      'Mesmo com Vf correto, o resultado é um limite inferior: a energia gasta antes de as marcas aparecerem (início da atuação do freio) não entra, então a velocidade real pode ser um pouco maior, nunca menor.',
      'O coeficiente de atrito tabelado é a maior fonte de incerteza; por isso o resultado sai em faixa.',
      'Freio ABS ou frenagem parcial não deixa marca contínua (use o método de ABS).',
      'Marca de derrapagem lateral (estrias diagonais) não é frenagem longitudinal: use o método da curva.',
      'Perda de carga ou massa durante a frenagem invalida a soma de parcelas.',
    ],
  },
  frenagem_abs: {
    requisitos: ['Veículo comprovadamente equipado com ABS.', 'Marcas claras e pontilhadas de ABS com início e fim identificáveis.', 'Pavimento identificável para escolher o atrito convencional.'],
    ideais: ['Pista seca, reta e homogênea (em pista molhada as marcas de ABS praticamente não aparecem).'],
    limitacoes: [
      'Tema controverso na literatura: o parâmetro de atrito limiar (0,3) é experimental e admitido como constante.',
      'Com aderência diferente entre os lados do veículo (duas rodas no acostamento), o espaço de frenagem com ABS pode aumentar cerca de 70% (NHTSA, citado por NEGRINI): o método perde validade.',
      'Em curvas o ABS pode não atuar plenamente.',
      'ALMEIDA (2010) prefere o PCQM gráfico para veículos com ABS: se possível, confirme por outro método.',
    ],
  },
  curva: {
    requisitos: [
      'Marca de derrapagem lateral em arco (estrias diagonais), deixada pelo veículo ao sair da trajetória; ou trajetória curva bem materializada.',
      'Marca longa o bastante para medir corda e flecha (de preferência no primeiro terço da marca).',
      'Superelevação (inclinação transversal) mensurável.',
    ],
    ideais: ['Curva de raio aproximadamente constante.', 'Pavimento homogêneo e marca nítida do pneu externo.'],
    limitacoes: [
      'Sem marca de derrapagem, o resultado é só a velocidade-limite que a curva comporta: não prova que o veículo estava nela.',
      'Corda curta ou flecha pequena aumentam muito o erro do raio.',
      'Veículos altos (caminhões, utilitários) podem tombar antes de derrapar.',
    ],
  },
  lancamento: {
    requisitos: [
      'Ponto de decolagem (borda, rampa, barranco) e ponto do primeiro contato com o solo identificáveis.',
      'Altura de queda e alcance horizontal mensuráveis entre esses dois pontos.',
      'Inclinação da rampa de saída mensurável.',
    ],
    ideais: ['Voo livre, sem obstáculos (árvores, cercas, postes) entre a decolagem e o primeiro contato.', 'Primeiro impacto marcado no solo (sulco, marca de pneu, fragmentos).'],
    limitacoes: [
      'Despreza a resistência do ar e trata o veículo como ponto (centro de massa aproximado).',
      'Se o veículo tocou algo durante o voo, o método não vale.',
      'Medir até a posição final, e não até o primeiro contato, superestima a velocidade.',
    ],
  },
  motoqueiro: {
    requisitos: [
      'Colisão frontal da motocicleta contra obstáculo que a detém bruscamente, com projeção do condutor para a frente.',
      'Sítio de colisão e primeiro ponto de contato do corpo com o solo identificáveis (marca, sangue, capacete, vestes).',
      'Altura do centro de massa do condutor sobre a moto estimável.',
    ],
    ideais: ['Corpo projetado livremente, sem bater no outro veículo ou em obstáculos.', 'Pavimento que registre o primeiro contato.'],
    limitacoes: [
      'Se só a posição final do corpo é conhecida, o alcance inclui o deslizamento: calcule o deslizamento à parte e some as parcelas.',
      'O ângulo de lançamento (10° a 15°) é adotado, não medido.',
      'Dá a velocidade da moto no impacto, não antes da frenagem.',
    ],
  },
  danos_auto: {
    requisitos: ['Deformação frontal do veículo por impacto contra obstáculo fixo ou equivalente.', 'Danos claramente atribuíveis a este evento (sem avarias antigas).'],
    ideais: ['Colisão frontal contra objeto rígido (muro, poste largo, árvore).'],
    limitacoes: [
      'Tabela de médias de crash test (Endo): aproximação; nunca use isolada.',
      'A energia de deformação depende da massa: os mesmos danos num veículo pesado correspondem a velocidade menor (ALMEIDA, 2010, cap. 9).',
      'Não se aplica a impactos laterais ou traseiros.',
    ],
  },
  danos_moto: {
    requisitos: ['Colisão frontal da motocicleta.', 'Encurtamento da distância entre eixos mensurável, comparado com a especificação do modelo.'],
    ideais: ['Impacto frontal contra obstáculo rígido ou lateral de automóvel.'],
    limitacoes: ['Equações obtidas de poucos testes (Fricke: motos de 90 a 750 cc, até 64 km/h): fora dessa faixa, é extrapolação.', 'Aproximação: use como parcela, não isoladamente.'],
  },
  soma: {
    requisitos: ['Cada parcela calculada por um método próprio, sobre trechos que não se sobrepõem.', 'Todas as parcelas do mesmo veículo.'],
    ideais: ['Sequência bem definida: frenagem, impacto (danos), deslizamento ou lançamento.'],
    limitacoes: ['Velocidades não se somam diretamente: só a soma quadrática (energia) é válida.', 'Não vale se houve grande perda de massa ou carga.', 'O erro de cada parcela entra no total.'],
  },
  kmedio: {
    requisitos: ['Veículos acoplados percorrendo juntos o trecho pós-colisão.', 'Massas e coeficiente de cada um conhecidos.'],
    ideais: ['Colisão traseira ou atropelamento de moto em que os veículos seguem engatados até parar.'],
    limitacoes: ['Supõe a mesma desaceleração para o conjunto: se os veículos se separaram, não use.'],
  },
  pcqm1d: {
    requisitos: [
      'Colisão em linha: veículos na mesma direção (mesmo sentido ou sentidos opostos), sem ângulo relevante.',
      'Sítio de colisão bem definido.',
      'Posições finais dos dois veículos não alteradas e percursos pós-impacto mensuráveis.',
      'Massas conhecidas (documento ou ficha técnica, mais ocupantes e carga).',
    ],
    ideais: ['Colisão traseira ou frontal alinhada, sem giro significativo após o impacto.', 'Colisão contra animal de grande porte com acoplamento.'],
    limitacoes: [
      'Colisões em ângulo exigem o PCQM em duas dimensões.',
      'Giros e capotamentos após o impacto dissipam energia não computada: o resultado tende a ser mínimo.',
      'Quando a massa do outro corpo é muito maior, pequenos erros nas velocidades pós-impacto viram grandes erros no resultado.',
    ],
  },
  evitabilidade: {
    requisitos: [
      'Sítio de colisão definido.',
      'Ponto de percepção determinável: pela visibilidade medida no local ou pela marca de frenagem somada ao tempo de reação.',
      'Velocidade do veículo calculada por método válido.',
      'Pavimento identificável para o coeficiente de atrito.',
    ],
    ideais: ['Frenagem marcada antes do sítio de colisão.', 'Obstáculo parado ou que surge de ponto bem definido (animal, veículo parado, objeto na pista).'],
    limitacoes: [
      'O resultado depende muito do tempo de reação adotado: justifique a escolha no laudo.',
      'Considera só a parada por frenagem; não avalia manobra de desvio.',
      'O ponto de percepção calculado é o mais cedo possível, não necessariamente o real.',
      'Para pedestre atravessando, prefira o método de atropelamento PPP × PNE.',
    ],
  },
  parabrisa: {
    requisitos: [
      'Para-brisa laminado com quebramento em "teia" causado pelo corpo do pedestre.',
      'Diâmetro e afundamento da área de quebramento mensuráveis.',
      'Massa do veículo conhecida e resistência do vidro obtida ou adotada com justificativa.',
    ],
    ideais: ['Veículo de passeio, impacto na região central do para-brisa, vidro sem trincas anteriores.'],
    limitacoes: [
      'Dá só a parcela gasta no rompimento: é uma velocidade mínima de impacto.',
      'A resistência do vidro raramente vem do fabricante: declare o valor adotado.',
      'Remoção da vítima ou manuseio do veículo pode alterar o afundamento.',
    ],
  },
  atropelamento: {
    requisitos: [
      'Atropelamento clássico: pedestre atravessando a pista e veículo no sentido regular da via.',
      'Sítio de colisão definido.',
      'Bordo da pista de onde o pedestre partiu e sentido da travessia determinados (lesões, sede do impacto, projeção, testemunhas).',
      'Velocidade total do veículo calculada por outro método (frenagem, para-brisa, projeção).',
      'Idade do pedestre conhecida, ou adoção justificada da média.',
    ],
    ideais: ['Travessia perpendicular, em passo normal.', 'Via com bordo bem definido (meio-fio, linha de bordo, acostamento) e frenagem marcada.'],
    limitacoes: [
      'Supõe travessia perpendicular e velocidade constante do pedestre: corrida, hesitação ou travessia diagonal alteram o tempo base.',
      'Não se aplica a pedestre parado na pista, andando no sentido longitudinal ou fora da pista.',
      'A tabela de Casteel e Moss é estrangeira e para passo normal.',
      'O tempo de reação adotado muda o PNE: justifique a escolha.',
    ],
  },
};
for (const m of METODOS) Object.assign(m, APLICABILIDADE[m.id] || {});

// O que o número do resultado representa na dinâmica do acidente.
const SIGNIFICADO = {
  frenagem: ['início da frenagem', 'Velocidade no início da frenagem (no começo da marca). Se a frenagem terminou em colisão, o resultado só é a velocidade antes de frear quando a velocidade de impacto (Vf) foi informada; com Vf = 0 ele é apenas a parcela da frenagem. É um valor mínimo: a energia gasta antes de a marca aparecer não entra.'],
  frenagem_abs: ['início da frenagem ABS', 'Velocidade no início da frenagem com ABS (no começo da primeira marca). É um valor mínimo.'],
  curva: ['limite na curva', 'Velocidade-limite para descrever a curva sem derrapar. Havendo marca de derrapagem lateral, é a velocidade do veículo no início da derrapagem.'],
  lancamento: ['na saída da pista', 'Velocidade no instante em que o veículo deixou o solo, no ponto de decolagem (borda, rampa ou barranco).'],
  motoqueiro: ['moto no impacto', 'Velocidade da motocicleta no instante da colisão, quando o condutor foi projetado. Não inclui frenagem anterior: some-a com a soma de parcelas.'],
  danos_auto: ['parcela de danos', 'Não é a velocidade do veículo: é a parcela de velocidade gasta nas deformações. Entra na soma de parcelas.'],
  danos_moto: ['parcela de danos', 'Não é a velocidade da moto: é a parcela de velocidade gasta nas deformações. Entra na soma de parcelas.'],
  soma: ['velocidade total', 'Velocidade total no início do primeiro trecho somado (normalmente, antes da frenagem).'],
  kmedio: ['k médio', 'Não é velocidade: é o coeficiente de atrito do conjunto acoplado, para usar no cálculo de frenagem pós-impacto.'],
  pcqm2d: ['V1 no impacto', 'Velocidades de V1 (resultado principal) e de V2 (no detalhe) imediatamente antes da colisão, no instante do impacto. Para a velocidade antes da frenagem, use cada uma como Vf na frenagem anterior ao sítio.'],
  pcqm1d: ['V1 no impacto', 'Velocidade de V1 imediatamente antes da colisão (no instante do impacto), e não antes da frenagem.'],
  evitabilidade: ['máx. para parar', 'Velocidade máxima que o veículo poderia ter no ponto de percepção para conseguir parar antes do sítio de colisão. Não é a velocidade real do veículo.'],
  parabrisa: ['mínima no atropelamento', 'Velocidade mínima do veículo no instante do atropelamento: só a parcela gasta para romper o para-brisa.'],
  atropelamento: ['no atropelamento', 'Velocidade do veículo no instante do atropelamento, ao fim da frenagem anterior ao sítio de colisão. A velocidade antes da frenagem é a informada como velocidade total.'],
};
for (const m of METODOS) if (SIGNIFICADO[m.id]) [m.momento, m.significado] = SIGNIFICADO[m.id];
