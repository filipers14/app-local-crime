import http from 'http';
const store = {}; let listas=[["Local","status","enum","Em exame no local;Concluído;Outro status da planilha"]];
http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  let b='';req.on('data',c=>b+=c);req.on('end',()=>{
    let out={ok:true};
    try{const r=JSON.parse(b||'{}');
      if(r.token!=='abc') out={ok:false,error:'Código de acesso inválido.'};
      else if(r.action==='push'){for(const c of r.changes){(store[c.table]=store[c.table]||{})[c.record.id]=c.record;} out.count=r.changes.length;}
      else if(r.action==='pull'){out.tables=Object.fromEntries(Object.entries(store).map(([t,v])=>[t,Object.values(v)]));out.listas=listas;}
      else if(r.action==='snapshot'){out.url='x';out.pasta=r.pasta; store.__snap=r;}
      else if(r.action==='dump'){out.store=store;}
    }catch(e){out={ok:false,error:String(e)}}
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));});
}).listen(8099);
