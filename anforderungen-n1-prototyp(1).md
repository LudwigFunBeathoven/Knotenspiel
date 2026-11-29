# Anforderungen Knotenspiel, Teil 1: Prototyp v0.1

Fassung 2 · Stand: 29.11.2026 · Product Owner: Nick · Umsetzung: Claude Code · Hintergrund: `docs/konzept.md`

Kürzel dieses Teils: REQ-N1, Commits `N1.<n>`. Fassung 2 ersetzt Fassung 1 vollständig; der Umfang ist auf die Kernschleife reduziert.

## 1. Ziel und Umfang

Ziel ist die kleinste spielbare Version: Auf einem eigenen Planeten entstehen Raumschiffe, der Spieler schickt sie zu anderen Planeten und erobert diese. Von diesem Stand aus wird das Spiel schrittweise erweitert. Die Architektur soll diese Erweiterung tragen; der Funktionsumfang bleibt bewusst minimal.

Im Umfang:

- Eine feste Karte mit vier Planeten: ein eigener, ein gegnerischer, zwei neutrale
- Produktion von Raumschiffen bis zu einer Obergrenze je Planet
- Senden von Raumschiffen per Maus, Flug, Kampf, Eroberung
- Ein passiver Gegner
- Siegbildschirm und Neustart
- Deployment auf GitHub Pages

Nicht im Umfang (folgt in späteren Teilen, siehe Abschnitt 7):

- Aktive KI, mehrere Gegner, Niederlage
- Routen; in diesem Teil fliegen Schiffe auf direktem Weg
- Planetentypen, Truppenobergrenze der Fraktion, Versorgungsnetz, Nebel
- Anteilswahl, Mehrfachauswahl, Missionen, Bot-Runner
- Sound, Grafik-Politur, Gamepad, Touch, Lokalisierung (Oberfläche Deutsch)

## 2. Technische Leitplanken

- **Stack:** TypeScript, Vite, Vitest. Darstellung mit Canvas 2D.
- **Struktur:** Modular von Beginn an, keine Datei über etwa 400 Zeilen. Lehre aus Klammerfront: Eine große Datei sprengt den Kontext von Claude Code.
- **Ordner:** `src/sim` (reine Spiellogik, kein DOM), `src/render`, `src/input`, `src/ui`, `src/data` (Karte als JSON), `docs/`.
- **Simulation:** fester Takt von 20 Ticks pro Sekunde, unabhängig von der Darstellung. Die Simulation läuft ohne Browser, damit später Tests und Bots sie nutzen können.
- **Flotten:** als zusammengefasste Objekte (Besitzer, Anzahl, Start, Ziel, Fortschritt). Einzelne Schiffe gibt es nur in der Darstellung.
- **Werte:** alle Spielwerte zentral in einer Konfigurationsdatei.
- **Repository:** `CLAUDE.md` mit Architektur, Befehlen und Teststufen. GitHub-Actions-Workflow für Tests, Build und GitHub Pages.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen automatisierte Tests, [Mensch] prüft Nick im Spieltest.

### REQ-N1.01 Karte

Eine feste Karte mit vier Planeten, geladen aus `src/data`. Jeder Planet hat Position, Größe (1–3), Besitzer (Spieler, Gegner, neutral) und Bestand.

| Planet | Besitzer | Größe | Startbestand |
| --- | --- | --- | --- |
| Heimat | Spieler | 2 | 10 |
| Gegner | Gegner | 2 | 20 |
| Neutral A | neutral | 1 | 5 |
| Neutral B | neutral | 3 | 15 |

Die Startwerte sind Vorschläge und gehören in die Konfiguration. Die Anordnung soll eine erste Wahl erzwingen: der kleine neutrale Planet nah und billig, der große weiter weg und teurer, der Gegner am anderen Ende.

- [Bot] Der Kartenlader prüft: genau ein Spielerplanet, genau ein Gegnerplanet, keine Überlappung.
- [Mensch] Besitzer und Größe sind auf einen Blick erkennbar.

### REQ-N1.02 Produktion mit Obergrenze je Planet

Jeder Planet im Besitz des Spielers produziert Raumschiffe; die Rate steigt mit der Größe. Der Bestand je Planet ist nach Größe gedeckelt. Ist die Obergrenze erreicht, stoppt die Produktion auf diesem Planeten. Eroberte Planeten produzieren ab der Eroberung. Neutrale Planeten produzieren nicht.

Startwerte als Vorschlag: Rate 0,5 / 1 / 1,5 Schiffe pro Sekunde, Obergrenze 20 / 40 / 60 für Größe 1 / 2 / 3.

- [Bot] Tests für Rate, Obergrenze und Produktion nach Eroberung.
- [Mensch] Man sieht, dass ein Planet voll ist (zum Beispiel ein geschlossener Ring).

### REQ-N1.03 Senden per Maus

Ziehen mit der linken Maustaste von einem eigenen Planeten auf einen anderen Planeten sendet die Hälfte des Bestands (abgerundet, mindestens 1). Der Anteil ist ein Konfigurationswert. Während des Ziehens zeigt eine Linie das Ziel an. Loslassen auf leerer Fläche bricht ab.

- [Bot] Tests für die Berechnung der gesendeten Anzahl.
- [Mensch] Senden gelingt ohne Tastatur und ohne Fehlklicks.

### REQ-N1.04 Flug, Kampf und Eroberung

- Flotten fliegen auf direktem Weg mit fester Geschwindigkeit; die längste Strecke der Karte dauert etwa 6 Sekunden.
- Flotten erscheinen als kleiner Schwarm von Punkten mit ihrer Anzahl.
- Ankunft am eigenen Planeten: Verstärkung, auch über die Obergrenze hinaus; die Produktion ruht dann, bis der Bestand unter die Grenze fällt.
- Ankunft an einem fremden Planeten: Abzug 1:1. Bleibt beim Angreifer ein Rest, übernimmt er den Planeten mit diesem Rest. Bei Gleichstand behält der Verteidiger den Planeten mit null Schiffen.
- [Bot] Tests für Verstärkung, Übernahme, Gleichstand und Eroberung des Gegnerplaneten.

### REQ-N1.05 Passiver Gegner

Der Gegner sendet keine Schiffe. Sein Planet produziert bis zur Obergrenze, damit sich frühes Angreifen lohnt. Ein Schalter in der Konfiguration erlaubt, die Produktion des Gegners abzuschalten.

- [Bot] Test: Der Gegner erzeugt nie eine Flotte.

### REQ-N1.06 Sieg und Neustart

Gehören alle vier Planeten dem Spieler, erscheint ein Siegbildschirm mit der Spieldauer und einer Schaltfläche für den Neustart. Eine Neustart-Schaltfläche ist auch während der Partie sichtbar.

- [Bot] Test: Der Sieg wird erkannt, sobald der letzte Planet fällt.
- [Mensch] Eine Partie dauert 2 bis 4 Minuten.

### REQ-N1.07 Darstellung

- Minimaler Vektorstil auf dunklem Hintergrund: Planeten als Kreise, Spieler blau, Gegner rot, neutral grau; Größe als Durchmesser; Bestand als Zahl im Planeten.
- Das Spiel läuft flüssig im Desktop-Browser.
- [Mensch] Das Spiel ist nach 30 Sekunden ohne Erklärung bedienbar.

## 4. Entscheidungen des PO

- Die erste Iteration enthält nur die Kernschleife; alle Erweiterungen folgen schrittweise.
- Nur Maussteuerung, Sci-Fi, Planeten als Knoten, Einzelspieler.
- Entwicklung auf dem Branch `proto-0.1`. Die Übernahme nach `main` und das Deployment gibt Nick frei.

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N1.1 | Gerüst: Vite, TypeScript, Vitest, `CLAUDE.md`, Ordnerstruktur, Workflow; Kartenlader; Darstellung der Karte | Karte sichtbar |
| N1.2 | Produktion, Senden, Flug, Kampf, Eroberung, passiver Gegner, Sieg und Neustart | Erste spielbare Version |

Abbruchregel:

- Jedes Inkrement endet mit einem Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt.
- Zum Schluss entsteht `docs/bericht-n1.md`: umgesetzt, nicht umgesetzt, gewählte Startwerte, Abweichungen, offene Fragen an den PO.

Teststufen (Nick legt sie im Start-Prompt fest, Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests und ein erfolgreicher Build

## 6. Schwache Annahmen und offene Punkte

- Ein fester Sendeanteil von 50 % reicht für den ersten Test. Die Anteilswahl folgt in Teil 2.
- Der produzierende passive Gegner schafft eine erste Zeitentscheidung (früh angreifen oder aufbauen). Unbelegt; Spieltest.
- Canvas 2D reicht für die Darstellung. Messung, sobald Flotten größer werden.

## 7. Ausblick auf die nächsten Teile

Reihenfolge als Vorschlag, Entscheidung jeweils durch den PO:

- Teil 2: aktive KI in einer Stufe, Niederlage, größere Karte, Anteilswahl, Mehrfachauswahl
- Teil 3: feste Routen, Planetentypen, Truppenobergrenze der Fraktion (Reaktoren)
- Teil 4: Versorgungsnetz, Missionen mit Regelschaltern, KI-Stufen, Bot-Runner mit Kennzahlen
- Teil 5: Nebel des Krieges

Die Einzelheiten aus Fassung 1 (Akzeptanzkriterien für KI, Versorgung, Missionen und Messung) liegen im Projekt unter `knotenspiel/ausblick-fassung1.md` als Grundlage für diese Teile.
