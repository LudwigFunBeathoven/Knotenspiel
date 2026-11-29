# Stand Knotenspiel

Branch `proto-0.2` · letztes Inkrement: **N2.2** · Teststufe T2: grün (85 Tests, Build erfolgreich)

Anforderungen: `docs/anforderungen-n2.md`, Fassung 3. Teil 1 ist abgeschlossen (`docs/ergebnis-n1.md`, Branch `proto-0.1`).

## Inkremente Teil 2

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N2.1 | fertig | Senden durch Laden, Vergleichsmodus `fixed`, Rückmeldeeffekte, gemeinsame Befehlsschnittstelle `send()`, Ereignisse der Simulation; nach Spieltest: Ladezeit 2 s mit Rasten, Tempo, Gefecht über Zeit (REQ-N2.13) |
| N2.2 | fertig | Zufallsgenerator mit Seed, Kartengenerator in drei Größen, Startbildschirm, Seed-Anzeige, gespeicherte Wahl, URL-Parameter `size`, `ai`, `seed` |
| N2.3 | offen | Gegner-KI, Niederlage, Endbildschirm, Debug-Ansicht |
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
| N2.05 – N2.12 | offen | – |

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

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
