# Stand Knotenspiel

> Branch `versuch-cluster`: Versuch Cluster-Karten auf Basis von `main` (v0.3). Bericht: `docs/versuch-cluster.md`. Kein Inkrement von Teil 3.

Branch `proto-0.3` · letztes Inkrement: **N3.5** · 144 Tests und Build grün; T3 aus N3.4: 141 Tests, Build, vollständige KI-Leiter bei Raumfaktor 0,2 erfüllt (`docs/sim/n3-nachher/raum-0.2/`)

Anforderungen: `docs/anforderungen-n3.md`. Teil 1 und 2 sowie der Routenversuch sind über Pull Request #1 in `main` (gemergt am 30.11.2026).

Ergebnis Teil 3: `docs/ergebnis-n3.md` (mit Entscheidungen E17–E22). Spieltest Mensch gegen Mittel: `docs/spieltest-n3.md` (offen).

## Inkremente Teil 3

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N3.1 | fertig | Routen als Standard, Gefechte über Zeit auf Routen, Produktion unter Belagerung, Raumfaktor wählbar (`--space`), Vergleichsmodus `fixed` entfernt, Messlauf zur Belagerung |
| N3.2 | fertig | KI-Lagebild, Zeitleiste, neue Kennzahlen, Debug-Ansicht, Vorher-Messung |
| N3.3 | fertig | Umverteilung an die Front, Angriffe und Verteidigung über Routen, Bedrohungen aus der Zeitleiste |
| N3.4 | fertig | Raumfaktor 0,2 als Standard, Leiter (T3) erfüllt, Partiedauer über der Untergrenze, Spieltestbogen `docs/spieltest-n3.md` |
| N3.5 | fertig | Spielgeschwindigkeit 1× und 2×, Hinweis auf der Übungskarte |

## Anforderungen Teil 3

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N3.01 Routen als Standard | umgesetzt | `routes.test.ts` |
| N3.02 Raumfaktor | 0,2 Standard (Leiter hält; Rückfallstufen nicht nötig) | KI-Leiter |
| N3.03 Gefecht über Zeit auf Routen | umgesetzt | `routes.test.ts` (Gegenverkehr, Einholen, Blockade, Anschluss, Fortsetzen, Gleichstand, freier Raum, Determinismus) |
| N3.04 Produktion unter Belagerung | umgesetzt (`battle.siegeProduction`) | `battle.test.ts`; Messlauf unten |
| N3.14 `fixed` entfernt | umgesetzt | `params.test.ts`, `gesture.test.ts` |
| N3.05 KI-Lagebild | umgesetzt, in Zielbewertung und Quellenwahl genutzt | `situation.test.ts` |
| N3.06 Zeitleiste | umgesetzt; Überschuss und Bedrohungen bei Mittel und Schwer | `forecast.test.ts` |
| N3.11 Kennzahlen | umgesetzt (Bot-Bericht, Abschnitt Geländekennzahlen) | `series.test.ts` |
| N3.12 Debug-Ansicht | umgesetzt (Engpassring, Front, Umverteilungspfeile) | – |
| N3.07 Umverteilung | umgesetzt | `network.test.ts` |
| N3.08 Angriffe und Verteidigung über Routen | umgesetzt | `network.test.ts` |
| N3.09 Leiter und Abstimmung | alle Muss-Werte erfüllt; Rechenzeit 211 s (Soll nach E20 < 5 min) | KI-Leiter, `ai.test.ts` |
| N3.10 Partiedauer | Untergrenze im Bot-Lauf erfüllt; Spieltest offen | KI-Leiter, `docs/spieltest-n3.md` |
| N3.13 Spielgeschwindigkeit | umgesetzt (`src/game/clock.ts`) | `clock.test.ts` |
| N3.15 Hinweis Übungskarte | umgesetzt (10 s am unteren Rand) | – |

## Umsetzungsdetails N3.1

- Gefechte auf Routen (`src/sim/route-battle.ts`): Flotten bleiben Flotten und werden gehalten (`battleId`). Begegnung, wenn sich die Reihenfolge zweier feindlicher Flotten auf derselben Route innerhalb eines Ticks umkehrt (Gegenverkehr oder Einholen); Treffpunkt linear interpoliert. Wer eine laufende Stelle passieren würde, hält dort und tritt bei. Verluste werden der zuerst eingetroffenen Flotte einer Seite abgezogen. Nach dem Ende fliegen die Überlebenden ihren geplanten Weg weiter.
- Ablauf je Tick: Bewegen (mit Blockade) → Begegnungen → Abschnittsenden → Routengefechte → Planetengefechte → Produktion.
- Wegplanung über eine je Karte vorberechnete Topologie (Index, Nachbarn, Abstände); dreimal schneller als im Versuch.
- Messlauf Belagerung (Raumfaktor 0,4, je 200 Partien Mittel – Mittel, Berichte in `docs/sim/n3-belagerung/`):

| Kennzahl (Klein / Mittel / Groß) | ohne Weiterproduktion | mit Weiterproduktion |
| --- | --- | --- |
| Median Dauer | 1,3 / 1,8 / 2,7 min | 1,5 / 2,7 / 5,8 min |
| 90. Perzentil | 1,8 / 2,8 / 5,5 min | 2,4 / 4,3 / 10,5 min |
| Besitzwechsel pro Minute | 12,1 / 14,5 / 19,7 | 9,0 / 10,6 / 12,3 |
| Führungswechsel je Partie | 1,6 / 2,1 / 2,8 | 1,7 / 2,5 / 4,0 |
| Entscheidung bei | 52 / 40 / 29 % | 50 / 35 / 37 % |
| Über 20 min | 0 / 0 / 1 % | 0 / 0 / 2 % |

## Umsetzungsdetails N3.2

- Lagebild (`src/ai/situation.ts`): je Karte einmal Routendistanzen und Engpasswert (Betweenness nach Brandes auf dem gewichteten Routengraph, Anteil der kürzesten Wege aller Planetenpaare durch den Planeten); oberstes Fünftel = Engpässe. Je Entscheidung Front (Route zu einem fremden Planeten, auch neutral, Entscheidung E16, oder gegnerische Planeten innerhalb von 4 s Routenflug bzw. anfliegende Flotten), Hinterland, Bedarf je Frontplanet und die Zahl eigener Teilnetze, die ein Ziel verbindet.
- Zeitleiste (`src/ai/forecast.ts`): je Planet Tick für Tick mit denselben Funktionen wie die Simulation (`siegeTick`, `productionTick`); Ankünfte aus der exakten Restflugzeit je Abschnitt. Überschuss = kleinster Bestand im Horizont, 0 wenn der Planet fällt. Flotten in Routengefechten bleiben außen vor.
- Gefechts- und Produktionsschritt sind dafür als reine Funktionen aus der Simulation herausgezogen; die Simulation nutzt dieselben.
- Kennzahlen (REQ-N3.11) in `src/game/match.ts` und `series.ts`; im Bericht je Seite A / B: Sendungen und Schiffe durch den freien Raum, Anteil der Planetenschiffe auf Frontplaneten (sekündlich gemittelt), verfallene Produktion; je Partie: Gefechte auf Routen und Besitzwechsel an Engpässen pro Minute.
- Der 2-ms-Test misst jetzt das 95. Perzentil von 60 Entscheidungen; das Maximum schwankte unter Last paralleler Testprozesse.

## Umsetzungsdetails N3.5

- Spielgeschwindigkeit: Schaltflächen 1× und 2× neben der Pause; `GameClock` rechnet bei 2× doppelt so viele Ticks je Echtzeitsekunde. Die Ladezeit der Sendegeste bleibt Echtzeit; Endbildschirm und Spieltest messen Spielzeit (Ticks).
- Übungskarte: Beim Start erscheint 10 s lang „Schiffe fliegen über Routen. Durch fremde Planeten führt kein Weg.“

## Umsetzungsdetails N3.4

- Raumfaktor 0,2 ist Standard; die Leiter hält, die Rückfallstufen 0,25 und 0,3 waren nicht nötig.
- Abstimmung (Abweichungen von den Werten aus Teil 2, alle in `config.ts`): Sicherheitsmarge Mittel 0,75 statt 0,25 (sonst Patt auf Groß, 20–25 % der Partien Mittel – Mittel über 20 Minuten); Schwer behält 0,6 statt 1,0 der Gegenschlag-Stärke zurück und plant 0,25 statt 0,5 Haltezuschlag; neuer Stillstandsbrecher: Sind mindestens 50 % der eigenen Planeten voll, entfällt die Überlegenheitsschwelle.
- Koordinationsart `timed` entfernt; Schwer sammelt (`gather`).
- Rechenzeit: Zeitleiste mit geschlossenem Pfad für Planeten ohne Ankünfte und Gefechte; Gegenschlag-Schätzung über die vorberechneten Routendistanzen statt eigener Wegplanung je gegnerischem Planeten; Gegenschläge je Entscheidung zwischengespeichert. Große Partie Schwer – Mittel 4,1 s → 2,2 s.
- Bot-Bericht prüft statt des Zielkorridors die Untergrenze aus REQ-N3.10.

Leiter bei Raumfaktor 0,2 (100 Partien je Paarung, 200 für Mittel – Mittel, Klein / Mittel / Groß):

| Ziel | Ergebnis | Zielwert |
| --- | --- | --- |
| Schwer – Leicht | 95 / 97 / 100 % | ≥ 80 % |
| Mittel – Leicht | 94 / 100 / 100 % | ≥ 65 % |
| Schwer – Mittel | 65 / 82 / 92 % | ≥ 60 % |
| Mittel – Mittel: Ende in 20 min | 100 / 100 / 93 % | ≥ 90 % |
| Mittel – Mittel: Startplatz 1 | 49 / 47 / 46 % | 40–60 % |
| Jede Stufe – Passiv | 100 % | 100 % |
| Median Mittel – Mittel | 2,5 / 4,4 / 11,1 min | ≥ 1,3 / 1,8 / 2,7 min |
| Führungswechsel Mittel – Mittel | 2,4 / 3,6 / 3,8 | Beobachtung |
| Entscheidung bei | 48 / 45 / 22 % | Beobachtung |

## Umsetzungsdetails N3.3

- KI (`src/ai/controller.ts`) arbeitet je Entscheidung mit einem Lagebild, der Zeitleiste und – bei Schwer – den Trennplaneten des Gegners (`src/ai/network.ts`).
- Stufenwerte (neu in der Konfiguration): Leicht `terrain none`, keine Umverteilung, freier Raum egal, keine Zeitleiste. Mittel `terrain front`, Umverteilung zum nächsten Frontplaneten, meidet freien Raum, Zeitleiste 10 s. Schwer `terrain full`, Umverteilung nach Bedarf und Engpass, meidet freien Raum, Zeitleiste 20 s, Koordination `gather`.
- Angriffe: Quellen nur Frontplaneten (Mittel, Schwer); erwartete Garnison plus feindliche Flotten auf dem geplanten Weg; freier Raum nur, wenn mindestens 30 % schneller als der Routenweg oder kein Routenweg besteht. Zielwert × (1 + 0,5 je zusätzlich verbundenem eigenen Teilnetz); Schwer zusätzlich × (1 + normierter Engpasswert) und × 2 für Planeten, deren Verlust das gegnerische Netz trennt.
- Sammeln (Schwer): Kommen mehrere Quellen nicht innerhalb von 1,5 s an, ziehen sie Schiffe auf der zielnächsten Quelle zusammen; das Ziel erhält 10 s doppelten Wert.
- Verteidigung: Mittel und Schwer leiten Bedrohungen aus der Zeitleiste ab (ein Planet gilt als bedroht, wenn er in der Vorhersage fällt; Fehlbedarf = Schiffe des Angreifers nach dem Fall + 1). Schwer räumt nur, was laut Vorhersage fällt. Mit der alten Bedrohungsschätzung räumte Schwer unter der neuen Belagerungsregel haltbare Planeten und gewann gegen Mittel nur 0–8 %.
- Eigene Engpässe an der Front: Schwer hält mindestens 30 % der Schiffe.
- Probe (40 Partien je Paarung, Startseed 11): Raum 0,2 – Schwer–Leicht 95 / 95 / 98 %, Mittel–Leicht 95 / 98 / 100 %, Schwer–Mittel 75 / 63 / 68 %, Median Mittel–Mittel 2,5 / 4,6 / 12,8 min, davon über 20 min 0 / 0 / 25 %. Raum 0,4 – Schwer–Mittel 85 / 78 / 83 %, über 20 min 3 / 5 / 20 %. Die Abstimmung auf ≥ 90 % Spielende folgt in N3.4.

## Vorher-Messung (Stand N3.2, KI noch ohne Geländewissen)

Vollständige Leiter je Raumfaktor: `docs/sim/n3-vorher/raum-0.4/`, `docs/sim/n3-vorher/raum-0.2/`.

| Ziel (Klein / Mittel / Groß) | Raum 0,4 | Raum 0,2 |
| --- | --- | --- |
| Schwer – Leicht (≥ 80 %) | 76 / 87 / 99 % | 78 / 80 / 68 % |
| Mittel – Leicht (≥ 65 %) | 92 / 99 / 99 % | 95 / 96 / 100 % |
| Schwer – Mittel (≥ 60 %) | 54 / 68 / 56 % | 47 / 41 / 18 % |
| Median Mittel – Mittel | 1,5 / 2,7 / 5,8 min | 1,7 / 3,6 / 6,4 min |
| Rechenzeit der Leiter | 149 s | 160 s |

- Sendungen durch den freien Raum (Schwer / Leicht, Raum 0,4): 29 / 44 %, 46 / 56 %, 47 / 66 %.
- Anteil der Schiffe auf Frontplaneten liegt bei allen Stufen zwischen 63 und 98 %, bei Leicht am höchsten. Mit der Frontdefinition E16 (neutrale Nachbarn zählen) ist fast jeder Planet Front; die Kennzahl unterscheidet wenig.
- Verfallene Produktion Mittel – Mittel, Groß: 30 % (Raum 0,4).

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
