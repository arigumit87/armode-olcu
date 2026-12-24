/* ARMODE Ölçü · ODAYI TARA: birden çok fotoğraftan L / U / 4 duvar oda.
   Her fotoğrafta duvarlar birbirine 90° kabul edilir, kamera açısı buradan çözülür; bütün boylar TAVAN YÜKSEKLİĞİNE oran olarak
   tutulur. Tavan her karede aynı olduğundan tek gerçek ölçü (kapı, duvar, tavan…) bütün oranları birden cm'ye çevirir.
   Bölümler: 1 GEMINI · 2 GEOMETRİ · 3 KENETLEME · 4 ODA · 5 ÇİZİM · 6 EKRAN · 7 SES
   Kural: hiçbir şey kendiliğinden çalışmaz; analiz yalnız fotoğraf seçilince yapılır. */
(function(){
'use strict';
var A=ARTARA._,$=function(i){return document.getElementById(i)},ov=null,R=null;
var kac=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')},de=function(m){try{window.toast(m)}catch(x){}};
var ort=function(L){return L.reduce(function(a,b){return a+b},0)/L.length};

/* ================= 1 · GEMINI ================= */
var _I={type:'INTEGER'},_P={type:'ARRAY',items:_I},_S=function(a){return {type:'STRING',enum:a}},_O=function(p,r){return {type:'OBJECT',properties:p,required:r||Object.keys(p),propertyOrdering:Object.keys(p)}},_A=function(i){return {type:'ARRAY',items:i}};
var SIS=['Sen şantiye rölövesi çıkaran bir görüntü analiz motorusun. Sana bir odanın içinden çekilmiş fotoğraf verilir. Boş oda kabuğunu bul: duvarlar, kapı, pencere, kolon, tesisat, tavan havuzu. Yalnız şemaya uygun JSON döndür.',
'KOORDİNAT: değerler 0-1000 arası tam sayı; sol üst (0,0), sağ alt (1000,1000). Çizgiler [y1,x1,y2,x2], kutular [ymin,xmin,ymax,xmax].',
'walls: görünen düz duvarlar, SOLDAN SAĞA sırayla. Kapı, pencere, dolap, kaplama ya da renk değişimi duvarı bölmez; dar kolon ve dişler duvar değil columns olur. left_x / right_x: duvarın iki ucunun fotoğraftaki x yeri. left_corner / right_corner: o uçta gerçek duvar köşesi görünüyorsa true, duvar fotoğrafın kenarında kesiliyorsa false. main=true yalnız BİR duvarda: kameraya en dik bakan, köşeleri en iyi görünen duvar. top: duvarın tavanla (asma tavan ya da sarkıt varsa sarkıtın ALT yüzüyle) birleştiği çizginin iki ucu. bottom: duvarın zeminle birleştiği çizginin iki ucu; önünde eşya varsa çizgiyi eşyanın arkasından geçir.',
'openings: BÜTÜN kapı ve pencereler; box çerçevenin dış sınırı. Açık kapıda kapı boşluğunun kasası, kanat değil. Yan yana kanatlı pencere tek pencere. Kadraj kenarında kesilenleri de yaz.',
'columns: duvardan odaya çıkan düşey kolon ve dişler; box öne bakan yüz, depth_cm tahmini çıkıntı. fixtures: klima iç ünitesi (ac), priz, anahtar, sigorta panosu, kombi, petek; box.',
'wall: elemanın bağlı olduğu duvarın walls dizisindeki sırası (0dan).',
'band: tavanın çevresinde alçıpan sarkıt / tavan havuzu bandı varsa present=true; lower ve upper: ana duvar tarafındaki bandın odaya bakan dik alnının alt ve üst kenar çizgisi. Yoksa present=false, çizgiler boş dizi.',
'ceiling_cm: duvar dibindeki tavan yüksekliği tahmini. Referans: oda kapısı 90x210 cm, priz yerden 30-40 cm, anahtar 110 cm.',
'ignored: taşınabilir eşya (koltuk, masa, sandalye, dolap, su sebili, bitki, ekran); en büyük 6 tanesi. Bunları asla duvar ya da kolon sayma. Emin olmadığını yazma, uydurma.'].join('\n');
var SEMA=_O({walls:_A(_O({left_x:_I,right_x:_I,left_corner:{type:'BOOLEAN'},right_corner:{type:'BOOLEAN'},main:{type:'BOOLEAN'},top:_P,bottom:_P,same_as:_I})),ceiling_cm:_I,
  openings:_A(_O({kind:_S(['window','door']),wall:_I,box:_P})),columns:_A(_O({wall:_I,box:_P,depth_cm:_I})),fixtures:_A(_O({kind:_S(['ac','socket','switch','panel','boiler','radiator']),wall:_I,box:_P})),
  band:_O({present:{type:'BOOLEAN'},lower:_P,upper:_P}),ignored:_A(_O({name:{type:'STRING'},box:_P}))});
var TUR={ac:'klima',socket:'priz',switch:'anahtar',panel:'pano',boiler:'kombi',radiator:'radyator',window:'pencere',door:'kapi'};
var AD={klima:'Klima',priz:'Priz',anahtar:'Anahtar',pano:'Pano',kombi:'Kombi',radyator:'Petek',pencere:'Pencere',kapi:'Kapı',kolon:'Kolon'},NOK={priz:1,anahtar:1,kombi:1};
var kutu=function(b){if(!Array.isArray(b)||b.length!==4)return null;var k=b.map(Number);if(k.some(isNaN))return null;k=k.map(function(v){return Math.max(0,Math.min(1000,v))});var q={x0:Math.min(k[1],k[3]),x1:Math.max(k[1],k[3]),y0:Math.min(k[0],k[2]),y1:Math.max(k[0],k[2])};return q.x1-q.x0<2||q.y1-q.y0<2?null:q};
/* iki noktalı çizgi -> y = a + b·x (0-1000) */
var dogru=function(l){if(!Array.isArray(l)||l.length!==4)return null;var k=l.map(Number);if(k.some(isNaN)||Math.abs(k[3]-k[1])<8)return null;var b=(k[2]-k[0])/(k[3]-k[1]);return {x0:Math.min(k[1],k[3]),x1:Math.max(k[1],k[3]),y:function(x){return k[0]+b*(x-k[1])}}};
/* cevabı fotoğraf kaydına çevirir; ham çizgiler F.ham'da kalır */
function cevir(j,F){var W=(j.walls||[]).map(function(w,i){var t=dogru(w&&w.top),b=dogru(w&&w.bottom),x0=+w.left_x,x1=+w.right_x;if(!t||!b||!(x1-x0>8))return null;return {i:i,x0:Math.max(0,x0),x1:Math.min(1000,x1),sol:!!w.left_corner&&x0>3,sag:!!w.right_corner&&x1<997,t:t,b:b,main:!!w.main,ayni:Math.round(+w.same_as||0)}}).filter(Boolean).sort(function(a,b){return a.x0-b.x0});
  if(!W.length)return false;var m=-1;W.forEach(function(w,i){if(w.main&&m<0)m=i});if(m<0){var en=-1;W.forEach(function(w,i){var p=(w.x1-w.x0)*(w.sol&&w.sag?2:1);if(p>en){en=p;m=i}})}
  /* komşu köşe iki duvarda aynı yerdir */
  W=W.slice(Math.max(0,m-1),m+2);m=W.findIndex(function(w){return w===W[Math.min(m,1)]});F.W=W;F.m=m;var es={};W.forEach(function(w,i){es[w.i]=i});if(m>0){W[m-1].sag=true;W[m].sol=true}if(W[m+1]){W[m+1].sol=true;W[m].sag=true}
  var M=W[m],X=[M.x0,M.x1];if(m>0)X[0]=(M.x0+W[m-1].x1)/2;if(W[m+1])X[1]=(M.x1+W[m+1].x0)/2;F.P=[[X[0],M.t.y(X[0])],[X[1],M.t.y(X[1])],[X[1],M.b.y(X[1])],[X[0],M.b.y(X[0])]];
  F.tavan=+j.ceiling_cm>=200&&+j.ceiling_cm<=450?+j.ceiling_cm:null;
  var el=[],ek=function(t,w,b,d){var k=kutu(b);if(!k||!t)return;var i=es[w],c=(k.x0+k.x1)/2;if(i==null||c<W[i].x0-15||c>W[i].x1+15){i=W.findIndex(function(q){return c>=q.x0&&c<=q.x1});if(i<0)return}
      if(el.some(function(e){return e.tur===t&&Math.min(e.k.x1,k.x1)-Math.max(e.k.x0,k.x0)>.6*Math.min(e.k.x1-e.k.x0,k.x1-k.x0)&&Math.min(e.k.y1,k.y1)-Math.max(e.k.y0,k.y0)>.5*Math.min(e.k.y1-e.k.y0,k.y1-k.y0)}))return;
      el.push({tur:t,w:i,k:k,der:d})};
  (j.openings||[]).forEach(function(e){e&&ek(TUR[e.kind],e.wall,e.box)});(j.columns||[]).forEach(function(e){e&&ek('kolon',e.wall,e.box,+e.depth_cm>3&&+e.depth_cm<150?+e.depth_cm*10:null)});(j.fixtures||[]).forEach(function(e){e&&ek(TUR[e.kind],e.wall,e.box)});
  F.el=el;var bd=j.band||{};F.bant=bd.present?{a:dogru(bd.lower),u:dogru(bd.upper)}:null;if(F.bant&&!F.bant.a)F.bant=null;
  F.esya=(j.ignored||[]).slice(0,6).map(function(e){var k=e&&kutu(e.box);return k&&{ad:String(e.name||'Eşya').slice(0,18),k:k}}).filter(Boolean);return true}

/* ================= 2 · GEOMETRİ ================= */
var nk=function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]},boy=function(a){return Math.sqrt(nk(a,a))},cr=function(a,s){return [a[0]*s,a[1]*s,a[2]*s]},tp=function(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]},vk=function(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
/* ana duvar dörtgeni + odak -> kamera duruşu. Birim: tavan yüksekliği = 1 */
function durus(P,W,H,f){var q=P.map(function(p){return [p[0]/1000*W-W/2,p[1]/1000*H-H/2]}),x0=q[0][0],y0=q[0][1],x1=q[1][0],y1=q[1][1],x2=q[2][0],y2=q[2][1],x3=q[3][0],y3=q[3][1],a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,g0=y0-y1+y2-y3,z=a*e-b*d||1e-9,g=(c*e-b*g0)/z,h=(a*g0-c*d)/z;
  var m1=[(x1-x0+g*x1)/f,(y1-y0+g*y1)/f,g],m2=[(x3-x0+h*x3)/f,(y3-y0+h*y3)/f,h],m3=[x0/f,y0/f,1],l1=boy(m1),l2=boy(m2),r1=cr(m1,1/l1),r2=cr(m2,1/l2),n=vk(r1,r2);n=cr(n,1/(boy(n)||1));
  return {f:f,w:l1/l2,r1:r1,r2:r2,n:n,t:cr(m3,1/l2),dik:nk(r1,r2),W:W,H:H}}
/* oda noktası (x: ana duvar boyunca, y: tavandan aşağı, s: duvardan odaya doğru) -> 0-1000 */
function nokta(D,x,y,s){var p=tp(tp(tp(D.t,cr(D.r1,x)),cr(D.r2,y)),cr(D.n,-s));if(p[2]<.04)return null;return [(p[0]/p[2]*D.f+D.W/2)/D.W*1000,(p[1]/p[2]*D.f+D.H/2)/D.H*1000]}
/* yan duvarın fotoğrafta X hizasına kadar görünen boyu */
function gorunen(D,x,X){var q=tp(tp(D.t,cr(D.r1,x)),cr(D.r2,.5)),u=X/1000*D.W-D.W/2,b=D.f*D.n[0]-u*D.n[2],s=(D.f*q[0]-u*q[2])/(b||1e-9);return s}
function yanBoy(D,F,i){var w=F.W[i],sol=i<F.m,x=sol?0:D.w,X=sol?w.x0:w.x1,s=gorunen(D,x,X),k=0;while((!(s>0)||s>6||!nokta(D,x,.5,s))&&k++<12){X+=sol?25:-25;s=gorunen(D,x,X)}return s>.05&&s<=6&&nokta(D,x,.5,s)?s:null}
/* odağın bir fotoğrafa uygunluğu: ana duvarın dikliği, yan duvarların tavan / zemin çizgileri, yan duvardaki kapının en / boy oranı */
function uyum(F,f,f0){var D=durus(F.P,F.w,F.h,f),c=Math.pow(D.dik*9,2);
  var s0=function(x,y,X){var u=X/1000*D.W-D.W/2,q=tp(tp(D.t,cr(D.r1,x)),cr(D.r2,y));return (D.f*q[0]-u*q[2])/((D.f*D.n[0]-u*D.n[2])||1e-9)};
  F.W.forEach(function(w,k){if(k===F.m)return;var x=k<F.m?0:D.w;[[w.t,0],[w.b,1]].forEach(function(l){for(var a=.15;a<1;a+=.35){var X=l[0].x0+(l[0].x1-l[0].x0)*a,Y=l[0].y(X),s=s0(x,l[1],X),p=s>-.1&&s<8?nokta(D,x,l[1],s):null;c+=Math.min(9,p?Math.pow((p[1]-Y)/22,2):9)/2}})});
  F.el.forEach(function(e){if(e.tur!=='kapi'||e.w===F.m||e.k.x0<=4||e.k.x1>=996)return;var x=e.w<F.m?0:D.w,a=s0(x,.6,e.k.x0),b=s0(x,.6,e.k.x1),o=Math.abs(b-a)/.8;c+=a>0&&b>0&&o>.02?Math.min(40,Math.pow(Math.log(o/.44)/.18,2)):40});
  if(f0)c+=Math.pow(Math.log(f/f0)/.05,2);return c}
/* EXIF yoksa aynı telefonun bütün kareleri ortak odakla çözülür */
function odak(F){var n=Math.max(F.w,F.h),f0=F.f35?F.f35/43.27*Math.hypot(F.w,F.h):null,G=f0?[F]:[F].concat(((R&&R.F)||[]).filter(function(q){return q!==F&&q.duv&&!q.f35&&q.w===F.w&&q.h===F.h})),en=null;
  for(var i=0;i<=90;i++){var f=n*.3*Math.pow(5,i/90),c=Math.pow(Math.log(f/(n*.6))/.5,2);G.forEach(function(q){c+=uyum(q,f,f0)});if(!en||c<en.c)en={c:c,f:f}}return en.f}
function coz(F){var f=odak(F);yerlestir(F,f);if(!F.f35)((R&&R.F)||[]).forEach(function(q){if(q!==F&&q.duv&&!q.f35&&q.w===F.w&&q.h===F.h)yerlestir(q,f)});return F}
function yerlestir(F,f){var en={D:durus(F.P,F.w,F.h,f)};
  var D=F.D=en.D;F.duv=F.W.map(function(w,k){if(k===F.m)return {P:F.P.map(function(p){return p.slice()}),L:D.w,sol:w.sol,sag:w.sag};var s=yanBoy(D,F,k);if(!s)return null;var sol=k<F.m,x=sol?0:D.w,c0=nokta(D,x,0,0),c1=nokta(D,x,1,0),u0=nokta(D,x,0,s),u1=nokta(D,x,1,s);if(!u0||!u1)return null;return {P:sol?[u0,c0,c1,u1]:[c0,u0,u1,c1],L:s,sol:sol?w.sol:true,sag:sol?true:w.sag}});
  F.el.forEach(function(e){var d=F.duv[e.w];e.u=null;if(!d)return;var I=A.izd(d.P),k=e.k,q=[[k.x0,k.y0],[k.x1,k.y0],[k.x1,k.y1],[k.x0,k.y1]].map(function(p){return I.geri(p[0],p[1])}),lim=function(v){return Math.max(0,Math.min(1,v))},u0=lim((q[0][0]+q[3][0])/2),u1=lim((q[1][0]+q[2][0])/2),v0=lim((q[0][1]+q[1][1])/2),v1=lim((q[2][1]+q[3][1])/2);if(u1<u0){var t=u0;u0=u1;u1=t}
    if(e.tur==='kapi')v1=1;if(e.tur==='kolon'){v0=0;v1=1}if(!isFinite(u0+u1+v0+v1)||u1-u0<.002)return;e.u=[u0,u1];e.v=[v0,v1];e.kes=k.x0<=4||k.x1>=996;e.P=[I.ileri(u0,v0),I.ileri(u1,v0),I.ileri(u1,v1),I.ileri(u0,v1)]});
  F.el_=F.el.filter(function(e){return e.u});
  /* tavan havuzu: alın çizgisinin izdüşümünden bant genişliği ve yüksekliği */
  F.bnt=null;if(F.bant){var xo=D.w/2,Z=function(l,fn,a,b){var en_=null;for(var i=0;i<=120;i++){var v=a+(b-a)*i/120,p=fn(v);if(!p)continue;var h=Math.abs(p[1]-l.y(p[0]));if(!en_||h<en_.h)en_={h:h,v:v}}return en_},s_=Z(F.bant.a,function(s){return nokta(D,xo,0,s)},.03,.5);
    if(s_&&s_.h<8){var y_=F.bant.u&&Z(F.bant.u,function(y){return nokta(D,xo,-y,s_.v)},.01,.2);F.bnt={g:s_.v,y:y_&&y_.h<8?y_.v:null}}}
  return F}

/* ================= 3 · KENETLEME =================
   Fotoğraftaki duvarlar soldan sağa ardışıktır; yeni kare zincire tek bir kaydırma (kay) ile oturur. Kapı, pencere, klima ve kolonlar çapadır. */
function gozlem(F,g){var i=g-F.kay,d=F.duv[i];return d?{F:F,i:i,d:d,el:F.el_.filter(function(e){return e.w===i})}:null}
/* iki gözlem aynı duvar mı: ortak elemanların köşeye uzaklığı tutuyor mu */
function ortak(a,b){var L=[],kul=[];a.el.forEach(function(e){var en=null;b.el.forEach(function(q){if(q.tur!==e.tur||kul.indexOf(q)>=0)return;var y=Math.abs(e.v[0]-q.v[0])+(e.tur==='kapi'?0:Math.abs(e.v[1]-q.v[1])),x=null;
      /* kadrajda kesilen kenar kıyaslanmaz */var ks=e.k.x0<=4||q.k.x0<=4?1:e.k.x1>=996||q.k.x1>=996?0:-1,km=function(z){return ks<0?(z.u[0]+z.u[1])/2:z.u[ks]};if(a.d.sol&&b.d.sol)x=Math.abs(km(e)*a.d.L-km(q)*b.d.L);if(a.d.sag&&b.d.sag){var x2=Math.abs((1-km(e))*a.d.L-(1-km(q))*b.d.L);x=x==null?x2:Math.min(x,x2)}
      if(y>.35||(x!=null&&x>.45))return;var p=y+(x==null?.12:x);if(!en||p<en.p)en={p:p,q:q,x:x}});if(en){kul.push(en.q);L.push({e:e,q:en.q,x:en.x})}});return L}
function kenetle(F,yon){var on=R.F.filter(function(q){return q!==F&&q.kay!=null});if(!on.length){F.kay=0;F.kilit=[];return}
  var mn=1e9,mx=-1e9;on.forEach(function(q){mn=Math.min(mn,q.kay);mx=Math.max(mx,q.kay+q.duv.length-1)});var son=on[on.length-1],en=null;
  for(var k=mn-F.duv.length;k<=mx+1;k++){F.kay=k;var p=0,kl=[],uy=0;on.forEach(function(q){for(var g=k;g<k+F.duv.length;g++){var a=gozlem(F,g),b=gozlem(q,g);if(!a||!b)continue;var o=ortak(b,a);o.forEach(function(x){p+=({kapi:3,pencere:3,klima:3,kolon:1.5}[x.e.tur]||1)*(x.x==null?.8:Math.max(.2,1-x.x*2));kl.push(x)});
        /* birinde tam görünen eleman ötekinde hiç yoksa aynı duvar olamaz */
        if(a.d.sol&&a.d.sag&&b.d.sol&&b.d.sag){uy+=Math.abs(a.d.L-b.d.L)>.35*Math.max(a.d.L,b.d.L)?2.5:-.5;b.el.concat(a.el).forEach(function(e){if(/^(kapi|pencere|klima)$/.test(e.tur)&&!o.some(function(x){return x.e===e||x.q===e}))uy+=1.2})}}});
    F.W.forEach(function(w,i){if(w.ayni>0)p+=w.ayni-1+R.bas===k+i?1.6:-.4});
    var f=k+F.m-(son.kay+son.m);p-=uy;if(yon==='sag')p+=f===1?1.5:f>1||f===0?.2:-1.5;if(yon==='sol')p+=f===-1?1.5:f<-1||f===0?.2:-1.5;if(k>mx||k+F.duv.length-1<mn)p-=.6;if(Math.max(mx,k+F.duv.length-1)-Math.min(mn,k)>3)p-=6;
    if(!en||p>en.p)en={p:p,k:k,kl:kl}}
  F.kay=en.k;F.kilit=en.kl}
function kilitYenile(F){var kl=[];R.F.forEach(function(q){if(q===F||q.kay==null)return;for(var g=F.kay;g<F.kay+F.duv.length;g++){var a=gozlem(F,g),b=gozlem(q,g);if(a&&b)kl=kl.concat(ortak(b,a))}});F.kilit=kl}
/* bütün kareler -> tek zincir. Boylar tavan yüksekliğine oran. */
function birlestir(){var FF=R.F.filter(function(f){return f.duv}),mn=1e9,mx=-1e9;R.D=[];if(!FF.length)return;FF.forEach(function(f){f.duv.forEach(function(d,i){if(d){mn=Math.min(mn,f.kay+i);mx=Math.max(mx,f.kay+i)}})});R.bas=mn;if(mx-mn>3)mx=mn+3;
  for(var g=mn;g<=mx;g++){var G=FF.map(function(f){return gozlem(f,g)}).filter(Boolean),d={g:g,el:[],tam:false,L:0,G:G};
    var T=G.filter(function(o){return o.d.sol&&o.d.sag});
    if(T.length){var an=T.filter(function(o){return o.i===o.F.m});d.L=ort((an.length?an:T).map(function(o){return o.d.L}));d.tam=true}
    else{var s=G.filter(function(o){return o.d.sol})[0],r=G.filter(function(o){return o.d.sag})[0],k=s&&r&&ortak(s,r)[0];if(k){d.L=k.e.u[0]*s.d.L+(1-k.q.u[0])*r.d.L;d.tam=true}d.L=Math.max.apply(null,[d.L].concat(G.map(function(o){return o.d.L})))}
    /* elemanlar: önce karşıdan görülen ve kesilmeyen kare */
    G.slice().sort(function(a,b){return (b.i===b.F.m)-(a.i===a.F.m)}).forEach(function(o,oi,GS){var es=[];GS.slice(0,oi).forEach(function(z){ortak(z,o).forEach(function(k){if(!k.e.kes||k.q.kes)es.push(k.q)})});o.el.slice().sort(function(a,b){return !!a.kes-!!b.kes}).forEach(function(e){if(es.indexOf(e)>=0)return;var l=o.d.L,gen=(e.u[1]-e.u[0])*l,x,sg=false;if(o.d.sol&&(o.d.sag||e.u[0]<.5||!o.d.sag))x=e.u[0]*l;else if(o.d.sag){sg=true;x=(1-e.u[1])*l}else x=e.u[0]*l;
        var bas=sg?d.L-x-gen:x;if(d.el.some(function(q){if(q.tur!==e.tur)return false;var c=Math.abs(q.b+q.gen/2-bas-gen/2);return c<(NOK[e.tur]?.06:Math.max(.12,.5*Math.min(q.gen,gen)+(q.kes||e.kes?.25:0)))}))return;
        d.el.push({tur:e.tur,x:x,sg:sg&&!d.tam,b:bas,gen:gen,ust:e.v[0],alt:e.v[1],kes:e.kes,der:e.der,F:o.F,e:e})})});
    R.D.push(d)}
  var b=FF.map(function(f){return f.bnt}).filter(Boolean);R.bant=b.length?{g:ort(b.map(function(q){return q.g})),y:(function(L){return L.length?ort(L):null})(b.map(function(q){return q.y}).filter(Boolean))}:null;
  /* başlangıç ölçeği: kapı 210 cm, yoksa Gemini'nin tavan tahmini */
  if(!R.ref){var kp=[];R.D.forEach(function(d){d.el.forEach(function(e){if(e.tur==='kapi'&&!e.kes&&e.ust>.02)kp.push(2100/(e.alt-e.ust))})});var tv=FF.map(function(f){return f.tavan}).filter(Boolean),h=kp.length?ort(kp):tv.length?ort(tv)*10:2650;if(h<2200||h>3600)h=tv.length?ort(tv)*10:2650;R.H=Math.round(h/10)*10}
  else refUygula()}
/* referans: listedeki bir ölçünün oranı -> tavan yüksekliği (mm) */
function refler(){var L=[{id:'tavan',ad:'Tavan (duvar dibi)',r:1}];R.D.forEach(function(d,i){if(d.tam)L.push({id:'d'+i,ad:'Duvar '+(i+1),r:d.L});var say={};d.el.forEach(function(e){if(NOK[e.tur]||e.tur==='kolon'||e.kes)return;say[e.tur]=(say[e.tur]||0)+1;var ad='D'+(i+1)+' '+AD[e.tur]+(say[e.tur]>1?' '+say[e.tur]:'');L.push({id:'g'+i+'.'+e.tur+say[e.tur],ad:ad+' eni',r:e.gen,e:e},{id:'y'+i+'.'+e.tur+say[e.tur],ad:ad+' boyu',r:e.alt-e.ust,e:e})})});return L}
function refUygula(){var q=refler().filter(function(x){return x.id===R.ref.id})[0];if(q&&q.r>.02)R.ref.r=q.r;var h=R.ref.mm/R.ref.r;if(!(h>=1800&&h<=6000)){return false}R.H=h;return true}
function kalibre(id,mm){var q=refler().filter(function(x){return x.id===id})[0];if(!q||!(mm>50)){de('Önce ölçüyü yazın');return false}var e=R.ref,eh=R.H;R.ref={id:id,mm:mm,r:q.r,ad:q.ad};if(!refUygula()){R.ref=e;R.H=eh;de('Bu ölçü odayla uyuşmuyor, kontrol edin');return false}de(q.ad+' '+cm(mm)+' cm · bütün ölçüler buna göre ayarlandı');return true}
var MM=function(r){return Math.round(r*R.H/10)*10};
function planAd(){var n=R.D.length;return n>=4||(R.oto&&n>1)?'4 duvar':n===3?'Açık U-Plan':n===2?'Açık L-Plan':'Tek duvar'}

/* ================= 4 · ODA ================= */
/* paralel duvarlardan eksikler tamamlanır; önce tam görünen, sonra referans duvarı geçerlidir */
function boylar(){var L=R.D.map(function(d,i){return {mm:R.ref&&R.ref.id==='d'+i?R.ref.mm:MM(d.L),tam:d.tam,ref:!!(R.ref&&R.ref.id==='d'+i)}}),n=L.length,kap=n>=4||(R.oto&&n>1);if(kap){while(L.length<4)L.push({mm:0,tam:false,yok:true});[[0,2],[1,3]].forEach(function(p){var a=L[p[0]],b=L[p[1]],v=a.ref?a.mm:b.ref?b.mm:a.tam&&b.tam?Math.round((a.mm+b.mm)/20)*10:a.tam?a.mm:b.tam?b.mm:Math.max(a.mm,b.mm);a.mm=b.mm=Math.max(300,v)})}
  return {L:L,kapali:kap}}
var YN=['sag','asagi','sol','yukari'];
function odaKur(){var B=boylar(),H=Math.round(R.H/10)*10;if(R.ref&&R.ref.id==='tavan')H=R.ref.mm;var el=[],say=[];
  R.D.forEach(function(d,i){var L=B.L[i].mm;d.el.forEach(function(e){var g=Math.max(50,MM(e.gen)),x=e.sg?L-MM(e.x)-g:MM(e.b);x=Math.max(0,Math.min(L-Math.min(g,L),x));var y=MM(e.alt-e.ust),a=Math.max(0,MM(1-e.alt)),q={tur:e.tur,duvar:i+1,soldan:(NOK[e.tur]?x+g/2:x)/10,genislik:Math.min(g,L)/10,yukseklik:y/10,yerden:(NOK[e.tur]?a+y/2:a)/10};if(e.tur==='kolon')q.derinlik=(e.der||200)/10;if(e.tur==='kapi'){q.yerden=0;q.yukseklik=Math.min(y,H)/10}el.push(q);say.push(e)})});
  var o=GEM.odaYap({ad:R.ad||'',tavan:H/10,duvarlar:B.L.map(function(l,i){return {yon:YN[i],cm:l.mm/10}}),elemanlar:el});if(!o)return null;
  if(B.kapali)delete o.acik;else o.acik=true;o.tas=B.L.map(function(l,i){return l.ref?0:i+1});if(o.tas.every(function(v){return !v}))delete o.tas;
  o.items.forEach(function(it,i){it.gf=1;bosYap(it);if(R.ref&&say[i]&&R.ref.e===say[i])bosSil(it,R.ref.id[0]==='g'?'gen':'yuk')});
  if(R.bant){var s=Math.max(50,MM(R.bant.y||.06)),w=Math.max(100,MM(R.bant.g));o.items.push({t:'kademe',wall:1,off:w,sark:s,havuz:true,yuk:H+s,h0:H})} /* tavan = duvar dibindeki net kot; orta tavan havuz kadar yukarıda, dolaplar sarkıtın altına oturur */
  o.not='Fotoğraftan tarandı · '+(R.ref?R.ref.ad+' '+cm(R.ref.mm)+' cm ile kalibre edildi':'ölçek tahmini, bir ölçü girin');return o}
async function bitir(){if(R.mesgul||!R.D.length)return;if(DB.a!==R.mid){de('Müşteri değişti; önce o müşteriyi açın');return}var o=odaKur();if(!o){de('Oda kurulamadı');return}R.mesgul=1;ekran();
  try{for(var i=0;i<R.F.length;i++){var F=R.F[i];if(!F.duv)continue;var w=F.kay+F.m-R.bas+1;if(w<1||w>o.dirs.length)continue;var c=document.createElement('canvas'),s=Math.min(1,1100/F.w);c.width=Math.round(F.w*s);c.height=Math.round(F.h*s);ciz(c.getContext('2d'),F,c.width,c.height,Math.max(11,c.width/80));o.wf=o.wf||{};(o.wf[w]=o.wf[w]||[]).push({d:c.toDataURL('image/jpeg',.68),n:'Tarama '+(i+1),tid:F.id,tt:F.t})}}catch(x){}
  S.odalar.push(o);S.ri=S.odalar.length-1;S.sel=null;S.cw=1;S.gorunum='3d';S.giris=false;try{kaydet()}catch(x){}var n=o.dirs.length;R=null;kapa();render();window.scrollTo(0,0);de(n+' duvar 3B sahneye aktarıldı')}

/* ================= 5 · ÇİZİM ================= */
var RK={duvar:'34,211,238',kapi:'34,197,94',pencere:'34,197,94',kolon:'217,70,239',klima:'56,189,248',bant:'139,92,246',nok:'250,204,21'};
function ciz(c,F,W,H,fs,sec){var M=function(p){return [p[0]/1000*W,p[1]/1000*H]},cz=fs/10.5,dolu=[],Lb=[];c.clearRect(0,0,W,H);c.drawImage(F.im,0,0,W,H);c.lineJoin='round';c.lineCap='round';if(!F.duv)return;
  var yol=function(P,ac){c.beginPath();P.forEach(function(p,i){p=M(p);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});if(!ac)c.closePath()},cizgi=function(P,r,k,dolgu,ac){yol(P,ac);if(dolgu){c.fillStyle='rgba('+r+','+dolgu+')';c.fill()}c.strokeStyle='rgba('+r+',.28)';c.lineWidth=k*cz*3;c.stroke();c.strokeStyle='rgb('+r+')';c.lineWidth=k*cz;c.stroke()};
  F.esya.forEach(function(e){var k=e.k;c.setLineDash([5*cz,4*cz]);yol([[k.x0,k.y0],[k.x1,k.y0],[k.x1,k.y1],[k.x0,k.y1]]);c.fillStyle='rgba(15,23,42,.16)';c.fill();c.strokeStyle='rgba(226,232,240,.8)';c.lineWidth=cz;c.stroke();c.setLineDash([])});
  F.duv.forEach(function(d,i){if(d)cizgi(d.P,RK.duvar,1.7,i===F.m?.05:.09)});
  if(F.bnt){var D=F.D,b=F.bnt,al=[],us=[],kn=function(x,s){[[al,0],[us,-(b.y||.05)]].forEach(function(q){var p=nokta(D,x,q[1],s);if(p)q[0].push(p)})},L0=F.duv[F.m-1],R0=F.duv[F.m+1];if(L0)kn(b.g,Math.max(b.g,L0.L*.9));kn(L0||F.W[F.m].sol?b.g:0,b.g);kn(R0||F.W[F.m].sag?D.w-b.g:D.w,b.g);if(R0)kn(D.w-b.g,Math.max(b.g,R0.L*.9));if(al.length===us.length&&al.length>1)cizgi(al.concat(us.slice().reverse()),RK.bant,1.4,.3)}
  F.el_.forEach(function(e){cizgi(e.P,RK[e.tur]||RK.nok,sec&&sec===e?3:1.6,.14)});
  F.duv.forEach(function(d,i){if(!d)return;d.P.forEach(function(p,k){if((k===0||k===3)?!d.sol:!d.sag)return;p=M(p);c.beginPath();c.arc(p[0],p[1],3.2*cz,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='rgb('+RK.duvar+')';c.lineWidth=1.6*cz;c.stroke()});
    var g=F.kay+i-R.bas,q=R.D[g];if(q){var P=d.P,x=(Math.max(0,P[3][0])+Math.min(1000,P[2][0]))/2;Lb.push({p:[x,Math.min(985,A.izd(P).ileri(.5,.86)[1])],t:'Duvar '+(g+1)+'  '+(q.tam?'':'≥ ')+cm(MM(q.L)),r:RK.duvar,id:'d'+g})}});
  F.el_.forEach(function(e){var g=F.kay+e.w-R.bas,q=R.D[g],f=q&&q.el.filter(function(z){return z.e===e||(z.tur===e.tur&&Math.abs(z.b+z.gen/2-((F.duv[e.w].sol?e.u[0]*F.duv[e.w].L:q.L-(1-e.u[0])*F.duv[e.w].L)+(e.u[1]-e.u[0])*F.duv[e.w].L/2))<.25)})[0],x=ort(e.P.map(function(p){return p[0]})),y=ort(e.P.map(function(p){return p[1]}));if(NOK[e.tur])return;Lb.push({p:[x,y],t:AD[e.tur]+'  '+cm(MM(f?f.gen:(e.u[1]-e.u[0])*F.duv[e.w].L))+(e.tur==='kolon'?'':'×'+cm(MM(e.v[1]-e.v[0]))),r:RK[e.tur]||RK.nok,e:e,kl:F.kilit&&F.kilit.some(function(k){return k.e===e||k.q===e})||R.F.some(function(z){return z!==F&&z.kilit&&z.kilit.some(function(k){return k.e===e||k.q===e})})})});
  if(F.bnt){var p0=nokta(F.D,F.D.w/2,0,F.bnt.g);if(p0)Lb.push({p:[p0[0],p0[1]-60],t:'Tavan havuzu  duvar dibi '+cm(MM(1))+(F.bnt.y?' · orta '+cm(MM(1+F.bnt.y)):''),r:RK.bant})}
  F.esya.forEach(function(e){Lb.push({p:[(e.k.x0+e.k.x1)/2,(e.k.y0+e.k.y1)/2],t:e.ad+' yoksayıldı',r:'203,213,225',s:1})});
  c.textBaseline='middle';c.textAlign='left';F.vur=[];
  Lb.forEach(function(l){var f=l.s?fs*.86:fs;c.font=(l.s?500:600)+' '+f+'px "Barlow Semi Condensed",sans-serif';var w=c.measureText(l.t).width+f*1.1+(l.kl?f*1.1:0),h=f*1.65,p=M(l.p),x=Math.max(2,Math.min(W-w-2,p[0]-w/2)),y=Math.max(2,Math.min(H-h-2,p[1]-h/2)),y0=y,n=0,ca=function(){return dolu.some(function(q){return x<q[2]&&x+w>q[0]&&y<q[3]&&y+h>q[1]})};
    while(ca()&&n<16){n++;y=Math.max(2,Math.min(H-h-2,y0+(n%2?1:-1)*Math.ceil(n/2)*h*.6))}if(ca()&&l.s)return;dolu.push([x-1,y-1,x+w+1,y+h+1]);c.beginPath();c.roundRect?c.roundRect(x,y,w,h,f*.35):c.rect(x,y,w,h);c.fillStyle='rgba(15,23,42,'+(l.s?.55:.82)+')';c.fill();if(!l.s){c.strokeStyle='rgb('+l.r+')';c.lineWidth=(sec&&l.e===sec?2.2:1)*cz;c.stroke()}
    var tx=x+f*.55;if(l.kl){var kx=tx+f*.3,ky=y+h/2;c.strokeStyle='#4ade80';c.lineWidth=1.3*cz;c.strokeRect(kx-f*.3,ky-f*.05,f*.6,f*.45);c.beginPath();c.arc(kx,ky-f*.05,f*.2,Math.PI,0);c.stroke();tx+=f*1.1}c.fillStyle='#fff';c.fillText(l.t,tx,y+h/2+f*.05);F.vur.push({x0:x-5,y0:y-7,x1:x+w+5,y1:y+h+7,l:l})})}
/* tel kafes: P plan noktaları (mm, y aşağı), saat yönünde; op: {d,x,g,a,u} açıklıklar */
function kafes(P,kapali,H,op,o){o=o||{};var n=P.length,cx=ort(P.map(function(p){return p.x})),cy=ort(P.map(function(p){return p.y})),iso=function(x,y,z){x-=cx;y-=cy;return [(x-y)*.82,(x+y)*.42-z*.86]},N=kapali?n:n-1,Q=[],g='',all=[];
  P.forEach(function(p){all.push(iso(p.x,p.y,0),iso(p.x,p.y,H))});var x0=Math.min.apply(0,all.map(function(p){return p[0]})),x1=Math.max.apply(0,all.map(function(p){return p[0]})),y0=Math.min.apply(0,all.map(function(p){return p[1]})),y1=Math.max.apply(0,all.map(function(p){return p[1]})),W=o.w||260,V=o.h||150,pay=o.pay==null?14:o.pay,s=Math.min((W-pay*2)/(x1-x0||1),(V-pay*2)/(y1-y0||1)),T=function(x,y,z){var p=iso(x,y,z);return [((p[0]-(x0+x1)/2)*s+W/2).toFixed(1),((p[1]-(y0+y1)/2)*s+V/2).toFixed(1)]},id='kf'+Math.random().toString(36).slice(2,7);
  for(var i=0;i<N;i++){var a=P[i],b=P[(i+1)%n];Q.push({i:i,a:a,b:b,z:(a.x+b.x+a.y+b.y)/2})}Q.sort(function(a,b){return a.z-b.z});
  Q.forEach(function(q){var a=q.a,b=q.b,L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,yz=function(u0,u1,z0,z1){return [T(a.x+ux*u0,a.y+uy*u0,z0),T(a.x+ux*u1,a.y+uy*u1,z0),T(a.x+ux*u1,a.y+uy*u1,z1),T(a.x+ux*u0,a.y+uy*u0,z1)].join(' ')},k=o.kesik&&o.kesik[q.i];
    g+='<polygon points="'+yz(0,L,0,H)+'" fill="url(#'+id+')" fill-opacity="'+(o.dolgu==null?.1:o.dolgu)+'" stroke="url(#'+id+')" stroke-width="'+(o.kal||1.8)+'" stroke-linejoin="round"'+(k?' stroke-dasharray="4 3"':'')+'/>';
    op.forEach(function(e){if(e.d!==q.i)return;var u0=Math.max(0,Math.min(L,e.x)),u1=Math.max(0,Math.min(L,e.x+e.g));if(u1-u0>20)g+='<polygon points="'+yz(u0,u1,e.a,Math.min(H,e.u))+'" fill="url(#'+id+')" fill-opacity=".22" stroke="url(#'+id+')" stroke-width="'+(o.kal||1.8)*.65+'"/>'});
    if(o.ad){var m=T((a.x+b.x)/2,(a.y+b.y)/2,0),c0=iso(cx,cy,0),dy=(a.x+b.x+a.y+b.y)/2>cx+cy?11:-3;g+='<text x="'+m[0]+'" y="'+(+m[1]+dy)+'" text-anchor="middle" style="font:600 10.5px var(--font-sayi,monospace);fill:var(--yazi);paint-order:stroke;stroke:var(--kart);stroke-width:3px">'+o.ad[q.i]+'</text>'}});
  return '<svg viewBox="0 0 '+W+' '+V+'" role="img" aria-label="3B tel kafes önizleme"><defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="'+W+'" y2="'+V+'"><stop offset="0" stop-color="var(--grad-a,#22d3ee)"/><stop offset="1" stop-color="var(--lazer)"/></linearGradient></defs>'+g+'</svg>'}
/* kayıtlı odanın mini tel kafesi (ana sayfa kartı) */
function tel(o,op){try{if(!o)return '';var P=poly(o);if(!P||P.length<2)return '';var n=nWall(o),ters=yonSg(P,!!o.acik)<0,L=(o.items||[]).filter(function(i){return (i.t==='kapi'||i.t==='pencere')&&i.gen>0&&i.wall>=1&&i.wall<=n}).map(function(i){var l=edgeLen(o,i.wall),x=i.off||0;return {d:i.wall-1,x:ters?l-x-i.gen:x,g:i.gen,a:i.t==='kapi'?0:i.alt||900,u:(i.t==='kapi'?0:i.alt||900)+(i.yuk||(i.t==='kapi'?2100:1200))}});return kafes(P.map(function(p){return {x:p.x,y:p.y}}),!o.acik,o.h||2600,L,Object.assign({w:120,h:100,pay:8,kal:2},op||{}))}catch(x){return ''}}
function onizle(){var B=boylar(),P=[{x:0,y:0}],V=[[1,0],[0,1],[-1,0],[0,-1]],op=[];B.L.forEach(function(l,i){var p=P[P.length-1];P.push({x:p.x+V[i][0]*l.mm,y:p.y+V[i][1]*l.mm})});if(B.kapali)P.pop();
  R.D.forEach(function(d,i){d.el.forEach(function(e){if(NOK[e.tur]||e.tur==='kolon')return;var g=MM(e.gen);op.push({d:i,x:e.sg?B.L[i].mm-MM(e.x)-g:MM(e.b),g:g,a:MM(1-e.alt),u:MM(1-e.ust)})})});
  return kafes(P,B.kapali,R.H,op,{w:330,h:190,pay:20,ad:B.L.map(function(l,i){return (l.yok||l.tam||B.kapali?'':'≥')+cm(l.mm)}),kesik:B.L.map(function(l){return l.yok||(!l.tam&&!B.kapali)})})}

/* ================= 6 · EKRAN ================= */
var ik=function(p,b){return '<svg viewBox="0 0 24 24" width="'+(b||20)+'" height="'+(b||20)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var IK={cek:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>',gal:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/>',sag:'<path d="M5 12h14M13 6l6 6-6 6"/>',sol:'<path d="M19 12H5M11 6l-6 6 6 6"/>',mik:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',sil:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',tek:'<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',kilit:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',kup:'<path d="M12 3 4 7.500v9L12 21l8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>',ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',kal:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',ars:'<path d="M3 7h18v13H3zM3 7l2-3h14l2 3M9 12h6"/>'};
function stil(){if($('odStil'))return;var s=document.createElement('style');s.id='odStil';s.textContent='#odaOv{position:fixed;inset:0;z-index:8980;background:var(--bg);color:var(--yazi);display:none;flex-direction:column;padding-top:env(safe-area-inset-top);user-select:none;-webkit-user-select:none}#odaOv.ac{display:flex}'
  +'#odaOv .btn{min-width:0}#odaOv .oU{display:flex;align-items:center;gap:6px;padding:6px 10px}#odaOv .oU b{flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#odaOv .oU .btn{height:38px;padding:0 10px;display:inline-flex;align-items:center}'
  +'#odaOv .oF{position:relative;flex:none;background:#0f172a;touch-action:none;overflow:hidden}#odaOv .oF canvas{display:block;width:100%;height:100%;touch-action:none}#odaOv .oT{position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,#22d3ee,transparent);box-shadow:0 0 16px 4px rgba(34,211,238,.6);animation:oTar 1.8s ease-in-out infinite alternate}@keyframes oTar{to{transform:translateY(var(--oY,220px))}}'
  +'#odaOv .oA{flex:1;min-height:0;display:flex;flex-direction:column;gap:7px;padding:8px 10px;overflow-y:auto;overflow-x:hidden}#odaOv .oD{font-size:13px;line-height:1.35;color:var(--soluk)}#odaOv .oR{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#odaOv .oR>.btn{flex:1;min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 8px;text-align:center}'
  +'#odaOv .oK{position:relative;flex:1 1 170px;min-height:150px;border:1px solid var(--cizgi);border-radius:14px;background:var(--kart)}#odaOv .oK svg{position:absolute;inset:0;width:100%;height:100%}#odaOv .oK em{position:absolute;left:10px;top:8px;font:600 13px var(--font-baslik);font-style:normal}'
  +'#odaOv .oC{display:flex;flex-wrap:wrap;gap:5px}#odaOv .oC span{display:inline-flex;align-items:center;gap:3px;font-size:12px;padding:3px 8px;border:1px solid var(--cizgi);border-radius:9px;background:var(--kart)}#odaOv .oC svg{color:#16a34a}'
  +'#odaOv .oM{display:flex;gap:6px}#odaOv .oM button{position:relative;width:58px;height:40px;padding:0;border:1px solid var(--cizgi);border-radius:9px;overflow:hidden;background:#0f172a}#odaOv .oM button.on{border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)}#odaOv .oM img{width:100%;height:100%;object-fit:cover;display:block}'
  +'#odaOv .oI{display:flex;gap:6px;align-items:stretch}#odaOv .oI .btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:4px 10px}#odaOv .oI input{width:84px;flex:none;box-sizing:border-box;font:600 18px var(--font-sayi,monospace);text-align:center;border:1px solid var(--cizgi);border-radius:12px;background:var(--kart);color:var(--yazi);user-select:text;-webkit-user-select:text}'
  +'#odaOv .oB{padding:8px 10px calc(8px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:7px}#odaOv .oB .ana{min-height:50px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px}#odaOv .oS{display:flex;flex-direction:column;gap:10px;justify-content:center;flex:1;padding:16px}#odaOv .oS .btn{min-height:52px;display:flex;align-items:center;justify-content:center;gap:8px}';document.head.appendChild(s)}
var SAYFA='',LST=false,EKLE=null,REFS=null;
function dosya(ad,kam,ana){return '<label class="btn'+(ana?' ana':'')+'" style="cursor:pointer">'+ik(kam?IK.cek:IK.gal)+ad+'<input type="file" accept="image/*"'+(kam?' capture="environment"':'')+' style="display:none"></label>'}
function ust(b){return '<div class="oU"><b>'+b+'</b><button class="btn" data-o="mik" aria-label="Mikrofon">'+ik(IK.mik)+'</button><button class="btn" data-o="kapat">Kapat</button></div>'}
function acik(){return !!ov&&ov.classList.contains('ac')}
function ac(){stil();if(!ov){ov=document.createElement('div');ov.id='odaOv';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Odayı tara');document.body.appendChild(ov);ov.addEventListener('click',tik);
    ov.addEventListener('change',function(e){if(e.target.type==='file'&&e.target.files[0]){var f=e.target.files[0];e.target.value='';foto(f,EKLE)}});ov.addEventListener('keydown',function(e){if(e.target.id==='odR'&&e.key==='Enter')kilitle()});window.addEventListener('resize',function(){if(acik()&&SAYFA==='tar')tuval()})}
  try{$('perde').classList.remove('ac')}catch(x){}ov.classList.add('ac');if(R&&R.mid===DB.a&&R.F.length)ekran();else{R=null;bas()}}
function kapa(){if(ov){ov.classList.remove('ac');ov.innerHTML=''}SAYFA='';LST=false;EKLE=null}
function geri(){if(LST){LST=false;ekran();return}if(EKLE){EKLE=null;ekran();return}if(R&&R.F.length)de('Tarama duruyor, sonra devam edebilirsiniz');kapa()}
function bas(){SAYFA='bas';ov.innerHTML=ust('Fotoğraftan oda')+'<div class="oS"><div style="height:150px">'+kafes([{x:0,y:3000},{x:0,y:0},{x:4200,y:0},{x:4200,y:3000}],false,2600,[{d:1,x:1300,g:1500,a:900,u:2100},{d:2,x:900,g:900,a:0,u:2100}],{w:330,h:150,pay:10}).replace('<svg','<svg style="width:100%;height:100%"')+'</div><div class="oD" style="text-align:center">Odanın bir köşesinden, iki ya da üç duvar, zemin ve tavan görünecek şekilde çekin. Sonra dönüp diğer duvarları ekleyin; önceki karedeki bir kapı ya da pencere yeni karede de görünsün.</div>'
  +(GEM.hazir()?dosya('Duvarları çek',1,1)+dosya('Galeriden seç'):'<div class="oD" style="text-align:center"><b>Önce Ayarlar’dan Gemini’yi açın.</b></div>')+'<div class="oR"><button class="btn" data-tara="yeni">Tek duvar tara</button><button class="btn" data-o="defter">Defter çizimi</button></div></div>'}
/* EXIF: telefonun 35 mm eşdeğer odağı (0xA405) – varsa kamera açısı tahmin edilmez */
async function exif(f){try{var b=new DataView(await f.slice(0,131072).arrayBuffer()),p=2;if(b.getUint16(0)!==0xFFD8)return null;while(p<b.byteLength-4){var m=b.getUint16(p),l=b.getUint16(p+2);if(m===0xFFE1&&b.getUint32(p+4)===0x45786966){var t=p+10,le=b.getUint16(t)===0x4949,u2=function(o){return b.getUint16(t+o,le)},u4=function(o){return b.getUint32(t+o,le)},bul=function(ifd,tag){var n=u2(ifd);for(var i=0;i<n;i++){var e=ifd+2+i*12;if(u2(e)===tag)return u2(e+2)===3?u2(e+8):u4(e+8)}return null},ex=bul(u4(4),0x8769),v=ex&&bul(ex,0xA405);return v>=8&&v<=200?v:null}if((m&0xFF00)!==0xFF00||m===0xFFDA)return null;p+=2+l}}catch(x){}return null}
async function foto(f,yon){if(R&&R.F.some(function(q){return q.tar})){de('Önceki fotoğraf bitsin');return}if(!R)R={mid:DB.a,F:[],D:[],H:2650,oto:false,bas:0,ref:null};EKLE=null;var r=R,F={id:'o'+Date.now().toString(36),t:Date.now(),yon:yon,tar:1,el:[],el_:[],esya:[],W:[],duv:null,kay:null};
  try{var h=await A.hazirla(f);F.im=h.im;F.w=h.w;F.h=h.h;F.api=h.api;F.f35=await exif(f);var c=document.createElement('canvas');c.width=116;c.height=80;var s=Math.max(116/F.w,80/F.h);c.getContext('2d').drawImage(F.im,(116-F.w*s)/2,(80-F.h*s)/2,F.w*s,F.h*s);F.mini=c.toDataURL('image/jpeg',.6)}catch(x){de('Fotoğraf açılamadı');return}
  if(R!==r)return;r.F.push(F);r.sec=r.F.length-1;await analiz(F)}
async function analiz(F){var r=R;F.tar=1;F.hata=null;ekran();
  try{var on=r.F.filter(function(q){return q!==F&&q.duv}),ek=[],s=on[on.length-1];if(s)ek=[{text:'ÖNCEKİ fotoğraf (aynı oda):'},{inlineData:{mimeType:'image/jpeg',data:s.api}},{text:'Bulunan duvarlar, içeriden soldan sağa: '+r.D.map(function(d,i){return (i+1)+' ('+(d.el.map(function(e){return AD[e.tur]}).join(', ')||'boş')+')'+(d.g===s.kay+s.m?' [önceki fotoğrafın ana duvarı]':'')}).join('; ')+'. '+(F.yon==='sag'?'Kamera sonra SAĞA döndü.':F.yon==='sol'?'Kamera sonra SOLA döndü.':'')+' Aşağıdaki YENİ fotoğrafı analiz et; bir duvar yukarıdakilerden biriyse (aynı kapı, pencere, klima görünüyorsa) same_as alanına numarasını yaz, yeni duvarsa 0.'}];else ek=[{text:'same_as her duvarda 0.'}];
    var c=await A.sor(F.api,{sis:SIS,sema:SEMA,ek:ek,gecerli:function(j){return Array.isArray(j.walls)&&j.walls.length},tok:8192});if(R!==r)return;if(!cevir(c.j,F))throw new Error('duvar bulunamadı');coz(F);kenetle(F,F.yon);birlestir();if(!R.ref)R.rs=null}
  catch(x){if(R!==r)return;F.duv=null;F.kay=null;F.hata=String(x&&x.message||x);if(window.console)console.warn(x)}
  F.tar=0;ekran()}
function sil(i){R.F.splice(i,1);if(!R.F.length){R=null;bas();return}R.sec=Math.min(R.sec,R.F.length-1);if(!R.F.some(function(q){return q.duv&&q.kay===0}))R.F.forEach(function(q){if(q.duv)kilitYenile(q)});birlestir();if(R.ref&&!refler().some(function(q){return q.id===R.ref.id}))R.ref=null,birlestir();ekran()}
function kaydir(n){var F=R.F[R.sec];if(!F||!F.duv||R.F.length<2)return;F.kay+=n;kilitYenile(F);R.ref=null;birlestir();ekran()}
function ekran(){if(!acik()||!R)return;SAYFA='tar';var F=R.F[R.sec]||R.F[0],tar=F.tar,cok=R.F.length>1,h=ust('Odayı tara'+(R.D.length?' · '+planAd():''));
  h+='<div class="oF"><canvas id="odCv"></canvas>'+(tar?'<div class="oT"></div>':'')+'</div><div class="oA">';
  if(LST){h+='<div class="oD">Hangi ölçüyü gerçek olarak gireceksiniz?</div><div class="oR">'+refler().map(function(q){return '<button class="btn'+(R.rs===q.id?' ana':'')+'" data-o="rs" data-id="'+q.id+'" style="flex:1 1 45%">'+kac(q.ad)+'<small style="opacity:.75">'+cm(MM(q.r))+'</small></button>'}).join('')+'</div></div>';ov.innerHTML=h;tuval();return}
  if(cok)h+='<div class="oM">'+R.F.map(function(q,i){return '<button data-o="sec" data-i="'+i+'" class="'+(i===R.sec?'on':'')+'" aria-label="Fotoğraf '+(i+1)+'"><img alt="" src="'+q.mini+'"></button>'}).join('')+'</div>';
  if(tar)h+='<div class="oD">Duvarlar, kapılar ve tavan aranıyor…</div>';
  else if(F.hata)h+='<div class="oD"><b>Okunamadı:</b> '+kac(F.hata)+'</div><div class="oR"><button class="btn" data-o="tek">'+ik(IK.tek)+'Tekrar dene</button><button class="btn" data-o="sil">'+ik(IK.sil)+'Fotoğrafı sil</button></div>';
  if(R.D.length){
    if(cok&&!tar&&F.duv){var ad=[],fr=[];(F.kilit||[]).forEach(function(k){var a=AD[k.e.tur];if(ad.indexOf(a)<0)ad.push(a);if(k.x!=null)fr.push(k.x)});if(!R.F.some(function(q){return q.kilit&&q.kilit.length})||R.sec>0)h+='<div class="oR" style="flex-wrap:nowrap"><div class="oD" style="flex:1">'+(ad.length?'<b>Ortak kilit: '+ad.join(', ')+'</b>'+(fr.length?' · iki kare arası fark '+cm(MM(ort(fr)))+' cm':''):'<b>Ortak eleman bulunamadı.</b> Yön düğmesine göre bağlandı; yanlışsa kaydırın.')+'</div><button class="btn" data-o="kay" data-n="-1" aria-label="Bir duvar sola kaydır" style="flex:none;width:42px">'+ik(IK.sol)+'</button><button class="btn" data-o="kay" data-n="1" aria-label="Bir duvar sağa kaydır" style="flex:none;width:42px">'+ik(IK.sag)+'</button></div>'}
    h+='<div class="oK"><em>'+planAd()+'</em>'+onizle()+'</div>';
    var es=R.F.reduce(function(t,q){return t+q.esya.length},0),ek=0;R.D.forEach(function(d){ek+=d.el.length});
    h+='<div class="oC">'+['Tavan '+cm(MM(1))+(R.bant&&R.bant.y?' · orta '+cm(MM(1+R.bant.y)):''),ek+' eleman'].concat(R.bant?['Tavan havuzu']:[],es?[es+' eşya yoksayıldı']:[]).map(function(t){return '<span>'+ik(IK.ok,14)+t+'</span>'}).join('')+'</div>';
    var L=refler();if(!R.rs||!L.some(function(q){return q.id===R.rs}))R.rs=(L.filter(function(q){return /^g.*kapi/.test(q.id)&&R.D[+q.id.slice(1).split('.')[0]].tam})[0]||L.filter(function(q){return /^g.*kapi/.test(q.id)})[0]||L.filter(function(q){return q.id[0]==='d'})[0]||L[0]).id;var q=L.filter(function(x){return x.id===R.rs})[0];
    h+='<div class="oD">'+(R.ref?'<b>Ölçek kilitli:</b> '+kac(R.ref.ad)+' '+cm(R.ref.mm)+' cm':'<b>Ölçüler tahmini.</b> Tek gerçek ölçü girin ya da lazerle gönderin; hepsi ona göre ayarlanır.')+'</div><div class="oI"><button class="btn" data-o="list" style="flex:1">'+kac(q.ad)+'</button><input id="odR" inputmode="decimal" autocomplete="off" aria-label="Gerçek ölçü, cm" placeholder="'+cm(MM(q.r))+'"><button class="btn'+(R.ref?'':' ana')+'" data-o="kilit">'+ik(IK.kilit,18)+'Kilitle</button></div>';
    if(R.D.length>1&&R.D.length<4)h+='<button class="btn" data-o="oto" aria-pressed="'+R.oto+'" style="min-height:42px;display:flex;align-items:center;justify-content:center;gap:8px'+(R.oto?';border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)':'')+'">'+(R.oto?ik(IK.ok,18):'')+'Odayı otomatik kapat</button>'}
  h+='</div><div class="oB">';
  if(EKLE)h+='<div class="oD">'+(EKLE==='sag'?'Sağa':'Sola')+' dönün; önceki karedeki bir kapı, pencere ya da klima yine görünsün.</div><div class="oR">'+dosya('Çek',1,1)+dosya('Galeriden')+'<button class="btn" data-o="vaz">Vazgeç</button></div>';
  else if(!tar)h+=(R.D.length&&R.D.length<4?'<div class="oR"><button class="btn" data-o="ekle" data-y="sol">'+ik(IK.sol)+'Sola dön, ekle</button><button class="btn" data-o="ekle" data-y="sag">Sağa dön, ekle'+ik(IK.sag)+'</button></div>':'')+'<div class="oR" style="flex-wrap:nowrap"><button class="btn" data-o="sil" aria-label="Bu fotoğrafı sil" style="flex:none;width:50px;min-height:50px">'+ik(IK.sil)+'</button>'+(R.D.length?'<button class="btn ana" data-o="bit" style="flex:1">'+ik(IK.kup,22)+(R.mesgul?'Oluşturuluyor…':'Tam Odayı 3B Oluştur')+'</button>':'')+'</div>';
  ov.innerHTML=h+'</div>';tuval()}
var SECE=null,RAF=0;
function tuval(){var c=$('odCv');if(!c||!R)return;var F=R.F[R.sec]||R.F[0],k=c.parentNode,W=k.clientWidth||ov.clientWidth,h=Math.round(Math.min(W*F.h/F.w,innerHeight*(F.h>F.w?.46:.4))),w=Math.min(W,h*F.w/F.h),d=Math.min(3,window.devicePixelRatio||1);k.style.height=h+'px';k.style.setProperty('--oY',h+'px');c.style.width=w+'px';c.style.margin='0 auto';c.width=Math.round(w*d);c.height=Math.round(h*d);
  var g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);var yap=function(){g.setTransform(d,0,0,d,0,0);ciz(g,F,w,h,w<500?10:13,SECE);if(F.duv&&!F.tar)F.P.forEach(function(p){g.beginPath();g.arc(p[0]/1000*w,p[1]/1000*h,8,0,7);g.fillStyle='rgba(255,255,255,.3)';g.fill();g.strokeStyle='#fff';g.lineWidth=1.8;g.stroke()})};yap();
  /* köşe tutamağı: sürükleyince bütün oda yeniden hesaplanır */
  var tut=-1,oy=0,p0=null,yer=function(e){var r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  c.onpointerdown=function(e){if(F.tar||!F.duv)return;e.preventDefault();p0=yer(e);oy=0;tut=-1;var en=26;F.P.forEach(function(p,i){var q=Math.hypot(p[0]/1000*w-p0[0],p[1]/1000*h-p0[1]);if(q<en){en=q;tut=i}});try{c.setPointerCapture(e.pointerId)}catch(x){}};
  c.onpointermove=function(e){if(!p0)return;var p=yer(e);if(!oy&&Math.hypot(p[0]-p0[0],p[1]-p0[1])<6)return;oy=1;if(tut<0)return;F.P[tut]=[Math.max(-300,Math.min(1300,p[0]/w*1000)),Math.max(-300,Math.min(1300,p[1]/h*1000))];if(!RAF)RAF=requestAnimationFrame(function(){RAF=0;try{coz(F);birlestir();yap()}catch(x){}})};
  c.onpointerup=c.onpointercancel=function(e){var p=p0;p0=null;if(!p)return;if(oy&&tut>=0){R.F.forEach(function(q){if(q!==R.F[0]&&q.duv)kilitYenile(q)});ekran();return}if(oy)return;var v=(F.vur||[]).filter(function(q){return p[0]>=q.x0&&p[0]<=q.x1&&p[1]>=q.y0&&p[1]<=q.y1}).pop();if(!v)return;var L=refler(),q=null;if(v.l.id)q=L.filter(function(x){return x.id===v.l.id})[0];else if(v.l.e){var g=F.kay+v.l.e.w-R.bas,d=F.duv[v.l.e.w],b=d.sol?v.l.e.u[0]*d.L:R.D[g]?R.D[g].L-(1-v.l.e.u[0])*d.L:0;q=L.filter(function(x){return x.id[0]==='g'&&x.e&&x.e.tur===v.l.e.tur&&x.id.indexOf('g'+g+'.')===0&&Math.abs(x.e.b-b)<.3})[0]}
    if(q){R.rs=q.id;SECE=v.l.e||null;ekran();var i=$('odR');if(i)i.focus()}else de('Bu parça tam görünmüyor, başka bir ölçü seçin')}}
function kilitle(){var i=$('odR'),v=i&&parseFloat(String(i.value).replace(',','.'));if(!(v>0)){de('Ölçüyü cm olarak yazın');if(i)i.focus();return}var q=refler().filter(function(x){return x.id===R.rs})[0];if(kalibre(R.rs,Math.round(v*10))){R.ref.e=q.e;ekran()}}
/* lazerden gelen ilk ölçü seçili parçanın gerçek ölçüsüdür */
function lazer(mm){if(!acik())return false;if(SAYFA!=='tar'||!R||!R.D.length){de('Önce fotoğraf ekleyin');return true}var q=refler().filter(function(x){return x.id===R.rs})[0];if(kalibre(R.rs,Math.round(mm))){R.ref.e=q.e;ekran()}return true}
function tik(e){var b=e.target.closest('[data-o]');if(!b)return;var o=b.dataset.o,d=b.dataset;
  if(o==='kapat'){if(R&&R.F.length)de('Tarama duruyor, sonra devam edebilirsiniz');kapa()}else if(o==='mik'){var m=$('bMik')||$('yuMk');if(m)m.click();else de('Mikrofon bu ekranda yok')}else if(o==='defter'){kapa();GEM.fotoSayfa()}
  else if(!R)return;else if(o==='sec'){R.sec=+d.i;SECE=null;ekran()}else if(o==='tek')analiz(R.F[R.sec]);else if(o==='sil'){if(d.on!=='1'&&!R.F[R.sec].hata){d.on='1';b.style.color='#dc2626';de('Fotoğrafı silmek için bir daha dokunun');setTimeout(function(){if(b.isConnected){d.on='';b.style.color=''}},3000);return}sil(R.sec)}
  else if(o==='kay')kaydir(+d.n);else if(o==='list'){LST=true;ekran()}else if(o==='rs'){R.rs=d.id;LST=false;ekran();var i=$('odR');if(i)i.focus()}else if(o==='kilit')kilitle();else if(o==='oto'){R.oto=!R.oto;ekran()}else if(o==='ekle'){EKLE=d.y;ekran()}else if(o==='vaz'){EKLE=null;ekran()}else if(o==='bit')bitir()}
document.addEventListener('click',function(e){if(acik()&&e.target.closest&&e.target.closest('#odaOv [data-tara]'))kapa()},true);

/* ================= 7 · SES ================= */
function ses(s){var m,B=function(q){var b=ov.querySelector(q);if(!b)return false;b.click();return true};if(/^(kapat|taramayı kapat)$/.test(s)){B('[data-o="kapat"]');return true}if(/^(geri|vazgeç)$/.test(s)){geri();return true}
  if(/^(duvarları çek|duvarı çek|fotoğraf çek|çek)$/.test(s)){var i=ov.querySelector('input[type=file][capture]');if(i)i.click();return !!i}if(/^galeri(den seç|den)?$/.test(s)){i=ov.querySelector('input[type=file]:not([capture])');if(i)i.click();return !!i}
  if(/^tek duvar( tara)?$/.test(s))return B('[data-tara="yeni"]');if(/^defter( çizimi)?$/.test(s))return B('[data-o="defter"]');if(!R)return false;
  if(m=/^(sağa|sola) dön( ekle)?$|^(sağ|sol) duvarı? ekle$/.exec(s))return B('[data-o="ekle"][data-y="'+(/^sağ/.test(s)?'sag':'sol')+'"]');if(/^(odayı )?otomatik kapat$|^odayı kapat$|^odayı aç(ık bırak)?$/.test(s))return B('[data-o="oto"]');if(/^(tam )?odayı (3b |üç boyutlu )?oluştur$|^oluştur$/.test(s))return B('[data-o="bit"]');
  if(/^tekrar dene$/.test(s))return B('[data-o="tek"]');if(/^fotoğrafı sil$/.test(s)){sil(R.sec);return true}if(m=/^fotoğraf (\S+)$/.exec(s)){var n=sesNo(m[1]);return !!n&&B('[data-o="sec"][data-i="'+(n-1)+'"]')}if(m=/^(sola|sağa) kaydır$/.exec(s))return B('[data-o="kay"][data-n="'+(m[1]==='sağa'?1:-1)+'"]');
  /* “kapı 90”, “duvar 2 585”, “tavan 265”, “pencere yükseklik 110” */
  if(m=/^(?:referans )?(?:duvar (\S+) )?(kapı|pencere|klima|tavan|duvar)? ?(en|eni|genişlik|genişliği|boy|boyu|yükseklik|yüksekliği)? ?(\d+(?:[.,]\d+)?)(?: (?:cm|santim|santimetre))?$/.exec(s)){if(!R.D.length)return false;var L=refler(),nn=m[1]?sesNo(m[1]):0,t={'kapı':'kapi',pencere:'pencere',klima:'klima'}[m[2]],yk=/^(boy|yük)/.test(m[3]||''),q;
    if(t)q=L.filter(function(x){return x.id[0]===(yk?'y':'g')&&x.id.indexOf('.'+t)>0&&(!nn||x.id.slice(1).indexOf(nn-1+'.')===0)})[0];else if(m[2]==='tavan')q=L[0];else if(nn)q=L.filter(function(x){return x.id==='d'+(nn-1)})[0];else q=L.filter(function(x){return x.id===R.rs})[0];
    if(!q){de('O ölçü bu taramada yok');return true}R.rs=q.id;if(kalibre(q.id,Math.round(parseFloat(m[4].replace(',','.'))*10)))R.ref.e=q.e;ekran();return true}
  return false}
window.ODATARA={ac:ac,kapat:kapa,acik:acik,geri:geri,ses:ses,lazer:lazer,tel:tel,_:{cevir:cevir,coz:coz,kenetle:kenetle,birlestir:birlestir,odaKur:odaKur,refler:refler,kalibre:kalibre,durum:function(){return R},exif:exif}};
})();
