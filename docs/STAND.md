# Stand Knotenspiel

Branch `proto-0.3` · letztes Inkrement: **N3.1** · T2 grün (123 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n3.md`. Teil 1 und 2 sowie der Routenversuch sind über Pull Request #1 in `main` (gemergt am 30.11.2026).

## Inkremente Teil 3

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N3.1 | fertig | Routen als Standard, Gefechte über Zeit auf Routen, Produktion unter Belagerung, Raumfaktor wählbar (`--space`), Vergleichsmodus `fixed` entfernt, Messlauf zur Belagerung |
| N3.2 | offen | KI-Lagebild, Zeitleiste, neue Kennzahlen, Debug-Ansicht |
| N3.3 | offen | Umverteilung an die Front, Angriffe und Verteidigung über Routen |
| N3.4 | offen | Raumfaktor festlegen, Leiter (T3), Partiedauer, Spieltestbogen |
| N3.5 | offen | Spielgeschwindigkeit, Hinweis Übungskarte |

## Anforderungen Teil 3

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N3.01 Routen als Standard | umgesetzt | `routes.test.ts` |
| N3.02 Raumfaktor | wählbar per `config.routes.spaceFactor` und `--space`; Standard bleibt 0,4 bis N3.4 | – |
| N3.03 Gefecht über Zeit auf Routen | umgesetzt | `routes.test.ts` (Gegenverkehr, Einholen, Blockade, Anschluss, Fortsetzen, Gleichstand, freier Raum, Determinismus) |
| N3.04 Produktion unter Belagerung | umgesetzt (`battle.siegeProduction`) | `battle.test.ts`; Messlauf unten |
| N3.14 `fixed` entfernt | umgesetzt | `params.test.ts`, `gesture.test.ts` |
| N3.05 – N3.13, N3.15 | offen | – |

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

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
