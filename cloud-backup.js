(() => {
'use strict';
const B=globalThis.KVBackup,q=id=>document.getElementById(id);
if(!B){q('cloudStatus').textContent='Pilvitallennuksen koodi puuttuu. Päivitä sovellus verkossa.';return;}
const STORE='kasvivahti-cloud-v1',UNDO='kasvivahti-cloud-undo-v1';
let cfg={},busy=false,timer,dirty=false,meta=null;
try{cfg=JSON.parse(localStorage.getItem(STORE))||{};}catch{}
const status=s=>q('cloudStatus').textContent=s;
const persist=()=>localStorage.setItem(STORE,JSON.stringify(cfg));
function connection(){
 let push;try{push=JSON.parse(localStorage.getItem('kasvivahti-push-v1'));}catch{}
 const c=cfg.url&&cfg.key?cfg:push;
 if(!c?.url||typeof c.key!=='string'||c.key.length<24)throw Error('Syötä palvelimen osoite ja henkilökohtainen avain.');
 const u=new URL(c.url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)throw Error('Anna Cloudflare Worker -palvelun HTTPS-osoite.');
 return {url:u.origin,key:c.key};
}
function loadInputs(){try{const c=connection();q('cloudUrl').value=c.url;q('cloudKey').value=c.key;}catch{}q('cloudAuto').checked=cfg.auto===true;}
function showMeta(m){meta=m;const fmt=x=>x?new Date(x.at).toLocaleString('fi-FI')+' · '+x.plants+' kasvia, '+x.logs+' hoitomerkintää':'Ei kopiota';q('cloudInfo').textContent='Uusin: '+fmt(m.current)+'\nEdellinen: '+fmt(m.previous);}
async function request(path,body){
 const c=connection(),abort=new AbortController(),t=setTimeout(()=>abort.abort(),20000);
 try{
 const r=await fetch(c.url+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+c.key,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:abort.signal,cache:'no-store'});
 const data=await r.json();if(!r.ok){const e=Error(r.status===401?'Palvelinavain ei kelpaa.':r.status===404&&path==='/backup/meta'?'Cloudflare Worker tarvitsee version 1.1 päivityksen.':data.error||'Palvelinvirhe '+r.status);e.code=r.status;throw e;}return data;
 }finally{clearTimeout(t);}
}
function disableAuto(){cfg.auto=false;q('cloudAuto').checked=false;clearTimeout(timer);persist();}
function setBusy(v){busy=v;for(const id of ['cloudConnect','cloudInspect','cloudSave','cloudRestore','cloudPrevious','cloudDelete','cloudUndo'])q(id).disabled=v;}
function bindRevision(revision){cfg.revision=revision;cfg.bound=connection().url;persist();}
function sameServer(){try{return cfg.bound===connection().url;}catch{return false;}}
function localSnapshot(){const data=B.snapshot(db);const fingerprint=JSON.stringify(data);if(new TextEncoder().encode(fingerprint).length>B.LIMIT-2000)throw Error('Pilvikopion kokoraja ylittyi. Vie JSON-tiedosto.');return {data,fingerprint};}
async function inspect(){if(busy)return;setBusy(true);try{const m=await request('/backup/meta');showMeta(m);status('Pilvikopion tila tarkistettu.');}catch(e){status(e.message);}finally{setBusy(false);}}
async function upload(auto=false){
 if(busy){dirty=true;return;}if(auto&&(!cfg.auto||!sameServer()))return;
 setBusy(true);let retry=false;
 try{
 const shot=localSnapshot();
 if(auto&&shot.fingerprint===cfg.lastFingerprint)return;
 const m=await request('/backup/meta');showMeta(m);
 const current=m.current?.revision??null;
 if(auto&&(!sameServer()||cfg.revision!==current)){disableAuto();throw Error('Pilvikopio muuttui. Automaattinen tallennus pysäytettiin; tarkista tai palauta kopio.');}
 if(!auto&&m.current&&(!sameServer()||cfg.revision!==current)){
 if(!confirm('Pilvessä on kopio toiselta tallennuskerralta ('+m.current.plants+' kasvia, '+m.current.logs+' merkintää). Korvataanko se tämän laitteen tiedoilla? Edellinen kopio säilyy. Voit myös perua ja palauttaa pilvikopion.'))return;
 }
 if(!auto&&!m.current&&!confirm('Tallennetaanko kasvit ja hoitohistoria omaan pilvipalveluun?'))return;
 const result=await request('/backup',{expected:current,data:shot.data});
 bindRevision(result.current.revision);cfg.lastFingerprint=shot.fingerprint;persist();showMeta(result);status('Varmuuskopio tallennettu '+new Date(result.current.at).toLocaleString('fi-FI')+'.');
 retry=cfg.auto&&localSnapshot().fingerprint!==shot.fingerprint;
 }catch(e){if(e.code===409)disableAuto();status('Varmuuskopiointi: '+e.message);retry=false;}
 finally{setBusy(false);if(retry||dirty){dirty=false;queue();}}
}
async function restore(previous=false){
 if(busy)return;setBusy(true);
 try{
 const m=await request('/backup/meta');showMeta(m);
 const result=await request(previous?'/backup/previous':'/backup'),r=result.backup;
 if(!r||!B.validate(r.data)||!r.revision)throw Error('Pilvikopio ei ole kelvollinen.');
 if(!confirm('Palautetaanko '+r.data.plants.length+' kasvia ja '+r.data.logs.length+' hoitomerkintää? Nykyiset tiedot korvataan. Niistä säilytetään paikallinen turvakopio.'))return;
 const prior=localSnapshot();localStorage.setItem(UNDO,JSON.stringify(prior.data));
 const restored=B.snapshot(r.data);const serialized=JSON.stringify(restored);localStorage.setItem('kasvivahti-v1',serialized);
 disableAuto();db=restored;
 // Previous restore deliberately does not adopt current revision: explicit save required.
 if(!previous)bindRevision(r.revision);else{delete cfg.revision;delete cfg.bound;}
 cfg.lastFingerprint=serialized;persist();save();render();status('Pilvikopio palautettu. Automaattinen tallennus on pois päältä, kunnes otat sen uudelleen käyttöön.');toast('Pilvikopio palautettu');
 }catch(e){status('Palautus: '+e.message);}finally{setBusy(false);}
}
function queue(){if(!cfg.auto)return;clearTimeout(timer);timer=setTimeout(()=>upload(true),2000);}
q('cloudConnect').onclick=()=>{try{const url=q('cloudUrl').value.trim(),key=q('cloudKey').value.trim(),u=new URL(url);if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||key.length<24)throw Error('Tarkista osoite ja vähintään 24 merkin avain.');disableAuto();cfg={url:u.origin,key,auto:false};persist();status('Yhteys tallennettu. Tarkista pilvikopio.');inspect();}catch(e){status(e.message);}};
q('cloudInspect').onclick=inspect;q('cloudSave').onclick=()=>upload(false);q('cloudRestore').onclick=()=>restore(false);q('cloudPrevious').onclick=()=>restore(true);
q('cloudAuto').onchange=async()=>{
 if(!q('cloudAuto').checked){disableAuto();status('Automaattinen varmuuskopiointi pois käytöstä.');return;}
 if(!sameServer()||typeof cfg.revision!=='string'){q('cloudAuto').checked=false;status('Varmuuskopioi tai palauta tiedot ensin.');return;}
 try{if(!confirm('Sallitaanko automaattinen pilvivarmuuskopiointi tämän laitteen muutoksista?')){q('cloudAuto').checked=false;return;}cfg.auto=true;persist();status('Automaattinen varmuuskopiointi käytössä.');queue();}catch(e){q('cloudAuto').checked=false;status(e.message);}
};
q('cloudUndo').onclick=()=>{try{const raw=localStorage.getItem(UNDO);if(!raw)throw Error('Paikallista turvakopiota ei ole.');const data=JSON.parse(raw);if(!B.validate(data))throw Error('Turvakopio ei kelpaa.');if(!confirm('Palautetaanko pilvipalautusta edeltäneet paikalliset tiedot?'))return;disableAuto();const current=localSnapshot();localStorage.setItem(UNDO,JSON.stringify(current.data));localStorage.setItem('kasvivahti-v1',JSON.stringify(data));db=data;delete cfg.revision;delete cfg.bound;persist();save();render();status('Paikallinen turvakopio palautettu.');}catch(e){status(e.message);}};
q('cloudDelete').onclick=async()=>{if(busy)return;setBusy(true);try{const m=await request('/backup/meta');if(!m.current){showMeta(m);status('Pilvikopiota ei ole.');return;}if(!confirm('Poistetaanko sekä uusin että edellinen pilvikopio? Paikalliset kasvitiedot säilyvät.'))return;await request('/backup/delete',{expected:m.current.revision});disableAuto();delete cfg.revision;delete cfg.bound;delete cfg.lastFingerprint;persist();showMeta({current:null,previous:null});status('Pilvikopiot poistettu.');}catch(e){status(e.message);}finally{setBusy(false);}};
window.addEventListener('kasvivahti-change',queue);window.addEventListener('online',queue);window.addEventListener('focus',queue);
document.querySelector('[data-tab="settings"]').addEventListener('click',loadInputs);
loadInputs();if(cfg.auto){status('Automaattinen varmuuskopiointi käytössä.');queue();}
})();