import * as db from './db.js';
import { TABLES, LOCAL_LISTS, MODULOS, modulosDo, tiposDaNatureza } from './schema.js';
const naturezaDoLocal = {}; // localId -> natureza da ocorrência (para filtrar o tipo de local)
import { diligenciasDo, DILIGENCIAS } from './diligencias.js';
import { POP_CHECKLISTS } from './consulta.js';
import { FICHAS, ROTEIROS, POPS, FONTES, fichaDoTipo, roteiroDoTipo, popsDoTipo } from './conteudo/index.js';
import { LISTAS_PADRAO } from './listas-padrao.js';
import * as syncer from './sync.js';
import { solve, distances, fmt, num } from './geo.js';
import { CROQUIS } from './croquis.js';
import { METODOS, metodo as metodoCalc, fmtFaixa, ATRITO, ATRITO_FONTE, OUTROS_K } from './calc.js';

const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHIP_LIMIT = 25;
let LISTAS = LISTAS_PADRAO;
let shown = {};          // registros exibidos na tela atual, por id
let saveTimers = {};

// ---------- utilidades ----------
function toast(msg, ms = 3000) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
function go(hash) { location.hash = hash; }
function opts(list) { return LISTAS[list] || LISTAS_PADRAO[list] || []; }
function brDate(iso) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : iso;
}
function localNow() {
  const d = new Date(); const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function nextLabel(table, siblings) {
  const t = TABLES[table];
  if (table === 'PontoRef') {
    const used = new Set(siblings.map((s) => s.rotulo));
    for (let i = 0; i < 26; i++) { const l = 'PR-' + String.fromCharCode(65 + i); if (!used.has(l)) return l; }
    return 'PR-' + (siblings.length + 1);
  }
  if (!t.prefix) return '';
  const used = new Set(siblings.map((s) => s.rotulo));
  let i = siblings.length + 1;
  while (used.has(t.prefix + i)) i++;
  return t.prefix + i;
}
function semAcento(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(); }
function pastaSugerida(oc, local) {
  const nat = semAcento(oc.natureza || '').split(/[ /]/)[0] || 'OCORRENCIA';
  return [oc.bu, semAcento(local && local.municipio), nat].filter(Boolean).join('_');
}

// ---------- campos ----------
function fieldHtml(rec, f) {
  const v = rec[f.k];
  const id = `f_${rec.id}_${f.k}`;
  const attrs = `data-id="${rec.id}" data-k="${f.k}" data-type="${f.type}"`;
  let input = '';
  switch (f.type) {
    case 'textarea':
      input = `<textarea id="${id}" ${attrs} placeholder="Texto livre; pode usar o ditado do teclado">${esc(v)}</textarea>`;
      break;
    case 'number':
      input = `<input id="${id}" ${attrs} type="text" inputmode="decimal" value="${esc(v)}">`;
      break;
    case 'datetime':
      input = `<div class="inline"><input id="${id}" ${attrs} type="datetime-local" value="${esc(v)}">
        <button class="btn small" data-act="now" data-for="${id}">Agora</button></div>`;
      break;
    case 'gps': {
      const link = v ? `<a href="https://maps.google.com/?q=${encodeURIComponent(v)}" target="_blank" rel="noopener">abrir no mapa</a>` : '';
      input = `<div class="inline"><input id="${id}" ${attrs} type="text" value="${esc(v)}" placeholder="lat, long">
        <button class="btn small" data-act="gps" data-for="${id}">GPS</button></div><div class="help">${link}</div>`;
      break;
    }
    case 'enum': case 'enumlist': {
      let list = opts(f.list);
      if (f.list === 'Local|tipo_local') list = tiposDaNatureza(naturezaDoLocal[rec.id], list);
      const sel = f.type === 'enumlist' ? (Array.isArray(v) ? v : []) : [v];
      if (f.type === 'enum' && list.length > CHIP_LIMIT) {
        const dl = `dl_${f.list.replace(/\W/g, '_')}`;
        input = `<input id="${id}" ${attrs} type="text" list="${dl}" value="${esc(v)}" placeholder="Digite para buscar">
          <datalist id="${dl}">${list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>`;
      } else {
        const extra = sel.filter((s) => s && !list.includes(s)); // valor antigo fora da lista
        input = `<div class="chips">${list.concat(extra).map((o) =>
          `<button type="button" class="chip ${sel.includes(o) ? 'on' : ''}" ${attrs} data-val="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
      }
      break;
    }
    case 'ref':
      input = `<select id="${id}" ${attrs}><option value="">—</option>${(rec.__refopts?.[f.k] || []).map(([val, lab]) =>
        `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
      break;
    default:
      input = `<input id="${id}" ${attrs} type="text" ${f.inputmode ? `inputmode="${f.inputmode}"` : ''} value="${esc(v)}">`;
  }
  return `<div class="field"><label for="${id}">${esc(f.label)}${f.req ? ' *' : ''}</label>${input}${f.help ? `<div class="help">${esc(f.help)}</div>` : ''}</div>`;
}

function formHtml(rec, fields) {
  shown[rec.id] = rec;
  return fields.map((f) => fieldHtml(rec, f)).join('');
}

function groupedForm(rec, table, openFirst = true) {
  const groups = [];
  for (const f of TABLES[table].fields) {
    const g = f.group || TABLES[table].label;
    let grp = groups.find((x) => x.name === g);
    if (!grp) { grp = { name: g, fields: [] }; groups.push(grp); }
    grp.fields.push(f);
  }
  shown[rec.id] = rec;
  return groups.map((g, i) => `<details class="group" ${openFirst === true && i < 2 ? 'open' : ''}>
    <summary>${esc(g.name)}</summary><div class="body">${g.fields.map((f) => fieldHtml(rec, f)).join('')}</div></details>`).join('');
}

function queueSave(rec) {
  clearTimeout(saveTimers[rec.id]);
  saveTimers[rec.id] = setTimeout(async () => {
    const clean = { ...rec }; delete clean.__refopts;
    await db.save(clean);
    rec.updated_at = clean.updated_at; rec.created_at = clean.created_at;
    refreshSyncBadge(); scheduleAutoSync();
  }, 350);
}

async function flushSaves() {
  const ids = Object.keys(saveTimers);
  for (const id of ids) {
    clearTimeout(saveTimers[id]);
    const rec = shown[id];
    if (rec) { const c = { ...rec }; delete c.__refopts; await db.save(c); }
  }
  saveTimers = {};
}

function setValue(el, value) {
  const rec = shown[el.dataset.id];
  if (!rec) return;
  rec[el.dataset.k] = value;
  queueSave(rec);
  if (rec._table === 'Medida' && el.dataset.k === 'metodo') flushSaves().then(render);
  if (rec._table === 'Vestigio' && el.dataset.k === 'tipo') atualizaLinkFicha(rec.tipo);
  if (rec._table === 'Diligencia' && el.dataset.k === 'situacao') flushSaves().then(render);
  if (rec._table === 'Local' && el.dataset.k === 'status' && value === 'Concluído') {
    const p = [...document.querySelectorAll('details.group > summary')].find((x) => /Diligências/.test(x.textContent) && x.querySelector('.pill.dirty'));
    if (p) toast(`Atenção: ${p.querySelector('.pill.dirty').textContent} no checklist de diligências (seção 2).`, 6000);
  }
  if (((rec._table === 'Ocorrencia' && el.dataset.k === 'natureza') || (rec._table === 'Local' && el.dataset.k === 'tipo_local')) && location.hash.startsWith('#/local/')) flushSaves().then(render);
  if (rec._table === 'Ocorrencia' && el.dataset.k === 'bu') checkBu(rec);
}

document.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.k) return;
  if (['text', 'textarea', 'number', 'gps', 'enum', 'datetime'].includes(el.dataset.type)) setValue(el, el.value);
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.k && el.dataset.type === 'ref') setValue(el, el.value);
});
document.addEventListener('click', async (e) => {
  const chip = e.target.closest('.chip');
  if (chip && chip.dataset.k) {
    const rec = shown[chip.dataset.id];
    const val = chip.dataset.val;
    if (chip.dataset.type === 'enumlist') {
      const arr = Array.isArray(rec[chip.dataset.k]) ? rec[chip.dataset.k].slice() : [];
      const i = arr.indexOf(val);
      if (i >= 0) arr.splice(i, 1); else arr.push(val);
      chip.classList.toggle('on');
      setValue(chip, arr);
    } else {
      const on = chip.classList.contains('on');
      chip.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('on'));
      if (!on) chip.classList.add('on');
      setValue(chip, on ? '' : val);
    }
    return;
  }
  const act = e.target.closest('[data-act]');
  if (!act) return;
  e.preventDefault();
  const a = act.dataset.act;
  if (a === 'now') {
    const inp = document.getElementById(act.dataset.for);
    inp.value = localNow(); setValue(inp, inp.value);
  } else if (a === 'gps') {
    const inp = document.getElementById(act.dataset.for);
    if (!navigator.geolocation) return toast('GPS indisponível neste aparelho.');
    toast('Obtendo posição…', 8000);
    navigator.geolocation.getCurrentPosition((p) => {
      inp.value = `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`;
      setValue(inp, inp.value);
      toast(`Posição registrada (precisão de ±${Math.round(p.coords.accuracy)} m).`);
    }, (err) => toast('Não foi possível obter o GPS: ' + err.message), { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
  } else if (actions[a]) {
    await actions[a](act.dataset);
  }
});

// ---------- ações ----------
const actions = {
  async novaOcorrencia() {
    const oc = await db.create('Ocorrencia', { bu: '', natureza: '' });
    const l = await db.create('Local', { ocorrencia_id: oc.id, rotulo: 'L1', status: 'Em exame no local', dh_acionamento: localNow() });
    go(`#/local/${l.id}`);
  },
  async novoLocal({ oc }) {
    await flushSaves();
    const irmaos = await db.children('Local', 'ocorrencia_id', oc);
    const l = await db.create('Local', { ocorrencia_id: oc, rotulo: nextLabel('Local', irmaos), status: 'Em exame no local' });
    go(`#/local/${l.id}`);
  },
  async novoItem({ table, local }) {
    await flushSaves();
    const irmaos = await db.children(table, 'local_id', local);
    const fields = { local_id: local };
    if (TABLES[table].prefix) fields.rotulo = nextLabel(table, irmaos);
    if (table === 'PontoRef') fields.papel = irmaos.length === 0 ? 'Origem (PR-A)' : irmaos.length === 1 ? 'Eixo (PR-B)' : 'Controle';
    if (table === 'Medida') fields.metodo = 'Trilateração';
    const r = await db.create(table, fields);
    go(`#/rec/${table}/${r.id}`);
  },
  async addModulo({ table, local }) {
    await flushSaves();
    const r = await db.create(table, { local_id: local });
    refreshSyncBadge(); scheduleAutoSync();
    await render();
    const d = document.querySelector(`[data-key="mod_${table}"]`); if (d) { d.open = true; d.scrollIntoView(); }
  },
  async removerModulo({ id }) {
    const rec = await db.get(id);
    if (!rec || !confirm(`Remover o formulário "${TABLES[rec._table].label}" e o que foi preenchido nele?`)) return;
    await db.softDelete(rec);
    refreshSyncBadge(); scheduleAutoSync(); render();
  },
  async excluir({ id, volta }) {
    const rec = await db.get(id);
    if (!rec) return;
    if (!confirm(`Excluir ${TABLES[rec._table].label.toLowerCase()} ${rec.rotulo || rec.bu || ''}?`)) return;
    await db.softDelete(rec);
    refreshSyncBadge(); scheduleAutoSync();
    go(volta || '#/');
  },
  async criarVersao({ local }) {
    await flushSaves();
    try {
      toast('Sincronizando antes de gerar a versão…', 10000);
      await syncer.sync(setSyncText);
      const payload = await montarVersao(local);
      toast('Gerando PDF…', 20000);
      const r = await syncer.snapshot(payload);
      toast(`Versão salva em ${r.pasta}/HISTORICO DE ATUALIZACOES.`, 6000);
    } catch (err) { toast('Não foi possível criar a versão: ' + err.message, 6000); }
    refreshSyncBadge();
  },
  async salvarConfig() {
    const url = document.getElementById('cfgUrl').value.trim();
    const token = document.getElementById('cfgToken').value.trim();
    await db.setMeta('script_url', url); await db.setMeta('script_token', token);
    try { await syncer.test(); toast('Conexão com a planilha OK.'); await doSync(); } catch (err) { toast('Falha: ' + err.message, 6000); }
  },
  async exportar() {
    const data = { app: 'local-crime', exportado_em: new Date().toISOString(), registros: await db.everything() };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `backup_local_crime_${localNow().replace(/[:T]/g, '-')}.json`;
    a.click();
  },
  async importar() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json';
    inp.onchange = async () => {
      const data = JSON.parse(await inp.files[0].text());
      let n = 0;
      for (const r of data.registros || []) { if (r.id && r._table && TABLES[r._table]) { await db.save(r); n++; } }
      toast(`${n} registros importados.`); render();
    };
    inp.click();
  },
  async tema() {
    const light = !document.documentElement.classList.contains('light');
    document.documentElement.classList.toggle('light', light);
    await db.setMeta('tema', light ? 'light' : 'dark');
  },
};

// ---------- telas ----------
const STATUS_ORDEM = ['Em exame no local', 'Aguardando análise', 'Laudo em elaboração', 'Concluído'];
const STATUS_COR = { 'Em exame no local': 'st-campo', 'Aguardando análise': 'st-aguarda', 'Laudo em elaboração': 'st-laudo', 'Concluído': 'st-ok' };
function dataCurta(iso) { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; }

async function viewHome() {
  const q = (sessionStorage.getItem('busca') || '').trim().toLowerCase();
  const ocs = {}; for (const o of await db.all('Ocorrencia')) ocs[o.id] = o;
  let locais = (await db.all('Local')).filter((l) => ocs[l.ocorrencia_id]);
  const dataDe = (l) => ocs[l.ocorrencia_id].dh_fato || l.dh_acionamento || l.dh_chegada || l.created_at || '';
  locais.sort((a, b) => String(dataDe(b)).localeCompare(String(dataDe(a))));
  if (q) locais = locais.filter((l) => `${ocs[l.ocorrencia_id].bu} ${l.rep}`.toLowerCase().includes(q));
  const nLocais = {}; for (const l of locais) nLocais[l.ocorrencia_id] = (nLocais[l.ocorrencia_id] || 0) + 1;
  const card = (l) => {
    const o = ocs[l.ocorrencia_id];
    return `<a class="item caso ${STATUS_COR[l.status] || ''}" href="#/local/${l.id}">
      <div class="row"><div class="grow"><div class="t">BU ${esc(o.bu || '(sem número)')}${nLocais[o.id] > 1 ? ` · ${esc(l.rotulo || '')}` : ''}</div>
      <div class="s">REP ${esc(l.rep || '—')} · ${esc(dataCurta(dataDe(l)) || 'sem data')}</div>
      <div class="s">${esc(o.natureza || 'natureza não informada')} · ${esc(l.municipio || 'município não informado')}</div></div>
      ${l._dirty || o._dirty ? '<span class="pill dirty">pendente</span>' : ''}</div></a>`;
  };
  const grupos = [...STATUS_ORDEM, ''].map((st) => {
    const ls = locais.filter((l) => (st ? l.status === st : !STATUS_ORDEM.includes(l.status)));
    if (!ls.length) return '';
    const aberto = q || st !== 'Concluído';
    return `<details class="statusgrp ${STATUS_COR[st] || ''}" ${aberto ? 'open' : ''}>
      <summary><span class="bar"></span>${esc(st || 'Sem status')} <span class="pill">${ls.length}</span></summary>
      ${ls.map(card).join('')}</details>`;
  }).join('');
  $app.innerHTML = `
    <nav class="tabs"><a href="#/" class="on">Registrar</a><a href="#/consultar">Consultar</a></nav>
    <a class="btn block" href="#/ocorrencias">Ver lista de ocorrências (BU)</a>
    <input type="search" id="busca" placeholder="Buscar pelo nº do BU ou da REP" value="${esc(sessionStorage.getItem('busca') || '')}">
    ${grupos || '<div class="empty">Nenhum local registrado.<br>Toque em “+ Novo local”.</div>'}
    <p class="muted" style="text-align:center;margin-top:24px"><a href="#/config">Configurações e backup</a><br>versão ${esc(window.APP_VERSION || '')}</p>
    <button class="btn primary fab" data-act="novaOcorrencia">+ Novo local</button>`;
  const b = document.getElementById('busca');
  b.addEventListener('input', () => { sessionStorage.setItem('busca', b.value); clearTimeout(b._t); b._t = setTimeout(viewHome, 300); });
  if (q) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
}

// Check-lists de POP SENASP por tipo de local (os itens estão em js/consulta.js)
const POP_CHECK_TIPOS = {
  'POP 6.01': ['Homicídio', 'Tentativa de homicídio', 'Feminicídio', 'Latrocínio', 'Suicídio', 'Morte a esclarecer', 'Encontro de cadáver', 'Encontro de ossada', 'Lesão corporal'],
  'POP 6.02': ['Furto', 'Roubo', 'Latrocínio', 'Arrombamento', 'Dano ao patrimônio'],
};
const checklistKey = (nome) => 'chk_' + nome.slice(4, 8).replace('.', '');
function checklistsDoTipo(tipo) {
  return Object.keys(POP_CHECKLISTS).filter((nome) => Object.entries(POP_CHECK_TIPOS).some(([k, ts]) => nome.startsWith(k) && ts.includes(tipo)));
}

function docHtml(d) {
  const sec = (s) => {
    const lis = s.itens.filter((i) => i.li), ps = s.itens.filter((i) => !i.li);
    return `${s.titulo ? `<h3>${esc(s.titulo)}</h3>` : ''}${ps.map((i) => `<p>${esc(i.t)}</p>`).join('')}${lis.length ? `<ul>${lis.map((i) => `<li>${esc(i.t)}</li>`).join('')}</ul>` : ''}`;
  };
  return `<div class="doc">${d.resumo.map((r) => `<p class="resumo">${esc(r)}</p>`).join('')}
    ${d.secoes.map(sec).join('')}
    ${d.fontes.length ? `<details class="fontes"><summary>Fontes</summary><ul>${d.fontes.map((f) => `<li>${esc(FONTES[f] || f)}</li>`).join('')}</ul></details>` : ''}</div>`;
}
const docTexto = (d) => [d.titulo, ...d.resumo, ...d.tipos, ...d.secoes.flatMap((s) => [s.titulo, ...s.itens.map((i) => i.t)])].join(' ');

async function viewConsultar(abrir) {
  const q = (sessionStorage.getItem('buscaConsulta') || '').trim().toLowerCase();
  const casa = (...t) => !q || semAcento(t.join(' ')).includes(semAcento(q));
  const bloco = (key, titulo, corpo, extra = '') => `<details class="group" data-key="${esc(key)}" id="c_${esc(key)}" ${q || abrir === key ? 'open' : ''}>
    <summary>${esc(titulo)} ${extra}</summary><div class="body">${corpo}</div></details>`;
  const docs = (lista) => lista.filter((d) => casa(docTexto(d))).map((d) => bloco(d.id, d.titulo, docHtml(d), d.tipos.filter((t) => t !== d.titulo).length && !d.id.startsWith('rot_sinistro') ? `<span class="muted">· ${esc(d.tipos.filter((t) => t !== d.titulo).join(', '))}</span>` : '')).join('') || '<p class="muted">Nada encontrado.</p>';
  const checks = Object.entries(POP_CHECKLISTS).map(([nome, itens]) => [nome, itens.filter(([, t]) => casa(nome, t))]).filter(([, i]) => i.length);
  const dils = DILIGENCIAS.filter((d) => casa(d.texto, d.base));
  const listaRef = [['Tipologia do sinistro', 'CompTransito|tipologia'], ['Regiões do veículo (siglas)', 'Veiculo|regioes_dano'],
    ['Sinalização vertical', 'CompTransito|sinalizacao_vertical'], ['Sinalização horizontal', 'CompTransito|sinalizacao_horizontal'], ['Tipo de via', 'CompTransito|tipo_via']]
    .map(([t, l]) => [t, opts(l).filter((o) => casa(t, o))]).filter(([, o]) => o.length);
  $app.innerHTML = `<nav class="tabs"><a href="#/">Registrar</a><a href="#/consultar" class="on">Consultar</a></nav>
    <input type="search" id="buscaC" placeholder="Buscar no material (ex.: arrombamento, lacre, sulcagem)" value="${esc(sessionStorage.getItem('buscaConsulta') || '')}">
    <h2>Fichas de vestígio</h2>
    ${docs(FICHAS)}
    <h2>Roteiros de busca por tipo de local</h2>
    ${docs(ROTEIROS)}
    <h2>POPs</h2>
    ${checks.map(([nome, itens]) => bloco(checklistKey(nome), nome + ' · check-list', `<ol class="pop">${itens.map(([n, t]) => `<li value="${esc(n)}">${esc(t)}</li>`).join('')}</ol>`)).join('')}
    ${docs(POPS)}
    <h2>Métodos de cálculo de velocidade</h2>
    ${METODOS.filter((m) => casa(m.titulo, m.fonte, m.formula, ...(m.requisitos || []), ...(m.limitacoes || []))).map((m) => bloco('met_' + m.id, m.titulo, `${CROQUIS[m.id] || ''}
      ${m.significado ? `<p><b>O que o resultado representa:</b> ${esc(m.significado)}</p>` : ''}
      <div class="formula">${esc(m.formula)}</div><p class="muted">Fonte: ${esc(m.fonte)}</p>
      ${m.ressalva ? `<div class="card warn">${esc(m.ressalva)}</div>` : ''}
      ${m.requisitos ? `<h3>Requisitos do local</h3><ul class="pop">${m.requisitos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3>Locais ideais</h3><ul class="pop">${m.ideais.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3>Limitações</h3><ul class="pop">${m.limitacoes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <h3>Como medir no local</h3><ul class="pop">${m.medir.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)).join('')}
    <h2>Diligências mínimas e base legal</h2>
    ${dils.length ? bloco('dil', 'Itens do checklist do local', `<ul class="pop">${dils.map((d) => `<li>${esc(d.texto)}<div class="muted">${esc(d.base)}</div></li>`).join('')}</ul>`) : ''}
    <h2>Referências de trânsito</h2>
    ${listaRef.map(([t, o]) => bloco('ref_' + t, t, `<ul class="pop">${o.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)).join('')}
    <p class="muted" style="text-align:center;margin-top:24px">Conteúdo versão ${esc(window.APP_VERSION || '')}. Fichas, roteiros e POPs de referência ficam no próprio app e funcionam sem internet.</p>`;
  const b = document.getElementById('buscaC');
  b.addEventListener('input', () => { sessionStorage.setItem('buscaConsulta', b.value); clearTimeout(b._t); b._t = setTimeout(() => viewConsultar(), 300); });
  if (q) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  if (abrir) document.getElementById('c_' + abrir)?.scrollIntoView({ block: 'start' });
}

async function checkBu(oc) {
  const el = document.getElementById('buAviso');
  if (!el) return;
  const outras = (await db.all('Ocorrencia')).filter((o) => o.id !== oc.id && String(o.bu).trim() && String(o.bu).trim() === String(oc.bu).trim());
  el.innerHTML = outras.length ? `<span class="warn">Já existe ocorrência com este BU. <a href="#/oc/${outras[0].id}">Abrir a existente</a> e adicionar um local nela.</span>` : '';
}

async function viewOcorrencias() {
  const ocs = (await db.all('Ocorrencia')).sort((a, b) => String(b.dh_fato || b.created_at).localeCompare(String(a.dh_fato || a.created_at)));
  const locais = await db.all('Local');
  $app.innerHTML = `<a class="back" href="#/">← Locais</a><h1>Ocorrências registradas <span class="pill">${ocs.length}</span></h1>
    ${ocs.map((o) => { const ls = locais.filter((l) => l.ocorrencia_id === o.id); return `<a class="item" href="#/oc/${o.id}">
      <div class="t">BU ${esc(o.bu || '(sem número)')}</div>
      <div class="s">${esc([dataCurta(o.dh_fato || ls[0]?.dh_acionamento || o.created_at), o.natureza || 'natureza não informada'].filter(Boolean).join(' · '))}</div>
      <div class="s">${ls.length} local${ls.length === 1 ? '' : 'is'}: ${esc(ls.map((l) => [l.rotulo, l.rep ? 'REP ' + l.rep : '', l.municipio].filter(Boolean).join(' ')).join(' | ') || '—')}</div></a>`; }).join('') || '<div class="empty">Nenhuma ocorrência.</div>'}`;
}

async function viewOcorrencia(id) {
  const oc = await db.get(id);
  if (!oc || oc.deleted === '1') return go('#/');
  const locais = (await db.children('Local', 'ocorrencia_id', id)).sort((a, b) => String(a.rotulo).localeCompare(String(b.rotulo)));
  $app.innerHTML = `<a class="back" href="#/ocorrencias">← Ocorrências</a>
    <h1>Ocorrência · BU ${esc(oc.bu || '(novo)')}</h1>
    <div class="card">${formHtml(oc, TABLES.Ocorrencia.fields)}<div id="buAviso"></div></div>
    <h2>Locais</h2>
    ${locais.map((l) => `<a class="item" href="#/local/${l.id}"><div class="t">${esc(l.rotulo || 'Local')} · ${esc(l.tipo_local || 'tipo não informado')}</div>
      <div class="s">${esc([l.endereco, l.municipio, l.status].filter(Boolean).join(' · '))}</div></a>`).join('')}
    <button class="btn block" data-act="novoLocal" data-oc="${id}">+ Adicionar outro local a este BU</button>
    <button class="btn block danger" data-act="excluir" data-id="${id}" data-volta="#/">Excluir ocorrência</button>`;
  if (!oc.bu) document.querySelector('[data-k="bu"]').focus();
  checkBu(oc);
}

function refOptions(table, siblingsByTable) {
  if (table === 'ALVO') {
    const out = [];
    for (const t of ['Vestigio', 'Veiculo', 'Envolvido', 'PontoRef']) {
      for (const r of siblingsByTable[t] || []) {
        if (t === 'PontoRef' && /^(Origem|Eixo)/.test(r.papel || '')) continue;
        out.push([r.id, `${r.rotulo || ''} · ${r.tipo || r.especie || r.papel || TABLES[t].label}`]);
      }
    }
    return out;
  }
  if (table === 'PONTO') {
    // Referências: primeiro os PRs fixos, depois qualquer ponto que já possa ter sido medido.
    const out = [];
    for (const t of ['PontoRef', 'Vestigio', 'Veiculo', 'Envolvido']) {
      for (const r of siblingsByTable[t] || []) {
        out.push([r.id, `${r.rotulo || ''} · ${r.tipo || r.especie || r.papel || TABLES[t].label}`]);
      }
    }
    return out;
  }
  return (siblingsByTable[table] || []).map((r) => [r.id, `${r.rotulo || ''} ${r.tipo || r.especie || r.papel || r.descricao || ''}`.trim()]);
}

async function loadLocalCtx(localId) {
  const local = await db.get(localId);
  if (!local) return null;
  const oc = await db.get(local.ocorrencia_id);
  const sib = {};
  for (const t of ['Preservacao', ...MODULOS.map((m) => m.table), 'Diligencia', ...LOCAL_LISTS]) {
    sib[t] = (await db.children(t, 'local_id', localId)).sort((a, b) =>
      String(a.rotulo || a.created_at).localeCompare(String(b.rotulo || b.created_at), 'pt', { numeric: true }));
  }
  const nomes = {};
  for (const t of ['Vestigio', 'Veiculo', 'Envolvido', 'PontoRef']) for (const r of sib[t]) nomes[r.id] = r.rotulo || TABLES[t].label;
  return { local, oc, sib, nomes };
}

function resumoItem(table, r, ctx) {
  switch (table) {
    case 'Veiculo': return [r.especie, r.marca_modelo, r.placa].filter(Boolean).join(' · ');
    case 'Envolvido': return [r.papel, r.nome, r.sexo].filter(Boolean).join(' · ');
    case 'Vestigio': return [r.tipo, r.descricao].filter(Boolean).join(' · ');
    case 'PontoRef': return [r.papel, r.descricao].filter(Boolean).join(' · ');
    case 'Relato': return [r.fonte, r.relato].filter(Boolean).join(' · ');
    case 'Calculo': return [ctx.nomes[r.veiculo_id], metodoCalc(r.metodo)?.titulo, r.resultado].filter(Boolean).join(' · ');
    case 'Medida': {
      const alvo = ctx.nomes[r.alvo_id] || r.descricao || '?';
      if (r.metodo === 'Trilateração') {
        const parts = [1, 2, 3, 4].filter((i) => r[`ref${i}_id`]).map((i) => `${ctx.nomes[r[`ref${i}_id`]] || '?'} ${r[`dist${i}_m`] || '?'} m`);
        return `${alvo} ← ${parts.join(' / ')}`;
      }
      if (r.metodo === 'Cartesiano') return `${alvo}: X ${r.x_m || '?'} · Y ${r.y_m || '?'}`;
      return `${r.descricao || 'Medida'}: ${r.valor_m || '?'} m`;
    }
    default: return '';
  }
}

async function viewLocal(id) {
  const ctx = await loadLocalCtx(id);
  if (!ctx || ctx.local.deleted === '1') return go('#/');
  const { local, oc, sib } = ctx;
  const pres = sib.Preservacao[0] || { id: db.uuid(), _table: 'Preservacao', local_id: id, deleted: '0' };
  const novo = (t) => ({ id: db.uuid(), _table: t, local_id: id, deleted: '0' });
  naturezaDoLocal[local.id] = oc.natureza;
  const auto = modulosDo(oc, local).map((m) => m.table);
  const mods = MODULOS.filter((m) => auto.includes(m.table) || sib[m.table].length);
  const extras = MODULOS.filter((m) => !mods.includes(m));
  const dils = diligenciasDo(mods.map((m) => m.table)).map((d) => ({ d, rec: sib.Diligencia.find((r) => r.item === d.id) || { ...novo('Diligencia'), item: d.id } }));
  const pendentes = dils.filter((x) => !x.rec.situacao).length;
  const dilHtml = `<details class="group" data-key="diligencias"><summary>☑ Checklist de diligências mínimas ${pendentes ? `<span class="pill dirty">${pendentes} pendente${pendentes > 1 ? 's' : ''}</span>` : '<span class="pill">completo</span>'}</summary><div class="body">
    <p class="muted">Opcional. Marque cada item; o motivo de "Não foi possível" pode ir para o laudo.</p>
    ${dils.map(({ d, rec }) => { shown[rec.id] = rec; return `<div class="dil"><div><b>${esc(d.texto)}</b></div><div class="muted">${esc(d.base)}</div>
      ${fieldHtml(rec, { k: 'situacao', label: '', type: 'enum', list: 'Diligencia|situacao' })}
      ${rec.situacao === 'Não foi possível' ? fieldHtml(rec, { k: 'motivo', label: 'Motivo', type: 'text' }) : ''}</div>`; }).join('')}
  </div></details>`;
  const modulos = mods.map((m) => `<details class="group" data-key="mod_${m.table}"><summary>${esc(m.titulo)}${auto.includes(m.table) ? '' : ' <span class="pill">adicional</span>'}</summary><div class="body">${formHtml(sib[m.table][0] || novo(m.table), TABLES[m.table].fields)}
    ${!auto.includes(m.table) && sib[m.table][0] ? `<button class="btn block danger" data-act="removerModulo" data-id="${sib[m.table][0].id}">Remover este formulário</button>` : ''}</div></details>`).join('')
    + (extras.length ? `<details class="group" data-key="addmod"><summary>+ Adicionar formulário de outra natureza</summary><div class="body">
      ${extras.map((m) => `<button class="btn block" data-act="addModulo" data-table="${m.table}" data-local="${id}">+ ${esc(m.titulo)}</button>`).join('')}</div></details>` : '');
  const temTransito = mods.some((m) => m.table === 'CompTransito');
  const listas = LOCAL_LISTS.filter((t) => t !== 'Calculo' || temTransito || sib.Calculo.length).map((t) => `<section class="lista">
    <div class="lista-head"><h2>${esc(TABLES[t].plural || TABLES[t].label)} <span class="pill">${sib[t].length}</span></h2>
      <div class="acoes">${t === 'Medida' ? `<a class="btn sm" href="#/medidas/${id}">Calculadas</a>` : ''}
      <button class="btn sm primary" data-act="novoItem" data-table="${t}" data-local="${id}" aria-label="Adicionar ${esc(TABLES[t].label)}">+ Adicionar</button></div></div>
    ${sib[t].map((r) => `<a class="item" href="#/rec/${t}/${r.id}"><div class="t">${esc(r.rotulo || r.metodo || r.fonte || TABLES[t].label)}</div>
      <div class="s">${esc(resumoItem(t, r, ctx))}</div></a>`).join('') || '<p class="muted vazio">Nenhum registro.</p>'}</section>`).join('');
  const outros = (await db.children('Local', 'ocorrencia_id', oc.id)).length - 1;
  const rot = roteiroDoTipo(local.tipo_local);
  const refs = [rot && [rot.id, 'Roteiro de busca: ' + rot.titulo], ...checklistsDoTipo(local.tipo_local).map((n) => [checklistKey(n), n + ' · check-list']),
    ...popsDoTipo(local.tipo_local).map((p) => [p.id, p.titulo])].filter(Boolean);
  $app.innerHTML = `<a class="back" href="#/">← Locais</a>
    <h1>BU ${esc(oc.bu || '(novo)')} · ${esc(local.rotulo || 'Local')}</h1>
    <p class="muted">${esc([local.rep ? 'REP ' + local.rep : '', oc.natureza, local.status].filter(Boolean).join(' · '))}</p>
    ${refs.length ? `<div class="refs">${refs.map(([id, t]) => `<a class="btn sm" href="#/consultar/${esc(id)}">${esc(t)}</a>`).join('')}</div>` : ''}
    <h2 class="secao">1. Ocorrência e local</h2>
    <details class="group" ${oc.bu ? '' : 'open'}><summary>Dados da ocorrência (BU, natureza, histórico)</summary><div class="body">
      ${formHtml(oc, TABLES.Ocorrencia.fields)}<div id="buAviso"></div>
      <a class="btn block" href="#/oc/${oc.id}">Abrir ocorrência${outros > 0 ? ` (mais ${outros} local${outros > 1 ? 'is' : ''})` : ''}</a></div></details>
    ${groupedForm(local, 'Local', false)}
    <details class="group"><summary>Isolamento e preservação</summary><div class="body">${formHtml(pres, TABLES.Preservacao.fields)}</div></details>
    <h2 class="secao">2. Formulários da natureza do exame</h2>
    ${mods.length ? '' : '<p class="muted">Escolha a natureza (na Ocorrência) para abrir o formulário correspondente, ou adicione um abaixo.</p>'}
    ${modulos}
    ${dilHtml}
    <h2 class="secao">3. Registros do exame</h2>
    ${listas}
    <h2 class="secao">Encerramento</h2>
    <p class="muted">Pasta no Drive: qualquer pasta em OCORRÊNCIAS cujo nome comece com o nº do BU. Se não existir, o app cria <b>${esc(pastaSugerida(oc, local))}</b>.</p>
    <button class="btn block" data-act="criarVersao" data-local="${id}">Criar versão deste local (PDF no histórico)</button>
    <button class="btn block danger" data-act="excluir" data-id="${id}" data-volta="#/">Excluir este local</button>`;
  if (!oc.bu) document.querySelector('[data-k="bu"]').focus();
  checkBu(oc);
}

async function viewRec(table, id) {
  const rec = await db.get(id);
  if (!rec || rec.deleted === '1') return go('#/');
  if (table === 'Calculo') return viewCalculo(rec);
  const ctx = await loadLocalCtx(rec.local_id);
  const back = `#/local/${rec.local_id}`;
  let fields = TABLES[table].fields;
  rec.__refopts = {};
  for (const f of fields) if (f.type === 'ref') rec.__refopts[f.k] = refOptions(f.ref, ctx.sib).filter(([v]) => v !== rec.id);
  if (table === 'Medida') {
    const m = { 'Trilateração': 'tri', Cartesiano: 'xy', Avulsa: 'avulsa' }[rec.metodo] || 'tri';
    fields = fields.filter((f) => !f.show || f.show === m);
    if (m === 'avulsa') fields = fields.filter((f) => f.k !== 'alvo_id');
  }
  const titulo = rec.rotulo || TABLES[table].label;
  $app.innerHTML = `<a class="back" href="${back}">← ${esc(ctx.local.rotulo)} · BU ${esc(ctx.oc.bu)}</a>
    <h1>${esc(titulo)}</h1>
    ${table === 'Medida' ? '<p class="muted">Lado: olhando de Ref1 para Ref2, o ponto medido está à esquerda ou à direita.</p>' : ''}
    <div class="card">${formHtml(rec, fields)}</div>
    ${table === 'Vestigio' ? '<div id="fichaLink"></div>' : ''}
    <a class="btn block primary" href="${back}">Concluir</a>
    <button class="btn block danger" data-act="excluir" data-id="${id}" data-volta="${back}">Excluir</button>`;
  if (table === 'Vestigio') atualizaLinkFicha(rec.tipo);
}

// ---------- Fase 3: cálculo de velocidade ----------
function calcParams(rec) { try { return JSON.parse(rec.params || '{}'); } catch { return {}; } }
function calcDefaults(m, p) {
  for (const e of m.entradas) {
    if (e.padrao === undefined) continue;
    if (e.tipo === 'faixa') { const [a, b] = Array.isArray(e.padrao) ? e.padrao : [e.padrao, e.padrao]; if (p[e.k + '_min'] === undefined) p[e.k + '_min'] = a; if (p[e.k + '_max'] === undefined) p[e.k + '_max'] = b; }
    else if (p[e.k] === undefined) p[e.k] = e.padrao;
  }
  return p;
}
async function viewCalculo(rec) {
  const ctx = await loadLocalCtx(rec.local_id);
  const back = `#/local/${rec.local_id}`;
  rec.__refopts = { veiculo_id: refOptions('Veiculo', ctx.sib) };
  const m = metodoCalc(rec.metodo);
  const p = m ? calcDefaults(m, calcParams(rec)) : {};
  const avulsas = ctx.sib.Medida.filter((x) => x.metodo === 'Avulsa' && x.valor_m);
  const outrosCalc = (ctx.sib.Calculo || []).filter((o) => o.id !== rec.id && o.metodo && o.metodo !== 'kmedio').map((o) => {
    const mo = metodoCalc(o.metodo); if (!mo) return null;
    const r = mo.calcular(calcDefaults(mo, calcParams(o))); if (!r) return null;
    const ut = ctx.nomes?.[o.veiculo_id] || '';
    return { ...r, nome: `${o.rotulo || 'Cálculo'}${ut ? ' · ' + ut : ''} · ${mo.titulo.split(' (')[0]}: ${fmtFaixa(r, mo)}${mo.momento ? ' (' + mo.momento + ')' : ''}` };
  }).filter(Boolean);
  const usarMedida = (k) => avulsas.length ? `<select class="usar-medida" data-alvo="${k}"><option value="">usar uma medida avulsa…</option>${avulsas.map((a) => `<option value="${esc(a.valor_m)}">${esc((a.descricao || a.rotulo || 'Medida') + ': ' + a.valor_m + ' m')}</option>`).join('')}</select>` : '';
  const ehK = (e) => /coeficiente|^k /i.test(e.label) || /^k\d?$/.test(e.k);
  const tabK = (k) => `<select class="tab-atrito" data-alvo="${k}"><option value="">preencher pela tabela de atrito…</option>
    ${ATRITO.map((a, i) => ['seco até 50 km/h', 'seco acima de 50 km/h', 'molhado até 50 km/h', 'molhado acima de 50 km/h'].map((c, j) => `<option value="${a[j + 1].join('|')}">${esc(a[0] + ' · ' + c + ' (' + a[j + 1].join('–') + ')')}</option>`).join('')).join('')}
    ${OUTROS_K.map((o) => `<option value="${o[1]}|${o[2]}">${esc(o[0] + ' (' + o[1] + '–' + o[2] + ')')}</option>`).join('')}</select>`;
  const inp = (k, ph = '') => `<input type="text" inputmode="decimal" data-p="${k}" value="${esc(p[k] ?? '')}" placeholder="${ph}">`;
  const campos = !m ? '' : m.entradas.map((e) => {
    let c;
    if (e.tipo === 'faixa') c = `<div class="faixa">${inp(e.k + '_min', 'mínimo')}<span>a</span>${inp(e.k + '_max', 'máximo')}</div>${ehK(e) ? tabK(e.k) : ''}`;
    else if (e.tipo === 'lista') c = `<select data-p="${e.k}"><option value="">—</option>${e.opcoes.map((o) => `<option ${p[e.k] === o[0] ? 'selected' : ''}>${esc(o[0])}</option>`).join('')}</select>`;
    else c = inp(e.k) + (e.medida ? usarMedida(e.k) : '');
    if (e.tipo === 'faixa' && /km\/h/.test(e.label) && outrosCalc.length) c += `<select class="tab-atrito usar-calc" data-alvo="${e.k}"><option value="">usar resultado de outro cálculo deste local…</option>${outrosCalc.map((o) => `<option value="${o.min.toFixed(1)}|${o.max.toFixed(1)}">${esc(o.nome)}</option>`).join('')}</select>`;
    if (e.presets) c += `<select class="tab-atrito" data-alvo="${e.k}"><option value="">escolher pela situação…</option>${e.presets.map((o) => `<option value="${o[1]}|${o[2]}">${esc(o[0])}</option>`).join('')}</select>`;
    return `<div class="field"><label>${esc(e.label)}${e.opcional ? ' <span class="muted">(opcional)</span>' : ''}</label>${c}</div>`;
  }).join('');
  $app.innerHTML = `<a class="back" href="${back}">← ${esc(ctx.local.rotulo)} · BU ${esc(ctx.oc.bu)}</a>
    <h1>${esc(rec.rotulo || 'Cálculo')}</h1>
    <div class="card">${formHtml(rec, TABLES.Calculo.fields.filter((f) => ['rotulo', 'veiculo_id'].includes(f.k)))}
      <div class="field"><label>Método</label><select id="calcMetodo"><option value="">Escolha o método…</option>
      ${METODOS.map((x) => `<option value="${x.id}" ${x.id === rec.metodo ? 'selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select></div></div>
    ${m ? `${CROQUIS[m.id] ? `<details class="group" data-key="calc_croqui" open><summary>Croqui: o que medir e onde a velocidade é calculada</summary><div class="body">${CROQUIS[m.id]}</div></details>` : ''}
      ${m.ressalva ? `<div class="card warn">${esc(m.ressalva)}</div>` : ''}
      ${m.requisitos ? `<details class="group" data-key="calc_ideal"><summary>Locais ideais para este método</summary><div class="body"><ul class="pop">${m.ideais.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></details>
      <details class="group" data-key="calc_lim"><summary>Limitações do método</summary><div class="body"><ul class="pop">${m.limitacoes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></details>
      <details class="group" data-key="calc_req" open><summary>Requisitos do local para usar este método</summary><div class="body">
        ${m.requisitos.map((x, i) => `<label class="chk"><input type="checkbox" data-req="${i}" ${(p._req || [])[i] ? 'checked' : ''}> ${esc(x)}</label>`).join('')}
        <p class="muted" id="reqStatus"></p></div></details>` : ''}
      <details class="group" data-key="calc_medir"><summary>Como medir no local</summary><div class="body"><ul class="pop">${m.medir.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${m.entradas.some(ehK) ? `<p class="muted">Tabela de atrito: ${esc(ATRITO_FONTE)}. Use a faixa mínima e máxima; o resultado sai em faixa.</p>` : ''}</div></details>
      <h2>Calculadora</h2>
      <div class="card"><div class="formula">${esc(m.formula)}</div><p class="muted">Fonte: ${esc(m.fonte)}</p>${campos}</div>
      <div class="card resultado"><div class="muted">Resultado</div><div id="calcRes" class="big">—</div>${m.significado ? `<p class="significado"><b>O que é este número:</b> ${esc(m.significado)}</p>` : ''}<ul id="calcDet" class="pop"></ul></div>
      <details class="group" data-key="calc_texto" open><summary>Texto de metodologia para o laudo</summary><div class="body"><p id="calcTexto" class="texto"></p>
        <button class="btn sm" id="copiaTexto">Copiar texto</button></div></details>` : ''}
    <div class="card">${formHtml(rec, TABLES.Calculo.fields.filter((f) => f.k === 'observacoes'))}</div>
    <a class="btn block primary" href="${back}">Concluir</a>
    <button class="btn block danger" data-act="excluir" data-id="${rec.id}" data-volta="${back}">Excluir</button>`;
  const recalcula = () => {
    if (!m) return;
    const r = m.calcular(p);
    document.getElementById('calcRes').textContent = fmtFaixa(r, m);
    document.getElementById('calcDet').innerHTML = r && m.detalhe ? m.detalhe(p).map((x) => `<li>${esc(x)}</li>`).join('') : '';
    document.getElementById('calcTexto').textContent = r ? m.texto(p, r) : 'Preencha os dados para gerar o texto.';
    rec.params = JSON.stringify(p); rec.resultado = r ? `${fmtFaixa(r, m)}${m.momento ? ` (${m.momento})` : ''}` : '';
    queueSave(rec);
  };
  document.getElementById('calcMetodo').addEventListener('change', async (e) => { rec.metodo = e.target.value; rec.params = '{}'; rec.resultado = ''; queueSave(rec); await flushSaves(); viewCalculo(rec); });
  $app.querySelectorAll('[data-p]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { p[el.dataset.p] = el.value.replace(',', '.'); recalcula(); }));
  const setP = (k, v) => { p[k] = v; const el = $app.querySelector(`[data-p="${k}"]`); if (el) el.value = v; };
  $app.querySelectorAll('.usar-medida').forEach((el) => el.addEventListener('change', () => { if (el.value) { setP(el.dataset.alvo, el.value); recalcula(); } el.value = ''; }));
  $app.querySelectorAll('.tab-atrito').forEach((el) => el.addEventListener('change', () => { if (el.value) { const [a, b] = el.value.split('|'); setP(el.dataset.alvo + '_min', a); setP(el.dataset.alvo + '_max', b); recalcula(); } el.value = ''; }));
  const reqStatus = () => { const el = document.getElementById('reqStatus'); if (!el || !m.requisitos) return; const ok = m.requisitos.filter((_, i) => (p._req || [])[i]).length;
    el.textContent = ok === m.requisitos.length ? 'Todos os requisitos conferidos no local.' : `${ok} de ${m.requisitos.length} requisitos conferidos. Se algum não for atendido, este método não deve ser usado ou a limitação deve constar no laudo.`; };
  $app.querySelectorAll('[data-req]').forEach((el) => el.addEventListener('change', () => { p._req = p._req || []; p._req[+el.dataset.req] = el.checked ? 1 : 0; reqStatus(); recalcula(); }));
  reqStatus();
  document.getElementById('copiaTexto')?.addEventListener('click', () => { navigator.clipboard?.writeText(document.getElementById('calcTexto').textContent); toast('Texto copiado.'); });
  if (m) recalcula();
}

function atualizaLinkFicha(tipo) {
  const el = document.getElementById('fichaLink');
  if (!el) return;
  const f = fichaDoTipo(tipo);
  el.innerHTML = f ? `<a class="btn block" href="#/consultar/${esc(f.id)}">Ver ficha: ${esc(f.titulo)}</a>` : '';
}

async function viewMedidas(localId) {
  const ctx = await loadLocalCtx(localId);
  if (!ctx) return go('#/');
  const { pos, warnings } = solve(ctx.sib.PontoRef, ctx.sib.Medida, ctx.nomes);
  const ids = Object.keys(pos);
  const avulsas = ctx.sib.Medida.filter((m) => m.metodo === 'Avulsa');
  const dists = distances(pos, ctx.nomes);
  // esboço em escala
  let svg = '';
  if (ids.length) {
    const xs = ids.map((i) => pos[i].x), ys = ids.map((i) => pos[i].y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const span = Math.max(maxX - minX, maxY - minY, 1);
    const W = 600, pad = 50, s = (W - 2 * pad) / span;
    const H = Math.max(200, (maxY - minY) * s + 2 * pad);
    const X = (x) => pad + (x - minX) * s, Y = (y) => H - pad - (y - minY) * s;
    const isPR = (id) => ctx.sib.PontoRef.some((p) => p.id === id);
    svg = `<svg class="sketch" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(pos[ids.find((i) => pos[i].fonte === 'eixo')].x)}" y2="${Y(0)}" stroke="currentColor" stroke-dasharray="6 6" opacity=".5"/>
      ${ids.map((i) => `<g><${isPR(i) ? 'rect' : 'circle'} ${isPR(i) ? `x="${X(pos[i].x) - 6}" y="${Y(pos[i].y) - 6}" width="12" height="12"` : `cx="${X(pos[i].x)}" cy="${Y(pos[i].y)}" r="6"`} fill="${isPR(i) ? '#f5b942' : '#4fb3ff'}"/>
        <text x="${X(pos[i].x) + 9}" y="${Y(pos[i].y) - 9}" font-size="16" fill="currentColor">${esc(ctx.nomes[i] || '')}</text></g>`).join('')}
    </svg><p class="muted">Esboço em escala, para orientar o croqui. Quadrado = ponto de referência.</p>`;
  }
  $app.innerHTML = `<a class="back" href="#/local/${localId}">← ${esc(ctx.local.rotulo)} · BU ${esc(ctx.oc.bu)}</a>
    <h1>Posições e distâncias</h1>
    <p class="muted">Origem em PR-A. Eixo X de PR-A para PR-B. Y positivo à esquerda de PR-A → PR-B. Valores em metros.</p>
    ${warnings.map((w) => `<div class="card warn">${esc(w)}</div>`).join('')}
    ${svg}
    <h2>Coordenadas</h2>
    <table class="grid"><tr><th>Ponto</th><th class="n">X</th><th class="n">Y</th><th class="n">Controle</th><th class="n">Nível</th></tr>
    ${ids.map((i) => `<tr><td>${esc(ctx.nomes[i] || '')}</td><td class="n">${fmt(pos[i].x)}</td><td class="n">${fmt(pos[i].y)}</td>
      <td class="n">${pos[i].rms !== undefined ? `±${fmt(pos[i].rms * 100, 0)} cm (${pos[i].nrefs} ref.)` : ''}</td>
      <td class="n">${pos[i].nivel || '—'}</td></tr>`).join('')}</table>
    <p class="muted">Nível 1 = medido a partir de pontos de referência fixos. Nível 2 ou mais = medido a partir de outro ponto já medido (encadeado); cada nível soma o erro dos pontos usados. Para distâncias que entram em cálculo de velocidade, meça direto com a trena (método Avulsa).</p>
    <h2>Distâncias entre pontos</h2>
    <table class="grid"><tr><th>De</th><th>Até</th><th class="n">Distância</th></tr>
    ${dists.map((d) => `<tr><td>${esc(d.a)}</td><td>${esc(d.b)}</td><td class="n">${fmt(d.d)}</td></tr>`).join('')}</table>
    ${avulsas.length ? `<h2>Medidas avulsas</h2><table class="grid">${avulsas.map((m) =>
      `<tr><td>${esc(m.descricao || '')}</td><td class="n">${fmt(num(m.valor_m))}</td></tr>`).join('')}</table>` : ''}`;
}

async function viewConfig() {
  const url = await db.getMeta('script_url', '');
  const token = await db.getMeta('script_token', '');
  const last = await db.getMeta('last_sync', '');
  const pend = (await db.dirty()).length;
  $app.innerHTML = `<a class="back" href="#/">← Ocorrências</a><h1>Configurações</h1>
    <div class="card">
      <div class="field"><label for="cfgUrl">Endereço do script da planilha (URL do app da Web)</label>
        <input id="cfgUrl" type="url" value="${esc(url)}" placeholder="https://script.google.com/macros/s/.../exec"></div>
      <div class="field"><label for="cfgToken">Código de acesso</label><input id="cfgToken" type="password" value="${esc(token)}"></div>
      <button class="btn primary block" data-act="salvarConfig">Salvar e testar conexão</button>
      <p class="muted">Última sincronização: ${last ? brDate(last.replace(/\.\d+Z$/, '')) + ' (UTC)' : 'nunca'} · Pendentes: ${pend}</p>
    </div>
    <div class="card">
      <button class="btn block" data-act="exportar">Exportar backup (arquivo)</button>
      <button class="btn block" data-act="importar">Importar backup</button>
      <button class="btn block" data-act="tema">Alternar tema claro / escuro</button>
    </div>
    <p class="muted">Versão do app: ${esc(window.APP_VERSION || '')}</p>`;
}

// ---------- versão em PDF ----------
async function montarVersao(localId) {
  const v = (r, f) => {
    const x = r[f.k];
    if (Array.isArray(x)) return x.join('; ');
    if (f.type === 'datetime') return brDate(x);
    return x || '';
  };
  const linhas = (r, table, ctx) => TABLES[table].fields.filter((f) => !(table === 'Calculo' && f.k === 'params')).map((f) => {
    let val = v(r, f);
    if (table === 'Calculo' && f.k === 'metodo') val = metodoCalc(val)?.titulo || val;
    if (f.type === 'ref' && ctx) val = ctx.nomes[val] || '';
    return [f.label, val];
  });
  const ctx = await loadLocalCtx(localId);
  const { oc, local: l } = ctx;
  const secoes = [{ titulo: 'Ocorrência', linhas: linhas(oc, 'Ocorrencia') }];
  secoes.push({ titulo: `Local ${l.rotulo || ''}`, linhas: linhas(l, 'Local') });
  if (ctx.sib.Preservacao[0]) secoes.push({ titulo: 'Isolamento e preservação', nivel: 2, linhas: linhas(ctx.sib.Preservacao[0], 'Preservacao') });
  for (const m of MODULOS) if (ctx.sib[m.table][0]) secoes.push({ titulo: m.titulo, nivel: 2, linhas: linhas(ctx.sib[m.table][0], m.table) });
  for (const t of LOCAL_LISTS) {
    for (const r of ctx.sib[t]) {
      secoes.push({ titulo: `${TABLES[t].label} ${r.rotulo || resumoItem(t, r, ctx)}`, nivel: 2, linhas: linhas(r, t, ctx) });
    }
  }
  const dl = diligenciasDo(MODULOS.filter((m) => modulosDo(oc, l).includes(m) || ctx.sib[m.table].length).map((m) => m.table));
  const marcadas = dl.map((d) => [d, ctx.sib.Diligencia.find((r) => r.item === d.id)]).filter(([, r]) => r && r.situacao);
  if (marcadas.length) {
    secoes.push({ titulo: 'Diligências mínimas', nivel: 2,
      linhas: marcadas.map(([d, r]) => [`${d.texto} (${d.base})`, r.situacao + (r.motivo ? ` — ${r.motivo}` : '')]) });
  }
  const { pos } = solve(ctx.sib.PontoRef, ctx.sib.Medida, ctx.nomes);
  const ids = Object.keys(pos);
  if (ids.length) {
    secoes.push({ titulo: 'Coordenadas calculadas (m)', nivel: 2,
      linhas: ids.map((i) => [ctx.nomes[i] || i, `X ${fmt(pos[i].x)} · Y ${fmt(pos[i].y)}${pos[i].rms !== undefined ? ` · controle ±${fmt(pos[i].rms * 100, 0)} cm` : ''}${pos[i].nivel > 1 ? ` · nível ${pos[i].nivel}` : ''}`]) });
  }
  const arq = ['BU', oc.bu, l.rep ? 'REP_' + l.rep : '', l.rotulo].filter(Boolean).join('_').replace(/[\/:*?"<>|]/g, '-');
  return { bu: oc.bu, pasta: pastaSugerida(oc, l), arquivo: arq,
    titulo: `BU ${oc.bu}${l.rep ? ' · REP ' + l.rep : ''} · ${l.rotulo || ''} — ${oc.natureza || ''}`, secoes };
}

// ---------- sincronização ----------
function setSyncText(t) { document.getElementById('syncTxt').textContent = t; }
async function refreshSyncBadge() {
  const pend = (await db.dirty()).length;
  const url = await db.getMeta('script_url', '');
  const dot = document.getElementById('syncDot');
  dot.className = 'dot ' + (!url ? 'err' : pend ? 'warn' : 'ok');
  setSyncText(!url ? 'Configurar' : pend ? `${pend} pendente${pend > 1 ? 's' : ''}` : navigator.onLine ? 'Sincronizado' : 'Offline');
}
let autoTimer = null;
function scheduleAutoSync() {
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => { if (navigator.onLine) doSync(true); }, 20000);
}
async function doSync(silent = false) {
  const url = await db.getMeta('script_url', '');
  if (!url) { if (!silent) go('#/config'); return; }
  if (!navigator.onLine) { if (!silent) toast('Sem internet. Os dados estão salvos no celular.'); return; }
  try {
    await flushSaves();
    await syncer.sync(setSyncText);
    LISTAS = { ...LISTAS_PADRAO, ...(await db.getMeta('listas', {})) };
    if (!silent) toast('Sincronizado com a planilha.');
    // Só redesenha a lista inicial; telas de formulário não são interrompidas.
    if (!silent || !location.hash.replace(/^#\/?/, '')) render();
  } catch (err) {
    document.getElementById('syncDot').className = 'dot err';
    if (!silent) toast('Erro ao sincronizar: ' + err.message, 6000);
  }
  refreshSyncBadge();
}
document.getElementById('syncBtn').addEventListener('click', () => doSync(false));
window.addEventListener('online', () => doSync(true));
window.addEventListener('offline', refreshSyncBadge);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSaves(); });

// ---------- roteador ----------
let lastHash = null;
async function render() {
  // Mantém abertos os grupos que o perito abriu, quando a mesma tela é redesenhada.
  const mesma = lastHash === location.hash;
  const chave = (d) => d.dataset.key || d.querySelector(':scope > summary')?.textContent.trim();
  const abertos = mesma ? [...document.querySelectorAll('details[open]')].map(chave) : null;
  const fechados = mesma ? [...document.querySelectorAll('details:not([open])')].map(chave) : null;
  const y = window.scrollY;
  lastHash = location.hash;
  shown = {};
  const h = location.hash.replace(/^#\/?/, '').split('/');
  try {
    if (!h[0]) await viewHome();
    else if (h[0] === 'consultar') await viewConsultar(h[1]);
    else if (h[0] === 'oc') await viewOcorrencia(h[1]);
    else if (h[0] === 'ocorrencias') await viewOcorrencias();
    else if (h[0] === 'local') await viewLocal(h[1]);
    else if (h[0] === 'rec') await viewRec(h[1], h[2]);
    else if (h[0] === 'medidas') await viewMedidas(h[1]);
    else if (h[0] === 'config') await viewConfig();
    else await viewHome();
  } catch (err) {
    console.error(err);
    $app.innerHTML = `<div class="card err">Erro: ${esc(err.message)}</div><a href="#/">Voltar</a>`;
  }
  if (mesma) {
    for (const d of document.querySelectorAll('details')) {
      const t = chave(d);
      if (abertos.includes(t)) d.open = true; else if (fechados.includes(t)) d.open = false;
    }
    window.scrollTo(0, y);
  }
  refreshSyncBadge();
}
window.addEventListener('hashchange', async () => { await flushSaves(); render(); if (!location.hash.match(/^#\/consultar\/./)) window.scrollTo(0, 0); });

// ---------- início ----------
(async () => {
  if ((await db.getMeta('tema', 'dark')) === 'light') document.documentElement.classList.add('light');
  LISTAS = { ...LISTAS_PADRAO, ...(await db.getMeta('listas', {})) };
  db.persist();
  await render();
  doSync(true);
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.register('sw.js');
    const avisar = () => {
      const b = document.getElementById('banner');
      b.hidden = false; b.textContent = 'Nova versão disponível. Toque para atualizar.';
      b.onclick = () => { reg.waiting && reg.waiting.postMessage('skipWaiting'); };
    };
    if (reg.waiting) avisar();
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) avisar(); });
    });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  }
})();
