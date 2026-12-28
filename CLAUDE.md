# Eiserne Jahre: Arbeitsregeln

Aufbau- und Strategiespiel im Browser, Einzelspieler gegen vier Bots, Echtzeit, 1950 bis 1990.
`PLAN.md` ist maßgeblich. `docs/spiellogik-entwurf.js` ist ein Rohentwurf: nützlich als Ideengeber, nicht blind übernehmen.

## Befehle

```bash
npm install        # einmalig, Node ab 22
npm run dev        # Spiel starten, http://localhost:5173
npm run pruefen    # Typen und alle Tests, vor jedem Commit
npm run build      # fertige Fassung nach dist/
npm run preview    # fertige Fassung ansehen
```

## Stand

Etappe 1 ist gebaut. Es wird immer nur eine Etappe gebaut, danach kommt Feedback.

Noch nicht da: Handeln der anderen vier Staaten (`ruht: true`), Stimmung, Parteien, Wahlen, Politik, Forschung, Militär, Waffen, Diplomatie, Jahresereignisse, Spielende 1990, Ton.

## Aufbau

| Ordner | Inhalt | Darf benutzen |
| --- | --- | --- |
| `src/werte` | Kosten, Zeiten, Wirkungen, Karte, Staaten. Hier wird ausbalanciert. | nichts |
| `src/logik` | Regeln. Läuft ohne Browser. | `werte` |
| `src/ansicht` | Zeichnet die Karte auf Canvas. Liest den Spielstand nur. | `logik/index.ts`, `werte` |
| `src/oberflaeche` | Leisten, Menüs, Eingabe, Spielstände, Spielschleife (`spiel.ts`). | alles |
| `tests` | Regeln, Karten, Wiederholbarkeit, Kamera | alles |

## Regeln

- **Logik bleibt getrennt.** Kein Browser, kein `Math.random`, keine Uhr in `src/logik` und `src/werte`. `tsconfig.logik.json` und ein Test prüfen das.
- **Gleicher Startwert, gleiche Partie.** Zufall nur über `logik/zufall.ts`, sein Zustand liegt im Spielstand.
- **Nur zwei Wege ändern eine Partie:** `fuehreAus(partie, staat, aktion)` und `schritt(partie)`. Bots nehmen später dieselben Aktionen zu denselben Kosten, ohne Bonus.
- **Fester Schritt von 0,25 Sekunden.** Das Tempo ändert nur, wie viele Schritte pro Sekunde laufen.
- **Zahlen gehören nach `src/werte`,** nicht in die Regeln.
- **Waren zählen erst bei Ankunft.** Nichts darf unterwegs verschwinden oder doppelt entstehen. Tests zählen nach.
- **Kartenänderung meldet sich:** Wer Gebäude, Wege oder Gebiet ändert, erhöht `kartenstand`. Die Ansicht zeichnet Boden, Wege und Grenzen nur dann neu.
- **Spielstände:** Ändert sich der Aufbau von `Partie`, steigt `VERSION`. `spielstand.ts` prüft beim Laden.
- **Jede Ablehnung nennt den Grund** in einem Satz, der sagt, was stattdessen geht.
- Alle Texte im Spiel sind deutsch, geduzt, kurz und passen in die Jahre 1950 bis 1990.
- Bezeichner deutsch und ohne Umlaute (`gebaeude`, `traeger`).
- Staaten und Personen sind erfunden. Keine Namen, Grafiken oder Töne aus anderen Spielen. Alle Bilder entstehen im Code.
- Keine weiteren Bibliotheken ohne Begründung. Bisher nur TypeScript, Vite und Vitest.
- Farbe allein trägt nie eine Aussage, dazu gehört Text oder ein Zeichen. `prefers-reduced-motion` gilt.
- Das Repository ist öffentlich: keine persönlichen Daten.

## Festlegungen, die der Plan offen ließ

- Wege entstehen von selbst zum nächsten Lager und verschwinden, wenn niemand sie mehr braucht.
- Der Vorrat gilt für den ganzen Staat. Lagerhäuser verkürzen Wege, begrenzen aber keine Mengen.
- Jeder Betrieb hat einen eigenen Träger, der hin- und herläuft. Weite Wege bremsen deshalb wirklich.
- Bei fast leerem Lager oder leerer Kasse kommt monatlich eine kleine Hilfe (`NOTHILFE`), damit niemand feststeckt.

## Prüfen im Browser

Vor jeder Fertigmeldung das Spiel selbst bedienen: bauen, ungültige Felder, Pause, Tempo, Speichern, Neuladen, Fenster von 1024 bis 1920 Pixeln.
Im Entwicklungsmodus liegt das laufende Spiel als `spiel` auf `window`.
