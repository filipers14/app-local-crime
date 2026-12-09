// Croquis explicativos de cada método de cálculo: o que é cada medida e onde a velocidade é calculada.
// SVG desenhado à mão; cores: pista cinza, marcas de pneu escuras, medidas em azul, velocidade calculada em vermelho.
const AZ = '#2f8fd8', VM = '#e5484d', PI = '#6b7178', MK = '#1d1f22', VD = '#2e9d5b';
const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="${AZ}"/></marker>
<marker id="av" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="currentColor"/></marker></defs>`;
const svg = (h, body, leg = true) => `<svg class="croqui" viewBox="0 0 360 ${h + (leg ? 22 : 0)}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="11">${defs}${body}${leg ? `<g transform="translate(6,${h + 8})"><circle cx="5" cy="5" r="5" fill="${VM}"/><text x="14" y="9" fill="currentColor">velocidade calculada</text><line x1="140" y1="5" x2="170" y2="5" stroke="${AZ}" stroke-width="2"/><text x="175" y="9" fill="currentColor">medida no local</text></g>` : ''}</svg>`;
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" fill="${o.c || 'currentColor'}" text-anchor="${o.a || 'middle'}" font-size="${o.fs || 11}" ${o.b ? 'font-weight="bold"' : ''}>${s}</text>`;
const pista = (y, h, x1 = 0, x2 = 360) => `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${h}" fill="${PI}" opacity=".35"/><line x1="${x1}" y1="${y + h / 2}" x2="${x2}" y2="${y + h / 2}" stroke="#fff" stroke-dasharray="10 8" opacity=".7"/>`;
const carro = (x, y, rot = 0, cor = '#8aa0b4', lab = '', tr = false) => `<g transform="translate(${x},${y}) rotate(${rot})" ${tr ? 'opacity=".45"' : ''}><rect x="-20" y="-10" width="40" height="20" rx="5" fill="${cor}" stroke="${MK}" stroke-width="1" ${tr ? 'stroke-dasharray="3 2"' : ''}/><rect x="6" y="-8" width="9" height="16" rx="2" fill="#dfe8f0" opacity=".8"/>${lab ? t(0, 4, lab, { c: MK, fs: 10, b: 1 }) : ''}</g>`;
const marcas = (x1, x2, y, dash = '') => `<line x1="${x1}" y1="${y - 7}" x2="${x2}" y2="${y - 7}" stroke="${MK}" stroke-width="3" ${dash}/><line x1="${x1}" y1="${y + 7}" x2="${x2}" y2="${y + 7}" stroke="${MK}" stroke-width="3" ${dash}/>`;
const cota = (x1, y1, x2, y2, s, dy = -5, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${AZ}" stroke-width="1.6" marker-start="url(#ah)" marker-end="url(#ah)"/>${t((x1 + x2) / 2 + (o.dx || 0), (y1 + y2) / 2 + dy, s, { c: AZ, b: 1, a: o.a })}`;
const v = (x, y, s, ty = -12, a = 'middle') => `<circle cx="${x}" cy="${y}" r="6" fill="${VM}" stroke="#fff" stroke-width="1.5"/>${t(x, y + ty, s, { c: VM, b: 1, a })}`;
const seta = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.4" marker-end="url(#av)"/>`;
const nota = (y, s) => t(180, y, s, { fs: 10 });

export const CROQUIS = {
  frenagem: svg(160,
    pista(30, 56) + carro(35, 58, 0, '#8aa0b4', '', true) + marcas(70, 250, 58) + carro(270, 58, 0, '#8aa0b4', 'V1') + carro(318, 58, 0, '#d9b25c', 'V2')
    + `<path d="M292,44 l4,8 8,-3 -4,8 7,5 -9,1 1,9 -6,-6 -6,6 1,-9 -9,-1 7,-5 -4,-8 8,3z" fill="${VM}" opacity=".85"/>`
    + v(70, 58, 'V₀: início da frenagem', -36) + v(250, 58, 'Vf: no impacto', -36)
    + cota(70, 102, 250, 102, 'd = comprimento da marca de frenagem', 14)
    + nota(130, 'Vf = velocidade de impacto, calculada por outro método (PCQM, danos,') + nota(143, 'para-brisa, projeção). Vf = 0 só se o veículo parou sem colidir.')
    + nota(157, 'θ = inclinação da via ao longo das marcas (aclive +, declive −)')),
  frenagem_abs: svg(150,
    pista(30, 56) + carro(35, 58, 0, '#8aa0b4', '', true) + marcas(70, 270, 58, 'stroke-dasharray="14 10"') + carro(290, 58, 0, '#8aa0b4', 'V1')
    + v(70, 58, 'V₀: início da 1ª marca', -36)
    + cota(70, 102, 270, 102, 'd = do início da 1ª ao fim da última marca (com os vazios)', 14)
    + nota(132, 'Marcas de ABS: claras e pontilhadas; os vazios também são frenagem') + nota(146, 'Procure rente ao solo, contra a luz, ou com luz rasante à noite')),
  curva: svg(200,
    `<path d="M10,170 Q190,-10 350,170" fill="none" stroke="${PI}" stroke-width="44" opacity=".35"/>`
    + `<path d="M40,150 Q190,10 330,150" fill="none" stroke="${MK}" stroke-width="3" stroke-dasharray="2 3"/>`
    + `<line x1="70" y1="114" x2="300" y2="114" stroke="${AZ}" stroke-width="1.6" marker-start="url(#ah)" marker-end="url(#ah)"/>${t(185, 128, 'corda (c)', { c: AZ, b: 1 })}`
    + `<line x1="185" y1="114" x2="185" y2="80" stroke="${AZ}" stroke-width="1.6" marker-start="url(#ah)" marker-end="url(#ah)"/>${t(190, 100, 'flecha (f)', { c: AZ, b: 1, a: 'start' })}`
    + v(40, 150, 'V: início da derrapagem', 22, 'start')
    + nota(184, 'Marca de derrapagem lateral (estrias diagonais). R = c²/(8f) + f/2') + nota(198, 'Superelevação = inclinação transversal da pista na curva')),
  lancamento: svg(190,
    `<path d="M0,60 L120,60 L120,170 L360,170" fill="none" stroke="${MK}" stroke-width="2"/><rect x="0" y="60" width="120" height="6" fill="${PI}" opacity=".5"/>`
    + carro(95, 50, 0, '#8aa0b4', '', true)
    + `<path d="M120,56 Q215,40 300,166" fill="none" stroke="currentColor" stroke-dasharray="5 4"/>` + carro(320, 160, 25, '#8aa0b4', 'V1')
    + `<circle cx="300" cy="168" r="4" fill="${MK}"/>${t(296, 150, '1º contato', { fs: 10, a: 'end' })}`
    + v(120, 56, 'Vi: saída da pista', -12, 'start')
    + cota(132, 60, 132, 170, 'H = altura de queda', 0, { dx: 6, a: 'start' })
    + cota(120, 186 - 4, 300, 186 - 4, '', 0) + t(210, 178, 'X = alcance horizontal', { c: AZ, b: 1 })
    + t(60, 84, 'θ = inclinação da rampa', { fs: 10 })),
  motoqueiro: svg(190,
    `<line x1="0" y1="170" x2="360" y2="170" stroke="${MK}" stroke-width="2"/>`
    + `<rect x="95" y="120" width="24" height="50" fill="#8aa0b4" stroke="${MK}"/>${t(132, 160, 'obstáculo', { fs: 10, a: 'start' })}`
    + `<g transform="translate(60,150)"><circle cx="-18" cy="12" r="8" fill="none" stroke="${MK}" stroke-width="3"/><circle cx="22" cy="12" r="8" fill="none" stroke="${MK}" stroke-width="3"/><path d="M-18,12 L0,0 L22,12" stroke="${MK}" stroke-width="3" fill="none"/></g>`
    + `<circle cx="78" cy="120" r="7" fill="#c8a27a" stroke="${MK}"/>`
    + `<path d="M78,120 Q170,60 270,168" fill="none" stroke="currentColor" stroke-dasharray="5 4"/><circle cx="270" cy="168" r="4" fill="${MK}"/>${t(266, 160, '1º contato do corpo', { fs: 10, a: 'end' })}`
    + `<circle cx="335" cy="164" r="6" fill="#c8a27a" stroke="${MK}" opacity=".6"/>${t(335, 150, 'posição final', { fs: 9 })}`
    + v(60, 150, 'V da moto no impacto', -50, 'start')
    + cota(40, 120, 40, 170, 'H', 0, { dx: -10 }) + cota(78, 182, 270, 182, '', 0) + t(175, 178, 'X', { c: AZ, b: 1 })
    + t(355, 120, 'deslizamento: outro cálculo', { fs: 9, a: 'end' })),
  danos_auto: svg(150,
    `<rect x="250" y="20" width="16" height="110" fill="#9a9a9a" stroke="${MK}"/>${t(258, 14, 'obstáculo', { fs: 10 })}`
    + `<path d="M60,40 L220,40 L246,52 L250,75 L246,98 L220,110 L60,110 Z" fill="#8aa0b4" stroke="${MK}"/><path d="M220,40 L232,58 L238,75 L232,92 L220,110" fill="none" stroke="${VM}" stroke-width="2" stroke-dasharray="4 3"/>`
    + t(140, 79, 'V1', { b: 1, c: MK }) + cota(220, 128, 250, 128, '', 0) + t(236, 124, 'deformação', { c: AZ, b: 1, fs: 10 })
    + t(120, 140, 'Compare os danos com a Tabela 9.02 → parcela Vd', { fs: 10 }) + v(20, 20, 'Vd = parcela de velocidade dos danos', 4, 'start').replace('x="20" y="24"', 'x="32" y="24"'), true),
  danos_moto: svg(150,
    `<line x1="0" y1="110" x2="360" y2="110" stroke="${MK}"/>`
    + `<g><circle cx="80" cy="90" r="20" fill="none" stroke="${MK}" stroke-width="4"/><circle cx="230" cy="90" r="20" fill="none" stroke="${MK}" stroke-width="4"/><path d="M80,90 L130,55 L200,55 L230,90" stroke="${MK}" stroke-width="3" fill="none"/></g>`
    + `<circle cx="270" cy="90" r="20" fill="none" stroke="${MK}" stroke-width="2" stroke-dasharray="4 3" opacity=".6"/>${t(300, 120, 'posição original', { fs: 9 })}`
    + cota(80, 126, 270, 126, 'entre eixos original (ficha técnica)', 14) + cota(80, 22, 230, 22, 'entre eixos medido', -5)
    + t(250, 44, 'X = encurtamento', { c: AZ, b: 1, fs: 10, a: 'start' }) + v(20, 20, 'Vd = parcela', 4, 'start').replace('x="20" y="24"', 'x="32" y="24"')),
  soma: svg(130,
    pista(30, 50) + marcas(40, 150, 55) + `<rect x="150" y="30" width="14" height="50" fill="#9a9a9a"/>` + `<line x1="170" y1="55" x2="320" y2="55" stroke="${MK}" stroke-width="3" stroke-dasharray="2 4"/>` + carro(335, 55, 0, '#8aa0b4', 'V1')
    + v(40, 55, 'V total', -32)
    + t(95, 100, 'V frenagem', { c: AZ, b: 1 }) + t(157, 100, 'V danos', { c: AZ, b: 1 }) + t(245, 100, 'V deslizamento', { c: AZ, b: 1 })
    + nota(124, 'V total = √(V₁² + V₂² + V₃² ...): cada parcela por um método próprio')),
  kmedio: svg(130,
    pista(30, 50) + carro(260, 55, 0, '#8aa0b4', 'm1·k1') + `<g transform="translate(292,55)"><rect x="0" y="-8" width="26" height="16" rx="3" fill="#d9b25c" stroke="${MK}"/>${t(13, 4, 'm2', { c: MK, fs: 9, b: 1 })}</g>`
    + `<line x1="80" y1="55" x2="235" y2="55" stroke="${MK}" stroke-width="3" stroke-dasharray="6 4"/>` + `<circle cx="80" cy="55" r="5" fill="${MK}"/>${t(80, 24, 'sítio de colisão', { fs: 10 })}`
    + cota(80, 96, 240, 96, 'd: percurso acoplado até parar', 14) + nota(124, 'k médio = (k1·m1 + k2·m2) ÷ (m1 + m2): use-o na frenagem do conjunto'), false),
  pcqm1d: svg(190,
    pista(20, 60) + carro(40, 50, 0, '#8aa0b4', 'V1') + seta(64, 50, 110, 50) + carro(175, 50, 0, '#d9b25c', 'V2')
    + v(150, 50, 'v1: V1 no impacto', -22) + t(205, 32, 'v2 (0 se parado)', { fs: 10, a: 'start' })
    + pista(110, 60) + `<circle cx="80" cy="140" r="5" fill="${MK}"/>${t(80, 182, 'sítio de colisão', { fs: 10 })}` + carro(190, 140, 8, '#8aa0b4', 'V1') + carro(300, 140, -6, '#d9b25c', 'V2')
    + cota(80, 116, 170, 116, 'd1 → u1', 12) + cota(80, 168, 280, 168, 'd2 → u2', 12)
    + t(355, 15, 'ANTES', { a: 'end', fs: 10, b: 1 }) + t(355, 105, 'DEPOIS (posições finais)', { a: 'end', fs: 10, b: 1 })),
  pcqm2d: svg(210,
    `<rect x="0" y="80" width="360" height="50" fill="${PI}" opacity=".35"/><rect x="150" y="0" width="56" height="210" fill="${PI}" opacity=".35"/>`
    + carro(60, 112, 0, '#8aa0b4', 'V1', true) + seta(84, 112, 150, 112) + carro(178, 190, -90, '#d9b25c', 'V2', true) + seta(178, 168, 178, 128)
    + `<circle cx="172" cy="108" r="5" fill="${MK}"/>${t(150, 150, 'sítio de colisão', { fs: 10, a: 'end' })}`
    + `<line x1="172" y1="108" x2="300" y2="40" stroke="${AZ}" stroke-width="1.6" marker-end="url(#ah)"/>` + carro(318, 32, -28, '#8aa0b4', 'V1')
    + `<line x1="172" y1="108" x2="320" y2="96" stroke="${AZ}" stroke-width="1.6" marker-end="url(#ah)"/>` + carro(338, 96, -5, '#d9b25c', 'V2')
    + `<line x1="172" y1="108" x2="350" y2="108" stroke="currentColor" stroke-dasharray="4 3"/>${t(352, 124, 'eixo X', { fs: 9, a: 'end' })}`
    + `<path d="M212,108 A40,40 0 0 0 207,89" fill="none" stroke="${AZ}"/>${t(218, 92, 'β₁', { c: AZ, b: 1, a: 'start' })}`
    + `<path d="M252,108 A80,80 0 0 0 251,101" fill="none" stroke="${AZ}"/>${t(258, 104, 'β₂', { c: AZ, b: 1, a: 'start' })}`
    + t(240, 62, 'd₁ → u₁', { c: AZ, b: 1 }) + t(270, 130, 'd₂ → u₂', { c: AZ, b: 1 })
    + v(150, 112, 'v₁', -10) + v(178, 128, 'v₂', 4, 'start').replace('x="178" y="132"', 'x="188" y="140"')
    + t(60, 96, 'α₁ = 0°', { fs: 10 }) + t(214, 176, 'α₂ = 90°', { fs: 10, a: 'start' })
    + nota(205, 'Ângulos anti-horários a partir do eixo X; d = percurso do sítio à posição final')),
  evitabilidade: svg(170,
    pista(30, 56) + carro(30, 58, 0, '#8aa0b4', 'V1', true) + `<line x1="150" y1="51" x2="290" y2="51" stroke="${MK}" stroke-width="3"/><line x1="150" y1="65" x2="290" y2="65" stroke="${MK}" stroke-width="3"/>`
    + `<g transform="translate(305,58)"><rect x="-8" y="-14" width="16" height="28" rx="4" fill="#d9b25c" stroke="${MK}"/></g>${t(305, 24, 'obstáculo / sítio', { fs: 10 })}`
    + v(50, 58, 'P: ponto de percepção', -36, 'start') + `<line x1="150" y1="30" x2="150" y2="86" stroke="currentColor" stroke-dasharray="3 3"/>${t(150, 100, 'início da frenagem', { fs: 10 })}`
    + cota(50, 112, 150, 112, 'reação = V·t', 14) + cota(150, 112, 300, 112, 'frenagem antes do sítio', 14)
    + cota(50, 142, 300, 142, 'D = distância disponível', 14)
    + nota(166, 'Evitável se a distância de parada na velocidade permitida ≤ D')),
  parabrisa: svg(160,
    `<path d="M40,120 L80,30 L280,30 L320,120 Z" fill="#bcd6e8" stroke="${MK}" stroke-width="2" opacity=".9"/>`
    + `<g stroke="${MK}" stroke-width="1"><circle cx="180" cy="75" r="30" fill="none"/><circle cx="180" cy="75" r="16" fill="none"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="180" y1="75" x2="${180 + 30 * Math.cos(a * Math.PI / 180)}" y2="${75 + 30 * Math.sin(a * Math.PI / 180)}"/>`).join('')}</g>`
    + cota(150, 120, 210, 120, 'Ø do quebramento', 16)
    + `<g transform="translate(300,60)"><path d="M0,-30 L0,30" stroke="${MK}" stroke-width="3"/><path d="M0,-25 Q16,0 0,25" fill="none" stroke="${VM}" stroke-width="2"/>${cota(0, 0, 14, 0, '', 0)}</g>${t(318, 104, 'afundamento', { c: AZ, b: 1, fs: 10 })}`
    + v(180, 75, 'V mínima no atropelamento', -54) + nota(156, 'Vista frontal do para-brisa; à direita, perfil do vidro com o afundamento')),
  atropelamento: svg(210,
    `<rect x="0" y="20" width="360" height="12" fill="#b9b2a5" opacity=".6"/>${t(4, 16, 'calçada / bordo', { a: 'start', fs: 9 })}`
    + pista(32, 90) + `<rect x="0" y="122" width="360" height="12" fill="#b9b2a5" opacity=".6"/>`
    + carro(30, 100, 0, '#8aa0b4', 'V1', true) + marcas(160, 280, 100) + `<circle cx="280" cy="38" r="6" fill="#d9a066" stroke="${MK}"/>`
    + `<line x1="280" y1="40" x2="280" y2="92" stroke="${AZ}" stroke-width="1.6" marker-start="url(#ah)" marker-end="url(#ah)"/>${t(286, 70, 'travessia', { c: AZ, b: 1, a: 'start', fs: 10 })}`
    + v(280, 100, 'Vic: no atropelamento', -14, 'end') + `<circle cx="30" cy="100" r="4" fill="currentColor"/>${t(30, 82, 'PPP', { b: 1 })}`
    + cota(30, 150, 160, 150, 'Vt·tr', 14) + cota(160, 150, 280, 150, 'df (frenagem)', 14)
    + cota(30, 180, 280, 180, 'PPP: onde o carro estava quando o pedestre entrou', 14)
    + nota(206, 'Compara-se o PPP com o PNE (distância de parada) para achar a causa')),
};
