# Stand Knotenspiel

Branch `proto-0.1` · letztes Inkrement: **N1.1** · Teststufe T2: grün (12 Tests, Build erfolgreich)

## Inkremente

| Inkrement | Stand | Inhalt |
| --- | --- | --- |
| N1.1 | fertig | Gerüst (Vite, TypeScript, Vitest), `CLAUDE.md`, Ordnerstruktur, CI-Workflow (Tests und Build, ohne Deployment), Kartenlader mit Prüfung, statische Darstellung der Karte |
| N1.2 | offen | Produktion, Senden, Flug, Kampf, Eroberung, passiver Gegner, Sieg und Neustart |

## Anforderungen

| REQ | Stand |
| --- | --- |
| N1.01 Karte | umgesetzt; Prüfung auf genau einen Spieler- und Gegnerplaneten, Überlappung, Lage in der Welt |
| N1.02 Produktion | offen |
| N1.03 Senden | offen |
| N1.04 Flug, Kampf, Eroberung | offen |
| N1.05 Passiver Gegner | offen |
| N1.06 Sieg und Neustart | offen |
| N1.07 Darstellung | Planeten als Kreise in Besitzerfarbe, Größe als Durchmesser, Bestand als Zahl |

## Hinweise

- Die Dokumente lagen auf `main` im Wurzelverzeichnis (mit „(1)“ im Namen) und wurden auf `proto-0.1` nach `docs/` verschoben.
- Kein Deployment; der Workflow testet und baut nur.
