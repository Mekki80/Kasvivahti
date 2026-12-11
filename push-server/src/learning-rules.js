(() => {
'use strict';
const DAY=86400000;
const buckets=['winter','spring','summer','autumn'];
const bucket=m=>m>=11||m<=2?'winter':m<=4?'spring':m<=8?'summer':'autumn';
const representative={winter:1,spring:3,summer:6,autumn:9};
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const dayNum=s=>Date.parse(s+'T00:00:00Z')/DAY;
const month=s=>Number(s.slice(5,7));
const stamp=x=>x.date+'T'+(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time||'')?x.time:'00:00');
function base(p,m){
 let f=m>=11||m<=2?1.5:m<=4?1.15:m<=8?1:1.25;
 if(p.light==='lamp')f=1;else if(p.light==='low')f*=1.2;else if(p.light==='bright')f*=.9;
 if(p.radiator==='yes')f*=.8;if(p.pot==='small')f*=.8;if(p.pot==='large')f*=1.15;
 return Math.max(1,Math.round(p.interval*f));
}
const bounds=b=>[Math.max(1,Math.ceil(b*.67)),Math.max(1,Math.floor(b*1.25))];
function cleanLearned(p,v){
 const out={};
 for(const k of buckets){const n=v?.[k],b=base(p,representative[k]),[lo,hi]=bounds(b);if(Number.isInteger(n)&&n>=lo&&n<=hi)out[k]=n;}
 return out;
}
function interval(p,m){const n=cleanLearned(p,p.learned)[bucket(m)];return n??base(p,m);}
function infer(p,logs,today){
 const result={learned:{},counts:{},samples:{}};
 if(p.learnEnabled==='no'||!validDay(today)||!Array.isArray(logs))return result;
 const events=logs.filter(l=>l&&l.plant===p.id&&validDay(l.date)&&l.date<=today&&['Kasteltu','Multa märkä','Multa kostea','Multa riittävän kuiva','Multa vaihdettu / ruukku vaihdettu'].includes(l.action)).sort((a,b)=>stamp(a).localeCompare(stamp(b)));
 // Manual changes to growth conditions and actual repotting invalidate previous drying observations.
 let cutoff=typeof p.learnSince==='string'?p.learnSince:'';
 for(const e of events)if(e.action==='Multa vaihdettu / ruukku vaihdettu'&&stamp(e)>cutoff)cutoff=stamp(e);
 const oldest=dayNum(today)-730;
 const sorted=events.filter(e=>stamp(e)>cutoff&&dayNum(e.date)>=oldest);
 // Use only complete, separate watering cycles, and at most one observation from each.
 let start=null,firstDry=null,lastMoist=null;
 const all=Object.fromEntries(buckets.map(k=>[k,[]]));
 for(const e of sorted){
  if(e.action==='Kasteltu'){
   if(start&&dayNum(e.date)>dayNum(start.date)&&firstDry){
    const k=bucket(month(start.date));
    const same=bucket(month(firstDry.date))===k&&bucket(month(e.date))===k;
    const d=dayNum(firstDry.date)-dayNum(start.date),b=base(p,month(start.date));
    if(same&&d>=1&&d<=90){
     const wet=lastMoist?dayNum(lastMoist.date)-dayNum(start.date):0;
     // A late first dry check is not evidence that the plant stayed wet until that date.
     // Increase only when an actual wet/moist observation establishes a later lower bound.
     const value=d<=b?d:wet>=b?Math.min(d,wet+1):b;
     all[k].push(value);
    }
   }
   // Treat multiple water entries on a single calendar day as a single start.
   start=e;firstDry=null;lastMoist=null;continue;
  }
  if(!start||firstDry||dayNum(e.date)<=dayNum(start.date))continue;
  if(e.action==='Multa riittävän kuiva')firstDry=e;
  else if(e.action==='Multa märkä'||e.action==='Multa kostea')lastMoist=e;
 }
 for(const k of buckets){
  const values=all[k].slice(-8);result.counts[k]=values.length;result.samples[k]=values;
  if(values.length<3)continue;
  const ordered=[...values].sort((a,b)=>a-b),mid=Math.floor(ordered.length/2);
  const median=ordered.length%2?ordered[mid]:(ordered[mid-1]+ordered[mid])/2;
  const b=base(p,representative[k]),[lo,hi]=bounds(b);
  // Blend conservatively with the species/environment baseline.
  const learned=Math.max(lo,Math.min(hi,Math.round((b+median)/2)));
  result.learned[k]=learned;
 }
 return result;
}
globalThis.KVLearning={bucket,base,bounds,cleanLearned,interval,infer};
})();
