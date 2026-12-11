(() => {
'use strict';
function tasks(plants,now,waterNext,careNext,frost){
 const out=[];
 for(const p of plants){
  if(p.garden&&!p.garden.active)continue;
  const n=waterNext(p);out.push({id:p.id,name:p.name,kind:'water',label:'Kosteustarkistus',date:n||now,unknown:!n});
  for(const t of careNext(p,now)){if(t.date)out.push({id:p.id,name:p.name,kind:'care',label:t.label,date:t.date});}
  if(frost(p))out.push({id:p.id,name:p.name,kind:'frost',label:'Hallariski – suojaa kasvi',date:now});
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name,'fi')||a.kind.localeCompare(b.kind));
}
function progress(last,days,elapsed,active=true){
 if(!active||!last||!Number.isFinite(days)||days<=0||!Number.isFinite(elapsed))return null;
 return Math.min(100,Math.max(0,Math.round(elapsed/days*100)));
}
globalThis.KVViewRules={tasks,progress};
})();