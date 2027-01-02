s=open('app.v3.js').read(); M=open('model.js').read(); V=open('views.js').read()
def r(a,b,must=True):
    global s
    assert a in s or not must,a[:90]; s=s.replace(a,b,1)
a=s.index("const norm = (id, h)");b=s.index("/* ---------- Unosi");c=s.index("const keyOf = e")
s=s[:a]+M+V+s[c:]
r("const pct = x => Math.round(x * 100) + ' %';","const pct1 = x => (Math.round(x * 1000) / 10).toLocaleString('hr-HR') + ' %';\nconst NC = 12; // broj boja u index.html (.c0 do .c11)")
r("freq: {t: 'week', n: 3, days: []}, time: 'afternoon'}","goal: 3, freq: {t: 'sum'}, time: 'afternoon'}")
r("  if (!form.v.name && matchMedia('(hover:hover)').matches) $('f-name').focus();\n","")
a=s.index("   Svaka navika je dokument");b=s.index("const S = {view")
s=s[:a]+"""   Svaka navika je dokument h_<id>; dnevni unosi su u l_<id>_<godina>, polje d.m<MMDD> = {v, s, n}
   v = količina, s = '' | 'skip' | 'fail', n = bilješka. x_timer je mjerač koji trenutačno radi.
   kind: 'build' (gradim) ili 'limit' (ograničavam: goal je najviša dopuštena količina, 0 = prestajem) */
"""+s[b:]
r("sel: null, month: null, range: 7};","sel: null, dm: 'm', dp: '', dt: 'stat', hn: 30, tab: 'good', per: {k: 'all'}, pf: 'all|'};")
r("  const k = keyOf(document.activeElement);\n  side();","  const k = keyOf(document.activeElement), fid = document.activeElement?.id, sk = {}; document.querySelectorAll('[data-sk]').forEach(e => sk[e.dataset.sk] = e.scrollLeft);\n  side();")
r("$('detail').scrollTop = t;","$('detail').scrollTop = t;\n  document.querySelectorAll('[data-sk]').forEach(e => e.scrollLeft = sk[e.dataset.sk] ?? (e.dataset.sk === 'chips' ? 0 : 1e5));\n  if (fid && ['pf'].includes(fid)) $(fid)?.focus({preventScroll: true});")
# početak dana
r("const now = () => ymd(new Date());","// novi dan počinje u dayH sati (dokument x_dan, vrijedi na svim uređajima); ono prije toga pripada prethodnom danu\nlet dayH = 0;\nconst now = () => { const x = new Date(); if (x.getHours() < dayH) x.setDate(x.getDate() - 1); return ymd(x); };")
# obrazac
r('''aria-pressed="${v.freq.days.includes(i)}">${n}</button>`).join('')}</div>` : ''}''','''aria-pressed="${v.freq.days.includes(i)}">${n}</button>`).join('')}</div>` : ''}${['sum', 'month'].includes(v.freq.t) ? `<div class="lb" style="margin-top:8px">Dani kad to radiš<div class="days">${DN.map((n, i) => `<button type="button" data-a="wdp" data-i="${i}" aria-pressed="${wdOf(v).includes(i)}">${n}</button>`).join('')}</div><p class="soft" style="font-weight:400">Isključeni dani ne ulaze u tempo do cilja.</p></div>${/^\\s*(h|min)\\s*$/.test(v.unit) ? '' : `<button type="button" class="chk" data-a="oncep" role="checkbox" aria-checked="${!!v.once}"><span>${v.once ? ui('check') : ''}</span>Najviše jednom dnevno, kvačicom</button>`}` : ''}''')
r("function saveHabit() {","const wdOf = v => v.wd || [0, 1, 2, 3, 4, 5, 6];\nfunction saveHabit() {")
r("  dayp: o =>","  oncep: () => { form.v.once = !form.v.once; drawForm(); },\n  wdp: o => { const d = wdOf(form.v), i = +o.i, n = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; if (n.length) form.v.wd = n; redraw(o); },\n  dayp: o =>")
r('id="l-v" inputmode="decimal"','id="l-v" inputmode="decimal" enterkeyhint="done"',False)
r("goal: 1, unit: '', step: 1, freq: {t: 'day', days: [0, 1, 2, 3, 4], n: 3}","goal: 1, unit: '', step: 1, freq: {t: 'day', days: [0, 1, 2, 3, 4]}")
r("[['day', 'Po danu'], ['sum', 'Po tjednu']]","[['day', 'Po danu'], ['sum', 'Po tjednu'], ['month', 'Po mjesecu']]")
r("['week', 'Dana tjedno'], ['sum', 'Ukupno tjedno']]","['sum', 'Tjedno'], ['month', 'Mjesečno']]")
a=s.index("\n  ${v.freq.t === 'week' ?");b=s.index("</div>`}\n  <div class=\"two\">");s=s[:a]+s[b:]
r("v.kind === 'limit' ? (v.freq.t === 'sum' ? 'Najviše tjedno' : 'Najviše dnevno') : v.freq.t === 'sum' ? 'Tjedni cilj' : 'Dnevni cilj'","(v.kind === 'limit' ? ['Najviše dnevno', 'Najviše tjedno', 'Najviše mjesečno'] : ['Dnevni cilj', 'Tjedni cilj', 'Mjesečni cilj'])[['sum', 'month'].indexOf(v.freq.t) + 1]")
r("  <div class=\"lb\">Dio dana${seg('time'","  ${form.id && !(v.kind === 'limit' && !+v.goal) ? `<button type=\"button\" class=\"chk\" data-a=\"allp\" role=\"checkbox\" aria-checked=\"${!!v.all}\"><span>${v.all ? ui('check') : ''}</span>Novi cilj vrijedi i za prošle dane</button>` : ''}\n  <div class=\"lb\">Dio dana${seg('time'")
r("i < 0","i < 0",False)
r("[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<button type=\"button\" class=\"c${i}\"","Array.from({length: NC}, (_, i) => `<button type=\"button\" class=\"c${i}\"")
r("freq: {t: v.freq.t, days: v.freq.days, n: +v.freq.n}","freq: {t: v.freq.t, days: v.freq.days}, wd: wdOf(v), once: !!v.once")
r("  if (isNew) Object.assign","""  // promjena cilja: dosadašnja razdoblja zadržavaju stari cilj
  if (!isNew) { const o = habit(id), to = add(pS(o, today), -1), same = o.freq.t === b.freq.t || !PER(o) && !['sum', 'month'].includes(b.freq.t); b.gh = v.all || !same || o.kind !== b.kind ? [] : o.goal !== goal && to >= o.start && o.gh.at(-1)?.to !== to ? [...o.gh, {to, goal: o.goal}] : o.gh; }
  if (isNew) Object.assign""")
r("else if (o.k === 'n') v.freq.n = +o.v; ","")
r("${L(h) ? `najviše ${esc(qty(h, SUM(h) ? h.goal : goalOn(h, d)))}${SUM(h) ? ' tjedno' : ''}` : SUM(h) ? `tjedni cilj ${esc(qty(h, h.goal))}` : `cilj ${esc(qty(h, goalOn(h, d)))}`}","${QUIT(h) ? 'bez posrtaja' : `${L(h) ? 'najviše' : 'cilj'} ${esc(qty(h, goalAt(h, d)))} ${per(h)}`}")
r("(done(h, d) || L(h) || SUM(h) ? '' : b('m-done', 'check', 'Označi dovršeno'))","(done(h, d) || L(h) || PER(h) ? '' : b('m-done', 'check', 'Označi dovršeno')) + (ONE(h) || QUIT(h) ? '' : b('m-add', 'plus', `Dodaj ${esc(qty(h, h.step))}`))")
r("e.s === 'fail' || LW(h) ?","e.s === 'fail' || PER(h) ?")
r("v: Math.max(h.goal, entry","v: Math.max(goalAt(h, S.date), entry")
# radnje
r("S.date = o.d; S.month = null; render();","S.date = o.d; render();")
r("  range: o => { S.range = +o.n; render(); },","""  gday: o => { S.date = o.d; if (innerWidth < 1120) S.sel = null; go('danas'); },
  tab: o => { S.tab = o.v; render(); }, dt: o => { S.dt = o.v; $('detail').scrollTop = 0; render(); }, ct: o => change(() => put('x_prefs', {ct: o.v})), dp: o => { S.dp = o.v; render(); }, dm: o => { S.dm = o.v; S.dp = ''; render(); },
  sort: () => { form = {k: 'sort'}; sortSheet(); }, sset: o => { const v = S.view; shut(); change(() => put('x_prefs', {[v]: o.v})); }, reorder: () => orderSheet(),
  odone: () => { const v = S.view; shut(); if (v !== 'navike') change(() => put('x_prefs', {[v]: 'order'})); },
  fold: o => { change(() => put('x_prefs', {cl: {[o.v]: o.n === '1'}})); requestAnimationFrame(() => [...document.querySelectorAll('.fh>[data-a=fold]')].find(e => e.dataset.v === o.v)?.parentElement.animate([{opacity: 1}, {opacity: 0}], {duration: 320, easing: 'ease-out', pseudoElement: '::before'})); }, // trag dodira polako nestane
  
  goal: o => o.v ? goalInfo(habit(o.id), o.v) : goalSheet(habit(o.id), ''), gedit: o => goalSheet(habit(o.id), o.v), gnext: o => goalSheet(habit(o.id), o.v, null, true), cele: o => { celeOff(); goalOpen(o.id, o.v); }, gpick: () => sheet(`<div class="fm">${head('Za koju naviku?')}<div class="menu plain">${live().map(h => `<button data-a="goal" data-id="${h.id}" data-v="">${ico(h)}${esc(h.name)}</button>`).join('')}</div></div>`), gk: o => { form.v.k = o.v; goalSheet(habit(form.id), '', form.v); }, gm: o => { form.v.m = o.v; goalSheet(habit(form.id), '', form.v); },
  gdel: () => { const {id, v} = form, h = habit(id), old = h.gl[v.old]; shut(); change(() => put('h_' + id, {gl: {[v.old]: null}})); toast('Cilj je uklonjen', () => change(() => put('h_' + id, {gl: {[v.old]: old}}))); },
  per: () => { form = {k: 'per', v: {k: S.per.k === 'month' || S.per.k === 'year' ? S.per.k : 'days'}}; perSheet(); },
  pk: o => { form.v.k = o.v; perSheet(); },
  pset: o => { S.per = o.k === 'last' ? {k: 'last', n: +o.v} : o.k === 'all' ? {k: 'all'} : {k: o.k, v: o.v}; shut(); render(); },
  tpause: () => { const t = timer(); if (t) setTimer(t.on ? {h: t.h, on: false, acc: elapsed(t)} : {h: t.h, on: true, acc: t.acc, at: Date.now()}); },
  tsave: () => stopTimer(true), tdrop: () => stopTimer(false),
  allp: () => { form.v.all = !form.v.all; drawForm(); },
  note: o => logSheet(habit(o.id), o.d), 'm-un': o => log(habit(o.id), o.d, {s: ''}, 'Oznaka uklonjena'), cnote: o => logSheet(habit(o.id), today), 'm-add': o => { shut(); addStep(habit(o.id), S.date); },""")
r("S.sel = S.sel === o.id ? null : o.id; S.month = null;","S.sel = S.sel === o.id ? null : o.id; S.dp = ''; S.dm = 'm'; S.dt = 'stat'; S.hn = 30;")
a=s.index("  month: o => { S.month");b=s.index("  tap: o =>");s=s[:a]+s[b:]
a=s.index("  cal: o =>");b=s.index("  more: o =>")
s=s[:a]+"  cal: o => { const h = habit(o.id), e = entry(h, o.d); if (e.n || !QUIT(h) && (!ONE(h) && !h.once || e.s)) return logSheet(h, o.d); tap(h, o.d); },\n"+s[b:]
r("habitForm(null, {...v, freq: {...v.freq, days: [0, 1, 2, 3, 4]}})","habitForm(null, {...v, start: today, freq: {...v.freq, days: [0, 1, 2, 3, 4]}})")
r("const {id, archived, order, ...v}","const {id, archived, order, gh, ...v}")
r("function menu(h) {","""/* Preglednici koji ne smanje prostor sami (iPhone): obrazac se podigne za visinu tipkovnice */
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
const goalNum = h => { const t = String(form.v.n).trim(); return /^\\d{1,3}(\\.\\d{3})+$/.test(t) ? +t.replace(/\\./g, '') : /^\\d+([.,:]\\d+)?$/.test(t) ? toNum(t) : NaN; };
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
function menu(h) {""")
r("  const h = habit(form.id), v = toNum(form.v.v)","  if (form.k === 'per') { const a = $('p-a')?.value, b = $('p-b')?.value; if (!a || !b || a > b) { $('f-err').textContent = 'Početak mora biti prije kraja.'; $('f-err').hidden = false; return; } S.per = {k: 'range', a, b}; shut(); return render(); }\n  const h = habit(form.id), v = toNum(form.v.v)")
r("$('importfile').addEventListener","document.addEventListener('change', e => { const k = {pf: 'pf'}[e.target.id]; if (k) { S[k] = e.target.value; render(); } });\nsetInterval(() => { const t = timer(); if (t?.on) document.querySelectorAll('.tm').forEach(e => e.textContent = clock(elapsed(t))); }, 1000);\n$('importfile').addEventListener")
r("/^(h_[a-z0-9]+|","/^(h_[a-z0-9]+|")
r("else if (s?.form?.k === 'log')","else if (s?.form?.k === 'log')")
r("$('importfile').addEventListener","""// tipka Natrag u Android aplikaciji: zatvara dijalog, pa detalje, pa se vraća na Danas
window.ritamBack = () => { if (dayClose()) return true; if ($('dlg').open) { shut(); return true; } if (S.sel) { A.close(); return true; } if (S.view !== 'danas' || S.date !== today) { S.date = today; go('danas'); return true; } return false; };
// otvoren je najviše jedan povučeni redak
document.addEventListener('pointerdown', e => { const t = e.target.closest?.('.row'); document.querySelectorAll('.row').forEach(x => { const o = x.querySelector('.rm').offsetLeft; if (x !== t && Math.abs(x.scrollLeft - o) > 2) x.scrollTo({left: o, behavior: 'smooth'}); }); });
$('importfile').addEventListener""")
r("  document.querySelectorAll('[data-sk]').forEach(e => e.scrollLeft","  document.querySelectorAll('.row').forEach(x => x.scrollLeft = x.querySelector('.rm').offsetLeft);\n  document.querySelectorAll('[data-sk]').forEach(e => e.scrollLeft")
r("e.s === 'fail' || PER(h) ?","e.s === 'fail' ?")
r("L(h) ? 'Prekoračeno, posrnuo sam' :","QUIT(h) ? 'Posrnuo sam' :")
i=s.index("  'm-done': o =>");j=s.index("  'm-log'",i)
s=s[:i]+"""  'm-done': o => { const h = habit(o.id), d = S.date; if (h.once) { shut(); return entry(h, d).v ? 0 : tap(h, d); } const v0 = entry(h, d).v || 0, v = PER(h) ? Math.round((v0 + Math.max(0, goalAt(h, d) - pVal(h, d))) * 1e4) / 1e4 : Math.max(goalAt(h, d), v0); shut(); log(h, d, {v, s: ''}, `${h.name}: ${PER(h) ? `cilj ispunjen, dodano ${qty(h, v - v0)}` : 'dovršeno'}`); },
  addv: o => addSheet(habit(o.id), o.d), au: o => { form.v.u = o.v; addSheet(habit(form.id), form.v.d, form.v); },
"""+s[j:]
r("function menu(h) {","""// upis količine koja se dodaje na već upisano; prima 0,75, 0.75 i 1:30
const TU = h => h.unit === 'h' || h.unit === 'min';
function addVal() {
  const h = habit(form.id), t = form.v.v.trim(), n = h.goal >= 100 && /^\\d{1,3}(\\.\\d{3})+$/.test(t) ? +t.replace(/\\./g, '') : /^\\d*[.,:]?\\d*$/.test(t) ? toNum(t) : NaN;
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
function menu(h) {""")
r("'l-v': 'v', 'l-n': 'n'}[e.target.id]; if (m && form) form.v[m] = e.target.value;","'l-v': 'v', 'l-n': 'n', 'a-v': 'v', 'a-d': 'd', 'g-n': 'n', 'g-from': 'from'}[e.target.id]; if (m && form) { form.v[m] = e.target.value; if (form.k === 'add') addPrev(); if (form.k === 'goal') goalPrev(); }")
r("  if (form.k === 'per')","""  if (form.k === 'goal') {
    const h = habit(form.id), v = form.v, n = goalNum(h);
    if (!(n > 0)) { $('f-err').textContent = 'Upiši broj veći od 0.'; $('f-err').hidden = false; return; }
    const old = v.old && h.gl[v.old], same = old && old.k === v.k && old.m === v.m, from = v.k === 'total' && v.from > h.start ? v.from : ''; let H = same ? old.h : [], P = same && old.from === from ? old.p : [];
    if (same && old.n !== n) {
      if (v.k === 'total') { const d = n > old.n && gOk(goalNow(h, old), old.n) ? goalHit(h, old) : ''; if (d) P = [...P.filter(x => x.n !== old.n), {n: old.n, d}]; }
      else { const to = add(gS(old, today), -1); if (to >= h.start && H.at(-1)?.to !== to) H = [...H, {to, n: old.n}]; }
    }
    const id = v.old || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), g = {k: v.k, n, m: v.m, from, h: H, p: P}; shut(); change(() => put('h_' + h.id, {gl: {[id]: g}})); goalSeen(h.id, id, n); return toast(v.next ? 'Sljedeći cilj je postavljen' : 'Cilj je spremljen');
  }
  if (form.k === 'per')""")
r("  if (form.k === 'per')","""  if (form.k === 'add') {
    const h = habit(form.id), d = form.v.d, n = addVal(), bad = !(n > 0) ? 'Upiši broj veći od 0, npr. 1,5.' : !d || d > today ? 'Odaberi današnji ili prošli dan.' : '';
    if (bad) { $('f-err').textContent = bad; $('f-err').hidden = false; return; }
    shut(); return log(h, d, {v: Math.round(((entry(h, d).v || 0) + n) * 1e4) / 1e4, s: ''}, `${h.name}: dodano ${qty(h, n)}`);
  }
  if (form.k === 'per')""")
r("  else if (s?.form?.k === 'log')","  else if (s?.form?.k === 'goal') whenReady.then(() => { const h = habit(s.form.id); if (h) goalSheet(h, '', s.form.v); });\n  else if (s?.form?.k === 'add') whenReady.then(() => { const h = habit(s.form.id); if (h) addSheet(h, s.form.v.d, s.form.v); });\n  else if (s?.form?.k === 'log')")
i=s.index("  move: o =>");j=s.index("  arch: o =>",i);s=s[:i]+s[j:]
r("Brzi unos +<input","Korak<input")
r("Brzi unos mora","Korak mora")
# seg u obrascu ima svoj lokalni naziv
r("  const seg = (k, l, cur) =>","  const fseg = (k, l, cur) =>")
import re
s,n=re.subn(r'\n  <div class="lb">Dio dana\$\{.*?\)\}</div>','',s,count=1);assert n==1
r("  if (S.f === 'area' &&","  if (S.f === 'time') { S.f = 'all'; S.fv = ''; }\n  if (S.f === 'area' &&")
r("  if (S.f === 'area' && !areas().includes(S.fv)) { S.f = 'all'; S.fv = ''; }\n","")
# područja se više ne koriste (stari podatak u navici ostaje, ali se ne prikazuje)
i=s.index('  <label>Područje<input id="f-area"'); j=s.index('</datalist>',i)+len('</datalist>'); s=s[:i].rstrip()+s[j:]
r("time: v.time, area: v.area.trim(), ","time: v.time, ")
r("'f-area': 'area', ","")
i=s.index("function drawForm()");j=s.index("function saveHabit()")
s=s[:i]+s[i:j].replace("${seg('","${fseg('")+s[j:]
# ---------- brzina: Intl oblici se stvaraju jednom, a u DOM-u se mijenja samo ono što je drukčije ----------
r("const fmt = (s, o) => D(s).toLocaleDateString('hr-HR', o);","""// Intl je spor za stvaranje, pa se oblici i gotovi nazivi datuma čuvaju
const DF = new Map(), DT = new Map(), NF = new Intl.NumberFormat('hr-HR');
const fmt = (s, o) => { const k = JSON.stringify(o), q = s + k; let v = DT.get(q); if (v === undefined) { let f = DF.get(k); if (!f) DF.set(k, f = new Intl.DateTimeFormat('hr-HR', o)); DT.set(q, v = f.format(D(s))); } return v; };""")
r("const num = n => (Math.round(n * 100) / 100).toLocaleString('hr-HR');","const num = n => NF.format(Math.round(n * 100) / 100);")
r("const pct1 = x => (Math.round(x * 1000) / 10).toLocaleString('hr-HR') + ' %';","const pct1 = x => NF.format(Math.round(x * 1000) / 10) + ' %';")
r("""function rebuild() {
  docs = {};""","""// vraća true ako se išta promijenilo; izračuni se brišu samo kad se promijene navike ili unosi
const eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
function rebuild() {
  const old = docs; docs = {};""")
r("""    if (v) docs[id] = v;
  }
  cache = {};""","""    if (v) docs[id] = v;
  }
  const ch = [...new Set([...Object.keys(old), ...Object.keys(docs)])].filter(k => !eq(old[k], docs[k]));
  if (ch.some(k => k[0] !== 'x' || k === 'x_pauza')) cache = {};
  dayH = Math.max(0, Math.min(12, docs.x_dan?.h | 0)); const nd = newDay();
  return nd || ch.length > 0;""")
r("busy[id] = 0; rebuild(); render();","busy[id] = 0; if (rebuild()) render();")
r("      if (!s.metadata.fromCache) { clearTimeout(slow);","      const first = mode !== 'ok'; if (!s.metadata.fromCache) { clearTimeout(slow);")
r("      rebuild(); render();\n    }, e =>","      if (rebuild() || first) render();\n    }, e =>")
r("function render() {","""// zamjenjuje samo čvorove koji se razlikuju, pa pomaci i animacije ostaju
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
function render() {""")
r("$('main').innerHTML = `<div class=\"page\">${{danas: journal, napredak: progress, navike: manage}[S.view]()}</div>`;","const pm = paint('main', `<div class=\"page\">${{danas: journal, napredak: progress, navike: manage}[S.view]()}</div>`, S.view);")
r("const k = keyOf(document.activeElement), fid","const had = new Set(document.querySelectorAll('[data-sk]')), k = keyOf(document.activeElement), fid")
r("document.querySelectorAll('.row').forEach(x => x.scrollLeft = x.querySelector('.rm').offsetLeft);","if (pm) { const R = [...document.querySelectorAll('.row')].map(x => [x, x.querySelector('.rm').offsetLeft, x.scrollLeft]); R.forEach(([x, o, c]) => { if (Math.abs(o - c) > 1) x.scrollLeft = o; }); }")
r("document.querySelectorAll('[data-sk]').forEach(e => e.scrollLeft = sk[e.dataset.sk] ??","document.querySelectorAll('[data-sk]').forEach(e => { if (!had.has(e)) e.scrollLeft = sk[e.dataset.sk] ??")
r("(e.dataset.sk === 'chips' ? 0 : 1e5));","(e.dataset.sk === 'chips' ? 0 : 1e5); });")
r("if (k && !$('dlg').open) [","if (k && !$('dlg').open && keyOf(document.activeElement) !== k) [")
r("$('side').innerHTML = `","paint('side', `"); r("<span>${n}</span></button>`).join('')}</nav>`;\n","<span>${n}</span></button>`).join('')}</nav>`);\n")
r("$('tabs').innerHTML = tabs","paint('tabs', tabs"); r(".join('');\n  const t = mode",".join(''));\n  const t = mode")
r("$('timer').innerHTML = h ? `","paint('timer', h ? `");r("data-a=\"tsave\">Spremi</button></div>` : '';","data-a=\"tsave\">Spremi</button></div>` : '');")
# dok detalji na mobitelu pokrivaju cijeli ekran, popis iza njih ne crta se
r("const pm = paint('main',","const pm = !(S.sel && last.main?.key === S.view && $('app').classList.contains('open') && innerWidth <= 759) && paint('main',")
# ---------- povlačenje retka: vlastito praćenje prsta, da redak ne bude zasebna klizna površina (usporava skrolanje) ----------
a=s.index("// otvoren je najviše jedan povučeni redak");e=s.index("\n",s.index("document.addEventListener('pointerdown', e => { const t = e.target.closest?.('.row')"))
s=s[:a]+"""// Držanje dana u kalendaru navike (na PC-u i desni klik): mali izbornik za preskakanje, neuspjeh i unos
let hold = null, held = 0, dm = null;
const dayClose = () => { if (!dm) return false; const b = dm.b; dm.e.remove(); dm = null; b.classList.remove('hd-on'); return true; };
function dayMenu(b) {
  dayClose(); const h = habit(b.dataset.id), d = b.dataset.d; if (!h || d > today) return; const e = entry(h, d), it = (a, i, t) => `<button type="button" role="menuitem" data-a="${a}" data-id="${h.id}" data-d="${d}">${ui(i)}${t}</button>`;
  const m = document.createElement('div'); m.id = 'dmenu'; m.className = 'c' + h.color; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', cap(fmt(d, {day: 'numeric', month: 'long'})));
  m.innerHTML = `<b>${cap(fmt(d, {weekday: 'long', day: 'numeric', month: 'long'}))}</b>` + (e.s === 'skip' ? '' : it('d-skip', 'skip-forward', 'Preskoči')) + (e.s === 'fail' ? '' : it('d-fail', 'x', QUIT(h) ? 'Posrtaj' : 'Nije uspjelo')) + it('note', 'square-pen', QUIT(h) ? 'Unesi bilješku' : 'Unesi količinu ili bilješku') + (e.v || e.s ? it('d-clear', 'undo-2', 'Očisti dan') : '');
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
document.addEventListener('click', e => { if (noClick && e.timeStamp - noClick < 60) { noClick = 0; e.stopPropagation(); return; } noClick = 0; if (opened && e.isTrusted && e.target.closest?.('.rm')?.parentNode === opened) { e.stopPropagation(); closeRow(true); } }, true);"""+s[e:]
a=s.index("if (pm) { const R = ");e=s.index("\n",a);s=s[:a]+"if (pm) closeRow();"+s[e:]
r("  if (pm) closeRow();","  if (pm) closeRow();\n  if (watchDay !== today && mode === 'ok') { watchDay = today; setTimeout(goalWatch, 700); }")
# ---------- ime i sinkronizacija ----------
s=s.replace('stroke-linecap="round"/></svg>Ritam</div>','stroke-linecap="round"/></svg>Navike</div>').replace("`ritam-navike-${today}.json`","`navike-${today}.json`").replace("sigurnosna kopija Ritma","sigurnosna kopija aplikacije Navike")
r("function menu(h) {","""/* Sinkronizacija postoji samo u samostalnoj aplikaciji (most.js) */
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
function menu(h) {""")
r("  shut,\n","""  shut,
  lmore: () => { S.hn += 60; render(); },
  ldel: o => { const h = habit(o.id), e = entry(h, o.d); closeRow(); if (o.i === 's') return log(h, o.d, {s: ''}, 'Oznaka je uklonjena'); const l = logs(e), x = l.find(y => y.i === +o.i); if (!x) return; log(h, o.d, {v: r4((e.v || 0) - x.v), e: packLogs(l.filter(y => y !== x))}, `Obrisano: ${qty(h, x.v)}${x.t ? ' u ' + x.t : ''}`); },
  'd-skip': o => log(habit(o.id), o.d, {s: 'skip'}, 'Preskočeno'), 'd-fail': o => log(habit(o.id), o.d, {s: 'fail'}, QUIT(habit(o.id)) ? 'Posrtaj je zabilježen' : 'Označeno kao neuspjelo'), 'd-clear': o => log(habit(o.id), o.d, {v: 0, s: ''}, 'Dan je očišćen'),
  font: () => fontSheet(), fonts: o => { keep('font', o.v, 'Onest'); document.documentElement.style.setProperty('--font', o.v); shut(); render(); toast(`Font: ${FONTS.find(x => x[0] === o.v)[1]}`); },
  lang: o => { if (o.v === langNow()) return; keep('jezik', o.v, 'hr'); try { sessionStorage.navikeJezik = '1'; } catch {} location.reload(); },
  size: o => { keep('velicina', o.v, '1'); navikeMjerilo(+o.v, true); render(); setTimeout(() => document.querySelector('.look')?.scrollIntoView({block: 'center'}), 60); },
  dayh: () => daySheet(), dayhs: o => { shut(); change(() => put('x_dan', {h: +o.v})); toast(`Novi dan počinje u ${hh(dayH)}`); },
  pinfp: async () => { const on = NavikePin.fp(), ok = await NavikePin.fpSet(!on), nm = RITAM_APP === 'pc' ? 'Windows Hello' : 'Otisak prsta'; render(); toast(!ok ? `${nm} nije uključen. Pokušaj ponovno.` : `${nm} je ${on ? 'isključen' : 'uključen'}`); },
  pinset: async () => { const was = NavikePin.on(); if (await NavikePin.set()) { render(); toast(was ? 'PIN je promijenjen' : 'PIN je uključen'); } }, pinoff: async () => { if (await NavikePin.off()) { render(); toast('PIN je isključen'); } },
  sync: () => syncSheet(), ynow: () => Y.now(), yoff: () => { Y.off(); shut(); render(); toast('Sinkronizacija je isključena. Navike ostaju na ovom uređaju.'); },
  yshow: () => { const i = $('y-pass'), b = i.closest('form').querySelector('.chk'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-checked', on); b.firstChild.innerHTML = on ? ui('check') : ''; },
  yrules: async () => { try { await navigator.clipboard.writeText(RULES); toast('Pravila su kopirana'); } catch { const s = getSelection(); s.selectAllChildren($('y-rules')); toast(document.execCommand('copy') ? 'Pravila su kopirana' : 'Označena su. Kopiraj ih ručno.'); } },
""")
r("'g-from': 'from'}","'g-from': 'from', 'y-url': 'url', 'y-pass': 'pass'}")
r("  if (form.k === 'habit') return saveHabit();","  if (form.k === 'habit') return saveHabit();\n  if (form.k === 'sync') return syncGo();")
# ---------- tipka Natrag kad aplikaciju pokreće Chrome: svaka otvorena razina (dijalog, detalji, drugi ekran) je jedan zapis u povijesti ----------
r("const go = v => { S.view = v; if (location.hash !== '#' + v) history","const go = v => { S.view = v; if (!window.RITAM_APP && location.hash !== '#' + v) history")
r("// Povlačenje retka. Okomito","""// Netlify na besplatnom planu dolje prikazuje svoj natpis: traka se podigne iznad njega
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
// Povlačenje retka. Okomito""")
r("const tick = () => { const n = now(); if (n !== today) { const was = S.date === today; today = n; if (was) S.date = n; cache = {}; render(); } };","const tick = () => { if (newDay()) render(); };")
r("function rebuild() {","// prijelaz na novi dan ili pomak početka dana\nfunction newDay() { const n = now(); if (n === today) return false; if (S.date === today) S.date = n; today = n; cache = {}; return true; }\nfunction rebuild() {")
r("l_[a-z0-9]+_\\d{4})$/.test(k)","l_[a-z0-9]+_\\d{4}|x_dan|x_pauza)$/.test(k)")
# kartice u Napretku: glatki mali graf desno, s ispunom
r('<path d="M3,${h - 1}H${w - 3}" stroke="var(--line)"/><path d="${p}"','<path d="${p}L${x(vals.length - 1)},${h}L3,${h}Z" fill="${c}" opacity=".13"/><path d="${p}"')
s=s.replace("'Nije uspjelo'","'Neuspješno'").replace("'Označeno kao neuspjelo'","'Označeno kao neuspješno'")
# postavke su zasebna kartica
r('napredak: progress, navike: manage}','napredak: progress, navike: manage, postavke: settings}')
s=s.replace("if (S.view === 'navike') render()","if (S.view === 'postavke') render()")
# traka s danima
r("  const t = $('detail').scrollTop; detail();","  paint('dock', dock(), S.view);\n  const t = $('detail').scrollTop; detail();")
r("'#side,#main,#detail,#tabs'","'#side,#main,#detail,#tabs,#dock'")
r("  if (k && !$('dlg').open && keyOf(document.activeElement) !== k)","  dkShow(sk.dani == null);\n  if (k && !$('dlg').open && keyOf(document.activeElement) !== k)")
r("if (o.v === 'danas' && S.view === 'danas') S.date = today; go(o.v);","if (o.v === 'danas' && S.view === 'danas') { S.date = today; const w = document.querySelector('#dock .ds'); if (w) w.scrollLeft = 0; } go(o.v);")
r("const keyOf = e =>",'''// naslov sekcije je siv dok je prst na njemu; kratka odgoda da ne bljesne pri skrolanju
document.addEventListener('pointerdown', e => {
  const f = e.target.closest?.('.fh>[data-a=fold]')?.parentElement; if (!f) return;
  const t = setTimeout(() => f.classList.add('pr'), 50), off = () => { clearTimeout(t); f.classList.remove('pr'); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
  addEventListener('pointerup', off); addEventListener('pointercancel', off);
});
const keyOf = e =>''')
r("const keyOf = e =>",'''// odabrani dan u donjoj traci dovedi u vidljivi dio kad se promijeni; stariji dani dodaju se pri klizanju
let dkSel = '';
function dkShow(force) {
  const w = document.querySelector('#dock .ds'), c = w?.querySelector('[aria-current]'); if (!c || !force && dkSel === S.date) return; dkSel = S.date;
  const a = w.getBoundingClientRect(), b = c.getBoundingClientRect(); if (b.left < a.left - 2) w.scrollLeft += b.left - a.left - b.width; else if (b.right > a.right + 2) w.scrollLeft += b.right - a.right;
}
document.addEventListener('scroll', e => {
  const w = e.target; if (!w.classList?.contains('ds') || w.scrollWidth + w.scrollLeft - w.clientWidth > 900) return;
  const n = w.childElementCount, m = Math.min(dkMax(), n + DKSTEP); if (m > n) { S.dk = m; w.insertAdjacentHTML('beforeend', dkDays(n, m)); }
}, true);
const keyOf = e =>''')
# dovršena navika: traka preko dana s brojem preostalih, krugom dana i crtom u bojama
r("  const t = $('toast'); t.textContent = '';","  const t = $('toast'); t.textContent = ''; t.style.cssText = '';")
r("function sheet(html) {",'''function cheer(undo) {
  const s = dayScore(today), left = s.n - s.k, p = s.n ? s.k / s.n : 1;
  toast(!s.n ? 'Bravo!' : left ? `${pl(left, 'Bravo! Ostala je još', 'Bravo! Ostale su još', 'Bravo! Ostalo je još')} ${left} ${pl(left, 'navika', 'navike', 'navika')}.` : 'Bravo! Sve dnevne navike su gotove.', undo);
  const t = $('toast'), m = innerWidth <= 759, k = $('dock'), r = k.offsetHeight && !$('app').classList.contains('open') ? k.getBoundingClientRect() : null, b = $('tabs').getBoundingClientRect();
  t.className = 'on win'; t.insertAdjacentHTML('beforeend', `<i class="pie" style="--p:${Math.round(p * 100)}%" aria-hidden="true"></i><em aria-hidden="true"></em>`);
  // na mobitelu traka sjeda točno preko dana; u detaljima navike na dno zaslona
  if (m) { t.style.cssText = r ? `bottom:${Math.round(innerHeight - r.bottom)}px;height:${Math.round(r.height)}px` : `bottom:${$('app').classList.contains('open') ? 0 : Math.round(innerHeight - b.top)}px;height:72px`; t.style.margin = '0'; }
}
function sheet(html) {''')
# pauza
r("${b('edit', 'pencil', 'Uredi naviku')}","${b('edit', 'pencil', 'Uredi naviku')}${h.archived ? '' : b('pz', ownPause(h) ? 'play' : 'pause', ownPause(h) ? 'Nastavi naviku' : 'Pauziraj naviku')}")
r("  arch: o =>",'''  pz: o => {
    const h = habit(o.id), was = h.pz, pz = pzFlip(was), on = pz.some(x => !x.b); shut();
    if (on && timer()?.h === h.id) stopTimer(true);
    change(() => put('h_' + h.id, {pz})); toast(on ? `${h.name}: pauzirano` : `${h.name}: nastavljeno`, () => change(() => put('h_' + h.id, {pz: was})));
  },
  apz: () => {
    const was = appPz(), pz = pzFlip(was), on = pz.some(x => !x.b); if (on && timer()) stopTimer(true);
    change(() => put('x_pauza', {pz})); toast(on ? 'Aplikacija je pauzirana' : 'Aplikacija je nastavljena', () => change(() => put('x_pauza', {pz: was})));
  },
  arch: o =>''')
# kraj dana
r("  allp: () =>","  endp: o => { form.v.end = o.v; redraw(o); }, endall: () => { form.v.endAll = !form.v.endAll; redraw({}); },\n  'm-ok': o => { shut(); log(habit(o.id), S.date, {s: 'ok'}, 'Uspješan dan'); }, 'd-ok': o => log(habit(o.id), o.d, {s: 'ok'}, 'Uspješan dan'),\n  allp: () =>")
r("v.freq.t = 'day'; } v.kind = o.v;","v.freq.t = 'day'; delete v.end; delete v.endAll; } v.kind = o.v;")
r(" + b('m-log', 'sticky-note', 'Unesi količinu ili bilješku')"," + (ask(h, d) && e.s !== 'ok' && !over(h, d) ? b('m-ok', 'check', 'Uspješan dan') : '') + b('m-log', 'sticky-note', 'Unesi količinu ili bilješku')")
r(" + (e.s === 'skip' ? '' : it('d-skip'"," + (ask(h, d) && e.s !== 'ok' && !over(h, d) ? it('d-ok', 'check', 'Uspješno') : '') + (e.s === 'skip' ? '' : it('d-skip'")
r("once: !!v.once,","once: !!v.once, ...(endBox.save(v)),")
r('''  <div class="lb">Ikona<div class="icons">''','''  ${endBox(v)}
  <div class="lb">Ikona<div class="icons">''')
r("const wdOf = v =>",'''// Što se računa kad razdoblje završi bez ispunjenja (loše navike: bez ijednog unosa)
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
const wdOf = v =>''')
open('/home/claude/ritam/app.js','w').write(s)
h=open('index.v3.html').read()
def q(a,b):
    global h
    assert a in h,a[:80]; h=h.replace(a,b,1)
q('  <nav id="tabs"','  <div id="timer"></div>\n  <div id="dock"></div>\n  <nav id="tabs"')
q(".c7{--c:light-dark(#c8342b,#ff8a80)}",".c7{--c:light-dark(#c8342b,#ff8a80)}.c8{--c:light-dark(#0b7ba6,#5cc8ef)}.c9{--c:light-dark(#657a00,#cfe04a)}.c10{--c:light-dark(#5a628f,#b9c0ee)}.c11{--c:light-dark(#a81fb0,#f08af5)}")
q(".cols{display:grid;grid-template-columns:repeat(8,1fr)}",".cols{display:grid;grid-template-columns:repeat(6,1fr)}")
q('content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,interactive-widget=resizes-content"') # tipkovnica smanjuje prostor, pa obrazac ostaje iznad nje
q('font:16px/1.45 Onest,system-ui','font:16px/1.45 var(--font),system-ui')
# font i veličina čitaju se prije prvog crtanja; veličina je mjerilo cijele stranice, pa omjeri ostaju isti (samo mobitel)
q('<style>','''<script>
function navikeMjerilo(z, sad) { const m = document.querySelector('meta[name=viewport]'), t = 'interactive-widget=resizes-content', c = z === 1 ? 'width=device-width,initial-scale=1,' + t : `initial-scale=${z},minimum-scale=${z},` + t; m.content = sad ? c + `,minimum-scale=${z},maximum-scale=${z}` : c; if (sad) setTimeout(() => m.content = c, 400); }
try { document.documentElement.style.setProperty('--font', localStorage['navike.font'] || 'Onest'); const z = +localStorage['navike.velicina']; if (z >= .8 && z <= 1.3 && z !== 1) navikeMjerilo(z); } catch {}
</script>
<style>''')
q(':root{color-scheme:light dark;',':root{--font:Onest;-webkit-text-size-adjust:100%;text-size-adjust:100%;color-scheme:light dark;')
css=open('add.css').read()
q('<dialog id="dlg">','<style>\n'+css+'</style>\n\n<dialog id="dlg">')
q("prati nizove,","prati nizove i tjedne ciljeve, mjeri vrijeme,")
q('<title>Ritam navika</title>','<title>Navike</title>')
# tamnija plava za plohe, malo svjetlija ista za tekst i ikone (čitljivost)
q('--blue:light-dark(#1f5fe6,#6c9bff);--onblue:light-dark(#fff,#0c1630);','--blue:#3662cb;--onblue:#fff;--bl:light-dark(#2b55b8,#6590f2);')
import re as _re; h=_re.sub(r'(?<![\w-])color:var\(--blue\)','color:var(--bl)',h); h=h.replace('.c0{--c:light-dark(#1f5fe6,#7aa5ff)}','.c0{--c:light-dark(#2b55b8,#6590f2)}')
open('/home/claude/ritam/index.html','w').write(h)
