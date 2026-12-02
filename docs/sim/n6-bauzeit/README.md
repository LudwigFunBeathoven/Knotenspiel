# Messlauf Bauzeit (REQ-N6.10)

Mittel – Mittel, je 200 Partien, Startseed 1, Festung F2, Relais R1, Grundbauzeit 3 s. `flat`: jeder Bau 3 s (Typwechsel und Verlegung 6 s) wie in Teil 5; `linear`: Stufe n dauert n × 3 s (E70).

| Bauzeit | Größe | Entscheidung bei | Führungswechsel | Median min | P90 min | In Bauten A / B | Spielzeit mit Bau A / B |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| flat | Mittel | 52 % | 6,4 | 5,0 | 6,3 | 13 % / 13 % | 10 % / 10 % |
| linear | Mittel | 49 % | 6,2 | 4,9 | 6,8 | 13 % / 13 % | 14 % / 14 % |
| flat | Groß | 37 % | 7,1 | 9,3 | 13,9 | 9 % / 9 % | 9 % / 9 % |
| linear | Groß | 35 % | 7,3 | 9,1 | 13,1 | 9 % / 9 % | 12 % / 13 % |

## Befund

- `linear` ist gesetzt (E70, keine Wahl). Die Spielzeit mit laufendem Bau steigt um 3–4 Punkte; der Anteil der Produktion in Bauten bleibt gleich. Die KI baut also gleich viel, nur länger.
- Entscheidung bei sinkt um 2–3 Punkte, Dauer und Führungswechsel ändern sich nicht messbar (Standardfehler etwa 3 Punkte bzw. 0,2 min).
- Auf Groß liegt Entscheidung bei mit `linear` bei 35 %, über dem Ziel von 33 %.
