{
const C = Core;
const $ = id => document.getElementById(id);
const KEY = 'sternenschmiede-save-v1';
let S;
const f = n => C.fmt(n, S.opt.notation);
// Bonus-Anzeige: bis 999 % als Prozent, darüber als Faktor (×12,3)
const pct = p => p < 1000 ? '+' + f(p) + '%' : '×' + f(1 + p / 100);
const dustPct = d => pct(d * C.DUST_BONUS * 100);          // Bonus aus d Sternenstaub

// ---------- Speichern / Laden ----------
function save() { try { localStorage.setItem(KEY, C.serialize(S)); } catch (e) {} }
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { S = C.deserialize(raw); return true; }
  } catch (e) {}
  S = C.newState();
  return false;
}
function encode(s) { return btoa(unescape(encodeURIComponent(C.serialize(s)))); }
function decode(code) { return C.deserialize(decodeURIComponent(escape(atob(code.trim())))); }

// ---------- Icons ----------
const ICONS = [
  '<circle cx="20" cy="20" r="7" fill="#e0956a"/><path d="M6 20h7M27 20h7M20 6v7M20 27v7" stroke="#62e3d8" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M20 5 30 30H10Z" fill="#e0956a"/><path d="M20 30v6" stroke="#62e3d8" stroke-width="4" stroke-linecap="round"/><path d="M14 20h12" stroke="#7d3d1f" stroke-width="2"/>',
  '<rect x="8" y="16" width="24" height="17" rx="2" fill="#e0956a"/><rect x="24" y="7" width="5" height="10" fill="#a5572f"/><circle cx="20" cy="25" r="4" fill="#ffd166"/>',
  '<path d="M5 22 14 13h16l6 9-6 6H14Z" fill="#e0956a"/><circle cx="18" cy="20" r="2.5" fill="#62e3d8"/><circle cx="25" cy="20" r="2.5" fill="#62e3d8"/><path d="M5 22H1" stroke="#ffd166" stroke-width="3"/>',
  '<circle cx="20" cy="20" r="13" fill="none" stroke="#e0956a" stroke-width="5"/><circle cx="20" cy="20" r="5" fill="#ffd166"/>',
  '<path d="M6 30a14 14 0 0 1 28 0Z" fill="#e0956a"/><rect x="4" y="30" width="32" height="4" rx="2" fill="#a5572f"/><path d="M20 16V7" stroke="#62e3d8" stroke-width="2"/><circle cx="20" cy="6" r="2" fill="#62e3d8"/>',
  '<ellipse cx="20" cy="20" rx="16" ry="6" fill="none" stroke="#e0956a" stroke-width="3"/><path d="M14 20l6-8 6 8-6 4z" fill="#62e3d8"/>',
  '<circle cx="20" cy="20" r="7" fill="#ffd166"/><g fill="#e0956a"><rect x="17" y="1" width="6" height="8"/><rect x="17" y="31" width="6" height="8"/><rect x="1" y="17" width="8" height="6"/><rect x="31" y="17" width="8" height="6"/></g>',
  '<path d="M20 3l4.5 11.5L36 16l-9 7.5L30 36l-10-6.5L10 36l3-12.5L4 16l11.5-1.5Z" fill="#ffd166"/><circle cx="20" cy="20" r="4" fill="#e0956a"/>',
  '<path d="M10 5h20L20 20 30 35H10L20 20Z" fill="#62e3d8"/><path d="M10 5h20M10 35h20" stroke="#e0956a" stroke-width="3" stroke-linecap="round"/>',
];
const icon = i => `<svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[i]}</svg>`;

// ---------- Sterne ----------
{
  let h = '';
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 400, y = Math.random() * 330, r = Math.random() < .1 ? 1.4 : Math.random() * .8 + .3;
    h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(Math.random() * .6 + .25).toFixed(2)}"/>`;
  }
  $('stars').innerHTML = h;
}

// ---------- Toasts & Dialoge ----------
// Hinweise in der Kopfleiste: einer nach dem anderen, jeder mindestens 1,8 s, der letzte 4,2 s
const toastQ = [];
let toastCur = null, toastTimer = 0, toastAt = 0;
function toast(html) {
  toastQ.push(html);
  if (toastQ.length > 3) toastQ.shift();          // bei vielen gleichzeitig nur die neuesten
  if (!toastCur) return nextToast();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(nextToast, Math.max(0, toastAt + 1800 - performance.now()));
}
// Hinweis liegt über dem Schriftzug und reicht bis kurz vor die Zahlen bzw. den Speichern-Knopf in derselben Zeile
function placeToasts() {
  const box = $('toasts'), inn = box.parentElement.getBoundingClientRect(), b = document.querySelector('.brand').getBoundingClientRect();
  let right = inn.right - 12;
  for (const el of [document.querySelector('.res > div'), $('savebtn')]) {
    const r = el.getBoundingClientRect();
    if (r.top < b.bottom && r.left > b.left) right = Math.min(right, r.left - 12);
  }
  box.style.left = (b.left - inn.left) + 'px';
  box.style.top = (b.top - inn.top + b.height / 2 - box.offsetHeight / 2) + 'px';
  box.style.width = Math.min(620, right - b.left) + 'px';
}
function nextToast() {
  if (!toastQ.length) { $('toasts').innerHTML = ''; toastCur = null; return; }
  placeToasts();
  toastCur = document.createElement('div');
  toastCur.className = 'toast';
  toastCur.innerHTML = `<span>${toastQ.shift()}</span>`;
  $('toasts').replaceChildren(toastCur);
  toastAt = performance.now();
  toastTimer = setTimeout(nextToast, toastQ.length ? 1800 : 4200);
}
function esc(x) { return String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function dialog(title, text, buttons) {
  $('mcards').innerHTML = '';
  $('mtitle').textContent = title;
  $('mtext').textContent = text;
  const box = $('mbtns');
  box.innerHTML = '';
  buttons.forEach(b => {
    const el = document.createElement('button');
    el.className = 'btn' + (b.pri ? ' pri' : '');
    el.textContent = b.label;
    el.onclick = () => { $('modal').classList.remove('on'); b.run && b.run(); };
    box.appendChild(el);
  });
  $('modal').classList.add('on');
  box.lastChild.focus();
}
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') $('modal').classList.remove('on'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('modal').classList.remove('on'); });

// ---------- Tabs ----------
let tab = 'bau';
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  tab = b.dataset.tab;
  for (const x of $('tabs').querySelectorAll('button')) x.setAttribute('aria-selected', x === b);
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.id === 'p-' + tab);
  render(true);
});
function openTab(t) { $('tabs').querySelector(`[data-tab="${t}"]`).click(); }

// ---------- Gebäude ----------
const rows = [];
function buildRows() {
  $('blist').innerHTML = C.BUILDINGS.map((b, i) => `
    <div class="bld" id="bld${i}">
      <div class="ic">${icon(i)}</div>
      <div><div class="nm"><span class="n"></span><em class="c"></em></div><div class="inf"></div></div>
      <button class="buy" data-i="${i}"><small class="amt"></small><b class="cost"></b></button>
      <div class="ms"><span class="mst"></span><div class="bar"><i></i></div></div>
    </div>`).join('');
  C.BUILDINGS.forEach((b, i) => {
    const el = $('bld' + i);
    rows[i] = { el, n: el.querySelector('.n'), c: el.querySelector('.c'), inf: el.querySelector('.inf'), btn: el.querySelector('.buy'), amt: el.querySelector('.amt'), cost: el.querySelector('.cost'), mst: el.querySelector('.mst'), bar: el.querySelector('.ms i') };
  });
}
$('blist').addEventListener('click', e => {
  const b = e.target.closest('.buy');
  if (!b) return;
  const i = +b.dataset.i;
  const before = C.milestonesReached(S.b[i]);
  const n = C.buyAmount(S, i, S.opt.buy);
  if (C.buy(S, i, n)) {
    const after = C.milestonesReached(S.b[i]);
    if (after > before) toast(`<b>Meilenstein!</b> ${S.b[i]}× ${esc(C.BUILDINGS[i].name)} – Ertrag ×${String(C.msFactor(S)).replace('.', ',')}`);
    afterChange();
  }
});
function setMode(m) {
  S.opt.buy = m;
  for (const x of $('modes').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x.dataset.m) === String(m));
}
$('modes').addEventListener('click', e => {
  const b = e.target.closest('button[data-m]');
  if (!b) return;
  const m = b.dataset.m;
  setMode(isNaN(+m) ? m : +m);
  render(true);
});

function renderBuildings(inc) {
  const um = C.upMults(S), gm = C.globalMult(S, um);
  let shown = 0;
  C.BUILDINGS.forEach((b, i) => {
    const r = rows[i];
    if (i >= C.maxTier(S)) {                         // gibt es in dieser Galaxie nicht
      r.el.style.display = i === C.maxTier(S) && S.b[i - 1] > 0 ? '' : 'none';
      r.el.classList.add('locked');
      r.n.textContent = b.name; r.c.textContent = '';
      r.inf.textContent = `Gibt es in der Galaxie „${C.galaxy(S).name}“ nicht.`;
      r.btn.disabled = true; r.amt.textContent = 'gesperrt'; r.cost.textContent = '';
      r.mst.textContent = ''; r.bar.style.width = '0';
      return;
    }
    const unlocked = i === 0 || S.b[i] > 0 || S.b[i - 1] > 0;
    const teaser = !unlocked && (i === 1 || S.b[i - 1] > 0 || (i > 1 && S.b[i - 2] > 0));
    r.el.style.display = unlocked || teaser ? '' : 'none';
    r.el.classList.toggle('locked', !unlocked);
    if (!unlocked) {
      r.n.textContent = teaser ? '???' : '';
      r.c.textContent = '';
      r.inf.textContent = `Kaufe zuerst: ${C.BUILDINGS[i - 1].name}`;
      r.btn.disabled = true; r.amt.textContent = 'gesperrt'; r.cost.textContent = '';
      r.mst.textContent = ''; r.bar.style.width = '0';
      return;
    }
    shown++;
    const n = C.buyAmount(S, i, S.opt.buy);
    const cost = C.cost(S, i, n);
    const one = b.prod * C.buildingMult(S, i, um) * gm;
    const tot = one * S.b[i];
    r.n.textContent = b.name;
    r.c.textContent = S.b[i] ? S.b[i] : '';
    r.inf.textContent = S.b[i]
      ? `${f(tot)}/s gesamt · ${inc > 0 ? Math.round(tot / inc * 100) : 0}% deines Ertrags`
      : `${b.desc} Bringt ${f(one)}/s.`;
    r.btn.disabled = cost > S.cr;
    r.amt.textContent = `Kaufe ${n}×`;
    r.cost.textContent = f(cost);
    const nm = C.nextMilestone(S.b[i]), pm = C.prevMilestone(S.b[i]);
    r.mst.textContent = `Meilenstein ${nm}: ×${String(C.msFactor(S)).replace('.', ',')}`;
    r.bar.style.width = ((S.b[i] - pm) / (nm - pm) * 100).toFixed(1) + '%';
  });
}

// ---------- Upgrades ----------
let upKey = '';
function upEffect(u) {
  if (u.type === 'building') return `×${u.mult} Ertrag für ${C.BUILDINGS[u.target].name}`;
  if (u.type === 'global') return `×${u.mult} Ertrag auf alles`;
  return `Klicks bringen +${Math.round(u.pct * 100)}% deines Ertrags pro Sekunde`;
}
function renderUpgrades() {
  const list = C.visibleUpgrades(S, 12);
  const key = list.map(u => u.id).join();
  if (key !== upKey) {
    upKey = key;
    $('ulist').innerHTML = list.length ? list.map(u => `
      <div class="upg"><div><b>${esc(u.name)}</b><span>${esc(upEffect(u))}</span></div>
      <button class="buy" data-u="${u.id}"><small>Kaufen</small><b>${f(u.cost)}</b></button></div>`).join('')
      : '<p class="sub">Gerade keine Upgrades verfügbar. Kaufe mehr Gebäude, um neue freizuschalten.</p>';
  }
  for (const b of $('ulist').querySelectorAll('[data-u]')) b.disabled = C.UPG_BY_ID[b.dataset.u].cost > S.cr;
}
$('ulist').addEventListener('click', e => {
  const b = e.target.closest('[data-u]');
  if (b && C.buyUpgrade(S, b.dataset.u)) { toast(`<b>Upgrade:</b> ${esc(C.UPG_BY_ID[b.dataset.u].name)}`); afterChange(); }
});
$('buyallup').addEventListener('click', () => {
  let n = 0;
  for (let k = 0; k < 200; k++) {
    const u = C.visibleUpgrades(S, 30).find(x => x.cost <= S.cr);
    if (!u || !C.buyUpgrade(S, u.id)) break;
    n++;
  }
  if (n) { toast(`<b>${n} Upgrades</b> gekauft`); afterChange(); }
});

// ---------- Galaxie / Talente ----------
function buildTalents() {
  $('tgrid').innerHTML = C.TALENTS.map(t => `
    <div class="tal" id="t-${t.id}"><b><span>${esc(t.name)}</span><i class="lv"></i></b><span class="d"></span>
    ${t.id === 'autobau' || t.id === 'autoupg' ? `<label class="tgl"><input type="checkbox" data-auto="${t.id === 'autobau' ? 'bau' : 'upg'}"> aktiv</label>` : ''}
    <button class="btn" data-t="${t.id}"></button></div>`).join('');
}
$('tgrid').addEventListener('click', e => {
  const b = e.target.closest('[data-t]');
  if (b && C.buyTalent(S, b.dataset.t)) { toast(`<b>Talent:</b> ${esc(C.TAL_BY_ID[b.dataset.t].name)} Stufe ${C.lv(S, b.dataset.t)}`); afterChange(); }
});
$('tgrid').addEventListener('change', e => {
  const c = e.target.closest('[data-auto]');
  if (c) { S.auto[c.dataset.auto] = c.checked; save(); }
});
function renderGalaxy() {
  const gain = C.dustGain(S);
  const free = S.dust - S.dustSpent;
  $('g-dust').textContent = f(S.dust);
  // Bonus aus Sternenstaub jetzt und nach dem Prestige; dazu, wie stark der Ertrag dadurch wächst
  $('g-bonus').textContent = dustPct(S.dust);
  $('g-gain').textContent = '+' + f(gain);
  $('g-after').textContent = gain > 0 ? dustPct(S.dust + gain) : '–';
  $('g-mult').textContent = gain > 0 ? `Ertrag ×${f((1 + C.DUST_BONUS * (S.dust + gain)) / (1 + C.DUST_BONUS * S.dust))}` : '';
  const next = C.earnForNextDust(S);
  const rate = S.stats.runTime > 0 ? gain / (S.stats.runTime / 60) : 0;
  $('g-info').textContent = gain > 0
    ? `Mit +${f(gain)} Staub steigt dein Bonus von ${dustPct(S.dust)} auf ${dustPct(S.dust + gain)}. Tempo in diesem Lauf: ${f(rate)} Staub pro Minute. Nächster Staub bei ${f(next)} Credits in diesem Lauf.`
    : `Verdiene in diesem Lauf ${f(next)} Credits für deinen ersten Sternenstaub (bisher ${f(S.runEarn)}).`;
  $('g-bar').style.width = Math.min(100, S.runEarn / next * 100).toFixed(1) + '%';
  $('prestige').disabled = gain <= 0;
  $('t-free').textContent = `· ${f(free)} Staub frei`;
  for (const t of C.TALENTS) {
    const el = $('t-' + t.id), l = C.lv(S, t.id);
    el.querySelector('.lv').textContent = t.max === 1 ? (l ? 'aktiv' : '') : `Stufe ${l}${t.max < 999 ? ' / ' + t.max : ''}`;
    el.querySelector('.d').textContent = t.max === 1 ? t.desc(l)
      : l >= t.max ? `Jetzt: ${t.desc(l)} (Maximum)`
      : l ? `Jetzt: ${t.desc(l)} → Nächste Stufe: ${t.desc(l + 1)}` : `Nächste Stufe: ${t.desc(1)}`;
    const b = el.querySelector('[data-t]');
    if (l >= t.max) { b.textContent = 'Maximum erreicht'; b.disabled = true; }
    else { const c = C.talentCost(t, l); b.textContent = `${l ? 'Verbessern' : 'Lernen'} · ${f(c)} Staub`; b.disabled = c > free; }
    const cb = el.querySelector('[data-auto]');
    if (cb) { cb.closest('label').style.display = l ? '' : 'none'; cb.checked = S.auto[cb.dataset.auto]; }
  }
}
// Prestige: Spieler wählt eine von 3 Galaxien, jede mit eigener Regel für den nächsten Lauf
$('prestige').addEventListener('click', () => {
  const g = C.dustGain(S);
  if (g <= 0) return;
  dialog('Wähle deine nächste Galaxie', `Du erhältst +${f(g)} Sternenstaub (Bonus steigt von ${dustPct(S.dust)} auf ${dustPct(S.dust + g)}). Credits, Gebäude und Upgrades werden zurückgesetzt – Staub, Talente und Erfolge bleiben. Jede Galaxie hat eigene Regeln für den nächsten Lauf:`, [{ label: 'Abbrechen' }]);
  $('mcards').innerHTML = C.galaxyOffers(S).map(id => {
    const G = C.GAL_BY_ID[id];
    const neu = G.need > 1 && G.need === S.stats.prestiges + 1 ? ' <em>Neu</em>' : '';
    return `<button class="galcard" data-g="${id}" style="--gc:${G.dot}"><b>${esc(G.name)}${neu}</b><span>${esc(G.rule)}</span></button>`;
  }).join('');
});
$('mcards').addEventListener('click', e => {
  const b = e.target.closest('[data-g]');
  if (!b) return;
  $('modal').classList.remove('on');
  const g = C.prestige(S, b.dataset.g);
  if (!g) return;
  const G = C.galaxy(S);
  upKey = ''; goal = null;
  toast(`<b>Neue Galaxie: ${esc(galName(S.stats.prestiges))} · ${esc(G.name)}</b> +${f(g)} Sternenstaub. ${esc(G.rule)}`);
  afterChange();
});
$('ready').addEventListener('click', () => openTab('gal'));

// ---------- Erfolge ----------
let achCount = -1;
function renderAch() {
  const n = Object.keys(S.ach).length;
  if (n === achCount) return;
  achCount = n;
  $('a-sum').textContent = `${n} von ${C.ACHIEVEMENTS.length} freigeschaltet · jeder Erfolg gibt dauerhaft +${C.ACH_BONUS * 100}% Ertrag (aktuell ${pct(n * C.ACH_BONUS * 100)}).`;
  $('agrid').innerHTML = C.ACHIEVEMENTS.map(a => `<div class="ach${S.ach[a.id] ? ' on' : ''}"><b>${esc(a.name)}</b>${esc(a.desc)}</div>`).join('');
}

// ---------- Statistik ----------
function renderStats() {
  const st = S.stats;
  const items = [
    ['Spielzeit', C.fmtTime(st.playTime)], ['Dieser Lauf', C.fmtTime(st.runTime)], ['Galaxien', st.prestiges], ['Galaxie-Typ', C.galaxy(S).name],
    ['Insgesamt verdient', f(S.allEarn)], ['In diesem Lauf', f(S.runEarn)], ['Bester Lauf', f(Math.max(st.bestRun, S.runEarn))],
    ['Asteroiden (Lauf)', C.asteroid(S).level], ['Klicks', st.clicks.toLocaleString('de-DE')], ['Kometen', st.comets], ['Durch Klicks', f(st.clickEarn)], ['Pro Klick', f(C.clickValue(S))],
    ['Globaler Multiplikator', '×' + f(C.globalMult(S))], ['Flotten-Bonus', '×' + Math.pow(2, C.fleetLevel(S))], ['Offline-Ertrag', Math.round(C.offlineEff(S) * 100) + '% bis ' + C.offlineCap(S) / 3600 + ' h'],
  ];
  $('stats').innerHTML = items.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
  $('version').textContent = `Version ${C.SPIELVERSION.nr} · ${C.SPIELVERSION.datum}`;
  $('notation').textContent = 'Zahlen: ' + (S.opt.notation === 'sci' ? 'wissenschaftlich' : 'deutsch');
}
$('notation').addEventListener('click', () => { S.opt.notation = S.opt.notation === 'sci' ? 'de' : 'sci'; upKey = ''; render(true); });
$('exp').addEventListener('click', async () => {
  const code = encode(S);
  $('code').value = code;
  try { await navigator.clipboard.writeText(code); $('codemsg').textContent = 'Code kopiert. Bewahre ihn gut auf.'; }
  catch (e) { $('code').select(); $('codemsg').textContent = 'Code steht im Feld – markiert, du kannst ihn kopieren.'; }
});
$('imp').addEventListener('click', () => {
  let ns;
  try { ns = decode($('code').value); if (!Array.isArray(ns.b)) throw 0; }
  catch (e) { $('codemsg').textContent = 'Der Code ist ungültig. Füge den kompletten Export-Code ein.'; return; }
  dialog('Spielstand importieren?', 'Dein aktueller Spielstand wird dabei überschrieben.', [
    { label: 'Abbrechen' },
    { label: 'Importieren', pri: true, run: () => { S = ns; S.last = Date.now(); restart('Spielstand importiert.'); } },
  ]);
});
$('wipe').addEventListener('click', () => dialog('Wirklich alles löschen?', 'Alle Credits, Gebäude, Sternenstaub, Talente und Erfolge gehen verloren. Das lässt sich nicht rückgängig machen.', [
  { label: 'Abbrechen' },
  { label: 'Alles löschen', pri: true, run: () => { S = C.newState(); restart('Neues Spiel gestartet.'); } },
]));
function restart(msg) { upKey = ''; goal = null; achCount = -1; setMode(S.opt.buy); save(); render(true); $('codemsg').textContent = msg; }
$('savebtn').addEventListener('click', () => { save(); toast('<b>Gespeichert</b>'); });

// ---------- Szene: Asteroid, Station, Schiffe, Dyson-Sphäre ----------
const AX = 150, AY = 182;                       // Asteroid-Mitte im Szenen-Koordinatensystem
const MOTION = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// ---- Pixel-Asteroid ----
const PX = 6;                                   // Größe eines Pixelblocks
// queue = freie Blöcke (von außen nach innen), claimed = bezahlte bzw. entfernte Blöcke,
// waiting = Blöcke, an denen Schiffe lasern, die aber noch nicht bezahlt sind (in Reihenfolge)
let astLevel = -1, astGen = 0, astR = 60, blocks = [], queue = [], claimed = 0, waiting = [], astBusy = false, lastLevelAt = 0;
$('ast').setAttribute('transform', `translate(${AX} ${AY})`);

function buildAsteroid(a, animateIn) {
  const t = a.type, r = rng(1000 + a.level * 7919);
  releaseShips();
  waiting = [];
  astGen++;
  astR = 54 + Math.min(12, a.level * 0.6);
  const n = Math.ceil(astR / PX) + 1, wob = r() * 6;
  const craters = [];
  for (let k = 0; k < 4; k++) craters.push({ x: (r() - .5) * astR * 1.1, y: (r() - .5) * astR * 1.1, r: PX * (1 + r() * 1.6) });
  blocks = [];
  let html = `<circle r="${astR + 8}" fill="transparent"/>`;   // Trefferfläche auch zwischen den Blöcken
  for (let gy = -n; gy <= n; gy++) for (let gx = -n; gx <= n; gx++) {
    const x = gx * PX, y = gy * PX, d = Math.hypot(x, y), ang = Math.atan2(y, x);
    const edge = astR * (0.9 + 0.07 * Math.sin(ang * 3 + wob) + 0.05 * Math.cos(ang * 5 + wob * 2));
    if (d > edge) continue;
    const lum = (-x - y) / (2 * astR) + (r() - .5) * .25;
    let fill = lum > .22 ? t.c[1] : lum < -.28 ? t.c[2] : t.c[0];
    if (d > edge - PX * 1.2 && lum < 0) fill = t.c[2];                       // dunklerer Rand unten rechts
    for (const c of craters) if (Math.hypot(x - c.x, y - c.y) < c.r) fill = Math.hypot(x - c.x, y - c.y) < c.r * .55 ? t.c[2] : t.c[0];
    if (r() < (t.rare ? .16 : .06)) fill = t.ore;                            // Erzadern (seltene: mehr)
    blocks.push({ x, y, d, fill, gone: false, el: null, key: d / astR + r() * .35 });
    html += `<rect x="${x - PX / 2}" y="${y - PX / 2}" width="${PX}" height="${PX}" fill="${fill}"/>`;
  }
  const body = $('astbody');
  body.innerHTML = html;
  const els = body.children;
  blocks.forEach((b, k) => { b.el = els[k + 1]; });
  // Abbau-Reihenfolge: von außen nach innen
  queue = blocks.slice().sort((p, q) => q.key - p.key);
  claimed = 0;
  body.classList.toggle('rare', !!t.rare);                                  // seltene Asteroiden leuchten
  if (animateIn && MOTION) { body.classList.remove('astin'); void body.getBBox(); body.classList.add('astin'); }
}

// nimmt einen freien Block vom Asteroiden und zählt ihn als bezahlt
function takeBlock(near) {
  const b = pickBlock(near);
  if (b) claimed++;
  return b;
}
// sucht einen freien Block; near = bevorzugte Position (Klick oder Schiff)
function pickBlock(near) {
  let best = null;
  if (near) {
    const limit = Math.min(queue.length, 60);
    let bd = Infinity;
    for (let k = 0; k < limit; k++) {
      const b = queue[k];
      const dd = Math.hypot(b.x - near.x, b.y - near.y);
      if (dd < bd) { bd = dd; best = k; }
    }
  } else if (queue.length) best = 0;
  if (best === null) return null;
  return queue.splice(best, 1)[0];
}
// genauer Abbau-Stand in Blöcken (mit Nachkommastellen)
function astExact() { return C.asteroid(S).frac * blocks.length * 0.97; }
// Ertrag bezahlt zuerst die Blöcke, an denen Schiffe lasern – in der Reihenfolge der Reservierung
function settle(ex) {
  while (waiting.length && claimed + 1 <= ex) { waiting.shift().paid = true; claimed++; }
  // Riss-Fortschritt: wie weit der Ertrag vom Reservieren bis zur Fälligkeit des Blocks ist
  waiting.forEach((b, k) => {
    const due = claimed + k + 1;
    if (due > b.from) b.prog = Math.max(b.prog, Math.min(1, (ex - b.from) / (due - b.from)));
  });
}
function hideBlock(b) { b.gone = true; b.el.style.visibility = 'hidden'; }

// Traktorstrahl der Station: holt Blöcke, wenn die Schiffe nicht hinterherkommen
let beamUntil = 0;
function stream(n) {
  const st = { x: SX - AX, y: 156 - AY };
  for (let k = 0; k < n; k++) {
    const b = takeBlock();
    if (!b) break;
    if (!MOTION || k > 24) { hideBlock(b); continue; }
    b.gone = true;
    b.el.classList.add('pull');
    b.el.style.transitionDelay = (k * 0.03).toFixed(2) + 's';
    b.el.style.transform = `translate(${(st.x - b.x).toFixed(1)}px,${(st.y - b.y).toFixed(1)}px) scale(.4)`;
    b.el.style.opacity = '0';
  }
  beamUntil = performance.now() + 700;
}

function renderAsteroid() {
  const a = C.asteroid(S);
  $('astname').textContent = a.rare ? `Asteroid ${a.level + 1} · ★ ${a.type.name} (selten)`
    : `Asteroid ${a.level + 1} · ${a.type.name}${a.round ? ' ' + 'I'.repeat(Math.min(a.round + 1, 5)) : ''}`;
  $('astbar').style.width = (a.frac * 100).toFixed(1) + '%';
  $('astbonus').textContent = (a.level ? `${a.level} abgebaut${a.rareDone ? ` (${a.rareDone} selten)` : ''} · ${pct(a.total * 100)} Ertrag` : `Abbauen für ${pct(a.bonus * 100)} Ertrag`)
    + (a.rare ? ` · dieser gibt ${pct(a.bonus * 200)}` : '');
  if (astBusy) return;
  if (astLevel < 0 || a.level < astLevel) { astLevel = a.level; buildAsteroid(a, astLevel >= 0); return; }
  if (a.level > astLevel) {                         // Asteroid komplett abgebaut
    const n = a.level - astLevel, now = performance.now();
    let rares = 0;                                  // wie viele der abgebauten selten waren
    for (let k = astLevel; k < a.level; k++) if (C.rareAst(S, k)) rares++;
    const plus = pct((n + rares) * a.bonus * 100);
    astLevel = a.level;
    toast(rares && n === 1 ? `<b>Seltener Asteroid abgebaut!</b> ${plus} Ertrag für diese Galaxie`
      : n === 1 ? `<b>Asteroid abgebaut!</b> ${plus} Ertrag für diese Galaxie` : `<b>${n} Asteroiden abgebaut!</b> ${plus} Ertrag`);
    const quick = n > 1 || now - lastLevelAt < 1500 || !MOTION;
    lastLevelAt = now;
    if (quick) { buildAsteroid(C.asteroid(S), MOTION); return; }
    astBusy = true;
    releaseShips();                                 // Schiffe lassen ihre Blöcke los
    stream(queue.length);                           // Reste per Traktorstrahl zur Station
    setTimeout(() => { astBusy = false; buildAsteroid(C.asteroid(S), true); }, 900);
    return;
  }
  // So viele Blöcke sollen bei diesem Fortschritt weg sein
  const ex = astExact(), target = Math.floor(ex);
  settle(ex);
  const pending = target - claimed;
  const room = MOTION ? Math.max(4, ships.length) : 0;
  if (pending > room) stream(pending - room);
}

// Klick: schlägt an der Klickstelle einen Block heraus
function svgPoint(e) {
  const svg = $('scene'), p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
function sparks(x, y, color) {
  if (!MOTION) return;
  let h = '';
  for (let k = 0; k < 6; k++) {
    const an = Math.random() * Math.PI * 2, dist = 8 + Math.random() * 14;
    h += `<rect class="spark" x="${(x - 1).toFixed(1)}" y="${(y - 1).toFixed(1)}" width="2" height="2" fill="${k % 2 ? '#ffd166' : color}" style="--dx:${(Math.cos(an) * dist).toFixed(1)}px;--dy:${(Math.sin(an) * dist).toFixed(1)}px"/>`;
  }
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = h;
  $('fx').appendChild(g);
  setTimeout(() => g.remove(), 600);
}
function mine(e) {
  const v = C.click(S);
  const sky = $('sky').getBoundingClientRect();
  let local = null;
  if (e && e.clientX) { const p = svgPoint(e); local = { x: p.x - AX, y: p.y - AY }; }
  // Klicks dürfen dem Fortschritt nur leicht vorauslaufen; Blöcke der Schiffe sind tabu (nicht in queue)
  const target = Math.floor(astExact());
  if (!astBusy && claimed < target + 3) {
    const b = takeBlock(local || { x: -astR, y: 0 });
    if (b) {
      hideBlock(b);
      if (MOTION) {
        b.el.style.visibility = '';
        b.el.classList.add('pop2');
        b.el.style.transform = `translate(${(b.x / (b.d || 1) * 22).toFixed(1)}px,${(b.y / (b.d || 1) * 22 - 10).toFixed(1)}px) rotate(70deg) scale(.5)`;
        b.el.style.opacity = '0';
      }
      sparks(AX + b.x, AY + b.y, b.fill);
    }
  }
  const p = document.createElement('div');
  p.className = 'pop';
  const x = e && e.clientX ? e.clientX - sky.left : sky.width * .38;
  const y = e && e.clientY ? e.clientY - sky.top : sky.height * .55;
  p.style.left = (x - 20 + Math.random() * 20) + 'px';
  p.style.top = (y - 30) + 'px';
  p.textContent = '+' + f(v);
  $('sky').appendChild(p);
  setTimeout(() => p.remove(), 1000);
  render();
}
$('ast').addEventListener('click', mine);
// schnelle Mehrfachklicks sollen keinen Text markieren
$('ast').addEventListener('mousedown', e => { if (e.detail > 1) e.preventDefault(); });
$('ast').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mine(); } });

// ---- Station ----
const SX = 326;
const slot = i => ({ x: SX + (i % 2 ? 30 : -30), y: 176 + Math.floor(i / 2) * 28 });
let stationKey = '';
function renderStation() {
  const ms = S.b.map(n => n ? Math.min(6, C.milestonesReached(n)) : -1);
  const key = ms.join();
  if (key === stationKey) return;
  stationKey = key;
  const any = ms.some(x => x >= 0);
  const lastRow = Math.floor(ms.reduce((a, m, i) => m >= 0 ? i : a, 0) / 2);
  let h = `<path d="M${SX} 160V${any ? slot(lastRow * 2).y : 160}" stroke="#6d5e68" stroke-width="4"/>
    <circle cx="${SX}" cy="156" r="9" fill="#3a2c40" stroke="#e0956a" stroke-width="1.5"/><path d="M${SX} 147v-8" stroke="#a8959f"/><circle cx="${SX}" cy="138" r="2" fill="#62e3d8" class="blink"/>`;
  ms.forEach((m, i) => {
    if (m < 0) return;
    const { x, y } = slot(i), sc = (0.8 + m * 0.07).toFixed(2);
    let lights = '';
    for (let k = 0; k < m; k++) lights += `<circle cx="${-9 + k * 3.6}" cy="-13" r="1.3" fill="${k % 2 ? '#62e3d8' : '#ffd166'}" class="blink" style="animation-delay:${(k * .27 + i * .13).toFixed(2)}s"/>`;
    h += `<path d="M${SX} ${y}H${x}" stroke="#6d5e68" stroke-width="2"/>
      <g class="mod" id="mod${i}" transform="translate(${x} ${y}) scale(${sc})">
        ${m >= 4 ? '<circle r="17" fill="#ffd166" opacity=".12"/>' : ''}
        <rect class="hull" x="-13" y="-11" width="26" height="22" rx="5" fill="#2b2031" stroke="${m >= 3 ? '#ffd166' : '#e0956a'}" stroke-width="1.5"/>
        <g transform="translate(-9 -9) scale(.45)">${ICONS[i]}</g>${lights}
      </g>`;
  });
  $('station').innerHTML = h;
}
function flash(i) {
  const m = $('mod' + i);
  if (!m) return;
  m.classList.remove('flash'); void m.getBBox(); m.classList.add('flash');
}

// ---- Schiffe: arbeiten durchgehend ----
// Ein Schiff reserviert sofort den nächsten freien Block und lasert ihn. Risse zeigen, wie weit der
// Ertrag bis zur Fälligkeit des Blocks ist (3 Stufen). Ist er bezahlt, bricht er los und das Schiff
// bringt ihn zur Station. Danach holt es ohne Pause den nächsten Block.
const ships = [];
const LASER = 0.6;                                // Mindestzeit in s, bis ein bezahlter Block losbricht
// Riss-Pixel je Stufe, relativ zur Blockmitte; Stufe 3 glüht
const CRACKS = [[[-2, -2], [-1, -1]], [[0, 0], [1, 0], [-2, 1]], [[1, 1], [2, -2], [-1, 2]]];
function shipCount() {
  const owned = S.b.filter(n => n > 0).length, total = S.b.reduce((a, b) => a + b, 0);
  return Math.min(14, owned + Math.floor(Math.log2(1 + total) / 1.5));
}
function dock(sh) { const s = slot(sh.tier); return { x: s.x - 16, y: s.y }; }
function crackStage(v) { return v >= 2 / 3 ? 3 : v >= 1 / 3 ? 2 : v > 0 ? 1 : 0; }
function setCrack(b, st) {
  if (b.stage === st) return;
  b.stage = st;
  if (!b.crk) {
    b.crk = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    b.crk.setAttribute('class', 'crk');
    $('astbody').appendChild(b.crk);
  }
  // Glut durch den Laser, je Stufe stärker, dazu Riss-Pixel
  let h = st ? `<rect x="${b.x - PX / 2}" y="${b.y - PX / 2}" width="${PX}" height="${PX}" fill="#ffb36b" opacity="${(st * .18).toFixed(2)}"/>` : '';
  for (let s = 0; s < st; s++) for (const [dx, dy] of CRACKS[s]) h += `<rect x="${b.x + dx * 1.2 - .75}" y="${b.y + dy * 1.2 - .75}" width="1.5" height="1.5" fill="${st === 3 ? '#fff1c9' : '#140c12'}"/>`;
  b.crk.innerHTML = h;
  b.el.classList.toggle('mark', st === 3);
}
function clearCrack(b) {
  if (b.crk) { b.crk.remove(); b.crk = null; }
  b.stage = 0;
  b.el.classList.remove('mark');
}
// Schiff lässt seinen Block los (Asteroid fertig, neuer Asteroid oder Schiff entfällt)
function releaseShip(sh) {
  const b = sh.block;
  if (!b || sh.mode === 'back') return;
  sh.block = null;
  if (sh.gen === astGen && !b.gone) {
    clearCrack(b);
    if (b.paid) hideBlock(b);
    else { waiting.splice(waiting.indexOf(b), 1); queue.unshift(b); }
  }
  if (sh.mode === 'go' || sh.mode === 'mine') { sh.mode = 'home'; sh.wait = 0.3; }   // wartet vor Ort
}
function releaseShips() { ships.forEach(releaseShip); }
function syncShips() {
  const want = shipCount(), owned = S.b.map((n, i) => n > 0 ? i : -1).filter(i => i >= 0);
  if (!owned.length) { if (ships.length) { releaseShips(); ships.length = 0; $('ships').innerHTML = ''; } return; }
  if (ships.length === want) return;
  while (ships.length > want) releaseShip(ships.pop());
  while (ships.length < want) {
    const tier = owned[ships.length % owned.length], d = slot(tier);
    ships.push({ tier, x: d.x - 16, y: d.y, mode: 'home', t: 0, wait: Math.random() * 1.5, v: 70 + Math.random() * 30, block: null, gen: 0 });
  }
  $('ships').innerHTML = ships.map(sh => `<g><line class="beam" x1="0" y1="0" x2="0" y2="0" stroke="#62e3d8" stroke-width="1.2" stroke-dasharray="2 2" visibility="hidden"/><g class="hull"><path d="M5 0-4-3.5-2 0-4 3.5Z" fill="${['#e0956a', '#62e3d8', '#ffd166', '#e9a7ff'][sh.tier % 4]}"/><rect class="cargo" x="-11" y="-3" width="${PX}" height="${PX}" visibility="hidden"/></g></g>`).join('');
}
function startLeg(sh, to, mode) {
  sh.mode = mode; sh.fx = sh.x; sh.fy = sh.y; sh.tx = to.x; sh.ty = to.y; sh.t = 0;
  const dist = Math.hypot(sh.tx - sh.fx, sh.ty - sh.fy) || 1;
  sh.dur = dist / sh.v;
  const nx = -(sh.ty - sh.fy) / dist, ny = (sh.tx - sh.fx) / dist, bend = (Math.random() - .5) * dist * .5;
  sh.cx = (sh.fx + sh.tx) / 2 + nx * bend; sh.cy = (sh.fy + sh.ty) / 2 + ny * bend - 10;
}
// nächsten Block reservieren; ist schon Ertrag übrig, ist er sofort bezahlt
function reserve(sh) {
  if (astBusy || !queue.length) { sh.wait = 0.4; return; }
  const an = (Math.random() - .5) * Math.PI * .9;                         // verteilt auf die Seite zur Station
  const b = pickBlock({ x: astR * Math.cos(an), y: astR * Math.sin(an) });
  if (!b) return;
  const ex = astExact();
  b.from = ex; b.prog = 0; b.vis = 0; b.stage = 0; b.paid = false;
  if (!waiting.length && claimed + 1 <= ex) { b.paid = true; claimed++; }
  else waiting.push(b);
  sh.block = b; sh.gen = astGen;
  const out = 10 / (b.d || 1);
  startLeg(sh, { x: AX + b.x * (1 + out) + 4, y: AY + b.y * (1 + out) }, 'go');
}
function stepShip(sh, dt) {
  if (sh.mode === 'home') {                        // kurz warten, dann nächsten Block holen
    sh.wait -= dt;
    if (sh.wait <= 0) reserve(sh);
    return;
  }
  if (sh.mode === 'mine') {                        // lasern, bis der Block bezahlt ist und losbricht
    const b = sh.block;
    if (!b || sh.gen !== astGen) { sh.block = null; sh.mode = 'home'; sh.wait = 0.3; return; }
    const goal = b.paid ? 1 : Math.min(b.prog, 0.99);
    b.vis = Math.max(b.vis, Math.min(goal, b.vis + dt / LASER));
    setCrack(b, crackStage(b.vis));
    if (b.paid && b.vis >= 1) {
      clearCrack(b);
      hideBlock(b);
      if ($('fx').childElementCount < 6) sparks(AX + b.x, AY + b.y, b.fill);
      startLeg(sh, dock(sh), 'back');
    }
    return;
  }
  sh.t = Math.min(1, sh.t + dt / sh.dur);
  const u = sh.t * sh.t * (3 - 2 * sh.t);
  sh.x = (1 - u) * (1 - u) * sh.fx + 2 * (1 - u) * u * sh.cx + u * u * sh.tx;
  sh.y = (1 - u) * (1 - u) * sh.fy + 2 * (1 - u) * u * sh.cy + u * u * sh.ty;
  if (sh.t < 1) return;
  if (sh.mode === 'go') { sh.mode = 'mine'; return; }
  if (sh.mode === 'back') {                        // Ladung abliefern, gleich weiter
    if (sh.block) flash(sh.tier);
    sh.block = null; sh.mode = 'home'; sh.wait = 0.2;
  }
}
function updateShips(dt) {
  const g = $('ships').children;
  ships.forEach((sh, k) => {
    stepShip(sh, dt);
    const el = g[k];
    if (!el) return;
    const hull = el.lastChild, beam = el.firstChild, cargo = hull.lastChild;
    const lasering = sh.mode === 'mine' && sh.block;
    const ang = lasering ? Math.atan2(AY + sh.block.y - sh.y, AX + sh.block.x - sh.x) * 180 / Math.PI
      : sh.mode === 'home' ? 180 : Math.atan2(sh.ty - sh.fy, sh.tx - sh.fx) * 180 / Math.PI;
    hull.setAttribute('transform', `translate(${sh.x.toFixed(1)} ${sh.y.toFixed(1)}) rotate(${ang.toFixed(0)})`);
    const carrying = sh.mode === 'back' && sh.block;
    cargo.setAttribute('visibility', carrying ? 'visible' : 'hidden');
    if (carrying) cargo.setAttribute('fill', sh.block.fill);
    if (lasering) {
      beam.setAttribute('x1', sh.x.toFixed(1)); beam.setAttribute('y1', sh.y.toFixed(1));
      beam.setAttribute('x2', (AX + sh.block.x).toFixed(1)); beam.setAttribute('y2', (AY + sh.block.y).toFixed(1));
      beam.setAttribute('visibility', 'visible');
    } else beam.setAttribute('visibility', 'hidden');
  });
  // Traktorstrahl der Station
  const on = performance.now() < beamUntil;
  const tb = $('tbeam');
  tb.setAttribute('visibility', on ? 'visible' : 'hidden');
}
// ---- Kometen: alle 3–6 min einer; anklicken = volle Belohnung, sonst holt ihn die Station (ein Viertel) ----
const COMET_DUR = 12;                              // Sekunden vom Auftauchen bis zum Einfangen durch die Station
const cometWait = () => (C.COMET.minSec + Math.random() * (C.COMET.maxSec - C.COMET.minSec)) * 1000;
let comet = null, cometAt = performance.now() + cometWait();
(() => {                                           // Schweif aus Pixeln, nach oben rechts auslaufend
  let h = '';
  for (let k = 1; k <= 9; k++) {
    const sz = 4 - k * .3;
    h += `<rect x="${(k * 3.2).toFixed(1)}" y="${(-k * 1.3 - sz / 2).toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" fill="${k % 2 ? '#9fe8ff' : '#e9a7ff'}" opacity="${(1 - k / 10).toFixed(2)}"/>`;
  }
  $('ctail').innerHTML = h;
})();
// Flugbahn: von oben rechts quer über die Szene nach links, leicht gebogen
function cometPos(u) { return { x: 420 - u * 460, y: 30 + u * 70 + Math.sin(u * Math.PI) * 20 }; }
function stepComet(now) {
  if (!comet) {
    if (now >= cometAt && !baseOn && !$('modal').classList.contains('on')) {   // nur in der Asteroiden-Ansicht
      comet = { t0: now, kind: Math.random() < .5 ? 'credits' : 'boost', from: null };
      $('comet').setAttribute('visibility', 'visible');
      if (S.stats.comets < 3) toast('<b>Ein Komet!</b> Klick ihn an, bevor die Station ihn einfängt.');
    }
    return;
  }
  const u = (now - comet.t0) / 1000 / COMET_DUR;
  let p, pulling = false;
  if (u < .75) p = MOTION ? cometPos(u) : { x: 240, y: 70 };
  else {                                           // Station zieht ihn per Traktorstrahl heran
    if (!comet.from) comet.from = comet.p || cometPos(.75);
    const v = MOTION ? Math.min(1, (u - .75) / .12) : 1;
    if (v >= 1) { endComet(C.COMET.idleShare); return; }
    p = { x: comet.from.x + (SX - comet.from.x) * v, y: comet.from.y + (156 - comet.from.y) * v };
    pulling = true;
  }
  // Schweif zeigt immer entgegen der Flugrichtung (gezeichnet ist er nach oben rechts, ca. −22°)
  if (comet.p && MOTION) {
    const dx = p.x - comet.p.x, dy = p.y - comet.p.y;
    if (dx * dx + dy * dy > 0.01) comet.rot = Math.atan2(-dy, -dx) * 180 / Math.PI + 22;
  }
  comet.p = p;
  $('cbody').setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(comet.rot || 0).toFixed(0)})`);
  const b = $('cbeam');
  b.setAttribute('visibility', pulling ? 'visible' : 'hidden');
  if (pulling) { b.setAttribute('x1', SX); b.setAttribute('y1', 156); b.setAttribute('x2', p.x.toFixed(1)); b.setAttribute('y2', p.y.toFixed(1)); }
}
function endComet(share) {
  const r = C.catchComet(S, comet.kind, share), p = comet.p || cometPos(0);
  const what = r.kind === 'boost' ? `×${C.COMET.boost} Ertrag für ${f(r.sec)} s` : `+${f(r.v)} Credits`;
  toast(share < 1 ? `<b>Die Station hat den Kometen eingefangen:</b> ${what}. Anklicken bringt das Vierfache!` : `<b>Komet gefangen!</b> ${what}`);
  sparks(p.x, p.y, '#bff3ff');
  $('comet').setAttribute('visibility', 'hidden');
  $('cbeam').setAttribute('visibility', 'hidden');
  comet = null;
  cometAt = performance.now() + cometWait();
  render();
}
$('cbody').addEventListener('click', e => { e.stopPropagation(); if (comet) endComet(1); });
$('cbody').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && comet) { e.preventDefault(); endComet(1); } });

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (MOTION && !document.hidden) updateShips(dt);
  if (!document.hidden) stepComet(performance.now());
  if (baseOn && MOTION && !document.hidden) moveItems(performance.now());
  requestAnimationFrame(frame);
}

// Dyson-Sphäre: ein Paneel pro Dyson-Kollektor
const PANELS = [];
[[36, 16], [44, 24], [52, 8]].forEach(([r, n], ring) => {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + ring * .2;
    if (ring === 2 && Math.sin(a) < -0.2) continue;
    PANELS.push({ x: r * Math.cos(a), y: r * Math.sin(a) * (ring === 2 ? .5 : 1), a: a * 180 / Math.PI + 90 });
  }
});
let dysShown = -1;
function renderDyson() {
  const n = Math.min(PANELS.length, S.b[7]);
  if (n === dysShown) return;
  dysShown = n;
  $('panels').innerHTML = PANELS.slice(0, n).map(p => `<rect x="-4" y="-2" width="8" height="4" rx="1" fill="#62e3d8" stroke="#1d4a52" stroke-width=".6" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a.toFixed(0)})"/>`).join('');
  $('dystext').textContent = S.b[7] ? (n >= PANELS.length ? 'Dyson-Sphäre vollständig' : `Dyson-Sphäre ${n}/${PANELS.length}`) : '';
}

// Nebelfarben und Regel der aktuellen Galaxie
let lookKey = '';
function renderLook() {
  if (lookKey === S.galaxy) return;
  lookKey = S.galaxy;
  const G = C.galaxy(S);
  $('neb').firstElementChild.setAttribute('stop-color', G.c[0]);
  $('neb2').firstElementChild.setAttribute('stop-color', G.c[1]);
  $('galrule').textContent = G.id === 'normal' ? '' : `${G.name}: ${G.rule}`;
  $('galrule').style.color = G.dot;
}
function renderScene() {
  const left = C.boostLeft(S);
  $('boost').textContent = left > 0 ? `Kometen-Schub: ×${C.COMET.boost} Ertrag · noch ${Math.ceil(left)} s` : '';
  renderLook();
  renderBase();
  renderStation();
  syncShips();
  renderAsteroid();
  renderDyson();
}

// ---------- Basis-Ansicht: Produktionskette auf einer Plattform ----------
// Maschinen in Schlangenlinie (4 Spalten, 3 Reihen), verbunden durch Bänder. Jede Maschine gibt eine
// eigene Warenform aus; mehr Gebäude = mehr Waren auf dem Band (höchstens 4). Meilensteine: Lichter, Anbauten.
const BCOL = ['#e0956a', '#62e3d8', '#ffd166', '#e9a7ff', '#7bd88f', '#ff8f6b', '#8fb0f0', '#9fe8ff', '#f3b48d', '#c49aff'];
const GOODS = ['Erz', 'Eisenerz', 'Metall', 'Fracht', 'Barren', 'Bauteile', 'Schiffe', 'Energie', 'Sternmaterie', 'Raumzeit'];
const BPOS = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2]];
const BGX = 88, BGY = 84, BX = 68, BY = 100;
const bpos = k => ({ x: BX + BPOS[k][0] * BGX, y: BY + BPOS[k][1] * BGY });
const bsize = k => 20 + Math.min(6, C.milestonesReached(S.b[k])) * 1.2;   // halbe Kantenlänge
let baseOn = false, baseKey = '', belts = [];
// Warenform eines Gebäudes, um (0,0) gezeichnet
function good(k, s) {
  const c = BCOL[k], r = 3.2 * (s || 1), R = (r * 1.3).toFixed(1);
  switch (k % 5) {
    case 0: return `<circle r="${r}" fill="${c}"/>`;
    case 1: return `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${c}"/>`;
    case 2: return `<path d="M0 -${R}L${R} 0L0 ${R}L-${R} 0Z" fill="${c}"/>`;
    case 3: return `<path d="M0 -${R}L${(r * 1.2).toFixed(1)} ${r}L${(-r * 1.2).toFixed(1)} ${r}Z" fill="${c}"/>`;
    default: return `<path d="M${-r} ${-r / 2}L0 ${-r * 1.2}L${r} ${-r / 2}L${r} ${r / 2}L0 ${r * 1.2}L${-r} ${r / 2}Z" fill="${c}"/>`;
  }
}
function renderBase() {
  if (!baseOn) return;
  const mt = C.maxTier(S);
  const key = S.b.map(n => n ? Math.min(6, C.milestonesReached(n)) + ':' + Math.min(4, 1 + Math.floor(Math.log10(n + 1))) : '-').join() + '|' + mt;
  // Kurzinfo: Anzahl Gebäude und die letzten Stufen der Kette
  const built = S.b.filter(n => n > 0).length;
  $('bname').textContent = `Basis · ${built} Gebäude`;
  const chain = GOODS.filter((_, k) => S.b[k] > 0);
  $('bchain').textContent = chain.length ? (chain.length > 3 ? '… → ' : '') + chain.slice(-3).join(' → ') : 'Kaufe eine Schürfdrohne';
  if (key === baseKey) return;
  baseKey = key;
  let h = '';
  const r = rng(99);
  for (let k = 0; k < 60; k++) h += `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="${(r() * .9 + .3).toFixed(1)}" fill="#fff" opacity=".35"/>`;
  // schwebende Plattform mit Raster
  h += `<rect x="22" y="68" width="356" height="244" rx="14" fill="#1e1624"/><rect x="22" y="64" width="356" height="244" rx="14" fill="#2b2031" stroke="#3e3047"/>`;
  for (let x = 32; x < 372; x += 13) h += `<path d="M${x} 70V302" stroke="#34283b" stroke-width=".6"/>`;
  for (let y = 76; y < 304; y += 13) h += `<path d="M28 ${y}H372" stroke="#34283b" stroke-width=".6"/>`;
  // Bänder zwischen aufeinanderfolgenden Gebäuden; Waren nur, wenn beide gebaut sind
  belts = [];
  let items = '';
  for (let k = 0; k < 9; k++) {
    const a = bpos(k), b = bpos(k + 1), on = S.b[k] > 0 && S.b[k + 1] > 0;
    h += `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${on ? '#4a3a52' : '#3a2c40'}" stroke-width="11" stroke-linecap="round"/>`;
    if (!on) continue;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    for (let t = 24; t < len - 22; t += 10) {                 // Pfeile in Laufrichtung
      const px = a.x + ux * t, py = a.y + uy * t;
      h += `<path d="M${(px - ux * 2 - uy * 3).toFixed(1)} ${(py - uy * 2 + ux * 3).toFixed(1)}L${(px + ux * 1).toFixed(1)} ${(py + uy * 1).toFixed(1)}L${(px - ux * 2 + uy * 3).toFixed(1)} ${(py - uy * 2 - ux * 3).toFixed(1)}" fill="none" stroke="#5c4a66" stroke-width="1"/>`;
    }
    const sa = bsize(k), sb = bsize(k + 1);
    const belt = { x0: a.x + ux * sa, y0: a.y + uy * sa, x1: b.x - ux * sb, y1: b.y - uy * sb, n: Math.min(4, 1 + Math.floor(Math.log10(S.b[k] + 1))), first: 0 };
    belt.len = Math.hypot(belt.x1 - belt.x0, belt.y1 - belt.y0);
    belt.first = belts.reduce((s, q) => s + q.n, 0);
    belts.push(belt);
    for (let i = 0; i < belt.n; i++) items += `<g class="item">${good(k)}</g>`;
  }
  // Maschinen; Beschriftungen kommen zuletzt, damit Waren sie nicht überdecken
  let labels = '';
  for (let k = 0; k < 10; k++) {
    const { x, y } = bpos(k), c = BCOL[k], name = C.BUILDINGS[k].name;
    if (k >= mt || !S.b[k]) {                                  // Bauplatz bzw. in dieser Galaxie gesperrt
      h += `<rect x="${x - 20}" y="${y - 20}" width="40" height="40" rx="7" fill="none" stroke="${k >= mt ? '#8a4a5a' : '#6d5e68'}" stroke-dasharray="4 3"/>
        <text x="${x}" y="${y + 3}" text-anchor="middle" font-size="8" fill="#6d5e68" font-family="Inter,sans-serif">${k >= mt ? 'gesperrt' : 'Bauplatz'}</text>`;
      continue;
    }
    const ms = Math.min(6, C.milestonesReached(S.b[k])), s = bsize(k);
    let g = `<rect x="${-s}" y="${-s + 3}" width="${2 * s}" height="${2 * s}" rx="8" fill="#120c16" opacity=".6"/>
      <rect class="frame" x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="8" fill="#3a2c40" stroke="${c}" stroke-width="1.6"/>
      <rect x="${-s + 5}" y="${-s + 5}" width="${2 * s - 10}" height="${2 * s - 10}" rx="5" fill="#241a2a"/>
      <circle r="${(s * .42).toFixed(1)}" fill="none" stroke="${c}" stroke-width="2.4" opacity=".9"/>${good(k, 1.3)}`;
    for (let m = 0; m < ms; m++) g += `<circle cx="${-s + 7 + m * 6}" cy="${s - 4}" r="1.6" fill="${m % 2 ? '#62e3d8' : '#ffd166'}"${MOTION ? ` class="blink" style="animation-delay:${(m * .3).toFixed(1)}s"` : ''}/>`;
    if (ms >= 3) g += `<rect x="${s - 2}" y="-8" width="6" height="16" rx="2" fill="${c}" opacity=".7"/>`;      // Anbau
    if (ms >= 5) g += `<rect x="-8" y="${-s - 4}" width="16" height="6" rx="2" fill="${c}" opacity=".7"/>`;     // zweiter Anbau
    h += `<g class="mach" data-i="${k}" role="button" tabindex="0" aria-label="${esc(name)}: ${S.b[k]} Stück, zum Gebäude springen" transform="translate(${x} ${y})">${g}</g>`;
    labels += `<text x="${x}" y="${y - s - 5}" text-anchor="middle" font-size="7.5" fill="#cdbcc7" stroke="#2b2031" stroke-width="2.5" paint-order="stroke" font-family="Inter,sans-serif" pointer-events="none">${esc(name)} · ${f(S.b[k])}</text>`;
  }
  $('base').innerHTML = h + `<g id="bitems">${items}</g>` + labels;
  moveItems(performance.now());
}
// Waren wandern über die Bänder (ohne Bewegung: feste Abstände)
function moveItems(now) {
  const els = $('bitems') ? $('bitems').children : [];
  for (const b of belts) {
    const shift = MOTION ? (now / 1000 * 22 / b.len) % 1 : 0;
    for (let i = 0; i < b.n; i++) {
      const u = (i / b.n + shift) % 1, el = els[b.first + i];
      if (el) el.setAttribute('transform', `translate(${(b.x0 + (b.x1 - b.x0) * u).toFixed(1)} ${(b.y0 + (b.y1 - b.y0) * u).toFixed(1)})`);
    }
  }
}
function setView(base) {
  baseOn = base;
  $('sky').classList.toggle('base', base);
  $('vast').setAttribute('aria-pressed', String(!base));
  $('vbase').setAttribute('aria-pressed', String(base));
  baseKey = '';
  renderBase();
}
$('vast').addEventListener('click', () => setView(false));
$('vbase').addEventListener('click', () => setView(true));
// Maschine antippen: zum Gebäude in der Liste springen
function jumpTo(el) {
  const i = +el.dataset.i;
  openTab('bau');
  const row = $('bld' + i);
  row.scrollIntoView({ block: 'center', behavior: MOTION ? 'smooth' : 'auto' });
  row.classList.remove('pulse'); void row.offsetWidth; row.classList.add('pulse');
}
$('base').addEventListener('click', e => { const m = e.target.closest('.mach'); if (m) jumpTo(m); });
$('base').addEventListener('keydown', e => { const m = e.target.closest('.mach'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); jumpTo(m); } });

// ---------- Galaxie-Karte ----------
const GAL_NAMES = ['Velora', 'Kathis', 'Orvane', 'Zentha', 'Lyrax', 'Draveth', 'Sunari', 'Nevos', 'Aribo', 'Thalos', 'Mirak', 'Quessa', 'Ishtra', 'Calyx', 'Yrvane', 'Selphis', 'Okaru', 'Pheron', 'Vashti', 'Elunor', 'Tarkis', 'Nymeris', 'Xolara', 'Brevan'];
const galName = k => GAL_NAMES[k % GAL_NAMES.length] + (k >= GAL_NAMES.length ? ' ' + 'I'.repeat(Math.min(5, Math.floor(k / GAL_NAMES.length) + 1)) : '');
// Farbe eines vergangenen Laufs: Galaxie-Typ aus dem Verlauf, ältere Läufe in den früheren Farben
function histColor(k, N) {
  const id = S.galHist[k - (N - S.galHist.length)];
  return id ? C.GAL_BY_ID[id].dot : ['#ffd166', '#62e3d8', '#e9a7ff', '#e0956a'][k % 4];
}
let mapKey = -1;
function renderMap() {
  const N = S.stats.prestiges;
  if (N === mapKey) return;
  mapKey = N;
  const K = 42, start = Math.max(0, N - 20);
  const pos = k => { const j = k - start; return [24 + j * 13.4, 110 + 52 * Math.sin(k * .55) + 22 * Math.sin(k * 1.7)]; };
  let path = '', dots = '', bg = '';
  const r = rng(77);
  for (let k = 0; k < 70; k++) bg += `<circle cx="${(r() * 600).toFixed(0)}" cy="${(r() * 220).toFixed(0)}" r="${(r() * .9 + .3).toFixed(1)}" fill="#fff" opacity=".35"/>`;
  for (let k = start; k < start + K; k++) {
    const [x, y] = pos(k), X = x.toFixed(1), Y = y.toFixed(1);
    if (k <= N) path += (k === start ? 'M' : 'L') + X + ' ' + Y;
    if (k < N) dots += `<circle cx="${X}" cy="${Y}" r="4" fill="${histColor(k, N)}"/>`;
    else if (k === N) dots += `<circle cx="${X}" cy="${Y}" r="10" fill="none" stroke="${C.galaxy(S).dot}" stroke-width="1.5" class="blink"/><circle cx="${X}" cy="${Y}" r="5" fill="#fff"/><text x="${X}" y="${(y - 16).toFixed(1)}" text-anchor="middle" font-size="12" fill="#f1e8ef" font-family="Oxanium,sans-serif">${galName(N)}</text>`;
    else dots += `<circle cx="${X}" cy="${Y}" r="2.2" fill="#a8959f" opacity=".5"/>`;
  }
  const [nx, ny] = pos(N + 1);
  path += ` M${pos(N)[0].toFixed(1)} ${pos(N)[1].toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}`;
  $('gmap').innerHTML = bg + `<path d="${path}" fill="none" stroke="#e9a7ff" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="3 3"/>${dots}`;
  const G = C.galaxy(S);
  // nächste Galaxie-Art, die noch nicht angeboten wird
  const soon = C.GALAXIES.filter(g => g.need > N + 1 && isFinite(g.need)).sort((a, b) => a.need - b.need)[0];
  $('gmapinfo').textContent = `Du bist in Galaxie ${N + 1}: ${galName(N)}${G.id === 'normal' ? '' : ` (${G.name} – ${G.rule})`}. ${N ? `${N} Galaxie${N > 1 ? 'n' : ''} hinter dir.` : 'Deine erste Galaxie – starte eine neue, sobald sich der Staub lohnt.'}${soon ? ` Ab dem ${soon.need}. Prestige wartet eine neue Galaxie-Art.` : ''}`;
}

// ---------- Nächstes Ziel ----------
// Das Ziel bleibt fest, bis es erreicht ist. Bereits gekaufte Teile zählen als Fortschritt.
let goal = null;
function costFrom(i, from, n) {
  if (n <= 0) return 0;
  const keep = S.b[i];
  S.b[i] = from;
  const c = C.cost(S, i, n);
  S.b[i] = keep;
  return c;
}
// Ziel ist immer ein Meilenstein (oder ein neues Gebäude), nie nur „+1 Stück“
function pickGoal() {
  let i = C.bestBuilding(S).i;
  if (S.b.every(x => x === 0) || i < 0) i = 0;
  const have = S.b[i];
  goal = { i, start: have, target: have === 0 ? 1 : C.nextMilestone(have) };
}
function renderGoal(inc) {
  if (!goal || S.b[goal.i] >= goal.target || S.b[goal.i] < goal.start) pickGoal();
  const { i, start, target } = goal, b = C.BUILDINGS[i], have = S.b[i];
  const paid = costFrom(i, start, have - start);
  const rest = C.cost(S, i, target - have);
  const total = paid + rest;
  const ms = C.nextMilestone(start);
  $('goalwhat').textContent = start === 0 && target === 1
    ? (i === 0 ? 'Kaufe deine erste Schürfdrohne' : `Neues Gebäude: ${b.name}`)
    : `${target}× ${b.name}${target >= ms ? ` – Meilenstein (Ertrag ×${String(C.msFactor(S)).replace('.', ',')})` : ''}`;
  $('goalbar').style.width = Math.min(100, (paid + Math.min(S.cr, rest)) / total * 100).toFixed(1) + '%';
  $('goalcost').textContent = target - start > 1 ? `${have} / ${target} gebaut · Rest kostet ${f(rest)}` : `${f(Math.min(S.cr, rest))} / ${f(rest)}`;
  $('goaleta').textContent = S.cr >= rest ? 'bereit!' : inc > 0 ? 'in ' + C.fmtTime((rest - S.cr) / inc) : 'klicke auf den Asteroiden';
  const gb = $('goalbuy');
  gb.disabled = S.cr < rest;
  gb.textContent = target - have > 1 ? `Restliche ${target - have} kaufen` : 'Kaufen';
}
$('goalbuy').addEventListener('click', () => {
  if (!goal) return;
  const i = goal.i, before = C.milestonesReached(S.b[i]);
  if (C.buy(S, i, goal.target - S.b[i])) {
    if (C.milestonesReached(S.b[i]) > before) toast(`<b>Meilenstein!</b> ${S.b[i]}× ${esc(C.BUILDINGS[i].name)} – Ertrag ×${String(C.msFactor(S)).replace('.', ',')}`);
    afterChange();
  }
});

// ---------- Rendern ----------
let lastSlow = 0;
function render(force) {
  const inc = C.income(S);
  $('crv').textContent = f(S.cr);
  $('incv').textContent = f(inc) + '/s';
  $('dustv').textContent = f(S.dust);
  $('hint').textContent = S.stats.clicks < 5 ? 'Klicke auf den Asteroiden, um Erz abzubauen' : `+${f(C.clickValue(S))} pro Klick`;
  renderGoal(inc);
  renderScene();
  const gain = C.dustGain(S);
  $('ready').classList.toggle('on', gain >= 1);
  $('ready').textContent = `Prestige bereit: +${f(gain)} Sternenstaub (Bonus ${dustPct(S.dust)} → ${dustPct(S.dust + gain)}). Zur Galaxie →`;
  $('dotgal').classList.toggle('on', gain >= Math.max(1, S.dust * 0.5));
  $('dotupg').classList.toggle('on', C.visibleUpgrades(S, 6).some(u => u.cost <= S.cr));
  if (tab === 'bau') renderBuildings(inc);
  $('intro').style.display = S.stats.prestiges === 0 && S.allEarn < 2e4 ? '' : 'none';
  if (tab === 'upg') renderUpgrades();
  if (tab === 'gal') { renderGalaxy(); renderMap(); }
  const now = performance.now();
  if (force || now - lastSlow > 1000) {
    lastSlow = now;
    if (tab === 'erf') renderAch();
    if (tab === 'opt') renderStats();
  }
}
function afterChange() { checkAch(); save(); render(true); }
function checkAch() {
  for (const a of C.checkAchievements(S)) toast(`<b>Erfolg:</b> ${esc(a.name)} <span style="opacity:.7">(+2% Ertrag)</span>`);
  renderAch();
}

// ---------- Spielschleife ----------
let last = performance.now(), achT = 0, saveT = 0;
function loop() {
  const now = performance.now();
  let dt = (now - last) / 1000;
  last = now;
  // Seite war offen, aber vom Browser ausgebremst (Hintergrund-Tab): voller Ertrag, begrenzt wie offline
  dt = Math.min(dt, C.offlineCap(S));
  C.tick(S, dt);
  achT += dt; saveT += dt;
  if (achT > 1) { achT = 0; checkAch(); }
  if (saveT > 10) { saveT = 0; save(); }
  if (!document.hidden) render();
}

// ---------- Start ----------
const had = load();
buildRows();
buildTalents();
setMode(S.opt.buy);
if (had) {
  const r = C.applyOffline(S, (Date.now() - (S.last || Date.now())) / 1000);
  if (r) setTimeout(() => dialog('Willkommen zurück!', `Deine Flotte hat ${C.fmtTime(r.seconds)} weitergearbeitet und ${f(r.gained)} Credits verdient (${Math.round(C.offlineEff(S) * 100)}% Offline-Ertrag).`, [{ label: 'Weiter', pri: true }]), 200);
}
C.checkAchievements(S); // beim Laden still nachtragen
render(true);
setInterval(loop, 100);
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);
}
