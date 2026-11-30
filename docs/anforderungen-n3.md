# Anforderungen Knotenspiel, Teil 3: Routen und KI mit Geografie (Prototyp v0.3)

Fassung 1 · Stand: 30.11.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/konzept.md`, `docs/ergebnis-n2.md`, `docs/versuch-routen.md`, `docs/ergebnis-versuch-routen.md`

Kürzel dieses Teils: REQ-N3, Commits `N3.<n>`, Branch `proto-0.3`.

## 1. Ziel und Umfang

Teil 3 macht die Routen aus dem Versuch zum Gelände des Spiels und bringt der KI bei, es zu lesen. Er soll drei Fragen beantworten:

1. Bleiben die KI-Stufen bei Raumfaktor 0,2 geordnet, wenn die KI Engpässe, Fronten und Hinterland kennt?
2. Erreicht eine Partie Mensch gegen Mittel den Zielkorridor von 3–5 / 6–10 / 10–15 Minuten?
3. Bleibt die Partie länger offen, gemessen an Entscheidungszeitpunkt und Führungswechseln?

Im Umfang:

- Routen aus dem Versuch als Standard; Raumfaktor 0,2
- Gefecht über Zeit auch auf Routen; Einholen löst Kampf aus; Gefechte blockieren die Route, nachfolgende Flotten schließen sich an
- Belagerte Planeten produzieren weiter
- KI mit Geografie: Lagebild, Zeitleiste je Planet, Umverteilung an die Front, Angriffe und Verteidigung über Routen
- KI-Leiter neu abgestimmt; Rückfallregel für den Raumfaktor
- Partiedauer: Beobachtungswert im Bot-Lauf, Zielkorridor im Spieltest
- Neue Kennzahlen; Soll: Lagebild in der Debug-Ansicht
- Soll: Spielgeschwindigkeit 1× und 2×, Hinweis auf der Übungskarte; Entfernen des Vergleichsmodus `fixed`

Nicht im Umfang:

- Verteidigerbonus, Schilde, Lanchester-Kampf
- Planetentypen, Ausbau, Credits, Karten, Truppenobergrenze der Fraktion
- Versorgungsnetz, Nebel, Missionen, mehrere KI-Gegner
- Änderungen an Fluggeschwindigkeit, Produktionsraten und Rasten der Sendegeste
- Ton, Touch, Gamepad, Lokalisierung, Deployment

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n2.md`, `docs/versuch-routen.md`, `docs/ergebnis-versuch-routen.md`, `docs/konzept.md`, dieses Dokument.
- **Voraussetzung:** Pull Request #1 (`versuch-routen` nach `main`) ist gemergt. Teil 3 entsteht auf `proto-0.3`, abgezweigt von `main`. Ist der Pull Request nicht gemergt, hält Claude Code vor dem ersten Commit an und meldet das.
- **Leitplanken:** Die Regeln aus `CLAUDE.md` gelten unverändert. `CLAUDE.md` wird in N3.1 nachgeführt: Routen sind Standard, kein Versuch mehr; Branch- und Commit-Schema für Teil 3; Verweis auf dieses Dokument.
- **Werte:** Alle Werte aus Teil 2 (Fassung 3) und dem Routenversuch gelten weiter. Fluggeschwindigkeit, Produktionsraten und Rasten bleiben bis zum nächsten Spieltest unverändert. Neue Werte in diesem Dokument sind Vorschläge und gehören in die Konfiguration.
- **KI:** Weiterhin dieselben Regeln, Informationen und Produktionsraten wie der Spieler, keine Boni. Umverteilungen zählen gegen die Höchstzahl der Sendungen pro Minute.
- **Rechenzeit:** Was nur von der Karte abhängt (Routengraph, Engpasswerte, Wegelängen), wird einmal je Karte berechnet.
- **Offene Fragen aus Teil 2:** Mit Abschnitt 4 sind die Fragen 2 bis 7 aus `docs/ergebnis-n2.md` beantwortet.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

| REQ | Titel | Priorität | Inkrement |
| --- | --- | --- | --- |
| N3.01 | Routen als Standard | Muss | N3.1 |
| N3.02 | Raumfaktor 0,2 mit Rückfallregel | Muss | N3.1, N3.4 |
| N3.03 | Gefecht über Zeit auf Routen | Muss | N3.1 |
| N3.04 | Produktion unter Belagerung | Muss | N3.1 |
| N3.05 | KI-Lagebild | Muss | N3.2 |
| N3.06 | KI-Zeitleiste je Planet | Soll | N3.2 |
| N3.07 | KI-Umverteilung an die Front | Muss | N3.3 |
| N3.08 | KI-Angriffe und -Verteidigung über Routen | Muss | N3.3 |
| N3.09 | KI-Leiter und Abstimmung | Muss | N3.4 |
| N3.10 | Partiedauer | Muss | N3.4 |
| N3.11 | Neue Kennzahlen | Muss | N3.2 |
| N3.12 | Lagebild in der Debug-Ansicht | Soll | N3.2 |
| N3.13 | Spielgeschwindigkeit | Soll | N3.5 |
| N3.14 | Vergleichsmodus `fixed` entfernen | Soll | N3.1 |
| N3.15 | Übungskarte mit Hinweis | Soll | N3.5 |

### REQ-N3.01 Routen als Standard

Die Regeln des Versuchs werden Standard für alle Karten: Gabriel-Graph als Routennetz, kein Durchflug durch fremde Planeten, automatisch der schnellste Weg über Routen oder durch den freien Raum, Tempo im eigenen Netz ×1,6 und auf anderen Routen ×1,0, Anzeige von Netz, geplantem Weg und Flugzeit. Die Kennzeichnung als Versuch entfällt in Code, Konfiguration und Dokumenten.

- [Bot] Die Tests aus `tests/routes.test.ts` gelten weiter.
- [Mensch] Routen und eigener Netzanteil sind auf jeder Kartengröße auf einen Blick erkennbar.

### REQ-N3.02 Raumfaktor 0,2 mit Rückfallregel

- Der Flug durch den freien Raum erhält den Faktor 0,2 (`routes.spaceFactor`).
- In N3.1 bis N3.3 bleibt der Standard 0,4; 0,2 ist per Konfiguration und im Bot-Runner wählbar (etwa `--space 0.2`). Erst N3.4 setzt den Standard um, wenn die Leiter hält. Bricht Teil 3 vorher ab, bleibt das Spiel auf dem ausbalancierten Stand von 0,4.
- **Rückfallregel:** Erreicht die KI bei 0,2 nach der Abstimmung die Zielwerte der Leiter nicht (REQ-N3.09), steigt der Faktor in Schritten auf 0,25 und 0,3. Standard wird der kleinste Faktor, bei dem die Leiter hält. Hält sie auch bei 0,3 nicht, bleibt 0,4, und das Ergebnisdokument begründet es.
- [Bot] Der Bot-Bericht nennt den gewählten Faktor und die Leiter für jeden geprüften Faktor.

### REQ-N3.03 Gefecht über Zeit auf Routen

- **Begegnung:** Treffen feindliche Flotten auf derselben Route aufeinander, entgegenkommend oder beim Einholen in gleicher Richtung, halten beide an und eröffnen an diesem Punkt ein Gefecht. Der sofortige 1:1-Abzug aus dem Versuch entfällt.
- **Einholen:** Es entsteht, wenn eine Flotte schneller ist als die feindliche vor ihr, etwa im eigenen Netz (×1,6 gegenüber ×1,0) oder bei späterem Start.
- **Austausch:** Wie an Planeten (REQ-N2.13): Je Austausch verliert jede Seite ein Schiff; Rate `battle.baseRate + battle.perShip × beteiligte Schiffe`.
- **Blockade:** Solange das Gefecht läuft, kommt keine Flotte an dieser Stelle vorbei.
- **Anschluss:** Flotten beider Seiten, die die Stelle erreichen, treten dem Gefecht bei. Flotten derselben Fraktion verstärken ihre Seite.
- **Ende:** Die Überlebenden setzen ihren geplanten Weg fort. Bei Gleichstand sind beide Seiten vernichtet. Der Weg wird nicht neu geplant.
- **Freier Raum:** Dort gibt es weiterhin keine Begegnungen.
- **Darstellung:** Das Gefecht erscheint als zwei Schwärme an der Stelle mit beiden Zahlen; Effekte wie an Planeten.
- [Bot] Tests: Gegenverkehr, Einholen, Blockade, Anschluss beider Seiten, Fortsetzen des Weges, Gleichstand, keine Begegnung im freien Raum, Determinismus.
- [Mensch] Ein Gefecht auf einer Route ist als Vorgang erkennbar, und man sieht, wer es gewinnt.

### REQ-N3.04 Produktion unter Belagerung

- Ein belagerter Planet produziert weiter, nach Rate und Obergrenze wie sonst. Neue Schiffe treten sofort der Verteidigung bei. Das ersetzt die Regel „Ein belagerter Planet produziert nicht“ aus REQ-N2.13.
- Belagerungen enden weiterhin, weil die Austauschrate (mindestens 2 Schiffe pro Sekunde) über der höchsten Produktionsrate (1,5) liegt. Ein Test sichert das ab.
- **Messlauf:** In N3.1 bei Raumfaktor 0,4 je 200 Partien Mittel gegen Mittel, mit und ohne diese Regel. Verglichen werden Dauer, Besitzwechsel, Führungswechsel und Entscheidungszeitpunkt. So ist die Wirkung dieser einen Regel sichtbar.
- [Bot] Tests: Produktion während des Gefechts; Obergrenze greift; Belagerung endet in einem Szenario mit Größe 3 gegen eine kleine Angreiferflotte.

### REQ-N3.05 KI-Lagebild

Die KI kennt Routen bisher nur als Flugzeit. Das Lagebild beschreibt die Karte als Gelände.

- **Je Karte, einmal:** Routendistanzen zwischen allen Planeten und ein Engpasswert je Planet. Vorschlag: der Anteil der kürzesten Routenwege zwischen allen Planetenpaaren, die durch den Planeten führen. Ein anderes Maß ist zulässig, wenn es auf den Testkarten dasselbe leistet.
- **Je Entscheidung:** Einteilung der eigenen Planeten in Front (Route zu einem fremden Planeten oder fremde Stärke in kurzer Flugzeit) und Hinterland. Dazu der Bedarf je Frontplanet: fremde Stärke in Reichweite abzüglich eigener Stärke.
- **Verwendung:** Die Zielbewertung berücksichtigt den Engpasswert eines Ziels und seine Wirkung auf das eigene Netz. Ein Ziel, das zwei eigene Teilnetze verbindet, ist mehr wert, weil das eigene Netz schneller ist.
- Stufen: Leicht nutzt das Lagebild nicht. Mittel nutzt Front und Hinterland. Schwer nutzt zusätzlich den Engpasswert.
- [Bot] Testkarten: Kette, Sanduhr mit einem Engpass, Ring. Das Lagebild erkennt dort Engpass, Front und Hinterland richtig.
- [Bot] Das Lagebild einer großen Karte entsteht in weniger als 20 ms.

### REQ-N3.06 KI-Zeitleiste je Planet (Soll)

- Für jeden Planeten wird vorhergesagt, wer ihn in den nächsten Sekunden besitzt und wie viele Schiffe dort stehen. Grundlage sind Produktion, Obergrenze, anfliegende Flotten und laufende Gefechte. Neue Befehle sind nicht eingerechnet. Horizont als Stufenwert, Vorschlag 10 s für Mittel und 20 s für Schwer.
- **Überschuss** ist, was ein Planet abgeben kann, ohne in der Vorhersage zu fallen oder bereits geplante Sendungen zu gefährden.
- Die Zeitleiste fasst `expectedGarrison`, `threats` und `strikePotential` aus `src/ai/estimate.ts` in einem Modell zusammen. Sie nutzt dieselbe Gefechtslogik wie die Simulation.
- Vorbild: Der Sieger des Planet-Wars-Wettbewerbs 2010 (Gábor Melis) rechnete genauso mit Zukunft und Überschuss je Planet.
- [Bot] In Szenarien ohne neue Befehle stimmt die Vorhersage mit dem Simulationsverlauf überein, mit höchstens einem Schiff Abweichung.

### REQ-N3.07 KI-Umverteilung an die Front

- Hinterlandplaneten schicken ihren Überschuss über das eigene Netz an Frontplaneten mit Bedarf. Volle Hinterlandplaneten produzieren nicht; Umverteilung verhindert, dass Produktion verfällt.
- Stufen: Leicht verteilt nicht um. Mittel schickt Überschuss an den nächsten Frontplaneten. Schwer verteilt nach Bedarf und hält Engpässe bevorzugt stark.
- Im Planet-Wars-Wettbewerb galt die Umverteilung als einer der Hauptfaktoren der stärksten Bots.
- [Bot] Kennzahl „Anteil der Schiffe auf Frontplaneten“ (REQ-N3.11) liegt bei Mittel und Schwer über dem Wert von Leicht.
- [Bot] Kennzahl „verfallene Produktion“ sinkt bei Mittel und Schwer gegenüber dem Stand vor N3.3.

### REQ-N3.08 KI-Angriffe und -Verteidigung über Routen

- **Ankunftszeit:** Die KI plant mit dem Routenweg aus `src/ai/paths.ts` und rechnet erwartete Gefechte unterwegs ein (feindliche Flotten auf dem Weg).
- **Sammeln:** Schwer sammelt für einen koordinierten Angriff zuerst auf einem Frontplaneten und startet von dort. Das ersetzt die Abstimmung über lange, langsame Wege, bei der die Ankunftsgenauigkeit verloren ging.
- **Freier Raum:** Die KI fliegt durch den freien Raum nur, wenn der Weg dort deutlich schneller ist oder ein Ziel sonst nicht erreichbar ist.
- **Engpässe:** Schwer greift gegnerische Engpässe gezielt an, wenn ihr Verlust das gegnerische Netz trennt. Eigene Engpässe hält es mit einer Reserve nach Bedarf.
- **Verteidigung:** Mittel und Schwer verstärken bedrohte Frontplaneten über das eigene Netz. Schwer räumt nicht haltbare Planeten wie bisher.
- Die Stufentabelle aus REQ-N2.05 wird um diese Zeilen erweitert; alle Werte stehen in der Konfiguration.
- [Bot] Der Anteil der Flüge durch den freien Raum liegt bei Schwer unter dem von Leicht.
- [Mensch] Die KI greift erkennbar über Fronten und Engpässe an und verteidigt ihr Netz.

### REQ-N3.09 KI-Leiter und Abstimmung

- Die Zielwerte bleiben: je Kartengröße und 100 Partien mit wechselnden Seeds und getauschten Startpositionen Schwer – Leicht mindestens 80 %, Mittel – Leicht mindestens 65 %, Schwer – Mittel mindestens 60 %. Sie gelten beim Standard-Raumfaktor nach REQ-N3.02.
- Mittel gegen Mittel: Mindestens 90 % der Partien enden innerhalb von 20 Minuten Spielzeit.
- Seitenbalance: Mittel gegen Mittel, 200 Partien je Größe, Siegquote je Startposition zwischen 40 und 60 %.
- Jede Stufe besiegt einen passiven Gegner auf jeder Größe in allen Partien innerhalb von 20 Minuten.
- Die Regel „Überlegenheit“ und die Reserven aus Teil 2 bleiben Grundlage; ihre Werte dürfen abgestimmt werden.
- [Bot] Alle Werte oben, Stufe T3.
- [Bot] Ein Entscheidungsschritt der Stufe Schwer auf der großen Karte dauert weniger als 2 ms.
- [Bot] Soll: Die vollständige Leiter braucht weniger als 3 Minuten Rechenzeit (heute 91 s).

### REQ-N3.10 Partiedauer

- **Bot-Lauf:** Die Dauer Mittel gegen Mittel ist ein Beobachtungswert. Untergrenze: Der Median je Größe liegt nicht unter dem Routenversuch bei Raumfaktor 0,4 (1,3 / 1,8 / 2,7 Minuten). Das Kriterium aus REQ-N2.03 zum Zielkorridor entfällt für den Bot-Lauf.
- **Spieltest:** Der Zielkorridor 3–5 / 6–10 / 10–15 Minuten gilt für Mensch gegen Mittel. Nick spielt nach N3.4 drei Partien je Größe mit 1× Geschwindigkeit und trägt die Dauer vom Endbildschirm ein.
- Claude Code legt dafür `docs/spieltest-n3.md` an: Tabelle mit Größe, Seed, Ergebnis, Dauer und Bemerkung sowie die drei Fragen aus Abschnitt 1 als Beobachtungsbogen.
- [Bot] Untergrenze eingehalten.
- [Mensch] Der Median der drei Partien je Größe liegt im Korridor.

### REQ-N3.11 Neue Kennzahlen

Die Kennzahlen entstehen in N3.2, damit N3.3 und N3.4 gegen einen Vorher-Stand messen können. Der Bot-Bericht ergänzt je Paarung und Größe:

- Anteil der Sendungen und Schiffe durch den freien Raum
- Besitzwechsel an Engpässen pro Minute (Planeten im obersten Fünftel des Engpasswerts)
- Anteil der Schiffe auf Frontplaneten, über die Partie gemittelt
- Gefechte auf Routen pro Minute
- Verfallene Produktion: Anteil der Produktion, der wegen voller Planeten ausfällt

- [Bot] Die Kennzahlen sind mit demselben Seed reproduzierbar.

### REQ-N3.12 Lagebild in der Debug-Ansicht (Soll)

`?debug=1` zeigt zusätzlich je KI-Fraktion die Frontplaneten, den Engpasswert als Zahl oder Ringstärke und geplante Umverteilungen als Pfeile.

- [Mensch] Nick kann eine Umverteilung oder einen Angriff über einen Engpass anhand der Anzeige erklären.

### REQ-N3.13 Spielgeschwindigkeit (Soll)

- Schaltflächen für 1× und 2× neben der Pause. Die Simulation bleibt bei 20 Ticks pro Spielsekunde; 2× rechnet doppelt so viele Ticks je Echtzeitsekunde.
- Die Ladezeit der Sendegeste bleibt Echtzeit.
- Der Endbildschirm zeigt die Dauer in Spielzeit.
- [Bot] Test: Bei 2× ergibt dieselbe Befehlsfolge denselben Verlauf wie bei 1×.

### REQ-N3.14 Vergleichsmodus `fixed` entfernen (Soll)

`send.mode`, `send.fixedShare` und der URL-Parameter `?send` entfallen; Laden ist die einzige Sendegeste. Ein übergebener Parameter `send` wird ignoriert. Tests werden entsprechend bereinigt.

- [Bot] Alle Tests grün; kein Verweis auf `fixed` mehr im Code.

### REQ-N3.15 Übungskarte mit Hinweis (Soll)

Die Übungskarte bleibt eine Kette (Heimat – A – B – Gegner) und passiv. Beim Start erscheint ein Satz: „Schiffe fliegen über Routen. Durch fremde Planeten führt kein Weg.“

- [Mensch] Die Routenregel ist nach dem Hinweis verständlich.

## 4. Entscheidungen des PO

Vom 29.11.2026 (`docs/ergebnis-versuch-routen.md`, Abschnitt 4):

- Kein Durchflug durch fremde Planeten; entfernte Ziele erlaubt; Raumfaktor 0,2.
- Gefecht über Zeit auch auf Routen; Einholen löst Kampf aus.
- Übungskarte bleibt eine Kette.
- Die KI muss Geografie verstehen; danach wird die Leiter neu abgestimmt.
- Übernahme aller Stände nach `main` per Pull Request; noch kein Deployment.

Vom 30.11.2026:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E1 | Messung der Partiedauer | Bot-Lauf als Beobachtungswert mit Untergrenze; Zielkorridor für Mensch gegen Mittel, drei Partien je Größe |
| E2 | Hebel gegen den Schneeball | Belagerte Planeten produzieren weiter. Kein Verteidigerbonus, keine Truppenobergrenze in Teil 3 |
| E3 | Gefecht auf Routen | Blockiert die Route; nachfolgende Flotten schließen sich an |
| E4 | Kampfmodell | 1:1 symmetrisch |
| E5 | KI-Regel „Überlegenheit“ und höhere Reserven | Übernommen |
| E6 | KI verfehlt die Leiter bei 0,2 | Raumfaktor schrittweise anheben (0,25, 0,3) |
| E7 | Vergleichsmodus `fixed` | Streichen |
| E8 | Rest aus N2.6 | Spielgeschwindigkeit 2× in Teil 3; mehrere KI-Gegner später |
| E9 | Umfang Teil 3 | Nur Routen und KI-Geografie plus E2 |
| E10 | Reihenfolge ab Teil 4 | Teil 4 Planetentypen und Ausbau, Teil 5 Karten; danach Kampagne, Versorgung, Nebel |
| E11 | Ausgangspunkt | Pull Request #1 mergen; `proto-0.3` von `main` |
| E12 | Tempo, Produktion, Rasten | Unverändert bis zum Spieltest |
| E13 | Kürzel | REQ-N3, Commits `N3.<n>`, Branch `proto-0.3` |

Ergänzt am 30.11.2026 in der Umsetzungssitzung:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E14 | Pull Request #1 | Von Claude Code gemergt (CI grün) |
| E15 | Halt nach N3.1 | Nein, Durchlauf bis N3.5 |
| E16 | Front im Lagebild (REQ-N3.05) | Wortlaut gilt: Auch eine Route zu einem neutralen Planeten macht einen eigenen Planeten zur Front |

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N3.1 | Voraussetzung prüfen, `CLAUDE.md` nachführen; REQ-N3.01, N3.03, N3.04, N3.14; Raumfaktor 0,2 wählbar (N3.02); Messlauf zur Belagerung | Neue Regeln spielbar, Standard noch 0,4; Wirkung der Belagerungsregel gemessen |
| N3.2 | REQ-N3.05, N3.06, N3.11, N3.12; Vorher-Messung der neuen Kennzahlen | KI kennt das Gelände; Lagebild sichtbar; Ausgangswerte liegen vor |
| N3.3 | REQ-N3.07, N3.08 | KI verteilt um und greift über Routen an |
| N3.4 | REQ-N3.02 (Standard setzen), N3.09, N3.10; Abstimmung über die Konfiguration | Leiter erfüllt, Raumfaktor festgelegt, Messwerte und Spieltestbogen liegen vor |
| N3.5 | REQ-N3.13, N3.15 | Soll-Umfang |

Abbruchregel:

- Jedes Inkrement endet mit einem spielbaren Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- Bis N3.4 abgeschlossen ist, bleibt der Raumfaktor 0,4 Standard.
- Nick legt im Start-Prompt fest, ob Claude Code nach N3.1 anhält, damit er die Gefechte auf Routen und die Belagerungsregel früh prüfen kann.
- Zum Schluss entsteht `docs/ergebnis-n3.md`: umgesetzt, nicht umgesetzt, gewählter Raumfaktor mit Begründung, Stufenwerte, Leiter für jeden geprüften Faktor, Messlauf zur Belagerung, neue Kennzahlen, Abweichungen, offene Fragen an den PO und ein Vorschlag für das Änderungsprotokoll im Konzept.

Teststufen (Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: wie T2, dazu die vollständige KI-Leiter

N3.4 schließt immer mit T3 ab.

## 6. Schwache Annahmen und offene Punkte

- **Wirkung der Belagerungsregel:** Dass Weiterproduzieren die Partie spürbar verlängert, ist unbelegt. Der Messlauf in N3.1 zeigt es, bevor die KI-Arbeit beginnt.
- **Engpässe im Gabriel-Graph:** Das Netz ist eben und dicht (2,8 / 3,3 / 3,7 Routen je Planet). Echte Engpässe können selten sein; dann unterscheidet der Engpasswert wenig, und die Festung aus Teil 4 hätte keinen natürlichen Ort. Das Ergebnisdokument soll die Verteilung des Engpasswerts je Größe zeigen. Ein Generator mit gezielten Engpässen wäre eine Aufgabe für Teil 4.
- **Rückfall beim Raumfaktor:** Steigt der Faktor über 0,2, wird der freie Raum wieder attraktiver und das Chaos größer. Das kann die Entscheidung des PO für 0,2 aufheben; das Ergebnisdokument soll den Preis beziffern.
- **Kleine Stichprobe im Spieltest:** Drei Partien je Größe zeigen eine Richtung, keine belastbare Dauer. Eine deutliche Verfehlung ist trotzdem ein klares Signal.
- **KI-Stärke gegen Menschen:** Die Leiter misst weiter nur KI gegen KI. Ob Schwer einen Menschen fordert, zeigt erst der Spieltest.
- **Rechenzeit:** Zeitleiste und Lagebild kosten Rechenzeit je Entscheidung. Die Grenze von 2 ms je Schritt kann eng werden; die Vorberechnung je Karte soll das abfangen.

## 7. Ausblick

- Teil 4: Planetentypen Werft, Festung und Relais, eventuell Reaktor mit Truppenobergrenze; Ausbau, der Schiffe kostet, mit steigenden Kosten und Stufenverlust bei Eroberung
- Teil 5: Karten in der Partie mit Doktrinen und gezielten Karten, ausgelöst durch eigene Verluste und abgewehrte Angriffe
- Danach: Kampagne und Missionen, Versorgungsnetz, Nebel, mehrere KI-Gegner

Bewertung und Quellen dazu liegen im Projekt unter `knotenspiel/ideen-und-features.md`; für Teil 3 sind sie nicht nötig.

## 8. Start-Prompt (Vorlage)

```text
Lies CLAUDE.md, docs/STAND.md, docs/ergebnis-n2.md, docs/versuch-routen.md, docs/ergebnis-versuch-routen.md, docs/konzept.md und docs/anforderungen-n3.md.
Prüfe, dass Pull Request #1 nach main gemergt ist, und lege proto-0.3 von main an. Ist er nicht gemergt, halte an und melde es.
Setze Teil 3 nach dem Inkrementplan um. Teststufe T2; N3.4 schließt mit T3 ab.
Halte nach N3.1 an und berichte, damit ich Gefechte auf Routen und die Belagerungsregel prüfen kann.
Bei Widersprüchen zwischen älteren Dokumenten und docs/anforderungen-n3.md gilt anforderungen-n3.md; vermerke jeden Fall im Ergebnisdokument.
```
