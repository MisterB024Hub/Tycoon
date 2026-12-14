# Sternenschmiede

Ein Idle-Tycoon-Spiel im Weltraum, spielbar direkt im Browser – ohne Download.
Baue Schürfdrohnen, Raffinerien und Dyson-Kollektoren, baue Asteroiden Block für Block ab
und starte mit Sternenstaub immer neue Galaxien.

## Spielen
- Online: über GitHub Pages (Adresse steht unter *Settings → Pages*, sobald es eingerichtet ist)
- Lokal: `index.html` im Browser öffnen

## Für die Entwicklung
| Befehl | Zweck |
| --- | --- |
| `node tools/sim.js 5 8` | Balancing-Simulation: aktiver Spieler, 8 Stunden |
| `node tools/sim.js 60 4` | Balancing-Simulation: schaut jede Minute rein, 4 Stunden |
| `pip install playwright && python -m playwright install chromium` | Einmalig für den Browser-Test |
| `python tests/test_spiel.py` | Browser-Test mit Screenshots |

Weitere Infos:
- `CLAUDE.md` – Regeln und Aufbau für die Arbeit mit Claude Code
- `docs/KONZEPT.md` – Spielkonzept und Plan
- `CHANGELOG.md` – alle Änderungen
- `docs/UEBERGABE.md` – Entscheidungen mit Begründung und der ursprüngliche Chatverlauf
