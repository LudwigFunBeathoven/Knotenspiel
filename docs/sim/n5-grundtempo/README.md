# Messlauf Grundtempo im eigenen Netz (REQ-N5.17, E54)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/n4/` (Mittel – Mittel, Teil 4). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt; höher heißt später.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Produktion in Bauten A / B | Turmtreffer/min A / B | Flugstrecke mit Relais A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | – | – | – |
| Klein | ×1,5 (Standard) | 200 | 47 % | 5,1 | 4,0 | 9,5 | 96 % | 13 % / 13 % | 4,0 / 4,4 | 5 % / 4 % |
| Klein | ×1,6 | 200 | 47 % | 5,3 | 4,1 | 9,6 | 94 % | 13 % / 13 % | 4,3 / 4,5 | 5 % / 4 % |
| Mittel | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | – | – | – |
| Mittel | ×1,5 (Standard) | 200 | 50 % | 6,3 | 5,2 | 6,5 | 100 % | 13 % / 13 % | 4,0 / 4,6 | 36 % / 38 % |
| Mittel | ×1,6 | 200 | 52 % | 6,5 | 5,2 | 6,7 | 100 % | 13 % / 13 % | 3,7 / 4,5 | 36 % / 39 % |
| Groß | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | – | – | – |
| Groß | ×1,5 (Standard) | 200 | 36 % | 6,8 | 8,7 | 14,4 | 96 % | 9 % / 10 % | 9,4 / 9,3 | 36 % / 37 % |
| Groß | ×1,6 | 200 | 33 % | 6,9 | 9,2 | 14,3 | 98 % | 9 % / 9 % | 10,1 / 9,6 | 36 % / 37 % |

## Befund

- E54 (eigenes Netz ×1,5 statt ×1,6) wirkt nicht messbar: Groß 36 % gegen 33 %, Mittel 50 % gegen 52 %, Dauer und Führungswechsel gleich. Die Relais gleichen den Unterschied auf ihren Routen ohnehin aus (×1,5 × 1,5).
