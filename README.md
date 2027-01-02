NAVIKE - izvorni kod

Glavna verzija je web aplikacija (PWA) na Netlifyju, instalirana iz Chromea na mobitelu i PC-u.
Podaci su na uredaju, a sinkroniziraju se sifrirano preko korisnikove Firebase Realtime Database.

docs/      objavljena aplikacija (Netlify, a moze i GitHub Pages). Od ovoga se krece pri izmjenama.
  app.js      sucelje i izracuni
  index.html  izgled (CSS) i kostur stranice, font je ugraden
  most.js     spremanje na uredaj i sinkronizacija
  pin.js      zakljucavanje PIN-om (po uredaju, ne sinkronizira se)
  icons.js    ikone (Lucide)
  sw.js       rad bez interneta; pri SVAKOJ izmjeni promijeni V ('navike-...'), inace uredaji ne dobiju novu verziju
alati/     dijelovi iz kojih se sklapa app.js i index.html (build.py), po zelji
testovi/  provjere (Playwright) s izmisljenim navikama: web.test.js instalacija, offline, Natrag, uvoz; sync.test.js sinkronizacija; pin.test.js PIN; dan.test.js drzanje dana u kalendaru; ciljevi.test.js ispunjenje i povijest ciljeva; listanje.test.js listanje kalendara, zbrojevi i ciljevi; povijest.test.js pojedini unosi; trend.test.js usporedba s prethodnim razdobljem; unos.test.js tipkovnica, tempo, jednom dnevno, po danima; otisak.test.js otisak prsta; pocetak.test.js pomaknut pocetak dana; izgled.test.js font i velicina; kraj.test.js kraj dana i kalendar; engleski.test.js prijevod; pauza.test.js pauziranje

Pri izmjenama zadrzi oblik podataka (h_*, l_*, x_*) i kljuc 'navike' u localStorageu, da postojeci podaci ostanu citljivi.
Nova verzija: izmjena u grani main; Netlify je sam postavi.

Objava: svaki push na granu main troši 15 Netlify kredita (besplatni plan ima 300 mjesečno), pa više izmjena spoji u jedan push.
Broj verzije je VERZIJA u alati/views.js i docs/app.js; povećaj ga pri svakoj objavi.
