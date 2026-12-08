/**
 * Sincronização do app Local de Crime com a planilha bd_local_de_crime.
 *
 * Instalação (uma vez):
 *  1. Abra a planilha bd_local_de_crime > Extensões > Apps Script.
 *  2. Apague o conteúdo do arquivo Code.gs, cole este arquivo inteiro e salve.
 *  3. No menu de funções, escolha "setup" e clique em Executar. Autorize o acesso.
 *     O código de acesso (TOKEN) aparece no "Registro de execução". Copie-o.
 *  4. Implantar > Nova implantação > tipo "App da Web".
 *     Executar como: Eu. Quem pode acessar: Qualquer pessoa.
 *  5. Copie a URL do app da Web. No app do celular, em Configurações, cole a URL e o código de acesso.
 *
 * Segurança: sem o código de acesso, o script recusa qualquer leitura ou gravação.
 */

var OCORRENCIAS_FOLDER_ID = '1sZNTiKg6esUyW1NmtPHAD8KN3iKmt27O';
var HIST_FOLDER_NAME = 'HISTORICO DE ATUALIZACOES';
var TABLES = ['Ocorrencia', 'Local', 'Preservacao', 'CompTransito', 'Veiculo', 'Envolvido',
              'Vestigio', 'PontoRef', 'Medida', 'Relato',
              'CompVida', 'CompPatrimonio', 'CompIncendio', 'CompTrabalho', 'Diligencia'];
// Tabelas futuras: o app pode pedir qualquer nome simples; a aba é criada na primeira gravação.
function tabelaValida_(t) { return TABLES.indexOf(t) >= 0 || /^[A-Z][A-Za-z0-9]{2,30}$/.test(String(t)); }
var LISTAS_SHEET = 'cfg_listas';
var SPREADSHEET_ID = '1alvV9IYzXiLw9qSJSdBvaoTAX4WO3PunDswTRhXQXl0';
function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }

function setup() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    props.setProperty('TOKEN', token);
  }
  TABLES.forEach(getSheet_);
  Logger.log('CÓDIGO DE ACESSO (TOKEN): ' + token);
}

function doGet() {
  return json_({ ok: true, app: 'local-crime-sync' });
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || req.token !== token) throw new Error('Código de acesso inválido.');
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (req.action === 'ping') out = { app: 'local-crime-sync' };
      else if (req.action === 'pull') out = pull_(req);
      else if (req.action === 'push') out = push_(req.changes || []);
      else if (req.action === 'snapshot') out = snapshot_(req);
      else throw new Error('Ação desconhecida: ' + req.action);
    } finally {
      lock.releaseLock();
    }
    out.ok = true;
  } catch (err) {
    out = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return json_(out);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_(name) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, 4).setValues([['id', 'created_at', 'updated_at', 'deleted']]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold');
  }
  return sh;
}

function cellOut_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
  return v === null || v === undefined ? '' : String(v);
}

function readTable_(name) {
  var sh = getSheet_(name);
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var head = values[0].map(String);
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    if (values[i][0] === '' || values[i][0] === null) continue;
    var o = {};
    for (var j = 0; j < head.length; j++) if (head[j]) o[head[j]] = cellOut_(values[i][j]);
    rows.push(o);
  }
  return rows;
}

function pull_(req) {
  var tables = {};
  var pedidas = (req && req.tables && req.tables.length) ? req.tables.filter(tabelaValida_) : TABLES;
  pedidas.forEach(function (t) { tables[t] = ss_().getSheetByName(t) ? readTable_(t) : []; });
  var listas = [];
  var ls = ss_().getSheetByName(LISTAS_SHEET);
  if (ls) listas = ls.getDataRange().getValues().slice(1).map(function (r) { return r.map(String); });
  return { tables: tables, listas: listas };
}

function push_(changes) {
  var byTable = {};
  changes.forEach(function (c) {
    if (!tabelaValida_(c.table)) throw new Error('Tabela inválida: ' + c.table);
    (byTable[c.table] = byTable[c.table] || []).push(c.record);
  });
  var count = 0;
  Object.keys(byTable).forEach(function (t) {
    var sh = getSheet_(t);
    var data = sh.getDataRange().getValues();
    var head = data[0].map(String);
    // novas colunas, se o app trouxer campos que a aba ainda não tem
    var missing = [];
    byTable[t].forEach(function (r) {
      Object.keys(r).forEach(function (k) {
        if (head.indexOf(k) < 0 && missing.indexOf(k) < 0) missing.push(k);
      });
    });
    if (missing.length) {
      sh.getRange(1, head.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
      head = head.concat(missing);
    }
    var idCol = head.indexOf('id');
    var index = {};
    for (var i = 1; i < data.length; i++) if (data[i][idCol] !== '') index[String(data[i][idCol])] = i + 1;
    var nextRow = Math.max(sh.getLastRow(), 1) + 1;
    byTable[t].forEach(function (r) {
      var rowNum = index[r.id];
      var current = rowNum ? sh.getRange(rowNum, 1, 1, head.length).getValues()[0] : null;
      var vals = head.map(function (k, j) {
        if (Object.prototype.hasOwnProperty.call(r, k)) return r[k] === null ? '' : String(r[k]);
        return current ? current[j] : '';
      });
      if (!rowNum) { rowNum = nextRow++; index[r.id] = rowNum; }
      var range = sh.getRange(rowNum, 1, 1, head.length);
      range.setNumberFormat('@');
      range.setValues([vals]);
      count++;
    });
  });
  return { count: count };
}

/**
 * Gera um PDF com o estado atual da ocorrência e guarda em
 * OCORRÊNCIAS/<pasta do BU>/HISTORICO DE ATUALIZACOES.
 * O app envia o conteúdo já organizado: { bu, pasta, titulo, secoes: [{titulo, linhas: [[rótulo, valor]]}] }.
 */
function snapshot_(req) {
  if (!req.bu) throw new Error('BU não informado.');
  var root = DriveApp.getFolderById(OCORRENCIAS_FOLDER_ID);
  var folder = findOrCreateBuFolder_(root, String(req.bu), req.pasta);
  var hist = getOrCreateChild_(folder, HIST_FOLDER_NAME);

  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd_HH-mm');
  var doc = DocumentApp.create((req.arquivo || ('BU ' + req.bu)) + ' - versão ' + stamp);
  var body = doc.getBody();
  body.appendParagraph(req.titulo || ('Ocorrência BU ' + req.bu)).setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('Versão gerada em ' + stamp.replace('_', ' ').replace('-', ':'));
  (req.secoes || []).forEach(function (s) {
    body.appendParagraph(s.titulo).setHeading(s.nivel === 2 ? DocumentApp.ParagraphHeading.HEADING2 : DocumentApp.ParagraphHeading.HEADING1);
    var linhas = (s.linhas || []).filter(function (l) { return l[1] !== '' && l[1] !== null && l[1] !== undefined; });
    if (linhas.length) {
      var table = body.appendTable(linhas.map(function (l) { return [String(l[0]), String(l[1])]; }));
      table.setColumnWidth(0, 160);
    }
  });
  doc.saveAndClose();
  var file = DriveApp.getFileById(doc.getId());
  var nome = (req.arquivo || ('BU_' + req.bu)) + '_versao_' + stamp + '.pdf';
  var pdf = hist.createFile(file.getAs('application/pdf').setName(nome));
  file.setTrashed(true);
  return { url: pdf.getUrl(), pasta: folder.getName() };
}

function findOrCreateBuFolder_(root, bu, sugestao) {
  // 1º: pasta cujo nome começa com o BU; 2º: pasta que contém o BU em qualquer parte do nome.
  var it = root.getFolders(), contem = null;
  while (it.hasNext()) {
    var f = it.next(), n = f.getName();
    if (n.indexOf(bu) === 0) return f;
    if (!contem && n.indexOf(bu) > 0) contem = f;
  }
  return contem || root.createFolder(sugestao || bu);
}

function getOrCreateChild_(folder, name) {
  var it = folder.getFoldersByName(name);
  return it.hasNext() ? it.next() : folder.createFolder(name);
}
