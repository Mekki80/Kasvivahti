(() => {
'use strict';
const R=globalThis.KVViewRules,q=id=>document.getElementById(id);
if(!R)return;
let month=new Date(),selected=today(),photoPlant=null,photoSeq=0,photoDB=null;
month.setDate(1);
const photos=new Map();
const careNext=(p,now)=>{const C=globalThis.KVCare;if(!C)return [];return Object.entries(C.normalize(p.careTasks,now)).map(([id,v])=>({label:C.kinds[id].label,date:C.next(id,v,now)}));};
const allTasks=()=>R.tasks(db.plants,today(),next,careNext,p=>globalThis.KVGarden?.frost(p,globalThis.KVGardenWeather?.(),today())||false);
function goto(name,id){
 if(name==='plants'&&id)onlyDue=false;
 document.querySelector('[data-tab="'+name+'"]')?.click();
 q('moreNav').open=false;
 if(id&&name==='plants'){
  globalThis.KVBotanical?.openPlant(id);
  const card=[...document.querySelectorAll('[data-plant-card]')].find(x=>x.dataset.plantCard===id);
  if(card){card.classList.add('kv-target');window.scrollTo({top:0,behavior:'auto'});setTimeout(()=>card.classList.remove('kv-target'),1800);return;}
 }
 window.scrollTo({top:0,behavior:'auto'});
}
function taskHTML(t){
 const route=t.kind==='care'?'care':t.kind==='frost'?'garden':'plants';
 return '<div class="kv-task"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.label)+(t.unknown?' · ei kastelua kirjattu':'')+'</small><small>'+esc(pretty(t.date))+'</small></div><button data-go="'+route+'" data-pid="'+esc(t.id)+'">'+(t.kind==='water'?'Avaa kasvi':'Avaa hoito')+'</button></div>';
}
const imageHTML=(id,small=false)=>photos.has(id)?'<img alt="Kasvin oma kuva" data-local-photo="'+esc(id)+'" '+(small?'loading="lazy"':'')+'>':(globalThis.KVBotanical?.art(id)||'<div class="kv-no-photo" aria-hidden="true">♧</div>');
function fillImages(root){for(const img of root.querySelectorAll('[data-local-photo]')){const u=photos.get(img.dataset.localPhoto);if(u)img.src=u;}}
function home(tasks){
 const now=today(),due=tasks.filter(t=>t.date<=now),wc=due.filter(t=>t.kind==='water').length,other=due.length-wc;
 q('homeDate').textContent=new Date().toLocaleDateString('fi-FI',{weekday:'long',day:'numeric',month:'long'});
 q('homeGreeting').textContent='Hei!';
 q('homeIntro').textContent=due.length?'Kasvisi kaipaavat hieman huomiota.':'Kasveillasi ei ole erääntyneitä hoitoja.';
 q('homeStats').innerHTML='<button class="home-due" data-go="calendarView"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3C9 8 5 12 5 15a7 7 0 0 0 14 0c0-3-4-7-7-12Z"/><path d="M8 15c0 2 1 3 3 4"/></svg><span><small>Seuraavaksi tarkistetaan</small><strong>'+ (wc?wc+' kasvia tänään':'Ei kastelutarpeen tarkistuksia')+'</strong><small>'+ (other?other+' muuta hoitotarvetta':db.plants.length+' kasvia kokoelmassa')+'</small></span><b aria-hidden="true">›</b></button>';
 q('homeTasks').innerHTML=due.length?due.slice(0,8).map(taskHTML).join('')+(due.length>8?'<p class="notice">Loput löydät kalenterista.</p>':''):'<p class="notice">Ei tällä hetkellä erääntyneitä tehtäviä. Seuraa kasvien todellista kosteutta.</p>';
 const list=[...db.plants].sort((a,b)=>Number(status(b).due)-Number(status(a).due)||a.name.localeCompare(b.name,'fi'));const mini=p=>'<button class="kv-plant-mini" data-go="plants" data-pid="'+esc(p.id)+'">'+imageHTML(p.id,true)+'<span class="mini-copy"><strong>'+esc(p.name)+'</strong><small>'+esc(status(p).label)+'</small></span><span class="mini-arrow" aria-hidden="true">›</span></button>';q('homePlants').innerHTML=list.slice(0,6).map(mini).join('')||'<p class="notice">Lisää ensimmäinen kasvi.</p>';q('plantOverview').innerHTML=list.filter(p=>!onlyDue||status(p).due).map(mini).join('')||'<p class="notice">Ei kasveja tässä näkymässä.</p>';fillImages(q('plantOverview'));
 fillImages(q('homePlants'));
 q('homeSeason').innerHTML='<div class="season">'+q('season').innerHTML+'</div>';
}
function meters(){
 for(const slot of document.querySelectorAll('[data-meter-slot]')){
 const p=db.plants.find(x=>x.id===slot.dataset.meterSlot);if(!p)continue;
 const active=!p.garden||p.garden.active,days=interval(p),elapsed=p.last?Math.max(0,diff(today(),p.last)):0,percent=R.progress(p.last,days,elapsed,active);
 slot.innerHTML=percent===null?'<p class="notice">'+(!active?'Kasvukausi tauolla':'Kirjaa todellinen kastelu, jotta laskuri käynnistyy.')+'</p>':'<div class="kv-water-track"><div class="kv-meter-label"><span>Kosteustarkistusväli</span><strong>'+elapsed+' / '+days+' pv</strong></div><div class="kv-meter '+(percent>=100?'kv-due':'')+'" role="progressbar" aria-label="Kulunut osuus tarkistusvälistä" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"><span style="width:'+percent+'%"></span></div><small>'+(percent>=100?'Tarkista multa, älä kastele automaattisesti.':'Arvio, ei mitattu mullan kosteus.')+'</small></div>';
 }
 for(const slot of document.querySelectorAll('[data-photo-slot]')){
 const id=slot.dataset.photoSlot;
 slot.innerHTML=imageHTML(id)+'<button data-photo-edit="'+esc(id)+'">'+(photos.has(id)?'Vaihda oma kuva':'Lisää oma kuva')+'</button>'+(!photos.has(id)?'<small class="kv-photo-note">Vain tällä laitteella</small>':'');
 fillImages(slot);
 }
}
function calendar(tasks){
 const now=today(),y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1),start=(first.getDay()+6)%7,count=new Date(y,m+1,0).getDate();
 q('calMonth').textContent=first.toLocaleDateString('fi-FI',{month:'long',year:'numeric'});
 let cells='<span></span>'.repeat(start);
 for(let d=1;d<=count;d++){
 const day=date(new Date(y,m,d)),n=tasks.filter(t=>t.date===day).length,hist=db.logs.some(l=>l.date===day);
 cells+='<button data-cal-date="'+day+'" data-today="'+(day===now)+'" aria-pressed="'+(day===selected)+'" aria-label="'+esc(pretty(day)+(n?', '+n+' hoitotarvetta':'')+(hist?', kirjattuja hoitotoimia':''))+'">'+d+'<span class="kv-dot">'+(n?'●':hist?'○':'')+'</span></button>';
 }
 q('calGrid').innerHTML=cells;
 const dayTasks=tasks.filter(t=>t.date===selected),logs=db.logs.filter(l=>l.date===selected);
 q('calSelected').innerHTML='<h3 class="kv-agenda-date">'+esc(pretty(selected))+'</h3>'+(dayTasks.map(taskHTML).join('')||'<p class="notice">Ei arvioituja hoitotarpeita tälle päivälle.</p>')+(logs.length?'<h3 class="kv-agenda-date">Kirjattu hoito</h3>'+logs.map(l=>'<p class="line"><strong>'+esc(l.name)+'</strong> · '+esc(l.action)+'</p>').join(''):'');
 const limit=addDays(now,Number(q('calRange').value)||30),list=tasks.filter(t=>t.date<=limit);
 let prev='';q('calAgenda').innerHTML=list.map(t=>{const key=t.date<now?'overdue':t.date,header=key!==prev?'<h3 class="kv-agenda-date">'+(key==='overdue'?'Erääntyneet':t.date===now?'Tänään':esc(pretty(t.date)))+'</h3>':'';prev=key;return header+taskHTML(t);}).join('')||'<p class="notice">Ei tulevia hoitotarpeita valitulla ajanjaksolla.</p>';
}
function update(){const tasks=allTasks();home(tasks);meters();calendar(tasks);globalThis.KVBotanical?.refresh();}
globalThis.KVUI={render:update};
document.addEventListener('click',e=>{
 const go=e.target.closest('button[data-go]');if(go){goto(go.dataset.go,go.dataset.pid);return;}
 const d=e.target.closest('button[data-cal-date]');if(d){selected=d.dataset.calDate;calendar(allTasks());return;}
 const photo=e.target.closest('button[data-photo-edit]');if(photo)openPhoto(photo.dataset.photoEdit);
});
document.querySelectorAll('.kv-nav button[data-tab]').forEach(b=>b.addEventListener('click',()=>{q('moreNav').open=false;window.scrollTo({top:0,behavior:'auto'});}));
q('calPrev').onclick=()=>{month.setMonth(month.getMonth()-1);selected=date(month);calendar(allTasks());};
q('calNext').onclick=()=>{month.setMonth(month.getMonth()+1);selected=date(month);calendar(allTasks());};
q('calToday').onclick=()=>{month=new Date();month.setDate(1);selected=today();calendar(allTasks());};
q('calRange').onchange=()=>calendar(allTasks());
function storage(){
 if(!photoDB)photoDB=new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('Paikallinen kuvatallennus ei ole käytettävissä.'));return;}const r=indexedDB.open('kasvivahti-photos-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Kuvatallennusta ei voitu avata.'));r.onblocked=()=>reject(Error('Sulje muut Kasvivahti-ikkunat.'));});
 return photoDB;
}
async function write(id,blob){const db=await storage();return new Promise((res,rej)=>{const tx=db.transaction('photos','readwrite');if(blob)tx.objectStore('photos').put(blob,id);else tx.objectStore('photos').delete(id);tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(Error('Kuvan tallennus epäonnistui.'));});}
async function loadPhotos(){
 const db=await storage();
 await new Promise((res,rej)=>{const r=db.transaction('photos','readonly').objectStore('photos').openCursor();r.onsuccess=()=>{const c=r.result;if(!c){res();return;}if(c.value instanceof Blob&&c.value.type==='image/jpeg'&&c.value.size<=300000){if(!photos.has(c.key))photos.set(c.key,URL.createObjectURL(c.value));}c.continue();};r.onerror=rej;});update();
}
function showPhoto(){const u=photos.get(photoPlant);q('photoPreview').classList.toggle('hide',!u);if(u)q('photoPreview').src=u;else q('photoPreview').removeAttribute('src');q('photoDelete').disabled=!u;}
function openPhoto(id){const p=db.plants.find(p=>p.id===id);if(!p)return;photoSeq++;photoPlant=id;q('photoTitle').textContent=p.name+' – oma kuva';q('photoStatus').textContent='Valitse kuva tai ota uusi kuva.';q('photoCamera').value='';q('photoFile').value='';showPhoto();q('photoDialog').showModal();}
async function choose(file){
 if(!file||!photoPlant)return;const id=photoPlant,seq=++photoSeq;q('photoStatus').textContent='Valmistellaan kuvaa…';let u;
 try{
 if(file.size>25000000)throw Error('Kuva on liian suuri. Valitse alle 25 Mt kuva.');
 u=URL.createObjectURL(file);const img=new Image();img.src=u;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('Kuvaa ei voi avata.');
 const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 let blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.78));if(blob?.size>300000)blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.5));if(!blob||blob.size>300000)throw Error('Kuvan pienennys epäonnistui.');
 if(seq!==photoSeq||!db.plants.some(p=>p.id===id))return;await write(id,blob);
 if(photos.has(id))URL.revokeObjectURL(photos.get(id));photos.set(id,URL.createObjectURL(blob));update();if(photoPlant===id&&seq===photoSeq){showPhoto();q('photoStatus').textContent='Kuva tallennettu tähän laitteeseen.';}
 }catch(e){if(seq===photoSeq)q('photoStatus').textContent=e.message||'Kuvan tallennus epäonnistui.';}finally{if(u)URL.revokeObjectURL(u);}
}
for(const id of ['photoCamera','photoFile'])q(id).onchange=e=>choose(e.target.files[0]);
q('photoDelete').onclick=async()=>{if(!photoPlant||!confirm('Poistetaanko kasvin oma kuva tältä laitteelta?'))return;const id=photoPlant;photoSeq++;try{await write(id,null);if(photos.has(id))URL.revokeObjectURL(photos.get(id));photos.delete(id);update();if(photoPlant===id){showPhoto();q('photoStatus').textContent='Kuva poistettu.';}}catch(e){q('photoStatus').textContent=e.message;}};
q('photoDialog').addEventListener('close',()=>{photoSeq++;photoPlant=null;});
window.addEventListener('kasvivahti-change',update);
update();loadPhotos().catch(()=>{});
})();