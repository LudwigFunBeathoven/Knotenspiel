# Messlauf Stufenverlust (REQ-N4.15, E30)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/versuch-cluster/` (Mittel – Mittel ohne Ausbau, 200 Partien). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt (Gesamtschiffe, 10 s geglättet); höher heißt später. A und B sind dieselbe Stufe; die Spalten zeigen beide Seiten.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Schiffe in Ausbau A / B | Mittlere Stufe A / B | Stufen verloren / übernommen pro min | Hauptstadt verloren A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 48 % | 2,4 | 2,5 | 5,8 | 100 % | – | – | – | – |
| Klein | Verlust 1 Stufe (Standard) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | 6 % / 5 % | 0,07 / 0,06 | 0,07 / 0,00 | 27 % / 29 % |
| Klein | Verlust aller Stufen | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | 6 % / 5 % | 0,07 / 0,06 | 0,07 / 0,00 | 27 % / 29 % |
| Mittel | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 42 % | 3,8 | 4,8 | 7,0 | 100 % | – | – | – | – |
| Mittel | Verlust 1 Stufe (Standard) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | 9 % / 9 % | 0,32 / 0,32 | 0,81 / 0,06 | 49 % / 50 % |
| Mittel | Verlust aller Stufen | 200 | 44 % | 4,5 | 4,7 | 6,3 | 100 % | 8 % / 9 % | 0,32 / 0,33 | 0,87 / 0,00 | 49 % / 49 % |
| Groß | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 26 % | 4,1 | 8,5 | 13,0 | 100 % | – | – | – | – |
| Groß | Verlust 1 Stufe (Standard) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | 9 % / 8 % | 0,35 / 0,35 | 0,73 / 0,12 | 44 % / 54 % |
| Groß | Verlust aller Stufen | 200 | 27 % | 4,9 | 8,3 | 13,1 | 98 % | 10 % / 9 % | 0,37 / 0,37 | 0,82 / 0,00 | 44 % / 54 % |

## Befund

- Die Übernahme von Stufen lässt die Entscheidung nicht messbar früher fallen: Groß 27 % mit beiden Regeln, Mittel 45 % gegenüber 44 %. Klein ist identisch, weil dort fast nur Stufe 1 erobert wird (beide Regeln führen dann zu Stufe 0).
- Übernommen werden mit Regel 1 nur 0,06–0,12 Stufen pro Minute; die meisten eroberten Planeten tragen Stufe 1. Die Regel ist damit für die Bilanz der KI-Partien nahezu bedeutungslos; im Spiel gegen Menschen, die gezielt auf Stufe 2 ausbauen, kann das anders sein.
- Die Wahl bleibt beim PO (REQ-N4.15).
