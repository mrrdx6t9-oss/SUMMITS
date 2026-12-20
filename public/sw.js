const CACHE="four-seasons-offline-v1";
const OFFLINE=["/offline.html","/offline.js","/offline.css","/app-register.js","/app-icons/icon-192.png","/app-icons/icon-512.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(OFFLINE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("four-seasons-offline-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
  if(OFFLINE.includes(url.pathname)){event.respondWith(caches.match(url.pathname).then(response=>response||fetch(event.request)));return}
  if(event.request.mode==="navigate")event.respondWith(fetch(event.request).catch(()=>caches.match("/offline.html")));
});
