const CACHE_PREFIX = `jing-shi-shell:${self.registration.scope}:`;
// The version token after CACHE_PREFIX is replaced at build time with the
// current commit (scripts/stamp-sw.mjs). Do not bump it by hand: the fetch
// handler below is cache-first, so a byte-identical sw.js means installed
// PWAs keep serving the old shell forever.
const CACHE = `${CACHE_PREFIX}v18`;
const SHELL=['./','./index.html','./manifest.webmanifest','./images/day-night-48.png','./images/day-night-180.png','./images/day-night-192.png','./images/day-night-512.png','./bible/cuvs.json','./images/desk.jpg','./images/shelves.jpg','./images/lake.jpg','./images/path.jpg','./images/notebook.jpg','./images/keller-prayer.jpg','./images/spurgeon-morning-evening-cover.jpg','./images/miller-come-ye-apart-cover.svg','./images/daily-light-cover.svg','./data/spurgeon_morning_evening_text.json','./data/miller_come_ye_apart_text.json','./data/daily_light_index.json'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(SHELL.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})));const html=await cache.match('./index.html');if(html){const source=await html.text();const assets=[...source.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match=>match[1]).filter(path=>!/^https?:/.test(path));if(assets.length)await cache.addAll(assets);}}).then(()=>self.skipWaiting())));
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request);
    if (cached) return cached;

    try {
      return await fetch(event.request);
    } catch (error) {
      if (event.request.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
