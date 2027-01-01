NAVIKE - izvorni kod

Glavna verzija je web aplikacija (PWA) na Netlifyju, instalirana iz Chromea na mobitelu i PC-u.
Podaci su na uredaju, a sinkroniziraju se sifrirano preko korisnikove Firebase Realtime Database.

web/       tocno ono sto je na Netlifyju (Navike-web.zip). Od ovoga se krece pri izmjenama.
  app.js      sucelje i izracuni
  index.html  izgled (CSS) i kostur stranice, font je ugraden
  most.js     spremanje na uredaj i sinkronizacija
  icons.js    ikone (Lucide)
  sw.js       rad bez interneta; pri SVAKOJ izmjeni promijeni V ('navike-...'), inace uredaji ne dobiju novu verziju
alati/     dijelovi iz kojih se sklapa app.js i index.html (build.py), po zelji
testovi/  provjere (Playwright) s izmisljenim navikama: web.test.js instalacija, offline, Natrag, uvoz; sync.test.js sinkronizacija

Pri izmjenama zadrzi oblik podataka (h_*, l_*, x_*) i kljuc 'navike' u localStorageu, da postojeci podaci ostanu citljivi.
Nova verzija: izmjena u grani main; Netlify je sam postavi.

Objava: svaki push na granu main troši 15 Netlify kredita (besplatni plan ima 300 mjesečno), pa više izmjena spoji u jedan push.
Broj verzije je VERZIJA u alati/views.js i web/app.js; povećaj ga pri svakoj objavi.
