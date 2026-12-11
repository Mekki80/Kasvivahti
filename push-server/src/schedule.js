import './learning-rules.js';
import './garden-rules.js';
export function helsinki(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
 return {date:parts.year+'-'+parts.month+'-'+parts.day,hour:Number(parts.hour),month:Number(parts.month)};
}
export function interval(p,month){return globalThis.KVLearning.interval(p,month);}
export function next(p,month){
 if(!p.last)return null;
 const d=new Date(p.last+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+interval(p,month));return d.toISOString().slice(0,10);
}
export function due(plants,now=new Date(),weather=null){const t=helsinki(now),G=globalThis.KVGarden;return plants.filter(p=>G.clean(p.garden)?G.due(p,weather,t.date):!p.last||next(p,t.month)<=t.date);}
