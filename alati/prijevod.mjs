/* Engleska verzija nastaje pri slaganju: node prijevod.mjs <mapa> čita app.js, most.js i pin.js i zapisuje *.en.js.
   Prevode se samo nizovi i vidljivi dijelovi predložaka, nikad kod ni podaci korisnika (nazivi navika, bilješke, jedinice).
   Redom: PRIJE (izmjene koda gdje je red riječi drukčiji), zatim rječnik R. Novi hrvatski tekst bez prijevoda prekida slaganje. */
import fs from 'fs';
import {createRequire} from 'module';
const need = createRequire('/home/claude/tools/'), acorn = need('acorn'), walk = need('acorn-walk');
const VIS = /(aria-label|title|placeholder|label|alt)$/;
function pieces(src) {
  const out = [];
  walk.full(acorn.parse(src, {ecmaVersion: 'latest'}), n => {
    if (n.type === 'Literal' && typeof n.value === 'string') {
      if (/<[a-z]/.test(n.value)) split([[n.start + 1, n.end - 1]]); else out.push({t: 's', a: n.start + 1, b: n.end - 1});
    }
    if (n.type === 'TemplateLiteral') split(n.quasis.map(e => [e.start, e.end]));
  });
  function split(Q) {
    let st = 'text', attr = '';
    Q.forEach(([s, e], qi) => {
      const r = src.slice(s, e); let b = 0, i = 0;
      const flush = (x, k) => { if (x > b && k) out.push({t: 'x', a: s + b, b: s + x}); b = x; };
      for (; i < r.length; i++) {
        const c = r[i]; if (c === '\\') { i++; continue; }
        if (st === 'text') { if (c === '<' && /[a-z\/!]/i.test(r[i + 1] || (qi < Q.length - 1 ? 'x' : ''))) { flush(i, 1); st = 'tag'; } }
        else if (st === 'tag') { if (c === '>') { st = 'text'; b = i + 1; } else if (c === '"') { attr = (/([a-z-]+)=$/.exec(r.slice(0, i)) || [])[1] || ''; st = 'val'; b = i + 1; } }
        else if (c === '"') { flush(i, VIS.test(attr)); st = 'tag'; }
      }
      if (st === 'text') flush(r.length, 1); else if (st === 'val') flush(r.length, VIS.test(attr));
    });
  }
  return out.sort((x, y) => x.a - y.a);
}
const PRIJE = {app: [
  ["const pl = (n, a, b, c) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t > 1 && t < 5 && (h < 12 || h > 14) ? b : c; };", "const pl = (n, a, b, c) => n === 1 ? a : c;"],
  ["' %'", "'%'", 1], ["'ga', 'Dodani", "'ga', 'Dodani"],
  ["y + '.', y + '-01-01'", "y, y + '-01-01'"], ["`Godina ${sp}.`", "sp"],
  ["['dan', 'tjedan', 'mjesec'][i]", "['the day', 'the week', 'the month'][i]"], ["['dana', 'tjedna', 'mjeseca'][i]", "['the day', 'the week', 'the month'][i]"],
  ["`preostalo ${p[0]}, ${p[1]}`", "`${p[0]} left, ${p[1]}`"], ["`još ${k} ${pl(k, 'dan', 'dana', 'dana')}`", "`${k} ${pl(k, 'day', 'days', 'days')} to go`"], ["`samo još ${k} ${pl(k, 'dan', 'dana', 'dana')}`", "`only ${k} ${pl(k, 'day', 'days', 'days')} to go`"],
  ["PER(h) ? 'Tjedni' : 'Dnevni'", "PER(h) ? 'Weekly' : 'Dnevni'"], ["tile('Neuspješno'", "tile('Failed'", 1],
  ["`Uspješan ${n} moraš potvrditi ${", "`To make ${n} count, confirm it with ${"],
  ["`ostaje samo ${dow(e) === 6 ? 'nedjelja' : 'sutra'}`", "`only ${dow(e) === 6 ? 'Sunday' : 'tomorrow'} to go`"],
  ["'tjedana' : 'dana'))} iznad granice`", "'tjedana' : 'dana'))} over the limit`"],
  ["`${pl(left, 'Bravo! Ostala je još', 'Bravo! Ostale su još', 'Bravo! Ostalo je još')} ${left} ${pl(left, 'navika', 'navike', 'navika')}.`", "`You did it. ${left} ${pl(left, 'habit', 'habits', 'habits')} left.`"],
  ["Od ${sd(appFrom())}", "Since ${sd(appFrom())}"],
  ["`Od ${sd(h.pz", "`Since ${sd(h.pz"],
  ["' u ' + x.t", "' at ' + x.t"],
  ["' u ' + MLOK", "' in ' + MLOK"],
  ["GT[x].replace(' cilj', '')", "GT[x].replace(' goal', '')"],
  ["n: `7 dana do ${sd(d)}`, x: `${+d.slice(8)}.${+d.slice(5, 7)}.`", "n: `7 days to ${sd(d)}`, x: `${+d.slice(8)}/${+d.slice(5, 7)}`"],
  ["`${+s.slice(8)}.${+s.slice(5, 7)}.`", "`${+s.slice(8)}/${+s.slice(5, 7)}`", 1],
  ["` ${m.slice(0, 4)}.`", "` ${m.slice(0, 4)}`"], ["` u ${today.slice(0, 4)}.`", "` in ${today.slice(0, 4)}`"], ["<b>${y}.</b>", "<b>${y}</b>"],
  ["`${nm} je ${on ? 'isključen' : 'uključen'}`", "`${nm} is ${on ? 'off' : 'on'}`"],
], most: [], pin: []};
// kratke riječi koje su ujedno i oznake u kodu prevode se samo u ovom okruženju
const OZNAKE = new Set(['i', 'postavke', 'danas', 'navike', 'napredak', 'navika', 'pc', 'mobitel', 'ga', 'za', 'min', 'zak', 'on', 'no', 'cal', 'cur', 'raw', 'ja']);
const OKRUZENJE = [[/d === today \? '$/, 'danas', 'today'], [/=== today \? '$/, 'danas', 'today'], [/pl\(n, '$/, 'navika', 'habit'], [/pl\(n, 'navika', '$/, 'navike', 'habits'], [/pl\(n, 'navika', 'navike', '$/, 'navika', 'habits'], [/d === today \? '$/, ' danas', ' today']];
const R = Object.fromEntries(fs.readFileSync(new URL('./rjecnik-en.txt', import.meta.url), 'utf8').split('\n').filter(l => l[0] !== '#' && l.includes(' = ')).map(l => { const i = l.indexOf(' = '); return [l.slice(0, i), l.slice(i + 3)]; }));
const PUSTI = new Set(fs.readFileSync(new URL('./rjecnik-en.txt', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('= ')).map(l => l.slice(2)));
const dir = process.argv[2], fali = new Set(), used = new Set();
for (const f of ['app', 'most', 'pin']) {
  let s = fs.readFileSync(`${dir}/${f}.js`, 'utf8');
  for (const [a, b, sve] of PRIJE[f]) { if (!s.includes(a)) throw Error(`PRIJE: nema „${a}” u ${f}.js`); s = sve ? s.replaceAll(a, b) : s.replace(a, () => b); }
  s = s.replaceAll("'hr-HR'", "'en-GB'").replaceAll(".replace('.', ',')", '');
  let o = '', at = 0;
  for (const p of pieces(s)) {
    if (p.a < at) continue;
    const v = s.slice(p.a, p.b), k = v.trim(), ctx = s.slice(Math.max(0, p.a - 60), p.a); if (!k) continue;
    let en = OKRUZENJE.find(([c, w]) => w === v && c.test(ctx))?.[2];
    if (en === undefined && !(p.t === 's' && (OZNAKE.has(k) || f !== 'app' && /^[a-z-]+$/.test(k))) && Object.hasOwn(R, k)) { en = v.replace(k, () => R[k]); used.add(k); if (process.env.POPIS && p.t === 's' && /^[a-zčćšžđ]+$/.test(k)) console.log(k, '|', s.slice(p.a - 40, p.b + 20).replace(/\n/g, ' ')); }
    if (en === undefined) { if (/[čćšžđ]/i.test(v) || /^\W*(u|i|o|je|su|pa|do|od|za|na|se|po|ne|ili)\W*$/.test(v) && !OZNAKE.has(v) && !PUSTI.has(k) || p.t === 'x' && /[a-z]{3}/i.test(k.replace(/&[a-z]+;/g, '')) && !PUSTI.has(k) || p.t === 's' && / [a-z]{2,}|^[A-Z][a-z]{2,}$/.test(k) && !PUSTI.has(k) && !/[\[#=<(]/.test(k)) fali.add(`${f}: ${v}   ⟨${s.slice(p.a - 50, p.b + 30).replace(/\n/g, " ")}⟩`); continue; }
    if (s[p.a - 1] === "'") en = en.replace(/'/g, "\\'");
    o += s.slice(at, p.a) + en; at = p.b;
  }
  fs.writeFileSync(`${dir}/${f}.en.js`, o + s.slice(at));
}
const visak = Object.keys(R).filter(k => !used.has(k)); if (visak.length) console.log('rječnik, višak:', visak.join(' | '));
if (fali.size) { console.log('BEZ PRIJEVODA:\n' + [...fali].join('\n')); process.exit(1); }
