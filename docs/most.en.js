/* Spremište i sinkronizacija za samostalnu aplikaciju Navike (Android i PC).
   Nudi ista sučelja koja aplikacija koristi u Claudeu (window.claude), a podatke drži na uređaju.

   Zapis je skup jedinica: u[dok][polje] = [vrijeme, vrijednost] ili [vrijeme] za obrisano polje, del[dok] = vrijeme brisanja.
   Kod dnevnika (l_*) jedinica je jedan dan, kod navika jedno polje. Pri spajanju dvaju uređaja za svaku jedinicu vrijedi novije vrijeme,
   pa se unosi za različite dane ili navike nikad ne gube.

   U Firebaseu svaki uređaj piše samo svoj šifrirani zapis na /navike/<tajna>/<uređaj>, a čita zapise ostalih. Tajna i ključ izvode se iz lozinke. */
{
  const M = window.RitamMost, J = JSON.stringify, KEY = 'navike', enc = new TextEncoder(), dec = new TextDecoder();
  window.RITAM_APP = M || /Android|iPhone|iPad/.test(navigator.userAgent) ? 'mobitel' : 'pc';
  const parse = t => { try { const o = JSON.parse(t); return isO(o) ? o : null; } catch { return null; } };
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), copy = v => JSON.parse(J(v));
  const disk = M ? {load: () => parse(M.ucitaj(false)) || parse(M.ucitaj(true)), save: t => M.spremi(t), seed: () => parse(M.pocetni())}
    : {load: () => parse(localStorage.getItem(KEY)), save: t => { try { localStorage.setItem(KEY, t); return true; } catch { return false; } }, seed: () => null};
  const LOCAL = id => id === 'x_prefs'; // sortiranje i otvorene cjeline pamte se za svaki uređaj posebno

  /* ---------- Zapis ---------- */
  const flat = (id, d) => { if (id === 'x_timer') return {'*': d}; const o = {}; for (const k in d) if (k === 'd' && id[0] === 'l' && isO(d.d)) for (const x in d.d) o['d/' + x] = d.d[x]; else o[k] = d[k]; return o; };
  const build = (id, u) => { let n = 0; const d = id[0] === 'l' ? {d: {}} : {}; for (const k in u) if (u[k].length > 1) { n++; if (k === '*') return copy(u[k][1]); if (k.startsWith('d/')) d.d[k.slice(2)] = copy(u[k][1]); else d[k] = copy(u[k][1]); } return !n || id[0] === 'h' && !('name' in d) ? null : d; };
  let S, st = {};
  const fresh = () => ({v: 2, u: {}, del: {}, loc: {}, clk: 1, dev: [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''), rev: 0, sent: 0, cfg: null, at: 0});
  const fromDocs = docs => { const s = fresh(); for (const id in docs) if (isO(docs[id])) { if (LOCAL(id)) s.loc[id] = docs[id]; else { const f = flat(id, docs[id]), u = s.u[id] = {}; for (const k in f) u[k] = [1, f[k]]; } } s.rev = 1; return s; };
  const open = () => { st = copy(S.loc); for (const id in S.u) { const d = build(id, S.u[id]); if (d) st[id] = d; } };
  const raw = disk.load();
  S = raw ? raw.v === 2 && isO(raw.u) ? {...fresh(), ...raw} : fromDocs(raw) : fromDocs(disk.seed() || {});
  open(); 
  // sprema se odmah nakon iscrtavanja, da dodir ne čeka disk; kad aplikacija ode u pozadinu, sprema se bez čekanja
  let pend = 0;
  const flush = () => { if (!pend) return true; clearTimeout(pend); pend = 0; const ok = disk.save(J(S)); if (!ok) window.navikeGreska?.('The change wasn’t saved. Check if the device has free space.'); return ok; };
  const persist = () => { pend ||= setTimeout(flush, 80); };
  addEventListener('pagehide', flush); if (!raw || raw.v !== 2) { persist(); flush(); }

  const clock = () => S.clk = Math.max(Date.now(), S.clk + 1);
  const merge = o => { // spaja tuđi zapis u naš; vraća promijenjene dokumente
    const ch = new Set();
    for (const id in o.del || {}) if (o.del[id] > (S.del[id] || 0)) { S.del[id] = o.del[id]; S.clk = Math.max(S.clk, o.del[id]); const u = S.u[id]; for (const k in u) if (u[k][0] <= S.del[id]) delete u[k]; ch.add(id); }
    for (const id in o.u || {}) if (!LOCAL(id)) for (const k in o.u[id]) {
      const b = o.u[id][k], a = S.u[id]?.[k]; if (!Array.isArray(b) || b[0] <= (S.del[id] || 0)) continue;
      if (!a || b[0] > a[0] || b[0] === a[0] && J(b) > J(a)) { (S.u[id] ??= {})[k] = b; S.clk = Math.max(S.clk, b[0]); ch.add(id); }
    }
    for (const id of ch) { const d = S.u[id] && build(id, S.u[id]); if (d) st[id] = d; else delete st[id]; }
    return ch.size;
  };

  let cb = null;
  const snap = new Map(), view = id => { let x = snap.get(id); if (!x || x[0] !== st[id]) snap.set(id, x = [st[id], copy(st[id])]); return x[1]; };
  const fire = () => cb && cb({docs: Object.keys(st).map(id => ({id, data: () => view(id)})), metadata: {fromCache: false}});
  const deep = (a, b) => { for (const k in b) a[k] = isO(b[k]) ? deep(isO(a[k]) ? a[k] : {}, b[k]) : b[k]; return a; };
  const write = (id, f) => {
    const d = f(st[id] && copy(st[id]));
    if (LOCAL(id)) { if (d) S.loc[id] = d; else delete S.loc[id]; }
    else {
      const t = clock();
      if (!d) { S.del[id] = t; delete S.u[id]; }
      else { const n = flat(id, d), u = S.u[id] ??= {}; for (const k in n) if (!u[k] || u[k].length < 2 || J(u[k][1]) !== J(n[k])) u[k] = [t, n[k]]; for (const k in u) if (!(k in n) && u[k].length > 1) u[k] = [t]; }
      S.rev++;
    }
    persist();
    if (d) st[id] = d; else delete st[id];
    fire(); if (!LOCAL(id)) soon();
  };
  const col = {
    doc: id => ({set: async d => write(id, () => copy(d)), update: async d => write(id, o => deep(o || {}, copy(d))), delete: async () => write(id, () => null)}),
    onSnapshot: f => { cb = f; setTimeout(fire); return () => { cb = null; }; }
  };
  const save = async o => {
    if (M) return M.izvezi(o.filename, o.data);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([o.data], {type: 'application/json'})); a.download = o.filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const api = {db: {collection: () => col}, user: {id: async () => 'ja'}, downloads: {save}};
  window.claude = {use: async n => api[n] || null};
  if (!M) addEventListener('storage', e => { const o = e.key === KEY && parse(e.newValue); if (!o?.u) return; const was = J(S.cfg); merge(o); S.rev = Math.max(S.rev, o.rev); S.sent = Math.max(S.sent, o.sent); S.loc = o.loc; S.cfg = o.cfg; S.at = o.at; for (const k in S.loc) st[k] = copy(S.loc[k]); fire(); if (J(S.cfg) !== was) listen(); });

  if (!M && /^https?:$/.test(location.protocol)) { navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.register('sw.js', {updateViaCache: 'none'}).then(r => { const u = () => document.hidden || r.update().catch(() => {}); u(); document.addEventListener('visibilitychange', u); }).catch(() => {}); }

  /* ---------- Sinkronizacija ---------- */
  const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const pipe = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
  const hostOf = s => { const h = String(s).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, ''); return /^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/.test(h) ? h : ''; };
  const derive = async (host, pass) => {
    const k = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('navike:1:' + host), iterations: 600000}, k, 512));
    return {host, key: b64(b.subarray(0, 32)), path: [...b.subarray(32)].map(x => x.toString(16).padStart(2, '0')).join('')};
  };
  const aes = c => crypto.subtle.importKey('raw', unb(c.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const pack = async (c, o) => { const n = crypto.getRandomValues(new Uint8Array(12)); return {n: b64(n), d: b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: n}, await aes(c), await pipe(enc.encode(J(o)), CompressionStream))))}; };
  const unpack = async (c, x) => JSON.parse(dec.decode(await pipe(new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb(x.n)}, await aes(c), unb(x.d))), DecompressionStream)));
  const url = (c, p = '') => `https://${c.host}/navike/${c.path}${p}.json`;
  const call = async (u, o) => {
    let r; try { r = await fetch(u, {cache: 'no-store', ...o}); } catch { throw {k: 'net', m: 'No connection to the database. Changes are waiting and will be sent automatically.'}; }
    if (r.status === 401 || r.status === 403) throw {k: 'auth', m: 'The database denies access. Check that the rules are pasted and published.'};
    if (r.status === 404 || r.status === 423) throw {k: 'url', m: 'Database not found. Check the address.'};
    if (!r.ok) throw {k: 'net', m: 'The database isn’t responding right now. I’ll try again.'};
    return r.json();
  };
  let status = S.cfg ? 'wait' : 'off', msg = '', es = null, timer = 0, retry = 0, busy = null, seen = {}, subs = null;
  const tell = (s, m = '') => { status = s; msg = m; subs && subs(); };
  const okNow = () => { S.at = Date.now(); persist(); tell('ok'); };
  const take = async (c, all) => { // zapisi drugih uređaja
    let ch = 0, bad = 0, n = 0;
    for (const dev in all || {}) { const x = all[dev]; if (dev === S.dev || !x?.d) continue; n++; if (seen[dev] === x.n) continue; try { const o = await unpack(c, x); if (S.cfg !== c && S.cfg?.path !== c.path) return n; ch += merge(o); seen[dev] = x.n; } catch { bad++; } }
    if (ch) { persist(); fire(); }
    if (bad) throw {k: 'bad', m: 'Some data in the database can’t be read. If it keeps happening, turn sync off and connect again.'};
    return n;
  };
  const push = async c => { while (S.sent < S.rev) { const rev = S.rev, x = await pack(c, {u: S.u, del: S.del}), body = J(x); await call(url(c, '/' + S.dev), {method: 'PUT', body, keepalive: body.length < 60000}); S.sent = rev; } };
  // jedan prolaz: povuci tuđe, pošalji svoje
  const sync = () => busy ??= (async () => {
    const c = S.cfg; if (!c) return;
    try { tell('wait'); await take(c, await call(url(c))); await push(c); if (S.cfg) okNow(); }
    catch (e) { if (S.cfg) { tell(e.k === 'net' ? 'net' : 'err', e.m || 'Sync failed.'); if (!e.k) console.error(e); again(); } }
  })().finally(() => { busy = null; });
  const again = () => { clearTimeout(retry); retry = setTimeout(() => { if (!document.hidden) sync(); }, 30000); };
  const soon = () => { if (!S.cfg) return; clearTimeout(timer); timer = setTimeout(async () => { await busy; const c = S.cfg; if (!c) return; try { await push(c); okNow(); } catch (e) { tell(e.k === 'net' ? 'net' : 'err', e.m); again(); } }, 900); };
  const quiet = () => { es?.close(); es = null; };
  const listen = () => { // promjene s drugih uređaja stižu odmah dok je aplikacija otvorena
    quiet(); const c = S.cfg; if (!c || document.hidden) return; sync();
    try { es = new EventSource(url(c)); } catch { return; }
    const on = async e => { try { const {path, data} = JSON.parse(e.data), dev = path.slice(1).split('/')[0]; if (path === '/' ) await take(c, data); else if (data?.d) await take(c, {[dev]: data}); else return; if (S.cfg && S.sent >= S.rev) okNow(); } catch (x) { if (x?.m) tell('err', x.m); } };
    es.addEventListener('put', on); es.addEventListener('patch', () => sync());
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); if (!S.cfg) return; if (document.hidden) { clearTimeout(timer); quiet(); push(S.cfg).catch(() => {}); } else listen(); });
  addEventListener('online', listen); setInterval(() => { if (S.cfg && !document.hidden && (!es || es.readyState === 2)) listen(); }, 60000);

  window.NavikeSync = {
    get: () => ({status, msg, host: S.cfg?.host || '', at: S.at, wait: S.sent < S.rev}),
    on: f => { subs = f; },
    now: () => sync(),
    check: async pass => !!S.cfg && (await derive(S.cfg.host, pass)).path === S.cfg.path, // je li to lozinka kojom je uređaj povezan
    async connect(u, pass) { // vraća broj drugih uređaja u bazi
      const host = hostOf(u); if (!host) throw {m: 'That isn’t a Firebase database address. It ends in firebasedatabase.app or firebaseio.com.'};
      if (pass.trim().length < 10) throw {m: 'The password must have at least 10 characters.'};
      if (!crypto.subtle || !window.CompressionStream) throw {m: 'This browser doesn’t support encryption. Update it and try again.'};
      const c = await derive(host, pass), all = await call(url(c)); S.cfg = c; S.sent = 0; if (!S.rev) S.rev = 1; seen = {};
      try { const n = await take(c, all); await push(c); okNow(); listen(); return n; } catch (e) { S.cfg = null; persist(); tell('off'); throw e; }
    },
    off() { quiet(); clearTimeout(timer); clearTimeout(retry); S.cfg = null; S.at = 0; seen = {}; persist(); tell('off'); }
  };
  if (S.cfg) listen();
}
