(() => {
'use strict';
const colors=['#236b43','#438d4b','#73aa53','#a2c77b'];
let artSerial=0;
const leaf=(x,y,r,s,c,shape='oval',stripe=false)=>{
 const paths={oval:'M0 0C-22-9-24-36 0-58C24-36 22-9 0 0Z',heart:'M0 0C-17-20-42-34-29-53C-20-68-5-60 0-48C9-65 28-66 34-48C43-28 15-12 0 0Z',lance:'M0 0C-13-24-13-58 0-88C16-57 14-22 0 0Z',split:'M0 0C-18-3-31-13-37-23Q-23-23-13-15Q-20-30-40-35C-43-42-42-49-39-55Q-22-49-12-33Q-17-52-33-64C-25-72-10-73 0-60Q7-69 19-69C29-66 37-57 39-48Q20-46 12-32Q27-40 42-38C43-30 39-24 34-19Q19-22 10-10Q24-16 29-11C20-4 9 0 0 0Z'};
 return '<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"><path d="'+paths[shape]+'" fill="'+c+'"/><path d="M0 0Q-2-20 0-'+(shape==='lance'?79:50)+'" stroke="#c9dfa5" stroke-width="1.5" opacity=".65" fill="none"/>'+(stripe?'<path d="M0-3Q-7-42 0-85Q-3-41 3-8Z" fill="#e1e9be" opacity=".95"/><path d="M-5-12Q-10-47-1-80" stroke="#e8ebca" stroke-width="2" fill="none"/>':'')+'</g>';
};
const stem=(d,w=3)=>'<path d="'+d+'" stroke="#4d8752" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
const pot=(x=64,y=132)=>'<ellipse cx="'+(x+26)+'" cy="'+(y+28)+'" rx="38" ry="5" fill="#183d28" opacity=".12"/><path d="M'+x+' '+y+'h52l-7 27H'+(x+7)+'Z" fill="#d9b77d"/><path d="M'+(x+36)+' '+y+'h16l-7 27H'+(x+30)+'Z" fill="#bf975d" opacity=".55"/><rect x="'+(x-3)+'" y="'+(y-3)+'" width="58" height="9" rx="4" fill="#eed5a3"/>';
function kind(p){if(!p)return 'custom';if(p.type==='dracaena')return /kirjav|variegat|warneck|lemon|marginat/i.test((p.name||'')+' '+(p.species||''))?'striped':'tall';return ['zz','peace','monstera','pothos'].includes(p.type)?p.type:'custom';}
function draw(k){
 const uid='kvart'+(++artSerial);let v='';
 if(k==='monstera'){
 v=stem('M90 140Q82 91 45 67M90 140Q91 66 101 40M90 140Q112 90 140 71M90 140Q61 110 35 108',4);
 v+=leaf(45,67,-46,.89,colors[1],'split')+leaf(101,48,8,1.02,colors[0],'split')+leaf(140,72,48,.85,colors[1],'split')+leaf(35,108,-75,.65,colors[2],'split')+leaf(118,112,71,.65,colors[2],'split');
 }else if(k==='zz'){
 for(const [x,tilt,scale] of [[70,-1,.88],[90,0,1.05],[112,1,.85]]){
 v+=stem('M90 139Q'+x+' 91 '+(x+tilt*8)+' 35',4);
 for(let i=0;i<5;i++){const y=117-i*16*scale,xx=90+(x-90)*(i+1)/6;v+=leaf(xx,y,-58,.48*scale,colors[(i+1)%3])+leaf(xx+2,y-5,58,.48*scale,colors[i%3]);}
 }
 }else if(k==='peace'){
 v=stem('M90 139Q60 89 42 57M90 139Q110 95 141 75M90 139Q90 62 91 37M90 139Q58 110 40 95M90 139Q115 116 127 95');
 v+=leaf(42,72,-46,1.02,colors[1],'lance')+leaf(132,104,53,.95,colors[0],'lance')+leaf(72,119,-58,.95,colors[2],'lance')+leaf(108,133,22,1.05,colors[1],'lance');
 v+= '<path d="M91 67C59 50 62 23 76 17C105 28 111 47 91 67Z" fill="#fffdf3"/><path d="M91 61L82 31" stroke="#c7b96a" stroke-width="5" stroke-linecap="round"/>';
 }else if(k==='striped'||k==='tall'){
 const tall=k==='tall',y=tall?67:105;
 v+='<path d="M86 139L87 '+y+'L95 '+y+'L98 139Z" fill="#9e8a61"/>';
 if(tall)v+='<path d="M88 96L67 72L72 66L96 91Z" fill="#9e8a61"/>';
 for(const [i,r] of [-82,-62,-42,-20,0,24,46,68,85].entries())v+=leaf(91,y,r,tall?.72:.90,colors[i%4],'lance',!tall);
 if(tall)for(const r of [-76,-43,-15,25,61])v+=leaf(70,76,r,.48,colors[1],'lance');
 }else if(k==='pothos'){
 v=stem('M90 135Q52 72 33 97Q9 123 31 153M90 135Q132 68 150 102Q166 132 151 159M90 135Q87 60 77 43',3);
 for(const [x,y,r,s] of [[50,87,-42,.7],[31,113,-110,.58],[33,151,-130,.48],[125,91,46,.7],[149,124,111,.58],[150,156,135,.45],[82,57,-12,.85],[100,91,40,.64]])v+=leaf(x,y,r,s,colors[(x+y)%3],'heart');
 v+='<path d="M65 39q6-10 14-8l-3 14zm70 32q9-4 12 3l-9 12zM23 104l6 12-10-4z" fill="#d5dd91" opacity=".85"/>';
 }else{
 v=stem('M90 140V55M90 115L48 75M90 104L132 60');
 v+=leaf(48,75,-45,.9,colors[1])+leaf(132,60,45,.9,colors[0])+leaf(90,65,0,1,colors[2]);
 }
 return '<svg viewBox="0 0 180 170" aria-hidden="true" focusable="false"><defs><linearGradient id="'+uid+'-wash" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dcebc2"/><stop offset="1" stop-color="#8fbb72"/></linearGradient><linearGradient id="'+uid+'-pot" x1="0" x2="1"><stop stop-color="#f0d7a3"/><stop offset="1" stop-color="#cba366"/></linearGradient></defs><path d="M15 92C4 48 36 11 80 20C119 3 165 27 165 77C181 120 150 155 100 155C52 169 10 143 15 92Z" fill="url(#'+uid+'-wash)" opacity=".38"/><ellipse cx="92" cy="158" rx="66" ry="7" fill="#466a40" opacity=".09"/>'+v+pot().replace('fill="#d9b77d"','fill="url(#'+uid+'-pot)"')+'</svg>';
}

function welcome(){
 const nested=(k,x,y,w,h)=>draw(k).replace('<svg viewBox=', '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox=');
 return '<svg viewBox="0 0 400 320" aria-hidden="true" focusable="false"><path d="M0 173C31 100 91 117 132 151C181 192 245 65 321 75C368 81 397 108 400 151V306H0Z" fill="#b9dba3" opacity=".24"/><path d="M0 285Q188 270 400 290V320H0Z" fill="#d5bb86" opacity=".22"/><g opacity=".7">'+stem('M378 287Q363 124 389 35',4)+leaf(383,99,-53,1.05,colors[2],'heart')+leaf(380,157,49,1.15,colors[1],'heart')+leaf(383,209,-59,1.13,colors[2],'heart')+'</g>'+nested('pothos',-20,129,178,180)+nested('zz',220,148,174,174)+nested('monstera',65,1,285,286)+'</svg>';
}
function branch(){return '<svg viewBox="0 0 180 120" aria-hidden="true" focusable="false">'+stem('M179 0Q105 41 35 112',3)+leaf(139,28,-135,.92,colors[1],'oval')+leaf(114,46,74,.86,colors[2],'oval')+leaf(83,68,-126,.8,colors[2],'oval')+leaf(55,94,83,.62,colors[0],'oval')+'</svg>';}

globalThis.KVPlantArt={kind,draw,welcome,branch};
})();