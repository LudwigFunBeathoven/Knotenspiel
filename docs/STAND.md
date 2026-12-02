# Stand Knotenspiel

Branch `proto-0.6` · letztes Inkrement: **N6.5** · v0.6.0 auf `main` · T3 nach der letzten Wertänderung (N6.4, 246 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n6.md` (Fassung 2, mit E82). Teil 1–5 sind in `main` (Pull Requests #1–#5). Ausgangsstand: Leiter `docs/sim/n5/`. Ergebnis Teil 5: `docs/ergebnis-n5.md`.

## Inkremente Teil 6

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N6.1 | fertig | Festung und Relais neu (E68, Varianten), Bauzeit je Stufe, vorgegebene Typen auf Klein, paralleler Bot-Runner |
| N6.2 | fertig | KI-Typbewertung Schwer, Anzeige, Kennzahlen |
| N6.3 | fertig | Leiter, Messläufe, Variantenwahl, Tall-Beobachtung (T3) |
| N6.4 | fertig | Invarianten, Dauertest, Startplatz Klein, Code-Hygiene, Spieltestbogen (T3, **Halt**) |
| N6.5 | fertig | Dokumentation, Entscheidungen E83–E87 (Spieltest nach der Veröffentlichung, Grundbauzeit 3 s); keine Wertänderung, daher keine neue Leiter |
| N6.6 | fertig bis auf Tag und Release | Pull Request #6 nach grüner CI gemergt (6c70e32), CI auf `main` grün; Tag `v0.6.0` und GitHub-Release durch den PO (Sitzung darf keine Tags pushen) |

## Anforderungen Teil 6

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N6.01 Festung neu | umgesetzt: Obergrenze +20 % je Stufe; Turmrate als Konfiguration, gewählt F2 (1 / 3), keine Variante erreicht das Ziel auf Groß | `n6-types.test.ts` |
| N6.02 Relais neu | umgesetzt: Obergrenze +20 %; `relay.factor` und `relay.attackFactor` (R0 1,5/1; R1 1,5/1,5; R2 2/1), gewählt R1 (Gleichstand, Vorschlag) | `n6-types.test.ts`, `relay.test.ts` |
| N6.03 Bauzeit je Stufe | umgesetzt (`upgrade.buildTimeScaling`, Standard `linear`) | `n6-types.test.ts` |
| N6.04 Klein | umgesetzt (Typ je Platz nach Mischung gezogen) | `n6-types.test.ts`, `gen.test.ts` |
| N6.05 Paralleler Bot-Runner | umgesetzt (`tools/parallel.ts`, `--workers`, neue Optionen) | `n6-types.test.ts` |
| N6.06 Typbewertung Schwer | umgesetzt: Wert aus Verkehr der letzten 60 s (`src/ai/traffic.ts`); Festung: Ertrag + vermiedene Verluste + erwartete Turmtreffer; Relais: Ertrag + eingesparte Schiffssekunden; Gewichte `ai.fortressHitValue`, `ai.relayShipValue` (Abstimmung N6.3) | `type-choice.test.ts`, `traffic.test.ts` |
| N6.07 Anzeige Bauzeit | umgesetzt: Schaltfläche „Kosten · Sekunden“, während des Baus „noch n s“; Restsekunden am Planeten; Relais-Wirkungstext nennt Angriffsrouten | `upgrade-buttons.test.ts`, `effect-text.test.ts` |
| N6.08 Kennzahlen | umgesetzt: Spielzeit mit Bau, Flugstrecke auf Angriffsrouten, Turmtreffer je Festung und Minute (Tabelle „Bauzeit, Angriffsrouten, Turm“) | `upgrade-stats.test.ts` |
| N6.09 Leiter | umgesetzt; Stand N6.4: verfehlt nur Werften auf Groß 46 % (Ziel 55) und ohne Ausbau auf Klein 55 % (Ziel 60); Schwer – Mittel 76 / 60 / 64 % | `docs/sim/2026-12-01-leiter.md` |
| N6.10 Messläufe | umgesetzt: `n6-festung`, `n6-relais`, `n6-bauzeit`, dazu `n6-hard` | READMEs mit Befund |
| N6.11 Tall-Probe | umgesetzt: Tall 0 % wie in Teil 5 | `docs/sim/n6-tall/` |
| N6.12 Invarianten, Dauertest | umgesetzt: `--check`, `tools/endurance.ts`, Zufallsbefehle, Prüfsumme, Rauchtest; 2 Fehler gefunden und behoben | `invariants.test.ts`, `clock.test.ts`, `docs/sim/n6-dauertest/` |
| N6.13 Startplatz Klein | umgesetzt: 44–52 % in allen Läufen; drei Reihenfolgeeffekte behoben, keine Einzelursache belegt | `ties.test.ts`, `docs/sim/n6-startplatz/` |
| N6.14 Code-Hygiene | umgesetzt: Dateien ≤ 400 Zeilen, keine ungenutzten Konfigurationswerte, Version 0.6.0 auf Start- und Endbildschirm, Build ohne Warnung; `npm audit`: 2 kritische Befunde in `tinypool` (nur Vitest) zurückgestellt, Behebung verlangt Vitest 5 ohne `vite-node` | – |
| N6.15 Spieltest | Bogen `docs/spieltest-n6.md` angelegt; ältere Bögen markiert; Durchführung nach der Veröffentlichung (E83) | – |
| N6.16 Korrekturen | entfällt mangels Spieltest (E83); Grundbauzeit 3 s (E84) | – |
| N6.17 Dokumentation | umgesetzt: README, Konzept, CLAUDE.md, `docs/ergebnis-n6.md` | – |
| N6.18 Übernahme nach `main` | Pull Request nach grüner CI, Tag `v0.6.0`, Release (E87) | – |

## Umsetzungsdetails N6.1

- Konfiguration aufgeteilt: Typen in `src/config-types.ts`, Werte in `src/config.ts` (Vorgriff auf REQ-N6.14, weil neue Felder dazukamen).
- Relais R1: Angriffsrouten sind Routen im Wirkbereich von einem eigenen zu einem fremden oder neutralen Planeten; nur Flotten des Relaisbesitzers in dieser Richtung fliegen `attackFactor`-mal schneller. Bestimmt mit dem Relaisnetz je `state.version`; `legSpeed`, `planFrom` und damit Zeitleiste und Wegplanung der KI rechnen es ein. Flugstrecke auf Angriffsrouten wird gezählt (`state.flown.staging`).
- Bauzeit: Typwahl Stufe 1 (1 × Grundbauzeit), Stufe n n ×, Typwechsel und Verlegung/Neuwahl 2 ×.
- Klein: Ohne Cluster und Mittelplanet wird der Typ je Platz mit dem Generator-Zufall nach der Mischung gezogen; 200 Karten: Werft 86, Festung 156, Relais 158 Plätze.
- Bot-Runner: Serien laufen in `--workers` Teilprozessen (Standard Kerne − 1); jede Partie behält ihren Seed, Berichte sind identisch zum seriellen Lauf. Optionen `--tower-rate`, `--relay-variant own|staging|fast`, `--build-scaling`, `--types-only shipyard a|b|ab`.
- `tests/helpers.ts` pinnt die Werte von Teil 5 (Obergrenze +10 %, Turm 0,5/1, R0, Bauzeit `flat`); die neuen Regeln prüft `tests/n6-types.test.ts`.

## Umsetzungsdetails N6.2

- Schwer führt ein Verkehrsprotokoll (einmal je Sekunde): eigene Schiffe je Route zwischen eigenen Planeten, eigene Schiffe auf Angriffsrouten (gerichtet), Sekunden mit feindlicher Flotte in Turmreichweite eigener Planeten (Belagerer zählen). Es liest nur den öffentlichen Zustand.
- Erste T2-Werte (Mittel – Mittel, 20 Partien): Spielzeit mit Bau 8–15 %, Angriffsrouten 1–3 % der Flugstrecke, 8–15 Turmtreffer je Festung und Minute.
- Festungs-Messlauf (`docs/sim/n6-festung`) liegt vor; Auswertung in N6.3.

## Umsetzungsdetails N6.3

- Festung F2 (Turm 1 / 3 Schiffe/s), Relais R1, Bauzeit `linear`, `ai.changeFactor` 2,5 (Schwer wechselte vorher gut einmal je Minute den Typ).
- Leiter prüft neu: Schwer – Mittel mit 200 Partien, Schwer nur Werften als Vergleich (höchstens 3 Punkte Abstand), Entscheidung bei ≥ 33 %, Startplatz 1 auf allen Größen, Leicht auf Klein Hauptplanet ≥ 1, Typmix als Beobachtung.
- Befund: Mit Typen spielt Mittel so stark wie ohne; der Vorschlag für E68 steht in `docs/sim/n6-festung/README.md`.

## Umsetzungsdetails N6.4

- Invarianten nach jedem Tick (`InvariantChecker`): Bestände, Obergrenze nur durch Zuzug überschritten, Typ und Stufe, ein Bau je Planet, ein Hauptplanet je Fraktion, Flotten auf Routen, Relaisnetz passend zu `state.version`.
- Gleichstandsregeln (REQ-N6.13): Turm und Belagerung wählen in kanonischer Reihenfolge nach Besitzer, rotiert mit Tick; gleich starke Angreifer vernichten sich bei der Eroberung.
- Behobene Fehler: abgebrochener Bau auf dem alten Hauptplaneten nach Verlegung; doppelte Bauaufträge im Tall-Profil.
- Neu: `--no-presets`, `--check`; README; Bildschirmfotos `docs/screens/v0.6/` (dorthin auch `n52-*.png`).

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
