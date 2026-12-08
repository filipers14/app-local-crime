// Cálculo de posições a partir das medidas de campo.
// Sistema local: origem em PR-A (0,0); eixo X de PR-A para PR-B; Y positivo à esquerda de PR-A → PR-B.
// Trilateração com 2 referências: interseção de circunferências (lado escolhido pelo perito).
// Com 3 ou mais referências: ajuste por mínimos quadrados (Gauss-Newton) e resíduo RMS como controle.

export const num = (v) => {
  if (v === null || v === undefined) return NaN;
  const s = String(v).trim().replace(',', '.');
  return s === '' ? NaN : Number(s);
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Interseção de duas circunferências. side = +1 (esquerda de c1→c2) ou -1 (direita).
export function intersect2(c1, r1, c2, r2, side) {
  const d = dist(c1, c2);
  if (!(d > 0)) return { error: 'As duas referências estão no mesmo ponto.' };
  if (r1 + r2 < d - 1e-9) return { error: `Medida impossível: ${fmt(r1)} + ${fmt(r2)} é menor que a distância entre as referências (${fmt(d)} m).` };
  if (Math.abs(r1 - r2) > d + 1e-9) return { error: `Medida impossível: a diferença entre ${fmt(r1)} e ${fmt(r2)} é maior que a distância entre as referências (${fmt(d)} m).` };
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const ux = (c2.x - c1.x) / d, uy = (c2.y - c1.y) / d;
  const mx = c1.x + a * ux, my = c1.y + a * uy;
  // perpendicular à esquerda de c1→c2 = (-uy, ux)
  return { x: mx + side * h * -uy, y: my + side * h * ux };
}

// Ajuste por mínimos quadrados a partir de um ponto inicial.
export function leastSquares(refs, start) {
  let p = { x: start.x, y: start.y };
  for (let it = 0; it < 50; it++) {
    let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
    for (const { c, r } of refs) {
      const di = dist(p, c) || 1e-9;
      const jx = (p.x - c.x) / di, jy = (p.y - c.y) / di;
      const res = di - r;
      a11 += jx * jx; a12 += jx * jy; a22 += jy * jy;
      b1 += jx * res; b2 += jy * res;
    }
    const det = a11 * a22 - a12 * a12;
    if (Math.abs(det) < 1e-12) break;
    const dx = (a22 * b1 - a12 * b2) / det;
    const dy = (a11 * b2 - a12 * b1) / det;
    p = { x: p.x - dx, y: p.y - dy };
    if (Math.hypot(dx, dy) < 1e-9) break;
  }
  const rms = Math.sqrt(refs.reduce((s, { c, r }) => s + (dist(p, c) - r) ** 2, 0) / refs.length);
  return { x: p.x, y: p.y, rms };
}

export function fmt(v, d = 2) {
  return Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—';
}

// pontos: registros PontoRef; medidas: registros Medida; nomes: {id: rotulo} de todos os alvos.
export function solve(pontos, medidas, nomes = {}) {
  const pos = {};       // id -> {x, y, rms, nrefs, fonte}
  const warnings = [];
  const origem = pontos.find((p) => (p.papel || '').startsWith('Origem'));
  const eixo = pontos.find((p) => (p.papel || '').startsWith('Eixo'));
  if (!origem || !eixo) {
    warnings.push('Cadastre um ponto de referência com papel "Origem (PR-A)" e outro com papel "Eixo (PR-B)".');
    return { pos, warnings };
  }
  const d = num(eixo.dist_origem_m);
  if (!(d > 0)) {
    warnings.push(`Informe a distância de ${eixo.rotulo || 'PR-B'} até a origem (campo do ponto de referência).`);
    return { pos, warnings };
  }
  pos[origem.id] = { x: 0, y: 0, nrefs: 0, fonte: 'origem', nivel: 0 };
  pos[eixo.id] = { x: d, y: 0, nrefs: 0, fonte: 'eixo', nivel: 0 };

  const tri = medidas.filter((m) => m.metodo === 'Trilateração' && m.alvo_id);
  const xy = medidas.filter((m) => m.metodo === 'Cartesiano' && m.alvo_id);

  for (const m of xy) {
    const x = num(m.x_m), y = num(m.y_m);
    if (Number.isFinite(x) && Number.isFinite(y)) pos[m.alvo_id] = { x, y, nrefs: 0, fonte: 'cartesiano', nivel: 1 };
    else warnings.push(`${nomes[m.alvo_id] || 'Medida'}: X e Y precisam ser preenchidos.`);
  }

  // Resolve em passadas: qualquer ponto já posicionado (PR de controle ou vestígio) passa a servir de referência.
  // nivel: 0 = PR-A/PR-B; 1 = medido de pontos nível 0; n+1 = medido a partir de um ponto de nível n (encadeado).
  let pending = tri.slice();
  for (let pass = 0; pass < 200 && pending.length; pass++) {
    const next = [];
    for (const m of pending) {
      const refs = [];
      for (const i of [1, 2, 3, 4]) {
        const rid = m[`ref${i}_id`], r = num(m[`dist${i}_m`]);
        if (rid && Number.isFinite(r) && pos[rid]) refs.push({ id: rid, c: pos[rid], r });
      }
      const name0 = nomes[m.alvo_id] || 'Medida';
      if ([1, 2, 3, 4].some((i) => m[`ref${i}_id`] === m.alvo_id)) { warnings.push(`${name0}: o ponto medido não pode ser referência de si mesmo.`); continue; }
      const declared = [1, 2, 3, 4].filter((i) => m[`ref${i}_id`] && Number.isFinite(num(m[`dist${i}_m`]))).length;
      if (refs.length < declared || refs.length < 2) { next.push(m); continue; }
      const side = (m.lado || '').startsWith('Direita') ? -1 : 1;
      const nivel = Math.max(...refs.slice(0, 2).map((r) => pos[r.id].nivel || 0)) + 1; // refs 3 e 4 só controlam
      const first = intersect2(refs[0].c, refs[0].r, refs[1].c, refs[1].r, side);
      const name = nomes[m.alvo_id] || 'Medida';
      if (first.error) { warnings.push(`${name}: ${first.error}`); continue; }
      if (!m.lado) warnings.push(`${name}: lado não informado; foi assumido "Esquerda".`);
      if (refs.length >= 3) {
        const ls = leastSquares(refs, first);
        pos[m.alvo_id] = { x: ls.x, y: ls.y, rms: ls.rms, nrefs: refs.length, fonte: 'trilateração', nivel };
        if (ls.rms > 0.10) warnings.push(`${name}: divergência de ${fmt(ls.rms * 100, 0)} cm entre as referências. Confira as medidas.`);
      } else {
        pos[m.alvo_id] = { x: first.x, y: first.y, nrefs: 2, fonte: 'trilateração', nivel };
      }
    }
    if (next.length === pending.length) break;
    pending = next;
  }
  for (const m of pending) {
    warnings.push(`${nomes[m.alvo_id] || 'Medida'}: precisa de duas referências já posicionadas, com distância preenchida (confira se uma referência não depende deste próprio ponto).`);
  }
  return { pos, warnings };
}

export function distances(pos, nomes) {
  const ids = Object.keys(pos);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      out.push({ a: nomes[ids[i]] || ids[i], b: nomes[ids[j]] || ids[j], d: dist(pos[ids[i]], pos[ids[j]]) });
    }
  }
  return out;
}
