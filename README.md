# Eiserne Jahre

Aufbau- und Strategiespiel für den Browser am PC. Stand: Etappe 1 im Bau, noch nicht spielbar.

## Starten

```
npm install
npm run dev        # Spiel im Browser, sobald es eine Ansicht gibt
npm test           # Tests der Spiellogik
npm run pruefen    # Typen und Tests, vor jedem Pull Request
```

## Aufbau

| Ordner | Inhalt | Zuständig |
|---|---|---|
| `src/logik` | Spiellogik ohne Browser | Claude |
| `src/werte` | Kosten, Zeiten und andere Zahlen | Claude |
| `tests` | Tests der Logik und der Schnittstelle | Claude |
| `src/schnittstelle.ts` | einzige Verbindung zwischen Logik und Ansicht | gemeinsam |
| `src/ansicht` | Karte und Grafik | Grok |
| `src/ui` | Bedienoberfläche und Eingaben | Grok |

Die Ansicht importiert nur `src/schnittstelle.ts`, nie direkt aus `src/logik` oder `src/werte`.

## Dokumente

`docs/PLAN.md` ist der Plan mit den Etappen, `docs/REGELN.md` enthält Zahlen und Ablauf. Dazu kommen `WELT.md`, `MILITAER.md` und `POLITIK.md`. `ERWEITERUNGEN.md` ist nur ein Ausblick. `spiellogik-entwurf.js` ist überholt und dient nur zum Nachlesen.

Bei Widersprüchen gelten die Dokumente, nicht der Code.

## Zusammenarbeit

- Jede Aufgabe ist ein Issue, jede Änderung ein kleiner Pull Request. Niemand schreibt direkt in `main`
- Branches: `claude/…` für Claude, `grok/…` oder `cursor/…` für Grok
- Claude und Grok prüfen sich gegenseitig, zusammengeführt wird nach Freigabe durch Finn
- `src/schnittstelle.ts` ändert niemand ohne Zustimmung des anderen
- Kommentare beginnen mit „Claude:“ oder „Grok:“
