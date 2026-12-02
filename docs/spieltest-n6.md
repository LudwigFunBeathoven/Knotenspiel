# Spieltest Teil 6: Mensch gegen Mittel und Schwer

> **Nicht durchgeführt, ersetzt** durch `docs/spieltest-n7.md` (Teil 7). Der Bogen bleibt als Vorlage erhalten.

Spieler: Nick · Stand: Prototyp v0.6 (Branch `proto-0.6`) · Geschwindigkeit: 1×

Ersetzt `docs/spieltest-n5.md`. Die Bögen zu Teil 3 und 4 sind als „nicht durchgeführt, ersetzt“ markiert.

Ziel (REQ-N6.15): Der Median der zwei Partien je Größe (Grundbauzeit 3 s) liegt im Korridor Klein 3–5, Mittel 6–10, Groß 10–15 Minuten. Danach legt der PO die Grundbauzeit fest (E29).

Neu gegenüber v0.5: Festung und Relais heben die Obergrenze um 20 % je Stufe; der Turm feuert 1 / 3 Schiffe pro Sekunde (Stufe 1 / 2); ein Relais beschleunigt auch Angriffe, die von eigenen Planeten in seiner Reichweite ausgehen. Jede Stufe dauert länger (Stufe n: n × Grundbauzeit); die Schaltflächen nennen Kosten und Bauzeit. Schwer bewertet Typen nach dem Verkehr der letzten Minute.

Bauzeit wählen: `?build=2` bzw. `?build=5` (in der spielbaren Version die Modi „Bauzeit 2 s“ und „Bauzeit 5 s“). Seed, Dauer, Bauzeit und Version stehen auf dem Endbildschirm.

## Partien

Gebaute Typen: Anzahl je Typ, etwa „W 3 · F 1 · R 1“ (Werft, Festung, Relais). Ort des Hauptplaneten: Startplanet, nach Verlegung (Planet) oder nach Neuwahl (Planet).

| Nr | Größe | Gegner | Bauzeit | Seed | Ergebnis (Sieg / Niederlage) | Dauer (m:ss) | Gebaute Typen | Ort des Hauptplaneten | Bemerkung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Klein | Mittel | 3 s | | | | | | |
| 2 | Klein | Mittel | 3 s | | | | | | |
| 3 | Mittel | Mittel | 3 s | | | | | | |
| 4 | Mittel | Mittel | 3 s | | | | | | |
| 5 | Groß | Mittel | 3 s | | | | | | |
| 6 | Groß | Mittel | 3 s | | | | | | |
| 7 | Mittel | Mittel | 2 s | | | | | | |
| 8 | Mittel | Mittel | 5 s | | | | | | |
| 9 | Mittel | Schwer | 3 s | | | | | | |

Median (Partien 1–6) Klein: ____ · Mittel: ____ · Groß: ____ · Grundbauzeit nach dem Test: ____ s

## Beobachtungsbogen

1. **Lohnen sich Festung und Relais gegenüber der Werft?** Wann war eine Festung oder ein Relais besser als eine Werft? Hat der stärkere Turm Angriffe abgewehrt oder umgelenkt? Hast du die schnelleren Angriffe vom Relais bemerkt?
   - Beobachtung:
2. **Spielt Schwer erkennbar anders?** Baut Schwer Festungen und Relais an sinnvollen Orten? Wechselt es Typen nachvollziehbar oder hektisch?
   - Beobachtung:
3. **Bauzeit je Stufe:** Sind die längeren Bauzeiten auf Stufe 2 und 3 spürbar und nachvollziehbar? Hilft die Anzeige „Kosten · Sekunden“ und „noch n s“?
   - Beobachtung:
4. **Grundbauzeit:** Wie fühlen sich 2 s, 3 s und 5 s an? Vorschlag für den Standard: ____ s
   - Beobachtung:

## Bedienung und Lesbarkeit

| REQ | Frage | Beobachtung |
| --- | --- | --- |
| N6.07 | Sind Bauzeit und Baufortschritt ohne Erklärung verständlich (Schaltfläche, Restsekunden am Planeten)? | |
| N6.01 | Ist der Turm in Reichweite (gestrichelter Kreis) und seine Wirkung (Treffer) erkennbar? | |
| N6.02 | Sind beschleunigte Routen erkennbar? Ist der Satz zum Relais beim Überfahren der Schaltfläche verständlich? | |
| N6.14 | Steht die Version auf Start- und Endbildschirm? | |

## Fehlerliste

Klassen: **A** Absturz, Regelfehler, Bedienblocker, Partie nicht beendbar · **B** spürbar störend (Fehlklicks, unlesbare Anzeige, auffällige KI-Aussetzer) · **C** kosmetisch.

| Nr | Klasse | Partie | Beschreibung | Schritte zum Nachstellen |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
