# Änderungsprotokoll

Neueste Version oben. Der Spielstand bleibt bei jedem Update erhalten.

## Version 10 – Klarere Prestige-Anzeige (16.12.2026)
- Galaxie-Tab zeigt jetzt „Sternenstaub“, „Bonus jetzt“, „Staub bei Prestige“ und „Bonus danach“
- „Bonus danach“ ist hervorgehoben und zeigt darunter, um welchen Faktor der Ertrag dadurch wächst (z. B. „Ertrag ×1,33“)
- Solange es noch keinen Staub gibt, steht bei „Bonus danach“ ein „–“
- Bonus-Texte rechnen mit dem Balancing-Wert für Staub statt mit fest eingetragenen 10 %

## Version 9 – Versionsanzeige (14.12.2026)
- Im Statistik-Tab steht unten „Version X · Datum“
- Ab jetzt bekommt jeder Commit eine neue Version; der Browser-Test prüft, dass Anzeige und Änderungsprotokoll übereinstimmen

## Version 8 – Schiffe arbeiten durchgehend (14.12.2026)
- Schiffe warten nicht mehr an der Station: Jedes Schiff holt sich sofort den nächsten Block und lasert ihn
- Der Block bekommt drei Riss-Stufen und glüht immer stärker; die Risse zeigen, wie viel Ertrag bis zum Losbrechen fehlt
- Ist der Block bezahlt, bricht er los, das Schiff bringt ihn zur Station und holt ohne Pause den nächsten
- Klicks beschleunigen die Risse; herausgeschlagen wird immer ein Block, an dem kein Schiff arbeitet
- Schiffe verteilen sich über die Seite des Asteroiden, die zur Station zeigt, statt an einer Stelle zu kleben
- Bei „Bewegung reduzieren“ bleibt alles wie bisher; am Ertrag ändert sich nichts
- Browser-Test prüft, dass Schiffe auch bei wenig Ertrag lasern und Risse entstehen

## Version 7 – Umzug ins Repository (14.12.2026)
- Spiel aufgeteilt in `index.html`, `css/style.css`, `js/core.js`, `js/ui.js`
- Balancing-Simulation (`tools/`), Browser-Test (`tests/`), Konzept (`docs/KONZEPT.md`), Übergabe (`docs/UEBERGABE.md`) und `CLAUDE.md` hinzugefügt
- Am Spiel selbst nichts geändert

## Version 6 – Fehlerbehebungen (14.12.2026, 09:35)
- Voller Ertrag im Hintergrund-Tab; 50 % nur, wenn die Seite geschlossen war
- Hinweise erscheinen oben und lassen Tipps durch
- Talente zeigen „Jetzt → Nächste Stufe“
- Upgrade-Automatik kauft jedes Upgrade, sobald es bezahlbar ist
- Boni ab 1.000 % als Faktor (z. B. ×16)
- Große Zahlen nach Dezilliarden als aa, bb … zz, aaa …
- „Nächstes Ziel“ ist immer ein Meilenstein oder ein neues Gebäude

## Version 5 – Pixel-Asteroid (09:27)
- Asteroid als Pixelgrafik
- Schiffe holen Blöcke per Traktorstrahl und bringen sie zur Station
- Klicks schlagen Blöcke an der Klickstelle heraus
- Station zieht überzählige Blöcke per Strahl heran

## Version 4 (09:17)
- Schnelles Klicken auf den Asteroiden markiert keinen Text mehr

## Version 3 – Sichtbarer Fortschritt (09:13)
- Asteroiden mit Sorten; +5 % Ertrag pro abgebautem Asteroid bis zur nächsten Galaxie
- Raumstation mit Modulen, die mit Meilensteinen wachsen
- Pendelnde Frachtschiffe, Dyson-Sphäre, Galaxie-Karte

## Version 2 (09:00)
- „Nächstes Ziel“ bleibt fest, Fortschrittsbalken springt nicht mehr zurück, Knopf „Restliche X kaufen“

## Version 1 – Prototyp (08:56)
- 10 Gebäude, Meilensteine, Upgrades, Prestige „Neue Galaxie“ mit 9 Talenten
- 64 Erfolge, Offline-Ertrag, automatisches Speichern, Export/Import
