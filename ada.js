/* ARMODE Ölçü – Ada mutfak: duvara bağlı olmayan, odanın ortasında duran mutfak adası.
   Kayıt: oda.ada=[{w:hizalandığı duvar, u:duvar boyunca orta (mm), v:duvardan orta (mm), r:0-3 (90° dönüş; 0 ön yüz w duvarına bakar),
   gen:tezgah boyu, der:tezgah derinliği, yuk:gövde yüksekliği, arka:'panel'|'dolap'|'bar', ust:'bos'|'evye'|'ocak', mod:[{mt,gen}], modA:[...]}]
   Çizimde ada, görünmez duvarlara (3000+) dizilmiş modüllere açılır; modüllerin katı gövdesi yine armode3d.js'te kurulur. */
(function(){
'use strict';
var A={},E=null,EL=null,ALAN='',YZ='',MI=-1,MYUZ='mod',SR=null,T=18,CIK=28;
var TIP=[['kap2','2 kapaklı'],['tek','Tek kapaklı'],['cek2','2 çekmeceli'],['cek3','3 çekmeceli'],['cek4','4 çekmeceli'],['firin','Fırın'],['bulasiky','Bulaşık'],['evyed','Evye dolabı']];
var ARKA=[['panel','Düz panel'],['dolap','Dolaplı'],['bar','Bar oturmalı']],UST=[['bos','Boş'],['evye','Evye'],['ocak','Ocak']];
var IK={don:'<path d="M20 11a8 8 0 1 0-2.300 6"/><path d="M20 5v6h-6"/>',ort:'<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',sil:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',ger:'<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4"/>'};
function ik(k){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IK[k]+'</svg>'}
function tipAd(k){return (TIP.filter(function(q){return q[0]===k})[0]||['','Modül'])[1]}

/* ---- geometri: duvar çerçevesi modüllerinkiyle aynı (soldan sağa u, odaya doğru n) ---- */
function duvar(o,w){var P=poly(o);if(!P)return null;var n=P.length,ac=!!o.acik,nw=ac?n-1:n,k=Math.max(0,Math.min(nw-1,(w||1)-1)),a=P[k],b=P[(k+1)%n];if(yonSg(P,ac)<0){var t=a;a=b;b=t}var L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;return {a:a,b:b,L:L,ux:ux,uy:uy,nx:-uy,ny:ux,P:P,nw:nw}}
/* ada çerçevesi: C orta, N ön yüzün baktığı yön, U ön yüze karşıdan bakınca soldan sağa */
function yer(o,q){var d=duvar(o,q.w);if(!d)return null;var N=[-d.nx,-d.ny],i;for(i=0;i<(q.r||0)%4;i++)N=[-N[1],N[0]];var U=[N[1],-N[0]],C=[d.a.x+d.ux*q.u+d.nx*q.v,d.a.y+d.uy*q.u+d.ny*q.v];
  return {d:d,N:N,U:U,C:C,p:function(u,e){return [C[0]+U[0]*(u-q.gen/2)+N[0]*(e-q.der/2),C[1]+U[1]*(u-q.gen/2)+N[1]*(e-q.der/2)]}}} /* u: soldan, e: arkadan öne */
function koseler(o,q){var y=yer(o,q);return y?[y.p(0,0),y.p(q.gen,0),y.p(q.gen,q.der),y.p(0,q.der)]:[]}
function ic(P,x,y){var r=false;for(var i=0,j=P.length-1;i<P.length;j=i++)if((P[i].y>y)!==(P[j].y>y)&&x<(P[j].x-P[i].x)*(y-P[i].y)/(P[j].y-P[i].y)+P[i].x)r=!r;return r}
/* engeller: duvarlar, kolonlar ve yerdeki dolaplar */
function engel(o){var P=poly(o),n=P.length,nw=o.acik?n-1:n,S=[],i;for(i=0;i<nw;i++)S.push([P[i].x,P[i].y,P[(i+1)%n].x,P[(i+1)%n].y]);
  (o.items||[]).forEach(function(it){if(it.gen==null||it.wall>nw||(it.t!=='mobilya'&&it.t!=='kolon')||(it.kot||0)>1200||/^(tac|bzk)$/.test(it.mt||''))return;var d=duvar(o,it.wall);if(!d)return;var a=it.off||0,b=a+it.gen,e=(it.der||580)+(it.t==='mobilya'?CIK:0),q=function(u,v){return [d.a.x+d.ux*u+d.nx*v,d.a.y+d.uy*u+d.ny*v]},K=[q(a,0),q(b,0),q(b,e),q(a,e)];for(var j=0;j<4;j++)S.push([K[j][0],K[j][1],K[(j+1)%4][0],K[(j+1)%4][1]])});return S}
function isin(S,p,v){var en=1e9;S.forEach(function(s){var ex=s[2]-s[0],ey=s[3]-s[1],m=v[0]*ey-v[1]*ex;if(Math.abs(m)<1e-9)return;var t=((s[0]-p[0])*ey-(s[1]-p[1])*ex)/m,k=((s[0]-p[0])*v[1]-(s[1]-p[1])*v[0])/m;if(t>=-1&&t<en&&k>=-1e-6&&k<=1+1e-6)en=t});return en}
/* dört yandaki geçiş: ön, arka, sol, sağ (mm) */
function gecis(o,q){var y=yer(o,q),S=engel(o),G=q.gen,D=q.der,f=[.04,.25,.5,.75,.96],en=function(l,v){return Math.max(0,Math.round(Math.min.apply(null,l.map(function(p){return isin(S,p,v)}))))},N=y.N,U=y.U;
  return {on:en(f.map(function(k){return y.p(G*k,D)}),N),ar:en(f.map(function(k){return y.p(G*k,0)}),[-N[0],-N[1]]),sol:en(f.map(function(k){return y.p(0,D*k)}),[-U[0],-U[1]]),sag:en(f.map(function(k){return y.p(G,D*k)}),U)}}
function kes2(a,b){for(var s=0;s<2;s++){var K=s?b:a;for(var i=0;i<4;i++){var x=-(K[(i+1)%4][1]-K[i][1]),y=K[(i+1)%4][0]-K[i][0],mm=function(L){var v=L.map(function(p){return p[0]*x+p[1]*y});return [Math.min.apply(null,v),Math.max.apply(null,v)]},p=mm(a),q=mm(b),L=Math.hypot(x,y)||1;if(p[1]<=q[0]+L||q[1]<=p[0]+L)return false}}return true}
function sigar(o,q){var K=koseler(o,q),P=poly(o);if(!K.length||!P)return false;if(!K.every(function(p){return ic(P,p[0],p[1])}))return false;
  var n=P.length,nw=o.acik?n-1:n,i;for(i=0;i<n;i++)if(P[i]&&(function(p){var r=false;for(var a=0,b=3;a<4;b=a++)if((K[a][1]>p.y)!==(K[b][1]>p.y)&&p.x<(K[b][0]-K[a][0])*(p.y-K[a][1])/(K[b][1]-K[a][1])+K[a][0])r=!r;return r})(P[i]))return false;
  return !(o.items||[]).some(function(it){if(it.gen==null||it.wall>nw||(it.t!=='mobilya'&&it.t!=='kolon')||(it.kot||0)>1200)return false;var d=duvar(o,it.wall),a=it.off||0,b=a+it.gen,e=(it.der||580)+(it.t==='mobilya'?CIK:0),k=function(u,v){return [d.a.x+d.ux*u+d.nx*v,d.a.y+d.uy*u+d.ny*v]};return kes2(K,[k(a,0),k(b,0),k(b,e),k(a,e)])})}

/* ---- modüller ---- */
function govdeL(q){return q.gen-2*T}
function dizi(q,arka){var B=govdeL(q),n=Math.max(1,Math.round(B/800)),L=[],i,top=0;for(i=0;i<n;i++){var g=i===n-1?B-top:Math.round(B/n);top+=g;L.push({mt:arka?(g<=450?'tek':'kap2'):n===1||i===0||i===n-1?'cek3':'kap2',gen:g})}return L}
/* boy değişince modüller aynı oranla yayılır */
function yay(q){['mod','modA'].forEach(function(k){var L=q[k];if(!L||!L.length)return;var B=govdeL(q),t=L.reduce(function(s,m){return s+m.gen},0),top=0;L.forEach(function(m,i){m.gen=i===L.length-1?B-top:Math.round(m.gen*B/t);top+=m.gen})})}
function ustMod(q){return Math.floor((q.mod.length-1)/2)}
function derM(q){return q.arka==='dolap'?Math.max(250,Math.round((q.der-2*CIK)/2)):q.arka==='bar'?Math.max(300,Math.min(600,q.der-300-CIK-T)):Math.max(300,Math.min(600,q.der-CIK-T-10))}
function ustKoy(q,k){var e=q.ust;q.ust=k;var i=q.mod.map(function(m){return m.mt}).indexOf('evyed');if(k==='evye'){if(i<0)q.mod[ustMod(q)].mt='evyed'}else if(e==='evye'&&i>=0)q.mod[i].mt='kap2'}
/* ocak ve evyenin üstünde durduğu modülün soldan başı */
function ustYer(q){var i=q.ust==='evye'?q.mod.map(function(m){return m.mt}).indexOf('evyed'):-1;if(i<0)i=q.mod.map(function(m){return m.mt}).indexOf('firin');if(i<0||q.ust==='evye'&&q.mod[i].mt!=='evyed')i=ustMod(q);var x=T;for(var j=0;j<i;j++)x+=q.mod[j].gen;return [x,q.mod[i].gen]}

/* ada → modül listesi. VW verilirse görünmez duvarların yeri yazılır. tur: 1 kesim (tezgah, ocak yok), 2 yalnız dolaplar */
function ac1(o,q,i,VW,tur){var y=yer(o,q),R=[],w0=3000+i*10;if(!y)return R;var md=derM(q),D=q.der,G=q.gen,Y=q.yuk||860,onE=D-CIK-md,ez=function(x,N,U,L){return {a:{x:x[0],y:x[1]},b:{x:x[0]+U[0]*L,y:x[1]+U[1]*L}}};
  if(VW){VW[w0]=ez(y.p(0,0),y.N,y.U,G);VW[w0+1]=ez(y.p(0,onE),y.N,y.U,G);VW[w0+2]=ez(y.p(G,D-onE),[-y.N[0],-y.N[1]],[-y.U[0],-y.U[1]],G)}
  var m=function(w,mt,off,gen,der,x){var r=Object.assign({t:'mobilya',wall:w,mt:mt,off:off,gen:gen,der:der,kot:0,yuk:Y,ada:i+1},x||{});if(q.renk!=null&&r.renk==null)r.renk=q.renk;R.push(r)};
  var x=T;q.mod.forEach(function(k){m(w0+1,k.mt,x,k.gen,md,k.mt==='firin'?{ocaksiz:1}:null);x+=k.gen});
  if(q.arka==='dolap'){x=T;(q.modA||[]).forEach(function(k){m(w0+2,k.mt,x,k.gen,md,k.mt==='firin'?{ocaksiz:1}:null);x+=k.gen})}
  if(tur===2)return R;
  var pb=q.arka==='bar'?onE-T:10,yb=q.arka==='dolap'?10:pb,PN={mt:'tvpano'},yan=D-10-yb;
  if(q.arka!=='dolap')m(w0,'tvpano',T,G-2*T,T,{ed:pb,adn:'Ada arka panel (18 mm)'});
  [0,G-T].forEach(function(u){m(w0,'tvpano',u,T,yan,{ed:yb,adn:'Ada yan panel (18 mm)',yanP:1})});
  if(tur===1)return R;
  var tz=!window.TAMD_YOK&&TAMD.tezgah,uy=ustYer(q);
  if(tz){var h=[];if(q.ust==='evye'){var hw=Math.min(560,uy[1]-120);h.push([uy[0]+(uy[1]-hw)/2,uy[0]+(uy[1]+hw)/2])}
    m(w0,'tzg',0,G,D-CIK,{holes:h,h:h,acikTz:1,be:Math.round(onE+(md-400)/2+20)})}
  if(q.ust==='ocak'){var og=Math.min(600,uy[1]);m(w0+1,'ocak',uy[0]+(uy[1]-og)/2,og,Math.min(520,md),{kot:tz?890:Y,yuk:40})}
  return R}
A.var_=function(o){return !!(o&&o.ada&&o.ada.length&&!o.serbest)};
/* hesap ve listeler için: ada modülleri oda modüllerine eklenmiş kopya */
A.genis=function(o,tur){if(!A.var_(o)||o.adaGiz||!poly(o))return o;var L=[];o.ada.forEach(function(q,i){L=L.concat(ac1(o,q,i,null,tur))});return Object.assign({},o,{items:(o.items||[]).concat(L),adaGiz:1})};
/* 3B: VW'ye görünmez duvarlar yazılır */
A.uc=function(o,VW){window.D3ADA=null;if(!A.var_(o)||o.adaGiz||!poly(o))return o;var n=(o.items||[]).length,L=[];o.ada.forEach(function(q,i){L=L.concat(ac1(o,q,i,VW))});window.D3ADA={n:n,L:L.map(function(k){return k.ada-1})};
  return Object.assign({},o,{items:(o.items||[]).concat(L)})};
A.tez=function(o){return A.var_(o)&&TAMD.tezgah?o.ada.reduce(function(t,q){return t+q.gen},0)/1000:0};
/* dokunulan öğe ada mı (3B: data-ii, plan: data-ada) */
A.bul=function(h){if(!h||!h.dataset)return -1;if(h.dataset.ada!=null)return +h.dataset.ada;var d=window.D3ADA,i=h.dataset.ii;return d&&i!=null&&+i>=d.n&&+i<d.n+d.L.length?d.L[+i-d.n]:-1};

/* ---- plan çizimi ---- */
A.plan=function(o,c){if(!A.var_(o)||o.adaGiz)return '';var g='',X=c.X,Y=c.Y,s=c.s,fs=c.fs,pt=function(p){return X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)};
  o.ada.forEach(function(q,i){var y=yer(o,q),md=derM(q),D=q.der,G=q.gen,onE=D-CIK-md,sec=o.adaSec===i,pg=function(u0,u1,e0,e1,st){return '<polygon points="'+[y.p(u0,e0),y.p(u1,e0),y.p(u1,e1),y.p(u0,e1)].map(pt).join(' ')+'" '+st+'/>'},ln=function(a,b,st){return '<line x1="'+X(a[0]).toFixed(1)+'" y1="'+Y(a[1]).toFixed(1)+'" x2="'+X(b[0]).toFixed(1)+'" y2="'+Y(b[1]).toFixed(1)+'" '+st+'/>'},ince='stroke="#5b6472" stroke-width=".8"',dv=(sec&&!o.molc?'var(--lazer)':'#5b6472');
    g+=pg(0,G,0,D,'data-ada="'+i+'" fill="#fff" fill-opacity=".97" stroke="'+dv+'" stroke-width="'+(sec&&!o.molc?2:1.3)+'" style="cursor:pointer"')+'<g pointer-events="none">';
    var x=T;q.mod.forEach(function(k,j){if(j)g+=ln(y.p(x,onE),y.p(x,D-10),ince);x+=k.gen});
    if(q.arka==='dolap'){g+=ln(y.p(T,onE),y.p(G-T,onE),ince);x=T;(q.modA||[]).forEach(function(k,j){if(j)g+=ln(y.p(G-x,10),y.p(G-x,D-onE),ince);x+=k.gen})}
    else g+=ln(y.p(T,onE),y.p(G-T,onE),ince+' stroke-dasharray="3 2.2"');
    var uy=ustYer(q),um=uy[0]+uy[1]/2,em=onE+md/2+10;
    if(q.ust==='evye'){var hw=Math.min(560,uy[1]-120)/2;g+=pg(um-hw,um+hw,em-200,em+200,'fill="none" '+ince)+'<circle cx="'+X(y.p(um,em-240)[0])+'" cy="'+Y(y.p(um,em-240)[1])+'" r="'+(28*s).toFixed(1)+'" fill="#5b6472"/>'}
    if(q.ust==='ocak'){var ow=Math.min(600,uy[1])/2-20;g+=pg(um-ow,um+ow,em-230,em+230,'fill="none" '+ince);[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]].forEach(function(k){var p=y.p(um+k[0]*ow,em+k[1]*230);g+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="'+(70*s).toFixed(1)+'" fill="none" '+ince+'/>'})}
    if(q.arka==='bar'){var n=Math.max(1,Math.floor(G/600));for(var j=0;j<n;j++){var p=y.p(G*(j+.5)/n,-120);g+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="'+(170*s).toFixed(1)+'" fill="#fff" '+ince+'/>'}}
    /* ölçü: boy ve derinlik ada içinde, geçişler ok ile */
    var dz=function(a,b,t,ic_){var x1=X(a[0]),y1=Y(a[1]),x2=X(b[0]),y2=Y(b[1]),L=Math.hypot(x2-x1,y2-y1);if(L<7)return '';var px=-(y2-y1)/L*3,py=(x2-x1)/L*3,an=Math.atan2(y2-y1,x2-x1)*180/Math.PI;if(an>90||an<=-90)an+=180;var f=7*fs;
      return '<g stroke="var(--yazi)" stroke-width=".8"><line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/><line x1="'+(x1-px)+'" y1="'+(y1-py)+'" x2="'+(x1+px)+'" y2="'+(y1+py)+'"/><line x1="'+(x2-px)+'" y1="'+(y2-py)+'" x2="'+(x2+px)+'" y2="'+(y2+py)+'"/></g><text transform="translate('+((x1+x2)/2).toFixed(1)+' '+((y1+y2)/2).toFixed(1)+') rotate('+an.toFixed(1)+')" y="'+(f*.35).toFixed(1)+'" text-anchor="middle" style="font:700 '+f.toFixed(1)+'px var(--font-sayi);fill:var(--yazi);paint-order:stroke;stroke:var(--kart);stroke-width:3px">'+t+'</text>'};
    if(!c.yok){var k=gecis(o,q),en=q.ust==='bos'?onE*.45+60:Math.max(60,Math.min(onE*.5,D*.2)),a=y.p(G*.32,D),v=function(p,w,m){return [p[0]+w[0]*m,p[1]+w[1]*m]},N=y.N,U=y.U,b=y.p(G*.32,0),c1=y.p(0,D*.3),d1=y.p(G,D*.3),kisa=9e3;
      g+=dz(y.p(0,en),y.p(G,en),cm(G))+dz(y.p(G*.06+40,0),y.p(G*.06+40,D),cm(D));
      if(k.on<kisa)g+=dz(a,v(a,N,k.on),cm(k.on));if(k.ar<kisa)g+=dz(b,v(b,[-N[0],-N[1]],k.ar),cm(k.ar));if(k.sol<kisa)g+=dz(c1,v(c1,[-U[0],-U[1]],k.sol),cm(k.sol));if(k.sag<kisa)g+=dz(d1,v(d1,U,k.sag),cm(k.sag))}
    g+='</g>'});return g};

/* ---- ilk yerleşim: mutfak dolapları hangi duvardaysa karşısına, 110 cm geçişle ---- */
function yeni(o){var P=poly(o);if(!P)return null;var W={},nw=o.acik?P.length-1:P.length;(o.items||[]).forEach(function(i){if(i.t==='mobilya'&&i.gen!=null&&i.wall<=nw&&(i.kot||0)===0&&/^(kap2|tek|cek[234]|evyed|firin|kose|bulasiky?|alt|ocak|buz2?|fboy|boy)$/.test(i.mt||'alt')){var q=W[i.wall]=W[i.wall]||{t:0,a:1e9,b:0,d:0};q.t+=i.gen;q.a=Math.min(q.a,i.off||0);q.b=Math.max(q.b,(i.off||0)+i.gen);q.d=Math.max(q.d,i.der||580)}});
  var w=+Object.keys(W).sort(function(a,b){return W[b].t-W[a].t})[0]||0;if(!w){w=E&&E.duvar()<=nw&&E.duvar()||0;if(!w){var en=0;for(var i=1;i<=nw;i++){var L=duvar(o,i).L;if(L>en){en=L;w=i}}}}
  var d=duvar(o,w),k=W[w],on=k?k.d+CIK:0,orta=k?(k.a+k.b)/2:d.L/2,G,q=null,m,j,D;
  /* sığan en büyük ada: önce boy, sonra geçiş, en son derinlik kısalır */
  for(D=900;D>=700&&!q;D-=100)for(m=1100;m>=900&&!q;m-=100)for(G=2400;G>=1200&&!q;G-=200)for(j=0;j<2&&!q;j++){var t={w:w,u:Math.round(j?d.L/2:orta),v:on+m+D/2,r:0,gen:G,der:D,yuk:860,arka:'panel',ust:'bos'};if(sigar(o,t)){var g=gecis(o,t);if(g.sol>=600&&g.sag>=600&&g.ar>=600||G===1200&&D===700&&m===900)q=t}}
  if(!q)return null;q.mod=dizi(q);return q}

/* ---- düzenleme paneli ---- */
var CSS='.yz.adam .yzdock,.yz.adam #yuBilgi{display:none!important}.yz.adam #yzAlan{flex:1 1 0!important;min-height:30vh!important}#adaP{flex:none;background:var(--kart);border:1px solid var(--cizgi);border-radius:14px;padding:8px;color:var(--yazi)}#adaP *{box-sizing:border-box}#adaP button{font-family:var(--font-govde);color:var(--yazi);background:var(--kart);border:1px solid var(--cizgi);border-radius:10px;min-height:38px;padding:5px 6px;font-size:13px;line-height:1.15;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;min-width:0}#adaP button.on{border-color:var(--lazer);box-shadow:inset 0 0 0 1px var(--lazer);font-weight:700}#adaP button:active{background:var(--lazer)!important;color:#fff!important}#adaP button:active *{color:#fff!important}#adaP button.adT{background:var(--grad,var(--lazer));color:#fff;border-color:transparent;font-weight:700;padding:5px 14px}'
 +'.adU{display:flex;gap:5px;align-items:center;margin-bottom:7px}.adU>div{flex:1;min-width:0}.adU b{display:block;font:700 17px var(--font-baslik)}.adU small{display:block;color:var(--soluk);font-size:12px;line-height:1.25}.adU small.dar{color:#c0392b;font-weight:600}#adaP .adI{flex:none;width:38px;padding:0;display:flex;align-items:center;justify-content:center}.adG{display:grid;gap:5px;margin-top:5px}.adG3{grid-template-columns:repeat(3,minmax(0,1fr))}.adG4{grid-template-columns:repeat(4,minmax(0,1fr))}.adG6{grid-template-columns:repeat(6,minmax(0,1fr))}.adO small{display:block;font-size:11px;color:var(--soluk);font-weight:500}.adO b{font:700 17px var(--font-sayi)}.adE{font-size:12px;color:var(--soluk);margin:7px 2px 0}.adM{display:flex;gap:5px;margin-top:5px}.adM button{flex:1 1 0;padding:4px 2px!important;font-size:11.5px!important}.adM b{display:block;font:700 13px var(--font-sayi)}#adaP .adK button{font:600 17px var(--font-sayi);min-height:42px;padding:0;display:flex;align-items:center;justify-content:center}#adaP .adK .adT{font:700 14px var(--font-govde)}';
function tm(v){return Math.round(v/10)}
function q0(){return E&&E.liste()[0]||null}
function oda_(){return E.oda()}
function dgr(k){var q=q0();return k==='gen'?q.gen:k==='der'?q.der:k==='mes'?gecis(oda_(),q).on:k==='mg'?q[MYUZ][MI].gen:0}
function ciz(){if(!EL||!E)return;var q=q0();if(!q){A.kapat();return}var o=oda_(),k=gecis(o,q),h='',az=[['Önde',k.on],['Arkada',k.ar],['Solda',k.sol],['Sağda',k.sag]].filter(function(x){return x[1]<900});
  h='<div class="adU"><div><b>Ada mutfak</b><small class="'+(az.length?'dar':'')+'">'+(az.length?az.map(function(x){return x[0]+' '+tm(x[1])}).join(' · ')+' cm · en az 90 önerilir':'Arka '+tm(k.ar)+' · sol '+tm(k.sol)+' · sağ '+tm(k.sag)+' cm')+'</small></div><button class="adI" data-a="don" aria-label="Adayı döndür">'+ik('don')+'</button><button class="adI" data-a="ort" aria-label="Adayı ortala">'+ik('ort')+'</button><button class="adI" data-a="sil" aria-label="Adayı sil">'+ik('sil')+'</button><button class="adT" data-a="tamam">Tamam</button></div>';
  h+='<div class="adG adG3 adO">'+[['gen','Uzunluk'],['der','Derinlik'],['mes','Öndeki geçiş']].map(function(x){return '<button data-f="'+x[0]+'" class="'+(ALAN===x[0]?'on':'')+'"><small>'+x[1]+'</small><b>'+(ALAN===x[0]&&YZ?YZ:cm(dgr(x[0])))+'</b> cm</button>'}).join('')+'</div>';
  var tus='<div class="adG adG6 adK">'+['1','2','3','4','5','sil','6','7','8','9','0','ok'].map(function(t){return '<button data-k="'+t+'"'+(t==='sil'?' aria-label="Son rakamı sil">'+ik('ger'):t==='ok'?' class="adT">Tamam':'>'+t)+'</button>'}).join('')+'</div>';
  if(ALAN&&ALAN!=='mg')h+=tus;
  else if(MI>=0&&q[MYUZ]&&q[MYUZ][MI]){var m=q[MYUZ][MI];h+='<div class="adE">'+(MYUZ==='modA'?'Arka yüz · ':'')+(MI+1)+'. modül</div>'+(ALAN==='mg'?'<div class="adG adO"><button data-f="mg" class="on"><small>Modül genişliği</small><b>'+(YZ||cm(m.gen))+'</b> cm</button></div>'+tus:'<div class="adG adG4">'+TIP.map(function(t){return '<button data-tip="'+t[0]+'" class="'+(m.mt===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div><div class="adG adG3"><button data-f="mg">Genişlik '+cm(m.gen)+'</button><button data-a="msil"'+(q[MYUZ].length<2?' disabled style="opacity:.4"':'')+'>Modülü sil</button><button data-a="mbit">Bitti</button></div>')}
  else{h+='<div class="adE">Arka yüz</div><div class="adG adG3">'+ARKA.map(function(x){return '<button data-ar="'+x[0]+'" class="'+(q.arka===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div><div class="adE">Tezgâhın üstü</div><div class="adG adG3">'+UST.map(function(x){return '<button data-us="'+x[0]+'" class="'+(q.ust===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'
    +[['mod','Ön yüz modülleri']].concat(q.arka==='dolap'?[['modA','Arka yüz modülleri']]:[]).map(function(y){return '<div class="adE">'+y[1]+'</div><div class="adM">'+q[y[0]].map(function(m,i){return '<button data-m="'+y[0]+':'+i+'"><b>'+cm(m.gen)+'</b>'+tipAd(m.mt)+'</button>'}).join('')+'<button data-mek="'+y[0]+'" style="flex:0 0 40px" aria-label="Modül ekle"><b>+</b></button></div>'}).join('')}
  EL.innerHTML=h}
/* değişiklik: yeni durum odaya sığmazsa uygulanmaz */
function degis(f,m){var q=q0();if(!q)return false;var y=JSON.parse(JSON.stringify(q));if(f(y)===false)return false;if(!sigar(oda_(),y)){toast('Ada buraya sığmıyor');return false}E.yaz([y]);if(m)toast(m);tazele();return true}
function tazele(){E.sec(EL?0:null);E.ciz();ciz()}
function mesafe(y,mm){var N=yer(oda_(),y).N,d=duvar(oda_(),y.w),f=gecis(oda_(),y).on-mm;y.u=Math.round(y.u+f*(N[0]*d.ux+N[1]*d.uy));y.v=Math.round(y.v+f*(N[0]*d.nx+N[1]*d.ny))}
function boyKoy(y,k,v){if(k==='mes'){if(v<300||v>6000)return 'Geçiş 30 ile 600 cm arasında olmalı';mesafe(y,v);return ''}
  if(k==='gen'){if(v<900||v>6000)return 'Uzunluk 90 ile 600 cm arasında olmalı';y.gen=v;yay(y);while(y.mod.length>1&&Math.min.apply(null,y.mod.map(function(m){return m.gen}))<300)y.mod.pop(),yay(y);while(y.modA&&y.modA.length>1&&Math.min.apply(null,y.modA.map(function(m){return m.gen}))<300)y.modA.pop(),yay(y);if(v/y.mod.length>1150){var n0=y.mod.length,yn=dizi(y);if(yn.length>n0){y.mod=yn;if(y.ust==='evye'){y.ust='bos';ustKoy(y,'evye')}if(y.modA)y.modA=dizi(y,1)}}return ''}
  if(k==='der'){var en=y.arka==='dolap'?600:y.arka==='bar'?700:450;if(v<en||v>2000)return 'Derinlik '+cm(en)+' ile 200 cm arasında olmalı';var on=gecis(oda_(),y).on;y.der=v;var s=yer(oda_(),y);mesafe(y,on);return ''}
  if(k==='mg'){var L=y[MYUZ],B=govdeL(y),kal=B-v,di=L.filter(function(_,i){return i!==MI}),t=di.reduce(function(a,m){return a+m.gen},0);if(!di.length)return 'Tek modül adanın boyuna uyar';if(v<300||v>1200)return 'Modül 30 ile 120 cm arasında olmalı';if(kal/di.length<250)return 'Diğer modüllere yer kalmıyor';L[MI].gen=v;var top=0;di.forEach(function(m,i){m.gen=i===di.length-1?kal-top:Math.round(m.gen*kal/t);top+=m.gen});return ''}
  return ''}
function alanYaz(k,v,sessiz){var h='',ok=false,q=q0();if(!q)return false;var y=JSON.parse(JSON.stringify(q));h=boyKoy(y,k,v);if(h){if(!sessiz)toast(h);return false}if(!sigar(oda_(),y)){if(!sessiz)toast('Ada buraya sığmıyor');return false}E.yaz([y]);tazele();return true}
/* yazdıkça canlı: geçerli olan her ölçü hemen çizilir */
function tus(t){if(t==='ok'){var v=Math.round(parseFloat(YZ)*10);if(YZ&&!alanYaz(ALAN,v)){YZ='';ciz();return}ALAN='';YZ='';E.bit();ciz();return}if(t==='sil')YZ=YZ.slice(0,-1);else if(YZ.length<3)YZ=(YZ+t).replace(/^0+/,'');var n=Math.round(parseFloat(YZ)*10);if(!(n>0&&alanYaz(ALAN,n,true)))ciz()}
function modEkle(k){MI=-1;degis(function(y){var L=y[k],n=L.length+1,B=govdeL(y);if(B/n<300){toast('Adanın boyuna başka modül sığmıyor');return false}L.push({mt:'cek3',gen:Math.round(B/(n-1))});var t=L.reduce(function(s,m){return s+m.gen},0),top=0;L.forEach(function(m,i){m.gen=i===L.length-1?B-top:Math.round(m.gen*B/t);top+=m.gen})},'Modül eklendi')}
function modTip(k,i,tp){degis(function(y){y[k][i].mt=tp;if(k==='mod'){if(tp==='evyed'){y.mod.forEach(function(m,j){if(j!==i&&m.mt==='evyed')m.mt='kap2'});y.ust='evye'}else if(y.ust==='evye'&&!y.mod.some(function(m){return m.mt==='evyed'}))y.ust='bos'}},tipAd(tp))}
function arkaKoy(v){degis(function(y){y.arka=v;var en=v==='dolap'?900:v==='bar'?900:0;if(y.der<en){var on=gecis(oda_(),y).on;y.der=en;mesafe(y,on)}if(v==='dolap'&&(!y.modA||!y.modA.length))y.modA=dizi(y,1)},'Arka yüz: '+(ARKA.filter(function(x){return x[0]===v})[0]||[])[1])}
function dondur(){var q=q0(),y=JSON.parse(JSON.stringify(q)),i;for(i=0;i<3;i++){y.r=((y.r||0)+1)%4;if(sigar(oda_(),y)){E.yaz([y]);tazele();toast(i?'Ada ters çevrildi · 90° için yer yok':'Ada döndürüldü');return}}toast('Döndürmek için yer yok')}
function ortala(){degis(function(y){var k=gecis(oda_(),y),Y=yer(oda_(),y),d=Y.d,f=(k.sag-k.sol)/2,g=(k.on-k.ar)/2,x=Y.U[0]*f+Y.N[0]*g,z=Y.U[1]*f+Y.N[1]*g;y.u=Math.round(y.u+x*d.ux+z*d.uy);y.v=Math.round(y.v+x*d.nx+z*d.ny)},'Ada boşluğun ortasına alındı')}
function sil(){E.yaz([]);A.kapat();toast('Ada silindi · geri al ile döner')}
function tikla(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();var d=b.dataset;
  if(d.k){tus(d.k);return}if(d.f){ALAN=ALAN===d.f?'':d.f;YZ='';ciz();return}if(d.ar){arkaKoy(d.ar);return}if(d.us){degis(function(y){ustKoy(y,d.us)},'Tezgâhın üstü: '+b.textContent);return}
  if(d.m){var p=d.m.split(':');MYUZ=p[0];MI=+p[1];ALAN='';ciz();return}if(d.mek){modEkle(d.mek);return}if(d.tip){modTip(MYUZ,MI,d.tip);return}
  if(d.a==='tamam')A.kapat();else if(d.a==='don')dondur();else if(d.a==='ort')ortala();else if(d.a==='sil')sil();else if(d.a==='mbit'){MI=-1;ciz()}else if(d.a==='msil'){var i=MI;MI=-1;degis(function(y){if(y[MYUZ].length<2)return false;var g=y[MYUZ].splice(i,1)[0];yay(y);if(g.mt==='evyed'&&MYUZ==='mod')y.ust='bos'},'Modül silindi')}}

A.acik=function(){return !!EL};
A.ac=function(){if(!E)return false;var o=oda_();if(!o||!poly(o)||o.serbest||o.acik){toast('Ada için önce odanın duvarlarını kapatın');return false}
  if(!q0()){var y=yeni(o);if(!y){toast('Bu odada ada için yeterli boşluk yok');return false}E.yaz([y]);toast('Ada yerleştirildi · parmakla sürükleyebilirsiniz')}
  if(!document.getElementById('adSt')){var st=document.createElement('style');st.id='adSt';st.textContent=CSS;document.head.appendChild(st)}
  E.hazirla();if(!EL){EL=document.createElement('div');EL.id='adaP';EL.setAttribute('role','dialog');EL.setAttribute('aria-label','Ada mutfak');EL.addEventListener('click',tikla);var yz=document.getElementById('yz');yz.appendChild(EL);yz.classList.add('adam')}
  ALAN='';YZ='';MI=-1;E.sec(0);ciz();E.ciz();return true};
A.kapat=function(){if(EL){EL.remove();EL=null}var yz=document.getElementById('yz');if(yz)yz.classList.remove('adam');ALAN='';YZ='';MI=-1;SR=null;if(E){E.sec(null);E.ciz()}};
A.geri=function(){if(ALAN){ALAN='';YZ='';ciz();return}if(MI>=0){MI=-1;ciz();return}A.kapat()};
A.tazele=function(){if(EL)ciz()};
/* çizim ekranı açılınca bağlanır */
A.bagla=function(e){E=null;if(EL){EL.remove();EL=null}var yz=document.getElementById('yz');if(yz)yz.classList.remove('adam');E=e;ALAN='';MI=-1;var al=document.getElementById('yzAlan');if(!al||al.dataset.adab)return;al.dataset.adab=1;
  /* parmakla sürükleme: planda ve 3B'de */
  var nk=function(ev){var g=al.querySelector('svg');if(!g)return null;var m=g.getScreenCTM();if(!m)return null;var x=(ev.clientX-m.e)/m.a,y=(ev.clientY-m.f)/m.d;if(E.gor()==='3b')return window.D3UN?D3UN(x,y,890):null;return PLT?{x:(x-PLT.ox)/PLT.s,y:(y-PLT.oy)/PLT.s}:null};
  al.addEventListener('pointerdown',function(ev){if(!EL||!ev.isPrimary){SR=null;return}var l=document.elementsFromPoint(ev.clientX,ev.clientY).filter(function(x){return al.contains(x)&&A.bul(x)>=0});if(!l.length)return;var p=nk(ev),q=q0();if(!p||!q)return;ev.stopPropagation();ev.preventDefault();SR={p:p,u:q.u,v:q.v,tb:(q.r||0)===0?q.v-gecis(oda_(),q).on:0,id:ev.pointerId,go:0};E.bas();try{al.setPointerCapture(ev.pointerId)}catch(x){}},true);
  al.addEventListener('pointermove',function(ev){if(!SR||ev.pointerId!==SR.id)return;ev.stopPropagation();var p=nk(ev),q=q0();if(!p||!q)return;var o=oda_(),d=duvar(o,q.w),x=p.x-SR.p.x,y=p.y-SR.p.y,du=x*d.ux+y*d.uy,dv=x*d.nx+y*d.ny;if(!SR.go&&Math.hypot(du,dv)<60)return;SR.go=1;var U=Math.round((SR.u+du)/50)*50,V=Math.round((SR.v+dv-SR.tb)/50)*50+SR.tb,ok=[[U,V],[U,q.v],[q.u,V]].filter(function(k){return (k[0]!==q.u||k[1]!==q.v)&&sigar(o,Object.assign({},q,{u:k[0],v:k[1]}))})[0];if(!ok)return;E.yaz([Object.assign({},q,{u:ok[0],v:ok[1]})]);if(!SR.raf)SR.raf=requestAnimationFrame(function(){if(SR)SR.raf=0;E.ciz();ciz()})},true);
  var bit=function(ev){if(!SR||ev.pointerId!==SR.id)return;ev.stopPropagation();SR=null;E.birak();E.ciz();ciz()};al.addEventListener('pointerup',bit,true);al.addEventListener('pointercancel',bit,true)};

/* ---- ses ---- */
A.ses=function(s){var m,R=function(r){return m=s.match(r)},yz=document.getElementById('yz'),ac=yz&&yz.classList.contains('ac');
  if(!/\bada/.test(s)&&!(EL&&/^(tamam|bitti|kapat|geri dön|uzunluk|derinlik|geçiş|döndür|ortala|sil$|düz panel|dolaplı|bar|evye|ocak|boş|modül|\d\.?|birinci|ikinci|üçüncü|dördüncü)/.test(s)))return false;
  if(R(/^(ada|ada mutfak|mutfak adası|adayı|ada tezg[aâ]h)( ekle| yap| koy| aç| kur| düzenle| seç)?$/)){if(!ac){if(S.giris||!oda()||!oda().dirs){toast('Önce bir oda açın');return true}yuruyus(S.ri);setTimeout(function(){A.ac()},350);return true}A.ac();return true}
  if(!ac||!E)return false;if(!q0()){if(/^ada/.test(s)){toast('Bu odada ada yok · “ada mutfak ekle” deyin');return true}return false}
  var say=function(t){return typeof sesSayi==='function'?sesSayi(t):parseFloat(t)},hz=function(){if(!EL)A.ac()};
  if(R(/^(?:ada(?:nın)? )?(uzunlu[kğ]u?|boyu?|derinli[kğ]i?|geçişi?|mesafesi?|öndeki geçiş) (.+?)( yap| olsun)?$/)){var n=say(m[2]);if(n==null)return false;hz();if(alanYaz(/^(uz|bo)/.test(m[1])?'gen':/^der/.test(m[1])?'der':'mes',Math.round(n*10))){E.bit();toast(cm(Math.round(n*10))+' cm')}return true}
  if(R(/^(?:adayı )?(döndür|çevir)$/)){hz();dondur();return true}if(R(/^(?:adayı )?ortala$/)){hz();ortala();return true}if(R(/^adayı (sil|kaldır)$/)||EL&&s==='sil'){sil();return true}
  if(R(/^(?:adayı )?(tamam|bitti|kapat|geri dön)$/)){if(EL)A.geri();return true}
  if(R(/^(?:ada(?:nın)? )?(?:arkası|arka yüzü?|arka)? ?(düz panel|panel|dolaplı|dolap|bar|bar oturmalı|barlı)( yap| olsun)?$/)){hz();arkaKoy(/panel/.test(m[1])?'panel':/dolap/.test(m[1])?'dolap':'bar');return true}
  if(R(/^(?:adaya |ada(?:nın)? (?:tezg[aâ]hı |üstü )?)?(evye|ocak|boş)( koy| ekle| yap| olsun)?$/)){hz();var u=m[1]==='boş'?'bos':m[1];degis(function(y){ustKoy(y,u)},'Tezgâhın üstü: '+m[1]);return true}
  if(R(/^(?:adaya |ada )?modül ekle$/)){hz();modEkle('mod');return true}
  if(R(/^(?:ada(?:nın)? )?(arka )?(\S+?)\.? modül(?:ü|ünü)? (.+?)( yap| olsun)?$/)){var no=typeof sesNo==='function'?sesNo(m[2]):+m[2],k=m[1]?'modA':'mod',L=q0()[k]||[];if(!(no>=1&&no<=L.length)){toast('Adada '+L.length+' modül var');return true}hz();var g=m[3],t=[[/^(sil|kaldır)/,'sil'],[/bulaşık/,'bulasiky'],[/fırın/,'firin'],[/evye/,'evyed'],[/(4|dört) ?çek/,'cek4'],[/(3|üç) ?çek/,'cek3'],[/(2|iki) ?çek/,'cek2'],[/tek kap/,'tek'],[/kapak/,'kap2']].filter(function(q){return q[0].test(g)})[0];
    if(t&&t[1]==='sil'){degis(function(y){if(y[k].length<2)return false;y[k].splice(no-1,1);yay(y)},'Modül silindi');return true}if(t){modTip(k,no-1,t[1]);return true}var gn=say(g.replace(/^genişli[kğ]i? /,''));if(gn!=null){MYUZ=k;MI=no-1;alanYaz('mg',Math.round(gn*10));MI=-1;ciz();E.bit();return true}return false}
  if(R(/^adayı (sola|sağa|öne|geri|geriye) (.+?)( kaydır| taşı| götür| çek)?$/)){var c=say(m[2]);if(c==null)return false;hz();var yn=m[1];degis(function(y){var Y=yer(oda_(),y),d=Y.d,f=c*10,v=yn==='sola'?[-Y.U[0],-Y.U[1]]:yn==='sağa'?Y.U:yn==='öne'?Y.N:[-Y.N[0],-Y.N[1]];y.u=Math.round(y.u+f*(v[0]*d.ux+v[1]*d.uy));y.v=Math.round(y.v+f*(v[0]*d.nx+v[1]*d.ny))},'Ada '+cm(c*10)+' cm kaydırıldı');return true}
  return false};
A._={yer:yer,gecis:gecis,sigar:sigar,yeni:yeni};
window.ADAM=A;
})();
