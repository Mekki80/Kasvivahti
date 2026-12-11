(() => {
'use strict';
const sites=['container','bed','greenhouse'];
function clean(g){if(!g||!sites.includes(g.site))return null;return {site:g.site,active:g.active===true,sensitive:g.sensitive!==false};}
function location(l){return l&&Number.isFinite(l.lat)&&Number.isFinite(l.lon)&&l.lat>=59&&l.lat<=71&&l.lon>=19&&l.lon<=32?{lat:Math.round(l.lat*1000)/1000,lon:Math.round(l.lon*1000)/1000}:null;}
function forecast(data,date){
 const d=data?.daily,i=d?.time?.indexOf(date)??-1;if(i<0)return null;
 const n=(v)=>Number.isFinite(v)?v:null;
 const max=n(d.temperature_2m_max?.[i]),min=n(d.temperature_2m_min?.[i]),nextMin=n(d.temperature_2m_min?.[i+1]),wind=n(d.wind_speed_10m_max?.[i]),rain=n(d.precipitation_sum?.[i]);
 return {date,max,min,nextMin,wind,rain};
}
function interval(p,weather,date){
 const g=clean(p.garden);if(!g)return null;
 const base=Math.max(1,Math.min(60,Number.isInteger(p.interval)?p.interval:2));
 if(!g.active||weather?.date!==date)return base;
 const heat=Number.isFinite(weather.max)&&weather.max>=25;
 const wind=g.site==='container'&&Number.isFinite(weather.wind)&&weather.wind>=30;
 return heat||wind?Math.max(1,Math.floor(base*.7)):base;
}
function frost(p,w,date){const g=clean(p.garden);return !!(g?.active&&g.sensitive&&w?.date===date&&[w.min,w.nextMin].some(n=>Number.isFinite(n)&&n<=2));}
function due(p,weather,date){const g=clean(p.garden);if(!g||!g.active)return false;if(!p.last)return true;const d=new Date(p.last+'T00:00:00Z');if(!Number.isFinite(d.getTime()))return true;d.setUTCDate(d.getUTCDate()+interval(p,weather,date));return d.toISOString().slice(0,10)<=date;}
async function fetchWeather(l,date,fetcher=fetch){
 const pos=location(l);if(!pos)return null;
 const params=new URLSearchParams({latitude:String(pos.lat),longitude:String(pos.lon),timezone:'Europe/Helsinki',forecast_days:'3',daily:'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max'});
 const a=new AbortController(),timer=setTimeout(()=>a.abort(),9000);
 try{const r=await fetcher('https://api.open-meteo.com/v1/forecast?'+params,{signal:a.signal});if(!r.ok)return null;return forecast(await r.json(),date);}catch{return null;}finally{clearTimeout(timer);}
}
globalThis.KVGarden={clean,location,forecast,interval,frost,due,fetchWeather};
})();