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
];
let ok = 0;
for (const [nome, v, esp] of casos) { const tol = esp < 2 ? 0.006 : Math.max(0.15, esp * 0.002); const pass = Math.abs(v - esp) <= tol; ok += pass; console.log(pass ? 'OK  ' : 'FALHA', nome, '→', v.toFixed(3)); }
console.log(ok + '/' + casos.length);
