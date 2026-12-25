/* ARMODE Ölçü · Ölçülü eskiz: Notlar'dan açılır. Parmak/kalem çizgisi düzeltilir, üstüne ölçü ve not yazılır, JPG/PDF gönderilir.
   Kayıt: DB.d[müşteri].eskiz=[{id,ad,t,not,el:[…]}]  el: c çizgi/duvar(d) · s serbest · k dolap · o ölçü · y yazı */
(function(){
'use strict';
var $i=function(i){return document.getElementById(i)},A=window.ESKIZ={},E=null,C=null,G=null,W=0,H=0,V={x:0,y:0,s:1},K=null,T='kalem',sec=null,GE=[],IL=[],cur=null,ET=[],PT={},tut=null,kis=null,taze=true,KALIN=12,PM='bar';
var AR=[['kalem','Kalem','<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19z"/><path d="M14.500 6.500l3 3"/>'],['serbest','Serbest','<path d="M3 16c3-9 6-9 7-3s4 6 5 1 3-6 6-5"/>'],['duvar','Duvar','<path d="M4 4h5v11h11v5H4z"/><path d="M4 10l5-5M4 16L9 11M5 20l5-5M11 20l5-5M17 20l3-3"/>'],['dolap','Dolap','<path d="M3 8h13v13H3zM3 8l5-5h13v13l-5 5M16 8l5-5M9.500 8v13"/>'],['olcu','Ölçü','<path d="M3 12h18M3 7v10M21 7v10M6.500 9.500L4 12l2.500 2.500M17.500 9.500L20 12l-2.500 2.500"/>'],['yazi','Yazı','<path d="M5 7V4h14v3M12 4v16M9 20h6"/>'],['tasi','Taşı','<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'],['sil','Sil','<path d="M8 20h12M5.500 13.500L14 5l6 6-8.500 8.500H8.500L5 16a1.800 1.800 0 0 1 .5-2.500zM10 9l6 6"/>']];
var IK={ger:'<path d="M9 7l-5 5 5 5M4 12h11a5 5 0 0 1 0 10"/>',ile:'<path d="M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10"/>',sig:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',pdf:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/>',cop:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',pay:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',mik:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',kal:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>'};
var HZ=[['düz','Düz duvar','<path d="M3 12h18"/>'],['köşe','Köşe duvar','<path d="M5 20V5h15"/>'],['dişli','Dişli duvar','<path d="M3 7h7v6h5V7h6"/>'],['niş','Nişli duvar','<path d="M3 14h5V7h8v7h5"/>'],['oda','3B köşe','<path d="M12 3v11M12 14L3 20M12 14l9 6"/>']];
function ik(p,b){return '<svg viewBox="0 0 24 24" width="'+(b||20)+'" height="'+(b||20)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
function L(){var f=DB.d[DB.a];return f&&f.eskiz||[]}
function dolu(k){return !!(k.el.length||String(k.not||'').trim())}
function r1(v){return Math.round(v*10)/10}
function uz(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function yaz(){var f=DB.d[DB.a];if(!f||!K)return;K.t=Date.now();var l=f.eskiz||[],i=l.indexOf(K);if(i<0&&dolu(K)){l.push(K);f.eskiz=l}else if(i>=0&&!dolu(K)){l.splice(i,1);if(!l.length)delete f.eskiz}kaydet()}
function an(){GE.push(JSON.stringify(K.el));if(GE.length>80)GE.shift();IL=[]}
function geriAl(){if(!GE.length){toast('Geri alınacak işlem yok');return}IL.push(JSON.stringify(K.el));K.el=JSON.parse(GE.pop());sec=null;yaz();tazele()}
function ileriAl(){if(!IL.length){toast('İleri alınacak işlem yok');return}GE.push(JSON.stringify(K.el));K.el=JSON.parse(IL.pop());sec=null;yaz();tazele()}

/* ---- çizgi düzeltme ---- */
function dp(p,e){if(p.length<3)return p.slice();var a=p[0],b=p[p.length-1],l=uz(a,b),m=0,k=0;for(var i=1;i<p.length-1;i++){var d=l<1e-6?uz(p[i],a):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/l;if(d>m){m=d;k=i}}
  return m<=e?[a,b]:dp(p.slice(0,k+1),e).slice(0,-1).concat(dp(p.slice(k),e))}
function aci(a,b){var d=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;d=(d+360)%180;var k;for(k=0;k<=180;k+=90)if(Math.abs(d-k)<15)return k%180;for(k=45;k<180;k+=90)if(Math.abs(d-k)<7)return k;return d}
function yon(u){return u===0?[1,0]:u===90?[0,1]:[Math.cos(u*Math.PI/180),Math.sin(u*Math.PI/180)]}
function kesis(p,u,q,v){var a=yon(u),b=yon(v),d=a[0]*b[1]-a[1]*b[0];if(Math.abs(d)<.12)return null;var t=((q[0]-p[0])*b[1]-(q[1]-p[1])*b[0])/d;return [p[0]+a[0]*t,p[1]+a[1]*t]}
function izd(p,c,u){var a=yon(u),t=(p[0]-c[0])*a[0]+(p[1]-c[1])*a[1];return [c[0]+a[0]*t,c[1]+a[1]*t]}
function segEk(a,b){return {a:a,b:b,u:aci(a,b),c:[(a[0]+b[0])/2,(a[1]+b[1])/2],l:uz(a,b)}}
function ayni(x,y){var d=Math.abs(x.u-y.u);return Math.min(d,180-d)<4}
function duzelt(p){var s=V.s,t=0,i,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(i=0;i<p.length;i++){if(i)t+=uz(p[i-1],p[i]);x0=Math.min(x0,p[i][0]);x1=Math.max(x1,p[i][0]);y0=Math.min(y0,p[i][1]);y1=Math.max(y1,p[i][1])}
  var bas=p[0],son=p[p.length-1],kap=uz(bas,son)<Math.min(28/s,t*.12)&&t>80/s;
  var q=dp(p,Math.max(8/s,Math.min(20/s,Math.hypot(x1-x0,y1-y0)*.045)));if(kap){if(q.length<4)kap=false;else q[q.length-1]=q[0]}
  var S=[];for(i=1;i<q.length;i++)if(uz(q[i-1],q[i])>.01)S.push(segEk(q[i-1],q[i]));
  if(!S.length)return null;
  if(!kap){if(S.length>1&&S[0].l<16/s&&S[0].l<S[1].l/3)S.shift();if(S.length>1&&S[S.length-1].l<16/s&&S[S.length-1].l<S[S.length-2].l/3)S.pop()}
  for(i=1;i<S.length;)if(ayni(S[i-1],S[i]))S.splice(i-1,2,segEk(S[i-1].a,S[i].b));else i++;
  if(kap&&S.length>2&&ayni(S[0],S[S.length-1])){var z=S.pop();S[0]=segEk(z.a,S[0].b)}
  if(kap&&S.length<3)kap=false;
  /* karşılıklı paralel kenarlar birkaç piksel kaçıksa aynı hizaya gelir */
  S.forEach(function(g,n){if(g.u%90)return;var e=g.u?0:1;for(var j=0;j<n-1;j++)if(S[j].u===g.u&&Math.abs(S[j].c[e]-g.c[e])<9/s){g.c[e]=S[j].c[e];break}});
  var v=[],n=S.length;for(i=1;i<n;i++){var k=kesis(S[i-1].c,S[i-1].u,S[i].c,S[i].u);v.push(k&&uz(k,S[i].a)<60/s?k:S[i].a.slice())}
  if(kap){var w=kesis(S[n-1].c,S[n-1].u,S[0].c,S[0].u);v.unshift(w&&uz(w,S[0].a)<60/s?w:S[0].a.slice());return {p:v,k:1}}
  v.unshift(izd(S[0].a,S[0].c,S[0].u));v.push(izd(S[n-1].b,S[n-1].c,S[n-1].u));
  /* uçları var olan köşe/çizgiye yapıştır */
  var ya=yakin(v[0],16),yb=yakin(v[n],16);
  if(n===1&&ya&&yb&&uz(ya,yb)>1){v=[ya,yb]}
  else{if(ya)ucKay(v,0,1,ya,S[0].u);if(yb)ucKay(v,n,n-1,yb,S[n-1].u)}
  return {p:v,k:0}}
function ucKay(v,i,j,h,u){var d=[h[0]-v[i][0],h[1]-v[i][1]],a=yon(u),t=d[0]*a[0]+d[1]*a[1];v[i]=h.slice();v[j]=[v[j][0]+d[0]-a[0]*t,v[j][1]+d[1]-a[1]*t]}
function koseler(e){return e.t==='c'?e.p:e.t==='k'?[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]]:e.t==='o'?[e.a,e.b]:[]}
function kenarlar(e){var p=koseler(e),r=[];if(e.t==='o')return [p];for(var i=1;i<p.length;i++)r.push([p[i-1],p[i]]);if(e.t==='k'||e.k)r.push([p[p.length-1],p[0]]);return r}
function noktaSeg(p,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return [a[0]+dx*t,a[1]+dy*t]}
function yakin(p,px,haric){var r=px/V.s,b=null,m=r;K.el.forEach(function(e){if(e!==haric)koseler(e).forEach(function(q){var d=uz(p,q);if(d<m){m=d;b=q}})});if(b)return b.slice();m=r*.75;K.el.forEach(function(e){if(e!==haric&&e.t!=='o')kenarlar(e).forEach(function(g){var q=noktaSeg(p,g[0],g[1]),d=uz(p,q);if(d<m){m=d;b=q}})});return b}
function hiza(v,x,haric){var m=12/V.s,b=v;K.el.forEach(function(e){if(e===haric||e.t==='o')return;koseler(e).forEach(function(q){var d=Math.abs(q[x]-v);if(d<m){m=d;b=q[x]}})});return b}
function ters(e){/* yön dönüşlerden bulunduğu için ty korunur */var n=e.p.length-1,o={};Object.keys(e.o||{}).forEach(function(k){o[n-1-k]=e.o[k]});e.p.reverse();e.o=o}
function cizgiEkle(d,g){var y={t:'c',d:d,p:g.p.map(function(q){return [r1(q[0]),r1(q[1])]}),k:g.k,o:{}},es=function(a,b){return uz(a,b)<.6};
  if(!y.k)for(var i=0;i<K.el.length;i++){var e=K.el[i];if(e.t!=='c'||e.k||e.d!==d)continue;var n=e.p.length-1,m=y.p.length-1;
    if(es(e.p[0],y.p[0])||es(e.p[0],y.p[m]))if(!(es(e.p[n],y.p[0])||es(e.p[n],y.p[m])))ters(e);
    if(es(e.p[n=e.p.length-1],y.p[m])&&!es(e.p[n],y.p[0]))ters(y);
    if(!es(e.p[n],y.p[0]))continue;
    e.p=e.p.concat(y.p.slice(1));if(e.p.length>3&&es(e.p[0],e.p[e.p.length-1])){e.p.pop();e.k=1}return i}
  K.el.push(y);return K.el.length-1}

/* ---- çizim ---- */
function renk(){return getComputedStyle(document.documentElement).getPropertyValue('--lazer').trim()||'#d946ef'}
/* dolap görünüşü e.b3: yok = 3B, 0 = önden, 2 = üstten; üstten yn = arkanın baktığı yan (0 üst, 1 sağ, 2 alt, 3 sol) */
function ust_(e){return e.b3===2}
function eks(e,f){if(!ust_(e))return f==='g'?'w':f==='yk'?'h':null;return f==='yk'?null:(f==='g')===!((e.yn||0)%2)?'w':'h'}
function yonBul(e){var x=e.x,y=e.y,w=e.w,h=e.h,q=3;e.yn=duvarVar(x+2,y-q,x+w-2,y+q)?0:duvarVar(x-q,y+2,x+q,y+h-2)?3:duvarVar(x+w-q,y+2,x+w+q,y+h-2)?1:duvarVar(x+2,y+h-q,x+w-2,y+h+q)?2:0}
function gorDegis(v){var e=sec&&K.el[sec.i];if(!e||e.t!=='k')return false;var s=e.b3==null?3:e.b3;K.gor=v;if(s===v)return true;an();EL=K.el;var tek=(e.yn||0)%2,o=K.ol||0;
  if(v===2){var D=o&&sayiCm(e.dr)?sayiCm(e.dr)*o:Math.max(16,e.w*.6),b=e.w;e.fh=e.h;yonBul(e);var a=e.yn;if(a%2){if(a===1)e.x+=e.w-D;e.w=D;e.h=b}else{if(a===2)e.y+=e.h-D;e.h=D}}
  else if(s===2){var W_=tek?e.h:e.w,Y=o&&sayiCm(e.yk)?sayiCm(e.yk)*o:e.fh||W_*.9;e.w=W_;e.h=Y;delete e.yn;delete e.fh}
  if(v===3)delete e.b3;else e.b3=v;['x','y','w','h'].forEach(function(k){e[k]=r1(e[k])});if(v!==2&&e.dr)uygula(e,'dr',e.dr);taze=true;yaz();panel();ciz1();gorun();return true}
function dondur(){var e=sec&&K.el[sec.i];if(!e||e.t!=='k'||!ust_(e))return false;an();var cx=e.x+e.w/2,cy=e.y+e.h/2,w=e.w;e.w=e.h;e.h=w;e.x=r1(cx-e.w/2);e.y=r1(cy-e.h/2);e.yn=((e.yn||0)+1)%4;taze=true;yaz();panel();ciz();return true}
function drn(e){return e.b3===0||e.b3===2?0:e.dp?e.dp:Math.min(46,Math.min(e.w,e.h)*.3+8)}
function yol(g,p,k){g.beginPath();p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});if(k)g.closePath()}
function yazi(g,s,x,y,b,u,r,a){g.save();g.translate(x,y);if(a)g.rotate(a);g.font='600 '+b*u+'px "IBM Plex Mono",monospace';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=5*u;g.strokeStyle='#fff';g.strokeText(s,0,0);g.fillStyle=r;g.fillText(s,0,0);g.restore()}
/* ölçü çizgisi: a-b, dışa (nx,ny) yönünde of kadar kaydırılır */
function olcu(g,a,b,nx,ny,of,s,u,r,i,f){var l=uz(a,b)||1,ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,p=[a[0]+nx*of,a[1]+ny*of],q=[b[0]+nx*of,b[1]+ny*of];g.strokeStyle=r;g.lineWidth=1.1*u;g.lineCap='butt';g.beginPath();
  if(of)[[a,p],[b,q]].forEach(function(z){g.moveTo(z[0][0]+nx*of*.3,z[0][1]+ny*of*.3);g.lineTo(z[1][0]+nx*4*u,z[1][1]+ny*4*u)});
  g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);[p,q].forEach(function(z){var tx=(ux-uy)*4.5*u,ty=(uy+ux)*4.5*u;g.moveTo(z[0]-tx,z[1]-ty);g.lineTo(z[0]+tx,z[1]+ty);if(!of){g.moveTo(z[0]+uy*7*u,z[1]-ux*7*u);g.lineTo(z[0]-uy*7*u,z[1]+ux*7*u)}});g.stroke();
  var an_=Math.atan2(uy,ux);if(an_>Math.PI/2-.01)an_-=Math.PI;if(an_<=-Math.PI/2-.01)an_+=Math.PI;var kd=10*u,yx=Math.sin(an_)*kd,yy=-Math.cos(an_)*kd;if(of&&yx*nx+yy*ny<0){yx=-yx;yy=-yy}
  var mx=(p[0]+q[0])/2+yx,my=(p[1]+q[1])/2+yy;yazi(g,s,mx,my,15,u,r,an_);ET.push({x:mx,y:my,i:i,f:f})}
var DES={},EL=[];
/* duvar: çizilen çizgi iç yüzdür (ölçü oradan alınır), kalınlık dışa verilir; dış yön dönüşlerden bulunur */
function disYon(e){var p=e.p,n=p.length,t=0,i,m=e.k?n:n-1;for(i=e.k?0:1;i<m;i++){var a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],z=c[0]-b[0],w=c[1]-b[1];t+=Math.atan2(x*w-y*z,x*z+y*w)}
  var s;if(Math.abs(t)>.3)s=t>0?1:-1;else{var dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1];s=Math.abs(dx)>=Math.abs(dy)?(dx>0?1:-1):(dy<0?1:-1)}return e.ty?-s:s}
function disYuz(e){var p=e.p,n=p.length,s=disYon(e),N=kenarlar(e).map(function(z){var l=uz(z[0],z[1])||1;return [(z[1][1]-z[0][1])/l*s,-(z[1][0]-z[0][0])/l*s]});return p.map(function(q,i){var a=N[i-1]||(e.k?N[n-1]:N[0]),b=N[i]||N[n-2],k=KALIN/Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);return [q[0]+(a[0]+b[0])*k,q[1]+(a[1]+b[1])*k]})}
/* dolabın bu yanında duvar varsa ölçü öbür yana yazılır */
function duvarVar(x0,y0,x1,y1){return EL.some(function(e){return e.t==='c'&&e.d&&kenarlar(e).some(function(z){return Math.max(z[0][0],z[1][0])>=x0&&Math.min(z[0][0],z[1][0])<=x1&&Math.max(z[0][1],z[1][1])>=y0&&Math.min(z[0][1],z[1][1])<=y1})})}
function desen(g){var c=document.createElement('canvas');c.width=c.height=8;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,8,8);x.strokeStyle='#8b929b';x.lineWidth=1;x.beginPath();x.moveTo(-2,2);x.lineTo(2,-2);x.moveTo(0,8);x.lineTo(8,0);x.moveTo(6,10);x.lineTo(10,6);x.stroke();return g.createPattern(c,'repeat')}
function elCiz(g,e,i,u,sc,R){var MU='#1b1f24',on=sc&&sc.i===i,r=on?R:MU,f=on?sc.f:null;g.lineJoin='miter';g.miterLimit=6;g.setLineDash([]);
  if(e.t==='c'){var n=e.p.length,S=kenarlar(e);
    var sy=e.d?disYon(e):0;if(e.d){var dz=disYuz(e);g.lineCap='butt';g.beginPath();if(e.k){[e.p,dz].forEach(function(q){q.forEach(function(z,j){j?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])});g.closePath()})}else{e.p.concat(dz.slice().reverse()).forEach(function(z,j){j?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])});g.closePath()}g.fillStyle='#fff';g.fill('evenodd');g.fillStyle=DES.d||(DES.d=desen(g));g.fill('evenodd');g.strokeStyle=r;g.lineWidth=1.8*u;g.stroke()}
    else{g.lineCap='round';g.lineJoin='round';yol(g,e.p,e.k);g.strokeStyle=r;g.lineWidth=2.3*u;g.stroke()}
    var cx=0,cy=0;e.p.forEach(function(q){cx+=q[0]/n;cy+=q[1]/n});
    S.forEach(function(z,j){var s=e.o&&e.o[j],se=on&&f===j;if(!s&&!se)return;var a=z[0],b=z[1],l=uz(a,b)||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,m=((a[0]+b[0])/2-cx)*nx+((a[1]+b[1])/2-cy)*ny;if(Math.abs(m)<2)m=ny<-.3||(Math.abs(ny)<=.3&&nx<0)?1:-1;if(m<0){nx=-nx;ny=-ny}if(sy){nx=(b[1]-a[1])/l*sy;ny=-(b[0]-a[0])/l*sy}
      if(se){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineCap='round';g.strokeStyle=R;g.globalAlpha=.4;g.lineWidth=8*u;g.stroke();g.globalAlpha=1}
      olcu(g,a,b,nx,ny,(e.d?KALIN:0)+17*u,s||'?',u,se?R:MU,i,j)})}
  else if(e.t==='s'){g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(e.p[0][0],e.p[0][1]);for(var k=1;k<e.p.length-1;k++)g.quadraticCurveTo(e.p[k][0],e.p[k][1],(e.p[k][0]+e.p[k+1][0])/2,(e.p[k][1]+e.p[k+1][1])/2);var so=e.p[e.p.length-1];g.lineTo(so[0],so[1]);g.strokeStyle=r;g.lineWidth=2.1*u;g.stroke()}
  else if(e.t==='k'){var x=e.x,y=e.y,w=e.w,h=e.h,d=drn(e),us=ust_(e),yt=us&&(e.yn||0)%2,hf=yt?'dr':'g',vf=us?(yt?'g':'dr'):'yk',ln=function(a,b,c,z){g.beginPath();g.moveTo(a,b);g.lineTo(c,z);g.stroke()};g.strokeStyle=r;g.lineWidth=2*u;g.lineCap='round';g.lineJoin='round';g.fillStyle='#fff';
    if(d){yol(g,[[x,y],[x+d,y-d],[x+w+d,y-d],[x+w,y]],1);g.fill();g.stroke();yol(g,[[x+w,y],[x+w+d,y-d],[x+w+d,y+h-d],[x+w,y+h]],1);g.fillStyle='#f1f3f5';g.fill();g.stroke();g.fillStyle='#fff'}
    g.beginPath();g.rect(x,y,w,h);g.fill();g.stroke();g.lineWidth=1.3*u;
    if(us){/* üstten: önde kapak çizgisi ve kapak araları */var yn=e.yn||0,G_=yt?h:w,D_=yt?w:h,kl=Math.min(5,D_*.14),nk=function(a,s){return yn===0?[x+a,y+s]:yn===2?[x+w-a,y+h-s]:yn===3?[x+s,y+h-a]:[x+w-s,y+a]},cz=function(a,s,b,z){var p=nk(a,s),q=nk(b,z);ln(p[0],p[1],q[0],q[1])},bo=Math.max(1,e.cek?1:0,e.kap||0),i_;if(e.kap||e.cek){cz(0,D_-kl,G_,D_-kl);for(i_=1;i_<bo;i_++)cz(G_*i_/bo,D_-kl,G_*i_/bo,D_)}}
    var c=us?0:e.cek||0,kn=us?0:e.kap||0,rf=us?0:e.raf||0,ch=c?(kn||rf?Math.min(.6,.18*c)*h:h):0,uh=h-ch,j,a;
    for(j=0;j<c;j++){a=y+uh+ch*j/c;if(a>y+1)ln(x,a,x+w,a);ln(x+w*.38,a+Math.min(ch/c*.3,12),x+w*.62,a+Math.min(ch/c*.3,12))}
    if(rf){if(kn)g.setLineDash([4*u,3*u]);for(j=1;j<=rf;j++){a=y+uh*j/(rf+1);ln(x,a,x+w,a)}g.setLineDash([])}
    for(j=0;j<kn;j++){if(j)ln(x+w*j/kn,y,x+w*j/kn,y+uh);var sg=j%2===0,kx=sg?x+w*(j+1)/kn-Math.min(8,w/kn*.15):x+w*j/kn+Math.min(8,w/kn*.15);ln(kx,y+uh*.42,kx,y+uh*.58)}
    var q=34*u,alt=duvarVar(x+2,y+h-1,x+w-2,y+h+q),sol=duvarVar(x-q,y+2,x+1,y+h-2),gk=alt&&!duvarVar(x+2,y-d-q,x+w-2,y-d+1),yk_=sol&&!duvarVar(x+w+d-1,y+2,x+w+d+q,y+h-2);
    if(e[hf]||f===hf)olcu(g,gk?[x+d,y-d]:[x,y+h],gk?[x+w+d,y-d]:[x+w,y+h],0,gk?-1:1,17*u,e[hf]||'?',u,f===hf?R:MU,i,hf);
    if(e[vf]||f===vf)olcu(g,yk_?[x+w+d,y-d]:[x,y],yk_?[x+w+d,y+h-d]:[x,y+h],yk_?1:-1,0,17*u,e[vf]||'?',u,f===vf?R:MU,i,vf);
    if(us){if(e.yk||f==='yk'){yazi(g,'Y '+(e.yk||'?'),x+w/2,y+h/2,14,u,f==='yk'?R:MU);ET.push({x:x+w/2,y:y+h/2,i:i,f:'yk'})}}else
    if(e.dr||f==='dr'){if(d)olcu(g,[x+w,y+h],[x+w+d,y+h-d],.7071,.7071,17*u,e.dr||'?',u,f==='dr'?R:MU,i,'dr');else{yazi(g,'D '+(e.dr||'?'),x+w/2,y+h/2,14,u,f==='dr'?R:MU);ET.push({x:x+w/2,y:y+h/2,i:i,f:'dr'})}}}
  else if(e.t==='o')olcu(g,e.a,e.b,0,0,0,e.v||'?',u,r,i,'v');
  else if(e.t==='y'){var b=(e.b||16)*u;String(e.s).split('\n').forEach(function(t,j){g.font='600 '+b+'px "IBM Plex Sans",sans-serif';g.textAlign='left';g.textBaseline='top';g.lineWidth=5*u;g.strokeStyle='#fff';g.lineJoin='round';g.strokeText(t,e.x,e.y+j*b*1.25);g.fillStyle=r;g.fillText(t,e.x,e.y+j*b*1.25)})}}
var OLC=document.createElement('canvas').getContext('2d');
function yzBoy(e,u){var b=(e.b||16)*u,l=String(e.s).split('\n');OLC.font='600 '+b+'px "IBM Plex Sans",sans-serif';return [Math.max.apply(null,l.map(function(t){return OLC.measureText(t).width})),l.length*b*1.25]}
function kutu(e,u){if(e.t==='y'){var b=yzBoy(e,u);return [e.x,e.y,e.x+b[0],e.y+b[1]]}var p=e.t==='s'?e.p:e.d?e.p.concat(disYuz(e)):koseler(e),x=p.map(function(q){return q[0]}),y=p.map(function(q){return q[1]}),d=e.t==='k'?drn(e):0;return [Math.min.apply(null,x),Math.min.apply(null,y)-d,Math.max.apply(null,x)+d,Math.max.apply(null,y)]}
function sinir(el,u){var b=[1e9,1e9,-1e9,-1e9];el.forEach(function(e){var k=kutu(e,u);b=[Math.min(b[0],k[0]),Math.min(b[1],k[1]),Math.max(b[2],k[2]),Math.max(b[3],k[3])]});return b}
function sahne(g,el,u,sc,R){ET=[];DES={};EL=el;/* yazı ve ölçüler dolabın altında kalmaz */el.forEach(function(e,i){if(e.t!=='o'&&e.t!=='y')elCiz(g,e,i,u,sc,R)});el.forEach(function(e,i){if(e.t==='o'||e.t==='y')elCiz(g,e,i,u,sc,R)})}
var rq=0;function ciz(){if(!rq)rq=requestAnimationFrame(ciz1)}
function ciz1(){rq=0;if(!E||!G)return;var d=window.devicePixelRatio||1,g=G,s=V.s,R=renk(),x,y;g.setTransform(d,0,0,d,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);
  var a=20*s;while(a<14)a*=2;while(a>34)a/=2;g.fillStyle='#d5d9df';for(x=((V.x%a)+a)%a;x<W;x+=a)for(y=((V.y%a)+a)%a;y<H;y+=a)g.fillRect(x-.7,y-.7,1.4,1.4);
  g.setTransform(d*s,0,0,d*s,d*V.x,d*V.y);var u=1/s;sahne(g,K.el,u,sec&&{i:sec.i,f:PM==='tus'?sec.f:null},R);
  if(cur){if(cur.ham){g.beginPath();cur.ham.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.strokeStyle=R;g.globalAlpha=cur.e?.25:1;g.lineWidth=2*u;g.lineCap=g.lineJoin='round';g.stroke();g.globalAlpha=1}if(cur.e){var et=ET;elCiz(g,cur.e,-9,u,{i:-9,f:null},R);ET=et}}
  if(sec&&K.el[sec.i]){tutamak(K.el[sec.i]).forEach(function(q){g.beginPath();g.arc(q[0],q[1],5.5*u,0,7);g.fillStyle='#fff';g.fill();g.strokeStyle=R;g.lineWidth=2*u;g.stroke()})}
  $i('esBos').style.display=K.el.length||cur?'none':''}
function tutamak(e){return e.t==='c'||e.t==='k'||e.t==='o'?koseler(e):[]}
function boyut(){if(!E)return;var r=$i('esT').getBoundingClientRect(),d=window.devicePixelRatio||1;if(!r.width||!r.height)return;W=r.width;H=r.height;C.width=Math.round(W*d);C.height=Math.round(H*d);ciz1()}
function sigdir(){if(!K.el.length){V={x:0,y:0,s:1};ciz();return}var b=sinir(K.el,1),pk=ortu(),w=W-60,h=H-pk,s=Math.max(.04,Math.min(2.5,Math.min((w-90)/Math.max(40,b[2]-b[0]),(h-90)/Math.max(40,b[3]-b[1]))));V={s:s,x:w/2-(b[0]+b[2])/2*s+8,y:h/2-(b[1]+b[3])/2*s};ciz()}

/* ---- dokunma ---- */
function dun(e){var r=C.getBoundingClientRect();return [(e.clientX-r.left-V.x)/V.s,(e.clientY-r.top-V.y)/V.s]}
function bul(p){var s=V.s,i,b=null,m=24/s;ET.forEach(function(t){var d=Math.hypot(p[0]-t.x,p[1]-t.y);if(d<m){m=d;b={i:t.i,f:t.f,et:1}}});if(b)return b;
  for(i=K.el.length-1;i>=0;i--){var e=K.el[i];if(e.t==='y'){var k=kutu(e,1/s),q=8/s;if(p[0]>k[0]-q&&p[0]<k[2]+q&&p[1]>k[1]-q&&p[1]<k[3]+q)return {i:i,f:'s'}}}
  m=16/s;for(i=K.el.length-1;i>=0;i--){var z=K.el[i];if(z.t==='k')continue;if(z.t==='s'){for(var j=1;j<z.p.length;j++){var d=uz(p,noktaSeg(p,z.p[j-1],z.p[j]));if(d<m){m=d;b={i:i,f:null}}}continue}if(z.t==='y')continue;var dy_=z.d?disYuz(z):null;kenarlar(z).forEach(function(g,n){var d=uz(p,noktaSeg(p,g[0],g[1]));if(dy_){var h=dy_.length;d=Math.min(d,uz(p,noktaSeg(p,dy_[n],dy_[(n+1)%h])))}if(d<m){m=d;b={i:i,f:z.t==='o'?'v':n}}})}
  for(i=K.el.length-1;i>=0;i--){var c=K.el[i];if(c.t!=='k')continue;var o=drn(c),y=6/s;if(p[0]>c.x-y&&p[0]<c.x+c.w+o+y&&p[1]>c.y-o-y&&p[1]<c.y+c.h+y){if(b&&m<6/s)return b;return {i:i,f:c.g?c.yk?c.dr?'g':'dr':'yk':'g'}}}
  return b}
function pd(e){if(e.pointerType==='touch'&&PT.kalem)return;e.preventDefault();if(e.pointerType==='pen')PT.kalem=e.pointerId;try{C.setPointerCapture(e.pointerId)}catch(x){}
  PT[e.pointerId]=[e.clientX,e.clientY];var ids=Object.keys(PT).filter(function(k){return k!=='kalem'});
  if(ids.length===2){/* iki parmak: yarım çizgi iptal, kaydır + yakınlaştır */if(tut&&tut.an&&tut.oyna){K.el=JSON.parse(GE.pop())}cur=null;tut=null;var a=PT[ids[0]],b=PT[ids[1]];kis={l:uz(a,b)||1,m:[(a[0]+b[0])/2,(a[1]+b[1])/2],v:{x:V.x,y:V.y,s:V.s}};ciz();return}
  if(ids.length>2)return;
  var p=dun(e);tut={p:p,x:e.clientX,y:e.clientY,v:{x:V.x,y:V.y},oyna:false,yol:[p]};
  if(sec&&K.el[sec.i]){var h=tutamak(K.el[sec.i]),n=-1,m=15/V.s;h.forEach(function(q,i){var d=uz(q,p);if(d<m){m=d;n=i}});if(n>=0){tut.kol=n;tut.i=sec.i}}
  if(tut.kol==null&&T==='tasi'){var b_=bul(p);if(b_){tut.i=b_.i;tut.bul=b_}else tut.pan=true}
  if(tut.i!=null)tut.e0=JSON.parse(JSON.stringify(K.el[tut.i]))}
function pm(e){if(!PT[e.pointerId])return;PT[e.pointerId]=[e.clientX,e.clientY];
  if(kis){var ids=Object.keys(PT).filter(function(k){return k!=='kalem'});if(ids.length<2)return;var a=PT[ids[0]],b=PT[ids[1]],r=C.getBoundingClientRect(),s=Math.max(.04,Math.min(6,kis.v.s*uz(a,b)/kis.l)),wx=(kis.m[0]-r.left-kis.v.x)/kis.v.s,wy=(kis.m[1]-r.top-kis.v.y)/kis.v.s;V.s=s;V.x=(a[0]+b[0])/2-r.left-wx*s;V.y=(a[1]+b[1])/2-r.top-wy*s;ciz();return}
  if(!tut)return;if(!tut.oyna){if(Math.hypot(e.clientX-tut.x,e.clientY-tut.y)<8)return;tut.oyna=true;if(tut.i!=null){an();tut.an=true}else if(!tut.pan&&sec)secBirak()}
  var p=dun(e),q=tut.p;
  if(tut.pan){V.x=tut.v.x+e.clientX-tut.x;V.y=tut.v.y+e.clientY-tut.y}
  else if(tut.kol!=null)kolCek(K.el[tut.i],tut.e0,tut.kol,p);
  else if(tut.i!=null)tasi(K.el[tut.i],tut.e0,p[0]-q[0],p[1]-q[1],true);
  else if(T==='sil'){var b1=bul(p);if(b1){if(!tut.sl){an();tut.sl=1}K.el.splice(b1.i,1);ciz1()}}
  else if(T==='kalem'||T==='duvar'||T==='serbest'){var ce=e.getCoalescedEvents?e.getCoalescedEvents():[];(ce.length?ce:[e]).forEach(function(c){tut.yol.push(dun(c))});cur={ham:tut.yol};if(T!=='serbest'){var g=duzelt(tut.yol);if(g)cur.e={t:'c',d:T==='duvar'?1:0,p:g.p,k:g.k,o:{}}}}
  else if(T==='dolap'){var x0=hiza(q[0],0),y0=hiza(q[1],1),x1=hiza(p[0],0),y1=hiza(p[1],1);cur={e:{t:'k',x:r1(Math.min(x0,x1)),y:r1(Math.min(y0,y1)),w:r1(Math.abs(x1-x0)),h:r1(Math.abs(y1-y0)),kap:Math.abs(x1-x0)>70?2:1}};if(K.gor===0||K.gor===2)cur.e.b3=K.gor;if(K.gor===2){yonBul(cur.e);cur.e.kap=((cur.e.yn%2)?cur.e.h:cur.e.w)>70?2:1}}
  else if(T==='olcu'){var a1=yakin(q,18)||q,b2=yakin(p,18);if(!b2){var u=aci(a1,p);b2=izd(p,a1,u)}cur={e:{t:'o',a:[r1(a1[0]),r1(a1[1])],b:[r1(b2[0]),r1(b2[1])],v:''}}}
  if(cur&&cur.e&&K.ol&&K.el.length){/* çizerken gerçek boyu görünür, kaydedilmez */var cy=function(b){return String(Math.round(b/K.ol))};if(cur.e.t==='c')kenarlar(cur.e).forEach(function(z,i){cur.e.o[i]=cy(uz(z[0],z[1]))});else if(cur.e.t==='k')['g','yk','dr'].forEach(function(f){var a=eks(cur.e,f);if(a)cur.e[f]=cy(cur.e[a])});else cur.e.v=cy(uz(cur.e.a,cur.e.b))}
  ciz()}
function pu(e){if(PT.kalem===e.pointerId)delete PT.kalem;if(!PT[e.pointerId])return;delete PT[e.pointerId];
  if(kis){if(!Object.keys(PT).length)kis=null;tut=null;return}
  var t=tut,c=cur;tut=null;cur=null;if(!t)return;
  if(e.type==='pointercancel'){if(t.an){K.el=JSON.parse(GE.pop())}else if(t.sl)yaz();ciz();return}
  if(!t.oyna){dokun(t.p);return}
  if(t.pan){ciz();return}
  if(t.i!=null||t.sl){taze=true;yaz();tazele();return}
  if(T==='serbest'&&t.yol.length>1){an();K.el.push({t:'s',p:dp(t.yol,.8/V.s).map(function(q){return [r1(q[0]),r1(q[1])]})});yaz();tazele();return}
  if((T==='kalem'||T==='duvar')&&c&&c.e){an();cizgiEkle(c.e.d,c.e);yaz();tazele();ipucu();return}
  if(T==='dolap'&&c&&c.e&&c.e.w>14&&c.e.h>8){delete c.e.g;delete c.e.yk;delete c.e.dr;an();K.el.push(c.e);yaz();secYap({i:K.el.length-1,f:'g'},'bar');return}
  if(T==='olcu'&&c&&c.e&&uz(c.e.a,c.e.b)>8){c.e.v='';an();K.el.push(c.e);yaz();secYap({i:K.el.length-1,f:'v'});return}
  ciz()}
var IPS=0;function ipucu(){if(IPS<2){IPS++;toast('Ölçü yazmak için çizgiye dokun')}}
function dokun(p){var b=bul(p);if(T==='sil'){if(b){an();K.el.splice(b.i,1);sec=null;yaz();tazele()}return}
  if(T==='yazi'&&!b){secBirak();yaziSor(null,p);return}
  if(!b){secBirak();return}
  if(T==='yazi'&&K.el[b.i].t==='y'){yaziSor(b.i);return}secYap(b)}
function tasi(e,o,dx,dy,yap){if(e.t==='k'){var x=o.x+dx,y=o.y+dy;if(yap){var a=hiza(x,0,e),b=hiza(x+o.w,0,e);x=a!==x?a:b!==x+o.w?b-o.w:x;a=hiza(y,1,e);b=hiza(y+o.h,1,e);y=a!==y?a:b!==y+o.h?b-o.h:y}e.x=r1(x);e.y=r1(y)}
  else if(e.t==='y'){e.x=r1(o.x+dx);e.y=r1(o.y+dy)}else{var f=function(q){return [r1(q[0]+dx),r1(q[1]+dy)]};if(e.t==='o'){e.a=f(o.a);e.b=f(o.b)}else e.p=o.p.map(f)}}
function kolCek(e,o,n,p){if(e.t==='o'){var ob=n?'a':'b',y=yakin(p,16,e);e[n?'b':'a']=y||izd(p,o[ob],aci(o[ob],p));return}
  if(e.t==='k'){var x0=o.x,y0=o.y,x1=o.x+o.w,y1=o.y+o.h,hx=hiza(p[0],0,e),hy=hiza(p[1],1,e);if(n===0||n===3)x0=Math.min(hx,x1-10);else x1=Math.max(hx,x0+10);if(n<2)y0=Math.min(hy,y1-8);else y1=Math.max(hy,y0+8);e.x=r1(x0);e.y=r1(y0);e.w=r1(x1-x0);e.h=r1(y1-y0);return}
  /* köşe çekilince yatay/dikey komşu kenarlar düz kalır */
  var m=o.p.length,q=yakin(p,14,e)||p,P=o.p.map(function(z){return z.slice()});P[n]=[r1(q[0]),r1(q[1])];[n-1,n+1].forEach(function(j){if(j<0||j>=m){if(!o.k)return;j=(j+m)%m}var u=aci(o.p[n],o.p[j]);if(Math.abs(o.p[n][1]-o.p[j][1])<.6&&u===0)P[j][1]=P[n][1];else if(Math.abs(o.p[n][0]-o.p[j][0])<.6&&u===90)P[j][0]=P[n][0]});
  if(m===2){var h=izd(q,o.p[1-n],aci(o.p[1-n],q));P[1-n]=o.p[1-n].slice();P[n]=yakin(p,14,e)||[r1(h[0]),r1(h[1])]}e.p=P}

/* ---- seçim paneli + uygulamanın kendi tuş takımı ---- */
function alanlar(e){return e.t==='k'?[['g','Genişlik'],['yk','Yükseklik'],['dr','Derinlik']]:e.t==='o'?[['v','Ölçü']]:e.t==='c'?kenarlar(e).map(function(z,i){return [i,(i+1)+'. kenar']}):[]}
function oku(e,f){return e.t==='c'?(e.o&&e.o[f]||''):(e[f]||'')}
function koy(e,f,v){if(e.t==='c'){e.o=e.o||{};if(v)e.o[f]=v;else delete e.o[f]}else if(v||e.t==='o')e[f]=v;else delete e[f]}
function secYap(b,m){PM=m||(K.el[b.i].t==='c'||K.el[b.i].t==='o'||b.et?'tus':'bar');sec=b;taze=true;panel();ciz1();gorun()}
function celiski(){if(CEL)toast('Karşı kenarın ölçüsü farklı · şekil bu ölçüyle kapanmıyor');CEL=0}
function secBirak(){celiski();sec=null;panel();ciz()}
function gorun(){var e=sec&&K.el[sec.i];if(!e)return;var b=kutu(e,1/V.s),alt=H-ortu(),y1=b[3]*V.s+V.y+42,y0=b[1]*V.s+V.y-54;if(e.t==='c'&&typeof sec.f==='number'){var k=kenarlar(e)[sec.f];if(k){y1=Math.max(k[0][1],k[1][1])*V.s+V.y+42;y0=Math.min(k[0][1],k[1][1])*V.s+V.y-54}}
  if(y1>alt){V.y-=Math.min(y1-alt,Math.max(0,y0));ciz()}else if(y0<0){V.y-=y0;ciz()}}
function sayac(k,ad,n){return '<div class="esS"><button data-e="az" data-k="'+k+'" aria-label="'+ad+' azalt">−</button><span>'+ad+'<b>'+n+'</b></span><button data-e="cok" data-k="'+k+'" aria-label="'+ad+' artır">＋</button></div>'}
function dortgen(e){return e.t==='c'&&!e.d&&e.k&&e.p.length===4&&kenarlar(e).every(function(z){return Math.abs(z[0][0]-z[1][0])<.6||Math.abs(z[0][1]-z[1][1])<.6})}
/* panelin çizim alanını örten kısmı: tuş takımı alttaki not ve araç satırlarının üstüne açılır, çizim büyük kalır */
function ortu(){var P=$i('esP');if(!sec||!P)return 0;return Math.max(0,$i('esT').getBoundingClientRect().bottom-P.getBoundingClientRect().top)}
var NOKTA='<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>';
function panel(){var P=$i('esP'),e=sec&&K.el[sec.i];if(!P)return;E.classList.toggle('sc',!!e);if(!e){sec=null;P.innerHTML='';return}
  var a=alanlar(e),ek=e.t==='k'||e.t==='c';if(!a.length||(PM==='ek'&&!ek))PM='bar';var ic=function(d,ad,s,on){return '<button data-e="'+d+'" class="esI'+(on?' on':'')+'" aria-label="'+ad+'">'+s+'</button>'};
  var h='<div class="esB"><div class="esA'+(e.t==='c'?' kay':'')+'">'+(e.t==='s'?'<span class="esY">Serbest çizgi</span>':e.t==='y'?'<button data-e="yduz">Yazıyı düzenle</button><button data-e="yk-">A−</button><button data-e="yk+">A＋</button>':a.map(function(q){var v=oku(e,q[0]);return '<button data-e="alan" data-f="'+q[0]+'"'+(PM==='tus'&&sec.f===q[0]?' class="on"':'')+'>'+q[1]+'<b>'+kapiQ(v||'—')+'</b></button>'}).join(''))+'</div>'
    +(e.t==='k'?ic('gor','Görünüşü değiştir','<b>'+(e.b3===2?'Üst':e.b3===0?'Ön':'3B')+'</b>'):'')+(ek?ic('ek','Seçenekler',ik(NOKTA),PM==='ek'):'')+(e.t==='k'?'':ic('esil','Seçileni sil',ik(IK.cop)))+ic('birak','Seçimi kapat',ik(IK.x))+'</div>';
  if(PM==='ek'&&e.t==='k'){var s=e.b3==null?3:e.b3;h+='<div class="esR">'+sayac('kap','Kapak',e.kap||0)+sayac('cek','Çekmece',e.cek||0)+sayac('raf','Raf',e.raf||0)+'</div><div class="esR">'+[[3,'3B'],[0,'Önden'],[2,'Üstten']].map(function(q){return '<button data-e="gv" data-v="'+q[0]+'" class="es3 g'+(s===q[0]?' on':'')+'">'+q[1]+'</button>'}).join('')+(s===2?ic('don','Dolabı döndür',ik('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>')):'')+ic('esil','Dolabı sil',ik(IK.cop))+'</div>'}
  if(PM==='ek'&&e.t==='c')h+='<div class="esR"><button data-e="tur" class="es3 g">'+(e.d?'Çizgiye çevir':'Duvara çevir')+'</button>'+(e.d?'<button data-e="yonc" class="es3 g">Kalınlık yönü</button>':'')+(dortgen(e)?'<button data-e="dlp" class="es3 g">Dolaba çevir</button>':'')+'</div>';
  if(PM==='tus')h+='<div class="esK">'+['1','2','3','4','5','6','⌫','7','8','9','0',',','ileri','ok'].map(function(k){return '<button data-t="'+k+'"'+(k==='ileri'?' class="il" aria-label="'+(a.length>1?'Sonraki ölçü':'Temizle')+'"':k==='ok'?' class="ok" aria-label="Tamam"':'')+'>'+(k==='ileri'?(a.length>1?ik('<path d="M5 12h13M13 6l6 6-6 6"/>',22):'C'):k==='ok'?ik('<path d="M5 12.500l4.500 4.500L19 7"/>',24):k)+'</button>'}).join('')+'</div>';
  P.innerHTML=h;var al=E.getBoundingClientRect().bottom-$i('esT').getBoundingClientRect().bottom;P.classList.toggle('tam',PM!=='bar');P.style.bottom=PM==='bar'?al+'px':'0';P.style.minHeight=PM==='bar'?'':al+'px';
  var on=P.querySelector('.esA .on');if(on)try{var ka=on.parentNode;ka.scrollLeft=Math.max(0,on.offsetLeft-ka.offsetLeft-60)}catch(x){}}
/* ---- gerçek ölçü: yazılan ilk ölçü ölçeği belirler (K.ol = çizim birimi / cm), sonrakiler çizimi canlı boyutlandırır ---- */
var BZ=null,CEL=0;
function sayiCm(v){v=parseFloat(String(v||'').replace(',','.'));return v>0?v:0}
function boyu(e,f){if(e.t==='k'){var a=eks(e,f);return a?e[a]:0}if(e.t==='o')return uz(e.a,e.b);if(e.t==='c'){var k=kenarlar(e)[f];return k?uz(k[0],k[1]):0}return 0}
function olcek(e,f){var r=0,var_=false;K.el.forEach(function(q){alanlar(q).forEach(function(a){if(q===e&&a[0]===f)return;var c=sayiCm(oku(q,a[0])),b=c&&boyu(q,a[0]);if(b>0){var_=true;if(!r)r=b/c}})});if(!var_)return 0;return K.ol||(K.ol=r)}
function degiyor(e,x0,y0,x1,y1){var t=2.5;return koseler(e).some(function(p){return p[0]>=x0-t&&p[0]<=x1+t&&p[1]>=y0-t&&p[1]<=y1+t})}
function kay(e,dx,dy){tasi(e,JSON.parse(JSON.stringify(e)),dx,dy)}
function uygula(e,f,v){CEL=0;var c=sayiCm(v),o,b;if(e.t==='k'&&!eks(e,f)){if(f!=='dr')return;o=K.ol||olcek(e,f);if(c&&o)e.dp=r1(Math.max(4,c*o*.36));else delete e.dp;return}
  if(!c)return;b=boyu(e,f);if(!(b>0))return;o=olcek(e,f);if(!o){K.ol=b/c;K.el.forEach(function(q){if(q.t==='k'&&q.dr)q.dp=r1(Math.max(4,sayiCm(q.dr)*K.ol*.36))});return}
  var y=c*o,d=y-b;if(Math.abs(d)<.05)return;
  if(e.t==='k'){dolapBoy(e,eks(e,f)==='w'?0:1,y,d,f);return}
  if(e.t==='o'){var bag=K.el.some(function(q){return q!==e&&(degiyor(q,e.b[0],e.b[1],e.b[0],e.b[1])||kenarlar(q).some(function(z){return uz(e.b,noktaSeg(e.b,z[0],z[1]))<1.5}))});if(!bag)e.b=[r1(e.a[0]+(e.b[0]-e.a[0])*y/b),r1(e.a[1]+(e.b[1]-e.a[1])*y/b)];return}
  var p=e.p,n=p.length,j=+f,q=kenarlar(e),u=[(q[j][1][0]-q[j][0][0])/b,(q[j][1][1]-q[j][0][1])/b],M={},i,m=-1,es=q.map(function(z){return [z[0].slice(),z[1].slice()]});
  if(!e.k)for(i=j+1;i<n;i++)M[i]=1;
  else{/* kapalı şekil: karşı yöndeki ölçüsüz kenar da birlikte uzar */for(i=1;i<n;i++){var t=(j+i)%n,z=q[t],l=uz(z[0],z[1])||1;if(((z[1][0]-z[0][0])*u[0]+(z[1][1]-z[0][1])*u[1])/l<-.98&&!sayiCm(oku(e,t))&&l+d>3){m=t;break}}
    if(m<0){if(q.some(function(z,t){var l=uz(z[0],z[1])||1;return t!==j&&((z[1][0]-z[0][0])*u[0]+(z[1][1]-z[0][1])*u[1])/l<-.98})||oku(e,(j+1)%n)){CEL=1;return}M[(j+1)%n]=1}else for(i=1;i<n;i++){t=(j+i)%n;M[t]=1;if(t===m)break}}
  var dx=u[0]*d,dy=u[1]*d,yer=function(s,sabit){return es.some(function(z,t){var a=!!M[t],b_=!!M[(t+1)%n];if(sabit?a||b_:!(a&&b_))return false;return kenarlar(s).some(function(g){return uz(g[0],noktaSeg(g[0],z[0],z[1]))<2.5||uz(g[1],noktaSeg(g[1],z[0],z[1]))<2.5||uz(z[0],noktaSeg(z[0],g[0],g[1]))<2.5})})},G=[];
  K.el.forEach(function(s){if(s===e||s.t==='s'||s.t==='y')return;if(s.t==='o'){['a','b'].forEach(function(k){for(var i in M)if(uz(s[k],p[i])<2)G.push([s,k])});return}if(yer(s)&&!yer(s,1))G.push([s])});
  e.p=p.map(function(z,i){return M[i]?[r1(z[0]+dx),r1(z[1]+dy)]:z});G.forEach(function(g){if(g[1])g[0][g[1]]=[r1(g[0][g[1]][0]+dx),r1(g[0][g[1]][1]+dy)];else kay(g[0],dx,dy)})}
/* dolap: duvara değen yan sabit kalır (yoksa sol ve alt); bitişik dolaplar birlikte kayar */
function dolapBoy(e,x,y,d,f){var P=x?'y':'x',B=x?'h':'w',Q=x?'x':'y',D=x?'w':'h',a=e[P],b=a+e[B],q0=e[Q],q1=q0+e[D],du=function(v){return K.el.some(function(q){return q.t==='c'&&kenarlar(q).some(function(z){return Math.abs(z[0][x]-v)<2.5&&Math.abs(z[1][x]-v)<2.5&&Math.max(z[0][1-x],z[1][1-x])>q0+1&&Math.min(z[0][1-x],z[1][1-x])<q1-1})})},A0=du(a),B0=du(b),ters_=ust_(e)?(f==='dr'?e.yn===1||e.yn===2:B0&&!A0):x?!(A0&&!B0):B0&&!A0;
  var iz=[e],sira_=[e],yon_=ters_?-1:1;while(sira_.length){var s=sira_.shift(),k=ters_?s[P]:s[P]+s[B];K.el.forEach(function(q){if(q.t!=='k'||iz.indexOf(q)>=0)return;if(Math.abs((ters_?q[P]+q[B]:q[P])-k)<2.5&&q[Q]<s[Q]+s[D]-1&&q[Q]+q[D]>s[Q]+1){iz.push(q);sira_.push(q)}})}
  iz.slice(1).forEach(function(q){q[P]=r1(q[P]+d*yon_)});if(ters_)e[P]=r1(e[P]-d);e[B]=r1(y)}
function gorunum(kucukse){var b=sinir(K.el,1/V.s),h=H-ortu(),x0=b[0]*V.s+V.x,x1=b[2]*V.s+V.x,y0=b[1]*V.s+V.y,y1=b[3]*V.s+V.y;if(x0<30||x1>W-50||y0<34||y1>h-34||(kucukse&&(x1-x0)<W*.35&&(y1-y0)<h*.35))sigdir()}
function deger(v){var e=sec&&K.el[sec.i];if(!e||sec.f==null||!alanlar(e).length)return false;if(taze){an();BZ=JSON.stringify(K.el)}taze=false;K.el=JSON.parse(BZ);e=K.el[sec.i];koy(e,sec.f,v);uygula(e,sec.f,v);yaz();panel();gorunum();ciz();return true}
function sonraki(){celiski();var e=sec&&K.el[sec.i];if(!e)return;var a=alanlar(e);if(!a.length)return;var i=a.findIndex(function(q){return q[0]===sec.f});sec.f=a[(i+1)%a.length][0];PM='tus';taze=true;panel();ciz1();gorun()}
function tus(k){var e=sec&&K.el[sec.i];if(!e)return;var v=oku(e,sec.f);if(k==='ok'){var ys_=!taze;secBirak();if(ys_&&K.ol)gorunum(1);return}if(k==='ileri'){if(alanlar(e).length>1)sonraki();else deger('');return}
  if(k==='⌫')v=taze?'':v.slice(0,-1);else{if(taze)v='';if(k===','&&(!v||/,/.test(v)))return;if(v.length>6)return;v+=k}deger(v)}
function say(k,d){var e=sec&&K.el[sec.i];if(!e||e.t!=='k')return;var n=Math.max(0,Math.min(k==='kap'?6:8,(e[k]||0)+d));if(n===(e[k]||0))return;an();if(n)e[k]=n;else delete e[k];taze=true;yaz();panel();ciz()}
function yaziSor(i,p){var e=i!=null?K.el[i]:null;kutuSor({baslik:e?'Yazıyı düzenle':'Yazı ekle',deger:e?e.s:'',tamam:e?'Kaydet':'Ekle'},function(v){v=String(v||'').trim();if(!v&&!e)return;an();if(e){if(v)e.s=v;else K.el.splice(i,1)}else K.el.push({t:'y',x:r1(p[0]),y:r1(p[1]-9/V.s),s:v});yaz();tazele()})}
function silSec(){if(!sec)return false;an();K.el.splice(sec.i,1);sec=null;yaz();tazele();return true}
function orta(){return [(W/2-24-V.x)/V.s,((H-ortu())/2-V.y)/V.s]}
function hazir(n){var c=orta(),w=Math.min(W*.62,340)/V.s,h=Math.min(H*.4,240)/V.s,x=c[0]-w/2,y=c[1]-h/2,q=function(p,d){return {t:'c',d:d,k:0,o:{},p:p.map(function(z){return [r1(x+z[0]*w),r1(y+z[1]*h)]})}};an();
  if(n==='oda')[[[.5,0],[.5,.6]],[[0,1],[.5,.6],[1,1]],[[0,-.3],[.5,0],[1,-.3]]].forEach(function(p){K.el.push(q(p,0))});
  else K.el.push(q({'düz':[[0,.4],[1,.4]],'köşe':[[0,1],[0,0],[1,0]],'dişli':[[0,1],[0,0],[.55,0],[.55,.28],[.78,.28],[.78,0],[1,0]],'niş':[[0,.45],[.25,.45],[.25,.1],[.75,.1],[.75,.45],[1,.45]]}[n],1));yaz();tazele();ipucu()}

/* ---- çıktı: tek sayfa, başlık + çizim + not ---- */
function satirla(g,t,w){var r=[];String(t||'').split('\n').forEach(function(p){var s='';p.split(/\s+/).forEach(function(k){while(g.measureText(k).width>w&&k.length>1){var n=k.length;while(n>1&&g.measureText(k.slice(0,n)).width>w)n--;if(s){r.push(s);s=''}r.push(k.slice(0,n));k=k.slice(n)}var y=s?s+' '+k:k;if(g.measureText(y).width>w&&s){r.push(s);s=k}else s=y});r.push(s)});return r}
function sayfa(k){var b=k.el.length?sinir(k.el,1):[0,0,100,60],yat=(b[2]-b[0])>(b[3]-b[1])*1.25&&String(k.not||'').length<400,w=yat?1754:1240,h=yat?1240:1754,c=document.createElement('canvas'),g=c.getContext('2d'),M=60;
  g.font='500 30px "IBM Plex Sans",sans-serif';var nt=String(k.not||'').trim(),N=nt?satirla(g,nt,w-2*M-48):[],nh=N.length?N.length*42+92:0,ust=150,alt=70;if(k.el.length)h=Math.max(h,ust+alt+nh+640);else h=Math.max(h,ust+alt+nh);
  c.width=w;c.height=h;g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#1b1f24';g.textBaseline='alphabetic';g.textAlign='left';
  g.font='700 42px "Barlow Semi Condensed",sans-serif';g.fillText(S.dosya||'Adsız',M,80,w-430);g.font='500 24px "IBM Plex Sans",sans-serif';g.fillStyle='#5a616b';g.fillText(k.ad+' · '+new Date(k.t||Date.now()).toLocaleDateString('tr-TR'),M,116,w-430);try{logoKoy(g,w-M,34,88,true)}catch(x){}
  g.strokeStyle='#1b1f24';g.lineWidth=2;g.beginPath();g.moveTo(M,ust-10);g.lineTo(w-M,ust-10);g.stroke();
  if(k.el.length){var ax=M+20,ay=ust+20,aw=w-2*M-40,ah=h-ust-alt-nh-40,O=1.75,P=52*O,s=Math.min((aw-2*P)/Math.max(30,b[2]-b[0]),(ah-2*P)/Math.max(30,b[3]-b[1]),6);b=sinir(k.el,O/s);s=Math.min((aw-2*P)/Math.max(30,b[2]-b[0]),(ah-2*P)/Math.max(30,b[3]-b[1]),6);
    g.save();g.translate(ax+aw/2-(b[0]+b[2])/2*s,ay+ah/2-(b[1]+b[3])/2*s);g.scale(s,s);var et=ET;sahne(g,k.el,O/s,null,'#1b1f24');ET=et;g.restore()}
  if(N.length){var y=h-alt-nh+10;g.strokeStyle='#9aa1aa';g.lineWidth=2;g.beginPath();if(g.roundRect)g.roundRect(M,y,w-2*M,nh-20,14);else g.rect(M,y,w-2*M,nh-20);g.stroke();g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#1b1f24';g.font='700 26px "Barlow Semi Condensed",sans-serif';g.fillText('NOTLAR',M+24,y+40);g.font='500 30px "IBM Plex Sans",sans-serif';N.forEach(function(t,i){g.fillText(t,M+24,y+82+i*42)})}
  g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#5a616b';g.font='500 21px "IBM Plex Sans",sans-serif';g.fillText('Ölçüler cm · ölçüsü yazılmayan kısımlar yaklaşıktır',M,h-32);DES={};return c}
async function fontlar(){try{await document.fonts.load('700 38px "Barlow Semi Condensed"');await document.fonts.load('600 20px "IBM Plex Mono"');await document.fonts.load('600 20px "IBM Plex Sans"');await logoHazir()}catch(x){}}
function dosyaAdi(){return adTemiz((S.dosya||'Adsız')+' - '+K.ad)||'Eskiz'}
async function paylas(){if(!dolu(K)){toast('Önce çizim yapın');return}secBirak();await fontlar();var j;try{j=sayfa(K).toDataURL('image/jpeg',.93)}catch(x){toast('Görsel hazırlanamadı');return}
  var ad=dosyaAdi(),P=window.APK?window.Capacitor.Plugins:null;try{if(P&&P.Share&&P.Filesystem){var w=await P.Filesystem.writeFile({path:ad+'.jpg',data:j.split(',')[1],directory:'CACHE'});await P.Share.share({title:ad,files:[w.uri],dialogTitle:'Çizimi gönder'});return}
    var b=atob(j.split(',')[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);var f=new File([u],ad+'.jpg',{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:ad});return}
    var a=document.createElement('a');a.href=j;a.download=ad+'.jpg';document.body.appendChild(a);a.click();a.remove();toast('Görsel indirildi')}catch(x){if(!/cancel|abort/i.test(String(x&&(x.name+x.message))))toast('Çizim paylaşılamadı')}}
async function pdf(){if(!dolu(K)){toast('Önce çizim yapın');return}secBirak();await fontlar();try{pdfGoster([sayfa(K).toDataURL('image/jpeg',.93)],dosyaAdi())}catch(x){toast('PDF hazırlanamadı')}}
function kucuk(k){var c=document.createElement('canvas'),g=c.getContext('2d'),w=184,h=128;c.width=w;c.height=h;g.fillStyle='#fff';g.fillRect(0,0,w,h);if(k.el.length){var b=sinir(k.el,1),s=Math.min((w-44)/Math.max(30,b[2]-b[0]),(h-44)/Math.max(30,b[3]-b[1]),3);g.translate(w/2-(b[0]+b[2])/2*s,h/2-(b[1]+b[3])/2*s);g.scale(s,s);var et=ET;try{sahne(g,k.el,.8/s,null,'#1b1f24')}catch(x){}ET=et;DES={}}return c.toDataURL()}

/* ---- ekran ---- */
function stil(){if($i('esSt'))return;var s=document.createElement('style');s.id='esSt';s.textContent=
'#esk{position:fixed;inset:0;z-index:8900;background:var(--bg);color:var(--yazi);display:flex;flex-direction:column;overflow:hidden;user-select:none;-webkit-user-select:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}#esk button{font:inherit;color:var(--yazi);background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;padding:0;min-width:0;display:flex;align-items:center;justify-content:center;touch-action:manipulation}#esk svg{flex:none}'
+'#esk .esU{display:flex;gap:6px;align-items:center;padding:8px 10px;flex:none}#esk .esU button{height:40px;width:40px;color:var(--lazer);flex:none}#esk #esAd{flex:1 1 0;width:auto;justify-content:flex-start;text-align:left;border:0;background:none;color:var(--yazi);display:block;overflow:hidden}#esAd b,#esAd small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#esAd b{font:700 18px/1.15 var(--font-baslik)}#esAd small{font-size:12px;color:var(--soluk)}#esk .esU #esPay{width:auto;padding:0 14px;gap:6px;background:var(--grad,var(--lazer));color:#fff;border-color:transparent;font-weight:600}'
+'#esT{flex:1 1 0;min-height:0;position:relative;background:#fff;border-top:1px solid var(--cizgi);border-bottom:1px solid var(--cizgi);overflow:hidden}#esC{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#esk .esV{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}#esk .esV button{width:38px;height:38px;color:var(--lazer);box-shadow:0 1px 4px rgba(0,0,0,.12)}#esk .esV button:disabled{opacity:.4}'
+'#esBos{position:absolute;left:8px;right:8px;bottom:8px;text-align:center;color:#5a616b;font-size:13px;pointer-events:none}#esBos p{margin:0 0 8px}#esBos div{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}#esk #esBos button{pointer-events:auto;height:58px;flex-direction:column;gap:3px;font-size:11px;line-height:1.1;color:#1b1f24;background:#fff;border-color:#d9dce1}#esBos svg{color:var(--lazer)}#esk #esPay svg{color:#fff;stroke:#fff!important}'
+'#esP{position:absolute;left:0;right:0;bottom:0;background:var(--kart);border-radius:16px 16px 0 0;box-shadow:0 -4px 18px rgba(0,0,0,.14);display:none;padding:7px 10px}#esk.sc #esP{display:block}#esP.tam{padding-bottom:calc(10px + env(safe-area-inset-bottom));box-sizing:border-box;border-top:1px solid var(--cizgi)}#esk .esI.on{border:2px solid var(--lazer);background:var(--lazer-acik)}#esk .esI.on svg{stroke:var(--lazer)!important}#esk .esI b{font-size:14px;color:var(--yazi)}#esk .esR .esI{height:42px}#esk .esB{display:flex;gap:6px;align-items:stretch}#esk .esA{flex:1 1 0;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}#esk .esA::-webkit-scrollbar{display:none}#esk .esA.kay button{flex:1 0 auto;padding:2px 10px}#esk .esA button{flex:1 1 0;flex-direction:column;min-height:42px;padding:2px 3px;font-size:11.5px;line-height:1.2}#esk .esA button b{font:600 16px var(--font-sayi)}#esk .esA button.on{border:2px solid var(--lazer);background:var(--lazer-acik)}#esk .esY{align-self:center;font-weight:600}#esk .esI{width:38px;color:var(--lazer);flex:none}'
+'#esk .esR{display:flex;gap:6px;margin-top:6px}#esk .esS{flex:1 1 0;min-width:0;display:flex;align-items:center;border:1px solid var(--cizgi);border-radius:10px;overflow:hidden}#esk .esS button{border:0;border-radius:0;width:27px;height:40px;font-size:18px;color:var(--lazer);flex:none}#esk .esS span{flex:1;min-width:0;text-align:center;font-size:10.5px;letter-spacing:-.02em;line-height:1.15;white-space:nowrap}#esk .esS:nth-child(2){flex-grow:1.35}#esk .esS span b{display:block;font:600 15px var(--font-sayi)}#esk .es3{width:42px;height:42px;font-weight:700;flex:none}#esk .es3.g{flex:1 1 0;font-weight:600;font-size:14px}#esk .es3.on{border:2px solid var(--lazer);background:var(--lazer-acik)}'
+'#esk .esK{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:6px}#esk .esK button{height:46px;font:600 20px var(--font-sayi)}#esk .esK .il{color:var(--lazer)}#esk .esK .ok{background:var(--grad,var(--lazer));color:#fff;border-color:transparent}#esk .esK .ok svg{stroke:#fff!important}#esk .esK button.bas,#esk .esK button:active{background:var(--grad,var(--lazer));color:#fff!important;border-color:transparent}'
+'#esk #esN{margin:8px 10px 0;min-height:40px;padding:0 12px;gap:8px;justify-content:flex-start;flex:none}#esN svg{color:var(--lazer)}#esN span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#esN.bos span{color:var(--soluk)}#esk .esAr{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;padding:8px 6px;flex:none}#esk .esAr button{flex-direction:column;gap:2px;height:52px;font-size:11px;border-color:transparent;background:none}#esk .esAr svg{color:var(--lazer)}#esk .esAr button.on{background:var(--grad,var(--lazer));color:#fff}#esk .esAr button.on svg{color:#fff}'
+'.esL{display:flex;gap:8px;overflow-x:auto;flex:none;padding-bottom:2px;scrollbar-width:none}.esL::-webkit-scrollbar{display:none}.esL>div{position:relative;flex:0 0 112px}.esL .esO{width:112px;padding:0;border:1px solid var(--cizgi);border-radius:10px;overflow:hidden;background:var(--kart);color:var(--yazi);display:block;text-align:left}.esL img{display:block;width:100%;height:64px;object-fit:contain;background:#fff;border-bottom:1px solid var(--cizgi)}.esL span{display:block;padding:0 36px 0 7px;line-height:34px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.esL .esX{position:absolute;right:1px;bottom:1px;width:32px;height:32px;padding:0;border-radius:9px;border:0;background:none;color:var(--lazer);display:flex;align-items:center;justify-content:center}#notEkran #notCiz{display:flex;align-items:center;gap:6px;color:var(--lazer);padding:9px 12px}.gEsk{margin-bottom:12px}.gEsk .gUst{margin-bottom:6px}';document.head.appendChild(s)}
function kur(){stil();E=document.createElement('div');E.id='esk';E.innerHTML='<div class="esU"><button id="esAd" data-e="ad" aria-label="Çizim adını değiştir"><b></b><small></small></button><button class="mikBtn" aria-label="Sesli komut">'+ik(IK.mik)+'</button><button id="esPay" data-e="pay">'+ik(IK.pay,18)+'Paylaş</button><button data-e="kapat" aria-label="Çizimi kapat">'+ik(IK.x)+'</button></div>'
  +'<div id="esT"><canvas id="esC"></canvas><div id="esBos"><p>Parmakla ya da kalemle çiz, çizgi kendiliğinden düzelir. Hazır başlangıç:</p><div>'+HZ.map(function(z){return '<button data-e="hz" data-n="'+z[0]+'">'+ik(z[2])+z[1]+'</button>'}).join('')+'</div></div><div class="esV"><button data-e="ger" aria-label="Geri al">'+ik(IK.ger)+'</button><button data-e="ile" aria-label="İleri al">'+ik(IK.ile)+'</button><button data-e="sig" aria-label="Ekrana sığdır">'+ik(IK.sig)+'</button><button data-e="pdf" aria-label="PDF">'+ik(IK.pdf)+'</button><button data-e="tem" aria-label="Çizimi temizle">'+ik(IK.cop)+'</button></div></div>'
  +'<button id="esN" data-e="not">'+ik(IK.kal,18)+'<span></span></button><div class="esAr">'+AR.map(function(a){return '<button data-e="arac" data-a="'+a[0]+'">'+ik(a[2],22)+a[1]+'</button>'}).join('')+'</div><div id="esP"></div>';
  document.body.appendChild(E);C=$i('esC');G=C.getContext('2d');C.addEventListener('pointerdown',pd);C.addEventListener('pointermove',pm);C.addEventListener('pointerup',pu);C.addEventListener('pointercancel',pu);
  E.addEventListener('click',tikla);E.addEventListener('pointerdown',function(e){var b=e.target.closest&&e.target.closest('.esK button');if(b){b.classList.add('bas')}});
  if(window.ResizeObserver)new ResizeObserver(boyut).observe($i('esT'));else window.addEventListener('resize',boyut);try{SES.sync()}catch(x){}}
function arac(a){T=a;E.querySelectorAll('.esAr button').forEach(function(b){b.classList.toggle('on',b.dataset.a===a)})}
function tazele(){if(!E)return;$i('esAd').querySelector('b').textContent=K.ad;$i('esAd').querySelector('small').textContent=(S.dosya||'Adsız')+' · ölçüler cm';var n=$i('esN'),t=String(K.not||'').trim();n.classList.toggle('bos',!t);n.querySelector('span').textContent=t||'Not ekle';panel();arac(T);E.querySelector('[data-e=ger]').disabled=!GE.length;E.querySelector('[data-e=ile]').disabled=!IL.length;ciz()}
function notYaz(){notAc('Çizim notu',K.not,function(v){if(!K||K.not===v)return;K.not=v;yaz();tazele()})}
function adDegis(){kutuSor({baslik:'Çizim adı',deger:K.ad,tamam:'Kaydet'},function(v){v=String(v||'').trim();if(v){K.ad=v.slice(0,60);yaz();tazele()}})}
function temizle(){if(!K.el.length)return;an();K.el=[];sec=null;yaz();tazele();toast('Temizlendi · geri alabilirsin')}
function tikla(ev){var t=ev.target.closest('button');if(t&&t.classList.contains('mikBtn'))return;ev.stopPropagation();if(!t)return;var d=t.dataset,e=sec&&K.el[sec.i];
  if(d.t){tus(d.t);var y=E.querySelector('.esK [data-t="'+d.t+'"]');if(y){y.classList.add('bas');setTimeout(function(){y.classList.remove('bas')},140)}dugme();return}
  switch(d.e){case 'arac':if(sec)secBirak();arac(d.a);break;case 'ger':geriAl();break;case 'ile':ileriAl();break;case 'sig':sigdir();break;case 'pdf':pdf();break;case 'pay':paylas();break;case 'kapat':A.kapat();return;case 'ad':adDegis();break;case 'not':notYaz();break;case 'tem':temizle();break;case 'hz':hazir(d.n);break;
    case 'alan':sec.f=/^\d+$/.test(d.f)?+d.f:d.f;PM='tus';taze=true;panel();ciz1();gorun();break;case 'ek':PM=PM==='ek'?'bar':'ek';taze=true;panel();ciz1();gorun();break;case 'gor':gorDegis(e.b3==null?2:e.b3===2?0:3);break;case 'gv':gorDegis(+d.v);break;case 'don':dondur();break;case 'esil':silSec();break;case 'birak':secBirak();break;case 'az':say(d.k,-1);break;case 'cok':say(d.k,1);break;
    case 'tur':an();e.d=e.d?0:1;taze=true;yaz();panel();ciz();break;
    case 'yonc':an();if(e.ty)delete e.ty;else e.ty=1;taze=true;yaz();panel();ciz();break;case 'dlp':dolabaCevir();break;case 'yduz':yaziSor(sec.i);break;case 'yk-':case 'yk+':an();e.b=Math.max(10,Math.min(48,(e.b||16)+(d.e==='yk+'?3:-3)));yaz();ciz();break}
  dugme()}
function dugme(){if(!E)return;E.querySelector('[data-e=ger]').disabled=!GE.length;E.querySelector('[data-e=ile]').disabled=!IL.length}
function dolabaCevir(){var e=sec&&K.el[sec.i];if(!e||!dortgen(e))return false;an();var b=kutu(e,1),y=Math.abs(e.p[0][1]-e.p[1][1])<.6,n={t:'k',x:b[0],y:b[1],w:r1(b[2]-b[0]),h:r1(b[3]-b[1]),kap:b[2]-b[0]>70?2:1},g=e.o[y?0:1]||e.o[y?2:3],h=e.o[y?1:0]||e.o[y?3:2];if(g)n.g=g;if(h)n.yk=h;K.el[sec.i]=n;yaz();secYap({i:sec.i,f:'g'});return true}
/* id verilirse kayıtlı çizim, verilmezse yeni */
A.ac=function(id,ad){if(E)A.kapat(true);var l=L(),k=id&&l.filter(function(q){return q.id===id})[0];if(!k){var n=l.length+1;while(l.some(function(q){return q.ad==='Çizim '+n}))n++;k={id:'e'+Date.now().toString(36),ad:ad||'Çizim '+n,t:Date.now(),not:'',el:[]}}
  K=k;GE=[];IL=[];sec=null;cur=null;tut=null;kis=null;PT={};T='kalem';V={x:0,y:0,s:1};kur();boyut();if(K.el.length)sigdir();tazele();document.fonts&&document.fonts.load('600 16px "IBM Plex Mono"').then(ciz,function(){})};
A.kapat=function(sus){if(!E)return;if(dolu(K))yaz();E.remove();E=C=G=null;K=null;sec=null;if(!sus)render()};
A.acik=function(){return !!E};
A.geri=function(){if(sec)secBirak();else A.kapat()};
A.sayfa=function(k){return sayfa(k)};
/* dışarıdan gelen dosya: yalnız bilinen alanlar, sınırlı sayılar */
A.temiz=function(l){if(!Array.isArray(l))return [];var s=function(v){v=+v;return isFinite(v)?Math.max(-1e5,Math.min(1e5,v)):0},m=function(v,n){return String(v==null?'':v).slice(0,n||12)},nk=function(q){return [s(q&&q[0]),s(q&&q[1])]},az=function(v){return Math.max(0,Math.min(8,Math.round(s(v))))};
  return l.slice(0,200).map(function(k,i){if(!k||!Array.isArray(k.el))return null;return {id:'e'+Date.now().toString(36)+'_'+i,ad:m(k.ad,60)||'Çizim '+(i+1),t:s2(k.t),not:m(k.not,5000),ol:s(k.ol)>0?s(k.ol):undefined,gor:k.gor===0||k.gor===2?k.gor:undefined,el:k.el.slice(0,2000).map(function(e){if(!e)return null;
    if((e.t==='c'||e.t==='s')&&Array.isArray(e.p)&&e.p.length>1){var y={t:e.t,p:e.p.slice(0,3000).map(nk)};if(e.t==='c'){y.d=e.d?1:0;y.k=e.k?1:0;if(e.ty)y.ty=1;y.o={};Object.keys(e.o||{}).forEach(function(j){if(/^\d+$/.test(j))y.o[j]=m(e.o[j])})}return y}
    if(e.t==='k'){var d={t:'k',x:s(e.x),y:s(e.y),w:Math.max(5,s(e.w)),h:Math.max(5,s(e.h))};['kap','cek','raf'].forEach(function(j){if(az(e[j]))d[j]=az(e[j])});['g','yk','dr'].forEach(function(j){if(e[j])d[j]=m(e[j])});if(e.b3===0||e.b3===2)d.b3=e.b3;if(d.b3===2){d.yn=az(e.yn)%4;if(s(e.fh)>0)d.fh=s(e.fh)}if(s(e.dp)>0)d.dp=s(e.dp);return d}
    if(e.t==='o'&&e.a&&e.b)return {t:'o',a:nk(e.a),b:nk(e.b),v:m(e.v)};
    if(e.t==='y')return {t:'y',x:s(e.x),y:s(e.y),s:m(e.s,500),b:Math.max(10,Math.min(48,s(e.b)||16))};return null}).filter(Boolean)}}).filter(function(k){return k&&dolu(k)})};
function s2(t){t=+t;return isFinite(t)&&t>0?t:Date.now()}

/* ---- Notlar ekranı ve ana sayfa ---- */
function serit(l){return '<div class="esL">'+l.slice().sort(function(a,b){return b.t-a.t}).map(function(k){return '<div><button type="button" class="esO" data-eskac="'+kapiQ(k.id)+'"><img src="'+kucuk(k)+'" alt=""><span>'+kapiQ(k.ad)+'</span></button><button type="button" class="esX" data-esksil="'+kapiQ(k.id)+'" aria-label="'+kapiQ(k.ad)+' sil">'+ik(IK.cop,16)+'</button></div>'}).join('')+'</div>'}
A.notEk=function(e){if(E)return;stil();var b=document.createElement('button');b.type='button';b.className='btn';b.id='notCiz';b.innerHTML=ik(IK.kal,18)+'Çiz';b.onclick=function(){notKapat();A.ac()};e.querySelector('.notUst').insertBefore(b,e.querySelector('#notTamam'));if(L().length)e.insertAdjacentHTML('beforeend',serit(L()))};
A.anaHtml=function(){var l=L();if(!l.length)return '';stil();return '<div class="gEsk"><div class="kart"><div class="gUst">Çizimler</div>'+serit(l)+'</div></div>'};
A.sil=function(id){var l=L(),k=l.filter(function(q){return q.id===id})[0];if(!k)return;kutuSor({baslik:'Çizim silinsin mi?',metin:k.ad,tamam:'Sil'},function(){var f=DB.d[DB.a],i=l.indexOf(k);if(i>=0)l.splice(i,1);if(!l.length)delete f.eskiz;kaydet();var n=$i('notEkran');if(n){var s=n.querySelector('.esL');if(s)s.remove();if(L().length)n.insertAdjacentHTML('beforeend',serit(L()))}render()})};
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-eskac],[data-esksil]');if(!t)return;if(t.dataset.esksil){A.sil(t.dataset.esksil);return}if($i('notEkran'))notKapat();A.ac(t.dataset.eskac)});

/* ---- ses ---- */
var SAY={bir:1,tek:1,iki:2,'çift':2,'üç':3,'dört':4,'beş':5,'altı':6,yedi:7,sekiz:8};
function dolapSec(){var e=sec&&K.el[sec.i];if(e&&e.t==='k')return e;for(var i=K.el.length-1;i>=0;i--)if(K.el[i].t==='k'){secYap({i:i,f:'g'});return K.el[i]}return null}
A.ses=function(s,ham){var m,R=function(r){return m=s.match(r)},n;ham=String(ham||s);
  if(R(/^(kapat|çizimi kapat|ekranı kapat|geri dön|çık|bitir)$/)){A.kapat();return true}
  if(R(/^geri al$/)){geriAl();return true}if(R(/^(ileri|ileri al|yinele)$/)){ileriAl();return true}
  if(R(/^(paylaş|gönder|çizimi (gönder|paylaş)|whatsapp(tan|la)? (gönder|paylaş))$/)){paylas();return true}if(R(/^pdf( aç| yap)?$/)){pdf();return true}
  if(R(/^(sığdır|ekrana sığdır|tamamını göster)$/)){sigdir();return true}if(R(/^(yakınlaştır|uzaklaştır)$/)){var z=m[1]==='yakınlaştır'?1.3:1/1.3,c=[W/2,H/2];V.x=c[0]-(c[0]-V.x)*z;V.y=c[1]-(c[1]-V.y)*z;V.s*=z;ciz();return true}
  if(R(/^(temizle|çizimi temizle|hepsini sil)$/)){temizle();return true}if(R(/^(sil|seçileni sil|bunu sil)$/)){if(!silSec())toast('Önce silinecek parçayı seçin');return true}
  if(R(/^yeni çizim$/)){A.ac();return true}
  if(R(/^(düz|köşe|dişli|niş|nişli) duvar( ekle| çiz)?$/)){hazir(m[1]==='nişli'?'niş':m[1]);return true}if(R(/^(3b|üç b|üç boyutlu)? ?oda köşesi( ekle| çiz)?$/)){hazir('oda');return true}
  if(R(/^dolap (ekle|koy)$/)){var o=orta(),w=120/V.s,h=100/V.s;an();K.el.push({t:'k',x:r1(o[0]-w/2),y:r1(o[1]-h/2),w:r1(w),h:r1(h),kap:2});yaz();secYap({i:K.el.length-1,f:'g'},'bar');if(K.gor===0||K.gor===2)gorDegis(K.gor);return true}
  if(R(/^(kalem|serbest|duvar|dolap|ölçü|yazı|taşı|silgi)( aracı| kalem| çizgi| çiz)?$/)){if(sec)secBirak();arac({'ölçü':'olcu','yazı':'yazi','taşı':'tasi',silgi:'sil'}[m[1]]||m[1]);return true}
  if(R(/^(genişlik|en|yükseklik|boy|derinlik) (.+)$/)&&(n=sesSayi(m[2]))!=null){if(!dolapSec()){toast('Önce dolap çizin');return true}sec.f={'genişlik':'g',en:'g','yükseklik':'yk',boy:'yk',derinlik:'dr'}[m[1]];taze=true;deger(String(n).replace('.',','));return true}
  if(R(/^(\S+) (kapak|kapaklı|çekmece|çekmeceli|raf|raflı)$/)){n=m[1]==='sıfır'?0:SAY[m[1]]!=null?SAY[m[1]]:/^\d+$/.test(m[1])?+m[1]:null;var d=n!=null&&dolapSec();if(d){var k={k:'kap','ç':'cek',r:'raf'}[m[2].charAt(0)];say(k,n-(d[k]||0));return true}}
  if(R(/^kenar (\S+)$|^(\S+) kenar$/)){n=sesNo(m[1]||m[2]);var ce=sec&&K.el[sec.i]&&K.el[sec.i].t==='c'?sec.i:-1;if(ce<0)for(var i=K.el.length-1;i>=0;i--)if(K.el[i].t==='c'){ce=i;break}if(n&&ce>=0&&n<=kenarlar(K.el[ce]).length){secYap({i:ce,f:n-1});return true}toast('Bu kenar yok');return true}
  if(R(/^(sonraki|sonraki (ölçü|kenar))$/)){sonraki();return true}if(R(/^(tamam|seçimi (bırak|kapat))$/)){secBirak();return true}
  if(R(/^(sola|sağa|yukarı|aşağı)(?: (.+))?$/)&&sec){n=m[2]?sesSayi(m[2]):20;if(n!=null){var e=K.el[sec.i];an();tasi(e,JSON.parse(JSON.stringify(e)),m[1]==='sola'?-n:m[1]==='sağa'?n:0,m[1]==='yukarı'?-n:m[1]==='aşağı'?n:0);yaz();ciz();return true}}
  if(R(/^kalınlık yönü$|^kalınlığı çevir$/)){var ky=sec&&K.el[sec.i];if(!ky||!ky.d){toast('Önce duvarı seçin');return true}an();if(ky.ty)delete ky.ty;else ky.ty=1;yaz();ciz();return true}
  if(R(/^(?:dolabı? )?(3b|üç b|üç boyutlu|önden|ön|üstten|üst)(?: görünüş(?:ü)?| göster)?$/)){if(!dolapSec()){toast('Önce dolap çizin');return true}return gorDegis(/^ü(?:st)/.test(m[1])?2:/^ön/.test(m[1])?0:3)}
  if(R(/^(dolabı )?döndür$/)){dolapSec();if(!dondur())toast('Döndürmek için dolabı üstten görünüşe alın');return true}
  if(R(/^(dolap |duvar )?seçenekleri?(ni)?( aç)?$/)&&sec){PM='ek';panel();ciz();return true}
  if(R(/^dolaba çevir$/)){if(!dolabaCevir())toast('Önce kapalı bir dikdörtgen seçin');return true}
  if(R(/^yazı (ekle )?(.+)$/)){var p=orta(),yt=ham.replace(/^.*?yazı\s+(ekle\s+)?/i,'');an();K.el.push({t:'y',x:r1(p[0]-60/V.s),y:r1(p[1]),s:yt});yaz();tazele();return true}
  if(R(/^not (ekle )?(.+)$/)){var t=ham.replace(/^.*?not\s+(ekle\s+)?/i,'');K.not=(K.not?K.not+'\n':'')+t.charAt(0).toLocaleUpperCase('tr-TR')+t.slice(1);yaz();tazele();toast('Not eklendi');return true}
  if(R(/^not( ekle| aç)?$/)){notYaz();return true}
  if(R(/^(?:çizim adı|adı) (.+)$/)){K.ad=ham.replace(/^.*?adı\s+/i,'').slice(0,60);yaz();tazele();return true}
  n=sesSayi(s);if(n!=null&&sec){taze=true;if(deger(String(n).replace('.',','))){taze=true;return true}}
  return false};
})();
