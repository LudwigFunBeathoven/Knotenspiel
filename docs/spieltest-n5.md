# Spieltest Teil 5: Mensch gegen Mittel mit Planetentypen

> **Ersetzt durch `docs/spieltest-n6.md`** (Teil 6, REQ-N6.15). Nicht durchgeführt; der Bogen bleibt als Vorlage erhalten.

Spieler: Nick · Stand: Prototyp v0.5 (Branch `proto-0.5`) · Geschwindigkeit: 1× · Schwierigkeit: Mittel

Ersetzt `docs/spieltest-n4.md` (E59: der Spieltest von Teil 4 geht in diesem auf).

Ziel (REQ-N5.18): Der Median der drei Partien je Größe liegt im Korridor Klein 3–5, Mittel 6–10, Groß 10–15 Minuten. Zusätzlich je eine Partie auf Mittel mit Bauzeit 2 s und 5 s; danach legt der PO die Bauzeit fest (E29).

Bauzeit wählen: `?build=2` bzw. `?build=5` (in der spielbaren Version die Modi „Bauzeit 2 s“ und „Bauzeit 5 s“). Seed, Dauer und Bauzeit stehen auf dem Endbildschirm.

## Partien

Gebaute Typen: Anzahl je Typ, etwa „W 3 · F 1 · R 1“ (Werft, Festung, Relais). Ort des Hauptplaneten: Startplanet, nach Verlegung (Planet) oder nach Neuwahl (Planet).

| Nr | Größe | Bauzeit | Seed | Ergebnis (Sieg / Niederlage) | Dauer (m:ss) | Gebaute Typen | Ort des Hauptplaneten | Bemerkung |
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

Die drei Leitfragen aus `docs/anforderungen-n5.md`, Abschnitt 1, aus Sicht des Spielers:

1. **Unterscheiden sich die Typen spielerisch?** Hast du alle drei Typen gebaut? Wann war eine Festung oder ein Relais besser als eine Werft? Hat ein Typwechsel sich gelohnt?
   - Beobachtung:
2. **Bleibt die Partie offen und endlich?** Haben Festungen oder ein ausgebauter Hauptplanet die Partie verschleppt? Gab es Wendepunkte durch den Verlust eines Hauptplaneten oder einer Festung?
   - Beobachtung:
3. **Ist „tall“ denkbar?** Hast du mit wenigen, stark ausgebauten Planeten gewonnen oder es versucht? Woran ist es gescheitert?
   - Beobachtung:
4. **Bauzeit:** Wie fühlen sich 2 s, 3 s und 5 s an? Vorschlag für den Standard: ____ s
   - Beobachtung:

## Bedienung und Lesbarkeit

| REQ | Frage | Beobachtung |
| --- | --- | --- |
| N5.11 | Gelingen Typwahl, Ausbau, Typwechsel (⇄) und „Hauptplanet hierher“ per Klick ohne Tastatur und ohne Fehlklicks auf die Sendegeste? Hilft der Satz beim Überfahren einer Schaltfläche? | |
| N5.12 | Sind die Typen an der Plakette (Zahnrad, Schild, Antenne, Krone) ohne Text unterscheidbar, auch auf Groß? Sind Turmradius (gestrichelter Kreis) und beschleunigte Routen (dicker, heller) erkennbar? | |
| N5.12 | Sind vorgegebene neutrale Typen vor der Eroberung erkennbar, und schreckt eine neutrale Festung ab? | |
| N5.20 | Lässt sich die Typwahl von Schwer mit `?debug=1` erklären (Zeile „Ausbau“: Wert je Typ in eckigen Klammern)? | |
| N5.21 | Sind Typwahl und Turm nach dem Hinweis auf der Übungskarte ohne weitere Erklärung verständlich? | |
