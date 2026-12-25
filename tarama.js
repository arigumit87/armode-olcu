/* ARMODE Ölçü · DUVAR TARAMA (AR katman + çoklu duvar birleştirme + müşteri arşivi)
   Bölümler: 1 HAZIRLA (arka plan işçisi) · 2 GEMINI (şema, prompt, akış) · 3 GEOMETRİ · 4 ÇİZİM (tuval katmanı)
             5 BİRLEŞTİRME (oda zinciri) · 6 ARŞİV (IndexedDB + telefon klasörü) · 7 EKRAN · 8 SES
   Kural: hiçbir şey kendiliğinden çalışmaz; tarama yalnız fotoğraf çekilince, tuval yalnız bir şey değişince çizilir. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},T=null,ov=null,cv=null,cx=null;
var kac=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
var de=function(m){try{window.toast(m)}catch(x){}};

/* ================= 1 · HAZIRLA: küçültme ayrı iş parçacığında, ekran donmaz ================= */
var ISCI=null,ISN=0,BEK={};
function isciKod(){
  self.onmessage=async function(e){var q=e.data;try{
    var b=await createImageBitmap(q.f,{imageOrientation:'from-image'}),W=b.width,H=b.height,
      yap=function(r){var c=new OffscreenCanvas(Math.max(1,Math.round(W*r)),Math.max(1,Math.round(H*r))),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);return c},
      go=yap(Math.min(1,1600/Math.max(W,H))),ap=yap(Math.min(1,1200/W,1200/H)),
      j=await ap.convertToBlob({type:'image/jpeg',quality:.75}),v=await go.convertToBlob({type:'image/jpeg',quality:.85}),
      u=new FileReaderSync().readAsDataURL(j),im=go.transferToImageBitmap();b.close&&b.close();
    self.postMessage({n:q.n,api:u.slice(u.indexOf(',')+1),apiW:ap.width,apiH:ap.height,boyut:j.size,gor:v,im:im,w:im.width,h:im.height},[im])}
  catch(x){self.postMessage({n:q.n,hata:String(x&&x.message||x)})}}}
function isci(){if(ISCI)return ISCI;if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return null;
  try{ISCI=new Worker(URL.createObjectURL(new Blob(['('+isciKod+')()'],{type:'text/javascript'})));
    ISCI.onmessage=function(e){var b=BEK[e.data.n];delete BEK[e.data.n];if(b)e.data.hata?b[1](new Error(e.data.hata)):b[0](e.data)};
    ISCI.onerror=function(){Object.keys(BEK).forEach(function(k){BEK[k][1](new Error('işçi'))});BEK={};ISCI=null}}catch(x){ISCI=null}
  return ISCI}
/* eski telefon: işçi yoksa aynı iş ana ekranda */
function anaHazirla(f){return new Promise(function(ok,no){var u=URL.createObjectURL(f),im=new Image();im.onerror=function(){URL.revokeObjectURL(u);no(new Error('fotoğraf açılamadı'))};
  im.onload=function(){var W=im.naturalWidth,H=im.naturalHeight,yap=function(r){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(W*r));c.height=Math.max(1,Math.round(H*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c},go=yap(Math.min(1,1600/Math.max(W,H))),ap=yap(Math.min(1,1200/W,1200/H)),d=ap.toDataURL('image/jpeg',.75);URL.revokeObjectURL(u);
    go.toBlob(function(v){ok({api:d.split(',')[1],apiW:ap.width,apiH:ap.height,boyut:d.length*.75,gor:v,im:go,w:go.width,h:go.height})},'image/jpeg',.85)};im.src=u})}
function hazirla(f){var w=isci();if(!w)return anaHazirla(f);return new Promise(function(ok,no){var n=++ISN;BEK[n]=[ok,no];w.postMessage({n:n,f:f})}).catch(function(){return anaHazirla(f)})}

/* ================= 2 · GEMINI ================= */
/* İlk sırada istenen model; Google bu anahtara kapattıysa (404) sıradaki hızlı model denenir ve bir hafta hatırlanır */
var MODELLER=['gemini-2.5-flash','gemini-3.5-flash-lite','gemini-3.8-flash'];
/* yüzeyleri bulan ana istek: perspektifi en iyi okuyan model önce; vermezse hızlılar */
var MODELD=['gemini-3.8-flash','gemini-2.5-flash','gemini-3.5-flash-lite'];
var SISTEM=['Sen şantiye rölövesi çıkaran bir görüntü analiz motorusun. Sana bir odanın içinden çekilmiş TEK fotoğraf verilir. Görevin yüzeyleri ve elemanları çokgen koordinatlarıyla bulmak. Yalnız şemaya uygun JSON döndür.',
'KOORDİNAT: Tüm değerler 0-1000 arası tam sayıdır; fotoğrafın sol üstü (0,0), sağ altı (1000,1000). Çokgenler düz dizi olarak y,x,y,x… sırasındadır. Dörtgenlerde köşe sırası: sol üst, sağ üst, sağ alt, sol alt. Perspektifi aynen izle, düz kutu çizme.',
'walls: görünen her düz duvar yüzeyi ayrı. main=true yalnız BİR duvarda: kameranın karşısındaki, iki köşesi en iyi görünen duvar (dar bile olsa; giriş kapısının olduğu karşı duvar gibi). left_x, right_x: duvarın iki ucunun x yeri. Köşe, tavan bandı ve zemin çizgisinin birlikte yön değiştirdiği düşey çizgidir; kapı ya da pencere kasasının kenarı köşe değildir, kapının yanında aynı düzlemde duvar sürüyorsa köşe daha ötededir. top: duvarın tavanla (asma tavan ya da kiriş varsa onun ALT yüzüyle) birleştiği çizginin iki ucu [y1,x1,y2,x2], soldan sağa. bottom: zeminle birleştiği çizginin iki ucu; önünde dolap, tezgah ya da eşya varsa çizgiyi onların arkasından geçir. Yan duvarların top ve bottom çizgileri EĞİKTİR: karşı duvardan kameraya yaklaştıkça üst çizgi yükselir, alt çizgi alçalır; çizgi fotoğraftan taşıyorsa taştığı noktada bitir. turn: ana duvar "flat"; ana duvarın solunda içe dönen yan duvar "inner_left"; sağında içe dönen yan duvar "inner_right"; odaya doğru dışarı çıkan köşeyle dönen yüzey "outer_protrusion".',
'hidden: ana duvarın sol ya da sağ GERÇEK köşesini kapatan, yan duvara dayalı sabit mobilya (mutfak dolabı ve tezgah, buzdolabı, boy dolap, kitaplık, vestiyer). Böyle bir taraf varsa ana duvarın o ucu mobilyanın kenarında biter; gerçek yan duvar mobilyanın ARKASINDADIR. depth_cm: mobilyanın yan duvardan odaya derinliği, yani ana duvarın arkada kaç cm daha devam ettiği (mutfak alt dolap / tezgah 60, buzdolabı 65-70, boy dolap 60, üst dolap 35, kitaplık 30). Köşe açıkça görünüyorsa yazma; yoksa boş dizi.',
'main_width_cm: ana duvarın tahmini genişliği. Referans: oda kapısı 90x210 cm, karo 60x60 ya da 60x120, priz yerden 30-40 cm, tavan 260-300 cm.',
'beams: tavan altındaki yatay kiriş ve sarkmalar. polygon yalnız öne bakan yüz; depth_cm duvardan odaya tahmini derinlik, alt yüzün genişliği. columns: duvardan öne çıkan düşey kolon ve dişler. faces: görünen her yüz ayrı dörtgen, İLK yüz öne bakan yüz; her basamak ayrı kolon. Kapının yanındaki duvar kapı duvarından önde duruyorsa (dar yan yüz + kameraya bakan ön yüz, 30-150 cm) o blok da kolondur: iki yüzü de yaz, renk aynı diye atlama. depth_cm: odaya doğru kaç cm çıktığı. Köşeden ya da duvardan odaya çıkan, zeminden kirişe ya da tavana uzanan her düşey çıkıntıyı yaz, atlama. Yan yüzü ya da gölgesi görünmeyen düz köşe, kapı pervazı ve dolap kolon DEĞİLDİR. Kapının üstünden, dolapların üstünden geçen ve yan duvar boyunca uzanan kirişleri de tek tek yaz. niches: duvardaki girinti / niş ve iki çıkıntı arasında geride kalan alan; box = [ymin,xmin,ymax,xmax]. openings: görünen BÜTÜN pencere ve kapılar, hem ana hem yan duvarlarda; box = çerçevenin dış sınırı [ymin,xmin,ymax,xmax]. Kapı açık ya da aralık olsa, içinden başka oda ya da dışarısı görünse, önünde eşya dursa da yaz. Yan yana kanatlı ve sürgülü pencere tek pencere sayılır. PENCERE BÜTÜNDÜR: aynı kasadaki bütün kanatlar ve camlar TEK window kaydıdır; aradaki düşey kayıttan, kanat birleşiminden, perdeden ya da pervazdan asla bölme. Sürgülü pencerede bir kanat ötekinin önünde durur ve rayda kayar; yine TEK window, sliding=true. Menteşeli kanatlıda ve kapıda sliding=false. KAPI YÖNÜ (yalnız door): yönü yorumlama, yalnız gördüğünü yaz. handle_box = kapı kolunun / kilidin kutusu [ymin,xmin,ymax,xmax]; kol görünmüyorsa boş dizi. handle = kolun kanadın hangi yanında olduğu (left / right); görünmüyorsa unknown. entrance = dairenin dış giriş kapısı mı (çelik kapı, birden çok kilit, gözetleme deliği, yanında diyafon / sigorta panosu). hinges_visible = menteşe pimleri bu taraftan görünüyor mu. recessed = kanat, pervazdan belirgin geride, kasanın içine gömülü mü duruyor. state = closed (kapalı), open_here (açık kanat fotoğrafın çekildiği odada), open_beyond (açık kanat öteki mekânda). Pencerede handle unknown, handle_box boş, ötekiler false ve closed. Dolap kapağı, kitaplık, pencere önündeki eşya ve fotoğraf kenarında kesilen mobilya kapı değildir; kasası ve üst kenarı görünmüyorsa kapı yazma. obstacles: priz, anahtar, kombi, klima (ac; duvarın üst kısmında, tavana yakın yatay beyaz iç ünite), petek (radiator; yalnız zemine yakın, genelde pencere altında; yukarıdaki beyaz kutu petek değil klimadır), pano, su ucu, gider, boru, kablo ucu, diyafon; box = [ymin,xmin,ymax,xmax].',
'wall: elemanın fiziksel olarak bağlı olduğu duvarın walls dizisindeki sırası (0dan başlar). Derinliğe uzanan yan kiriş ana duvarın değil yan duvarındır. Köşedeki kolon ana duvara değiyorsa ana duvarındır.',
'ceiling: asma tavan. type: pool = çevresi alçalan, ortası yüksek kalan tavan havuzu; flat_drop = bütünü düz alçaltılmış; none = asma tavan yok. drop_cm: alçalan kısmın kalınlığı (alın yüksekliği), band_cm: havuzda duvardan alına kadar bant genişliği; tahmini cm, yoksa 0. steps: ilk alından SONRA ortaya doğru devam eden bütün basamaklar (dişler), duvardan ortaya sırayla; width_cm = basamağın yatay genişliği, height_cm = o basamağın ucundaki dik alnın yüksekliği. Işık kanalı çıkıntısı, alçıpan dişi ve kartonpiyer basamağını da say; her gölge / kenar çizgisi bir basamak sınırıdır. Tek kademeyse boş dizi. light: alında ya da bantta gizli ışık (led) kanalı görünüyorsa true. Yalnız BİR duvar boyunca alçalan tavan bölümünü (ör. mutfak dolabı üstü) steps değil beams olarak yaz: depth_cm duvardan odaya derinliği.',
'blind: tek fotoğrafta görünmeyen tavan ayrıntıları, en fazla 4. pool_edge = kadrajdan taşan ya da kapanan havuz kenarı, above_cabinet = üst dolabın arkasında ya da üstünde kalan boşluk, wall_top = kadraj dışında kalan duvar üstü, behind_beam = kirişin arkası. line = [y1,x1,y2,x2], görünmeyen yerin başladığı çizgi.',
'corners: zemin ile duvarların birleştiği köşe noktaları. type: "inner" (içe 90°) ya da "outer" (dışa 90°).',
'Eşya, insan, dolap, süpürgelik, gölge, duvardaki kalem çizimi ve yansımaları yazma. Emin olmadığını yazma, ölçü ya da eleman uydurma.'].join('\n');
var _I={type:'INTEGER'},_P={type:'ARRAY',items:_I},_S=function(a){return {type:'STRING',enum:a}},_O=function(p,o){return {type:'OBJECT',properties:p,required:o||Object.keys(p),propertyOrdering:Object.keys(p)}},_A=function(i){return {type:'ARRAY',items:i}};
var SEMA=_O({
  walls:_A(_O({turn:_S(['flat','inner_left','inner_right','outer_protrusion']),main:{type:'BOOLEAN'},left_x:_I,right_x:_I,top:_P,bottom:_P})),
  main_width_cm:_I,
  hidden:_A(_O({side:_S(['left','right']),depth_cm:_I})),
  openings:_A(_O({kind:_S(['window','door']),wall:_I,box:_P,handle:_S(['left','right','unknown']),handle_box:_P,entrance:{type:'BOOLEAN'},hinges_visible:{type:'BOOLEAN'},recessed:{type:'BOOLEAN'},state:_S(['closed','open_here','open_beyond']),sliding:{type:'BOOLEAN'}})),
  beams:_A(_O({wall:_I,polygon:_P,depth_cm:_I})),
  columns:_A(_O({wall:_I,faces:_A(_P),depth_cm:_I})),
  niches:_A(_O({wall:_I,box:_P})),
  obstacles:_A(_O({kind:_S(['socket','switch','boiler','ac','radiator','panel','water','drain','pipe','cable','intercom']),wall:_I,box:_P})),
  ceiling:_O({type:_S(['none','flat_drop','pool']),drop_cm:_I,band_cm:_I,steps:_A(_O({width_cm:_I,height_cm:_I})),light:{type:'BOOLEAN'}}),
  blind:_A(_O({kind:_S(['pool_edge','above_cabinet','wall_top','behind_beam']),line:_P})),
  corners:_A(_O({point:_P,type:_S(['inner','outer'])}))});
var ENGEL={ac:'klima',socket:'priz',switch:'anahtar',boiler:'kombi',radiator:'radyator',panel:'pano',water:'evye',drain:'gider',pipe:'boru',cable:'led',intercom:'ahize'};
/* tavan ve duvar lambaları: hiçbir duvara ait değildir (duv -1), ölçüsü sorulmaz; fotoğrafta işaretlenir, sayısı oda notuna yazılır */
var LAMBA={spot:'Spot',plafon:'Tavan lambası',avize:'Avize',aplik:'Aplik',lineer:'Lineer LED'},LMB={spot:'spot',ceiling_light:'plafon',pendant:'avize',sconce:'aplik',linear:'lineer'};
function lambaYaz(){var y={};((T&&T.el)||[]).forEach(function(e){if(LAMBA[e.tur])y[e.tur]=(y[e.tur]||0)+1});return Object.keys(LAMBA).filter(function(k){return y[k]}).map(function(k){return y[k]+' '+LAMBA[k].toLocaleLowerCase('tr').replace('led','LED')}).join(', ')}
/* ikinci, yalnız kapı / pencere / tesisat arayan istek: aynı anda gider, ilk cevabın atladığını tamamlar */
var SISTEM2='Oda fotoğrafında nesne bul. Görünen BÜTÜN pencereleri (window), kapıları (door; açık, aralık ya da kapalı, balkon kapısı dahil), prizleri (socket), anahtarları (switch), kombi (boiler), klima iç ünitesini (ac; duvarda tavana yakın), petek (radiator; yalnız zemine yakın), sigorta panosunu (panel), duvardan odaya çıkan düşey kolon ve çıkıntıları (column; öne bakan yüz), tavan altındaki yatay kirişleri (beam; öne bakan yüz) listele. box_2d = [ymin,xmin,ymax,xmax], 0-1000 arası, çerçevenin dış sınırı; açık kapıda kapı boşluğunun kasası. Yan yana kanatlı ya da sürgülü pencere, orta kaydından bölünmeden tek kutudur; kadrajın kenarında kesilenleri de yaz. Yan yana iki priz iki ayrı kutudur. Kapının üst kenarı görünmüyorsa kapı yazma. LAMBALAR: tavan ve duvardaki bütün aydınlatmaları da yaz: spot (tavana gömülü ya da sıva üstü küçük yuvarlak / kare spot; HER BİRİ ayrı kutu), ceiling_light (tavana yapışık panel, plafonyer, armatür), pendant (tavandan sarkan avize ya da sarkıt), sconce (duvara bağlı aplik), linear (ince uzun lineer led profil). Lamba kutusu yalnız lambanın kendisidir, ışığının yayıldığı alan değildir; camdaki, ekrandaki ve parlak yüzeydeki yansıma, gizli ışık bandı, masa lambası ve abajur lamba sayılmaz. Dolap kapağı, kitaplık, ayna, tablo ve televizyon yazma.';
var SEMA2=_O({items:_A(_O({kind:_S(['window','door','socket','switch','boiler','ac','radiator','panel','column','beam','spot','ceiling_light','pendant','sconce','linear']),box_2d:_P}))});
/* üçüncü istek yalnız "tavan fotoğrafı" eklenince: aynı köşeden yukarı bakan ikinci kare */
var SISTEM3='Sana AYNI odadan iki fotoğraf verilir: 1 = duvarın karşıdan görünüşü, 2 = aynı yerden kamera yaklaşık 45° yukarı kaldırılarak çekilmiş tavan. Düşey duvar köşelerini, kapı üstünü, kirişi ve lambaları iki karede eşleştir; ölçeği 1. karedeki kapıdan (90x210 cm) ve verilen ölçülerden al. type: pool = çevresi alçalan, ortası yüksek tavan havuzu; flat_drop = bütünü düz alçaltılmış asma tavan; none = asma tavan yok. drop_cm: alın yüksekliği. band_cm: duvardan ilk alına bant genişliği. steps: ilk alından SONRA ortaya doğru devam eden bütün basamaklar (dişler), duvardan ortaya sırayla; width_cm = basamağın yatay genişliği, height_cm = o basamağın ucundaki dik alnın yüksekliği. Işık kanalı çıkıntısı, alçıpan dişi ve kartonpiyer basamağını da say; her gölge / kenar çizgisi bir basamak sınırıdır. Tek kademeyse boş dizi. light: alında ya da bantta gizli ışık kanalı görünüyorsa true. cabinet_gap_cm: üst dolabın üstü ile tavan arası boşluk; dolap yoksa ya da görünmüyorsa 0. Hepsi tahmini cm tam sayı. ok: ikinci fotoğraf aynı odanın tavanı değilse false.';
var SEMA3=_O({ok:{type:'BOOLEAN'},type:_S(['none','flat_drop','pool']),drop_cm:_I,band_cm:_I,steps:_A(_O({width_cm:_I,height_cm:_I})),light:{type:'BOOLEAN'},cabinet_gap_cm:_I});
/* cevap akarken yarım JSON'u son tamamlanan parçaya kadar kapatır: duvarlar cevap bitmeden ekrana gelir */
function yarim(t){var y=[],s=false,k=false,son=-1,sy=null;for(var i=0;i<t.length;i++){var c=t[i];if(s){if(k)k=false;else if(c==='\\')k=true;else if(c==='"')s=false;continue}
    if(c==='"')s=true;else if(c==='{'||c==='[')y.push(c);else if(c==='}'||c===']'){y.pop();if(c==='}'||y.length<=2){son=i;sy=y.slice()}}}
  if(son<0)return null;try{return JSON.parse(t.slice(0,son+1)+sy.reverse().map(function(c){return c==='{'?'}':']'}).join(''))}catch(x){return null}}
/* ---- ÖĞRENİLENLER: silinen yanlışlar, elle eklenen eksikler ve girilen gerçek ölçüler bu telefonda birikir;
   sonraki taramada Gemini'ye kısa ipucu olarak gider. Yalnız kullanıcı bir şey yapınca yazılır. */
var OGR=(function(){var K='armode_ogren',AD_={kapi:'kapı',pencere:'pencere',kolon:'kolon / diş',kiris:'kiriş',nis:'niş',priz:'priz',anahtar:'anahtar',klima:'klima',radyator:'petek',pano:'sigorta panosu',kombi:'kombi',evye:'su ucu',gider:'gider',boru:'boru',led:'kablo ucu',ahize:'diyafon',spot:'spot lamba',plafon:'tavan lambası',avize:'avize',aplik:'aplik',lineer:'lineer led'},
    OL={'tavan':'tavan yüksekliği','kapi.en':'kapı eni','kapi.boy':'kapı boyu','pencere.boy':'pencere boyu','pencere.alt':'pencere altının yerden yüksekliği','kiris.boy':'kiriş sarkması','kiris.der':'kiriş derinliği','kolon.der':'kolon / diş çıkıntısı','priz.alt':'priz yerden','anahtar.alt':'anahtar yerden','klima.alt':'klima yerden'};
  function al(){try{var v=JSON.parse(GEM.al(K)||'{}');return {o:v.o||[],m:v.m||{}}}catch(x){return {o:[],m:{}}}}
  function ko(v){GEM.yaz(K,JSON.stringify(v))}
  function say(v){var y={};v.o.forEach(function(q){var z=y[q[1]]=y[q[1]]||{s:0,e:0};z[q[0]]++});return y}
  function orta_(L){var a=L.slice().sort(function(x,y){return x-y}),n=a.length;return n%2?a[(n-1)/2]:Math.round((a[n/2-1]+a[n/2])/2)}
  return {
    /* t: s = tarama yanlış buldu, silindi · e = tarama atladı, elle eklendi */
    olay:function(t,tur){if(tur==='dis')tur='kolon';if(!AD_[tur])return;var v=al();v.o.push([t,tur]);v.o=v.o.slice(-60);ko(v)},
    geri:function(t,tur){if(tur==='dis')tur='kolon';var v=al();for(var i=v.o.length-1;i>=0;i--)if(v.o[i][0]===t&&v.o[i][1]===tur){v.o.splice(i,1);ko(v);return}},
    olcu:function(k,mm){k=k.replace(/^dis\./,'kolon.');if(!OL[k]||!(mm>=20&&mm<=6000))return;var v=al(),L=v.m[k]=v.m[k]||[];L.push(mm);v.m[k]=L.slice(-25);ko(v)},
    /* en az 3 gerçek ölçü varsa ortancası, yoksa hazır değer */
    orta:function(k,d){var L=al().m[k];return L&&L.length>=3?orta_(L):d},
    ipucu:function(){var v=al(),y=say(v),at=[],ya=[],ol=[];Object.keys(y).forEach(function(k){if(y[k].e>=2&&y[k].e>y[k].s)at.push(AD_[k]);else if(y[k].s>=3&&y[k].s>y[k].e)ya.push(AD_[k])});Object.keys(v.m).forEach(function(k){if(v.m[k].length>=3)ol.push(OL[k]+' '+Math.round(orta_(v.m[k])/10)+' cm')});if(!at.length&&!ya.length&&!ol.length)return '';
      return '\nÖNCEKİ TARAMALARDAN DÜZELTMELER (yalnız ipucu; fotoğrafta görmediğini yine yazma):'+(at.length?' Sık atlanıyor, ayrıca ara: '+at.join(', ')+'.':'')+(ya.length?' Sık yanlış bulunuyor, açıkça görmeden yazma: '+ya.join(', ')+'.':'')+(ol.length?' Bu yapılarda ölçülen olağan değerler: '+ol.join(', ')+'.':'')},
    html:function(){var v=al(),y=say(v),L=[];Object.keys(y).forEach(function(k){var z=[];if(y[k].e)z.push(y[k].e+' kez eklendi');if(y[k].s)z.push(y[k].s+' kez silindi');L.push(AD_[k].charAt(0).toLocaleUpperCase('tr')+AD_[k].slice(1)+': '+z.join(', '))});Object.keys(v.m).forEach(function(k){L.push(OL[k].charAt(0).toLocaleUpperCase('tr')+OL[k].slice(1)+': '+cm(orta_(v.m[k]))+' cm ('+v.m[k].length+' ölçü)')});
      return '<div id="ogKut" style="margin-top:10px;border-top:1px solid var(--cizgi);padding-top:10px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">Taramanın öğrendikleri</b>'+(L.length?'<button class="btn" id="ogSil">Sıfırla</button>':'')+'</div><small style="display:block;line-height:1.5">'+(L.length?L.map(kac).join('<br>'):'Henüz bir şey yok. Taramada sildikleriniz, ekledikleriniz ve girdiğiniz gerçek ölçüler burada birikir.')+'</small></div>'},
    sifirla:function(){GEM.yaz(K,'')},ham:al}})();
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#ogSil');if(!b)return;if(b.dataset.emin!=='1'){b.dataset.emin='1';b.textContent='Sıfırlamak için tekrar dokun';setTimeout(function(){if(b.isConnected){b.dataset.emin='';b.textContent='Sıfırla'}},4000);return}OGR.sifirla();$('ogKut').outerHTML=OGR.html();de('Öğrenilenler sıfırlandı')});
/* son 10 dakikada cevap vermeyen model sona geçer: her taramada yeniden beklenmez */
function yavas(m,v){var y={};try{y=JSON.parse(GEM.al('armode_tara_yav')||'{}')}catch(x){}if(v===undefined)return Date.now()-(y[m]||0)<6e5;if(v)y[m]=Date.now();else if(y[m])delete y[m];else return;GEM.yaz('armode_tara_yav',JSON.stringify(y))}
async function sor(b64,ops){ops=ops||{};var key=GEM.al('armode_gem_key');if(!key)throw new Error('Önce Ayarlar’a Gemini anahtarını yazın');if(navigator.onLine===false)throw new Error('internet yok');
  var yok={};try{yok=JSON.parse(GEM.al('armode_tara_yok')||'{}')}catch(x){}
  var L=(ops.model||MODELLER).filter(function(m){return !(yok[m]>Date.now())}),hata='',t0=performance.now();if(!L.length)L=(ops.model||MODELLER).slice();L=L.filter(function(m){return !yavas(m)}).concat(L.filter(function(m){return yavas(m)}));var ipc=ops.ogren?OGR.ipucu():'';
  for(var i=0;i<L.length;i++){var m=L[i];
    for(var d=0;d<2;d++){ /* ikinci deneme: model düşünme ayarını tanımıyorsa ayarsız */
      var ac=new AbortController(),ilk=setTimeout(function(){ac.abort()},ops.ilk||15000),hep=setTimeout(function(){ac.abort()},ops.ms||40000);if(ops.iptal)ops.iptal(function(){ac.abort()});
      try{var ge={temperature:0,maxOutputTokens:ops.tok||8192,responseMimeType:'application/json',responseSchema:ops.sema||SEMA};if(!d)ge.thinkingConfig=/2\.5/.test(m)?{thinkingBudget:0}:{thinkingLevel:ops.dusun||'minimal'};
        var r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':streamGenerateContent?alt=sse',{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},
          body:JSON.stringify({systemInstruction:{parts:[{text:(ops.sis||SISTEM)+ipc}]},contents:[{role:'user',parts:(ops.ek||[]).concat([{inlineData:{mimeType:'image/jpeg',data:b64}},{text:ops.son||'Bu fotoğrafı analiz et.'}])}],generationConfig:ge})});
        if(!r.ok){var eb='';try{eb=(await r.json()).error.message||''}catch(x){}
          if(r.status===404){yok[m]=Date.now()+6048e5;GEM.yaz('armode_tara_yok',JSON.stringify(yok))}
          if(/api.?key/i.test(eb)||r.status===401)throw Object.assign(new Error('anahtar geçersiz'),{dur:1});
          if(r.status===400&&!d)continue;
          hata=r.status===429?'ücretsiz kullanım sınırı doldu':r.status>=500?'Google şu an yoğun':'hata '+r.status+(eb?' · '+eb.slice(0,100):'');if(r.status===429||r.status>=500)yavas(m,1);break}
        var oku=r.body.getReader(),dc=new TextDecoder(),tam='',met='',sonP=0;
        for(;;){var p=await oku.read();if(p.done)break;clearTimeout(ilk);tam+=dc.decode(p.value,{stream:true});var n;
          while((n=tam.search(/\r?\n\r?\n/))>=0){var o=tam.slice(0,n);tam=tam.slice(n).replace(/^\r?\n\r?\n/,'');satir(o)}
          if(ops.ara&&met.length-sonP>120){sonP=met.length;var y=yarim(met);if(y&&(y.walls||y.photos))ops.ara(y)}}
        if(tam.trim())satir(tam);
        var j=null;try{j=JSON.parse(met.replace(/^```(json)?|```$/g,'').trim())}catch(x){j=yarim(met)}
        if(j&&(ops.gecerli?ops.gecerli(j):ops.sema?Array.isArray(j.items):Array.isArray(j.walls)&&j.walls.length)){yavas(m,0);return {j:j,model:m,ms:Math.round(performance.now()-t0)}}
        hata=j?'fotoğrafta duvar bulunamadı':'cevap okunamadı';break}
      catch(x){if(x.dur)throw x;if(ops.durdu&&ops.durdu())throw new Error('durduruldu');if(x.name==='AbortError')yavas(m,1);hata=navigator.onLine===false?'internet yok':x.name==='AbortError'?'Google süresinde cevap vermedi':'cevap alınamadı';break}
      finally{clearTimeout(ilk);clearTimeout(hep)}}}
  function satir(o){o.split(/\r?\n/).forEach(function(l){if(l.indexOf('data:')!==0)return;try{var j=JSON.parse(l.slice(5));((((j.candidates||[])[0]||{}).content||{}).parts||[]).forEach(function(p){if(p.text&&!p.thought)met+=p.text})}catch(x){}})}
  throw new Error(hata||'bağlantı yok')}

/* ================= 3 · GEOMETRİ ================= */
/* dörtgen <-> birim kare izdüşümü (perspektif) */
function izd(P){var x0=P[0][0],y0=P[0][1],x1=P[1][0],y1=P[1][1],x2=P[2][0],y2=P[2][1],x3=P[3][0],y3=P[3][1],a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,q=a*e-b*d||1e-9,g=(c*e-b*f)/q,h=(a*f-c*d)/q,A=x1-x0+g*x1,B=x3-x0+h*x3,D=y1-y0+g*y1,E=y3-y0+h*y3;
  return {ileri:function(u,v){var w=g*u+h*v+1;return [(A*u+B*v+x0)/w,(D*u+E*v+y0)/w]},
    geri:function(x,y){var p=A-x*g,r=B-x*h,s=D-y*g,t=E-y*h,n=p*t-r*s||1e-9,X=x-x0,Y=y-y0;return [(X*t-r*Y)/n,(p*Y-s*X)/n]}}}
function sinir(P){var X=P.map(function(q){return q[0]}),Y=P.map(function(q){return q[1]});return {x0:Math.min.apply(0,X),x1:Math.max.apply(0,X),y0:Math.min.apply(0,Y),y1:Math.max.apply(0,Y)}}
function alan(P){var t=0;P.forEach(function(a,i){var b=P[(i+1)%P.length];t+=a[0]*b[1]-b[0]*a[1]});return Math.abs(t)/2}
function icinde(P,x,y){var c=false;for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function orta(P){var x=0,y=0;P.forEach(function(q){x+=q[0];y+=q[1]});return [x/P.length,y/P.length]}
/* dört köşeyi sol üst, sağ üst, sağ alt, sol alt sırasına koyar */
function sirala(P){if(P.length!==4)return P;var X=P.slice().sort(function(a,b){return a[0]-b[0]}),l=X.slice(0,2).sort(function(a,b){return a[1]-b[1]}),r=X.slice(2).sort(function(a,b){return a[1]-b[1]});return [l[0],r[0],r[1],l[1]]}
function kutuP(b){return [[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]]}
function cok(d){if(!Array.isArray(d))return null;if(Array.isArray(d[0]))d=[].concat.apply([],d);var P=[];for(var i=0;i+1<d.length;i+=2){var y=+d[i],x=+d[i+1];if(isNaN(x)||isNaN(y))return null;P.push([Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,y))])}
  if(P.length<3||alan(P)<4)return null;return P.length===4?sirala(P):P}
/* [ymin,xmin,ymax,xmax] kutusu; 4 sayıdan başka bir şeyse null */
function kutu4(b){if(!Array.isArray(b)||b.length!==4||Array.isArray(b[0]))return null;var k=b.map(Number);if(k.some(isNaN))return null;k=k.map(function(v){return Math.max(0,Math.min(1000,v))});var q={x0:Math.min(k[1],k[3]),x1:Math.max(k[1],k[3]),y0:Math.min(k[0],k[2]),y1:Math.max(k[0],k[2])};return q.x1-q.x0<2||q.y1-q.y0<2?null:q}
function duvBul(duv,ana,k){var x=(k.x0+k.x1)/2,y=(k.y0+k.y1)/2,b=ana;if(duv[ana]&&icinde(duv[ana].P,x,y))return ana;duv.some(function(q,i){if(icinde(q.P,x,y)){b=i;return true}});return b}
/* üst ve alt çizgi + iki uç -> dörtgen; çizgi kadrajdan taşarsa uzatılır, düz kutuya dönmez */
function cizgiP(w){if(!w)return null;if(w.polygon){var p=cok(w.polygon);return p&&p.length!==4?sirala(kutuP(sinir(p))):p}
  var l=function(q){if(!Array.isArray(q)||q.length!==4)return null;var k=q.map(Number);if(k.some(isNaN)||Math.abs(k[3]-k[1])<6)return null;var b=(k[2]-k[0])/(k[3]-k[1]);return function(x){return Math.max(-900,Math.min(1900,k[0]+b*(x-k[1])))}},t=l(w.top),b=l(w.bottom),x0=Math.max(0,Math.min(+w.left_x,+w.right_x)),x1=Math.min(1000,Math.max(+w.left_x,+w.right_x));
  if(!t||!b||!(x1-x0>8)||!(b(x0)-t(x0)>8)||!(b(x1)-t(x1)>8))return null;return [[x0,t(x0)],[x1,t(x1)],[x1,b(x1)],[x0,b(x0)]]}
/* yan duvar düz kutu geldiyse ana duvarın köşesinden kaçış noktasına göre eğilir; yakın kenarlar ana köşeye oturur */
function perspektif(duv,ana){var M=duv[ana].P,mw=M[1][0]-M[0][0];if(!(mw>20))return;var hy=((M[0][1]+M[1][1])+((M[3][1]+M[2][1])-(M[0][1]+M[1][1]))*.42)/2,vx=Math.max(M[0][0]+mw*.15,Math.min(M[1][0]-mw*.15,500));
  duv.forEach(function(d,i){if(i===ana||!/^inner_/.test(d.donus))return;var P=d.P,sol=d.donus==='inner_left',n=sol?[1,2]:[0,3],f=sol?[0,3]:[1,2],c=sol?[M[0],M[3]]:[M[1],M[2]],nx=(P[n[0]][0]+P[n[1]][0])/2,fx=(P[f[0]][0]+P[f[1]][0])/2,dx=Math.abs(fx-nx);if(dx<20||(sol?fx>nx:fx<nx))return;
    var duz=(P[n[0]][1]-P[f[0]][1])<.05*dx&&(P[f[1]][1]-P[n[1]][1])<.05*dx;if(Math.abs(nx-(c[0][0]+c[1][0])/2)<(duz?90:30)){P[n[0]]=c[0].slice();P[n[1]]=c[1].slice()}
    if(duz)[0,1].forEach(function(k){var y=function(x){return Math.max(-900,Math.min(1900,hy+(c[k][1]-hy)*(x-vx)/((c[k][0]-vx)||1)))};P[f[k]]=[fx,y(fx)];if(P[n[k]][0]!==c[k][0])P[n[k]]=[nx,y(nx)]})})}
/* fotoğraf kenarında kesilen mobilya kapı sanılmasın: üst kenarı görünmeyen ya da tavanı aşan kutu kapı değildir */
function kapiMi(d,k){if(k.y0<=6&&(k.x0<=6||k.x1>=994))return false;var P=d&&d.P;if(!P||P.length!==4)return true;var x=(k.x0+k.x1)/2,u=(x-P[0][0])/((P[1][0]-P[0][0])||1);if(u<-.1||u>1.1)return true;return k.y0>=P[0][1]+(P[1][1]-P[0][1])*u-(k.y1-k.y0)*.08}
/* düz kutuyu duvarın perspektifine oturtur: üst ve alt kenar duvarla birlikte eğilir */
function duvaraOturt(P,k){try{var H=izd(P),a=H.geri(k.x0,k.y0),b=H.geri(k.x1,k.y0),c=H.geri(k.x0,k.y1),d=H.geri(k.x1,k.y1),v0=Math.max(a[1],b[1]),v1=Math.min(c[1],d[1]),R=[H.ileri(a[0],v0),H.ileri(b[0],v0),H.ileri(d[0],v1),H.ileri(c[0],v1)],s=sinir(R);
    if(v1-v0>.02&&R.every(function(q){return isFinite(q[0])&&isFinite(q[1])})&&Math.abs(s.x0-k.x0)<60&&Math.abs(s.x1-k.x1)<60&&Math.abs(s.y0-k.y0)<60&&Math.abs(s.y1-k.y1)<60)return R}catch(x){}return kutuP(k)}
/* petek yerde, klima yukarıda olur: duvarın üst yarısında bulunan "petek" klimadır */
function petekMi(tur,d,P){if(tur!=='radyator'||!d||d.P.length!==4)return tur;var m=orta(P),v=izd(d.P).geri(m[0],m[1])[1];return v>-.3&&v<.45?'klima':tur}
/* ana duvarın köşesini aşan parça ana duvarda olamaz: o yandaki duvara geçer (köşedeki kolonun üstündeki hariç) */
function yanaAl(duv,ana,d,P,el){if(d!==ana||!duv[ana]||duv[ana].P.length!==4)return d;var m=orta(P),M=duv[ana].P,sol=m[0]<Math.min(M[0][0],M[3][0])-25,sag=m[0]>Math.max(M[1][0],M[2][0])+25;if(!sol&&!sag)return d;if((el||[]).some(function(e){return e.tur==='kolon'&&e.yuz.some(function(q){return icinde(q,m[0],m[1])})}))return d;var y=-1;duv.forEach(function(q,i){if(i!==ana&&q.donus===(sol?'inner_left':'inner_right'))y=i});return y<0?d:y}
/* ikinci isteğin bulduklarını ekler; ilk cevapta zaten olanı ikinci kez koymaz */
function tamamlaEl(c,j){((j&&j.items)||[]).forEach(function(b){var k=kutu4(b&&b.box_2d),tur=b&&({door:'kapi',window:'pencere',column:'kolon',beam:'kiris'}[b.kind]||ENGEL[b.kind]||LMB[b.kind]);if(!k||!tur||!c.duv.length)return;if(LAMBA[tur]){if((k.x1-k.x0)*(k.y1-k.y0)<9e4&&!c.el.some(function(e){if(!LAMBA[e.tur])return false;var s=sinir(e.yuz[0]),w=Math.min(s.x1,k.x1)-Math.max(s.x0,k.x0),h=Math.min(s.y1,k.y1)-Math.max(s.y0,k.y0);return w>0&&h>0&&w*h>.5*Math.min((k.x1-k.x0)*(k.y1-k.y0),(s.x1-s.x0)*(s.y1-s.y0))}))c.el.push({tur:tur,yuz:[kutuP(k)],duv:-1,olc:{}});return}tur=petekMi(tur,c.duv[duvBul(c.duv,c.ana,k)],kutuP(k));var ac=tur==='kapi'||tur==='pencere',al=(k.x1-k.x0)*(k.y1-k.y0);
    var var_=c.el.some(function(e){var ea=e.tur==='kapi'||e.tur==='pencere';if(ac?!ea:e.tur!==tur)return false;var s=sinir(e.yuz[0]),w=Math.min(s.x1,k.x1)-Math.max(s.x0,k.x0),h=Math.min(s.y1,k.y1)-Math.max(s.y0,k.y0);return w>0&&h>0&&w*h>(tur==='kolon'||tur==='kiris'?.25:.5)*Math.min(al,(s.x1-s.x0)*(s.y1-s.y0))});if(var_)return;
    var d=duvBul(c.duv,c.ana,k);if(tur!=='kiris'&&tur!=='kolon')d=yanaAl(c.duv,c.ana,d,kutuP(k),c.el);if(tur==='kapi'&&!kapiMi(c.duv[d],k))return;c.el.push({tur:tur,yuz:[ac||tur==='kiris'||tur==='kolon'?duvaraOturt(c.duv[d].P,k):kutuP(k)],duv:d,olc:{}})});return c}
/* fotoğraf odanın içinden: kolun karşı yanı menteşe; kameraya açılan = içeri. Okunamayan boş kalır (sol, içeri varsayılır) */
function kapiYon(e,b){var k=kutu4(b.handle_box),d=kutu4(b.box),h=b.handle;if(k&&d){var o=((k.x0+k.x1)/2-d.x0)/(d.x1-d.x0);if(o>-.05&&o<.38)h='left';else if(o>.62&&o<1.05)h='right'}
  if(h==='left')e.mnt='sag';else if(h==='right')e.mnt='sol';
  /* açık kanat > görünen menteşe > dış giriş kapısı (hep daireye açılır) > kasaya gömülü kanat */
  if(b.swing==='away'||b.state==='open_beyond')e.dsr=1;else if(b.swing==='toward_camera'||b.state==='open_here'||b.hinges_visible||b.entrance)e.dsr=0;else if(b.recessed)e.dsr=1}
/* tek pencerenin kanatları ayrı okunduysa birleşir: aynı duvar, aynı alt-üst hizası, arası yok denecek kadar az */
function pencereBir(L,kut,yap){for(var i=0;i<L.length;i++)for(var j=i+1;j<L.length;j++){var a=L[i],b=L[j],p=kut(a),q=kut(b);if((a.duv!=null?a.duv:a.w)!==(b.duv!=null?b.duv:b.w))continue;var h=Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0),x=Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0),w=Math.min(p.x1-p.x0,q.x1-q.x0);if(x<-12||x>.6*w||h<.75*Math.max(p.y1-p.y0,q.y1-q.y0))continue;yap(a,b,{x0:Math.min(p.x0,q.x0),x1:Math.max(p.x1,q.x1),y0:Math.min(p.y0,q.y0),y1:Math.max(p.y1,q.y1)});L.splice(j,1);j=i}}
/* aynı açıklık iki kez bulunduysa ilki kalır */
function ayikla(c){pencereBir(c.el.filter(function(e){return e.tur==='pencere'}),function(e){return sinir(e.yuz[0])},function(a,b,k){a.yuz=[duvaraOturt(c.duv[a.duv].P,k)];if(b.srg)a.srg=1;c.el.splice(c.el.indexOf(b),1)});var ac=function(e){return e.tur==='kapi'||e.tur==='pencere'},K=[];c.el=c.el.filter(function(e){if(!ac(e))return true;var s=sinir(e.yuz[0]),a=(s.x1-s.x0)*(s.y1-s.y0);if(K.some(function(q){var w=Math.min(s.x1,q.x1)-Math.max(s.x0,q.x0),h=Math.min(s.y1,q.y1)-Math.max(s.y0,q.y0);return w>0&&h>0&&w*h>.3*Math.min(a,q.a)}))return false;s.a=a;K.push(s);return true});return c}
/* kapı açılış işareti: üçgenin ucu kol tarafında, tabanı menteşede; düz çizgi içeri, kesik çizgi dışarı */
function kapiIsaret(c,M,P,e,k){if(!P||P.length!==4)return;var sg=e.mnt!=='sag',o=sg?[P[0],[(P[1][0]+P[2][0])/2,(P[1][1]+P[2][1])/2],P[3]]:[P[1],[(P[0][0]+P[3][0])/2,(P[0][1]+P[3][1])/2],P[2]];c.beginPath();o.forEach(function(q,i){q=M(q);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.setLineDash(e.dsr?[6*k,4*k]:[]);c.strokeStyle='rgba(255,255,255,'+(e.mnt==null&&e.dsr==null?.35:.85)+')';c.lineWidth=1.3*k;c.stroke();c.setLineDash([])}
/* tavan cevabı -> {tip,dus,g,bas:[{g,s}]} mm */
function tavOku(v){var a=function(x,n,m){return +x>=n&&+x<=m?Math.round(x)*10:null},tip={pool:'havuz',flat_drop:'duz'}[v.type]||'yok';return {tip:tip,dus:a(v.drop_cm,3,80),g:a(v.band_cm,10,200),bas:tip==='havuz'?(v.steps||[]).map(function(q){var g=q&&a(q.width_cm,2,150),s=q&&a(q.height_cm,1,60);return g&&s?{g:g,s:s}:null}).filter(Boolean).slice(0,3):[]}}
var KOR={pool_edge:'tavan havuzu',above_cabinet:'dolap üstü',wall_top:'duvar üstü',behind_beam:'kiriş arkası'};
/* Gemini cevabını iç yapıya çevirir: {duv:[{P,donus}],ana,el:[{tur,yuz,duv,olc}],kose:[{x,y,tip}],en} */
function cevir(j){var duv=[],esle={},ana=-1;(j.walls||[]).forEach(function(w,i){var P=cizgiP(w);if(!P)return;esle[i]=duv.length;if(w.main&&ana<0)ana=duv.length;duv.push({P:P,donus:w.turn||'flat'})});
  if(!duv.length)return null;if(ana<0){var en=0;duv.forEach(function(d,i){var a=alan(d.P)*(d.donus==='flat'?2:1);if(a>en){en=a;ana=i}})}
  perspektif(duv,ana);
  var el=[],ek=function(tur,yuz,w){yuz=yuz.filter(Boolean);if(!yuz.length)return;var d=esle[w];if(d==null){var m=orta(yuz[0]);d=ana;duv.some(function(q,i){if(icinde(q.P,m[0],m[1])){d=i;return true}})}if(tur!=='kiris'&&tur!=='kolon')d=yanaAl(duv,ana,d,yuz[0],el);el.push({tur:petekMi(tur,duv[d],yuz[0]),yuz:yuz,duv:d,olc:{}})};
  (j.beams||[]).forEach(function(b){b&&(function(n){ek('kiris',[cok(b.polygon)],b.wall);if(el.length>n&&+b.depth_cm>=5&&+b.depth_cm<=400)el[n].dt=Math.round(b.depth_cm)*10})(el.length)});
  (j.columns||[]).forEach(function(b){b&&ek('kolon',(b.faces||[]).map(cok),b.wall);if(b&&+b.depth_cm>=5&&+b.depth_cm<=300&&el.length&&el[el.length-1].tur==='kolon')el[el.length-1].dt=Math.round(b.depth_cm)*10});
  (j.openings||[]).forEach(function(b){if(!b)return;var tur=b.kind==='door'?'kapi':'pencere',k=kutu4(b.box||b.box_2d||b.polygon);if(!k){ek(tur,[cok(b.polygon)],b.wall);return}var d=esle[b.wall];if(d==null)d=duvBul(duv,ana,k);d=yanaAl(duv,ana,d,kutuP(k),el);if(tur==='kapi'&&!kapiMi(duv[d],k))return;ek(tur,[duvaraOturt(duv[d].P,k)],null);if(el.length){var se=el[el.length-1];se.duv=d;if(tur==='kapi')kapiYon(se,b);else if(b.sliding)se.srg=1}});
  (j.niches||[]).forEach(function(b){var k=b&&kutu4(b.box);if(!k)return;var d=esle[b.wall];if(d==null)d=duvBul(duv,ana,k);ek('nis',[duvaraOturt(duv[d].P,k)],null);el[el.length-1].duv=d});
  (j.obstacles||[]).forEach(function(b){if(!b||!ENGEL[b.kind]||!Array.isArray(b.box)||b.box.length!==4)return;var k=b.box.map(Number);ek(ENGEL[b.kind],[cok([k[0],k[1],k[0],k[3],k[2],k[3],k[2],k[1]])],b.wall)});
  var kose=(j.corners||[]).map(function(c){var p=c&&c.point;return p&&p.length>1&&!isNaN(p[0])?{x:+p[1],y:+p[0],tip:c.type==='outer'?'dis':'ic'}:null}).filter(Boolean);
  var kor=(j.blind||[]).map(function(b){var l=b&&b.line;if(!Array.isArray(l)||l.length!==4)return null;l=l.map(Number);return l.some(isNaN)||Math.hypot(l[3]-l[1],l[2]-l[0])<25?null:{l:[l[1],l[0],l[3],l[2]],ad:KOR[b.kind]||'Tavan'}}).filter(Boolean).slice(0,4),M=duv[ana].P;
  if(M[0][1]<=4&&M[1][1]<=4&&!kor.some(function(q){return q.ad===KOR.wall_top}))kor.push({l:[M[0][0],8,M[1][0],8],ad:KOR.wall_top});
  var tv=j.ceiling||{};
  return {giz:(j.hidden||[]).filter(function(q){return q&&+q.depth_cm>=15&&+q.depth_cm<=120}),kor:kor,tf:Object.assign(tavOku(tv)||{},{isik:!!tv.light}),duv:duv,ana:ana,el:el,kose:kose,en:+j.main_width_cm>40&&+j.main_width_cm<2000?+j.main_width_cm:null}}
/* ana duvarın kolon ve kirişle örtülen kısmı da duvardır: köşeden köşeye, zeminden tavana tam yüz */
function tamYuz(){var d=T.duv[T.ana],H=izd(d.P),a=0,b=1,c=0;T.el.forEach(function(e){if(e.duv!==T.ana)return;var P=e.yuz[0];
    if(e.tur==='kolon'||e.tur==='dis'){var m=orta(P)[1];var s=sinir([].concat.apply([],e.yuz));[s.x0,s.x1].forEach(function(x){var u=H.geri(x,m)[0];if(u>-.5&&u<1.5){a=Math.min(a,u);b=Math.max(b,u)}})}
    if(e.tur==='kiris'){var s2=sinir(P),v=H.geri((s2.x0+s2.x1)/2,s2.y0)[1];if(v>-.6&&v<0)c=Math.min(c,v)}});
  if(a===0&&b===1&&c===0)return d.P;return [H.ileri(a,c),H.ileri(b,c),H.ileri(b,1),H.ileri(a,1)]}
/* ana duvarın sol / sağ köşesi içe mi dışa mı dönüyor */
function koseTip(yan){var P=T.duv[T.ana].P,p=yan==='sol'?P[3]:P[2],en=70,tip=null;T.kose.forEach(function(k){var d=Math.hypot(k.x-p[0],k.y-p[1]);if(d<en){en=d;tip=k.tip}});
  /* köşede kolon varsa zemindeki dış köşe kolona aittir, duvar yine içe döner */
  if(tip==='dis'&&T.el.some(function(e){if(e.duv!==T.ana||e.tur!=='kolon')return false;var s=sinir([].concat.apply([],e.yuz));return yan==='sol'?s.x0<p[0]+30&&s.x1>p[0]-60&&s.x0<p[0]+30:s.x1>p[0]-30&&s.x0<p[0]+60}))tip='ic';
  return tip||'ic'}

/* ================= 4 · ÇİZİM ================= */
var RENK={duvar:['34,211,238','59,130,246'],kiris:'168,85,247',kolon:'250,204,21',dis:'250,204,21',nis:'45,212,191',pencere:'239,68,68',kapi:'239,68,68',spot:'74,222,128',plafon:'74,222,128',avize:'74,222,128',aplik:'74,222,128',lineer:'74,222,128'},SARI='203,213,225',KORR='244,114,182';
var AD={kiris:'ÜST KİRİŞ',kolon:'KOLON / DİŞ',dis:'KOLON / DİŞ',pencere:'PENCERE',kapi:'KAPI',nis:'NİŞ',priz:'PRİZ',anahtar:'ANAHTAR',kombi:'KOMBİ',radyator:'PETEK',klima:'KLİMA',pano:'PANO',evye:'SU UCU',gider:'GİDER',boru:'BORU',led:'KABLO UCU',ahize:'DİYAFON',spot:'SPOT',plafon:'TAVAN LAMBASI',avize:'AVİZE',aplik:'APLİK',lineer:'LİNEER LED'};
var KIS={off:'Soldan',sag:'Sağdan',gen:'Genişlik',yuk:'Yükseklik',der:'Derinlik',kot:'Yerden',alt:'Yerden',en:'Duvar eni',boy:'Net tavan',ham:'Ham tavan',dus:'Düşüş',g:'Bant eni'};
function ren(e){return RENK[e.tur]||SARI}
function duvAd(i){return i===T.ana?'DUVAR':{inner_left:'SOL DUVAR',inner_right:'SAĞ DUVAR',outer_protrusion:'DIŞA DÖNEN YÜZ',flat:'YAN DUVAR'}[T.duv[i].donus]||'YAN DUVAR'}
function elAd(e){var a=AD[e.tur]||'ELEMAN';if(e.tur==='kiris'&&e.duv!==T.ana&&T.duv[e.duv]){var d=T.duv[e.duv].donus;if(d==='inner_left')a='SOL KİRİŞ';else if(d==='inner_right')a='SAĞ KİRİŞ'}return a}
function alanlar(e){if(LAMBA[e.tur])return [];if(!e.tur)return ['en','boy'];if(e.tur==='kombi')return ['off','kot'];var A=TIPLER[e.tur].alanlar.map(function(a){return a[0]}).filter(function(k){return k!=='sag'&&!((e.tur==='kolon'||e.tur==='dis')&&k==='kot')});(e.dy||[]).forEach(function(q,i){A.push('d'+(i+1)+'a','d'+(i+1)+'g')});return A}
/* kiriş dişleri: ölçüler e.olc.d1a / d1g, yönler e.dy=[{dy,yon}]; girilmeyen 10 cm sayılır */
function disLst(e){return (e.dy||[]).map(function(q,i){var a=e.olc['d'+(i+1)+'a'],g=e.olc['d'+(i+1)+'g'];return {a:a!=null?a:100,g:g!=null?g:100,dy:q.dy,yon:q.yon}})}
function disAd(f){var m=/^d(\d)([ag])$/.exec(f);if(!m)return null;var q=T.sec&&T.sec.e&&(T.sec.e.dy||[])[m[1]-1];return m[1]+'. diş '+(m[2]==='g'?'kalınlık':q&&q.dy==='yu'?'yukarı':'aşağı')}
function disKal(){if(T.f&&T.sayi){var v=Math.round(parseFloat(T.sayi.replace(',','.'))*10);if(v>=10)degYaz(T.f,v);T.sayi=''}}
function disEkle(dy){disKal();var e=T.sec&&T.sec.e;if(!e||e.tur!=='kiris'){e=T.el.filter(function(q){return q.tur==='kiris'&&q.duv===T.ana})[0];if(!e){de('Bu duvarda kiriş yok');return true}T.sec={e:e}}var D=e.dy=e.dy||[],s=D[D.length-1];if(D.length>=6){de('En fazla 6 diş');return true}if(e.duv!==T.ana){de('Yan duvardaki kirişin dişi, duvarlar oluşturulunca eklenir');return true}D.push({dy:dy,yon:s&&s.yon||'sag'});T.f='d'+D.length+'a';T.sayi='';alt();ist();taslak();return true}
function disSira(){var m=/^d(\d)[ag]$/.exec(T.f||'');return m?+m[1]-1:-1}
function disYap(v,i){disKal();var e=T.sec&&T.sec.e,D=e&&e.dy;if(!D||!D.length)return false;if(i==null)i=disSira();if(i<0)i=D.length-1;if(!D[i]){de((i+1)+'. diş yok');return true}
  if(v==='sil'){D.splice(i,1);for(var k=i+1;k<=D.length+1;k++)['a','g'].forEach(function(z){var n=e.olc['d'+(k+1)+z];if(n!=null&&k<=D.length)e.olc['d'+k+z]=n;else delete e.olc['d'+k+z]});T.f=D.length?'d'+Math.max(1,i)+'a':alanlar(e)[0]}else{if(v==='as'||v==='yu')D[i].dy=v;else D[i].yon=v;if(disSira()!==i)T.f='d'+(i+1)+'a'}T.sayi='';alt();ist();taslak();return true}
function disKesit(e){var z=tah(e);if(!z||!(e.dy||[]).length)return '';var o=null,f=T.f;if(T.sayi&&/^d\d/.test(f||'')){o=e.olc[f];var v=Math.round(parseFloat(T.sayi.replace(',','.'))*10);if(v>=10)e.olc[f]=v}try{return '<div style="height:170px;flex:none;display:flex;justify-content:center;border:1px solid var(--cizgi);border-radius:12px;background:var(--kart);overflow:hidden">'+kirisKesit(Object.assign({},z,{wall:1,mod:'ust',ust:z.yuk,dis:disLst(e)}),YT.boy,'').replace('<svg ','<svg style="height:100%;width:auto;max-width:100%" ')+'</div>'}finally{if(o!=null)e.olc[f]=o;else if(T.sayi&&/^d\d/.test(f||''))delete e.olc[f]}}
function disHtml(e){if(e.tur!=='kiris'||e.duv!==T.ana)return '';var D=e.dy||[],n=D.length,i=disSira(),q=D[i],AS='<path d="M12 5v14M6 13l6 6 6-6"/>',YU='<path d="M12 19V5M6 11l6-6 6 6"/>',B=function(v,t,on,ic){return '<button class="btn'+(on?' tOn':'')+'" data-t="kdis" data-v="'+v+'" aria-pressed="'+!!on+'" style="font-size:13px;min-height:38px;padding:3px 4px">'+ik(ic,16)+t+'</button>'};
  return (q?disKesit(e):'')+(q?'<div class="tR"><button class="btn" data-t="alan" data-f="yuk" style="min-height:34px">Kirişin kendi ölçüleri</button></div>':'')+(q?'<div class="tR" style="flex-wrap:nowrap">'+B('as','Aşağı',q.dy!=='yu',AS)+B('yu','Yukarı',q.dy==='yu',YU)+B('sol','Duvara',q.yon==='sol','<path d="M19 12H5M11 6l-6 6 6 6"/>')+B('sag','Odaya',q.yon!=='sol','<path d="M5 12h14M13 6l6 6-6 6"/>')+'<button class="btn" data-t="kdis" data-v="sil" aria-label="'+(i+1)+'. dişi sil" style="flex:none;width:42px;min-height:38px;padding:0">'+ik(IK.sil,18)+'</button></div>':'')+(n<6?'<div class="tR" style="flex-wrap:nowrap">'+B('+as',(n+1)+'. diş aşağı ekle',0,AS)+B('+yu',(n+1)+'. diş yukarı ekle',0,YU)+'</div>':'')}
var yaz=function(mm){return cm(mm)};
/* etikette girilen ölçüler; girilmeyen "?" */
function etiket(e,sec){var o=e.olc,a=elAd(e),n=!!NOKTA[e.tur];if(e.duv!==T.ana)return [a,''];var k=e.tur==='kiris'?['yuk','der']:e.tur==='kolon'||e.tur==='dis'?['gen','der']:['pencere','kapi','radyator','klima','pano','nis'].indexOf(e.tur)>=0?['gen','yuk']:['off','kot'];
  if(n&&!sec&&o[k[0]]==null&&o[k[1]]==null)return [a,''];var t=tah(e)||{},g=function(f){return o[f]!=null?yaz(o[f]):t[f]!=null?yaz(t[f]):'?'};return [a,(o[k[0]]==null||o[k[1]]==null?'~ ':'')+g(k[0])+' × '+g(k[1])+' cm']}
/* girilmemiş ölçülerin tahmini: çizimden hesaplanır, girilen her gerçek ölçüyle düzelir */
var YT=null;function hesapla(){try{YT=T&&T.duv.length?parcala():null}catch(x){YT=null}return YT}
function tah(e){var z=YT&&YT.es.filter(function(q){return q[0]===e})[0];return z?z[1]:null}
/* ---- asma tavan: ham = net + düşüş ---- */
function asTip(){return (T.as&&T.as.tip)||(T.tf&&T.tf.tip)||'yok'}
function asBas(){return asTip()!=='havuz'?[]:(T.as&&T.as.bas)||(T.tf&&T.tf.bas)||[]}
function asTop(){return asDeg('dus')+asBas().reduce(function(t,b){return t+b.s},0)}
function basAd(f){var m=/^([gs])(\d)$/.exec(f);return m?m[2]+'. diş '+(m[1]==='g'?'genişlik':'derinlik'):KIS[f]}
function asDeg(f){var a=T.as||{},t=T.tf||{},m=/^([gs])(\d)$/.exec(f);if(m){var b=asBas()[m[2]-1];return b?b[m[1]]:null}return f==='dus'?(a.dus!=null?a.dus:t.dus||150):f==='g'?(a.g!=null?a.g:t.g||600):f==='boy'?(YT?YT.boy:T.olc.boy||2600):a.ham!=null?a.ham:asDeg('boy')+asTop()}
function asGir(f){var a=T.as||{},m=/^([gs])(\d)$/.exec(f);if(m){var b=asBas()[m[2]-1];return b&&b['x'+m[1]]?b[m[1]]:null}return f==='boy'?T.olc.boy:a[f]}
function asYaz(f,v){var a=T.as=T.as||{},m=/^([gs])(\d)$/.exec(f);if(m){a.bas=JSON.parse(JSON.stringify(asBas()));var b=a.bas[m[2]-1];if(!b)return;if(v==null)delete b['x'+m[1]];else{b[m[1]]=v;b['x'+m[1]]=1}}if(f==='boy'){if(v==null)delete T.olc.boy;else T.olc.boy=v;a.ham=null}else{if(!m)a[f]=v;if((f==='ham'||f==='dus'||(m&&m[1]==='s'))&&a.ham!=null){var n=a.ham-asTop();if(n>=1500)T.olc.boy=n;else de('Düşüş ham tavandan büyük, kontrol edin')}}hesapla();taslak()}
/* diş ekle / sil: son basamak */
function basDeg(n){T.as=T.as||{};if(asTip()!=='havuz')T.as.tip='havuz';var B=JSON.parse(JSON.stringify(asBas()));if(n>0){if(B.length>=3){de('En fazla 3 diş');return}B.push({g:150,s:50})}else B.pop();T.as.bas=B;if(T.as.ham!=null)asYaz('ham',T.as.ham);if(n>0){T.sec={as:1};T.f='g'+B.length;T.sayi=''}hesapla();alt();ist();taslak()}
/* düşüş seçilince: ham girilmişse net, girilmemişse ham değişir */
function asDus(mm){T.as=T.as||{};if(asTip()==='yok')T.as.tip='duz';asYaz('dus',Math.max(0,Math.min(1500,mm)));alt();ist()}
/* c: tuval · M: 0-1000 -> piksel · F: yazı boyu · hd: dokunma kutuları (ekran) */
function katman(c,M,F,hd,sec){
  if(!T||!T.duv)return;var cz=F/11;hesapla();
  function yol(P){c.beginPath();P.forEach(function(q,i){var p=M(q[0],q[1]);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath()}
  function yuzey(P,r,nu,nv,dolgu,kal,on){yol(P);c.fillStyle='rgba('+r+','+dolgu+')';c.fill();
    if(nu){var Q=P.length===4?P:kutuP(sinir(P)),H=izd(Q),k;c.save();if(P.length!==4){yol(P);c.clip()}c.beginPath();for(k=1;k<nu;k++){var a=H.ileri(k/nu,0),b=H.ileri(k/nu,1);a=M(a[0],a[1]);b=M(b[0],b[1]);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])}for(k=1;k<nv;k++){a=H.ileri(0,k/nv);b=H.ileri(1,k/nv);a=M(a[0],a[1]);b=M(b[0],b[1]);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])}
      c.strokeStyle='rgba('+r+',.5)';c.lineWidth=.7*cz;c.stroke();c.restore()}
    yol(P);c.strokeStyle='rgb('+r+')';c.lineWidth=(on?3.4:kal)*cz;c.lineJoin='round';c.stroke()}
  var K0=M(0,0),K1=M(1000,1000);c.save();c.beginPath();c.rect(K0[0],K0[1],K1[0]-K0[0],K1[1]-K0[1]);c.clip();
  T.duv.forEach(function(d,i){yuzey(d.P,RENK.duvar[i===T.ana?1:0],i===T.ana?8:12,i===T.ana?6:8,i===T.ana?.2:.16,i===T.ana?2.2:1.4,sec&&sec.d===i)});
  T.el.forEach(function(e){var r=ren(e),k=/^(kiris|kolon|dis)$/.test(e.tur),on=sec&&sec.e===e;
    if(k)e.yuz.forEach(function(P){var s=sinir(P),w=(s.x1-s.x0),h=(s.y1-s.y0);yuzey(P,r,e.tur==='kiris'?Math.max(6,Math.round(w/22)):Math.max(3,Math.round(w/16)),e.tur==='kiris'?Math.max(3,Math.round(h/22)):Math.max(8,Math.round(h/24)),.26,2,on)});
    else e.yuz.forEach(function(P){yuzey(P,r,0,0,r===SARI?.28:.08,r===SARI?1.8:2.6,on);if(e.tur==='kapi')kapiIsaret(c,function(q){return M(q[0],q[1])},P,e,cz)})});
  var KR=T.tavTam?[]:T.kor||[];KR.forEach(function(k){var a=M(k.l[0],k.l[1]),b=M(k.l[2],k.l[3]);[['rgba(15,23,42,.7)',4.6],['rgb('+KORR+')',2.6]].forEach(function(z){c.beginPath();c.setLineDash([8*cz,5*cz]);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.strokeStyle=z[0];c.lineWidth=z[1]*cz;c.stroke()});c.setLineDash([])});c.restore();
  /* zemin köşelerinde 90° dönüş okları */
  T.kose.forEach(function(k){var p=M(k.x,k.y),L=F*2.1,ic=k.tip==='ic';c.strokeStyle='#e0fbff';c.fillStyle='#e0fbff';c.lineWidth=1.5*cz;c.lineCap='round';
    [[1],[-1]].forEach(function(s){var dx=s[0]*L*.9,dy=(ic?1:-1)*L*.42,y0=p[1]+(ic?0:L*.55)+F*.35,x1=p[0]+dx,y1=y0+dy,n=Math.atan2(dy,dx);c.beginPath();c.moveTo(p[0],y0);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(x1,y1);c.lineTo(x1-F*.55*Math.cos(n-.45),y1-F*.55*Math.sin(n-.45));c.moveTo(x1,y1);c.lineTo(x1-F*.55*Math.cos(n+.45),y1-F*.55*Math.sin(n+.45));c.stroke()})});
  /* etiketler: çakışmaz, ekran dışına taşmaz */
  var W=c.__w,Hh=c.__h,dolu=[],Lb=[];
  T.el.forEach(function(e){if(LAMBA[e.tur]){var L_=T.el.filter(function(q){return q.tur===e.tur}),se=sec&&sec.e&&sec.e.tur===e.tur?sec.e:L_.filter(function(q){var o=orta(q.yuz[0]),p=M(o[0],o[1]);return p[0]>0&&p[0]<W&&p[1]>0&&p[1]<Hh})[0]||L_[0];if(se!==e)return;var ol=orta(e.yuz[0]);Lb.push({p:M(ol[0],ol[1]),r:ren(e),t:[AD[e.tur]+(L_.length>1?' · '+L_.length+' adet':''),''],h:{e:e},ana:0});return}var o=orta(e.yuz[0]),sc=!!(sec&&sec.e===e);if(NOKTA[e.tur]&&e.duv!==T.ana&&!sc)return;Lb.push({p:M(o[0],o[1]),r:ren(e),kc:!!NOKTA[e.tur]&&!sc,t:etiket(e,sc),h:{e:e},ana:e.duv===T.ana})});
  var A=T.duv[T.ana].P,al=M((A[3][0]+A[2][0])/2,(A[3][1]+A[2][1])/2),ym=M((A[0][0]+A[3][0])/2,(A[0][1]+A[3][1])/2);
  Lb.unshift({p:[al[0],al[1]-F*1.6],r:RENK.duvar[1],t:['↔',(T.olc.en!=null?yaz(T.olc.en):YT?'~ '+yaz(YT.L):'?')+' cm'],h:{d:T.ana,f:'en'},ana:1,sabit:1},{p:[ym[0]+F*3,ym[1]],r:RENK.duvar[1],t:['↕',(T.olc.boy!=null?yaz(T.olc.boy):YT?'~ '+yaz(YT.boy):'?')+' cm'],h:{d:T.ana,f:'boy'},ana:1,sabit:1});
  T.duv.forEach(function(d,i){if(i===T.ana)return;var o=orta(d.P.map(function(q){return [q[0],Math.max(0,Math.min(1000,q[1]))]}));Lb.push({p:M(o[0],o[1]),r:RENK.duvar[0],t:[duvAd(i),''],h:{d:i},ana:0})});
  KR.forEach(function(k){Lb.push({p:M((k.l[0]+k.l[2])/2,(k.l[1]+k.l[3])/2),r:KORR,t:['Kör nokta · '+k.ad,''],h:{kor:1},ana:1})});
  T.kose.forEach(function(k){var p=M(k.x,k.y);Lb.push({p:[p[0],p[1]+F*2],r:null,t:['90° '+(k.tip==='ic'?'İÇ':'DIŞ'),''],h:null,sabit:1})});
  c.textBaseline='middle';c.textAlign='left';
  Lb=Lb.filter(function(l){return l.sabit}).concat(Lb.filter(function(l){return !l.sabit&&!l.kc}),Lb.filter(function(l){return l.kc}));
  var KU=T.el.filter(function(e){return !/^(kiris|kolon|dis)$/.test(e.tur)}).map(function(e){var s=sinir(e.yuz[0]),a=M(s.x0,s.y0),b=M(s.x1,s.y1),q=[a[0],a[1],b[0],b[1]];q.e=e;return q});
  Lb.forEach(function(l){var f1=(l.ana?600:500)+' '+F+'px "Barlow Semi Condensed",sans-serif';c.font=f1;var w1=c.measureText(l.t[0]).width,w2=l.t[1]?c.measureText(l.t[1]).width+F*1.1:0,w=w1+w2+F*1.1,h=F*1.75,x=l.p[0]+(l.sabit?-w/2:F*.9),y=l.p[1]-(l.sabit?h/2:F*2.4);
    if(l.p[0]<-w||l.p[0]>W+w||l.p[1]<-h*3||l.p[1]>Hh+h*3)return;
    /* en az şey örten boş yer: öteki etiketler > başka elemanın noktası > eleman çizimi > uzaklık */
    var bp=1e12,bx=x,by=y,X_=l.sabit?[x,x-w*.6,x+w*.6]:[x,l.p[0]-w/2,l.p[0]-w-F*.9],kes=function(a,b,q){return Math.max(0,Math.min(a+w,q[2])-Math.max(a,q[0]))*Math.max(0,Math.min(b+h,q[3])-Math.max(b,q[1]))};
    X_.forEach(function(xa,xi){for(var n=0;n<11;n++){var a=Math.max(2,Math.min(W-w-2,xa)),b=Math.max(2,Math.min(Hh-h-2,y+(n%2?-1:1)*Math.ceil(n/2)*h*.75)),pu=xi*.25+Math.abs(b-y)/h*.5;
      dolu.forEach(function(q){if(kes(a,b,q)>0)pu+=100+kes(a,b,q)/(w*h)*100});if(!l.sabit)Lb.forEach(function(q){if(!q.sabit&&!q.kc&&q.p[0]>a-F*.4&&q.p[0]<a+w+F*.4&&q.p[1]>b-F*.4&&q.p[1]<b+h+F*.4)pu+=6});
      if(!l.sabit)KU.forEach(function(q){if(!l.h||q.e!==l.h.e)pu+=kes(a,b,q)/(w*h)*3});if(pu<bp){bp=pu;bx=a;by=b}}});
    x=bx;y=by;if(l.kc&&bp>=100)return;dolu.push([x-1,y-1,x+w+1,y+h+1]);
    var on=sec&&l.h&&((l.h.e&&sec.e===l.h.e)||(l.h.d!=null&&sec.d===l.h.d&&(!l.h.f||l.h.f===sec.f)));
    if(!l.sabit){c.strokeStyle='rgb('+l.r+')';c.lineWidth=cz;c.beginPath();c.moveTo(l.p[0],l.p[1]);c.lineTo(Math.max(x,Math.min(x+w,l.p[0])),y+h/2);c.stroke();c.beginPath();c.arc(l.p[0],l.p[1],F*.34,0,7);c.fillStyle='rgb('+l.r+')';c.fill();c.strokeStyle='#fff';c.lineWidth=.8*cz;c.stroke()}
    c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,F*.3);else c.rect(x,y,w,h);c.fillStyle=l.r?'rgba('+(on?'15,23,42':'15,23,42')+',.82)':'rgba(15,23,42,.6)';c.fill();if(l.r){c.strokeStyle=on?'#fff':'rgb('+l.r+')';c.lineWidth=(on?2:1.1)*cz;c.stroke()}
    c.fillStyle='#fff';c.fillText(l.t[0],x+F*.55,y+h/2+F*.04);
    if(w2){var bx=x+w1+F*.95;c.fillStyle=/[?~]/.test(l.t[1])?'rgba(255,255,255,.16)':'#fff';c.beginPath();if(c.roundRect)c.roundRect(bx,y+h*.14,w2-F*.35,h*.72,F*.2);else c.rect(bx,y+h*.14,w2-F*.35,h*.72);c.fill();c.fillStyle=/[?~]/.test(l.t[1])?'#fff':'#0f172a';c.fillText(l.t[1],bx+F*.35,y+h/2+F*.04)}
    if(hd&&l.h)hd.push({x0:x-6,y0:y-8,x1:x+w+6,y1:y+h+8,h:l.h})})}
/* ekran tuvali */
var G={k:1,x:0,y:0},VUR=[],RAF=0,CW=0,CH=0;
/* DOLU: fotoğraf alanı doldurur (yanlara parmakla kayar); kapalıyken bütün kare görünür */
var DOLU=true;
function sigdir(){G={k:1,x:0,y:0,oto:1};if(!DOLU||!T||!T.im||T.tar||!CW)return;var b=temel(),k=Math.min(2.6,Math.max(CW/(T.w*b.k),CH/(T.h*b.k)));if(k<1.05)return;var m=T.duv[T.ana]?orta(T.duv[T.ana].P):[500,500];G.k=k;G.x=CW/2-(m[0]/1000*T.w*b.k+b.x)*k;G.y=CH/2-(T.h/2*b.k+b.y)*k;sinirla()}
/* fotoğraf kenarı boşluk açmaz; alandan küçük kalan yön ortalanır */
function sinirla(){if(G.k<=1.02){G={k:1,x:0,y:0};return}var b=temel(),w=T.w*b.k*G.k,h=T.h*b.k*G.k,s=function(g,o,C,u){return u<=C?(C-u)/2-o:Math.min(-o,Math.max(C-u-o,g))};G.x=s(G.x,b.x*G.k,CW,w);G.y=s(G.y,b.y*G.k,CH,h)}
/* ölçüsü yazılan parça ekranda kalır */
function odakla(){if(!T||!T.sec||T.sec.as||!T.f||G.k<=1.02)return;var P=T.sec.e?T.sec.e.yuz[0]:T.duv[T.sec.d]&&T.duv[T.sec.d].P;if(!P)return;var o=orta(P),p=harita().M(o[0],o[1]);if(p[0]>30&&p[0]<CW-30&&p[1]>20&&p[1]<CH-20)return;G.oto=0;G.x+=CW/2-p[0];G.y+=CH/2-p[1];sinirla()}
function boyut(){if(!cv)return;var r=cv.parentNode.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);CW=r.width;CH=r.height;if(!CW||!CH)return;cv.width=Math.round(CW*d);cv.height=Math.round(CH*d);cx.setTransform(d,0,0,d,0,0);if(T&&T.im){if(G.oto)sigdir();else sinirla();odakla()}ist()}
function temel(){var k=Math.min(CW/T.w,CH/T.h);return {k:k,x:(CW-T.w*k)/2,y:(CH-T.h*k)/2}}
function harita(){var b=temel(),k=b.k*G.k;return {k:k,x:b.x*G.k+G.x,y:b.y*G.k+G.y,M:function(x,y){return [x/1000*T.w*k+b.x*G.k+G.x,y/1000*T.h*k+b.y*G.k+G.y]},ters:function(X,Y){return [(X-b.x*G.k-G.x)/k/T.w*1000,(Y-b.y*G.k-G.y)/k/T.h*1000]}}}
function ist(){if(!RAF)RAF=requestAnimationFrame(function(){RAF=0;ciz()})}
function ciz(){if(!T||!cx||!T.im)return;var h=harita();VUR=[];cx.clearRect(0,0,CW,CH);cx.drawImage(T.im,h.x,h.y,T.w*h.k,T.h*h.k);cx.__w=CW;cx.__h=CH;/* yazılan ölçü onaylanmadan çizimde görünür */
  var co=T.f&&T.sayi&&T.sec&&!T.sec.as?(T.sec.e?T.sec.e.olc:T.olc):null,cf=T.f,ce=co&&co[cf],cv_=co&&Math.round(parseFloat(T.sayi.replace(',','.'))*10);if(co&&!(cv_>=(cf==='boy'?1500:cf==='en'?500:cf==='off'||cf==='kot'||cf==='alt'?0:10)))co=null;if(co)co[cf]=cv_;
  try{katman(cx,h.M,CW<500?(G.k>1.3?12:10.5):13,VUR,T.sec)}finally{if(co){if(ce==null)delete co[cf];else co[cf]=ce;hesapla()}}
  var P=tutP();if(P)P.forEach(function(q){var p=h.M(q[0],q[1]);cx.beginPath();cx.arc(p[0],p[1],9,0,7);cx.fillStyle='rgba(255,255,255,.35)';cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke()})}
function tutP(){if(!T||!T.sec||T.tar)return null;return T.sec.e?T.sec.e.yuz[0]:T.sec.d!=null&&!T.sec.f?T.duv[T.sec.d].P:null}
/* renk katmanı ve ölçüler basılmış kayıt fotoğrafı */
function arFoto(){return new Promise(function(ok){var c=document.createElement('canvas');c.width=T.w;c.height=T.h;var g=c.getContext('2d');g.drawImage(T.im,0,0);g.__w=T.w;g.__h=T.h;katman(g,function(x,y){return [x/1000*T.w,y/1000*T.h]},Math.max(13,Math.max(T.w,T.h)/62),null,null);c.toBlob(ok,'image/jpeg',.88)})}

/* ================= 5 · BİRLEŞTİRME (Wall Chain) =================
   Oda = sıralı duvar dizisi. Zincir saat yönündeyse "sağ" bir sonraki, tersse bir önceki duvardır.
   İç köşede sağa bağlanan duvar 90° saat yönünde, sola bağlanan ters yönde döner; dış köşede tam tersi. */
var SR=['E','S','W','N'];
function don(d,n){return SR[(SR.indexOf(d)+n+8)%4]}
function saat(o){var P=poly(o);return P&&yonSg(P,!!o.acik)<0?-1:1}
function komsu(o,w,yan){var n=o.dirs.length,k=w+(yan==='sag'?1:-1)*saat(o);if(k>=1&&k<=n)return k;return o.acik?0:k<1?n:1}
function taranmis(o,w){return ((o.wf||{})[w]||[]).some(function(f){return f.tid})}
/* seçilen yön için ne yapılacağını bulur: boş duvarı doldur ya da zincire ekle; olmuyorsa null */
function hedef(o,ref,yon){
  if(yon==='sag'||yon==='sol'){var k=komsu(o,ref,yon);if(k)return taranmis(o,k)?null:{w:k};return o.acik?{ek:yon,ara:0}:null}
  var y=['sag','sol'];for(var i=0;i<2;i++){var a=komsu(o,ref,y[i]);if(!a)continue;var b=komsu(o,a,y[i]);if(b&&b!==ref){if(o.dirs[b-1]===don(o.dirs[ref-1],2)&&!taranmis(o,b))return {w:b};if(o.dirs[b-1]===don(o.dirs[ref-1],2))return null}else if(!b&&o.acik&&o.dirs[a-1]===don(o.dirs[ref-1],y[i]==='sag'?1:-1))return {ek:y[i],ara:0,karsi:1,uc:a}}
  return o.acik&&!komsu(o,ref,'sag')?{ek:'sag',ara:1,karsi:1}:o.acik&&!komsu(o,ref,'sol')?{ek:'sol',ara:1,karsi:1}:null}
/* zincirin sağ ya da sol ucuna duvar ekler, bütün numaraları kaydırır; yeni duvarın numarasını döndürür */
function uca(o,yan,dir,L,tas){var n=o.dirs.length,son=(yan==='sag')===(saat(o)>0),no=son?n+1:1,kay=function(w){return son?(w>n?w+1:w):w+1};
  o.items.forEach(function(i){i.wall=kay(i.wall)});if(o.wf){var y={};Object.keys(o.wf).forEach(function(q){y[kay(+q)]=o.wf[q]});o.wf=y}
  if(!son)(o.ara||[]).forEach(function(a){if(a.wall!=null)a.wall++});if(!o.tas)o.tas=o.dirs.map(function(){return 0});if(!o.th)o.th=o.dirs.map(function(){return [null,null]});
  var ek=function(A,v){if(A)A.splice(son?A.length:0,0,v)},sg=saat(o),en=Math.max.apply(null,o.tas);ek(o.tas,tas?en+1:0);ek(o.len,L);ek(o.px,L/30);ek(o.th,[null,null]);ek(o.dirs,dir);
  o.acik=true;var P=poly(o);delete P.sg;if(yonSg(P,true)!==sg)o.ysg=sg;else delete o.ysg; /* ilk köşe dışa dönünce odanın içi ters tarafa geçmesin */
  return no}
/* ortak köşe kolonu: iki fotoğrafta da görünür, bir kez sayılır; birinin genişliği ötekinin derinliğidir */
function koseBirlestir(o,a,b){ /* b, a duvarının içeriden bakınca sağında */
  var kol=function(w,ucta){var L=edgeLen(o,w),pay=Math.max(120,L*.05);return o.items.filter(function(i){return i.wall===w&&(i.t==='kolon'||i.t==='dis')&&(ucta?i.kose===1||(i.off||0)+(i.gen||0)>=L-pay:i.kose===-1||(i.off||0)<=pay)})[0]},A=kol(a,true),B=kol(b,false),LA=edgeLen(o,a);
  if(A)A.off=Math.max(0,LA-A.gen);
  if(B)B.off=0;if(!A||!B)return 0;
  var ol=function(i,f){return i[f]!=null&&!(i.bos&&i.bos[f])};
  if(ol(B,'gen')||!ol(A,'der')){A.der=B.gen;if(ol(B,'gen'))bosSil(A,'der')}
  if(ol(B,'der')&&!ol(A,'gen')){A.gen=B.der;A.off=Math.max(0,LA-A.gen);bosSil(A,'gen')}
  if(ol(B,'yuk')&&!ol(A,'yuk')){A.yuk=B.yuk;bosSil(A,'yuk')}
  o.items.splice(o.items.indexOf(B),1);delete A.kose;return 1}
/* Y: {L,olculu,items,wf}  ·  H: hedef()  ·  dis: köşe dışa dönüyor */
function bagla(o,ref,yon,H,dis,Y){var no,ort=0;
  if(H.w){no=H.w;if(Y.olculu){o.len[no-1]=Y.L;if(o.tas)o.tas[no-1]=0}else if(!o.len[no-1]||(o.tas&&o.tas[no-1])){o.len[no-1]=Y.L;if(!o.tas)o.tas=o.dirs.map(function(){return 0});o.tas[no-1]=o.tas[no-1]||Math.max.apply(null,o.tas)+1}}
  else{var i=H.ek==='sag'?1:-1,d0=o.dirs[ref-1];
    if(H.karsi){if(H.ara){no=uca(o,H.ek,don(d0,i),3000,true);if(no===1)ref++}no=uca(o,H.ek,don(d0,2),Y.L,!Y.olculu)}
    else no=uca(o,H.ek,don(d0,dis?-i:i),Y.L,!Y.olculu)}
  var L=edgeLen(o,no),k=L/Y.L;Y.items.forEach(function(it){if(k!==1){['off','gen','sag'].forEach(function(f){if(it[f]!=null&&(!it.bos||it.bos[f]))it[f]=Math.round(it[f]*k)})}it.wall=no;
    if(o.items.some(function(q){return q.wall===no&&q.t===it.t&&Math.abs((q.off||0)-it.off)<250&&Math.abs((q.kot!=null?q.kot:q.alt||0)-(it.kot!=null?it.kot:it.alt||0))<400}))return;o.items.push(it)});
  if(!o.wf)o.wf={};o.wf[no]=Y.wf.concat(o.wf[no]||[]);
  var s=komsu(o,no,'sag'),l=komsu(o,no,'sol');if(s&&s!==no)ort+=koseBirlestir(o,no,s);if(l&&l!==no&&l!==s)ort+=koseBirlestir(o,l,no);
  oturt(o);return {no:no,ortak:ort}}
/* tüm ölçüler girilip zincir başa dönünce oda kendiliğinden kapanır */
function fark(o){var x=0,y=0;o.dirs.forEach(function(d,i){var v=VEC[d];x+=v[0]*o.len[i];y+=v[1]*o.len[i]});return [x,y]}
function oturt(o){var f=fark(o);if(o.acik&&o.dirs.length>=4&&Math.abs(f[0])<=10&&Math.abs(f[1])<=10){delete o.acik;delete o.ysg;return true}return false}
/* oda dört 90° dönüşle tamamlanıyorsa kapanabilir */
function kapanir(o){if(!o||!o.acik||o.dirs.length<4)return false;var t=0,n=o.dirs.length;for(var i=0;i<n;i++){var d=(SR.indexOf(o.dirs[(i+1)%n])-SR.indexOf(o.dirs[i])+4)%4;if(d===2)return false;t+=d===3?-1:d}return Math.abs(t)===4}
/* ölçülmemiş duvarları karşılıklı ölçülerden hesaplar; ölçülenler tutmuyorsa kaç cm olduğunu söyler */
function kapat(o){var f=fark(o),yaz_=[];[0,1].forEach(function(ek){if(Math.abs(f[ek])<=10)return;var A=[];o.dirs.forEach(function(d,i){if(VEC[d][ek]&&o.tas&&o.tas[i])A.push(i)});
    A.sort(function(a,b){return o.tas[b]-o.tas[a]});var tm=A.some(function(i){var L=Math.round(o.len[i]-f[ek]*VEC[o.dirs[i]][ek]);if(L<100)return false;var k=L/o.len[i];o.items.forEach(function(q){if(q.wall===i+1&&q.bos)['off','gen','sag'].forEach(function(g){if(q[g]!=null&&q.bos[g])q[g]=Math.round(q[g]*k)})});o.len[i]=L;
      if(o.dirs.every(function(d,j){return j===i||!VEC[d][ek]||!o.tas[j]}))o.tas[i]=0;return true}); /* geri kalanı ölçülüyse sonuç kesindir */
    if(!tm)yaz_.push((ek?'boyda ':'ende ')+cm(Math.abs(f[ek]))+' cm')});
  return yaz_.length?yaz_.join(', '):(oturt(o),'')}

/* taranan duvardan oda elemanları */
function parcala(){var d=T.duv[T.ana],P=tamYuz(),H=izd(P),u=function(a,b){return Math.hypot((P[a][0]-P[b][0])*T.w,(P[a][1]-P[b][1])*T.h)},kis=function(v){return Math.max(0,Math.min(1,v))},items=[],es=[],
    pay=function(e,y){var Q=e.yuz[0],k=(Q.length===4?Q:kutuP(sinir(Q))).map(function(q){return H.geri(q[0],q[1])});return Math.abs(y?(k[2][1]+k[3][1]-k[0][1]-k[1][1])/2:(k[1][0]+k[2][0]-k[0][0]-k[3][0])/2)},
    /* ölçek: girilen gerçek ölçü > odadaki tavan > kapı 90×210 > Gemini'nin tahmini */
    olcek=function(f,y,en_,boy_){var L=T.el.filter(function(e){return e.duv===T.ana&&!NOKTA[e.tur]&&!/^(kolon|dis|kiris)$/.test(e.tur)}),g=L.filter(function(e){return e.olc[f]>100&&pay(e,y)>.03})[0];if(g)return Math.round(g.olc[f]/pay(g,y));var kp=L.filter(function(e){var s=sinir(e.yuz[0]);return e.tur==='kapi'&&s.x0>5&&s.x1<995&&s.y0>5&&s.y1<995})[0],v=kp&&(y?OGR.orta('kapi.boy',2100):OGR.orta('kapi.en',900))/(pay(kp,y)||1);return v>=en_&&v<=boy_?Math.round(v/10)*10:null},
    boy=T.olc.boy||(T.o&&T.o.h)||olcek('yuk',1,2200,3500)||2600,
    en=T.olc.en||olcek('gen',0,900,9000)||(T.en?T.en*10:Math.round(Math.max(.3,Math.min(5,(u(0,1)+u(3,2))/((u(0,3)+u(1,2))||1)))*boy/50)*50);
  T.el.forEach(function(e){if(e.duv!==T.ana)return;var Q=e.yuz[0],k=(Q.length===4?Q:kutuP(sinir(Q))).map(function(q){return H.geri(q[0],q[1])}),u0=kis((k[0][0]+k[3][0])/2),u1=kis((k[1][0]+k[2][0])/2),v0=kis((k[0][1]+k[1][1])/2),v1=kis((k[2][1]+k[3][1])/2),nk=!!(NOKTA[e.tur]),bes=function(x){return Math.round(x/10)};
    if(u1<u0){var t=u0;u0=u1;u1=t}if(e.tur==='kiris'&&u1-u0>.88){u0=0;u1=1}
    var yas=0;if(e.tur==='kolon'||e.tur==='dis'){var s_=sinir([].concat.apply([],e.yuz)),my=(s_.y0+s_.y1)/2,a_=H.geri(s_.x0,my)[0],b_=H.geri(s_.x1,my)[0];if(b_>.94&&a_>.06){yas=1}else if(a_<.06&&b_<.94)yas=-1} /* köşeye değen kolon köşeye oturur */
    var g={tur:e.tur,duvar:1,soldan:bes((nk?(u0+u1)/2:u0)*en),yerden:bes((1-(nk?(v0+v1)/2:v1))*boy)};if(!nk){g.genislik=Math.max(5,bes((u1-u0)*en));g.yukseklik=Math.max(5,bes((v1-v0)*boy))}
    var o=GEM.odaYap({tavan:boy/10,duvarlar:[{yon:'sag',cm:en/10}],elemanlar:[g]}),it=o&&o.items[0];if(!it)return;it.gf=1;bosYap(it);if(e.tur==='kapi'){it.mnt=e.mnt||'sol';if(e.dsr)it.dsr=true}if(e.tur==='pencere'&&e.srg)it.km='surgu';
    if(e.dt&&it.der!=null)it.der=e.dt;
    if(e.tur==='kiris'&&u0===0&&u1===1){it.off=0;it.gen=en;it.sag=0}
    TIPLER[e.tur].alanlar.forEach(function(a){var f=a[0];if(e.olc[f]==null)return;bosSil(it,f);it[f]=e.olc[f];if(e.tur==='kiris'){if(f==='kot')it.yuk=Math.max(10,boy-it.kot);if(f==='yuk'&&e.olc.kot==null)it.kot=Math.max(0,boy-it.yuk)}});if(e.tur==='kiris'){it.gen=Math.max(10,Math.min(it.gen,en-(it.off||0)));it.sag=Math.max(0,en-(it.off||0)-it.gen);it.h0=boy;if((e.dy||[]).length){it.mod='ust';it.ust=it.yuk;it.dis=disLst(e)}}if(e.tur==='kolon'||e.tur==='dis'){it.kot=0;if(e.olc.yuk==null)it.yuk=boy;if(it.bos){delete it.bos.kot;delete it.bos.yuk;if(!Object.keys(it.bos).length)delete it.bos}}
    if(yas){it.off=yas>0?Math.max(0,en-it.gen):0;if(e.olc.off!=null)it.off=e.olc.off;it.kose=yas}
    if(e.tur==='kiris'&&it.bos&&T.olc.boy&&(e.olc.kot!=null||e.olc.yuk!=null)){bosSil(it,'kot');bosSil(it,'yuk')}
    items.push(it);es.push([e,it])});
  return {es:es,L:en,olculu:T.olc.en!=null,boy:boy,items:items}}

/* ================= 6 · ARŞİV =================
   IndexedDB "armode_tarama": k = kayıt (küçük), b = dosyalar (ham fotoğraf, AR fotoğraf)
   Müşteri -> Oda -> Duvar; uygulama sürümünde aynı dosyalar Belgeler/ARMODE/<müşteri>/<oda>/ klasörüne de yazılır */
var DBP=null;
function db(){return DBP||(DBP=new Promise(function(ok,no){var r=indexedDB.open('armode_tarama',1);r.onupgradeneeded=function(){r.result.createObjectStore('k',{keyPath:'id'});r.result.createObjectStore('b')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){DBP=null;no(r.error)}}))}
function is(ad,mod,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction(ad,mod),s=t.objectStore(ad),r=fn(s);t.oncomplete=function(){ok(r&&r.result)};t.onerror=t.onabort=function(){no(t.error||new Error('depo'))}})})}
var ARS={
  yaz:function(k){return is('k','readwrite',function(s){return s.put(k)})},al:function(id){return is('k','readonly',function(s){return s.get(id)})},hepsi:function(){return is('k','readonly',function(s){return s.getAll()})},
  dosyaYaz:function(a,b){return is('b','readwrite',function(s){return s.put(b,a)})},dosya:function(a){return is('b','readonly',function(s){return s.get(a)})},
  sil:function(id){return is('k','readwrite',function(s){return s.delete(id)}).then(function(){return is('b','readwrite',function(s){s.delete(id+':ham');s.delete(id+':gor');return s.delete(id+':ar')})})}};
var temizAd=function(s){return String(s||'').replace(/[^\wığüşöçİĞÜŞÖÇ -]/g,'').trim()||'Adsiz'};
function yol(k,ek){return 'ARMODE/'+temizAd(k.musteri.ad)+' '+String(k.musteri.id).slice(-5)+'/'+temizAd(k.oda)+'/Duvar '+k.duvar+' '+k.id.slice(-5)+' '+ek}
async function b64(b){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result.split(',')[1])};r.onerror=no;r.readAsDataURL(b)})}
/* telefon klasörüne kopya: ekran işini bekletmez, olmazsa uygulama içi arşiv yeter */
async function klasore(k,ham,ar){var P=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Filesystem;if(!window.APK||!P)return;
  try{await P.writeFile({path:k.raw_image_path,data:await b64(ham),directory:'DOCUMENTS',recursive:true});await P.writeFile({path:k.ar_annotated_image_path,data:await b64(ar),directory:'DOCUMENTS',recursive:true});await P.writeFile({path:yol(k,'topoloji.json'),data:JSON.stringify(k.topology_json,null,1),directory:'DOCUMENTS',encoding:'utf8',recursive:true});k.klasor=1;await ARS.yaz(k)}catch(x){}}
function topoloji(Y,o,no,bag){var ol=function(i){var r={};TIPLER[i.t].alanlar.forEach(function(a){if(i[a[0]]!=null)r[a[0]]=i[a[0]]});return r},grup=function(L){return Y.items.filter(function(i){return L.indexOf(i.t)>=0}).map(function(i){return {tur:i.t,olcu_mm:ol(i),olculmeyen:Object.keys(i.bos||{})}})},P1=['kiris','kolon','dis','pencere','kapi'];
  return {surum:1,duvar:{no:no,yon:o.dirs[no-1],genislik_mm:o.len[no-1],genislik_olculdu:!(o.tas&&o.tas[no-1]),yukseklik_mm:o.h,sol_kose:koseTip('sol'),sag_kose:koseTip('sag')},baglanti:bag,zincir:o.dirs.map(function(d,i){return {duvar:i+1,yon:d,mm:o.len[i],olculdu:!(o.tas&&o.tas[i])}}),oda_kapali:!o.acik,
    beams:grup(['kiris']),columns:grup(['kolon','dis']),openings:grup(['pencere','kapi']),obstacles:Y.items.filter(function(i){return P1.indexOf(i.t)<0}).map(function(i){return {tur:i.t,olcu_mm:ol(i),olculmeyen:Object.keys(i.bos||{})}}),
    goruntu:{genislik:T.w,yukseklik:T.h,model:T.model||null,duvarlar:T.duv.map(function(d,i){return {poligon:d.P,donus:d.donus,ana:i===T.ana}}),elemanlar:T.el.map(function(e){return {tur:e.tur,duvar:e.duv,yuzler:e.yuz}}),koseler:T.kose}}}
function kucukFoto(b,M,q){return new Promise(function(ok,no){var u=URL.createObjectURL(b),i=new Image();i.onload=function(){var r=Math.min(1,M/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*r);c.height=Math.round(i.height*r);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};i.onerror=no;i.src=u})}
/* taranıp henüz odaya eklenmemiş iş kaybolmaz */
var TZ=0;function taslak(hemen){if(!T||T.bitti||!T.id)return;clearTimeout(TZ);var t=T,f=function(){ARS.yaz({id:t.id,taslak:1,t:t.t,mid:t.mid,w:t.w,h:t.h,is:{duv:t.duv,ana:t.ana,el:t.el,kose:t.kose,en:t.en,olc:t.olc,model:t.model,as:t.as,tf:t.tf,kor:t.kor,giz:t.giz,tavTam:t.tavTam,f35:t.f35}}).catch(function(){})};if(hemen)f();else TZ=setTimeout(f,600)}

/* ================= 7 · EKRAN ================= */
var OK_='<path d="M5 12h14M13 6l6 6-6 6"/>',ik=function(p,b){return '<svg viewBox="0 0 24 24" width="'+(b||20)+'" height="'+(b||20)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'};
var IK={cek:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>',gal:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/>',ars:'<path d="M3 7h18v13H3zM3 7l2-3h14l2 3M9 12h6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',mik:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',sil:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',geri:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',tek:'<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',ekle:'<path d="M12 5v14M5 12h14"/>',sag:OK_,sol:'<path d="M19 12H5M11 6l-6 6 6 6"/>',arka:'<path d="M4 6h16M4 18h16M12 9v6"/>',yeni:'<rect x="4" y="5" width="16" height="14" rx="1.5" stroke-dasharray="3 2.5"/><path d="M12 9v6M9 12h6"/>'};
function kur(){if(ov)return;var st=document.createElement('style');
  st.textContent='#taraOv{position:fixed;inset:0;z-index:8990;background:var(--bg);color:var(--yazi);display:none;flex-direction:column;user-select:none;-webkit-user-select:none;padding-top:env(safe-area-inset-top)}#taraOv.ac{display:flex}'
  +'#taraOv .tU{display:flex;align-items:center;gap:6px;padding:6px 10px}#taraOv .tU b{flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#taraOv .tU .btn{padding:0 10px;height:38px;display:inline-flex;align-items:center;gap:6px}'
  +'#taraOv .tT{flex:1;min-height:0;position:relative;background:#0f172a;touch-action:none;overflow:hidden}#taraOv .tT canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}'
  +'#taraOv .tBy{position:absolute;right:10px;bottom:10px;z-index:3;width:46px;height:46px;padding:0;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.78);color:#fff;border-color:rgba(255,255,255,.35)}#taraOv .tC{position:absolute;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,#22d3ee,transparent);box-shadow:0 0 16px 4px rgba(34,211,238,.6);animation:tTara 1.8s ease-in-out infinite alternate;will-change:transform;top:0;display:none}@keyframes tTara{from{transform:translateY(0)}to{transform:translateY(var(--tY,300px))}}'
  +'#taraOv .tA{padding:8px 10px calc(8px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:7px;max-height:58%;overflow-y:auto;overflow-x:hidden}#taraOv .tD{font-size:13px;color:var(--soluk)}#taraOv .tR{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#taraOv .tR .btn{flex:1;min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 8px;min-width:0}'
  +'#taraOv .tF{flex:1 1 30%;min-width:92px;border:1px solid var(--cizgi);border-radius:10px;background:var(--kart);color:var(--yazi);padding:4px 9px;text-align:left;font:inherit}#taraOv .tF small{display:block;font-size:11px;color:var(--soluk)}#taraOv .tF b{font:600 17px var(--font-sayi,monospace)}#taraOv .tF.tOn{border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)}'
  +'#taraOv .tS{flex-wrap:nowrap}#taraOv .tSon{position:sticky;bottom:calc(-8px - env(safe-area-inset-bottom));background:var(--bg);padding:5px 0 calc(8px + env(safe-area-inset-bottom));margin-bottom:calc(-8px - env(safe-area-inset-bottom));z-index:2}#taraOv .tS>span{font-weight:600;font-size:14px;flex:none}#taraOv .tS .btn{min-height:40px;padding:4px}#taraOv .btn.tOn{border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)}#taraOv .tTv{min-height:42px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}#taraOv .tK{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}#taraOv .tK button{height:40px;border-radius:9px;border:1px solid var(--cizgi);background:var(--kart);color:var(--yazi);font:600 18px var(--font-sayi,monospace)}#taraOv .tK .ok{background:var(--grad,var(--lazer));color:#fff;border-color:transparent;grid-row:span 1}'
  +'#taraOv .tY{display:grid;grid-template-columns:1fr 1fr;gap:6px}#taraOv .tY .btn{min-height:50px;display:flex;align-items:center;gap:8px;text-align:left;line-height:1.2;font-size:14px}#taraOv .tY .btn.tOn{border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)}#taraOv .tP{height:128px;border:1px solid var(--cizgi);border-radius:12px;background:var(--kart)}#taraOv .tP svg{width:100%;height:100%}'
  +'#taraOv .tL{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px}#taraOv .tL h4{margin:14px 0 6px;font-size:15px}#taraOv .tL h4:first-child{margin-top:0}#taraOv .tL h5{margin:8px 0 6px;font-size:13px;color:var(--soluk);font-weight:600}#taraOv .tKy{border:1px solid var(--cizgi);border-radius:12px;padding:8px;margin-bottom:8px;background:var(--kart)}#taraOv .tKy .im{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}#taraOv .tKy img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;display:block}#taraOv .tKy figure{margin:0}#taraOv .tKy figcaption{font-size:11px;color:var(--soluk);text-align:center;margin-top:2px}'
  +'#taraOv .tBg{display:flex;flex-direction:column;gap:10px;justify-content:center;flex:1;padding:16px}#taraOv .tBg .btn{min-height:52px;display:flex;align-items:center;justify-content:center;gap:8px}#taraBuy{position:fixed;inset:0;z-index:8995;background:#0b0d12;display:flex;align-items:center;justify-content:center;touch-action:pinch-zoom}#taraBuy img{max-width:100%;max-height:100%}#taraBuy .btn{position:absolute;right:10px;top:calc(10px + env(safe-area-inset-top))}';
  document.head.appendChild(st);ov=document.createElement('div');ov.id='taraOv';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Duvar tarama');document.body.appendChild(ov);
  ov.addEventListener('click',tik);ov.addEventListener('change',function(e){if(e.target.type==='file'&&e.target.files[0]){var f=e.target.files[0];var tv=e.target.dataset.tv;e.target.value='';tv?tavFoto(f):foto(f)}});
  window.addEventListener('resize',function(){if(acik())boyut()})}
var CFG={},SAYFA='';
function ust(b,mik){return '<div class="tU"><b>'+b+'</b>'+(mik?'<button class="btn" data-t="mik" aria-label="Mikrofon">'+ik(IK.mik)+'</button>':'')+'<button class="btn" data-t="ars" aria-label="Arşiv">'+ik(IK.ars)+'</button><button class="btn" data-t="kapat">Kapat</button></div>'}
function sec_(ad,ana,kam){return '<label class="btn'+(ana?' ana':'')+'" style="cursor:pointer">'+ik(kam?IK.cek:IK.gal)+ad+'<input type="file" accept="image/*"'+(kam?' capture="environment"':'')+' style="display:none"></label>'}
/* cfg.yeni: yeni oda başlat · yoksa açık odaya bağlanır */
/* çizim ekranı açıkken önce çizim kaydedilir; kapanınca DON o ekrana geri döner */
var DON=null;
function ac(cfg){var ar=$('yuAr'),y=$('yz');if(!(cfg&&cfg.don)&&ar&&ar._ac&&y&&y.classList.contains('ac')){ar._ac(cfg);return}kur();CFG=cfg||{};DON=CFG.don||null;var o=S.odalar[S.ri];if(!CFG.yeni&&(!o||!o.dirs||o.serbest))CFG.yeni=1;try{$('perde').classList.remove('ac')}catch(x){}ov.classList.add('ac');bas()}
function bas(){SAYFA='bas';T=null;var o=CFG.yeni?null:S.odalar[S.ri];
  ov.innerHTML=ust('Duvar tara'+(o?' · '+kac(o.ad):''),1)+'<div class="tBg"><div class="tD" style="text-align:center">Duvarın karşısında durun; iki köşe, zemin ve tavan görünsün.</div>'+sec_('Duvarı çek',1,1)+sec_('Galeriden seç')+'<button class="btn" data-t="ars">'+ik(IK.ars)+'Tarama arşivi</button><div id="tTas"></div>'+(GEM.hazir()?'':'<div class="tD" style="text-align:center">Otomatik tarama için Ayarlar’dan Gemini’yi açın. Kapalıyken elemanları elle işaretlersiniz.</div>')+'</div>';
  ARS.hepsi().then(function(L){L=L.filter(function(k){return k.taslak&&k.mid===DB.a}).sort(function(a,b){return b.t-a.t});if(SAYFA==='bas'&&L[0]&&$('tTas'))$('tTas').innerHTML='<div class="tR"><button class="btn" data-t="devam" data-id="'+L[0].id+'" style="flex:3">'+ik(IK.tek)+'Yarım taramaya devam</button><button class="btn" data-t="tassil" data-id="'+L[0].id+'">'+ik(IK.sil)+'Sil</button></div>'}).catch(function(){})}
function acik(){return !!ov&&ov.classList.contains('ac')}
function kapa(){if(T&&T.dur)T.dur();taslak(true);T=null;if(cv){cv=null;cx=null}SAYFA='';ov.innerHTML='';ov.classList.remove('ac');var b=$('taraBuy');if(b)b.remove();var d=DON;DON=null;if(d)d()}
/* geri tuşu: bir adım geri */
function geri(){var b=$('taraBuy');if(b){b.remove();return}if(SAYFA==='ars'){T?tarSayfa():bas();return}if(SAYFA==='bag'){tarSayfa();return}if(T&&!T.f&&!T.sec&&!T.ekleAc&&T.olcAc){T.olcAc=0;alt();return}if(T&&(T.f||T.ekleAc)){T.f=null;T.ekleAc=0;alt();ist();return}if(T&&T.sec){T.sec=null;alt();ist();return}if(SAYFA==='tar'&&T&&!T.bitti){taslak(true);de('Tarama duruyor, sonra devam edebilirsiniz');bas();return}kapa()}
async function foto(f){var id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  T={id:id,t:Date.now(),mid:DB.a,ri:S.ri,o:CFG.yeni?null:S.odalar[S.ri],im:null,w:4,h:3,duv:[],ana:0,el:[],kose:[],olc:{},sec:null,tar:1,sil:[]};if(T.o&&T.o.h)T.olc.boy=T.o.h;var t=T;
  ARS.dosyaYaz(id+':ham',f).catch(function(){de('Fotoğraf arşive yazılamadı: yer dolu olabilir')}); /* orijinal, tam kalite */
  tarSayfa();durum('Fotoğraf hazırlanıyor…');
  try{var r=await hazirla(f);if(T!==t)return;T.im=r.im;T.w=r.w;T.h=r.h;T.api=r.api;T.apiB=r.boyut;try{T.f35=await ODATARA._.exif(f)}catch(x){}if(T!==t)return;ARS.dosyaYaz(id+':gor',r.gor).catch(function(){});varsay();boyut();tara()}
  catch(x){if(T===t){durum('Fotoğraf açılamadı');T.tar=0;alt()}}}
function varsay(){if(!T.duv.length){T.duv=[{P:[[120,180],[880,180],[880,820],[120,820]],donus:'flat',vars:1}];T.ana=0}}
async function devam(id){try{var k=await ARS.al(id),g=await ARS.dosya(id+':gor')||await ARS.dosya(id+':ham');if(!k||!g)throw 0;var r=await hazirla(g);T=Object.assign({id:id,t:k.t,mid:DB.a,ri:S.ri,o:CFG.yeni?null:S.odalar[S.ri],sec:null,tar:0,sil:[],im:r.im,w:r.w,h:r.h,api:r.api},k.is);varsay();tarSayfa();boyut()}catch(x){de('Yarım tarama açılamadı')}}
/* ================= CANLI TARAMA SAHNESİ =================
   Yalnız Gemini'nin GERÇEKTEN bulduğu parçaları gösterir: cevap akarken gelen her duvar, kapı, priz, kolon, kiriş
   sıraya girer, kamera ona yaklaşır, çizgisi çizilir ve altta fotoğraftan kesilmiş kartı açılır. Tarama bitince kendini durdurur. */
var FXAD={duvar:'Duvar',kapi:'Kapı',pencere:'Pencere',kolon:'Kolon',dis:'Kolon',kiris:'Kiriş',nis:'Niş',priz:'Priz',anahtar:'Anahtar',klima:'Klima',radyator:'Petek',pano:'Pano',kombi:'Kombi',evye:'Su ucu',gider:'Gider',boru:'Boru',led:'Kablo ucu',ahize:'Diyafon',bant:'Asma tavan',spot:'Spot',plafon:'Lamba',avize:'Avize',aplik:'Aplik',lineer:'Lineer LED'};
var FXR={duvar:'59,130,246',kapi:'244,63,94',pencere:'56,189,248',kolon:'250,204,21',dis:'250,204,21',kiris:'168,85,247',nis:'45,212,191',klima:'34,211,238',bant:'139,92,246',spot:'74,222,128',plafon:'74,222,128',avize:'74,222,128',aplik:'74,222,128',lineer:'74,222,128'},FXG=[['Duvar',/^duvar$/],['Kapı · pencere',/^(kapi|pencere)$/],['Kolon · kiriş',/^(kolon|dis|kiris|nis)$/],['Tesisat',/^(priz|anahtar|klima|radyator|pano|kombi|evye|gider|boru|led|ahize)$/],['Tavan · lamba',/^(bant|spot|plafon|avize|aplik|lineer)$/]];
function fxStil(){if($('fxStil'))return;var s=document.createElement('style');s.id='fxStil';s.textContent='.fxS{position:absolute!important;inset:0;width:100%!important;height:100%!important;z-index:5;display:block}.fxL{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1}.fxB{display:flex;align-items:baseline;gap:8px;font-size:15px;font-weight:700}.fxB small{font-size:13px;font-weight:500;color:var(--soluk);margin-left:auto;white-space:nowrap}'
  +'.fxG{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}.fxG span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;height:46px;border-radius:10px;border:1px solid var(--cizgi);background:var(--kart);color:var(--soluk);font-size:10.5px;line-height:1.1;text-align:center;transition:border-color .3s,color .3s}.fxG b{font:700 14px var(--font-sayi,monospace);color:inherit}.fxG span.on{border-color:var(--lazer);color:var(--yazi)}'
  +'.fxK *{box-sizing:border-box;min-width:0}.fxK{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;overflow-y:auto;overflow-x:hidden;min-height:0;align-content:start;scrollbar-width:none}.fxK::-webkit-scrollbar{display:none}.fxK figure{margin:0;border-radius:12px;overflow:hidden;border:1.5px solid rgb(var(--fr));background:var(--kart);animation:fxGel .45s cubic-bezier(.2,1.4,.4,1) both}.fxK canvas{display:block;width:100%;aspect-ratio:4/3;background:#0f172a}.fxK figcaption{font-size:11.5px;font-weight:600;padding:3px 4px 4px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  +'.fxK i{display:block;border-radius:12px;aspect-ratio:1/1;background:linear-gradient(100deg,transparent 30%,rgba(148,163,184,.22) 50%,transparent 70%) 0 0/220% 100%,var(--kart);border:1px solid var(--cizgi);animation:fxBek 1.5s linear infinite}@keyframes fxGel{from{opacity:0;transform:translateY(14px) scale(.7)}to{opacity:1;transform:none}}@keyframes fxBek{from{background-position:180% 0,0 0}to{background-position:-60% 0,0 0}}@media (prefers-reduced-motion:reduce){.fxK figure,.fxK i{animation:none}}';document.head.appendChild(s)}
function TaramaFX(){var im=null,FT=[],cur=0,E=[],Q=[],host=null,cv_=null,g=null,W=0,H=0,D=1,lst=null,raf=0,son=0,t0=performance.now(),sonP=0,kam=null,bit=0,kapali=0,bul=null,az=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,rk=['34,211,238','217,70,239'],fg=1;
  try{var cs=getComputedStyle(document.documentElement).getPropertyValue('--grad'),m=(cs.match(/#[0-9a-f]{6}/ig)||[]).slice(0,2);if(m.length===2)rk=m.map(function(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16)}).join(',')})}catch(x){}
  var yum=function(x){x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3)},zip=function(x){x=Math.max(0,Math.min(1,x));var c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},ren_=function(t){return FXR[t]||'226,232,240'},kt=function(P){return sinir(P)};
  function ort_(a,b){var A=kt(a),B=kt(b),w=Math.min(A.x1,B.x1)-Math.max(A.x0,B.x0),h=Math.min(A.y1,B.y1)-Math.max(A.y0,B.y0);return w>0&&h>0?w*h/Math.min((A.x1-A.x0)*(A.y1-A.y0)||1,(B.x1-B.x0)*(B.y1-B.y0)||1):0}
  function kes(e){var F=FT[e.f];if(!F)return null;var s=kt(e.P),c=document.createElement('canvas'),x=(s.x0+s.x1)/2000*F.w,y=(Math.max(0,s.y0)+Math.min(1000,s.y1))/2000*F.h,bw=Math.max((s.x1-s.x0)/1000*F.w*1.35,F.w*.07),bh=Math.max((Math.min(1000,s.y1)-Math.max(0,s.y0))/1000*F.h*1.25,F.h*.07);if(bw/bh>4/3)bh=bw*.75;else bw=bh*4/3;var o=Math.min(1,F.w/bw,F.h/bh);bw*=o;bh*=o;
    c.width=176;c.height=132;c.getContext('2d').drawImage(F.im,Math.max(0,Math.min(F.w-bw,x-bw/2)),Math.max(0,Math.min(F.h-bh,y-bh/2)),bw,bh,0,0,176,132);return c}
  function kart(e){if(!lst||e.tur==='duvar')return;var k=lst.querySelector('.fxK'),b=k.querySelector('i');var f=document.createElement('figure'),c=kes(e),y=document.createElement('figcaption');f.style.setProperty('--fr',e.tur in FXR?FXR[e.tur]:'148,163,184');if(c)f.appendChild(c);y.textContent=FXAD[e.tur]||'Parça';f.appendChild(y);if(b)k.replaceChild(f,b);else k.appendChild(f);if(k.scrollHeight>k.clientHeight)k.scrollTop=k.scrollHeight}
  function sayac(){if(!lst)return;var n=E.length;lst.querySelector('.fxB small').textContent=n?n+' parça bulundu':'';lst.querySelector('.fxB span').textContent=bit?'Tarama tamamlandı':n?FXAD[E[n-1].tur]+' bulundu':'Fotoğraf inceleniyor…';[].forEach.call(lst.querySelectorAll('.fxG span'),function(s,i){var k=E.filter(function(e){return FXG[i][1].test(e.tur)}).length;s.className=k?'on':'';s.firstChild.textContent=k||'–'})}
  function cikar(t){var e=Q.shift();if(e.f!==cur){cur=e.f;fg=0;kam=null;if(bul)bul(cur)}e.t=t;E.push(e);son=t;kart(e);sayac()}
  function kamera(F){var k0=Math.min(W/F.w,H/F.h),k1=Math.max(W/F.w,H/F.h),buy=Math.min(k1,k0*2),s=E.length&&performance.now()-son<1500?E[E.length-1]:null,h;
    if(bit||az)h={k:k0,x:F.w/2,y:F.h/2};else if(s&&s.f===cur){var b=kt(s.P),en=Math.max((b.x1-b.x0)/1000*F.w,60),bo=Math.max((b.y1-b.y0)/1000*F.h,60);h={k:s.tur==='duvar'||s.tur==='bant'?buy:Math.min(buy*1.55,W*.6/en,H*.75/bo),x:(b.x0+b.x1)/2000*F.w,y:(b.y0+b.y1)/2000*F.h};h.k=Math.max(buy,h.k)}
    else h={k:buy,x:F.w/2+Math.sin((performance.now()-t0)/2600)*F.w*.5,y:F.h/2};
    var ax=W/2/h.k,ay=H/2/h.k;h.x=F.w<=2*ax?F.w/2:Math.max(ax,Math.min(F.w-ax,h.x));h.y=F.h<=2*ay?F.h/2:Math.max(ay,Math.min(F.h-ay,h.y));
    if(!kam)kam=h;else{var a=bit?.16:.075;kam={k:kam.k+(h.k-kam.k)*a,x:kam.x+(h.x-kam.x)*a,y:kam.y+(h.y-kam.y)*a}}return kam}
  function boy_(){if(!host||!cv_)return;var r=host.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(r.width<20||r.height<20)return;if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>1||cv_.width!==Math.round(r.width*d)){W=r.width;H=r.height;D=d;cv_.width=Math.round(W*d);cv_.height=Math.round(H*d);kam=null}}
  function kare(){raf=0;if(kapali)return;if(!cv_||!cv_.isConnected)return;var t=performance.now();raf=requestAnimationFrame(kare);if(t-sonP<30)return;sonP=t;boy_();var F=FT[cur];if(!F||!W)return;if(Q.length&&t-son>(bit?90:Q.length>7?200:360))cikar(t);
    var K=kamera(F),X=function(p){return [W/2+(p[0]/1000*F.w-K.x)*K.k,H/2+(p[1]/1000*F.h-K.y)*K.k]},x0=W/2-K.x*K.k,y0=H/2-K.y*K.k,fw=F.w*K.k,fh=F.h*K.k;fg=Math.min(1,fg+.06);
    g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.fillStyle='#070d1a';g.fillRect(0,0,W,H);if(F.kucuk&&(fw<W-2||fh<H-2)){g.globalAlpha=.45;var kk=Math.max(W/F.w,H/F.h)*1.1;g.drawImage(F.kucuk,W/2-F.w*kk/2,H/2-F.h*kk/2,F.w*kk,F.h*kk)}
    g.globalAlpha=fg;g.drawImage(F.im,x0,y0,fw,fh);g.globalAlpha=1;g.fillStyle='rgba(5,10,24,'+(bit?.22:.46)+')';g.fillRect(x0,y0,fw,fh);
    var L=E.filter(function(e){return e.f===cur}),yol_=function(P){g.beginPath();P.forEach(function(p,i){p=X(p);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.closePath()};
    /* bulunan yer karanlıktan aydınlığa çıkar */
    L.forEach(function(e){if(e.tur==='duvar')return;g.save();yol_(e.P);g.clip();g.globalAlpha=yum((t-e.t)/500);g.drawImage(F.im,x0,y0,fw,fh);g.restore()});g.globalAlpha=1;
    /* ışık perdesi: yukarı aşağı gezen tarama çizgisi, geçtiği noktaları parlatır */
    if(!bit&&!az){var ph=(t-t0)/1700,yn=Math.sin(ph*Math.PI),by=y0+fh*(.5+yn*.5),asagi=Math.cos(ph*Math.PI)>0?-1:1,iz=H*.3,gr=g.createLinearGradient(0,by,0,by+asagi*iz);gr.addColorStop(0,'rgba('+rk[0]+',.30)');gr.addColorStop(1,'rgba('+rk[1]+',0)');g.fillStyle=gr;g.fillRect(0,Math.min(by,by+asagi*iz),W,iz);
      var ad=22,oy=((y0%ad)+ad)%ad,ox=((x0%ad)+ad)%ad;for(var yy=oy;yy<H;yy+=ad){var u=(yy-by)*asagi;if(u<0||u>iz)continue;g.fillStyle='rgba(255,255,255,'+(.75*(1-u/iz)).toFixed(2)+')';for(var xx=ox;xx<W;xx+=ad)g.fillRect(xx-.8,yy-.8,1.6,1.6)}
      var gx=g.createLinearGradient(0,0,W,0);gx.addColorStop(0,'rgba('+rk[0]+',0)');gx.addColorStop(.25,'rgb('+rk[0]+')');gx.addColorStop(.75,'rgb('+rk[1]+')');gx.addColorStop(1,'rgba('+rk[1]+',0)');g.fillStyle=gx;g.fillRect(0,by-1.2,W,2.4)}
    L.forEach(function(e){var r=ren_(e.tur),y=(t-e.t),p=yum(y/700),s=kt(e.P),a=X([s.x0,s.y0]),b=X([s.x1,s.y1]),cx_=(a[0]+b[0])/2,cy_=(a[1]+b[1])/2,duv=e.tur==='duvar',i;
      if(duv||e.tur==='kolon'||e.tur==='dis'||e.tur==='kiris'||e.tur==='bant'){try{var I=izd(e.P),nu=duv?8:e.tur==='kiris'||e.tur==='bant'?10:3,nv=duv?6:e.tur==='kiris'||e.tur==='bant'?2:9,dk=e.tur==='kolon'||e.tur==='dis',ust=dk?1-p:0,sg=dk?1:p,Pk=[I.ileri(0,ust),I.ileri(sg,ust),I.ileri(sg,1),I.ileri(0,1)];yol_(Pk);g.fillStyle='rgba('+r+','+(duv?.07:.26)+')';g.fill();g.beginPath();
          for(i=1;i<nu;i++){if(i/nu>sg)continue;var q=X(I.ileri(i/nu,ust)),z=X(I.ileri(i/nu,1));g.moveTo(q[0],q[1]);g.lineTo(z[0],z[1])}for(i=1;i<nv;i++){if(i/nv<ust)continue;q=X(I.ileri(0,i/nv));z=X(I.ileri(sg,i/nv));g.moveTo(q[0],q[1]);g.lineTo(z[0],z[1])}g.strokeStyle='rgba('+r+','+(duv?.35:.6)+')';g.lineWidth=.8;g.stroke();
          /* kolonda ışık yukarı, kirişte sağa akar */
          if(!duv&&y<1300&&!az){q=dk?X(I.ileri(0,ust)):X(I.ileri(sg,0));z=dk?X(I.ileri(1,ust)):X(I.ileri(sg,1));g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(z[0],z[1]);g.strokeStyle='#fff';g.lineWidth=2.4;g.stroke()}}catch(x){}}
      /* dış çizgi kendini çizer */
      var U=0,Pp=e.P.map(X);Pp.forEach(function(q_,k){var n=Pp[(k+1)%Pp.length];U+=Math.hypot(n[0]-q_[0],n[1]-q_[1])});yol_(e.P);g.setLineDash([U*p,U]);g.lineJoin='round';g.strokeStyle='rgba('+r+',.28)';g.lineWidth=duv?4:7;g.stroke();g.strokeStyle='rgb('+r+')';g.lineWidth=duv?1.4:2.2;g.stroke();g.setLineDash([]);if(duv)return;
      if(y<1500&&!az){
        /* odak köşebentleri dışarıdan içeri oturur */
        var o=zip(y/520),pay=6+(1-o)*46,L_=Math.max(9,Math.min(22,(b[0]-a[0])*.3)),sn=Math.max(0,1-Math.max(0,y-900)/600);g.strokeStyle='rgba(255,255,255,'+sn+')';g.lineWidth=2.2;g.lineCap='round';g.beginPath();[[a[0]-pay,a[1]-pay,1,1],[b[0]+pay,a[1]-pay,-1,1],[b[0]+pay,b[1]+pay,-1,-1],[a[0]-pay,b[1]+pay,1,-1]].forEach(function(k){g.moveTo(k[0]+k[2]*L_,k[1]);g.lineTo(k[0],k[1]);g.lineTo(k[0],k[1]+k[3]*L_)});g.stroke();
        /* halka ve kıvılcımlar */
        for(i=0;i<2;i++){var h=(y-i*220)/900;if(h>0&&h<1){g.beginPath();g.arc(cx_,cy_,8+yum(h)*70,0,7);g.strokeStyle='rgba('+r+','+(.8*(1-h))+')';g.lineWidth=2;g.stroke()}}
        var v=y/800;if(v<1){g.fillStyle='rgba(255,255,255,'+(1-v)+')';for(i=0;i<12;i++){var ac=i*.5236+e.P[0][0],uz=yum(v)*(38+(i%3)*18);g.beginPath();g.arc(cx_+Math.cos(ac)*uz,cy_+Math.sin(ac)*uz,1.8*(1-v)+.5,0,7);g.fill()}}}
      /* ad etiketi */
      var ya=bit?0:Math.min(1,y/200)*Math.max(0,1-Math.max(0,y-1700)/400);if(ya>0&&cx_>0&&cx_<W&&b[1]>0&&a[1]<H){var ad_=FXAD[e.tur]||'Parça',yb=zip(y/420),fs=14;g.font='700 '+fs+'px "Barlow Semi Condensed",sans-serif';var tw=g.measureText(ad_).width+18,lx=Math.max(4,Math.min(W-tw-4,cx_-tw/2)),ly=a[1]-34<4?Math.min(H-28,b[1]+10):a[1]-34;g.globalAlpha=ya;g.save();g.translate(lx+tw/2,ly+12);g.scale(yb,yb);g.beginPath();if(g.roundRect)g.roundRect(-tw/2,-12,tw,24,12);else g.rect(-tw/2,-12,tw,24);g.fillStyle='rgb('+r+')';g.fill();g.fillStyle='#0b1220';g.textBaseline='middle';g.textAlign='center';g.fillText(ad_,0,1);g.restore();g.globalAlpha=1;g.textAlign='left'}})}
  return {
    foto:function(F){var k=document.createElement('canvas');k.width=20;k.height=Math.max(4,Math.round(20*F.h/F.w));try{k.getContext('2d').drawImage(F.im,0,0,k.width,k.height)}catch(x){}FT.push({im:F.im,w:F.w,h:F.h,kucuk:k})},
    tak:function(h,l,degis){fxStil();host=h;lst=l;bul=degis||null;W=0;cv_=document.createElement('canvas');cv_.className='fxS';g=cv_.getContext('2d');h.appendChild(cv_);
      if(l){l.className='fxL';l.innerHTML='<div class="fxB" aria-live="polite"><span></span><small></small></div><div class="fxG">'+FXG.map(function(q){return '<span><b>–</b>'+q[0]+'</span>'}).join('')+'</div><div class="fxK">'+new Array(9).join('<i></i>')+'</div>';E.forEach(kart);sayac()}
      if(!raf)raf=requestAnimationFrame(kare)},
    /* L: [{tur,P}] · f: fotoğraf sırası; aynı parça ikinci kez girmez */
    ekle:function(L,f){f=f||0;L.forEach(function(e){if(!e||!e.P||e.P.length<3||!e.P.every(function(p){return isFinite(p[0])&&isFinite(p[1])}))return;if(E.concat(Q).some(function(q){return q.f===f&&q.tur===e.tur&&ort_(q.P,e.P)>.45}))return;Q.push({tur:e.tur,P:e.P,f:f,t:0})})},
    /* kalan parçaları hızla gösterir, bütün kareye açılır; en çok 1,6 sn */
    bitir:function(){return new Promise(function(ok){var n=Q.length;bit=1;sayac();setTimeout(function(){while(Q.length)E.push(Object.assign(Q.shift(),{t:performance.now()}));ok()},!cv_||!cv_.isConnected||az?0:Math.min(1600,700+n*90))})},
    /* yeni okuma başlarken eski duvar çizgileri kalkar */
    yeniden:function(m){E=E.filter(function(e){return e.tur!=='duvar'});Q=Q.filter(function(e){return e.tur!=='duvar'});sayac();if(m&&lst)lst.querySelector('.fxB span').textContent=m},
    kapat:function(){kapali=1;if(raf)cancelAnimationFrame(raf);raf=0;if(cv_&&cv_.parentNode)cv_.parentNode.removeChild(cv_);cv_=null;FT=[]}}}

async function tara(){var t=T;if(!t||!t.api)return;if(!GEM.hazir()){t.tar=0;durum('Gemini kapalı: duvarın köşelerini sürükleyin, elemanları “Ekle” ile koyun.');t.sec={d:t.ana};alt();ist();return}
  t.tar=1;t.sec=null;t.dur=null;var iptal=false;var fx=t.fx=new TaramaFX();fx.foto(t);alt();durum('');
  var fxE=function(){fx.ekle(t.duv.filter(function(d){return !d.vars}).map(function(d){return {tur:'duvar',P:d.P}}).concat(t.el.map(function(e){return {tur:e.tur,P:e.yuz[0]}})))};
  var ek2=null,isle=function(j){var c=cevir(j);if(!c)return;tamamlaEl(c,ek2);ayikla(c);if(t.tavTam)delete c.tf;var esk=t.olc;Object.assign(t,c);t.olc=esk;ist()};
  var ikinci=sor(t.api,{ogren:1,sis:SISTEM2,sema:SEMA2,durdu:function(){return iptal}}).then(function(q){ek2=q.j},function(){});
  try{var r=await sor(t.api,{ogren:1,model:MODELD,dusun:'low',tok:12000,ilk:15000,ms:35000,ara:function(j){if(T===t){isle(j);fxE()}},iptal:function(f){t.dur=function(){iptal=true;f()}},durdu:function(){return iptal}});if(T!==t)return;await Promise.race([ikinci,new Promise(function(o){setTimeout(o,8000)})]);if(T!==t)return;isle(r.j);t.model=r.model;fxE();await fx.bitir();if(T!==t){fx.kapat();return}t.tar=0;
    var ly=lambaYaz();durum('<b>'+t.el.length+' eleman</b> · '+(ly?ly+' · ':'')+(t.tf&&t.tf.isik?'gizli ışık · ':'')+(r.ms/1000).toFixed(1).replace('.',',')+' sn. <b>~ olanlar tahmin:</b> dokunup yazın ya da lazerle gönderin.');t.sec=null;t.f=null;t.sayi=''}
  catch(x){if(T!==t)return;t.tar=0;durum('<b>Taranamadı:</b> '+kac(x.message||x)+'. Fotoğraf duruyor; tekrar deneyin ya da elle işaretleyin.');t.sec={d:t.ana}}
  fx.kapat();t.fx=null;t.dur=null;cizgi(false);alt();ist();taslak()}
function cizgi(a){var e=$('tCz');if(!e)return;e.style.setProperty('--tY',(CH||300)+'px');e.style.display=a?'block':'none'}
function durum(h){if(T)T.dm=h;var e=$('tDur');if(e)e.innerHTML=h}
function tarSayfa(){SAYFA='tar';ov.innerHTML=ust('Duvar tara'+(T.o?' · '+kac(T.o.ad):' · yeni oda'),1)+'<div class="tT"><canvas id="tCv"></canvas><div class="tC" id="tCz"></div><button class="btn tBy" data-t="dolu" id="tBy"></button></div><div class="tA" id="tAlt"></div>';cv=$('tCv');cx=cv.getContext('2d');G={k:1,x:0,y:0,oto:1};DOLU=GEM.al('armode_tara_dolu')!=='0';dokun();buyIk();alt();boyut();cizgi(!!T.tar&&!!T.im)}
function buyIk(){var b=$('tBy');if(!b)return;b.innerHTML=ik(DOLU?'<path d="M3 7h18v10H3zM7 12h10M9 10l-2 2 2 2M15 10l2 2-2 2"/>':'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',22);b.setAttribute('aria-label',DOLU?'Fotoğrafın tamamını göster':'Fotoğrafı büyüt')}
function doluYap(v){DOLU=v;GEM.yaz('armode_tara_dolu',v?'1':'0');buyIk();sigdir();ist()}
/* seçili hedefin değeri */
function deg(f){return T.sec&&T.sec.as?asGir(f):T.sec&&T.sec.e?T.sec.e.olc[f]:T.olc[f]}
function degYaz(f,v){if((T.sec&&T.sec.as)||f==='boy'){asYaz(f,v);return}var o=T.sec&&T.sec.e?T.sec.e.olc:T.olc;if(v==null)delete o[f];else o[f]=v;hesapla();taslak()}
function tahmini(f){if(T.sec&&T.sec.as)return asDeg(f);if(T.sec&&T.sec.e){if(/^d\d/.test(f))return 100;var z=tah(T.sec.e);return z?z[f]:null}return YT?(f==='en'?YT.L:YT.boy):null}
function kutuY(f,on,yz){var v=on&&T.sayi?T.sayi:yz.g!=null?yaz(yz.g):yz.t!=null?'~ '+yaz(yz.t):'?';return '<b>'+v+'</b> cm'}
function secAlan(){return T.sec?T.sec.as?['ham','dus','boy'].concat(asTip()==='havuz'?['g'].concat([].concat.apply([],asBas().map(function(b,i){return ['g'+(i+1),'s'+(i+1)]}))):[]):T.sec.e?alanlar(T.sec.e):T.sec.d===T.ana?['en','boy']:[]:[]}
function alt(){var a=$('tAlt');if(!a||!T)return;hesapla();var h='<div class="tD" id="tDur">'+(T.dm||'')+'</div>',s=T.sec,A=secAlan();
  if(T.tar&&T.fx){a.style.maxHeight='none';a.style.height='42%';a.innerHTML='<div></div><div class="tR" style="flex:none"><button class="btn" data-t="dur">Taramayı durdur</button></div>';var tt_=cv.parentNode,es_=tt_.querySelector('.fxS');if(es_)es_.remove();T.fx.tak(tt_,a.firstChild);boyutla();return}a.style.height=a.style.maxHeight='';
  if(T.tar){a.innerHTML=h+'<div class="tR">'+(T.im&&T.dur?'<button class="btn" data-t="dur">Taramayı durdur</button>':'')+'</div>';boyutla();return}
  if(T.ekleAc){a.innerHTML='<div class="tD">Eklenecek eleman</div><div class="tR">'+['kiris','kolon','nis','pencere','kapi','priz','anahtar','radyator','klima','kombi','evye','gider','boru','pano','spot','plafon','avize','aplik','lineer'].map(function(k){return '<button class="btn" data-t="ekt" data-k="'+k+'" style="flex:1 1 30%">'+(LAMBA[k]||TIPLER[k].ad).replace(/ \+.*| tesisatı| \/ .*/,'')+'</button>'}).join('')+'</div><button class="btn" data-t="ekk">Vazgeç</button>';boyutla();return}
  if(s){var lmb=!!(s.e&&LAMBA[s.e.tur]),yan=s.as?false:s.e?s.e.duv!==T.ana:s.d!==T.ana;h=(T.f?'':h)+'<div class="tR" style="flex-wrap:nowrap"><b style="flex:1;min-width:0">'+(s.as?'ASMA TAVAN':s.e?elAd(s.e):s.d===T.ana?'ANA DUVAR':duvAd(s.d))+'</b>'+(s.e?'<button class="btn" data-t="sil" style="flex:none">'+ik(IK.sil)+'Sil</button>':'')+(yan&&!lmb?'<button class="btn" data-t="ana" style="flex:none">'+(s.e?'Ana duvara al':'Bu duvarı seç')+'</button>':'')+'<button class="btn" data-t="sb" style="flex:none">Tamam</button></div>'
      +(lmb?'<div class="tD">Lambalar fotoğrafta işaretlenir, sayıları oda notuna yazılır.</div>':yan?'<div class="tD">Bu parça yan duvarda; ölçüsü “duvarı 3B oluştur”dan sonra yazılır.</div>':'<div class="tR">'+(disSira()>=0&&s.e?A.filter(function(f){return /^d\d/.test(f)}):A).map(function(f){return '<button class="tF'+(T.f===f?' tOn':'')+'" data-t="alan" data-f="'+f+'"><small>'+(s.e&&s.e.tur==='kiris'&&f==='yuk'?'Sarkma':s.as?basAd(f):disAd(f)||KIS[f])+'</small>'+kutuY(f,T.f===f,{g:deg(f),t:tahmini(f)})+'</button>'}).join('')+'</div>');
    if(s.e)h+=disHtml(s.e);
    if(s.e&&s.e.tur==='kapi')h+=kapiDugme(s.e.mnt||'sol',!!s.e.dsr,s.e.mnt==null||s.e.dsr==null,'t');
    if(s.e&&s.e.tur==='pencere')h+=penDugme(!!s.e.srg,'t');
    if(T.f)h+='<div class="tK">'+['1','2','3','4','5','6','7','8','9','0',',','⌫','‹','›'].map(function(k){return '<button data-t="tus" data-k="'+k+'" aria-label="'+({'⌫':'Sil','‹':'Önceki','›':'Sonraki'}[k]||k)+'">'+k+'</button>'}).join('')+'<button class="ok" data-t="tus" data-k="ok" aria-label="Onayla">✓</button></div>'}
  if(!T.f&&!s&&T.olcAc)h+=tavKart();
  if(!T.f)h+='<div class="tR">'+(!s&&!T.duv[T.ana].vars?'<button class="btn'+(T.olcAc?' tOn':'')+'" data-t="olac" aria-expanded="'+!!T.olcAc+'">'+ik('<path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4"/>')+'Ölçüler</button>':'')+'<button class="btn" data-t="ek">'+ik(IK.ekle)+'Ekle</button>'+(T.sil.length?'<button class="btn" data-t="gal">'+ik(IK.geri)+'Geri al</button>':'')+(T.api&&GEM.hazir()?'<button class="btn" data-t="tek">'+ik(IK.tek)+'Tekrar tara</button>':'')+'</div>'+sonDugme();
  a.style.maxHeight=disSira()>=0&&s&&s.e?'82%':'';a.innerHTML=h;boyutla()}
function kapiDugme(m,d,t,a){return '<div class="'+(a==='t'?'tR tS':'oR')+'" style="flex-wrap:nowrap">'+[['sol','Sol menteşe',m==='sol'],['sag','Sağ menteşe',m==='sag'],['ic','İçeri açılır',!d],['dis','Dışarı açılır',d]].map(function(q){return '<button class="btn'+(q[2]?' tOn':'')+'" data-'+a+'="kyon" data-v="'+q[0]+'" aria-pressed="'+q[2]+'" style="font-size:13px;line-height:1.15;padding:4px;min-width:0'+(q[2]?';border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)':'')+'">'+q[1]+'</button>'}).join('')+'</div>'+(t?'<div class="'+a+'D">Yön fotoğraftan tam okunamadı; odanın içinden bakışa göre seçin.</div>':'')}
function penDugme(g,a){return '<div class="'+(a==='t'?'tR':'oR')+'">'+[['kan','Kanatlı pencere',!g],['sur','Sürgülü pencere',g]].map(function(q){return '<button class="btn" data-'+a+'="kyon" data-v="'+q[0]+'" aria-pressed="'+q[2]+'" style="'+(q[2]?'border-color:var(--lazer);box-shadow:0 0 0 1px var(--lazer)':'')+'">'+q[1]+'</button>'}).join('')+'</div>'}
function kapiSec(v){if(v==='kan'||v==='sur'){var p=T.sec&&T.sec.e&&T.sec.e.tur==='pencere'?T.sec.e:T.el.filter(function(q){return q.tur==='pencere'})[0];if(!p)return false;p.srg=v==='sur'?1:0;alt();ist();taslak();return true}var e=T.sec&&T.sec.e&&T.sec.e.tur==='kapi'?T.sec.e:T.el.filter(function(q){return q.tur==='kapi'})[0];if(!e)return false;if(v==='ic'||v==='dis')e.dsr=v==='dis'?1:0;else e.mnt=v;alt();ist();taslak();return true}
/* ---- asma tavan kartı: seçim, düşüş, canlı net tavan ---- */
function tavKart(){if(T.duv[T.ana].vars)return '';var tip=asTip(),B=function(f,g,t,tt){return '<button class="tF" data-t="kut" data-f="'+f+'"><small>'+KIS[f]+'</small>'+kutuY(f,false,{g:g,t:t})+'</button>'},d=asDeg('dus');
  var h='<div class="tR tS"><span>Asma tavan</span>'+[['yok','Yok'],['duz','Düz'],['havuz','Havuzlu']].map(function(q){return '<button class="btn'+(tip===q[0]?' ana':'')+'" data-t="atip" data-v="'+q[0]+'" aria-pressed="'+(tip===q[0])+'">'+q[1]+'</button>'}).join('')+'</div>';
  if(tip!=='yok')h+='<div class="tR tS"><button class="btn" data-t="adus" data-v="'+(d-1)+'" aria-label="1 milimetre azalt">−</button>'+[100,120,150,200].map(function(v){return '<button class="btn'+(d===v?' tOn':'')+'" data-t="adus" data-v="'+v+'">'+v/10+'</button>'}).join('')+'<button class="btn" data-t="adus" data-v="'+(d+1)+'" aria-label="1 milimetre artır">+</button></div>';
  h+='<div class="tR">'+B('en',T.olc.en,YT&&YT.L)+(tip==='yok'?'':B('ham',asGir('ham'),asDeg('ham'))+B('dus',asGir('dus'),d))+B('boy',T.olc.boy,asDeg('boy'))+(tip==='havuz'?B('g',asGir('g'),asDeg('g')):'')+'</div>';
  if(tip!=='yok')h+='<div class="tD">Net tavan <b>'+yaz(asDeg('boy'))+' cm</b> = ham '+yaz(asDeg('ham'))+' − düşüş '+yaz(asTop())+(asBas().length?' (toplam)':'')+'</div>';
  if(tip==='havuz'){var bs=asBas();h+='<div class="tR tS">'+bs.map(function(b,i){return '<button class="tF" style="flex:1 1 0;min-width:0" data-t="kut" data-f="g'+(i+1)+'"><small>'+(i+1)+'. diş en×derinlik</small><b style="font-size:14px">'+(b.xg&&b.xs?'':'~ ')+yaz(b.g)+'×'+yaz(b.s)+'</b></button>'}).join('')+(bs.length<3?'<button class="btn" data-t="dis1">+ Diş</button>':'')+(bs.length?'<button class="btn" data-t="dis0" aria-label="Son dişi sil" style="flex:0 0 44px">'+ik(IK.sil,18)+'</button>':'')+'</div>'}
  if(GEM.hazir()&&T.api&&T.im)h+='<label class="btn tTv">'+ik('<path d="M5 20l5-9M10 11l4 2-5 9-4-2zM13 7a7 7 0 0 1 6 6M19 3v5h-5"/>')+(T.tavTam?'Tavan fotoğrafı eklendi · yenile':'Yukarı 45° bak, tavan fotoğrafı ekle')+'<input type="file" accept="image/*" capture="environment" data-tv="1" style="display:none"></label>';return h}
function yanlar(){var M=orta(T.duv[T.ana].P)[0],r={};T.duv.forEach(function(d,i){if(i===T.ana||!/^inner_/.test(d.donus)||d.P.length!==4)return;var y=orta(d.P)[0]<M?'sol':'sag',a=Math.abs(orta(d.P)[0]-M);if(!r[y]||a<r[y].a)r[y]={i:i,a:a}});return r}
function sonDugme(){var y=yanlar(),n=1+!!y.sol+!!y.sag,cok_=n>1&&!T.duv[T.ana].vars,o=T.o;
  return '<div class="tR tSon">'+(cok_?'<button class="btn'+(o?'':' ana')+'" data-t="tumu" style="min-height:46px">'+(o?'Yeni oda: ':'')+n+' duvarı 3B oluştur</button>':'')+'<button class="btn'+(cok_&&!o?'':' ana')+'" data-t="bag" style="min-height:46px">'+(o?'Bu duvarı bağla':cok_?'Yalnız bu duvar':'Duvarı 3B oluştur')+'</button></div>'}
/* bu taramada girilen gerçek ölçüler bir kez öğrenilir */
function ogrenOlc(){if(!T||T.ogr)return;T.ogr=1;if(T.olc.boy)OGR.olcu('tavan',T.olc.boy);T.el.forEach(function(e){Object.keys(e.olc).forEach(function(f){var a={gen:'en',yuk:'boy',kot:'alt',alt:'alt',der:'der'}[f];if(a&&e.olc[f]!=null)OGR.olcu(e.tur+'.'+a,e.olc[f])})})}
/* görünen bütün duvarlar tek fotoğraftan: ölçü listesi ve 3B, "Odayı tara" ekranında açılır */
function tumu(){ogrenOlc();var y=yanlar(),L=[y.sol&&y.sol.i,T.ana,y.sag&&y.sag.i].filter(function(v){return v!=null&&v!==undefined}),t=T,Y=hesapla(),JO=[],MP=t.duv[t.ana].P,AP=null,no={},TERS={klima:'ac',priz:'socket',anahtar:'switch',pano:'panel',kombi:'boiler',radyator:'radiator',evye:'water',gider:'drain',boru:'pipe',led:'cable',ahize:'intercom'};
  /* iki yüzü görünen, ana duvarın dışında kalan kolon = öne gelen duvar bloğu */
  t.el.forEach(function(e){if(e.tur!=='kolon'||e.duv!==t.ana||e.yuz.length<2)return;var a=sinir(e.yuz[0]),b=sinir(e.yuz[1]),sl=(a.x0+a.x1)/2<(b.x0+b.x1)/2,x=sl?MP[0][0]:MP[1][0];if(sl?a.x1>x+15||b.x1<x-60:a.x0<x-15||b.x0>x+60)return;var yn=sl?'left':'right';if(JO.some(function(q){return q.side===yn}))return;JO.push({side:yn,inner_x:x,outer_x:sl?Math.min(a.x1,x-5):Math.max(a.x0,x+5),far_x:sl?a.x0:a.x1,depth_cm:(e.olc.der||e.dt||0)/10,e:e})});
  AP=JO.length?MP:tamYuz();
  var j={no:1,turn:'first',hidden:t.giz||[],jogs:JO.map(function(q){return {side:q.side,inner_x:q.inner_x,outer_x:q.outer_x,far_x:q.far_x,depth_cm:q.depth_cm}}),walls:L.map(function(i,k){no[i]=k;var a=i===t.ana,P=a?AP:t.duv[i].P;if(!a){var sl=y.sol&&i===y.sol.i,c=sl?AP[0][0]:AP[1][0];if(sl?P[1][0]>c&&c-P[0][0]>20:P[0][0]<c&&P[1][0]-c>20){var ey=function(p,q){return p[1]+(q[1]-p[1])*(c-p[0])/((q[0]-p[0])||1)};P=sl?[P[0],[c,ey(P[0],P[1])],[c,ey(P[3],P[2])],P[3]]:[[c,ey(P[0],P[1])],P[1],P[2],[c,ey(P[3],P[2])]]}}return {left_x:P[0][0],right_x:P[1][0],left_corner:a?!!y.sol||P[0][0]>8:i===(y.sag&&y.sag.i),right_corner:a?!!y.sag||P[1][0]<992:i===(y.sol&&y.sol.i),main:a,top:[P[0][1],P[0][0],P[1][1],P[1][0]],bottom:[P[3][1],P[3][0],P[2][1],P[2][0]],id:k+1}}),openings:[],columns:[],beams:[],niches:[],fixtures:[],ignored:[]};
  t.el.forEach(function(e){if(no[e.duv]==null||JO.some(function(q){return q.e===e}))return;var s=sinir(e.yuz[0]),z=tah(e),q={wall:no[e.duv],box:[s.y0,s.x0,s.y1,s.x1]};
    if(e.tur==='kapi'||e.tur==='pencere')j.openings.push(Object.assign(q,{kind:e.tur==='kapi'?'door':'window',handle:{sag:'left',sol:'right'}[e.mnt]||'unknown',sliding:!!e.srg,swing:e.dsr==null?'unknown':e.dsr?'away':'toward_camera'}));else if(e.tur==='kolon'||e.tur==='dis')j.columns.push(Object.assign(q,{depth_cm:e.olc.der!=null?e.olc.der/10:z&&z.der?z.der/10:0}));else if(e.tur==='kiris')j.beams.push(Object.assign(q,{depth_cm:e.olc.der!=null?e.olc.der/10:e.dt?e.dt/10:0}));else if(e.tur==='nis')j.niches.push(q);else if(TERS[e.tur])j.fixtures.push(Object.assign(q,{kind:TERS[e.tur]}))});
  var g=t.el.filter(function(e){return e.duv===t.ana&&(Object.keys(e.olc).length||(e.dy||[]).length)}).map(function(e){var z=tah(e);return {tur:e.tur==='dis'?'kolon':e.tur,x:z?(z.off||0)/Y.L:0,olc:e.olc,dis:(e.dy||[]).length?disLst(e):null}}),tip=asTip();
  var veri={j:j,im:t.im,w:t.w,h:t.h,api:t.api,f35:t.f35,ana:no[t.ana],boy:t.olc.boy||(t.o&&t.o.h)||null,boyT:Y.boy,en:t.olc.en,enT:Y.L,el:g,as:tip==='havuz'?{g:asDeg('g'),s:asDeg('dus'),tah:asGir('dus')==null||asGir('g')==null,bas:asBas()}:null,not:asNot()};
  try{if(!ODATARA.tekten(veri,function(){DON=null;kapa()}))de('Bu fotoğraftan yan duvarlar çıkarılamadı; “Yalnız bu duvar” ile kaydedin')}catch(x){if(window.console)console.error(x);de('Oluşturulamadı: '+(x.message||x))}}
function asNot(){var l=lambaYaz(),a=asNot_();return a+(l?(a?' · ':'')+'Aydınlatma: '+l:'')}
function asNot_(){var tip=asTip();return tip==='yok'?(T.tf&&T.tf.isik?'Gizli ışık kanalı var':''):'Asma tavan ('+(tip==='duz'?'düz':'havuzlu')+'): ham '+yaz(asDeg('ham'))+' − düşüş '+yaz(asTop())+' = net '+yaz(asDeg('boy'))+' cm'+(asGir('dus')==null||T.olc.boy==null?' (tahmini)':'')+asBas().map(function(b,i){return ' · '+(i+1)+'. diş '+yaz(b.g)+'×'+yaz(b.s)}).join('')+(T.tf&&T.tf.isik?' · gizli ışık kanalı var':'')+(T.tf&&T.tf.bos?' · dolap üstü boşluk ~'+yaz(T.tf.bos)+' cm':'')}
/* ikinci kare: aynı köşeden yukarı */
async function tavFoto(f){var t=T;if(!t||t.tar)return;t.tar=1;t.sec=null;t.f=null;t.dur=null;var ip=false;cizgi(true);durum('Tavan fotoğrafı okunuyor…');alt();
  try{var r=await hazirla(f);if(T!==t)return;var Y=hesapla(),q=await sor(r.api,{sis:SISTEM3,sema:SEMA3,model:MODELD,dusun:'low',ilk:22000,ms:50000,ek:[{text:'FOTOĞRAF 1 (karşıdan):'},{inlineData:{mimeType:'image/jpeg',data:t.api}},{text:'FOTOĞRAF 2 (45° yukarı):'}],son:'Ana duvar eni '+Math.round(Y.L/10)+' cm, duvar dibinde tavan '+Math.round(Y.boy/10)+' cm. Tavanı çöz.',gecerli:function(j){return !!j.type},iptal:function(fn){t.dur=function(){ip=true;fn()};alt()},durdu:function(){return ip}});if(T!==t)return;var j=q.j;
    if(j.ok===false)throw new Error('bu odanın tavanı tanınmadı, köşe görünecek şekilde yeniden çekin');
    t.tf=Object.assign(tavOku(j),{isik:!!j.light,bos:+j.cabinet_gap_cm>0&&+j.cabinet_gap_cm<200?Math.round(j.cabinet_gap_cm)*10:null});if(t.as)t.as.tip=null;t.tavTam=1;
    durum('<b>Tavan okundu:</b> '+{havuz:'ortası havuzlu',duz:'düz asma tavan',yok:'asma tavan yok'}[t.tf.tip]+(t.tf.bas.length?' · '+t.tf.bas.length+' diş':'')+(t.tf.isik?' · gizli ışık kanalı':'')+(t.tf.bos?' · dolap üstü ~ '+yaz(t.tf.bos)+' cm':'')+'. Tahminleri aşağıdan düzeltin.')}
  catch(x){if(T!==t)return;durum('<b>Tavan okunamadı:</b> '+kac(x.message||x)+'. Düşüşü elle girebilirsiniz.')}
  t.tar=0;t.dur=null;cizgi(false);alt();ist();taslak()}
var BZ=0;function boyutla(){cancelAnimationFrame(BZ);BZ=requestAnimationFrame(boyut)}
function siraki(y){var A=secAlan(),i=A.indexOf(T.f);if(i<0)return;var n=i+y;if(T.sec.as&&(n<0||n>=A.length)){T.sayi='';T.sec=null;T.f=null;return}if(n>=0&&n<A.length){T.f=A[n];T.sayi='';if(T.sec.d!=null)T.sec.f=T.f;return}
  /* bu parça bitti: sıradaki ölçüsüz parçaya geçer */
  var L=[{d:T.ana}].concat(T.el.filter(function(e){return e.duv===T.ana}).map(function(e){return {e:e}})),k=-1;L.forEach(function(q,j){if((T.sec.e&&q.e===T.sec.e)||(T.sec.d!=null&&q.d===T.sec.d))k=j});var q=L[k+y];T.sayi='';if(!q){T.f=null;T.sec=null;if(y>0)de('Bütün ölçü kutuları gezildi');return}T.sec=q.e?{e:q.e}:{d:q.d};var B=secAlan();T.f=y>0?B[0]:B[B.length-1];if(T.sec.d!=null)T.sec.f=T.f}
function onayla(){if(T.sayi){var v=parseFloat(T.sayi.replace(',','.'));if(v>0||v===0)degYaz(T.f,Math.round(v*10))}siraki(1)}
function tus(k){if(!T.f)return;if(k==='ok')onayla();else if(k==='‹'||k==='›'){if(T.sayi)degYaz(T.f,Math.round(parseFloat(T.sayi.replace(',','.'))*10)||0);siraki(k==='›'?1:-1)}else if(k==='⌫'){if(T.sayi)T.sayi=T.sayi.slice(0,-1);else degYaz(T.f,null)}else if(k===','){if(T.sayi.indexOf(',')<0)T.sayi=(T.sayi||'0')+','}else if(T.sayi.length<6)T.sayi+=k;alt();ist()}
/* lazer metreden gelen ölçü açık kutuya yazılır */
function lazer(mm){if(!acik())return false;if(SAYFA!=='tar'||!T||T.tar){de('Önce ölçü kutusuna dokunun');return true}if(!T.f){T.sec=T.sec||{d:T.ana};var A=secAlan();if(!A.length){de('Önce ölçü kutusuna dokunun');return true}T.f=A.filter(function(f){return deg(f)==null})[0]||A[0]}T.sayi='';degYaz(T.f,Math.round(mm));de((KIS[T.f]||'')+' '+cm(mm)+' cm');siraki(1);alt();ist();return true}
function sil(){var e=T.sec&&T.sec.e;if(!e)return;if(e.elle)OGR.geri('e',e.tur);else if(T.model)OGR.olay('s',e.tur);T.sil.push([T.el.indexOf(e),e]);T.el.splice(T.el.indexOf(e),1);T.sec=null;T.f=null;alt();ist();taslak()}
function ekle(tur){var P=T.duv[T.ana].P,H=izd(P),K={kiris:[0,-.12,1,.02],kolon:[.42,0,.56,1],pencere:[.3,.25,.7,.6],kapi:[.35,.2,.6,1],nis:[.3,.3,.6,.8],radyator:[.35,.72,.65,.92],klima:[.35,.08,.6,.2],pano:[.4,.35,.55,.55],kombi:[.4,.3,.55,.6],spot:[.48,-.25,.52,-.2],plafon:[.42,-.3,.58,-.18],avize:[.42,-.2,.58,.05],aplik:[.46,.2,.54,.36],lineer:[.25,-.22,.75,-.18]}[tur]||[.47,.8,.53,.87],q=[H.ileri(K[0],K[1]),H.ileri(K[2],K[1]),H.ileri(K[2],K[3]),H.ileri(K[0],K[3])].map(function(p){return [Math.max(0,Math.min(1000,p[0])),Math.max(0,Math.min(1000,p[1]))]}),e={tur:tur,yuz:[q],duv:LAMBA[tur]?-1:T.ana,olc:{},elle:1};T.el.push(e);if(T.model)OGR.olay('e',tur);T.sec={e:e};T.f=null;T.ekleAc=0;durum('Köşe noktalarını sürükleyip yerine oturtun.');alt();ist();taslak()}
/* dokunma: tek parmak kutu seçer / köşe sürükler / kaydırır, iki parmak yakınlaştırır */
function dokun(){var pt={},tut=null,ilk=null,g0=null;
  var yer=function(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.onpointerdown=function(e){if(!T||!T.im)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}pt[e.pointerId]=yer(e);var K=Object.keys(pt),p=pt[e.pointerId];
    if(K.length===2){var a=pt[K[0]],b=pt[K[1]];g0={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,m:[(a[0]+b[0])/2,(a[1]+b[1])/2],G:Object.assign({},G)};tut=null;ilk=null;return}
    if(K.length>2)return;ilk={p:p,G:Object.assign({},G),oy:0};tut=null;var P=tutP();if(P){var h=harita(),en=26,k=-1;P.forEach(function(q,i){var s=h.M(q[0],q[1]),d=Math.hypot(s[0]-p[0],s[1]-p[1]);if(d<en){en=d;k=i}});if(k>=0){var s=h.M(P[k][0],P[k][1]);tut={P:P,k:k,dx:s[0]-p[0],dy:s[1]-p[1]}}}};
  cv.onpointermove=function(e){if(!pt[e.pointerId])return;var p=pt[e.pointerId]=yer(e),K=Object.keys(pt);
    if(K.length===2&&g0){var a=pt[K[0]],b=pt[K[1]],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],k=Math.max(1,Math.min(6,g0.G.k*d/g0.d)),o=k/g0.G.k;G={k:k,x:m[0]-(g0.m[0]-g0.G.x)*o,y:m[1]-(g0.m[1]-g0.G.y)*o};sinirla();ist();return}
    if(!ilk)return;if(!ilk.oy&&Math.hypot(p[0]-ilk.p[0],p[1]-ilk.p[1])<7)return;ilk.oy=1;
    if(tut){var q=harita().ters(p[0]+tut.dx,p[1]+tut.dy);tut.P[tut.k][0]=Math.max(0,Math.min(1000,q[0]));tut.P[tut.k][1]=Math.max(0,Math.min(1000,q[1]));ist();return}
    if(G.k>1){G.oto=0;G.x=ilk.G.x+p[0]-ilk.p[0];G.y=ilk.G.y+p[1]-ilk.p[1];sinirla();ist()}};
  cv.onpointerup=cv.onpointercancel=function(e){var p=pt[e.pointerId];delete pt[e.pointerId];if(!p)return;if(Object.keys(pt).length)return;g0=null;var i=ilk;ilk=null;if(tut&&i&&i.oy){tut=null;taslak();return}tut=null;if(i&&!i.oy&&e.type==='pointerup'&&!T.tar)vur(p)}}
function vur(p){var v=VUR.filter(function(q){return p[0]>=q.x0&&p[0]<=q.x1&&p[1]>=q.y0&&p[1]<=q.y1}).pop(),h=null;if(v)h=v.h;else{var q=harita().ters(p[0],p[1]),en=1e12;T.el.forEach(function(e){e.yuz.forEach(function(P){var s=sinir(P),y=10;if(icinde(P,q[0],q[1])||((NOKTA[e.tur]||LAMBA[e.tur])&&q[0]>s.x0-y&&q[0]<s.x1+y&&q[1]>s.y0-y&&q[1]<s.y1+y)){var a=alan(P);if(a<en){en=a;h={e:e}}}})});if(!h)T.duv.forEach(function(d,i){if(icinde(d.P,q[0],q[1])){var a=alan(d.P);if(a<en){en=a;h={d:i}}}})}
  T.sayi='';if(!h||h.kor){T.sec=null;T.f=null}else if(h.e){T.sec={e:h.e};T.f=v&&h.e.duv===T.ana?(alanlar(h.e).filter(function(f){return h.e.olc[f]==null})[0]||alanlar(h.e)[0]):null}else{T.sec={d:h.d};if(h.f)T.sec.f=h.f;T.f=h.f||null}
  alt();ist()}
/* ---- bağlama kartı ---- */
var YON=[['sag','+ Sağ duvara bağla',IK.sag],['sol','+ Sol duvara bağla',IK.sol],['arka','+ Arka duvara bağla','<path d="M4 6h16M4 18h16M12 9v6"/>'],['yeni','+ Yeni bağımsız duvar',IK.yeni]];
var ODAD=['Mutfak','Yatak odası','Salon','Banyo','Antre','Çocuk odası'];
function bagSayfa(){if(T.f&&T.sayi){degYaz(T.f,Math.round(parseFloat(T.sayi.replace(',','.'))*10)||0);T.sayi=''}T.f=null;SAYFA='bag';var o=T.o;if(o&&S.odalar.indexOf(o)<0)o=T.o=null;
  if(o&&!T.ref){var L=[];o.dirs.forEach(function(d,i){if(taranmis(o,i+1))L.push(i+1)});var son=0,t=-1;L.forEach(function(w){var f=o.wf[w].filter(function(q){return q.tid})[0];if((f.tt||0)>t){t=f.tt||0;son=w}});T.ref=son||o.dirs.length}
  bagCiz()}
function bagCiz(){var o=T.o,h='';if(!o)T.yon='yeni';
  if(o){var V=YON.filter(function(y){return y[0]==='yeni'||hedef(o,T.ref,y[0])});if(!V.some(function(y){return y[0]===T.yon})){T.yon=V[0][0];T.dis=null}var H=T.yon!=='yeni'&&hedef(o,T.ref,T.yon);
    if(T.dis==null)T.dis=T.yon==='sag'?koseTip('sol')==='dis':T.yon==='sol'?koseTip('sag')==='dis':false;
    h+=(o.dirs.length<2?'':'<div class="tD">Hangi duvara göre?</div><div class="tR">'+o.dirs.map(function(d,i){return '<button class="btn kucuk'+(T.ref===i+1?' ana':'')+'" data-t="ref" data-n="'+(i+1)+'" style="flex:0 1 auto;min-width:44px">'+(i+1)+'</button>'}).join('')+'</div>')+'<div class="tY">'+V.map(function(y){var q=y[0]!=='yeni'&&hedef(o,T.ref,y[0]);return '<button class="btn'+(T.yon===y[0]?' tOn':'')+'" data-t="yon" data-y="'+y[0]+'">'+ik(y[2],24)+'<span>'+y[1]+(q&&q.w?'<br><small style="color:var(--soluk)">duvar '+q.w+' üstüne</small>':y[0]==='arka'?'<br><small style="color:var(--soluk)">karşı cephe</small>':'')+'</span></button>'}).join('')+'</div>';
    if(H&&H.ek&&!H.karsi)h+='<div class="tR"><button class="btn'+(T.dis?'':' ana')+'" data-t="dis" data-v="0">90° iç köşe</button><button class="btn'+(T.dis?' ana':'')+'" data-t="dis" data-v="1">90° dış köşe</button></div>';
    if(H)h+='<div class="tP">'+onizle(o,H)+'</div>'}
  if(T.yon==='yeni'){var var_=S.odalar.map(function(q){return q.ad});h+='<div class="tD">'+(o?'Bağımsız duvar ayrı bir oda olarak açılır. ':'')+'Oda adı</div><div class="tR">'+ODAD.map(function(a){var b=a,i=2;while(var_.indexOf(b)>=0)b=a+' '+i++;return '<button class="btn'+(T.ad===b?' ana':'')+'" data-t="ad" data-a="'+b+'" style="flex:1 1 30%">'+b+'</button>'}).join('')+'</div>'}
  $('tAlt').innerHTML=h+'<div class="tR"><button class="btn" data-t="bgeri">Geri</button><button class="btn ana" data-t="tamam" style="flex:2;min-height:46px">'+(T.yon==='yeni'?'Kaydet':'Birleştir')+'</button></div>';boyutla()}
/* sonucu bağlamadan önce küçük planda gösterir */
function onizle(o,H){var k=JSON.parse(JSON.stringify({dirs:o.dirs,len:o.dirs.map(function(d,i){return edgeLen(o,i+1)}),px:o.px,tas:o.tas,th:o.th,acik:o.acik,ysg:o.ysg,items:[],h:o.h})),Y=parcala(),r=bagla(k,T.ref,T.yon,H,T.dis,{L:Y.L,olculu:Y.olculu,items:[],wf:[]}),P=poly(k),n=k.dirs.length;if(!k.acik)P=P.concat([P[0]]);
  var X=P.map(function(p){return p.x}),Z=P.map(function(p){return p.y}),x0=Math.min.apply(0,X),x1=Math.max.apply(0,X),y0=Math.min.apply(0,Z),y1=Math.max.apply(0,Z),b=Math.max(x1-x0,(y1-y0)*2,1000),s=170/b,sg=saat(k),f=function(p){return [(p.x-(x0+x1)/2)*s+130,(p.y-(y0+y1)/2)*s+60]};
  return '<svg viewBox="0 0 260 120" aria-label="Birleşince oda">'+k.dirs.map(function(d,i){var a=f(P[i]),c=f(P[i+1]),y=i+1===r.no,v=VEC[d],m=[(a[0]+c[0])/2+v[1]*11*sg,(a[1]+c[1])/2-v[0]*11*sg];return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+c[0]+'" y2="'+c[1]+'" stroke="'+(y?'var(--lazer)':'var(--yazi)')+'" stroke-width="'+(y?4:2.5)+'" stroke-linecap="square"'+(k.tas&&k.tas[i]&&!y?' stroke-dasharray="4 4"':'')+'/><text x="'+m[0]+'" y="'+(m[1]+4)+'" text-anchor="middle" style="font:600 11px var(--font-sayi,monospace);fill:'+(y?'var(--lazer)':'var(--soluk)')+'">'+(i+1)+'</text>'}).join('')+'</svg>'}
async function tamamla(){if(T.mesgul)return;var t=T,o=t.o;if(DB.a!==t.mid){de('Müşteri değişti; o müşteriyi açıp yarım taramaya devam edin');return}t.mesgul=1;ogrenOlc();
  try{t.sec=null;var ar=await arFoto(),ham=await ARS.dosya(t.id+':ham'),Y=parcala(),onceki=o&&t.yon!=='yeni'?JSON.stringify(o):null,no=1,ort=0,k1=await kucukFoto(ar,1000,.62),k2=ham?await kucukFoto(ham,1000,.6).catch(function(){return null}):null,mini=await kucukFoto(ar,420,.6),miniH=ham?await kucukFoto(ham,420,.6).catch(function(){return null}):null;
    Y.wf=[{d:k1,n:'AR tarama',tid:t.id,tt:t.t}];if(k2)Y.wf.push({d:k2,n:'Temiz fotoğraf'});if(T!==t)return;
    var bag={yon:t.yon,ref:o&&t.yon!=='yeni'?t.ref:null,kose:t.dis?'dis':'ic'};
    if(o&&t.yon!=='yeni'){var H=hedef(o,t.ref,t.yon);if(!H)throw new Error('bu yöne bağlanamıyor');if(t.olc.boy&&t.olc.boy!==o.h)o.h=t.olc.boy;var r=bagla(o,t.ref,t.yon,H,t.dis,Y);no=r.no;ort=r.ortak}
    else{o={ad:t.ad||'Oda '+(S.odalar.length+1),dirs:['E'],len:[Y.L],px:[Y.L/30],h:Y.boy,t:150,th:[[null,null]],ara:[],items:Y.items.map(function(i){i.wall=1;return i}),not:'',acik:true,tas:[Y.olculu?0:1],wf:{1:Y.wf}};o.tar=1;if(T.olc.boy==null)o.hTah=1;S.odalar.push(o);S.ri=S.odalar.length-1}
    if(asTip()==='havuz'&&!o.items.some(function(i){return i.t==='kademe'})){var ks=asDeg('dus'),kt={t:'kademe',wall:1,off:asDeg('g'),sark:ks,havuz:true,yuk:o.h+ks,h0:o.h};if(asGir('dus')==null||asGir('g')==null)kt.tah=1;if(asBas().length)kt.bas=asBas().map(function(b){return {g:b.g,s:b.s}});o.items.push(kt)}var an=asNot();if(an&&String(o.not||'').indexOf(an)<0)o.not=(o.not?o.not+'\n':'')+an;
    o.selIt=null;S.sel=null;S.cw=no;S.gorunum='plan';S.giris=false;t.o=o;t.bitti=1;
    var k={id:t.id,t:t.t,mid:DB.a,musteri:{id:DB.a,ad:S.dosya||''},oda:o.ad,duvar:no,mini:mini,miniH:miniH};k.raw_image_path=yol(k,'ham.jpg');k.ar_annotated_image_path=yol(k,'AR.jpg');k.topology_json=Object.assign({musteri:k.musteri,oda:o.ad},topoloji(Y,o,no,bag));
    try{kaydet()}catch(x){}render();
    clearTimeout(TZ);await ARS.dosyaYaz(t.id+':ar',ar);await ARS.yaz(k);is('b','readwrite',function(s){return s.delete(t.id+':gor')}).catch(function(){});if(ham)klasore(k,ham,ar);
    t.onceki=onceki;t.ort=ort;if(T===t){T.mesgul=0;bitti(no)}}
  catch(x){t.mesgul=0;if(window.console)console.error(x);de('Kaydedilemedi: '+(x.message||x))}}
function bitti(no){SAYFA='bit';var o=T.o,n=o.dirs.length,say=0;o.dirs.forEach(function(d,i){if(taranmis(o,i+1))say++});T.no=no||T.no;
  $('tAlt').innerHTML='<div class="tD"><b>Duvar '+T.no+' kaydedildi</b> · '+kac(o.ad)+' · '+say+' duvar tarandı'+(T.ort?' · ortak köşe kolonu bir kez sayıldı':'')+(o.acik?'':' · oda kapandı')+'</div><div class="tP">'+planSvg(o,T.no)+'</div>'
    +(o.acik||say<n?sec_('Sonraki duvarı çek',1,1).replace('class="btn','style="min-height:46px;display:flex;align-items:center;justify-content:center;gap:8px" class="btn').replace(' style="cursor:pointer"',''):'')
    +'<div class="tR">'+(o.acik||say<n?sec_('Galeriden'):'')+(kapanir(o)?'<button class="btn" data-t="odakap">Odayı kapat</button>':'')+'<button class="btn" data-t="gerial">'+ik(IK.geri)+'Geri al</button><button class="btn" data-t="odaac">Odayı aç</button></div>';CFG={};boyutla()}
function planSvg(o,no){var P=poly(o),Q=o.acik?P:P.concat([P[0]]),X=Q.map(function(p){return p.x}),Z=Q.map(function(p){return p.y}),x0=Math.min.apply(0,X),x1=Math.max.apply(0,X),y0=Math.min.apply(0,Z),y1=Math.max.apply(0,Z),b=Math.max(x1-x0,(y1-y0)*2,1000),s=170/b,sg=saat(o),f=function(p){return [(p.x-(x0+x1)/2)*s+130,(p.y-(y0+y1)/2)*s+60]};
  return '<svg viewBox="0 0 260 120" aria-label="Oda planı">'+o.dirs.map(function(d,i){var a=f(Q[i]),c=f(Q[i+1]),v=VEC[d],m=[(a[0]+c[0])/2+v[1]*11*sg,(a[1]+c[1])/2-v[0]*11*sg],y=i+1===no,tr=taranmis(o,i+1);return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+c[0]+'" y2="'+c[1]+'" stroke="'+(y?'var(--lazer)':'var(--yazi)')+'" stroke-width="'+(y?4:2.5)+'"'+(tr?'':' stroke-dasharray="4 4"')+'/><text x="'+m[0]+'" y="'+(m[1]+4)+'" text-anchor="middle" style="font:600 11px var(--font-sayi,monospace);fill:var(--soluk)">'+(i+1)+(o.tas&&o.tas[i]?' ?':'')+'</text>'}).join('')+'</svg>'}
function geriAl(){var o=T.o,t=T;if(T.onceki){var e=JSON.parse(T.onceki);Object.keys(o).forEach(function(k){delete o[k]});Object.assign(o,e)}else{var i=S.odalar.indexOf(o);if(i>=0)S.odalar.splice(i,1);S.ri=Math.max(0,Math.min(S.ri,S.odalar.length-1));T.o=null;CFG.yeni=1}
  S.sel=null;S.cw=1;try{kaydet()}catch(x){}render();T.bitti=0;T.ref=null;T.yon=null;T.dis=null;T.sil=T.sil||[];ARS.dosya(t.id+':ar').then(function(b){if(b)ARS.dosyaYaz(t.id+':gor',b)}).catch(function(){});taslak(true);de('Geri alındı');bagSayfa()}
function odaKapat(){var o=T.o,h=kapat(o);if(h){de('Oda kapanmıyor: '+h+' fark var, duvar ölçülerini kontrol edin');return}try{kaydet()}catch(x){}render();de('Oda kapandı');bitti()}
/* ---- arşiv ekranı: Müşteri -> Oda -> Duvar ---- */
var ARH=0;
function yerBul(k){var f=k.mid===DB.a?{odalar:S.odalar,ad:S.dosya}:DB.d[k.mid],r=null;((f&&f.odalar)||[]).some(function(o,i){return Object.keys(o.wf||{}).some(function(w){if((o.wf[w]||[]).some(function(q){return q.tid===k.id})){r={o:o,ri:i,w:+w,ad:f.ad};return true}})});return r}
async function arsiv(hep){SAYFA='ars';ARH=hep?1:0;ov.innerHTML='<div class="tU"><b>Tarama arşivi</b><button class="btn'+(hep?'':' ana')+'" data-t="arsm">Bu müşteri</button><button class="btn'+(hep?' ana':'')+'" data-t="arsh">Tümü</button><button class="btn" data-t="geri">Kapat</button></div><div class="tL" id="tLis"><div class="tD">Yükleniyor…</div></div>';
  var L=[];try{L=(await ARS.hepsi()).filter(function(k){return !k.taslak&&(hep||k.mid===DB.a)})}catch(x){}if(SAYFA!=='ars'||!$('tLis'))return;
  var M={};L.forEach(function(k){var y=yerBul(k),ma=(y&&y.ad)||k.musteri.ad||'Adsız';k.yer=y;var m=M[k.mid]=M[k.mid]||{ad:ma,o:{}},on=y?y.o.ad:k.oda+' (odada yok)';(m.o[on]=m.o[on]||[]).push(k)});
  $('tLis').innerHTML=L.length?Object.keys(M).map(function(i){var m=M[i];return '<h4>'+kac(m.ad)+'</h4>'+Object.keys(m.o).map(function(on){return '<h5>'+kac(on)+'</h5>'+m.o[on].sort(function(a,b){return (a.yer?a.yer.w:a.duvar)-(b.yer?b.yer.w:b.duvar)}).map(function(k){var d=k.topology_json||{},n=['beams','columns','openings','obstacles'].reduce(function(t,q){return t+(d[q]||[]).length},0);
      return '<div class="tKy"><b>Duvar '+(k.yer?k.yer.w:k.duvar)+'</b> <span class="tD">'+new Date(k.t).toLocaleDateString('tr-TR')+' · '+n+' eleman</span><div class="im"><figure><img src="'+(k.miniH||'')+'" alt="Temiz fotoğraf" data-t="buy" data-id="'+k.id+'" data-d="ham"><figcaption>Temiz</figcaption></figure><figure><img src="'+k.mini+'" alt="AR fotoğraf" data-t="buy" data-id="'+k.id+'" data-d="ar"><figcaption>AR ölçülü</figcaption></figure></div><div class="tR">'+(k.yer&&k.mid===DB.a?'<button class="btn" data-t="git" data-id="'+k.id+'">Duvarı aç</button>':'')+'<button class="btn" data-t="pay" data-id="'+k.id+'">Paylaş</button><button class="btn" data-t="arsil" data-id="'+k.id+'">Sil</button></div></div>'}).join('')}).join('')}).join(''):'<div class="tD">Henüz taranmış duvar yok.</div>'}
async function buyut(id,d){var b=await ARS.dosya(id+':'+d).catch(function(){return null});if(!b){de('Fotoğraf bulunamadı');return}var e=document.createElement('div'),u=URL.createObjectURL(b);e.id='taraBuy';e.innerHTML='<img alt="Duvar fotoğrafı" src="'+u+'"><button class="btn">Kapat</button>';e.onclick=function(q){if(q.target.closest('button')){e.remove();URL.revokeObjectURL(u)}};document.body.appendChild(e)}
async function paylas(id){try{var k=await ARS.al(id),y=yerBul(k),ad=temizAd(k.musteri.ad+' '+(y?y.o.ad:k.oda)+' Duvar '+(y?y.w:k.duvar)),b=await ARS.dosya(id+':ar'),P=window.APK&&window.Capacitor&&window.Capacitor.Plugins;
    if(P&&P.Share&&P.Filesystem){var w=await P.Filesystem.writeFile({path:ad+'.jpg',data:await b64(b),directory:'CACHE'}),v=await P.Filesystem.writeFile({path:ad+'.json',data:JSON.stringify(k.topology_json,null,1),directory:'CACHE',encoding:'utf8'});await P.Share.share({title:ad,files:[w.uri,v.uri]});return}
    var f=[new File([b],ad+'.jpg',{type:'image/jpeg'})];if(navigator.canShare&&navigator.canShare({files:f}))await navigator.share({files:f,title:ad});else{var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=ad+'.jpg';a.click()}}
  catch(x){if(!/cancel|abort/i.test(String(x&&(x.name+x.message))))de('Paylaşılamadı')}}
function tik(e){var b=e.target.closest('[data-t]');if(!b)return;var t=b.dataset.t,d=b.dataset;
  if(t==='kapat'){if(T&&!T.bitti&&T.im)de('Tarama duruyor, sonra devam edebilirsiniz');kapa()}else if(t==='geri')geri();else if(t==='mik'){var m=$('bMik');if(m)m.click();else de('Mikrofon bu ekranda yok')}
  else if(t==='ars')arsiv(ARH);else if(t==='arsm')arsiv(0);else if(t==='arsh')arsiv(1);else if(t==='devam')devam(d.id);
  else if(t==='tassil'||t==='arsil'){if(d.on!=='1'){d.on='1';b.textContent='Emin misin?';setTimeout(function(){if(b.isConnected){d.on='';b.textContent='Sil'}},4000);return}ARS.sil(d.id).then(function(){t==='arsil'?arsiv(ARH):bas()})}
  else if(t==='buy')buyut(d.id,d.d);else if(t==='pay')paylas(d.id);else if(t==='git')ARS.al(d.id).then(function(k){var y=yerBul(k);if(!y)return;DON=null;kapa();S.ri=y.ri;S.sel=null;render();duvarSayfa(y.w);$('perde').classList.add('ac')});
  else if(!T)return;
  else if(t==='dolu')doluYap(!DOLU);else if(t==='olac'){T.olcAc=T.olcAc?0:1;alt()}else if(t==='dur'){if(T.dur)T.dur()}else if(t==='alan'){if(T.f&&T.sayi)degYaz(T.f,Math.round(parseFloat(T.sayi.replace(',','.'))*10)||0);T.f=d.f;T.sayi='';if(T.sec.d!=null)T.sec.f=d.f;alt();ist()}else if(t==='tus')tus(d.k);
  else if(t==='kyon')kapiSec(d.v);else if(t==='kdis'){if(d.v[0]==='+')disEkle(d.v.slice(1));else disYap(d.v)}else if(t==='tumu')tumu();else if(t==='atip'){T.as=T.as||{};T.as.tip=d.v;if(d.v==='yok')T.as.ham=null;alt();ist();taslak()}else if(t==='adus')asDus(+d.v);else if(t==='dis1')basDeg(1);else if(t==='dis0')basDeg(-1);else if(t==='kut'){T.sec=d.f==='en'?{d:T.ana,f:'en'}:asTip()==='yok'?{d:T.ana,f:'boy'}:{as:1};T.f=d.f;T.sayi='';alt();ist()}
  else if(t==='sil')sil();else if(t==='gal'){var q=T.sil.pop();if(q){if(q[1].elle)OGR.olay('e',q[1].tur);else if(T.model)OGR.geri('s',q[1].tur);T.el.splice(q[0],0,q[1]);T.sec={e:q[1]};alt();ist()}}else if(t==='sb'){if(T.f&&T.sayi)degYaz(T.f,Math.round(parseFloat(T.sayi.replace(',','.'))*10)||0);T.sayi='';T.sec=null;T.f=null;alt();ist()}
  else if(t==='ana'){if(T.sec.e)T.sec.e.duv=T.ana;else{T.ana=T.sec.d;T.en=null;delete T.olc.en}T.f=null;alt();ist();taslak()}
  else if(t==='ek'){T.sec=null;T.ekleAc=1;alt()}else if(t==='ekk'){T.ekleAc=0;alt()}else if(t==='ekt')ekle(d.k);else if(t==='tek')tara();else if(t==='bag')bagSayfa();
  else if(t==='ref'){T.ref=+d.n;T.dis=null;bagCiz()}else if(t==='yon'){T.yon=d.y;T.dis=null;bagCiz()}else if(t==='dis'){T.dis=d.v==='1';bagCiz()}else if(t==='ad'){T.ad=d.a;bagCiz()}else if(t==='bgeri'){SAYFA='tar';alt()}else if(t==='tamam')tamamla();
  else if(t==='gerial')geriAl();else if(t==='odakap')odaKapat();else if(t==='odaac'){var d=DON;kapa();if(!d)render()}}

/* ================= 8 · SES ================= */
function bas_(s){var b=ov.querySelector(s);if(!b)return false;b.click();return true}
function ses(s){var m;
  /* kiriş seçiliyken ya da "kirişe …" denince kiriş dişi */
  if(SAYFA==='tar'&&T&&!T.tar&&((T.sec&&T.sec.e&&T.sec.e.tur==='kiris')||/^kiriş(e|in) /.test(s))){var ks=s.replace(/^kiriş(e|in) /,''),SR_={bir:1,birinci:1,ilk:1,iki:2,ikinci:2,'üç':3,'üçüncü':3,'dört':4,'dördüncü':4,'beş':5,'beşinci':5,'altı':6,'altıncı':6};if(!(T.sec&&T.sec.e&&T.sec.e.tur==='kiris')){var ke=T.el.filter(function(q){return q.tur==='kiris'&&q.duv===T.ana})[0];if(!ke){de('Bu duvarda kiriş yok');return true}T.sec={e:ke}}
    if(m=/^(?:yeni )?(?:(aşağı|yukarı) )?diş(?: (aşağı|yukarı))? ekle$/.exec(ks))return disEkle((m[1]||m[2])==='yukarı'?'yu':'as');
    if(m=/^(?:(\S+) )?diş[i]? (aşağı|yukarı|kalınlık|kalınlığı|duvara|odaya|sil)(?: (\d+(?:[.,]\d+)?))?(?: (?:cm|santim))?$/.exec(ks)){var kn=m[1]?SR_[m[1]]||parseInt(m[1],10)||0:0,kd=(T.sec.e.dy||[]).length,kj=kn?kn-1:Math.max(0,disSira()<0?kd-1:disSira()),kl=/^kal/.test(m[2]);if(!(m[1]&&!kn)){if(kj>=kd){if(kl||m[2]==='sil'||kj>kd){de(kd?'Önce '+(kd+1)+'. dişi ekleyin':'Bu kirişte diş yok');return true}disEkle(m[2]==='yukarı'?'yu':'as')}else if(!kl)disYap({'aşağı':'as','yukarı':'yu','duvara':'sol','odaya':'sag','sil':'sil'}[m[2]],kj);if(m[2]==='sil')return true;disKal();T.f='d'+(kj+1)+(kl?'g':'a');T.sayi='';if(m[3]&&!/^(duvara|odaya)$/.test(m[2]))degYaz(T.f,Math.round(parseFloat(m[3].replace(',','.'))*10));alt();ist();return true}}}
  if(/^(kapat|taramayı kapat)$/.test(s)){var bb=$('taraBuy');if(bb)bb.remove();else if(SAYFA==='ars')geri();else kapa();return true}if(/^(geri|vazgeç)$/.test(s)){geri();return true}
  if(/^(arşiv|tarama arşivi|arşivi aç)$/.test(s)){arsiv(0);return true}if(SAYFA==='ars'&&/^(tümü|bu müşteri)$/.test(s)){arsiv(s==='tümü');return true}
  if(/^(duvarı çek|fotoğraf çek|sonraki duvar(ı çek)?)$/.test(s)){var i=ov.querySelector('input[type=file][capture]');if(i)i.click();return !!i}
  if(/^galeri(den seç|den)?$/.test(s)){i=ov.querySelector('input[type=file]:not([capture])');if(i)i.click();return !!i}
  if(/^(yarım )?taramaya devam$/.test(s))return bas_('[data-t="devam"]');if(!T)return false;
  if(SAYFA==='bag'){if(m=/^(sağ|sol|arka|karşı)( duvara)?( bağla)?$/.exec(s))return bas_('[data-y="'+({'sağ':'sag',sol:'sol'}[m[1]]||'arka')+'"]');if(/^(yeni )?bağımsız( duvar)?$/.test(s))return bas_('[data-y="yeni"]');if(m=/^(iç|dış) köşe$/.exec(s))return bas_('[data-t="dis"][data-v="'+(m[1]==='iç'?0:1)+'"]');if(/^(birleştir|kaydet|tamam)$/.test(s))return bas_('[data-t="tamam"]');
    if(m=/^duvar (\S+)$/.exec(s)){var n=sesNo(m[1]);return !!n&&bas_('[data-t="ref"][data-n="'+n+'"]')}var a=[].filter.call(ov.querySelectorAll('[data-t="ad"]'),function(b){return b.textContent.toLocaleLowerCase('tr')===s})[0];if(a){a.click();return true}return false}
  if(SAYFA==='bit'){if(/^geri al$/.test(s)){geriAl();return true}if(/^odayı kapat$/.test(s))return bas_('[data-t="odakap"]');if(/^odayı aç$/.test(s))return bas_('[data-t="odaac"]');return false}
  if(SAYFA!=='tar')return false;if(/^(taramayı )?durdur$/.test(s))return bas_('[data-t="dur"]');if(T.tar)return false;
  if(m=/^(düz|havuzlu) (?:asma )?tavan$|^asma tavan (yok|düz|havuzlu)$/.exec(s))return bas_('[data-t="atip"][data-v="'+{düz:'duz',havuzlu:'havuz',yok:'yok'}[m[1]||m[2]]+'"]')||(T.sec=null,T.f=null,T.olcAc=1,alt(),bas_('[data-t="atip"][data-v="'+{düz:'duz',havuzlu:'havuz',yok:'yok'}[m[1]||m[2]]+'"]'));
  if(m=/^(asma tavan|tavan düşüşü|düşüş|ham tavan|net tavan|bant(?: eni)?) (\d+(?:[.,]\d+)?)(?: (?:cm|santim|santimetre))?$/.exec(s)){var af=/^ham/.test(m[1])?'ham':/^net/.test(m[1])?'boy':/^bant/.test(m[1])?'g':'dus',av=Math.round(parseFloat(m[2].replace(',','.'))*10);T.as=T.as||{};if(af==='g')T.as.tip='havuz';else if(af!=='boy'&&asTip()==='yok')T.as.tip='duz';asYaz(af,av);T.sec=null;T.f=null;T.sayi='';alt();ist();de('Net tavan '+cm(asDeg('boy'))+' cm');return true}
  if(/^diş (ekle|sil)$/.test(s)){basDeg(/ekle/.test(s)?1:-1);return true}
  if(m=/^(birinci|ikinci|üçüncü|1|2|3)\.? diş (genişlik|derinlik|yükseklik) (\d+(?:[.,]\d+)?)(?: (?:cm|santim|santimetre))?$/.exec(s)){var dn={birinci:1,ikinci:2,'üçüncü':3}[m[1]]||+m[1];if(!asBas()[dn-1]){de('O diş yok; önce “diş ekle” deyin');return true}asYaz((m[2]==='genişlik'?'g':'s')+dn,Math.round(parseFloat(m[3].replace(',','.'))*10));T.sec=null;T.f=null;T.sayi='';alt();ist();return true}
  if(/^(yukarı bak|tavan fotoğrafı( ekle| çek)?)$/.test(s)){T.sec=null;T.f=null;T.olcAc=1;alt();var tv=ov.querySelector('input[data-tv]');if(tv)tv.click();return !!tv}
  if(/^((bütün|tüm|görünen) duvarları )?(3b |üç boyutlu )?oluştur$/.test(s)){T.sec=null;T.f=null;alt();return bas_('[data-t="tumu"]')||bas_('[data-t="bag"]')}if(/^yalnız bu duvar$/.test(s)){bagSayfa();return true}
  if(m=/^(sürgülü|kanatlı) pencere$/.exec(s))return kapiSec(m[1]==='sürgülü'?'sur':'kan');
  if(m=/^menteşe (sağ|sol)$|^(içeri|dışarı) açılır$/.exec(s))return kapiSec({'sağ':'sag',sol:'sol','içeri':'ic','dışarı':'dis'}[m[1]||m[2]]);
  if(/^tekrar tara$/.test(s)){tara();return true}if(/^geri al$/.test(s))return bas_('[data-t="gal"]');if(/^(duvarı )?(bağla|kaydet)$/.test(s)){bagSayfa();return true}if(/^(seçileni )?sil$/.test(s)){sil();return true}if(/^(tamam|onayla)$/.test(s)){if(T.f){onayla();alt();ist()}else{T.sec=null;alt();ist()}return true}
  if(/^sonraki$/.test(s)){tus('›');return true}if(/^önceki$/.test(s)){tus('‹');return true}
  if(/^(fotoğrafı büyüt|büyüt|tam ekran)$/.test(s)){doluYap(true);return true}if(/^(fotoğrafın )?(tamamını|tümünü) göster$/.test(s)){doluYap(false);return true}if(m=/^ölçüleri (aç|göster|kapat|gizle)$/.exec(s)){T.sec=null;T.f=null;T.olcAc=/^(aç|göster)$/.test(m[1])?1:0;alt();ist();return true}
  if(m=/^(yakınlaştır|uzaklaştır)$/.exec(s)){var k=Math.max(1,Math.min(6,G.k*(m[1][0]==='y'?1.5:.67))),o=k/G.k;G={k:k,x:CW/2-(CW/2-G.x)*o,y:CH/2-(CH/2-G.y)*o};sinirla();ist();return true}
  if(m=/^(.+?)(?:yi|yı|yu|yü|ı|i|u|ü)? (sil|seç|ekle)$/.exec(s)){var A={kiriş:'kiris',kolon:'kolon',diş:'kolon',pencere:'pencere',kapı:'kapi',kap:'kapi',priz:'priz',anahtar:'anahtar',petek:'radyator',klima:'klima',kombi:'kombi',pano:'pano',spot:'spot',lamba:'plafon','tavan lambası':'plafon','tavan lambas':'plafon',avize:'avize',aplik:'aplik',apliğ:'aplik','lineer led':'lineer',boru:'boru',gider:'gider',evye:'evye',niş:'nis'},q=A[m[1]];if(!q)return false;if(m[2]==='ekle'){ekle(q);return true}var e=T.el.filter(function(x){return x.tur===q&&x.duv===T.ana})[0]||T.el.filter(function(x){return x.tur===q})[0];if(!e){de('O eleman yok');return true}T.sec={e:e};T.f=null;if(m[2]==='sil')sil();else{T.f=e.duv===T.ana?alanlar(e)[0]:null;T.sayi='';alt();ist()}return true}
  if(m=/^(?:(soldan|sağdan|genişlik|genişliği|yükseklik|yüksekliği|sarkma|derinlik|derinliği|yerden|duvar(?: eni)?|tavan|ölçü) )?(\d+(?:[.,]\d+)?)(?: (?:cm|santim|santimetre))?$/.exec(s)){var F={soldan:'off',genişlik:'gen',genişliği:'gen',yükseklik:'yuk',yüksekliği:'yuk',sarkma:'yuk',derinlik:'der',derinliği:'der',tavan:'boy'}[m[1]];if(m[1]==='yerden')F=T.sec&&T.sec.e&&T.sec.e.tur==='pencere'?'alt':'kot';if(/^duvar/.test(m[1]||''))F='en';
    if(F==='en'||F==='boy'){T.sec={d:T.ana,f:F};T.f=F}else if(F&&T.sec&&secAlan().indexOf(F)>=0)T.f=F;if(!T.f){T.sec=T.sec||{d:T.ana};T.f=secAlan()[0]}if(!T.f)return false;T.sayi=m[2].replace('.',',');onayla();alt();ist();return true}
  return false}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-tara]');if(!b)return;var v=b.dataset.tara;if(v==='ars'){kur();try{$('perde').classList.remove('ac')}catch(x){}CFG={};ov.classList.add('ac');T=null;arsiv(0)}else ac({yeni:v==='yeni'})});
window.ARTARA={ogrenHtml:function(){return OGR.html()},ac:ac,kapat:kapa,acik:acik,geri:geri,ses:ses,lazer:lazer,arsiv:arsiv,ARS:ARS,
  /* açık odada "duvar tara" düğmesi yalnız işe yarayacaksa görünür */
  dugme:function(o){if(!o||!o.dirs||o.serbest)return '';var n=o.dirs.length,bos=o.dirs.some(function(d,i){return !taranmis(o,i+1)}),v=o.dirs.some(function(d,i){return taranmis(o,i+1)});if(!GEM.acik()&&!v)return '';if(!o.acik&&!(bos&&v))return '';return '<button class="btn ana" data-tara="bagla" style="width:100%;margin-bottom:8px">'+CI('foto')+'Duvar tara ve bağla</button>'},
  _:{OGR:OGR,TaramaFX:TaramaFX,duvaraOturt:duvaraOturt,MODELD:MODELD,kapiIsaret:kapiIsaret,kapiYon:kapiYon,kapiDugme:kapiDugme,penDugme:penDugme,pencereBir:pencereBir,sor:sor,SEMA:SEMA,SISTEM:SISTEM,yarim:yarim,cevir:cevir,izd:izd,hedef:hedef,bagla:bagla,kapat:kapat,kapanir:kapanir,koseBirlestir:koseBirlestir,durum:function(){return T},hazirla:hazirla}};
})();
