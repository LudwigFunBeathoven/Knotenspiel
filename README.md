# Knotenspiel

Echtzeit-Strategie im Browser. Planeten produzieren Schiffe; Flotten ziehen über ein Routennetz und erobern neutrale und gegnerische Planeten. Wer zuletzt Planeten hält, gewinnt; Ausbau zu Werft, Festung oder Relais und ein ausbaufähiger Hauptplanet entscheiden mit.

## Steuerung

- **Senden:** Auf einem eigenen Planeten die Maustaste halten – der Anteil der Flotte wächst mit der Haltedauer – und auf das Ziel ziehen. Ein Rechteck auf freier Fläche wählt mehrere eigene Planeten; ein Ziehen von einem davon sendet aus allen. Rechte Maustaste bricht ab.
- **Bauen:** Kurzer Klick auf einen eigenen Planeten öffnet das Baumenü (Typ, Stufe, Typwechsel ⇄, Hauptplanet). Jede Schaltfläche nennt Kosten und Bauzeit; der Satz beim Überfahren beschreibt die Wirkung.
- **Tutorial:** „Tutorial“ auf dem Startbildschirm führt in vier Missionen durch Senden, Hauptplanet, Planetentypen und eine ganze Partie mit Berater. Freie Partien bleiben jederzeit wählbar.
- **Spiel:** Pause und Geschwindigkeit 1× / 2× oben rechts; Seed auf dem Endbildschirm zum Wiederholen.

## Start

```bash
npm install
```

```bash
npm run dev
```

Danach die angezeigte Adresse im Browser öffnen.

Veröffentlicht wird der Build über GitHub Pages: Jeder Push auf `main` baut `dist/` und stellt es bereit (`.github/workflows/pages.yml`). In den Repository-Einstellungen muss unter Pages „Source: GitHub Actions“ gewählt sein.

## URL-Parameter

| Parameter | Wirkung |
| --- | --- |
| `size=uebung\|s\|m\|l` | Karte; mit gültigem Wert startet das Spiel ohne Startbildschirm |
| `ai=easy\|normal\|hard` | Gegner Leicht, Mittel, Schwer |
| `seed=<Zahl>` | Kartenseed |
| `build=<2–5>` | Grundbauzeit in Sekunden (Spieltest) |
| `fx=0\|1` | Effekte aus / an |
| `debug=1` | Debug-Ansicht (Lagebild der KI); im Tutorial Messprotokoll je Schritt |
| `mission=1..4` | Startet eine Tutorial-Mission direkt |

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm test` | Unit-Tests (Vitest) |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run check` | Tests und Build |
| `npm run check:t2` | Teststufe T2: zusätzlich 20 Bot-Partien Mittel gegen Mittel je Größe |
| `npm run sim -- --size m --ai hard,normal --runs 100` | Bot-Runner; Optionen in `CLAUDE.md` |
| `npm run sim:ladder` | KI-Leiter (T3), Bericht unter `docs/sim/` |
| `npx vite-node tools/endurance.ts` | Dauertest mit Invariantenprüfung und Zufallsbefehlen |

## Dokumente

`docs/` enthält Konzept (`konzept.md`), Anforderungen und Ergebnisse je Teil (`anforderungen-n*.md`, `ergebnis-n*.md`), den aktuellen Stand (`STAND.md`), Spieltestbögen und die Berichte des Bot-Runners (`docs/sim/`). Hinweise für die Arbeit mit Claude Code stehen in `CLAUDE.md`.
