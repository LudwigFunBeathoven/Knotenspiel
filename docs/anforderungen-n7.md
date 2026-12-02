# Anforderungen Knotenspiel, Teil 7: Tutorial, Festung, Wirtschaft der Typen (Prototyp v0.7)

Fassung 1 · Stand: 02.12.2026 · Product Owner: Nick · Umsetzung: Claude Code · Grundlage: `docs/ergebnis-n6.md` (E83–E87), `docs/STAND.md`, `docs/konzept.md`, Vorbild `klammerfront/anforderungen-tutorial.md` (Projekt)

Kürzel dieses Teils: REQ-N7, Commits `N7.<n>`, Branch `proto-0.7`.

## 1. Ziel und Umfang

Teil 7 hat drei Phasen in einem Durchlauf:

- **Phase A, Typen:** Festung und Relais erhalten eine neue Wirtschaft (E85). Die Festung der Stufe 2 beschießt mehrere Flotten gleichzeitig. Die Werte stehen fest, bevor das Tutorial sie erklärt.
- **Phase B, Tutorial:** Vier Missionen führen in die Grundmechaniken ein. Sie ersetzen die Übungskarte.
- **Phase C, Test und Veröffentlichung:** Spieltest mit einem Erstspieler, Korrekturen, Übernahme nach `main` als v0.7.0.

Leitfragen:

1. **Lohnen Festung und Relais nach E85?** Mittel mit allen Typen schlägt Mittel nur mit Werften auf Mittel und Groß.
2. **Lernt ein neuer Spieler das Spiel aus den vier Missionen?** Ein Erstspieler schließt die Missionen 1–3 ohne Hilfe von außen ab und gewinnt Mission 4 in höchstens zwei Versuchen.
3. **Ist der Stand veröffentlichungsreif?** Invarianten, Dauertest und Spieltest wie in Teil 6.

Im Umfang:

- Wirtschaft von Festung und Relais in zwei Varianten gemessen, eine gewählt (E89)
- Festung Stufe 2 mit Mehrfachziel (E90)
- Leiter und Messläufe
- Tutorial mit vier Missionen, Schrittführung, Missionsskript, Berater in Mission 4
- Startbildschirm: Tutorial statt Übungskarte; Freischaltung und Fortschritt
- Tests der Missionen, Messung der Schrittzeiten (Soll), Spieltest, Veröffentlichung

Nicht im Umfang:

- Reaktor, Forschungsplanet, Karten, Hebel gegen weite Reiche (E71–E73)
- Kampagne über das Tutorial hinaus
- Änderungen an Sendegeste, Baumenü, Werft und Hauptplanet
- Deployment

## 2. Arbeitsgrundlagen

- **Vor Beginn lesen:** `CLAUDE.md`, `docs/STAND.md`, `docs/ergebnis-n6.md`, dieses Dokument.
- **Voraussetzung:** `proto-0.7` zweigt von `main` (v0.6.0) ab.
- **Spieltest v0.6 (E83, Soll):** Der PO füllt `docs/spieltest-n6.md` möglichst vor Beginn von Phase B aus. Das Tutorial lehrt die Bedienung; Bedienfehler, die der Spieltest findet, sollen vorher behoben sein. Befunde der Klasse A gehen in N7.1 ein. Fehlt der Spieltest bei Beginn von Phase B, arbeitet Claude Code weiter und vermerkt das im Ergebnis.
- **Ausgangsstand:** Leiter `docs/sim/2026-12-01-leiter.md`. Mittel mit allen Typen gegen Mittel nur Werften: 55 % auf Mittel, 46 % auf Groß.
- **Regeln aus `CLAUDE.md` gelten:** Sendungen nur über `send()`, Baubefehle nur über `orderUpgrade()`, Zufall nur über `rng.ts`, Gleichstände unabhängig von der Listenreihenfolge, keine Datei über etwa 400 Zeilen.
- **Varianten:** Wahl nach der genannten Regel, Begründung im Ergebnisdokument, verworfene Varianten nur als Konfigurationswert erhalten.
- **Zahlen in Texten:** Tutorial- und Beratertexte, die Spielwerte nennen, beziehen sie aus der Konfiguration (wie `src/ui/effect-text.ts`). Spätere Abstimmungen machen das Tutorial damit nicht falsch.

## 3. Anforderungen

Akzeptanzkriterien: [Bot] prüfen Tests oder Bot-Läufe, [Mensch] prüft ein Spieltest.

| REQ | Titel | Phase | Priorität | Inkrement |
| --- | --- | --- | --- | --- |
| N7.01 | Wirtschaft von Festung und Relais | A | Muss | N7.1 |
| N7.02 | Festung Stufe 2: Mehrfachziel | A | Muss | N7.1 |
| N7.03 | Leiter und Messläufe | A | Muss | N7.2 |
| N7.04 | Tutorial-Rahmen und Startbildschirm | B | Muss | N7.3 |
| N7.05 | Schrittführung | B | Muss | N7.3 |
| N7.06 | Mission 1: Flotten und Eroberung | B | Muss | N7.3 |
| N7.07 | Mission 2: Hauptplanet | B | Muss | N7.4 |
| N7.08 | Mission 3: Planetentypen | B | Muss | N7.4 |
| N7.09 | Mission 4: Bewährung mit Berater | B | Muss | N7.5 |
| N7.10 | Missionsende und Freischaltung | B | Muss | N7.5 |
| N7.11 | Technik und Invarianten | B | Muss | N7.3–N7.5 |
| N7.12 | Tests der Missionen | C | Muss | N7.6 |
| N7.13 | Messung im Tutorial | C | Soll | N7.6 |
| N7.14 | Spieltest | C | Muss | Halt nach N7.6 |
| N7.15 | Korrekturen und Dokumentation | C | Muss | N7.7 |
| N7.16 | Übernahme nach `main` | C | Muss | N7.8 |

**Phase A: Typen**

### REQ-N7.01 Wirtschaft von Festung und Relais

Befund Teil 6: Keine Turm- oder Relaisvariante brachte Mittel mit allen Typen auf Groß über 46 %. Der Hebel ist die Wirtschaft (E85).

| Variante | Produktion je Stufe | Obergrenze je Stufe |
| --- | --- | --- |
| W0 (Ausgang v0.6) | +10 % | +20 % |
| W1 | +10 % | +30 % |
| W2 | +15 % | +20 % |
| W3 | +15 % | +30 % |

- Gilt für Festung und Relais gleich. Werft und Hauptplanet bleiben.
- **Wahlregel:** die schwächste Variante (Reihenfolge W1, W2, W3), mit der Mittel mit allen Typen Mittel nur mit Werften auf Mittel und Groß zu mindestens 55 % schlägt. Erreicht keine das Ziel, gilt W3, und das Ergebnisdokument nennt den Abstand.
- Die Werft darf dabei nicht unattraktiv werden: Bei Mittel bleibt der Werftanteil im Typmix über 50 %.
- [Bot] Tests: Produktion und Obergrenze je Stufe aus der Konfiguration.

### REQ-N7.02 Festung Stufe 2: Mehrfachziel

- Stufe 2 beschießt bis zu drei feindliche Gruppen gleichzeitig (E90). Die Feuerrate von 3 Schiffen pro Sekunde verteilt sich gleichmäßig auf die Ziele: bei drei Zielen je 1 Schiff/s, bei zwei je 1,5, bei einem 3.
- Zielwahl: die kleinsten Gruppen im Radius, wie bisher; Gleichstände nach der kanonischen Regel aus REQ-N6.13 (Besitzer, rotiert mit Tick).
- Stufe 1 bleibt bei einem Ziel. Reichweite 100 / 140 und Kampfkraft bleiben.
- Konfiguration `types.fortress.towerTargets: [1, 3]`; Bot-Runner `--tower-targets <s1>,<s2>`.
- Darstellung: je Ziel ein eigener Schussstrahl (Ereignis `tower-hit` je Treffer wie bisher).
- KI: Mittel und Schwer rechnen das Mehrfachziel in den erwarteten Turmverlust ein (`towerAware`). Schwer bewertet Turmtreffer weiter über den Verkehr der letzten 60 s.
- [Bot] Tests: Verteilung der Schüsse bei 1, 2, 3 und 4 Zielen; Gleichstand unabhängig von der Flottenliste; Summe der Treffer je Sekunde gleich der Feuerrate.
- [Bot] Kennzahl: Turmtreffer je Festung und Minute, gegen v0.6.

### REQ-N7.03 Leiter und Messläufe

- **Messlauf `n7-wirtschaft`:** W0–W3 mit Mehrfachziel, Paarung Mittel – Mittel nur Werften, je 200 Partien auf Mittel und Groß. Wahl nach REQ-N7.01.
- **Messlauf `n7-turm`:** Mehrfachziel an / aus mit der gewählten Wirtschaft, gleiche Paarung; Turmtreffer je Festung und Minute, Entscheidung bei, Dauer.
- **Leiter (T3)** mit den Zielen aus Teil 6. Bekannte Abweichung: „ohne Ausbau“ auf Klein (55 %, Ziel 60 %) bleibt Beobachtung, bis der PO über die Bauzeit auf Klein entscheidet.
- **Tall-Probe** als Beobachtung wie in Teil 6.
- [Bot] Ergebnisdokument mit Begründung der Wahl.

**Phase B: Tutorial**

### REQ-N7.04 Tutorial-Rahmen und Startbildschirm

- Der Startbildschirm bietet „Tutorial“ an der Stelle der Übungskarte. Die Übungskarte entfällt (E94); ihre beiden Hinweise gehen in Mission 1 und 2 auf.
- „Tutorial“ öffnet eine Missionsauswahl mit vier Einträgen: Name, ein Satz Inhalt, Status (offen, geschafft, gesperrt).
- Freischaltung: Mission n+1 öffnet sich nach Abschluss von Mission n. Ein Schalter „Alle freischalten“ öffnet alle Missionen (E95).
- Fortschritt in `localStorage`, Zugriff in `try/catch`. Fehlt der Speicher, sind alle Missionen offen.
- Beim ersten Start eines Browsers ist „Tutorial“ hervorgehoben. Freie Partien bleiben jederzeit wählbar; nichts zwingt ins Tutorial.
- URL-Parameter `?mission=1..4` startet eine Mission direkt (für Tests und Spieltests).
- Jede Mission hat während des Spiels „Mission verlassen“ und „Neu starten“ in der Kopfleiste.

### REQ-N7.05 Schrittführung (Missionen 1–3)

Grundsätze nach dem Klammerfront-Tutorial (E92):

1. **Eine Zeile je Schritt,** höchstens 70 Zeichen, am unteren Rand wie die bisherigen Hinweise.
2. **Im Spiel, ohne Pause.** Kein Modaldialog. Die Partie läuft vom ersten Moment an; Pause und 2× bleiben bedienbar.
3. **Hervorhebung:** pulsierender Ring um das Ziel (Planet, Route oder Schaltfläche), höchstens ein Ziel gleichzeitig, keine Abdunklung. Liegt das Ziel außerhalb des Bildausschnitts, zeigt ein Pfeil am Rand die Richtung.
4. **Vorzeigen:** Für jede neue Geste (Senden mit Halten, Rechteckauswahl, Baumenü) führt eine halbtransparente Hand die Geste einmal vor, bevor die Zeile erscheint. Nur Darstellung; sie löst keinen Befehl aus.
5. **Nur Neues sperren:** Funktionen, die eine Mission noch nicht einführt, sind ausgeblendet (Mission 1: kein Baumenü; Mission 2: nur Hauptplanet-Aktionen). Sonst ist nichts gesperrt. Ein Schritt, der vorzeitig oder auf anderem Weg erfüllt ist, gilt als erledigt und wird übersprungen.
6. **Schritte hängen an Ereignissen** aus `state.events` und an Eingabeereignissen (Baumenü geöffnet, Rechteck gezogen), nie an Zeit allein.
7. **Missionsziel** steht dauerhaft klein in der Kopfleiste („Ziel: Erobere den gegnerischen Planeten“).

### REQ-N7.06 Mission 1: Flotten und Eroberung („Erster Kontakt“)

Handgebaute Karte, 7–8 Planeten, ein passiver Gegnerplanet. Zieldauer: höchstens 4 Minuten.

| # | Ziel | Erledigt bei | Zeile (Entwurf) |
| --- | --- | --- | --- |
| 1 | Senden | erste eigene Sendung | „Halte deinen Planeten gedrückt und ziehe auf das Ziel.“ |
| 2 | Erobern | erster eroberter neutraler Planet | „Mehr Schiffe als die Besatzung erobern den Planeten.“ |
| 3 | Anteil | eine Sendung mit mindestens 75 % | „Je länger du hältst, desto mehr Schiffe fliegen.“ |
| 4 | Routen | Eroberung eines Planeten zwei Routen entfernt | „Schiffe fliegen über Routen, nie durch fremde Planeten.“ |
| 5 | Mehrere Planeten | eine Sendung aus mindestens zwei Planeten | „Ziehe ein Rechteck um mehrere Planeten und sende aus allen.“ |
| 6 | Sieg | gegnerischer Planet erobert | „Erobere den gegnerischen Planeten.“ |

- Schritt 2 liegt auf einem neutralen Planeten, dessen Besatzung ein erster Versuch mit halbem Anteil knapp verfehlt. Das zeigt die Regel, ohne sie lang zu erklären.
- Der Gegner sendet nichts und produziert nicht.

### REQ-N7.07 Mission 2: Hauptplanet („Heimatwelt“)

Handgebaute Karte; der Hauptplanet liegt nah an der Grenze, ein größerer Planet im Hinterland ist als Ziel der Verlegung vorgesehen. Zieldauer: höchstens 5 Minuten.

| # | Ziel | Erledigt bei | Zeile (Entwurf) |
| --- | --- | --- | --- |
| 1 | Baumenü | Baumenü am Hauptplaneten geöffnet | „Klicke kurz auf deinen Hauptplaneten.“ |
| 2 | Ausbau | Hauptplanet Stufe 1 fertig | „Ausbau kostet Schiffe und Zeit und hebt die Produktion.“ |
| 3 | Stufe 2 | Hauptplanet Stufe 2 fertig | „Jede Stufe dauert länger und bringt mehr.“ |
| 4 | Bedrohung | erste feindliche Welle startet | „Der Gegner greift an. Dein Hauptplanet liegt an der Front.“ |
| 5 | Verlegen | Verlegung abgeschlossen | „Verlege den Hauptplaneten ins Hinterland. Das geht nur einmal.“ |
| 6 | Sieg | gegnerischer Planet erobert | „Halte stand und erobere den Gegner.“ |

- **Missionsskript:** Der Gegner sendet in Mission 2 und 3 Wellen nach Plan (Zeitpunkt oder Auslöser, Stärke, Ziel), ausschließlich über `send()`. Schritt 4 startet die erste Welle erst, wenn Schritt 3 erledigt ist, spätestens nach 120 s.
- Die Welle ist so bemessen, dass ein ausgebauter, nicht verlegter Hauptplanet sie knapp hält. Die Verlegung ist damit sinnvoll, aber kein Zwang.
- Wird der Hauptplanet verloren, erscheint die Zeile zur Neuwahl („Wähle einen neuen Hauptplaneten. Er kostet doppelt.“).

### REQ-N7.08 Mission 3: Planetentypen („Spezialisierung“)

Handgebaute Karte mit Hinterland, einem markierten Engpass, einer langen Angriffsroute und einer neutralen Festung als vorgegebenem Typ. Zieldauer: höchstens 7 Minuten.

| # | Ziel | Erledigt bei | Zeile (Entwurf) |
| --- | --- | --- | --- |
| 1 | Werft | Werft fertig | „Eine Werft im Hinterland liefert mehr Schiffe.“ |
| 2 | Festung | Festung am Engpass fertig | „Eine Festung am Engpass hält mit weniger Schiffen.“ |
| 3 | Turm | 10 Turmtreffer gegen die Skriptwelle | „Der Turm trifft jede Flotte in Reichweite.“ |
| 4 | Stufe 2 | Festung Stufe 2 fertig, zweite Welle in drei Gruppen | „Auf Stufe 2 trifft der Turm drei Flotten zugleich.“ |
| 5 | Relais | Relais fertig und eine Sendung über eine beschleunigte Route | „Ein Relais beschleunigt Flüge in seinem Netz und Angriffe.“ |
| 6 | Vorgegebener Typ | neutrale Festung erobert | „Planeten mit Typ sind wertvoll und schwer zu nehmen.“ |
| 7 | Sieg | gegnerischer Hauptplanet erobert | „Erobere den gegnerischen Hauptplaneten.“ |

- Der Typwechsel ist kein Schritt. Er erscheint als einmaliger Hinweis, wenn der Spieler „Typ wechseln“ zum ersten Mal überfährt.
- Die zweite Welle (Schritt 4) kommt in drei Gruppen über verschiedene Routen und macht das Mehrfachziel sichtbar.

### REQ-N7.09 Mission 4: Bewährung mit Berater

- Karte Mittel aus dem Generator mit festem Seed, Gegner Leicht. Claude Code wählt einen Seed mit mindestens einem vorgegebenen Typ in Reichweite des Spielers und einem erkennbaren Engpass und begründet die Wahl im Ergebnis.
- Keine Pflichtschritte, alle Funktionen frei (E93). Ein Berater gibt Hinweise nach Lage:

| Auslöser | Zeile (Entwurf) |
| --- | --- |
| Start | „Nimm zuerst die nahen neutralen Planeten.“ |
| Hauptplanet nach 60 s ohne Ausbau | „Baue deinen Hauptplaneten aus.“ |
| Feindliche Flotte unterwegs zu einem eigenen Planeten, der sie nicht hält | „Angriff auf {Planet}. Schicke Verstärkung.“ |
| Eigener Planet an einem Engpass zur Gegnergrenze ohne Typ | „Eine Festung hier hält den Engpass.“ |
| Eigener Planet seit 20 s an der Obergrenze | „{Planet} ist voll und produziert nicht. Setze die Schiffe ein.“ |
| Eigener Bestand mindestens doppelt so groß wie der des Gegners | „Der Gegner ist schwach. Greif an.“ |
| Hauptplanet verloren | „Wähle einen neuen Hauptplaneten.“ |

- Regeln: höchstens ein Hinweis gleichzeitig, mindestens 20 s Abstand, jeder Auslöser höchstens zweimal je Partie, Hinweis schließt nach 8 s oder per Klick. Ein Klick auf den Hinweis zentriert die Ansicht auf den genannten Planeten.
- Der Berater liest nur den öffentlichen Zustand. Er darf das Lagebild der KI (`src/ai/situation.ts`) lesend nutzen.
- Bei Niederlage: „Erneut versuchen“ mit demselben Seed.
- Zieldauer: höchstens 12 Minuten.

### REQ-N7.10 Missionsende und Freischaltung

- Sieg: Endbildschirm mit Missionsname, Dauer und einem Satz zum Gelernten. Schaltflächen „Nächste Mission“ und „Zur Auswahl“.
- Nach Mission 4: „Freie Partie“ mit vorausgewählt Mittel / Leicht.
- Niederlage in Mission 1–3: „Neu starten“; die Schrittführung beginnt bei Schritt 1, erledigte Gesten werden nicht erneut vorgeführt.

### REQ-N7.11 Technik und Invarianten

- Modul `src/tutorial/` ohne Spielregeln: Schrittmaschine, Berater, Hervorhebung. Es hört auf `state.events` und Eingabeereignisse und ändert den Zustand nie.
- Missionsdefinitionen deklarativ unter `src/data/missions/` (Karte als JSON, geprüft durch `parseMap`; Schritte, Skriptwellen, gesperrte Funktionen, Texte).
- **Missionsskript** als eigener Controller in `src/game/` neben den KI-Stufen: sendet nur über `send()`, deterministisch, ohne `Math.random`.
- **Sperren** wirken in Eingabe und Oberfläche, nicht in der Simulation.
- KI-Partien und Bot-Runner laufen unverändert ohne Tutorial. Ein Test stellt sicher, dass Partien ohne Tutorial dieselbe Prüfsumme liefern wie vor Teil 7, bei gleichen Werten.
- Keine neuen Grafikdateien; Hand, Ring und Pfeil mit Canvas- und CSS-Mitteln.

**Phase C: Test und Veröffentlichung**

### REQ-N7.12 Tests der Missionen

- **Musterlösung je Mission:** eine feste Befehlsfolge, die die Mission in der Simulation gewinnt und alle Schritte in Reihenfolge erledigt. Läuft als Unit-Test.
- **Reihenfolge vertauscht:** Erst Schritt 3 erfüllen, dann Schritt 2: Schritt 3 gilt als erledigt, kein Fehler.
- **Sperren:** In Mission 1 öffnet ein kurzer Klick kein Baumenü; in Mission 2 zeigt das Baumenü nur Hauptplanet-Aktionen.
- **Berater:** Jeder Auslöser feuert in einer konstruierten Lage; Abstand und Höchstzahl werden eingehalten.
- **Mission 4 gewinnbar:** Mittel gegen Leicht auf dem gewählten Seed gewinnt in mindestens 90 % von 100 Partien mit leicht variierten Startbefehlen (Spieler-Seite als Mittel-KI).
- **Browser-Rauchtest:** jede Mission startet über `?mission=n`, Hervorhebung sichtbar, keine Konsolenfehler; Bildschirmfotos unter `docs/screens/v0.7/`.
- Dauertest aus Teil 6 ohne Verstoß.

### REQ-N7.13 Messung im Tutorial (Soll)

- Mit `?debug=1` protokolliert das Tutorial je Schritt die Zeit bis zur Erledigung und die Zahl der Sendungen und Klicks dazwischen, dazu Abbrüche und Neustarts.
- Das Protokoll lässt sich am Endbildschirm als Text kopieren, damit der Spieltest es übernehmen kann.

### REQ-N7.14 Spieltest

Nach N7.6 hält Claude Code an. Bogen `docs/spieltest-n7.md`.

- **Erstspieler (E96):** eine Person, die das Spiel nicht kennt, spielt die Missionen 1–4 ohne Hilfe von außen. Der PO beobachtet und notiert, wo sie hängen bleibt. Das Debug-Protokoll (REQ-N7.13) wird angehängt.
- **PO:** zwei freie Partien Mittel gegen Mittel mit den neuen Werten.
- Fehlerliste mit Klassen A / B / C wie in Teil 6.
- [Mensch] Der Erstspieler schließt Missionen 1–3 ohne Hilfe ab, jede innerhalb der Zieldauer plus 50 %, und gewinnt Mission 4 in höchstens zwei Versuchen.
- [Mensch] Keine Zeile wird als unverständlich notiert; jede beanstandete Zeile wird umformuliert.

### REQ-N7.15 Korrekturen und Dokumentation

- Fehler der Klasse A beheben, Klasse B beheben oder vom PO zurückstellen lassen; Texte aus dem Spieltest überarbeiten.
- `CLAUDE.md` (Teil 7, neue Module, `?mission`, `--tower-targets`), `README.md` (Tutorial), `docs/konzept.md` (Änderungsprotokoll v0.7), `docs/ergebnis-n7.md`, `docs/STAND.md`.

### REQ-N7.16 Übernahme nach `main`

- Freigabekriterien wie REQ-N6.18; Kriterium 4 umfasst den Spieltest mit Erstspieler.
- Pull Request `proto-0.7` → `main`, Merge nach Freigabe durch den PO, Tag `v0.7.0`, GitHub-Release; kein Deployment.

## 4. Entscheidungen

| Nr | Frage | Entscheidung | Status |
| --- | --- | --- | --- |
| E88 | Umfang Teil 7 | Tutorial mit vier Missionen, Festung Mehrfachziel, Wirtschaft von Festung und Relais (E85) | PO |
| E89 | Wirtschaft | Varianten W1–W3, Wahl nach Messlauf | Vorschlag |
| E90 | Festung Stufe 2 | Bis zu drei Ziele zugleich; Feuerrate 3 Schiffe/s verteilt sich auf die Ziele | PO (Verteilung: Vorschlag) |
| E91 | Tutorial | Vier Missionen: Flotten und Eroberung, Hauptplanet und Verlegung, Planetentypen, angeleitete Partie Mittel gegen Leicht | PO |
| E92 | Führung Missionen 1–3 | Eine Zeile je Schritt, Hervorhebung, keine Pause; nur nicht Eingeführtes gesperrt | PO |
| E93 | Mission 4 | Berater nach Lage, keine Pflichtschritte | PO |
| E94 | Übungskarte | Entfällt; ihre Hinweise gehen in Mission 1 und 2 auf | Vorschlag |
| E95 | Freischaltung | Der Reihe nach, mit „Alle freischalten“; freie Partien jederzeit | Vorschlag |
| E96 | Spieltest | Erstspieler plus PO; Halt nach N7.6 | Vorschlag |
| E97 | Kürzel | REQ-N7, `N7.<n>`, `proto-0.7` | Vorschlag |
| E98 | Veröffentlichung | Wie E87, Tag `v0.7.0` | Vorschlag |
| E99–E102 | Ergebnis Teil 7 | Spieltest durch den PO, W3 mit Maßstab Schwer, Schwer – Mittel 54 % bekannt, Merge mit aktivem Pages; siehe `docs/ergebnis-n7.md` | PO |

Weiter gültig: E83 (Spieltest v0.6 wird nachgeholt, hier als Soll vor Phase B), E84 (Grundbauzeit 3 s), E71–E73 (Reaktor, Fraktionsobergrenze, Hebel gegen weite Reiche nach dieser Runde).

## 5. Inkrementplan mit Abbruchregel

| Inkrement | Inhalt | Ergebnis |
| --- | --- | --- |
| N7.1 | Branch, REQ-N7.01 und N7.02 mit Varianten als Konfiguration, Bot-Optionen | Werte messbar |
| N7.2 | REQ-N7.03, Variantenwahl, T3 | Werte stehen fest |
| N7.3 | REQ-N7.04 bis N7.06, Rahmen von N7.11 | Mission 1 spielbar |
| N7.4 | REQ-N7.07, N7.08, Missionsskript | Missionen 2 und 3 spielbar |
| N7.5 | REQ-N7.09, N7.10 | Tutorial vollständig |
| N7.6 | REQ-N7.12, N7.13, Spieltestbogen, T3; **Halt** | Release-Kandidat |
| N7.7 | REQ-N7.15 | Freigabefähiger Stand |
| N7.8 | REQ-N7.16 nach Freigabe | v0.7.0 in `main` |

- Jedes Inkrement endet mit einem spielbaren Commit und aktualisierter `docs/STAND.md`.
- **Streichreihenfolge:** zuerst REQ-N7.13 (Messung), dann die vorführende Hand (REQ-N7.05, Grundsatz 4), dann der Berater auf drei Auslöser (Start, Angriff, Hauptplanet verloren). Phase A und die Missionen 1–3 entfallen nie.
- Teststufe Standard T2; N7.2, N7.6 und N7.7 schließen mit T3.

## 6. Schwache Annahmen

- **Mehrfachziel ist ein kleiner Hebel.** In Teil 6 änderte selbst die Verdreifachung der Feuerrate die Siegquoten nicht. Das Mehrfachziel macht die Festung lesbarer und wirkt gegen verteilte Wellen; die Balance verschiebt vor allem E85.
- **Tutorial vor stabilen Typen:** Reaktor oder Forschungsplanet ändern später Mission 3 oder verlangen eine fünfte Mission. Texte aus der Konfiguration (Abschnitt 2) begrenzen den Aufwand, die Missionskarten nicht.
- **Ein Erstspieler ist eine Stichprobe von eins.** Er zeigt grobe Lücken, keine Quoten. Das Debug-Protokoll macht spätere Tests vergleichbar.
- **Die Bedienung ist nicht menschlich geprüft.** Seit Teil 3 gibt es keinen ausgefüllten Spieltest. Das Tutorial lehrt die Sendegeste in der heutigen Form; ist sie fehleranfällig, lehrt es einen Fehler. Deshalb der Spieltest v0.6 vor Phase B.
- **Mission 4 mit festem Seed** ist beim Wiederholen bekannt. Für ein Tutorial ist das gewollt.
