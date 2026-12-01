# Spieltest Teil 3: Mensch gegen Mittel

> **Nicht durchgeführt, ersetzt** durch `docs/spieltest-n6.md` (REQ-N6.15). Der Bogen bleibt als Vorlage erhalten.

Spieler: Nick · Stand: Prototyp v0.3 (Branch `proto-0.3`) · Geschwindigkeit: 1× · Schwierigkeit: Mittel

Ziel (REQ-N3.10): Der Median der drei Partien je Größe liegt im Korridor Klein 3–5, Mittel 6–10, Groß 10–15 Minuten. Die Dauer steht auf dem Endbildschirm (Spielzeit).

## Partien

Seed und Dauer stehen auf dem Endbildschirm; ein Klick auf den Seed kopiert ihn.

| Nr | Größe | Seed | Ergebnis (Sieg / Niederlage) | Dauer (m:ss) | Bemerkung |
| --- | --- | --- | --- | --- | --- |
| 1 | Klein | | | | |
| 2 | Klein | | | | |
| 3 | Klein | | | | |
| 4 | Mittel | | | | |
| 5 | Mittel | | | | |
| 6 | Mittel | | | | |
| 7 | Groß | | | | |
| 8 | Groß | | | | |
| 9 | Groß | | | | |

Median Klein: ____ · Mittel: ____ · Groß: ____

## Beobachtungsbogen

Die drei Leitfragen aus `docs/anforderungen-n3.md`, Abschnitt 1, aus Sicht des Spielers:

1. **Stufen und Gelände:** Wirkt die KI so, als kenne sie Fronten, Engpässe und Hinterland? Greift sie über Engpässe an, verlegt sie Schiffe an die Front, verteidigt sie ihr Netz?
   - Beobachtung:
2. **Partiedauer:** Lag die Dauer im Korridor? Was hat die Partie verlängert oder verkürzt?
   - Beobachtung:
3. **Offene Partie:** Gab es Wendepunkte? Wann war klar, wer gewinnt (Verlaufskurve auf dem Endbildschirm)?
   - Beobachtung:

## Weitere [Mensch]-Kriterien

| REQ | Frage | Beobachtung |
| --- | --- | --- |
| N3.01 | Sind Routen und eigener Netzanteil auf jeder Größe auf einen Blick erkennbar? | |
| N3.03 | Ist ein Gefecht auf einer Route als Vorgang erkennbar, und sieht man, wer gewinnt? | |
| N3.08 | Greift die KI erkennbar über Fronten und Engpässe an und verteidigt ihr Netz? | |
| N3.12 | Lässt sich eine Umverteilung oder ein Angriff über einen Engpass mit `?debug=1` erklären? | |
| N3.15 | Ist die Routenregel nach dem Hinweis auf der Übungskarte verständlich? | |
