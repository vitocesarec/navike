/* ---------- Navike i izračuni ----------
   freq.t: day | days | sum (goal je ukupno u tjednu) | month (goal je ukupno u mjesecu)
   gh: povijest ciljeva [{to, goal}] - razdoblja do datuma `to` ocjenjuju se starim ciljem */
const GKINDS = ['week', 'month', 'year', 'total'];
const ENDS = ['fail', 'skip', 'done'], YMD = /^\d{4}-\d\d-\d\d$/, pzOk = l => (Array.isArray(l) ? l : []).filter(x => YMD.test(x?.a) && (!x.b || YMD.test(x.b) && x.b >= x.a));
const norm = (id, h) => {
  const lim = h.kind === 'limit', old = h.freq?.t === 'week';
  const t = old ? 'sum' : (lim ? ['sum', 'month'] : ['days', 'sum', 'month']).includes(h.freq?.t) ? h.freq.t : 'day';
  const goal = old ? h.freq.n || 3 : h.goal > 0 ? +h.goal : lim ? 0 : 1;
  return {id, name: String(h.name || 'Navika'), icon: HABIT_ICONS[h.icon] ? h.icon : 'target', color: (h.color | 0) % NC, kind: lim ? 'limit' : 'build',
    goal, unit: String(h.unit || ''), step: h.step > 0 ? +h.step : 1, freq: {t, days: Array.isArray(h.freq?.days) ? h.freq.days : []},
    time: TIMES[h.time] ? h.time : 'any', start: /^\d{4}-\d\d-\d\d$/.test(h.start) ? h.start : today,
    gh: (Array.isArray(h.gh) ? h.gh : []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x?.to) && x.goal >= 0).sort((a, b) => a.to < b.to ? -1 : 1),
    gl: Object.fromEntries(Object.keys(h.gl || {}).filter(k => h.gl[k]?.n > 0 && GKINDS.includes(h.gl[k].k || k)).map(k => [k, {k: h.gl[k].k || k, n: +h.gl[k].n, m: !lim && h.gl[k].m === 'qty' ? 'qty' : 'days', from: /^\d{4}-\d\d-\d\d$/.test(h.gl[k].from) ? h.gl[k].from : '',
      h: (Array.isArray(h.gl[k].h) ? h.gl[k].h : []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x?.to) && x.n > 0).sort((a, b) => a.to < b.to ? -1 : 1), p: (Array.isArray(h.gl[k].p) ? h.gl[k].p : []).filter(x => x?.n > 0)}])),
    wd: (w => w.length ? w : [0, 1, 2, 3, 4, 5, 6])((Array.isArray(h.wd) ? h.wd : []).filter(i => i >= 0 && i < 7)), // dani kad se radi na tjednoj ili mjesečnoj navici; zadano svi
    once: !!h.once && !lim && (t === 'sum' || t === 'month') && h.unit !== 'h' && h.unit !== 'min', // najviše jednom dnevno: dodir stavlja i skida kvačicu
    eh: (Array.isArray(h.eh) ? h.eh : []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x?.d) && ENDS.includes(x.v)).sort((a, b) => a.d < b.d ? -1 : 1), // kraj dana: [{d, v}] vrijedi za dane od d nadalje
    pz: pzOk(h.pz), // pauze: [{a, b}] od dana a do dana b; bez b pauza još traje
    archived: !!h.archived, order: +h.order || 0};
};
let cache = {};
const memo = (k, f) => k in cache ? cache[k] : cache[k] = f();
const all = () => memo('all', () => Object.keys(docs).filter(k => k.startsWith('h_')).map(k => norm(k.slice(2), docs[k])).sort((a, b) => a.order - b.order));
const active = () => all().filter(h => !h.archived);
/* Pauza: dani bez ispunjenog cilja računaju se kao preskočeni, pa ne ulaze u prosjek i ne prekidaju niz. Unosi se ne mijenjaju. */
// Uz pauzu pojedine navike postoji i pauza cijele aplikacije (dokument x_pauza, vrijedi na svim uređajima)
const appPz = () => memo('pz', () => pzOk(docs.x_pauza?.pz)), appFrom = () => appPz().find(x => !x.b)?.a, ownPause = h => h.pz.some(x => !x.b), onPause = h => ownPause(h) || !!appFrom();
const inPz = (l, a, b) => l.some(x => x.a <= b && (!x.b || x.b >= a)), paused = (h, a, b = a) => inPz(h.pz, a, b) || inPz(appPz(), a, b);
const live = () => active().filter(h => !ownPause(h));
/* Uključi ili isključi pauzu. Pauza i nastavak istog dana ne ostavljaju trag; pauza odmah nakon nastavka spaja se s prethodnom. */
const pzFlip = was => { const y = add(today, -1); return was.some(x => !x.b) ? was.flatMap(x => x.b ? [x] : x.a > y ? [] : [{a: x.a, b: y}]) : was.some(x => x.b === y) ? was.map(x => x.b === y ? {a: x.a} : x) : [...was, {a: today}]; };
const habit = id => all().find(h => h.id === id);
const entry = (h, d) => docs[`l_${h.id}_${d.slice(0, 4)}`]?.d?.['m' + d.slice(5, 7) + d.slice(8)] || {};
const L = h => h.kind === 'limit', PER = h => h.freq.t === 'sum' || h.freq.t === 'month', QUIT = h => L(h) && !h.goal, MON = h => h.freq.t === 'month', ONE = h => h.goal === 1 && !L(h) && !PER(h);
const m1 = d => d.slice(0, 7) + '-01', mAdd = (d, n) => { const [y, m] = d.split('-').map(Number); return ymd(new Date(y, m - 1 + n, 1)); };
// razdoblje navike: dan, tjedan (od ponedjeljka) ili mjesec
const pS = (h, d) => MON(h) ? m1(d) : PER(h) ? mon(d) : d;
const pAdd = (h, s, n) => MON(h) ? mAdd(s, n) : add(s, PER(h) ? 7 * n : n);
const pE = (h, s) => add(pAdd(h, s, 1), -1);
const goalAt = (h, d) => { const s = pS(h, d); return h.gh.find(x => s <= x.to)?.goal ?? h.goal; };
const sumV = (h, a, b) => { let n = 0; for (let d = a; d <= b; d = add(d, 1)) n += entry(h, d).v || 0; return n; };
const pVal = (h, d, until) => { const s = pS(h, d); if (!PER(h)) return entry(h, s).v || 0; const e = pE(h, s); return until && until < e ? sumV(h, s, until) : memo(`v${h.id}${s}`, () => sumV(h, s, e)); };
const over = (h, d) => L(h) && pVal(h, d, d) > goalAt(h, d) + .01;
const met = (h, d, until) => pVal(h, d, until) >= goalAt(h, d) - .01;
/* Kraj dana (za tjedne i mjesečne: kraj razdoblja) kad cilj nije ispunjen, odnosno kad za lošu naviku ništa nije upisano:
   fail = neuspješno, skip = preskočeno, done = ispunjeno. Računa se pri prikazu, unosi se ne mijenjaju.
   Oznaka 'ok' u unosu znači ručno potvrđen uspješan dan loše navike. */
const endDef = k => k === 'limit' ? 'done' : 'fail';
const endAt = (h, d) => h.eh.findLast(x => x.d <= d)?.v ?? endDef(h.kind);
const mark = e => e.s === 'ok' ? '' : e.s || '';
const ask = (h, d) => L(h) && endAt(h, pE(h, pS(h, d))) !== 'done'; // loša navika koja traži potvrdu
const auto = (h, d) => paused(h, d) && d >= h.start && !entry(h, d).s && !(L(h) ? over(h, d) : PER(h) ? entry(h, d).v : met(h, d)) ? 'skip' : PER(h) || d >= today || !due(h, d) || entry(h, d).s || (L(h) ? entry(h, d).v || !ask(h, d) : met(h, d)) ? '' : endAt(h, d);
const won = (h, d) => done(h, d) || auto(h, d) === 'done';
const done = (h, d) => { const e = entry(h, d); return mark(e) ? false : L(h) ? !auto(h, d) && d >= h.start && d <= today && !over(h, d) : PER(h) ? e.v > 0 : met(h, d); };
// neuspješan dan s dijelom količine i dalje vrijedi toliko koliko je napravljeno; puna količina uz oznaku neuspjeha vrijedi 0
const failR = (v, g) => v < g - .01 ? v / (g || 1) : 0;
const frac = (h, d) => mark(entry(h, d)) === 'fail' && !PER(h) && !L(h) ? failR(entry(h, d).v || 0, goalAt(h, d)) : mark(entry(h, d)) || QUIT(h) ? 0 : Math.min(1, pVal(h, d, d) / (goalAt(h, d) || 1));
const due = (h, d) => d >= h.start && (h.freq.t !== 'days' || h.freq.days.includes(dow(d)));
const state = (h, d) => { const e = entry(h, d), a = auto(h, d); return mark(e) || (over(h, d) ? 'fail' : a && (L(h) || a !== 'fail') ? a : L(h) && !PER(h) && d === today && !e.v && !e.s && ask(h, d) ? '' : done(h, d) ? 'done' : e.v > 0 ? 'part' : due(h, d) ? '' : 'no'); };

const okIn = (h, a, b) => { for (let d = a; d <= b; d = add(d, 1)) if (entry(h, d).s === 'ok') return true; return false; };
/* Učinak navike od a do b. Otvoreno razdoblje (danas, ovaj tjedan) broji se tek kad je cilj ispunjen ili granica prijeđena. */
const perf = (h, a, b) => memo(`p${h.id}${a}${b}`, () => {
  const o = {n: 0, ok: 0, sum: 0, total: 0, len: 0, fails: 0, skips: 0, over: 0, peak: 0, cells: []};
  a = a < h.start ? h.start : a; b = b > today ? today : b;
  if (a > b) return o;
  for (let s = pS(h, a); s <= b; s = pAdd(h, s, 1)) {
    const e = PER(h) ? {} : entry(h, s), v = pVal(h, s), g = goalAt(h, s), open = pE(h, s) >= today;
    const off = !e.s && paused(h, s, pE(h, s)) && (L(h) ? v <= g + .01 : v < g - .01);
    if (!off) o.total += v; o.peak = Math.max(o.peak, v);
    if (!PER(h) && !due(h, s) && !v && !e.s) { o.cells.push({s, v, g, r: 0, t: 'no'}); continue; }
    if (!off) o.len++; // pauzirani dani ne ulaze ni u prosječnu količinu
    if (e.s === 'skip' || off) { o.skips++; o.cells.push({s, v, g, r: 0, t: 'skip'}); continue; }
    let bad = e.s === 'fail' || v > g + .01 && L(h), ok = L(h) ? !bad : !e.s && v >= g - .01;
    if (!open && !e.s && (L(h) ? !v && ask(h, s) && !(PER(h) && okIn(h, s, pE(h, s))) : !ok)) { // kraj dana bez ispunjenja
      const x = endAt(h, pE(h, s)); if (x === 'skip') { o.skips++; o.cells.push({s, v, g, r: 0, t: 'skip'}); continue; } if (x === 'done') ok = true; else if (L(h)) { bad = true; ok = false; }
    }
    const r = L(h) || ok ? +ok : e.s ? e.s === 'fail' ? failR(v, g) : 0 : Math.min(1, v / (g || 1));
    if (bad && L(h)) o.over++;
    o.cells.push({s, v, g, r, open, t: ok ? L(h) && open ? 'open' : 'done' : open && !bad ? 'open' : v && !L(h) ? 'part' : 'fail'});
    if (open && (L(h) ? !bad : !ok && e.s !== 'fail')) continue;
    o.n++; o.sum += r; if (ok) o.ok++; else o.fails++;
  }
  o.score = o.n ? o.sum / o.n : null;
  return o;
});
// Nizovi: [{a, b, n}] uzastopna uspješna razdoblja; cur je niz koji još traje
const streaks = h => memo('s' + h.id, () => {
  const runs = []; let r = null;
  for (const c of perf(h, h.start, today).cells) {
    if (c.t === 'skip' || c.t === 'no' || c.t === 'open') continue;
    if (c.t === 'done') { if (r) { r.n++; r.b = c.s; } else runs.push(r = {a: c.s, b: c.s, n: 1}); } else r = null;
  }
  const best = runs.reduce((m, x) => x.n > m.n ? x : m, {n: 0});
  return {cur: r ? r.n : 0, best, runs};
});
const uw = (h, n) => MON(h) ? pl(n, 'mjesec', 'mjeseca', 'mjeseci') : PER(h) ? pl(n, 'tjedan', 'tjedna', 'tjedana') : pl(n, 'dan', 'dana', 'dana');
// Dan: dobre dnevne navike (tjedne i mjesečne imaju svoj cilj, preskočene se ne broje)
const dayScore = (d, hs = active(), key = '') => memo('d' + key + d, () => {
  let n = 0, k = 0, s = 0;
  for (const h of hs) if (!L(h) && !PER(h) && due(h, d) && entry(h, d).s !== 'skip' && auto(h, d) !== 'skip') { n++; const w = won(h, d); s += w ? 1 : frac(h, d); if (w) k++; }
  return {n, k, p: n ? s / n : null};
});
const qty = (h, v) => h.unit === 'h' ? hm(v) : h.unit ? num(v) + ' ' + h.unit : num(v) + ' ' + (v % 1 ? 'puta' : pl(v, 'put', 'puta', 'puta'));
const per = h => MON(h) ? 'mjesečno' : PER(h) ? 'tjedno' : 'dnevno';
const freqText = h => QUIT(h) ? 'Prekidam' : L(h) ? `Najviše ${qty(h, h.goal)} ${per(h)}` : PER(h) ? `${qty(h, h.goal)} ${per(h)}` : (h.goal === 1 && !h.unit ? '' : qty(h, h.goal) + ', ') + (h.freq.t === 'days' ? h.freq.days.slice().sort().map(i => DN[i]).join(', ') : h.goal === 1 && !h.unit ? 'Svaki dan' : 'svaki dan');
const stepText = h => h.unit === 'h' && h.step < 1 ? Math.round(h.step * 60) + ' min' : num(h.step);
const sd = (s, y) => fmt(s, {day: 'numeric', month: 'short', year: y ? 'numeric' : undefined});
const span = (h, c) => PER(h) ? MON(h) ? cap(fmt(c, {month: 'long', year: 'numeric'})) : `${sd(c)} – ${sd(pE(h, c))}` : sd(c);

/* ---------- Mjerač vremena ---------- (dokument x_timer, pa radi na svim uređajima) */
const TIMED = h => !L(h) && (h.unit === 'h' || h.unit === 'min');
const timer = () => { const t = docs.x_timer; return t?.h && habit(t.h) ? t : null; };
const elapsed = t => Math.max(0, (t.acc || 0) + (t.on ? Date.now() - t.at : 0));
const clock = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return (h ? h + ':' : '') + p2(Math.floor(s / 60) % 60) + ':' + p2(s % 60); };
const setTimer = x => change(() => put('x_timer', {h: '', on: false, acc: 0, at: 0, ...x}));
function stopTimer(save) {
  const t = timer(); if (!t) return;
  const h = habit(t.h), ms = elapsed(t), back = {h: t.h, on: false, acc: ms, at: 0};
  if (save && ms < 30000) { setTimer({}); return toast('Kraće od pola minute, nije spremljeno', () => setTimer(back)); }
  setTimer({});
  if (!save) return toast('Mjerenje je odbačeno', () => setTimer(back));
  const v = Math.round(ms / 60000) / (h.unit === 'h' ? 60 : 1);
  log(h, today, {v: Math.round(((entry(h, today).v || 0) + Math.max(v, h.unit === 'h' ? 1 / 60 : 1)) * 1e4) / 1e4, s: ''}, `${h.name}: dodano ${qty(h, v)}`);
}

/* ---------- Unosi ---------- */
/* Pojedini unosi dana: polje e = ["19:04|500", ...]. Zbroj v i dalje je mjerodavan: ono što nedostaje do v je unos bez vremena
   (uvoz iz Habitifyja ili starija verzija), a višak se skida od najnovijeg unosa. Vraća [{t, v, i}] od najstarijeg; i = -1 je unos bez zapisa. */
const r4 = n => Math.round(n * 1e4) / 1e4;
function logs(e) {
  const l = (Array.isArray(e.e) ? e.e : []).map((x, i) => { const [t, v] = String(x).split('|'); return {t: /^\d\d:\d\d$/.test(t) ? t : '', v: +v, i}; }).filter(x => x.v > 0);
  let d = r4((e.v || 0) - l.reduce((n, x) => n + x.v, 0));
  while (d < 0 && l.length) { const x = l.at(-1), k = Math.min(x.v, -d); x.v = r4(x.v - k); d = r4(d + k); if (!x.v) l.pop(); }
  return d > 0 ? [{t: '', v: d, i: -1}, ...l] : l;
}
const packLogs = l => l.filter(x => x.i !== -1).map(x => `${x.t}|${x.v}`);
function log(h, d, patch, msg) {
  if (d > today) return;
  if (h.once && patch.v > 1) patch = {...patch, v: 1};
  const old = entry(h, d), e = {v: old.v || 0, s: old.s || '', n: old.n || '', ...patch}, early = d < h.start && (e.v || e.s), up = r4(e.v - (old.v || 0)), x = new Date();
  if (!patch.e) e.e = packLogs(logs({v: e.v, e: [...packLogs(logs(old)), ...(up > 0 ? [`${d === today ? p2(x.getHours()) + ':' + p2(x.getMinutes()) : ''}|${up}`] : [])]}));
  if (!e.e.length && !old.e) delete e.e;
  const w = x => put(`l_${h.id}_${d.slice(0, 4)}`, {h: h.id, d: {['m' + d.slice(5, 7) + d.slice(8)]: x}});
  const was = metGoals(h), had = done(h, d);
  change(() => { w(e); if (early) put('h_' + h.id, {start: d}); });
  const hn = habit(h.id), now = hn ? metGoals(hn).filter(k => !was.includes(k)) : []; if (now.length) celebrate(now.map(k => [hn, k]));
  const undo = () => change(() => { w({v: old.v || 0, s: old.s || '', n: old.n || '', ...(e.e ? {e: old.e || []} : {})}); if (early) put('h_' + h.id, {start: h.start}); });
  if (msg) d === today && hn && !had && !L(hn) && (!PER(hn) || hn.once) && !now.length && done(hn, d) ? cheer(undo) : toast(msg, undo);
}
function addStep(h, d) {
  const e = entry(h, d), v = Math.round(((e.v || 0) + h.step) * 1e4) / 1e4;
  log(h, d, {v, s: ''}, !PER(h) && !L(h) && v >= goalAt(h, d) ? `${h.name}: dovršeno` : `${h.name}: ${qty(h, v)}${d === today ? ' danas' : ''}`);
}
function tap(h, d) {
  if (QUIT(h) && ask(h, d)) { const s = entry(h, d).s; return log(h, d, {v: 0, s: s ? '' : 'ok'}, s ? 'Oznaka uklonjena' : `${h.name}: uspješan dan`); }
  if (QUIT(h)) { const f = state(h, d) === 'fail'; return log(h, d, {v: 0, s: f ? '' : 'fail'}, f ? 'Oznaka uklonjena' : 'Zabilježeno. Sutra je novi dan.'); }
  if (TIMED(h) && d === today && !(done(h, d) && !PER(h))) { const t = timer(); if (t?.h === h.id) return stopTimer(true); if (t) stopTimer(true); return setTimer({h: h.id, on: true, at: Date.now()}); }
  if (h.once) return entry(h, d).v ? log(h, d, {v: 0, s: ''}, 'Oznaka uklonjena') : log(h, d, {v: 1, s: ''}, `${h.name}: napravljeno`);
  if (ONE(h)) return done(h, d) ? log(h, d, {v: 0, s: ''}, 'Oznaka uklonjena') : log(h, d, {v: 1, s: ''}, `${h.name}: dovršeno`);
  if (!PER(h) && !L(h) && done(h, d)) return logSheet(h, d);
  if (h.unit) return addSheet(h, d);
  addStep(h, d);
}

