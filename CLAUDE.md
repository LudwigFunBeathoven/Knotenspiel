# Knotenspiel – Hinweise für Claude Code

Echtzeit-Strategiespiel im Browser (Galcon-artig): Planeten produzieren Schiffe, der Spieler sendet Flotten per Maus und erobert Planeten.

Verbindliche Anforderungen: `docs/anforderungen-n2.md` (Teil 2, aktuell; Entscheidungen für Teil 3 in `docs/ergebnis-versuch-routen.md`); Teil 1: `docs/anforderungen-n1-prototyp.md`, Ergebnis `docs/ergebnis-n1.md`. Hintergrund: `docs/konzept.md`. Stand: `docs/STAND.md`.

## Befehle

- `npm install` – Abhängigkeiten
- `npm run dev` – Entwicklungsserver
- `npm test` – alle Unit-Tests (Vitest)
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run check` – Tests und Build
- `npm run check:t2` – Teststufe T2 ab N2.3 (zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe)
- `npm run sim -- --size m --ai hard,easy --runs 100 --seed 1` – Bot-Runner; `npm run sim:ladder` – KI-Leiter (T3), Berichte in `docs/sim/`

## Architektur

- `src/sim` – reine Spiellogik. Kein DOM, keine Uhrzeit; Zufall nur über `src/sim/rng.ts` (Test verbietet `Math.random` in sim, ai, gen). Läuft in Node.
- `src/render` – Canvas-2D-Darstellung. Liest den Zustand, ändert ihn nie.
- `src/input` – Maus. `gesture.ts` ist die DOM-freie Zustandsmaschine der Sendegeste (Laden), `mouse.ts` der DOM-Adapter.
- `src/ui` – DOM-Overlay (Schaltflächen, Siegbildschirm).
- `src/data` – Übungskarte als JSON. Karten werden beim Laden geprüft (`src/sim/map.ts`).
- `src/gen` – Kartengenerator (Pipeline: Sektor platzieren → drehen → Werte → Prüfung).
- `src/ai` – Gegner-KI; Flugzeiten nur über `paths.ts`.
- Routen (Versuch): `src/sim/routes.ts` – Routennetz (Gabriel-Graph), Wegplanung, Tempo je Abschnitt (`config.routes`).
- `src/game` – Spielverwaltung (Simulation + KI + Statistik) für Browser und Bot-Runner.
- `tools/` – Bot-Runner (`vite-node`).
- `src/config.ts` – alle Spielwerte. Simulationsfunktionen bekommen die Konfiguration als Parameter.
- `src/main.ts` – Verdrahtung und Hauptschleife.
- `tests/` – Vitest, je Modul eine Datei.

Regeln:

- Simulation im festen Takt (`tickRate`, 20 Ticks/s), entkoppelt von der Bildrate.
- Flotten sind zusammengefasste Objekte; einzelne Schiffe gibt es nur in der Darstellung.
- Sendungen entstehen nur über `send()` in `src/sim/send.ts` (Eingabe, später KI und Bot-Runner). Dort liegt die Prüfung gültiger Befehle.
- Die Simulation meldet je Tick Ereignisse in `state.events` (Start, Ankunft). Effekte (`src/render/fx.ts`) lesen nur diese Ereignisse und ändern den Zustand nie.
- URL-Parameter: `?send=charge|fixed`, `?fx=0|1`, `?debug=1` (`src/ui/params.ts`); `?size=uebung|s|m|l&ai=easy|normal|hard&seed=<Zahl>` (`src/ui/settings.ts`).
- Tests pinnen Spielwerte in `tests/helpers.ts`; Abstimmungen der Konfiguration brechen keine Regeltests.
- Keine Datei über etwa 400 Zeilen.
- Code und Bezeichner auf Englisch, Oberflächentexte und Dokumente auf Deutsch.
- Nichts auf Vorrat bauen; Erweiterungen folgen den Anforderungsteilen.

## Arbeitsweise

- Teil 1: Branch `proto-0.1`, Commits `N1.<n>`. Teil 2: Branch `proto-0.2`, Commits `N2.<n>`. Übernahme nach `main` und Deployment gibt der PO frei.
- Jedes Inkrement endet mit Commit und aktualisierter `docs/STAND.md`.

## Teststufen

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests und ein erfolgreicher Build (`npm run check`) – Standard; ab N2.3 zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe
- T3: wie T2, dazu die vollständige KI-Leiter (ab N2.4)
