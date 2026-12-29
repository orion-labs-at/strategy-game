# Spielregeln mit Startwerten

Die Zahlendatei des laufenden Spiels. Alle Werte sind Startwerte und gehören in Datendateien, nicht in den Programmcode. Was schon gebaut ist, steht in `src/werte` und gilt dort. Eine Etappe in Klammern oder in der Spalte „Ab Etappe“ heißt: kommt erst dann. Weicht `spiellogik-entwurf.js` ab, gilt diese Datei.

## 1. Zeit

- 1 Spielmonat = 12 Sekunden bei Normaltempo. Tempo: Pause, 1x, 2x, 4x
- **Die Partie hat kein festes Ende.** Bei Normaltempo ohne Pausen dauert ein Spieljahr 2 Minuten und 24 Sekunden, ein Jahrzehnt 24 Minuten. Von 1950 bis 1990 vergehen also rund 96 Minuten, danach läuft der Kalender weiter (`PLAN.md`, Abschnitt 3)
- Die Logik rechnet in festen Schritten von 0,25 Sekunden, ein Monat hat 48. Das Tempo ändert nur, wie schnell die Schritte laufen, nie das Ergebnis
- In der Pause kann man alles planen und befehlen
- Nur dringende Meldungen halten das Spiel an, zum Beispiel Kriegserklärung, Ultimatum, Wahl oder der Beginn einer Stadtschlacht (abschaltbar). Welche Stufen es gibt, steht in `STAAT.md`, Abschnitt 2
- Alles andere wartet seine Frist ab, üblich sind 4 Monate. Antwortest du nicht, gilt die erste Wahl

## 2. Reihenfolge

Die Reihenfolge ist fest. Sonst liefert derselbe Startwert unterschiedliche Partien. Was eine spätere Etappe bringt, rückt genau an diese Stelle und verschiebt nichts anderes.

**Jeder Schritt:** Befehle ausführen → Bau und Ausbildung (4) → Produktion und Träger → Armeen (4) → Kämpfe (4) → Bots

**Jeder Monatswechsel:**

| Nr. | Schritt | Ab Etappe |
|---|---|---|
| 1 | Projekte, Kraftwerke und Erträge der Regionen | 3 |
| 2 | Weltpreise und Handel | 3 |
| 3 | Verbrauch | 1 |
| 4 | Steuern und Unterhalt | 1 |
| 5 | Im Januar der neue Haushalt (V1 einfach, voll ab 7), dazu Zinsen, Preise und Schwarzmarkt (7) | V1 |
| 6 | Nachschub, Moral der Truppen, Kontrolle über Gebiet | 4 |
| 7 | Bevölkerung, Zuzug und Abwanderung | 1 |
| 8 | Stimmung, je Region in Westdeutschland ab V1, überall ab 6 | 2 |
| 9 | Proteste, Angst und Untergrund | 6 |
| 10 | Rückhalt der Machtstützen (3), Loyalität von Generälen (4) und Ministern (6) | 3 |
| 11 | Verträge und Gesetze | 2 |
| 12 | Forschung und Großprojekte | 9 |
| 13 | Geheimdienst | 8 |
| 14 | Ereignisse | 3 |
| 15 | Wahl, Putsch oder Umsturz | 2 |
| 16 | Ziele, Meilensteine und Rangliste, ab Etappe 6 der Lagebericht | 3 |
| 17 | Nichtstaatliche Akteure, Spannungen und Weltrat | 5 |

Danach planen die Bots nacheinander, über den Monat verteilt (`WELT.md`, Abschnitt 9).

## 3. Bauzeiten

| Gebäude | Monate | Sekunden bei 1x |
|---|---|---|
| Holzfäller, Bauernhof, Wohnhaus | 1 | 12 |
| Steinbruch, Lagerhaus, Vorposten | 2 | 24 |
| Erzmine, Ölförderung | 3 | 36 |
| Stahlwerk, Fabrik, ab Etappe 4 Waffenwerk und Kaserne | 4 | 48 |
| Kraftwerk | 7 | 84 |
| Festung, Flugplatz (4) | 8 | 96 |
| Flusskraftwerk | 12 | 144 |
| Großprojekt (9) | mindestens 40 | 480 |

Stützpunkte für Truppen, auch der schnellere vorgeschobene Flugplatz, stehen in `MILITAER.md`, Abschnitt 11, Ämter und Institutionen in `STAAT.md`, Grenzanlagen in `POLITIK.md`, Abschnitt 10.

## 4. Ausbildung (Etappe 4)

1 Einwohnerpunkt steht für 10.000 Menschen. Jeder Verband kostet 1 Einwohnerpunkt (Flugzeugträger 2), der dann als Arbeitskraft fehlt.

| Verband | Dauer | Kosten | Unterhalt je Monat | Angriff / Abwehr |
|---|---|---|---|---|
| Infanterie | 3 Monate (36 s) | 2 Waffen, 20 Geld | 2 Geld, 1 Nahrung | 4 / 6 |
| Artillerie | 5 Monate (60 s) | 4 Waffen, 2 Stahl, 50 Geld | 3 Geld, 1 Nahrung | 7 / 2 |
| Kampfpanzer | 6 Monate (72 s) | 4 Waffen, 5 Stahl, 90 Geld | 4 Geld, 1 Nahrung, 1 Öl | 9 / 5 |
| Erdkampfflugzeug | 9 Monate (108 s) | 6 Waffen, 6 Stahl, 150 Geld | 6 Geld, 1 Nahrung, 2 Öl | 8 / 2 |

- Das sind die vier Einheiten der ersten Kriegsetappe. Alle weiteren stehen in `MILITAER.md`
- Eine Kaserne bildet einen Verband nach dem anderen aus. Warteschlange: höchstens 5
- Mehr Kasernen heißt mehr gleichzeitig. Vier Infanterieverbände dauern in einer Kaserne 12 Monate, in zwei Kasernen 6
- **Voraussetzungen:** Panzer brauchen ein Stahlwerk im Land, Flugzeuge einen Flugplatz
- **Schnellausbildung:** halbe Zeit, dafür nur 60 % Kampfkraft. Der Rest wächst über 6 Monate Dienst nach
- **Erfahrung:** Verbände gewinnen durch Kampf bis zu 30 % Stärke. Aufgefüllte Verluste senken sie wieder
- **Reserve:** Entlassene Verbände bleiben 5 Jahre Reservisten. Sie sind nach 1 Monat wieder einsatzbereit

**Agenten (Etappe 8)** entstehen nicht in der Kaserne, sondern in der Geheimdienstzentrale: 6 Monate (72 s), 80 Geld, 5 Geld Unterhalt im Monat, kein Einwohnerpunkt. Ihre Aufträge stehen in `POLITIK.md`, Abschnitt 8.

### Regeln für Warteschlangen
- Kosten werden bei Beginn abgezogen, nicht beim Einreihen
- Fehlt etwas, wartet der Auftrag und zeigt an, was fehlt
- Abbruch vor Beginn ist kostenlos. Danach gibt es die Hälfte zurück
- Wird die Kaserne erobert oder zerstört, ist der laufende Auftrag verloren
- Ist keine Stellung frei, wartet der fertige Verband in der Kaserne und blockiert sie

### Grenzen der Armee
- Bis 10 % der Bevölkerung: normal
- 10 bis 20 %: nur mit Wehrpflicht oder Mobilmachung, Wirtschaft und Stimmung leiden
- Über 20 %: nicht möglich

## 5. Kampf (Etappe 4)

**Kampfkraft = Grundwert × Gelände oder Viertel × Nachschub × Moral × Erfahrung × General × Technik**

| Einfluss | Wert |
|---|---|
| Grundwert | Angriff oder Abwehr aus Abschnitt 4 |
| Wald / Gebirge / Festung (nur Verteidiger) | × 1,3 / × 1,6 / × 1,8 |
| Mehrere Geländevorteile | nur der höchste zählt |
| Viertel in einer Stadtschlacht (nur Verteidiger) | × 1,1 bis × 1,6, ersetzt das Gelände (`MILITAER.md`, Abschnitt 6) |
| Nachschub voll | × 1,0 |
| Nachschub 2 Monate unterbrochen | × 0,6 |
| Nachschub 4 Monate unterbrochen | × 0,3 und laufende Verluste |
| Moral von 0 bis 100 | 0,8 + 0,004 × Moral, also × 0,8 bis × 1,2. Bei 50 sind es × 1,0 |
| Erfahrung | × 1,0 bis × 1,3 |
| Können des Generals von 1 bis 5 | × 1,03 bis × 1,15, je Stufe 0,03. Ohne General × 1,0 |
| Technik ein / zwei Jahrzehnte veraltet (9) | × 0,8 / × 0,6 |

Woher Moral, Generäle und Technik kommen, steht in `MILITAER.md`, Abschnitte 7 bis 9. Vor jedem Angriff siehst du alle Faktoren beider Seiten, beim Gegner als Schätzung.

- Panzer sind stark im offenen Gelände, im Gebirge und gegen Festungen nur halb so stark
- Artillerie senkt den Festungsbonus von × 1,8 auf × 1,3 und den Wert eines Viertels um 0,2
- Die Luftwaffe greift Nachschub und Industrie an, kann aber kein Gebiet halten
- Verluste fallen über Zeit an. Rückzug ist jederzeit möglich, kostet aber zusätzliche Verluste

**Rechenbeispiel Festung:** Alle Faktoren, die nicht genannt sind, stehen auf × 1,0. 3 Infanterieverbände greifen 2 in einer Festung an. Angriff 3 × 4 = 12, Abwehr 2 × 6 × 1,8 = 21,6. Der Angriff scheitert. Mit 2 Artillerieverbänden dazu: Angriff 12 + 14 = 26, Abwehr 2 × 6 × 1,3 = 15,6. Jetzt gelingt er.

**Rechenbeispiel Einkesselung:** Dieselben 3 Infanterieverbände stürmen eine Altstadt (× 1,5) mit 2 Verteidigern, die auf eigenem Boden 60 Moral haben. Angriff 12, Abwehr 18 × 1,04 = 18,7, der Sturm scheitert. Nach 2 Monaten Belagerung sind es noch 52 Moral (`MILITAER.md`, Abschnitt 7), und der Nachschub ist unterbrochen: Abwehr 18 × 0,6 × 1,008 = 10,9. Der Angreifer hat einen General mit Können 4 und 75 Moral: Angriff 12 × 1,12 × 1,1 = 14,8. Jetzt gelingt er. Geduld ersetzt Masse.

## 6. Transport, Strom und Entwicklung

| Weg | Transportkosten je Strecke |
|---|---|
| Feldweg | 2,0 |
| Straße | 1,0 |
| Bahn | 0,5 |
| Fluss (5) | 0,4 |
| Seeweg | 0,3 |
| Gebirge ohne Pass oder Tunnel | × 2 |

- Umladen auf Schiffe kostet an beiden Enden zusätzlich, 8,0 mit Hafen und 26,0 ohne. Kurze Wege lohnen sich deshalb auf der Straße
- Durchfahrtsgebühr (5): 0 bis 20 % des Warenwerts. Hohe Gebühren führen zu Umwegen und Ärger
- Jede Route hat eine Höchstmenge. Ist sie voll, weicht der Handel aus oder wartet
- Fehlen 10 % Strom, sinkt die Industrieproduktion um 10 %. Fehlen mehr als 30 %, fallen auch Bahn und Radio aus, und die Stimmung sinkt

| Ausbau einer Region | Dauer |
|---|---|
| Straße / Bahn | 6 / 12 Monate |
| Schulen | 8 Monate |
| Hafen | 12 Monate |
| Kohle- oder Ölkraftwerk | 10 Monate |
| Wasserkraftwerk | 20 Monate |
| Entwicklungsstufe 2 / 3 / 4 / 5 | 10 / 14 / 20 / 30 Monate, wenn alle Voraussetzungen erfüllt bleiben |

Von Stufe 1 bis 5 vergehen so mindestens 74 Monate, dazu kommen Straße, Bahn, Schulen und Strom.

## 7. Politik

| Vorgang | Dauer | Ab Etappe |
|---|---|---|
| Gesetz in der Demokratie | 3 Monate bis zur Abstimmung | 2 |
| Gesetz in der gelenkten Demokratie | 1 Monat | 6 |
| Dekret im autoritären Staat und in der Diktatur | sofort | 3 |
| Volle Wirkung eines Gesetzes | nach 6 Monaten | 2 |
| Gleiches Gesetz erneut ändern | frühestens nach 12 Monaten | 2 |
| Erste Wahl / danach | nach 30 / alle 48 Monate | 2 |
| Putsch oder Umsturz | nach 5 Monaten unter der Schwelle, mit Ansage | 3 |
| Mobilmachung | 3 Monate, für andere sichtbar | 4 |
| Waffenruhe nach Frieden | 24 Monate | 4 |
| Kündigung eines Nichtangriffspakts | 6 Monate, sonst gilt es als Vertragsbruch | 5 |
| Entscheidung eines Staates über Anerkennung | 1 bis 6 Monate | 5 |
| Erneuter Antrag im Weltrat nach Ablehnung | nach 12 Monaten | 5 |
| Notstand | 6 Monate, dann verlängern oder aufheben | 6 |
| Volksabstimmung | 6 Monate Vorbereitung | 6 |
| Haushalt | einmal im Jahr, im Januar | V1 einfach, voll ab 7 |
| Auftrag für einen Agenten | 4 bis 12 Monate | 8 |
| Aufbau der Regierung eines neuen Staates | 3 Monate, bis dahin keine Verträge | 10 |

## 8. Regeln gegen kaputte Partien

- **Kein Totalausfall:** Der Regierungssitz liefert immer etwas Holz, Stein und Nahrung. Niemand bleibt endgültig stecken
- **Kein plötzliches Aus:** Abwahl, Putsch, verlorener Krieg und Bankrott beenden ein Amt oder kosten Macht, nie die Partie
- **Kein unaufhaltsamer Vorsprung:** Große Reiche haben längere Wege, mehr Widerstand und mehr Gegner
- **Kein Warten ohne Entscheidung:** Alle 1 bis 3 Minuten passiert etwas, das eine echte Wahl verlangt. Bei Normaltempo sind das 5 bis 15 Spielmonate
- **Keine Fleißarbeit:** Was sich wiederholt, lässt sich ab Etappe 6 an Minister abgeben (`STAAT.md`, Abschnitt 6)
- **Nichts Unwiderrufliches ohne dich:** Kriegserklärung, Atomwaffen, Annexion und Verfassungsänderung entscheidet immer der Spieler selbst
- **Keine Überraschung ohne Anzeichen:** Mobilmachung, Verrat, Aufstände und Krisen sind vorher erkennbar, mit gutem Geheimdienst früher
- **Kein doppeltes Ausgeben:** Jede Ware gehört genau einem Lager, Träger, Auftrag oder Staat
- **Gleiche Prüfung für alle:** Mensch und Bot geben Befehle über dieselbe Schnittstelle. Ungültige Befehle liefern einen Grund

## 9. Was automatisch getestet wird

**Grundlagen**
- Gleicher Startwert und gleiche Befehle ergeben den gleichen Endstand, auch bei 4x
- Speichern und Laden verändert den weiteren Verlauf nicht
- Keine Ware und kein Einwohner entsteht oder verschwindet ohne Grund
- Nach einer Abwahl oder einem Putsch läuft die Partie weiter, Land, Schulden und Verträge bleiben

**Krieg (4)**
- Ausbildung dauert exakt so lange wie angegeben, auch über Pausen hinweg
- Abbruch, Warenmangel und Verlust der Kaserne verhalten sich wie beschrieben
- Beide Rechenbeispiele aus Abschnitt 5 kommen so heraus
- Das Rechenbeispiel aus `MILITAER.md`, Abschnitt 5, ergibt 135, 50 und 20 Punkte
- Eine eingekesselte Stadt verliert Nachschub genau nach den Werten aus Abschnitt 5
- Eine Region ohne Präsenz neben dem Gegner verliert jeden Monat Kontrolle
- Ein zerstörtes Depot senkt den Nachschub aller Stützpunkte, die von ihm abhängen

**Welt (5)**
- Bei Gründung, Zusammenschluss und Untergang eines Staates bleiben Einwohner, Waren, Truppen, Schulden und Verträge vollständig zugeordnet
- Eine gesperrte Route führt zu Umweg oder Warten, nie zu verschwundenen Waren
- **Rechenzeit:** Mit rund 80 Staaten dauert kein Schritt länger als 8 Millisekunden und ein ganzer Monat zusammen höchstens 200 (Startwerte). Mit den acht Staaten der Etappe 3 bleibt der Monatswechsel unter 50 Millisekunden

**Macht und Verwaltung (6 bis 8)**
- Auf der Stufe „Automatisch“ fragt ein Minister nur, wenn eine Richtlinie oder Grenze verletzt würde
- Kriegserklärung, Atomwaffen, Annexion und Verfassungsänderung landen immer beim Spieler, egal welche Stufe eingestellt ist
- Ein Wechsel der Stufe wirkt sofort, auch mitten in einer Schlacht
- Ein Funke löst nur dort Proteste aus, wo die Stimmung schon vorher schlecht war
- Mit Ausweichsitz führt der Fall der Hauptstadt nicht zur Kapitulation (8)

## 10. Was Etappe 3 festlegt

Die Zahlen stehen in `src/werte` und sind dort maßgeblich. Hier steht, wie es gedacht ist.

### Regionen

- Jede Region hat eine Stufe von 1 bis 5: Agrarland, Aufbau, Industrie, Wohlstand, Spitzentechnik
- Landschaft bestimmt die Ware. Erst ab Stufe 2 kommt Industrie dazu, und die braucht Strom
- Straße ist Voraussetzung für Stufe 2, Bahn und Schulen für Stufe 4
- Der Aufstieg dauert je nach Stufe 10, 14, 20 oder 30 Monate. Abweichung von Abschnitt 6: So ist in 20 Minuten Spielzeit etwas zu sehen
- Je Region läuft ein Projekt zur Zeit

### Strom

- Der Regierungssitz liefert 10. Kraftwerk 10, Flusskraftwerk 6, in den Regionen Kohle und Öl 14, Wasser 12
- Reicht der Strom nicht, arbeiten Industrie und Regionen im selben Verhältnis langsamer. Unter 70 % fällt die Bahn aus, und die Stimmung leidet
- Strom an Nachbarn verkaufen geht noch nicht

### Markt und Verträge

- Ein Weltpreis je Ware. Angebot und Nachfrage bewegen ihn höchstens 7 % im Monat
- Freier Handel folgt den Regeln des Spielers: behalten, verkaufen ab einer Menge, kaufen bis zu einer Menge
- Verträge laufen ein Jahr zu festem Preis. Der andere sagt vorher, ob er zustimmt und warum
- Fracht hängt vom Weg ab, jeder Weg hat eine Höchstmenge
- Zwischenhändler stehen für die 16 Staaten, die noch nicht selbst handeln

### Bots

- Jeden Monat bewertet ein Bot alle möglichen Vorhaben nach Nutzen, Dauer, Mangel und Charakter und beginnt höchstens zwei
- Er zahlt dieselben Kosten und wartet dieselben Zeiten. Bonus-Rohstoffe gibt es nicht
- Ein Test lässt acht Staaten 100 Monate allein laufen: Alle wachsen, handeln und stehen nie lange still

### Gegen Langeweile

- Alle 8 bis 14 Monate kommt ein Ereignis mit zwei oder drei Auswegen. Die Folgen stehen vorher da
- Staatsziele: Der Spieler wählt eines von dreien, mit Frist und Ansehen als Lohn
- Weltneuheiten bringen dem Ersten Ansehen, etwa die erste Bahnstrecke
- Die Rangliste zählt Wirtschaftskraft, Ansehen, Einwohner und ausgebaute Regionen
