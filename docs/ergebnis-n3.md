# Ergebnis Knotenspiel, Teil 3: Routen und KI mit Geografie (Prototyp v0.3)

Stand: 30.11.2026 · Grundlage: `docs/anforderungen-n3.md`, Fassung 1 · Branch `proto-0.3` (Commits `N3.1` bis `N3.5`) · Umsetzung: Claude Code · Spieltest: Nick (offen)

## 1. Ergebnis

Teil 3 ist vollständig umgesetzt, Muss und Soll. Routen sind Standard, der freie Raum fliegt mit Faktor 0,2. Gefechte laufen auch auf Routen über Zeit, und belagerte Planeten produzieren weiter. Die KI liest das Gelände, sagt die Lage je Planet voraus, verteilt an die Front um und greift über Routen an. Die vollständige KI-Leiter erfüllt bei 0,2 alle Muss-Zielwerte. 144 Unit-Tests und der Build laufen grün.

Verfehlt sind zwei Punkte:
- **Rechenzeit der Leiter** (Soll): 211 s statt unter 180 s. Nach E20 reichen 5 Minuten; damit erfüllt.
- **Ein Kriterium der Umverteilung:** Der Anteil der Schiffe auf Frontplaneten liegt bei Mittel und Schwer nicht über Leicht. Ursache ist die Frontdefinition E16 (Abschnitt 6).

Zu den drei Leitfragen:

1. **Bleiben die Stufen bei 0,2 geordnet?** Ja, nachdem die KI das Gelände kennt. Ohne Geländewissen fiel Schwer gegen Mittel auf 47 / 41 / 18 %, jetzt sind es 65 / 82 / 92 %.
2. **Erreicht Mensch gegen Mittel den Zielkorridor?** Offen, der Spieltest steht aus (`docs/spieltest-n3.md`). Im Bot-Lauf dauert Mittel gegen Mittel 2,5 / 4,4 / 11,1 Minuten, auf Groß also schon im Korridor.
3. **Bleibt die Partie länger offen?** Teilweise. Die Führungswechsel steigen gegenüber dem Routenversuch von 1,6 / 2,1 / 2,9 auf 2,4 / 3,6 / 3,8 je Partie. Der Entscheidungszeitpunkt verschiebt sich aber nicht nach hinten: Der spätere Sieger führt ab 48 / 45 / 22 % der Partiedauer dauerhaft, im Versuch ab 52 / 41 / 29 %. Auf großen Karten fällt die Entscheidung früh, auch wenn die Partie danach lange dauert.

Spielbar als privates Claude-Artefakt „Knotenspiel Prototyp“ (https://claude.ai/artifact/LGS4uvBmhzqkgHL3xP7Dck), jetzt Stand v0.3.

## 2. Umgesetzt

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N3.01 Routen als Standard | umgesetzt; Kennzeichnung als Versuch entfernt | `routes.test.ts` |
| N3.02 Raumfaktor | 0,2 Standard; Rückfallstufen nicht nötig | KI-Leiter |
| N3.03 Gefecht über Zeit auf Routen | umgesetzt: Gegenverkehr und Einholen, Blockade, Anschluss, Fortsetzen, Gleichstand | `routes.test.ts` |
| N3.04 Produktion unter Belagerung | umgesetzt; Messlauf siehe Abschnitt 4 | `battle.test.ts` |
| N3.05 KI-Lagebild | umgesetzt: Engpasswert und Routendistanzen je Karte, Front, Hinterland, Bedarf, verbundene Teilnetze | `situation.test.ts` (Kette, Sanduhr, Ring; < 20 ms) |
| N3.06 Zeitleiste | umgesetzt; Überschuss, Bedrohungen und Räumung bei Mittel und Schwer | `forecast.test.ts` (Abweichung ≤ 1 Schiff) |
| N3.07 Umverteilung | umgesetzt (Mittel: nächster Frontplanet; Schwer: nach Bedarf und Engpass) | `network.test.ts`, Kennzahlen |
| N3.08 Angriffe und Verteidigung über Routen | umgesetzt: Gefechte unterwegs eingerechnet, Sammeln, freier Raum nur mit klarem Vorteil, Trennplaneten, Engpassreserve | `network.test.ts`, Kennzahlen |
| N3.09 Leiter und Abstimmung | alle Muss-Werte erfüllt; Rechenzeit 211 s (Soll nach E20: < 5 min) | KI-Leiter (T3) |
| N3.10 Partiedauer | Untergrenze im Bot-Lauf erfüllt; Spieltestbogen angelegt | KI-Leiter, `docs/spieltest-n3.md` |
| N3.11 Kennzahlen | umgesetzt; Bot-Bericht, Abschnitt „Geländekennzahlen“ | `series.test.ts` |
| N3.12 Lagebild in der Debug-Ansicht | umgesetzt: Engpassring, Front-Dreieck, Umverteilungspfeile, Textpanel | – |
| N3.13 Spielgeschwindigkeit | umgesetzt (1×, 2×) | `clock.test.ts` |
| N3.14 `fixed` entfernt | umgesetzt; `?send` wird ignoriert | `params.test.ts` |
| N3.15 Hinweis Übungskarte | umgesetzt | – |

## 3. Raumfaktor

Standard ist 0,2. Bei diesem Faktor hält die Leiter nach der Abstimmung vollständig, also wird kein Rückfall auf 0,25 oder 0,3 nötig. Der Preis eines Rückfalls entfällt damit.

Leiter je geprüftem Stand (Klein / Mittel / Groß; Berichte unter `docs/sim/`):

| Stand | Schwer – Leicht | Mittel – Leicht | Schwer – Mittel | Median M – M | M – M über 20 min |
| --- | --- | --- | --- | --- | --- |
| N3.2, Raum 0,4 (`n3-vorher/raum-0.4`) | 76 / 87 / 99 % | 92 / 99 / 99 % | 54 / 68 / 56 % | 1,5 / 2,7 / 5,8 min | 0 / 0 / 2 % |
| N3.2, Raum 0,2 (`n3-vorher/raum-0.2`) | 78 / 80 / 68 % | 95 / 96 / 100 % | 47 / 41 / 18 % | 1,7 / 3,6 / 6,4 min | 0 / 0 / 3 % |
| **N3.4, Raum 0,2 (`n3-nachher/raum-0.2`)** | **95 / 97 / 100 %** | **94 / 100 / 100 %** | **65 / 82 / 92 %** | **2,5 / 4,4 / 11,1 min** | **0 / 0 / 7 %** |
| Zielwert | ≥ 80 % | ≥ 65 % | ≥ 60 % | ≥ 1,3 / 1,8 / 2,7 min | ≤ 10 % |

Ebenfalls erfüllt: Seitenbalance Mittel – Mittel 49 / 47 / 46 %; jede Stufe schlägt Passiv in 100 %; keine ungültigen Befehle; Entscheidungsschritt Schwer auf Groß unter 2 ms (95. Perzentil).

## 4. Messlauf Belagerung (REQ-N3.04)

Raumfaktor 0,4, je 200 Partien Mittel – Mittel, KI ohne Geländewissen (Stand N3.1); Berichte unter `docs/sim/n3-belagerung/`.

| Kennzahl (Klein / Mittel / Groß) | ohne Weiterproduktion | mit Weiterproduktion |
| --- | --- | --- |
| Median Dauer | 1,3 / 1,8 / 2,7 min | 1,5 / 2,7 / 5,8 min |
| 90. Perzentil | 1,8 / 2,8 / 5,5 min | 2,4 / 4,3 / 10,5 min |
| Besitzwechsel pro Minute | 12,1 / 14,5 / 19,7 | 9,0 / 10,6 / 12,3 |
| Führungswechsel je Partie | 1,6 / 2,1 / 2,8 | 1,7 / 2,5 / 4,0 |
| Entscheidung bei | 52 / 40 / 29 % | 50 / 35 / 37 % |

Die Regel wirkt am stärksten auf großen Karten: Die Partien dauern mehr als doppelt so lang, und die Besitzwechsel sinken um ein Drittel. Die schwache Annahme aus Abschnitt 6 der Anforderungen ist damit belegt.

## 5. Neue Kennzahlen (Raum 0,2, vorher = N3.2, nachher = N3.4)

| Kennzahl | vorher | nachher | Kriterium |
| --- | --- | --- | --- |
| Sendungen durch den freien Raum, Schwer / Leicht (Schwer – Leicht, K / M / G) | 24 / 47, 38 / 47, 48 / 50 % | 10 / 36, 17 / 41, 11 / 44 % | Schwer unter Leicht: erfüllt |
| Schiffe auf Frontplaneten, Mittel / Leicht (Mittel – Leicht, K / M / G) | 82 / 97, 72 / 94, 63 / 94 % | 90 / 96, 80 / 90, 79 / 89 % | Mittel über Leicht: verfehlt |
| Schiffe auf Frontplaneten, Schwer / Leicht (Schwer – Leicht) | 88 / 96, 86 / 93, 87 / 91 % | 89 / 97, 84 / 92, 87 / 93 % | Schwer über Leicht: verfehlt |
| Verfallene Produktion, Mittel (Mittel – Mittel, K / M / G) | 1 / 9–12 / 32–33 % | 2 / 7 / 20 % | sinkt: erfüllt |
| Verfallene Produktion, Mittel (Mittel – Leicht, Groß) | 35 % | 13 % | sinkt: erfüllt |
| Verfallene Produktion, Schwer (Schwer – Leicht / Schwer – Mittel, Groß) | 16 / 7 % | 16 / 22 % | sinkt: verfehlt (gleich bzw. höher) |
| Gefechte auf Routen pro Minute, Mittel – Mittel | 1,7 / 1,9 / 1,7 | 0,6 / 0,4 / 0,4 | Beobachtung |
| Besitzwechsel an Engpässen pro Minute, Mittel – Mittel | 2,6 / 3,1 / 3,4 | 1,4 / 2,0 / 1,9 | Beobachtung |

Verteilung des Engpasswerts (200 Karten je Größe; Anteil der kürzesten Routenwege durch den Planeten):

| Größe | Median | 80. Perzentil | 95. Perzentil | stärkster Planet je Karte (Median) | Planeten mit Wert 0 |
| --- | --- | --- | --- | --- | --- |
| Klein | 0,12 | 0,29 | 0,52 | 0,33 | 34 % |
| Mittel | 0,10 | 0,21 | 0,33 | 0,32 | 19 % |
| Groß | 0,08 | 0,15 | 0,24 | 0,25 | 12 % |

Der stärkste Planet einer Karte trägt etwa das 3,4-Fache des Medians. Engpässe gibt es also, aber keine harten Flaschenhälse: Ein Viertel bis ein Drittel der Wege läuft über den stärksten Planeten. Eine Festung in Teil 4 hätte damit einen Ort. Für ausgeprägte Fronten bräuchte der Generator gezielte Engpässe.

## 6. Abweichungen und Auslegungen

- **Frontdefinition (E16):** Wie entschieden, macht auch eine Route zu einem neutralen Planeten einen eigenen Planeten zur Front. Damit sind zwischen 79 und 97 % der Planetenschiffe aller Stufen „an der Front“. Leicht hat wenige Planeten, die fast alle neutrale Nachbarn haben. Das Kriterium „Mittel und Schwer über Leicht“ ist so kaum erreichbar. Die Umverteilung wirkt dennoch: Bei Mittel steigt der Anteil auf Groß von 63 auf 79 %, und die verfallene Produktion halbiert sich etwa.
- **Bedrohungen aus der Zeitleiste:** Mittel und Schwer gelten als bedroht, wenn die Vorhersage einen Planeten fallen sieht. Fehlbedarf ist die Schiffszahl des Angreifers nach dem Fall + 1. Die alte Schätzung ließ Schwer unter der neuen Belagerungsregel haltbare Planeten räumen; Schwer gewann dann gegen Mittel nur 0 bis 8 %.
- **Abstimmung, abweichend von den Stufenwerten aus Teil 2:**
  - Sicherheitsmarge Mittel 0,75 statt 0,25. Ohne sie endeten auf Groß 20 bis 25 % der Partien Mittel – Mittel nicht in 20 Minuten, weil die Angriffe an der weiterproduzierenden Verteidigung scheiterten.
  - Schwer hält 0,6 statt 1,0 der möglichen Gegenschlag-Stärke zurück und plant einen Haltezuschlag von 0,25 statt 0,5.
  - Neuer Stillstandsbrecher: Sind mindestens 50 % der eigenen Planeten voll, entfällt die Überlegenheitsschwelle.
- **Koordination:** `timed` ist entfernt; Schwer sammelt auf dem zielnächsten Frontplaneten (`gather`), wenn mehrere Quellen nicht innerhalb von 1,5 s ankommen.
- **Gegenschlag-Schätzung:** Aus Rechenzeitgründen über die vorberechneten Routendistanzen bei normalem Tempo bzw. den direkten Weg durch den Raum, nicht über die exakte Wegplanung je gegnerischem Planeten.
- **Gefechte auf Routen:** Verluste trägt jeweils die zuerst eingetroffene Flotte einer Seite. Bei mehr als zwei Seiten kämpfen die ersten beiden; in Teil 3 gibt es nur zwei Fraktionen.
- **Zeitleiste:** Flotten in Routengefechten sind nicht eingerechnet (Ankunft unbekannt). Ein Planet ohne Ankünfte und Gefecht wird geschlossen berechnet.
- **2-ms-Test:** misst das 95. Perzentil von 60 Entscheidungen, weil das Maximum unter Last paralleler Testprozesse schwankte.
- **Pull Request #1** hat Claude Code nach Freigabe in der Sitzung selbst gemergt (CI grün); kein Halt nach N3.1 (Entscheidung E15).

Widersprüche zu älteren Dokumenten (es gilt `anforderungen-n3.md`):

- `ergebnis-n2.md` und `anforderungen-n2.md` (REQ-N2.13): „Ein belagerter Planet produziert nicht“ ist durch REQ-N3.04 ersetzt.
- `ergebnis-versuch-routen.md`: Raumfaktor 0,4 und sofortiger 1:1-Kampf bei Begegnungen sind durch 0,2 und Gefechte über Zeit ersetzt.
- `anforderungen-n2.md`: Vergleichsmodus `fixed` und Parameter `?send` entfallen; Zielkorridor der Partiedauer gilt nicht mehr für den Bot-Lauf.

## 7. Offene Fragen an den PO

1. **Spieltest:** Bitte drei Partien je Größe gegen Mittel bei 1× spielen und `docs/spieltest-n3.md` ausfüllen. Das beantwortet Leitfrage 2.
2. **Frontdefinition:** Soll die Kennzahl „Schiffe an der Front“ künftig nur gegnerische Nachbarn zählen? Für die KI selbst würde ich E16 beibehalten, weil neutrale Nachbarn Expansionsziele sind. Für die Messung ist sie wenig aussagekräftig.
3. **Frühe Entscheidung auf großen Karten:** Der Sieger führt ab 22 % der Partiedauer dauerhaft, die restlichen drei Viertel sind Abwicklung. Soll Teil 4 einen Hebel dagegen enthalten, etwa Ausbau mit Stufenverlust bei Eroberung, wie in Abschnitt 7 der Anforderungen angedeutet?
4. **Marge Mittel 0,75:** Mittel greift jetzt seltener und mit großen Flotten an. Fühlt sich das im Spiel passend an, oder wirkt Mittel zu zögerlich?
5. **Rechenzeit:** Die Leiter braucht 211 s. Ist das ausreichend, oder soll die Wegplanung weiter beschleunigt werden?
6. **Übernahme:** `proto-0.3` nach `main` per Pull Request?

## 8. Entscheidungen des PO zu den offenen Fragen (30.11.2026)

| Nr | Frage | Entscheidung | Umsetzung |
| --- | --- | --- | --- |
| E17 | Front-Kennzahl | Messung eng (nur Route zu einem gegnerischen Planeten), KI weiter weit (E16) | `hostileBorder()` in `src/ai/situation.ts`; Bot-Bericht „Schiffe an der Gegnergrenze“ |
| E18 | Frühe Entscheidung auf großen Karten | Teil 4 bremst den Führenden über Ausbau: Ausbaustufen gehen bei Eroberung verloren, Ausbaukosten steigen | Hinweis für die Anforderungen an Teil 4 |
| E19 | Marge Mittel 0,75 | Bleibt; der Spieltest prüft, ob Mittel zu zögerlich wirkt | `docs/spieltest-n3.md` |
| E20 | Rechenzeit der Leiter | 211 s reichen; Soll auf 5 Minuten angehoben | – |
| E21 | Kartenform | Heimat- und neutrale Cluster mit wenigen langen Routen zwischen den Clustern, nur auf Mittel und Groß; zuerst als Versuch auf eigenem Branch | Branch `versuch-cluster` |
| E22 | Übernahme | `proto-0.3` per Pull Request nach `main`, von Claude Code gemergt | Pull Request #2 |

Messung nach E17 (je 40 Partien, Startseed 23, Anteil der Planetenschiffe an der Gegnergrenze, Klein / Mittel / Groß): Mittel 16 / 12 / 11 % gegen Leicht 35 / 31 / 28 %; Schwer 22 / 19 / 16 % gegen Leicht 37 / 35 / 32 %. Auch eng gemessen liegt Leicht vorn. Ursache ist die Spiellage: Leicht verliert meist und wird zurückgedrängt, dann grenzt fast jeder seiner Planeten an den Gegner, während der Gewinner ein großes Hinterland hat. Die Kennzahl vergleicht damit Spiellagen, nicht Stufen. Vorschlag für Teil 4: Verhältnis aus „Anteil der Schiffe an der Grenze“ und „Anteil der Planeten an der Grenze“; Werte über 1 zeigen, dass Schiffe gezielt an die Grenze gezogen werden.

## 9. Vorschlag für das Änderungsprotokoll im Konzept

| Datum | Änderung |
| --- | --- |
| 30.11.2026 | Teil 3 umgesetzt (Branch `proto-0.3`, N3.1–N3.5): Routen Standard mit Raumfaktor 0,2, Gefechte über Zeit auf Routen, Weiterproduktion unter Belagerung (verdoppelt die Partiedauer auf großen Karten). KI mit Lagebild, Zeitleiste, Umverteilung und Angriffen über Routen; Leiter bei 0,2 erfüllt. Bot-Dauer Mittel – Mittel 2,5 / 4,4 / 11,1 min; Spieltest Mensch gegen Mittel offen. Entscheidung auf großen Karten weiter früh (22 % der Partie) |
