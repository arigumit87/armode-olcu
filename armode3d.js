/* ARMODE 3B modül oluşturucu.
   Her parça createSolidPanel ile kapalı bir kutudur (BoxGeometry); yüzeyler opaktır (yalnız reflekte cam yarı saydam).
   Ölçüler mm. u: modül soldan sağa, e: duvardan odaya, z: yerden yukarı. */
(function(){
'use strict';
var T=18,ARK=4,HAM='#c9a46e',renderer=null,MAT={},TEX=null,IMG=null,EDGE=null,LIGHTS=null;
if(!window.THREE)return;

function createSolidPanel(w,h,d,material){return new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material)}

var DOKU={},DY=false;
/* dokuyu parçanın gerçek mm ölçüsüne göre döşe: her parçada aynı büyüklük, parçalar arasında devam eder */
function dokuUV(geo,w,h,d,off,boy,yatay){var uv=geo.attributes.uv,F=[[d,h,off[1],off[2]],[d,h,off[1],off[2]],[w,d,off[0],off[1]],[w,d,off[0],off[1]],[w,h,off[0],off[2]],[w,h,off[0],off[2]]];
  for(var i=0;i<uv.count;i++){var f=F[(i/4)|0],a=f[2]+uv.getX(i)*f[0],b=f[3]+uv.getY(i)*f[1];if(yatay){var t=a;a=b;b=t}uv.setXY(i,a/boy[0],b/boy[1])}uv.needsUpdate=true}
function dokuMat(col){var i=DOKU[col];
  if(!i||!i.complete||!i.naturalWidth)return null;
  if(!MAT[col]){var t=new THREE.Texture(i);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;
    MAT[col]=new THREE.MeshStandardMaterial({map:t,roughness:1,metalness:0,transparent:false,opacity:1,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    var en=col==='url(#ahsd)'?300:600;MAT[col].userData.boy=[en,en*i.naturalHeight/i.naturalWidth]}
  return MAT[col]}
function mat(col,cam){
  if(col.charAt(0)==='u'){var dm=dokuMat(col);if(dm)return dm;col='#b08d62'}
  var k=col+(cam?'/c':'');
  if(!MAT[k])MAT[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:1,metalness:0,
    transparent:!!cam,opacity:cam?0.45:1.0,side:THREE.DoubleSide,depthWrite:true,depthTest:true,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  return MAT[k];
}
/* 3B çizimde dolaplar ışıktan etkilenmeyen tam beyaz */
function beyaz(){if(!MAT.beyaz)MAT.beyaz=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});return MAT.beyaz}
/* cihaz yüzeyleri: paslanmaz çelik ve siyah cam (resim bir kez çizilir) */
var KIL=false;
function yuzey(ad){var k='fx-'+ad;if(MAT[k])return MAT[k];var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),gr,i;
  if(ad==='cam'){g.fillStyle='#0c1117';g.fillRect(0,0,256,256);gr=g.createLinearGradient(0,256,256,0);[[0,0],[.42,0],[.52,.20],[.60,.05],[.66,.13],[.76,0],[1,0]].forEach(function(q){gr.addColorStop(q[0],'rgba(190,210,230,'+q[1]+')')});g.fillStyle=gr;g.fillRect(0,0,256,256)}
  else{gr=g.createLinearGradient(0,0,256,0);(ad==='celik'?[[0,'#8f969e'],[.22,'#d9dde1'],[.4,'#b4bac1'],[.68,'#eef0f2'],[1,'#9aa1a9']]:[[0,'#5d646d'],[.3,'#a7adb4'],[.55,'#6f767f'],[1,'#8b929a']]).forEach(function(q){gr.addColorStop(q[0],q[1])});g.fillStyle=gr;g.fillRect(0,0,256,256);
    for(i=0;i<256;i+=2){g.fillStyle='rgba('+((i*37)%5<2?'255,255,255':'60,70,80')+','+(0.03+((i*53)%7)/90)+')';g.fillRect(0,i,256,1)}}
  var t=new THREE.Texture(c);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;
  return MAT[k]=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})}
/* çamaşır / kurutma makinesi ön yüzü: panel ve cam resim olarak bir kez çizilir */
function makineMat(tur,W,H,cam){var k='mk-'+tur+(cam?'-c':'-'+Math.round(W)+'x'+Math.round(H));if(MAT[k])return MAT[k];
  var c=document.createElement('canvas'),K=tur==='kurutma',g,gr,i,a;
  function kutu(x,y,w,h,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill()}
  function d(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  function gec(x0,y0,x1,y1,l){var q=g.createLinearGradient(x0,y0,x1,y1);l.forEach(function(s){q.addColorStop(s[0],s[1])});return q}
  if(cam){c.width=c.height=512;g=c.getContext('2d');var m=256;
    d(m,m,256,'#14181e');d(m,m,240,'#2b313a');
    gr=g.createRadialGradient(m,m+30,20,m,m,220);(K?[[0,'#565e69'],[.6,'#353b44'],[1,'#14171c']]:[[0,'#4b6785'],[.6,'#243a55'],[1,'#0e1724']]).forEach(function(s){gr.addColorStop(s[0],s[1])});d(m,m,218,gr);
    [[150,28],[105,20],[60,12]].forEach(function(q){for(i=0;i<q[1];i++){a=i*Math.PI*2/q[1];d(m+q[0]*Math.cos(a),m+q[0]*Math.sin(a),7,'rgba(8,12,20,.75)');d(m+q[0]*Math.cos(a)-1.5,m+q[0]*Math.sin(a)-2,3,'rgba(200,220,240,.45)')}});
    g.strokeStyle='rgba(210,230,250,.20)';g.lineWidth=14;for(i=0;i<3;i++){a=i*Math.PI*2/3-1.2;g.beginPath();g.moveTo(m,m);g.lineTo(m+185*Math.cos(a),m+185*Math.sin(a));g.stroke()}
    g.lineCap='round';g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=26;g.beginPath();g.arc(m,m,192,3.5,4.55);g.stroke();
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=12;g.beginPath();g.arc(m,m,188,.35,1.15);g.stroke()}
  else{var w=c.width=600,h=c.height=Math.max(300,Math.round(600*H/W));g=c.getContext('2d');var p=h*.17,y=function(q){return p*q};
    g.fillStyle=gec(0,0,w,0,[[0,'#e4e8ec'],[.08,'#fbfcfd'],[.75,'#f3f5f7'],[1,'#dde1e6']]);g.fillRect(0,0,w,h);
    g.fillStyle='#c3c9d1';g.fillRect(0,p,w,3);g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,p+3,w,8);
    kutu(28,y(.18),170,y(.66),10,'#c3c9d1');kutu(31,y(.21),164,y(.58),9,gec(0,y(.2),0,y(.8),[[0,'#ffffff'],[1,'#e6e9ed']]));kutu(75,y(.64),76,y(.09),5,'#aab2bc');
    g.textAlign='center';g.fillStyle='#8a929d';g.font='600 '+Math.round(p*.11)+'px sans-serif';g.fillText(K?'SU HAZNESİ':'I     II     ✿',113,y(.42));
    var kx=282,ky=y(.52),R=y(.27);for(i=0;i<11;i++){a=Math.PI*(.85+i*.13);d(kx+R*1.42*Math.cos(a),ky+R*1.42*Math.sin(a),3,'#6b7280')}
    d(kx+2,ky+5,R+2,'rgba(0,0,0,.18)');d(kx,ky,R,gec(kx-R,ky-R,kx+R,ky+R,[[0,'#ffffff'],[.5,'#aeb5be'],[1,'#e9ecef']]));d(kx,ky,R*.72,gec(kx-R,ky+R,kx+R,ky-R,[[0,'#c9cfd6'],[1,'#fdfdfe']]));kutu(kx-3,ky-R*.68,6,R*.34,3,'#374151');
    kutu(362,y(.14),212,y(.46),8,'#0b1017');g.fillStyle='#8fdcff';g.font='700 '+Math.round(p*.26)+'px monospace';g.fillText(K?'1:45':'1:28',440,y(.47));
    g.font='600 '+Math.round(p*.1)+'px sans-serif';g.fillStyle='#38bdf8';g.fillText(K?'PAMUK':'40°  1200',530,y(.33));g.fillText('●  ●  ○',530,y(.47));
    for(i=0;i<5;i++){d(382+i*43,y(.77)+2,13,'rgba(0,0,0,.14)');d(382+i*43,y(.77),13,gec(0,y(.7),0,y(.85),[[0,'#ffffff'],[1,'#c6ccd4']]))}
    var az=h*.915;g.fillStyle='#c3c9d1';g.fillRect(0,az,w,3);
    if(K){for(i=0;i<11;i++)kutu(318+i*23,az+h*.018,11,h*.048,5,'#8d96a1')}else{kutu(408,az+h*.014,150,h*.056,6,'#cfd4da');kutu(411,az+h*.017,144,h*.05,5,'#f4f6f8')}}
  var t=new THREE.Texture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
  return MAT[k]=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})}
/* TV ekranı: dağ ve göl manzarası, cam yansımalı */
function ekranMat(){if(MAT.ekran)return MAT.ekran;var c=document.createElement('canvas'),g,i;c.width=960;c.height=540;g=c.getContext('2d');
  function gr(y0,y1,l){var q=g.createLinearGradient(0,y0,0,y1);l.forEach(function(s){q.addColorStop(s[0],s[1])});return q}
  function cok(p,col){g.fillStyle=col;g.beginPath();p.forEach(function(v,k){g[k?'lineTo':'moveTo'](v[0],v[1])});g.closePath();g.fill()}
  function sirt(y,amp,seed,col){var p=[[0,540],[0,y]];for(var x=0;x<=960;x+=12)p.push([x,y-amp*(Math.abs(Math.sin(x*.0061+seed))*.7+Math.abs(Math.sin(x*.019+seed*3))*.22+Math.abs(Math.sin(x*.071+seed*7))*.08)]);p.push([960,540]);cok(p,col)}
  g.fillStyle=gr(0,340,[[0,'#2f6fb4'],[1,'#cfe8f8']]);g.fillRect(0,0,960,540);
  for(i=0;i<26;i++){g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.ellipse((i*173)%960,40+(i*37)%90,60+(i%5)*18,10+(i%3)*5,0,0,7);g.fill()}
  sirt(330,230,0.9,gr(100,330,[[0,'#eef4fa'],[.28,'#8aa4c0'],[1,'#4d6c8c']]));sirt(345,130,2.6,gr(210,345,[[0,'#56788a'],[1,'#335a5e']]));sirt(370,70,4.1,'#24463a');
  g.fillStyle=gr(365,540,[[0,'#6fa8c8'],[1,'#17405c']]);g.fillRect(0,365,960,175);
  for(i=0;i<140;i++){g.fillStyle='rgba(220,240,255,'+(.05+(i%7)*.02)+')';g.fillRect((i*131)%930,370+(i*53)%165,14+(i%9)*7,2)}
  for(i=0;i<90;i++){var x=(i*47)%960,h=18+(i*29)%34,y=368+(i%4)*3;if(x<300||x>660)cok([[x-h*.28,y],[x,y-h],[x+h*.28,y]],'#163026')}
  cok([[0,0],[360,0],[120,540],[0,540]],'rgba(255,255,255,.06)');
  var t=new THREE.Texture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;
  return MAT.ekran=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})}
function tezgahMat(){
  if(!TEX&&IMG&&IMG.complete&&IMG.naturalWidth){
    TEX=new THREE.Texture(IMG);TEX.colorSpace=THREE.SRGBColorSpace;TEX.wrapS=TEX.wrapT=THREE.RepeatWrapping;TEX.anisotropy=4;TEX.needsUpdate=true;
  }
  if(!TEX)return mat('#eef0f1');
  if(!MAT.tzg)MAT.tzg=new THREE.MeshStandardMaterial({map:TEX,roughness:1,metalness:0,transparent:false,opacity:1,side:THREE.DoubleSide,depthWrite:true,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  MAT.tzg.userData.boy=[4800,2409];return MAT.tzg;
}

/* bir modülün yerel eksenlerine panel koyan yardımcı */
function yerlestirici(grup,f,kil){
  var U=new THREE.Vector3(f.ux,-f.uy,0),N=new THREE.Vector3(f.nx,-f.ny,0),Z=new THREE.Vector3(0,0,1),
      rot=new THREE.Matrix4().makeBasis(U,Z,new THREE.Vector3().crossVectors(U,Z));
  var yer=function(u0,u1,e0,e1,z0,z1,m,kenarsiz,tepe,gon){
    var w=u1-u0,h=z1-z0,d=e1-e0;if(!(w>0.5&&h>0.5&&d>0.5))return;
    if(kil){if(typeof m==='string'){if(m!=='#111111'&&m.charAt(0)!=='u')m=m===kil.kulp?'#64748b':(kil.ic[m]||'#ffffff');if(m==='#ffffff')m=beyaz()}else if(!m.map&&!m.transparent&&!kenarsiz)m=beyaz()}
    if(KIL&&m==='#ffffff')m=beyaz();
    var p=createSolidPanel(w,h,d,typeof m==='string'?mat(m):m),um=(u0+u1)/2,em=(e0+e1)/2,M2=p.material;
    if(M2.map&&M2.userData.boy)dokuUV(p.geometry,w,h,d,[u0,e0,M2===MAT.tzg?z0-1480:z0],(M2===MAT.tzg?M2.userData.boy:M2.userData.boy.map(function(x){return x*(window.DKO||1)})),DY&&M2!==MAT.tzg);
    if(tepe){ /* üstü daralan kapalı gövde (davlumbaz): yanlardan tepe[0], önden tepe[1] mm */
      var s=Math.sign(new THREE.Vector3().crossVectors(U,Z).dot(N))||1,v=p.geometry.attributes.position;
      for(var i=0;i<v.count;i++)if(v.getY(i)>0){v.setX(i,v.getX(i)*(w-2*tepe[0])/w);if(v.getZ(i)*s>0)v.setZ(i,v.getZ(i)-tepe[1]*s)}
      v.needsUpdate=true;p.geometry.computeBoundingSphere()}
    if(gon){ /* 45° gönye: 'L' sol dikme, 'R' sağ dikme (üst uç içe kesik), 'U' üst tabla (alt yüz iki uçtan kısa) */
      var gv=p.geometry.attributes.position,hw=w/2,hh=h/2;
      for(var gi=0;gi<gv.count;gi++){var gx=gv.getX(gi),gy=gv.getY(gi);
        if(gon==='L'&&gy>0&&gx>0)gv.setY(gi,gy-w);else if(gon==='R'&&gy>0&&gx<0)gv.setY(gi,gy-w);
        else if(gon==='U'&&gy<0){gv.setX(gi,gx<0?gx+h:gx-h)}}
      gv.needsUpdate=true;p.geometry.computeBoundingSphere()}
    p.quaternion.setFromRotationMatrix(rot);
    p.position.set(f.x+U.x*um+N.x*em,f.y+U.y*um+N.y*em,(z0+z1)/2);
    if(!kenarsiz){var l=new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry),EDGE);p.add(l)}
    grup.add(p);
  };
  /* yuvarlak kapalı parça (ocak beki, düğme) */
  yer.yuvarlak=function(um,em,z0,z1,r,m,r2){if(kil&&typeof m==='string'&&m!=='#111111')m=beyaz();var p=new THREE.Mesh(new THREE.CylinderGeometry(r2||r,r,z1-z0,24),typeof m==='string'?mat(m):m);p.quaternion.setFromRotationMatrix(rot);p.position.set(f.x+U.x*um+N.x*em,f.y+U.y*um+N.y*em,(z0+z1)/2);grup.add(p)};
  /* küçük kutular tek parçada birleşir (ocak ızgarası): sahneyi yormaz. K: [u0,u1,e0,e1,z0,z1] */
  yer.birlesik=function(K,m){var P=[],N_=[],I=[],n=0,V=new THREE.Vector3(),ters=new THREE.Vector3().crossVectors(U,Z).dot(N)<0?-1:1;
    K.forEach(function(k){var b=new THREE.BoxGeometry(k[1]-k[0],k[5]-k[4],k[3]-k[2]),a=b.attributes,i;for(i=0;i<a.position.count;i++){P.push(a.position.getX(i)+(k[0]+k[1])/2,a.position.getY(i)+(k[4]+k[5])/2,a.position.getZ(i)+ters*(k[2]+k[3])/2);N_.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))}
      for(i=0;i<b.index.count;i++)I.push(b.index.getX(i)+n);n+=a.position.count;b.dispose()});
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N_,3));g.setIndex(I);
    var p=new THREE.Mesh(g,typeof m==='string'?mat(m):m);p.quaternion.setFromRotationMatrix(rot);p.position.set(f.x,f.y,0);grup.add(p)};
  /* yuvarlak makine kapağı: krom çember + conta + tamburlu cam */
  yer.kapak=function(um,e,z,R,tur){var on=new THREE.Vector3().crossVectors(U,Z).dot(N)<0;
    var koy=function(g,m,de){var p=new THREE.Mesh(g,m);p.quaternion.setFromRotationMatrix(rot);if(on)p.rotateY(Math.PI);p.position.set(f.x+U.x*um+N.x*(e+de),f.y+U.y*um+N.y*(e+de),z);grup.add(p)};
    koy(new THREE.CircleGeometry(R*.82,48),makineMat(tur,0,0,true),3);
    koy(new THREE.TorusGeometry(R*.89,R*.11,14,64),yuzey('celik'),12);
    koy(new THREE.TorusGeometry(R*.76,R*.045,10,64),yuzey('koyu'),8);
    koy(new THREE.TorusGeometry(R*1.02,R*.022,8,64),mat('#c3c9d1'),4);
    yer(um+R*.82,um+R*.98,e,e+38,z-R*.22,z+R*.22,yuzey('celik'))};
  return yer;
}

/* kapak gizliyken iç gövde bir ton koyu: raf ve arkalık derinliği okunsun */
function koyu(c,k){if(typeof c!=='string'||c.charAt(0)!=='#'||c.length!==7)return c;
  return '#'+[1,3,5].map(function(i){return ('0'+Math.round(parseInt(c.substr(i,2),16)*k).toString(16)).slice(-2)}).join('')}

/* ---- mobilya kuralları ---- */
function cekSayisi(it){var n=it.not||'',mt=it.mt||'alt';
  return /[Tt]ek çekmeceli/.test(n)?1:/3 çekmeceli/.test(n)?3:/2 çekmeceli/.test(n)?2:/^[emv]?cek[234]$/.test(mt)?+mt.slice(-1):mt==='tv'?Math.max(1,Math.round((it.gen||800)/600)):0}
function kapakSayisi(it){var mt=it.mt||'alt',n=it.not||'',G=it.gen||800;
  if(mt==='tek'||mt==='ustt'||mt==='u2tek'||/^(malt1|eorta1|eust1|elb1|valt1|vorta1|vust1|ves1)$/.test(mt)||/üst tek kapaklı|Kombi · alt tek kapaklı|Kombi dolabı · tek modül/.test(n))return 1;
  if(mt==='ukalk'||mt==='u2kalk')return G<=450?1:2;
  if(mt==='kap2'||mt==='u2kap'||mt==='u2cam'||mt==='ust'||mt==='ustcam'||mt==='havlu'||mt==='kiler')return G<(mt==='kiler'?601:300)?1:2;
  if(/2 kapaklı/.test(n)||{alt:1,evyed:1,dust:1,boy:1,elb:1,ves:1,lav:1,asp:1,valt:1,vust:1,vorta:1,eorta:1,malt:1,must:1,must2:1,malt1:1,eorta1:1,eust1:1,elb1:1,elbk:1,valt1:1,vorta1:1,vust1:1,ves1:1,vesk:1}[mt])return G<=450?1:Math.max(2,Math.round(G/450));
  return 0}

function cekmeceKutusu(P,it,G,D,z0,z1,renk){
  var ray=it.ray||KAYAR.ray,kasa=it.kasa||KAYAR.kasa,bos=ray==='telescopic'?13:5,
      R=calcDrawer((G-(it.ickal&&it.ickal.sol?50:0)-(it.ickal&&it.ickal.sag?50:0))/10,D/10,ray,kasa,false),L=R.rayD*10,
      ik=it.ickal||{},u0=T+bos+(ik.sol?50:0),u1=G-T-bos-(ik.sag?50:0),e1=D-2,e0=Math.max(ARK+2,e1-L),za=z0+25,
      hon=Math.min(kasa==='bordered'?180:98,z1-za-15),hyan=Math.min(kasa==='bordered'?180:110,z1-za-15);
  P(u0,u1,e0,e1,za,za+ARK,renk);
  P(u0,u0+T,e0,e1,za+ARK,za+hyan,renk);P(u1-T,u1,e0,e1,za+ARK,za+hyan,renk);
  P(u0+T,u1-T,e0,e0+T,za+ARK,za+hon,renk);P(u0+T,u1-T,e1-T,e1,za+ARK,za+hon,renk);
}

/* arkalık: gövdenin arkasına biner (yan, tabla, raf kenarlarıyla iç içe girmez); arka yüzü ham MDFLam renginde */
function arkalik(P,u0,u1,z0,z1,renk){P(u0,u1,0,0.8,z0,z1,HAM,true);P(u0,u1,0.8,ARK,z0,z1,renk)}
function govde(P,it,x){
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,I0=Z+x.baza,c=x.govde,alt=Z===0&&Tz<=1000,hb=Tz-I0,ark=it.mt!=='evyed'&&it.mt!=='cam'&&!it.arkasiz,a0=ark?ARK:0;
  if(alt){ /* yan dikmeler alt tablanın üstüne biner; üstte 8 cm iki kayıt */
    P(0,G,a0,D,I0,I0+T,c);P(0,T,a0,D,I0+T,Tz,c);P(G-T,G,a0,D,I0+T,Tz,c);
    P(T,G-T,D-80,D,Tz-T,Tz,c);P(T,G-T,a0,a0+T,Tz-80,Tz,c);
  }else{
    P(0,T,a0,D,I0,Tz,c);P(G-T,G,a0,D,I0,Tz,c);P(T,G-T,a0,D,Tz-T,Tz,c);P(T,G-T,a0,D,I0,I0+T,c);
  }
  if(ark){
    if(alt)arkalik(P,10,G-10,I0,I0+Math.min(ARMODE.BACK_H*10,hb-50),x.arka);
    else arkalik(P,10,G-10,I0+10,Tz-10,x.arka);
  }
  if(x.baza&&!x.bazaSerit)yatayKoy(P,0,G,D-40-T,D-40,Z,I0,x.bazaRenk);
  var ik=it.ickal;if(ik){[[ik.sol,T,T+50],[ik.sag,G-T-50,G-T]].forEach(function(q){if(q[0])P(q[1],q[2],D-430,D-80,I0+T,Tz-T,x.govde)})}
  return alt;
}

/* kapak + kulp. sol: kulp solda */
/* render: kapağın dört kenarında içeri doğru yumuşayan gölge (pah / derinlik hissi) */
var KRN=false,KG=null;
function kenarGolge(P,x,u0,u1,z0,z1){
  if(!KG)KG=[[0,3,.30],[3,6,.19],[6,9,.12],[9,12,.07],[12,15,.04],[15,18,.018]].map(function(q){return [q[0],q[1],new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:q[2],depthWrite:false})]});
  var e=x.D+T+.6;
  KG.forEach(function(q){var a=q[0],b=q[1],m=q[2];if(u1-u0<2*b+20||z1-z0<2*b+20)return;
    P(u0+a,u1-a,e,e+.8,z0+a,z0+b,m,true);P(u0+a,u1-a,e,e+.8,z1-b,z1-a,m,true);
    P(u0+a,u0+b,e,e+.8,z0+b,z1-b,m,true);P(u1-b,u1-a,e,e+.8,z0+b,z1-b,m,true)});
}
function kapak(P,x,u0,u1,z0,z1,kulp){
  if(x.gizli)return;
  P(u0,u1,x.D,x.D+T,z0,z1,x.kapakRenk);
  if(KRN)kenarGolge(P,x,u0,u1,z0,z1);
  if(kulp&&!x.gola)P(kulp[0],kulp[1],x.D+T,x.D+T+20,kulp[2],kulp[3],x.kulpRenk,true);
}
function camKapak(P,x,u0,u1,z0,z1){
  if(x.gizli)return;
  var f=20,D=x.D;
  P(u0,u0+f,D,D+T,z0,z1,'#111111');P(u1-f,u1,D,D+T,z0,z1,'#111111');
  P(u0+f,u1-f,D,D+T,z0,z0+f,'#111111');P(u0+f,u1-f,D,D+T,z1-f,z1,'#111111');
  P(u0+f,u1-f,D+7,D+11,z0+f,z1-f,mat('#bfd9e6',true),true);
}

/* yatay gola (L/C) profili: kapağın arkasında, girintili */
function golaYatay(P,x,z){if(x.gizli)return;P(0,x.G,x.D,x.D+3,z-30,z-4,'#6b7280');P(0,x.G,x.D+3,x.D+14,z-8,z-4,'#9aa3ae')}
function cekOn(P,x,u0,u1,za,zu,kulp){ /* çekmece klapası: golada üstte profil boşluğu */
  if(x.acik)return;
  if(x.gola){golaYatay(P,x,zu);kapak(P,x,u0,u1,za,zu-33)}else kapak(P,x,u0,u1,za,zu-3,kulp)}
/* gardırop gizli çekmece: kabin ön hizasından 8 cm içeride, yanlarda 5 cm U kalınlaştırma */
function gizliCek(P,it,x,za){
  var n=it.gcek||0,G=x.G,D=x.D,c=x.govde,H=n*203+24,zu=za+H,on=D-80,ar=on-350,k=T+50;
  /* gizli klapa: (varsa gizli çekmecelerin üstünde) 30 cm, gövde renginde, 8 cm içeride */
  if(it.gklapa&&G>=300){var kz=za+(n&&G>=400&&zu<=x.Tz-T?H:0),ku=kz+300,on_=D-80;
    if(ku+T<=x.Tz-T){P(T,G-T,ARK,on_,kz,kz+T,c);P(T+3,G-T-3,on_-T,on_,kz+T+3,ku-3,c);P(T,G-T,ARK,on_,ku,ku+T,c)}}
  if(!n||G<400||zu>x.Tz-T)return;
  [[T,k,k-T],[G-k,G-T,G-k]].forEach(function(q){P(q[0],q[1],on-T,on,za,zu,c);P(q[0],q[1],ar,ar+T,za,zu,c);P(q[2],q[2]+T,ar+T,on-T,za,zu,c)});
  var ray=it.ray||KAYAR.ray,bos=(ray==='telescopic'?13:5),R=calcDrawer(G/10,D/10,ray,it.kasa||KAYAR.kasa,true),L=R.rayD*10,
      u0=k+bos,u1=G-k-bos,e1=on-T,e0=Math.max(ARK+2,e1-L);
  for(var i=0;i<n;i++){var z=za+12+i*203;
    P(k+3,G-k-3,e1,on,z,z+200,c); /* gizli çekmece ve klapası gövde renginde */
    P(u0,u1,e0,e1,z+20,z+24,c);P(u0,u0+T,e0,e1,z+24,z+130,c);P(u1-T,u1,e0,e1,z+24,z+130,c);P(u0+T,u1-T,e0,e0+T,z+24,z+110,c)}
}

/* bir bölmeyi n kapağa böler: üstte 3 mm, altta 0, aralar 3 mm */
function kapakSirasi(P,it,x,za,zu,n,kulpYeri,cam){
  if(!n||it.ktip==='acik')return;
  if(it.ktip==='cam')cam=true;
  var yon=it.yon;if(yon==='cift'&&x.G>=300)n=2;else if(yon==='kalkar'){n=1;kulpYeri='yatay'}
  var bs=Math.max(x.kalSol?3:1.5,x.ins[0]),bg=Math.max(x.kalSag?3:1.5,x.ins[1]);
  if(it.mt==='ukalk'||it.mt==='u2kalk'){ /* kalkar: üst 2'de ve 50 cm'den alçakta tek kapak, yüksekte alt + üst kapak; kulp kapağın ortasında yatay */
    if(x.G-bs-bg<100)return;
    var zm=(za+zu)/2,wk=x.G-bs-bg,cx=(bs+x.G-bg)/2,zs=/^u2/.test(it.mt)||it.yuk<500?[[za,zu-3]]:[[za,zm-1.5],[zm+1.5,zu-3]];
    for(var q=0;q<zs.length;q++){var a0=zs[q][0],a1=zs[q][1],zc=(a0+a1)/2;
      if(q===0&&x.gola)a0=za-20;
      if(cam)camKapak(P,x,bs,x.G-bg,a0,a1);else kapak(P,x,bs,x.G-bg,a0,a1,[cx-wk*0.15,cx+wk*0.15,zc-7,zc+7])}
    return}
  if(x.ins[0]||x.ins[1]){if((x.G-bs-bg)/n<300)n=1;if(x.G-bs-bg<100)return} /* köşede dar kalan açıklığa tek kapak */
  var w=(x.G-bs-bg-3*(n-1))/n;
  for(var i=0;i<n;i++){
    var u0=bs+i*(w+3),u1=u0+w,z1=zu-3,
        sag=yon==='sol'?true:yon==='sag'?false:(n===1||i%2===0)!==!!it.ters,uk=sag?u1-45:u0+45,boy=Math.min(180,(zu-za)*0.3),
        z=kulpYeri==='alt'?za+45:kulpYeri==='ust'?z1-45-boy:(za+z1)/2-boy/2,alta=za;
    if(x.gola){
      if(kulpYeri==='ust'){z1=zu-33;if(i===0)golaYatay(P,x,zu)}
      else if(kulpYeri==='alt'||kulpYeri==='yatay')alta=za-20; /* üst dolap: kapak alttan sarkar */
      else{if(sag){u1-=28;P(u1+2,u1+28,x.D-2,x.D+3,za,z1,'#6b7280')}else{u0+=28;P(u0-28,u0-2,x.D-2,x.D+3,za,z1,'#6b7280')}}}
    if(kulpYeri==='bel')z=Math.max(za+20,1000-boy/2);
    if(cam)camKapak(P,x,u0,u1,alta,z1);
    else if(kulpYeri==='yatay')kapak(P,x,u0,u1,alta,z1,[(u0+u1)/2-w*0.15,(u0+u1)/2+w*0.15,za+35,za+49]);
    else kapak(P,x,u0,u1,alta,z1,[uk-7,uk+7,z,z+boy]);
  }
}

function icDonanim(P,it,x,za,zu){ /* askı borusu, ayakkabı rafı, iç LED */
  var G=x.G,D=x.D,a=it.aski,boru=function(z){P(T,G-T,D/2-12,D/2+12,z-12,z+12,'#94a3b8')};
  if(a==='tek')boru(zu-80);
  else if(a==='cift'){boru(zu-80);boru(za+(zu-za)/2-40)}
  else if(a==='cekmeli'){boru(zu-420);P(T+4,T+28,D/2-12,D/2+12,zu-420,zu-60,'#94a3b8');P(G-T-28,G-T-4,D/2-12,D/2+12,zu-420,zu-60,'#94a3b8')}
  else if(a==='ayakkabi')[180,360,540].forEach(function(h){if(za+h<zu-60)P(T,G-T,ARK,D-2,za+h,za+h+T,x.govde)});
  if(it.iled)P(T+10,G-T-10,D-60,D-42,x.Tz-T-8,x.Tz-T,mat('#fde047'),true);
}
/* kombi dolabı tek modül: yan dikmeler tam boy tek parça, alt kapak üstünde 12 cm ön kayıt, kayıttan üst kapağa kadar raf yok (boş) */
function kombiTek(P,it,x){
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,I0=Z+x.baza,c=x.govde,zA=Z+860;
  if(x.baza&&!x.bazaSerit)yatayKoy(P,0,G,D-40-T,D-40,Z,I0,x.bazaRenk);
  P(0,G,0,D,I0,I0+T,c);P(0,T,0,D,I0+T,Tz,c);P(G-T,G,0,D,I0+T,Tz,c);P(T,G-T,0,D,Tz-T,Tz,c);
  P(T,G-T,D-120,D,zA-T,zA,c);
  kapakSirasi(P,it,x,I0,zA,1,'ust');kapakSirasi(P,it,x,zA,Tz,1,'alt');
}
function dolap(P,it,x){
  var mt=it.mt||'alt',n=it.not||'',G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,alt=govde(P,it,x),A=Z+x.baza,cek=cekSayisi(it),kap=kapakSayisi(it),H=Tz-A,i,za,zu;
  var raf=function(z){if(!ARM6.gardrop(mt)&&(it.gcek||it.gklapa)&&z<A+(it.gcek?it.gcek*203+24:0)+(it.gklapa?318:0)+40)return;P(T,G-T,ARK,D-2,z-T/2,z+T/2,x.govde)};
  if((mt==='elb'||mt==='ves'||/^ecek[234]$/.test(mt))&&Z===0&&Tz>=1900){ /* 3 katlı gardırop */
    var en=/^ecek[234]$/.test(mt)?+mt.slice(-1):2,eC=100+(en===2?460:en===3?640:820),adim=(eC-A)/en,nk=G<500?1:2;
    raf(eC);raf(1800);
    for(i=1;i<=(it.raf||0);i++)raf(eC+(1800-eC)*i/((it.raf||0)+1));
    icDonanim(P,it,x,eC,1800);
    for(i=0;i<en;i++){za=A+adim*i;zu=za+adim;cekmeceKutusu(P,it,G,D,za,zu,x.govde);
      cekOn(P,x,Math.max(1.5,x.ins[0]),G-Math.max(1.5,x.ins[1]),za,zu,[G*0.35,G*0.65,zu-67,zu-53])}
    gizliCek(P,it,x,eC+T/2);
    kapakSirasi(P,it,x,eC,Math.min(1800,Tz),nk,'orta');if(Tz>1800)kapakSirasi(P,it,x,1800,Tz,nk,'alt');return}
  if((mt==='elbk'||mt==='vesk')&&Z===0){var nh=G<=450?1:2;raf(580);raf(1800);for(i=1;i<=(it.raf||0);i++)raf(590+1210*i/((it.raf||0)+1));icDonanim(P,it,x,590,1800);gizliCek(P,it,x,590);
    kapakSirasi(P,it,x,A,580,nh,'ust');kapakSirasi(P,it,x,580,Math.min(1800,Tz),nh,'orta');if(Tz>1800)kapakSirasi(P,it,x,1800,Tz,nh,'alt');return}
  if((it.gcek||it.gklapa)&&ARM6.gizliOlur(mt))gizliCek(P,it,x,A+T);
  if(cek){
    if(mt==='tv'){var w=G/cek;for(i=0;i<cek;i++){if(i)P(w*i-T/2,w*i+T/2,ARK,D-2,A+T,Tz-T,x.govde);
        if(x.gizli)P(w*i+T+5,w*(i+1)-T-5,D-300,D-10,A+T+10,A+T+28,x.govde);
        cekOn(P,x,w*i+1.5,w*(i+1)-1.5,A,Tz,[w*(i+0.35),w*(i+0.65),Tz-55,Tz-41])}return}
    var SN=cek===1?[0,1]:cek===4?[0,.25,.5,.75,1]:cek===3?[0,.5,.75,1]:[0,.5,1];
    for(i=0;i<SN.length-1;i++){za=A+H*SN[i];zu=A+H*SN[i+1];cekmeceKutusu(P,it,G,D,za+(i?0:T),zu,x.govde);
      var zk=zu-Math.min(80,(zu-za)*0.3);
      cekOn(P,x,Math.max(x.kalSol?3:1.5,x.ins[0]),G-Math.max(x.kalSag?3:1.5,x.ins[1]),za,zu,[G*0.35,G*0.65,zk-7,zk+7])}
    return}
  var nr=it.raf!=null?it.raf:/^u2/.test(mt)?0:ustRaf(it)?2:(alt?1:Math.max(1,Math.round(H/400)-1));
  icDonanim(P,it,x,A,Tz-T);
  if(mt!=='evyed'&&mt!=='cam')for(i=1;i<=nr;i++)raf(A+H*i/(nr+1));
  if(mt==='kiler'){var zs=(A+Tz)/2;raf(zs);kapakSirasi(P,it,x,A,zs,kap,'ust');kapakSirasi(P,it,x,zs,Tz,kap,'alt');return}
  if(mt==='dust'||mt==='ukalk'||mt==='u2kalk'||/Kurutma üstü|Davlumbaz üstü dolap/.test(n)){kapakSirasi(P,it,x,A,Tz,kap,'yatay');return}
  var orta=H>1400,yer=orta?'bel':/^(eorta|vorta|must|eorta1|vorta1)$/.test(mt)?'orta':(Z>=1000||mt==='havlu')?'alt':'ust';
  kapakSirasi(P,it,x,A,Tz,kap,yer,mt==='ustcam'||mt==='u2cam');
}

function acikKutu(P,it,x){
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,k=rafKt(it),a=it.grenk==null?ahsCol(it):null,c=a||x.govde,ic=a?ahsCol(it,1):c,n=rafN(it),i;
  var a0=it.arkasiz?0:ARK;P(0,k,a0,D,Z,Tz,c);P(G-k,G,a0,D,Z,Tz,c);P(k,G-k,a0,D,Tz-k,Tz,c);P(k,G-k,a0,D,Z,Z+k,c);if(!it.arkasiz)arkalik(P,10,G-10,Z+10,Tz-10,ic);
  for(i=1;i<=n;i++){var z=Z+k+(Tz-Z-2*k)*i/(n+1)-k/2;P(k,G-k,ARK,D,z,z+k,c)}
}

/* açık kenar: 3 parçalı U (iç dönüş 8 · ön yüz 4 · dış yanak). Duvara dayalıysa 2 parçalı L. */
function kalinlastirma(P,it,x){
  var kt0=it.kt||'kal';
  if(kt0==='kapalt'||kt0==='kalalt'){ /* alt kapalı: normal parçalar + altta kapatan levha */
    kalinlastirma0(P,Object.assign({},it,{kt:kt0==='kapalt'?'kapama':'kal'}),x);
    var G_=x.G,D_=x.D,Z0=x.Z+(x.baza&&kt0==='kapalt'?x.baza:0);
    if(kt0==='kapalt')P(0,G_,D_+T-80,D_+T,Z0,Z0+T,x.kapakRenk);else P(0,G_,0,D_+T,Z0,Z0+T,x.kapakRenk);
    return}
  kalinlastirma0(P,it,x)}
function kalinlastirma0(P,it,x){
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,c=x.kapakRenk,kt=it.kt||'kal';
  if(kt==='tabla'){P(0,G,0,D+20,Z,Z+T,c);return}
  if(x.baza){if(!x.bazaSerit)yatayKoy(P,0,G,D-40-T,D-40,Z,Z+x.baza,x.bazaRenk);Z+=x.baza}
  if(kt==='duz'){P(0,G,0,D+20,Z,Tz,c);return}
  if(kt==='kapama'){var sg=x.gvYon?x.gvYon==='sag':(x.komsuSag||!x.komsuSol);P(0,G,D,D+T,Z,Tz,c);if(sg)P(G-T,G,D+T-80,D,Z,Tz,c);else P(0,T,D+T-80,D,Z,Tz,c);return}
  if(G<T*2){P(0,G,0,D+T,Z,Tz,c);return}
  var govdeSagda=x.gvYon?x.gvYon==='sag':(x.komsuSag||!x.komsuSol);
  P(0,G,D,D+T,Z,Tz,c);
  if(govdeSagda){P(G-T,G,D+T-80,D,Z,Tz,c);if(!x.duvarSol)P(0,T,0,D,Z,Tz,c)}
  else{P(0,T,D+T-80,D,Z,Tz,c);if(!x.duvarSag)P(G-T,G,0,D,Z,Tz,c)}
}

function cihaz(P,it,x,tur){
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,H=x.H,f=D+T,K='#111827',M='#9aa3ae',C=yuzey('celik'),CK=yuzey('koyu'),CAM=yuzey('cam');
  /* öne çıkan çubuk kulp: iki ayak + çubuk */
  function kulpY(u0,u1,z){P(u0,u0+18,f,f+28,z-6,z+6,CK);P(u1-18,u1,f,f+28,z-6,z+6,CK);P(u0-12,u1+12,f+28,f+44,z-10,z+10,C)}
  function kulpD(u,z0,z1){P(u-7,u+7,f,f+28,z0,z0+18,CK);P(u-7,u+7,f,f+28,z1-18,z1,CK);P(u-10,u+10,f+28,f+46,z0-20,z1+20,C)}
  if(tur==='buzdolabi'){var h=Tz-Z,ay=Z+h*0.38;P(0,G,0,D,Z,Tz,CK);P(20,G-20,D,D+4,Z,Z+55,K);
    if(G>=750){P(0,G/2-3,D,f+14,Z+60,Tz,C);P(G/2+3,G,D,f+14,Z+60,Tz,C);f+=14;kulpD(G/2-45,Z+h*0.32,Z+h*0.78);kulpD(G/2+45,Z+h*0.32,Z+h*0.78);
      P(G*0.1,G*0.36,f,f+5,Z+h*0.52,Z+h*0.7,CAM);P(G*0.14,G*0.32,f+5,f+9,Z+h*0.54,Z+h*0.60,CK)}
    else{P(0,G,D,f+14,Z+60,ay-4,C);P(0,G,D,f+14,ay+4,Tz,C);f+=14;kulpD(G-55,ay-h*0.24,ay-60);kulpD(G-55,ay+60,ay+h*0.34);P(G*0.3,G*0.55,f,f+3,Tz-h*0.09,Tz-h*0.05,CAM)}
    return}
  if(tur==='firin'){P(0,G,0,D,Z,Tz,x.govde);var fh=Math.min(590,Tz-Z-10),b=Tz-Z>700?Tz-30-fh:Z+(Tz-Z-fh)/2,t=b+fh,pn=t-110;
    P(8,G-8,D,f+6,b,pn-6,C);P(34,G-34,f+6,f+10,b+38,pn-70,CAM);P(8,G-8,D,f+6,pn,t,CAM);
    [G*0.14,G*0.86].forEach(function(u){P(u-20,u+20,f+6,f+30,t-78,t-38,C);P(u-3,u+3,f+30,f+33,t-58,t-40,K,true)});
    P(G/2-60,G/2+60,f+6,f+8,t-74,t-42,'#38bdf8',true);f+=6;kulpY(70,G-70,pn-34);return}
  if(tur==='mikro'){P(0,G,0,D,Z,Tz,x.govde);var m=Math.min(370,Tz-Z-10),b2=Z+(Tz-Z-m)/2;
    P(12,G-12,D,f+6,b2,b2+m,C);P(32,G*0.70,f+6,f+10,b2+30,b2+m-30,CAM);P(G*0.76,G-28,f+6,f+9,b2+30,b2+m-30,CAM);
    P(G*0.79,G-45,f+9,f+11,b2+m-85,b2+m-55,'#38bdf8',true);f+=6;kulpD(G*0.73,b2+70,b2+m-70);return}
  if(tur==='bulasik'){var zb=Z+x.baza,kp=Tz-120; /* baza mutfakla aynı (12 cm) · ön yüz kapak hizasında */P(0,G,0,D,zb,Tz,CK);if(x.baza&&!x.bazaSerit)yatayKoy(P,0,G,D-40-T,D-40,Z,zb,x.bazaRenk);
    if(it.mt==='bulasiky')P(1.5,G-1.5,D,f,zb,kp-3,x.kapakRenk);else P(0,G,D,f,zb,kp-3,C);
    P(0,G,D,f,kp,Tz-3,it.mt==='bulasiky'?C:CK);
    P(G*0.36,G*0.64,f,f+3,kp+40,kp+80,CAM);P(G*0.46,G*0.54,f+3,f+5,kp+52,kp+68,'#38bdf8',true);
    [0.12,0.19,0.26,0.74,0.81].forEach(function(q){P(G*q-9,G*q+9,f,f+6,kp+50,kp+68,C)});
    if(it.mt!=='bulasiky')kulpY(G*0.14,G*0.86,kp-55);return}
  if(tur==='camasir'||tur==='kurutma'){var mh=Tz-Z;P(0,G,0,D,Z,Tz,'#f1f5f9');P(0,G,D,D+6,Z,Tz,makineMat(tur,G,mh));
    P.kapak(G/2,D+6,Z+mh*0.43,Math.min(G*0.37,mh*0.29),tur);return}
  if(tur==='ocak'){
    if(TAMD.tezgah&&Z>=850&&Z<=900){ocakUstu(P,G,D,Z+1);return}
    P(0,G,0,D,Z,Tz,CK);ocakUstu(P,G,D,Tz);return}
  if(tur==='davlumbaz'){var ust=Tz, /* baca ve alın aynı yükseklikte (davUydur) */g1=Z+55,g2=Z+Math.min(330,(Tz-Z)*0.5),bw=Math.min(300,G*0.4);
    /* arkası boydan boya tezgah alını */
    if(TAMD.tezgah)P(x.komsuSol?0:-50,x.komsuSag?G:G+50,0,28,890,ust,tezgahMat(),true); /* yanda dolap varsa alın onun içine girmez */
    P(0,G,30,D,Z,g1,C);P(30,G-30,60,D-40,Z-6,Z,CK,true);
    [G*0.2,G*0.8].forEach(function(u){P(u-35,u+35,D-110,D-60,Z-10,Z-6,'#fef9c3',true)});
    [-60,-20,20,60].forEach(function(o){P(G/2+o-9,G/2+o+9,D,D+4,Z+18,Z+38,CAM,true)});
    P(0,G,30,D,g1,g2,C,false,[(G-bw)/2,D-30-240]);
    P(G/2-bw/2,G/2+bw/2,30,270,g2,ust,C);return}
  P(0,G,0,D,Z,Tz,x.govde);
}
/* gazlı ocak: çelik tabla, dört bek, döküm ızgaralar ve önde düğmeler */
function ocakUstu(P,G,D,z){
  var y=D-100,a=Math.min(G*.19,y*.2,125),zt=z+8,K=[],k='#111111';
  P(30,G-30,60,D-40,z,zt,yuzey('celik'));
  [[.28,.27,1],[.72,.27,.78],[.28,.68,.78],[.72,.68,1]].forEach(function(q){var u=G*q[0],e=60+y*q[1],r=a*.5*q[2],h=zt+36,b=7;
    P.yuvarlak(u,e,zt,zt+12,r*1.25,yuzey('koyu'),r*1.1);P.yuvarlak(u,e,zt+12,zt+22,r,k,r*.9);
    /* çerçeve + ortaya uzanan dört kol + ayaklar */
    K.push([u-a,u+a,e-a,e-a+b,h,h+9],[u-a,u+a,e+a-b,e+a,h,h+9],[u-a,u-a+b,e-a+b,e+a-b,h,h+9],[u+a-b,u+a,e-a+b,e+a-b,h,h+9],
      [u-a+b,u-r*.45,e-b/2,e+b/2,h,h+11],[u+r*.45,u+a-b,e-b/2,e+b/2,h,h+11],[u-b/2,u+b/2,e-a+b,e-r*.45,h,h+11],[u-b/2,u+b/2,e+r*.45,e+a-b,h,h+11]);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){var x=u+c[0]*(a-b/2),v=e+c[1]*(a-b/2);K.push([x-b/2,x+b/2,v-b/2,v+b/2,zt,h])})});
  P.birlesik(K,k);
  [-1.5,-.5,.5,1.5].forEach(function(n){P.yuvarlak(G/2+n*G*.075,60+y*.945,zt,zt+18,Math.min(15,y*.032),k)});
}
function batarya(P,u,e,z){P(u-22,u+22,e-22,e+22,z,z+20,'#9aa3ae',true);P(u-14,u+14,e-14,e+14,z+20,z+230,'#9aa3ae');P(u-14,u+14,e+14,e+180,z+202,z+230,'#cbd2da')}

/* tezgah: evye boşluğunda parçalanır; alın aynı desende */
function tezgah(P,it){
  var G=it.gen,T0=it.yuk,z=T0+30,e=it.der+28,u0=it.tr||0,u1=G-(it.trf||0),m=tezgahMat(),
      hs=(it.h||[]).slice().sort(function(a,b){return a[0]-b[0]}),bd=400,be0=it.be!=null?it.be:Math.round((e-bd)/2),be1=be0+bd,x=u0;
  var p=function(a,b,c,d){P(Math.max(a,u0),Math.min(b,u1),c,d,T0,z,m)};
  hs.forEach(function(h){p(x,h[0],0,e);p(h[0],h[1],0,be0);p(h[0],h[1],be1,e);x=h[1];
    var zt=z-180,c='#cbd5e1',ub=h[2]?T0:z+10;P(h[0],h[1],be0,be1,zt,zt+8,c);P(h[0],h[0]+8,be0,be1,zt+8,ub,c);P(h[1]-8,h[1],be0,be1,zt+8,ub,c);P(h[0]+8,h[1]-8,be0,be0+8,zt+8,ub,c);P(h[0]+8,h[1]-8,be1-8,be1,zt+8,ub,c);
    /* üstten oturtma: kenar tezgaha 2 cm biner, 1 cm yüksek */
    if(!h[2]){var k='#dfe4ea';P(h[0]-20,h[1]+20,be0-20,be0,z,ub,k);P(h[0]-20,h[1]+20,be1,be1+20,z,ub,k);P(h[0]-20,h[0],be0,be1,z,ub,k);P(h[1],h[1]+20,be0,be1,z,ub,k)}
    batarya(P,(h[0]+h[1])/2,Math.max(45,be0-45),z)});
  p(x,u1,0,e);
  var a0=it.au0!=null?it.au0:0,a1=it.au1!=null?it.au1:G;
  if(1480>z&&!it.acikTz)P(a0,a1,0,30,z,1480,m); /* ada tezgahında duvar alını yok */
  (it.ust||[]).forEach(function(q){if(q[1]>q[0]&&q[2]>1480)P(q[0],q[1],0,30,1480,q[2],m)});
}

function yatayKoy(P){var d=DY;DY=true;P.apply(null,[].slice.call(arguments,1));DY=d}
/* panel radyatör: iki panel, dikey dilimler, üst ızgara, yan kapaklar, vana ve askılar */
function petek(grup,f){
  DY=false;
  var P=yerlestirici(grup,f,null),it=f.it,G=it.gen,D=Math.max(60,it.der),Z=it.kot,H=Z+it.yuk,b='#f7f8fa',y='#e3e7ec',k='#aeb7c2',i,on=D-8;
  P(0,G,25,33,Z,H-12,y);P(0,G,on-10,on,Z,H-12,b); /* arka ve ön panel */
  [0,G-8].forEach(function(u){P(u,u+8,33,on-10,Z+10,H,y)}); /* yan kapaklar */
  var n=Math.max(3,Math.round((G-60)/50)),a=(G-60)/n; /* dikey dilimler */
  for(i=0;i<=n;i++)P(30+a*i-6,30+a*i+6,on,on+1.5,Z+35,H-45,'#b9c2cd',!window.__d3cizgi); /* uzaktan bakınca çizgiler üst üste binip kararmasın */
  P(8,G-8,25,30,H-12,H,y);P(8,G-8,on-5,on,H-12,H,y);P(8,G-8,34,on-11,H-22,H-19,'#8b95a1'); /* üst ızgara */
  var m=Math.max(4,Math.round(G/45));for(i=1;i<m;i++)P(G*i/m-2.5,G*i/m+2.5,30,on-5,H-12,H-4,y);
  [G*.2,G*.8].forEach(function(u){P(u-15,u+15,0,25,Z+80,H-80,k)}); /* duvar askıları */
  var s=it.off+G+90<=f.L?1:-1,u0=s>0?G:0,V=function(p,q,e0,e1,z0,z1,c){P(Math.min(u0+s*p,u0+s*q),Math.max(u0+s*p,u0+s*q),e0,e1,z0,z1,c)},e=D/2;
  [H-70,Z+70].forEach(function(z,j){V(0,50,e-10,e+10,z-10,z+10,k);V(28,50,0,e+12,z-12,z+12,k); /* rakor + duvara giren boru */
    V(24,54,0,5,z-22,z+22,'#dfe4ea');if(!j)V(50,85,e-18,e+18,z-18,z+18,'#ffffff')}); /* rozet, termostat başlığı */
}
/* oda kapısı, balkon kapısı, 2 kanatlı pencere: duvar boşluğunun içine kurulur (e<0 duvar içi, e>0 oda) */
function dograma(grup,f){
  DY=false;
  var P=yerlestirici(grup,f,null),q=f.it.src,G=q.gen,z0=f.it.kot,H=z0+f.it.yuk,c=q.kpr||'#f6f6f4',T0=-150,
      cz=koyu(c,0.78),sag=q.mnt==='sag',dis=!!q.dsr,kol='#2b2f36';
  if(!(G>200&&H-z0>300))return;
  if(!MAT.occ)MAT.occ=new THREE.MeshStandardMaterial({colorWrite:false,side:THREE.DoubleSide});
  if(!MAT.dgcam)MAT.dgcam=new THREE.MeshStandardMaterial({color:0x8fc3e0,roughness:1,transparent:true,opacity:0.26,side:THREE.DoubleSide,depthWrite:false});
  /* duvarın içi: dış yüzdeki pervaz duvarın içinden görünmesin */
  [[-400,0,z0,H+300],[G,G+400,z0,H+300],[0,G,H,H+300],[0,G,0,z0]].forEach(function(o){var n=grup.children.length;P(o[0],o[1],T0+1,-1,o[2],o[3],MAT.occ,true);if(grup.children.length>n)grup.children[n].renderOrder=-1});
  /* açılış işareti: menteşe köşelerinden kol kenarının ortasına */
  function yon(a,b,za,zb,sagM,e){
    var U=new THREE.Vector3(f.ux,-f.uy,0),N=new THREE.Vector3(f.nx,-f.ny,0),h=sagM?b:a,k=sagM?a:b,
        p=[[h,za],[k,(za+zb)/2],[h,zb]].map(function(v){return new THREE.Vector3(f.x+U.x*v[0]+N.x*e,f.y+U.y*v[0]+N.y*e,v[1])});
    grup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),EDGE));
  }
  function cerceve(a,b,za,zb,w,e0,e1,m){P(a,a+w,e0,e1,za,zb,m);P(b-w,b,e0,e1,za,zb,m);P(a+w,b-w,e0,e1,zb-w,zb,m);P(a+w,b-w,e0,e1,za,za+w,m)}
  function cam(a,b,za,zb,e){P(a,b,e-4,e+4,za,zb,MAT.dgcam,true)}
  /* kol: hu rozet merkezi, yn kolun uzandığı yön, e yüzey, s yüzeyden dışarı yön */
  function tut(hu,z,e,s,yn){
    var Q=function(a,b,c0,d0,za,zb){P(Math.min(a,b),Math.max(a,b),Math.min(c0,d0),Math.max(c0,d0),za,zb,kol)};
    Q(hu-26,hu+26,e,e+s*8,z-26,z+26);Q(hu-11,hu+11,e+s*8,e+s*48,z-11,z+11);Q(hu-yn*11,hu+yn*125,e+s*48,e+s*66,z-11,z+11);
    Q(hu-26,hu+26,e,e+s*8,z-126,z-74);
  }
  var pencere=q.t==='pencere',balkon=q.km==='balkon';
  if(!pencere&&!balkon){ /* oda kapısı: LK-MD-04 kanat, düz pervaz */
    P(0,30,T0,0,z0,H,c);P(G-30,G,T0,0,z0,H,c);P(30,G-30,T0,0,H-30,H,c);
    [[0,12],[T0-12,T0]].forEach(function(e){P(-60,20,e[0],e[1],z0,H+60,c);P(G-20,G+60,e[0],e[1],z0,H+60,c);P(20,G-20,e[0],e[1],H-20,H+60,c)});
    var a=33,b=G-33,za=z0+8,zb=H-33,e0=dis?T0:-42,e1=e0+42,h=zb-za;
    P(a,b,e0,e1,za,zb,c);
    /* çizgiler kol kenarından ölçülür */
    var vx=sag?a+150:b-150,z1=za+h*0.395,z2=za+h*0.335;
    [[e1,e1+1.5],[e0-1.5,e0]].forEach(function(e){
      [z1,z2].forEach(function(z){P(a,b,e[0],e[1],z-5,z+5,cz,true)});
      P(vx-5,vx+5,e[0],e[1],z1,zb,cz,true);P(vx-5,vx+5,e[0],e[1],za,z2,cz,true)});
    var hu=sag?a+60:b-60,yn=sag?1:-1;
    tut(hu,za+960,e1,1,yn);tut(hu,za+960,e0,-1,yn);
    return;
  }
  var E0=-110,E1=-40,fw=60,ey=dis?E0+8:E1;
  cerceve(0,G,z0,H,fw,E0,E1,c);
  if(pencere){
    P(-20,G+20,T0-30,30,z0-25,z0,c); /* denizlik */
    if(q.km==='surgu'){ /* sürgülü: iki kanat ayrı rayda, ortada birbirine biner */
      var om=G/2;[[fw-8,om+28,E0+4,E0+30],[om-28,G-fw+8,E1-26,E1]].forEach(function(k){cerceve(k[0],k[1],z0+fw-8,H-fw+8,56,k[2],k[3],c);cam(k[0]+56,k[1]-56,z0+fw+48,H-fw-48,(k[2]+k[3])/2)});
      P(fw,G-fw,(E0+E1)/2-3,(E0+E1)/2+3,z0+fw-8,z0+fw+4,cz);var sk=(z0+H)/2;P(G-fw-30,G-fw-14,E1,E1+9,sk-75,sk+75,kol);P(fw+14,fw+30,E0+30,E0+37,sk-75,sk+75,kol);return}
    var od=G/2;
    [[fw-8,od,false],[od,G-fw+8,true]].forEach(function(k){
      var a=k[0],b=k[1],za=z0+fw-8,zb=H-fw+8,w=62;
      cerceve(a,b,za,zb,w,E0+10,E1+6,c);cam(a+w,b-w,za+w,zb-w,(E0+E1)/2);
      yon(a+w,b-w,za+w,zb-w,k[2],(E0+E1)/2+8);
    });
    var hx=sag?od+31:od-31,zk=(z0+H)/2,ee=E1+6;
    P(hx-16,hx+16,ee,ee+10,zk-38,zk+38,'#c3c9d1');P(hx-10,hx+10,ee+10,ee+34,zk-120,zk+14,'#c3c9d1');
    return;
  }
  /* balkon kapısı: altta panel, üstte şeffaf cam; 120 cm üstü iki kanat */
  var iki=G>1200,L=iki?[[fw-8,G/2,false],[G/2,G-fw+8,true]]:[[fw-8,G-fw+8,sag]];
  L.forEach(function(k){
    var a=k[0],b=k[1],za=z0+fw-20,zb=H-fw+8,w=85,or=Math.min(z0+800,zb-400);
    cerceve(a,b,za,zb,w,E0+10,E1+6,c);P(a+w,b-w,E0+10,E1+6,or,or+80,c);
    P(a+w,b-w,E0+22,E1-8,za+w,or,c);cam(a+w,b-w,or+80,zb-w,(E0+E1)/2);
    yon(a+w,b-w,or+80,zb-w,k[2],(E0+E1)/2+8);
  });
  var aktifSag=sag,hu=iki?(aktifSag?G/2+42:G/2-42):(sag?fw+34:G-fw-34),yn=iki?(aktifSag?1:-1):(sag?1:-1);
  tut(hu,z0+1000,E1+6,1,yn);
}
function modul(grup,f,o){
  if(f.it.mt==='ptk'){petek(grup,f);return}
  if(f.it.mt==='dgr'){dograma(grup,f);return}
  var mt0=f.it.mt||'alt';DY=mt0==='bzk'||mt0==='tac'||(mt0!=='kal'&&f.it.dyon==='yatay'); /* baza, taç hep yatay · kapama, kalınlaştırma, 18 mm düz hep dikey */
  var PC=yerlestirici(grup,f,null),it=f.it,H=o.h||2600,mt=it.mt||'alt',gc=ARM6.grupCol(o,mt==='bzk'?'b':mt==='tac'?'t':'k'),gcB=ARM6.grupCol(o,'b'),renkli=it.renk!=null||it.grenk!=null||it.ahs!=null||(/^(kal|bzk|tac)$/.test(mt)&&!!gc),kil=o.clay&&!renkli?{kulp:TAKIMLAR[TKI][4],ic:{}}:null,P=yerlestirici(grup,f,kil);
  if(kil)kil.ic[HAM]=HAM; if(kil&&gc)kil.ic[gc]=gc; if(kil&&gcB)kil.ic[gcB]=gcB; /* boyanan baza/taç rengi beyaz görünümde de kalsın */
  if(mt==='tzg'){tezgah(P,it);return}
  if(mt==='bzk'){var bc=gc||TAKIMLAR[TKI][5],be=it.der-40-T;P(0,it.gen,be,it.der-40,0,it.yuk,bc);if(it.dl!=null)P(0,T,it.dl,be,0,it.yuk,bc);if(it.dr!=null)P(it.gen-T,it.gen,it.dr,be,0,it.yuk,bc);return}
  if(mt==='tac'){var Tt=it.kot,D0=it.der,ust=Tt+(it.yuk!=null?it.yuk:H-20-Tt),tr=ARM6.tacRenk(o,it)||TAKIMLAR[TKI][7];P(0,it.gen,D0+T-80,D0+T,Tt,Tt+T,tr);P(0,it.gen,D0,D0+T,Tt+T,ust,tr);return}
  var x={H:H,G:it.gen||800,D:it.der||580,Z:it.kot||0,baza:bazEl(it)||0,gizli:!!o.kgz,govde:ARM6.renk(it,'g')||ARM6.takim(it),kapakRenk:ARM6.renk(it,'k')||ARM6.takim(it),gola:!!it.gola,ins:(f.kor&&f.kor.ins.get(it))||[0,0],
    kulpRenk:'#111111',bazaRenk:(mt==='tac'?gc:gcB)||TAKIMLAR[TKI][5],bazaSerit:f.bazaSerit,kalSol:f.kalSol,kalSag:f.kalSag,komsuSol:f.komsuSol,komsuSag:f.komsuSag,gvYon:f.gvYon,duvarSol:f.duvarSol,duvarSag:f.duvarSag};
  if(mt==='kal'){var kr=ARM6.kalRenk(o,it);if(kr)x.govde=x.kapakRenk=kr}
  x.Tz=x.Z+(it.yuk!=null?it.yuk:(H-x.Z));x.acik=it.ktip==='acik';
  if(f.u2){var u2_=f.u2;if(u2_.lead)P(u2_.s,u2_.e,u2_.y0,u2_.y1,u2_.z0,u2_.z0+T,x.kapakRenk);x.Z+=T;x.Tz+=T} /* üst 2 öne çıkıyorsa altına 18 mm kapama, modül 18 mm yukarı oturur */
  x.arka=x.govde;if(x.gizli){x.arka=koyu(x.govde,0.86);x.govde=koyu(x.govde,0.93)}
  if(kil&&x.gizli){x.govde='#fafafa';x.arka='#e4e7eb';kil.ic[x.govde]=x.govde;kil.ic[x.arka]=x.arka}
  if(f.kor)f.kor.list.forEach(function(q){if(q.it===it&&!o.kgz)P(q.u0,q.u1,q.e0,q.e1,q.z0,q.z1,x.kapakRenk)});
  var G=x.G,D=x.D,Z=x.Z,Tz=x.Tz,tur=cihazTur(it),n=it.not||'';
  if(mt==='kal'||/[Kk]alınlaştırma(?!sız)/.test(n)){kalinlastirma(P,it,x);return}
  if(mt==='firin'&&!it.cihaz){var A=Z>0?Z:Z+120,F0=Math.max(A+100,Tz-600);if(x.baza&&!x.bazaSerit)yatayKoy(P,0,G,D-40-T,D-40,Z,A,x.bazaRenk);
    P(0,G,0,D,A,F0,x.govde);kapak(P,x,1.5,G-1.5,A,F0-3,[G*0.35,G*0.65,(A+F0)/2-7,(A+F0)/2+7]);
    cihaz(PC,it,{G:G,D:D,Z:F0,Tz:Tz,H:H,govde:x.govde},'firin');if(!it.ocaksiz)ocakUstu(PC,G,D,Tz+(TAMD.tezgah?31:0));return}
  if(/^Kombi dolabı · tek modül/.test(n)){kombiTek(P,it,x);return}
  if(tur){cihaz(PC,it,x,tur);return}
  if(mt==='tv55'||mt==='tv65'){var d=it.der||80;P(G*0.35,G*0.65,0,d-30,Z+(Tz-Z)*0.3,Z+(Tz-Z)*0.7,'#1f2937');P(0,G,d-30,d,Z,Tz,'#111111');P(10,G-10,d,d+2,Z+20,Tz-10,ekranMat(),true);return}
  if(mt==='tvpano'){P(0,G,0,it.der||18,Z,Tz,x.kapakRenk);return}
  if(mt==='cita'){var cd=it.der||30,ac=x.kapakRenk.charAt(0)==='#'?koyu(x.kapakRenk,0.72):x.kapakRenk;P(0,G,0,8,Z,Tz,ac);citaU(G).forEach(function(u){P(u,u+25,8,cd,Z,Tz,x.kapakRenk)});return}
  if(mt==='urf'){P(0,G,0,D,Z,Z+T,x.govde);P(0,G,0,D,Z+T,Z+2*T,x.govde);return}
  if(mt==='ser'&&!cekSayisi(it)&&!kapakSayisi(it)){P(0,G,0,D,Z,Tz,x.govde);return}
  if(mt==='krf'||mt==='ukrf'){acikKutu(P,it,x);if(kutuKapakli(it))kapakSirasi(P,it,x,Z,Tz+3,G<=450?1:2,Z>=1000?'alt':'orta');return}
  if(/^(kose|uko|u2kok?|vko|vkou|eko|ekou)$/.test(mt)){if(it.ters){var P0=P;P=function(a,b){P0.apply(null,[G-b,G-a].concat([].slice.call(arguments,2)))}}govde(P,it,x);var A2=Z+x.baza,kp=Math.min(G-300,500,Math.max(300,G-(it.der||580)));if(!/^u2kok?$/.test(mt))P(T,G-T,ARK,D-20,(A2+Tz)/2-9,(A2+Tz)/2+9,x.govde);P(kp+1.5,G,D,D+T,A2,Tz-3,x.kapakRenk);
    if(mt==='u2kok'){var zc=(A2+Tz-3)/2;kapak(P,x,1.5,kp-1.5,A2,Tz-3,[kp*.25,kp*.75,zc-7,zc+7]);return}
    var h0=Z>=1000?A2+45:Tz-225;kapak(P,x,1.5,kp-1.5,A2,Tz-3,[38,52,h0,h0+180]);return}
  if(mt==='cam'){ /* dikmeler 18, üst tabla 18: üçü 45° gönyeli; makine 60 cm geniş, 85 cm yüksek, dikmelere 0,7 cm boşluk */
    P(0,T,0,D,Z,Tz,x.govde,false,null,'L');P(G-T,G,0,D,Z,Tz,x.govde,false,null,'R');P(0,G,0,D,Tz-T,Tz,x.govde,false,null,'U');
    var mo=T+7,mw=G-2*mo,PM=function(a,b){return PC.apply(null,[a+mo,b+mo].concat([].slice.call(arguments,2)))};PM.kapak=function(um){return PC.kapak.apply(null,[um+mo].concat([].slice.call(arguments,1)))};
    cihaz(PM,it,{G:mw,D:D-20,Z:Z,Tz:Math.min(Z+850,Tz-T),H:H,govde:x.govde},'camasir');return}
  if(mt==='ayna'){govde(P,it,x);if(!x.gizli)[0,1].forEach(function(i){var a=G*i/2+1.5,b=G*(i+1)/2-1.5;P(a,b,D,D+T,Z,Tz-3,x.kapakRenk);P(a+20,b-20,D+T,D+T+4,Z+20,Tz-23,'#a9d3ea')});return}
  if(mt==='asp'){x.Z=Z+40;dolap(P,it,x);P(0,G,0,D+T,Z,Z+40,'#111111'); /* #111111 çizim modunda da siyah kalır */[.62,.71,.80,.89].forEach(function(k){P(G*k-12,G*k+12,D+T,D+T+4,Z+8,Z+32,'#e5e7eb')});return}
  dolap(P,it,x);
  if(mt==='lav'){var w=G/2;P(25,G-25,20,D-15,Tz,Tz+130,'#ffffff');P(w-190,w+190,D*0.3,D-70,Tz+130,Tz+134,'#bae6fd');batarya(P,w,70,Tz+130)}
  if(TAMD.led&&Z>=1300&&!/^(dust|urf|u2kap|u2tek|u2kalk|u2cam)$/.test(mt))P(30,G-30,D-60,D-40,Z-12,Z,mat('#fde047'),true);
}

/* derinlik efekti: çizimin derinliğinden köşe / girinti gölgesi (raf altı, dolap içi, kapak araları, baza girintisi) */
var AO=null;
function derinCiz(sc,cam,pw,ph,n,far,guc){
  if(!AO){var rt=new THREE.WebGLRenderTarget(1,1,{samples:4,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});rt.texture.colorSpace=THREE.SRGBColorSpace;
    var rt2=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
    var vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      ortak='uniform sampler2D tC,tD;uniform vec2 px;uniform float n,f,pm,guc;varying vec2 v;float L(vec2 p){float z=texture2D(tD,p).x;return n*f/(f-z*(f-n));}';
    /* 1. geçiş: köşe/girinti koyulaşması (4x4 düzenli döndürme; gürültü sonraki geçişte süzülür) */
    var mA=new THREE.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},px:{value:new THREE.Vector2()},n:{value:1},f:{value:2},pm:{value:1},guc:{value:1}},vertexShader:vs,
      fragmentShader:[ortak,
        'void main(){vec4 c=texture2D(tC,v);float d=L(v),o=0.;',
        'if(c.a>0.&&d<f*.99){vec2 fc=floor(mod(gl_FragCoord.xy,4.));float g=fract((fc.y*4.+fc.x)*.618034+.0625);',
        'for(int r=0;r<3;r++){float R=r==0?14.:(r==1?45.:130.),rp=clamp(R*pm/d,1.5,90.);',
        'for(int i=0;i<16;i++){float a=(float(i)+g)*.19635;vec2 q=vec2(cos(a),sin(a))*rp*(.35+.65*fract(g+float(i)*.618))*px;',
        'float k=d-.5*(L(v+q)+L(v-q));o+=smoothstep(1.5,R*.45,k)*(1.-smoothstep(R*4.,R*9.,k));}}}',
        'o=clamp(o/48.*2.4,0.,1.);gl_FragColor=vec4(o,0.,0.,1.);}'].join('\n'),depthTest:false,depthWrite:false,blending:THREE.NoBlending});
    /* 2. geçiş: derinliğe duyarlı 4x4 süzme (kenarlar bulanmaz) + birleştirme */
    var mB=new THREE.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},tA:{value:rt2.texture},px:{value:new THREE.Vector2()},n:{value:1},f:{value:2},pm:{value:1},guc:{value:1}},vertexShader:vs,
      fragmentShader:[ortak,'uniform sampler2D tA;',
        'void main(){vec4 c=texture2D(tC,v);float d=L(v),s=0.,w=0.;',
        'if(c.a>0.&&d<f*.99){for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec2 p=v+vec2(float(i),float(j))*px;float e=abs(L(p)-d);float k=1.-smoothstep(d*.004,d*.02,e);s+=texture2D(tA,p).x*k;w+=k;}}',
        'float o=w>0.?s/w:0.;gl_FragColor=vec4(c.rgb*(1.-.42*guc*o),c.a);',
        '#include <colorspace_fragment>','}'].join('\n'),depthTest:false,depthWrite:false,blending:THREE.NoBlending});
    var q=new THREE.PlaneGeometry(2,2),sA=new THREE.Scene(),sB=new THREE.Scene();sA.add(new THREE.Mesh(q,mA));sB.add(new THREE.Mesh(q,mB));
    AO={rt:rt,rt2:rt2,mA:mA,mB:mB,sA:sA,sB:sB,c:new THREE.OrthographicCamera(-1,1,1,-1,0,1)}}
  AO.rt.setSize(pw,ph);AO.rt2.setSize(pw,ph);
  [AO.mA,AO.mB].forEach(function(m){var u=m.uniforms;u.px.value.set(1/pw,1/ph);u.n.value=n;u.f.value=far;u.pm.value=cam.projectionMatrix.elements[5]*ph/2;u.guc.value=guc});
  renderer.setRenderTarget(AO.rt);renderer.clear();renderer.render(sc,cam);
  renderer.setRenderTarget(AO.rt2);renderer.clear();renderer.render(AO.sA,AO.c);
  renderer.setRenderTarget(null);renderer.clear();renderer.render(AO.sB,AO.c);
}

/* sahne: moduller = [{it,x,y,ux,uy,nx,ny,...}], kam = {cs,sn,cp,sp,DC}, occ = arkasında kalanları gizleyen görünmez kutular */
function kur(moduller,occ,o){
  var sc=new THREE.Scene();
  if(!EDGE)EDGE=new THREE.LineBasicMaterial({color:0x334155});
  sc.add(new THREE.AmbientLight(0xffffff,0.90*Math.PI));
  [[1,-1],[-1,-1],[1,1],[-1,1]].forEach(function(q){var d=new THREE.DirectionalLight(0xffffff,0.045*Math.PI);d.position.set(q[0]*0.6,q[1]*0.45,0.66);sc.add(d)});
  var g=new THREE.Group();sc.add(g);
  KIL=!!o.clay;KRN=!!o.rnd;
  var K=ARM6.kor(o);
  moduller.forEach(function(f){f.kor=K;modul(g,f,o)});
  if(occ.length){if(!MAT.occ)MAT.occ=new THREE.MeshStandardMaterial({colorWrite:false,transparent:false,opacity:1,side:THREE.DoubleSide,depthWrite:true,depthTest:true});
    occ.forEach(function(f){var n0=g.children.length;yerlestirici(g,f)(0,f.G,0,f.D,f.z0,f.z1,MAT.occ,true);for(var i=n0;i<g.children.length;i++)g.children[i].renderOrder=-1})}
  return sc;
}
function kose(f){
  var it=f.it,G=it.gen||800,D=(it.der||580)+(it.mt==='tzg'?28:18),z0=it.kot||0,z1=z0+(it.yuk!=null?it.yuk:0),out=[];
  if(it.mt==='tzg'){z0=it.yuk;z1=Math.max(1480,it.yuk+30)}
  if(it.mt==='tac'){z1=z0+it.yuk}
  var us=[0,G],es=[0,D+30];
  if(it.mt==='ptk')us=[-100,G+100];
  if(it.mt==='dgr'){us=[-100,G+100];es=[-200,140];z0-=50;z1+=100}
  us.forEach(function(u){es.forEach(function(e){[z0,z1].forEach(function(z){out.push([f.x+f.ux*u+f.nx*e,f.y-f.uy*u-f.ny*e,z])})})});
  return out;
}

/* sahne önbelleği: aynı modüller/seçeneklerle (döndürme sırasında) geometri baştan kurulmaz, yalnız kamera değişir */
var SC_K=null,SC_S=null;
function sahneAt(){if(SC_S){SC_S.traverse(function(m){if(m.geometry)m.geometry.dispose()});SC_S=null;SC_K=null}}
function sahneAl(moduller,occ,o){
  var k=null;try{k=JSON.stringify([moduller,occ,o,!!window.__d3cizgi],function(a,v){return typeof v==='function'?undefined:v})}catch(e){k=null}
  if(k&&k===SC_K&&SC_S)return SC_S;
  sahneAt();
  var sc=kur(moduller,occ,o);
  if(k){SC_K=k;SC_S=sc}else sc.__tek=1;
  return sc}
/* ---- CANLI ÇİZİM (3B ekranı): sahne bir kez kurulur, aynı malzemeli parçalar birleştirilir, her karede yalnız kamera değişir; resim sıkıştırma yok ---- */
var CS=null;
function birlestir(g){
  g.updateMatrixWorld(true);var K={},sil=[],V=new THREE.Vector3();
  g.traverse(function(m){
    if(!(m.isMesh||m.isLineSegments)||Array.isArray(m.material)||m.material.transparent||!m.geometry||!m.geometry.attributes.position)return;
    var cz=!!m.isLineSegments,k=(cz?'c':'m')+m.material.uuid+'|'+m.renderOrder,q=K[k]||(K[k]={cz:cz,mat:m.material,ro:m.renderOrder,p:[],n:[],u:[]}),G=m.geometry,P=G.attributes.position,N=G.attributes.normal,U=G.attributes.uv,I=G.index,W=m.matrixWorld,nm=new THREE.Matrix3().getNormalMatrix(W),c=I?I.count:P.count;
    for(var i=0;i<c;i++){var j=I?I.getX(i):i;V.fromBufferAttribute(P,j).applyMatrix4(W);q.p.push(V.x,V.y,V.z);if(!cz){if(N){V.fromBufferAttribute(N,j).applyMatrix3(nm).normalize();q.n.push(V.x,V.y,V.z)}else q.n.push(0,0,1);if(U)q.u.push(U.getX(j),U.getY(j));else q.u.push(0,0)}}
    sil.push(m)});
  var R=new THREE.Group();
  /* saydam parçalar (cam) ayrı kalır, konumları korunur */
  g.traverse(function(m){if((m.isMesh||m.isLine||m.isSprite||m.isPoints)&&sil.indexOf(m)<0){var y=m.clone(false);y.matrixAutoUpdate=false;y.matrix.copy(m.matrixWorld);R.add(y)}});
  Object.keys(K).forEach(function(k){var q=K[k],G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));if(!q.cz){G.setAttribute('normal',new THREE.Float32BufferAttribute(q.n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(q.u,2))}
    var y=q.cz?new THREE.LineSegments(G,q.mat):new THREE.Mesh(G,q.mat);y.renderOrder=q.ro;y.matrixAutoUpdate=false;R.add(y)});
  sil.forEach(function(m){m.geometry.dispose()});return R}
/* her modül ayrı saklanır: bir modül taşınınca yalnız o modül yeniden kurulur */
function canliSahne(c){
  if(CS&&CS.ot!=null&&CS.ot===c.ot&&CS.n===c.moduller.length)return CS;
  if(!EDGE)EDGE=new THREE.LineBasicMaterial({color:0x334155});
  if(!CS){CS={sc:new THREE.Scene(),G:[],M:{},cam:new THREE.Camera(),ot:null};CS.sc.add(new THREE.AmbientLight(0xffffff,0.90*Math.PI));
    [[1,-1],[-1,-1],[1,1],[-1,1]].forEach(function(q){var d=new THREE.DirectionalLight(0xffffff,0.045*Math.PI);d.position.set(q[0]*0.6,q[1]*0.45,0.66);CS.sc.add(d)})}
  if(CS.k===null){Object.keys(CS.M).forEach(canliAt);CS.k=1}
  KIL=!!c.o.clay;KRN=!!c.o.rnd;var K=ARM6.kor(c.o),ek=JSON.stringify([c.o.clay,c.o.h,c.o.kgz,c.o.rnd,window.DKO,TAKIMLAR[TKI],TAMD,ARM6.grupCol(c.o,'k'),ARM6.grupCol(c.o,'b'),ARM6.grupCol(c.o,'t')]),V={},yeni=[];
  function al(k,yap){var a=k,i=1;while(V[a])a=k+'#'+i++;V[a]=1;if(!CS.M[a]){var g=new THREE.Group();yap(g);CS.M[a]=birlestir(g);CS.sc.add(CS.M[a])}yeni.push(CS.M[a]);return CS.M[a]}
  c.moduller.forEach(function(f){f.kor=null;var it=f.it,ks=K.list.filter(function(q){return q.it===it}).map(function(q){return [q.u0,q.u1,q.e0,q.e1,q.z0,q.z1]}),k=ek+JSON.stringify([f,it.mt==='dgr'||it.mt==='ptk'?0:[K.ins.get(it),ks,ARM6.renk(it,'g'),ARM6.renk(it,'k'),ARM6.takim(it),it.mt==='kal'?ARM6.kalRenk(c.o,it):0]],function(a,v){return a==='gz'||a==='ii'||typeof v==='function'?undefined:v});f.kor=K;al(k,function(g){modul(g,f,c.o)})});
  CS.G=yeni;
  /* duvar örtücüleri: her duvar ayrı küme, gizlenen duvarınki kameraya göre açılıp kapanır */
  if(c.occ.length){if(!MAT.occ)MAT.occ=new THREE.MeshStandardMaterial({colorWrite:false,transparent:false,opacity:1,side:THREE.DoubleSide,depthWrite:true,depthTest:true});
    var OB={};c.occ.forEach(function(f){var k=f.w||0;(OB[k]||(OB[k]=[])).push(f)});CS.OW=[];
    Object.keys(OB).forEach(function(k){var L=OB[k],gr=al('occ'+JSON.stringify(L,function(a,v){return a==='gz'?undefined:v}),function(g){L.forEach(function(f){var n0=g.children.length;yerlestirici(g,f)(0,f.G,0,f.D,f.z0,f.z1,MAT.occ,true);for(var i=n0;i<g.children.length;i++)g.children[i].renderOrder=-1})});CS.OW.push([+k,gr])})}else CS.OW=[];
  Object.keys(CS.M).forEach(function(k){if(!V[k])canliAt(k)});
  CS.ot=c.ot;CS.n=c.moduller.length;return CS}
function canliAt(k){var g=CS.M[k];CS.sc.remove(g);g.traverse(function(m){if(m.geometry)m.geometry.dispose()});delete CS.M[k]}
/* X-ray: çizim anında yüzeyler saydamlaşır, kenar çizgileri öne çıkar; sonra malzemeler eski haline döner */
function xrayCiz(sc,cam){if(!window.XRAY||window.__d3cizgi){renderer.render(sc,cam);return}
  var L=[],G=new Set();sc.traverse(function(m){if(!m.isMesh)return;[].concat(m.material).forEach(function(q){if(!q||G.has(q))return;G.add(q);L.push([q,q.transparent,q.opacity,q.depthWrite,q.visible]);if(q===MAT.occ){q.visible=false;return}if(!q.transparent){q.transparent=true;q.opacity=.2;q.needsUpdate=true}q.depthWrite=false})});
  try{renderer.render(sc,cam)}finally{L.forEach(function(e){var q=e[0];if(q.transparent!==e[1])q.needsUpdate=true;q.transparent=e[1];q.opacity=e[2];q.depthWrite=e[3];q.visible=e[4]})}}
window.ARMODE3D={
  /* c: ciz()'in sakladığı kare, (ux0,uy0,uw,uh): görünen alan (svg birimi), pw/ph: piksel. Tuvali döndürür */
  canli:function(c,ux0,uy0,uw,uh,pw,ph){
    if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0)}
    if(renderer.getContext().isContextLost())throw new Error('webgl');
    var S=canliSahne(c),cam=S.cam,kam=c.kam,cs=kam.cs,sn=kam.sn,cp=kam.cp,sp=kam.sp,DC=kam.DC,cv=renderer.domElement;if(cv.width!==pw||cv.height!==ph)renderer.setSize(pw,ph,false);
    c.moduller.forEach(function(f,i){S.G[i].visible=!f.gz});
    if(S.OW){var GZ={};c.occ.forEach(function(f){if(f.gz)GZ[f.w]=1});S.OW.forEach(function(q){q[1].visible=!GZ[q[0]]})}
    var V=new THREE.Matrix4().set(cs,-sn,0,0, sn*sp,cs*sp,cp,-(kam.ze||0), -sn*cp,-cs*cp,sp,-DC, 0,0,0,1);
    cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;cam.matrixWorld.copy(V).invert();cam.matrixWorldInverse.copy(V);
    var n=DC*0.05,far=DC*3,s=n/DC,m=c.map;
    cam.projectionMatrix.makePerspective(m.geriX(ux0)*s,m.geriX(ux0+uw)*s,-m.geriY(uy0)*s,-m.geriY(uy0+uh)*s,n,far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if(EDGE)EDGE.color.set(0x1f2937);if(cv.parentNode)cv.parentNode.removeChild(cv);
    xrayCiz(S.sc,cam);return cv},
  canliSil:function(){if(CS){CS.k=null;CS.ot=null}},
  canliBilgi:function(){return renderer?{cagri:renderer.info.render.calls,ucgen:renderer.info.render.triangles}:null},
  createSolidPanel:createSolidPanel,
  kur:kur,
  /* SVG içine <image> olarak döner. map: {pr, TX, TY, geriX, geriY} */
  ciz:function(moduller,occ,o,kam,map,hizli){
    if(!moduller.length)return '';
    if(window.__d3tuv){window.__d3tuv.m3={moduller:moduller,occ:occ,o:o,kam:kam,map:map,ot:window.__d3tuv.ot};return '<image data-m3d="1"/>'}
    var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    moduller.forEach(function(f){kose(f).forEach(function(p){var q=map.pr(p),sx=map.TX(q.x),sy=map.TY(q.y);x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy)})});
    x0-=8;y0-=8;x1+=8;y1+=8;
    var w=x1-x0,h=y1-y0;if(!(w>0&&h>0&&w<1e5&&h<1e5))return '';
    var cizgi=!!window.__d3cizgi,ov=hizli&&!cizgi&&window.__d3ov;
    var px=!cizgi&&!hizli&&window.__d3px,k=ov?Math.min(1280,Math.max(w,h)*ov.k()*(window.devicePixelRatio||1))/Math.max(w,h):px?Math.min(px,3000/Math.max(w,h)):Math.min(window.__d3hq?60:6,(cizgi?900:hizli?400:(window.__d3hq?(window.__d3rk||2048):2048))/Math.max(w,h)),pw=Math.max(2,Math.round(w*k)),ph=Math.max(2,Math.round(h*k));
    try{
      if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0)}
      var lim_=Math.min(8192,renderer.capabilities.maxTextureSize||4096,renderer.capabilities.maxRenderbufferSize||4096);if(Math.max(pw,ph)>lim_){var q_=lim_/Math.max(pw,ph);pw=Math.max(2,Math.floor(pw*q_));ph=Math.max(2,Math.floor(ph*q_))}renderer.setSize(pw,ph,false);
      var sc=sahneAl(moduller,occ.filter(function(f){return !f.gz}),o),cam=new THREE.Camera(),cs=kam.cs,sn=kam.sn,cp=kam.cp,sp=kam.sp,DC=kam.DC;
      var V=new THREE.Matrix4().set(cs,-sn,0,0, sn*sp,cs*sp,cp,-(kam.ze||0), -sn*cp,-cs*cp,sp,-DC, 0,0,0,1);
      cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;cam.matrixWorld.copy(V).invert();cam.matrixWorldInverse.copy(V);
      var n=DC*0.05,far=DC*3,s=n/DC;
      cam.projectionMatrix.makePerspective(map.geriX(x0)*s,map.geriX(x1)*s,-map.geriY(y0)*s,-map.geriY(y1)*s,n,far);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      if(EDGE)EDGE.color.set(cizgi?0x000000:0x1f2937);
      var guc=(hizli||!o.rnd)?0:window.RFXG?(window.RFXG.ao?1:0):0.75; /* döndürürken derinlik efekti yok */
      if(cizgi||!guc||window.XRAY)xrayCiz(sc,cam);else try{derinCiz(sc,cam,pw,ph,n,far,guc)}catch(x){renderer.setRenderTarget(null);renderer.render(sc,cam)}
      if(ov){var cv_=renderer.domElement;ov.pos(cv_,x0,y0,w,h);if(cv_.parentNode!==ov.host)ov.host.appendChild(cv_);return ''}
      else if(renderer.domElement.parentNode)renderer.domElement.parentNode.removeChild(renderer.domElement);
      if(sc.__tek)sc.traverse(function(m){if(m.geometry)m.geometry.dispose()});var url=renderer.domElement.toDataURL(hizli?'image/webp':'image/png',0.8); /* döndürürken hızlı sıkıştırma */
      
      return '<image data-m3d="1" pointer-events="none" x="'+x0.toFixed(2)+'" y="'+y0.toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" preserveAspectRatio="none" href="'+url+'"/>';
    }catch(e){if(window.console)console.error(e);return ''}
  },
  dokuHazirla:function(k,src,sonra){if(!src)return;var i=new Image();i.onload=function(){DOKU[k]=i;if(CS)CS.k=CS.ot=null;if(MAT[k]){MAT[k].map.dispose();delete MAT[k]}if(sonra)sonra()};i.src=src},
  hazirla:function(src){if(!IMG){IMG=new Image();IMG.onload=function(){TEX=null;if(CS)CS.k=CS.ot=null;if(MAT.tzg)delete MAT.tzg};IMG.src=src}}
};
})();
