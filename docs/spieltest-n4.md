# Spieltest Teil 4: Mensch gegen Mittel mit Ausbau

> **Nicht durchgeführt, ersetzt** durch `docs/spieltest-n5.md` (E59) und danach `docs/spieltest-n6.md` (REQ-N6.15). Der Bogen bleibt als Vorlage erhalten.

Spieler: Nick · Stand: Prototyp v0.4 (Branch `proto-0.4`) · Geschwindigkeit: 1× · Schwierigkeit: Mittel

Ziel (REQ-N4.16): Der Median der drei Partien je Größe liegt im Korridor Klein 3–5, Mittel 6–10, Groß 10–15 Minuten. Zusätzlich je eine Partie auf Mittel mit Bauzeit 2 s und 5 s; danach legt der PO die Bauzeit fest (E29).

Bauzeit wählen: `?build=2` bzw. `?build=5` (in der spielbaren Version die Modi „Bauzeit 2 s“ und „Bauzeit 5 s“). Seed, Dauer und Bauzeit stehen auf dem Endbildschirm.

## Partien

| Nr | Größe | Bauzeit | Seed | Ergebnis (Sieg / Niederlage) | Dauer (m:ss) | Eigene Hauptstadt: Zeitpunkt (m:ss) | Eigene Hauptstadt: Ort (Startplanet / Hinterland / Front) | Bemerkung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Klein | 3 s | | | | | | |
| 2 | Klein | 3 s | | | | | | |
| 3 | Klein | 3 s | | | | | | |
| 4 | Mittel | 3 s | | | | | | |
| 5 | Mittel | 3 s | | | | | | |
| 6 | Mittel | 3 s | | | | | | |
| 7 | Groß | 3 s | | | | | | |
| 8 | Groß | 3 s | | | | | | |
| 9 | Groß | 3 s | | | | | | |
| 10 | Mittel | 2 s | | | | | | |
| 11 | Mittel | 5 s | | | | | | |

Median (Partien 1–9) Klein: ____ · Mittel: ____ · Groß: ____

## Beobachtungsbogen

Die drei Leitfragen aus `docs/anforderungen-n4.md`, Abschnitt 1, aus Sicht des Spielers:

1. **Lohnt der Ausbau?** Hat sich ein Ausbau spürbar ausgezahlt, oder fehlten die Schiffe anschließend beim Angriff? Wann hast du ausgebaut, wann nicht?
   - Beobachtung:
2. **Bremst der Ausbau den Führenden?** Gab es Wendepunkte, weil eine Seite ausgebaute Planeten oder die Hauptstadt verlor? Wurde der Ausbau mit wachsender Größe spürbar teurer (Aufschlag)?
   - Beobachtung:
3. **Ist die Wahl der Hauptstadt eine echte Entscheidung?** Hast du gezögert, wo und wann? War der Startplanet die naheliegende Wahl? Wo hat Mittel seine Hauptstadt gebaut (Stern)?
   - Beobachtung:
4. **Bauzeit:** Wie fühlen sich 2 s, 3 s und 5 s an? Ist der Bau als Vorgang erkennbar, ohne zu bremsen? Vorschlag für den Standard: ____ s
   - Beobachtung:

## Weitere [Mensch]-Kriterien

| REQ | Frage | Beobachtung |
| --- | --- | --- |
| N4.07 | Gelingen Ausbau und Hauptstadt per Klick auf den Planeten (Baumenü) ohne Tastatur? Öffnet sich das Menü versehentlich beim Senden, oder startet ein Klick versehentlich eine Sendung? | |
| N4.08 | Sind Stufe (goldene Punkte), Hauptstadt (Stern) und laufender Bau (goldener Ring) bei eigenen und gegnerischen Planeten auf einen Blick erkennbar? | |
| N4.13 | Lässt sich die Hauptstadtwahl von Schwer mit `?debug=1` erklären (Zeile „Hauptst.“: Planet, Kosten, Wert)? | |
| N4.17 | Sind Ausbau und Hauptstadt nach dem Hinweis auf der Übungskarte ohne weitere Erklärung auffindbar? | |
