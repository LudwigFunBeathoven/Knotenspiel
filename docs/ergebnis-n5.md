# Ergebnis Teil 5: Planetentypen (Prototyp v0.5)

Stand: 01.12.2026 · Branch `proto-0.5` (Commits N5.1–N5.5) · Anforderungen: `docs/anforderungen-n5.md` (Fassung 1, E61/E62) · T3 in N5.4, danach T2 grün (222 Unit-Tests) · Spieltest offen

## Kurzfassung

- Werft, Festung (Kampfkraft und Turm), Relais und Hauptplanet sind spielbar, für Mensch und alle KI-Stufen. Alle Muss- und Soll-Anforderungen sind umgesetzt.
- **Leitfrage 1 (unterscheiden sich die Typen?):** Spielerisch ja, wirtschaftlich nein. Mittel mit allen Typen schlägt Mittel nur mit Werften auf Mittel 54 %, auf Groß 36 % (Ziel 55 %). Festung und Relais tragen in KI-Partien weniger als eine Werft. Gebaut werden sie bei Mittel nur zu 5–14 %.
- **Leitfrage 2 (offen und endlich?):** Ja. Auf Groß fällt die Entscheidung bei 36 % der Partie (Ausgangsstand 27 %), die Führung wechselt 6,8-mal (4,9). 97 % der Partien enden in 20 Minuten. Der Hebel sind die Typen selbst: Hauptplanet und vorgegebene Festungen. Der Aufschlag je Planet wirkt kaum (0 / 5 / 10 %: 33 / 36 / 34 %).
- **Leitfrage 3 (ist „tall“ denkbar?):** Nein. Das Tall-Profil gewinnt keine Partie, auf keiner Größe und bei keiner Planetengrenze (3 bis 9).
- Leiter: Leicht- und Passiv-Paarungen erfüllt. Schwer – Mittel verfehlt das Ziel auf Mittel und Groß knapp (57 % / 58 %, Ziel 60 %); in Teil 4 waren es 71 % / 80 %.
- Abgestimmt: Hauptplanet-Stufen 5 / 10 / 20 × Größe statt 10 / 20 / 30. Mit den Vorschlagswerten schlug Mittel mit Ausbau Mittel ohne Ausbau nur 49 / 43 / 56 %; jetzt sind es 62 / 66 / 74 %.

## Umgesetzt

| REQ | Inhalt | Ort |
| --- | --- | --- |
| N5.01–N5.03 | Typen und Stufen, Wirtschaft je Typ, Typwahl, Typwechsel, Kosten mit Aufschlag je Planet | `src/sim/upgrade.ts` |
| N5.04 | Kampfkraft der Festung im Planetengefecht, deterministischer Übertrag | `src/sim/types-effects.ts`, `src/sim/battle.ts` |
| N5.05 | Turm (Radius, Rate, Ziel kleinste Flotte, Ereignis `tower-hit`) | `src/sim/tower.ts` |
| N5.06 | Relaisnetz, eigenes Netz ×1,5, Wegplanung mit Relais | `src/sim/types-effects.ts`, `src/sim/routes.ts` |
| N5.07–N5.08 | Hauptplanet (Stufen, Verlegung, Neuwahl), Eroberung | `src/sim/upgrade.ts` |
| N5.09 | Vorgegebene Typen im Generator, Symmetrieprüfung | `src/gen/presets.ts`, `src/gen/rules.ts` |
| N5.10 | Typkennzahlen im Bot-Bericht | `src/game/upgrade-stats.ts`, `tools/report.ts` |
| N5.11–N5.12 | Baumenü mit Typen, Untermenü, Verlegung, Wirkungssatz; Plaketten, Turmradius, Turmstrahl, Relaisrouten | `src/input/upgrade-buttons.ts`, `src/ui/effect-text.ts`, `src/render/` |
| N5.13–N5.15 | KI: Typwahl je Stufe, Wechsel, Hauptplanet, Angriffsbedarf mit Festung, Turmverluste, Zeitleiste mit Turm | `src/ai/type-choice.ts`, `src/ai/capital-plan.ts`, `src/ai/upgrade-plan.ts`, `src/ai/builder.ts` |
| N5.16–N5.18 | Leiter, Messläufe, Spieltestbogen | `docs/sim/n5*/`, `docs/spieltest-n5.md` |
| N5.19 | Tall-Profil, Probe | `src/ai/controller.ts`, `tools/sim.ts`, `docs/sim/n5-tall/` |
| N5.20 | Debug: Bauplan mit Typbewertung, Hauptplanet, Türme auf Angriffswegen | `src/ui/debug.ts`, `src/render/debug.ts` |
| N5.21 | Hinweis und vorgegebene Festung auf der Übungskarte | `src/main.ts`, `src/data/map-01.json` |

## Nicht umgesetzt oder offen

- Spieltest (REQ-N5.18 und alle [Mensch]-Kriterien): Bogen in `docs/spieltest-n5.md`; die Bauzeit bleibt bis dahin 3 s.
- `docs/entscheidungen-n5.md` liegt nicht im Repository; maßgeblich war die Entscheidungstabelle in `docs/anforderungen-n5.md`.

## Werte

| Wert | Vorschlag | Stand | Begründung |
| --- | --- | --- | --- |
| Wirtschaft je Stufe | Werft +50 %/+50 %, Festung und Relais +10 %/+10 %, Hauptplanet +50 %/+100 % | unverändert | E48 |
| Kampfkraft, Turm | ×1,25 / ×1,5; Radius 100 / 140; 0,5 / 1 Schiff/s | unverändert | E51, E52 |
| Relais, Grundtempo | ×1,5, 1 / 2 Knoten; eigenes Netz ×1,5 | unverändert | E53, E54 |
| Kosten Stufe 1 / 2, Typwahl, Wechsel | 10 / 20 × Größe | unverändert | REQ-N5.03 |
| Hauptplanet Stufe 1 / 2 / 3 | 10 / 20 / 30 × Größe | **5 / 10 / 20 × Größe** | A1 |
| Verlegung, Neuwahl | 20 / 40 × Größe | unverändert | E49, E50 |
| Aufschlag | +5 % je Planet über den ersten | unverändert | E55; Messlauf ohne klaren Effekt |
| Vorgegebene Typen | 20 %, Mischung 40/40/20, Garnison +10 × Größe | unverändert | E45 |

KI (`config.ai`, `config.ai.levels`): Schwer bewertet Festungen mit Gewicht 0,3, Relais mit 3 (A4); Mittel wechselt eine Festung nach 60 s im Hinterland zur Werft; Schwer wechselt ab 50 % Mehrwert.

## KI-Leiter (T3)

`docs/sim/n5/2026-12-01-leiter.md`, 100 Partien je Paarung, 200 für die Mittel-Paarungen, Rechenzeit 500 s (Soll < 420 s verfehlt). Ein Entscheidungsschritt von Schwer auf Groß bleibt unter 2 ms (`tests/ai.test.ts`).

| Größe | Schwer – Leicht | Mittel – Leicht | Schwer – Mittel | M – M Median | Ende in 20 min | Startplatz 1 | M – M ohne Ausbau | M – M nur Werften |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ziel | 80 % | 65 % | 60 % | ≥ 1,3 / 1,8 / 2,7 min | 90 % | 40–60 % | 60 % | 55 % (Klein Beobachtung) |
| Klein | 99 % | 100 % | 60 % | 4,0 min | 96 % | **39 %** | 62 % | 51 % |
| Mittel | 100 % | 100 % | **57 %** | 5,2 min | 100 % | 51 % | 66 % | **54 %** |
| Groß | 100 % | 100 % | **58 %** | 8,7 min | 97 % | 43 % | 74 % | **36 %** |

Typzielwerte: Hauptplanet gegen Passiv im Median mindestens Stufe 2 auf allen Stufen und Größen außer Leicht auf Klein (Stufe 1). Typmix (Werft / Festung / Relais): Mittel auf Mittel 81 / 10 / 9 %, auf Groß 80 / 7 / 14 %; Schwer auf Mittel 84 / 7 / 9 %, auf Groß 65 / 24 / 11 %. Ziel je Typ mindestens 10 %: nur Schwer auf Groß erfüllt es.

Kennzahlen Mittel – Mittel auf Groß: 9–10 % der Produktion in Bauten, 11 Typen je Partie und Seite, Turmtreffer 9 pro Minute, 36 % der Flugstrecke auf Relaisrouten, Aufschlag beim Bau im Median ×1,7, Hauptplanet zu Minute 3 und 8 im Median auf Stufe 3. Vorgegebene Typen werden zu 90–100 % erobert, im Median nach 98–139 s; neutrale Festungen bleiben also nicht liegen.

## Messläufe (REQ-N5.17)

Je 200 Partien Mittel – Mittel je Größe; Tabellen und Befunde in `docs/sim/n5-aufschlag/`, `n5-festung/`, `n5-grundtempo/` (jeweils `README.md`).

| Groß | Entscheidung bei | Führungswechsel | Median | P90 | Ende in 20 min |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ausgangsstand (Teil 4) | 27 % | 4,9 | 8,2 min | 13,1 min | 97 % |
| Standard (5 %, Festung komplett, ×1,5) | 36 % | 6,8 | 8,7 min | 14,4 min | 96 % |
| Aufschlag 0 % | 33 % | 7,0 | 9,6 min | 13,7 min | 97 % |
| Aufschlag 10 % | 34 % | 6,3 | 9,2 min | 13,4 min | 99 % |
| Festung ohne Turm | 33 % | 6,2 | 9,2 min | 13,8 min | 98 % |
| Festung mit Kampfkraft ×1,0 | 34 % | 6,7 | 9,3 min | 16,1 min | 98 % |
| Eigenes Netz ×1,6 | 33 % | 6,9 | 9,2 min | 14,3 min | 98 % |

- **Aufschlag:** Auf „Entscheidung bei“ und Dauer wirkt er nicht messbar (Unterschiede im Rauschen, etwa ±3 Punkte). Der Aufschlag je Planet ist schwächer als der Aufschlag je Stufe in Teil 4; die Partien bleiben trotzdem endlich.
- **Festung:** Turm und Kampfkraft verschieben die Entscheidung auf Groß je um 2–3 Punkte nach hinten. Die Dauer treiben sie kaum. Ohne Kampfkraft steigt das P90 sogar.
- **Grundtempo (E54):** kein messbarer Unterschied zwischen ×1,5 und ×1,6.

## Tall-Probe (REQ-N5.19)

`docs/sim/n5-tall/`: Mittel-Tall gegen Mittel, je 200 Partien.

| Größe | Grenze | Sieg Tall | Remis | Planeten Tall / Mittel (Median) | Hauptplanet Tall |
| --- | ---: | ---: | ---: | ---: | ---: |
| Klein | 3 | 0 % | 17 | 3 / 5 | Stufe 3 |
| Mittel | 5 | 0 % | 0 | 5 / 9 | Stufe 3 |
| Groß | 5 / 7 / 9 | 0 % | 0 | 6–9 / 15–17 | Stufe 3 |

„Tall“ ist mit dem heutigen Regelwerk nicht konkurrenzfähig: Das breite Reich hält zwei- bis dreimal so viele Planeten. Eine beste Grenze lässt sich nicht bestimmen, weil alle bei 0 % liegen. Die Annahme in Abschnitt 6 der Anforderungen bestätigt sich deutlicher als erwartet.

## Abweichungen und Auslegungen

- **A1 Hauptplanet-Stufen 5 / 10 / 20 × Größe** statt 10 / 20 / 30. Mit den Vorschlagswerten verfehlte die Paarung „ohne Ausbau“ das Ziel deutlich (49 / 43 / 56 %). Getestet wurden auch Aufschlag 0 % (70 / 68 %) und eine stärkere Hauptplanet-Produktion (87 / 84 %). Die Kostensenkung berührt keine PO-Entscheidung und liegt dazwischen.
- **A2 Mittel baut Festungen nur auf Engpässen an der Gegnergrenze** (E17), nicht an der weiten Front (E16), die auch Planeten neben Neutralen umfasst. Mit der weiten Front schlug Mittel „nur Werften“ 38–47 %, mit der Gegnergrenze 53–55 %.
- **A3 Ansparen auf den Hauptplaneten** nur bei Mittel und erst, wenn der Hauptplanet im Hinterland liegt. Ansparen auf dem Startplaneten während der Ausbreitung kostete Mittel gegen Schwer 20–30 Punkte. Bei Schwer kostete Ansparen auch im Hinterland 5–10 Punkte gegen Mittel; Schwer baut den Hauptplaneten nach Bewertung.
- **A4 Bewertung von Schwer:** Festung = Produktionsgewinn + Drohung × Engpass × (Kampfkraft − 1 + Turmrate) je Minute × 0,3; Relais = Produktionsgewinn + gesparte Flugzeit × Produktion der Planeten in Reichweite je Minute × 3. Höhere Gewichte ließen Schwer viele Festungen oder Relais bauen und verlieren (bis 8 % gegen Mittel). Schwer nur mit Werften schlägt Mittel 62–69 %, mit eigener Typwahl 57–58 %.
- **A5 Leicht ohne Reservebedingung:** Die in Teil 4 eingeführte Reserve beim Bau (A2 dort) ließ Leicht mit dem Aufschlag je Planet fast nichts mehr bauen.
- **A6 Turm in der Zeitleiste:** Er trifft dort nur die Belagerer der Festung selbst; Flotten im Anflug bleiben außen vor (Abweichung höchstens etwa ein Schiff je Flotte im Radius).
- **A7 Wegplanung um Türme:** Die Simulation plant die Wege selbst (`send`). Die KI „meidet“ Turmradien daher über die Wahl der Quelle (eine Quelle mit Turm auf dem Weg gilt als 20 % langsamer) und schickt die erwarteten Turmverluste mit.
- **A8 Tall-Profil:** Rückeroberung bleibt erlaubt; nach Erreichen der Grenze baut das Profil auf allen eigenen Planeten, nicht nur im Hinterland.
- **Widerspruch REQ-N5.09:** Auf Klein ergibt „mindestens ein vorgegebener Typ je Seite“ bei 6–8 Planeten ohne Startplaneten 25–33 % vorgegebene Typen, über der Spanne von 15–25 %. Mittel 18–20 %, Groß 19–21 % liegen in der Spanne. Auf Klein ist der vorgegebene Typ nach der Mischungsregel immer eine Festung.
- **Widerspruch REQ-N5.13 / N5.16:** „Auslöser und Ort wie Teil 4“ (Mittel nur Hinterland) und „Festung an der Front mit Engpass“ widersprechen sich. Festungen an Frontengpässen baut Mittel nach den Angriffen, wie Schwer in Teil 4.
- **Konflikt zwischen den Zielen:** Jedes Mehr an Festungen und Relais senkte in den Probeläufen die Siegquote gegen Werft-Spieler. „Jeder Typ mindestens 10 %“ und „Schwer – Mittel 60 %“ bzw. „nur Werften 55 %“ waren gleichzeitig nicht erreichbar; die Abstimmung hat die Siegquoten vorgezogen.

## Entscheidungen des PO zum Ergebnis (01.12.2026)

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E63 | Stärke von Festung und Relais | Stärken, mit Schwerpunkt auf der Sonderwirkung: z. B. höhere Feuerrate der Festung auf Stufe 2. Denkbar: Festung und Relais steigern je Stufe nicht die Produktion, wohl aber die Obergrenze. Umsetzung und Messung in der nächsten Runde (Paarung „nur Werften“). |
| E64 | Tall | Eigene Hebel in Teil 6 (E58 bestätigt) |
| E65 | Hauptplanet-Stufen | 5 / 10 / 20 × Größe übernommen (A1) |
| E66 | Festungen der KI | Nur an Engpässen der Gegnergrenze (A2) |

Offen bleibt die Bauzeit (Spieltest). Vorgemerkt für die nächste Runde: Die Bauzeit soll mit jeder Stufe eines Ausbaus steigen (Wunsch des PO).

## Vorschlag für das Änderungsprotokoll im Konzept

> **v0.5 (01.12.2026):** Der generische Ausbau wird durch Planetentypen ersetzt: Werft (Produktion und Obergrenze +50 % je Stufe), Festung (Kampfkraft ×1,25 / ×1,5, Turm), Relais (eigene Routen ×1,5) und Hauptplanet auf dem Startplaneten (drei Stufen, einmal verlegbar, Neuwahl nach Verlust). Etwa 20 % der Planeten tragen vorgegebene Typen. Aufschlag 5 % je Planet. Die Partien auf Groß bleiben länger offen (Entscheidung bei 36 % statt 27 %). In KI-Partien bleibt die Werft der stärkste Typ, „tall“ gewinnt nicht.
