# Spieltest Teil 7: Tutorial mit Erstspieler (v0.7)

Stand: Prototyp v0.7 (Branch `proto-0.7`) · Geschwindigkeit: 1× · Grundbauzeit 3 s

Ersetzt `docs/spieltest-n6.md` (nicht durchgeführt; die PO-Partien unten decken die neuen Werte ab).

Ziel (REQ-N7.14): Ein Erstspieler schließt die Missionen 1–3 ohne Hilfe von außen ab, jede innerhalb der Zieldauer plus 50 %, und gewinnt Mission 4 in höchstens zwei Versuchen. Keine Zeile wird als unverständlich notiert.

## Ablauf

1. Seite mit `?debug=1` öffnen (Messprotokoll). Startbildschirm: „Tutorial“ ist beim ersten Besuch hervorgehoben.
2. Der Erstspieler spielt Mission 1 bis 4 der Reihe nach. Der PO sagt nichts, beobachtet und notiert, wo der Spieler hängen bleibt.
3. Nach jeder Mission am Endbildschirm „Protokoll kopieren“ und unten einfügen.
4. Danach spielt der PO zwei freie Partien Mittel gegen Mittel (neue Werte: Festung und Relais +15 % Produktion / +30 % Obergrenze je Stufe, Turm Stufe 2 auf bis zu drei Ziele).

## Erstspieler

| Mission | Zieldauer (+50 %) | Versuche | Dauer des erfolgreichen Versuchs (m:ss) | Ohne Hilfe? | Wo hängen geblieben |
| --- | --- | --- | --- | --- | --- |
| 1 Erster Kontakt | 4 min (6) | | | | |
| 2 Heimatwelt | 5 min (7:30) | | | | |
| 3 Spezialisierung | 7 min (10:30) | | | | |
| 4 Bewährung | 12 min (18) | | | | |

### Zeilen und Hinweise

Jede Zeile, die der Spieler nicht verstanden oder falsch umgesetzt hat:

| Mission / Schritt | Zeile | Was der Spieler tat oder sagte | Vorschlag |
| --- | --- | --- | --- |
| | | | |

### Messprotokolle (`?debug=1`)

```
(hier einfügen)
```

## PO: freie Partien Mittel gegen Mittel

| Nr | Größe | Seed | Ergebnis | Dauer (m:ss) | Gebaute Typen | Bemerkung |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Mittel | | | | | |
| 2 | Groß | | | | | |

## Beobachtungsbogen

1. **Lernt man das Spiel aus den Missionen?** Wo musste der Spieler raten? Kam die Hand vor der Zeile an, und hat sie geholfen?
   - Beobachtung:
2. **Lohnen sich Festung und Relais jetzt?** Wann hast du eine Festung oder ein Relais einer Werft vorgezogen? War das Mehrfachziel des Turms sichtbar?
   - Beobachtung:
3. **Berater in Mission 4:** Kamen die Hinweise zur rechten Zeit? Zu viele, zu wenige?
   - Beobachtung:

## Fehlerliste

Klassen: **A** Absturz, Regelfehler, Bedienblocker, Mission nicht beendbar · **B** spürbar störend (Fehlklicks, unlesbare Anzeige, Schritt hängt) · **C** kosmetisch.

| Nr | Klasse | Mission / Partie | Beschreibung | Schritte zum Nachstellen |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
