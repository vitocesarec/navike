/* Zaključavanje PIN-om. Vrijedi za ovaj uređaj i ne sinkronizira se.
   PIN se ne sprema, nego samo njegov sažetak (PBKDF2). Skriva zaslon, ali ne šifrira podatke na uređaju.
   Ako se aplikacija napusti na manje od MIN, ostaje otključana, i kad je u međuvremenu zatvorena. */
{
  const K = 'navike.pin', T = 'navike.zadnje', MIN = 60000, R = document.documentElement, get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const cfg = () => { try { const c = JSON.parse(get(K)); return c?.h && c.s && c.n ? c : null; } catch { return null; } };
  const hash = async (pin, s) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('navike-pin:' + s), iterations: 250000}, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const fresh = () => { const d = Date.now() - +(get(T) || 0); return d >= 0 && d < MIN; };
  let locked = !!cfg() && !fresh(), mode = '', buf = '', first = '', busy = false, done = null, tick = 0;
  const stamp = () => { if (!locked && cfg()) set(T, String(Date.now())); };
  const hide = on => R.classList.toggle('zak', on);
  hide(locked);

  let d = null;
  const $ = s => d.querySelector(s), wait = () => Math.max(0, (cfg()?.u || 0) - Date.now());
  const TXT = {unlock: ['Navike su zaključane', 'Upiši PIN'], old: ['Potvrdi PIN', 'Upiši sadašnji PIN'], set1: ['Novi PIN', 'Odaberi 4 do 6 znamenki'], set2: ['Ponovi PIN', 'Upiši isti PIN još jednom']};
  function dots() { const c = cfg(), n = mode === 'unlock' || mode === 'old' ? c?.n || 4 : mode === 'set2' ? first.length : Math.max(4, buf.length); $('.pin-dots').innerHTML = Array.from({length: n}, (_, i) => `<i class="${i < buf.length ? 'on' : ''}"></i>`).join(''); $('.pin-dots').setAttribute('aria-label', `Upisano znamenki: ${buf.length}`); const ok = $('[data-p=ok]'); ok.style.visibility = mode === 'set1' ? '' : 'hidden'; ok.disabled = buf.length < 4; }
  const say = (t, bad) => { const e = $('.pin-msg'); e.textContent = t; e.classList.toggle('err', !!bad); };
  function cool() { clearInterval(tick); const go = () => { const w = wait(); $('.pin-keys').classList.toggle('off', w > 0); if (w > 0) say(`Previše pokušaja. Pričekaj ${Math.ceil(w / 1000)} s.`, true); else { clearInterval(tick); if (mode === 'unlock' || mode === 'old') say(TXT[mode][1]); } }; if (wait() > 0) { tick = setInterval(go, 500); go(); } else $('.pin-keys').classList.remove('off'); }
  function show(m) { mode = m; buf = ''; $('h2').textContent = TXT[m][0]; say(TXT[m][1]); $('[data-p=forgot]').hidden = m !== 'unlock'; $('[data-p=cancel]').hidden = m === 'unlock'; $('.pin-form').hidden = true; $('.pin-keys').hidden = false; $('.pin-dots').hidden = false; dots(); if (!d.open) d.showModal(); if (m === 'unlock' || m === 'old') cool(); else $('.pin-keys').classList.remove('off'); d.focus({preventScroll: true}); }
  function end(r) { clearInterval(tick); mode = ''; buf = first = ''; if (d.open) d.close(); const f = done; done = null; f?.(r); }
  const open = () => { locked = false; hide(false); stamp(); end(true); };
  const lock = () => { if (!cfg() || locked) return; locked = true; hide(true); const f = done; done = null; f?.(false); if (d) show('unlock'); };
  async function check() {
    busy = true; const c = cfg(), ok = c && await hash(buf, c.s) === c.h; busy = false;
    if (ok) { set(K, JSON.stringify({...c, f: 0, u: 0})); return mode === 'unlock' ? open() : end(true); }
    const f = (c.f || 0) + 1; set(K, JSON.stringify({...c, f, u: f >= 5 ? Date.now() + Math.min(900, 30 * 2 ** (f - 5)) * 1000 : 0}));
    buf = ''; dots(); $('.pin-dots').classList.remove('no'); void d.offsetWidth; $('.pin-dots').classList.add('no'); say('PIN nije točan. Pokušaj ponovno.', true); if (f >= 5) cool();
  }
  async function press(k) {
    if (busy || !mode || $('.pin-keys').classList.contains('off') || $('.pin-keys').hidden) return;
    if (k === 'back') buf = buf.slice(0, -1); else if (k === 'ok') { if (mode !== 'set1' || buf.length < 4) return; first = buf; return show('set2'); }
    else { if (buf.length >= (mode === 'set2' ? first.length : mode === 'set1' ? 6 : cfg()?.n || 4)) return; buf += k; }
    dots(); if (mode === 'set1') { say(TXT.set1[1]); return; }
    if (mode === 'set2') { if (buf.length < first.length) return; if (buf !== first) { show('set1'); return say('PIN-ovi nisu isti. Odaberi ponovno.', true); }
      busy = true; const s = [...crypto.getRandomValues(new Uint8Array(8))].join('-'), h = await hash(buf, s); busy = false; set(K, JSON.stringify({s, h, n: buf.length, f: 0, u: 0})); stamp(); return end(true); }
    if (buf.length === cfg()?.n) check();
  }
  function forgot() {
    const Y = window.NavikeSync, on = Y && Y.get().status !== 'off'; $('.pin-keys').hidden = $('.pin-dots').hidden = true; $('[data-p=forgot]').hidden = true; $('.pin-form').hidden = false; clearInterval(tick);
    $('h2').textContent = 'Zaboravljen PIN'; say(on ? 'Upiši lozinku za sinkronizaciju. PIN će se ukloniti, a navike ostaju.' : 'Sinkronizacija na ovom uređaju nije povezana, pa se identitet ne može provjeriti. Ostaje brisanje podataka ove stranice u pregledniku, pa uvoz sigurnosne kopije.');
    $('.pin-form input').hidden = $('[data-p=reset]').hidden = !on; $('.pin-form input').value = '';
  }
  async function reset() { if (busy) return; busy = true; $('[data-p=reset]').textContent = 'Provjeravam…'; const ok = await window.NavikeSync.check($('.pin-form input').value).catch(() => false); busy = false; $('[data-p=reset]').textContent = 'Ukloni PIN'; if (!ok) return say('Lozinka nije točna.', true); set(K, null); locked = false; hide(false); end(true); window.navikeCrtaj?.(); }

  function init() {
    d = document.createElement('dialog'); d.id = 'pin'; d.tabIndex = -1; d.setAttribute('aria-labelledby', 'pin-h');
    d.innerHTML = `<div class="pin-box"><h2 id="pin-h"></h2><p class="pin-msg soft" role="status"></p><div class="pin-dots" role="img"></div>
      <div class="pin-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-p="${n}">${n}</button>`).join('')}<button type="button" class="t" data-p="back" aria-label="Obriši znamenku"><svg class="i" viewBox="0 0 24 24"><path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6"/></svg></button><button type="button" data-p="0">0</button><button type="button" class="t" data-p="ok">Dalje</button></div>
      <form class="pin-form fm" hidden><input type="password" aria-label="Lozinka za sinkronizaciju" autocomplete="off" placeholder="Lozinka za sinkronizaciju"><button class="btn p" data-p="reset">Ukloni PIN</button><button type="button" class="btn" data-p="natrag">Natrag</button></form>
      <div class="pin-end"><button type="button" data-p="forgot">Zaboravio sam PIN</button><button type="button" data-p="cancel">Odustani</button></div></div>`;
    document.body.append(d);
    d.addEventListener('click', e => { e.stopPropagation(); const k = e.target.closest('[data-p]')?.dataset.p; if (!k || k === 'reset') return; k === 'forgot' ? forgot() : k === 'natrag' ? show('unlock') : k === 'cancel' ? end(false) : press(k); });
    d.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); reset(); });
    d.addEventListener('keydown', e => { e.stopPropagation(); if (e.target.tagName === 'INPUT') return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') press('ok'); });
    d.addEventListener('cancel', e => { if (locked) e.preventDefault(); });
    d.addEventListener('close', () => { if (locked) show('unlock'); else if (mode) end(false); });
    if (locked) show('unlock');
  }
  init(); stamp(); setInterval(() => { if (!document.hidden) stamp(); }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!cfg()) return;
    if (document.hidden) { stamp(); hide(true); } // sadržaj se skriva odmah, da pri povratku ne bljesne
    else { if (!locked && !fresh()) lock(); hide(locked); stamp(); }
  });
  addEventListener('pagehide', stamp);
  addEventListener('pageshow', e => { if (e.persisted && !locked && !fresh()) lock(); });

  const ask = m => new Promise(r => { done = r; show(m); });
  window.NavikePin = {
    on: () => !!cfg(),
    async set() { if (!crypto.subtle) return false; if (cfg() && !await ask('old')) return false; return ask('set1'); },
    async off() { if (!await ask('old')) return false; set(K, null); return true; }
  };
}
