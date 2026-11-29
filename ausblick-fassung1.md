> Archiv: Fassung 1 der Anforderungen Teil 1 vom 29.11.2026. Ersetzt durch Fassung 2 (nur Kernschleife). Dient als Grundlage für die Teile 2 bis 4: aktive KI, Routen, Planetentypen, Truppenobergrenze, Versorgungsnetz, Missionen, Bot-Runner, Nebel.

# Anforderungen Knotenspiel, Teil 1: Prototyp v0.1 (Fassung 1, archiviert)

Stand: 29.11.2026 · Product Owner: Nick · Umsetzung: Claude Code · Hintergrund: `docs/konzept.md`

Kürzel dieses Teils: REQ-N1, Commits `N1.<n>`.

## 1. Ziel und Umfang

Ziel ist ein spielbarer Browser-Prototyp, der zwei Fragen beantwortet:

1. Trägt die Kernschleife (Planeten produzieren, Flotten senden, Planeten erobern) mit reiner Maussteuerung?
2. Erzeugen Truppenobergrenze und Versorgungsnetz spürbar mehr Entscheidungen, ohne die Bedienung zu überfrachten?

Im Umfang:

- Kernschleife auf einer Karte aus Planeten und festen Routen
- Planetentypen Hauptstadt, Werft, Reaktor
- Regeln Truppenobergrenze und Versorgungsnetz, je Mission schaltbar
- Heuristische KI in drei Stufen, ein bis drei KI-Fraktionen je Mission
- Drei Missionen mit Missionsauswahl
- Bot-Runner für KI-gegen-KI-Partien mit Kennzahlenbericht
- Deployment auf GitHub Pages

Nicht im Umfang:

- Kampagnenmenü, Speicherstände, Freischaltungen
- Getrennte Ressourcen, Einheitenrollen, Forschung, Spezialisten, Diplomatie
- Sound, Grafik-Politur, Animationseffekte über das Nötige hinaus
- Mehrspieler, Gamepad, Touch, Lokalisierung (Oberfläche Deutsch)

## 2. Technische Leitplanken

- **Stack:** TypeScript, Vite, Vitest. Darstellung mit Canvas 2D. Ein Wechsel auf PixiJS ist nur nach einer Messung zulässig, die zeigt, dass Canvas 2D die Zielwerte aus REQ-N1.10 verfehlt.
- **Struktur:** Modular von Beginn an. Keine Datei über etwa 400 Zeilen. Lehre aus Klammerfront: Eine große Datei sprengt den Kontext von Claude Code.
- **Ordner:** `src/sim` (reine Spiellogik, kein DOM), `src/render`, `src/input`, `src/ai`, `src/ui`, `src/data` (Karten und Missionen als JSON), `tools/` (Bot-Runner), `docs/`.
- **Simulation:** deterministisch, fester Takt von 20 Ticks pro Sekunde, alle Zufallswerte über einen gesetzten Seed. Die Darstellung interpoliert zwischen Ticks. Die Simulation läuft ohne Browser (Node), damit Bots sie schnell durchspielen können.
- **Flotten:** als zusammengefasste Objekte (Besitzer, Anzahl, Route, Fortschritt). Einzelne Schiffe existieren nur in der Darstellung.
- **Werte:** Alle Spielwerte (Raten, Kapazitäten, Geschwindigkeit, Boni) in einer zentralen Konfigurationsdatei, damit Balancing ohne Codeänderung möglich ist.
- **Repository:** `CLAUDE.md` mit Architektur, Befehlen und Teststufen anlegen. GitHub-Actions-Workflow für Tests und das Deployment auf GitHub Pages.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

### REQ-N1.01 Karte aus Planeten und Routen

Die Karte ist ein Graph. Planeten haben Position, Größe (1–3), Typ, Besitzer und Bestand. Routen verbinden Planeten. Flotten bewegen sich nur entlang von Routen.

- [Bot] Der Kartenlader prüft jede Karte: Graph zusammenhängend, keine doppelten Routen, jede Fraktion hat genau eine Hauptstadt.
- [Mensch] Routen, Planetengröße und Besitzer sind auf einen Blick erkennbar.

### REQ-N1.02 Produktion

Eigene Planeten produzieren Einheiten; die Rate steigt mit der Größe. Der Bestand je Planet ist nach Größe gedeckelt. Neutrale Planeten produzieren nicht und starten mit einer Garnison.

- [Bot] Tests für Rate, Deckel und neutrale Planeten.

### REQ-N1.03 Senden per Maus

- Ziehen mit der linken Maustaste von einem eigenen Planeten auf einen benachbarten Planeten sendet einen Anteil des Bestands.
- Der Anteil (25, 50, 75, 100 %) wird mit dem Mausrad gewählt und am Mauszeiger angezeigt; zusätzlich gibt es vier Schaltflächen am Bildschirmrand.
- Ein Rahmen auf freier Fläche wählt mehrere eigene Planeten; Ziehen auf ein Ziel sendet von allen gewählten.
- Ziele, die nicht direkt verbunden sind, werden über eine Kette eigener Planeten erreicht (kürzester Weg). Ziele hinter fremden Planeten sind nicht direkt wählbar.
- Rechtsklick hebt die Auswahl auf.
- [Bot] Tests für Wegfindung und Anteilsberechnung.
- [Mensch] Senden gelingt ohne Tastatur. Fehlklicks sind selten.

### REQ-N1.04 Flotten und Kampf

- Flotten reisen mit fester Geschwindigkeit und zeigen ihre Anzahl.
- Ankunft an einem eigenen Planeten verstärkt ihn. Ankunft an einem fremden Planeten zieht 1:1 ab; bleibt beim Angreifer ein Rest, übernimmt er den Planeten. Bei Gleichstand behält der Verteidiger den Planeten mit null Einheiten.
- Treffen feindliche Flotten auf derselben Route aufeinander, kämpfen sie 1:1.
- Ein Verteidigerbonus ist als Parameter vorhanden (Standard 1,0) und je Mission einstellbar.
- [Bot] Tests für Verstärkung, Übernahme, Gleichstand, Begegnung auf der Route und Verteidigerbonus.

### REQ-N1.05 Planetentypen

| Typ | Wirkung |
| --- | --- |
| Hauptstadt | Produziert, Quelle des Versorgungsnetzes; eine je Fraktion |
| Werft | Produziert |
| Reaktor | Produziert nicht; erhöht die Truppenobergrenze der Fraktion |

- [Bot] Tests für jeden Typ.
- [Mensch] Die Typen sind ohne Text unterscheidbar.

### REQ-N1.06 Truppenobergrenze (Regel `cap`)

Die Obergrenze einer Fraktion ergibt sich aus einem Grundwert plus einem Bonus je gehaltenem Reaktor. Erreicht die Summe aus Planetenbeständen und Flotten die Grenze, stoppt die Produktion auf allen Planeten der Fraktion. Fällt ein Reaktor, sinkt die Grenze sofort.

- [Bot] Tests für Grenze, Produktionsstopp und Verlust eines Reaktors.
- [Mensch] Bestand und Grenze stehen oben im Bild, zum Beispiel „142 / 200“.

### REQ-N1.07 Versorgungsnetz (Regel `supply`)

Ein Planet ist versorgt, wenn er über eine Kette eigener Planeten entlang der Routen mit der eigenen Hauptstadt verbunden ist. Unversorgte Planeten produzieren nicht. Fällt die Hauptstadt, ist kein Planet der Fraktion mehr versorgt.

- [Bot] Tests: Abschneiden stoppt die Produktion, Wiederverbinden startet sie.
- [Mensch] Abgeschnittene Planeten sind sofort als solche erkennbar.

### REQ-N1.08 KI

- Heuristische KI je Fraktion. Sie bewertet Ziele nach Wert (Größe, Typ, Wirkung auf das Versorgungsnetz) im Verhältnis zu Kosten (Garnison, Weg, Gegenwehr), hält eine Reserve und greift bei ausreichender Überlegenheit an.
- Sie nutzt die aktiven Regeln: Sie greift Reaktoren gezielt an und versucht, gegnerische Planeten abzuschneiden.
- Drei Stufen (Leicht, Mittel, Schwer) über Reaktionszeit, Reserve und Risikobereitschaft.
- KI-Fraktionen bekämpfen sich auch untereinander.
- Die KI nutzt dieselben Regeln und Informationen wie der Spieler.
- [Bot] Schwer gewinnt gegen Leicht in mindestens 70 % von 100 Partien.
- [Bot] Mittel gegen Mittel endet in mindestens 90 % von 100 Partien innerhalb von 20 Minuten Spielzeit. Patts werden im Bericht ausgewiesen.
- [Mensch] Die KI wirkt nicht unfair und nicht passiv.

### REQ-N1.09 Missionen und Regelschalter

Eine Missionsdatei (JSON) legt fest: Karte, Fraktionen, KI-Stufe, Regeln (`cap`, `supply`, `defenderBonus`) und Siegbedingung. Zwei Siegbedingungen: alle Gegner ausgeschaltet; oder bestimmte Planeten eine vorgegebene Zeit halten.

| Mission | Inhalt | Regeln | Gegner | Ziel-Dauer |
| --- | --- | --- | --- | --- |
| M1 Grundlagen | Etwa 8 Planeten, Kernschleife | keine | 1 KI, Leicht | 5 Minuten |
| M2 Reaktoren | Etwa 12 Planeten mit 2–3 Reaktoren | `cap` | 1 KI, Mittel | 8–10 Minuten |
| M3 Versorgung | Etwa 20 Planeten, mehrere Engpässe | `cap`, `supply` | 2 KI, Mittel | 12–15 Minuten |

- Startbildschirm mit Missionsauswahl. Jede Mission führt ihre neue Regel mit einem Satz Hinweistext ein.
- [Bot] Alle Missionen laden; Bot-Läufe jeder Mission enden innerhalb von 20 Minuten Spielzeit.
- [Mensch] Die neue Regel jeder Mission ist nach dem Hinweistext verständlich.

### REQ-N1.10 Oberfläche und Leistung

- Minimaler Vektorstil: Planeten als Kreise in Fraktionsfarbe mit Bestand als Zahl; Flotten als Schwarm kleiner Punkte mit Anzahl.
- Spielgeschwindigkeit 1× und 2× sowie Pause über Schaltflächen.
- Abschlussbildschirm mit Ergebnis, Dauer und eroberten Planeten.
- [Mensch] Das Spiel ist nach 30 Sekunden ohne Erklärung bedienbar.
- [Mensch] Flüssige Darstellung mit 2.000 sichtbaren Schiffen auf einem gewöhnlichen Laptop.
- [Bot] Die Simulation schafft 100 Partien von M3 in weniger als 5 Minuten Rechenzeit.

### REQ-N1.11 Messung

- Debug-Ansicht über den URL-Parameter `?debug=1`: Ticks pro Sekunde, Versorgungsstatus je Planet, aktuelle Absicht jeder KI.
- Bot-Runner: `npm run sim -- --mission m3 --runs 100` schreibt einen Bericht nach `docs/sim/`.
- Kennzahlen je Mission: Siegquote je Fraktion und Stufe, Dauer, Besitzwechsel von Planeten pro Minute, Anteil der Zeit mit abgeschnittenen Planeten, Anteil der Zeit an der Truppenobergrenze.
- [Bot] Der Bericht entsteht reproduzierbar mit demselben Seed.

### REQ-N1.12 Nebel des Krieges (Regel `fog`, Kann)

Nur umsetzen, wenn Inkrement 4 vollständig abgeschlossen ist. Sicht nur im Radius eigener Planeten und Flotten; fremde Bestände außerhalb erscheinen als „?“. Mission M4 nutzt die Regel.

- [Bot] Die KI sieht ebenfalls nur ihren Sichtbereich.
- [Mensch] Der Unterschied zu M3 ist spürbar.

## 4. Entscheidungen des PO

- Einzelspieler gegen KI, keine Diplomatie, nur Maus, Sci-Fi mit Planeten als Knoten.
- Gefechte bis 20 Minuten; Features kommen über Missionen und Regelschalter ins Spiel.
- Entwicklung auf dem Branch `proto-0.1`. Die Übernahme nach `main` und das Deployment gibt Nick frei.
- Werte sind Startwerte. Balancing erfolgt über die Konfigurationsdatei und den Bot-Runner.

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N1.1 | Gerüst: Vite, TypeScript, Vitest, `CLAUDE.md`, Ordnerstruktur, Workflow; Kartenlader; Darstellung einer Karte | Karte sichtbar |
| N1.2 | Kernschleife: Produktion, Senden per Maus, Flotten, Kampf, Sieg und Niederlage; einfache KI; Mission M1 | Erste spielbare Version |
| N1.3 | Planetentypen, Truppenobergrenze, Mission M2 | Spielbar mit Regel `cap` |
| N1.4 | Versorgungsnetz, Mission M3, KI-Stufen, Bot-Runner mit Bericht | Spielbar mit `cap` und `supply`, Messwerte liegen vor |
| N1.5 (Kann) | Nebel, Mission M4, Balancing per Bot-Runner | Nur bei Restbudget |

Abbruchregel:

- Ab N1.2 endet jedes Inkrement mit einem Commit, der spielbar ist, und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- Zum Schluss entsteht `docs/bericht-n1.md`: umgesetzt, nicht umgesetzt, Messwerte aus dem Bot-Runner, Abweichungen von dieser Anforderung, offene Fragen an den PO.

Teststufen (Nick legt sie im Start-Prompt fest, Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests und 20 Bot-Partien je betroffener Mission
- T3: alle Unit-Tests und 100 Bot-Partien je Mission

## 6. Schwache Annahmen und offene Punkte

- 1:1-Kampf mit Obergrenze und Versorgung erzeugt genug Entscheidungen. Unbelegt; Prüfung über Besitzwechsel pro Minute und den Spieltest.
- Das Mausrad eignet sich für die Anteilswahl. Am Trackpad fraglich; deshalb zusätzlich Schaltflächen.
- Canvas 2D reicht für 2.000 Schiffe. Messung in N1.2.
- Die KI entscheidet über den Erfolg eines Einzelspieler-Titels; Rezensionen vergleichbarer Spiele bemängeln genau sie. Die Bot-Kennzahlen sind deshalb Pflicht ab N1.4.
- Spielname und Grafikstil sind offen.
