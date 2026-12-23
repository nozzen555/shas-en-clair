/* Shas en Clair : hors ligne + notification quotidienne */
var CACHE="shasclair-v9";
self.addEventListener("install",function(e){self.skipWaiting();e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(["./","index.html","style.css?v=8","app.js?v=9","config.js","suguia.js?v=1","debutant.js?v=1","data/meta.js","data/corrections.js","manifest.webmanifest","icons/icon-192.png"]).catch(function(){})}))});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(function(c){return c.match(r).then(function(h){return h||caches.match(r)}).then(function(hit){
    var net=fetch(r).then(function(res){if(res&&res.ok)c.put(r,res.clone());return res}).catch(function(){return hit});
    return hit||net})}))});
self.addEventListener("push",function(e){var d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||"Shas en Clair",{body:d.body||"Tes dapim du jour t’attendent.",icon:"icons/icon-192.png",badge:"icons/icon-192.png",tag:"daily",data:{url:d.url||"./"}}))});
self.addEventListener("notificationclick",function(e){e.notification.close();var u=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(l){for(var i=0;i<l.length;i++){if("focus" in l[i])return l[i].focus()}return self.clients.openWindow(u)}))});
