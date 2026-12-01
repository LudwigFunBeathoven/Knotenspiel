# Messlauf Hauptstadtregel (REQ-N4.15, E32)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/versuch-cluster/` (Mittel – Mittel ohne Ausbau, 200 Partien). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt (Gesamtschiffe, 10 s geglättet); höher heißt später. A und B sind dieselbe Stufe; die Spalten zeigen beide Seiten.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Schiffe in Ausbau A / B | Mittlere Stufe A / B | Stufen verloren / übernommen pro min | Hauptstadt verloren A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 48 % | 2,4 | 2,5 | 5,8 | 100 % | – | – | – | – |
| Klein | final (Standard) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | 6 % / 5 % | 0,07 / 0,06 | 0,07 / 0,00 | 27 % / 29 % |
| Klein | rebuild | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | 6 % / 5 % | 0,07 / 0,06 | 0,07 / 0,00 | 27 % / 29 % |
| Mittel | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 42 % | 3,8 | 4,8 | 7,0 | 100 % | – | – | – | – |
| Mittel | final (Standard) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | 9 % / 9 % | 0,32 / 0,32 | 0,81 / 0,06 | 49 % / 50 % |
| Mittel | rebuild | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | 9 % / 9 % | 0,32 / 0,32 | 0,81 / 0,06 | 49 % / 50 % |
| Groß | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 26 % | 4,1 | 8,5 | 13,0 | 100 % | – | – | – | – |
| Groß | final (Standard) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | 9 % / 8 % | 0,35 / 0,35 | 0,73 / 0,12 | 44 % / 54 % |
| Groß | rebuild | 200 | 28 % | 4,9 | 8,2 | 14,3 | 96 % | 9 % / 9 % | 0,35 / 0,35 | 0,74 / 0,13 | 45 % / 54 % |

## Befund und Rückfallregel

- Rückfallregel (E32) greift nicht: Mit `final` liegt „Entscheidung bei“ auf Groß bei 27 %, also nicht unter dem Ausgangsstand (26 %). `final` bleibt Standard.
- Die Regeln unterscheiden sich kaum, weil die KI ihre Hauptstadt fast immer erst im Zusammenbruch verliert: In einer Stichprobe von 60 Partien Mittel – Mittel auf Mittel mit `rebuild` fielen 58 Hauptstädte, 57 davon in der letzten Minute der Partie; keine Seite baute neu. Auf Groß verlängert `rebuild` den Schwanz der Dauerverteilung (P90 14,3 statt 13,1 min).
