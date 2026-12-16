# Änderungsprotokoll

Neueste Version oben. Der Spielstand bleibt bei jedem Update erhalten.

## Version 15 – Basis-Ansicht (16.12.2026)
- Neuer Umschalter „Asteroid | Basis“ oben rechts in der Szene; das Spiel startet immer in der Asteroiden-Ansicht
- Die Basis zeigt die Produktionskette von oben: jedes Gebäude als Maschine auf einer Plattform, verbunden durch Transportbänder, auf denen die Waren laufen
- Je mehr Gebäude einer Sorte, desto mehr Waren auf dem Band (höchstens 4); Meilensteine bauen die Maschinen aus (größer, Lichter, Anbauten)
- Noch nicht gebaute Gebäude sind Bauplätze; Maschine antippen springt zum Gebäude in der Liste
- Kometen erscheinen nur in der Asteroiden-Ansicht
- Browser-Test prüft Umschalten, Maschinen, Warenfluss, Sprung zum Gebäude und den Start in der Asteroiden-Ansicht

## Version 14 – Kometen-Schweif (16.12.2026)
- Der Schweif des Kometen zeigt jetzt immer entgegen der Flugrichtung, auch wenn die Station ihn heranzieht

## Version 13 – Hinweise in der Kopfleiste (16.12.2026)
- Hinweise (Meilensteine, Erfolge, Kometen …) erscheinen jetzt in der Kopfleiste über dem Schriftzug und verdecken keine Tabs oder Knöpfe mehr
- Kommen mehrere gleichzeitig, erscheinen sie nacheinander (jeder mindestens knapp 2 s, der letzte gut 4 s)
- Lange Hinweise werden nach zwei Zeilen gekürzt; Browser-Test prüft auf Computer und Handy, dass der Hinweis nichts verdeckt

## Version 12 – Seltene Asteroiden und Kometen (16.12.2026)
- Jeder Asteroid ab dem zweiten ist mit 10 % Chance selten („Goldader“ oder „Kristall-Riese“): leuchtet, hat mehr Erzadern und gibt den doppelten Asteroiden-Bonus
- Ob ein Asteroid selten ist, steht pro Lauf fest (neu laden würfelt nicht neu)
- Alle 3–6 Minuten fliegt ein Komet durch die Szene; anklicken bringt zufällig 60 s Ertrag sofort oder ×2 Ertrag für 30 s
- Klickt niemand, holt die Station den Kometen nach etwa 9 s per Traktorstrahl – mit einem Viertel der Belohnung
- Laufender Kometen-Schub wird in der Szene angezeigt; Kometen und seltene Asteroiden stehen in der Statistik bzw. beim Asteroiden
- Simulation: aktiver Spieler fängt jeden Kometen, gelegentlicher Spieler bekommt ein Viertel (`KOMET=aus` schaltet sie ab)

## Version 11 – Galaxie-Wahl (16.12.2026)
- Beim Prestige wählst du aus 3 zufälligen Galaxien; jede hat einen Vorteil und einen Nachteil für den nächsten Lauf
- Erzreich: Klicks ×5, aber Gebäude −20 % Ertrag
- Stille Weiten: Offline-Ertrag ×1,5 (max. 100 %) und 50 % längere Offline-Zeit, aber Klicks −50 %
- Junge Galaxie: Gebäude 50 % günstiger, aber −10 % Sternenstaub
- Trümmerfeld: Asteroiden geben +10 % statt +5 %, halten aber doppelt so viel Erz
- Ab dem 5. Prestige neu: Sturmnebel (Ertrag ×0,6, dafür Sternenstaub ×1,6)
- Ab dem 10. Prestige neu: Kristallnebel (Meilensteine ×2,1 statt ×2, aber nur die ersten 6 Gebäude)
- Die Auswahl steht pro Prestige fest; Schließen und neu Öffnen würfelt nicht neu
- Die Galaxie färbt den Nebel der Szene ein; ihre Regel steht in der Szene, auf der Galaxie-Karte und in der Statistik
- Galaxie-Karte zeigt jeden vergangenen Lauf in der Farbe seiner Galaxie und kündigt die nächste neue Galaxie-Art an
- Alte Spielstände laden in einer Heimatgalaxie ohne Besonderheiten
- Simulation kann Galaxien zufällig wählen, erzwingen oder abschalten (`GAL=zufall|aus|<id>`), Werte zum Ausprobieren über `TUNE`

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
