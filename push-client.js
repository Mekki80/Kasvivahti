(() => {
'use strict';
const $p = id => document.getElementById(id);
const STORE = 'kasvivahti-push-v1';
let cfg = null, pending = false, running = false, timer;
try { cfg = JSON.parse(localStorage.getItem(STORE)); } catch {}
const status = s => { $p('pushStatus').textContent = s; };
const persist = () => { if(cfg) localStorage.setItem(STORE, JSON.stringify(cfg)); else localStorage.removeItem(STORE); };
function cleanUrl(v) {
 const u = new URL(v);
 if(u.protocol !== 'https:' || !u.hostname.endsWith('.workers.dev') || u.username || u.password || u.port || (u.pathname !== '/' && u.pathname !== '') || u.search || u.hash) throw Error('Anna oman Cloudflare Worker -palvelun HTTPS-osoite.');
 return u.origin;
}
async function request(c,path,method='GET',body) {
 const r = await fetch(c.url+path,{method,headers:{Authorization:'Bearer '+c.key,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok) {if(r.status===401) throw Error('Tarkista palvelun henkilökohtainen avain.');throw Error('Palvelu vastasi virheellä '+r.status+'.');}
 return r.json();
}
function snapshot() {
 return db.plants.map(p=>({id:p.id,name:p.name,last:p.last||'',lastTime:p.lastTime||'',interval:p.interval,light:p.light,radiator:p.radiator,pot:p.pot,garden:globalThis.KVGarden?.clean(p.garden)||null,careTasks:p.careTasks||{},learned:globalThis.KVLearning?learningInfo(p).learned:{}}));
}
async function registration(){ if(!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))throw Error('Tämä selain ei tue taustailmoituksia. Avaa sovellus Chromessa.');return navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready); }
function bytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));}
function matching(sub,key){const a=new Uint8Array(sub.options.applicationServerKey||[]),b=bytes(key);return a.length===b.length&&a.every((x,i)=>x===b[i]);}
async function sync(force=false) {
 if(!cfg?.enabled) return;
 pending=true; if(running) return;
 running=true;
 try{
  while(pending && cfg?.enabled){
   pending=false;const c=cfg;const plants=snapshot(), gardenLocation=db.environment?.gardenPushWeather===true?globalThis.KVGarden?.location(db.environment?.location)||null:null, fingerprint=JSON.stringify([c.hour,plants,gardenLocation]);
   if(!force && c.synced===fingerprint)continue;
   status('Synkronoidaan hoitomuistutuksia…');
   const reg=await registration(),sub=await reg.pushManager.getSubscription();
   if(!sub)throw Error('Ilmoitustilaus puuttuu. Yhdistä uudelleen.');
   await request(c,'/sync','POST',{subscription:sub.toJSON(),hour:c.hour,plants,gardenLocation});
   if(cfg!==c)continue;
   c.synced=fingerprint;persist();status('Ilmoitukset yhdistetty · viimeksi synkronoitu '+new Date().toLocaleString('fi-FI'));
  }
 }catch(e){if(cfg?.enabled){status('Synkronointi ei onnistunut: '+e.message+' Yritä uudelleen verkossa.');}}
 finally{running=false;}
}
function queue(){clearTimeout(timer);timer=setTimeout(()=>sync(),300);}
if(cfg){$p('pushUrl').value=cfg.url;$p('pushKey').value=cfg.key;$p('pushHour').value=String(cfg.hour??9);status(cfg.enabled?'Ilmoituspalvelu yhdistetty. Tarkistetaan yhteys…':'Ilmoitukset pois käytöstä.');}
$p('pushEnable').onclick=async()=>{
 if(running)return;
 try{
  const c={url:cleanUrl($p('pushUrl').value.trim()),key:$p('pushKey').value.trim(),hour:Number($p('pushHour').value),enabled:true,synced:''};
  if(c.key.length<24)throw Error('Avain on liian lyhyt (vähintään 24 merkkiä).');
  if(cfg?.enabled&&(cfg.url!==c.url||cfg.key!==c.key))throw Error('Poista vanha ilmoituspalvelu käytöstä ennen vaihtamista.');
  if(!('Notification' in window))throw Error('Avaa sovellus Chromessa.');
  const permission=await Notification.requestPermission();
  if(permission!=='granted')throw Error('Salli ilmoitukset selaimen asetuksista.');
  const reg=await registration(),{publicKey}=await request(c,'/key');
  let sub=await reg.pushManager.getSubscription();
  if(sub&&!matching(sub,publicKey)){await sub.unsubscribe();sub=null;}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(publicKey)});
  cfg=c;persist();await sync(true);
 }catch(e){status('Yhdistäminen ei onnistunut: '+e.message);}
};
$p('pushHour').onchange=()=>{if(cfg?.enabled){cfg.hour=Number($p('pushHour').value);cfg.synced='';persist();queue();}};
$p('pushSync').onclick=()=>sync(true);
$p('pushTest').onclick=async()=>{if(!cfg?.enabled){status('Yhdistä ilmoituspalvelu ensin.');return;}try{await sync(true);await request(cfg,'/test','POST',{});status('Testi-ilmoitus lähetetty ilmoituspalveluun. Tarkista puhelimesi.');}catch(e){status('Testi epäonnistui: '+e.message);}};
$p('pushDisable').onclick=async()=>{if(running){status('Synkronointi kesken. Yritä pian uudelleen.');return;}if(!cfg?.enabled)return;try{await request(cfg,'/disable','POST',{});cfg.enabled=false;cfg.synced='';persist();const reg=await registration();const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();status('Ilmoitukset poistettu käytöstä.');}catch(e){status('Poistaminen ei onnistunut: '+e.message+' Yritä uudelleen verkossa.');}};
window.addEventListener('kasvivahti-change',queue);
window.addEventListener('online',()=>sync(true));
window.addEventListener('focus',()=>sync());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
if(cfg?.enabled)sync(true);
})();