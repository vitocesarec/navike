// Cijela aplikacija je u predmemoriji, pa se otvara odmah i bez interneta. Nova verzija preuzme se u pozadini i vrijedi od idućeg otvaranja.
const V = 'navike-d4d0778add', F = ["./", "app.js", "icons.js", "ikona-192.png", "ikona-512.png", "ikona-maska.png", "manifest.json", "most.js", "pin.js"];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('navike-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
