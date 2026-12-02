# Ergebnis Teil 7: Tutorial, Festung, Wirtschaft der Typen (Prototyp v0.7.0)

Stand: 02.12.2026 · Branch `proto-0.7` (Commits N7.1–N7.7) · Anforderungen: `docs/anforderungen-n7.md` (Fassung 1) · T3 in N7.2, danach keine Wert- oder Regeländerung · 265 Unit-Tests · Spieltest durch den PO

## Kurzfassung

- **Leitfrage 1 (lohnen Festung und Relais nach E85?):** Gemessen an Mittel nein, gemessen an Schwer ja, gleichwertig mit der Werft. Mit W3 schlägt Mittel mit allen Typen Mittel nur mit Werften auf Mittel und Groß je 51 % (Ziel 55). Mittel wählt Typen nach Lage und baut zu 80 % Werften; die Paarung misst seine Typwahl, nicht den Wert der Typen. Schwer mit Typen liegt −1 bis +3 Punkte gegen Schwer nur Werften. Der PO nimmt W3 an; Maßstab ist künftig Schwer (E100).
- **Leitfrage 2 (lernt ein neuer Spieler das Spiel?):** Vier Missionen mit Schrittführung, Hand, Hervorhebung und Berater; in der Simulation sind alle gewinnbar. Der PO hat sie gespielt: „hat gut geklappt“, ohne Fehlermeldung (E99). Ein Test mit einem Erstspieler fand nicht statt.
- **Leitfrage 3 (veröffentlichungsreif?):** Ja. Dauertest und Zufallsbefehle ohne Verstoß, Rauchtest ohne Konsolenfehler, Spieltest durchgeführt.

## Umgesetzt

| REQ | Inhalt | Ort |
| --- | --- | --- |
| N7.01 | Wirtschaft von Festung und Relais als Konfiguration, W3 gewählt (+15 % / +30 % je Stufe) | `src/config.ts`, `--economy` |
| N7.02 | Festung Stufe 2: Schüsse reihum auf bis zu drei kleinste Gruppen, Summe gleich Feuerrate; Zeitleiste und Turmverlust der KI teilen die Rate | `src/sim/tower.ts`, `src/ai/forecast.ts`, `src/ai/paths.ts` |
| N7.03 | Messläufe `n7-wirtschaft`, `n7-turm`, `n7-tall`, Leiter | `docs/sim/` |
| N7.04 | Startbildschirm mit Tutorial, Missionsauswahl, Freischaltung, `?mission=` | `src/ui/start-screen.ts`, `src/ui/mission-ui.ts`, `src/tutorial/progress.ts` |
| N7.05 | Schrittführung: Zeile, Ring, Hand, Sperren, Ziel | `src/tutorial/`, `src/render/tutorial.ts`, `src/input/upgrade-buttons.ts` |
| N7.06–N7.08 | Missionen 1–3 mit Karten, Schritten, Wellen | `src/data/missions/`, `src/game/mission-script.ts` |
| N7.09 | Mission 4 auf Seed 27 mit Berater | `src/tutorial/advisor.ts` |
| N7.10 | Missionsende, Nächste Mission, Freie Partie | `src/ui/mission-ui.ts`, `src/main.ts` |
| N7.11 | Tutorial ohne Spielregeln; Prüfsumme ohne Tutorial unverändert | `tests/n7-types.test.ts` |
| N7.12 | Musterlösungen, Reihenfolge, Sperren, Berater, Mission 4 gewinnbar, Dauertest, Rauchtest | `tests/missions.test.ts`, `tests/tutorial.test.ts`, `docs/sim/n7-dauertest/`, `docs/screens/v0.7/` |
| N7.13 | Messprotokoll mit `?debug=1`, am Endbildschirm kopierbar | `src/tutorial/mission.ts` |
| N7.14 | Spieltestbogen; Test durch den PO | `docs/spieltest-n7.md` |

## Werte

| Wert | v0.6 | v0.7 | Grund |
| --- | --- | --- | --- |
| Festung und Relais: Produktion / Obergrenze je Stufe | +10 % / +20 % | **+15 % / +30 %** (W3) | Wahlregel REQ-N7.01 |
| Turm Stufe 2: Ziele | 1 | **3** (Rate 3 Schiffe/s verteilt) | E90 |

## Messläufe und Leiter

| Lauf | Ergebnis |
| --- | --- |
| Wirtschaft W0 / W1 / W2 / W3 | Mittel 55 / 50 / 51 / 51 %, Groß 45 / 42 / 37 / 51 %; Werftanteil 80–82 % in allen Varianten |
| Turm ein Ziel / drei Ziele (W3) | 51 / 51 % auf Mittel und Groß; Treffer je Festung und Minute gleich. Die KI greift gebündelt an; das Mehrfachziel wirkt gegen gestaffelte Wellen (Mission 3) |
| Tall | unverändert 0 % |
| Leiter | Erfüllt: Leicht, Passiv, Dauer, Ende in 20 min, Startplatz 47–51 %, Entscheidung bei 35 %, Schwer mit Typen gegen Schwer nur Werften. Verfehlt: „nur Werften“ 51 / 51 % (jetzt Beobachtung, E100), Schwer – Mittel auf Mittel 54 % (bekannt, E101), „ohne Ausbau“ Klein 55 % (Beobachtung) |

Mission 4: Seed 27 (Mittel) hat eine vorgegebene Festung und ein Relais zwei Routen vom Start und vier Engpässe; Mittel schlägt Leicht dort in 100 von 100 Partien (Mittel 3,2 min).

## Abweichungen und Auslegungen

- **A1** N7.3–N7.5 in einem Commit; Rahmen, Skript und Berater teilen dieselben Bausteine.
- **A2** Randpfeil entfällt: Die Ansicht zeigt immer die ganze Karte.
- **A3** Ein Klick auf einen Beraterhinweis hebt den Planeten 3 s hervor statt die Ansicht zu zentrieren (keine Kamera).
- **A4** Wellen starten mit Vorlauf nach ihrer Bedingung (Mission 2: 25 s nach Stufe 2, spätestens 120 s); ohne Vorlauf fiel der Hauptplanet direkt nach dem Ausbau.
- **A5** Zusätzliche Startbesitze der Missionskarten (`owners`) werden nach dem Laden gesetzt; die Kartenprüfung (ein Startplanet je Seite) bleibt unverändert.
- **A6** Die Übungskarte entfällt im Spiel; `src/data/map-01.json` bleibt als Testkarte.
- **A7** Der Berater zeigt „Hauptplanet verloren“ auch, wenn gerade ein anderer Hinweis steht, sobald dieser schließt (Fehler beim Testen gefunden).
- **A8** T3 nach N7.6: Leiter aus N7.2 gilt, weil sich danach weder Werte noch Regeln geändert haben.

## Entscheidungen des PO zum Ergebnis (02.12.2026)

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E99 | Spieltest | Der PO hat getestet, ohne Befund; kein getrennter Erstspieler. Kriterium 4 gilt als erfüllt |
| E100 | Wirtschaft | W3 angenommen; Maßstab für „lohnen sich Festung und Relais“ ist Schwer mit Typen gegen Schwer nur Werften; „Mittel nur Werften 55 %“ wird Beobachtung |
| E101 | Schwer – Mittel auf Mittel 54 % | Als bekannt angenommen; Prüfung in der nächsten Runde |
| E102 | Veröffentlichung | Merge nach `main` mit aktivem GitHub Pages; Tag `v0.7.0` und Release legt der PO an |

## Offene Fragen für die nächste Runde

- Erstspieler-Test des Tutorials (Stichprobe von eins steht aus; das Messprotokoll ist vorbereitet).
- Typwahl von Mittel nach Ertrag statt nach Lage?
- Schwer – Mittel auf Mittel wieder auf 60 %.
- Reaktor, Fraktionsobergrenze, Hebel gegen weite Reiche (E71–E73); Bauzeit auf Klein („ohne Ausbau“).

## Vorschlag für das Änderungsprotokoll im Konzept

> **v0.7.0 (02.12.2026):** Tutorial mit vier Missionen ersetzt die Übungskarte: Flotten und Eroberung, Hauptplanet und Verlegung, Planetentypen, eine angeleitete Partie mit Berater. Festung und Relais +15 % Produktion und +30 % Obergrenze je Stufe; der Turm der Stufe 2 verteilt sein Feuer auf bis zu drei Ziele. Mit Typen spielt die KI so stark wie mit Werften allein.
