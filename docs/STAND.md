# Stand Knotenspiel

Branch `proto-0.5` · letztes Inkrement: **N5.5** · T2 grün, T3 in N5.4 (222 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n5.md` (Fassung 1, mit E61/E62). Ergebnis: `docs/ergebnis-n5.md` (PO-Entscheidungen E63–E66). Spieltest: `docs/spieltest-n5.md` (offen). Teil 1–4 sind in `main` (Pull Requests #1–#4). Ausgangsstand für Teil 5: Leiter `docs/sim/n4/`.

## Inkremente Teil 5

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N5.1 | fertig | Typen, Stufen, Kosten, Festung (Kampfkraft, Turm), Relais, Hauptplanet, Eroberung, vorgegebene Typen, Kennzahlen; KI-Übergangsregel; Bot-Runner-Optionen |
| N5.2 | fertig | Bedienung und Anzeige |
| N5.3 | fertig | KI mit Typen, Debug |
| N5.4 | fertig | Leiter (T3), Messläufe, Spieltestbogen, Abstimmung |
| N5.5 | fertig | Tall-Profil, Hinweis auf der Übungskarte |

## Anforderungen Teil 5

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N5.01 Typen, Stufen, Wirtschaft | umgesetzt (`rateOf`, `capOf`, `config.types`) | `upgrade.test.ts` |
| N5.02 Typwahl und Typwechsel | umgesetzt (`orderUpgrade`, Bauarten `type`, `level`, `change`, `capital-level`, `relocate`) | `upgrade.test.ts` |
| N5.03 Kosten und Aufschlag je Planet | umgesetzt (`escalationOf`) | `upgrade.test.ts` |
| N5.04 Festung: Kampfkraft | umgesetzt (`defenderStrength` in `siegeTick`, Übertrag `battle.carry`) | `fortress.test.ts` |
| N5.05 Festung: Turm | umgesetzt (`src/sim/tower.ts`) | `fortress.test.ts` |
| N5.06 Relais und Grundtempo | umgesetzt (`boostedRoutes`, `legSpeed`, `planFrom`; eigenes Netz ×1,5) | `relay.test.ts` |
| N5.07 Hauptplanet | umgesetzt | `upgrade.test.ts` |
| N5.08 Eroberung | umgesetzt (`captureLoss`, Ereignis `type-capture`) | `upgrade.test.ts` |
| N5.09 Vorgegebene Typen | umgesetzt (`src/gen/presets.ts`, Symmetrieprüfung in `src/gen/rules.ts`) | `gen.test.ts` |
| N5.10 Kennzahlen | umgesetzt (Bot-Bericht „Typkennzahlen“, „Hauptplanet und vorgegebene Typen“) | `upgrade-stats.test.ts` |
| N5.11 Bedienung | umgesetzt (Baumenü, Untermenü Typwechsel, „Hauptplanet hierher“, Wirkungssatz) | `upgrade-buttons.test.ts`, `effect-text.test.ts` |
| N5.12 Anzeige | umgesetzt (Typplakette, Stufenpunkte, Turmradius, Turmstrahl, hellere Relaisrouten) | Browser-Prüfung |
| N5.13 KI: Typwahl, Ausbau, Wechsel | umgesetzt (`src/ai/type-choice.ts`) | `type-choice.test.ts`; Typmix in der Leiter |
| N5.14 KI: Hauptplanet | umgesetzt (`src/ai/capital-plan.ts`) | `type-choice.test.ts`, `upgrade-plan.test.ts` |
| N5.15 KI: Angriff und Verteidigung | umgesetzt (`targetNeed`, `towerLoss`, Zielwert, Reserve, Zeitleiste mit Turm) | `type-choice.test.ts` |
| N5.20 Debug | umgesetzt (Bauplan mit Typbewertung, Hauptplanet, Türme auf Angriffswegen) | Browser-Prüfung |
| N5.16 Leiter | teilweise erfüllt (siehe unten) | `docs/sim/n5/` |
| N5.17 Messläufe | erfüllt | `docs/sim/n5-aufschlag/`, `-festung/`, `-grundtempo/` |
| N5.18 Partiedauer und Spieltest | Bot-Werte erfüllt; Spieltest offen | Leiter, `docs/spieltest-n5.md` |
| N5.19 Tall-Profil | umgesetzt (`--profile tall`, `--tall-probe`) | `type-choice.test.ts`, `docs/sim/n5-tall/` |
| N5.21 Hinweis | umgesetzt (Hinweistext, vorgegebene Festung auf Neutral B) | Browser-Prüfung |

## Umsetzungsdetails N5.1

- Datenmodell: `Planet.type` (`none`, `shipyard`, `fortress`, `relay`, `capital`) und `level`; die Hauptstadt aus Teil 4 (`capital`, `capitalChoice`) entfällt. Startplaneten sind Hauptplaneten auf Stufe 0. `GameState.relocation` (Verlegung offen/verbraucht), `flown` (Flugstrecke, davon mit Relais), `version` (steigt bei Eroberung und Bauende).
- Bau: Typwahl und Stufe 3 s, Typwechsel und Verlegung/Neuwahl 6 s. Während eines Baus wirkt der alte Typ. Verlegung: Der alte Hauptplanet wird mit dem Bauende ein Planet ohne Typ. Ist er inzwischen verloren, zählt der Bau als Neuwahl und verbraucht die Verlegung nicht. Neuwahl nur ohne Hauptplanet; nur ein Hauptplaneten-Bau zur Zeit.
- Kosten: `cost` [10, 20], `capitalCost` [10, 20, 30], Verlegung 20, Neuwahl 40, jeweils × Größe × (1 + 5 % je gehaltenem Planeten über den ersten), aufgerundet.
- Festung: Je Austausch verliert der Verteidiger ein Schiff, der Angreifer `strength` Schiffe; der Bruchteil wird in `battle.carry` übertragen (1,5 → 1, 2, 1, 2 …). Die Zeitleiste nutzt dieselbe Funktion.
- Turm: nach der Bewegung, vor den Gefechten. Ziele sind Flotten (im Flug, im freien Raum, in Routengefechten) und Angreifer belagerter Planeten im Radius; die kleinste, bei Gleichstand die nächste. Ohne Ziel hält ein Turm höchstens einen Schuss bereit.
- Relais: beschleunigte Routen werden je `state.version` neu bestimmt (Breitensuche über alle Routen, nur Routen mit beiden Enden beim Besitzer). Wegplanung (`planFrom`) und Flugzeiten (`legSpeed`) rechnen sie ein.
- Generator: Anzahl = 20 % der Planeten ohne Startplaneten, gerundet; bei ungerader Zahl wird der Mittelplanet eine Festung, sonst Paare. Mischung je Seite nach größtem Rest (Gleichstand: Festung, Relais, Werft). Festung nach Engpasswert, Relais an Clusterverbindungen (Klein: höchster Grad), Werft im neutralen Cluster (größter Planet). Ohne geeigneten Planeten verwirft der Generator den Entwurf und versucht einen neuen.
- Messwerte über 200 Karten je Größe: Anteil vorgegebener Typen Mittel 18–20 %, Groß 19–21 %, Klein 25–33 % (Mindestens ein Typ je Seite bei 6–8 Planeten ohne Startplaneten; Widerspruch zur Spanne 15–25 %, im Ergebnis vermerkt). Festungen im Median auf dem höchsten Engpasswert. Große Karte höchstens 4 ms.
- KI-Übergangsregel: Jeder Ausbau ist eine Werft (Typwahl, dann Stufe); eroberte Typen werden weiter ausgebaut. Der Hauptplanet wird ab `capitalEarliest` vorrangig ausgebaut. Ohne Hauptplanet wählt die KI einen neuen wie in Teil 4 (Neuwahl).
- Baumenü (Logik für N5.11 bereits vollständig): Planet ohne Typ → drei Typen; typisierter Planet → nächste Stufe und „Typ wechseln“ (Untermenü); Hauptplanet → nächste Stufe; „Hauptplanet hierher“, solange Verlegung oder Neuwahl offen ist. Zeichen: Zahnrad, Schild, Antenne, Krone.
- Bot-Runner: `--types-only shipyard b`, `--escalation-per-planet`, `--no-tower`, `--no-strength`, `--own-factor`. Entfallen: `--escalation`, `--level-loss`, `--capital-loss`.

## Umsetzungsdetails N5.2

- Baumenü wie in N4.6 per Klick; Schaltflächen auf einem Bogen über dem Planeten. „⇄“ öffnet das Untermenü mit den zwei anderen Typen; ein Klick daneben oder auf den Planeten schließt das Menü.
- Wirkungssatz beim Überfahren einer Schaltfläche (`src/ui/effect-text.ts`), in einem Kasten über der Schaltfläche, z. B. „Festung St. 1: Verteidiger kämpfen ×1,25, Turm 0,5 Schiffe/s im Radius 100“.
- Typzeichen als goldene Plakette oben links am Planetenrand (Zahnrad, Schild, Antenne, Krone), für alle Fraktionen und für vorgegebene neutrale Typen; Stufen als Punkte über dem Planeten.
- Turmradius jeder Festung als gestrichelter Kreis in der Besitzerfarbe (neutral grau); Treffer als kurzer Strahl (200 ms) aus dem Ereignis `tower-hit`.
- Vom Relais beschleunigte eigene Routen: doppelt so dick und fast deckend in der Besitzerfarbe.

## Umsetzungsdetails N5.3

- Typwahl (`src/ai/type-choice.ts`): Leicht zieht 60/20/20 % (Werft/Festung/Relais). Mittel: Werft im Hinterland, Relais auf einem Hinterlandplaneten mit mindestens drei eigenen Routen ohne eigenes Relais im Umkreis von zwei Knoten, Festung auf Engpässen **an der Gegnergrenze** (Abweichung: die weite Front E16 schließt Planeten an Neutralen ein; Festungen dort kosteten Mittel gegen „nur Werften“ 38–47 % statt 53–55 %). Schwer bewertet je Typ in Schiffen über die Restspielzeit: Produktionsgewinn; Festung zusätzlich Angriffsdrohung × Engpass × (Kampfkraft − 1 + Turmrate) je Minute × 0,3; Relais zusätzlich eingesparte Flugzeit × Produktion der Planeten in Reichweite je Minute × 3.
- Typwechsel: Mittel macht eine Festung nach 60 s im Hinterland zur Werft; Schwer wechselt, wenn ein anderer Typ mindestens 50 % mehr wert ist.
- Hauptplanet (`src/ai/capital-plan.ts`): Stufen ab 60/20/0 s; Mittel mit Vorrang vor anderen Bauten und Ansparen, sobald der Hauptplanet im Hinterland liegt (Ansparen auf dem Startplaneten während der Ausbreitung kostete Mittel gegen Schwer 20–30 Prozentpunkte). Verlegung: Mittel bei Hauptplanet an der Gegnergrenze auf den größten Hinterlandplaneten der Größe 3; Schwer nach Bewertung. Neuwahl wie die Hauptstadtwahl aus Teil 4.
- Leicht baut nur volle Planeten, aber ohne die Reservebedingung aus Teil 4 (mit dem Aufschlag je Planet baute Leicht sonst fast nichts).
- Angriffe: Belagerungsbedarf mit Kampfkraft, Turm (Anflug und Gefecht) und Produktion (`targetNeed`); Quellen, deren Weg durch einen feindlichen Turmradius führt, gelten als 20 % länger, und die erwarteten Turmverluste werden zusätzlich gesendet (`towerLoss`). Zielwert: Festung auf einem Engpass × 1,25. Schwer hält Reserve nur auf Festungen und dem Hauptplaneten an der Gegnergrenze.
- Zeitleiste: Der Turm einer belagerten Festung trifft die Belagerer (Flotten im Anflug bleiben außen vor).
- Bauanbindung aus dem Controller ausgelagert (`src/ai/builder.ts`).
- Probeläufe (40–100 Partien): Schwer – Mittel 62 % / 58 % (Mittel/Groß); Mittel – Mittel nur Werften 55 % / 54 %; Typmix Mittel etwa 80/8/12 %, Schwer auf Mittel 86/6/8 %, auf Groß 67/20/12 %. Hauptplanet gegen Passiv im Median: Leicht 1/2/2, Mittel 3/3/2, Schwer 1/1/1.

## Umsetzungsdetails N5.4

- Abstimmung: Hauptplanet-Stufen 5 / 10 / 20 × Größe statt 10 / 20 / 30 (mit den Vorschlagswerten schlug Mittel mit Ausbau Mittel ohne Ausbau nur 49 / 43 / 56 %; jetzt 62 / 66 / 74 %).
- Leiter (`docs/sim/n5/`, Rechenzeit 500 s, Soll 420 s verfehlt): REQ-N3.09 erfüllt außer Schwer – Mittel auf Mittel (57 %) und Groß (58 %); Startplatz 1 auf Klein 39 % (Spanne 40–60 %). Mittel – Mittel nur Werften 51 / 54 / 36 % (Ziel 55 % auf Mittel und Groß verfehlt). Typmix: Festung und Relais bei Mittel je 5–14 %, bei Schwer auf Mittel 7 / 9 %, auf Groß erfüllt. Hauptplanet gegen Passiv mindestens Stufe 2 außer Leicht auf Klein (1). Entscheidung bei auf Groß 36 % (Ausgangsstand 27 %).
- Messläufe (je 200 Partien): Aufschlag 0/5/10 %, Festung ohne Turm bzw. ohne Kampfkraft, Grundtempo ×1,5/×1,6 – alle Unterschiede wenige Prozentpunkte; Befunde in den `README.md` der Ordner.
- `docs/spieltest-n5.md` angelegt, `docs/spieltest-n4.md` als ersetzt markiert.

## Umsetzungsdetails N5.5

- Tall-Profil: Ein KI-Controller mit `maxPlanets` greift ab dieser Zahl eigener Planeten nur noch Planeten an, die er schon einmal besaß (Rückeroberung), und baut dann auf allen eigenen Planeten aus. Bot-Runner: `--profile tall a --tall-planets 5`, Probe mit `--tall-probe` (Mittel-Tall gegen Mittel, Grenzen 3/5/7, auf Groß zusätzlich 5 und 9).
- Ergebnis der Probe: 0 % Siege für „tall“ auf allen Größen und Grenzen (`docs/sim/n5-tall/README.md`).
- Übungskarte: Neutral B ist eine vorgegebene Festung (Stufe 1, Garnison 15 + 30). Hinweis: „Klicke kurz auf einen eigenen Planeten, um ihm einen Typ zu geben oder ihn auszubauen.“ Die Regeltests nehmen die Übungskarte weiter ohne diese Festung (`tests/helpers.ts`).

## Vorgemerkt für die nächste Anforderungsrunde (PO)

- E63: Festung und Relais über die Sonderwirkung stärken (z. B. höhere Feuerrate der Festung auf Stufe 2); Stufen steigern die Obergrenze, nicht die Produktion.
- Bauzeit steigt mit jeder Stufe eines Ausbaus (Wunsch des PO vom 01.12.2026). Heute gilt je Bau die feste Bauzeit von 3 s (Typwechsel und Verlegung 6 s). Offen: Form der Steigerung (z. B. 3 / 4,5 / 6 s oder Faktor je Stufe) und ob sie auch für den Hauptplaneten gilt; Zusammenspiel mit der Bauzeit aus dem Spieltest (E29).

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
- `docs/entscheidungen-n5.md` liegt nicht im Repository; maßgeblich ist die Entscheidungstabelle in `docs/anforderungen-n5.md`.
