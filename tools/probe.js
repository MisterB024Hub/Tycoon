// misst, wie stark der Lauf-Ertrag auf den Staub-Multiplikator reagiert
const C = require('../js/core.js');
function run(dust, minutes, tal) {
  const s = C.newState(); s.dust = dust; s.tal = tal || {};
  for (let t = 0; t < minutes * 60; t++) {
    if (t < 60) for (let k = 0; k < 4; k++) C.click(s);
    C.tick(s, 1);
    if (t % 5 === 0) {
      for (let k = 0; k < 60; k++) {
        const inc = C.income(s); let best = null;
        for (let i = 0; i < 10; i++) { if (i > 0 && s.b[i-1] === 0) break;
          for (const n of [1, C.nextMilestone(s.b[i]) - s.b[i]]) { if (n > 30) continue; const c = C.cost(s, i, n); s.b[i] += n; const d = C.income(s) - inc; s.b[i] -= n; if (d > 0 && (!best || c/d < best.sc)) best = { sc: c/d, f: () => C.buy(s, i, n), c }; } }
        for (const u of C.visibleUpgrades(s, 8)) { if (u.type==='click') continue; s.up[u.id] = 1; const d = C.income(s) - inc; delete s.up[u.id]; if (d > 0 && (!best || u.cost/d < best.sc)) best = { sc: u.cost/d, f: () => C.buyUpgrade(s, u.id), c: u.cost }; }
        if (!best || best.c > s.cr) break; best.f();
      }
      C.checkAchievements(s);
    }
  }
  return s;
}
const mins = +(process.argv[2] || 15);
let prev = null;
for (const d of [10, 100, 1e3, 1e4, 1e5, 1e6, 1e8, 1e10]) {
  const s = run(d, mins, process.argv[3] ? JSON.parse(process.argv[3]) : {});
  const le = Math.log10(s.runEarn);
  console.log('Staub', C.fmt(d), 'Lauf-Credits', C.fmt(s.runEarn), 'Gebäude', s.b.join(','), 'Ups', Object.keys(s.up).length, prev ? 'Steigung a~ ' + ((le - prev) / (Math.log10(1 + 0.1 * d) - Math.log10(1 + 0.1 * pd))).toFixed(2) : '');
  prev = le; var pd = d;
}
