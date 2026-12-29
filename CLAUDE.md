# Eiserne Jahre: Arbeitsregeln

Aufbau- und Strategiespiel im Browser, Einzelspieler, Echtzeit. Die Hauptpartie ist „Westdeutschland 1950“. Daneben gibt es den „Testlauf Europa“ mit acht Staaten.

`docs/PLAN.md` sagt, was gebaut wird, `docs/REGELN.md`, wie es rechnet. Bei Zahlen gilt der Code in `src/werte`. Den wirklichen Stand beschreibt `docs/REGELN.md`, Abschnitt 10. `docs/spiellogik-entwurf.js` ist überholt.

## Befehle

```bash
npm install        # einmalig, Node ab 22.12
npm run dev        # Spiel starten, meist http://localhost:5173
npm run pruefen    # Typen und alle Tests, vor jedem Commit
npm run typen      # nur die drei Typprüfungen: Logik ohne Browser, Spiel, Tests
npm test           # nur die Tests
npx vitest run tests/politik.test.ts   # eine Testdatei
npm run build      # fertige Fassung nach dist/
npm run preview    # fertige Fassung ansehen
```

Alle Tests zusammen dauern ein bis zwei Minuten, weil sie ganze Partien durchspielen.

## Aufbau

| Ort | Inhalt | Darf benutzen |
| --- | --- | --- |
| `src/werte` | Zahlen, Texte, Karten. Hier wird ausbalanciert. | nichts |
| `src/logik` | Regeln. Läuft ohne Browser. | `werte` |
| `src/schnittstelle.ts` | Einzige Verbindung zwischen Spiel und Bildschirm | `logik/index.ts`, `werte` |
| `src/weltsicht.ts` | Teil der Schnittstelle: Welt, Handel, Entscheidungen, Rat | `logik/index.ts`, `werte` |
| `src/lagesicht.ts` | Teil der Schnittstelle: Ampeln, „Warum?“, Zeitleiste, Fäden, Vergleich, Wahlabend | `logik/index.ts`, `werte` |
| `src/kuriosesicht.ts` | Teil der Schnittstelle: Easter Eggs, was gerade wo zu finden ist | `logik/index.ts`, `werte` |
| `src/ansicht` | 3D mit three.js, dazu flache Karten und Schilder | `schnittstelle.ts` |
| `src/oberflaeche` | Leisten, Fenster, Büro, Eingabe, Speichern | `schnittstelle.ts`, `ansicht` |
| `tests` | Regeln, ganze Partien, Texte, Kamera. Helfer in `hilfen.ts` | alles |
| `werkzeug` | Skripte, die die beiden Karten erzeugen | |

### `src/werte`

| Dateien | Inhalt |
| --- | --- |
| `zeit`, `wirtschaft` | Schritt, Monat, Volk, Not, Winter, Wohnstufen, Nothilfe |
| `waren`, `gebaeude`, `handel` | Waren, Kosten und Rezepte, Preise und Jahreszeiten |
| `politik`, `steuern` | Gruppen, Parteien, Gesetze, Ursachen der Stimmung, Wahl, Streik, Versprechen, Steuern |
| `szenarien`, `westdeutschland` | Startlage der zehn Städte, Karte (erzeugt) |
| `ereignisse`, `figuren`, `leserbriefe`, `ziele` | Geschichten, wiederkehrende Personen, Briefe, Staatsziele |
| `innenstadt` | Alt oder neu aufbauen: Preise nach Größe, Anlass und Antworten je Stadt |
| `schnapsideen` | Zehn Einfälle, die der Spieler selbst erlässt. Ihre Nachspiele stehen am Ende von `ereignisse` |
| `presse`, `chronik`, `buerger`, `themen` | Schlagzeilen, Wendepunkte, Bürger, gemeinsame Satzbausteine |
| `kuriositaeten` | Easter Eggs: wann, wo, welcher Text und was daran stimmt. Quellen als Kommentar |
| `lage`, `rat` | Schwellen der Ampeln und Lagewerte, Gewichte der Beraterin |
| `karte` | Kartengröße, Gelände, Rohstoffe und Wegkosten für beide Partien, dazu die Form der Hauptstadtkarten |
| `staaten`, `welt`, `europa`, `regionen`, `bots` | Testlauf Europa: Staaten, Karte (erzeugt), Ausbau, Bots. In `regionen` stehen auch die Stromwerte für beide |

### `src/logik`

| Dateien | Aufgabe |
| --- | --- |
| `partie` | Neue Partie, `fuehreAus`, `schritt`, Reihenfolge am Monatsende |
| `typen`, `spielstand`, `zufall`, `zeit`, `felder` | Aufbau des Spielstands, Laden mit Prüfung, Zufall, Monatslänge, kleine Helfer |
| `karte`, `gebiet`, `wegsuche`, `szenario` | Gelände, Gebiet, Wege, Start in Westdeutschland |
| `bauen`, `bauplatz`, `betriebe`, `traeger`, `strom` | Bauen und Räumen, gute Plätze, Herstellung, Transport, Netz |
| `bezirke`, `kennzahlen`, `bilanz`, `versorgung` | Menschen und Arbeit je Bezirk, Abfragen, Warenbilanz, Vorausrechnung |
| `volk`, `haushalt`, `nothilfe` | Essen, Heizen, Zuzug, Wohnstufen, Steuern und Ausgaben, Hilfe |
| `politik`, `stimmung`, `wahl` | Gesetze und Versprechen, Ursachen und Streik, Wahlkampf, Wahl und Umsturz |
| `lagewerte`, `ereignisse`, `leserbriefe` | Messwerte von 0 bis 1, daraus reifen Geschichten |
| `innenstadt` | Alt oder neu: welche Stadt offen ist, Bezahlen, Fertigstellung, `stadtgesicht` für die Karte |
| `schnapsideen` | Erlassen, Ruhezeit, welches Nachspiel kommt, dazu Zwerg, Rakete und Biergärten für die Karte |
| `presse`, `chronik`, `meldungen`, `buerger` | Was gedruckt, gemerkt, gemeldet und gesagt wird |
| `landrat` | Beraterin in Westdeutschland |
| `weltmarkt` | Handel in Westdeutschland |
| `weltlage` | Weltwirtschaft und was die Weltpreise durcheinanderbringt, in beiden Umfängen |
| `rat`, `bots`, `kern`, `regionen`, `routen`, `handel`, `weltform` | Testlauf Europa: Bewertung, Bots, ihre Hauptstadt, Ausbau, Fracht, Verträge, Karte |
| `rang` | Staatsziele und Rangliste |
| `index` | Öffentliche Seite der Logik |

### `src/ansicht` und `src/oberflaeche`

- **Szene:** `buehne` baut auf und zeichnet. `kamera`, `blick` (Mausklick trifft Feld), `licht` (Tag und Nacht), `grafikstufen` (was Einfach und Mittel weglassen, wann Automatisch heruntergeht), `relief`, `boden`, `natur`, `grenzen`
- **Häuser:** `modell` und `bauteile` sind der Baukasten, `gebaeudemodelle` und `stadtmodelle` die Modelle, `bauten` stellt sie auf
- **Stadtbild:** `stilmodelle` baut Innenstadt und Wohnhäuser offen, alt oder neu, dazu Baustelle und Kran. Welcher Kern zu welcher Stadt gehört, sagt nur `kernart` in `bauten`. `boden` malt Pflaster oder Platten darunter und um neue Städte breite Straßen. `stadtfoto` nimmt die beiden Bilder für die Akte und die kleinen Bilder fürs Baumenü auf
- **Bewegung:** `leben` (Träger, Rauch), `strecken`, `verkehr` und `fahrzeuge` (Lastwagen, Züge, Kähne)
- **Easter Eggs:** `kuriosmodelle` sind die Modelle, `ansicht/kurioses` stellt sie auf die Karte und bewegt sie, `oberflaeche/kurioses` ist der Wächter: Klicks, Funde, was gerade zu lesen ist
- **Schnapsideen:** `schnapsbilder` stellt Mondrakete, Riesenzwerg und Festzelte auf, die Modelle liegen in `schnapsmodelle`. `raketenflug` ist der Start als reine Funktion der Zeit
- **Flach:** `schilder`, `stimmungsbild`, `lagekarte`, `weltbild`, `warenbilder`, `flagge`, `farben`
- **`leitstand`** hält alles zusammen: Bildlauf, Auswahl, welches Fenster offen ist. `eingabe` kennt Maus und Tasten
- **Leisten:** `kopfleiste`, `zeitleiste`, `baumenue`, `ketten`, `berater`, `depeschen`, `zeigertext`, `auskunft`, `warum`
- **Fenster:** `entscheidungskarte`, `titelblatt`, `ansichtskarte` (Gruß aus einer fertigen Stadt), `ende`, `wahlkarte`, `menue`, `einstellungen`, `speicher`, `marktfenster` und `handelsblatt` (Handel), `weltfenster`, `staatenblatt`, `staatseditor` (Europa)
- **Büro:** `staatsbuero` ist der Rahmen. In `buero/` liegen die Blätter `schreibtisch`, `haushalt`, `volk`, `gesetze`, `presse`, `schnapsideen` und ihre Bausteine `baustein`, `blatt`, `zeichnung`, `schnapsbild`, `wandkarte`, `folgen`, `folgenblock`, `tendenz`, `drang`. Unter `presse` liegen `vermischtes` (Kurzmeldungen aus einer Liste von Quellen) und `album` (gefundene Easter Eggs)
- **Kleinteile:** `dom`, `zeichen`, `portraet`. Gestaltung in `stil.css`, `buero.css`, `welt.css`

## Regeln

- **Logik bleibt getrennt.** Kein Browser, kein `Math.random`, keine Uhr in `src/logik`, `src/werte` und der Schnittstelle. Typen und Tests prüfen das.
- **Gleicher Startwert, gleiche Partie.** Zufall nur aus `logik/zufall.ts`. Über Wahl, Streik und Weltmarktkrisen entscheidet nie ein Wurf, sondern eine Ursache, die der Spieler vorher sieht.
- **Nur zwei Wege ändern eine Partie:** `fuehreAus(partie, staat, aktion)` und `schritt(partie)`. Einzige Ausnahme ist `neuanfang` nach dem Ende einer Amtszeit. Bots nehmen dieselben Aktionen zu denselben Kosten.
- **Fragen ändern nichts.** Alles in Schnittstelle, `weltsicht` und `lagesicht` liest nur. Tests vergleichen den Spielstand davor und danach.
- **Eier ändern nie den Spielstand,** auch nicht die Regeln oder die Balance. Was gefunden ist, merkt sich nur der Browser, Klicks nur die laufende Sitzung. Nie `drucke`, `melde` oder ein neues Feld in der Partie.
- **Zahlen gehören nach `src/werte`,** Texte ebenso. Neue Gesetze, Ereignisse, Briefe und Ziele sind nur Daten.
- **Waren zählen erst bei Ankunft.** Nichts verschwindet oder entsteht doppelt. Tests zählen nach.
- **Jede Wirkung auf die Stimmung hat eine Ursache mit Namen,** die der Spieler sieht. Alle stehen in `ursachen` in `logik/stimmung.ts`.
- **Jede Ablehnung nennt den Grund** in einem Satz, der sagt, was stattdessen geht.
- **Jede Wahl zeigt ihre Folgen vorher.** Wer nicht antwortet, bekommt nach der Bedenkzeit die erste Antwort. Fragen ohne Bedenkzeit (`in: null`, etwa alt oder neu aufbauen) warten ewig, kosten offen nichts und bekommen nie eine Ersatzantwort.
- **Texte im Spiel:** deutsch, geduzt, kurz, ohne Gedankenstriche, passend zu 1950. Bezeichner deutsch und ohne Umlaute.
- **Echt und erfunden:** Länder und Städte sind echt, Personen, Parteien und Zeitungen erfunden. Keine Namen, Bilder oder Töne aus anderen Spielen. Alle Bilder entstehen im Code.
- **Farbe allein trägt nie eine Aussage.** Dazu gehört ein Zeichen, Muster oder Text. `prefers-reduced-motion` gilt.
- **Keine weiteren Bibliotheken** ohne Begründung. Bisher TypeScript, Vite, Vitest und three.js.
- **Massenware als Instanzen.** Richtwert: unter 300 Zeichenaufrufe und unter 1 Million Dreiecke.
- **Das Repository ist öffentlich:** keine persönlichen Daten.

## Fallen

- **Zwei Partien, ein Regelsatz.** `partie.umfang` ist `land` (Westdeutschland) oder `europa`. Viele Werte gibt es doppelt, etwa `VOLK` und `VOLK_LAND`, `NOT` und `NOT_LAND`. Eine Änderung immer in beiden Partien prüfen.
- **Ein Monat ist nicht gleich lang.** Westdeutschland 24 Sekunden, Europa 12. Werte „je Monat“ in `src/werte` gelten für 12 Sekunden und werden mit `monatsfaktor` aus `logik/zeit.ts` malgenommen. Gesetzkosten gehen über `gesetzfaktor`. Nie selbst mit 48 oder 96 Schritten rechnen.
- **Eine Vorausrechnung.** Wie lange Vorrat und Kasse reichen, sagt nur `logik/versorgung.ts`. Ampel, Warnung, Handel und Beraterin lesen dort. Wer woanders nachrechnet, erzeugt Widersprüche auf dem Bildschirm.
- **Zwei Ratgeber.** `logik/landrat.ts` berät in Westdeutschland, `logik/rat.ts` in Europa und steuert dort zugleich die Bots.
- **`zufall` oder `wuerfel`.** `zufall(p)` verändert den Spielstand und darf nur in Regeln stehen. In Abfragen gehört `wuerfel` oder `waehleAus`, sonst ändert das Hinsehen die Partie.
- **Spielstand geändert?** Dann `VERSION` in `logik/partie.ts` erhöhen (jetzt 10). Ältere Stände werden abgelehnt, umgerechnet wird nicht. `spielstand.ts` vergleicht mit einer frischen Partie, neue Felder brauchen deshalb schon beim Start einen Wert. Ausnahme ist ein freiwilliges Feld wie `Staat.schnaps` oder `Gebaeude.innenstadt`: Es fehlt, bis es gebraucht wird, und `spielstand.ts` prüft es eigens. Dann bleibt die Nummer.
- **Neues Ereignis?** Immer ans Ende von `EREIGNISSE`. Die Stelle in der Liste geht in den Zufall ein, ein Einschub ändert alle Partien.
- **Karte geändert?** Wer Gebäude, Wege oder Gebiet ändert, erhöht `kartenstand`. Sonst malt die Ansicht nichts neu, und gemerkte Arbeitswege bleiben alt.
- **`europa.ts` und `westdeutschland.ts` sind erzeugt.** Nie von Hand ändern, sondern über `werkzeug/`.
- **Reihenfolge am Monatsende** steht in `partie.ts` (`monatEnde`) und in `docs/REGELN.md`, Abschnitt 2. Beides gemeinsam ändern.
- **Balance ist ein Test.** Wer nichts tut, verliert. Wer der Beraterin folgt, gewinnt knapp. Wer die Steuern überzieht, verliert. Die Spielweisen stehen in `tests/hilfen.ts` und `tests/zusammenspiel.test.ts`. Nach jeder Zahl, die Geld, Stimmung oder Versorgung bewegt, laufen lassen.
- **Zahl geändert?** Dann auch `docs/REGELN.md` ändern. Einige Zahlen wiederholen die Tests mit Absicht.
- **Baufortschritt ist nur eine Zahl.** Was wächst, bekommt seine Zeit im Modell mit `modell.waechst(von, bis, hoch, …)`. `bauten.gleicheAb` schickt dann nur den Fortschritt an die Grafikkarte. Er gehört nie in den Bestandstext, sonst stellt jedes Bild alle Häuser neu auf.
- **Was die Ansicht anlegt, gibt sie frei.** Bei jeder geladenen Partie baut `buehne.baueWelt` alles neu. Netze, Stoffe und Bilder brauchen deshalb ein `gibFrei`, das dort aufgerufen wird.
- **Am Rathaus ist wenig Platz.** Auf Höhe der kleinen Lok (bis 0,24) bleibt jeder Kern innerhalb von 0,48, und links vorn steht manchmal der Riesenzwerg. Zwerg und Aufstockung gibt es deshalb auch passend zur neuen Stadt. Tests messen nach.
- **Das Büro zeichnet sich ständig neu.** `buero/baustein.ts` gleicht nur Unterschiede ab, damit Fokus und Bildlauf bleiben. Kein `innerHTML` darüber schreiben.

## Ein neues Easter Egg

1. Eintrag in `KURIOSITAETEN` in `werte/kuriositaeten.ts`: Titel, Art, Stempel „Wahr“ oder „Erfunden“, Texte mit Zeitraum, Albumtext. Spieltexte bis 180 Zeichen, Albumtexte bis 240. Wahr ist nur, was eine Quelle hat, und die steht als Kommentar darüber. Keine echten Personen, Firmen und Filmtitel.
2. `wo` sagt, wer antwortet: `karte` (ein freies Feld, dazu `ort`), `haus` (dazu eine Zeile in `HAEUSER` in `kuriosesicht.ts`), `haushalt` und `gesetze` (Zettel auf dem Blatt) oder `vermischtes` (Ausschnitt in der Presse, höchstens zwei zugleich).
3. Steht etwas auf der Karte, kommt das Modell in `ansicht/kuriosmodelle.ts` und eine Zeile in `AUFBAU` in `ansicht/kurioses.ts`. Dort ist nur `Kuriosbild` bekannt: Name, Feld, Haus, Klicks und ob das Ei schon alles gezeigt hat. Alle Eier zusammen höchstens sechs Zeichenaufrufe, ohne Schatten. Bewegt wird nur, was im Bild ist, und nichts bei `prefers-reduced-motion`. Bäume und Gleise machen von selbst Platz.
4. Texte eines Eis nie umstellen, nur anhängen: Der Browser merkt sich ihre Nummer.
5. Es darf nie nerven: kein Ton, kein Fenster, keine Depesche. Beim Bauen, in der Stimmungskarte und in Häusern in Not schweigen alle.
6. Test in `tests/kuriositaeten.test.ts`: Zeitraum, Ort und was der Klick bringt. Im README steht nichts davon.

## Festlegungen

- Wege entstehen von selbst zum nächsten Lager und verschwinden, wenn niemand sie mehr braucht.
- Der Vorrat gilt für den ganzen Staat. Lager verkürzen Wege, begrenzen aber keine Mengen.
- Jeder Betrieb hat einen eigenen Träger. Weite Wege bremsen deshalb wirklich.
- Nichts kommt ohne Absender: Auch Nothilfe sagt, von wem und warum.
- In Westdeutschland gibt es keine Verträge, Projekte und anderen Staaten. `fuehreAus` lehnt sie mit Grund ab.

## Zusammenarbeit

- Nie direkt nach `main` schreiben. Jede Aufgabe ist ein Issue, jede Änderung ein kleiner Pull Request.
- Vor dem Anfangen `main` holen und offene Pull Requests lesen.
- `docs/IDEEN-2026-12-29.md` bleibt, wie sie ist.

## Prüfen im Browser

Tests sehen keinen Bildschirm. Vor jeder Fertigmeldung das Spiel selbst bedienen: bauen, ungültige Felder, Pause, Tempo, Büro, Handel, Stimmungskarte, Speichern, Neuladen, Fenster von 1024 bis 1920 Pixeln Breite.
Im Entwicklungsmodus liegt das laufende Spiel als `leitstand` auf `window`.
