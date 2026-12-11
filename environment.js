(() => {
'use strict';
const E=globalThis.KVEnvironment,q=id=>document.getElementById(id);
if(!E){q('weatherStatus').textContent='Olosuhdetoiminto ei latautunut. Päivitä sivu verkossa.';return;}
const STORE='kasvivahti-weather-v1',TTL=30*60*1000;
let cache=null,busy=false,searchSeq=0;
try{cache=JSON.parse(localStorage.getItem(STORE));}catch{}
const todayFI=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
const env=()=>db.environment&&typeof db.environment==='object'?db.environment:{};
const location=()=>{const l=env().location;return l&&typeof l.name==='string'&&Number.isFinite(l.lat)&&Number.isFinite(l.lon)&&l.lat>=59&&l.lat<=71&&l.lon>=19&&l.lon<=32?l:null;};
const room=()=>env().room||{};
const update=o=>{db.environment={...env(),...o};save();};
const placeKey=l=>l.lat.toFixed(3)+','+l.lon.toFixed(3);
const number=(n,suffix='')=>Number.isFinite(n)?String(Math.round(n*10)/10).replace('.',',')+suffix:'—';
const localTime=s=>typeof s==='string'&&s.includes('T')?s.slice(11,16):'—';
const shortDate=s=>{const d=new Date(s+'T12:00:00Z');return Number.isFinite(d.getTime())?d.toLocaleDateString('fi-FI',{weekday:'short',day:'numeric',month:'numeric',timeZone:'Europe/Helsinki'}):'—';};
function matchCache(l){return cache?.key===placeKey(l)&&cache?.data?.daily?.time?.includes(todayFI())?cache:null;}
function show(){
 const l=location(),r=room(),today=todayFI();
 q('placeClear').classList.toggle('hide',!l);q('placeStatus').textContent=l?'Valittu: '+l.name+(l.area?' · '+l.area:''):'Valitse paikkakunta.';
 q('weatherTitle').textContent=l?l.name+' – valo ja sää':'Paikallinen sää ja valo';
 const c=l?matchCache(l):null,d=c?.data?.daily,i=d?.time?.indexOf(today)??-1,now=c?.data?.current;
 const get=k=>i>=0?d[k]?.[i]:null;
 const astro=l?E.daylight(l.lat,today):null,dl=Number.isFinite(get('daylight_duration'))?get('daylight_duration'):astro;
 const sun=get('sunshine_duration'),min=get('temperature_2m_min'),max=get('temperature_2m_max');
 const stats=l?[['Päivän pituus'+(c?'':' (arvio)'),E.duration(dl)],['Auringonpaiste, ennuste',E.duration(sun)],['Auringonnousu',localTime(get('sunrise'))],['Auringonlasku',localTime(get('sunset'))],['Ulkolämpö, malliarvio',number(now?.temperature_2m,' °C')],['Pilvisyys, malliarvio',number(now?.cloud_cover,' %')],['Tänään ulkona',number(min,' °C')+' / '+number(max,' °C')],['Ulkoilman kosteus',number(now?.relative_humidity_2m,' %')]]:[];
 q('weatherNow').innerHTML=stats.map(([a,b])=>'<div class="env-stat"><small>'+esc(a)+'</small><strong>'+esc(b)+'</strong></div>').join('');
 q('weatherDays').innerHTML=c?d.time.slice(i,i+5).map((day,j)=>{const k=i+j;return '<div class="env-day"><div><strong>'+esc(shortDate(day))+'</strong><br><small>Päivänvalo '+esc(E.duration(d.daylight_duration?.[k]))+'</small></div><div>'+esc(number(d.temperature_2m_min?.[k],' °C')+' / '+number(d.temperature_2m_max?.[k],' °C'))+'<br><small>Paistetta '+esc(E.duration(d.sunshine_duration?.[k]))+'</small></div></div>';}).join(''):'';
 if(c)q('weatherStatus').textContent=(Date.now()-c.fetched>TTL?'Tallennettu ennuste (voi olla vanhentunut) · ':'Päivitetty · ')+new Date(c.fetched).toLocaleString('fi-FI',{timeZone:'Europe/Helsinki'});
 else q('weatherStatus').textContent=l?'Päivän pituus laskettu likimääräisesti. Sääennuste ei ole vielä saatavilla.':'Valitse paikkakunta ensin.';
 q('roomStatus').textContent=r.updated?'Huoneen tiedot kirjattu '+new Date(r.updated).toLocaleString('fi-FI')+' – päivitä, kun olosuhteet muuttuvat.':'Ei kirjattuja huonetietoja.';
 const stale=!c||Date.now()-c.fetched>6*3600000;
 const advice=E.tips({daylight:dl,sunshine:stale?null:sun,minimum:stale?null:min,maximum:stale?null:max,temp:r.temp,humidity:r.humidity,window:r.window,lamp:r.lamp});
 q('environmentTips').innerHTML=advice.map(t=>'<p class="env-tip">'+esc(t)+'</p>').join('');
}
function fillRoom(){const r=room(),f=q('roomForm');for(const k of ['temp','humidity','window','lamp'])f.elements[k].value=r[k]??'';}
async function getJSON(url){
 const a=new AbortController(),timer=setTimeout(()=>a.abort(),12000);
 try{const res=await fetch(url,{signal:a.signal});if(!res.ok)throw Error('Palvelu vastasi '+res.status);const data=await res.json();if(data.error)throw Error('Palvelu ei palauttanut tietoja');return data;}finally{clearTimeout(timer);}
}
async function refresh(force=false){
 const l=location();if(!l||busy)return;
 const existing=matchCache(l);if(!force&&existing&&Date.now()-existing.fetched<TTL){show();return;}
 busy=true;const key=placeKey(l);q('weatherRefresh').disabled=true;q('weatherStatus').textContent='Haetaan paikallista sääennustetta…';
 try{
  const params=new URLSearchParams({latitude:String(l.lat),longitude:String(l.lon),timezone:'Europe/Helsinki',forecast_days:'5',current:'temperature_2m,relative_humidity_2m,cloud_cover',daily:'temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration,sunshine_duration'});
  const data=await getJSON('https://api.open-meteo.com/v1/forecast?'+params);if(!Array.isArray(data.daily?.time)||!data.daily.time.includes(todayFI()))throw Error('Päivän ennuste puuttuu');
  if(location()&&placeKey(location())===key){cache={key,fetched:Date.now(),data};try{localStorage.setItem(STORE,JSON.stringify(cache));}catch{}show();}
 }catch{if(location()&&placeKey(location())===key){show();q('weatherStatus').textContent+=' · Sääpalveluun ei saatu yhteyttä.';}}
 finally{busy=false;q('weatherRefresh').disabled=false;if(location()&&placeKey(location())!==key)refresh(false);}
}
q('placeSearch').addEventListener('submit',async e=>{
 e.preventDefault();const query=q('placeQuery').value.trim();if(query.length<2)return;const seq=++searchSeq;
 q('placeResults').textContent='Haetaan…';
 try{
  const p=new URLSearchParams({name:query,count:'10',language:'fi',countryCode:'FI',format:'json'});
  const data=await getJSON('https://geocoding-api.open-meteo.com/v1/search?'+p);if(seq!==searchSeq)return;
  const list=(data.results||[]).filter(x=>x.country_code==='FI'&&Number.isFinite(x.latitude)&&Number.isFinite(x.longitude)&&typeof x.name==='string');
  q('placeResults').replaceChildren();if(!list.length){q('placeResults').textContent='Ei tuloksia Suomesta. Kokeile kunnan tai lähikaupungin nimeä.';return;}
  for(const x of list){const b=document.createElement('button');b.type='button';b.textContent=x.name+(x.admin1?' · '+x.admin1:'');b.onclick=()=>{update({location:{name:x.name,area:x.admin1||'',lat:x.latitude,lon:x.longitude}});q('placeResults').replaceChildren();q('placeQuery').value='';show();refresh(true);};q('placeResults').append(b);}
 }catch{if(seq===searchSeq)q('placeResults').textContent='Paikkakuntahaku ei onnistunut. Tarkista verkkoyhteys.';}
});
q('placeClear').onclick=()=>{searchSeq++;q('placeResults').replaceChildren();update({location:null});cache=null;try{localStorage.removeItem(STORE);}catch{}show();};
q('weatherRefresh').onclick=()=>{if(!location()){q('placeQuery').focus();return;}refresh(true);};
q('roomForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),num=k=>f.get(k)===''?null:Number(f.get(k));update({room:{temp:num('temp'),humidity:num('humidity'),window:f.get('window'),lamp:num('lamp'),updated:new Date().toISOString()}});show();toast('Huoneen olosuhteet tallennettu');});
document.querySelector('[data-tab="environment"]').addEventListener('click',()=>{fillRoom();show();refresh();});
window.addEventListener('focus',()=>{if(!q('environment').classList.contains('hide')){show();refresh();}});
window.addEventListener('online',()=>{if(!q('environment').classList.contains('hide'))refresh();});
window.addEventListener('kasvivahti-change',()=>{if(!q('environment').classList.contains('hide'))show();});
fillRoom();show();
})();