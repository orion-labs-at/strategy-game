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
npm run datei      # alles in einer Seite: dist/eiserne-jahre.html, läuft per Doppelklick
```

Alle Tests zusammen dauern mit zwei Prozessen gut zehn Minuten, weil sie ganze Partien durchspielen. Allein `tests/kriegsmass.test.ts` braucht gut zwei.

## Aufbau

| Ort | Inhalt | Darf benutzen |
| --- | --- | --- |
| `src/werte` | Zahlen, Texte, Karten. Hier wird ausbalanciert. | nichts |
| `src/logik` | Regeln. Läuft ohne Browser. | `werte` |
| `src/schnittstelle.ts` | Einzige Verbindung zwischen Spiel und Bildschirm | `logik/index.ts`, `werte` |
| `src/weltsicht.ts` | Teil der Schnittstelle: Welt, Handel, Entscheidungen, Rat | `logik/index.ts`, `werte` |
| `src/lagesicht.ts` | Teil der Schnittstelle: Ampeln, „Warum?“, Zeitleiste, Fäden, Vergleich, Wahlabend | `logik/index.ts`, `werte` |
| `src/satiresicht.ts` | Teil der Schnittstelle: Anzeigen, Radio, Plakate, Tafeln, Zettel, Titel | `logik/index.ts`, `werte` |
| `src/vereinssicht.ts` | Teil der Schnittstelle: Vereinsregister, wer hinter einem Vereinsbrief steht, „Warum jetzt“ bei Vereinsakten | `logik/index.ts`, `werte` |
| `src/kuriosesicht.ts` | Teil der Schnittstelle: Easter Eggs, Spuren, Fundstücke und Umzüge, was gerade wo ist | `logik/index.ts`, `werte` |
| `src/gegnersicht.ts` | Teil der Schnittstelle: wer vor der Wahl gegen dich antritt, seine Vorwürfe, Reisen, das Radioduell mit allen Karten, das Podest auf der Karte und was er am Wahlabend sagt | `logik/index.ts`, `werte` |
| `src/kabinettsicht.ts` | Teil der Schnittstelle: das Kabinett. Stühle, Bewerber, Angebote mit Schätzung, Frage, Blase, Lagebericht, Sitzung, wem eine Akte gehört. Jeder Knopf bringt seinen fertigen Befehl mit | `logik/index.ts`, `werte`, `weltsicht.ts`, `lagesicht.ts` |
| `src/amtszeitsicht.ts` | Teil der Schnittstelle: ab der zweiten Amtszeit Vereidigung, Wünsche, Angebot und Stand der großen Werke, Armee, Urteile, ihre Termine auf der Zeitleiste | `logik/index.ts`, `werte` |
| `src/sorgensicht.ts` | Teil der Schnittstelle: worüber die Beraterin spricht, wenn kein Bau und kein Gesetz zu raten ist. Höchstens eine Sorge mit dem einen Schritt, der hilft | `logik/index.ts`, `werte`, `amtszeitsicht.ts`, `lagesicht.ts`, `weltsicht.ts` |
| `src/schlachtsicht.ts` | Schnittstelle der Stadtschlacht, getrennt von der Partie: Befehle, Schritt, was eine Seite sieht, Vorschau, Ereignisse, Texte, Auswertung | `logik/schlacht`, `werte` |
| `src/feldzugsicht.ts` | Teil der Schnittstelle (`spiel.krieg`): Krieg auf der Karte. Bild, Vorschau, Leiste, Fragen, Tisch, Bilanz, Funk. Über den Gegner steht dort nie mehr, als eigene Leute sehen | `logik/index.ts`, `logik/feldzug`, `werte` |
| `src/streitsicht.ts` | Teil der Schnittstelle (`spiel.streit`): der Streit vor dem Krieg und was danach bleibt. Karte mit Zettel, das offene Blatt, Zeile im Haushalt, Termine, Rat, der Stein. Jeder Knopf bringt seinen fertigen Befehl mit | `logik/index.ts`, `logik/feldzug`, `werte` |
| `src/ansicht` | 3D mit three.js, dazu flache Karten und Schilder | `schnittstelle.ts` |
| `src/klang` | Musik und Geräusche, ganz im Code erzeugt | Typen aus `schnittstelle.ts` |
| `src/oberflaeche` | Leisten, Fenster, Büro, Eingabe, Speichern | `schnittstelle.ts`, `ansicht`, `klang` |
| `tests` | Regeln, ganze Partien, Texte, Kamera. Helfer in `hilfen.ts` | alles |
| `werkzeug` | Skripte, die die beiden Karten und den Stand für „Feldzug 1954“ erzeugen und das Spiel in eine einzelne Seite packen | |

### `src/werte`

| Dateien | Inhalt |
| --- | --- |
| `zeit`, `wirtschaft` | Schritt, Monat, Volk, Not, Winter, Wohnstufen, Nothilfe |
| `waren`, `gebaeude`, `handel` | Waren, Kosten und Rezepte, Preise und Jahreszeiten |
| `politik`, `steuern` | Gruppen, Parteien, Gesetze, Ursachen der Stimmung, Wahl, Streik, Versprechen, Steuern |
| `szenarien`, `westdeutschland` | Startlage der zehn Städte, Karte (erzeugt) |
| `ereignisse`, `figuren`, `leserbriefe`, `ziele` | Geschichten, wiederkehrende Personen, Briefe, Staatsziele |
| `innenstadt` | Alt oder neu aufbauen: Preise nach Größe, Anlass und Antworten je Stadt |
| `schnapsideen` | Zehn Einfälle, die der Spieler selbst erlässt. Ihre Nachspiele stehen in `ereignisse` vor den Vereinsakten |
| `kabinett` | Ämter, neun Personen in Zahlen, Tempo, Aufgaben, Richtlinien, Treue, Regler und in `AKTENAMT`, wem welche Akte gehört. Was die Leute sonst sagen, steht in `kabinetttexte` |
| `presse`, `chronik`, `buerger`, `themen` | Schlagzeilen, Wendepunkte, Bürger, gemeinsame Satzbausteine |
| `scherz` | Wann gelacht werden darf und worauf eine Zeile wartet (`Moment`) |
| `vereine` | Acht Vereine in vier Paaren: Wortführer, woraus sie wachsen, Fahrplan, Größen. Ihre Briefe stehen in `leserbriefe`, ihre Akten in `ereignisse`, jeweils mit dem Feld `verein` |
| `gegner`, `gegnertexte` | Gegenkandidatur und Radioduell vor der Wahl: Zeitplan und Wirkung, die drei Figuren, alles, was sie sagen, und deine Antworten. Ihre nüchternen Schlagzeilen stehen in `presse` |
| `amtszeit`, `armeetexte`, `urteile` | Zweite Amtszeit: große Werke, Wünsche, Gewöhnung, Zuzug, Müdigkeit, Armee und die Sätze dazu. In `armeetexte` steht alles für das Armeeblatt, die Zeile im Haushalt und das Feld bei Bremen. Titel und Gründe im Urteil der Geschichte |
| `anzeigen`, `radio`, `fundstuecke`, `titel` | Satire am Rand: Anzeigen und Plakate, Sendungen, Tafeln, Zettel und Sätze der Beraterin, Titel am Wahlabend |
| `kuriositaeten` | Easter Eggs, Spuren der Vereine und Fundstücke: wann, wo, welcher Text und was daran stimmt. Quellen als Kommentar |
| `lage`, `rat` | Schwellen der Ampeln und Lagewerte, Gewichte der Beraterin |
| `karte` | Kartengröße, Gelände, Rohstoffe und Wegkosten für beide Partien, dazu die Form der Hauptstadtkarten |
| `schlacht`, `schlachtstadt`, `schlachttexte`, `schlachtbild` | Stadtschlacht: alle Zahlen, Wien und Dreiwasser mit Truppen und Plänen als reine Daten, alle Sätze. In `schlachtbild` steht, wie die Stadt aussieht, samt Vorräten und Obergrenzen fürs Zeichnen |
| `feldzug`, `feldzugkarte`, `feldzugtexte`, `kriegsbild` | Krieg auf der Karte: alle Zahlen, Orte, Strecken, Truppen und Pläne als reine Daten, alle Sätze. In `kriegsbild` stehen Maße, Tempo und Obergrenzen fürs Zeichnen |
| `krieg`, `streittexte` | Streit, Ultimatum und was ein Krieg im Land kostet und hinterlässt: alle Zahlen, alle Sätze |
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
| `politik`, `stimmung`, `wahl`, `wahlsorge` | Gesetze und Versprechen, Ursachen und Streik, Wahlkampf, Wahl und Umsturz. `wahlsorge` schaut bis zu einem Jahr voraus: Wo stehst du am Wahltag, und was kostet dich am meisten |
| `gegner` | Gegenkandidatur: wer antritt, was er dir vorwirft, was es kostet, wann es erledigt ist und was nach der Wahl davon bleibt. Radioduell: welche Fragen kommen, was eine Antwort bewegt und wie es ausgeht |
| `kabinett` | Einstellen, Richtlinien, was ein Minister als Nächstes tut, „Frag mich“, Alt oder neu, was die Beraterin dir noch vorlegt |
| `akten`, `auftraege`, `treue` | Wer eine Akte entscheidet und wie. Aufgaben mit Schätzung und Abrechnung. Buch, Treue, Bedingungen, Geheimnisse, Sitzung und wer geht |
| `amtszeit` | Ab dem ersten Wahlsieg: Antritt, das große Werk mit Platz, Raten und Stufen. `belege` sperrt die Felder, `wirkt` setzt, was ein Werk gerade bringt und kostet. Wünsche und Gewöhnung rechnet `stimmung`, den Zuzug `volk` |
| `themen` | Die drei großen Fragen nach dem ersten Wahlsieg: welche wann dran ist (`themenplan`), und was für sie spricht (`anlass`). Angekündigt und beantwortet werden sie in `ereignisse` |
| `wehr` | Eigene Armee: Zustimmung der Westmächte, Ja mit und ohne Frage, Aufbau, Sold. Die Zahl der Divisionen ändert von außen nur `setzeDivisionen` |
| `wort` | Was von einer gewonnenen Wahl bleibt: das Wahlversprechen, geprüft nach einem Jahr, und der teuerste offene Vorwurf |
| `urteil` | Urteil der Geschichte am Ende jeder Amtszeit: misst jeden Titel, holt die Gründe aus Chronik und Bestand und schreibt die Seite. Ein neuer Titel braucht einen Eintrag in `URTEILE`, sein Maß in `MASS` und einen Fall in `tests/urteil.test.ts` |
| `lagewerte`, `ereignisse`, `leserbriefe` | Messwerte von 0 bis 1, daraus reifen Geschichten |
| `innenstadt` | Alt oder neu: welche Stadt offen ist, Bezahlen, Fertigstellung, `stadtgesicht` für die Karte |
| `schnapsideen` | Erlassen, Ruhezeit, welches Nachspiel kommt, dazu Zwerg, Rakete und Biergärten für die Karte |
| `presse`, `chronik`, `meldungen`, `buerger` | Was gedruckt, gemerkt, gemeldet und gesagt wird |
| `scherz`, `verzierung` | `darfScherzen`, der einzige Schalter für jeden Witz, und welche Anzeige, Radiozeile oder Tafel gerade dran ist |
| `vereine` | Gründung, Wachsen, Brief, Höhepunkt oder Bündnis der Vereine, nur in Westdeutschland und nur für den Spieler |
| `landrat` | Beraterin in Westdeutschland. Minister lesen denselben Rat, mit `Sicht` nur weiter voraus |
| `weltmarkt` | Handel in Westdeutschland |
| `weltlage` | Weltwirtschaft und was die Weltpreise durcheinanderbringt, in beiden Umfängen |
| `rat`, `bots`, `kern`, `regionen`, `routen`, `handel`, `weltform` | Testlauf Europa: Bewertung, Bots, ihre Hauptstadt, Ausbau, Fracht, Verträge, Karte |
| `rang` | Staatsziele und Rangliste |
| `schlacht/` | Stadtschlacht, ganz für sich: `schlacht` (ein Schritt), `befehle`, `bewegung`, `wege`, `feld`, `lage` (Sicht und Kraft), `kampf`, `artillerie`, `moral`, `wende`, `general` und `plan`, `start`, `auswertung` |
| `krieg` | Hängt den Feldzug in die Partie: Typen, Befehle, ein Schritt je Schritt, was Land und Leute davon spüren (`kriegsgruende`, `kampfgebiet`, `streitkosten`), ob Krieg oder Mobilmachung ist (`kriegszeit`), was am Ende bleibt. `beginneKrieg` ruft `streit`, dazu `mitErstemSchuss` in `feldzugsicht.ts` für den Menüpunkt „Feldzug 1954“ |
| `streit` | Was sich um den Krieg von Monat zu Monat tut: Kurs, Groll, Mobilmachung, Ultimatum, Übergabe, Kriegskasse, Trümmer, Heimkehr. `befiehlKrieg` nimmt jeden Befehl an, `ausblick` sagt voraus, was kommt. Nur `partie` ruft `kriegstag`, `kriegMonat` und `kriegskasse` |
| `feldzug/` | Regeln des Kriegs, ohne Partie: `stand` (Abfragen), `schritt`, `kraft`, `kampf`, `gefecht` (die Naht zur Stadtschlacht), `nachschub`, `befehle` (für beide Seiten), `general` (für beide Seiten), `stab` (was der Spieler ihm vorgibt), `fragen`, `frieden`, `linie`, `heil` (Prüfung beim Laden) |
| `index` | Öffentliche Seite der Logik |

### `src/ansicht` und `src/oberflaeche`

- **Szene:** `buehne` baut auf und zeichnet. `kamera`, `blick` (Mausklick trifft Feld), `licht` (Tag und Nacht), `grafikstufen` (was Einfach und Mittel weglassen, wann Automatisch heruntergeht), `relief`, `boden`, `natur`, `grenzen`
- **Häuser:** `modell` und `bauteile` sind der Baukasten, `gebaeudemodelle` und `stadtmodelle` die Modelle, `bauten` stellt sie auf
- **Stadtbild:** `stilmodelle` baut Innenstadt und Wohnhäuser offen, alt oder neu, dazu Baustelle und Kran. Welcher Kern zu welcher Stadt gehört, sagt nur `kernart` in `bauten`. `boden` malt Pflaster oder Platten darunter und um neue Städte breite Straßen. `stadtfoto` nimmt die beiden Bilder für die Akte und die kleinen Bilder fürs Baumenü auf
- **Bewegung:** `leben` (Träger, Rauch, Demonstranten, Umzüge der Vereine, die Kundgebung der Gegenseite und die Leute am Gleis), `strecken`, `verkehr` und `fahrzeuge` (Lastwagen, Züge, Kähne)
- **Easter Eggs:** `kuriosmodelle` sind die Modelle, `ansicht/kurioses` stellt sie auf die Karte und bewegt sie, `oberflaeche/kurioses` ist der Wächter: Klicks, Funde, was gerade zu lesen ist
- **Satire auf der Karte:** `satiremodelle` sind die Modelle von Spuren, Fundstücken, Ständen und dem Podest der Gegenseite, `satirebilder` legt sie in ein gemeinsames Netz. Zu finden sind sie über denselben Wächter und im selben Album wie die Easter Eggs
- **Schnapsideen:** `schnapsbilder` stellt Mondrakete, Riesenzwerg und Festzelte auf, die Modelle liegen in `schnapsmodelle`. `raketenflug` ist der Start als reine Funktion der Zeit
- **Große Werke:** `werkmodelle` baut Turm, Messe und Autobahn, `werke` stellt sie auf die Karte und lässt sie wachsen. Jeder Punkt trägt als `reife`, ab welchem Fortschritt er da ist, `modellstand` bringt das mit den Namen der Stufen zusammen. `werkfoto` nimmt die Bilder für das Geschichtsbuch auf, `strassenfoto` dieselbe Straße damals und heute. `trasse` legt die Autobahn neben Häuser, über Gleise und Wasser, als reine Rechnung aus der Karte. `gaeste` sagt, wo bei der Einweihung und danach Leute stehen und gehen, gezeichnet werden sie in `leben`
- **Das Feld bei Bremen:** `armeemodelle` baut Pflöcke, Sportplatz und Kaserne, `armeebild` stellt auf, was `armeefeld()` sagt. Immer nur ein Netz: Fahne, Turner und Läufer bewegt der Shader nach ihrer Lage im Modell. Baustellen liegen mit `nurBis` im selben Netz und werden weggelassen, sobald alles steht
- **Stadtschlacht:** `schlacht/` ist die eigene Bühne des Gefechts und liest nur `schlachtsicht.ts`. `schlachtbuehne` verbindet, `stadtbild`, `haeuser`, `wahrzeichen`, `stadtnetz`, `stadtaufbau`, `stadtstoff` und `grund` bauen die Stadt aus dem Plan der Regeln, `heer` und `truppen` die Verbände, `wirkung` Rauch, Feuer und Einschläge als reine Rechnung aus der Zeit, `schlachtschilder` alles Flache darüber. Hat ein Stadtbild das Feld `land`, ist es eine Kleinstadt: `kleinstadt` baut die Häuser, `landbauten` Kirche, Zollamt, Bahnhof und Brücke, `landgrund` Boden, Ufer, Hügel und die Karte darunter, `uferlinie` zieht die Ufer glatt. `werkzeug/schlachtprobe.html` zeigt nur das Bild, ohne Bedienung und nie im Spielbau
- **Krieg auf der Karte:** `krieg/` liest nur die fertige Lage aus `feldzugsicht.ts`. `kriegsbild` verbindet und stellt Truppen, Häuser, Gräben und Laster auf, `kriegsland` legt Farbe, Schraffur und Linie auf den Boden, `kriegsspuren` sind Nachschub und Pfeile, `kriegsmodelle` die Formen, `kriegsschilder` die Tafeln. Rauch und Feuer kommen aus `schlacht/wirkung`. `buehne` legt es an, sobald ein Auftrag `krieg` mitbringt, und räumt es danach weg. Wir sind blau, glatt und ein Quadrat, der Gegner ist orange, gestreift und eine Raute: Es geht auch ohne Farbe. Das Ziel des Generals trägt überall denselben gelben Wimpel, nie die Fahne einer Seite. Außerhalb der gemalten Landesgrenze liegt nichts. `stelle` baut je Bild höchstens ein Stück neu. `werkzeug/kriegsprobe.html` zeigt ganze Kriege ohne Bedienung und nie im Spielbau
- **Flach:** `schilder`, `stimmungsbild`, `lagekarte`, `weltbild`, `warenbilder`, `flagge`, `farben`
- **`leitstand`** hält alles zusammen: Bildlauf, Auswahl, welches Fenster offen ist. `eingabe` kennt Maus und Tasten
- **Leisten:** `kopfleiste`, `zeitleiste`, `baumenue`, `ketten`, `berater`, `depeschen`, `zeigertext`, `auskunft`, `werktafel` und `armeetafel` (Auskunft am großen Werk und am Feld bei Bremen, Gestaltung in `werk.css`), `wehrzeile` (Stand der Armee und ihr Knopf, für Haushalt und Auskunft), `warum`
- **Fenster:** `entscheidungskarte`, `armeeblatt` (die Armeefrage auf einem eigenen Blatt, aufgeschlagen von `entscheidungskarte`), `titelblatt`, `ansichtskarte` (Gruß aus einer fertigen Stadt), `duell` (Radiostudio vor der Wahl, die Uhr steht so lange), `buch` (Geschichtsbuch: das Urteil über jede Amtszeit, nach einem Wahlsieg dahinter Vereidigung und Wahl des großen Werks, Gestaltung in `buch.css`), `einweihung` (wer das Band durchschneidet, hält nichts an), `ende`, `wahlkarte`, `menue`, `einstellungen`, `speicher`, `marktfenster` und `handelsblatt` (Handel), `weltfenster`, `staatenblatt`, `staatseditor` (Europa)
- **Stadtschlacht:** `gefecht/` ist die ganze Bedienung und liest nur `schlachtsicht.ts`. `tor` hängt am Leitstand als `leitstand.gefecht` und lädt den Rest erst, wenn es losgeht. So lange steht die Partie, zeichnet nicht und hört keine Taste. `lauf` (Ablauf, Auswahl, Befehle), `rat` (was als Nächstes zu tun ist), `funk` (höchstens zwei Zettel) und `geraeusch` (Obergrenzen gegen Geknatter) laufen ohne Browser. `gefecht` verbindet sie mit Bild, Ton, `eingabe`, `leiste`, `blatt` und `skizze`. `einsatz` ist nur die Form, in der ein Gefecht Folgen bekommt: Wer es vergibt, erfährt Anfang, Stand und Ende.
- **Krieg im Land:** `feldzug/` ist die Bedienung des Kriegs und liest nur `feldzugsicht.ts`, für das Gefecht dazu `schlachtsicht.ts`. `tor` hängt am Leitstand als `leitstand.krieg` und lädt den Rest mit dem ersten Schuss. Was davor war, steht in `spiel.streit`, `leitstand.zeigeStreit` ist die Stelle, an der es sich öffnet. Die Partie läuft weiter. `feldzug` (Klasse `Tafel`) verbindet, `generalskarte`, `ortszettel`, `kriegsblatt`, `tisch`, `bilanzblatt` und `kriegsleiste` sind reine Bausteine, `kriegston` hört dem Funk zu. `einsatz` bindet das Gefecht um Dreiwasser an den Feldzug und speichert, `gefechtsblatt` sind die Blätter davor und danach. Öffnet sich ein Blatt über Orten, rückt `Tafel` die Karte daneben und danach zurück. `feldzugstand.json` ist der mitgelieferte Stand
- **Streit vor dem Krieg:** `streit/` liest nur `streitsicht.ts` und leiht sich Papiere und Gestaltung aus `feldzug/`. `streit` (Klasse `Streittafel`) hängt am Leitstand als `leitstand.streit` und verbindet, `streitkarte`, `streitzettel`, `streitblatt` und `stein` sind reine Bausteine. Ein Blatt kommt über die Schlange als `krieg` herein. `--streit` ist die Höhe der Karte, darunter beginnen Beraterin und Meldungen. Beginnt der Krieg, verschwindet alles im selben Bild, und `feldzug/` übernimmt
- **Büro:** `staatsbuero` ist der Rahmen. In `buero/` liegen die Blätter `schreibtisch`, `haushalt`, `volk`, `gesetze`, `presse`, `wahlkampf`, `schnapsideen` und ihre Bausteine `baustein`, `blatt`, `zeichnung`, `schnapsbild`, `wandkarte`, `folgen`, `folgenblock`, `tendenz`, `drang`. Unter `presse` liegen `vermischtes` (Kurzmeldungen aus einer Liste von Quellen) und `album` (gefundene Easter Eggs)
- **Kleinteile:** `dom`, `zeichen`, `portraet`. Gestaltung in `stil.css`, `buero.css`, `welt.css`, `gefecht/gefecht.css`, `feldzug/feldzug.css`, `streit/streit.css`

### `src/klang`

- **`stuecke`** enthält alle Stücke als Daten: Akkorde, Melodie, Besetzung, Lautstärke und die Lagen, in denen sie passen. Neues Stück? Nur hier eintragen, die Tests prüfen Takte, Umfang und Anfang
- **`programm`** wählt das nächste Stück und bestimmt die Stille davor. Alle Stücke kommen gleich oft dran, keine Melodie vor Ablauf einer Viertelstunde, außer im Gefecht und bei „Durchgehend“. Bei „Normal“ ist es in ruhiger Lage gut die Hälfte der Zeit still. Nur Krise und Gefecht holen die Kapelle aus der Pause
- **`partitur`** macht daraus Noten, Takt für Takt: Begleitung, Soli, jedes Mal in anderer Fassung. Läuft ohne Browser
- **`proben`** rechnet Klavier, Vibraphon, Bass, Pauke und Besen als Zahlenreihen aus, `instrumente` spielt sie und dazu Bläser und Streicher. Jede Probe gibt es einmal, `fuelleLager` rechnet sie nach und nach voraus
- **`geraeusche`** baut jedes Geräusch aus Rauschen und Tönen, `anlage` ist das Mischpult: Lautstärken, Vorrang, Umgebung und drei Podien, damit ein Stück ausklingen kann, während das nächste schon beginnt
- **`lage`** entscheidet, welche Lage gerade herrscht und welches Geräusch passt. Reine Funktionen, dort wird abgestimmt
- **`oberflaeche/ton.ts`** hört dem Spiel zu. Nur dort hängt der Klang am Spiel. Im Gefecht sagt `gefecht` der Kapelle, was sie spielt, im Krieg `leitstand.krieg.musik`, und das Radio schweigt. Sieg und Niederlage spielt `ende` selbst, sobald das Ergebnis dasteht

## Regeln

- **Logik bleibt getrennt.** Kein Browser, kein `Math.random`, keine Uhr in `src/logik`, `src/werte` und der Schnittstelle. Typen und Tests prüfen das.
- **Gleicher Startwert, gleiche Partie.** Zufall nur aus `logik/zufall.ts`. Über Wahl, Streik und Weltmarktkrisen entscheidet nie ein Wurf, sondern eine Ursache, die der Spieler vorher sieht.
- **Nur zwei Wege ändern eine Partie:** `fuehreAus(partie, staat, aktion)` und `schritt(partie)`. Einzige Ausnahme ist `neuanfang` nach dem Ende einer Amtszeit. Bots und Minister nehmen dieselben Aktionen zu denselben Kosten.
- **Fragen ändern nichts.** Alles in Schnittstelle, `weltsicht`, `lagesicht`, `satiresicht`, `vereinssicht`, `kuriosesicht`, `gegnersicht`, `kabinettsicht`, `amtszeitsicht`, `sorgensicht`, `feldzugsicht` und `streitsicht` liest nur. Tests vergleichen den Spielstand davor und danach.
- **Eier ändern nie den Spielstand,** auch nicht die Regeln oder die Balance. Was gefunden ist, merkt sich nur der Browser, Klicks nur die laufende Sitzung. Nie `drucke`, `melde` oder ein neues Feld in der Partie.
- **Zahlen gehören nach `src/werte`,** Texte ebenso. Neue Gesetze, Ereignisse, Briefe und Ziele sind nur Daten.
- **Waren zählen erst bei Ankunft.** Nichts verschwindet oder entsteht doppelt. Tests zählen nach.
- **Jede Wirkung auf die Stimmung hat eine Ursache mit Namen,** die der Spieler sieht. Alle stehen in `ursachen` in `logik/stimmung.ts`.
- **Jede Ablehnung nennt den Grund** in einem Satz, der sagt, was stattdessen geht.
- **Jede Wahl zeigt ihre Folgen vorher.** Wer nicht antwortet, bekommt nach der Bedenkzeit die erste Antwort. Fragen ohne Bedenkzeit (`in: null`, etwa alt oder neu aufbauen) warten ewig, kosten offen nichts und bekommen nie eine Ersatzantwort.
- **Texte im Spiel:** deutsch, geduzt, kurz, ohne Gedankenstriche, passend zu 1950. Bezeichner deutsch und ohne Umlaute.
- **Echt und erfunden:** Länder und Städte sind echt, Personen, Parteien und Zeitungen erfunden. Keine Namen, Bilder oder Töne aus anderen Spielen. Alle Bilder entstehen im Code.
- **Ton allein trägt nie eine Aussage.** Jedes Geräusch steht für etwas, das auch zu sehen ist. Das Telefon bleibt für Staatschefs frei, die Sirene für einen Angriff auf eine eigene Stadt, höchstens einmal im Monat.
- **Farbe allein trägt nie eine Aussage.** Dazu gehört ein Zeichen, Muster oder Text. `prefers-reduced-motion` gilt.
- **Keine weiteren Bibliotheken** ohne Begründung. Bisher TypeScript, Vite, Vitest und three.js.
- **Massenware als Instanzen.** Richtwert: unter 300 Zeichenaufrufe und unter 1 Million Dreiecke.
- **Das Repository ist öffentlich:** keine persönlichen Daten.

## Humor

- **Ziel:** nach oben und zur Seite, auf Macht, Ämter, Geschäftemacher, Moden und die eigene Regierung. Nie auf Herkunft, Hautfarbe, Glauben, Geschlecht, Sexualität, Behinderung oder Armut.
- **Alle gleich:** Politisches kommt als Paar oder komplett. Vier Parteien, vier Plakate.
- **Not schaltet Witze ab:** Jeder Witz fragt vorher `darfScherzen`, auch die Ausschnitte der Eier unter „Vermischtes“. Es gibt keine zweite Abfrage daneben. Im Krieg und einen Monat danach sagt sie immer nein.
- **Tabu:** Kriegsopfer, Vertreibung, Verfolgung, Kolonialgewalt, Krankheiten, Impfungen, Suchmeldungen nach Menschen. Die Sperrliste im Test bleibt.
- **Verschwörung nur als Unsinn:** Nie steckt eine Gruppe dahinter.
- **Alles erfunden:** keine echten Personen, Parteien, Firmen, Marken, Zeitungen oder Vereine, auch nicht leicht verändert. Neue Namen vor der Veröffentlichung prüfen.
- **Kurz:** Der Witz steht am Satzende, danach kommt keine Erklärung.
- **Ein Witz, eine Heimat:** Andere Stellen verweisen nur darauf. Jeder Auftritt braucht einen neuen Einfall. Satire und Easter Eggs beginnen nie gleich und teilen keine Wendung, ein Test vergleicht sie.
- **Der beste Schluss:** Die Leute bekommen genau, was sie wollten.
- **Regel oder Verzierung:** Ein Witz hat Folgen, die vorher dastehen, oder er steht nie im Weg. Verzierung kommt nie in den Meldungsstreifen und einmal je Partie.
- **Kein Zufall:** `wuerfel` statt `zufall`. Witze reifen nicht und bremsen keine ernste Akte.
- **Sparsam mit Mustern je Abschnitt:** eine Kommission, eine Warteschlange, ein Verein, der sich selbst auflöst.
- **Probe:** Zwei Leute lesen laut vor. Wo keiner lacht, wird gestrichen.

So ist es gebaut: Texte stehen in `src/werte`, ihr Anlass als `wann` daneben. Was schon dran war, merkt sich `druck.zaehler` mit dem Monat. Der Schalter „Satire“ blendet nur aus, die Partie läuft gleich weiter. Er wirkt allein über `leitstand.satire`, die Oberfläche fragt nie `spiel.satire()` direkt. Auf der Karte wirkt er im Wächter `oberflaeche/kurioses.ts`: Umzüge, Spuren und Fundstücke verschwinden. Easter Eggs und Album blendet er nicht aus, sie sind zum Suchen da. Zeilen mit `wann: { verein }` warten auf `hatVerein` in `logik/scherz.ts`.

**Vereine sind Regeln, keine Verzierung.** Sie nehmen nur vorhandene Plätze ein: Ihr Brief kommt statt eines gewöhnlichen, ihre Akte über `nachspiel`. Neue Briefe und Akten gehören ans Ende ihrer Liste, weil die Stelle in `wuerfel` eingeht. Alle Monate in `VEREINSREGEL` gelten für die erste Wahlperiode, `fahrplan` rechnet spätere um. Wer die Zahlen ändert, misst nach: Alle vier Paare und alle drei Ausgänge sollen vorkommen, und das Wahlergebnis darf sich im Mittel um höchstens einen Punkt bewegen.

**Umzüge, Spuren und Fundstücke** liest `kuriosesicht.ts` aus dem Spielstand, gespeichert wird davon nichts. Ein Umzug läuft, solange die eigene Akte eines Vereins offen ist, nie in der Not, bei Streik, neben echten Demonstranten oder auf Bauplätzen. Eine Spur steht nur für den Verein, der seinen großen Tag hatte, und erst nach der Antwort. In der Not bleibt alles stehen und schweigt (`stumm`).

**Das Podest der Gegenseite** steht ein bis zwei Monate vor der größten Stadt des Bezirks, erst mit Schild, dann mit Rede. `kundgebung` sucht den Platz und weicht Umzügen, Spuren und Fundstücken aus, `aufzuege` in `ansicht/leben.ts` lässt es neben echten Demonstranten und auf Bauplätzen weg. Der Leitstand fragt nur neu, wenn sich Monat, Karte oder `kuriosstand` ändern. In der Not und bei Streik fehlen Fahnen und Hund.

## Fallen

- **Zwei Partien, ein Regelsatz.** `partie.umfang` ist `land` (Westdeutschland) oder `europa`. Viele Werte gibt es doppelt, etwa `VOLK` und `VOLK_LAND`, `NOT` und `NOT_LAND`. Eine Änderung immer in beiden Partien prüfen.
- **Ein Monat ist nicht gleich lang.** Westdeutschland 24 Sekunden, Europa 12. Werte „je Monat“ in `src/werte` gelten für 12 Sekunden und werden mit `monatsfaktor` aus `logik/zeit.ts` malgenommen. Gesetzkosten gehen über `gesetzfaktor`. Nie selbst mit 48 oder 96 Schritten rechnen.
- **Eine Vorausrechnung.** Wie lange Vorrat und Kasse reichen, sagt nur `logik/versorgung.ts`. Ampel, Warnung, Handel und Beraterin lesen dort. Wer woanders nachrechnet, erzeugt Widersprüche auf dem Bildschirm.
- **Zwei Ratgeber.** `logik/landrat.ts` berät in Westdeutschland, `logik/rat.ts` in Europa und steuert dort zugleich die Bots.
- **`zufall` oder `wuerfel`.** `zufall(p)` verändert den Spielstand und darf nur in Regeln stehen. In Abfragen gehört `wuerfel` oder `waehleAus`, sonst ändert das Hinsehen die Partie.
- **Spielstand geändert?** Dann `VERSION` in `logik/partie.ts` erhöhen (jetzt 10). Ältere Stände werden abgelehnt, umgerechnet wird nicht. `spielstand.ts` vergleicht mit einer frischen Partie, neue Felder brauchen deshalb schon beim Start einen Wert. Ausnahme ist ein freiwilliges Feld wie `Staat.schnaps` oder `Gebaeude.innenstadt`: Es fehlt, bis es gebraucht wird, und `spielstand.ts` prüft es eigens. Dann bleibt die Nummer.
- **Neues Ereignis?** Immer ans Ende von `EREIGNISSE`. Die Stelle in der Liste geht in den Zufall ein, ein Einschub ändert alle Partien. In Westdeutschland bekommt es dazu eine Zeile in `AKTENAMT`: Amt, Klasse und zu jeder Antwort einen Wert.
- **Ohne Kabinett läuft dieselbe Partie.** `Staat.kabinett` fehlt, bis der erste Befehl kommt. Jede Regel dazu fragt zuerst danach, ein Test vergleicht die Spielstände.
- **Gemerktes darf nur vom Spielstand abhängen.** Minister und Bots lesen `besterPlatz`. Ändert etwas Neues den besten Platz, gehört es in den Schlüssel dort. Sonst baut ein Minister woanders, nur weil vorher jemand nachgesehen hat.
- **Meldung umformuliert?** `klang/lage.ts` erkennt Bauende, Streik, Wahl und Abstimmung am Anfang des Satzes. Ein Test vergleicht die Sätze.
- **Neuer Knopf mit einem Befehl?** In der Oberfläche immer `leitstand.befiehl` oder `tue`, nie `spiel.befehl`. Sonst bleiben Stempel, Hammer und Ablehnung stumm. Ein Test sucht danach.
- **Karte geändert?** Wer Gebäude, Wege oder Gebiet ändert, erhöht `kartenstand`. Sonst malt die Ansicht nichts neu, und gemerkte Arbeitswege bleiben alt.
- **`europa.ts` und `westdeutschland.ts` sind erzeugt.** Nie von Hand ändern, sondern über `werkzeug/`.
- **`feldzugstand.json` ist erzeugt.** Ändern sich Regeln oder die Form des Spielstands, neu schreiben mit `node werkzeug/feldzugstand.mjs` (gut zehn Sekunden, gleiche Regeln geben Zeichen für Zeichen dasselbe). Das Werkzeug druckt Zustimmung, Geld und Divisionen: Sind sie schlecht, einen anderen Tag in `AB` nehmen. `tests/feldzugstand.test.ts` prüft, dass er lädt und zum Krieg passt.
- **Der Feldzug aus dem Menü schreibt nur auf den Platz `feldzug`.** `selbsttaetig` in `speicher.ts` entscheidet das am Startwert. So überschreibt er nie die Partie, die der Spieler selbst begonnen hat.
- **Der Krieg kennt zwei Uhren.** Der Feldzug rechnet in Schritten (`kriegstag`), Streit, Kasse und Heimkehr am Monatswechsel (`kriegMonat` vor dem Wahltag, `kriegskasse` nach dem Haushalt). Was `ausblick` verspricht, muss `kriegMonat` halten. Ein Test vergleicht beide.
- **Ein gewonnenes Gefecht ist eine gewonnene Stadt.** `nachStadtschlacht` setzt den Fortschritt auf 100, und dort bleibt er, auch wenn Verstärkung kommt. Auf anderem Weg erreicht ein Angriff die 100 erst, wenn der Ort fällt.
- **Zahl am Streit oder Krieg geändert?** `tests/kriegsmass.test.ts` merkt nur grobe Fehler. Die Messwerte und ihre Startwerte stehen in `docs/REGELN.md`, Abschnitt 27. Gemessen wird an neuen Startwerten, nicht an denen, an denen gestellt wurde.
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

**Eine Spur oder ein Fundstück** ist ein Eintrag mit `art: 'satire'`, immer ganz am Ende der Liste, sonst rücken die Easter Eggs auf der Karte. Mit `verein` ist es eine Spur. Hängt ein Fundstück nicht nur am Monat, kommt eine Zeile in `WANN` in `kuriosesicht.ts`. Höchstens `KURIOSREGEL.fundstuecke` stehen zugleich, wer weiter oben steht, geht vor. Das Modell kommt in `SATIREMODELLE`, ohne Schrift, höchstens 2.600 Dreiecke, leuchtende Fenster dazu in `SCHEIN`. Den Platz sucht `satireplatz`: frei, eigenes Land, nicht neben einem Rathaus, möglichst eben und gut zu sehen. Baut dort jemand, zieht das Stück um. Tests in `tests/satirekarte.test.ts`.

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
