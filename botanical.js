(() => {
'use strict';
const q=id=>document.getElementById(id);
let chosenPlant=null,detailTab='care',topic='',query='';
const icons={"home":"<path d=\"m3 10 9-7 9 7v10h-6v-6H9v6H3z\"/>","plant":"<path d=\"M12 21v-9M12 15C3 15 3 6 3 6c8 0 9 3 9 9Zm0-3c0-7 5-9 9-9 0 6-3 9-9 9Z\"/>","book":"<path d=\"M12 6v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z\"/>","more":"<circle cx=\"5\" cy=\"12\" r=\"1.5\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\"/><circle cx=\"19\" cy=\"12\" r=\"1.5\"/>","drop":"<path d=\"M12 3C9 8 5 12 5 15a7 7 0 0 0 14 0c0-3-4-7-7-12Z\"/><path d=\"M8 15c0 2 1 3 3 4\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/>","pot":"<path d=\"M4 5h16v4H4zM6 9l2 12h8l2-12\"/>","bell":"<path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9M10 21h4\"/>"};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
function botanical(kind){
 const leaf=(x,y,r,s=1,c='#4f9452')=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><path d="M0 0C-25-10-33-35-9-55C17-54 32-27 0 0Z" fill="'+c+'"/><path d="M0 0Q-5-25-9-47" fill="none" stroke="#d4e5ac" stroke-width="1.5" opacity=".7"/></g>';
 let leaves='';
 if(kind==='monstera'||kind==='pothos')leaves=leaf(52,70,-55,1.05)+leaf(85,67,46,1.15,'#2d7844')+leaf(70,50,5,1.15,'#367d43')+leaf(92,88,85,.8,'#75a75b')+leaf(48,88,-83,.7,'#75a75b');
 else if(kind==='dracaena')leaves=[-75,-52,-28,0,29,55,80].map((r,i)=>leaf(70,90,r,.85,i%2?'#91b86b':'#397c49')).join('');
 else if(kind==='zz')leaves=[[-38,54,78],[-53,61,62],[-64,66,46],[36,85,78],[53,79,61],[60,74,43]].map(([r,x,y],i)=>leaf(x,y,r,.55,i%2?'#75a75b':'#367d43')).join('');
 else leaves=leaf(50,85,-57,.9)+leaf(80,85,54,.9,'#367d43')+leaf(67,66,-15,1.05,'#75a75b')+leaf(90,95,85,.65,'#82ad61');
 return '<svg viewBox="0 0 140 140" aria-hidden="true"><path d="M16 73C9 34 39 13 74 16c37-11 60 18 54 53 7 36-32 58-66 53C27 122 9 105 16 73" fill="#b9dba3" opacity=".45"/><path d="M70 111V43M70 99 40 65M70 98 99 63" stroke="#367d43" stroke-width="3" fill="none" stroke-linecap="round"/>'+leaves+(kind==='peace'?'<path d="M67 52C38 38 44 17 58 13c20 13 23 25 9 39" fill="#fffdf1"/><path d="M67 49 61 24" stroke="#b6ae57" stroke-width="4" stroke-linecap="round"/>':'')+'<path d="M43 101h54l-7 27H50Z" fill="#d9bd82"/><rect x="40" y="97" width="60" height="9" rx="4" fill="#efdbab"/></svg>';
}
function art(id){return '<div class="kv-no-photo" aria-hidden="true">'+(globalThis.KVPlantArt?KVPlantArt.draw(KVPlantArt.kind(db.plants.find(x=>x.id===id))):botanical(db.plants.find(x=>x.id===id)?.type))+'</div>';}
function refresh(){
 if(chosenPlant&&!db.plants.some(p=>p.id===chosenPlant))chosenPlant=null;
 const detail=!!chosenPlant;
 q('plantListHead').classList.toggle('hide',detail);q('plantOverview').classList.toggle('hide',detail);q('plantDetailHead').classList.toggle('hide',!detail);q('cards').classList.toggle('hide',!detail);
 for(const c of document.querySelectorAll('[data-plant-card]')){
  const active=detail&&c.dataset.plantCard===chosenPlant;c.classList.toggle('selected-plant',active);if(!active)continue;
  const p=db.plants.find(x=>x.id===chosenPlant);if(!p)continue;
  for(const x of c.querySelectorAll('[data-detail-tab]'))x.setAttribute('aria-pressed',String(x.dataset.detailTab===detailTab));
  for(const x of c.querySelectorAll('[data-detail-panel]'))x.classList.toggle('hide',x.dataset.detailPanel!==detailTab);
  for(const x of c.querySelectorAll('[data-detail-icon]'))x.innerHTML=icon(x.dataset.detailIcon);
  const C=globalThis.KVCare,now=today(),schedule=c.querySelector('[data-plant-schedule]'),history=c.querySelector('[data-plant-history]');
  if(schedule){const list=C&&!(p.garden&&!p.garden.active)?Object.entries(C.normalize(p.careTasks,now)).filter(([id,v])=>v.enabled).map(([id,v])=>({name:C.kinds[id].label,date:C.next(id,v,now)})):[];schedule.innerHTML='<h4>Muut hoitomuistutukset</h4>'+(list.length?list.map(x=>'<div class="detail-event"><strong>'+esc(x.name)+'</strong><small>'+esc(x.date?pretty(x.date):'Kirjaa ensimmäinen hoitopäivä')+'</small></div>').join(''):'<p class="notice">Ei käytössä olevia muita muistutuksia.</p>');}
  if(history){const logs=db.logs.filter(l=>l.plant===p.id).sort((a,b)=>eventKey(b.date,b.time).localeCompare(eventKey(a.date,a.time)));history.innerHTML='<h4>Hoitohistoria ('+logs.length+')</h4>'+(logs.length?logs.slice(0,30).map(l=>'<div class="detail-event"><strong>'+esc(l.action)+'</strong><small>'+esc(prettyEvent(l.date,l.time))+'</small>'+(l.note?'<p>'+esc(l.note)+'</p>':'')+'</div>').join(''):'<p class="notice">Ei vielä hoitomerkintöjä.</p>')+(logs.length>30?'<button data-go="history">Koko hoitohistoria</button>':'');}
 }
 q('homeDayPanel').classList.toggle('hide',!q('homeTasks').querySelector('.kv-task'));
}
globalThis.KVBotanical={art,refresh,openPlant(id){chosenPlant=id;detailTab='care';refresh();}};
q('cards').addEventListener('click',e=>{const x=e.target.closest('button[data-detail-tab]');if(!x||!['care','schedule','notes'].includes(x.dataset.detailTab))return;detailTab=x.dataset.detailTab;refresh();});
q('plantBack').onclick=()=>{chosenPlant=null;refresh();window.scrollTo(0,0);};q('homeAdd').onclick=()=>editor();
const more=q('moreNav'),toggle=q('moreToggle');toggle.onclick=()=>{more.open=!more.open;toggle.setAttribute('aria-expanded',String(more.open));};more.addEventListener('toggle',()=>toggle.setAttribute('aria-expanded',String(more.open)));
document.addEventListener('click',e=>{if(more.open&&!e.target.closest('.botanical-nav'))more.open=false;});
document.querySelector('[data-tab="plants"]').addEventListener('click',()=>{chosenPlant=null;refresh();});
const topics=[['water','Kastelu','drop'],['light','Valo','sun'],['feed','Lannoitus','plant'],['soil','Multa','pot']];
const articles=[
 ['water','Miten oikein kastelen?','Vältä yli- ja alikastelua.','Tarkista kasvualustan kosteus ennen kastelua. Kuivuutta sietävät kasvit tarvitsevat pidemmän kuivahtamisen kuin kosteutta suosivat lajit. Kastele tarvittaessa perusteellisesti ja valuta ylimääräinen vesi.'],
 ['light','Valon merkitys kasveille','Näin löydät sopivan paikan.','Valitse lajille sopiva valo. Useimmat trooppiset viherkasvit viihtyvät kirkkaassa hajavalossa. Totuta kasvi asteittain voimakkaampaan aurinkoon ja huomioi Suomen pimeä talvi.'],
 ['feed','Lannoitus – milloin ja miten?','Pidä kasvisi kasvukunnossa.','Lannoita aktiivisesti kasvavaa kasvia pakkauksen annostuksella. Älä lannoita kuivaa tai stressaantunutta kasvia. Talvella tarve usein vähenee, ellei kasvi kasva aktiivisesti lisävalossa.'],
 ['soil','Milloin multa vaihdetaan?','Tarkista juuret ja ruukun koko.','Vaihda multa tai ruukku tarpeen mukaan, mielellään keväällä. Valitse lajille sopiva ilmava kasvualusta ja reiällinen ruukku. Vältä tarpeettoman suurta ruukkua.'],
 ['water','Mitä ruskeat lehtikärjet kertovat?','Kosteus, suolat ja kasvupaikka.','Ruskeilla lehtikärjillä voi olla useita syitä. Tarkista mullan todellinen kosteus, patterin läheisyys ja lannoitus. Älä lisää vettä pelkän oireen perusteella.']
];
function guidesShow(){
 q('guideTopics').innerHTML=topics.map(([id,n,k])=>'<button data-guide-topic="'+id+'" aria-pressed="'+(topic===id)+'">'+icon(k)+esc(n)+'</button>').join('');
 q('guideArticles').innerHTML=articles.filter(a=>(!topic||a[0]===topic)&&(!query||a.join(' ').toLocaleLowerCase('fi').includes(query))).map(a=>'<details class="guide-article"><summary><span><strong>'+esc(a[1])+'</strong><small>'+esc(a[2])+'</small></span>'+icon(topics.find(t=>t[0]===a[0])[2])+'</summary><p>'+esc(a[3])+'</p></details>').join('')||'<p class="notice">Ei hakutuloksia. Kokeile toista hakusanaa.</p>';
}
q('guideTopics').onclick=e=>{const b=e.target.closest('[data-guide-topic]');if(!b)return;topic=topic===b.dataset.guideTopic?'':b.dataset.guideTopic;guidesShow();};
q('guideSearch').oninput=e=>{query=e.target.value.toLocaleLowerCase('fi').trim();topic='';guidesShow();};
function theme(t){if(!['auto','light','dark'].includes(t))t='auto';if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;try{localStorage.setItem('kasvivahti-theme',t);}catch{}q('themeSelect').value=t;const dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches;document.querySelector('meta[name=theme-color]').content=dark?'#14221b':'#f8f8ef';}
let pref='auto';try{pref=localStorage.getItem('kasvivahti-theme')||'auto';}catch{}theme(pref);q('themeSelect').onchange=e=>theme(e.target.value);
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',()=>theme(q('themeSelect').value));
q('welcomeArt').innerHTML=globalThis.KVPlantArt?.welcome()||botanical('monstera');
q('welcomeCorner').innerHTML=globalThis.KVPlantArt?.branch()||'';
q('homeBranch').innerHTML=globalThis.KVPlantArt?.branch()||'';
q('welcomeTheme').onclick=()=>{const t=q('themeSelect').value,dark=t==='dark'||t==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches;theme(dark?'light':'dark');};q('showWelcome').onclick=()=>q('welcomeDialog').showModal();q('welcomeStart').onclick=()=>{try{localStorage.setItem('kasvivahti-welcome-v16','1');}catch{}q('welcomeDialog').close();document.querySelector('[data-tab="home"]').click();};
q('welcomeDialog').addEventListener('close',()=>{try{localStorage.setItem('kasvivahti-welcome-v16','1');}catch{}});
try{if(!localStorage.getItem('kasvivahti-welcome-v16'))q('welcomeDialog').showModal();}catch{}
guidesShow();globalThis.KVUI?.render();refresh();
})();