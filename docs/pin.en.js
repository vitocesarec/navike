/* Zaključavanje PIN-om. Vrijedi za ovaj uređaj i ne sinkronizira se.
   PIN se ne sprema, nego samo njegov sažetak (PBKDF2). Skriva zaslon, ali ne šifrira podatke na uređaju.
   Otisak prsta (ili Windows Hello) je prečac do istog otključavanja: provjerava ga sam uređaj (WebAuthn), a PIN uvijek ostaje.
   Ako se aplikacija napusti na manje od MIN, ostaje otključana, i kad je u međuvremenu zatvorena. */
{
  const F = 'navike.otisak', K = 'navike.pin', T = 'navike.zadnje', MIN = 60000, R = document.documentElement, get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const cfg = () => { try { const c = JSON.parse(get(K)); return c?.h && c.s && c.n ? c : null; } catch { return null; } };
  const hash = async (pin, s) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('navike-pin:' + s), iterations: 250000}, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const fresh = () => { const d = Date.now() - +(get(T) || 0); return d >= 0 && d < MIN; };
  let locked = !!cfg() && !fresh(), mode = '', buf = '', first = '', busy = false, done = null, tick = 0;
  const stamp = () => { if (!locked && cfg()) set(T, String(Date.now())); };
  const hide = on => R.classList.toggle('zak', on);
  hide(locked);

  // otisak: uređaj čuva ključ, ovdje je samo njegova oznaka
  const rnd = n => crypto.getRandomValues(new Uint8Array(n)), fp = () => !!cfg() && !!get(F);
  let can = false, ac = null, want = false;
  window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(x => can = x).catch(() => {});
  async function finger(auto) {
    if (ac || mode !== 'unlock' || !fp()) return; const c = ac = new AbortController(); let ok = false;
    try { const r = await navigator.credentials.get({signal: c.signal, publicKey: {challenge: rnd(32), allowCredentials: [{type: 'public-key', id: Uint8Array.from(atob(get(F)), x => x.charCodeAt(0)), transports: ['internal']}], userVerification: 'required', timeout: 60000}}); ok = !!(new Uint8Array(r.response.authenticatorData)[32] & 4); } catch {}
    if (ac === c) ac = null; if (c.signal.aborted || mode !== 'unlock') return;
    if (ok) { set(K, JSON.stringify({...cfg(), f: 0, u: 0})); return open(); }
    if (wait() <= 0) say(auto ? 'Enter PIN or tap the fingerprint' : 'Fingerprint not recognised. Enter PIN or try again.', !auto);
  }
  // pri zaključavanju se otisak ponudi jednom, čim je zaslon vidljiv
  const offer = () => { if (want && d && mode === 'unlock' && !document.hidden) { want = false; finger(true); } };
  async function fpSet(on) {
    if (!on) { set(F, null); return true; } if (!cfg()) return false;
    try { const c = await navigator.credentials.create({publicKey: {challenge: rnd(32), rp: {name: 'Habits'}, user: {id: rnd(16), name: 'Habits', displayName: 'Habits'}, pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}], authenticatorSelection: {authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged'}, timeout: 60000, attestation: 'none'}}); set(F, btoa(String.fromCharCode(...new Uint8Array(c.rawId)))); return fp(); } catch { return false; }
  }

  let d = null;
  const $ = s => d.querySelector(s), wait = () => Math.max(0, (cfg()?.u || 0) - Date.now());
  const TXT = {unlock: ['Habits are locked', 'Enter PIN'], old: ['Confirm PIN', 'Enter your current PIN'], set1: ['New PIN', 'Choose 4 to 6 digits'], set2: ['Repeat PIN', 'Enter the same PIN again']};
  function dots() { const c = cfg(), n = mode === 'unlock' || mode === 'old' ? c?.n || 4 : mode === 'set2' ? first.length : Math.max(4, buf.length); $('.pin-dots').innerHTML = Array.from({length: n}, (_, i) => `<i class="${i < buf.length ? 'on' : ''}"></i>`).join(''); $('.pin-dots').setAttribute('aria-label', `Digits entered: ${buf.length}`); const ok = $('[data-p=ok]'); ok.style.visibility = mode === 'set1' ? '' : 'hidden'; ok.disabled = buf.length < 4; const f = mode === 'unlock' && fp(); ok.hidden = f; $('[data-p=fp]').hidden = !f; }
  const say = (t, bad) => { const e = $('.pin-msg'); e.textContent = t; e.classList.toggle('err', !!bad); };
  const hint = () => mode === 'unlock' && fp() ? 'Enter PIN or tap the fingerprint' : TXT[mode][1];
  function cool() { clearInterval(tick); const go = () => { const w = wait(); $('.pin-keys').classList.toggle('off', w > 0); if (w > 0) say(`Too many attempts. Wait ${Math.ceil(w / 1000)} s.`, true); else { clearInterval(tick); if (mode === 'unlock' || mode === 'old') say(hint()); } }; if (wait() > 0) { tick = setInterval(go, 500); go(); } else $('.pin-keys').classList.remove('off'); }
  function show(m) { mode = m; buf = ''; $('h2').textContent = TXT[m][0]; say(hint()); $('[data-p=forgot]').hidden = m !== 'unlock'; $('[data-p=cancel]').hidden = m === 'unlock'; $('.pin-form').hidden = true; $('.pin-keys').hidden = false; $('.pin-dots').hidden = false; dots(); if (!d.open) d.showModal(); if (m === 'unlock' || m === 'old') cool(); else $('.pin-keys').classList.remove('off'); d.focus({preventScroll: true}); offer(); }
  function end(r) { clearInterval(tick); ac?.abort(); ac = null; want = false; mode = ''; buf = first = ''; if (d.open) d.close(); const f = done; done = null; f?.(r); }
  const open = () => { locked = false; hide(false); stamp(); end(true); };
  const lock = () => { if (!cfg() || locked) return; locked = want = true; hide(true); const f = done; done = null; f?.(false); if (d) show('unlock'); };
  async function check() {
    busy = true; const c = cfg(), ok = c && await hash(buf, c.s) === c.h; busy = false;
    if (ok) { set(K, JSON.stringify({...c, f: 0, u: 0})); return mode === 'unlock' ? open() : end(true); }
    const f = (c.f || 0) + 1; set(K, JSON.stringify({...c, f, u: f >= 5 ? Date.now() + Math.min(900, 30 * 2 ** (f - 5)) * 1000 : 0}));
    buf = ''; dots(); $('.pin-dots').classList.remove('no'); void d.offsetWidth; $('.pin-dots').classList.add('no'); say('Wrong PIN. Try again.', true); if (f >= 5) cool();
  }
  async function press(k) {
    if (busy || !mode || $('.pin-keys').classList.contains('off') || $('.pin-keys').hidden) return;
    if (k === 'back') buf = buf.slice(0, -1); else if (k === 'ok') { if (mode !== 'set1' || buf.length < 4) return; first = buf; return show('set2'); }
    else { if (buf.length >= (mode === 'set2' ? first.length : mode === 'set1' ? 6 : cfg()?.n || 4)) return; buf += k; }
    dots(); if (mode === 'set1') { say(TXT.set1[1]); return; }
    if (mode === 'set2') { if (buf.length < first.length) return; if (buf !== first) { show('set1'); return say('The PINs don’t match. Choose again.', true); }
      busy = true; const s = [...crypto.getRandomValues(new Uint8Array(8))].join('-'), h = await hash(buf, s); busy = false; set(K, JSON.stringify({s, h, n: buf.length, f: 0, u: 0})); stamp(); return end(true); }
    if (buf.length === cfg()?.n) check();
  }
  function forgot() {
    const Y = window.NavikeSync, on = Y && Y.get().status !== 'off'; $('.pin-keys').hidden = $('.pin-dots').hidden = true; $('[data-p=forgot]').hidden = true; $('.pin-form').hidden = false; clearInterval(tick);
    $('h2').textContent = 'Forgot PIN'; say(on ? 'Enter your sync password. The PIN will be removed and your habits stay.' : 'Sync isn’t connected on this device, so we can’t check it’s you. The remaining way is to clear this site’s data in the browser and import a backup.');
    $('.pin-form input').hidden = $('[data-p=reset]').hidden = !on; $('.pin-form input').value = '';
  }
  async function reset() { if (busy) return; busy = true; $('[data-p=reset]').textContent = 'Checking…'; const ok = await window.NavikeSync.check($('.pin-form input').value).catch(() => false); busy = false; $('[data-p=reset]').textContent = 'Remove PIN'; if (!ok) return say('Wrong password.', true); set(K, null); set(F, null); locked = false; hide(false); end(true); window.navikeCrtaj?.(); }

  function init() {
    d = document.createElement('dialog'); d.id = 'pin'; d.tabIndex = -1; d.setAttribute('aria-labelledby', 'pin-h');
    d.innerHTML = `<div class="pin-box"><h2 id="pin-h"></h2><p class="pin-msg soft" role="status"></p><div class="pin-dots" role="img"></div>
      <div class="pin-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-p="${n}">${n}</button>`).join('')}<button type="button" class="t" data-p="back" aria-label="Delete digit"><svg class="i" viewBox="0 0 24 24"><path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6"/></svg></button><button type="button" data-p="0">0</button><button type="button" class="t" data-p="ok">Next</button><button type="button" class="t fp" data-p="fp" aria-label="Unlock with fingerprint" hidden><svg class="i" viewBox="0 0 24 24"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg></button></div>
      <form class="pin-form fm" hidden><input type="password" aria-label="Sync password" autocomplete="off" placeholder="Sync password"><button class="btn p" data-p="reset">Remove PIN</button><button type="button" class="btn" data-p="natrag">Back</button></form>
      <div class="pin-end"><button type="button" data-p="forgot">I forgot my PIN</button><button type="button" data-p="cancel">Cancel</button></div></div>`;
    document.body.append(d);
    d.addEventListener('click', e => { e.stopPropagation(); const k = e.target.closest('[data-p]')?.dataset.p; if (!k || k === 'reset') return; k === 'forgot' ? forgot() : k === 'natrag' ? show('unlock') : k === 'cancel' ? end(false) : k === 'fp' ? finger() : press(k); });
    d.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); reset(); });
    d.addEventListener('keydown', e => { e.stopPropagation(); if (e.target.tagName === 'INPUT') return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') press('ok'); });
    d.addEventListener('cancel', e => { if (locked) e.preventDefault(); });
    d.addEventListener('close', () => { if (locked) show('unlock'); else if (mode) end(false); });
    if (locked) { want = true; show('unlock'); }
  }
  init(); stamp(); setInterval(() => { if (!document.hidden) stamp(); }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!cfg()) return;
    if (document.hidden) { stamp(); hide(true); } // sadržaj se skriva odmah, da pri povratku ne bljesne
    else { if (!locked && !fresh()) lock(); hide(locked); stamp(); offer(); }
  });
  addEventListener('pagehide', stamp);
  addEventListener('pageshow', e => { if (e.persisted && !locked && !fresh()) lock(); });

  const ask = m => new Promise(r => { done = r; show(m); });
  window.NavikePin = {
    on: () => !!cfg(),
    async set() { if (!crypto.subtle) return false; if (cfg() && !await ask('old')) return false; return ask('set1'); },
    async off() { if (!await ask('old')) return false; set(K, null); set(F, null); return true; },
    fp, can: () => can, fpSet
  };
}
