# Spielplan: Aufbau, Staat und Weltpolitik

Arbeitstitel: **Eiserne Jahre**
Stand: 30.12.2026

**Das nächste Ziel ist die erste spielbare Version, „Westdeutschland 1950“ (kurz V1).** Umfang und Fertig-Kriterium stehen am Anfang von Abschnitt 8, die Arbeitspakete am Anfang von Abschnitt 10. Alles andere wartet, bis V1 fertig ist.

| Datei | Inhalt |
|---|---|
| `REGELN.md` | Zahlen, Zeiten und Ablauf |
| `WELT.md`, `STAATEN.md` | Weltkarte, Länder, Spannungen, Handelsrouten, nichtstaatliche Akteure, neue Staaten |
| `STAAT.md` | Präsidentenbüro, Institutionen, Ämter, Minister und Geld |
| `POLITIK.md` | Staatsform, Volk, Wahlen, Presse, Diplomatie und Spionage |
| `MILITAER.md` | Einheiten, Stadtschlachten, Moral, Gefangene, Technik, Urteil der Welt |
| `ERWEITERUNGEN.md` | Zusatzideen, die noch nicht entschieden sind |
| `IDEEN-2026-12-29.md` | Entscheidungen von Finn, auf denen alle Dateien beruhen |
| `IDEENSTAND.md` | Abgleich: Welche Idee ist gebaut, welche kommt wann, welche fehlte im Plan |

Dieser Plan sagt, was gebaut wird und in welcher Reihenfolge. Zahlen und Einzelheiten stehen in den anderen Dateien. Nennt eine davon für einen Baustein eine andere Etappe, gilt dieser Plan. In `IDEEN-2026-12-29.md` gehen jüngere Kapitel den älteren vor. Was dort Entscheidung oder Wunsch von Finn ist, steht hier im Plan. Die vier Bausteine aus `ERWEITERUNGEN.md` (Nr. 16 bis 19) haben jetzt die Pakete 7.17, 8.19, 9.3 und 4.23, ihr Umfang dort ist ein Vorschlag. Vorschläge zur Umsetzung und Zahlen aus den Kapiteln 48 bis 67 sind ungetestet und nur Startwerte. Überall, wo dort noch „2D“ steht (Kapitel 6, 29, 39 und die Folgen am Ende), gilt deshalb der 3D-Stil aus Kapitel 47. Werte mit dem Vermerk „Startwert“ sind Vorschläge und noch nicht im Spiel getestet.

## 0. Leitlinie: Spielspaß und Sinn zuerst

> Spielspaß und Sinn stehen im Vordergrund. Es darf nie langweilig werden, und trotzdem ist es ein Endlosspiel.

Dieser Satz von Finn steht über allen anderen Regeln. Das folgt daraus:

| Grundsatz | Was er im Spiel heißt |
|---|---|
| Immer etwas Sinnvolles zu tun | Du kannst jederzeit selbst etwas anpacken: bauen, reisen, Gesetze, Aufgaben für Minister. Das Spiel fragt dich nur, wenn es wirklich wichtig ist. Nach der ersten Partie war die alte Vorgabe, alle 1 bis 3 Minuten eine Wahl zu stellen, zu viel |
| Keine Fleißarbeit | Was sich wiederholt, gibst du an Minister, Generäle und Ämter ab |
| Herausforderung wächst mit | Je mächtiger du wirst, desto größer und anders werden die Probleme |
| Überraschungen mit Logik | Verrat und Krisen kommen unerwartet, sind im Rückblick aber erklärbar. Nie reiner Zufall |
| Geschichten entstehen von selbst | Personen haben Charakter, Gedächtnis und eigene Ziele |
| Jede Wahl hat Gewicht | Folgen sind spürbar und selten nur gut oder nur schlecht |
| Immer ein nächstes Ziel | Meilensteine, Szenarioziele, Rangliste und Vermächtnis geben jederzeit einen Grund weiterzuspielen |
| Erst die Grundlage | Ein System kommt erst, wenn das steht, worauf es aufbaut |
| Im Zweifel streichen | Was Tiefe bringt, aber keinen Spaß macht, wird vereinfacht oder weggelassen |

**Prüfung am Ende jeder Etappe (Startwerte):** eine Testpartie von 60 Minuten bei Normaltempo. Zwischen zwei echten Entscheidungen liegen nie mehr als 3 Minuten, und keinen Handgriff muss man mehr als dreimal hintereinander machen, ohne ihn abgeben zu können. Sonst ist die Etappe nicht fertig. V1 wird mit drei vollen Durchgängen vom Start bis zur Wahl geprüft. Dort gilt die erste Hälfte, denn abgeben kannst du Arbeit erst danach (Paket N2, dann Etappe 4).

## 1. Das Spiel in vier Sätzen

Du übernimmst 1950 ein echtes Land mit Städten, Betrieben und Sorgen, entweder als gewählter Regierungschef oder als eingesetzter Machthaber. Du baust deine Hauptstadt Haus für Haus aus und wieder auf, siehst jede Ware auf ihrem Weg und regierst zugleich ein Land auf der echten Weltkarte. Die anderen Staaten verfolgen eigene Ziele: Sie handeln, drohen, verbünden sich, verhängen Sanktionen und führen Krieg. Ein festes Ende gibt es nicht: Anführer kommen und gehen, die Geschichte urteilt über sie, und nach einem Sturz spielst du mit dem Nachfolger weiter oder kämpfst dich zurück.

## 2. Was feststeht

**Spielart**
- Aufbauspiel mit Warenketten und sichtbaren Trägern am PC, in Echtzeit, im Browser
- Einzelspieler gegen Bots, kein Online-Modus
- Drei gleichwertige Kerne: Wirtschaft, Politik und Krieg
- Endlosspiel ohne festes Ende, mit Meilensteinen und Vermächtnis
- Keine feste Geschichte, aber andere Staaten handeln von sich aus. Bots dürfen nicht dumm wirken und schummeln nie
- Zuerst eine kleine, runde Version: Westdeutschland 1950

**Welt**
- Echte Weltkarte mit den Ländern und Grenzen von 1950, echten Flüssen, Rohstoffen und Meerengen
- Alle rund 80 Staaten von 1950 handeln selbst, keiner ist Kulisse. Jeder hat eine Führungsperson mit Charakter, Zielen und Gedächtnis
- Politiker, Parteien und Firmen sind erfunden. Echte Personen dienen nur als Inspiration: gemischt, mit Erfundenem verbunden und nie eindeutig erkennbar (`WELT.md`, Abschnitt 9)
- Die Spannungen von 1950 sind angelegt. Was daraus wird, entsteht im Spiel
- Flüsse, Handelsrouten, Energie und Infrastruktur machen Staaten unterschiedlich stark
- Föderationen, Kulturen und neue Staaten, die anerkannt werden müssen
- Jeden Staat anpassen und eigene Szenarien bauen können

**Dein Staat**
- Start in einem fertigen Land mit eigenem Szenario, nicht bei null
- Wahl beim Start: Demokratie oder Diktatur. Der Wechsel ist später möglich
- Ein eigenes Volk aus Gruppen, dessen Rückhalt man verlieren kann
- Eigene Gesetze, Parlament, Parteien, Wahlen und Presse
- Präsidentenbüro, Institutionen und Ämter, die man baut, ausbaut und verlegt
- Minister, Generäle und ein Geheimdienstchef mit nachvollziehbarer Loyalität. Jeder Bereich lässt sich abgeben und jederzeit zurückholen
- Jährlicher Haushalt, mehrere Steuern, Schulden, Inflation und Schwarzmarkt
- Ein Sturz ist kein Ende: Rückkehr aus Opposition, Untergrund oder Exil

**Macht nach außen**
- Politisch handeln können, ohne gleich Krieg zu führen: Deals, Erpressung, Spionage
- Verhandlungen zwischen Staatschefs, geheime Verträge, Sanktionen
- Konzerne, Rebellen, Söldner, Organisationen, Medien und Bewegungen handeln mit
- Städte werden in Vierteln erobert, mit Moral und Kriegsgefangenen. Gebiet muss man danach auch halten
- Ein eigener Spielstil ohne Frontalangriff: einkesseln, Lieferwege kappen, sabotieren, täuschen
- Volle Auswahl an Einheiten an Land, in der Luft und auf See, auch Flugzeugträger
- Angriffe werden von anderen Staaten nachvollziehbar verurteilt
- Technik, die über die Jahrzehnte wächst, und ein Wettlauf um Großprojekte

**Aussehen und Gefühl**
- Eine drehbare 3D-Karte. Karte, Städte und Schlachten haben denselben 3D-Stil: klare Formen, stimmige Farben, weiches Licht, sichtbare Bewegung
- Flüssiges Spielen geht vor Effekten. Grafikstufen helfen schwächeren Rechnern
- Das Präsidentenbüro ist das Hauptmenü, Zeitungen bringen die Nachrichten
- Farben, Menüs und Musik altern mit den Jahrzehnten
- Viel Tiefe ohne Überforderung: Jeder wichtige Wert erklärt sich, jede Wahl zeigt ihre Folgen vorher
- Spannung und ruhige Aufbauzeit wechseln sich ab, Figuren erinnern sich an deine Taten
- Alles, was sich auf der Karte bewegt, spiegelt echte Werte
- Trophäen, Wahrzeichen und versteckte Späße, nur mit eigenen Anspielungen

## 3. Zeit und Epochen

Die Partie beginnt 1950. Jede Epoche bringt neue Technik, ein neues Leitmedium und eine eigene Lage:

| Epoche | Lage | Leitmedium | Technik |
|---|---|---|---|
| 1950er, Wiederaufbau | Wohnraum, Nahrung, umstrittene Grenzen | Radio | Panzer, Propellerflugzeuge, erste Jets, erste Atombomben nur per Bomber |
| 1960er, Wettlauf | Industrie, Blöcke, Unabhängigkeit der Kolonien | Fernsehen | Raketen aller Reichweiten, Atom-U-Boote, Satelliten, Raumfahrt |
| 1970er, Krise | Öl wird knapp, Proteste, Embargos | Fernsehen | Kampfhubschrauber, Präzisionswaffen, Spionagesatelliten |
| 1980er, Umbruch | Hochrüstung oder Entspannung | Fernsehen über Grenzen hinweg | Marschflugkörper, Raketenabwehr |
| 1990 bis 2009, Vernetzung | offene Märkte, Fabriken wandern ab, neue Mächte | Internet | Internet, Drohnen, Cyberangriffe, Tarnkappenflugzeuge |
| 2010 bis 2029, Plattformen | große Netzkonzerne, gespaltene Gesellschaften | soziale Medien | soziale Medien, Drohnenschwärme |
| 2030 bis 2060, Umbruch | Maschinen übernehmen Arbeit, das Klima schlägt zurück | Netz überall | künstliche Intelligenz, Robotik |

Die Lage einer Epoche ist eine Neigung, kein Drehbuch. Eine Ölkrise kommt nur, wenn Öl wirklich knapp wird.

Zuerst wird 1950 bis 1990 vollständig gebaut, spätere Epochen kommen Stück für Stück dazu. Der Kalender hält trotzdem nie an: Bis dahin läuft die Partie nach 1990 mit der Technik der 1980er weiter. Geplant ist vorerst bis 2060 (Etappe 13, `WELT.md`, Abschnitt 17). Danach läuft sie mit der Technik der letzten Epoche weiter. Im Takt des Testlaufs sind es von 1950 bis 2060 rund viereinhalb Stunden bei Normaltempo.

## 4. Spielablauf

### Der Start

1. **Land wählen.** Jedes Land hat ein Szenario mit einer Lage, die aus seiner echten Situation 1950 kommt, und eigenen Zielen (`WELT.md`)
2. **Weg zur Macht wählen.** Gewählt in einer Demokratie oder eingesetzt als Machthaber einer Diktatur
3. **Übernehmen.** Häuser und Betriebe stehen schon, je nach Szenario liegt manches in Trümmern. Du baust aus und wieder auf
4. **Startprobleme (ab Etappe 5).** Dazu können begründete Sorgen kommen wie Flüchtlinge, Schulden, Seuche, Streiks oder Putschgefahr

In V1 entfallen die ersten beiden Schritte: Du bist gewählter Kanzler von Westdeutschland. Eine Diktatur gibt es dort noch nicht.

### Der Rhythmus

| Zeitraum | Was du tust |
|---|---|
| Jede Minute | Gebäude setzen, Engpässe lösen, Wege und Vorräte im Blick behalten |
| Wann du willst | Selbst eingreifen: Gesetz, Reise, Angebot, Aufgabe für einen Minister, Befehl |
| Alle paar Monate | Eine große Frage, die auf deinen Tisch gehört. Den Alltag erledigen deine Minister, und wie oft sie fragen, stellst du ein |
| Einmal im Spieljahr | Rangliste und Ziele prüfen, ab Etappe 7 den Haushalt verteilen |
| Alle paar Jahre | Wahl oder Machtprobe, Krieg und Frieden, Großprojekt |
| Über Jahrzehnte | Nachfolger aufbauen, neue Epoche, Vermächtnis |

Pause und drei Geschwindigkeiten sind immer verfügbar. Du kannst jederzeit speichern und so lange spielen, wie du willst.

### Meilensteine statt Spielende

Ein Meilenstein bringt eine Meldung, Ansehen und einen Eintrag im Geschichtsbuch. Danach geht es weiter. Alle Schwellen sind Startwerte.

| Weg zur Größe | Meilenstein | Ab Etappe |
|---|---|---|
| Wiederwahl | Westdeutschland: nach 30 Monaten im Amt bestätigt | V1 |
| Szenario | Die eigenen Ziele deines Landes, zum Beispiel „Österreich wird frei und neutral“ | 3 |
| Weltmacht | 10, 25 und 40 % aller Weltregionen, eigene und abhängige Staaten zusammen | 5 |
| Wirtschaftliche Supermacht | 24 Monate lang die größte Wirtschaftskraft der Welt | 5 |
| Bündnisführer | Vorsitz in einem Bündnis mit mindestens acht Staaten | 5 |
| Stimme der Welt | mit Zweidrittelmehrheit zum Vorsitz des Weltrats gewählt | 5 |
| Großer Aufstieg | ein Kleinstaat kommt unter die ersten zehn der Rangliste | 5 |
| Rückkehr | nach einem Sturz aus Untergrund oder Exil wieder an der Macht | 8 |
| Wettlauf | Erster auf dem Mond, zwei Großprojekte als Erster vollendet | 9 |
| Kulturelle Strahlkraft | 24 Monate lang das beliebteste Land der Welt, durch Film, Sport und Raumfahrt | 10 |
| Drehkreuz des Welthandels, ab 1990 | 24 Monate lang läuft mehr Handel durch dein Land als durch jedes andere | 13 |
| Führende Digitalmacht, ab 2010 | 24 Monate lang nutzt ein Drittel der Welt Netze aus deinem Land | 13 |
| Anführer der Energiewende, ab 2030 | Mindestens die Hälfte deines Stroms kommt aus Wind und Sonne, und drei Staaten übernehmen deine Technik | 13 |

Bots erreichen dieselben Meilensteine. Was es nur einmal gibt, bekommt der Erste. Eine **Rangliste der Welt** zeigt laufend, wer am mächtigsten, reichsten und beliebtesten ist.

### Niederlagen beenden ein Amt, nicht die Partie

| Was passiert | Wie es weitergeht | Ab Etappe |
|---|---|---|
| Abwahl | In V1 beginnst du neu oder spielst ohne Wahlen weiter. Mit V1.26 kommt ein dritter Weg dazu: 12 Monate Opposition, dann eine Neuwahl. Am Ende jeder Amtszeit steht das Urteil der Geschichte im Buch (N4, gebaut). Später übernimmt ein Nachfolger Land, Schulden und Verträge (6b.7). Ab Etappe 6b gibt es die volle Opposition | V1 und 3 |
| Umsturz, später auch Putsch | Heute beginnst du neu oder spielst ohne Wahlen weiter. Urteil und Nachfolger kommen wie oben, ab Etappe 8 kannst du stattdessen als Gestürzter weiterspielen | V1, dann 6b und 8 |
| Hauptstadt erobert | Du musst um Frieden bitten, verhandelst die Bedingungen selbst und regierst unter Auflagen weiter. Mit Ausweichsitz (ab Etappe 8) kämpfst du von dort weiter | 4 |
| Kapitulation | Bis Etappe 8 behält jeder Verlierer mindestens eine Region, auch Bots. Danach kann ein Land ganz besetzt werden, und seine Regierung geht ins Exil (Startwert) | 4 |
| Tod oder Rücktritt | Der Nachfolger, den du aufgebaut hast, übernimmt | 6 |
| Staatsbankrott | Sparprogramm, Streiks, Auflagen der Geldgeber | 7 |

**Vermächtnis:** Am Ende jeder Amtszeit bewertet die Geschichte den Anführer nach seinen Taten, zum Beispiel als Befreier, Reformer, Diktator oder Kriegstreiber. Das Urteil nennt Gründe und steht dauerhaft im Geschichtsbuch.

**Erbfolge (6):** In der Demokratie kommt der Nachfolger aus Partei und Wahl. In der Diktatur bestimmst du ihn selbst, und er kann ungeduldig werden. So läuft eine Partie über Generationen.

### Nach dem Sturz

Wer die Macht verliert, kann bei seiner Figur bleiben und aus dem Nichts wieder aufsteigen. Einzelheiten stehen in `POLITIK.md`, Abschnitt 9.

- **Opposition (kurz in V1.26, voll in 6b):** In Westdeutschland regiert zuerst nur 12 Monate lang die Gegenseite, und du hast jeden Monat eine Aktion. Ab 6b fragst du nach einer Abwahl im Parlament, wirbst um Regionen und nutzt Fehler der neuen Regierung. Dazu kannst du eine friedliche Bewegung gründen, die mit Kundgebungen und Unterschriften Druck macht. Die nächste Wahl entscheidet, danach wählst du neu, ob du dranbleibst
- **Nach Putsch, Revolution oder verlorenem Krieg (8):** Du fliehst ins Exil, tauchst im eigenen Land unter oder landest im Gefängnis, aus dem du nach spätestens 12 Monaten herauskommst
- **Bewegung im Untergrund (8):** Rebellen, Untergrundpartei oder Exilregierung. Du beginnst mit wenigen Treuen und kaum Geld. Zulauf kommt aus den Gruppen, die unter der neuen Regierung leiden
- **Rückkehr (8):** durch Wahlsieg, Verhandlung, Volksaufstand, Putsch mit Teilen der Armee oder, ab Etappe 10, Sieg im Bürgerkrieg. Helfer aus dem Ausland stellen Bedingungen und können dich später erpressen. Danach entscheidest du über Amnestie, Prozesse oder Teilung
- **Für alle gleich:** Auch gestürzte Bot-Führer gründen Bewegungen und kehren zurück. Das hält die Welt im Endlosspiel lebendig

### Wer oben ist, hat neue Probleme

Je größer das Reich, desto mehr kommt von innen (ausgebaut in Etappe 10):

- **Zerfall:** Regionen wollen Unabhängigkeit, Separatisten gründen Staaten, ein Bürgerkrieg droht
- **Machtkampf:** Generäle, Geheimdienst oder die eigene Partei planen den Putsch, Nachfolger streiten
- **Neue Gegner:** Aus Untergrund und abgespaltenen Provinzen wachsen neue Akteure, bei harter Herrschaft schneller
- **Stillstand:** Ohne Konkurrenz erlahmt die Wirtschaft, Korruption und Unmut nehmen zu

## 5. Bausteine

In Klammern steht jeweils die Etappe, in der ein Baustein kommt. V1 ist die erste spielbare Version.

Die Etappen 5 und 6 haben je zwei Abschnitte, a und b. Steht hier oder in einer anderen Datei nur 5 oder 6, ist die ganze Etappe gemeint. Welcher Abschnitt etwas bringt, sagen die Arbeitspakete in Abschnitt 10.

### 5.1 Karte und Aufbau

- **Zwei Ebenen:** die Heimatkarte mit einzelnen Gebäuden, Wegen und Trägern und die echte Weltkarte mit Regionen, Handel, Diplomatie und Feldzügen. Die Heimatkarte zeigt das Umland deiner Hauptstadt, in der Partie Westdeutschland 1950 das ganze Land in sechs Bezirken (V1). Weitere eigene Regionen wachsen über Ausbaustufen, nicht Haus für Haus (3)
- **Start im fertigen Land:** Häuser und Betriebe stehen schon. In Szenarien mit Kriegsschäden liegen Trümmer auf der Heimatkarte. Sie drücken die Stimmung, ihr Abriss bringt Stein und etwas Stahl (V1)
- **Rohstoffe sind ungleich verteilt.** Niemand hat alles, also muss jeder handeln oder erobern
- **Neues Bauland:** Vorposten erschließen Gebiet auf der Heimatkarte (1), Festungen sichern Grenzen (4)
- **Sichtbare Träger.** Lange Wege bremsen die Produktion, Lagerhäuser verkürzen sie (1)
- **Sichtbare Engpässe:** Der Rauch stoppt, Träger stauen sich, ein Zeichen zeigt, was fehlt (V1)
- **Arbeiter aus der Nähe:** Betriebe brauchen Einwohner aus dem eigenen Bezirk. Lange Arbeitswege senken die Leistung (V1)
- **Wohnungssuchende:** Vertriebene, Ausgebombte und Zugezogene warten in jedem Bezirk. Neue Häuser bringen sofort Menschen, Arbeitskräfte und Zustimmung, volle Notlager Unmut (V1, nur Westdeutschland)
- **Lebensstandard:** Wohnhäuser haben drei Stufen und steigen auf, wenn Nahrung, Güter und Strom ankommen. Höhere Stufen bringen mehr Steuern und bessere Stimmung (V1)
- **Winter:** Von November bis Februar heizen die Häuser mit Kohle. Ab September warnt das Spiel, wenn sie nicht reicht (V1)
- **Bodenschätze:** Die 1950 bekannten Vorkommen sind auf der Karte sichtbar. Weitere findet ein Geologe, manche sind kleiner als gedacht (5)
- **Planwirtschaft oder Marktwirtschaft (7):** früh in der Partie wählbar, später änderbar, Mischform möglich. Planwirtschaft steuert direkt über Quoten, dafür drohen Mangel und Schwarzmarkt. Marktwirtschaft ist effizienter, dafür wachsen Konzerne und Ungleichheit

Startwerte dazu stehen in `WELT.md`, Abschnitt 8, für die Wirtschaftsform in `STAAT.md`, Abschnitt 7.

**Warenketten**

| Kette | Etappe |
|---|---|
| Holz, Stein, Erz und Öl als Rohstoffe, Stahl + Holz → Güter für das Volk | 1 |
| Kohle als eigene Ware: Erz + Kohle → Stahl, dazu für Kraftwerke und Heizung | V1 |
| Getreide → Mehl → Brot (Nahrung) | V1 |
| Getreide → Vieh → Konserven (Nahrung) | V1 |
| Stahl + Öl → Waffen, Waffen + Nahrung + Einwohner → Soldaten | 4 |
| Konserven als eigener Vorrat, der Armeen länger versorgt | 7 |

Mit V1 sind es elf Waren: Holz, Stein, Kohle, Erz, Öl, Stahl, Getreide, Mehl, Vieh, Nahrung und Güter.

### 5.2 Volk, Wahlen und Presse

**Gruppen:** Jede hat eigene Wünsche und Ängste. Allen kannst du es nie recht machen.

| Ab | Gruppen |
|---|---|
| V1 | drei: Arbeiter, Bauern, Unternehmer. In Westdeutschland hat jeder Bezirk eine andere Mischung, im Europa-Testlauf gilt überall 50, 25 und 25 % (Startwert) |
| 6a | acht: dazu Beamte, Soldaten, Studenten, Gläubige und Minderheiten. Nach Kriegen kommen Veteranen dazu |

**Massenpsychologie als Spielregel**
- **Ansteckung:** Gruppen ziehen sich gegenseitig nach oben oder unten
- **Schwung:** Eine kippende Stimmung kippt weiter
- **Gewöhnung:** Wohlstand wird nach einer Weile erwartet
- **Schulterschluss:** Ein Angriff von außen eint das Volk, ein langer Krieg zersetzt es wieder. Gemessen wird das als Kriegswille (4)
- **Glaubwürdigkeit:** Jede Kampagne wirkt schwächer als die vorige. Zu viel Propaganda macht misstrauisch
- **Versprechen:** helfen sofort, müssen aber gehalten werden. Volk und Presse vergessen gebrochene nicht
- **Amtsmüdigkeit:** Ab der dritten Amtszeit sinkt der Rückhalt langsam, außer es gibt sichtbare Erfolge (V1.25)

Zu jedem Stimmungswert zeigt das Spiel die Gründe mit Zahlen. Raten musst du nie.

**So wächst das System**
- **Stimmung vor Ort:** jubelnde Hauptstadt, streikendes Industriegebiet, unzufriedene Grenzregion, auf der Karte als Farbe und Zeichen sichtbar. In V1 je Bezirk, ab Etappe 6a in jeder Region jedes Landes
- **Presse:** Jede Gruppe liest ihr eigenes Blatt, dazu kommt der Rundfunk. Schlagzeilen reagieren auf deine Politik (V1). Ab Etappe 6a kannst du Journalisten umwerben, bestechen, verklagen oder Blätter verbieten, alles mit Folgen
- **Wahlkampf:** Umfrage und Besuche in den Bezirken (V1), eine Gegenkandidatur, die deine Fehler kennt (V1.22), ein Radioduell (V1.23), dann Reden, bei denen du Ton und Botschaft wählst, Versprechen und Wahlgeschenke (6a)
- **Wahlbetrug (6):** Stimmen fälschen oder die Opposition verbieten. Beides kann auffliegen und führt zu Protesten, Sanktionen und in Richtung Diktatur
- **Skandale (6)** laufen vom Gerücht bis zu den Folgen über mehrere Stufen. Früh zugeben kostet am wenigsten
- **Proteste in sechs Stufen (6):** kleine Gruppen → Demonstrationen → Streiks → Barrikaden → Generalstreik → Aufstand. Am Ende droht die Revolution. So siehst du sie auf der Karte wachsen und Nachbarregionen anstecken, Schwellen und Wirkungen stehen in `POLITIK.md`, Abschnitt 5. Ein Funke wie ein Preissprung oder ein Toter zündet nur, wenn der Unmut vorher schon groß war
- **Anführer und Antworten (6):** Große Bewegungen haben eine Anführerfigur, mit der du verhandeln oder die du verhaften kannst. Deine sechs Antworten reichen vom Zuhören bis zum Militär. Gewalt beruhigt kurz und kann eskalieren, bis Soldaten überlaufen
- **Briefe (6b):** Eine Arbeiterin, ein Händler und ein Soldat schreiben dir. Ihr Leben folgt den echten Zahlen, ihre Kinder führen die Briefe weiter. Bei Zensur sind Stellen geschwärzt, dann fehlt auch dir die Warnung

**Gesetze:** rund 20 in fünf Bereichen: Wirtschaft, Soziales, Sicherheit, Rechte und Freiheiten, Militär. V1 hat acht: Arbeitszeit, Rente, Schulpflicht, Bauernhilfe, Rauchauflagen, Pressegesetz, Wohnungsbau und Mitbestimmung. Das Steuergesetz entfällt, dafür gibt es drei Steuern (Abschnitt 5.7). Wehrdienst kommt mit dem Militär in Etappe 4, ein Gesetz über Söldner in 5b, die übrigen kommen in den Etappen 6 und 7, neue mit den Jahrzehnten, zum Beispiel Umweltschutz ab 1970 und Datenschutz ab 1990. Jedes zeigt vorher seine Folgen für Gruppen, Wirtschaft, Staatsform und Ausland. Die Liste steht in `POLITIK.md`, Abschnitt 2.

In der Demokratie stimmen vier erfundene Parteien ab: Aufbaubund (deine Partei), Bund der Arbeit, Freie Wirtschaft und Hofbund (Bauern). Mit den acht Gruppen können ab Etappe 6 weitere dazukommen. Fehlende Stimmen gewinnst du durch Zugeständnisse, Posten oder Druck.

### 5.3 Demokratie und Diktatur

| | Demokratie | Diktatur |
|---|---|---|
| Entscheiden | Gesetze brauchen eine Mehrheit im Parlament | Dekrete gelten sofort |
| Im Amt bleiben | Wahl nach 30 Monaten, danach alle 48 | Keine Wahl, dafür brauchst du den Rückhalt der drei Machtstützen Militär, Wirtschaft und Volk |
| Gefahr | Abwahl, Koalitionsbruch, Skandal | Putsch, Sanktionen, Abwanderung von Fachkräften |
| Informationen | Berater widersprechen, die Presse schaut zu | Unterstellte sagen, was du hören willst. Umfragen sind geschönt (ab Etappe 6) |
| Fehler | verteilen sich auf Koalition und Minister | fallen allein auf dich zurück |
| Stärke | Glaubwürdigkeit, gute Verträge, Rückhalt | Tempo und Zugriff auf alle Mittel |

- Beim Start wählst du eine der beiden Formen (3). Beide müssen gleich spannend und auf Dauer spielbar sein
- **Vier Stufen (6):** Demokratie → gelenkte Demokratie → autoritärer Staat → Diktatur. Es gibt keinen Knopf „Diktator werden“, die Stufe ergibt sich aus den Gesetzen zu Wahlen, Parlament, Presse, Gerichten und Parteien
- **Sechs Auslöser für den Wechsel (6):** Notstand nach einer Krise, Putsch, Selbstputsch, Revolution, Wahlsieg einer radikalen Partei oder Druck von außen. Jeder Wechsel verändert Parlament, Presse, Bündnisse und Anerkennung
- **Versuchung (6b):** Am Anfang stehen ein echtes Problem und eine Abkürzung, die einen Säulenpunkt kostet. Es geht schleichend, über den Notstand oder in einer Nacht. Gegenspieler mit Gesicht halten dagegen, und auch als Demokrat verteidigst du die Demokratie gegen dieselben Kräfte
- **Stil der Diktatur (6b):** Militärherrscher, Parteiführer oder Alleinherrscher. Die Staatsform bleibt dieselbe, nur die Gewichte der drei Machtstützen verschieben sich
- **Weg zurück (6):** Freie Wahlen lassen sich wieder einführen, Beobachter aus dem Ausland prüfen die erste. Das bringt Ansehen, ist aber riskant, solange alte Taten nicht aufgearbeitet sind
- **Notstand (6):** löst eine echte Krise schnell. Du entscheidest, ob du ihn danach wieder aufhebst
- **Geheimpolizei (6):** Angst macht es nach außen ruhig, im Untergrund wächst der Widerstand. Unterdrückung verschafft nie einen dauerhaften Vorteil

### 5.4 Präsidentenbüro, Institutionen und Ämter

- **Präsidentenbüro, einfach (V1):** ein Schreibtisch mit Depeschen, Zeitung und Kalender, dazu Reiter für Haushalt, Volk, Gesetze und Presse
- **Präsidentenbüro, voll (6a):** Hauptmenü und Treffpunkt aller Kontakte, mit Telefon, Besuchern im Vorzimmer und Trophäenraum. Wen du empfängst und wen du warten lässt, hat Folgen
- **Das Büro lebt mit:** Durch das Fenster siehst du deine Hauptstadt (gleich nach V1). Ab 6a stapeln sich liegen gebliebene Akten, und du richtest das Büro ein, von schlicht bis protzig. Das Volk bekommt den Lebensstil mit
- **Ämter im Land (7):** Rathäuser, Polizeiwachen, Finanzämter und Zollämter. Du baust sie, wo du willst. Sie binden Regionen an dich und holen Geld aus dem Schwarzmarkt zurück
- **Provinzen und Gouverneure (7):** Große Länder gliederst du in Provinzen. Ihre Gouverneure können loyal, korrupt oder ehrgeizig sein
- **Institutionen (8):** Geheimdienstzentrale, Verteidigungsministerium, Zentralbank, Rundfunkhaus, Parlament und das Büro selbst sind einzelne Gebäude, die du ausbaust und verlegst. Gebündelt arbeiten sie schneller, verteilt sicherer. Fällt eine an den Gegner, hat das eigene Folgen
- **Ausweichsitz mit Bunker (8):** Fällt die Hauptstadt, regierst du von dort weiter

Alles Weitere steht in `STAAT.md`.

### 5.5 Minister und Loyalität

Drei Ämter mit Bewerbern, Aufgaben, Treue und einer Sitzung sind mit V1.28 in Westdeutschland gebaut (`REGELN.md`, Abschnitt 24). Der Rest kommt in Etappe 6, Einzelheiten in `STAAT.md`.

- **Sechs Ämter:** Wirtschaft, Finanzen, Äußeres, Verteidigung, Inneres, Medien. Koalitionspartner verlangen Posten. Für jedes Amt gibt es drei Bewerber mit Gesicht, Lebenslauf und einer Bedingung
- **Kabinettstisch:** Alle sitzen sichtbar am Tisch, sind Freunde oder Rivalen und streiten in der Sitzung über große Fragen. Aufträge haben ein Ziel mit Zahl und Frist. Wer zu beliebt wird, kann Nachfolger oder Herausforderer werden
- **Untreue ist nie Zufall.** Jeder Minister hat Fähigkeit, Ehrgeiz, Lager, Werte und Loyalität. Sie sinkt, wenn du ihn übergehst, seine Werte verletzt, schwach dastehst oder ihn jemand besticht. Sie steigt durch Erfolge, Beförderung, gemeinsame Werte und Gefallen
- **Warnzeichen:** Er widerspricht öfter, trifft die Opposition, gibt Wissen an die Presse, sein Bereich arbeitet schlechter
- **Verrat passt zur Rolle:** Verteidigung plant den Putsch, Finanzen verschiebt Geld, Äußeres verhandelt heimlich mit dem Ausland
- **Gegenmittel:** entlassen, kaltstellen oder überwachen. Ein Entlassener kann ein gefährlicher Gegner werden. Orden stärken die Loyalität, nutzen sich aber ab. Eine Präsidentengarde schützt vor Putschen und kann selbst zur Gefahr werden (6b)
- **Geschönte Zahlen:** Vor allem in der Diktatur melden Minister dir gute Zahlen, bis es kracht. Zwei Quellen vergleichen hilft

### 5.6 Befehlskette und Delegieren

Du bist das Oberhaupt. Generäle, Minister und Geheimdienstchef sind eigene Bots unter dir. Für jeden Bereich, jede Front und jede Stadt stellst du ein, wie viel du selbst machst:

| Stufe | Wer entscheidet | Bei einem Befehl heißt das |
|---|---|---|
| Selbst | du | Du führst direkt |
| Vorschlag | er plant, du gibst frei oder änderst | „Belagern statt stürmen, fünf Monate, wenig Verluste. Einverstanden?“ |
| Automatisch | er handelt nach deinen Zielen und Richtlinien | „Nimm diese Stadt, schone Zivilisten“ |

- Die Stufe lässt sich jederzeit ändern, auch mitten in der Schlacht
- **Richtlinien statt Einzelbefehle:** zum Beispiel „Wohnraum hat Vorrang“ oder „keine neuen Schulden“. Gefragt wirst du nur, wenn eine Richtlinie verletzt würde, deine Grenze für Kosten oder Risiko überschritten ist oder etwas Unumkehrbares ansteht
- **Immer bei dir:** Kriegserklärung, Atomwaffen, Annexion und Verfassungsänderung
- **Weniger Kleinkram mit der Zeit:** Entscheidest du mehrmals gleich, bietet dein Unterstellter an, das künftig selbst so zu regeln. Den Anfang macht die Beraterin, nach der ersten Probe mit Neulingen (Paket N2)
- **Qualität:** Fähigkeit, Charakter und Loyalität bestimmen das Ergebnis. Ein vorsichtiger General braucht länger, ein grausamer verursacht mehr zivile Opfer und Ärger mit dem Weltrat. Ein erfolgreicher, beliebter General kann gefährlich werden

Die Kette wächst in drei Schritten: Generäle und Fronten (4), Minister und alle zivilen Bereiche (6), Geheimdienstchef (8). Meldestufen, Lagebericht und Kabinett stehen in `STAAT.md`.

### 5.7 Geld und Haushalt

Etappe 7, soweit nichts anderes dabeisteht. Einzelheiten in `STAAT.md`.

- **Drei Steuern (V1):** Lohnsteuer, Gewinnsteuer und Verbrauchsteuer. Du stellst sie jederzeit im Büro ein, sie gelten sofort, und jede trifft andere Gruppen
- **Jährlicher Haushalt:** Du verteilst das Geld einmal im Jahr. Minister und Parteien streiten darum, in der Diktatur entscheidest du allein, und wer zu wenig bekommt, wird unzufrieden. Zölle kommen als vierte Steuer dazu
- **Kredite:** Die Weltbank leiht ab Etappe 5, befreundete Staaten und Konzerne ab Etappe 7. Jeder Geldgeber stellt Bedingungen, etwa Reformen, Stützpunkte oder Ölrechte
- **Geld drucken:** hilft sofort und treibt die Preise, im Extremfall bis zur Hyperinflation. Eine Währungsreform oder Goldreserven schaffen neues Vertrauen
- **Schattenwirtschaft:** Hohe Steuern und schwache Ämter treiben Geld in den Schwarzmarkt, ab Etappe 8 auch zu organisierten Banden
- **Staatsbankrott:** kein Spielende, aber Sparprogramm, Streiks, Auflagen und Putschgefahr
- **Schwarze Kassen (8):** geheimes Geld für Geheimdienst, Bestechung und Putsche, dazu ein eigenes Auslandskonto als Absicherung. Fliegt es auf, gibt es einen Skandal

### 5.8 Diplomatie

- **Verhandlungstisch und Gipfeltreffen (5):** Staatschefs mit Persönlichkeit, Zielen und Schmerzpunkten sitzen sich gegenüber. Auf ein Angebot folgt ein Gegenangebot, eine Drohung oder der Abbruch. Der Bot sagt, was ihm fehlt
- **Deals aus allem (5):** Waren, Geld, Kredite, Verträge, Weltratsstimmen, Informationen, Gefangene und Stützpunkte. Gebiet lässt sich kaufen, tauschen oder verpachten
- **Verträge und Druck (5):** Nichtangriffspakt, Bündnis, Geschenke, Forderungen, Ultimaten und Sanktionen, einzeln oder über den Weltrat. Ein Grenzstreit kann vor ein Schiedsgericht statt in den Krieg
- **Abhängigkeit als Waffe:** Wer dein Öl oder deine Kredite braucht, ist erpressbar. Das gilt auch umgekehrt
- **Vertrauen und Gedächtnis:** Jeder Staat merkt sich, was du und andere getan haben, und nennt den Grund. Wer einen Vertrag bricht, bekommt danach überall schlechtere Angebote
- **Geheime Verträge (8):** öffentlich Gegner, heimlich Partner. Fliegt es auf, folgen Skandal und Misstrauen

**Eskalationsleiter:** Ein Streit steigt meist Stufe für Stufe, und auf jeder kann man aussteigen. Ein Überraschungsangriff überspringt Stufen und kostet Vertrauen bei allen.

Protestnote → Zölle → Sanktionen → verdeckte Aktionen → Mobilmachung → Ultimatum → Krieg

Wer nachgibt, wirkt zu Hause schwach. Wer zu weit geht, verliert Partner.

### 5.9 Geheimdienst

Alles in Etappe 8, Einzelheiten in `POLITIK.md`, Abschnitt 8. Agenten sind knapp. Jeder hat Tarnung, Können und Risiko. Vor jeder Aktion liegt eine Akte mit Ziel, Team, Vorbereitungszeit, Erfolgschance und Risiko, die du freigibst oder änderst:

- **Aufklären:** Truppen, Pläne, wahre Stimmung im Volk
- **Belastendes Material und Erpressung:** Material gegen Stimme, Vertrag oder Geld. Das Ziel kann nachgeben, selbst an die Öffentlichkeit gehen oder sich rächen. Wer überzieht, hat einen Todfeind
- **Beeinflussen:** Politiker bestechen, Wahlen beeinflussen, Proteste, Bewegungen oder Putsche unterstützen
- **Sabotieren und stehlen:** ein Werk verzögern, fremde Technik kopieren, Wissenschaftler oder Überläufer holen
- **Gegenspionage:** Fremde Agenten sind auch in deinem Land. Enttarnen, umdrehen, falsche Informationen zurückschicken oder gegen eigene Leute austauschen. Auch im eigenen Dienst kann ein Maulwurf sitzen
- **Netz über Jahre:** Schläfer sitzen in fremden Fabriken und Ministerien, bis du sie brauchst. Wer gescheiterte Agenten fallen lässt, verliert das Vertrauen der übrigen

Die Mittel wachsen mit der Zeit: erst Agenten und Funker, dann Spionageflugzeuge und Satelliten (9), nach 1990 Cyberangriffe (13). Eine aufgeflogene Aktion führt zu Skandal, Ausweisung von Botschaftern oder Sanktionen.

### 5.10 Krieg und Stadtschlachten

Einzelheiten in `MILITAER.md`.

- **Vor dem Krieg (4):** Kriegsgrund, ein bis drei Kriegsziele mit ihrem Preis, 2 bis 6 Monate Vorbereitung und Mobilmachung. Im Kriegsrat legen zwei Generäle verschiedene Pläne vor. Ohne anerkannten Kriegsgrund drohen Sanktionen und Unruhe zu Hause
- **Kriegswille (4):** Beide Länder haben einen, von 0 bis 100. Verluste, Dauer und Mangel senken ihn, Siege und ein gerechter Grund heben ihn. Unter 50 wächst der Unmut, unter 25 drängt das Land auf Frieden (Startwerte)
- **Truppen:** Infanterie, Kampfpanzer, Artillerie und Erdkampfflugzeug zum Anfang (4), dann die volle Auswahl für Land, Luft und See bis zum Flugzeugträger (5), danach neue Technik (9)
- **Nachschub und Gelände (4):** Armeen brauchen Nahrung, Öl und Waffen über Straßen und Lager. Wer den Nachschub kappt, gewinnt auch gegen Stärkere. Ab Etappe 5 bremsen auch Winter und Schlamm
- **Gebiet halten (4):** Jede Region hat einen Kontrollwert. Ohne Truppen, Stützpunkte oder Verwaltung sinkt er neben einem Gegner jeden Monat. Depots, Lager und Garnisonen bilden ein Netz, in dem ein verlorenes Depot alle schwächt, die daran hängen
- **Städte in Vierteln (4):** erst einkesseln, dann aushungern, stürmen oder über freien Abzug verhandeln. Große Städte nimmt man Viertel für Viertel in einer eigenen Schlacht im 3D-Stil der Karte. Du stellst Gruppen auf, malst Angriffspfeile und gibst auch in der Pause Befehle. Brücke, Kraftwerk und Funkturm bringen eigene Vorteile
- **Dauer nach Widerstand (4, Entscheidung von Finn):** Keine Stadt fällt sofort. Wie lange es dauert, hängt vom Widerstand der Stadt ab, von etwa 1 Monat bis zu 6 und mehr (Startwerte). Du siehst die Schätzung vorher und kannst den Widerstand gezielt senken. Auf offenem Land und in kleinen Orten reicht ein einfacher Angriff auf der Karte
- **Lange Schlachten (4):** Wo der Widerstand stark ist, meist um Hauptstädte und wenige wichtige Städte, wird in mehreren Gefechten über Monate gekämpft. Drei bis fünf davon spielst du selbst, den Rest führt der General. Dazwischen laufen auf der großen Karte Nachschub und Ablösung weiter. Schäden bleiben sichtbar, bis jemand wieder aufbaut
- **Schwächen statt stürmen:** Kessel zeigen, wie viele Tage die Vorräte noch reichen, Lieferwege, welche Fabriken und Fronten an ihnen hängen (4). Ein ganzes Land lässt sich ab 5b abriegeln. Engpässe trifft man aus der Luft, mit einem Kommandotrupp oder verdeckt (8). Rund um eine belagerte Stadt gehen einfache Kommandotrupps schon in 4
- **Moral (4):** sinkt durch Verluste, Einkesselung, Hunger und fehlenden Nachschub. Bei niedriger Moral folgen Rückzug, Flucht oder Kapitulation
- **Kriegsgefangene (4):** gut behandeln, austauschen, als Druckmittel nutzen oder hart behandeln. Das ändert dein Ansehen und die Bereitschaft anderer, sich zu ergeben
- **Urteil der Welt:** Jeder Staat bewertet einen Angriff nach Kriegsgrund, Schaden, Beweisen und eigenen Interessen (einfach in 4, mit Weltrat in 5). Verbrechen lohnen sich nie
- **Besatzung (4):** Erobertes Gebiet leistet Widerstand, je nach Behandlung. Du verwaltest selbst, setzt Einheimische ein, gibst frei oder annektierst. Ab Etappe 5 ist auch eine abhängige Regierung möglich. Nutzen bringt es erst nach dem Wiederaufbau
- **Frieden (4):** wird verhandelt: Gebiet, Geld, Gefangene, Entmilitarisierung, Autonomie oder Regierungswechsel. Möglich ist auch ein Waffenstillstand, der die Front einfriert. Zu harte Bedingungen schüren den nächsten Krieg

### 5.11 Nichtstaatliche Akteure

Sie haben eigene Ziele und eigenes Geld, handeln selbst und melden sich ab Etappe 6 im Präsidentenbüro.

| Akteur | Was er tut | Etappe |
|---|---|---|
| Weltrat und Militärpakte | verurteilen, beschließen Sanktionen, verlangen Beistand, schicken Friedenstruppen | 5 |
| Weltbank | gibt Kredite mit Bedingungen | 5 |
| Befreiungsbewegungen und Rebellen | kämpfen in den Kolonien für Unabhängigkeit (5), später auch als Untergrund, Separatisten und Putschisten im eigenen Land (8). Sie wachsen in Stufen, verbünden und spalten sich | 5 und 8 |
| Söldnergruppen | kämpfen für jeden, der zahlt, haben Namen, Ruf und Anführer. Wer sie zu spät bezahlt oder zu groß werden lässt, bekommt ein Problem (`MILITAER.md`, Abschnitt 2) | 5, nach dem Sturz 8, Militärfirmen 13 |
| Konzerne | halten Rechte an Rohstoffen im Ausland (5), wollen später Lizenzen bei dir, bestechen und drohen mit Abzug (7) | 5 und 7 |
| Medien und Gewerkschaften | decken Skandale auf, streiken, beeinflussen Wahlen | 6 |
| Kirchen und Bewegungen | Gläubige, Studenten und Friedensbewegung stärken oder stürzen Regierungen | 6 |
| Hilfsorganisationen | lindern Not in Lagern, Hungergebieten und Kriegen und machen Missstände öffentlich. Wer sie aussperrt, hat etwas zu verbergen | 6 |
| Öl-Kartell | setzt Preise über die Fördermenge, sobald sich genug Ölstaaten einigen | 7 |
| Organisierte Banden | unterwandern Wirtschaft und Politik, wo Ämter schwach sind | 8 |
| Geheimdienste | arbeiten teils auf eigene Faust, auch gegen die eigene Regierung | 8 |
| Terrorgruppen | ab den 1970ern eine Bedrohung und politische Krise, teils von Staaten unterstützt | 8 |

### 5.12 Technik und Großprojekte

- **Forschung (9):** Neue Technik muss erforscht und bezahlt werden, in vier Richtungen: Industrie, Militär, Gesellschaft und Raumfahrt. Höchstens zwei Vorhaben laufen gleichzeitig. Andere Staaten reagieren darauf
- **Atomwaffen (9):** Kern ist die Abschreckung. Der Bau dauert Jahre, lässt sich kaum geheim halten und löst Sanktionen, Wettrüsten und vielleicht Präventivschläge aus. Ein Einsatz ist möglich, aber die Folgen für Ruf, eigenes Volk, Umwelt und der Gegenschlag sind so hart, dass Drohen fast immer klüger ist. Die Partie geht auch danach weiter
- **Atomkrise am heißen Draht (9):** Ein Streit zwischen Atommächten wird zu sieben Krisentagen im Lageraum, ein Duell um Nerven und Vertrauen ohne laufende Uhr (`MILITAER.md`, Abschnitt 10)
- **Großprojekte:** dauern mindestens 40 Monate und kosten enorm viel. Wer zuerst fertig ist, bekommt den großen Bonus, der Zweite ein Viertel davon, alle weiteren nur den praktischen Nutzen (Startwerte). Andere Staaten versuchen dich zu überholen oder zu sabotieren

| Großprojekt | Wirkung | Etappe |
|---|---|---|
| Staudamm | viel Strom, weniger Fluten, Streit mit Anrainern flussabwärts | 9 |
| Kanal oder Eisenbahn quer durch einen Kontinent | Umweg um eine Engstelle und Gebühren für den Erbauer. Die alte Engstelle verliert an Macht | 9 |
| Atomkraftwerk | unabhängiger Strom, der Ölpreis sinkt weltweit. Unfälle sind selten, aber schwer und reichen über Grenzen | 9 |
| Mondlandung | erst ein Satellit, dann ein Mensch im All, dann der Mond. Jede Stufe bringt dem Ersten Ansehen in der ganzen Welt | 9 |
| Neue Hauptstadt | Regierungssitz nach eigenem Plan, stärkt eine schwache Region | 9 |
| Land und Wasser umgestalten | Land am Meer gewinnen, Wüsten bewässern, Flüsse umleiten. Bringt Ackerland, flussabwärts entsteht Streit um Wasser | 9 |
| Weltausstellung | Ansehen, Handel und Besucher für den Gastgeber | 10 |
| Weltspiele | Stolz und Ansehen. Andere können sie boykottieren | 10 |
| Raumstation, Mondbasis | neue Wettläufe im Endlosspiel | 13 |

### 5.13 Kulturen, Föderationen und neue Staaten

**Kulturen (10):** Es gibt echte Sprach- und Kulturräume, zum Beispiel deutschsprachig, slawisch, arabisch oder chinesisch. Sie leben als Gruppen in den Regionen und halten sich nicht an Grenzen, deshalb hat fast jeder Staat Minderheiten.
- Beschrieben werden sie nur über Werte, die von Region zu Region verschieden sind: Tradition oder Wandel, Gemeinschaft oder Eigenständigkeit, Offenheit oder Abgrenzung, Religiosität. Die Werte ändern sich über die Jahrzehnte. Pauschale Boni oder Mali für Völker gibt es nicht
- **Umgang mit Minderheiten:** Gleichstellung, Autonomie, Anpassungsdruck oder Unterdrückung. Jede Linie hat Folgen für Stimmung, Widerstand und Ausland. Unterdrückung führt zu Widerstand, Flucht und Sanktionen
- **Verwandte im Ausland** schaffen Nähe, aber auch Ansprüche und Streit
- **Kultureller Einfluss:** Radio, Film, Musik, Universitäten und Sport machen dich im Ausland beliebt

Schon ab Etappe 6 zählen die Werte und Minderheiten einer Region zu ihrer Stimmung.

**Föderationen (10):** Staaten geben Rechte an eine gemeinsame Ebene ab.
1. **Zusammenarbeit als Handelsunion:** keine Zölle, gemeinsame Sanktionen
2. **Union als Verteidigungsbund:** gemeinsames Oberkommando, Beistandspflicht
3. **Föderation:** gemeinsamer Haushalt, gemeinsame Gesetze und Außenpolitik, gewählter Vorsitz

- Die Blöcke von 1950 stehen ab Etappe 5 auf der Karte. Etappe 10 erlaubt, sie zu vertiefen, neue zu gründen und auszutreten. Ein Austritt kostet Vertrauen
- Mitglieder stimmen ab, ihr Gewicht richtet sich nach Einwohnern und Beiträgen. Wer zu viel zahlt, will austreten, friedlich oder im Streit
- Auch im Inneren gibt es die Wahl: Zentralstaat oder Länder mit Selbstverwaltung. Länder sind zufriedener, folgen aber nicht jedem Befehl
- Bots gründen eigene Föderationen und werben um Mitglieder

**Neue Staaten:** Kolonien können ab Etappe 5 unabhängig werden. Abstimmung, Abspaltung, Zusammenschluss und Neuordnung nach einem Krieg kommen in Etappe 10. Volle Rechte bringt erst die Anerkennung durch andere. Du kannst mit einem neuen Staat weiterspielen, zum Beispiel nach einem Bürgerkrieg.

### 5.14 Echte Geschichte als Ausgangslage

Die Spannungen von 1950 sind am Start angelegt: geteiltes Deutschland, geteiltes Korea, Streit um Suez, Kolonien vor der Unabhängigkeit. Sie stehen als Ansprüche, Beziehungen, Truppen und Stimmungen in den Daten. Ob und wie etwas eskaliert, entsteht aus dem Verhalten der Staaten und aus deinem. Fest geskriptete Ereignisse gibt es nicht. Deshalb kann jede Partie anders ausgehen als die Wirklichkeit.

### 5.15 Was hier „realistisch“ heißt

Realistisch sind Ursache und Wirkung, nicht jede Einzelheit:
- Jede Entscheidung hat einen Preis, oft erst Monate später
- Staaten handeln aus Interessen, Angst und Erinnerung
- Niemand weiß alles: Zahlen über andere sind Schätzungen
- Wirtschaft, Volk, Krieg und Diplomatie hängen zusammen. Eine Ölkrise bremst Panzer, verteuert Güter und kostet Stimmen
- Vereinfacht wird, was nur Verwaltung wäre
- Krieg, Diktatur, Terror und Unterdrückung erscheinen sachlich als Entscheidungen mit Folgen, nie als Belohnung

### 5.16 Ereignisse

Ein Ereignis entsteht aus dem Zustand der Welt. Der Zufall wählt höchstens unter mehreren gleich passenden und verschiebt den Monat. Über Wahlen, Streiks und Krisen am Weltmarkt entscheidet er nie, sie haben immer eine Ursache, die du vorher sehen kannst. Jede Wahl zeigt ihre Folgen vorher.

| Art | Beispiele | Regel | Etappe |
|---|---|---|---|
| Aus der Lage | Engpässe, Streikdrohung und Winternot (V1), Unglück in Bergwerk oder Kraftwerk und Flüchtlingswelle (6), Ölkrise und Börsencrash (7) | nur, wenn die Lage sie hergibt, zum Beispiel Krieg nebenan oder ein Kartell, das den Hahn zudreht | mit dem System, das sie auslöst |
| Persönlich | Attentat, Krankheit, Familienskandal, Tod eines Ministers | machen den Anführer zu einer Person und die Nachfolge wichtig | 6 |
| Naturkatastrophen | Erdbeben, Flut, Dürre, Seuche | treffen nur Gegenden, zu denen sie passen. Die Schäden hängen von deiner Vorsorge ab. Hilfe aus dem Ausland hat Bedingungen | 7 |
| Kulturelle Momente | Welterfolg eines Films, Weltmeistertitel, großer Wissenschaftspreis | bringen Stolz, Stimmung und Ansehen, wenn du Kultur, Sport und Schulen gefördert hast | klein ab 6, voll in 10 |

Bis dahin laufen die Entscheidungen aus V1 und die einfachen Ereignisse aus Etappe 3.

### 5.17 Look und Sound

| | 1950er und 1960er | 1970er und 1980er | ab 1990 |
|---|---|---|---|
| Farben | warm, leicht verblasst wie alte Fotos | knalliger | modern und kühler |
| Menüs | Schreibmaschine und Akten | Röhrenbildschirm | Flachbildschirm, ab 2030 Projektion |
| Schreibtisch | Telefon, Akten, Weltkarte an der Wand, Radio | dazu ein Fernseher | dazu ein Computer, erst mit Röhrenmonitor, dann flach, ab 2030 mit Projektion |
| Nachrichten | Titelseiten und Wochenschau | Fernsehnachrichten | Netz |
| Musik | Swing und Jazz, dann Rock | Rock, dann Synthesizer | Techno und Pop, später futuristische Klänge |

- **Modern und ruhig:** fließende Kamerafahrten und eine aufgeräumte Oberfläche. Die Epoche klingt nur an
- **Musik folgt der Lage:** ruhig im Frieden, angespannt in Krisen, treibend im Gefecht, leise und ernst danach. Keine Märsche
- **Musik ist die Ausnahme:** Zwischen zwei Stücken liegen anderthalb bis drei Minuten Stille, in ruhiger Zeit läuft also höchstens etwa die Hälfte der Zeit Musik. Dieselbe Melodie kommt frühestens nach einer Viertelstunde wieder und erst, wenn alle anderen dran waren. Nur eine Krise oder ein Gefecht unterbricht die Stille, eine Sorge wartet. Wer mehr oder weniger will, stellt „Musik spielt“ um. Im Gefecht sind die Pausen kürzer, und seine beiden Stücke wechseln sich ab
- **Geräusche mit Bedeutung:** Das Telefon klingelt, wenn ein Staatschef anruft, der Fernschreiber rattert bei Depeschen, Sirenen melden Angriffe. Wichtiges hörst du, bevor du es siehst. Jedes Geräusch hat auch ein sichtbares Zeichen, damit niemand den Ton braucht
- **Leben auf der Karte:** siehe Abschnitt 5.24
- Musik und Geräusche sind selbst gemacht oder frei nutzbar, nie aus anderen Spielen oder von bekannten Aufnahmen

| Etappe | Was dazukommt |
|---|---|
| V1 | Schreibtisch im Stil der fünfziger Jahre, politisch gefärbte Titelseiten |
| 4 | Sirenen bei Angriffen (im Feldzug 1954 gebaut). Fernschreiber, Stempel, Stadtgeräusche und Musik nach Lage sind schon gebaut, dazu Stücke und Geräusche für das Gefecht um Wien (`gefecht` in `oberflaeche/ton.ts`), die auch der Feldzug nutzen kann |
| 6 | Büro als volles Hauptmenü, klingelndes Telefon (6a), Wochenschau (6b) |
| 7 | Fernseher auf dem Schreibtisch und Fernsehnachrichten, sobald das Fernsehnetz steht |
| 9 | Farben, Menüs und Musik je Jahrzehnt, Radio im Büro mit Musik und Nachrichten aus deinem Land |
| 13 | Computer auf dem Schreibtisch, Nachrichten im Netz, Bildschirme und Musik je Epoche bis 2060 |

### 5.18 Grenzen und Flüchtlinge

Alles in Etappe 6. Kosten und Wirkung der Stufen stehen in `POLITIK.md`, Abschnitt 10, die Wege der Wellen in `WELT.md`, Abschnitt 14.

- **Grenzen in Stufen:** offen → Kontrollposten → Zaun → Mauer mit Wachtürmen → Todesstreifen. Jede Stufe kostet mehr, hält mehr ab und wird zu Hause und in der Welt schlechter bewertet. Scharfe Kontrollen bremsen den Handel
- **Lücken:** Schmuggler und Fluchthelfer finden Schwachstellen und graben Tunnel. Die Grenzpolizei kann bestechlich sein. Fluchtversuche sieht die ganze Welt
- **Eine Mauer ist ein Symbol:** nach innen Sicherheit oder Angst, nach außen Kritik. Fällt sie, ist das ein großes Weltereignis
- **Flüchtlingswellen** entstehen aus Krieg, Hunger, Verfolgung, Katastrophen oder Armut und ziehen sichtbar über die Karte. Du kannst aufnehmen, Lager bauen, weiterleiten, abweisen oder die Grenze schließen
- **Integration** braucht Wohnraum, Arbeit und Schulen. Gelingt sie, gewinnst du Arbeitskraft, sonst wachsen Spannungen
- **Druckmittel:** Staaten schicken Flüchtlinge gezielt weiter oder halten sie gegen Geld zurück

### 5.19 Handel und Energie

Einzelheiten in `WELT.md`.

- **Echte Handelswege (5):** Seewege, Meerengen, Flüsse und Bahnlinien, dazu Pipelines ab 1955 und Luftfracht ab 1960. Wer eine Meerenge hält, kann Gebühren nehmen oder sperren
- **Weltmarkt:** Preise folgen Angebot und Nachfrage (3). Krieg, Sperren, Ernten und Kartelle bewegen sie (5 bis 7)
- **Verträge (5):** Quoten, Freihandel, Embargos und Sanktionen. Sanktionen tun beiden Seiten weh. Eigene Zölle legst du ab Etappe 7 fest
- **Konvois (5):** Handelsschiffe können angegriffen werden, Marine und Geleitzüge schützen sie
- **Energie:** Kohle (V1), Öl und Wasserkraft (3), Atomkraft (9), erneuerbare Energie (13). Strommangel bremst Industrie, Bahn und Radio. Wer andere mit Energie versorgt, hat ein Druckmittel
- **Schmuggel (7):** Embargos lassen ihn über Nachbarstaaten wachsen. Der Zoll deckt ihn auf, der Geheimdienst kann ihn selbst nutzen (8)

### 5.20 Einführung, Schwierigkeit und Staatseditor

- **Einführung (V1):** kein langes Lernkapitel. Ein Berater führt durch die ersten Minuten in Westdeutschland und erklärt nur, was gerade gebraucht wird. Jedes neue System wird beim ersten Auftauchen kurz erklärt und lässt sich danach im Präsidentenbüro nachschlagen. Tipps sind abschaltbar
- **Drei Voreinstellungen (V1.24):** Entspannt, Ausgewogen oder Unruhige Zeiten, dazu ein Regler für die Stärke der Opposition, auf Wunsch aus
- **Schwierigkeit (5):** kommt aus Land und Szenario und aus acht Reglern: Klugheit der Bots, Häufigkeit von Krisen, Geduld des Volkes, Hilfe der Berater, Konflikte in der Welt, Unruhe im Inneren, Stärke der Opposition und Schonfrist. Die drei Voreinstellungen stellen alle auf einmal. Atomwaffen, Naturkatastrophen, Putsche und Schnapsideen lassen sich abschalten, und ein freier Modus kennt keine Abwahl. Jeder Konflikt braucht auf jeder Stufe einen Grund, und Bots schummeln auf keiner (`WELT.md`, Abschnitt 10)
- **Eisenmodus (5):** auf Wunsch nur ein Spielstand, jede Entscheidung und jede Einstellung ist endgültig
- **Staatseditor:** Name, Flagge und Stärken vor dem Start (3). Der Rest folgt mit der ganzen Welt (5): Staatsform, Führung, Werte der Regionen, Schwächen, Startszenario, die Bot-Staaten und eigene Staaten auf der echten Karte. Auch die brauchen im Spiel Anerkennung. Eigene Szenarien lassen sich speichern und teilen

### 5.21 Bedienung und Oberfläche

Viel Tiefe, aber nie Überforderung. Die Oberfläche rechnet nichts selbst: Zu jedem wichtigen Wert liefert die Logik die Ursachen mit.

| Baustein | Was er tut | Etappe |
|---|---|---|
| **Übersicht** | | |
| Ampel-Balken | Fünf Kernwerte oben, Rot heißt hinschauen. Nie nur Farbe, immer auch Zeichen oder Text. In V1: Geld, Stimmung, Versorgung, Arbeit, Strom. Kontrolle und Sicherheit kommen mit dem Krieg (4), Ansehen in der Welt mit der Weltpolitik (5a). Ab dann erscheinen Versorgung, Arbeit und Strom nur noch, wenn sie gelb oder rot sind | V1, 4, 5a |
| Kartenebenen | Ein Tastendruck färbt die Karte: Stimmung (V1), Kontrolle und Nachschub (4), Handel, Strom und Bündnisse (5a), Kultur (10). Jede Ebene ist auch für Farbenblinde lesbar | V1 bis 10 |
| Zeitleiste | Unten steht, was in den nächsten Monaten kommt: Wahl, Abstimmung, fertige Bauten, Ablauf einer Entscheidung, Winterbeginn, fällige Versprechen und Ziele (V1), Mobilmachungen anderer (4), auslaufende Verträge (5a) | V1 bis 5a |
| Weiches Zoomen | Von der Weltkarte über das Land bis zur Stadt, ohne Ladebildschirm | 5a |
| Kamera zu Weltereignissen | Springt auf Wunsch von selbst dorthin, wo gerade etwas Großes geschieht. Am Anfang ist sie aus | 5a |
| Verlaufsgraphen | Geld, Stimmung und Versorgung über Monate und Jahre | 6a |
| **Entscheiden** | | |
| Entscheidungskarten | Wie Akten auf dem Schreibtisch, mit 2 bis 4 Antworten. Jede zeigt, was sie kostet, wer dafür und wer dagegen ist | V1 |
| Tastenkürzel | Pause, Tempo, Kartenebenen und Büro. Alles geht auch nur mit der Maus | V1 |
| Kontextmenü | Ein Rechtsklick zeigt die sinnvollsten Befehle für das, worauf du zeigst | 4 |
| Auswahl und Warteschlange | Mehrere Armeen mit einem Rahmen auswählen und in der Pause viele Befehle nacheinander planen | 4 |
| Bauen in Serie | Mehrere gleiche Gebäude hintereinander setzen (gebaut). Solange nichts begonnen hat, lässt sich ein Bauauftrag kostenlos zurücknehmen (4) | 1, 4 |
| **Verstehen** | | |
| „Warum?“-Knopf | Zeigt, woraus ein Wert gerade besteht. In V1 bei Stimmung, Geld, Versorgung, Arbeit, Strom und Preisen. Jedes spätere System bringt seine Erklärung mit | V1 |
| **Ruhe** | | |
| Anhalten nur bei Dringendem | Die Stufen und der Meldungsfilter stehen in `STAAT.md`, Abschnitt 2 | V1, Filter 6a |
| Automatisches Speichern | In festen Abständen (Startwert: alle 6 Monate) und beim Beenden | V1 |
| **Für alle** | | |
| Grafikstufen | Automatisch, Einfach, Mittel oder Schön. „Automatisch“ wählt, was auf deinem Rechner flüssig läuft | V1 |
| Skalierbare Schrift und Oberfläche | Größe in den Einstellungen wählbar | 4 |
| Sprachen | Zuerst Deutsch, dann Englisch | 12 |

Der Stil der Oberfläche folgt der Epoche (Abschnitt 5.17). Kleine Bewegungen und Geräusche bei Stempel und Unterschrift geben Entscheidungen Gewicht (4).

### 5.22 Was fesselt

- **Versetzte Bögen (V1):** Immer wird bald etwas fertig. Kurze Bögen dauern wenige Monate (Bau, Depesche), mittlere bis zu einem Jahr (Gesetz, Versprechen), lange mehrere Jahre (Wahl, später Forschung und Großprojekte). Endet einer, ist ein anderer gerade spannend
- **Echte Dilemmas (V1):** Keine Antwort ist einfach gut. Jede kostet Geld, Vorräte, Freunde oder die Stimmung einer Gruppe
- **Figuren mit Gedächtnis:** Dieselben erfundenen Personen kommen wieder und erinnern sich an deine Taten. V1 beginnt mit einer kritischen Journalistin, einem Zechendirektor, einer Bäuerin und einem Unternehmer. Fremde Staatschefs folgen in 5a, Minister und Anführer von Protesten in 6a. Ab dann reichen Spätfolgen über Jahre: Ein Gefallen von 1952 wird 1961 eingefordert. Jede Figur merkt sich ihre fünf wichtigsten Erlebnisse mit dir (Startwert). Sie hat eine eigene Sprechweise, und ab 5a altert ihr Porträt und zeigt ihre Laune
- **Seltene Figuren (ab 5a):** Übertriebene, erfundene Typen mit echten Stärken und Schwächen, höchstens zwei zugleich (Startwert). Jede stellt dich vor eine Entscheidung, die es sonst nicht gäbe (`WELT.md`, Abschnitt 9)
- **Chronik:** Schlagzeilen und Wendepunkte deiner Partie zum Nachlesen im Büro (V1), später mit Tagebuch und Wochenschau (6b)
- **Sichtbarer Fortschritt:** Trümmer verschwinden, Häuser werden besser, und das Büro vergleicht „Januar 1950 und heute“ in Zahlen (V1). Meilensteine werden mit einer Titelseite gefeiert, ab 5b auch mit einer Parade. Ab Etappe 9 zeigt ein Knopf den Vergleich auch als Bild
- **Ziele:** In V1 die Wiederwahl und kleine Zwischenziele auf der Zeitleiste. Ab 5a schlägt das Spiel passende Ziele vor, etwa „Werde Exportweltmeister“ oder „10 Jahre Diktatur ohne Aufstand“. Dazu wählst du bis zu drei eigene, zum Beispiel „nie einen Krieg beginnen“ (Startwert)
- **Geheimnisse:** versteckte Bodenschätze (5b), ein Verräter im Kabinett (6a), geheime Abkommen anderer (8). Alle kündigen sich an, wenn man hinschaut
- **Neuanfang statt Frust:** siehe Abschnitt 4, „Nach dem Sturz“ und „Wer oben ist, hat neue Probleme“
- **Gutes Gefühl beim Aufhören (V1):** Beim Beenden fasst das Spiel die offenen Fäden zusammen: was bald fertig ist und was entschieden werden muss
- **Teilen:** Szenarien als Datei (5b), Chroniken und Bilder (12). Herausforderungen wie „Rette Jugoslawien 1950“ bekommen eine Bestenliste auf deinem Rechner (12)

**Spannungsregler (6a):** Auf eine Krise soll eine ruhige Aufbauphase folgen. Im Hintergrund achtet ein Regler darauf, dass weder Ruhe noch Hektik zu lange dauert.

| Lage | Wirkung (Startwerte) |
|---|---|
| 10 Monate lang nichts, was dich fordert | bestehende Ursachen reifen 25 % schneller |
| zwei Krisen gleichzeitig oder drei in 12 Monaten | bestehende Ursachen reifen 25 % langsamer |

- Er ändert nur, wie schnell etwas reift, das schon da ist: Unzufriedenheit, Rivalen, Spannungen. Er erfindet nichts, löst nichts aus und ändert keine Folgen
- Wer eine Ursache beseitigt, bekommt die Krise nie. Alle Vorwarnzeiten bleiben gleich
- Er gehört zum Spielstand: Gleicher Startwert und gleiche Befehle ergeben dieselbe Partie. Bots haben dadurch weder Vorteil noch Nachteil
- Die Werte gelten für die Einstellung „Normal“ bei der Häufigkeit von Krisen (`WELT.md`, Abschnitt 10). In V1 sorgt der feste Takt der Entscheidungen für den Wechsel

**Was Spieler an anderen Strategiespielen oft stört, und unsere Antwort**

| Kritik | Antwort | Etappe |
|---|---|---|
| Krieg ist langweilig oder lauter Kleinkram | drei Stufen beim Befehlen (Abschnitt 5.6) | 4 |
| Frieden wird über meinen Kopf hinweg geschlossen | Ein Frieden gilt für dich nur, wenn du ihn selbst annimmst | 4 |
| Armeen springen nach dem Krieg nach Hause | Truppen ziehen immer sichtbar über die Karte | 4 |
| Vor einem Krieg weiß niemand, wer mitmacht | Du siehst vorher, wer wahrscheinlich eingreift und warum | 4, mit Bündnissen 5a |
| Alle Länder fühlen sich gleich an | Wüste, Gebirge und Küste ändern Wirtschaft und Krieg spürbar, jedes Land hat sein Szenario | 5a |
| Große Länder machen nur Arbeit | Minister übernehmen (Abschnitt 5.5) | V1.28 in Westdeutschland, sonst 6a |

### 5.23 Trophäen, Wahrzeichen und Easter Eggs

| Baustein | Was er bringt | Etappe |
|---|---|---|
| Trophäenraum | Fahnen, Geschenke, Verträge und Orden mit ihrer Geschichte (`STAAT.md`, Abschnitt 2) | 6a |
| Orden verleihen | stärkt die Loyalität, nutzt sich ab (`STAAT.md`, Abschnitt 5) | Generäle 4, Minister 6a |
| Wahrzeichen erobern oder schützen | Jede Hauptstadt hat ein Wahrzeichen. Wer die Stadt nimmt, bekommt es. Wird es zerstört, trifft das ein ganzes Volk (`MILITAER.md`, Abschnitt 6) | 4 |
| Wahrzeichen bauen | Fernsehturm, Brücke, Stadion und Oper (7), Staudamm und Raumfahrtzentrum (9). Bringen Stolz, Tourismus und Ansehen. Je Stadt höchstens eines (Startwert) | 7, 9 |
| Gedenkstätten | An Orten großer Schlachten. Gemeinsames Gedenken nähert zwei Staaten über Jahrzehnte an, ein Siegesdenkmal hält den Streit wach | 6b |
| Sammelalbum | Briefmarken, Münzen und Geldscheine deines Landes über die Jahrzehnte, in der Diktatur mit deinem Gesicht | 6b |
| Erfolge | zum Beispiel „Überlebe 3 Putschversuche“ oder „Gewinne eine Wahl mit 99 %“ | 12 |
| Ruhmeshalle | deine besten Partien mit ihrer Chronik | 12 |
| Eigene Entwürfe | ein Wahrzeichen selbst gestalten | 12 |

**Easter Eggs:** nur eigene Anspielungen und Parodien, keine geschützten Namen, Logos oder echten Personen. Sie geben keinen Vorteil, und niemand muss sie finden. Die Einzelheiten stehen in `IDEEN-2026-12-29.md`, Kapitel 35.

In Westdeutschland 1950 sind schon 14 versteckt, neun mit wahrem Kern und fünf nach Filmen. Welche, wird hier nicht verraten. Wer eines findet, liest im Album „Kuriositäten“ (Büro, Blatt Presse), was daran stimmt. Alle späteren kommen in dasselbe Album.

| Etappe | Easter Egg |
|---|---|
| 5a | ein Komet am Himmel und eine winzige Stadt, die angeblich unbesiegbar ist |
| 5b | eine kleine Stadt mit einem Geheimnis |
| 6a | absurde Schlagzeilen im April, Werbeplakate und Anzeigen mit Anspielungen auf alte Spiele |
| 7 | eine erfundene Firma, deren Produkte man kaufen kann |
| 8 | ein geheimer Code, den ein sterbender früherer Geheimdienstchef verrät |
| 9 | ein friedliebender Minister mit heimlicher Vorliebe für Atomwaffen |

**Aus der Geschichte und aus Filmen.** Je Etappe höchstens vier davon bauen und den wahren Kern vorher noch einmal nachschlagen. Die Pointe ist nie ein Land, sondern immer ein Amt, ein Tier oder ein Gegenstand.

| Etappe | Easter Egg | Auslöser | Text | Art |
|---|---|---|---|---|
| 5a | Landeverbot für Untertassen | Südfrankreich, ab Oktober 1954 | „Ein Weinort an der Rhône verbietet fliegende Untertassen. Bisher hat keine dagegen verstoßen. Das Verbot wirkt.“ | wahr |
| 5a | Spaghettiernte | Tessin, April 1957 | „Im Tessin läuft die Spaghettiernte. Der Winter war mild, die Bäume hängen voll.“ | wahr |
| 5a | Der leiseste Krieg | Ort bei Granada, bis November 1981 | „Dieser Ort liegt seit 1809 mit Dänemark im Krieg. Gefallen ist noch nichts, nicht einmal ein Schuss.“ | wahr |
| 5a | Auswärtsspiel nebenan | Stuttgart Oktober 1953, Saarbrücken März 1954 | „Länderspiel in Stuttgart: 3:0 gegen das Saarland. Die Gäste hatten es nicht weit.“ | wahr |
| 5a | Süßes ist frei | Großbritannien, Februar 1953 | „Süßigkeiten sind wieder frei. Die Schlange reicht bis zur Schule. Die Schule ist leer.“ | wahr |
| 5a | Die Emus sind noch da | Australien, Akteneintrag | „Aktenvermerk: 1932 zog hier das Militär gegen Emus aus. Die Emus sind noch da.“ | wahr |
| 5b | Eingebürgerte Butter | August 1963, oder wenn eine Grenze per Vertrag wandert | „Im Dorf parken Lastwagen bis in die Vorgärten. Um Mitternacht zieht die Grenze um. Am Morgen ist die Butter eingebürgert.“ | wahr |
| 5b | Zwei Kreise | Rhein zwischen Bonn und Frankfurt | „Hier wurden 1919 mit dem Zirkel zwei Kreise gezogen. Sie berühren sich nicht. Dazwischen lag jahrelang ein eigener Freistaat.“ | wahr |
| 5b | Berghotel im Winter | Alpen, Dezember bis Februar | „Berghotel, im Winter geschlossen. Der Hausmeister schreibt einen Roman. Bisher hat er einen Satz, den aber sehr oft.“ | Film |
| 6a | Abgeordneter, den es nicht gibt | Parlament ab 1980, ein Wahlergebnis passt zur Stahlmenge | „Der Abgeordnete Nirgendorf hat das Ergebnis genau vorhergesagt. Er rechnet nur mit Stahl. Gesehen hat ihn noch niemand.“ | wahr |
| 6b | Gut gekühlter Streit | kleine Arktisinsel, 1984 bis 2022 | „Unter der Flagge steht eine Flasche Schnaps. Nächstes Jahr steht hier eine andere Flagge und ein Whisky. Der Streit gilt als gut gekühlt.“ | wahr |
| 6b | Der Pinguin schreitet die Front ab | Edinburgh, nach einem Vertrag mit Norwegen | „Der Pinguin wurde befördert. Er schreitet die Front selbst ab.“ | wahr |
| 7 | Einundvierzig Nachbarn | Hamburg, Dezember 1952 bis Februar 1953, mit dem Fernsehnetz | „Im dritten Stock steht ein Fernseher. Davor sitzen 41 Nachbarn. Vier davon kennt die Familie.“ | wahr |
| 7 | Hoher Besuch im Rhein | Bonn, Mai und Juni 1966 | „Ein weißer Wal schwimmt am Regierungssitz vorbei. Die Pressekonferenz ist unterbrochen. Der Minister hat auch hingesehen.“ | wahr |
| 7 | Zehn Minuten Schweden | 3. September 1967 | „Zehn Minuten lang steht ganz Schweden. Dann fahren alle rechts. Ein Elch hat nichts bemerkt.“ | wahr |
| 7 | Höflicher Springbrunnen | erstes Gutes Wohnhaus, wenn Stufe 3 regelmäßig erreicht wird | „Der Springbrunnen geht nur an, wenn Besuch kommt. Du giltst gerade noch als Besuch.“ | Film |
| 9 | Drei, zwei, eins | erster Raketenstart | „Drei, zwei, eins. Das Rückwärtszählen stammt aus einem Stummfilm von 1929. Die Techniker fanden es überzeugend.“ | wahr und Film |
| 9 | Mann am Zeiger | Rathausuhr, Frühjahr 1980 | „Es gibt wieder Sommerzeit. Der Uhrmacher hängt am großen Zeiger und bittet um etwas Geduld.“ | wahr und Film |
| 10 | Dieselbe Stimme aus allen Fenstern | Juli 1954, mit dem Sportsystem, statt des heutigen Endspiels | „Es regnet, und niemand ist unterwegs. Aus allen Fenstern kommt dieselbe Stimme. Es scheint um Fußball zu gehen.“ | wahr |

### 5.24 Lebendige Welt

Alles Sichtbare spiegelt echte Werte, nichts ist bloße Deko. Die Anzeige ändert nie den Spielstand.

| Etappe | Was dazukommt |
|---|---|
| V1 | **Tag und Nacht:** ruhiger Wechsel, nachts Licht in bewohnten Häusern und laufenden Betrieben. Lesbarkeit geht vor, der Wechsel ist abschaltbar. Bei reduzierter Bewegung bleibt es Tag |
| V1 | **Verkehr:** Lastwagen und wenige Züge zwischen den Städten. Ihre Zahl folgt der Wirtschaft des letzten Monats |
| V1 | **Bürger anklicken:** Ein Wohnhaus zeigt einen Menschen mit Name, Beruf, Familie und einem Satz Meinung. Alles folgt aus Gruppe, Bezirk und den wahren Gründen dort |
| V1 | **Leserbriefe:** ab und zu einer in der Zeitung. Antworten ist freiwillig und wirkt ein wenig im Bezirk |
| nach V1 | **Blick aus dem Bürofenster** auf deine Hauptstadt. Kräne auf Baustellen, Boote auf den Flüssen, Vögel und Tiere, wo es ruhig und sauber ist. Wahlplakate, die nach der Wahl verblassen. Ein Betrieb, der lange stillsteht, wächst langsam zu |
| 4 | Rauch über umkämpften Städten. Sichtbare Mobilmachung: Abschiede am Bahnhof, verdunkelte Fenster, Schlangen vor den Läden. Stadtgeräusche nach Lage: Baulärm im Boom, Sirenen in Krisen, Kirchenglocken an ruhigen Tagen |
| 5a | Schiffe und Züge auf den echten Handelswegen, in den Häfen wird entladen. Fremde Städte wachsen oder verfallen sichtbar. Der Auslandsfunk bringt Weltnachrichten |
| 5b | Schnee im Winter, Ernte im Herbst, Regen und Sturm mit Folgen |
| 6a | Stimmung im Straßenbild: Fahnen und Straßenfeste oder Graffiti, Streikposten und leere Läden. Menschenmengen bei Protesten, Bittsteller im Vorzimmer |
| 6b | Feiertage einführen oder abschaffen, die man auf der Karte sieht. Nach einem Machtwechsel liegen gestürzte Denkmäler auf den Plätzen. Drei Familien begleiten dich mit Briefen über Generationen (Abschnitt 5.2). Mit jeder Stufe der Staatsform ändern sich Plakate, Zeitungen und Straßenbild, bis Soldaten Streife gehen |
| 7 | Staus im Boom, Dürre und Hochwasser. Touristen, Gastarbeiter und Auswanderer ziehen sichtbar über die Grenzen |
| 9 | Mode, Autos, Musik und Bauweise wechseln mit den Jahrzehnten. In einer Atomkrise ziehen Flotten und Flugzeuge über die Karte, vor den Läden stehen Schlangen |
| 10 | Eigene Stars aus Sport, Musik und Film, die du fördern, nutzen oder verbieten kannst. Nationalsport mit Ligen und großen Turnieren, Siege heben die Stimmung im ganzen Land |
| 13 | Hochhäuser aus Glas, Windräder und Solarfelder, ab 2030 Lieferdrohnen. Alte Reviere verfallen oder werden umgebaut |

## 6. Kluge Bots

Bots sollen spannende Gegner und Partner sein, keine perfekten Rechenmaschinen.

**Regeln**
- Sie spielen nach denselben Regeln und Kosten wie du, ohne Bonus-Rohstoffe und ohne Blick durch den Nebel. Ihre Regionen werden aber ohne einzelne Träger berechnet. Schwierigkeit entsteht nur aus Startlage und Klugheit
- **Abwägen statt würfeln:** Jede Entscheidung folgt aus Nutzen, Risiko, Kosten und Charakter. Der Zufall wählt höchstens zwischen fast gleich guten Möglichkeiten
- **Sie nennen Gründe:** in Depeschen, auf Gipfeln und in Reden, zum Beispiel „Wir können eure Truppen an unserer Grenze nicht hinnehmen“
- **Menschliche Fehler:** Überschätzung, Stolz, Ideologie und schlechte Informationen führen zu Fehlern, die man erklären kann

**Führungspersonen:** Jeder Staat hat eine erfundene Führungsperson mit Charakter (vorsichtig, ehrgeizig, misstrauisch, ideologisch oder pragmatisch), Zielen und Gedächtnis. Wechselt die Führung durch Wahl, Putsch oder Tod, ändert sich das Verhalten spürbar. Die acht Regierungen des Europa-Testlaufs stehen in `WELT.md`.

**So denken sie**
1. **Lage:** Was fehlt mir? Wer bedroht mich? Wer wird zu mächtig? Es zählt nur, was der Staat wirklich wissen kann
2. **Ziel:** Aufbau, Ausbreitung, Rüstung, Projekt, Bündnis, Neutralität oder Krieg, abgeleitet aus Rohstoffen, Nachbarn, Geschichte und Staatsform, gewichtet nach Charakter. Alle 36 Monate wird es neu bewertet
3. **Plan:** mehrere Schritte über Jahre, zum Beispiel erst Verbündete, dann Rüstung, dann ein Ultimatum. Ein Krieg wird mindestens 6 Monate lang vorbereitet, mit Mobilmachung, Partnern und Kriegsgrund, und nur bei guten Aussichten begonnen
4. **Umsetzung:** Jede mögliche Handlung bekommt einen Wert aus Nutzen, Kosten und Risiko, der Charakter verschiebt die Gewichte. Kräfte bündeln, Reserve halten, bei schlechter Lage abbrechen oder Frieden anbieten
5. **Umdenken:** Scheitert ein Schritt, sucht der Staat einen anderen Weg zum selben Ziel

**Wie oft (5)**

| Staaten | Planung |
|---|---|
| Großmächte | jeden Monat ausführlich |
| Mittelmächte | alle 2 bis 3 Monate |
| Kleinstaaten | alle 6 Monate, bei wichtigen Ereignissen sofort |

Handel und Verbrauch laufen bei allen jeden Monat. Wird ein kleiner Staat wichtig, denkt er so gründlich wie ein großer.

**Wie sie auf dich reagieren:** Wird ein Staat zu stark, schließen sich andere gegen ihn zusammen. Vertragsbruch bringt Misstrauen, Hilfe bringt Dankbarkeit, die mit den Jahren verblasst. Auch Bot-Regierungen können Wahlen verlieren, gestürzt werden oder zur Diktatur werden. Sie nutzen denselben Verhandlungstisch und denselben Geheimdienst. Sie bewerten Deals nach Nutzen, Vertrauen und Abhängigkeit. Eine Reihe schlechter Kleindeals darf sie nicht ausnehmen. Wie sie sich auf deinen Stil einstellen, bluffen, einen Hauptrivalen bekommen und auf ihr eigenes Volk hören, steht in `WELT.md`, Abschnitt 9.

**In dieser Reihenfolge entstehen sie**

| Schritt | Was dazukommt | Etappe |
|---|---|---|
| 1 | stabile Wirtschaft | 3, gebaut |
| 2 | Ziele und Pläne in mehreren Schritten | 4 |
| 3 | Charakter und Gedächtnis | 4 für die acht Staaten, 5a für alle |
| 4 | Krieg, zuerst auf der großen Karte, dann in der Stadt | 4 |
| 5 | Diplomatie, Handel und Bündnisse in voller Tiefe | 5a |
| 6 | Anpassung an dich und Hauptrivale | 5a |

Der Krieg steht vor der vollen Diplomatie, weil er mit acht Staaten leichter zu prüfen ist. Bis dahin genügen Kriegsgrund, Urteil und Friedensangebot.

- **Eine Grundlage für alle:** Minister, Generäle und Geheimdienstchef denken genauso, nur gibst du ihnen das Ziel vor
- **Prüfung:** Hunderte Partien ohne Bild zählen, ob Staaten grundlos pleitegehen, ob immer derselbe gewinnt und ob lange nichts geschieht. Eine Entwickleransicht zeigt zu jeder Entscheidung, welche Möglichkeiten abgewogen wurden
- **Keine Sprach-KI:** Feste, nachvollziehbare Bewertungen sind schnell, kosten nichts und laufen ohne Internet. Später optional könnte eine Sprach-KI Gespräche auf Gipfeln ausformulieren. Entscheiden würde sie nie

## 7. Technik

- TypeScript, Vite und Vitest. Oberfläche in HTML und CSS
- **Eine einheitliche 3D-Ansicht schräg von oben:** Karte, Städte und Schlachten entstehen mit three.js, lassen sich drehen und zoomen und teilen sich Modelle, Farben und Licht. Die Modelle werden im Code gebaut. Flach bleibt nur die kleine Lagekarte. Die Weltkarte ist es heute auch noch und bekommt den 3D-Stil mit Etappe 4, wenn dort Armeen ziehen und kämpfen (Paket 4.3)
- **Schlachten ohne Bild testbar:** Die Regeln laufen ohne Browser. Das Bild zeigt nur, was sie ausgerechnet haben. Dieselben Befehle führen mit und ohne Bild zum selben Ausgang
- **Flüssig geht vor Effekten:** Drei Grafikstufen (Einfach, Mittel, Schön) ändern Schatten, Schärfe und Menge der Einzelheiten, nie die Regeln. „Automatisch“ sucht die passende aus. Was ruckelt, wird vereinfacht
- **Große Städte (11):** Hauptstädte und wichtige Städte bekommen beim Heranzoomen große, belebte Bilder mit Verkehr, Rauch und Menschen
- **Weltkarte:** erzeugt aus gemeinfreien Daten von Natural Earth, mit Grenzen von 1950. Das Ergebnis liegt als Datei im Projekt, das Spiel lädt nichts aus dem Netz nach
- Spiellogik strikt getrennt von der Darstellung, ohne Browserzugriff. Sie liefert zu jedem wichtigen Wert auch die Ursachen
- Zufall über einen Startwert, damit sich Partien wiederholen lassen. Er legt Ausgangslage, Wetter und den Gang der Weltwirtschaft fest. Wahl, Streik und Weltmarktkrise werden nie gewürfelt
- **Viele Staaten:** Das Denken der Bots verteilt sich über die Schritte eines Monats, damit rund 80 Staaten das Bild nicht ruckeln lassen (Richtwerte in `REGELN.md` und `WELT.md`)
- **Endlose Partien:** Alte Meldungen, Verträge und Statistiken werden zusammengefasst, damit Spielstände nicht unbegrenzt wachsen
- Spielstand als JSON, gespeichert im Browser
- Werte für Kosten, Zeiten und Wirkung in eigenen Dateien
- Skript für Bot-gegen-Bot-Partien ohne Grafik
- Keine Namen, Bilder oder Töne aus anderen Spielen

## 8. Etappen

### Das nächste Ziel: die erste spielbare Version (V1)

**Westdeutschland 1950.** Ein Land, ein Szenario, eine Aufgabe: Bau das Land in 30 Monaten so auf, dass du wiedergewählt wirst. V1 soll schnell Spaß machen und zeigen, ob das Grundgefühl aus Aufbau, Volk und Politik stimmt. Bis sie fertig ist, geht sie jeder anderen Etappe vor.

| Enthalten | Umfang |
|---|---|
| Szenario | Januar 1950 auf der echten Karte: sechs Bezirke, zehn Städte mit Bonn als Regierungssitz, Trümmer, Wohnungssuchende und knappe Vorräte |
| Aufbau | elf Waren mit sichtbaren Trägern, zwei Wege zur Nahrung (Brot und Konserven), Arbeiter aus dem eigenen Bezirk, Arbeitswege, drei Stufen Lebensstandard, Heizen im Winter |
| Volk | drei Gruppen (Arbeiter, Bauern, Unternehmer), Stimmung je Bezirk mit Gründen |
| Politik | vier Parteien, acht Gesetze, drei Steuern |
| Präsidentenbüro | Schreibtisch mit Depeschen und Entscheidungskarten, Reiter für Haushalt, Volk, Gesetze und Presse, vor der Wahl auch Wahlkampf, Chronik |
| Presse | ein Blatt je Gruppe und der Rundfunk, Schlagzeilen zu deiner Politik, Leserbriefe |
| Wahl | Wahlkampf ab 6 Monate vorher, erste Wahl nach 30 Monaten, danach alle 48. Du kannst sie verlieren |
| Bedienung | Ampel-Balken, „Warum?“-Knopf, Zeitleiste, Tastenkürzel, automatisches Speichern, Grafikstufen (Abschnitt 5.21) und ein Berater, der durch die ersten Minuten führt (5.20) |
| Was fesselt | versetzte Bögen, Figuren mit Gedächtnis, sichtbarer Wiederaufbau, Zusammenfassung beim Beenden (5.22) |
| Lebendige Karte | Tag und Nacht, Lastwagen und Züge, anklickbare Bürger (5.24) |

**Noch nicht enthalten:** Krieg, andere Staaten als Akteure, Diktatur, Spionage, Stadtschlachten und große Städte zum Heranzoomen.

**Fertig, wenn**
- du Westdeutschland 1950 starten kannst, Gebäude setzt und Träger Waren liefern siehst
- die drei Gruppen in jedem Bezirk spürbar auf Bau, Steuern, Gesetze und Entscheidungen reagieren und jeder wichtige Wert auf „Warum?“ seine Ursachen nennt
- Schlagzeilen und Chronik deine Politik festhalten und das Büro „Januar 1950 und heute“ vergleicht
- man dem Land den Wiederaufbau ansieht: weniger Trümmer, bessere Häuser, mehr Licht und mehr Verkehr
- die Wahl nach 30 Monaten von deiner Politik abhängt: Ohne Zutun verlierst du deutlich. Folgst du dem Berater, gewinnst du knapp bis gut, mit kluger Politik klar. Überzogene Steuern oder leere Regale verlieren
- jemand, der das Spiel nicht kennt, ohne weitere Hilfe bis zur Wahl kommt

**Festlegungen dazu (Startwerte)**
- **Tempo:** Ein Monat dauert 24 Sekunden, 30 Monate laufen bei Normaltempo also in rund 12 Minuten durch. Mit Planen in der Pause soll ein Durchgang höchstens 20 Minuten dauern
- **Entscheidungen:** alle 2 bis 4 Monate eine, also etwa alle 1 bis 2 Minuten, dazu Bau, Gesetze, Warnungen und Wahlkampf. Mindestens 16 verschiedene Anlässe, einige mit einem Nachspiel 6 Monate später
- **Nie eine Sackgasse:** Was fehlt, verkauft ein namenloser Weltmarkt teurer. Selbst herstellen lohnt sich immer mehr
- **Nach der Wahl:** Gewinnst du, geht es weiter, mit V1.25 in eine zweite Amtszeit mit eigenen Themen. Verlierst du, nennt das Spiel die wahren Gründe, und du beginnst eine neue Partie, spielst ohne Wahlen weiter oder gehst ab V1.26 für 12 Monate in die Opposition. Der volle Weg nach dem Sturz kommt später (Abschnitt 4)
- Der Startwert verteilt Trümmer, Häuser und Ereignisse jedes Mal etwas anders, die Karte bleibt gleich

**So wird V1 danach vertieft** (`IDEEN-2026-12-29.md`, Kapitel 48 bis 50, Pakete V1.22 bis V1.26): Zuerst bekommt die Opposition ein Gesicht, dann folgt das Radioduell. Das Kabinett ist als V1.28 vorgezogen, weil bis dahin zu viele Entscheidungen beim Spieler landeten. Danach kommen die Voreinstellungen, die zweite Amtszeit und die kurze Opposition. Jedes Paket ist für sich spielbar, und alte Spielstände laden weiter. Verschiebt eines die Wahl, wird neu gemessen, ob das Fertig-Kriterium oben noch stimmt.

### Zwei Spielarten

Es gibt zwei Partien nebeneinander mit **einem Regelsatz**. Waren, Betriebe, Arbeitswege, Lebensstandard, Winter, Gruppen, Parteien, Gesetze und Steuern sind von Anfang an in beiden gleich.

| | Westdeutschland 1950 | Europa-Testlauf |
|---|---|---|
| Zweck | erste spielbare Version, der große Knopf beim Start | Bots mit wenigen Staaten prüfen |
| Du spielst | Westdeutschland als Demokrat | eines von acht Ländern als Demokrat, als eingesetzter Machthaber erst mit 6b.13 |
| Heimatkarte | ganz Westdeutschland, sechs Bezirke, zehn Städte | Umland deiner Hauptstadt, ein Bezirk |
| Andere Staaten | keiner handelt | acht handeln selbst. Die übrigen sind sichtbar, ihre Grenzen bleiben bis Etappe 5a geschlossen, Zwischenhändler handeln für sie |
| Ein Monat | 24 Sekunden | 12 Sekunden |
| Wohnungssuchende | ja | nein |
| Stand | gebaut, Probe mit Neulingen offen | bleibt spielbar und wird mit Etappe 4 weitergeführt |

Ausbau von Regionen, Rangliste, Staatsziele, Verträge zwischen Staaten, Machtstützen und der einfache Staatseditor gehören zum Europa-Testlauf. Gegenkandidatur, Radioduell, die neue zweite Amtszeit und die kurze Opposition (V1.22, V1.23, V1.25 und V1.26) gehören zuerst zu Westdeutschland (Vorschlag).

Mit Etappe 5a geht der Testlauf in der ganzen Welt auf. Westdeutschland bleibt der empfohlene Start mit Einführung. Was später dazukommt, zum Beispiel acht Gruppen (6a) oder der volle Haushalt (7), gilt immer in beiden Partien.

### Alle Etappen

Nach jeder Etappe gibt es etwas zum Ausprobieren. Zusätzlich gilt für jede die Prüfung aus Abschnitt 0. Die sehr vollen Etappen 5 und 6 sind geteilt: Zuerst kommt, was den Spaß trägt.

| Nr. | Etappe | Fertig, wenn ... |
|---|---|---|
| 1 | **Karte und Aufbau** (gebaut) | man Gebäude setzen kann und Träger sichtbar Waren liefern |
| 2 | **Volk, Wahlen und erste Gesetze** (gebaut) | acht Gesetze durch das Parlament müssen und spürbar wirken, Schlagzeilen darauf reagieren und schlechte Politik zur Abwahl führt |
| 3 | **Europa 1950 und erste Bots** (gebaut) | du eines von acht Ländern auf der echten Europakarte als Demokrat übernimmst, nach einer Abwahl neu beginnst oder ohne Wahlen weiterspielst und acht Staaten 100 Monate ohne Eingriff wachsen, handeln und nie stecken bleiben |
| **V1** | **Erste spielbare Version: Westdeutschland 1950** (gebaut, Probe mit Neulingen offen) | siehe oben |
| 4 | **Krieg und Stadtschlachten** | Nachschub, Gelände und Moral Schlachten entscheiden, du eine Hauptstadt Viertel für Viertel stürmen oder aushungern kannst, die Dauer dem Widerstand der Stadt folgt, ein Krieg vom Anlass bis zum Frieden durchspielbar ist, Gebiet ohne Truppen verloren geht, Gefangene im Frieden zählen und Bots geplant angreifen, sich verteidigen und Frieden suchen |
| 5a | **Die ganze Welt: Länder und Diplomatie** | rund 80 Staaten 240 Monate flüssig laufen, selbst handeln und ihre Gründe nennen, jedes Land mit eigener Lage spielbar ist, eine gesperrte Meerenge Preise bewegt, Bots sinnvolle Gegenangebote machen und Sanktionen beiden Seiten messbar wehtun |
| 5b | **Die ganze Welt: Meere, Kolonien und Geldgeber** | eine Flotte eine Meerenge sperren und eine andere sie öffnen kann, das Wetter Feldzüge bremst, eine Kolonie aus eigenem Antrieb unabhängig wird und Weltbank und Konzerne eigene Ziele verfolgen |
| 6a | **Volk und Macht: Minister, Protest und Skandale** | du jeden Bereich abgeben und zurückholen kannst, ein Minister nach sichtbaren Warnzeichen aus nachvollziehbarem Grund die Seite wechselt, das Kabinett vor dir über eine große Frage streitet, Protest über sechs Stufen zum Aufstand wächst und ein Skandal eine Regierung stürzen kann |
| 6b | **Volk und Macht: Staatsform, Grenzen und der Anführer als Mensch** | eine Demokratie in derselben Partie schleichend, über den Notstand oder durch einen Selbstputsch zur Diktatur und wieder zurück werden kann, Gerichte und Volksabstimmungen auch gegen dich entscheiden, jede Grenzstufe Folgen hat und du nach einer Abwahl mit deiner Figur und einer eigenen Bewegung zurückkommen kannst |
| 7 | **Geld und Wirtschaft** | Minister und Parteien um den Haushalt streiten, gedrucktes Geld die Preise treibt, ein Staatsbankrott überstanden werden kann, eine Missernte ohne Vorsorge zum Hunger führt und Planwirtschaft und Marktwirtschaft sich deutlich anders spielen |
| 8 | **Geheimdienst, Untergrund und Rückkehr** | du einen Staatschef erpressen und selbst erpresst werden kannst, Rebellen ohne Drehbuch entstehen, du nach einem Putsch aus dem Untergrund zurück an die Macht kommen kannst und dein Staat den Verlust der Hauptstadt mit Ausweichsitz übersteht |
| 9 | **Technik, Wettlauf und Abschreckung** | jedes Jahrzehnt von 1950 bis 1990 neue Technik und ein eigenes Aussehen bringt, ein Staat als Erster auf dem Mond landet, eine Atomkrise mit Fehlalarm ohne Krieg zu lösen ist und in 50 Bot-Partien höchstens zwei einen Atomschlag erleben (Startwert) |
| 10 | **Kulturen, Föderationen und Bürgerkrieg** | eine abgespaltene Region den Weg vom Ausrufen bis in den Weltrat schafft, eine Bewegung einen Bürgerkrieg gewinnen kann, Bots eine Föderation gründen und verlassen und ein Reich mit 40 % der Welt sichtbar gegen Probleme von innen kämpft |
| 11 | **Große belebte Städte und Animationen mit Aussage** | eine Hauptstadt beim Heranzoomen Verkehr, Menschen und die Stimmung ihrer Viertel zeigt, man einer Schlacht ansieht, wer in Deckung geht, zögert oder aufgibt, sich dadurch kein Regelwert ändert und das Bild auf einem normalen PC flüssig bleibt |
| 12 | **Balance und Feinschliff** | in 50 Bot-Partien kein Weg zur Größe und keine Staatsform klar überwiegt und eine Partie über 1990 hinaus spannend bleibt |
| 13 | **Epochen nach 1990** | jede der drei Epochen bis 2060 mindestens eine neue Technik, eine neue Krise und einen neuen Weg zur Größe bringt und eine Partie auch nach 2060 weiterläuft |

### Weitere Systeme und ihre Etappe

Neben den Bausteinen aus Abschnitt 5 sind viele kleinere Systeme gewünscht. Jedes kommt erst, wenn seine Grundlage steht, und wird gestrichen, wenn es in der Testpartie keinen Spaß bringt.

| Etappe | System | Kern | Baut auf |
|---|---|---|---|
| 5b | Jahreszeiten und Wetter | Winter bremst Armeen, Regen macht Wege unpassierbar. Ab Etappe 7 auch Ernten | Nachschub |
| 5b | Stützpunkte im Ausland | gepachtet oder erzwungen, sichern Meerengen und Flotten | Verhandlungstisch, Marine |
| 5b | Manöver und Militärparaden | Drohung nach außen, Stolz nach innen | Spannungen |
| 5b | Gebiete kaufen, tauschen, verpachten | Land ohne Krieg gewinnen oder abgeben | Verhandlungstisch |
| 5b | Kolonien verwalten | ausbauen, freigeben oder festhalten, jeder Weg mit Folgen | ganze Welt |
| 5b | Schiedsgericht | Grenzstreit klären. Wer das Urteil missachtet, verliert Vertrauen | Weltrat |
| 5b | Seegrenzen und Fischereistreit | Boote, Netze und Küstenwache: ein Streit, der heiß läuft, ohne gleich Krieg zu sein | Marine, Schiedsgericht |
| 5b | Entwicklungshilfe | Geld und Fachleute für ärmere Staaten bringen Einfluss. Andere Geber bieten mit | Weltbank, Verhandlungstisch |
| 5b | Flughäfen und Pipelines | neue Handelswege, neue Ziele für Angriffe | Handelswege |
| 5b | Konferenzen | bis zu vier Staatschefs an einem Tisch, Lager bilden sich, Verbündete gewinnt man vorher (Kapitel 57) | Verhandlungstisch |
| 6a | Wehrpflicht oder Berufsarmee | viele Soldaten mit wenig Erfahrung oder wenige teure Profis | Gesetz Wehrdienst (4), acht Gruppen |
| 6a | Veteranen | wollen Arbeit, Wohnung, Rente und Anerkennung. Vergessene folgen einem unzufriedenen General | Krieg |
| 6a | Unglücke in Gruben und Werken | treffen nur Betriebe, die zu lange voll ausgelastet waren. Die Gewerkschaft warnt vorher (`WELT.md`, Abschnitt 15) | acht Gruppen, Presse |
| 6a | Unterwegs im Land | Besuche in Fabriken, Schulen und Katastrophengebieten bringen Volksnähe, kosten Zeit und können schiefgehen. Große Bauten weihst du selbst ein | Büro, Stimmung je Region |
| 6a | Staatsbesuche | roter Teppich, Parade und Bankett oder ein kühler Empfang: Jeder Gast versteht das Zeichen, das Volk auch | Büro, Verhandlungstisch |
| 6a | Kriegsberichterstatter | Ihre Fotos können die Meinung zu Hause kippen. Du lässt sie frei arbeiten, gibst ihnen Aufpasser mit oder sperrst sie aus | Krieg, Presse |
| 6a | Reden vom Balkon | Die Menge jubelt oder pfeift, je nachdem, ob Ton und Lage zusammenpassen | Wahlkampf |
| 6a | Gefälschte Statistiken | Minister schönen Zahlen, du merkst es erst, wenn es kracht | Minister |
| 6b | Gesellschaftlicher Wandel | Frauenrechte, Jugendkultur und Bürgerrechte wachsen mit den Jahrzehnten | Gesetze, acht Gruppen |
| 6b | Wahlrecht ändern | Wahlalter, Frauenwahlrecht, Wahlkreise neu zuschneiden: gerecht oder trickreich | Staatsform |
| 6b | Gerichte | unabhängig oder gehorsam, politische Gefangene, Amnestie und Begnadigung, Prozesse gegen eigene Kriegsverbrecher | Staatsform |
| 6b | Volksabstimmungen | große Fragen direkt vom Volk entscheiden lassen, auch gegen das Parlament | Wahlkampf |
| 6b | Wahlbeobachter | prüfen die erste freie Wahl nach einem Regimewechsel | Weltrat |
| 6b | Geheimarchive | nach einem Regimewechsel kommen alte Verbrechen und Verräter ans Licht | Staatsform |
| 6b | Präsidentengarde | Elitetruppe gegen Putsche, kann selbst zur Gefahr werden (`STAAT.md`, Abschnitt 5) | Loyalität, Staatsform |
| 6b | Mauer und Grenzbefestigung | siehe Abschnitt 5.18 | Staatsform |
| 6b | Der Anführer als Person | Alter, Gesundheit, Partner und Kinder | Büro, Nachfolge |
| 6b | Personenkult | Statuen, Porträts, Städtenamen: stärkt Angst und Stolz, fällt nach einem Sturz als Erstes | Geheimpolizei |
| 6b | Flagge, Hymne, Nationalfeiertage | ändern, um eine neue Identität zu formen | Stimmung je Region |
| 6b | Bürgerbriefe | siehe Abschnitt 5.2 | Büro, Presse |
| 6b | Tagebuch und Wochenschau | Das Tagebuch erweitert die Chronik aus V1, die Wochenschau zeigt Rückblicke im Stil alter Kinonachrichten | Chronik |
| 7 | Provinzen und Gouverneure | siehe Abschnitt 5.4 | Loyalität, Ämter |
| 7 | Gesundheit | Krankenhäuser und Impfungen gegen Seuchen, höhere Lebenserwartung | Haushalt |
| 7 | Bevölkerung und Rente | Geburten, Babyboom, Überalterung, wer bezahlt die Renten? | Haushalt |
| 7 | Städte wachsen von selbst | Wo Arbeit ist, ziehen Menschen hin. Fehlt Wohnraum, entstehen Slums am Rand | Bevölkerung |
| 7 | Migration | Gastarbeiter und Auswanderung: Menschen ziehen dorthin, wo Arbeit, Frieden und Rechte sind. Flüchtlinge kommen schon in Etappe 6b | Arbeitswege, Ämter |
| 7 | Verstaatlichen oder privatisieren | schnelles Geld gegen dauerhaften Einfluss | Konzerne |
| 7 | Börse und Aktien | Staatsfirmen an die Börse bringen, Spekulanten, Crash | Konzerne |
| 7 | Währung | Währungsreform, eigene Währung, Goldreserven | Inflation |
| 7 | Landwirtschaft und Hungersnot | Missernte und Dürre, Lebensmittelhilfe als Druckmittel | Wetter, Handel |
| 7 | Rationierung | Lebensmittelmarken verteilen Mangel gerecht und nähren den Schwarzmarkt. Im Krieg gibt es eine einfache Form schon ab Etappe 4 | Schwarzmarkt |
| 7 | Rüstungsexport | Geld und Einfluss, aber Mitverantwortung, wenn damit Krieg geführt wird | Urteil der Welt |
| 7 | Tourismus | Geld und Ansehen, bricht bei Krieg und Unruhen sofort ein | Stimmung je Region, Verkehr |
| 7 | Verschmutzung | Smog und verseuchte Flüsse, auch über Grenzen hinweg | Industrie, Stimmung je Region |
| 7 | Autobahnen | schnellere Wege, mehr Ölverbrauch | Haushalt |
| 7 | Fernsehnetz | mehr Reichweite für Politik und Presse, ab 1960 | Haushalt, Presse |
| 7 | Fernsehduelle | ab den 1960ern im Wahlkampf: vorbereiten, angreifen oder absagen | Fernsehnetz, Wahlkampf |
| 8 | Kriminalität und Mafia | Banden unterwandern Wirtschaft und Politik | Schwarzmarkt, Geheimdienst |
| 8 | Privatvermögen | eigenes Konto, Luxus, gekaufter Einfluss und Auslandskonto als Absicherung für den Sturz (Pakete 8.17 und 8.18) | schwarze Kassen |
| 8 | Exil | nach einem Sturz aus dem Ausland weiterspielen, siehe Abschnitt 4 | Untergrund |
| 8 | Wirtschaftsspionage | fremde Technik stehlen | Agenten |
| 8 | Agentenaustausch | gefangene Agenten tauschen, zum Beispiel auf einer Brücke, als eigene Szene | Gegenspionage |
| 8 | Funksprüche, Tarnfirmen und befreundete Dienste | drei Quellen neben den Agenten (`POLITIK.md`, Abschnitt 8) | Agenten |
| 8 | Doppelgänger | schützt Diktatoren vor Attentaten | Der Anführer als Person |
| 8 | Geiselnahmen und besetzte Botschaften | verhandeln, vermitteln lassen oder befreien, jede Wahl unter Zeitdruck | Untergrund |
| 8 | Terrorgruppen ab den 1970ern | Bedrohung und politische Krise, manche von Staaten unterstützt | Untergrund |
| 8 | Dissidenten und Exilregierungen | Asyl geben, unterstützen oder ausliefern | Geheimpolizei |
| 9 | Bildung und Universitäten | Forscher und Wachstum, aber auch kritische Studenten. Voll wirksam erst nach etwa 10 Jahren | Forschung |
| 9 | Rotes Telefon | direkte Leitung zwischen Großmächten, entschärft Krisen und hilft, einen Fehlalarm in wenigen Entscheidungen aufzuklären | Atomwaffen |
| 9 | Wettlauf um Talente | Forscher, Ingenieure und Ärzte gehen dorthin, wo es besser ist. Bleiben sie, forscht man schneller (Kapitel 60) | Forschung, Zuwanderung |
| 9 | Geheime Forschungsprojekte | Überschallflugzeug, Superschiff oder Regierungsbunker. Manche gelingen, manche verschlingen nur Geld, und Warnzeichen gibt es vorher (Kapitel 61) | Forschung, Haushalt |
| 9 | Alarmstufen | von Frieden bis Atomkrieg, weltweit sichtbar | Atomwaffen |
| 9 | Atomkrise am heißen Draht | sieben Krisentage im Lageraum um einen Streitpunkt aus der Partie, auch für Staaten ohne Atomwaffen (Kapitel 66) | Alarmstufen, Kabinett, Geheimdienst |
| 9 | Atomtests | Ansehen und Abschreckung, dafür Proteste und verseuchte Gebiete | Atomwaffen |
| 9 | Abrüstungsverträge | Inspektoren prüfen, Tricksen ist möglich und kann auffliegen | Atomwaffen, Verhandlungstisch |
| 9 | Zivilschutz | Bunker und Übungen: weniger Opfer, mehr Angst | Atomwaffen |
| 9 | Atomunfälle | selten, Folgen über Grenzen hinweg | Atomkraftwerk |
| 9 | Antarktis und Arktis | Ansprüche anmelden, Stationen bauen, später um Rohstoffe streiten | Forschung, Marine |
| 9 | Neue Hauptstadt, Land und Wasser umgestalten | siehe Abschnitt 5.12 | Haushalt, Institutionen |
| 10 | Weltgericht | Kriegsverbrecherprozesse, auch gegen dich. Urteile binden nur so stark, wie andere sie durchsetzen | Weltrat, Gerichte |
| 10 | Berühmte Persönlichkeiten | erfundene Sportler, Künstler und Forscher: fördern, ausbürgern, einsperren. Sie können überlaufen | Kultureller Einfluss |
| 10 | Boykott der Weltspiele | politisches Zeichen ohne Gewalt | Weltspiele |
| 10 | Bewerbung als Gastgeber | Weltausstellung und Weltspiele muss man erst gewinnen, mit Stimmen, Bauten und Versprechen (Kapitel 60) | Weltspiele, Weltrat |
| 10 | Rebellenlager und offener Bürgerkrieg | Lager ausbauen, die Menschen versorgen, Verbände führen, um Anerkennung werben (Kapitel 51) | Paket 8.16, neue Staaten |
| 10 | Währungsunion | gemeinsames Geld in einer Föderation | Währung, Föderation |
| 11 | Tagesablauf in der Stadt | morgens Pendler, mittags Markt, abends Kneipen und Kinos (Kapitel 54). Aufwendig und ohne neue Entscheidung | große Städte |
| 12 | Zeitraffer der Weltgeschichte | Grenzen über die ganze Partie ansehen, als Film mit den wichtigsten Schlagzeilen (Kapitel 60) | Geschichtsbuch |
| 12 | Statistiken und Diagramme | zu allem, was das Spiel zählt | alle Systeme |
| 12 | Fotomodus | schöne Bilder zum Teilen, gesammelt in einem Album der Amtszeit (Kapitel 61) | große Städte |
| 12 | Museum des Vermächtnisses | ein Rundgang durch die größten Erfolge und Fehler nach der Amtszeit, gefüllt aus Chronik und Urteil (Kapitel 62) | Trophäenraum, Geschichtsbuch |
| 12 | Was-wäre-wenn-Szenarien | kurze Herausforderungen mit klarem Ziel, etwa die Teilung Deutschlands verhindern (Kapitel 60) | Staatseditor, Ruhmeshalle |
| 12 | Modding | eigene Szenarien, Einheiten und Länder als Datei, zum Schluss der Etappe | Staatseditor |
| 13 | Raumstation, Mondbasis | siehe Abschnitt 5.12. Allein oder gemeinsam mit anderen Staaten (Kapitel 61) | Mondlandung |
| 13 | Private Militärfirmen | Söldner mit Drohnen und Fachleuten für Cyberangriffe | Söldnergruppen |
| 13 | Neue Ordnung nach 1990 | Blöcke zerfallen, halten durch oder kämpfen mit Problemen von innen, je nach Partie (Kapitel 67) | Blöcke, neue Staaten |
| 13 | Weltweite Finanzkrise | springt über Handel und Kredite von Land zu Land. Helfen, abwarten oder günstig einkaufen (Kapitel 67) | Börse, Staatsbankrott |
| 13 | Grundsatzfragen | Industrie halten oder umschulen, offenes oder kontrolliertes Netz, Automatisierung bremsen oder Grundeinkommen (Kapitel 67) | Gesetze, Haushalt |
| 13 | Epochenziel und Generationen | drei Ziele zur Wahl je Epoche, Erben alter Freunde und Rivalen, neue Wünsche der Volksgruppen (Kapitel 67) | Nachfolger, Meilensteine |
| 13 | Start 1990 oder 2020 | in einer vorbereiteten Welt beginnen (Kapitel 67) | alle drei Epochen |
| 13 | Klimawandel | Fluten, Dürre, Streit um die Verantwortung | Verschmutzung |
| 13 | Internet und Mobilfunk | neue Propaganda und neue Kontrolle | Fernsehnetz |
| 13 | Soziale Medien und Falschmeldungen | jeder kann senden, Gerüchte laufen schneller als Berichte | Internet |

Auch die geteilten Etappen und Etappe 7 bleiben voll. Überall steht zuerst der Kern (Arbeitspakete in Abschnitt 10), die kleinen Systeme folgen danach einzeln.

**Später, ohne feste Etappe**
- Monarchie mit Parlament, Militärjunta und Einparteienstaat als eigene Staatsformen. Nur, wenn sie sich spürbar anders spielen und mehr sind als der Stil einer Diktatur aus Paket 6b.12
- Der Flug zum Mars. Finn hat ihn hinter Raumstation und Mondbasis auf später verschoben (Kapitel 67)
- Weitere Epochen nach 2060 (Kapitel 67)
- Besonders wichtige Geheimaktionen der eigenen Agenten als kleine Missionen zum Selberspielen. Für Rebellen sind sie mit 8.16 eingeplant
- Ein Szenario, in dem man direkt als Rebell beginnt, ohne vorher regiert zu haben (Kapitel 51)

### Wo die Ideen aus den Kapiteln 48 bis 67 stehen

| Kapitel | Thema | Platz | Regeln |
|---|---|---|---|
| 48 | Gegenkandidatur, Radioduell | V1.22, V1.23, Kabinett in 6a.2 | `POLITIK.md`, Abschnitt 4 |
| 49 | Einstellungen | V1.24, alle Regler in 5b.10 | `WELT.md`, Abschnitt 10 |
| 50 | Nach der Wahl | V1.25, V1.26, volle Opposition in 6b.8 | `POLITIK.md`, Abschnitte 4 und 9 |
| 51 | Spielen als Rebell | 8.16, Lager und Bürgerkrieg in Etappe 10 | `POLITIK.md`, Abschnitt 9 |
| 52 | Erste Stadtschlacht | 4.6 | `MILITAER.md`, Abschnitt 6 |
| 53 | Städte erobern | 4.7, 4.16, 4.19, mit Agenten 8.13 | `MILITAER.md`, Abschnitte 6 und 11 |
| 55 | Mehr Tiefe im Gefecht | 4.22 | `MILITAER.md`, Abschnitt 6 |
| 56 | Auftrag des Geheimdiensts | 8.1, 8.13 | `POLITIK.md`, Abschnitt 8 |
| 57 | Gipfeltreffen | 5a.6, Konferenzen in 5b | `POLITIK.md`, Abschnitt 7 |
| 58 | Privatvermögen, Sanktionen und Zölle | 8.17, 8.18, 7.16 | `POLITIK.md`, Abschnitt 11, `WELT.md`, Abschnitt 6 |
| 63 | Ein ganzer Feldzug | 4.10, 4.20, 4.21 | `MILITAER.md`, Abschnitte 7 und 8 |
| 64 | Das Kabinett | V1.28, dann 6a.2, 6a.3, 6a.12, Nachfolger in 6b.7 | `STAAT.md`, Abschnitte 5 und 6 |
| 65 | Vom Demokraten zum Diktator | 6b.1, 6b.12, Prozess in 6b.2, Beschlagnahme in 8.17 | `POLITIK.md`, Abschnitt 1 |
| 66 | Atomkrise am heißen Draht | 9.1, 9.2 | `MILITAER.md`, Abschnitt 10 |
| 67 | 1990 bis 2060 | 13.1 bis 13.5, Mars auf später verschoben | `WELT.md`, Abschnitt 17, `STAAT.md`, Abschnitt 8, `MILITAER.md`, Abschnitt 9 |

Die Kapitel 54, 59, 60, 61 und 62 sind Sammlungen. Jede Idee hat genau einen Platz. Klein heißt: ein paar Regeln an etwas, das dann schon läuft. Groß heißt: ein eigenes Paket mit viel Bild oder neuer Bedienung. E steht für `ERWEITERUNGEN.md`: gewünscht, aber Umfang und Zeitpunkt sind noch offen.

| Kapitel | Stand schon im Plan | Klein | Mittel | Groß |
|---|---|---|---|---|
| 54 Lebendige Welt | Klick auf ein Gebäude (V1.15) | Bewohner kehren zurück (4.12), Soldatenbriefe (4.20), Kerzen bei Stromausfall (N3), Läden und Reklame (N3), blühende Felder und kürzere Sicht (5b.4), Anrufe von Staatschefs (6a.1), Privatleben der Minister (6a.2), Trecks und Kolonnen (6b.6), Veteranentreffen (6b.10) | wandernde Gerüchte (6a.7), Wälder und Flüsse (7.9) | Tagesablauf (Etappe 11) |
| 59 Geld und Macht | Konzerne als Gegenspieler (7.6) | Rohstoffe drosseln (5a.9), Schuldenfalle (7.2), am Schwarzmarkt mitverdienen (7.5), Enthüllungen (8.6) | reiche Förderer (7.6), Handelskrieg (7.16), Währungskrieg (7.16), Dynastie (8.18), Steueroasen (E 16) | |
| 60 Krisen und Szenarien | heißer Draht (9.1), Friedensmissionen (5a.7), geplante Hauptstadt (Etappe 9), Wahrheit oder Vertuschung (Etappe 9), eigenwillige Marionetten (Etappe 5, `MILITAER.md`, Abschnitt 12) | Chronik als Film (Etappe 12) | geteilte Stadt (6b.5), Seuchen (7.9), Talente (Etappe 9), Gastgeber der Weltspiele (Etappe 10), Was-wäre-wenn-Szenarien (Etappe 12), Geheimbünde (E 17) | |
| 61 Gesellschaft und Zukunft | Waffenhandel (7.13), Volksabstimmungen (6b.3), Koalitionen (6a.2), Religionsgemeinschaften (6a.9), Jugendbewegungen (6b.10) | Hymne bei Siegen (6b.10), Überläufer mit Jet (8.10), Album zum Fotomodus (Etappe 12) | Piraten (5b.3), Ölpest und Seen (7.9), geheime Forschungsprojekte (Etappe 9) | gemeinsame Raumstation (Etappe 13) |
| 62 Militär und Vermächtnis | Kriegsmüdigkeit (4.20), Tourismus (7.12), Altersaufbau (7.10) | investieren oder abziehen (4.12), Rivalität (5a.3), Manöver mit Folgen (5b.5), Skandal im Kabinett (6a.7), Museum (Etappe 12) | eigene Weltmarke (7.6), Militärakademie (E 19) | Bahn und Autobahn selbst ziehen (7.12), eigene Fahrzeuge (E 18) |

Ehrlich gerechnet wächst Etappe 4 dadurch um vier Pakete, die Etappen 6a, 6b und 7 um je eines und Etappe 8 um drei. Für die Etappen 9 und 13 stehen erst die Pakete aus den Kapiteln 66 und 67 fest. Wird es zu viel, rücken zuerst 4.22, 8.18 und 13.5 nach hinten, denn auf ihnen baut nichts auf (Vorschlag). Ganz wegfallen können sie nur mit Finns Zustimmung, alle drei hat er sich gewünscht.

### Warum diese Reihenfolge

Geordnet ist nach Spielspaß je Aufwand. Vorgezogen wird nur, was andere Bausteine brauchen.

| Etappe | Spielspaß | Aufwand | Warum hier |
|---|---|---|---|
| V1 Westdeutschland | sehr hoch | mittel | Verbindet, was schon gebaut ist, zu einem runden Spiel. Zeigt früh, ob das Grundgefühl stimmt |
| 4 Krieg | sehr hoch | groß | Der dritte Kern fehlt noch. Mit acht Staaten findet man Fehler der Bots viel leichter als mit 80 |
| 5a Länder und Diplomatie | sehr hoch | groß | Jedes Land wird ein neues Spiel, und am Verhandlungstisch bekommen die Staaten ein Gesicht. Die Regeln für Handel und Krieg sind dann schon erprobt |
| 5b Meere, Kolonien, Geldgeber | hoch | groß | Braucht die offene Welt. Flotten lohnen sich erst, wenn Handelswege zählen |
| 6a Minister, Protest, Skandale | sehr hoch | groß | Personen, Verrat und Skandale erzählen die besten Geschichten und bauen auf Parlament und Büro auf |
| 6b Staatsform, Grenzen, Anführer | hoch | groß | Der Wechsel der Staatsform wirkt erst, wenn Protest, Presse und Minister darauf reagieren |
| 7 Geld | hoch | mittel | Der volle Haushalt braucht Minister, die streiten, und Gruppen, die ihn spüren |
| 8 Geheimdienst | hoch | groß | Erpressung und schwarze Kassen leben von Skandalen, Loyalität und Geld. Die Rückkehr nach dem Sturz braucht Untergrund und unzufriedene Gruppen |
| 9 Technik | hoch | groß | Forschung braucht den Haushalt, Abschreckung braucht Weltrat, Geheimdienst und kluge Bots |
| 10 Zerfall | mittel bis hoch | groß | Wirkt erst, wenn es große Reiche gibt, und verbindet fast alle Systeme |
| 11 Große Städte | mittel | groß | Karte und Schlachten sind längst in 3D. Hier kommen Fülle und Leben dazu, aber keine neue Entscheidung. Ohne Schaden verschiebbar |
| 12 Feinschliff | mittel | mittel | Lohnt sich erst, wenn 1950 bis 1990 vollständig ist |
| 13 Nach 1990 | mittel | groß | Kommt zuletzt, damit die ersten 40 Jahre wirklich fertig werden |

Fast jede Etappe bringt auch der Heimatkarte etwas Neues, damit das Aufbauspiel nicht stehen bleibt: Zechen, Mühlen, Bäckereien, Schlachthöfe und bessere Häuser (V1), Waffenwerke, Kasernen und Festungen (4), Häfen und Flughäfen (5b), Denkmäler und Grenzposten (6b), Ämter, Krankenhäuser und Wahrzeichen (7), Institutionen (8), Universitäten und Großprojekte (9).

Nach V1 gibt es ein kleines, rundes Spiel. Nach Etappe 4 sind alle drei Kerne da. Alles danach macht es größer und tiefer. Nach jeder Etappe kann man ohne Verlust anhalten.

Das größte Risiko sind die Bots. Deshalb bleibt der Europa-Testlauf erhalten, und sie werden automatisch getestet, erst mit acht Staaten, dann mit der ganzen Welt.

## 9. Erweiterungen

Zusatzideen ohne feste Zusage stehen in `ERWEITERUNGEN.md`, zum Beispiel Bürgermeister mit eigenem Kopf, Erfinder in der Garage und Mehrspieler. Sie kommen einzeln dazu, nie mehrere auf einmal, und nur, wenn sie die Leitlinie aus Abschnitt 0 erfüllen.

## 10. Arbeitspakete

Die nächsten konkreten Pakete, in empfohlener Reihenfolge. Jede Zeile kann ein GitHub-Issue werden. Für jedes Paket gilt zusätzlich: Tests laufen grün, Speichern und Laden funktioniert, und Bots benutzen das Neue ebenfalls, soweit es für sie gilt.

### Erste spielbare Version: Westdeutschland 1950

Die Regeln aus V1.2 bis V1.8 und V1.10 gelten zugleich im Europa-Testlauf, und die Bots benutzen sie mit. Spielbare Zwischenstände: nach V1.5 (Aufbau), nach V1.8 (Volk und Geld). V1.12 ist die Abnahme und kommt zuletzt, nach V1.13 bis V1.17. V1.18 bis V1.27 vertiefen V1. V1.23 und V1.26 bauen auf V1.22 auf, V1.24 braucht sie für den Regler der Opposition.

| Nr. | Paket | Fertig, wenn ... | Stand |
|---|---|---|---|
| V1.1 | Partie „Westdeutschland 1950“ | der große Knopf im Startmenü sie öffnet und der Europa-Testlauf darunter erreichbar bleibt, man sechs Bezirke, zehn Städte mit Betrieben, Trümmer, Wohnungssuchende und knappe Vorräte vorfindet und über 100 Monate kein anderer Staat handelt | ✓ gebaut |
| V1.2 | Sichtbare Engpässe | man jedem stehenden Betrieb ohne Klick ansieht, was ihm fehlt, und sein Rauch aufhört | ✓ gebaut |
| V1.3 | Kohle, Brot und Konserven | Stahlwerk und Kraftwerk Kohle brauchen, aus Getreide über Mehl oder Vieh Nahrung wird, der Weltmarkt Fehlendes teurer liefert und im Test keine der elf Waren verschwindet | ✓ gebaut |
| V1.4 | Arbeiter, Wege und Wohnungssuchende | jeder Betrieb seine Leute nur aus dem eigenen Bezirk bekommt, ein weiter Arbeitsweg messbar bremst, beides schon beim Bauen dasteht und ein neues Haus sofort Wohnungssuchende aufnimmt | ✓ gebaut |
| V1.5 | Lebensstandard und Winter | Wohnhäuser bei guter Versorgung sichtbar aufsteigen und bei Mangel absteigen, beides Steuern und Stimmung ändert, und ein Winter ohne Kohle spürbar schmerzt, nachdem das Spiel ab September gewarnt hat | ✓ gebaut, die Warnung zählt schon ab Juli |
| V1.6 | Drei Gruppen, vier Parteien, acht Gesetze | Arbeiter, Bauern und Unternehmer auf dieselbe Entscheidung verschieden reagieren, jeder Wert seine Gründe mit Zahlen zeigt, vier Parteien abstimmen und die neuen Gesetze Wohnungsbau und Mitbestimmung wirken | ✓ gebaut |
| V1.7 | Stimmung je Bezirk | die Kartenebene (Taste V) jeden Bezirk mit Farbe, Zeichen und Prozent zeigt, auch für Farbenblinde lesbar, ein Klick die Gründe nennt und ein Ausbau vor Ort sie ändert | ✓ gebaut |
| V1.8 | Drei Steuern | man Lohnsteuer, Gewinnsteuer und Verbrauchsteuer im Büro einzeln ändert, sie sofort gelten und danach 3 Monate ruhen, die Folge je Gruppe vorher dasteht und Einnahmen und Ausgaben getrennt aufgelistet sind | ✓ gebaut |
| V1.9 | Büro und Entscheidungskarten | Depeschen auf dem Schreibtisch liegen, alle 2 bis 4 Monate eine Entscheidung mit Absender, Anlass und 2 bis 4 Antworten ansteht, jede Antwort Kosten, Zustimmung und Ablehnung vorher zeigt und dieselben Figuren später darauf zurückkommen | ✓ gebaut, mit 2 bis 4 Monaten Abstand und je drei Antworten |
| V1.10 | Zeitung, Chronik und Leserbriefe | jede größere Entscheidung eine Schlagzeile auslöst, die drei Gruppen sie erkennbar verschieden bewerten, mindestens alle 3 Monate eine Ausgabe nennt, was die Leute bewegt, Wendepunkte in der Chronik nachlesbar bleiben und ein Leserbrief sich beantworten lässt | ✓ gebaut |
| V1.11 | Einführung durch den Berater | jemand, der das Spiel nicht kennt, ohne weitere Hilfe bis zur Wahl kommt und die Tipps abschalten kann | offen: Einführung gebaut, Probe mit einem Neuling fehlt |
| V1.12 | Wahl und Abnahme | Wahlkampf mit Umfragen und Besuchen im Bezirk möglich ist, das Wahlabend-Ergebnis je Bezirk seine Gründe nennt, der automatische Testspieler so abschneidet, wie Abschnitt 8 es verlangt, und man nach einer Niederlage neu beginnen oder ohne Wahlen weiterspielen kann | offen: gebaut, Testspieler erfüllt die Vorgabe, Abnahme durch Menschen fehlt |
| V1.13 | Bedienung | Ampel-Balken, „Warum?“-Knopf und Zeitleiste aus Abschnitt 5.21 für alle Werte der V1 stimmen, Pause, Tempo, Büro und Kartenebenen eigene Tasten haben, alles auch nur mit der Maus geht und das Spiel von selbst speichert | ✓ gebaut, die Karte dreht sich mit Q und E oder mit gedrückter rechter Maustaste |
| V1.14 | Sichtbarer Wiederaufbau und offene Fäden | das Büro „Januar 1950 und heute“ in Zahlen vergleicht, immer mindestens ein Vorhaben in den nächsten Monaten fertig wird und „Spiel beenden“ zeigt, was bald fertig ist und was entschieden werden muss | ✓ gebaut |
| V1.15 | Lebendige Karte | Tag und Nacht ruhig wechseln und abschaltbar sind, Lastwagen und Züge mit der Wirtschaft mehr oder weniger werden, jedes Wohnhaus einen Bürger mit passender Meinung zeigt, derselbe Spielstand immer denselben Menschen ergibt und nichts davon den Spielstand ändert | ✓ gebaut |
| V1.16 | Keine Würfel bei Wahl, Weltmarkt und Streik | das Wahlergebnis genau der Stimmung folgt und nur bei weniger als 1 Punkt Abstand zu 50 % die Wahlbeteiligung entscheidet, jede Krise am Weltmarkt eine sichtbare Ursache hat (Weltkonjunktur oder trockener Sommer) und ein Streik aus angestautem Ärger kommt, den man vorher wachsen sieht | ✓ gebaut |
| V1.17 | Grafikstufen | man zwischen Automatisch, Einfach, Mittel und Schön wählen kann, das Spiel auch auf schwächeren Rechnern flüssig läuft und die Stufe nichts am Spielstand ändert | ✓ gebaut |
| V1.18 | Schnapsideen | man im Büro zehn lustige oder verrückte Erlasse selbst auslösen kann, höchstens einer läuft, Kosten und Folgen vorher dastehen, jeder nach einigen Monaten ein Nachspiel hat und keine Reihenfolge die Wahl leichter macht | ✓ gebaut |
| V1.19 | Alt oder neu aufbauen | jede Stadt ohne Trümmer einmal fragt, ob sie ihr altes Gesicht oder breite Straßen und moderne Häuser bekommt, beides sich lohnt und das Stadtbild danach für immer so bleibt | ✓ gebaut |
| V1.20 | Satire | je Wahlperiode zwei verfeindete Vereine auftreten, die aus der echten Lage wachsen und mehrere Antworten mit Folgen zulassen, dazu Anzeigen, Radio und Ämter kommen, und bei Hunger, Kälte und ernsten Akten jeder Witz schweigt | ✓ gebaut |
| V1.21 | Easter Eggs und Kuriositäten | 14 Fundstücke versteckt sind, das Album sagt, was daran wahr ist, und kein Fund den Spielstand ändert | ✓ gebaut |
| V1.22 | Gegenkandidatur | 12 Monate vor der Wahl eine von drei Figuren antritt, nämlich die der unzufriedensten Gruppe, und die Presse das 3 Monate vorher ankündigt, sie höchstens drei Vorwürfe erhebt, die alle in dieser Partie wirklich geschehen sind, ihre nächste Reise einen Monat vorher in der Zeitung steht, sie ein eigenes Versprechen gibt, du auf drei Arten antworten kannst (den Vorwurf beheben, hinfahren, ihr Versprechen selbst beschließen) und jede Folge vorher dasteht, jeder ihrer höchstens 6 Punkte mit Grund in der Umfrage steht, und wer der Beraterin folgt, weiter knapp bis gut gewinnt, aber knapper als bisher, während durchweg schlechte Antworten öfter verlieren als ohne sie (Kapitel 48, `POLITIK.md`, Abschnitt 4) | ✓ gebaut |
| V1.23 | Radioduell | 2 Monate vor der Wahl drei Fragen zu deiner echten Amtszeit und zum Versprechen der Gegenseite kommen, vor jeder Antwort dasteht, wer die Runde bekommt, welche Gruppen sie bewegt, ob sie belegt ist und was später folgt, ein Beleg die Runde gewinnt, Zugeben sie offen lässt und den Vorwurf halbiert, dick Aufgetragenes sie ebenfalls gewinnt, einen Monat später aber in der Zeitung auffliegt und am Wahltag bei ihren Leuten für sich genommen immer ein Minus lässt, zwei gewonnene Runden überall +2 bringen und ihre letzte Rede absagen, zwei verlorene überall −2 kosten, nie zu allen drei Fragen ein Beleg vorliegt, das Ergebnis die Stimmung vorher und nachher zeigt und der Wahlabend immer eine Zeile dazu, du auch Elsbeth Wiegand schicken kannst, die Uhr bei offener Einladung und im Studio steht, Speichern und Schließen mitten in der Sendung nichts verliert und dieselben Antworten immer dasselbe Ergebnis bringen. Anders als zuerst geplant zählt das Duell nicht zu den 6 Punkten der Gegenkandidatur: Es verschiebt gemessen im Mittel zwischen −0,3 und +1,7 Punkte (Kapitel 48, `REGELN.md`, Abschnitte 9 und 18) | ✓ gebaut |
| V1.24 | Voreinstellungen und Stärke der Opposition | man vor dem Start Entspannt, Ausgewogen oder Unruhige Zeiten wählt, Ausgewogen Schritt für Schritt das heutige Spiel ist, ein Regler die Opposition sanft, normal, hart oder aus stellt, beides sich mitten in der Partie ändern lässt, ein alter Spielstand als Ausgewogen weiterläuft, jede Krise auf jeder Stufe ihren sichtbaren Grund behält und der Testspieler auf den drei Stufen messbar verschieden abschneidet (Kapitel 49, `WELT.md`, Abschnitt 10) | geplant |
| V1.25 | Zweite Amtszeit | nach einem Sieg 48 Monate lang immer etwas Neues ansteht, das man selbst anpacken kann, das Kabinett die Routine übernimmt und bei „Normal“ nur die großen Fragen zu dir kommen, die Ansprüche sichtbar steigen und jeder an einem Wert hängt, den es schon gibt, Zuzug, Aufschwung und eigene Armee in einer Reihenfolge kommen, die aus der Lage folgt, eines von drei Großprojekten rund 40 Monate wächst und danach auf der Karte steht, die Versprechen aus dem Wahlkampf eingefordert werden und die Beraterin im Test auch die zweite Wahl gewinnen kann (Kapitel 50). Mit Rat und Aufgaben gewinnt man die zweite Wahl in rund 55 bis 60 von 100 Partien, wer sich selbst um den Wunschzettel kümmert, in 75 bis 85 (`REGELN.md`, Abschnitt 26) | gebaut |
| V1.26 | Kurze Opposition | man nach einer verlorenen Wahl neben neuer Partie und freiem Spiel 12 Monate Opposition wählen kann, die Siegerin oder der Sieger nach Programm und nach denselben Regeln regiert, man jeden Monat genau eine von vier Aktionen hat, deren Folgen vorher dastehen, eine schlechte Regierung im Test deine Rückkehr leichter macht als eine gute und man das Land genau so übernimmt, wie es dann dasteht (Kapitel 50, `POLITIK.md`, Abschnitt 9) | geplant |
| V1.27 | Krieg in der Westdeutschland-Partie | nach der ersten Wahl die Frage nach einer eigenen Armee kommt, ein Ja mit Zustimmung der Westmächte Soldaten, Kosten und Streit im Land bringt, ein begrenzter, erfundener Grenzstreit mit sichtbarem Grund zum Feldzug werden kann, der dieselben Regeln wie im Testlauf Europa nutzt, das Land währenddessen weiterläuft und man den Krieg auch vermeiden kann. Mit Nein zur Armee bleibt jede Partie Schritt für Schritt die alte, kein Krieg kommt ohne zwei eigene Klicks, und kein Weg durch den Streit ist sicher oder verloren (gemessen, `REGELN.md`, Abschnitt 27) | ✓ gebaut. Die Regeln des Kriegs gelten für beide Seiten gleich, im Testlauf Europa kommen sie erst mit Etappe 4 an. Offen ist die Probe mit einem Neuling |
| V1.28 | Kabinett für Westdeutschland | man drei Stühle (Aufbau, Finanzen, Inneres) mit je einem von drei Bewerbern besetzt oder die Beraterin wählen lässt, Minister mit denselben Befehlen und Kosten arbeiten wie du, eine Aufgabe eine Zahl, eine Frist und vorher eine ehrliche Schätzung hat, jede Änderung der Treue mit Grund nachlesbar ist, Vernachlässigte zurücktreten, eine Sitzung je Wahlperiode drei Antworten auf einen Streik zur Wahl stellt, ein Regler einstellt, wie viel du selbst entscheidest, bei „Normal“ höchstens 5 Akten bis zur Wahl zu dir kommen und eine Partie ohne Kabinett Schritt für Schritt die alte bleibt | ✓ gebaut |
| V1.29 | Baubare und angreifbare Infrastruktur | man Stromleitungen, Bahnstrecken und ab etwa 1955 Pipelines baut, indem man nur Start und Ziel anklickt und die Strecke mit Preis vorher sieht, ein Ausfall nur die Gegend trifft, die daran hängt, Umspannwerk, Brücke und Raffinerie als Knoten mehr wiegen als eine einzelne Leitung, im Frieden Sabotage und im Krieg der offene Angriff droht und beides vorher Anzeichen hat, eine zweite Leitung, Wachen und volle Lager den Schaden messbar senken, der Wirtschaftsminister Schäden selbst reparieren lässt und nur bei großen Ausfällen eine einzige Frage zu dir kommt, du den Gegner nach denselben Regeln und Kosten triffst wie er dich und eine Partie ohne neue Leitungen nicht schwerer wird als heute. Zieht Teile von 5b.3, 7.12 und 8.13 vor. Kommt nach dem Krieg, braucht V1.27 | geplant |
| V1.30 | Neue Wünsche ab der dritten Amtszeit | wer „Volle Läden“, „Ein Bad in der Wohnung“ und „Samstags frei“ erfüllt hat, nach der nächsten Wahl etwas Neues auf dem Wunschzettel findet, etwa Fernseher, Auto oder Urlaub, jeder mit Termin, Soll und einem Wert, den es im Spiel schon gibt, und die dritte Wahl an rund 48 Startwerten gemessen ist. Heute zeigt die dritte Vereidigung denselben Zettel wie die zweite | geplant |

### Gleich nach V1

Kleine Pakete, bevor Etappe 4 beginnt. N1 ist als erstes vorgeschlagen, N2 wartet auf die Probe mit Neulingen (V1.11), damit die Beraterin zuerst verständlich ist und dann erst mitdenkt.

| Nr. | Paket | Fertig, wenn ... | Stand |
|---|---|---|---|
| N1 | Blick aus dem Bürofenster | man durch das Fenster Bonn im 3D-Stil der Karte sieht, Tageszeit, Wiederaufbau und Stimmung dort stimmen und eine gewonnene Wahl mit Feuerwerk gefeiert wird | vorgeschlagen |
| N2 | „Soll ich das künftig selbst so regeln?“ | die Beraterin nach drei gleichen Entscheidungen hintereinander fragt, ein Klick daraus eine Regel macht, jede Regel sichtbar ist und sich jederzeit zurücknehmen lässt (`STAAT.md`, Abschnitt 6) | offen |
| N3 | Kleine Zeichen auf der Karte | Kräne, Boote, Tiere, Wahlplakate und zuwachsende Betriebe zu sehen sind, jedes davon einem echten Wert folgt und die Karte auf der Stufe „Einfach“ flüssig bleibt. Dazu gehören Kerzen in den Fenstern bei Stromausfall und neue Läden, Reklame und Autos bei wachsendem Wohlstand (Kapitel 54) | vorgeschlagen |
| N4 | Urteil der Geschichte | am Ende jeder Amtszeit, bei Abwahl und bei Sturz ein Urteil wie „Reformer“ dasteht, das mindestens zwei echte Gründe aus der Chronik nennt und im Geschichtsbuch bleibt, in beiden Partien (Kapitel 12). Der Nachfolger kommt mit 6b.7 | gebaut |

### Etappe 4: Krieg und Stadtschlachten

Spielbare Zwischenstände: das Gefecht um Wien aus dem Menü (erster Teil von 4.6, gebaut), „Feldzug 1954“ aus dem Menü (gebaut, siehe unten), nach 4.5 (Feldzug im Testlauf Europa), nach 4.9 (Stadtschlacht im Feldzug). 4.15 kommt vor 4.11 und 4.20 vor 4.10. 4.16 bis 4.19 und 4.22 vertiefen, was dann schon läuft. 4.21 fügt alles zusammen und ist die Abnahme der Etappe. 4.6 und 4.21 sind die größten Pakete.

**Vorgezogen und gebaut: „Feldzug 1954“.** Ein ganzer Krieg auf der Heimatkarte, von Kriegsrat bis Bilanz, mit mitgeliefertem Spielstand aus dem Startmenü. Er nimmt Stücke aus 4.3, 4.4, 4.9, 4.10, 4.13, 4.20 und 4.21 vorweg, Regeln und Maße stehen in `REGELN.md`, Abschnitt 27. Seitdem ist dazugekommen:
- **Vorlauf (V1.27), gebaut:** der Streit mit dem Zwischenland, Mobilmachung, Ultimatum und vier Wege, den Krieg zu vermeiden: reden, freikaufen, nachgeben oder so stark sein, dass er aufgibt. Damit beginnt der Krieg auch in der gewöhnlichen Partie und wird aus dem Haushalt bezahlt
- **Folgen für das Land, gebaut:** Stimmung, Heimkehrer, Schäden an Häusern, Zoll nach einer Niederlage, der Stein am Fluss, Zeitung und Wahlkampf
- **Stadtschlacht um Dreiwasser** mitten im Feldzug (zweiter Teil von 4.6), gebaut, samt eigenem Bild der Stadt. Einmal je Krieg führst du sie selbst, und wer gewinnt, hat die Stadt

Es fehlt noch die **Probe mit einem Neuling** und auf einem schwachen PC

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 4.1 | Gesetz Wehrdienst | das Parlament oder ein Dekret über den Wehrdienst entscheidet, die drei Gruppen verschieden darauf reagieren und er bestimmt, wie viele Einwohner Soldaten werden können |
| 4.2 | Waffen, Kaserne und vier Einheiten | Waffen hergestellt werden und ein Verband genau nach der Zeit aus `REGELN.md` bereitsteht |
| 4.3 | Armeen auf der Weltkarte | die Weltkarte den 3D-Stil der Heimatkarte hat, eine Armee dort auf Befehl angreift, hält oder sich zurückzieht und vorher sichtbar ist, wie Gelände, Nachschub und Moral die Kampfkraft ändern |
| 4.4 | Nachschub und Moral | eine eingekesselte Armee im Test nachweisbar schwächer wird und schließlich weicht, flieht oder sich ergibt |
| 4.5 | Kontrolle und Stützpunkte | eine Region ohne Präsenz neben einem Gegner jeden Monat Kontrolle verliert und ein zerstörtes Depot alle Stützpunkte schwächt, die daran hängen |
| 4.6 | Stadtschlacht in Vierteln | man zuerst die Teststadt mit vier Vierteln und drei Einheitentypen direkt aus dem Menü spielt, als Angreifer und als Verteidiger, ein neuer Spieler sie ohne Erklärung versteht, beide Seiten gewinnen können, frontales Stürmen ohne Plan meist scheitert, selbst geführt höchstens ein Zehntel weniger Verluste bringt als mit dem General (Startwert) und das Bild auf „Einfach“ flüssig bleibt (Kapitel 52). **Dieser erste Teil ist gebaut, das Gefecht um Wien.** Regeln und Maße stehen in `REGELN.md`, Abschnitt 25. Offen sind daran die Probe mit einem Neuling, die Flüssigkeit auf einem schwachen PC und der Abstand zum General: Der gute Plan verliert in gewonnenen Gefechten rund ein Drittel weniger als er, gedacht war höchstens ein Zehntel. Wer nur dem Knopf „Nach Plan“ folgt, gewinnt etwa so oft wie der General. Danach, im zweiten Teil, nimmt man eine Hauptstadt im 3D-Stil der Karte Viertel für Viertel, dieselben Befehle führen auch ohne Browser zum selben Ausgang, und Brücke, Kraftwerk und Funkturm bringen je einen eigenen Vorteil. Das Wahrzeichen der Stadt fällt dem Sieger zu oder geht verloren, beides ändert die Stimmung im Land |
| 4.7 | Einkesseln, belagern, stürmen, verhandeln | alle Wege im selben Testfall zum Ziel führen, Belagern mehr Monate und Stürmen mehr Leben kostet, freier Abzug die Stadt schont, dieselbe Stadt bei schwachem, mittlerem und starkem Widerstand verschieden lange hält, die Schätzung vorher dasteht und ein kleiner Ort weiter mit einem Angriff auf der Karte fällt (Entscheidung in Kapitel 53) |
| 4.8 | Kriegsgefangene | Kapitulation Gefangene bringt und ihre Behandlung Ansehen und Kapitulationsbereitschaft der Gegner messbar ändert |
| 4.9 | Generäle und Fronten delegieren | jede Front auf Selbst, Vorschlag oder Automatisch steht, der Wechsel sofort gilt, ein General ohne verletzte Richtlinie nie fragt und ein Orden seine Loyalität hebt |
| 4.10 | Kriegsgrund, Urteil und Frieden | man ein bis drei Kriegsziele mit ihrem Preis wählt, ein Ultimatum ein Ziel auch ohne Krieg bringen kann, man vor der Kriegserklärung sieht, wer wahrscheinlich eingreift, jeder andere Staat sein Urteil mit Gründen zeigt, ein Krieg nur mit einem Vertrag endet, den man selbst annimmt, auch ein Waffenstillstand mit eingefrorener Front einer ist, und die Truppen danach sichtbar nach Hause ziehen |
| 4.11 | Bots im Krieg | im Testlauf über 480 Monate jeder Angriff eines Bots einen Grund, eine sichtbare Mobilmachung und einen vorbereiteten Plan hat und kein Krieg endlos läuft |
| 4.12 | Fall der Hauptstadt und Besatzung | der Verlierer nach dem Verlust der Hauptstadt um Frieden bittet und mindestens eine Region behält, und besetztes Gebiet je nach Verwaltung und Behandlung verschieden viel Widerstand leistet. Bewohner kehren sichtbar zurück und öffnen Läden, und man wählt zwischen Investieren und Rohstoffe abziehen (Kapitel 54 und 62) |
| 4.13 | Erster Ton | man einen Angriff und eine Depesche hört, bevor man sie sieht, Musik und Stadtgeräusche der Lage folgen und alles abschaltbar ist. Vorgezogen und gebaut: alles bis auf die Angriffe selbst. Musik und Geräusche für das Gefecht liegen bereit |
| 4.14 | Bedienung für Befehle | ein Rechtsklick die passenden Befehle zeigt, ein Rahmen mehrere Armeen auswählt, sich in der Pause eine Reihe von Befehlen planen und ein noch nicht begonnener Bauauftrag kostenlos zurücknehmen lässt, Kontrolle und Nachschub als Kartenebene und Kontrolle und Sicherheit im Ampel-Balken stehen und die Schriftgröße wählbar ist |
| 4.15 | Ziele, Pläne und Gedächtnis der Bots | jeder Bot ein Ziel über Jahre und einen Plan aus mehreren Schritten hat, Charakter und die Erinnerung an Hilfe und Verrat seine Wahl messbar verschieben, er nach einem gescheiterten Schritt einen anderen Weg sucht und eine Entwickleransicht zeigt, welche Möglichkeiten er abgewogen hat |
| 4.16 | Lange Schlachten bei starkem Widerstand | eine stark verteidigte Stadt in mehreren Gefechten über Monate umkämpft ist, jedes nur einen Abschnitt entscheidet, dazwischen Nachschub und Ablösung auf der großen Karte weiterlaufen und Schäden bis zum Wiederaufbau sichtbar bleiben |
| 4.17 | Lieferwege und Kessel | ein Klick auf einen Lieferweg zeigt, welche Fabriken und Fronten daran hängen, ein geschlossener Kessel die Reichweite der Vorräte in Tagen nennt und Rationieren und Ausbrechen sie messbar ändern |
| 4.18 | Verbände mit Namen | man Verbände benennt und ihnen ein Wappen gibt, ihre Taten in der Chronik stehen, eine befristete Waffenruhe Verwundete rettet und nach jeder Schlacht eine Auswertung mit Zeitraffer sagt, was den Ausschlag gab |
| 4.19 | Widerstand gezielt senken | man vor und während einer Eroberung mit Kommandotrupp und Flugzeug Lager, Bahn, Kraftwerk, Funk und Brücke angehen kann, jede gelungene Aktion den Widerstand der Stadt sichtbar senkt und die geschätzte Dauer verkürzt, eine misslungene den Verteidiger warnt und beides vorher als Einschätzung dasteht (Kapitel 53) |
| 4.20 | Kriegswille | beide Seiten einen Wert von 0 bis 100 haben, jede Änderung ihren Grund nennt, darunter Briefe von Soldaten in der Zeitung, unter 50 der Unmut und unter 25 der Druck zum Frieden messbar wächst, niemand Frieden über deinen Kopf hinweg schließt und Bots nach denselben Zahlen aufgeben (Kapitel 63) |
| 4.21 | Ein ganzer Feldzug | ein erfundener Grenzstreit um eine Region mit einer Stadt von der Vorbereitung bis zum Frieden spielbar ist, im Kriegsrat zwei Pläne zur Wahl stehen, alle 1 bis 2 Monate eine echte Entscheidung kommt, dazwischen aber genug Ruhe zum Zuschauen und Planen bleibt, alle vier Ausgänge im Test vorkommen, ein begrenzter Krieg meist 6 bis 12 Monate dauert und danach eine Bilanz Gewinn, Verluste und Kosten nennt (Kapitel 63) |
| 4.22 | Gefechte mit mehr Tiefe | die fünf Schritte aus `MILITAER.md`, Abschnitt 6, einzeln dazukommen, ein Angriff von der Seite im Test weniger kostet als derselbe von vorn, ein Ausweichplan von selbst greift, zwei fremde Generäle dieselbe Stadt erkennbar verschieden verteidigen und jeder Schritt einzeln wieder entfallen kann (Kapitel 55) |
| 4.23 | Militärakademie | man einen Schwerpunkt wählt (Angriff, Verteidigung, Täuschung), neue Generäle ihn mitbringen, ein Wechsel Jahre dauert und jeder Schwerpunkt in Testgefechten gegen einen anderen verliert (Kapitel 62) |

### Etappe 5a: Länder und Diplomatie

Spielbare Zwischenstände: nach 5a.5 (alle Länder), nach 5a.9 (Diplomatie und Handel).

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 5a.1 | Alle Länder öffnen | rund 80 Staaten von 1950 mit Grenzen, Regionen und erfundener Regierung auf der Weltkarte stehen und jeder wählbar ist |
| 5a.2 | Gestaffelt rechnen | rund 80 Staaten 240 Monate ohne Eingriff nach dem Takt aus Abschnitt 6 handeln, keiner stecken bleibt und die Richtwerte für die Rechenzeit eingehalten sind |
| 5a.3 | Führungspersonen | ein Regierungswechsel das Verhalten eines Staates messbar ändert, jede große Entscheidung mit Grund, Ziel und Charakter erklärt wird, das Porträt eines Staatschefs altert und seine Laune zeigt und er sich Jahre später an deine Taten erinnert. Aus vielen Begegnungen wird eine Freundschaft oder Feindschaft, die beide Seiten kennen und die Angebote messbar ändert (Kapitel 62) |
| 5a.4 | Szenario-Baukasten | jedes Land beim Start seine Lage, drei eigene Ziele und höchstens zwei begründete Startprobleme zeigt (Startwerte) und sich mit Wüste, Gebirge oder Küste spürbar anders spielt |
| 5a.5 | Spannungen von 1950 | Korea, Suez und die Kolonien als Ansprüche und Beziehungen angelegt sind und sich in zehn Testläufen unterschiedlich entwickeln |
| 5a.6 | Verhandlungstisch und Gipfel | ein Bot auf ein schlechtes Angebot mit einem brauchbaren Gegenangebot antwortet und seinen Grund nennt, Dossier, Ort, Geste und Ton das Ergebnis messbar ändern, ein Teilabkommen möglich ist, Westdeutschland und Frankreich im Testfall Kohle und Stahl sich einigen oder scheitern können, ein Gipfel 2 bis 4 Minuten dauert und ein Standardvertrag nur einen Klick braucht (Kapitel 57, `POLITIK.md`, Abschnitt 7) |
| 5a.7 | Bündnisse, Sanktionen und Weltrat | der Weltrat nach einem Angriff abstimmt, beschlossene Sanktionen den Handel des Angreifers messbar senken und man vor jedem Krieg sieht, welche Verbündeten beider Seiten wahrscheinlich eingreifen. Friedenstruppen im Auftrag des Weltrats trennen zwei Gegner, bringen Ansehen und können teuer und verlustreich werden (Kapitel 60) |
| 5a.8 | Handelswege und Meerengen | eine gesperrte Meerenge den Handel sichtbar umleitet und die Preise hebt und keine Ware spurlos verschwindet |
| 5a.9 | Handelsverträge und Embargos | Quoten, Freihandel und Embargos wirken und ein Embargo beiden Seiten messbar schadet. Lieferungen lassen sich auch nur drosseln, und der Preis steigt dann sichtbar (Kapitel 59) |
| 5a.10 | Eine Welt, die lebt | man ohne Ladebildschirm von der Weltkarte bis zur Stadt zoomt, Handel, Strom und Bündnisse als Kartenebene zeigt, Schiffe und Züge den echten Handelsmengen folgen, fremde Städte sichtbar wachsen oder verfallen, der Auslandsfunk Weltnachrichten bringt und die Kamera auf Wunsch zu großen Ereignissen springt |
| 5a.11 | Meilensteine, Ziele und Rangliste der Welt | jeder Meilenstein der Etappe erreichbar ist und gemeldet wird, das Spiel passende Ziele vorschlägt, eigene Vorhaben möglich sind und die Partie danach weiterläuft |
| 5a.12 | Bots, die sich anpassen | ein Bot auf dein wiederholtes Vorgehen mit dem passenden Gegenmittel antwortet, ein Hauptrivale aus dem stärksten Zielkonflikt entsteht, eine Drohung auch ein Bluff sein kann, den ein genauer Blick entlarvt, und Hunderte Testpartien weder grundlose Pleiten noch immer denselben Sieger zeigen |
| 5a.13 | Seltene Figuren | die Figuren aus `WELT.md`, Abschnitt 9, nur in ihrer Epoche und höchstens zu zweit auftreten, jede dich vor ihre eigene Entscheidung mit Folgen auf beiden Seiten stellt und niemand in ihnen eine echte Person eindeutig erkennt. Figuren, die Technik oder Konzerne brauchen, folgen in 7 und 9 |
| 5a.14 | Seltsame Vereine | die ersten vier Vereine aus `WELT.md` in ihrem Land entstehen, einer davon mit Anzeichen über eine Grenze springt und sich dabei verändert, jeder dich vor eine Entscheidung mit Folgen auf beiden Seiten stellt und in Ländern mit Krieg oder Hunger kein Witz erscheint |

### Etappe 5b: Meere, Kolonien und Geldgeber

Spielbare Zwischenstände: nach 5b.4 (Flotten und Luftwaffe), nach 5b.7 (Kolonien und Geldgeber).

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 5b.1 | Flotten und Flugzeugträger | eine Trägergruppe eine Meerenge sperren und ein Gegner sie mit passenden Einheiten wieder öffnen kann |
| 5b.2 | Luftwaffe und übrige Landeinheiten | jede Einheit aus `MILITAER.md`, die keine neue Technik braucht, einen klaren Nutzen und einen klaren Gegner hat, sich Küstenlandung und Fallschirmjäger auf denselben Monat abstimmen lassen und Bots alles sinnvoll mischen |
| 5b.3 | Konvois und Seegrenzen | Geleitschutz Verluste senkt, eine Pipeline eine Engstelle umgehen kann und ein Fischereistreit ohne Krieg gelöst oder verloren werden kann. In Meeren schwacher Staaten überfallen Piraten Schiffe, man jagt sie oder zahlt, und beides hat Folgen (Kapitel 61) |
| 5b.4 | Jahreszeiten und Wetter | Schnee, Ernte und Regen auf der Karte zu sehen sind und Winter und Schlamm einen Angriff schon in der Vorschau schwächen. Im Frühling blühen die Felder, Nebel und Schnee verkürzen die Sicht der Truppen (Kapitel 54) |
| 5b.5 | Manöver, Paraden und Stützpunkte im Ausland | ein Manöver die Spannung hebt, eine Parade zu Hause Stolz bringt und ein gepachteter Stützpunkt die Reichweite einer Flotte vergrößert. Ein Manöver an einer angespannten Grenze kann den Nachbarn dazu bringen, selbst sichtbar mobilzumachen. Daraus kann ein Krieg werden, den niemand wollte, aber jede Stufe hat Anzeichen und einen Ausstieg, und du erklärst nie aus Versehen einen Krieg (Kapitel 62) |
| 5b.6 | Kolonien und Befreiungsbewegungen | man Kolonien ausbauen, freigeben oder festhalten kann und im Testlauf eine aus eigenem Antrieb unabhängig wird und danach selbst handelt |
| 5b.7 | Weltbank, Konzerne und Entwicklungshilfe | Weltbank und Konzerne nach eigenen Zielen handeln, man ihre Angebote annehmen, verhandeln oder ablehnen kann und Hilfe an ein armes Land Einfluss bringt, um den andere Geber mitbieten |
| 5b.8 | Gebiet ohne Krieg | Gebiet, Pacht und Stützpunkte am Verhandlungstisch zu haben sind und ein Grenzstreit vor das Schiedsgericht kommen kann |
| 5b.9 | Bodenschätze | ein Geologe neue Vorkommen findet, die auch kleiner als erwartet sein können |
| 5b.10 | Schwierigkeit und Staatseditor | acht Regler und die drei Voreinstellungen aus V1.24 die Partie spürbar ändern, ohne dass Bots andere Kosten haben, „Unruhige Zeiten“ im Testlauf mehr Konflikte bringt als „Entspannt“, aber keinen ohne Grund, abgeschaltete Atomwaffen, Naturkatastrophen, Putsche und Schnapsideen in der ganzen Partie nicht vorkommen, der freie Modus ohne Abwahl und der Eisenmodus funktionieren und ein eigenes Szenario als Datei gespeichert und auf einem anderen Rechner geladen werden kann (Kapitel 49) |
| 5b.11 | Söldnergruppen | ein Söldnermarkt Gruppen mit Namen, Ruf, Anführer, Können und Preis zeigt, ein Vertrag Dauer, Auftrag und Sold festlegt, eine unbezahlte Gruppe erst streikt und dann plündert oder überläuft und ihre Verbrechen auf dich zurückfallen |
| 5b.12 | Ein Land abriegeln | man Häfen, Bahnlinien und Grenzen eines Landes zugleich sperren kann, Nachbarn mitmachen oder Lücken lassen, sich der Gegner mit Rationieren, Schmuggel, Ausbruch oder Luftbrücke wehrt und langes Aushungern andere Staaten gegen dich aufbringt |

### Etappe 6a: Minister, Protest und Skandale

Spielbare Zwischenstände: nach 6a.3 und 6a.12 (Büro, Minister und Kabinett), nach 6a.6 (Volk und Protest). 6a.12 kommt direkt nach 6a.3. Den Anfang von 6a.2, 6a.3 und 6a.12 gibt es seit V1.28 in Westdeutschland: drei Ämter, neun Bewerber, Aufgaben, drei Stufen, Lagebericht und eine Sitzung. Es fehlen die übrigen Ämter, Orden, Freunde und Rivalen, Ansehen, Versetzen und das Privatleben.

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 6a.1 | Volles Präsidentenbüro | das Büro das Hauptmenü ist, Anrufe, Depeschen und Besucher dort warten, es Folgen hat, wen man empfängt und wen nicht, der Trophäenraum die Stücke früherer Jahre mit ihrer Geschichte zeigt, der Meldungsfilter greift, Verlaufsgraphen Geld, Stimmung und Versorgung über Jahre zeigen, Porträts altern und ihre Laune zeigen und liegen gebliebene Akten sich stapeln. Staatschefs rufen auch von sich aus an, mit Glückwunsch, Beschwerde oder Bitte (Kapitel 54) |
| 6a.2 | Minister mit Loyalität | ein Minister seinen Bereich allein führt, jede Änderung seiner Loyalität mit Grund nachlesbar ist und Orden bei zu häufiger Vergabe kaum noch wirken. Ereignisse im Privatleben ändern seine Arbeit eine Zeit lang, Koalitionspartner verlangen Posten, und auch die Gegenkandidatur aus V1.22 kann ins Kabinett kommen (Kapitel 48, 54 und 61). Für jedes der sechs Ämter stehen drei Bewerber mit Porträt, Lebenslauf und Bedingung zur Wahl, eine Besonderheit zeigt sich erst nach 6 Monaten, Versetzen kostet 2 Monate Einarbeitung, und Entlassene tauchen als Gegner, mit Memoiren oder in der Wirtschaft wieder auf (Kapitel 64, `STAAT.md`, Abschnitt 5) |
| 6a.3 | Delegieren in drei Stufen | jeder Bereich abgegeben und zurückgeholt werden kann, der Lagebericht höchstens 5 Punkte hat und die vier unumkehrbaren Entscheidungen immer beim Spieler landen. Ein Auftrag mit Zahl und Frist zeigt seinen Fortschritt, und nach drei guten Jahren steigt die Fähigkeit um 1 (Kapitel 64, `STAAT.md`, Abschnitt 6) |
| 6a.4 | Acht Gruppen, Veteranen und Stimmung je Region | alle Gruppen eigene Wünsche und Ängste haben, kein Gesetz allen gefällt, jede Region in jedem Land ihre eigene Stimmung mit Gründen zeigt und man sie auch am Straßenbild erkennt |
| 6a.5 | Protest in sechs Stufen | Unmut sichtbar über kleine Gruppen, Demonstrationen, Streiks, Barrikaden und Generalstreik bis zum Aufstand wachsen kann, jede Stufe sich ankündigt, Nachbarregionen angesteckt werden und ein Funke ohne vorherigen Unmut nichts auslöst |
| 6a.6 | Anführer und Antworten | jede größere Bewegung eine Anführerfigur hat, alle sechs Antworten vom Zuhören bis zum Militär anders wirken und Soldaten mit schlechter Moral überlaufen können. Was Notstand und Militär an der Staatsform ändern, kommt mit 6b.1 |
| 6a.7 | Presse und Skandale | zwei Blätter dasselbe Ereignis unterschiedlich melden, man Journalisten auf alle fünf Arten aus `POLITIK.md`, Abschnitt 6, begegnen kann und ein Skandal über alle Stufen bis zum Misstrauensvotum laufen kann. Gerüchte wandern sichtbar von Stadt zu Stadt, man dementiert oder lässt sie laufen, und einen Minister im Skandal deckt man, opfert ihn oder übernimmt selbst die Verantwortung (Kapitel 54 und 62) |
| 6a.8 | Wahlkampf, Reden und Versprechen | Reden im Radio und vom Balkon einzelne Gruppen und Regionen bewegen und ein gebrochenes Versprechen bei der nächsten Wahl Stimmen kostet |
| 6a.9 | Gewerkschaften, Kirchen und Bewegungen | jeder dieser Akteure ein eigenes Ziel verfolgt, einen Termin im Büro verlangen kann und ein Grubenunglück nur nach langer Überlastung und einer Warnung der Gewerkschaft geschieht |
| 6a.10 | Figuren und Spannungsregler | ein Gefallen oder eine Kränkung Jahre später zurückkommt, der Regler in Testläufen lange Ruhe und lange Hektik messbar verkürzt und nie ein Ereignis ohne Ursache entsteht |
| 6a.11 | Eigener Stil, Reisen und Staatsbesuche | das Volk auf ein schlichtes oder protziges Büro anders reagiert, ein Besuch vor Ort Volksnähe bringt und auch schiefgehen kann, der Empfang eines Staatsgasts die Beziehung ändert und Fotos aus einem Krieg die Meinung zu Hause bewegen. Ein großer Bau wird mit einer kleinen Szene eingeweiht, du bestimmst Redner und Ort, und die Stimmung dort steigt (Kapitel 44) |
| 6a.12 | Kabinettstisch, Sitzung und Beziehungen | alle Minister am Tisch sitzen und ihre Haltung die Stimmung zeigt, in einer Sitzung über einen Streik mindestens zwei gegensätzliche Lösungen mit Folgen zur Wahl stehen, ein Unterlegener erst nach der dritten Niederlage in Folge Loyalität verliert, Freunde und Rivalen aus den Werten entstehen und messbar anders zusammenarbeiten und ein Minister ab 60 Ansehen zum möglichen Herausforderer wird. Jeder dritte Lagebericht liegt auf dem Tisch und hebt die drei wichtigsten Punkte des Quartals hervor. Erster Testfall sind Wirtschaft, Finanzen und Inneres mit je drei Bewerbern (Kapitel 64, `STAAT.md`, Abschnitt 5) |

### Etappe 6b: Staatsform, Grenzen und der Anführer als Mensch

Spielbare Zwischenstände: nach 6b.4 und 6b.12 (Wechsel der Staatsform), nach 6b.9 (Person und Rückkehr). 6b.12 kommt direkt nach 6b.4. Was in 6b.10 und 6b.11 in der Testpartie keinen Spaß bringt, wird gekürzt oder fällt weg.

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 6b.1 | Gesetze und Wechsel der Staatsform | alle Gesetze zu Rechten, Sicherheit und Militär wirken, auch ein neues Wahlrecht, und man in einer Partie über alle vier Stufen, auch durch Wahlbetrug oder Notstand, von der Demokratie in die Diktatur und zurück kommt. Eine Anzeige mit fünf Säulen zeigt den Zustand, jede Abkürzung nennt vorher Säule und Stufe, und der Testfall „Notstand nach einer Krise“ ist mit zwei Gegenspielern und einem Wechsel um eine Stufe spielbar, auch ohne dass man der Versuchung nachgibt (Kapitel 65, `POLITIK.md`, Abschnitt 1) |
| 6b.2 | Gerichte | unabhängige Gerichte ein Gesetz oder eine Verhaftung aufheben können, gehorsame Ansehen kosten und Begnadigung, Amnestie und Prozesse gegen eigene Täter verschieden wirken. Einem gestürzten Diktator droht ein Prozess (Kapitel 65) |
| 6b.3 | Volksabstimmung | eine große Frage mit Vorbereitung und Kampagne vor das Volk kommt, das Ergebnis eine Mehrheit im Parlament ersetzt und eine Niederlage Folgen hat |
| 6b.4 | Geheimpolizei, Angst und Präsidentengarde | Angst Proteste dämpft, die angezeigte Stimmung schönt und den Untergrund wachsen lässt und die Garde einen Putsch erschwert, unter einem untreuen Kommandeur aber selbst putscht |
| 6b.5 | Grenzen in fünf Stufen | jede Stufe von der offenen Grenze bis zum Todesstreifen messbar mehr abhält, mehr kostet und schlechter bewertet wird, Lücken entstehen und der Fall einer Mauer ein Weltereignis ist. Eine geteilte Stadt mit Kontrollpunkten, Tunneln und Fluchtversuchen ist der Härtefall (Kapitel 60) |
| 6b.6 | Flüchtlinge und Integration | ein Krieg nebenan eine sichtbare Flüchtlingswelle auslöst, alle fünf Antworten verschiedene Folgen haben, gelungene Integration Arbeitskraft bringt und Hilfsorganisationen Not lindern und Missstände öffentlich machen. Trecks und Militärkolonnen teilen sich dieselben Straßen und bremsen sich (Kapitel 54) |
| 6b.7 | Der Anführer als Person | er altert, krank werden kann, Familie hat und man nach Tod oder Rücktritt mit einem vorher aufgebauten Nachfolger weiterspielt, auch mit einem Minister, der im Amt Ansehen gesammelt hat (Kapitel 64) |
| 6b.8 | Volle Opposition | man nach einer Abwahl in jedem Land mit der eigenen Figur bis zur nächsten regulären Wahl weiterspielt, im Parlament fragen und Regionen gewinnen kann und diese Wahl gewinnen oder verlieren kann. Sie löst die kurze Opposition aus V1.26 ab |
| 6b.9 | Eigene Bewegung | man außerhalb der Regierung eine friedliche Bewegung gründet, ihr Zulauf aus den unzufriedenen Gruppen kommt, sie die Regierung zu Zugeständnissen zwingen kann und Bots dasselbe bei dir versuchen |
| 6b.10 | Wandel der Zeit und Zeichen des Staates | jedes Jahrzehnt neue Forderungen bringt, Vorangehen und Bremsen verschiedene Gruppen verärgern, Personenkult nach einem Sturz als Erstes fällt, ein eingeführter Feiertag auf der Karte zu sehen ist, eine Gedenkstätte die Beziehung zweier Staaten über Jahrzehnte prägt und Briefmarken, Münzen und Geldscheine den Wandel im Sammelalbum festhalten. Veteranen treffen sich Jahre später in der Stadt ihrer Schlacht, und die Hymne erklingt bei Siegen und Staatsbesuchen (Kapitel 54 und 61) |
| 6b.11 | Briefe, Tagebuch und Wochenschau | die Briefe der drei Familien den echten Zahlen folgen, Zensur sie schwärzt und das Tagebuch jede große Entscheidung von selbst festhält |
| 6b.12 | Selbstputsch, entscheidende Nacht und Stil | ein Selbstputsch als sechster Auslöser mehrere Säulen zugleich kippt, die Nacht aus drei bis vier Entscheidungen ohne Uhr besteht und bei gleichem Rückhalt und gleichen Entscheidungen immer gleich ausgeht, ein Scheitern das Amt kostet und nicht die Partie, alle vier Gegenspieler auf vier Arten verschieden reagieren, die drei Stile nur die Gewichte der Machtstützen ändern und in 24 unsicheren Monaten Helfer ihren Lohn fordern. Minister mit dem Wert Freiheit treten aus Protest zurück, sobald eine Säule auf 0 fällt. Dieselbe Nacht lässt sich auch als Verteidiger der Demokratie gewinnen (Kapitel 65, `POLITIK.md`, Abschnitt 1) |
| 6b.13 | Start als eingesetzter Machthaber | man im Testlauf Europa ein Land mit Diktatur übernimmt, dort ohne Wahl, aber mit den Stützen Militär, Partei und Volk regiert, ein Putsch sich ankündigt und beide Wege in Testpartien etwa gleich lange halten (Kapitel 3). Braucht 6b.1 und 6b.4 |

### Etappe 7: Geld und Wirtschaft

Spielbare Zwischenstände: nach 7.4 (Staatsfinanzen), nach 7.7 (Geld und Gegenspieler).

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 7.1 | Voller Haushalt mit vier Steuern | Minister Budgets fordern, Zölle dazukommen, man den Vorschlag des Finanzministers mit einem Klick annehmen kann und ein gescheiterter Haushalt Folgen hat |
| 7.2 | Kredite mit Bedingungen | Weltbank, Staaten und Konzerne unterschiedliche Bedingungen stellen und ein Bruch spürbare Folgen hat. Auch du kannst ärmeren Ländern leihen und bei Zahlungsausfall einen Hafen oder eine Mine übernehmen, das Urteil der Welt sieht zu (Kapitel 59) |
| 7.3 | Geld drucken, Inflation und Währung | gedrucktes Geld sofort hilft und danach Preise und Stimmung messbar verschlechtert und eine Währungsreform den Neuanfang zu einem Preis ermöglicht |
| 7.4 | Staatsbankrott | man einen Bankrott im Test übersteht und Sparprogramm und Auflagen wieder loswerden kann |
| 7.5 | Ämter, Schwarzmarkt und Schmuggel | hohe Steuern, Preisdeckel und Embargos Geld in Schwarzmarkt und Schmuggel treiben und Finanzämter, Zoll und Polizei einen Teil zurückholen. Man kann den Schwarzmarkt auch dulden oder heimlich mitverdienen, mit Spuren (Kapitel 59) |
| 7.6 | Konzerne, Verstaatlichung und Börse | ein Konzern von sich aus investiert, eine Lizenz fordert und mit Abzug droht und ein Crash nur aus einer überhitzten Lage entsteht. Reiche Förderer, die deinen Aufstieg bezahlt haben, wollen mitreden: Du lässt sie gewähren, besteuerst oder enteignest sie. Eine eigene Automarke oder Fluggesellschaft kann weltweit bekannt werden (Kapitel 59 und 62) |
| 7.7 | Energie und Öl-Kartell | das Kartell den Ölpreis aus eigenem Interesse ändert und man mit Vorrat, Kohle oder Verhandlung gegensteuern kann |
| 7.8 | Ernte, haltbare Vorräte und Rationierung | Wetter die Ernte ändert, Konserven Armeen länger versorgen, Vorräte eine Missernte überbrücken und Lebensmittelhilfe am Verhandlungstisch zählt |
| 7.9 | Katastrophen und Umwelt | Flut, Dürre, Erdbeben und Seuche nur passende Gegenden treffen, Vorsorge den Schaden senkt und Hilfsangebote Bedingungen haben. Eine Seuche folgt den Handelswegen und wird mit Quarantäne, Impfstoff oder Grenzschließung gebremst. Wälder, Flüsse und Seen leiden sichtbar unter der Industrie, auch durch eine Ölpest, und erholen sich langsam (Kapitel 54, 60 und 61) |
| 7.10 | Bevölkerung, Gesundheit und Zuwanderung | ein Geburtenjahrgang erst Arbeitskraft und später Rentner bringt, Krankenhäuser eine Seuche messbar verkürzen, Gastarbeiter freie Stellen füllen und Städte von selbst wachsen, ohne Wohnraum mit Slums am Rand |
| 7.11 | Planwirtschaft oder Marktwirtschaft | beide Formen bei gleicher Ausgangslage andere Stärken und andere Probleme zeigen |
| 7.12 | Autobahnen, Fernsehnetz und Tourismus | Autobahnen Transportkosten messbar senken, das Fernsehnetz mehr Menschen erreicht als Radio, ab 1960 ein Fernsehduell im Wahlkampf Stimmen bewegt und Unruhen den Tourismus im selben Monat einbrechen lassen. Autobahnen, Bahnlinien und Pipelines zieht man auf Wunsch selbst über die Karte (Kapitel 62) |
| 7.13 | Rüstungsexport | verkaufte Waffen Geld und Einfluss bringen, vor dem Verkauf mögliche Ziele dastehen und ein Krieg des Käufers das eigene Urteil verschlechtert |
| 7.14 | Provinzen und Gouverneure | man Regionen zu Provinzen zusammenfasst, ein loyaler, ein korrupter und ein ehrgeiziger Gouverneur messbar verschiedene Ergebnisse bringen und jede Untreue vorher Zeichen zeigt |
| 7.15 | Wahrzeichen | ein selbst gebautes Wahrzeichen Stolz, Ansehen und Besucher bringt und sein Verlust die Stimmung im ganzen Land trifft |
| 7.16 | Handelskrieg und Währungskrieg | auf einen Zoll ein Gegenzoll folgen kann, vorher dasteht, welche Branchen in beiden Ländern leiden und wer wohl zuerst einknickt, jede Stufe einen Ausstieg hat und Abwerten oder Reserven einfrieren beiden Seiten messbar etwas kostet (Kapitel 58 und 59, `WELT.md`, Abschnitt 6) |
| 7.17 | Steueroasen | ein kleiner Staat messbar Geld aus großen anzieht und man es dulden, bekämpfen oder selbst nutzen kann, jeder Weg mit Preis (Kapitel 59) |

### Etappe 8: Geheimdienst, Untergrund und Rückkehr

Spielbare Zwischenstände: nach 8.3 (Agenten und Erpressung), nach 8.9 (Sturz und Rückkehr). 8.16 vertieft 8.8 und kommt nach 8.9. 8.17 baut auf 8.6 auf, 8.18 auf 8.17.

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 8.1 | Zentrale und Agenten | ein Agent mit Tarnung, Können, Risiko und einer Eigenschaft einen Auftrag annimmt, der Testauftrag „Manöver oder Angriff?“ mit drei Agenten zur Wahl von der Akte bis zum Bericht spielbar ist, höchstens zwei Zwischenfälle je Auftrag kommen, der Bericht immer den Hauptgrund nennt und gleiche Entscheidungen bei gleichem Startwert gleich ausgehen (Kapitel 56, `POLITIK.md`, Abschnitt 8) |
| 8.2 | Geheimdienstchef | man ihm ein Ziel gibt, er einen Plan vorlegt und seine Fähigkeit und Loyalität das Ergebnis messbar ändern |
| 8.3 | Belastendes Material und Erpressung | ein erpresster Staatschef nachgeben, an die Öffentlichkeit gehen oder sich rächen kann und Bots dasselbe bei dir versuchen |
| 8.4 | Geheime Verträge | ein geheimer Vertrag wirkt und beim Auffliegen Skandal und Misstrauen auslöst |
| 8.5 | Gegenspionage und Austausch | man einen fremden Agenten enttarnt, umdreht oder tauscht und dem Gegner eine falsche Zahl unterschiebt |
| 8.6 | Schwarze Kassen und Auslandskonto | man Geld am Haushalt vorbei ausgeben oder ins Ausland schaffen kann und jede Zahlung das Risiko eines Skandals erhöht. Ein Informant kann geheime Konten an die Presse geben, deine oder die eines Rivalen (Kapitel 59) |
| 8.7 | Rebellen und Untergrund im eigenen Land | aus schlechter Stimmung in einer Region ohne Drehbuch eine Bewegung mit Anführer und klarem Ziel entsteht, in Stufen wächst, sich mit anderen verbündet oder spaltet und man mit ihr verhandeln, sie bekämpfen oder zur Partei machen kann |
| 8.8 | Nach dem Sturz | man nach einem Putsch fliehen, untertauchen oder im Gefängnis landen kann und die eigene Bewegung aus 6b.9 auch im Untergrund Anhänger, Geld und Förderer gewinnt |
| 8.9 | Rückkehr an die Macht | mindestens drei verschiedene Wege zurück in die Regierung führen und im Testlauf auch ein gestürzter Bot-Führer zurückkehrt |
| 8.10 | Banden, Geiseln, Terror und Asyl | jede dieser Krisen Anzeichen, einen Urheber mit Motiv und mindestens drei Antworten mit verschiedenen Folgen hat, ein guter Geheimdienst vor einem Anschlag warnt und Härte kurz beruhigt, aber neue Anhänger bringt. Landet ein Pilot mit einem feindlichen Jet, schützt man ihn, liefert ihn aus oder nutzt ihn für Propaganda (Kapitel 61) |
| 8.11 | Institutionen ausbauen und verlegen | jede Institution als Gebäude steht, Ausbauten hat und während eines Umzugs messbar schlechter arbeitet |
| 8.12 | Ausweichsitz und Folgen bei Verlust | die Regierung nach dem Fall der Hauptstadt vom Ausweichsitz weiterarbeitet und jede verlorene Institution die Folge aus `STAAT.md` hat |
| 8.13 | Sabotage und Täuschung | man denselben Engpass aus der Luft, mit einem Kommandotrupp oder verdeckt treffen kann, jeder Weg anderen Schaden, Preis und anderes Risiko hat und der Gegner verteilt, tarnt und Attrappen aufstellt. Kurze Aufträge von 1 bis 3 Monaten senken den Widerstand einer Stadt vor dem Sturm (Kapitel 53 und 56) |
| 8.14 | Netz, Schläfer und Akten | ein Agentennetz über Jahre wächst, jede Aktion als Akte mit Ziel, Team, Erfolgschance und Risiko freigegeben wird, man gescheiterte Agenten rettet, tauscht oder fallen lässt und wiederholte Aktionen riskanter werden |
| 8.15 | Maulwurf, Codes und Tarnfirmen | man einen Maulwurf an Hinweisen erkennt und eine falsche Beschuldigung einen treuen Mitarbeiter kostet, abgefangene Funksprüche bis zum nächsten Codewechsel lesbar sind und Tarnfirmen Geld und Auskünfte bringen |
| 8.16 | Spielen als Rebell | man nach einem Sturz ein Versteck wählt und wechselt, drei bis fünf Vertraute mit Rolle und Loyalität je Monat eine Aktion ausführen, vier verschiedene Aufträge leise oder laut möglich sind, einer davon als kleines Gefecht selbst spielbar ist, Rückzug als Ausgang zählt und der Jäger erkennbar auf wiederholte Muster reagiert (Kapitel 51, `POLITIK.md`, Abschnitt 9). Lager und Bürgerkrieg folgen in Etappe 10 |
| 8.17 | Privatkonto, Luxus und Einfluss | das Konto getrennt von der Staatskasse ist und einen Sturz übersteht, man legal und illegal verdienen kann, drei Luxusgüter je einen Nutzen und einen Preis haben, ein gekaufter Einfluss nur hält, solange man zahlt, und ein ehrlicher Weg im Test gleich gut abschneidet. Nach dem Sturz eines Diktators droht die Beschlagnahme des Besitzes im Inland (Kapitel 58 und 65, `POLITIK.md`, Abschnitt 11) |
| 8.18 | Persönliche Sanktionen und Erbe | andere Staaten Konten und Besitz im Ausland einfrieren können, du dasselbe gegen ihre Führung einsetzt, Umgehen etwas kostet und auffliegen kann und Kinder Vermögen, Firmen, Kontakte und alte Feinde erben (Kapitel 58 und 59) |
| 8.19 | Geheimbünde | ein erfundener Bund an mindestens drei Hinweisen zu erkennen ist, man ihn beobachten, benutzen, ihm beitreten oder ihn zerschlagen kann und keiner mehr Einfluss hat als andere Akteure (Kapitel 60) |

### Etappe 9: Technik, Wettlauf und Abschreckung

Hier stehen bisher nur die Pakete aus Kapitel 66. Alles andere dieser Etappe wird in Pakete geteilt, wenn Etappe 8 fertig ist. Forschung, Atomwaffen, Alarmstufen und rotes Telefon kommen vor 9.1, auch wenn ihre Nummern später vergeben werden.

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 9.1 | Atomkrise, erster Testfall | ein Streit um einen Stützpunkt in einem Drittland über fünf Krisentage spielbar ist, bei stehender Weltzeit und ohne laufende Uhr, jeder Tag drei bis vier Züge mit Folgen zeigt, zwei Berater verschieden raten, der Fehlalarm mit und ohne rotes Telefon in höchstens drei Entscheidungen an den Meldungen zu erkennen ist und ein Einsatz eine zweite Bestätigung braucht (Kapitel 66, `MILITAER.md`, Abschnitt 10) |
| 9.2 | Volle Atomkrise | aus jedem der vier Streitpunkte eine Krise über sieben Tage entstehen kann, alle vier Ausgänge erreichbar sind, Wissen aus Geheimdienst und früheren Treffen die rote Linie des Gegners aufdeckt, Staaten ohne Atomwaffen als Verbündete oder Vermittler mitspielen, die Rückschau die wahren Gründe des Gegners zeigt, Bots dieselben Züge benutzen und in 50 Bot-Partien im Mittel höchstens zwei Krisen in zehn Jahren kommen (Kapitel 66) |
| 9.3 | Eigene Fahrzeuge entwerfen | man je Fahrzeug einen von drei Schwerpunkten wählt (Schutz, Tempo, Kosten), jeder Entwurf im Test ein Gegenmittel hat und Bots dasselbe dürfen (Kapitel 62) |

### Etappe 13: Epochen nach 1990

Jede Epoche ist für sich spielbar. Bis die nächste fertig ist, läuft der Kalender mit der letzten weiter. Klimawandel, Raumstation, Mondbasis und private Militärfirmen aus der Tabelle in Abschnitt 8 kommen einzeln dazu.

| Nr. | Paket | Fertig, wenn ... |
|---|---|---|
| 13.1 | 1990 bis 2009, Vernetzung | Internet, Drohnen, Cyberangriffe sowie Wind und Sonne erforscht werden können, eine Finanzkrise nur nach 24 Monaten mit Vorzeichen kommt und auf Handelspartner überspringt, drei Epochenziele zur Wahl stehen und „Drehkreuz des Welthandels“ für ein großes und ein kleines Land erreichbar ist (erster Testfall, Kapitel 67, `WELT.md`, Abschnitt 17) |
| 13.2 | Bilanz und neue Ordnung | der Rückblick auf 1990 die echte Partie zeigt, in Testpartien ein Block zerfallen, der Kalte Krieg weitergehen oder ein Reich an inneren Problemen leiden kann, je nach Zustand und nie allein wegen des Datums, alte Kohle- und Stahlregionen ohne Umbau messbar zurückfallen, die Frage „Industrie halten oder umschulen“ zwei spielbare Wege hat und ein kleiner Staat mit Bildung und Industrie zu den alten Mächten aufschließen kann (Kapitel 67) |
| 13.3 | 2010 bis 2029, Plattformen | soziale Medien Falschmeldungen verbreiten und ein Land spalten können, jede Antwort darauf einen anderen Preis hat, offenes und kontrolliertes Netz beide spielbar sind, Skandale sich kaum noch verbergen lassen, die Drohnenabwehr die Wirkung von Schwärmen halbiert, Konzernchefs verhandeln, sich besteuern oder zerschlagen lassen, wer Chips, seltene Metalle, Netze oder Handelswege kontrolliert, Forderungen stellen kann und „Führende Digitalmacht“ erreichbar ist (Kapitel 67) |
| 13.4 | 2030 bis 2060, Umbruch | künstliche Intelligenz und Robotik Stellen ersetzen, Bremsen und Grundeinkommen beide spielbar sind, eine große Dürre nur bei hohem weltweitem Ausstoß kommt, „Anführer der Energiewende“ erreichbar ist und eine Bot-Partie bis 2080 ohne Fehler läuft (Kapitel 67) |
| 13.5 | Generationen und später Start | Erben die Hälfte der alten Beziehung übernehmen, die Wünsche der Volksgruppen sich alle 20 Jahre mit Ankündigung ändern und man 1990 oder 2020 in einer vorbereiteten Welt beginnt, die denselben Prüfungen standhält wie eine gespielte (Kapitel 67) |
