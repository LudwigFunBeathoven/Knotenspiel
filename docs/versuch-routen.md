# Versuch: Weltraumrouten

Stand: 29.11.2026 · Branch `versuch-routen`, abgezweigt von `proto-0.2` · Anlass: Spieltest des PO („Jeder kann jeden angreifen, es entsteht schnell Chaos“) · Kein Inkrement von Teil 2, Grundlage für Teil 3

## 1. Ergebnis

Routen geben dem Spiel Struktur und verlängern die Partien. Mittel gegen Mittel dauert im Median 1,3 / 1,8 / 2,7 Minuten statt 1,0 / 1,2 / 1,9 (Klein / Mittel / Groß). Die Führung wechselt häufiger, die Besitzwechsel pro Minute sinken leicht. Alle Siegquoten der KI-Leiter bleiben erfüllt.

Der stärkste Hebel ist das Tempo im freien Raum. Je teurer der Flug abseits der Routen, desto länger und offener die Partien: Bei Faktor 0,1 erreicht Groß 7,2 Minuten. Dann bricht aber die Stufe Schwer ein, weil die KI Routen nur als Flugzeit kennt, nicht als Gelände (Abschnitt 4).

## 2. Umgesetzte Regeln (Entscheidungen des PO vom 29.11.2026)

| Regel | Umsetzung |
| --- | --- |
| Routennetz | Gabriel-Graph der Planetenmittelpunkte: eine Route a–b, wenn kein dritter Planet im Kreis mit Durchmesser a–b liegt. Eben, zusammenhängend, punktsymmetrisch. Im Mittel 2,8 / 3,3 / 3,7 Routen je Planet. Der dünnere Nachbarschaftsgraph (2,0 / 2,2 / 2,4, viele Sackgassen) wurde verworfen |
| Kein Durchflug | Flotten ziehen über Routen nur durch eigene Planeten weiter. Geht ein Wegpunkt unterwegs verloren, endet der Flug dort mit einem Angriff |
| Entfernte Ziele | Jedes Ziel bleibt erreichbar. Gewählt wird automatisch der schnellste Weg: über Routen oder direkt durch den freien Raum |
| Tempo | Routen zwischen zwei eigenen Planeten ×1,6, andere Routen ×1,0, freier Raum ×0,4 (`config.routes`) |
| Begegnungen | Feindliche Flotten, die sich auf derselben Route entgegenkommen, kämpfen 1:1 sofort; Überlebende fliegen weiter. Im freien Raum gibt es keine Begegnungen |
| Darstellung | Routen als feine Linien, im eigenen Netz in Fraktionsfarbe. Beim Ziehen zeigt die Linie den geplanten Weg (gestrichelt über Routen, gepunktet durch den Raum) und die Flugzeit. Begegnungen blitzen in beiden Farben auf |
| KI | Unverändert bis auf die Flugzeiten: Sie nutzt dieselbe Wegplanung (`src/ai/paths.ts`) |
| Übungskarte | Ergibt eine Kette Heimat – Neutral A – Neutral B – Gegner |

Tests: `tests/routes.test.ts` (Netz zusammenhängend und symmetrisch auf 600 Karten, Wegplanung, kein Durchflug, Wegpunkt verloren, Begegnung). 117 Tests und Build grün.

## 3. Messung

Vollständige KI-Leiter mit Routen: `docs/sim/versuch-routen/2026-11-29-leiter.md`. Vergleich: `docs/sim/2026-11-29-leiter.md` (ohne Routen).

Mittel gegen Mittel, je 200 Partien:

| Kennzahl | ohne Routen (K / M / G) | mit Routen (K / M / G) |
| --- | --- | --- |
| Median Partiedauer | 1,0 / 1,2 / 1,9 min | 1,3 / 1,8 / 2,7 min |
| 90. Perzentil | 1,6 / 1,9 / 3,2 min | 1,8 / 2,7 / 7,0 min |
| Besitzwechsel pro Minute | 13,3 / 17,3 / 21,8 | 12,3 / 14,5 / 19,8 |
| Führungswechsel je Partie | 1,1 / 1,7 / 1,8 | 1,6 / 2,1 / 2,9 |
| Entscheidung bei (Anteil der Dauer) | 45 / 44 / 26 % | 52 / 41 / 29 % |
| Siegquote Startplatz 1 | 50 / 47 / 51 % | 46 / 49 / 48 % |

KI-Leiter mit Routen: Schwer – Leicht 88 / 98 / 99 %, Mittel – Leicht 80 / 88 / 97 %, Schwer – Mittel 63 / 79 / 83 %. Alle Zielwerte erfüllt; Schwer – Mittel auf Klein knapp (Ziel 60 %). Rechenzeit der Leiter 91 s statt 12 s (Wegplanung je Entscheidung).

Empfindlichkeit für das Tempo, Mittel – Mittel je 60 Partien, Schwer – Mittel je 40 (Startseed 9):

| Faktoren | Median K / M / G | Besitzwechsel/min K / M / G | Führungswechsel K / M / G | Schwer schlägt Mittel K / M / G |
| --- | --- | --- | --- | --- |
| Raum 0,4, eigenes Netz 1,6 (Versuch) | 1,2 / 2,0 / 3,2 min | 12,2 / 14,4 / 20,0 | 1,7 / 2,1 / 3,4 | 60 / 80 / 85 % |
| Raum 0,2, eigenes Netz 1,6 | 1,5 / 2,8 / 4,5 min | 11,2 / 13,1 / 18,8 | 2,1 / 2,6 / 4,4 | 63 / 60 / 45 % |
| Raum 0,1, eigenes Netz 1,6 | 1,9 / 3,7 / 7,2 min | 9,8 / 10,9 / 16,6 | 2,4 / 3,2 / 4,8 | 38 / 28 / 23 % |
| Raum 0,2, eigenes Netz 1,0 | 1,6 / 2,5 / 4,8 min | 11,7 / 13,0 / 19,0 | 2,3 / 2,4 / 4,3 | 50 / 57 / 48 % |

Das schnelle eigene Netz (×1,6 statt ×1,0) ändert die Dauer kaum. Es macht Verlegungen im eigenen Gebiet billig und stützt damit den Verteidiger.

## 4. Bewertung

- **Struktur:** Routen wirken in die gewünschte Richtung. Weniger Besitzwechsel, mehr Führungswechsel, spätere Entscheidung: Die Partie bleibt länger offen.
- **Freier Raum als Ventil:** Mit Faktor 0,4 bleibt der Flug durch den Raum für nahe Ziele oft konkurrenzfähig. Das Chaos sinkt, verschwindet aber nicht. Erst ab etwa 0,2 sind Routen klar der Normalfall.
- **KI:** Die Stufen beruhen auf Heuristiken ohne Geländeverständnis. Sie bewerten Ziele nach Flugzeit, nicht nach Engpässen, Fronten oder Hinterland. Je teurer der Raum, desto mehr zählt Geografie, und desto stärker verliert Schwer gegen Mittel. Schwer koordiniert über lange, langsame Wege und verliert dabei Ankunftsgenauigkeit. Ohne KI-Anpassung ist nur der Faktor 0,4 tragfähig.
- **Ziel Partiedauer:** Auch mit Routen bleibt Mittel gegen Mittel unter dem Korridor (3–5 / 6–10 / 10–15 Minuten). Bei Faktor 0,1 liegt Groß im Korridor, Mittel knapp darunter. Der Schneeball bleibt: Wer mehr Planeten hat, produziert mehr, und 1:1-Kampf schützt den Verteidiger nicht.

## 5. Empfehlung für Teil 3

1. Routen übernehmen, Raumfaktor 0,2 als Startwert, und die KI um Geografie erweitern: Wert von Engpässen und Frontplaneten, Verstärkung entlang des eigenen Netzes, Koordination über Routen. Erst dann die Leiter neu abstimmen.
2. Einen Verteidigervorteil ergänzen, etwa einen Verteidigungsbonus oder Schilde. Er wirkt direkt auf den Schneeball; Routen allein reichen nicht.
3. Die Partiedauer am Spieltest Mensch gegen Mittel messen. Der Ersatzmaßstab KI gegen KI unterschätzt sie.

## 6. Offene Fragen an den PO

Entschieden am 29.11.2026, siehe `docs/ergebnis-versuch-routen.md`, Abschnitt 4.


1. **Raumfaktor:** Wie fühlt sich der Flug durch den Raum mit ×0,4 an? Zu billig (Chaos bleibt) oder richtig (Ausweg bei Blockade)?
2. **Begegnungen:** Sofortiger 1:1-Kampf an der Begegnungsstelle, oder auch dort ein Gefecht über Zeit wie an Planeten?
3. **Überholen:** Feindliche Flotten in gleicher Richtung auf derselben Route kämpfen derzeit nicht. Soll Einholen ebenfalls einen Kampf auslösen?
4. **Übungskarte:** Als Kette wird sie zum reinen Durchmarsch. Soll sie für Teil 3 eine eigene Routenstruktur bekommen?
5. **Weiteres Vorgehen:** Routen mit Raumfaktor 0,2 und KI-Erweiterung als Kern von Teil 3, und einen Verteidigervorteil gleich mit aufnehmen?
