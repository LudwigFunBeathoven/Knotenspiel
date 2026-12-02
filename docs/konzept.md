# Knotenspiel – Konzept (Dauerdokument)

Stand: 02.12.2026 · Product Owner: Nick · Arbeitstitel, Name offen

Dieses Dokument ist die maßgebliche Fassung des Konzepts. Es wird fortlaufend gepflegt: Jede Änderung steht im Änderungsprotokoll, Recherchen und Anforderungsdokumente liegen als eigene Dateien unter `knotenspiel/` im Projekt und unter `docs/` im Repository. Die illustrierte Fassung der Recherche vom 29.11.2026 (mit Kernschleife, Feature-Matrix und Steam-Grafik) liegt als [Claude-Dokument](https://claude.ai/artifact/AR4rJgBYv4is7196gonVrW).

## Änderungsprotokoll

| Datum | Änderung |
| --- | --- |
| 02.12.2026 | **v0.7.0:** Tutorial mit vier Missionen ersetzt die Übungskarte: Flotten und Eroberung, Hauptplanet und Verlegung, Planetentypen, eine angeleitete Partie mit Berater. Festung und Relais +15 % Produktion und +30 % Obergrenze je Stufe; der Turm der Stufe 2 verteilt sein Feuer auf bis zu drei Ziele. Mit Typen spielt die KI so stark wie mit Werften allein (`docs/ergebnis-n7.md`) |
| 02.12.2026 | **v0.6.0:** Festung und Relais heben die Obergrenze um 20 % je Stufe; der Turm feuert 1 / 3 Schiffe pro Sekunde, das Relais beschleunigt auch Angriffe aus seiner Reichweite. Jede Stufe dauert länger (Stufe × 3 s). Schwer bewertet Typen nach dem Verkehr der letzten Minute. Invariantenprüfung, Dauertest und Zufallsbefehle; zwei Regelfehler und drei Reihenfolgeeffekte behoben. In KI-Partien bleibt die Werft gleichwertig mit allen Typen; „tall“ gewinnt nicht. Erste Veröffentlichung auf `main` mit Versionsnummer (`docs/ergebnis-n6.md`) |
| 01.12.2026 | **v0.5:** Der generische Ausbau wird durch Planetentypen ersetzt: Werft (Produktion und Obergrenze +50 % je Stufe), Festung (Kampfkraft ×1,25 / ×1,5, Turm), Relais (eigene Routen ×1,5) und Hauptplanet auf dem Startplaneten (drei Stufen, einmal verlegbar, Neuwahl nach Verlust). Etwa 20 % der Planeten tragen vorgegebene Typen. Aufschlag 5 % je Planet. Die Partien auf Groß bleiben länger offen (Entscheidung bei 36 % statt 27 %). In KI-Partien bleibt die Werft der stärkste Typ, „tall“ gewinnt nicht (`docs/ergebnis-n5.md`) |
| 29.11.2026 | Prototyp Teil 1 auf die Kernschleife reduziert (Fassung 2): vier Planeten, Produktion bis zur Obergrenze je Planet, Senden und Erobern, passiver Gegner. Fassung 1 archiviert als Ausblick für die Teile 2–5 (`knotenspiel/ausblick-fassung1.md`); Feature-Status angepasst |
| 29.11.2026 | Erstfassung: Genre-Recherche (Schritte 1–4), Designentscheidungen, Feature-Katalog mit Status; Anforderungen Prototyp Teil 1 (`knotenspiel/anforderungen-n1-prototyp.md`) |

## 1. Das Spiel in drei Sätzen

Echtzeit-Strategie nach dem Muster von Mushroom Wars und Planets Under Attack: Planeten produzieren passiv Einheiten, der Spieler schickt Flotten und erobert die Karte Knoten für Knoten. Tiefe entsteht durch Mechaniken aus RTS, Grand Strategy und 4X, die eine Kampagne Mission für Mission einführt. Einzelspieler gegen KI, nur Maus, Gefechte bis 20 Minuten.

## 2. Designentscheidungen

| Frage | Entscheidung | Folge für das Konzept |
| --- | --- | --- |
| Zeitskala | Gefechte bis 20 Minuten, späte Missionen bis 30; Kampagne mit wachsender Komplexität | Features werden Kampagnenstufen: je Abschnitt eine neue Regel, wie die Sternbilder in Auralux: Constellations |
| Ebenen | Eine durchgehende Echtzeitkarte; Missionen und Challenge-Karten wie in Thronefall | Keine Strategiekarte. Langfristigkeit entsteht nur über die Kampagne |
| Gegner | Einzelspieler gegen KI, keine Diplomatie; Mehrspieler später | Die KI wird zum Kernprodukt. Mehrere KI-Fraktionen, die sich auch untereinander bekämpfen, erzeugen Dynamik ohne Verhandlungs-KI |
| Steuerung | Nur Maus | Senden bleibt eine Zieh-Geste; Knotenfokus und Rollen über Rechtsklick oder Mausrad. Viele Einheitentypen scheiden aus |
| Setting | Sci-Fi, Planeten als Knoten | Der Weltraum hat kein Gelände. Geografie entsteht über Routen, Umlaufbahnen und Nebelfelder; das Versorgungsnetz läuft entlang der Routen |
| Art der Tiefe | Mehr Entscheidungen pro Minute | RTS-Richtung. Von Grand Strategy bleiben Versorgung und Attrition, von 4X Ressourcenfokus und Freischaltungen |
| Plattform | Browser, Deployment über GitHub Pages (wie Klammerfront) | Prototyp in TypeScript; Steam später möglich |

## 3. Feature-Katalog und Status

Maßstab ist der Tiefengewinn je Einheit zusätzlicher Komplexität. Fünf Features bilden den Kern, die übrigen kommen als Missionsregeln oder entfallen.

| # | Feature | Herkunft | Löst | Vorbild | Umsetzung im Knotenprinzip | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Getrennte Ressourcen | 4X | Einheitsressource ohne Zielkonflikt | Neptune's Pride, OpenFront | Jeder Knoten hat einen Fokus: Truppen, Gold oder Forschung. Umstellen kostet Zeit | Kern, ab Teil 2 |
| 2 | Eigene Truppenobergrenze | RTS, GS | Schneeball, Massen-Spam | Subterfuge (Generatoren), OpenFront (Städte) | Obergrenze aus einem eigenen Knotentyp. Dessen Verlust senkt die Grenze | Kern, ab Teil 3 |
| 3 | Versorgungsnetz | RTS | Fehlende Geografie, risikolose Tiefenangriffe | Company of Heroes | Knoten produzieren nur mit Verbindung zur Hauptstadt. Abschneiden wird ein eigener Zug | Kern, ab Teil 4 |
| 4 | Attrition und Nachschub | GS | Fehlender Verteidigervorteil | Rise of Nations | Truppen auf Feindesgebiet verlieren Einheiten je Zeit, außer in Reichweite eines Depots | Missionsregel, später |
| 5 | Feste Routen | 4X | Keine Fronten, keine Engpässe | Sins of a Solar Empire; Subterfuge | Bewegung nur auf Kanten. Begegnungen unterwegs lösen Kampf aus | Kern (aufgewertet), ab Teil 3 |
| 6 | Nebel und Aufklärung | RTS | Kampf als Arithmetik | Subterfuge-Sonar, Generals.io, Galcon Stealth | Sichtradius je Knoten. Fremde Bestände nur geschätzt; Scheinflotten möglich | Kern, ab Teil 5 |
| 7 | Drei Einheitenrollen | RTS | Homogene Masse | Spacecom | Kampf, Eroberung, Zerstörung. Der Knotentyp bestimmt die Rolle | Kern, ab Teil 2 |
| 8 | Nichtlinearer Kampf | RTS | Keine Belohnung für Stellung | Lanchester; Subterfuge-Schilde | Befestigte Knoten kosten den Angreifer mehr als 1:1. Schilde laden langsam nach | Teilweise über die Festung (Kampfkraft ×1,25 / ×1,5, Turm), seit v0.5 |
| 9 | Forschung | 4X | Kein langfristiger Pfad | Neptune's Pride | Freischaltungen zwischen den Missionen statt Forschungsbaum in der Partie | Verlagert |
| 10 | Spezialisten | Brettspiel, RTS | Symmetrie, Vorhersehbarkeit | Subterfuge, Mushroom Wars 2 | Wenige Figuren, die je eine Regel brechen. Sie können gefangen werden | Missionsregel, später |
| 11 | Diplomatie mit Kosten | GS | Fehlende Koalitionen | Subterfuge, OpenFront, Neptune's Pride | Bündnis, Tribut, Durchmarschrecht | Gestrichen |
| 12 | Alternative Siegbedingungen | 4X | Endspiel als Aufräumarbeit | Neptune's Pride, Subterfuge, Mushroom Wars 2 | Kontroll-, Wirtschafts- oder Punktesieg | Missionsregel, ab Teil 4 |
| 13 | Zwei Ebenen | GS (Total War) | Partien ohne Folgen | Total War | Strategiekarte mit kurzen Knotenpartien | Gestrichen |

Zu meiden: viele Einheitentypen nach klassischem RTS-Muster. Jede weitere Art vervielfacht die Sendeentscheidungen je Knoten.

Gegen den Schneeball lässt sich aus Subterfuge ohne neues System übernehmen: steigende Ausbaukosten, Punktabzug bei Verlust, Hilfe für Zurückliegende.

## 4. Stand und nächste Schritte

| Schritt | Stand | Dokument |
| --- | --- | --- |
| Genre-Recherche | Abgeschlossen am 29.11.2026 | Anhänge A–E; illustrierte Fassung als Claude-Dokument |
| Prototyp Teile 1–5 | Umgesetzt: Kernschleife, KI in drei Stufen, Routen und Cluster, Ausbau, Planetentypen und Hauptplanet | `docs/ergebnis-n1.md` bis `-n5.md` |
| Teil 6 / v0.6.0 | Umgesetzt und veröffentlicht: Typen gestärkt, Bauzeit je Stufe, Schwer neu, Invarianten und Dauertest | `docs/ergebnis-n6.md` |
| Teil 7 / v0.7.0 | Tutorial mit vier Missionen, Festung mit Mehrfachziel, Wirtschaft W3 | `docs/ergebnis-n7.md` |
| Spieltest mit Menschen | Bogen für v0.6 liegt vor; Durchführung nach der Veröffentlichung (E83) | `docs/spieltest-n6.md` |
| Nächste Runde | Systematische Feature-Runde: Wirtschaft von Festung und Relais (E85), Hebel gegen weite Reiche und für „tall“ (E73), Reaktor (E71) | – |

Arbeitsweise wie bei Klammerfront: Anforderungen im Projekt entwickeln → als md unter `docs/` ins Repository legen → Claude Code setzt um und schreibt Bericht und Stand → Auswertung zurück ins Projekt, Änderung hier im Protokoll vermerken.

## 5. Offene Punkte und schwache Annahmen

- Markt: Auf Steam kam kein Genrevertreter über rund 1.250 Rezensionen. Die erfolgreichen tiefen Varianten (OpenFront, Subterfuge, Neptune's Pride) leben von Mehrspieler und Diplomatie, die das Konzept vorerst weglässt. Für den Einzelspieler müssen Kampagnendesign und KI den Erfolg tragen.
- KI-Qualität: Rezensionen zu Spacecom und Auralux: Constellations bemängeln die KI. Sie muss früh gemessen werden.
- Tiefe durch 1:1-Kampf plus Obergrenze und Versorgung ist unbelegt. Prüfung über Bot-Kennzahlen und Spieltest im Prototyp.
- Reine Maussteuerung: Anteilswahl per Mausrad funktioniert am Trackpad schlecht; Alternative sind Schaltflächen.
- Spielname, Grafikstil und Kampagnenrahmen sind offen.

---

## Anhang A – Kurzfassung der Recherche

- Das Genre ist klar umrissen. Die Fachpresse nennt es meist „Galcon-like“, der Mobile-Markt „cell expansion“ oder „dots takeover“. Stammvater ist Galcon von Phil Hassey (Desktop 2006, iPhone 2008); Mushroom Wars (2009) und Planets Under Attack (2012) sind ausdrücklich davon inspiriert.
- Die geringe Tiefe hat vier benennbare Ursachen: eine einzige Ressource für Armee, Investition und Punktestand; Kampf als 1:1-Subtraktion; vollständige Information; ein ungebremster Verstärkungskreislauf aus Knoten und Produktion. Die taktische Skill-Decke ist hoch, der strategische Entscheidungsraum eng.
- Erweiterungen gibt es, aber verstreut. Jeder Titel ergänzt ein oder zwei Achsen: Knotentypen (Mushroom Wars, Planets Under Attack), vererbte Einheitenwerte (Eufloria), Einheitenrollen und Versorgung (Spacecom), Wirtschaft, Industrie und Forschung je Stern (Neptune's Pride), Kapazitätsgrenzen, Sichtweite und regelbrechende Spezialisten (Subterfuge), Gebietsökonomie und Bündnisse (OpenFront).
- Kommerziell erfolgreich war das Genre vor allem auf Mobilgeräten. Azur Games strich beim Nachfolger State.io die Upgrades aus der laufenden Partie; State.io setzte laut Azur 250.000–300.000 Dollar im Monat um, der Vorgänger 5.000 Dollar. Mehr Tiefe bedeutet eine andere Zielgruppe (PC-Strategie).

## Anhang B – Das Genre

Das Genre ist ein auf eine Ressource reduziertes Echtzeit-Risiko. Seine Stärke ist Lesbarkeit, seine Schwäche ein enger strategischer Entscheidungsraum.

### Herkunft

- Galcon geht auf das textbasierte Mehrspielerspiel Galactic Conquest (Rick Raddatz, 1987) zurück. Phil Hassey baute Galcon Classic Ende 2006 für den Wettbewerb Ludum Dare; die iPhone-Fassung erschien im Juli 2008, Galcon 2 2014.
- Mushroom Wars (Creat Studios, PS3 2009) und Planets Under Attack (Targem Games, 2012) sind laut Wikipedia direkt von Galcon inspiriert. Eufloria, Phage Wars, Tentacle Wars, Auralux und State.io variieren dasselbe Prinzip.
- Die Regeln sind klein genug für Bot-Wettbewerbe: Galcon war 2010 Grundlage der Google AI Challenge, das verwandte Generals.io dient heute als Benchmark für Reinforcement Learning.

### Kernregeln

1. Jeder eigene Knoten produziert passiv Einheiten, größere schneller. Viele Titel deckeln den Bestand je Knoten.
2. Der Spieler wählt Quelle, Ziel und Anteil der Einheiten. In Galcon lassen sich Flotten im Flug umlenken.
3. Kampf ist Subtraktion: Der Rest der größeren Seite gewinnt (Subterfuge: 27 gegen 11 ergibt 16).
4. Ziel ist meist die Eliminierung aller Gegner. Mushroom Wars 2 kennt zusätzlich Schlüsselgebäude und Punkte-Countdowns.

Kernschleife: Knoten halten → passiv produzieren → Anteil senden → Kampf als Subtraktion → Knoten erobert. Jede Eroberung erhöht die Produktion und erleichtert die nächste; außer dem Zeitpunkt gibt es nichts abzuwägen.

### Diagnose

- Eine Ressource für alles: Einheiten sind Armee, Upgrade-Währung und Punktestand zugleich.
- Lineares Gefecht: Der 1:1-Abzug entspricht Lanchesters linearem Gesetz. Gelände, Stellung und Einheitenqualität fehlen; jeder Kampf ist vorab ausrechenbar.
- Vollständige Information: Alle Bestände sind sichtbar.
- Ungebremste Verstärkung: Mehr Knoten bringen mehr Produktion, Partien sind früh entschieden.
- Kurze Horizonte: Wirtschaftspfad, Bündnis oder Nachschub haben keinen Platz.

Rezensionen bestätigen den Befund: Cubed3 nennt Mushroom Wars repetitiv und zu simpel (6/10); Planets Under Attack kam bei Metacritic auf 68.

### Gegenbefund

- Hohe Skill-Decke: Pocket Gamer attestiert Galcon 2 überraschende taktische Tiefe. Neue Systeme konkurrieren mit einer Aufmerksamkeit, die die Echtzeit bereits bindet.
- Marktsog zur Vereinfachung: State.io reduzierte die Partie auf Ziehen und Ablegen. Gleichzeitig änderten sich Karten, Gegnerzahl und Monetarisierung; die Wirkung der Vereinfachung allein ist nicht isolierbar.

## Anhang C – Vergleichsspiele

| Titel | Erweiterung gegenüber Galcon | Tiefenachse | Befund |
| --- | --- | --- | --- |
| Subterfuge (2015) | Fabriken, Generatoren (+50 Truppenobergrenze), Minen (Siegressource); Schilde laden 48 h; Sicht nur im Sonarradius; Spezialisten ändern Regeln; Partie dauert eine Woche | Ökonomie, Information, Asymmetrie, Diplomatie | Entwickler nennen Spezialisten die Hauptquelle strategischer Tiefe. Schneeballbremsen: steigende Minenkosten, 20 % Verlust bei Minenverlust, „Funding“ für Zurückliegende |
| Neptune's Pride (2010, Triton 2013) | Economy-, Industry- und Science-Wert je Stern; Forschung; Technologiehandel; Sieg mit der Hälfte der Sterne | 4X-Ökonomie, Forschung, Diplomatie | Tiefe entsteht über Wochen und Verhandlung; Führende kaum einholbar |
| Spacecom (2014) | Drei Flottentypen: Kampf, Invasion, Belagerung; vier Systemtypen | Einheitenrollen, Logistik | Rollen ohne Mikro-Überlast; Metacritic 68, Kritik an KI und Langzeitmotivation |
| OpenFront (Steam Early Access 2026) | Gebiet statt Knoten; Gold aus Fläche, Handel und Zügen; Städte heben Bevölkerungsgrenze; Bündnisse | Ökonomie, Infrastruktur, Diplomatie | Grand-Strategy-Schichten funktionieren auf einem Gebietskern |
| Eufloria (2009) | Asteroiden-Werte Energy, Strength, Speed werden vererbt; Seedlings pflanzen alternativ Bäume | Einheitenqualität, Investition | Qualitative Unterschiede ohne Einheitentypen |
| Mushroom Wars 2 (2016) | Dörfer, Türme, Schmieden; Gebäude umwandelbar; Helden; mehrere Siegbedingungen | Knotenspezialisierung, Helden | Genre-Standard für „Galcon plus“, Metacritic PC 76 |
| Planets Under Attack (2012) | Acht Planetentypen; Fraktionen mit eigener Ökonomie; Technologien | Knotenspezialisierung, Geld | Metacritic 68, Kritik an Wiederholung |
| Auralux: Constellations | Je Sternbild eine neue Regel: Nebel, bewegte Planeten, Wurmlöcher, schwarze Löcher, Supernovae | Karte, Information | Vorbild für die Kampagnenstruktur |
| Generals.io | Raster; Städte produzieren schneller; Gebirge; Nebel | Information, Geografie | Nebel zwingt zu Schlüssen aus Teilinformation |
| Galcon-Reihe (2008–2014) | Modi statt Systeme, u. a. Stealth | Information (als Modus) | Regelwerk bleibt minimal |
| Phage Wars 2 (2009) | Attribute zwischen Levels steigern | Meta-Progression | Warnung vor dominanten Pfaden |
| Tentacle Wars | Dauerhafte Verbindungen statt Einzelsendungen | Netztopologie | Positionsspiel gewinnt Gewicht |
| Relentless Expanse (2025) | Planeten-Upgrades über Energie; Handel und Diplomatie angekündigt | Ökonomie (geplant) | Jüngstes Indiz für die Richtung „Galcon plus 4X“ |

Spender außerhalb des Genres: Rise of Nations (Grenzen, Attrition, Versorgungswagen), Company of Heroes (Sektoren nur mit Verbindung zum Hauptquartier produktiv), Sins of a Solar Empire (Gravitationsfelder als Knoten, Phasenrouten als Kanten, Kultur breitet sich entlang der Routen aus).

## Anhang D – Erfolg und Bewertung

Kommerziell erfolgreich war das Genre vor allem auf Mobilgeräten. Auf Steam bleibt es eine Nische.

### Steam-Rezensionen (alle Sprachen, Abrufe 2025–2026)

| Titel | Rezensionen | Urteil |
| --- | --- | --- |
| Thronefall (Referenz, kein Genrevertreter) | 20.845 | 96 % |
| Planets Under Attack | 1.248 | 73 % |
| OpenFront | 1.208 | 87 % |
| Galcon 2 | 867 | 83 % |
| Mushroom Wars 2 | 860 | ca. 62 % |
| Eufloria HD | 827 | 89 % |
| Spacecom | 528 | 68 % |
| Mushroom Wars | 292 | 78 % |
| Auralux: Constellations | 145 | überwiegend positiv |
| Relentless Expanse | 110 | sehr positiv |

### Kommerzielle Kennzahlen und Kritiken

| Titel | Schwerpunkt | Kommerzielle Kennzahl | Kritik und Auszeichnungen |
| --- | --- | --- | --- |
| Mushroom Wars 1 und 2 | Mobile, später PC und Konsole | Über 10 Mio. Installationen und über 3 Mio. Dollar Umsatz bis Oktober 2016; 20 Mio. Downloads bis 2022 | MW2: Metacritic PC 76; „Best of App Store“ 2016 und 2017 |
| State.io (2020) | Mobile, Hypercasual | 1 Mio. Dollar in drei Monaten, danach 250.000–300.000 Dollar im Monat (Ende 2021, laut Azur) | Google Play 4,1 bei rund 662.000 Bewertungen |
| Auralux (2011) | PC gratis, dann Mobile | Über 800.000 Dollar brutto und 1,8 Mio. Downloads bis November 2015 | App Store 4,6 |
| OpenFront | Browser, Steam | Laut Entwickler über 1 Mio. monatlich aktive Spieler im Web; Schätzung 27.500 Steam-Kopien | Steam-Spitze 1.500–1.800 gleichzeitige Spieler |
| Eufloria (2009) | PC, iOS, PS3 | Platz 1 der bezahlten Apps (Eigenangabe) | Metacritic PC 63, iOS 76; BAFTA- und IGF-Nominierung |
| Planets Under Attack (2012) | PC, Konsole | SteamSpy 500.000–1 Mio. Besitzer, vermutlich durch Gratis-Aktion verzerrt | Metacritic 68 |
| Spacecom (2014) | PC, Mobile | SteamSpy 50.000–100.000 Besitzer; andere Schätzung 13.000 Einheiten | Metacritic 68 |
| Galcon (2008) | iPhone, später PC | Keine Zahlen veröffentlicht | IGF Mobile 2009: Innovation in Game Design |
| Subterfuge (2015) | Mobile | Keine Zahlen gefunden | Pocket Tactics: Multiplayer-Spiel des Jahres 2015 |
| Neptune's Pride (2010) | Browser | Keine Zahlen gefunden | PC Gamer UK: Webspiel des Jahres |
| Thronefall (2023, Referenz) | PC, Switch | Über 1 Mio. verkaufte Kopien bis Februar 2025 | Referenz für Kampagne und Challenge-Karten |

### Lehren

- Geld wurde im Genre bisher mobil verdient, mit kurzen Partien und minimaler Bedienung.
- Die höchste Nutzerzustimmung auf Steam erhalten polierte, gut lesbare Titel (Eufloria HD, OpenFront, Galcon 2). Die systemreicheren Titel Spacecom und Planets Under Attack liegen bei Metacritic 68.
- Mushroom Wars 2 zeigt eine Spreizung zwischen Kritik (76) und Steam-Nutzern (rund 62 %); genannt werden Mobile-Monetarisierung und vernachlässigter PC-Support.
- Thronefall belegt, dass minimalistische Einzelspieler-Strategie mit Missionen auf PC über eine Million Kopien verkaufen kann. Übertragbar ist das Format; eine Nachfrage nach Knoten-Eroberung belegt es nicht.

## Anhang E – Quellen

| Quelle | Typ | Vertrauen | Anmerkung |
| --- | --- | --- | --- |
| [Subterfuge – Rule Book](https://subterfuge-game.com/rulebook/index.html) | Regelwerk | Hoch | |
| [Neptune's Pride – Triton Codex](https://triton.ironhelmet.com/help/intro) | Regelwerk | Hoch | |
| [Lanchester-Modelle, FSU](https://www.math.fsu.edu/~mesterto/NewCourses/MAP5932/2016/Notes/lecture02.pdf) | Hochschulskript | Hoch | |
| [SteamDB – Eufloria HD](https://steamdb.info/app/221180/charts), [Planets Under Attack](https://steamdb.info/app/218510/charts) | Datendienst | Hoch | |
| [Steam – Mushroom Wars](https://store.steampowered.com/app/431250), [Mushroom Wars 2](https://store.steampowered.com/app/457730), [Thronefall](https://store.steampowered.com/app/2239150), [OpenFront](https://store.steampowered.com/app/3560670), [Relentless Expanse](https://store.steampowered.com/app/3229480), [Auralux: Constellations](https://store.steampowered.com/sub/94414) | Shop | Hoch bis Mittel | Zahlen schwanken je Sprachfilter; Werbetexte |
| [GamesMarket – Thronefall](https://www.gamesmarket.global/indie-hit-thronefall-sells-over-one-million-copies-588b03986d04328e71544cbcb1d1b454/) | Fachmedium | Hoch | Herstellerangabe |
| [PC Gamer UK – Neptune's Pride](https://www.pcgamer.com/uk/neptune-s-pride/) | Medien | Hoch | |
| [OpenFront – GitHub](https://github.com/openfrontio/OpenFrontIO) | Quellcode | Hoch | |
| Wikipedia: [Galcon](https://en.wikipedia.org/wiki/Galcon), [Galcon 2](https://en.wikipedia.org/wiki/Galcon_2), [Mushroom Wars](https://en.wikipedia.org/wiki/Mushroom_Wars), [Mushroom Wars 2](https://en.wikipedia.org/wiki/Mushroom_Wars_2), [Planets Under Attack](https://en.wikipedia.org/wiki/Planets_Under_Attack), [Eufloria](https://en.wikipedia.org/wiki/Eufloria), [Rise of Nations](https://en.wikipedia.org/wiki/Rise_of_Nations), [Sins of a Solar Empire](https://en.wikipedia.org/wiki/Sins_of_a_Solar_Empire) | Enzyklopädie | Mittel | Teils Belegmängel |
| [Generals.io als RL-Umgebung](https://arxiv.org/html/2507.06825v2) | Preprint | Mittel | Nicht begutachtet |
| [Clash of Dots zu State.io – PocketGamer.biz](https://www.pocketgamer.biz/hypercasual-flop-clash-of-dots-hit-stateio/) | Publisher-Gastbeitrag | Mittel | Eigendarstellung; Kausalität nicht belegt |
| [Übernahme Mushroom-Wars-Studio – PocketGamer.biz](https://www.pocketgamer.biz/azur-games-acquires-mushroom-wars-development-studio) | Fachmedium | Mittel | Zahlen vom Käufer |
| [App2Top-Interview Zillion Whales (2016)](https://wnhub.io/news/other/item-11782) | Interview | Mittel | Eigenangabe |
| [80.lv – Auralux (2015)](https://80.lv/articles/an-indie-game-set-to-fail-grossed-800000) | Medien | Mittel | Nach Polygon |
| [AppMagic – State.io](https://appmagic.rocks/google-play/state-io-conquer-the-world/io.state.fight/info/?hl=en) | Marktdatendienst | Mittel | |
| [Metacritic – Eufloria iOS](https://legacy.prod.metacritic.com/game/ios/eufloria/details) | Aggregator | Mittel | |
| [Steambase – Galcon 2](https://steambase.io/apps/294160), [Planets Under Attack](https://steambase.io/apps/planets-under-attack); [Datahumble – Spacecom](https://datahumble.com/spacecom-263860) | Datendienste | Mittel | |
| [GameSpot – Spacecom](https://www.gamespot.com/reviews/spacecom-review/1900-6415889/), [GamesRadar – Eufloria](https://www.gamesradar.com/eufloria-review), [Cubed3 – Mushroom Wars](https://www.cubed3.com/games/reviews/pc/mushroom-wars), [Jay is Games – Phage Wars 2](https://jayisgames.com/review/phage-wars-2.php), [AppSpy – Tentacle Wars](https://www.appspy.com/tentacle-wars-review) | Medien | Mittel | |
| [Indie Game Pod – Galcon (2009)](https://www.indiegamepod.com/?p=1198), [TouchArcade – Subterfuge](https://toucharcade.com/games/subterfuge) | Interview, Shop-Eintrag | Mittel | Auszeichnungen laut Eigenangabe |
| [Company of Heroes – Giant Bomb](https://giantbomb.com/wiki/Games/Company_of_Heroes), [Sins of a Solar Empire II – Stardock](https://stardock.atlassian.net/wiki/spaces/SSEFW/pages/1354825758), [Rise of Nations – GameSpot](https://gamespot.com/reviews/rise-of-nations-review/1900-6028705/) | Wiki, Entwickler, Medien | Mittel bis Hoch | |
| [Feedback Loops – Chemeketa Reader](https://computerscience.chemeketa.edu/cis125greader/MechanicsDynamics/FeedbackLoops.html) | Lehrmaterial | Mittel | |
| [Raijin – OpenFront](https://raijin.gg/app/3560670/OpenFront), [ActivePlayer – OpenFront](https://activeplayer.io/?p=10059), [SteamSpy – Planets Under Attack](https://steamspy.com/app/218510), [SteamSpy – Spacecom](https://steamspy.com/app/263860), [steamdata.ai – Spacecom](https://steamdata.ai/game/263860), [WASDland – Mushroom Wars 2](https://wasdland.com/game/mushroom-wars-2-457730), [Vaporlens – Mushroom Wars 2](https://vaporlens.app/app/457730/mushroom_wars_2) | Schätzdienste, KI-Auswertung | Niedrig | Nur als Größenordnung; widersprechen sich teils |
| [Neptune's Pride 2 – Medium](https://medium.com/the-games-ive-played/neptunes-pride-2-triton-a43df58080d3) | Blog | Niedrig | Einzelmeinung |

Grauzonen: Pocket Gamers Urteil zu Galcon 2 und die Joystick-Wertung zu Planets Under Attack sind über Wikipedia zitiert. Der Galcon-Stealth-Modus ist nur durch eine schwache Sekundärquelle belegt.
