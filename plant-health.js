(() => {
'use strict';
const symptoms={yellow:'Kellastuvat lehdet',brown:'Ruskeat kärjet tai reunat',wilt:'Nuupahtaminen',spots:'Laikut tai vauriot',stretch:'Pitkät, hontelot versot',web:'Seitti, tahmeus tai näkyvät tuholaiset',rot:'Pehmeä varsi tai paha haju'};
function assess({selected=[],moisture='',humidity=null,light='',radiator=''}={}){
 const has=s=>selected.includes(s),out=[];
 const put=(title,reason,action)=>out.push({title,reason,action});
 if(has('rot')||(moisture==='wet'&&(has('wilt')||has('yellow'))))put('Liikamärkyys tai juurivaurio','Märkyys, nuutuminen tai pehmeneminen voi liittyä juuriongelmaan.','Älä lisää vettä märkään multaan. Tarkista valutus ja tarvittaessa juurten kunto.');
 if(has('web'))put('Mahdolliset tuholaiset','Seitti tai tahmeus voi liittyä useisiin tuholaisiin.','Eristä kasvi, tutki lehtien alapinnat ja tunnista tuholainen ennen torjuntaa.');
 if(moisture==='dry'&&(has('wilt')||has('brown')||has('yellow')))put('Mahdollinen vedenpuute','Kuiva multa yhdessä oireiden kanssa tukee vedenpuutteen mahdollisuutta.','Kastele vain, jos kasvualusta on lajille riittävän kuiva, ja valuta ylimääräinen vesi.');
 if(has('brown'))put('Lehtikärkien kuivuminen tai suolakuormitus','Syitä voivat olla epätasainen kastelu, suolat, kuiva ilma tai kuumuus'+(humidity!==null&&humidity<35?' (kirjattu huoneilma on kuiva)':'')+(radiator==='yes'?' ja patterin lämpö':'')+'.','Tarkista lannoitus, veden laatu, ilmankosteus ja sijainti. Älä kastele märkää multaa.');
 if(has('stretch')||((has('yellow')||has('wilt'))&&light==='low'))put('Mahdollinen valonpuute','Hontelo kasvu tai niukka valo voi liittyä oireisiin.','Siirrä kasvi vähitellen lajille sopivaan valoon.');
 if(has('spots'))put('Lehtivaurio tai tauti','Laikkuja voivat aiheuttaa paahde, kylmyys, tuholaiset tai taudinaiheuttajat.','Tarkista lehtien molemmat puolet ja vaurioiden leviäminen. Eristä kasvi, jos epäilet tartuntaa.');
 if(has('yellow'))put('Lehtien vanheneminen tai muu kasvuhäiriö','Yksittäinen vanha lehti voi kellastua normaalisti. Laaja kellastuminen voi liittyä kasteluun, valoon tai ravinteisiin.','Tarkista, koskeeko oire uusia vai vanhoja lehtiä. Älä lisää lannoitetta ennen syyn selvittämistä.');
 if(has('wilt')&&moisture!=='dry'&&moisture!=='wet')put('Nuutumisen syy epäselvä','Nuutuminen ei yksin kerro vedenpuutteesta.','Tarkista juuripaakun kosteus ja mahdollinen kuumuus tai juurivaurio ennen kastelua.');
 if(!out.length)put('Ei riittävästi tietoa','Oireista ei voi päätellä yksittäistä syytä.','Tarkista multa, valo ja lehtien alapinnat. Seuraa oireiden muuttumista.');
 return out;
}
globalThis.KVHealth={symptoms,assess};
})();