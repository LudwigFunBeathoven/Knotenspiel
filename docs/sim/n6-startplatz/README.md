# Startplatz-Asymmetrie auf Klein (REQ-N6.13)

Mittel – Mittel auf Klein, je 200 Partien. „Startplatz 1“ ist die Siegquote des ersten Startplatzes über alle Partien (Remis zählen als nicht gewonnen); bei Remis-Anteilen um 7 % liegt die Symmetrie also bei etwa 46–47 %.

| Lauf | Startseed | Startplatz 1 | Sieg A / B | Remis | Median min |
| --- | ---: | ---: | ---: | ---: | ---: |
| Teil 4 (Leiter) | 1 | 50 % | – | – | – |
| Teil 5 (Leiter) | 1 | 39 % | – | – | – |
| Teil 6 vor N6.4 (Leiter N6.3) | 1 | 46 % | 51 / 47 % | – | 3,8 |
| Teil 6 mit neuen Gleichstandsregeln (`regeln`, mit `--check`) | 1 | 45 % | 54 / 40 % | 13 | 3,8 |
| ohne vorgegebene Typen (`--no-presets`) | 1 | 44 % | 47 / 46 % | 14 | 3,1 |
| ohne Turm (`--no-tower`) | 1 | 52 % | 57 / 42 % | 3 | 3,8 |
| anderer Startseed | 2 | 49 % | 49 / 47 % | 10 | 3,9 |

## Geprüfte Ursachen

- **Vorgegebene Typen:** Die Karten setzen sie paarweise spiegelbildlich (`twinOf`). Ohne sie: 44 %. Nicht die Ursache.
- **Turm:** Ohne Turm 52 %. Der Unterschied zu 45 % liegt bei 1,4 Standardfehlern der Differenz; kein belastbarer Effekt, aber die Turmregel hatte einen Reihenfolgeeffekt (unten).
- **Reihenfolgeeffekte**, gefunden und behoben (Regel jetzt unabhängig von der Listenreihenfolge, Tests in `tests/ties.test.ts`):
  - Turm: Bei gleich großen und gleich weit entfernten Gruppen traf er die erste in der Flottenliste. Flotten des Spielers (Startplatz 1) entstehen im selben Tick zuerst und stehen vorn. Neu: kanonische Reihenfolge nach Besitzer, rotiert mit Tick und Schusszahl. Weil der Turm danach auf der getroffenen, nun kleineren Gruppe bleibt, entschied der erste Gleichstand die ganze Begegnung.
  - Belagerung: Die Austausch-Rotation begann bei der zuerst eingetroffenen Seite; bei Ankunft im selben Tick ist das der Spieler. Neu: Reihenfolge nach Besitzer, Start der Rotation beim Tick der Schlacht.
  - Eroberung: Bei gleich starken Angreifern nahm die zuerst eingetroffene Seite den Planeten. Neu: Gleich starke Angreifer vernichten sich wie in Routengefechten; ein schwächerer Dritter kann übernehmen, sonst bleibt der Planet beim Verteidiger.
- **Routengefechte:** Beide Seiten verlieren je Austausch gleichzeitig ein Schiff; kein Reihenfolgeeffekt.
- **Bau und Produktion:** je Planet unabhängig; kein Reihenfolgeeffekt.
- **Befehle:** Beide KIs entscheiden auf demselben Zustand; die Befehle wirken im nächsten Tick, die Reihenfolge der Anwendung betrifft nur Befehle derselben Fraktion.

## Befund

Startplatz 1 liegt in allen Läufen zwischen 44 und 52 % und damit im Ziel 40–60 %. Die 39 % aus Teil 5 sind mit den Werten von Teil 6 nicht mehr nachweisbar; plausibel ist eine Mischung aus Rauschen (etwa 3 Standardfehler) und den drei behobenen Reihenfolgeeffekten, die in Teil 5 mit den Festungen erstmals ins Gewicht fielen. Eine eindeutige Einzelursache ist nicht belegt.
