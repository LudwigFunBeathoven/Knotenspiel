# Knotenspiel – Hinweise für Claude Code

Echtzeit-Strategiespiel im Browser (Galcon-artig): Planeten produzieren Schiffe, der Spieler sendet Flotten per Maus und erobert Planeten.

Verbindliche Anforderungen: `docs/anforderungen-n7.md` (Teil 7, aktuell). Frühere Teile: `docs/anforderungen-n1-prototyp.md`, `-n2.md` bis `-n6.md`; Ergebnisse `docs/ergebnis-n1.md` bis `-n7.md`, Versuche `docs/versuch-routen.md`, `docs/versuch-cluster.md`. Hintergrund: `docs/konzept.md`. Stand: `docs/STAND.md`.

## Befehle

- `npm install` – Abhängigkeiten
- `npm run dev` – Entwicklungsserver
- `npm test` – alle Unit-Tests (Vitest)
- `npm run build` – Typprüfung und Produktions-Build nach `dist/`
- `npm run check` – Tests und Build
- `npm run check:t2` – Teststufe T2 ab N2.3 (zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe)
- `npm run sim -- --size m --ai hard,easy --runs 100 --seed 1` – Bot-Runner; `npm run sim:ladder` – KI-Leiter (T3), Berichte in `docs/sim/`. Optionen: `--space <Faktor>`, `--no-siege-production`, `--out <Ordner>`, `--build <s>`, `--no-upgrade a|b|ab`, `--types-only shipyard a|b|ab`, `--escalation-per-planet <Anteil>`, `--no-tower`, `--no-strength`, `--own-factor <Faktor>`, `--tower-rate <s1>,<s2>`, `--relay-variant own|staging|fast`, `--build-scaling flat|linear`, `--profile tall [a|b] --tall-planets <n>`, `--tall-probe`, `--no-presets`, `--economy w0|w1|w2|w3`, `--tower-targets <s1>,<s2>`, `--check` (Invarianten nach jedem Tick), `--workers <n>` (Standard: Kerne − 1), `--name <Zusatz>`
- `npx vite-node tools/endurance.ts` – Dauertest (REQ-N6.12): 2.016 KI-Partien mit Invariantenprüfung, 200 Partien mit Zufallsbefehlen; Bericht `docs/sim/n6-dauertest/`

## Architektur

- `src/sim` – reine Spiellogik. Kein DOM, keine Uhrzeit; Zufall nur über `src/sim/rng.ts` (Test verbietet `Math.random` in sim, ai, gen). Läuft in Node.
- `src/render` – Canvas-2D-Darstellung. Liest den Zustand, ändert ihn nie.
- `src/input` – Maus. `gesture.ts` ist die DOM-freie Zustandsmaschine der Sendegeste (Laden, einzige Sendegeste), `mouse.ts` der DOM-Adapter.
- `src/ui` – DOM-Overlay (Schaltflächen, Siegbildschirm).
- `src/data` – Testkarte (`map-01.json`) und Tutorial-Missionen als JSON. Karten werden beim Laden geprüft (`src/sim/map.ts`).
- `src/gen` – Kartengenerator (Pipeline: Sektor platzieren → drehen → Werte → Routen → Prüfung); Clusterlayout (Standard für Mittel und Groß, E23) in `clusters.ts`.
- `src/ai` – Gegner-KI; Flugzeiten nur über `paths.ts`. Lagebild `situation.ts` (Engpasswert je Karte, Front/Hinterland je Entscheidung), Zeitleiste `forecast.ts` (nutzt `siegeTick`/`productionTick` der Simulation), Umverteilung `redistribute.ts`, Netzhilfen `network.ts`.
- Planetentypen (Teil 5): `src/sim/upgrade.ts` – Typ und Stufe (`rateOf`, `capOf`), Kosten mit Aufschlag je Planet, Befehl `orderUpgrade` (einzige Stelle für Baubefehle: Typwahl, Stufe, Typwechsel, Hauptplanet-Stufe, Verlegung/Neuwahl), Bau je Tick, Verlust bei Eroberung (`captureLoss`, auch in der Zeitleiste). `src/sim/types-effects.ts` – Kampfkraft der Festung (`defenderStrength`, in `siegeTick`), Relaisnetz (`boostedRoutes`, folgt `state.version`). `src/sim/tower.ts` – Turm der Festung. Vorgegebene Typen im Generator: `src/gen/presets.ts`. Werte in `config.upgrade` und `config.types`.
- Routen: `src/sim/routes.ts` – Routennetz (Gabriel-Graph), Topologie je Karte, Wegplanung, Tempo je Abschnitt (`config.routes`); `src/sim/route-battle.ts` – Gefechte auf Routen (Blockade, Anschluss).
- `src/game` – Spielverwaltung (Simulation + KI + Statistik) für Browser und Bot-Runner; `clock.ts` Spielgeschwindigkeit. `chaos.ts` Zufallsbefehle für den Robustheitstest.
- Prüfungen (Teil 6): `src/sim/invariants.ts` (Invarianten nach jedem Tick, `MatchOptions.check`), `src/sim/checksum.ts` (Prüfsumme über den Zustand).
- Tutorial (Teil 7): `src/tutorial/` ohne Spielregeln – `facts.ts` (Fakten aus Ereignissen, Befehlen, Eingaben), `steps.ts` (Schrittmaschine), `advisor.ts` (Berater Mission 4), `mission.ts` (Lauf einer Mission), `progress.ts` (Freischaltung in `localStorage`). Missionen deklarativ in `src/data/missions/` (Karten-JSON, Schritte als Bedingungen, Wellen, Sperren); Missionsskript `src/game/mission-script.ts` (sendet nur über `send()`). Browser: `src/ui/mission-session.ts`, `src/ui/mission-ui.ts`, Ring und Hand `src/render/tutorial.ts`.
- `tools/` – Bot-Runner (`vite-node`); `parallel.ts` verteilt eine Serie auf Teilprozesse (`sim-worker.ts`), Ergebnisse unabhängig von der Workerzahl.
- `src/config.ts` – alle Spielwerte, `src/config-types.ts` ihre Typen. Simulationsfunktionen bekommen die Konfiguration als Parameter.
- `src/main.ts` – Verdrahtung und Hauptschleife.
- `tests/` – Vitest, je Modul eine Datei.

Regeln:

- Simulation im festen Takt (`tickRate`, 20 Ticks/s), entkoppelt von der Bildrate.
- Flotten sind zusammengefasste Objekte; einzelne Schiffe gibt es nur in der Darstellung.
- Sendungen entstehen nur über `send()` in `src/sim/send.ts`, Ausbau und Hauptstadt nur über `orderUpgrade()` in `src/sim/upgrade.ts` (Eingabe, KI, Bot-Runner). Dort liegt die Prüfung gültiger Befehle.
- Produktion und Obergrenze immer über `rateOf`/`capOf` (Typ und Stufe), nie direkt aus der Größe.
- Wer Besitz, Typ oder Stufe außerhalb der Simulation ändert (Tests), erhöht `state.version` (Relaisnetz).
- Ablauf je Tick: Befehle → Bewegen → Türme → Routengefechte → Planetengefechte → Bau → Produktion → Ende.
- Die Simulation meldet je Tick Ereignisse in `state.events` (Start, Ankunft, Gefechte, Bau, Turmtreffer). Effekte (`src/render/fx.ts`) lesen nur diese Ereignisse und ändern den Zustand nie.
- Flotten ziehen nur durch eigene Planeten (kein Durchflug); feindliche Flotten auf derselben Route kämpfen über Zeit und blockieren die Route.
- Gleichstände hängen nie von der Listenreihenfolge ab (REQ-N6.13): Turm und Belagerung wählen in kanonischer Reihenfolge nach Besitzer, rotiert mit Tick; gleich starke Angreifer vernichten sich bei der Eroberung.
- URL-Parameter: `?fx=0|1`, `?debug=1`, `?build=2..5` (`src/ui/params.ts`); `?size=s|m|l&ai=easy|normal|hard&seed=<Zahl>`, `?mission=1..4` (`src/ui/settings.ts`).
- Das Tutorial ändert den Zustand nie; Sperren wirken nur in der Eingabe (`applyLocks`). Tutorial-Texte nennen Spielwerte nur über Platzhalter aus der Konfiguration (`fillText`).
- Tests pinnen Spielwerte in `tests/helpers.ts`; Abstimmungen der Konfiguration brechen keine Regeltests.
- Keine Datei über etwa 400 Zeilen.
- Code und Bezeichner auf Englisch, Oberflächentexte und Dokumente auf Deutsch.
- Nichts auf Vorrat bauen; Erweiterungen folgen den Anforderungsteilen.

## Arbeitsweise

- Teil 1: `proto-0.1`, `N1.<n>`. Teil 2: `proto-0.2`, `N2.<n>`. Teil 3: `proto-0.3`, `N3.<n>`. Teil 4: `proto-0.4`, `N4.<n>`. Teil 5: `proto-0.5`, `N5.<n>`. Teil 6: `proto-0.6`, `N6.<n>`. Teil 7: Branch `proto-0.7` (von `main`), Commits `N7.<n>`; Halt nach N7.6 für den Spieltest. Übernahme nach `main` gibt der PO frei; jeder Push auf `main` veröffentlicht über GitHub Pages.
- Jedes Inkrement endet mit Commit und aktualisierter `docs/STAND.md`.

## Teststufen

- T1: Unit-Tests der geänderten Module
- T2: alle Unit-Tests, erfolgreicher Build, 20 Bot-Partien Mittel gegen Mittel je Größe (`npm run check:t2`) – Standard
- T3: wie T2, dazu die vollständige KI-Leiter (`npm run sim:ladder`)
