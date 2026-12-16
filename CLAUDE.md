# Sternenschmiede – Regeln für Claude

Idle-Tycoon-Browserspiel im Weltraum (Deutsch). Läuft ohne Build-Schritt direkt im Browser
und wird über GitHub Pages veröffentlicht. Konzept: `docs/KONZEPT.md`. Änderungen: `CHANGELOG.md`.

**Zu Beginn jeder neuen Sitzung `docs/UEBERGABE.md` lesen** (Teil A reicht meist): Sie erklärt,
warum Dinge so sind, was abgelehnt wurde und wie der Nutzer zusammenarbeiten möchte.
Teil B ist der Verlauf des ursprünglichen Chats zum Nachschlagen.

## Arbeitsweise (wichtig)
- **Nichts eigenmächtig ändern.** Jede Änderung am Spiel erst vorschlagen, Fragen klären und
  erst nach Freigabe umsetzen. Bei Unklarheiten pausieren und nachfragen.
- Gefundene Fehler melden und Lösungen vorschlagen, nicht ungefragt beheben.
- Mit dem Nutzer auf Deutsch sprechen, verständlich und ohne unnötigen Fachjargon.
- Kleine Schritte: eine Funktion pro Commit, aussagekräftige Commit-Nachrichten auf Deutsch.
- Nach jeder umgesetzten Änderung `CHANGELOG.md` ergänzen (neueste Version oben) und bei
  Design-Änderungen `docs/KONZEPT.md` anpassen.
- **Jeder Commit ist eine neue Version:** `SPIELVERSION` in `js/core.js` um 1 erhöhen (mit Datum) und in
  `CHANGELOG.md` oben `## Version X – Titel (TT.MM.JJJJ)` eintragen. Der Browser-Test prüft, dass beides passt.
  Ändert ein Commit nur Dokumente und wäre eigentlich keine neue Version, vorher beim Nutzer nachfragen.
  `VERSION` in `core.js` ist das Spielstand-Format und wird dabei nicht erhöht.

## Leitregeln fürs Spieldesign
1. **Nie zäh, nie nur warten.** Ein lohnendes Ziel ist immer höchstens wenige Minuten entfernt.
2. **Fortschritt ist sichtbar.** Jede wachsende Zahl hat ein Bild in der Szene.
3. Neue Ebenen ändern, *wie* man spielt, nicht nur die Größe der Zahlen.
Die messbaren Tempo-Ziele stehen in `docs/KONZEPT.md` unter „Tempo-Regeln“.

## Aufbau
| Datei | Inhalt |
| --- | --- |
| `index.html` | Seitenstruktur (Kopfleiste, Szene, Tabs, Dialoge) |
| `css/style.css` | Alle Styles; Farben als CSS-Variablen, heller und dunkler Modus |
| `js/core.js` | Reine Spiellogik ohne DOM: Gebäude, Kosten, Upgrades, Talente, Prestige, Erfolge, Asteroiden, Speichern, Zahlenformat. Läuft auch in Node. |
| `js/ui.js` | Oberfläche und Szene: Rendern, Klicks, Pixel-Asteroid, Station, Schiffe, Dyson-Sphäre, Galaxie-Karte |
| `tools/sim.js` | Balancing-Simulation eines Spielers über viele Stunden |
| `tools/probe.js` | Misst, wie stark der Lauf-Ertrag auf den Staub-Multiplikator reagiert |
| `tests/test_spiel.py` | Browser-Test mit Playwright, macht Screenshots |

- `core.js` darf nichts vom DOM wissen, damit die Simulation dieselbe Logik nutzt.
- Balancing-Werte stehen gesammelt in `BAL`, `TIER` und `AST` in `core.js`.
- Spielstand: `localStorage`-Schlüssel `sternenschmiede-save-v1`. **Alte Spielstände müssen
  weiter laden** – bei neuen Feldern Standardwerte in `deserialize` ergänzen, nie Felder umbenennen.
- Zahlen sind normale JavaScript-Zahlen (Grenze ca. 1e308). Umbau auf eine Bibliothek für große
  Zahlen ist geplant (siehe Konzept), bis dahin keine Werte darüber erzeugen.

## Prüfen vor jedem Commit
1. `node tools/sim.js 5 8` (aktiver Spieler) und `node tools/sim.js 60 4` (gelegentlicher Spieler):
   Spalten = Lauf-Nr., Minuten, Staub-Gewinn, Staub gesamt, längste Pause ohne Kauf (s).
   Mit den Tempo-Zielen im Konzept vergleichen. Galaxie-Wahl: `GAL=zufall` (Standard), `GAL=aus` oder
   `GAL=<id>` (immer diese Galaxie); Werte zum Ausprobieren mit `TUNE='{"kristall":{"ms":1.1}}'`.
2. `python tests/test_spiel.py` – muss „Alles in Ordnung.“ melden. Screenshots in
   `tests/screenshots/` ansehen, wenn sich etwas an der Optik geändert hat.
3. Keine Fehler in der Browser-Konsole.

## Stil
- Deutsche Texte im Spiel, deutsche Kommentare im Code.
- Zahlen immer über `Core.fmt` / `f()` ausgeben (deutsches Format, danach aa, bb …).
- Bonus-Anzeigen über `pct()` (ab 1.000 % als Faktor).
- Bewegung respektiert `prefers-reduced-motion`.
- Szene: höchstens ca. 14 Schiffe und begrenzte Partikel, damit es auf dem Handy flüssig bleibt.
