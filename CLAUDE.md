# Eiserne Jahre: Arbeitsregeln

Aufbau- und Strategiespiel im Browser, Einzelspieler in einer Welt aus Bot-Staaten, Echtzeit, 1950 bis 1990.
`docs/PLAN.md` und `docs/REGELN.md` sind maßgeblich. `docs/spiellogik-entwurf.js` ist ein Rohentwurf: nützlich als Ideengeber, nicht blind übernehmen.

## Befehle

```bash
npm install        # einmalig, Node ab 22
npm run dev        # Spiel starten, http://localhost:5173
npm run pruefen    # Typen und alle Tests, vor jedem Commit
npm run build      # fertige Fassung nach dist/
npm run preview    # fertige Fassung ansehen
```

## Stand

Etappe 1 bis 3 sind gebaut. Etappen kommen der Reihe nach, siehe `docs/PLAN.md`. Was Etappe 3 festlegt, steht in `docs/REGELN.md`, Abschnitt 10.

Acht Staaten handeln selbst. Die übrigen 16 liegen auf der Karte und treten nur als Zwischenhändler am Weltmarkt auf (Etappe 5).

Noch nicht da: Stromhandel mit Nachbarn, Staatsform, Zensurfolgen und Skandale (Etappe 6), Forschung, Militär, Waffen, Bündnisse und Verhandlungstisch, Spielende 1990, Ton.

## Aufbau

| Ordner | Inhalt | Darf benutzen |
| --- | --- | --- |
| `src/werte` | Kosten, Zeiten, Wirkungen, Karte, Staaten. Hier wird ausbalanciert. | nichts |
| `src/logik` | Regeln. Läuft ohne Browser. | `werte` |
| `src/schnittstelle.ts` | Einzige Verbindung zwischen Spiel und Bildschirm. | `logik/index.ts`, `werte` |
| `src/weltsicht.ts` | Teil der Schnittstelle: Welt, Handel, Dossiers, Entscheidungen und Berater, fertig für die Anzeige. | `logik/index.ts`, `werte` |
| `src/ansicht` | 3D-Bühne mit three.js, dazu flache Ebenen: Schilder, Lagekarte, Weltkarte (`weltbild.ts`), Flaggen. | `schnittstelle.ts` |
| `src/oberflaeche` | Leisten, Menüs, Eingabe, Spielstände, Bildlauf (`leitstand.ts`). | `schnittstelle.ts`, `ansicht` |
| `tests` | Regeln, Karten, Wiederholbarkeit, Kamera | alles |

## 2D und 3D

- **3D ist, was Form hat:** Gelände, Wasser, Bäume, Gebäude, Träger, Rauch. Modelle entstehen in `gebaeudemodelle.ts` aus einfachen Körpern, ein Feld ist 1 breit.
- **2D ist, was man liest:** Leisten, Schilder über den Häusern (`schilder.ts`), Lagekarte (`lagekarte.ts`).
- **Dazwischen liegt der Boden:** Wege, Äcker und Grenzen malt `boden.ts` flach auf das Relief. Feldfärbungen laufen über `markiere()`.
- Die Bilder im Baumenü sind Aufnahmen der 3D-Modelle, sie passen also immer.
- Bäume, Träger und Rauch sind Instanzen. Neue Massenware bitte genauso bauen. Richtwert: unter 300 Zeichenaufrufe und unter 1 Million Dreiecke.

## Regeln

- **Logik bleibt getrennt.** Kein Browser, kein `Math.random`, keine Uhr in `src/logik` und `src/werte`. `tsconfig.logik.json` und ein Test prüfen das.
- **Gleicher Startwert, gleiche Partie.** Zufall nur über `logik/zufall.ts`, sein Zustand liegt im Spielstand.
- **Nur zwei Wege ändern eine Partie:** `fuehreAus(partie, staat, aktion)` und `schritt(partie)`. Bots nehmen dieselben Aktionen zu denselben Kosten, ohne Bonus.
- **Fester Schritt von 0,25 Sekunden.** Das Tempo ändert nur, wie viele Schritte pro Sekunde laufen.
- **Zahlen gehören nach `src/werte`,** nicht in die Regeln.
- **Waren zählen erst bei Ankunft.** Nichts darf unterwegs verschwinden oder doppelt entstehen. Tests zählen nach.
- **Kartenänderung meldet sich:** Wer Gebäude, Wege oder Gebiet ändert, erhöht `kartenstand`. Die Ansicht malt Boden, Wald und Brücken nur dann neu.
- **Politik:** Gesetze, Parteien und Zahlen stehen in `werte/politik.ts`, Regeln in `logik/politik.ts`. Jede Wirkung auf die Stimmung hat eine Ursache mit Namen, die der Spieler sieht. Neue Gesetze sind nur Daten.
- **Ein Gehirn für alle:** `logik/rat.ts` bewertet jedes Vorhaben. Bots führen das beste aus, der Berater zeigt es dem Spieler. Wer die Bewertung ändert, ändert beides. Gewichte stehen in `werte/bots.ts`.
- **Bots haben Gründe:** Jeder Plan trägt einen Satz, der so im Dossier steht. Bots rechnen ihre Hauptstadt mit gezählten Gebäuden (`kern.ts`) statt mit einer Karte, Kosten und Zeiten sind gleich.
- **Ereignisse und Staatsziele** sind Daten in `werte/ereignisse.ts` und `werte/ziele.ts`. Jede Wahl zeigt ihre Folgen vorher.
- **Fragen ändert nichts:** Alles in `weltsicht.ts` liest nur. Ein Test vergleicht den Spielstand davor und danach.
- **Balance:** `testspieler` in `tests/hilfen.ts` spielt ganze Partien. Untätigkeit verliert auf Dauer, bezahlbare Reformen gewinnen. Ein Test hält das fest.
- **Spielstände:** Ändert sich der Aufbau von `Partie`, steigt `VERSION`. `spielstand.ts` prüft beim Laden.
- **Jede Ablehnung nennt den Grund** in einem Satz, der sagt, was stattdessen geht.
- Alle Texte im Spiel sind deutsch, geduzt, kurz und passen in die Jahre 1950 bis 1990.
- Bezeichner deutsch und ohne Umlaute (`gebaeude`, `traeger`).
- Länder und Grenzen sind echt (Stand 1950), Politiker und Parteien erfunden. Keine echten Personen. `src/werte/europa.ts` ist erzeugt (`werkzeug/europa.py`), nie von Hand ändern. Keine Namen, Grafiken oder Töne aus anderen Spielen. Alle Bilder entstehen im Code.
- Keine weiteren Bibliotheken ohne Begründung. Bisher TypeScript, Vite, Vitest und three.js für die 3D-Darstellung.
- Farbe allein trägt nie eine Aussage, dazu gehört Text oder ein Zeichen. `prefers-reduced-motion` gilt.
- Das Repository ist öffentlich: keine persönlichen Daten.

## Festlegungen, die der Plan offen ließ

- Wege entstehen von selbst zum nächsten Lager und verschwinden, wenn niemand sie mehr braucht.
- Der Vorrat gilt für den ganzen Staat. Lagerhäuser verkürzen Wege, begrenzen aber keine Mengen.
- Jeder Betrieb hat einen eigenen Träger, der hin- und herläuft. Weite Wege bremsen deshalb wirklich.
- Bei fast leerem Lager oder leerer Kasse kommt monatlich eine kleine Hilfe (`NOTHILFE`), damit niemand feststeckt.

- Der freie Handel läuft über Regeln je Ware (behalten, verkaufen ab, kaufen bis). Feste Mengen und Preise gibt es nur über Verträge für ein Jahr.
- Wer eine Frage nicht beantwortet, bekommt nach Ablauf der Bedenkzeit die erste Wahl. Das Spiel hält dafür nie an.
- Regionen liefern jeden Monat von selbst. Der Spieler entscheidet nur, was dort ausgebaut wird.

## Zusammenarbeit

Zwei KIs arbeiten hier, siehe README. Nie direkt nach `main` schreiben, vorher offene Pull Requests lesen.

## Prüfen im Browser

Vor jeder Fertigmeldung das Spiel selbst bedienen: bauen, ungültige Felder, Pause, Tempo, Speichern, Neuladen, Fenster von 1024 bis 1920 Pixeln.
Im Entwicklungsmodus liegt das laufende Spiel als `leitstand` auf `window`.
