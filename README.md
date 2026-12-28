# Eiserne Jahre

Ein Aufbau- und Strategiespiel für den Browser am PC. Du führst einen erfundenen Staat von 1950 bis 1990.

**Stand: Etappe 1.** Karte, Bauen, Träger, Warenketten, Zeit und Spielstände funktionieren. Gegner, Parteien, Militär und Diplomatie folgen in späteren Etappen, siehe [PLAN.md](PLAN.md).

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.

```bash
npm install
```

```bash
npm run dev
```

Danach die angezeigte Adresse öffnen, meist http://localhost:5173.

## Steuerung

| Eingabe | Wirkung |
| --- | --- |
| Karte ziehen, WASD, Pfeile | Karte verschieben |
| Mausrad, + und − | Zoomen |
| Leertaste | Pause |
| 1, 2, 3 | Geschwindigkeit |
| Umschalttaste beim Bauen | mehrere hintereinander |
| Rechtsklick, Esc | Abbrechen |
| H | Zur Hauptstadt |

Bauen geht auch in der Pause. Spielstände liegen im Browser auf deinem Rechner, das Spiel sichert alle sechs Spielmonate selbst.
