(() => {
'use strict';
const kinds={
 feed:{label:'Lannoitus',done:'Lannoitettu',short:'lannoitus',days:14,min:7,max:365},
 repot:{label:'Ruukku ja multa',done:'Multa vaihdettu / ruukku vaihdettu',short:'mullan tarkistus',days:365,min:30,max:1460},
 clean:{label:'Lehtien puhdistus',done:'Lehdet puhdistettu',short:'lehtien puhdistus',days:30,min:7,max:365},
 pest:{label:'Tuholaistarkistus',done:'Tuholaiset tarkistettu',short:'tuholaistarkistus',days:14,min:3,max:365}
};
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const add=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
function normalize(input,today){
 const result={};
 for(const [id,k] of Object.entries(kinds)){
  const v=input?.[id];if(!v||typeof v!=='object')continue;
  const last=validDate(v.last)&&v.last<=today?v.last:'';
  const days=Number.isInteger(v.days)&&v.days>=k.min&&v.days<=k.max?v.days:k.days;
  result[id]={enabled:v.enabled===true,last,days,...(id==='feed'?{winter:v.winter===true}:{})};
 }
 return result;
}
function next(id,v,today){
 if(!v?.enabled||!validDate(v.last))return null;
 let date=add(v.last,v.days);
 // If overdue outside a task's season, defer to the next suitable season, not next year unnecessarily.
 const pivot=date<today?today:date;
 const month=Number(pivot.slice(5,7)),year=Number(pivot.slice(0,4));
 if(id==='feed'&&!v.winter&&(month<3||month>9))return (month>9?year+1:year)+'-03-01';
 if(id==='repot'&&(month<3||month>5))return (month>5?year+1:year)+'-03-01';
 return date;
}
function due(plants,today){
 const result=[];
 for(const p of plants){for(const [id,v] of Object.entries(normalize(p.careTasks,today))){const n=next(id,v,today);if(n&&n<=today)result.push({plant:p.name,id,label:kinds[id].short,date:n});}}
 return result;
}
globalThis.KVCare={kinds,validDate,normalize,next,due};
})();
