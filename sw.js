/* İnternetsiz açılış. BU DOSYA BOŞALTILMAMALI: boş kalırsa uygulama internet yokken açılmaz.
   Sürüm değişince burayı elle değiştirmek gerekmez; önbellek her internetli açılışta kendini yeniler. */
var K='armode-olcu-c1',BEKLE=4000,KOK=new URL('./',self.location).href,ANA=KOK+'index.html';
var DOSYA=['manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','logo.jpg','dwgoku.js?v=2512-2330'];
['barlow-semi-condensed-latin','ibm-plex-mono-latin','ibm-plex-sans-latin'].forEach(function(f,i){
  [['500','600','700'],['500','600'],['400','500','600']][i].forEach(function(w){DOSYA.push('fonts/'+f+'-'+w+'-normal.woff2','fonts/'+f+'-ext-'+w+'-normal.woff2')})});
function al(u){return fetch(u,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status+' '+u);return r})}
/* yeni kopyayı yazar, aynı dosyanın eski sürümünü siler */
function koy(c,u,r){return c.put(u,r).then(function(){return c.keys(u,{ignoreSearch:true})}).then(function(k){return Promise.all(k.filter(function(x){return x.url!==u}).map(function(x){return c.delete(x)}))})}
/* sayfa, kullandığı js dosyaları tamamlanmadan önbelleğe yazılmaz: eski sayfa + yeni js karışmaz */
async function anaKoy(t){
  if(t.indexOf('var SURUM=')<0||t.indexOf('</html>')<0)throw new Error('eksik sayfa');
  var c=await caches.open(K),js=[],m,re=/<script src="([^":]+)"/g,yeni=[];while(m=re.exec(t))js.push(new URL(m[1],KOK).href);
  for(var i=0;i<js.length;i++)if(!(await c.match(js[i])))yeni.push([js[i],await al(js[i])]);
  for(i=0;i<yeni.length;i++)await koy(c,yeni[i][0],yeni[i][1]);
  await c.put(ANA,new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}}))}
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil((async function(){
  await anaKoy(await (await al(ANA)).text());
  var c=await caches.open(K);await Promise.all(DOSYA.map(function(d){return al(KOK+d).then(function(r){return c.put(KOK+d,r)}).catch(function(){})}))})())});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==K&&x!=='armode-ses'}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.href.indexOf(KOK)!==0||u.pathname.slice(-6)==='/sw.js')return;
  var ana=u.origin+u.pathname===KOK||u.origin+u.pathname===ANA,kontrol=ana&&u.searchParams.has('k'),adr=ana?ANA:u.origin+u.pathname+u.search;
  var ag=fetch(q,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('ağ '+r.status);
    var k=r.clone();e.waitUntil((ana?k.text().then(anaKoy):caches.open(K).then(function(c){return koy(c,adr,k)})).catch(function(){}));return r});
  if(kontrol){e.respondWith(ag);return} /* "Güncelle" denetimi: yalnız internetten */
  e.respondWith((async function(){
    var c=await caches.open(K),var_=await c.match(adr);
    if(var_){var s;var son=await Promise.race([ag.catch(function(){return null}),new Promise(function(t){s=setTimeout(t,BEKLE,null)})]);clearTimeout(s);return son||var_} /* çekmiyor ya da çok yavaş: kayıtlı kopya */
    try{return await ag}catch(x){var y=await caches.match(adr,{ignoreSearch:true});if(y)return y;throw x}})())});
