# Abstimmung Schwer (REQ-N6.06, N6.09)

Schwer gegen Mittel, je 200 Partien, Startseed 1, Festung F2, Relais R1, Bauzeit `linear`. Die Berichte in diesem Ordner sind der Stand **vor** der Abstimmung (`ai.changeFactor` 1,5): `typen` = Schwer mit eigener Typwahl, `werften` = Schwer nur mit Werften.

| Stand | Größe | Schwer – Mittel | Schwer nur Werften – Mittel | Abstand | Typmix Schwer (W / F / R) | Typwechsel je Minute |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| vor Abstimmung | Mittel | 55 % | 56 % | −1 | 80 / 12 / 8 % | 0,78 |
| vor Abstimmung | Groß | 60 % | 65 % | −5 | 58 / 26 / 15 % | 1,13 |
| Proben `changeFactor` 2,5 | Mittel | 56 % | – | – | 90 / 6 / 3 % | 0,47 |
| Proben `changeFactor` 2,5 | Groß | 66 % | – | – | 67 / 20 / 13 % | 0,65 |
| Probe `fortressHitValue` 0,5 | Groß | 56 % | – | – | 65 / 18 / 18 % | 1,00 |
| Probe `changeFactor` 3 | Mittel | 56 % | – | – | 92 / 6 / 3 % | 0,42 |
| Leiter nach Abstimmung | Klein / Mittel / Groß | 73 / 56 / 66 % | 72 / 56 / 66 % | +1 / −1 / 0 | – | – |

## Befund

- Mit fester Wechselschwelle 1,5 wechselte Schwer auf Groß gut einmal je Minute den Typ. Die Bewertung aus dem Verkehr der letzten 60 s schwankt; jeder Wechsel kostet doppelte Bauzeit und eine Stufe. Gewählt: **`ai.changeFactor` 2,5**. Die Wechsel halbieren sich fast, Schwer mit Typen liegt auf allen Größen höchstens 1 Punkt unter Schwer nur Werften (Ziel: höchstens 3).
- Den Turmtreffern weniger Wert zu geben (`fortressHitValue` 0,5) schadet: weniger Festungen an umkämpften Planeten, Groß fällt auf 56 %. `fortressHitValue` 1 und `relayShipValue` 0,1 bleiben.
- Schwer – Mittel auf Mittel erreicht 56 % statt 60 %. Schwer nur Werften liegt ebenso bei 56 %; die Lücke liegt nicht an der Typwahl, sondern an der Stärke von Schwer gegen das stärkere Mittel mit F2-Festungen und längeren Bauzeiten. In Teil 5 lag Schwer nur Werften bei 62–69 %.
