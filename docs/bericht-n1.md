# Bericht Teil 1: Prototyp v0.1

Stand: 29.11.2026 · Branch `proto-0.1` · Commits `N1.1`, `N1.2` · Teststufe T2 grün (39 Unit-Tests, Build erfolgreich)

## Ergebnis

Die Kernschleife ist spielbar: Produktion bis zur Obergrenze, Senden per Ziehen, Flug, 1:1-Kampf, Eroberung, passiver Gegner, Sieg und Neustart. Alle [Bot]-Kriterien sind durch Tests abgedeckt. Die [Mensch]-Kriterien sind nicht geprüft. Für eines davon gibt es einen messbaren Befund: Die Partie ist mit den gewählten Werten zu kurz (siehe unten).

Start: `npm install`, dann `npm run dev`.

## Umgesetzt

| REQ | Umsetzung | Tests |
| --- | --- | --- |
| N1.01 Karte | `src/data/map-01.json`, Prüfung in `src/sim/map.ts`: genau ein Spieler- und Gegnerplanet, keine Überlappung, Größe 1–3, gültiger Besitzer, Lage innerhalb der Welt, eindeutige IDs | `map.test.ts` |
| N1.02 Produktion | `src/sim/production.ts`. Produktion nur bei Bestand unter der Obergrenze; neutrale Planeten produzieren nicht; eroberte ab der Eroberung | `production.test.ts` |
| N1.03 Senden | `src/input/mouse.ts`. Ziehen von eigenem Planeten, gestrichelte Linie, Zielring; Loslassen auf leerer Fläche bricht ab. Anzahl `max(1, floor(Bestand × 0,5))` | `fleet.test.ts`, `hit-test.test.ts` |
| N1.04 Flug, Kampf | `src/sim/fleet.ts`. Direkter Weg, längste Strecke 6,0 s; Verstärkung auch über die Obergrenze; Übernahme mit Rest; Gleichstand: Verteidiger behält mit 0 | `fleet.test.ts` |
| N1.05 Passiver Gegner | Kein Gegner-Controller. Gegner produziert bis zur Obergrenze; Schalter `enemyProduces` | `step.test.ts`, `production.test.ts` |
| N1.06 Sieg, Neustart | Sieg im Tick, in dem der letzte Planet fällt; Siegbildschirm mit Spieldauer; „Neu starten“ jederzeit oben rechts | `step.test.ts` |
| N1.07 Darstellung | Kreise auf dunklem Grund, Blau/Rot/Grau, Durchmesser nach Größe, Bestand als Zahl, Flotten als Punktschwarm mit Anzahl; Ring zeigt Füllstand, geschlossen = voll | – |

Außerdem `CLAUDE.md` und der CI-Workflow `.github/workflows/ci.yml`, der bei jedem Push testet und baut.

## Nicht umgesetzt

- Deployment auf GitHub Pages. Auf Wunsch des PO zurückgestellt; der Workflow enthält keinen Deploy-Schritt.
- Alles aus Abschnitt 7 der Anforderungen.
- Die [Mensch]-Kriterien sind ungeprüft.

## Gewählte Startwerte (`src/config.ts`, `src/data/map-01.json`)

| Wert | Gewählt | Anforderung |
| --- | --- | --- |
| Takt | 20 Ticks/s | 20 |
| Produktion Größe 1 / 2 / 3 | 0,25 / 0,5 / 0,75 Schiffe/s | 0,5 / 1 / 1,5 (halbiert nach Freigabe) |
| Obergrenze Größe 1 / 2 / 3 | 20 / 40 / 60 | 20 / 40 / 60 |
| Radius Größe 1 / 2 / 3 | 28 / 40 / 54 Welteinheiten | – |
| Sendeanteil | 0,5 | 0,5 |
| Fluggeschwindigkeit | 200 Einheiten/s | längste Strecke ≈ 6 s |
| Gegner produziert | ja | ja |
| Welt | 1600 × 900, skaliert auf das Fenster | – |

| Planet | Position | Größe | Start | Flugzeit ab Heimat |
| --- | --- | --- | --- | --- |
| Heimat (Spieler) | 200 / 450 | 2 | 10 | – |
| Neutral A | 480 / 260 | 1 | 5 | 1,7 s |
| Neutral B | 820 / 700 | 3 | 15 | 3,3 s |
| Gegner | 1400 / 450 | 2 | 20 | 6,0 s |

## Messung der Partiedauer

Ein gescripteter Spieler schickt in festem Takt von jedem eigenen Planeten die Hälfte zum billigsten noch nicht gedeckten Ziel. Ein Bot-Runner ist das nicht: Das Skript war temporär und ist nicht im Repository.

| Raten | Takt 0,5 s | Takt 1 s | Takt 2 s |
| --- | --- | --- | --- |
| halbiert (gewählt) | 58 s | 74 s | 87 s |
| laut Anforderung | 35 s | 41 s | 47 s |

Ein grober Durchlauf im Browser mit echten Mausgesten (Playwright, alle 2 s Senden auf B, dann auf den Gegner) endete nach 1:03.

Meine Schätzung im Plan („halbierte Raten ergeben 2 bis 2,5 Minuten“) war falsch. Ich hatte unterschätzt, wie stark frühe Teilangriffe den Gegner abnutzen: Er produziert nur 0,5 Schiffe/s, und jeder Angriff zieht ihm Bestand 1:1 ab. Auch mit halbierten Raten liegt eine zügige Partie bei 1 bis 1,5 Minuten. Das Ziel von 2 bis 4 Minuten (REQ-N1.06) ist voraussichtlich verfehlt. Ein menschlicher Spieler wird langsamer sein als das Skript; wie viel, zeigt nur der Spieltest.

## Abweichungen und Auslegungen

- **Dokumente:** Sie lagen auf `main` im Wurzelverzeichnis mit „(1)“ im Namen. Auf `proto-0.1` liegen sie jetzt unter `docs/` unter den Namen, die die Dokumente selbst zitieren.
- **Startbestände** stehen in der Karten-JSON, nicht in `config.ts`. Sie hängen am einzelnen Planeten; die Karte gilt als Teil der Konfiguration. Planetenübergreifende Werte stehen in `config.ts`.
- **Füllstandsring** auch beim Gegner, damit sichtbar ist, wann er voll ist. Neutrale Planeten haben keinen Ring, da sie nicht produzieren.
- **Klicktoleranz** von 16 Welteinheiten steht in `src/input/mouse.ts`, nicht in der Konfiguration. Sie ist ein Bedienwert, kein Spielwert.
- **Nach dem Sieg** friert die Simulation ein; Flotten im Flug bleiben stehen.
- **Planetennamen** bleiben nach der Eroberung bestehen („Neutral A“ erscheint dann blau).

## Offene Fragen an den PO

1. **Partiedauer:** Welchen Hebel wollen Sie ziehen? Optionen, jeweils über die Konfiguration oder die Karte:
   - Raten weiter senken, etwa auf ein Viertel der Ursprungswerte. Das verlängert vor allem den Aufbau.
   - Gegner stärker: Startbestand 40 statt 20 oder eine höhere Obergrenze. Damit wird der Endkampf länger.
   - Flotten langsamer oder Karte größer. Das verlängert vor allem die Wartezeit, nicht die Entscheidungen.
   - Meine Empfehlung: erst ein eigener Spieltest mit den jetzigen Werten. Liegt die Partie dort auch unter 2 Minuten, Gegner-Startbestand auf 40 erhöhen. Das betrifft nur einen Wert und schafft eine echte Aufbauphase vor dem Endkampf.
2. **Eröffnungsfalle:** Wer zu Beginn die Hälfte von 10 Schiffen auf Neutral A (5) schickt, erzielt Gleichstand und erobert nichts. Ist das gewollt, oder soll A mit 4 starten?
3. **Planetennamen:** Sollen eroberte Planeten ihren Namen behalten, oder sollen die Namen neutral sein (etwa Sternnamen statt „Neutral A“)?
4. **Übernahme nach `main`:** Wann soll `proto-0.1` nach `main` übernommen werden, und soll dann der Pages-Deploy ergänzt werden? Dafür müssten Sie Pages einmalig auf „GitHub Actions“ stellen.
