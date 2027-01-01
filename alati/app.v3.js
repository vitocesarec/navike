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
const now = () => ymd(new Date());
const dow = s => (D(s).getDay() + 6) % 7;               // 0 = ponedjeljak
const mon = s => add(s, -dow(s));
const DN = ['pon', 'uto', 'sri', 'čet', 'pet', 'sub', 'ned'];
const fmt = (s, o) => D(s).toLocaleDateString('hr-HR', o);
const cap = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, a, b, c) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t > 1 && t < 5 && (h < 12 || h > 14) ? b : c; };
const num = n => (Math.round(n * 100) / 100).toLocaleString('hr-HR');
const toNum = s => { const m = /^\s*(\d+):(\d{1,2})\s*$/.exec(s); if (m) return +m[1] + m[2] / 60; const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const hm = v => { const t = Math.round(v * 60), h = Math.floor(t / 60), m = t % 60; return h && m ? `${h} h ${m} min` : m ? `${m} min` : `${h} h`; };
const inp = (h, v) => h.unit === 'h' && v % 1 ? `${Math.floor(Math.round(v * 60) / 60)}:${p2(Math.round(v * 60) % 60)}` : String(Math.round(v * 100) / 100).replace('.', ',');
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const merge = (a, b) => { const o = {...a}; for (const k in b) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
const pct = x => Math.round(x * 100) + ' %';

const TIMES = {any: ['Bilo kad', 'layers'], morning: ['Jutro', 'sunrise'], afternoon: ['Poslijepodne', 'sun'], evening: ['Večer', 'moon']};
const TPL = [
  {name: 'Popiti vodu', icon: 'droplet', color: 0, goal: 8, unit: 'čaša', time: 'any'},
  {name: 'Čitati', icon: 'book-open', color: 2, goal: 20, unit: 'min', step: 10, time: 'evening'},
  {name: 'Trening', icon: 'dumbbell', color: 7, freq: {t: 'week', n: 3, days: []}, time: 'afternoon'},
  {name: 'Učiti jezik', icon: 'languages', color: 4, goal: 15, unit: 'min', step: 5, time: 'any'},
  {name: 'Šetnja', icon: 'footprints', color: 5, time: 'afternoon'},
  {name: 'Na vrijeme u krevet', icon: 'bed', color: 1, time: 'evening'}
];

/* ---------- Stanje i spremanje ----------
   Svaka navika je dokument h_<id>; dnevni unosi su u l_<id>_<godina>, polje d.m<MMDD> = {v, s, n, g}
   v = količina, s = '' | 'skip' | 'fail', n = bilješka, g = cilj koji je tada vrijedio
   kind: 'build' (gradim) ili 'limit' (ograničavam: goal je dnevni maksimum, 0 = prestajem; dan je uspješan dok se ne prekorači; uz freq.t 'sum' goal je tjedni maksimum)
   freq.t: day | days | week (n dana u tjednu) | sum (goal je ukupno u tjednu); wk = stari tjedni ciljevi po ponedjeljku */
const S = {view: 'danas', date: now(), f: 'all', fv: '', sel: null, month: null, range: 7};
let server = {}, ops = {}, fly = {}, docs = {}, col = null, ready = false, mode = 'load', busy = {}, form = null, today = now(), desk = null, dl = null;
let waitReady; const whenReady = new Promise(r => waitReady = r);

const overlay = (base, op) => { if (!op) return base; if (op.del) base = undefined; return op.p ? merge(base || {}, op.p) : base; };
function rebuild() {
  docs = {};
  for (const id of new Set([...Object.keys(server), ...Object.keys(ops), ...Object.keys(fly)])) {
    const v = overlay(overlay(server[id], fly[id]), ops[id]);
    if (v) docs[id] = v;
  }
  cache = {};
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
  busy[id] = 0; rebuild(); render();
}
const change = fn => { fn(); rebuild(); render(); };

const norm = (id, h) => ({
  id, name: String(h.name || 'Navika'), icon: HABIT_ICONS[h.icon] ? h.icon : 'target', color: (h.color | 0) % 8,
  kind: h.kind === 'limit' ? 'limit' : 'build', goal: h.goal > 0 ? +h.goal : h.kind === 'limit' ? 0 : 1, unit: String(h.unit || ''), step: h.step > 0 ? +h.step : 1,
  freq: {t: (h.kind === 'limit' ? ['sum'] : ['days', 'week', 'sum']).includes(h.freq?.t) ? h.freq.t : 'day', days: Array.isArray(h.freq?.days) ? h.freq.days : [], n: h.freq?.n || 3},
  time: TIMES[h.time] ? h.time : 'any', area: String(h.area || ''), start: /^\d{4}-\d\d-\d\d$/.test(h.start) ? h.start : today,
  archived: !!h.archived, wk: isObj(h.wk) ? h.wk : {}, order: +h.order || 0});
let cache = {};
const memo = (k, f) => k in cache ? cache[k] : cache[k] = f();
const all = () => memo('all', () => Object.keys(docs).filter(k => k.startsWith('h_')).map(k => norm(k.slice(2), docs[k])).sort((a, b) => a.order - b.order));
const active = () => all().filter(h => !h.archived);
const habit = id => all().find(h => h.id === id);
const areas = () => [...new Set(active().map(h => h.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hr'));
const entry = (h, d) => docs[`l_${h.id}_${d.slice(0, 4)}`]?.d?.['m' + d.slice(5, 7) + d.slice(8)] || {};
const L = h => h.kind === 'limit', W = h => h.freq.t === 'week' || h.freq.t === 'sum', SUM = h => h.freq.t === 'sum', LW = h => L(h) && SUM(h);
const goalOn = (h, d) => d === today ? h.goal : entry(h, d).g ?? h.goal;
const over = (h, d) => LW(h) ? weekVal(h, mon(d), d) > h.goal + .01 : L(h) && (entry(h, d).v || 0) > goalOn(h, d) + 1e-6;
const done = (h, d) => { const e = entry(h, d); return e.s ? false : L(h) ? d >= first(h) && d <= today && !over(h, d) : SUM(h) ? e.v > 0 : (e.v || 0) >= goalOn(h, d) - 1e-6; };
const frac = (h, d) => { const v = entry(h, d).v || 0; return entry(h, d).s ? 0 : SUM(h) ? Math.min(1, weekVal(h, mon(d), d) / h.goal) : L(h) && !h.goal ? 0 : Math.min(1, v / goalOn(h, d)); };
const first = h => memo('f' + h.id, () => {
  let m = h.start;
  for (const k in docs) if (k.startsWith(`l_${h.id}_`)) for (const x in docs[k].d || {}) { const e = docs[k].d[x]; if (e.v || e.s) { const s = `${k.slice(-4)}-${x.slice(1, 3)}-${x.slice(3)}`; if (s < m) m = s; } }
  return m;
});
const due = (h, d) => d >= first(h) && (h.freq.t === 'day' || W(h) || h.freq.days.includes(dow(d)));
const weekDone = (h, m, until = '9') => { let n = 0; for (let i = 0; i < 7; i++) { const d = add(m, i); if (d <= until && done(h, d)) n++; } return n; };
const weekVal = (h, m, until = '9') => { if (!SUM(h)) return weekDone(h, m, until); let n = 0; for (let i = 0; i < 7; i++) { const d = add(m, i); if (d <= until) n += entry(h, d).v || 0; } return n; };
const target = (h, m) => h.wk[m] || (SUM(h) ? h.goal : h.freq.n);
const weekMet = (h, m, until) => LW(h) ? weekVal(h, m, until) <= h.goal + .01 : weekVal(h, m, until) >= target(h, m) - .01;
const state = (h, d) => { const e = entry(h, d); return e.s || (over(h, d) ? 'fail' : done(h, d) ? 'done' : e.v > 0 ? 'part' : due(h, d) ? '' : 'no'); };

function stats(h) {
  return memo('s' + h.id, () => {
    let cur = 0, best = 0, ok = 0, tot = 0, total = 0;
    const f = first(h);
    for (let d = f; d <= today; d = add(d, 1)) if (done(h, d)) total++;
    if (W(h)) {
      const last = mon(today);
      for (let m = mon(f); m <= last; m = add(m, 7)) {
        const y = weekMet(h, m);
        if (LW(h) && m === last) { if (!y) { cur = 0; tot++; } continue; }
        if (y) { cur++; ok++; tot++; best = Math.max(best, cur); } else if (m < last) { cur = 0; tot++; }
      }
    } else for (let d = f; d <= today; d = add(d, 1)) {
      const e = entry(h, d), y = done(h, d);
      if (e.s === 'skip' || (!due(h, d) && !y)) continue;
      if (y) { cur++; ok++; tot++; best = Math.max(best, cur); } else if (d < today || e.s === 'fail' || over(h, d)) { cur = 0; tot++; }
    }
    return {cur, best, total, rate: tot ? ok / tot : null, unit: W(h) ? n => pl(n, 'tjedan', 'tjedna', 'tjedana') : n => pl(n, 'dan', 'dana', 'dana')};
  });
}
// Dan: planirane navike + tjedne koje su tog dana odrađene; preskočene se ne broje
const score = d => memo('d' + d, () => {
  let n = 0, k = 0;
  for (const h of active()) if (!L(h)) { const y = done(h, d); if (W(h) ? y : due(h, d) && entry(h, d).s !== 'skip') { n++; if (y) k++; } }
  return {n, k, p: n ? k / n : null};
});
const qty = (h, v) => h.unit === 'h' ? hm(v) : num(v) + (h.unit ? ' ' + h.unit : '');
const freqText = h => L(h) ? (h.goal ? `Najviše ${qty(h, h.goal)} ${SUM(h) ? 'tjedno' : 'dnevno'}` : 'Prestajem') : SUM(h) ? `${qty(h, h.goal)}${h.unit ? '' : '×'} tjedno` : h.freq.t === 'week' ? `${h.freq.n} ${pl(h.freq.n, 'dan', 'dana', 'dana')} tjedno` : h.freq.t === 'days' ? h.freq.days.slice().sort().map(i => DN[i]).join(', ') : 'Svaki dan';
const stepText = h => h.unit === 'h' && h.step < 1 ? Math.round(h.step * 60) + ' min' : num(h.step);

/* ---------- Unosi ---------- */
function log(h, d, patch, msg) {
  if (d > today) return;
  const old = entry(h, d), e = {v: old.v || 0, s: old.s || '', n: old.n || '', g: h.goal, ...patch};
  const w = x => put(`l_${h.id}_${d.slice(0, 4)}`, {h: h.id, d: {['m' + d.slice(5, 7) + d.slice(8)]: x}});
  change(() => w(e));
  if (msg) toast(msg, () => change(() => w({v: old.v || 0, s: old.s || '', n: old.n || '', g: old.g || h.goal})));
}
function tap(h, d) {
  const e = entry(h, d);
  if (L(h) && !h.goal) { const f = state(h, d) === 'fail'; return log(h, d, {v: 0, s: f ? '' : 'fail'}, f ? 'Oznaka uklonjena' : 'Zabilježeno. Sutra je novi dan.'); }
  if (L(h) || SUM(h)) { const v = (e.v || 0) + h.step; return log(h, d, {v, s: ''}, `${h.name}: ${qty(h, v)} danas`); }
  if (done(h, d)) return h.goal === 1 ? log(h, d, {v: 0, s: ''}, 'Oznaka uklonjena') : logSheet(h, d);
  const v = e.s ? h.step : (e.v || 0) + h.step;
  log(h, d, {v: h.goal === 1 ? 1 : v, s: ''}, h.goal === 1 || v >= h.goal ? `${h.name}: dovršeno` : `${h.name}: ${qty(h, v)}`);
}

/* ---------- Prikaz ---------- */
const ring = (p, size, w, c = 'var(--blue)') => { const r = (size - w) / 2, l = 2 * Math.PI * r; return `<svg class="r" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${w}"/>${p > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${l * p} ${l}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}</svg>`; };
const ico = (h, p, bad) => `<span class="ic c${h.color}">${p > 0 ? ring(p, 44, 3, bad ? 'var(--red)' : 'var(--c)') : ''}${svg(HABIT_ICONS[h.icon])}</span>`;
const inFilter = h => S.f === 'all' || (S.f === 'time' ? h.time === S.fv : h.area === S.fv);
const filters = () => [['all', '', 'Sve navike', 'list-checks'], ...['morning', 'afternoon', 'evening'].map(t => ['time', t, ...TIMES[t]])];
const isF = (f, v) => S.view === 'danas' && S.f === f && S.fv === v;
const tabs = [['danas', 'Danas', 'circle-check'], ['napredak', 'Napredak', 'chart-column'], ['navike', 'Navike', 'settings-2']];

function side() {
  const b = (f, v, n, i) => `<button data-a="filter" data-f="${f}" data-v="${esc(v)}" ${isF(f, v) ? 'aria-current="true"' : ''}>${ui(i)}<span>${esc(n)}</span></button>`;
  const ar = areas();
  $('side').innerHTML = `<div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="9" fill="var(--blue)"/><path d="M7 19v-3M12.300 19v-6M17.700 19v-9M23 19V9" transform="translate(0 1)" stroke="var(--onblue)" stroke-width="3" stroke-linecap="round"/></svg>Ritam</div>
  <button class="btn p" data-a="new">${ui('plus')}Nova navika</button>
  <nav class="nav" aria-label="Dnevni pregled">${filters().map(x => b(...x)).join('')}</nav>
  ${ar.length ? `<nav class="nav" aria-label="Područja"><h3>Područja</h3>${ar.map(a => b('area', a, a, 'folder')).join('')}</nav>` : ''}
  <nav class="nav" aria-label="Ostalo">${tabs.slice(1).map(([v, n, i]) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}<span>${n}</span></button>`).join('')}</nav>`;
  const t = ([v, n, i]) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}${n}</button>`;
  $('tabs').innerHTML = t(tabs[0]) + t(tabs[1]) + t(tabs[2]) + `<button class="add" data-a="new" aria-label="Nova navika">${ui('plus')}</button>`;
}

function row(h, d) {
  const e = entry(h, d), t = state(h, d), y = done(h, d), st = stats(h), fut = d > today, lim = L(h), quit = lim && !h.goal, bad = t === 'fail';
  const bits = [], one = h.goal === 1 && !lim && !SUM(h);
  if (SUM(h)) { const m = mon(d), w = weekVal(h, m, d), g = target(h, m); bits.push(!lim ? `<span>${qty(h, w)} / ${qty(h, g)} ovaj tjedan</span>` : over(h, d) ? `<span class="red">${qty(h, w)}, ${qty(h, w - g)} iznad granice</span>` : `<span>${qty(h, w)} / najviše ${qty(h, g)} ovaj tjedan</span>`); if (e.v) bits.push(`<span>${d === today ? 'danas' : 'taj dan'} ${qty(h, e.v)}</span>`); }
  else if (lim && !quit) bits.push(`<span class="${over(h, d) ? 'red' : ''}">${qty(h, e.v || 0)}, najviše ${qty(h, goalOn(h, d))}</span>`);
  else if (!quit && !one) bits.push(`<span>${num(e.v || 0)} / ${qty(h, goalOn(h, d))}</span>`);
  if (h.freq.t === 'week') bits.push(`<span>${weekDone(h, mon(d), d)} / ${target(h, mon(d))} ovaj tjedan</span>`);
  if (st.cur > 1 || quit && st.cur) bits.push(`<span>${ui(lim ? 'shield-check' : 'flame')}${st.cur} ${st.unit(st.cur)}${lim ? ' u nizu' : ''}</span>`);
  if (e.n) bits.push(`<span>${ui('sticky-note')}Bilješka</span>`);
  const plus = SUM(h) || lim && !quit || !one && !y && !quit, chk = !plus && !quit;
  const label = quit ? (bad ? 'Ukloni oznaku posrtaja' : 'Zabilježi posrtaj') : plus ? 'Dodaj ' + esc(qty(h, h.step)) : y ? 'Dovršeno, promijeni' : 'Označi dovršeno';
  return `<li class="row c${h.color} ${S.sel === h.id ? 'sel' : ''} ${!lim && (y && !SUM(h) || e.s) ? 'off' : ''}"><button class="open" data-a="open" data-id="${h.id}">${ico(h, frac(h, d), over(h, d))}<span><b>${esc(h.name)}</b>${bits.length ? `<small>${bits.join('')}</small>` : ''}</span></button>
  <button class="act ${chk || quit ? 'ck' : ''} ${chk && y || quit && bad ? 'on' : ''} ${quit ? 'bad' : ''}" data-a="tap" data-id="${h.id}" ${fut ? 'disabled' : ''} aria-label="${label}: ${esc(h.name)}"><span>${quit ? ui('x') : chk ? ui('check') : '+' + stepText(h)}</span></button>
  <button class="ib" data-a="more" data-id="${h.id}" aria-label="Više opcija: ${esc(h.name)}">${ui('ellipsis')}</button></li>`;
}
const notice = () => mode === 'demo' ? '<div class="bar">Spremanje ovdje nije dostupno, pa se promjene neće sačuvati. Otvori aplikaciju prijavljen u Claude.</div>' : mode === 'slow' ? '<div class="bar">Podaci se još ne mogu dohvatiti ili možda nisu najnoviji. I dalje pokušavam.</div>' : '';
const empty = () => `<div class="empty"><h2>Koju naviku želiš graditi?</h2><p class="soft">Dodirni prijedlog i prilagodi ga, ili kreni od nule.</p><div class="tpl">${TPL.map((t, i) => { const h = norm('', t); return `<button data-a="tpl" data-i="${i}">${ico(h)}<span><b>${h.name}</b><small>${h.goal > 1 ? qty(h, h.goal) + ', ' : ''}${freqText(h).toLowerCase()}</small></span></button>`; }).join('')}</div><button class="btn p" data-a="new">${ui('plus')}Nova navika</button></div>`;

function journal() {
  const d = S.date, m = mon(d), diff = Math.round((D(d) - D(today)) / 864e5);
  const title = diff === 0 ? 'Danas' : diff === -1 ? 'Jučer' : diff === 1 ? 'Sutra' : cap(fmt(d, {weekday: 'long'}));
  const list = active().filter(h => inFilter(h) && (due(h, d) || state(h, d) !== 'no' && !L(h)));
  // tjedna navika s ispunjenim ciljem miče se s popisa za taj tjedan
  const met = h => W(h) && (SUM(h) || !done(h, d)) && !entry(h, d).s && weekMet(h, m, d);
  const G = {done: [], skip: [], fail: [], met: []}, T = {any: [], morning: [], afternoon: [], evening: []};
  const B = list.filter(h => !L(h)), R = list.filter(L);
  for (const h of B) { const s = state(h, d); (met(h) ? G.met : SUM(h) && s === 'done' ? T[h.time] : s === 'done' || s === 'skip' || s === 'fail' ? G[s] : T[h.time]).push(h); }
  const cnt = B.filter(h => W(h) ? done(h, d) : entry(h, d).s !== 'skip'), k = cnt.filter(h => done(h, d)).length;
  const sec = (n, i, l) => l.length ? `<section class="grp"><h3>${ui(i)}${n}</h3><ul>${l.map(h => row(h, d)).join('')}</ul></section>` : '';
  const open = Object.values(T).flat().filter(h => !done(h, d)).length;
  return `<div class="top"><div><h1>${title}</h1><p>${fmt(d, {weekday: diff && Math.abs(diff) > 1 ? undefined : 'long', day: 'numeric', month: 'long', year: d.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'})}</p></div>
  ${diff ? `<button class="btn" data-a="day" data-d="${today}">Danas</button>` : ''}<button class="ib" data-a="day" data-d="${add(d, -7)}" aria-label="Prethodni tjedan">${ui('chevron-left')}</button><button class="ib" data-a="day" data-d="${add(d, 7)}" aria-label="Sljedeći tjedan">${ui('chevron-right')}</button></div>${notice()}
  <div class="week">${DN.map((n, i) => { const x = add(m, i), s = score(x); return `<button data-a="day" data-d="${x}" ${x === d ? 'aria-current="date"' : ''} aria-label="${fmt(x, {weekday: 'long', day: 'numeric', month: 'long'})}${s.n && x <= today ? `, ${s.k} od ${s.n}` : ''}">${n}<span class="dr ${x === today ? 'now' : ''}">${ring(x <= today ? s.p || 0 : 0, 38, 3)}${+x.slice(8)}</span></button>`; }).join('')}</div>
  ${active().length ? `<div class="chips">${[...filters(), ...areas().map(a => ['area', a, a])].map(([f, v, n]) => `<button data-a="filter" data-f="${f}" data-v="${esc(v)}" aria-pressed="${isF(f, v)}">${esc(f === 'all' ? 'Sve' : n)}</button>`).join('')}</div>
  ${cnt.length ? `<div class="meterl"><span>${k === cnt.length && !open ? 'Sve je dovršeno' : 'Dovršeno'}</span><b>${k} od ${cnt.length}</b></div><div class="meter"><i style="width:${k / cnt.length * 100}%"></i></div>` : ''}
  ${list.length ? Object.keys(T).map(t => sec(S.f === 'time' ? 'Za odraditi' : TIMES[t][0], TIMES[t][1], T[t])).join('') + sec('Ograničavam', 'shield-check', R) + sec('Dovršeno', 'circle-check', G.done) + sec('Tjedni cilj ispunjen', 'target', G.met) + sec('Preskočeno', 'skip-forward', G.skip) + sec('Nije uspjelo', 'circle-x', G.fail)
    : `<div class="empty"><h2>Ovdje nema navika</h2><p class="soft">Za ovaj dan i filtar ništa nije planirano.</p></div>`}` : empty()}`;
}

function progress() {
  const every = active(), hs = every.filter(h => !L(h)), lim = every.filter(L);
  if (!every.length) return `<div class="top"><div><h1>Napredak</h1></div></div>${notice()}${empty()}`;
  const days = n => Array.from({length: n}, (_, i) => add(today, i - n + 1));
  const avg = l => { let n = 0, k = 0; l.forEach(d => { const s = score(d); n += s.n; k += s.k; }); return n ? k / n : null; };
  const r = S.range, DL = days(r), A = avg(DL), perfect = DL.filter(d => score(d).p === 1).length;
  const top = hs.map(h => [h, stats(h)]).sort((a, b) => b[1].cur * (W(b[0]) ? 7 : 1) - a[1].cur * (W(a[0]) ? 7 : 1))[0] || [{name: ''}, {cur: 0}];
  const bars = r === 7 ? DL.map(d => [DN[dow(d)], score(d).p]) : Array.from({length: r === 30 ? 5 : 13}, (_, i, n = r === 30 ? 5 : 13) => { const m = add(mon(today), (i - n + 1) * 7), w = Array.from({length: 7}, (_, j) => add(m, j)).filter(d => d <= today); return [r === 30 || i % 3 === 0 ? `${+m.slice(8)}.${+m.slice(5, 7)}.` : '', avg(w)]; });
  const m = mon(today), D7 = DN.map((_, i) => add(m, i));
  const weeks = Math.max(12, Math.min(40, Math.floor(((Math.min($('main').clientWidth, 760)) - 50) / 17)));
  const h0 = add(m, -(weeks - 1) * 7);
  return `<div class="top"><div><h1>Napredak</h1></div><div class="seg" role="group" aria-label="Razdoblje">${[[7, '7 dana'], [30, '30 dana'], [90, '90 dana']].map(([n, t]) => `<button data-a="range" data-n="${n}" aria-pressed="${r === n}">${t}</button>`).join('')}</div></div>${notice()}
  <div class="big"><div><b>${A == null ? '–' : pct(A)}</b><small>uspješnost</small></div><div><b>${perfect}</b><small>${pl(perfect, 'savršen dan', 'savršena dana', 'savršenih dana')}</small></div><div><b>${top[1].cur}</b><small>${top[1].cur ? `${top[1].unit(top[1].cur)} u nizu, ${esc(top[0].name)}` : 'dana u nizu'}</small></div></div>
  <section class="sec"><h2>${r === 7 ? 'Uspješnost po danima' : 'Uspješnost po tjednima'}</h2><div class="bars">${bars.map(([n, p]) => `<div>${r !== 90 && p != null ? `<b>${Math.round(p * 100)}</b>` : ''}<i class="${p ? '' : 'z'}" style="height:${(p || 0) * 70}%" title="${p == null ? 'Bez podataka' : pct(p)}"></i><span style="height:19px">${n}</span></div>`).join('')}</div></section>
  <section class="sec"><h2>Ovaj tjedan</h2><div class="grid7"><em></em>${DN.map(n => `<em>${n}</em>`).join('')}<em></em>${every.map(h => { let n = 0, k = 0; D7.forEach(d => { if (d <= today && due(h, d) && entry(h, d).s !== 'skip') { n++; if (done(h, d)) k++; } }); return `<button class="n" data-a="open" data-id="${h.id}">${esc(h.name)}</button>${D7.map(d => `<i class="dot c${h.color} ${d > today ? 'no' : state(h, d)}"></i>`).join('')}<span class="p">${W(h) ? `${num(Math.round(weekVal(h, m) * 10) / 10)}/${num(target(h, m))}` : `${k}/${n}`}</span>`; }).join('')}</div></section>
  ${lim.length ? `<section class="sec"><h2>Ograničavam</h2><div class="lims">${lim.map(h => { const s = stats(h), bad = L90(h); return `<button class="c${h.color}" data-a="open" data-id="${h.id}">${ico(h)}<span><b>${s.cur} ${s.unit(s.cur)}</b><small>${esc(h.name)}</small><small>najdulje ${s.best}, prekoračeno ${bad}× u ${LW(h) ? '12 tjedana' : '30 dana'}</small></span></button>`; }).join('')}</div></section>` : ''}
  <section class="sec"><h2>Zadnjih ${weeks} ${pl(weeks, 'tjedan', 'tjedna', 'tjedana')}</h2><p class="soft">Jača boja znači više dovršenih navika tog dana.</p><div class="heat">${Array.from({length: weeks * 7}, (_, i) => { const d = add(h0, i); if (d > today) return ''; const p = score(d).p; return `<i title="${fmt(d, {day: 'numeric', month: 'long'})}: ${p == null ? 'bez navika' : pct(p)}" ${p ? `style="background:color-mix(in srgb,var(--blue) ${Math.round(20 + p * 80)}%,var(--fill))"` : ''}></i>`; }).join('')}</div></section>`;
}

const L90 = h => { let n = 0; if (LW(h)) { for (let i = 0; i < 12; i++) if (!weekMet(h, add(mon(today), -7 * i))) n++; return n; } for (let i = 0; i < 30; i++) if (state(h, add(today, -i)) === 'fail') n++; return n; };
function manage() {
  const A = active(), R = all().filter(h => h.archived);
  return `<div class="top"><div><h1>Navike</h1><p>${A.length} ${pl(A.length, 'aktivna navika', 'aktivne navike', 'aktivnih navika')}</p></div><button class="btn p" data-a="new">${ui('plus')}Nova</button></div>${notice()}
  ${A.length ? A.map((h, i) => `<div class="mrow">${ico(h)}<div class="t"><b>${esc(h.name)}</b><small>${esc([freqText(h), h.time === 'any' ? '' : TIMES[h.time][0].toLowerCase(), h.area].filter(Boolean).join(', '))}</small></div><button class="ib" data-a="move" data-id="${h.id}" data-n="-1" ${i ? '' : 'disabled'} aria-label="Pomakni gore: ${esc(h.name)}">${ui('arrow-up')}</button><button class="ib" data-a="move" data-id="${h.id}" data-n="1" ${i < A.length - 1 ? '' : 'disabled'} aria-label="Pomakni dolje: ${esc(h.name)}">${ui('arrow-down')}</button><button class="ib" data-a="edit" data-id="${h.id}" aria-label="Uredi: ${esc(h.name)}">${ui('pencil')}</button></div>`).join('') : empty()}
  ${R.length ? `<section class="sec"><h2>Arhiva</h2>${R.map(h => `<div class="mrow">${ico(h)}<div class="t"><b>${esc(h.name)}</b><small>${stats(h).total}× dovršeno</small></div><button class="ib" data-a="arch" data-id="${h.id}" aria-label="Vrati iz arhive: ${esc(h.name)}">${ui('archive-restore')}</button><button class="ib" data-a="del" data-id="${h.id}" aria-label="Obriši: ${esc(h.name)}">${ui('trash-2')}</button></div>`).join('')}</section>` : ''}
  <section class="sec"><h2>Aplikacija i podaci</h2><p class="soft">Navike su privatne i sinkroniziraju se na svim uređajima na kojima si prijavljen.</p><div class="wrap">${desk ? `<button class="btn" data-a="install">${ui('monitor-down')}${desk === 'installed' ? 'Otvori na računalu' : 'Instaliraj na računalo'}</button>` : ''}${dl ? `<button class="btn" data-a="export">${ui('download')}Sigurnosna kopija</button>` : ''}<button class="btn" data-a="import">${ui('upload')}Uvezi kopiju</button><claude-share></claude-share></div></section>`;
}

function detail() {
  const h = S.sel && habit(S.sel), el = $('detail');
  $('app').classList.toggle('open', !!h);
  if (!h) { el.innerHTML = ''; return; }
  const s = stats(h), M = S.month || S.date.slice(0, 7), f1 = M + '-01', [y, mo] = M.split('-').map(Number), len = new Date(y, mo, 0).getDate();
  const shift = n => ymd(new Date(y, mo - 1 + n, 1)).slice(0, 7);
  const m = mon(today), W10 = Array.from({length: 10}, (_, i) => { const x = add(m, (i - 9) * 7); return [x, weekVal(h, x)]; }), mx = SUM(h) ? Math.max(h.goal, ...W10.map(x => x[1])) : 7;
  const notes = [];
  Object.keys(docs).filter(k => k.startsWith(`l_${h.id}_`)).forEach(k => { for (const x in docs[k].d || {}) if (docs[k].d[x].n) notes.push([`${k.slice(-4)}-${x.slice(1, 3)}-${x.slice(3)}`, docs[k].d[x].n]); });
  notes.sort((a, b) => a[0] < b[0] ? 1 : -1);
  const st = (n, u, t) => `<div><b>${n}${u ? ` <i>${u}</i>` : ''}</b><small>${t}</small></div>`;
  el.innerHTML = `<div class="dp c${h.color}"><div class="dh"><button class="ib" data-a="close" aria-label="Zatvori detalje">${ui('x')}</button><div></div><button class="ib" data-a="edit" data-id="${h.id}" aria-label="Uredi naviku">${ui('pencil')}</button><button class="ib" data-a="more" data-id="${h.id}" aria-label="Više opcija">${ui('ellipsis')}</button></div>
  <div class="dt">${ico(h, frac(h, S.date))}<div><h2>${esc(h.name)}</h2><small>${esc([h.goal > 1 && !L(h) && !SUM(h) ? qty(h, h.goal) : '', freqText(h), h.time === 'any' ? '' : TIMES[h.time][0].toLowerCase(), h.area].filter(Boolean).join(', '))}</small></div></div>
  <div class="st">${st(s.cur, s.unit(s.cur), 'trenutačni niz')}${st(s.best, s.unit(s.best), 'najdulji niz')}${st(s.rate == null ? '–' : pct(s.rate), '', 'uspješnost')}${st(s.total, L(h) || SUM(h) ? '' : pl(s.total, 'put', 'puta', 'puta'), LW(h) ? 'dana unutar granice' : L(h) ? 'uspješnih dana' : SUM(h) ? 'aktivnih dana' : 'dovršeno ukupno')}</div>
  <div class="mh"><h2>${cap(fmt(f1, {month: 'long', year: 'numeric'}))}</h2><button class="ib" data-a="month" data-v="${shift(-1)}" aria-label="Prethodni mjesec">${ui('chevron-left')}</button><button class="ib" data-a="month" data-v="${shift(1)}" ${M >= today.slice(0, 7) ? 'disabled' : ''} aria-label="Sljedeći mjesec">${ui('chevron-right')}</button></div>
  <div class="cal">${DN.map(n => `<em>${n}</em>`).join('')}${'<span></span>'.repeat(dow(f1))}${Array.from({length: len}, (_, i) => { const d = `${M}-${p2(i + 1)}`, t = d > today ? 'no' : state(h, d); return `<button data-a="cal" data-id="${h.id}" data-d="${d}" class="${t} ${d === today ? 'today' : ''}" ${d > today ? 'disabled' : ''} aria-label="${fmt(d, {day: 'numeric', month: 'long'})}: ${{done: 'dovršeno', part: 'djelomično', skip: 'preskočeno', fail: 'nije uspjelo', no: 'nije planirano'}[t] || 'nije označeno'}">${i + 1}</button>`; }).join('')}</div>
  <h2>${L(h) && !SUM(h) ? 'Uspješnih dana po tjednu' : SUM(h) ? `Tjedni zbroj${h.unit ? ', ' + esc(h.unit) : ''}` : 'Dovršeno po tjednu'}</h2><div class="bars">${W10.map(([x, n], i) => `<div><b>${n ? num(Math.round(n * 10) / 10) : ''}</b><i class="${n ? '' : 'z'}" style="height:${n / mx * 70}%"></i><span style="height:19px">${i % 3 === 0 ? `${+x.slice(8)}.${+x.slice(5, 7)}.` : ''}</span></div>`).join('')}</div>
  ${notes.length ? `<section class="sec"><h2>Bilješke</h2><ul class="notes">${notes.slice(0, 30).map(([d, n]) => `<li><small>${fmt(d, {day: 'numeric', month: 'long', year: 'numeric'})}</small>${esc(n)}</li>`).join('')}</ul></section>` : ''}</div>`;
}

const keyOf = e => e?.dataset?.a && [e.closest('#side,#main,#detail,#tabs')?.id, e.dataset.a, e.dataset.id, e.dataset.d, e.dataset.v, e.dataset.n, e.dataset.f].join('|');
function render() {
  if (mode === 'load') return side();
  if (S.f === 'area' && !areas().includes(S.fv)) { S.f = 'all'; S.fv = ''; }
  const k = keyOf(document.activeElement);
  side();
  $('main').innerHTML = `<div class="page">${{danas: journal, napredak: progress, navike: manage}[S.view]()}</div>`;
  const t = $('detail').scrollTop; detail(); $('detail').scrollTop = t;
  if (k && !$('dlg').open) [...document.querySelectorAll('#app [data-a]')].find(e => keyOf(e) === k)?.focus({preventScroll: true});
}

/* ---------- Dijalozi ---------- */
let tt;
function toast(msg, undo) {
  const t = $('toast'); t.textContent = ''; const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Poništi'; b.onclick = () => { t.className = ''; undo(); }; t.append(b); }
  t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', undo ? 5000 : 3500);
}
function sheet(html) { const d = $('dlg'); d.innerHTML = html; d.scrollTop = 0; if (!d.open) d.showModal(); }
const shut = () => { form = null; if ($('dlg').open) $('dlg').close(); };
$('dlg').addEventListener('close', () => { form = null; });
let downOut = false;
$('dlg').addEventListener('pointerdown', e => downOut = e.target === $('dlg'));
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && downOut && form?.k !== 'habit') shut(); });
const head = t => `<header><h2>${esc(t)}</h2><button type="button" class="ib" data-a="shut" aria-label="Zatvori">${ui('x')}</button></header>`;

function habitForm(h, v) {
  form = {k: 'habit', id: h?.id || null, v: v || {kind: S.view === 'danas' && S.f === 'limit' ? 'limit' : 'build', name: '', icon: 'target', color: active().length % 8, goal: 1, unit: '', step: 1, freq: {t: 'day', days: [0, 1, 2, 3, 4], n: 3}, time: 'any', area: S.f === 'area' ? S.fv : '', start: today}};
  drawForm();
  if (!form.v.name && matchMedia('(hover:hover)').matches) $('f-name').focus();
}
function drawForm() {
  const v = form.v, at = (c, x) => `aria-pressed="${c === x}"`;
  const seg = (k, l, cur) => `<div class="seg" role="group">${l.map(([x, n]) => `<button type="button" data-a="pick" data-k="${k}" data-v="${x}" ${at(cur, x)}>${n}</button>`).join('')}</div>`;
  const y = $('dlg').scrollTop;
  sheet(`<form class="fm c${v.color}" id="hform" novalidate>${head(form.id ? 'Uredi naviku' : 'Nova navika')}
  <label>Naziv<input id="f-name" maxlength="80" value="${esc(v.name)}" placeholder="Npr. Čitati prije spavanja" autocomplete="off"></label>
  ${seg('kind', [['build', 'Gradim naviku'], ['limit', 'Ograničavam ili prekidam']], v.kind || 'build')}
  ${v.kind === 'limit' ? '<p class="soft" style="margin:-8px 0">Uspješno je dok ne prijeđeš granicu. Za potpuni prekid ostavi 0, pa bilježiš samo posrtaje.</p>' + `<div class="lb">Granica vrijedi${seg('ft', [['day', 'Po danu'], ['sum', 'Po tjednu']], v.freq.t)}</div>` : `<div class="lb">Koliko često${seg('ft', [['day', 'Svaki dan'], ['days', 'Određeni dani'], ['week', 'Dana tjedno'], ['sum', 'Ukupno tjedno']], v.freq.t)}
  ${v.freq.t === 'days' ? `<div class="days">${DN.map((n, i) => `<button type="button" data-a="dayp" data-i="${i}" aria-pressed="${v.freq.days.includes(i)}">${n}</button>`).join('')}</div>` : ''}
  ${v.freq.t === 'week' ? `<div class="days" aria-label="Puta tjedno">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button" data-a="pick" data-k="n" data-v="${n}" ${at(+v.freq.n, n)}>${n}×</button>`).join('')}</div>` : ''}</div>`}
  <div class="two"><label>${v.kind === 'limit' ? (v.freq.t === 'sum' ? 'Najviše tjedno' : 'Najviše dnevno') : v.freq.t === 'sum' ? 'Tjedni cilj' : 'Dnevni cilj'}<input id="f-goal" inputmode="decimal" value="${esc(String(v.goal).replace('.', ','))}"></label><label>Jedinica<input id="f-unit" maxlength="16" value="${esc(v.unit)}" placeholder="min, str…" autocomplete="off"></label><label>Brzi unos +<input id="f-step" inputmode="decimal" value="${esc(String(v.step).replace('.', ','))}"></label></div>
  <div class="lb">Dio dana${seg('time', [['any', 'Bilo kad'], ['morning', 'Jutro'], ['afternoon', 'Popodne'], ['evening', 'Večer']], v.time)}</div>
  <div class="lb">Ikona<div class="icons">${Object.keys(HABIT_ICONS).map(k => `<button type="button" data-a="pick" data-k="icon" data-v="${k}" ${at(v.icon, k)} aria-label="${k}">${ui(k)}</button>`).join('')}</div></div>
  <div class="lb">Boja<div class="cols">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<button type="button" class="c${i}" data-a="pick" data-k="color" data-v="${i}" ${at(v.color, i)} aria-label="Boja ${i + 1}"><i></i></button>`).join('')}</div></div>
  <label>Područje<input id="f-area" maxlength="30" list="arl" value="${esc(v.area)}" placeholder="Npr. Zdravlje, Učenje" autocomplete="off"></label><datalist id="arl">${areas().map(a => `<option value="${esc(a)}">`).join('')}</datalist>
  <label>Početak<input id="f-start" type="date" value="${esc(v.start)}"></label>
  <p class="err" id="f-err" role="alert" hidden></p>
  <footer><button class="btn p">Spremi</button></footer></form>`);
  $('dlg').scrollTop = y;
}
function saveHabit() {
  const v = form.v, goal = toNum(v.goal), step = toNum(v.step);
  const bad = !v.name.trim() ? ['f-name', 'Upiši naziv navike.'] : !(goal > 0 || v.kind === 'limit' && goal === 0) ? ['f-goal', v.kind === 'limit' ? 'Granica mora biti 0 ili više.' : 'Cilj mora biti veći od 0.'] : !(step > 0) ? ['f-step', 'Brzi unos mora biti veći od 0.'] : v.kind !== 'limit' && v.freq.t === 'days' && !v.freq.days.length ? [null, 'Odaberi barem jedan dan.'] : null;
  if (bad) { $('f-err').textContent = bad[1]; $('f-err').hidden = false; $(bad[0])?.focus(); if (!bad[0]) $('f-err').scrollIntoView(); return; }
  if (v.kind === 'limit' && !goal) v.freq.t = 'day';
  const id = form.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), isNew = !form.id;
  const b = {kind: v.kind || 'build', name: v.name.trim(), icon: v.icon, color: v.color, goal, unit: v.unit.trim(), step, freq: {t: v.freq.t, days: v.freq.days, n: +v.freq.n}, time: v.time, area: v.area.trim(), start: v.start || today};
  if (isNew) Object.assign(b, {archived: false, order: Date.now()});
  shut(); change(() => put('h_' + id, b)); toast(isNew ? 'Navika je dodana' : 'Promjene su spremljene');
}

function logSheet(h, d, v) {
  const e = entry(h, d); form = {k: 'log', id: h.id, d, v: v || {v: inp(h, e.v || 0), n: e.n || ''}};
  sheet(`<form class="fm c${h.color}" id="lform">${head(h.name)}<p class="soft" style="margin-top:-14px">${cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'}))}, ${L(h) ? `najviše ${esc(qty(h, SUM(h) ? h.goal : goalOn(h, d)))}${SUM(h) ? ' tjedno' : ''}` : SUM(h) ? `tjedni cilj ${esc(qty(h, h.goal))}` : `cilj ${esc(qty(h, goalOn(h, d)))}`}${h.unit === 'h' ? '. Upiši 1:30 ili 1,5.' : ''}</p>
  <div class="step"><button type="button" class="btn" data-a="stp" data-n="-1" aria-label="Smanji">${ui('minus')}</button><input id="l-v" inputmode="decimal" aria-label="Količina" value="${esc(form.v.v)}"><button type="button" class="btn" data-a="stp" data-n="1" aria-label="Povećaj">${ui('plus')}</button></div>
  <label>Bilješka<textarea id="l-n" maxlength="1000" placeholder="Kako je prošlo?">${esc(form.v.n)}</textarea></label>
  <footer><button class="btn p">Spremi</button></footer></form>`);
}
function menu(h) {
  const d = S.date, e = entry(h, d), fut = d > today, b = (a, i, t, x = '') => `<button data-a="${a}" data-id="${h.id}" ${x}>${ui(i)}${t}</button>`;
  sheet(`<div class="fm">${head(h.name)}<div class="menu">${fut || h.archived ? '' : (done(h, d) || L(h) || SUM(h) ? '' : b('m-done', 'check', 'Označi dovršeno')) + b('m-log', 'sticky-note', 'Unesi količinu ili bilješku') + (e.s === 'skip' ? '' : b('m-skip', 'skip-forward', 'Preskoči, niz ostaje')) + (e.s === 'fail' || LW(h) ? '' : b('m-fail', 'circle-x', L(h) ? 'Prekoračeno, posrnuo sam' : 'Nije uspjelo')) + (e.v || e.s ? b('m-clear', 'undo-2', 'Očisti unos za taj dan') : '')}${b('edit', 'pencil', 'Uredi naviku')}${b('arch', h.archived ? 'archive-restore' : 'archive', h.archived ? 'Vrati iz arhive' : 'Arhiviraj')}${b('del', 'trash-2', 'Obriši', 'class="d"')}</div></div>`);
}
function askDel(h) {
  sheet(`<div class="fm">${head('Obrisati naviku?')}<p>Brišu se „${esc(h.name)}” i svi njezini unosi. Ako želiš sačuvati povijest, arhiviraj je.</p><footer>${h.archived ? '' : `<button class="btn" data-a="arch" data-id="${h.id}">Arhiviraj</button>`}<button class="btn d" data-a="del2" data-id="${h.id}">Obriši zauvijek</button></footer></div>`);
}

/* ---------- Radnje ---------- */
const go = v => { S.view = v; if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); $('main').scrollTop = 0; render(); };
const A = {
  view: o => { S.sel = null; if (o.v === 'danas' && S.view === 'danas') S.date = today; go(o.v); },
  filter: o => { S.f = o.f; S.fv = o.v; go('danas'); },
  day: o => { S.date = o.d; S.month = null; render(); },
  range: o => { S.range = +o.n; render(); },
  open: o => { S.sel = S.sel === o.id ? null : o.id; S.month = null; $('detail').scrollTop = 0; render(); if (S.sel && innerWidth < 1120) $('detail').querySelector('[data-a=close]').focus({preventScroll: true}); },
  close: () => { S.sel = null; render(); },
  month: o => { S.month = o.v; render(); },
  tap: o => tap(habit(o.id), S.date),
  cal: o => { const h = habit(o.id); L(h) && !h.goal && !entry(h, o.d).n ? tap(h, o.d) : h.goal === 1 && !L(h) && !SUM(h) && !entry(h, o.d).s ? log(h, o.d, {v: done(h, o.d) ? 0 : 1, s: ''}, done(h, o.d) ? 'Oznaka uklonjena' : 'Dan je označen') : logSheet(h, o.d); },
  more: o => menu(habit(o.id)),
  'new': () => habitForm(),
  tpl: o => { const {id, archived, order, ...v} = norm('', TPL[o.i]); habitForm(null, {...v, freq: {...v.freq, days: [0, 1, 2, 3, 4]}}); },
  edit: o => { const h = habit(o.id); habitForm(h, {...h, freq: {...h.freq, days: [...h.freq.days]}}); },
  move: o => { const l = active(), i = l.findIndex(h => h.id === o.id), n = l[i + +o.n]; if (n) change(() => { let a = n.order, b = l[i].order; if (a === b) a += +o.n; put('h_' + l[i].id, {order: a}); put('h_' + n.id, {order: b}); }); },
  arch: o => { const h = habit(o.id), x = !h.archived; shut(); if (x) S.sel = null; change(() => put('h_' + h.id, {archived: x})); toast(x ? 'Navika je arhivirana' : 'Navika je vraćena', () => change(() => put('h_' + h.id, {archived: !x}))); },
  del: o => askDel(habit(o.id)),
  del2: o => { const keys = Object.keys(docs).filter(k => k === 'h_' + o.id || k.startsWith(`l_${o.id}_`)), old = keys.map(k => [k, docs[k]]); shut(); S.sel = null; change(() => keys.forEach(del)); toast('Navika je obrisana', () => change(() => old.forEach(([k, v]) => put(k, v)))); },
  shut,
  pick: o => { const v = form.v; if (o.k === 'ft') v.freq.t = o.v; else if (o.k === 'n') v.freq.n = +o.v; else if (o.k === 'kind') { if (v.kind !== o.v) { v.goal = o.v === 'limit' ? 0 : 1; v.freq.t = 'day'; } v.kind = o.v; } else v[o.k] = o.k === 'color' ? +o.v : o.v; redraw(o); },
  dayp: o => { const d = form.v.freq.days, i = +o.i; form.v.freq.days = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; redraw(o); },
  stp: o => { const h = habit(form.id), i = $('l-v'), n = Math.max(0, (toNum(i.value) || 0) + o.n * h.step); i.value = form.v.v = inp(h, n); },
  'm-done': o => { const h = habit(o.id); shut(); log(h, S.date, {v: Math.max(h.goal, entry(h, S.date).v || 0), s: ''}, `${h.name}: dovršeno`); },
  'm-log': o => logSheet(habit(o.id), S.date),
  'm-skip': o => { shut(); log(habit(o.id), S.date, {s: 'skip'}, 'Preskočeno'); },
  'm-fail': o => { shut(); log(habit(o.id), S.date, {s: 'fail'}, 'Označeno kao neuspjelo'); },
  'm-clear': o => { shut(); log(habit(o.id), S.date, {v: 0, s: ''}, 'Unos je očišćen'); },
  install: async () => { try { desk === 'installed' ? await deskApi.install.open?.() : await deskApi.install.request(); checkDesk(); } catch { toast('Instalacija nije dovršena.'); } },
  'export': async () => { try { await dl.save({filename: `ritam-navike-${today}.json`, data: JSON.stringify({app: 'ritam', version: 1, docs}, null, 1)}); } catch { toast('Kopija nije spremljena.'); } },
  'import': () => $('importfile').click()
};
const redraw = o => { drawForm(); [...$('dlg').querySelectorAll('[data-a]')].find(e => e.dataset.a === o.a && e.dataset.k === o.k && e.dataset.v === o.v && e.dataset.i === o.i)?.focus({preventScroll: true}); };
document.addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.({...b.dataset}); });
document.addEventListener('input', e => { const m = {'f-name': 'name', 'f-goal': 'goal', 'f-unit': 'unit', 'f-step': 'step', 'f-area': 'area', 'f-start': 'start', 'l-v': 'v', 'l-n': 'n'}[e.target.id]; if (m && form) form.v[m] = e.target.value; });
document.addEventListener('submit', e => {
  e.preventDefault(); if (!form) return;
  if (form.k === 'habit') return saveHabit();
  const h = habit(form.id), v = toNum(form.v.v), {d} = form, n = form.v.n.trim(); if (!(v >= 0)) { $('l-v').focus(); return; }
  const e0 = entry(h, d), keep = e0.s && v === (e0.v || 0); shut(); log(h, d, {v, n, s: keep ? e0.s : ''}, 'Spremljeno');
});
$('importfile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()), ok = Object.entries(j.docs || {}).filter(([k, v]) => /^(h_[a-z0-9]+|l_[a-z0-9]+_\d{4})$/.test(k) && isObj(v));
    if (j.app !== 'ritam' || !ok.length) throw 0;
    change(() => ok.forEach(([k, v]) => put(k, v))); const n = ok.filter(([k]) => k[0] === 'h').length; toast(`Uvezeno: ${n} ${pl(n, 'navika', 'navike', 'navika')}`);
  } catch { toast('Ova datoteka nije sigurnosna kopija Ritma.'); }
});
document.addEventListener('keydown', e => {
  if ($('dlg').open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'n') { e.preventDefault(); habitForm(); } else if (e.key === 'Escape' && S.sel) A.close();
  else if (S.view === 'danas' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) A.day({d: add(S.date, e.key === 'ArrowLeft' ? -1 : 1)});
});
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (tabs.some(t => t[0] === v) && v !== S.view) go(v); });
const tick = () => { const n = now(); if (n !== today) { const was = S.date === today; today = n; if (was) S.date = n; cache = {}; render(); } };
setInterval(tick, 30000); document.addEventListener('visibilitychange', tick);
let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 30) { rw = innerWidth; render(); } });

/* ---------- Pokretanje ---------- */
let deskApi = null;
async function checkDesk() { try { const s = await deskApi?.install?.state?.(); desk = s === 'available' || s === 'installed' ? s : null; } catch { desk = null; } if (S.view === 'navike') render(); }
async function connect() {
  const slow = setTimeout(() => { if (!ready) { mode = 'slow'; render(); } }, 10000);
  const off = () => { clearTimeout(slow); if (!ready) { mode = 'demo'; ready = true; col = null; waitReady(); render(); } };
  if (!window.claude?.use) return off();
  claude.use('downloads').then(d => { dl = d; if (S.view === 'navike') render(); }).catch(() => {});
  claude.use('desktop').then(d => { deskApi = d; if (d && !d.fs) checkDesk(); }).catch(() => {});
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && await user?.id();
    if (!id) return off();
    col = db.collection('data/users/' + id);
    col.onSnapshot(s => {
      server = {}; s.docs.forEach(x => server[x.id] = x.data());
      if (!s.metadata.fromCache) { clearTimeout(slow); ready = true; mode = 'ok'; waitReady(); }
      else if (mode === 'load' && s.docs.length) mode = 'ok';
      rebuild(); render();
    }, e => { console.error(e); clearTimeout(slow); col = null; if (!ready) return off(); mode = 'demo'; render(); });
  } catch (e) { console.error(e); off(); }
}
function start(s) {
  if (isObj(s?.S)) Object.assign(S, s.S);
  const v = location.hash.slice(1); if (tabs.some(t => t[0] === v)) S.view = v;
  side(); connect();
  if (s?.form?.k === 'habit') { form = s.form; drawForm(); }
  else if (s?.form?.k === 'log') whenReady.then(() => { const h = habit(s.form.id); if (h) logSheet(h, s.form.d, s.form.v); });
}
window.claude?.hot?.snapshot?.(() => ({S: {...S}, form}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
