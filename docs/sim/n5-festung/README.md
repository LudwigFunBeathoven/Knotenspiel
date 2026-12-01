# Messlauf Festung (REQ-N5.17)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/n4/` (Mittel – Mittel, Teil 4). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt; höher heißt später.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Produktion in Bauten A / B | Turmtreffer/min A / B | Flugstrecke mit Relais A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | – | – | – |
| Klein | Standard (Kampfkraft und Turm) | 200 | 47 % | 5,1 | 4,0 | 9,5 | 96 % | 13 % / 13 % | 4,0 / 4,4 | 5 % / 4 % |
| Klein | ohne Turm | 200 | 45 % | 5,0 | 4,0 | 7,9 | 98 % | 13 % / 13 % | 0,0 / 0,0 | 4 % / 4 % |
| Klein | Kampfkraft ×1,0 | 200 | 49 % | 4,5 | 3,6 | 6,0 | 98 % | 14 % / 14 % | 5,2 / 5,6 | 5 % / 5 % |
| Mittel | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | – | – | – |
| Mittel | Standard (Kampfkraft und Turm) | 200 | 50 % | 6,3 | 5,2 | 6,5 | 100 % | 13 % / 13 % | 4,0 / 4,6 | 36 % / 38 % |
| Mittel | ohne Turm | 200 | 51 % | 6,4 | 5,3 | 6,9 | 100 % | 13 % / 13 % | 0,0 / 0,0 | 36 % / 33 % |
| Mittel | Kampfkraft ×1,0 | 200 | 49 % | 6,3 | 5,1 | 6,5 | 100 % | 13 % / 13 % | 4,8 / 5,1 | 38 % / 37 % |
| Groß | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | – | – | – |
| Groß | Standard (Kampfkraft und Turm) | 200 | 36 % | 6,8 | 8,7 | 14,4 | 96 % | 9 % / 10 % | 9,4 / 9,3 | 36 % / 37 % |
| Groß | ohne Turm | 200 | 33 % | 6,2 | 9,2 | 13,8 | 98 % | 9 % / 9 % | 0,0 / 0,0 | 35 % / 35 % |
| Groß | Kampfkraft ×1,0 | 200 | 34 % | 6,7 | 9,3 | 16,1 | 98 % | 9 % / 9 % | 12,1 / 12,1 | 37 % / 38 % |

## Befund

- Turm und Kampfkraft verschieben die Entscheidung auf Groß je um 2–3 Prozentpunkte nach hinten (Standard 36 %, ohne Turm 33 %, Kampfkraft ×1,0 34 %). Auf Klein und Mittel ist kein Unterschied messbar.
- Die Partiedauer ändert sich wenig. Ohne Kampfkraft steigt das P90 auf Groß von 14,4 auf 16,1 min; die Festung allein treibt Partien also nicht über 20 Minuten.
- Die Festung ist in KI-Partien vor allem als vorgegebener neutraler Typ wirksam (Mittelplanet, Engpässe); gebaute Festungen machen bei Mittel nur 5–10 % der Typen aus.
