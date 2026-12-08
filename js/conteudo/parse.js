// Converte o texto estruturado do conteúdo (fichas, roteiros, POPs) em objetos.
// Formato:
//   # Título            -> novo documento
//   > linha              -> resumo/descrição (pode repetir)
//   ## Seção             -> nova seção
//   - item               -> item da seção
//   texto livre          -> parágrafo da seção
//   @fontes: A; B        -> chaves de FONTES
//   @tipos: X; Y         -> tipos de local a que se aplica (roteiros/POPs)
export function parseConteudo(txt) {
  const docs = [];
  let doc = null, sec = null;
  for (const raw of txt.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('# ')) { doc = { titulo: l.slice(2).trim(), resumo: [], secoes: [], fontes: [], tipos: [] }; docs.push(doc); sec = null; continue; }
    if (!doc) continue;
    if (l.startsWith('@fontes:')) { doc.fontes = l.slice(8).split(';').map((s) => s.trim()).filter(Boolean); continue; }
    if (l.startsWith('@tipos:')) { doc.tipos = l.slice(7).split(';').map((s) => s.trim()).filter(Boolean); continue; }
    if (l.startsWith('> ')) { doc.resumo.push(l.slice(2)); continue; }
    if (l.startsWith('## ')) { sec = { titulo: l.slice(3).trim(), itens: [] }; doc.secoes.push(sec); continue; }
    if (!sec) { sec = { titulo: '', itens: [] }; doc.secoes.push(sec); }
    if (l.startsWith('- ')) sec.itens.push({ t: l.slice(2), li: true });
    else sec.itens.push({ t: l, li: false });
  }
  return docs;
}
export const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
