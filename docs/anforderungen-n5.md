# Anforderungen Knotenspiel, Teil 5: Planetentypen (Prototyp v0.5)

Fassung 1 · Stand: 01.12.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/konzept.md`, `docs/ergebnis-n4.md`, `docs/entscheidungen-n5.md`

Kürzel dieses Teils: REQ-N5, Commits `N5.<n>`, Branch `proto-0.5`.

## 1. Ziel und Umfang

Teil 5 ersetzt den generischen Ausbau aus Teil 4 durch vier Planetentypen mit eigener Wirkung: Hauptplanet, Werft, Festung, Relais. Er soll drei Fragen beantworten:

1. **Unterscheiden sich die Typen spielerisch?** Jeder Typ wird gebaut, und eine KI mit allen Typen schlägt dieselbe Stufe, die nur Werften baut.
2. **Bleibt die Partie offen und endlich?** Festungen und starke Hauptplaneten verschieben die Entscheidung auf Groß nach hinten, ohne Partien über 20 Minuten zu treiben.
3. **Ist „tall“ denkbar?** Ein Reich mit wenigen, stark ausgebauten Planeten gewinnt einen messbaren Anteil der Partien gegen ein breites Reich.

Im Umfang:

- Planeten ohne Typ; Typwahl beim ersten Ausbau; Typwechsel gegen Aufpreis
- Werft, Festung (Kampfkraft und Turm), Relais (Routentempo) mit je zwei Stufen
- Hauptplanet auf dem Startplaneten mit drei Stufen, einmal verlegbar, Neuwahl nach Verlust
- Vorgegebene Typen auf etwa 20 % der Planeten, vom Generator nach Lage gesetzt, mit höherer Garnison
- Kostenaufschlag je gehaltenem Planeten; Grundtempo im eigenen Netz ×1,5
- Bedienung über das Baumenü per Klick; Anzeige von Typ, Stufe, Turmradius und beschleunigten Routen
- KI aller Stufen mit Typen; neue Kennzahlen, Leiter mit zwei Vergleichspaarungen, Messläufe
- Soll: Tall-Profil der KI, Debug-Ansicht, Hinweis auf der Übungskarte

Nicht im Umfang:

- Reaktor und Truppenobergrenze der Fraktion, Credits, Karten in der Partie
- Versorgungsnetz, Nebel, Missionen, mehrere KI-Gegner
- Eigene Hebel für „tall“ über den Aufschlag hinaus (E58)
- Änderungen an Produktionsraten und Obergrenzen der Größen, Fluggeschwindigkeit, Rasten der Sendegeste, Raumfaktor
- Ton, Touch, Gamepad, Lokalisierung, Deployment

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n4.md`, `docs/konzept.md`, `docs/entscheidungen-n5.md`, dieses Dokument.
- **Voraussetzung (E59):** `proto-0.4` wird per Pull Request nach `main` übernommen (CI grün), danach zweigt `proto-0.5` von `main` ab. Kann der Pull Request nicht gemergt werden, hält Claude Code vor dem ersten Commit an und meldet das.
- **Ausgangsstand:** Die Leiter in `docs/sim/n4/` ist der Vergleichswert (Groß, Mittel – Mittel: Entscheidung bei 27 %, Führungswechsel 4,9, Median 8,2 min, Ende in 20 min 97 %).
- **Umbau statt Neubau:** `src/sim/upgrade.ts` bleibt die einzige Stelle für Baubefehle (`orderUpgrade`), `rateOf` und `capOf` die einzige Stelle für Produktion und Obergrenze. Typen, Stufen und Sonderwirkungen werden dort und in neuen Modulen angebunden (Vorschlag: `src/sim/types-effects.ts` für Kampfkraft und Relais, `src/sim/tower.ts` für den Turm). Keine Datei über etwa 400 Zeilen.
- **Übergang der KI:** Bis N5.3 nutzt die KI eine Übergangsregel: Sie wählt für jeden Ausbau die Werft und baut den Hauptplaneten aus. So bleiben T2 und der Bot-Runner lauffähig.
- **Werte:** Alle Werte aus Teil 4 gelten weiter, soweit dieses Dokument sie nicht ersetzt. Neue Werte sind Vorschläge und gehören in die Konfiguration (`config.types`, `config.upgrade`, `config.routes`).
- **KI:** Weiterhin dieselben Regeln, Informationen und Produktionsraten wie der Spieler, keine Boni.
- **Ersetzte Regeln:** REQ-N4.01 (Multiplikator), N4.02 (Aufschlag je Stufe), N4.05 (Hauptstadt) und die Bedienung aus N4.07 gelten in der Fassung dieses Dokuments. Der Vergleichsmodus des Bot-Runners `--no-upgrade` bleibt.

## 3. Anforderungen

Jedes Akzeptanzkriterium ist markiert: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft Nick im Spieltest.

| REQ | Titel | Priorität | Inkrement |
| --- | --- | --- | --- |
| N5.01 | Typen, Stufen und Wirtschaftswirkung | Muss | N5.1 |
| N5.02 | Typwahl und Typwechsel | Muss | N5.1 |
| N5.03 | Kosten und Aufschlag je Planet | Muss | N5.1 |
| N5.04 | Festung: Kampfkraft | Muss | N5.1 |
| N5.05 | Festung: Turm | Muss | N5.1 |
| N5.06 | Relais und Grundtempo | Muss | N5.1 |
| N5.07 | Hauptplanet | Muss | N5.1 |
| N5.08 | Eroberung | Muss | N5.1 |
| N5.09 | Vorgegebene Typen im Generator | Muss | N5.1 |
| N5.10 | Neue Kennzahlen | Muss | N5.1 |
| N5.11 | Bedienung | Muss | N5.2 |
| N5.12 | Anzeige | Muss | N5.2 |
| N5.13 | KI: Typwahl, Ausbau, Wechsel | Muss | N5.3 |
| N5.14 | KI: Hauptplanet | Muss | N5.3 |
| N5.15 | KI: Angriff und Verteidigung mit Typen | Muss | N5.3 |
| N5.16 | KI-Leiter und Abstimmung | Muss | N5.4 |
| N5.17 | Messläufe | Muss | N5.4 |
| N5.18 | Partiedauer und Spieltest | Muss | N5.4 |
| N5.19 | Tall-Profil | Soll | N5.5 |
| N5.20 | Debug-Ansicht | Soll | N5.3 |
| N5.21 | Hinweis auf der Übungskarte | Soll | N5.5 |

### REQ-N5.01 Typen, Stufen und Wirtschaftswirkung

- Jeder Planet hat einen Typ: ohne Typ, Werft, Festung, Relais oder Hauptplanet, und eine Stufe. Ohne Typ heißt Stufe 0; Werft, Festung und Relais haben Stufe 1 oder 2; der Hauptplanet Stufe 0 bis 3 (E47).
- Produktion = Rate der Größe × (1 + p × Stufe), Obergrenze = Obergrenze der Größe × (1 + c × Stufe), abgerundet (E48):

| Typ | p | c |
| --- | --- | --- |
| Werft | 0,5 | 0,5 |
| Festung | 0,1 | 0,1 |
| Relais | 0,1 | 0,1 |
| Hauptplanet | 0,5 | 1,0 |

- Neutrale Planeten produzieren weiterhin nicht. Ihr Typ wirkt nur über Sonderwirkungen (Kampfkraft, Turm) und gilt für den Eroberer nach REQ-N5.08.
- [Bot] Tests: Produktion und Obergrenze je Typ, Stufe und Größe; höchste Stufe je Typ; ohne Typ keine Stufe.
- [Bot] Test: Die Belagerung eines Hauptplaneten der Größe 3 auf Stufe 3 (3,75 Schiffe pro Sekunde, Obergrenze 240) endet, und ein ausreichend großer Angriff erobert ihn.

### REQ-N5.02 Typwahl und Typwechsel

- **Typwahl:** Der erste Ausbau eines Planeten ohne Typ legt Werft, Festung oder Relais fest und bringt Stufe 1.
- **Typwechsel (E46):** Ein Planet mit Typ kann zu einem der beiden anderen Typen wechseln. Kosten wie Stufe 1 (REQ-N5.03), Bauzeit doppelt. Der neue Typ beginnt auf Stufe − 1, mindestens auf Stufe 1. Während des Wechsels gilt der alte Typ.
- Hauptplanet und Planeten ohne Typ wechseln nicht; der Hauptplanet ändert sich nur über REQ-N5.07.
- Es gelten die Regeln aus REQ-N4.03: ein Bau je Planet, kein Baubeginn im Gefecht, Kostenabzug bei Baubeginn, Bauzeit `upgrade.buildTime` (3 s, E29).
- Befehl: `{ type: 'upgrade', owner, planet, kind: 'type' | 'level' | 'change' | 'capital-level' | 'relocate' }` mit Zieltyp, wo nötig; Prüfung in `orderUpgrade`.
- [Bot] Tests: Typwahl, Stufe 2, Wechsel von Stufe 2 und Stufe 1, alter Typ wirkt bis zum Bauende, ungültige Befehle (Hauptplanet wechselt, Planet ohne Typ wechselt, höchste Stufe).

### REQ-N5.03 Kosten und Aufschlag je Planet

- Grundkosten: Stufe 1 (auch Typwahl und Typwechsel) 10 × Größe, Stufe 2 20 × Größe. Hauptplanet: Stufe 1 / 2 / 3 kosten 10 / 20 / 30 × Größe. Verlegung 20 × Größe des Zielplaneten, Neuwahl 40 × Größe.
- Aufschlag (E55): +5 % (`upgrade.escalationPerPlanet`) je gehaltenem Planeten über den ersten hinaus, gezählt bei Baubeginn, für jeden Bau. Aufgerundet. Der Aufschlag je Ausbaustufe aus Teil 4 entfällt.
- [Bot] Tests: Grundkosten je Bauart; Aufschlag bei 1, 6 und 15 Planeten; Aufschlag sinkt nach Planetenverlust.

### REQ-N5.04 Festung: Kampfkraft

- Bei einem Gefecht an einer Festung kämpfen die Verteidiger mit Kampfkraft k: 1,25 auf Stufe 1, 1,5 auf Stufe 2 (E51). Je Austausch verliert der Verteidiger ein Schiff, der Angreifer k Schiffe. Gebrochene Werte werden über die Austausche angesammelt; das Ergebnis ist deterministisch.
- Die Austauschrate bleibt `battle.baseRate + battle.perShip × beteiligte Schiffe`.
- Die Kampfkraft gilt auch für neutrale Festungen und während eines laufenden Baus.
- Die Zeitleiste der KI und die Belagerungsschätzung (`siegeNeed`) nutzen dieselbe Funktion wie die Simulation.
- [Bot] Tests (ohne Turm und Produktion): 40 Verteidiger auf Stufe 2 gegen 60 Angreifer enden im Gleichstand mit Verteidigerbesitz; 40 gegen 61 erobert; Stufe 1; neutrale Festung; Determinismus.

### REQ-N5.05 Festung: Turm

- Jede Festung hat einen Turm. Er trifft feindliche Flotten im Radius um den Planetenmittelpunkt: auf Routen, im freien Raum, in Routengefechten und bei Belagerung (E52). Feindlich heißt: nicht dem Besitzer der Festung; eine neutrale Festung trifft alle Fraktionen.
- Radius 100 Welteinheiten auf Stufe 1, 140 auf Stufe 2 (`types.fortress.towerRange`). Rate 0,5 bzw. 1,0 Schiffe pro Sekunde (`types.fortress.towerRate`), als angesammelter Wert je Tick.
- Ziel ist die kleinste feindliche Flotte im Radius, bei Gleichstand die nächste. Ein Treffer vernichtet ein Schiff; eine Flotte mit null Schiffen verschwindet.
- Ereignis `tower-hit` je Treffer.
- [Bot] Tests: Treffer im Radius, keiner außerhalb; Ziel kleinste Flotte; Rate je Stufe; neutrale Festung trifft beide Fraktionen; Treffer während Belagerung; Determinismus bei 1× und 2×.

### REQ-N5.06 Relais und Grundtempo

- Grundtempo im eigenen Netz ×1,5 statt ×1,6 (`routes.ownFactor`, E54). Fremde Routen ×1,0, freier Raum ×0,2.
- Ein Relais beschleunigt eigene Routen (beide Enden Planeten des Besitzers) um ×1,5 (`types.relay.factor`, E53). Reichweite in Knoten des Routennetzes: Stufe 1 die Routen, die am Relais enden; Stufe 2 zusätzlich alle Routen, deren beide Enden höchstens zwei Knoten vom Relais entfernt sind. Die Entfernung zählt über alle Routen, unabhängig vom Besitz.
- Mehrere Relais wirken nicht zusammen; je Route gilt der höchste Faktor.
- Wegplanung und Flugzeiten der KI (`paths.ts`) rechnen das Relais ein. Die beschleunigten Routen werden bei jedem Besitz- oder Stufenwechsel neu bestimmt, nicht je Tick.
- [Bot] Tests: Tempo im eigenen Netz; Reichweite Stufe 1 und 2; keine Wirkung auf Routen mit fremdem Ende; kein Aufaddieren; Wegplanung wählt den beschleunigten Weg.

### REQ-N5.07 Hauptplanet

- Der Startplanet jeder Fraktion ist zu Beginn ihr Hauptplanet, Stufe 0 (E49). Er kann ab Sekunde 0 ausgebaut werden.
- **Verlegung:** einmal je Partie auf einen anderen eigenen Planeten. Kosten nach REQ-N5.03, Bauzeit doppelt. Während der Verlegung wirkt der alte Hauptplanet weiter. Mit dem Bauende wird der Zielplanet Hauptplanet auf Stufe 0; sein bisheriger Typ und seine Stufen entfallen. Der alte Hauptplanet wird ein Planet ohne Typ.
- **Neuwahl (E50):** Hat eine Fraktion keinen Hauptplaneten mehr, kann sie einen eigenen Planeten zum Hauptplaneten machen, nach jedem Verlust erneut. Kosten nach REQ-N5.03, Bauzeit doppelt, Ablauf wie die Verlegung. Die Neuwahl verbraucht die Verlegung nicht.
- Die Konfiguration `upgrade.capitalLoss` aus Teil 4 entfällt.
- [Bot] Tests: Startplanet ist Hauptplanet; Stufen 1–3; Verlegung mit Stufenverlust und Typverlust; zweite Verlegung ungültig; Neuwahl nach Verlust, auch mehrfach; Neuwahl ohne vorherigen Verlust ungültig.

### REQ-N5.08 Eroberung

- Werft, Festung und Relais verlieren bei Eroberung eine Stufe (E40); auf Stufe 1 bleibt der Typ auf Stufe 1 erhalten. Der Eroberer übernimmt Typ und verbleibende Stufe.
- Ein eroberter Hauptplanet wird beim Eroberer ein Planet ohne Typ (E50). Ein laufender Bau bricht ab; die Kosten sind verloren.
- Vorgegebene neutrale Typen (REQ-N5.09) gehen ohne Stufenverlust an den ersten Eroberer.
- [Bot] Tests: Stufe 2 → 1, Stufe 1 bleibt 1; Hauptplanet wird Planet ohne Typ; Abbruch eines Baus; neutraler vorgegebener Typ ohne Verlust.

### REQ-N5.09 Vorgegebene Typen im Generator

- Etwa 20 % der Planeten außer den Startplaneten tragen einen Typ auf Stufe 1 (E45), symmetrisch je Seite. Mischung: Festung 40 %, Relais 40 %, Werft 20 %, gerundet je Seite; auf Klein mindestens ein vorgegebener Typ je Seite.
- **Lage:** Festungen auf Planeten mit dem höchsten Engpasswert; Relais auf Planeten am Ende einer Route zwischen zwei Clustern (Klein: höchster Grad im Routennetz); Werften im neutralen Cluster. Startplaneten und deren direkte Nachbarn erhalten keinen vorgegebenen Typ.
- **Garnison:** normale Garnison plus 10 × Größe.
- Der Mittelplanet folgt denselben Regeln.
- Die Kartenprüfung (`src/sim/map.ts`) prüft Symmetrie von Typ, Stufe und Garnison.
- [Bot] Auf 200 Karten je Größe: Anteil vorgegebener Typen 15–25 %, Symmetrie in allen Karten, Festungen im Median im obersten Fünftel des Engpasswerts. Eine große Karte entsteht weiter in weniger als 50 ms.

### REQ-N5.10 Neue Kennzahlen

Die Kennzahlen entstehen in N5.1, damit N5.3 und N5.4 gegen den Übergangsstand messen können. Der Bot-Bericht ergänzt je Paarung und Größe, je Seite A / B:

- Typverteilung der gebauten und eroberten Typen; Typwechsel pro Minute
- Anteil der Produktion in Bauten
- Festung: Turmtreffer pro Minute; Anteil der Verluste des Gegners an Festungen
- Relais: Anteil der Flugstrecke eigener Flotten auf beschleunigten Routen
- Hauptplanet: Median der Stufe zu Minute 3 und 8; Anteil der Partien mit Verlegung und mit Verlust; Neuwahlen
- Planetenzahl: Median und Höchstwert je Seite; Aufschlag beim Bau im Median
- Eroberung vorgegebener Typen: Anteil und Zeitpunkt

Weiter geführt: Entscheidung bei, Führungswechsel, Besitzwechsel an Engpässen, verfallene Produktion.

- [Bot] Die Kennzahlen sind mit demselben Seed reproduzierbar.

### REQ-N5.11 Bedienung

Das Baumenü per Klick aus N4.6 bleibt (E57). Ein kurzer Klick auf einen eigenen Planeten öffnet es; Halten und Ziehen bleibt die Sendegeste.

- Planet ohne Typ: Schaltflächen Werft, Festung, Relais mit Kosten.
- Werft, Festung, Relais: nächste Stufe mit Kosten und „Typ wechseln“; diese öffnet die beiden anderen Typen mit Kosten.
- Hauptplanet: nächste Stufe mit Kosten.
- Andere eigene Planeten, solange Verlegung oder Neuwahl offen ist: „Hauptplanet hierher“ mit Kosten.
- Beim Überfahren einer Schaltfläche erscheint ein Satz zur Wirkung, etwa „Festung: Verteidiger kämpfen ×1,5, Turm 1 Schiff/s“.
- Ungültige Befehle bleiben ausgegraut, wie in Teil 4.
- [Bot] Tests der Zustandsmaschine: richtige Schaltflächen je Typ, Untermenü Typwechsel, Verlegung nur solange offen.
- [Mensch] Typwahl, Ausbau, Wechsel und Verlegung gelingen ohne Tastatur und ohne Fehlklicks auf die Sendegeste.

### REQ-N5.12 Anzeige

- Typ als Zeichen im Planeten, für alle Fraktionen sichtbar und ohne Text unterscheidbar (Vorschlag: Zahnrad Werft, Schild Festung, Antenne Relais, Krone Hauptplanet). Stufe als Punkte wie in Teil 4.
- Festung: Turmradius als schwacher Kreis; Treffer als kurzer Strahl aus den Ereignissen.
- Relais: beschleunigte eigene Routen heller oder mit Lauflicht.
- Vorgegebene neutrale Typen sind vor der Eroberung erkennbar.
- [Mensch] Typ, Stufe, Turmradius und beschleunigte Routen sind auf einen Blick erkennbar, auch auf Groß.

### REQ-N5.13 KI: Typwahl, Ausbau, Wechsel

Alle Stufen wählen Typen und bauen aus (E33, E56). Auslöser, Ort, Gleichzeitigkeit und Reihenfolge der Bauten bleiben wie in Teil 4; neu ist die Wahl des Typs.

| Wert | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Typwahl | Zufall: Werft 60 %, Festung 20 %, Relais 20 % | Hinterland: Werft; Front mit Engpass (oberstes Fünftel): Festung; Hinterlandplanet mit ≥ 3 eigenen Routen ohne eigenes Relais im Umkreis von 2 Knoten: Relais | Bewertung je Typ: Werft nach Produktionsgewinn × Restspielzeit, Festung nach Bedrohung × Engpasswert, Relais nach eingesparter Flugzeit der Umverteilung |
| Typwechsel | nie | Festung → Werft, wenn der Planet 60 s im Hinterland liegt | nach Bewertung, nur wenn der neue Typ mindestens 50 % mehr Wert hat |
| Eroberte Typen | behalten | behalten | behalten oder wechseln nach Bewertung |

- [Bot] Mittel und Schwer bauen in Mittel – Mittel bzw. Schwer – Mittel auf Mittel und Groß alle drei Typen; jeder Typ macht mindestens 10 % der gebauten Typen aus.

### REQ-N5.14 KI: Hauptplanet

| Wert | Leicht | Mittel | Schwer |
| --- | --- | --- | --- |
| Ausbau | ab 60 s, wie andere Bauten | ab 20 s, Vorrang vor Werften | nach Bewertung wie Werft, mit Obergrenze als Haltewert |
| Verlegung | nie | wenn der Hauptplanet an der Gegnergrenze liegt und ein Hinterlandplanet der Größe 3 existiert | nach Bewertung (Produktionsgewinn × Restspielzeit × (1 − Risiko) − Kosten − verlorene Stufen) |
| Neuwahl | größter eigener Planet | größter Hinterlandplanet | nach Bewertung |

- [Bot] Alle Stufen erreichen gegen Passiv im Median mindestens Stufe 2 am Hauptplaneten.

### REQ-N5.15 KI: Angriff und Verteidigung mit Typen

- Mittel und Schwer rechnen Kampfkraft und Turm in den Angriffsbedarf ein (Erweiterung von `siegeNeed` und Zeitleiste).
- Wegplanung: Mittel und Schwer meiden Wege durch Turmradien feindlicher Festungen, wenn ein Umweg höchstens 20 % länger ist; sonst rechnen sie die Turmverluste ein.
- Zielwert: vorgegebene und gebaute Typen werden nach Typ und Stufe gewichtet (Vorschlag: × (1 + 0,25 × Stufe), Hauptplanet × 1,5, Festung an eigenem Engpass × 1,25).
- Schwer hält auf eigenen Festungen an der Gegnergrenze die Reserve aus Teil 4.
- [Bot] In Szenarien mit Festung und Turm ohne neue Befehle stimmt die Zeitleiste mit der Simulation überein, höchstens ein Schiff Abweichung.

### REQ-N5.16 KI-Leiter und Abstimmung

- Die Zielwerte aus REQ-N3.09 gelten unverändert.
- Mittel gegen Mittel ohne Ausbau: mindestens 60 % für die Seite mit Typen (wie REQ-N4.14).
- **Neue Paarung (Leitfrage 1):** Mittel gegen Mittel nur mit Werften (Bot-Runner `--types-only shipyard b`), je Größe 200 Partien. Ziel: mindestens 55 % für die Seite mit allen Typen auf Mittel und Groß; Klein ist Beobachtung (E42).
- Die Werte aus REQ-N5.01 bis N5.07, N5.09 und die Stufenwerte der KI dürfen abgestimmt werden. Weicht ein Wert vom Vorschlag oder einer PO-Entscheidung ab, begründet das Ergebnisdokument es.
- [Bot] Alle Werte oben, Stufe T3.
- [Bot] Ein Entscheidungsschritt der Stufe Schwer auf der großen Karte dauert weniger als 2 ms (95. Perzentil).
- [Bot] Soll: Die vollständige Leiter braucht weniger als 7 Minuten Rechenzeit.

### REQ-N5.17 Messläufe

Je 200 Partien Mittel gegen Mittel je Größe; Berichte unter `docs/sim/n5-*/`.

- **Aufschlag (Leitfrage 2):** 0 %, 5 % und 10 % je Planet. Verglichen werden Entscheidung bei, Führungswechsel, Dauer, Ende in 20 min und Anteil der Produktion in Bauten, jeweils auch gegen den Ausgangsstand.
- **Festung:** Standard gegen Festung ohne Turm und gegen Kampfkraft ×1,0. Ziel ist, die Wirkung beider Teile einzeln zu zeigen.
- **Grundtempo:** eigenes Netz ×1,5 gegen ×1,6, damit die Wirkung von E54 sichtbar ist.
- [Bot] Das Ergebnisdokument nennt je Messlauf die Wirkung auf Entscheidung bei und Partiedauer.

### REQ-N5.18 Partiedauer und Spieltest

- **Bot-Lauf:** Mindestens 90 % der Partien Mittel gegen Mittel enden innerhalb von 20 Minuten. Der Median liegt nicht unter der Untergrenze aus REQ-N3.10. Entscheidung bei auf Groß liegt nicht unter dem Ausgangsstand (27 %).
- **Spieltest:** Zielkorridor 3–5 / 6–10 / 10–15 Minuten für Mensch gegen Mittel bei 1×, drei Partien je Größe, dazu je eine Partie auf Mittel mit Bauzeit 2 s und 5 s (aus Teil 4, E29, E59).
- Claude Code legt `docs/spieltest-n5.md` an: Partientabelle mit Größe, Bauzeit, Seed, Ergebnis, Dauer, gebauten Typen und Ort des Hauptplaneten; Beobachtungsbogen mit den drei Leitfragen und Fragen zu Bedienung, Bauzeit und Lesbarkeit der Typen. `docs/spieltest-n4.md` wird als ersetzt markiert.
- [Bot] Werte oben.
- [Mensch] Der Median je Größe liegt im Korridor; der PO legt die Bauzeit fest.

### REQ-N5.19 Tall-Profil (Soll)

- Ein Profil der Stufe Mittel (`--profile tall`) erobert nur bis zu einer festen Zahl eigener Planeten (Vorschlag: Klein 3, Mittel 5, Groß 7) und steckt Überschuss danach in Ausbau und Hauptplanet. Verteidigung und Rückeroberung eigener Planeten bleiben aktiv.
- Messung: Mittel-Tall gegen Mittel, je Größe 200 Partien (Leitfrage 3). Beobachtung, kein Zielwert; das Ergebnisdokument nennt die Siegquote und die Planetenzahl, bei der „tall“ am besten abschneidet (Probe mit zwei weiteren Grenzwerten auf Groß).
- [Bot] Bericht unter `docs/sim/n5-tall/`.

### REQ-N5.20 Debug-Ansicht (Soll)

`?debug=1` zeigt je KI-Fraktion die Typbewertung der Kandidaten, geplante Typwechsel und Verlegung sowie Turmradien, die ein geplanter Angriff meidet.

- [Mensch] Nick kann die Typwahl von Schwer anhand der Anzeige erklären.

### REQ-N5.21 Hinweis auf der Übungskarte (Soll)

Der Hinweis aus Teil 4 lautet neu: „Klicke kurz auf einen eigenen Planeten, um ihm einen Typ zu geben oder ihn auszubauen.“ Ein Planet der Übungskarte trägt eine vorgegebene Festung.

- [Mensch] Typwahl und Turm sind nach dem Hinweis ohne weitere Erklärung verständlich.

## 4. Entscheidungen des PO

Begründungen: `docs/entscheidungen-n5.md`.

| Nr | Frage | Entscheidung (01.12.2026) |
| --- | --- | --- |
| E43 | Umfang | Hauptplanet, Werft, Festung, Relais; Reaktor und Karten später |
| E44 | Typvergabe | Typwahl beim ersten Ausbau, Wechsel gegen Aufpreis, wenige vorgegebene Typen |
| E45 | Vorgegebene Typen | ~20 %, Stufe 1, Garnison + 10 × Größe; Festung an Engpässen, Relais an Clusterverbindungen |
| E46 | Typwechsel | Kosten Stufe 1 plus Aufschlag, eine Stufe Verlust (mindestens 1), doppelte Bauzeit |
| E47 | Stufen | Werft, Festung, Relais 2; Hauptplanet 3 |
| E48 | Wirkung je Stufe | Werft +50 % / +50 %; Festung, Relais +10 % / +10 %; Hauptplanet +50 % / +100 % |
| E49 | Hauptplanet | Startplanet, einmal verlegbar (20 × Größe, Stufen verloren) |
| E50 | Verlust des Hauptplaneten | Neuwahl zu doppelten Kosten nach jedem Verlust; Eroberer erhält Planeten ohne Typ |
| E51 | Festung, Kampfkraft | ×1,25 / ×1,5 |
| E52 | Festung, Turm | Alle Feinde im Radius 100 / 140; 0,5 / 1,0 Schiffe pro Sekunde |
| E53 | Relais | Eigene Routen ×1,5, Reichweite 1 / 2 Knoten, nicht kumulativ |
| E54 | Grundtempo | Eigenes Netz ×1,5 |
| E55 | Aufschlag | +5 % je Planet über den ersten, alle Bauten |
| E56 | KI | Alle Stufen alle Typen; Typwahl nach Stufe |
| E57 | Bedienung | Baumenü per Klick, erweitert |
| E58 | Tall und Wide | Voraussetzungen und Messprobe |
| E59 | Übergang | `proto-0.4` nach `main`; Spieltest Teil 4 geht in Teil 5 auf |
| E60 | Kürzel | REQ-N5, `N5.<n>`, `proto-0.5` |

E56 bis E60 sind Vorschläge, die als angenommen gelten, solange der PO nicht widerspricht.

Ergänzt in der Umsetzungssitzung am 01.12.2026:

| Nr | Frage | Entscheidung |
| --- | --- | --- |
| E61 | Halt nach N5.2 | Kein Halt; Durchlauf bis N5.5 mit spielbarer Version am Ende |
| E62 | Pull Request `proto-0.4` | Pull Request #4 nach grüner CI gemergt; `proto-0.5` von `main` (ab4d1a0) |

`docs/entscheidungen-n5.md` liegt nicht im Repository; maßgeblich ist die Tabelle oben.

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N5.1 | Voraussetzung (E59), `CLAUDE.md` nachführen; REQ-N5.01 bis N5.10; Übergangsregel der KI; Bot-Runner-Optionen (`--types-only`, `--escalation-per-planet`, Festung ohne Turm bzw. Kampfkraft, `--own-factor`) | Typen in Simulation und Generator, Kennzahlen; KI baut nur Werften und den Hauptplaneten |
| N5.2 | REQ-N5.11, N5.12 | Spieler nutzt alle Typen |
| N5.3 | REQ-N5.13 bis N5.15, N5.20 | KI nutzt alle Typen |
| N5.4 | REQ-N5.16 bis N5.18; Abstimmung über die Konfiguration | Leiter erfüllt, Messläufe und Spieltestbogen liegen vor |
| N5.5 | REQ-N5.19, N5.21 | Soll-Umfang |

Abbruchregel:

- Jedes Inkrement endet mit einem spielbaren Commit und einer aktualisierten `docs/STAND.md`.
- Wird das Budget knapp, wird das laufende Inkrement abgeschlossen oder sauber zurückgerollt. Ein neues Inkrement wird nicht halb begonnen.
- Nick legt im Start-Prompt fest, ob Claude Code nach N5.2 anhält, damit er Bedienung und Lesbarkeit der Typen gegen die KI im Übergangsstand prüfen kann.
- Zum Schluss entsteht `docs/ergebnis-n5.md`: umgesetzt, nicht umgesetzt, Antworten auf die drei Leitfragen, Typ- und Stufenwerte, Leiter, Messläufe, Tall-Probe, Abweichungen, offene Fragen an den PO und ein Vorschlag für das Änderungsprotokoll im Konzept.

Teststufen (Standard T2):

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: wie T2, dazu die vollständige KI-Leiter

N5.4 schließt immer mit T3 ab.

## 6. Schwache Annahmen und offene Punkte

- **Partiedauer:** Festungen, ein Hauptplanet mit Obergrenze 160 und Weiterproduktion unter Belagerung stärken alle den Verteidiger. Zugleich ist der neue Aufschlag deutlich schwächer als der alte; der alte begrenzte vor allem die Dauer. Partien über 20 Minuten sind das größte Risiko dieses Teils. Erste Stellschrauben: Turmrate, Kampfkraft, Obergrenze des Hauptplaneten.
- **Tall bleibt vermutlich unterlegen:** Jeder weitere Planet bringt seine volle Produktion; 5 % Aufschlag je Planet gleichen das nicht aus. Die Tall-Probe beziffert den Abstand. Eigene Hebel folgen erst danach (E58).
- **Relais:** Es beschleunigt nur eigene Routen und wirkt damit für Verlegung und Verteidigung. Ob das gegen eine Werft lohnt, ist offen. Baut keine KI-Stufe Relais in nennenswertem Umfang (unter 10 % der Typen), ist der Typ zu schwach.
- **Turm und KI:** Der Turm bestraft kleine Wellen und Verlegungen durch seinen Radius. Die KI muss Wege und Angriffsgrößen anpassen; das ist neuer Aufwand in Wegplanung und Zeitleiste. Die Grenze von 2 ms je Entscheidung kann eng werden.
- **Neutrale Festungen:** Garnison plus Kampfkraft plus Turm können eine neutrale Festung so teuer machen, dass sie liegen bleibt. Das Ergebnisdokument nennt, wann sie im Median erobert werden.
- **Lernlast:** Vier Typen, Typwechsel und Verlegung bringen sechs neue Befehle. Die systemreicheren Titel des Genres (Spacecom, Planets Under Attack) liegen bei Metacritic bei 68 (Konzept, Anhang D). Der Spieltest muss zeigen, dass die Typen ohne Text lesbar sind.
- **Klein:** Mit 8–10 Planeten und wenig Hinterland bleibt für Typen wenig Raum (E42). Ein vorgegebener Typ je Seite reicht dort möglicherweise nicht für eine Wahl.

## 7. Ausblick

- Teil 6: Karten in der Partie mit Doktrinen und gezielten Karten; Auslöser eigene Verluste und abgewehrte Angriffe. Eigene Hebel für „tall“ nach der Tall-Probe.
- Danach: Reaktor und Truppenobergrenze, Kampagne und Missionen, Versorgungsnetz mit dem Hauptplaneten als Quelle, Nebel, mehrere KI-Gegner.
