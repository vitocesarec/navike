// Izmišljene navike za testove. Ovamo ne stavljaj stvarne podatke.
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const H = [
  ['citanje', 'Čitanje', 'book-open', 1, '', 1, 'day'], ['istezanje', 'Istezanje', 'person-standing', 1, '', 1, 'day'], ['ustajanje', 'Ustajanje', 'alarm-clock', 1, '', 1, 'day'],
  ['voce', 'Voće', 'apple', 4, '', 1, 'day'], ['voda', 'Voda', 'droplet', 2000, 'mL', 250, 'day'], ['setnja', 'Šetnja', 'footprints', 3, '', 1, 'sum'], ['ekran', 'Ekran', 'tv', 5, 'h', .5, 'sum', 'limit']
];
module.exports = () => {
  const o = {}, t = new Date(), a = new Date(t); a.setDate(a.getDate() - 40);
  H.forEach(([id, name, icon, goal, unit, step, f, kind = 'build'], i) => {
    o['h_' + id] = {name, icon, color: i, kind, goal, unit, step, freq: {t: f, days: [0, 1, 2, 3, 4]}, time: 'any', area: '', start: ymd(a), archived: false, order: i};
    for (let k = 2; k < 40; k++) if ((k * 3 + i) % 4) { const d = new Date(t); d.setDate(d.getDate() - k); const s = ymd(d); (o[`l_${id}_${s.slice(0, 4)}`] ??= {h: id, d: {}}).d['m' + s.slice(5, 7) + s.slice(8)] = {v: f === 'sum' ? 1 : goal, s: '', n: ''}; }
  });
  return o;
};
