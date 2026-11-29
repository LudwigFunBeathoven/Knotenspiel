# Ergebnis Knotenspiel, Teil 2: Prototyp v0.2

Stand: 29.11.2026 · Grundlage: `docs/anforderungen-n2.md`, Fassung 3 · Branch `proto-0.2` (Commits `N2.1` bis `N2.5`) · Umsetzung: Claude Code · Spieltest: Nick

## 1. Ergebnis

Teil 2 ist bis auf das Kann-Inkrement N2.6 umgesetzt: Senden durch Laden, Gefecht über Zeit, Zufallskarten in drei Größen, Startbildschirm, Gegner-KI in drei Stufen, Niederlage und Endbildschirm, Bot-Runner, Mehrfachauswahl, Pause und Kräfteanzeige. 107 Unit-Tests und der Build laufen grün. Die vollständige KI-Leiter (T3, 2.400 Partien, 11 s Rechenzeit) erfüllt alle Siegquoten, die Seitenbalance und das Spielende innerhalb von 20 Minuten.

Verfehlt ist die Partiedauer. Mittel gegen Mittel dauert im Median 1,0 / 1,2 / 1,9 Minuten statt 3–5 / 6–10 / 10–15. Die erlaubten Stellgrößen (längster Flug ±20 %, Garnisonen) verschieben das kaum. Die Ursache ist der Schneeball, die Kernschwäche des Genres. Abschnitt 6 begründet das, Abschnitt 8 nennt Optionen.

Zu den drei Leitfragen des Teils:

1. **Partie von 3 bis 15 Minuten gegen eine aktive KI:** Im Bot-Lauf nein; KI gegen KI endet in 1 bis 2 Minuten. Ob ein Mensch gegen Mittel länger spielt, muss der Spieltest zeigen.
2. **Drei messbar unterscheidbare Stufen:** Ja. Schwer schlägt Leicht in 87–98 %, Mittel schlägt Leicht in 77–94 %, Schwer schlägt Mittel in 79–92 %. Ob man den Unterschied im Spiel spürt, ist offen.
3. **Laden gegen festen Anteil:** Der PO hat Laden nach dem Spieltest von N2.1 zum Standard erklärt.

Spielbare Fassung: privates Claude-Artefakt „Knotenspiel Prototyp“ (https://claude.ai/artifact/LGS4uvBmhzqkgHL3xP7Dck). Kein Deployment.

## 2. Umgesetzt

| REQ | Stand | Prüfung |
| --- | --- | --- |
| N2.01 Senden durch Laden | umgesetzt, Standard; Vergleichsmodus `fixed` | Tests Ladekurve, Rasten, Einfrieren, Abbruch |
| N2.02 Rückmeldung | umgesetzt; Effekte ≤ 300 ms, abschaltbar | Test: Effekte ändern die Simulation nicht |
| N2.03 Kartengenerator | umgesetzt; Pipeline Platzierung → Drehung → Werte → Prüfung | 3.000 Seeds gültig, deterministisch, große Karte < 50 ms |
| N2.04 Startbildschirm und Seed | umgesetzt; Wahl gespeichert unter `kn-settings` | Tests URL-Parameter und Speicher |
| N2.05 Gegner-KI | umgesetzt; drei Stufen, keine Boni | KI-Leiter, Tests Determinismus, Befehle, Tempo, < 2 ms je Entscheidung |
| N2.06 Niederlage, Sieg, Endbildschirm | umgesetzt; Statistik und Verlaufskurve | Tests Sieg, Niederlage, Ausscheiden mit Flotte im Flug |
| N2.07 Debug-Ansicht | umgesetzt (`?debug=1`) | – |
| N2.08 Bot-Runner und KI-Leiter | umgesetzt (`npm run sim`, `sim:ladder`, `sim:t2`) | Test: gleicher Seed, gleicher Bericht |
| N2.09 Mehrfachauswahl | umgesetzt | Tests Rahmen, gemeinsame Quellen, Herausfallen |
| N2.10 Pause und Kräfteanzeige | umgesetzt | – |
| N2.13 Gefecht über Zeit (Fassung 3) | umgesetzt | Tests Dauer, 1:1-Ergebnis, Verstärkung, Belagerung |

## 3. Nicht umgesetzt

- N2.6 (Kann): mehrere KI-Gegner (REQ-N2.11) und Spielgeschwindigkeit (REQ-N2.12). Die Abbruchregel verbietet ein halb begonnenes Inkrement. N2.12 allein wäre klein gewesen, N2.11 nicht: Es braucht Rotationssymmetrie für n = 3 und 4, eine quadratische Welt und zwei weitere Fraktionen in Simulation, Darstellung und KI. Der Generator ist bereits auf n-fache Drehung ausgelegt.
- Die [Mensch]-Kriterien sind ungeprüft, mit Ausnahme des Spieltests von N2.1.

## 4. Gewählte Startwerte

Alle Werte in `src/config.ts`.

| Bereich | Wert |
| --- | --- |
| Produktion Größe 1 / 2 / 3 | 0,5 / 1 / 1,5 Schiffe/s (nach Spieltest N2.1 wieder wie in Teil 1 vorgeschlagen) |
| Obergrenze | 20 / 40 / 60 |
| Fluggeschwindigkeit | 140 Einheiten/s (−30 % nach Spieltest) |
| Laden | 10 % beim Drücken, 100 % nach 2,0 s, Rasten von 0,2 s bei 25 / 50 / 75 % |
| Gefecht | Austausch 2 + 0,1 × beteiligte Schiffe pro Sekunde, 1:1 |
| Trefferfläche | gezeichneter Radius + 8 Welteinheiten, mindestens 20 px |
| Startplanet | Größe 2, Garnison 15 |
| Weltgröße | Klein 861 × 484, Mittel 1292 × 727, Groß 1723 × 969 (längster Flug gemessen 5,3 / 8,4 / 11,7 s) |
| Planetenzahl | Klein 8 / 10, Mittel 17 / 19, Groß 31 / 33 / 35 |
| Neutrale Planeten | Größen 40 / 40 / 20 %, Garnison 6 / 12 / 20 × 0,5–1,5, Zentrum Größe 3 mit 40 |
| Abstände | Rand zu Rand 36, zum Kartenrand 24 |

Stufenwerte der KI:

| Parameter | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Startverzögerung | 8 s | 3 s | 0 s |
| Entscheidungsintervall (±20 %) | 3,0 s | 1,5 s | 0,75 s |
| Aufträge je Entscheidung / pro Minute | 1 / 15 | 2 / 30 | 3 / 45 |
| Reserve | 40 % | **40 %** (Tabelle: 25 %) | **25 %** (Tabelle: 10 %) |
| Anteil der Gegenschlag-Stärke, der zurückbleibt | 0 | 0,6 | 1,0 |
| Haltezuschlag beim Angriff | 0 | 0 | 0,5 der Gegenschlag-Stärke am Ziel |
| Sicherheitsmarge | +50 % | +25 % | +10 % |
| Erwartete Garnison | aktueller Bestand | + Produktion | + Flotten im Anflug |
| Verteidigung | keine | verstärkt | verstärkt, räumt |
| Gelegenheiten | nein | nein | ja (10 s nach fremder Eroberung) |
| Koordination | eine Quelle | mehrere Quellen | gleichzeitige Ankunft (±1,5 s) |
| Fehlerquote | 20 % | 5 % | 0 % |
| **Überlegenheit vor Angriffen auf Gegnerplaneten** (neu) | 1,6-fach | 1,25-fach | 1,1-fach |

Fett markiert sind Abweichungen von der Tabelle in REQ-N2.05. Gemeinsame Regeln: Mindestgröße eines Angriffs 3 Schiffe. Volle Planeten behalten höchstens 75 % ihrer Obergrenze. Sind die Quellen voll, greifen sie in Wellen an, sobald eine Welle mindestens 35 % des Bedarfs bringt.

## 5. Messwerte der KI-Leiter

Bericht: `docs/sim/2026-11-29-leiter.md` (Startseed 1, 100 Partien je Paarung und Größe, 200 für Mittel – Mittel).

| Ziel | Klein | Mittel | Groß | Zielwert |
| --- | --- | --- | --- | --- |
| Schwer schlägt Leicht | 87 % | 91 % | 98 % | ≥ 80 % |
| Mittel schlägt Leicht | 77 % | 86 % | 94 % | ≥ 65 % |
| Schwer schlägt Mittel | 79 % | 90 % | 92 % | ≥ 60 % |
| Mittel – Mittel: Ende in 20 min | 100 % | 100 % | 100 % | ≥ 90 % |
| Mittel – Mittel: Siegquote Startplatz 1 | 50 % | 47 % | 51 % | 40–60 % |
| Jede Stufe schlägt Passiv | 100 % | 100 % | 100 % | 100 % |
| Ungültige Befehle | 0 | 0 | 0 | 0 |
| **Median Mittel – Mittel** | **1,0 min** | **1,2 min** | **1,9 min** | 3–5 / 6–10 / 10–15 min |

Beobachtungswerte zum Schneeball, Mittel – Mittel: Besitzwechsel 13 / 17 / 22 pro Minute, Führungswechsel 1,1 / 1,7 / 1,8 je Partie. Der spätere Sieger führt ab 45 / 44 / 26 % der Partiedauer dauerhaft. Auf großen Karten fällt die Entscheidung also früh, gemessen an der Partiedauer.

## 6. Abweichungen und Auslegungen

**Aus dem Spieltest von N2.1 (Fassung 3, zur Bestätigung):**

- „Verzögerung bei 25/50/75 %“ ist als Raste umgesetzt: Der Anteil verharrt 0,2 s an jeder Marke, der Ring pulsiert, Striche markieren die Marken. Die Gesamtzeit bleibt bei 2 s.
- „Zu schnell gepacet, Einheiten entstehen zu langsam“ ist so umgesetzt: Flotten fliegen 30 % langsamer, die Produktion ist verdoppelt (zurück auf 0,5 / 1 / 1,5). Damit entfällt die Sperre der Produktionsraten aus Fassung 2.
- „Simulierte Schlacht“: Die Verluste sind symmetrisch 1:1. Der Ausgang entspricht Teil 1, nur der Ablauf ist zeitlich gestreckt. Ihr Text lässt auch eine asymmetrische Variante zu, in der die schwächere Seite schneller verliert (Lanchester). Diese Variante ändert das Ergebnis und damit die Arithmetik der KI. Das Konzept führt sie als spätere Missionsregel (Feature 8). Siehe Frage 2.
- Ein belagerter Planet produziert nicht. Das bevorzugt den Angreifer leicht und ist eine Auslegung.

**Partiedauer (REQ-N2.03, verfehlt), Begründung:**

- Geprüfte Varianten mit je 40 Partien: längster Flug +20 %, Garnisonen ×1,5 und ×2, Startgarnison 30, langsamere Gefechte, höhere Reserven und Margen. Keine verlängerte den Median um mehr als 0,4 Minuten. Größere Garnisonen verkürzten die großen Karten sogar.
- Länger wurde es nur mit einer sehr vorsichtigen KI. Mit doppelter Überlegenheit als Voraussetzung für Angriffe stieg der Median auf Groß auf 4,0 Minuten. Damit fiel aber Schwer gegen Mittel auf Klein auf 35 %, und die Leiter brach.
- Die Ursache liegt im Ablauf. Wer vorne liegt, produziert mehr, und 1:1-Kampf bietet dem Verteidiger keinen Vorteil. Die KI nutzt das konsequent: Sie greift an, sobald sie überlegen ist. Partien entscheiden sich deshalb in der ersten Hälfte.
- Der Maßstab „Mittel gegen Mittel“ ist ein Ersatz für „Mensch gegen Mittel“. Zwei KIs geben 30 Aufträge pro Minute; ein Mensch gibt weniger und reagiert langsamer. Wie stark das die Dauer verlängert, ist offen.
- Ich habe die KI nicht künstlich gebremst, nur um die Dauer zu treffen. Das hätte die Stufen verfälscht.

**Weitere Abweichungen:**

- Die KI zählt „Sendungen“ als Aufträge: ein Ziel, eine oder mehrere Quellen. Die Höchstzahlen pro Minute gelten für Aufträge.
- Neue KI-Regel „Überlegenheit“: Ohne sie griffen alle Stufen vom ersten Moment an gegnerische Planeten an, und Leicht schlug Mittel und Schwer. Grund war seine hohe Reserve. Mit der Regel expandieren die Stufen zuerst und greifen den Gegner bei Überlegenheit an oder wenn keine neutralen Planeten mehr übrig sind.
- Reserve Mittel 40 % und Schwer 25 % statt 25 % und 10 %, dazu bedrohungsabhängige Reserve und Haltezuschlag. Ohne sie verlor Schwer seine dünn besetzten Planeten an Leicht.
- Stillstandsbrecher: Wellenangriffe nur aus vollen Quellen. Ohne diese Regel blockierten sich zwei KIs dauerhaft, weil volle Planeten nicht mehr produzieren.
- Bot-Runner läuft mit `vite-node` (bereits Teil von Vitest), ohne neue Abhängigkeit. Neu ist nur `@types/node` für die Typprüfung der Werkzeuge.
- Gesendet wird mit dem Bestand im nächsten Simulationsschritt, höchstens 50 ms nach dem Loslassen.
- Die Kartenansicht hält oben und unten Platz für die Bedienelemente frei. Planetennamen werden in fester Bildschirmgröße gezeichnet.

**Widersprüche zwischen `ergebnis-n1.md` und `anforderungen-n2.md`** (es gilt Teil 2):

- Startwerte aus `ergebnis-n1.md`, Abschnitt 3 (Raten 0,25 / 0,5 / 0,75, Fluggeschwindigkeit 200) gelten nicht mehr; siehe Fassung 3.
- Die Siegregel aus Teil 1 (alle Planeten) ist durch REQ-N2.06 ersetzt.

## 7. Offene Fragen aus Teil 1

| Frage aus `ergebnis-n1.md` | Stand |
| --- | --- |
| 1. Partiedauer | Für Zufallskarten durch REQ-N2.03 ersetzt und verfehlt (siehe oben). Die Übungskarte ist mit den neuen Werten nicht neu gemessen |
| 2. Laden: Variante A oder B | Entschieden: A |
| 3. Laden in Teil 1 oder 2 | Entschieden: Teil 2 |
| 4. Eröffnungsfalle auf der Übungskarte | Mit Laden entschärft: Wer 2 s hält, sendet alle Schiffe. Startbestände der Übungskarte unverändert |
| 5. Planetennamen | Zufallskarten: Sternnamen (entschieden). Übungskarte: „Neutral A/B“ unverändert, offen |
| 6. Übernahme nach `main`, Deployment | Offen |

## 8. Neue offene Fragen an den PO

1. **Partiedauer:** Welchen Weg wählen Sie?
   - (a) Spieltest Mensch gegen Mittel abwarten und den Zielkorridor an diesem Maßstab messen statt an KI gegen KI. **Empfehlung**, weil der Ersatzmaßstab das Tempo eines Menschen nicht abbildet.
   - (b) Einen Verteidigervorteil einführen, etwa Lanchester-Kampf oder Schilde. Das wirkt direkt gegen den Schneeball und zieht Feature 8 aus dem Konzept vor.
   - (c) Die Truppenobergrenze der Fraktion aus Teil 3 vorziehen. Sie bremst den Schneeball systemisch.
   - (d) Die Zielwerte für KI gegen KI senken.
2. **Gefecht:** Bleibt es bei symmetrischen 1:1-Verlusten, oder soll die überlegene Seite langsamer verlieren (Lanchester)? Letzteres verlängert Partien kaum, verstärkt aber den Schneeball, weil große Flotten effizienter werden. Für mehr Tiefe wäre ein Verteidigerbonus wirksamer.
3. **Tempo:** Passt die Kombination aus langsameren Flotten und verdoppelter Produktion?
4. **Raste:** Spüren Sie die Marken jetzt? Ist 0,2 s richtig?
5. **KI-Regel „Überlegenheit“:** Akzeptieren Sie die neue Regel und die angepassten Reserven als Abweichung von der Stufentabelle? Wenn ja, übernehme ich sie in die Anforderungen.
6. **Vergleichsmodus `fixed`:** Soll er bleiben, nachdem Laden Standard ist?
7. **N2.6:** Mehrere KI-Gegner und Spielgeschwindigkeit in Teil 3 einplanen oder streichen?
8. **Übernahme:** Sollen `proto-0.1` und `proto-0.2` nach `main` übernommen werden, und soll dann der Pages-Deploy kommen?

## 9. Vorschlag für das Änderungsprotokoll im Konzept

| Datum | Änderung |
| --- | --- |
| 29.11.2026 | Teil 2 umgesetzt (Branch `proto-0.2`, N2.1–N2.5): Laden mit Rasten als Standard, Gefecht über Zeit, Zufallskarten in drei Größen, KI in drei Stufen mit erfüllter Leiter, Bot-Runner. Partiedauer KI gegen KI 1–2 min statt 3–15 min; Ursache Schneeball. Optionen: Messung am Menschen, Verteidigervorteil, Truppenobergrenze vorziehen |
