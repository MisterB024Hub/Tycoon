// Balancing-Simulation: spielt einen Spieler durch und misst das Tempo
const C = require('../js/core.js');
const CHECK = +(process.argv[2] || 5);      // Spieler schaut alle X Sekunden rein
const HOURS = +(process.argv[3] || 30);
const PF = +(process.argv[4] || 1);
const s = C.newState();
s.seed = 12345;                              // feste Angebote, damit Läufe vergleichbar sind
// Galaxie-Wahl: GAL=zufall (Standard), GAL=aus (immer Heimatgalaxie wie früher) oder GAL=<id> (immer diese)
const GAL = process.env.GAL || 'zufall';
// Galaxie-Werte zum Ausprobieren überschreiben, z. B. TUNE='{"kristall":{"ms":1.1}}'
if (process.env.TUNE) for (const [id, o] of Object.entries(JSON.parse(process.env.TUNE))) Object.assign(C.GAL_BY_ID[id], o);
let rnd = 777;
const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
const TAL_PRIO = ['glanz', 'autobau', 'kapital', 'klick', 'effizienz', 'autoupg', 'meilen', 'staub', 'glanz', 'offline'];

function bestAction(s) {
  const inc = C.income(s);
  let best = null;
  const consider = (score, act) => { if (!best || score < best.score) best = { score, act }; };
  // Gebäude
  for (let i = 0; i < C.BUILDINGS.length; i++) {
    if (i >= C.maxTier(s) || (i > 0 && s.b[i - 1] === 0)) break;
    const nm = C.nextMilestone(s.b[i]);
    for (const n of [1, nm - s.b[i]]) {
      if (n > 30) continue;
      const c = C.cost(s, i, n);
      s.b[i] += n; const after = C.income(s); s.b[i] -= n;
      const d = after - inc;
      if (d > 0) consider(c / d + Math.max(0, c - s.cr) / Math.max(inc, 1e-9), { t: 'b', i, n, c });
    }
  }
  for (const u of C.visibleUpgrades(s, 8)) {
    let d;
    s.up[u.id] = 1;
    d = C.income(s) - inc;
    delete s.up[u.id];
    if (u.type === 'click') d = inc * 0.02 * (CHECK <= 5 ? 0.3 : 0);
    if (d > 0) consider(u.cost / d + Math.max(0, u.cost - s.cr) / Math.max(inc, 1e-9), { t: 'u', id: u.id, c: u.cost });
  }
  return best;
}

// Kometen: aktiver Spieler (alle ≤ 5 s) klickt jeden an, sonst fängt die Station ihn mit einem Viertel ein.
// KOMET=aus schaltet sie ab.
const KOMET = process.env.KOMET !== 'aus';
let nextComet = C.COMET.minSec + rand() * (C.COMET.maxSec - C.COMET.minSec);
let t = 0, lastEvent = 0, runStart = 0, maxGap = 0, gaps = [], events = 0;
const runs = [];
const END = HOURS * 3600;
while (t < END) {
  if (t < 120 && CHECK <= 5) { for (let k = 0; k < 4; k++) C.click(s); }
  C.tick(s, 1);
  t++;
  if (KOMET && t >= nextComet) {
    C.catchComet(s, rand() < 0.5 ? 'credits' : 'boost', CHECK <= 5 ? 1 : C.COMET.idleShare);
    nextComet = t + C.COMET.minSec + rand() * (C.COMET.maxSec - C.COMET.minSec);
  }
  if (t % CHECK === 0) {
    let bought = 0;
    for (let k = 0; k < 50; k++) {
      const a = bestAction(s);
      if (!a || a.act.c > s.cr) break;
      if (a.act.t === 'b') C.buy(s, a.act.i, a.act.n); else C.buyUpgrade(s, a.act.id);
      bought++;
    }
    if (s.cr >= 15 && s.b[0] === 0) { C.buy(s, 0, 1); bought++; }
    C.checkAchievements(s);
    if (bought) { const g = t - lastEvent; gaps.push(g); if (g > maxGap) maxGap = g; lastEvent = t; events += bought; }
    // Prestige-Entscheidung
    const gain = C.dustGain(s), rt = t - runStart;
    if (gain > 0 && (gain >= Math.max(3, s.dust * PF) || (rt > 1800 && gain >= s.dust * 0.25))) {
      const g90 = gaps.slice().sort((a, b) => a - b)[Math.floor(gaps.length * 0.9)] || 0;
      runs.push({ n: runs.length + 1, gal: s.galaxy, min: (rt / 60).toFixed(1), gain, dust: s.dust + gain, maxGap, g90, events, inc: C.fmt(C.income(s)), tiers: s.b.filter(x => x > 0).length, ups: Object.keys(s.up).length });
      const offers = C.galaxyOffers(s);
      C.prestige(s, GAL === 'zufall' ? offers[Math.floor(rand() * offers.length)] : offers[0]);
      if (GAL === 'aus') s.galaxy = 'normal';
      else if (GAL !== 'zufall') s.galaxy = GAL;
      // Talente kaufen
      let guard = 0;
      while (guard++ < 200) {
        let bought2 = false;
        for (const id of TAL_PRIO) { if (C.buyTalent(s, id)) { bought2 = true; break; } }
        if (!bought2) break;
      }
      runStart = t; lastEvent = t; maxGap = 0; gaps = []; events = 0;
    }
  }
}
console.table(runs);
const rt = t - runStart;
console.log('laufender Lauf', (rt / 60).toFixed(1), 'min, maxGap', maxGap, 'Gebäude', s.b.join(','), 'Einkommen', C.fmt(C.income(s)), 'Staub', s.dust, 'Talente', JSON.stringify(s.tal), 'Erfolge', Object.keys(s.ach).length);
