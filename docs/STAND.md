# Stand Knotenspiel

Branch `proto-0.2` · letztes Inkrement: **N2.3** · Teststufe T2: grün (100 Tests, Build erfolgreich; Bot-Partien siehe unten)

Anforderungen: `docs/anforderungen-n2.md`, Fassung 3. Teil 1 ist abgeschlossen (`docs/ergebnis-n1.md`, Branch `proto-0.1`).

## Inkremente Teil 2

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N2.1 | fertig | Senden durch Laden, Vergleichsmodus `fixed`, Rückmeldeeffekte, gemeinsame Befehlsschnittstelle `send()`, Ereignisse der Simulation; nach Spieltest: Ladezeit 2 s mit Rasten, Tempo, Gefecht über Zeit (REQ-N2.13) |
| N2.2 | fertig | Zufallsgenerator mit Seed, Kartengenerator in drei Größen, Startbildschirm, Seed-Anzeige, gespeicherte Wahl, URL-Parameter `size`, `ai`, `seed` |
| N2.3 | fertig | Gegner-KI in drei Stufen, Ausscheiden, Sieg und Niederlage, Endbildschirm mit Statistik und Verlaufskurve, Debug-Ansicht |
| N2.4 | offen | Bot-Runner, KI-Leiter, Abstimmung (T3) |
| N2.5 | offen | Mehrfachauswahl, Pause, Kräfteanzeige |
| N2.6 | offen (Kann) | Mehrere KI-Gegner, Spielgeschwindigkeit |

## Anforderungen Teil 2

| REQ | Stand | Bot-Tests |
| --- | --- | --- |
| N2.01 Senden durch Laden | umgesetzt auf der Übungskarte | `gesture.test.ts`, `fleet.test.ts`, `hit-test.test.ts`, `params.test.ts` |
| N2.02 Rückmeldung | umgesetzt | `fx.test.ts` |
| N2.13 Gefecht über Zeit | umgesetzt | `battle.test.ts`, `fleet.test.ts` |
| N2.03 Kartengenerator | umgesetzt; Abstimmung der Partiedauer folgt in N2.4 | `gen.test.ts`, `determinism.test.ts` |
| N2.04 Startbildschirm und Seed | umgesetzt | `settings.test.ts` |
| N2.05 Gegner-KI | umgesetzt; Leiter-Zielwerte noch nicht erreicht, Abstimmung in N2.4 | `ai.test.ts` |
| N2.06 Niederlage, Sieg, Endbildschirm | umgesetzt | `step.test.ts` |
| N2.07 Debug-Ansicht | umgesetzt (`?debug=1`) | – |
| N2.08 – N2.12 | offen | – |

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
- Stand der Messung (je 20 Partien, keine ungültigen Befehle): Schwer schlägt Leicht in 55–70 %, Mittel schlägt Leicht in 50–70 %, Schwer schlägt Mittel in 50–85 %. Median Mittel gegen Mittel 1,0 / 1,0 / 1,8 Minuten (Ziel 3–5 / 6–10 / 10–15). Beides wird in N2.4 abgestimmt.

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
