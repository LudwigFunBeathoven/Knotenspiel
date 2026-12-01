# Knotenspiel – Hinweise für Claude Code

Echtzeit-Strategiespiel im Browser (Galcon-artig): Planeten produzieren Schiffe, der Spieler sendet Flotten per Maus und erobert Planeten.

Verbindliche Anforderungen: `docs/anforderungen-n4.md` (Teil 4, aktuell). Frühere Teile: `docs/anforderungen-n1-prototyp.md`, `-n2.md`, `-n3.md`; Ergebnisse `docs/ergebnis-n1.md` bis `-n3.md`, Versuche `docs/versuch-routen.md`, `docs/versuch-cluster.md`. Hintergrund: `docs/konzept.md`. Stand: `docs/STAND.md`.

## Befehle

- `npm install` – Abhängigkeiten
- `npm run dev` – Entwicklungsserver
- `npm test` – alle Unit-Tests (Vitest)
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run check` – Tests und Build
- `npm run check:t2` – Teststufe T2 ab N2.3 (zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe)
- `npm run sim -- --size m --ai hard,easy --runs 100 --seed 1` – Bot-Runner; `npm run sim:ladder` – KI-Leiter (T3), Berichte in `docs/sim/`. Optionen: `--space <Faktor>`, `--no-siege-production`, `--out <Ordner>`, `--escalation <Anteil>`, `--level-loss 1|all`, `--capital-loss final|rebuild`, `--build <s>`, `--no-upgrade a|b|ab`, `--name <Zusatz>`

## Architektur

- `src/sim` – reine Spiellogik. Kein DOM, keine Uhrzeit; Zufall nur über `src/sim/rng.ts` (Test verbietet `Math.random` in sim, ai, gen). Läuft in Node.
- `src/render` – Canvas-2D-Darstellung. Liest den Zustand, ändert ihn nie.
- `src/input` – Maus. `gesture.ts` ist die DOM-freie Zustandsmaschine der Sendegeste (Laden, einzige Sendegeste), `mouse.ts` der DOM-Adapter.
- `src/ui` – DOM-Overlay (Schaltflächen, Siegbildschirm).
- `src/data` – Übungskarte als JSON. Karten werden beim Laden geprüft (`src/sim/map.ts`).
- `src/gen` – Kartengenerator (Pipeline: Sektor platzieren → drehen → Werte → Routen → Prüfung); Clusterlayout (Standard für Mittel und Groß, E23) in `clusters.ts`.
- `src/ai` – Gegner-KI; Flugzeiten nur über `paths.ts`. Lagebild `situation.ts` (Engpasswert je Karte, Front/Hinterland je Entscheidung), Zeitleiste `forecast.ts` (nutzt `siegeTick`/`productionTick` der Simulation), Umverteilung `redistribute.ts`, Netzhilfen `network.ts`.
- Ausbau und Hauptstadt: `src/sim/upgrade.ts` – Multiplikator (`rateOf`, `capOf`), Kosten mit Aufschlag, Befehl `orderUpgrade` (einzige Stelle für Ausbaubefehle, mit Prüfung), Bau je Tick, Verlust bei Eroberung (`captureLoss`, auch in der Zeitleiste). Werte in `config.upgrade`.
- Routen: `src/sim/routes.ts` – Routennetz (Gabriel-Graph), Topologie je Karte, Wegplanung, Tempo je Abschnitt (`config.routes`); `src/sim/route-battle.ts` – Gefechte auf Routen (Blockade, Anschluss).
- `src/game` – Spielverwaltung (Simulation + KI + Statistik) für Browser und Bot-Runner; `clock.ts` Spielgeschwindigkeit.
- `tools/` – Bot-Runner (`vite-node`).
- `src/config.ts` – alle Spielwerte. Simulationsfunktionen bekommen die Konfiguration als Parameter.
- `src/main.ts` – Verdrahtung und Hauptschleife.
- `tests/` – Vitest, je Modul eine Datei.

Regeln:

- Simulation im festen Takt (`tickRate`, 20 Ticks/s), entkoppelt von der Bildrate.
- Flotten sind zusammengefasste Objekte; einzelne Schiffe gibt es nur in der Darstellung.
- Sendungen entstehen nur über `send()` in `src/sim/send.ts`, Ausbau und Hauptstadt nur über `orderUpgrade()` in `src/sim/upgrade.ts` (Eingabe, KI, Bot-Runner). Dort liegt die Prüfung gültiger Befehle.
- Produktion und Obergrenze immer über `rateOf`/`capOf` (Ausbaustufe und Hauptstadt), nie direkt aus der Größe.
- Die Simulation meldet je Tick Ereignisse in `state.events` (Start, Ankunft, Gefechte). Effekte (`src/render/fx.ts`) lesen nur diese Ereignisse und ändern den Zustand nie.
- Flotten ziehen nur durch eigene Planeten (kein Durchflug); feindliche Flotten auf derselben Route kämpfen über Zeit und blockieren die Route.
- URL-Parameter: `?fx=0|1`, `?debug=1` (`src/ui/params.ts`); `?size=uebung|s|m|l&ai=easy|normal|hard&seed=<Zahl>` (`src/ui/settings.ts`).
- Tests pinnen Spielwerte in `tests/helpers.ts`; Abstimmungen der Konfiguration brechen keine Regeltests.
- Keine Datei über etwa 400 Zeilen.
- Code und Bezeichner auf Englisch, Oberflächentexte und Dokumente auf Deutsch.
- Nichts auf Vorrat bauen; Erweiterungen folgen den Anforderungsteilen.

## Arbeitsweise

- Teil 1: `proto-0.1`, `N1.<n>`. Teil 2: `proto-0.2`, `N2.<n>`. Teil 3: `proto-0.3`, `N3.<n>`. Teil 4: Branch `proto-0.4` (von `main`), Commits `N4.<n>`. Übernahme nach `main` und Deployment gibt der PO frei.
- Jedes Inkrement endet mit Commit und aktualisierter `docs/STAND.md`.

## Teststufen

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe (`npm run check:t2`) – Standard
- T3: wie T2, dazu die vollständige KI-Leiter (`npm run sim:ladder`)
