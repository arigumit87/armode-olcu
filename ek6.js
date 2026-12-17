/* ARMODE Ölçü ek özellikler: köşe kör kapama, gizli çekmece ölçüleri, gövde/kapak rengi,
   2-Nokta perspektif, sahne renderları (ücretsiz AI). index.html'deki genel fonksiyonları çalışırken kullanır. */
(function(){
'use strict';
var A={};
function yenile(){try{if(window.MP&&MP.ciz)MP.ciz()}catch(x){}}
function oku(k){try{return localStorage.getItem(k)}catch(x){return null}}
function yaz(k,v){try{localStorage.setItem(k,v);return true}catch(x){return false}}

/* ---- gövde / kapak rengi ---- */
A.RAL=10;A.DOKU=11;
A.renk=function(it,alan){var i=alan==='g'?it.grenk:it.renk;if(i==null||!MRENKLER[i])return null;
  return i===A.RAL?((alan==='g'?it.goz:it.oz)||MRENKLER[i][1]):MRENKLER[i][1]};
A.takim=function(it){return takimGovde(Object.assign({},it,{renk:null}))};
A.renkAd=function(it,alan){var i=alan==='g'?it.grenk:it.renk;if(i==null||!MRENKLER[i])return TAKIMLAR[TKI][0];
  if(i===A.RAL){var k=alan==='g'?it.gozAd:it.ozAd;return 'Özel RAL'+(k?' '+k:'')}
  return MRENKLER[i][0]};
A.dokuSrc=function(){return oku('armode-doku')};
/* Baza · Taç · Kalınlaştırma · düz tabla ayrı renk grubu (prenk); modüllerin üstünde saklanır */
function liste(){try{if(window.MP&&MP.liste){var l=MP.liste();if(l)return l}return oda().items||[]}catch(x){return []}}
function parcalar(o){return o?o.items||[]:liste()}
A.grupCol=function(o){var q=parcalar(o).filter(function(i){return i.t==='mobilya'&&i.prenk!=null})[0];return q&&MRENKLER[q.prenk]?(q.prenk===A.RAL?q.poz||MRENKLER[q.prenk][1]:MRENKLER[q.prenk][1]):null};
/* iki yanında da modül olan kapama/tabla: kendi rengi verilebilir */
A.ortada=function(o,it){if(!it||it.mt!=='kal')return false;var a=it.off||0,b=a+(it.gen||0),L=parcalar(o).filter(function(i){return i.t==='mobilya'&&i.wall===it.wall&&i.gen!=null&&!/^(kal|tac|tzg|bzk)$/.test(i.mt||'')});
  return L.some(function(i){return Math.abs((i.off||0)+i.gen-a)<=10})&&L.some(function(i){return Math.abs((i.off||0)-b)<=10})};
A.kalRenk=function(o,it){return (it.renk!=null&&A.ortada(o,it))?A.renk(it,'k'):A.grupCol(o)};
A.tacRenk=function(o){return A.grupCol(o)};
A.boya=function(alan,i,hepsi,ek){
  var o={items:liste()},sec=(window.MP&&MP.secili)?MP.secili():null;
  var L=hepsi?(o.items||[]).filter(function(q){return q.t==='mobilya'}):(sec?[sec]:[]);
  if(!L.length){toast(hepsi?'Odada mobilya yok':'Önce bir mobilyaya dokunun');return false}
  if(alan==='h'){ /* her şey: gövde, kapak, baza, taç, kalınlaştırma, tabla aynı renk */
    if(!hepsi&&sec.mt==='kal'&&!A.ortada(o,sec))alan='p';
    else{var v=i<=0?null:i;L.forEach(function(it){it.grenk=it.renk=v;it.ahs=null;if(hepsi){it.prenk=v;if(it.mt==='kal')it.renk=null}
        if(i===A.RAL&&ek){it.goz=it.oz=it.poz=ek.hex;it.gozAd=it.ozAd=ek.ad}});
      try{kaydet()}catch(x){}yenile();toast('Renk: '+(i<=0?'Takım rengi':MRENKLER[i][0])+(hepsi?' · her şey':' · seçili modül'));return true}}
  /* ortadaki kapama seçiliyken yalnız o boyanır; uçtaki parça kendi grubunu boyar */
  var tek=!hepsi&&sec&&sec.mt==='kal'&&A.ortada(o,sec);
  if(!tek&&!hepsi&&sec&&sec.mt==='kal'&&alan!=='g')alan='p';
  if(alan==='p'&&!tek){(o.items||[]).forEach(function(q){if(q.t!=='mobilya')return;q.prenk=i<=0?null:i;if(i===A.RAL&&ek){q.poz=ek.hex}if(q.mt==='kal'&&!A.ortada(o,q))q.renk=null});
    try{kaydet()}catch(x){}yenile();toast('Baza · Taç · Tabla rengi: '+(i<=0?'Takım rengi':MRENKLER[i][0]));return true}
  if(alan==='p')alan='k';
  if(hepsi&&alan==='k')L=L.filter(function(q){return q.mt!=='kal'});
  L.forEach(function(it){
    if(alan==='g'){it.grenk=i<=0?null:i;if(i===A.RAL&&ek){it.goz=ek.hex;it.gozAd=ek.ad}}
    else{it.renk=i<=0?null:i;if(it.ahs!=null)it.ahs=null;if(i===A.RAL&&ek){it.oz=ek.hex;it.ozAd=ek.ad}}});
  try{kaydet()}catch(x){}yenile();
  toast((alan==='g'?'Gövde':'Kapak / klapa')+' rengi: '+(i<=0?'Takım rengi':MRENKLER[i][0])+(hepsi?' · tüm modüller':''));return true};
var PAL={alan:'k',hepsi:false};
A.palet=function(alan){
  if(alan)PAL.alan=alan;
  var sec=(window.MP&&MP.secili)?MP.secili():null;
  var e=document.getElementById('renkSheet');if(!e){PAL.hepsi=!sec;if(!alan)PAL.alan='h'}else e.remove();if(!sec)PAL.hepsi=true;e=document.createElement('div');e.id='renkSheet';
  e.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:8600;background:var(--kart);color:var(--yazi);padding:10px 12px calc(12px + env(safe-area-inset-bottom));border-radius:16px 16px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.25);max-height:75vh;overflow-y:auto';
  var it=sec||(liste().filter(function(q){return q.t==='mobilya'})[0])||{},simdi=PAL.alan==='g'?it.grenk:PAL.alan==='p'?it.prenk:it.renk;
  var btn=function(at,t,on){return '<button type="button" class="btn kucuk'+(on?' ana':'')+'" style="flex:1;min-width:0;white-space:normal" '+at+'>'+t+'</button>'};
  e.innerHTML='<div style="display:flex;gap:6px;margin-bottom:6px">'+btn('data-al="h"','Her şey',PAL.alan==='h')+btn('data-al="g"','Gövde',PAL.alan==='g')+btn('data-al="k"','Kapak / Klapa',PAL.alan==='k')+btn('data-al="p"','Baza · Taç · Tabla',PAL.alan==='p')+'<button type="button" class="btn kucuk" id="renkX">'+CIs('kapat')+'</button></div>'
    +'<div style="display:flex;gap:6px;margin-bottom:8px">'+btn('data-hp="0"','Seçili modül',!PAL.hepsi)+btn('data-hp="1"','Tüm modüller',PAL.hepsi)+'</div>'
    +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+MRENKLER.map(function(r,i){
      var d=A.dokuSrc(),bg=i===0?'repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb 6px,#fff 6px,#fff 12px)':i===A.RAL?'conic-gradient(#b91c1c,#eab308,#15803d,#1d4ed8,#7e22ce,#b91c1c)':i===A.DOKU?(d?'url('+d+') center/cover':'#d1d5db'):r[1]==='url(#ahsd)'?'url('+WOOD_IMG+') center/cover':r[1];
      return '<button type="button" data-rk="'+i+'" style="border:'+((simdi||0)===i?'3px solid var(--lazer,#3b82f6)':'1px solid #cbd5e1')+';border-radius:10px;padding:0;background:var(--kart);color:var(--yazi);font:inherit;font-size:11px;cursor:pointer;min-width:0"><div style="height:40px;border-radius:8px 8px 0 0;background:'+bg+'"></div><div style="padding:4px 2px">'+r[0]+'</div></button>'}).join('')+'</div>'
    +'<div id="rkEk"></div>';
  document.body.appendChild(e);
  e.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
    if(t.id==='renkX'){e.remove();return}
    if(t.dataset.al){A.palet(t.dataset.al);return}
    if(t.dataset.hp!=null){PAL.hepsi=t.dataset.hp==='1';if(!PAL.hepsi&&!sec){PAL.hepsi=true;toast('Önce bir mobilyaya dokunun')}A.palet();return}
    if(t.id==='rkRalOk'){if(A.boya(PAL.alan,A.RAL,PAL.hepsi,{hex:document.getElementById('rkHex').value,ad:document.getElementById('rkKod').value.trim()}))e.remove();return}
    if(t.dataset.rk!=null){var i=+t.dataset.rk,ek=document.getElementById('rkEk');
      if(i===A.RAL){ek.innerHTML='<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="color" id="rkHex" value="#7f8c8d" style="width:56px;height:36px;border:0;padding:0"><input id="rkKod" placeholder="RAL kodu" style="flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid #cbd5e1;background:var(--kart);color:var(--yazi)"><button type="button" class="btn kucuk ana" id="rkRalOk">Uygula</button></div>';return}
      if(i===A.DOKU){ek.innerHTML='<input type="file" accept="image/*" id="rkDosya" style="margin-top:8px;max-width:100%">';
        document.getElementById('rkDosya').onchange=function(){var f=this.files&&this.files[0];if(f)A.dokuYukle(f,function(){if(A.boya(PAL.alan,A.DOKU,PAL.hepsi))e.remove()})};
        if(!A.dokuSrc()){document.getElementById('rkDosya').click();return}
        A.boya(PAL.alan,i,PAL.hepsi);return}
      if(A.boya(PAL.alan,i,PAL.hepsi))e.remove()}};
};
A.dokuYukle=function(dosya,sonra){var r=new FileReader();r.onload=function(){var m=new Image();m.onload=function(){
  var k=Math.min(1,512/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);
  if(!yaz('armode-doku',c.toDataURL('image/jpeg',.85))){toast('Doku kaydedilemedi: telefonda yer yok');return}
  if(window.ARMODE3D)ARMODE3D.dokuHazirla('url(#adk)',A.dokuSrc(),sonra)};m.src=r.result};r.readAsDataURL(dosya)};

/* ---- L köşe bindirmeli kör kapama ----
   İki dik duvardaki modüller köşede buluşunca: A parçası (4,0) köşedeki modülün kapak düzleminde,
   B parçası (5,8 = 4,0 + 1,8) diğer kanatta A'nın 18 mm kalınlığı üstüne biner. */
A.korAcik=function(){return oku('armode-kor')!=='0'};
A.korAyar=function(v){yaz('armode-kor',v?'1':'0');yenile();toast(v?'Köşe kör kapama açık':'Köşe kör kapama kapalı')};
var T=18;
function uygun(it){var mt=it.mt||'alt';
  return it.t==='mobilya'&&it.gen!=null&&!it.ic&&!/^(tzg|tac|bzk|kal|urf|krf|ukrf|ayna|cam|lav|havlu)$/.test(mt)&&!/[Kk]alınlaştırma/.test(it.not||'')&&mobKat(mt)!=='banyo'}
A.kor=function(o){
  var bos={list:[],ins:new Map()};
  if(!A.korAcik()||!o||/banyo|wc|tuvalet|duş/i.test(o.ad||''))return bos;
  var P=poly(o);if(!P||P.length<3)return bos;
  var H=o.h||2600,M=(o.items||[]).filter(uygun).map(function(it){
    var a=P[it.wall-1],b=P[it.wall%P.length];if(!a||!b)return null;
    var dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,off=it.off||0,z0=it.kot||0,z1=z0+(it.yuk!=null?it.yuk:H-z0);
    return {it:it,ux:ux,uy:uy,nx:-uy,ny:ux,x:a.x+ux*off,y:a.y+uy*off,G:it.gen,D:it.der||580,z0:z0+(bazEl(it)||0),z1:z1}}).filter(Boolean);
  var goruldu={};
  M.forEach(function(a){M.forEach(function(b){
    if(a===b||a.it.wall===b.it.wall||Math.abs(a.ux*b.ux+a.uy*b.uy)>0.2)return;
    var den=a.ux*b.uy-a.uy*b.ux,s=((b.x-a.x)*b.uy-(b.y-a.y)*b.ux)/den,t=((b.x-a.x)*a.uy-(b.y-a.y)*a.ux)/den;
    var son=function(m,p){var bas=p<=m.G/2;return {bas:bas,g:bas?-p:p-m.G,yon:bas?1:-1}},A_=son(a,s),B_=son(b,t);
    /* iç köşe: her kanat diğer duvarın oda tarafına uzanır */
    if(a.ux*A_.yon*b.nx+a.uy*A_.yon*b.ny<0.7||b.ux*B_.yon*a.nx+b.uy*B_.yon*a.ny<0.7)return;
    /* a köşeyi tutan modül, b onun önüne yanaşan */
    if(A_.g<-60||A_.g>60||B_.g<a.D-60||B_.g>a.D+160)return;
    var z0=Math.max(a.z0,b.z0),z1=Math.min(a.z1,b.z1);if(z1-z0<200)return;
    var k=a.it.wall+'/'+b.it.wall+'/'+(z0>=1000?'u':'a');if(goruldu[k])return;goruldu[k]=1;
    var par=function(m,S,d0,d1){return {u0:S.bas?d0-S.g:m.G+S.g-d1,u1:S.bas?d1-S.g:m.G+S.g-d0}};
    var pa=par(a,A_,b.D+T,b.D+T+40),pb=par(b,B_,a.D,a.D+T+40);
    bos.list.push({it:a.it,ad:'Kör kapama A (köşe)',u0:pa.u0,u1:pa.u1,e0:a.D,e1:a.D+T,z0:z0,z1:z1,boy:(z1-z0)/10,en:4.0});
    bos.list.push({it:b.it,ad:'Kör kapama B (bindirme)',u0:pb.u0,u1:pb.u1,e0:b.D,e1:b.D+T,z0:z0,z1:z1,boy:(z1-z0)/10,en:5.8});
    var koy=function(m,S,g){if(/^(kose|uko|vko|vkou|eko|ekou)$/.test(m.it.mt)||g<=0)return;var q=bos.ins.get(m.it)||[0,0];var i=S.bas?0:1;q[i]=Math.max(q[i],Math.min(g,m.G-150));bos.ins.set(m.it,q)};
    koy(a,A_,b.D+T+43-A_.g);koy(b,B_,a.D+T+43-B_.g)})});
  return bos};

/* ---- gizli çekmece ---- */
A.gardrop=function(mt){return /^(elb|ves|ecek[234]|elbk|vesk|elb1|ves1|valt1?|vcek[23]|vorta1?|vust1?|eorta1?|eust1|boy|kiler)$/.test(mt||'')};
A.gcekSec=function(n){var it=(window.MP&&MP.secili)?MP.secili():null;
  if(!it){var g=(oda().items||[]).filter(function(q){return q.t==='mobilya'&&A.gardrop(q.mt)});if(g.length===1)it=g[0]} /* odada tek gardırop varsa o */
  if(!it){toast('Önce bir gardıroba dokunun');return false}
  if(!A.gardrop(it.mt)){toast('Gizli çekmece yalnız gardırop modülünde');return false}
  if(n&&(it.gen||800)<400){toast('Gizli çekmece için modül en az 40 cm olmalı');return false}
  it.gcek=n||null;try{kaydet()}catch(x){}yenile();toast(n?n+' gizli çekmece eklendi · kapakları gizleyip bakın':'Gizli çekmece kaldırıldı');return true};
A.golaSec=function(v,hepsi){var sec=(window.MP&&MP.secili)?MP.secili():null,L=(hepsi||!sec)?(oda().items||[]).filter(function(q){return q.t==='mobilya'}):[sec];
  if(!L.length){toast('Odada mobilya yok');return false}
  L.forEach(function(it){it.gola=v?true:null});try{kaydet()}catch(x){}yenile();toast((v?'Gola / kulpsuz':'Kulplu')+' kapak'+(L.length>1?' · tüm modüller':''));return true};

/* ---- 2-Nokta perspektif ---- */
A.iki=function(){return oku('armode-iki')==='1'};
A.ikiAyar=function(v,sessiz){yaz('armode-iki',v?'1':'0');if(!sessiz){yenile();if(window.RN)RN.ciz();toast(v?'2-Nokta: dikey çizgiler düz':'Normal perspektif')}};

/* ---- sahne renderları ---- */
function anahtar(){var o=oda()||{};return 'armode-render-'+(typeof DB==='object'&&DB.a||'')+'-'+(o.ad||'')}
A.renderlar=function(){try{return JSON.parse(oku(anahtar())||'[]')}catch(x){return []}};
function sakla(L){if(!yaz(anahtar(),JSON.stringify(L)))toast('Renderlar telefonda saklanamadı (yer yok), galeriden kaydedin')}
function tarif(){
  var M=(oda().items||[]).filter(function(q){return q.t==='mobilya'&&!/^(tzg|tac|bzk)$/.test(q.mt||'')}),it=M[0]||{};
  var ing={'Takım rengi':'white','Beyaz':'white','Dolunay':'light warm grey','Gri':'grey','Antrasit':'anthracite grey','Açık meşe':'light oak wood','Ceviz':'walnut wood','Bal Meşe (doku)':'honey oak wood','Kumtaşı':'sandstone beige','Derin Ud':'dark oud wood','Bej':'beige','Ahşap + beyaz':'oak wood and white'};
  var ad=function(a){var n=A.renkAd(it,a);return ing[n]||n};
  return 'photorealistic interior photograph of the same room, same camera angle and same furniture layout, '+ad('k')+' matte lacquer cabinet doors, '+ad('g')+' cabinet carcass, porcelain countertop and backsplash, '+(TAMD.led?'warm LED strip lighting under the upper cabinets, ':'')+'soft daylight, realistic shadows and reflections, straight vertical lines, high detail'}
var gmModel=null;
async function gemini(kare){
  var k=GEM.al('armode_gem_key');if(!k)return null;var kok='https://generativelanguage.googleapis.com/v1beta/';
  var mods=gmModel?[gmModel]:[];
  if(!mods.length){try{var l=await (await fetch(kok+'models?pageSize=200',{headers:{'x-goog-api-key':k}})).json();
    mods=(l.models||[]).filter(function(q){return /image/.test(q.name)&&(q.supportedGenerationMethods||[]).indexOf('generateContent')>=0}).map(function(q){return q.name.replace('models/','')}).reverse().slice(0,4)}catch(x){}}
  for(var i=0;i<mods.length;i++){if(IPTAL)return null;var ac=GAC=new AbortController(),z=setTimeout(function(){ac.abort()},90000);
    try{var r=await fetch(kok+'models/'+mods[i]+':generateContent',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json','x-goog-api-key':k},body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:'image/jpeg',data:kare.split(',')[1]}},{text:'Turn this 3D furniture drawing into a '+tarif()+'. Do not move, add or remove any furniture.'}]}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
      if(r.ok){var j=await r.json(),p=(j.candidates[0].content.parts||[]).filter(function(q){return q.inlineData||q.inline_data})[0];if(p){var d=p.inlineData||p.inline_data;gmModel=mods[i];return 'data:'+(d.mimeType||d.mime_type)+';base64,'+d.data}}}
    catch(x){}finally{clearTimeout(z)}}
  return null}
var bekle=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
var IPTAL=false,GAC=null,UYAN=null;
async function horde(kare,durum){
  var kok='https://aihorde.net/api/v2/',bas={'Content-Type':'application/json','apikey':'0000000000','Client-Agent':'armode-olcu:1.0:github.com/arigumit87/armode-olcu'};
  var m=await new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=kare});
  /* anonim sınır: uzun kenar 576, 64'ün katı */
  var k=576/Math.max(m.width,m.height),w=Math.max(192,Math.round(m.width*k/64)*64),h=Math.max(192,Math.round(m.height*k/64)*64),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(m,0,0,w,h);
  var r=await fetch(kok+'generate/async',{method:'POST',headers:bas,body:JSON.stringify({prompt:tarif()+' ### blurry, distorted, deformed, text, watermark, people',params:{width:w,height:h,steps:25,cfg_scale:7,denoising_strength:0.45,sampler_name:'k_euler_a',n:1},source_image:c.toDataURL('image/jpeg',.92).split(',')[1],source_processing:'img2img',nsfw:false,censor_nsfw:true,r2:false})});
  var j=await r.json();if(!j.id)throw new Error(j.message||'servis isteği almadı');
  for(var t=0;t<60;t++){await Promise.race([bekle(5000),new Promise(function(r){UYAN=r})]);if(IPTAL){try{fetch(kok+'generate/status/'+j.id,{method:'DELETE',headers:bas})}catch(x){}throw new Error('durduruldu')}var q=await (await fetch(kok+'generate/check/'+j.id)).json();
    if(q.faulted)throw new Error('servis hata verdi');if(q.is_possible===false)throw new Error('şu an uygun gönüllü bilgisayar yok');
    if(q.done){var s=await (await fetch(kok+'generate/status/'+j.id)).json(),g=s.generations&&s.generations[0];if(!g||g.censored)throw new Error('servis görüntüyü vermedi');
      return g.img.slice(0,4)==='http'?g.img:'data:image/webp;base64,'+g.img}
    durum('sırada '+(q.queue_position||0)+' · yaklaşık '+(q.wait_time||0)+' sn')}
  throw new Error('zaman aşımı')}
async function kucult(src){try{var m=await new Promise(function(ok,no){var i=new Image();i.crossOrigin='anonymous';i.onload=function(){ok(i)};i.onerror=no;i.src=src});
  var k=Math.min(1,1000/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(m,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}catch(x){return src}}
function ust(id){var e=document.getElementById(id);if(e)e.remove();e=document.createElement('div');e.id=id;e.style.cssText='position:fixed;inset:0;z-index:9100;background:var(--kart);color:var(--yazi);overflow-y:auto;padding:calc(10px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom))';document.body.appendChild(e);return e}
A.secim=function(){
  if(!window.RN){toast('Önce Render ekranını açın');return}
  var L=RN.sahneler().slice().sort(function(a,b){return a.n-b.n});if(!L.length){toast('Önce “Sahneyi Kaydet” ile sahne kaydedin');return}
  var e=ust('rnSecim');
  e.innerHTML='<h3 style="margin:0 0 8px">Seçili sahneleri renderla</h3>'+L.map(function(q){return '<label style="display:flex;gap:8px;align-items:center;padding:8px 0"><input type="checkbox" data-n="'+q.n+'" checked> Sahne '+q.n+(q.iki?' · 2-Nokta':'')+'</label>'}).join('')
    +'<label style="display:flex;gap:8px;align-items:center;padding:8px 0"><input type="checkbox" id="rnAi" checked> Ücretsiz AI ile gerçekçi yap</label><div style="font-size:12px;color:var(--soluk);margin-bottom:10px">AI açıkken görüntü internete gönderilir: Gemini anahtarınız varsa Google’a, yoksa AI Horde gönüllü bilgisayarlarına (küçük boyut, sıra beklenebilir).</div>'
    +'<div style="display:flex;gap:8px"><button type="button" class="btn" id="rnVaz">Vazgeç</button><button type="button" class="btn ana" id="rnBasla">Renderla</button></div>';
  document.getElementById('rnVaz').onclick=function(){e.remove()};
  document.getElementById('rnBasla').onclick=function(){var s=[].map.call(e.querySelectorAll('input[data-n]:checked'),function(c){return +c.dataset.n}),ai=document.getElementById('rnAi').checked;e.remove();A.renderla(s,ai)};
};
var mesgul=false;
A.renderla=async function(nolar,ai){
  if(!window.RN){toast('Önce Render ekranını açın');return}
  if(mesgul){toast('Render sürüyor');return}
  var L=RN.sahneler().filter(function(q){return !nolar||nolar.indexOf(q.n)>=0}).sort(function(a,b){return a.n-b.n});
  if(!L.length){toast('Önce “Sahneyi Kaydet” ile sahne kaydedin');return}
  mesgul=true;IPTAL=false;var e=ust('rnBekle');e.innerHTML='<div id="rnDurum" style="margin-top:40vh;text-align:center">Kareler alınıyor…</div><div style="text-align:center;margin-top:18px"><button type="button" class="btn ana" id="rnDur">'+CIs('kapat')+' Durdur</button></div>';
  document.getElementById('rnDur').onclick=function(){IPTAL=true;if(GAC)GAC.abort();if(UYAN)UYAN();e.remove();toast('Render durduruldu · 3B kare kondu')};
  var durum=function(t){var d=document.getElementById('rnDurum');if(d)d.textContent=t},cikti=[],hata='';
  try{
    var kareler=[];for(var i=0;i<L.length;i++){kareler.push({n:L[i].n,jpg:await RN.kare(L[i])})}
    RN.geri();
    for(i=0;i<kareler.length;i++){var k=kareler[i],son=null,kaynak='3B kare';
      if(ai&&!IPTAL){durum('Sahne '+k.n+' AI render…');
        try{son=await gemini(k.jpg);if(son)kaynak='Gemini';else{son=await horde(k.jpg,function(t){durum('Sahne '+k.n+' · '+t)});kaynak='AI Horde'}}catch(x){hata=IPTAL?'':x.message||'bağlantı yok';son=null;kaynak='3B kare'}}
      cikti.push({n:k.n,jpg:await kucult(son||k.jpg),kaynak:son?kaynak:'3B kare'})}
    var eski=A.renderlar().filter(function(q){return !cikti.some(function(c){return c.n===q.n})});
    sakla(eski.concat(cikti).sort(function(a,b){return a.n-b.n}));
    e.remove();A.galeri(cikti);if(hata)toast('AI render olmadı ('+hata+') · 3B kare kondu');
  }catch(x){e.remove();toast('Render alınamadı')}
  finally{mesgul=false}};
A.galeri=function(L){
  L=L||A.renderlar();if(!L.length){toast('Henüz render yok');return}
  var e=ust('rnGaleri');
  e.innerHTML='<div style="display:flex;align-items:center;margin-bottom:8px"><b style="flex:1">Render galerisi</b><button type="button" class="btn kucuk" id="glX">'+CIs('kapat')+'</button></div>'
    +L.map(function(q,i){return '<div style="margin-bottom:14px"><img src="'+q.jpg+'" style="width:100%;border-radius:10px;display:block"><div style="display:flex;align-items:center;gap:8px;margin-top:6px"><span style="flex:1;font-size:13px">Sahne '+q.n+' · '+q.kaynak+'</span><button type="button" class="btn kucuk" data-i="'+i+'">Kaydet</button></div></div>'}).join('')
    +'<div style="font-size:12px;color:var(--soluk)">Bu görüntüler imalat paftasının 2. sayfasına konur.</div>';
  e.onclick=async function(ev){var b=ev.target.closest('button');if(!b)return;if(b.id==='glX'){e.remove();return}
    var q=L[+b.dataset.i],ad='ARMODE-Sahne'+q.n+'-'+Date.now()+'.jpg',Pl=window.APK?window.Capacitor.Plugins:null;
    try{if(Pl&&Pl.Filesystem){await Pl.Filesystem.writeFile({path:ad,data:q.jpg.split(',')[1],directory:'DOCUMENTS'});toast('Kaydedildi: Belgeler / '+ad)}
      else{var a=document.createElement('a');a.href=q.jpg;a.download=ad;document.body.appendChild(a);a.click();a.remove();toast('İndirildi')}}catch(x){toast('Kaydedilemedi')}};
};
window.ARM6=A;
})();
