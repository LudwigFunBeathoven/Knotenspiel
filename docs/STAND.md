# Stand Knotenspiel

Branch `proto-0.4` · letztes Inkrement: **N4.6** (Quickfix Baumenü) · T2 grün (193 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n4.md` (Fassung 2). Ergebnis: `docs/ergebnis-n4.md`. Spieltest: `docs/spieltest-n4.md` (offen). PO-Entscheidungen zum Ergebnis: E39–E42 (Hauptstadt 10 × Größe, Verlust einer Stufe, Aufschlag 20 %, Klein hinnehmen). Teil 1–3 und die Clusterkarten sind in `main` (Pull Requests #1–#3). Ausgangsstand für Teil 4: Leiter `docs/sim/versuch-cluster/`.

## Inkremente Teil 4

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N4.1 | fertig | Ausbaustufen, Kosten mit Aufschlag, Bauzeit, Verlust bei Eroberung, Hauptstadt, Kennzahlen; Bot-Runner-Optionen |
| N4.2 | fertig | Schaltflächen am Planeten, Anzeige von Stufe, Hauptstadt und Bau, Bauzeit per URL |
| N4.3 | fertig | KI-Ausbau, KI-Hauptstadt, Ziele und Zeitleiste mit Ausbau, Debug |
| N4.4 | fertig | Leiter (T3), Messläufe, Spieltestbogen, Abstimmung |
| N4.5 | fertig | Hinweis auf der Übungskarte |
| N4.6 | fertig | Quickfix des PO: Baumenü per Klick statt beim Überfahren |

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
| N4.10 KI-Ausbau | umgesetzt (`src/ai/upgrade-plan.ts`) | `upgrade-plan.test.ts`; Kennzahlen im Bot-Bericht |
| N4.11 KI-Hauptstadt | umgesetzt | `upgrade-plan.test.ts` |
| N4.12 Ziele und Zeitleiste | umgesetzt (Zeitleiste mit Bau, Zielwert, Reserve, Belagerungsbedarf) | `forecast.test.ts`, `upgrade-plan.test.ts` |
| N4.13 Debug | umgesetzt (Kandidaten, Hauptstadt, nächster Bau) | – |
| N4.14 KI-Leiter | erfüllt bis auf eine Kennzahl (Mittel – Leicht auf Klein: Ausbauanteil Leicht 17 % > Mittel 15 %) | `docs/sim/n4/` |
| N4.15 Messläufe | erfüllt; Rückfallregel greift nicht, `final` bleibt | `docs/sim/n4-aufschlag/`, `-stufenverlust/`, `-hauptstadt/` |
| N4.16 Partiedauer und Spieltest | Bot-Werte erfüllt; Spieltest offen | Leiter, `docs/spieltest-n4.md` |
| N4.17 Hinweis | umgesetzt (nach dem Routenhinweis 10 s, `Hud.showHints`) | Browser-Prüfung |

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

## Umsetzungsdetails N4.3

- `src/ai/upgrade-plan.ts`: Planer je Entscheidung in zwei Phasen. „Früh“ (nach der Verteidigung, vor Umverteilung und Angriffen): Hauptstadt und Stufen im Hinterland, bei Leicht auf allen Planeten. „Spät“ (nach den Angriffen): nur Schwer, auf Engpässen an der Front ohne Bedrohung. Angriffe ziehen bei Mittel und Schwer nur von Frontplaneten; das Hinterland zahlt den Ausbau also aus Schiffen, die sonst an die Front verlegt würden.
- Bezahlbar ist ein Bau, wenn der Bestand abzüglich Reservierungen der Entscheidung die Kosten deckt, mit Zeitleiste höchstens bis zum Überschuss. Leicht verlangt zusätzlich einen vollen Planeten (≥ 90 % der Obergrenze). Jeder Bau ist ein Befehl im Budget; Bauaufträge stehen in der Befehlsliste hinter den Sendungen.
- Reihenfolge: Leicht Zufall, Mittel größter Planet, Schwer Produktionsgewinn × Restspielzeit (angenommen 480 s, mindestens 90 s) abzüglich Kosten je Schiff; Schwer baut nur, was sich bis Spielende auszahlt. Der Aufschlag eigener Aufträge derselben Entscheidung ist eingerechnet.
- Hauptstadt: Leicht ab 60 s größter Planet; Mittel ab 20 s größter Hinterlandplanet (Gleichstand: kleinerer Engpasswert). Beide sparen auf dem gewählten Planeten (Sendungen lassen die Kosten dort liegen) und bauen dort keine Stufe. Schwer ab 0 s: Wert = Produktionsgewinn × Restspielzeit × (1 − Risiko) − Kosten; Risiko 50 % an der Gegnergrenze, 25 % an der Front. Schwer nimmt einen bezahlbaren Kandidaten mit mindestens 80 % des besten Werts; sonst wartet es auf den besten, wenn Bestand und Produktion ihn in 20 s bezahlen, oder auf einen Planeten, den die Zeitleiste in 20 s in eigener Hand sieht. Ein Ansparen mit Sendesperre hat Schwer im Probelauf geschwächt (Schwer – Mittel 33–53 %) und entfällt bei Schwer.
- Ziele (Mittel, Schwer): Wert = Produktion nach der Eroberung (eine Stufe weniger) × (1 + 0,25 × Stufe), Hauptstadt × 1,5. Schwer hält auf eigenen ausgebauten Planeten an der Gegnergrenze 10 % je Stufe und 20 % für die Hauptstadt zusätzlich zurück; im Hinterland nicht (Probelauf: Reserve überall kostete Schwer 15–30 Prozentpunkte gegen Mittel).
- Belagerungsbedarf (`siegeNeed`, Mittel und Schwer): Ein produzierender Verteidiger wächst während der Belagerung. Ohne diese Schätzung griffen die KIs ausgebaute Planeten mit zu kleinen Wellen an; Schwer – Leicht endete auf Klein und Mittel in 8–9 von 40 Partien im Patt.
- Zeitleiste: laufende Bauten mit Bauende und neuem Multiplikator (gemeinsame Funktion `buildTick`).
- Debug: je KI Ausbaukandidaten und Hauptstadtkandidaten mit Kosten und Wert, nächster Bau oder Sparziel.
- Verteidigung nach `src/ai/defend.ts` ausgelagert (Dateigröße des Controllers).
- Kennzahl „Stufen je Partie (Median)“ ergänzt.

## Umsetzungsdetails N4.4

- Abstimmung: Hauptstadtkosten 10 × Größe statt 15 (Mittel mit gegen ohne Ausbau auf Mittel/Groß 55–59 % → 67/65 %); Leicht behält beim Ausbau seine übliche Reserve (40 %), damit sein Ausbauanteil unter dem von Mittel liegt (E33 „zurückhaltender“). Übrige Werte wie vorgeschlagen.
- Schlussprüfung der Bauaufträge (`affordableBuilds`): Eine Sendung nimmt mindestens den Mindestanteil und kann mehr Schiffe nehmen als reserviert; ein Bau, den der Bestand danach nicht mehr deckt, entfällt (T2 fand einen ungültigen Befehl).
- Leiter (`docs/sim/n4/`, 256 s Rechenzeit): alle Zielwerte aus REQ-N3.09 erfüllt; Mittel – Mittel ohne Ausbau 60 / 67 / 65 %; Schwer – Schwer ohne Ausbau 59 / 69 / 62 % (unter 90 %); Hauptstadt gegen Passiv 100 % auf allen Stufen; Schwer baut die Hauptstadt in Schwer – Mittel auf Mittel/Groß in 48 / 40 % der Partien auf dem Startplaneten.
- Messläufe je 200 Partien (`docs/sim/n4-*/README.md`): Groß „Entscheidung bei“ 27 % (Ausgangsstand 26 %), Führungswechsel 4,9 (4,1).
- Bot-Runner: `--name <Zusatz>` für den Dateinamen; Leiter mit Ausbau-Zielwerten und Beobachtung Schwer – Schwer ohne Ausbau.
- Testlauf im Takt-Test endet jetzt mit dem Spielende (Endlosschleife, als Mittel den Skriptspieler schneller schlug).

## Umsetzungsdetails N4.6 (Quickfix)

- Rückmeldung des PO: Das Bauen über die Schaltflächen beim Überfahren funktionierte nicht zuverlässig. Wahrscheinliche Ursache: Zwischen Planetenrand und Schaltfläche lag eine Lücke von etwa 5 Pixeln; auf dem Weg dorthin verlor der Zeiger den Planeten, und die Schaltflächen verschwanden.
- Neu (Vorschlag des PO): Ein kurzer Klick (unter `input.clickMs` = 300 ms, ohne den Planeten zu verlassen) auf einen eigenen Planeten öffnet das Baumenü mit denselben Schaltflächen. Es bleibt offen, bis man daneben klickt, rechts klickt, denselben Planeten erneut anklickt oder den Planeten verliert. Halten und Ziehen bleibt die Sendegeste; beim Laden verschwindet das Menü.
- Hinweis auf der Übungskarte entsprechend: „Klicke kurz auf einen eigenen Planeten, um ihn auszubauen oder zur Hauptstadt zu machen.“

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
