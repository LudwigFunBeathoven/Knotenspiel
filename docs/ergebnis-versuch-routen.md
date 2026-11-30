# Ergebnis Versuch Weltraumrouten und Entscheidungen für Teil 3

Stand: 29.11.2026 · Product Owner: Nick · Umsetzung: Claude Code · Branch `versuch-routen` (aufbauend auf `proto-0.2`), Übernahme nach `main` per Pull Request · Einzelheiten: `docs/versuch-routen.md`, Teil 2: `docs/ergebnis-n2.md`

Dieses Dokument fasst den Routenversuch und die Entscheidungen des PO zusammen. Es ist die Grundlage für die Anforderungen an Teil 3.

## 1. Ausgangslage

Nach Teil 2 meldete der PO ein Balancing-Problem: Jeder Planet kann jeden angreifen, es entsteht schnell Chaos. Die Messung von Teil 2 bestätigt das. Mittel gegen Mittel kommt auf 13 bis 22 Besitzwechsel pro Minute, eine Partie dauert im Median 1,0 / 1,2 / 1,9 Minuten (Klein / Mittel / Groß) statt 3–5 / 6–10 / 10–15. Der PO schlug Weltraumrouten als natürliche Struktur vor. Das Konzept führt sie ohnehin als Kernfeature für Teil 3 (Feature 5).

## 2. Was der Versuch umsetzt

| Regel | Umsetzung im Versuch |
| --- | --- |
| Routennetz | Gabriel-Graph der Planeten: eben, zusammenhängend, symmetrisch; im Mittel 2,8 / 3,3 / 3,7 Routen je Planet |
| Kein Durchflug | Flotten ziehen nur über eigene Planeten weiter; ein unterwegs verlorener Wegpunkt beendet den Flug mit einem Angriff |
| Entfernte Ziele | Jedes Ziel bleibt erreichbar; automatisch der schnellste Weg über Routen oder durch den freien Raum |
| Tempo | eigenes Netz ×1,6, andere Routen ×1,0, freier Raum ×0,4 |
| Begegnungen | Gegenverkehr auf einer Route kämpft sofort 1:1 |
| Anzeige | Routen als Linien, eigenes Netz in Fraktionsfarbe; beim Ziehen geplanter Weg mit Flugzeit |
| KI | Unverändert bis auf die Flugzeiten aus derselben Wegplanung |

Spielbar als privates Claude-Artefakt „Knotenspiel Routen“ (https://claude.ai/artifact/XX8CKGb4ZpCmSgK3oyFSHj). 117 Tests und Build grün.

## 3. Messwerte

Mittel gegen Mittel, je 200 Partien:

| Kennzahl | ohne Routen (K / M / G) | mit Routen (K / M / G) |
| --- | --- | --- |
| Median Partiedauer | 1,0 / 1,2 / 1,9 min | 1,3 / 1,8 / 2,7 min |
| Besitzwechsel pro Minute | 13,3 / 17,3 / 21,8 | 12,3 / 14,5 / 19,8 |
| Führungswechsel je Partie | 1,1 / 1,7 / 1,8 | 1,6 / 2,1 / 2,9 |

Die KI-Leiter bleibt mit Routen erfüllt: Schwer – Leicht 88 / 98 / 99 %, Mittel – Leicht 80 / 88 / 97 %, Schwer – Mittel 63 / 79 / 83 %.

Tempo des freien Raums, Mittel – Mittel je 60 Partien:

| Freier Raum | Median K / M / G | Schwer schlägt Mittel K / M / G |
| --- | --- | --- |
| ×0,4 | 1,2 / 2,0 / 3,2 min | 60 / 80 / 85 % |
| ×0,2 | 1,5 / 2,8 / 4,5 min | 63 / 60 / 45 % |
| ×0,1 | 1,9 / 3,7 / 7,2 min | 38 / 28 / 23 % |

**Befund:** Routen bringen Struktur und machen Partien länger und offener. Je langsamer der freie Raum, desto stärker der Effekt. Die heutige KI kennt Routen aber nur als Flugzeit, nicht als Gelände. Je wichtiger die Geografie wird, desto schwächer spielt die Stufe Schwer.

## 4. Entscheidungen des PO (29.11.2026)

| Frage | Entscheidung |
| --- | --- |
| Durchflug durch fremde Planeten | Nein |
| Entfernte Ziele | Erlaubt: im eigenen Netz besonders schnell, auf normalen Routen normal, abseits der Routen deutlich langsamer |
| Tempo freier Raum | ×0,2 für Teil 3 |
| Begegnungen auf Routen | Gefecht über Zeit, wie an Planeten |
| Einholen in gleicher Richtung | Löst ebenfalls einen Kampf aus |
| Übungskarte | Bleibt eine Kette (Heimat – A – B – Gegner) |
| KI für Teil 3 | Muss Geografie verstehen: Engpässe und Fronten bewerten, im eigenen Netz verstärken, Angriffe über Routen abstimmen; danach Leiter neu abstimmen |
| Verteidigervorteil | Nicht für Teil 3 ausgewählt |
| Messung der Partiedauer am Menschen | Nicht für Teil 3 ausgewählt |
| Übernahme nach `main` | Ja, alles einschließlich Routenversuch, per Pull Request |
| Deployment GitHub Pages | Noch nicht |

Die Regeln ×0,2, Gefecht über Zeit auf Routen und Kampf beim Einholen sind noch nicht umgesetzt. Bei ×0,2 fällt Schwer gegen Mittel ohne KI-Erweiterung unter die Zielquote von 60 %. Die drei Regeln und die KI-Erweiterung gehören deshalb in dasselbe Inkrement von Teil 3.

## 5. Hinweise für die Anforderungen an Teil 3

- **Partiedauer:** Mit Routen und ×0,2 ist im Bot-Lauf etwa 1,5 / 2,8 / 4,5 Minuten zu erwarten, vor der KI-Erweiterung. Der Korridor 3–5 / 6–10 / 10–15 Minuten bleibt damit voraussichtlich verfehlt. Ohne Verteidigervorteil und ohne Messung am Menschen fehlt ein wirksamer Hebel. Wenn beides nicht kommt, sollten die Zielwerte für KI gegen KI in Teil 3 angepasst werden. Sonst wird dieselbe Abweichung erneut berichtet.
- **Gefecht über Zeit auf Routen:** Zu klären ist, ob Flotten im Gefecht die Route blockieren und ob nachfolgende Flotten der gleichen Fraktion sich anschließen, analog zu Planeten. Vorschlag: ja zu beidem; die Gefechtsrate wie an Planeten.
- **Übungskarte als Kette:** Wer A und B hält, hat nur einen Weg zum Gegner. Als Einführung in Routen ist das eindeutig. Eine Entscheidung zwischen zwei Wegen bietet die Karte dann nicht mehr.
- **KI-Geografie, Vorschlag für Messgrößen:** Siegquoten der Leiter wie in Teil 2, zusätzlich Anteil der Flüge durch den freien Raum und Besitzwechsel an Engpässen.
- **Rechenzeit:** Die Wegplanung verlängert die Leiter von 12 s auf 91 s. Für Teil 3 unkritisch; bei mehr Fraktionen beobachten.

## 6. Offene Fragen

Aus `docs/ergebnis-n2.md` bleiben offen: Gefecht symmetrisch oder Lanchester (Frage 2), Tempo-Eindruck nach Spieltest (3), Rasten (4), Bestätigung der KI-Regel „Überlegenheit“ (5), Vergleichsmodus `fixed` (6) und N2.6 mehrere KI-Gegner und Spielgeschwindigkeit (7).

## 7. Vorschlag für das Änderungsprotokoll im Konzept

| Datum | Änderung |
| --- | --- |
| 29.11.2026 | Versuch Weltraumrouten (Branch `versuch-routen`): Routen verlängern Partien um 30–50 % und erhöhen die Führungswechsel; Leiter bleibt erfüllt. PO-Entscheidungen für Teil 3: kein Durchflug, freier Raum ×0,2, Gefecht über Zeit auch auf Routen, Einholen kämpft, Übungskarte als Kette, KI mit Geografie. Übernahme aller Stände nach `main` per Pull Request, noch ohne Deployment |
