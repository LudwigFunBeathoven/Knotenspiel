# Stand Knotenspiel

Branch `proto-0.5` · letztes Inkrement: **N5.2** · T2 grün (210 Tests, Build, 20 Bot-Partien Mittel – Mittel je Größe)

Anforderungen: `docs/anforderungen-n5.md` (Fassung 1, mit E61/E62). Teil 1–4 sind in `main` (Pull Requests #1–#4). Ausgangsstand für Teil 5: Leiter `docs/sim/n4/`.

## Inkremente Teil 5

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N5.1 | fertig | Typen, Stufen, Kosten, Festung (Kampfkraft, Turm), Relais, Hauptplanet, Eroberung, vorgegebene Typen, Kennzahlen; KI-Übergangsregel; Bot-Runner-Optionen |
| N5.2 | fertig | Bedienung und Anzeige |
| N5.3 | offen | KI mit Typen, Debug |
| N5.4 | offen | Leiter (T3), Messläufe, Spieltestbogen |
| N5.5 | offen | Tall-Profil, Hinweis auf der Übungskarte |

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
| N5.13 – N5.21 | offen | – |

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

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
- `docs/entscheidungen-n5.md` liegt nicht im Repository; maßgeblich ist die Entscheidungstabelle in `docs/anforderungen-n5.md`.
