# Stand Knotenspiel

Branch `proto-0.4` · letztes Inkrement: **N4.2** · T2 grün (176 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n4.md` (Fassung 2). Teil 1–3 und die Clusterkarten sind in `main` (Pull Requests #1–#3). Ausgangsstand für Teil 4: Leiter `docs/sim/versuch-cluster/`.

## Inkremente Teil 4

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N4.1 | fertig | Ausbaustufen, Kosten mit Aufschlag, Bauzeit, Verlust bei Eroberung, Hauptstadt, Kennzahlen; Bot-Runner-Optionen |
| N4.2 | fertig | Schaltflächen am Planeten, Anzeige von Stufe, Hauptstadt und Bau, Bauzeit per URL |
| N4.3 | offen | KI-Ausbau, KI-Hauptstadt, Ziele und Zeitleiste mit Ausbau, Debug |
| N4.4 | offen | Leiter (T3), Messläufe, Spieltestbogen |
| N4.5 | offen | Hinweis auf der Übungskarte |

## Anforderungen Teil 4

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N4.01 Ausbaustufen | umgesetzt (`rateOf`, `capOf`) | `upgrade.test.ts` |
| N4.02 Kosten mit Aufschlag | umgesetzt | `upgrade.test.ts` |
| N4.03 Bauzeit | umgesetzt | `upgrade.test.ts`, `clock.test.ts` |
| N4.04 Verlust bei Eroberung | umgesetzt (`captureLoss` in `siegeTick`) | `upgrade.test.ts` |
| N4.05 Hauptstadt | umgesetzt (`final`, `rebuild`) | `upgrade.test.ts` |
| N4.06 Kennzahlen | umgesetzt (Bot-Bericht „Ausbaukennzahlen“) | `upgrade-stats.test.ts` |
| N4.07 Bedienung | umgesetzt (`src/input/upgrade-buttons.ts`) | `upgrade-buttons.test.ts` |
| N4.08 Anzeige | umgesetzt (`src/render/upgrades.ts`) | – |
| N4.09 Bauzeit per URL | umgesetzt (`?build=2…5`, Endbildschirm nennt die Bauzeit) | `params.test.ts` |
| N4.10 – N4.17 | offen | – |

## Umsetzungsdetails N4.1

- `src/sim/upgrade.ts`: Multiplikator m = 1 + 0,5 × Stufe (+1 Hauptstadt); `rateOf`/`capOf` ersetzen alle direkten Zugriffe auf Rate und Obergrenze nach Größe (Simulation, Zeitleiste, KI, Anzeige).
- Befehl `{ type: 'upgrade', owner, planet, kind: 'level' | 'capital' }`, ausgeführt über `orderUpgrade` mit Prüfung (eigener Planet, kein laufender Bau, kein Gefecht, höchste Stufe, Hauptstadt verfügbar, Bestand deckt Kosten).
- Aufschlag: +20 % je gehaltener oder im Bau befindlicher Stufe der Fraktion (Hauptstadt zählt nicht), aufgerundet.
- Bau: Ende nach `buildTime` × 20 Ticks (Hauptstadt doppelt); Ereignis `build-end` im Tick, in dem der Zähler 0 erreicht; die neue Stufe gilt ab dem folgenden Tick. Ablauf je Tick: Befehle → Bewegen → Begegnungen → Abschnittsenden → Routengefechte → Planetengefechte → Bau → Produktion.
- Eroberung: `captureLoss` in `siegeTick` (gemeinsam mit der Zeitleiste): Stufe −1 (oder alle), Hauptstadt erlischt, Bau bricht ab; Ereignisse `build-abort`, `level-capture`. Hauptstadtwahl je Fraktion: `open`, `done` (fertig oder bei `final` verloren), `rebuild` (verloren, neue Wahl zu doppelten Kosten).
- Kennzahlen (`src/game/upgrade-stats.ts`): Anteil der Produktion in Ausbau, Bauten pro Minute, mittlere Stufe, Hauptstadt (Anteil, Zeitpunkt, Startplanet, Größe, Gegnergrenze, Verlust), Stufen verloren/übernommen, Sieg der ersten Hauptstadt.
- Bot-Runner: `--escalation`, `--level-loss`, `--capital-loss`, `--build`, `--no-upgrade a|b|ab`. Die KI baut bis N4.3 nicht aus.

## Umsetzungsdetails N4.2

- Schaltflächen: Beim Überfahren eines eigenen Planeten erscheinen oben rechts „St. n“ mit Kosten und oben links ein Stern mit den Hauptstadtkosten (solange die Fraktion keine Hauptstadt hat). Abstand = Trefferradius des Planeten + Radius der Schaltfläche; Radius = `input.minHitRadiusPx`. Sie bleiben sichtbar, solange der Zeiger auf ihnen liegt, und verschwinden während des Ladens. Ausgegraut, wenn der Befehl ungültig wäre (Bestand, Bau, Gefecht); ein Klick darauf gibt keinen Befehl. Während des Baus zeigen sie den Fortschritt.
- Anzeige für alle Fraktionen: goldene Punkte über dem Planeten je Stufe, Stern für die Hauptstadt, goldener Fortschrittsring während des Baus; Bauende mit goldener Welle, Abbruch mit grauem Aufblitzen. Der Füllstandsring folgt der Obergrenze mit Multiplikator.
- `?build=<s>` setzt die Bauzeit zwischen 2 und 5 s; der Endbildschirm nennt sie.

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
