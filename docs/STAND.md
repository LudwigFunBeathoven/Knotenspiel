# Stand Knotenspiel

Branch `proto-0.7` (von `main`, v0.6.0) · letztes Inkrement: **N7.2** · T3 gelaufen (`docs/sim/2026-12-02-leiter.md`)

Anforderungen: `docs/anforderungen-n7.md` (Fassung 1). Vorher: `docs/ergebnis-n6.md`.

## Inkremente Teil 7

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N7.1 | fertig | Wirtschaftsvarianten W0–W3 als Konfiguration, Festung Stufe 2 mit bis zu drei Zielen, Bot-Optionen |
| N7.2 | fertig | Messläufe, Variantenwahl W3, Leiter (T3), Tall-Probe |
| N7.3 | offen | Tutorial-Rahmen, Startbildschirm, Schrittführung, Mission 1 |
| N7.4 | offen | Missionsskript, Missionen 2 und 3 |
| N7.5 | offen | Mission 4 mit Berater, Missionsende, Freischaltung |
| N7.6 | offen | Missionstests, Messung, Spieltestbogen, T3; **Halt für den Spieltest** |
| N7.7 | offen | Korrekturen und Dokumentation (T3) |
| N7.8 | offen | Übernahme nach `main`, Tag v0.7.0 (nach Freigabe) |

## Anforderungen Teil 7

| REQ | Stand | Tests |
| --- | --- | --- |
| N7.01 Wirtschaft | Varianten über `types.fortress/relay.production` und `.cap`; Bot-Runner `--economy w0\|w1\|w2\|w3`; gewählt **W3** (+15 % / +30 %): keine Variante erreicht 55 %, es gilt W3 (Abstand je 4 Punkte) | `n7-types.test.ts` |
| N7.02 Mehrfachziel | `types.fortress.towerTargets: [1, 3]`; Schüsse wechseln reihum zwischen den bis zu drei kleinsten Gruppen, Summe gleich der Feuerrate; Zeitleiste und erwarteter Turmverlust der KI teilen die Rate; Wirkungstext; `--tower-targets` | `n7-types.test.ts` |
| N7.11 Prüfsumme | Partien mit den Werten von v0.6.0 enden mit derselben Prüfsumme wie auf `main` | `n7-types.test.ts` |
| N7.03 Leiter und Messläufe | `n7-wirtschaft`, `n7-turm`, `n7-tall`, Leiter: verfehlt „nur Werften“ 51 / 51 % (Ziel 55), Schwer – Mittel auf Mittel 54 % (Ziel 60), „ohne Ausbau“ Klein 55 % (Beobachtung); Mehrfachziel ohne messbare Wirkung in KI-Partien | READMEs |
| übrige | offen | – |

## Hinweise

- Spieltest v0.6 (E83, Soll vor Phase B) liegt nicht vor.
- Kein Deployment aus `proto-0.7`; GitHub Pages veröffentlicht nur `main`.
