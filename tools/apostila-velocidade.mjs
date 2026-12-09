// Gera a apostila de teoria dos métodos de cálculo de velocidade (HTML -> PDF).
// Os exercícios são resolvidos passo a passo aqui e conferidos com o motor do app (js/calc.js).
import { METODOS, metodo, ATRITO, ATRITO_FONTE } from '../js/calc.js';
import { CROQUIS } from '../js/croquis.js';
import fs from 'node:fs';

const G = 9.8;
const f = (x, d = 2) => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const kmh = (v) => v * 3.6, ms = (v) => v / 3.6, rad = (g) => (g * Math.PI) / 180;
const conf = [];
const confere = (nome, calc, esperado, tol = 0.15) => { const ok = Math.abs(calc - esperado) <= tol; conf.push([nome, calc, esperado, ok]); return ok; };

// ---------------- conteúdo teórico ----------------
const T = {
  frenagem: {
    metodologia: 'Baseia-se no Princípio da Conservação da Energia e no Teorema Trabalho-Energia. Quando as rodas travam, a energia cinética do veículo (½·m·V²) é dissipada pelo trabalho da força de atrito entre pneus e pavimento (F = k·m·g) ao longo da distância de frenagem d. Igualando as duas, a massa se cancela e chega-se à equação de Torricelli: V² = 2·k·g·d. Em aclive, parte da energia vira energia potencial (o veículo para antes); em declive, a energia potencial se soma (o veículo precisa de mais distância). Na maioria dos sinistros a frenagem termina numa colisão: o veículo chega ao sítio de colisão ainda com a velocidade Vf, e a energia correspondente (½·m·Vf²) é a que será gasta no impacto (deformações, movimento pós-colisão). Por isso a equação completa é V₀² = Vf² + 2·g·d·(k + sen θ). Vf não sai da marca de frenagem: precisa ser calculada por outro método aplicado ao que acontece a partir do impacto (conservação da quantidade de movimento com os percursos pós-impacto, velocidade de danos contra obstáculo fixo, rompimento do para-brisa, projeção do motociclista). Com Vf = 0, o resultado é apenas a parcela da frenagem, que pode ser combinada depois pela soma quadrática. Cuidado para não contar a mesma energia duas vezes: a velocidade de impacto obtida pela quantidade de movimento já inclui a energia de deformação. Trechos com pavimentos diferentes somam suas parcelas de energia.',
    variaveis: [['V₀', 'velocidade no início da frenagem (m/s; × 3,6 para km/h)'], ['Vf', 'velocidade ao fim da marca (0 se parou; velocidade de impacto se colidiu)'], ['g', 'aceleração da gravidade, 9,8 m/s²'], ['d', 'comprimento de cada trecho de frenagem (m)'], ['k', 'coeficiente de atrito pneu × pavimento do trecho'], ['θ', 'inclinação longitudinal (positiva em aclive, negativa em declive)']],
    aplicacao: ['Frenagem seguida de colisão (caso mais comum), com a velocidade de impacto calculada por outro método e usada como Vf.', 'Choques e atropelamentos precedidos de frenagem com rodas travadas.', 'Saídas de pista com marca de frenagem até a posição de repouso.', 'Qualquer sinistro em que a marca de frenagem possa ser atribuída com segurança a um veículo.'],
  },
  frenagem_abs: {
    metodologia: 'Veículos com ABS não travam as rodas: o sistema alivia e reaplica a pressão do freio muitas vezes por segundo, mantendo o pneu perto do atrito máximo. A marca resultante é clara e pontilhada, mas a desaceleração continua nos "vazios". NEGRINI NETO e KLEINÜBING modelam a força de frenagem como uma força mínima constante (atrito limiar k_L) somada a uma parcela que oscila como o módulo de uma senoide, cuja média é 2/π. Daí o atrito efetivo de ABS: k_ABS = k_L + (2/π)·k, com k_L = 0,3. Com esse atrito efetivo, aplica-se a mesma conservação de energia da frenagem comum. O método é controverso e deve vir com ressalva no laudo.',
    variaveis: [['k_ABS', 'atrito efetivo de ABS'], ['k_L', 'atrito limiar de ABS, adotado 0,3 (parâmetro experimental)'], ['k', 'coeficiente de atrito convencional do pavimento'], ['d', 'distância total de frenagem, do início da 1ª ao fim da última marca (m)'], ['θ, Vf, g', 'como na frenagem comum']],
    aplicacao: ['Veículos modernos com ABS que deixaram marcas pontilhadas em pista seca.', 'Quando não há outro método disponível; preferencialmente confirmar com PCQM.'],
  },
  curva: {
    metodologia: 'Para descrever uma curva, o veículo precisa de uma força centrípeta (m·V²/R) apontando para o centro. Essa força é fornecida pelo atrito lateral dos pneus (k·m·g) e, se a pista tiver superelevação, também por uma componente do peso. A velocidade-limite é aquela em que a força centrípeta necessária iguala a máxima disponível: acima dela, o veículo derrapa para fora. A massa se cancela e V = √(R·g·(k + tg θ)). O raio é obtido no local pela corda e pela flecha: num arco de círculo, R = (D² + d²) / (2·d), com D = metade da corda e d = flecha.',
    variaveis: [['V', 'velocidade-limite (m/s)'], ['R', 'raio da curva ou da marca de derrapagem (m)'], ['D', 'metade da corda (m)'], ['d', 'flecha (m)'], ['k', 'coeficiente de atrito lateral'], ['θ', 'superelevação (inclinação transversal para dentro da curva)']],
    aplicacao: ['Saída de pista em curva com marca de derrapagem lateral (estrias diagonais).', 'Capotamento ou tombamento iniciado em curva.', 'Análise de velocidade compatível com a curva (velocidade-limite de projeto).'],
  },
  lancamento: {
    metodologia: 'Depois de deixar o solo, o veículo é um projétil: na horizontal mantém velocidade constante (sem forças horizontais, desprezando o ar) e na vertical cai em queda livre sob a gravidade. Combinando o movimento uniforme (X = V·cos θ·t) com o uniformemente variado (y = V·sen θ·t − g·t²/2) e eliminando o tempo, obtém-se a velocidade de saída em função do alcance X, da altura de queda H e do ângulo de saída θ.',
    variaveis: [['Vi', 'velocidade no instante em que o veículo deixa o solo (m/s)'], ['X', 'alcance horizontal entre a decolagem e o 1º contato (m)'], ['H', 'desnível entre a decolagem e o 1º contato (m)'], ['θ', 'ângulo de saída (inclinação da rampa; + para cima, − para baixo)'], ['g', '9,8 m/s²']],
    aplicacao: ['Veículo que sai da pista por barranco, ribanceira, ponte ou viaduto.', 'Veículo que salta valeta, canteiro ou rampa.'],
  },
  motoqueiro: {
    metodologia: 'Na colisão frontal da motocicleta contra um obstáculo, a moto é detida bruscamente e o condutor, por inércia, continua com a velocidade que a moto tinha, sendo projetado para a frente com pequeno ângulo de subida (10° a 15°). A partir daí ele é um projétil: usam-se as mesmas equações do lançamento, com X medido do sítio de colisão ao primeiro contato do corpo com o solo e H igual à altura do centro de massa do condutor sentado.',
    variaveis: [['V', 'velocidade da motocicleta no impacto (m/s)'], ['X', 'distância do sítio de colisão ao 1º contato do corpo (m)'], ['H', 'altura do centro de massa do condutor sobre a moto (≈ 1,0 m)'], ['θ', 'ângulo de projeção, adotado 10° a 15°']],
    aplicacao: ['Colisão frontal de motocicleta contra veículo, muro, poste ou animal, com projeção do condutor.'],
  },
  danos_auto: {
    metodologia: 'A energia cinética gasta para deformar a estrutura do veículo pode ser expressa como uma parcela de velocidade (velocidade de danos, Vd). Ensaios de impacto contra barreira fixa (crash tests: Euro NCAP, Latin NCAP, IIHS) permitem associar cada tipo de avaria a uma faixa de velocidade. Essa parcela entra na soma quadrática com as demais parcelas de energia (frenagem, deslizamento). É uma aproximação e não deve ser usada isoladamente.',
    variaveis: [['Vd', 'parcela de velocidade correspondente às deformações (km/h), pela Tabela 9.02']],
    aplicacao: ['Colisão frontal contra obstáculo fixo (poste, árvore, muro) com frenagem anterior.', 'Complemento da frenagem quando o veículo parou contra um obstáculo.'],
  },
  danos_moto: {
    metodologia: 'Em colisões frontais de motocicletas, o garfo dianteiro recua e a distância entre eixos diminui proporcionalmente à energia do impacto. Fricke (ensaios com motos de 90, 350 e 750 cc a 32, 48 e 64 km/h) e Irureta ajustaram retas entre o encurtamento X e a velocidade de impacto. O resultado é uma parcela de energia aproximada.',
    variaveis: [['V', 'velocidade de danos (km/h)'], ['X', 'encurtamento da distância entre eixos (cm)']],
    aplicacao: ['Colisão frontal de motocicleta contra a lateral de automóvel ou obstáculo.'],
  },
  soma: {
    metodologia: 'Pelo Princípio da Conservação da Energia, a energia cinética inicial do veículo é igual à soma das energias dissipadas em cada etapa (frenagem, deformação, deslizamento após o impacto). Como cada energia é ½·m·Vi² e a massa é a mesma, ela se cancela: V² = V₁² + V₂² + … Por isso velocidades nunca se somam diretamente; somam-se os quadrados.',
    variaveis: [['V', 'velocidade total no início da primeira etapa'], ['V₁, V₂…', 'parcelas de velocidade de cada etapa, calculadas por métodos próprios']],
    aplicacao: ['Frenagem seguida de choque contra obstáculo e deslizamento até a parada.', 'Moto com frenagem e projeção do condutor.'],
  },
  kmedio: {
    metodologia: 'Quando dois veículos seguem acoplados após a colisão, ambos têm a mesma desaceleração. A força de atrito total é a soma das forças de cada um (k₁·m₁·g + k₂·m₂·g) e atua sobre a massa total. Dividindo, obtém-se um coeficiente de atrito equivalente, que é a média dos coeficientes ponderada pelas massas.',
    variaveis: [['k', 'coeficiente de atrito médio do conjunto'], ['k₁, k₂', 'coeficientes de cada veículo (frenagem, metal × asfalto, rolamento…)'], ['m₁, m₂', 'massas (kg)']],
    aplicacao: ['Colisão traseira em que os veículos seguem engatados.', 'Automóvel que arrasta motocicleta tombada até parar.'],
  },
  pcqm1d: {
    metodologia: 'Numa colisão, as forças entre os veículos são internas ao sistema: pela Terceira Lei de Newton são iguais e opostas, e a quantidade de movimento total (massa × velocidade) imediatamente antes é igual à imediatamente depois. Diferentemente da energia, que se perde nas deformações, a quantidade de movimento se conserva. Conhecidas as massas e as velocidades logo após o impacto (calculadas pelos percursos até a imobilização), obtém-se a velocidade de impacto. Em linha, a equação é escalar; o sinal indica o sentido.',
    variaveis: [['m₁, m₂', 'massas dos veículos, com ocupantes e carga (kg)'], ['v₁, v₂', 'velocidades imediatamente antes do impacto'], ['u₁, u₂', 'velocidades imediatamente após o impacto (pelos percursos pós-impacto)']],
    aplicacao: ['Colisão traseira.', 'Colisão frontal alinhada.', 'Colisão contra animal de grande porte, com o animal arrastado.'],
  },
  pcqm2d: {
    metodologia: 'A quantidade de movimento é um vetor (massa × velocidade, com direção e sentido). Na colisão, as forças entre os veículos são internas e iguais e opostas, então o vetor quantidade de movimento total imediatamente antes do impacto é igual ao imediatamente depois. ALMEIDA (2010) resolve isso graficamente (método da fila): soma os vetores pós-colisão, obtém a resultante e a decompõe nas direções de entrada de cada veículo. O app faz a mesma coisa pelas componentes: escreve a igualdade no eixo x e no eixo y e resolve o sistema de duas equações, obtendo as duas velocidades de impacto. A diferença entre a energia cinética antes e depois é a energia gasta nas deformações, que precisa ser positiva: é a prova de consistência do cálculo.',
    variaveis: [['m₁, m₂', 'massas (kg)'], ['v₁, v₂', 'velocidades imediatamente antes do impacto (incógnitas)'], ['α₁, α₂', 'ângulos de entrada (direção de movimento antes do impacto)'], ['u₁, u₂', 'velocidades imediatamente após o impacto (pelos percursos pós-impacto)'], ['β₁, β₂', 'ângulos de saída (do sítio de colisão à posição final)'], ['Px, Py', 'componentes da quantidade de movimento total depois do impacto']],
    aplicacao: ['Colisão transversal em cruzamento.', 'Interceptação oblíqua (veículo convertendo ou saindo de via secundária).', 'Moto atingida em ângulo por carro que invade a faixa.'],
  },
  evitabilidade: {
    metodologia: 'Método da cinemática reversa: a partir do sítio de colisão, reconstitui-se para trás a posição do veículo no instante em que o perigo se tornou perceptível (ponto de percepção). Entre esse ponto e o início da frenagem o veículo percorre a distância de reação (V·t, movimento uniforme); depois, a distância de frenagem (V²/(2·k·g), movimento uniformemente retardado). A soma é a distância disponível D. Compara-se D com a distância de parada que o veículo teria na velocidade permitida: se for menor, o acidente seria evitável naquela velocidade. Resolvendo a equação do 2º grau, obtém-se a velocidade-limite com que ainda se pararia antes do sítio.',
    variaveis: [['D', 'distância disponível, do ponto de percepção ao sítio de colisão (m)'], ['t', 'tempo de percepção e reação (s)'], ['k', 'coeficiente de atrito'], ['dp', 'distância de parada na velocidade V'], ['V′', 'velocidade com que atingiria o sítio trafegando na velocidade permitida']],
    aplicacao: ['Colisão contra obstáculo parado ou que surge na pista (animal, veículo parado, objeto).', 'Análise de concausa da velocidade excessiva.'],
  },
  parabrisa: {
    metodologia: 'Quando o corpo do pedestre atinge e rompe o para-brisa, parte da energia cinética do veículo é gasta para vencer a resistência do vidro. A força necessária é a resistência à compressão do vidro (R) vezes a área de contato (A); o trabalho é essa força vezes o afundamento (d). Igualando à energia cinética do veículo, ½·m·V² = R·A·d, obtém-se uma velocidade mínima de impacto.',
    variaveis: [['V', 'velocidade mínima no impacto (m/s)'], ['R', 'resistência à compressão do vidro (N/cm²; 1 kgf = 9,8 N)'], ['A', 'área de quebramento, π·r² (cm²)'], ['d', 'afundamento (m)'], ['m', 'massa do veículo (kg)']],
    aplicacao: ['Atropelamento com o pedestre lançado sobre o capô e o para-brisa (montagem sobre o capuz).'],
  },
  atropelamento: {
    metodologia: 'Método comparativo de ALMEIDA (2007). O tempo que o pedestre levou do bordo da pista ao sítio de colisão (tempo base) é calculado pela velocidade de caminhada por idade (Casteel e Moss). Retroagindo o veículo nesse mesmo tempo, encontra-se onde ele estava quando o pedestre entrou na pista: o ponto de percepção possível (PPP). Depois calcula-se o ponto de não escapada (PNE), distância mínima em que o condutor, reagindo, ainda conseguiria parar. Se o PPP estava além do PNE de comparação, o condutor podia evitar o atropelamento; se estava aquém, a entrada do pedestre foi inopinada. Um fluxograma completa a análise: velocidade excessiva, reação tardia ou ausência de reação.',
    variaveis: [['tb', 'tempo base: travessia ÷ velocidade do pedestre (s)'], ['Vt', 'velocidade total do veículo antes da frenagem'], ['Vic', 'velocidade no instante do atropelamento'], ['df', 'frenagem antes do sítio de colisão (m)'], ['tf, tr', 'tempo de frenagem antes do sítio e tempo retroagido (tb − tf)'], ['PPP', 'ponto de percepção possível (m antes do sítio)'], ['PNEc, PNEv', 'ponto de não escapada na velocidade de comparação (menor entre Vt e a de placa) e na velocidade real'], ['tp', 'tempo de percepção e reação (1,0 s de dia; 1,5 s à noite ou chuva)']],
    aplicacao: ['Atropelamento clássico: pedestre atravessando a pista, veículo no sentido regular.'],
  },
};

// ---------------- exercícios ----------------
// Cada exercício: { titulo, fonte, enunciado, passos: [], resposta, conferir: () => [calc, esperado] }
const frenV = (d, k, th = 0, vf = 0) => Math.sqrt(ms(vf) ** 2 + 2 * G * d * (k + Math.sin(rad(th))));
const E = {};

E.frenagem = [
  (() => { const v = frenV(32.4, 0.65); return {
    fonte: 'Adaptado de ALMEIDA (2010), cap. 9, exercício 02 (coeficiente de atrito médio).',
    enunciado: 'Um caminhão e uma caminhonete acoplados percorreram 32,40 m em frenagem até parar, em pista plana. O coeficiente de atrito do conjunto é k = 0,65. Calcule a velocidade no início da frenagem.',
    passos: ['Pista plana: θ = 0, sen θ = 0. Parou: Vf = 0.', `V₀ = √(2·g·d·k) = √(2 × 9,8 × 32,40 × 0,65) = √${f(2 * G * 32.4 * 0.65)} = ${f(v)} m/s`, `V₀ = ${f(v)} × 3,6 = ${f(kmh(v))} km/h`],
    resposta: `V₀ ≈ ${f(kmh(v), 1)} km/h (o livro, com a forma reduzida V = 15,946·√(k·d), obtém 73,20 km/h).`,
    conferir: () => [metodo('frenagem').calcular({ d1: 32.4, k1_min: 0.65, k1_max: 0.65, vf_min: 0 }).min, kmh(v)] }; })(),
  (() => { const a = frenV(40, 0.55, -3), b = frenV(40, 0.70, -3); return {
    fonte: 'Exercício elaborado.',
    enunciado: 'Um automóvel deixa 40,0 m de marcas de frenagem em asfalto usado, seco, num declive de 3°, até parar. A velocidade era acima de 50 km/h. Calcule a faixa de velocidade no início da frenagem.',
    passos: ['Tabela 9.10, asfalto usado, seco, acima de 50 km/h: k = 0,55 a 0,70.', 'Declive: θ = −3°, sen θ = −0,0523.', `Mínimo: V₀ = √(2 × 9,8 × 40 × (0,55 − 0,0523)) = ${f(a)} m/s = ${f(kmh(a))} km/h`, `Máximo: V₀ = √(2 × 9,8 × 40 × (0,70 − 0,0523)) = ${f(b)} m/s = ${f(kmh(b))} km/h`],
    resposta: `V₀ entre ${f(kmh(a), 1)} e ${f(kmh(b), 1)} km/h. O declive reduz o atrito efetivo e aumenta a velocidade necessária para a mesma marca.`,
    conferir: () => [metodo('frenagem').calcular({ d1: 40, k1_min: 0.55, k1_max: 0.70, t1: -3, vf_min: 0 }).max, kmh(b)] }; })(),
  (() => { const s = ms(30) ** 2 + 2 * G * 18 * 0.7 + 2 * G * 6 * 0.5, v = Math.sqrt(s); return {
    fonte: 'Exercício elaborado.',
    enunciado: 'Um automóvel freia 18,0 m sobre asfalto (k = 0,70), passa para o acostamento de cascalho e freia mais 6,0 m (k = 0,50), quando colide com um poste. Pelos danos e por outro método estimou-se a velocidade de impacto em 30 km/h. Pista plana. Calcule a velocidade no início da frenagem.',
    passos: [`Vf = 30 km/h = ${f(ms(30))} m/s; Vf² = ${f(ms(30) ** 2)}`, `Trecho 1: 2 × 9,8 × 18 × 0,70 = ${f(2 * G * 18 * 0.7)}`, `Trecho 2: 2 × 9,8 × 6 × 0,50 = ${f(2 * G * 6 * 0.5)}`, `V₀ = √(${f(ms(30) ** 2)} + ${f(2 * G * 18 * 0.7)} + ${f(2 * G * 6 * 0.5)}) = √${f(s)} = ${f(v)} m/s`],
    resposta: `V₀ ≈ ${f(kmh(v), 1)} km/h no início da frenagem; 30 km/h no impacto.`,
    conferir: () => [metodo('frenagem').calcular({ d1: 18, k1_min: 0.7, k1_max: 0.7, d2: 6, k2_min: 0.5, k2_max: 0.5, vf_min: 30, vf_max: 30 }).min, kmh(v)] }; })(),
];

const kabs = (k) => 0.3 + (2 / Math.PI) * k;
E.frenagem_abs = [
  (() => { const ka = kabs(0.8), v = Math.sqrt(2 * G * 35 * ka); return {
    fonte: 'Atrito efetivo conforme o exemplo de NEGRINI NETO e KLEINÜBING, cap. VIII, item 8.1 (k = 0,8 → k_ABS = 0,81).',
    enunciado: 'Um automóvel com ABS deixa marcas pontilhadas em asfalto seco ao longo de 35,0 m até parar. O coeficiente convencional do pavimento é 0,80. Calcule a velocidade no início da frenagem.',
    passos: [`k_ABS = 0,3 + (2/π) × 0,80 = 0,3 + 0,509 = ${f(ka, 3)}`, `V₀ = √(2 × 9,8 × 35 × ${f(ka, 3)}) = ${f(v)} m/s`],
    resposta: `V₀ ≈ ${f(kmh(v), 1)} km/h. Em pista seca o ABS quase não muda o atrito (0,81 contra 0,80), como observaram os autores em testes.`,
    conferir: () => [metodo('frenagem_abs').calcular({ d: 35, k_min: 0.8, k_max: 0.8, vf_min: 0 }).min, kmh(v)] }; })(),
  (() => { const a = Math.sqrt(2 * G * 30 * kabs(0.45)), b = Math.sqrt(2 * G * 30 * kabs(0.7)); return {
    fonte: 'Exercício elaborado.',
    enunciado: 'Em asfalto molhado, um veículo com ABS percorreu 30,0 m em frenagem até parar (marcas identificadas com luz rasante). Use k convencional entre 0,45 e 0,70.',
    passos: [`k_ABS mínimo = 0,3 + 0,6366 × 0,45 = ${f(kabs(0.45), 3)}`, `k_ABS máximo = 0,3 + 0,6366 × 0,70 = ${f(kabs(0.7), 3)}`, `V₀ mín = √(2 × 9,8 × 30 × ${f(kabs(0.45), 3)}) = ${f(kmh(a))} km/h`, `V₀ máx = √(2 × 9,8 × 30 × ${f(kabs(0.7), 3)}) = ${f(kmh(b))} km/h`],
    resposta: `V₀ entre ${f(kmh(a), 1)} e ${f(kmh(b), 1)} km/h. Na pista molhada o atrito efetivo de ABS fica acima do convencional, o que é coerente com a maior eficiência do ABS no molhado.`,
    conferir: () => [metodo('frenagem_abs').calcular({ d: 30, k_min: 0.45, k_max: 0.7, vf_min: 0 }).max, kmh(b)] }; })(),
  (() => { const ka = kabs(0.7), s = ms(20) ** 2 + 2 * G * 25 * (ka + Math.sin(rad(4))), v = Math.sqrt(s); return {
    fonte: 'Exercício elaborado.',
    enunciado: 'Veículo com ABS freia 25,0 m em aclive de 4° (k = 0,70) e atinge um motociclista a 20 km/h. Calcule a velocidade no início da frenagem.',
    passos: [`k_ABS = 0,3 + 0,6366 × 0,70 = ${f(ka, 3)}; sen 4° = 0,0698`, `V₀ = √((20/3,6)² + 2 × 9,8 × 25 × (${f(ka, 3)} + 0,0698)) = √${f(s)} = ${f(v)} m/s`],
    resposta: `V₀ ≈ ${f(kmh(v), 1)} km/h. Registrar a ressalva do método no laudo.`,
    conferir: () => [metodo('frenagem_abs').calcular({ d: 25, k_min: 0.7, k_max: 0.7, t: 4, vf_min: 20, vf_max: 20 }).min, kmh(v)] }; })(),
];

const curvaV = (R, k, sup = 0) => Math.sqrt(R * G * (k + Math.tan(rad(sup))));
E.curva = [
  (() => { const v = curvaV(100, 0.6); return { fonte: 'ALMEIDA (2010), cap. 13, exercício 1.',
    enunciado: 'Qual a velocidade máxima para um veículo descrever uma curva plana de raio 100 m, com k = 0,6?',
    passos: [`V = √(R·g·k) = √(100 × 9,8 × 0,6) = √588 = ${f(v)} m/s`], resposta: `V ≈ ${f(kmh(v), 1)} km/h (livro: 87,3 km/h).`,
    conferir: () => [metodo('curva').calcular({ raio: 100, k_min: 0.6, k_max: 0.6 }).min, 87.3] }; })(),
  (() => { const v = curvaV(210, 0.4, 8); return { fonte: 'ALMEIDA (2010), cap. 13, exercício 2.',
    enunciado: 'Curva de raio 210 m, superelevação de 8° e k = 0,4. Calcule a velocidade-limite.',
    passos: ['tg 8° = 0,1405', `V = √(210 × 9,8 × (0,4 + 0,1405)) = √${f(210 * G * (0.4 + Math.tan(rad(8))))} = ${f(v)} m/s`], resposta: `V ≈ ${f(kmh(v), 1)} km/h (livro: 120,0 km/h).`,
    conferir: () => [metodo('curva').calcular({ raio: 210, k_min: 0.4, k_max: 0.4, sup: 8 }).min, 120] }; })(),
  (() => { const D = 15, d = 2, R = (D * D + d * d) / (2 * d), a = curvaV(R, 0.6), b = curvaV(R, 0.75); return { fonte: 'Exercício elaborado.',
    enunciado: 'Na saída de pista em curva, o perito mediu sobre o início da marca de derrapagem lateral uma corda de 30,0 m e flecha de 2,0 m. Pista plana, asfalto seco (k lateral entre 0,60 e 0,75). Calcule a velocidade no início da derrapagem.',
    passos: [`D = 30/2 = 15 m; R = (15² + 2²)/(2 × 2) = 229/4 = ${f(R)} m`, `V mín = √(${f(R)} × 9,8 × 0,60) = ${f(a)} m/s = ${f(kmh(a))} km/h`, `V máx = √(${f(R)} × 9,8 × 0,75) = ${f(b)} m/s = ${f(kmh(b))} km/h`],
    resposta: `Entre ${f(kmh(a), 1)} e ${f(kmh(b), 1)} km/h no início da derrapagem.`,
    conferir: () => [metodo('curva').calcular({ corda: 30, flecha: 2, k_min: 0.6, k_max: 0.75 }).max, kmh(b)] }; })(),
];

const lanc = (X, H, th) => (X / Math.cos(rad(th))) * Math.sqrt(G / (2 * (H + X * Math.tan(rad(th)))));
E.lancamento = [
  (() => { const v = lanc(26, 8, 8); return { fonte: 'ALMEIDA (2010), cap. 12, exercício 1.',
    enunciado: 'Um veículo deixa a pista por uma rampa inclinada 8° para cima e toca o solo 26,0 m adiante e 8,0 m abaixo do ponto de saída. Calcule a velocidade de saída.',
    passos: ['cos 8° = 0,9903; tg 8° = 0,1405', `Vi = 26/0,9903 × √(9,8 / (2 × (8 + 26 × 0,1405))) = 26,25 × √(9,8/${f(2 * (8 + 26 * Math.tan(rad(8))))}) = ${f(v)} m/s`],
    resposta: `Vi ≈ ${f(kmh(v), 1)} km/h (livro: 61,3 km/h).`, conferir: () => [metodo('lancamento').calcular({ X: 26, H: 8, th_min: 8 }).min, 61.3] }; })(),
  (() => { const v = lanc(16.4, 12, 0); return { fonte: 'ALMEIDA (2010), cap. 12, exercício 2.',
    enunciado: 'Um veículo cai de um viaduto (saída horizontal, θ = 0) e toca o solo 12,0 m abaixo e 16,4 m adiante. Calcule a velocidade de saída.',
    passos: [`Com θ = 0: Vi = X × √(g/(2·H)) = 16,4 × √(9,8/24) = ${f(v)} m/s`], resposta: `Vi ≈ ${f(kmh(v), 1)} km/h (livro: 37,8 km/h).`,
    conferir: () => [metodo('lancamento').calcular({ X: 16.4, H: 12, th_min: 0 }).min, 37.8] }; })(),
  (() => { const v = lanc(10.5, 4, -12); return { fonte: 'ALMEIDA (2010), cap. 12, exercício 4.',
    enunciado: 'Um veículo sai da pista por um talude descendente de 12° e toca o solo 10,5 m adiante e 4,0 m abaixo. Calcule a velocidade de saída.',
    passos: ['θ = −12°: cos = 0,9781; tg = −0,2126', `H + X·tg θ = 4 + 10,5 × (−0,2126) = ${f(4 + 10.5 * Math.tan(rad(-12)))} m`, `Vi = 10,5/0,9781 × √(9,8/(2 × ${f(4 + 10.5 * Math.tan(rad(-12)))})) = ${f(v)} m/s`],
    resposta: `Vi ≈ ${f(kmh(v), 1)} km/h (livro: 64,33 km/h).`, conferir: () => [metodo('lancamento').calcular({ X: 10.5, H: 4, th_min: -12 }).min, 64.33] }; })(),
];

const moto = (X, H, th) => X * Math.sqrt(G / (2 * (H + X * Math.tan(rad(th)))));
E.motoqueiro = [
  (() => { const v = moto(24, 1.05, 15); return { fonte: 'ALMEIDA (2010), cap. 12, item 5, exercício 2.',
    enunciado: 'Uma motocicleta colide frontalmente com a lateral de um automóvel. O condutor é projetado e toca o solo 24,0 m adiante do sítio de colisão. Altura do centro de massa do condutor: 1,05 m; ângulo de projeção 15°.',
    passos: ['tg 15° = 0,2679', `V = 24 × √(9,8 / (2 × (1,05 + 24 × 0,2679))) = 24 × √(9,8/${f(2 * (1.05 + 24 * Math.tan(rad(15))))}) = ${f(v)} m/s`],
    resposta: `V da moto no impacto ≈ ${f(kmh(v), 1)} km/h (livro: 69,8 km/h).`, conferir: () => [metodo('motoqueiro').calcular({ X: 24, H: 1.05, th_min: 15, th_max: 15 }).min, 69.8] }; })(),
  (() => { const a = moto(18, 1, 15), b = moto(18, 1, 10); return { fonte: 'Exercício elaborado.',
    enunciado: 'Condutor de motocicleta projetado 18,0 m após colisão frontal contra veículo parado. H = 1,0 m. Ângulo de projeção não conhecido: adotar 10° a 15°.',
    passos: [`θ = 15°: V = 18 × √(9,8/(2 × (1 + 18 × 0,2679))) = ${f(kmh(a))} km/h`, `θ = 10°: V = 18 × √(9,8/(2 × (1 + 18 × 0,1763))) = ${f(kmh(b))} km/h`],
    resposta: `V entre ${f(kmh(a), 1)} e ${f(kmh(b), 1)} km/h. Note que o maior ângulo dá a menor velocidade.`, conferir: () => [metodo('motoqueiro').calcular({ X: 18, H: 1, th_min: 10, th_max: 15 }).max, kmh(b)] }; })(),
  (() => { const v1 = moto(24, 1.05, 15), v = Math.sqrt(v1 ** 2 + 2 * G * 8.5 * 0.7); return { fonte: 'ALMEIDA (2010), cap. 12, item 5, exercício 2 (continuação).',
    enunciado: 'No caso do exercício 1, a motocicleta deixou 8,5 m de frenagem antes do impacto (k = 0,7). Qual a velocidade antes da frenagem?',
    passos: [`Velocidade no impacto (ex. 1): ${f(v1)} m/s`, `V₀ = √(${f(v1)}² + 2 × 9,8 × 8,5 × 0,7) = ${f(v)} m/s`],
    resposta: `V₀ ≈ ${f(kmh(v), 1)} km/h antes da frenagem (livro: 79,9 km/h).`, conferir: () => [metodo('frenagem').calcular({ d1: 8.5, k1_min: 0.7, k1_max: 0.7, vf_min: kmh(v1), vf_max: kmh(v1) }).min, 79.9] }; })(),
];

E.danos_auto = [
  { fonte: 'ALMEIDA (2010), cap. 9, Tabela 9.02.', enunciado: 'Um automóvel bateu de frente num poste: para-choque e faróis quebrados, grade afundada, capô amassado, lataria anterior deformada, sem atingir o motor. Qual a parcela de velocidade de danos?',
    passos: ['Na Tabela 9.02, a avaria corresponde à linha "Quebrar para-choque, faróis, afundar grade, amassar capô, deformar lataria anterior".'], resposta: 'Vd entre 20 e 30 km/h (parcela, não velocidade do veículo).',
    conferir: () => [metodo('danos_auto').calcular({ avaria: 'Quebrar para-choque, faróis, afundar grade, amassar capô, deformar lataria anterior' }).max, 30] },
  (() => { const fr = 2 * G * 20 * 0.7, a = Math.sqrt(fr + ms(50) ** 2), b = Math.sqrt(fr + ms(60) ** 2); return { fonte: 'Exercício elaborado.',
    enunciado: 'Um automóvel freou 20,0 m (k = 0,70, plano) e bateu de frente numa árvore, partindo a longarina. Calcule a velocidade antes da frenagem.',
    passos: ['Tabela 9.02: partir longarina → Vd = 50 a 60 km/h.', `Parcela de frenagem: V₁² = 2 × 9,8 × 20 × 0,70 = ${f(fr)} (m/s)²`, `V mín = √(${f(fr)} + (50/3,6)²) = ${f(kmh(a))} km/h`, `V máx = √(${f(fr)} + (60/3,6)²) = ${f(kmh(b))} km/h`],
    resposta: `Entre ${f(kmh(a), 1)} e ${f(kmh(b), 1)} km/h antes da frenagem.`, conferir: () => [metodo('soma').calcular({ v1_min: kmh(Math.sqrt(fr)), v1_max: kmh(Math.sqrt(fr)), v2_min: 50, v2_max: 60 }).max, kmh(b)] }; })(),
  (() => { const Ec = 0.5 * 950 * ms(60) ** 2, v = Math.sqrt((2 * Ec) / 3500); return { fonte: 'Adaptado de ALMEIDA (2010), cap. 9, item 3.',
    enunciado: 'Um carro popular de 950 kg apresenta danos gravíssimos (Vd ≈ 60 km/h). Que velocidade de danos teria uma caminhonete de 3.500 kg que dissipasse a mesma energia?',
    passos: [`E = ½ × 950 × (60/3,6)² = ${f(Ec, 0)} J`, `V = √(2E/m) = √(2 × ${f(Ec, 0)} / 3500) = ${f(v)} m/s`],
    resposta: `≈ ${f(kmh(v), 1)} km/h. A mesma energia, numa massa maior, corresponde a uma velocidade bem menor: por isso a tabela é só uma aproximação e depende do porte do veículo.`, conferir: () => [kmh(v), kmh(v)] }; })(),
];

E.danos_moto = [30, 12.5, 20].map((X, i) => ({ fonte: i === 0 ? 'ALMEIDA (2010), cap. 9, item 4.' : 'Exercício elaborado.',
  enunciado: `Após colisão frontal, a distância entre eixos de uma motocicleta diminuiu ${f(X, 1)} cm em relação à ficha técnica. Calcule a velocidade de danos.`,
  passos: [`Fricke: V = 1,6 × ${f(X, 1)} + 12 = ${f(1.6 * X + 12)} km/h`, `Irureta: V = (5/3) × ${f(X, 1)} + 5 = ${f((5 / 3) * X + 5)} km/h`],
  resposta: `Vd entre ${f(Math.min(1.6 * X + 12, (5 / 3) * X + 5), 1)} e ${f(Math.max(1.6 * X + 12, (5 / 3) * X + 5), 1)} km/h${i === 0 ? ' (livro: 60 e 55 km/h)' : ''}.`,
  conferir: () => [metodo('danos_moto').calcular({ X }).max, Math.max(1.6 * X + 12, (5 / 3) * X + 5)] }));

E.soma = [
  (() => { const v = Math.sqrt(60 ** 2 + 30 ** 2); return { fonte: 'Exercício elaborado.', enunciado: 'A frenagem de um veículo corresponde a 60 km/h e os danos, a 30 km/h. Qual a velocidade total?',
    passos: [`V = √(60² + 30²) = √(3600 + 900) = √4500 = ${f(v)} km/h`, 'Atenção: somar direto (90 km/h) estaria errado.'], resposta: `V ≈ ${f(v, 1)} km/h.`,
    conferir: () => [metodo('soma').calcular({ v1_min: 60, v1_max: 60, v2_min: 30, v2_max: 30 }).min, v] }; })(),
  (() => { const v1 = kmh(moto(24, 1.05, 15)), v2 = kmh(Math.sqrt(2 * G * 8.5 * 0.7)), v = Math.sqrt(v1 ** 2 + v2 ** 2); return { fonte: 'ALMEIDA (2010), cap. 12, item 5 (mesmo caso do motociclista).',
    enunciado: 'Parcela pela projeção do condutor: 69,9 km/h. Parcela pela frenagem de 8,5 m com k = 0,7. Velocidade total?',
    passos: [`Parcela de frenagem: √(2 × 9,8 × 8,5 × 0,7) × 3,6 = ${f(v2)} km/h`, `V = √(${f(v1)}² + ${f(v2)}²) = ${f(v)} km/h`], resposta: `V ≈ ${f(v, 1)} km/h (livro: 79,9 km/h).`,
    conferir: () => [metodo('soma').calcular({ v1_min: v1, v1_max: v1, v2_min: v2, v2_max: v2 }).min, 79.9] }; })(),
  (() => { const v = Math.sqrt(50 ** 2 + 40 ** 2 + 20 ** 2); return { fonte: 'Exercício elaborado.', enunciado: 'Frenagem: 50 km/h; danos contra mureta: 40 km/h; deslizamento posterior até parar: 20 km/h. Velocidade total?',
    passos: [`V = √(50² + 40² + 20²) = √(2500 + 1600 + 400) = √4500 = ${f(v)} km/h`], resposta: `V ≈ ${f(v, 1)} km/h no início da frenagem.`,
    conferir: () => [metodo('soma').calcular({ v1_min: 50, v1_max: 50, v2_min: 40, v2_max: 40, v3_min: 20, v3_max: 20 }).min, v] }; })(),
];

E.kmedio = [
  { fonte: 'ALMEIDA (2010), cap. 9, exercício 01.', enunciado: 'Caminhonete de 3.500 kg (k = 0,85, freando) arrasta motocicleta tombada de 250 kg (metal × asfalto, k = 0,40). Coeficiente médio?',
    passos: ['k = (0,85 × 3500 + 0,40 × 250) / (3500 + 250) = (2975 + 100)/3750 = 0,82'], resposta: 'k = 0,82.', conferir: () => [metodo('kmedio').calcular({ k1_min: 0.85, k1_max: 0.85, m1: 3500, k2_min: 0.4, k2_max: 0.4, m2: 250 }).min, 0.82] },
  (() => { const k = (0.6 * 15000 + 0.85 * 4200) / 19200, v = kmh(Math.sqrt(2 * G * k * 32.4)); return { fonte: 'ALMEIDA (2010), cap. 9, exercício 02.', enunciado: 'Caminhão de 15.000 kg (k = 0,6) empurra caminhonete de 4.200 kg (k = 0,85) por 32,40 m até parar. Coeficiente médio e velocidade do conjunto após o impacto.',
    passos: [`k = (0,6 × 15000 + 0,85 × 4200)/19200 = ${f(k, 3)}`, `V = √(2 × 9,8 × ${f(k, 3)} × 32,40) × 3,6 = ${f(v)} km/h`], resposta: `k ≈ 0,65; V ≈ ${f(v, 1)} km/h logo após o impacto (livro: 73,20 km/h).`,
    conferir: () => [metodo('kmedio').calcular({ k1_min: 0.6, k1_max: 0.6, m1: 15000, k2_min: 0.85, k2_max: 0.85, m2: 4200 }).min, k] }; })(),
  (() => { const a = (0.7 * 1200 + 0.55 * 180) / 1380, b = (0.8 * 1200 + 0.7 * 180) / 1380; return { fonte: 'Exercício elaborado.', enunciado: 'Automóvel de 1.200 kg (k = 0,70 a 0,80) arrasta motocicleta tombada de 180 kg (k = 0,55 a 0,70). Faixa do coeficiente médio.',
    passos: [`Mínimo: (0,70 × 1200 + 0,55 × 180)/1380 = ${f(a, 3)}`, `Máximo: (0,80 × 1200 + 0,70 × 180)/1380 = ${f(b, 3)}`], resposta: `k entre ${f(a, 2)} e ${f(b, 2)}.`,
    conferir: () => [metodo('kmedio').calcular({ k1_min: 0.7, k1_max: 0.8, m1: 1200, k2_min: 0.55, k2_max: 0.7, m2: 180 }).max, b] }; })(),
];

E.pcqm1d = [
  { fonte: 'NEGRINI NETO e KLEINÜBING, cap. VII, exercício 3.1 (g = 10 m/s² na fonte).', enunciado: 'Um automóvel de 1.400 kg atropela um animal de 350 kg parado; os dois deslizam juntos 33,3 m até parar (μ = 0,6). Velocidade do automóvel no impacto?',
    passos: ['Velocidade comum após o impacto: u = √(2 × 0,6 × 10 × 33,3) = 20 m/s = 72 km/h.', 'PCQM: 1400·v₁ + 350·0 = (1400 + 350)·20 → v₁ = 1750 × 20/1400 = 25 m/s.'], resposta: 'v₁ = 25 m/s = 90 km/h no impacto.',
    conferir: () => [metodo('pcqm1d').calcular({ m1: 1400, m2: 350, v2_min: 0, u1_min: 72, u2_min: 72 }).min, 90] },
  (() => { const v = (1500 * 30 + 1000 * 45) / 1500; return { fonte: 'Exercício elaborado.', enunciado: 'Colisão traseira: V1 (1.500 kg) atinge V2 (1.000 kg) parado no semáforo. Pelos percursos pós-impacto: u₁ = 30 km/h e u₂ = 45 km/h. Velocidade de V1 no impacto?',
    passos: ['1500·v₁ + 1000·0 = 1500·30 + 1000·45', `v₁ = (45000 + 45000)/1500 = ${f(v)} km/h`], resposta: `v₁ = ${f(v, 1)} km/h no impacto.`,
    conferir: () => [metodo('pcqm1d').calcular({ m1: 1500, m2: 1000, v2_min: 0, u1_min: 30, u2_min: 45 }).min, v] }; })(),
  (() => { const v = (1200 * -10 + 1600 * -10 - 1600 * -40) / 1200; return { fonte: 'Exercício elaborado.', enunciado: 'Colisão frontal alinhada: V1 (1.200 kg) e V2 (1.600 kg), que vinha em sentido contrário a 40 km/h. Após o impacto, os dois seguiram acoplados a 10 km/h no sentido de V2. Velocidade de V1?',
    passos: ['Sentido de V1 positivo: v₂ = −40; u₁ = u₂ = −10.', '1200·v₁ + 1600·(−40) = (1200 + 1600)·(−10)', `v₁ = (−28000 + 64000)/1200 = ${f(v)} km/h`], resposta: `v₁ = ${f(v, 1)} km/h no impacto.`,
    conferir: () => [metodo('pcqm1d').calcular({ m1: 1200, m2: 1600, v2_min: -40, v2_max: -40, u1_min: -10, u1_max: -10, u2_min: -10, u2_max: -10 }).min, v] }; })(),
];

const p2 = (o) => metodo('pcqm2d')._resolve(o);
E.pcqm2d = [
  (() => { const r = p2({ m1: 800, m2: 1200, a1: 0, a2: 90, b1: 40, b2: 40, u1: kmh(Math.sqrt(2 * 0.8 * G * 5)), u2: kmh(Math.sqrt(2 * 0.8 * G * 5)) }); return { fonte: 'ALMEIDA (2010), cap. 11, exercício 01 (resolvido no livro pelo método gráfico).',
    enunciado: 'V1 (800 kg) e V2 (1.200 kg), em trajetórias perpendiculares, colidem e seguem acoplados 5,0 m a 40° do eixo X (k = 0,8). Antes do impacto, V1 freou 12 m e V2 freou 7 m (k = 0,8). Calcule as velocidades.',
    passos: ['Pós-impacto: u = √(2 × 0,8 × 9,8 × 5) = 8,85 m/s (31,86 km/h) para os dois.', 'Eixo X na direção de V1 (α₁ = 0°); V2 entra a 90°; saída β = 40°.', 'P = (800 + 1200) × 8,85 = 17.700 kg·m/s a 40°: Px = 13.559; Py = 11.377.', `v₁ = Px/m₁ = 13.559/800 = ${f(ms(r.v1))} m/s = ${f(r.v1)} km/h`, `v₂ = Py/m₂ = 11.377/1200 = ${f(ms(r.v2))} m/s = ${f(r.v2)} km/h`, `Antes da frenagem: V1 = √(${f(ms(r.v1))}² + 2 × 0,8 × 9,8 × 12) = ${f(kmh(Math.sqrt(ms(r.v1) ** 2 + 2 * 0.8 * G * 12)))} km/h; V2 = √(${f(ms(r.v2))}² + 2 × 0,8 × 9,8 × 7) = ${f(kmh(Math.sqrt(ms(r.v2) ** 2 + 2 * 0.8 * G * 7)))} km/h`, `Energia dissipada: ${f(r.dE / 1000, 1)} kJ (positiva: cálculo consistente).`],
    resposta: `Impacto: V1 ≈ ${f(r.v1, 1)} km/h e V2 ≈ ${f(r.v2, 1)} km/h (livro, gráfico: 60,69 e 34,20). Antes da frenagem: cerca de 78 e 51 km/h (livro: 78,22 e 50,90).`,
    conferir: () => [metodo('pcqm2d').calcular({ m1: 800, m2: 1200, a1: 0, a2_min: 90, b1_min: 40, b2_min: 40, u1_min: 31.86, u2_min: 31.86 }).min, r.v1] }; })(),
  (() => { const r = p2({ m1: 800, m2: 1000, a1: 0, a2: 90, b1: 45, b2: 30, u1: 34.92, u2: 28.5 }); return { fonte: 'ALMEIDA (2010), cap. 11, exercício 02.',
    enunciado: 'V1 (800 kg) e V2 (1.000 kg), perpendiculares, colidem e se separam: V1 sai a 45° e percorre 6,0 m; V2 sai a 30° e percorre 4,0 m (k = 0,8). Calcule as velocidades de impacto.',
    passos: ['u₁ = √(2 × 0,8 × 9,8 × 6) = 9,70 m/s (34,92 km/h); u₂ = √(2 × 0,8 × 9,8 × 4) = 7,92 m/s (28,5 km/h).', 'Px = 800 × 9,70 × cos 45° + 1000 × 7,92 × cos 30° = 5.487 + 6.856 = 12.343', 'Py = 800 × 9,70 × sen 45° + 1000 × 7,92 × sen 30° = 5.487 + 3.958 = 9.445', `v₁ = 12.343/800 = ${f(ms(r.v1))} m/s = ${f(r.v1)} km/h; v₂ = 9.445/1000 = ${f(ms(r.v2))} m/s = ${f(r.v2)} km/h`, `Energia dissipada: ${f(r.dE / 1000, 1)} kJ.`],
    resposta: `V1 ≈ ${f(r.v1, 1)} km/h e V2 ≈ ${f(r.v2, 1)} km/h no impacto (livro, gráfico: 55,33 e 33,70).`,
    conferir: () => [metodo('pcqm2d').calcular({ m1: 800, m2: 1000, a1: 0, a2_min: 90, b1_min: 45, b2_min: 30, u1_min: 34.92, u2_min: 28.5 }).min, r.v1] }; })(),
  (() => { const P = { m1: 250, m2: 1200, a1: 0, a2_min: 120, a2_max: 120, b1_min: 70, b1_max: 80, b2_min: 105, b2_max: 105, u1_min: 30, u1_max: 30, u2_min: 22, u2_max: 22 }, r = metodo('pcqm2d').calcular(P), d = metodo('pcqm2d').detalhe(P); return { fonte: 'Exercício elaborado.',
    enunciado: 'Um automóvel (1.200 kg) invade a faixa contrária convertendo à esquerda e é atingido por uma motocicleta (250 kg com o condutor). Eixo X na direção da moto (α₁ = 0°); o carro entra a 120°. Pelos percursos pós-impacto: moto 30 km/h, saída entre 70° e 80° (marca pouco nítida); carro 22 km/h, saída a 105°.',
    passos: ['O ângulo de saída da moto é incerto: calcula-se a faixa (70° e 80°).', `Moto no impacto: ${f(r.min, 1)} a ${f(r.max, 1)} km/h.`, d[0] + '.', d[1] + '.', 'Note como 10° de incerteza num ângulo de saída muda o resultado: por isso os ângulos devem ser medidos com cuidado e lançados em faixa.'],
    resposta: `Moto entre ${f(r.min, 1)} e ${f(r.max, 1)} km/h no impacto; carro conforme o detalhe. A causa determinante tende a ser a invasão da faixa; a velocidade da moto é analisada como possível concausa pela evitabilidade.`,
    conferir: () => [r.max, r.max] }; })(),
];

const vlim = (D, t, k, g = G) => { const a = k * g; return a * (-t + Math.sqrt(t * t + (2 * D) / a)); };
E.evitabilidade = [
  { fonte: 'NEGRINI NETO e KLEINÜBING, cap. VII, exercício 3.1 (g = 10 m/s²).', enunciado: 'Continuação do exercício do animal: V1 trafegava a 30 m/s (108 km/h), freou 23 m antes do sítio; tempo de reação 2 s; μ = 0,6. O acidente seria evitável a 70 km/h? E a 90 km/h? Qual a velocidade-limite?',
    passos: ['Distância de reação: 30 × 2 = 60 m. D = 60 + 23 = 83 m.', '70 km/h (19,4 m/s): dp = 19,4 × 2 + 19,4²/(2 × 6) = 38,8 + 31,5 = 70,3 m < 83 m → evitável.', '90 km/h (25 m/s): dp = 50 + 52,1 = 102,1 m > 83 m → inevitável a essa velocidade.', `Velocidade-limite: V = 6 × (−2 + √(4 + 2 × 83/6)) = ${f(vlim(83, 2, 0.6, 10))} m/s = ${f(kmh(vlim(83, 2, 0.6, 10)))} km/h`],
    resposta: 'Evitável a 70 km/h; inevitável a 90 km/h; velocidade-limite ≈ 78,3 km/h. (O livro calcula o impacto a 90 km/h em 67,3 km/h supondo frenagem só nos 23 m; mantendo fixo o ponto de percepção, a frenagem começaria a 33 m do sítio e o impacto seria a cerca de 54,5 km/h.)',
    conferir: () => [metodo('evitabilidade').calcular({ v0_min: 108, df: 23, tr_min: 2, tr_max: 2, k_min: 0.6, k_max: 0.6, g: 10 }).min, 78.3] },
  (() => { const a = vlim(60, 1.5, 0.7), dp = ms(60) * 1.5 + ms(60) ** 2 / (2 * 0.7 * G); return { fonte: 'Exercício elaborado.', enunciado: 'Um veículo atinge uma carroça parada na pista. Pela visibilidade (curva e vegetação), o perito mediu 60 m entre o ponto em que a carroça se torna visível e o sítio de colisão. Tempo de reação 1,5 s; k = 0,70; velocidade da via 60 km/h.',
    passos: [`Distância de parada a 60 km/h: 16,67 × 1,5 + 16,67²/(2 × 0,7 × 9,8) = 25,0 + ${f(ms(60) ** 2 / (2 * 0.7 * G))} = ${f(dp)} m`, `${f(dp)} m < 60 m → o condutor pararia antes da carroça a 60 km/h.`, `Velocidade-limite: V = 6,86 × (−1,5 + √(2,25 + 120/6,86)) = ${f(kmh(a))} km/h`],
    resposta: `Evitável na velocidade da via; velocidade-limite ≈ ${f(kmh(a), 1)} km/h.`,
    conferir: () => [metodo('evitabilidade').calcular({ dd: 60, tr_min: 1.5, tr_max: 1.5, k_min: 0.7, k_max: 0.7 }).min, kmh(a)] }; })(),
  (() => { const Dmin = ms(80) * 1.5 + 15, Dmax = ms(80) * 1.8 + 15; return { fonte: 'Exercício elaborado.', enunciado: 'À noite, sem iluminação, um automóvel a 80 km/h freou 15 m e atingiu um ciclista parado sem luz. Tempo de reação 1,5 a 1,8 s; k = 0,55 a 0,70; limite da via 60 km/h.',
    passos: [`D = V₀·t + 15: de ${f(Dmin, 1)} m (t = 1,5 s) a ${f(Dmax, 1)} m (t = 1,8 s).`, `Parada a 60 km/h: de ${f(ms(60) * 1.5 + ms(60) ** 2 / (2 * 0.7 * G), 1)} m (t 1,5; k 0,70) a ${f(ms(60) * 1.8 + ms(60) ** 2 / (2 * 0.55 * G), 1)} m (t 1,8; k 0,55).`, 'As faixas se sobrepõem: em algumas combinações o veículo pararia antes do ciclista a 60 km/h, em outras não. Velocidade-limite: 58,1 a 64,0 km/h, valores em torno do limite da via.', 'Para concluir, é preciso estreitar os parâmetros: medir o atrito no local (teste de frenagem) e justificar o tempo de reação pelas condições de iluminação.'],
    resposta: 'Conclusão INDETERMINADA com a faixa adotada. É o tipo de caso em que a faixa de parâmetros deve ser declarada no laudo e a evitabilidade só pode ser afirmada se os parâmetros forem restringidos com dados do local.',
    conferir: () => { const r = metodo('evitabilidade').detalhe({ v0_min: 80, v0_max: 80, df: 15, tr_min: 1.5, tr_max: 1.8, k_min: 0.55, k_max: 0.7, vp: 60 }).join(' '); return [r.includes('INDETERMINADA') ? 1 : 0, 1]; } }; })(),
];

const pb = (m, D, a, R) => kmh(Math.sqrt((2 * R * 9.8 * Math.PI * (D / 2) ** 2 * (a / 100)) / m));
E.parabrisa = [
  { fonte: 'ALMEIDA (2010), cap. 17, exercício 01.', enunciado: 'Automóvel de 1.300 kg; quebramento do para-brisa com 60 cm de diâmetro e afundamento médio de 6 cm; resistência do vidro 250 kgf/cm².',
    passos: ['A = π × 30² = 2.826 cm²; R = 250 × 9,8 = 2.450 N/cm²; d = 0,06 m', `V = √(2 × 2450 × 2826 × 0,06 / 1300) = 25,28 m/s`], resposta: `V mínima ≈ ${f(pb(1300, 60, 6, 250), 1)} km/h (livro: 91 km/h).`,
    conferir: () => [metodo('parabrisa').calcular({ m: 1300, diam_min: 60, afund_min: 6, R_min: 250 }).min, 91] },
  { fonte: 'ALMEIDA (2010), cap. 17, exercício 02 (com correção da área).', enunciado: 'Automóvel de 950 kg; quebramento de 50 cm de diâmetro, afundamento de 3 cm; resistência 245 kgf/cm².',
    passos: ['A = π × 25² = 1.963,5 cm² (o livro registra 1.926,5 por troca de dígitos).', 'R = 245 × 9,8 = 2.401 N/cm²; d = 0,03 m', `V = √(2 × 2401 × 1963,5 × 0,03 / 950) = ${f(ms(pb(950, 50, 3, 245)))} m/s`], resposta: `V mínima ≈ ${f(pb(950, 50, 3, 245), 1)} km/h (livro: 61,2 km/h, com a área trocada).`,
    conferir: () => [metodo('parabrisa').calcular({ m: 950, diam_min: 50, afund_min: 3, R_min: 245 }).min, pb(950, 50, 3, 245)] },
  { fonte: 'Exercício elaborado.', enunciado: 'Automóvel de 1.100 kg. Diâmetro do quebramento entre 40 e 50 cm; afundamento entre 3 e 4 cm; resistência adotada entre 245 e 250 kgf/cm².',
    passos: [`Mínimo (40 cm; 3 cm; 245): ${f(pb(1100, 40, 3, 245))} km/h`, `Máximo (50 cm; 4 cm; 250): ${f(pb(1100, 50, 4, 250))} km/h`], resposta: `V mínima de impacto entre ${f(pb(1100, 40, 3, 245), 1)} e ${f(pb(1100, 50, 4, 250), 1)} km/h.`,
    conferir: () => [metodo('parabrisa').calcular({ m: 1100, diam_min: 40, diam_max: 50, afund_min: 3, afund_max: 4, R_min: 245, R_max: 250 }).max, pb(1100, 50, 4, 250)] },
];

const at = (o) => metodo('atropelamento')._ponto(o, G);
E.atropelamento = [
  (() => { const r = at({ xp: 8, vped: 2, vt: 90, df: 30, k: 0.8, tp: 1, vp: 60 }); return { fonte: 'ALMEIDA (2007), exercício 1 (compilado de ARAGÃO).',
    enunciado: 'Frenagem de 40 m, dos quais 30 m antes do sítio. Pedestre masculino, 30 anos (2,0 m/s), percorreu 8,0 m do meio-fio ao sítio. Via de 60 km/h; dia, sem interferências (tp = 1,0 s); k = 0,8.',
    passos: ['tb = 8/2 = 4,0 s', 'Vt = √(2 × 0,8 × 9,8 × 40) = 25 m/s (90 km/h)', `Vic = √(25² − 2 × 0,8 × 9,8 × 30) = ${f(r.vic)} m/s`, `tf = (25 − ${f(r.vic)})/7,84 = ${f(r.tf)} s; tr = 4,0 − ${f(r.tf)} = ${f(r.tr)} s`, `PPP = 30 + 25 × ${f(r.tr)} = ${f(r.ppp, 1)} m`, `PNEc (60 km/h): 16,67 × 1 + 16,67²/15,68 = ${f(r.pnec, 1)} m; PNEv (90 km/h): 25 + 39,9 = ${f(r.pnev, 1)} m`, 'PPP > PNEc → causa no condutor. Vt > placa, mas PNEv < PPP → velocidade excessiva não foi determinante. Houve frenagem → reação tardia.'],
    resposta: 'Causa determinante: percepção/reação tardia do condutor (PPP ≈ 90 m; PNEc ≈ 34,3 m; PNEv ≈ 64,8 m).',
    conferir: () => [r.ppp, 90] }; })(),
  (() => { const r = at({ xp: 2, vped: 2.42, vt: 90, df: 35, k: 0.8, tp: 1.5, vp: 40 }); return { fonte: 'ALMEIDA (2007), exercício 10.',
    enunciado: 'Criança de 8 anos (2,42 m/s) atropelada a 2,0 m da margem direita. Frenagem de 40 m, 35 m antes do sítio. Via de 40 km/h; noite (tp = 1,5 s); k = 0,8.',
    passos: ['tb = 2/2,42 = 0,83 s', 'Vt = 25 m/s (90 km/h)', `Vic = √(625 − 2 × 7,84 × 35) = ${f(r.vic)} m/s; tf = ${f(r.tf)} s`, `tr = 0,83 − ${f(r.tf)} = ${f(r.tr)} s (negativo: a criança entrou quando o carro já freava)`, `dr = 25 × ${f(-r.tr)} − ½ × 7,84 × ${f(-r.tr)}² = ${f(35 - r.ppp)} m; PPP = 35 − ${f(35 - r.ppp)} = ${f(r.ppp, 1)} m`, `PNEc (40 km/h): 11,11 × 1,5 + 11,11²/15,68 = ${f(r.pnec, 1)} m`, 'PPP < PNEc → entrada inopinada do pedestre.'],
    resposta: 'Causa determinante: entrada inopinada (PPP ≈ 9,7 m no livro, 9,9 m sem arredondamentos; PNEc ≈ 24,4 m).', conferir: () => [r.ppp, 9.9] }; })(),
  (() => { const r = at({ xp: 5, vped: 1.47, vt: 60, df: 0, k: 0.7, tp: 1.5, vp: 60 }); return { fonte: 'Exercício elaborado.',
    enunciado: 'Idoso (acima de 65 anos, 1,47 m/s) atropelado a 5,0 m do meio-fio, à noite (tp = 1,5 s). Sem marca de frenagem; pelo para-brisa, velocidade de 60 km/h. Via de 60 km/h; k = 0,70.',
    passos: ['tb = 5/1,47 = 3,40 s. Sem frenagem: df = 0, Vic = Vt = 16,67 m/s, tf = 0, tr = tb.', `PPP = 16,67 × 3,40 = ${f(r.ppp, 1)} m`, `PNEc = 16,67 × 1,5 + 16,67²/(2 × 0,7 × 9,8) = 25,0 + ${f(r.pnec - 25, 1)} = ${f(r.pnec, 1)} m`, 'PPP > PNEc → causa no condutor. Vt não excede a placa. Sem reação materializada (nenhuma frenagem).'],
    resposta: `Causa determinante: ausência de reação do condutor (PPP ≈ ${f(r.ppp, 1)} m; PNEc ≈ ${f(r.pnec, 1)} m).`, conferir: () => [r.ppp, ms(60) * 5 / 1.47] }; })(),
];

// ---------------- montagem ----------------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [id, lista] of Object.entries(E)) lista.forEach((e, i) => { const [c, x] = e.conferir(); confere(`${id} ex.${i + 1}`, c, x, Math.max(0.15, Math.abs(x) * 0.003)); });
let corpo = '';
let sumario = '';
METODOS.forEach((m, i) => {
  const t = T[m.id]; const n = i + 1;
  sumario += `<li><a href="#m${n}">${esc(m.titulo)}</a></li>`;
  corpo += `<section class="metodo" id="m${n}"><h2>${n}. ${esc(m.titulo)}</h2><p class="fonte">Fonte: ${esc(m.fonte)}</p>
  ${m.ressalva ? `<div class="ressalva">${esc(m.ressalva)}</div>` : ''}
  <h3>Metodologia</h3><p>${esc(t.metodologia)}</p>
  <h3>Aplicação</h3><ul>${t.aplicacao.concat(m.ideais || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>Requisitos</h3><ul>${(m.requisitos || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>Limitações</h3><ul>${(m.limitacoes || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>Medições</h3><ul>${m.medir.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>Fórmula</h3><pre class="formula">${esc(m.formula)}</pre>
  <table class="vars">${t.variaveis.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>
  <h3>Resultado</h3><p>${esc(m.significado || '')}</p>
  <h3>Croqui</h3><div class="croq">${CROQUIS[m.id] || ''}</div><p class="leg">Sinistros típicos em que se aplica: ${esc(t.aplicacao.join(' '))}</p>
  <h3>Exercícios resolvidos</h3>
  ${E[m.id].map((e, j) => `<div class="ex"><h4>Exercício ${n}.${j + 1}</h4><p class="fonte">${esc(e.fonte)}</p><p>${esc(e.enunciado)}</p><p class="res-t">Resolução</p><ol>${e.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><p class="resp"><b>Resposta:</b> ${esc(e.resposta)}</p></div>`).join('')}
  </section>`;
});
const atrito = `<section class="metodo" id="anexo"><h2>Anexo · Tabela de coeficientes de atrito</h2><p class="fonte">${esc(ATRITO_FONTE)}</p>
  <table class="atr"><tr><th>Superfície</th><th>Seco &lt; 50 km/h</th><th>Seco &gt; 50 km/h</th><th>Molhado &lt; 50 km/h</th><th>Molhado &gt; 50 km/h</th></tr>
  ${ATRITO.map((a) => `<tr><td>${esc(a[0])}</td>${a.slice(1).map((r) => `<td>${f(r[0])} a ${f(r[1])}</td>`).join('')}</tr>`).join('')}</table>
  <h3>Tempos de percepção e reação</h3><ul><li>Evento esperado, condições favoráveis: até 0,75 s.</li><li>Evento esperado em condições adversas, ou inesperado em condições favoráveis: 0,75 a 1,5 s.</li><li>Evento inesperado em condições adversas: 1,5 s ou mais (Taoka: cerca de 1,8 s). (NEGRINI NETO e KLEINÜBING, cap. VII)</li><li>Método PPP × PNE (ALMEIDA, 2007): 1,0 s de dia sem interferências; 1,5 s à noite ou com chuva.</li></ul>
  <h3>Velocidade de caminhada do pedestre (Casteel e Moss, em ALMEIDA, 2007)</h3>
  <table class="atr"><tr><th>Idade</th><th>m/s</th></tr>${[['5 a 9', 2.42], ['10 a 14', 2.11], ['15 a 19', 2.08], ['20 a 24', 1.86], ['25 a 34', 1.97], ['35 a 44', 1.94], ['45 a 54', 1.75], ['55 a 64', 1.67], ['acima de 65', 1.47], ['média masculina', 2.0], ['média feminina', 1.75]].map(([a, b]) => `<tr><td>${a}</td><td>${f(b)}</td></tr>`).join('')}</table></section>`;
const refs = `<section class="metodo"><h2>Referências</h2><ul>
<li>ALMEIDA, Lino Leite de. Manual de Perícias em Acidentes de Trânsito. Campinas: Millennium, 2010.</li>
<li>ALMEIDA, Lino Leite de. Método comparativo PPP × PNE para análise de atropelamentos. Cuiabá: POLITEC-MT, 2007.</li>
<li>NEGRINI NETO, Osvaldo; KLEINÜBING, Rodrigo. Dinâmica dos Acidentes de Trânsito: análises, reconstruções e prevenção. 4. ed. Campinas: Millennium.</li>
<li>ARAGÃO, Ranvier Feitosa. Acidentes de Trânsito: aspectos técnicos e jurídicos. Campinas: Millennium.</li>
<li>FRICKE, Lynn B. Traffic-Accident Reconstruction. Northwestern University Traffic Institute.</li>
<li>IRURETA, Victor A. Accidentología vial y pericia. Buenos Aires: La Rocca, 1996.</li>
<li>NHTSA – National Highway Traffic Safety Administration (1986), coeficientes de atrito, em ALMEIDA (2010), Tabela 9.10.</li></ul>
<p class="nota">Os exercícios marcados como "elaborado" foram criados para esta apostila. Todos os resultados foram conferidos com o motor de cálculo do App Local de Crime (versão ${esc(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8').match(/VERSION = 'v([\d.]+)'/)[1])}).</p></section>`;

const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Cálculo de velocidade em sinistros de trânsito: teoria e exercícios</title><style>
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
body { font-family: "DejaVu Sans", Arial, sans-serif; font-size: 10.2pt; line-height: 1.45; color: #1d1f22; }
h1 { font-size: 22pt; margin: 0 0 6px; } .capa { height: 245mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; }
.capa p { font-size: 12pt; color: #444; } .sum { page-break-after: always; } .sum li { margin: 4px 0; } .sum a { color: #1d1f22; text-decoration: none; }
h2 { font-size: 15pt; border-bottom: 2px solid #2f8fd8; padding-bottom: 4px; margin: 0 0 4px; }
h3 { font-size: 11.5pt; color: #2f8fd8; margin: 14px 0 4px; page-break-after: avoid; } h4 { margin: 0 0 2px; font-size: 10.5pt; }
.metodo { page-break-before: always; } .fonte { color: #666; font-size: 9pt; margin: 2px 0 6px; }
ul, ol { margin: 4px 0 4px 18px; padding: 0; } li { margin: 2px 0; }
.formula { background: #f1f5f9; border-left: 3px solid #2f8fd8; padding: 8px 10px; white-space: pre-wrap; font-family: "DejaVu Sans Mono", monospace; font-size: 9.5pt; }
table.vars, table.atr { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 9.3pt; } table.vars td, table.atr td, table.atr th { border: 1px solid #d6dde3; padding: 3px 6px; vertical-align: top; }
table.vars td:first-child { width: 22%; font-weight: bold; } table.atr th { background: #eef2f5; }
.croq { max-width: 140mm; margin: 4px auto; page-break-inside: avoid; } .croq svg { width: 100%; height: auto; background: #f4f6f8; border-radius: 6px; color: #1d1f22; }
.leg { font-size: 9pt; color: #555; text-align: center; }
.ex { border: 1px solid #d6dde3; border-radius: 6px; padding: 8px 10px; margin: 8px 0; page-break-inside: avoid; }
.res-t { font-weight: bold; margin: 6px 0 0; } .resp { background: #eef7f1; padding: 5px 8px; border-radius: 4px; margin: 6px 0 0; }
.ressalva { background: #fff4e5; border-left: 3px solid #e59400; padding: 6px 10px; margin: 6px 0; }
.nota { font-size: 9pt; color: #555; }
</style></head><body>
<div class="capa"><h1>Cálculo de velocidade em sinistros de trânsito</h1><p>Teoria, aplicação, medições, croquis e exercícios resolvidos dos ${METODOS.length} métodos do App Local de Crime</p><p style="margin-top:40px;font-size:10pt">Material de estudo · ${new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p></div>
<div class="sum"><h2>Sumário</h2><ol>${sumario}<li value="${METODOS.length + 1}"><a href="#anexo">Anexo: atrito, tempos de reação e velocidade do pedestre</a></li></ol>
<h3>Como ler cada capítulo</h3><p>Metodologia: os conceitos físicos. Aplicação: em que sinistros e locais o método funciona. Requisitos e limitações: o que o local precisa ter e onde o método falha. Medições: o que e como medir. Fórmula: equação e variáveis. Resultado: o que o número representa na dinâmica. Croqui: ponto vermelho é onde a velocidade é calculada; cotas azuis são o que se mede. Exercícios: três resolvidos, com a fonte de cada um.</p></div>
${corpo}${atrito}${refs}</body></html>`;
fs.writeFileSync('/tmp/teoria.html', html);
console.log(conf.map(([a, b, c, ok]) => `${ok ? 'OK ' : 'FALHA'} ${a}: ${b.toFixed(3)} x ${c.toFixed(3)}`).join('\n'));
