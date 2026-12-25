/* DWG / DXF okuma işçisi: dosyayı ayrı iş parçacığında okur, çizime hazır düz dizilere çevirir. Derleme: OKU.md */
import {readDwg,readDxf,aciToRgb,toWcs,insertTransform,compose,translation,applyPt,sampleBulge,contentBounds,explodeDimension,transformEntity,writeDwg2018,writeDwg2000,writeDxf} from 'nasjidwg';
import earcut from 'earcut';
import {duvarYuz} from './yuzey.js';
import {katGeo} from './katgeo.js';
const TAU=Math.PI*2,KIM={a:1,b:0,c:0,d:1,e:0,f:0};
function oku(buf){
  const u=new Uint8Array(buf);let bas='';for(let i=0;i<6;i++)bas+=String.fromCharCode(u[i]);
  return /^AC\d|^AC[12]\./.test(bas)?readDwg(u):readDxf(/^AutoCA/.test(bas)?u:metin(u))}
/* yazı dosyası DXF: UTF-8 değilse Türkçe Windows kod sayfası */
function metin(u){try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(x){return new TextDecoder('windows-1254').decode(u)}}
function renkOf(c){if(!c)return null;if(c.kind==='rgb')return c.rgb;if(c.kind==='aci')return c.index===7||c.index===0?-1:c.index===256?null:aciToRgb(c.index);return null}
function spline(e){const P=e.controlPoints,k=e.knots||[],p=e.degree||3,W=e.weights;if(!P||P.length<2)return e.fitPoints||[];if(k.length<P.length+p+1)return P;
  const n=P.length-1,a=k[p],b=k[n+1],N=Math.min(240,Math.max(16,P.length*8)),R=[];
  for(let q=0;q<=N;q++){let t=a+(b-a)*q/N,i=p;while(i<n&&t>=k[i+1])i++;const d=[];for(let j=0;j<=p;j++){const c=P[i-p+j],w=W&&W[i-p+j]||1;d.push([c.x*w,c.y*w,w])}
    for(let r=1;r<=p;r++)for(let j=p;j>=r;j--){const h=k[j+1+i-r]-k[j+i-p],s=h?(t-k[j+i-p])/h:0;for(let z=0;z<3;z++)d[j][z]=(1-s)*d[j-1][z]+s*d[j][z]}
    R.push({x:d[p][0]/d[p][2],y:d[p][1]/d[p][2]})}return R}
function yay(cx,cy,r,a,sw){const n=Math.max(2,Math.ceil(Math.abs(sw)/(TAU/72))),R=[];for(let i=0;i<=n;i++){const t=a+sw*i/n;R.push({x:cx+r*Math.cos(t),y:cy+r*Math.sin(t)})}return R}
function elips(c,m,o,a,b){const rx=Math.hypot(m.x,m.y),ry=rx*o,co=rx?m.x/rx:1,si=rx?m.y/rx:0;let sw=(b-a)%TAU;if(sw<=1e-9)sw+=TAU;return yay(0,0,1,a,sw).map(q=>({x:c.x+q.x*rx*co-q.y*ry*si,y:c.y+q.x*rx*si+q.y*ry*co}))}
function cizgi(V,kapali){const R=[];for(let i=0;i<V.length;i++){R.push({x:V[i].x,y:V[i].y});const n=V[i+1]||(kapali?V[0]:null);if(n&&V[i].bulge){for(const q of sampleBulge(V[i],n,V[i].bulge))R.push(q)}}if(kapali&&V.length)R.push({x:V[0].x,y:V[0].y});return R}
function sinir(l){if(l.kind==='polyline')return cizgi(l.vertices,true);if(l.kind==='circle')return yay(l.center.x,l.center.y,l.radius,0,TAU);if(l.kind==='ellipse')return elips(l.center,l.majorAxis,l.ratio,0,TAU);
  const R=[];for(const e of l.edges||[]){let q;if(e.kind==='line')q=[e.start,e.end];else if(e.kind==='arc'){let sw=(e.endAngle-e.startAngle)%TAU;if(sw<=0)sw+=TAU;q=yay(e.center.x,e.center.y,e.radius,e.startAngle,sw)}else if(e.kind==='ellipticalArc')q=elips(e.center,e.majorAxis,e.ratio,e.startAngle,e.endAngle);else q=spline(e);
    /* kenar ters yazılmış olabilir: zincire yakın ucundan bağlanır */
    if(R.length&&q.length){const s=R[R.length-1],f=q[0],g=q[q.length-1];if(Math.hypot(s.x-g.x,s.y-g.y)<Math.hypot(s.x-f.x,s.y-f.y))q=q.slice().reverse()}for(const c of q)R.push(c)}return R}
export function isle(d){
  const KT=[],KN={},kat=ad=>{ad=ad||'0';if(KN[ad]==null){KN[ad]=KT.length;KT.push({ad,renk:-1,ac:true,don:false,n:0})}return KN[ad]};
  for(const l of d.layers||[]){const k=KT[kat(l.name)],r=renkOf(l.color);k.renk=r==null?-1:r;k.ac=!!l.on&&!l.frozen;k.don=!!l.frozen}
  const bb=contentBounds(d)||{min:{x:0,y:0},max:{x:1,y:1}},O={x:(bb.min.x+bb.max.x)/2,y:(bb.min.y+bb.max.y)/2};
  const Y=new Map(),DL=[],TX=[],YR=[];let top=0,ozel=0,kesik=false,NO=-1,kilit=0;const xr=new Set();
  function koy(k,c,w,P,m,egri){if(P.length<2)return;if(top>9e6){kesik=true;return}const a=k+'|'+c+'|'+(w?w.toFixed(3):0);let y=Y.get(a);if(!y){y={k,c,w:w||0,P:[],S:[0],B:[],E:[],N:[]};Y.set(a,y)}
    let x0=1e300,y0=1e300,x1=-1e300,y1=-1e300;for(const q of P){const x=m.a*q.x+m.c*q.y+m.e-O.x,z=m.b*q.x+m.d*q.y+m.f-O.y;y.P.push(x,z);if(x<x0)x0=x;if(x>x1)x1=x;if(z<y0)y0=z;if(z>y1)y1=z}
    y.S.push(y.P.length/2);y.B.push(x0,y0,x1,y1);y.E.push(egri?1:0);y.N.push(NO);top+=P.length;KT[k].n++}
  function dolgu(k,c,L,m,sf){const R=[];for(const P of L){if(P.length<3)continue;const f=new Float32Array(P.length*2);P.forEach((q,i)=>{f[2*i]=m.a*q.x+m.c*q.y+m.e-O.x;f[2*i+1]=m.b*q.x+m.d*q.y+m.f-O.y});R.push(f);top+=P.length}
    if(!R.length)return;let x0=1e300,y0=1e300,x1=-1e300,y1=-1e300;for(const f of R)for(let i=0;i<f.length;i+=2){x0=Math.min(x0,f[i]);x1=Math.max(x1,f[i]);y0=Math.min(y0,f[i+1]);y1=Math.max(y1,f[i+1])}DL.push({k,c,L:R,b:[x0,y0,x1,y1],o:sf,n:NO});KT[k].n++}
  function yazi(k,c,t,p,h,rot,m,ha,va,wf){t=String(t||'').trim();if(!t||!(h>0))return;const q=applyPt(m,p),co=Math.cos(rot),si=Math.sin(rot),ux=m.a*co+m.c*si,uy=m.b*co+m.d*si,vx=-m.a*si+m.c*co,vy=-m.b*si+m.d*co;let r=Math.atan2(uy,ux);
    if(m.a*m.d-m.b*m.c<0&&Math.cos(r)<-1e-6){r+=Math.PI;ha=ha===0?2:ha===2?0:ha}
    TX.push({k,c,t,x:q.x-O.x,y:q.y-O.y,h:Math.hypot(vx,vy)*h,r,ha,va,n:NO,w:(wf||1)*(Math.hypot(ux,uy)/(Math.hypot(vx,vy)||1))});KT[k].n++}
  /* üst: içinde bulunduğu blok yerleşiminin katmanı ve rengi */
  function gez(e0,m,ust,der){if(!e0||e0.invisible)return;const e=e0.extrusion?toWcs(e0):e0;let k=kat(e.layer);if(ust&&(e.layer==='0'||!e.layer||(KT[ust.k].don)))k=ust.k;
    if(e.type!=='insert'){const q=KT[k];if(!ust)q.ut=1;else if(ust.k!==k)(q.ub=q.ub||{})[ust.k]=1}
    let c=renkOf(e.color);if(e.color&&e.color.kind==='byBlock'&&ust)c=ust.c;else if(c==null)c=KT[k].renk;const alt=(L,n)=>{for(const g of L||[])gez(g,n||m,{k,c},der+1)};if(der>14)return;
    /* her çizim nesnesi sıra numarası alır (blok içindekiler tek tek); silme ve DWG yazma bu numarayla çalışır – sayim() aynı sırayı izler */
    if(e.type!=='insert'&&!kilit)NO++;const kl=e.type!=='insert';if(kl)kilit++;try{switch(e.type){
      case 'line':koy(k,c,0,[e.start,e.end],m);break;
      case 'circle':koy(k,c,0,yay(e.center.x,e.center.y,e.radius,0,TAU),m,1);break;
      case 'arc':{let sw=(e.endAngle-e.startAngle)%TAU;if(sw<0)sw+=TAU;if(!sw)break;koy(k,c,0,yay(e.center.x,e.center.y,e.radius,e.startAngle,sw),m,1);if(Math.abs(sw-Math.PI/2)<.12)YR.push(e.radius*Math.sqrt(Math.abs(m.a*m.d-m.b*m.c)));break}
      case 'ellipse':koy(k,c,0,elips(e.center,e.majorAxis,e.ratio,e.startParam,e.endParam),m,1);break;
      case 'polyline':{const w=e.constantWidth||(e.vertices[0]&&e.vertices[0].startWidth)||0;for(let i=0;i<e.vertices.length;i++){const v=e.vertices[i],n=e.vertices[i+1];if(n&&v.bulge&&Math.abs(Math.abs(v.bulge)-.41421)<.03)YR.push(Math.hypot(n.x-v.x,n.y-v.y)/Math.SQRT2*Math.sqrt(Math.abs(m.a*m.d-m.b*m.c)))}
        koy(k,c,w*Math.sqrt(Math.abs(m.a*m.d-m.b*m.c)),cizgi(e.vertices,e.closed),m,e.vertices.some(v=>v.bulge));break}
      case 'spline':{const P=spline(e);koy(k,c,0,P,m,1);break}
      case 'solid':dolgu(k,c,[[e.corners[0],e.corners[1],e.corners[3],e.corners[2]]],m,1);break;
      case 'face3d':for(let i=0;i<4;i++){const a=e.corners[i],b=e.corners[(i+1)%4];if(!((e.invisibleEdges||0)>>i&1)&&(a.x!==b.x||a.y!==b.y))koy(k,c,0,[a,b],m)}break;
      case 'hatch':dolgu(k,c,e.loops.map(sinir),m,e.solid||e.gradient?1:0);break;
      case 'leader':koy(k,c,0,e.vertices,m);break;
      case 'mline':{const V=e.vertices.map(v=>v.position);for(let j=0;j<8;j++){const P=[];for(const v of e.vertices){const s=v.lines&&v.lines[j]&&v.lines[j].segparms;if(!s||s[0]==null)break;P.push({x:v.position.x+v.miterDirection.x*s[0],y:v.position.y+v.miterDirection.y*s[0]})}if(P.length<V.length){if(!j)koy(k,c,0,V,m);break}if(e.closed)P.push(P[0]);koy(k,c,0,P,m)}break}
      case 'mesh':if(e.faces&&e.meshKind!=='grid')for(const f of e.faces){const P=f.map(i=>e.vertices[Math.abs(i)-1]).filter(Boolean);if(P.length>1)koy(k,c,0,P.concat(P[0]),m)}break;
      case 'text':{if(e.attribute==='attdef'&&ust&&!e.constant)break;const h=e.halign||'left',v=e.valign||'baseline',ap=e.alignmentPoint&&(e.alignmentPoint.x||e.alignmentPoint.y)&&((h!=='left'&&h!=='aligned'&&h!=='fit')||(v!=='baseline'&&h==='left'))?e.alignmentPoint:e.position;
        yazi(k,c,e.text,ap,e.height,e.rotation||0,m,h==='center'||h==='middle'?1:h==='right'?2:0,h==='middle'||v==='middle'?1:v==='top'?2:0,e.widthFactor);break}
      case 'mtext':{const a=e.attachment||1,h=e.height,S=[];for(const s of String(e.text||'').split('\n')){const mx=e.width>0?Math.max(4,Math.floor(e.width/(h*.62))):1e9;let t='';for(const w of s.split(' ')){if(t&&(t+' '+w).length>mx){S.push(t);t=w}else t=t?t+' '+w:w}S.push(t)}
        const ha=(a-1)%3,va=Math.floor((a-1)/3),ar=h*1.6,r=e.rotation||0;S.forEach((t,i)=>{const dy=va===0?-i*ar:va===1?((S.length-1)/2-i)*ar:(S.length-1-i)*ar;yazi(k,c,t,{x:e.position.x-Math.sin(r)*dy,y:e.position.y+Math.cos(r)*dy},h,r,m,ha,va===0?2:va===1?1:0,1)});break}
      case 'insert':{const b=d.blocks[e.blockName];if(!b)break;if(b.xref){xr.add(String(b.xref.path||b.name).split(/[\\/]/).pop());break}const p=b.basePoint||{x:0,y:0},nx=Math.min(200,e.columnCount||1),ny=Math.min(200,e.rowCount||1),r=e.rotation||0;
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const dx=i*(e.columnSpacing||0),dy=j*(e.rowSpacing||0),q={x:e.position.x+dx*Math.cos(r)-dy*Math.sin(r),y:e.position.y+dx*Math.sin(r)+dy*Math.cos(r),z:0};alt(b.entities,compose(m,compose(insertTransform(q,e.scale,r),translation(-p.x,-p.y))))}
        for(const a of e.attributes||[])gez(a,m,{k,c},der+1);break}
      case 'dimension':{const b=e.blockName&&d.blocks[e.blockName];if(b&&b.entities.length)alt(b.entities);else try{alt(explodeDimension(e,(d.dimStyles||[]).find(s=>s.name===e.style),d.header.vars))}catch(x){}break}
      case 'mleader':for(const l of e.leaders||[])for(const q of l.lines||[])koy(k,c,0,l.landing?q.concat(l.landing):q,m);if(e.text&&e.textPosition)gez({type:'mtext',layer:e.layer,color:e.color,position:e.textPosition,text:e.text,height:e.textHeight||2.5,rotation:e.textRotation||0,attachment:1},m,ust,der+1);break;
      case 'table':{const X=[e.position.x],Z=[e.position.y];for(const w of e.columnWidths)X.push(X[X.length-1]+w);for(const h of e.rowHeights)Z.push(Z[Z.length-1]-h);const x1=X[X.length-1],z1=Z[Z.length-1];for(const x of X)koy(k,c,0,[{x,y:Z[0]},{x,y:z1}],m);for(const y of Z)koy(k,c,0,[{x:X[0],y},{x:x1,y}],m);
        for(let i=0;i<e.numRows;i++)for(let j=0;j<e.numColumns;j++){const q=e.cells[i*e.numColumns+j];if(q&&q.text){const h=q.textHeight>0?q.textHeight:Math.abs(Z[i+1]-Z[i])*.5;yazi(k,c,q.text,{x:X[j]+h*.3,y:(Z[i]+Z[i+1])/2},h,0,m,0,1,1)}}break}
      case 'image':{const p=e.position,u=e.uVector,v=e.vVector;if(u&&v){const a={x:p.x+u.x*e.widthPx,y:p.y+u.y*e.widthPx},b={x:v.x*e.heightPx,y:v.y*e.heightPx};koy(k,c,0,[p,a,{x:a.x+b.x,y:a.y+b.y},{x:p.x+b.x,y:p.y+b.y},p],m)}break}
      case 'proxy':case 'unknown':if(e.graphics&&e.graphics.length)alt(e.graphics);else if(!/VIEWPORT|LIGHT|SUN/i.test(e.sourceType||''))ozel++;break;
      case 'acis':ozel++;break}}catch(x){}finally{if(kl)kilit--}}
  let E=d.entities||[];if(!E.length&&d.paperSpace)E=d.paperSpace;for(const e of E)try{gez(e,KIM,null,0)}catch(x){}
  /* çerçeve: açık katmanlardaki asıl çizim; uzakta kalmış tek tük parça planı nokta gibi küçültmesin */
  const kt=[];for(const y of Y.values())if(KT[y.k].ac)for(let i=0;i<y.B.length;i+=4)kt.push([y.B[i],y.B[i+1],y.B[i+2],y.B[i+3]]);for(const f of DL)if(KT[f.k].ac)kt.push(f.b);
  if(kt.length){const kb=L=>{const r=[1e300,1e300,-1e300,-1e300];for(const b of L){if(b[0]<r[0])r[0]=b[0];if(b[1]<r[1])r[1]=b[1];if(b[2]>r[2])r[2]=b[2];if(b[3]>r[3])r[3]=b[3]}return r};let r=kb(kt);
    if(kt.length>20){const sx=kt.map(b=>(b[0]+b[2])/2).sort((a,b)=>a-b),sy=kt.map(b=>(b[1]+b[3])/2).sort((a,b)=>a-b),q=(l,f)=>l[Math.floor((l.length-1)*f)],x0=q(sx,.04),x1=q(sx,.96),y0=q(sy,.04),y1=q(sy,.96),w=Math.max(x1-x0,y1-y0);
      if(w>0&&Math.max(r[2]-r[0],r[3]-r[1])>w*4){const ic=kt.filter(b=>b[2]>x0-w*.6&&b[0]<x1+w*.6&&b[3]>y0-w*.6&&b[1]<y1+w*.6&&b[2]-b[0]<w*3&&b[3]-b[1]<w*3);if(ic.length)r=kb(ic)}}
    if(r[2]>r[0]||r[3]>r[1]){bb.min={x:r[0]+O.x,y:r[1]+O.y};bb.max={x:r[2]+O.x,y:r[3]+O.y}}}
  /* birim: önce kapı açılış yaylarına (60–110 cm), sonra dosyadaki birime, en son çizimin boyuna bakılır */
  const iu=d.header&&d.header.insUnits,DU={4:1,5:10,6:1000,14:100},en=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y),say=f=>YR.filter(r=>r*f>=590&&r*f<=1210).length;let bir=0,ns='';
  const ad=[1,10,1000].filter(f=>en*f>=2500&&en*f<=5e5).map(f=>[f,say(f)]).concat([[0,0],[0,0]]).sort((a,b)=>b[1]-a[1]);if(ad[0][1]>=2&&ad[0][1]>ad[1][1]){bir=ad[0][0];ns='kapi'}else if(DU[iu]){bir=DU[iu];ns='dosya'}else{bir=en<300?1000:en<8000?10:1;ns='tahmin'}
  const tr=[],G=[...Y.values()].map(y=>{const q={k:y.k,c:y.c,w:y.w,P:new Float32Array(y.P),S:new Uint32Array(y.S),B:new Float32Array(y.B),E:new Uint8Array(y.E),N:new Uint32Array(y.N)};tr.push(q.N.buffer,q.P.buffer,q.S.buffer,q.B.buffer,q.E.buffer);return q});for(const f of DL)for(const q of f.L)tr.push(q.buffer);
  return {v:{G,DL,TX,KT,bb:[bb.min.x-O.x,bb.min.y-O.y,bb.max.x-O.x,bb.max.y-O.y],bir,ns,sur:(d.header&&d.header.version)||'',ozel,xr:[...xr],kesik,top,ns0:NO+1},tr}}
/* bir nesnenin kaç sıra numarası tuttuğu */
function sayac(d){const B={};const bl=ad=>{if(B[ad]!=null)return B[ad];B[ad]=0;const b=d.blocks[ad];let n=0;if(b)for(const e of b.entities)n+=say(e);return B[ad]=n};
  const say=e=>{if(!e||e.invisible)return 0;if(e.type!=='insert')return 1;const b=d.blocks[e.blockName];if(!b||b.xref)return 0;let n=Math.min(200,e.columnCount||1)*Math.min(200,e.rowCount||1)*bl(e.blockName);for(const a of e.attributes||[])n+=say(a);return n};return say}
/* duvar yüzeyleri 3DFACE üçgenleri olarak yazılır (SketchUp hazır yüzey alır); iç kenarlar görünmez. h>0: duvar bu yükseklikte katı yazılır */
function yuzler(d,L,h){const bb=contentBounds(d)||{min:{x:0,y:0},max:{x:1,y:1}},ox=(bb.min.x+bb.max.x)/2,oy=(bb.min.y+bb.max.y)/2,C=[];
  for(const b of L){const V=[],H=[],R=[];for(const h of [b.P,...b.H]){if(R.length)H.push(V.length/2);const s=V.length/2;for(let i=0;i<h.length;i++){V.push(h[i][0],h[i][1]);R.push([s,h.length])}}
    const T=earcut(V,H),kn=(i,j)=>{const [s,n]=R[i];return R[j][0]===s&&((i-s+1)%n===j-s||(j-s+1)%n===i-s)},n=(i,z)=>({x:V[2*i]+ox,y:V[2*i+1]+oy,z:z||0}),ly=b.t===2?'ARMODE_KOLON':'ARMODE_DUVAR';
    if(h>0)for(let i=0;i<R.length;i++){const [s,m]=R[i],j=s+(i-s+1)%m;C.push({type:'face3d',layer:ly,color:{kind:'byLayer'},corners:[n(i),n(j),n(j,h),n(i,h)],invisibleEdges:0})}
    for(const z of h>0?[0,h]:[0])for(let i=0;i<T.length;i+=3){const [p,q,r]=[T[i],T[i+1],T[i+2]];C.push({type:'face3d',layer:ly,color:{kind:'byLayer'},corners:[n(p,z),n(q,z),n(r,z),n(r,z)],invisibleEdges:(kn(p,q)?0:1)|(kn(q,r)?0:2)|4|(kn(r,p)?0:8)})}}
  return C}
/* yalnız kalan nesnelerle yeni dosya: tut[no]=0 atılır, 1 kalır, 2 ekranda çizgisi olmayan nesne. Kısmen kalan blok parçalanır */
export function yaz(d,is){const say=sayac(d),T=is.tut,gz=is.gizli||{},C=[],bir={1:4,10:5,1000:6}[is.bir];
  const temiz=e=>{const q={...e};delete q.handle;delete q.reactors;delete q.xdict;delete q.record;return q},LR={};for(const l of d.layers)LR[l.name]=l;
  function ekle(e0,m,ust,no){if(!e0||e0.invisible)return;const n=say(e0),kt=ust&&(!e0.layer||e0.layer==='0')?ust.k:e0.layer||'0';let v=0,y=0;for(let i=no;i<no+n;i++){if(T[i]===1)v++;else if(T[i]===0)y++}
    if(!v&&(y||is.alan||gz[kt]))return;
    let rk=e0.color;if(ust&&rk&&rk.kind==='byBlock')rk=ust.c;
    if(!y){if(ust&&e0.type==='text'&&e0.attribute==='attdef'&&!e0.constant)return;let e=temiz(e0);if(m)e=transformEntity(toWcs(e),m);e.layer=kt;if(rk)e.color=rk;if(ust&&e.type==='text')delete e.attribute;C.push(e);return}
    if(e0.type!=='insert')return;
    const e=e0.extrusion?toWcs(e0):e0,b=d.blocks[e.blockName],p=b.basePoint||{x:0,y:0},nx=Math.min(200,e.columnCount||1),ny=Math.min(200,e.rowCount||1),ro=e.rotation||0;let c=rk;if(c&&c.kind==='byLayer'&&LR[kt])c=LR[kt].color;const u={k:kt,c};
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const dx=i*(e.columnSpacing||0),dy=j*(e.rowSpacing||0),q={x:e.position.x+dx*Math.cos(ro)-dy*Math.sin(ro),y:e.position.y+dx*Math.sin(ro)+dy*Math.cos(ro),z:0};let M=compose(insertTransform(q,e.scale,ro),translation(-p.x,-p.y));if(m)M=compose(m,M);for(const g of b.entities){ekle(g,M,u,no);no+=say(g)}}
    for(const a of e.attributes||[]){ekle(a,m,u,no);no+=say(a)}}
  let no=0;const kg=!d.entities.length&&d.paperSpace;for(const e of kg?d.paperSpace:d.entities){ekle(e,null,null,no);no+=say(e)}
  if(is.yalnizYuz)C.length=0;const YL=is.yuz&&is.yuz.length?yuzler(d,is.yuz,is.yuk):[];for(const f of YL)C.push(f);
  /* kullanılmayan blok ve katmanlar dosyaya girmez */
  const bl={},kt={'0':1};(function gez(L){for(const e of L){kt[e.layer||'0']=1;const a=e.blockName;if(a&&d.blocks[a]&&!bl[a]){bl[a]=d.blocks[a];gez(d.blocks[a].entities)}if(e.attributes)gez(e.attributes);if(e.graphics)gez(e.graphics)}})(C);
  const N={header:{...d.header,insUnits:bir||d.header.insUnits},layers:d.layers.filter(l=>kt[l.name]).map(l=>({...l,on:true,frozen:false})),linetypes:d.linetypes,textStyles:d.textStyles,blocks:{},entities:C,dimStyles:d.dimStyles,mlineStyles:d.mlineStyles,tableStyles:d.tableStyles,mleaderStyles:d.mleaderStyles,appIds:d.appIds,warnings:[]};
  if(YL.length)[['ARMODE_DUVAR',8],['ARMODE_KOLON',1]].forEach(q=>{if(kt[q[0]]&&!N.layers.some(l=>l.name===q[0]))N.layers.push({name:q[0],color:{kind:'aci',index:q[1]},on:true,frozen:false,locked:false})});
  if(!N.layers.some(l=>l.name==='0'))N.layers.unshift({name:'0',color:{kind:'aci',index:7},on:true,frozen:false,locked:false});
  for(const a in bl){const b={...bl[a]};delete b.xdict;delete b.handle;b.entities=b.entities.map(temiz);N.blocks[a]=b}delete N.header.thumbnail;delete N.header.extMin;delete N.header.extMax;
  if(!C.length)throw new Error('bos');
  if(is.tur==='dxf')return {v:new TextEncoder().encode(writeDxf(N)),n:C.length,u:[]};const w=(is.tur==='dwg2000'?writeDwg2000:writeDwg2018)(N);return {v:w.data||w.bytes||w,n:C.length,u:w.skipped||[]}}
if(typeof self!=='undefined'&&typeof window==='undefined')self.onmessage=e=>{try{if(e.data&&e.data.kat){self.postMessage({ok:1,v:katGeo(e.data.kat)});return}if(e.data&&e.data.yuz){self.postMessage({ok:1,v:duvarYuz(e.data.yuz,e.data.dolgu,e.data.bosluk)});return}if(e.data&&e.data.yaz){const r=yaz(oku(e.data.buf),e.data.yaz),b=r.v.slice();self.postMessage({ok:1,v:b,n:r.n,atla:r.u.length},[b.buffer]);return}const r=isle(oku(e.data));self.postMessage({ok:1,v:r.v},r.tr)}catch(x){self.postMessage({ok:0,h:String(x&&x.message||x)})}};
export {oku,duvarYuz,katGeo};