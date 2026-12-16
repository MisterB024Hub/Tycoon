"""Browser-Test für die Sternenschmiede.

Startet das Spiel in einem unsichtbaren Chromium, spielt die wichtigsten Abläufe durch
und meldet JavaScript-Fehler. Screenshots landen in tests/screenshots/.

Einmalig einrichten:  pip install playwright && python -m playwright install chromium
Ausführen (im Projektordner):  python tests/test_spiel.py
"""
import json
import pathlib
import re
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
SHOTS = ROOT / 'tests' / 'screenshots'
SHOTS.mkdir(exist_ok=True)
KEY = 'sternenschmiede-save-v1'
fehler, probleme = [], []


def check(bedingung, text):
    print(('OK   ' if bedingung else 'FEHL ') + text)
    if not bedingung:
        probleme.append(text)


def mit_spielstand(browser, state, **kw):
    """Neue Seite, die beim ersten Laden den gegebenen Spielstand bekommt."""
    pg = browser.new_page(**kw)
    pg.on('pageerror', lambda e: fehler.append(str(e)))
    pg.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('%s', %s)}" % (KEY, json.dumps(state)))
    pg.goto(URL)
    pg.wait_for_timeout(800)
    return pg


def hinweis_frei(pg):
    """Hinweis liegt ganz in der Kopfleiste und überschneidet weder Tabs noch Zahlen."""
    return pg.evaluate('''() => {
      const r = e => document.querySelector(e).getBoundingClientRect();
      const t = r('.toast'), top = r('.top'), tabs = r('.tabs'), res = r('.res > div');
      const frei = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      return t.top >= top.top && t.bottom <= top.bottom && frei(t, tabs) && frei(t, res);
    }''')


def asteroid_mitte(pg):
    return pg.eval_on_selector('#ast circle', 'e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2, r.y+r.height/2]}')


with sync_playwright() as p:
    br = p.chromium.launch()

    # 1. Neues Spiel: klicken, erste Drohne kaufen, kein Text wird markiert
    pg = br.new_page(viewport={'width': 1280, 'height': 860})
    pg.on('pageerror', lambda e: fehler.append(str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(400)
    x, y = asteroid_mitte(pg)
    for _ in range(10):
        pg.mouse.click(x, y, click_count=2)
    check(pg.evaluate('getSelection().toString()') == '', 'Schnelles Klicken markiert keinen Text')
    pg.click('#bld0 .buy')
    pg.click('#savebtn'); pg.wait_for_timeout(150)
    check(hinweis_frei(pg), 'Computer: Hinweis liegt in der Kopfleiste und verdeckt keine Tabs')
    pg.wait_for_timeout(1500)
    check('/s' in pg.inner_text('#incv') and pg.inner_text('#incv') != '0/s', 'Erste Drohne bringt Ertrag')
    check(pg.inner_text('#goalwhat') != '', 'Nächstes Ziel wird angezeigt')
    pg.screenshot(path=str(SHOTS / 'start.png'))

    # 2. Mittleres Spiel: Prestige, Talente, Export/Import
    state = pg.evaluate("""() => { const s = Core.newState(); s.cr = 3e9; s.b = [160,120,100,75,52,30,8,0,0,0];
      s.dust = 40; s.dustSpent = 10; s.tal = {glanz: 3, autobau: 1, kapital: 1}; s.runEarn = 5e11; s.allEarn = 8e12;
      s.stats.prestiges = 4; s.stats.clicks = 900; s.seed = 2;   // Seed 2: Sturmnebel („Neu“) ist die erste Karte
      for (const u of Core.UPGRADES) if (u.cost < 1e8 && Core.upgradeAvailable(s, u)) s.up[u.id] = 1;
      return Core.serialize(s); }""")
    q = mit_spielstand(br, state, viewport={'width': 1280, 'height': 860})
    q.keyboard.press('Escape')
    q.screenshot(path=str(SHOTS / 'mitte.png'))
    for tab in ['upg', 'gal', 'erf', 'opt']:
        q.click(f'[data-tab="{tab}"]')
        q.wait_for_timeout(400)
        q.screenshot(path=str(SHOTS / f'tab_{tab}.png'), full_page=True)
    q.click('[data-tab="gal"]')
    q.wait_for_timeout(300)
    namen = q.inner_text('.gal .big')
    check(all(n in namen for n in ['Bonus jetzt', 'Staub bei Prestige', 'Bonus danach']), 'Prestige-Anzeige: neue Namen')
    zahl = lambda t: float(t.replace('+', '').replace('%', '').replace('.', '').replace(',', '.'))
    check(zahl(q.inner_text('#g-after')) > zahl(q.inner_text('#g-bonus')) and q.inner_text('#g-mult').startswith('Ertrag ×'),
          'Prestige-Anzeige: Bonus danach größer als jetzt, mit Ertrags-Faktor')
    vorher = q.inner_text('#dustv')
    q.click('#prestige'); q.wait_for_timeout(200)
    karten = q.locator('#mcards .galcard')
    check(karten.count() == 3, 'Prestige bietet 3 Galaxien zur Wahl')
    q.screenshot(path=str(SHOTS / 'galaxie_wahl.png'))
    name = karten.first.locator('b').evaluate('e => e.firstChild.textContent').strip()   # ohne Abzeichen „Neu“
    nebel = q.eval_on_selector('#neb stop', 'e => e.getAttribute("stop-color")')
    karten.first.click(); q.wait_for_timeout(800)
    check(q.inner_text('#dustv') != vorher, 'Prestige gibt Sternenstaub')
    check(name in q.inner_text('#galrule') and q.eval_on_selector('#neb stop', 'e => e.getAttribute("stop-color")') != nebel,
          f'Gewählte Galaxie ({name}) gilt: Regel in der Szene, Nebel umgefärbt')
    q.click('[data-tab="opt"]')
    kopf = re.search(r'^## Version (\d+) .*\((\d\d\.\d\d\.\d{4})', (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8'), re.M)
    soll = f'Version {kopf.group(1)} · {kopf.group(2)}' if kopf else '(keine Version im CHANGELOG gefunden)'
    check(q.inner_text('#version') == soll, f'Versionsanzeige passt zu CHANGELOG.md ({soll})')
    q.click('#exp'); q.wait_for_timeout(200)
    check(len(q.input_value('#code')) > 100, 'Export-Code wird erzeugt')
    q.click('#imp'); q.wait_for_timeout(200); q.click('#mbtns .pri'); q.wait_for_timeout(300)
    check('importiert' in q.inner_text('#codemsg'), 'Import funktioniert')

    # 2b. Frühes Spiel mit wenig Ertrag: Schiffe lasern durchgehend, Blöcke bekommen Risse
    early = pg.evaluate("""() => { const s = Core.newState(); s.b = [5,0,0,0,0,0,0,0,0,0]; s.runEarn = 900;
      return Core.serialize(s); }""")
    e = mit_spielstand(br, early, viewport={'width': 1280, 'height': 860})
    e.keyboard.press('Escape')
    e.wait_for_timeout(6000)
    laser = risse = 0
    for _ in range(10):
        e.wait_for_timeout(300)
        laser = max(laser, e.evaluate("[...document.querySelectorAll('#ships .beam')].filter(b => b.getAttribute('visibility') === 'visible').length"))
        risse = max(risse, e.evaluate("document.querySelectorAll('#astbody .crk rect').length"))
    check(laser > 0, 'Schiffe lasern auch bei wenig Ertrag')
    check(risse > 0, 'Blöcke bekommen Riss-Stufen')
    e.close()

    # 2c. Kristallnebel: nur die ersten 6 Gebäude, Gebäude 7 ist gesperrt; alter Spielstand ohne Galaxie lädt
    kristall = pg.evaluate("""() => { const s = Core.newState(); s.galaxy = 'kristall'; s.b = [60,50,40,30,20,10,0,0,0,0];
      s.runEarn = 1e9; s.cr = 1e30; return Core.serialize(s); }""")
    k = mit_spielstand(br, kristall, viewport={'width': 1280, 'height': 860})
    k.keyboard.press('Escape'); k.wait_for_timeout(600)
    check(k.locator('#bld6 .buy').is_disabled() and 'nicht' in k.inner_text('#bld6'), 'Kristallnebel: Gebäude 7 ist gesperrt')
    k.close()
    alt = mit_spielstand(br, json.dumps({'cr': 100, 'b': [5], 'dust': 3, 'stats': {'prestiges': 2}}), viewport={'width': 1280, 'height': 860})
    alt.keyboard.press('Escape'); alt.click('[data-tab="opt"]'); alt.wait_for_timeout(300)
    check('Heimatgalaxie' in alt.inner_text('#stats'), 'Alter Spielstand lädt als Heimatgalaxie')
    alt.close()

    # 2d. Seltener Asteroid: Name mit „selten“, Asteroid leuchtet
    selten = pg.evaluate("""() => { const s = Core.newState(); s.b = [30,10,0,0,0,0,0,0,0,0];
      for (s.seed = 1; ; s.seed++) { s.runEarn = 6e3; if (Core.asteroid(s).rare) break; }
      return Core.serialize(s); }""")
    sa = mit_spielstand(br, selten, viewport={'width': 1280, 'height': 860})
    sa.keyboard.press('Escape'); sa.wait_for_timeout(400)
    check('selten' in sa.inner_text('#astname') and 'rare' in sa.get_attribute('#astbody', 'class'), 'Seltener Asteroid wird angezeigt')
    sa.close()

    # 2e. Kometen: Zeit vorspulen, Komet anklicken; der nächste wird von der Station eingefangen
    ko = br.new_page(viewport={'width': 1280, 'height': 860})
    ko.on('pageerror', lambda e: fehler.append(str(e)))
    ko.clock.install()
    ko.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('%s', %s)}" % (KEY, json.dumps(early)))
    ko.goto(URL); ko.keyboard.press('Escape')
    def warte_auf_komet():
        for _ in range(400):                          # in Sekundenschritten bis höchstens 6:40 min
            ko.clock.run_for(1000)
            if ko.get_attribute('#comet', 'visibility') == 'visible':
                return True
        return False
    check(warte_auf_komet(), 'Komet erscheint nach spätestens 6 min')
    ko.screenshot(path=str(SHOTS / 'komet.png'))
    ko.clock.run_for(3000)                          # Komet ist jetzt mitten im Bild
    ko.click('#cbody', force=True); ko.clock.run_for(300)
    check('Komet gefangen' in ko.inner_text('#toasts') and ko.get_attribute('#comet', 'visibility') == 'hidden', 'Komet anklicken gibt die Belohnung')
    warte_auf_komet(); ko.clock.run_for(13_000)
    check('Station hat den Kometen eingefangen' in ko.inner_text('#toasts'), 'Station fängt nicht angeklickte Kometen ein')
    ko.close()

    # 3. Spätes Spiel: viele Gebäude, Dyson-Sphäre, Traktorstrahl
    late = pg.evaluate("""() => { const s = Core.newState(); s.b = [400,320,300,260,250,210,170,160,130,120];
      s.runEarn = 4.4e20; s.allEarn = 1e21; s.cr = 1e19; s.stats.prestiges = 7;
      return Core.serialize(s); }""")
    r = mit_spielstand(br, late, viewport={'width': 1280, 'height': 860})
    r.wait_for_timeout(1500)
    check(r.evaluate("document.querySelectorAll('#ships > g').length") > 0, 'Schiffe fliegen')
    r.screenshot(path=str(SHOTS / 'spaet.png'))

    # 3b. Basis-Ansicht: umschalten, Maschinen je gebautem Gebäude, Waren bewegen sich, Antippen springt zum Gebäude
    r.keyboard.press('Escape')
    check(not r.is_visible('#base') and r.is_visible('#scene'), 'Start in der Asteroiden-Ansicht')
    r.click('#vbase'); r.wait_for_timeout(300)
    check(r.is_visible('#base') and not r.is_visible('#scene'), 'Umschalter zeigt die Basis')
    check(r.locator('#base .mach').count() == 10, 'Basis zeigt eine Maschine je gebautem Gebäude')
    vorher = r.get_attribute('#bitems > g', 'transform')
    r.wait_for_timeout(600)
    check(r.locator('#bitems > g').count() > 0 and r.get_attribute('#bitems > g', 'transform') != vorher, 'Waren laufen über die Bänder')
    r.locator('.sky').screenshot(path=str(SHOTS / 'basis.png'))
    r.click('#base .mach[data-i="4"]', force=True); r.wait_for_timeout(300)
    check(r.is_visible('#bld4') and 'pulse' in r.get_attribute('#bld4', 'class'), 'Maschine antippen springt zum Gebäude')
    r.reload(); r.wait_for_timeout(800)
    check(r.is_visible('#scene') and not r.is_visible('#base'), 'Nach dem Neuladen wieder Asteroiden-Ansicht')
    r.close()
    fruh = mit_spielstand(br, early, viewport={'width': 1280, 'height': 860})
    fruh.keyboard.press('Escape'); fruh.click('#vbase'); fruh.wait_for_timeout(300)
    check(fruh.locator('#base .mach').count() == 1 and 'Bauplatz' in fruh.text_content('#base'), 'Basis am Anfang: eine Maschine, Rest Bauplätze')
    fruh.close()

    # 4. Handy-Ansicht: nichts ragt über den Rand, Hinweise blockieren nichts
    m = mit_spielstand(br, state, viewport={'width': 390, 'height': 844})
    m.keyboard.press('Escape')
    check(m.evaluate('document.documentElement.scrollWidth') <= 390, 'Handy: keine waagrechte Scrollleiste')
    m.click('#savebtn'); m.wait_for_timeout(150)
    tx, ty = m.eval_on_selector('.toast', 'e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2, r.y+r.height/2]}')
    check(m.evaluate(f'document.elementFromPoint({tx},{ty}).className') != 'toast', 'Handy: Hinweise lassen Tipps durch')
    check(hinweis_frei(m), 'Handy: Hinweis liegt in der Kopfleiste und verdeckt keine Tabs')
    m.screenshot(path=str(SHOTS / 'handy.png'))
    br.close()

check(not fehler, 'Keine JavaScript-Fehler' + ('' if not fehler else ': ' + '; '.join(fehler)))
print('\nAlles in Ordnung.' if not probleme else f'\n{len(probleme)} Problem(e) gefunden.')
sys.exit(1 if probleme else 0)
