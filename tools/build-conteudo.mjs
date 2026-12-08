// Gera js/conteudo/dados.js a partir dos textos em conteudo-src/.
// Uso: node tools/build-conteudo.mjs
import { readFileSync, writeFileSync, readdirSync } from 'fs';
const dir = new URL('../conteudo-src/', import.meta.url);
const ler = (pref) => readdirSync(dir).filter((f) => f.startsWith(pref)).sort().map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
const esc = (s) => JSON.stringify(s);
const out = `// Gerado por tools/build-conteudo.mjs a partir de conteudo-src/. Não editar à mão.
export const FICHAS_TXT = ${esc(ler('fichas'))};
export const ROTEIROS_TXT = ${esc(ler('roteiros'))};
export const POPS_TXT = ${esc(ler('pops'))};
`;
writeFileSync(new URL('../js/conteudo/dados.js', import.meta.url), out);
console.log('ok', out.length);
