/* ARMODE Ölçü – Tefriş planı: odanın üstten, zemin dokulu ve eşyalı sunum planı.
   Duvar, kapı, pencere, kolon ve modüller odanın kendi ölçülerinden gelir; burada yalnız zemin ve eşya eklenir.
   Kayıt odanın içinde: o.yp={z:zemin, zb:{bölme sırası:zemin}, es:[{k:tür, x,y:merkez mm, a:açı°, w,d:mm, c:renk}]}
   Bu alan SketchUp aktarımını etkilemez.
   Kat planı: KO={ad, g:katgeo.js çıktısı, yp, sakla(), yenile()} verilirse oda yerine bütün daire çizilir (AutoCAD projesi ekranı ve ARMODE paneli). */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},PI=Math.PI;
var A={w:0},G=null,V={s:.1,x:0,y:0},SEC=-1,BLG=-1,TAB='',KAT='salon',TUS=null,GE=[],IL=[],PT={},SUR=null,RAF=0,DUR=0;
var KO=null;function od(){return KO||oda()}
var AY={olcu:1,ad:1,mod:1,golge:1,duvar:0};
try{Object.assign(AY,JSON.parse(localStorage.getItem('armode_ypl')||'{}'))}catch(x){}
function ayYaz(){try{localStorage.setItem('armode_ypl',JSON.stringify(AY))}catch(x){}}
var DUV=[['Antrasit','#3f444b'],['Gri','#8a9098'],['Siyah','#17191c']];
var RNK=[['Gri','#c3c8ce'],['Beyaz','#f3f5f7'],['Antrasit','#5a616b'],['Mavi','#7391b0'],['Turkuaz','#2f7f86'],['Yeşil','#7f9c88'],['Ceviz','#7a5233'],['Meşe','#b98d5a']];

/* ---- zemin dokuları (K: 1 mm kaç piksel) ---- */
var K=.4,DOKU={};
function rast(t){return function(){t=(t*16807)%2147483647;return t/2147483647}}
function ton(h,k){var n=parseInt(h.slice(1),16),f=function(v){return Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)))};return 'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'}
function tahta(g,x,y,w,h,renk,r,dik){g.fillStyle=ton(renk,(r()-.5)*.2);g.fillRect(x,y,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.lineWidth=.8;
  for(var i=0;i<4;i++){g.strokeStyle='rgba(60,35,15,'+(.05+r()*.08)+')';var p=r();g.beginPath();if(dik){g.moveTo(x+w*p,y);g.lineTo(x+w*(p+(r()-.5)*.2),y+h)}else{g.moveTo(x,y+h*p);g.lineTo(x+w,y+h*(p+(r()-.5)*.2))}g.stroke()}
  g.restore();g.strokeStyle='rgba(50,30,15,.3)';g.lineWidth=.8;g.strokeRect(x,y,w,h)}
function parke(renk){return {m:1200,c:function(g,k){var r=rast(77);for(var i=0;i<8;i++){var y=i*150*k,kay=(i%2)*600*k;tahta(g,kay,y,1200*k,150*k,renk,r);if(kay){var r2=rast(200+i),r3=rast(200+i);tahta(g,kay,y,1200*k,150*k,renk,r2);tahta(g,kay-1200*k,y,1200*k,150*k,renk,r3)}}}}}
function balik(renk){return {m:1000,ac:45,c:function(g,k){var u=100*k,n=5;for(var q=-n;q<=3*n;q++)[-2*n,0,2*n].forEach(function(s){var j=((q%10)+10)%10,ra=rast(31+j*97),rb=rast(501+j*89);
    tahta(g,(q+s)*u,q*u,n*u,u,renk,ra);tahta(g,(q+n+s)*u,(q-n+1)*u,u,n*u,renk,rb,1)})}}}
function karo(renk,mm,derz,dam){return {m:mm*2,c:function(g,k){var r=rast(mm),b=mm*k;for(var i=0;i<2;i++)for(var j=0;j<2;j++){g.fillStyle=ton(renk,(r()-.5)*.08);g.fillRect(i*b,j*b,b,b);if(dam){g.strokeStyle='rgba(90,100,110,.14)';g.lineWidth=1;for(var q=0;q<2;q++){g.beginPath();g.moveTo(i*b+r()*b,j*b);g.quadraticCurveTo(i*b+r()*b,j*b+b/2,i*b+r()*b,j*b+b);g.stroke()}}g.strokeStyle=derz;g.lineWidth=1.2;g.strokeRect(i*b,j*b,b,b)}}}}
var ZEM={mese:['Meşe parke',parke('#c8a47a')],ceviz:['Ceviz parke',parke('#8a6245')],griparke:['Gri parke',parke('#b4b0aa')],balik:['Balıksırtı',balik('#c2a07a')],balikgri:['Gri balıksırtı',balik('#aeaba6')],
  porselen:['Beyaz porselen',karo('#eef0f2',600,'rgba(120,130,140,.45)',1)],serami:['Gri seramik',karo('#c5c9cd',600,'rgba(90,98,106,.5)')],kucuk:['Küçük karo',karo('#e2e8ec',300,'rgba(110,125,138,.5)')],tas:['Dış mekân taşı',karo('#a5a8ab',400,'rgba(70,75,80,.55)',1)],duz:['Düz beyaz',{m:100,c:function(g,k){g.fillStyle='#fff';g.fillRect(0,0,100*k,100*k)}}]};
function doku(g,z){var t=(ZEM[z]||ZEM.mese)[1],c=DOKU[z];if(!c){c=document.createElement('canvas');c.width=c.height=Math.round(t.m*K);t.c(c.getContext('2d'),K);DOKU[z]=c}
  var p=g.createPattern(c,'repeat'),m=new DOMMatrix();if(t.ac)m=m.rotate(t.ac);p.setTransform(m.scale(1/K));return p}
function zeminOto(ad){ad=String(ad||'').toLocaleLowerCase('tr-TR');
  if(/banyo|wc|tuvalet|lavabo|duş|çamaşır/.test(ad))return 'kucuk';if(/mutfak|kiler/.test(ad))return 'serami';if(/balkon|teras|veranda|bahçe/.test(ad))return 'tas';if(/antre|hol|koridor|giriş|vestiyer/.test(ad))return 'balik';return 'mese'}

/* ---- eşyalar: yerel çizim, arka kenar y=0 (duvar tarafı), ölçüler mm ---- */
function rr(g,x,y,w,h,r,f,s){r=Math.max(0,Math.min(r||0,w/2,h/2));g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(f){g.fillStyle=f;g.fill()}if(s!==0){g.strokeStyle=s||'rgba(20,25,30,.45)';g.lineWidth=9;g.stroke()}}
function da(g,x,y,rx,ry,f,s){g.beginPath();g.ellipse(x,y,rx,ry||rx,0,0,2*PI);if(f){g.fillStyle=f;g.fill()}if(s!==0){g.strokeStyle=s||'rgba(20,25,30,.45)';g.lineWidth=9;g.stroke()}}
function cz(g,l,s,w){g.beginPath();l.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1])});g.strokeStyle=s||'rgba(20,25,30,.35)';g.lineWidth=w||8;g.stroke()}
function ahsap(g,x,y,w,h,f,r){rr(g,x,y,w,h,r||12,f);var R=rast(Math.round(w+h));g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(var i=0;i<5;i++){var p=R();cz(g,w>h?[[x,y+h*p],[x+w,y+h*(p+.05)]]:[[x+w*p,y],[x+w*(p+.05),y+h]],'rgba(30,15,5,.13)',6)}g.restore()}
function yastik(g,x,y,w,h,f){rr(g,x,y,w,h,Math.min(w,h)*.3,f)}
function yatak(n){return function(g,w,d,f){rr(g,0,0,w,90,20,'#7a5233');rr(g,20,80,w-40,d-90,60,'#ffffff');var b=(w-40)/n;for(var i=0;i<n;i++)yastik(g,20+i*b+b*.1,130,b*.8,Math.min(400,d*.2),'#eef1f4');rr(g,10,d*.34,w-20,d*.66-10,50,f);rr(g,10,d*.34,w-20,d*.1,30,ton(f,.35));cz(g,[[w*.18,d*.5],[w*.25,d*.96]],'rgba(20,25,30,.12)');cz(g,[[w*.7,d*.48],[w*.62,d*.97]],'rgba(20,25,30,.12)')}}
function koltuk(n){return function(g,w,d,f){var k=Math.min(200,w*.16),s=Math.min(230,d*.27),b=(w-2*k)/n;rr(g,0,0,w,d,90,ton(f,-.12));for(var i=0;i<n;i++){rr(g,k+i*b+6,s-10,b-12,d-s-20,45,ton(f,.12));rr(g,k+i*b+14,40,b-28,s+30,55,f)}rr(g,0,60,k,d-60,70,f);rr(g,w-k,60,k,d-60,70,f)}}
function sandalye(g,x,y,a,f){g.save();g.translate(x,y);g.rotate(a);rr(g,-215,-210,430,420,70,f);rr(g,-215,-235,430,80,35,ton(f,-.25));g.restore()}
function masa(g,x,y,w,h,f){ahsap(g,x,y,w,h,f,25)}
/* [ad, genişlik, derinlik, çizim, {v:duvara yaslanır, r:varsayılan renk, b:pencere önüne konmaz, z:0 altta, i:dar kenar}] */
var ES={
 koltuk3:['Üçlü koltuk',2200,950,koltuk(3),{v:1,r:0}],koltuk2:['İkili koltuk',1650,950,koltuk(2),{v:1,r:0}],berjer:['Berjer',800,850,koltuk(1),{r:4}],
 kose:['Köşe koltuk',2800,2000,function(g,w,d,f){var k=Math.min(950,d*.5);g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,k);g.lineTo(k,k);g.lineTo(k,d);g.lineTo(0,d);g.closePath();g.fillStyle=ton(f,-.12);g.fill();g.strokeStyle='rgba(20,25,30,.45)';g.lineWidth=9;g.stroke();var n=Math.max(1,Math.round((w-k-180)/750)),b=(w-k-180)/n,i;rr(g,220,220,k-240,k-240,45,ton(f,.12));for(i=0;i<n;i++){rr(g,k+i*b+6,220,b-12,k-240,45,ton(f,.12));rr(g,k+i*b+14,40,b-28,240,55,f)}var m=Math.max(1,Math.round((d-k)/800)),c=(d-k-20)/m;for(i=0;i<m;i++){rr(g,220,k+i*c+6,k-240,c-12,45,ton(f,.12));rr(g,40,k+i*c+14,240,c-28,55,f)}rr(g,w-180,50,180,k-50,60,f);rr(g,40,40,240,k-60,55,f)},{v:1,r:0}],
 sehpa:['Orta sehpa',1100,600,function(g,w,d,f){masa(g,0,0,w,d,f);rr(g,w*.3,d*.3,w*.25,d*.35,8,'#eef1f4')},{r:6}],yansehpa:['Yan sehpa',450,450,function(g,w,d,f){da(g,w/2,d/2,w/2,d/2,f);da(g,w/2,d/2,w*.2,d*.2,'#f7f8f9')},{r:6}],
 tv:['TV ünitesi',2000,400,function(g,w,d,f){ahsap(g,0,0,w,d,f);rr(g,w*.18,d*.3,w*.64,70,10,'#1b1e22')},{v:1,r:6}],kitaplik:['Kitaplık',1000,320,function(g,w,d,f){ahsap(g,0,0,w,d,f);var R=rast(9),x=40;while(x<w-90){var b=35+R()*45;g.fillStyle=['#7391b0','#5a616b','#c3c8ce','#2f7f86','#f3f5f7'][Math.floor(R()*5)];g.fillRect(x,50,b,d*.6);x+=b+6}},{v:1,r:6,b:1}],
 hali:['Halı',2400,1700,function(g,w,d,f){rr(g,0,0,w,d,10,ton(f,.45));rr(g,90,90,w-180,d-180,6,null,ton(f,-.1));rr(g,150,150,w-300,d-300,6,ton(f,.6),ton(f,.05));for(var x=30;x<w;x+=60){cz(g,[[x,-30],[x,0]],ton(f,-.1),8);cz(g,[[x,d],[x,d+30]],ton(f,-.1),8)}},{r:3,z:0}],
 cift:['Çift kişilik yatak',1700,2100,yatak(2),{v:1,r:3}],tek:['Tek kişilik yatak',1000,2050,yatak(1),{v:1,r:5}],komodin:['Komodin',500,400,function(g,w,d,f){ahsap(g,0,0,w,d,f);da(g,w/2,d/2,110,110,'#fdfdfd');da(g,w/2,d/2,45,45,'#dfe5ea')},{v:1,r:6}],
 gardirop:['Gardırop',1800,600,function(g,w,d,f){rr(g,0,0,w,d,8,f);cz(g,[[40,d*.45],[w-40,d*.45]],'#5a616b',16);for(var x=100;x<w-60;x+=130)cz(g,[[x,d*.14],[x+35,d*.78]],'rgba(20,25,30,.4)',14);cz(g,[[0,d-40],[w,d-40]])},{v:1,r:1,b:1}],
 sifonyer:['Şifonyer',1100,450,function(g,w,d,f){ahsap(g,0,0,w,d,f);cz(g,[[w/2,d-50],[w/2,d]]);rr(g,w*.2,40,w*.6,60,20,'#dce6ee')},{v:1,r:6}],
 masa4:['Yemek masası 4 kişilik',1300,1650,function(g,w,d,f){var y=(d-850)/2;y=Math.max(300,y);[.28,.72].forEach(function(q){sandalye(g,w*q,240,0,'#c3c8ce');sandalye(g,w*q,d-240,PI,'#c3c8ce')});masa(g,0,y+50,w,d-2*y-100,f)},{r:6}],
 masa6:['Yemek masası 6 kişilik',1800,1700,function(g,w,d,f){[.18,.5,.82].forEach(function(q){sandalye(g,w*q,240,0,'#c3c8ce');sandalye(g,w*q,d-240,PI,'#c3c8ce')});var y=Math.max(300,(d-900)/2);masa(g,0,y,w,d-2*y,f)},{r:6}],
 yuvarlak:['Yuvarlak masa',1700,1700,function(g,w,d,f){for(var i=0;i<4;i++){var a=i*PI/2;sandalye(g,w/2+Math.sin(a)*(w/2-240),d/2-Math.cos(a)*(d/2-240),a,'#c3c8ce')}da(g,w/2,d/2,w*.31,d*.31,f);da(g,w/2,d/2,80,80,'#7f9c88')},{r:6}],
 tezgah:['Mutfak tezgâhı',2400,600,function(g,w,d,f){rr(g,0,0,w,d,8,f);var q=Math.min(560,w*.3);rr(g,w*.1,d*.2,Math.min(760,w*.34),d*.58,35,'#c9d0d6');da(g,w*.1+Math.min(760,w*.34)*.35,d*.5,22,22,'#6b737c',0);rr(g,w*.1+Math.min(760,w*.34)*.35-12,d*.05,24,d*.24,10,'#7d868f',0);var x=w*.94-q;rr(g,x,d*.13,q,d*.72,20,'#2a2e33');[[.27,.3],[.73,.3],[.27,.7],[.73,.7]].forEach(function(c,j){da(g,x+q*c[0],d*(.13+.72*c[1]),j%3?62:82,0,null,'#aab2ba')});cz(g,[[0,d-30],[w,d-30]])},{v:1,r:1}],
 /* L mutfak: buzdolabı + ocak + tezgâh arka kolda, evye sol kolda; e.t=1 aynalı (sağ köşe) */
 lmutfak:['L mutfak',2700,2100,function(g,w,d,f){var k=LK.lmutfak(w,d),B=Math.min(700,w*.28);g.beginPath();[[0,0],[w,0],[w,k],[k,k],[k,d],[0,d]].forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1])});g.closePath();g.fillStyle=f;g.fill();g.strokeStyle='rgba(20,25,30,.45)';g.lineWidth=9;g.stroke();
  rr(g,w-B,0,B,k+30,18,'#d3d8dd');cz(g,[[w-B+50,k*.45],[w-50,k*.45]],'rgba(20,25,30,.25)');rr(g,w-B,k-25,B,55,12,'#b4bbc2');
  var q=Math.min(560,(w-B-k)*.75),x=k+(w-B-k-q)/2;rr(g,x,k*.13,q,k*.72,20,'#2a2e33');[[.27,.3],[.73,.3],[.27,.7],[.73,.7]].forEach(function(c,j){da(g,x+q*c[0],k*(.13+.72*c[1]),j%3?62:82,0,null,'#aab2ba')});
  var u=Math.min(760,(d-k)*.7),y=k+(d-k-u)/2;rr(g,k*.2,y,k*.58,u,35,'#c9d0d6');da(g,k*.5,y+u*.4,22,22,'#6b737c',0);rr(g,k*.05,y+u*.4-12,k*.24,24,10,'#7d868f',0);
  cz(g,[[k-30,d],[k-30,k-30],[w-B,k-30]])},{v:1,r:1}],
 ada:['Ada tezgâh',1800,900,function(g,w,d,f){rr(g,0,0,w,d,15,f);cz(g,[[w*.1,d*.2],[w*.4,d*.55],[w*.55,d*.9]],'rgba(90,100,110,.2)',7);cz(g,[[w*.6,d*.05],[w*.8,d*.6]],'rgba(90,100,110,.2)',7)},{r:1}],
 tabure:['Bar taburesi',400,400,function(g,w,d,f){da(g,w/2,d/2,w/2,d/2,f);da(g,w/2,d/2,w*.34,d*.34,ton(f,.2))},{r:2}],
 buz:['Buzdolabı',700,700,function(g,w,d,f){rr(g,0,0,w,d-40,20,f);rr(g,0,d-60,w,60,12,ton(f,-.15));cz(g,[[60,d*.45],[w-60,d*.45]],'rgba(20,25,30,.2)')},{v:1,r:0,b:1}],
 klozet:['Klozet',380,680,function(g,w,d){rr(g,0,0,w,170,25,'#fff');da(g,w/2,170+(d-170)/2,w*.48,(d-170)/2,'#fff');da(g,w/2,190+(d-190)/2,w*.33,(d-190)*.36,'#e6eef3')},{v:1}],
 lavabo:['Lavabo',800,480,function(g,w,d,f){rr(g,0,0,w,d,15,f);da(g,w/2,d*.55,Math.min(w*.32,300),d*.32,'#fff');da(g,w/2,d*.58,22,22,'#8a9098',0);rr(g,w/2-18,30,36,d*.32,14,'#8a9098',0)},{v:1,r:1}],
 dus:['Duş',900,900,function(g,w,d){rr(g,0,0,w,d,20,'#eef4f8','#7391b0');rr(g,45,45,w-90,d-90,15,'#fbfdfe','rgba(115,145,176,.5)');da(g,w/2,d/2,40,40,'#8a9098');da(g,170,170,95,95,'#d5dbe0');cz(g,[[100,d-160],[w-100,d-160]],'rgba(115,145,176,.3)')},{v:1}],
 kuvet:['Küvet',1700,750,function(g,w,d){rr(g,0,0,w,d,30,'#fff');rr(g,70,70,w-140,d-140,240,'#e8f1f6');da(g,190,d/2,28,28,'#8a9098');rr(g,20,d/2-60,40,120,12,'#8a9098',0)},{v:1}],
 camasir:['Çamaşır makinesi',600,600,function(g,w,d){rr(g,0,0,w,d,20,'#f7f9fa');da(g,w/2,d*.52,w*.32,d*.32,'#dbe5ec');rr(g,30,25,w-60,70,10,'#cfd6dc')},{v:1}],
 calisma:['Çalışma masası',1300,1050,function(g,w,d,f){sandalye(g,w/2,d-240,PI,'#5a616b');ahsap(g,0,0,w,600,f);rr(g,w*.3,70,w*.4,50,8,'#1b1e22');rr(g,w*.34,300,w*.32,130,10,'#eef1f4')},{v:1,r:7}],
 bitki:['Bitki',550,550,function(g,w,d){da(g,w/2,d/2,w*.24,d*.24,'#8a9098');for(var i=0;i<11;i++){g.save();g.translate(w/2,d/2);g.rotate(i*2*PI/11+(i%2)*.15);da(g,0,-d*.29,w*.085,d*.22*(i%2?1:.82),i%2?'#4f7f5b':'#6b9a72','rgba(20,50,30,.5)');g.restore()}},{}]
};
/* L biçimli eşyanın kol derinliği */
var LK={kose:function(w,d){return Math.min(950,d*.5)},lmutfak:function(w,d){return Math.min(600,d*.45,w*.4)}};
/* 20 m² altındaki odada eşyanın piyasadaki küçük boyu gelir (hepsi gerçek ölçü) */
var KB={koltuk3:[1900,850],koltuk2:[1400,850],kose:[2300,1600],berjer:[700,750],sehpa:[900,500],yansehpa:[400,400],tv:[1500,350],hali:[1800,1200],kitaplik:[800,300],cift:[1600,2000],tek:[900,1950],komodin:[400,350],gardirop:[1500,600],sifonyer:[900,450],masa4:[1100,1300],masa6:[1500,1400],yuvarlak:[1400,1400],tezgah:[2100,600],lmutfak:[2400,1800],ada:[1400,800],buz:[600,650],klozet:[360,600],lavabo:[600,450],dus:[800,800],kuvet:[1500,700],calisma:[1100,1000],bitki:[400,400]};
function boyu(k,b){b=b||(G&&bolge(BLG));return b&&b.m2&&b.m2<20&&KB[k]||[ES[k][1],ES[k][2]]}
/* çarpışma parçaları: L biçimliler iki dikdörtgendir, iç boşluğu serbesttir */
function parca(e){if(!LK[e.k])return [e];var k=LK[e.k](e.w,e.d),a=e.a*PI/180,c=Math.cos(a),s=Math.sin(a),y=e.t?1:-1,f=function(x,m,w,d){return {x:e.x+x*c-m*s,y:e.y+x*s+m*c,w:w,d:d,a:e.a}};return [f(0,-e.d/2+k/2,e.w,k),f(y*(e.w/2-k/2),k/2,k,e.d-k)]}
var KT=[['salon','Salon',['koltuk3','koltuk2','kose','berjer','sehpa','yansehpa','tv','hali','kitaplik','bitki']],['yatak','Yatak odası',['cift','tek','komodin','gardirop','sifonyer','calisma','hali','bitki']],['mutfak','Yemek ve mutfak',['lmutfak','tezgah','masa4','masa6','yuvarlak','ada','tabure','buz','bitki']],['banyo','Banyo',['klozet','lavabo','dus','kuvet','camasir']]];
var SOZ=[['l mutfak|l tezgâh|l tezgah|el mutfak|köşe mutfak','lmutfak'],['üçlü koltuk|üç kişilik koltuk|kanepe','koltuk3'],['ikili koltuk|iki kişilik koltuk','koltuk2'],['köşe koltuk|köşe takımı','kose'],['berjer|tekli koltuk','berjer'],['koltuk','koltuk3'],['yan sehpa','yansehpa'],['orta sehpa|sehpa','sehpa'],['tv ünitesi|televizyon ünitesi|televizyon|tv','tv'],['kitaplık','kitaplik'],['halı','hali'],['bitki|çiçek|saksı','bitki'],
 ['tek kişilik yatak|tek yatak','tek'],['çift kişilik yatak|çift yatak|yatak','cift'],['komodin','komodin'],['gardırop|gardrop|elbise dolabı|dolap','gardirop'],['şifonyer','sifonyer'],['çalışma masası','calisma'],['altı kişilik (?:yemek )?masası?|6 kişilik (?:yemek )?masası?','masa6'],['yuvarlak masa','yuvarlak'],['(?:dört kişilik |4 kişilik )?(?:yemek )?masası?','masa4'],['mutfak tezgâhı|mutfak tezgahı|tezgâh|tezgah','tezgah'],['ada tezgâh|ada tezgah|ada','ada'],['bar taburesi|tabure','tabure'],['buzdolabı|buzdolap','buz'],
 ['klozet|tuvalet','klozet'],['lavabo','lavabo'],['duş|duşakabin|duş teknesi','dus'],['küvet','kuvet'],['çamaşır makinesi','camasir']];

/* ---- geometri ---- */
function yp(o){o=o||od();if(!o.yp)o.yp={es:[]};if(!o.yp.es)o.yp.es=[];return o.yp}
function kosul(o){return !!(o&&!o.serbest&&poly(o)&&poly(o).length>1)}
function icinde(q,x,y){var r=false;for(var i=0,j=q.length-1;i<q.length;j=i++)if((q[i].y>y)!==(q[j].y>y)&&x<(q[j].x-q[i].x)*(y-q[i].y)/(q[j].y-q[i].y)+q[i].x)r=!r;return r}
function alanM(q){var t=0;q.forEach(function(c,k){var d=q[(k+1)%q.length];t+=c.x*d.y-d.x*c.y});return Math.abs(t)/2e6}
/* bütün daire: odalar, duvar parçaları ve boşluklar DWG'den hazır gelir */
function geoKat(o){var g=o.g,Q=function(q){return {x:q[0],y:q[1]}},y=yp(o),bb=g.bb,Y=[],PV=[],KP=[],EN=[];
  var B=g.B.map(function(b,i){return {i:i,p:b.p.map(Q),ad:(y.ad||{})[i]!=null?y.ad[i]:b.ad,m2:b.m2,kp:b.kp}});
  B.forEach(function(b){var P=b.p,n=P.length,t=0;P.forEach(function(c,k){var d=P[(k+1)%n];t+=c.x*d.y-d.x*c.y});var sg=t>0?1:-1;P.forEach(function(a,k){var c=P[(k+1)%n],L=Math.hypot(c.x-a.x,c.y-a.y)||1,ux=(c.x-a.x)/L,uy=(c.y-a.y)/L;Y.push({a:a,b:c,L:L,ux:ux,uy:uy,nx:-uy*sg,ny:ux*sg,i:b.i,no:0})})});
  g.O.forEach(function(q){var p=q.p.map(Q),m=q.m.map(Q);Y.forEach(function(w){var f=function(c){return [(c.x-w.a.x)*w.ux+(c.y-w.a.y)*w.uy,(c.x-w.a.x)*w.nx+(c.y-w.a.y)*w.ny]},a=f(m[0]),b=f(m[1]);if(Math.abs(a[1]-b[1])>60||a[1]>60||a[1]<-420)return;var u0=Math.min(a[0],b[0]),u1=Math.max(a[0],b[0]);if(u1<0||u0>w.L)return;
      if(q.t==='pencere')PV.push({w:w,of:u0,g:q.g});else{var d=q.t==='kapi'?300:700;EN.push({x:w.a.x+w.ux*(u0+u1)/2+w.nx*d/2,y:w.a.y+w.uy*(u0+u1)/2+w.ny*d/2,w:q.g,d:d,a:aci(w.nx,w.ny)})}});
    q.kn.forEach(function(k){var h=Q(k.h),e=Q(k.e),nx=k.n[0],ny=k.n[1],T=Math.hypot(p[0].x-p[3].x,p[0].y-p[3].y);KP.push({x1:h,x2:e,o1:{x:h.x-nx*T,y:h.y-ny*T},o2:{x:e.x-nx*T,y:e.y-ny*T},h:h,e:e,nx:nx,ny:ny,g:k.g})})});
  /* dış ölçü zinciri: her kenardan bakınca görünen ilk odalar arasındaki duvar ortaları */
  var OL=[];[0,1,2,3].forEach(function(k){var ye=k<2,ters=k%2,u1=ye?bb[2]:bb[3],ne=ye?bb[3]:bb[2],son=-1,sp=0,KE=[0],kes=[];
    for(var u=25;u<u1;u+=50){var en=1e9,io=-1;B.forEach(function(b){if(!b.kp&&!b.ad)return;for(var i=0,j=b.p.length-1;i<b.p.length;j=i++){var a=b.p[i],c=b.p[j],au=ye?a.x:a.y,cu=ye?c.x:c.y,av=ye?a.y:a.x,cv=ye?c.y:c.x;if((au>u)===(cu>u))continue;var v=av+(cv-av)*(u-au)/(cu-au);if(ters)v=ne-v;if(v<en){en=v;io=b.i}}});
      if(io<0)continue;if(son>=0&&io!==son&&u-sp<700)KE.push(Math.round((sp+u)/20)*10);son=io;sp=u}KE.push(u1);
    KE=KE.filter(function(v,i){return !i||v-KE[i-1]>250||i===KE.length-1});var at=function(u){return ye?{x:u,y:ters?bb[3]:0}:{x:ters?bb[2]:0,y:u}},nx=ye?0:(ters?-1:1),ny=ye?(ters?-1:1):0;
    if(KE.length>2)for(var i=0;i+1<KE.length;i++)kes.push({a:at(KE[i]),b:at(KE[i+1]),nx:nx,ny:ny,k:0,mm:KE[i+1]-KE[i]});if(!ters||KE.length>2)kes.push({a:at(0),b:at(u1),nx:nx,ny:ny,k:KE.length>2?1:0,mm:u1});OL.push(kes)});
  return {o:o,kat:g,P:[],ac:false,D:[],dis:[],B:B,AG:[],Y:Y,KP:KP,PN:[],PV:PV,EN:EN,KL:[],NS:[],MB:[],KR:[],OL:OL,bb:bb,T:150}}
function geo(o0){if(o0.g&&o0.g.W)return geoKat(o0);var o=kirisKirpO(o0),P=poly(o),T=150,n=P.length,ac=!!o.acik,sg=yonSg(P,ac),nw=ac?n-1:n;
  function du(a,b,nx,ny){var L=Math.hypot(b.x-a.x,b.y-a.y)||1;return {a:a,b:b,L:L,ux:(b.x-a.x)/L,uy:(b.y-a.y)/L,nx:nx,ny:ny}}
  var D=[],k;for(k=0;k<nw;k++){var a=P[k],b=P[(k+1)%n],L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;D.push(du(a,b,-uy*sg,ux*sg))}
  var dis=P.map(function(q,i){var u=D[(i-1+n)%n],w=D[i];if(ac&&i===0)u=null;if(ac&&i===n-1){u=D[nw-1];w=null}if(!u||!w){var z=u||w;return {x:q.x-z.nx*T,y:q.y-z.ny*T}}
    var c=u.ux*w.uy-u.uy*w.ux;if(Math.abs(c)<1e-6)return {x:q.x-w.nx*T,y:q.y-w.ny*T};var px=q.x-u.nx*T,py=q.y-u.ny*T,tt=((q.x-w.nx*T-px)*w.uy-(q.y-w.ny*T-py)*w.ux)/c;return {x:px+u.ux*tt,y:py+u.uy*tt}});
  var ic=P.map(function(q){return {x:q.x,y:q.y}});
  if(ac&&n===3)ic.push({x:P[0].x+P[2].x-P[1].x,y:P[0].y+P[2].y-P[1].y});if(ac&&n===2)ic.push({x:P[1].x+D[0].nx*3000,y:P[1].y+D[0].ny*3000},{x:P[0].x+D[0].nx*3000,y:P[0].y+D[0].ny*3000});
  var AG=(o.ara||[]).map(function(q,i){var r=q.segs&&q.segs.length?araGeo(P,ac,q,T):null;if(r){r.A=q;r.i=i;r.dis=!!araDis(P,ac,q)}return r}).filter(Boolean);
  var B=[{i:-1,p:ic,ad:o.ad||'Oda',m2:ac?null:alanM(P)}];
  AG.forEach(function(q){if(!q.poly)return;B.push({i:q.i,p:q.poly,ad:q.A.ad||'Bölme',m2:q.alan});if(!q.dis&&B[0].m2)B[0].m2=Math.max(0,B[0].m2-q.alan)});
  /* yüzler: a soldan, içeriden bakış */
  var Y=D.map(function(w){return ekYuz(w.a,w.b,w.nx,w.ny)}),no=nw;Y.forEach(function(w,i){w.no=i+1;w.i=-1});
  AG.forEach(function(q){q.N.forEach(function(w,j){var y=ekYuz(q.pts[j],q.pts[j+1],w.nx,w.ny);y.no=nw+ekListe(o).findIndex(function(e){return e.i===q.i&&e.k===j})+1;y.i=q.i;Y.push(y);if(!q.dis){var z=ekYuz(q.out[j],q.out[j+1],-w.nx,-w.ny);z.i=-1;z.no=0;Y.push(z)}});
    if(q.dis)D.forEach(function(w,j){var z=ekYuz(dis[j],dis[(j+1)%n],-w.nx,-w.ny);z.i=q.i;z.no=0;Y.push(z)})});
  var KP=[],PN=[],KL=[],NS=[],MB=[],KR=[];
  Y.forEach(function(w){if(!w.no)return;(o.items||[]).forEach(function(it){if(it.wall!==w.no)return;var of=it.off||0,g=it.gen||0,at=function(u,d){return {x:w.a.x+w.ux*u+w.nx*d,y:w.a.y+w.uy*u+w.ny*d}};
    if(it.t==='kapi'&&g){var ds=!!it.dsr,sm=it.mnt==='sag';KP.push({w:w,x1:at(of,0),x2:at(of+g,0),o1:at(of,-T),o2:at(of+g,-T),h:at(sm?of+g:of,ds?-T:0),e:at(sm?of:of+g,ds?-T:0),nx:ds?-w.nx:w.nx,ny:ds?-w.ny:w.ny,g:g,ds:ds})}
    else if(it.t==='pencere'&&g)PN.push({w:w,of:of,g:g,p:[at(of,0),at(of+g,0),at(of+g,-T),at(of,-T)],m:[at(of,-T/2),at(of+g,-T/2)]});
    else if((it.t==='kolon'||it.t==='dis')&&g){var l=[at(of,0)],m=0;KPROF(it,it.der||80).forEach(function(q){m=Math.max(m,q.d);l.push(at(of+q.u0,q.d),at(of+q.u1,q.d))});l.push(at(of+g,0));KL.push({p:l,r:kutu(at(of+g/2,m/2),g,m,w)})}
    else if(it.t==='nis'&&g)NS.push([at(of,0),at(of+g,0),at(of+g,-Math.min(T-20,it.der||80)),at(of,-Math.min(T-20,it.der||80))]);
    else if(it.t==='kiris'&&g){var d0=it.sarkit?(it.d0||0):0,d1=it.der||250;KR.push([at(of,d0),at(of+g,d0),at(of+g,d1),at(of,d1)])}
    else if(it.t==='mobilya'&&g&&!/^(tac|tzg|bzk)$/.test(it.mt||'')){var e=it.ed||0,dr=it.der||580;MB.push({it:it,r:kutu(at(of+g/2,e+dr/2),g,dr,w)})}})});
  AG.forEach(function(q){q.kapi.forEach(function(d){var t=q.t,k=d.k,ds=!!k.dsr,s=k.mnt==='sag',p=function(c,m){return {x:c.x-d.nx*m,y:c.y-d.ny*m}};KP.push({w:d.w,x1:d.x1,x2:d.x2,o1:p(d.x1,t),o2:p(d.x2,t),h:p(s?d.x2:d.x1,ds?t:0),e:p(s?d.x1:d.x2,ds?t:0),nx:ds?-d.nx:d.nx,ny:ds?-d.ny:d.ny,g:d.gen,ds:ds})})});
  var bb=[1e9,1e9,-1e9,-1e9];dis.concat(ic).forEach(gen);AG.forEach(function(q){q.pts.concat(q.out).forEach(gen)});function gen(c){bb[0]=Math.min(bb[0],c.x);bb[1]=Math.min(bb[1],c.y);bb[2]=Math.max(bb[2],c.x);bb[3]=Math.max(bb[3],c.y)}
  return {o:o,P:P,ac:ac,D:D,dis:dis,B:B,AG:AG,Y:Y,KP:KP,PN:PN,KL:KL,NS:NS,MB:MB,KR:KR,bb:bb,T:T}}
function aci(nx,ny){return Math.atan2(-nx,ny)*180/PI}
function kutu(c,w,d,f){return {x:c.x,y:c.y,w:w,d:d,a:aci(f.nx,f.ny)}}
function kose(r,p){p=p||0;var a=r.a*PI/180,c=Math.cos(a),s=Math.sin(a),w=r.w/2+p,d=r.d/2+p;return [[-w,-d],[w,-d],[w,d],[-w,d]].map(function(q){return {x:r.x+q[0]*c-q[1]*s,y:r.y+q[0]*s+q[1]*c}})}
function carp(A1,B1,p){var a=kose(A1,p||-15),b=kose(B1,-15);return ![A1.a,A1.a+90,B1.a,B1.a+90].some(function(t){var c=Math.cos(t*PI/180),s=Math.sin(t*PI/180),f=function(L){var v=L.map(function(q){return q.x*c+q.y*s});return [Math.min.apply(null,v),Math.max.apply(null,v)]},m=f(a),n=f(b);return m[1]<=n[0]||n[1]<=m[0]})}
function yari(r,nx,ny){var t=r.a*PI/180;return Math.abs(Math.cos(t)*nx+Math.sin(t)*ny)*r.w/2+Math.abs(-Math.sin(t)*nx+Math.cos(t)*ny)*r.d/2}
/* sürüklerken: duvara yaslanan eşya yakın duvara döner; hiçbir eşya duvarın içine girmez; köşeye ve yandaki eşyaya yapışır */
function yasla(e){var t=ES[e.k][4],son=null;
  if(t.v){var en=1e9;G.Y.forEach(function(w){var u=(e.x-w.a.x)*w.ux+(e.y-w.a.y)*w.uy,m=(e.x-w.a.x)*w.nx+(e.y-w.a.y)*w.ny;if(u<-100||u>w.L+100||m<-200)return;var f=Math.abs(m-e.d/2);if(f<260&&f<en){en=f;son=w}});
    if(son){e.a=Math.round(aci(son.nx,son.ny));var m0=(e.x-son.a.x)*son.nx+(e.y-son.a.y)*son.ny;e.x+=son.nx*(e.d/2-m0);e.y+=son.ny*(e.d/2-m0);
      var u0=(e.x-son.a.x)*son.ux+(e.y-son.a.y)*son.uy,k=0;yp().es.forEach(function(q){if(q===e||ES[q.k][4].z===0||k||Math.abs(((q.a-e.a)%360+360)%360)>1)return;var u=(q.x-son.a.x)*son.ux+(q.y-son.a.y)*son.uy,m=(q.x-son.a.x)*son.nx+(q.y-son.a.y)*son.ny;if(Math.abs(m-q.d/2)>30)return;var h=(q.w+e.w)/2;[u-h,u+h].forEach(function(z){if(!k&&Math.abs(z-u0)<90){k=1;e.x+=son.ux*(z-u0);e.y+=son.uy*(z-u0)}})})}}
  G.Y.forEach(function(w){if(w===son)return;var u=(e.x-w.a.x)*w.ux+(e.y-w.a.y)*w.uy,m=(e.x-w.a.x)*w.nx+(e.y-w.a.y)*w.ny,h=yari(e,w.nx,w.ny);if(u<0||u>w.L||m<0)return;if(m<h+(t.z===0?0:70)){e.x+=w.nx*(h-m);e.y+=w.ny*(h-m)}})}
function bolge(i){return G.B.filter(function(b){return b.i===i})[0]||G.B[0]}
function engel(e,yok){return (G.EN||[]).concat(engel0(e,yok))}
function engel0(e,yok){return yp().es.filter(function(q){return q!==yok&&ES[q.k]&&ES[q.k][4].z!==0}).reduce(function(l,q){return l.concat(parca(q))},[]).concat(G.MB.filter(function(m){return (m.it.kot||0)<1000}).map(function(m){return m.r}),G.KL.map(function(q){return q.r}),
  G.KP.map(function(q){return {x:(q.x1.x+q.x2.x)/2+q.nx*q.g/2,y:(q.x1.y+q.x2.y)/2+q.ny*q.g/2,w:q.g,d:q.g,a:aci(q.nx,q.ny)}}))}
function uygun(e,E,b){var pr=parca(e);return pr.every(function(q){return kose(q,-20).every(function(c){return icinde(b.p,c.x,c.y)})})&&!G.AG.some(function(q){return !q.dis&&b.i===-1&&q.poly&&icinde(q.poly,e.x,e.y)})&&!E.some(function(q){return pr.some(function(r){return carp(r,q)})})}
/* yeni eşyaya boş ve mantıklı yer bulur */
function yerBul(e){var t=ES[e.k][4],b=bolge(BLG),L=yp().es,E=engel(e),i,son=function(re){return L.filter(function(q){return re.test(q.k)&&icinde(b.p,q.x,q.y)}).pop()};
  function on(q,f){var a=q.a*PI/180;return {x:q.x-Math.sin(a)*f,y:q.y+Math.cos(a)*f}}
  function yan(q,f,m){var a=q.a*PI/180;return {x:q.x+Math.cos(a)*f-Math.sin(a)*m,y:q.y+Math.sin(a)*f+Math.cos(a)*m}}
  function dene(p,a){var r=Object.assign({},e,{x:p.x,y:p.y,a:a});if(!uygun(r,t.z===0?[]:E,b))return false;Object.assign(e,r);return true}
  var kl=son(/^(koltuk|kose)/),yt=son(/^(cift|tek)$/),ms=son(/^ada$/);
  if(e.k==='sehpa'&&kl&&dene(on(kl,kl.d/2+350+e.d/2),kl.a))return true;
  if(e.k==='hali'){var h=kl?on(kl,kl.d/2+e.d/2-150):yt?on(yt,yt.d*.35):null;if(h&&dene(h,(kl||yt).a))return true}
  if(e.k==='komodin'&&yt)for(i=0;i<2;i++)if(dene(yan(yt,(i?1:-1)*(yt.w+e.w+20)/2,-(yt.d-e.d)/2),yt.a))return true;
  if(e.k==='yansehpa'&&kl)for(i=0;i<2;i++)if(dene(yan(kl,(i?1:-1)*(kl.w+e.w+60)/2,-kl.d/2+e.d/2+100),kl.a))return true;
  if(e.k==='tabure'&&ms)for(i=0;i<4;i++)if(dene(yan(ms,-ms.w/2+300+i*500,ms.d/2+e.d/2+30),ms.a))return true;
  var en=1e18,iy=null;
  /* L biçimli eşya yalnız gerçek oda köşesine oturur; sol köşe düz, sağ köşe aynalı */
  if(LK[e.k])[0,1].forEach(function(ay){if(iy)return;G.Y.forEach(function(w){if(w.i!==b.i||w.L<e.w)return;var u=ay?w.L-e.w/2-5:e.w/2+5,yu=ay?w.L+40:-40;if(icinde(b.p,w.a.x+w.ux*yu+w.nx*400,w.a.y+w.uy*yu+w.ny*400))return;
    var r={x:w.a.x+w.ux*u+w.nx*(e.d/2+2),y:w.a.y+w.uy*u+w.ny*(e.d/2+2),w:e.w,d:e.d,a:Math.round(aci(w.nx,w.ny)),k:e.k,t:ay};if(!uygun(r,E,b))return;var kp=(G.PV||G.PN).some(function(q){return q.w===w})?600:0,s=kp+w.L-e.w;if(s<en){en=s;iy=r}})});
  if(iy){if(iy.t)e.t=1;e.x=iy.x;e.y=iy.y;e.a=iy.a;return true}
  if(t.v)G.Y.forEach(function(w){if(LK[e.k]||w.i!==b.i||w.L<e.w)return;for(var u=e.w/2+5;u<=w.L-e.w/2;u+=100){var r={x:w.a.x+w.ux*u+w.nx*(e.d/2+2),y:w.a.y+w.uy*u+w.ny*(e.d/2+2),w:e.w,d:e.d,a:Math.round(aci(w.nx,w.ny)),k:e.k};if(!uygun(r,E,b))continue;
      var pn=(G.PV||G.PN).some(function(q){return q.w===w&&q.of<u+e.w/2&&q.of+q.g>u-e.w/2}),orta=/^(koltuk|cift|tv)/.test(e.k),s=(orta?Math.abs(u-w.L/2):Math.min(u-e.w/2,w.L-u-e.w/2))-w.L*.25+(pn?(t.b?1e6:600):0);
      if(e.k==='tv'&&kl){var ka=kl.a*PI/180,dg=-Math.sin(ka)*w.nx+Math.cos(ka)*w.ny;s=(dg<-.9?0:5000)+Math.abs((r.x-kl.x)*Math.cos(ka)+(r.y-kl.y)*Math.sin(ka))}
      if(s<en){en=s;iy=r}}});
  else{var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;b.p.forEach(function(c){x0=Math.min(x0,c.x);x1=Math.max(x1,c.x);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y)});var kn=e.k==='bitki';
    for(var x=x0+e.w/2+20;x<x1;x+=100)for(var y=y0+e.d/2+20;y<y1;y+=100)[0,90].forEach(function(a){if(a&&e.w===e.d)return;var r={x:x,y:y,w:e.w,d:e.d,a:a,k:e.k};if(!uygun(r,t.z===0?[]:E,b))return;var s=kn?Math.min(x-x0,x1-x)+Math.min(y-y0,y1-y):Math.hypot(x-(x0+x1)/2,y-(y0+y1)/2)+a;if(e.k!=='sehpa'&&t.z!==0&&L.some(function(q){return q.k==='hali'&&carp(r,q)}))s+=e.k==='berjer'?-300:4000;if(s<en){en=s;iy=r}})}
  if(iy){e.x=iy.x;e.y=iy.y;e.a=iy.a;return true}
  var m=orta(b);e.x=m.x;e.y=m.y;e.a=0;return false}
function orta(b){var x=0,y=0;b.p.forEach(function(c){x+=c.x/b.p.length;y+=c.y/b.p.length});return {x:x,y:y}}

/* ---- çizim: g üzerine, v görünümüyle ---- */
function yol(g,p){g.beginPath();p.forEach(function(c,i){g[i?'lineTo':'moveTo'](c.x,c.y)});g.closePath()}
function modul(g,m){var it=m.it,w=m.r.w,d=m.r.d,ust=(it.kot||0)>=1000,ad=((window.MT&&MT[it.mt]||{}).ad||'')+' '+(it.not||'')+' '+(it.cihaz||''),f=null;
  if(ust){g.setLineDash([70,50]);rr(g,0,0,w,d,0,null,'rgba(40,50,60,.6)');g.setLineDash([]);return}
  try{f=ARM6.renk(it,'k')}catch(x){}if(!/^#[0-9a-f]{6}$/i.test(f||''))f='#f4f6f7';
  var boy=(it.kot||0)+(it.yuk||860)>1100;
  if(it.mt==='kal'){rr(g,0,0,w,d,0,f);return}
  if(boy){rr(g,0,0,w,d,0,f);if(/elbise|vestiyer/i.test(ad)){cz(g,[[30,d*.45],[w-30,d*.45]],'#5a616b',14);for(var x=80;x<w-50;x+=120)cz(g,[[x,d*.15],[x+30,d*.76]],'rgba(20,25,30,.4)',12)}else cz(g,[[0,0],[w,d]],'rgba(20,25,30,.22)');cz(g,[[0,d-30],[w,d-30]]);return}
  rr(g,0,0,w,d,0,/tv/i.test(ad)?f:'#e4e7ea');
  if(/evye/i.test(ad)){rr(g,w*.12,d*.2,w*.42,d*.6,35,'#c9d0d6');da(g,w*.33,d*.5,22,22,'#6b737c',0);for(var i=0;i<5;i++)cz(g,[[w*.6+i*w*.06,d*.24],[w*.6+i*w*.06,d*.76]],'rgba(60,70,80,.35)');rr(g,w*.32,d*.06,24,d*.22,10,'#7d868f',0)}
  else if(/ocak|fırın/i.test(ad)){var q=Math.min(w-40,580),x0=(w-q)/2;rr(g,x0,d*.12,q,d*.74,20,'#2a2e33');[[.27,.32],[.73,.32],[.27,.68],[.73,.68]].forEach(function(c,j){da(g,x0+q*c[0],d*c[1],j%3?70:90,0,null,'#aab2ba')})}
  else if(/lavabo/i.test(ad)){da(g,w/2,d*.55,Math.min(w*.32,280),d*.3,'#fff');rr(g,w/2-16,30,32,d*.28,12,'#7d868f',0)}
  else if(/çamaşır/i.test(ad))da(g,w/2,d*.52,Math.min(w,d)*.3,0,'#dbe5ec')}
function esya(g,e,golge,s){var t=ES[e.k];if(!t)return;var f=(RNK[e.c!=null?e.c:t[4].r]||RNK[0])[1];g.save();g.translate(e.x,e.y);g.rotate(e.a*PI/180);
  if(golge&&t[4].z!==0){g.save();g.shadowColor='rgba(15,20,30,.38)';g.shadowBlur=90*s;g.shadowOffsetX=25*s;g.shadowOffsetY=35*s;g.fillStyle='#888';var q=/^(yuvarlak|bitki|tabure|yansehpa)$/.test(e.k);g.beginPath();if(q)g.ellipse(0,0,e.w*.3,e.d*.3,0,0,7);else if(/^masa/.test(e.k))g.rect(-e.w/2+60,-e.d/2+430,e.w-120,Math.max(20,e.d-860));else if(e.k==='calisma')g.rect(-e.w/2+60,-e.d/2+20,e.w-120,540);else {var lk=LK[e.k]?LK[e.k](e.w,e.d):0;g.rect(-e.w/2+60,-e.d/2+20,Math.max(20,e.w-120),Math.max(20,(lk||e.d)-80));if(lk)g.rect(e.t?e.w/2-lk+40:-e.w/2+40,-e.d/2+60,lk-80,e.d-120)}g.fill();g.restore()}
  if(e.t)g.scale(-1,1);g.translate(-e.w/2,-e.d/2);t[3](g,e.w,e.d,f);g.restore()}
function ciz0(g,v,z,op){var o=G.o,y=yp(op.o),dv=DUV[AY.duvar]||DUV[0],s=v.s*z,PX=1/v.s;
  g.setTransform(s,0,0,s,v.x*z,v.y*z);g.lineJoin='miter';g.lineCap='butt';
  function hlk(L){g.beginPath();L.forEach(function(R){R.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1])});g.closePath()})}
  var bant=G.ac?G.P.concat(G.dis.slice().reverse()):G.dis;
  g.save();if(AY.golge){g.shadowColor='rgba(15,20,30,.28)';g.shadowBlur=160*s;g.shadowOffsetY=50*s}yol(g,bant);g.fillStyle=dv[1];g.fill();g.restore();
  function zemin(b){yol(g,b.p);g.fillStyle=doku(g,(b.i<0?y.z:(y.zb||{})[b.i])||zeminOto(b.ad));g.fill()}
  if(G.kat){var K0=G.kat;g.save();if(AY.golge){g.shadowColor='rgba(15,20,30,.3)';g.shadowBlur=220*s;g.shadowOffsetY=60*s}hlk(K0.dis);g.fillStyle=dv[1];g.fill();g.restore();
    K0.O.forEach(function(q){hlk([q.p]);g.fillStyle='#dfe2e5';g.fill()});G.B.forEach(function(b){if(b.kp||b.ad)zemin(b);else{yol(g,b.p);g.fillStyle='#e9ecef';g.fill();cz(g,[[b.p[0].x,b.p[0].y],[b.p[Math.floor(b.p.length/2)].x,b.p[Math.floor(b.p.length/2)].y]],'rgba(60,70,80,.35)',14)}});
    K0.O.forEach(function(q){if(q.t==='gecis'||q.t==='kapi'){var b=G.B.filter(function(b){return b.p.length&&(b.kp||b.ad)&&[-1,1].some(function(f){var dx=q.p[3][0]-q.p[0][0],dy=q.p[3][1]-q.p[0][1],L=Math.hypot(dx,dy)||1;return icinde(b.p,(q.m[0][0]+q.m[1][0])/2+f*dx/L*(L/2+60),(q.m[0][1]+q.m[1][1])/2+f*dy/L*(L/2+60))})})[0];if(b){hlk([q.p]);g.fillStyle=doku(g,(y.zb||{})[b.i]||zeminOto(b.ad));g.fill()}}});
  }else zemin(G.B[0]);
  G.AG.forEach(function(q){var b=G.B.filter(function(c){return c.i===q.i})[0];if(b)zemin(b);yol(g,q.pts.concat(q.out.slice().reverse()));g.fillStyle=dv[1];g.fill()});
  if(G.ac){g.setLineDash([120,80]);yol(g,G.B[0].p);g.strokeStyle='rgba(60,70,80,.35)';g.lineWidth=12;g.stroke();g.setLineDash([]);yol(g,bant);g.fillStyle=dv[1];g.fill()}
  if(G.kat){var ust=function(){G.kat.W.forEach(function(w){hlk([w.P].concat(w.H));g.fillStyle=dv[1];g.fill('evenodd')})};ust()}
  /* duvar dibi gölgesi */
  if(AY.golge)G.B.forEach(function(b){g.save();yol(g,b.p);g.clip();g.shadowColor='rgba(15,20,30,.5)';g.shadowBlur=170*s;g.strokeStyle=dv[1];g.lineWidth=30;if(!G.ac||b.i>=0){yol(g,b.p);g.stroke()}g.restore()});
  G.NS.forEach(function(p){yol(g,p);g.fillStyle='#e8ebee';g.fill()});
  if(G.kat)G.kat.O.forEach(function(q){if(q.t!=='pencere'&&q.t!=='surme')return;hlk([q.p]);g.fillStyle='#fff';g.fill();g.strokeStyle='#4b535c';g.lineWidth=Math.max(10,PX);g.stroke();var a=q.m[0],b=q.m[1],w=Math.max(16,1.4*PX);if(q.t==='pencere'){cz(g,[a,b],'#7391b0',w);return}
    var L=q.g||1,dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L,f=28;cz(g,[[a[0]-dy*f,a[1]+dx*f],[a[0]+dx*L*.55-dy*f,a[1]+dy*L*.55+dx*f]],'#5f7d9c',w*1.5);cz(g,[[a[0]+dx*L*.45+dy*f,a[1]+dy*L*.45-dx*f],[b[0]+dy*f,b[1]-dx*f]],'#7391b0',w*1.5)});
  G.PN.forEach(function(q){yol(g,q.p);g.fillStyle='#fff';g.fill();g.strokeStyle='#4b535c';g.lineWidth=Math.max(10,PX);g.stroke();cz(g,[[q.m[0].x,q.m[0].y],[q.m[1].x,q.m[1].y]],'#7391b0',Math.max(16,1.4*PX))});
  G.KP.forEach(function(q){if(!G.kat){yol(g,[q.x1,q.x2,q.o2,q.o1]);g.fillStyle='#dfe2e5';g.fill()}cz(g,[[q.x1.x,q.x1.y],[q.o1.x,q.o1.y]],'#4b535c',14);cz(g,[[q.x2.x,q.x2.y],[q.o2.x,q.o2.y]],'#4b535c',14);
    var a0=Math.atan2(q.ny,q.nx),a1=Math.atan2(q.e.y-q.h.y,q.e.x-q.h.x),f=((a1-a0+3*PI)%(2*PI))-PI;g.beginPath();g.moveTo(q.h.x,q.h.y);g.arc(q.h.x,q.h.y,q.g,a0,a1,f<0);g.closePath();g.fillStyle='rgba(255,255,255,.28)';g.fill();
    g.beginPath();g.arc(q.h.x,q.h.y,q.g,a0,a1,f<0);g.setLineDash([60,45]);g.strokeStyle='#4b535c';g.lineWidth=Math.max(9,.9*PX);g.stroke();g.setLineDash([]);
    cz(g,[[q.h.x,q.h.y],[q.h.x+q.nx*q.g,q.h.y+q.ny*q.g]],'#4b535c',44);cz(g,[[q.h.x,q.h.y],[q.h.x+q.nx*(q.g-8),q.h.y+q.ny*(q.g-8)]],'#fff',24)});
  y.es.forEach(function(e){if(ES[e.k]&&ES[e.k][4].z===0)esya(g,e,0,s)});
  function mod(u){G.MB.forEach(function(m){if(((m.it.kot||0)>=1000)!==u)return;g.save();g.translate(m.r.x,m.r.y);g.rotate(m.r.a*PI/180);if(!u&&AY.golge){g.save();g.shadowColor='rgba(15,20,30,.35)';g.shadowBlur=80*s;g.shadowOffsetY=20*s;g.fillStyle='#999';g.fillRect(-m.r.w/2+10,-m.r.d/2+10,m.r.w-20,m.r.d-20);g.restore()}g.translate(-m.r.w/2,-m.r.d/2);modul(g,m);g.restore()})}
  if(AY.mod)mod(false);
  y.es.forEach(function(e){if(ES[e.k]&&ES[e.k][4].z!==0)esya(g,e,AY.golge,s)});
  if(AY.mod)mod(true);
  G.KL.forEach(function(q){yol(g,q.p);g.fillStyle=dv[1];g.fill()});
  G.KR.forEach(function(p){g.setLineDash([110,70]);yol(g,p);g.strokeStyle='rgba(40,50,60,.45)';g.lineWidth=Math.max(9,.8*PX);g.stroke();g.setLineDash([])});
  /* yazılar piksel ölçüsünde */
  g.setTransform(z,0,0,z,0,0);var X=function(m){return v.x+m*v.s},Yy=function(m){return v.y+m*v.s},fs=op.fs;
  g.textAlign='center';g.textBaseline='middle';
  function yaz(t,x,y,f,h){g.font=f;g.lineJoin='round';g.strokeStyle='rgba(255,255,255,.88)';g.lineWidth=h;g.strokeText(t,x,y);g.fillStyle='#1b1f24';g.fillText(t,x,y)}
  if(AY.ad)G.B.forEach(function(b){if(G.kat&&!b.ad)return;var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;b.p.forEach(function(c){x0=Math.min(x0,c.x);x1=Math.max(x1,c.x);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y)});
    var ad=String(b.ad).toLocaleUpperCase('tr-TR'),f=fs*1.35;g.font='700 '+f+'px "Barlow Semi Condensed",sans-serif';var tw=g.measureText(ad).width,mx=(x1-x0)*v.s*.8;if(tw>mx){f=Math.max(fs*.6,f*mx/tw);tw=Math.min(tw,mx)}
    var iy=null,en=-1e9,R={w:tw/v.s+60,d:f*2.5/v.s,a:0},E=y.es.filter(function(e){return ES[e.k]}).concat(AY.mod?G.MB.map(function(m){return m.r}):[],G.KL.map(function(q){return q.r}));
    for(var i=1;i<16;i++)for(var j=1;j<16;j++){R.x=x0+(x1-x0)*i/16;R.y=y0+(y1-y0)*j/16;if(!kose(R).every(function(c){return icinde(b.p,c.x,c.y)}))continue;if(b.i<0&&G.AG.some(function(q){return !q.dis&&q.poly&&kose(R).some(function(c){return icinde(q.poly,c.x,c.y)})}))continue;
      var p=-Math.hypot(i-8,j-8);E.forEach(function(e){if(carp(R,e,1))p-=ES[e.k]&&ES[e.k][4].z===0?4:60});if(p>en){en=p;iy=[R.x,R.y]}}
    if(!iy)iy=[(x0+x1)/2,(y0+y1)/2];
    yaz(ad,X(iy[0]),Yy(iy[1])-(b.m2?f*.5:0),'700 '+f+'px "Barlow Semi Condensed",sans-serif',f*.28);
    if(b.m2>=.05)yaz(b.m2.toFixed(1).replace('.',',')+' m²',X(iy[0]),Yy(iy[1])+f*.6,'600 '+f*.78+'px "IBM Plex Mono",monospace',f*.24)});
  if(AY.olcu){var ol=function(a,b,nx,ny,uz,t,yr,kd){yr=yr||.5;var e0=fs*(1.3+(kd||0)*1.9),x1=X(a.x-nx*uz)-nx*e0,y1=Yy(a.y-ny*uz)-ny*e0,x2=X(b.x-nx*uz)-nx*e0,y2=Yy(b.y-ny*uz)-ny*e0,L=Math.hypot(x2-x1,y2-y1);if(L<fs*.8)return;var ux=(x2-x1)/L,uy=(y2-y1)/L,k=fs*.3;
      g.strokeStyle='#2a3037';g.lineWidth=Math.max(.8,fs*.075);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);[[x1,y1],[x2,y2]].forEach(function(q){g.moveTo(q[0]-(ux+nx)*k,q[1]-(uy+ny)*k);g.lineTo(q[0]+(ux+nx)*k,q[1]+(uy+ny)*k)});g.stroke();
      var an=Math.atan2(uy,ux);if(an>PI/2-.01)an-=PI;if(an<=-PI/2-.01)an+=PI;var f=Math.min(fs,L/(t.length*.62));if(f<fs*.45)return;g.save();g.translate(x1+(x2-x1)*yr-nx*fs*.75,y1+(y2-y1)*yr-ny*fs*.75);g.rotate(an);yaz(t,0,0,'600 '+f+'px "IBM Plex Mono",monospace',f*.3);g.restore()};
    (G.OL||[]).forEach(function(k){k.forEach(function(q){ol(q.a,q.b,q.nx,q.ny,0,cm(q.mm),.5,q.k)})});
    olcuYer(v.s,fs).forEach(function(q){if(q.uza){var e1=fs*.3,e2=fs*(1.6+q.kd*1.9);g.strokeStyle='rgba(42,48,55,.4)';g.lineWidth=Math.max(.6,fs*.05);g.beginPath();[q.a,q.b].forEach(function(c){var x=X(c.x-q.nx*q.uz),y=Yy(c.y-q.ny*q.uz);g.moveTo(x-q.nx*e1,y-q.ny*e1);g.lineTo(x-q.nx*e2,y-q.ny*e2)});g.stroke()}ol(q.a,q.b,q.nx,q.ny,q.uz,q.t,q.yr,q.kd)})}
  if(op.sec){var b=G.B.length>1?bolge(BLG):null;if(b&&(TAB==='zemin'||TAB==='oda')){g.setTransform(s,0,0,s,v.x*z,v.y*z);yol(g,b.p);g.strokeStyle=op.renk;g.lineWidth=2.5*PX;g.stroke()}
    var e=y.es[SEC];if(e){g.setTransform(s,0,0,s,v.x*z,v.y*z);yol(g,kose(e,4*PX));g.strokeStyle=op.renk;g.lineWidth=2.2*PX;g.stroke();kose(e,4*PX).forEach(function(c){da(g,c.x,c.y,3.5*PX,0,'#fff',0);g.strokeStyle=op.renk;g.lineWidth=1.6*PX;g.stroke()})}}
  g.setTransform(1,0,0,1,0,0)}
/* duvar ölçülerinin yeri (mm): önce duvarın dibi; başka ölçüye, duvara ya da odaya biniyorsa planın dışındaki ilk boş sıra */
function olcuYer(s,fs){var o=G.o,F=fs/s,L=[],K=[],bant=G.ac?null:G.dis;
  G.D.forEach(function(w,k){if(o.tas&&o.tas[k])return;var uz=G.T;G.AG.forEach(function(q){q.out.forEach(function(c){var u=(c.x-w.a.x)*w.ux+(c.y-w.a.y)*w.uy,m=-((c.x-w.a.x)*w.nx+(c.y-w.a.y)*w.ny);if(u>-1&&u<w.L+1)uz=Math.max(uz,m)})});var nn=G.D.length,on=G.D[(k-1+nn)%nn],so=G.D[(k+1)%nn],ib=!G.ac&&on.ux*w.nx+on.uy*w.ny>.1,ob=!G.ac&&so.ux*w.nx+so.uy*w.ny<-.1;L.push({a:w.a,b:w.b,nx:w.nx,ny:w.ny,uz:uz,t:cm(edgeLen(o,k+1)),yr:ib===ob?.5:ib?.68:.32,ic:ib||ob?1:0})});
  G.AG.forEach(function(q){if(q.dis)q.N.forEach(function(w,k){L.push({a:q.pts[k],b:q.pts[k+1],nx:w.nx,ny:w.ny,uz:q.t,t:cm(q.A.segs[k].mm),yr:.5,ic:0})})});
  L.forEach(function(q){q.L=Math.hypot(q.b.x-q.a.x,q.b.y-q.a.y)||1});L.sort(function(p,q){return p.ic-q.ic||q.L-p.L});
  L.forEach(function(q){var R=0,b=G.bb,i,ux=(q.b.x-q.a.x)/q.L,uy=(q.b.y-q.a.y)/q.L,a=Math.atan2(uy,ux)*180/PI;[[0,1],[2,1],[2,3],[0,3]].forEach(function(c){R=Math.max(R,-((b[c[0]]-q.a.x)*q.nx+(b[c[1]]-q.a.y)*q.ny))});
    for(i=0;i<6;i++){var uz=i?R:q.uz,kd=i?i-1:0,yr=i?.5:q.yr,e=uz+F*(1.3+kd*1.9),f=Math.min(F,q.L/(q.t.length*.62)),at=function(u,m){return {x:q.a.x+ux*u-q.nx*m,y:q.a.y+uy*u-q.ny*m}},c=at(q.L/2,e),y=at(q.L*yr,e+F*.75),
        cr={x:c.x,y:c.y,w:Math.max(F*.3,q.L-F*.7),d:F*.5,a:a},yz={x:y.x,y:y.y,w:q.t.length*.62*f+F*.2,d:f*1.05,a:a};
      var kotu=K.some(function(z){return carp(cr,z,1)||carp(yz,z,1)});
      if(!kotu&&!i)kotu=kose(yz).concat([y,at(q.L*.3,e),at(q.L*.7,e)]).some(function(p){return bant&&icinde(bant,p.x,p.y)||G.AG.some(function(g){return g.dis&&g.poly&&icinde(g.poly,p.x,p.y)})});
      if(!kotu||i===5){q.uz=uz;q.kd=kd;q.yr=yr;q.uza=i?1:0;K.push(cr,yz);break}}});
  return L}
function sigdir(W,H,py){var b=G.bb,m=AY.olcu?py*(G.kat?4.6:2.9):py*.9,mx=m,my=m,s,i;for(i=0;i<2;i++){s=Math.min((W-2*mx)/(b[2]-b[0]),(H-2*my)/(b[3]-b[1]));if(i||!AY.olcu||G.kat)break;olcuYer(s,py).forEach(function(q){if(!q.kd)return;var e=m+py*1.9*q.kd;if(Math.abs(q.ny)>.3)my=Math.max(my,e);if(Math.abs(q.nx)>.3)mx=Math.max(mx,e)})}return {s:s,x:W/2-(b[0]+b[2])/2*s,y:H/2-(b[1]+b[3])/2*s}}

/* ---- ekran ---- */
var IK={ok:'<path d="M5 12.500 10 17.500 19.500 7"/>',kuc:'<path d="M5 12h14"/>',buy:'<path d="M5 12h14M12 5v14"/>',ayna:'<path d="M12 3v18M9 7 3 17h6zM15 7l6 10h-6z"/>',geri:'<path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12"/>',ger:'<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4"/>',ile:'<path d="M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',mik:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',sol:'<path d="M4 4v6h6M4.500 10a8 8 0 1 1-.5 4"/>',sag:'<path d="M20 4v6h-6M19.500 10a8 8 0 1 0 .5 4"/>',cog:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',renk:'<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>',sil:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 oda:'<path d="M4 4h16v7h-6v9H4z"/><path d="M7.500 8h5"/>',esya:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3zM6 18v2M18 18v2"/>',zemin:'<path d="M3 5h18v14H3zM3 12h18M9 5v7M15 12v7"/>',gor:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',cik:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',sig:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'};
function ik(n,b){return '<svg viewBox="0 0 24 24" width="'+(b||20)+'" height="'+(b||20)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IK[n]+'</svg>'}
var CSS='#yplE{position:fixed;inset:0;z-index:8400;background:var(--bg);color:var(--yazi);display:flex;flex-direction:column;overflow:hidden;overscroll-behavior:contain}#yplE *{box-sizing:border-box}#yplE button{font-family:var(--font-govde);color:var(--yazi);background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'
 +'#yplE button.on svg{stroke:var(--lazer)!important;color:var(--lazer)!important;opacity:1!important}#yplE button:active svg{stroke:#fff!important}#yplE button:active,#yplE button.bas{background:var(--lazer)!important;color:#fff!important;border-color:var(--lazer)!important}#yplE button.on{border-color:var(--lazer);box-shadow:inset 0 0 0 1px var(--lazer);font-weight:700}#yplE button:disabled{opacity:.35}'
 +'.ypU{display:flex;gap:6px;align-items:center;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;border-bottom:1px solid var(--cizgi);background:var(--kart)}.ypU>div{flex:1;min-width:0}.ypU b,.ypU small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ypU b{font:700 18px var(--font-baslik)}.ypU small{color:var(--soluk);font-size:12px}.ypU button{flex:none;width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center}'
 +'.ypO{display:flex;flex-wrap:wrap;gap:5px;padding:6px 10px 0;max-height:78px;overflow-y:auto;flex:none}.ypO button{padding:5px 11px;font-size:13px}'
 +'#ypA{flex:1 1 0;min-height:0;position:relative}#ypC{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}#ypSg{position:absolute;right:10px;bottom:10px;width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center}'
 +'#ypP{flex:none;padding:0 10px}#ypP:empty{display:none}.ypK{max-height:31vh;overflow-y:auto;padding:8px 0;border-top:1px solid var(--cizgi)}.ypG{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.ypG button{padding:5px 2px;font-size:11.5px;line-height:1.2;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}.ypG canvas{width:52px;height:44px;display:block}.ypG small{color:var(--soluk);font:500 10.5px var(--font-sayi)}.ypG button:active small{color:#fff}'
 +'.ypS{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:7px;align-items:center}.ypS button{padding:7px 11px;font-size:13px;min-height:36px}.ypS .i{width:38px;height:38px;padding:0;display:flex;align-items:center;justify-content:center}.ypS .ok{background:var(--grad,var(--lazer))!important;color:#fff!important;border-color:transparent!important;width:52px}#yplE .ypS .ok svg{stroke:#fff!important;color:#fff!important}.ypS b{font-size:14px;flex:1;min-width:90px}.ypS i{width:22px;height:22px;border-radius:50%;border:1px solid var(--cizgi);display:block}'
 +'.ypT{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}.ypT button{height:42px;font:600 18px var(--font-sayi);padding:0}'
 +'.ypB{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:7px 10px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--cizgi);background:var(--kart);flex:none}.ypB button{padding:6px 2px;font-size:12px;font-weight:600;display:flex;flex-direction:column;align-items:center;gap:2px}';
A.acik=function(){return !!$('yplE')};
A.kat=function(k){if(A.acik())return;KO=k;yp(k);k.yp.ad=k.yp.ad||{};k.yp.zb=k.yp.zb||{};TAB='';kur()};
A.ac=function(){KO=null;var o=oda();if(!o){toast('Önce bir oda açın');return}if(o.serbest){toast('Serbest sahnede duvar yok; ölçülü bir oda seçin');return}if(!kosul(o)){toast('Önce duvar ölçülerini girin');return}
  if(A.acik())return;kur()};
function kur(){if(!$('ypSt')){var st=document.createElement('style');st.id='ypSt';st.textContent=CSS;document.head.appendChild(st)}
  var e=document.createElement('div');e.id='yplE';e.setAttribute('role','dialog');e.setAttribute('aria-label','Tefriş planı');
  e.innerHTML='<div class="ypU"><div><b>Tefriş planı</b><small id="ypAd"></small></div><button data-y="ger" aria-label="Geri al">'+ik('ger')+'</button><button data-y="ile" aria-label="İleri al">'+ik('ile')+'</button><button class="mikBtn" aria-label="Sesli komut">'+ik('mik',18)+'</button><button data-y="kapat" aria-label="Kapat">'+ik('x')+'</button></div><div class="ypO" id="ypO"></div><div id="ypA"><canvas id="ypC"></canvas><button id="ypSg" data-y="sig" aria-label="Ekrana sığdır">'+ik('sig')+'</button></div><div id="ypP"></div><div class="ypB"'+(KO?' style="grid-template-columns:repeat(5,minmax(0,1fr))"':'')+'>'+[['esya','Tefriş'],['zemin','Zemin'],['gor','Görünüm'],['cik','Çıktı']].concat(KO?[['oda','Oda']]:[]).map(function(q){return '<button data-t="'+q[0]+'">'+ik(q[0],22)+q[1]+'</button>'}).join('')+'</div>';
  document.body.appendChild(e);e.addEventListener('click',tikla);bagla($('ypC'));odaYukle();try{SES.sync()}catch(x){}
  try{document.fonts.load('700 16px "Barlow Semi Condensed"').then(iste)}catch(x){}
  if(window.ResizeObserver)new ResizeObserver(function(){if(A.acik()&&G)boyut()}).observe($('ypA'))}
A.kapat=function(){var e=$('yplE');if(e)e.remove();PT={};SUR=null;TUS=null;if(KO){KO=null;G=null;return}try{render()}catch(x){}};
A.geri=function(){if(TUS){TUS=null;panel();return}if(SEC>=0){SEC=-1;panel();iste();return}if(TAB){TAB='';panel();return}A.kapat()};
function odaYukle(){G=geo(od());SEC=-1;BLG=-1;GE=[];IL=[];TUS=null;DUR=0;$('ypAd').textContent=KO?KO.ad:(S.dosya||'Adsız')+' · '+oda().ad;if(KO){BLG=0;$('ypO').style.display='none';panel();boyut();return}
  var L=S.odalar.map(function(r,i){return [r,i]}).filter(function(q){return kosul(q[0])});$('ypO').style.display=L.length>1?'':'none';$('ypO').innerHTML=L.map(function(q){return '<button data-oda="'+q[1]+'" class="'+(q[1]===S.ri?'on':'')+'">'+kapiQ(q[0].ad||('Oda '+(q[1]+1)))+'</button>'}).join('');
  panel();boyut()}
function boyut(){var c=$('ypC'),r=$('ypA').getBoundingClientRect(),z=Math.min(3,window.devicePixelRatio||1),w=Math.round(r.width*z),h=Math.round(r.height*z);if(!w||!h)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h}if(!DUR)V=sigdir(r.width,r.height,12);iste()}
function iste(){if(!RAF)RAF=requestAnimationFrame(function(){RAF=0;var c=$('ypC');if(!c||!G)return;var g=c.getContext('2d'),z=Math.min(3,window.devicePixelRatio||1);g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);ciz0(g,V,z,{fs:G.kat?10:12,sec:1,renk:getComputedStyle(document.documentElement).getPropertyValue('--lazer').trim()||'#d946ef'})})}
function an(){return JSON.stringify(yp())}
function sakla(es){GE.push(es);if(GE.length>60)GE.shift();IL=[];kayYaz();panel();iste()}
function kayYaz(){try{if(KO)KO.sakla();else kaydet()}catch(x){}}
function degis(f){var es=an();f(yp());sakla(es)}
function gerIle(a,b){if(!a.length){toast(a===GE?'Geri alınacak işlem yok':'İleri alınacak işlem yok');return}b.push(an());od().yp=JSON.parse(a.pop());SEC=-1;TUS=null;if(KO)G=geo(KO);kayYaz();panel();iste()}
A.ekle=function(k){var t=ES[k],bo=boyu(k),e={k:k,x:0,y:0,a:0,w:bo[0],d:bo[1]},ok;TAB='esya';degis(function(y){ok=yerBul(e);/* L biçimli sığmıyorsa bir boy küçüğü denenir */if(!ok&&LK[k])[.85,.75].forEach(function(f){if(ok)return;e.w=Math.round(bo[0]*f/50)*50;e.d=Math.round(bo[1]*f/50)*50;ok=yerBul(e)});if(!ok){e.w=bo[0];e.d=bo[1]}e.x=Math.round(e.x);e.y=Math.round(e.y);y.es.push(e);SEC=y.es.length-1});toast(t[0]+(ok?' eklendi':': boş yer bulunamadı, ortaya konuldu'))};
/* oda adına ve büyüklüğüne göre hazır yerleşim; sığmayan eşya konmaz */
function dose(yalniz){var n=0,ek=function(k,w,c){var bo=boyu(k),e={k:k,x:0,y:0,a:0,w:w||bo[0],d:bo[1]};if(c!=null)e.c=c;if(!yerBul(e))return false;e.x=Math.round(e.x);e.y=Math.round(e.y);yp().es.push(e);n++;return true},ilk=function(L){for(var i=0;i<L.length;i++)if(ek.apply(null,[].concat(L[i])))return true;return false};
  degis(function(y){var es0=BLG;G.B.forEach(function(b){if(yalniz!=null&&b.i!==yalniz)return;var a=String(b.ad||'').toLocaleLowerCase('tr-TR'),m=b.m2||0;if(!a)return;y.es=y.es.filter(function(e){return !icinde(b.p,e.x,e.y)});BLG=b.i;
    if(/salon|oturma/.test(a)){ilk(['koltuk3','koltuk2']);ek('tv')||ek('tv',1500);if(m>14)ek('koltuk2');ek('hali');ek('sehpa')||ek('sehpa',800);if(m>18)ilk(['masa6','masa4']);if(m>16)ek('berjer');ek('bitki')}
    else if(/çocuk|genç/.test(a)){ek('tek',null,3);ilk([['gardirop',1500],['gardirop',1000]]);ek('calisma')||ek('calisma',1000);if(m>9)ek('hali',1600)}
    else if(/yatak|ebeveyn|ebv|misafir/.test(a)){if(!(m>=8.5&&ek('cift')))ek('tek');ilk(['gardirop',['gardirop',1200]]);ek('komodin');ek('komodin');if(m>12)ek('sifonyer')}
    else if(/banyo|duş/.test(a)){if(!(m>5.5&&ek('kuvet')))ek('dus');ek('klozet');ilk(['lavabo',['lavabo',600]]);if(m>4.5)ek('camasir')}
    else if(/w\.?\s?c|tuvalet|lavabo/.test(a)){ek('klozet');ilk([['lavabo',600],['lavabo',450]])}
    else if(/mutfak/.test(a)){ek('buz');ilk([['tezgah',3000],['tezgah',2400],['tezgah',1800]]);if(m>8)ilk(['masa4','yuvarlak'])}
    else if(/antre|giriş|vestiyer|giyinme/.test(a))ilk([['gardirop',1500],['gardirop',1000]]);
    else if(/balkon|teras|veranda/.test(a)){if(m>6)ek('yuvarlak');ek('bitki')}
    else if(/çalışma|ofis/.test(a)){ek('calisma');ek('kitaplik');ek('bitki')}});BLG=es0;SEC=-1});toast(n?n+' eşya yerleştirildi':'Adı belli oda yok; önce oda adını seçin')}
var ADLAR=['Salon','Mutfak','Yatak Odası','Çocuk Odası','Ebeveyn Yatak Odası','Banyo','Ebeveyn Banyosu','WC','Antre','Koridor','Balkon','Teras','Giyinme Odası','Çalışma Odası','Kiler','Çamaşır Odası'];
function adVer(a){if(!KO)return;degis(function(y){(y.ad=y.ad||{})[BLG]=a;G=geo(KO)});toast(a?'Oda adı: '+a:'Oda adı kaldırıldı')}
function sec(){return yp().es[SEC]}
function secli(f){var e=sec();if(!e){toast('Önce bir eşyaya dokunun');return false}degis(function(){f(e)});return true}
function don(f){return secli(function(e){e.a=((e.a+f)%360+360)%360;tut(e)})}
function tut(e){G.Y.forEach(function(w){var u=(e.x-w.a.x)*w.ux+(e.y-w.a.y)*w.uy,m=(e.x-w.a.x)*w.nx+(e.y-w.a.y)*w.ny,h=yari(e,w.nx,w.ny);if(u>=0&&u<=w.L&&m>=0&&m<h){e.x+=w.nx*(h-m);e.y+=w.ny*(h-m)}});e.x=Math.round(e.x);e.y=Math.round(e.y)}
function olc(e,f,mm){var a=e.a*PI/180,o=e.d;e[f]=mm;if(f==='d'&&ES[e.k][4].v){e.x+=-Math.sin(a)*(mm-o)/2;e.y+=Math.cos(a)*(mm-o)/2}tut(e)}
function olcu(f,mm){if(!(mm>=200&&mm<=6000)){toast('Ölçü 20 ile 600 cm arasında olmalı');return false}return secli(function(e){olc(e,f,mm)})}
/* gerçek ölçüyü %10 büyütür / küçültür; duvara yaslı eşya duvarda kalır */
function olcek(f){secli(function(e){var w=Math.round(e.w*f/50)*50,d=Math.round(e.d*f/50)*50;if(Math.min(w,d)<200||Math.max(w,d)>6000){toast('Ölçü sınırına gelindi');return}olc(e,'w',w);olc(e,'d',d);yasla(e);e.x=Math.round(e.x);e.y=Math.round(e.y)})}
function ayna(){secli(function(e){if(!LK[e.k]){toast('Yalnız L biçimli eşya aynalanır');return}if(e.t)delete e.t;else e.t=1})}
function tamam(){SEC=-1;TUS=null;TAB='esya';panel();iste()}
function cog(){secli(function(e){var y=yp(),n=Object.assign({},e),a=e.a*PI/180,E=engel(n),b=G.B.filter(function(q){return icinde(q.p,e.x,e.y)}).pop()||G.B[0],ok=[1,-1].some(function(q){n.x=Math.round(e.x+Math.cos(a)*q*(e.w+10));n.y=Math.round(e.y+Math.sin(a)*q*(e.w+10));return uygun(n,E,b)});if(!ok){n.x=e.x+200;n.y=e.y+200;tut(n)}y.es.push(n);SEC=y.es.length-1})}
function sil(){var e=sec();if(!e){toast('Önce bir eşyaya dokunun');return false}var ad=ES[e.k][0];degis(function(y){y.es.splice(SEC,1);SEC=-1});toast(ad+' silindi');return true}
function zemSec(z){degis(function(y){if(BLG<0&&!KO)y.z=z;else{y.zb=y.zb||{};y.zb[BLG]=z}});toast(bolge(BLG).ad+' zemini: '+ZEM[z][0])}
function ayar(k,v){AY[k]=v==null?(AY[k]?0:1):v;ayYaz();if(k==='olcu'&&!DUR)boyut();panel();iste()}

/* alt panel */
function panel(){var p=$('ypP');if(!p)return;var ks=p.querySelector('.ypK'),kay=ks&&ks.dataset.n===TAB+KAT?ks.scrollTop:(A.kay||{})[TAB+KAT]||0,e=sec(),h='';
  if(e){h='<div class="ypK"><div class="ypS"><b>'+ES[e.k][0]+'</b><button data-f="w" class="'+(TUS&&TUS.f==='w'?'on':'')+'">G '+(TUS&&TUS.f==='w'?(TUS.v||'…'):cm(e.w))+'</button><button data-f="d" class="'+(TUS&&TUS.f==='d'?'on':'')+'">D '+(TUS&&TUS.f==='d'?(TUS.v||'…'):cm(e.d))+'</button><button class="i ok" data-y="tamam" aria-label="Tamam, sıradaki eşya">'+ik('ok',22)+'</button></div>';
    if(TUS)h+='<div class="ypT">'+['1','2','3','4','5','6','7','8','9','0',',','⌫'].map(function(q){return '<button data-n="'+q+'">'+q+'</button>'}).join('')+'<button data-n="ok" style="grid-column:1/-1">Tamam</button></div>';
    else h+='<div class="ypS" style="margin:0"><button class="i" data-y="sol" aria-label="Sola döndür">'+ik('sol')+'</button><button class="i" data-y="sag" aria-label="Sağa döndür">'+ik('sag')+'</button><button data-y="on5">15°</button><button class="i" data-y="cog" aria-label="Çoğalt">'+ik('cog')+'</button><button class="i" data-y="kuc" aria-label="Küçült">'+ik('kuc')+'</button><button class="i" data-y="buy" aria-label="Büyüt">'+ik('buy')+'</button>'+(LK[e.k]?'<button class="i" data-y="ayna" aria-label="Aynala">'+ik('ayna')+'</button>':'')+'<button class="i" data-y="sil" aria-label="Sil">'+ik('sil')+'</button>'+(ES[e.k][4].r!=null?RNK.map(function(r,i){var o=(e.c!=null?e.c:ES[e.k][4].r)===i;return '<button class="i'+(o?' on':'')+'" data-c="'+i+'" aria-label="'+r[0]+'"><i style="background:'+r[1]+'"></i></button>'}).join(''):'')+'</div>';h+='</div>'}
  else if(TAB==='esya')h='<div class="ypK" data-n="'+TAB+KAT+'"><div class="ypS">'+KT.map(function(k){return '<button data-k="'+k[0]+'" class="'+(k[0]===KAT?'on':'')+'">'+k[1]+'</button>'}).join('')+'</div><div class="ypG">'+KT.filter(function(k){return k[0]===KAT})[0][2].map(function(q){return '<button data-e="'+q+'"><canvas data-th="'+q+'" width="156" height="132"></canvas>'+ES[q][0]+'<small>'+boyu(q).map(cm).join('×')+'</small></button>'}).join('')+'</div></div>';
  else if(TAB==='zemin'){var b=bolge(BLG),z=(BLG<0?yp().z:(yp().zb||{})[BLG])||zeminOto(b.ad);h='<div class="ypK" data-n="'+TAB+KAT+'"><div class="ypS">'+(G.B.length>1?G.B.filter(function(q){return !G.kat||q.kp||q.ad}).map(function(q){return '<button data-b="'+q.i+'" class="'+(q.i===b.i?'on':'')+'">'+kapiQ(q.ad||'Adsız oda')+'</button>'}).join(''):'<b>'+kapiQ(b.ad)+' zemini</b>')+'</div><div class="ypG">'+Object.keys(ZEM).map(function(q){return '<button data-z="'+q+'" class="'+(q===z?'on':'')+'"><canvas data-zt="'+q+'" width="156" height="132"></canvas>'+ZEM[q][0]+'</button>'}).join('')+'</div></div>'}
  else if(TAB==='oda'){var bo=bolge(BLG);h='<div class="ypK" data-n="'+TAB+KAT+'"><div class="ypS"><button class="bas2" data-y="dose">Tüm daireyi tefriş et</button><button data-y="dose1">Bu odayı tefriş et</button><button data-y="bosalt">Tefrişi kaldır</button></div><div class="ypS"><b>'+(bo.ad?kapiQ(bo.ad):'Adsız oda')+' · '+(bo.m2||0).toFixed(1).replace('.',',')+' m²</b></div><div class="ypS" style="margin:0">'+ADLAR.map(function(a){return '<button data-ad="'+a+'" class="'+(a===bo.ad?'on':'')+'">'+a+'</button>'}).join('')+'<button data-ad="">Adı kaldır</button></div></div>'}
  else if(TAB==='gor')h='<div class="ypK"><div class="ypS">'+[['olcu','Ölçüler'],['ad','Oda adı ve m²'],['mod','Modüller'],['golge','Gölge']].filter(function(q){return !KO||q[0]!=='mod'}).map(function(q){return '<button data-a="'+q[0]+'" class="'+(AY[q[0]]?'on':'')+'" aria-pressed="'+!!AY[q[0]]+'">'+q[1]+'</button>'}).join('')+(KO&&KO.yenile?'<button data-y="yenile">Planı yeniden çıkar</button>':'')+'</div><div class="ypS" style="margin:0"><b style="flex:none">Duvar</b>'+DUV.map(function(q,i){return '<button data-d="'+i+'" class="'+(AY.duvar===i?'on':'')+'">'+q[0]+'</button>'}).join('')+'</div></div>';
  else if(TAB==='cik')h='<div class="ypK"><div class="ypS" style="margin:0"><button data-y="pdf">PDF</button>'+(!KO&&S.odalar.filter(kosul).length>1?'<button data-y="pdfh">Tüm odalar PDF</button>':'')+'<button data-y="jpg">JPG kaydet</button><button data-y="jpgp">JPG paylaş</button></div></div>';
  p.innerHTML=h;ks=p.querySelector('.ypK');if(ks&&ks.dataset.n){ks.scrollTop=kay;ks.onscroll=function(){(A.kay=A.kay||{})[ks.dataset.n]=ks.scrollTop}}
  [].forEach.call(p.querySelectorAll('[data-th]'),function(c){var t=ES[c.dataset.th],g=c.getContext('2d'),s=Math.min(146/t[1],122/t[2]);g.setTransform(s,0,0,s,78,66);esya(g,{k:c.dataset.th,x:0,y:0,a:0,w:t[1],d:t[2]},0,s)});
  [].forEach.call(p.querySelectorAll('[data-zt]'),function(c){var g=c.getContext('2d');g.scale(.13,.13);g.fillStyle=doku(g,c.dataset.zt);g.fillRect(0,0,1200,1016);g.strokeStyle='#9aa1a8';g.lineWidth=10;g.strokeRect(0,0,1200,1016)});
  [].forEach.call(document.querySelectorAll('#yplE .ypB [data-t]'),function(q){q.classList.toggle('on',!e&&q.dataset.t===TAB)});
  document.querySelector('#yplE [data-y=ger]').disabled=!GE.length;document.querySelector('#yplE [data-y=ile]').disabled=!IL.length}
function tus(n){if(!TUS)return;if(n==='ok'){var v=parseFloat(TUS.v.replace(',','.')),f=TUS.f;TUS=null;if(TUS===null&&isNaN(v)){panel();return}if(!olcu(f,Math.round(v*10)))panel();return}
  if(n==='⌫')TUS.v=TUS.v.slice(0,-1);else if(n===','){if(TUS.v&&TUS.v.indexOf(',')<0)TUS.v+=','}else if(TUS.v.length<5)TUS.v+=n;
  var v2=parseFloat(TUS.v.replace(',','.')),b=document.querySelector('#yplE [data-f="'+TUS.f+'"]');if(b)b.textContent=(TUS.f==='w'?'G ':'D ')+(TUS.v||'…');void v2}
function tikla(ev){var t=ev.target.closest('button');if(!t||!t.classList.contains('mikBtn'))ev.stopPropagation();if(!t)return;var d=t.dataset;
  if(d.oda!=null){S.ri=+d.oda;S.sel=null;S.cw=1;odaYukle();return}
  if(d.n){t.classList.add('bas');setTimeout(function(){t.classList.remove('bas')},140);tus(d.n);return}
  if(d.t){var se=SEC>=0;SEC=-1;TUS=null;TAB=!se&&TAB===d.t&&$('ypP').innerHTML?'':d.t;panel();iste();return}
  if(d.ad!=null){adVer(d.ad);return}
  if(d.k){KAT=d.k;panel();return}if(d.e){A.ekle(d.e);return}if(d.z){zemSec(d.z);return}if(d.b!=null){BLG=+d.b;panel();iste();return}
  if(d.a){ayar(d.a);return}if(d.d!=null){ayar('duvar',+d.d);return}if(d.c!=null){secli(function(e){e.c=+d.c});return}
  if(d.f){TUS=TUS&&TUS.f===d.f?null:{f:d.f,v:''};panel();return}if(d.y)is(d.y)}
function is(k){({ger:function(){gerIle(GE,IL)},ile:function(){gerIle(IL,GE)},kapat:A.kapat,sig:function(){DUR=0;boyut()},dose:function(){dose()},dose1:function(){dose(BLG)},bosalt:function(){degis(function(y){y.es=[]});toast('Tefriş kaldırıldı')},yenile:function(){if(KO&&KO.yenile)KO.yenile()},birak:function(){SEC=-1;TUS=null;panel();iste()},sol:function(){don(-90)},sag:function(){don(90)},on5:function(){don(15)},tamam:tamam,kuc:function(){olcek(.9)},buy:function(){olcek(1.1)},ayna:ayna,cog:cog,sil:sil,pdf:function(){pdf(false)},pdfh:function(){pdf(true)},jpg:function(){jpg(false)},jpgp:function(){jpg(true)}}[k]||function(){})()}
/* dokunuş: eşya sürükle, boş yerden kaydır, iki parmakla yaklaştır */
function bagla(c){function yer(e){var r=c.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function mm(p){return {x:(p.x-V.x)/V.s,y:(p.y-V.y)/V.s}}
  function bul(m){var L=yp().es,al=-1;for(var i=L.length-1;i>=0;i--){var e=L[i];if(!ES[e.k])continue;var a=-e.a*PI/180,dx=m.x-e.x,dy=m.y-e.y,x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a),p=Math.max(0,14/V.s-Math.min(e.w,e.d)/2);if(LK[e.k]){var lk=LK[e.k](e.w,e.d);if((e.t?-x:x)>-e.w/2+lk+p&&y>-e.d/2+lk+p)continue}if(Math.abs(x)<e.w/2+p&&Math.abs(y)<e.d/2+p){if(ES[e.k][4].z===0){if(al<0)al=i}else return i}}return al}
  c.addEventListener('pointerdown',function(ev){try{c.setPointerCapture(ev.pointerId)}catch(x){}var p=yer(ev),k;PT[ev.pointerId]=p;k=Object.keys(PT);
    if(k.length===2){if(SUR&&SUR.i>=0&&SUR.oy){var q=yp().es[SUR.i];q.x=SUR.ex;q.y=SUR.ey;q.a=SUR.ea}var a=PT[k[0]],b=PT[k[1]];SUR={iki:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:V.s,m:mm({x:(a.x+b.x)/2,y:(a.y+b.y)/2})};return}
    if(k.length>2)return;var i=bul(mm(p)),e=yp().es[i];SUR={i:i,p:p,oy:false,vx:V.x,vy:V.y,es:an()};if(e){SUR.ex=e.x;SUR.ey=e.y;SUR.ea=e.a}});
  c.addEventListener('pointermove',function(ev){if(!PT[ev.pointerId]||!SUR)return;var p=PT[ev.pointerId]=yer(ev);
    if(SUR.iki){var k=Object.keys(PT);if(k.length<2)return;var a=PT[k[0]],b=PT[k[1]],x=(a.x+b.x)/2,y=(a.y+b.y)/2;V.s=Math.max(.02,Math.min(1.2,SUR.s*Math.hypot(a.x-b.x,a.y-b.y)/SUR.d));V.x=x-SUR.m.x*V.s;V.y=y-SUR.m.y*V.s;DUR=1;iste();return}
    var dx=p.x-SUR.p.x,dy=p.y-SUR.p.y;if(!SUR.oy&&Math.hypot(dx,dy)<7)return;
    if(!SUR.oy){SUR.oy=true;if(SUR.i>=0&&SEC!==SUR.i){SEC=SUR.i;TUS=null;panel()}}
    if(SUR.i>=0){var e=yp().es[SUR.i];e.a=SUR.ea;e.x=SUR.ex+dx/V.s;e.y=SUR.ey+dy/V.s;yasla(e)}else{V.x=SUR.vx+dx;V.y=SUR.vy+dy;DUR=1}iste()});
  function bit(ev){if(!PT[ev.pointerId])return;delete PT[ev.pointerId];var s=SUR;if(!s)return;if(s.iki){if(!Object.keys(PT).length)SUR=null;return}SUR=null;
    if(s.i>=0){var e=yp().es[s.i];if(s.oy){if(ev.type==='pointercancel'){e.x=s.ex;e.y=s.ey;e.a=s.ea;iste();return}e.x=Math.round(e.x);e.y=Math.round(e.y);sakla(s.es)}else{SEC=s.i;TUS=null;panel();iste()}return}
    if(!s.oy&&ev.type!=='pointercancel'){var m=mm(s.p),b=G.B.filter(function(q){return icinde(q.p,m.x,m.y)}).pop();SEC=-1;TUS=null;if(b){BLG=b.i;if(KO&&!TAB)TAB='oda'}panel();iste()}}
  c.addEventListener('pointerup',bit);c.addEventListener('pointercancel',bit);
  c.addEventListener('wheel',function(ev){ev.preventDefault();var p=yer(ev),m=mm(p);V.s=Math.max(.02,Math.min(1.2,V.s*(ev.deltaY<0?1.12:.89)));V.x=p.x-m.x*V.s;V.y=p.y-m.y*V.s;DUR=1;iste()},{passive:false})}

/* ---- çıktı: A4 sayfa ---- */
function sayfa(o){var es=G,y;G=geo(o);var b=G.bb,yat=(b[2]-b[0])>(b[3]-b[1])*1.12,W=yat?1754:1240,H=yat?1240:1754,z=PDFK,c=document.createElement('canvas');c.width=W*z;c.height=H*z;var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  try{var ust=130,alt=70,v=sigdir(W-80,H-ust-alt,24);v.x+=40;v.y+=ust;ciz0(g,v,z,{fs:24,o:o});
    g.setTransform(z,0,0,z,0,0);g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#1b1f24';g.font='700 38px "Barlow Semi Condensed",sans-serif';g.fillText(KO?KO.ad:(S.dosya||'Adsız')+' · '+(o.ad||'Oda'),60,78,W-330);
    g.font='500 21px "IBM Plex Sans",sans-serif';g.fillStyle='#5a616b';g.fillText('Tefriş planı · '+new Date().toLocaleDateString('tr-TR')+(AY.olcu?' · ölçüler cm':''),60,110);try{logoKoy(g,W-60,36,84,true)}catch(x){}
    y=H-40;var m=1000*v.s,n=m<120?2:1;g.strokeStyle='#1b1f24';g.lineWidth=2;for(var i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#1b1f24';g.fillRect(60+i*m*n/4,y-9,m*n/4,9);g.strokeRect(60+i*m*n/4,y-9,m*n/4,9)}g.fillStyle='#1b1f24';g.font='600 18px "IBM Plex Mono",monospace';g.fillText('0',55,y-17);g.fillText(n+' m',60+m*n-14,y-17)}finally{G=es}
  return c}
async function hazir(){try{await document.fonts.load('700 38px "Barlow Semi Condensed"');await document.fonts.load('600 20px "IBM Plex Mono"');await logoHazir()}catch(x){}}
async function pdf(hep){toast('PDF hazırlanıyor…');await hazir();try{var L=hep?S.odalar.filter(function(o){return kosul(o)}):[od()],P=[];for(var i=0;i<L.length;i++){P.push(sayfa(L[i]).toDataURL('image/jpeg',.92));await new Promise(function(k){setTimeout(k,0)})}
  pdfGoster(P,'ARMODE - '+(KO?KO.ad:dosyaAd({ad:S.dosya}))+' - '+(hep||KO?'':oda().ad+' ')+'Tefriş planı')}catch(x){toast('PDF hazırlanamadı')}}
async function jpg(pay){await hazir();var j;try{j=sayfa(od()).toDataURL('image/jpeg',.93)}catch(x){toast('JPG hazırlanamadı');return}var P=window.APK?window.Capacitor.Plugins:null;
  function indir(n){var a=document.createElement('a');a.href=j;a.download=n;document.body.appendChild(a);a.click();a.remove();toast('JPG indirildi')}
  if(!pay){adSor((KO?KO.ad+' - Tefriş planı':oneriAd('Tefriş planı',true)),'jpg',function(n){n+='.jpg';if(P&&P.Filesystem)P.Filesystem.writeFile({path:n,data:j.split(',')[1],directory:'DOCUMENTS'}).then(function(){toast('Kaydedildi: Belgeler / '+n)}).catch(function(){indir(n)});else indir(n)});return}
  var ad=(KO?KO.ad+' - Tefriş planı':oneriAd('Tefriş planı',true));try{if(P&&P.Share&&P.Filesystem){var w=await P.Filesystem.writeFile({path:ad+'.jpg',data:j.split(',')[1],directory:'CACHE'});await P.Share.share({title:ad,files:[w.uri],dialogTitle:'Tefriş planı gönder'});return}
    var f=new File([await (await fetch(j)).blob()],ad+'.jpg',{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:ad});return}indir(ad+'.jpg')}catch(x){if(!/cancel|abort/i.test(String(x&&(x.name+x.message))))toast('JPG paylaşılamadı')}}
A.sayfa=sayfa;

/* ---- ses ---- */
function esyaBul(s){for(var i=0;i<SOZ.length;i++){var m=s.match(new RegExp('(?:^| )(?:'+SOZ[i][0]+')'));if(m)return SOZ[i][1]}return null}
A.ses=function(s){var m,R=function(r){return m=s.match(r)},n;
  if(R(/^(kapat|ekranı kapat|sayfayı kapat|(yerleşim|tefriş) planını kapat|geri dön|çık)$/)){A.kapat();return true}
  if(R(/^(vazgeç|seçimi (kapat|kaldır|bırak)|bırak)$/)){A.geri();return true}
  if(R(/^geri al$/)){gerIle(GE,IL);return true}if(R(/^(ileri|ileri al|yinele)$/)){gerIle(IL,GE);return true}
  if(KO){if(R(/^(tüm |bütün )?(daireyi|evi|planı|odaları) (döşe|yerleştir|tefriş et)$|^otomatik (döşe|tefriş)$|^tefriş et$/)){dose();return true}if(R(/^(bu )?odayı (döşe|tefriş et)$/)){dose(BLG);return true}if(R(/^planı yeniden çıkar$/)){if(KO.yenile)KO.yenile();return true}if(R(/^oda( bölümü| adları)?$/)){SEC=-1;TAB='oda';panel();iste();return true}
    if(R(/^oda(nın)? adı(nı)? (.+?)( yap| olsun)?$/)&&!/^(aç|göster|kapat|gizle)$/.test(m[3])){adVer(ADLAR.filter(function(a){return a.toLocaleLowerCase('tr-TR')===m[3]})[0]||m[3].charAt(0).toLocaleUpperCase('tr-TR')+m[3].slice(1));return true}
    var kb=G.B.filter(function(b){var a=String(b.ad||'').toLocaleLowerCase('tr-TR');return a&&s.indexOf(a)===0&&/^( seç| ?'?[ynsı]*[ıiuü]? (döşe|tefriş et))?$/.test(s.slice(a.length))})[0];if(kb){BLG=kb.i;SEC=-1;TAB='oda';if(/(döşe|tefriş et)$/.test(s))dose(kb.i);else{panel();iste()}return true}}
  if(R(/^(tefriş|eşya|zemin|görünüm|çıktı)(lar|ler|yı|i|ü)?( (aç|göster|bölümü|sekmesi))?$/)){SEC=-1;TUS=null;TAB={'tefriş':'esya','eşya':'esya',zemin:'zemin','görünüm':'gor','çıktı':'cik'}[m[1]];panel();iste();return true}
  if(R(/^(tüm odalar(ın)? pdf(i|'i)?|bütün odalar pdf|hepsini pdf( yap)?)$/)){pdf(true);return true}if(R(/^pdf( yap| al| çıkar| aç)?$/)){pdf(false);return true}
  if(R(/^(jpg|resim|görüntü|fotoğraf)( kaydet| al)?$/)){jpg(false);return true}if(R(/^(jpg |resmi? |görüntüyü )?(paylaş|gönder)$/)){jpg(true);return true}
  if(R(/^(sığdır|ekrana sığdır|tamamını göster)$/)){DUR=0;boyut();return true}
  if(R(/^(yaklaştır|uzaklaştır)$/)){var r=$('ypA').getBoundingClientRect(),f=m[1]==='yaklaştır'?1.35:.74,cx=r.width/2,cy=r.height/2;V.x=cx-(cx-V.x)*f;V.y=cy-(cy-V.y)*f;V.s*=f;DUR=1;iste();return true}
  if(R(/^(ölçü|ölçüler|ölçüleri|oda adı|oda adını|modüller|modülleri|mobilyaları?|gölge|gölgeyi) (aç|göster|kapat|gizle)$/)){ayar(/^ölçü/.test(m[1])?'olcu':/^oda/.test(m[1])?'ad':/^gölge/.test(m[1])?'golge':'mod',/aç|göster/.test(m[2])?1:0);return true}
  if(R(/^duvar(ları?| rengi(ni)?)? (antrasit|gri|siyah)( yap)?$/)){ayar('duvar',{antrasit:0,gri:1,siyah:2}[m[3]]);return true}
  /* zemin: "zemini parke yap", "mutfak zemini gri seramik" */
  if(/zemin|parke|balıksırtı|seramik|porselen|karo/.test(s)){var z=/balıksırtı/.test(s)?(/gri/.test(s)?'balikgri':'balik'):/ceviz/.test(s)?'ceviz':/gri parke/.test(s)?'griparke':/parke|meşe/.test(s)?'mese':/porselen|beyaz seramik/.test(s)?'porselen':/küçük|banyo karo/.test(s)?'kucuk':/seramik|karo/.test(s)?'serami':/taş/.test(s)?'tas':/düz|beyaz/.test(s)?'duz':null;
    var b=G.B.filter(function(q){return q.i>=0&&s.indexOf(String(q.ad).toLocaleLowerCase('tr-TR'))===0})[0];if(b)BLG=b.i;if(z){zemSec(z);return true}}
  if(R(/^(genişlik|genişliği|derinlik|derinliği) (.+?)( yap)?$/)&&(n=sesSayi(m[2]))!=null){olcu(/^gen/.test(m[1])?'w':'d',Math.round(n*10));return true}
  if(R(/^(sola|sağa|yukarı|aşağı) (.+?)( kaydır| taşı| götür)?$/)&&(n=sesSayi(m[2]))!=null){secli(function(e){var q={sola:[-1,0],'sağa':[1,0],'yukarı':[0,-1],'aşağı':[0,1]}[m[1]];e.x+=q[0]*n*10;e.y+=q[1]*n*10;tut(e)});return true}
  if(R(/^(sola )(döndür|çevir)$/)){don(-90);return true}if(R(/^(sağa )?(döndür|çevir)$/)){don(90);return true}if(R(/^(.+?) derece (döndür|çevir)$/)&&(n=sesSayi(m[1]))!=null){don(n);return true}
  if(R(/^(tamam|sıradaki|sıradaki eşya|başka eşya)$/)){tamam();return true}if(R(/^(eşyayı |bunu )?(küçült|büyüt)$/)){olcek(m[2]==='küçült'?.9:1.1);return true}if(R(/^(aynala|ters çevir)$/)){ayna();return true}
  if(R(/^(çoğalt|kopyala|aynısından( ekle)?|bir tane daha)$/)){if(sec())cog();else toast('Önce bir eşyaya dokunun');return true}
  if(R(/^(?:renk |rengi(?:ni)? )?(gri|beyaz|antrasit|mavi|turkuaz|yeşil|ceviz|meşe)( yap| renk| olsun)?$/)){var c=RNK.findIndex(function(q){return q[0].toLocaleLowerCase('tr-TR')===m[1]});secli(function(e){e.c=c});return true}
  if(R(/^(tüm |bütün )(eşyaları|eşyayı|yerleşimi) (sil|temizle)$|^tefrişi (sil|kaldır|temizle)$/)){if(!yp().es.length){toast('Eşya yok');return true}degis(function(y){y.es=[];SEC=-1});toast('Eşyalar silindi · geri al ile döner');return true}
  if(R(/^(sil|bunu sil|seçileni sil)$/)){sil();return true}
  var k=KT.filter(function(q){return s===q[1].toLocaleLowerCase('tr-TR')+' eşyaları'||s===q[1].toLocaleLowerCase('tr-TR')+' bölümü'})[0];if(k){SEC=-1;TAB='esya';KAT=k[0];panel();return true}
  if(R(/^(.+?)(?:(?:y|n)?[ıiuü])? (seç|sil)$/)){var es=esyaBul(m[1].replace(/ğ$/,'k').replace(/b$/,'p')),i=-1;yp().es.forEach(function(q,j){if(q.k===es||(es==='koltuk3'&&/^koltuk|kose/.test(q.k))||(es==='masa4'&&/^masa/.test(q.k))||(es==='cift'&&q.k==='tek'))i=j});if(es){if(i<0)toast('Planda yok: '+ES[es][0]);else{SEC=i;TUS=null;panel();iste();if(m[2]==='sil')sil()}return true}}
  if(R(/ (ekle|koy|yerleştir)$/)){var s2=s.replace(/ (bir|bir tane)(?= )/g,'').replace(/ (ekle|koy|yerleştir)$/,''),od=-1,u=0;if(KO){G.B.forEach(function(o){var a=String(o.ad||'').toLocaleLowerCase('tr-TR');if(a&&a.length>u&&s2.slice(0,a.length)===a&&/^(y?[ae]|n[ae]|s[ıi]n[ae])? /.test(s2.slice(a.length))){BLG=o.i;u=a.length}});if(u)s2=s2.slice(u).replace(/^\S* /,' ')}else S.odalar.forEach(function(o,j){var a=String(o.ad||'').toLocaleLowerCase('tr-TR');if(a&&a.length>u&&kosul(o)&&s2.slice(0,a.length).replace(/ğ$/,'k')===a&&/^(y?[ae]|n[ae]|s[ıi]n[ae])? /.test(s2.slice(a.length))){od=j;u=a.length}});
    if(od>=0){if(od!==S.ri){S.ri=od;S.sel=null;S.cw=1;odaYukle()}s2=s2.slice(u).replace(/^\S* /,' ')}
    var e2=esyaBul(s2);if(e2){A.ekle(e2);return true}toast('Bu eşya listede yok');return true}
  var oi=KO?-1:S.odalar.findIndex(function(o){return kosul(o)&&(s===String(o.ad||'').toLocaleLowerCase('tr-TR')||s===String(o.ad||'').toLocaleLowerCase('tr-TR')+' aç')});if(oi>=0){S.ri=oi;S.sel=null;S.cw=1;odaYukle();return true}
  if(R(/^(aşağı|yukarı) kaydır$/)){var kp=document.querySelector('#yplE .ypK');if(kp)kp.scrollBy(0,(m[1]==='aşağı'?1:-1)*160);return true}
  return sesBas('#yplE button',function(b){return sesAnahtar(b.getAttribute('aria-label')||b.textContent)===sesAnahtar(s)})};
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-ypl]'))A.ac()});
window.YERLES=A;
})();
