# Versuch: Cluster-Karten

Stand: 30.11.2026 · Branch `versuch-cluster`, abgezweigt von `main` (Stand v0.3) · Anlass: Spieltest-Eindruck des PO („Karten sind eng; ich stelle mir Cluster und ein paar längere Raumrouten vor“) · Entscheidung E21 · Kein Inkrement von Teil 3

## 1. Ergebnis

Clusterkarten geben Mittel und Groß eine erkennbare Struktur. Es gibt Gruppen von Planeten mit dichtem Netz und wenige Verbindungen dazwischen. Der stärkste Engpass einer Karte trägt jetzt etwa die Hälfte aller kürzesten Wege statt ein Viertel bis ein Drittel. Die KI-Leiter erfüllt alle Zielwerte ohne neue Abstimmung. Auf großen Karten enden jetzt alle Partien Mittel gegen Mittel in 20 Minuten (vorher 93 %), die Führung wechselt häufiger, und die Entscheidung fällt etwas später. Dafür werden große Partien kürzer, und der Flug durch den freien Raum nimmt zu.

## 2. Umsetzung

- Nur Mittel und Groß (Entscheidung E21); kleine Karten bleiben unverändert.
- Je Seite ein **Heimatcluster**: Startplanet nahe der Clustermitte plus 2–3 (Mittel) bzw. 3–4 (Groß) Planeten im Umkreis. Dazu je Seite 1 (Mittel) bzw. 2 (Groß) **neutrale Cluster** mit den übrigen Planeten. In der Mitte ein **Zentrumscluster**: großer Mittelplanet plus 1 (Mittel) bzw. 2 (Groß) Planeten je Seite.
- Clustermittelpunkte halten 350 (Mittel) bzw. 400 (Groß) Welteinheiten Abstand, Planeten liegen höchstens 155 bzw. 170 Einheiten von ihrer Clustermitte. Planetenzahl, Symmetrie, Startabstand, Expansionsregel und Mindestabstände bleiben wie bisher; die Prüfungen sind unverändert.
- **Routen:** innerhalb eines Clusters der Gabriel-Graph; zwischen benachbarten Clustern (Gabriel-Graph der Clustermittelpunkte) genau eine Route zwischen den beiden nächstgelegenen Planeten.
- Code: `src/gen/clusters.ts`; Werte in `config.mapGen.sizes.m/l.clusters`. Der Generator nutzt dieselbe Platzierungsprüfung wie bisher (`makePlacer` in `src/gen/place.ts`).
- Tests: Alle bestehenden Tests gelten unverändert und laufen grün (145), darunter 1.000 gültige Karten je Größe, Symmetrie und Zusammenhang des Netzes auf 200 Karten je Größe, große Karte unter 50 ms.

## 3. Messung

Kartengeometrie (200 Karten je Größe, Flugzeit bei normalem Routentempo):

| Kennzahl | Mittel vorher | Mittel Cluster | Groß vorher | Groß Cluster |
| --- | --- | --- | --- | --- |
| Routen je Karte | 29,9 | 23,8 | 60,5 | 48,8 |
| Routen je Planet | 3,3 | 2,7 | 3,7 | 3,0 |
| Routenlänge Median | 1,4 s | 1,1 s | 1,4 s | 1,1 s |
| Routenlänge 90. Perzentil | 2,2 s | 2,2 s | 2,2 s | 1,8 s |
| Routen über 2 s | 16 % | 13 % | 16 % | 8 % |
| Stärkster Engpass je Karte (Median) | 0,32 | 0,53 | 0,25 | 0,52 |

KI-Leiter bei Raumfaktor 0,2 (`docs/sim/versuch-cluster/`; Vergleich `docs/sim/n3-nachher/raum-0.2/`):

| Ziel | Mittel vorher | Mittel Cluster | Groß vorher | Groß Cluster | Zielwert |
| --- | --- | --- | --- | --- | --- |
| Schwer – Leicht | 97 % | 99 % | 100 % | 100 % | ≥ 80 % |
| Mittel – Leicht | 100 % | 100 % | 100 % | 100 % | ≥ 65 % |
| Schwer – Mittel | 82 % | 68 % | 92 % | 90 % | ≥ 60 % |
| M – M: Ende in 20 min | 100 % | 100 % | 93 % | 100 % | ≥ 90 % |
| M – M: Startplatz 1 | 47 % | 50 % | 46 % | 48 % | 40–60 % |
| M – M: Median Dauer | 4,4 min | 4,8 min | 11,1 min | 8,5 min | ≥ 1,8 / 2,7 min |
| M – M: 90. Perzentil | 6,8 min | 7,0 min | 18,6 min | 13,0 min | Beobachtung |
| M – M: Führungswechsel | 3,6 | 3,8 | 3,8 | 4,1 | Beobachtung |
| M – M: Entscheidung bei | 45 % | 42 % | 22 % | 26 % | Beobachtung |
| M – M: Sendungen durch den Raum | 15 % | 17 % | 10 % | 15 % | Beobachtung |
| Schwer – Leicht: Raum Schwer / Leicht | 17 / 41 % | 18 / 50 % | 11 / 44 % | 15 / 52 % | Schwer unter Leicht |

Kleine Karten sind unverändert; ihre Werte sind identisch. Die Spalte „Schiffe an der Gegnergrenze“ im neuen Bericht ist nach E17 eng gemessen und deshalb nicht mit dem älteren Bericht vergleichbar.

## 4. Bewertung

- **Struktur:** Das Ziel ist erreicht. Weniger und kürzere Routen innerhalb der Cluster, deutlich stärkere Engpässe. Die Festung aus Teil 4 hat damit einen natürlichen Ort.
- **Lange Routen:** Die Verbindungen zwischen Clustern führen über die jeweils nächstgelegenen Planeten. Sie sind deshalb länger als die Routen im Cluster, aber selten extrem lang: Nur 8 bis 13 % der Routen dauern über 2 s. Für deutlich längere Raumrouten müssten die Cluster weiter auseinander liegen. Auf der festen Weltgröße geht das nur mit kleineren Clustern oder weniger Planeten.
- **Partiedauer:** Auf Groß kürzer (Median 8,5 statt 11,1 min), aber gleichmäßiger: Das 90. Perzentil sinkt von 18,6 auf 13,0 Minuten, keine Partie läuft mehr über 20 Minuten. Mit wenigen Übergängen zwischen Clustern brechen Fronten seltener ein, und die Entscheidung fällt etwas später (26 statt 22 %).
- **Freier Raum:** wird häufiger genutzt, weil manche Cluster über den Raum schneller erreichbar sind als über die Clusterverbindungen. Die KI-Stufen bleiben geordnet: Schwer meidet den Raum weiterhin deutlich stärker als Leicht.
- **Schwer gegen Mittel auf Mittel:** sinkt von 82 auf 68 %, bleibt aber über dem Ziel. Die Engpassbewertung von Schwer ist auf das alte Netz abgestimmt; eine Feinabstimmung auf Clusterkarten wäre möglich.

## 5. Offene Punkte

Entscheidungen des PO vom 30.11.2026:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E23 | Clusterkarten als Standard für Mittel und Groß | Offen bis zum eigenen Spieltest des PO auf der Cluster-Seite (privates Claude-Artefakt „Knotenspiel Cluster“, https://claude.ai/artifact/XiKkgda6jL5Q4g8JKHUzxj) |
| E24 | Längere Brücken zwischen Clustern | So lassen; nach dem Spieltest neu bewerten |
| E25 | Raumfaktor auf Clusterkarten | 0,2 bleibt |
