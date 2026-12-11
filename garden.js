(() => {
'use strict';
const G=globalThis.KVGarden,q=id=>document.getElementById(id),profiles=window.KV_GARDEN_PROFILES;
if(!G||!Array.isArray(profiles)){q('gardenWeatherStatus').textContent='Puutarha ei latautunut. Päivitä sovellus verkossa.';return;}
const STORE='kasvivahti-garden-weather-v1',TTL=30*60*1000;
let cache=null,busy=false,chosen=null,setting=null;
try{cache=JSON.parse(localStorage.getItem(STORE));}catch{}
const place=()=>G.location(db.environment?.location);
const key=l=>l?l.lat+','+l.lon:'';
function weather(){const l=place();return l&&cache?.key===key(l)&&cache?.weather?.date===today()&&Date.now()-cache.at<=6*3600000?cache.weather:null;}
globalThis.KVGardenWeather=weather;
const siteName={container:'Parveke / ulkoruukku',bed:'Kasvimaa / kasvulaatikko',greenhouse:'Kasvihuone'};
const profile=p=>profiles.find(x=>x.id===p.gardenProfile);
const format=(v,u)=>Number.isFinite(v)?v.toLocaleString('fi-FI')+' '+u:'—';
function showWeather(){
 const w=weather(),loc=db.environment?.location;
 q('gardenPushWeather').checked=db.environment?.gardenPushWeather===true;
 q('gardenWeatherStatus').textContent=!place()?'Valitse paikkakunta ensin.':w?(loc?.name||'Paikkakunta')+' · päivitetty '+new Date(cache.at).toLocaleString('fi-FI'):'Sääennuste ei ole saatavilla. Käytetään perusväliä.';
 q('gardenWeather').innerHTML=w?'<div class="env-grid">'+[['Ylin lämpö',format(w.max,'°C')],['Alin lämpö tänään',format(w.min,'°C')],['Alin lämpö huomenna',format(w.nextMin,'°C')],['Sade-ennuste',format(w.rain,'mm')],['Tuuli enintään',format(w.wind,'km/h')]].map(([k,v])=>'<div class="env-stat"><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><p class="notice">Sateen pääsy ruukkuun tai kasvihuoneeseen vaihtelee. Tarkista todellinen kosteus.</p>':'';
}
function show(){
 showWeather();const w=weather(),now=today();
 q('gardenCards').innerHTML=db.plants.filter(p=>G.clean(p.garden)).map(p=>{
 const g=G.clean(p.garden),r=profile(p),v=G.interval(p,w,now),due=G.due(p,w,now),frost=G.frost(p,w,now);
 const logs=db.logs.filter(l=>l.plant===p.id&&['Kylvetty','Koulittu','Istutettu','Sadonkorjuu','Talvetettu','Puutarhatyö'].includes(l.action)).sort((a,b)=>eventKey(b.date,b.time).localeCompare(eventKey(a.date,a.time)));
 return '<article class="card garden-card"><div class="top"><div><h3>'+esc(p.name)+'</h3><small>'+esc(siteName[g.site])+'</small></div><span class="tag '+(due?'due':'')+'">'+esc(!g.active?'Suunnitteilla / tauolla':due?'Tarkista kosteus':'Kasvukausi käynnissä')+'</span></div>'+
 (r?'<div class="garden-info"><strong>Kylvö / istutus</strong><p>'+esc(r.sow)+'</p><strong>Sato / kukinta</strong><p>'+esc(r.harvest)+'</p><p>'+esc(r.care)+'</p></div>':'')+
 '<small>Perusväli '+p.interval+' pv · tämän päivän arvio '+v+' pv. Viimeksi kasteltu '+esc(pretty(p.last))+'.</small>'+
 (frost?'<p class="rule">Hallariski: ennustettu alin lämpötila enintään 2 °C tänään tai huomenna. Suojaa hallaherkkä kasvi tai siirrä se suojaan.</p>':'')+
 (g.active&&v<p.interval?'<p class="rule">Kuumuus tai tuuli aikaistaa kosteustarkistusta.</p>':'')+
 (logs.length?'<details><summary>Puutarhahistoria ('+logs.length+')</summary>'+logs.slice(0,20).map(l=>'<p><strong>'+esc(l.action)+'</strong> · '+esc(pretty(l.date))+' '+esc(l.note||'')+'</p>').join('')+'</details>':'<small>Ei vielä puutarhahoitomerkintöjä.</small>')+
 '<div class="actions"><button class="primary" data-gact="water" data-gid="'+esc(p.id)+'">Kastelin juuri</button><button data-gact="check" data-gid="'+esc(p.id)+'">Tarkista multa</button></div><div class="actions"><button data-gact="log" data-gid="'+esc(p.id)+'">Kirjaa puutarhatyö</button><button data-gact="settings" data-gid="'+esc(p.id)+'">Kasvupaikka ja kausi</button><button data-gact="edit" data-gid="'+esc(p.id)+'">Muokkaa</button></div></article>';
 }).join('')||'<p class="empty">Ei vielä puutarhakasveja. Lisää kasvi suunnitelmaan.</p>';
}
async function refresh(force=false){
 const l=place();if(!l||busy)return;const k=key(l);if(!force&&weather()&&Date.now()-cache.at<TTL)return;
 busy=true;q('gardenRefresh').disabled=true;q('gardenWeatherStatus').textContent='Haetaan säätä…';
 try{const w=await G.fetchWeather(l,today());if(w&&key(place())===k){cache={key:k,at:Date.now(),weather:w};try{localStorage.setItem(STORE,JSON.stringify(cache));}catch{}render();}}
 finally{busy=false;q('gardenRefresh').disabled=false;show();if(key(place())&&key(place())!==k)refresh(false);}
}
function pick(){const s=q('gardenProfile'),r=profiles.find(x=>x.id===s.value);q('gardenProfileInfo').textContent=r?r.species+'\n'+r.sow+'\n'+r.harvest+'\n'+r.care:'Oma kasvi – määritä tarkistusväli ja hoito-ohje myöhemmin.';if(r)q('gardenSite').value=r.site;}
function search(){const term=q('gardenSearch').value.toLocaleLowerCase('fi').trim(),s=q('gardenProfile');s.replaceChildren();for(const r of profiles.filter(x=>(x.name+' '+x.species).toLocaleLowerCase('fi').includes(term)))s.add(new Option(r.name,r.id));s.add(new Option('Muu / oma puutarhakasvi','custom'));pick();}
q('gardenSearch').oninput=search;q('gardenProfile').onchange=pick;
q('gardenAdd').onclick=()=>{
 const r=profiles.find(x=>x.id===q('gardenProfile').value),site=q('gardenSite').value;
 const p=make('custom',r?.name||'Oma puutarhakasvi',{species:r?.species||'',interval:r?.days||2,care:r?.care||'Tarkista kasvualustan kosteus ennen kastelua.',notes:r?'Kylvö: '+r.sow+' Sato / kukinta: '+r.harvest:'',garden:{site,active:false,sensitive:r?.sensitive??true},gardenProfile:r?.id||'',learnEnabled:'no',radiator:'no'});
 db.plants.push(p);done(p.name+' lisätty suunnitelmaan');show();
};
q('gardenCards').addEventListener('click',e=>{
 const b=e.target.closest('button[data-gact]');if(!b)return;const p=db.plants.find(x=>x.id===b.dataset.gid);if(!p)return;
 if(b.dataset.gact==='water'){recordWater(p,today(),clock());show();return;}
 if(b.dataset.gact==='check'){checking=p.id;q('checkTitle').textContent=p.name+' – tarkistus';q('checkRule').textContent=p.care;q('checkform').reset();q('checkDialog').showModal();return;}
 if(b.dataset.gact==='edit'){editor(p);return;}
 if(b.dataset.gact==='log'){chosen=p.id;const f=q('gardenLogForm');f.reset();f.elements.day.value=today();f.elements.day.max=today();q('gardenLogTitle').textContent=p.name+' – kirjaa työ';q('gardenLogError').textContent='';q('gardenLog').showModal();return;}
 if(b.dataset.gact==='settings'){setting=p.id;const f=q('gardenSettingsForm'),g=G.clean(p.garden);f.elements.site.value=g.site;f.elements.active.value=g.active?'yes':'no';f.elements.sensitive.value=g.sensitive?'yes':'no';f.elements.days.value=p.interval;q('gardenSettingsTitle').textContent=p.name+' – kasvupaikka';q('gardenSettings').showModal();}
});
q('gardenSettingsForm').onsubmit=e=>{e.preventDefault();const p=db.plants.find(x=>x.id===setting);if(!p)return;const f=new FormData(e.target),days=Number(f.get('days'));if(!Number.isInteger(days)||days<1||days>60)return;p.garden=G.clean({site:f.get('site'),active:f.get('active')==='yes',sensitive:f.get('sensitive')==='yes'});p.interval=days;q('gardenSettings').close();done('Kasvupaikka tallennettu');show();};
q('gardenLogForm').onsubmit=e=>{e.preventDefault();const p=db.plants.find(x=>x.id===chosen);if(!p)return;const f=new FormData(e.target),day=f.get('day');if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>today()){q('gardenLogError').textContent='Valitse todellinen päivämäärä.';return;}log(p,f.get('action'),f.get('note'),day,'');q('gardenLog').close();done('Puutarhatyö kirjattu');show();};
q('gardenPushWeather').onchange=()=>{const v=q('gardenPushWeather').checked;if(v&&!place()){q('gardenPushWeather').checked=false;toast('Valitse ensin paikkakunta Olosuhteista');return;}db.environment={...db.environment,gardenPushWeather:v};save();show();};
q('gardenPlace').onclick=()=>document.querySelector('[data-tab="environment"]').click();
q('gardenRefresh').onclick=()=>refresh(true);
document.querySelector('[data-tab="garden"]').addEventListener('click',()=>{show();refresh();});
window.addEventListener('kasvivahti-change',()=>{if(!q('garden').classList.contains('hide'))show();if(db.plants.some(p=>G.clean(p.garden)?.active))refresh();});
window.addEventListener('focus',()=>{if(db.plants.some(p=>G.clean(p.garden)?.active)||!q('garden').classList.contains('hide'))refresh();});
window.addEventListener('online',()=>{if(db.plants.some(p=>G.clean(p.garden)?.active))refresh();});
search();show();render();if(db.plants.some(p=>G.clean(p.garden)?.active))refresh();
})();