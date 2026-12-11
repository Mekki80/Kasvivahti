import './backup-rules.js';
const B=globalThis.KVBackup;
const KEY='cloudBackupV1';
const info=r=>r?{revision:r.revision,at:r.at,plants:r.data.plants.length,logs:r.data.logs.length}:null;
async function body(req){
 if(Number(req.headers.get('Content-Length')||0)>B.LIMIT||!req.body)throw Error('size');
 const reader=req.body.getReader(),chunks=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>B.LIMIT){await reader.cancel();throw Error('size');}chunks.push(value);}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return JSON.parse(new TextDecoder().decode(bytes));
}
export async function backup(req,store,json){
 const path=new URL(req.url).pathname;
 if(req.method==='GET'){
  const state=await store.get(KEY);
  if(path==='/backup/meta')return json({current:info(state?.current),previous:info(state?.previous)});
  if(path==='/backup'||path==='/backup/previous'){const r=path.endsWith('/previous')?state?.previous:state?.current;return r?json({backup:r}):json({error:'Pilvikopiota ei ole.'},404);}
 }
 if(req.method!=='POST'||!['/backup','/backup/delete'].includes(path))return json({error:'Not found'},404);
 let payload;try{payload=await body(req);}catch(e){return json({error:e.message==='size'?'Varmuuskopio on liian suuri. Vie JSON-tiedosto.':'Virheellinen varmuuskopio.'},400);}
 if(!payload||!(payload.expected===null||typeof payload.expected==='string'&&payload.expected.length<=100))return json({error:'Version tunniste puuttuu.'},400);
 let data;if(path==='/backup'){try{data=B.snapshot(payload.data);}catch{return json({error:'Kasvitietojen rakenne ei kelpaa.'},400);}}
 return store.transaction(async tx=>{
  const state=await tx.get(KEY);
  if(!B.decision(state?.current,payload.expected))return json({error:'Pilvikopio muuttui toisella laitteella. Tarkista kopio ennen jatkamista.',current:info(state?.current)},409);
  if(path==='/backup/delete'){await tx.delete(KEY);return json({ok:true});}
  const current={revision:crypto.randomUUID(),at:new Date().toISOString(),data};
  await tx.put(KEY,{current,previous:state?.current||null});
  return json({current:info(current),previous:info(state?.current)});
 });
}