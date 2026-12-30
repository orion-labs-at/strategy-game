# Eiserne Jahre

Ein Aufbau- und Strategiespiel für den Browser am PC. Es ist Januar 1950, und du regierst Westdeutschland. Zehn Städte liegen zum Teil in Trümmern, viele Menschen suchen eine Wohnung, und in 30 Monaten ist Wahl.

Du räumst Trümmer, baust Wohnungen, Höfe und Fabriken, sorgst für Brot und Kohle, bringst Gesetze durchs Parlament und beantwortest Depeschen. Drei Gruppen in sechs Bezirken sehen dir dabei zu. Am Ende zählen sie die Stimmen.

Länder und Städte sind echt. Politiker, Parteien und Zeitungen sind erfunden.

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.12 und einen Browser mit WebGL 2.

```bash
npm install
npm run dev
```

Danach die angezeigte Adresse öffnen, meist http://localhost:5173. Der große Knopf „Westdeutschland 1950“ beginnt die Partie. Eine kurze Einführung zeigt die ersten Schritte.

**Zum Weitergeben:** `npm run datei` packt das ganze Spiel in eine einzige Seite, `dist/eiserne-jahre.html`. Wer sie bekommt, öffnet sie per Doppelklick und braucht weder Node.js noch Internet.

## Steuerung

| Eingabe | Wirkung |
| --- | --- |
| Karte ziehen, WASD, Pfeile | Karte verschieben |
| Mausrad, Plus und Minus | Zoomen |
| Rechte Maustaste ziehen, Q und E | Karte drehen |
| H | Zur Hauptstadt |
| R | Nächste Ruine zeigen (Westdeutschland) |
| P | Büro: Gesetze, Steuern, Volk, Presse, Schnapsideen |
| L | Ton aus und an |
| T | Handel |
| V | Stimmungskarte (Westdeutschland) |
| M | Flache Lagekarte |
| K | Weltkarte und Regionen (Testlauf Europa) |
| Leertaste | Pause |
| 1, 2, 3 | Geschwindigkeit: einfach, doppelt, vierfach |
| Umschalttaste beim Bauen | Mehrere hintereinander bauen |
| Rechtsklick, Esc | Abbrechen, dann Menü |

Büro, Handel, Karten, Pause, Tempo und Menü haben auch Knöpfe in der Kopfleiste. Alles geht auch nur mit der Maus. Bauen und Entscheiden geht auch in der Pause. Im Gefecht um Wien gelten eigene Tasten. Sie stehen dort im Menü unter „Steuerung“.

**Wenn du nicht weiterweißt:** Die Staatssekretärin unten links nennt die nützlichsten nächsten Schritte und warum. Ein Klick auf eine der fünf Ampeln oben beantwortet, warum es dort gut oder schlecht steht.

**Speichern:** Das Spiel sichert alle sechs Spielmonate, kurz vor jeder Wahl und beim Beenden von selbst. Dazu gibt es drei eigene Plätze. Alles liegt im Browser auf deinem Rechner. Stände aus älteren Fassungen lassen sich nicht laden.

**Wenn es ruckelt:** In den Einstellungen gibt es die Grafikstufen Einfach, Mittel und Schön. Automatisch beginnt bei Schön und geht von selbst herunter, wenn die Bilder dauerhaft zu langsam kommen.

## Was drin ist

- **Westdeutschland 1950:** eine Karte des ganzen Landes in 3D mit zehn Städten, sechs Bezirken und 47 Trümmerfeldern
- **Wirtschaft:** elf Waren, 15 Gebäude zum Bauen, sichtbare Träger, Strom, Arbeitswege, Weltmarkt mit schwankenden Preisen
- **Menschen:** Wohnungssuchende, drei Wohnstufen, Hunger, kalte Winter, Bürger mit Namen und Meinung
- **Politik:** drei Gruppen, vier Parteien, acht Gesetze, drei Steuern, Versprechen, Streiks
- **Geschichten:** 24 Ereignisse, die aus der Lage im Land entstehen, sieben Nachgeschichten, wiederkehrende Figuren, Zeitungen und Leserbriefe
- **Wahl:** Wahlkampf mit Umfragen und Besuchen, eine von drei Figuren, die gegen dich antritt und weiß, was du getan hast, ein Radioduell mit drei Fragen zu deiner Amtszeit, ein Wahlabend mit Gründen, und nach einer Niederlage auf Wunsch weiter ohne Wahlen
- **Gefecht um Wien:** eine Stadtschlacht für zwischendurch, acht Minuten, als Angreifer oder Verteidiger, eigener Knopf im Startmenü, ohne Folgen für die Partie. Du führst vier bis sechs Verbände mit fünf Befehlen oder lässt den General machen und schaust zu. Am Ende steht, woran es lag
- **Hilfe:** Einführung, Beraterin, Ampeln mit „Warum?“ und eine Zeitleiste für die nächsten zwölf Monate
- **Ton:** eigene Stücke im Klang der fünfziger Jahre, vom Klavier allein über den langsamen Walzer bis zum leisen Swing, angespannt oder ernst, wenn es dem Land schlecht geht. Dazwischen ist es still, dann hörst du nur Wind, Stadt, Hammer und Fernschreiber. Musik und Geräusche lassen sich getrennt einstellen, ebenso, wie oft Musik spielt. L schaltet stumm
- **Testlauf Europa:** die ältere Partie mit acht Ländern, sieben davon spielt der Computer. Mit Regionen, Verträgen und Rangliste, aber ohne den Feinschliff der Hauptpartie

## Was noch fehlt

Armeen und Feldzüge auf der großen Karte, die ganze Welt mit Bündnissen und Verhandlungen, Diktatur und andere Staatsformen, Minister, Geheimdienst und Forschung. Das Spiel ist nur auf Deutsch und für den PC gemacht, nicht für das Handy. Was wann kommt, steht in [docs/PLAN.md](docs/PLAN.md).

## Dokumente

| Datei | Inhalt |
| --- | --- |
| [docs/PLAN.md](docs/PLAN.md) | Plan mit Etappen und Arbeitspaketen |
| [docs/REGELN.md](docs/REGELN.md) | Alle Regeln und Zahlen, Stand der Umsetzung |
| `docs/WELT.md`, `STAATEN.md`, `MILITAER.md`, `POLITIK.md`, `STAAT.md` | Entwürfe für spätere Etappen |
| `docs/ERWEITERUNGEN.md` | Ausblick ohne feste Zusage |
| `docs/IDEEN-2026-12-29.md` | Ideensammlung, bleibt unverändert |
| `docs/IDEENSTAND.md` | Abgleich dieser Sammlung mit dem Spiel: gebaut, geplant, fehlt |
| `docs/spiellogik-entwurf.js` | Überholter Rohentwurf |
| [CLAUDE.md](CLAUDE.md) | Aufbau des Codes und Regeln für alle, die mitarbeiten |

## Mitarbeiten

Jede Aufgabe ist ein Issue, jede Änderung ein kleiner Pull Request. Niemand schreibt direkt in `main`. Vor jedem Commit muss `npm run pruefen` ohne Fehler laufen. Das Repository ist öffentlich: keine persönlichen Daten.
