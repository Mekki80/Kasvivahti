(() => {
'use strict';
const rad=Math.PI/180;
function daylight(lat,day){
 if(!Number.isFinite(lat)||lat< -90||lat>90||!/^\d{4}-\d{2}-\d{2}$/.test(day))return null;
 const dt=new Date(day+'T12:00:00Z');if(!Number.isFinite(dt.getTime()))return null;
 const start=Date.UTC(dt.getUTCFullYear(),0,1),n=(dt.getTime()-start)/86400000;
 const g=2*Math.PI/365*(n-0.5);
 const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
 const v=(Math.cos(90.833*rad)-Math.sin(lat*rad)*Math.sin(dec))/(Math.cos(lat*rad)*Math.cos(dec));
 return v>=1?0:v<=-1?86400:Math.acos(v)*86400/Math.PI;
}
function duration(s){if(!Number.isFinite(s))return 'Ei tietoa';const m=Math.round(Math.max(0,Math.min(86400,s))/60);return Math.floor(m/60)+' h '+(m%60)+' min';}
function tips({daylight:dl,sunshine,minimum,maximum,temp,humidity,window:win,lamp}){
 const out=[];
 if(Number.isFinite(dl)&&dl<8*3600)out.push('Luonnonvaloa on niukasti. Siirrä valoa tarvitsevat kasvit lähemmäs valoisaa ikkunaa tai harkitse kasvivaloa; älä oleta kasvun jatkuvan kesätahtia.');
 if(Number.isFinite(dl)&&dl>=16*3600)out.push('Pitkä päivä tukee kasvua. Tarkista erityisesti valoisien ikkunoiden kasvit, mutta kastele vasta mullan kuivuttua lajille sopivasti.');
 if(Number.isFinite(sunshine)&&sunshine<2*3600)out.push('Ennusteessa on vähän suoraa auringonpaistetta. Hajavaloa voi silti olla; ikkunan suunta ja esteet vaikuttavat todelliseen valoon.');
 if(Number.isFinite(minimum)&&minimum<0)out.push('Ulkona on pakkasriski. Suojaa kasvit kylmältä ikkunavedolta ja vältä tuuletuksessa jäähdyttämästä lehtiä.');
 if(Number.isFinite(maximum)&&maximum>=25)out.push('Lämmin sää voi kuumentaa ikkunanvierustaa. Tarkista huoneen todellinen lämpö ja suojaa herkät lehdet paahteelta.');
 if(Number.isFinite(temp)&&temp<15)out.push('Kirjattu huonelämpö on viileä monille trooppisille kasveille. Tarkista lajikohtainen alaraja ja vältä märkää kylmää multaa.');
 if(Number.isFinite(temp)&&temp>=27)out.push('Kirjattu huonelämpö on korkea. Seuraa kuivumista ja vältä kuumaa patterivirtaa.');
 if(Number.isFinite(humidity)&&humidity<35)out.push('Kirjattu sisäilma on kuiva. Kosteutta suosivat kasvit voivat hyötyä sopivasta ilmankosteudesta; älä korvaa kuivaa ilmaa liikakastelulla.');
 if(Number.isFinite(humidity)&&humidity>65)out.push('Kirjattu sisäilma on kostea. Huolehdi ilmanvaihdosta ja vältä lehtien jatkuvaa märkyyttä.');
 if(win==='north')out.push('Pohjoisikkuna saa yleensä vähemmän suoraa valoa; talvella kasvivalo voi auttaa.');
 if(win==='south'||win==='west')out.push('Etelä- tai länsi-ikkunassa voi olla voimakas paahde. Tarkista kasvin paikka etenkin keväällä ja kesällä.');
 if(Number.isFinite(lamp)&&lamp>0)out.push('Kasvivalo on kirjattu '+lamp+' h/päivä. Valon voimakkuus, etäisyys ja lajikohtainen tarve ratkaisevat; pelkkä tuntimäärä ei mittaa valonsaantia.');
 return out.length?out:['Seuraa kasvin kasvua, mullan todellista kosteutta ja huoneen olosuhteita.'];
}
globalThis.KVEnvironment={daylight,duration,tips};
})();
