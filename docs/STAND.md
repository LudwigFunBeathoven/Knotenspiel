# Stand Knotenspiel

Branch `proto-0.1` · letztes Inkrement: **N1.2** · Teststufe T2: grün (39 Tests, Build erfolgreich)

## Inkremente

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N1.1 | fertig | Gerüst (Vite, TypeScript, Vitest), `CLAUDE.md`, Ordnerstruktur, CI-Workflow (Tests und Build, ohne Deployment), Kartenlader mit Prüfung, statische Darstellung der Karte |
| N1.2 | fertig | Produktion mit Obergrenze, Senden per Ziehen, Flug, Kampf, Eroberung, passiver Gegner, Sieg und Neustart |

## Anforderungen

| REQ | Stand | Bot-Tests |
| --- | --- | --- |
| N1.01 Karte | umgesetzt | `tests/map.test.ts` |
| N1.02 Produktion mit Obergrenze | umgesetzt; Raten halbiert (0,25 / 0,5 / 0,75 je Sekunde) | `tests/production.test.ts` |
| N1.03 Senden per Maus | umgesetzt; Ziehen mit gestrichelter Linie und Zielmarkierung, Loslassen auf leerer Fläche bricht ab | `tests/fleet.test.ts` (Anzahl), `tests/hit-test.test.ts` |
| N1.04 Flug, Kampf, Eroberung | umgesetzt; längste Strecke 6,0 s | `tests/fleet.test.ts` |
| N1.05 Passiver Gegner | umgesetzt; Schalter `enemyProduces` | `tests/step.test.ts` |
| N1.06 Sieg und Neustart | umgesetzt; Siegbildschirm mit Spieldauer, Neustart jederzeit | `tests/step.test.ts` |
| N1.07 Darstellung | umgesetzt; Ring um eigene und gegnerische Planeten zeigt Füllstand, geschlossen = voll | – |

[Mensch]-Kriterien sind nicht geprüft; sie warten auf den Spieltest des PO.

## Hinweise

- Kein Deployment; der Workflow testet und baut nur.
- Partiedauer liegt nach Messung unter dem Ziel von 2–4 Minuten; siehe `docs/bericht-n1.md`.
- Ergebnis für das Projekt samt Spieltest-Feedback und Entwurf REQ-N1.08 (Senden durch Laden): `docs/ergebnis-n1.md`.
