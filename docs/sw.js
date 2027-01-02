// Cijela aplikacija je u predmemoriji, pa se otvara odmah i bez interneta. Nova verzija preuzme se u pozadini i vrijedi od idućeg otvaranja.
const V = 'navike-982c968f1a', F = ["./", "app.en.js", "app.js", "font-inter-ext.woff2", "font-inter-lat.woff2", "font-lora-ext.woff2", "font-lora-lat.woff2", "font-manrope-ext.woff2", "font-manrope-lat.woff2", "font-nunito-ext.woff2", "font-nunito-lat.woff2", "font-quicksand-ext.woff2", "font-quicksand-lat.woff2", "font-rubik-ext.woff2", "font-rubik-lat.woff2", "font-space-grotesk-ext.woff2", "font-space-grotesk-lat.woff2", "icons.js", "ikona-192.png", "ikona-512.png", "ikona-maska.png", "manifest.json", "most.en.js", "most.js", "pin.en.js", "pin.js"];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'}))))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('navike-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
