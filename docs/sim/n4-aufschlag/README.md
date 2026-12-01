# Messlauf Kostenaufschlag (REQ-N4.15, Leitfrage 2)

Mittel gegen Mittel, je Größe 200 Partien, Startseed 1, getauschte Startplätze, Limit 20 Minuten. Ausgangsstand: Leiter `docs/sim/versuch-cluster/` (Mittel – Mittel ohne Ausbau, 200 Partien). Einzelberichte je Variante und Größe liegen in diesem Ordner.

„Entscheidung bei“: Anteil der Partie, nach dem der spätere Sieger dauerhaft führt (Gesamtschiffe, 10 s geglättet); höher heißt später. A und B sind dieselbe Stufe; die Spalten zeigen beide Seiten.

| Größe | Variante | Partien | Entscheidung bei (Median) | Führungswechsel | Dauer Median min | P90 min | Ende in 20 min | Schiffe in Ausbau A / B | Mittlere Stufe A / B | Stufen verloren / übernommen pro min | Hauptstadt verloren A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Klein | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 48 % | 2,4 | 2,5 | 5,8 | 100 % | – | – | – | – |
| Klein | Aufschlag 20 % (Standard) | 200 | 49 % | 2,9 | 2,7 | 4,3 | 100 % | 6 % / 5 % | 0,07 / 0,06 | 0,07 / 0,00 | 27 % / 29 % |
| Klein | Aufschlag 0 % | 200 | 49 % | 3,0 | 2,8 | 4,4 | 100 % | 7 % / 6 % | 0,09 / 0,09 | 0,07 / 0,01 | 24 % / 32 % |
| Mittel | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 42 % | 3,8 | 4,8 | 7,0 | 100 % | – | – | – | – |
| Mittel | Aufschlag 20 % (Standard) | 200 | 45 % | 4,5 | 4,7 | 6,5 | 100 % | 9 % / 9 % | 0,32 / 0,32 | 0,81 / 0,06 | 49 % / 50 % |
| Mittel | Aufschlag 0 % | 200 | 47 % | 5,4 | 5,6 | 8,5 | 100 % | 12 % / 12 % | 0,79 / 0,78 | 1,08 / 0,71 | 53 % / 48 % |
| Groß | Ausgangsstand (ohne Ausbau, versuch-cluster) | 200 | 26 % | 4,1 | 8,5 | 13,0 | 100 % | – | – | – | – |
| Groß | Aufschlag 20 % (Standard) | 200 | 27 % | 4,9 | 8,2 | 13,1 | 97 % | 9 % / 8 % | 0,35 / 0,35 | 0,73 / 0,12 | 44 % / 54 % |
| Groß | Aufschlag 0 % | 200 | 30 % | 5,8 | 9,7 | 19,0 | 92 % | 8 % / 8 % | 1,00 / 0,98 | 1,14 / 0,93 | 47 % / 49 % |

## Befund

- Ziel Leitfrage 2 mit dem Standard (20 %) erfüllt: „Entscheidung bei“ Groß 27 % (Ausgangsstand 26 %), Führungswechsel 4,9 (4,1).
- Ohne Aufschlag fällt die Entscheidung auf Groß noch später (30 %), die Führung wechselt häufiger (5,8), aber die Partien werden lang: Median 9,7 min, P90 19,0 min, nur 92 % enden in 20 Minuten (Grenze 90 %). Die mittlere Stufe verdreifacht sich (1,0 statt 0,35).
- Der Aufschlag wirkt also vor allem als Bremse für die Partiedauer. Der Bremseffekt auf den Führenden kommt zum größeren Teil aus dem Ausbau selbst (Stufenverlust, stärkere Verteidiger), nicht aus dem Aufschlag.
