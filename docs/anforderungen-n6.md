# Anforderungen Knotenspiel, Teil 6: Typen schärfen, Polish, Veröffentlichung (Prototyp v0.6)

Fassung 2 · Stand: 01.12.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/ergebnis-n5.md` (E63–E66), `docs/STAND.md`, `docs/konzept.md`

Kürzel dieses Teils: REQ-N6, Commits `N6.<n>`, Branch `proto-0.6`.

Fassung 2: Reaktor und Truppenobergrenze der Fraktion sind auf die Zeit nach der Veröffentlichung verschoben (E71, E72). Ein Hebel gegen weite Reiche ist nicht Teil von N6 (E73). Festung und Relais erhalten +10 % Produktion und +20 % Obergrenze je Stufe (E68).

## 1. Ziel und Umfang

Teil 6 hat drei Phasen in einem Durchlauf:

- **Phase A, Features:** Festung und Relais lohnen sich gegenüber der Werft (E63). Schwer spielt mit Typen besser als ohne. Die Bauzeit steigt je Stufe.
- **Phase B, Polish und Test:** Invarianten, Dauertest, Code-Hygiene, Dokumentation und ein Spieltest des PO. Danach Korrekturen aus dem Spieltest.
- **Phase C, Veröffentlichung:** Übernahme nach `main` mit Version 0.6.0.

Leitfragen:

1. **Lohnen Festung und Relais?** Mittel mit allen Typen schlägt Mittel nur mit Werften.
2. **Spielt Schwer mit Typen besser als ohne?** Schwer mit eigener Typwahl schlägt Mittel mindestens so oft wie Schwer nur mit Werften.
3. **Ist der Stand veröffentlichungsreif?** Keine Verletzung der Invarianten, Spieltest durchgeführt, keine offenen Fehler der Klasse A.

Im Umfang:

- Festung und Relais neu abgestimmt: Wirtschaft je Stufe nach E68, Sonderwirkung in Varianten gemessen
- Bauzeit je Stufe
- Vorgegebene Typen auf Klein (Widerspruch aus Teil 5)
- KI: Typbewertung von Schwer neu
- Paralleler Bot-Runner, Leiter, Messläufe mit Varianten; Soll: Tall-Probe als Beobachtung
- Invarianten, Dauertest, Zufallsbefehle, Startplatz-Asymmetrie auf Klein
- Code-Hygiene, Dokumentation, README, Versionsanzeige
- Spieltest mit Halt; Korrekturen; Pull Request, Tag und Release

Nicht im Umfang:

- Reaktor und Truppenobergrenze der Fraktion (E71, E72)
- Hebel gegen weite Reiche, etwa Verwaltungslast oder höherer Aufschlag (E73)
- Karten in der Partie, Doktrinen, Credits, zweite Ressource
- Versorgungsnetz, Nebel, Missionen, mehrere KI-Gegner
- Änderungen an Produktion und Obergrenze der Größen, Fluggeschwindigkeit, Sendegeste, Raumfaktor
- Werft und Hauptplanet (Wirkung und Kosten bleiben)
- Deployment (GitHub Pages bleibt bewusst unkonfiguriert)

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n5.md`, dieses Dokument.
- **Voraussetzung (E78):** `proto-0.5` wird per Pull Request nach `main` übernommen (CI grün), danach zweigt `proto-0.6` von `main` ab. Kann der Pull Request nicht gemergt werden, hält Claude Code vor dem ersten Commit an und meldet das.
- **Ausgangsstand:** Leiter `docs/sim/n5/2026-12-01-leiter.md`. Groß, Mittel – Mittel: Entscheidung bei 36 %, Führungswechsel 6,8, Median 8,7 min, Ende in 20 min 97 %.
- **Werte:** Alle Werte aus Teil 5 gelten weiter, soweit dieses Dokument sie nicht ersetzt. Neue Werte sind Vorschläge und stehen in der Konfiguration (`config.types`, `config.upgrade`).
- **Regeln aus `CLAUDE.md` gelten:** Baubefehle nur über `orderUpgrade`, Produktion und Obergrenze nur über `rateOf`/`capOf`, Zufall nur über `rng.ts`, keine Datei über etwa 400 Zeilen.
- **Varianten:** Wo dieses Dokument Varianten zur Messung vorgibt, wählt Claude Code nach der dort genannten Regel und begründet die Wahl im Ergebnisdokument. Unterlegene Varianten bleiben nur als Option des Bot-Runners erhalten, wenn sie über einen Konfigurationswert laufen; eigener Code für verworfene Varianten wird entfernt.
- **KI:** Dieselben Regeln, Informationen und Produktionsraten wie der Spieler, keine Boni.
- **Messfehler:** Bei 100 Partien liegt der Standardfehler einer Siegquote um 60 % bei etwa 5 Punkten, bei 200 Partien bei etwa 3,5 Punkten. Zielwerte gelten als verfehlt, wenn der Messwert darunter liegt; das Ergebnisdokument nennt bei knappen Verfehlungen die Stichprobe.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

| REQ | Titel | Phase | Priorität | Inkrement |
| --- | --- | --- | --- | --- |
| N6.01 | Festung neu | A | Muss | N6.1 |
| N6.02 | Relais neu | A | Muss | N6.1 |
| N6.03 | Bauzeit je Stufe | A | Muss | N6.1 |
| N6.04 | Vorgegebene Typen auf Klein | A | Muss | N6.1 |
| N6.05 | Paralleler Bot-Runner | A | Muss | N6.1 |
| N6.06 | KI: Typbewertung Schwer | A | Muss | N6.2 |
| N6.07 | Bedienung und Anzeige | A | Muss | N6.2 |
| N6.08 | Kennzahlen | A | Muss | N6.2 |
| N6.09 | Leiter und Abstimmung | A | Muss | N6.3 |
| N6.10 | Messläufe | A | Muss | N6.3 |
| N6.11 | Tall-Probe als Beobachtung | A | Soll | N6.3 |
| N6.12 | Invarianten und Dauertest | B | Muss | N6.4 |
| N6.13 | Startplatz-Asymmetrie auf Klein | B | Muss | N6.4 |
| N6.14 | Code-Hygiene | B | Muss | N6.4 |
| N6.15 | Spieltest | B | Muss | Halt nach N6.4 |
| N6.16 | Korrekturen aus dem Spieltest | B | Muss | N6.5 |
| N6.17 | Dokumentation | B | Muss | N6.5 |
| N6.18 | Übernahme nach `main` | C | Muss | N6.6 |

**Phase A: Features**

### REQ-N6.01 Festung neu

- **Wirtschaft (E68):** Produktion je Stufe +10 % (unverändert), Obergrenze je Stufe +20 % statt +10 % (`types.fortress.production = 0,1`, `cap = 0,2`).
- **Turm:** Die Rate steigt, vor allem auf Stufe 2. Gemessen werden drei Varianten (REQ-N6.10); Radius und Kampfkraft bleiben (100 / 140; ×1,25 / ×1,5):

| Variante | Turmrate Stufe 1 / 2 (Schiffe/s) |
| --- | --- |
| F0 (Ausgang) | 0,5 / 1,0 |
| F1 (Vorschlag) | 0,75 / 2,0 |
| F2 | 1,0 / 3,0 |

- **Wahlregel:** Claude Code übernimmt die schwächste Variante, mit der Mittel mit allen Typen Mittel nur mit Werften auf Mittel und Groß zu mindestens 55 % schlägt (zusammen mit dem Relais, REQ-N6.02). Erreicht keine Variante das Ziel, gilt die stärkste, und das Ergebnisdokument nennt den Abstand. Die Wirtschaftswerte aus E68 werden dabei nicht verändert; reicht keine Variante, legt das Ergebnisdokument dem PO einen Vorschlag für E68 vor.
- [Bot] Tests: Produktion und Obergrenze je Stufe; Turmrate je Stufe aus der Konfiguration; bestehende Tests zu Kampfkraft und Turm bleiben grün (Werte über `tests/helpers.ts`).

### REQ-N6.02 Relais neu

- **Wirtschaft (E68):** wie die Festung, Produktion +10 %, Obergrenze +20 % je Stufe.
- **Wirkung:** drei Varianten (REQ-N6.10). Reichweite in Knoten (Stufe 1: Routen am Relais; Stufe 2: bis zwei Knoten) und Nicht-Kumulation bleiben.

| Variante | Wirkung |
| --- | --- |
| R0 (Ausgang) | Eigene Routen im Wirkbereich ×1,5 |
| R1 Aufmarsch (Vorschlag) | Wie R0, dazu ×1,5 auf Routen im Wirkbereich, die an einem eigenen Planeten beginnen und an einem fremden oder neutralen enden (Angriffsrouten) |
| R2 | Eigene Routen im Wirkbereich ×2,0 |

- R1 beschleunigt nur Flotten des Relaisbesitzers, die auf einer solchen Route von seinem Planeten wegfliegen. Routengefechte und Blockaden bleiben unverändert.
- **Wahlregel:** wie REQ-N6.01. Liegen zwei Varianten innerhalb von 3 Punkten, gilt die mit dem höheren Anteil gebauter Relais bei Mittel.
- Wegplanung und Flugzeiten (`paths.ts`, `legSpeed`, `planFrom`) rechnen die gewählte Variante ein; die Zeitleiste der KI ebenso.
- [Bot] Tests je Variante: Tempo auf eigenen Routen, auf Angriffsrouten (R1), keine Wirkung für fremde Flotten, Reichweite Stufe 1 und 2, Wegplanung wählt den beschleunigten Weg.

### REQ-N6.03 Bauzeit je Stufe

- Bauzeit = Stufe × Grundbauzeit (E70). Die Typwahl ist Stufe 1. Beispiel bei 3 s: Werft Stufe 1 3 s, Stufe 2 6 s; Hauptplanet Stufe 1 / 2 / 3 3 / 6 / 9 s.
- Typwechsel, Verlegung und Neuwahl dauern unabhängig von der Stufe 2 × Grundbauzeit (`upgrade.slowFactor`).
- Konfiguration: `upgrade.buildTime` bleibt die Grundbauzeit (3 s bis zum Spieltest); neu `upgrade.buildTimeScaling: 'flat' | 'linear'`, Standard `linear`.
- [Bot] Tests: Bauzeit je Typ und Stufe; Typwechsel und Verlegung; `flat` entspricht Teil 5.

### REQ-N6.04 Vorgegebene Typen auf Klein

- Klein hat keinen Mittelplaneten; die Mindestzahl von einem vorgegebenen Typ je Seite bleibt (E77).
- Die Spanne 15–25 % gilt nur für Mittel und Groß; auf Klein ist der Anteil Beobachtung.
- Auf Klein wird der Typ je Seed nach der Mischung gezogen (Festung 40 %, Relais 40 %, Werft 20 %), symmetrisch für beide Seiten, statt immer Festung. Die Lage folgt den Regeln aus REQ-N5.09.
- [Bot] Auf 200 Karten Klein: alle drei Typen kommen vor, Symmetrie in allen Karten.

### REQ-N6.05 Paralleler Bot-Runner

- Der Bot-Runner verteilt Partien auf mehrere Prozesse oder Worker (`--workers <n>`, Standard: Zahl der Kerne − 1). Ergebnisse sind unabhängig von der Zahl der Worker identisch (Seeds je Partie).
- Neue Optionen für die Messläufe: `--tower-rate <s1>,<s2>`, `--relay-variant own|staging|fast`, `--build-scaling flat|linear`, `--types-only shipyard a|b|ab`.
- [Bot] Test: dieselbe Paarung mit 1 und 4 Workern ergibt denselben Bericht.
- [Bot] Die vollständige Leiter (REQ-N6.09) braucht höchstens 7 Minuten bei 4 Kernen; das Ergebnisdokument nennt die Kernzahl.

### REQ-N6.06 KI: Typbewertung Schwer

Befund aus Teil 5: Schwer nur mit Werften schlägt Mittel zu 62–69 %, Schwer mit eigener Typwahl zu 57–58 %. Die festen Gewichte (`fortressWeight` 0,3, `relayWeight` 3) dämpfen Festung und Relais nur, statt ihren Wert zu bestimmen.

- Schwer bewertet jeden Typ in Schiffen über die Restspielzeit, aus Lagebild und Zeitleiste statt aus festen Gewichten:
  - Werft: Produktionsgewinn.
  - Festung: Produktionsgewinn plus erwartete vermiedene eigene Verluste (Bedrohung des Planeten × (Kampfkraft − 1)) plus erwartete Turmtreffer (Turmrate × erwartete Zeit feindlicher Flotten im Radius, aus den Flugwegen des Gegners der letzten 60 s).
  - Relais: Produktionsgewinn plus eingesparte Flugzeit × Schiffe, die in den letzten 60 s über die betroffenen Routen geflogen sind; bei R1 auch Angriffsrouten.
- Claude Code darf einen anderen Ansatz wählen, wenn er die Ziele unten erreicht. Die Debug-Ansicht (`?debug=1`) zeigt die Bewertung je Typ wie in Teil 5.
- Die Bewertung wird in N6.3 mit den gewählten Varianten erneut abgestimmt.
- [Bot] Schwer – Mittel mindestens 60 % auf Mittel und Groß (200 Partien).
- [Bot] Schwer (alle Typen) – Mittel liegt höchstens 3 Punkte unter Schwer (nur Werften, `--types-only shipyard a`) – Mittel.
- [Bot] Ein Entscheidungsschritt von Schwer auf Groß bleibt unter 2 ms (95. Perzentil).

### REQ-N6.07 Bedienung und Anzeige

- Jede Schaltfläche im Baumenü nennt Kosten und Bauzeit.
- Wirkungssätze für Festung und Relais nach den gewählten Varianten aktualisiert.
- Der Baufortschritt zeigt die verbleibende Zeit (Ring oder Balken wie bisher), damit längere Bauzeiten auf hohen Stufen lesbar sind.
- [Bot] Tests der Zustandsmaschine: Bauzeit in der Schaltfläche je Typ und Stufe.
- [Mensch] Bauzeit und Baufortschritt sind ohne Erklärung verständlich.

### REQ-N6.08 Kennzahlen

Der Bot-Bericht ergänzt je Paarung und Größe, je Seite A / B:

- Anteil der Spielzeit, in der mindestens ein Bau läuft
- Relais: Anteil der Flugstrecke auf beschleunigten Angriffsrouten (R1)
- Festung: Turmtreffer je Festung und Minute

- [Bot] Die Kennzahlen sind mit demselben Seed reproduzierbar.

### REQ-N6.09 Leiter und Abstimmung

- Leiter mit 100 Partien je Paarung und Größe, 200 für Schwer – Mittel und alle Mittel-Paarungen.

| Prüfung | Ziel |
| --- | --- |
| Schwer – Leicht / Mittel – Leicht | 80 % / 65 % |
| Schwer – Mittel | 60 % (200 Partien) |
| Schwer – Mittel gegen Schwer nur Werften – Mittel | höchstens 3 Punkte darunter |
| Mittel – Mittel: Median | mindestens 1,3 / 1,8 / 2,7 min |
| Mittel – Mittel: Ende in 20 min | 90 % |
| Mittel – Mittel: Startplatz 1 | 40–60 % auf allen Größen (REQ-N6.13) |
| Mittel – Mittel auf Groß: Entscheidung bei | mindestens 33 % |
| Passiv-Paarungen | 100 % |
| Mittel – Mittel ohne Ausbau | 60 % |
| Mittel – Mittel nur Werften | 55 % auf Mittel und Groß; Klein Beobachtung |
| Hauptplanet gegen Passiv (Median) | mindestens Stufe 2; Leicht auf Klein mindestens Stufe 1 (E75) |
| Typmix | Beobachtung (E76) |

- Abstimmbar: Turm- und Relaisvarianten nach REQ-N6.01 und N6.02 sowie die Stufenwerte der KI. Die Wirtschaftswerte aus E68 sind PO-Entscheidung und werden nicht abgestimmt. Abweichungen von Vorschlägen begründet das Ergebnisdokument.
- [Bot] Alle Werte, Stufe T3.

### REQ-N6.10 Messläufe

Je 200 Partien je Größe Mittel und Groß; Berichte unter `docs/sim/n6-*/` mit `README.md` und Befund.

- **Festung (`n6-festung`):** F0, F1, F2 mit Relais R0, Paarung Mittel – Mittel nur Werften. Wahl nach REQ-N6.01.
- **Relais (`n6-relais`):** R0, R1, R2 mit der gewählten Festung, gleiche Paarung. Wahl nach REQ-N6.02.
- **Bauzeit (`n6-bauzeit`):** `flat` gegen `linear`, Mittel – Mittel. Vergleich: Entscheidung bei, Führungswechsel, Dauer, Anteil der Produktion in Bauten.
- [Bot] Das Ergebnisdokument nennt je Messlauf die Wirkung auf Entscheidung bei und Partiedauer und begründet jede Variantenwahl.

### REQ-N6.11 Tall-Probe als Beobachtung (Soll)

- Wiederholung der Probe aus REQ-N5.19 (Mittel-Tall gegen Mittel, je Größe 200 Partien, Grenzen wie in Teil 5) mit den gewählten Varianten. Kein Zielwert; die Probe dokumentiert, ob stärkere Festungen „tall“ verändern, als Ausgangswert für die Runde nach der Veröffentlichung (E73).
- [Bot] Bericht unter `docs/sim/n6-tall/`.

**Phase B: Polish und Test**

### REQ-N6.12 Invarianten und Dauertest

- **Invariantenprüfung** (Bot-Runner `--check`, in Tests nutzbar), nach jedem Tick:
  - kein negativer oder nicht endlicher Bestand, keine Flotte mit null oder weniger Schiffen
  - Produktion hebt keinen Planeten über `capOf`
  - Typ und Stufe gültig; höchstens ein Bau je Planet; Hauptplanet höchstens einmal je Fraktion
  - Flotten nur auf gültigen Routen oder im freien Raum; Besitz und Typ des Relaisnetzes passen zu `state.version`
- **Dauertest:** 2.000 Partien über alle Größen, alle KI-Paarungen und zufällige Seeds mit `--check`. Ziel: null Verstöße, null Ausnahmen, null ungültige KI-Befehle.
- **Zufallsbefehle:** Ein Test-Bot sendet je Tick zufällige gültige und ungültige Befehle (`send`, `orderUpgrade` mit allen Bauarten). 200 Partien ohne Ausnahme und ohne Verstoß; ungültige Befehle werden abgewiesen.
- **Determinismus:** Gleicher Seed ergibt bei 1× und 2× und über zwei Läufe denselben Endzustand (Prüfsumme über den Zustand).
- **Browser-Rauchtest** wie bisher: Start jeder Größe, Baumenü, Endbildschirm, keine Konsolenfehler. Bildschirmfotos unter `docs/screens/v0.6/`; die Dateien `n52-*.png` im Wurzelverzeichnis ziehen dorthin um.
- Jeder gefundene Fehler bekommt einen Regressionstest.
- [Bot] Alle Werte oben; Bericht unter `docs/sim/n6-dauertest/`.

### REQ-N6.13 Startplatz-Asymmetrie auf Klein

Befund: Startplatz 1 gewinnt auf Klein in Teil 4 50 %, in Teil 5 39 % (je 200 Partien, etwa drei Standardfehler). Die Ursache ist offen.

- Claude Code prüft mindestens: Lauf ohne vorgegebene Typen auf Klein, Lauf ohne Turm, Reihenfolgeeffekte in Turm (Gleichstandsregel „nächste Flotte“), Routengefechten, Bau und Produktion.
- Liegt ein Reihenfolgeeffekt vor, wird er behoben (Regel unabhängig von der Indexreihenfolge) und durch einen Test gesichert.
- [Bot] Startplatz 1 auf Klein 40–60 % bei 200 Partien; das Ergebnisdokument nennt die Ursache oder die geprüften und ausgeschlossenen Ursachen.

### REQ-N6.14 Code-Hygiene

- Keine Datei über etwa 400 Zeilen; `src/config.ts` (421 Zeilen) wird aufgeteilt (Vorschlag: Typen in `src/config-types.ts`, Werte in `src/config.ts`).
- Reste aus Teil 4 und verworfene Varianten entfernt: ungenutzte Konfigurationswerte, Optionen und Kommentare mit überholten Werten. Der Vergleichsmodus `--no-upgrade` bleibt.
- `tests/helpers.ts` pinnt alle Spielwerte, die Regeltests brauchen; Abstimmungen brechen keine Regeltests.
- `package.json` Version 0.6.0; die Version steht auf dem Startbildschirm und dem Endbildschirm.
- Soll: `npm audit` ohne hohe oder kritische Befunde.
- [Bot] T2 grün; Build ohne Warnungen.

### REQ-N6.15 Spieltest

Nach N6.4 hält Claude Code an (E79). Nick spielt v0.6 im Browser.

- Claude Code legt `docs/spieltest-n6.md` an und markiert `docs/spieltest-n5.md` als ersetzt. Die Bögen zu Teil 3 und 4 werden als „nicht durchgeführt, ersetzt“ markiert.
- Partien (Mensch gegen Mittel, 1×): Klein 2, Mittel 2, Groß 2 mit Grundbauzeit 3 s; Mittel je 1 mit 2 s und 5 s. Dazu 1 Partie gegen Schwer auf Mittel. Insgesamt 9 Partien, etwa 1,5 Stunden.
- Partientabelle wie in Teil 5 (Größe, Bauzeit, Seed, Ergebnis, Dauer, gebaute Typen, Ort des Hauptplaneten, Bemerkung).
- Beobachtungsbogen: Leitfragen 1 und 2 aus Sicht des Spielers (Wann war eine Festung oder ein Relais besser als eine Werft? Spielt Schwer erkennbar anders?), Bauzeit je Stufe, Lesbarkeit von Turm und Relaisrouten.
- **Fehlerliste** mit Klasse: A (Absturz, Regelfehler, Bedienblocker, Partie nicht beendbar), B (spürbar störend: Fehlklicks, unlesbare Anzeige, auffällige KI-Aussetzer), C (kosmetisch).
- [Mensch] Median je Größe im Korridor 3–5 / 6–10 / 10–15 Minuten; der PO legt die Grundbauzeit fest (E29).

### REQ-N6.16 Korrekturen aus dem Spieltest

- Fehler der Klasse A werden behoben, Fehler der Klasse B behoben oder vom PO ausdrücklich zurückgestellt. Klasse C nach Aufwand.
- Die Grundbauzeit aus dem Spieltest wird übernommen; danach läuft die Leiter erneut (T3).
- [Bot] T3 grün nach der letzten Wertänderung.

### REQ-N6.17 Dokumentation

- `CLAUDE.md`: Verweis auf Teil 6, neue Optionen und Regeln.
- `docs/konzept.md` im Repository auf Stand: Abschnitt 4 (Stand und nächste Schritte), Feature-Katalog (Feature 8 teilweise über die Festung), Änderungsprotokoll für v0.5 (Vorschlag aus `ergebnis-n5.md`) und v0.6.
- `README.md` neu: Spielidee in drei Sätzen, Steuerung, Start (`npm install`, `npm run dev`), URL-Parameter, Befehle, Verweis auf `docs/`.
- `docs/ergebnis-n6.md`: umgesetzt, nicht umgesetzt, Antworten auf die Leitfragen, gewählte Varianten mit Begründung, Leiter, Messläufe, Tall-Beobachtung, Dauertest, Startplatz-Befund, Spieltest-Befunde, Abweichungen, offene Fragen und ein Vorschlag für das Änderungsprotokoll.
- `docs/STAND.md` nach jedem Inkrement.

**Phase C: Veröffentlichung**

### REQ-N6.18 Übernahme nach `main`

**Freigabekriterien:**

1. Alle Muss-Anforderungen umgesetzt; jeder verfehlte Zielwert ist im Ergebnisdokument begründet und vom PO angenommen.
2. T3 grün nach der letzten Wertänderung; CI grün.
3. Dauertest und Zufallsbefehle ohne Verstoß.
4. Spieltest durchgeführt; keine offenen Fehler der Klasse A; Klasse B behoben oder zurückgestellt.
5. Dokumentation nach REQ-N6.17 vollständig.

**Ablauf:**

- Claude Code öffnet einen Pull Request `proto-0.6` → `main`. Beschreibung: Umfang, gewählte Varianten, Leiter in Kurzform, Abweichungen, Prüfliste der Freigabekriterien.
- Nach Freigabe durch den PO in der Sitzung merged Claude Code den Pull Request, setzt den Tag `v0.6.0` und legt ein GitHub-Release mit dem Änderungsprotokoll an.
- Ohne Freigabe wird nicht gemergt.
- [Bot] CI auf `main` grün nach dem Merge.

## 4. Entscheidungen

Status: **PO** = vom PO entschieden; **Vorschlag** = gilt, bis der PO widerspricht.

| Nr | Frage | Entscheidung | Status |
| --- | --- | --- | --- |
| E67 | Umfang Teil 6 | Festung und Relais stärken, KI Schwer, Bauzeit je Stufe; Polish, Test und Veröffentlichung im selben Teil | PO |
| E68 | Festung und Relais, Wirtschaft | +10 % Produktion, +20 % Obergrenze je Stufe; Stärke vor allem über die Sonderwirkung (E63) | PO |
| E69 | Varianten | Turm F0–F2, Relais R0–R2; Wahl nach Messlauf und Wahlregel | Vorschlag |
| E70 | Bauzeit | Stufe × Grundbauzeit, auch Hauptplanet; Wechsel, Verlegung, Neuwahl 2 × Grundbauzeit | Vorschlag (Wunsch PO) |
| E71 | Reaktor | Eigener wählbarer Typ; verschoben auf die Zeit nach der Veröffentlichung | PO |
| E72 | Truppenobergrenze der Fraktion | Nicht in N6; soll nicht dem Bremsen weiter Reiche dienen. Rolle wird mit dem Reaktor festgelegt | PO |
| E73 | Hebel gegen weite Reiche | Nach der Veröffentlichung, in der systematischen Feature-Runde; verschiebt E64 | PO |
| E74 | Schwer – Mittel 57 / 58 % (Teil 5) | Kein Nachjustieren am Ziel; Ursache ist die Typwahl, Ziel wandert in REQ-N6.06 | Vorschlag |
| E75 | Leicht auf Klein Stufe 1 | Bekannte Abweichung, Ziel auf Klein Stufe 1 | Vorschlag |
| E76 | Typmix ≥ 10 % | Nur noch Beobachtung; Maßstab ist die Paarung „nur Werften“ | Vorschlag |
| E77 | Widerspruch Klein (REQ-N5.09) | Mindestens ein Typ je Seite bleibt; Spanne nur für Mittel und Groß; Typ je Seed nach Mischung | Vorschlag |
| E78 | Übergang aus Teil 5 | `proto-0.5` per Pull Request nach `main`, dann `proto-0.6` | Vorschlag |
| E79 | Spieltest | Halt nach N6.4; 9 Partien mit Fehlerliste; Grundbauzeit danach | PO |
| E80 | Veröffentlichung | Pull Request, Merge nach Freigabe, Tag `v0.6.0`, GitHub-Release; kein Deployment | Vorschlag |
| E81 | Kürzel | REQ-N6, `N6.<n>`, `proto-0.6` | Vorschlag |

Weiter gültig: E65 (Hauptplanet-Stufen 5 / 10 / 20 × Größe), E66 (Festungen der KI nur an Engpässen der Gegnergrenze), E40 (eine Stufe Verlust bei Eroberung), E33 (alle KI-Stufen nutzen alles), E42 (Klein bleibt die schnelle Karte). Diese Tabelle ersetzt ein eigenes Entscheidungsdokument; sie ist im Repository maßgeblich.

Ergänzt in der Umsetzungssitzung am 01.12.2026:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E82 | Pull Request `proto-0.5` | Pull Request #5 nach grüner CI gemergt; `proto-0.6` von `main` (16b44f2) |
| E83–E87 | Ergebnis Teil 6 | Spieltest nach der Veröffentlichung, Grundbauzeit 3 s, E68 in der nächsten Runde, `npm audit` zurückgestellt, Veröffentlichung nach grüner CI; siehe `docs/ergebnis-n6.md` |

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N6.1 | Voraussetzung (E78), `CLAUDE.md` nachführen; REQ-N6.01 bis N6.05 mit allen Varianten als Konfiguration | Neue Werte und Varianten messbar, Bot-Runner parallel |
| N6.2 | REQ-N6.06 bis N6.08 | Schwer bewertet Typen neu; Anzeige und Kennzahlen |
| N6.3 | REQ-N6.09 bis N6.11; Variantenwahl, Abstimmung; T3 | Leiter, Messläufe, Tall-Beobachtung |
| N6.4 | REQ-N6.12 bis N6.14; Spieltestbogen; T3; **Halt** | Prüfbarer Release-Kandidat |
| N6.5 | REQ-N6.16, N6.17; Grundbauzeit; T3 | Freigabefähiger Stand |
| N6.6 | REQ-N6.18 nach Freigabe | v0.6.0 in `main` |

Abbruchregel:

- Jedes Inkrement endet mit einem spielbaren Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- **Streichreihenfolge:** zuerst die Tall-Beobachtung (Soll), dann die Variantenmessung: Festung F1 und Relais R1 werden ohne Vergleich übernommen, gemessen wird nur gegen „nur Werften“. Phase B und C entfallen nie.
- Hält Claude Code außerhalb des geplanten Halts an, meldet es Grund, Stand und Vorschlag.

Teststufen (Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: wie T2, dazu die vollständige KI-Leiter

N6.3, N6.4 und N6.5 schließen mit T3 ab.

## 6. Schwache Annahmen und offene Punkte

- **E68 ist ein kleiner Schritt:** +20 % statt +10 % Obergrenze ändert die Wirtschaft von Festung und Relais kaum. Die Last liegt fast ganz auf Turm und Relaiswirkung. Erreicht auch F2 mit R1 das Ziel „nur Werften 55 %“ nicht, ist die Wirtschaft der nächste Hebel; das Ergebnisdokument legt dann einen Vorschlag vor.
- **„Tall“ bleibt ohne Hebel unterlegen:** v0.6 wird mit dieser bekannten Schwäche veröffentlicht (E73). Die Tall-Beobachtung liefert den Ausgangswert für die Runde danach.
- **Abstimmung gegen Bots:** Alle Variantenwahlen folgen Bot-Paarungen. Eine Variante, die die KI gut nutzt, muss sich für einen Menschen nicht gut anfühlen. Der Spieltest vor der Veröffentlichung ist deshalb Pflicht.
- **Relais R1:** Die Aufmarschwirkung macht das Relais offensiv. Es kann damit den Schneeball verstärken statt ihn zu dämpfen; die Messung von Entscheidung bei zeigt das.
- **Bauzeit je Stufe:** Ein Hauptplanet auf Stufe 3 braucht bei 3 s Grundbauzeit 9 s. Auf Klein mit Partien von etwa 4 Minuten kann das den Hauptplaneten unattraktiv machen; die Kennzahl „Hauptplanet gegen Passiv“ zeigt es.

## 7. Ausblick

- Nach der Veröffentlichung: systematische Auswahl des nächsten Features mit dem PO. Gesetzt sind der Reaktor als eigener Typ (E71) mit einer Rolle der Truppenobergrenze, die nicht auf weite Reiche zielt (E72), und ein Hebel gegen weite Reiche (E73). Weitere Kandidaten aus dem Ideenspeicher: Karten in der Partie (Doktrinen), Kampagne und Missionen, Versorgungsnetz mit dem Hauptplaneten als Quelle, Nebel.
