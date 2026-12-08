// Fase 3: cálculo de velocidade. Cada método tem fonte, entradas, cálculo em faixa,
// orientação de medição e texto de metodologia para o laudo.
// Unidades internas: m, m/s, graus. Resultados exibidos em km/h.
export const G = 9.8; // valor adotado na fonte principal (Lino Leite, cap. 9)
const rad = (g) => (g * Math.PI) / 180;
const kmh = (ms) => ms * 3.6;
const ms = (k) => k / 3.6;
const n = (v) => { if (v === '' || v === null || v === undefined) return null; const x = +String(v).replace(',', '.'); return isNaN(x) ? null : x; };
const f1 = (x) => (x === null || !isFinite(x) ? '—' : x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const f2 = (x) => (x === null || !isFinite(x) ? '—' : x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export const FONTE_LINO = 'LEITE, Lino. Manual de Perícias em Acidentes de Trânsito';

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
      { k: 'vf', label: 'Velocidade ao fim da frenagem (km/h; 0 se parou; use a velocidade de impacto se colidiu)', tipo: 'faixa', padrao: 0 },
    ],
    calcular(p) {
      const keys = ['k1', 'vf'].concat(n(p.d2) ? ['k2'] : []);
      return faixa(p, keys, (q) => {
        let s = (q.vf ? ms(q.vf) : 0) ** 2;
        for (const i of [1, 2]) {
          const d = n(q['d' + i]); if (!d) continue;
          const k = q['k' + i]; if (k === null) return null;
          s += 2 * G * d * (k + Math.sin(rad(n(q['t' + i]) || 0)));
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
      'Veículo com ABS pode não deixar marcas: sem marca, não use este método.',
    ],
    texto(p, r) {
      return `Velocidade estimada pelo Princípio da Conservação da Energia (equação de Torricelli), considerando o percurso de frenagem de ${f2(n(p.d1))} m${n(p.d2) ? ` e ${f2(n(p.d2))} m em segundo pavimento` : ''}, coeficiente de atrito entre ${f2(n(p.k1_min))} e ${f2(n(p.k1_max))}${n(p.t1) ? `, inclinação de ${f1(n(p.t1))}°` : ''} e velocidade ao fim do percurso de ${f1(n(p.vf_min) || 0)} a ${f1(n(p.vf_max) || n(p.vf_min) || 0)} km/h (LEITE, cap. 9). Resultado: velocidade mínima no início da frenagem entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
    },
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
      return `Raio de curvatura de ${f2(this.raio(p))} m${n(p.raio) ? '' : `, obtido pela corda de ${f2(n(p.corda))} m e flecha de ${f2(n(p.flecha))} m`}, coeficiente de atrito entre ${f2(n(p.k_min))} e ${f2(n(p.k_max))} e superelevação de ${f1(n(p.sup) || 0)}°. A velocidade limite para descrever a curva sem derrapar, pela igualdade entre a força de atrito e a força centrípeta (LEITE, cap. 13), está entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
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
      return `Velocidade de saída da pista calculada pela composição de movimento horizontal uniforme e queda livre (LEITE, cap. 12), com alcance horizontal de ${f2(n(p.X))} m, altura de queda de ${f2(n(p.H))} m e inclinação de ${f1(n(p.th_min) || 0)}° a ${f1(n(p.th_max) ?? n(p.th_min) ?? 0)}°: entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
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
      return `Velocidade da motocicleta no instante da colisão estimada pelo lançamento do condutor (LEITE, cap. 12, item 5), com alcance de ${f2(n(p.X))} m, altura de ${f2(n(p.H))} m e ângulo de lançamento entre ${f1(n(p.th_min))}° e ${f1(n(p.th_max))}°: entre ${f1(r.min)} e ${f1(r.max)} km/h.`;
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
    medir: ['Fotografe e descreva as deformações da parte frontal; meça a profundidade da deformação a partir da posição original do para-choque.', 'Use apenas como parcela complementar, nunca isoladamente (LEITE, cap. 9).'],
    texto(p, r) { return `Parcela de velocidade correspondente às avarias ("${p.avaria}"), estimada pela Tabela 9.02 de LEITE (cap. 9): ${f1(r.min)} a ${f1(r.max)} km/h. Valor aproximado, usado apenas como parcela de energia.`; },
  },
  {
    id: 'danos_moto',
    titulo: 'Velocidade de danos (motocicleta: encurtamento entre eixos)',
    fonte: `${FONTE_LINO}, cap. 9, item 4, eq. 9.08 (Fricke) e 9.09 (Irureta)`,
    formula: 'V = 1,6·X + 12 (Fricke)  e  V = (5/3)·X + 5 (Irureta), X em cm',
    entradas: [{ k: 'X', label: 'Encurtamento da distância entre eixos (cm)', tipo: 'num' }],
    calcular(p) { const X = n(p.X); if (!X) return null; const a = 1.6 * X + 12, b = (5 / 3) * X + 5; return { min: Math.min(a, b), max: Math.max(a, b) }; },
    medir: ['Meça a distância entre eixos da moto danificada e compare com a especificação do modelo (manual ou moto igual).', 'Choques frontais contra obstáculo ou veículo; parcela aproximada.'],
    texto(p, r) { return `Encurtamento de ${f1(n(p.X))} cm na distância entre eixos da motocicleta, correspondente, pelas equações de Fricke e de Irureta (apud LEITE, cap. 9), a velocidade de danos entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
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
    medir: ['Use quando o veículo dissipou energia em etapas: frenagem, danos, deslizamento após o impacto, lançamento.', 'Só some parcelas do mesmo veículo e quando não houver grande perda de massa ou carga (LEITE, cap. 9).'],
    texto(p, r) { return `Velocidade total pela soma quadrática das parcelas de energia (LEITE, cap. 9, eq. 9.03): entre ${f1(r.min)} e ${f1(r.max)} km/h.`; },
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
    texto(p, r) { return `Coeficiente de atrito médio ponderado pelas massas (LEITE, cap. 9, eq. 9.10): entre ${f2(r.min)} e ${f2(r.max)}.`; },
  },
];

export const metodo = (id) => METODOS.find((m) => m.id === id) || null;
export const fmtFaixa = (r, m) => (!r ? '—' : m && m.id === 'kmedio' ? `${f2(r.min)} a ${f2(r.max)}` : Math.abs(r.max - r.min) < 0.05 ? `${f1(r.min)} km/h` : `${f1(r.min)} a ${f1(r.max)} km/h`);

// Coeficientes de atrito pneu x pavimento (veículo de passeio, frenagem com rodas travadas).
// Traffic Institute, Northwestern University (Baker), reproduzida por LEITE, cap. 9, Tabela 9.10.
// [superfície, seco <50 km/h, seco >50, molhado <50, molhado >50]
export const ATRITO = [
  ['Concreto novo, rugoso', [0.80, 1.20], [0.70, 1.00], [0.50, 0.80], [0.40, 0.75]],
  ['Concreto desgastado pelo tráfego', [0.60, 0.80], [0.60, 0.75], [0.45, 0.70], [0.45, 0.65]],
  ['Concreto polido', [0.55, 0.75], [0.50, 0.65], [0.45, 0.65], [0.45, 0.60]],
  ['Asfalto novo, rugoso', [0.80, 1.20], [0.65, 1.00], [0.50, 0.80], [0.45, 0.75]],
  ['Asfalto desgastado pelo tráfego', [0.60, 0.80], [0.55, 0.70], [0.45, 0.70], [0.40, 0.65]],
  ['Asfalto polido', [0.55, 0.75], [0.45, 0.65], [0.45, 0.65], [0.40, 0.60]],
  ['Asfalto com excesso de alcatrão (exsudado)', [0.50, 0.60], [0.35, 0.60], [0.30, 0.60], [0.25, 0.55]],
  ['Paralelepípedo / tijolo novo', [0.75, 0.95], [0.60, 0.85], [0.50, 0.75], [0.45, 0.70]],
  ['Paralelepípedo / tijolo polido', [0.60, 0.80], [0.55, 0.75], [0.40, 0.65], [0.40, 0.60]],
  ['Cascalho compactado', [0.55, 0.85], [0.50, 0.80], [0.40, 0.80], [0.40, 0.60]],
  ['Cascalho solto', [0.40, 0.70], [0.40, 0.70], [0.45, 0.75], [0.45, 0.75]],
  ['Rocha triturada', [0.55, 0.75], [0.55, 0.75], [0.55, 0.75], [0.55, 0.75]],
];
export const ATRITO_FONTE = 'Traffic Institute, Northwestern University, reproduzida em LEITE, cap. 9, Tabela 9.10 (conferir com o livro antes do uso no laudo)';
export const OUTROS_K = [
  ['Motocicleta deslizando tombada sobre asfalto', 0.55, 0.70], ['Metal (lataria) sobre asfalto', 0.40, 0.50],
  ['Corpo humano deslizando sobre asfalto', 0.80, 1.10], ['Rolamento livre, sem frenagem', 0.01, 0.02],
];
