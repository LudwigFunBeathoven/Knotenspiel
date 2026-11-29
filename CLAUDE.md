# Knotenspiel – Hinweise für Claude Code

Echtzeit-Strategiespiel im Browser (Galcon-artig): Planeten produzieren Schiffe, der Spieler sendet Flotten per Maus und erobert Planeten.

Verbindliche Anforderungen: `docs/anforderungen-n1-prototyp.md`. Hintergrund: `docs/konzept.md`. Stand: `docs/STAND.md`.

## Befehle

- `npm install` – Abhängigkeiten
- `npm run dev` – Entwicklungsserver
- `npm test` – alle Unit-Tests (Vitest)
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run check` – Teststufe T2 (Tests und Build)

## Architektur

- `src/sim` – reine Spiellogik. Kein DOM, keine Uhrzeit, kein Zufall. Läuft in Node (Tests, später Bots).
- `src/render` – Canvas-2D-Darstellung. Liest den Zustand, ändert ihn nie.
- `src/input` – Maus; erzeugt Befehle für die Simulation.
- `src/ui` – DOM-Overlay (Schaltflächen, Siegbildschirm).
- `src/data` – Karten als JSON. Werden beim Laden geprüft (`src/sim/map.ts`).
- `src/config.ts` – alle Spielwerte. Simulationsfunktionen bekommen die Konfiguration als Parameter.
- `src/main.ts` – Verdrahtung und Hauptschleife.
- `tests/` – Vitest, je Modul eine Datei.

Regeln:

- Simulation im festen Takt (`tickRate`, 20 Ticks/s), entkoppelt von der Bildrate.
- Flotten sind zusammengefasste Objekte; einzelne Schiffe gibt es nur in der Darstellung.
- Keine Datei über etwa 400 Zeilen.
- Code und Bezeichner auf Englisch, Oberflächentexte und Dokumente auf Deutsch.
- Nichts auf Vorrat bauen; Erweiterungen folgen den Anforderungsteilen.

## Arbeitsweise

- Branch `proto-0.1`, Commits `N1.<n>`. Übernahme nach `main` und Deployment gibt der PO frei.
- Jedes Inkrement endet mit Commit und aktualisierter `docs/STAND.md`.

## Teststufen

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests und ein erfolgreicher Build (`npm run check`) – Standard
