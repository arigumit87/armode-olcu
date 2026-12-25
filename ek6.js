/* ARMODE Ölçü ek özellikler: köşe kör kapama, gizli çekmece ölçüleri, gövde/kapak rengi,
   2-Nokta perspektif, sahne renderları (ücretsiz AI). index.html'deki genel fonksiyonları çalışırken kullanır. */
(function(){
'use strict';
var A={};
function yenile(){try{if(window.MP&&MP.ciz)MP.ciz()}catch(x){}}
function oku(k){try{return localStorage.getItem(k)}catch(x){return null}}
function yaz(k,v){try{localStorage.setItem(k,v);return true}catch(x){return false}}

/* ---- gövde / kapak rengi ---- */
/* mobilyada çok kullanılan RAL'ler (krem ve turuncu yok) */
var RALP=[['9016','Trafik beyazı','#f1f6f4'],['9003','Sinyal beyazı','#f4f8f4'],['9002','Gri beyaz','#d7d9d6'],['7035','Açık gri','#c5c7c4'],['7047','Tele gri','#c8c8c7'],['7044','İpek gri','#b7b3a8'],['7040','Pencere grisi','#989ea1'],['7037','Toz gri','#7a7b7a'],
 ['1019','Gri bej','#a48f7a'],['7006','Bej gri','#756f61'],['7039','Kuvars gri','#6c6960'],['7015','Arduvaz gri','#4f5358'],['7016','Antrasit gri','#383e42'],['7024','Grafit gri','#474a51'],['7021','Siyah gri','#2f3234'],['9005','Simsiyah','#0e0e10'],
 ['6021','Soluk yeşil','#8a9977'],['6003','Zeytin yeşili','#50533c'],['6009','Köknar yeşili','#27352a'],['5024','Pastel mavi','#6093ac'],['5014','Güvercin mavi','#637d96'],['5011','Çelik mavi','#1a2b3c'],['3005','Şarap kırmızı','#5e2028'],['8017','Çikolata','#442f29']];
A.ralSec=function(kod){var r=RALP.filter(function(q){return q[0]===kod})[0];return r?{hex:r[2],ad:r[0]+' '+r[1]}:null};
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
A.grupCol=function(o,kind){var L=parcalar(o).filter(function(i){return i.t==='mobilya'}),K=kind?kind.toUpperCase():'',f='prenk'+K,q=K?L.filter(function(i){return i[f]!=null})[0]:null;
  if(q&&MRENKLER[q[f]])return q[f]===A.RAL?q['poz'+K]||MRENKLER[q[f]][1]:MRENKLER[q[f]][1];
  q=L.filter(function(i){return i.prenk!=null})[0];return q&&MRENKLER[q.prenk]?(q.prenk===A.RAL?q.poz||MRENKLER[q.prenk][1]:MRENKLER[q.prenk][1]):null};
/* iki yanında da modül olan kapama/tabla: kendi rengi verilebilir */
A.ortada=function(o,it){if(!it||it.mt!=='kal')return false;var a=it.off||0,b=a+(it.gen||0),L=parcalar(o).filter(function(i){return i.t==='mobilya'&&i.wall===it.wall&&i.gen!=null&&!/^(kal|tac|tzg|bzk)$/.test(i.mt||'')});
  return L.some(function(i){return Math.abs((i.off||0)+i.gen-a)<=10})&&L.some(function(i){return Math.abs((i.off||0)-b)<=10})};
A.kalRenk=function(o,it){return (it.renk!=null&&A.ortada(o,it))?A.renk(it,'k'):A.grupCol(o,'k')};
A.tacRenk=function(o){return A.grupCol(o,'t')};
A.boya=function(alan,i,hepsi,ek){
  var o={items:liste()},sec=(window.MP&&MP.secili)?MP.secili():null,MS=(window.MP&&MP.coklu)?MP.coklu():[];if(!sec&&MS.length&&!hepsi)sec=MS[0];
  var L=hepsi?(o.items||[]).filter(function(q){return q.t==='mobilya'}):(MS.length?MS.slice():(sec?[sec]:[]));
  if(/^p[btk]$/.test(alan)){var KK=alan.charAt(1).toUpperCase(),ADK={B:'Baza',T:'Taç',K:'Kalınlaştırma · Tabla'}[KK];
    (o.items||[]).forEach(function(q){if(q.t!=='mobilya')return;q['prenk'+KK]=i<=0?null:i;if(i===A.RAL&&ek)q['poz'+KK]=ek.hex});vrYaz(alan,i<=0?null:i,ek);
    try{kaydet()}catch(x){}yenile();toast(ADK+' rengi: '+(i<=0?'Ortak / takım rengi':MRENKLER[i][0]));return true}
  if(!L.length){if(!hepsi){toast('Önce bir mobilyaya dokunun');return false}
    if(alan==='h'){vrYaz('k',i<=0?null:i,ek);vrYaz('p',i<=0?null:i,ek)}else vrYaz(alan,i<=0?null:i,ek);
    try{kaydet()}catch(x){}toast('Renk seçildi · yeni modüller bu renkte üretilecek');return true}
  if(alan==='h'){ /* her şey: gövde, kapak, baza, taç, kalınlaştırma, tabla aynı renk */
    if(!hepsi&&sec.mt==='kal'&&!A.ortada(o,sec))alan='p';
    else{var v=i<=0?null:i;L.forEach(function(it){it.renk=v;it.ahs=null;if(hepsi){it.prenk=v;if(it.mt==='kal')it.renk=null}
        if(i===A.RAL&&ek){it.oz=it.poz=ek.hex;it.ozAd=ek.ad}});if(hepsi){vrYaz('k',v,ek);vrYaz('p',v,ek)}
      try{kaydet()}catch(x){}yenile();toast('Renk: '+(i<=0?'Takım rengi':MRENKLER[i][0])+(hepsi?' · tümü (gövde hariç)':' · seçili modül'));return true}}
  /* ortadaki kapama seçiliyken yalnız o boyanır; uçtaki parça kendi grubunu boyar */
  var tek=!hepsi&&sec&&sec.mt==='kal'&&A.ortada(o,sec);
  if(!tek&&!hepsi&&sec&&sec.mt==='kal'&&alan!=='g')alan='p';
  if(alan==='p'&&!tek){(o.items||[]).forEach(function(q){if(q.t!=='mobilya')return;q.prenk=i<=0?null:i;q.prenkB=q.prenkT=q.prenkK=null;if(i===A.RAL&&ek){q.poz=ek.hex}if(q.mt==='kal'&&!A.ortada(o,q))q.renk=null});vrYaz('p',i<=0?null:i,ek);
    try{kaydet()}catch(x){}yenile();toast('Baza · Taç · Tabla rengi: '+(i<=0?'Takım rengi':MRENKLER[i][0]));return true}
  if(alan==='p')alan='k';
  if(hepsi&&alan==='k')L=L.filter(function(q){return q.mt!=='kal'});
  L.forEach(function(it){
    if(alan==='g'){it.grenk=i<=0?null:i;if(i===A.RAL&&ek){it.goz=ek.hex;it.gozAd=ek.ad}}
    else{it.renk=i<=0?null:i;if(it.ahs!=null)it.ahs=null;if(i===A.RAL&&ek){it.oz=ek.hex;it.ozAd=ek.ad}}});
  if(hepsi)vrYaz(alan,i<=0?null:i,ek);
  try{kaydet()}catch(x){}yenile();
  toast((alan==='g'?'Gövde':'Kapak / klapa')+' rengi: '+(i<=0?'Takım rengi':MRENKLER[i][0])+(hepsi?' · tüm modüller':''));return true};
/* ---- kendi renk ve dokuların (+): telefonda kalıcı; modüller sıra numarasıyla tutar, silinen yerinde kalır ---- */
var OZ=[],OZ0=0;
try{OZ=JSON.parse(oku('armode-renkler')||'[]')||[]}catch(x){}
function ozDeger(q,k){return q.hex||'url(#ud'+k+')'}
function ozKoy(k){var q=OZ[k];MRENKLER[OZ0+k]=[q.ad,ozDeger(q,k),q.sil?1:0];if(q.src&&window.ARMODE3D)ARMODE3D.dokuHazirla('url(#ud'+k+')',q.src,yenile)}
function ozSakla(){return yaz('armode-renkler',JSON.stringify(OZ))}
A.ozBaslat=function(){OZ0=MRENKLER.length;OZ.forEach(function(q,k){ozKoy(k)})};
A.ozDefs=function(s){var w=+(600*s).toFixed(2),L=OZ.map(function(q,k){if(!q.src)return '';var h=+(w*(q.o||1)).toFixed(2);return ['',' patternTransform="rotate(90)"'].map(function(t,y){return '<pattern id="ud'+k+(y?'Y':'')+'" patternUnits="userSpaceOnUse" width="'+w+'" height="'+h+'"'+t+'><image href="'+q.src+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none"/></pattern>'}).join('')}).join('');return L?'<defs>'+L+'</defs>':''};
A.ozEkle=function(q){var k=OZ.length;q.ad=String(q.ad||'').trim()||((q.hex?'Rengim ':'Dokum ')+(k+1));OZ.push(q);if(!ozSakla()){OZ.pop();toast('Kaydedilemedi: telefonda yer yok');return -1}ozKoy(k);return OZ0+k};
function ozKullanimda(i){return Object.keys((window.DB&&DB.d)||{}).some(function(f){return (DB.d[f].odalar||[]).some(function(o){return (o.items||[]).some(function(it){return it.renk===i||it.grenk===i||it.prenk===i})})})}
A.ozSil=function(i){var q=OZ[i-OZ0];if(!q)return;q.sil=1;if(!ozKullanimda(i))delete q.src;ozSakla();MRENKLER[i][2]=1;toast(q.ad+' silindi')};
A.ozAdla=function(i,ad){var q=OZ[i-OZ0];ad=String(ad||'').trim();if(!q||!ad)return false;var es=q.ad;q.ad=ad;if(!ozSakla()){q.ad=es;toast('Kaydedilemedi: telefonda yer yok');return false}MRENKLER[i][0]=ad;yenile();toast('Ad değişti: '+ad);return true};
A.ozSilSor=function(i,sonra){var q=OZ[i-OZ0];if(!q){toast('Hazır renkler değiştirilmez');return}
  var k=document.createElement('div');k.className='cks ac';k.setAttribute('role','dialog');
  k.innerHTML='<div class="kt"><h3>Rengi düzenle</h3><input class="ozYeniAd" autocomplete="off" style="width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi)"><button type="button" class="btn ana" data-a="1" style="width:100%;margin-top:8px">Adı kaydet</button><p></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="btn" data-v="1">Vazgeç</button><button type="button" class="btn" data-s="1">Sil</button></div></div>';
  k.querySelector('input').value=q.ad;
  k.querySelector('p').textContent=ozKullanimda(i)?'Silinirse kullanan modüllerde rengi kalır':'';
  k.onclick=function(ev){if(ev.target.closest('[data-a]')){if(A.ozAdla(i,k.querySelector('input').value)){k.remove();if(sonra)sonra()}return}if(ev.target===k||ev.target.closest('[data-v]')){k.remove();return}if(ev.target.closest('[data-s]')){k.remove();A.ozSil(i);if(sonra)sonra()}};
  document.body.appendChild(k)};
/* yedek: kendi renklerin de gider; geri yüklerken aynısı varsa o kullanılır */
A.ozYedek=function(){return {ilk:OZ0,l:OZ}};
A.ozIceAl=function(y){var m={};if(!y||!Array.isArray(y.l))return m;y.l.forEach(function(q,k){if(!q||!(q.hex||q.src||q.sil))return;var j=-1;OZ.forEach(function(p,n){if(j<0&&p.ad===q.ad&&p.hex===q.hex&&p.src===q.src&&!p.sil===!q.sil)j=n});
  var yeni=j>=0?OZ0+j:A.ozEkle(Object.assign({},q));if(yeni>=0)m[y.ilk+k]=yeni});return m};
function ozHex(h,s,l){s/=100;l/=100;var a=s*Math.min(l,1-l),f=function(n){var k=(n+h/30)%12;return ('0'+Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16)).slice(-2)};return '#'+f(0)+f(8)+f(4)}
/* damar yönü: fotoğrafta damar yatay duruyorsa 90° çevirip dik saklar (kapakta dikey, baza-taçta yatay döşenir) */
function ozDik(c){var W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,gx=0,gy=0;
  for(var y=1;y<H;y+=2)for(var x=1;x<W;x+=2){var i=(y*W+x)*4+1;gx+=Math.abs(d[i]-d[i-4]);gy+=Math.abs(d[i]-d[i-W*4])}
  if(gy<=gx*1.3)return c;var n=document.createElement('canvas');n.width=H;n.height=W;var g=n.getContext('2d');g.translate(H,0);g.rotate(Math.PI/2);g.drawImage(c,0,0);return n}
function ozKart(ek,bitti){
  var kay=function(id,t,max,v){return '<label style="display:flex;gap:8px;align-items:center;font-size:12px;margin-top:6px"><span style="width:62px">'+t+'</span><input type="range" id="'+id+'" min="0" max="'+max+'" value="'+v+'" style="flex:1;min-width:0"></label>'};
  ek.innerHTML='<div style="margin-top:10px;border-top:1px solid var(--cizgi);padding-top:10px"><input id="ozAd" placeholder="Renk / doku adı" autocomplete="off" style="width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi)">'
    +'<div id="ozOn" style="height:46px;border-radius:10px;border:1px solid var(--cizgi);margin-top:8px"></div>'+kay('ozH','Ton',360,210)+kay('ozS','Canlılık',100,15)+kay('ozL','Açıklık',100,60)
    +'<button type="button" class="btn ana" id="ozRenk" style="width:100%;margin-top:8px">Rengi kaydet</button><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button type="button" class="btn" id="ozCek">'+CIs('foto')+' Doku çek</button><button type="button" class="btn" id="ozGal">'+CIs('galeri')+' Galeriden doku</button></div></div>';
  var $=function(i){return document.getElementById(i)},hex=function(){return ozHex(+$('ozH').value,+$('ozS').value,+$('ozL').value)},boya=function(){$('ozOn').style.background=hex()};
  ['ozH','ozS','ozL'].forEach(function(i){$(i).oninput=boya});boya();
  $('ozRenk').onclick=function(ev){ev.stopPropagation();var n=A.ozEkle({ad:$('ozAd').value,hex:hex()});if(n>=0)bitti(n)};
  var doku=function(kamera){return function(ev){ev.stopPropagation();var f=document.createElement('input');f.type='file';f.accept='image/*';if(kamera)f.setAttribute('capture','environment');var ad=$('ozAd').value;
    f.onchange=function(){var d=f.files&&f.files[0];if(!d)return;var rd=new FileReader();rd.onload=function(){var m=new Image();m.onload=function(){var k=Math.min(1,384/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);
      c=ozDik(c);var n=A.ozEkle({ad:ad,src:c.toDataURL('image/jpeg',.8),o:+(c.height/c.width).toFixed(3)});if(n>=0)bitti(n)};m.src=rd.result};rd.readAsDataURL(d)};f.click()}};
  $('ozCek').onclick=doku(true);$('ozGal').onclick=doku(false);
  ek.scrollIntoView({block:'nearest'})}
A.RALP=RALP;A.ozKart=ozKart;
/* 3B Çizim Sahnesi'nde girilen doku ölçüsü (cm) */
A.ozBoyut=function(u,en,bo){OZ.forEach(function(q){if(q.src===u){q.en=en;q.bo=bo}});ozSakla()};
A.ozAc=function(){A.palet('k');var b=document.querySelector('#renkSheet [data-oz]');if(b)b.click()};
/* "tüm modüller"de seçilen renk müşteride kalır: sonradan eklenen modül de o renkte üretilir (gövde ayrı, varsayılan beyaz) */
function vrP(){var f=window.DB&&DB.d[DB.a];if(f&&f.vr){delete f.vr.pb;delete f.vr.pt;delete f.vr.pk}}
function vrYaz(alan,i,ek){if(alan==='p')vrP();var f=window.DB&&DB.d[DB.a];if(!f)return;var v=f.vr||(f.vr={});v[alan]=i;if(i===A.RAL&&ek)v[alan+'h']=[ek.hex,ek.ad]}
A.vrUygula=function(L){var v=((window.DB&&DB.d[DB.a])||{}).vr;(L||[]).forEach(function(it){if(!it||it.t!=='mobilya'||it.rv)return;it.rv=1;if(!v)return;
  var koy=function(a,alan,hx,ad){if(it[a]!=null||v[alan]==null)return;it[a]=v[alan];var h=v[alan+'h'];if(v[alan]===A.RAL&&h){it[hx]=h[0];if(ad)it[ad]=h[1]}};
  koy('grenk','g','goz','gozAd');koy('prenk','p','poz');koy('prenkB','pb','pozB');koy('prenkT','pt','pozT');koy('prenkK','pk','pozK');if(it.mt!=='kal')koy('renk','k','oz','ozAd')})};
/* ---- renge göre toplu değiştirme: modül seçmeden, odadaki aynı renkli parçaların hepsi birden ---- */
var TOP_AD={g:'Gövde',k:'Kapak / Klapa',p:'Baza · Taç · Tabla',pb:'Baza',pt:'Taç',pk:'Kalınlaştırma'};
function modul(q){return q.t==='mobilya'&&!q.cihaz}
function topK(i,hex,ad){return i==null||i<=0||!MRENKLER[i]?(TKI?['t',TAKIMLAR[TKI][0]+' (takım)',-1]:['1','Beyaz',1]):i===A.RAL?['r'+(hex||''),ad||'Özel RAL',i,hex]:[String(i),MRENKLER[i][0],i]}
function topG(it){return it.grenk==null||it.grenk<=0?['1','Beyaz',1]:topK(it.grenk,it.goz,it.gozAd)}
function topKp(it){return it.renk==null&&it.ahs!=null&&AHSAP[it.ahs]?['a'+it.ahs,AHSAP[it.ahs][0],-2,AHSAP[it.ahs][1]]:topK(it.renk,it.oz,it.ozAd)}
A.topluListe=function(){var o={items:liste()},M=o.items.filter(modul),S={},R=[],ek=function(al,k,it){var id=al+'|'+k[0],q=S[id];if(!q){q=S[id]={id:id,al:al,k:k[0],ad:k[1],i:k[2],hex:k[3],L:[]};R.push(q)}q.L.push(it)};
  M.forEach(function(it){if(it.mt==='kal')return;ek('g',topG(it),it)});
  M.forEach(function(it){if(it.mt==='kal'&&!(it.renk!=null&&A.ortada(o,it)))return;ek('k',topKp(it),it)});
  if(M.length){var pk=['B','T','K'].map(function(K){var f='prenk'+K,q=M.filter(function(i){return i[f]!=null})[0];if(q)return topK(q[f],q['poz'+K]);q=M.filter(function(i){return i.prenk!=null})[0];return q?topK(q.prenk,q.poz):topK(null)});
    if(pk[0][0]===pk[1][0]&&pk[1][0]===pk[2][0])ek('p',pk[0],null);else ['pb','pt','pk'].forEach(function(a,n){ek(a,pk[n],null)})}
  return R};
A.toplu=function(ids,i,ek){var R=A.topluListe().filter(function(q){return ids.indexOf(q.id)>=0}),n=0,v=((window.DB&&DB.d[DB.a])||{}).vr||{};
  if(!R.length){toast('Önce değişecek renge dokunun');return false}
  var es=function(al,q){var h=v[al+'h'];return (al==='g'&&(v.g==null||v.g<=0)?'1':topK(v[al],h&&h[0])[0])===q.k};
  R.forEach(function(q){
    if(q.al==='g'||q.al==='k'){var g=q.al==='g',vr=es(q.al,q);q.L.forEach(function(it){n++;if(g){it.grenk=i;if(i===A.RAL&&ek){it.goz=ek.hex;it.gozAd=ek.ad}}else{it.renk=i;it.ahs=null;if(i===A.RAL&&ek){it.oz=ek.hex;it.ozAd=ek.ad}}});if(vr)vrYaz(q.al,i,ek)}
    else{var K=q.al.charAt(1).toUpperCase();liste().forEach(function(it){if(it.t!=='mobilya')return;if(!K){it.prenk=i;it.prenkB=it.prenkT=it.prenkK=null;if(it.mt==='kal'&&!A.ortada({items:liste()},it))it.renk=null}else it['prenk'+K]=i;if(i===A.RAL&&ek)it['poz'+K]=ek.hex});vrYaz(q.al,i,ek)}});
  try{kaydet()}catch(x){}yenile();
  toast(R.map(function(q){return TOP_AD[q.al]+' '+q.ad}).join(', ')+' → '+(i===A.RAL&&ek&&ek.ad?ek.ad:MRENKLER[i][0]));
  return R.map(function(q){return q.al+'|'+topK(i,ek&&ek.hex)[0]})};
/* sesle: "beyaz gövdeleri dolunay yap", "beyazların hepsini dolunay yap", "tüm kapakları antrasit yap" */
A.topluSes=function(s){var dz=function(t){return t.replace(/ı/g,'i').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ğ/g,'g')},ad=function(x){return dz(String(x).toLocaleLowerCase('tr-TR').replace(' (doku)',''))};
  var m=/^(.+) (?:yap|olsun|boya|çevir)$/.exec(s);if(!m)return false;var t=dz(m[1]),yi=-1,yb=0;
  MRENKLER.forEach(function(x,i){var a=ad(x[0]);if(i&&!x[2]&&i!==A.RAL&&a.length>yb&&t.slice(-a.length-1)===' '+a){yi=i;yb=a.length}});if(yi<0)return false;
  t=t.slice(0,-yb-1).trim();var pr=/ ?(govde|kapak|klapa|baza|tac|kalinlastirma)(?:lar|ler)?(?:in|un)?(?: hepsi| tumu)?(?:n?[iu]|y[iu])?$/.exec(t),kay,al=null;
  if(pr){al={govde:'g',kapak:'k',klapa:'k',baza:'pb',tac:'pt',kalinlastirma:'pk'}[pr[1]];kay=t.slice(0,pr.index).trim()}
  else{var h=/^(.+?)(?:lar[iı]n?|leri?n?)?(?: olan(?:lar[iı]n?)?)?(?: (?:her seyi|hepsini|tumunu))?$/.exec(t);if(!h||t===h[1])return false;kay=h[1]}
  kay=kay.replace(/ ?(?:renkli|olan)$/,'');var hep=!kay||/^(tum|butun)$/.test(kay);if(hep&&!al)return false;kay=kay.replace(/^(tum|butun) /,'');
  var L=A.topluListe(),R=L.filter(function(q){return (!al||q.al===al||(q.al==='p'&&al.charAt(0)==='p'))&&(hep||ad(q.ad)===kay)});
  if(!R.length){if(!hep&&!L.some(function(q){return ad(q.ad)===kay})&&!MRENKLER.some(function(x){return ad(x[0])===kay}))return false;toast('Bu odada o renkte parça yok');return true}
  if(!hep&&al&&al.charAt(0)==='p'||hep&&al&&al.charAt(0)==='p'){A.boya(al,yi,true);return true}
  A.toplu(R.map(function(q){return q.id}),yi);return true};
var PAL={alan:'k',hepsi:false,top:false,sec:[]};
function palUygula(i,ek){if(!PAL.top)return A.boya(PAL.alan,i,PAL.hepsi,ek);var y=A.toplu(PAL.sec,i,ek);if(y)PAL.sec=y.filter(function(a,n){return y.indexOf(a)===n});return !!y}
A.palet=function(alan){
  if(alan)PAL.alan=alan;else if(PAL.alan==='t')PAL.alan='k';
  var MS=(window.MP&&MP.coklu)?MP.coklu():[],sec=MS.length?MS[0]:((window.MP&&MP.secili)?MP.secili():null);
  var e=document.getElementById('renkSheet'),sy0=e?e.scrollTop:0;if(!e){PAL.top=false;PAL.sec=[];PAL.hepsi=!sec;if(!alan)PAL.alan='h'}else e.remove();if(!sec)PAL.hepsi=true;e=document.createElement('div');e.id='renkSheet';
  e.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:8600;background:var(--kart);color:var(--yazi);padding:10px 12px calc(12px + env(safe-area-inset-bottom));border-radius:16px 16px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.25);max-height:75vh;overflow-y:auto';
  var it=sec||(liste().filter(function(q){return q.t==='mobilya'})[0])||{},simdi=PAL.alan==='g'?it.grenk:PAL.alan==='p'?it.prenk:/^p[btk]$/.test(PAL.alan)?it['prenk'+PAL.alan.charAt(1).toUpperCase()]:it.renk;
  /* her grup kutusunda o grubun şu anki rengi (küçük renk + ad) görünsün */
  var vr_=((window.DB&&DB.d&&DB.d[DB.a])||{}).vr||{};var gRenk=function(al){var i,hx,ad,b,vk,vh;if(al==='g'){i=it.grenk;hx=it.goz;ad=it.gozAd}else if(al==='k'){i=it.renk;hx=it.oz;ad=it.ozAd}else if(al==='p'){i=it.prenk;hx=it.poz}else{b=al.charAt(1).toUpperCase();i=it['prenk'+b];hx=it['poz'+b];if(i==null){i=it.prenk;hx=it.poz}}
    if(i==null||i<=0){vk=al;if(vr_[vk]==null&&/^p[btk]$/.test(al))vk='p';i=vr_[vk];vh=vr_[vk+'h'];if(i>0&&i===A.RAL&&vh){hx=vh[0];ad=vh[1]}}
    if(i==null||i<=0)i=1;if(!MRENKLER[i])i=1;return {i:i,hx:hx,ad:(i===A.RAL&&ad)?ad:MRENKLER[i][0]}};
  var gBg=function(c){var i=c.i,oz=OZ[i-OZ0],d=A.dokuSrc(),r=MRENKLER[i];return i===A.RAL?(c.hx||'conic-gradient(#b91c1c,#eab308,#15803d,#1d4ed8,#7e22ce,#b91c1c)'):i===A.DOKU?(d?'url('+d+') center/cover':'#d1d5db'):oz&&oz.src?'url('+oz.src+') center/cover':r[1]==='url(#ahsd)'?'url('+WOOD_IMG+') center/cover':r[1]};
  var rkC=function(al){if(al==='h'){var L=['k','p','pb','pt','pk'].map(gRenk);return L.every(function(q){return q.i===L[0].i&&q.ad===L[0].ad})?L[0]:null}return gRenk(al)};
  var pil='background:rgba(255,255,255,.88);color:#111;border-radius:6px;padding:1px 6px;line-height:1.2;display:inline-block;max-width:100%;overflow-wrap:anywhere';
  var btn=function(at,t,on){var m=at.match(/data-al="(\w+)"/);if(!m)return '<button type="button" class="btn kucuk'+(on?' ana':'')+'" style="flex:1;min-width:0;white-space:normal" '+at+'>'+t+'</button>';
    var c=rkC(m[1]),bg=c?gBg(c):'repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb 6px,#fff 6px,#fff 12px)',ad=c?c.ad:'Karışık';
    return '<button type="button" class="btn kucuk" style="flex:1;min-width:0;white-space:normal;min-height:62px;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:3px;background:'+bg+';border:'+(on?'3px solid var(--lazer,#3b82f6)':'1px solid #94a3b8')+'" '+at+'><span style="'+pil+';font-weight:700;font-size:12px">'+t+'</span><span style="'+pil+';font-weight:400;font-size:10px">'+String(ad).replace(/</g,'&lt;')+'</span></button>'};
  var kap='<button type="button" class="btn kucuk" id="renkX" aria-label="Kapat">'+CIs('kapat')+'</button>',topH='';
  if(PAL.top){var TL=A.topluListe();PAL.sec=PAL.sec.filter(function(d){return TL.some(function(q){return q.id===d})});
    topH='<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><div style="flex:1;min-width:0"><b>Renge göre toplu değiştir</b><div style="font-size:12px;color:var(--soluk)">'+(TL.length?'1. Değişecek renklere dokun · 2. Aşağıdan yeni rengi seç':'Bu odada mobilya yok')+'</div></div>'+kap+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">'+TL.map(function(q){var on=PAL.sec.indexOf(q.id)>=0,bg=q.i===-2||q.i===A.RAL?(q.hex||'#d1d5db'):q.i===-1?TAKIMLAR[TKI][1]:gBg({i:q.i,hx:q.hex});
      return '<button type="button" data-tp="'+String(q.id).replace(/"/g,'')+'" aria-pressed="'+on+'" style="display:flex;align-items:center;gap:8px;min-width:0;text-align:left;font:inherit;font-size:12px;color:var(--yazi);background:var(--kart);border-radius:12px;padding:7px;border:'+(on?'2px solid var(--lazer,#3b82f6)':'1px solid var(--cizgi)')+'"><span style="flex:none;width:30px;height:30px;border-radius:8px;border:1px solid #94a3b8;background:'+bg+'"></span><span style="min-width:0;overflow-wrap:anywhere;line-height:1.25"><b>'+TOP_AD[q.al]+'</b><br>'+String(q.ad).replace(/</g,'&lt;')+(q.L[0]?' · '+q.L.length+' modül':'')+'</span></button>'}).join('')+'</div>'}
  e.innerHTML=(PAL.top?topH:'<div style="display:flex;gap:6px;margin-bottom:6px">'+btn('data-al="h"','Tümü (gövde hariç)',PAL.alan==='h')+btn('data-al="g"','Gövde',PAL.alan==='g')+btn('data-al="k"','Kapak / Klapa',PAL.alan==='k')+kap+'</div><div style="display:flex;gap:6px;margin-bottom:6px">'+btn('data-al="p"','Baza · Taç · Tabla (ortak)',PAL.alan==='p')+btn('data-al="pb"','Baza',PAL.alan==='pb')+btn('data-al="pt"','Taç',PAL.alan==='pt')+btn('data-al="pk"','Kalınlaş.',PAL.alan==='pk')+'</div>')
    +('<div style="display:flex;gap:6px;margin-bottom:8px">'+btn('data-hp="0"',MS.length>1?'Seçilenler ('+MS.length+')':'Seçili modül',!PAL.hepsi&&!PAL.top)+btn('data-hp="1"','Tüm modüller',PAL.hepsi&&!PAL.top)+btn('data-hp="2"','Renge göre',PAL.top)+'</div>')
    +'<button type="button" class="btn" data-oz="1" style="width:100%;border:1.5px dashed var(--lazer,#3b82f6);margin-bottom:8px">'+CIs('ekle')+' Dışarıdan renk / doku ekle</button><div id="rkEk" style="margin-bottom:8px"></div>'
    +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'+MRENKLER.map(function(r,i){
      if(i===0||r[2]||(i===A.DOKU&&!A.dokuSrc()))return '';var oz=OZ[i-OZ0];
      var d=A.dokuSrc(),bg=i===0?'repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb 6px,#fff 6px,#fff 12px)':i===A.RAL?'conic-gradient(#b91c1c,#eab308,#15803d,#1d4ed8,#7e22ce,#b91c1c)':i===A.DOKU?(d?'url('+d+') center/cover':'#d1d5db'):oz&&oz.src?'url('+oz.src+') center/cover':r[1]==='url(#ahsd)'?'url('+WOOD_IMG+') center/cover':r[1];
      return '<button type="button" data-rk="'+i+'" style="border:'+(!PAL.top&&(simdi||1)===i?'3px solid var(--lazer,#3b82f6)':'1px solid #cbd5e1')+';border-radius:10px;padding:0;background:var(--kart);color:var(--yazi);font:inherit;font-size:11px;cursor:pointer;min-width:0"><div style="height:40px;border-radius:8px 8px 0 0;background:'+bg+'"></div><div style="padding:4px 2px">'+String(r[0]).replace(/</g,'&lt;')+'</div></button>'}).join('')+'</div>'+('<div style="font-size:11px;color:var(--soluk);margin-top:8px">Eklediğin rengin adını değiştirmek veya silmek için basılı tut.</div>');
  document.body.appendChild(e);e.scrollTop=sy0;
  var uz=null,uzun=false,px=0,py=0,dur=function(){clearTimeout(uz)};
  e.onpointerdown=function(ev){uzun=false;var t=ev.target.closest('[data-rk]');if(!t)return;px=ev.clientX;py=ev.clientY;dur();uz=setTimeout(function(){uzun=true;A.ozSilSor(+t.dataset.rk,function(){A.palet(PAL.alan)})},600)};
  e.onpointermove=function(ev){if(Math.hypot(ev.clientX-px,ev.clientY-py)>10)dur()};e.onpointerup=e.onpointercancel=dur;
  e.oncontextmenu=function(ev){if(ev.target.closest('[data-rk]'))ev.preventDefault()};
  e.style.userSelect=e.style.webkitUserSelect='none';
  e.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;
    if(uzun){uzun=false;return}
    if(t.dataset.oz){ozKart(document.getElementById('rkEk'),function(n){A.palet(PAL.alan);toast(MRENKLER[n][0]+' kaydedildi · seçmek için dokun')});return}
    if(t.id==='renkX'){e.remove();return}
    if(t.dataset.al){A.palet(t.dataset.al);return}
    if(t.dataset.tp){var ti=PAL.sec.indexOf(t.dataset.tp);if(ti<0)PAL.sec.push(t.dataset.tp);else PAL.sec.splice(ti,1);A.palet();return}
    if(t.dataset.hp==='2'){PAL.top=true;A.palet();return}
    if(t.dataset.hp!=null){PAL.top=false;PAL.hepsi=t.dataset.hp==='1';if(!PAL.hepsi&&!sec){PAL.hepsi=true;toast('Önce bir mobilyaya dokunun')}A.palet();return}
    if(t.dataset.ral){if(palUygula(A.RAL,A.ralSec(t.dataset.ral)))A.palet(PAL.alan);return}
    if(t.id==='rkRalOk'){if(palUygula(A.RAL,{hex:document.getElementById('rkHex').value,ad:document.getElementById('rkKod').value.trim()}))A.palet(PAL.alan);return}
    if(t.dataset.rk!=null){var i=+t.dataset.rk,ek=document.getElementById('rkEk');
      if(i===A.RAL){ek.innerHTML='<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="color" id="rkHex" value="#7f8c8d" style="width:56px;height:36px;border:0;padding:0"><input id="rkKod" placeholder="RAL kodu" style="flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid #cbd5e1;background:var(--kart);color:var(--yazi)"><button type="button" class="btn kucuk ana" id="rkRalOk">Uygula</button></div>'
        +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px">'+RALP.map(function(q){return '<button type="button" data-ral="'+q[0]+'" style="border:1px solid #cbd5e1;border-radius:10px;padding:0;background:var(--kart);color:var(--yazi);font:inherit;font-size:10px;line-height:1.25;cursor:pointer;min-width:0;overflow:hidden"><div style="height:30px;background:'+q[2]+'"></div><div style="padding:3px 1px">'+q[0]+'<br>'+q[1]+'</div></button>'}).join('')+'</div>';
        ek.scrollIntoView({block:'nearest'});return}
      if(i===A.DOKU){ek.innerHTML='<input type="file" accept="image/*" id="rkDosya" style="margin-top:8px;max-width:100%">';
        document.getElementById('rkDosya').onchange=function(){var f=this.files&&this.files[0];if(f)A.dokuYukle(f,function(){if(palUygula(A.DOKU))A.palet(PAL.alan)})};
        if(!A.dokuSrc()){document.getElementById('rkDosya').click();return}
        if(palUygula(i))A.palet(PAL.alan);return}
      if(palUygula(i))A.palet(PAL.alan)}};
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
  return it.t==='mobilya'&&it.gen!=null&&!it.ic&&!/^(tzg|tac|bzk|kal|urf|krf|ukrf|ayna|cam|lav|havlu)$/.test(mt)&&!/[Kk]alınlaştırma(?!sız)/.test(it.not||'')&&mobKat(mt)!=='banyo'}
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
    var koy=function(m,S,g){if(/^(kose|uko|u2kok?|vko|vkou|eko|ekou)$/.test(m.it.mt)||g<=0)return;var q=bos.ins.get(m.it)||[0,0];var i=S.bas?0:1;q[i]=Math.max(q[i],Math.min(g,m.G-150));bos.ins.set(m.it,q)};
    koy(a,A_,b.D+T+43-A_.g);koy(b,B_,a.D+T+43-B_.g)})});
  return bos};

/* ---- gizli çekmece ---- */
A.gardrop=function(mt){return /^(elb|ves|ecek[234]|elbk|vesk|elb1|ves1|valt1?|vcek[23]|vorta1?|vust1?|eorta1?|eust1|boy|kiler)$/.test(mt||'')};
A.gizliOlur=function(mt){return A.gardrop(mt)||/^(kap2|tek|alt|ust|ustt|ustcam)$/.test(mt||'alt')};
A.gcekSec=function(n){var it=(window.MP&&MP.secili)?MP.secili():null;
  if(!it){var g=((oda()||{}).items||[]).filter(function(q){return q.t==='mobilya'&&A.gardrop(q.mt)});if(g.length===1)it=g[0]} /* odada tek gardırop varsa o */
  if(!it){toast('Önce bir gardıroba dokunun');return false}
  if(!A.gizliOlur(it.mt)){toast('Bu modüle gizli çekmece konmaz');return false}
  if(n&&it.yuk!=null&&it.yuk<n*203+180){toast(n+' gizli çekmece bu yüksekliğe sığmıyor');return false}
  if(n&&(it.gen||800)<400){toast('Gizli çekmece için modül en az 40 cm olmalı');return false}
  it.gcek=n||null;try{kaydet()}catch(x){}yenile();toast(n?n+' gizli çekmece eklendi · kapakları gizleyip bakın':'Gizli çekmece kaldırıldı');return true};
A.gklapaSec=function(v){var it=(window.MP&&MP.secili)?MP.secili():null;
  if(!it){var g=((oda()||{}).items||[]).filter(function(q){return q.t==='mobilya'&&A.gardrop(q.mt)});if(g.length===1)it=g[0]}
  if(!it){toast('Önce bir modüle dokunun');return false}
  if(!A.gizliOlur(it.mt)){toast('Bu modüle gizli klapa konmaz');return false}
  if(v&&it.yuk!=null&&it.yuk<(it.gcek?it.gcek*203+24:0)+420){toast('Gizli klapa bu yüksekliğe sığmıyor');return false}
  it.gklapa=v?true:null;try{kaydet()}catch(x){}yenile();toast(v?'Gizli klapa eklendi · gövde renginde · kapakları gizleyip bakın':'Gizli klapa kaldırıldı');return true};
A.golaSec=function(v,hepsi){var sec=(window.MP&&MP.secili)?MP.secili():null,L=(hepsi||!sec)?(oda().items||[]).filter(function(q){return q.t==='mobilya'}):[sec];
  if(!L.length){toast('Odada mobilya yok');return false}
  L.forEach(function(it){it.gola=v?true:null});try{kaydet()}catch(x){}yenile();toast((v?'Gola / kulpsuz':'Kulplu')+' kapak'+(L.length>1?' · tüm modüller':''));return true};

/* ---- 2-Nokta perspektif ---- */
var IKI=false;
A.iki=function(){return IKI};
A.ikiAyar=function(v,sessiz){IKI=!!v;if(!sessiz){yenile();if(window.RN)RN.ciz();toast(v?'2-Nokta: dikey çizgiler düz':'Normal perspektif')}};

/* ---- sahne renderları ---- */
function anahtar(){var o=oda()||{};return 'armode-render-'+(typeof DB==='object'&&DB.a||'')+'-'+(o.ad||'')}
A.renderlar=function(key){try{return JSON.parse(oku(key||anahtar())||'[]')}catch(x){return []}};
function sakla(L,key){if(!yaz(key||anahtar(),JSON.stringify(L)))toast('Renderlar telefonda saklanamadı (yer yok), galeriden kaydedin')}
function tarif(){
  var M=(oda().items||[]).filter(function(q){return q.t==='mobilya'&&!/^(tzg|tac|bzk)$/.test(q.mt||'')}),it=M[0]||{};
  var ing={'Takım rengi':'white','Beyaz':'white','Dolunay':'light warm grey','Gri':'grey','Antrasit':'anthracite grey','Açık meşe':'light oak wood','Ceviz':'walnut wood','DerinUd':'dark brown oak wood','Kumtaşı':'sandstone beige','Derin Ud (düz)':'dark oud wood','Bej':'beige','Ahşap + beyaz':'oak wood and white'};
  var ad=function(a){var n=A.renkAd(it,a);return ing[n]||n};
  return 'photorealistic interior photograph of the same room, same camera angle and same furniture layout, '+ad('k')+' matte lacquer cabinet doors, '+ad('g')+' cabinet carcass, porcelain countertop and backsplash, '+(TAMD.led?'warm LED strip lighting under the upper cabinets, ':'')+'soft daylight, realistic shadows and reflections, straight vertical lines, high detail'}
var gmModel=null;
async function gemini(kare,metin){
  var k=GEM.al('armode_gem_key');if(!k)return null;var kok='https://generativelanguage.googleapis.com/v1beta/';
  var mods=gmModel?[gmModel]:[];
  if(!mods.length){try{var l=await (await fetch(kok+'models?pageSize=200',{headers:{'x-goog-api-key':k}})).json();
    mods=(l.models||[]).filter(function(q){return /image/.test(q.name)&&(q.supportedGenerationMethods||[]).indexOf('generateContent')>=0}).map(function(q){return q.name.replace('models/','')}).reverse().slice(0,4)}catch(x){}}
  for(var i=0;i<mods.length;i++){if(IPTAL)return null;var ac=GAC=new AbortController(),z=setTimeout(function(){ac.abort()},90000);
    try{var r=await fetch(kok+'models/'+mods[i]+':generateContent',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json','x-goog-api-key':k},body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:'image/jpeg',data:kare.split(',')[1]}},{text:'Turn this 3D furniture drawing into a '+metin+'. Do not move, add or remove any furniture.'}]}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
      if(r.ok){var j=await r.json(),p=(j.candidates[0].content.parts||[]).filter(function(q){return q.inlineData||q.inline_data})[0];if(p){var d=p.inlineData||p.inline_data;gmModel=mods[i];return 'data:'+(d.mimeType||d.mime_type)+';base64,'+d.data}}}
    catch(x){}finally{clearTimeout(z)}}
  return null}
var bekle=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
var IPTAL=false,GAC=null,UYAN=null;
async function horde(kare,durum,metin,is){
  var kok='https://aihorde.net/api/v2/',bas={'Content-Type':'application/json','apikey':'0000000000','Client-Agent':'armode-olcu:1.0:github.com/arigumit87/armode-olcu'};
  var m=await new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=kare});
  /* anonim sınır: uzun kenar 576, 64'ün katı */
  var k=576/Math.max(m.width,m.height),w=Math.max(192,Math.round(m.width*k/64)*64),h=Math.max(192,Math.round(m.height*k/64)*64),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(m,0,0,w,h);
  var r=await fetch(kok+'generate/async',{method:'POST',headers:bas,body:JSON.stringify({prompt:metin+' ### blurry, distorted, deformed, text, watermark, people',params:{width:w,height:h,steps:25,cfg_scale:7,denoising_strength:0.45,sampler_name:'k_euler_a',n:1},source_image:c.toDataURL('image/jpeg',.92).split(',')[1],source_processing:'img2img',nsfw:false,censor_nsfw:true,r2:false})});
  var j=await r.json();if(!j.id)throw new Error(j.message||'servis isteği almadı');
  if(is){is.id=j.id;is.t=Date.now();yaz('armode-is',JSON.stringify(is))}
  return hordeBekle(j.id,durum,kok,bas)}
/* sıra uzun olabilir: 45 dk beklenir; bağlantı kopsa da (arka plan) denemeye devam eder */
async function hordeBekle(id,durum,kok,bas){
  kok=kok||'https://aihorde.net/api/v2/';var son=Date.now()+45*60000;
  while(Date.now()<son){await Promise.race([bekle(5000),new Promise(function(r){UYAN=r})]);
    if(IPTAL){try{fetch(kok+'generate/status/'+id,{method:'DELETE',headers:bas||{'apikey':'0000000000'}})}catch(x){}throw new Error('durduruldu')}
    var q;try{var c=await fetch(kok+'generate/check/'+id);if(c.status===404)throw 404;q=await c.json()}catch(x){if(x===404)throw new Error('servis isteği sildi');continue}
    if(q.faulted)throw new Error('servis hata verdi');if(q.is_possible===false)throw new Error('şu an uygun gönüllü bilgisayar yok');
    if(q.done){var s;try{s=await (await fetch(kok+'generate/status/'+id)).json()}catch(x){continue}var g=s.generations&&s.generations[0];if(!g||g.censored)throw new Error('servis görüntüyü vermedi');
      return g.img.slice(0,4)==='http'?g.img:'data:image/webp;base64,'+g.img}
    durum('sırada '+(q.queue_position||0)+' · yaklaşık '+Math.ceil((q.wait_time||0)/60)+' dk')}
  throw new Error('zaman aşımı')}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&UYAN)UYAN()});
/* telefonun galerisine (Resimler/ARMODE) yazar; eski APK'da Belgeler'e düşer */
async function galeriyeYaz(jpg,ad){
  if(!window.APK)return '';var P=window.Capacitor.Plugins,veri=jpg.split(',')[1];
  try{await P.Kurulum.galeri({ad:ad,data:veri});return 'Galeri'}catch(x){}
  try{await P.Filesystem.writeFile({path:ad,data:veri,directory:'DOCUMENTS'});return 'Belgeler'}catch(x){return ''}}
/* küçük durum etiketi: ekranı kapatmaz */
function cip(){var e=document.getElementById('rnCip');if(e)return e;e=document.createElement('div');e.id='rnCip';
  e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top));z-index:9200;display:flex;align-items:center;gap:8px;max-width:92vw;padding:4px 4px 4px 12px;border-radius:999px;background:var(--kart);color:var(--yazi);border:1px solid var(--lazer);box-shadow:0 2px 10px rgba(0,0,0,.18);font-size:12px;white-space:nowrap';
  e.innerHTML='<span id="rnDurum"></span><button type="button" class="btn kucuk" id="rnDur" aria-label="Render durdur">'+CIs('kapat')+'</button>';document.body.appendChild(e);
  e.querySelector('#rnDur').onclick=function(){A.durdur()};return e}
function cipSil(){var e=document.getElementById('rnCip');if(e)e.remove()}
A.durdur=function(){if(!mesgul){toast('Süren render yok');return}IPTAL=true;if(GAC)GAC.abort();if(UYAN)UYAN();cipSil();toast('Render durduruldu')};
/* uygulama kapanmışsa: bekleyen AI işini açılışta tamamlar */
async function surdur(){var is=null;try{is=JSON.parse(oku('armode-is')||'null')}catch(x){}
  if(!is||!is.id||mesgul)return;if(Date.now()-is.t>60*60000){yaz('armode-is','');return}
  mesgul=true;IPTAL=false;cip();var durum=function(t){var d=document.getElementById('rnDurum');if(d)d.textContent='Sahne '+is.n+' · '+t};durum('bekleyen render…');
  try{var img=await kucult(await hordeBekle(is.id,durum));sakla(A.renderlar(is.key).concat([{n:is.n,jpg:img,kaynak:'AI Horde',t:Date.now()}]),is.key);
    var y=await galeriyeYaz(img,'ARMODE-Sahne'+is.n+'-'+Date.now()+'.jpg');toast('Sahne '+is.n+' render hazır'+(y?' · '+y+'’e kaydedildi':''))}
  catch(x){if(!IPTAL)toast('Bekleyen render alınamadı')}
  yaz('armode-is','');cipSil();mesgul=false}
setTimeout(surdur,2500);
async function kucult(src){try{var m=await new Promise(function(ok,no){var i=new Image();i.crossOrigin='anonymous';i.onload=function(){ok(i)};i.onerror=no;i.src=src});
  var k=Math.min(1,1000/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(m,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}catch(x){return src}}
function ust(id){var e=document.getElementById(id);if(e)e.remove();e=document.createElement('div');e.id=id;e.style.cssText='position:fixed;inset:0;z-index:9100;background:var(--kart);color:var(--yazi);overflow-y:auto;padding:calc(10px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom))';document.body.appendChild(e);return e}
A.secim=function(pdf){
  if(!window.RN){toast('Önce Render ekranını açın');return}
  var L=RN.sahneler().slice().sort(function(a,b){return a.n-b.n});if(!L.length){toast('Önce “Sahneyi Kaydet” ile sahne kaydedin');return}
  var e=ust('rnSecim');
  e.innerHTML='<h3 style="margin:0 0 8px">'+(pdf?'Sahneleri tek PDF yap':'Seçili sahneleri renderla')+'</h3>'+L.map(function(q){return '<label style="display:flex;gap:8px;align-items:center;padding:8px 0"><input type="checkbox" data-n="'+q.n+'" checked> Sahne '+q.n+(q.et?' · '+q.et:'')+(q.iki?' · 2-Nokta':'')+'</label>'}).join('')
    +(pdf?'<input type="checkbox" id="rnAi" style="display:none">':'<label style="display:flex;gap:8px;align-items:center;padding:8px 0"><input type="checkbox" id="rnAi" checked> Ücretsiz AI ile gerçekçi yap</label><div style="font-size:12px;color:var(--soluk);margin-bottom:10px">AI açıkken görüntü internete gönderilir: Gemini anahtarınız varsa Google’a, yoksa AI Horde gönüllü bilgisayarlarına (küçük boyut, sıra beklenebilir).</div>')
    +'<div style="display:flex;gap:8px"><button type="button" class="btn" id="rnVaz">Vazgeç</button><button type="button" class="btn ana" id="rnBasla">'+(pdf?'PDF yap':'Renderla')+'</button></div>';
  document.getElementById('rnVaz').onclick=function(){e.remove()};
  document.getElementById('rnBasla').onclick=function(){var s=[].map.call(e.querySelectorAll('input[data-n]:checked'),function(c){return +c.dataset.n}),ai=document.getElementById('rnAi').checked;e.remove();if(pdf)A.pdf(s);else A.renderla(s,ai)};
};
var mesgul=false;
A.pdf=async function(nolar){
  if(!window.RN){toast('Önce Render ekranını açın');return}
  if(mesgul){toast('Render sürüyor');return}
  var L=RN.sahneler().filter(function(q){return nolar&&nolar.indexOf(q.n)>=0}).sort(function(a,b){return a.n-b.n});
  if(!L.length){toast('En az bir sahne seçin');return}
  mesgul=true;var e=ust('rnBekle');e.innerHTML='<div style="margin-top:40vh;text-align:center">PDF hazırlanıyor…</div>';
  try{var sayf=[],od=(oda()||{}),W=1240,H=1754;
    for(var i=0;i<L.length;i++){var q=Object.assign({},L[i],{px:2400}),jpg=await RN.kare(q);
      var im=await new Promise(function(ok,no){var m=new Image();m.onload=function(){ok(m)};m.onerror=no;m.src=jpg}),c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#111';g.textBaseline='top';g.font='700 34px "IBM Plex Sans",sans-serif';g.fillText('ARMODE · '+(od.ad||'Oda')+' · Sahne '+q.n,70,70);g.font='400 26px "IBM Plex Sans",sans-serif';g.fillStyle='#555';g.fillText(q.et||'',70,118);
      var iw=W-140,ih=iw*im.height/im.width;if(ih>H-300){ih=H-300;iw=ih*im.width/im.height}g.drawImage(im,(W-iw)/2,170,iw,ih);sayf.push(c.toDataURL('image/jpeg',.92))}
    RN.geri();e.remove();pdfGoster(sayf,'ARMODE Sahneler',true)
  }catch(x){try{RN.geri()}catch(_){}e.remove();toast('PDF hazırlanamadı')}
  finally{mesgul=false}};
A.renderla=async function(nolar,ai){
  if(!window.RN){toast('Önce Render ekranını açın');return}
  if(mesgul){toast('Render sürüyor');return}
  var L=RN.sahneler().filter(function(q){return !nolar||nolar.indexOf(q.n)>=0}).sort(function(a,b){return a.n-b.n});
  if(!L.length){toast('Önce “Sahneyi Kaydet” ile sahne kaydedin');return}
  mesgul=true;IPTAL=false;var e=ust('rnBekle');e.innerHTML='<div style="margin-top:40vh;text-align:center">Kareler alınıyor…</div>';
  var durum=function(t){var d=document.getElementById('rnDurum');if(d)d.textContent=t},cikti=[],hata='',yer='';
  try{
    /* oda ve tarif baştan alınır: render sürerken başka ekrana geçilebilir */
    var key=anahtar(),metin=ai?tarif():'',kareler=[];for(var i=0;i<L.length;i++){kareler.push({n:L[i].n,jpg:await RN.kare(L[i])})}
    RN.geri();e.remove();cip();
    if(ai)toast('Render arka planda · geri dönebilirsiniz, uygulamayı kapatmayın');
    for(i=0;i<kareler.length;i++){var k=kareler[i],son=null,kaynak='3B kare';
      if(ai&&!IPTAL){durum('Sahne '+k.n+' AI render…');
        try{son=await gemini(k.jpg,metin);if(son)kaynak='Gemini';else if(!IPTAL){son=await horde(k.jpg,function(t){durum('Sahne '+k.n+' · '+t)},metin,{n:k.n,key:key});kaynak='AI Horde'}}catch(x){hata=IPTAL?'':x.message||'bağlantı yok';son=null}
        yaz('armode-is','')}
      if(IPTAL)break;
      var sonuc={n:k.n,jpg:await kucult(son||k.jpg),kaynak:son?kaynak:'3B kare'};cikti.push(sonuc);
      sonuc.t=Date.now();sakla(A.renderlar(key).concat([sonuc]),key);
      yer=await galeriyeYaz(sonuc.jpg,'ARMODE-Sahne'+k.n+'-'+Date.now()+'.jpg')||yer}
    if(!IPTAL){cipSil();
      if(hata)toast('AI render olmadı ('+hata+') · 3B kare kondu');else toast('Render hazır'+(yer?' · '+yer+'’e kaydedildi':' · render galerisinde'))}
  }catch(x){e.remove();cipSil();toast('Render alınamadı')}
  finally{mesgul=false}};
A.galeri=function(L){
  L=(L||A.renderlar()).slice().reverse();if(!L.length){toast('Henüz render yok');return}
  var e=ust('rnGaleri');
  e.innerHTML='<div style="display:flex;align-items:center;margin-bottom:8px"><b style="flex:1">Render galerisi</b><button type="button" class="btn kucuk" id="glX">'+CIs('kapat')+'</button></div>'
    +L.map(function(q,i){return '<div style="margin-bottom:14px"><img src="'+q.jpg+'" style="width:100%;border-radius:10px;display:block"><div style="display:flex;align-items:center;gap:8px;margin-top:6px"><span style="flex:1;font-size:13px">Sahne '+q.n+' · '+q.kaynak+'</span><button type="button" class="btn kucuk" data-i="'+i+'">Kaydet</button></div></div>'}).join('')
    +'<div style="font-size:12px;color:var(--soluk)">Bu görüntüler imalat paftasının 2. sayfasına konur.</div>';
  e.onclick=async function(ev){var b=ev.target.closest('button');if(!b)return;if(b.id==='glX'){e.remove();return}
    var q=L[+b.dataset.i],ad='ARMODE-Sahne'+q.n+'-'+Date.now()+'.jpg',Pl=window.APK?window.Capacitor.Plugins:null;
    var nm=await new Promise(function(ok){adSor(oneriAd('Sahne '+q.n,true),'jpg',ok,function(){ok(null)})});if(nm==null)return;ad=nm+'.jpg';
    try{if(Pl&&Pl.Filesystem){var y=await galeriyeYaz(q.jpg,ad);toast(y?y+'’e kaydedildi':'Kaydedilemedi')}
      else{var a=document.createElement('a');a.href=q.jpg;a.download=ad;document.body.appendChild(a);a.click();a.remove();toast('İndirildi')}}catch(x){toast('Kaydedilemedi')}};
};
window.ARM6=A;
})();
