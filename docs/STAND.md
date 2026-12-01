# Stand Knotenspiel

Branch `proto-0.6` · letztes Inkrement: **N6.1** · T2 grün (232 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n6.md` (Fassung 2, mit E82). Teil 1–5 sind in `main` (Pull Requests #1–#5). Ausgangsstand: Leiter `docs/sim/n5/`. Ergebnis Teil 5: `docs/ergebnis-n5.md`.

## Inkremente Teil 6

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N6.1 | fertig | Festung und Relais neu (E68, Varianten), Bauzeit je Stufe, vorgegebene Typen auf Klein, paralleler Bot-Runner |
| N6.2 | offen | KI-Typbewertung Schwer, Anzeige, Kennzahlen |
| N6.3 | offen | Leiter, Messläufe, Variantenwahl, Tall-Beobachtung (T3) |
| N6.4 | offen | Invarianten, Dauertest, Startplatz Klein, Code-Hygiene, Spieltestbogen (T3, **Halt**) |
| N6.5 | offen | Korrekturen aus dem Spieltest, Dokumentation, Grundbauzeit (T3) |
| N6.6 | offen | Übernahme nach `main`, Tag v0.6.0 (nach Freigabe) |

## Anforderungen Teil 6

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N6.01 Festung neu | umgesetzt: Obergrenze +20 % je Stufe; Turmrate als Konfiguration, Standard F1 (0,75 / 2) bis zur Wahl in N6.3 | `n6-types.test.ts` |
| N6.02 Relais neu | umgesetzt: Obergrenze +20 %; `relay.factor` und `relay.attackFactor` (R0 1,5/1; R1 1,5/1,5; R2 2/1), Standard R1 bis zur Wahl | `n6-types.test.ts`, `relay.test.ts` |
| N6.03 Bauzeit je Stufe | umgesetzt (`upgrade.buildTimeScaling`, Standard `linear`) | `n6-types.test.ts` |
| N6.04 Klein | umgesetzt (Typ je Platz nach Mischung gezogen) | `n6-types.test.ts`, `gen.test.ts` |
| N6.05 Paralleler Bot-Runner | umgesetzt (`tools/parallel.ts`, `--workers`, neue Optionen) | `n6-types.test.ts` |
| N6.06 – N6.18 | offen | – |

## Umsetzungsdetails N6.1

- Konfiguration aufgeteilt: Typen in `src/config-types.ts`, Werte in `src/config.ts` (Vorgriff auf REQ-N6.14, weil neue Felder dazukamen).
- Relais R1: Angriffsrouten sind Routen im Wirkbereich von einem eigenen zu einem fremden oder neutralen Planeten; nur Flotten des Relaisbesitzers in dieser Richtung fliegen `attackFactor`-mal schneller. Bestimmt mit dem Relaisnetz je `state.version`; `legSpeed`, `planFrom` und damit Zeitleiste und Wegplanung der KI rechnen es ein. Flugstrecke auf Angriffsrouten wird gezählt (`state.flown.staging`).
- Bauzeit: Typwahl Stufe 1 (1 × Grundbauzeit), Stufe n n ×, Typwechsel und Verlegung/Neuwahl 2 ×.
- Klein: Ohne Cluster und Mittelplanet wird der Typ je Platz mit dem Generator-Zufall nach der Mischung gezogen; 200 Karten: Werft 86, Festung 156, Relais 158 Plätze.
- Bot-Runner: Serien laufen in `--workers` Teilprozessen (Standard Kerne − 1); jede Partie behält ihren Seed, Berichte sind identisch zum seriellen Lauf. Optionen `--tower-rate`, `--relay-variant own|staging|fast`, `--build-scaling`, `--types-only shipyard a|b|ab`.
- `tests/helpers.ts` pinnt die Werte von Teil 5 (Obergrenze +10 %, Turm 0,5/1, R0, Bauzeit `flat`); die neuen Regeln prüft `tests/n6-types.test.ts`.

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
