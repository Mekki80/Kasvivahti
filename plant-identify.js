(() => {
'use strict';
const q=id=>document.getElementById(id);
let photo=null,preview=null,seq=0,running=false;
const status=s=>q('idStatus').textContent=s;
function clear(){seq++;photo=null;if(preview)URL.revokeObjectURL(preview);preview=null;q('idPreview').removeAttribute('src');q('idPreview').classList.add('hide');q('idResults').replaceChildren();q('idRun').disabled=true;q('idCamera').value='';q('idFile').value='';status('Valitse kuva.');}
async function prepare(file){
 if(!file)return;const id=++seq;photo=null;q('idRun').disabled=true;q('idResults').replaceChildren();status('Valmistellaan kuvaa…');let url=null;
 try{
 if(file.size>25000000)throw Error('Kuva on yli 25 Mt. Valitse pienempi kuva.');
 url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();
 if(!img.naturalWidth||!img.naturalHeight)throw Error('Kuvaa ei voi avata.');
 const factor=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.84));
 if(!blob||blob.size>2000000)throw Error('Kuvan pienennys epäonnistui.');
 if(id!==seq)return;if(preview)URL.revokeObjectURL(preview);photo=blob;preview=URL.createObjectURL(blob);q('idPreview').src=preview;q('idPreview').classList.remove('hide');q('idRun').disabled=running;status('Kuva valmis tunnistettavaksi.');
 }catch(e){if(id===seq){if(preview)URL.revokeObjectURL(preview);preview=null;q('idPreview').removeAttribute('src');q('idPreview').classList.add('hide');status(e.message||'Kuvaa ei voitu avata.');}}finally{if(url)URL.revokeObjectURL(url);}
}
for(const id of ['idCamera','idFile'])q(id).onchange=e=>prepare(e.target.files[0]);
q('idClear').onclick=clear;
function connection(){
 let cfg;try{cfg=JSON.parse(localStorage.getItem('kasvivahti-push-v1'));}catch{}
 if(!cfg?.url||typeof cfg.key!=='string'||cfg.key.length<24)throw Error('Yhdistä ensin oma ilmoituspalvelu Asetuksissa.');
 const u=new URL(cfg.url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)throw Error('Palvelimen osoite ei kelpaa.');
 return {url:u.origin,key:cfg.key};
}
function displayName(item){
 const normalized=s=>String(s||'').trim().toLowerCase();
 const scientific=normalized(item.name);
 const row=window.KV_LIBRARY?.rows?.find(r=>normalized(r.species)===scientific);
 const common=(Array.isArray(item.common)?item.common:[]).find(s=>typeof s==='string'&&s.trim());
 return row?.name||common||item.name;
}
q('idRun').onclick=async()=>{
 if(!photo||running)return;const id=seq;running=true;q('idRun').disabled=true;status('Lähetetään kuva tunnistuspalveluun…');
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),35000);
 try{
 const c=connection(),r=await fetch(c.url+'/identify',{method:'POST',headers:{Authorization:'Bearer '+c.key,'Content-Type':'image/jpeg'},body:photo,signal:abort.signal});
 if(r.status===401)throw Error('Tarkista ilmoituspalvelun avain Asetuksissa.');
 if(r.status===404)throw Error('Tarkista, että Cloudflare Worker on päivitetty versioon 1.0.');
 const data=await r.json();if(!r.ok)throw Error(data.error||'Tunnistus epäonnistui.');
 if(id!==seq)return;const rows=Array.isArray(data.results)?data.results:[];q('idResults').replaceChildren();
 if(!rows.length){status('Ei riittävän hyvää lajiosumaa. Kokeile kuvaa lehdestä tai kukasta.');return;}
 status('Mahdolliset lajit. Vertaa ehdotuksia kasviin ennen valintaa.');
 for(const item of rows){
 const card=document.createElement('div');card.className='id-result';
 const title=document.createElement('strong');title.textContent=displayName(item);
 const score=document.createElement('p');score.textContent='Mallin osumapisteet: '+Math.round(item.score*100)+' % (ei varmuustakuu).';
 const common=document.createElement('small');common.textContent=item.name;common.style.display='block';common.style.marginTop='4px';
 const b=document.createElement('button');b.type='button';b.textContent='Etsi kasvikirjastosta';
 b.onclick=()=>{document.querySelector('[data-tab="library"]').click();q('libraryGroup').value='';q('librarySearch').value=item.name;q('librarySearch').dispatchEvent(new Event('input'));};
 const custom=document.createElement('button');custom.type='button';custom.textContent='Lisää omana kasvina';
 custom.onclick=()=>{editor();const f=q('editform');f.elements.name.value=String(displayName(item)).slice(0,80);f.elements.species.value=String(item.name).slice(0,100);};
 const a=document.createElement('div');a.className='actions';a.append(b,custom);card.append(title,common,score,a);q('idResults').append(card);
 }
 }catch(e){if(id===seq)status(e.name==='AbortError'?'Tunnistus aikakatkaistiin. Kokeile uudelleen.':e.message||'Tunnistus epäonnistui.');}
 finally{clearTimeout(timer);running=false;q('idRun').disabled=!photo;}
};
const H=globalThis.KVHealth;if(!H)return;
for(const [id,label] of Object.entries(H.symptoms)){const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.name='symptom';c.value=id;l.append(c,document.createTextNode(label));q('healthSymptoms').append(l);}
function plants(){const s=q('healthPlant'),selected=s.value;s.replaceChildren(new Option('Muu kasvi / ei tiedossa',''));for(const p of db.plants)s.add(new Option(p.name,p.id));if([...s.options].some(o=>o.value===selected))s.value=selected;}
document.querySelector('[data-tab="identify"]').addEventListener('click',plants);
q('healthForm').onsubmit=e=>{
 e.preventDefault();const p=db.plants.find(x=>x.id===q('healthPlant').value),selected=[...q('healthSymptoms').querySelectorAll('input:checked')].map(x=>x.value),moisture=q('healthMoisture').value;
 const raw=db.environment?.room?.humidity;const humidity=typeof raw==='number'&&Number.isFinite(raw)?raw:null;
 const results=H.assess({selected,moisture,humidity,light:p?.light,radiator:p?.radiator});
 const target=q('healthResults');target.replaceChildren();if(p){const context=document.createElement('p');context.className='notice';context.textContent='Kasvi: '+p.name+' · viimeisin kirjattu kastelu: '+pretty(p.last)+' · kastelun ehto: '+p.care;target.append(context);}
 for(const r of results){const c=document.createElement('div');c.className='health-result';const t=document.createElement('h3');t.textContent=r.title;const d=document.createElement('p');d.textContent=r.reason;const a=document.createElement('p');a.textContent=r.action;c.append(t,d,a);target.append(c);}
};
plants();
})();