# Knotenspiel – Hinweise für Claude Code

Echtzeit-Strategiespiel im Browser (Galcon-artig): Planeten produzieren Schiffe, der Spieler sendet Flotten per Maus und erobert Planeten.

Verbindliche Anforderungen: `docs/anforderungen-n2.md` (Teil 2, aktuell); Teil 1: `docs/anforderungen-n1-prototyp.md`, Ergebnis `docs/ergebnis-n1.md`. Hintergrund: `docs/konzept.md`. Stand: `docs/STAND.md`.

## Befehle

- `npm install` – Abhängigkeiten
- `npm run dev` – Entwicklungsserver
- `npm test` – alle Unit-Tests (Vitest)
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run check` – Teststufe T2 (Tests und Build)

## Architektur

- `src/sim` – reine Spiellogik. Kein DOM, keine Uhrzeit, kein Zufall. Läuft in Node (Tests, später Bots).
- `src/render` – Canvas-2D-Darstellung. Liest den Zustand, ändert ihn nie.
- `src/input` – Maus. `gesture.ts` ist die DOM-freie Zustandsmaschine der Sendegeste (Laden), `mouse.ts` der DOM-Adapter.
- `src/ui` – DOM-Overlay (Schaltflächen, Siegbildschirm).
- `src/data` – Karten als JSON. Werden beim Laden geprüft (`src/sim/map.ts`).
- `src/config.ts` – alle Spielwerte. Simulationsfunktionen bekommen die Konfiguration als Parameter.
- `src/main.ts` – Verdrahtung und Hauptschleife.
- `tests/` – Vitest, je Modul eine Datei.

Regeln:

- Simulation im festen Takt (`tickRate`, 20 Ticks/s), entkoppelt von der Bildrate.
- Flotten sind zusammengefasste Objekte; einzelne Schiffe gibt es nur in der Darstellung.
- Sendungen entstehen nur über `send()` in `src/sim/send.ts` (Eingabe, später KI und Bot-Runner). Dort liegt die Prüfung gültiger Befehle.
- Die Simulation meldet je Tick Ereignisse in `state.events` (Start, Ankunft). Effekte (`src/render/fx.ts`) lesen nur diese Ereignisse und ändern den Zustand nie.
- URL-Parameter: `?send=charge|fixed`, `?fx=0|1` (`src/ui/params.ts`).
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
