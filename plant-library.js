(() => {
'use strict';
const data=window.KV_LIBRARY;
const node=id=>document.getElementById(id);
if(!data){node('libraryCount').textContent='Kasvikirjasto ei latautunut. Kokeile päivittää sivu verkossa.';return;}
const {rows,profiles}=data;
const groups=[...new Set(Object.values(profiles).map(p=>p[6]))].sort((a,b)=>a.localeCompare(b,'fi'));
for(const group of groups){const o=document.createElement('option');o.value=group;o.textContent=group;node('libraryGroup').append(o);}
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fi').trim();
const pet=r=>r.pet==='t'?'Varoitus: voi olla myrkyllinen tai ärsyttävä koiralle/kissalle.':'Lemmikkiturvallisuus tarkistamatta – älä oleta turvalliseksi.';
const care=r=>{const p=profiles[r.group];return p[4]+(r.note?' '+r.note:'');};
const guide=r=>{const p=profiles[r.group];return 'Valo: '+p[1]+'. Lämpö: '+p[2]+'. Ilmankosteus: '+p[3]+'. '+p[5]+' Suomen talvella seuraa valoa ja kuivumista, harkitse kasvivaloa. Kastelu aina todellisen kosteuden mukaan. '+pet(r);};
const commons=r=>'https://commons.wikimedia.org/w/index.php?search='+encodeURIComponent(r.species)+'&title=Special:MediaSearch&type=image';
function show(){
 const q=normalize(node('librarySearch').value),g=node('libraryGroup').value;
 const found=rows.filter(r=>(!g||profiles[r.group][6]===g)&&(!q||normalize(r.name+' '+r.species+' '+r.note).includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'fi'));
 node('libraryCount').textContent=found.length+' / '+rows.length+' kasvia ja lajikeryhmää';
 node('libraryCards').innerHTML=found.map(r=>{const p=profiles[r.group];return '<article class="card lib-card"><div class="lib-top"><div><h3>'+esc(r.name)+'</h3><small>'+esc(r.species)+'</small></div><span class="tag">'+esc(p[6])+'</span></div><div class="rule"><small>KASTELUN EHTO</small><p>'+esc(care(r))+'</p></div><div class="lib-meta"><div><small>Tarkistusväli kesällä</small><p>'+p[0]+' pv</p></div><div><small>Valo</small><p>'+esc(p[1])+'</p></div><div><small>Lämpötila (suuntaa antava)</small><p>'+esc(p[2])+'</p></div><div><small>Ilmankosteus</small><p>'+esc(p[3])+'</p></div></div><details><summary>Lisää hoito-ohjeita ja lemmikkitieto</summary><p class="notice">'+esc(guide(r))+'</p><p class="notice"><a href="https://www.rhs.org.uk/plants/search-results?query='+encodeURIComponent(r.species)+'" target="_blank" rel="noopener">Lajitietojen haku RHS:stä</a></p></details><div class="actions"><button class="primary" data-libadd="'+r.id+'">Lisää kasveihini</button><button data-libphoto="'+r.id+'">Näytä kuva</button></div><div class="lib-photo" id="photo-'+r.id+'"></div></article>';}).join('')||'<p class="empty">Ei hakutuloksia. Voit lisätä oman kasvin.</p>';
}
node('librarySearch').addEventListener('input',show);node('libraryGroup').addEventListener('change',show);
node('libraryCustom').onclick=()=>editor();
const oldType={kv001:'zz',kv002:'peace',kv003:'monstera',kv005:'pothos',kv015:'dracaena',kv016:'dracaena'};
node('libraryCards').addEventListener('click',async e=>{
 const add=e.target.closest('[data-libadd]'),photo=e.target.closest('[data-libphoto]');
 if(add){const r=rows.find(x=>x.id===add.dataset.libadd);if(!r)return;const p=profiles[r.group];const entry=make(oldType[r.id]||'custom',r.name,{species:r.species,interval:p[0],care:care(r),notes:guide(r),libraryId:r.id});db.plants.push(entry);done(r.name+' lisätty omiin kasveihin');document.querySelector('[data-tab="plants"]').click();return;}
 if(!photo)return;
 const r=rows.find(x=>x.id===photo.dataset.libphoto);if(!r)return;const target=node('photo-'+r.id);if(!target)return;
 if(target.dataset.open==='yes'){target.replaceChildren();target.dataset.open='no';photo.textContent='Näytä kuva';return;}
 target.dataset.open='yes';photo.textContent='Piilota kuva';target.textContent='Haetaan lähdekuvaa…';
 const source=document.createElement('a');source.href=commons(r);source.target='_blank';source.rel='noopener';source.textContent='Katso kuvia Wikimedia Commonsissa';
 try {
  const title=r.species.replace(/ spp\.$/,'');
  const params=new URLSearchParams({action:'query',format:'json',origin:'*',redirects:'1',prop:'pageimages',piprop:'name',titles:title});
  const response=await fetch('https://en.wikipedia.org/w/api.php?'+params);if(!response.ok)throw Error();
  const result=await response.json();const page=Object.values(result.query?.pages||{})[0];if(!page?.pageimage)throw Error();
  const metaParams=new URLSearchParams({action:'query',format:'json',origin:'*',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'400',titles:'File:'+page.pageimage});
  const mr=await fetch('https://commons.wikimedia.org/w/api.php?'+metaParams);if(!mr.ok)throw Error();const mj=await mr.json();const info=Object.values(mj.query?.pages||{})[0]?.imageinfo?.[0];
  const m=info?.extmetadata||{};if(!info?.thumburl||!info.descriptionurl||!m.LicenseShortName?.value||!m.Artist?.value)throw Error();
  if(target.dataset.open!=='yes'||!target.isConnected)return;
  const img=document.createElement('img');img.src=info.thumburl;img.alt=r.name+' – Wikimedia-lähdekuva';img.loading='lazy';
  const credit=document.createElement('a');credit.href=info.descriptionurl;credit.target='_blank';credit.rel='noopener';
  const artist=new DOMParser().parseFromString(m.Artist.value,'text/html').body.textContent;
  credit.textContent='Kuva: '+artist+' · '+m.LicenseShortName.value+' · lähde ja lisenssi';
  img.onerror=()=>{img.remove();credit.remove();};target.replaceChildren(img,credit,source);
 }catch{if(target.dataset.open==='yes'&&target.isConnected){target.textContent='Kuvaa ei saatu ladattua. ';target.append(source);}}
});
show();
})();