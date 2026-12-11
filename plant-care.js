(() => {
'use strict';
const C=globalThis.KVCare;if(!C){document.getElementById('careSummary').textContent='Hoitokalenteri ei latautunut. Päivitä sivu verkossa.';return;}
const q=id=>document.getElementById(id);
let chosen=null,settings=null;
function defaults(p,id){
 const k=C.kinds[id],group=window.KV_LIBRARY?.rows.find(r=>r.id===p.libraryId)?.group;
 const slow=['dry','succ','cactus','orchid','epi'].includes(group)||['zz','dracaena'].includes(p.type);
 const days=id==='feed'&&slow?28:id==='repot'&&slow?730:k.days;
 return {enabled:false,last:'',days,...(id==='feed'?{winter:false}:{})};
}
function get(p,id){return C.normalize(p.careTasks,today())[id]||defaults(p,id);}
function set(p,id,v){p.careTasks={...C.normalize(p.careTasks,today()),[id]:v};}
const hints={
 feed:'Lannoita vain, kun kasvi kasvaa aktiivisesti ja tarvitsee ravinteita. Noudata pakkauksen ohjetta. Älä lannoita kuivaa tai stressaantunutta kasvia; huomioi myös tuoreessa mullassa olevat ravinteet. Jos kastelet samalla, kirjaa kastelu erikseen.',
 repot:'Tarkista juurten tila, veden läpäisy ja ruukun koko. Vaihda multa tai ruukku vain tarvittaessa, mieluiten keväällä. Käytä lajille sopivaa kasvualustaa. Tarkistus ei merkitse mullanvaihtoa.',
 clean:'Poista pöly tarpeen mukaan pehmeällä kostealla liinalla; karvaisille lehdille sopii pehmeä kuiva sivellin. Älä hankaa herkkiä lehtiä.',
 pest:'Tutki lehtien alapinnat, versot, lehtihangat ja mullan pinta. Eristä kasvi tarvittaessa ja tunnista tuholainen ennen torjuntaa.'
};
function show(){
 const now=today(),due=C.due(db.plants,now);
 q('careSummary').textContent=due.length?due.length+' muuta hoitotoimea tarkistettavana':'Ei erääntyneitä muita hoitotoimia';
 q('careCards').innerHTML=db.plants.map(p=>'<article class="card care-card"><h2>'+esc(p.name)+'</h2>'+Object.entries(C.kinds).map(([id,k])=>{
  const v=get(p,id),n=C.next(id,v,now),late=n&&n<=now;
  let tag=!v.enabled?'Ei muistutusta':!v.last?'Kirjaa hoitopäivä':late?'Tarkista nyt':'Seuraava '+pretty(n);
  return '<div class="care-task"><div class="top"><h3>'+esc(k.label)+'</h3><span class="tag '+(late?'due':'')+'">'+esc(tag)+'</span></div><small>Viimeksi: '+esc(v.last?pretty(v.last):'Ei kirjattu')+' · väli '+v.days+' pv</small><details><summary>Hoito-ohje</summary><p class="notice">'+esc(hints[id])+'</p></details><div class="actions"><button class="primary" data-care-now="'+id+'" data-plant="'+esc(p.id)+'">'+(id==='feed'?'Lannoitin juuri':id==='clean'?'Puhdistin juuri':id==='pest'?'Tarkistin juuri':'Kirjaa tarkistus')+'</button><button data-care-past="'+id+'" data-plant="'+esc(p.id)+'">Aiempi hoito</button><button data-care-settings="'+id+'" data-plant="'+esc(p.id)+'">Asetukset</button></div></div>';
 }).join('')+'</article>').join('')||'<p class="empty">Lisää ensin kasvi.</p>';
}
function record(p,id,day,time,note='',repotAction='review'){
 const v=get(p,id),k=C.kinds[id];
 if(!v.last||day>=v.last)set(p,id,{...v,enabled:v.last?v.enabled:true,last:day});
 const action=id==='repot'&&repotAction!=='repotted'?'Ruukku ja multa tarkistettu':k.done;
 log(p,action,note,day,time);done(p.name+' – '+action);show();
}
function openRecord(p,id,isNow){
 chosen={plant:p.id,id};const f=q('careForm');f.reset();
 q('careTitle').textContent=p.name+' – '+C.kinds[id].label;
 q('careHint').textContent=hints[id]+(get(p,id).last?'':' Ensimmäinen merkintä ottaa hoitomuistutuksen käyttöön.');
 f.elements.day.max=today();f.elements.day.value=today();f.elements.time.value=isNow?clock():'';
 q('careRepotChoice').classList.toggle('hide',id!=='repot');q('careError').textContent='';q('careDialog').showModal();
}
q('careCards').addEventListener('click',e=>{
 const b=e.target.closest('button[data-plant]');if(!b)return;
 const p=db.plants.find(x=>x.id===b.dataset.plant);if(!p)return;
 const id=b.dataset.careNow||b.dataset.carePast||b.dataset.careSettings;if(!C.kinds[id])return;
 if(b.dataset.careSettings){settings={plant:p.id,id};const f=q('careSettingsForm'),v=get(p,id),k=C.kinds[id];q('careSettingsTitle').textContent=p.name+' – '+k.label;
 f.elements.enabled.value=v.enabled?'yes':'no';f.elements.days.min=k.min;f.elements.days.max=k.max;f.elements.days.value=v.days;f.elements.winter.value=v.winter?'yes':'no';q('careWinter').classList.toggle('hide',id!=='feed');q('careSettingsHint').textContent=hints[id]+' Muistutus alkaa kirjatusta hoitopäivästä; ilman päivää ei lähetetä automaattista ilmoitusta.';q('careSettings').showModal();return;}
 if(b.dataset.careNow&&id!=='repot'){record(p,id,today(),clock());return;}
 openRecord(p,id,!!b.dataset.careNow);
});
q('careForm').addEventListener('submit',e=>{
 e.preventDefault();const p=db.plants.find(x=>x.id===chosen?.plant);if(!p)return;const f=new FormData(e.target),day=f.get('day'),time=f.get('time')||'';
 if(!C.validDate(day)||day>today()||(day===today()&&time&&time>clock())){q('careError').textContent='Hoitotoimi ei voi olla tulevaisuudessa.';return;}
 q('careDialog').close();record(p,chosen.id,day,time,f.get('note')||'',f.get('repotAction'));
});
q('careSettingsForm').addEventListener('submit',e=>{
 e.preventDefault();const p=db.plants.find(x=>x.id===settings?.plant);if(!p)return;
 const f=new FormData(e.target),id=settings.id,k=C.kinds[id],days=Number(f.get('days'));if(!Number.isInteger(days)||days<k.min||days>k.max)return;
 set(p,id,{...get(p,id),enabled:f.get('enabled')==='yes',days,...(id==='feed'?{winter:f.get('winter')==='yes'}:{})});
 q('careSettings').close();done('Hoitomuistutus tallennettu');show();
});
document.querySelector('[data-tab="care"]').addEventListener('click',show);
window.addEventListener('kasvivahti-change',()=>{if(!q('care').classList.contains('hide'))show();});
window.addEventListener('focus',()=>{if(!q('care').classList.contains('hide'))show();});
show();
})();