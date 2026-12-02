# Ergebnis Teil 6: Typen stärken, Polish und Test (Prototyp v0.6.0)

Stand: 02.12.2026 · Branch `proto-0.6` (Commits N6.1–N6.5) · Anforderungen: `docs/anforderungen-n6.md` (Fassung 2) · T3 nach der letzten Wertänderung (N6.4), 246 Unit-Tests · Spieltest nach der Veröffentlichung (E83)

## Kurzfassung

- Festung und Relais heben die Obergrenze um 20 % je Stufe (E68). Für den Turm gilt F2 (1 / 3 Schiffe pro Sekunde), für das Relais R1 („Aufmarsch“: auch Angriffsrouten ×1,5). Jede Stufe dauert Stufe × Grundbauzeit; das Baumenü zeigt Kosten und Bauzeit.
- **Leitfrage 1 (lohnen sich Festung und Relais?):** Nein, noch nicht. Mittel mit allen Typen schlägt Mittel nur mit Werften auf Mittel 55 %, auf Groß 46 % (Ziel 55 %). Keine Turm- oder Relaisvariante ändert das messbar. Mit Typen spielt Mittel so stark wie ohne, nicht schwächer. Die Wirtschaft (E68) ist der Hebel; der Vorschlag liegt beim PO und ist auf die nächste Runde verschoben (E85).
- **Leitfrage 2 (spielt Schwer mit Typen besser als ohne?):** Gleich gut. Schwer mit eigener Typwahl liegt höchstens 3 Punkte unter Schwer nur mit Werften (Klein +1, Mittel −1, Groß −3). Schwer – Mittel erreicht 76 / 60 / 64 %, auf allen Größen das Ziel.
- **Leitfrage 3 (veröffentlichungsreif?):** Ja, mit einer Einschränkung. Dauertest und Zufallsbefehle laufen ohne Verstoß, zwei Regelfehler sind gefunden und behoben. Der Spieltest des PO steht aus; er wird nach der Veröffentlichung nachgeholt (E83).

## Umgesetzt

| REQ | Inhalt | Ort |
| --- | --- | --- |
| N6.01 | Festung: Obergrenze +20 % je Stufe, Turmrate als Konfiguration, F2 gewählt | `src/config.ts`, `src/sim/tower.ts` |
| N6.02 | Relais: Obergrenze +20 %, Faktor und Angriffsfaktor, Angriffsrouten im Relaisnetz, Wegplanung und Zeitleiste | `src/sim/types-effects.ts`, `src/sim/routes.ts` |
| N6.03 | Bauzeit Stufe × Grundbauzeit (`upgrade.buildTimeScaling`) | `src/sim/upgrade.ts` |
| N6.04 | Vorgegebene Typen auf Klein nach Mischung gezogen | `src/gen/presets.ts` |
| N6.05 | Paralleler Bot-Runner, neue Optionen | `tools/parallel.ts`, `tools/sim-worker.ts`, `tools/sim.ts` |
| N6.06 | Typbewertung von Schwer aus dem Verkehr der letzten 60 s | `src/ai/traffic.ts`, `src/ai/type-choice.ts` |
| N6.07 | Bauzeit in Schaltflächen und am Planeten, Wirkungssatz Relais | `src/input/upgrade-buttons.ts`, `src/render/upgrades.ts`, `src/ui/effect-text.ts` |
| N6.08 | Kennzahlen: Spielzeit mit Bau, Angriffsrouten, Turmtreffer je Festung und Minute | `src/game/upgrade-stats.ts`, `tools/report.ts` |
| N6.09–N6.11 | Leiter mit Zielen Teil 6, Messläufe, Tall-Probe | `docs/sim/` |
| N6.12 | Invarianten (`--check`), Dauertest, Zufallsbefehle, Prüfsumme, Browser-Rauchtest | `src/sim/invariants.ts`, `src/game/chaos.ts`, `src/sim/checksum.ts`, `tools/endurance.ts` |
| N6.13 | Startplatz-Asymmetrie: drei Reihenfolgeeffekte behoben | `src/sim/tower.ts`, `src/sim/battle.ts` |
| N6.14 | Konfiguration aufgeteilt, Version 0.6.0 auf Start- und Endbildschirm | `src/config-types.ts`, `src/ui/version.ts` |
| N6.15 | Spieltestbogen, ältere Bögen markiert | `docs/spieltest-n6.md` |
| N6.17 | README, Konzept, CLAUDE.md, dieses Dokument | – |

## Nicht umgesetzt oder offen

- **Spieltest (REQ-N6.15, alle [Mensch]-Kriterien):** nach der Veröffentlichung (E83). Bogen `docs/spieltest-n6.md`.
- **Korrekturen aus dem Spieltest (REQ-N6.16):** entfallen mangels Spieltest; die Grundbauzeit bleibt 3 s (E84).
- **`npm audit` (Soll):** zwei kritische Befunde in `tinypool`, das nur Vitest nutzt; nicht im Build. Die Behebung verlangt Vitest 5, das `vite-node` (Grundlage des Bot-Runners) nicht mehr mitbringt, und eine neue Vite-Hauptversion. Zurückgestellt (E86).

## Werte

| Wert | Teil 5 | Teil 6 | Grund |
| --- | --- | --- | --- |
| Festung, Relais: Produktion / Obergrenze je Stufe | +10 % / +10 % | +10 % / **+20 %** | E68 |
| Turmrate Stufe 1 / 2 | 0,5 / 1 | **1 / 3** (F2) | Wahlregel REQ-N6.01 |
| Relais | eigene Routen ×1,5 | ×1,5, dazu Angriffsrouten ×1,5 (R1) | Wahlregel REQ-N6.02 |
| Bauzeit | 3 s je Bau | Stufe × 3 s; Wechsel, Verlegung, Neuwahl 6 s | E70, E84 |
| Schwer: Wechselschwelle (`ai.changeFactor`) | 1,5 | **2,5** | A1 |
| Schwer: Wert eines Turmtreffers / einer gesparten Schiffssekunde | Gewichte 0,3 / 3 | 1 / 0,1 (`fortressHitValue`, `relayShipValue`) | REQ-N6.06 |

## KI-Leiter (T3)

`docs/sim/2026-12-01-leiter.md`, Stand N6.4: 100 Partien je Paarung, 200 für Schwer – Mittel und die Mittel-Paarungen, Rechenzeit 434 s mit 3 Workern (Teil 5: 500 s seriell).

| Größe | Schwer – Leicht | Mittel – Leicht | Schwer – Mittel | Schwer nur Werften – Mittel | M – M Median | Ende in 20 min | Startplatz 1 | ohne Ausbau | nur Werften |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ziel | 80 % | 65 % | 60 % | Abstand ≤ 3 | ≥ 1,3 / 1,8 / 2,7 | 90 % | 40–60 % | 60 % | 55 % |
| Klein | 99 % | 96 % | 76 % | 75 % | 3,8 min | 94 % | 45 % | **55 %** | 54 % (Beob.) |
| Mittel | 100 % | 100 % | 60 % | 61 % | 5,0 min | 99 % | 47 % | 63 % | 55 % |
| Groß | 100 % | 100 % | 64 % | 67 % | 9,0 min | 100 % | 46 % | 70 % | **46 %** |

Auf Groß fällt die Entscheidung bei 36 % der Partie (Ziel ≥ 33 %). Passiv-Paarungen 100 %, Hauptplanet gegen Passiv Stufe 2–3 (Leicht auf Klein 1). Typmix bei Mittel 81–82 % Werft, 6–9 % Festung, 9–13 % Relais; Schwer auf Groß 67 / 21 / 12 %.

Verfehlt: „nur Werften“ auf Groß (46 %, siehe Leitfrage 1) und „ohne Ausbau“ auf Klein (55 %, Teil 5: 62 %). Die längeren Bauzeiten treffen auf Klein die kurze Partie am stärksten; der Hauptplanet braucht für Stufe 3 jetzt 18 s statt 9 s.

## Messläufe (REQ-N6.10)

| Lauf | Ergebnis | Wahl | Bericht |
| --- | --- | --- | --- |
| Festung F0 / F1 / F2 (mit R0) | Mittel 53 / 46 / 55 %, Groß 43 / 43 / 45 %; Entscheidung bei und Dauer unverändert | F2: keine Variante erreicht 55 % auf Groß, es gilt die stärkste; Abstand 10 Punkte | `docs/sim/n6-festung/` |
| Relais R0 / R1 / R2 (mit F2) | Mittel 55 / 55 / 52 %, Groß 45 / 44 / 46 %; Relaisanteil gleich | R1: Gleichstand innerhalb 3 Punkten und gleicher Relaisanteil, also der Vorschlag | `docs/sim/n6-relais/` |
| Bauzeit `flat` / `linear` | Entscheidung bei −2 bis −3 Punkte, Dauer und Führungswechsel gleich; Spielzeit mit Bau +3–4 Punkte | `linear` (E70) | `docs/sim/n6-bauzeit/` |
| Schwer abstimmen | Wechsel halbiert, Groß 60 → 66 % | `changeFactor` 2,5 | `docs/sim/n6-hard/` |

## Tall-Probe (REQ-N6.11)

Unverändert: Tall gewinnt keine Partie, auf keiner Größe und bei keiner Grenze. Stärkere Festungen ändern das nicht. Tall steckt nur 10–15 % seiner Produktion in Bauten. Ausgangswert für die Runde nach der Veröffentlichung (E73). `docs/sim/n6-tall/`.

## Dauertest und Startplatz (REQ-N6.12, N6.13)

- 2.016 KI-Partien und 200 Partien mit Zufallsbefehlen: 0 Verstöße, 0 Ausnahmen, 0 ungültige KI-Befehle. Determinismus über Prüfsumme bei 1× / 2× und über zwei Läufe. Rauchtest im Browser ohne Konsolenfehler. `docs/sim/n6-dauertest/`, `docs/screens/v0.6/`.
- Gefundene Fehler, je mit Regressionstest: (1) Eine Verlegung schloss ab, während auf dem alten Hauptplaneten noch ein Ausbau lief; der Bau setzte danach Stufe 1 auf einen Planeten ohne Typ. (2) Das Tall-Profil gab doppelte Bauaufträge (schon in Teil 5).
- Startplatz 1 auf Klein liegt in allen Läufen bei 44–52 % (Teil 5: 39 %). Geprüft: ohne vorgegebene Typen 44 %, ohne Turm 52 %, anderer Startseed 49 %. Behoben wurden drei Reihenfolgeeffekte: Turm und Belagerung wählten bei Gleichstand nach der Flottenliste, gleich starke Angreifer eroberten nach Ankunftsreihenfolge. Eine Einzelursache für die 39 % ist nicht belegt. `docs/sim/n6-startplatz/`.

## Abweichungen und Auslegungen

- **A1 Wechselschwelle von Schwer 2,5** statt 1,5. Die Bewertung aus dem Verkehr der letzten 60 s schwankt; mit 1,5 wechselte Schwer auf Groß 1,1-mal je Minute den Typ und verlor dabei je Wechsel eine Stufe und doppelte Bauzeit.
- **A2 Eroberung bei Gleichstand:** Gleich starke Angreifer vernichten sich wie in Routengefechten; ein schwächerer Dritter kann übernehmen, sonst bleibt der Planet beim Verteidiger. Vorher nahm ihn die zuerst eingetroffene Seite.
- **A3 Konfiguration aufgeteilt** bereits in N6.1 (Vorgriff auf REQ-N6.14), weil neue Felder hinzukamen.
- **A4 Zufallsbot:** gibt Befehle nur im eigenen und im neutralen Namen. Befehle im Namen der Gegner-KI wären gültig und gäben deren Schiffe hinter ihrem Rücken aus.
- **A5 Dauertest-Seeds** sind fest (Startseed je Serie 10000, 11000, …), damit der Lauf reproduzierbar ist; „zufällig“ meint verschiedene Karten.

## Entscheidungen des PO zum Ergebnis (02.12.2026)

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E83 | Spieltest | Nach der Veröffentlichung nachholen; v0.6.0 geht ohne formalen Spieltest nach `main`. Freigabekriterium 4 gilt damit als ausgesetzt. |
| E84 | Grundbauzeit | 3 s bleibt (Hauptplanet Stufe 1 / 2 / 3: 3 / 6 / 9 s) |
| E85 | E68 / Zielverfehlung „nur Werften“ | Verfehlung angenommen; Änderung der Wirtschaft (Vorschlag +30 % Obergrenze oder +15 % Produktion je Stufe) in der Runde nach der Veröffentlichung |
| E86 | `npm audit` | Zurückgestellt (nur Entwicklungsabhängigkeit) – Auslegung, vom PO nicht eigens entschieden |
| E87 | Veröffentlichung | Pull Request nach `main`, Merge nach grüner CI, Tag `v0.6.0`, GitHub-Release; kein Deployment |

## Offene Fragen für die nächste Runde

- Wirtschaft von Festung und Relais (E85), Messung wieder über die Paarung „nur Werften“.
- Hebel gegen weite Reiche und für „tall“ (E73), Reaktor (E71).
- „Ohne Ausbau“ auf Klein: Bauzeit je Stufe auf Klein abmildern oder Ziel für Klein senken.
- Vitest 5 und Ersatz für `vite-node` (E86).

## Vorschlag für das Änderungsprotokoll im Konzept

> **v0.6.0 (02.12.2026):** Festung und Relais heben die Obergrenze um 20 % je Stufe; der Turm feuert 1 / 3 Schiffe pro Sekunde, das Relais beschleunigt auch Angriffe aus seiner Reichweite. Jede Stufe dauert länger (Stufe × 3 s). Schwer bewertet Typen nach dem Verkehr der letzten Minute. Invariantenprüfung, Dauertest mit 2.016 Partien und Zufallsbefehle; zwei Regelfehler und drei Reihenfolgeeffekte behoben. In KI-Partien bleibt die Werft gleichwertig mit allen Typen; „tall“ gewinnt nicht. Erste Veröffentlichung auf `main` mit Versionsnummer.
