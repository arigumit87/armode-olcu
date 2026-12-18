/* ARMODE Ölçü · Fotoğraf ölçü: fotoğraf çek/seç, parmak veya kalemle çizgi/nokta çiz, her çizgiye ölçü gir, kaydet */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
var ov=null,cv,cx,img=null,items=[],sel=-1,tool='cizgi',kayitId=null,kayitAd='',cur=null,W=0,H=0,box={x:0,y:0,w:0,h:0};
var COL='#d946ef',SELC='#22d3ee';
/* ---- IndexedDB ---- */
function db(){return new Promise(function(ok,no){var r=indexedDB.open('armodeFoto',1);r.onupgradeneeded=function(){r.result.createObjectStore('k',{keyPath:'id'})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}})}
function dbYaz(o){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction('k','readwrite');t.objectStore('k').put(o);t.oncomplete=ok;t.onerror=function(){no(t.error)}})})}
function dbHepsi(){return db().then(function(d){return new Promise(function(ok,no){var r=d.transaction('k').objectStore('k').getAll();r.onsuccess=function(){ok(r.result||[])};r.onerror=function(){no(r.error)}})})}
function dbSil(id){return db().then(function(d){return new Promise(function(ok){var t=d.transaction('k','readwrite');t.objectStore('k').delete(id);t.oncomplete=ok})})}
function toast(m){try{window.toast(m)}catch(x){}}
function ik(p){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'}
/* ---- arayüz ---- */
function kur(){
  if(ov)return;
  var st=document.createElement('style');
  st.textContent='#fotoOv{position:fixed;inset:0;z-index:9000;background:#0b0d12;color:#fff;display:none;flex-direction:column;font-family:inherit}#fotoOv.ac{display:flex}'
   +'#fotoOv .fUst,#fotoOv .fAlt{display:flex;gap:6px;padding:8px;flex-wrap:wrap;align-items:center;background:#12151c}#fotoOv .fUst{justify-content:space-between}'
   +'#fotoOv button{background:#1d212b;color:#fff;border:1px solid #2c3240;border-radius:10px;min-height:40px;padding:0 12px;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:14px}'
   +'#fotoOv button.on{border-color:'+SELC+';color:'+SELC+'}#fotoOv input{background:#0b0d12;color:#fff;border:1px solid #2c3240;border-radius:10px;min-height:40px;padding:0 10px;font:inherit;font-size:16px;min-width:0}'
   +'#fotoOv .fTuval{flex:1;min-height:0;position:relative;touch-action:none}#fotoOv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}'
   +'#fotoOv .fBos{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;text-align:center;padding:24px;color:#aab}'
   +'#fotoOv .fListe{position:absolute;inset:0;background:#0b0d12;overflow:auto;padding:10px;display:none}#fotoOv .fListe.ac{display:block}'
   +'#fotoOv .fKy{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid #2c3240;border-radius:12px;margin-bottom:8px}#fotoOv .fKy img{width:64px;height:48px;object-fit:cover;border-radius:6px}#fotoOv .fKy b{flex:1;font-weight:500}';
  document.head.appendChild(st);
  ov=document.createElement('div');ov.id='fotoOv';
  ov.innerHTML='<div class="fUst"><button type="button" id="fKapat">'+ik('<path d="M15 5l-7 7 7 7"/>')+'Geri</button>'
   +'<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="fCizgi" class="on">'+ik('<path d="M5 19L19 5M5 19v0M19 5v0"/>')+'Çizgi</button><button type="button" id="fNokta">'+ik('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>')+'Nokta</button><button type="button" id="fGeri">'+ik('<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>')+'Geri al</button></div></div>'
   +'<div class="fTuval" id="fTuval"><canvas id="fCv"></canvas><div class="fBos" id="fBos"><div>Fotoğraf çekin ya da seçin; parmağınızla veya kalemle ölçüsünü alacağınız çizgileri çizip her birine ölçü girin.</div><button type="button" id="fCek">'+ik('<path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>')+'Fotoğraf çek / seç</button><button type="button" id="fKay2">Kayıtlı fotoğraflar</button></div><div class="fListe" id="fListe"></div></div>'
   +'<div class="fAlt" id="fAlt" style="display:none"><input id="fDeg" type="text" inputmode="decimal" placeholder="Ölçü (cm)" style="width:110px"><input id="fAd" type="text" placeholder="Ad (tavan, pencere...)" style="flex:1;min-width:110px"><button type="button" id="fSil">Sil</button></div>'
   +'<div class="fAlt" id="fAlt2" style="display:none"><button type="button" id="fYeni">'+ik('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/>')+'Yeni foto</button><button type="button" id="fKay">'+ik('<path d="M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7"/>')+'Kaydet</button><button type="button" id="fGor">'+ik('<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>')+'Görsel</button><button type="button" id="fKl">Kayıtlar</button></div>'
   +'<input id="fDos" type="file" accept="image/*" style="display:none">';
  document.body.appendChild(ov);
  cv=$('fCv');cx=cv.getContext('2d');
  $('fKapat').onclick=kapat;$('fCek').onclick=$('fYeni').onclick=function(){$('fDos').value='';$('fDos').click()};
  $('fDos').onchange=function(){var f=this.files&&this.files[0];if(f)yukle(f)};
  $('fCizgi').onclick=function(){arac('cizgi')};$('fNokta').onclick=function(){arac('nokta')};
  $('fGeri').onclick=geriAl;$('fKay').onclick=kaydet;$('fGor').onclick=gorsel;$('fSil').onclick=sil;
  $('fKl').onclick=$('fKay2').onclick=liste;
  $('fDeg').oninput=function(){if(sel>=0){items[sel].v=this.value;ciz()}};
  $('fAd').oninput=function(){if(sel>=0){items[sel].n=this.value;ciz()}};
  $('fDeg').onkeydown=$('fAd').onkeydown=function(e){if(e.key==='Enter'){this.blur();secimiBirak()}};
  cv.addEventListener('pointerdown',pd);cv.addEventListener('pointermove',pm);cv.addEventListener('pointerup',pu);cv.addEventListener('pointercancel',pu);
  window.addEventListener('resize',function(){if(ov.classList.contains('ac'))boyut()});
}
function arac(t){tool=t;$('fCizgi').classList.toggle('on',t==='cizgi');$('fNokta').classList.toggle('on',t==='nokta')}
function yukle(f){
  var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){var m=1600,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    var i2=new Image();i2.onload=function(){img=i2;items=[];sel=-1;kayitId=null;kayitAd='';goster()};i2.src=c.toDataURL('image/jpeg',.82)};
  im.onerror=function(){toast('Fotoğraf açılamadı')};im.src=u}
function goster(){$('fBos').style.display=img?'none':'flex';$('fListe').classList.remove('ac');$('fAlt2').style.display=img?'flex':'none';secimiBirak();boyut()}
function boyut(){var t=$('fTuval'),r=t.getBoundingClientRect(),d=window.devicePixelRatio||1;W=r.width;H=r.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cx.setTransform(d,0,0,d,0,0);
  if(img){var k=Math.min(W/img.width,H/img.height);box={w:img.width*k,h:img.height*k};box.x=(W-box.w)/2;box.y=(H-box.h)/2}ciz()}
function P(p){return {x:box.x+p.x*box.w,y:box.y+p.y*box.h}}
function N(e){var r=cv.getBoundingClientRect(),x=(e.clientX-r.left-box.x)/box.w,y=(e.clientY-r.top-box.y)/box.h;return {x:Math.max(0,Math.min(1,x)),y:Math.max(0,Math.min(1,y))}}
function etiket(it){var s=(it.n?it.n+' ':'')+(it.v?it.v+' cm':'');return s}
function ciz(){if(!cx)return;cx.clearRect(0,0,W,H);if(!img)return;cx.drawImage(img,box.x,box.y,box.w,box.h);ciz2(cx,P,items.concat(cur?[cur]:[]),sel,1)}
function ciz2(c,p,L,s,k){
  L.forEach(function(it,i){var a=p(it.a),b=it.b?p(it.b):null,on=i===s;c.lineWidth=(on?4:3)*k;c.strokeStyle=on?SELC:COL;c.fillStyle=c.strokeStyle;c.lineCap='round';
    if(b){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();[a,b].forEach(function(q){var dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l*9*k,ny=dx/l*9*k;c.beginPath();c.moveTo(q.x-nx,q.y-ny);c.lineTo(q.x+nx,q.y+ny);c.stroke()})}
    else{c.beginPath();c.arc(a.x,a.y,6*k,0,7);c.fill()}
    var t=etiket(it);if(t){var m=b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:{x:a.x,y:a.y-16*k};c.font=(14*k)+'px sans-serif';var w=c.measureText(t).width+14*k;c.fillStyle='rgba(255,255,255,.95)';c.fillRect(m.x-w/2,m.y-12*k,w,24*k);c.fillStyle='#10131a';c.textAlign='center';c.textBaseline='middle';c.fillText(t,m.x,m.y);c.textAlign='start'}})}
/* ---- dokunma ---- */
function dist(px,py,a,b){if(!b)return Math.hypot(px-a.x,py-a.y);var dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/l)):0;return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)}
function bul(e){var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,en=-1,ed=22;items.forEach(function(it,i){var d=dist(x,y,P(it.a),it.b?P(it.b):null);if(d<ed){ed=d;en=i}});return en}
var bas=null;
function pd(e){if(!img)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}var h=bul(e);if(h>=0){sec(h);bas=null;return}
  var p=N(e);bas={p:p,x:e.clientX,y:e.clientY};if(tool==='cizgi')cur={a:p,b:p,v:'',n:''}}
function pm(e){if(!bas||!cur)return;cur.b=N(e);ciz()}
function pu(e){if(!bas)return;var uz=Math.hypot(e.clientX-bas.x,e.clientY-bas.y);
  if(tool==='cizgi'&&cur){if(uz>14){items.push({a:cur.a,b:cur.b,v:'',n:''});cur=null;sec(items.length-1,true)}else{cur=null;secimiBirak()}}
  else if(tool==='nokta'){if(uz<14){items.push({a:bas.p,v:'',n:''});sec(items.length-1,true)}}
  bas=null;cur=null;ciz()}
function sec(i,odak){sel=i;$('fAlt').style.display='flex';$('fDeg').value=items[i].v||'';$('fAd').value=items[i].n||'';ciz();if(odak)setTimeout(function(){$('fDeg').focus()},50)}
function secimiBirak(){sel=-1;$('fAlt').style.display='none';ciz()}
function sil(){if(sel>=0){items.splice(sel,1);secimiBirak()}}
function geriAl(){if(items.length){items.pop();secimiBirak()}}
/* ---- kayıt ---- */
function kaydet(){if(!img)return;var ad=kayitAd||prompt('Kayıt adı (oda, tavan...)','')||'Fotoğraf ölçü';kayitAd=ad;kayitId=kayitId||('f'+Date.now());
  dbYaz({id:kayitId,ad:ad,t:Date.now(),img:img.src,items:items}).then(function(){toast('Kaydedildi · '+ad+' · '+items.length+' ölçü')}).catch(function(){toast('Kaydedilemedi')})}
function liste(){var L=$('fListe');L.classList.add('ac');L.innerHTML='<div style="padding:6px 0"><button type="button" id="fLk">Kapat</button></div><div id="fLi">Yükleniyor...</div>';$('fLk').onclick=function(){L.classList.remove('ac')};
  dbHepsi().then(function(a){a.sort(function(x,y){return y.t-x.t});var h=$('fLi');if(!a.length){h.textContent='Kayıtlı fotoğraf yok';return}
    h.innerHTML=a.map(function(k){var n=(k.items||[]).filter(function(i){return i.v}).length;return '<div class="fKy"><img src="'+k.img+'" alt=""><b data-ac="'+k.id+'">'+k.ad+'<br><small style="color:#99a">'+new Date(k.t).toLocaleDateString('tr-TR')+' · '+n+' ölçü</small></b><button type="button" data-sl="'+k.id+'">Sil</button></div>'}).join('');
    h.onclick=function(e){var s=e.target.closest('[data-sl]'),o=e.target.closest('[data-ac]');if(s){if(confirm('Silinsin mi?'))dbSil(s.dataset.sl).then(liste)}else if(o){var k=a.filter(function(q){return q.id===o.dataset.ac})[0],i2=new Image();i2.onload=function(){img=i2;items=k.items||[];kayitId=k.id;kayitAd=k.ad;goster()};i2.src=k.img}}})}
function gorsel(){if(!img)return;var c=document.createElement('canvas');c.width=img.width;c.height=img.height;var g=c.getContext('2d');g.drawImage(img,0,0);var k=Math.max(1,img.width/900);ciz2(g,function(p){return {x:p.x*img.width,y:p.y*img.height}},items,-1,k);
  c.toBlob(function(b){var f=new File([b],(kayitAd||'foto-olcu').replace(/[^\wığüşöçİĞÜŞÖÇ .-]/g,'')+'.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(function(){});else{var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click()}},'image/png')}
/* ---- aç / kapat / ses ---- */
function ac(){kur();ov.classList.add('ac');goster();toast('Fotoğraf ölç')}
function kapat(){if(ov)ov.classList.remove('ac')}
function acik(){return !!ov&&ov.classList.contains('ac')}
function ses(s){
  if(/^(geri|kapat|çık)$/.test(s)){kapat();return true}
  if(/^(fotoğraf çek|fotoğraf seç|yeni fotoğraf)$/.test(s)){$('fDos').click();return true}
  if(/^kaydet$/.test(s)){kaydet();return true}
  if(/^geri al$/.test(s)){geriAl();return true}
  if(/^(sil|seçileni sil)$/.test(s)){sil();return true}
  if(/^çizgi( aracı)?$/.test(s)){arac('cizgi');return true}
  if(/^nokta( aracı)?$/.test(s)){arac('nokta');return true}
  if(/^(görsel|görseli (paylaş|indir)|paylaş)$/.test(s)){gorsel();return true}
  if(/^(kayıtlar|kayıtlı fotoğraflar)$/.test(s)){liste();return true}
  var m=s.match(/^(?:ölçü )?(\d+(?:[.,]\d+)?)(?: (?:cm|santim|santimetre))?$/);
  if(m&&sel>=0){items[sel].v=m[1].replace(',','.');$('fDeg').value=items[sel].v;ciz();return true}
  var n=s.match(/^ad (.+)$/);if(n&&sel>=0){items[sel].n=n[1];$('fAd').value=n[1];ciz();return true}
  return false}
window.FOTO={ac:ac,kapat:kapat,acik:acik,ses:ses};
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-gfo]'))ac()});
})();
