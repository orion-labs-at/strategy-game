# Spielregeln mit Startwerten

Die Zahlendatei des laufenden Spiels. Alle Werte sind Startwerte und gehören in Datendateien, nicht in den Programmcode. Was schon gebaut ist, steht in `src/werte` und gilt dort. Weicht diese Datei davon ab, ist sie veraltet. Eine Etappe in Klammern oder in der Spalte „Ab Etappe“ heißt: kommt erst dann. Weicht `spiellogik-entwurf.js` ab, gilt diese Datei.

| Abschnitte | Inhalt |
|---|---|
| 1 bis 3, 6 bis 9 | Zeit, Reihenfolge, Bauzeiten, Transport, Fristen, Grundsätze und Tests, für alle Etappen |
| 4 und 5 | Ausbildung und Kampf. **Noch nicht gebaut**, außer was Abschnitt 27 davon übernimmt |
| 10 | Stand der Umsetzung, gemessene Ergebnisse und was im Testlauf Europa anders ist |
| 11 bis 24, 26 | die vollständigen Regeln für Westdeutschland 1950, so wie sie im Code stehen |
| 25 | die Stadtschlacht: um Wien aus dem Menü, um Dreiwasser im Feldzug |
| 27 | der Krieg auf der Karte, „Feldzug 1954“ aus dem Menü |

## 1. Zeit

| | Westdeutschland 1950 (V1) | Europa-Testlauf |
|---|---|---|
| 1 Spielmonat bei Normaltempo | 24 Sekunden, 96 Schritte | 12 Sekunden, 48 Schritte |
| 1 Spieljahr ohne Pausen | 4 Minuten und 48 Sekunden | 2 Minuten und 24 Sekunden |
| 30 Monate bis zur ersten Wahl | 12 Minuten | 6 Minuten |
| Ein Ereignis mit Entscheidung | 2 bis 4 Monate nach dem letzten | 8 bis 14 Monate nach dem letzten |
| Bedenkzeit dafür | 3 Monate | 4 Monate |

- Tempo: Pause, 1x, 2x, 4x. In der Pause kann man alles planen und befehlen
- Die Logik rechnet in festen Schritten von 0,25 Sekunden. Das Tempo ändert nur, wie schnell die Schritte laufen, nie das Ergebnis
- **Je Sekunde läuft die Wirtschaft in beiden Partien gleich schnell.** Betriebe, Träger und Baustellen arbeiten in Sekunden. Was ein Monat verbraucht, einbringt oder kostet, zählt in Westdeutschland doppelt, weil der Monat dort doppelt so lang ist. Politische Fristen gelten überall in Monaten
- **Die Partie hat kein festes Ende.** Im Takt des Testlaufs vergehen von 1950 bis 1990 rund 96 Minuten, danach läuft der Kalender weiter (`PLAN.md`, Abschnitt 3). Mit der ganzen Welt gilt ab Etappe 5 derselbe Takt (Startwert)
- Immer halten das Spiel an: das Menü, das Radioduell, der Wahlabend, das Ende einer Amtszeit, das Geschichtsbuch, die Vorstellung der Bewerber, die Sitzung am Kabinettstisch und das Gefecht um Wien, im Krieg dazu der Kriegsrat, ein Friedensangebot, der offene Verhandlungstisch und die Bilanz. Abschaltbar halten auch eine offene Akte zu einem Ereignis oder Versprechen, die Einladung zum Radioduell, eine dringende Depesche und die übrigen Fragen des Generals, je nach Regler. Das Ultimatum im Streit um das Zwischenland hält immer an, die beiden Blätter davor nicht bei „Wenig“ (Abschnitt 27). Welche Stufen es gibt, steht in `STAAT.md`, Abschnitt 2
- Alles andere wartet seine Frist ab. Antwortest du nicht, gilt die erste Wahl

## 2. Reihenfolge

Die Reihenfolge ist fest. Sonst liefert derselbe Startwert unterschiedliche Partien. Es gilt, was der Code macht (`src/logik/partie.ts`, `monatEnde`), diese Liste folgt ihm. Was eine spätere Etappe bringt, rückt genau an die genannte Stelle und verschiebt nichts anderes.

**Jeder Schritt:** Befehle ausführen → in Westdeutschland essen und heizen → Baustellen, Betriebe und Ausbildung (4) → Träger → der Krieg auf der Karte, wenn einer läuft (Abschnitt 27) → am letzten Schritt eines Monats der Monatswechsel → in Westdeutschland viermal im Monat ein Minister, je einen Schritt nach dem Viertel (Abschnitt 24) → im Testlauf ein Bot, einer nach dem anderen

**Jeder Monatswechsel:**

| Nr. | Schritt | Ab Etappe |
|---|---|---|
| | **A. Staat für Staat** | |
| 1 | Projekte in den Regionen werden fertig | 3 |
| 2 | Kraftwerke verbrennen ihren Brennstoff | 3 |
| 3 | Betriebe der Bots, dann Erträge, Verbrauch und Abgaben der Regionen | 3 |
| | **B. Einmal für alle** | |
| 4 | Weltlage, dann Verträge zwischen Staaten, Handel und neue Preise. In Westdeutschland nur der Weltmarkt, und vorher werden Innenstädte fertig | 3 |
| | **C. Staat für Staat, alles nacheinander** | |
| 5 | Am Wahltag werden die Stimmen gezählt, noch vor der Abrechnung. Unmittelbar vorher wird bei der Gegenseite gestrichen, was du behoben hast, und ihre Sorgen kosten nur noch, was von ihnen übrig ist. In Westdeutschland kommt nach dem Streichen und vor dem Zählen alles, was mit dem Krieg von Monat zu Monat geht (`kriegMonat`): Heimkehr, Streit, Mobilmachung, Frist (Abschnitt 27). Dann Hunger, in Westdeutschland ist die Nahrung schon über den Monat gegessen | 1 |
| 6 | Kälte im Winter | V1 |
| 7 | Güterkauf, Steuern und Unterhalt | 1 |
| 8 | Im Januar der neue Haushalt, dazu Zinsen, Inflation und Schwarzmarkt | 7 |
| 9 | Nachschub, Moral der Truppen, Kontrolle über Gebiet. In Westdeutschland rechnet das der Krieg selbst, Schritt für Schritt | 4 |
| 10 | Bevölkerung: Wohnungssuchende, Zuzug und Abwanderung | 1 |
| 11 | Lebensstandard der Häuser | V1 |
| 12 | Warnungen und Nothilfe | 1 |
| 13 | Abstimmung im Parlament, danach Zusagen und Versprechen | 2 |
| 14 | Stimmung, ab V1 je Bezirk. In Westdeutschland danach die Gegenkandidatur: Antritt, was erledigt ist, was die Vorwürfe kosten, die Rede dieses Monats, dann die nächste Station | 2 |
| 15 | Streiks, ab Etappe 6 alle Proteste, Angst und Untergrund | 2 |
| 16 | In Westdeutschland das Kabinett: Bedingungen, Treue, Geheimnisse, Vertrauliches, zuletzt wer hinwirft. Später der Rückhalt der Machtstützen und die Loyalität von Generälen (4) | V1 |
| 17 | Umsturz, später auch Putsch | 2 |
| 18 | Presse, dann Wahlkampf oder das Ergebnis der Wahl. In Westdeutschland kommt zuletzt die Ausgabe über die Gegenseite und liegt obenauf. Nur 3 Monate vor der Wahl wird sie zuerst gedruckt, dann liegt die Umfrage oben. Nach einem Sieg ist hier auch ihr Groll wegen einer gebrochenen Zusage vorbei | 2 |
| | **Dazwischen, nur in Westdeutschland:** Die Kriegskasse nimmt nach allen Steuern und Ausgaben ihren Teil (`kriegskasse`, Abschnitt 27) | V1 |
| | **D. Staat für Staat** | |
| 19 | Wirtschaftskraft und Ansehen | 3 |
| 20 | Forschung und Großprojekte | 9 |
| 21 | Geheimdienst | 8 |
| 22 | Ereignisse, in Westdeutschland davor die Vereine, dann die Amtszeit (Abschnitt 26: Freude an Gesetzen, Themen, das große Werk, Armee, dein Wort) und nach den Ereignissen Leserbriefe. Mit Kabinett gilt unmittelbar davor bei „Wenig“ für abgelaufene Akten der Rat des Ministers, und unmittelbar danach beantworten Minister, was ihnen gehört, und das Angekündigte wird verteilt. Läuft eine Schnapsidee, steht vorher fest, welches Nachspiel es wird | 3 |
| 23 | Ziele, in Westdeutschland danach die Aufgaben der Minister und die Radiozeile des Monats (nur Verzierung), ab Etappe 5 Meilensteine, ab Etappe 6 der Lagebericht | 3 |
| | **E. Einmal für alle** | |
| 24 | Rangliste, nur im Testlauf | 3 |
| 25 | Nichtstaatliche Akteure, Spannungen und Weltrat | 5 |

Eine Entscheidung, die am Monatswechsel neu entsteht, wirkt also erst im nächsten Monat auf Stimmung und Wahl. Gewählt wird nach der Stimmung am letzten Tag des Monats. Darum stimmt die Umfrage, die du zuletzt gesehen hast. Bots planen über den Monat verteilt (`WELT.md`, Abschnitt 9).

## 3. Bauzeiten

Gebaut wird in Sekunden. Die Monate gelten für einen Monat zu 12 Sekunden, in Westdeutschland sind es halb so viele. Die Zeit läuft nur so weit, wie Material auf der Baustelle liegt: Mit der Hälfte des Materials kommt der Bau bis zur Hälfte.

| Gebäude | Sekunden bei 1x | Monate |
|---|---|---|
| Holzfäller, Bauernhof, Wohnhaus | 12 | 1 |
| Mühle, Bäckerei, Viehhof, Schlachthof, Steinbruch, Lagerhaus, Vorposten | 24 | 2 |
| Zeche, Erzmine, Ölförderung | 36 | 3 |
| Stahlwerk, Fabrik, ab Etappe 4 Waffenwerk und Kaserne | 48 | 4 |
| Kraftwerk | 84 | 7 |
| Festung, Flugplatz (4) | 96 | 8 |
| Flusskraftwerk | 144 | 12 |
| Großprojekt (9) | 480 | mindestens 40 |

Eine Innenstadt hat eine feste Bauzeit von 4 bis 12 Monaten, weil alles schon am ersten Tag bezahlt ist (Abschnitt 11).

Lagerhaus und Vorposten gibt es nur im Europa-Testlauf. In Westdeutschland gehört dir das ganze Land, und jede Stadt hat ein Lager.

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

Die Transportkosten und Ausbauzeiten gelten für den Testlauf Europa und später für die ganze Welt. In Westdeutschland gibt es keine Fracht.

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
- **Winter (V1):** Von November bis Februar heizt jeder Einwohner mit 0,08 Kohle im Monat, im Testlauf mit seinem kürzeren Monat mit 0,04. Fehlt sie, frieren die Menschen, und die Stimmung sinkt. Schon ab Juli zählt der Winterbedarf bei Ampel und Warnung mit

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
| Dekret im autoritären Staat und in der Diktatur | sofort | noch nicht gebaut |
| Volle Wirkung eines Gesetzes | nach 6 Monaten | 2 |
| Neuer Steuersatz | gilt sofort, danach ruht diese Steuer 3 Monate | V1 |
| Gleiches Gesetz erneut ändern | frühestens nach 12 Monaten | 2 |
| Erste Wahl / danach | nach 30 / alle 48 Monate | 2 |
| Wahlkampf | beginnt 6 Monate vor der Wahl | V1 |
| Versprechen einlösen | in 10 Monaten, spätestens einen Monat vor der Wahl | 2 |
| Zusage an eine Partei einlösen | in 14 Monaten | 2 |
| Umsturz, später auch Putsch | nach 5 Monaten unter der Schwelle, mit Ansage | 2 |
| Mobilmachung | 3 Monate, für andere sichtbar | 4 |
| Waffenruhe nach Frieden | 24 Monate | 4 |
| Kündigung eines Nichtangriffspakts | 6 Monate, sonst gilt es als Vertragsbruch | 5 |
| Entscheidung eines Staates über Anerkennung | 1 bis 6 Monate | 5 |
| Erneuter Antrag im Weltrat nach Ablehnung | nach 12 Monaten | 5 |
| Notstand | 6 Monate, dann verlängern oder aufheben | 6 |
| Volksabstimmung | 6 Monate Vorbereitung | 6 |
| Voller Haushalt | einmal im Jahr, im Januar | 7 |
| Auftrag für einen Agenten | 4 bis 12 Monate, kurze Aufträge 1 bis 3 | 8 |
| Aufbau der Regierung eines neuen Staates | 3 Monate, bis dahin keine Verträge | 10 |

## 8. Regeln gegen kaputte Partien

- **Kein Totalausfall:** Wer fast kein Holz oder Geld mehr hat, bekommt jeden Monat etwas Nothilfe, Bots ebenso. Was fehlt, lässt sich am Weltmarkt kaufen. Niemand bleibt endgültig stecken
- **Kein plötzliches Aus:** Abwahl, Putsch, verlorener Krieg und Bankrott beenden ein Amt oder kosten Macht, nie die Partie. In V1 spielst du nach einer Abwahl auf Wunsch ohne Wahlen weiter, ab V1.26 geht es auch über 12 Monate Opposition (`POLITIK.md`, Abschnitt 9)
- **Kein unaufhaltsamer Vorsprung:** Große Reiche haben längere Wege, mehr Widerstand und mehr Gegner
- **Immer etwas zu tun, aber selten gefragt:** Du kannst jederzeit bauen, reisen, Gesetze einbringen oder einem Minister eine Aufgabe geben. Mit Kabinett kommen bis zur ersten Wahl höchstens etwa 5 große Fragen zu dir, in der Amtszeit danach höchstens etwa 7. Wie viele, stellst du ein (Abschnitte 24 und 26). Regierst du allein, kommt alle 2 bis 4 Monate ein Ereignis
- **Keine Fleißarbeit:** Was sich wiederholt, gibst du an Minister ab: in Westdeutschland schon heute drei (Abschnitt 24), alle Ämter ab Etappe 6 (`STAAT.md`, Abschnitt 6)
- **Nichts Unwiderrufliches ohne dich:** Kriegserklärung, Atomwaffen, Annexion und Verfassungsänderung entscheidet immer der Spieler selbst
- **Keine Überraschung ohne Anzeichen:** Mobilmachung, Verrat, Aufstände und Krisen sind vorher erkennbar, mit gutem Geheimdienst früher
- **Kein doppeltes Ausgeben:** Jede Ware gehört genau einem Lager, Träger, Auftrag oder Staat
- **Gleiche Prüfung für alle:** Mensch und Bot geben Befehle über dieselbe Schnittstelle. Ungültige Befehle liefern einen Grund

## 9. Was automatisch getestet wird

**Grundlagen**
- Gleicher Startwert und gleiche Befehle ergeben den gleichen Endstand, auch bei 4x
- Speichern und Laden verändert den weiteren Verlauf nicht
- Keine Ware und kein Einwohner entsteht oder verschwindet ohne Grund
- Nach einer Abwahl läuft die Partie auf Wunsch weiter, und Land, Vorräte und Verträge bleiben. Dasselbe gilt für den Putsch, sobald es ihn gibt

**Westdeutschland 1950 (V1)**
- Wer nichts tut, verliert die erste Wahl deutlich. Wer dem Berater folgt, gewinnt knapp bis gut, kluge Politik gewinnt klar. Überzogene Steuern oder leere Regale verlieren
- Die Zustimmung im Land ist der Mittelwert der Bezirke, gewichtet nach Einwohnern. Dasselbe gilt für das Wahlergebnis
- Ein Betrieb bekommt Arbeiter nur aus dem eigenen Bezirk
- Dieselbe Steuer lässt sich innerhalb von 3 Monaten nicht zweimal ändern
- Reicht die Kohle nicht über den Winter, warnt das Spiel schon im Sommer
- Ein Ereignis kommt nie später als vier Monate nach dem letzten, zwei Monate vor der Wahl höchstens einen Monat später, und nie ohne Anzeichen
- Mit leerer Kasse und allen teuren Gesetzen gewinnt niemand eine Wahl
- Alte oder beschädigte Spielstände werden abgelehnt, mit einem Satz, der sagt, warum
- Alt oder neu: In jeder Größe und jedem Bezirk ist das alte Stadtbild beliebter und das neue schneller. Das neue kostet immer mehr als die Notwohnungen, die es erspart. Mit beidem lässt sich die erste Wahl gewinnen
- Gegenkandidatur: Jeder behobene Vorwurf hebt die Stimmung, ein erledigter kostet nichts mehr, und die Teile ergeben zusammen genau die Zustimmung. Jede Station steht einen Monat vorher fest, und wer davor oder danach hinfährt, macht die Rede wirkungslos. Ihr Versprechen selbst zu beschließen halbiert die Reden, der Antrag allein nicht. Europa und das Spiel ohne Wahlen haben nie eine. In der Zeitung steht sie höchstens einmal im Monat, und in jeder Ausgabe bekommt auch die Regierung etwas ab. Am Wahlabend ergeben die Zeilen zusammen genau den Anteil, und in der Not spricht die Gegenseite nüchtern. Ihr Gesetz gilt nur, wenn du nach einer Abwahl weiterspielst, nie nach einem Umsturz, und es lässt sich sofort wieder ändern
- Radioduell: Dieselben Antworten bringen immer dasselbe, auch wenn zwischen den Runden gespeichert und geladen wird. Jede Karte sagt vorher genau, was danach geschieht. Dick auftragen lässt bei ihren Leuten am Wahltag immer ein Minus, das nur der Sieg im Duell ausgleichen kann. Bei Hunger und Kälte lässt sich nicht flunkern. Wer Elsbeth Wiegand schickt oder nicht antwortet, verliert nichts. Nie gibt es zu allen drei Fragen einen Beleg. Zwei Runden für eine Seite bewegen das Land genau einmal. Solange die Einladung oder das Studio offen ist, steht die Uhr. Warst du im Studio, hat das Duell am Wahlabend immer seine Zeile, und die Rechnung geht trotzdem auf
- Kabinett: Ohne Minister läuft genau dieselbe Partie. Ein Minister bezahlt, was du bezahlst, bleibt bei seinem Amt, hält Richtlinien und Rücklage und schafft nie mehr, als sein Können hergibt. Mit „Frag mich“ geschieht nichts ohne dein Ja. Bei „Normal“ liegen in einer Wahlperiode höchstens fünf Akten bei dir, dazwischen vier Monate, und genau eine Sitzung. Die Treue ändert sich nur aus den genannten Gründen, und vor dem dritten Monat wirft niemand hin. Wer ständig nachfragt, ändert nichts
- Ein längerer Monat ändert Ertrag und Verbrauch je Sekunde nicht
- Anzeigen, Radio und andere Späße verändern die Partie nicht, und in der Not erscheint keiner
- Spuren, Fundstücke, Umzüge und Easter Eggs teilen sich kein Feld und sperren keinen Bauplatz. Danach zu suchen ändert den Spielstand nicht

**Krieg (4)**
- Ausbildung dauert exakt so lange wie angegeben, auch über Pausen hinweg
- Abbruch, Warenmangel und Verlust der Kaserne verhalten sich wie beschrieben
- Beide Rechenbeispiele aus Abschnitt 5 kommen so heraus
- Das Rechenbeispiel aus `MILITAER.md`, Abschnitt 5, ergibt 135, 50 und 20 Punkte
- Eine eingekesselte Stadt verliert Nachschub genau nach den Werten aus Abschnitt 5
- Eine Region ohne Präsenz neben dem Gegner verliert jeden Monat Kontrolle
- Ein zerstörtes Depot senkt den Nachschub aller Stützpunkte, die von ihm abhängen

**Stadtschlacht (25)**
- Mittendrin gespeichert und geladen geht das Gefecht genauso weiter, und Abfragen ändern nichts
- Niemand schießt auf einen Gegner, den seine Seite nicht sieht, und keine Abfrage verrät ihn
- Schutt sperrt nie die Brücke und nie den letzten Weg, auch wenn alles in Trümmern liegt
- General gegen General ist offen, ein guter Plan gewinnt klar, frontal ohne Artillerie fast nie, wer nichts tut, verliert, und gegen jede Taktik gibt es eine Antwort
- Der General lässt niemanden untätig im Feuer stehen, kaum jemanden hin und her laufen und fast nie einen allein stürmen
- Für Dreiwasser gilt dasselbe mit anderen Antworten, und auch kleine und schiefe Besetzungen kämpfen zu Ende
- Das Gefecht im Feldzug gibt es einmal, gleiche Lage ergibt dasselbe, wer gewinnt, hat die Stadt, und wer mittendrin geht, hat verloren

**Zweite Amtszeit (V1.25)**
- Bis zur ersten Wahl ist jede Partie Zeichen für Zeichen wie vorher, geprüft an acht Startwerten, dazu Abwahl und Sturz
- Das große Werk kostet jeden Monat genau die Rate, steht still, wenn die Kasse leer ist, und zählt jede Stufe einmal. Auf seinen Feldern baut niemand sonst
- Wünsche zählen vor dem Sieg nicht, strafen nie, wer das Soll erreicht, und lassen sich nicht im letzten Monat kaufen
- Ältere Stände holen den Antritt nach und werden für nichts bestraft. Beschädigte laden nicht
- Die Autobahn liegt auf jeder Karte neben den Häusern, nie unter dem Gelände, steigt über Gleise und Flüsse auf Brücken und endet ohne Kante
- Zur Einweihung kommt genau eine Frage. Wer nicht antwortet, verliert nichts
- Jede der drei großen Fragen kommt genau einmal und immer zu dir, die Armee spätestens 21 Monate nach dem Sieg, keine in den letzten 6 Monaten und keine im Krieg. Dazu höchstens zwei weitere Akten bei „Normal“ und keine bei „Wenig“, geprüft an 16 Startwerten
- Beim Kuchen gibt es in jedem der 27 möglichen Kabinette mindestens zwei Meinungen. Was du schon beantwortet hast, beantwortet der Minister genauso

**Krieg auf der Karte (27)**
- Gleicher Startwert und gleiche Befehle geben denselben Krieg, auch nach dem Laden mittendrin. Keine Zahl läuft aus dem Rand, und niemand steht im fremden Ort
- Beide Generäle folgen denselben Regeln. Was die eigene Seite nicht weiß, zeigt kein Bild und kein Satz: Fremde Pläne, Vorräte, Märsche und Truppen im Hinterland lassen sich vertauschen, ohne dass sich auf dem Bildschirm etwas ändert
- Ein kaputter Krieg nimmt die Partie nicht mit: Sie lädt ohne ihn weiter
- Der General allein gewinnt etwas mehr als die Hälfte, Aufträge nach Lage helfen deutlich. Der volle Messsatz läuft mit `FELDZUG=voll npm test -- feldzugwerte`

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

## 10. Stand der Umsetzung

Stand Dezember 2026. Gebaut sind die Etappen 1 bis 3 und die erste spielbare Version V1, Westdeutschland 1950. Welche Arbeitspakete dazugehören, steht mit Häkchen in `PLAN.md`, Abschnitt 10. Ein Häkchen heißt: im Code vorhanden und von Tests abgedeckt, soweit Tests das können. Wie es aussieht und sich anfühlt, muss ein Mensch im Browser beurteilen.

**Was im Spiel ist**

| Bereich | Westdeutschland 1950 | Testlauf Europa |
|---|---|---|
| Aufbau in 3D, elf Waren, Träger, Strom | ja | ja |
| Bezirke mit eigenen Arbeitern und eigener Stimmung | sechs | einer |
| Trümmer und Wohnungssuchende | ja | nein |
| Innenstädte, alt oder neu | 10 | keine |
| Drei Wohnstufen und Winter | ja | ja |
| Drei Gruppen, vier Parteien, acht Gesetze, drei Steuern | ja | ja |
| Ereignisse | 24, dazu 7 Nachgeschichten, 12 Vereinsakten und 3 große Fragen nach dem ersten Wahlsieg | 12 |
| Weltlagen, die einen Weltpreis bewegen | 7 | 7 |
| Leserbriefe | 13, dazu 8 von Vereinen | keine |
| Seltsame Vereine | 8 in vier Paaren | nein |
| Satire am Rand: Anzeigen, Radio, Plakate, Tafeln, Titel, Umzüge, Spuren, Fundstücke | ja | nein |
| Schnapsideen | 10, mit 13 Nachspielen | keine |
| Wahlkampf, Wahl und Umsturz | ja | ja |
| Gegenkandidatur: drei Figuren, Vorwürfe, Reden, Reiter „Wahlkampf“, Podest auf der Karte, Radioduell, Zeitung, Nachspiel | ja | nein |
| Kabinett: drei Stühle, neun Personen, 17 Aufgaben, sechs Richtlinien, Treue, Akten nach Zuständigkeit, eine Sitzung | ja | nein |
| Zweite Amtszeit: Vereidigung, drei große Werke, Wunschzettel, drei große Fragen, eigene Armee, Urteil im Geschichtsbuch | ja | nur das Urteil |
| Handel | Weltmarkt mit festen Aufschlägen | acht Staaten, Verträge, Fracht |
| Regionen, Projekte, Rangliste, andere Staaten | nein | ja |
| Staatsziele | 6 | 8, mit Ansehen als Lohn |
| Einführung und Beraterin | ja | nur ein Berater |

**Gefecht um Wien:** Dazu kommt eine Stadtschlacht aus dem Startmenü, der erste Teil von Paket 4.6. Sie gehört zu keiner Partie und ändert an keiner etwas. Regeln und Maße stehen in Abschnitt 25.

**Krieg auf der Karte:** Ein Feldzug in Ostbayern ist spielbar, über „Feldzug 1954“ im Startmenü (Abschnitt 27). Regeln, Bedienung, Bild und Ton sind gebaut und in die Partie eingehängt, auch die Stadtschlacht um Dreiwasser darin. In der gewöhnlichen Partie beginnt mit der eigenen Armee ein Streit, der bis zum Krieg führen kann, und ein Krieg trifft das Land. Du antwortest auf drei Blättern und wechselst den Kurs auf einem Zettel. Ohne Antwort wird geredet, und ohne dein Fordern kommt kein Krieg.

**Was es noch nicht gibt:** Spielen als Diktator mit Machtstützen, Dekreten und Putsch (im Plan für Etappe 3 vorgesehen, im Code nicht vorhanden), die ganze Welt mit Bündnissen, Verhandlungstisch und Stromhandel (5), Minister außerhalb von Westdeutschland, Proteste über Streiks hinaus, Skandale und Staatsformen (6), voller Haushalt mit Schulden und Inflation (7), Geheimdienst (8), Forschung (9). Die Abschnitte 4 und 5 dieser Datei beschreiben also nur, was geplant ist.

**Was gemessen ist**

Typen und Tests laufen ohne Fehler: 1593 Tests in 68 Dateien, gefahren in Teilen. Sieben weitere, der volle Satz an Feldzügen, laufen nur auf Wunsch. Dazu eine Messung über die Schnittstelle mit 32 Startwerten bis zur ersten Wahl nach 30 Monaten, jede Partie einmal mit und einmal ohne Gegenkandidatur (`GEGNER.staerke` 1 und 0). Gemischt heißt: immer die zweite Antwort. Im Radioduell nimmt, wer der Beraterin folgt oder die Steuern erhöht, den Beleg und gibt sonst zu, bei den schlechten Entscheidungen wird dick aufgetragen, und wer nie einen Bezirk besucht, geht auch nicht ins Studio:

| Spielweise | Gewonnen | Ergebnis im Mittel | Von bis | Ohne Gegenseite |
|---|---|---|---|---|
| Nichts tun | 0 von 32, davon 7 schon vorher gestürzt | 19,5 % | 16,9 bis 23,7 % | 19,5 %, 0 Siege |
| Der Beraterin folgen, Entscheidungen gemischt | 32 von 32 | 60,9 % | 55,0 bis 71,7 % | 59,4 %, 32 Siege |
| Der Beraterin folgen, gute Entscheidungen | 32 von 32 | 67,6 % | 57,8 bis 73,5 % | 65,7 %, 32 Siege |
| Der Beraterin folgen, schlechte Entscheidungen | 20 von 32 | 50,9 % | 38,7 bis 59,1 % | 52,5 %, 24 Siege |
| Der Beraterin folgen, aber nie einen Bezirk besuchen | 17 von 32 | 51,0 % | 44,3 bis 61,5 % | 54,4 %, 29 Siege |
| Alle drei Steuern erhöhen, sobald es geht, sonst der Beraterin folgen | 3 von 32, 1 schon vorher gestürzt | 45,8 % | 38,3 bis 52,2 % | 46,3 %, 2 Siege |

Mit anderen Startwerten geht es beim Folgen selten knapp verloren: Vor den +2 fürs gewonnene Radioduell waren es 39 Siege in 40 weiteren Partien. Wer nie hinfährt, gewann in 16 weiteren Partien 7, zusammen also genau jede zweite.

Beim Folgen mit gemischten Entscheidungen tritt Schürkamp 9 Mal an, Stüven 12 Mal und Weidacher 11 Mal. Am Wahltag kosten die Vorwürfe dann im Mittel 0,3 Punkte und die Reden 0,3, das Radioduell bringt 1,6. Deshalb steht man dort im Mittel besser da als ganz ohne Gegenseite. Wer nie hinfährt, verliert allein durch die Reden 2,4. Ihr Versprechen beschließt beim Folgen in 4 Partien die Regierung selbst, mit guten Entscheidungen in 8. Die 6 Punkte, die beides zusammen höchstens kosten darf, wurden in einer einzigen Partie erreicht. Die Pause für Briefe und Akten verschiebt nur: Von 8,3 Akten fällt beim Folgen keine weg, von 5,1 Leserbriefen fehlt in jeder 16. Partie einer.

Was das Radioduell am Ergebnis ändert, dieselben 32 Partien mit gemischten Entscheidungen und jedes Mal anderen Antworten:

| Im Studio | Ergebnis im Mittel | Das Duell allein |
|---|---|---|
| Immer schicken | 58,4 % | 0 |
| Beleg, sonst zugeben | 60,9 % | +1,6 |
| Beleg, sonst ausweichen | 60,8 % | +1,7 |
| Immer zugeben | 59,6 % | +0,7 |
| Immer dick auftragen | 59,3 % | −0,3 |

Gewonnen wird in allen fünf Reihen jede Partie. Weitere 64 Partien, je zur Hälfte mit und ohne Besuche, wurden vom Monat des Radioduells an mit allen 27 Antwortfolgen bis zum Wahltag gespielt. In 53 davon war die beste Folge ehrlich, in 11 enthielt sie eine geflunkerte Antwort und brachte höchstens 1,3 Punkte mehr. Dick auftragen statt zugeben hob das Ergebnis im Land immer, wenn es die zweite Runde brachte, im Mittel um 1,4 Punkte, und senkte es sonst immer, im Mittel um 0,8. Bei ihren Leuten war es mit der zweiten Runde in 293 von 896 Vergleichen besser als zugeben, sonst nie. Ausweichen war bei der letzten Frage in 208 von 216 Vergleichen besser als zugeben, bei den ersten beiden in 24 von 459.

**Noch offen:**
- Die Probe mit Menschen, die das Spiel nicht kennen. Ob die Einführung ohne Hilfe bis zur Wahl trägt, zeigt kein automatischer Test
- Dieselbe Probe für das Gefecht um Wien und seine Flüssigkeit auf einem schwachen PC mit echter Grafikkarte

### Was im Testlauf Europa anders ist

Im Testlauf übernimmst du eines von acht Ländern. Er dient dazu, die Bots zu prüfen. Es gilt derselbe Regelsatz mit diesen Unterschieden:

- **Zeit:** Ein Monat dauert 12 Sekunden. Was ein Monat herstellt, verbraucht, an Lohn einbringt oder an Unterhalt kostet, ist deshalb halb so viel wie in den Abschnitten 12 bis 15. Prozente, Fristen in Monaten und die Kosten der Gesetze je Einwohner bleiben gleich
- **Karte:** Du baust das Umland deiner Hauptstadt aus. Es ist ein einziger Bezirk mit 50 % Arbeitern, 25 % Bauern und 25 % Unternehmern
- **Gebäude:** Es gibt zusätzlich das Lagerhaus und den Vorposten, der dein Gebiet um 5 Felder erweitert
- **Start:** 260 Geld, 34 Einwohner, 52 Holz, 38 Stein, 14 Kohle, 6 Erz, 4 Öl, 4 Stahl, 8 Getreide, 8 Mehl und 40 Nahrung
- **Volk:** 62 % der Einwohner können arbeiten. Die Verwaltung kostet 0,05 Geld je Einwohner und Monat. Wer keine Wohnung findet, zieht nach und nach fort. Hunger und Kälte wachsen schneller und reichen bis 100
- **Regionen:** Jede hat eine Stufe von 1 bis 5: Agrarland, Aufbau, Industrie, Wohlstand, Spitzentechnik. Der Aufstieg dauert 10, 14, 20 und 30 Monate. Stufe 2 braucht eine Straße, Stufe 4 Bahn und Schulen, Stufe 5 dazu 45 % Zustimmung. Je Region läuft ein Projekt zur Zeit
- **Strom:** Kohle- und Ölkraftwerke in den Regionen liefern 14, Wasserkraftwerke 12. Unter 70 % Deckung fallen Bahn und Radio aus
- **Handel:** Ein Weltpreis je Ware, den Angebot und Nachfrage höchstens 7 % im Monat bewegen. Fracht hängt vom Weg ab, jeder Weg hat eine Höchstmenge. Für die 16 Staaten, die noch nicht selbst handeln, stehen Zwischenhändler
- **Verträge:** Sie laufen 12 Monate zu festem Preis, höchstens 20 Einheiten im Monat, je Staat höchstens 6. Der andere sagt vorher, ob er zustimmt und warum. Beziehungen reichen von −100 bis 100
- **Bots:** Jeden Monat bewertet ein Bot alle möglichen Vorhaben nach Nutzen, Dauer, Mangel und Charakter und beginnt höchstens zwei. Er zahlt dieselben Kosten und wartet dieselben Zeiten. Geschenkte Rohstoffe gibt es nicht. Der Berater des Spielers benutzt dieselbe Bewertung
- **Ereignisse:** Das erste kommt frühestens in Monat 9, danach alle 8 bis 14 Monate. Bedenkzeit 4 Monate
- **Ziele und Rangliste:** Ziele gibt es ab Monat 6, der Lohn ist Ansehen. Die Rangliste zählt Wirtschaftskraft, Ansehen, Einwohner und ausgebaute Regionen

Die Zahlen dazu stehen in `src/werte/regionen.ts`, `handel.ts`, `bots.ts`, `welt.ts` und `ziele.ts`.

## 11. Westdeutschland 1950: Karte, Bezirke und Start

Die Abschnitte 11 bis 22 beschreiben, was in Westdeutschland wirklich gilt. **„Je Monat“ heißt hier immer: je Spielmonat zu 24 Sekunden.** In `src/werte` stehen dieselben Werte oft für 12 Sekunden und sind dort halb so groß.

Du regierst das ganze Land. Es gibt keine anderen handelnden Staaten und keine Grenzen, die du verschieben kannst. Die Karte hat 60 mal 60 Felder, ein Feld ist rund 15 Kilometer breit. Darauf stehen zehn Städte mit Rathaus oder Regierungssitz. Beide sind zugleich Lager. Der Vorrat gilt für das ganze Land.

| Bezirk | Städte | Einwohner | Ohne Wohnung | Arbeiter / Bauern / Unternehmer | Stimmung am Start |
|---|---|---|---|---|---|
| Norddeutschland | Hamburg, Bremen, Hannover | 145 | 30 | 42 / 38 / 20 % | 46 / 52 / 52 |
| Ruhrgebiet | Essen | 66 | 18 | 74 / 6 / 20 % | 47 / 50 / 56 |
| Rheinland | Bonn, Köln | 109 | 14 | 48 / 24 / 28 % | 50 / 51 / 54 |
| Hessen | Frankfurt | 55 | 10 | 48 / 27 / 25 % | 50 / 50 / 54 |
| Schwaben | Stuttgart | 55 | 8 | 46 / 28 / 26 % | 52 / 52 / 57 |
| Bayern | Nürnberg, München | 76 | 14 | 36 / 44 / 20 % | 49 / 54 / 50 |

Zusammen sind das 506 Einwohner und 94 Menschen ohne Wohnung. Im Januar 1950 liegt die Zustimmung bei knapp 51 %.

| Stadt | Notwohnungen | Siedlungshäuser | Trümmerfelder | Betriebe |
|---|---|---|---|---|
| Bonn | 0 | 1 | 2 | Bäckerei |
| Hamburg | 2 | 1 | 6 | Mühle, Bäckerei, Bauernhof, Holzfäller |
| Bremen | 2 | 0 | 3 | Bauernhof, Viehhof, Schlachthof |
| Hannover | 3 | 0 | 5 | zwei Bauernhöfe, Bäckerei |
| Essen | 4 | 0 | 8 | zwei Zechen, Stahlwerk, Kraftwerk |
| Köln | 3 | 0 | 7 | Bäckerei, Erzmine, Fabrik |
| Frankfurt | 2 | 1 | 5 | Fabrik, Bäckerei, Steinbruch, Holzfäller |
| Stuttgart | 2 | 1 | 5 | Fabrik, Bauernhof, Holzfäller |
| Nürnberg | 2 | 0 | 4 | Bauernhof, Viehhof, Holzfäller |
| München | 2 | 0 | 2 | zwei Bauernhöfe, Mühle, Bäckerei |

In der Kasse liegen 240 Geld. Die Vorräte stehen in Abschnitt 20.

**Trümmer** räumst du für 6 Geld je Feld. Das bringt 7 Stein und 1 Stahl, macht Bauland frei und hebt die Stimmung im Bezirk. Es gibt 47 Trümmerfelder.

### Alt oder neu aufbauen

Liegt in einer Stadt kein Trümmerfeld mehr, entscheidest du einmal, wie ihre Innenstadt wieder aussieht. Das bleibt für immer so. Der Merksatz: **Alt kostet Steine und Zeit und ist beliebter. Neu kostet Geld, geht schneller und schafft Wohnungen.**

| Größe | Städte | Antwort | Kostet | Monate | Wohnraum | Arbeiter / Bauern / Unternehmer im Bezirk |
|---|---|---|---|---|---|---|
| Klein | Bonn, Bremen, München | Das alte Stadtbild | 10 Stein | 6 | 0 | +0,5 / +0,5 / 0 |
| | | Breite Straßen, neue Häuser | 20 Geld | 4 | 8 | 0 / 0 / +0,5 |
| Mittel | Hannover, Frankfurt, Stuttgart, Nürnberg | Das alte Stadtbild | 20 Stein | 9 | 0 | +1 / +1 / 0 |
| | | Breite Straßen, neue Häuser | 40 Geld | 7 | 16 | 0 / 0 / +1 |
| Groß | Hamburg, Essen, Köln | Das alte Stadtbild | 30 Stein | 12 | 0 | +1,5 / +1,5 / 0 |
| | | Breite Straßen, neue Häuser | 60 Geld | 9 | 24 | 0 / 0 / +1,5 |

- Es ist egal, wer die Trümmer geräumt hat und wie. Offen lassen kostet nichts. Es gibt keine Frist, keine Mahnung und keine Ersatzantwort
- Bezahlt wird sofort und ganz. Wohnraum, Stimmung und das neue Stadtbild kommen erst mit der Fertigstellung. Umbauen und Abbrechen gibt es nicht
- Räumen bringt 7 Stein je Feld. Nach der Tabelle oben reicht das in jeder Stadt für das alte Stadtbild. Wie viele Felder wirklich zu Bonn und wie viele zu Köln zählen, hängt vom Startwert ab, denn sie zählen zur näheren Stadt. Köln kann sogar ohne Trümmer beginnen. Dann steht die Frage dort von Anfang an offen
- Im Monat der Fertigstellung kommt Aufbaustimmung dazu, wie bei neuen Häusern: 1, 2 oder 3 je nach Größe, bei beiden Antworten gleich viel
- Die Frage steht in der Kopfleiste, auf dem Schreibtisch und im Fenster des Rathauses. In der Kopfleiste steht immer nur eine Stadt. Legst du sie mit „Später“ weg, meldet sich die nächste. Im Rathaus erreichst du jede. Von selbst geht nichts auf
- Ist eine Innenstadt fertig, schickt die Person aus der Akte eine Ansichtskarte mit einem Bild der Stadt und dem, was deine Antwort gebracht hat. Ihr Gruß steht danach auch im Fenster des Rathauses. Die Karte ändert nichts und verschwindet von selbst
- Wer die Akte weglegt, wird oben nicht weiter an diese Stadt erinnert. Auf dem Schreibtisch bleibt sie liegen, nimmt dort aber weder dem Leserbrief noch der Vorschau auf die nächsten Termine den Platz
- Der neue Wohnraum zählt beim Versprechen „Neue Wohnungen, Wort drauf“ und beim Ziel „Ein Schlüssel für jeden“ mit, sobald die Innenstadt fertig ist, auch noch im Monat der Abrechnung
- Die Akte sagt, wie viele Menschen im Bezirk eine Wohnung suchen, für wie viele dort schon gebaut wird und was bis zur Wahl nicht mehr fertig wird
- Alle zehn Städte alt kosten 200 Stein und bringen im Land 1,5 Punkte. Alle zehn neu kosten 400 Geld, bringen 0,4 Punkte und Wohnraum für 160 Menschen

Auf der Karte erkennst du die Antwort sofort. Alt heißt Marktplatz mit Brunnen, Giebel, rote Ziegeldächer und warmes Pflaster. Neu heißt breite Straße mit Autos, helle Häuser mit flachem Dach und graue Platten. Auch alle Wohnhäuser der Stadt wechseln ihr Gesicht, sobald die Innenstadt fertig ist, und neue entstehen gleich im Stil ihrer Stadt. Solange gebaut wird, steht am Markt ein Kran. In Bonn bleibt das Bundeshaus, nur sein Vorplatz ändert sich. Auf der Lagekarte ist eine alte Stadt ein rotes Giebelhaus und eine neue ein weißer Doppelblock.

Texte und Zahlen stehen in `src/werte/innenstadt.ts`, die Regel in `src/logik/innenstadt.ts`.

**Gemessen** über die Schnittstelle mit 48 Startwerten, Punkte beim Ergebnis der ersten Wahl gegenüber derselben Partie, in der alle Städte offen bleiben. Dahinter der Standardfehler:

| Antwort | Der Beraterin folgen | mit schlechten Entscheidungen | Gut spielen |
|---|---|---|---|
| Ohne Antwort, Ergebnis im Mittel | 57,8 % | 52,8 % | 72,7 % |
| Alles alt | +1,5 ± 0,4 | +1,1 ± 0,4 | 0,0 ± 1,1 |
| Alles neu | +1,4 ± 0,7 | +1,3 ± 0,6 | −1,6 ± 1,0 |
| Neu nur, wo viele eine Wohnung suchen | +1,6 ± 0,7 | nicht gemessen | −0,7 ± 1,0 |
| Neu nur, wo kaum jemand sucht | +1,0 ± 0,5 | nicht gemessen | −0,1 ± 1,0 |

Keine Antwort ist immer die bessere. Wer gut spielt, dem fehlt das Geld für „neu“ an anderer Stelle. Dass die Antwort nach Wohnungsnot besser ist als die umgekehrte, zeigt die Messung nicht sicher, der Unterschied ist kleiner als die Streuung. Eine Stadt bringt vor der ersten Wahl ohnehin wenig, das Stadtbild ist die eigentliche Belohnung. Eine zweite Messung mit 32 anderen Startwerten bestätigt das: Wer der Beraterin folgt, gewinnt mit alt 0,6 ± 0,5 und mit neu 2,1 ± 0,9 Punkte, wer gut spielt, mit alt 2,1 ± 1,4 und mit neu −0,4 ± 1,6. Wer nichts entscheidet, spielt Schritt für Schritt dieselbe Partie wie ohne die Regel.

## 12. Waren, Betriebe und Strom

### Die Warenketten

- **Brot:** Bauernhof (Getreide) → Mühle (Mehl) → Bäckerei (Nahrung)
- **Konserven:** Bauernhof (Getreide als Futter) → Viehhof (Vieh) → Schlachthof (Nahrung)
- **Güter:** Erzmine und Zeche → Stahlwerk (Stahl), dazu Holzfäller → Fabrik (Güter) → Wohnhäuser
- **Kohle:** Zeche → Öfen im Winter, Kraftwerk und Stahlwerk
- **Bauen:** Holzfäller, Steinbruch, Trümmer und Stahlwerk

### Die Gebäude

„Im Monat“ ist, was ein voll besetzter Betrieb bei normalem Tempo höchstens schafft. Lange Wege der Träger drücken das.

| Gebäude | Material | Geld | Arbeiter | Ein Arbeitsgang | Im Monat | Braucht Strom |
|---|---|---|---|---|---|---|
| Wohnhaus | 5 Holz, 3 Stein | 10 | keine | Wohnraum für 14 | | 0,5 ab Stufe 3 |
| Bauernhof | 5 Holz | 10 | 3 | 4 Getreide in 13 s | 7,4 | |
| Mühle | 5 Holz, 3 Stein | 12 | 2 | 8 Getreide → 8 Mehl in 12 s | 16 | |
| Bäckerei | 4 Holz, 3 Stein | 12 | 2 | 4 Mehl → 9 Nahrung in 13 s | 16,6 | |
| Viehhof | 6 Holz | 14 | 2 | 1 Getreide → 3 Vieh in 13 s | 5,5 | |
| Schlachthof | 5 Holz, 5 Stein | 20 | 3 | 5 Vieh → 9 Nahrung in 13 s | 16,6 | 1 |
| Holzfäller | 3 Holz | 8 | 2 | 3 Holz in 12 s | 6 | |
| Steinbruch | 5 Holz | 10 | 3 | 3 Stein in 13 s | 5,5 | |
| Zeche | 8 Holz, 4 Stein | 22 | 4 | 4 Kohle in 13 s | 7,4 | 1 |
| Erzmine | 8 Holz, 4 Stein | 25 | 4 | 3 Erz in 15 s | 4,8 | 1 |
| Ölförderung | 6 Holz, 6 Stein | 40 | 3 | 3 Öl in 15 s | 4,8 | 1 |
| Stahlwerk | 8 Holz, 10 Stein | 50 | 5 | 2 Erz, 1 Kohle → 2 Stahl in 15 s | 3,2 | 3 |
| Fabrik | 8 Holz, 10 Stein | 50 | 5 | 1 Stahl, 1 Holz → 3 Güter in 15 s | 4,8 | 3 |
| Kraftwerk | 4 Holz, 14 Stein, 4 Stahl | 50 | 3 | verbrennt 2 Kohle in 15 s | 10 Strom | |
| Flusskraftwerk | 6 Holz, 22 Stein, 5 Stahl | 70 | 1 | braucht keinen Brennstoff | 6 Strom | |

Die Bauzeiten stehen in Abschnitt 3. Öl braucht in Westdeutschland noch niemand, es ist nur für die Ausfuhr da.

**Faustregeln daraus**
- Eine Bäckerei oder ein Schlachthof macht rund 80 Menschen satt
- Zwei bis drei Höfe lasten eine Mühle aus, eine Mühle versorgt zwei Bäckereien
- Zwei Viehhöfe lasten einen Schlachthof aus
- Ein Stahlwerk braucht zwei Drittel einer Erzmine und versorgt zwei Fabriken
- Ein Kraftwerk verbrennt 3,2 Kohle im Monat, also knapp die Hälfte einer Zeche

### Standort

Höfe, Gruben und Holzfäller leben vom Land ringsum. Gezählt werden passende Felder im Umkreis von 2. Mit der vollen Zahl arbeitet der Betrieb mit 100 %. Mehr Felder bringen bis zu 120 %, unter 30 % lässt er sich dort nicht bauen.

| Betrieb | Volle Leistung bei |
|---|---|
| Bauernhof, Viehhof | 11 Feldern freiem Grasland |
| Holzfäller | 5 Feldern Wald |
| Steinbruch | 3 Feldern Gebirge |
| Zeche, Erzmine | 3 Feldern Kohle oder Erz |
| Ölförderung | 2 Feldern Öl |
| Flusskraftwerk | 2 Feldern Fluss |

### Träger und Lager

- Jeder Betrieb hat einen Träger. Er läuft 1,1 Felder in der Sekunde und bringt Waren zum nächsten Lager oder holt sie dort
- Waren zählen erst, wenn sie angekommen sind. Ein Betrieb hält Eingang und Ausgang für höchstens zwei Arbeitsgänge bereit
- Zur Baustelle trägt ein Träger 4 Stück auf einmal, alle 1,25 Sekunden geht einer los. Die Bauzeit läuft nur so weit, wie Material da ist
- Straßen entstehen von selbst zum nächsten Lager und verschwinden, wenn sie niemand mehr braucht
- **Abreißen** bringt die Hälfte von dem zurück, was wirklich bezahlt wurde. Regierungssitz und Rathaus bleiben stehen
- **Ein stehender Betrieb** zeigt ohne Klick, was ihm fehlt, und sein Schornstein raucht nicht

### Strom

- Der Regierungssitz liefert 10 Strom, ein Kraftwerk 10, ein Flusskraftwerk 6. Alles hängt an einem Netz
- Fehlt Strom, laufen alle Verbraucher im selben Verhältnis langsamer. Fehlen 10 %, arbeiten sie 10 % langsamer
- Fallen mehr als 30 % aus, sinkt auch die Stimmung, um 14 Punkte mal dem fehlenden Anteil
- Ein Kraftwerk ohne Kohle oder ohne Arbeiter liefert nichts

## 13. Arbeit und Wege

- **30 % der Einwohner können arbeiten.** Sie arbeiten nur im eigenen Bezirk
- **Zu wenige Arbeiter:** Alle Betriebe des Bezirks laufen im selben Verhältnis langsamer
- **Arbeitsweg:** Bis zu 4 Felder zum nächsten bewohnten Haus stören nicht. Jedes Feld mehr kostet 10 % Tempo, mehr als die Hälfte geht nie verloren
- **Hunger** bremst die Arbeit um die Hälfte seines Werts. Mehr als 60 von 100 erreicht er nicht, also höchstens um 30 %
- Dazu kommen Gesetze (Abschnitt 17), eine hohe Gewinnsteuer (Abschnitt 15), Streiks (Abschnitt 16) und fehlender Strom

Alle Einflüsse werden miteinander malgenommen. Beim Bauen siehst du Standort, Arbeiter und Arbeitsweg, bevor du dich entscheidest.

## 14. Versorgung, Wohnen und Winter

### Essen

Jeder Einwohner isst 0,2 Nahrung im Monat, über den ganzen Monat verteilt. Fehlt Nahrung, wächst der Hunger auf einer Skala von 0 bis 100. Wie hoch er steigt, hängt am fehlenden Anteil: Fehlt ein Zehntel, sind es rund 10, fehlt die Hälfte, rund 33, fehlt alles, 60. Im Monat steigt er höchstens um 10 und sinkt um 34, wenn wieder alle satt werden. Über 30 ziehen Menschen fort: 3 % der Einwohner im Monat, malgenommen mit dem Hunger in Prozent.

### Winter

- **Von November bis Februar** heizt jeder Einwohner mit 0,08 Kohle im Monat. 100 Einwohner brauchen für einen ganzen Winter also 32 Kohle
- Fehlt Kohle, frieren die Menschen. Kälte wächst und sinkt wie Hunger. Im Frühjahr vergeht sie
- **Schon ab Juli** zählt das Spiel die Kohle für den nächsten Winter mit, denn eine neue Zeche braucht Vorlauf. Reicht sie nicht, warnen Ampel, Meldung und Beraterin

### Wohnungssuchende

- Im Januar 1950 suchen 94 Menschen eine Wohnung. Jeden Monat kommen je Bezirk 0,3 Menschen und 0,6 % der Einwohner dazu
- Wird Wohnraum frei, ziehen Suchende desselben Bezirks am Monatsende sofort ein. Sucht dort niemand mehr, füllen sich die Häuser langsam: 0,5 Menschen und 3,5 % der Einwohner im Monat
- Wer seine Wohnung verliert, zieht nicht weg, sondern sucht
- Nach dem ersten Wahlsieg haben neue Häuser einen Garten: Wer darin keine Arbeit hat, kostet weder Nahrung noch Verwaltung (Abschnitt 26, Neue Häuser)
- Eine moderne Innenstadt bringt Wohnraum für 8, 16 oder 24 Menschen, je nach Größe der Stadt (Abschnitt 11). Er zählt zum Rathaus und hat keine Wohnstufe

### Drei Wohnstufen

| Stufe | Wohnraum | Güter je Kopf und Monat | Einkauf je Kopf und Monat | Strom |
|---|---|---|---|---|
| 1 Notwohnung | 14 | 0,08 | 2,0 Geld | |
| 2 Siedlungshaus | 17 | 0,12 | 2,8 Geld | |
| 3 Gutes Wohnhaus | 20 | 0,18 | 3,6 Geld | 0,5 |

- **Aufstieg** nach 4 guten Monaten: Niemand hungert oder friert, und im Laden liegt ein Teil der gewünschten Güter, 45 % für Stufe 2 und 50 % für Stufe 3. Für Stufe 3 muss dazu der Strom zu 90 % reichen
- **Verfall** nach 5 schlechten Monaten: Hunger, Kälte, weniger als 25 % der Güter oder bei Stufe 3 zu wenig Strom
- Im ganzen Land ändern sich im Monat höchstens 2 Häuser, je Bezirk höchstens eines. Ausgebaut wird zuerst dort, wo die meisten in Notwohnungen leben. Zuerst verfallen die besten Häuser
- Bessere Häuser nehmen mehr Menschen auf, kaufen mehr ein und bringen damit mehr Steuern. Weil sie mehr kaufen, bremst sich der Aufstieg selbst, bis neue Fabriken liefern

## 15. Geld und Steuern

### Einnahmen

| Steuer | Von bis | Üblich, gilt 1950 | Worauf | Wirkung je Punkt über dem Üblichen |
|---|---|---|---|---|
| Lohnsteuer | 5 bis 45 % | 20 % | 2,2 Geld Lohn je Beschäftigtem im Monat | Arbeiter −0,75, Bauern −0,1 |
| Gewinnsteuer | 10 bis 60 % | 30 % | 40 % vom Warenwert, den Gruben und Werke herstellen | Unternehmer −0,65, Arbeiter +0,1 |
| Verbrauchsteuer | 0 bis 25 % | 10 % | was die Menschen im Laden ausgeben | Arbeiter −0,9, Bauern −0,75, Unternehmer −0,35 |

- Du änderst Steuern in Schritten von 5 Punkten, ohne Parlament. Der neue Satz gilt sofort. Danach ruht diese Steuer 3 Monate
- Eine Senkung freut weniger, als eine Erhöhung ärgert: Sie zählt nur 70 %
- Mehr als 10 Punkte über dem Üblichen zählt jeder weitere Punkt das 1,25-Fache
- Dazu kommt am ersten Tag ein Schreck (90 % der Dauerwirkung) oder Jubel (60 %). Beides verklingt
- **Gewinnsteuer über 40 %:** Die Industrie arbeitet je Punkt 0,8 % langsamer
- **Verbrauchsteuer über 10 %:** Das Volk kauft je Punkt 1,2 % weniger, die Regale gelten dann als schlechter gefüllt
- Getreide und Vieh zahlen keine Gewinnsteuer, eingeführte und geschenkte Waren auch nicht
- Für jedes Gut, das das Volk kauft, bekommt die Kasse außerdem 2,50 Geld

### Ausgaben

| Ausgabe | Höhe |
|---|---|
| Verwaltung | 0,28 Geld je Einwohner und Monat |
| Unterhalt | 0,50 Geld je Gebäude und Monat, Trümmer kosten nichts |
| Gesetze | je Einwohner und Monat, siehe Abschnitt 17 |
| Raten und Zuschüsse | aus deinen Antworten auf Ereignisse |
| Einmalig | Bauen, Räumen, neue Innenstädte, Reden, Besuche, Entscheidungen |

- Gesetze werden zuletzt bezahlt. Reicht das Geld nicht, wirkt nur der bezahlte Teil. Der Ärger über ein Gesetz bleibt, und alle Gruppen nehmen es dir übel, mit bis zu 8 Punkten
- Zwei Monate bevor die Kasse leer ist, warnt eine Meldung

## 16. Gruppen, Stimmung und Streik

Drei Gruppen wollen Verschiedenes: Arbeiter eine Wohnung, Arbeit und billiges Brot. Bauern genug Höfe, Käufer und kurze Wege. Unternehmer niedrige Gewinnsteuer, laufende Werke und Kunden.

**So entsteht die Zustimmung**
1. Jede Gruppe hat in jedem Bezirk eine Stimmung von 0 bis 100. Sie strebt zu 47 plus allen Ursachen aus der Tabelle
2. Im Monat holt sie 16 % des Abstands auf. Gruppen im selben Bezirk ziehen sich gegenseitig mit (7 %), und eine Bewegung im Land trägt sich selbst ein Stück weiter
3. Die Zustimmung im Bezirk ist das Mittel der Gruppen nach ihrem Anteil. Die Zustimmung im Land ist das Mittel der Bezirke nach Einwohnern
4. Einmalige Anlässe wirken sofort und verklingen. Von Freude bleiben im nächsten Monat 72 %, von Ärger 82 %. Deine Antworten auf Ereignisse halten länger, 90 und 92 %

| Ursache | Arbeiter | Bauern | Unternehmer |
|---|---|---|---|
| Genug zu essen: Vorrat für einen Monat | +5 | +2 | 0 |
| Hunger bei 60 von 100, mehr geht nicht | −20 | −10 | −10 |
| Kälte bei 60 von 100, mehr geht nicht | −16 | −8 | −7 |
| Trümmer: −0,45 je Feld im Bezirk | bis −6 | bis −6 | bis −6 |
| Es wird aufgebaut: +1,1 je Neubau oder geräumtem Feld und 100 Einwohner, Wohnhäuser zählen anderthalbfach. Verklingt um 20 % im Monat | bis +6 | bis +6 | bis +6 |
| Wohnungsnot: −0,5 je Prozent ohne Wohnung | bis −11 | | |
| Volle Häuser: ab 93 % belegt, −0,6 je Prozent | bis −4 | | |
| Arbeitslosigkeit: ab 15 %, −0,2 je Prozent darüber | bis −17 | | |
| Arbeit für alle: weniger als 15 % ohne Arbeit | +3 | | |
| Wohnungen: je Stufe über oder unter der Erwartung | +6 oder −6 | +3,5 oder −3,5 | 0 |
| Volle Läden, je nach Anteil der Güter | bis +12 | bis +6 | bis +9 |
| Gewöhnung an Güter, nach dem ersten Jahr | −5 | −2,5 | −4,5 |
| Das alte Stadtbild: je Stadt im Bezirk +0,5, +1 oder +1,5 nach Größe | bis +3 | bis +3 | 0 |
| Die neue Innenstadt: je Stadt im Bezirk +0,5, +1 oder +1,5 nach Größe | 0 | 0 | bis +3 |
| Rauch: −1,1 je Kohlekraftwerk im Land, mit Filterpflicht nur 30 % davon | bis −5 | bis −5 | 0 |
| Höfe: ein Hof für 11 Bauern ist genug | | −9 bis +7 | |
| Getreide wird gekauft | | +4 | |
| Kein Käufer / bleibt liegen, je für Getreide und Vieh | | −7 / −5 | |
| Weiter Weg vom Hof zum Lager: ab 7 Feldern, −0,8 je Feld | | bis −5 | |
| Werke: ein Werk für 11 Unternehmer ist genug | | | −8 bis +7 |
| Werke stehen still, weil Ware fehlt | | | bis −8 |
| Arbeiter fehlen | | bis −3,6 | bis −6 |
| Wachstum der Wirtschaft in zwölf Monaten, zufrieden ab 3 % | | | −5 bis +5 |
| Streik im Bezirk | | | −8 |

Dazu kommen Steuern (Abschnitt 15), Gesetze (17), Stromausfall (12) und im Wahlkampf die Vorwürfe und Reden der Gegenseite (18). Vorwürfe und Reden drücken in dem Moment, in dem sie wirken, keine Gruppe unter 35. Sinkt die Stimmung danach aus anderen Gründen, liegt sie samt der Gegenseite auch einmal darunter. Für einen Streik müssten es drei Monate unter 29 sein. In 192 gemessenen Partien lagen Arbeiter oder Bauern nur viermal durch die Gegenseite unter 29, jedes Mal einen Monat lang und ohne Streik. **Die Erwartung steigt:** Nach dem ersten Jahr wollen alle bessere Wohnungen, jedes Jahr 0,3 Stufen mehr, höchstens 1,7 mehr als eine Notwohnung.

Jede Ursache hat einen Namen, den der Spieler sieht. Die Kartenebene mit Taste V zeigt die Zustimmung je Bezirk mit Farbe, Muster und Prozent.

**Streik:** Sinkt die Stimmung der Arbeiter oder Bauern in einem Bezirk unter 29, staut sich Ärger an: 1 im Monat, unter 15 sogar 1,5. Bei 3 kündigen sie einen Streik an, also nach 2 bis 3 Monaten. Betriebsräte bremsen das bei den Arbeitern um 45 %, volle Mitsprache um 85 %, und jeder Monat über der Grenze baut 1 wieder ab. Arbeiter und Bauern stauen ihren Ärger getrennt an, es droht, wer zuerst so weit ist. Gewürfelt wird nicht: Schon im ersten Monat meldet das Spiel, dass es gärt, und das Blatt „Volk“ nennt den Monat, in dem die Drohung kommt. Der Streik beginnt 2 Monate nach der Ankündigung und dauert 3 Monate. Steigt die Stimmung vorher auf 34, fällt er aus. Danach ist im Bezirk 6 Monate Ruhe. Streiken die Arbeiter, steht die Industrie, und alles außer den Höfen läuft mit 70 %. Streiken die Bauern, schaffen die Höfe noch 30 %.

## 17. Parteien und Gesetze

| Partei | Steht für | Sitze 1950 |
|---|---|---|
| Aufbaubund | deine Partei | 32 |
| Bund der Arbeit | Arbeiter | 27 |
| Freie Wirtschaft | Unternehmer | 22 |
| Hofbund | Bauern | 19 |

**Weg eines Gesetzes:** Antrag, 3 Monate Beratung, Abstimmung. Nötig sind 51 von 100 Sitzen, für das Pressegesetz 67. Nach dem Beschluss wächst die Wirkung 6 Monate lang an. Ab der Abstimmung ruht dieses Gesetz 12 Monate, auch wenn sie verloren geht. Ziehst du den Antrag vorher zurück, sind es 2 Monate. Es läuft immer nur ein Antrag. Eine verlorene Abstimmung kostet 2 Punkte Stimmung.

**Wie eine Partei abstimmt:** Ihre Haltung ist die Summe aus Programm (−40 bis 40, gemessen am Unterschied zur geltenden Stufe), Laune ihrer Wähler (−20 bis 20), Zusage, Rede und Groll. Über 0 stimmt die ganze Fraktion zu, ab −15 die halbe. Bei deiner eigenen Partei zählt statt der Wähler die Zustimmung im Land (0 bis 25). Das Büro zeigt vorher, wer wie stimmt und warum.

- **Zusage:** +25 bei dieser Partei. Dafür musst du innerhalb von 14 Monaten das Gesetz beschließen, das sie sich wünscht. Brichst du dein Wort, grollt sie 24 Monate mit −30, und ihre Gruppe verliert 9 Punkte
- **Rede:** 40 Geld, höchstens einmal je Antrag und alle 6 Monate. Bei 60 % Zustimmung bringt sie 16 Punkte bei allen Parteien, bei mehr bis zu 20, bei weniger entsprechend weniger und unter 35 % nichts

| Gesetz | Stufe | Geld je Einwohner und Monat | Wirkung | Arbeiter / Bauern / Unternehmer |
|---|---|---|---|---|
| Wohnungsbau | der Markt (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | Förderung | 0,02 | Wohnhäuser 25 % billiger | +4 / 0 / 0 |
| | Bauprogramm | 0,05 | Wohnhäuser 50 % billiger | +8 / −2 / −3 |
| Mitbestimmung | keine (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | Betriebsräte | 0 | der Ärger der Arbeiter staut sich 45 % langsamer an | +5 / 0 / −4 |
| | volle Mitsprache | 0 | der Ärger der Arbeiter staut sich 85 % langsamer an, Industrie −4 % | +9 / 0 / −11 |
| Arbeitszeit | 54 Stunden | 0 | alle Betriebe +10 % | −13 / −2 / +6 |
| | 48 Stunden (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | 40 Stunden | 0 | alle Betriebe −10 % | +9 / +1 / −7 |
| Rente | kleine Hilfe (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | Volksrente | 0,08 | keine | +7 / +4 / −2 |
| Schulen | Unterricht in Schichten (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | neue Schulen für alle | 0,06 | alle Betriebe +6 % | +5 / +2 / +3 |
| Bauernhilfe | keine (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | Saatgut und Maschinen | 0,05 | Höfe +20 % | −1 / +11 / −1 |
| Rauchauflagen | keine (gilt 1950) | 0 | keine | 0 / 0 / 0 |
| | Filterpflicht | 0 | Industrie −10 %, viel weniger Rauch | +5 / +5 / −7 |
| Pressegesetz | freie Presse (gilt 1950) | 0 | keine | +1 / 0 / +2 |
| | Aufsicht des Staates | 0,03 | schlechte Anlässe wirken nur halb so stark | −4 / −1 / −3 |

## 18. Versprechen, Wahlkampf, Wahl und Umsturz

### Versprechen

Außerhalb des Wahlkampfs gibst du jederzeit ein Versprechen, immer nur eines. Es bringt sofort 3 Punkte, gehalten noch einmal 6, gebrochen −10. Die Frist ist 10 Monate, sie endet spätestens einen Monat vor der Wahl. Bleiben bis dahin weniger als 4 Monate, geht es nicht mehr.

| Versprechen | Gehalten, wenn |
|---|---|
| Ein Dach für alle | höchstens 2 % ohne Wohnung sind und 12 Plätze frei |
| Volle Speisekammern | Nahrung für 3 Monate im Lager liegt, mindestens 60 |
| Weg mit dem Schutt | 5 weitere Trümmerfelder geräumt sind. Gezählt wird ab dem Versprechen, auch wenn du es noch einmal gibst |
| Arbeit für alle | höchstens 10 % ohne Arbeit sind |
| Volle Regale | 80 % der gewünschten Güter im Laden liegen |

Nach dem ersten Wahlsieg zählt jedes gehaltene Versprechen nur einmal je Amtszeit. Ein zweites Mal lässt es sich erst nach der nächsten Wahl geben.

Wer sein Wort bricht, dem glauben die Leute beim nächsten Mal weniger. Dann ist der erste Vorschuss kleiner. Mit gehaltenen Versprechen und mit der Zeit kommt die Glaubwürdigkeit zurück.

### Wahlkampf

Er beginnt 6 Monate vor der Wahl.

- **Umfragen** zeigen jeden Bezirk und je Gruppe die zwei stärksten Gründe. Schon ab 12 Monaten vor der Wahl sagt die Anzeige, wie viele Punkte fehlen
- **Besuch:** 25 Geld, +9 Punkte im Bezirk, bei Hunger oder Kälte nur +3. Im Wahlkampf geht das jeden Monat, sonst alle 3 Monate, im selben Bezirk erst nach 8 Monaten wieder. Wo die Gegenseite redet, gilt diese Sperre nicht
- **Wahlversprechen:** Bis zu drei stehen zur Auswahl, die zur Lage passen. Du nimmst eines oder keines, spätestens 3 Monate vor der Wahl. Es bringt sofort 2 Punkte. Abgerechnet wird einen Monat vor der Wahl: gehalten +6, gebrochen −10. Nur im Wahlkampf gibt es „Neue Wohnungen, Wort drauf“ (Wohnraum für 45 Menschen mehr), „Das Brot bleibt billig“ (kein Hunger, Nahrung für 2 Monate, die Verbrauchsteuer steigt nicht) und „Keine neue Steuer“ (die drei Steuern zusammen nicht höher)

### Gegenkandidatur

Nur in Westdeutschland, nicht im Spiel ohne Wahlen. Die Werte stehen in `src/werte/gegner.ts`, die Texte in `src/werte/gegnertexte.ts`. Gewürfelt wird nichts.

- **Antritt** 12 Monate vor der Wahl. Es tritt an, wessen Wähler am weitesten unter dem Üblichen liegen: Arbeiter 53, Bauern 48, Unternehmer 54. Vor der zweiten Wahl zählt statt dessen die Stimmung am letzten Wahltag, es kommt also, wer seitdem am meisten verloren hat. Ein alter Spielstand ohne Gegenseite bekommt noch eine, wenn bis zur Wahl mindestens 7 Monate bleiben

| Figur | Partei | Ihre Leute |
|---|---|---|
| Jupp Schürkamp | Bund der Arbeit | Arbeiter |
| Dr. Leonore Stüven | Freie Wirtschaft | Unternehmer |
| Vitus Weidacher | Hofbund | Bauern |

- **Vorwürfe:** höchstens drei, die ersten Treffer dieser Tabelle. Es zählen nur Taten seit der letzten Wahl, und nur, was beim Antritt noch offen ist

| Vorwurf | Wird erhoben, wenn | Erledigt, wenn |
|---|---|---|
| Der verlorene Krieg | ein Krieg verloren ging (Abschnitt 27) | nie. Im Radio zugegeben zählt er halb |
| Der Zoll an Halmstätt | du einen Zollvertrag unterschrieben hast und noch zahlst. Freikaufen und Übergabe zählen nicht | der Vertrag ausgelaufen ist |
| Gebrochenes Wort | ein Versprechen gebrochen wurde | du danach eines gehalten hast |
| Hunger | es schwere Not gab | niemand mehr hungert und die Nahrung nach der Vorausrechnung noch 2 Monate reicht, dieselbe Zahl wie in der Ampel |
| Kälte | es schwere Not gab | niemand mehr friert und Kohle für 2 Wintermonate im Lager liegt, auch im Sommer |
| Streik | gestreikt wurde | nirgends ein Streik läuft oder droht |
| Steuer | eine Steuer mehr als 10 Punkte über dem Üblichen liegt, die höchste | sie beim Üblichen oder darunter liegt |
| Zensur | die Presse unter Aufsicht steht | sie frei ist |
| Zeuge | jemand aus ihren Kreisen in den letzten 12 Monaten eine schlechte Antwort von dir bekam | du nach dem Antritt in den Bezirk des Zeugen fährst |
| Schnapsidee | eine ab 34 Geld in den letzten 12 Monaten lief | 150 Geld in der Kasse liegen oder 12 Monate vorbei sind. Der Stempel sagt, was von beidem es war |
| Wohnungsnot, Arbeitslosigkeit, Trümmer, Höfe, Werke ohne Rohstoff | es ihre Leute mindestens 1,5 Punkte kostet und die Zahl mindestens 3 ist, das Schlimmste zuerst. Trümmer nur, solange weniger als die Hälfte geräumt ist | die Zahl auf ein Drittel gefallen ist |
| Der leere Kran | ab der zweiten Amtszeit, wenn am großen Werk seit 6 Monaten nichts bezahlt wurde, angehalten oder aus Geldnot (Abschnitt 26) | die nächste Rate bezahlt ist |
| Eine Kleinigkeit | sonst nichts zu finden ist, das ihre Leute genug kostet. Probleme anderer Gruppen kann es trotzdem geben, und das steht auch so da | kostet nie etwas |

- **Was sie kosten:** Bis 6 Monate vor der Wahl nichts. Danach jeden Monat 0,3 Punkte im ganzen Land mehr, am Wahltag 1,5 je Vorwurf. Ihre eigenen Leute trifft es doppelt so stark wie die anderen. Unter 35 drückt ein Vorwurf keine Gruppe, wenn er teurer wird
- Die Sorgen in der vorletzten Zeile schrumpfen mit der Zahl und kosten nie mehr als das Problem selbst. Höfe werden je Bezirk gezählt, deshalb nennt der Reiter den Bezirk, in dem am meisten fehlen, und „Zeigen, wo“ führt dorthin
- **Erledigt ist erledigt,** auch wenn das Problem wiederkommt. Die Stimmung steigt sofort um alles, was der Vorwurf gekostet hat, und dieser Sprung zieht keine Welle nach sich. Geprüft wird nach jedem Befehl, jede Woche und noch einmal vor dem Auszählen. Teurer wird ein Vorwurf nur am Monatswechsel
- Nach der Wahl verklingt der Rest wie jeder andere Ärger
- **Vier Reden,** 5, 4, 3 Monate und 1 Monat vor der Wahl. Die erste hält jeder daheim: Schürkamp im Ruhrgebiet, Dr. Stüven in Norddeutschland, Weidacher in Bayern. Danach geht es dorthin, wo die meisten unzufriedenen eigenen Leute wohnen (Einwohner mal Anteil der Gruppe mal fehlende Punkte bis 100). Jeder Bezirk kommt höchstens einmal dran. Die erste Station steht beim Antritt fest, jede weitere genau einen Monat vorher
- **Eine Rede kostet** im Bezirk 8 Punkte bei den eigenen Leuten und 4 bei den anderen, unter „Aufsicht des Staates“ die Hälfte, und drückt niemanden unter 35. Sie verklingt wie jeder Ärger
- **Fahr hin.** Warst du im Monat vor der Rede da, redet die Figur vor leeren Bänken. Fährst du im Monat der Rede hin, ist sie vergessen. Der Besuch selbst wirkt wie immer
- **Ihr Versprechen:** Beim Antritt sagt die Figur ein Gesetz zu, und zwar das, was ihre Partei im Parlament am liebsten hätte. Beschließt du es selbst auf genau dieser Stufe, kostet jede Rede ab dann nur noch die Hälfte. Der Antrag allein zählt nicht. Schaffst du das Gesetz wieder ab, zählen die Reden wieder ganz
- Reden und Vorwürfe zusammen kosten höchstens 6 Punkte im ganzen Land. Was darüber liegt, geht von allen Reden im gleichen Verhältnis ab, auch von den alten
- Sie zählen zur Zustimmung wie jeder andere Grund, also auch für den Umsturz. Wer ohnehin fast alles verloren hat, kann deshalb ein paar Monate früher stürzen als ohne Gegenseite
- **In der Zeitung** steht 15 Monate vor der Wahl das Gerücht, dass Kandidaten gesucht werden, dann der Antritt, in jedem Redemonat die Rede oder der leere Platz und nach deiner dritten Antwort das Radioduell. Das sind höchstens sieben Ausgaben und nie zwei im Monat. Eine achte kommt nur, wenn du ihr Versprechen in einem Monat ohne Rede und ohne Radioduell selbst beschließt. Einen Monat vor der Wahl geht die Nachprüfung vor, dann die Absage, dann die Rede. Die Rede selbst ist die Schlagzeile, auch auf dem Titelblatt, und in einer Wahlperiode kommt keine Schlagzeile zweimal. Liegt gerade eine Akte, eine Karte oder das Büro darüber, wartet das Titelblatt und kommt danach. Ein Besuch danach wird nicht noch einmal gedruckt. Nach deinem Sieg schreibt das Blatt ihrer Leute, wer verloren hat, unter Aufsicht das Flugblatt
- **Gemeldet** werden der Antritt, jeder erledigte Vorwurf mit den Punkten, die zurückkommen, was dein Besuch für die Rede heißt, das Radioduell einen Monat vorher und die Nachprüfung danach. Die nächste Rede und das Radioduell stehen in der Zeitleiste
- **Ruhe auf dem Tisch:** Im Monat des Antritts und 2 Monate vor der Wahl kommt kein neuer Leserbrief, und 2 Monate vor der Wahl wird keine gewöhnliche Akte fällig. Alles wartet einen Monat. Ernste Ereignisse kommen immer
- **Zu sehen** ist alles im Büro unter „Wahlkampf“: wer antritt, jeder Vorwurf mit Preis, Stand und dem Weg, ihn loszuwerden, die Reise mit Karte, dem Knopf zum Hinfahren und dem Preis der nächsten Rede und ihr Versprechen mit dem, was Übernehmen bringt. Oben steht die Rede dieses Monats, solange du sie noch vergessen machen kannst, darunter die danach. Geknickt schaut die Figur nur, wenn du ihr mindestens die Hälfte der Vorwürfe genommen hast, wenn sie das Radioduell verloren hat oder das Land in Not ist. Auf der Karte steht vor der größten Stadt des Bezirks im Monat vor der Rede ein Podest mit Schild, im Monat der Rede die Figur samt Zuhörern oder leeren Bänken. In der Not und bei Streik fehlen Fahnen und Hund
- **Antworten kannst du auf vier Arten:** den Vorwurf beheben, im Monat vor der Rede oder im Monat der Rede hinfahren, ihr Versprechen selbst beschließen oder ins Radio gehen. Was es bringt, steht vorher da. Wer nichts tut, zahlt, was in der Umfrage steht
- **Am Wahlabend** steht als eigene Zeile, was sie dich gekostet hat, aufklappbar nach Vorwürfen und Reden. Auch bei der Frage, was am teuersten war, zählt sie als ein Posten. Hast du verloren und hat sie mindestens so viel gekostet, wie gefehlt hat, steht auch das da
- **Gewinnst du,** gratuliert die Figur. Hattest du ihrer Partei vorher eine Zusage gebrochen, ist dieser Groll am selben Abend vergessen. Hast du im Radio dick aufgetragen, gibt es keinen Glückwunsch: Ihre Partei grollt dann mindestens 6 Monate, das sind −30 im Parlament wie nach einer gebrochenen Zusage. Ein längerer Groll bleibt
- **Verlierst du,** übernimmt sie das Amt, und der Wahlabend nennt das Gesetz aus ihrem Versprechen. Spielst du ohne Wahlen weiter, gilt es schon. Du kannst es sofort wieder ändern: Die Wartezeit für dieses Gesetz entfällt, ein laufender Antrag dazu auch. Hattest du es selbst beschlossen, bringt sie nichts mit. Nach einem Umsturz ändert sich nichts

### Radioduell

2 Monate vor der Wahl lädt der Landesrundfunk dich und die Figur ins Studio. Angekündigt wird das 3 Monate vorher. Die Werte stehen in `src/werte/gegner.ts` unter `studio`, die Sätze in `src/werte/gegnertexte.ts`. Gewürfelt wird nichts.

- **Einladung:** Sie liegt als Akte auf dem Tisch und gilt bis Monatsende. Darin steht, was zwei Runden bringen und kosten und wo die letzte Rede ausfällt. Solange sie offen vor dir liegt, steht die Uhr. Mit „Später“ läuft sie weiter. Von selbst geht sie vor allem auf, was mehr Zeit hat, auch wenn du gerade etwas anderes mit „Später“ weggelegt hast. Schickst du Elsbeth Wiegand oder antwortest du nicht, ändert sich nichts. Die Beraterin sagt dazu nur, welche Gruppe gerade am unzufriedensten ist
- **Drei Fragen.** Sie stehen fest, sobald du das Studio betrittst, und ebenso, ob du etwas vorzuweisen hast. Nach nichts wird zweimal gefragt

| Runde | Gefragt wird nach | Gibt es das nicht |
|---|---|---|
| 1 | dem ersten offenen Vorwurf, zu dem du etwas vorzuweisen hast, sonst dem ersten offenen | der Kleinigkeit, sonst einem erledigten Vorwurf |
| 2 | einem anderen offenen, zu dem du nichts vorzuweisen hast, sonst einem anderen offenen | dem, was der Regierung am besten gelungen ist |
| 3 | ihrem Versprechen, auch wenn du es selbst beschlossen hast | dem Gelungenen, der Kleinigkeit oder dem, was nach der Wahl kommt, je nachdem, was noch nicht dran war |

- **Vorzuweisen hast du etwas,** wenn der Vorwurf erledigt ist oder die Zahl dahinter höchstens noch halb so groß ist, und beim Gelungenen, wenn mehr Wohnhäuser stehen als am Anfang. Bei der Kleinigkeit, ihrem Versprechen und der Frage nach der Wahl gilt das immer, bis auf den nächsten Punkt. Nach einem verlorenen Krieg sind es die Verwundeten, sobald sie daheim sind, beim Zoll, dass niemand dafür gefallen ist
- **Nie steht vorher alles fest.** Hättest du zu allen drei Fragen einen Beleg, geht es zuletzt um das, was noch kommt, und das belegt niemand: um ihr Versprechen oder, wenn du es selbst beschlossen hast oder sie keines hat, um die Zeit nach der Wahl
- **Zahlen in den Fragen sind die von heute.** Ist ein Vorwurf erledigt, merkt es die Figur beim Vorlesen selbst

| Antwort | Runde | Sofort im ganzen Land | Später |
|---|---|---|---|
| Mit Beleg | für dich | ihre Leute +2, die Gruppe auf der anderen Seite −2 | nichts |
| Ausweichen, wenn der Beleg fehlt | für sie | die Gruppe auf der anderen Seite +2 | nichts |
| Zugeben | bleibt offen | ihre Leute +1, und der Vorwurf wirkt ab sofort nur noch halb | nichts |
| Dick auftragen | für dich | ihre Leute +3 | im Monat danach rechnet die Presse nach: ihre Leute −4. Nach einem Wahlsieg grollt dir ihre Partei 6 Monate, −30 im Parlament |

- Auf der anderen Seite stehen bei Schürkamp und Weidacher die Unternehmer, bei Dr. Stüven die Bauern. Unter „Aufsicht des Staates“ kommt deren Ärger gedämpft an, die Nachprüfung der Presse nie
- **Bei Hunger, Kälte, Krieg und Zoll wird nicht geflunkert.** Dort gibt es nur zwei Antworten, und niemand macht darüber Witze
- **Zwei Runden entscheiden.** Hast du zwei, hat dir das Land zugehört: sofort +2 bei allen drei Gruppen im ganzen Land. Hat die Figur zwei, sind es überall −2, unter Aufsicht −1. Sonst bleibt es offen. Nur wenn du gewinnst, fällt die Rede aus. Der Ausschlag kommt mit der Antwort, die es entscheidet, und steht vorher auf ihrer Karte. Bis zum Wahltag verklingt er auf rund +1,4 oder −1,6
- **Ausweichen oder zugeben?** Zugeben halbiert einen Vorwurf und verschenkt die Runde nicht. Ausweichen freut die andere Gruppe stärker, gibt aber die Runde ab. Ohne Vorwurf, etwa bei ihrem Versprechen, ist es deshalb meist die bessere Antwort, solange die Figur damit nicht auf zwei Runden kommt
- **Dick auftragen kostet bei ihren Leuten.** Für sich genommen bleiben dort am Wahltag je Antwort rund 1,8 Punkte Minus, beim Zugeben bleibt ein Plus. Auch das steht vorher auf der Karte, samt dem Bonus, wenn die Antwort das Duell entscheidet. Lohnen kann es sich nur dann: mit der zweiten Runde für dich, durch die +2 überall und die ausgefallene Rede. Dafür steht es in der Zeitung, und nach dem Sieg grollt ihre Partei
- Die Grenze 35 schützt nur vor Reden und Vorwürfen. Ein Beleg, ein verlorenes Duell und die Nachprüfung drücken auch darunter, und das kann einen Streik auslösen
- **Danach** zeigt das Studio die Stimmung im Land vorher und jetzt und alles, was sich bewegt hat. Am Wahlabend steht immer eine Zeile wie „Radioduell: 2 zu 0“ mit allem, was davon übrig ist, aufklappbar nach deinen Antworten, dem ganzen Land und der Nachprüfung. Auch bei der Frage, was am teuersten war, zählt es als ein Posten. Hast du dich vertreten lassen, steht statt der Zeile ein Satz da
- Solange das Studio offen ist, steht die Zeit. Gehst du zwischendurch hinaus, hält das Spiel an, und „Zurück ins Studio“ auf der Karte oder im Büro unter „Wahlkampf“ führt zur selben Frage
- Was du bis Monatsende nicht beantwortest, bleibt offen und kostet nichts. Speichern geht auch mitten im Duell
- **In der Zeitung** steht nach der dritten Antwort, wie es ausging, und in der Chronik als Wendepunkt. Am Wahlabend erklärt es die Kurve deiner Zustimmung trotzdem nie, denn einen Monat danach wird dein Wahlversprechen abgerechnet, und das wiegt viel mehr. Warst du vertreten, steht nichts darin. Bist du nicht fertig geworden, steht der Ausgang nicht darin, Absage und Nachprüfung kommen trotzdem. Hast du dick aufgetragen, steht einen Monat später da, was die Presse gefunden hat, und sonst, dass die letzte Rede ausfällt. Schon ab der Ankündigung steht das Radioduell im Kalender auf dem Schreibtisch
- Was das Radioduell bewegt, zählt nicht zu den höchstens 6 Punkten der Gegenseite und verklingt wie jeder andere Eindruck

### Wahltag

- Die erste Wahl ist im Juli 1952, nach 30 Monaten. Danach wird alle 48 Monate gewählt
- **Gewürfelt wird nicht.** Jeder Bezirk stimmt genau nach seiner Zustimmung ab, gewichtet nach Einwohnern. Die Umfrage nennt also das Ergebnis, das heute herauskäme
- **Nur wenn es knapp ist, zählt, wer hingeht.** Knapp heißt: Die Zustimmung im Land liegt weniger als 1 Punkt von 50 % entfernt. Von deinen Gegnern gehen 78 von 100 wählen. Von deinen Anhängern gehen mehr, wenn ihre Gruppe zufrieden ist, und weniger, wenn nicht: 0,6 je Punkt Stimmung über oder unter 50. Hunger und Kälte halten sie zu Hause, jedes für sich bis zu 24 von 100, zusammen bis zu 48. Weniger als 45 und mehr als 96 von 100 werden es nie. Mehr als 1 Punkt verschiebt das nicht, und in jedem Bezirk gleich viel. Dreht es das Ergebnis, steht der Grund in der Leiste oben und bei der Umfrage, und am Wahlabend steht es als eigene Zeile da
- **Ab 50 % hast du gewonnen.** 49,8 % sind verloren und werden nie als 50 angezeigt, auch 49,97 % nicht
- Ein Sieg hebt die Stimmung um 3 Punkte. Der Aufbaubund bekommt 34 Sitze bei 52 %, je Punkt mehr oder weniger 0,9 Sitze, mindestens 12 und höchstens 60
- Der Wahlabend zählt die Bezirke aus, nennt die Gründe mit Punkten, die Wendepunkte deiner Amtszeit und was am teuersten war. Neben jedem Wendepunkt steht die Zustimmung im Monat davor und zwei Monate danach, denn meist kam mehreres zusammen. Kam ein neuer Wunsch dazu, der bis zur Wahl offen blieb, steht er da, mit den 6 Monaten, in denen er immer mehr zählt, und nicht der Streik mittendrin
- **Nach einer Niederlage** beginnst du neu oder spielst ohne Wahlen weiter. Dann gibt es auch keinen Umsturz mehr. Es kostet 40 % der Kasse, alte Versprechen und Zusagen sind hinfällig, und die Stimmung liegt bei jeder Gruppe wieder mindestens bei 45. Das Gesetz der Gegenseite gilt dann (siehe oben)

### Umsturz

Liegt die Zustimmung 5 Monate in Folge unter 20 %, stürzt die Regierung. Ab dem ersten Monat warnt eine Meldung und zählt herunter.

## 19. Ereignisse, Presse und Leserbriefe

### Wie ein Ereignis reift

Ereignisse fallen nicht vom Himmel. Jedes hat Ursachen im Land und reift, solange sie da sind.

1. Jeden Monat wächst seine Reife um einen kleinen Grundwert und um die Ursachen aus der Tabelle. Eine Ursache zählt von 0 bis 1 mal ihrem Gewicht
2. **Reif ist es bei 130.** Fehlt eine nötige Ursache, verliert es 15 im Monat
3. Einen Monat vorher gibt es ein Anzeichen, bei Winterkohle und Missernte zwei Monate vorher. Verschwindet die Ursache in dieser Zeit, bleibt dir das Ereignis erspart
4. Dann liegt die Depesche auf dem Tisch, mit drei Antworten und ihren Folgen. Du hast 3 Monate Zeit. Ohne Antwort gilt die erste
5. Danach ruht dasselbe Ereignis 15 Monate. Alle anderen fallen auf 35 % ihrer Reife zurück, damit nicht Schlag auf Schlag folgt

Das erste Ereignis ist das Wiederaufbauprogramm, frühestens in Monat 3. Es hat mit 34 den höchsten Grundwert. In 40 Probepartien kam es immer in Monat 4 oder 5. Monat 0 ist der Januar 1950. **Danach liegen 2 bis 4 Monate zwischen zwei Ereignissen.** Ist nach 4 Monaten noch nichts reif, kommt das, was am weitesten ist. Nur 2 Monate vor der Wahl wartet es noch einen Monat (Abschnitt 18, Gegenkandidatur).

**Beispiel:** „Ein Winter ohne Kohle“ hat den Grundwert 2. Leere Kohlenkeller zählen bis zu 26, ein strenger Winter 14, zu wenig Strom 6. Fehlt die Kohle ganz und wird der Winter streng, wächst die Reife um 42 im Monat und ist nach gut drei Monaten voll. Wer rechtzeitig Kohle einlagert, bekommt es nie zu sehen.

| Ereignis | Wer schreibt | Wann | Was es reifen lässt, mit Gewicht |
|---|---|---|---|
| Europäisches Wiederaufbauprogramm | Frederik Lorentzen, Gesandter | ab Monat 3, einmal | Trümmer 10, Wohnungsnot 10, leere Kasse 15 |
| Die Bergleute fordern mehr Lohn | Kurt Matuschek | ab Monat 5 | Zechen 12, hohe Lohnsteuer 14, teures Brot 8, Ärger der Arbeiter 16 |
| Ein Zug auf dem Abstellgleis | Wilhelmine Kessenich | ab Monat 5 | Wohnungsnot 9, Trümmer 4 |
| Ein Winter ohne Kohle | Hugo Haldenbrock | November bis Februar | **knappe Kohle** 26, strenger Winter 14, wenig Strom 6 |
| Unglück unter Tage | Kurt Matuschek | ab Monat 8 | **Zechen** 7, viele Gruben 5 |
| Die Ernte fällt aus | Therese Aumüller | Juli bis September | **trockener Sommer** 34, **Höfe** 12 |
| Ein Bauherr will das Vorkaufsrecht | Eugen Dachtler | ab Monat 5 | **Trümmer** 12, leere Kasse 6, Werke 4 |
| Eine Brücke über den Rhein | Wilhelmine Kessenich | ab Monat 6, einmal | Aufbau 8, volle Kasse 8, Werke 5 |
| Eine Fabrik packt die Koffer | Eugen Dachtler | ab Monat 7 | hohe Gewinnsteuer 24, Ärger der Unternehmer 18, **Werke** 6 |
| Das Brot wird teurer | Wilhelmine Kessenich | ab Monat 5 | teures Brot 20, **knappe Nahrung** 18, Ärger der Arbeiter 6 |
| Geschäfte hinter dem Bahnhof | Otto Pfannkuch, Polizeirat | ab Monat 6 | **leere Läden** 14, knappe Nahrung 14, teures Brot 6 |
| Wer sitzt im Aufsichtsrat? | Hugo Haldenbrock | ab Monat 8 | **keine Mitbestimmung** 6, Werke 8, Zechen 3, Ärger der Arbeiter 8 |
| „So leben wir“ | Marlene Osterkamp | ab Monat 6 | schlechte Stimmung 14, Wohnungsnot 10, Trümmer 4 |
| Das Wasser steigt | Wilhelmine Kessenich | Februar bis April, Juli | **nasses Jahr** 34 |
| Messe in Hannover | Eugen Dachtler | April, Mai | **Werke** 12, Handel 5, gute Stimmung 6 |
| Das Endspiel | Kurt Matuschek | Mai bis Juli | Werke 5, gute Stimmung 10 |
| Wohnungen, aber welche? | Wilhelmine Kessenich | ab Monat 7 | **Wohnungsnot** 18, Trümmer 5 |
| Der Käfer mit den Streifen | Therese Aumüller | Mai bis August | **Höfe** 14, trockener Sommer 8 |
| Wer alles verlor und wer nichts | Dr. Agathe Lindholm, Ausgleichskommission | ab Monat 14, einmal | Wohnungsnot 8, volle Kasse 6, Ärger der Arbeiter 5 |
| Licht aus um acht | Hugo Haldenbrock | ab Monat 5 | **wenig Strom** 40, Werke 4 |
| Die Autobahn endet im Acker | Ludwig Hain, Straßenmeister | ab Monat 6, einmal | wenig Arbeit 8, Werke 5, volle Kasse 6, Aufbau 5 |
| Die Maschine, die allein wäscht | Gottlieb Häberle, Mechaniker | ab Monat 7, einmal | leere Läden 6, Werke 6, gute Stimmung 6, volle Kasse 4 |
| Ein See, wo ein Dorf steht | Therese Aumüller | ab Monat 8, einmal | wenig Strom 10, knappe Kohle 5, Höfe 4, Werke 5 |
| Gelber Nebel über der Stadt | Marlene Osterkamp | Oktober bis März | **Schlote ohne Filter** 16, wenig Strom 3 |

Fett heißt: Ohne diese Ursache reift es nicht. Wie stark die Ursachen zählen, steht in `src/werte/lage.ts` (`LAGESKALA`), alle Antworten und Folgen in `src/werte/ereignisse.ts`.

**Beispiel für Antworten**, das Wiederaufbauprogramm:
- **Dankend ablehnen:** Bauern +8, Arbeiter −4, Unternehmer −10
- **Nur Waren nehmen:** 8 Stahl, 20 Holz, 30 Nahrung, Unternehmer +2, Bauern −5. Dafür nach 6 Monaten 14 Monate lang 4 Geld Rate
- **Alles unterschreiben:** 150 Geld, 14 Stahl, 30 Nahrung, Arbeiter +4, Unternehmer +10, Bauern −6. Dafür nach 5 Monaten 24 Monate lang 9 Geld Rate, und später drückt billige Butter aus Übersee auf die Höfe

**Nachgeschichten:** Sieben Ereignisse kommen nur als Folge einer früheren Antwort: „Butter aus Übersee“, „Dienst nach Vorschrift“, „Noch immer in Baracken“, „Neue Fassaden, neue Mieten“, „Der Rhein klopft an die Holzbrücke“, „Die fehlenden zwölf Seiten“ und „Stille Felder“.

**Große Fragen:** Drei Akten kommen erst nach dem ersten Wahlsieg und reifen nicht, sondern folgen einem eigenen Plan (Abschnitt 26).

**Sechs Figuren kommen immer wieder:** Marlene Osterkamp (Reporterin), Hugo Haldenbrock (Zechendirektor), Therese Aumüller (Bäuerin), Eugen Dachtler (Bauherr und Fabrikant), Wilhelmine Kessenich (Bürgermeisterin) und Kurt Matuschek (Gewerkschafter). Sie merken sich fünf Erlebnisse mit dir und sprechen sie an. Wer Groll hegt, dessen Ereignisse reifen schneller, um 30 % je Punkt Groll. Alle Personen sind erfunden.

**Wetter:** Ob ein Jahr trocken oder nass ist und ob der Winter streng wird, steht mit dem Startwert fest.

### Presse und Chronik

- Jede größere Entscheidung wird zur Schlagzeile. Schichtblatt (Arbeiter), Feld und Stall (Bauern) und Handelsbote (Unternehmer) bewerten sie verschieden, dazu kommt der Landesrundfunk
- Spätestens alle 3 Monate steht in der Zeitung, was die Leute am meisten bewegt. Dasselbe Thema ruht dann 3 Lageberichte lang
- Unter Aufsicht des Staates verschwinden kritische Stimmen. Dafür taucht ein heimliches Flugblatt auf
- Zu Streit und Krieg gibt es eigene Ausgaben, jede höchstens einmal (Abschnitt 27). In dem Monat steht sonst kein Lagebericht in der Zeitung
- Über die Gegenkandidatur schreiben alle Blätter in eigenen Sätzen. Wird nicht gescherzt, gilt für alle drei Figuren dieselbe nüchterne Reihe, für jede der vier Reden ein eigener Satz
- 48 Ausgaben bleiben zum Nachlesen. Die Chronik behält höchstens 72 Einträge, Unwichtiges fällt zuerst weg, nach dem ersten Wahlsieg gilt die Reihenfolge aus Abschnitt 26. Jeder Streik ist ein Wendepunkt, auch bei den Bauern. Jeder Eintrag merkt sich seit V1.22 seinen Anlass, auch in Europa. Am Verlauf einer Partie dort ändert das nichts
- Das Büro vergleicht Januar 1950 mit heute in Zahlen
- Ein Klick auf ein Wohnhaus oder einen Betrieb zeigt einen Bürger mit Namen und Meinung. Er ergibt sich aus Startwert und Haus und bleibt immer derselbe. Seine Meinung nennt wahre Gründe

### Leserbriefe

Es gibt 13 Briefe. Der erste kommt frühestens in Monat 5, dann folgt alle 4 bis 7 Monate einer. Jeder hat zwei Antworten mit kleiner Wirkung im Bezirk des Absenders. Manche kosten 4 bis 12 Geld. Nach 3 Monaten verfällt ein Brief. Nicht zu antworten kostet nichts. Haus Huschhusch schreibt immer aus Nürnberg und nur, solange gescherzt werden darf. Auf manchen Plätzen kommt statt eines gewöhnlichen Briefs die Forderung eines Vereins.

### Vereine

Acht erfundene Vereine wachsen aus der Lage im Land, immer zwei sind sich spinnefeind. Sie nehmen nur vorhandene Plätze ein: einen Brief statt eines gewöhnlichen, eine Akte statt eines gewöhnlichen Ereignisses. Wer sie sind, wie groß und warum, steht im Büro unter Volk, ganz unten im Vereinsregister. Vereine gehören zu den Regeln, der Schalter „Satire“ blendet sie nicht aus.

| Verein | Stadt | Wächst durch (3 Punkte / 2 Punkte) | Eigene Akte | Mit dem Gegner zusammen |
|---|---|---|---|---|
| Die Kreisdenker | Essen | Ärger im Land / Trümmer | Die große Wanderung nach Bonn | Die Spirale |
| Bund für die gerade Linie | Köln | Trümmer / Aufbau | Ein zweiter Rhein | Die Spirale |
| Bund der künftigen Millionäre | München | Zuversicht / Werke | Alle sind Chef | Millionär, zu gleichen Teilen |
| Komitee Gleiche Teile | Bremen | leere Läden / Ärger der Arbeiter | Ein Krümel bleibt übrig | Millionär, zu gleichen Teilen |
| Die Freunde der Apothekerin | Stuttgart | Zuversicht / Frost | Hollerstett geht in die Politik | Ein Formfehler |
| Das Freiwillige Amt | Hannover | leere Kasse / Arbeitslose | Schon erledigt | Ein Formfehler |
| Automobilclub ohne Automobil | Nürnberg | Werke / Zuversicht | Der erste Ferienstau | Die Umgehungsstraße |
| Bürgerverein Woanders | Frankfurt | Aufbau / Schlote | Alles nach Woanders | Die Umgehungsstraße |

**Fahrplan der ersten Wahlperiode:**

| Monat | Was geschieht |
|---|---|
| 0 bis 5 | Im Register stehen zwei oder drei kleine Vereine, die in dieser Partie nicht als Anzeige erscheinen |
| 6 | Der erste Verein entsteht. Es gewinnt das Paar, das im Vergleich zu einer üblichen Partie am besten zur Lage passt. Der Startwert gibt jedem Paar bis zu 0,6 dazu, sonst käme fast immer dasselbe. Kündigt sich im selben Monat etwas Ernstes an, wird später gegründet |
| 12 | Sein Gegner entsteht |
| nächste zwei Briefplätze | Jeder schreibt dir einmal. Unter jeder Antwort steht, ob der Verein wächst oder schrumpft, und welche Akte droht |
| 18 bis 25 | Wer einen Marktplatz füllt, bekommt seine Akte. Füllen beide einen, kommt stattdessen das Bündnis. Bis Monat 22 wartet sie, falls noch ein Brief aussteht. Kostet deine Antwort danach einen Verein den Marktplatz, gibt es Entwarnung |
| 23 | War keiner groß genug, schläft das Paar ein |
| ab 27 | Ruhe bis zur Wahl. Eine angekündigte Akte, die bis dahin auf eine andere warten musste, fällt aus |

**Größe:** von −30 bis 100. Unter 25 ist er ein Stammtisch, unter 45 ein voller Saal, unter 60 eine Halle, ab 60 füllt er einen Marktplatz. Der erste beginnt bei 20, der Gegner bei 30.

**Zuwachs im Monat:** 2, dazu 2,5 bei üblicher Lage, höchstens das 1,6-Fache davon. Fehlt der Anlass ganz, sind es −3. Hat der Gegner mindestens 40, kommen 2 aus Protest dazu. Eine Antwort bringt +20 oder −50.

**Was daraus folgt:** Wer beide Briefe liegen lässt, bekommt fast immer das Bündnis. Wer einen Verein füttert und den anderen bremst, bekommt meist die eigene Akte des gefütterten. Wer beide bremst, hat meist Ruhe.

- **Wirkung:** Ein Brief bewegt höchstens 5 je Gruppe im Bezirk und kostet höchstens 12 Geld. Eine Akte bewegt höchstens 5 je Gruppe und kostet höchstens 20 Geld. Nach Wählern gewichtet bleibt jede Antwort unter 1 Punkt. Die erste Antwort kostet nie Geld und ärgert ein wenig, weil sie nach Ablauf der Frist gilt
- **In der Not** entsteht kein Verein, und Briefe und Akten warten. Nur was schon auf dem Tisch liegt, bleibt liegen. Ist die Akte in Monat 26 noch nicht angekündigt, fällt sie aus, ebenso wenn ihr Verein vorher unter 60 schrumpft. Vor ihr kommen Nachgeschichten der nächsten 4 Monate, eine laufende Schnapsidee und jedes ernste Ereignis, das reif ist und gerade kommen kann. Das gilt auch für alles, was erst dazukommt, während sie wartet
- **Nach einer gewonnenen Wahl** beginnt der Fahrplan neu, mit einem Paar, das noch nicht dran war. Weil bis zur nächsten Wahl 48 Monate vergehen, streckt sich alles: Der erste Verein entsteht nach 10 Monaten, ab Monat 44 ist Ruhe. Jeder Verein kommt höchstens einmal je Partie
- **Gemessen** mit 48 Startwerten bis zur ersten Wahl, der Beraterin gefolgt: Ohne Antwort auf Briefe steigt das Ergebnis im Mittel von 57,9 auf 58,2 %, mit der ersten Antwort von 57,8 auf 57,9 %, mit der letzten von 57,9 auf 58,1 %. Von etwa 5 Briefen bis zur Wahl schreiben Vereine 2, dafür fehlen so viele gewöhnliche. Von etwa 8 gewöhnlichen Akten fällt in jeder zweiten Partie eine weg. Einzeln eingesetzt bewegt jede Antwort auf eine Vereinsakte die Wahl um −0,4 bis +0,9 Punkte und jede Antwort auf einen Vereinsbrief um höchstens 0,4 (16 Startwerte)
- **Neben Schnapsideen gemessen** mit 16 Startwerten bis zur ersten Wahl, eine Idee je Halbjahr: 43 Nachspiele, genauso viele wie ohne Vereine, im Mittel nach 4,8 statt 4,7 Monaten. Die Vereinsakte kam in 13 von 16 Partien, ohne Schnapsideen in allen 16. In den übrigen 3 kam das letzte Nachspiel erst in Monat 24 oder 25. Danach war für die Akte keine Zeit mehr, und das Paar schlief ein
- **In der Presse** steht nach einer Vereinsakte die Schlagzeile deiner Antwort groß, und jedes der drei Blätter schreibt seinen eigenen Satz dazu
- **Im Spielstand** bleibt, welcher Verein wann und in welchem Bezirk seinen großen Tag hatte und was du geantwortet hast. Darauf bauen Umzüge und Spuren auf der Karte auf

### Satire am Rand

Anzeigen, Radiozeilen, Wahlplakate, Tafeln, Bekanntmachungen, Sätze der Staatssekretärin, Titel, Umzüge, Spuren und Fundstücke sind Verzierung. Nichts davon bewegt Geld, Stimmung oder Zufall. Der Schalter „Satire“ in den Einstellungen blendet sie aus, die Partie bleibt dieselbe.

- **Wann nicht gescherzt wird:** wenn mehr als 5 % hungern oder frieren, solange ein ernstes Ereignis oder der Lastenausgleich offen oder angekündigt ist, und 3 Monate nach der Antwort auf ein ernstes Ereignis. In der Not sagt das Radio nur, dass die Unterhaltung entfällt. Auch schon gedruckte Anzeigen und die Ausschnitte unter „Vermischtes“ verschwinden so lange
- **Anzeigen:** höchstens eine je Ausgabe, nie neben einer schlechten Nachricht, jede einmal je Partie. Was zur Lage passt, geht vor. „Aus aller Welt“ kommt höchstens alle 3 Monate, dann aber mit Vorrang. Keine Firma wirbt zwei Monate hintereinander. Zwei oder drei Vereinszeilen je Partie bleiben für das Vereinsregister aufgehoben
- **Radio:** Meldet der Landesrundfunk in diesem Monat etwas Schlechtes, einen Wendepunkt wie die Wahl, ein Gesetz oder eine Entscheidung, geht das vor. Sonst läuft die erste passende Zeile, jede einmal je Partie. Unter Zeilen ohne Anlass entscheidet der Startwert. Die Kurzwelle bringt höchstens alle 7 Monate einen Verein aus aller Welt. Ist keine Zeile übrig, kommt die Nachricht aus diesem oder dem letzten Monat, sonst Tanzmusik. Gemessen mit 16 Startwerten: etwa 11 Witze im Radio und 24 Anzeigen bis zur Wahl
- **Wahlplakate:** in den 6 Monaten vor der Wahl, immer alle vier Parteien zugleich
- **Bekanntmachungen:** ein Zettel je Halbjahr am Regierungssitz, die ersten zwei Jahre lang
- **Titel am Wahlabend:** höchstens zwei, ohne Vorteil und nie vorher angekündigt. Gezählt werden geräumte Trümmer, selbst beantwortete und liegen gelassene Akten, gebrochene Versprechen, ein Sieg unter 51 % und die Aufsicht über die Presse. Trifft nichts davon zu, verleiht der Verein einen Titel, dessen Akte in dieser Wahlperiode auf dem Tisch lag
- **Umzüge:** Solange die eigene Akte eines Vereins offen ist, steht er vor der Stadt seines Wortführers. Die Kreisdenker gehen im Kreis, der Automobilclub steht in der Schlange, alle anderen haben einen Stand. Es kommen höchstens 24 Leute, bei einfacher Grafik die Hälfte. Bei einem Bündnis, bei Streik irgendwo im Land und in der Not gibt es keinen, ebenso weniger als 8 Felder von Demonstranten entfernt
- **Spuren:** Hatte ein Verein seinen großen Tag, bleibt vor seiner Stadt etwas stehen, sobald die Akte beantwortet oder verfallen ist. Es ist bei jeder Antwort dasselbe und bleibt für immer. Ein Bündnis hinterlässt nichts
- **Fundstücke:** höchstens fünf zugleich. Zwei gibt es von Anfang an, eins ab Monat 4. Die übrigen hängen an der Wahl, am Ärger der Bauern, an einem Verein und an zwei erledigten Ereignissen
- **Platz und Klick:** Spuren und Fundstücke stehen auf freien Feldern im eigenen Land und sperren keins davon. Wird dort oder direkt davor gebaut, stehen sie danach woanders. Der Text kommt erst beim Klick und klebt dann im Album „Kuriositäten“. In der Not und beim Bauen schweigen sie. Was gefunden ist, weiß nur der Browser

Alt oder neu (Abschnitt 11) kommt wie ein Ereignis als Akte mit Absender, ist aber keines: Es reift nicht, verdrängt kein anderes, läuft nicht ab und hat nur zwei Antworten. In die Zeitung kommt es nicht, in die Chronik erst mit der Fertigstellung.

## 20. Weltmarkt und Nothilfe

Du handelst mit einem namenlosen Weltmarkt. Einkaufen kostet 125 % des Weltpreises, Verkaufen bringt 70 %. Die Preise in der Tabelle gelten, solange der Weltpreis beim üblichen Wert liegt.

| Ware | Vorrat am Start | Üblicher Preis | Einkauf | Verkauf | Höchstens im Monat |
|---|---|---|---|---|---|
| Holz | 34 | 1,20 | 1,50 | 0,84 | 12 |
| Stein | 14 | 1,20 | 1,50 | 0,84 | 12 |
| Kohle | 67 | 1,60 | 2,00 | 1,12 | 14 |
| Erz | 10 | 1,90 | 2,38 | 1,33 | 8 |
| Öl | 0 | 2,60 | 3,25 | 1,82 | 6 |
| Stahl | 6 | 4,00 | 5,00 | 2,80 | 6 |
| Getreide | 20 | 0,90 | 1,13 | 0,63 | 16 |
| Mehl | 10 | 1,10 | 1,38 | 0,77 | 12 |
| Vieh | 6 | 1,10 | 1,38 | 0,77 | 8 |
| Nahrung | 80 | 1,30 | 1,63 | 0,91 | 20 |
| Güter | 12 | 3,20 | 4,00 | 2,24 | 10 |

Nach dem ersten Wahlsieg liefert der Weltmarkt bis zu 30 Güter und 14 Stahl im Monat, mehr dazu in Kapitel 26. Reicht das Geld dann nicht für alles, geht bei Hunger die Nahrung vor und bei Kälte die Kohle. Was deshalb liegen bleibt, steht im Handelsblatt mit „Kasse war leer“.

- **Regel je Ware:** kaufen bis zu einer Menge oder verkaufen ab einer Menge, auf Wunsch mit Preisgrenze. Gehandelt wird am Monatsende
- **Preise:** Sie bewegen sich im Monat um 30 % auf ihr Ziel zu, dazu kommt ein Zufall von 2 %, damit die Kurve lebt. Er entscheidet nichts. Wer dauernd viel kauft oder verkauft, verschiebt den Preis gegen sich, höchstens um 25 %. Untergrenze ist die Hälfte, Obergrenze das 2,6-Fache des üblichen Preises
- **Jahreszeiten:** Kohle kostet von Oktober bis Januar 35 % mehr und von Mai bis Juli 12 % weniger. Getreide ist von August bis Oktober 22 % billiger und von April bis Juni 25 % teurer. Mehl folgt schwächer. Nahrung kostet von März bis Mai 15 % mehr, Holz und Stein von April bis Juli 15 und 12 %, Güter vor Weihnachten 15 %
- **Weltwirtschaft:** Sie schwankt langsam zwischen Flaute und Hochbetrieb, ein ganzer Umlauf dauert 36 bis 48 Monate. Wann sie wo steht, liegt mit dem Startwert fest, so wie das Wetter. Der Stand steht über den Preisen im Handelsblatt, darunter getrennt, was gerade einen Preis bewegt oder sich ankündigt
- **Weltlagen:** Eine Nachricht bewegt einen Weltpreis für 7 bis 10 Monate, zum Beispiel Öl auf das 1,7-Fache. Jede hat eine Ursache, die man vorher sieht: Hochbetrieb macht Stahl, Öl oder Erz teuer, Flaute macht Güter oder Öl billig, ein trockener Sommer macht Nahrung oder Holz teuer. Bleibt der Regen aus, steht das ab April im Handelsblatt. Die Ursache muss 3 Monate anhalten, die erste Weltlage beginnt frühestens in Monat 14, und nach jeder ist 9 Monate Ruhe. Trifft eine Ursache mehrere Waren, kommt zuerst, was am längsten nicht dran war, sonst die Ware, die gerade am stärksten gefragt ist (oder, wenn es billig wird, am stärksten angeboten). In Westdeutschland bist das du allein. Zwei Monate vorher stehen Anzeichen in den Meldungen, im Handel und in der Zeitleiste

**Nothilfe,** damit niemand feststeckt. Sie hat immer einen Absender:

| Lage am Monatsende | Hilfe | Von |
|---|---|---|
| weniger als 6 Holz | 4 Holz | Gemeindehilfe |
| weniger als 12 Geld | 10 Geld | Notgroschen |
| Hunger und leeres Lager | 14 Nahrung | Spende aus Übersee |

Jede Hilfe kostet 0,4 Punkte Vertrauen. Beim Notgroschen wächst das mit jedem Monat in Folge, bis zum Sechsfachen. Im Testlauf gibt es nur 1 Holz oder 1 Geld, dafür ohne Folgen.

## 21. Beraterin, Ampeln und Warnungen

**Elsbeth Wiegand** ist Staatssekretärin für Wiederaufbau. Sie schlägt vor, entscheiden musst du.

- Höchstens 3 Vorschläge liegen auf dem Tisch, nie zwei zum selben Problem. Dringendes steht oben
- Jeder Vorschlag bekommt Punkte: Nutzen geteilt durch die Wurzel des Aufwands. Ein Prozentpunkt Zustimmung im ganzen Land zählt 5
- Sie nennt den stärksten Grund für Ärger mit Zahl und sagt, welchem Staatsziel ein Rat hilft
- Ist der Strom rot, steht er bei ihr oben, außer etwas anderes eilt: „Der Strom fällt aus“, dazu, ob Kohle, Arbeiter oder ein Kraftwerk fehlen. Das gilt auch, wenn ein Minister dafür zuständig ist oder du die Wahl heute gewinnen würdest
- **Nie „Es läuft“, wenn oben etwas rot ist.** Dann nennt sie den dringendsten Grund und was hilft, auch beim Regler „Wenig“
- **Eine Niederlage sieht sie kommen.** Nach dem ersten Wahlsieg rechnet sie jeden Monat vor, was bis zur Wahl aus der Stimmung wird, höchstens ein Jahr voraus (`logik/wahlsorge.ts`). Dafür spielt sie die Monatsenden an einer Kopie nach den Regeln aus Abschnitt 7 durch: Jubel und Ärger verklingen, neue Gesetze werden normal, angekündigte Wünsche zählen mit, und ein offenes Versprechen kostet, was sein Bruch kostet. Gebaut und beraten wird in der Rechnung nicht mehr, deshalb liegt sie eher zu tief. Reicht es nicht für die Hälfte der Stimmen, sagt sie es ruhig in ihrer Karte und in der Wahlzeile der Zeitleiste, mit der Zahl für heute und der Zahl dann. Sie nennt den teuersten Posten und den einen Schritt, der am meisten hilft. Ein Fenster öffnet sich dafür nie. Ein gebrochenes oder wackelndes Wort und ein naher Umsturz gehen vor
- **Der eine Schritt ist oft ein Knopf:** Kann der zuständige Minister helfen und hat er gerade nichts zu tun, schickst du ihn mit einem Klick los („Brosig soll sich kümmern“). Ist er schon dran, steht das da. Drückt eine Steuer, bietet sie an, sie um eine Stufe zu senken, wenn die Kasse das bis zur Wahl trägt. Wollen die Leute samstags frei, führt ihr Knopf gleich zum Gesetz über die Arbeitszeit. Dabei steht, wie viele Stimmen heute fehlen und ob eine Rede oder eine Zusage sie bringt. Berät das Parlament schon, ist ihr Knopf diese Rede oder Zusage, und ruht das Gesetz nach einer Niederlage, redet sie zuerst über den teuersten Posten, an dem du etwas ändern kannst. Das Gesetz steht dann am Ende, mit dem Monat, ab dem es wieder geht. Kann vor der Wahl niemand mehr helfen, etwa weil Häuser nicht mehr fertig werden, rät sie aus demselben Grund zur teuersten Steuer, denn die wirkt noch im selben Monat. Ist niemand frei, nennt sie dazu etwas, das du selbst tun kannst und bezahlen könntest: immer, wenn es eilt (Hunger, Kälte, Strom, Umsturz oder eine verlorene Wahl in den nächsten 12 Monaten), und nach dem ersten Wahlsieg auch lange vorher, solange es heute oder in einem Jahr nicht reichen würde. Dasselbe gilt, wenn der Minister schon dran ist, es nach seiner eigenen Rechnung aber nicht schafft. Fehlt für den Schritt noch etwas, heißt es „Das kommt als Nächstes“, und dabei steht, was fehlt. Geht es um volle Läden oder bessere Häuser, kommt zuerst, was mehr in die Läden bringt. Zeigt ihr Knopf auf ein Gesetz, bleibt es bei diesem einen Schritt, bis es im Parlament liegt. In den letzten zwei Monaten vor der Wahl rät sie nicht mehr zum Bauen, denn ein Werk steht erst nach zwei. Geht gerade das Geld aus, nennt sie nur, was welches bringt oder spart
- **Zurück nach einer Niederlage:** Vor jeder Wahl entstehen zwei eigene Stände, einer ein Jahr und einer einen Monat davor. Fehlen am Wahlabend mindestens 4 Punkte, führt der Knopf zum früheren, denn das holt in einem Monat niemand auf
- Zu einem Gesetz rät sie nur, wenn die Mehrheit sicher ist. In den letzten 6 Monaten vor der Wahl rät sie nicht zu höheren Steuern oder neuen Gesetzen, ab 5 Monaten vorher zu Besuchen, also von der ersten Rede an. Wo die Gegenseite diesen oder nächsten Monat redet, zählt ein Besuch 1,6-fach
- Tritt jemand gegen dich an, erklärt sie es einmal. Danach zählt, was einen offenen Vorwurf erledigt, 1,5-fach und kommt mit auf den Tisch. Zu einem Zeugen schickt sie dich ab 6 Monaten vor der Wahl, sein Bezirk zählt 1,6-fach. Auch das Versprechen der Gegenseite selbst zu beschließen rät sie, wenn die Mehrheit sicher ist, das Geld reicht und noch vor der Wahl abgestimmt wird, also bis 4 Monate vorher. Jede Rede, die danach noch kommt, zählt dabei 0,3 Punkte. Nie handelt mehr als ein Rat von der Gegenseite, und das Hinfahren geht vor: Wartet eine Rede auf dich, bekommt das Beheben solange keinen Vorrang. Wirft sie dir eine Steuer vor, kommt genau diese Steuer zuerst dran
- Eine Handelsregel lässt sie 3 Monate in Ruhe, bevor sie zum Gegenteil rät. Zu Wahlversprechen rät sie nie
- Hast du etwas versprochen und noch nicht gehalten, erinnert sie daran, ab 3 Monaten vor der Abrechnung dringend. Geht es um Nahrung im Lager, warnt sie auch, wenn es nur knapp reicht, und rät rechtzeitig zum Einkauf von einem Zehntel mehr als nötig. Verkaufen lässt sie dann keine. Unter dem Versprechen im Büro steht, was da ist und was nötig ist. Zum Wortbruch rät sie nie
- Ob eine Stadt alt oder neu aufgebaut wird, sagt sie nicht. Wohnraum einer Innenstadt im Bau rechnet sie aber mit und sagt es dazu. Wird damit das Versprechen vom Wohnungsbau rechtzeitig wahr, drängt sie nicht mehr
- Gehen Nahrung oder Kohle aus, kommt alles, was dagegen hilft, vor den Rest
- „Zeig es mir“ führt zur Stelle, „So machen“ führt den Rat aus. „Hinfahren“ gibt es nur dort, wo gerade die Gegenseite redet. In den Einstellungen lässt sie sich abschalten

**Fünf Ampeln** stehen immer in der Kopfleiste. Ein Klick beantwortet „Warum?“ mit den Gründen und Zahlen.

| Ampel | Achtung | Schlecht |
|---|---|---|
| Geld | Kasse reicht noch höchstens 6 Monate | höchstens 2 Monate oder unter 15 Geld |
| Stimmung | unter 52 % | unter 47 % |
| Versorgung: Nahrung, ab Juli auch Winterkohle | reicht noch höchstens 4 Monate, oder es liegt Nahrung für weniger als zwei Wochen da | höchstens 1 Monat |
| Arbeit | ab 5 % ohne Arbeit, oder weniger als 90 % der Stellen besetzt | ab 12 % ohne Arbeit |
| Strom | weniger als 8 % Reserve | weniger als 90 % gedeckt |

Bei der Versorgung nennt die Kopfleiste den Vorrat, um den es geht. Reicht die Kohle nur knapp bis zum Frühling, steht das da.

Ampel, Meldungen, Handel und Beraterin rechnen mit derselben Vorschau. Sie schaut höchstens 24 Monate voraus. Die **Zeitleiste** unten zeigt heute und die nächsten 12 Monate mit allem, was fertig wird, abläuft oder entschieden werden muss, auch den Innenstädten im Bau.

**Einführung:** Acht Schritte führen durch die ersten 6 Monate: Trümmer, Nahrung, Wohnhaus, Handel, Stimmungskarte, Büro, Kohle und das erste Gesetz. Dazu erklärt das Spiel sechs Dinge einmal, wenn sie zum ersten Mal vorkommen: Gegenkandidatur, Depesche, Staatsziel, Wahlkampf, Streik und Winter. Jeder Schritt lässt sich überspringen, die ganze Einführung beenden.

## 22. Staatsziele

Ab Monat 2 stehen drei Ziele zur Wahl. Gezählt wird ab dem Tag, an dem du eines annimmst.

| Ziel | Was zu tun ist | Monate | Zustimmung |
|---|---|---|---|
| Steine weg, Straße frei | 12 Trümmerfelder räumen | 12 | +4 |
| Ein Schlüssel für jeden | Wohnraum für 70 Menschen mehr | 14 | +5 |
| Tapete statt Dachpappe | 8 Häuser mehr, die besser sind als Notwohnungen | 16 | +5 |
| Töpfe, Schuhe, Radios | 260 Güter herstellen | 12 | +4 |
| Licht bis unters Dach | 16 Strom mehr als am Anfang | 14 | +4 |
| Volle Speicher | 60 Nahrung mehr im Lager als am Anfang | 12 | +4 |
| Ein Kühlschrank in jeder Küche, erst nach dem ersten Wahlsieg | 400 Güter herstellen | 12 | +5 |
| Fliesen im Bad, erst nach dem ersten Wahlsieg | 6 Häuser mehr auf der besten Stufe | 18 | +5 |
| Jede Hand hat Arbeit, erst nach dem ersten Wahlsieg | 35 Stellen mehr | 16 | +5 |

- Ein verfehltes Ziel kostet 3 Punkte. Danach sind 3 Monate Pause
- Jedes Ziel endet spätestens einen Monat vor der Wahl. Angeboten wird nur, was bis dahin noch mindestens 60 % seiner Frist hat

## 23. Schnapsideen

Alles andere Lustige kommt mit der Post. Schnapsideen erlässt du selbst: Büro, Blatt „Schnapsideen“, nur in Westdeutschland. Zehn Ideen liegen in der Schublade, sechs lustige und vier verrückte. Werte und Texte stehen in `src/werte/schnapsideen.ts`, die Nachspiele in `src/werte/ereignisse.ts` vor den Vereinsakten.

- Die erste geht im April 1950, also ab Monat 3
- Es läuft immer nur eine. Sie ist vorbei, wenn ihr Nachspiel beantwortet ist. Danach ist 2 Monate Ruhe. Im Schnitt geht so etwa alle sechs Monate eine
- Jede Idee geht nur einmal je Partie
- Kosten, laufende Kosten, Stimmung, Tempo, Dauer und wann das Nachspiel frühestens kommt, stehen vorher auf der Karte. Was das Nachspiel ist, steht dort nicht
- Ein Nachspiel ist ein Ereignis wie jedes andere, mit drei Antworten, 3 Monaten Bedenkzeit und einem Anzeichen einen Monat vorher. Steht gerade ein anderes an, wartet es, bis wieder Platz ist
- Ohne Antwort gilt die erste. Sie kostet nie Geld oder Ware
- Der Name der Idee steht als Ursache in der Stimmung, dazu kommen eine Schlagzeile und ein Eintrag in der Chronik
- Bringen laufende Beschlüsse unterm Strich Geld, stehen sie im Haushalt bei den Einnahmen

| Idee | Sofort und laufend | Nachspiel |
|---|---|---|
| **Bierpreisbremse**, lustig | −8 Getreide, −5 Geld im Monat, 5 Monate lang, Arbeiter +6, Bauern −1, Unternehmer −7 | nach 5 Monaten |
| **Amtlicher Mittagsschlaf**, lustig | Tempo −4 %, 4 Monate, Arbeiter +5, Bauern +1, Unternehmer −7 | nach 4 Monaten |
| **Steuer auf schlechte Laune**, lustig | +7 Geld im Monat, 4 Monate lang, Arbeiter −2, Bauern −3, Unternehmer −1 | nach 4 Monaten |
| **Gartenzwerg-Offensive**, lustig | −34 Geld, −8 Stein, +7 Geld im Monat, 6 Monate lang, ab dem nächsten Monat, Arbeiter +1, Bauern −1, Unternehmer +2 | nach 5 Monaten |
| **Die Bratwurst wird Staatsgericht**, lustig | −20 Nahrung, −3 Vieh, Arbeiter +1, Bauern +2 | nach 4 Monaten |
| **Eine Kuh wird Ministerin**, lustig | −12 Geld, Arbeiter +1, Bauern +8, Unternehmer −8 | nach 4 Monaten |
| **Der Montag wird abgeschafft**, verrückt | Tempo −6 %, 4 Monate, Arbeiter +8, Bauern −2, Unternehmer −11 | nach 4 Monaten |
| **Auf zum Mond**, verrückt | −60 Geld, −8 Stahl, Arbeiter +3, Bauern −4, Unternehmer +1 | nach 5 Monaten |
| **Tunnel nach Australien**, verrückt | −40 Geld, −12 Holz, Arbeiter +5, Bauern −2, Unternehmer −4 | nach 5 Monaten |
| **Ministerium für schönes Wetter**, verrückt | −4 Geld im Monat, bis September, Arbeiter −1, Bauern +6, Unternehmer −3 | im September |

**Kein Würfel.** Zwei Nachspiele hängen von etwas ab, und das steht vorher auf der Karte:
- **Mond:** Gilt beim Start das Gesetz „neue Schulen für alle“, fliegt die Rakete wirklich. Sonst landet sie im Rhein. Es zählt der Tag des Starts, nicht der Tag der Unterschrift
- **Wetter:** Es zählt der Sommer des Jahres. Schön macht den Minister zum Helden, trocken zum Regenmacher, nass zum Sündenbock. Das Ministerium lässt sich nur von Januar bis Mai gründen und wird bis September bezahlt

| Nachspiel | Ohne Antwort gilt | Oder | Oder |
|---|---|---|---|
| Das Bier wird dünn | **„Wasser ist auch gesund“:** Arbeiter −6, Bauern −2, Unternehmer +3 | **Bierprüfer schicken:** −18 Geld, Arbeiter +3, Unternehmer −5 | **Draufzahlen:** −6 Geld im Monat, 5 Monate lang, Arbeiter +2 |
| Um drei schläft das Amt noch immer | **Schlafen lassen:** +10 Geld, Tempo −3 %, 3 Monate, Unternehmer −5 | **Fünfhundert Wecker kaufen:** −16 Geld, Arbeiter −1, Unternehmer +4 | **Schluss mit dem Schlaf:** Tempo +3 %, 3 Monate, Arbeiter −7, Unternehmer +6 |
| Das ganze Land grinst | **Weitergrinsen lassen:** Arbeiter −4, Bauern −4, Unternehmer −3 | **Die Steuer abschaffen:** −22 Geld, Arbeiter +2, Bauern +2, Unternehmer +1 | **Grinsen auch besteuern:** +7 Geld im Monat, 5 Monate lang, Arbeiter −6, Bauern −6, Unternehmer −4 |
| Ein Zwerg, höher als das Rathaus | **Stehen lassen:** Bauern −2, Unternehmer −4, dort Arbeiter +9, Bauern +7 | **Das Rathaus aufstocken:** −30 Geld, −6 Stein, dort Arbeiter +7, Bauern +5, Unternehmer +6 | **Den Zwerg abtragen:** +14 Stein, Arbeiter −1, dort Arbeiter −10, Bauern −8, Unternehmer −3 |
| Welcher Senf gehört dazu? | **Scharf:** Arbeiter +3, Bauern −6 | **Süß:** Arbeiter −4, Bauern +5 | **Beide, mit einer Kommission:** −20 Geld, Arbeiter +1, Bauern +2, Unternehmer −1 |
| Die Ministerin hat den Haushalt gefressen | **Dann gilt der alte:** Arbeiter −1, Bauern +2, Unternehmer −5 | **Neu schreiben, auf Pappe:** −18 Geld, Bauern +1, Unternehmer +3 | **Liesel zurück auf die Weide:** Arbeiter −1, Bauern −9, Unternehmer +8 |
| Der Dienstag ist der neue Montag | **Den Montag zurückholen:** Arbeiter −8, Unternehmer +6 | **Den Dienstag auch abschaffen:** Tempo −7 %, 4 Monate, Arbeiter +7, Bauern −2, Unternehmer −11 | **Den Sonntag verdoppeln:** −16 Nahrung, Tempo −4 %, 3 Monate, Arbeiter +4, Bauern +2, Unternehmer −5 |
| Die Rakete liegt im Rhein | **„Es war immer ein U-Boot“:** Arbeiter −3, Bauern −2, Unternehmer −5 | **Bergen und einschmelzen:** −10 Geld, +6 Stahl, Arbeiter −1, Bauern −1, Unternehmer −2 | **Ein Ausflugsziel daraus machen:** −22 Geld, +6 Geld im Monat, 6 Monate lang, Arbeiter +2, Unternehmer −3 |
| Start! Sie fliegt wirklich | **Ein freier Tag für alle:** Tempo −10 %, 1 Monat, Arbeiter +2, Bauern +1 | **Den Bauplan verkaufen:** +70 Geld, Arbeiter −3, Unternehmer +4 | **Gleich noch eine bauen:** −60 Geld, −8 Stahl, Arbeiter +3, Bauern +1, Unternehmer +3 |
| Durchbruch in Buxtehude | **Zuschütten und schweigen:** +10 Kohle, Arbeiter −6, Unternehmer +1 | **Die Kohle fördern:** −24 Geld, +45 Kohle, Arbeiter +1, Bauern −3 | **Umdrehen und weitergraben:** −30 Geld, −10 Holz, +10 Kohle, Arbeiter +5, Unternehmer −5 |
| Der Wetterminister ist ein Held | **Höflich danken:** Arbeiter +1, Bauern +2, Unternehmer −3 | **Einen Orden verleihen:** −18 Geld, Arbeiter +1, Bauern +4 | **Sonne ins Ausland verkaufen:** +34 Geld, Bauern −7, Unternehmer +3 |
| Der Wetterminister macht Regen | **Weitergießen lassen:** Arbeiter +1, Bauern −3, Unternehmer −3 | **Gießkannen für alle Höfe:** −24 Geld, Arbeiter −1, Bauern +6 | **Das Amt umbenennen:** +8 Geld, Bauern −6, Unternehmer +3 |
| Der Wetterminister ist schuld | **Dich vor ihn stellen:** Arbeiter −2, Bauern −6 | **Den Minister entlassen:** −16 Geld, Arbeiter +1, Bauern +2, Unternehmer −1 | **Schirme für alle:** −30 Geld, Arbeiter +2, Bauern +2, Unternehmer +1 |

„Dort“ ist der Bezirk der Stadt, in der der Zwerg steht. Es ist der Bezirk mit dem meisten freien Wohnraum, die Stadt steht mit dem Startwert fest.

**Auf der Karte** ist zu sehen, was du angestellt hast. Das ist nur Bild: Kein Feld ist belegt, kein Klick bleibt hängen, und wo du baust, weicht es aus.
- **Bierpreisbremse:** Solange sie läuft, steht bei Köln, München und Hamburg ein Festzelt auf einer freien Wiese
- **Auf zum Mond:** Bei Köln wächst neben einem Gerüst die Rakete. Kommt das Nachspiel, hebt sie ab, sobald der Startplatz frei im Bild liegt, spätestens nach 14 Sekunden freier Sicht. Der Flug dauert 8 bis 10 Sekunden, auch in der Pause. So lange wartet die Akte. „Den Start ansehen“ in der Akte fährt hin und zeigt ihn noch einmal
- **Im Rhein** schaut danach die Spitze heraus, bis du sie bergen lässt. Als Ausflugsziel bekommt sie ein Boot. Das leere Gerüst verschwindet 2 Monate nach dem Start. Wer nach dem Flug noch eine bestellt, sieht sie dort wachsen
- **Gartenzwerge:** Der große Zwerg steht vom Nachspiel an neben dem Rathaus, bis du ihn abtragen lässt. Ein aufgestocktes Rathaus ist wieder höher als er
- Wer im System wenig Bewegung eingestellt hat, sieht statt des Flugs 5 Sekunden lang ein stehendes Bild und dann das Ergebnis

**Gemessen** über die Schnittstelle, Punkte beim Ergebnis der ersten Wahl gegenüber derselben Spielweise ohne Schnapsideen. Alle folgen der Beraterin und antworten gemischt:

| Schnapsideen | Startwerte | Unterschied im Mittel |
|---|---|---|
| Zwei nützliche früh: Gartenzwerge und Kuh | 16 | +0,6 |
| Zwei nützliche mit Blick auf die Wahl: Bierpreisbremse im Oktober 1951, Montag oder Bratwurst kurz vor der Wahl | 16 | +1,5 und +1,8 |
| Die beste gefundene Reihenfolge: Gartenzwerge im Oktober 1951, das Rathaus aufstocken, Kuh kurz vor der Wahl | 16 | +2,0 |
| Fünf nützliche nacheinander | 16 | +0,7 |
| Fünf nacheinander, immer mit einer schlechten Antwort | 16 | −2,6 |
| Mond mit Schulgesetz ab November 1951, allein | 12 | +0,8 |
| Derselbe Mond und dazu Kuh, Montag oder Bratwurst | 12 | +1,4 bis +1,7 |

Beim Mond sind das Gesetz und die 8 Stahl vorgegeben, und gebaut wird nach derselben Liste wie ohne ihn. Zwischen einzelnen Startwerten schwankt der Unterschied meist um etwa 3 Punkte, einmal waren es 6, weil jedes Nachspiel den Platz eines anderen Ereignisses nimmt. Unter „Aufsicht des Staates“ zählt Ärger nur halb, dort bringen Bierpreisbremse und Kuh 2,3 statt 1,9 Punkte (6 Startwerte). Das Gesetz selbst kostet in derselben Messung 2 Punkte. Wer keine Schnapsidee nutzt, spielt Schritt für Schritt dieselbe Partie wie ohne sie.


## 24. Kabinett

Nur in Westdeutschland. Drei Stühle, neun Bewerber: Du stellst Minister ein, gibst ihnen Aufgaben und Richtlinien und bekommst nur noch die großen Fragen auf den Tisch. Zahlen, Personen und Aufgaben stehen in `src/werte/kabinett.ts`, Lebensläufe und Sprüche in `kabinetttexte.ts`. Ein leerer Stuhl heißt: Das machst du selbst. Wer nie jemanden einstellt, spielt Schritt für Schritt dieselbe Partie wie ohne Kabinett.

### Die Personen

| Amt | Wer | Können | Ehrgeiz | Werte | Lager | Bedingung |
|---|---|---|---|---|---|---|
| Wirtschaft und Aufbau | Cordula Vahrenkamp | 5 | 5 | Fortschritt, Ordnung | keines | 6 Monate lang wirfst du nichts um, was sie entschieden hat |
| | **Leopold Brosig** | 3 | 1 | Ordnung, Gleichheit | keines | Du nimmst ihm keine Aufgabe weg |
| | Franziska Rieblinger | 4 | 3 | Freiheit, Sparsamkeit | Unternehmer | Die Gewinnsteuer steigt nicht |
| Finanzen | Dr. Raimund Oelkers | 5 | 4 | Sparsamkeit, Fortschritt | keines | Immer mindestens 60 Geld in der Kasse, außer bei Hunger oder Kälte |
| | **Luise Klinkhammer** | 3 | 1 | Sparsamkeit, Ordnung | keines | Keine Schnapsideen |
| | Emmerich Hüsgen | 4 | 3 | Gleichheit, Fortschritt | Arbeiter | Die Volksrente in 12 Monaten |
| Inneres | Dr. Hedda Reuschling | 5 | 4 | Freiheit, Fortschritt | keines | Die Presse bleibt frei |
| | **Momme Lüttjohann** | 3 | 1 | Ordnung, Tradition | keines | Alle 6 Monate ein Besuch von dir |
| | Gudula Wershoven | 4 | 2 | Tradition, Gleichheit | Bauern | „Saatgut und Maschinen“ in 12 Monaten |

Fett ist, wen die Beraterin vorschlägt. Diese drei fangen mit 70 Treue an, alle anderen mit 60. Ordnung und Freiheit, Sparsamkeit und Gleichheit, Tradition und Fortschritt sind Gegensätze.

**Verborgene Eigenschaften** wirken vom ersten Tag an. Nach 6 Monaten im Amt kommen sie heraus, bei Finanzen nach 9, bei Inneres nach 12. So steht in jedem Lagebericht höchstens eine.

| Wer | Was dahintersteckt |
|---|---|
| Vahrenkamp | Jedes dritte Wohnhaus kommt nach Norddeutschland, solange dort jemand sucht |
| Brosig | Jedes vierte Vorhaben für eine Aufgabe geht daran vorbei |
| Rieblinger | Fabriken zählen bei ihr 1,2-fach. Kommt es heraus, kostet es bei den Arbeitern 3 Punkte |
| Oelkers | Vertrauliches steht schon unter 50 Treue in der Zeitung, bei anderen erst unter 35 |
| Klinkhammer | Legt bei mehr als 60 Geld in der Kasse 2 im Monat zurück, höchstens 40. Unter 15 oder wenn sie geht, liegt alles wieder in der Kasse |
| Hüsgen | Gibt für eine Akte nie mehr als 40 Geld aus, solange es eine andere Antwort gibt |
| Reuschling | Eine schlechte Umfrage kostet bei ihr keine Treue |
| Lüttjohann | Meldet Ärger im Lagebericht erst, wenn schon gestreikt wird oder der Streik im nächsten Monat kommt |
| Wershoven | Tritt Vitus Weidacher gegen dich an, kostet das einmal 10 Treue |

### Wie Minister arbeiten

- **Derselbe Befehl, derselbe Preis:** Minister bauen, räumen, handeln, ändern Steuern, stellen Anträge und fahren hinaus, genau wie du. Rabatte gibt es keine. Ein Wort geben, reden, Schnapsideen erlassen und die Presse anfassen dürfen sie nie
- **Wer was macht:** Verkaufen und Steuern gehören zu Finanzen, Gesetze und Besuche zu Inneres, alles andere zu Wirtschaft und Aufbau
- **Tempo:** Jede Woche kommt so viel Kraft dazu, wie jemand Können hat, höchstens bis 36. Ein Vorhaben kostet 30, eine Handelsregel nur 12, denn sie ist bloß ein Brief. Können 3 schafft also alle zweieinhalb Monate eines, Können 5 alle anderthalb. Nach dem ersten Wahlsieg sind es mit einer Aufgabe nur noch 20. Wer am ersten Tag dabei ist, fängt mit 30 an, wer später kommt, mit 0
- **Wochen:** Erste und dritte Woche Aufbau, zweite Finanzen, vierte Inneres. So denkt nie mehr als einer in einem Schritt
- **Was zuerst kommt:** Jeder liest vom Rat der Beraterin den Teil, der zu seinem Amt gehört. Dringendes geht vor, aber die Aufgabe liegt nie mehr als ein Vorhaben zurück. Nur Hunger und Kälte warten nicht. Reichen Nahrung oder Kohle keine 2 Monate mehr, geht zuerst der Einkauf im Ausland hinaus, und bei Hunger oder Kälte reichen dafür schon 12 Kraft. Das erste Vorhaben nach einem neuen Auftrag gehört immer der Aufgabe, danach jedes zweite, Briefe zählen dabei nicht mit. Sonst zählt der Nutzen. Werte und Lager ändern ihn um höchstens ein Viertel nach oben und ein Fünftel nach unten, bei Gesetzen zählt das Programm der eigenen Partei 1,3-fach und das Gegenteil halb. Fehlt für die Aufgabe ein Rat, sucht sich jemand die Arbeit selbst. Gibt es sonst nichts zu tun, geht es mit der Aufgabe weiter, auch wenn sie nicht an der Reihe ist
- **Rücklage:** Unter 25 Geld geht niemand, außer es drängt. Mit Klinkhammer sind es 50, mit Hüsgen 15, mit der Aufgabe „Leg etwas zurück“ so viel, wie gespart werden soll. Bei Oelkers sind es 60, solange du ihm nicht das Wort gebrochen hast, bei „Halt die Kasse sicher“ 40 und mit der Richtlinie 100. Auf diese drei kommen 20 obendrauf und dazu, was zuletzt im Monat gefehlt hat. Die ersten beiden gelten auch, wenn es drängt, nur nicht bei Hunger oder Kälte
- **Weitblick:** Finanzminister schauen je Punkt Können 2 Monate voraus, ob die Kasse reicht. Neue Gesetze und niedrigere Steuern gibt es nur, wenn danach noch 55 Geld im Monat übrig bleiben
- **Zugesagte Gesetze:** Wartet jemand am Tisch auf ein versprochenes Gesetz, bringt Inneres es mit „Mach du“ 5 Monate nach der Einstellung selbst ein, wenn du es bis dahin nicht getan hast. Vorher kommt kein anderes dazwischen, und niemand senkt von sich aus Steuern, denn das Land braucht das Geld dafür. Wer Inneres „Bring ein Gesetz durch“ aufträgt, bekommt zuerst das versprochene
- **Du kannst widersprechen:** Bringt jemand ein Gesetz ein, meldet er sich mit den Kosten. Zurückziehen geht, solange es beraten wird
- **Deine Hand geht vor:** Steuern und Handelsregeln, die du selbst gestellt hast, fasst 6 Monate lang niemand an, außer es drängt. Nach dem ersten Wahlsieg merken sie sich deine Steuersätze dauerhaft: Wer sie ändern will, fragt vorher, auch bei „Mach du“. Die Arbeit ruht deshalb nicht, und sagst du zwei Monate lang nichts, macht er es so. Das steht in seiner Frage dabei. Kurz davor prüft er noch einmal: Hast du inzwischen „Steuern bleiben, wie sie sind“ bestimmt oder im Land versprochen, sie nicht zu erhöhen, lässt er es. Weggeräumt werden nur Trümmer, nie ein Haus
- **Ohne Kraft oder Geld** bleibt ein Vorhaben liegen. Dann, und nur wenn es drängt, meldet sich die Beraterin wieder bei dir

**Drei Stufen je Stuhl:** „Mach du“ handelt ohne zu fragen. „Frag mich“ legt jedes Vorhaben erst vor. Ohne Antwort verfällt die Frage nach einem Monat, ein Nein gilt 6 Monate lang für dieselbe Sache, und beides kostet nur 8 Kraft und keine Treue. „Das mache ich selbst“ hält still.

**Richtlinien,** höchstens drei je Stuhl: Wohnraum hat Vorrang (jedes zweite Vorhaben) · Nichts über 60 Geld ohne dich · Steuern bleiben, wie sie sind · Immer 100 Geld in der Kasse · Kein Gesetz ohne dich · Keine Polizei gegen die eigenen Leute (gilt für alle, die Akten beantworten).

### Aufgaben

Eine je Minister. Geschafft hebt es die Stimmung im ganzen Land um 2,5 und bringt 6 Treue, bei Sparen, Ausfuhr, sicherer Kasse, Gesetz und Besuchen um 1. Was es bringt, steht auf jedem Knopf. Das zählt wie eine gute Antwort auch am Wahltag noch, im Monat bleiben 90 % davon. Verfehlt kostet nichts. Die nächste kannst du sofort geben und jede laufende direkt gegen eine andere tauschen. Dieselbe gibt es erst nach 12 Monaten wieder, „Hör den Leuten zu“ nach 6, „Gewinn sie zurück“ und „Kein Streik“ schon nach 3. Zurücknehmen kostet nichts, nur Brosig nimmt es übel. Jede Frist endet spätestens einen Monat vor der Wahl, und angeboten wird nur, was bis dahin noch 40 % seiner Frist hat. Gibt es gerade nichts, steht der Grund da: zu nah an der Wahl, oder es fehlt nichts.

**„Jetzt wichtig“** steht an den Aufgaben, die gegen das helfen, was gerade am meisten drückt, und sie stehen vorn: Hunger und leere Lager, eine schrumpfende Kasse, ein Streik, jeder Grund, der dich mindestens 1 Punkt Stimmung kostet, und ab 400 Geld in der Kasse niedrigere Steuern, wenn sie bis zur Wahl bezahlbar sind. Kommen nach dem ersten Wahlsieg weniger als 62 von 100 Wünschen in die Läden, gilt: erst die Läden, dann die Häuser (Abschnitt 26). „Ein Dach für alle“ steht dann hinten und sagt, warum, außer du hast Wohnungen versprochen. Kommt jemand nicht voran, steht auf der Karte, warum: kein Geld, eine offene Frage an dich, etwas Dringenderes oder „Ich selbst“.

| Aufgabe | Amt | Was zu tun ist | Monate |
|---|---|---|---|
| Räum die Trümmer weg | Aufbau | 8 Trümmerfelder räumen | 14 |
| Arbeit schaffen | Aufbau | Arbeit für 12 Menschen mehr | 14 |
| Ein Dach für alle | Aufbau | Wohnraum für 40 Menschen mehr. Gebaut werden Häuser und, bis die Läden die Hälfte der Güter haben, auch Werke, denn mit vollen Läden werden Häuser größer | 14 |
| Bessere Häuser | Aufbau | 8 Häuser mehr, die besser sind als Notwohnungen | 16 |
| Volle Schaufenster | Aufbau, nur bis zum ersten Wahlsieg | 180 Güter herstellen | 14 |
| Volle Läden | Aufbau, erst nach dem ersten Wahlsieg | 60 von 100 Wünschen im Laden, und das drei Monate lang | 14 |
| Licht für alle | Aufbau | 10 Strom mehr als heute | 14 |
| Volle Teller | Aufbau | 50 Nahrung mehr im Lager als heute | 14 |
| Warme Stuben | Aufbau, nur April bis Juli | 40 Kohle mehr im Lager als heute | 9 |
| Runter mit den Steuern | Finanzen | alle Sätze zusammen um 10 Punkte senken | 12 |
| Leg etwas zurück | Finanzen | 80 Geld mehr in der Kasse als heute. So lange sparen alle Ämter | 9 |
| Verkauf ins Ausland | Finanzen | 120 Geld mit Waren verdienen, die hier übrig sind | 12 |
| Halt die Kasse sicher | Finanzen | an jedem Monatsende mindestens 40 Geld in der Kasse | 9 |
| Bring ein Gesetz durch | Inneres | ein neues Gesetz, das den Leuten gefällt | 12 |
| Hör den Leuten zu | Inneres | in 3 verschiedenen Bezirken auftreten | 12 |
| Kein Streik | Inneres, nur wo es gärt | bis zum letzten Tag kein Streik im Bezirk | 12 |
| Gewinn sie zurück | Inneres | 5 Punkte mehr Zustimmung im Bezirk | 12 |

**Die Schätzung** steht vor dem Klick und rechnet mit dem, was da ist: wie viele Vorhaben es braucht, wie viele der Minister mit seiner Kraft schafft, was von selbst dazukommt und ob erst Stahl gekauft werden muss. Baustellen und Werke laufen erst an, deshalb rechnet sie bei Trümmern, besseren Häusern, Gütern, Strom und Nahrung mit mindestens 10 Monaten. Bei Strom und besseren Häusern kommen nach dem letzten Vorhaben noch 4 dazu, bis das Kraftwerk steht oder das Haus besser wird. Im ersten halben Jahr fehlen Holz und Stein, deshalb dauern Wohnungen dort 3 Monate länger. „Reicht“ heißt: in höchstens 80 % der Frist. „Wird knapp“: bis 140 %. Darüber steht „reicht nicht“ und dass du helfen musst. „Unsicher“ heißt: Die Zeit reicht, aber es hängt an Ernte, Preisen, Einnahmen oder Stimmung. „Teuer“: Danach reicht das Geld nicht bis zur Wahl. Volle Läden kosten viel. Braucht nebenher noch jemand Geld, rechnet die Schätzung bei besseren Häusern mit der Hälfte mehr Zeit und nennt ihn. So viel bringt ein Vorhaben nach den Messungen im Schnitt: 3 Trümmerfelder, 3 Stellen, 14 Plätze, 90 Güter, 10 Strom, 28 Nahrung, 40 Kohle, 5 Steuerpunkte, 40 Geld aus der Ausfuhr. Was du selbst baust, zählt mit.

- **Gewinn sie zurück:** Ein Besuch bringt die Punkte. Gerechnet wird also bis zum nächsten möglichen, und „reicht“ steht dort nie, weil Stimmung an vielem hängt
- **Volle Teller, Verkauf ins Ausland:** „Reicht“ steht auch hier nie, weil Ernte und Preise schwanken
- **Leg etwas zurück:** Im ersten halben Jahr reicht es, da wächst die Kasse immer. Danach heißt es höchstens „unsicher“ oder „wird knapp“. Gerechnet wird mit dem letzten Überschuss und 25 Geld im Monat dazu, weil alle Ämter so lange sparen. Winter, Gesetze und Akten zehren mit. Solange gespart wird, senkt niemand Steuern
- **Kein Streik** und **Halt die Kasse sicher** werden erst am letzten Tag abgerechnet
- Die Treue ändert die Schätzung nicht: Gelogen wird nicht

### Akten

Sobald sich eine Akte ankündigt, steht fest, wem sie gehört, also mindestens einen Monat vorher. Du kannst jede Akte an dich ziehen und jede abgeben, für die jemand da ist. Das kostet nichts und ändert keine Treue. Unter jeder Antwort steht vorher auch, wessen Treue sie hebt oder senkt. Minister antworten sofort, mit denselben Folgen wie du, und es steht mit Namen in Meldung, Chronik und Buch.

| Art | Beispiele | Wem sie gehört |
|---|---|---|
| Ernst oder für immer | Hochwasser, Schlagwetter, Lastenausgleich, Lohnstreit | Dir. Sind deine Plätze voll, entscheidet der Minister, und der Lagebericht sagt es zuerst |
| Eine Figur will es von dir hören | Brotpreis, Autobahn, Reportage, Mitbestimmung | Dir, wenn noch zwei Plätze frei sind und der Abstand stimmt, sonst dem Minister |
| Alltag und Vereine | Schwarzmarkt, Messe, Eisgang | Dem Minister |
| Schnapsideen | Nachspiele | Immer dir |

| Regler | Akten in 30 Monaten | Abstand | Figuren | Neue Minister |
|---|---|---|---|---|
| Wenig | höchstens 3 | 8 Monate | gehen an den Minister. Nach der Bedenkzeit gilt sein Rat | Mach du |
| Normal | höchstens 5 | 4 Monate | kommen zu dir | Mach du |
| Viel | jede | keiner | kommen zu dir | Frag mich |

Nach dem ersten Wahlsieg gilt eine andere Grenze, siehe Abschnitt 26.

- Ernstes wartet höchstens 3 Monate, um Abstand zu halten, und darf ihn dann unterschreiten
- Der Regler wirkt nur auf besetzte Stühle mit „Mach du“. Was du ohnehin selbst machst oder an dich ziehst, zählt nicht auf die Obergrenze. Nach einer verlorenen Wahl sind die Stühle kurz leer. Was in dieser Lücke angekündigt wird, zählt deshalb auch nicht, dann können es einmal 6 Akten in 30 Monaten sein
- Wer antwortet, rechnet wie der Rat zu einer Akte. Dazu kommen Punkte, wenn die Antwort zu den eigenen Werten passt: 8 bei Können 3, 5 bei 4, 2 bei 5. Sparsame nehmen Geld 1,6-fach, das eigene Lager zählt 1,2-fach. Ab Können 4 zählen auch Nachspiele

**Die Sitzung:** Einmal in jeder Wahlperiode sitzen alle am Tisch. Vor der ersten Wahl, frühestens in Monat 10 und spätestens in Monat 16, kommt der Lohnstreit im Ruhrgebiet an den Tisch, sobald zwei Stühle besetzt sind. Jeder vertritt eine Antwort, zuerst Inneres, dann Finanzen, dann Aufbau. Ist sie vergeben, nimmt er seine zweite, und sind beide vergeben, schließt er sich an. Folgst du jemandem, bringt das 3 Treue. Wer dreimal hintereinander verliert, verliert 4. Unter jeder Antwort steht vorher, wessen Treue sie bringt und kostet. Wer die Sitzung abgibt, hat sie hinter sich, der Lohnstreit kommt in dieser Wahlperiode nicht wieder. In der zweiten Amtszeit geht es stattdessen um den Aufschwung.

### Alt oder neu

Sitzt jemand am Aufbau, kommt statt einer Akte je Stadt eine einzige Grundsatzfrage: überall alt, überall neu, „Mach, wie du meinst“ oder „Frag mich bei jeder Stadt“. Sie kommt frühestens in Monat 3. Ohne Antwort wartet der Aufbau 3 Monate, dann gilt der eigene Stil: neu bei Fortschritt, sonst alt. Der Minister baut höchstens eine Stadt im Monat, zahlt wie du, lässt 40 Geld mehr als die Rücklage und 20 Stein liegen, und es kostet ihn keine Kraft. Einzelne Städte kannst du dir vorbehalten.

### Treue

| Grund | Treue |
|---|---|
| Aufgabe geschafft | +6 |
| Deine Antwort oder dein Gesetz passt zu den eigenen Werten | +4 |
| Du bist dem Rat in der Sitzung gefolgt | +3 |
| Deine Antwort oder dein Gesetz widerspricht den Werten, einmal im Monat | −6 |
| Bedingung gebrochen, einmal | −15 |
| Ab dem vierten Mal in 12 Monaten: Du wirfst um, was jemand in den letzten 6 Monaten entschieden hat | −4 |
| Drei Monate lang kein Geld für die Arbeit | −5 |
| Deine Zustimmung liegt unter 35 %, jeden Monat | −2 |
| Ohne Aufgabe, nur ab Ehrgeiz 4 | −4 nach 6 Monaten, −8 nach 12, −12 nach 18 |
| Dreimal hintereinander in der Sitzung verloren | −4 |

- Je Punkt Ehrgeiz über 3 wiegt jeder Verlust ein Zehntel mehr. Beim Porträt stehen die letzten sechs Gründe mit Monat und Zahl. Andere gibt es nicht
- **Unter 50** geht jedes fünfte Vorhaben an Aufgabe und Richtlinien vorbei ans eigene Lager, und es steht dabei. **Unter 35** steht höchstens alle 6 Monate Vertrauliches in der Zeitung, −2 Punkte. **Unter 20** wirft jemand hin, frühestens nach 3 Monaten, −3 Punkte
- **Entlassen** kostet 1 Punkt, in den ersten 6 Monaten 2, bei Ehrgeiz ab 4 noch einen mehr. Das steht vorher da. Wer geht, kommt vor der nächsten Wahl nicht wieder. Niemand rückt von selbst nach
- Nach einer verlorenen Wahl sind alle Stühle leer, und jeder darf sich wieder bewerben

### Lagebericht und Beraterin

- **Sprechblasen:** Über den drei Gesichtern steht höchstens eine. Es redet immer der Minister selbst, das Eiligste zuerst: Er fragt dich, er ist gegangen oder denkt ans Aufhören, etwas Abgemachtes läuft ab (ein Besuch in 2, ein Gesetz in 7 Monaten), das Geld fällt in 3 Monaten unter die Rücklage und reicht keine 7 mehr, er hat ein Gesetz eingebracht, dein Wort an das Land läuft in 5 Monaten ab, eine Aufgabe ist geschafft oder verfehlt, er wartet seit Monaten auf eine. Nach dem ersten Wahlsieg meldet er auch, wenn er eine Steuer erhöht, deinen Einkauf beendet oder eine teure Akte für dich beantwortet hat, und 2 Monate nach der Wahl, dass noch kein großes Werk gewählt ist. Der Knopf führt gleich dorthin, wo es zu lösen ist: zur Aufgabenwahl, zu den Gesetzen, zum Besuch oder an den Tisch. Was keine Frist hat, steht höchstens bis zum übernächsten Monat da. Danach wird daraus ein „!“ am Gesicht, und ein Klick holt es zurück. Im kleinen Fenster (unter 1260 Punkten Breite oder bis 760 Höhe) bleiben daneben der Blick auf die Wahl, die Überschrift der Beraterin und ihr Knopf stehen
- **Eine nach der anderen:** Akten, Blasen, Berichte, Zeitung, Post und Rat stehen in einer Schlange mit 6 Sekunden Abstand. Was eilt, geht vor. Solange du einen Minister ansiehst, warten gewöhnliche Akten. Solange eine Akte offen ist, schweigen die Minister. Eine Schlagzeile ist nach einem Monat alt und kommt nicht mehr
- **Wahlabend:** Er zählt die geschafften Aufgaben und nennt zum teuersten Ärger auch die Aufgabe, die dagegen hilft
- **Abgemacht:** Was du bei der Einstellung zugesagt hast und was du dem Land versprochen hast, steht mit Stand und Rest der Zeit auf der Karte des Ministers, der es halten kann
- **Lagebericht:** alle 3 Monate, nach dem ersten Wahlsieg alle 6, je Minister eine Zeile, das Schwerste oben. „Alles nachlesen“ schlägt am Tisch den ganzen Bericht auf. Ab 400 Geld in der Kasse sagt Finanzen, wofür du es ausgeben kannst. Der Bericht bleibt 20 Sekunden liegen, und solange der Zeiger darauf steht
- **Die Beraterin** legt dir nur noch vor, wofür kein Minister da ist, Dringendes, für das einem Kraft oder Geld fehlt, und alles, was dein Wort an das Land einlöst. Nach einem Staatsziel fragt niemand mehr, solange ein Stuhl besetzt ist, dafür gibt es die Aufgaben. Ein laufendes Ziel läuft weiter
- **Alte Spielstände** haben keine Minister und laufen weiter wie bisher. Mit der ersten Ernennung gilt „Normal“, und eine Meldung sagt es

### Gemessen

48 Startwerte in drei Reihen bis zur ersten Wahl nach 30 Monaten, alle über dieselben Befehle wie im Spiel. Der Spieler baut nicht selbst, außer wo es dasteht. Akten beantwortet er nach dem Rat des zuständigen Ministers. „Feste Reihenfolge“ heißt: beim Aufbau Trümmer, Nahrung, bessere Häuser und Güter, bei den Finanzen Steuern, Sparen, Ausfuhr und sichere Kasse, bei Inneres der Bezirk, dem es am schlechtesten geht, kein Streik, Besuche und Gesetz. „Die oberste“ nimmt immer die Aufgabe, die in der Auswahl vorn steht, meist also die mit „Jetzt wichtig“. Aufgetragen wird nur, was laut Schätzung nicht „reicht nicht“ oder „teuer“ ist.

| Spielweise, Regler „Normal“ | Gewonnen | Ergebnis im Mittel | Von bis |
|---|---|---|---|
| Nichts tun, kein Kabinett | 0 von 48 | 18,8 % | 15 bis 24 % |
| Vorschlag der Beraterin einstellen, sonst gar nichts, auch keine Akte beantworten | 2 von 48 | 44,4 % | 35 bis 51 % |
| Dazu Akten beantworten und den Städten „Mach, wie du meinst“, keine Aufgaben | 16 von 48 | 49,0 % | 43 bis 57 % |
| **Dazu Aufgaben in fester Reihenfolge** | 30 von 48 | 50,8 % | 43 bis 59 % |
| **Dazu immer die oberste Aufgabe** | 29 von 48 | 51,0 % | 42 bis 61 % |
| Feste Reihenfolge und im Monat ein Rat der Beraterin selbst ausgeführt | 47 von 48 | 67,4 % | 49 bis 78 % |
| Vahrenkamp, Oelkers, Reuschling ohne Aufgaben, Städte alt | 25 von 48 | 50,3 % | 39 bis 60 % |
| Dieselben drei mit Aufgaben in fester Reihenfolge, Städte alt | 40 von 48 | 56,8 % | 44 bis 71 % |
| Dieselben, immer die oberste Aufgabe | 39 von 48 | 54,8 % | 45 bis 69 % |
| Dieselben, feste Reihenfolge, „Mach, wie du meinst“, also neu | 30 von 48 | 51,2 % | 40 bis 63 % |
| Rieblinger, Hüsgen, Wershoven ohne Aufgaben | 37 von 48 | 53,6 % | 47 bis 62 % |
| Dieselben, immer die oberste Aufgabe | 44 von 48 | 55,9 % | 47 bis 67 % |
| Dieselben, feste Reihenfolge, ihre beiden Gesetze früh selbst eingebracht | 31 von 48 | 51,8 % | 44 bis 63 % |

| Regler, sonst wie „feste Reihenfolge“ | Gewonnen | Im Mittel | Akten bei dir |
|---|---|---|---|
| Wenig, Grundsatzfrage zu den Städten nicht beantwortet | 35 von 48 | 53,4 % | 2,5, höchstens 3 |
| Normal | 30 von 48 | 50,8 % | 4,4, höchstens 5 |
| Viel, jede Frage der Minister bejaht, Innenstädte nie beantwortet | 30 von 48 | 50,7 % | 9,5, höchstens 11 |

Aufgaben bringen mit dem Vorschlag der Beraterin also rund 2 Punkte, mit den Fähigen 4 bis 6. Bei den dreien mit den versprochenen Gesetzen sind es 2, wenn man nimmt, was oben steht. Wer dort nach fester Reihenfolge aufträgt und die teuren Gesetze gleich zu Beginn selbst einbringt, steht 2 Punkte schlechter da als ohne Aufgaben. Das liegt am Geld, das dann für den Aufbau fehlt. Ganz ohne Kabinett sind es in einer Partie ohne Zutun 8 Akten. In allen Reihen mit Kabinett gab es genau eine Sitzung. Nur sie, selten auch ein Hochwasser oder der Brotpreis, kommt manchmal früher als vier Monate nach der letzten Akte. Je Partie gelingen 7 bis 9 Aufgaben und 1 bis 3 nicht, und niemand geht. Bekommen die drei Ehrgeizigen nie eine Aufgabe, gibt es in 48 Partien 37 Rücktritte.

**Wort halten:** Mit Wershoven und Hüsgen kommen beide versprochenen Gesetze in 16 von 16 Partien rechtzeitig, auch wenn du nichts tust. Die Zusage an Oelkers brach in 30 Monaten in 4 von 24 Partien, weil ein teurer Monat die Kasse unter 60 drückte.

**Hunger:** In 36 Partien mit dem Vorschlag der Beraterin gab es in 1080 Monaten einen mit Hunger. Vorher waren es dreizehn, bei 250 bis 700 Geld in der Kasse, weil vor dem Einkauf immer noch ein Hof gebaut wurde.

**Wie oft klappt etwas auf?** Im Browser gezählt, 12 Monate bei Tempo 4 mit „Normal“ und dem Vorschlag der Beraterin: je 11 Einblendungen in zwei Läufen, das Ziel waren höchstens 14. Vor dem Kabinett waren es rund 35. Die Schlange lässt zwischen zwei Nachrichten 6 Sekunden. Schneller kommt nur, was man selbst auslöst, etwa der nächste Schritt der Einführung oder die Sitzung nach „An den Tisch“. In der zweiten Amtszeit sind es 3 bis 7 im Jahr (Abschnitt 26)

**Stimmt die Schätzung?** Jede Aufgabe einzeln vergeben, 3 Kabinette, 5 Zeitpunkte, je 8 Startwerte, zusammen 1601 Aufgaben ohne Hilfe des Spielers. Bei „reicht“ klappten 682 von 697 (98 %), bei „knapp“ 614 von 836 (73 %), bei „reicht nicht“ 19 von 68 (28 %). „Knapp“ ist dabei weit gefasst: beim Bezirk und bei den Steuern klappt es fast immer, bei Strom, Gütern und dem Zurücklegen nur in vier von zehn Fällen

**Was offen ist:**
- „Überall neu“ kostet mit dem fähigen Kabinett 6 Punkte. Wer Vahrenkamp holt und „Mach, wie du meinst“ sagt, bekommt genau das
- Wohnhäuser baut von selbst fast niemand, weil anderes mehr bringt. Die Zahl der Wohnungssuchenden steigt deshalb bis zur Wahl. Wer es anders will, gibt „Ein Dach für alle“ oder die Richtlinie „Wohnraum hat Vorrang“ oder baut selbst
- Selbst anpacken geht schneller als jeder Minister, denn du hast keine Kraft, die ausgeht. Das ist gewollt: Eine Aufgabe soll dir Arbeit abnehmen, und was du dazu beiträgst, zählt mit
- Die Marke „Jetzt wichtig“ richtet sich nach dem, was am meisten Stimmen kostet, nicht danach, wie viel eine Aufgabe davon wegnimmt. Mit den Fähigen ist die feste Reihenfolge deshalb noch 2 Punkte besser als die oberste Aufgabe
- Bei „Viel“ hat niemand die Fragen zu den Innenstädten beantwortet. Mit Antworten dürfte die Reihe besser aussehen, gemessen ist es nicht
- Rechenzeit: Über alle Schritte sind es mit Kabinett 0,15 ms statt 0,07 ms ohne, das 2,2-Fache. Das Ziel „höchstens doppelt“ ist damit knapp verfehlt. Der größte Teil kommt vom Nachdenken. Der längste einzelne Schritt dauert 15 bis 24 ms, viermal im Monat denkt jemand nach
- Alle Spielweisen sind Automaten. Ob es sich nach Regieren anfühlt und ob die Aufgaben verstanden werden, zeigt erst eine Probe mit Menschen
## 25. Stadtschlacht

Ein einzelnes Gefecht um Wien, direkt aus dem Menü und ganz für sich: Es ändert nichts an einer laufenden Partie. Eine Seite greift von Norden an, die andere hält die Stadt jenseits des Flusses. Es ist ein Manöver ohne echte Heere und Länder. Du kannst beide Seiten spielen. Eine zweite Stadt, Dreiwasser, gehört zum Feldzug (weiter unten und in Abschnitt 27). Zahlen stehen in `src/werte/schlacht.ts`, die Städte in `schlachtstadt.ts`, die Texte in `schlachttexte.ts`, die Regeln in `src/logik/schlacht/`.

**Ziel und Ende.** Ein Gefecht dauert höchstens 8 Minuten.
- Der Angreifer gewinnt sofort, wenn das Zielviertel ganz ihm gehört, in Wien die Altstadt, oder wenn er nach 8 Minuten ihr Besitzer ist. Sonst gewinnt der Verteidiger
- Hat eine Seite nur noch ein Drittel ihrer Infanterie, verliert sie sofort. Ein Balken über deinen Verbänden zeigt, wie viel noch da ist, mit einer Marke bei einem Drittel. Bei der Hälfte warnt der Funk
- In der letzten Minute sagt der Funk, worauf es ankommt
- Dazu kommen Aufgeben und der freie Abzug (siehe Wendepunkt)

**Truppen.** Angreifer: viermal Infanterie, ein Panzerverband, eine Artillerie. Verteidiger: viermal Infanterie und drei Barrikaden. Jeder Verband hat Stärke 0 bis 100 und Moral 0 bis 100.

| Art | Angriff | Abwehr | Felder je Sekunde | Reichweite | Leute je Punkt Stärke |
|---|---|---|---|---|---|
| Infanterie | 4 | 6 | 0,6 | 6 | 6 |
| Panzer | 9 (in engen Straßen die Hälfte) | 5 | 0,85 | 7 | 2 |
| Artillerie | 7 | 2 | 0,45 | 5 bis 22 | 2 |

**Befehle.** Vorrücken, halten, umgehen (Bogen um bekannte Gegner, ohne zu schießen), unterstützen (nur Artillerie) und zurück. Vor jedem Befehl zeigt die Vorschau Weg, Zeit und Deckung. Geht etwas nicht, steht der Grund dabei, auch wenn nur einer der Gewählten nicht mitkann.
- **Vorrücken:** Wer ankommt und einen Gegner in 5 Feldern nicht im Blick hat, geht weiter bis zu einem Platz mit Sicht. Zwei Verbände stehen nie auf demselben Fleck, und wer dicht hinter eigenen Leuten hergeht, wird langsamer
- **Zurück** heißt nach hinten: in ein Haus, das kein bekannter Gegner sieht, nie weiter weg vom eigenen Rand. Der eigene Boden darf dafür 20 Felder Umweg kosten. Tiefer geht es nur, wenn dort eigener Boden ist und sonst nichts bleibt
- **Aussicht:** Zielst du auf einen bekannten Gegner, steht im Pfeil, ob der Sturm wohl gelingt, eng wird oder scheitert, und was hilft. Gerechnet wird eigene Kraft durch geschätzte Kraft im Umkreis von 6 Feldern, ab 1,9 gut, unter 1,4 schlecht. Wer gerade beschossen wird, zählt nur drei Viertel. Es zählt nur, was deine Seite weiß
- **Nach Plan:** Im Gefecht sagt eine Zeile den nächsten Schritt aus der Besprechung, und ein Knopf (Taste P) führt ihn aus. Der Schritt wartet, bis der Trupp beisammen ist, 6 Sekunden niemand getroffen wurde und die Artillerie 40 Sekunden auf den nächsten Ort geschossen hat (`NACHPLAN`). Solange jemand dorthin stürmt, wo die Granaten fallen, schießt die Artillerie weiter dorthin. Wen du anders einsetzt, den lässt der Plan in Ruhe

„General übernimmt“ gibt alles ab. Wem du danach selbst einen Befehl gibst, der folgt dir, bis der General wieder übernimmt.

**Sicht.** Du siehst nur, was deine Leute sehen: 11 Felder weit, jemanden in Deckung nur 4 Felder. Wer schießt, verrät sich 3 Sekunden lang. Alte Stellungen bleiben 60 Sekunden blass stehen. Der gegnerische General weiß und darf nicht mehr als du. Eine Ausnahme gilt für beide Seiten: Gehören dem Gegner 15 % eines Viertels, melden es die Anwohner dem Besitzer, auch wenn dort niemand von ihm steht. „Gegner in Sicht“ kommt je Viertel höchstens alle 90 Sekunden.

**Schießen.** Verlust je Sekunde = 0,6 × eigene Kraft ÷ Kraft des Ziels × eigene Stärke, mit 20 % Streuung. Kraft = Angriff oder Abwehr × Ort × Moral.
- Abwehr zählt, wer im eigenen Viertel seit 3 Sekunden steht. Im Haus, im Schutt oder hinter einer Barrikade kommt der Wert des Viertels dazu: Vorstadt 1,1, Bahnhof 1,2, Industrie 1,4, Altstadt 1,5. Im fremden Viertel bringt ein Haus nur 0,15
- Bis 3 Felder volle Wirkung, an der Grenze der Reichweite die Hälfte. Im Gehen 0,6. Auf der Brücke 0,7 und keine Deckung. Dicht gedrängt kostet es ein Viertel mehr

**Artillerie.** 6 Sekunden Aufbau, dann alle 5 Sekunden drei Granaten. Sieht jemand das Ziel, streuen sie 1,6 Felder, sonst 3. Näher als 3,5 Felder an eigene Leute schießt sie nicht. Beschuss nimmt einer Stellung 7 Sekunden lang bis zu 0,5 von ihrem Wert. Darum gilt: erst beschießen, dann stürmen.

**Schaden.** Jedes Haus hat seinen eigenen Schaden: ab 50 beschädigt, ab 100 Ruine. Dom, Kirchen und Palast bleiben stehen. Der Schutt eines Hauses fällt auf eine Straße daneben und sperrt sie für Panzer und Geschütze. Nie gesperrt werden die Zufahrt zur Brücke, die wichtigen Plätze und der letzte Weg. Opfer unter den Bewohnern werden gezählt und am Ende ernst genannt.

**Barrikaden.** In Wien höchstens drei an sieben markierten Stellen, in Dreiwasser zwei an sechs. Sie geben 0,2 Deckung nach vorn und halten auf, bis Infanterie sie in 10 Sekunden geräumt hat oder zwei Granaten sie treffen.

**Moral.** Alle beginnen mit 50, der Verteidiger auf eigenem Boden mit 80. Jeder Punkt Verlust kostet 0,5. Ein gewonnenes Viertel bringt 4 und kostet den anderen 4, die Altstadt mit dem Funkturm 7. Nach 8 Sekunden Ruhe steigt sie wieder bis 50. Unter 30 weicht ein Verband von selbst, unter 20 läuft er davon, und wer dann eingekesselt ist, ergibt sich.

**Viertel.** Nur Infanterie nimmt ein Viertel, je Seite zählen höchstens drei Verbände. Es wechselt bei 60 %.

**Wendepunkt.** Einer je Gefecht, immer aus der Lage:
- **Sprengung:** Sind Angreifer drüben und andere kommen noch nach, darf der Verteidiger die Brücke sprengen. Alle sehen die Kabel 9 Sekunden vorher. Lässt er sie stehen, kann noch der Zug oder der Abzug kommen. Sind die meisten Angreifer schon drüben, geht ihr Plan ohne Brücke weiter und führt nie zurück ans eigene Ufer, sonst gilt der Weg außen herum
- **Zug:** Gehört der Bahnhof nach 60 % der Zeit noch dem Verteidiger, kommt ein Verband mit Stärke 80. Gehört er ihm nicht mehr, verlieren seine Leute 5 Moral
- **Freier Abzug:** Ist der Verteidiger mürbe und in Bedrängnis, darf der Angreifer ihm den Abzug anbieten. Nimmt er an, endet es ohne weiteren Kampf

Eine Frage an dich hält das Gefecht an. Führt der General, antwortet er nach 3 Sekunden selbst. Nur mit der Brücke zögert er nicht.

**Der General** denkt alle 2 Sekunden, für beide Seiten gleich. Der Angreifer wählt mit dem Startwert Brücke, außen herum oder Zange, der Verteidiger Riegel, Altstadt oder vorn. Führst du den Angriff, schlägt er immer außen herum vor: über Hafen, Werk und Bahnhof in die Altstadt. Er sammelt, lässt beschießen und stürmt dann mit allen zugleich, zieht Müde heraus, wechselt nach 30 Sekunden unter Granaten das Haus, bleibt eine Weile bei seinen Entscheidungen und geht nach 60 % der Zeit geradewegs auf die Altstadt. Führt er für dich, sagt er in einer Zeile an, was er vorhat, und die Kamera folgt den Kämpfen. Im Bericht steht dann, dass er geführt hat.

**Auswertung.** Das Gefecht führt Buch, was Stellung, Barrikaden, Artillerie, Überzahl, Brücke, Verstärkung, Moral und Gefangene gebracht haben. Genannt werden die zwei Gründe, die am weitesten vom durchschnittlichen Gefecht abweichen (`UEBLICH`), und nur solche, die auch stimmen: Wer in der Altstadt war, kam nicht zu spät, und wer lange schießen ließ, hat die Artillerie nicht vergessen. „Ausgefallen“ umfasst alle Verluste, gefeiert wird nichts.

**Dreiwasser** ist die zweite Stadt, erfunden und mit denselben Regeln. Die Namen für Zielviertel, Ort in der Mitte und Zug kommen aus den Daten der Stadt, kein Satz und keine Regel geht mehr von Wien aus. Ein Bach läuft aus einem Weiher in den Fluss, in der Spitze dazwischen liegt das Ziel, die Unterstadt mit dem Zollamt.

| Viertel | Wert | Was dort ist |
|---|---|---|
| Wiesengrund | 1,1 | Hier beginnt der Angreifer |
| Speicherviertel | 1,35 | Der kurze Weg hinein, enge Gassen |
| Unterstadt | 1,3 | Zollamt und Ziel |
| Bahnviertel | 1,4 | Bahnhof und Depot jenseits des Bachs |

- **Anders als in Wien** steht kein Wasser im Weg. Der kurze Weg führt durch die Speicher, der lange über das Bahnviertel und dann von der Seite über die Brücke. Über dieselbe Brücke hängt der Verteidiger an seinem Bahnhof. Sprengt er sie, schneidet er sich selbst ab
- **Pläne des Angreifers:** Durch die Speicher (schlägt der General vor), Über den Bahnhof, Von zwei Seiten. Der Verteidiger wählt Riegel mit Reserve, Unterstadt halten oder Den Bahnhof sichern
- **Jede Besetzung geht.** Wer ohne festen Platz kommt, nimmt den nächsten freien seiner Waffe. Mit weniger als drei Verbänden Infanterie teilt sich niemand. Ohne Artillerie redet der Plan nicht von ihr, und ist die Stadt abgeschnitten, kommt kein Zug

**Bild von Dreiwasser.** Eine deutsche Kleinstadt auf dem Land, kein kleines Wien: Häuser mit steilen Dächern, gut die Hälfte davon Fachwerk, eine Kirche mit Zwiebelturm auf fünf Häusern des Plans, das Zollamt mit Uhrtürmchen und offener Schranke, Bahnhof, Depot, Kornhäuser und eine Steinbrücke. Die Ufer sind Böschungen und fließen, obwohl der Plan nur ganze Felder kennt (`uferlinie.ts`). Rundherum liegen Hügel mit Wald, darunter eine Wanderkarte. Das Schild am Zollamt zeigt drei Wellen und ist erfunden wie alles andere. Beschreibung in `STADTBILDER`, Feld `land`. Das Bild von Wien ist Punkt für Punkt dasselbe geblieben. Gemessen an je drei Gefechten, alle 20 Sekunden ein Bild von oben, zeichnet Dreiwasser auf „Einfach“ höchstens 41 Mal und 130 000 Dreiecke, auf „Mittel“ 42 und 168 000, auf „Schön“ 55 und 192 000. Wien braucht auf dieselbe Weise 43 und 162 000, 43 und 193 000, 61 und 214 000.

**Gemessen in Wien** mit den Skripten in `tests/schlachthilfen.ts` an frischen Startwerten, die beim Einstellen nicht benutzt wurden. Prozent sind Siege des Angreifers. Zuerst jeder Angriffsplan gegen jeden Verteidigungsplan, je Paar 100 Gefechte:

| Wer führt | Plan des Angreifers | gegen Riegel | gegen Altstadt | gegen Vorn | im Mittel |
|---|---|---|---|---|---|
| General gegen General | Über die Brücke | 57 % | 41 % | 46 % | 48 % |
| | Außen herum | 32 % | 45 % | 19 % | 32 % |
| | In die Zange | 56 % | 52 % | 33 % | 47 % |
| Nur der Knopf „Nach Plan“, rund 12 Klicks, gegen den General | Über die Brücke | 51 % | 45 % | 54 % | 50 % |
| | Außen herum | 58 % | 54 % | 22 % | 45 % |
| | In die Zange | 54 % | 46 % | 67 % | 56 % |

General gegen General gewinnt der Angreifer also 42 %, mit dem Knopf 50 %. Kein Plan ist immer der beste: Außen herum ist gegen Riegel und Altstadt am besten und scheitert gegen „Vorn abfangen“ meist, dort hilft die Zange.

**Verteidigen** gegen den General, je 900 Gefechte. „Führt“ heißt: Er schaut alle 4 Sekunden hin, gibt je Gefecht rund 23 Befehle und tut nur Naheliegendes. Wer wankt, geht zurück, wer unter Granaten sitzt, wechselt das Haus, wer frei ist, hilft.

| Der Verteidiger | hält mit Riegel | mit Altstadt | mit Vorn | im Mittel |
|---|---|---|---|---|
| wählt einen Plan und schaut zu | 29 % | 33 % | 30 % | 31 % |
| führt | 61 % | 76 % | 81 % | 73 % |

**Einzelne Spielweisen,** je 200 Gefechte. „Mit Skript“ heißt: Es führt jede Sekunde nach, rund hundertmal je Gefecht.

| Angreifer | Verteidiger | Siege | Dauer im Mittel |
|---|---|---|---|
| Außen herum mit rund 12 einzelnen Befehlen | General | 62 % | 6:31 |
| Außen herum mit Skript: gemeinsam, erst beschießen, dann stürmen | General | 60 % | 6:45 |
| Über die Brücke mit 7 Befehlen und kurzem Beschuss | General | 0 % | 4:23 |
| Über die Brücke mit Skript und kurzem Beschuss | General | 3 % | 5:36 |
| Frontal über die Brücke ohne Artillerie | General | 0 % | 2:09 |
| Außen herum ohne Artillerie und ohne Sammeln | General | 7 % | 5:47 |
| Fünf Minuten beschießen, dann frontal | General | 0 % | 7:59 |
| General | Alle in der Altstadt | 41 % | 6:41 |
| General | Alle zwischen Industrie und Tor | 66 % | 6:30 |
| Außen herum mit Skript | Alle in der Altstadt | 100 % | 5:33 |
| Außen herum mit Skript | Alle zwischen Industrie und Tor | 23 % | 7:03 |
| Über die Brücke mit Skript | Alle zwischen Industrie und Tor | 100 % | 6:05 |
| Über die Brücke mit Skript | Alle in der Altstadt | 15 % | 7:05 |

- **Verluste in gewonnenen Gefechten:** Der General verliert 220 Punkte Stärke von 600, der gute Plan mit Skript 200
- **Verhalten des Generals je Gefecht und Seite:** Es läuft höchstens 1-mal jemand weit weg und wieder zurück, 0,7-mal ändert einer in 20 Sekunden viermal sein Ziel, 0,8-mal sieht einer 40 Sekunden lang zu, während nebenan gekämpft wird, 0,1-mal stürmt einer allein gegen mehrere
- **Schilder:** Bei 1280 mal 720 decken sich nie zwei Schilder zu mehr als einem Viertel, gemessen in jedem Bild ganzer Gefechte. Vorher war das in 8 bis 20 % der Zeit so. Ein Schild sucht sich vier- bis achtmal je Minute einen neuen Platz und gleitet dorthin
- **Rechenzeit:** 0,1 bis 0,2 Tausendstelsekunden je Schritt
- **Bild:** Je Bild zeichnet das Gefecht auf „Einfach“ höchstens 43 Mal und 162 000 Dreiecke, auf „Mittel“ 43 und 192 000, auf „Schön“ 61 und 211 000. Eine Partie braucht rund 60, 120 und 120 Mal und 310 000, 575 000 und 610 000 Dreiecke. Ein Bild ist im Gefecht auf jeder Stufe schneller fertig. Gemessen ohne Grafikkarte, auf einer echten fehlt die Probe noch
- **Start und Ende:** Nach zehnmal Starten und Verlassen ist die Partie dahinter Zeichen für Zeichen dieselbe, und nach dreißigmal wächst der Speicher nicht mehr

**Gemessen in Dreiwasser,** sechs gegen vier wie in Wien, frische Startwerte ab 2900000, je Paar 100 Gefechte:

| Wer führt | Plan des Angreifers | gegen Riegel | gegen Unterstadt | gegen Bahnhof | im Mittel |
|---|---|---|---|---|---|
| General gegen General | Durch die Speicher | 30 % | 60 % | 26 % | 39 % |
| | Über den Bahnhof | 100 % | 12 % | 42 % | 51 % |
| | Von zwei Seiten | 41 % | 91 % | 60 % | 64 % |
| Nur der Knopf „Nach Plan“ gegen den General | Durch die Speicher | 85 % | 55 % | 43 % | 61 % |
| | Über den Bahnhof | 95 % | 0 % | 83 % | 59 % |
| | Von zwei Seiten | 84 % | 39 % | 19 % | 47 % |

Zusammen gewinnt der Angreifer General gegen General 51 %, mit dem Knopf 56 %. Kein Plan ist gegen jeden der beste. Je 100 Gefechte gegen den General:

| Angreifer | Siege | Dauer im Mittel |
|---|---|---|
| Durch die Speicher mit rund 9 Befehlen | 53 % | 5:20 |
| Durch die Speicher mit Skript, rund 77 Befehle | 65 % | 4:49 |
| Über den Bahnhof mit Skript, rund 68 Befehle | 90 % | 4:46 |
| Frontal ohne Artillerie | 6 % | 3:37 |
| Durch die Speicher ohne Artillerie und ohne Sammeln | 0 % | 3:58 |
| Fünf Minuten beschießen, dann frontal | 18 und 32 % in zwei Sätzen | 7:41 |

- **Verteidigen:** Wer einen Plan wählt und zuschaut, hält in 41 %, wer führt, in 85 % (je 306 Gefechte)
- **Zwei Schwächen:** Der Umweg über den Bahnhof ist für einen, der ständig nachführt, auch gegen den General fast immer richtig. Und wer lange beschießt und dann von allen Seiten zugleich losläuft, kommt gegen den Riegel jedes zweite Mal durch

`tests/schlachtwerte.test.ts` hält diese Werte für beide Städte in Grenzen fest.

## 26. Zweite Amtszeit

Nach der ersten gewonnenen Wahl beginnt etwas Neues: ein großes Werk, das sichtbar wächst, und Leute, die mehr wollen als vorher. Bis zum Wahltag ändert sich nichts, die Partie verläuft Schritt für Schritt wie ohne diesen Abschnitt. Das gilt nur in Westdeutschland, nur für den Spieler und nur, solange gewählt wird. Zahlen in `src/werte/amtszeit.ts`.

### Antritt

- Am Wahlabend wird vereidigt: Das Geschichtsbuch zeigt erst das Urteil über die alte Amtszeit und schlägt dann eine neue Seite auf, links das Kabinett und was die Leute wollen, rechts drei große Werke. Wer nicht gleich wählen will, macht es später über die Zeitleiste. Links unten steht beim ersten Mal auch, dass du jetzt eine eigene Armee aufstellen kannst und wo. Eine Frage ist das nicht. Der Knopf im Haushalt steht sofort da, und der Termin „Die Westmächte fragen“ in der Zeitleiste, sobald er weniger als zwölf Monate entfernt ist, also nach fünf Monaten. Gibt es für kein großes Werk einen Platz, fehlt die Seite, und es bleiben Haushalt und Zeitleiste
- **3 Monate Ruhe:** So lange kommt keine neue Akte
- **Nach dem Baubeginn** hält die Schlange der Einblendungen 30 Sekunden still. Nur Dringendes kommt durch
- **Älterer Spielstand** nach einem Sieg: Der Antritt wird beim nächsten Monatswechsel nachgeholt. Wünsche und Gewöhnung zählen erst ab diesem Tag
- **Nach einer Abwahl** im freien Spiel ist die Amtszeit vorbei. Ein Rohbau bleibt stehen, ein fertiges Werk behält seinen Vorteil

### Das große Werk

Eines je Amtszeit, höchstens drei in einer Partie, und erst wieder nach dem nächsten Sieg. 40 Monatsraten, 5 Stufen zu je 8 Monaten. Die nächste Wahl ist nach 48 Monaten, wer in den ersten acht beginnt, wird vorher fertig.

| | Autobahn | Fernsehturm | Messe |
|---|---|---|---|
| Ort, sonst | Hannover bis Frankfurt | Stuttgart, Frankfurt | Hannover, Frankfurt |
| Felder | keine, sie läuft neben der alten Straße | 1 | 2×2 |
| Geld im Monat | 9 | 7 | 8 |
| Stein und Stahl zu Beginn jeder Stufe | 8 und 3 | 5 und 4 | 6 und 4 |
| Solange gebaut wird | Bauern −2, Unternehmer +1 | nichts | Bauern −1, Unternehmer +2 |
| Vorteil, wenn es steht | Betriebe 5 % schneller | Arbeiter +2, Bauern +2, Unternehmer +1 | 10 Geld im Monat |

- **Bezahlt** wird nur, wenn danach noch 20 Geld in der Kasse sind. Sonst steht der Kran still, und es geht weiter, sobald Geld da ist. Fehlendes Material kauft der Bau zum Preis des Weltmarkts dazu
- **Material sehen:** Im Buch steht auf jeder Karte, was eine Stufe braucht, und darunter, was im Lager liegt. Am Bauplatz steht, welche Stufe wann was braucht, was davon fehlt und was der Kauf heute kosten würde
- **Auskunft am Bauplatz:** Ein Klick auf Baustelle, Fahrbahn oder das fertige Werk zeigt Stufe, Grund für einen Stillstand, Vorteil, Ausgaben und Termin. Dort lässt sich der Bau anhalten und wieder aufnehmen. Beides kostet nichts
- **Rat:** Empfohlen wird das günstigste Werk, aber nur, wenn das Geld dafür da ist. Reicht es für keines, steht am günstigsten, was es kostet, wie viel fehlt und in welchem Monat es reicht, wenn es so weitergeht wie zuletzt
- **Halber Vorteil** nach drei Stufen, der ganze am Ende
- **Beifall:** je Stufe 1,5 Punkte bei allen, für das fertige Werk 5. Beides klingt ab. Anhalten und Weiterbauen bringt nichts
- **Stolz:** Steht das Werk, sind alle Gruppen bis zum nächsten Wahltag um 4 Punkte zufriedener. Auf der Karte steht er getrennt vom dauernden Vorteil, am fertigen Werk mit dem Monat, in dem er endet. Wer in den ersten acht Monaten beginnt, nimmt das in die Wahl mit. Steht der Kran zu lange still, kommt es zu spät
- **Einweihung:** Du sprichst selbst (2 Punkte im Bezirk), der Minister für Wirtschaft (seine Treue) oder die Baustelle (Arbeiter im Bezirk +3). Ohne Antwort nach 2 Monaten die Baustelle. Die Karte dazu kommt einmal von selbst, hält die Zeit nicht an und liegt danach am Bauwerk und in der Zeitleiste bereit. Escape legt sie weg wie „Später“. Nach dem Schnitt fährt die Kamera so weit zurück, dass das ganze Werk zu sehen ist, und 18 Sekunden lang legt sich keine Akte darüber, bei jedem Tempo. Auf der Karte wird in jedem Fall gefeiert, und erst danach rollen auf der Autobahn die ersten Wagen. **Im Krieg und einen Monat danach ruht die Einweihung:** kein Band, keine Glocken, keine Karte. Das Werk ist fertig und bringt, was es bringt, die Blätter melden es nüchtern, jedes in eigenen Worten. Die zwei Monate zählen erst, wenn wieder gefeiert werden darf
- **Platz:** höchstens 8 Felder vom Stadtkern, im selben Bezirk, nicht auf Bodenschätzen oder Wegen. Wald wird gerodet. Danach baut dort niemand mehr, auch kein Minister. Gibt es keinen Platz, fehlt nur dieses eine Werk
- **Regler „Wenig“:** Hast du nach 6 Monaten nichts gewählt, beginnt der Minister für Wirtschaft mit dem günstigsten

### Was die Leute wollen

Jeder Wunsch ist eine Ursache der Stimmung mit Namen. Er zählt erst einige Monate nach dem ersten Sieg und wächst dann in 6 Monaten auf seine volle Höhe. Wer das Soll erreicht, verliert nichts. Wer bei Läden und Bädern mehr schafft, gewinnt noch etwas dazu, höchstens ein Viertel, wenn gar nichts mehr fehlt.

| Wunsch | Ab Monat nach dem Sieg | Soll | Nichts erreicht bei | Punkte Arbeiter, Bauern, Unternehmer |
|---|---|---|---|---|
| Volle Läden | 6 | 60 von 100 Wünschen im Laden | 10 von 100 | 31, 13, 21 |
| Ein Bad in der Wohnung | 14 | 75 von 100 Häusern besser als Notwohnungen | 15 von 100 | 4, 2,4, 0 |
| Samstags frei | 22 | 40 Stunden in der Woche | 54 Stunden, bei 48 zwei Drittel | 40, 10, 0 |

Ein neues Gesetz zur Arbeitszeit wirkt auch hier über 6 Monate. Einen Monat vor der Wahl bringt es höchstens ein Sechstel.

Der **Wunschzettel** liegt im Büro oben auf dem Blatt Volk: je Wunsch ein Balken mit einem Strich beim Soll, die Zahl von heute, was hilft und, wenn der passende Minister es übernehmen kann, ein Knopf dafür mit seiner Schätzung. Hat er schon eine Aufgabe, steht dabei, welche er liegen lässt und ob das ein Versprechen bricht. Geht es gerade nicht, bleibt der Knopf stehen und nennt den Grund. Ist ein Wunsch offen, steht dabei, wie viele Punkte er heute kostet und wie viele, wenn er voll zählt. Die Zahl von heute steht auch auf der Karte der passenden Aufgabe. Den Wunsch nach freien Samstagen kann er nur anstoßen: Er bringt ein Gesetz ein, das den Leuten gefällt, das muss nicht die Arbeitszeit sein. Der sichere Weg führt über das Blatt Gesetze.

### Aufgaben nach dem Sieg

- **Volle Läden** löst „Volle Schaufenster“ ab. Gemessen wird, was bei den Leuten ankommt, nicht, was die Werke herstellen. Der Minister baut entlang der Kette, also Fabrik, Stahlwerk oder Erzmine, je nachdem, was gerade fehlt
- **Einkauf:** Der Weltmarkt liefert dir jetzt bis zu 30 Güter und 14 Stahl im Monat statt 10 und 6. Mit dieser Aufgabe kaufen die Minister dort groß ein und lassen 50 Geld in der Kasse. Ohne sie bleiben sie sparsam. Die Beraterin rät dir dazu, solange weniger als 62 von 100 Wünschen im Laden liegen und mehr als 90 Geld da sind
- **Eingespielt:** Wer nach dem ersten Wahlsieg eine Aufgabe hat, braucht für jedes Vorhaben 20 Kraft statt 30 und schafft damit die Hälfte mehr. Ohne Aufgabe bleibt es bei 30
- **Eine volle Kasse macht Tempo:** Ab 150 Geld geht jedes Vorhaben in die Aufgabe, nicht nur jedes zweite. „Ein Dach für alle“ baut dann nur noch Häuser
- **Freie Samstage bleiben:** Nach dem ersten Wahlsieg rät niemand mehr zu längerer Arbeitszeit, und kein Minister bringt ein solches Gesetz ein
- **Letzte Gelegenheit:** Ist in zwei Monaten nichts mehr bis zur Wahl zu schaffen, steht das unter den Aufgaben
- **Noch einmal:** „Volle Läden“ und „Ein Dach für alle“ gibt es schon nach 3 Monaten wieder. Auf dem Knopf steht, ab wann

### Die großen Fragen

Drei Fragen kommen in dieser Partie genau einmal, immer nach dem ersten Wahlsieg und immer zu dir. Welche zuerst kommt, folgt aus der Lage.

| Frage | Wer schreibt | Passt, wenn | Gewicht |
|---|---|---|---|
| Wer soll das alles bauen? (Zuzug) | Elfriede Kammholz, Leiterin des Arbeitsamts | mindestens 0,85 Stellen je Arbeitskraft | 3 |
| Eine eigene Armee? | Vertretung der Westmächte | höchstens 0,75 Stellen je Arbeitskraft | 2,5 |
| Es ist Kuchen übrig (Aufschwung) | Traudel Wiesinger, Köchin im Kabinettshaus | ab 200 Geld in der Kasse oder 12 % mehr Wirtschaftskraft als vor einem Jahr | 2 |

- **Drei Fenster:** Ab Monat 4, 16 und 28 nach dem Sieg wird die erste angekündigt, die passt, und zwar die mit dem höchsten Gewicht. Passt keine, kommt in Monat 6, 19 und 31 trotzdem eine, dann mit einem anderen ersten Satz und ohne „Warum jetzt“. Einen Monat nach der Ankündigung liegt sie auf dem Tisch
- **Der Anfang passt zur Lage:** Sind mehr als 10 von 100 Arbeitskräften ohne Arbeit, schreibt Elfriede Kammholz nicht, dass Leute fehlen, sondern dass die Betriebe Maurer, Dreher und Schweißer suchen. Liegen weniger als 50 Geld in der Kasse, sagt Traudel Wiesinger, dass noch nichts übrig ist, auch wenn die Wirtschaft wächst. Ein Grund, den es nicht mehr gibt, steht dann auch nicht unter „Warum jetzt“. Antworten und Folgen sind dieselben. Die Frage nach der Armee behauptet nichts über Arbeit oder Geld und braucht keinen zweiten Anfang
- **Die Armee** kommt im zweiten Fenster, wenn sie bis dahin offen ist, also spätestens 21 Monate nach dem Sieg. Wer schon vorher im Haushalt Ja gesagt hat, wird nicht mehr gefragt, und das Thema zählt als besprochen
- **Vorrang:** Ab dem Monat, in dem ein Fenster aufgeht, wird nichts anderes angekündigt, bis die Frage da war. Nur ein Radioduell oder der Abstand von 2 Monaten zur letzten Akte kann sie um ein paar Wochen aufhalten
- **Nicht zur Unzeit:** In den letzten 6 Monaten vor der Wahl kommt keine. Wird geschossen, mobil gemacht oder läuft ein Ultimatum, warten alle, auch eine schon angekündigte. Der Aufschwung wartet auch, solange gehungert oder gefroren wird
- **Alter Spielstand:** Die Fenster zählen ab dem Tag des Ladens. Sind es weniger als 24 Monate bis zur Wahl, kommt höchstens eine, unter 12 keine
- **Wer schweigt,** bekommt die erste Antwort, auch bei „Wenig“. In der Chronik steht dann „Du hast nicht geantwortet“, und das Buch zählt es nicht als deine Antwort. Abgeben lässt sich keine. Zum Zuzug rät der Minister für Wirtschaft, zur Armee niemand

| Frage | Antwort | Folgen |
|---|---|---|
| Zuzug | Erst Wohnungen, dann Leute | Arbeiter +3, Bauern +1, Unternehmer −7, 18 Monate lang alles 3 % langsamer |
| | Die Betriebe sollen sie holen | 14 Wohnungssuchende, Arbeiter −6, Unternehmer +7, 18 Monate lang alles 5 % schneller |
| | Holen und gleich für sie bauen | 90 Geld, 20 Holz, 12 Stein, 8 Wohnungssuchende, Arbeiter +1, Bauern −3, Unternehmer +5, 24 Monate lang alles 5 % schneller |
| Aufschwung | Die Löhne | Arbeiter +7, Bauern −2, Unternehmer −7, 24 Monate lang 3 Geld im Monat, Arbeiter +2 und Unternehmer −2 |
| | Die Steuerzahler | Arbeiter +2, Bauern +3, Unternehmer +6, 24 Monate lang 9 Geld im Monat |
| | Straße und Schiene | 110 Geld, 10 Stein, 4 Stahl, Arbeiter +1, Bauern +2, Unternehmer +2, 36 Monate lang alles 6 % schneller |
| Armee | Später | Arbeiter +1, Unternehmer −2 |
| | Nein | Arbeiter +5, Bauern +2, Unternehmer −7. Auf dem vermessenen Feld bei Bremen spielt der Turnverein |
| | Ja, nur Freiwillige | 60 Geld, Arbeiter −4, Bauern −1, Unternehmer +4, 24 Monate lang Arbeiter −0,5 und Unternehmer +1,5 |
| | Ja, mit Wehrpflicht | 30 Geld, Arbeiter −5, Bauern −3, Unternehmer +6, 24 Monate lang Arbeiter −0,5 und Unternehmer +2,5 |

Schon mit der Ankündigung der Armeefrage ist bei Bremen ein Feld von 2×2 vermessen, dort baut niemand mehr. Vorher und nachher ist es auf der Karte zu sehen:

| Wann | Was bei Bremen steht |
|---|---|
| ab der Ankündigung | vier Pflöcke mit einer Schnur und zwei Leute beim Vermessen |
| nach „Nein“ | der Sportplatz: Aschenbahn, Tore, Tribüne und Vereinsheim. Er bleibt, auch im freien Spiel nach einer Abwahl |
| nach einer Abwahl ohne Antwort | nichts mehr: Die Pflöcke gehen, und eine Meldung sagt es |
| nach „Ja“ | eine Baustelle, mit der ersten Division die Kaserne: drei Häuser um einen Hof, Fahne in Landesfarben, Schranke, zwei Laster |
| ab der zweiten Division | mehr Leute im Hof, mehr Licht und mehr Alltag, von Fahrrädern bis zur Wäscheleine |

Waffen und Abzeichen sind nirgends zu sehen. Ein Klick auf das Feld zeigt, was es ist, bei der Kaserne auch Stand, Kosten und den Knopf zum Anhalten.

**Ein eigenes Blatt:** Die Armeefrage liegt nicht als gewöhnliche Akte auf dem Tisch, sondern als Schreiben der Westmächte. Links stehen je zwei Stimmen dafür und dagegen und die Zahl der Westmächte mit jedem Grund, rechts die vier Antworten. Einen Rat des Kabinetts gibt es dazu nicht. Entschieden ist erst mit dem Knopf unten, und wer das Blatt weglegt, findet die Frage oben am Rand und im Büro wieder.

**Der Kuchen kommt an den Tisch:** Der Aufschwung ist die Sitzung der zweiten Amtszeit, sobald zwei Stühle besetzt sind. Es gelten dieselben Regeln wie beim Lohnstreit (Abschnitt 24). Nur abgeben lässt sie sich nicht. Der Lohnstreit ist ab dem ersten Wahlsieg eine Akte wie jede andere beim Minister für Inneres.

### Die eigene Armee

Beide Antworten sind vertretbar. Wer Nein sagt, behält sein Geld und bis zu 6 Arbeitskräfte, hat keine Soldaten und mit niemandem Streit. Wer Ja sagt, bindet Leute und Geld und bekommt Aufträge aus dem Westen. Zwei Monate später beginnt der Streit um das Zwischenland (Abschnitt 27). Gescherzt wird darüber nirgends.

**Ein Ja braucht die Westmächte.** Mindestens 60 von 100 müssen dafür sein, sonst sind beide Ja gesperrt, und an der Antwort steht die Zahl und was am meisten hilft. Gerechnet wird ab 50:

| Was sie gesehen haben | Punkte |
|---|---|
| Wiederaufbauprogramm ganz unterschrieben, nur Waren, abgelehnt | +15, +8, −10 |
| Presse frei, unter Aufsicht | +10, −20 |
| 12 Monate kein Streik | +5 |
| jedes gehaltene Versprechen der letzten 48 Monate, jedes nur einmal | +5 |
| jedes gebrochene | −8 |

- **Unterschrieben ist unterschrieben,** auch wenn es ein Minister war oder die Frist ablief. Wer das Programm nie auf dem Tisch hatte, bekommt dafür 0
- **Aufbau:** 4 Monate nach dem Ja steht die erste Division, dann alle 4 Monate eine, höchstens 3. Jede kostet 15 Geld und 3 Stahl. Fehlt etwas, wartet sie, und das wird einmal gemeldet
- **Jede Division** bindet 2 Arbeitskräfte, verteilt auf alle Bezirke, und kostet 1,5 Geld Sold im Monat, mit Freiwilligen 2,25. Dafür kommen für 3 Geld im Monat Aufträge aus dem Westen. Es bleibt also etwas übrig, aber zu wenig, um davon zu leben
- **Ja ohne Frage:** ab dem Tag nach dem ersten Wahlsieg, im Haushalt über „Armee aufstellen“, mit denselben Bedingungen, Kosten und Folgen wie in der Akte. Liegt die Akte schon auf dem Tisch oder ist sie angekündigt, gilt erst sie
- **Später doch Ja:** nach „Später“ jederzeit, nach „Nein“ erst nach 12 Monaten, und dann kostet es 3 Punkte bei allen („Umgefallen bei der Armee“). Es kostet und bewirkt dasselbe wie in der Akte
- **Kein Zurück:** Der Aufbau lässt sich anhalten und wieder aufnehmen, aufgelöst wird die Armee nicht. Angehalten ruht alles: Die Uhr zur nächsten Division steht, und vor der ersten wächst auch die Kaserne nicht weiter. Nach einer Abwahl im freien Spiel bleibt sie, wie sie ist, und der Sold läuft weiter
- **Im Krieg** kommt keine Division dazu. Danach sind so viele übrig, wie Stärke heimkommt: alle Verbände zusammen geteilt durch 400, gerundet, nie mehr als vor dem Krieg (`setzeDivisionen`). Was fehlt, wird wieder aufgebaut wie vorher
- **Zeitleiste:** Die nächste Division steht mit Monat darin
- **Im Büro** hat die Armee eine Zeile auf dem Blatt „Haushalt“: wie viele Divisionen es gibt, was sie im Monat kosten und bringen und wann die nächste kommt, dazu „Anhalten“ oder „Weiter aufbauen“ (Befehl `wehrHalt`). Gibt es noch keine, schlägt „Armee aufstellen“ das Blatt mit beiden Ja noch einmal auf, mit allen Bedingungen und Folgen (Befehl `armee`)

### Dein Wort und die Gegenseite

**Ein Jahr nach der Wahl** wird das Wahlversprechen noch einmal geprüft, mit dem Stand von damals. Vier Monate vorher steht es in der Zeitleiste, samt der Antwort, ob du es heute hältst.

| Am Wahltag | Ein Jahr später | Punkte bei allen |
|---|---|---|
| gehalten | gilt noch | +3 |
| gehalten | gilt nicht mehr | −6, und die Leute glauben dir weniger, halb so viel wie bei einem Bruch vor der Wahl |
| gebrochen | nachgeholt | +4 |
| gebrochen | immer noch | nichts, das ist schon bezahlt. Eine Meldung sagt es |

„Neue Wohnungen, Wort drauf“ und „Weg mit dem Schutt“ sind erledigt, wenn sie einmal geschafft waren. Alle anderen müssen auch dann noch stimmen.

**Die Gegenseite hat ein Gedächtnis.** Sonst gilt, was in Abschnitt 18 steht.

- **Sie sucht weiter:** Findet sie bei ihren eigenen Leuten nichts, nimmt sie die größte Sorge des ganzen Landes. Dafür muss das Problem im Mittel des Landes gut 2 Punkte kosten. Erst danach kommt „Eine Kleinigkeit“
- **Schon wieder:** Was dich am letzten Wahlabend am meisten gekostet hat, steht vorn auf dem Zettel, wenn es noch da ist
- **Der leere Kran:** Ein großes Werk, das 6 Monate stillsteht, ist ein Vorwurf. „Weiterbauen“ drücken genügt nicht, es muss wieder eine Rate bezahlt sein
- **Dein Wort:** Galt es nach einem Jahr nicht mehr, ist es ein gebrochenes Wort wie jedes andere. Galt es noch, gibt die Figur das beim Antritt zu
- **Wer zweimal gegen dich verloren hat,** tritt nicht mehr an, solange es eine andere Partei gibt. Wer zum zweiten Mal kommt, sagt es

**Die Beraterin baut vor:** Beginnt ein Wunsch in den nächsten 6 Monaten zu zählen und fehlt noch mehr als ein Drittel seiner Spanne, zählt ein Bau dafür 1,5-fach, und sie sagt, warum.

### Mehr Ruhe

- **Weniger Akten:** Zu den drei großen Fragen kommen bei „Normal“ höchstens 2 weitere je Amtszeit zu dir, bei „Wenig“ keine, bei „Viel“ jede. Die Grenze von 5 oder 3 in 30 Monaten gilt nur bis zur ersten Wahl. Alltag und Vereine zählen nicht mit, ein leerer Stuhl hebt die Grenze für sein Amt auf. Im Krieg kommt nichts dazu
- **Niemand fragt zweimal:** Hast du eine Akte schon einmal selbst beantwortet, beantwortet sie der Minister, und zwar wie du. Fehlt dafür Geld oder Material, griffe es die Rücklage an oder verbietet es eine Richtlinie, nimmt er seinen eigenen Rat, und der Lagebericht sagt warum. An dich ziehen kannst du sie trotzdem, und bei „Viel“ kommt sie wieder zu dir
- **Lagebericht** alle 6 statt alle 3 Monate. „Geschafft“ und „nicht geschafft“ stehen nur noch darin. Dieselbe Warnung eines Ministers kommt frühestens nach 12 statt nach 6 Monaten wieder. Bei „Viel“ bleibt alles wie vor der Wahl
- **Die Einführung** der Beraterin endet mit dem ersten Wahlsieg, auch jede noch offene Erklärung. Wer sie danach in den Einstellungen neu startet, bekommt sie ganz

### Gewöhnung, Zuzug, Müdigkeit

- **Das ist doch normal:** Die Freude über ein Gesetz bleibt 18 Monate und ist nach 12 weiteren weg. Ärger lässt nicht nach. Neu ist nur, was es noch nie gab: Abschaffen und wieder einführen macht nichts frisch
- **Zuzug:** Wo auf eine Arbeitskraft mehr als 0,6 Stellen kommen, suchen zusätzlich Leute eine Wohnung, bei 0,9 Stellen im Monat 1 % der Einwohner. Das beginnt 6 Monate nach dem ersten Sieg und ist nach 12 voll da
- **Zeit für etwas Neues:** Ab der dritten Amtszeit sinkt die Stimmung aller Gruppen um 0,1 Punkte im Monat, höchstens um 4. Jede fertige Stufe des Werks, jedes erreichte Ziel und jedes gehaltene Wort nimmt einen Punkt zurück. Die Zählung beginnt mit jeder Amtszeit neu: Ab der vierten gelten die vollen 4 Punkte schon am ersten Tag, bis neue Erfolge dazukommen

### Neue Häuser

Wer einzieht, isst, kauft ein und zählt auf dem Amt mit. Hat er noch keine Arbeit, bezahlt das die Kasse, und dann fehlt das Geld für die Läden. Acht Häuser auf einmal machten das Land deshalb arm, ohne dass man es sah. Jetzt gilt für jedes Wohnhaus, das nach dem ersten Wahlsieg fertig wird:

- **Garten:** Wer darin wohnt und keine Arbeit hat, lebt vom eigenen Garten. Er braucht keine Nahrung aus dem Lager und kostet auf dem Amt nichts. Gerechnet wird mit 14 Menschen je neuem Haus, weniger, wenn Wohnungen leer stehen, und höchstens mit allen, die ohne Arbeit sind. Ausbau und neue Innenstädte zählen nicht dazu. Im Baumenü steht es in zwei kurzen Sätzen am Wohnhaus
- **Endlich ein eigenes Dach:** Zieht jemand aus der Suche ein, freuen sich im Bezirk die Arbeiter um 0,3 und die Bauern um 0,15 Punkte je Prozent, um das er wächst. Das klingt in ein paar Monaten ab
- **Erst die Läden, dann die Häuser:** Neue Mieter sind neue Kunden. Solange weniger als 62 von 100 Wünschen im Laden liegen, sagen das alle mit demselben Satz: Bauzeiger und Baumenü am Wohnhaus, die Aufgabe „Ein Dach für alle“, der Kasten der Beraterin, „Was hilft“ bei Wohnungsnot, in jedem Landesteil und am Wahlabend. Auf dem Schreibtisch und beim Rat im Monat liegt dann kein Haus. Ein Minister baut von sich aus nur wenige, mit der Aufgabe so viele wie sonst. Bauen darfst du immer. Hast du Wohnungen versprochen, gilt der Satz nicht
- **Alter Spielstand:** Gezählt wird ab dem nächsten Monatswechsel

### Das Urteil der Geschichte

Jede Amtszeit bekommt eine Doppelseite im Geschichtsbuch, auch die erste, auch nach Abwahl und Sturz und auch im Testlauf Europa. Es ändert an keiner Zahl etwas. Titel, Sätze und Schwellen stehen in `src/werte/urteile.ts`, gerechnet wird ohne Zufall in `src/logik/urteil.ts`.

**Der Titel.** Trifft ein schwerer zu, gewinnt der oberste dieser Liste. Kein Bauwerk hebt ihn auf.

| Schwerer Titel | Wann |
|---|---|
| Aus dem Amt gejagt | Sturz |
| Der verlorene Krieg | Ein Krieg dieser Amtszeit ging verloren |
| Leere Teller, kalte Öfen | Hunger und Kälte, beides schwer. Ab der zweiten Amtszeit auch, wenn zusammen mindestens 3 Meldungen davon in der Zeitung standen, schwere zählen anderthalbfach |
| Jahre der Not | Zweimal schwere Not, oder ab der zweiten Amtszeit ebenso 3 Meldungen, aber nur Hunger oder nur Kälte |
| Mitten im Krieg | Am letzten Tag wird noch gekämpft |
| Der Krieg ohne Sieger, Der halbe Sieg, Der Krieg im Zwischenland | Der Krieg endete offen, mit einem Teilerfolg oder mit einem Sieg |
| Das gebrochene Wort | Zwei gebrochene Versprechen |
| Die mit dem Rotstift | Am Ende ist die Presse nicht mehr frei |
| Vieles angefangen | Abgewählt, und ein großes Werk ist nach mindestens einer Stufe nicht fertig |

Gab der Verwalter in dieser Amtszeit nach, ohne dass geschossen wurde, heißt sie „Kein Schuss gefallen“, außer jemand übertrifft eine andere Messlatte um mehr als die Hälfte. Ein Zollvertrag oder Freikaufen bringt keinen Titel.

Sonst gewinnt, wer seine Messlatte am weitesten übertrifft. „Kaum einer ohne Dach“ steigt ab der zweiten Amtszeit dreimal so steil wie in der ersten, denn wer alle unterbringt, baut dafür so viele Häuser, dass sonst immer die Baumeister gewinnen. Reicht es bei keinem, heißt es nach einer Niederlage mit höchstens 2 Punkten Abstand „Knapp daneben“, sonst „Ordentlich verwaltet“.

| Titel | Erste Amtszeit | Jede weitere |
|---|---|---|
| Die Baumeister | 22 Wohnhäuser mehr | 18, ein fertiges Werk zählt wie 0,3 der Messlatte |
| Die Reformer | 4 Stufen bei den Gesetzen | 4 |
| Die Steine sind weg | 75 von 100 Trümmerfeldern geräumt | 95, bei mindestens 12 am Anfang |
| Kaum einer ohne Dach | höchstens 7 von 100 ohne Wohnung | 9 |
| Volle Läden | 80 von 100 Häusern besser als Notwohnungen und die Hälfte der Wünsche im Laden | ebenso, aber 60 von 100 Wünschen wie auf dem Wunschzettel |
| Der volle Geldschrank | 450 Geld in der Kasse | 450 |
| Alle an einem Tisch | keine Gruppe unter 54 | 55 |
| Das Land wächst | 65 von 100 Einwohnern mehr | 55 |
| Arbeit für jeden | 95 von 100 mit Arbeit | 95 |
| Versprochen und gehalten | 2 gehaltene Versprechen, keins gebrochen | 2 |

**Die Gründe.** Zwei sprechen für den Titel und höchstens einer dagegen, unter einem ernsten Titel stehen drei. Kommt ein Krieg oder ein fertiges Werk dazu, ist es einer mehr. Jeder Grund kommt aus der Chronik oder aus dem Vergleich zwischen dem ersten und dem letzten Tag, mindestens einer geschah an einem Tag, den die Chronik kennt. Ein Krieg dieser Amtszeit fehlt nie, mit den Toten beider Seiten, auf Hunderter gerundet. Ein fertiges Werk fehlt unter keinem guten Titel. Ab der zweiten Amtszeit kommen zwei Einwände dazu: Hunger im ganzen Land, auch wenn er nur einmal kam, und der teuerste Posten des Wahltags, wenn er mindestens 4 Punkte gekostet hat. Steht nicht mehr fest, wie weit ein Gesetz am Anfang ging, zählt es lieber nicht.

**Die Bilanz** steht am Ende jeder Amtszeit als Wendepunkt in der Chronik und trennt sie von der nächsten. Nach dem ersten Wahlsieg vergisst die volle Chronik zuerst, was Minister entschieden haben, dann das Älteste. Wahlen, Versprechen, schwere Not, Krieg, Bau und Einweihung der Werke und die Bilanzen gehen zuletzt.

**Im Buch.** Nach dem Wahlabend führt „Ins Geschichtsbuch“ zum Urteil, „Umblättern“ zur Vereidigung und zur Wahl des nächsten Werks. Nach Abwahl und Sturz liegt derselbe Knopf neben den anderen am Ende. Alte Seiten stehen im Büro auf dem Blatt Presse über der Chronik. Das Buch behält 12. Links ist dieselbe Straße damals und heute zu sehen: elf Plätze, auf denen Ruinen, Notwohnungen und bessere Häuser so oft stehen wie im ganzen Land, der Fernsehturm nur, wenn er fertig ist. Alt oder neu wieder aufgebaut sind die Städte nur auf der jüngsten Seite zu sehen. Autos kommen mit den Jahren, aber nur mit besseren Häusern. Gegenstimme, Randnotiz und Witze fallen weg, wenn der Titel ernst ist, wenn gerade niemand scherzen darf oder wenn der Schalter „Satire“ aus ist.

**Geprüft** wurde, noch vor dem Nachstellen, jeder Titel und jeder Grund an 81 Partien mit 12 Spielweisen (zusammen 135 Seiten) gegen ein eigenes Tagebuch der Partie, das nichts aus der Chronik liest. Es blieb keine Abweichung.

**Welche Titel vorkommen,** nachgezählt am Ende der zweiten Amtszeit, je 48 frische Startwerte (1 400 000 + 617 · i):

| Spielweise nach dem ersten Sieg | Titel |
|---|---|
| Aufgaben und ein Rat im Monat, Fernsehturm | wächst 13, Baumeister 13, Läden 8, Geldschrank 5, Steine 3, verwaltet 2, sonst je 1 |
| dasselbe mit Autobahn | Baumeister 15, Läden 15, wächst 11, Geldschrank 5, sonst je 1 |
| Nur Aufgaben (28 Partien) | verwaltet 10, aus dem Amt gejagt 6, Läden 5, Steine 4, sonst je 1 |
| Nichts | Geldschrank 18, verwaltet 15, aus dem Amt gejagt 8, Arbeit 4, sonst je 1 |

Seit der Regel für neue Häuser sind die Läden voller, und „Volle Läden“ stand in einem Satz in 46 von 100 Büchern. Der Titel verlangt deshalb etwas mehr Vorsprung als die anderen. Danach, in 142 Partien mit Aufgaben und Rat (1 700 000, 1 800 000 und 1 900 000 + 617 · i): Läden 37, Baumeister 37, wächst 25, Arbeit 16, Steine 11, verwaltet 6, Geldschrank 5, Reformer 4, knapp 1. Nur mit Aufgaben, 41 Partien: Läden 13, Steine 12, aus dem Amt gejagt 10, verwaltet 4, Geldschrank 2.

Kein Titel steht bei Aufgaben und Rat in einem Satz öfter als in 31 von 100 Partien, erlaubt sind 45. Fünf Titel kamen früher in keiner Partie vor. Jeder ist jetzt mit einer passenden Spielweise erreicht worden, ohne gestellte Stände (1 500 000 + 617 · i, je 24 Startwerte):

| Titel | Spielweise | Erreicht |
|---|---|---|
| Leere Teller, kalte Öfen | Brot und Kohle immer verkaufen | 5 von 24 |
| Jahre der Not | jeden Monat zwei Wohnhäuser, mehr Leute als Brot | 6 von 24 |
| Kaum einer ohne Dach | jeden Monat ein oder zwei Wohnhäuser, wo am meisten gesucht wird | 3 von 48 |
| Versprochen und gehalten | drei Versprechen nacheinander, keins zu groß | 1 von 24 (an den Startwerten zum Einstellen 3 von 24) |
| Vieles angefangen | nur Aufgaben, das Werk erst nach 16 Monaten beginnen | 3 von 8 |

### Gemessen

**Zuletzt gemessen, nach der zweiten Durchsicht.** Danach änderte sich nur noch eine Regel: Schweigen gilt nicht mehr als Ja zu einer Steuer, die du festgelegt oder im Land versprochen hast. Alles andere betrifft, was die Beraterin sagt und anbietet. Je 48 Startwerte: 1 700 000 + 617 · i hat beim Einstellen mitgeholfen, an 2 000 000 und 2 400 000 wurde für diese Regeln nichts eingestellt.

| Spielweise nach dem Sieg | 1 700 000 | 2 000 000 | 2 400 000 | Ziel |
|---|---|---|---|---|
| Aufgaben und ein Rat im Monat | 23 von 47 (49 %) | 28 von 48 (58 %) | 25 von 47 (53 %) | 45 bis 65 % |
| dasselbe, dazu selbst um den Wunschzettel gekümmert | 36 von 47 (77 %) | 40 von 48 (83 %) | 37 von 47 (79 %) | 75 bis 90 % |
| Nur Aufgaben | 5 von 21 (24 %), 4 gestürzt | 7 von 21 (33 %), 6 gestürzt | 5 von 19 (26 %), 5 gestürzt | 15 bis 45 % |
| Nichts, nach einem Start mit Rat | 0 von 47 | 0 von 48 | 0 von 47 | höchstens 2 von 48 |
| Wörtlich nur anklicken, was dasteht | 23 von 27 (85 %) | 21 von 25 (84 %), 1 gestürzt | 18 von 26 (69 %), 1 gestürzt | mindestens 45 % |

Die letzte Zeile ist strenger als früher: Dieser Testspieler nimmt am Kabinettstisch „Jetzt wichtig“ oder das Erste und im Kasten der Beraterin nur den Schritt, der dort steht und für den nichts fehlt. Vor dieser Durchsicht gewann er 10 von 26 (1 600 000 + 617 · i) und 13 von 28, denn oft stand da nichts, was er anklicken konnte, oder ein Gesetz, für das die Stimmen fehlten. An zwei weiteren Sätzen gewann er 29 von 33 (1 600 000) und 21 von 29 (1 800 000), dort stürzte er dreimal. Er braucht rund 25 Klicks im Kasten in vier Jahren. Ein Test spielt fünf solche Partien durch.

**Wie gut die Vorhersage trifft.** Friert man das Land ein, liegt „Bleibt alles so“ nach einem Jahr im Mittel 0,1 Punkte daneben, höchstens 0,5 (6 Partien). Im richtigen Spiel arbeiten Kabinett und Beraterin weiter, deshalb kommt es ein Jahr später im Mittel 6 Punkte besser. Einen Monat vor der Wahl sind es noch 0,4, höchstens 1,5.

**Seit der Regel für neue Häuser, davor gemessen.** Vom Januar 1950 bis zur zweiten Wahl im Monat 78, Regler auf „Normal“, Armee „Später“, Fernsehturm. Gezählt sind nur Partien, die die erste Wahl gewonnen haben. „Vorher“ und „jetzt“ sind dieselben 192 Startwerte (1 700 000, 1 800 000, 1 900 000 und 2 100 000, je + 617 · i, i von 0 bis 47). Sie haben beim Einstellen mitgeholfen. Der letzte Satz (2 300 000 + 617 · i) wurde erst danach ein einziges Mal gemessen.

| Spielweise nach dem Sieg | Vorher gewonnen | Jetzt gewonnen | Einzelne Sätze jetzt | Unberührter Satz | Ziel |
|---|---|---|---|---|---|
| Aufgaben und ein Rat im Monat | 95 von 189 (50 %) | 101 von 189 (53 %) | 49 bis 62 % | 23 von 48 (48 %) | 45 bis 65 % |
| dasselbe, dazu selbst um den Wunschzettel gekümmert | 154 von 189 (81 %) | 156 von 189 (83 %) | 77 bis 90 % | 39 von 48 (81 %) | 75 bis 90 % |
| Nur Aufgaben | 15 von 85 (18 %) | 20 von 85 (24 %) | 16 bis 30 % | 5 von 22 (23 %) | 15 bis 45 % |
| Nichts, nach einem Start mit Rat | 0 von 47 | 0 von 142 | 0 % | 0 von 48 | höchstens 2 von 48 |
| Anklicken, was dasteht | 21 von 39 (54 %) | 29 von 39 (74 %) | 70 bis 79 % | 13 von 22 (59 %) | mindestens 45 % |

Im Mittel holt man mit Aufgaben und Rat 51,4 % statt 49,3 %, mit dem Wunschzettel 56,7 statt 55,6, nur mit Aufgaben 47,1 statt 45,6. Die letzte Zeile zählt nur die Sätze 1 800 000 und 1 900 000, weil nur dort beide Fassungen liefen. An 1 700 000 gewann sie jetzt 18 von 21. „Nichts“ lief vorher nur an 1 700 000, jetzt auch an 1 800 000 und 1 900 000.

Vorher rissen zwei Sätze das Ziel: 1 900 000 mit dem Wunschzettel (72 %) und nur mit Aufgaben (11 %). Ein sechster Satz (2 200 000 + 617 · i), nach dem zuletzt gestellt wurde, liegt jetzt mit dem Wunschzettel über dem Ziel: 44 von 46 (96 %), mit Aufgaben und Rat 27 von 46, nur mit Aufgaben 10 von 23. Ein Satz allein schwankt um rund 6 Prozentpunkte, bei „nur Aufgaben“ um rund 10. Bis zur ersten Wahl ist jede Partie Bit für Bit dieselbe wie vorher (27 Partien, 8 Spielweisen, jeden Monat verglichen).

**Was ein neues Haus kostet.** Acht Häuser geschenkt, einen Monat nach dem ersten Sieg, 24 Monate später gegen dieselbe Partie ohne sie, 29 Partien, Start mit Rat:

| Danach | Vorher | Jetzt |
|---|---|---|
| nur Aufgaben, 4 Häuser | −5,6 ± 1,7 | −1,3 ± 1,8 |
| nur Aufgaben, 8 Häuser | −10,6 ± 2,1 | −2,5 ± 1,5 |
| Aufgaben und Rat, 4 Häuser | +2,8 ± 1,7 | +0,9 ± 1,4 |
| Aufgaben und Rat, 8 Häuser | −1,2 ± 1,7 | +1,2 ± 1,4 |

Der Grund lag in der Kasse: Mieter ohne Arbeit aßen mit und kosteten auf dem Amt, das Geld fehlte für die Einfuhr, und die Läden wurden leerer. Wer weiter Rat annimmt, baut dazu Fabriken, deshalb traf es ihn kaum. Acht Häuser, drei Monate vor der Wahl geschenkt, bringen 3,6 ± 1,9 Punkte (47 Partien). Das kann eine knappe Wahl drehen, mehr nicht.

**Der alte Versuch noch einmal:** nur Aufgaben, auch vor dem Sieg, und acht Häuser in den ersten acht Monaten, aus der eigenen Kasse bezahlt (1 600 000 + 617 · i, 16 Partien, nach zwei Jahren). Vorher kostete das 14,6 ± 2,0 Punkte und 13 von 100 Wünschen im Laden. Jetzt kostet es 4,5 ± 1,2 Punkte, und im Laden liegen 5 mehr als ohne die Häuser. Der Rest kommt vor allem daher, dass neue Häuser klein anfangen: Ihre Mieter warten auf bessere Wohnungen und ein Bad (zusammen 2 Punkte), und mehr Leute suchen Arbeit (0,8).

**Gemessen vor der Regel für neue Häuser.** Alles ab hier gilt für die Fassungen davor und ist seitdem nicht noch einmal gemessen worden, außer wo es dabeisteht.

**Nach dem ersten Nachstellen.** Vom Januar 1950 bis zur zweiten Wahl im Monat 78, Regler auf „Normal“, Armee „Später“. Gezählt sind nur Partien, die die erste Wahl gewonnen haben. Geprüft wurde an 96 Startwerten (1 200 000 + 617 · i und 1 300 000 + 617 · i, i von 0 bis 47), an denen nichts eingestellt wurde. „Vorher“ sind die alten Regeln an der ersten Hälfte davon. Dort gewinnen mit Aufgaben und Rat jetzt 32 von 48, in der zweiten Hälfte 27. Bis zum ersten Wahltag ist jede Partie Bit für Bit dieselbe wie vorher (an 16 Spielständen verglichen).

| Spielweise nach dem Sieg | Vorher gewonnen | Jetzt gewonnen | Ergebnis im Mittel, vorher | jetzt | Ziel |
|---|---|---|---|---|---|
| Aufgaben und ein Rat im Monat, Fernsehturm | 42 von 48 (88 %) | 59 von 96 (61 %) | 57,6 % | 51,5 % | 45 bis 65 % |
| dasselbe mit Autobahn | | 55 von 96 (57 %) | | 51,3 % | mindestens 40 % |
| dasselbe mit Messe | | 49 von 96 (51 %) | | 50,9 % | mindestens 40 % |
| dasselbe ohne Werk | 39 von 48 (81 %) | 37 von 96 (39 %) | 56,7 % | 47,0 % | weniger als mit Werk |
| dasselbe, dazu selbst um den Wunschzettel gekümmert | 46 von 48 (96 %) | 82 von 96 (85 %) | 61,8 % | 56,1 % | 75 bis 90 % |
| Nur Aufgaben, Fernsehturm | 14 von 20 (70 %) | 11 von 41 (27 %) | 52,5 % | 46,0 % | 15 bis 45 % |
| Nichts, nach einem Start mit Rat | 4 von 48 (8 %) | 0 von 96 | 41,7 % | 33,0 % | höchstens 2 von 48 |

Ein dritter frischer Satz (1 400 000 + 617 · i) bestätigt das: 26 von 48 mit Aufgaben und Rat, 6 von 28 nur mit Aufgaben, 0 von 48 ohne Zutun. Wer stürzt, zählt als verloren und fehlt im Mittel. Selbst gekümmert heißt: die 40-Stunden-Woche beantragen und durchbringen, Güter einführen und Fabriken bauen, solange Geld da ist.

**Nach der Durchsicht** kam dazu, dass bei Hunger das Brot vorgeht, ein Versprechen je Amtszeit nur einmal zählt, angehaltene Kasernen stehen und deine Steuersätze dir gehören. Noch einmal gemessen an 48 Startwerten, an denen nichts eingestellt wurde (1 600 000 + 617 · i), und zur Gegenprobe an der ersten Hälfte der Startwerte von oben (1 200 000 + 617 · i):

| Spielweise nach dem Sieg | 1 600 000 | im Mittel | 1 200 000 | im Mittel | Ziel |
|---|---|---|---|---|---|
| Aufgaben und ein Rat im Monat, Fernsehturm | 25 von 48 (52 %) | 50,3 % | 31 von 48 (65 %) | 51,7 % | 45 bis 65 % |
| dasselbe, dazu selbst um den Wunschzettel gekümmert | 36 von 48 (75 %) | 55,2 % | 36 von 48 (75 %) | 54,4 % | 75 bis 90 % |
| Nur Aufgaben, Fernsehturm | 4 von 26 (15 %) | 44,5 % | 6 von 20 (30 %) | 47,2 % | 15 bis 45 % |
| Nichts, nach einem Start mit Rat | 0 von 48 | 33,2 % | | | höchstens 2 von 48 |

Alle Ziele hielten, der Wunschzettel und „nur Aufgaben“ aber genau am unteren Rand. Bis zur ersten Wahl ist jede Partie Bit für Bit dieselbe wie vor der Durchsicht. In den 23 verlorenen Partien mit Aufgaben und Rat kosteten am Wahltag am meisten: freie Samstage (im Mittel 11,5 Punkte), Wohnungsnot (5,1) und volle Läden (4,0).

**Wer anklickt, was dasteht.** Diese Testspieler lesen die Hinweise auf der Karte nicht. Deshalb kam einer dazu, der nach dem ersten Sieg nur das tut, was ihm das Spiel vorlegt: Jeder freie Minister bekommt die Aufgabe mit „Jetzt wichtig“, sonst die erste in der Liste, und im Kasten der Beraterin folgt er einmal im Monat ihrem Schritt. Schickt sie ihn zum Gesetz über die Arbeitszeit, bringt er es ein. Ohne großes Werk, 26 Partien aus denselben Startwerten, die mit Aufgaben allein über die erste Wahl kamen:

| | gewonnen | im Mittel | gestürzt |
|---|---|---|---|
| nur „Jetzt wichtig“, vorher | 1 von 26 | 24,9 % | 8 |
| dazu der Knopf der Beraterin, vorher | 1 von 26 | 34,9 % | 2 |
| nur „Jetzt wichtig“, jetzt | 2 von 26 | 39,8 % | 1 |
| dazu der Knopf der Beraterin, jetzt | 15 von 26 (58 %) | 52,0 % | 0 |

Dieser Testspieler war noch großzügig: Er nahm auch Schritte der Beraterin, für die noch etwas fehlte, und brachte das Gesetz ein, ohne dass die Stufe dastand. Wörtlich genommen waren es 10 von 26, siehe oben. Wer gestürzt ist, zählt im Mittel mit 0. In vier Jahren sind das jetzt rund 22 Klicks im Kasten der Beraterin. Vorher hatte sie nur 5 Mal etwas zum Anklicken, nach dem Gesetz wurde damals nicht gefragt. Vorher riet das Spiel bei Wohnungsnot zu Häusern. Acht Häuser in den ersten acht Monaten nach dem Sieg brachten aber 76 Einwohner mehr, 13 von 100 Wünschen weniger im Laden und nach zwei Jahren im Mittel 15 Punkte weniger Zustimmung (16 Partien). Seitdem gilt „Erst die Läden, dann die Häuser“, und die Beraterin nennt den einen Schritt schon, wenn es heute nicht reicht, statt erst ein Jahr vor der Wahl.

- **Ein Werk hilft jetzt bei der Wahl.** Bei gleichem Startwert bringt der Fernsehturm 4,5 ± 0,7 Punkte, die Autobahn 4,4 ± 0,6, die Messe 3,9 ± 0,7. Mit Turm gewann 29 Mal nur die Partie mit Werk, 7 Mal nur die ohne. Vorher waren es 0,8 ± 1,0 Punkte. Fertig wurde es in 95 von 96 Partien, wer nur Aufgaben gab, schaffte es in 37 von 41
- **Der Wunschzettel lohnt sich am meisten:** 4,7 ± 0,9 Punkte. 32 Mal gewann nur, wer sich darum kümmerte, 9 Mal nur, wer es ließ
- **Armee** (48 Startwerte, sonst wie oben): „Später“ 32 gewonnen, „Nein“ 32, „Nur Freiwillige“ 27, „Mit Wehrpflicht“ 23. Der Unterschied im Ergebnis bleibt unter einem Punkt und ist kleiner als seine Streuung

**Warum man verliert.** In den 37 verlorenen Partien mit Turm zogen kurz vor der Wahl am meisten ab: freie Samstage mit 11 Punkten, Wohnungsnot mit 5, zu leere Läden mit 2. Alle drei sind angesagt, und gegen alle drei hilft ein Knopf auf dem Wunschzettel, im Amt oder beim Rat.

**Ist es noch zu drehen?** Mit Aufgaben und Rat ist niemand gestürzt. 36 von 96 fielen zwischendurch unter 42 % Zustimmung, 20 davon wurden trotzdem wiedergewählt. Von denen, die nur Aufgaben geben, stürzen 4 von 41, im dritten Satz 6 von 28, frühestens 24 Monate nach dem Sieg. Nehmen dieselben 41 Partien vom ersten Tag der zweiten Amtszeit an Rat und Wunschzettel dazu, gewinnen 40 von 41. Fangen sie erst damit an, wenn die Zustimmung unter 42 fällt, sind es 29, und 4 stürzen trotzdem: Dort liegen nur 20 bis 40 von 100 Wünschen im Laden, und die Kasse ist fast leer.

**Große Fragen:** mit Rat in 142 von 144 Partien 4 oder 5 in 48 Monaten, in zweien 3, davon immer die drei Themen. Dazu kommen die Wahl des Werks und das Radioduell. **Einblendungen,** nach dem Nachstellen im Browser gezählt, zwei Partien bei Tempo 4: 6, 4, 6 und 8 in den vier Jahren der einen, 8, 5, 4 und 7 in denen der anderen. Mehr als 8 im Jahr sollen es nicht sein.

**Die Ziele:** „Jede Hand hat Arbeit“ mit 35 Stellen gelang in 22 von 52 Versuchen, meist gleich nach dem Sieg gegeben (mit 40 waren es 3 von 18). Der Kühlschrank gelang in 35 von 44, die Fliesen in 7 von 8. Die Aufgabe „Volle Läden“ bis 60 von 100 gelang den Ministern in 88 von 157 Versuchen, bis 65 war es nur die Hälfte.

**Stahl:** Nach dem Sieg steht Stahl oft bei 0, weil die Fabriken ihn sofort zu Gütern machen. Das ist auch ohne Werk so, und die Fabriken standen dabei nicht spürbar öfter still. Eine Reserve im Lager, die der Bau nicht anfasst, brachte nichts und kostete Geld, deshalb gibt es keine.

**Noch offen:** Auf der Karte von Westdeutschland quert die Autobahn keinen Fluss. Die Brücke über Wasser ist gebaut und geprüft, zu sehen ist nur die über die Bahn. Wer nur Aufgaben gibt, gewinnt je nach Startwerten sehr verschieden oft, in den sechs Sätzen oben 16 bis 43 von 100. In rund jeder vierten Partie (34 von 130) wird er vor der Wahl gestürzt, daran hat sich nichts geändert.

## 27. Krieg auf der Karte

Ein Feldzug auf der Heimatkarte gegen das Zwischenland, ein erfundenes Gebiet im Wald zwischen den Linien. Streit, Leute und Orte darin sind erfunden. **Gebaut sind Regeln, Schnittstelle, Bedienung, Bild und Ton, spielbar über das Startmenü und in der gewöhnlichen Partie.** Wie es in der gewöhnlichen Partie dazu kommt und was er im Land auslöst, steht unter „Vorlauf und Folgen“. Zahlen stehen in `src/werte/feldzug.ts`, Orte, Truppen und Pläne in `feldzugkarte.ts`, Sätze in `feldzugtexte.ts`.

**Aus dem Menü.** „Feldzug 1954“ öffnet Westdeutschland im September 1954: viereinhalb Jahre regiert, einmal wiedergewählt, 112 Gebäude, davon noch eine Ruine, drei Minister, ein Fernsehturm im Bau, eine Armee mit drei Divisionen, Zustimmung 71 und 350 Geld. Dieser Stand ist mitgeliefert und jedes Mal derselbe, der Krieg darin nicht. Nach dem Klick liegt gleich der Kriegsrat auf dem Tisch. Danach regierst du weiter, mit der Wahl im Juli 1956. Gespeichert wird im Krieg alle zwei Monate und nur auf dem Platz „Feldzug 1954“, nie auf „Automatisch“ oder „Vor der Wahl“. Liegt dort schon einer, fragt das Menü: weiterspielen oder neu.

**Karte.** 17 Orte, 12 bei dir und 5 drüben, dazu 33 Strecken und drei Abschnitte: Norden, Donau, Süden. Truppen stehen in Orten und gehen über Strecken.

| Strecke | Tage | Trägt im Monat | Kostet an Reichweite |
|---|---|---|---|
| Schiene | 5 | 10 Verbände | 1 |
| Straße | 10 | 4 | 2 |
| Weg | 16 | 1,5 | 3 |

Von Dezember bis Februar dauert jeder Marsch abseits der Schiene ein Viertel länger. Eine eroberte Bahn ist einen Monat lang nur eine Straße.

**Truppen.** Ein Verband sind 10 000 Menschen mit Stärke und Moral von 0 bis 100. Angriff, Abwehr, Bauzeit und Geld kommen aus Abschnitt 4: Infanterie 4 und 6, Artillerie 7 und 2, Panzer 9 und 5. Unter Stärke 22 ist ein Verband keiner mehr. Eine Kaserne bildet höchstens zwei zugleich aus. Eilig geht es in der halben Zeit, dann mit Stärke 60.

**Kampf.** Aus Kraft durch Abwehr folgen Verluste und Vormarsch. Fortschritt im Monat = 0,7 × (Verhältnis − 0,75) ÷ Zähigkeit des Bodens. Bei 100 % gehört der Ort dem Angreifer. Kommt ein Angriff 1,1 Monate lang keine 8 Punkte weiter, bricht er ab. Dann steht dabei, woran es lag: an Verstärkung drüben, am Nachschub, an seiner Stellung oder an zu wenigen Leuten.

| Boden | Abwehr | Dauer | Panzer |
|---|---|---|---|
| Flach | × 1 | × 1 | × 1 |
| Wald | × 1,3 | × 1,1 | × 0,75 |
| Gebirge | × 1,6 | × 1,2 | × 0,5 |
| Stadt | × 1,4 | × 1,5 | × 0,5 |

- Wer zwei Monate steht, ist eingegraben: × 1,4. Es zählt nur der höhere Wert, Boden oder Graben. Artillerie nimmt der Deckung 0,2
- Über den Fluss zählt ein Angriff 0,6. Greifen zwei Orte zugleich an, sinkt die Abwehr auf 0,8, das ist die Zange
- Je Ausgangsort zählen höchstens 3 Verbände, in der Abwehr 4
- Wer marschiert, lässt sich jederzeit anhalten oder umlenken. Aus dem Kampf wegzugehen kostet 5 % der Leute, einmal beim Losgehen, danach darf man auch dort umlenken
- Wer unter Moral 30 liegt, sagt zu einem Angriff Nein, statt ihn still fallen zu lassen

**Nachschub.** Lager versorgen über das Netz bis Entfernung 4 voll, danach je Punkt 12 % weniger, mindestens 40 %. Wer kämpft, braucht das Dreifache. Eine volle Strecke staut sich. Ohne Nachschub wächst der Mangel bis 4 Monate, und die Kraft sinkt. Wer keinen Weg mehr zu einem Lager hat, sitzt im Kessel: Moral und Stärke fallen, bis er sich ergibt.

**Sicht.** Beide Seiten kennen nur Orte neben eigenen und schätzen dort auf 25 % genau, nach dem Aufklären (5 Geld, 1,5 Monate) auf 8 %. Die ganze Armee drüben kennt man auf 10 % genau, den Kriegswillen auf 5 Punkte. Seine Märsche, Vorräte und Pläne sieht niemand.

**Kriegswille.** Du beginnst mit 70, er mit 68. Im Monat fallen 1,6 Punkte und jeden Monat 0,2 mehr, dazu 0,45 je Prozent verlorener Armee, 1,1 je Punkt Ortswert, 12 beim Hauptort. Genommene Orte bringen 0,7 je Punkt. Ein Frieden, zu dem der General rät, kostet 8, wenn du ihn ausschlägst. Unter 50 kommen weniger Rekruten, unter 25 kaum noch welche, ab 10 greift niemand mehr an.

**Kriegskasse.** Im Monat Geld, Material und Rekruten: Sparsam 30, 3 und 0,5, Normal 60, 6 und 1, Alles 90, 9 und 1,4. Er hat 45, 5 und 0,8 und kann einmal aufrüsten wie du. Drei Material sind ein Stahl und fünf Güter. Der Wechsel auf Alles kostet einmal 4 Kriegswille. Was davon aus deinem Haushalt kommt, steht unter „Vorlauf und Folgen“, den Rest und die Waffen stellen die Westmächte.

**So führst du.** Im Kriegsrat wählst du einen von zwei Plänen, damit auch den General, und ein bis drei Ziele. Danach führt er.
- **Auftrag:** ein Ort, der zuerst drankommt. Er teilt dafür feste Leute ein, sammelt, wartet auf eine gute Aussicht und greift an. Wer schon unterwegs ist, biegt ab. Auf der Karte des Generals steht, woran es noch liegt und wie lange es dauert
- **Halten:** „Halte …“ gilt für eigene Orte an der Linie. Er stellt dort mehr Wachen auf und schickt Leute, bis die Linie weitergezogen ist. Orte, die du am Tisch behalten willst, lässt er nie leer
- **Abbrechen** beendet einen Angriff, und drei Wochen lang fängt dort niemand einen neuen an
- **Neuer Verband:** Du merkst eine Waffe vor, und sie kommt dran, sobald Geld, Leute und Kaserne reichen
- **Mach du** entscheidet selbst. **Frag mich** trägt jeden Angriff vor und wartet eine Woche, „Warte“ gilt drei. **Ich selbst** gibt dir Marsch, Angriff und Halt. Vergisst du den Abschnitt drei Wochen lang, hält der General dort die Linie
- **Vorgaben,** höchstens zwei: Zivilisten schonen, Truppen schonen, schnell vorgehen
- **Aussicht:** Verhältnis der Kräfte mit dem, was deine Seite weiß. Ab 2 gelingt es wohl, ab 1 wird es eng, darunter scheitert es wohl. Dazu die drei stärksten Gründe. Ein Rat steht nur da, wenn er das Urteil ändert. Bei eigenen Orten heißt es: hält wohl, wird eng, fällt wohl. Die Schätzung des Gegners wandert langsam, sie springt nie

**Bedienung.** Links steht die Karte deines Generals, rechts höchstens ein Zettel oder ein Blatt. Ein Klick auf einen orangen Ort öffnet seinen Zettel mit Urteil, drei Gründen und „Nimm …“, ein Klick auf einen eigenen an der Linie den mit „Halte …“. Läuft dort ein Kampf, steht da, wer vorankommt und wie lange noch. Im ersten Monat zeigt genau ein Hinweis auf einen Ort: den ersten aus dem gewählten Plan, der nicht aussichtslos ist. O blättert durch die Ziele, Enter drückt den großen Knopf, N öffnet den Tisch, G geht zum General, 1 bis 4 beantworten eine Frage, Esc legt sie weg. F führt zum Gefecht, das du selbst führen kannst. Kriegsrat, Friedensangebot und der offene Tisch halten die Uhr immer an, die übrigen Fragen je nach Regler. Liegt ein Blatt über Orten, rückt die Karte daneben und danach wieder zurück, wenn du sie nicht selbst bewegt hast. „Später“ legt eine Frage auf die Karte des Generals, dann läuft die Uhr weiter, nur beim Kriegsrat nicht. Von daheim kommt nur herein, was brennt, und nach jeder Kriegsfrage, nach einem Moment Ruhe, eine weitere Sache. Ein Ortszettel macht jeder anderen Auskunft Platz, und ein Blatt räumt beide weg. Ein neuer Feldzug beginnt immer mit einfachem Tempo. Neue Akten kündigen sich im Krieg nur an, wenn sie ernst sind. Im Monat nach dem Vertrag steht der Frieden in der Zeitung, passend zum Ausgang. Diese Ausgabe verfällt bei keinem Tempo, und keine andere schiebt sie weg. „Waren“ holt Vorräte und Baumenü zurück.

**Bild.** Dein Land ist blau und glatt, seines orange und gestreift, dazwischen liegt die Frontlinie mit Zacken auf seiner Seite. Truppen stehen als Figuren am Ort, bei dir mit Nachschublastern auf gepunkteten Wegen. Wer angreift, schickt einen Pfeil voraus, und am Ziel raucht und blitzt es. Über dem Ort, den der General nehmen oder halten soll, weht ein gelber Wimpel, derselbe wie auf seinem Schild und auf der Karte des Generals. Figuren stehen nie ineinander. Reicht der Platz nicht, sind es weniger, die Zahl sagt das Schild. Im Kriegsrat tragen nur die Orte des gezeigten Plans Namen, damit sein Pfeil frei liegt. Zuerst bekommen umkämpfte Orte ihr Schild, dann Angreifer, dann alle übrigen Namen, zuletzt Marschgruppen. Eine Tilde vor der Zahl heißt geschätzt. Aufsteigende Warenzahlen ruhen im Krieg. Der Lagebericht deiner Minister wartet solange am Kabinettstisch, und wer von daheim etwas will, meldet sich schmal unten links. So bleibt die Front frei. Gemessen vor der Nachprüfung, also noch ohne Wimpel, bei 1440 mal 900, dieselbe Partie im Frieden und mitten im Krieg: Einfach 73 und 91 Zeichenaufrufe (312.000 und 350.000 Dreiecke), Mittel 141 und 169 (589.000 und 657.000), Schön 141 und 169 (628.000 und 697.000).

**Ton.** Die Kapelle spielt angespannt, bei schweren Kämpfen das Stück aus dem Gefecht, danach das stille. Eine schlechte Nachricht kommt als Eilmeldung, eine gute mit dem Klang, der auch eine fertige Baustelle meldet, und wer hinsieht, hört die Geschütze in der Ferne. Greift er eine deiner Städte an, heult die Werkssirene, höchstens einmal im Monat. Das Radio schweigt, und bis einen Monat nach dem Vertrag macht niemand Witze. Gefeiert wird in dieser Zeit auch nicht: Eine Einweihung wartet (Abschnitt 26), über einer fertigen Innenstadt fliegen im Krieg keine Schnipsel, und Ansichtskarten kommen nicht.

**Fragen.** Fünf Arten: Kriegsrat, vor einer Stadt (stürmen, Haus für Haus, freier Abzug), nach einem Sieg (nachsetzen, sichern), Reserven und Frieden. Ohne Frieden höchstens sechs je Krieg und nie zwei in drei Wochen. Vor derselben Stadt fragt er nur einmal. Eine Ausnahme: Vor der Stadt, um die du selbst kämpfen kannst, fragt er sofort, auch wenn gerade erst etwas anderes war. Nach einem Monat ohne Antwort gilt der Rat, unterschrieben wird nie von allein. Dasselbe Friedensangebot kommt frühestens nach zwei Monaten wieder, und wenn auch der General es ausschlüge, höchstens zweimal. „Sichern“ füllt das Lager aus der Kriegskasse. Beim Regler „Wenig“ siehst du nur Kriegsrat und Frieden, bei „Viel“ hält auch ein Vorschlag die Uhr an.

**Selbst führen.** Einmal je Krieg kannst du um Dreiwasser selbst kämpfen, mit den Regeln aus Abschnitt 25.
- **Wann:** Du greifst Dreiwasser mit mindestens zwei Verbänden an, einer davon Infanterie, dort steht jemand, und der Angriff ist zwischen 20 und 85 % weit. Dann fragt er sofort, und an der Frage „Vor der Stadt“ hängt eine weitere Antwort: „Ich führe selbst“. Der General rät nie dazu. Wer bei „Wenig“ nicht gefragt wird oder anders geantwortet hat, findet es am Ortszettel und auf der Karte des Generals, und der Funk sagt es einmal. So lange läuft die Uhr langsam
- **Vorher:** Dass es geht, steht im Kriegsrat und am Ortszettel von Dreiwasser, solange du dort noch nicht weit genug bist. Auf kleinen Schirmen mit größerer Schrift steht es nur am Zettel. Der Auftrag „Nimm Dreiwasser“ ist der sicherste Weg dorthin
- **Wer kämpft:** von dir die Frischesten, höchstens vier Infanterie, ein Panzer und eine Artillerie, drüben die vier Stärksten in der Stadt, dazu die Zollwache mit Stärke 35 für Wachen und Polizei. Alle behalten ihre Namen. Stärke ist die auf der Karte mal Nachschub, mindestens 20. Die Moral zählt halb um die 50 herum, Erfahrung gibt bis zu 12 Punkte dazu, und wer verteidigt, hat 30 mehr. Hat die Stadt keinen Weg mehr zu einem Lager, kommt kein Zug
- **Gleiche Lage, gleiches Gefecht:** Der Startwert hängt nur am Krieg und am Ort. Besprechung und Aufstellung kosten nichts, erst mit „Los“ ist die Gelegenheit verbraucht
- **Was es bringt:** Nach einem Sieg, auch durch freien Abzug, fällt die Stadt, sobald die Uhr weiterläuft, egal, wer dort noch ankommt. Eine Niederlage bricht den Angriff ab, kostet Moral und 1,5 Kriegswille. Verluste zählen auf beiden Seiten zu 40 %, nur für die, die dabei waren
- **Hinein:** „Ich führe selbst“ schickt noch nichts weg. Erst sagt ein Blatt, worum es geht, wie lange es höchstens dauert, wer mitkommt und mit welcher Stärke, was ein Sieg bringt und was eine Niederlage kostet und dass es sonst der General macht. Bis zum Knopf „Gefecht beginnen“ führt jeder Weg ohne Verlust zurück zur Karte, auch wenn sich das Gefecht auf diesem Rechner nicht öffnen lässt. Die Uhr der Partie steht von diesem Blatt an bis zu dem danach
- **Im Gefecht** heißt es im Menü „Dem General überlassen“ und „Abbrechen“, nicht „Noch einmal“. Überlässt du es ihm, kämpft er in einem Zug zu Ende, genau so, wie wenn du ihm zusiehst. Abbrechen heißt verloren. Beide Folgen stehen auf dem Knopf, und beide fragen nach. Nach einem Sieg jubelt niemand
- **Heraus:** Auf der Karte liegt danach ein Blatt: was mit der Stadt ist, jeder deiner Verbände vorher und jetzt, Gefallene, Kriegswille und wer jetzt weiterführt
- **Speichern und kein zweiter Wurf:** Gespeichert wird auf dem Platz, auf dem der Krieg sonst liegt: beim ersten Schuss, alle 30 Sekunden, immer wenn die Seite verschwindet, und am Ende. Ins Spiel kommt nur, was verloren ist, nicht das Gefecht selbst. Wer mitten im Kampf die Seite schließt, wird vom Browser gefragt. Wer es trotzdem tut, hat verloren, mit dem letzten gemeldeten Stand, und liest es gleich nach dem Laden. Ein Stand, den du vorher selbst gespeichert hast, bleibt gültig. Von dort beginnt dasselbe Gefecht noch einmal, mit demselben Startwert

**Frieden.** Wenn drei Monate vorbei sind. Druck entsteht aus Land, Gefangenen, Hauptort und aus dem, wer müder ist. Jedes Ziel hat einen Preis, und wer den Ort nicht hält, zahlt 18 mehr. Vier Ausgänge: Sieg, Teilerfolg, Waffenstillstand, Niederlage. Ein Sieg braucht alle Ziele und zusammen einen Preis von 25, ein kleines Ziel allein ist ein Teilerfolg. Auf ein Ziel kannst du am Tisch verzichten, dann wird es höchstens ein Teilerfolg. Oben und am Tisch zählen die Ziele gleich. Können beide nicht mehr, gibt nach, wer am Tisch um mehr als 20 weniger in der Hand hat. Ist der eigene Kriegswille bei 0, gibt es kein Nein mehr, nur die Unterschrift. Beim Waffenstillstand bleibt die Linie. Sonst geht jeder heim, und nur die Ziele wechseln die Seite. Von verlorener Stärke ist ein Fünftel gefallen.

**Der General** ist auf beiden Seiten derselbe und denkt alle acht Schritte, der Verwalter um vier versetzt. Er stellt Wachen, nimmt leere Orte, sammelt zum Stoß, bricht Aussichtsloses ab und räumt eine Stadt, bevor die letzte Straße fällt. Ist er unterlegen und hat keinen Auftrag, greift er nur bei doppelter Aussicht an.

**Gemessen** mit Spielweisen aus `tests/feldzughilfen.ts` an drei Sätzen fester Startwerte, ab 20000, 40000 und 50000. Prozent heißt: etwas durchgesetzt, ein Waffenstillstand zählt halb. Ein Satz allein schwankt um 5 Punkte, deshalb stehen alle drei da.

| Spielweise | Kriege | Ergebnis in Prozent | Dauer in Monaten |
|---|---|---|---|
| General allein, 12 gegen 12 | 3 × 100 | 67, 62, 67 | 7,9 |
| Alle zwei Monate ein Auftrag nach Lage | 3 × 100 | 80, 73, 76 | 7,6 |
| Jeden halben Monat ein Auftrag nach Lage | 3 × 100 | 87, 86, 86 | 7,3 |
| 10 gegen 11, zwei davon Reservisten, General allein | 3 × 100 | 51, 57, 57 | 8,0 |
| Dasselbe mit Aufträgen | 3 × 100 | 59, 54, 64 | 7,4 |
| Dasselbe, nur die Linie halten | 3 × 100 | 42, 45, 41 | 9,5 |
| Nichts tun | 3 × 60 | 8, 9, 8 | 8,8 |
| Alle frontal auf den Hauptort | 3 × 60 | 14, 7, 21 | 4,1 |
| Jedes Friedensangebot ausschlagen, mit Aufträgen | 3 × 100 | 63, 59, 64 | 13,7 |
| Beste von sieben festen Reihenfolgen, über alle drei Pläne des Gegners | 2 × 300 | 75, 74 | |
| Nach Lage, über dieselben drei Pläne | 2 × 300 | 78, 76 | |

| Was es ausmacht, General allein | Ergebnis bei 3 × 100 Kriegen |
|---|---|
| Kriegskasse Sparsam, Normal, Alles | 58, 65, 69 % |
| Kriegswille zu Beginn 55, 70, 80 | 31, 65, 82 % |
| Ein Ziel statt drei | 67 statt 65 %, aber nie ein voller Sieg |
| Zwei Ziele statt drei | 65 %, dafür 114 statt 70 volle Siege |
| Ohne Zange | 58 %, mit Aufträgen 71 % |
| „Frag mich“ überall: nie geantwortet, immer Ja, immer Warte | 64, 65, 66 %. Mit „Warte“ gibt es keinen vollen Sieg |
| Vorgaben: Zivilisten, Truppen, schnell | 64, 66, 66 % |
| Norden, Donau oder Süden übernommen und vergessen | 60, 48, 42 % |

- **Fragen je Krieg:** im Mittel 3,8, das sind 0,47 im Monat, höchstens acht. Nur wer jedes Angebot ausschlägt, wird öfter gefragt
- **Ausgänge** von 300 mit dem General: 70 Siege, 73 Teilerfolge, 105 Waffenstillstände, 52 Niederlagen
- **Aussicht:** Wo „Gelingt wohl“ steht, fallen in drei Monaten etwa drei von vier Orten, bei „Wird eng“ die Hälfte, bei „Scheitert wohl“ einer von vier. Eigene Orte mit „Hält wohl“ fallen unter Angriff in einem von acht Fällen
- **Selbst führen,** mit echten Gefechten, 12 gegen 12, Startwerte ab 80000. Dazu kam es in 202 von 400 Kriegen ohne und in 90 von 200 mit Aufträgen. Die Frage kam in einer Nachzählung in 87 von 89 Fällen sofort, sonst bleibt der Ortszettel

| Das Gefecht um Dreiwasser führt | gewonnene Gefechte von 202 und 90 | Krieg, General allein | Krieg, mit Aufträgen |
|---|---|---|---|
| niemand, es gibt keins | | 61 % | 77 % |
| der General | 123 und 65 | 66 % | 76 % |
| wer nur „Nach Plan“ drückt | 127 und 65 | 66 % | 78 % |
| wer es gut führt, durch die Speicher | 163 und 73 | 70 % | 79 % |
| wer es gut führt, über den Bahnhof | 154 und 78 | 69 % | 79 % |
| wer gleich aufgibt | 0 | 56 % | 69 % |

- Ohne Gefecht fiel Dreiwasser aus derselben Lage binnen zwei Monaten in 160 von 283 Kriegen, gezählt vor der letzten Änderung. Ein Gefecht, das der General führt, bringt ohne Aufträge 4 Punkte und mit Aufträgen nichts. Wer gut führt, hat 8 bis 9 Punkte mehr, mit Aufträgen noch 2, denn dann fällt die Stadt meist ohnehin. Ein Krieg ist also auch ohne Gefecht zu gewinnen
- **Nach dem Sieg fällt die Stadt immer:** 2803 von 2803 gewonnenen Gefechten, 12 gegen 12 wie oben, dazu 10 gegen 10 und 12 gegen 10 an Startwerten ab 500000. Vorher brachte ein Sieg nur 50 Punkte Fortschritt, und 31 von 951 Angriffen brachen danach noch ab, meist weil Verstärkung kam. Mit 60 Punkten wären es 21 gewesen. Der Unterschied für den ganzen Krieg ist klein: Gegenüber den 50 Punkten steigt das Ergebnis im Mittel um knapp einen Punkt
- **Kleine Besetzungen,** 300 weitere Kriege: Mit zwei gegen einen gewinnt der General eines von sieben, wer gut führt, zwei. Mit fünf gegen einen gewinnen beide fast immer. Deshalb steht vorher da, wenn es schwer wird. Zwei volle Verbände Infanterie ohne Artillerie gegen einen vollen haben keine Aussicht, in diese Lage kommt man auf der Karte aber kaum
- **Alle auf einmal nach vorn,** ohne Plan, gewinnt hier 76 von 145 Gefechten, der General 99, denn oft stehen fünf gegen einen
- **Rechenzeit,** vor der Nachprüfung: 0,03 bis 0,07 Tausendstelsekunden je Schritt, das Kriegsbild 0,1 je Abfrage

`tests/feldzugwerte.test.ts` hält diese Werte in Grenzen fest. Im normalen Lauf stehen nur vier Proben mit je 40 Kriegen und um 5 Punkte weiteren Grenzen.

### Vorlauf und Folgen

So kommt es in der gewöhnlichen Partie zum Krieg, und das bleibt danach. Nur in Westdeutschland und nur mit eigener Armee: Ohne Ja zur Armee verläuft jede Partie Schritt für Schritt wie ohne diesen Abschnitt, bis zum ersten Wahltag sowieso. Zahlen in `src/werte/krieg.ts`, Sätze in `streittexte.ts`, Regeln in `logik/streit.ts` und `logik/krieg.ts`. Gewürfelt wird nirgends.

**Worum es geht.** Der Verwalter Halmstätt hält die alten Depots im Wald und will am Waagehaus Zoll. Alles daran ist erfunden. Kein Krieg kommt ohne zwei eigene Klicks: Fordern und Ablehnen.

**Der Streit** beginnt 2 Monate nach dem Ja zur Armee mit Groll 35 und dem ersten Blatt. Nach 3 Monaten ohne Antwort verschwindet es, und es wird geredet. Der Kurs lässt sich jederzeit wechseln, bis er mobil macht. Beginnt ein zweiter Streit, gilt ein alter Zollvertrag nicht mehr, niemand zahlt doppelt.

| Kurs | Groll im Monat | Geld im Monat | Wohin er führt |
|---|---|---|---|
| Reden, gilt von selbst | 0 | 3 | nach 18 Monaten am Stück einigt ihr euch: kein Zoll mehr, die 3 Geld enden, die Depots behält er |
| Zahlen | −5 | 6 | bei 0 ist Ruhe, die Depots behält er |
| Fordern | +5 | 0 | ab 65 macht er mobil |

- **Einigung:** Gezählt wird ohne Unterbrechung. Wer zwischendurch zahlt oder fordert, fängt von vorn an. Karte, Zettel und Zeitleiste nennen den Monat von Anfang an
- **Jede neue Division** ärgert ihn einmal um 7. Ab 45 heißt es „Gespannt“, das ist nur Anzeige
- **Mobilmachung** ab Groll 65, nur bei „Fordern“, nur wenn du mindestens eine Division hast, und nicht in den letzten 16 Monaten vor einer Wahl: Dann wartet er ab, wer gewinnt. Drei Monate lang kommt je ein Verband dazu, aus 7 werden 10
- **Das zweite Blatt:** Reservisten rufen (40 Geld, Stimmung −2, zwei Verbände mehr), nur beobachten oder nachgeben. Reservisten und Nachgeben gehen auch danach noch, bis das Ultimatum kommt. Ohne Antwort ruft der General nach einem Monat die Reservisten, wenn danach 20 Geld bleiben
- **Übergabe:** Hast du während der Mobilmachung oder beim Ultimatum mindestens 13 Verbände, gibt er am nächsten Monatswechsel nach, ohne Schuss. Eine Division sind 4 Verbände, es braucht also alle drei und die Reservisten
- **Das Ultimatum** gilt einen Monat: unterschreiben oder ablehnen. Keine Antwort heißt ablehnen, aber die Uhr steht, solange es offen ist, und abgelehnt wird dann mit den Verbänden, die dastehen
- **Ansage:** Karte, Zettel und Zeitleiste sagen vorher, was in welchem Monat kommt, wenn alles so bleibt (`ausblick`). Sie rechnen mit denselben Regeln, auch mit den Divisionen, die bis dahin fertig werden
- **Danach** beginnt es nach 48 Monaten von vorn, nach einem Sieg oder einer Übergabe nie wieder. Wirst du abgewählt oder gestürzt, endet der Streit ohne Folgen, ein laufender Krieg geht bis zum Vertrag weiter

**Bedienung im Streit**
- **Die Streitkarte** liegt links oben, wo im Krieg die Karte des Generals liegt: Stufe, Groll mit der Marke, ab der er mobil macht, was als Nächstes kommt, dein Kurs. Sie ist offen, bis das erste Blatt beantwortet ist, danach klein. Wird es ernster, geht sie von selbst wieder auf. Der Pfeil klappt sie um, und das merkt sich der Browser. Reicht links die Höhe nicht für sie, die Beraterin und die Minister zusammen, bleibt sie klein. Reicht es dann immer noch nicht, sagt die Beraterin weniger, zuletzt wartet sie. Halb abgeschnittene Zeilen gibt es nicht
- **Der Zettel** rechts zeigt Groll mit Gründen, Stärken und jeden Kurs mit Preis und Folge. Er geht auf über die Karte, einen seiner Orte, die Zeile im Haushalt und den Termin in der Zeitleiste. Er hält die Uhr nicht an
- **Ein Blatt** ist die Nachricht selbst, es kommt keine Meldung dazu. 1 bis 3 antwortet, aber erst nach 0,7 Sekunden, damit kein Tempowechsel zur Antwort wird. Esc oder „Später“ legt es weg, die Karte sagt dann, dass eine Frage wartet, und holt es zurück. Steht die Uhr, rückt der Wald neben das Blatt und danach zurück, außer du hast die Karte inzwischen selbst bewegt. Ein weggelegtes Blatt liegt nach dem Laden wieder da
- **Ablehnen** führt ohne Zwischenschritt in den Kriegsrat. Bei einer Übergabe liegt das Bilanzblatt da, ohne Opferzahlen, weil es keine gibt
- **Jeder Preis steht dort, wo man entscheidet:** Beide Blätter und der Zettel nennen das Geld im Monat, den Preis bei den Leuten und was danach kommt, auch für den, der verliert. Das Bilanzblatt sagt unter „Danach“, wer wem wie viel zahlt, wie viele Punkte es bringt oder kostet und bis wann. Am Tisch steht dieselbe Zeile schon vor der Unterschrift
- **Der Stein** lässt sich anklicken und steht ein Jahr nach dem Vertrag als Termin in der Zeitleiste

**Der Krieg im Land**
- **Kriegskasse** aus dem Haushalt: Sparsam 8, Normal 16, Alles 24 Geld im Monat, nach Steuern und Ausgaben. 20 bleiben immer daheim. Fehlt etwas, kommt an der Front anteilig weniger Geld und Material an. Jeder Krieg beginnt mit Normal. Eine andere Stufe gilt ab der nächsten Zahlung
- **Stimmung** −3 bei allen, in Bayern −6. Wünsche nach dem ersten Wahlsieg zählen so lange nur halb. Die Vorhersage zur Wahl rechnet höchstens ein halbes Jahr Krieg voraus
- **Stillstand:** Im Umkreis von drei Feldern um einen umkämpften oder verlorenen Ort arbeitet niemand
- **Trümmer:** Fällt ein Ort, werden die nächsten Häuser im selben Umkreis zu Ruinen, höchstens drei, nach einem abgewehrten Angriff höchstens eins. Regierungssitz und Lager trifft es nicht. Das gilt auch nach einem Gefecht, das du selbst geführt hast
- **Verluste:** Der Gefechtsbericht zählt nur, wer unter dir gekämpft hat, mit Verwundeten. Karte und Bilanz zählen die Gefallenen aller Truppen seit Kriegsbeginn. Liegt das Blatt nach dem Gefecht da, sagt eine Zeile genau das
- **Ruhe daheim:** Ab der Mobilmachung kommen keine neuen Akten, außer ernsten, keine große Frage und kein Scherz. Solange ein Blatt des Streits oder die Bilanz daliegt, scherzt auch sonst niemand, und links meldet sich keiner

| Was bleibt | Stimmung bis zum nächsten Wahltag, höchstens 36 Monate | Geld im Monat |
|---|---|---|
| Sieg | +4 | er zahlt 10, vier Jahre |
| Teilerfolg | +3 | er zahlt 5, vier Jahre |
| Waffenstillstand | +1 | nichts |
| Niederlage | −4 | du zahlst 6, vier Jahre |
| Übergabe | +2 | nichts |
| Beim Ultimatum unterschrieben | +2, am Tag der Unterschrift −4 | du zahlst 6, vier Jahre |
| Vorher nachgegeben | +2, am Tag der Unterschrift −2 | du zahlst 6, zwei Jahre |
| Freigekauft | +2 | nichts mehr |
| Nach langem Reden geeinigt | +1 | nichts mehr |

- **Heimkehr:** Drei Monate nach dem Vertrag kommen die Verwundeten heim, und in Bayern suchen 5 Einwohner mehr eine Wohnung. Der Text sagt „viele“
- **Maßstab:** Ein Einwohner steht für rund 100.000 Menschen, Soldaten und Tote sind einzeln gezählt. Gab es Gefallene, nennen Geschichtsbuch und Chronik die Einwohner deshalb nur als Veränderung („Einwohner +51 %“). Das laufende Spiel, der Wahlabend und das Büro bleiben bei ihren Zahlen
- **Halmstätt meldet sich noch zweimal,** ohne etwas zu fragen. Nach 6 Monaten schreibt er einen Brief, je Ausgang einen anderen: Sieg, Teilerfolg, Waffenstillstand, Niederlage, Übergabe, Zollvertrag, Freikauf, Einigung. Er kommt wie eine Ansichtskarte, und ein Klick fährt zum Waagehaus. Wer in diesem Monat lädt, findet ihn noch einmal vor. Bei „Wenig“ steht er nur in der Chronik. Nach 16 Monaten besucht ihn die Zeitung
- **Leben im Wald:** Einen Monat nach einem Ende ohne Schuss, nach einem Krieg mit der Heimkehr, rauchen die Schornsteine, neben Dreiwasser ist Markt, und Wagen und Leute sind zwischen den Orten unterwegs. Die Schranke am Waagehaus steht offen, nur nach einem Waffenstillstand und einer Niederlage bleibt sie unten
- **Der Stein** am Fluss zählt die Toten aller Kriege, auf beiden Seiten und unter denen, die nur dort wohnten. Er bleibt für immer
- **Vor der nächsten Wahl** hält dir die Gegenkandidatur einen verlorenen Krieg oder den Zoll vor, und im Radio zählt, was wirklich war (Abschnitt 18)
- **Am Wahlabend** steht ein Krieg immer bei der Kurve deiner Zustimmung, vom ersten Schuss bis zum Vertrag, auch wenn sich in dieser Zeit wenig bewegt hat. Ein Streit ohne Schuss steht nur da, wenn sich dabei etwas bewegt hat
- **Älterer Spielstand:** Ein Krieg, der vor dieser Fassung zu Ende ging, wirkt nicht nach. Ein laufender geht weiter und kostet ab jetzt Geld
- **Kaputter Spielstand:** Ein Streit ohne Armee, ein Krieg mit unbekanntem Ausgang und alles andere, das nicht zusammenpasst, fällt beim Laden weg. Die Partie geht ohne den Streit weiter

**Was man davon liest.** Jede dieser Ausgaben gibt es je Streit oder Krieg höchstens einmal, und in dem Monat verdrängt sie den Lagebericht. Die Texte stehen in `presse.ts`, entschieden wird es in `vomStreit` in `logik/presse.ts`.

| Schlagzeile | Wann |
|---|---|
| Wem gehört der Wald? | Der Groll erreicht „Gespannt“, höchstens alle 48 Monate |
| Kein Schuss gefallen, Es bleibt beim Zoll | im Monat nach Übergabe oder Zollvertrag. Freikaufen steht nicht in der Zeitung |
| Es ist Krieg | am ersten Monatswechsel im Krieg |
| Der erste Zug mit Verwundeten, Post von der Front | nach zwei und nach vier Monaten, wenn dann noch gekämpft wird |
| Der Frieden, mit eigenem Satz für gut, offen und schlecht | im Monat nach dem Vertrag |
| Einig im Wald | im Monat nach einer Einigung durch langes Reden |
| Sie kommen heim, Ein Jahr danach | drei und zwölf Monate nach dem Vertrag, ohne Anzeige daneben |
| Besuch im Waagehaus | 16 Monate nach jedem Ausgang, ohne Anzeige daneben |

„Es ist Krieg“ und der Frieden kommen sofort an den Rand der Karte, die Heimkehr wie jede große Schlagzeile. Der Zug, das Jahr danach, der Besuch bei Halmstätt und „Einig im Wald“ warten nicht auf den Abstand von drei Monaten, denn sonst sähe sie kaum jemand. „Wem gehört der Wald?“, Übergabe, Zollvertrag und Feldpost liegen nur im Büro, denn Karte oder Blatt haben es schon gesagt. Bei „Viel“ gilt das auch für die Einigung, dort meldet sie ein Streifen. Musste eine Zeitung hinter Blättern warten, kommt sie höchstens einen Monat später, sonst liegt sie nur noch im Büro.

**Wer etwas dazu sagt.** Wird es gespannt, während du forderst, meldet sich der Minister für Inneres, nach der Heimkehr der für Wirtschaft, je zwei Monate lang und jeder im eigenen Ton. Die Beraterin rät zum Fordern, wenn deine Armee bis zum Ultimatum mit den Reservisten für eine Übergabe reicht, und je neuer Division nur zwei Monate lang.

**Was man davon sieht.** Mit dem Streit kommt die Linie in den Wald, und die fünf Orte dort haben Haus, Fahne und Schild in der Farbe dessen, dem sie gehören. Das bleibt auch danach so. Daheim bekommen die Orte an der Grenze erst ab „Gespannt“ Fahne und Schild, und wenn alles vorbei ist, hängt dort nichts mehr. Im ersten Monat des Kriegs und in dem Monat, in dem die Verwundeten heimkommen, stehen Leute in kleinen Gruppen an dem Gleis, das Regensburg am nächsten liegt. Sie winken nicht, und im Umkreis von acht Feldern zieht dann kein Verein und redet keine Gegenkandidatur. Der Stein steht auf der Wiese bei Dreiwasser. Ortsschilder weichen überall auf der Karte den Fenstern aus. Wäre eins trotzdem zu mehr als einem Viertel verdeckt, fehlt es ganz.

**Zeitplan** bei einem Ja in Monat 47 und gleichem Fordern: Streit in 49, Mobilmachung 54, Ultimatum 57, Krieg 57 oder 58, Ende im Mittel 65, Wahl 78.

**Gemessen** an 221 Partien je Reihe, Startwerte 3 200 000 + 617 · i für i von 0 bis 223, drei verloren schon die erste Wahl. Gespielt wird mit Kabinett, einmal im Monat dem Rat der Beraterin und dem Fernsehturm. Verglichen wird das Ergebnis der zweiten Wahl mit derselben Partie und einem Nein zur Armee, ein Sturz zählt als 0. An diesen Startwerten wurde nur eine Zahl gestellt: Die Übergabe brachte 3 Punkte und bringt jetzt 2. Damals führte Reden noch nirgendwohin. Was die Einigung daran ändert, steht in der Nachmessung darunter.

| Spielweise, Ja in Monat 35 bis 48 | Zweite Wahl gewonnen | Punkte gegen Nein | Ausgang |
|---|---|---|---|
| Nein zur Armee | 112, das sind 51 % | | |
| Nur reden, noch ohne Einigung | 98, 44 % | −2,2 | kein Krieg |
| Zahlen | 132, 60 % | +0,3 | 221 freigekauft |
| Fordern, nach der Mobilmachung nachgeben | 108, 49 % | −0,9 | 219 Verträge |
| Fordern, beim Ultimatum unterschreiben | 112, 51 % | −1,0 | 219 Verträge |
| Gleich fordern, 10 gegen 10, General führt | 112, 51 % | −2,2 | 38 Siege, 40 Teilerfolge, 93 Waffenstillstände, 48 Niederlagen |
| Dasselbe mit Aufträgen | 125, 57 % | −0,6 | 41, 66, 76 und 36 |
| Fordern ab der zweiten Division, 12 gegen 10, General führt | 135, 61 % | +0,4 | 62, 65, 74 und 11, neunmal nichts mehr vor der Wahl |
| Dasselbe mit Aufträgen | 135, 61 % | +0,5 | 79, 66, 60 und 6, einer lief noch, neunmal nichts mehr |
| Fordern ab der zweiten Division, Reservisten | 130, 59 % | +0,5 | 196 Übergaben, 16 Kriege, neunmal nichts mehr |

| Spielweise, Ja gleich nach dem Sieg | Zweite Wahl gewonnen | Punkte gegen Nein |
|---|---|---|
| Nur reden, noch ohne Einigung | 119, 54 % | +0,1 |
| Zahlen | 141, 64 % | +2,0 |
| Gleich fordern, 10 gegen 10, ohne und mit Aufträgen | 113 und 122, 51 und 55 % | −0,6 und +0,2 |
| Fordern ab der zweiten Division, 12 gegen 10, ohne und mit Aufträgen | 146 und 155, 66 und 70 % | +2,4 und +3,7 |
| Fordern ab der zweiten Division, Reservisten | 151, 68 % | +2,5 |

- **Gegenprobe zur Übergabe:** An 111 Partien, an denen nichts gestellt wurde (i von 224 bis 335), gewann sie 68 zweite Wahlen nach einem Ja in Monat 35 bis 48 und 68 nach einem frühen Ja, je 61 %. Mit 3 Punkten waren es an den ersten 221 Partien nach einem frühen Ja 165, also 75 %
- **Kein Weg ist immer der beste.** Unter acht Wegen mit Ja in Monat 35 bis 48 war am häufigsten, in 44 von 221 Partien, der Krieg 10 gegen 10 mit Aufträgen vorn, dann der mit 12 gegen 10 mit 42, Zahlen mit 38, die Übergabe mit 32 und das Nein mit 28. Nur reden lag viermal vorn, nach der Nachmessung in 19 von 159 Partien
- **Was ein Ende ausmacht,** über alle Kriege mit frühem und spätem Ja: ein Sieg 4,6 Punkte mehr als das Nein, ein Teilerfolg 1,6 mehr, ein Waffenstillstand 0,6 weniger, eine Niederlage 7,0 weniger
- **Eine Niederlage kündigt sich an:** In allen 101 Niederlagen nach einem Ja in Monat 35 bis 48 stand der Kriegswille vorher unter 50, in der Mitte fünf Monate lang, mindestens drei Wochen
- **Rechtzeitig:** Jeder der 219 Kriege nach gleichem Fordern war vor dem Wahltag zu Ende, mit 12 gegen 10 waren es 211 von 212. Die Kasse fiel nie unter 0. Was die Karte bei „Fordern“ für den nächsten Schritt nannte, kam in allen 438 Fällen genau in diesem Monat. Bei „Zahlen“ rechnet sie Divisionen mit, für die gerade das Geld fehlt, denn jede verlängert den Streit: In 194 von 221 Partien stimmte der Monat genau, sonst war es ein bis drei Monate früher vorbei, nie später
- **Nah am Rand:** An den ersten 112 Partien allein lagen Nachgeben und Unterschreiben bei 45 % und Reden bei 40 %. So kleine Unterschiede können bei 112 Partien Zufall sein, deshalb wurde verdoppelt und nicht gestellt. Reden blieb auch danach der schwächste Weg, deshalb gibt es jetzt die Einigung

**Nachmessung mit der Einigung** an 159 Partien je Reihe, Startwerte 3 500 000 + 617 · i für i von 0 bis 159, eine verlor schon die erste Wahl. Ja in Monat 35 bis 48, sonst wie oben. Hinter den Punkten steht der Standardfehler, der Anteil gewonnener Wahlen schwankt bei so vielen Partien um etwa 4 Prozentpunkte.

| Spielweise | Zweite Wahl gewonnen | Punkte gegen Nein |
|---|---|---|
| Nein zur Armee | 93, das sind 58 % | |
| Nur reden, ohne Einigung | 85, 53 % | −1,1 ± 0,7 |
| Nur reden, Einigung nach 18 Monaten | 98, 62 % | +0,1 ± 0,7 |
| Zahlen | 106, 67 % | +1,2 ± 0,6 |
| Fordern, nach der Mobilmachung nachgeben | 86, 54 % | −1,4 ± 0,7 |
| Fordern, beim Ultimatum unterschreiben | 90, 57 % | −1,0 ± 0,6 |
| Gleich fordern, 10 gegen 10, General führt | 88, 55 % | −1,1 ± 0,8 |
| Dasselbe mit Aufträgen | 94, 59 % | −1,3 ± 0,8 |
| Fordern ab der zweiten Division, Reservisten | 102, 64 % | +0,7 ± 0,7 |

Die Einigung kam in allen 159 Partien, meist in Monat 67 oder 68, also ein knappes Jahr vor der Wahl. Gestellt wurden an diesen Startwerten zwei Zahlen: die Dauer (12, 18 und 24 Monate brachten mit 2 Punkten Stimmung 65, 64 und 60 %) und die Stimmung (2, 1 und 0 Punkte brachten bei 18 Monaten 64, 62 und 58 %). Gewählt sind 18 Monate und 1 Punkt. Reden liegt damit zwischen Nachgeben und Zahlen. Nach einem Ja gleich nach dem Sieg gewann Reden 101 Wahlen (64 %, +0,3 ± 0,9), Zahlen 111 (70 %, +2,1 ± 0,7).

**Dreiwasser selbst geführt, mitten in der Partie.** Dieselben 221 Partien, verzweigt erst dort, wo die Frage kommt. Gut geführt heißt: durch die Speicher, mit Feuerschutz.

| Krieg | Gefechte | Ohne Gefecht | General führt | Gut geführt | Gleich aufgegeben |
|---|---|---|---|---|---|
| 10 gegen 10, zweite Wahl gewonnen | 77 | 51 % | 52 % | 52 % | 47 % |
| dasselbe mit Aufträgen | 94 | 57 % | 56 % | 57 % | 53 % |
| 12 gegen 10 | 49 | 61 % | 60 % | 62 % | 60 % |
| dasselbe mit Aufträgen | 83 | 61 % | 60 % | 60 % | 59 % |
| Siege und Teilerfolge, 10 gegen 10 | 77 | 78 | 82 | 88 | 57 |
| dasselbe mit Aufträgen | 94 | 107 | 109 | 119 | 77 |

Das Gefecht macht also den Frieden besser und die Wahl kaum. Aufgeben kostet beides.

**Was es dir abverlangt,** gezählt an 215 bis 219 der Partien, vom Tag der Armeefrage bis nach der zweiten Wahl, im Mittel 2,8 Jahre:

| | Fragen im Jahr | dazu Blätter ohne Frage im Jahr | Monate mit mehr als zwei Fragen, alle Partien zusammen |
|---|---|---|---|
| Nein zur Armee | 1,5 | 0 | 0 |
| Reden oder Zahlen | 1,8 | 0 | 0 |
| Übergabe | 2,3 | 0,4 | 0 |
| Krieg 10 gegen 10, General führt | 3,7 | 0,4 | 1 |
| Krieg 12 gegen 10, General führt | 3,5 | 0,4 | 3 |
| Krieg 10 gegen 10, Dreiwasser selbst | 3,6 | 0,6 | 1 |

Dazu kommt in jeder Reihe gut zweimal im Jahr der Lagebericht. Ein Monat mit drei Fragen ist meist das Ultimatum, gleich danach der Kriegsrat und die erste Frage von der Front. Zählt man Blätter ohne Frage mit, sind es in der Reihenfolge der Tabelle 8, 16 und 18 Monate in je rund 215 Partien, und nie liegen mehr als vier in einem. Mehr als 15 Fragen hatte keine Partie.

**Rechenzeit,** zwölf der Partien in Node, nicht im Browser: ein Schritt ohne Armee im Mittel 0,34 Tausendstelsekunden, im Streit 0,32 bis 0,34, im Krieg 0,44. Der längste dauerte ohne Armee 31, im Krieg 23.

**„Feldzug 1954“,** 48 Kriege mit dem General, Startwerte wie oben: 48 von 48 zweiten Wahlen gewonnen, im Mittel 63,9 %, 7 Siege, 18 Teilerfolge, 13 Waffenstillstände, 10 Niederlagen. Nie unter 0 Geld. Auch wer das Gefecht um Dreiwasser aufgibt, gewinnt hier die Wahl.

`tests/kriegsmass.test.ts` spielt im normalen Lauf zwölf Partien auf drei Wegen nach. Die Grenzen sind weit, denn zwölf Partien zeigen nur, ob etwas grob verrutscht ist.
