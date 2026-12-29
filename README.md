# Eiserne Jahre

Ein Aufbau- und Strategiespiel für den Browser am PC. Du führst ab 1950 ein Land in Europa. Länder und Grenzen sind echt, Politiker und Parteien erfunden.

**Stand: Etappe 1 bis 3 sind spielbar.** Du wählst eines von acht Ländern oder gibst ihm einen eigenen Namen, eine Flagge und Stärken. Du baust deine Hauptstadt in 3D auf, entwickelst Regionen auf der Weltkarte, handelst mit sieben Bot-Staaten, bringst Gesetze durchs Parlament und musst alle paar Jahre gewählt werden. Militär und große Diplomatie folgen, siehe [docs/PLAN.md](docs/PLAN.md).

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22 und einen Browser mit WebGL 2.

```bash
npm install
npm run dev
```

Danach die angezeigte Adresse öffnen, meist http://localhost:5173.

## Steuerung

| Eingabe | Wirkung |
| --- | --- |
| Karte ziehen, WASD, Pfeile | Karte verschieben |
| Mausrad, + und − | Zoomen, nah in 3D, fern fast wie eine Karte |
| Q und E | Karte drehen |
| M | flache Lagekarte |
| K | Weltkarte |
| T | Handel |
| P | Volk, Parlament und Presse |
| Leertaste | Pause |
| 1, 2, 3 | Geschwindigkeit |
| Umschalttaste beim Bauen | mehrere hintereinander |
| Rechtsklick, Esc | Abbrechen |
| H | Zur Hauptstadt |

Wenn du nicht weiterweißt: Der Berater unten links nennt immer den nützlichsten nächsten Schritt und warum. Ein Klick führt dorthin.

Bauen geht auch in der Pause. Spielstände liegen im Browser auf deinem Rechner, das Spiel sichert alle sechs Spielmonate selbst.

## Dokumente

`docs/PLAN.md` enthält den Plan mit den Etappen, `docs/REGELN.md` Zahlen und Ablauf. Dazu kommen `WELT.md`, `MILITAER.md` und `POLITIK.md`. `ERWEITERUNGEN.md` ist nur ein Ausblick. `spiellogik-entwurf.js` ist überholt.

## Zusammenarbeit

- Jede Aufgabe ist ein Issue, jede Änderung ein kleiner Pull Request. Niemand schreibt direkt in `main`, auch keine zweite Sitzung derselben KI
- Branches: `claude/…` für Claude, `grok/…` oder `cursor/…` für Grok
- Claude und Grok prüfen sich gegenseitig, zusammengeführt wird nach Freigabe durch Finn
- Vor dem Anfangen: `main` holen, offene Pull Requests lesen, im Issue schreiben, woran man arbeitet
- Kommentare beginnen mit „Claude:“ oder „Grok:“
