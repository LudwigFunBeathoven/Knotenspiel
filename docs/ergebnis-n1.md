# Ergebnis Knotenspiel, Teil 1: Prototyp v0.1

Stand: 29.11.2026 · Grundlage: Anforderungen Teil 1, Fassung 2 · Branch `proto-0.1` (Commits `N1.1`, `N1.2`) · Umsetzung: Claude Code · Spieltest: Nick

Dieses Dokument fasst den Stand für das Projekt zusammen und enthält das erste Spieltest-Feedback des PO samt einem Anforderungsentwurf dazu. Einzelheiten zur Umsetzung stehen in `docs/bericht-n1.md` im Repository.

## 1. Ergebnis

Die Kernschleife ist spielbar und läuft im Browser. Alle [Bot]-Kriterien sind durch 39 Unit-Tests abgedeckt; Tests und Build laufen grün (Teststufe T2). Die [Mensch]-Kriterien sind teilweise geprüft: Der PO hat gespielt und das Ergebnis als „schon ganz gut“ bewertet. Zwei Befunde bestimmen den nächsten Schritt:

- Die Partie ist zu kurz. Eine zügige Partie dauert gemessen 1 bis 1,5 Minuten, gefordert sind 2 bis 4.
- Das Senden fühlt sich zu wenig haptisch an. Der PO schlägt vor, die Anzahl der Schiffe über die Haltedauer auf dem Planeten zu laden (Abschnitt 6).

Spielbare Fassung: privates Claude-Artefakt „Knotenspiel Prototyp“ (https://claude.ai/artifact/LGS4uvBmhzqkgHL3xP7Dck). Nicht veröffentlicht; GitHub Pages ist bewusst nicht eingerichtet.

## 2. Umgesetzt

| REQ | Stand |
| --- | --- |
| N1.01 Karte | Vier Planeten aus `src/data/map-01.json`; der Lader prüft genau einen Spieler- und einen Gegnerplaneten, Überlappung, Größe, Besitzer und Lage |
| N1.02 Produktion | Rate nach Größe, Stopp an der Obergrenze, neutrale Planeten produzieren nicht, eroberte ab der Eroberung |
| N1.03 Senden | Ziehen von eigenem auf anderen Planeten sendet die Hälfte (abgerundet, mindestens 1); gestrichelte Linie und Zielring; Loslassen auf leerer Fläche bricht ab |
| N1.04 Flug, Kampf | Direkter Weg, längste Strecke 6,0 s; Verstärkung auch über die Obergrenze; 1:1-Abzug; Gleichstand: Verteidiger behält mit 0 |
| N1.05 Passiver Gegner | Sendet nie; produziert bis zur Obergrenze; Schalter in der Konfiguration |
| N1.06 Sieg, Neustart | Siegbildschirm mit Spieldauer, Neustart jederzeit |
| N1.07 Darstellung | Kreise in Blau, Rot, Grau; Bestand als Zahl; Flotten als Punktschwarm; Ring um produzierende Planeten zeigt den Füllstand, geschlossen heißt voll |

Nicht umgesetzt: Deployment (vom PO zurückgestellt) und alles aus Abschnitt 7 der Anforderungen.

Architektur wie gefordert: Simulation in `src/sim` ohne DOM mit festem Takt von 20 Ticks/s; Darstellung, Eingabe und Oberfläche getrennt; alle Spielwerte in `src/config.ts`. Größte Datei: 125 Zeilen.

## 3. Gewählte Startwerte

| Wert | Gewählt | Anforderung |
| --- | --- | --- |
| Produktion Größe 1 / 2 / 3 | 0,25 / 0,5 / 0,75 Schiffe/s | 0,5 / 1 / 1,5 (vom PO halbiert) |
| Obergrenze Größe 1 / 2 / 3 | 20 / 40 / 60 | wie Anforderung |
| Sendeanteil | 50 % | wie Anforderung |
| Fluggeschwindigkeit | 200 Einheiten/s | längste Strecke ≈ 6 s |
| Gegner produziert | ja | wie Anforderung |

| Planet | Größe | Start | Flugzeit ab Heimat |
| --- | --- | --- | --- |
| Heimat (Spieler) | 2 | 10 | – |
| Neutral A | 1 | 5 | 1,7 s |
| Neutral B | 3 | 15 | 3,3 s |
| Gegner | 2 | 20 | 6,0 s |

## 4. Messung der Partiedauer

Ein gescripteter Spieler sendet in festem Takt von jedem eigenen Planeten zum billigsten noch nicht gedeckten Ziel.

| Raten | Takt 0,5 s | Takt 1 s | Takt 2 s |
| --- | --- | --- | --- |
| halbiert (gewählt) | 58 s | 74 s | 87 s |
| laut Anforderung | 35 s | 41 s | 47 s |

Ein Browser-Durchlauf mit echten Mausgesten endete nach 1:03. Ursache: Frühe Teilangriffe zehren den Gegner 1:1 auf, er produziert nur 0,5 Schiffe/s nach. Die Schätzung im Umsetzungsplan (2 bis 2,5 Minuten mit halbierten Raten) war falsch.

Wirksamster Hebel nach Einschätzung der Umsetzung: Startbestand des Gegners von 20 auf 40. Ein Wert, und er schafft eine echte Aufbauphase vor dem Endkampf. Raten weiter zu senken verlängert vor allem das Warten.

## 5. Abweichungen und Auslegungen

- Die Dokumente lagen auf `main` im Wurzelverzeichnis mit „(1)“ im Namen. Auf `proto-0.1` liegen sie unter `docs/` unter den zitierten Namen. `main` ist unverändert.
- Startbestände stehen in der Karten-JSON, planetenübergreifende Werte in `config.ts`.
- Eroberte Planeten behalten ihren Namen; „Neutral A“ erscheint nach der Eroberung blau.
- Nach dem Sieg friert die Simulation ein; Flotten im Flug bleiben stehen.

## 6. Spieltest-Feedback des PO und Entwurf

### Feedback (29.11.2026)

> Ich möchte, dass sich das Ganze beim Klicken bereits etwas mehr „tacky“ anfühlt. Meine Idee wäre z. B., dass anstatt anzuklicken und zu ziehen, die Grundbewegung ist, dass man einen Planeten anwählt und die Zahl der Schiffe, die man losschicken kann, mit der Länge steigt, die man auf den Planeten geklickt hat, und man diese dann zu einem Planeten schicken kann.

Auslegung: „tacky“ heißt hier taktil, also haptisch und mit spürbarer Rückmeldung. Gemeint ist kein billiger Effekt.

### Bewertung

Der Vorschlag löst zwei Dinge zugleich. Er macht die Eingabe körperlicher, und er liefert die Anteilswahl, die für Teil 2 geplant war. Das Konzept nennt dort ein Problem: Das Mausrad funktioniert am Trackpad schlecht. Die Haltedauer umgeht das, sie braucht nur eine Taste.

Dagegen spricht, dass die Mechanik Zeit kostet. Heute sendet ein Zug sofort. Mit Laden kostet jede große Sendung bis zur Ladezeit. Auf vier Planeten ist das unkritisch. Auf größeren Karten mit Mehrfachauswahl (Teil 2) wird es zur Bremse, und offen ist, wie mehrere Planeten gleichzeitig laden.

Haptik entsteht außerdem nur zum Teil aus der Mechanik. Den größeren Anteil hat die Rückmeldung: ein Pulsieren beim Anwählen, ein sichtbarer Startimpuls, ein Aufblitzen beim Einschlag, ein Ziel, das einrastet. Diese Rückmeldung ist billig und wirkt unabhängig von der Mechanik. Sie sollte mitkommen, sonst bleibt unklar, welcher Teil das Gefühl verbessert hat.

### Zwei Varianten der Geste

| | A: Halten, Ziehen, Loslassen | B: Halten, Loslassen, Ziel anklicken |
| --- | --- | --- |
| Ablauf | Maustaste auf eigenem Planeten halten, die Zahl steigt; zum Ziel ziehen, loslassen sendet | Maustaste halten, die Zahl steigt; loslassen hält die Auswahl; Klick auf das Ziel sendet |
| Vorteil | Eine Geste, nah am heutigen Stand; kein Auswahlzustand | Kein Ziehen nötig, angenehmer am Trackpad; Ziel in Ruhe wählbar |
| Nachteil | Halten und Ziehen am Trackpad mühsam | Zwei Aktionen je Sendung; Auswahlzustand muss sichtbar und abbrechbar sein |

Empfehlung der Umsetzung: Variante A. Sie ist eine Geste und ändert am heutigen Ablauf am wenigsten. Der PO-Text („anwählen … dann schicken“) lässt beide Lesarten zu.

### Entwurf REQ-N1.08 Senden durch Laden (Vorschlag)

- Drücken der linken Maustaste auf einem eigenen Planeten startet das Laden. Angezeigt wird die geladene Zahl, zum Beispiel als Zahl über dem Planeten und als wachsender Bogen.
- Die geladene Zahl ist `max(1, floor(Bestand × Ladeanteil))`. Der Ladeanteil steigt linear von 0 auf 100 % in `chargeTimeFull` Sekunden. Vorschlag: 1,5 s.
- Ein Anteil statt einer absoluten Zahl sorgt dafür, dass sich kleine und große Planeten gleich anfühlen. Produktion während des Ladens erhöht die Zahl mit.
- Das Laden endet, sobald der Zeiger den Planeten verlässt (Variante A). Die Zahl bleibt dann stehen.
- Loslassen über einem anderen Planeten sendet. Loslassen über leerer Fläche oder dem Ausgangsplaneten bricht ab.
- Rückmeldung: Puls beim Anwählen, Einrasten des Zielrings, Startimpuls am Ausgangsplaneten, Aufblitzen beim Einschlag.
- Ladezeit und Kurve stehen in der Konfiguration. Für den Spieltest schaltet ein Wert zwischen „Laden“ und dem bisherigen festen Anteil um. So lässt sich A/B testen, ob das Laden das Gefühl verbessert.
- [Bot] Tests für die Berechnung der geladenen Zahl (Ladezeit, Untergrenze 1, Obergrenze Bestand).
- [Mensch] Senden fühlt sich direkter an als im Stand N1.2; eine kleine Sendung gelingt mit einem kurzen Klick.

Folge für die Architektur: Der Sendebefehl trägt künftig die Anzahl, und die Simulation begrenzt sie auf den Bestand. Produktion, Flug und Kampf bleiben unverändert. Die Änderung betrifft im Wesentlichen Eingabe und Darstellung.

### Schwache Annahmen

- Laden macht das Senden haptischer. Unbelegt; der A/B-Schalter soll es im Spieltest zeigen.
- 1,5 s bis 100 % ist schnell genug für eine Echtzeitpartie. Kürzer wird ungenau, länger wird träge.
- Ein kurzer Klick sendet nur 1 Schiff. Das kann als Fehlbedienung empfunden werden. Alternative: Mindestanteil, etwa 10 %.

## 7. Offene Fragen an den PO

1. Partiedauer: Mit welchem Wert soll die Partie länger werden? Empfehlung: zuerst die Dauer der eigenen Partie notieren, dann den Startbestand des Gegners auf 40 setzen.
2. Laden: Variante A oder B?
3. Laden: Kommt es als N1.3 in Teil 1 oder als erster Punkt von Teil 2? Es ersetzt die Anteilswahl aus Teil 2. Der Umfang von Teil 1 in Fassung 2 schließt die Anteilswahl bisher aus.
4. Eröffnungsfalle: Die Hälfte von 10 Schiffen gegen Neutral A mit 5 ergibt Gleichstand, A bleibt neutral. Mit Laden entfällt das Problem weitgehend. Bleibt der feste Anteil, soll A dann mit 4 starten?
5. Planetennamen: Behalten eroberte Planeten ihren Namen, oder werden es neutrale Namen (Sternnamen)?
6. Übernahme von `proto-0.1` nach `main` und Deployment: wann?

## 8. Vorschlag für das Änderungsprotokoll im Konzept

| Datum | Änderung |
| --- | --- |
| 29.11.2026 | Prototyp Teil 1 umgesetzt (Branch `proto-0.1`, N1.1–N1.2): Kernschleife spielbar, Partie mit 1–1,5 min zu kurz. Spieltest-Feedback: Senden soll haptischer werden; Vorschlag „Senden durch Laden“ (Haltedauer bestimmt den Anteil) als Ersatz für die Anteilswahl per Mausrad, Entwurf REQ-N1.08 |
