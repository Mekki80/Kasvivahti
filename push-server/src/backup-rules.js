(() => {
'use strict';
const LIMIT=1500000;
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const str=(v,n)=>typeof v==='string'&&v.length<=n;
const day=v=>v===''||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const time=v=>v===''||typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
const optional=(v,check)=>v===undefined||check(v);
const types=['zz','peace','monstera','dracaena','pothos','custom'];
const plantKeys=['id','name','species','type','interval','care','light','radiator','pot','notes','last','lastTime','checked','checkedTime','moisture','libraryId','careTasks','learnEnabled','learnSince','garden','gardenProfile'];
const logKeys=['id','plant','name','action','note','date','time'];
function select(o,keys){return Object.fromEntries(keys.filter(k=>Object.prototype.hasOwnProperty.call(o,k)).map(k=>[k,o[k]]));}
function validate(d){
 if(!obj(d)||d.version!==1||!Array.isArray(d.plants)||d.plants.length>200||!Array.isArray(d.logs)||d.logs.length>15000)return false;
 const ids=new Set();
 for(const p of d.plants){
  if(!obj(p)||!str(p.id,120)||!p.id||ids.has(p.id)||!str(p.name,80)||!p.name.trim()||!str(p.care,5000)||!types.includes(p.type)||!Number.isInteger(p.interval)||p.interval<1||p.interval>60||!optional(p.species,v=>str(v,180))||!optional(p.notes,v=>str(v,12000))||!optional(p.last,day)||!optional(p.checked,day)||!optional(p.lastTime,time)||!optional(p.checkedTime,time))return false;
  ids.add(p.id);
 }
 for(const l of d.logs){if(!obj(l)||!str(l.id,120)||!str(l.plant,120)||!str(l.name,80)||!str(l.action,180)||!day(l.date)||!l.date||!optional(l.time,time)||!optional(l.note,v=>str(v,12000)))return false;}
 return true;
}
function snapshot(d){
 if(!validate(d))throw Error('Kasvitietojen rakenne ei kelpaa pilvitallennukseen. Vie JSON-varmuuskopio.');
 const out={version:1,plants:d.plants.map(p=>select(p,plantKeys)),logs:d.logs.map(l=>select(l,logKeys))};
 if(obj(d.environment)){
 const e=d.environment,l=e.location,r=e.room;out.environment={gardenPushWeather:e.gardenPushWeather===true};
 if(l===null)out.environment.location=null;
 else if(obj(l)&&str(l.name,100)&&Number.isFinite(l.lat)&&Number.isFinite(l.lon)&&l.lat>=59&&l.lat<=71&&l.lon>=19&&l.lon<=32)out.environment.location=select(l,['name','area','lat','lon']);
 if(obj(r))out.environment.room=select(r,['temp','humidity','window','lamp','updated']);
 }
 return out;
}
function decision(current,expected){return (current?.revision??null)===expected;}
globalThis.KVBackup={LIMIT,validate,snapshot,decision};
})();