# Stand Knotenspiel

Branch `proto-0.7` (von `main`, v0.6.0) · letztes Inkrement: **N7.8** · v0.7.0 auf `main` · Spieltest durch den PO ohne Befund (E99) · T2 grün (265 Tests); T3: Leiter aus N7.2 (`docs/sim/2026-12-02-leiter.md`), seitdem keine Wert- oder Regeländerung, Prüfsumme ohne Tutorial unverändert

Anforderungen: `docs/anforderungen-n7.md` (Fassung 1). Vorher: `docs/ergebnis-n6.md`.

## Inkremente Teil 7

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N7.1 | fertig | Wirtschaftsvarianten W0–W3 als Konfiguration, Festung Stufe 2 mit bis zu drei Zielen, Bot-Optionen |
| N7.2 | fertig | Messläufe, Variantenwahl W3, Leiter (T3), Tall-Probe |
| N7.3 | fertig | Tutorial-Rahmen, Startbildschirm, Schrittführung, Mission 1 |
| N7.4 | fertig | Missionsskript, Missionen 2 und 3 |
| N7.5 | fertig | Mission 4 mit Berater, Missionsende, Freischaltung (N7.3–N7.5 in einem Commit, weil Rahmen, Skript und Berater dieselben Bausteine teilen) |
| N7.6 | fertig | Missionstests, Messung, Spieltestbogen, Dauertest, Rauchtest; **Halt für den Spieltest** |
| N7.7 | fertig | Keine Korrekturen nötig; Dokumentation (README, Konzept, CLAUDE.md, `docs/ergebnis-n7.md`), Entscheidungen E99–E102 |
| N7.8 | fertig bis auf Tag und Release | Pull Request #8 nach grüner CI gemergt (8d08f23), CI und Pages auf `main` grün; Tag `v0.7.0` und Release durch den PO |

## Anforderungen Teil 7

| REQ | Stand | Tests |
| --- | --- | --- |
| N7.01 Wirtschaft | Varianten über `types.fortress/relay.production` und `.cap`; Bot-Runner `--economy w0\|w1\|w2\|w3`; gewählt **W3** (+15 % / +30 %): keine Variante erreicht 55 %, es gilt W3 (Abstand je 4 Punkte) | `n7-types.test.ts` |
| N7.02 Mehrfachziel | `types.fortress.towerTargets: [1, 3]`; Schüsse wechseln reihum zwischen den bis zu drei kleinsten Gruppen, Summe gleich der Feuerrate; Zeitleiste und erwarteter Turmverlust der KI teilen die Rate; Wirkungstext; `--tower-targets` | `n7-types.test.ts` |
| N7.11 Prüfsumme | Partien mit den Werten von v0.6.0 enden mit derselben Prüfsumme wie auf `main` | `n7-types.test.ts` |
| N7.03 Leiter und Messläufe | `n7-wirtschaft`, `n7-turm`, `n7-tall`, Leiter: verfehlt „nur Werften“ 51 / 51 % (Ziel 55), Schwer – Mittel auf Mittel 54 % (Ziel 60), „ohne Ausbau“ Klein 55 % (Beobachtung); Mehrfachziel ohne messbare Wirkung in KI-Partien | READMEs |
| N7.04 Rahmen | Startbildschirm mit „Tutorial“ (beim ersten Besuch hervorgehoben), Missionsauswahl mit Status, „Alle freischalten“, Fortschritt in `localStorage` (`src/tutorial/progress.ts`), `?mission=1..4`, „Mission verlassen“ und „Neu starten“; Übungskarte entfällt im Spiel (`map-01.json` bleibt Testkarte) | `tutorial.test.ts`, `settings.test.ts` |
| N7.05 Schrittführung | Schrittmaschine auf Fakten aus Ereignissen, Befehlen und Eingaben (`src/tutorial/`), Ring um das Ziel, Hand für Senden, Rechteck, Baumenü (einmal je Sitzung), Sperren über `applyLocks` in der Eingabe, Ziel unten links | `tutorial.test.ts`, `missions.test.ts` |
| N7.06–N7.08 Missionen 1–3 | Karten `src/data/missions/m1–m3.json`, Definitionen `index.ts`, Missionsskript `src/game/mission-script.ts` (Wellen nach Bedingung mit Vorlauf oder spätestens nach Zeit, nur `send()`); Typwechsel-Hinweis einmalig | Musterlösungen in `missions.test.ts` |
| N7.09 Mission 4 | Seed 27 (Mittel): vorgegebene Festung und Relais zwei Routen vom Start, vier Engpässe; Mittel schlägt Leicht 100 von 100; Berater mit sieben Auslösern | `tutorial.test.ts` |
| N7.10 Missionsende | Endbildschirm mit Missionsname, Dauer, Gelerntem; „Nächste Mission“ / „Freie Partie“ (Mittel, Leicht) / „Neu starten“ / „Zur Auswahl“ | – |
| N7.11 Technik | Tutorial ändert den Zustand nie; Zusatzbesitz der Missionskarten über `owners` nach dem Laden (`state.version` erhöht); Prüfsumme ohne Tutorial unverändert | `n7-types.test.ts` |
| N7.13 Messung | mit `?debug=1` Protokoll je Schritt (Sekunden, Sendungen, Klicks), Neustarts, Abbrüche; am Endbildschirm kopierbar | – |
| N7.12 Tests | Musterlösungen 1–3 (alle Schritte in Reihenfolge), vertauschte Reihenfolge, Sperren, Berater (Auslöser, Abstand, Höchstzahl), Mission 4 (Mittel schlägt Leicht 100 von 100), Dauertest bestanden (`docs/sim/n7-dauertest/`), Rauchtest ohne Konsolenfehler (`docs/screens/v0.7/`) | `missions.test.ts`, `tutorial.test.ts` |
| N7.14 Spieltest | Bogen `docs/spieltest-n7.md`; `spieltest-n6.md` als ersetzt markiert; vom PO durchgeführt, ohne Befund (E99) | – |
| übrige | offen (N7.7, N7.8) | – |

## Auslegungen Phase B

- Randpfeil (REQ-N7.05, Grundsatz 3) entfällt: Die Ansicht zeigt immer die ganze Karte, ein Ziel liegt nie außerhalb.
- „Klick zentriert die Ansicht“ (REQ-N7.09): Es gibt keine Kamera; ein Klick auf den Hinweis hebt den Planeten 3 s mit dem Ring hervor.
- Mission 1: Der Gegner produziert nicht über den vorhandenen Schalter `enemyProduces`.
- Wellen haben einen Vorlauf nach ihrer Bedingung (Mission 2: 25 s nach Stufe 2, spätestens 120 s), sonst fällt der Hauptplanet direkt nach dem Ausbau.
- Mission 2: Der Gegner hat Größe 2 mit 75 Startschiffen über der Obergrenze: die erste Welle ist stark, danach baut er langsam nach.

## Hinweise

- Spieltest v0.6 (E83, Soll vor Phase B) liegt nicht vor.
- Kein Deployment aus `proto-0.7`; GitHub Pages veröffentlicht nur `main`.
