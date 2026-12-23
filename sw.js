/* Portail Admin — cache de fichiers statiques uniquement ; aucun cache d'API ou de pièce privée. */
const VERSION='30.13.0';
const SCOPE=self.registration.scope;
const PREFIX='ankira-admin-pwa:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const ASSETS=['followup-rules.js','followup-admin.js','followup.css','national-watch.js','national-watch.css','household-management.js','admin-unified.js','admin-watch36.js','admin-registry36.js','household-overview.js','watch-diagnostics.js','accompaniment-export.js','priorities-admin.html','priorities-admin.js','dossier-view.js','admin-current-data.js','device-advisor-admin.js','admin-data.js','index.html','admin-pwa.js','manifest.webmanifest','icons/admin-192.png','icons/admin-512.png','icons/admin-maskable-512.png','icons/apple-touch-icon.png'];
const URLS=ASSETS.map(path=>new URL(path,SCOPE).href);
const ENTRY=new URL('index.html',SCOPE).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(URLS.filter(url=>!url.endsWith('/device-advisor-admin.js')).map(url=>new Request(url,{cache:'reload'})));await Promise.allSettled(URLS.filter(url=>url.endsWith('/device-advisor-admin.js')).map(url=>cache.add(new Request(url,{cache:'reload'}))))}catch(error){await caches.delete(CACHE);throw error}})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='ANKIRA_ADMIN_VERSION'){event.ports?.[0]?.postMessage({version:VERSION,scope:SCOPE});return}if(event.data?.type==='ANKIRA_ADMIN_ACTIVATE_UPDATE')event.waitUntil((async()=>{const client=event.source?.id?await self.clients.get(event.source.id):null;if(client?.url.startsWith(SCOPE))await self.skipWaiting()})())});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url),scope=new URL(SCOPE);
 if(url.origin!==scope.origin||url.search||!url.pathname.startsWith(scope.pathname))return;
 const navigation=req.mode==='navigate'&&(url.href===SCOPE||url.href===ENTRY);
 if(!navigation&&!URLS.includes(url.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),response=await cache.match(navigation?ENTRY:req.url);return response||fetch(req)})());
});
