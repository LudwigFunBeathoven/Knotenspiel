# Dauertest und Robustheit (REQ-N6.12)

Werkzeug: `npx vite-node tools/endurance.ts` (Invariantenprüfung `src/sim/invariants.ts` nach jedem Tick, Zufallsbefehle `src/game/chaos.ts`).

## Ergebnis

- **KI-Partien:** 2.016 (112 je Größe und Paarung über alle Paarungen Leicht, Mittel, Schwer einschließlich Spiegelpaarungen; eigener Startseed je Serie): 0 Verstöße, 0 Ausnahmen, 0 ungültige KI-Befehle.
- **Zufallsbefehle:** 200 Partien (Klein, Mittel, Groß im Wechsel, Zufallsbot gegen Mittel): 0 Verstöße, 0 Ausnahmen; 99 % der 736.512 Befehle sind ungültig und werden abgewiesen.
- **Determinismus:** Prüfsumme über den Endzustand gleich über zwei Läufe und bei 1× und 2× (`tests/clock.test.ts`).
- **Browser-Rauchtest:** Start, alle Größen, Baumenü, Endbildschirm ohne Konsolenfehler; Bilder unter `docs/screens/v0.6/`.

## Gefundene Fehler (je mit Regressionstest)

| Fehler | Gefunden durch | Behebung | Test |
| --- | --- | --- | --- |
| Verlegung schließt ab, während auf dem alten Hauptplaneten noch ein Ausbau läuft: Der Bau setzte danach Stufe 1 auf einen Planeten ohne Typ. | Zufallsbefehle (805 Verstöße im ersten Lauf) | Laufender Bau auf dem alten Hauptplaneten bricht ab, wie bei Eroberung | `upgrade.test.ts` |
| Tall-Profil gab im selben Takt zwei Bauaufträge für denselben Planeten (frühe und späte Phase); der zweite wurde abgewiesen. | Tall-Probe (ungültige KI-Befehle, schon in Teil 5) | Planung überspringt Planeten, die in derselben Entscheidung schon beauftragt sind | `upgrade-plan.test.ts` |
| Gleichstände folgten der Listenreihenfolge (Turm, Belagerung, Eroberung). | Untersuchung Startplatz Klein | Kanonische Reihenfolge, Rotation mit Tick; gleich starke Angreifer vernichten sich | `ties.test.ts` |

Im ersten Lauf gab der Zufallsbot auch Befehle im Namen der Gegner-KI; sie waren gültig und gaben deren Schiffe aus, sodass die KI danach abgewiesene Befehle hatte. Der Bot nutzt seitdem nur den eigenen und den neutralen Namen.
