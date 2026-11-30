# Anforderungen Knotenspiel, Teil 2: Gegner-KI, Zufallskarten, Senden durch Laden (Prototyp v0.2)

Fassung 3 · Stand: 29.11.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/konzept.md`, `docs/ergebnis-n1.md`

Kürzel dieses Teils: REQ-N2, Commits `N2.<n>`. REQ-N2.01 und REQ-N2.02 ersetzen den Entwurf REQ-N1.08 aus `docs/ergebnis-n1.md`, Abschnitt 6.

## Änderungen in Fassung 3 (Spieltest N2.1)

Feedback des PO nach dem Spieltest von N2.1; Auslegung durch Claude Code, im Ergebnisdokument zur Bestätigung vorgelegt:

| Stelle | Fassung 2 | Fassung 3 |
| --- | --- | --- |
| N2.01 Ladezeit | `charge.time` 1,0 s | 2,0 s |
| N2.01 Stufen | Puls bei 25/50/75 % | Raste: Der Anteil verharrt an jeder Marke `charge.detent` (0,2 s) und pulsiert dabei; Markierungen auf dem Ring. Die 2,0 s schließen die Rasten ein |
| N2.01 Standard | offen bis Spieltest | `send.mode = charge` ist Standard; `fixed` bleibt als Vergleich |
| Tempo | Flugtempo und Raten aus Teil 1 gesperrt | Fluggeschwindigkeit 140 statt 200 Einheiten/s (−30 %); Produktion wieder 0,5 / 1 / 1,5 Schiffe/s. Die Sperre der Raten entfällt. Die Flugzeiten in der Tabelle von N2.03 gelten in Sekunden weiter |
| Kampf | sofortige 1:1-Subtraktion | Gefecht über Zeit (REQ-N2.13) |

### REQ-N2.13 Gefecht über Zeit

- Eine Flotte, die an einem fremden Planeten ankommt, eröffnet dort ein Gefecht oder tritt einem laufenden bei. Weitere Flotten derselben Fraktion verstärken ihre Seite.
- Je Austausch verlieren Angreifer und Verteidiger je ein Schiff. Das Ergebnis entspricht der 1:1-Regel aus Teil 1.
- Die Austauschrate ist `battle.baseRate + battle.perShip × beteiligte Schiffe` (Vorschlag 2 + 0,1 je Schiff pro Sekunde). Große Gefechte laufen schneller, einseitige enden schnell, ausgeglichene dauern. Beispiele: 20 gegen 20 rund 3 bis 4 s, 30 gegen 10 rund 1,7 s.
- Fällt die Garnison auf null, übernimmt die stärkste angreifende Fraktion den Planeten mit ihrem Rest. Weitere Angreifer kämpfen gegen den neuen Besitzer weiter.
- Verstärkungen des Verteidigers kämpfen mit. Ein belagerter Planet produziert nicht.
- Angreifer erscheinen als Schwarm am Planeten auf der Seite, aus der sie kamen, mit ihrer Zahl. Beide Zahlen sinken sichtbar.
- [Bot] Tests: Gefecht dauert an, Ergebnis 1:1, einseitige Gefechte enden deutlich schneller, Verstärkung, mehrere Angreifer, keine Produktion unter Belagerung.
- [Mensch] Ein Gefecht ist als Vorgang erkennbar; der Ausgang zeichnet sich vorher ab.

## Änderungen gegenüber Fassung 1

Entscheidungen des PO vom 29.11.2026 nach Durchsicht durch Claude Code:

| Stelle | Fassung 1 | Fassung 2 |
| --- | --- | --- |
| N2.01 Mindestanteil | `charge.min` 20 % | 10 %; damit ist die Marke 25 % nach etwa 170 ms treffbar |
| N2.03 Korrektur der Partiedauer | über Weltgröße und Garnisonen | Längster Flug je Größe darf um bis zu ±20 % abweichen, dazu Garnisonen. Produktionsraten bleiben gesperrt |
| N2.03 Symmetrie | Hälfte erzeugen und spiegeln | Sektor erzeugen und n-fach drehen, in Teil 2 mit n = 2 (gleichwertig zur Punktspiegelung) |
| N2.03 Namen | nicht geregelt | Zufallskarten erhalten Sternnamen aus einer festen Liste, per Seed verteilt |
| N2.04 Übungskarte | nicht geregelt | Bleibt passiv wie in Teil 1; die Schwierigkeitswahl wirkt dort nicht |
| N2.05 Passiver Gegner | nicht geregelt | Nur im Bot-Runner, nicht auf dem Startbildschirm |
| N2.05 `ai.productionFactor` | Parameter für spätere Handicaps | Gestrichen; kommt mit einer ausgewiesenen Bonus-Stufe |
| N2.08 Determinismus | gleicher Seed, gleicher Bericht | Gilt für den Inhalt; Datum nur in Dateiname und Kopfzeile |
| Pfad Ausblick | `knotenspiel/ausblick-fassung1.md` | `docs/ausblick-fassung1.md` |

## 1. Ziel und Umfang

Teil 2 macht aus der Kernschleife eine Partie gegen einen Gegner, der selbst handelt. Er soll drei Fragen beantworten:

1. Trägt die Kernschleife eine Partie von 3 bis 15 Minuten gegen eine aktive KI?
2. Lassen sich drei KI-Stufen messbar und im Spiel spürbar unterscheiden?
3. Verbessert das Laden das Bediengefühl gegenüber dem festen Anteil?

Im Umfang:

- Senden durch Laden mit Rückmeldeeffekten; der feste Anteil bleibt als Vergleichsmodus
- Kartengenerator mit drei Größen, gesteuert über einen Seed; die feste Karte aus Teil 1 bleibt als Übungskarte
- Startbildschirm mit Wahl von Kartengröße, Schwierigkeit und Seed
- Gegner-KI in drei Stufen
- Niederlage, neue Siegbedingung, Endbildschirm
- Bot-Runner für Partien KI gegen KI, mit Kennzahlen
- Soll: Mehrfachauswahl, Pause, Kräfteanzeige, Debug-Ansicht
- Kann: mehrere KI-Gegner, Spielgeschwindigkeit

Nicht im Umfang:

- Routen; Schiffe fliegen weiter auf direktem Weg
- Planetentypen, Truppenobergrenze der Fraktion, Versorgungsnetz, Nebel
- Missionen, Kampagne, Freischaltungen, Speicherstände
- Kamera, Zoom, Scrollen: Jede Karte passt auf einen Bildschirm
- Ton, Touch, Gamepad, Lokalisierung (Oberfläche Deutsch), Mehrspieler

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n1.md`, `docs/konzept.md`, dieses Dokument.
- **Leitplanken aus Teil 1 gelten weiter:** TypeScript, Vite, Vitest, Canvas 2D; keine Datei über etwa 400 Zeilen; Simulation ohne DOM mit 20 Ticks pro Sekunde; Flotten als zusammengefasste Objekte; alle Spielwerte zentral in der Konfiguration.
- **Neue Ordner:** `src/ai` (KI), `src/gen` (Kartengenerator), `tools/` (Bot-Runner), `docs/sim/` (Berichte).
- **Determinismus:** Jeder Zufall in `src/sim`, `src/ai` und `src/gen` läuft über einen eigenen, gesetzten Zufallsgenerator. `Math.random` ist dort verboten; ein Test prüft das. Gleicher Seed und gleiche Befehle ergeben denselben Verlauf.
- **Eine Befehlsschnittstelle:** Sendungen entstehen nur über eine Funktion der Simulation, etwa `send(fraktion, quellen[], ziel, anteil)`. Eingabe, KI und Bot-Runner nutzen sie. Die Prüfung auf gültige Befehle (eigene Quellen, Ziel ungleich Quelle, Anteil im erlaubten Bereich) liegt dort.
- **Startwerte:** Die Werte aus `docs/ergebnis-n1.md`, Abschnitt 3, gelten weiter. Neue Werte in diesem Dokument sind Vorschläge und gehören in die Konfiguration.
- **Offene Fragen aus Teil 1:** Fragen aus `docs/ergebnis-n1.md`, Abschnitt 7, die dieses Dokument nicht beantwortet, bleiben offen. Claude Code entscheidet nur, was für die Umsetzung unvermeidlich ist, und vermerkt es im Ergebnisdokument.
- **Speicher:** Einstellungen im `localStorage` mit dem Präfix `kn-`.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

| REQ | Titel | Priorität | Inkrement |
| --- | --- | --- | --- |
| N2.01 | Senden durch Laden | Muss | N2.1 |
| N2.02 | Rückmeldung | Muss | N2.1 |
| N2.03 | Kartengenerator mit drei Größen | Muss | N2.2 |
| N2.04 | Startbildschirm und Seed | Muss | N2.2 |
| N2.05 | Gegner-KI in drei Stufen | Muss | N2.3 |
| N2.06 | Niederlage, Siegbedingung, Endbildschirm | Muss | N2.3 |
| N2.07 | Debug-Ansicht | Soll | N2.3 |
| N2.08 | Bot-Runner und KI-Leiter | Muss | N2.4 |
| N2.09 | Mehrfachauswahl | Soll | N2.5 |
| N2.10 | Pause und Kräfteanzeige | Soll | N2.5 |
| N2.11 | Mehrere KI-Gegner | Kann | N2.6 |
| N2.12 | Spielgeschwindigkeit | Kann | N2.6 |

### REQ-N2.01 Senden durch Laden

Halten auf dem Quellplaneten bestimmt den Anteil. Die Geste bleibt eine einzige Bewegung: drücken, halten, ziehen, loslassen (Variante A aus `docs/ergebnis-n1.md`).

1. Drücken der linken Maustaste auf einem eigenen Planeten wählt ihn als Quelle und startet das Laden.
2. Solange der Zeiger auf der Quelle bleibt, steigt der Anteil linear von `charge.min` (10 %) auf 100 % in `charge.time` (Vorschlag 1,0 s). Danach bleibt er bei 100 %.
3. Verlässt der Zeiger die Quelle, friert der Anteil ein. Eine Linie führt von der Quelle zum Zeiger.
4. Loslassen über einem anderen Planeten, gleich welchen Besitzers, sendet `max(1, floor(Anteil × Bestand))`. Maßgeblich ist der Bestand beim Loslassen.
5. Loslassen auf freier Fläche oder über der Quelle bricht ab, ebenso ein Rechtsklick während des Ziehens.
6. Wer ohne Halten sofort herauszieht, sendet den Mindestanteil.

Anzeige:

- Ein Ring außen um die Quelle füllt sich mit dem Anteil. Er ist von der Voll-Anzeige aus Teil 1 klar unterscheidbar.
- Am Zeiger steht die Zahl der Schiffe, die beim Loslassen gesendet würden.
- Bei 25, 50 und 75 % pulsiert der Ring kurz, bei 100 % leuchtet er.

Trefferfläche: Jeder Planet ist in einem Radius von mindestens 20 Pixeln wählbar, auch wenn er auf großen Karten kleiner gezeichnet wird.

Vergleichsmodus: `send.mode` mit den Werten `charge` und `fixed` in der Konfiguration, überschreibbar mit `?send=fixed`. `fixed` verhält sich wie Teil 1 (Anteil `send.fixedShare`, 50 %). Die Effekte aus REQ-N2.02 gelten in beiden Modi; der Vergleich misst damit nur die Mechanik.

Variante B (halten, loslassen, Ziel anklicken) wird nicht umgesetzt.

- [Bot] Tests: Anteil als Funktion der Haltezeit, Einfrieren beim Verlassen der Quelle, Mindestwert 1, alle Abbruchfälle, Modus `fixed` verhält sich wie Teil 1.
- [Mensch] Nick trifft nach wenigen Versuchen zuverlässig etwa ein Viertel, die Hälfte oder den ganzen Bestand.
- [Mensch] Nick vergleicht beide Modi. Das Ergebnis entscheidet über den Standard; es ist keine Abnahmebedingung.

### REQ-N2.02 Rückmeldung

Effekte geben jeder Aktion eine sichtbare Antwort. Sie gelten für alle Fraktionen, wirken nur in der Darstellung und dauern höchstens 300 ms, Dauerzustände ausgenommen. Abschaltbar über die Konfiguration und `?fx=0`.

| Ereignis | Effekt |
| --- | --- |
| Anwählen | Quelle und ausgewählte Planeten pulsieren leicht |
| Laden | Ring und Stufenpulse wie in REQ-N2.01 |
| Start | Kurzer Rückstoß der Quelle; die Schiffe werden ausgestoßen und ordnen sich danach zum Schwarm |
| Einschlag | Aufblitzen am Ziel in der Farbe des Angreifers; die Zahl springt kurz |
| Eroberung | Farbwechsel mit einer Welle, die sich vom Planeten ausbreitet |
| Abwehr | Nur Aufblitzen, keine Welle |

- [Bot] Gleicher Seed mit und ohne Effekte ergibt denselben Endzustand der Simulation.
- [Mensch] Erfolg oder Misserfolg eines Angriffs ist am Effekt erkennbar, ohne die Zahl zu lesen.
- [Mensch] Die Darstellung bleibt auf der großen Karte flüssig.

### REQ-N2.03 Kartengenerator mit drei Größen

| Größe | Planeten gesamt | Längster Flug | Zieldauer gegen Mittel |
| --- | --- | --- | --- |
| Klein | 8–10 | ca. 6 s | 3–5 Minuten |
| Mittel | 16–20 | ca. 9 s | 6–10 Minuten |
| Groß | 30–36 | ca. 12 s | 10–15 Minuten |

Regeln:

- **Fairness über Symmetrie:** Der Generator erzeugt einen Sektor der Karte und dreht ihn n-fach um die Mitte. In Teil 2 ist n = 2; das entspricht der Punktspiegelung. Mit REQ-N2.11 kommen n = 3 und n = 4 hinzu.
- **Start:** Jede Fraktion startet mit einem Planeten der Größe 2 und gleichem Startbestand (`start.garrison`, Vorschlag 15). Die Startplaneten liegen mindestens 70 % der Kartendiagonale auseinander.
- **Expansion:** Jede Fraktion hat mindestens zwei neutrale Planeten, die ihr deutlich näher liegen als jedem Gegner.
- **Zentrum:** Auf Mittel und Groß liegt in der Mitte ein großer neutraler Planet mit hoher Garnison (abschaltbar).
- **Größen:** Verteilung der neutralen Planeten konfigurierbar, Vorschlag 40 / 40 / 20 % für Größe 1 / 2 / 3.
- **Garnisonen:** Grundwert je Größe mal Zufallsfaktor 0,5 bis 1,5. So gibt es billige und teure Ziele jeder Größe, und die Eröffnung bietet eine Wahl wie die Übungskarte.
- **Abstände:** Mindestabstand Rand zu Rand zwischen Planeten und zum Kartenrand als Konfigurationswerte.
- **Maßstab:** Die Weltgröße je Kartengröße folgt aus dem längsten Flug in der Tabelle. Die Fluggeschwindigkeit bleibt wie in Teil 1. Die Karte wird auf das Fenster skaliert.
- **Namen:** Planeten erhalten Sternnamen aus einer festen Liste, per Seed verteilt, ohne Wiederholung innerhalb einer Karte.

Aufbau als Pipeline: Platzierung → Drehung → Werte → Prüfung. Teil 3 ergänzt eine Stufe für Routen; die Struktur soll das ohne Umbau erlauben. Verletzt eine Karte eine Regel, folgt ein neuer Versuch mit einem abgeleiteten Seed, höchstens 50; danach ein Fehler mit Angabe des Seeds.

Die feste Karte aus Teil 1 bleibt als „Übungskarte“ wählbar und dient als Vergleichsbasis.

Korrektur der Partiedauer: Liegt der Median außerhalb des Zielkorridors, darf Claude Code den längsten Flug je Größe um bis zu ±20 % verschieben und die Garnisonen anpassen. Die Produktionsraten aus Teil 1 bleiben unverändert.

- [Bot] Je Größe ergeben 1.000 Seeds gültige Karten (Prüfungen des Kartenladers aus Teil 1 plus die Regeln oben).
- [Bot] Gleicher Seed und gleiche Größe ergeben dieselbe Karte.
- [Bot] Eine große Karte entsteht in weniger als 50 ms.
- [Bot] Der Median der Partiedauer Mittel gegen Mittel liegt je Größe im Zielkorridor. Liegt er außerhalb, korrigiert Claude Code wie oben beschrieben oder begründet die Abweichung im Ergebnisdokument.
- [Mensch] Karten sehen unterschiedlich aus, und die Eröffnung bietet eine echte Wahl.

### REQ-N2.04 Startbildschirm und Seed

- Wahl von Kartengröße (Übungskarte, Klein, Mittel, Groß), Schwierigkeit (Leicht, Mittel, Schwer) und Seed. Ein leeres Seed-Feld bedeutet Zufall; eine Würfel-Schaltfläche erzeugt einen neuen Seed ohne Tastatur.
- Die Übungskarte bleibt passiv wie in Teil 1 (Gegner sendet nicht, Startbestände 10 / 20). Die Schwierigkeitswahl wirkt dort nicht; der Startbildschirm zeigt das an.
- Die letzte Wahl bleibt gespeichert.
- Der Seed steht während der Partie in einer Ecke und auf dem Endbildschirm; ein Klick kopiert ihn.
- URL-Parameter starten direkt: `?size=uebung|s|m|l&ai=easy|normal|hard&seed=<Zahl>`, kombinierbar mit `send`, `fx` und `debug`.
- [Bot] Gültige Parameter werden gelesen; ungültige fallen auf den Standard zurück.
- [Mensch] Mit unveränderter Wahl startet die nächste Partie mit einem Klick.

### REQ-N2.05 Gegner-KI in drei Stufen

Grundsätze:

- Die KI handelt eigenständig: Sie erobert neutrale Planeten, greift an und verteidigt ab Stufe Mittel.
- Sie hat dieselben Regeln, Informationen und Produktionsraten wie der Spieler und erhält keine Boni.
- Sie sendet nur über die Befehlsschnittstelle. Den Anteil wählt sie direkt zwischen `charge.min` und 100 %; ihr Tempo begrenzen Entscheidungsintervall und Höchstzahl der Sendungen.
- Sie bewertet jedes Ziel nach Nutzen (Produktion nach Größe, Lage zum eigenen Gebiet, Beseitigung einer Bedrohung) im Verhältnis zu Kosten (erwartete Garnison bei Ankunft, Flugzeit, Gefährdung der Quelle). Sie sendet nur bei erwarteter Überlegenheit plus Sicherheitsmarge.
- Die Wegberechnung ist austauschbar gekapselt, damit Teil 3 Routen einsetzen kann.
- Alle Stufenwerte stehen in der Konfiguration.
- Ein passiver Gegner (sendet nie) existiert nur für den Bot-Runner und Tests; der Startbildschirm bietet ihn nicht an.

Stufen (Vorschläge):

| Parameter | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Startverzögerung | 8 s | 3 s | 0 s |
| Entscheidungsintervall | 3,0 s | 1,5 s | 0,75 s |
| Sendungen je Entscheidung | 1 | 2 | 3 |
| Sendungen höchstens pro Minute | 15 | 30 | 45 |
| Reserve auf der Quelle | 40 % | 25 % | nach Bedrohungslage, mindestens 10 % |
| Sicherheitsmarge beim Angriff | +50 % | +25 % | +10 % |
| Erwartete Garnison bei Ankunft | aktueller Bestand | plus Produktion während des Flugs | zusätzlich alle Flotten, die das Ziel bereits anfliegen |
| Verteidigung | keine | verstärkt bedrohte Planeten | verstärkt; räumt nicht haltbare Planeten rechtzeitig |
| Gelegenheiten | keine | keine | greift Planeten an, die nach einer fremden Eroberung geschwächt sind |
| Koordination | eine Quelle je Ziel | mehrere Quellen ohne Abstimmung | mehrere Quellen mit Ankunft im selben Zeitfenster |
| Fehlerquote | 20 % zweitbeste Wahl | 5 % | 0 % |

Das Entscheidungsintervall streut über den Seed um ±20 %, damit kein Takt erkennbar ist.

- [Bot] KI-Leiter je Kartengröße, je 100 Partien mit wechselnden Seeds und getauschten Startpositionen: Schwer schlägt Leicht in mindestens 80 %, Mittel schlägt Leicht in mindestens 65 %, Schwer schlägt Mittel in mindestens 60 % der Partien.
- [Bot] Mittel gegen Mittel: Mindestens 90 % der Partien enden innerhalb von 20 Minuten Spielzeit. Patts weist der Bericht aus.
- [Bot] Jede Stufe besiegt auf jeder Größe einen passiven Gegner in allen Partien innerhalb von 20 Minuten Spielzeit.
- [Bot] In 100 Partien erzeugt keine Stufe einen ungültigen Befehl.
- [Bot] Ein Entscheidungsschritt der Stufe Schwer auf der großen Karte dauert weniger als 2 ms.
- [Mensch] Leicht ist beim ersten Versuch schlagbar, Mittel fordert, Schwer gewinnt die ersten Partien überwiegend.
- [Mensch] Die KI wirkt weder passiv noch unfair.

### REQ-N2.06 Niederlage, Siegbedingung, Endbildschirm

- Eine Fraktion scheidet aus, wenn sie weder Planeten noch Flotten besitzt.
- Sieg: Alle gegnerischen Fraktionen sind ausgeschieden. Neutrale Planeten zählen nicht mehr. Das ändert die Regel aus Teil 1, die alle Planeten verlangte; auf großen Karten wäre das Aufräumarbeit.
- Niederlage: Der Spieler ist ausgeschieden.
- Der Endbildschirm zeigt Ergebnis, Dauer, Größe, Stufe und Seed; dazu produzierte und verlorene Schiffe und die höchste Planetenzahl je Fraktion sowie eine Verlaufskurve der Gesamtschiffe je Fraktion.
- Schaltflächen: „Gleiche Karte“ (gleicher Seed, gleiche Stufe), „Neue Karte“, „Startbildschirm“.
- Die Neustart-Schaltfläche während der Partie bleibt.
- [Bot] Tests: Sieg und Niederlage werden erkannt; eine Partie mit verbliebenen neutralen Planeten endet mit Sieg; eine Fraktion ohne Planeten mit Flotte im Flug scheidet erst aus, wenn die Flotte ohne Eroberung angekommen ist.
- [Mensch] Die Verlaufskurve zeigt, wann die Partie gekippt ist.

### REQ-N2.07 Debug-Ansicht (Soll)

`?debug=1` zeigt Ticks pro Sekunde, Seed und je KI-Fraktion die aktuelle Absicht: Ziel, geplante Sendung, erwartete Garnison, erkannte Bedrohungen. Ziele und Bedrohungen erscheinen als Markierung auf der Karte.

- [Mensch] Nick kann eine auffällige KI-Entscheidung anhand der Anzeige erklären.

### REQ-N2.08 Bot-Runner und KI-Leiter

- `npm run sim -- --size m --ai hard,easy --runs 100 --seed 1` spielt KI gegen KI ohne Browser. Ergebnis: `docs/sim/<datum>-<größe>-<paarung>.md` und eine JSON-Datei.
- Die Startpositionen wechseln je Partie; die Seeds der Partien folgen deterministisch aus dem Startseed.
- `npm run sim:ladder` spielt alle Paarungen auf allen Größen und schreibt eine Übersicht.
- Kennzahlen:
  - Siegquote je Stufe und je Startposition
  - Dauer: Median und 90. Perzentil; Anteil der Partien über 20 Minuten Spielzeit
  - Besitzwechsel von Planeten pro Minute
  - Führungswechsel je Partie, gemessen an den Gesamtschiffen, über 10 s geglättet
  - Entscheidungszeitpunkt: ab wann der spätere Sieger dauerhaft führt, als Anteil der Partiedauer
- [Bot] Gleicher Seed ergibt denselben Bericht. Ausgenommen ist das Datum in Dateiname und Kopfzeile.
- [Bot] 100 Partien auf der großen Karte brauchen weniger als 5 Minuten Rechenzeit.
- [Bot] Seitenbalance: Mittel gegen Mittel, 200 Partien je Größe, Siegquote je Startposition zwischen 40 und 60 %.

Führungswechsel und Entscheidungszeitpunkt messen den Schneeball, die Kernschwäche des Genres (Konzept, Anhang B). In Teil 2 sind sie Beobachtungswerte ohne Zielwert.

### REQ-N2.09 Mehrfachauswahl (Soll)

- Ein Rahmen, auf freier Fläche gezogen, wählt alle eigenen Planeten darin. Sie pulsieren als ausgewählt.
- Drücken auf einen ausgewählten Planeten lädt alle ausgewählten mit demselben Anteil; der Zeiger zeigt die Summe. Loslassen über dem Ziel sendet von allen.
- Drücken auf einen nicht ausgewählten eigenen Planeten verwirft die Auswahl und startet eine Einzelsendung.
- Rechtsklick oder Klick auf freie Fläche hebt die Auswahl auf. Sonst bleibt sie nach dem Senden bestehen; verlorene Planeten fallen heraus.
- Im Modus `fixed` sendet jeder ausgewählte Planet den festen Anteil.
- Die Flotten fliegen getrennt und kommen je nach Entfernung zu verschiedenen Zeiten an.
- [Bot] Tests: Rahmenauswahl, gemeinsamer Anteil, Summe, Verwerfen, Herausfallen verlorener Planeten.
- [Mensch] Sammelangriffe auf der großen Karte gelingen ohne Fehlklicks.

### REQ-N2.10 Pause und Kräfteanzeige (Soll)

- Eine Schaltfläche pausiert die Partie; das Bild wird abgedunkelt, nur Fortsetzen ist möglich.
- Eine Leiste oben zeigt je Fraktion die Gesamtschiffe (Planeten und Flotten) und die Zahl der Planeten als Balken in Fraktionsfarbe.
- [Mensch] Das Kräfteverhältnis ist auf einen Blick einschätzbar.

### REQ-N2.11 Mehrere KI-Gegner (Kann)

- Auf Mittel und Groß sind ein bis drei KI-Gegner wählbar; die Stufe gilt für alle.
- Der Generator nutzt Rotationssymmetrie für drei und vier Fraktionen (n = 3 und n = 4).
- Die KIs bekämpfen sich auch untereinander und bevorzugen den Spieler nicht als Ziel.
- [Bot] Seitenbalance mit vier Fraktionen: Siegquote je Startposition zwischen 15 und 35 %.
- [Mensch] Gegner schwächen sich sichtbar gegenseitig.

### REQ-N2.12 Spielgeschwindigkeit (Kann)

Schaltflächen für 1× und 2×. Die Simulation bleibt bei 20 Ticks pro Spielsekunde.

## 4. Entscheidungen des PO

- Senden durch Laden ersetzt die Anteilswahl per Mausrad oder Schaltflächen. Variante A ist gesetzt.
- Der feste Anteil bleibt als Vergleichsmodus, bis der Spieltest entschieden hat.
- Sieg heißt: alle Gegner ausgeschieden.
- Die KI erhält keine Boni. Unterschiede zwischen den Stufen entstehen nur aus Verhalten und Tempo.
- Jede Karte passt auf einen Bildschirm.
- Mindestanteil beim Laden 10 %.
- Korrektur der Partiedauer über den längsten Flug (±20 %) und die Garnisonen; Produktionsraten bleiben gesperrt.
- Die Übungskarte bleibt passiv; der passive Gegner ist sonst nur im Bot-Runner verfügbar.
- Zufallskarten erhalten Sternnamen.
- Entwicklung auf dem Branch `proto-0.2`, abgezweigt von `proto-0.1`. Die Übernahme nach `main` und das Deployment gibt Nick frei.

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N2.1 | REQ-N2.01, N2.02 auf der Übungskarte | Laden spielbar, Vergleich mit `?send=fixed` möglich |
| N2.2 | Zufallsgenerator mit Seed, REQ-N2.03, N2.04 | Zufallskarten in drei Größen, Gegner noch passiv |
| N2.3 | REQ-N2.05, N2.06, N2.07 | Partie gegen eine handelnde KI in drei Stufen |
| N2.4 | REQ-N2.08; Abstimmung der Stufen und Kartengrößen über die Konfiguration | Messwerte liegen vor; Akzeptanz aus N2.03, N2.05 und N2.08 geprüft |
| N2.5 | REQ-N2.09, N2.10 | Soll-Umfang |
| N2.6 (Kann) | REQ-N2.11, N2.12 | Nur bei Restbudget |

Abbruchregel:

- Jedes Inkrement endet mit einem spielbaren Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- Nach N2.1 hält Claude Code an, damit Nick die Bedienung früh prüfen kann.
- Zum Schluss entsteht `docs/ergebnis-n2.md`: umgesetzt, nicht umgesetzt, gewählte Start- und Stufenwerte, Messwerte der KI-Leiter, Abweichungen, Behandlung der offenen Fragen aus Teil 1, neue offene Fragen an den PO.

Teststufen (Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, ab N2.3 zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: alle Unit-Tests, erfolgreicher Build, vollständige KI-Leiter mit 100 Partien je Paarung und Größe

N2.4 schließt immer mit T3 ab.

## 6. Schwache Annahmen und offene Punkte

- **Haltezeit:** 1,0 s bis zum vollen Anteil ist geschätzt. Zu kurz macht das Laden ungenau, zu lang bremst es. Werte in der Konfiguration; Spieltest.
- **Tempo auf großen Karten:** Das Laden kostet je große Sendung Zeit. Gegenmittel ist die Mehrfachauswahl. Fällt sie aus dem Budget, ist das Urteil über die große Karte vorläufig.
- **Symmetrie:** Punktsymmetrische Karten sind fair, wirken aber konstruiert. Alternative für später: asymmetrische Karten, deren Fairness der Bot-Runner prüft.
- **KI-Stärke gegen Menschen:** Die Leiter misst nur KI gegen KI. Menschen finden in heuristischen KIs Muster und nutzen sie aus. Ist Schwer für Nick zu leicht, wird zuerst das Verhalten verbessert; Boni kämen nur als eigens ausgewiesene Stufe.
- **Große Karte ohne Routen:** Ohne Routen gibt es keine Fronten und Engpässe. Möglicherweise wird Groß vor allem länger, ohne mehr Entscheidungen zu bieten. Dauer und Besitzwechsel pro Minute je Größe zeigen das; Teil 3 bringt die Routen.
- **Überarbeitung in Teil 3:** Zielbewertung und Generator sind für direkten Flug ausgelegt. Routen erzwingen eine Überarbeitung; die Pipeline des Generators und die gekapselte Wegberechnung der KI halten den Aufwand klein.
- **Zielwerte der Leiter:** 80 / 65 / 60 % sind gesetzt, nicht hergeleitet. Der erste Lauf der Leiter zeigt, ob sie realistisch sind.

## 7. Ausblick

- Teil 3: feste Routen (neue Stufe im Generator, Begegnungen unterwegs), Planetentypen, Truppenobergrenze der Fraktion; Ton für Senden, Einschlag und Eroberung
- Teil 4: Versorgungsnetz, Missionen mit Regelschaltern
- Teil 5: Nebel des Krieges

Einzelheiten aus `docs/ausblick-fassung1.md` bleiben die Grundlage.

## 8. Start-Prompt (Vorlage)

```text
Lies CLAUDE.md, docs/STAND.md, docs/ergebnis-n1.md, docs/konzept.md und docs/anforderungen-n2.md.
Setze Teil 2 nach dem Inkrementplan um, auf dem Branch proto-0.2, abgezweigt von proto-0.1.
Teststufe T2; N2.4 schließt mit T3 ab.
Halte nach N2.1 an und berichte, damit ich die Bedienung prüfen kann.
Bei Widersprüchen zwischen docs/ergebnis-n1.md und docs/anforderungen-n2.md gilt anforderungen-n2.md; vermerke jeden Fall im Ergebnisdokument.
```
