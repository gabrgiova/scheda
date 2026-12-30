const CACHE='scheda-v3';
const CORE=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
const salva=(req,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url);
  // Pagina: prova la rete per massimo 2,5 s (così gli aggiornamenti arrivano subito),
  // se la rete manca o è lenta apre la copia salvata.
  if(r.mode==='navigate'){
    e.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const copia=await cache.match('./index.html')||await cache.match('./');
      const rete=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok)cache.put('./index.html',res.clone());return res});
      if(!copia)return rete.catch(()=>new Response('Apri l’app una volta con la rete.',{headers:{'Content-Type':'text/plain; charset=utf-8'}}));
      const lenta=new Promise(ok=>setTimeout(()=>ok(copia),2500));
      return Promise.race([rete.catch(()=>copia),lenta]);
    })());
    return;
  }
  // Font, icone, resto: copia salvata se c'è, altrimenti rete (e la salva).
  if(u.origin===location.origin||u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.match(r,{ignoreSearch:u.origin===location.origin}).then(hit=>hit||fetch(r).then(res=>salva(r,res))));
  }
});
