# Messlauf Aufschlag je Planet (REQ-N5.17, Leitfrage 2)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/n4/` (Mittel – Mittel, Teil 4). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt; höher heißt später.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Produktion in Bauten A / B | Turmtreffer/min A / B | Flugstrecke mit Relais A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | – | – | – |
| Klein | 5 % (Standard) | 200 | 47 % | 5,1 | 4,0 | 9,5 | 96 % | 13 % / 13 % | 4,0 / 4,4 | 5 % / 4 % |
| Klein | 0 % | 200 | 50 % | 6,0 | 4,3 | 11,3 | 96 % | 12 % / 13 % | 5,9 / 6,9 | 6 % / 6 % |
| Klein | 10 % | 200 | 52 % | 5,4 | 3,9 | 9,7 | 96 % | 13 % / 13 % | 3,9 / 4,6 | 4 % / 5 % |
| Mittel | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | – | – | – |
| Mittel | 5 % (Standard) | 200 | 50 % | 6,3 | 5,2 | 6,5 | 100 % | 13 % / 13 % | 4,0 / 4,6 | 36 % / 38 % |
| Mittel | 0 % | 200 | 49 % | 6,2 | 5,4 | 7,2 | 100 % | 13 % / 13 % | 6,4 / 6,0 | 44 % / 41 % |
| Mittel | 10 % | 200 | 52 % | 6,3 | 5,1 | 6,9 | 100 % | 12 % / 11 % | 3,4 / 2,9 | 36 % / 35 % |
| Groß | Ausgangsstand (Teil 4, `docs/sim/n4/`) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | – | – | – |
| Groß | 5 % (Standard) | 200 | 36 % | 6,8 | 8,7 | 14,4 | 96 % | 9 % / 10 % | 9,4 / 9,3 | 36 % / 37 % |
| Groß | 0 % | 200 | 33 % | 7,0 | 9,6 | 13,7 | 97 % | 9 % / 9 % | 15,2 / 14,4 | 52 % / 50 % |
| Groß | 10 % | 200 | 34 % | 6,3 | 9,2 | 13,4 | 99 % | 8 % / 9 % | 6,8 / 6,7 | 30 % / 29 % |

## Befund

- Der Aufschlag je Planet wirkt kaum: Auf Groß fällt die Entscheidung mit 0 / 5 / 10 % bei 33 / 36 / 34 %, die Führungswechsel liegen bei 7,0 / 6,8 / 6,3, der Median der Dauer bei 9,6 / 8,7 / 9,2 min. Die Unterschiede liegen im Rauschen von 200 Partien (etwa ±3 Prozentpunkte bei „Entscheidung bei“).
- Gegen den Ausgangsstand (Teil 4: 27 %, 4,1 Führungswechsel) fällt die Entscheidung mit Typen auf Groß deutlich später, und die Führung wechselt häufiger. Leitfrage 2 ist damit bejaht; der Hebel sind die Typen selbst (Hauptplanet, vorgegebene Festungen), nicht der Aufschlag.
- Partiedauer: Auf Groß enden 96–99 % der Partien in 20 Minuten; auf Klein 96 % (P90 9,5–11,3 min, deutlich länger als in Teil 4 mit 4,3 min).
