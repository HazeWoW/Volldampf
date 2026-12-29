/* Volldampf 1.1.1 – macht das Spiel ohne Internet nutzbar */
const NAME = 'volldampf-1.1.1';
const DATEIEN = ['./', 'index.html', 'stil.css', 'daten.js', 'logik.js', 'bild.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NAME).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  // nur eigene alte Speicher löschen, andere Spiele auf derselben Adresse bleiben unberührt
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('volldampf-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c =>
    fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('index.html')))));
});
