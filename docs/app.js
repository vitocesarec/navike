{
/* ---------- Pomoćne funkcije ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg = (p, c = 'i') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${p || ''}</svg>`;
const ui = n => svg(UI_ICONS[n] || HABIT_ICONS[n]);
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
// novi dan počinje u dayH sati (dokument x_dan, vrijedi na svim uređajima); ono prije toga pripada prethodnom danu
let dayH = 0;
const now = () => { const x = new Date(); if (x.getHours() < dayH) x.setDate(x.getDate() - 1); return ymd(x); };
const dow = s => (D(s).getDay() + 6) % 7;               // 0 = ponedjeljak
const mon = s => add(s, -dow(s));
const DN = ['pon', 'uto', 'sri', 'čet', 'pet', 'sub', 'ned'];
// Intl je spor za stvaranje, pa se oblici i gotovi nazivi datuma čuvaju
const DF = new Map(), DT = new Map(), NF = new Intl.NumberFormat('hr-HR');
const fmt = (s, o) => { const k = JSON.stringify(o), q = s + k; let v = DT.get(q); if (v === undefined) { let f = DF.get(k); if (!f) DF.set(k, f = new Intl.DateTimeFormat('hr-HR', o)); DT.set(q, v = f.format(D(s))); } return v; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, a, b, c) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t > 1 && t < 5 && (h < 12 || h > 14) ? b : c; };
const num = n => NF.format(Math.round(n * 100) / 100);
const toNum = s => { const m = /^\s*(\d+):(\d{1,2})\s*$/.exec(s); if (m) return +m[1] + m[2] / 60; const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const hm = v => { const t = Math.round(v * 60), h = Math.floor(t / 60), m = t % 60; return h && m ? `${h} h ${m} min` : m ? `${m} min` : `${h} h`; };
const inp = (h, v) => h.unit === 'h' && v % 1 ? `${Math.floor(Math.round(v * 60) / 60)}:${p2(Math.round(v * 60) % 60)}` : String(Math.round(v * 100) / 100).replace('.', ',');
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const merge = (a, b) => { const o = {...a}; for (const k in b) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
const pct1 = x => NF.format(Math.round(x * 1000) / 10) + ' %';
const NC = 12; // broj boja u index.html (.c0 do .c11)

const TIMES = {any: ['Bilo kad', 'layers'], morning: ['Jutro', 'sunrise'], afternoon: ['Poslijepodne', 'sun'], evening: ['Večer', 'moon']};
const TPL = [
  {name: 'Popiti vodu', icon: 'droplet', color: 0, goal: 8, unit: 'čaša', time: 'any'},
  {name: 'Čitati', icon: 'book-open', color: 2, goal: 20, unit: 'min', step: 10, time: 'evening'},
  {name: 'Trening', icon: 'dumbbell', color: 7, goal: 3, freq: {t: 'sum'}, time: 'afternoon'},
  {name: 'Učiti jezik', icon: 'languages', color: 4, goal: 15, unit: 'min', step: 5, time: 'any'},
  {name: 'Šetnja', icon: 'footprints', color: 5, time: 'afternoon'},
  {name: 'Na vrijeme u krevet', icon: 'bed', color: 1, time: 'evening'}
];

/* ---------- Stanje i spremanje ----------
   Svaka navika je dokument h_<id>; dnevni unosi su u l_<id>_<godina>, polje d.m<MMDD> = {v, s, n}
   v = količina, s = '' | 'skip' | 'fail', n = bilješka. x_timer je mjerač koji trenutačno radi.
   kind: 'build' (gradim) ili 'limit' (ograničavam: goal je najviša dopuštena količina, 0 = prestajem) */
const S = {view: 'danas', date: now(), f: 'all', fv: '', sel: null, dm: 'm', dp: '', dt: 'stat', hn: 30, tab: 'good', per: {k: 'all'}, pf: 'all|'};
let server = {}, ops = {}, fly = {}, docs = {}, col = null, ready = false, mode = 'load', busy = {}, form = null, today = now(), desk = null, dl = null;
let waitReady; const whenReady = new Promise(r => waitReady = r);

const overlay = (base, op) => { if (!op) return base; if (op.del) base = undefined; return op.p ? merge(base || {}, op.p) : base; };
// vraća true ako se išta promijenilo; izračuni se brišu samo kad se promijene navike ili unosi
const eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
// prijelaz na novi dan ili pomak početka dana
function newDay() { const n = now(); if (n === today) return false; if (S.date === today) S.date = n; today = n; cache = {}; return true; }
function rebuild() {
  const old = docs; docs = {};
  for (const id of new Set([...Object.keys(server), ...Object.keys(ops), ...Object.keys(fly)])) {
    const v = overlay(overlay(server[id], fly[id]), ops[id]);
    if (v) docs[id] = v;
  }
  const ch = [...new Set([...Object.keys(old), ...Object.keys(docs)])].filter(k => !eq(old[k], docs[k]));
  if (ch.some(k => k[0] !== 'x' || k === 'x_pauza')) cache = {};
  dayH = Math.max(0, Math.min(12, docs.x_dan?.h | 0)); const nd = newDay();
  return nd || ch.length > 0;
}
function put(id, p) { const o = ops[id] || {}; ops[id] = {del: o.del, p: merge(o.p || {}, p)}; flush(id); }
function del(id) { ops[id] = {del: true, p: null}; flush(id); }
async function flush(id) {
  if (busy[id]) return;
  busy[id] = 1;
  while (ops[id]) {
    const op = fly[id] = ops[id]; delete ops[id];
    const run = async () => {
      if (mode !== 'demo') await whenReady;
      if (!col) return;
      const ref = col.doc(id);
      if (op.del) await ref.delete();
      if (op.p) await (server[id] && !op.del ? ref.update(op.p) : ref.set(op.p));
    };
    try { await run().catch(async e => { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 700 + Math.random() * 800)); await run(); });
      const v = overlay(server[id], op); if (v) server[id] = v; else delete server[id];
    } catch (e) { console.error(e); toast('Spremanje nije uspjelo. Provjeri vezu i pokušaj ponovno.'); }
    delete fly[id];
  }
  busy[id] = 0; if (rebuild()) render();
}
const change = fn => { fn(); rebuild(); render(); };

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

/* ---------- Dijelovi prikaza ---------- */
const ring = (p, size, w, c = 'var(--blue)') => { const r = (size - w) / 2, l = 2 * Math.PI * r; return `<svg class="r" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/>${p > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${l * p} ${l}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}</svg>`; };
const ico = (h, p, bad) => `<span class="ic c${h.color}">${p > 0 ? ring(p, 44, 3, bad ? 'var(--red)' : 'var(--c)') : ''}${svg(HABIT_ICONS[h.icon])}</span>`;
const filters = () => [['all', '', 'Sve navike', 'list-checks']];
const isF = (f, v) => S.view === 'danas' && S.f === f && S.fv === v;
const tabs = [['danas', 'Danas', 'circle-check'], ['napredak', 'Napredak', 'chart-column'], ['navike', 'Navike', 'layout-list'], ['postavke', 'Postavke', 'settings']];
const seg = (a, l, cur, lab) => `<div class="seg" role="group" aria-label="${lab}">${l.map(([x, n]) => `<button type="button" data-a="${a}" data-v="${x}" aria-pressed="${cur === x}">${n}</button>`).join('')}</div>`;
const selBox = (id, l, cur, lab) => `<select id="${id}" aria-label="${lab}">${l.map(([v, n]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const fold = (k, title, body, right = '', shutBy = false) => { const c = docs.x_prefs?.cl?.[k] ?? shutBy; return `<section class="fold"><div class="fh"><button data-a="fold" data-v="${k}" data-n="${c ? 0 : 1}" aria-expanded="${!c}">${ui('chevron-right')}<h2>${title}</h2></button>${right}</div>${c ? '' : body}</section>`; };
const trio = l => `<div class="trio">${l.map(([n, v]) => `<div><small>${n}</small><b>${v}</b></div>`).join('')}</div>`;

function spark(vals, c = 'var(--c)') {
  if (vals.length < 2) return '';
  const w = 120, h = 44, x = i => i / (vals.length - 1) * (w - 6) + 3, y = v => h - 4 - v * (h - 8), p = curve(vals.map((v, i) => [x(i), y(v)]));
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${p}L${x(vals.length - 1)},${h}L3,${h}Z" fill="${c}" opacity=".13"/><path d="${p}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(vals.length - 1)}" cy="${y(vals.at(-1))}" r="3.500" fill="${c}"/></svg>`;
}
// prosjeci po jednakim skupinama, najviše 20 točaka
const squeeze = (v, max = 20) => { const k = Math.ceil(v.length / max), o = []; for (let e = v.length; e > 0; e -= k) { const g = v.slice(Math.max(0, e - k), e); o.unshift(g.reduce((a, b) => a + b, 0) / g.length); } return o; };
// stupci razdoblja s ciljem ili granicom kao crticom
function pbars(h, cells, big) {
  const mx = Math.max(...cells.map(c => Math.max(c.v, c.g)), .01);
  return `<div class="pb ${big ? 'big' : ''}">${cells.map(c => { const bad = L(h) && c.v > c.g + .01, k = x => (x / mx * 100).toFixed(1); return `<div title="${span(h, c.s)}: ${esc(qty(h, c.v))}, ${L(h) ? 'granica' : 'cilj'} ${esc(qty(h, c.g))}">${bad ? `<i class="rd" style="height:${k(c.v - c.g)}%"></i>` : ''}<i class="${c.v ? '' : 'z'} ${!L(h) && c.t !== 'done' ? 'dim' : ''}" style="height:${k(bad ? c.g : c.v)}%"></i><s style="bottom:${k(c.g)}%"></s></div>`; }).join('')}</div>`;
}
/* Uspješnost kroz vrijeme. Dani su prosjek zadnjih 7 dana, jer bi pojedinačni dani skakali između 0 i 100 %. */
const GS = [['d', 'Dani'], ['w', 'Tjedni'], ['m', 'Mjeseci']], gsOf = h => { const g = docs.x_prefs?.gs || 'w'; return h && MON(h) ? 'm' : h && PER(h) && g === 'd' ? 'w' : g; };
const series = (h, a, b, g = gsOf(h)) => memo(`g${g}${h.id}${a}${b}`, () => {
  const o = []; a = a < h.start ? h.start : a; b = b > today ? today : b;
  if (g === 'd') { const c = new Map(perf(h, h.start, today).cells.filter(c => c.t !== 'no' && c.t !== 'skip' && !(c.open && c.t === 'open')).map(c => [c.s, c.r])); for (let d = a; d <= b; d = add(d, 1)) { let n = 0, k = 0; for (let i = 0; i < 7; i++) { const v = c.get(add(d, -i)); if (v != null) { n++; k += v; } } if (n && c.has(d)) o.push({n: `7 dana do ${sd(d)}`, x: `${+d.slice(8)}.${+d.slice(5, 7)}.`, v: k / n}); } }
  else for (let s = g === 'w' ? mon(a) : m1(a); s <= b; s = g === 'w' ? add(s, 7) : mAdd(s, 1)) { const e = g === 'w' ? add(s, 6) : add(mAdd(s, 1), -1), v = perf(h, s, e).score; if (v != null) o.push({n: g === 'w' ? `${sd(s)} – ${sd(e)}` : cap(fmt(s, {month: 'long', year: 'numeric'})), x: g === 'w' ? `${+s.slice(8)}.${+s.slice(5, 7)}.` : fmt(s, {month: 'short'}).replace('.', ''), v}); }
  return o;
});
// monotona kubična krivulja: glatka je, ali nikad ne prelazi ispod 0 ni iznad 100 %
function curve(p) {
  const n = p.length; if (n < 2) return ''; const d = [], m = [], f = x => x.toFixed(1);
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return `M${f(p[0][0])},${f(p[0][1])}` + p.slice(1).map((q, i) => { const a = p[i], k = (q[0] - a[0]) / 3; return `C${f(a[0] + k)},${f(a[1] + m[i] * k)} ${f(q[0] - k)},${f(q[1] - m[i + 1] * k)} ${f(q[0])},${f(q[1])}`; }).join('');
}
function graph(h, a, b, big) {
  const o = series(h, a, b), g = gsOf(h); if (o.length < 2) return big ? '<p class="soft">Graf se pojavi kad skupiš barem dva razdoblja.</p>' : '';
  const box = ($(big ? 'detail' : 'main').clientWidth || 390), fit = big ? Math.min(box, 420) - 76 : Math.min(box, 760) - 90, pitch = {d: 13, w: 46, m: 58}[g], w = big ? Math.max(fit, (o.length - 1) * pitch + 44) : fit, H = big ? 150 : 84, top = big ? 26 : 8, bot = big ? 24 : 6, x0 = big ? 22 : 5;
  const p = o.map((q, i) => [x0 + i * (w - 2 * x0) / (o.length - 1), top + (1 - q.v) * (H - top - bot)]), base = H - bot, line = curve(p), e = p.at(-1), every = g === 'd' ? 7 : 1, L2 = o.length - 1;
  const grid = [0, .5, 1].map(v => `<path d="M0,${top + (1 - v) * (base - top)}H${w}" stroke="var(--line)"/>`).join('');
  const txt = big ? o.map((q, i) => ((L2 - i) % every ? '' : `<text x="${p[i][0].toFixed(1)}" y="${H - 5}" class="ax">${q.x}</text>`) + (g === 'd' ? '' : `<circle cx="${p[i][0].toFixed(1)}" cy="${p[i][1].toFixed(1)}" r="3.500"/><text x="${p[i][0].toFixed(1)}" y="${(p[i][1] - 9).toFixed(1)}">${Math.round(q.v * 100)}</text>`)).join('') : '';
  const hit = big ? o.map((q, i) => `<rect data-a="pt" data-v="${q.n}: ${pct1(q.v)}" x="${(p[i][0] - (w - 2 * x0) / L2 / 2).toFixed(1)}" y="0" width="${((w - 2 * x0) / L2).toFixed(1)}" height="${H}" fill="transparent"><title>${q.n}: ${pct1(q.v)}</title></rect>`).join('') : '';
  const pic = `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" ${big ? '' : 'style="width:100%"'} role="img" aria-label="Uspješnost, zadnje ${pct1(o.at(-1).v)}">${grid}<path d="${line}L${e[0].toFixed(1)},${base}L${p[0][0].toFixed(1)},${base}Z" fill="var(--c)" opacity=".14"/><path d="${line}" fill="none" stroke="var(--c)" stroke-width="2.500" stroke-linecap="round"/>${txt}${big && g !== 'd' ? '' : `<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="4"/>`}${hit}</svg>`;
  return big ? `<div class="gr2"><div class="ya"><span>100</span><span>50</span><span>0 %</span></div><div class="hs" data-sk="gs${g}">${pic}</div></div><p class="soft" id="gcap">${o.at(-1).n}: ${pct1(o.at(-1).v)}</p>` : `<div class="gs1">${pic}</div>`;
}

/* Dodatni ciljevi: gl = {id: {k: 'week' | 'month' | 'year' | 'total', n, m: 'qty' | 'days', from, h, p}}, koliko god ih je; stariji zapisi imaju id jednak vrsti.
   h = [{to, n}]: prijašnji iznosi tjednog, mjesečnog ili godišnjeg cilja, da se prošla razdoblja ocjenjuju ciljem koji je tada vrijedio.
   p = [{n, d}]: ispunjeni ukupni ciljevi prije nego što je postavljen sljedeći */
const GT = {week: 'Tjedni cilj', month: 'Mjesečni cilj', year: 'Godišnji cilj', total: 'Ukupni cilj'};
const goalKinds = h => L(h) ? ['total'] : GKINDS;
const goalMeas = h => L(h) || ONE(h) ? ['days'] : ['qty', 'days'];
const goalsOf = h => Object.entries(h.gl).filter(([, g]) => goalKinds(h).includes(g.k)).sort(([x, a], [y, b]) => GKINDS.indexOf(a.k) - GKINDS.indexOf(b.k) || (x < y ? -1 : 1));
// početak razdoblja cilja u kojem je dan d, pomak za n razdoblja i vrijednost od a do b
const gS = (g, d) => g.k === 'week' ? mon(d) : g.k === 'month' ? m1(d) : d.slice(0, 4) + '-01-01', gAdd = (g, s, n) => g.k === 'week' ? add(s, 7 * n) : mAdd(s, g.k === 'month' ? n : 12 * n);
function goalVal(h, g, a, b) {
  if (a < h.start) a = h.start; if (b > today) b = today;
  if (g.m === 'qty') return r4(sumV(h, a, b));
  if (L(h)) return perf(h, a, b).cells.filter(c => c.t === 'done').length;
  let n = 0; for (let d = a; d <= b; d = add(d, 1)) if (won(h, d)) n++; return n;
}
const goalNow = (h, g) => goalVal(h, g, g.k === 'total' ? g.from || h.start : gS(g, today), today);
const gOk = (v, n) => v >= n - .0005;
// ukupni cilj: dan kad je zbroj prvi put dosegnuo iznos
function goalHit(h, g, n = g.n) {
  let t = 0; const a = g.from && g.from > h.start ? g.from : h.start, D = L(h) && g.m !== 'qty' ? new Set(perf(h, a, today).cells.filter(c => c.t === 'done').map(c => c.s)) : null;
  for (let d = a; d <= today; d = add(d, 1)) { t += g.m === 'qty' ? entry(h, d).v || 0 : D ? D.has(d) : won(h, d); if (gOk(t, n)) return d; } return '';
}
// prošla razdoblja od početka navike, najnovije prvo; prvo je ono koje traje
function goalPast(h, g) {
  const o = []; for (let s = gS(g, today), e = gS(g, h.start); s >= e; s = gAdd(g, s, -1)) { const n = g.h.find(x => s <= x.to)?.n ?? g.n, v = goalVal(h, g, s, add(gAdd(g, s, 1), -1)); o.push({s, n, v, ok: gOk(v, n), open: !o.length}); } return o;
}
// ključevi svih trenutačno ispunjenih ciljeva navike; 'base' je njezin osnovni tjedni ili mjesečni cilj
const metGoals = h => [...goalsOf(h).filter(([, g]) => gOk(goalNow(h, g), g.n)).map(([k]) => k), ...(PER(h) && !L(h) && met(h, today) ? ['base'] : [])];
const goalAmt = (h, g, n) => g.m === 'qty' ? qty(h, n) : `${num(n)} ${L(h) ? uw(h, n) : pl(n, 'dan', 'dana', 'dana')}`;
const MLOK = ['siječnju', 'veljači', 'ožujku', 'travnju', 'svibnju', 'lipnju', 'srpnju', 'kolovozu', 'rujnu', 'listopadu', 'studenom', 'prosincu'];
const goalSay = (h, k) => { const g = k === 'base' ? {k: MON(h) ? 'month' : 'week', m: 'qty', n: goalAt(h, today)} : h.gl[k]; return `${goalAmt(h, g, g.n)}${g.k === 'week' ? ' ovaj tjedan' : g.k === 'month' ? ' u ' + MLOK[+today.slice(5, 7) - 1] : g.k === 'year' ? ` u ${today.slice(0, 4)}.` : ''}`; };
const goalTxt = (h, g, v) => g.m === 'qty' ? `${h.unit === 'h' ? hm(v) : num(v)} od ${qty(h, g.n)}` : `${num(v)} od ${num(g.n)} ${L(h) ? uw(h, g.n) : pl(g.n, 'dan', 'dana', 'dana')}`;
// dani kad se na navici radi: tjedne i mjesečne imaju svoj popis, dnevne svoj raspored
const works = (h, d) => PER(h) ? h.wd.includes(dow(d)) : due(h, d);
// tempo do kraja razdoblja koje traje: ostatak raspoređen na preostale radne dane, s današnjim
// g = {k: 'week' | 'month' | 'year', m, n}, v = dosadašnja vrijednost; prazno kad je cilj ispunjen ili nema smisla
function paceOf(h, g, v) { // [koliko preostaje, kako to stići] ili null
  if (L(h) || onPause(h) || g.k === 'total' || gOk(v, g.n)) return null;
  const left = r4(g.n - v), e = add(gAdd(g, gS(g, today), 1), -1), W = []; for (let d = today; d <= e; d = add(d, 1)) if (works(h, d)) W.push(d);
  const day = g.m === 'days' || h.once || ONE(h), few = day || !TU(h) && (!h.unit || left <= W.length), now = few && (g.m === 'days' ? done(h, today) : !!entry(h, today).v), D1 = now ? W.filter(d => d > today) : W, k = D1.length, tom = add(today, 1);
  const n = g.m === 'days' ? Math.ceil(left) : left, t = g.m === 'days' ? `${num(n)} ${pl(n, 'dan', 'dana', 'dana')}` : qty(h, n);
  if (!k) return [t, today === e ? now ? 'danas je zadnji dan' : 'još samo danas' : tom === e ? `ostaje samo ${dow(e) === 6 ? 'nedjelja' : 'sutra'}` : 'ostaju samo slobodni dani'];
  if (day && n > k) return [t, `samo još ${k} ${pl(k, 'dan', 'dana', 'dana')}`];
  if (k === 1 && D1[0] <= tom) return [t, D1[0] === today ? 'još samo danas' : 'još samo sutra'];
  if (few) return [t, `još ${k} ${pl(k, 'dan', 'dana', 'dana')}`]; // brojanje dana ili rijetka navika
  const x = left / k, up = (x, s) => Math.ceil(x / s - 1e-9) * s, r = h.unit === 'h' ? up(x * 60, x * 60 > 20 ? 5 : 1) / 60 : h.unit === 'min' || x >= 10 ? up(x, 1) : up(x, .1);
  return [t, `oko ${qty(h, r)} dnevno`];
}
const pace = (h, g, v) => { const p = paceOf(h, g, v); return p ? `preostalo ${p[0]}, ${p[1]}` : ''; };
const baseG = h => ({k: MON(h) ? 'month' : 'week', m: 'qty', n: goalAt(h, today)});
const basePace = h => PER(h) && !QUIT(h) ? pace(h, baseG(h), pVal(h, today)) : '';
const goalBar = (h, g) => { const v = goalNow(h, g), p = v / g.n, ok = gOk(v, g.n); return `<div class="gl ${ok ? 'ok' : ''}"><div><span>${GT[g.k]}</span><b>${ok ? ui('circle-check') : ''}${pct1(p)}</b></div><div class="meter c"><i style="width:${Math.min(100, p * 100)}%"></i></div><small>${[goalTxt(h, g, v), pace(h, g, v)].filter(Boolean).join(' · ')}${g.k === 'total' && ok ? `, ispunjeno ${sd(goalHit(h, g), 1)}` : ''}${g.k === 'total' && g.from && g.from > h.start ? `, od ${sd(g.from, 1)}` : ''}</small></div>`; };
/* Svi dani razdoblja, 60 u redu, obojeni po udjelu cilja. Jedan crtež s nekoliko putanja umjesto stotina elemenata. */
function strip(h, cells) {
  const P = {}, l = cells.slice(-360), rows = Math.ceil(l.length / 60);
  l.forEach((c, i) => {
    const k = L(h) ? c.t === 'fail' ? 'rd' : c.t === 'skip' ? 's' : c.t === 'open' ? 'q0' : 'q5' : c.t === 'skip' ? 's' : c.t === 'no' ? 'n' : 'q' + (c.r >= .995 ? 5 : c.r > 0 ? Math.min(4, 1 + Math.floor(c.r * 4)) : 0), x = i % 60 * 6, y = Math.floor(i / 60) * 13.5;
    if (k !== 'n') P[k] = (P[k] || '') + (k === 's' ? `M${x + 1.2},${y + 5.2}h2.8v1.6h-2.800z` : `M${x},${y}h5.200v12h-5.200z`);
  });
  return `<svg class="strip" viewBox="0 0 359.200 ${rows * 13.5 - 1.5}" role="img" aria-label="${L(h) ? `${cells.filter(c => c.t === 'fail').length} neuspješno` : `${cells.filter(c => c.t === 'done').length} ispunjeno`}">${Object.entries(P).map(([k, d]) => `<path class="${k}" d="${d}"/>`).join('')}</svg>`;
}
// kalendar aktivnosti: svaki mjesec je zaseban blok, stupac je tjedan, dodir otvara taj dan
function moBlock(m, a, b, f, y) {
  const end = add(mAdd(m, 1), -1); let c = '<span></span>'.repeat(dow(m));
  for (let d = m; d <= end; d = add(d, 1)) { if (d > today) { c += '<i class="fut"></i>'; continue; } const out = d < a || d > b, [bg, t] = out ? ['', 'izvan razdoblja'] : f(d); c += `<i data-a="gday" data-d="${d}" class="${out ? 'out' : ''} ${d === today ? 'now' : ''}" title="${sd(d)}: ${t}" ${bg ? `style="background:${bg}"` : ''}></i>`; }
  return `<div class="mo ${m === m1(today) ? 'cur' : ''}"><em>${fmt(m, {month: 'long'})}${y ? ` ${m.slice(0, 4)}.` : ''}</em><div>${c}</div></div>`;
}
function heat(a, b, f, key, pad) {
  const last = m1(b > today ? today : b), floor = mAdd(last, -35); let m = m1(a), o = '';
  if (pad && m > mAdd(last, 1 - pad)) m = mAdd(last, 1 - pad); if (m < floor) m = floor;
  for (let k = 0; m <= last; m = mAdd(m, 1), k++) {
    o += moBlock(m, a, b, f, !k || m.slice(5, 7) === '01');
  }
  return `<div class="hs" data-sk="${key}"><div class="heat">${o}</div></div>`;
}

/* ---------- Redoslijed ---------- (sprema se u x_prefs, posebno za Danas i Napredak) */
const SORTS = {order: 'Moj redoslijed', az: 'Naziv, A – Z', za: 'Naziv, Z – A', up: 'Uspješnost, od najniže', down: 'Uspješnost, od najviše'};
const SHORT = {order: 'Moj redoslijed', az: 'A – Z', za: 'Z – A', up: 'Uspješnost ↑', down: 'Uspješnost ↓'};
const sortOf = v => SORTS[docs.x_prefs?.[v]] ? docs.x_prefs[v] : v === 'danas' ? 'order' : 'up';
function sorted(l, v, sc) {
  const k = sortOf(v), nm = (x, y) => x.name.localeCompare(y.name, 'hr'), dir = k === 'down' || k === 'za' ? -1 : 1;
  if (k === 'order') return l;
  return [...l].sort(k === 'az' || k === 'za' ? (x, y) => dir * nm(x, y) : (x, y) => { const a = sc(x), b = sc(y); return a == null || b == null ? (a == null) - (b == null) || nm(x, y) : dir * (a - b) || nm(x, y); });
}
const sortBtn = v => `<button class="srt" data-a="sort" aria-label="Poredaj navike, sada: ${SORTS[sortOf(v)]}">${ui('arrow-up-down')}${SHORT[sortOf(v)]}</button>`;

function side() {
  const b = (f, v, n, i) => `<button data-a="filter" data-f="${f}" data-v="${esc(v)}" ${isF(f, v) ? 'aria-current="true"' : ''}>${ui(i)}<span>${esc(n)}</span></button>`;
  const s = mode === 'load' ? {n: 0, k: 0} : dayScore(today), left = s.n - s.k, bad = left ? `<u>${left}</u>` : '';
  paint('side', `<div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="9" fill="var(--blue)"/><path d="M7 19v-3M12.300 19v-6M17.700 19v-9M23 19V9" transform="translate(0 1)" stroke="var(--onblue)" stroke-width="3" stroke-linecap="round"/></svg>Navike</div>
  <button class="btn p" data-a="new">${ui('plus')}Nova navika</button>
  <nav class="nav" aria-label="Dnevni pregled">${filters().map(x => b(...x)).join('').replace('</span></button>', `</span>${bad}</button>`)}</nav>
  <nav class="nav" aria-label="Ostalo">${tabs.slice(1).map(([v, n, i]) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}<span>${n}</span></button>`).join('')}</nav>`);
  paint('tabs', tabs.map(([v, n, i], k) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}${k ? '' : bad}${n}</button>`).join(''));
  const t = mode !== 'load' && timer(), h = t && habit(t.h);
  paint('timer', h ? `<div class="tb c${h.color}">${ico(h)}<div><small>${esc(h.name)}</small><b class="tm">${clock(elapsed(t))}</b></div><button class="ib" data-a="tpause" aria-label="${t.on ? 'Pauziraj' : 'Nastavi'}">${ui(t.on ? 'pause' : 'play')}</button><button class="ib" data-a="tdrop" aria-label="Odbaci mjerenje">${ui('trash-2')}</button><button class="btn p" data-a="tsave">Spremi</button></div>` : '');
}

/* ---------- Danas ---------- */
// radnje koje se pokažu kad se redak povuče ulijevo; iste su i u izborniku s tri točke
const sw = (a, h, i, t) => `<button tabindex="-1" data-a="${a}" data-id="${h.id}" data-d="${S.date}">${ui(i)}${t}</button>`;
function row(h, d) {
  const e = entry(h, d), t = state(h, d), y = done(h, d), st = streaks(h), fut = d > today, lim = L(h), quit = QUIT(h), bad = t === 'fail', v = pVal(h, d, d), g = goalAt(h, d), tm = timer(), run = tm?.h === h.id && d === today;
  const A = auto(h, d), cf = ask(h, d), okd = e.s === 'ok', bits = [], full = !lim && !PER(h) && y, timed = TIMED(h) && d === today && !full;
  if (lim) { // loše navike: ukupna uspješnost od početka, a kod granice s količinom i trenutačno stanje
    const sc = perf(h, h.start, today).score;
    if (!quit) bits.push(over(h, d) ? `<span class="red">${qty(h, v)}, ${qty(h, v - g)} iznad granice</span>` : `<span>${qty(h, v)} od najviše ${qty(h, g)}</span>`);
    if (sc != null) bits.push(`<span>${pct1(sc)} uspješnosti</span>`);
  }
  else if (!ONE(h)) bits.push(`<span>${h.unit === 'h' ? hm(v) : num(v)} / ${qty(h, g)}</span>`);
  if (okd) bits.push('<span>potvrđeno</span>'); else if (A && (lim || A !== 'fail')) bits.push(`<span class="${A === 'fail' ? 'red' : ''}">${{fail: 'nije potvrđeno', skip: 'automatski preskočeno', done: 'automatski ispunjeno'}[A]}</span>`); else if (cf && d === today && !e.v && !e.s) bits.push('<span>čeka potvrdu</span>');
  if (lim && PER(h) && e.s === 'fail') bits.push('<span class="red">neuspješan dan</span>');
  if (PER(h) && e.v && !h.once) bits.push(`<span>${d === today ? 'danas' : 'taj dan'} ${qty(h, e.v)}</span>`);
  if (e.n) bits.push(`<span>${ui('sticky-note')}Bilješka</span>`);
  const on1 = h.once && e.v > 0, chk = ONE(h) || full || h.once, val = !chk && !quit && !timed && !!h.unit, face = run ? `<em class="tm">${clock(elapsed(tm))}</em>` : timed ? ui('timer') : quit ? ui(cf && e.s !== 'fail' ? 'check' : 'x') : chk ? ui('check') : val ? ui('plus') : '+' + stepText(h);
  const label = run ? 'Zaustavi i spremi mjerenje' : timed ? 'Pokreni mjerač' : quit ? (e.s === 'fail' ? 'Ukloni oznaku posrtaja' : okd ? 'Potvrđeno, promijeni' : cf ? 'Potvrdi uspješan dan' : 'Zabilježi posrtaj') : chk ? (y && !h.once || on1 ? 'Dovršeno, promijeni' : 'Označi dovršeno') : val ? 'Unesi količinu' : 'Dodaj ' + esc(qty(h, h.step));
  return `<li class="row c${h.color} ${S.sel === h.id ? 'sel' : ''} ${full || e.s && !lim || A && A !== 'fail' && !lim ? 'off' : ''}">${fut || quit && !(cf && !e.s) ? '' : quit ? `<div class="sw lf" aria-hidden="true">${sw('m-ok', h, 'check', 'Uspješno')}</div>` : `<div class="sw lf" aria-hidden="true">${h.once ? on1 ? sw('m-clear', h, 'undo-2', 'Poništi') : sw('m-done', h, 'check', 'Napravljeno') : lim ? cf && !okd && !over(h, d) ? sw('m-ok', h, 'check', 'Uspješno') : '' : PER(h) && met(h, d) ? '' : full ? sw('m-clear', h, 'undo-2', 'Poništi') : sw('m-done', h, 'check', 'Dovrši')}${h.once ? '' : sw('addv', h, 'square-pen', 'Unesi')}</div>`}<div class="rm"><button class="open" data-a="open" data-id="${h.id}">${ico(h, frac(h, d), over(h, d))}<span><b>${esc(h.name)}</b>${bits.length ? `<small>${bits.join('')}</small>` : ''}</span></button>
  <button class="act ${chk || quit || val ? 'ck' : ''} ${chk && (y || A === 'done') && !h.once || on1 || quit && (e.s === 'fail' || !cf && bad || okd) || run ? 'on' : ''} ${quit && !okd && !(cf && !e.s) ? 'bad' : ''}" data-a="tap" data-id="${h.id}" ${fut ? 'disabled' : ''} aria-label="${label}: ${esc(h.name)}"><span>${face}</span></button></div>${fut ? '' : `<div class="sw" aria-hidden="true">${sw('note', h, 'sticky-note', 'Bilješka')}${e.s ? sw('m-un', h, 'undo-2', 'Poništi') : sw('m-fail', h, 'x', quit ? 'Posrtaj' : 'Neuspješno') + sw('m-skip', h, 'skip-forward', 'Preskoči')}</div>`}</li>`;
}
const appBox = () => appFrom() ? `<div class="pzb app">${ui('pause')}<span><b>Cijela aplikacija je pauzirana</b><small>Od ${sd(appFrom())}. Dani se preskaču.</small></span><button class="btn p" data-a="apz">${ui('play')}Nastavi</button></div>` : '';
const notice = bez => (bez ? '' : appBox()) + (mode === 'demo' ? '<div class="bar">Spremanje ovdje nije dostupno, pa se promjene neće sačuvati. Otvori aplikaciju prijavljen u Claude.</div>' : mode === 'slow' ? '<div class="bar">Podaci se još ne mogu dohvatiti ili možda nisu najnoviji. I dalje pokušavam.</div>' : '');
const empty = () => `<div class="empty"><h2>Koju naviku želiš graditi?</h2><p class="soft">Dodirni prijedlog i prilagodi ga, ili kreni od nule.</p><div class="tpl">${TPL.map((t, i) => { const h = norm('', t); return `<button data-a="tpl" data-i="${i}">${ico(h)}<span><b>${h.name}</b><small>${freqText(h)}</small></span></button>`; }).join('')}</div><button class="btn p" data-a="new">${ui('plus')}Nova navika</button></div>`;

const weekPage = d => { const m = mon(d); return `<div class="week">${DN.map((n, i) => { const x = add(m, i), s = dayScore(x); return `<button data-a="day" data-d="${x}" ${x === d ? 'aria-current="date"' : ''} aria-label="${fmt(x, {weekday: 'long', day: 'numeric', month: 'long'})}${s.n && x <= today ? `, ${s.k} od ${s.n}` : ''}">${n}<span class="dr ${x === today ? 'now' : ''}">${ring(x <= today ? s.p || 0 : 0, 38, 3)}${+x.slice(8)}</span></button>`; }).join('')}</div>`; };
// Na mobitelu su dani, redoslijed i nova navika u traci iznad kartica, nadohvat palca; na širokom zaslonu tjedan je na vrhu
const dockOn = () => innerWidth <= 759;
const dock = () => dockOn() && S.view === 'danas' ? `<button class="ib" data-a="sort" aria-label="Poredaj navike, sada: ${SORTS[sortOf('danas')]}">${ui('arrow-up-down')}</button><div class="dk">${pager('week', weekPage(S.date))}</div><button class="add" data-a="new" aria-label="Nova navika">${ui('plus')}</button>` : '';
function journal() {
  const d = S.date, m = mon(d), diff = Math.round((D(d) - D(today)) / 864e5);
  const title = diff === 0 ? 'Danas' : diff === -1 ? 'Jučer' : diff === 1 ? 'Sutra' : cap(fmt(d, {weekday: 'long'}));
  const list = sorted(active(), 'danas', h => perf(h, h.start, today).score).filter(h => (due(h, d) || !L(h) && state(h, d) !== 'no') && !(paused(h, d) && (d >= today || !entry(h, d).v && !entry(h, d).s)));
  const G = {day: [], quit: [], week: [], month: [], met: [], done: [], skip: [], fail: []};
  for (const h of list) { const s = state(h, d); (L(h) ? QUIT(h) ? G.quit : MON(h) ? G.month : PER(h) ? G.week : G.quit : s === 'skip' || s === 'fail' ? G[s] : PER(h) ? met(h, d, d) ? G.met : MON(h) ? G.month : G.week : s === 'done' ? G.done : G.day).push(h); }
  const B = list.filter(h => !L(h) && !PER(h) && entry(h, d).s !== 'skip' && auto(h, d) !== 'skip'), k = B.filter(h => won(h, d)).length;
  const sec = (key, n, l) => l.length ? fold('j' + key, `${l.length} ${n}`, `<ul>${l.map(h => row(h, d)).join('')}</ul>`) : '';
  const wk = m === mon(today);
  return `<div class="top"><div><h1>${title}</h1><p>${fmt(d, {weekday: Math.abs(diff) > 1 ? undefined : 'long', day: 'numeric', month: 'long', year: d.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'})}</p></div>
  ${diff ? `<button class="btn" data-a="day" data-d="${today}">Danas</button>` : ''}<button class="ib wkb" data-a="day" data-d="${add(d, -7)}" aria-label="Prethodni tjedan">${ui('chevron-left')}</button><button class="ib wkb" data-a="day" data-d="${add(d, 7)}" aria-label="Sljedeći tjedan">${ui('chevron-right')}</button></div>${notice()}
  ${dockOn() ? '' : pager('week', weekPage(d))}
  ${active().length ? `<div class="meterl"><span>${B.length ? `${k === B.length ? 'Dnevne navike dovršene' : 'Dnevne navike'} <b>${k} od ${B.length}</b>` : ''}</span>${dockOn() ? '' : sortBtn('danas')}</div>${B.length ? `<div class="meter"><i style="width:${k / B.length * 100}%"></i></div>` : ''}
  ${list.length ? sec('day', diff ? 'za taj dan' : 'za danas', G.day) + sec('quit', pl(G.quit.length, 'loša navika', 'loše navike', 'loših navika'), G.quit) + sec('week', wk ? 'ovaj tjedan' : 'taj tjedan', G.week) + sec('month', 'ovaj mjesec', G.month) + sec('done', 'dovršeno', G.done) + sec('met', pl(G.met.length, 'ispunjen cilj', 'ispunjena cilja', 'ispunjenih ciljeva'), G.met) + sec('skip', 'preskočeno', G.skip) + sec('fail', 'neuspješno', G.fail)
    : appFrom() && d >= appFrom() ? '' : `<div class="empty"><h2>Ovdje nema navika</h2><p class="soft">Za ovaj dan i filtar ništa nije planirano.</p></div>`}` : empty()}`;
}

/* ---------- Napredak ---------- */
const begin = hs => hs.reduce((m, h) => h.start < m ? h.start : m, today);
function period(hs) {
  const p = S.per, b0 = begin(hs);
  if (p.k === 'last') return [add(today, 1 - p.n), today, `Zadnjih ${p.n} dana`];
  if (p.k === 'range') return [p.a, p.b, p.a === p.b ? sd(p.a, 1) : `${sd(p.a, p.a.slice(0, 4) !== p.b.slice(0, 4))} – ${sd(p.b, 1)}`];
  if (p.k === 'month') return [p.v + '-01', add(mAdd(p.v + '-01', 1), -1), cap(fmt(p.v + '-01', {month: 'long', year: 'numeric'}))];
  if (p.k === 'year') return [p.v + '-01-01', p.v + '-12-31', p.v + '.'];
  return [b0, today, 'Od početka'];
}
/* Trend: odabrano razdoblje uspoređuje se s jednako dugim razdobljem prije njega. Današnji dan ili tjedan koji još traje ne računa se ni ovdje ni ondje.
   Mjesec i godina uspoređuju se s istim dijelom prošlog mjeseca, odnosno godine. */
const trend = (x, y, up, f) => { if (x == null || y == null) return ''; const k = x - y; return Math.abs(k) < .0005 ? '<em class="trn">isto kao prije</em>' : `<em class="trn ${k > 0 === up ? 'gr' : 'red'}" aria-label="${k > 0 === up ? 'bolje' : 'lošije'} za ${f(Math.abs(k))} nego prije">${k > 0 ? '▲' : '▼'} ${f(Math.abs(k))}</em>`; };
const prevDays = (a, n) => { const m = S.per.k === 'month' ? -1 : S.per.k === 'year' ? -12 : 0, x = m ? mAdd(a, m) : add(a, -n), y = add(x, n - 1); return [x, y < a ? y : add(a, -1)]; };
function before(h, p, a) { // učinak navike u prethodnom razdoblju ili null kad ga nema
  if (S.per.k === 'all' || a < h.start && p.cells[0]?.s >= h.start && !PER(h)) return null;
  const n = p.cells.findLastIndex(c => c.t !== 'open') + 1; if (!n) return null;
  const s = pS(h, a), [x, y] = PER(h) ? [pAdd(h, s, -n), add(s, -1)] : prevDays(a, n); if (y < h.start) return null;
  const r = perf(h, x, y); return r.n ? {score: r.score, over: x >= pS(h, h.start) ? r.over : null, ok: x >= h.start ? r.ok : null} : null;
}
const sumIn = (h, a, b) => sumV(h, a < h.start ? h.start : a, b > today ? today : b); // samo dani unutar razdoblja, i kad tjedan prelazi u drugi mjesec
function card(h, a, b) {
  const p = perf(h, a, b), s = streaks(h), avg = p.len ? p.total / p.len : 0, pr = MON(h) ? 'Mjesečni' : PER(h) ? 'Tjedni' : 'Dnevni';
  const cells = p.cells, top = `<button class="ch" data-a="open" data-id="${h.id}">${svg(HABIT_ICONS[h.icon])}<b>${esc(h.name)}</b><span>${onPause(h) ? ui('pause') + 'Pauzirano' : PER(h) || L(h) && h.goal ? ui('target') + esc(freqText(h)) : `${ui(L(h) ? 'shield-check' : 'flame')}${s.cur} ${uw(h, s.cur)}`}</span></button>`;
  const q = before(h, p, a), head = (n, v, t = '') => `<div class="cs"><div><small>${n}</small><strong>${v}</strong>${t}</div>${spark(squeeze(series(h, a, b, MON(h) ? 'm' : PER(h) ? 'w' : 'd').map(x => x.v), 24))}</div>`, sc = p.score == null ? '–' : pct1(p.score);
  let body, foot = PER(h) || L(h) && h.goal ? pbars(h, cells.slice(-26)) : strip(h, cells);
  if (!p.len) { body = '<p class="soft">Nema podataka u ovom razdoblju.</p>'; foot = ''; }
  else if (QUIT(h)) body = head('Dana bez posrtaja', p.ok, trend(p.ok, q?.ok, true, num)) + trio([['Posrtaji', p.over], ['Najdulji niz', `${s.best.n} ${uw(h, s.best.n)}`], ['Uspješnost', sc]]);
  else if (L(h)) body = head(`${cap(pl(5, '', '', MON(h) ? 'mjeseci' : PER(h) ? 'tjedana' : 'dana'))} iznad granice`, p.over, trend(p.over, q?.over, false, num)) + trio([['Uspješnost', sc], [`${pr} prosjek`, qty(h, avg)], ['Najviše', qty(h, p.peak)]]);
  else body = head(`${pr} rezultat`, sc, trend(p.score, q?.score, true, pct1)) + trio([['Ispunjeno', `${p.ok} od ${p.n}`], ['Ukupno', qty(h, sumIn(h, a, b))], [`${pr} prosjek`, qty(h, avg)]]);
  return `<article class="card hc c${h.color}">${top}<div class="cb">${body}${goalsOf(h).map(([, g]) => goalBar(h, g)).join('')}</div>${foot ? `<div class="cf">${foot}</div>` : ''}</article>`;
}
// Svi ciljevi na jednom mjestu: dodani ciljevi i osnovni cilj svake navike za razdoblje koje traje
// Uspješnost po danima u tjednu. Dnevne navike: udio uspješnih dana; tjedne i mjesečne: udio dana s unosom; tjedne granice: prosječna količina
function dayBars(rows, f, mx) { // rows: [{n, v, t}] za pon do ned; stupac je to prozirniji što je manje popunjen
  return `<ul class="runs wk">${rows.map((r, i) => { const p = r.n ? Math.min(1, r.v / mx) : 0; return `<li><span>${DN[i]}</span><div><i style="width:${p * 100}%;opacity:${Math.max(.25, p).toFixed(2)}"></i></div><b>${r.n && !(r.off && !r.v) ? f(r.v) : '–'}</b><em>${r.t || ''}</em></li>`; }).join('')}</ul>`;
}
function weekdays(h, a, b) {
  const R = DN.map(() => ({n: 0, k: 0, v: 0})), amt = PER(h) && L(h);
  if (PER(h)) for (let d = a < h.start ? h.start : a; d <= b && d <= today; d = add(d, 1)) { const v = entry(h, d).v || 0, r = R[dow(d)]; if (d === today && !v) continue; r.n++; r.k += amt ? v : +(v > 0); }
  else for (const c of perf(h, a, b).cells) { if (!['done', 'part', 'fail'].includes(c.t)) continue; const r = R[dow(c.s)]; r.n++; r.k += +(c.t === 'done'); }
  if (PER(h) && !amt) R.forEach((r, i) => { r.off = !h.wd.includes(i); });
  R.forEach(r => { r.v = r.n ? r.k / r.n : 0; r.t = amt || !r.n ? '' : r.off && !r.k ? 'slobodno' : `${r.k} od ${r.n}`; });
  return `<p class="soft">${amt ? 'Prosječna količina po danu' : PER(h) ? 'Koliko često nešto upišeš taj dan' : QUIT(h) ? 'Dani bez posrtaja' : L(h) ? 'Dani unutar granice' : 'Dani s ispunjenim ciljem'}</p>` + dayBars(R, amt ? x => qty(h, h.unit === 'h' ? x : Math.round(x * 10) / 10) : pct1, amt ? Math.max(...R.map(r => r.v), .01) : 1);
}
function goalsView() {
  const H = live(), A = H.flatMap(h => goalsOf(h).map(([id, g]) => ({h, id, g, p: goalNow(h, g) / g.n}))).sort((x, y) => (x.p >= 1) - (y.p >= 1) || y.p - x.p), ok = A.filter(x => x.p >= 1).length;
  const B = H.filter(h => !QUIT(h) && (PER(h) || due(h, today))), base = h => { const v = pVal(h, today), g = goalAt(h, today), p = v / (g || 1), bad = L(h) && over(h, today); return `<button class="gcard c${h.color}" data-a="open" data-id="${h.id}">${ico(h)}<div><b class="gn">${esc(h.name)}</b><div class="gl ${!L(h) && p >= 1 ? 'ok' : ''}"><div><span>${MON(h) ? 'Ovaj mjesec' : PER(h) ? 'Ovaj tjedan' : 'Danas'}</span><b>${!L(h) && p >= 1 ? ui('circle-check') : ''}${pct1(p)}</b></div><div class="meter c"><i class="${bad ? 'rd' : ''}" style="width:${Math.min(100, p * 100)}%"></i></div><small>${h.unit === 'h' ? hm(v) : num(v)} od ${L(h) ? 'najviše ' : ''}${qty(h, g)}${basePace(h) ? ' · ' + basePace(h) : ''}</small></div></div></button>`; };
  return `<button class="btn p" data-a="gpick" style="width:100%;margin-bottom:6px">${ui('target')}Dodaj cilj</button>`
    + fold('ga', 'Dodani ciljevi', A.length ? `<div class="gcs">${A.map(({h, id, g}) => `<button class="gcard c${h.color}" data-a="goal" data-id="${h.id}" data-v="${id}" aria-label="Otvori cilj: ${esc(h.name)}, ${GT[g.k]}">${ico(h)}<div><b class="gn">${esc(h.name)}</b>${goalBar(h, g)}</div></button>`).join('')}</div>` : '<p class="soft">Još nema dodanih ciljeva. Svaka navika može ih imati više, npr. tjedni, mjesečni i ukupni.</p>', A.length ? `<span class="fc">${ok} od ${A.length} ispunjeno</span>` : '')
    + (B.length ? fold('gb', 'Osnovni ciljevi navika', `<div class="gcs">${B.map(base).join('')}</div>`) : '');
}
function progress() {
  const every = active(), tabsP = () => seg('tab', [['good', 'Dobre navike'], ['bad', 'Loše navike'], ['goals', 'Ciljevi']], S.tab, 'Dio napretka');
  if (every.length && S.tab === 'goals') return `<div class="top"><div><h1>Napredak</h1></div></div>${notice()}<div class="tabp">${tabsP()}</div>${goalsView()}`;
  if (!every.length) return `<div class="top"><div><h1>Napredak</h1></div></div>${notice()}${empty()}`;
  const good = S.tab === 'good', base = every.filter(h => good !== L(h)), hs = base, [a, b, txt] = period(base), e = b > today ? today : b;
  const head = `<div class="top"><div><h1>Napredak</h1></div></div>${notice()}<div class="tabp">${tabsP()}</div>
  <div class="pick"><button class="btn" data-a="per">${ui('calendar')}${txt}</button>${sortBtn('napredak').replace('srt', 'btn')}</div>${S.per.k === 'all' ? '' : `<p class="soft trc">Strelice uspoređuju s ${{month: 'istim dijelom prošlog mjeseca', year: 'istim dijelom prošle godine'}[S.per.k] || 'jednako dugim razdobljem prije'}.</p>`}`;
  if (!hs.length) return head + `<div class="empty"><h2>${good ? 'Ovdje nema navika' : 'Nemaš loših navika na popisu'}</h2><p class="soft">${good ? 'Dodaj naviku gumbom +.' : 'Dodaj naviku i odaberi „Ograničavam ili prekidam”.'}</p></div>`;
  const days = []; for (let d = a; d <= e; d = add(d, 1)) days.push(d);
  if (good) {
    const daily0 = hs.filter(h => !PER(h)), ds = d => dayScore(d, hs, 'g'), sc = days.map(d => [d, ds(d)]).filter(([d, s]) => s.n && !(d === today && s.p < 1)), avg = sc.length ? sc.reduce((t, [, s]) => t + s.p, 0) / sc.length : null;
    const pv = (() => { if (S.per.k === 'all' || !sc.length || !daily0.length) return null; const n = Math.round((D(sc.at(-1)[0]) - D(a)) / 864e5) + 1, [x, y] = prevDays(a, n), l = []; for (let d = x; d <= y; d = add(d, 1)) { const s = ds(d); if (s.n) l.push(s.p); } return l.length ? l.reduce((t, k) => t + k, 0) / l.length : null; })();
    const z = sc.filter(([, s]) => !s.p).length, w = sc.filter(([, s]) => s.k === s.n).length, part = sc.length - z - w;
    const goals = hs.filter(PER), daily = hs.filter(h => !PER(h)), ord = l => sorted(l, 'napredak', h => perf(h, a, b).score);
    return head + (daily.length ? `${heat(a, b, d => { const s = ds(d); return s.p ? [`color-mix(in srgb,var(--blue) ${Math.round(20 + s.p * 80)}%,var(--fill))`, `${s.k} od ${s.n}`] : ['', s.n ? `0 od ${s.n}` : 'bez navika']; }, 'hg', 6)}
    <article class="card c0"><div class="cs"><div><small>Prosječni dnevni rezultat</small><strong>${avg == null ? '–' : pct1(avg)}</strong>${trend(avg, pv, true, pct1)}</div>${spark(squeeze(sc.map(x => x[1].p)))}</div>
    ${sc.length ? `<div class="stack3" role="img" aria-label="${w} savršenih, ${part} djelomičnih, ${z} praznih dana">${[['a', w], ['b', part], ['c', z]].filter(x => x[1]).map(([c, n]) => `<i class="${c}" style="flex:${n}"></i>`).join('')}</div><div class="leg"><span><i class="a"></i>${w} ${pl(w, 'savršen dan', 'savršena dana', 'savršenih dana')}</span><span><i class="b"></i>${part} ${pl(part, 'djelomičan', 'djelomična', 'djelomičnih')}</span><span><i class="c"></i>${z} bez unosa</span></div>` : ''}</article>` : '')
    + (goals.length ? fold('pg', 'Tjedne i mjesečne navike', `<div class="cards">${ord(goals).map(h => card(h, a, b)).join('')}</div>`) : '') + (daily.length ? fold('ph', 'Dnevne navike', `<div class="cards">${ord(daily).map(h => card(h, a, b)).join('')}</div>`) : '')
    + (sc.length > 6 ? fold('gw', 'Po danima u tjednu', (docs.x_prefs?.cl?.gw ?? true) ? '' : `<article class="card c0"><small>Prosječni dnevni rezultat</small>${dayBars(DN.map((_, i) => { const l = sc.filter(([d]) => dow(d) === i); return {n: l.length, v: l.length ? l.reduce((t, [, s]) => t + s.p, 0) / l.length : 0, t: l.length ? `${l.length} ${pl(l.length, 'dan', 'dana', 'dana')}` : ''}; }), pct1, 1)}</article>`, '', true) : '');
  }
  // loše navike: dan je čist ako nijedna dnevna granica ni prekid nisu prekršeni
  const ord = l => sorted(l, 'napredak', h => perf(h, a, b).score), qs = hs.filter(h => !PER(h)), ls = ord(hs.filter(h => h.goal)), pure = ord(hs.filter(QUIT));
  const bad = d => qs.filter(h => d >= h.start && state(h, d) === 'fail').length, on = d => qs.some(h => d >= h.start && !paused(h, d)) || bad(d), dd = qs.length ? days.filter(on) : [], slips = dd.filter(bad), closed = dd.filter(d => d < today || bad(d));
  let run = null, best = {n: 0}; for (const d of closed) { if (bad(d)) run = null; else { run = run || {a: d, n: 0}; run.n++; run.b = d; if (run.n > best.n) best = {...run}; } }
  const cur = run && run.b >= add(today, -1) ? run.n : 0, clean = closed.length - slips.length, wd = DN.map((_, i) => slips.filter(d => dow(d) === i).length), mx = Math.max(...wd), last = slips.at(-1), ago = last && Math.round((D(today) - D(last)) / 864e5);
  const pb = (() => { if (S.per.k === 'all' || !closed.length || !qs.length || a < begin(qs)) return null; const n = Math.round((D(closed.at(-1)) - D(a)) / 864e5) + 1, [x, y] = prevDays(a, n); if (x < begin(qs)) return null; let c = 0, s = 0; for (let d = x; d <= y; d = add(d, 1)) bad(d) ? s++ : on(d) && c++; return {c, s}; })();
  const box = (n, v, t, r = '') => `<div><small>${n}</small><b>${v}</b>${r}<small>${t}</small></div>`;
  return head + (qs.length ? `${heat(a, b, d => { const n = d >= begin(qs) ? bad(d) : 0; return [n ? 'var(--red)' : '', n ? `${n} ${pl(n, 'posrtaj', 'posrtaja', 'posrtaja')}` : d < begin(qs) ? 'nije praćeno' : 'bez posrtaja']; }, 'hb', 6)}
  <article class="card"><div class="st four">${box('Dana bez posrtaja', clean, closed.length ? pct1(clean / closed.length) + ' uspješnosti' : '', trend(clean, pb?.c, true, num))}${box('Dani s posrtajem', slips.length, last ? ago ? `zadnji prije ${ago} ${pl(ago, 'dan', 'dana', 'dana')}` : 'zadnji danas' : 'nijedan', trend(slips.length, pb?.s, false, num))}${box('Trenutačni niz', cur, pl(cur, 'dan', 'dana', 'dana'))}${box('Najdulji niz', best.n, best.n ? `${sd(best.a)} – ${sd(best.b)}` : '')}</div></article>
  ${slips.length ? fold('bp', 'Obrasci', `<article class="card"><small>Posrtaji po danu u tjednu</small><div class="hb">${wd.map((n, i) => `<span>${DN[i]}</span><div><i style="width:${n / mx * 100}%"></i><b>${n}</b></div>`).join('')}</div></article>`) : ''}` : '')
  + (ls.length ? fold('bl', 'Granice', `<div class="cards">${ls.map(h => card(h, a, b)).join('')}</div>`) : '') + (pure.length ? fold('bq', 'Prekidam', `<div class="cards">${pure.map(h => card(h, a, b)).join('')}</div>`) : '');
}

/* ---------- Popis navika ---------- */
const VERZIJA = '1.17'; // povećaj pri svakoj objavi
const pauseBox = () => `<section class="sec"><h2>Pauza</h2><p class="soft">${appFrom() ? `Cijela aplikacija je pauzirana od ${sd(appFrom())}. Kad nastaviš, navike se vraćaju na Danas.` : 'Pauziraj cijelu aplikaciju, npr. dok si na putu ili bolestan. Svi dani se preskaču, a prosjek i nizovi ostaju.'}</p><div class="wrap"><button class="btn ${appFrom() ? 'p' : ''}" data-a="apz">${ui(appFrom() ? 'play' : 'pause')}${appFrom() ? 'Nastavi aplikaciju' : 'Pauziraj aplikaciju'}</button></div></section>`;
const pzFrom = h => `Od ${sd(h.pz.find(x => !x.b).a)}`;
function manage() {
  const A = live(), P = active().filter(ownPause), R = all().filter(h => h.archived);
  return `<div class="top"><div><h1>Navike</h1><p>${A.length} ${pl(A.length, 'aktivna navika', 'aktivne navike', 'aktivnih navika')}</p></div><button class="btn p" data-a="new">${ui('plus')}Nova</button></div>${notice()}
  ${A.length ? (A.length > 1 ? `<button class="btn" data-a="reorder" style="margin-bottom:14px">${ui('arrow-up-down')}Promijeni redoslijed</button>` : '') + A.map(h => `<div class="mrow">${ico(h)}<div class="t"><b>${esc(h.name)}</b><small>${esc(freqText(h))}</small></div><button class="ib" data-a="pz" data-id="${h.id}" aria-label="Pauziraj: ${esc(h.name)}">${ui('pause')}</button><button class="ib" data-a="edit" data-id="${h.id}" aria-label="Uredi: ${esc(h.name)}">${ui('pencil')}</button></div>`).join('') : P.length ? '' : empty()}
  ${P.length ? `<section class="sec pzs"><h2>Pauzirano</h2><p class="soft">Dani se preskaču i ne utječu na prosjek ni na niz. Ne prikazuju se na zaslonu Danas.</p>${P.map(h => `<div class="mrow">${ico(h)}<div class="t"><b>${esc(h.name)}</b><small>${pzFrom(h)}</small></div><button class="btn" data-a="pz" data-id="${h.id}" aria-label="Nastavi: ${esc(h.name)}">${ui('play')}Nastavi</button></div>`).join('')}</section>` : ''}
  ${R.length ? `<section class="sec"><h2>Arhiva</h2>${R.map(h => `<div class="mrow">${ico(h)}<div class="t"><b>${esc(h.name)}</b><small>${freqText(h)}</small></div><button class="ib" data-a="arch" data-id="${h.id}" aria-label="Vrati iz arhive: ${esc(h.name)}">${ui('archive-restore')}</button><button class="ib" data-a="del" data-id="${h.id}" aria-label="Obriši: ${esc(h.name)}">${ui('trash-2')}</button></div>`).join('')}</section>` : ''}`;
}
function settings() {
  return `<div class="top"><div><h1>Postavke</h1></div></div>${notice(true)}<div class="sets">
  ${lookBox()}${dayBox()}${active().length ? pauseBox() : ''}${syncBox()}${pinBox()}<section class="sec"><h2>Aplikacija i podaci</h2><p class="soft">${window.RITAM_APP ? `Navike su spremljene na ovom ${RITAM_APP === 'pc' ? 'računalu' : 'mobitelu'}, pa aplikacija radi i bez interneta. Povremeno spremi sigurnosnu kopiju.` : 'Navike su privatne i sinkroniziraju se na svim uređajima na kojima si prijavljen.'}</p><div class="wrap">${desk ? `<button class="btn" data-a="install">${ui('monitor-down')}${desk === 'installed' ? 'Otvori na računalu' : 'Instaliraj na računalo'}</button>` : ''}${dl ? `<button class="btn" data-a="export">${ui('download')}Sigurnosna kopija</button>` : ''}<button class="btn" data-a="import">${ui('upload')}Uvezi kopiju</button><claude-share></claude-share></div>${window.RITAM_APP ? `<p class="soft" style="margin-top:16px">Verzija ${VERZIJA}</p>` : ''}</section></div>`;
}

/* ---------- Detalji navike ---------- */
const ctOf = () => bucket[docs.x_prefs?.ct] ? docs.x_prefs.ct : 'w';
const bucket = {d: ['Dan', 120, d => d, (s, n) => add(s, n), s => `${+s.slice(8)}.${+s.slice(5, 7)}.`], w: ['Tjedan', 104, mon, (s, n) => add(s, 7 * n), s => `${+s.slice(8)}.${+s.slice(5, 7)}.`], m: ['Mjesec', 48, m1, mAdd, s => fmt(s, {month: 'short'}).replace('.', '')], y: ['Godina', 20, d => d.slice(0, 4) + '-01-01', (s, n) => +s.slice(0, 4) + n + '-01-01', s => s.slice(0, 4)]};
const noteList = h => { const o = []; Object.keys(docs).filter(k => k.startsWith(`l_${h.id}_`)).forEach(k => { for (const x in docs[k].d || {}) if (docs[k].d[x].n) o.push([`${k.slice(-4)}-${x.slice(1, 3)}-${x.slice(3)}`, docs[k].d[x].n]); }); return o.sort((a, b) => a[0] < b[0] ? 1 : -1); };
// Jedan dan u prikazu godine i ukupno: [boja, opis]
const part = (h, d) => L(h) || PER(h) ? 0 : Math.min(1, (entry(h, d).v || 0) / (goalAt(h, d) || 1)); // udio cilja i kad je dan označen kao neuspio
const dayCell = (h, d) => { const t = state(h, d), e = entry(h, d); return [t === 'fail' && L(h) ? 'var(--red)' : t === 'done' && !PER(h) ? 'var(--c)' : e.v && !L(h) ? `color-mix(in srgb,var(--c) ${PER(h) ? 100 : Math.round(25 + part(h, d) * 75)}%,var(--fill))` : '', e.v ? esc(qty(h, e.v)) : t === 'done' ? 'uspješno' : t === 'fail' ? 'neuspješno' : t === 'skip' ? 'preskočeno' : 'bez unosa']; };
// Listanje prstom: stranica lijevo i desno dodaje se tek kad povlačenje počne (vidi PAGES)
const pager = (k, html) => `<div class="pg" data-pg="${k}"><div class="pgt">${html}</div></div>`;
// Stranica kalendara: mjesec uvijek ima 6 redaka, pa se ostatak ekrana ne pomiče pri listanju
function calPage(h, dm, sp) {
  if (dm === 'y') return `<div class="yr">${Array.from({length: 12}, (_, k) => moBlock(`${sp}-${p2(k + 1)}-01`, h.start, `${sp}-12-31`, d => dayCell(h, d), false)).join('')}</div>`;
  const a = sp + '-01', len = +add(mAdd(a, 1), -1).slice(8), w = dow(a);
  return `<div class="cal">${DN.map(n => `<em>${n}</em>`).join('')}${'<span></span>'.repeat(w)}${Array.from({length: len}, (_, i) => { const d = `${sp}-${p2(i + 1)}`, t = d > today ? 'no' : state(h, d), p = ['done', 'no', 'skip'].includes(t) ? 0 : part(h, d), miss = !L(h) && !PER(h) && (t === 'fail' || d < today && due(h, d) && (!t || t === 'part')); return `<button data-a="cal" data-id="${h.id}" data-d="${d}" ${p ? `style="--p:${Math.round(Math.max(.14, Math.min(.9, p)) * 100)}%"` : ''} class="${t} ${miss ? 'miss' : ''} ${p ? 'pt' : ''} ${d === today ? 'today' : ''} ${entry(h, d).n ? 'nt' : ''}" ${d > today ? 'disabled' : ''} aria-label="${fmt(d, {day: 'numeric', month: 'long'})}: ${{done: 'uspješno', part: 'djelomično', skip: 'preskočeno', fail: 'neuspješno', no: 'nije planirano'}[t] || (miss ? 'neuspješno' : 'nije označeno')}${p ? `, ${Math.round(p * 100)} % cilja` : ''}">${i + 1}</button>`; }).join('')}${'<span class="fl"></span>'.repeat(42 - w - len)}</div>`;
}
const spOf = h => S.dp || today.slice(0, S.dm === 'y' ? 4 : 7);
function dStat(h) {
  const dm = S.dm, sp = spOf(h);
  const a = dm === 't' ? h.start : dm === 'y' ? sp + '-01-01' : sp + '-01', b = dm === 't' ? today : dm === 'y' ? sp + '-12-31' : add(mAdd(a, 1), -1), pa = dm === 'y' ? sp - 1 + '-01-01' : mAdd(a, -1), pb = add(a, -1);
  const p = perf(h, a, b), q = perf(h, pa, pb), st = streaks(h), has = dm !== 't' && pb >= h.start, v = pVal(h, today), g = h.goal, quit = QUIT(h);
  // mjeseci ili godine kao traka; crtica ispod naziva pokazuje uspješnost
  const chip = (v, n, x, y) => `<button data-a="dp" data-v="${v}" aria-pressed="${v === sp}" aria-label="${n}">${n}<u><i style="width:${(perf(h, x, y).score || 0) * 100}%"></i></u></button>`; let mons = '';
  if (dm === 'm') for (let m = m1(h.start), y = ''; m <= today; m = mAdd(m, 1)) { if (y !== m.slice(0, 4)) { y = m.slice(0, 4); mons += `<b>${y}.</b>`; } mons += chip(m.slice(0, 7), fmt(m, {month: 'short'}).replace('.', ''), m, add(mAdd(m, 1), -1)); }
  if (dm === 'y') for (let y = +h.start.slice(0, 4); y <= +today.slice(0, 4); y++) mons += chip(String(y), y + '.', y + '-01-01', y + '-12-31');
  const title = dm === 't' ? `Ukupno od ${sd(h.start, 1)}` : dm === 'y' ? `Godina ${sp}.` : cap(fmt(a, {month: 'long', year: 'numeric'}));
  const dlt = (x, y, goodUp, f = num) => { const k = x - y; return !has ? '' : Math.abs(k) < .005 ? 'isto kao prije' : `<span class="${goodUp == null ? '' : k > 0 === goodUp ? 'gr' : 'red'}">${k > 0 ? '▲' : '▼'} ${f(Math.abs(k))}</span>`; };
  const act = (x, y) => { let n = 0; for (let d = x; d <= y && d <= today; d = add(d, 1)) if (entry(h, d).v) n++; return n; };
  // tjedne i mjesečne navike: dani označeni kao neuspjeli, preskočeni se ne broje
  const fd = (x, y) => { let n = 0; for (let d = x < h.start ? h.start : x; d <= y && d <= today; d = add(d, 1)) if (entry(h, d).s === 'fail') n++; return n; }, dn = n => `${n} ${pl(n, 'dan', 'dana', 'dana')}`;
  const tile = (n, x, t, bar = '') => `<div><small>${n}</small><b>${x}</b>${bar}<small>${t || '&nbsp;'}</small></div>`;
  const cells = perf(h, h.start, today).cells.filter(c => c.t !== 'no'), l7 = cells.slice(-7), r = QUIT(h) ? 0 : Math.min(1, v / (g || 1)), days = n => `${n} ${uw(h, n)}`;
  const hero = `<div class="hero"><div><b>${st.cur}</b><span>${uw(h, st.cur)} ${QUIT(h) ? 'bez posrtaja' : L(h) ? 'bez prekoračenja' : 'u nizu'}</span></div><div class="l7">${l7.map(c => `<i title="${span(h, c.s)}" class="${L(h) && c.t === 'fail' ? 'rd' : ''}"><u style="width:${L(h) ? c.t === 'fail' ? 0 : 100 : c.r * 100}%"></u></i>`).join('')}</div><small>${l7.length ? sd(l7[0].s) : ''}<span>najdulji niz ${days(st.best.n)}</span></small></div>`;
  const now = quit ? tile('Dana bez posrtaja', p.ok, p.score == null ? '' : pct1(p.score)) : tile(MON(h) ? 'Ovaj mjesec' : PER(h) ? 'Ovaj tjedan' : 'Danas', L(h) ? qty(h, v) : pct1(r), L(h) ? `od najviše ${qty(h, g)}` : `${h.unit === 'h' ? hm(v) : num(v)} od ${qty(h, g)}`, `<div class="meter c"><i class="${over(h, today) ? 'rd' : ''}" style="width:${r * 100}%"></i></div>`);
  const left = PER(h) && !QUIT(h) ? paceOf(h, baseG(h), v) : null;
  const tiles = `<div class="tiles">${left ? tile(MON(h) ? 'Preostalo ovaj mjesec' : 'Preostalo ovaj tjedan', left[0], cap(left[1])).replace('<div>', '<div class="wide">') : ''}${now}${PER(h) && !L(h) ? tile('Neuspješno', dn(fd(a, b)), dlt(fd(a, b), fd(pa, pb), false)) : tile(L(h) ? quit ? 'Posrtaji' : 'Iznad granice' : 'Neuspješno', days(p.fails), dlt(p.fails, q.fails, false))}${PER(h) ? tile('Aktivnih dana', act(a, b), dlt(act(a, b), act(pa, pb), L(h) ? null : true)) : tile('Preskočeno', days(p.skips), dlt(p.skips, q.skips))}${quit ? tile('Praćeno', days(p.len), '') : tile('Ukupno', qty(h, sumIn(h, a, b)), dlt(sumIn(h, a, b), sumIn(h, pa, pb), !L(h), x => qty(h, x)))}</div>`;
  const cal = dm === 't' ? heat(h.start, today, d => dayCell(h, d), 'hdt') : pager('cal', calPage(h, dm, sp));
  const [, n, s0, nx, lb] = bucket[ctOf()], B = []; for (let x = s0(h.start), k = 0; x <= today; x = nx(x, 1)) { const e = add(nx(x, 1), -1), a1 = x < h.start ? h.start : x, e1 = e > today ? today : e; B.push([x, quit ? perf(h, a1, e1).ok : sumV(h, a1, e1)]); } if (B.length > n) B.splice(0, B.length - n);
  const on = B.filter(x => x[1] != null), mx = Math.max(...on.map(x => x[1]), .01), av = on.reduce((t, x) => t + x[1], 0) / (on.length || 1), cmp = x => h.unit === 'h' ? num(Math.round(x * 10) / 10) : mx >= 10000 ? num(Math.round(x / 100) / 10) + 'k' : num(Math.round(x * 10) / 10);
  const fk = L(h) ? 'b' : '', chart = fold('qty' + fk, quit ? 'Dani bez posrtaja' : 'Količina po razdoblju', `<p class="soft">Prosjek ${quit ? num(Math.round(av * 10) / 10) + ' dana' : qty(h, Math.round(av * 100) / 100)}${h.unit === 'h' && !quit ? ', stupci su u satima' : ''}</p><div class="hs" data-sk="q${ctOf()}"><div class="qb">${B.map(([x, v]) => `<div title="${sd(x, 1)}: ${esc(quit ? v + ' dana' : qty(h, v))}"><p><b style="bottom:${(v / mx * 100).toFixed(1)}%">${v ? cmp(v) : ''}</b><i class="${v ? '' : 'z'}" style="height:${(v / mx * 100).toFixed(1)}%"></i></p><span>${lb(x)}</span></div>`).join('')}</div></div>${seg('ct', Object.entries(bucket).map(([k, x]) => [k, x[0]]), ctOf(), 'Razdoblje grafa')}`, '', true);
  const list = PER(h) ? fold('wk' + fk, MON(h) ? 'Mjesec po mjesec' : 'Tjedan po tjedan', `<ul class="runs">${cells.slice(-104).reverse().map(c => { const bad = L(h) && c.t === 'fail'; return `<li><span>${span(h, c.s)}</span><div><i class="${bad ? 'rd' : ''}" style="width:${Math.min(100, c.v / (c.g || 1) * 100)}%"></i></div><b>${h.unit === 'h' ? hm(c.v) : num(c.v)} / ${h.unit === 'h' ? hm(c.g) : num(c.g)}</b></li>`; }).join('')}</ul>`, '', true)
    : st.runs.length ? fold('runs' + fk, 'Najdulji nizovi', `<ul class="runs">${[...st.runs].sort((x, y) => y.n - x.n).slice(0, 6).map(x => `<li><span>${x.n > 1 ? `${sd(x.a)} – ${sd(x.b)}` : sd(x.a)}</span><div><i style="width:${x.n / st.best.n * 100}%"></i></div><b>${x.n} ${uw(h, x.n)}</b></li>`).join('')}</ul>`, '', true) : '';
  const G = goalsOf(h), gls = fold('gls' + fk, 'Ciljevi', `<div class="gls">${G.map(([id, g]) => `<button data-a="goal" data-id="${h.id}" data-v="${id}" aria-label="Otvori: ${GT[g.k]}">${goalBar(h, g)}</button>`).join('')}<button class="btn" data-a="goal" data-id="${h.id}" data-v="">${ui('target')}Dodaj cilj</button></div>`, G.length ? `<span class="fc">${G.filter(([, g]) => goalNow(h, g) >= g.n).length} od ${G.length}</span>` : '');
  const succ = fold('succ' + fk, 'Uspješnost', `${seg('gs', MON(h) ? GS.slice(2) : PER(h) ? GS.slice(1) : GS, gsOf(h), 'Graf uspješnosti')}${graph(h, h.start, today, true)}`, '', true);
  const ws = fold('wd' + fk, 'Po danima u tjednu', (docs.x_prefs?.cl?.['wd' + fk] ?? true) ? '' : weekdays(h, a, b), '', true);
  return `${hero}${gls}${seg('dm', [['m', 'Mjesec'], ['y', 'Godina'], ['t', 'Ukupno']], dm, 'Razdoblje')}${mons ? `<div class="mons" data-sk="mons">${mons}</div>` : ''}<h2 class="pt">${title}</h2>${tiles}${cal}${succ}${ws}${chart}${list}`;
}
// Povijest unosa: dani od najnovijeg, u danu unosi od najnovijeg; povlačenjem ulijevo unos se briše
function history_(h) {
  const D_ = []; Object.keys(docs).filter(k => k.startsWith(`l_${h.id}_`)).forEach(k => { for (const x in docs[k].d || {}) { const e = docs[k].d[x]; if (e.v > 0 || e.s) D_.push([`${k.slice(-4)}-${x.slice(1, 3)}-${x.slice(3)}`, e]); } });
  D_.sort((a, b) => a[0] < b[0] ? 1 : -1); if (!D_.length) return '<p class="soft" style="margin-top:16px">Još nema unosa. Svaki novi unos pojavit će se ovdje s vremenom.</p>';
  const r = (d, i, ic, t, time) => `<li class="row lr"><div class="rm">${ui(ic)}<span>${t}</span><small>${time}</small><button class="ib lx" data-a="ldel" data-id="${h.id}" data-d="${d}" data-i="${i}" aria-label="Obriši unos: ${t}${time ? ', ' + time : ''}">${ui('trash-2')}</button></div><div class="sw" aria-hidden="true"><button tabindex="-1" data-a="ldel" data-id="${h.id}" data-d="${d}" data-i="${i}">${ui('trash-2')}Obriši</button></div></li>`;
  return D_.slice(0, S.hn).map(([d, e]) => { const l = logs(e).reverse(); return `<section class="lh"><h3>${d === today ? 'Danas' : d === add(today, -1) ? 'Jučer' : cap(fmt(d, {weekday: 'short', day: 'numeric', month: 'long', year: d.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'}))}${l.length > 1 ? `<small>${esc(qty(h, e.v))}</small>` : ''}</h3><ul>${e.s === 'ok' ? r(d, 's', 'circle-check', 'Potvrđen uspješan dan', '') : e.s ? r(d, 's', e.s === 'skip' ? 'skip-forward' : 'circle-x', e.s === 'skip' ? 'Preskočeno' : QUIT(h) ? 'Posrtaj' : 'Neuspješno', '') : ''}${l.map(x => r(d, x.i, ONE(h) ? 'circle-check' : 'square-pen', ONE(h) && x.v === 1 ? 'Dovršeno' : esc(qty(h, x.v)), x.t)).join('')}</ul></section>`; }).join('') + (D_.length > S.hn ? `<button class="btn" data-a="lmore" style="width:100%;margin-top:14px">Prikaži starije</button>` : '');
}
function detail() {
  const h = S.sel && habit(S.sel);
  $('app').classList.toggle('open', !!h);
  if (!h) return paint('detail', '', '');
  const notes = S.dt === 'notes' ? noteList(h) : [], li = (n, v) => v ? `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>` : '';
  const body = S.dt === 'log' ? history_(h) : S.dt === 'notes' ? `<button class="btn" data-a="cnote" data-id="${h.id}">${ui('plus')}Bilješka za danas</button>${notes.length ? `<ul class="notes">${notes.map(([d, n]) => `<li><button data-a="note" data-id="${h.id}" data-d="${d}"><small>${fmt(d, {day: 'numeric', month: 'long', year: 'numeric'})}</small>${esc(n)}</button></li>`).join('')}</ul>` : '<p class="soft" style="margin-top:16px">Još nema bilješki. Uz svaki dan možeš zapisati kako je prošlo.</p>'}`
    : S.dt === 'info' ? `<dl>${li('Vrsta', L(h) ? QUIT(h) ? 'Prekidam' : 'Ograničavam' : 'Gradim')}${li('Cilj', freqText(h))}${li('Početak', fmt(h.start, {day: 'numeric', month: 'long', year: 'numeric'}))}${h.gh.length ? `<div><dt>Prijašnji ciljevi</dt><dd>${[...h.gh].reverse().map(x => `${esc(qty(h, x.goal))} ${per(h)}, do ${sd(x.to, 1)}`).join('<br>')}</dd></div>` : ''}</dl><div class="wrap"><button class="btn" data-a="edit" data-id="${h.id}">${ui('pencil')}Uredi</button>${h.archived ? '' : `<button class="btn" data-a="pz" data-id="${h.id}">${ui(ownPause(h) ? 'play' : 'pause')}${ownPause(h) ? 'Nastavi' : 'Pauziraj'}</button>`}<button class="btn" data-a="arch" data-id="${h.id}">${ui(h.archived ? 'archive-restore' : 'archive')}${h.archived ? 'Vrati' : 'Arhiviraj'}</button><button class="btn d" data-a="del" data-id="${h.id}">${ui('trash-2')}Obriši</button></div>` : dStat(h);
  paint('detail', `<div class="dp c${h.color}"><div class="dh"><button class="ib" data-a="close" aria-label="Zatvori detalje">${ui('x')}</button><div></div><button class="ib" data-a="edit" data-id="${h.id}" aria-label="Uredi naviku">${ui('pencil')}</button><button class="ib" data-a="more" data-id="${h.id}" aria-label="Više opcija">${ui('ellipsis')}</button></div>
  <div class="dt">${ico(h)}<div><h2>${esc(h.name)}</h2><small>${esc(freqText(h))}</small></div></div>${ownPause(h) && !h.archived ? `<div class="pzb">${ui('pause')}<span><b>Pauzirano</b><small>${pzFrom(h)}</small></span><button class="btn" data-a="pz" data-id="${h.id}">${ui('play')}Nastavi</button></div>` : h.archived ? '' : appBox()}${seg('dt', [['stat', 'Napredak'], ['log', 'Povijest'], ['notes', 'Bilješke'], ['info', 'O navici']], S.dt, 'Dio detalja')}${body}</div>`, h.id + S.dt);
}

const keyOf = e => e?.dataset?.a && [e.closest('#side,#main,#detail,#tabs,#dock')?.id, e.dataset.a, e.dataset.id, e.dataset.d, e.dataset.v, e.dataset.n, e.dataset.f].join('|');
// zamjenjuje samo čvorove koji se razlikuju, pa pomaci i animacije ostaju
function patch(a, b) {
  if (a.isEqualNode(b)) return;
  if (a.nodeType !== 1 || a.nodeName !== b.nodeName || a.childNodes.length !== b.childNodes.length || a.dataset.id !== b.dataset.id) return a.replaceWith(b);
  for (const {name} of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const {name, value} of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const B = [...b.childNodes]; [...a.childNodes].forEach((x, i) => patch(x, B[i]));
}
const last = {};
function paint(id, html, key = '') { // true ako je DOM promijenjen
  const e = $(id), o = last[id]; if (o && o.html === html) return false;
  last[id] = {html, key};
  if (!o || o.key !== key) { e.innerHTML = html; return true; }
  const t = document.createElement('template'); t.innerHTML = html; const A = [...e.childNodes], B = [...t.content.childNodes];
  if (A.length !== B.length) e.replaceChildren(...B); else A.forEach((x, i) => patch(x, B[i]));
  return true;
}
function render() {
  if (mode === 'load') return side();
  if (S.f === 'time') { S.f = 'all'; S.fv = ''; }
  const had = new Set(document.querySelectorAll('[data-sk]')), k = keyOf(document.activeElement), fid = document.activeElement?.id, sk = {}; document.querySelectorAll('[data-sk]').forEach(e => sk[e.dataset.sk] = e.scrollLeft);
  side();
  const pm = !(S.sel && last.main?.key === S.view && $('app').classList.contains('open') && innerWidth <= 759) && paint('main', `<div class="page">${{danas: journal, napredak: progress, navike: manage, postavke: settings}[S.view]()}</div>`, S.view);
  paint('dock', dock(), S.view);
  const t = $('detail').scrollTop; detail(); $('detail').scrollTop = t;
  if (pm) closeRow();
  if (watchDay !== today && mode === 'ok') { watchDay = today; setTimeout(goalWatch, 700); }
  document.querySelectorAll('[data-sk]').forEach(e => { if (!had.has(e)) e.scrollLeft = sk[e.dataset.sk] ?? (e.dataset.sk === 'chips' ? 0 : 1e5); });
  if (fid && ['pf'].includes(fid)) $(fid)?.focus({preventScroll: true});
  if (k && !$('dlg').open && keyOf(document.activeElement) !== k) [...document.querySelectorAll('#app [data-a]')].find(e => keyOf(e) === k)?.focus({preventScroll: true});
}

/* ---------- Dijalozi ---------- */
let tt;
function toast(msg, undo) {
  const t = $('toast'); t.textContent = ''; t.style.cssText = ''; const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Poništi'; b.onclick = () => { t.className = ''; undo(); }; t.append(b); }
  t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', undo ? 5000 : 3500);
}
function cheer(undo) {
  const s = dayScore(today), left = s.n - s.k, p = s.n ? s.k / s.n : 1;
  toast(!s.n ? 'Bravo!' : left ? `${pl(left, 'Bravo! Ostala je još', 'Bravo! Ostale su još', 'Bravo! Ostalo je još')} ${left} ${pl(left, 'navika', 'navike', 'navika')}.` : 'Bravo! Sve dnevne navike su gotove.', undo);
  const t = $('toast'), m = innerWidth <= 759, k = $('dock'), r = k.offsetHeight && !$('app').classList.contains('open') ? k.getBoundingClientRect() : null, b = $('tabs').getBoundingClientRect();
  t.className = 'on win'; t.insertAdjacentHTML('beforeend', `<i class="pie" style="--p:${Math.round(p * 100)}%" aria-hidden="true"></i><em aria-hidden="true"></em>`);
  // na mobitelu traka sjeda točno preko dana; u detaljima navike na dno zaslona
  if (m) { t.style.cssText = r ? `bottom:${Math.round(innerHeight - r.bottom)}px;height:${Math.round(r.height)}px` : `bottom:${$('app').classList.contains('open') ? 0 : Math.round(innerHeight - b.top)}px;height:72px`; t.style.margin = '0'; }
}
function sheet(html) { const d = $('dlg'); d.innerHTML = html; d.scrollTop = 0; if (!d.open) d.showModal(); }
const shut = () => { form = null; if ($('dlg').open) $('dlg').close(); };
$('dlg').addEventListener('close', () => { form = null; });
let downOut = false;
$('dlg').addEventListener('pointerdown', e => downOut = e.target === $('dlg'));
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && downOut && form?.k !== 'habit') shut(); });
const head = t => `<header><h2>${esc(t)}</h2><button type="button" class="ib" data-a="shut" aria-label="Zatvori">${ui('x')}</button></header>`;

function habitForm(h, v) {
  form = {k: 'habit', id: h?.id || null, v: v || {kind: S.view === 'danas' && S.f === 'limit' ? 'limit' : 'build', name: '', icon: 'target', color: active().length % 8, goal: 1, unit: '', step: 1, freq: {t: 'day', days: [0, 1, 2, 3, 4]}, time: 'any', area: S.f === 'area' ? S.fv : '', start: today}};
  drawForm();
}
function drawForm() {
  const v = form.v, at = (c, x) => `aria-pressed="${c === x}"`;
  const fseg = (k, l, cur) => `<div class="seg" role="group">${l.map(([x, n]) => `<button type="button" data-a="pick" data-k="${k}" data-v="${x}" ${at(cur, x)}>${n}</button>`).join('')}</div>`;
  const y = $('dlg').scrollTop;
  sheet(`<form class="fm c${v.color}" id="hform" novalidate>${head(form.id ? 'Uredi naviku' : 'Nova navika')}
  <label>Naziv<input id="f-name" maxlength="80" value="${esc(v.name)}" placeholder="Npr. Čitati prije spavanja" autocomplete="off"></label>
  ${fseg('kind', [['build', 'Gradim naviku'], ['limit', 'Ograničavam ili prekidam']], v.kind || 'build')}
  ${v.kind === 'limit' ? '<p class="soft" style="margin:-8px 0">Uspješno je dok ne prijeđeš granicu. Za potpuni prekid ostavi 0, pa bilježiš samo posrtaje.</p>' + `<div class="lb">Granica vrijedi${fseg('ft', [['day', 'Po danu'], ['sum', 'Po tjednu'], ['month', 'Po mjesecu']], v.freq.t)}</div>` : `<div class="lb">Koliko često${fseg('ft', [['day', 'Svaki dan'], ['days', 'Određeni dani'], ['sum', 'Tjedno'], ['month', 'Mjesečno']], v.freq.t)}
  ${v.freq.t === 'days' ? `<div class="days">${DN.map((n, i) => `<button type="button" data-a="dayp" data-i="${i}" aria-pressed="${v.freq.days.includes(i)}">${n}</button>`).join('')}</div>` : ''}${['sum', 'month'].includes(v.freq.t) ? `<div class="lb" style="margin-top:8px">Dani kad to radiš<div class="days">${DN.map((n, i) => `<button type="button" data-a="wdp" data-i="${i}" aria-pressed="${wdOf(v).includes(i)}">${n}</button>`).join('')}</div><p class="soft" style="font-weight:400">Isključeni dani ne ulaze u tempo do cilja.</p></div>${/^\s*(h|min)\s*$/.test(v.unit) ? '' : `<button type="button" class="chk" data-a="oncep" role="checkbox" aria-checked="${!!v.once}"><span>${v.once ? ui('check') : ''}</span>Najviše jednom dnevno, kvačicom</button>`}` : ''}</div>`}
  <div class="two"><label>${(v.kind === 'limit' ? ['Najviše dnevno', 'Najviše tjedno', 'Najviše mjesečno'] : ['Dnevni cilj', 'Tjedni cilj', 'Mjesečni cilj'])[['sum', 'month'].indexOf(v.freq.t) + 1]}<input id="f-goal" inputmode="decimal" value="${esc(String(v.goal).replace('.', ','))}"></label><label>Jedinica<input id="f-unit" maxlength="16" value="${esc(v.unit)}" placeholder="min, str…" autocomplete="off"></label><label>Korak<input id="f-step" inputmode="decimal" value="${esc(String(v.step).replace('.', ','))}"></label></div>
  ${form.id && !(v.kind === 'limit' && !+v.goal) ? `<button type="button" class="chk" data-a="allp" role="checkbox" aria-checked="${!!v.all}"><span>${v.all ? ui('check') : ''}</span>Novi cilj vrijedi i za prošle dane</button>` : ''}
  ${endBox(v)}
  <div class="lb">Ikona<div class="icons">${Object.keys(HABIT_ICONS).map(k => `<button type="button" data-a="pick" data-k="icon" data-v="${k}" ${at(v.icon, k)} aria-label="${k}">${ui(k)}</button>`).join('')}</div></div>
  <div class="lb">Boja<div class="cols">${Array.from({length: NC}, (_, i) => `<button type="button" class="c${i}" data-a="pick" data-k="color" data-v="${i}" ${at(v.color, i)} aria-label="Boja ${i + 1}"><i></i></button>`).join('')}</div></div>
  <label>Početak<input id="f-start" type="date" value="${esc(v.start)}"></label>
  <p class="err" id="f-err" role="alert" hidden></p>
  <footer><button class="btn p">Spremi</button></footer></form>`);
  $('dlg').scrollTop = y;
}
// Što se računa kad razdoblje završi bez ispunjenja (loše navike: bez ijednog unosa)
const endOf = (v, o = form.id && habit(form.id)) => o && o.kind === (v.kind || 'build') ? endAt(o, today) : endDef(v.kind);
function endBox(v) {
  const lim = v.kind === 'limit', quit = lim && !toNum(String(v.goal)), i = quit ? 0 : ['sum', 'month'].indexOf(v.freq.t) + 1, was = endOf(v), c = v.end ?? was, n = ['dan', 'tjedan', 'mjesec'][i];
  const L_ = lim ? [['done', 'Uspješno'], ['skip', 'Preskočeno'], ['fail', 'Neuspješno']] : [['fail', 'Neuspješno'], ['skip', 'Preskočeno'], ['done', 'Ispunjeno']];
  const say = lim ? {done: `${cap(n)} je uspješan dok ne ${quit ? 'zabilježiš posrtaj' : 'prijeđeš granicu'}, ne moraš ništa potvrđivati.`, skip: `${cap(n)} bez unosa ili potvrde ne ulazi u uspješnost.`, fail: `Uspješan ${n} moraš potvrditi ${quit ? 'kvačicom' : 'unosom ili povlačenjem udesno'}.`} : {fail: `${cap(n)} se računa kao neuspješan i prekida niz.`, skip: `${cap(n)} ne ulazi u uspješnost, a niz ostaje.`, done: `${cap(n)} se računa kao ispunjen i bez tvog unosa.`};
  return `<div class="lb">Ako do kraja ${['dana', 'tjedna', 'mjeseca'][i]} ${lim ? 'ništa ne upišeš' : 'nije ispunjeno'}<div class="seg" role="group">${L_.map(([k, t]) => `<button type="button" data-a="endp" data-v="${k}" aria-pressed="${k === c}">${t}</button>`).join('')}</div><p class="soft" style="font-weight:400">${say[c]}</p>${form.id && c !== was ? `<button type="button" class="chk" data-a="endall" role="checkbox" aria-checked="${!!v.endAll}"><span>${v.endAll ? ui('check') : ''}</span>Vrijedi i za prošle dane</button>` : ''}</div>`;
}
// promjena vrijedi od danas, osim ako je odabrano da vrijedi i unatrag
endBox.save = v => {
  const o = form.id && habit(form.id), same = o && o.kind === (v.kind || 'build'), was = endOf(v), c = v.end ?? was;
  if (same && c === was) return {eh: o.eh}; const all = !same || v.endAll;
  return {eh: all ? c === endDef(v.kind) ? [] : [{d: '2000-01-01', v: c}] : [...o.eh.filter(x => x.d < today), {d: today, v: c}]};
};
const wdOf = v => v.wd || [0, 1, 2, 3, 4, 5, 6];
function saveHabit() {
  const v = form.v, goal = toNum(v.goal), step = toNum(v.step);
  const bad = !v.name.trim() ? ['f-name', 'Upiši naziv navike.'] : !(goal > 0 || v.kind === 'limit' && goal === 0) ? ['f-goal', v.kind === 'limit' ? 'Granica mora biti 0 ili više.' : 'Cilj mora biti veći od 0.'] : !(step > 0) ? ['f-step', 'Korak mora biti veći od 0.'] : v.kind !== 'limit' && v.freq.t === 'days' && !v.freq.days.length ? [null, 'Odaberi barem jedan dan.'] : null;
  if (bad) { $('f-err').textContent = bad[1]; $('f-err').hidden = false; $(bad[0])?.focus(); if (!bad[0]) $('f-err').scrollIntoView(); return; }
  if (v.kind === 'limit' && !goal) v.freq.t = 'day';
  const id = form.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), isNew = !form.id;
  const b = {kind: v.kind || 'build', name: v.name.trim(), icon: v.icon, color: v.color, goal, unit: v.unit.trim(), step, freq: {t: v.freq.t, days: v.freq.days}, wd: wdOf(v), once: !!v.once, ...(endBox.save(v)), time: v.time, start: v.start || today};
  // promjena cilja: dosadašnja razdoblja zadržavaju stari cilj
  if (!isNew) { const o = habit(id), to = add(pS(o, today), -1), same = o.freq.t === b.freq.t || !PER(o) && !['sum', 'month'].includes(b.freq.t); b.gh = v.all || !same || o.kind !== b.kind ? [] : o.goal !== goal && to >= o.start && o.gh.at(-1)?.to !== to ? [...o.gh, {to, goal: o.goal}] : o.gh; }
  if (isNew) Object.assign(b, {archived: false, order: Date.now()});
  shut(); change(() => put('h_' + id, b)); toast(isNew ? 'Navika je dodana' : 'Promjene su spremljene');
}

function logSheet(h, d, v) {
  const e = entry(h, d); form = {k: 'log', id: h.id, d, v: v || {v: inp(h, e.v || 0), n: e.n || ''}};
  sheet(`<form class="fm c${h.color}" id="lform">${head(h.name)}<p class="soft" style="margin-top:-14px">${cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'}))}, ${QUIT(h) ? 'bez posrtaja' : `${L(h) ? 'najviše' : 'cilj'} ${esc(qty(h, goalAt(h, d)))} ${per(h)}`}${h.unit === 'h' ? '. Upiši 1:30 ili 1,5.' : ''}</p>
  <div class="step"><button type="button" class="btn" data-a="stp" data-n="-1" aria-label="Smanji">${ui('minus')}</button><input id="l-v" inputmode="decimal" enterkeyhint="done" aria-label="Količina" value="${esc(form.v.v)}"><button type="button" class="btn" data-a="stp" data-n="1" aria-label="Povećaj">${ui('plus')}</button></div>
  <label>Bilješka<textarea id="l-n" maxlength="1000" placeholder="Kako je prošlo?">${esc(form.v.n)}</textarea></label>
  <footer><button class="btn p">Spremi</button></footer></form>`);
}
/* Preglednici koji ne smanje prostor sami (iPhone): obrazac se podigne za visinu tipkovnice */
{ const vv = window.visualViewport, kb = () => { const k = vv.scale > 1.05 ? 0 : Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kb', k > 80 ? Math.round(k) + 'px' : '0px'); }; if (vv) { vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); } }
// dok se prostor mijenja, polje u koje se piše ostaje vidljivo
addEventListener('resize', () => { const e = document.activeElement; if ($('dlg').open && $('dlg').contains(e) && /INPUT|TEXTAREA/.test(e.tagName)) e.scrollIntoView({block: 'nearest'}); });
function sortSheet() {
  const c = sortOf(S.view);
  sheet(`<div class="fm">${head('Poredaj navike')}<div class="menu plain">${Object.entries(SORTS).map(([k, n]) => `<button data-a="sset" data-v="${k}" aria-pressed="${k === c}">${n}${k === c ? ui('check') : ''}</button>`).join('')}</div><footer><button class="btn p" data-a="reorder">${ui('grip-vertical')}Složi moj redoslijed</button></footer></div>`);
}
function orderSheet() {
  form = {k: 'order'};
  sheet(`<div class="fm">${head('Moj redoslijed')}<p class="soft" style="margin-top:-14px">Uhvati ručicu i povuci naviku gore ili dolje.</p><ul id="ord">${active().map(h => `<li data-id="${h.id}">${ico(h)}<b>${esc(h.name)}</b><button class="ib hd" aria-label="Premjesti: ${esc(h.name)}, strelice gore i dolje">${ui('grip-vertical')}</button></li>`).join('')}</ul><footer><button class="btn p" data-a="odone">Gotovo</button></footer></div>`);
}
const saveOrder = () => change(() => [...document.querySelectorAll('#ord li')].forEach((l, i) => { const h = habit(l.dataset.id); if (h && h.order !== i + 1) put('h_' + h.id, {order: i + 1}); }));
/* povlačenje: pomiču se susjedi, a povučeni redak ostaje u DOM-u da se dodir ne prekine */
let drag = null;
const dragTo = () => {
  const {li, y} = drag, p = li.previousElementSibling, n = li.nextElementSibling, mid = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
  if (p && y < mid(p)) li.after(p); else if (n && y > mid(n)) li.before(n); else return; drag.moved = true; dragTo();
};
$('dlg').addEventListener('pointerdown', e => { const b = e.target.closest('.hd'); if (!b) return; e.preventDefault(); b.setPointerCapture(e.pointerId); drag = {li: b.closest('li'), y: e.clientY}; drag.li.classList.add('drag');
  drag.t = setInterval(() => { const d = $('dlg'), r = d.getBoundingClientRect(), k = drag.y < r.top + 70 ? -9 : drag.y > r.bottom - 70 ? 9 : 0; if (k) { d.scrollTop += k; dragTo(); } }, 16); });
$('dlg').addEventListener('pointermove', e => { if (drag) { drag.y = e.clientY; dragTo(); } });
for (const t of ['pointerup', 'pointercancel']) $('dlg').addEventListener(t, () => { if (!drag) return; clearInterval(drag.t); drag.li.classList.remove('drag'); if (drag.moved) saveOrder(); drag = null; });
$('dlg').addEventListener('keydown', e => { const b = e.target.closest('.hd'), li = b?.closest('li'); if (!li || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); const u = e.key === 'ArrowUp', o = u ? li.previousElementSibling : li.nextElementSibling; if (!o) return; u ? li.after(o) : li.before(o); b.focus(); saveOrder(); });
// dodatni cilj navike: tjedni, mjesečni ili ukupni
const goalNum = h => { const t = String(form.v.n).trim(); return /^\d{1,3}(\.\d{3})+$/.test(t) ? +t.replace(/\./g, '') : /^\d+([.,:]\d+)?$/.test(t) ? toNum(t) : NaN; };
function goalPrev() {
  $('f-err').hidden = true; const h = habit(form.id), v = form.v, n = goalNum(h); if (!h) return;
  const now = goalNow(h, {k: v.k, m: v.m, n: 1, from: v.from, h: [], p: []}); $('g-prev').textContent = n > 0 ? `Sada: ${goalTxt(h, {m: v.m, n}, now)}, ${pct1(now / n)}` : `Sada imaš ${v.m === 'qty' ? qty(h, now) : `${now} ${L(h) ? uw(h, now) : pl(now, 'dan', 'dana', 'dana')}`}`;
}
// Cilj u detalje: stanje, prošla razdoblja ili datum ispunjenja
function goalInfo(h, id) {
  const g = h?.gl[id]; if (!g) return; const b = (a, t, c = '') => `<button class="btn ${c}" data-a="${a}" data-id="${h.id}" data-v="${id}">${t}</button>`; let body, hit = '';
  if (g.k === 'total') {
    hit = gOk(goalNow(h, g), g.n) ? goalHit(h, g) : ''; const left = g.n - goalNow(h, g);
    body = `<p class="soft">${hit ? `Ispunjeno ${fmt(hit, {day: 'numeric', month: 'long', year: 'numeric'})} Možeš postaviti sljedeći, a brojanje se nastavlja.` : `Još ${goalAmt(h, g, r4(left))} do cilja.`}</p>${g.p.length ? `<h3>Prijašnji ispunjeni ciljevi</h3><ul class="gp">${[...g.p].reverse().map(x => `<li>${ui('circle-check')}<span>${goalAmt(h, g, x.n)}</span><small>${x.d ? sd(x.d, 1) : ''}</small></li>`).join('')}</ul>` : ''}`;
  } else {
    const P = goalPast(h, g), done = P.slice(1), ok = done.filter(x => x.ok).length, nm = x => g.k === 'year' ? x.s.slice(0, 4) + '.' : g.k === 'month' ? cap(fmt(x.s, {month: 'short', year: 'numeric'})) : `${sd(x.s)} – ${sd(add(x.s, 6))}`;
    body = done.length ? `<p class="soft">${{week: 'Prošlih tjedana', month: 'Prošlih mjeseci', year: 'Prošlih godina'}[g.k]} ispunjeno: ${ok} od ${done.length}</p><ul class="runs gh">${P.slice(0, 104).map(x => `<li class="${x.ok ? 'ok' : ''}"><span>${x.open ? {week: 'Ovaj tjedan', month: 'Ovaj mjesec', year: 'Ova godina'}[g.k] : nm(x)}</span><div><i style="width:${Math.min(100, x.v / x.n * 100)}%"></i></div><b title="${esc(goalTxt(h, {...g, n: x.n}, x.v))}">${x.ok ? ui('circle-check') : ''}${pct1(x.v / x.n)}</b></li>`).join('')}</ul>` : '<p class="soft">Prošla razdoblja pojavit će se ovdje kad ovo završi.</p>';
  }
  sheet(`<div class="fm c${h.color}">${head(h.name)}<div class="gbig">${goalBar(h, g)}</div>${body}<footer>${b('gedit', 'Uredi')}${hit ? b('gnext', 'Postavi sljedeći', 'p') : ''}</footer></div>`);
}
const nextGoal = (g) => g.m === 'days' ? [7, 14, 21, 30, 60, 90, 120, 180, 270, 365, 500, 730, 1000].find(x => x > g.n) || g.n + 365 : g.n * 2;
function goalSheet(h, k, v, next) {
  const free = goalKinds(h), g = k && h.gl[k];
  form = {k: 'goal', id: h.id, v: v || (g ? {k: g.k, old: k, m: g.m, n: inp(g.m === 'qty' ? h : {}, next ? nextGoal(g) : g.n), from: g.from || h.start, next: !!next} : {k: L(h) ? 'total' : MON(h) ? 'month' : 'week', old: '', m: goalMeas(h)[0], n: '', from: h.start})}; v = form.v;
  const kinds = v.next ? [v.k] : free, ms = goalMeas(h);
  sheet(`<form class="fm c${h.color}" id="gform" novalidate>${head(v.next ? 'Sljedeći cilj' : v.old ? 'Uredi cilj' : 'Novi cilj')}<p class="soft" style="margin-top:-14px">${esc(h.name)}</p>
  ${kinds.length > 1 ? seg('gk', kinds.map(x => [x, GT[x].replace(' cilj', '')]), v.k, 'Vrsta cilja') : ''}
  ${ms.length > 1 && !v.next ? `<div class="lb">Što se broji${seg('gm', [['qty', h.unit ? {h: 'Sati', min: 'Minute'}[h.unit] || esc(h.unit) : 'Koliko puta'], ['days', PER(h) ? 'Aktivni dani' : 'Uspješni dani']], v.m, 'Što se broji')}</div>` : ''}
  <label>Cilj<span class="uv"><input id="g-n" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="Npr. 30" value="${esc(v.n)}"><em>${v.m === 'qty' ? esc(h.unit || 'puta') : L(h) ? uw(h, 5) : 'dana'}</em></span></label>
  <p id="g-prev" class="soft" aria-live="polite" style="margin-top:-8px"></p>
  ${v.k === 'total' && !v.next ? `<label>Broji od<input id="g-from" type="date" max="${today}" value="${esc(v.from)}"></label>` : ''}<p class="err" id="f-err" role="alert" hidden></p>
  <footer>${v.old && !v.next ? '<button type="button" class="btn d" data-a="gdel">Ukloni</button>' : ''}<button class="btn p">Spremi</button></footer></form>`);
  goalPrev();
}
/* Poruka kad se cilj ispuni: odmah nakon unosa, a za ciljeve koji se ispune protekom dana (npr. 30 dana bez posrtaja) pri otvaranju aplikacije. */
const SEEN = 'navike.ciljevi', seenL = () => { try { const l = JSON.parse(localStorage.getItem(SEEN)); return Array.isArray(l) ? l : []; } catch { return []; } };
const seenAdd = l => { try { localStorage.setItem(SEEN, JSON.stringify([...new Set([...seenL(), ...l])].slice(-300))); } catch {} };
const seenKey = (h, id, n) => `${h}|${id}|${n}`, goalSeen = (hid, id, n) => { const h = habit(hid), g = h?.gl[id]; if (g?.k === 'total' && gOk(goalNow(h, g), g.n)) seenAdd([seenKey(hid, id, n)]); };
const celeOff = () => { clearTimeout(celeT); $('cele')?.remove(); }; let celeT = 0;
const goalOpen = (id, v) => { S.sel = id; S.dt = 'stat'; render(); $('detail').scrollTop = 0; if (v && v !== 'base') goalInfo(habit(id), v); };
function celebrate(l) { // l = [[navika, id cilja]]
  celeOff(); seenAdd(l.filter(([h, k]) => h.gl[k]?.k === 'total').map(([h, k]) => seenKey(h.id, k, h.gl[k].n)));
  const e = document.createElement('div'), [h, k] = l[0], calm = matchMedia('(prefers-reduced-motion:reduce)').matches; e.id = 'cele'; e.className = 'c' + h.color; e.setAttribute('role', 'status');
  e.innerHTML = `<button data-a="cele" data-id="${h.id}" data-v="${k}">${ico(h, 1)}<span><b>${l.length > 1 ? `${l.length} ${pl(l.length, 'cilj ispunjen', 'cilja ispunjena', 'ciljeva ispunjeno')}` : 'Cilj ispunjen'}</b>${l.slice(0, 3).map(([h, k]) => `<small>${esc(h.name)}: ${esc(goalSay(h, k))}</small>`).join('')}</span></button>${calm ? '' : Array.from({length: 26}, (_, i) => `<i class="c${[h.color, 0, 2, 4, 6, 8][i % 6] % NC}" style="--x:${Math.round(Math.random() * 300 - 150)}px;--y:${Math.round(Math.random() * 190 + 60)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;animation-delay:${Math.round(Math.random() * 140)}ms"></i>`).join('')}`;
  $('app').append(e); navigator.vibrate?.([30, 60, 40]); celeT = setTimeout(celeOff, 5500);
}
let watchDay = '';
function goalWatch() { // ukupni ciljevi loših navika ispune se sami kad dan završi
  if (document.documentElement.classList.contains('zak')) return setTimeout(goalWatch, 1500);
  const l = seenL(), now = active().filter(L).flatMap(h => goalsOf(h).filter(([k, g]) => gOk(goalNow(h, g), g.n) && !l.includes(seenKey(h.id, k, g.n))).map(([k, g]) => [h, k, goalHit(h, g)])); if (!now.length) return;
  seenAdd(now.map(([h, k]) => seenKey(h.id, k, h.gl[k].n))); const n = now.filter(x => x[2] >= add(today, -3)); if (n.length) celebrate(n); // davno ispunjeni se ne javljaju
}
const PRE = [7, 14, 28, 60, 90];
function perSheet() {
  const k = form.v.k, p = S.per, [a, b] = period(active()), it = (kk, v, n, on) => `<button data-a="pset" data-k="${kk}" data-v="${v}">${n}${on ? ui('check') : ''}</button>`, M = [], Y = [];
  for (let m = m1(today), e = m1(begin(active())); m >= e; m = mAdd(m, -1)) M.push(m.slice(0, 7)); for (let y = +today.slice(0, 4); y >= +begin(active()).slice(0, 4); y--) Y.push(String(y));
  sheet(`<form class="fm" id="pform">${head('Razdoblje')}${seg('pk', [['days', 'Dani'], ['month', 'Mjesec'], ['year', 'Godina']], k, 'Vrsta razdoblja')}
  ${k === 'days' ? `<div class="two dd"><label>Od<input type="date" id="p-a" value="${a}" max="${today}"></label><label>Do<input type="date" id="p-b" value="${b > today ? today : b}" max="${today}"></label><button class="btn p">Primijeni</button></div><p class="err" id="f-err" role="alert" hidden></p><div class="menu plain">${PRE.map(n => it('last', n, `Zadnjih ${n} dana`, p.k === 'last' && p.n === n)).join('')}${it('all', '', 'Od početka', p.k === 'all')}</div>`
    : `<div class="menu plain">${(k === 'month' ? M : Y).map(v => it(k, v, k === 'month' ? cap(fmt(v + '-01', {month: 'long', year: 'numeric'})) : v + '.', p.k === k && p.v === v)).join('')}</div>`}</form>`);
}
// upis količine koja se dodaje na već upisano; prima 0,75, 0.75 i 1:30
const TU = h => h.unit === 'h' || h.unit === 'min';
function addVal() {
  const h = habit(form.id), t = form.v.v.trim(), n = h.goal >= 100 && /^\d{1,3}(\.\d{3})+$/.test(t) ? +t.replace(/\./g, '') : /^\d*[.,:]?\d*$/.test(t) ? toNum(t) : NaN;
  return !TU(h) || form.v.u === h.unit || t.includes(':') && h.unit === 'h' ? n : h.unit === 'h' ? n / 60 : n * 60;
}
function addPrev() {
  $('f-err').hidden = true;
  const h = habit(form.id), d = form.v.d, v0 = d ? entry(h, d).v || 0 : 0, n = addVal();
  $('a-prev').textContent = n > 0 ? `${d === today ? 'Danas' : cap(sd(d))} ukupno ${qty(h, v0 + n)}` : `Već upisano: ${qty(h, v0)}`;
}
function addSheet(h, d, v) {
  form = {k: 'add', id: h.id, v: v || {v: '', d, u: h.unit}};
  sheet(`<form class="fm c${h.color}" id="aform" novalidate>${head('Unesi količinu')}<p class="soft" style="margin-top:-14px">${esc(h.name)}, ${L(h) ? 'najviše' : 'cilj'} ${esc(qty(h, goalAt(h, form.v.d)))} ${per(h)}</p>
  <label>Količina<span class="uv"><input id="a-v" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="Npr. ${h.goal >= 100 ? '750' : '1,5'}" value="${esc(form.v.v)}">${TU(h) ? seg('au', [['h', 'h'], ['min', 'min']], form.v.u, 'Jedinica') : `<em>${esc(h.unit || 'puta')}</em>`}</span></label>
  <p id="a-prev" class="soft" aria-live="polite" style="margin-top:-8px"></p>
  <label>Dan<input id="a-d" type="date" max="${today}" value="${form.v.d}"></label><p class="err" id="f-err" role="alert" hidden></p>
  <footer><button type="button" class="btn" data-a="shut">Odustani</button><button class="btn p">Spremi</button></footer></form>`);
  addPrev();
}
/* Sinkronizacija postoji samo u samostalnoj aplikaciji (most.js) */
const Y = window.NavikeSync, RULES = '{"rules":{"navike":{"$k":{".read":"$k.length == 64",".write":"$k.length == 64"}}}}';
const syText = y => y.status === 'off' ? '' : y.status === 'wait' ? 'Sinkroniziram…' : y.status === 'ok' ? (y.wait ? 'Šaljem promjene…' : `Sinkronizirano u ${new Date(y.at).toLocaleTimeString('hr-HR', {hour: '2-digit', minute: '2-digit'})}`) : y.msg;
const syncBox = () => { if (!Y) return ''; const y = Y.get(), off = y.status === 'off'; return `<section class="sec"><h2>Sinkronizacija</h2><p class="soft ${y.status === 'err' ? 'err' : ''}" id="systat" aria-live="polite">${off ? 'Poveži mobitel i PC preko svoje besplatne Firebase baze.' : esc(syText(y))}</p><div class="wrap">${off ? `<button class="btn p" data-a="sync">${ui('refresh-cw')}Poveži uređaj</button>` : `<button class="btn" data-a="ynow">${ui('refresh-cw')}Sinkroniziraj</button><button class="btn" data-a="sync">${ui('settings-2')}Postavke</button>`}</div></section>`; };
// Font i veličina vrijede za ovaj uređaj i čitaju se prije prvog crtanja (index.html)
const FONTS = [['Onest', 'Onest'], ['Inter', 'Inter'], ['Manrope', 'Manrope'], ['Nunito', 'Nunito'], ['Quicksand', 'Quicksand'], ['Rubik', 'Rubik'], ['Space Grotesk', 'Space Grotesk'], ['Lora', 'Lora'], ['system-ui', 'Font uređaja']], SIZES = [['0.9', 'Mala'], ['1', 'Srednja'], ['1.1', 'Velika'], ['1.2', 'Najveća']];
const mine = (k, L, d) => { try { const f = localStorage['navike.' + k]; return L.some(x => x[0] === f) ? f : d; } catch { return d; } }, keep = (k, v, d) => { try { v === d ? localStorage.removeItem('navike.' + k) : localStorage['navike.' + k] = v; } catch {} };
const langNow = () => mine('jezik', [['hr'], ['en']], 'hr');
const fontNow = () => mine('font', FONTS, 'Onest'), sizeNow = () => mine('velicina', SIZES, '1');
const lookBox = () => `<section class="sec look"><h2>Izgled</h2><p class="soft">Vrijedi samo na ovom uređaju.</p><div class="wrap"><button class="btn" data-a="font">${ui('type')}Font: ${FONTS.find(x => x[0] === fontNow())[1]}</button></div>${window.RITAM_APP === 'pc' ? '<p class="soft" style="margin-top:12px">Veličinu na računalu mijenjaš tipkama Ctrl i + ili Ctrl i −.</p>' : `<div class="lb">Veličina${seg('size', SIZES, sizeNow(), 'Veličina prikaza')}</div>`}<div class="lb">Jezik${seg('lang', [['hr', 'Hrvatski'], ['en', 'English']], langNow(), 'Jezik')}</div></section>`;
function fontSheet() {
  const c = fontNow();
  sheet(`<div class="fm">${head('Odaberi font')}<div class="menu plain fonts">${FONTS.map(([k, n], i) => `<button data-a="fonts" data-v="${k}" aria-pressed="${k === c}" style="font-family:${k},system-ui,sans-serif"><span><b>${n}${i ? '' : ' (zadano)'}</b><small>Čitanje 2.500 mL, još 3 dana</small></span>${k === c ? ui('check') : ''}</button>`).join('')}</div></div>`);
}
const hh = h => p2(h) + ':00';
const dayBox = () => `<section class="sec"><h2>Početak dana</h2><p class="soft">${dayH ? `Novi dan počinje u ${hh(dayH)}. Sve što upišeš prije toga računa se u prethodni dan.` : 'Novi dan počinje u ponoć. Ako nešto radiš i nakon ponoći, pomakni ga na kasnije.'}</p><div class="wrap"><button class="btn" data-a="dayh">${ui('moon')}Počinje u ${hh(dayH)}</button></div></section>`;
function daySheet() {
  sheet(`<div class="fm">${head('Kad počinje novi dan?')}<p class="soft" style="margin-top:-14px">Vrijedi na svim povezanim uređajima.</p><div class="menu plain">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(h => `<button data-a="dayhs" data-v="${h}" aria-pressed="${h === dayH}">${hh(h)}${h ? '' : ', ponoć'}${h === dayH ? ui('check') : ''}</button>`).join('')}</div></div>`);
}
const pinBox = () => {
  const P = window.NavikePin; if (!P) return ''; const on = P.on(), fp = on && P.fp(), nm = RITAM_APP === 'pc' ? 'Windows Hello' : 'otisak prsta';
  return `<section class="sec"><h2>Zaključavanje</h2><p class="soft">${!on ? `Zaštiti navike PIN-om na ovom uređaju.${P.can() ? ` Uz PIN možeš uključiti i ${nm}.` : ''}` : `${fp ? `PIN i ${nm} su uključeni` : 'PIN je uključen'} na ovom uređaju. Traži se kad otvoriš aplikaciju, osim ako si je napustio na manje od minute.`}</p><div class="wrap">${on && (fp || P.can()) ? `<button class="btn ${fp ? '' : 'p'}" data-a="pinfp">${ui('fingerprint')}${fp ? 'Isključi' : 'Uključi'} ${nm}</button>` : ''}<button class="btn" data-a="pinset">${ui('lock')}${on ? 'Promijeni PIN' : 'Postavi PIN'}</button>${on ? '<button class="btn" data-a="pinoff">Isključi PIN</button>' : ''}</div></section>`;
};
window.navikeCrtaj = () => { render(); toast('PIN je uklonjen'); };
function syncSheet() {
  const y = Y.get(); form = {k: 'sync', v: {url: '', pass: ''}};
  if (y.status !== 'off') return sheet(`<div class="fm">${head('Sinkronizacija')}<p>Ovaj je uređaj povezan s bazom <b style="overflow-wrap:anywhere">${esc(y.host)}</b>.</p><p class="soft">Na drugom uređaju upiši istu adresu i istu lozinku. Ako isti dan iste navike promijeniš na oba uređaja, vrijedi zadnja promjena.</p><footer><button class="btn d" data-a="yoff">Isključi na ovom uređaju</button><button class="btn p" data-a="shut">U redu</button></footer></div>`);
  sheet(`<form class="fm" id="yform" novalidate>${head('Poveži uređaj')}
  <label>Adresa baze<input id="y-url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…firebasedatabase.app"></label>
  <label>Lozinka za sinkronizaciju<input id="y-pass" type="password" autocomplete="off" autocapitalize="off" placeholder="Barem 10 znakova"></label>
  <button type="button" class="chk" data-a="yshow" role="checkbox" aria-checked="false"><span></span>Prikaži lozinku</button>
  <p class="soft">Lozinku smisli sam i upiši je jednako na svakom uređaju. Njome se podaci šifriraju prije slanja. Ne može se vratiti ako je zaboraviš, ali navike ostaju na uređaju.</p>
  <p class="err" id="f-err" role="alert" hidden></p>
  <details class="yh"><summary>Kako otvoriti bazu</summary><ol><li>Otvori console.firebase.google.com, prijavi se Google računom i napravi projekt. Analytics ne treba.</li><li>Odaberi <b>Databases &amp; Storage</b>, pa <b>Realtime Database</b>, pa <b>Create database</b>. Lokacija: Belgium. Način: Locked mode.</li><li>Na kartici <b>Rules</b> obriši sve, zalijepi pravila ispod i pritisni <b>Publish</b>.</li><li>Na kartici <b>Data</b> kopiraj adresu baze i zalijepi je gore.</li></ol><code id="y-rules">${esc(RULES)}</code><button type="button" class="btn" data-a="yrules">${ui('copy')}Kopiraj pravila</button></details>
  <footer><button type="button" class="btn" data-a="shut">Odustani</button><button class="btn p" id="y-go">Poveži</button></footer></form>`);
}
async function syncGo() {
  const go = $('y-go'), er = $('f-err'), v = form.v; if (go.disabled) return; er.hidden = true; go.disabled = true; go.textContent = 'Povezujem…';
  try { const n = await Y.connect(v.url, v.pass); shut(); render(); toast(n ? 'Povezano. Navike su spojene s drugim uređajem.' : 'Povezano. Ovo je prvi uređaj s ovom lozinkom.'); }
  catch (e) { if (!$('y-go')) return toast(e.m || 'Povezivanje nije uspjelo.'); er.textContent = e.m || 'Povezivanje nije uspjelo. Pokušaj ponovno.'; er.hidden = false; go.disabled = false; go.textContent = 'Poveži'; }
}
if (Y) Y.on(() => { const e = $('systat'), y = Y.get(); if (!e) return; if (y.status === 'off') return render(); e.textContent = syText(y); e.className = 'soft' + (y.status === 'err' ? ' err' : ''); delete last.main; });
window.navikeGreska = m => toast(m);
function menu(h) {
  const d = S.date, e = entry(h, d), fut = d > today, b = (a, i, t, x = '') => `<button data-a="${a}" data-id="${h.id}" ${x}>${ui(i)}${t}</button>`;
  sheet(`<div class="fm">${head(h.name)}<div class="menu">${fut || h.archived ? '' : (done(h, d) || L(h) || PER(h) ? '' : b('m-done', 'check', 'Označi dovršeno')) + (ONE(h) || QUIT(h) ? '' : b('m-add', 'plus', `Dodaj ${esc(qty(h, h.step))}`)) + (ask(h, d) && e.s !== 'ok' && !over(h, d) ? b('m-ok', 'check', 'Uspješan dan') : '') + b('m-log', 'sticky-note', 'Unesi količinu ili bilješku') + (e.s === 'skip' ? '' : b('m-skip', 'skip-forward', 'Preskoči, niz ostaje')) + (e.s === 'fail' ? '' : b('m-fail', 'circle-x', QUIT(h) ? 'Posrnuo sam' : 'Neuspješno')) + (e.v || e.s ? b('m-clear', 'undo-2', 'Očisti unos za taj dan') : '')}${b('edit', 'pencil', 'Uredi naviku')}${h.archived ? '' : b('pz', ownPause(h) ? 'play' : 'pause', ownPause(h) ? 'Nastavi naviku' : 'Pauziraj naviku')}${b('arch', h.archived ? 'archive-restore' : 'archive', h.archived ? 'Vrati iz arhive' : 'Arhiviraj')}${b('del', 'trash-2', 'Obriši', 'class="d"')}</div></div>`);
}
function askDel(h) {
  sheet(`<div class="fm">${head('Obrisati naviku?')}<p>Brišu se „${esc(h.name)}” i svi njezini unosi. Ako želiš sačuvati povijest, arhiviraj je.</p><footer>${h.archived ? '' : `<button class="btn" data-a="arch" data-id="${h.id}">Arhiviraj</button>`}<button class="btn d" data-a="del2" data-id="${h.id}">Obriši zauvijek</button></footer></div>`);
}

/* ---------- Radnje ---------- */
const go = v => { S.view = v; if (!window.RITAM_APP && location.hash !== '#' + v) history.replaceState(null, '', '#' + v); $('main').scrollTop = 0; render(); };
const A = {
  view: o => { S.sel = null; if (o.v === 'danas' && S.view === 'danas') S.date = today; go(o.v); },
  filter: o => { S.f = o.f; S.fv = o.v; go('danas'); },
  day: o => { S.date = o.d; render(); },
  gday: o => { S.date = o.d; if (innerWidth < 1120) S.sel = null; go('danas'); },
  tab: o => { S.tab = o.v; render(); }, dt: o => { S.dt = o.v; $('detail').scrollTop = 0; render(); }, ct: o => change(() => put('x_prefs', {ct: o.v})), dp: o => { S.dp = o.v; render(); }, dm: o => { S.dm = o.v; S.dp = ''; render(); },
  sort: () => { form = {k: 'sort'}; sortSheet(); }, sset: o => { const v = S.view; shut(); change(() => put('x_prefs', {[v]: o.v})); }, reorder: () => orderSheet(),
  odone: () => { const v = S.view; shut(); if (v !== 'navike') change(() => put('x_prefs', {[v]: 'order'})); },
  fold: o => change(() => put('x_prefs', {cl: {[o.v]: o.n === '1'}})),
  gs: o => change(() => put('x_prefs', {gs: o.v})), pt: o => { $('gcap').textContent = o.v; },
  goal: o => o.v ? goalInfo(habit(o.id), o.v) : goalSheet(habit(o.id), ''), gedit: o => goalSheet(habit(o.id), o.v), gnext: o => goalSheet(habit(o.id), o.v, null, true), cele: o => { celeOff(); goalOpen(o.id, o.v); }, gpick: () => sheet(`<div class="fm">${head('Za koju naviku?')}<div class="menu plain">${live().map(h => `<button data-a="goal" data-id="${h.id}" data-v="">${ico(h)}${esc(h.name)}</button>`).join('')}</div></div>`), gk: o => { form.v.k = o.v; goalSheet(habit(form.id), '', form.v); }, gm: o => { form.v.m = o.v; goalSheet(habit(form.id), '', form.v); },
  gdel: () => { const {id, v} = form, h = habit(id), old = h.gl[v.old]; shut(); change(() => put('h_' + id, {gl: {[v.old]: null}})); toast('Cilj je uklonjen', () => change(() => put('h_' + id, {gl: {[v.old]: old}}))); },
  per: () => { form = {k: 'per', v: {k: S.per.k === 'month' || S.per.k === 'year' ? S.per.k : 'days'}}; perSheet(); },
  pk: o => { form.v.k = o.v; perSheet(); },
  pset: o => { S.per = o.k === 'last' ? {k: 'last', n: +o.v} : o.k === 'all' ? {k: 'all'} : {k: o.k, v: o.v}; shut(); render(); },
  tpause: () => { const t = timer(); if (t) setTimer(t.on ? {h: t.h, on: false, acc: elapsed(t)} : {h: t.h, on: true, acc: t.acc, at: Date.now()}); },
  tsave: () => stopTimer(true), tdrop: () => stopTimer(false),
  endp: o => { form.v.end = o.v; redraw(o); }, endall: () => { form.v.endAll = !form.v.endAll; redraw({}); },
  'm-ok': o => { shut(); log(habit(o.id), S.date, {s: 'ok'}, 'Uspješan dan'); }, 'd-ok': o => log(habit(o.id), o.d, {s: 'ok'}, 'Uspješan dan'),
  allp: () => { form.v.all = !form.v.all; drawForm(); },
  note: o => logSheet(habit(o.id), o.d), 'm-un': o => log(habit(o.id), o.d, {s: ''}, 'Oznaka uklonjena'), cnote: o => logSheet(habit(o.id), today), 'm-add': o => { shut(); addStep(habit(o.id), S.date); },
  open: o => { S.sel = S.sel === o.id ? null : o.id; S.dp = ''; S.dm = 'm'; S.dt = 'stat'; S.hn = 30; $('detail').scrollTop = 0; render(); if (S.sel && innerWidth < 1120) $('detail').querySelector('[data-a=close]').focus({preventScroll: true}); },
  close: () => { S.sel = null; render(); },
  tap: o => tap(habit(o.id), S.date),
  cal: o => { const h = habit(o.id), e = entry(h, o.d); if (e.n || !QUIT(h) && (!ONE(h) && !h.once || e.s)) return logSheet(h, o.d); tap(h, o.d); },
  more: o => menu(habit(o.id)),
  'new': () => habitForm(),
  tpl: o => { const {id, archived, order, gh, ...v} = norm('', TPL[o.i]); habitForm(null, {...v, start: today, freq: {...v.freq, days: [0, 1, 2, 3, 4]}}); },
  edit: o => { const h = habit(o.id); habitForm(h, {...h, freq: {...h.freq, days: [...h.freq.days]}}); },
  pz: o => {
    const h = habit(o.id), was = h.pz, pz = pzFlip(was), on = pz.some(x => !x.b); shut();
    if (on && timer()?.h === h.id) stopTimer(true);
    change(() => put('h_' + h.id, {pz})); toast(on ? `${h.name}: pauzirano` : `${h.name}: nastavljeno`, () => change(() => put('h_' + h.id, {pz: was})));
  },
  apz: () => {
    const was = appPz(), pz = pzFlip(was), on = pz.some(x => !x.b); if (on && timer()) stopTimer(true);
    change(() => put('x_pauza', {pz})); toast(on ? 'Aplikacija je pauzirana' : 'Aplikacija je nastavljena', () => change(() => put('x_pauza', {pz: was})));
  },
  arch: o => { const h = habit(o.id), x = !h.archived; shut(); if (x) S.sel = null; change(() => put('h_' + h.id, {archived: x})); toast(x ? 'Navika je arhivirana' : 'Navika je vraćena', () => change(() => put('h_' + h.id, {archived: !x}))); },
  del: o => askDel(habit(o.id)),
  del2: o => { const keys = Object.keys(docs).filter(k => k === 'h_' + o.id || k.startsWith(`l_${o.id}_`)), old = keys.map(k => [k, docs[k]]); shut(); S.sel = null; change(() => keys.forEach(del)); toast('Navika je obrisana', () => change(() => old.forEach(([k, v]) => put(k, v)))); },
  shut,
  lmore: () => { S.hn += 60; render(); },
  ldel: o => { const h = habit(o.id), e = entry(h, o.d); closeRow(); if (o.i === 's') return log(h, o.d, {s: ''}, 'Oznaka je uklonjena'); const l = logs(e), x = l.find(y => y.i === +o.i); if (!x) return; log(h, o.d, {v: r4((e.v || 0) - x.v), e: packLogs(l.filter(y => y !== x))}, `Obrisano: ${qty(h, x.v)}${x.t ? ' u ' + x.t : ''}`); },
  'd-skip': o => log(habit(o.id), o.d, {s: 'skip'}, 'Preskočeno'), 'd-fail': o => log(habit(o.id), o.d, {s: 'fail'}, QUIT(habit(o.id)) ? 'Posrtaj je zabilježen' : 'Označeno kao neuspješno'), 'd-clear': o => log(habit(o.id), o.d, {v: 0, s: ''}, 'Dan je očišćen'),
  font: () => fontSheet(), fonts: o => { keep('font', o.v, 'Onest'); document.documentElement.style.setProperty('--font', o.v); shut(); render(); toast(`Font: ${FONTS.find(x => x[0] === o.v)[1]}`); },
  lang: o => { if (o.v === langNow()) return; keep('jezik', o.v, 'hr'); try { sessionStorage.navikeJezik = '1'; } catch {} location.reload(); },
  size: o => { keep('velicina', o.v, '1'); navikeMjerilo(+o.v, true); render(); setTimeout(() => document.querySelector('.look')?.scrollIntoView({block: 'center'}), 60); },
  dayh: () => daySheet(), dayhs: o => { shut(); change(() => put('x_dan', {h: +o.v})); toast(`Novi dan počinje u ${hh(dayH)}`); },
  pinfp: async () => { const on = NavikePin.fp(), ok = await NavikePin.fpSet(!on), nm = RITAM_APP === 'pc' ? 'Windows Hello' : 'Otisak prsta'; render(); toast(!ok ? `${nm} nije uključen. Pokušaj ponovno.` : `${nm} je ${on ? 'isključen' : 'uključen'}`); },
  pinset: async () => { const was = NavikePin.on(); if (await NavikePin.set()) { render(); toast(was ? 'PIN je promijenjen' : 'PIN je uključen'); } }, pinoff: async () => { if (await NavikePin.off()) { render(); toast('PIN je isključen'); } },
  sync: () => syncSheet(), ynow: () => Y.now(), yoff: () => { Y.off(); shut(); render(); toast('Sinkronizacija je isključena. Navike ostaju na ovom uređaju.'); },
  yshow: () => { const i = $('y-pass'), b = i.closest('form').querySelector('.chk'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-checked', on); b.firstChild.innerHTML = on ? ui('check') : ''; },
  yrules: async () => { try { await navigator.clipboard.writeText(RULES); toast('Pravila su kopirana'); } catch { const s = getSelection(); s.selectAllChildren($('y-rules')); toast(document.execCommand('copy') ? 'Pravila su kopirana' : 'Označena su. Kopiraj ih ručno.'); } },
  pick: o => { const v = form.v; if (o.k === 'ft') v.freq.t = o.v; else if (o.k === 'kind') { if (v.kind !== o.v) { v.goal = o.v === 'limit' ? 0 : 1; v.freq.t = 'day'; delete v.end; delete v.endAll; } v.kind = o.v; } else v[o.k] = o.k === 'color' ? +o.v : o.v; redraw(o); },
  oncep: () => { form.v.once = !form.v.once; drawForm(); },
  wdp: o => { const d = wdOf(form.v), i = +o.i, n = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; if (n.length) form.v.wd = n; redraw(o); },
  dayp: o => { const d = form.v.freq.days, i = +o.i; form.v.freq.days = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; redraw(o); },
  stp: o => { const h = habit(form.id), i = $('l-v'), n = Math.max(0, (toNum(i.value) || 0) + o.n * h.step); i.value = form.v.v = inp(h, n); },
  'm-done': o => { const h = habit(o.id), d = S.date; if (h.once) { shut(); return entry(h, d).v ? 0 : tap(h, d); } const v0 = entry(h, d).v || 0, v = PER(h) ? Math.round((v0 + Math.max(0, goalAt(h, d) - pVal(h, d))) * 1e4) / 1e4 : Math.max(goalAt(h, d), v0); shut(); log(h, d, {v, s: ''}, `${h.name}: ${PER(h) ? `cilj ispunjen, dodano ${qty(h, v - v0)}` : 'dovršeno'}`); },
  addv: o => addSheet(habit(o.id), o.d), au: o => { form.v.u = o.v; addSheet(habit(form.id), form.v.d, form.v); },
  'm-log': o => logSheet(habit(o.id), S.date),
  'm-skip': o => { shut(); log(habit(o.id), S.date, {s: 'skip'}, 'Preskočeno'); },
  'm-fail': o => { shut(); log(habit(o.id), S.date, {s: 'fail'}, 'Označeno kao neuspješno'); },
  'm-clear': o => { shut(); log(habit(o.id), S.date, {v: 0, s: ''}, 'Unos je očišćen'); },
  install: async () => { try { desk === 'installed' ? await deskApi.install.open?.() : await deskApi.install.request(); checkDesk(); } catch { toast('Instalacija nije dovršena.'); } },
  'export': async () => { try { await dl.save({filename: `navike-${today}.json`, data: JSON.stringify({app: 'ritam', version: 1, docs}, null, 1)}); } catch { toast('Kopija nije spremljena.'); } },
  'import': () => $('importfile').click()
};
const redraw = o => { drawForm(); [...$('dlg').querySelectorAll('[data-a]')].find(e => e.dataset.a === o.a && e.dataset.k === o.k && e.dataset.v === o.v && e.dataset.i === o.i)?.focus({preventScroll: true}); };
document.addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.({...b.dataset}); });
document.addEventListener('input', e => { const m = {'f-name': 'name', 'f-goal': 'goal', 'f-unit': 'unit', 'f-step': 'step', 'f-start': 'start', 'l-v': 'v', 'l-n': 'n', 'a-v': 'v', 'a-d': 'd', 'g-n': 'n', 'g-from': 'from', 'y-url': 'url', 'y-pass': 'pass'}[e.target.id]; if (m && form) { form.v[m] = e.target.value; if (form.k === 'add') addPrev(); if (form.k === 'goal') goalPrev(); } });
document.addEventListener('submit', e => {
  e.preventDefault(); if (!form) return;
  if (form.k === 'habit') return saveHabit();
  if (form.k === 'sync') return syncGo();
  if (form.k === 'goal') {
    const h = habit(form.id), v = form.v, n = goalNum(h);
    if (!(n > 0)) { $('f-err').textContent = 'Upiši broj veći od 0.'; $('f-err').hidden = false; return; }
    const old = v.old && h.gl[v.old], same = old && old.k === v.k && old.m === v.m, from = v.k === 'total' && v.from > h.start ? v.from : ''; let H = same ? old.h : [], P = same && old.from === from ? old.p : [];
    if (same && old.n !== n) {
      if (v.k === 'total') { const d = n > old.n && gOk(goalNow(h, old), old.n) ? goalHit(h, old) : ''; if (d) P = [...P.filter(x => x.n !== old.n), {n: old.n, d}]; }
      else { const to = add(gS(old, today), -1); if (to >= h.start && H.at(-1)?.to !== to) H = [...H, {to, n: old.n}]; }
    }
    const id = v.old || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), g = {k: v.k, n, m: v.m, from, h: H, p: P}; shut(); change(() => put('h_' + h.id, {gl: {[id]: g}})); goalSeen(h.id, id, n); return toast(v.next ? 'Sljedeći cilj je postavljen' : 'Cilj je spremljen');
  }
  if (form.k === 'add') {
    const h = habit(form.id), d = form.v.d, n = addVal(), bad = !(n > 0) ? 'Upiši broj veći od 0, npr. 1,5.' : !d || d > today ? 'Odaberi današnji ili prošli dan.' : '';
    if (bad) { $('f-err').textContent = bad; $('f-err').hidden = false; return; }
    shut(); return log(h, d, {v: Math.round(((entry(h, d).v || 0) + n) * 1e4) / 1e4, s: ''}, `${h.name}: dodano ${qty(h, n)}`);
  }
  if (form.k === 'per') { const a = $('p-a')?.value, b = $('p-b')?.value; if (!a || !b || a > b) { $('f-err').textContent = 'Početak mora biti prije kraja.'; $('f-err').hidden = false; return; } S.per = {k: 'range', a, b}; shut(); return render(); }
  const h = habit(form.id), v = toNum(form.v.v), {d} = form, n = form.v.n.trim(); if (!(v >= 0)) { $('l-v').focus(); return; }
  const e0 = entry(h, d), keep = e0.s && v === (e0.v || 0); shut(); log(h, d, {v, n, s: keep ? e0.s : ''}, 'Spremljeno');
});
document.addEventListener('change', e => { const k = {pf: 'pf'}[e.target.id]; if (k) { S[k] = e.target.value; render(); } });
setInterval(() => { const t = timer(); if (t?.on) document.querySelectorAll('.tm').forEach(e => e.textContent = clock(elapsed(t))); }, 1000);
// tipka Natrag u Android aplikaciji: zatvara dijalog, pa detalje, pa se vraća na Danas
window.ritamBack = () => { if (dayClose()) return true; if ($('dlg').open) { shut(); return true; } if (S.sel) { A.close(); return true; } if (S.view !== 'danas' || S.date !== today) { S.date = today; go('danas'); return true; } return false; };
// Držanje dana u kalendaru navike (na PC-u i desni klik): mali izbornik za preskakanje, neuspjeh i unos
let hold = null, held = 0, dm = null;
const dayClose = () => { if (!dm) return false; const b = dm.b; dm.e.remove(); dm = null; b.classList.remove('hd-on'); return true; };
function dayMenu(b) {
  dayClose(); const h = habit(b.dataset.id), d = b.dataset.d; if (!h || d > today) return; const e = entry(h, d), it = (a, i, t) => `<button type="button" role="menuitem" data-a="${a}" data-id="${h.id}" data-d="${d}">${ui(i)}${t}</button>`;
  const m = document.createElement('div'); m.id = 'dmenu'; m.className = 'c' + h.color; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', cap(fmt(d, {day: 'numeric', month: 'long'})));
  m.innerHTML = `<b>${cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'}))}</b>` + (ask(h, d) && e.s !== 'ok' && !over(h, d) ? it('d-ok', 'check', 'Uspješno') : '') + (e.s === 'skip' ? '' : it('d-skip', 'skip-forward', 'Preskoči')) + (e.s === 'fail' ? '' : it('d-fail', 'x', QUIT(h) ? 'Posrtaj' : 'Neuspješno')) + it('note', 'square-pen', QUIT(h) ? 'Unesi bilješku' : 'Unesi količinu ili bilješku') + (e.v || e.s ? it('d-clear', 'undo-2', 'Očisti dan') : '');
  $('app').append(m); const r = b.getBoundingClientRect(), w = m.offsetWidth, H = m.offsetHeight, y = r.bottom + 6 + H > innerHeight - 8 ? r.top - 6 - H : r.bottom + 6;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; m.style.top = Math.max(8, y) + 'px'; b.classList.add('hd-on'); dm = {e: m, b}; hist();
}
const holdOff = () => { if (hold) clearTimeout(hold.t); hold = null; };
document.addEventListener('pointerdown', e => {
  held = 0; if (dm && !e.target.closest?.('#dmenu')) { dayClose(); setTimeout(hist); held = 1; } // dodir pokraj izbornika samo ga zatvara
  const b = e.target.closest?.('[data-a=cal]'); holdOff(); if (!b || b.disabled || held || e.button) return;
  hold = {x: e.clientX, y: e.clientY, t: setTimeout(() => { hold = null; held = 1; navigator.vibrate?.(12); dayMenu(b); }, 450)};
}, true);
document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) holdOff(); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, holdOff);
document.addEventListener('contextmenu', e => { const b = e.target.closest?.('[data-a=cal]'); if (!b) return; e.preventDefault(); holdOff(); if (!dm && !b.disabled) { if (e.pointerType === 'touch') held = 1; dayMenu(b); } });
document.addEventListener('scroll', () => { if (dayClose()) hist(); }, true); addEventListener('resize', dayClose);
document.addEventListener('keydown', e => { if (dm && e.key === 'Escape') { e.stopImmediatePropagation(); dayClose(); hist(); } }, true);
document.addEventListener('click', e => { if (held && e.isTrusted) { held = 0; if (!e.target.closest?.('#dmenu')) { e.stopPropagation(); e.preventDefault(); return; } } if (e.target.closest?.('#dmenu [data-a]')) setTimeout(() => { dayClose(); hist(); }); }, true);
/* Listanje prstom: kalendar navike (mjesec, godina) i tjedan na vrhu. Susjedna stranica doda se tek kad prst krene vodoravno. */
const PAGES = {
  week: n => { const x = add(S.date, 7 * n); return {html: weekPage(x), go: () => { S.date = x; render(); }}; },
  cal: n => { const h = S.sel && habit(S.sel); if (!h) return null; const y = S.dm === 'y', sp = spOf(h), x = y ? String(+sp + n) : mAdd(sp + '-01', n).slice(0, 7), c = y ? 4 : 7; return x < h.start.slice(0, c) || x > today.slice(0, c) ? null : {html: calPage(h, S.dm, x), go: () => { S.dp = x; render(); chipShow(); }}; }
};
const chipShow = () => { const c = document.querySelector('.mons [aria-pressed=true]'), p = c?.parentNode; if (!p) return; const r = c.getBoundingClientRect(), q = p.getBoundingClientRect(); p.scrollBy({left: r.left + r.width / 2 - q.left - q.width / 2, behavior: 'smooth'}); };
let pg = null, pgDone = null;
document.addEventListener('pointerdown', e => { pgDone?.(); const el = e.isPrimary && !e.button && e.target.closest?.('.pg'); pg = el ? {el, t: el.firstElementChild, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, v: 0, lx: e.clientX, lt: e.timeStamp, d: 0} : null; });
document.addEventListener('pointermove', e => {
  if (!pg || e.pointerId !== pg.id) return; const dx = e.clientX - pg.x, dy = e.clientY - pg.y;
  if (!pg.on) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return; if (Math.abs(dx) < Math.abs(dy) || held) { pg = null; return; }
    pg.on = true; pg.x = e.clientX; pg.w = pg.el.offsetWidth + 16; pg.el.setPointerCapture(pg.id);
    for (const n of [-1, 1]) { const q = PAGES[pg.el.dataset.pg](n); pg[n] = q; if (q) { const c = document.createElement('div'); c.className = 'pgn ' + (n < 0 ? 'p' : 'n'); c.setAttribute('aria-hidden', 'true'); c.innerHTML = q.html; pg.t.append(c); } } return;
  }
  const t = e.timeStamp - pg.lt; if (t > 0) { pg.v = .6 * (e.clientX - pg.lx) / t + .4 * pg.v; pg.lx = e.clientX; pg.lt = e.timeStamp; }
  pg.d = pg[dx < 0 ? 1 : -1] ? dx : dx * .22; pg.t.style.transform = `translateX(${pg.d}px)`;
});
const endPage = e => {
  if (!pg || e.pointerId !== pg.id) return; const q = pg; pg = null; if (!q.on) return; noClick = e.timeStamp;
  const aim = q.d + (e.type === 'pointercancel' || e.timeStamp - q.lt > 90 ? 0 : q.v * 170), n = aim < 0 ? 1 : -1, to = e.type === 'pointerup' && q[n] && q.d * aim > 0 && Math.abs(aim) > q.w * .33 ? q[n] : null;
  q.t.classList.add('an'); q.t.style.transform = `translateX(${to ? -n * q.w : 0}px)`;
  const end = () => { clearTimeout(tm); pgDone = null; q.t.classList.remove('an'); q.t.style.transform = ''; q.t.querySelectorAll('.pgn').forEach(x => x.remove()); to?.go(); }, tm = setTimeout(end, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 230); pgDone = end;
};
document.addEventListener('pointerup', endPage); document.addEventListener('pointercancel', endPage);
// Netlify na besplatnom planu dolje prikazuje svoj natpis: traka se podigne iznad njega
if (location.hostname.endsWith('.netlify.app')) document.documentElement.classList.add('nf');
const PWA = !!window.RITAM_APP && !window.RitamMost; let hd = 0, hw = false, h0 = 0; // h0: dubina zatečena pri pokretanju, da se pri otvaranju nikad ne ide unatrag
const depth = () => (dm ? 1 : 0) + ($('dlg').open ? 1 : 0) + (S.sel ? 1 : 0) + (S.view !== 'danas' || S.date !== today ? 1 : 0);
function hist() {
  if (!PWA || hw || mode === 'load') return; const w = h0 + depth();
  if (w > hd) while (hd < w) history.pushState({g: ++hd}, ''); else if (w < hd) { hw = true; history.go(w - hd); hd = w; }
}
if (PWA) {
  h0 = hd = history.state?.g || 0;
  addEventListener('popstate', () => { if (hw) { hw = false; return hist(); } hd = history.state?.g || 0; h0 = Math.min(h0, hd); let n = 4; while (h0 + depth() > hd && n--) ritamBack(); hist(); });
  $('dlg').addEventListener('close', () => setTimeout(hist)); document.addEventListener('click', () => setTimeout(hist));
}
// Povlačenje retka. Okomito skrolanje ostaje pregledniku (touch-action: pan-y), a radnje se prikažu tek kad prst krene vodoravno.
let sl = null, opened = null, ox = 0, noClick = 0;
const moveRow = (r, x) => { ox = x; for (const c of r.children) c.style.transform = `translateX(${x}px)`; };
const clearRow = r => { r.classList.remove('sl', 'an'); for (const c of r.children) c.style.transform = ''; };
function closeRow(anim) {
  const r = opened; opened = null; if (!r) return; if (!anim || !r.isConnected) return clearRow(r);
  r.classList.add('an'); moveRow(r, 0); setTimeout(() => { if (opened !== r && sl?.r !== r) clearRow(r); }, 220);
}
document.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return; const r = e.target.closest?.('.row');
  if (opened && opened !== r) closeRow(true);
  sl = r ? {r, id: e.pointerId, x: e.clientX, y: e.clientY, b: opened === r ? ox : 0, on: false, v: 0, lx: e.clientX, lt: e.timeStamp} : null;
});
document.addEventListener('pointermove', e => {
  if (!sl || e.pointerId !== sl.id) return; const dx = e.clientX - sl.x, dy = e.clientY - sl.y;
  if (!sl.on) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return; if (Math.abs(dx) < Math.abs(dy)) { sl = null; return; }
    sl.on = true; sl.r.classList.add('sl'); sl.r.classList.remove('an'); sl.r.setPointerCapture(sl.id); sl.x = e.clientX;
    sl.L = sl.r.querySelector('.sw.lf')?.offsetWidth || 0; sl.R = sl.r.querySelector('.sw:not(.lf)')?.offsetWidth || 0; return;
  }
  const t = e.timeStamp - sl.lt; if (t > 0) { sl.v = .6 * (e.clientX - sl.lx) / t + .4 * sl.v; sl.lx = e.clientX; sl.lt = e.timeStamp; }
  moveRow(sl.r, Math.max(-sl.R, Math.min(sl.L, sl.b + dx)));
});
const endRow = e => {
  if (!sl || e.pointerId !== sl.id) return; const q = sl; sl = null; if (!q.on) return; noClick = e.timeStamp;
  const p = ox + (e.timeStamp - q.lt > 90 ? 0 : q.v * 140), to = [0, ...(ox < 0 ? [-q.R] : ox > 0 ? [q.L] : [])].reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a);
  opened = q.r; if (!to) return closeRow(true); q.r.classList.add('an'); moveRow(q.r, to);
};
document.addEventListener('pointerup', endRow); document.addEventListener('pointercancel', endRow);
// nakon povlačenja nema klika; dodir na otvoreni redak samo ga zatvara
document.addEventListener('click', e => { if (noClick && e.timeStamp - noClick < 60) { noClick = 0; e.stopPropagation(); return; } noClick = 0; if (opened && e.isTrusted && e.target.closest?.('.rm')?.parentNode === opened) { e.stopPropagation(); closeRow(true); } }, true);
$('importfile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()), ok = Object.entries(j.docs || {}).filter(([k, v]) => /^(h_[a-z0-9]+|l_[a-z0-9]+_\d{4}|x_dan|x_pauza)$/.test(k) && isObj(v));
    if (j.app !== 'ritam' || !ok.length) throw 0;
    change(() => ok.forEach(([k, v]) => put(k, v))); const n = ok.filter(([k]) => k[0] === 'h').length; toast(`Uvezeno: ${n} ${pl(n, 'navika', 'navike', 'navika')}`);
  } catch { toast('Ova datoteka nije sigurnosna kopija aplikacije Navike.'); }
});
document.addEventListener('keydown', e => {
  if ($('dlg').open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'n') { e.preventDefault(); habitForm(); } else if (e.key === 'Escape' && S.sel) A.close();
  else if (S.view === 'danas' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) A.day({d: add(S.date, e.key === 'ArrowLeft' ? -1 : 1)});
});
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (tabs.some(t => t[0] === v) && v !== S.view) go(v); });
const tick = () => { if (newDay()) render(); };
setInterval(tick, 30000); document.addEventListener('visibilitychange', tick);
let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 30) { rw = innerWidth; render(); } });

/* ---------- Pokretanje ---------- */
let deskApi = null;
async function checkDesk() { try { const s = await deskApi?.install?.state?.(); desk = s === 'available' || s === 'installed' ? s : null; } catch { desk = null; } if (S.view === 'postavke') render(); }
async function connect() {
  const slow = setTimeout(() => { if (!ready) { mode = 'slow'; render(); } }, 10000);
  const off = () => { clearTimeout(slow); if (!ready) { mode = 'demo'; ready = true; col = null; waitReady(); render(); } };
  if (!window.claude?.use) return off();
  claude.use('downloads').then(d => { dl = d; if (S.view === 'postavke') render(); }).catch(() => {});
  claude.use('desktop').then(d => { deskApi = d; if (d && !d.fs) checkDesk(); }).catch(() => {});
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && await user?.id();
    if (!id) return off();
    col = db.collection('data/users/' + id);
    col.onSnapshot(s => {
      server = {}; s.docs.forEach(x => server[x.id] = x.data());
      const first = mode !== 'ok'; if (!s.metadata.fromCache) { clearTimeout(slow); ready = true; mode = 'ok'; waitReady(); }
      else if (mode === 'load' && s.docs.length) mode = 'ok';
      if (rebuild() || first) render();
    }, e => { console.error(e); clearTimeout(slow); col = null; if (!ready) return off(); mode = 'demo'; render(); });
  } catch (e) { console.error(e); off(); }
}
function start(s) {
  if (isObj(s?.S)) Object.assign(S, s.S);
  const v = location.hash.slice(1); if (tabs.some(t => t[0] === v)) S.view = v;
  side(); connect();
  if (s?.form?.k === 'habit') { form = s.form; drawForm(); }
  else if (s?.form?.k === 'goal') whenReady.then(() => { const h = habit(s.form.id); if (h) goalSheet(h, '', s.form.v); });
  else if (s?.form?.k === 'add') whenReady.then(() => { const h = habit(s.form.id); if (h) addSheet(h, s.form.v.d, s.form.v); });
  else if (s?.form?.k === 'log') whenReady.then(() => { const h = habit(s.form.id); if (h) logSheet(h, s.form.d, s.form.v); });
}
window.claude?.hot?.snapshot?.(() => ({S: {...S}, form}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
