# Ergebnis Teil 4: Ausbau und Hauptstadt (Prototyp v0.4)

Stand: 01.12.2026 · Branch `proto-0.4` (Commits N4.1–N4.5) · Anforderungen: `docs/anforderungen-n4.md` (Fassung 2) · Teststufe T3 erfüllt (193 Unit-Tests, Build, KI-Leiter) · Spieltest offen

## Kurzfassung

- Ausbau in zwei Stufen und eine Hauptstadt je Partie sind spielbar, für Mensch und alle KI-Stufen. Alle Muss-Anforderungen sind umgesetzt, die Soll-Anforderungen ebenfalls.
- **Leitfrage 1 (lohnt der Ausbau?):** Ja, knapp. Mittel mit Ausbau schlägt Mittel ohne Ausbau in 60 / 67 / 65 % der Partien (Klein / Mittel / Groß, je 200). Ziel 60 % erreicht, auf Klein genau auf der Grenze. Dafür sind die Hauptstadtkosten von 15 auf 10 × Größe gesenkt (Abweichung A1).
- **Leitfrage 2 (bremst der Ausbau den Führenden?):** Ja, schwach. Mittel gegen Mittel auf Groß: Entscheidung bei 27 % der Partie (Ausgangsstand 26 %), Führungswechsel 4,9 (4,1). Die Untergrenze ist erfüllt. Ohne Kostenaufschlag fiele die Entscheidung später (30 %), aber 8 % der Partien auf Groß liefen über 20 Minuten.
- **Leitfrage 3 (ist die Hauptstadt eine Entscheidung?):** Für Schwer ja: gegen Mittel baut Schwer seine Hauptstadt auf Mittel und Groß nur in 48 bzw. 40 % der Partien auf dem Startplaneten, Zeitpunkt im Median nach 84 s. Gegen einen passiven Gegner nimmt Schwer fast immer sofort den Startplaneten (90–100 %, nach 21–27 s); das ist ohne Bedrohung die rechnerisch beste Wahl.
- Rückfallregel E32 greift nicht; `capitalLoss: 'final'` bleibt Standard.
- Eine Kennzahl ist verfehlt: In Mittel – Leicht auf Klein steckt Leicht 17 % seiner Produktion in Ausbau, Mittel 15 % (Ziel: Leicht unter Mittel). Gegen einen passiven Gegner gilt die Reihenfolge auf allen Größen.

## Umgesetzt

| REQ | Inhalt | Ort |
| --- | --- | --- |
| N4.01–N4.05 | Stufen 0–2, Multiplikator 1 + 0,5 × Stufe (+1 Hauptstadt), Kosten mit Aufschlag, Bauzeit, Verlust bei Eroberung, Hauptstadt (`final`/`rebuild`) | `src/sim/upgrade.ts` |
| N4.06 | Kennzahlen im Bot-Bericht (Ausbauanteil, Bauten, Stufen, Hauptstadt, Verluste) | `src/game/upgrade-stats.ts`, `tools/report.ts` |
| N4.07–N4.08 | Schaltflächen beim Überfahren, Stufenpunkte, Hauptstadtstern, Fortschrittsring, Effekte | `src/input/upgrade-buttons.ts`, `src/render/upgrades.ts` |
| N4.09 | `?build=2…5`, Endbildschirm nennt die Bauzeit | `src/ui/params.ts` |
| N4.10–N4.12 | KI-Ausbau und -Hauptstadt je Stufe, Zielwerte, Reserve, Zeitleiste mit Bau | `src/ai/upgrade-plan.ts`, `src/ai/controller.ts`, `src/ai/forecast.ts` |
| N4.13 | Debug-Ansicht: Ausbaukandidaten, Hauptstadtkandidaten mit Kosten und Wert, nächster Bau | `src/ui/debug.ts` |
| N4.14–N4.16 | Leiter mit neuer Paarung, Messläufe, Spieltestbogen | `docs/sim/n4*/`, `docs/spieltest-n4.md` |
| N4.17 | Hinweis auf der Übungskarte nach dem Routenhinweis | `src/main.ts`, `src/ui/hud.ts` |

## Nicht umgesetzt oder offen

- Spieltest (REQ-N4.16, [Mensch]-Kriterien aus N4.07, N4.08, N4.13, N4.17): Bogen liegt in `docs/spieltest-n4.md`. Die Bauzeit bleibt bis dahin bei 3 s (E29).
- `docs/entscheidungen-n4.md` liegt nicht im Repository; maßgeblich war die Entscheidungstabelle in `docs/anforderungen-n4.md`.

## Werte

| Wert | Vorschlag | Stand | Begründung |
| --- | --- | --- | --- |
| Stufen, Bonus | 2, +0,5 je Stufe | unverändert | E27 |
| Kosten Stufe 1 / 2 | 10 / 20 × Größe | unverändert | E28 |
| Aufschlag | 20 % je gehaltener Stufe | unverändert | Messlauf: 0 % verlängert Groß über die 90-%-Grenze hinaus |
| Bauzeit | 3 s, Hauptstadt × 2 | unverändert | E29, Spieltest offen |
| Stufenverlust | 1 | unverändert | Wahl beim PO (Messlauf ohne Unterschied) |
| Hauptstadt Bonus | +1 | unverändert | E31 |
| Hauptstadt Kosten | 15 × Größe | **10 × Größe** | Leitfrage 1: mit 15 nur 48 / 55 / 59 % |
| Hauptstadtregel | `final` | unverändert | Rückfallregel greift nicht |

KI-Stufenwerte (`config.ai.levels`):

| Wert | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Auslöser | Planet ≥ 90 % voll und Bestand − Reserve (40 %) ≥ Kosten | Überschuss laut Zeitleiste ≥ Kosten | Überschuss laut Zeitleiste ≥ Kosten, Bau zahlt sich bis Spielende aus |
| Ort | alle eigenen Planeten | Hinterland | Hinterland; Frontengpässe ohne Bedrohung nach den Angriffen |
| Gleichzeitig | 1 | 2 | unbegrenzt |
| Reihenfolge | Zufall | größter Planet | Produktionsgewinn × Restspielzeit je Schiff |
| Hauptstadt ab | 60 s | 20 s | 0 s |
| Hauptstadtwahl | größter Planet, spart dort | größter Hinterlandplanet (Gleichstand: kleinerer Engpasswert), spart dort | Wert mit Risiko; nimmt einen Kandidaten mit ≥ 80 % des besten Werts, wartet sonst bis 20 s |
| Ziele | – | Wert × (1 + 0,25 × Stufe), Hauptstadt × 1,5, Produktion nach Stufenverlust | wie Mittel |
| Reserve | – | – | +10 % je Stufe, +20 % Hauptstadt, nur an der Gegnergrenze |

Restspielzeit für Schwer: 480 s minus Spielzeit, mindestens 90 s. Risiko der Hauptstadt: 50 % an der Gegnergrenze, 25 % an der Front.

## KI-Leiter (T3)

`docs/sim/n4/2026-12-01-leiter.md`, 100 Partien je Paarung (200 für Mittel – Mittel), Rechenzeit 256 s (Soll < 6 min erfüllt). Ein Entscheidungsschritt von Schwer auf Groß bleibt unter 2 ms (95. Perzentil, `tests/ai.test.ts`).

| Größe | Schwer – Leicht | Mittel – Leicht | Schwer – Mittel | Mittel – Mittel Median | Ende in 20 min | Mittel – Mittel ohne Ausbau | Schwer – Schwer ohne Ausbau |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ziel | 80 % | 65 % | 60 % | ≥ 1,3 / 1,8 / 2,7 min | 90 % | 60 % | Beobachtung (> 90 %?) |
| Klein | 98 % | 96 % | 74 % | 2,7 min | 100 % | 60 % | 59 % |
| Mittel | 99 % | 100 % | 71 % | 4,7 min | 100 % | 67 % | 69 % |
| Groß | 100 % | 100 % | 80 % | 8,2 min | 97 % | 65 % | 62 % (10 Remis) |

Alle Stufen schlagen den passiven Gegner in 100 % der Partien und bauen dabei in 100 % eine Hauptstadt; Median 2–8 Stufen je Partie. Startplatz 1 gewinnt Mittel – Mittel in 45–52 %.

Ausbaukennzahlen Mittel – Mittel: Anteil der Produktion in Ausbau 5–9 % (Ziel 5–40 %), Stufen je Partie im Median 1 / 6 / 9–12, Hauptstadt in 61–64 % (Klein) bzw. 99–100 % der Partien, im Median nach 70–100 s.

## Messläufe (REQ-N4.15)

Je 200 Partien Mittel – Mittel je Größe; Tabellen und Befunde in `docs/sim/n4-aufschlag/`, `n4-stufenverlust/`, `n4-hauptstadt/` (jeweils `README.md`).

| Groß | Entscheidung bei | Führungswechsel | Median | P90 | Ende in 20 min |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ausgangsstand (ohne Ausbau) | 26 % | 4,1 | 8,5 min | 13,0 min | 100 % |
| Standard (20 %, Verlust 1, `final`) | 27 % | 4,9 | 8,2 min | 13,1 min | 97 % |
| Aufschlag 0 % | 30 % | 5,8 | 9,7 min | 19,0 min | 92 % |
| Verlust aller Stufen | 27 % | 4,9 | 8,3 min | 13,1 min | 98 % |
| `rebuild` | 28 % | 4,9 | 8,2 min | 14,3 min | 96 % |

- **Aufschlag:** Der Aufschlag begrenzt vor allem die Partiedauer. Ohne ihn verdreifacht sich die mittlere Stufe, und die Partien werden auf Groß zu lang. Der Bremseffekt auf den Führenden kommt überwiegend aus dem Ausbau selbst: Verteidiger mit hoher Produktion halten länger, und eroberte Planeten verlieren eine Stufe.
- **Stufenverlust:** Die Übernahme von Stufen lässt die Entscheidung nicht früher fallen. In KI-Partien werden fast nur Planeten der Stufe 1 erobert; dann sind beide Regeln gleich.
- **Hauptstadtregel:** Die KI verliert ihre Hauptstadt fast nur im Zusammenbruch (Stichprobe: 57 von 58 Verlusten in der letzten Minute). `rebuild` ändert daher wenig.

## Hauptstadtregel mit Begründung

`final` bleibt. Die Rückfallregel verlangt `rebuild` nur, wenn „Entscheidung bei“ auf Groß mit `final` unter dem Ausgangsstand liegt; sie liegt mit 27 % darüber (26 %). Inhaltlich spricht dafür, dass `final` die Hauptstadt zu einem echten Risiko macht, ohne die Partien messbar früher zu entscheiden. Ob Menschen die gegnerische Hauptstadt gezielt früher angreifen als die KI, zeigt erst der Spieltest.

## Abweichungen und Auslegungen

- **A1 Hauptstadtkosten 10 statt 15 × Größe.** Mit 15 erreichte Mittel mit Ausbau gegen Mittel ohne Ausbau 48 / 55 / 59 %. Die Senkung war der wirksamste einzelne Hebel (billigere Stufen oder weniger Aufschlag wirkten schwächer und hätten E28 berührt). Abstimmung der Ausbauwerte ist nach REQ-N4.14 erlaubt.
- **A2 Leicht behält seine Reserve.** Leicht baut nur, wenn nach dem Bau 40 % des Bestands bleiben. Ohne diese Bedingung steckte Leicht mehr in Ausbau als Mittel (Ziel REQ-N4.10 verfehlt), weil seine Planeten oft voll sind. Das setzt E33 „zurückhaltender“ um.
- **A3 Auslöser „voll oder Überschuss“ bei Mittel.** Ein voller Planet hat stets Überschuss; der Auslöser fällt deshalb mit „Überschuss laut Zeitleiste“ zusammen. Der Unterschied zu Schwer liegt im Horizont der Zeitleiste (10 s statt 20 s), in Ort, Gleichzeitigkeit und Reihenfolge.
- **A4 „Nur aus Überschuss, den kein Angriff braucht“.** Mittel und Schwer greifen nur von Frontplaneten an. Hinterlandplaneten zahlen ihren Ausbau deshalb vor der Umverteilung; Frontengpässe (Schwer) bauen erst nach den Angriffen. Der Ausbau konkurriert also mit der Verlegung an die Front, nicht mit geplanten Angriffen.
- **A5 Sparen auf die Hauptstadt.** Leicht und Mittel lassen auf dem gewählten Hauptstadtplaneten die Kosten liegen und bauen dort keine Stufe. Ohne das baute Mittel gegen Passiv nur in 70–80 % eine Hauptstadt (Ziel 90 %). Schwer spart nicht mit Sendesperre: Das kostete Schwer gegen Mittel 15–30 Prozentpunkte. Schwer „wartet“ stattdessen ohne Sperre und baut auf dem Wartekandidaten keine Stufe.
- **A6 Hauptstadttoleranz bei Schwer.** „Warten, wenn ein besserer Kandidat erreichbar ist“ ist so umgesetzt: Schwer nimmt einen bezahlbaren Kandidaten mit mindestens 80 % des besten Werts, wartet sonst und nimmt nie einen deutlich schlechteren. Ohne Toleranz wählte Schwer häufig Planeten der Größe 1, weil der beste Kandidat durch laufende Sendungen nie bezahlbar wurde. „Erreichbar“ umfasst Planeten, die die Zeitleiste in 20 s in eigener Hand sieht.
- **A7 Reserve nur an der Gegnergrenze.** REQ-N4.12 verlangt mehr Reserve auf ausgebauten Planeten von Schwer. Reserve auf allen ausgebauten Planeten kostete Schwer gegen Mittel 15–30 Prozentpunkte; die Reserve gilt deshalb nur dort, wo ein Verlust droht (Gegnergrenze, E17).
- **A8 Belagerungsbedarf (zusätzlich).** Ausgebaute Planeten produzieren bis 4,5 Schiffe/s und wachsen während der Belagerung. Mittel und Schwer schätzen den nötigen Angriff jetzt mit der Belagerungsproduktion (`siegeNeed`). Ohne diese Schätzung endete Schwer – Leicht auf Klein und Mittel in 8–9 von 40 Partien im Patt (Angriffswellen zu klein). Nicht gefordert, aber Voraussetzung für die Leiter.
- **A9 Schlussprüfung der Bauaufträge.** Eine Sendung nimmt mindestens den Mindestanteil und kann mehr Schiffe nehmen als reserviert. Bauaufträge, die der Bestand danach nicht deckt, entfallen (T2 fand einen ungültigen Befehl).
- **A10 Kennzahl verfehlt.** Mittel – Leicht auf Klein: Leicht 17 %, Mittel 15 % Ausbauanteil. Leicht verliert dort schnell Planeten; der Anteil bezieht sich auf eine kleine Produktion. Gegen Passiv: Leicht 13 / 8 / 4 %, Mittel 14 / 16 / 14 %.
- **A11 Baumenü per Klick (Quickfix nach der Abgabe, Vorschlag des PO).** REQ-N4.07 sah Schaltflächen beim Überfahren vor. Das funktionierte nicht zuverlässig (Lücke zwischen Planet und Schaltfläche). Jetzt öffnet ein kurzer Klick auf einen eigenen Planeten das Baumenü; Halten und Ziehen sendet wie bisher. Der Hinweis auf der Übungskarte (REQ-N4.17) nennt den Klick.
- **Widerspruch im Anforderungsdokument:** REQ-N4.11 fordert für Schwer „0 s“ und „warten, wenn ein besserer Kandidat erreichbar ist“, und als Beobachtung, dass Schwer nicht immer den Startplaneten nimmt. Zu Spielbeginn ist der Startplanet der einzige Kandidat. Gegen Passiv nimmt Schwer ihn deshalb fast immer; gegen Mittel nur in 40–48 % (Mittel, Groß), weil dort Front und Risiko die Wahl verschieben.

## Beobachtungen

- Klein: Ausbau findet in Mittel – Mittel kaum statt (Median 1 Stufe je Seite, Hauptstadt in 61–64 % der Partien). Die weite Front (E16) lässt auf Klein wenig Hinterland. Wer zuerst eine Hauptstadt hat, gewinnt auf Klein 87 % (Mittel, Groß: 57–60 %).
- Schwer – Schwer ohne Ausbau auf Groß: 10 Remis in 100 Partien (über 20 Minuten); die Seite mit Ausbau gewinnt 62 %. Unter der 90-%-Schwelle; der Ausbau ist nicht übermäßig stark.
- Hauptstadt von Mittel in Mittel – Mittel: mittlere Planetengröße 1,6–1,8 auf Mittel und Groß, also oft ein mittelgroßer Hinterlandplanet statt des Startplaneten (Startplanet in 21 % auf Groß, 62 % auf Mittel).

## Entscheidungen des PO zum Ergebnis (01.12.2026)

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E39 | Hauptstadtkosten | 10 × Größe (A1 übernommen) |
| E40 | Stufenverlust bei Eroberung | Eine Stufe (Standard bleibt) |
| E41 | Kostenaufschlag | 20 % beibehalten |
| E42 | Ausbau auf Klein | Hinnehmen; Klein bleibt die schnelle Karte mit wenig Ausbau |

Offen bleibt die Bauzeit; sie folgt aus dem Spieltest (E29, `docs/spieltest-n4.md`).

## Vorschlag für das Änderungsprotokoll im Konzept

> **v0.4 (01.12.2026):** Ausbau in zwei Stufen (Produktion und Obergrenze × 1,5 / × 2), Kosten aus dem Planetenbestand mit 20 % Aufschlag je gehaltener Stufe, Bauzeit 3 s, Verlust einer Stufe bei Eroberung. Hauptstadt einmal je Partie (+1 auf den Multiplikator, 10 × Größe, endgültig verloren bei Eroberung). KI aller Stufen baut aus und wählt eine Hauptstadt; Mittel mit Ausbau schlägt Mittel ohne Ausbau in 60–67 %. Der Ausbau verschiebt die Entscheidung auf großen Karten leicht nach hinten (27 % statt 26 %) und erhöht die Führungswechsel (4,9 statt 4,1).
