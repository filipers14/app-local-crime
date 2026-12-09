import { metodo } from '../../js/calc.js';
const c = (id, p) => metodo(id).calcular(p);
const casos = [
  ['cap.9 ex.2 (k=0,65; 32,40 m) = 73,20', c('frenagem', { d1: 32.4, k1_min: 0.65, k1_max: 0.65, vf_min: 0 }).min, 73.20],
  ['cap.13 ex.1 (R100 k0,6) = 87,3', c('curva', { raio: 100, k_min: 0.6, k_max: 0.6 }).min, 87.3],
  ['cap.13 ex.2 (R210 k0,4 8°) = 120,0', c('curva', { raio: 210, k_min: 0.4, k_max: 0.4, sup: 8 }).min, 120.0],
  ['cap.13 ex.3 (R80 k0,8) = 90', c('curva', { raio: 80, k_min: 0.8, k_max: 0.8 }).min, 90],
  ['cap.12 ex.1 (X26 H8 8°) = 61,3', c('lancamento', { X: 26, H: 8, th_min: 8 }).min, 61.3],
  ['cap.12 ex.2 (X16,4 H12 0°) = 37,8', c('lancamento', { X: 16.4, H: 12, th_min: 0 }).min, 37.8],
  ['cap.12 ex.3 (X48,3 H3 10°) = 132,19', c('lancamento', { X: 48.3, H: 3, th_min: 10 }).min, 132.19],
  ['cap.12 ex.4 (X10,5 H4 −12°) = 64,33', c('lancamento', { X: 10.5, H: 4, th_min: -12 }).min, 64.33],
  ['cap.12 ex.5 (X6,5 H2,2 −11°) = 54,50', c('lancamento', { X: 6.5, H: 2.2, th_min: -11 }).min, 54.50],
  ['cap.12 moto ex.2 (X24 H1,05 15°) = 69,8', c('motoqueiro', { X: 24, H: 1.05, th_min: 15, th_max: 15 }).min, 69.8],
  ['cap.12 moto ex.2 total (+frenagem 8,5 m k0,7) = 79,9', c('frenagem', { d1: 8.5, k1_min: 0.7, k1_max: 0.7, vf_min: 69.8 }).min, 79.9],
  ['cap.9 coef. ex.1 = 0,82', c('kmedio', { k1_min: 0.85, k2_min: 0.40, m1: 3500, m2: 250 }).min, 0.82],
  ['cap.9 coef. ex.2 = 0,65', c('kmedio', { k1_min: 0.6, k2_min: 0.85, m1: 15000, m2: 4200 }).min, 0.65],
  ['cap.9 moto 30 cm: Fricke 60 / Irureta 55', c('danos_moto', { X: 30 }).max, 60],
  // Negrini & Kleinübing, cap. VII, exercício 3.1 (a fonte usa g = 10)
  ['Negrini VII 3.1: u = 20 m/s pós-impacto (33,3 m, μ 0,6) = 72 km/h', c('frenagem', { d1: 33.3, k1_min: 0.6, k1_max: 0.6, vf_min: 0, g: 10 }).min, 72],
  ['Negrini VII 3.1: PCQM 1400/350 kg acoplados a 72 km/h = 90 km/h', c('pcqm1d', { m1: 1400, m2: 350, v2_min: 0, u1_min: 72, u2_min: 72 }).min, 90],
  ['Negrini VII 3.1: v0 com 23 m de frenagem = 108 km/h', c('frenagem', { d1: 23, k1_min: 0.6, k1_max: 0.6, vf_min: 90, g: 10 }).min, 108],
  ['Negrini VII 3.1: velocidade-limite (PS 83 m, t 2 s) = 78,3 km/h', c('evitabilidade', { v0_min: 108, df: 23, tr_min: 2, tr_max: 2, k_min: 0.6, k_max: 0.6, g: 10 }).min, 78.3],
  // Negrini & Kleinübing, cap. VIII, eq. 8.16: k convencional 0,8 → k_ABS 0,81
  ['Negrini VIII 8.16: k_ABS(0,8) = 0,81', metodo('frenagem_abs').kabs(0.8), 0.81],
  // Almeida (2010), cap. 11, PCQM gráfico (medição gráfica: tolerância de 1%)
  ['Almeida cap.11 ex.01: V1 = 60,69 km/h', c('pcqm2d', { m1: 800, m2: 1200, a1: 0, a2_min: 90, b1_min: 40, b2_min: 40, u1_min: 31.86, u2_min: 31.86 }).min, 60.69, 0.65],
  ['Almeida cap.11 ex.02: V1 = 55,33 km/h', c('pcqm2d', { m1: 800, m2: 1000, a1: 0, a2_min: 90, b1_min: 45, b2_min: 30, u1_min: 34.92, u2_min: 28.5 }).min, 55.33, 0.6],
  // Leite, cap. 17 (para-brisa)
  ['Leite cap.17 ex.1 (1300 kg, Ø60 cm, 6 cm, 250 kgf/cm²) = 91', c('parabrisa', { m: 1300, diam_min: 60, afund_min: 6, R_min: 250 }).min, 91],
  // o livro calcula a área como 1926,5 cm² (troca de dígitos; π·25² = 1963,5). Com a área correta: 62,1 km/h.
  ['Leite cap.17 ex.2 (950 kg, Ø50 cm, 3 cm, 245 kgf/cm²) = 61,2 no livro, 62,1 com a área correta', c('parabrisa', { m: 950, diam_min: 50, afund_min: 3, R_min: 245 }).min, 62.1],
];
const at = (p) => metodo('atropelamento')._ponto(p, 9.8);
const a1 = at({ xp: 8, vped: 2, vt: 90, df: 30, k: 0.8, tp: 1, vp: 60 });
const a10 = at({ xp: 2, vped: 2.42, vt: 90, df: 35, k: 0.8, tp: 1.5, vp: 40 });
for (const caso of [
  ['Almeida ex.1: PPP = 90,0 m', a1.ppp, 90], ['Almeida ex.1: PNEc = 34,3 m', a1.pnec, 34.3], ['Almeida ex.1: PNEv = 64,8 m', a1.pnev, 64.8],
  ['Almeida ex.10 (tr < 0): PPP = 9,7 m (livro arredonda tf e tr)', a10.ppp, 9.7, 0.25], ['Almeida ex.10: PNEc = 24,4 m', a10.pnec, 24.4]]) casos.push(caso);
console.log('Almeida ex.1 conclusão:', metodo('atropelamento').detalhe({ xp: 8, vped_min: 2, vt_min: 90, df: 30, k_min: 0.8, tp_min: 1, vp: 60 }).slice(-2).join(' | '));
console.log('Almeida ex.10 conclusão:', metodo('atropelamento').detalhe({ xp: 2, vped_min: 2.42, vt_min: 90, df: 35, k_min: 0.8, tp_min: 1.5, vp: 40 }).slice(-1).join(' | '));
const det = (vp) => metodo('evitabilidade').detalhe({ v0_min: 108, df: 23, tr_min: 2, tr_max: 2, k_min: 0.6, k_max: 0.6, g: 10, vp }).join(' | ');
console.log('70 km/h (esperado parada 70,3 m, evitável):', det(70));
console.log('90 km/h (esperado parada 102 m; o livro dá impacto 67,3 km/h supondo frenagem só nos mesmos 23 m; com o ponto de percepção fixo em 83 m, a frenagem a 90 km/h começa a 33 m do sítio e o impacto é 54,5 km/h):', det(90));
console.log('100 km/h (esperado parada 120 m):', det(100));
let ok = 0;
for (const [nome, v, esp, tl] of casos) { const tol = tl ?? (esp < 2 ? 0.006 : Math.max(0.15, esp * 0.002)); const pass = Math.abs(v - esp) <= tol; ok += pass; console.log(pass ? 'OK  ' : 'FALHA', nome, '→', v.toFixed(3)); }
console.log(ok + '/' + casos.length);
