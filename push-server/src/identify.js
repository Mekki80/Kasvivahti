export function results(data){
 return (Array.isArray(data?.results)?data.results:[]).filter(r=>typeof r?.species?.scientificNameWithoutAuthor==='string'&&Number.isFinite(r.score)&&r.score>=0&&r.score<=1).sort((a,b)=>b.score-a.score).slice(0,5).map(r=>({name:r.species.scientificNameWithoutAuthor.slice(0,180),score:r.score,common:(Array.isArray(r.species.commonNames)?r.species.commonNames:[]).filter(s=>typeof s==='string').slice(0,4).map(s=>s.slice(0,100))}));
}
export async function identify(req,env,json,fetcher=fetch){
 if(!env.PLANTNET_API_KEY)return json({error:'Lisää PLANTNET_API_KEY Cloudflare-palvelimen salaisuudeksi.'},503);
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(!/^image\/jpeg(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({error:'Vain JPEG-kuva sallitaan.'},415);
 const limit=2000000;
 if(Number(req.headers.get('Content-Length')||0)>limit)return json({error:'Kuva on liian suuri.'},413);
 if(!req.body)return json({error:'Kuva puuttuu.'},400);
 const reader=req.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return json({error:'Kuva on liian suuri.'},413);}chunks.push(value);}}catch{return json({error:'Kuvan luku epäonnistui.'},400);}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 if(size<100||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return json({error:'Virheellinen JPEG-kuva.'},400);
 const body=new FormData();body.append('images',new Blob([bytes],{type:'image/jpeg'}),'plant.jpg');
 const url=new URL('https://my-api.plantnet.org/v2/identify/all');url.searchParams.set('api-key',env.PLANTNET_API_KEY);url.searchParams.set('lang','fi');
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),25000);
 try{const response=await fetcher(url.toString(),{method:'POST',body,signal:abort.signal,redirect:'manual'});
 if(response.status>=300&&response.status<400)return json({error:'Pl@ntNet palautti uudelleenohjauksen (HTTP '+response.status+'). Kuvaa tai avainta ei lähetetty uudelleen.'},502);
 if(response.status===401||response.status===403)return json({error:'Pl@ntNet hylkäsi API-avaimen (HTTP '+response.status+'). Tarkista PLANTNET_API_KEY Cloudflaressa.'},502);
 if(response.status===404)return json({results:[]});
 if(response.status===429)return json({error:'Tunnistuspalvelun käyttöraja täynnä.'},429);
 if(!response.ok)return json({error:'Pl@ntNet ei pystynyt tunnistamaan kuvaa. HTTP '+response.status+'.'},502);
 return json({results:results(await response.json())});
 }catch(e){const kind=e?.name==='AbortError'||abort.signal.aborted?'aikakatkaisu':e?.name==='SyntaxError'?'virheellinen vastaus':e?.name==='TypeError'?'yhteys- tai yhteensopivuusvirhe':'tuntematon virhe';return json({error:'Pl@ntNet-yhteys epäonnistui: '+kind+' (KV 1.0.1).'},502);}finally{clearTimeout(timer);}
}