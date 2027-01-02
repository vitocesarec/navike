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
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M3,${h - 1}H${w - 3}" stroke="var(--line)"/><path d="${p}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(vals.length - 1)}" cy="${y(vals.at(-1))}" r="3.500" fill="${c}"/></svg>`;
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
  $('side').innerHTML = `<div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="9" fill="var(--blue)"/><path d="M7 19v-3M12.300 19v-6M17.700 19v-9M23 19V9" transform="translate(0 1)" stroke="var(--onblue)" stroke-width="3" stroke-linecap="round"/></svg>Ritam</div>
  <button class="btn p" data-a="new">${ui('plus')}Nova navika</button>
  <nav class="nav" aria-label="Dnevni pregled">${filters().map(x => b(...x)).join('').replace('</span></button>', `</span>${bad}</button>`)}</nav>
  <nav class="nav" aria-label="Ostalo">${tabs.slice(1).map(([v, n, i]) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}<span>${n}</span></button>`).join('')}</nav>`;
  $('tabs').innerHTML = tabs.map(([v, n, i], k) => `<button data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ui(i)}${k ? '' : bad}${n}</button>`).join('');
  const t = mode !== 'load' && timer(), h = t && habit(t.h);
  $('timer').innerHTML = h ? `<div class="tb c${h.color}">${ico(h)}<div><small>${esc(h.name)}</small><b class="tm">${clock(elapsed(t))}</b></div><button class="ib" data-a="tpause" aria-label="${t.on ? 'Pauziraj' : 'Nastavi'}">${ui(t.on ? 'pause' : 'play')}</button><button class="ib" data-a="tdrop" aria-label="Odbaci mjerenje">${ui('trash-2')}</button><button class="btn p" data-a="tsave">Spremi</button></div>` : '';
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

