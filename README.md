# Eiserne Jahre

Ein Aufbau- und Strategiespiel für den Browser am PC. Es ist Januar 1950, und du regierst Westdeutschland. Zehn Städte liegen zum Teil in Trümmern, viele Menschen suchen eine Wohnung, und in 30 Monaten ist Wahl.

Zuerst holst du dir drei Minister an den Tisch und sagst ihnen, was fertig werden soll. Sie bauen, handeln und regeln den Alltag, die großen Fragen entscheidest du. Selbst anpacken geht immer: Trümmer räumen, Wohnungen, Höfe und Fabriken bauen, Gesetze durchs Parlament bringen. Drei Gruppen in sechs Bezirken sehen dir dabei zu. Am Ende zählen sie die Stimmen.

Länder und Städte sind echt. Politiker, Parteien und Zeitungen sind erfunden.

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.12 und einen Browser mit WebGL 2.

```bash
npm install
npm run dev
```

Danach die angezeigte Adresse öffnen, meist http://localhost:5173. Der große Knopf „Westdeutschland 1950“ beginnt die Partie. Am Kabinettstisch wählst du deine Leute oder lässt mit einem Klick alle drei aussuchen. Darüber steht, wie viel du selbst entscheiden willst: Wenig, Normal oder Viel. Darunter warten zwei kürzere Sachen: ein Feldzug und ein Gefecht.

**Zum Weitergeben:** `npm run datei` packt das ganze Spiel in eine einzige Seite, `dist/eiserne-jahre.html`. Wer sie bekommt, öffnet sie per Doppelklick und braucht weder Node.js noch Internet.

## Steuerung

| Eingabe | Wirkung |
| --- | --- |
| Karte ziehen, WASD, Pfeile | Karte verschieben |
| Mausrad, Plus und Minus | Zoomen |
| Rechte Maustaste ziehen, Q und E | Karte drehen |
| H | Zur Hauptstadt |
| R | Nächste Ruine zeigen (Westdeutschland) |
| P | Büro: Kabinett, Gesetze, Steuern, Volk, Presse, Schnapsideen |
| K | Kabinettstisch (Westdeutschland), Weltkarte und Regionen (Testlauf Europa) |
| L | Ton aus und an |
| T | Handel |
| V | Stimmungskarte (Westdeutschland) |
| M | Flache Lagekarte |
| Leertaste | Pause |
| Pfeil links und rechts | Am Kabinettstisch: der Stuhl daneben |
| 1, 2, 3 | Geschwindigkeit: einfach, doppelt, vierfach. In der Kabinettssitzung, im Radioduell und bei Kriegsfragen die Antworten, dort bis 4 |
| O, Enter | Im Krieg: nächstes Ziel zeigen, großen Knopf drücken |
| N, G | Im Krieg: an den Verhandlungstisch, zum General |
| F | Im Krieg: das Gefecht um Dreiwasser selbst führen, sobald es so weit ist |
| Umschalttaste beim Bauen | Mehrere hintereinander bauen |
| Rechtsklick, Esc | Abbrechen, dann Menü |

Büro, Handel, Karten, Pause, Tempo und Menü haben auch Knöpfe in der Kopfleiste. Alles geht auch nur mit der Maus. Bauen und Entscheiden geht auch in der Pause. Im Gefecht gelten eigene Tasten. Sie stehen dort im Menü unter „Steuerung“.

**Deine Minister** sitzen unten links. Ein Klick auf ein Gesicht, ein Klick auf eine Aufgabe, und es geht los. Am Tisch stehen dazu die Akte, die Gründe für ihre Treue und die Regeln, an die sie sich halten. Eine Stadt, die dir wichtig ist, behältst du: Klick sie an und sag „mache ich selbst“.

**Wenn du nicht weiterweißt:** Wo kein Minister sitzt, nennt die Staatssekretärin unten links die nützlichsten nächsten Schritte und warum. Ein Klick auf eine der fünf Ampeln oben beantwortet, warum es dort gut oder schlecht steht.

**Speichern:** Das Spiel sichert alle sechs Spielmonate, im Krieg alle zwei, dazu ein Jahr und einen Monat vor jeder Wahl und beim Beenden von selbst. „Feldzug 1954“ hat dafür einen eigenen Platz und überschreibt deine Partie nie. Dazu gibt es drei eigene Plätze. Alles liegt im Browser auf deinem Rechner. Stände aus älteren Fassungen lassen sich nicht laden.

**Wenn es ruckelt:** In den Einstellungen gibt es die Grafikstufen Einfach, Mittel und Schön. Automatisch beginnt bei Schön und geht von selbst herunter, wenn die Bilder dauerhaft zu langsam kommen.

## Was drin ist

- **Westdeutschland 1950:** eine Karte des ganzen Landes in 3D mit zehn Städten, sechs Bezirken und 47 Trümmerfeldern
- **Wirtschaft:** elf Waren, 15 Gebäude zum Bauen, sichtbare Träger, Strom, Arbeitswege, Weltmarkt mit schwankenden Preisen
- **Kabinett:** neun Bewerber für drei Stühle, jeder mit Können, Ehrgeiz, einer Bedingung und einem Geheimnis. Aufgaben mit ehrlicher Schätzung, regelmäßiger Lagebericht, eine Sitzung, in der jeder etwas anderes will, und Rücktritte, wenn du sie übergehst
- **Menschen:** Wohnungssuchende, drei Wohnstufen, Hunger, kalte Winter, Bürger mit Namen und Meinung
- **Politik:** drei Gruppen, vier Parteien, acht Gesetze, drei Steuern, Versprechen, Streiks
- **Geschichten:** 24 Ereignisse, die aus der Lage im Land entstehen, sieben Nachgeschichten, wiederkehrende Figuren, Zeitungen und Leserbriefe
- **Wahl:** Wahlkampf mit Umfragen und Besuchen, eine von drei Figuren, die gegen dich antritt und weiß, was du getan hast, ein Radioduell mit drei Fragen zu deiner Amtszeit, ein Wahlabend mit Gründen, und nach einer Niederlage auf Wunsch weiter ohne Wahlen
- **Zweite Amtszeit:** Nach dem Sieg wird vereidigt, und du suchst dir ein großes Werk aus, das über Jahre auf der Karte wächst: Autobahn, Fernsehturm oder Messe. Ist es fertig, sagst du, wer das Band durchschneidet. Die Leute gewöhnen sich an das Erreichte und wollen volle Läden, ein Bad und samstags frei. Dazu kommen drei große Fragen: wer das alles bauen soll, wer vom Aufschwung etwas abbekommt und ob das Land eine eigene Armee will. Sagst du Ja, beginnt an der Grenze ein erfundener Streit, den du mit Reden, Zahlen oder Stärke beenden kannst. Ein Krieg kommt nur, wenn du ihn zweimal selbst wählst, und dann trifft er das ganze Land. Am Ende jeder Amtszeit steht im Geschichtsbuch, wie man sich an dich erinnert
- **Feldzug 1954:** ein ganzer Krieg im eigenen Land, eigener Knopf im Startmenü. Es ist September 1954, und an der Grenze in Ostbayern fallen Schüsse. Du wählst einen von zwei Generälen mit seinem Plan, klickst einen Ort an und sagst „Nimm …“ oder „Halte …“. Er sammelt, greift an oder hält und meldet sich. Nachschub, Gelände, Kriegswille und Verluste entscheiden mit, und den Frieden handelst du selbst aus. Einmal je Krieg kannst du die Schlacht um Dreiwasser selbst führen, mit genau den Verbänden, die davorstehen. Was dort geschieht, zählt danach auf der Karte. Danach regierst du das Land weiter. Streit und Gegner sind erfunden
- **Gefecht um Wien:** eine Stadtschlacht für zwischendurch, acht Minuten, als Angreifer oder Verteidiger, eigener Knopf im Startmenü, ohne Folgen für die Partie. Du führst vier bis sechs Verbände mit fünf Befehlen oder lässt den General machen und schaust zu. Am Ende steht, woran es lag
- **Hilfe:** Einführung, Beraterin, Ampeln mit „Warum?“ und eine Zeitleiste für die nächsten zwölf Monate
- **Ton:** eigene Stücke im Klang der fünfziger Jahre, vom Klavier allein über den langsamen Walzer bis zum leisen Swing, angespannt oder ernst, wenn es dem Land schlecht geht. Dazwischen ist es still, dann hörst du nur Wind, Stadt, Hammer und Fernschreiber. Musik und Geräusche lassen sich getrennt einstellen, ebenso, wie oft Musik spielt. L schaltet stumm
- **Testlauf Europa:** die ältere Partie mit acht Ländern, sieben davon spielt der Computer. Mit Regionen, Verträgen und Rangliste, aber ohne den Feinschliff der Hauptpartie

## Was noch fehlt

Die ganze Welt mit Bündnissen und Verhandlungen, Diktatur und andere Staatsformen, Geheimdienst und Forschung. Das Spiel ist nur auf Deutsch und für den PC gemacht, nicht für das Handy. Was wann kommt, steht in [docs/PLAN.md](docs/PLAN.md).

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
