# Die Welt

Die echte Welt mit den Grenzen von 1950: 80 Staaten, dazu Kolonien und Treuhandgebiete. Du kannst jeden Staat spielen und anpassen. Während der Partie können Staaten entstehen, sich vereinen und zerfallen.

**Echt** sind Länder, Orte, Flüsse, Rohstoffe, Meerengen und die Lage am Start. **Erfunden** sind alle Personen, Parteien, Konzerne und Medien.

Alle Zahlen sind ungetestete Startwerte. Die vollständige Liste der Staaten und Kolonien steht in `STAATEN.md`.

## 1. Zwei Ebenen

- **Heimatkarte:** die isometrische Baukarte rund um deine Hauptstadt mit Gebäuden, Wegen und Trägern. Du übernimmst ein fertiges Land: Häuser und Betriebe stehen schon, je nach Szenario liegen Trümmer dazwischen. Ihr Abriss bringt Stein
- **Weltkarte:** alle Staaten mit Regionen, Flüssen, Handelsrouten, Bündnissen und Fronten. Hier laufen Diplomatie, Handel und Feldzüge

Küsten, Flüsse und Grenzen entstehen aus den gemeinfreien Daten von Natural Earth, zurückgeführt auf den Stand von 1950.

Weitere eigene Regionen baust du über Ausbaustufen aus, nicht Haus für Haus. Sonst wird ein großes Reich zu Verwaltungsarbeit.

Angriffe laufen von Region zu Region. Um Städte wird in Vierteln gekämpft (siehe `MILITAER.md`, Abschnitt 6). Erreicht ein Krieg deine Heimatregion, kämpfen die Truppen sichtbar auf der Heimatkarte.

### So öffnet sich die Welt

| Schritt | Wer handelt selbst | Was mit den anderen ist |
|---|---|---|
| Etappe 3 | 8 Staaten in Europa | auf der Karte sichtbar, Grenzen geschlossen. Zwischenhändler handeln für sie |
| Etappe 4 | dieselben 8 Staaten | weiter geschlossen, auch für Truppen. Landkrieg gibt es nur zwischen direkten Nachbarn, zum Beispiel Polen und der Sowjetunion. Großbritannien und Schweden sind erst mit den Landungsschiffen aus Etappe 5 erreichbar |
| Etappe 5 | alle 80 Staaten | Kolonien gehören zu ihrer Kolonialmacht und können sich lösen |

Fehler in den Bots findet man mit acht Staaten viel leichter. Deshalb kommt die ganze Welt erst danach.

## 2. Drei Größen

| Größe | Anzahl | Regionen | Was sie kann |
|---|---|---|---|
| Großmacht | 5 | je 8 | Kriege weltweit führen, Blöcke anführen, mehrere Großprojekte |
| Mittelmacht | 27 | je 4 | Nachbarkriege, eigene Föderationen, ein Großprojekt |
| Kleinstaat | 48 | je 1 bis 2 | Kaum Angriffskrieg, dafür Handel, Vermittlung, Geheimdienst, Lage |

Das ergibt rund 220 Regionen, mit den abhängigen Gebieten rund 260.

Die Größe misst Einfluss, nicht Fläche. Kanada ist riesig und trotzdem eine Mittelmacht. Sie ist auch nicht fest: Wer wächst oder zerfällt, wechselt die Klasse.

Kleine Staaten sind nicht per Verbot friedlich. Ein Angriff lohnt sich für sie nicht, weil Einwohner, Geld und Nachschub nicht reichen. Mit starken Partnern oder nach einem Aufstieg kann sich das ändern.

**Die Größe ist der Schwierigkeitsgrad:** Mittelmacht zum Einstieg, Großmacht für mehr Verantwortung, Kleinstaat als Herausforderung.

## 3. Die acht Staaten der Etappe 3

| Staat | Größe | Hauptstadt | Lage 1950 | Stärke | Ziel | Regierung (erfunden) |
|---|---|---|---|---|---|---|
| Westdeutschland | Mittel | Bonn | 1949 gegründet, zerstörte Städte, Millionen Vertriebene, keine Armee, Aufsicht der drei Westmächte | Kohle und Stahl an der Ruhr, Fachkräfte | Wiederaufbau, Gleichberechtigung, eines Tages die Einheit | Kanzler Falk Reinholt |
| Frankreich | Groß | Paris | Häfen und Bahnen beschädigt, Krieg in Indochina, Regierungen wechseln schnell | Landwirtschaft, Erz in Lothringen, Kolonialreich | Führung in Westeuropa, Sicherheit vor Deutschland | Ministerpräsident Lucien Varenne |
| Großbritannien | Groß | London | Siegermacht mit hohen Schulden, Lebensmittel rationiert, Weltreich im Rückzug | Flotte, Kohle, Handel mit dem Commonwealth | Weltmacht bleiben, ohne daran pleitezugehen | Premierministerin Eleanor Ashcombe |
| Sowjetunion | Groß | Moskau | Der Westen des Landes ist verwüstet, seit 1949 Atommacht | Rohstoffe, Schwerindustrie, größte Armee | Den Puffer im Westen sichern und technisch aufholen | Vorsitzender Granin |
| Polen | Mittel | Warschau | Hauptstadt in Trümmern, das Land ist nach Westen verschoben, sowjetische Truppen im Land | Kohle in Oberschlesien, Getreide | Wiederaufbau, sichere Westgrenze, mehr Spielraum gegenüber Moskau | Ministerpräsidentin Brzoza |
| Jugoslawien | Mittel | Belgrad | Seit 1948 mit Moskau zerstritten, vom Osten boykottiert, viele Völker in einem Staat | Erz, Holz, kampferfahrene Armee | Ein eigener Weg zwischen den Blöcken | Präsident Vukelja |
| Österreich | Klein | Wien | Von vier Mächten besetzt, lebt von Hilfsgeldern | Wasserkraft, Erz, etwas Öl | Frei und neutral werden | Bundeskanzler Hollrieder |
| Schweden | Mittel | Stockholm | Vom Krieg verschont, neutral, Fabriken unbeschädigt | Eisenerz, Wald, Wasserkraft | Wohlstand für alle, ohne sich einem Block anzuschließen | Ministerpräsidentin Ekdahl |

- Aus Lage und Ziel entsteht für jedes Land ein eigenes Startszenario. Die genauen Zielwerte stehen in `src/werte`
- **Empfohlener Start:** Westdeutschland. Viel zu bauen, gute Rohstoffe, Nachbarn mit offenen Grenzen
- **Staatsform:** Du wählst sie beim Start frei (siehe `POLITIK.md`, Abschnitt 1). Bots beginnen, wie es 1950 war: Sowjetunion, Polen und Jugoslawien als Diktatur, die anderen fünf als Demokratie
- **Ohne eigene Armee:** Westdeutschland und Österreich stehen unter Aufsicht der Siegermächte und brauchen für Truppen deren Zustimmung (siehe `STAATEN.md`, Abschnitt 5)

Die übrigen 72 Staaten stehen mit Größe und Lage in `STAATEN.md`.

### Arten von Szenarien

Mit Etappe 5 bekommt jedes Land sein Szenario aus diesem Baukasten. Ein Land kann zu zwei Arten gehören:

| Art | Zum Beispiel | Heimatkarte am Start | Sorge am Start | Ziel, zum Beispiel |
|---|---|---|---|---|
| Nachkriegsland | Polen, Westdeutschland, Japan | viele Trümmer, wenige Betriebe | Wohnungsnot, Heimkehrer | Wohnraum für alle |
| Geteiltes Land | beide deutschen, beide koreanischen Staaten | je nach Kriegsschäden | umstrittene Anerkennung, Flüchtlinge | Wiedervereinigung |
| Zwischen den Blöcken | Österreich, Jugoslawien, Finnland | wenige Trümmer | fremde Truppen, Blockade oder Druck | frei und neutral sein |
| Armes Agrarland | Haiti, Nepal, Äthiopien | Höfe, kaum Betriebe | Hunger, Auswanderung | Wohlstand: eine Region auf Stufe 4 |
| Reich an Öl | Irak, Saudi-Arabien, Venezuela | Ölförderung, sonst wenig | korrupte Elite, fremde Konzerne | das eigene Öl selbst kontrollieren |
| Frisch unabhängig | Burma, Indonesien, Pakistan | wenige alte Kolonialbauten | keine Verwaltung, Aufstände | Straße und Schule in jeder Region |
| Weltreich im Wandel | Großbritannien, Frankreich | viele Betriebe, einzelne Trümmer | Schulden, Kolonien wollen gehen | stark bleiben ohne Kolonialkrieg |
| Unversehrtes Land | Schweden, Schweiz, USA | viele Betriebe, keine Trümmer | hohe Erwartungen | Spitze der Rangliste |

**Startprobleme (ab Etappe 5):** Der Zufall legt höchstens zwei dazu, aber nur solche, die zur Lage passen:

| Problem | Nur möglich bei |
|---|---|
| Flüchtlinge | Krieg oder Teilung in der Nachbarschaft |
| Schulden | Wiederaufbau oder Weltreich |
| Seuche | Hunger, Trümmern oder Lagern voller Flüchtlinge |
| Streiks | viel Industrie und wenig Gütern |
| Putschgefahr | Diktatur oder unzufriedener Armee |

## 4. Blöcke und Spannungen am Start

### Bündnisse

| Bündnis | Art | Mitglieder am 1. Januar 1950 | Verhalten |
|---|---|---|---|
| Nordatlantikpakt | Verteidigungsbund | USA, Kanada, Großbritannien, Frankreich, Belgien, Niederlande, Luxemburg, Dänemark, Norwegen, Island, Italien, Portugal | Angriff auf einen gilt als Angriff auf alle |
| Rat für gegenseitige Wirtschaftshilfe | Handelsunion | Sowjetunion, Polen, Tschechoslowakei, Ungarn, Rumänien, Bulgarien, Albanien | Moskau führt, Austritt ist schwer. Zwischen den meisten gelten Beistandsverträge |
| Commonwealth | lose Gruppe | Großbritannien, Kanada, Australien, Neuseeland, Südafrika, Indien, Pakistan, Ceylon | Handel zu Vorzugspreisen, keine Beistandspflicht |
| Arabische Liga | lose Gruppe | Ägypten, Syrien, Libanon, Jordanien, Irak, Saudi-Arabien, Jemen | stimmt im Weltrat oft gemeinsam, streitet um die Führung |
| Organisation Amerikanischer Staaten | lose Gruppe | USA und die 20 Republiken Lateinamerikas | die USA bieten Schutz und verlangen dafür Einfluss |

Alle anderen sind umworben, zum Beispiel Schweden, Jugoslawien, Finnland, Indien und Indonesien. Eine Bewegung der Blockfreien gibt es 1950 nicht, sie kann aber entstehen. Dasselbe gilt für eine gemeinsame Verwaltung von Kohle und Stahl zwischen Frankreich und Westdeutschland.

Blöcke wachsen, streiten und zerfallen nach den Regeln für Föderationen. Ein Staat kann in einer Handelsunion und einem Verteidigungsbund zugleich sein.

**Friedliche Bündnisse sind nicht schwach:** Ein gemeinsamer Markt macht Kriege zwischen Mitgliedern teuer, und gemeinsame Sanktionen treffen härter als einzelne. Dafür brauchen sie Abstimmungen und reagieren langsamer.

### Spannungen: Ausgangslage statt Drehbuch

Die Konflikte von 1950 sind am Start angelegt. Ob und wie sie eskalieren, entscheidet das Verhalten der Staaten. **Kein Datum löst etwas aus.** Der Koreakrieg kann 1950 kommen, 1957 oder nie.

Jede Spannung hat einen Wert von 0 bis 100:

| Ort | Beteiligte | Streit | Start | Ab Etappe |
|---|---|---|---|---|
| Indochina | Frankreich, Unabhängigkeitsbewegung | Kolonialkrieg, läuft bereits | 85 | 5 |
| Korea | Nord- und Südkorea, Großmächte | Beide wollen das ganze Land | 80 | 5 |
| Taiwanstraße | China, Taiwan, USA | Zwei Regierungen beanspruchen ganz China | 70 | 5 |
| Palästina | Israel und seine Nachbarn | Waffenstillstand ohne Frieden, Flüchtlinge | 65 | 5 |
| Kaschmir | Indien, Pakistan | Geteilte Region | 60 | 5 |
| Balkan | Sowjetunion, Jugoslawien | Bruch von 1948, Blockade | 60 | 4 |
| Berlin | Ost- und Westdeutschland, vier Mächte | Geteilte Stadt im geteilten Land | 55 | 5 |
| Iran | Iran, Großbritannien | Wem gehört das Öl? | 50 | 5 |
| Suez | Ägypten, Großbritannien | Fremde Truppen am Kanal | 45 | 5 |
| Triest | Italien, Jugoslawien | Geteiltes Gebiet unter fremder Verwaltung | 35 | 5 |
| Oder und Neiße | Polen, Westdeutschland | Umstrittene Grenze | 35 | 4 |
| Österreich | vier Besatzungsmächte | Abzug gegen Neutralität? | 30 | 4 |
| Saarland | Frankreich, Westdeutschland | Zu wem gehört die Saar? | 25 | 4 |

| Was geschieht | Wirkung auf die Spannung |
|---|---|
| Manöver oder Truppen an der Grenze | + 5 |
| Waffen oder Geld an eine Seite | + 4 |
| Zwischenfall, enttarnter Agent | + 8 |
| Gebrochene Zusage | + 12 |
| Gespräche, gemeinsame Kommission | − 3 im Monat |
| Vertrag über den Streitpunkt | − 30 |
| Nichts davon | sinkt um 0,5 im Monat, solange niemand Ansprüche erhebt |

Ab 40 gibt es Zwischenfälle, ab 60 machen Staaten mobil. Ab 80 ist Krieg möglich, aber nur, wenn eine Seite einen Grund und gute Aussichten sieht (siehe `PLAN.md`, Kluge Bots). Du siehst Wert und Gründe jederzeit und kannst an jeder Stelle eingreifen.

Spannungen wirken erst mit dem Militär in Etappe 4. Vorher zeigen sie sich nur in den Beziehungen der Staaten. Liegen zwischen den Gegnern noch geschlossene Länder, wie auf dem Balkan oder an Oder und Neiße, bleibt es bis Etappe 5 bei Druck und Zwischenfällen.

## 5. Wege für Kleinstaaten

- **Wirtschaft:** auf ein, zwei Waren spezialisieren, Bildung und Häfen ausbauen (Schweiz, Uruguay)
- **Lage:** Gebühren für Flüsse, Meerengen und Leitungen (Dänemark, Panama)
- **Vermittlung:** Friedensgespräche ausrichten und dafür Ansehen und Gefallen bekommen (Schweiz)
- **Geheimdienst:** Wissen sammeln, tauschen und verkaufen (Libanon, Finnland)
- **Zünglein an der Waage:** die eigene Stimme im Weltrat teuer machen
- **Schutzmacht:** Sicherheit gegen Stützpunkt oder Mitsprache tauschen (Island, Philippinen)

Sie sind auch gefährdet: Wer nur eine Ware verkauft, leidet unter jedem Preissturz (Bolivien und Zinn, Kuba und Zucker). Wer sich zu eng bindet, verliert seine Freiheit.

## 6. Flüsse und Handelsrouten

- Jede Ware reist über eine sichtbare Route. Das Spiel wählt den günstigsten erlaubten Weg
- Flüsse verbinden Binnenländer mit dem Meer. Wer die Mündung hält, kann Gebühren nehmen oder sperren
- Sperren und Blockaden wirken sofort auf die Preise und sind ein anerkannter Kriegsgrund
- Umwege, neue Bahnlinien, neue Kanäle und zweite Häfen machen unabhängig

### Engstellen

| Engstelle | Wer sie 1950 hält | Was hindurchfährt | Wenn sie gesperrt ist |
|---|---|---|---|
| Suezkanal | Ägypten, mit britischer Garnison | Öl vom Golf nach Europa | um das Kap der Guten Hoffnung, rund 1,7-fache Strecke |
| Straße von Hormus | Iran, Muskat und Oman | fast alles Öl vom Golf | kein Umweg, nur Leitungen |
| Bab al-Mandab | Großbritannien (Aden), Frankreich, Jemen | Zufahrt zum Suezkanal | wie Suezkanal |
| Bosporus und Dardanellen | Türkei | Getreide, Erz und Öl aus dem Schwarzen Meer | Bahn oder Ostsee |
| Straße von Gibraltar | Großbritannien | Zufahrt zum Mittelmeer | durch den Suezkanal |
| Öresund und Belte | Dänemark, Schweden | Erz, Kohle und Holz aus der Ostsee | Nord-Ostsee-Kanal |
| Nord-Ostsee-Kanal | Westdeutschland | kurzer Weg zwischen Nord- und Ostsee | Öresund |
| Ärmelkanal | Großbritannien, Frankreich | Handel mit London, Antwerpen, Rotterdam, Hamburg | um Schottland |
| Straße von Malakka | Großbritannien (Malaya, Singapur), Indonesien | Kautschuk, Zinn, Öl für Ostasien | Sundastraße |
| Panamakanal | USA | Handel zwischen Atlantik und Pazifik | um Kap Hoorn |

### Flüsse

| Fluss | Oberlauf und Anrainer | Mündung |
|---|---|---|
| Rhein | Schweiz, Frankreich, Westdeutschland | Niederlande |
| Donau | Westdeutschland, Österreich, Tschechoslowakei, Ungarn, Jugoslawien, Bulgarien | Rumänien, Sowjetunion |
| Elbe | Tschechoslowakei, Ostdeutschland | Westdeutschland (Hamburg) |
| Oder | Tschechoslowakei, Polen, Ostdeutschland | Polen (Stettin) |
| Weichsel | Polen | Polen (Danzig) |
| Wolga | Sowjetunion | Kaspisches Meer, ohne Zugang zu den Weltmeeren |
| Nil | Uganda, Äthiopien, Sudan | Ägypten |
| Euphrat und Tigris | Türkei, Syrien | Irak |
| Indus | Indien | Pakistan |
| Paraná | Brasilien, Paraguay | Argentinien, Uruguay (Rio de la Plata) |

Fluss und Mündung geben Macht in beide Richtungen: Unten sperrt man den Handel, oben staut man das Wasser.

## 7. Energie

Fabriken, Städte und Bahnen brauchen Strom:

| Quelle | Voraussetzung | Nachteil |
|---|---|---|
| Kohle | Revier (Ruhr, Oberschlesien, Wales, Donbass) oder Import | Schlechte Luft drückt die Stimmung |
| Öl | Ölfeld oder Import | Abhängig vom Weltmarkt und von Engstellen |
| Wasserkraft | Fluss mit Gefälle | Teuer, Dürre senkt die Leistung, Streit mit Nachbarn flussabwärts |
| Atomkraft | Großprojekt | Sehr teuer, seltene schwere Unfälle |

Strom lässt sich an Nachbarn verkaufen, wenn Leitungen gebaut sind.

Die 1950 bekannten Vorkommen sind auf der Karte zu sehen. Weitere findet ein Geologe, manche sind kleiner als erhofft.

## 8. Entwicklung und Infrastruktur

Jede Region hat eine Stufe von 1 bis 5: Agrarland, Aufbau, Industrie, Wohlstand, Spitzentechnik.

Die Startstufe folgt der Lage von 1950: Das Ruhrgebiet, Mittelengland oder Oberschlesien beginnen bei Stufe 3, Süditalien oder Mazedonien bei Stufe 1. Kriegsschäden senken den Ertrag, bis sie beseitigt sind.

Ein Aufstieg braucht Infrastruktur, Strom, Bildung und Stabilität. Krieg, Embargo und Stromausfall werfen eine Region zurück. Kredite beschleunigen den Aufstieg, machen aber erpressbar.

### Stadt und Betriebe auf der Heimatkarte

| Regel | Startwert | Ab Etappe |
|---|---|---|
| Trümmer | Abriss bringt Stein und macht das Feld frei, Zahlen in `src/werte` | 3 |
| Sichtbarer Engpass | Steht ein Betrieb 5 Sekunden still, hört der Rauch auf, und ein Zeichen zeigt, was fehlt | 4 |
| Kohle im Stahlwerk | 2 Erz und 1 Kohle ergeben 2 Stahl. Kohle ersetzt dort das Öl | 5 |
| Geologe | 30 Geld und 3 Monate je Region. In der Hälfte der Fälle ein Fund, mit 50 bis 130 % der erwarteten Menge | 5 |
| Lebensstandard | 3 Stufen: Nahrung, dazu Güter, dazu Strom, je 6 Monate lang gesichert. Jede Stufe über der ersten bringt 20 % mehr Steuern und 2 Stimmung. Fehlt etwas 3 Monate lang, sinkt das Haus um eine Stufe | 6 |
| Arbeitsweg | Bis 8 Felder zum nächsten Wohnhaus volle Leistung, danach 5 % weniger je Feld, höchstens 40 % | 7 |
| Brot | 3 Getreide werden in der Mühle zu 3 Mehl, in der Bäckerei zu 4 Nahrung | 7 |
| Konserven | 2 Vieh werden im Schlachthof zu 2 Konserven. Sie versorgen eine Armee doppelt so lange wie Nahrung | 7 |

## 9. Bots nach Größe

Ab Etappe 5 handeln alle 80 Staaten selbst. Keiner ist Kulisse. Verschieden ist nur, wie oft und wie gründlich sie nachdenken.

| Tiefe | Wer | Monatsabrechnung | Planung | Worüber sie nachdenken |
|---|---|---|---|---|
| Voll | Großmächte | jeden Monat | jeden Monat | Ziele, Rüstung, Bündnisse, Geheimdienst, Großprojekte |
| Mittel | Mittelmächte | jeden Monat | alle 2 Monate | wie oben, aber nur Nachbarn und Handelspartner |
| Kurz | Kleinstaaten | jeden Monat | alle 4 Monate | Wer schützt mich, wovon lebe ich, wem gebe ich meine Stimme? |

- **Hochstufen:** Wer Krieg führt, aufsteigt, an eine offene Krise grenzt oder dein Nachbar ist, denkt für diese Zeit in voller Tiefe. Höchstens 16 Staaten zugleich
- **Wecken:** Kriegserklärung, Ultimatum, Angebot, Umsturz oder Hunger lösen sofort eine Entscheidung aus, auch außerhalb des Takts
- **Gleiche Regeln:** Kosten, Zeiten und Erträge sind für alle gleich. Bot-Regionen werden aber ohne einzelne Gebäude und Träger berechnet, mit denselben Durchschnittswerten wie deine ausgebauten Regionen
- **Abhängige Gebiete** rechnen als Regionen ihrer Kolonialmacht. Eigene Pläne schmieden dort nur Bewegungen (Abschnitt 12)

### Verteilt rechnen

Ein Monat hat 48 Schritte zu 0,25 Sekunden. Die Arbeit verteilt sich darauf:

| Schritt | Arbeit |
|---|---|
| 1 bis 4 | Monatsabrechnung aller Staaten, Reihenfolge wie in `REGELN.md`, Abschnitt 2 |
| 5 bis 44 | Planung: je Schritt ein Staat |
| 45 bis 48 | nichtstaatliche Akteure, Spannungen, Weltrat |

- Bei 5 Großmächten, 27 Mittelmächten und 48 Kleinstaaten planen im Mittel 31 Staaten im Monat. Mit den hochgestuften füllt das die 40 Plätze gut aus
- Reicht der Platz nicht, rücken Kleinstaaten in den nächsten Monat. Geweckte Staaten gehen vor
- Kein Schritt dauert länger als 8 Millisekunden, sonst ruckelt das Bild bei vierfachem Tempo
- Die Reihenfolge folgt festen Nummern, nie der gemessenen Rechenzeit. So ergibt derselbe Startwert dieselbe Partie

## 10. Staaten anpassen

Vor dem Start lässt sich jeder Staat verändern, ab Etappe 5 auch die der Bots:

- **Aussehen:** Name, Flagge aus Formen und Farben, Wappen, Hauptstadt, Name des Oberhaupts
- **Ausrichtung:** Staatsform, Werte der Kulturen, Bündnisse, Charakter der Führung bei Bots
- **Stärken:** 12 Punkte, verteilt auf Rohstoffe, Landwirtschaft, Industrie, Infrastruktur, Bildung, Armee und Geheimdienst. Jeder Bereich hat Stufe 0 bis 4
- **Schwäche:** Eine gewählte Schwäche wie Schulden, Minderheitenkonflikt oder fehlender Meerzugang gibt 2 Punkte zusätzlich

In Etappe 3 gibt es Name, Flagge und die ersten fünf Stärken mit zusammen 10 Punkten. Armee und Geheimdienst kommen dazu, sobald es sie im Spiel gibt.

Die Punkte gelten für alle Größen gleich. Die Größe bestimmt Regionen und Einwohner, die Punkte bestimmen den Charakter.

Eigene Welten lassen sich als Datei speichern und wieder laden. Im freien Modus gilt keine Punktegrenze.

## 11. Neue Staaten gründen

Neue Staaten entstehen auch während der Partie, durch dich und durch Bots. Die Zahl der Staaten ist deshalb nie fest. 1950 stehen viele Kolonien kurz davor (siehe `STAATEN.md`, Abschnitt 4).

**Fünf Wege:**

| Weg | Voraussetzung | Risiko |
|---|---|---|
| Volksabstimmung | Region oder Kolonie mit eigener Kultur oder Unzufriedenheit, Zustimmung des Mutterstaats | Mutterstaat verlangt Gegenleistung |
| Abspaltung | wie oben, aber ohne Zustimmung | Sanktionen, Bürgerkrieg |
| Entlassung | Du gibst eine eigene Region oder Kolonie frei | Verlust von Land, dafür Ansehen und ein Partner |
| Zusammenschluss | Zwei Staaten stimmen beide zu | Eine Seite fühlt sich überstimmt |
| Neuordnung nach Krieg | Friedensvertrag | Künstliche Grenzen schaffen neuen Streit |

Kolonien können sich ab Etappe 5 lösen. Alle anderen Fälle kommen mit Etappe 10.

**Du kannst den Mutterstaat behalten oder den neuen Staat übernehmen** und dort weiterspielen.

### Zerfall und Bürgerkrieg (Etappe 10)

Abspaltungen treffen auch dich. Je größer dein Reich und je härter du herrschst, desto eher wollen Regionen gehen.

- Ein Bürgerkrieg droht, wenn eine Machtstütze und mindestens zwei Regionen gegen dich stehen. Er kündigt sich mindestens 6 Monate vorher an
- Armee, Minister, Presse und Regionen wählen eine Seite, je nach Loyalität und Stimmung
- Andere Staaten vermitteln, liefern Waffen oder erkennen die Gegenseite an
- Danach entscheidest du über Amnestie, Prozesse oder Teilung. Wer hart straft, legt den Grund für den nächsten Untergrund

### Anerkennung

Ein neuer Staat ist erst so viel wert, wie andere ihn anerkennen:

| Stufe | Bedingung | Wirkung |
|---|---|---|
| Ausgerufen | Regierung und Kontrolle über mindestens eine Region | Eigene Verwaltung, nur Schmuggel und Hilfe von Freunden |
| Teilweise anerkannt | 3 Staaten, darunter eine Groß- oder Mittelmacht | Handel und Verträge mit diesen Staaten |
| Weithin anerkannt | ein Drittel aller Staaten | Kredite, Antrag im Weltrat |
| Mitglied im Weltrat | Zweidrittelmehrheit im Weltrat | Stimme, Schutz durch Weltratsbeschlüsse, Beitritt zu allen Bündnissen |

Staaten entscheiden nach Interesse: Beziehung zum Mutterstaat, eigene Minderheiten, Handel, Rohstoffe, Block und die Art der Gründung. Wer selbst eine Abspaltung fürchtet, erkennt ungern andere an. Das Spiel zeigt dir die Gründe.

Manche Staaten sind schon am Start umstritten: Beide deutschen, beide koreanischen und beide chinesischen Regierungen sind nur teilweise anerkannt. Israel gehört zum Weltrat, seine Nachbarn erkennen es trotzdem nicht an.

**So gewinnst du Anerkennung:** Rechte für Minderheiten zusagen, Schulden mittragen, freie Wahlen abhalten, Rohstoffe oder Stützpunkte anbieten, eine Großmacht als Fürsprecher gewinnen. Bestechung und Erpressung gehen auch und können auffliegen.

Eine Anerkennung kann wieder entzogen werden, wenn Zusagen gebrochen werden.

## 12. Nichtstaatliche Akteure

Nicht nur Staaten machen Politik. Diese Akteure haben eigene Ziele, eigenes Geld und handeln selbst:

| Akteur | Was er will | Was er tut | Was du tun kannst | Ab Etappe |
|---|---|---|---|---|
| Gewerkschaften | Löhne, Mitsprache | Streik, Wahlempfehlung | verhandeln, einbinden, verbieten | 6 |
| Medien | Auflage, Einfluss | Skandale, Kampagnen | umwerben, verklagen, zensieren | 6 |
| Kirchen und Bewegungen (Gläubige, Studenten, Friedensbewegung) | Werte, Frieden, Rechte | Predigt, Protest, Vermittlung, stärken oder stürzen Regierungen | anhören, fördern, einschränken | 6 |
| Geheimdienste | Macht, Geheimnisse bewahren | Aktionen auf eigene Faust, auch gegen die eigene Regierung | kontrollieren, Chef austauschen | 8 |
| Konzerne (Öl, Rüstung, Autos) | Lizenzen, niedrige Steuern | investieren, bestechen, mit Abzug drohen | Lizenz vergeben, besteuern, verstaatlichen | 5 im Ausland, 7 bei dir |
| Rebellen und Untergrund | Freiheit, Abspaltung oder Umsturz | Überfälle, Aufstand, Gegenregierung | verhandeln, bekämpfen, anwerben, im Ausland unterstützen | 5 in Kolonien, 8 bei dir |
| Weltrat | Frieden, Regeln | Verurteilung, Sanktionen, Aufträge | überzeugen, Stimmen gewinnen, missachten | 5 |
| Militärpakte | Zusammenhalt, Vorsprung vor dem Gegner | Beistand und Stützpunkte verlangen, Abweichler unter Druck setzen | beitreten, austreten, Bedingungen stellen | 5 |
| Weltbank | Rückzahlung, Reformen | Kredite mit Bedingungen | annehmen, verhandeln, ablehnen | 5 |
| Öl-Kartell | hoher Preis | Fördermengen senken | beitreten, umgehen, spalten | 7 |

**So sind sie gebaut** (Startwerte):

- Jeder Akteur hat Einfluss (0 bis 100), Geld, zwei Ziele und eine Haltung zu jedem Staat (−100 bis +100)
- Sie planen alle 3 Monate und nutzen dieselben Wege wie Staaten: Angebote, Agenten, Geld, Druck
- Höchstens 24 sind zugleich aktiv, davon höchstens 3 je Land. Sonst verliert man den Überblick
- Unter 10 Einfluss löst sich ein Akteur auf. Harte Unterdrückung lässt an seiner Stelle nach 12 bis 24 Monaten einen radikaleren entstehen
- Weltrat und Weltbank bestehen am Start. Der Weltrat ist die Versammlung der Staaten nach dem Vorbild der Vereinten Nationen. Das Öl-Kartell entsteht erst, wenn drei Ölstaaten sich einigen
- Ab Etappe 6 melden sie sich im Präsidentenbüro (siehe `STAAT.md`). Wen du warten lässt, der sucht sich andere Freunde
