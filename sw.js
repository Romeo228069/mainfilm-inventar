/* Mainfilm Inventar · Service Worker: App öffnet auch ohne Netz.
   Programmdateien: erst Netz (damit Updates sofort ankommen), sonst die Kopie. Produktbilder und das Firebase-SDK: erst Kopie.
   Anfragen an die Datenbank selbst gehen nie über diesen Speicher, die hält Firestore im Gerät. */
const V = 'mfinv-46';
const KERN = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/markt.js', 'js/denken.js', 'js/app.js', 'js/cloud.js', 'js/qrcode.js', 'js/jsqr.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(KERN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mfinv-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) return e.respondWith(erstKopie(r));
  if (u.origin !== location.origin) return;
  if (u.pathname.includes('/bilder/')) return e.respondWith(erstKopie(r));
  e.respondWith(erstNetz(r));
});
async function erstKopie(r) {
  const c = await caches.open(V), h = await c.match(r, { ignoreSearch: true }); if (h) return h;
  const n = await fetch(r); if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n;
}
async function erstNetz(r) {
  const c = await caches.open(V);
  try {
    const n = await Promise.race([fetch(r), new Promise((_, nein) => setTimeout(() => nein(new Error('langsam')), 4000))]);
    if (n.ok) c.put(r, n.clone()); return n;
  } catch (e) {
    const h = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await c.match('index.html') : null);
    if (h) return h; throw e;
  }
}
