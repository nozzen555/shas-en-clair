/* Shas en Clair : lecture hors ligne.
   APP = coquille de l'appli (change à chaque version) ; DATA = textes, gardés d'une version à l'autre. */
var APP="shasclair-app-15",DATA="shasclair-data";
var SHELL=["./","index.html","style.css?v=15","app.js?v=15","config.js","transfert.js?v=2","compte.js?v=1","demenage.html","suguia.js?v=2","debutant.js?v=2","data/meta.js","data/corrections.js","data/index.js","manifest.webmanifest","icons/icon-192.png"];
self.addEventListener("install",function(e){self.skipWaiting();
  e.waitUntil(caches.open(APP).then(function(c){return Promise.all(SHELL.map(function(u){return c.add(new Request(u,{cache:"no-cache"})).catch(function(){})}))}))});
/* les textes déjà téléchargés par une ancienne version sont repris, puis les anciens caches sont vidés */
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return /^shasclair-/.test(k)&&k!==APP&&k!==DATA}).map(function(k){
    return caches.open(k).then(function(o){return caches.open(DATA).then(function(d){return o.keys().then(function(rs){return Promise.all(rs.filter(function(r){return /\/(data|src)\//.test(r.url)}).map(function(r){
      return d.match(r).then(function(h){return h||o.match(r).then(function(x){return x&&d.put(r,x)})})}))})})}).catch(function(){}).then(function(){return caches.delete(k)})}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
  var p=u.pathname.slice(new URL(self.registration.scope).pathname.length);
  if(/^(daf\/|icons\/og\/)/.test(p))return;                       /* pages publiques : le réseau seul */
  var shell=p===""||p==="index.html";
  if(shell){                                                       /* la page : réseau d'abord (3 s), pour avoir la dernière version */
    e.respondWith(caches.open(APP).then(function(c){return new Promise(function(ok){var fini=false,put=function(x){if(!fini&&x){fini=true;ok(x)}};
      var t=setTimeout(function(){c.match("index.html").then(put)},3000);
      fetch(r).then(function(x){clearTimeout(t);
        if(x.type==="opaqueredirect")return c.match("demenage.html").then(function(d){put(d||x)});       /* le site a changé d'adresse */
        if(x.ok)c.put("index.html",x.clone());put(x)},function(){clearTimeout(t);c.match("index.html").then(function(h){put(h||Response.error())})})})}));return}
  var name=/^(data|src)\//.test(p)&&!/^data\/((meta|index|corrections)\.js|remarques-vues\.json)/.test(p)?DATA:APP;
  e.respondWith(caches.open(name).then(function(c){return c.match(r).then(function(hit){                 /* le reste : tout de suite depuis l'appareil, mis à jour derrière */
    var net=fetch(r).then(function(x){if(x&&x.ok)c.put(r,x.clone());return x});
    if(hit){e.waitUntil(net.catch(function(){}));return hit}return net})}))});
