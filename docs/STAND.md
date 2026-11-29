# Stand Knotenspiel

Branch `proto-0.2` · letztes Inkrement: **N2.1** (mit Nachbesserung nach Spieltest) · Teststufe T2: grün (66 Tests, Build erfolgreich)

Anforderungen: `docs/anforderungen-n2.md`, Fassung 3. Teil 1 ist abgeschlossen (`docs/ergebnis-n1.md`, Branch `proto-0.1`).

## Inkremente Teil 2

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N2.1 | fertig | Senden durch Laden, Vergleichsmodus `fixed`, Rückmeldeeffekte, gemeinsame Befehlsschnittstelle `send()`, Ereignisse der Simulation; nach Spieltest: Ladezeit 2 s mit Rasten, Tempo, Gefecht über Zeit (REQ-N2.13) |
| N2.2 | offen | Zufallsgenerator mit Seed, Kartengenerator, Startbildschirm |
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
| N2.03 – N2.12 | offen | – |

## Umsetzungsdetails N2.1

- Ladekurve: 10 % beim Drücken, 100 % nach 2,0 s; an 25/50/75 % je 0,2 s Raste. Marken erreicht nach 233 / 822 / 1411 ms.
- Anzeige: weißer Ladering außerhalb des Füllstandsrings mit Strichen an den Marken, Puls während jeder Raste, Leuchten bei 100 %. Die Zahl der zu sendenden Schiffe steht über dem Ladering, solange der Zeiger auf der Quelle ist, danach am Zeiger bzw. am Zielring.
- Trefferfläche: gezeichneter Radius plus 8 Welteinheiten, mindestens 20 Bildschirmpixel.
- Gefecht: Rate 2 + 0,1 × beteiligte Schiffe pro Sekunde, 1:1-Verluste; Angreifer als Schwarm am Planeten.
- Tempo: Fluggeschwindigkeit 140 Einheiten/s, Produktion 0,5 / 1 / 1,5 Schiffe/s.
- Tests pinnen Spielwerte in `tests/helpers.ts`, damit Abstimmungen die Regeltests nicht brechen.
- Effekte: Rückstoß 220 ms, Ausstoß des Schwarms 300 ms, Aufblitzen 260 ms, Zahlensprung 220 ms, Eroberungswelle 300 ms, Stufenpuls 200 ms. Mit `?fx=0` entfallen auch Stufenpulse, Leuchten und das Pulsieren der Quelle; Ladering und Zahl bleiben, weil REQ-N2.01 sie verlangt.
- Abweichung: Maßgeblich ist der Bestand beim Anwenden des Befehls im nächsten Tick, höchstens 50 ms nach dem Loslassen. Dazwischen kann höchstens ein Schiff hinzukommen.

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
