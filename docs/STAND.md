# Stand Knotenspiel

> Branch `versuch-routen`: Versuch Weltraumrouten auf Basis von `proto-0.2`. Bericht: `docs/versuch-routen.md`, Ergebnis und Entscheidungen des PO für Teil 3: `docs/ergebnis-versuch-routen.md`. Kein Inkrement von Teil 2. Übernahme nach `main` per Pull Request; kein Deployment.

Branch `proto-0.2` · letztes Inkrement: **N2.5** · 107 Tests und Build grün; T2-Bot-Lauf grün; KI-Leiter `docs/sim/2026-11-29-leiter.md`: alle Siegquoten erfüllt, Partiedauer verfehlt

Anforderungen: `docs/anforderungen-n2.md`, Fassung 3. Teil 1 ist abgeschlossen (`docs/ergebnis-n1.md`, Branch `proto-0.1`).

## Inkremente Teil 2

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N2.1 | fertig | Senden durch Laden, Vergleichsmodus `fixed`, Rückmeldeeffekte, gemeinsame Befehlsschnittstelle `send()`, Ereignisse der Simulation; nach Spieltest: Ladezeit 2 s mit Rasten, Tempo, Gefecht über Zeit (REQ-N2.13) |
| N2.2 | fertig | Zufallsgenerator mit Seed, Kartengenerator in drei Größen, Startbildschirm, Seed-Anzeige, gespeicherte Wahl, URL-Parameter `size`, `ai`, `seed` |
| N2.3 | fertig | Gegner-KI in drei Stufen, Ausscheiden, Sieg und Niederlage, Endbildschirm mit Statistik und Verlaufskurve, Debug-Ansicht |
| N2.4 | fertig | Bot-Runner mit Kennzahlen, KI-Leiter, Abstimmung der Stufen (T3) |
| N2.5 | fertig | Mehrfachauswahl per Rahmen, Pause, Kräfteleiste |
| N2.6 | nicht begonnen (Kann) | Mehrere KI-Gegner, Spielgeschwindigkeit |

## Anforderungen Teil 2

| REQ | Stand | Bot-Tests |
| --- | --- | --- |
| N2.01 Senden durch Laden | umgesetzt auf der Übungskarte | `gesture.test.ts`, `fleet.test.ts`, `hit-test.test.ts`, `params.test.ts` |
| N2.02 Rückmeldung | umgesetzt | `fx.test.ts` |
| N2.13 Gefecht über Zeit | umgesetzt | `battle.test.ts`, `fleet.test.ts` |
| N2.03 Kartengenerator | umgesetzt; Zieldauer verfehlt (siehe N2.4) | `gen.test.ts`, `determinism.test.ts` |
| N2.04 Startbildschirm und Seed | umgesetzt | `settings.test.ts` |
| N2.05 Gegner-KI | umgesetzt; alle Leiter-Zielwerte erfüllt | `ai.test.ts`, KI-Leiter |
| N2.06 Niederlage, Sieg, Endbildschirm | umgesetzt | `step.test.ts` |
| N2.07 Debug-Ansicht | umgesetzt (`?debug=1`) | – |
| N2.08 Bot-Runner und KI-Leiter | umgesetzt | `series.test.ts`, `metrics.test.ts` |
| N2.09 Mehrfachauswahl | umgesetzt | `selection.test.ts` |
| N2.10 Pause und Kräfteanzeige | umgesetzt | – |
| N2.11, N2.12 | nicht umgesetzt (Kann) | – |

## Umsetzungsdetails N2.1

- Ladekurve: 10 % beim Drücken, 100 % nach 2,0 s; an 25/50/75 % je 0,2 s Raste. Marken erreicht nach 233 / 822 / 1411 ms.
- Anzeige: weißer Ladering außerhalb des Füllstandsrings mit Strichen an den Marken, Puls während jeder Raste, Leuchten bei 100 %. Die Zahl der zu sendenden Schiffe steht über dem Ladering, solange der Zeiger auf der Quelle ist, danach am Zeiger bzw. am Zielring.
- Trefferfläche: gezeichneter Radius plus 8 Welteinheiten, mindestens 20 Bildschirmpixel.
- Gefecht: Rate 2 + 0,1 × beteiligte Schiffe pro Sekunde, 1:1-Verluste; Angreifer als Schwarm am Planeten.
- Tempo: Fluggeschwindigkeit 140 Einheiten/s, Produktion 0,5 / 1 / 1,5 Schiffe/s.
- Tests pinnen Spielwerte in `tests/helpers.ts`, damit Abstimmungen die Regeltests nicht brechen.
- Effekte: Rückstoß 220 ms, Ausstoß des Schwarms 300 ms, Aufblitzen 260 ms, Zahlensprung 220 ms, Eroberungswelle 300 ms, Stufenpuls 200 ms. Mit `?fx=0` entfallen auch Stufenpulse, Leuchten und das Pulsieren der Quelle; Ladering und Zahl bleiben, weil REQ-N2.01 sie verlangt.
- Abweichung: Maßgeblich ist der Bestand beim Anwenden des Befehls im nächsten Tick, höchstens 50 ms nach dem Loslassen. Dazwischen kann höchstens ein Schiff hinzukommen.

## Umsetzungsdetails N2.2

- Zufall: `src/sim/rng.ts` (mulberry32, abgeleitete Seeds per Hash). Ein Test sucht Aufrufe von `Math.random` in `src/sim`, `src/ai`, `src/gen`.
- Generator `src/gen`: Platzierung eines Sektors (`place.ts`) → Drehung (`generate.ts`, n = 2) → Werte (Besitzer, Garnisonen, Sternnamen) → Prüfung (`validateMap` plus `rules.ts`). Bis zu 50 Versuche mit abgeleitetem Seed.
- Weltgröße: Diagonale = längster Flug × Fluggeschwindigkeit / 0,85; Seitenverhältnis 16:9. Klein 861 × 484, Mittel 1292 × 727, Groß 1723 × 969. Gemessener längster Flug (Median über 300 Seeds): 5,3 / 8,4 / 11,7 s.
- Planetenzahl: Klein 8 oder 10, Mittel 17 oder 19, Groß 31, 33 oder 35 (Parität aus Symmetrie und Zentrum).
- Garnisonen: Grundwert 6 / 12 / 20 je Größe × 0,5–1,5, für beide Hälften gleich. Zentrum Größe 3 mit 40. Mindestabstand Rand zu Rand 36.
- Darstellung: Die Karte lässt oben und unten Platz für die Bedienelemente; Planetennamen in fester Bildschirmgröße.
- Übungskarte: Gegner passiv, Schwierigkeit und Seed wirken dort nicht. Auf Zufallskarten ist der Gegner bis N2.3 ebenfalls passiv.
- Speicher: `kn-settings` im `localStorage`; Fehler beim Lesen oder Schreiben fallen auf die Standardwahl zurück.

## Umsetzungsdetails N2.3

- KI in `src/ai`: `controller.ts` (Entscheidung, Verteidigung, Angriff, Koordination), `estimate.ts` (erwartete Garnison, Bedrohungen, Schlagkraft), `paths.ts` (gekapselte Flugzeit, Ersatz durch Routen in Teil 3).
- Spielverwaltung in `src/game`: `match.ts` verbindet Simulation, KI und Statistik für Browser und Bot-Runner; `headless.ts` spielt ohne Browser.
- Abweichungen von der Stufentabelle, alle in `config.ts`:
  - „Sendungen“ zählen als Aufträge (ein Ziel, eine oder mehrere Quellen), nicht als einzelne Flotten.
  - Mittel und Schwer behalten zusätzlich einen Anteil der stärksten möglichen Gegenschläge zurück (`threatKeep` 0,6 bzw. 1,0); Schwer plant beim Angriff einen Haltezuschlag (`holdFactor` 0,25).
  - Volle Planeten behalten höchstens 75 % ihrer Obergrenze und greifen notfalls in Wellen an (ab 35 % des Bedarfs). Ohne diese Regel blockierten sich KIs dauerhaft.
  - Mindestgröße eines Angriffs 3 Schiffe.
- Messwerte nach der Abstimmung: siehe N2.4.

## Umsetzungsdetails N2.4

- Befehle: `npm run sim -- --size m --ai hard,easy --runs 100 --seed 1`, `npm run sim:ladder`, `npm run sim:t2` (20 Partien Mittel – Mittel je Größe, Teil von T2 ab N2.3: `npm run check:t2`). Berichte unter `docs/sim/`.
- Kennzahlen in `src/game/series.ts` und `metrics.ts`. Startplätze wechseln je Partie, Seeds folgen per Hash aus dem Startseed.
- Rechenzeit der vollständigen Leiter (2.400 Partien): 11 s.
- Abstimmung der Stufen (Abweichungen von der Tabelle in REQ-N2.05, alle in `config.ts`):
  - Neue Regel `superiority`: Gegnerische Planeten greift eine Stufe erst an, wenn ihre Gesamtflotte das 1,6- / 1,25- / 1,1-Fache der gegnerischen erreicht oder keine neutralen Planeten mehr bleiben. Ohne die Regel griffen alle Stufen sofort an, und Leicht schlug Mittel und Schwer.
  - Reserve Mittel 40 % statt 25 %, Schwer 25 % statt 10 % (plus Bedrohungsanteil). Haltezuschlag Schwer 0,5.
  - Stillstandsbrecher: Sind alle eigenen Planeten voll, greift Schwer ohne Haltezuschlag an.
- Ergebnis der Leiter (100 Partien je Paarung, 200 für Mittel – Mittel): Schwer – Leicht 87 / 91 / 98 %, Mittel – Leicht 77 / 86 / 94 %, Schwer – Mittel 79 / 90 / 92 % (Klein / Mittel / Groß). Seitenbalance 50 / 47 / 51 %. Alle Stufen schlagen einen passiven Gegner in 100 %. Keine ungültigen Befehle.
- Verfehlt: Median Mittel – Mittel 1,0 / 1,2 / 1,9 Minuten statt 3–5 / 6–10 / 10–15. Weder ±20 % Flugzeit noch Garnisonen ×1,5 oder ×2 verlängerten die Partien nennenswert (Messungen mit 40 Partien je Variante: höchstens +0,4 Minuten). Begründung und Optionen im Ergebnisdokument.

## Umsetzungsdetails N2.5

- Auswahl: Rahmen auf freier Fläche wählt eigene Planeten (Mittelpunkt im Rahmen); gestrichelter Ring und Pulsieren markieren sie. Ein Klick auf freie Fläche oder ein Rechtsklick hebt die Auswahl auf; verlorene Planeten fallen heraus.
- Drücken auf einen ausgewählten Planeten lädt alle mit demselben Anteil (ein Ladering je Quelle); die Zahl zeigt die Summe. Ist das Ziel selbst ausgewählt, sendet es nicht mit.
- Pause: Schaltfläche oben rechts; Simulation und Eingabe ruhen, nur „Fortsetzen“ ist möglich.
- Kräfteleiste oben mittig: Anteil der Gesamtschiffe als Balken, darunter Schiffe und Planeten je Fraktion.

## Abschluss Teil 2

Ergebnisdokument: `docs/ergebnis-n2.md` (umgesetzt, Startwerte, Stufenwerte, Leiter, Abweichungen, offene Fragen).

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
