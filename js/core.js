// Sternenschmiede – Spiellogik (läuft im Browser und in Node für die Balancing-Simulation)
const Core = (function () {
  'use strict';

  const VERSION = 1;                                   // Version des Spielstand-Formats – nicht erhöhen
  // Spielversion für die Anzeige: bei jedem Commit um 1 erhöhen, passend zu CHANGELOG.md
  const SPIELVERSION = { nr: 15, datum: '16.12.2026' };
  const TIER = { c0: 15, cm: 15, p0: 0.5, pm: 6 };
  const BAL = { bUpBase: 2, bUpStep: 2, gUpBase: 1e4, gUpStep: 100, dustDiv: 1e9, dustExp: 0.22, dustK: 1.5, dustBonus: 0.1, glanzMul: 1.25, glanzScale: 2 };
  if (typeof process !== 'undefined' && process.env && process.env.BAL) Object.assign(BAL, JSON.parse(process.env.BAL));
  const SUFFIX = ['', 'Tsd.', 'Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadr.', 'Quadrd.', 'Quint.', 'Quintd.', 'Sext.', 'Sextd.', 'Sept.', 'Septd.', 'Okt.', 'Oktd.', 'Non.', 'Nond.', 'Dez.', 'Dezd.'];

  // ---------- Gebäude ----------
  const BUILDINGS = [
    { id: 'drohne',    name: 'Schürfdrohne',      desc: 'Kratzt Erz von kleinen Gesteinsbrocken.',      growth: 1.09 },
    { id: 'bohrer',    name: 'Asteroidenbohrer',  desc: 'Bohrt sich tief in eisenreiche Asteroiden.',   growth: 1.10 },
    { id: 'raffinerie',name: 'Erzraffinerie',     desc: 'Schmilzt Roherz zu reinem Metall.',            growth: 1.11 },
    { id: 'frachter',  name: 'Frachtschiff',      desc: 'Bringt Metall zu zahlenden Kolonien.',         growth: 1.11 },
    { id: 'schmelze',  name: 'Orbitalschmelze',   desc: 'Riesige Öfen im Orbit eines Gasriesen.',       growth: 1.12 },
    { id: 'mondbasis', name: 'Mondbasis',         desc: 'Eine ganze Stadt, die nur für dich schürft.',  growth: 1.12 },
    { id: 'ring',      name: 'Ringwerft',         desc: 'Baut Schiffe direkt im Planetenring.',         growth: 1.13 },
    { id: 'dyson',     name: 'Dyson-Kollektor',   desc: 'Fängt die Energie eines ganzen Sterns ein.',   growth: 1.13 },
    { id: 'schmiede',  name: 'Sternenschmiede',   desc: 'Formt Materie aus reinem Sternenlicht.',       growth: 1.14 },
    { id: 'anker',     name: 'Raumzeit-Anker',    desc: 'Erntet Ressourcen aus Paralleluniversen.',     growth: 1.14 },
  ];
  BUILDINGS.forEach((b, i) => { b.cost = TIER.c0 * Math.pow(TIER.cm, i); b.prod = TIER.p0 * Math.pow(TIER.pm, i); });

  // Meilensteine pro Gebäude: jeder verdoppelt (oder mehr, mit Talent) den Ertrag
  const MS_FIXED = [10, 25, 50, 75, 100];
  function milestonesReached(c) {
    let n = 0;
    for (const m of MS_FIXED) if (c >= m) n++;
    if (c >= 150) n += Math.floor((c - 100) / 50);
    return n;
  }
  function nextMilestone(c) {
    for (const m of MS_FIXED) if (c < m) return m;
    return 100 + (Math.floor((c - 100) / 50) + 1) * 50;
  }
  function prevMilestone(c) {
    let p = 0;
    for (const m of MS_FIXED) if (c >= m) p = m;
    if (c >= 150) p = 100 + Math.floor((c - 100) / 50) * 50;
    return p;
  }
  // Flotten-Meilenstein: alle Gebäude mindestens X → ×3 auf alles
  const FLEET = [10, 25, 50, 100, 150, 200];

  // ---------- Upgrades (einmalig, mit Credits) ----------
  const UPGRADES = [];
  const UP_PREFIX = ['Verstärkte', 'Optimierte', 'Automatisierte', 'Quanten', 'Hyper', 'Plasma', 'Gravitations', 'Singuläre', 'Ewige', 'Absolute'];
  BUILDINGS.forEach((b, i) => {
    for (let j = 0; ; j++) {
      const c = b.cost * Math.pow(10, BAL.bUpBase + BAL.bUpStep * j);
      if (c > 1e300) break;
      const pre = UP_PREFIX[j % UP_PREFIX.length];
      const tier = Math.floor(j / UP_PREFIX.length);
      UPGRADES.push({
        id: `b${i}_${j}`, type: 'building', target: i, mult: 3, cost: c,
        need: j < 4 ? [10, 25, 50, 100][j] : 100,
        name: (j < 3 ? `${pre} ${b.name}` : `${pre}-${b.name}`) + (tier ? ' ' + roman(tier + 1) : ''),
      });
    }
  });
  for (let j = 0; ; j++) {
    const c = BAL.gUpBase * Math.pow(BAL.gUpStep, j);
    if (c > 1e300) break;
    UPGRADES.push({ id: `g${j}`, type: 'global', mult: 2, cost: c, name: `Logistiknetz ${roman(j + 1)}` });
  }
  for (let j = 0; j < 8; j++) {
    UPGRADES.push({ id: `c${j}`, type: 'click', pct: 0.02, cost: 100 * Math.pow(50, j), name: `Präzisionslaser ${roman(j + 1)}` });
  }
  UPGRADES.sort((a, b) => a.cost - b.cost);
  const UPG_BY_ID = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

  function roman(n) {
    const r = [['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]];
    let s = '';
    for (const [k, v] of r) while (n >= v) { s += k; n -= v; }
    return s;
  }

  // ---------- Talente (mit Sternenstaub, bleiben bei Prestige) ----------
  const TALENTS = [
    { id: 'glanz',     name: 'Sternenglanz',       desc: lv => BAL.glanzMul ? `×${fmtPlain(Math.pow(BAL.glanzMul, lv))} Ertrag auf alles` : `+${lv * 50}% Ertrag auf alles`, base: 1, scale: BAL.glanzScale, max: 999 },
    { id: 'kapital',   name: 'Startkapital',       desc: lv => `Starte jeden Lauf mit ${fmtPlain(startCredits(lv))} Credits`, base: 2, scale: 2.2, max: 10 },
    { id: 'effizienz', name: 'Bauplan-Effizienz',  desc: lv => `Gebäude ${lv * 4}% günstiger`, base: 3, scale: 1.9, max: 10 },
    { id: 'meilen',    name: 'Meilenstein-Fokus',  desc: lv => `Meilensteine ×${(2 + lv * 0.1).toFixed(1).replace('.', ',')} statt ×2`, base: 5, scale: 2.5, max: 5 },
    { id: 'autobau',   name: 'Bau-Automatik',      desc: lv => lv ? 'Kauft automatisch das beste Gebäude' : 'Automatisches Kaufen von Gebäuden', base: 4, scale: 1, max: 1 },
    { id: 'autoupg',   name: 'Upgrade-Automatik',  desc: lv => lv ? 'Kauft automatisch bezahlbare Upgrades' : 'Automatisches Kaufen von Upgrades', base: 8, scale: 1, max: 1 },
    { id: 'offline',   name: 'Nachtschicht',       desc: lv => `Offline-Ertrag ${50 + lv * 10}% (max. ${8 + lv * 2} h)`, base: 2, scale: 1.8, max: 5 },
    { id: 'staub',     name: 'Staubverdichtung',   desc: lv => `+${lv * 10}% Sternenstaub pro Prestige`, base: 6, scale: 2, max: 10 },
    { id: 'klick',     name: 'Handarbeit',         desc: lv => `Klicks bringen +${lv * 5}% des Ertrags pro Sekunde`, base: 1, scale: 1.7, max: 10 },
  ];
  const TAL_BY_ID = Object.fromEntries(TALENTS.map(t => [t.id, t]));
  function talentCost(t, lv) { return Math.ceil(t.base * Math.pow(t.scale, lv)); }
  function startCredits(lv) { return lv ? 100 * Math.pow(12, lv) : 20; }

  // ---------- Prestige ----------
  // Staub hängt von den in diesem Lauf verdienten Credits ab und wird aufaddiert
  function dustFromEarnings(e) { return e <= 0 ? 0 : BAL.dustK * Math.pow(e / BAL.dustDiv, BAL.dustExp); }
  const DUST_BONUS = BAL.dustBonus; // Bonus pro Staub (auch ausgegebener Staub zählt)

  // ---------- Erfolge ----------
  const ACHIEVEMENTS = [];
  BUILDINGS.forEach((b, i) => {
    for (const n of [1, 25, 100, 250]) {
      ACHIEVEMENTS.push({ id: `a_b${i}_${n}`, name: n === 1 ? `Neu: ${b.name}` : `${n}× ${b.name}`, desc: '', check: s => s.b[i] >= n });
    }
  });
  [1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e30, 1e36].forEach((v, k) => {
    ACHIEVEMENTS.push({ id: `a_e${k}`, name: `Vermögen ${k + 1}`, desc: `Verdiene insgesamt ${fmtPlain(v)} Credits`, check: s => s.allEarn >= v });
  });
  [100, 1000, 10000].forEach(v => ACHIEVEMENTS.push({ id: `a_c${v}`, name: `Fleißige Hände ${v}`, desc: `Klicke ${v}-mal auf den Asteroiden`, check: s => s.stats.clicks >= v }));
  [1, 5, 10, 25, 50].forEach(v => ACHIEVEMENTS.push({ id: `a_p${v}`, name: v === 1 ? 'Neue Galaxie' : `Galaxienwanderer ${v}`, desc: `Führe ${v} Prestige durch`, check: s => s.stats.prestiges >= v }));
  FLEET.slice(0, 6).forEach(v => ACHIEVEMENTS.push({ id: `a_f${v}`, name: `Flotte ${v}`, desc: `Besitze von jedem Gebäude mindestens ${v}`, check: s => Math.min(...s.b) >= v }));
  const ACH_BONUS = 0.02;

  // ---------- Asteroiden-Stufen ----------
  // Jeder komplett abgebaute Asteroid gibt +5% Ertrag bis zur nächsten Galaxie.
  const AST = { h0: 500, step: 10, bonus: 0.05, rare: 0.1 };   // rare = Chance auf einen seltenen Asteroiden
  const AST_TYPES = [
    { name: 'Gestein',   c: ['#8c6150', '#a87a66', '#6e4a3d'], ore: '#d9b8a3' },
    { name: 'Eisen',     c: ['#6f6a73', '#8b858f', '#55505a'], ore: '#e0956a' },
    { name: 'Eis',       c: ['#7fb3c4', '#a9d4e0', '#5f93a6'], ore: '#ffffff' },
    { name: 'Kupfer',    c: ['#a5572f', '#c4724a', '#7d3d1f'], ore: '#62e3d8' },
    { name: 'Kristall',  c: ['#6a4f9a', '#8d6fc2', '#4f3878'], ore: '#e9a7ff' },
    { name: 'Gold',      c: ['#9a7420', '#c49a35', '#77580f'], ore: '#ffd166' },
    { name: 'Plasma',    c: ['#a8335f', '#d14f7f', '#7d2245'], ore: '#ffd1e3' },
    { name: 'Dunkle Materie', c: ['#2b2438', '#3e3450', '#1c1726'], ore: '#62e3d8' },
  ];
  // Seltene Asteroiden: doppelter Asteroiden-Bonus
  const AST_RARE = [
    { name: 'Goldader',       c: ['#b08a2a', '#e0b84a', '#7d5e12'], ore: '#fff3c4', rare: true },
    { name: 'Kristall-Riese', c: ['#5a7ac2', '#8fb0f0', '#3b558f'], ore: '#ffffff', rare: true },
  ];
  // Ist der Asteroid dieser Stufe selten? Fest pro Spielstand, Lauf und Stufe (neu laden würfelt nicht neu)
  function rareAst(s, level) {
    if (!level) return false;
    let h = (s.seed ^ Math.imul(s.stats.prestiges + 1, 2654435761) ^ Math.imul(level, 40503)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296 < AST.rare;
  }
  function asteroid(s) {
    const e = s.runEarn, g = galaxy(s), step = g.astStep || AST.step;
    const level = e < AST.h0 ? 0 : Math.floor(Math.log10(e / AST.h0) / Math.log10(step)) + 1;
    const prev = level ? AST.h0 * Math.pow(step, level - 1) : 0;
    const next = AST.h0 * Math.pow(step, level);
    const bonus = g.astBonus || AST.bonus, rare = rareAst(s, level);
    let rareDone = 0;
    for (let k = 1; k < level; k++) if (rareAst(s, k)) rareDone++;
    // total = gesamter Asteroiden-Bonus dieses Laufs (seltene zählen doppelt)
    return { level, bonus, rare, rareDone, total: bonus * (level + rareDone), frac: Math.max(0, Math.min(1, (e - prev) / (next - prev))), next, type: rare ? AST_RARE[level % AST_RARE.length] : AST_TYPES[level % AST_TYPES.length], round: Math.floor(level / AST_TYPES.length) };
  }

  // ---------- Kometen ----------
  // Ein Komet bringt zufällig sofort Credits (credits Sekunden Ertrag) oder einen Schub (×boost für boostSec).
  // Fängt ihn die Station allein ein (niemand klickt), gibt es idleShare der Belohnung.
  const COMET = { credits: 60, boost: 2, boostSec: 30, idleShare: 0.25, minSec: 180, maxSec: 360 };
  function catchComet(s, kind, share) {
    share = share || 1;
    s.stats.comets++;
    if (kind === 'boost') {
      const sec = COMET.boostSec * share;
      s.boostEnd = Math.max(s.boostEnd, s.stats.playTime) + sec;
      return { kind, sec };
    }
    const v = income(s) * COMET.credits * share;
    earn(s, v);
    return { kind: 'credits', v };
  }
  function boostLeft(s) { return Math.max(0, s.boostEnd - s.stats.playTime); }

  // ---------- Galaxie-Typen ----------
  // Nach jedem Prestige wählt man aus 3 zufälligen Galaxien. Jede hat einen Vor- und einen Nachteil.
  // Faktoren: inc = Ertrag, click = Klickwert, cost = Gebäudepreise, dust = Sternenstaub,
  // offline = Offline-Ertrag und -Zeit, ms = Meilenstein-Faktor, astStep/astBonus = Asteroiden,
  // maxTier = Zahl der kaufbaren Gebäude. need = ab dem wievielten Prestige die Galaxie angeboten wird.
  // c = Nebelfarben der Szene, dot = Farbe auf der Galaxie-Karte
  const GALAXIES = [
    { id: 'normal',   name: 'Heimatgalaxie', rule: 'Keine Besonderheiten', need: Infinity, c: ['#5a2a4d', '#1d4a52'], dot: '#a8959f' },
    { id: 'erz',      name: 'Erzreich',      rule: 'Klicks ×5, aber Gebäude −20 % Ertrag', need: 1, click: 5, inc: 0.8, c: ['#6b3a1c', '#4a2a12'], dot: '#e0956a' },
    { id: 'still',    name: 'Stille Weiten', rule: 'Offline-Ertrag ×1,5 (max. 100 %) und 50 % längere Offline-Zeit, aber Klicks −50 %', need: 1, offline: 1.5, click: 0.5, c: ['#1d3a6a', '#12304a'], dot: '#62e3d8' },
    { id: 'jung',     name: 'Junge Galaxie', rule: 'Gebäude 50 % günstiger, aber −10 % Sternenstaub', need: 1, cost: 0.5, dust: 0.9, c: ['#2a5a3a', '#1d4a3a'], dot: '#7bd88f' },
    { id: 'truemmer', name: 'Trümmerfeld',   rule: 'Asteroiden geben +10 % statt +5 %, halten aber doppelt so viel Erz', need: 1, astBonus: 0.1, astStep: 20, c: ['#4a4038', '#2e2a24'], dot: '#d9b8a3' },
    { id: 'sturm',    name: 'Sturmnebel',    rule: 'Ertrag ×0,6, dafür Sternenstaub ×1,6', need: 5, inc: 0.6, dust: 1.6, c: ['#5a1d3a', '#3a1d5a'], dot: '#ff6b8b' },
    { id: 'kristall', name: 'Kristallnebel', rule: 'Meilensteine ×2,1 statt ×2, aber nur die ersten 6 Gebäude', need: 10, ms: 1.05, maxTier: 6, c: ['#4a2a7a', '#2a3a7a'], dot: '#e9a7ff' },
  ];
  const GAL_BY_ID = Object.fromEntries(GALAXIES.map(g => [g.id, g]));
  function galaxy(s) { return GAL_BY_ID[s.galaxy] || GALAXIES[0]; }
  function maxTier(s) { return galaxy(s).maxTier || BUILDINGS.length; }
  // die 3 Galaxien, die beim nächsten Prestige zur Wahl stehen (fest pro Prestige, kein Neu-Würfeln)
  function galaxyOffers(s) {
    const pool = GALAXIES.filter(g => g.need <= s.stats.prestiges + 1);
    let x = (s.seed + s.stats.prestiges * 7919) % 2147483647 || 1;
    const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
    for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    return pool.slice(0, 3).map(g => g.id);
  }
  const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

  // ---------- Zustand ----------
  function newState() {
    return {
      v: VERSION,
      cr: 20,             // Credits
      runEarn: 0,         // in diesem Lauf verdient
      allEarn: 0,         // insgesamt verdient
      b: BUILDINGS.map(() => 0),
      up: {},             // gekaufte Upgrades
      dust: 0,            // Staub insgesamt erhalten
      dustSpent: 0,
      tal: {},            // Talentstufen
      ach: {},            // freigeschaltete Erfolge
      auto: { bau: true, upg: true },
      stats: { clicks: 0, prestiges: 0, playTime: 0, runTime: 0, bestRun: 0, fastest: 0, clickEarn: 0, comets: 0 },
      last: Date.now(),
      opt: { buy: 1, notation: 'de' },
      boostEnd: 0,        // Kometen-Schub gilt bis zu dieser Spielzeit (s)
      galaxy: 'normal',   // Galaxie-Typ dieses Laufs
      galHist: [],        // Galaxie-Typen der letzten Läufe (für die Karte)
      seed: Math.floor(Math.random() * 2e9) + 1,   // für die Galaxie-Angebote
    };
  }

  function lv(s, id) { return s.tal[id] || 0; }

  // ---------- Multiplikatoren ----------
  function msFactor(s) { return (2 + 0.1 * lv(s, 'meilen')) * (galaxy(s).ms || 1); }
  function costMult(s) { return (1 - 0.04 * lv(s, 'effizienz')) * (galaxy(s).cost || 1); }

  function fleetLevel(s) {
    const m = Math.min(...s.b.slice(0, maxTier(s)));   // nur Gebäude, die es in dieser Galaxie gibt
    let n = 0;
    for (const f of FLEET) if (m >= f) n++;
    return n;
  }

  // alle Upgrade-Multiplikatoren in einem Durchlauf
  function upMults(s) {
    const r = { g: 1, b: BUILDINGS.map(() => 1), c: 0 };
    for (const id in s.up) {
      const u = UPG_BY_ID[id];
      if (!u) continue;
      if (u.type === 'global') r.g *= u.mult;
      else if (u.type === 'building') r.b[u.target] *= u.mult;
      else if (u.type === 'click') r.c += u.pct;
    }
    return r;
  }

  function globalMult(s, um) {
    um = um || upMults(s);
    let m = 1 + DUST_BONUS * s.dust;
    m *= BAL.glanzMul ? Math.pow(BAL.glanzMul, lv(s, 'glanz')) : 1 + 0.5 * lv(s, 'glanz');
    m *= 1 + ACH_BONUS * Object.keys(s.ach).length;
    m *= Math.pow(2, fleetLevel(s));
    m *= 1 + asteroid(s).total;
    if (s.boostEnd > s.stats.playTime) m *= COMET.boost;    // Kometen-Schub
    m *= galaxy(s).inc || 1;
    return m * um.g;
  }

  function buildingMult(s, i, um) {
    um = um || upMults(s);
    return Math.pow(msFactor(s), milestonesReached(s.b[i])) * um.b[i];
  }

  // Ertrag pro Sekunde eines Gebäudetyps (gesamt)
  function buildingIncome(s, i, gm, um) {
    um = um || upMults(s);
    return s.b[i] * BUILDINGS[i].prod * buildingMult(s, i, um) * (gm === undefined ? globalMult(s, um) : gm);
  }

  function income(s) {
    const um = upMults(s), gm = globalMult(s, um);
    let t = 0;
    for (let i = 0; i < BUILDINGS.length; i++) t += s.b[i] * BUILDINGS[i].prod * buildingMult(s, i, um) * gm;
    return t;
  }

  function clickPct(s) { return upMults(s).c + 0.05 * lv(s, 'klick'); }
  function clickValue(s) { return (1 + 0.1 * s.b[0] + income(s) * clickPct(s)) * (galaxy(s).click || 1); }

  // ---------- Kosten ----------
  function cost(s, i, n) {
    const b = BUILDINGS[i], r = b.growth, k = s.b[i];
    return b.cost * costMult(s) * Math.pow(r, k) * (Math.pow(r, n) - 1) / (r - 1);
  }
  function maxBuy(s, i, credits) {
    const b = BUILDINGS[i], r = b.growth, k = s.b[i];
    const c0 = b.cost * costMult(s) * Math.pow(r, k);
    if (credits < c0) return 0;
    let n = Math.floor(Math.log(credits * (r - 1) / c0 + 1) / Math.log(r));
    while (n > 0 && cost(s, i, n) > credits) n--;
    return n;
  }
  // Menge je nach Kaufmodus (1, 10, 100, 'next' = nächster Meilenstein, 'max')
  function buyAmount(s, i, mode) {
    if (mode === 'max') return Math.max(1, maxBuy(s, i, s.cr));
    if (mode === 'next') return nextMilestone(s.b[i]) - s.b[i];
    return mode;
  }

  // ---------- Aktionen ----------
  function buy(s, i, n) {
    if (n <= 0 || i >= maxTier(s)) return false;
    const c = cost(s, i, n);
    if (c > s.cr) return false;
    s.cr -= c;
    s.b[i] += n;
    return true;
  }

  function upgradeAvailable(s, u) {
    if (s.up[u.id]) return false;
    if (u.type === 'building') return s.b[u.target] >= u.need;
    return true;
  }
  function buyUpgrade(s, id) {
    const u = UPG_BY_ID[id];
    if (!u || !upgradeAvailable(s, u) || s.cr < u.cost) return false;
    s.cr -= u.cost;
    s.up[id] = 1;
    return true;
  }
  // die nächsten sinnvollen Upgrades (sichtbar, nach Preis)
  function visibleUpgrades(s, n) {
    const out = [];
    for (const u of UPGRADES) {
      if (s.up[u.id]) continue;
      if (u.type === 'building' && s.b[u.target] < u.need) continue;
      out.push(u);
      if (out.length >= n) break;
    }
    return out;
  }

  function click(s) {
    const v = clickValue(s);
    earn(s, v);
    s.stats.clicks++;
    s.stats.clickEarn += v;
    return v;
  }

  function earn(s, v) { s.cr += v; s.runEarn += v; s.allEarn += v; }

  function buyTalent(s, id) {
    const t = TAL_BY_ID[id], l = lv(s, id);
    if (!t || l >= t.max) return false;
    const c = talentCost(t, l);
    if (s.dust - s.dustSpent < c) return false;
    s.dustSpent += c;
    s.tal[id] = l + 1;
    if (id === 'kapital' && s.runEarn === 0) s.cr = Math.max(s.cr, startCredits(l + 1));
    return true;
  }

  // ---------- Prestige ----------
  function dustMult(s) { return (1 + 0.1 * lv(s, 'staub')) * (galaxy(s).dust || 1); }
  function dustGain(s) { return Math.floor(dustFromEarnings(s.runEarn) * dustMult(s)); }
  // Credits (in diesem Lauf), die für den nächsten Staub nötig sind
  function earnForNextDust(s) {
    const target = (dustGain(s) + 1) / dustMult(s);
    return BAL.dustDiv * Math.pow(target / BAL.dustK, 1 / BAL.dustExp);
  }

  // choice = gewählte Galaxie aus galaxyOffers; ohne gültige Wahl geht es in eine Heimatgalaxie
  function prestige(s, choice) {
    const g = dustGain(s);
    if (g <= 0) return 0;
    const offers = galaxyOffers(s);
    s.galHist.push(s.galaxy);
    if (s.galHist.length > 60) s.galHist.splice(0, s.galHist.length - 60);
    s.galaxy = offers.includes(choice) ? choice : 'normal';
    s.dust += g;
    s.stats.prestiges++;
    if (s.runEarn > s.stats.bestRun) s.stats.bestRun = s.runEarn;
    if (!s.stats.fastest || s.stats.runTime < s.stats.fastest) s.stats.fastest = s.stats.runTime;
    s.cr = startCredits(lv(s, 'kapital'));
    s.runEarn = 0;
    s.b = BUILDINGS.map(() => 0);
    s.up = {};
    s.stats.runTime = 0;
    return g;
  }

  // ---------- Automatik ----------
  // Bewertet, welches Gebäude sich am schnellsten bezahlt macht
  function bestBuilding(s) {
    const um = upMults(s), gm = globalMult(s, um);
    let best = -1, bestScore = Infinity, bestN = 1;
    for (let i = 0; i < maxTier(s); i++) {
      if (i > 0 && s.b[i - 1] === 0 && s.b[i] === 0) break; // nur freigeschaltete
      const nm = nextMilestone(s.b[i]);
      const opts = [1];
      if (nm - s.b[i] <= 25) opts.push(nm - s.b[i]);
      for (const n of opts) {
        const before = buildingIncome(s, i, gm, um);
        s.b[i] += n;
        const after = buildingIncome(s, i, gm, um);
        s.b[i] -= n;
        const d = after - before;
        if (d <= 0) continue;
        const c = cost(s, i, n);
        const score = c / d;
        if (score < bestScore) { bestScore = score; best = i; bestN = n; }
      }
    }
    return { i: best, n: bestN, score: bestScore };
  }

  function automate(s) {
    if (lv(s, 'autoupg') && s.auto.upg) {
      for (const u of visibleUpgrades(s, 6)) if (u.cost <= s.cr) buyUpgrade(s, u.id);
    }
    if (lv(s, 'autobau') && s.auto.bau) {
      for (let k = 0; k < 20; k++) {
        const b = bestBuilding(s);
        if (b.i < 0 || !buy(s, b.i, b.n)) {
          if (s.b[0] === 0 && buy(s, 0, 1)) continue;
          break;
        }
      }
    }
  }

  // ---------- Zeit ----------
  let autoAcc = 0;
  function tick(s, dt) {
    const inc = income(s);
    earn(s, inc * dt);
    s.stats.playTime += dt;
    s.stats.runTime += dt;
    autoAcc += dt;
    if (autoAcc >= 0.5) { autoAcc = 0; automate(s); }
    return inc;
  }

  function offlineEff(s) { return Math.min(1, (0.5 + 0.1 * lv(s, 'offline')) * (galaxy(s).offline || 1)); }
  function offlineCap(s) { return (8 + 2 * lv(s, 'offline')) * 3600 * (galaxy(s).offline || 1); }
  function applyOffline(s, seconds) {
    const t = Math.min(seconds, offlineCap(s));
    if (t < 30) return null;
    const v = income(s) * t * offlineEff(s);
    earn(s, v);
    s.stats.playTime += t;
    s.stats.runTime += t;
    return { seconds: t, gained: v };
  }

  function checkAchievements(s) {
    const fresh = [];
    for (const a of ACHIEVEMENTS) if (!s.ach[a.id] && a.check(s)) { s.ach[a.id] = 1; fresh.push(a); }
    return fresh;
  }

  // ---------- Speichern ----------
  function serialize(s) { s.last = Date.now(); return JSON.stringify(s); }
  function deserialize(str) {
    const d = JSON.parse(str);
    const s = newState();
    if (!d || typeof d !== 'object') return s;
    for (const k of Object.keys(s)) if (d[k] !== undefined) s[k] = d[k];
    s.stats = Object.assign(newState().stats, d.stats || {});
    s.opt = Object.assign(newState().opt, d.opt || {});
    s.auto = Object.assign(newState().auto, d.auto || {});
    s.b = BUILDINGS.map((_, i) => Math.max(0, Math.floor(+((d.b || [])[i]) || 0)));
    for (const k of ['cr', 'runEarn', 'allEarn', 'dust', 'dustSpent', 'boostEnd']) if (!isFinite(s[k])) s[k] = 0;
    if (!GAL_BY_ID[s.galaxy]) s.galaxy = 'normal';
    if (!Array.isArray(s.galHist)) s.galHist = [];
    s.galHist = s.galHist.filter(id => GAL_BY_ID[id]);
    if (!(s.seed > 0)) s.seed = newState().seed;
    return s;
  }

  // ---------- Zahlenformat (deutsch) ----------
  function fmt(n, notation) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n, notation);
    if (n < 1000) {
      if (n % 1 === 0 || n >= 100) return Math.floor(n).toLocaleString('de-DE');
      return (+n.toFixed(n < 10 ? 2 : 1)).toLocaleString('de-DE');
    }
    const e = Math.floor(Math.log10(n));
    if (notation === 'sci') {
      const m = n / Math.pow(10, e);
      return m.toFixed(2).replace('.', ',') + 'e' + e;
    }
    const g = Math.floor(e / 3);
    const v = n / Math.pow(1000, g);
    return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', ',') + ' ' + suffix(g);
  }
  // nach den deutschen Namen: aa, bb … zz, dann aaa, bbb … zzz usw. (jeweils ×1000)
  function suffix(g) {
    if (g < SUFFIX.length) return SUFFIX[g];
    const k = g - SUFFIX.length;
    return 'abcdefghijklmnopqrstuvwxyz'[k % 26].repeat(2 + Math.floor(k / 26));
  }
  function fmtPlain(n) { return fmt(n, 'de'); }
  function fmtTime(sec) {
    if (!isFinite(sec)) return '–';
    sec = Math.max(0, Math.round(sec));
    const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60;
    if (d) return `${d} T ${h} h`;
    if (h) return `${h} h ${m} min`;
    if (m) return `${m}:${String(x).padStart(2, '0')} min`;
    return `${x} s`;
  }

  return {
    VERSION, SPIELVERSION, BAL, TIER, AST, AST_TYPES, asteroid, rareAst, AST_RARE, COMET, catchComet, boostLeft, GALAXIES, GAL_BY_ID, galaxy, galaxyOffers, maxTier, BUILDINGS, UPGRADES, UPG_BY_ID, TALENTS, TAL_BY_ID, ACHIEVEMENTS, ACH_BY_ID, FLEET, DUST_BONUS, ACH_BONUS,
    newState, lv, income, buildingIncome, buildingMult, globalMult, msFactor, fleetLevel,
    milestonesReached, nextMilestone, prevMilestone, cost, maxBuy, buyAmount, buy, buyUpgrade, upgradeAvailable, visibleUpgrades,
    click, clickValue, buyTalent, talentCost, dustGain, earnForNextDust, upMults, prestige, bestBuilding, automate,
    tick, applyOffline, offlineEff, offlineCap, checkAchievements, serialize, deserialize, fmt, fmtTime, startCredits,
  };
})();
if (typeof module !== 'undefined') module.exports = Core;
