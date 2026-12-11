import {DurableObject} from 'cloudflare:workers';
import webpush from 'web-push';
import {identify} from './identify.js';
import {backup} from './backup.js';
import {helsinki,due} from './schedule.js';
import './care-rules.js';
const C=globalThis.KVCare;
const ORIGIN='https://mekki80.github.io';
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store','Vary':'Origin'};
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{...cors,'Content-Type':'application/json'}});
function safeSubscription(s){
 if(!s||typeof s.endpoint!=='string'||s.endpoint.length>2048||!s.keys)return false;
 try{const u=new URL(s.endpoint);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com','notify.windows.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))&&/^[A-Za-z0-9_-]{80,100}$/.test(s.keys.p256dh)&&/^[A-Za-z0-9_-]{20,30}$/.test(s.keys.auth);}catch{return false;}
}
function clean(p){
 if(!p||typeof p.id!=='string'||p.id.length>120||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Number.isInteger(p.interval)||p.interval<1||p.interval>60)return null;
 if(p.last&&(!/^\d{4}-\d{2}-\d{2}$/.test(p.last)||!Number.isFinite(Date.parse(p.last+'T00:00:00Z'))||p.last>helsinki().date||new Date(p.last+'T00:00:00Z').toISOString().slice(0,10)!==p.last))return null;
 const normalized={id:p.id,name:p.name,last:p.last||'',lastTime:/^\d{2}:\d{2}$/.test(p.lastTime||'')?p.lastTime:'',interval:p.interval,light:['lamp','low','bright','normal'].includes(p.light)?p.light:'normal',radiator:p.radiator==='yes'?'yes':'no',pot:['small','large'].includes(p.pot)?p.pot:'normal',careTasks:C.normalize(p.careTasks,helsinki().date)};
 normalized.learned=globalThis.KVLearning.cleanLearned(normalized,p.learned);normalized.garden=globalThis.KVGarden.clean(p.garden);return normalized;
}
export default {async fetch(req,env){
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==ORIGIN)return json({error:'Origin not allowed'},403);
 if(!env.SETUP_KEY||env.SETUP_KEY.length<24)return json({error:'SETUP_KEY missing'},503);
 if(req.headers.get('Authorization')!=='Bearer '+env.SETUP_KEY)return json({error:'Unauthorized'},401);
 if(new URL(req.url).pathname==='/identify')return identify(req,env,json);
 if(req.method==='POST'&&!['/backup','/backup/delete'].includes(new URL(req.url).pathname)&&Number(req.headers.get('Content-Length')||0)>100000)return json({error:'Too large'},413);
 try{return await env.REMINDERS.get(env.REMINDERS.idFromName('owner')).fetch(req);}catch{return json({error:'Service error'},500);}
}};
export class Reminders extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.store=ctx.storage;}
 async key(){let k=await this.store.get('vapid');if(!k){k=webpush.generateVAPIDKeys();await this.store.put('vapid',k);}return k;}
 async send(state,payload){
  const k=await this.key();
  try{await webpush.sendNotification(state.subscription,JSON.stringify(payload),{TTL:3600,timeout:10000,vapidDetails:{subject:'https://mekki80.github.io/Kasvivahti/',publicKey:k.publicKey,privateKey:k.privateKey}});return true;}
  catch(e){if(e.statusCode===404||e.statusCode===410){await this.store.delete('state');await this.store.deleteAlarm();}return false;}
 }
 async fetch(req){
  const path=new URL(req.url).pathname;
  if(['/backup','/backup/meta','/backup/previous','/backup/delete'].includes(path))return backup(req,this.store,json);
  if(req.method==='GET'&&path==='/key')return json({publicKey:(await this.key()).publicKey});
  if(req.method!=='POST')return json({error:'Not found'},404);
  if(path==='/disable'){await this.store.delete('state');await this.store.deleteAlarm();return json({ok:true});}
  if(path==='/sync'){
   const raw=await req.text();if(raw.length>100000)return json({error:'Too large'},413);
   let data;try{data=JSON.parse(raw);}catch{return json({error:'Invalid JSON'},400);}
   if(!safeSubscription(data.subscription)||!Array.isArray(data.plants)||data.plants.length>200||!Number.isInteger(data.hour)||data.hour<0||data.hour>23)return json({error:'Invalid schedule'},400);
   const plants=data.plants.map(clean);if(plants.some(p=>!p))return json({error:'Invalid plant'},400);
   const old=await this.store.get('state');
   await this.store.put('state',{subscription:data.subscription,hour:data.hour,plants,gardenLocation:globalThis.KVGarden.location(data.gardenLocation),lastSent:old?.lastSent||''});
   if(await this.store.getAlarm()===null)await this.store.setAlarm(Math.floor(Date.now()/3600000)*3600000+3600000);
   return json({ok:true});
  }
  if(path==='/test'){
   const state=await this.store.get('state');if(!state)return json({error:'Not connected'},409);
   const last=await this.store.get('lastTest')||0;if(Date.now()-last<30000)return json({error:'Try later'},429);
   await this.store.put('lastTest',Date.now());
   return await this.send(state,{title:'Kasvivahti – testi',body:'Taustailmoitus toimii. Avaa Kasvivahti napauttamalla.',tag:'kasvivahti-test'})?json({ok:true}):json({error:'Push delivery failed'},502);
  }
  return json({error:'Not found'},404);
 }
 async alarm(){
  const state=await this.store.get('state');if(!state)return;
  // Always schedule the next check before sending. Helsinki DST is evaluated on each check.
  await this.store.setAlarm(Math.floor(Date.now()/3600000)*3600000+3600000);
  const t=helsinki();
  if(t.hour<state.hour||state.lastSent===t.date)return;
  const G=globalThis.KVGarden,active=state.plants.some(p=>G.clean(p.garden)?.active),weather=active&&state.gardenLocation?await G.fetchWeather(state.gardenLocation,t.date):null;
  const plants=due(state.plants,new Date(),weather),other=C.due(state.plants.filter(p=>!G.clean(p.garden)||p.garden.active),t.date),frost=state.plants.filter(p=>G.frost(p,weather,t.date));if(!plants.length&&!other.length&&!frost.length)return;
  const parts=[];
  if(plants.length)parts.push('Tarkista multa: '+plants.slice(0,4).map(p=>p.name).join(', ')+(plants.length>4?' ja muita':'')+'.');
  if(other.length)parts.push('Muu hoito: '+other.slice(0,4).map(x=>x.plant+' – '+x.label).join('; ')+(other.length>4?' ja muita':'')+'.');
  if(frost.length)parts.push('Hallariski: suojaa '+frost.slice(0,4).map(p=>p.name).join(', ')+(frost.length>4?' ja muut herkät kasvit':'')+'.');
  if(await this.send(state,{title:'Kasvivahti – '+(plants.length+other.length+frost.length)+' hoitotarvetta',body:parts.join(' '),tag:'kasvivahti-reminder'})){
   const current=await this.store.get('state');if(current)await this.store.put('state',{...current,lastSent:t.date});
  }
 }
}
