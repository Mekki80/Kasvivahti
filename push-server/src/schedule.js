export function helsinki(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
 return {date:parts.year+'-'+parts.month+'-'+parts.day,hour:Number(parts.hour),month:Number(parts.month)};
}
export function interval(p,month){
 let f=month>=11||month<=2?1.5:month<=4?1.15:month<=8?1:1.25;
 if(p.light==='lamp')f=1;else if(p.light==='low')f*=1.2;else if(p.light==='bright')f*=.9;
 if(p.radiator==='yes')f*=.8;if(p.pot==='small')f*=.8;if(p.pot==='large')f*=1.15;
 return Math.max(1,Math.round(p.interval*f));
}
export function next(p,month){
 if(!p.last)return null;
 const d=new Date(p.last+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+interval(p,month));return d.toISOString().slice(0,10);
}
export function due(plants,now=new Date()){const t=helsinki(now);return plants.filter(p=>!p.last||next(p,t.month)<=t.date);}
