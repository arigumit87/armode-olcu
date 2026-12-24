/* ARMODE Ölçü – Hırdavat listesi (ana ekrandan açılır).
   Kalemler ARMODE panelinin Hırdavat / Çekmece / Kulp bölümlerinden ve Hırdavat föyünden alındı.
   Kayıt: projelerden ayrı, her müşteriye bir liste: DB.hrdL={lid:{is:'müşteri adı',q:{id:miktar},b:{id:birim},ad:{id:[ad,birim]},not:'',t:son değişiklik,ek:[{t:tarih,q,b,ad}] sonradan ilaveler,s:açık bölüm (0 ilk liste, 1 = ilave 1)}}, DB.hrdA=açık liste;
   eski sürümün projede tuttuğu f.hrd ilk okumada buraya taşınır; kendi kalemleri DB.hrdOz=[{id,ad,br}];
   değiştirilen hazır kalem adları DB.hrdAd={id:ad} – seçenekli kalemde ad '{}' ile tutulur, bütün ölçülerde geçer */
(function(){
var BOY=['25','30','35','40','45','50','55'],BR=['adet','metre','takım','kutu','paket'];
/* [id, ad, birim, seçenekler] – seçenek varsa addaki {} yerine yazılır, her seçeneğin miktarı ayrıdır */
var KAT=[
 ['Menteşe',[['mduz','Düz menteşe'],['myar','Yarım deve boyun menteşe'],['mtam','Tam deve boyun menteşe'],['m90','90 derece menteşe'],['m173','173 derece menteşe']]],
 ['Çekmece rayı ve kutu',[['rbl',"Blum tam açılım {}'lik",'',BOY],['rbf',"Blum tam açılım frenli {}'lik",'',BOY],['rbt',"Blum tam açılım tablalı {}'lik",'',['40','45','50']],['ran',"Blum Antaro bordürsüz {}'lik",'',BOY],['rab',"Blum Antaro bordürlü {}'lik",'',BOY],['rsa',"Samet tam açılım {}'lik",'',BOY],['rsb',"Samet Box bordürsüz {}'lik",'',BOY],['rsc',"Samet Box bordürlü {}'lik",'',BOY],['rhe',"Hettich tam açılım {}'lik",'',BOY],['rhb',"Hettich kutu bordürsüz {}'lik",'',BOY],['rhc',"Hettich kutu bordürlü {}'lik",'',BOY],['rte',"Teleskopik ray {}'lik",'',BOY]]],
 ['Kalkar kapak ve klapa',[['ahf','Aventos HF','takım'],['ahk','Aventos HK-top','takım'],['ahs','Aventos HK-S (küçük)','takım'],['pis','Gazlı piston'],['mak','Kaldırma makası']]],
 ['Kulp',[['kul','Kulp {} mm','',['96','128','160','192','224','256','320','480']],['dyu','Yuvarlak düğme kulp'],['dko','Konik düğme kulp'],['dka','Kare düğme kulp'],['ddi','Disk düğme kulp'],['dti','Tırtıllı düğme kulp'],['pru','U profil kulp','metre'],['prl','L profil kulp','metre'],['prc','C profil kulp','metre'],['gol','Gola profil','metre']]],
 ['Raf, ayak ve askı',[['pim','Raf pimi (vantuzlu)'],['aya','Plastik baza ayağı {} cm','',['5','8','10','12','15']],['asl','Duvar askı elemanı (L)'],['asr','Askı rayı','metre'],['abo','Askı borusu oval (3 m)'],['aby','Askı borusu yuvarlak (3 m)'],['afl','Askı borusu flanşı'],['pan','Pantograf (asansörlü askı)'],['pnt','Pantolonluk'],['ves','Vestiyer / portmanto askısı']]],
 ['Bağlantı',[['min','Minifix'],['kav','Kavela 8×35'],['kon','Konfirmat 7×50'],['lam','Lamello']]],
 ['Mutfak iç düzen',[['kas','Kaşıklık'],['bol','Çekmece bölücü'],['kov','Çöp kovası'],['bul','Bulaşıklık'],['tel','Tel çekmece'],['sis','Şişelik {} cm','',['15','20','25','30']],['bah','Baharatlık'],['tab','Tabaklık'],['k34','Köşe dönen raf ¾'],['ktm','Köşe dönen raf (tam)'],['kls','L köşe sepet']]],
 ['LED ve oda kapısı',[['led','LED şerit','metre'],['kko','Kapı kolu'],['ksu','Sürgülü kapı rayı Albatur M20','takım']]],
 ['Ek malzemeler',[['v35','Vida 3,5×50'],['v30','Vida 3,5×30'],['v18','Vida 3,5×18'],['v25','Arkalık vidası 3,5×25'],['v68','Sonsuz vida 6×80'],['tut','Şeffaf biberon tutkal'],['ban','Kâğıt bant 26 mm'],['sis1','Şeffaf silikon'],['sib','Beyaz silikon'],['kop','Sista sıkma köpük'],['fit','Çatı fitil conta','metre'],['zim','Zımba teli'],['pol','Poligrit çivili ayak'],['dus','Roket dubel sarı 8 mm'],['dub',"Beyaz dubel 8'lik"]]]
];
var K={},HAM={},SIRA=[];KAT.forEach(function(g){g[1].forEach(function(k){HAM[k[0]]=k[1];(k[3]||[null]).forEach(function(v){var id=v?k[0]+'.'+v:k[0];K[id]=[k[1].replace('{}',v||''),k[2]||'adet'];SIRA.push(id)})})});
var SEC='kalem',ACIK=null,CIP={},ARA='',SR=0;
function nesne(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
function yeniId(on){var L=DB.hrdL,s=Date.now();while(L[on+s.toString(36)])s++;return on+s.toString(36)}
function kayitlar(){if(!nesne(DB.hrdL))DB.hrdL={};Object.keys(DB.d).forEach(function(k){var f=DB.d[k],h=f&&f.hrd;if(!h)return;delete f.hrd;if(!nesne(h)||!nesne(h.q)||!Object.keys(h.q).length&&!h.not)return;
    if(!String(h.is||'').trim())h.is=f.ad||'Adsız';h.t=h.t||f.t||Date.now();var id=yeniId('h');DB.hrdL[id]=h;if(k===DB.a&&!DB.hrdA)DB.hrdA=id;depoErtele()});return DB.hrdL}
/* Y() = müşterinin bütün kaydı, bol() = bölümleri (ilk liste + ilaveler), D() = şu an yazılan bölüm */
function Y(){var h=kayitlar()[DB.hrdA];return nesne(h)?h:null}
function bol(h){return h?[h].concat(Array.isArray(h.ek)?h.ek.filter(nesne):[]):[]}
function D(){var h=Y();if(!h)return null;var l=bol(h),p=l[h.s||0];if(!p){h.s=0;p=h}if(!p.q)p.q={};if(!p.b)p.b={};if(!p.ad)p.ad={};return p}
function sayB(p){return p&&p.q?Object.keys(p.q).filter(function(i){return p.q[i]>0}).length:0}
function say(h){return bol(h).reduce(function(n,p){return n+sayB(p)},0)}
function gun(t){return new Date(t||0).toLocaleDateString('tr-TR')}
function bolAd(i){return i?'İlave '+i:'İlk liste'}
function bolSec(i){tusKapat();Y().s=i;CIP={};depoErtele();ciz()}
/* sonradan istenenler için yeni tarihli bölüm; son ilave boşsa yenisi açılmaz, o kullanılır */
function ilave(){var h=Y();if(!h)return false;if(!sayB(h)){h.s=0;ciz();toast('Önce ilk listeyi girin');return false}var l=bol(h);if(l.length<2||sayB(l[l.length-1])){if(!Array.isArray(h.ek))h.ek=[];h.ek=h.ek.filter(nesne);h.ek.push({t:Date.now(),q:{},b:{},ad:{}});l=bol(h)}else l[l.length-1].t=Date.now();
  h.s=l.length-1;CIP={};SEC='kalem';yazik();depoYaz();return true}
function adi(h){return String(h&&h.is||'').trim()||'Adsız'}
function sirali(){var L=kayitlar();return Object.keys(L).filter(function(k){return nesne(L[k])}).sort(function(a,b){return (L[b].t||0)-(L[a].t||0)})}
function listeAc(id){DB.hrdA=id;SEC='kalem';if(ACIK===null)ACIK=0;ARA='';if($('hrAra'))$('hrAra').value='';depoErtele();ciz(1)}
function listeKur(ad){ad=String(ad).trim().replace(/\s+/g,' ');kayitlar();var id=yeniId('h');DB.hrdL[id]={is:ad.charAt(0).toLocaleUpperCase('tr-TR')+ad.slice(1),q:{},b:{},ad:{},not:'',t:Date.now()};ACIK=0;CIP={};DB.hrdA=id;depoYaz();yedekPlanla();return id}
/* yedek: sözleşme paketiyle birlikte gider; geri yüklerken hiçbir listenin üstüne yazmaz */
function yedek(){return {l:kayitlar(),oz:oz(),ad:adlar()}}
function yedekAl(p){if(!nesne(p)||!nesne(p.l))return 0;var L=kayitlar(),n=0,iz=function(h){return JSON.stringify([adi(h).replace(/( \(yedek\))+$/,''),bol(h).map(function(p){return Object.keys(p.q||{}).sort().map(function(k){return [k,p.q[k],(p.b||{})[k]||'']})}),h.not||''])},v={};
  Object.keys(L).forEach(function(k){v[iz(L[k])]=1});Object.keys(p.l).forEach(function(k){var h=p.l[k];if(!nesne(h)||v[iz(h)])return;h=JSON.parse(JSON.stringify(h));v[iz(h)]=1;if(L[k]){h.is=adi(h)+' (yedek)';k=yeniId('h')}L[k]=h;n++});
  (Array.isArray(p.oz)?p.oz:[]).forEach(function(o){if(o&&o.id&&!oz().some(function(x){return x.id===o.id}))oz().push(o)});if(nesne(p.ad)){var a=adlar();Object.keys(p.ad).forEach(function(k){if(!a[k])a[k]=p.ad[k]})}return n}
function oz(){if(!Array.isArray(DB.hrdOz))DB.hrdOz=[];return DB.hrdOz}
function adlar(){var a=DB.hrdAd;if(!a||typeof a!=='object'||Array.isArray(a))a=DB.hrdAd={};return a}
function bil(id){if(K[id]){var a=adlar(),p=id.split('.'),s=a[id]||(p[1]&&a[p[0]]?a[p[0]].replace('{}',function(){return p[1]}):'');return s?[s,K[id][1]]:K[id]}var o=oz().filter(function(x){return x.id===id})[0],h=null;if(!o)bol(Y()).forEach(function(p){if(!h&&p.ad&&p.ad[id])h=p});return o?[o.ad,o.br]:h&&h.ad[id]||null}
function birim(id,p){var h=p||D(),k=bil(id);return h.b&&h.b[id]||(k?k[1]:'adet')}
function sayi(t){var s=String(t==null?'':t).trim().replace(/\s/g,'').replace(',','.'),n=parseFloat(s);return /^\d*\.?\d*$/.test(s)&&n>0?Math.round(n*100)/100:0}
function yz(n){return n?String(n).replace('.',','):''}
function liste(p){var h=p||D();if(!h||!h.q)return [];var o=oz().map(function(x){return x.id}),g=SIRA.concat(o);Object.keys(h.q).forEach(function(i){if(g.indexOf(i)<0)g.push(i)});return g.filter(function(i){return h.q[i]>0&&bil(i)})}
function yazik(){var h=Y();if(h)h.t=Date.now();depoErtele();yedekPlanla()}
function koy(id,n){var h=D(),k=bil(id);if(n>0){h.q[id]=n;if(!K[id]&&k)h.ad[id]=[k[0],k[1]]}else{delete h.q[id];delete h.b[id]}yazik()}
function duz(t){return ' '+String(t||'').toLocaleLowerCase('tr-TR').replace(/â/g,'a').replace(/(\d),(\d)/g,'$1.$2').replace(/[×x](?=\d)/g,' ').replace(/[^a-zçğıöşü0-9.¾]+/g,' ').trim()+' '}
/* aramada kalem hem yeni hem ilk adıyla bulunur */
function tumAd(id){var a=bil(id)[0];return K[id]&&K[id][0]!==a?a+' '+K[id][0]:a}
/* adı değiştirir; ad ölçüyü içeriyorsa (50'lik gibi) kalemin bütün ölçülerine uygulanır. ad boşsa ilk adına döner */
function adKoy(id,ad){ad=String(ad||'').trim().replace(/\s+/g,' ');var o=oz().filter(function(x){return x.id===id})[0],a=adlar(),p=id.split('.'),h=D();
  if(o){if(ad)o.ad=ad}
  else if(K[id]){if(p[1]){var m=ad.match(new RegExp('^(.*?)(^|[^0-9])'+p[1]+'(?![0-9])(.*)$'));if(!ad||m){delete a[id];Object.keys(a).forEach(function(k){if(k.indexOf(p[0]+'.')===0)delete a[k]});if(!ad)delete a[p[0]];else{var s=m[1]+m[2]+'{}'+m[3];if(s===HAM[p[0]])delete a[p[0]];else a[p[0]]=s}}else a[id]=ad}
    else if(!ad||ad===K[id][0])delete a[id];else a[id]=ad}
  else if(ad&&h.ad[id])h.ad[id][0]=ad;
  yazik()}
function uyar(ad,q){var a=duz(ad);return duz(q).trim().split(' ').every(function(k){return a.indexOf(' '+k)>=0})}
var SVG=function(d){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
function stil(){if($('hrStil'))return;var s=document.createElement('style');s.id='hrStil';s.textContent=
'#hrdEkran{position:fixed;inset:0;z-index:8500;background:var(--zemin,var(--bg,#fff));color:var(--yazi);display:flex;flex-direction:column}'
+'#hrdEkran button{font-family:inherit;color:inherit}#hrdEkran input,#hrdEkran textarea{font:inherit;font-size:16px;color:var(--yazi);background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;box-sizing:border-box}'
+'.hrUst{padding:calc(8px + env(safe-area-inset-top)) 12px 10px;background:var(--kart)}.hrB{display:flex;gap:8px;align-items:center}.hrB>div{flex:1;min-width:0}.hrB b{font-size:18px;display:block}.hrB small{display:block;color:var(--soluk);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.hrSek{display:flex;gap:4px;padding:4px;margin-top:10px;border:1px solid var(--cizgi);border-radius:14px}.hrSek button{flex:1 1 0;min-width:0;min-height:42px;border:0;border-radius:10px;background:none;font:600 15px var(--font-baslik)}#hrdEkran .hrSek button.on,#hrPdfE .hrSek button.on{background:var(--grad,var(--lazer));color:#fff}'
+'#hrAra{width:100%;margin-top:10px;padding:10px 12px}#hrG{flex:1;overflow-y:auto;overflow-x:hidden;padding:12px}'
+'.hrK{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;margin-bottom:10px;overflow:hidden}.hrK>.h{display:flex;align-items:center;gap:8px;width:100%;min-height:50px;padding:8px 14px;border:0;background:none;text-align:left;font:600 16px var(--font-baslik)}.hrK>.h span{flex:1;min-width:0}.hrK>.h i{font-style:normal;font-size:13px;color:var(--lazer);font-weight:700}.hrK>.h svg{color:var(--soluk);transition:transform .15s}.hrK.ac>.h svg{transform:rotate(180deg)}'
+'.hrS{border-top:1px solid var(--cizgi);padding:8px 8px 8px 14px}.hrS .r{display:flex;align-items:center;gap:8px}.hrS .a{flex:1;min-width:0;font-size:15px;line-height:1.25;overflow-wrap:anywhere}.hrS.v .a{font-weight:600}'
+'.hrM{display:flex;align-items:center;flex:none}.hrM button{width:38px;height:42px;border:0;background:none;font-size:21px;line-height:1;padding:0;color:var(--lazer)!important}.hrM input{width:56px;height:42px;padding:0 2px;text-align:center;font-weight:600!important}#hrdEkran .hrM .br{width:50px;font-size:13px;color:var(--soluk)!important}'
+'.hrC{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}#hrdEkran .hrC button{min-width:46px;min-height:36px;padding:4px 10px;border:1px solid var(--cizgi);border-radius:10px;background:none;font-size:14px}#hrdEkran .hrC button.on{border-color:var(--lazer);box-shadow:inset 0 0 0 1px var(--lazer);font-weight:700}.hrC button em{font-style:normal;color:var(--lazer);font-weight:700;margin-left:5px}'
+'.hrX{flex:none;width:34px;height:42px;border:0;background:none;padding:0;color:var(--soluk)!important}.hrN{flex:none;width:22px;color:var(--soluk);font-size:14px}'
+'.hrL{padding-left:22px}'
+'.hrFb{font-size:13px;color:var(--soluk);margin:0 2px 6px;text-align:left}#hrPdfE .hrSek button{color:var(--yazi)}'
+'#hrBol{margin:10px 0 0}#hrBol:empty{display:none}#hrBol small{display:inline;font-size:12px;font-weight:400}#hrdEkran #hrIlv{color:var(--lazer);font-weight:700;border-style:dashed}.hrBl{display:flex;align-items:center;padding-right:8px}.hrBl .o{flex:1;min-width:0;border:0;background:none;text-align:left;padding:10px 8px 10px 14px;font:inherit}.hrBl .o b{font-size:16px}.hrBl .o small{display:block;color:var(--soluk);font-size:13px;margin-top:2px}.hrK.hrAk{border-color:var(--lazer)}.hrQ{flex:none;font-size:15px;padding-right:6px}.hrO{font-size:12px;color:var(--soluk);margin-top:2px}'
+'#hrAdi{display:block;max-width:100%;border:0;background:none;padding:2px 0;text-align:left;font:600 19px var(--font-baslik);overflow-wrap:anywhere}#hrAdi svg{margin-left:7px;color:var(--soluk)}.hrKy{display:flex;align-items:center;padding-right:8px}.hrKy .o{flex:1;min-width:0;border:0;background:none;text-align:left;padding:12px 8px 12px 14px;font:inherit}.hrKy .o b{display:block;font-size:17px;overflow-wrap:anywhere}.hrKy .o small{display:block;color:var(--soluk);font-size:13px;margin-top:3px}'
+'#hrdEkran .btn.ana,#hrPdfE .btn.ana{color:#fff}#hrdEkran .hrS button.a{border:0;background:none;padding:6px 0;text-align:left;font-family:inherit}.hrS .a svg{display:inline-block;vertical-align:-1px;margin-left:6px;color:var(--soluk)}#hrdEkran .hrM.sec input{border-color:var(--lazer);box-shadow:0 0 0 2px var(--lazer)}.hrM input{outline:none}'
+'#hrTus{background:var(--kart);border-top:1px solid var(--cizgi);padding:6px 10px calc(8px + env(safe-area-inset-bottom))}#hrdEkran.tus .hrF,#hrdEkran.ara .hrF{display:none}.hrTa{display:flex;align-items:center;gap:8px;margin-bottom:6px}.hrTa span{flex:1;min-width:0;font-size:13px;color:var(--soluk);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrTa .btn{min-height:34px;padding:4px 14px}'
+'.hrT{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.hrT button{height:44px;min-width:0;padding:0;border:1px solid var(--cizgi);border-radius:10px;background:none;color:var(--yazi);font:600 19px var(--font-sayi)}.hrT button:active{background:var(--cizgi)}#hrdEkran .hrT .il,#hrYeniE .hrT .il{grid-column:span 2;background:var(--grad,var(--lazer));border-color:transparent;color:#fff;font-size:16px}#hrYeniE .hrT{margin-bottom:12px}#hrYeniE #hyN{cursor:pointer}'
+'.hrA label{display:block;font-size:13px;color:var(--soluk);margin:0 2px 4px}.hrA input,.hrA textarea{width:100%;padding:10px 12px;margin-bottom:12px}'
+'.hrF{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--kart);border-top:1px solid var(--cizgi)}.hrF .btn{flex:1;min-height:48px;min-width:0}'
+'.gIzg.gDort .gTile.gGenis{grid-column:1/-1}.gIzg.gDort .gGenis .gAna{flex-direction:row;align-items:center;gap:12px;min-height:52px}.gIzg.gDort .gGenis .gMt{flex:1}';document.head.appendChild(s)}
var KALEM='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3"/></svg>';
function adD(id){return '<button type="button" class="a" data-ad="'+kapiQ(id)+'" aria-label="'+kapiQ(bil(id)[0])+' adını düzenle">'+kapiQ(bil(id)[0])+''+KALEM+'</button>'}
function mik(id){return '<div class="hrM" data-id="'+kapiQ(id)+'"><button type="button" data-m="-1" aria-label="Azalt">−</button><input readonly inputmode="none" autocomplete="off" aria-label="'+kapiQ(bil(id)[0])+' miktar" value="'+yz(D().q[id])+'"><button type="button" data-m="1" aria-label="Artır">+</button><button type="button" class="br" data-br="1" aria-label="Birimi değiştir">'+birim(id)+'</button></div>'}
/* ilave yazılırken aynı kalemin önceki bölümlerdeki toplamı */
function once(id){var h=Y(),a=h.s||0,n=0;if(!a)return '';bol(h).slice(0,a).forEach(function(p){n+=p.q&&p.q[id]||0});return n?'<div class="hrO">Önceki listede '+yz(Math.round(n*100)/100)+' var</div>':''}
function satir(k,q){var h=D(),id=k[0],v=k[3];if(!v)return '<div class="hrS'+(h.q[id]?' v':'')+'"><div class="r">'+adD(id)+mik(id)+'</div>'+once(id)+'</div>';
  var s=CIP[id]||v.filter(function(x){return h.q[id+'.'+x]})[0]||(v.indexOf('50')>=0?'50':v.indexOf('224')>=0?'224':v.indexOf('12')>=0?'12':v[0]);if(q){var t=v.filter(function(x){return uyar(tumAd(id+'.'+x),q)});if(t.length&&t.indexOf(s)<0)s=t[0]}CIP[id]=s;
  return '<div class="hrS'+(v.some(function(x){return h.q[id+'.'+x]})?' v':'')+'"><div class="r">'+adD(id+'.'+s)+mik(id+'.'+s)+'</div>'+once(id+'.'+s)+'<div class="hrC">'+v.map(function(x){var n=h.q[id+'.'+x];return '<button type="button" data-c="'+id+'" data-v="'+x+'" class="'+(x===s?'on':'')+'">'+x+(n?'<em>·'+yz(n)+'</em>':'')+'</button>'}).join('')+'</div></div>'}
function gruplar(){return KAT.concat([['Kendi kalemlerim',oz().map(function(o){return [o.id,o.ad,o.br,null,1]})]])}
function kayitH(){var L=kayitlar(),s=sirali();if(ARA)s=s.filter(function(k){return uyar(adi(L[k]),ARA)});
  return s.length?s.map(function(k){var h=L[k],n=say(h),d=new Date(h.t||0);return '<div class="hrK hrKy"><button type="button" class="o" data-ac="'+kapiQ(k)+'"><b>'+kapiQ(adi(h))+'</b><small>'+(n?n+' kalem':'Boş')+(bol(h).length>1?' · '+(bol(h).length-1)+' ilave':'')+' · '+d.toLocaleDateString('tr-TR')+' '+d.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})+'</small></button><button type="button" class="hrX" data-ks="'+kapiQ(k)+'" aria-label="'+kapiQ(adi(h))+' listesini sil">'+CIs('kapat')+'</button></div>'}).join('')
   :'<div class="not" style="text-align:center;padding:40px 20px;font-size:14px;line-height:1.5">'+(ARA?'Bu adla kayıtlı liste yok.':'Kayıtlı liste yok.<br>Aşağıdan müşteri adıyla yeni liste aç.')+'</div>'}
function govde(){if(SEC==='kayit')return kayitH();var h=D(),t='';
  if(SEC==='liste'){var Z=Y(),B=bol(Z),a=Z.s||0,cok=B.length>1,L=liste(),top=say(Z);
    B.forEach(function(p,pi){var l=liste(p),ac=pi===a;if(!cok&&!l.length)return;
      t+='<div class="hrK'+(cok&&ac?' hrAk':'')+'">'+(cok?'<div class="hrBl"><button type="button" class="o" data-bl="'+pi+'"><b>'+bolAd(pi)+'</b><small>'+(pi?gun(p.t)+' · ':'')+(l.length?l.length+' kalem':'Boş')+'</small></button>'+(pi?'<button type="button" class="hrX" data-bs="'+pi+'" aria-label="'+bolAd(pi)+' sil">'+CIs('kapat')+'</button>':'')+'</div>':'')
       +l.map(function(id,i){var ilk=!cok&&!i?' style="border-top:0"':'';return ac?'<div class="hrS"'+ilk+'><div class="r"><span class="hrN">'+(i+1)+'</span>'+adD(id)+'<button type="button" class="hrX" data-x="'+kapiQ(id)+'" aria-label="Listeden çıkar">'+CIs('kapat')+'</button></div><div class="hrL">'+mik(id)+'</div></div>'
         :'<div class="hrS"><div class="r"><span class="hrN">'+(i+1)+'</span><div class="a">'+kapiQ(bil(id)[0])+'</div><b class="hrQ">'+yz(p.q[id])+' '+birim(id,p)+'</b></div></div>'}).join('')+'</div>'});
    if(!top&&!cok)t='<div class="not" style="text-align:center;padding:34px 20px;font-size:14px;line-height:1.5">Liste boş.<br>Kalemler bölümünde adet ya da metre girilen satırlar buraya gelir.</div>';
    t+='<div class="hrA"><label for="hrNot">Notlar ekle</label><textarea id="hrNot" rows="2">'+kapiQ(Z.not||'')+'</textarea></div>'+(L.length?'<button type="button" class="btn" id="hrBos" style="width:100%">'+(cok?bolAd(a)+' bölümünü boşalt':'Listeyi boşalt')+'</button>':'');
    return t}
  gruplar().forEach(function(g,gi){var l=ARA?g[1].filter(function(k){return k[3]?k[3].some(function(v){return uyar(tumAd(k[0]+'.'+v),ARA)}):uyar(tumAd(k[0]),ARA)}):g[1];if(!l.length)return;
    var n=0;g[1].forEach(function(k){(k[3]||[0]).forEach(function(v){if(h.q[v?k[0]+'.'+v:k[0]])n++})});var ac=ARA||ACIK===gi;
    t+='<div class="hrK'+(ac?' ac':'')+'"><button type="button" class="h" data-g="'+gi+'" aria-expanded="'+!!ac+'"><span>'+g[0]+'</span><i>'+(n?n+' kalem':'')+'</i>'+SVG('<path d="M6 9l6 6 6-6"/>')+'</button>'+(ac?l.map(function(k){return k[4]?satir(k).replace('</div></div>','</div><button type="button" class="hrX" data-os="'+k[0]+'" aria-label="Kalemi sil">'+CIs('kapat')+'</button></div>'):satir(k,ARA)}).join(''):'')+'</div>'});
  return t||'<div class="not" style="text-align:center;padding:40px 20px;font-size:14px;line-height:1.5">Bu adla kalem yok.<br>Aşağıdan kendi kalemini ekleyebilirsin.</div>'}
function bolCiz(){var ky=SEC==='kayit',h=Y(),bl=bol(h);$('hrBol').innerHTML=ky||!say(h)&&bl.length<2?'':(bl.length>1?bl.map(function(p,i){return '<button type="button" data-bl="'+i+'" class="'+(i===(h.s||0)?'on':'')+'">'+bolAd(i)+(i?' <small>'+gun(p.t).replace(/\.\d{4}$/,'')+'</small>':'')+'</button>'}).join(''):'')+'<button type="button" id="hrIlv">+ İlave</button>';}
function sayac(){var n=say(Y()),e=$('hrSay');if(e)e.textContent=n;if(n&&SEC!=='kayit'&&$('hrBol')&&!$('hrIlv'))bolCiz();return n}
function ciz(bas){var e=$('hrdEkran');if(!e)return;if(!D())SEC='kayit';var g=$('hrG');if(g&&!bas)SR=g.scrollTop;
  e.querySelectorAll('.hrSek button').forEach(function(b){b.classList.toggle('on',b.dataset.s===SEC);b.setAttribute('aria-selected',b.dataset.s===SEC)});
  var ky=SEC==='kayit',h=Y(),bl=bol(h);bolCiz();$('hrAra').style.display=SEC==='kalem'||ky&&(ARA||sirali().length>5)?'':'none';$('hrAra').placeholder=ky?'Müşteri ara':'Kalem ara';e.querySelector('.hrSek').style.display=ky?'none':'';
  $('hrBas').innerHTML=ky?'<b>Hırdavat Listesi</b><small>Kayıtlı listeler</small>':'<small>Hırdavat listesi · müşteri</small><button type="button" id="hrAdi" aria-label="Müşteri adını düzenle">'+kapiQ(adi(h))+KALEM+'</button>';$('hrX').setAttribute('aria-label',ky?'Kapat':'Kayıtlı listelere dön');
  $('hrYeni').textContent=ky?'+ Yeni liste':'+ Kendi kalemim';$('hrYeni').classList.toggle('ana',ky);$('hrPdf').style.display=ky?'none':'';g.innerHTML=govde();g.scrollTop=bas?0:SR;sayac();TBAS=true;tusCiz()}
function ac(sek){stil();var e=$('hrdEkran');if(e)e.remove();SEC=sek||'kayit';if(ACIK===null)ACIK=0;ARA='';TID=null;
  e=document.createElement('div');e.id='hrdEkran';
  e.innerHTML='<div class="hrUst"><div class="hrB"><div id="hrBas"></div><button type="button" class="btn kucuk" id="hrX" aria-label="Kapat">'+CIs('kapat')+'</button></div><div role="tablist" class="hrSek"><button type="button" role="tab" data-s="kalem">Kalemler</button><button type="button" role="tab" data-s="liste">Listem <span id="hrSay"></span></button></div><div class="hrC" id="hrBol"></div><input id="hrAra" type="search" autocomplete="off" placeholder="Kalem ara"></div><div id="hrG"></div><div class="hrF"><button type="button" class="btn" id="hrYeni">+ Kendi kalemim</button><button type="button" class="btn ana" id="hrPdf">PDF al</button></div>';
  document.body.appendChild(e);ciz(1);if(SEC==='kayit'&&!sirali().length)musteri();
  e.addEventListener('input',function(ev){var t=ev.target;
    if(t.id==='hrAra'){ARA=t.value.trim();ciz(1)}
    else if(t.id==='hrNot'){Y().not=t.value;yazik()}});
  e.addEventListener('focusin',function(ev){var i=ev.target.id;if(/^(hrAra|hrNot)$/.test(i)){tusKapat();e.classList.toggle('ara',i==='hrAra')}});
  e.addEventListener('focusout',function(ev){if(ev.target.id==='hrAra')e.classList.remove('ara')});
  e.addEventListener('click',function(ev){var kt=ev.target.tagName==='INPUT'&&ev.target.closest('.hrM');if(kt){tusAc(kt.dataset.id);return}var b=ev.target.closest('button');if(!b)return;if(b.dataset.t){tus(b.dataset.t);return}if(b.dataset.ad){adDuz(b.dataset.ad);return}var v=b.dataset,m=b.closest('.hrM');
    if(m&&v.m){var n=Math.max(0,(D().q[m.dataset.id]||0)+ +v.m);n=Math.round(n*100)/100;koy(m.dataset.id,n);m.querySelector('input').value=yz(n);sayac();guncel(m);if(TID===m.dataset.id)TBAS=true;return}
    if(m&&v.br){var id=m.dataset.id,y=BR[(BR.indexOf(birim(id))+1)%BR.length];D().b[id]=y;b.textContent=y;yazik();return}
    if(v.s){SEC=v.s;ciz(1);return}
    if(v.g){ACIK=ACIK===+v.g?-1:+v.g;ciz();return}
    if(v.c){CIP[v.c]=v.v;if(ARA){var q=ARA;if(!uyar(tumAd(v.c+'.'+v.v),q)){ARA='';$('hrAra').value='';KAT.forEach(function(g,i){if(g[1].some(function(k){return k[0]===v.c}))ACIK=i})}}ciz();return}
    if(v.x){koy(v.x,0);ciz();return}
    if(v.os){if(confirm('Bu kalem hazır listeden silinsin mi?')){DB.hrdOz=oz().filter(function(o){return o.id!==v.os});koy(v.os,0);ciz()}return}
    if(v.ac){listeAc(v.ac);return}
    if(v.bl){bolSec(+v.bl);return}
    if(v.bs){if(confirm(bolAd(+v.bs)+' silinsin mi?'))bolSil(+v.bs);return}
    if(b.id==='hrIlv'){tusKapat();if(ilave()){ciz(1);toast(bolAd(Y().s)+' · yeni istenenleri girin')}return}
    if(v.ks){if(confirm(adi(DB.hrdL[v.ks])+' hırdavat listesi silinsin mi?')){delete DB.hrdL[v.ks];if(DB.hrdA===v.ks)DB.hrdA=null;depoYaz();yedekPlanla();ciz()}return}
    if(b.id==='hrAdi'){musteri(1);return}
    if(b.id==='hrX'){if(SEC==='kayit')kapat();else listelere();return}
    if(b.id==='hrYeni'){if(SEC==='kayit')musteri();else yeni();return}
    if(b.id==='hrPdf'){pdf();return}
    if(b.id==='hrBos'&&confirm((bol(Y()).length>1?bolAd(Y().s||0)+' bölümündeki':'Listedeki')+' bütün miktarlar silinsin mi?')){var h=D();h.q={};h.b={};yazik();ciz(1)}})}
/* miktar yazılırken ekranı baştan çizmeden rozetleri tazeler (klavye kapanmasın) */
function guncel(m){var s=m.closest('.hrS'),h=D(),k=m.closest('.hrK');if(SEC!=='kalem'){return}
  s.querySelectorAll('.hrC button').forEach(function(b){var n=h.q[b.dataset.c+'.'+b.dataset.v];b.innerHTML=b.dataset.v+(n?'<em>·'+yz(n)+'</em>':'')});
  s.classList.toggle('v',!!(h.q[m.dataset.id]||s.querySelector('.hrC em')));
  var g=gruplar()[+k.querySelector('.h').dataset.g],n=0;g[1].forEach(function(x){(x[3]||[0]).forEach(function(v){if(h.q[v?x[0]+'.'+v:x[0]])n++})});k.querySelector('.h i').textContent=n?n+' kalem':''}
/* kendi sayı tuşlarımız: telefon klavyesi açılmaz. TID = miktarı yazılan kalem, TBAS = ilk basış eskisini siler */
var TID=null,TBAS=true;
function tusH(son){return '<div class="hrT">'+['1','2','3','4','5','6','⌫','7','8','9','0',','].map(function(k){return '<button type="button" data-t="'+k+'"'+(k==='⌫'?' aria-label="Sil"':'')+'>'+k+'</button>'}).join('')+'<button type="button" class="il" data-t="ileri">'+son+'</button></div>'}
function tusYaz(s,k,bas){if(k==='⌫')return bas?'':s.slice(0,-1);if(bas)s='';if(k===',')return s.indexOf(',')>=0?s:(s||'0')+',';s=s==='0'?k:s+k;return /^\d{0,5}(,\d{0,2})?$/.test(s)?s:s.slice(0,-1)}
function mBul(){var b=null;if(TID)document.querySelectorAll('#hrG .hrM').forEach(function(m){if(m.dataset.id===TID)b=m});return b}
function tusAc(id){TID=id;TBAS=true;tusCiz()}
function tusKapat(){if(!TID)return false;var m=mBul();if(m)m.querySelector('input').value=yz(D().q[TID]);TID=null;tusCiz();return true}
function tusCiz(){var e=$('hrdEkran'),u=$('hrTus'),m=mBul();if(!e)return;if(!m)TID=null;e.classList.toggle('tus',!!TID);
  e.querySelectorAll('.hrM.sec').forEach(function(x){if(x!==m)x.classList.remove('sec')});if(!TID){if(u)u.remove();return}
  if(!u){u=document.createElement('div');u.id='hrTus';u.innerHTML='<div class="hrTa"><span></span><button type="button" class="btn kucuk" data-t="tamam">Tamam</button></div>'+tusH('İleri');e.appendChild(u)}
  u.querySelector('span').textContent=bil(TID)[0];m.classList.add('sec');m.closest('.hrS').scrollIntoView({block:'nearest'})}
function tus(k){var m=mBul();if(!m)return tusKapat();if(k==='tamam')return tusKapat();
  if(k==='ileri'){var l=[].slice.call(document.querySelectorAll('#hrG .hrM')),y=l[l.indexOf(m)+1];tusKapat();if(y)tusAc(y.dataset.id);return}
  var i=m.querySelector('input');i.value=tusYaz(i.value,k,TBAS);TBAS=false;koy(TID,sayi(i.value));sayac();guncel(m)}
document.addEventListener('keydown',function(ev){if(!TID||!$('hrdEkran')||$('hrYeniE')||/^(hrAra|hrNot)$/.test(ev.target.id||''))return;var k=ev.key==='Backspace'?'⌫':ev.key==='.'?',':ev.key==='Enter'?'ileri':ev.key;if(/^([0-9,⌫]|ileri)$/.test(k)){ev.preventDefault();tus(k)}});
function bolSil(i){var h=Y();if(!i||!bol(h)[i])return;h.ek=bol(h).slice(1);h.ek.splice(i-1,1);if((h.s||0)>=i)h.s=Math.max(0,(h.s||0)-1);CIP={};yazik();depoYaz();ciz()}
function listelere(){tusKapat();SR=SEC==='kalem'?$('hrG').scrollTop:SR;SEC='kayit';ARA='';$('hrAra').value='';depoYaz();ciz(1)}
/* müşteri adı: duz=1 açık listenin adını değiştirir, yoksa yeni liste açar */
function musteri(duzle){tusKapat();var h=duzle&&Y(),o=document.createElement('div');o.className='cks ac';o.id='hrYeniE';o.style.zIndex=9000;o.setAttribute('role','dialog');
  o.innerHTML='<div class="kt"><h3>'+(h?'Müşteri adı':'Yeni hırdavat listesi')+'</h3><div class="hrA"><input id="hyAd" type="text" autocomplete="off" enterkeyhint="done" placeholder="Müşteri adı" aria-label="Müşteri adı" style="font-size:16px;box-sizing:border-box" value="'+(h?kapiQ(adi(h)):'')+'"></div><div class="hrC" id="hyM" style="margin:0 0 14px;max-height:92px;overflow-y:auto"></div><div style="display:flex;gap:8px"><button type="button" class="btn" data-v="1" style="flex:1">Vazgeç</button><button type="button" class="btn ana" data-k="1" style="flex:1">'+(h?'Kaydet':'Başla')+'</button></div></div>';
  var i=o.querySelector('#hyAd'),M=Object.keys(DB.d).map(function(k){return DB.d[k]}).sort(function(a,b){return (b.t||0)-(a.t||0)}).map(function(f){return String(f.ad||'').trim()}).filter(function(a,n,l){return a&&a!=='Yeni müşteri'&&l.indexOf(a)===n});
  function oner(){var q=i.value.trim(),l=M.filter(function(a){return a!==q&&(!q||h&&q===adi(h)||uyar(a,q))}).slice(0,6);o.querySelector('#hyM').innerHTML=l.map(function(a){return '<button type="button" class="btn kucuk" data-m="'+kapiQ(a)+'">'+kapiQ(a)+'</button>'}).join('')}
  function kay(){var ad=i.value.trim();if(!ad){toast('Müşteri adını yazın');i.focus();return}o.remove();if(h){h.is=ad;yazik();depoYaz();ciz()}else{listeKur(ad);SEC='kalem';ARA='';$('hrAra').value='';ciz(1)}}
  o.onclick=function(ev){var b=ev.target.closest('button');if(ev.target===o||b&&b.dataset.v){o.remove();return}if(!b)return;if(b.dataset.m){i.value=b.dataset.m;oner();return}if(b.dataset.k)kay()};
  i.oninput=oner;i.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();kay()}};oner();document.body.appendChild(o);i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(x){}}
function kapat(){var e=$('hrdEkran');if(!e)return;TID=null;SR=SEC==='kalem'?$('hrG').scrollTop:SR;e.remove();depoYaz();render()}
function ekleOz(ad,n,br){ad=String(ad).trim();ad=ad.charAt(0).toLocaleUpperCase('tr-TR')+ad.slice(1);var o=oz().filter(function(x){return duz(x.ad)===duz(ad)})[0];if(!o){o={id:'o'+Date.now().toString(36),ad:ad,br:br||'adet'};oz().push(o)}if(n>0)koy(o.id,n);if(br&&br!==o.br)D().b[o.id]=br;yazik();return o}
function adDuz(id){tusKapat();var k=bil(id);if(!k)return;var o=document.createElement('div'),p=id.split('.'),de=K[id]&&K[id][0]!==k[0];o.className='cks ac';o.id='hrYeniE';o.style.zIndex=9000;o.setAttribute('role','dialog');
  o.innerHTML='<div class="kt"><h3>Kalem adı</h3><div class="hrA"><input id="hyAd" type="text" autocomplete="off" enterkeyhint="done" aria-label="Kalem adı" style="font-size:16px;box-sizing:border-box" value="'+kapiQ(k[0])+'"></div>'+(p[1]?'<div class="not" style="font-size:13px;margin:-4px 2px 12px">Adda '+p[1]+' kalırsa bütün ölçülerin adı birlikte değişir.</div>':'')+(de?'<button type="button" class="btn" data-ilk="1" style="width:100%;margin-bottom:8px">İlk adına dön</button>':'')+'<div style="display:flex;gap:8px"><button type="button" class="btn" data-v="1" style="flex:1">Vazgeç</button><button type="button" class="btn ana" data-k="1" style="flex:1">Kaydet</button></div></div>';
  function kay(){var ad=$('hyAd').value.trim();if(!ad){toast('Kalem adını yazın');return}o.remove();if(ad!==k[0]){adKoy(id,ad);ciz();toast('Ad değişti: '+bil(id)[0])}}
  o.onclick=function(ev){var t=ev.target.closest('button');if(ev.target===o||t&&t.dataset.v){o.remove();return}if(!t)return;if(t.dataset.ilk){adKoy(id,'');o.remove();ciz();toast(bil(id)[0]);return}if(t.dataset.k)kay()};
  document.body.appendChild(o);var i=$('hyAd');i.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();kay()}};i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(x){}}
function yeni(){tusKapat();var o=document.createElement('div'),b='adet';o.className='cks ac';o.id='hrYeniE';o.style.zIndex=9000;o.setAttribute('role','dialog');
  o.innerHTML='<div class="kt"><h3>Kendi kalemim</h3><div class="hrA"><label for="hyAd">Malzeme adı</label><input id="hyAd" type="text" autocomplete="off" enterkeyhint="next" style="font-size:16px;box-sizing:border-box" value="'+kapiQ(ARA)+'"><label for="hyN">Miktar</label><input id="hyN" readonly inputmode="none" autocomplete="off" style="font-size:16px;box-sizing:border-box"></div><div id="hyT" style="display:none">'+tusH('Ekle')+'</div><div class="hrC" style="margin:0 0 14px">'+BR.map(function(x){return '<button type="button" class="btn kucuk'+(x==='adet'?' ana':'')+'" data-b="'+x+'">'+x+'</button>'}).join('')+'</div><div style="display:flex;gap:8px"><button type="button" class="btn" data-v="1" style="flex:1">Vazgeç</button><button type="button" class="btn ana" data-k="1" style="flex:1">Ekle</button></div></div>';
  o.onclick=function(ev){var t=ev.target.closest('button');if(ev.target===o||t&&t.dataset.v){o.remove();return}if(!t)return;
    if(t.dataset.b){b=t.dataset.b;o.querySelectorAll('[data-b]').forEach(function(x){x.classList.toggle('ana',x===t)});return}
    if(t.dataset.t&&t.dataset.t!=='ileri'){var hn=$('hyN');hn.value=tusYaz(hn.value,t.dataset.t,false);return}
    if(t.dataset.k||t.dataset.t){var ad=$('hyAd').value.trim();if(!ad){toast('Malzeme adını yazın');$('hyAd').focus();return}ekleOz(ad,sayi($('hyN').value),b);o.remove();ARA='';$('hrAra').value='';ACIK=KAT.length;ciz(SEC==='kalem'?0:1);toast(ad+' eklendi')}};
  document.body.appendChild(o);$('hyN').onfocus=function(){$('hyT').style.display=''};$('hyAd').onfocus=function(){$('hyT').style.display='none'};$('hyAd').onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();$('hyN').focus()}};$('hyAd').focus()}
/* ne basılacağını sorar: hepsi tek liste / bölüm bölüm ya da yalnız biri; firma başlığı her açılışta "Görünsün" ile başlar */
var FIRMA=true;
function pdf(firmasiz){FIRMA=firmasiz!==1;var h=Y();if(!h){ac();return}tusKapat();var l=bol(h).map(function(p,i){return i}).filter(function(i){return sayB(bol(h)[i])});if(!l.length){toast('Önce adet ya da metre girin');return}
  var M=l.length>1?[['Hepsi · tek liste',function(){pdfYap(l,1)}],['Hepsi · ilaveler ayrı',function(){pdfYap(l)}]]:[];l.slice().reverse().forEach(function(i){M.push(['Yalnız '+(i?bolAd(i)+' · '+gun(bol(h)[i].t):'ilk liste'),function(){pdfYap([i])}])});if(bol(h).length<2)M=[['PDF yap',function(){pdfYap(l)}]];
  var o=document.createElement('div');o.className='cks ac';o.id='hrPdfE';o.style.zIndex=9000;o.setAttribute('role','dialog');
  o.innerHTML='<div class="kt"><h3>PDF al</h3><div class="hrFb">Firma adı ve logo</div><div class="hrSek" style="margin:0 0 14px"><button type="button" data-f="1">Görünsün</button><button type="button" data-f="0">Görünmesin</button></div><div style="display:flex;flex-direction:column;gap:8px">'+M.map(function(a,i){return '<button type="button" class="btn'+(i?'':' ana')+'" data-i="'+i+'">'+kapiQ(a[0])+'</button>'}).join('')+'<button type="button" class="btn" data-v="1" style="margin-top:4px">Vazgeç</button></div></div>';
  function isaret(){o.querySelectorAll('[data-f]').forEach(function(b){var a=(b.dataset.f==='1')===FIRMA;b.classList.toggle('on',a);b.setAttribute('aria-pressed',a)})}
  o.onclick=function(ev){var b=ev.target.closest('button');if(ev.target===o||b&&b.dataset.v){o.remove();return}if(!b)return;if(b.dataset.f){FIRMA=b.dataset.f==='1';isaret();return}o.remove();M[+b.dataset.i][1]()};
  isaret();document.body.appendChild(o)}
/* bölümleri tek listede toplar: aynı kalem ve aynı birim tek satır olur; birimi farklıysa ayrı satır kalır */
function topla(B){var R=[],v={};SIRA.concat(oz().map(function(o){return o.id})).concat([].concat.apply([],B.map(function(p){return Object.keys(p.q||{})}))).filter(function(i,n,a){return a.indexOf(i)===n}).forEach(function(id){B.forEach(function(p){var n=p.q&&p.q[id];if(!(n>0)||!bil(id))return;var b=birim(id,p),k=id+'|'+b;if(!v[k]){v[k]={id:id,p:{q:{},b:{}},bas:-1};v[k].p.q[id]=0;v[k].p.b[id]=b;R.push(v[k])}v[k].p.q[id]=Math.round((v[k].p.q[id]+n)*100)/100})});return R}
async function pdfYap(sec,birles){var firma=FIRMA;var h=Y(),B=bol(h),L=[],bas1=B.length>1,tek=sec.length===1&&sec[0]?bolAd(sec[0]):'';sec.forEach(function(i){liste(B[i]).forEach(function(id,k){L.push({id:id,p:B[i],bas:bas1&&!tek&&!k?i:-1})})});if(birles)L=topla(sec.map(function(i){return B[i]}));
  await logoHazir();try{await document.fonts.load('400 24px "IBM Plex Sans"');await document.fonts.load('700 24px "IBM Plex Sans"')}catch(x){}
  var W=1240,H=1754,M=80,G=W-2*M,F='"IBM Plex Sans",sans-serif',say=[],c,g,y,is=adi(h),KO=[M,M+70,M+720,M+860,M+970,W-M];
  function sar(t,w){var l=[],s='';String(t).split(/\s+/).forEach(function(k){var d=s?s+' '+k:k;if(s&&g.measureText(d).width>w){l.push(s);s=k}else s=d});l.push(s);return l}
  function yaz(t,x,yy,f,r,hz,w){g.font=f;g.fillStyle=r||'#111';g.textAlign=hz||'left';g.fillText(t,x,yy,w);g.textAlign='left'}
  function bas(){g.fillStyle='#e9e9ec';g.fillRect(M,y,G,46);['No','Malzeme Adı / Açıklama','Miktar','Birim','Kontrol'].forEach(function(t,i){var o=i!==1;yaz(t,o?(KO[i]+KO[i+1])/2:KO[i]+14,y+12,'700 21px '+F,'#111',o?'center':'left')});cer(46)}
  function cer(b){g.strokeStyle='#8d8d95';g.lineWidth=1.5;g.strokeRect(M,y,G,b);for(var i=1;i<5;i++){g.beginPath();g.moveTo(KO[i],y);g.lineTo(KO[i],y+b);g.stroke()}y+=b}
  function sayfa(){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.textBaseline='top';say.push(c);
    y=firma?firmaAntet(g,M,W)+14:70;yaz('HIRDAVAT MALZEME LİSTESİ'+(tek?' · '+tek.toLocaleUpperCase('tr-TR'):''),M,y,'700 34px '+F);y+=54;
    if(is)yaz('Müşteri: '+is,M,y,'700 24px '+F,'#111','left',G*.55);yaz('Tarih: '+new Date().toLocaleDateString('tr-TR')+'   |   Toplam Kalem: '+L.length,W-M,y,'400 22px '+F,'#333','right');y+=46;bas()}
  sayfa();
  L.forEach(function(z,i){var id=z.id;if(z.bas>=0){if(y+100>H-110)sayfa();g.fillStyle='#dfe3ea';g.fillRect(M,y,G,44);g.strokeStyle='#8d8d95';g.lineWidth=1.5;g.strokeRect(M,y,G,44);yaz(z.bas?'İLAVE '+z.bas+'  ·  '+gun(z.p.t):'İLK LİSTE',M+14,y+11,'700 22px '+F);y+=44}g.font='400 23px '+F;var s=sar(bil(id)[0],KO[2]-KO[1]-28),b=Math.max(46,s.length*30+18);if(y+b>H-110)sayfa();
    if(i%2){g.fillStyle='#f7f7f9';g.fillRect(M,y,G,b)}var o=y+(b-26)/2;
    yaz(String(i+1),(KO[0]+KO[1])/2,o,'400 22px '+F,'#444','center');s.forEach(function(t,k){yaz(t,KO[1]+14,y+(b-s.length*30)/2+2+k*30,'400 23px '+F)});
    yaz(yz(z.p.q[id]),(KO[2]+KO[3])/2,o,'700 23px '+F,'#111','center');yaz(birim(id,z.p),(KO[3]+KO[4])/2,o,'400 22px '+F,'#111','center');
    g.strokeStyle='#555';g.lineWidth=2;g.strokeRect((KO[4]+KO[5])/2-12,y+b/2-12,24,24);cer(b)});
  g.font='400 22px '+F;var nt=String(h.not||'').trim(),ns=[];if(nt)nt.split('\n').forEach(function(p){ns=ns.concat(sar(p,G))});
  if(y+90+(ns.length+1)*30>H-110){sayfa();y-=46;g.fillStyle='#fff';g.fillRect(M-2,y-2,G+4,50)}
  y+=30;if(ns.length){yaz('Notlar',M,y,'700 22px '+F);y+=34;ns.forEach(function(t){if(y>H-150){sayfa();y-=46;g.fillStyle='#fff';g.fillRect(M-2,y-2,G+4,50)}yaz(t,M,y,'400 22px '+F);y+=30});y+=16}
  yaz((ns.length?'':'Notlar / ')+'Teslim Alan: ..............................................................',M,y+10,'400 22px '+F,'#333');
  say.forEach(function(q,i){var a=q.getContext('2d');a.font='400 18px '+F;a.fillStyle='#777';a.textAlign='right';a.fillText((i+1)+' / '+say.length,W-M,H-60)});
  pdfGoster(say.map(function(q){return q.toDataURL('image/jpeg',.92)}),adTemiz(is+' Hırdavat'+(tek?' '+tek:'')))}
/* sesli: “raf pimi adını vantuzlu pim yap”, “raf pimi 40 adet”, “kulp 224 12 adet”, “led şerit 6 metre”, “raf pimi sil” */
function bul(q){var t=SIRA.concat(oz().map(function(o){return o.id})),a=t.filter(function(i){return uyar(bil(i)[0],q)});if(!a.length)a=t.filter(function(i){return uyar(tumAd(i),q)});a.sort(function(x,z){return duz(bil(x)[0]).length-duz(bil(z)[0]).length});return a[0]}
function basHarf(t){return t.replace(/(^|\s)(\S)/g,function(a,b,c){return b+c.toLocaleUpperCase('tr-TR')})}
function ses(s){var u=$('hrdEkran'),m;if(/^hırdavat ilave(?: ekle)?$/.test(s))s='hırdavat ilave';
  if(m=s.match(/^yeni hırdavat(?: listesi)?(?: (?:aç|ekle|yap))?(?: (.+))?$/)){ac();if(m[1]){if($('hrYeniE'))$('hrYeniE').remove();listeKur(basHarf(m[1]));SEC='kalem';ciz(1);toast(adi(Y())+' listesi açıldı')}else if(!$('hrYeniE'))musteri();return true}
  if(m=s.match(/^(.+?) hırdavat (?:listesi|listesini)(?: aç| göster)?$/)){var L=kayitlar(),q=sirali().filter(function(k){return uyar(adi(L[k]),m[1])});if(!q.length)q=sirali().filter(function(k){return uyar(adi(L[k]),m[1].replace(/(?:'?n?[ıiuü]n)$/,''))});if(!u)ac();if(q.length){if($('hrYeniE'))$('hrYeniE').remove();listeAc(q[0])}else toast('Bu adla kayıtlı liste yok');return true}
  var fsz=0;if((u||/^hırdavat/.test(s))&&/pdf|tek liste/.test(s)){var s0=s.replace(/ ?(?:firmasız|başlıksız|logosuz|(?:firma|firma adı|firma ismi|başlık|logo)(?: olmadan| görünmeden| görünmesin| yok))(?: |$)/,' ').trim();if(s0!==s){fsz=1;s=s0}}
  if($('hrPdfE')&&(m=s.match(/^(?:firma(?: adı| ismi)?|başlık|logo) (görünsün|görünmesin|olsun|olmasın)$/))){$('hrPdfE').querySelector('[data-f="'+(/m[ea]s[ıi]n$/.test(m[1])?0:1)+'"]').click();return true}
  if(/^(?:hırdavat )?(?:hepsini )?tek liste(?: olarak)?(?: pdf)?(?: al| yap| gönder)?$/.test(s)&&(u||/^hırdavat/.test(s))&&D()){var tb=bol(Y()).map(function(p,i){return i}).filter(function(i){return sayB(bol(Y())[i])});if(!tb.length){toast('Önce adet ya da metre girin');return true}var ck=document.querySelector('.cks.ac');var dv=$('hrPdfE')&&!FIRMA;if(ck)ck.remove();FIRMA=!fsz&&!dv;pdfYap(tb,1);return true}
  if(/^(hırdavat|hırdavat listesi|hırdavat listem|hırdavatlar)(ni|yi|ı)?( aç| göster)?$/.test(s)){ac();return true}
  if(/^hırdavat (listesi(ni)? )?pdf( al| yap| çıkar)?$/.test(s)){if(!D()){ac();return true}if(!u)ac('liste');pdf(fsz);return true}
  var on=/^hırdavat(a)? /.test(s);if((!u||$('pdfEkran')||$('hrYeniE'))&&!on)return false;if(on)s=s.replace(/^hırdavat(a)? /,'').replace(/ ekle$/,'');
  if(u&&/^(kayıtlı listeler|listeler|listelere dön|diğer listeler)$/.test(s)){listelere();return true}
  if(u&&/^yeni liste$/.test(s)){musteri();return true}
  if(u&&SEC!=='kayit'&&(m=s.match(/^müşteri(?:nin)? ad[ıi](?:nı|ni)? (.+?)(?: yap| olsun)?$/))){Y().is=basHarf(m[1]);yazik();ciz();return true}
  if(u&&SEC==='kayit'&&!on)return false;
  if(Y()&&(u||on)){if(/^(?:yeni )?ilave(?: ekle| yap| aç| listesi)?$/.test(s)){if(!u)ac('kalem');if(ilave()){ciz(1);toast(bolAd(Y().s)+' açıldı')}return true}
    if(m=s.match(/^(ilk liste|ilave (\d+))(?:yi|i|ye geç)?(?: (?:aç|göster))?$/)){var bi=m[2]?+m[2]:0;if(!bol(Y())[bi])toast('Bu ilave yok');else{if(!u)ac('kalem');bolSec(bi)}return true}
    if(m=s.match(/^ilave (.+)$/)){if(!(Y().s>0)&&!ilave())return true;s=m[1]}}
  if(u){if(/^(listem|listeyi göster|liste)$/.test(s)){SEC='liste';ciz(1);return true}
    if(/^kalemler$/.test(s)){SEC='kalem';ciz(1);return true}
    if(/^(pdf|pdf al|pdf yap)$/.test(s)){if(fsz)pdf(1);else pdf();return true}
    if(/^(kendi kalemim|yeni kalem|kalem ekle)$/.test(s)){yeni();return true}
    var gi=-1;gruplar().forEach(function(g,i){if(duz(g[0]).trim()===s)gi=i});if(gi>=0){SEC='kalem';ACIK=gi;ciz();return true}}
  if(!D()){if(!on)return false;ac();return true}
  if(m=s.match(/^(.+?) (?:adını|ismini) (.+?) (?:yap|olarak değiştir|olsun)$/)){var i2=bul(m[1])||bul(m[1].replace(/(?:'?n?[ıiuü]n)$/,''));if(!i2)return false;adKoy(i2,m[2].charAt(0).toLocaleUpperCase('tr-TR')+m[2].slice(1));ciz();toast('Ad değişti: '+bil(i2)[0]);return true}
  if(m=s.match(/^(.+?) (?:adını|ismini) (?:düzenle|değiştir)$/)){var i3=bul(m[1])||bul(m[1].replace(/(?:'?n?[ıiuü]n)$/,''));if(!i3)return false;if(!u)ac();adDuz(i3);return true}
  s=kapiRakam(s).replace(/ ekle$/,'');var id;
  if(m=s.match(/^(.+) (sil|çıkar)$/)){id=bul(m[1]);if(!id)return false;koy(id,0);ciz();toast(bil(id)[0]+' çıkarıldı');return true}
  if(m=s.match(/^(.+?) (\d+(?:[.,]\d+)?) ?(adet|tane|metre|takım|kutu|paket)?$/)){var n=sayi(m[2]),b=m[3]==='tane'?'adet':m[3];id=bul(m[1]);
    if(!id){if(!m[3])return false;var o=ekleOz(m[1],n,b);id=o.id}else{koy(id,n);if(b&&b!==birim(id))D().b[id]=b}
    var p=id.split('.');if(p[1])CIP[p[0]]=p[1];ciz();toast((u?'':adi(Y())+' · ')+bil(id)[0]+': '+yz(n)+' '+birim(id));return true}
  return false}
function ozet(){var n=sirali().length;return n?n+' kayıtlı liste':'Müşteri adı • Adet gir • PDF'}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#bHrd'))ac()});
window.HRDVT={ac:ac,ses:ses,ozet:ozet,stil:stil,pdf:pdf,liste:liste,geri:tusKapat,yedek:yedek,yedekAl:yedekAl,say:function(){return sirali().length}}
})();
