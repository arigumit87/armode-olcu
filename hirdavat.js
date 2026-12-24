/* ARMODE Ölçü – Hırdavat listesi (ana ekrandan açılır).
   Kalemler ARMODE panelinin Hırdavat / Çekmece / Kulp bölümlerinden ve Hırdavat föyünden alındı.
   Kayıt: müşteri dosyasında f.hrd={q:{id:miktar},b:{id:birim},ad:{id:[ad,birim]},is:'istek adı',not:''}; kendi kalemleri DB.hrdOz=[{id,ad,br}] */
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
var K={},SIRA=[];KAT.forEach(function(g){g[1].forEach(function(k){(k[3]||[null]).forEach(function(v){var id=v?k[0]+'.'+v:k[0];K[id]=[k[1].replace('{}',v||''),k[2]||'adet'];SIRA.push(id)})})});
var SEC='kalem',ACIK=null,CIP={},ARA='',SR=0;
function D(){var f=DB.d[DB.a];if(!f)return null;var h=f.hrd;if(!h||typeof h!=='object')h=f.hrd={};if(!h.q)h.q={};if(!h.b)h.b={};if(!h.ad)h.ad={};return h}
function oz(){if(!Array.isArray(DB.hrdOz))DB.hrdOz=[];return DB.hrdOz}
function bil(id){if(K[id])return K[id];var o=oz().filter(function(x){return x.id===id})[0],h=D();return o?[o.ad,o.br]:h&&h.ad[id]||null}
function birim(id){var h=D(),k=bil(id);return h.b[id]||(k?k[1]:'adet')}
function sayi(t){var s=String(t==null?'':t).trim().replace(/\s/g,'').replace(',','.'),n=parseFloat(s);return /^\d*\.?\d*$/.test(s)&&n>0?Math.round(n*100)/100:0}
function yz(n){return n?String(n).replace('.',','):''}
function liste(){var h=D();if(!h)return [];var o=oz().map(function(x){return x.id}),g=SIRA.concat(o);Object.keys(h.q).forEach(function(i){if(g.indexOf(i)<0)g.push(i)});return g.filter(function(i){return h.q[i]>0&&bil(i)})}
function yazik(){var f=DB.d[DB.a];f.t=Date.now();f.kirli=true;depoErtele();yedekPlanla()}
function koy(id,n){var h=D(),k=bil(id);if(n>0){h.q[id]=n;if(!K[id]&&k)h.ad[id]=[k[0],k[1]]}else{delete h.q[id];delete h.b[id]}yazik()}
function duz(t){return ' '+String(t||'').toLocaleLowerCase('tr-TR').replace(/â/g,'a').replace(/(\d),(\d)/g,'$1.$2').replace(/[×x](?=\d)/g,' ').replace(/[^a-zçğıöşü0-9.¾]+/g,' ').trim()+' '}
function uyar(ad,q){var a=duz(ad);return duz(q).trim().split(' ').every(function(k){return a.indexOf(' '+k)>=0})}
var SVG=function(d){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
function stil(){if($('hrStil'))return;var s=document.createElement('style');s.id='hrStil';s.textContent=
'#hrdEkran{position:fixed;inset:0;z-index:8500;background:var(--zemin,var(--bg,#fff));color:var(--yazi);display:flex;flex-direction:column}'
+'#hrdEkran button{font-family:inherit;color:inherit}#hrdEkran input,#hrdEkran textarea{font:inherit;font-size:16px;color:var(--yazi);background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;box-sizing:border-box}'
+'.hrUst{padding:calc(8px + env(safe-area-inset-top)) 12px 10px;background:var(--kart)}.hrB{display:flex;gap:8px;align-items:center}.hrB>div{flex:1;min-width:0}.hrB b{font-size:18px;display:block}.hrB small{display:block;color:var(--soluk);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.hrSek{display:flex;gap:4px;padding:4px;margin-top:10px;border:1px solid var(--cizgi);border-radius:14px}.hrSek button{flex:1 1 0;min-width:0;min-height:42px;border:0;border-radius:10px;background:none;font:600 15px var(--font-baslik)}#hrdEkran .hrSek button.on{background:var(--grad,var(--lazer));color:#fff}'
+'#hrAra{width:100%;margin-top:10px;padding:10px 12px}#hrG{flex:1;overflow-y:auto;overflow-x:hidden;padding:12px}'
+'.hrK{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;margin-bottom:10px;overflow:hidden}.hrK>.h{display:flex;align-items:center;gap:8px;width:100%;min-height:50px;padding:8px 14px;border:0;background:none;text-align:left;font:600 16px var(--font-baslik)}.hrK>.h span{flex:1;min-width:0}.hrK>.h i{font-style:normal;font-size:13px;color:var(--lazer);font-weight:700}.hrK>.h svg{color:var(--soluk);transition:transform .15s}.hrK.ac>.h svg{transform:rotate(180deg)}'
+'.hrS{border-top:1px solid var(--cizgi);padding:8px 8px 8px 14px}.hrS .r{display:flex;align-items:center;gap:8px}.hrS .a{flex:1;min-width:0;font-size:15px;line-height:1.25;overflow-wrap:anywhere}.hrS.v .a{font-weight:600}'
+'.hrM{display:flex;align-items:center;flex:none}.hrM button{width:38px;height:42px;border:0;background:none;font-size:21px;line-height:1;padding:0;color:var(--lazer)!important}.hrM input{width:56px;height:42px;padding:0 2px;text-align:center;font-weight:600!important}#hrdEkran .hrM .br{width:50px;font-size:13px;color:var(--soluk)!important}'
+'.hrC{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}#hrdEkran .hrC button{min-width:46px;min-height:36px;padding:4px 10px;border:1px solid var(--cizgi);border-radius:10px;background:none;font-size:14px}#hrdEkran .hrC button.on{border-color:var(--lazer);box-shadow:inset 0 0 0 1px var(--lazer);font-weight:700}.hrC button em{font-style:normal;color:var(--lazer);font-weight:700;margin-left:5px}'
+'.hrX{flex:none;width:34px;height:42px;border:0;background:none;padding:0;color:var(--soluk)!important}.hrN{flex:none;width:22px;color:var(--soluk);font-size:14px}'
+'.hrL{padding-left:22px}'
+'.hrA label{display:block;font-size:13px;color:var(--soluk);margin:0 2px 4px}.hrA input,.hrA textarea{width:100%;padding:10px 12px;margin-bottom:12px}'
+'.hrF{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--kart);border-top:1px solid var(--cizgi)}.hrF .btn{flex:1;min-height:48px;min-width:0}'
+'.gIzg.gDort .gTile.gGenis{grid-column:1/-1}.gIzg.gDort .gGenis .gAna{flex-direction:row;align-items:center;gap:12px;min-height:52px}.gIzg.gDort .gGenis .gMt{flex:1}';document.head.appendChild(s)}
function mik(id){return '<div class="hrM" data-id="'+kapiQ(id)+'"><button type="button" data-m="-1" aria-label="Azalt">−</button><input inputmode="decimal" autocomplete="off" aria-label="'+kapiQ(bil(id)[0])+' miktar" value="'+yz(D().q[id])+'"><button type="button" data-m="1" aria-label="Artır">+</button><button type="button" class="br" data-br="1" aria-label="Birimi değiştir">'+birim(id)+'</button></div>'}
function satir(k,q){var h=D(),id=k[0],v=k[3];if(!v)return '<div class="hrS'+(h.q[id]?' v':'')+'"><div class="r"><div class="a">'+kapiQ(k[1])+'</div>'+mik(id)+'</div></div>';
  var s=CIP[id]||v.filter(function(x){return h.q[id+'.'+x]})[0]||(v.indexOf('50')>=0?'50':v.indexOf('224')>=0?'224':v.indexOf('12')>=0?'12':v[0]);if(q){var t=v.filter(function(x){return uyar(K[id+'.'+x][0],q)});if(t.length&&t.indexOf(s)<0)s=t[0]}CIP[id]=s;
  return '<div class="hrS'+(v.some(function(x){return h.q[id+'.'+x]})?' v':'')+'"><div class="r"><div class="a">'+kapiQ(K[id+'.'+s][0])+'</div>'+mik(id+'.'+s)+'</div><div class="hrC">'+v.map(function(x){var n=h.q[id+'.'+x];return '<button type="button" data-c="'+id+'" data-v="'+x+'" class="'+(x===s?'on':'')+'">'+x+(n?'<em>·'+yz(n)+'</em>':'')+'</button>'}).join('')+'</div></div>'}
function gruplar(){return KAT.concat([['Kendi kalemlerim',oz().map(function(o){return [o.id,o.ad,o.br,null,1]})]])}
function govde(){var h=D(),t='';
  if(SEC==='liste'){var L=liste();
    t='<div class="hrA"><label for="hrIs">İstek adı</label><input id="hrIs" autocomplete="off" value="'+kapiQ(h.is!=null?h.is:(DB.d[DB.a].ad||''))+'"></div>'
     +(L.length?'<div class="hrK">'+L.map(function(id,i){return '<div class="hrS"'+(i?'':' style="border-top:0"')+'><div class="r"><span class="hrN">'+(i+1)+'</span><div class="a">'+kapiQ(bil(id)[0])+'</div><button type="button" class="hrX" data-x="'+kapiQ(id)+'" aria-label="Listeden çıkar">'+CIs('kapat')+'</button></div><div class="hrL">'+mik(id)+'</div></div>'}).join('')+'</div>':'<div class="not" style="text-align:center;padding:34px 20px;font-size:14px;line-height:1.5">Liste boş.<br>Kalemler bölümünde adet ya da metre girilen satırlar buraya gelir.</div>')
     +'<div class="hrA"><label for="hrNot">Notlar ekle</label><textarea id="hrNot" rows="2">'+kapiQ(h.not||'')+'</textarea></div>'+(L.length?'<button type="button" class="btn" id="hrBos" style="width:100%">Listeyi boşalt</button>':'');
    return t}
  gruplar().forEach(function(g,gi){var l=ARA?g[1].filter(function(k){return k[3]?k[3].some(function(v){return uyar(k[1].replace('{}',v),ARA)}):uyar(k[1],ARA)}):g[1];if(!l.length)return;
    var n=0;g[1].forEach(function(k){(k[3]||[0]).forEach(function(v){if(h.q[v?k[0]+'.'+v:k[0]])n++})});var ac=ARA||ACIK===gi;
    t+='<div class="hrK'+(ac?' ac':'')+'"><button type="button" class="h" data-g="'+gi+'" aria-expanded="'+!!ac+'"><span>'+g[0]+'</span><i>'+(n?n+' kalem':'')+'</i>'+SVG('<path d="M6 9l6 6 6-6"/>')+'</button>'+(ac?l.map(function(k){return k[4]?satir(k).replace('</div></div></div>','</div><button type="button" class="hrX" data-os="'+k[0]+'" aria-label="Kalemi sil">'+CIs('kapat')+'</button></div></div>'):satir(k,ARA)}).join(''):'')+'</div>'});
  return t||'<div class="not" style="text-align:center;padding:40px 20px;font-size:14px;line-height:1.5">Bu adla kalem yok.<br>Aşağıdan kendi kalemini ekleyebilirsin.</div>'}
function sayac(){var n=liste().length,e=$('hrSay');if(e)e.textContent=n;return n}
function ciz(bas){var e=$('hrdEkran');if(!e)return;var g=$('hrG');if(g&&!bas)SR=g.scrollTop;
  e.querySelectorAll('.hrSek button').forEach(function(b){b.classList.toggle('on',b.dataset.s===SEC);b.setAttribute('aria-selected',b.dataset.s===SEC)});
  $('hrAra').style.display=SEC==='kalem'?'':'none';g.innerHTML=govde();g.scrollTop=bas?0:SR;sayac()}
function ac(sek){if(!D()){toast('Önce proje seçin');return}stil();var e=$('hrdEkran');if(e)e.remove();if(sek)SEC=sek;else SEC='kalem';if(ACIK===null)ACIK=0;ARA='';
  e=document.createElement('div');e.id='hrdEkran';
  e.innerHTML='<div class="hrUst"><div class="hrB"><div><b>Hırdavat Listesi</b><small>'+kapiQ(DB.d[DB.a].ad||'Adsız')+'</small></div><button type="button" class="btn kucuk" id="hrX" aria-label="Kapat">'+CIs('kapat')+'</button></div><div role="tablist" class="hrSek"><button type="button" role="tab" data-s="kalem">Kalemler</button><button type="button" role="tab" data-s="liste">Listem <span id="hrSay"></span></button></div><input id="hrAra" type="search" autocomplete="off" placeholder="Kalem ara"></div><div id="hrG"></div><div class="hrF"><button type="button" class="btn" id="hrYeni">+ Kendi kalemim</button><button type="button" class="btn ana" id="hrPdf">PDF al</button></div>';
  document.body.appendChild(e);ciz(!!sek);if(!sek)$('hrG').scrollTop=SR;
  e.addEventListener('input',function(ev){var t=ev.target,m=t.closest('.hrM');
    if(m){koy(m.dataset.id,sayi(t.value));sayac();guncel(m)}
    else if(t.id==='hrAra'){ARA=t.value.trim();ciz(1)}
    else if(t.id==='hrIs'){D().is=t.value;yazik()}
    else if(t.id==='hrNot'){D().not=t.value;yazik()}});
  e.addEventListener('focusin',function(ev){if(ev.target.closest('.hrM'))try{ev.target.select()}catch(x){}});
  e.addEventListener('focusout',function(ev){var m=ev.target.closest('.hrM');if(m&&ev.target.tagName==='INPUT')ev.target.value=yz(D().q[m.dataset.id])});
  e.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;var v=b.dataset,m=b.closest('.hrM');
    if(m&&v.m){var n=Math.max(0,(D().q[m.dataset.id]||0)+ +v.m);n=Math.round(n*100)/100;koy(m.dataset.id,n);m.querySelector('input').value=yz(n);sayac();guncel(m);return}
    if(m&&v.br){var id=m.dataset.id,y=BR[(BR.indexOf(birim(id))+1)%BR.length];D().b[id]=y;b.textContent=y;yazik();return}
    if(v.s){SEC=v.s;ciz(1);return}
    if(v.g){ACIK=ACIK===+v.g?-1:+v.g;ciz();return}
    if(v.c){CIP[v.c]=v.v;if(ARA){var q=ARA;if(!uyar(K[v.c+'.'+v.v][0],q)){ARA='';$('hrAra').value='';KAT.forEach(function(g,i){if(g[1].some(function(k){return k[0]===v.c}))ACIK=i})}}ciz();return}
    if(v.x){koy(v.x,0);ciz();return}
    if(v.os){if(confirm('Bu kalem hazır listeden silinsin mi?')){DB.hrdOz=oz().filter(function(o){return o.id!==v.os});koy(v.os,0);ciz()}return}
    if(b.id==='hrX'){kapat();return}
    if(b.id==='hrYeni'){yeni();return}
    if(b.id==='hrPdf'){pdf();return}
    if(b.id==='hrBos'&&confirm('Listedeki bütün miktarlar silinsin mi?')){var h=D();h.q={};h.b={};yazik();ciz(1)}})}
/* miktar yazılırken ekranı baştan çizmeden rozetleri tazeler (klavye kapanmasın) */
function guncel(m){var s=m.closest('.hrS'),h=D(),k=m.closest('.hrK');if(SEC!=='kalem'){return}
  s.querySelectorAll('.hrC button').forEach(function(b){var n=h.q[b.dataset.c+'.'+b.dataset.v];b.innerHTML=b.dataset.v+(n?'<em>·'+yz(n)+'</em>':'')});
  s.classList.toggle('v',!!(h.q[m.dataset.id]||s.querySelector('.hrC em')));
  var g=gruplar()[+k.querySelector('.h').dataset.g],n=0;g[1].forEach(function(x){(x[3]||[0]).forEach(function(v){if(h.q[v?x[0]+'.'+v:x[0]])n++})});k.querySelector('.h i').textContent=n?n+' kalem':''}
function kapat(){var e=$('hrdEkran');if(!e)return;SR=SEC==='kalem'?$('hrG').scrollTop:SR;e.remove();depoYaz();render()}
function ekleOz(ad,n,br){ad=String(ad).trim();ad=ad.charAt(0).toLocaleUpperCase('tr-TR')+ad.slice(1);var o=oz().filter(function(x){return duz(x.ad)===duz(ad)})[0];if(!o){o={id:'o'+Date.now().toString(36),ad:ad,br:br||'adet'};oz().push(o)}if(n>0)koy(o.id,n);if(br&&br!==o.br)D().b[o.id]=br;yazik();return o}
function yeni(){var o=document.createElement('div'),b='adet';o.className='cks ac';o.id='hrYeniE';o.style.zIndex=9000;o.setAttribute('role','dialog');
  o.innerHTML='<div class="kt"><h3>Kendi kalemim</h3><div class="hrA"><label for="hyAd">Malzeme adı</label><input id="hyAd" type="text" autocomplete="off" style="font-size:16px;box-sizing:border-box" value="'+kapiQ(ARA)+'"><label for="hyN">Miktar</label><input id="hyN" inputmode="decimal" autocomplete="off" style="font-size:16px;box-sizing:border-box"></div><div class="hrC" style="margin:0 0 14px">'+BR.map(function(x){return '<button type="button" class="btn kucuk'+(x==='adet'?' ana':'')+'" data-b="'+x+'">'+x+'</button>'}).join('')+'</div><div style="display:flex;gap:8px"><button type="button" class="btn" data-v="1" style="flex:1">Vazgeç</button><button type="button" class="btn ana" data-k="1" style="flex:1">Ekle</button></div></div>';
  o.onclick=function(ev){var t=ev.target.closest('button');if(ev.target===o||t&&t.dataset.v){o.remove();return}if(!t)return;
    if(t.dataset.b){b=t.dataset.b;o.querySelectorAll('[data-b]').forEach(function(x){x.classList.toggle('ana',x===t)});return}
    if(t.dataset.k){var ad=$('hyAd').value.trim();if(!ad){toast('Malzeme adını yazın');$('hyAd').focus();return}ekleOz(ad,sayi($('hyN').value),b);o.remove();ARA='';$('hrAra').value='';ACIK=KAT.length;ciz(SEC==='kalem'?0:1);toast(ad+' eklendi')}};
  document.body.appendChild(o);$('hyAd').focus()}
async function pdf(){var L=liste(),h=D();if(!L.length){toast('Önce adet ya da metre girin');return}
  await logoHazir();try{await document.fonts.load('400 24px "IBM Plex Sans"');await document.fonts.load('700 24px "IBM Plex Sans"')}catch(x){}
  var W=1240,H=1754,M=80,G=W-2*M,F='"IBM Plex Sans",sans-serif',say=[],c,g,y,is=String(h.is!=null?h.is:(DB.d[DB.a].ad||'')).trim(),KO=[M,M+70,M+720,M+860,M+970,W-M];
  function sar(t,w){var l=[],s='';String(t).split(/\s+/).forEach(function(k){var d=s?s+' '+k:k;if(s&&g.measureText(d).width>w){l.push(s);s=k}else s=d});l.push(s);return l}
  function yaz(t,x,yy,f,r,hz,w){g.font=f;g.fillStyle=r||'#111';g.textAlign=hz||'left';g.fillText(t,x,yy,w);g.textAlign='left'}
  function bas(){g.fillStyle='#e9e9ec';g.fillRect(M,y,G,46);['No','Malzeme Adı / Açıklama','Miktar','Birim','Kontrol'].forEach(function(t,i){var o=i!==1;yaz(t,o?(KO[i]+KO[i+1])/2:KO[i]+14,y+12,'700 21px '+F,'#111',o?'center':'left')});cer(46)}
  function cer(b){g.strokeStyle='#8d8d95';g.lineWidth=1.5;g.strokeRect(M,y,G,b);for(var i=1;i<5;i++){g.beginPath();g.moveTo(KO[i],y);g.lineTo(KO[i],y+b);g.stroke()}y+=b}
  function sayfa(){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.textBaseline='top';say.push(c);
    y=firmaAntet(g,M,W)+14;yaz('HIRDAVAT MALZEME LİSTESİ',M,y,'700 34px '+F);y+=54;
    if(is)yaz('İstek: '+is,M,y,'700 24px '+F,'#111','left',G*.55);yaz('Tarih: '+new Date().toLocaleDateString('tr-TR')+'   |   Toplam Kalem: '+L.length,W-M,y,'400 22px '+F,'#333','right');y+=46;bas()}
  sayfa();
  L.forEach(function(id,i){g.font='400 23px '+F;var s=sar(bil(id)[0],KO[2]-KO[1]-28),b=Math.max(46,s.length*30+18);if(y+b>H-110)sayfa();
    if(i%2){g.fillStyle='#f7f7f9';g.fillRect(M,y,G,b)}var o=y+(b-26)/2;
    yaz(String(i+1),(KO[0]+KO[1])/2,o,'400 22px '+F,'#444','center');s.forEach(function(t,k){yaz(t,KO[1]+14,y+(b-s.length*30)/2+2+k*30,'400 23px '+F)});
    yaz(yz(h.q[id]),(KO[2]+KO[3])/2,o,'700 23px '+F,'#111','center');yaz(birim(id),(KO[3]+KO[4])/2,o,'400 22px '+F,'#111','center');
    g.strokeStyle='#555';g.lineWidth=2;g.strokeRect((KO[4]+KO[5])/2-12,y+b/2-12,24,24);cer(b)});
  g.font='400 22px '+F;var nt=String(h.not||'').trim(),ns=[];if(nt)nt.split('\n').forEach(function(p){ns=ns.concat(sar(p,G))});
  if(y+90+(ns.length+1)*30>H-110){sayfa();y-=46;g.fillStyle='#fff';g.fillRect(M-2,y-2,G+4,50)}
  y+=30;if(ns.length){yaz('Notlar',M,y,'700 22px '+F);y+=34;ns.forEach(function(t){if(y>H-150){sayfa();y-=46;g.fillStyle='#fff';g.fillRect(M-2,y-2,G+4,50)}yaz(t,M,y,'400 22px '+F);y+=30});y+=16}
  yaz((ns.length?'':'Notlar / ')+'Teslim Alan: ..............................................................',M,y+10,'400 22px '+F,'#333');
  say.forEach(function(q,i){var a=q.getContext('2d');a.font='400 18px '+F;a.fillStyle='#777';a.textAlign='right';a.fillText((i+1)+' / '+say.length,W-M,H-60)});
  pdfGoster(say.map(function(q){return q.toDataURL('image/jpeg',.92)}),adTemiz((is||'Hırdavat')+(is?' Hırdavat':'')))}
/* sesli: “raf pimi 40 adet”, “kulp 224 12 adet”, “led şerit 6 metre”, “raf pimi sil” */
function bul(q){var a=SIRA.concat(oz().map(function(o){return o.id})).filter(function(i){return uyar(bil(i)[0],q)});a.sort(function(x,z){return duz(bil(x)[0]).length-duz(bil(z)[0]).length});return a[0]}
function ses(s){var u=$('hrdEkran'),m;
  if(/^(hırdavat|hırdavat listesi|hırdavat listem|hırdavatlar)(ni|yi|ı)?( aç| göster)?$/.test(s)){ac();return true}
  if(/^hırdavat (listesi(ni)? )?pdf( al| yap| çıkar)?$/.test(s)){if(!u)ac('liste');pdf();return true}
  var on=/^hırdavat(a)? /.test(s);if((!u||$('pdfEkran')||$('hrYeniE'))&&!on)return false;if(on)s=s.replace(/^hırdavat(a)? /,'').replace(/ ekle$/,'');
  if(u){if(/^(listem|listeyi göster|liste)$/.test(s)){SEC='liste';ciz(1);return true}
    if(/^kalemler$/.test(s)){SEC='kalem';ciz(1);return true}
    if(/^(pdf|pdf al|pdf yap)$/.test(s)){pdf();return true}
    if(/^(kendi kalemim|yeni kalem|kalem ekle)$/.test(s)){yeni();return true}
    var gi=-1;gruplar().forEach(function(g,i){if(duz(g[0]).trim()===s)gi=i});if(gi>=0){SEC='kalem';ACIK=gi;ciz();return true}}
  if(!D())return false;s=kapiRakam(s).replace(/ ekle$/,'');var id;
  if(m=s.match(/^(.+) (sil|çıkar)$/)){id=bul(m[1]);if(!id)return false;koy(id,0);ciz();toast(bil(id)[0]+' çıkarıldı');return true}
  if(m=s.match(/^(.+?) (\d+(?:[.,]\d+)?) ?(adet|tane|metre|takım|kutu|paket)?$/)){var n=sayi(m[2]),b=m[3]==='tane'?'adet':m[3];id=bul(m[1]);
    if(!id){if(!m[3])return false;var o=ekleOz(m[1],n,b);id=o.id}else{koy(id,n);if(b&&b!==birim(id))D().b[id]=b}
    var p=id.split('.');if(p[1])CIP[p[0]]=p[1];ciz();toast(bil(id)[0]+': '+yz(n)+' '+birim(id));return true}
  return false}
function ozet(){var f=DB.d[DB.a],h=f&&f.hrd,n=h&&h.q?liste().length:0;return n?n+' kalem':'Hazır liste • Adet gir • PDF'}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#bHrd'))ac()});
window.HRDVT={ac:ac,ses:ses,ozet:ozet,stil:stil,pdf:pdf,liste:liste}
})();
