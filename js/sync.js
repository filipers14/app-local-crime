// Sincronização com a planilha bd_local_de_crime, via Apps Script publicado como app da Web.
// Ordem: envia as alterações pendentes, depois baixa a planilha inteira.
// Registro alterado no celular e ainda não enviado nunca é sobrescrito pela planilha.

import * as db from './db.js';
import { TABLES, columnsOf } from './schema.js';

const LIST_SEP = ';';

export async function getConfig() {
  return {
    url: await db.getMeta('script_url', ''),
    token: await db.getMeta('script_token', ''),
  };
}

async function call(action, payload = {}) {
  const { url, token } = await getConfig();
  if (!url || !token) throw new Error('Configure o endereço do script e o código de acesso em Configurações.');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita pré-verificação CORS
    body: JSON.stringify({ token, action, ...payload }),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`Falha de comunicação (HTTP ${res.status}).`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Erro no script da planilha.');
  return data;
}

export function toSheet(rec) {
  const out = {};
  for (const k of columnsOf(rec._table)) {
    const v = rec[k];
    out[k] = Array.isArray(v) ? v.join(LIST_SEP + ' ') : v == null ? '' : String(v);
  }
  return out;
}

export function fromSheet(table, row) {
  const rec = { _table: table };
  const types = Object.fromEntries(TABLES[table].fields.map((f) => [f.k, f.type]));
  for (const [k, v] of Object.entries(row)) {
    if (k === '') continue;
    if (types[k] === 'enumlist') {
      rec[k] = String(v || '').split(LIST_SEP).map((s) => s.trim()).filter(Boolean);
    } else {
      rec[k] = v == null ? '' : String(v);
    }
  }
  if (!rec.deleted) rec.deleted = '0';
  return rec;
}

export async function test() {
  const d = await call('ping');
  return d;
}

let running = null;
export const CONSULTA_TABELAS = ['ConsultaRoteiro', 'ConsultaFicha'];

export function sync(onStatus = () => {}) {
  if (running) return running;
  running = (async () => {
    try {
      // 1. Envia pendentes
      const pend = await db.dirty();
      if (pend.length) {
        onStatus(`Enviando ${pend.length} alteração(ões)…`);
        const sent = pend.map((r) => ({ id: r.id, updated_at: r.updated_at }));
        await call('push', { changes: pend.map((r) => ({ table: r._table, record: toSheet(r) })) });
        for (const s of sent) {
          const cur = await db.get(s.id);
          // só limpa se não foi editado de novo durante o envio
          if (cur && cur.updated_at === s.updated_at) await db.putClean(cur);
        }
      }
      // 2. Baixa a planilha
      onStatus('Recebendo dados da planilha…');
      const data = await call('pull', { tables: [...Object.keys(TABLES), ...CONSULTA_TABELAS] });
      // Material de consulta (roteiros, fichas): guardado à parte, para uso offline.
      if (data.tables && CONSULTA_TABELAS.some((t) => data.tables[t])) {
        const c = {};
        for (const t of CONSULTA_TABELAS) c[t] = (data.tables[t] || []).filter((r) => r.titulo);
        await db.setMeta('consulta', c);
      }
      const seen = new Set();
      for (const table of Object.keys(TABLES)) {
        for (const row of data.tables[table] || []) {
          if (!row.id) continue;
          seen.add(String(row.id));
          const local = await db.get(String(row.id));
          if (local && local._dirty) continue;
          await db.putClean(fromSheet(table, row));
        }
      }
      // Registro já sincronizado que sumiu da planilha: foi apagado lá; remove do celular.
      for (const r of await db.everything()) {
        // Só vale para abas que a planilha devolveu (um script antigo pode não conhecer tabelas novas).
        if (r._synced && !r._dirty && !seen.has(r.id) && data.tables[r._table]) await db.remove(r.id);
      }
      if (data.listas) await db.setMeta('listas', parseListas(data.listas));
      await db.setMeta('last_sync', new Date().toISOString());
      onStatus('Sincronizado.');
      return true;
    } finally {
      running = null;
    }
  })();
  return running;
}

function parseListas(rows) {
  const out = {};
  for (const r of rows) {
    const [tabela, campo, , opcoes] = r;
    if (!tabela || !campo) continue;
    out[`${tabela}|${campo}`] = String(opcoes || '').split(LIST_SEP).map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

export async function snapshot(payload) {
  return call('snapshot', payload);
}
