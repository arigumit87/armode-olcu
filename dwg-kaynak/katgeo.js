/* Kat planı geometrisi: duvar çizgilerinden odalar, kapı / pencere boşlukları, oda adları. Telefon (isci.js) ve ARMODE paneli (katplani.html) aynı dosyayı kullanır.
   Girdi mm, y yukarı: {c:[[x1,y1,x2,y2,tür 1 duvar 2 sıva 4 kolon 8 baca]], f:[{g,L}] tarama, k:[[ [x,y].. ]] kapı çizgileri, p: pencere çizgileri, y:[{x,y,h,t}] yazılar, g:[x0,y0,x1,y1] ekrandaki bölge}
   Çıktı mm, y aşağı, sol üst köşe 0,0: {W:[{P,H}] duvar, B:[{p,ad,m2,kp}] odalar, O:[{t,p,m,g,kn:[{h,e,n,g}]}] boşluklar, dis:[halka], bb} */
import {yuzT,yuzU,yuzIc} from './yuzey.js';
const alan=P=>{let t=0;for(let i=0,j=P.length-1;i<P.length;j=i++)t+=P[j][0]*P[i][1]-P[i][0]*P[j][1];return t/2};
const ADR=/salon|oturma|otur|mutfak|banyo|\bw\.?\s?c\b|tuvalet|lavabo|yatak|çocuk|ebeveyn|ebv|oda\b|odas|antre|\bhol\b|koridor|giriş|balkon|teras|veranda|kiler|vestiyer|giyinme|çalışma|duş|çamaşır|depo|kat holü|sofa|bahçe|ofis|asans[öo]r|merdiven|bedroom|living|kitchen|bath|hall/i;
const kucuk=t=>String(t).toLocaleLowerCase('tr-TR').replace(/i̇/g,'i');
const bas=t=>kucuk(t).replace(/(^|[ .\/(-])(\S)/g,(_,a,b)=>a+b.toLocaleUpperCase('tr-TR')).replace(/\bWc\b/,'WC').trim();
/* birbirinden uzak planlar ayrılır; ekranda en çok görünen alınır */
function kume(c,g){const B=1500,M=new Map(),an=(x,y)=>Math.floor(x/B)*1000003+Math.floor(y/B);
  c.forEach((s,i)=>{const n=Math.max(1,Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/B*2));for(let q=0;q<=n;q++){const a=an(s[0]+(s[2]-s[0])*q/n,s[1]+(s[3]-s[1])*q/n);(M.get(a)||M.set(a,new Set()).get(a)).add(i)}});
  const no=new Int32Array(c.length).fill(-1),gor=new Set();let N=0;
  for(const a0 of M.keys()){if(gor.has(a0))continue;const Q=[a0];gor.add(a0);while(Q.length){const a=Q.pop();for(const i of M.get(a))no[i]=N;for(let x=-1;x<2;x++)for(let y=-1;y<2;y++){const b=a+x*1000003+y;if(M.has(b)&&!gor.has(b)){gor.add(b);Q.push(b)}}}N++}
  if(N<2)return c;const P=new Float64Array(N);c.forEach((s,i)=>{const L=Math.hypot(s[2]-s[0],s[3]-s[1]),x=(s[0]+s[2])/2,y=(s[1]+s[3])/2;P[no[i]]+=L*(g&&x>g[0]&&x<g[2]&&y>g[1]&&y<g[3]?1:.001)});let en=0;for(let i=1;i<N;i++)if(P[i]>P[en])en=i;return c.filter((s,i)=>no[i]===en)}
function sade(R){let Q=R.slice(),d=true;while(d&&Q.length>4){d=false;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])<40){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(i===Q.length-1){Q[0]=m;Q.pop()}else Q.splice(i,2,m);d=true;break}}}
  return Q.filter((q,i)=>{const a=Q[(i-1+Q.length)%Q.length],b=Q[(i+1)%Q.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/L>12})}
function deger(P,x0,y0,x1,y1){for(let i=0;i+1<P.length;i++){let t0=0,t1=1;const [ax,ay]=P[i],dx=P[i+1][0]-ax,dy=P[i+1][1]-ay;if([[-dx,ax-x0],[dx,x1-ax],[-dy,ay-y0],[dy,y1-ay]].every(([p,q])=>{if(!p)return q>=0;const t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}return true}))return true}return false}
export function katGeo(G){
  let c=kume(G.c,G.g);if(!c.length)return null;
  /* dönük proje düzeltilir */
  let sx=0,sy=0;for(const s of c){const L=Math.hypot(s[2]-s[0],s[3]-s[1]),a=Math.atan2(s[3]-s[1],s[2]-s[0])*4;sx+=L*Math.cos(a);sy+=L*Math.sin(a)}
  let ac=-Math.atan2(sy,sx)/4;if(Math.abs(ac)<.002)ac=0;const o=[c[0][0],c[0][1]],co=Math.cos(ac),si=Math.sin(ac),D=q=>{const x=q[0]-o[0],y=q[1]-o[1];return [x*co-y*si,x*si+y*co]};
  c=c.map(s=>[...D([s[0],s[1]]),...D([s[2],s[3]]),s[4]]);let bx=[1e18,1e18,-1e18,-1e18];for(const s of c)bx=[Math.min(bx[0],s[0],s[2]),Math.min(bx[1],s[1],s[3]),Math.max(bx[2],s[0],s[2]),Math.max(bx[3],s[1],s[3])];
  const yk=(q,p)=>q[0]>bx[0]-p&&q[0]<bx[2]+p&&q[1]>bx[1]-p&&q[1]<bx[3]+p,al=L=>(L||[]).map(P=>P.map(D)).filter(P=>P.some(q=>yk(q,1500)));
  const KP=al(G.k),PC=al(G.p),Y=(G.y||[]).map(t=>({t:t.t,h:t.h,q:D([t.x,t.y])})).filter(t=>yk(t.q,0)),F=(G.f||[]).map(f=>({g:f.g,L:f.L.map(P=>P.map(D))})).filter(f=>f.L[0]&&f.L[0].some(q=>yk(q,10)));
  const e=yuzT(c,F),W=yuzU(e,e.F.map(s=>s.t?1:0));if(!W.length)return null;
  const EK=[],HAM=[];for(const w of W)for(const R of [w.P,...w.H]){for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];HAM.push([a[0],a[1],b[0]-a[0],b[1]-a[1]])}const Q=sade(R),n=Q.length;for(let i=0;i<n;i++){const z=Q[(i-1+n)%n],a=Q[i],b=Q[(i+1)%n],d=Q[(i+2)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<60||L>1000)continue;
      const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],cr=(p,q,r)=>{const x1=q[0]-p[0],y1=q[1]-p[1],x2=r[0]-q[0],y2=r[1]-q[1];return (x1*y2-y1*x2)/(Math.hypot(x1,y1)*Math.hypot(x2,y2)||1)};if(cr(z,a,b)<.6||cr(a,b,d)<.6)continue;EK.push({a,b,L,u,n:[u[1],-u[0]],bo:Math.min(Math.hypot(a[0]-z[0],a[1]-z[1]),Math.hypot(d[0]-b[0],d[1]-b[1]))})}}
  const isin=(x,y,n)=>{let en=1e9;for(const h of HAM){const w=n[0]*h[3]-n[1]*h[2];if(Math.abs(w)<1e-6)continue;const t=((h[0]-x)*h[3]-(h[1]-y)*h[2])/w,s=((h[0]-x)*n[1]-(h[1]-y)*n[0])/w;if(t>30&&t<en&&s>=0&&s<=1)en=t}return en};
  /* kapı açılış yayları: merkez = menteşe */
  const YAY=[];for(const P of KP){if(P.length<5)continue;const a=P[0],m=P[P.length>>1],b=P[P.length-1],d=2*(a[0]*(m[1]-b[1])+m[0]*(b[1]-a[1])+b[0]*(a[1]-m[1]));if(Math.abs(d)<1)continue;const s=q=>q[0]*q[0]+q[1]*q[1],x=(s(a)*(m[1]-b[1])+s(m)*(b[1]-a[1])+s(b)*(a[1]-m[1]))/d,y=(s(a)*(b[0]-m[0])+s(m)*(a[0]-b[0])+s(b)*(m[0]-a[0]))/d,R=Math.hypot(a[0]-x,a[1]-y),K=Math.hypot(b[0]-a[0],b[1]-a[1]);if(R<300||R>1500||K<R*.9||K>R*1.75)continue;YAY.push({x,y,R,a,b})}
  const O=[];
  for(const q of EK){const v=[.2,.5,.8].map(t=>isin(q.a[0]+(q.b[0]-q.a[0])*t,q.a[1]+(q.b[1]-q.a[1])*t,q.n)).sort((a,b)=>a-b),g=v[1];if(g<450||g>4500||Math.min(v[1]-v[0],v[2]-v[1])>60)continue;
    let u0=0,u1=q.L;const kars=EK.find(r=>r!==q&&r.n[0]*q.n[0]+r.n[1]*q.n[1]<-.98&&Math.abs((r.a[0]-q.a[0])*q.n[0]+(r.a[1]-q.a[1])*q.n[1]-g)<80&&(()=>{const s=[r.a,r.b].map(z=>(z[0]-q.a[0])*q.u[0]+(z[1]-q.a[1])*q.u[1]).sort((a,b)=>a-b);return Math.min(q.L,s[1])-Math.max(0,s[0])>50&&(u0=Math.max(0,s[0]),u1=Math.min(q.L,s[1]),true)})());
    if(u1-u0>520||u1-u0<50)continue;const N=(u,t)=>[q.a[0]+q.u[0]*u+q.n[0]*t,q.a[1]+q.u[1]*u+q.n[1]*t],Lk=p=>[(p[0]-q.a[0])*q.u[0]+(p[1]-q.a[1])*q.u[1],(p[0]-q.a[0])*q.n[0]+(p[1]-q.a[1])*q.n[1]],m=N((u0+u1)/2,g/2);
    if(O.some(r=>Math.hypot(r.m[0]-m[0],r.m[1]-m[1])<300))continue;
    const say=L=>L.reduce((t,P)=>t+(deger(P.map(Lk),u0-40,g*.15,u1+40,g*.85)?1:0),0),kn=say(KP),pn=say(PC);if(!kn&&!pn&&(g>1850||q.bo<400))continue;
    const S={t:pn>kn?'pencere':kn?'surme':'gecis',m,g,p:[N(u0,0),N(u0,g),N(u1,g),N(u1,0)],o:[N((u0+u1)/2,0),N((u0+u1)/2,g)],kn:[],yn:[N(u0-150,g/2),N(u1+150,g/2)]};
    if(kn){const ys=YAY.map(y=>({y,l:Lk([y.x,y.y])})).filter(z=>z.l[0]>u0-260&&z.l[0]<u1+260&&z.l[1]>-260&&z.l[1]<g+260&&z.y.R<g*1.3),cf=ys.length>1&&ys.some(z=>z.l[1]<g/2)&&ys.some(z=>z.l[1]>=g/2),iki=[];
      for(const z of ys){const A=Lk(z.y.a),B=Lk(z.y.b),mu=(u0+u1)/2,ak=Math.abs(A[0]-mu)>Math.abs(B[0]-mu)?A:B,ust=ak[0]>mu,bs=z.l[1]<g/2;if(iki.includes(bs))continue;iki.push(bs);const tot=ys.reduce((t,w)=>t+w.y.R,0),gg=cf?g*z.y.R/tot:g,U=ust?u1:u0;S.kn.push({h:N(U,bs?0:g),e:N(U,bs?gg:g-gg),n:N(U+(ust?1:-1)*1000,bs?0:g),g:gg})}
      if(S.kn.length)S.t='kapi';else if(g<=1200){S.t='kapi';S.oto=1}}
    O.push(S)}
  /* odalar */
  const S2=[],ek=(a,b)=>S2.push([a[0],a[1],b[0],b[1],1]);for(const w of W)for(const R of [w.P,...w.H])R.forEach((a,i)=>ek(a,R[(i+1)%R.length]));for(const q of O)q.p.forEach((a,i)=>ek(a,q.p[(i+1)%4]));
  const e2=yuzT(S2,[]),ic=(w,p)=>[w.P,...w.H].reduce((r,R)=>r!==yuzIc(R,p[0],p[1]),false);let n=0;
  const tur=e2.F.map(s=>{if(W.some(w=>ic(w,s.c)))return 1;if(O.some(q=>yuzIc(q.p,s.c[0],s.c[1])))return 2;let a=Math.abs(s.a);for(const h of s.H)a-=Math.abs(alan(h));return a>8e5&&s.en>600?100+n++:3});
  const YZ=yuzU(e2,tur),dis=yuzU(e2,tur.map(()=>1)).map(q=>q.P);
  const B=YZ.filter(q=>q.t>=100).map(q=>({p:q.P,m2:(Math.abs(alan(q.P))-q.H.reduce((t,h)=>t+Math.abs(alan(h)),0))/1e6,ad:'',kp:0}));if(!B.length)return null;
  B.sort((a,b)=>b.m2-a.m2);
  for(const q of O){q.od=q.yn.map(p=>B.findIndex(b=>yuzIc(b.p,p[0],p[1])));q.od.forEach(i=>{if(i>=0&&q.t!=='pencere')B[i].kp=1});
    if(q.oto){/* yayı çizilmemiş kapı küçük odaya açılır */const [x,y]=q.od,s=x<0?1:y<0?0:x>y?0:1,k=s?[q.p[3],q.p[2]]:[q.p[0],q.p[1]],t=s?q.p[0]:q.p[3],L=Math.hypot(k[0][0]-t[0],k[0][1]-t[1])||1;q.kn=[{h:k[0],e:k[1],n:[k[0][0]+(k[0][0]-t[0])/L*1000,k[0][1]+(k[0][1]-t[1])/L*1000],g:q.g}]}}
  for(const b of B){const l=Y.filter(t=>ADR.test(kucuk(t.t))&&t.t.length<32&&yuzIc(b.p,t.q[0],t.q[1])).sort((p,q)=>(/salon|oturma/.test(kucuk(q.t))-/salon|oturma/.test(kucuk(p.t)))||q.h-p.h||q.q[1]-p.q[1]);if(l.length){let a=l[0].t;const alt=l.slice(1).find(t=>Math.abs(t.q[0]-l[0].q[0])<1500&&l[0].q[1]-t.q[1]>0&&l[0].q[1]-t.q[1]<l[0].h*2.6&&/^oda/i.test(kucuk(t.t)));if(alt)a+=' '+alt.t;b.ad=bas(a.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 .\/-]/g,' ').replace(/\s+/g,' '))}}
  /* y aşağı, köşe 0,0 */
  let x0=1e18,y1=-1e18,x1=-1e18,y0=1e18;for(const R of dis)for(const q of R){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
  const z=q=>[Math.round(q[0]-x0),Math.round(y1-q[1])],yn=q=>{const h=z(q.h),k=z(q.n);return {h,e:z(q.e),n:[(k[0]-h[0])/1000,(k[1]-h[1])/1000],g:Math.round(q.g)}};
  return {W:W.concat(YZ.filter(q=>q.t===3)).map(w=>({P:w.P.map(z),H:w.H.map(h=>h.map(z)),s:w.t===3?1:0})),B:B.map(b=>({p:b.p.map(z),ad:b.ad,m2:Math.round(b.m2*100)/100,kp:b.kp})),O:O.map(q=>({t:q.t,g:Math.round(q.g),p:q.p.map(z),m:q.o.map(z),kn:q.kn.map(yn)})),dis:dis.map(R=>R.map(z)),bb:[0,0,Math.round(x1-x0),Math.round(y1-y0)]}}
