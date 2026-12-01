# Anforderungen Knotenspiel, Teil 4: Ausbau und Hauptstadt (Prototyp v0.4)

Fassung 2 (Entscheidungen des PO vom 01.12.2026 eingearbeitet) · Stand: 01.12.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/konzept.md`, `docs/ergebnis-n3.md`, `docs/versuch-cluster.md`, `docs/entscheidungen-n4.md`

Kürzel dieses Teils: REQ-N4, Commits `N4.<n>`, Branch `proto-0.4`.

## 1. Ziel und Umfang

Teil 4 gibt den Spielern eine zweite Verwendung für Schiffe: Sie können Planeten ausbauen und einmal je Partie eine Hauptstadt bestimmen. Er soll drei Fragen beantworten:

1. **Lohnt der Ausbau?** Eine KI mit Ausbau schlägt dieselbe Stufe ohne Ausbau deutlich.
2. **Bremst der Ausbau den Führenden (E18)?** Die Entscheidung fällt auf großen Karten später als im Ausgangsstand, und die Führung wechselt häufiger.
3. **Ist die Wahl der Hauptstadt eine echte Entscheidung?** Der Startplanet ist nicht immer die beste Wahl, und der Zeitpunkt der Wahl streut.

Im Umfang:

- Ausbau aller Planeten in zwei Stufen; Kosten aus dem Bestand mit steigendem Aufschlag; Bauzeit; Verlust bei Eroberung
- Hauptstadt: einmal je Fraktion und Partie, auf einem frei gewählten eigenen Planeten
- Bedienung per Maus und Anzeige von Stufe, Hauptstadt und Baufortschritt
- KI aller Stufen mit Ausbau und Hauptstadt; Ziele mit Ausbau
- Neue Kennzahlen, KI-Leiter mit Vergleich ohne Ausbau, Messlauf zum Kostenaufschlag
- Soll: Bauzeit im Spieltest wählbar, Hinweis auf der Übungskarte, Ausbauplan in der Debug-Ansicht

Nicht im Umfang:

- Planetentypen Werft, Festung, Relais, Reaktor (Teil 5, E26)
- Fraktionsvorrat oder Credits, Truppenobergrenze der Fraktion, Versorgungsnetz
- Karten in der Partie, Kampagne, Nebel, mehrere KI-Gegner
- Änderungen an Fluggeschwindigkeit, Produktionsraten der Größen, Rasten der Sendegeste und Kartengenerator
- Ton, Touch, Gamepad, Lokalisierung, Deployment

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n3.md`, `docs/versuch-cluster.md`, `docs/konzept.md`, `docs/entscheidungen-n4.md`, dieses Dokument.
- **Voraussetzung (E35):** E23 ist angenommen; Clusterkarten sind Standard für Mittel und Groß. `versuch-cluster` wird per Pull Request nach `main` übernommen, bevor `proto-0.4` abzweigt. Kann der Pull Request nicht gemergt werden (CI rot, Konflikte), hält Claude Code vor dem ersten Commit an und meldet das.
- **Ausgangsstand:** Die Leiter in `docs/sim/versuch-cluster/` ist der Vergleichswert für alle Messungen in Teil 4 (Groß: Entscheidung bei 26 %, Führungswechsel 4,1, Median 8,5 min).
- **Leitplanken:** Die Regeln aus `CLAUDE.md` gelten unverändert. `CLAUDE.md` wird in N4.1 nachgeführt: Verweis auf dieses Dokument, Branch- und Commit-Schema, neues Modul für den Ausbau.
- **Befehle:** Ausbau und Hauptstadt entstehen wie Sendungen nur über eine Befehlsfunktion der Simulation (Vorschlag `src/sim/upgrade.ts`). Dort liegt die Prüfung gültiger Befehle. Eingabe, KI und Bot-Runner nutzen dieselbe Funktion.
- **Werte:** Alle Werte aus Teil 3 gelten weiter. Neue Werte in diesem Dokument sind Vorschläge und gehören in die Konfiguration (Abschnitt `upgrade`).
- **KI:** Weiterhin dieselben Regeln, Informationen und Produktionsraten wie der Spieler, keine Boni.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

| REQ | Titel | Priorität | Inkrement |
| --- | --- | --- | --- |
| N4.01 | Ausbaustufen | Muss | N4.1 |
| N4.02 | Kosten mit Aufschlag | Muss | N4.1 |
| N4.03 | Bauzeit | Muss | N4.1 |
| N4.04 | Verlust bei Eroberung | Muss | N4.1 |
| N4.05 | Hauptstadt | Muss | N4.1 |
| N4.06 | Neue Kennzahlen | Muss | N4.1 |
| N4.07 | Bedienung | Muss | N4.2 |
| N4.08 | Anzeige | Muss | N4.2 |
| N4.09 | Bauzeit im Spieltest wählbar | Soll | N4.2 |
| N4.10 | KI-Ausbau | Muss | N4.3 |
| N4.11 | KI-Hauptstadt | Muss | N4.3 |
| N4.12 | KI-Ziele und Zeitleiste mit Ausbau | Muss | N4.3 |
| N4.13 | Ausbauplan in der Debug-Ansicht | Soll | N4.3 |
| N4.14 | KI-Leiter und Abstimmung | Muss | N4.4 |
| N4.15 | Messlauf Kostenaufschlag und Hauptstadtregel | Muss | N4.4 |
| N4.16 | Partiedauer und Spieltest | Muss | N4.4 |
| N4.17 | Hinweis auf der Übungskarte | Soll | N4.5 |

### REQ-N4.01 Ausbaustufen

- Jeder Planet hat eine Ausbaustufe von 0 bis 2 (`upgrade.maxLevel`). Neutrale Planeten haben Stufe 0 und bauen nicht aus.
- Multiplikator m = 1 + 0,5 × Stufe (`upgrade.levelBonus`), dazu +1 für die Hauptstadt (REQ-N4.05).
- Produktion = Rate der Planetengröße × m; Obergrenze = Obergrenze der Planetengröße × m. Die Obergrenze wird abgerundet.
- Die Funktionen für Produktion und Obergrenze der Simulation (`productionTick`, `siegeTick`) nutzen den Multiplikator; die Zeitleiste der KI bleibt dadurch deckungsgleich.
- [Bot] Tests: Produktion und Obergrenze je Stufe und Größe; Stufe 2 ist die höchste; neutrale Planeten bauen nicht aus.
- [Bot] Test: Eine Belagerung eines voll ausgebauten Planeten der Größe 3 mit Hauptstadt (m = 3, 4,5 Schiffe pro Sekunde) endet; ein ausreichend großer Angriff erobert ihn.

### REQ-N4.02 Kosten mit Aufschlag

- Grundkosten: Stufe 1 kostet 10 × Größe, Stufe 2 20 × Größe (`upgrade.cost`).
- Aufschlag: Die Grundkosten steigen um 20 % (`upgrade.escalation`) je Ausbaustufe, die die Fraktion beim Baubeginn hält oder baut. Die Hauptstadt zählt nicht. Die Kosten werden aufgerundet.
- Die Kosten werden bei Baubeginn vom Bestand des Planeten abgezogen. Ein Bau ist nur gültig, wenn der Bestand die Kosten deckt.
- [Bot] Tests: Grundkosten je Größe und Stufe; Aufschlag nach Zahl der gehaltenen und laufenden Stufen; Abzug bei Baubeginn; ungültiger Befehl bei zu kleinem Bestand; der Aufschlag sinkt, wenn die Fraktion Stufen verliert.

### REQ-N4.03 Bauzeit

- Ein Ausbau dauert `upgrade.buildTime` Sekunden, Startwert 3 s (E29). Die Hauptstadt dauert doppelt so lang (`upgrade.capitalTimeFactor` = 2).
- Während des Baus produziert der Planet mit der alten Rate weiter und kann senden. Die neue Stufe gilt ab dem Tick nach dem Bauende.
- Je Planet läuft höchstens ein Bau, Ausbau oder Hauptstadt. Ein Planet im Gefecht kann keinen Bau beginnen; ein laufender Bau setzt sich bei einem Angriff fort.
- Ablauf je Tick: Bewegen → Begegnungen → Abschnittsenden → Routengefechte → Planetengefechte → Bau → Produktion.
- Ereignisse in `state.events`: Baubeginn, Bauende, Bauabbruch.
- [Bot] Tests: Bauende nach der Bauzeit; Produktion während des Baus mit alter Rate; nur ein Bau je Planet; kein Baubeginn im Gefecht; Determinismus bei 1× und 2×.

### REQ-N4.04 Verlust bei Eroberung

- Wird ein Planet erobert, verliert er eine Ausbaustufe (`upgrade.levelLoss` = 1, E30); die übrigen Stufen übernimmt der Eroberer. Eine Hauptstadt erlischt. Ein laufender Bau bricht ab; die Kosten sind verloren.
- Übernommene Stufen zählen für den Aufschlag des Eroberers (REQ-N4.02).
- Die Variante `levelLoss` = `'all'` (Rückfall auf Stufe 0) ist in der Konfiguration vorhanden und wird nur im Messlauf (REQ-N4.15) genutzt.
- [Bot] Tests: Stufe 2 wird zu 1, Stufe 1 zu 0; Übernahme durch den Eroberer; Erlöschen der Hauptstadt; Abbruch des Baus mit Ereignis; Aufschlag des Verlierers sinkt, Aufschlag des Eroberers steigt; Variante `'all'`.

### REQ-N4.05 Hauptstadt

- Jede Fraktion kann einmal je Partie einen eigenen Planeten zur Hauptstadt bestimmen. Die Wahl ist frei; der Startplanet ist nicht vorbestimmt.
- Wirkung: +1 auf den Multiplikator aus REQ-N4.01, unabhängig von der Ausbaustufe.
- Kosten 15 × Größe (`upgrade.capitalCost`), ohne Aufschlag; Bauzeit nach REQ-N4.03.
- Ein Hauptstadtbau verbraucht die Wahl erst mit dem Bauende. Bricht er durch Eroberung ab, darf die Fraktion neu wählen.
- Wird die fertige Hauptstadt erobert, ist sie für die Partie verloren (E32, Regel `capitalLoss: 'final'`). Die Alternative `'rebuild'` (neue Wahl zu doppelten Kosten) ist in der Konfiguration vorhanden und wird nur im Messlauf (REQ-N4.15) oder nach der Rückfallregel genutzt.
- [Bot] Tests: nur eine Hauptstadt je Fraktion; zweiter Befehl ungültig; Wirkung kombiniert mit Stufe 0 und 2; neue Wahl nach Abbruch; keine neue Wahl nach Verlust bei `final`; neue Wahl zu doppelten Kosten bei `rebuild`.

### REQ-N4.06 Neue Kennzahlen

Die Kennzahlen entstehen in N4.1, damit N4.3 und N4.4 gegen einen Stand ohne KI-Ausbau messen können. Der Bot-Bericht ergänzt je Paarung und Größe, je Seite A / B:

- Anteil der produzierten Schiffe, der in Ausbau und Hauptstadt fließt
- Gestartete, abgeschlossene und abgebrochene Bauten pro Minute
- Mittlere Ausbaustufe je eigenem Planeten, über die Partie gemittelt
- Hauptstadt: Anteil der Partien mit Hauptstadt, Median des Zeitpunkts, Anteil auf dem Startplaneten, mittlere Größe, Anteil an der Gegnergrenze zum Bauende (E17), Anteil der Partien mit Verlust der Hauptstadt
- Je Partie: durch Eroberung verlorene und übernommene Ausbaustufen pro Minute; Siegquote der Seite, die zuerst eine Hauptstadt hat

Weiter geführt: Entscheidung bei, Führungswechsel, verfallene Produktion, Besitzwechsel an Engpässen.

- [Bot] Die Kennzahlen sind mit demselben Seed reproduzierbar.

### REQ-N4.07 Bedienung

- Beim Überfahren eines eigenen Planeten mit der Maus erscheinen außerhalb des Planetenrands bis zu zwei Schaltflächen: nächste Ausbaustufe mit Kosten und, solange die Fraktion keine Hauptstadt hat, Hauptstadt mit Kosten (E34).
- Ein Klick auf eine Schaltfläche gibt den Befehl. Reicht der Bestand nicht, ist die Schaltfläche ausgegraut und ohne Wirkung. Während eines Baus zeigt sie den Fortschritt statt der Kosten.
- Die Schaltflächen liegen außerhalb der Trefferfläche des Planeten, damit das Laden der Sendegeste unverändert bleibt. Mindestgröße wie die Trefferfläche der Planeten (`input.minHitRadiusPx`).
- Die Sendegeste hat Vorrang: Während des Ladens erscheinen keine Schaltflächen.
- [Bot] Tests der Zustandsmaschine: Schaltflächen nur über eigenen Planeten, nicht während des Ladens; Klick auf eine ausgegraute Schaltfläche erzeugt keinen Befehl.
- [Mensch] Ausbau und Hauptstadt gelingen ohne Tastatur. Fehlklicks zwischen Senden und Ausbau sind selten.

### REQ-N4.08 Anzeige

- Ausbaustufe je Planet als Markierung am Planeten (Vorschlag: ein bis zwei Ringe oder Punkte), für alle Fraktionen sichtbar.
- Hauptstadt mit eigenem Zeichen, für alle Fraktionen sichtbar.
- Laufender Bau als Fortschrittsring; Bauende und Bauabbruch mit kurzem Effekt aus den Ereignissen.
- Die Obergrenze in der Bestandsanzeige folgt dem Multiplikator.
- [Mensch] Stufe, Hauptstadt und laufender Bau sind bei eigenen und gegnerischen Planeten auf einen Blick erkennbar.

### REQ-N4.09 Bauzeit im Spieltest wählbar (Soll)

- URL-Parameter `?build=<Sekunden>` setzt die Bauzeit zwischen 2 und 5 s; andere Werte werden auf diesen Bereich begrenzt. Ohne Parameter gilt die Konfiguration.
- Der Endbildschirm nennt die verwendete Bauzeit.
- [Bot] Test der Parameterprüfung.

### REQ-N4.10 KI-Ausbau

Alle Stufen bauen aus und nutzen beide Stufen (E33). Die Stufentabelle aus REQ-N2.05 wird erweitert; alle Werte stehen in der Konfiguration.

| Wert | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Auslöser | Planet voll (Bestand ≥ 90 % der Obergrenze) | Planet voll oder Überschuss laut Zeitleiste ≥ Kosten | Überschuss laut Zeitleiste ≥ Kosten |
| Ort | jeder eigene Planet | nur Hinterland | Hinterland; Front nur bei Engpässen ohne Bedrohung |
| Gleichzeitige Bauten | 1 | 2 | unbegrenzt |
| Reihenfolge | Zufall unter den Kandidaten | größter Planet zuerst | höchster Produktionsgewinn je Schiff, mit Restspielzeit gewichtet |

- Bauaufträge zählen gegen die Höchstzahl der Befehle pro Minute.
- Ausbau steht in Konkurrenz zu Angriffen: Mittel und Schwer bauen nur aus Überschuss, den kein geplanter Angriff und keine Verteidigung braucht.
- [Bot] Alle Stufen erreichen in Mittel gegen Mittel bzw. Stufe gegen Passiv mindestens eine Ausbaustufe je Partie im Median.
- [Bot] Der Anteil der Schiffe in Ausbau liegt bei Leicht unter dem von Mittel.

### REQ-N4.11 KI-Hauptstadt

| Wert | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Frühester Zeitpunkt | 60 s | 20 s | 0 s |
| Wahl | größter eigener Planet | größter Hinterlandplanet; bei Gleichstand der mit dem kleinsten Engpasswert | Bewertung aus Produktionsgewinn × geschätzter Restspielzeit, abzüglich Risiko aus Bedrohung und Nähe zur Gegnergrenze |
| Warten | nein | nein | ja, wenn ein besserer Kandidat innerhalb von 20 s erreichbar oder bezahlbar ist |

- [Bot] Alle Stufen bestimmen in mindestens 90 % der Partien gegen Passiv eine Hauptstadt.
- [Bot] Schwer wählt in Schwer gegen Mittel auf Mittel und Groß nicht in allen Partien den Startplaneten (Beobachtung; Leitfrage 3).

### REQ-N4.12 KI-Ziele und Zeitleiste mit Ausbau

- Die Zeitleiste rechnet laufende Bauten mit Bauende und neuem Multiplikator ein.
- Mittel und Schwer bewerten gegnerische Hauptstädte und ausgebaute Planeten höher: Die Eroberung vernichtet eine Stufe des Gegners und übernimmt den Rest. Vorschlag: Zielwert × (1 + 0,25 × Stufe), Hauptstadt × 1,5. Der Aufschlag durch übernommene Stufen fließt in die Bewertung ein.
- Schwer berücksichtigt bei eigenen ausgebauten Planeten den drohenden Verlust in der Verteidigung und hält dort mehr Reserve.
- [Bot] In Szenarien mit Bau ohne neue Befehle stimmt die Zeitleiste mit der Simulation überein, höchstens ein Schiff Abweichung.

### REQ-N4.13 Ausbauplan in der Debug-Ansicht (Soll)

`?debug=1` zeigt je KI-Fraktion die Kandidaten für Ausbau und Hauptstadt mit Bewertung und den nächsten geplanten Bau.

- [Mensch] Nick kann die Wahl der Hauptstadt durch Schwer anhand der Anzeige erklären.

### REQ-N4.14 KI-Leiter und Abstimmung

- Die Zielwerte aus REQ-N3.09 gelten unverändert, mit Ausbau auf allen Stufen.
- **Neue Paarung (Leitfrage 1):** Mittel gegen Mittel ohne Ausbau, je Größe 200 Partien, getauschte Startplätze. Ziel: mindestens 60 % Siege für die Seite mit Ausbau. Der Bot-Runner kann den Ausbau je Seite abschalten (Vorschlag `--no-upgrade b`).
- Beobachtung: Schwer gegen Schwer ohne Ausbau; liegt die Siegquote über 90 %, nennt das Ergebnisdokument den Ausbau als möglicherweise zu stark.
- Die Stufenwerte aus REQ-N4.10 bis N4.12 und die Ausbauwerte aus REQ-N4.01 bis N4.05 dürfen abgestimmt werden. Bauzeit und Hauptstadtregel bleiben bis zum Spieltest bzw. zur Rückfallregel fest.
- [Bot] Alle Werte oben, Stufe T3.
- [Bot] Ein Entscheidungsschritt der Stufe Schwer auf der großen Karte dauert weniger als 2 ms (95. Perzentil).
- [Bot] Soll: Die vollständige Leiter braucht weniger als 6 Minuten Rechenzeit.

### REQ-N4.15 Messlauf Kostenaufschlag und Hauptstadtregel

- **Kostenaufschlag (Leitfrage 2):** In N4.4 je 200 Partien Mittel gegen Mittel je Größe, mit Aufschlag 0 % und 20 %. Verglichen werden Entscheidung bei, Führungswechsel, Dauer und Anteil der Schiffe in Ausbau, jeweils auch gegen den Ausgangsstand (Abschnitt 2).
- **Stufenverlust (E30):** Dieselbe Messung mit `levelLoss` 1 und `'all'`. Das Ergebnisdokument nennt, ob die Übernahme von Stufen die Entscheidung früher fallen lässt; die Wahl bleibt beim PO.
- **Hauptstadtregel:** Dieselbe Messung mit `capitalLoss` `final` und `rebuild`.
- **Rückfallregel (E32):** Liegt „Entscheidung bei“ auf Groß mit `final` unter dem Ausgangsstand und mit `rebuild` darüber, wird `rebuild` Standard.
- Ziel für Leitfrage 2 (Beobachtung mit Untergrenze): Mit dem gewählten Standard liegt „Entscheidung bei“ Mittel gegen Mittel auf Groß nicht unter dem Ausgangsstand, und die Führungswechsel sinken nicht.
- [Bot] Berichte unter `docs/sim/n4-aufschlag/`, `docs/sim/n4-stufenverlust/` und `docs/sim/n4-hauptstadt/`.

### REQ-N4.16 Partiedauer und Spieltest

- **Bot-Lauf:** Mindestens 90 % der Partien Mittel gegen Mittel enden innerhalb von 20 Minuten. Der Median liegt nicht unter der Untergrenze aus REQ-N3.10.
- **Spieltest:** Zielkorridor 3–5 / 6–10 / 10–15 Minuten für Mensch gegen Mittel bei 1×, drei Partien je Größe. Zusätzlich je eine Partie mit Bauzeit 2 s und 5 s auf Mittel.
- Claude Code legt `docs/spieltest-n4.md` an: Partientabelle wie in Teil 3, ergänzt um Bauzeit, Zeitpunkt und Ort der eigenen Hauptstadt. Beobachtungsbogen mit den drei Leitfragen und der Frage nach der Bauzeit.
- [Bot] Werte oben.
- [Mensch] Der Median je Größe liegt im Korridor; der PO legt die Bauzeit fest.

### REQ-N4.17 Hinweis auf der Übungskarte (Soll)

Nach dem Routenhinweis erscheint 10 s lang: „Fahre über einen eigenen Planeten, um ihn auszubauen oder zur Hauptstadt zu machen.“

- [Mensch] Ausbau und Hauptstadt sind nach dem Hinweis ohne weitere Erklärung auffindbar.

## 4. Entscheidungen des PO

Begründungen und Optionen: `docs/entscheidungen-n4.md`.

Aus früheren Teilen gelten weiter: E12 (Tempo, Produktion, Rasten unverändert bis zum Spieltest), E16 und E17 (Front im Lagebild weit, Kennzahl eng), E18 (Ausbau bremst den Führenden über Stufenverlust und steigende Kosten), E25 (Raumfaktor 0,2).

| Nr | Frage | Entscheidung (01.12.2026) |
| --- | --- | --- |
| E26 | Umfang Teil 4 | Ausbau und Hauptstadt; Planetentypen in Teil 5 |
| E27 | Wirkung des Ausbaus | Zwei Stufen; Produktion und Obergrenze ×1,5 bzw. ×2 |
| E28 | Kosten | Aus dem Planetenbestand; 10 bzw. 20 × Größe; +20 % je gehaltener Stufe |
| E29 | Bauzeit | 2–5 s, Startwert 3 s; Festlegung im Spieltest |
| E30 | Ausbau bei Eroberung | Eine Stufe geht verloren, der Eroberer übernimmt den Rest; laufender Bau bricht ab |
| E31 | Hauptstadt | Einmal je Partie, frei gewählt; +1 auf den Multiplikator; 15 × Größe; doppelte Bauzeit |
| E32 | Verlust der Hauptstadt | Endgültig, mit Rückfallregel auf neue Wahl zu doppelten Kosten |
| E33 | KI | Alle Stufen nutzen alles; Leicht später und zurückhaltender |
| E34 | Bedienung | Schaltflächen am Planeten beim Überfahren |
| E35 | Kartenbasis | E23 angenommen: Clusterkarten Standard für Mittel und Groß; `versuch-cluster` vor Teil 4 nach `main` |
| E36 | Kürzel | REQ-N4, `N4.<n>`, `proto-0.4` |

Ergänzt in der Umsetzungssitzung am 01.12.2026:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E37 | Halt nach N4.2 | Kein Halt; Durchlauf bis N4.5 mit spielbarer Version am Ende (Auftrag des PO: „wie immer eine spielbare Version am Ende“) |
| E38 | Pull Request `versuch-cluster` | Pull Request #3 von Claude Code nach grüner CI gemergt; `proto-0.4` von `main` (39d955b) |

`docs/entscheidungen-n4.md` liegt nicht im Repository; maßgeblich ist die Tabelle oben.

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N4.1 | Voraussetzung prüfen, `CLAUDE.md` nachführen; REQ-N4.01 bis N4.06; Bot-Runner-Optionen `--no-upgrade`, Aufschlag und Hauptstadtregel wählbar | Regeln in der Simulation, Kennzahlen vorhanden; noch keine Bedienung, KI baut nicht aus |
| N4.2 | REQ-N4.07 bis N4.09 | Spieler kann ausbauen; Bauzeit im Browser wählbar |
| N4.3 | REQ-N4.10 bis N4.13 | KI baut aus und wählt eine Hauptstadt |
| N4.4 | REQ-N4.14 bis N4.16; Abstimmung über die Konfiguration | Leiter erfüllt, Messläufe und Spieltestbogen liegen vor |
| N4.5 | REQ-N4.17 | Soll-Umfang |

Abbruchregel:

- Jedes Inkrement endet mit einem spielbaren Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- Bis N4.3 abgeschlossen ist, ist der Ausbau für die KI abgeschaltet; die Leiter bleibt damit auf dem Ausgangsstand.
- Nick legt im Start-Prompt fest, ob Claude Code nach N4.2 anhält. Dann kann er Bedienung und Bauzeit gegen Mittel ohne KI-Ausbau prüfen, bevor die KI-Arbeit beginnt.
- Zum Schluss entsteht `docs/ergebnis-n4.md`: umgesetzt, nicht umgesetzt, Antworten auf die drei Leitfragen, Ausbau- und Stufenwerte, Leiter, Messläufe, Hauptstadtregel mit Begründung, Abweichungen, offene Fragen an den PO und ein Vorschlag für das Änderungsprotokoll im Konzept.

Teststufen (Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: wie T2, dazu die vollständige KI-Leiter

N4.4 schließt immer mit T3 ab.

## 6. Schwache Annahmen und offene Punkte

- **Ausbau als Schneeballbremse:** Der Ausbau hilft zunächst dem, der Überschüsse hat, also dem Führenden. Bremsen sollen der Kostenaufschlag und der Stufenverlust bei Eroberung. Ob das reicht, ist unbelegt; der Messlauf in REQ-N4.15 trennt die Wirkung des Aufschlags ab.
- **Übernahme von Stufen (E30):** Wer einen ausgebauten Planeten erobert, erbt eine Stufe weniger als der Verlierer hatte. Das belohnt Eroberungen und kann den Schneeball verstärken, statt ihn zu bremsen (E18). Gegenhalten soll der Aufschlag auf die übernommenen Stufen. Der Messlauf mit `levelLoss` = `'all'` zeigt den Unterschied.
- **Clusterkarten ohne Spieltest (E35):** E23 ist ohne menschlichen Spieltest angenommen. Der Spieltest in Teil 4 bewertet Karten und Ausbau zugleich; Ursachen lassen sich dort schwerer trennen.
- **Hauptstadt als Königsziel:** Eine endgültig verlorene Hauptstadt mit Multiplikator bis ×3 kann die Partie entscheiden, statt sie offen zu halten. Die Rückfallregel fängt das ab, wenn die Messung es zeigt.
- **Belagerung starker Planeten:** Ein Planet mit m = 3 produziert auf Größe 3 4,5 Schiffe pro Sekunde und damit mehr als die Mindestaustauschrate von 2. Belagerungen enden trotzdem, weil der Angreifer Schiffe verliert; kleine Angriffe scheitern aber vollständig. Das kann Partien auf großen Karten über 20 Minuten treiben.
- **Kosten und Amortisation:** Die Werte sind am Rechenanker der neutralen Planeten ausgerichtet, nicht gemessen. Liegt der Anteil der Schiffe in Ausbau bei Mittel unter 5 % oder über 40 %, sind die Kosten falsch gesetzt.
- **Bauzeit:** 2 bis 5 s sind kurz gegen die Flugzeiten (Median 1,1–1,4 s je Route, mehrere Abschnitte je Angriff). Ob ein Gegner den Bau sinnvoll stören kann, zeigt erst der Spieltest.
- **Bedienung:** Schaltflächen beim Überfahren sind am Trackpad und bei dichten Clustern eng. Sie dürfen die Trefferflächen benachbarter Planeten nicht verdecken.
- **Leicht mit Ausbau:** Leicht baut nur volle Planeten aus und ist damit stärker als bisher. Die Leiter zeigt, ob der Abstand zu Mittel hält.

## 7. Ausblick

- Teil 5: Planetentypen Werft, Festung, Relais, eventuell Reaktor mit Truppenobergrenze. Der Typ bestimmt, was eine Ausbaustufe verbessert.
- Teil 6: Karten in der Partie mit Doktrinen und gezielten Karten
- Danach: Kampagne und Missionen, Versorgungsnetz mit der Hauptstadt als Quelle, Nebel, mehrere KI-Gegner

## 8. Start-Prompt (Vorlage)

```text
Lies CLAUDE.md, docs/STAND.md, docs/ergebnis-n3.md, docs/versuch-cluster.md, docs/konzept.md, docs/entscheidungen-n4.md und docs/anforderungen-n4.md.
Kartenbasis (E35): E23 ist angenommen. Übernimm versuch-cluster per Pull Request nach main (CI grün), dann lege proto-0.4 von main an.
Setze Teil 4 nach dem Inkrementplan um. Teststufe T2; N4.4 schließt mit T3 ab.
[Halte nach N4.2 an und berichte, damit ich Bedienung und Bauzeit prüfen kann. / Kein Halt nach N4.2.]
Bei Widersprüchen zwischen älteren Dokumenten und docs/anforderungen-n4.md gilt anforderungen-n4.md; vermerke jeden Fall im Ergebnisdokument.
```
