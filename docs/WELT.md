# Die Welt

Die echte Welt mit den Grenzen von 1950: 80 Staaten, dazu Kolonien und Treuhandgebiete. Du kannst jeden Staat spielen und anpassen. Während der Partie können Staaten entstehen, sich vereinen und zerfallen.

**Echt** sind Länder, Orte, Flüsse, Rohstoffe, Meerengen, Sprachräume und die Lage am Start. **Erfunden** sind alle Personen, Parteien, Konzerne, Medien und Bündnisse. Die Bündnisse sind an die echten angelehnt.

Alle Zahlen sind ungetestete Startwerte. Die vollständige Liste der Staaten und Kolonien steht in `STAATEN.md`.

## 1. Zwei Ebenen

- **Heimatkarte:** die drehbare 3D-Baukarte mit Gebäuden, Wegen und Trägern. In V1 zeigt sie ganz Westdeutschland mit sechs Bezirken und zehn Städten, sonst die Umgebung deiner Hauptstadt. Du übernimmst ein fertiges Land: Häuser und Betriebe stehen schon, je nach Szenario liegen Trümmer dazwischen
- **Weltkarte:** alle Staaten mit Regionen, Flüssen, Handelsrouten, Bündnissen und Fronten. Hier laufen Diplomatie, Handel und Feldzüge. Heute ist sie flach, ab Etappe 4 bekommt sie den 3D-Stil der Heimatkarte

Küsten, Flüsse und Grenzen entstehen aus den gemeinfreien Daten von Natural Earth, zurückgeführt auf den Stand von 1950.

Weitere eigene Regionen baust du über Ausbaustufen aus, nicht Haus für Haus. Sonst wird ein großes Reich zu Verwaltungsarbeit.

Angriffe laufen von Region zu Region. Wem eine Region gehört, entscheidet die Kontrolle vor Ort (`MILITAER.md`, Abschnitt 11). Um Städte wird in Vierteln gekämpft (`MILITAER.md`, Abschnitt 6). Erreicht ein Krieg deine Heimatregion, kämpfen die Truppen sichtbar auf der Heimatkarte.

### So öffnet sich die Welt

| Schritt | Wer handelt selbst | Was mit den anderen ist |
|---|---|---|
| Erste spielbare Version (V1) | nur du in Westdeutschland | nicht im Spiel. Handel läuft über einen namenlosen Weltmarkt (Abschnitt 6) |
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

Wie schwer ein Start ist, hängt von Größe **und** Lage ab. Mehr dazu in Abschnitt 10.

## 3. Die acht Staaten der Etappe 3

| Staat | Größe | Hauptstadt | Lage 1950 | Stärke | Ziel | Regierung (erfunden) |
|---|---|---|---|---|---|---|
| Westdeutschland | Mittel | Bonn | 1949 gegründet, zerstörte Städte, Millionen Vertriebene, keine Armee, Aufsicht der drei Westmächte | Kohle und Stahl an der Ruhr, Fachkräfte | Wiederaufbau, Gleichberechtigung, eines Tages die Einheit | Kanzler Falk Reinholt |
| Frankreich | Groß | Paris | Häfen und Bahnen beschädigt, Krieg in Indochina, Regierungen wechseln schnell | Landwirtschaft, Erz in Lothringen, Kolonialreich | Führung in Westeuropa, Sicherheit vor Deutschland | Ministerpräsident Lucien Varenne |
| Großbritannien | Groß | London | Siegermacht mit hohen Schulden, Lebensmittel rationiert, Weltreich im Rückzug | Flotte, Kohle, Handel in der Gemeinschaft der Krone | Weltmacht bleiben, ohne daran pleitezugehen | Premierministerin Eleanor Ashcombe |
| Sowjetunion | Groß | Moskau | Der Westen des Landes ist verwüstet, seit 1949 Atommacht | Rohstoffe, Schwerindustrie, größte Armee | Den Puffer im Westen sichern und technisch aufholen | Vorsitzender Granin |
| Polen | Mittel | Warschau | Hauptstadt in Trümmern, das Land ist nach Westen verschoben, sowjetische Truppen im Land | Kohle in Oberschlesien, Getreide | Wiederaufbau, sichere Westgrenze, mehr Spielraum gegenüber Moskau | Ministerpräsidentin Brzoza |
| Jugoslawien | Mittel | Belgrad | Seit 1948 mit Moskau zerstritten, vom Osten boykottiert, viele Völker in einem Staat | Erz, Holz, kampferfahrene Armee | Ein eigener Weg zwischen den Blöcken | Präsident Vukelja |
| Österreich | Klein | Wien | Von vier Mächten besetzt, lebt von Hilfsgeldern | Wasserkraft, Erz, etwas Öl | Frei und neutral werden | Bundeskanzler Hollrieder |
| Schweden | Mittel | Stockholm | Vom Krieg verschont, neutral, Fabriken unbeschädigt | Eisenerz, Wald, Wasserkraft | Wohlstand für alle, ohne sich einem Block anzuschließen | Ministerpräsidentin Ekdahl |

- Aus Lage und Ziel entsteht für jedes Land ein eigenes Startszenario. Die genauen Zielwerte stehen in `src/werte`
- **Empfohlener Start:** Westdeutschland. Viel zu bauen, gute Rohstoffe, Nachbarn mit offenen Grenzen. Es ist zugleich das Tutorial: Ein Berater führt durch die ersten Minuten und erklärt nur, was gerade gebraucht wird
- **Staatsform:** Du wählst sie beim Start frei, nur V1 ist immer eine Demokratie (`POLITIK.md`, Abschnitt 1). Bots beginnen, wie es 1950 war: Sowjetunion, Polen und Jugoslawien als Diktatur, die anderen fünf als Demokratie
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

Die Blöcke von 1950 gibt es in erfundener Form. Mitglieder und Lage folgen dem 1. Januar 1950:

| Bündnis | Art | Mitglieder am Start | Verhalten |
|---|---|---|---|
| Atlantikbund | Verteidigungsbund | USA, Kanada, Großbritannien, Frankreich, Belgien, Niederlande, Luxemburg, Dänemark, Norwegen, Island, Italien, Portugal | Angriff auf einen gilt als Angriff auf alle |
| Östlicher Wirtschaftsrat | Handelsunion | Sowjetunion, Polen, Tschechoslowakei, Ungarn, Rumänien, Bulgarien, Albanien | Moskau führt, Austritt ist schwer. Zwischen den meisten gelten Beistandsverträge |
| Gemeinschaft der Krone | lose Gruppe | Großbritannien, Kanada, Australien, Neuseeland, Südafrika, Indien, Pakistan, Ceylon | Handel zu Vorzugspreisen, keine Beistandspflicht |
| Arabischer Bund | lose Gruppe | Ägypten, Syrien, Libanon, Jordanien, Irak, Saudi-Arabien, Jemen | stimmt im Weltrat oft gemeinsam, streitet um die Führung |
| Panamerikanischer Bund | lose Gruppe | USA und die 20 Republiken Lateinamerikas | die USA bieten Schutz und verlangen dafür Einfluss |

Alle anderen sind umworben, zum Beispiel Schweden, Jugoslawien, Finnland, Indien und Indonesien.

**Was entstehen kann, aber nicht muss:** ein östlicher Militärpakt als Antwort auf den Atlantikbund, eine gemeinsame Verwaltung von Kohle und Stahl zwischen Frankreich und Westdeutschland, aus der eine Wirtschaftsgemeinschaft wächst, und eine Bewegung der Blockfreien. Jede braucht Staaten, denen sie nützt.

Bots und du können Bündnisse gründen, wechseln, verlassen und zerbrechen lassen. Es gelten die Stufen für Föderationen (`PLAN.md`, Abschnitt 5.13). Ein Staat kann in einer Handelsunion und einem Verteidigungsbund zugleich sein. **Ein Austritt** kostet Vertrauen, je nach Vertrag: Mit Frist zählt er bei den Mitgliedern wie eine Kündigung, in einem Verteidigungsbund doppelt. Ohne Frist ist er ein Vertragsbruch (`POLITIK.md`, Abschnitt 7).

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

Ab 40 gibt es Zwischenfälle, ab 60 machen Staaten mobil. Ab 80 ist Krieg möglich, aber nur, wenn eine Seite einen Grund und gute Aussichten sieht (Abschnitt 9). Du siehst Wert und Gründe jederzeit und kannst an jeder Stelle eingreifen.

Spannungen wirken erst mit dem Militär in Etappe 4. Vorher zeigen sie sich nur in den Beziehungen der Staaten. Liegen zwischen den Gegnern noch geschlossene Länder, wie auf dem Balkan oder an Oder und Neiße, bleibt es bis Etappe 5 bei Druck und Zwischenfällen.

## 5. Wege für Kleinstaaten

- **Wirtschaft:** auf ein, zwei Waren spezialisieren, Bildung und Häfen ausbauen (Schweiz, Uruguay)
- **Lage:** Gebühren für Flüsse, Meerengen und Leitungen (Dänemark, Panama)
- **Vermittlung:** Friedensgespräche ausrichten und dafür Ansehen und Gefallen bekommen (Schweiz)
- **Geheimdienst:** Wissen sammeln, tauschen und verkaufen (Libanon, Finnland)
- **Zünglein an der Waage:** die eigene Stimme im Weltrat teuer machen
- **Schutzmacht:** Sicherheit gegen Stützpunkt oder Mitsprache tauschen (Island, Philippinen)

Sie sind auch gefährdet: Wer nur eine Ware verkauft, leidet unter jedem Preissturz (Bolivien und Zinn, Kuba und Zucker). Wer sich zu eng bindet, verliert seine Freiheit.

## 6. Handelswege, Weltmarkt und Schutz

Die ganze Welt handelt ab Etappe 5. Bis dahin gelten im Europa-Testlauf die einfachen Regeln aus `REGELN.md`, Abschnitt 10.

**In V1** gibt es nur einen namenlosen Weltmarkt: Einkaufen kostet rund 25 % mehr als der Grundpreis, Verkaufen bringt rund 30 % weniger. Die Preise schwanken langsam, und je Ware und Monat ist nur eine begrenzte Menge zu haben. Er hilft über einen Engpass, ersetzt aber keine eigenen Betriebe.

**Krisen am Weltmarkt haben schon in V1 eine Ursache, die du siehst:** die Weltkonjunktur oder einen trockenen Sommer. Bei Hochbetrieb werden Stahl, Erz und Öl knapp, in einer Flaute bleiben Güter und Öl liegen, nach einer Dürre fehlen Nahrung und Holz. Der Handel zeigt, wie es der Welt gerade geht, und zwei Monate vorher gibt es Anzeichen. Ab Etappe 5 entstehen solche Krisen aus dem Verhalten echter Staaten.

### Wege

| Weg | Vorteil | Schwäche | Ab |
|---|---|---|---|
| Seeweg | billigste Fracht, große Mengen | Meerengen, U-Boote, Eis im Winter | 1950 |
| Fluss | billig, verbindet Binnenländer mit dem Meer | die Mündung gehört oft einem anderen | 1950 |
| Bahn | billig an Land, unabhängig von der See | braucht Strom und Frieden an der Strecke | 1950 |
| Straße | überall, gut für kurze Strecken | teuer auf langen | 1950 |
| Pipeline | 0,2 je Strecke, nur Öl, umgeht Engstellen. 24 Monate Bauzeit | fester Weg durch fremde Länder, leicht zu sabotieren | 1955 |
| Luftfracht | 6,0 je Strecke, keine Sperre auf See hält sie auf | sehr teuer, kleine Mengen, braucht Flughäfen | 1960 |

- Die übrigen Transportkosten stehen in `REGELN.md`, Abschnitt 6. Jede Ware reist über eine sichtbare Route, das Spiel wählt den günstigsten erlaubten Weg
- Wer eine Meerenge, eine Mündung oder ein Stück der Strecke hält, kann Gebühren bis 20 % des Warenwerts nehmen oder sperren
- Sperren und Blockaden wirken sofort auf die Preise und sind ein anerkannter Kriegsgrund
- Umwege, neue Bahnlinien, Pipelines, neue Kanäle und zweite Häfen machen unabhängig

### Weltmarkt

Jede Ware hat einen Weltpreis aus Angebot und Nachfrage. Er bewegt sich höchstens 7 % im Monat und bleibt zwischen der Hälfte und dem 2,6-Fachen des üblichen Preises. Jede große Bewegung hat einen Grund, den du siehst:

| Ursache | Wirkung auf den Preis |
|---|---|
| Krieg in einem Förderland, gesperrte Engstelle | steigt, bis Umwege oder andere Lieferanten einspringen |
| Gute oder schlechte Ernte | Nahrung fällt oder steigt |
| Kartell senkt die Fördermenge | Öl steigt, dafür suchen Käufer Ersatz |
| Aufrüstung vieler Staaten | Stahl, Erz und Öl steigen |
| Neue Funde, neue Technik, Entspannung | fällt |

### Verträge, Embargos und Sanktionen

| Mittel | Wirkung beim Partner | Preis für dich |
|---|---|---|
| Zoll (ab Etappe 7) | seine Waren werden teurer, er verkauft weniger | dein Volk zahlt mehr, er zieht oft nach |
| Quote | feste Höchstmenge | Mangel, wenn sie zu knapp ist |
| Freihandel | mehr Handel, Beziehung + 0,3 im Monat | schwache eigene Betriebe geraten unter Druck |
| Embargo auf eine Ware | ihm fehlt genau diese Ware | du verlierst den Käufer oder Lieferanten |
| Sanktionen | gar kein Handel, eingefrorene Guthaben | du verlierst ein Drittel dessen, was er verliert. Je enger der Handel war, desto mehr tut es weh |

**Rohstoffe drosseln (5a):** Statt ganz zu sperren, kannst du auch nur weniger liefern. Das hebt den Preis beim anderen und lässt sich leichter zurücknehmen als ein Embargo. Er sucht sich trotzdem neue Lieferanten.

**Handelskrieg und Währungskrieg (7):** Auf einen Zoll folgt oft ein Gegenzoll (`IDEEN-2026-12-29.md`, Kapitel 58 und 59).
- Du siehst, welche Branchen in beiden Ländern leiden und wer voraussichtlich zuerst einknickt
- Jede Stufe hat einen Ausstieg: Zoll senken, verhandeln oder den Weltrat anrufen
- Eine abgewertete Währung macht deine Ausfuhr billiger und alles aus dem Ausland teurer. Der Nachbar kann nachziehen, dann haben beide nur die Preise gehoben
- Eingefrorene Reserven treffen den Gegner hart und machen andere misstrauisch: Sie legen ihr Geld woanders an

Einzelne Sanktionen bremsen, gemeinsame wirken: Machen Staaten mit zusammen der Hälfte seines Handels mit, halbiert sich seine Einfuhr wirklich. Weniger füllen Schmuggel und Umwege auf.

### Konvois

Im Krieg sind Handelsschiffe ein Ziel. Je feindlichem U-Boot-Verband an einer Route gehen 10 % der Ladung im Monat verloren, höchstens 60 %. Jeder Verlust wird gemeldet.

- **Konvoi:** Schiffe fahren gemeinsam. Die Fracht kostet 20 % mehr, die Verluste halbieren sich
- **Geleitschutz:** Jeder Zerstörer oder Seeaufklärer bei einem Konvoi hebt einen U-Boot-Verband auf
- **Minen** sperren Häfen und Engstellen für alle, auch für Neutrale. Das merken sie sich
- Neutrale Schiffe anzugreifen erhöht das Urteil bei ihrem Heimatland um 15 (`MILITAER.md`, Abschnitt 5)
- Auf „Automatisch“ teilt der Verteidigungsminister Konvois und Geleitschutz selbst ein

### Schmuggel (Etappe 7)

- Jedes Embargo öffnet einen Schleichweg über Nachbarstaaten: am Anfang 10 % der früheren Menge zum anderthalbfachen Preis, jeden Monat 2 Punkte mehr, höchstens 40 %
- Zollämter, Grenzposten und ab Etappe 8 der Geheimdienst decken ihn auf. Jede Stufe Zollamt an der Strecke senkt ihn um 10 Punkte
- Du kannst ihn selbst nutzen, um ein Embargo zu umgehen. Fliegt es auf, kostet es Vertrauen und liefert der Presse einen Skandal
- Ein Nachbar, durch den viel geschmuggelt wird, verdient daran. Er sieht so lange weg, bis du ihm etwas Besseres bietest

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

Energie ist das Rückgrat: Ohne Strom stehen Fabriken, Bahn und Radio still. Was ein Mangel genau auslöst, steht in `REGELN.md`, Abschnitt 6.

| Quelle | Ab | Voraussetzung | Nachteil |
|---|---|---|---|
| Kohle | 1950 | Revier (Ruhr, Oberschlesien, Wales, Donbass) oder Import | schlechte Luft drückt die Stimmung (Abschnitt 15), im Winter heizt auch das Volk damit |
| Öl | 1950 | Ölfeld oder Import | abhängig vom Weltmarkt und von Engstellen |
| Wasserkraft | 1950 | Fluss mit Gefälle | teuer, Dürre senkt die Leistung, Streit mit Nachbarn flussabwärts |
| Atomkraft | 1955 | Großprojekt und Uran | sehr teuer, seltene schwere Unfälle |
| Wind und Sonne | 1990 | Forschung und viel Land | schwankt, braucht Reserve aus anderen Quellen |

- Strom lässt sich ab Etappe 5 an Nachbarn verkaufen, wenn Leitungen gebaut sind
- **Abhängigkeit ist ein Druckmittel:** Kommt mehr als ein Drittel deiner Energie von einem Staat, kann er damit Forderungen stellen. Das Dossier zeigt den Anteil. Vorräte, zweite Lieferanten und eigene Quellen schützen dich
- Die 1950 bekannten Vorkommen sind auf der Karte zu sehen. Weitere findet ein Geologe, manche sind kleiner als erhofft

## 8. Entwicklung und Infrastruktur

Jede Region hat eine Stufe von 1 bis 5: Agrarland, Aufbau, Industrie, Wohlstand, Spitzentechnik.

Die Startstufe folgt der Lage von 1950: Das Ruhrgebiet, Mittelengland oder Oberschlesien beginnen bei Stufe 3, Süditalien oder Mazedonien bei Stufe 1. Kriegsschäden senken den Ertrag, bis sie beseitigt sind.

Ein Aufstieg braucht Infrastruktur, Strom, Bildung und Stabilität. Krieg, Embargo und Stromausfall werfen eine Region zurück. Kredite beschleunigen den Aufstieg, machen aber erpressbar.

### Waren und Ketten auf der Heimatkarte

Elf Waren, in beiden Spielarten gleich. Die Mengen gelten je Durchgang eines Betriebs und sind Startwerte aus `src/werte`:

| Ware | Entsteht | Wofür |
|---|---|---|
| Holz | Holzfäller am Wald | Bauen, Güter |
| Stein | Steinbruch am Gebirge, geräumte Trümmer | Bauen |
| Kohle | Zeche auf einem Vorkommen | Heizen im Winter, Stahl, Strom |
| Erz | Erzmine auf einem Vorkommen | Stahl |
| Öl | Ölförderung, in Westdeutschland selten | Handel, ab Etappe 4 Panzer und Flugzeuge |
| Stahl | Stahlwerk: 2 Erz und 1 Kohle ergeben 2 Stahl | Bauen, Güter |
| Getreide | Bauernhof auf Grasland | Mehl, Viehfutter |
| Mehl | Mühle: 8 Getreide ergeben 8 Mehl | Brot |
| Vieh | Viehhof auf Grasland: 1 Getreide ergibt 3 Vieh | Konserven |
| Nahrung | Bäckerei: 4 Mehl ergeben Brot für 9. Schlachthof: 5 Vieh ergeben Konserven für 9 | Essen |
| Güter | Fabrik: 1 Stahl und 1 Holz ergeben 3 Güter | Lebensstandard, Einnahmen aus dem Verkauf |

Brot und Konserven zählen im Lager zusammen als Nahrung. Ab Etappe 7 lagern Konserven getrennt und versorgen eine Armee doppelt so lange wie Brot. Strom ist keine Ware und lässt sich nicht lagern: Ein Kraftwerk macht aus 2 Kohle 10 Strom, ein Flusskraftwerk liefert 6.

### Stadt und Menschen auf der Heimatkarte

| Regel | Startwert | Ab Etappe |
|---|---|---|
| Trümmer räumen | 5 Geld, bringt 8 Stein und 1 Stahl und macht das Feld frei. Solange sie liegen, drücken sie die Stimmung im Bezirk | V1 |
| Sichtbarer Engpass | Steht ein Betrieb 5 Sekunden still, hört der Rauch auf, und ein Zeichen zeigt, was fehlt | V1 |
| Arbeitsweg | Bis 4 Felder zum nächsten bewohnten Haus volle Leistung, danach 10 % weniger je Feld, aber nie unter der Hälfte. Arbeiter kommen nur aus dem eigenen Bezirk | V1 |
| Wohnungssuchende | Vertriebene, Ausgebombte und Zugezogene warten in jedem Bezirk auf eine Wohnung. Freie Plätze füllen sich zuerst mit ihnen. Nur in Westdeutschland | V1 |
| Lebensstandard | Notwohnung, Siedlungshaus, gutes Wohnhaus. Aufstieg nach 4 Monaten mit Nahrung und Gütern, für die dritte Stufe auch mit Strom. Nach 5 schlechten Monaten geht es abwärts. Höhere Stufen haben mehr Platz, zahlen mehr Steuern und kaufen mehr Güter. Je Bezirk steigt höchstens ein Haus im Monat auf | V1 |
| Geologe | 30 Geld und 3 Monate je Region. In der Hälfte der Fälle ein Fund, mit 50 bis 130 % der erwarteten Menge | 5 |

### Städte wachsen von selbst (Etappe 7)

Wo Arbeit ist, ziehen Menschen hin, auch wenn du nichts dafür baust. Die Städte in deinen Regionen und bei den Bots werden sichtbar größer oder leerer.

- Fehlen 12 Monate lang Wohnungen für mehr als 10 % der Einwohner einer Region, entsteht am Rand der größten Stadt ein **Slum**, ein Elendsviertel aus Hütten. Er wächst, solange der Mangel anhält
- Dort ist Arbeitskraft billig: Betriebe der Region + 5 %. Dafür Stimmung − 3, Seuchen verdoppeln ihr Risiko, und Schwarzmarkt und Banden finden Zulauf

| Umgang | Kostet | Folge |
|---|---|---|
| Räumen | 10 Geld | Der Slum ist weg, die Menschen nicht. Stimmung − 8, nach 6 Monaten wächst woanders ein neuer |
| Anschließen: Wasser, Strom, Straßen | 60 Geld, 20 Stein, 6 Monate | Aus Hütten werden Notwohnungen, Stimmung + 6 |
| Wohnungen bauen | wie üblich | Die einzige Lösung, die bleibt. Der Slum leert sich von selbst |

### Verkehr als Spiegel der Wirtschaft

Was auf der Karte fährt, zeigt echte Werte des letzten Monats und verändert selbst nichts:

| Was du siehst | Was es heißt | Ab Etappe |
|---|---|---|
| Viele oder wenige Lastwagen und Züge zwischen den Städten | wie viel dein Land herstellt und verkauft | V1 |
| Schiffe und Züge über die Grenze | wie viel auf dieser Route wirklich gehandelt wird | 5 |
| Staus an einer Strecke | Der Weg ist an seiner Höchstmenge. Eine Bahn oder Autobahn lohnt sich | 7 |
| Leere Straßen, geschlossene Läden | Mangel, Streik oder Ausgangssperre | 6 |
| Touristen, Gastarbeiter, Auswanderer | wer kommen will und wer geht | 7 |

## 9. Wie Bot-Staaten denken

Bots sollen spannende Gegner und Partner sein, keine perfekten Rechenmaschinen. Sie dürfen Fehler machen, aber nie dumm wirken. Ab Etappe 5 handeln alle 80 Staaten selbst, keiner ist Kulisse.

### Führung mit Charakter

Jeder Staat hat eine erfundene Führungsperson mit Charakter, Zielen und Gedächtnis. Wechselt sie durch Wahl, Putsch oder Tod, ändert sich das Verhalten spürbar.

| Charakter | Zählt doppelt | Typischer Fehler |
|---|---|---|
| vorsichtig | Risiko und Reserven | wartet zu lange, gibt zu früh nach |
| ehrgeizig | Gebiet, Ansehen, Großprojekte | überschätzt die eigene Kraft |
| misstrauisch | Rüstung, Geheimdienst, Vertragstreue anderer | hält ein Manöver für einen Angriff |
| ideologisch | Partner mit gleicher Staatsform | schlägt nützliche Angebote der Falschen aus |
| pragmatisch | Handel und Nutzen | verliert Freunde, weil er zu oft die Seite wechselt |

Am Verhandlungstisch kommt seine Persönlichkeit dazu (`POLITIK.md`, Abschnitt 7).

### Seltene Figuren (ab Etappe 5a)

Manchmal betritt jemand die Bühne, der aus dem Rahmen fällt. Solche Figuren sind übertrieben, haben aber echte Stärken und Schwächen. Höchstens zwei sind zugleich aktiv, und nie zweimal in einer Partie dieselbe.

**Feste Regel: Echte Personen dienen nur als Inspiration.**

- Jede Figur mischt Eigenschaften mehrerer Vorbilder und verbindet sie mit Erfundenem
- Eigener Name, eigenes Gesicht, eigene Geschichte. Keine echten Zitate, Firmen oder Marken
- Ein Staatschef dieser Art regiert nie ein Land, das an ein Vorbild denken lässt
- Niemand darf eindeutig erkennbar sein. Denken in der Probe zwei Leute unabhängig an dieselbe echte Person, wird die Figur geändert
- Vorbilder stehen nirgends, auch nicht in Dateien, Namen im Code oder Bildern
- Jede Figur stellt dich vor eine Entscheidung, die es ohne sie nicht gäbe, und tritt nur in Epochen auf, zu denen sie passt

| Figur | Ab | Was sie ausmacht | Deine Entscheidung | Etappe |
|---|---|---|---|---|
| **Die Quizmeisterin,** Staatschefin, leitete früher eine Ratesendung im Radio | 1950 | sammelt Schmetterlinge, stellt jedem Gast drei Rätsel und gibt anderen Staatschefs Punkte. Ihr Volk hört jeden Abend zu, fremde Diplomaten verzweifeln an ihr | Vor Publikum mitraten: Ansehen und sofort ein Vertrag, aber mit einem Haken im Kleingedruckten. Oder hinter verschlossenen Türen reden: Es dauert, der Vertrag ist besser, dafür fühlt sich ihr Publikum betrogen | 5a |
| **Der Gärtner,** Machthaber seit Menschengedenken | 1950 | züchtet Riesenkürbisse, kocht für seine Gäste selbst und wird immer einstimmig bestätigt. Seine Verträge hält er genau ein, über Wahlen spricht er nie | Zu seinem Wahlsieg gratulieren: billige Rohstoffe, aber Spott der Presse zu Hause. Oder die Wahl anzweifeln: Ansehen bei Demokratien, dafür schließt er seine Grenze | 5a |
| **Die Rekordhalterin,** erbt das Amt von ihrer Großmutter, einer Bergsteigerin | 1950 | ruft jede Woche einen Landesrekord aus, vom längsten Tunnel bis zur größten Torte, und sperrt bei jeder Kränkung die einzige Passstraße. Ihre Ingenieure sind wirklich gut, ihre Kasse ist leer | Den Rekord mitfeiern und ihr Geld leihen: Der Pass bleibt offen, und bald braucht sie mehr. Oder nicht antworten: Deine Waren nehmen den Umweg, dafür zweifeln ihre Minister an ihr | 5a |
| **Der Kapitän,** regiert ein Bergland von einem Seedampfer aus | 1950 | kommt zu jedem Gipfel mit eigener Kapelle und eigenem Koch, seine Reden im Weltrat dauern bis zum Abend. Kleine Staaten hören auf ihn | Ihn ausreden lassen: Du verlierst einen Monat und gewinnst die Stimmen seiner Freunde. Oder ihm das Wort entziehen lassen: Der Beschluss kommt sofort, und er stimmt jahrelang gegen dich | 5a |
| **Der Mann mit dem Notizbuch,** Regierungschef und früherer Bahnhofsvorsteher | 1950 | kennt jede Zahl, gibt nie etwas umsonst und streitet zu Hause mit den Eisenbahnern, aus deren Reihen er kommt | Hart bleiben, bis eine Seite bricht. Oder ihm daheim helfen, mit Kohle für den Winter: Er gibt am Tisch nach, und seine Gewerkschaften nehmen es dir übel | 5a |
| **Der Apparatebauer,** Unternehmer und Laienprediger | 1970 | zieht mit Zelt und Chor von Stadt zu Stadt und führt Haushaltsgeräte vor, nach denen niemand mehr arbeiten muss. Manche halten ein Leben lang, manche fangen Feuer. Steuern zahlt er in einem Land, das kaum jemand findet | Steuern eintreiben: Geld und Beifall der Arbeiter, vielleicht zieht das Werk weg. Oder eine Ausnahme: Arbeit und Forschung bei dir, und bald wollen alle eine Ausnahme | 7 |
| **Die Raketengräfin,** Erbin einer Uhrenfabrik | 1960 | baut Raketen auf ihrer Burg, startet nur, wenn die Sterne günstig stehen, und spricht mit der Welt nur über ihren Butler. Ihre Starts sind billiger als deine | Ihre Satelliten mieten: Forschung 20 % schneller und billig, aber deine Armee hängt an einer Frau mit eigener Meinung. Oder selbst bauen: teuer, langsam und unabhängig | 9 |

Namen und Porträts entstehen erst beim Bau und werden vorher gegen echte Namen geprüft. Stirbt oder stürzt eine solche Figur, bleibt sie in der Chronik.

### Seltsame Vereine (ab Etappe 5a)

Manchmal hat ein ganzer Verein eine Idee, und die Idee ist größer als der Verein. Solche Bewegungen sind übertrieben, aber nie dumm: Jede hat einen echten Grund, eine Forderung und einen Höhepunkt, an dem sie bekommt, was sie will. Genau daran geht sie dann zugrunde.

**Feste Regel: Gelacht wird über die Idee und den Eifer, nie über Herkunft, Glauben, Körper oder Armut.**

- Kein Verein gleicht einer echten Bewegung, Partei, Firma oder Glaubensgemeinschaft. Denken in der Probe zwei Leute unabhängig an dieselbe, wird er geändert
- Verschwörungen gibt es nur als erfundenen Unsinn. Nie steckt eine Gruppe von Menschen dahinter, und nie geht es um Krankheiten
- Jeder Verein stellt dich vor eine Entscheidung mit Folgen auf beiden Seiten. Was er bewirkt, steht vorher da
- Weltweit sind höchstens sechs zugleich aktiv, je Land einer, und jeder kommt einmal je Partie. Sie zählen nicht zu den 24 Akteuren aus Abschnitt 12
- Bots antworten nach ihrem Charakter und zahlen dieselben Kosten
- Herrscht in einem Land Krieg, Hunger oder Bürgerkrieg, schweigt dort jeder Verein

| Verein | Ab | Was ihn ausmacht | Deine Entscheidung | Etappe |
|---|---|---|---|---|
| **Die Kapelle ohne Armee,** Costa Rica | 1950 | marschiert über die Grenze, spielt zwei Walzer und zieht wieder ab. Am Ende verlangt das Nachbarland eine Zugabe und unterschreibt einen Vertrag im Dreivierteltakt | Mittanzen: Arbeiter und Bauern freuen sich, die Unternehmer rechnen den Arbeitstag aus. Oder sie abweisen: Sie ziehen ab, in Moll, und die Welt hört es | 5a |
| **Die Übererfüller,** Sowjetunion | 1951 | Ein Plan ist erst erfüllt, wenn keiner mehr weiß, wohin damit. In Hamburg legt ein Frachter voller linker Handschuhe an. Der Steuermann winkt mit links | Einlagern: kostet Platz, und ein Jahr später kommen die rechten. Oder sofort verkaufen: ein wenig Geld, und du hast den halben Handschuhmarkt gegen dich | 5a |
| **Der Freundeskreis des dreizehnten Monats,** Äthiopien | 1955 | kennt einen Monat, den andere vergessen haben, und empfiehlt ihn der Welt: ohne Miete, ohne Steuern, ohne Sitzungen | Einführen: Die Arbeiter jubeln, die Kasse verliert jedes Jahr Geld, und dein Minister fragt zweimal, ob damit auch die Wahl wegfällt. Oder nur für das Parlament: Niemand bemerkt es, auch das Parlament nicht | 5a |
| **Die Kaffeekonferenz,** Jugoslawien, Griechenland, Türkei und zwei Nachbarn | 1960 | verhandelt seit Jahren, wem der Kaffee gehört, und trinkt dabei sehr viel davon. Ruht, sobald zwischen den Teilnehmern Spannung herrscht | Einen Namen auf die Karte schreiben: ein Freund und vier Protestnoten mit Kaffeeflecken. Oder „Kaffee, heiß“ schreiben: Alle fünf sind gleich beleidigt, und zum ersten Mal sind sie sich einig | 5a |
| **Der Heimatverein der fremden Schiffe,** Liberia | 1970 | backt jeden Sonntag Kuchen für Schiffe, die hier gemeldet sind und noch nie da waren. Eines Tages kommen alle | Deine Reeder dorthin ziehen lassen: billige Fracht, weniger Steuern. Oder sie zurückholen: Steuern und Ärger im Hafen, und der Verein schreibt deinen Schiffen Postkarten | 5b |
| **Der Bund für Umtausch,** USA | 1960 | gibt alles zurück: Hüte, Haarschnitte, zuletzt die Regierung. An der Kasse bekommt das Volk einen Gutschein, gültig nur für dieselbe Regierung | Umtausch erlauben: Gehaltene Versprechen zählen mehr, gebrochene doppelt. Oder ein Schild aufhängen, „Vom Umtausch ausgeschlossen“: Ruhe im Amt, Spott in jedem Laden | 6b |
| **Der Freundeskreis der letzten Unterschrift,** Ägypten | 1974 | hat entdeckt, dass die Pyramiden nie abgenommen wurden. Der Zuständige ist seit viereinhalbtausend Jahren zu Tisch, und es fehlt ein Geländer | Alte Bauten nachträglich prüfen: sicherere Häuser, langsameres Bauen. Oder alles für abgenommen erklären: Tempo, und die Haftung liegt ab heute bei dir | 7 |
| **Das Orchester der Notaggregate,** Nigeria | 1983 | macht Musik mit Generatoren, das Elektrizitätswerk liefert die Pausen. Beim großen Konzert kommt im Finale der Strom zurück und wird ausgebuht | Das Orchester fördern: Ansehen und gute Laune, das Netz bleibt, wie es ist. Oder das Netz reparieren: teuer, endlich Licht, und dir fehlt ein Kulturminister | 7 |
| **Die Republik Marmelade,** Antarktis | 1961 | Neunzehn Forscher aus neun Ländern haben einen Staat gegründet, mit einem Glas als Staatsschatz. Im Weltrat stimmen beide Blöcke zum ersten Mal gleich. Mit Nein | Marmelade schicken: Du wirst Ehrenglas, und beide Blöcke fragen nach. Oder deine Flagge hissen: ein Anspruch auf Eis und ein Protest auf der Rückseite einer Wetterkarte | 9 |
| **Die Freunde der letzten Sekunde,** Japan | 1972 | messen alles auf die Sekunde und trauern um jede, die fehlt. Ihr Vorbild ist ein Zug, der so pünktlich ist, dass er nicht mehr losfährt | Ihre Uhren übernehmen: Betriebe schneller, Arbeiter gereizt. Oder jedem Bahnhof fünf Minuten schenken: gute Laune, und keiner weiß mehr, wie spät es ist | 9 |
| **Der Verband der Nationaltrainer,** Brasilien | 1954 | Alle sind Trainer, es fehlt nur jemand, der spielt. Beim Endspiel sitzt auch die Mannschaft auf der Tribüne und weiß es besser | Einen Trainer bestimmen: Einer jubelt, alle anderen schreiben dir. Oder alle aufstellen: schöne Reden, frühes Aus, und niemand war schuld | 10 |
| **Die Freunde des frühen Tanzes,** China | 2005 | tanzen um halb sechs auf jedem Platz, mit Lautsprecher. Ein fremder Satellit meldet eine unbekannte Einheit. Sie übt Walzer | Plätze freigeben: gesunde, frohe Alte und müde Nachbarn. Oder Kopfhörer vorschreiben: Es ist jetzt lautlos und dadurch viel unheimlicher | 13 |
| **Der Bund der Regierungslosen,** Belgien oder jede Demokratie, die ein Jahr lang keine Regierung findet | 2011 | stellt fest, dass es auch so geht. Er gewinnt die Wahl und löst sich auf, aus Überzeugung | Einen regierungsfreien Monat erlauben: gute Stimmung, weniger Tempo, und alle Fristen laufen weiter. Oder ablehnen mit den Worten „Wer soll denn sonst regieren?“. Es bleibt lange still | 13 |
| **Die Frühaufsteher,** USA | 2015 | stehen um fünf auf, dann um vier, dann um drei. Der Gründer steht inzwischen am Vortag auf. Beim Jahrestreffen schlafen alle | Die Arbeitszeit anpassen: Unternehmer begeistert, Arbeiter nicht ansprechbar. Oder Ausschlafen zum Recht erklären: Die Arbeiter lieben dich, und ein Kurs dagegen kostet dreihundert | 13 |
| **Die Kleingedruckten,** Irland | 2016 | lesen als Einzige, was alle unterschreiben. In Absatz 4012 steht, dass Irland seit drei Jahren einem Toaster gehört. Er regiert mild | Jeden Vertrag prüfen lassen: ein Monat länger, keine Fallen mehr. Oder weiter einfach unterschreiben: schnell, und im Vermerk „Gelesen und verstanden“ stimmt das Und | 13 |

**So springen sie über Grenzen**

Ein Verein braucht zwei Dinge: einen **Weg** und einen **Nährboden.** Der Weg bringt ihn hin, der Nährboden lässt ihn wachsen. Beides steht im Dossier des Landes, und vor jedem Sprung gibt es ein Anzeichen. Gewürfelt wird nicht.

| Weg | Tempo | Besonderheit |
|---|---|---|
| Handel und Häfen | mittel | kommt mit der Ware und bleibt, solange der Vertrag läuft |
| Radio, Film und Mode | schnell | nur in ähnliche Kulturräume, dafür schnell vergessen |
| Auswanderer | langsam | hält am längsten und kommt nach zehn Jahren als ausländische Neuheit zurück |
| Sport, Kapellen, Staatsbesuche | sofort, einmalig | nur bei Ländern, die sich leiden können |
| Netz, ab 1995 | sofort überall | nach drei Monaten erinnert sich keiner |

- **Stille Post:** An jeder Grenze ändert sich genau eine Sache. So werden die Kreisdenker unterwegs:
  - USA: Wer zwei Neue mitbringt, darf innen laufen
  - Frankreich: Der Kreis hat sich gespalten. Beide Hälften nennen sich der ganze
  - Österreich: Im Kreis ist jeder Vorsitzender. Es gibt ja keinen Anfang
  - Schweiz: Der Kreis wurde abgelehnt. Er ist zu einseitig
  - Großbritannien: Sie laufen andersherum. Falsch laufen die anderen
  - Diktatur: Der Kreis ist Pflicht. In der Mitte steht einer und winkt
- **Lebenslauf:** Mode, Verein, Geschäft, Höhepunkt, Erinnerung. Das dauert etwa vier Jahre (Startwert)
- **Verbieten hilft nicht:** Verboten wächst ein Verein heimlich weiter. Eine Bewegung stirbt nie am Verbot. Sie stirbt an der Vereinszeitung

**Der Weltverband der Ausnahmen** entsteht, sobald fünf Vereine in drei Ländern bestehen (Etappe 6a). In einem Punkt sind sich alle einig: Mit den anderen haben sie nichts zu tun. Alle 24 Monate stellt er im Weltrat einen Sammelantrag. Er wird einstimmig angenommen, gelesen hatte ihn nur Irland. Die Folge ist klein und steht vorher da. Der Verband zerbricht, als ein Mitglied zugibt, die anderen seien eigentlich ganz nett.

**Ämter der Welt** (Verzierung, eine Zeile an jeder Hauptstadt):

| Land | Tafel |
|---|---|
| Sowjetunion | Komitee für Übererfüllung. Hat 104 Prozent erreicht. Wovon, klärt der nächste Plan |
| Polen | Amt für Einspruch. Beschließt nur einstimmig. Dagegen liegt ein Einspruch vor |
| Schweden | Amt für Einigkeit. Sucht jemanden, der dagegen ist, der Form halber |
| Frankreich | Regierungspalast. Die Regierung wechselt so oft, dass nur der Pförtner weiß, wo das Licht angeht |
| Großbritannien | Königlicher Wetterdienst, Abteilung gestern. Trefferquote hundert Prozent |
| Österreich | Gipfelamt. Ein Berg ohne Gasthaus gilt als Rohbau |
| Australien | Amt für Entfernungen. Hält ein Loch frei, falls der Tunnel aus Hamburg kommt |

### Ziele aus der Lage

Zwei bis drei Ziele folgen aus Rohstoffen, Nachbarn, Geschichte und Staatsform: Rohstoffe sichern, Einfluss ausbauen, verlorenes Gebiet zurückholen, Neutralität halten, aufholen, das Volk ernähren. Sie werden alle 36 Monate neu bewertet, außerdem nach einem Führungswechsel und nach jedem Krieg. Dazwischen hält ein Staat an ihnen fest.

Aus einem Ziel wird ein **Plan in mehreren Schritten,** zum Beispiel „Öl sichern“: erst ein Handelsvertrag, dann ein Stützpunkt, dann ein Bündnis. Scheitert ein Schritt, sucht der Staat einen anderen Weg zum selben Ziel.

### Vom Ziel zur Tat

- **Abwägen statt würfeln:** Jedes Vorhaben bekommt einen Wert aus Nutzen, Risiko, Kosten und Charakter. Der Zufall entscheidet nur zwischen Möglichkeiten, die höchstens 5 % auseinanderliegen
- **Gleiche Regeln:** Kosten, Zeiten und Erträge sind für alle gleich. Bots haben keinen Bonus und sehen nicht durch den Nebel. Ihre Regionen werden aber ohne einzelne Gebäude und Träger berechnet, mit denselben Durchschnittswerten wie deine ausgebauten Regionen
- **Vorausplanen:** Ein Krieg braucht mindestens 6 Monate Vorbereitung: Kriegsgrund suchen, Partner sondieren, Vorräte anlegen, mobil machen. Jeder Schritt hinterlässt Zeichen, die du sehen kannst
- **Sich erklären:** In Depeschen, Reden und am Verhandlungstisch nennen Bots ihren Grund, zum Beispiel: „Wir können eure Truppen an unserer Grenze nicht hinnehmen.“ Derselbe Grund steht im Dossier
- **Auf dich reagieren:** Wer Verträge bricht, bekommt Misstrauen, wer hilft, Dankbarkeit. Beides verblasst nach den Regeln in `POLITIK.md`, Abschnitt 7
- **Gegengewicht:** Hält ein Staat 15 % aller Weltregionen oder anderthalbmal so viel Macht wie der Zweite der Rangliste, suchen seine Nachbarn Bündnisse gegen ihn. Das trifft dich und jeden Bot
- **Menschliche Fehler** haben immer eine Ursache: Stolz, Ideologie, Überschätzung oder schlechte Informationen. Eine Schätzung liegt höchstens 25 % daneben. Was falsch war, steht danach im Dossier

### Damit sich keine Partie gleicht

- **Sie stellen sich auf dich ein:** Wer dreimal mit Panzern angreift, trifft auf Panzerabwehr. Wer viel spioniert, auf eine stärkere Abwehr. Sie lernen nur aus dem, was sie gesehen haben
- **Ein Hauptrivale:** Der Staat, dessen Ziele deinen am stärksten im Weg stehen, mischt sich öfter ein. Löst sich der Streit, kann er zum Partner werden, und ein anderer rückt nach
- **Bluff und Täuschung:** Eine Drohung muss nicht ernst gemeint sein, und mancher versteckt seine Stärke. Fehlende Mobilmachung oder ein guter Geheimdienst verraten es
- **Eigenleben:** Bots handeln, streiten und versöhnen sich auch ohne dich
- **Druck von innen:** Volk, Generäle und nahende Wahlen verschieben, was eine Regierung wagt

### Wie oft sie nachdenken

| Tiefe | Wer | Monatsabrechnung | Planung | Worüber sie nachdenken |
|---|---|---|---|---|
| Voll | Großmächte | jeden Monat | jeden Monat | Ziele, Rüstung, Bündnisse, Geheimdienst, Großprojekte |
| Mittel | Mittelmächte | jeden Monat | alle 2 Monate, wenn sie an dich oder eine Großmacht grenzen, sonst alle 3 | wie oben, aber nur Nachbarn und Handelspartner |
| Kurz | Kleinstaaten | jeden Monat | alle 6 Monate | Wer schützt mich, wovon lebe ich, wem gebe ich meine Stimme? |

- **Hochstufen:** Wer Krieg führt, aufsteigt, an eine offene Krise grenzt oder dein Nachbar ist, denkt für diese Zeit in voller Tiefe. Höchstens 16 Staaten zugleich
- **Wecken:** Kriegserklärung, Ultimatum, Angebot, Umsturz oder Hunger lösen sofort eine Entscheidung aus, auch außerhalb des Takts
- **Abhängige Gebiete** rechnen als Regionen ihrer Kolonialmacht. Eigene Pläne schmieden dort nur Bewegungen (Abschnitt 12)

### Verteilt rechnen

Im Takt der Weltpartie hat ein Monat 48 Schritte zu 0,25 Sekunden (`REGELN.md`, Abschnitt 1). Die Arbeit verteilt sich darauf:

| Schritt | Arbeit |
|---|---|
| 1 bis 4 | Monatsabrechnung aller Staaten, Reihenfolge wie in `REGELN.md`, Abschnitt 2 |
| 5 bis 44 | Planung: je Schritt ein Staat |
| 45 bis 48 | Planung der nichtstaatlichen Akteure |

- Bei 5 Großmächten, 27 Mittelmächten und 48 Kleinstaaten planen im Mittel rund 24 Staaten im Monat, mit 16 hochgestuften höchstens 37. Von den 40 Plätzen bleiben also einige frei für geweckte Staaten
- Reicht der Platz nicht, rücken Kleinstaaten in den nächsten Monat. Geweckte Staaten gehen vor
- Kein Schritt dauert länger als 8 Millisekunden, sonst ruckelt das Bild bei vierfachem Tempo
- Die Reihenfolge folgt festen Nummern, nie der gemessenen Rechenzeit. So ergibt derselbe Startwert dieselbe Partie

## 10. Schwierigkeit und Staatseditor

### Schwierigkeit

Wie schwer eine Partie wird, entscheidet zuerst **die Wahl von Land und Szenario**. Das Spiel rechnet es aus Versorgung, Schulden, Kriegsschäden, Nachbarn und Zusammenhalt aus und zeigt es vor dem Start mit Gründen, auch für angepasste Staaten:

| Einstufung | Zum Beispiel | Warum |
|---|---|---|
| leicht | Schweden, Schweiz, Kanada | unzerstört, versorgt, keine Feinde |
| mittel | Westdeutschland, Frankreich, USA | viel Spielraum, aber große Baustellen oder viel Verantwortung |
| schwer | Polen, Jugoslawien, Indien | Schäden oder Hunger, mächtige Nachbarn |
| sehr schwer | Haiti, Äthiopien, Südkorea | arm, bedroht oder ohne Verwaltung |

Dazu kommen drei **Voreinstellungen** (`IDEEN-2026-12-29.md`, Kapitel 49). Eine davon wählst du vor dem Start:

| Voreinstellung | Was dich erwartet |
|---|---|
| **Entspannt** | ruhiger Aufbau, seltene Krisen, friedliche Nachbarn, viel Hilfe der Berater |
| **Ausgewogen** | das normale Spiel |
| **Unruhige Zeiten** | häufige Krisen, Streiks und Kriege, angriffslustige Bots |

Jede stellt nur die Regler darunter. Du kannst jeden einzeln ändern, auch während der Partie, nur im Eisenmodus nicht (Startwerte):

| Regler | Sanft | Normal | Hart |
|---|---|---|---|
| Klugheit der Bots | planen das nächste Vorhaben, erkennen deinen Stil nach dem fünften Mal | planen zwei Schritte voraus, erkennen ihn nach dem dritten Mal | planen drei Schritte voraus, erkennen ihn nach dem zweiten Mal und sprechen sich ab |
| Häufigkeit von Krisen | alle 12 bis 15 Monate | alle 8 bis 14 Monate | alle 5 bis 9 Monate |
| Geduld des Volkes | Stimmung sinkt 25 % langsamer | wie beschrieben | Stimmung sinkt 25 % schneller |
| Hilfe der Berater | Vorschlag mit Grund | nur Warnungen | keine, bis du fragst |
| Konflikte in der Welt | Spannungen wachsen langsamer, Bots greifen spät zum harten Mittel | wie beschrieben | Spannungen wachsen schneller, Bots greifen früh dazu |
| Unruhe im Inneren | Streiks, Proteste und Aufstände reifen langsamer | wie beschrieben | sie reifen schneller |
| Stärke der Opposition | die Gegenkandidatur greift selten an, oder sie ist aus | wie beschrieben (`POLITIK.md`, Abschnitt 4) | sie nutzt jeden Fehler |
| Schonfrist | 5 Jahre ohne Angriff oder Ultimatum von außen | 1 Jahr | keine |

**Schalter:** Atomwaffen, Naturkatastrophen, Putsche und Schnapsideen lassen sich einzeln abschalten, dazu die Startprobleme (Vorschlag). Der **freie Modus** kennt keine Abwahl, für reinen Aufbau. Ohne Wahlen weiterspielen konntest du bisher nur nach einer Niederlage.

- **Jeder Konflikt braucht auf jeder Stufe einen Grund.** Eine Einstellung ändert nur, wie schnell Spannungen wachsen und wie früh Bots zum harten Mittel greifen. Vorwarnzeiten bleiben gleich, auch die 6 Monate, die ein Bot für einen Krieg braucht
- **Die Schonfrist** hält nur Angriffe von außen fern. Wahlen, Wirtschaft und Ereignisse laufen weiter, sonst gäbe es nichts zu entscheiden
- **Gleicher Startwert, gleiche Partie:** Eine geänderte Einstellung ist ein Befehl wie jeder andere und steht im Spielstand
- **In V1** gilt ein eigener Takt für Entscheidungen, alle 2 bis 4 Monate. Mit V1.24 kommen dort die drei Voreinstellungen und der Regler für die Opposition. Sie ändern den Takt, die Geduld des Volkes und die Gegenseite. Die Beraterin hilft dort in allen dreien wie bisher und bleibt abschaltbar, weil sie zugleich die Einführung ist (Vorschlag). Der Regler für die Hilfe der Berater kommt mit den übrigen in Etappe 5b. Kriege und Nachbarn, die handeln, gibt es dort erst mit Etappe 5a. Ein alter Spielstand läuft als „Ausgewogen“ weiter
- **Erklärt wird beim ersten Mal:** Die erste Wahl, der erste Skandal und der erste Krieg bekommen eine kurze Erklärung, auf jeder Stufe. Danach steht sie im Präsidentenbüro zum Nachschlagen
- **Bots schummeln nie,** auch nicht auf „Hart“. Sie bekommen keine Waren, keine Truppen und kein Wissen geschenkt
- **Eisenmodus:** ein einziger Spielstand, der jeden Monat überschrieben wird. Keine Entscheidung lässt sich zurücknehmen. Die Wahl gilt für die ganze Partie, und auch die Regler stehen dann fest

### Staatseditor

Vor dem Start lässt sich jeder Staat verändern, ab Etappe 5 auch die der Bots:

- **Aussehen:** Name, Flagge aus Formen und Farben, Wappen, Hauptstadt, Name des Oberhaupts
- **Ausrichtung:** Staatsform, Werte der Regionen (Abschnitt 13), Bündnisse, Charakter der Führung bei Bots
- **Stärken:** 12 Punkte, verteilt auf Rohstoffe, Landwirtschaft, Industrie, Infrastruktur, Bildung, Armee und Geheimdienst. Jeder Bereich hat Stufe 0 bis 4
- **Schwäche:** Eine gewählte Schwäche wie Schulden, Minderheitenkonflikt oder fehlender Meerzugang gibt 2 Punkte zusätzlich
- **Szenario:** Lage, Startprobleme und drei Ziele aus dem Baukasten in Abschnitt 3, oder selbst geschrieben
- **Eigener Staat auf der echten Karte:** Du wählst 1 bis 8 zusammenhängende Regionen und eine Hauptstadt. Die bisherigen Besitzer verlieren sie und merken sich das. Der neue Staat beginnt als „Ausgerufen“ und braucht Anerkennung wie jeder andere (Abschnitt 11)

In Etappe 3 gibt es Name, Flagge und die ersten fünf Stärken mit zusammen 10 Punkten. Armee und Geheimdienst kommen dazu, sobald es sie im Spiel gibt.

Die Punkte gelten für alle Größen gleich. Die Größe bestimmt Regionen und Einwohner, die Punkte bestimmen den Charakter.

Eigene Welten und Szenarien, zum Beispiel „Was wäre, wenn …“, lassen sich als Datei speichern, weitergeben und wieder laden. Beim Laden prüft das Spiel sie und nennt Fehler. Im freien Modus gilt keine Punktegrenze. Eigene Einheiten und Gebäude als Datei (Modding) kommen am Ende von Etappe 12, weil sich die Werte bis dahin noch ändern.

## 11. Neue Staaten gründen

Neue Staaten entstehen auch während der Partie, durch dich und durch Bots. Die Zahl der Staaten ist deshalb nie fest. 1950 stehen viele Kolonien kurz davor (siehe `STAATEN.md`, Abschnitt 4).

**Sechs Wege:**

| Weg | Voraussetzung | Risiko |
|---|---|---|
| Entlassung (Dekolonisierung) | Du gibst eine eigene Region oder Kolonie frei | Verlust von Land, dafür Ansehen und ein Partner |
| Volksabstimmung | Region oder Kolonie mit eigener Kultur oder Unzufriedenheit, Zustimmung des Mutterstaats | Mutterstaat verlangt Gegenleistung |
| Unabhängigkeitskrieg | wie oben, aber ohne Zustimmung. Eine Bewegung hält mindestens eine Region | Sanktionen, langer Kampf (`MILITAER.md`, Abschnitt 13) |
| Zerfall eines Reichs | Regierung gestürzt, Bürgerkrieg oder mehrere Regionen über Jahre unzufrieden | Streit um Armee, Schulden und Rohstoffe |
| Zusammenschluss | Zwei Staaten stimmen beide zu | Eine Seite fühlt sich überstimmt |
| Neuordnung nach Krieg | Friedensvertrag | Künstliche Grenzen schaffen neuen Streit |

Kolonien können sich ab Etappe 5 lösen. Alle anderen Fälle kommen mit Etappe 10.

**Du kannst den Mutterstaat behalten oder den neuen Staat übernehmen** und dort weiterspielen. Das gilt auch nach einem Bürgerkrieg oder aus dem Exil: Hält deine Bewegung eine Region, kannst du dort deinen eigenen Staat ausrufen (`POLITIK.md`, Abschnitt 9).

### Zerfall und Bürgerkrieg (Etappe 10)

Abspaltungen treffen auch dich. Je größer dein Reich und je härter du herrschst, desto eher wollen Regionen gehen.

- Ein Bürgerkrieg droht, wenn eine Bewegung in drei Regionen stark ist oder eine Machtstütze zu ihr überläuft (`POLITIK.md`, Abschnitt 9). Er kündigt sich mindestens 6 Monate vorher an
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

Eine Anerkennung kann wieder entzogen werden, wenn Zusagen gebrochen werden. Auch eine Regierung, die durch Putsch, Selbstputsch, Umsturz oder Bürgerkrieg an die Macht kommt, muss neu anerkannt werden. Mit Staaten, die ablehnen, ruhen Verträge und Handel.

## 12. Nichtstaatliche Akteure

Nicht nur Staaten machen Politik. Diese Akteure haben eigene Ziele, eigenes Geld und handeln selbst:

| Akteur | Was er will | Was er tut | Was du tun kannst | Ab Etappe |
|---|---|---|---|---|
| Gewerkschaften | Löhne, Mitsprache | Streik, Wahlempfehlung | verhandeln, einbinden, verbieten | 6 |
| Medien | Auflage, Einfluss | Skandale, Kampagnen | umwerben, verklagen, zensieren | 6 |
| Kirchen und Bewegungen (Gläubige, Studenten, Friedensbewegung) | Werte, Frieden, Rechte | Predigt, Protest, Vermittlung, stärken oder stürzen Regierungen | anhören, fördern, einschränken | 6 |
| Hilfsorganisationen | Not lindern, Missstände bekannt machen | helfen, berichten, um Geld bitten | hereinlassen, fördern, ausweisen (`POLITIK.md`, Abschnitt 3) | 6 |
| Geheimdienste | Macht, Geheimnisse bewahren | Aktionen auf eigene Faust, auch gegen die eigene Regierung | kontrollieren, Chef austauschen | 8 |
| Konzerne (Öl, Rüstung, Autos) | Lizenzen, niedrige Steuern | investieren, Abgeordnete bestechen, mit Abzug drohen, ab Etappe 8 Umstürze im Ausland bezahlen | Lizenz vergeben, besteuern, verstaatlichen | 5 im Ausland, 7 bei dir |
| Rebellen und Untergrund | Freiheit, Abspaltung oder Umsturz | Überfälle, Aufstand, Gegenregierung, ab den 1970er Jahren einzelne Terrorgruppen | verhandeln, bekämpfen, anwerben, im Ausland unterstützen | 5 in Kolonien, 8 bei dir |
| Söldnergruppen | Geld, manche auch Macht oder Land | kämpfen im Auftrag, wechseln die Seite, besetzen Rohstoffgebiete | anheuern, abwerben, ächten (`MILITAER.md`, Abschnitt 2) | 5 |
| Gestürzte Anführer und Exilregierungen | Rückkehr an die Macht | werben Anhänger und Geldgeber, senden, verhandeln, kämpfen | aufnehmen, fördern, ausliefern, Amnestie anbieten | 8 |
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

**Rebellengruppen** entstehen nie ohne Grund: Unterdrückung, Armut, Besatzung oder eine Region, die immer leer ausgeht. Jede hat einen Anführer und ein klares Ziel.

- **Stufen:** von der kleinen Zelle über Überfälle bis zu eigenem Gebiet (`MILITAER.md`, Abschnitt 13). Auf der Karte siehst du, wo deine Kontrolle bröckelt
- **Untereinander:** Gruppen mit ähnlichem Ziel verbünden sich, andere kämpfen um dieselben Anhänger. Nach einem halben Kompromiss spaltet sich oft ein harter Kern ab
- **Geldgeber:** Fremde Staaten können sie bezahlen. Du kannst das im Ausland auch, mit dem Risiko, dass es herauskommt
- **Auswege:** Ursachen beheben, Amnestie, Autonomie für die Region, mit den Gemäßigten verhandeln oder kämpfen
- **Frieden:** Ein Vertrag kann aus der Gruppe eine Partei machen, die zur Wahl antritt. Brichst du deine Zusagen, flammt der Konflikt wieder auf, und die Gemäßigten glauben dir nicht mehr

## 13. Kultur- und Sprachräume

Grenzen und Sprachen decken sich nicht. Deshalb leben in fast jedem Staat Minderheiten. Die Karte kennt echte Sprach- und Kulturräume, jede Region hat bis zu drei davon mit Anteilen. Zum Beispiel:

| Sprachraum | Vor allem in | Auch in |
|---|---|---|
| Deutsch | beiden deutschen Staaten, Österreich, Schweiz | Südtirol, Elsass, Siebenbürgen |
| Polnisch, Tschechisch, Slowakisch | Polen, Tschechoslowakei | Österreich, Sowjetunion |
| Russisch, Ukrainisch, Weißrussisch | Sowjetunion | Polen, Tschechoslowakei |
| Serbokroatisch, Slowenisch, Mazedonisch, Bulgarisch | Jugoslawien, Bulgarien | Triest, Kärnten, Griechenland |
| Ungarisch | Ungarn | Rumänien, Tschechoslowakei, Jugoslawien |
| Nordische Sprachen | Schweden, Dänemark, Norwegen, Island | Finnland |
| Französisch | Frankreich | Belgien, Schweiz, Kanada, Kolonien |
| Spanisch und Portugiesisch | Spanien, Portugal, Lateinamerika | Süden der USA |
| Englisch | Großbritannien, Irland, USA, Kanada, Australien, Neuseeland | Südafrika, Kolonien |
| Türkisch und Turksprachen | Türkei, Zentralasien | Bulgarien, Zypern, Iran |
| Kurdisch | kein eigener Staat | Türkei, Iran, Irak, Syrien |
| Arabisch | Nordafrika, Naher Osten | Israel, Iran |
| Hindi, Bengali, Urdu, Tamil und weitere | Indien, Pakistan | Ceylon, Burma, Malaya, Ostafrika |
| Chinesische Sprachen | China, Taiwan | Malaya, Singapur, Indonesien, Thailand |
| Koreanisch | beiden koreanischen Staaten | Japan, China |
| Swahili, Bantusprachen, westafrikanische Sprachen | Kolonien in Afrika | über fast alle Kolonialgrenzen hinweg |
| Quechua und Aymara | kein eigener Staat | Peru, Bolivien, Ecuador |

Die vollständige Liste gehört in `src/werte`.

**Werte statt Klischees:** Beschrieben wird jede Region nur über vier Werte von 0 bis 100: Tradition oder Wandel, Gemeinschaft oder Eigenständigkeit, Offenheit oder Abgrenzung, Religiosität. Sie gehören der Region, nicht einem Volk, und niemand bekommt dadurch pauschale Boni oder Mali. Sie ändern sich um höchstens 2 Punkte im Jahr, durch Schulen, Medien, Wohlstand, Krieg und Zuzug.

| Was geschieht | Folge |
|---|---|
| Gesetz passt zu den Werten einer Region | Stimmung dort + 3 |
| Gesetz widerspricht ihnen um mehr als 40 Punkte | Stimmung dort − 5 |
| Eigene Sprache in Schule und Amt | Stimmung der Minderheit + 6, Patrioten − 2 |
| Sprache verboten | Stimmung der Minderheit − 12, Beziehung zu verwandten Staaten − 10, Wunsch nach Abspaltung |

- **Verwandte im Ausland** schaffen Nähe: Beziehung + 5. Sie sind aber auch ein Anspruch: Wer eine Minderheit schlecht behandelt, gibt dem Nachbarn einen Grund, sich einzumischen
- **Kultureller Einfluss** durch Radio, Film, Musik, Universitäten und Sport wirkt in Regionen mit ähnlicher Sprache oder ähnlichen Werten stärker. Er hebt dort dein Ansehen, langsam und dauerhaft

Werte und Minderheiten wirken ab Etappe 6 als Teil der Stimmung je Region. Umgang mit Minderheiten, Föderationen und kultureller Einfluss kommen mit Etappe 10 (`PLAN.md`, Abschnitt 5.13).

## 14. Flüchtlinge und Grenzen (Etappe 6)

Hier steht, wie Wellen über die Karte ziehen. Was du zu Hause entscheidest und wie Grenzanlagen wirken, steht in `POLITIK.md`, Abschnitt 10.

| Ursache | Wie viele gehen, im Monat |
|---|---|
| Umkämpfte Region | 1 % der Einwohner |
| Beschuss, Hunger oder Katastrophe | 3 % |
| Verfolgung einer Gruppe | 2 % dieser Gruppe |
| Tiefe Armut neben einem reichen Land | 0,1 % |

- **Weg:** Sie ziehen eine Region im Monat weiter, entlang von Straßen, Küsten und offenen Grenzen, zum nächsten sicheren Land mit Verwandten, gleicher Sprache oder Arbeit. Du siehst Richtung und Größe auf der Karte und hast deshalb mindestens einen Monat, um zu antworten
- **Niemand verschwindet:** Wer geht, fehlt in der Heimat als Arbeitskraft und zählt im Lager oder am Ziel weiter
- **Rückkehr:** Endet die Ursache, geht jedes Jahr ein Fünftel derer zurück, die noch nicht eingegliedert sind
- **Bots antworten** nach denselben Möglichkeiten wie du, je nach Charakter, Wohnraum und Stimmung. Manche schicken Flüchtlinge gezielt weiter oder verlangen Geld dafür, sie aufzuhalten
- **Mauern sind Weltpolitik:** Baut ein Staat eine Mauer durch ein geteiltes Land, steigt die Spannung dort um 10. Fällt sie, sinkt die Spannung zwischen den Blöcken um 30, und Nachbarn mit schlechter Stimmung geraten in Bewegung
- **Unruhen springen über:** Aufstände stecken auch Nachbarländer an (`POLITIK.md`, Abschnitt 5)

## 15. Wetter, Umwelt und Unglücke

Wenn nichts anderes dabeisteht, kommt dieser Abschnitt mit Etappe 7.

### Wetter mit Folgen

Jede Region hat ein Klima, daraus entsteht je Jahreszeit das Wetter. Du siehst es auf der Karte, bevor es wirkt. Den Winter spürt dein Volk schon in V1 (`REGELN.md`, Abschnitt 6). Was das Wetter für Armeen bedeutet, steht in `MILITAER.md`, Abschnitt 15.

| Wetter | Wo und wann | Folge | Ab Etappe |
|---|---|---|---|
| Regen | Frühling und Herbst, Regenzeit in den Tropen | Feldwege werden zu Schlamm und kosten doppelt so viel Fracht, Straße und Bahn nicht | 5 |
| Sturm | Küsten, Herbst und Winter | Häfen einen Monat zu, Schiffe warten. Umgestürzte Bäume bringen einmalig Holz | 5 |
| Winter in kalten Ländern | jedes Jahr, selten sehr streng | Nördliche Häfen und Flüsse frieren zu, Eisbrecher halten sie offen. Ein strenger Winter braucht die Hälfte mehr Kohle | 5 |
| Trockenheit | Sommer | Flüsse tragen halb so viele Schiffe, Wasserkraft − 25 % | 7 |
| Hochwasser | an Flüssen nach 2 nassen Monaten | Betriebe am Ufer stehen einen Monat still. Deiche verhindern es | 7 |

**Ernte (7):** Sie kommt im Herbst. Regen zur richtigen Zeit bringt ein gutes Jahr mit + 10 %, ein trockenes ein schlechtes mit − 20 %. Zwei Monate vorher ist es absehbar, dann ist noch Zeit für Vorräte. Kommt es ganz schlimm, wird daraus eine Katastrophe (siehe unten).

### Verschmutzung

Jede Region hat einen Wert von 0 bis 100. Kohlekraftwerke und Schwerindustrie erhöhen ihn um 0,5 bis 1 im Monat, von allein sinkt er um 0,3.

| Verschmutzung | Folge |
|---|---|
| unter 30 | niemand spricht darüber |
| ab 30 | Stimmung − 2, Fische und Trinkwasser leiden |
| ab 60 | Smog: Stimmung − 6, Ernte − 10 %, mehr Kranke |

- **Flüsse und Wind tragen weiter:** Ein Drittel kommt in der Region flussabwärts an, auch jenseits der Grenze. Der Nachbar beschwert sich und verlangt Ausgleich
- **Gegenmittel:** Filter halbieren den Ausstoß und kosten 5 % Leistung, dazu Kläranlagen, Wasserkraft und Atomkraft. Wind und Sonne folgen ab 1990
- **Zeitgeist:** In den 1950ern gilt Rauch als Zeichen von Arbeit, die Folgen für die Stimmung zählen halb. Ab den 1970ern zählen sie voll, Umweltgruppen entstehen, und Gesetze zum Umweltschutz werden möglich

### Atomunfall

Ein Unfall kommt nur, wo Werke alt, überlastet oder schlecht gewartet sind. Vorzeichen und Auswege stehen in `POLITIK.md`, Abschnitt 12.

- Die Region des Werks ist 60 Monate lang gesperrt, ihre Menschen brauchen ein neues Zuhause
- Der Wind trägt die Folgen in ein bis drei Nachbarregionen, auch über Grenzen: Ernte dort − 50 % für 12 Monate
- Offen informieren und warnen halbiert den Schaden bei anderen und bringt Hilfe. Vertuschen verdoppelt den Ärger, sobald Messgeräte im Ausland anschlagen, und das dauert höchstens einen Monat

### Unglücke in Gruben und Werken (Etappe 6)

Sie treffen nur Zechen, Minen und Werke, in denen an Sicherheit gespart wurde: 12 Monate voll ausgelastet, und niemand hat hingesehen. Lange Arbeitszeiten verdoppeln die Gefahr. Vorher warnt die Gewerkschaft. Hörst du zu, kostet es 3 Monate lang 10 % Leistung in diesem Betrieb, und die Gefahr ist gebannt.

Geschieht es doch, steht der Betrieb 6 Monate still, und die Stimmung im Bezirk sinkt um 5. Dann zählt deine Antwort:

| Antwort | Sofort | Später |
|---|---|---|
| Retten und hinfahren | 40 Geld, Stimmung + 4 im Bezirk | Gewerkschaft und Presse nehmen dir den Schrecken ab, nicht die Schuld |
| Untersuchen lassen | nichts | Nach 3 Monaten steht fest, wer gespart hat, auch wenn du es warst. Glaubwürdig |
| Dem Betreiber die Schuld geben | Arbeiter + 2, Unternehmer − 4 | Stimmt es nicht, wird es ein Skandal |
| Herunterspielen | nichts | Spur 25, dazu ein möglicher Funke für Streiks (`POLITIK.md`, Abschnitt 5) |

Ein Gesetz mit strengeren Regeln für Betriebe halbiert die Gefahr dauerhaft und kostet 3 % Leistung in der Industrie.

### Naturkatastrophen

Sie treffen nur Gegenden, zu denen sie passen. Wie schlimm es wird, hängt von der Vorsorge ab. Große Katastrophen treffen ein Land höchstens alle 24 Monate.

| Katastrophe | Wo | Vorzeichen | Folge | Vorsorge |
|---|---|---|---|---|
| Erdbeben | Türkei, Iran, Griechenland, Italien, Japan, Chile, Peru, Mexiko | leichte Beben | Trümmer, Obdachlose, Straßen zerstört | feste Bauweise, volle Lager |
| Flut | große Flüsse und flache Küsten, zum Beispiel Niederlande, Bengalen, China | ein Monat Regen | Ernte und Häuser verloren | Deiche, Stauseen |
| Dürre | Indien, Nordostafrika, Spanien, Australien | 3 trockene Monate | Ernte − 40 %, Wasserkraft halb | Speicher, Bewässerung |
| Seuche | Hunger, Trümmer, volle Lager | erste Kranke | weniger Arbeitskräfte, Reisen stocken | Krankenhäuser, Impfungen |

Die Hilfe entscheidet über Stimmung und Ruf: Schnelle Hilfe hebt die Stimmung der Region um 5, ausbleibende senkt sie um 10. Andere Staaten bieten Hilfe an, oft mit Bedingungen. Annehmen, verhandeln oder ablehnen ist eine politische Entscheidung. Wer anderen hilft, gewinnt Vertrauen (`POLITIK.md`, Abschnitt 7).

### Klimawandel (Etappe 13)

Was alle Staaten über Jahrzehnte ausstoßen, zählt zusammen. Ab den 1990er Jahren macht dieser Weltwert Dürren und Fluten häufiger. Wer früh auf Wind und Sonne setzt (Abschnitt 7), senkt ihn. Auf Konferenzen streiten Staaten, wer verzichtet und wer zahlt. Ob das gelingt, hängt an denselben Interessen wie jeder andere Vertrag.

## 16. Gebiet und Einfluss ohne Krieg

### Kaufen, tauschen, pachten (Etappe 5)

| Weg | Preis | Gut zu wissen |
|---|---|---|
| Kaufen | Startwert: 15 Jahreserträge der Region | Bots verkaufen nur bei Geldnot oder wenn eine Region mehr kostet, als sie bringt |
| Tauschen | Region gegen Region, dazu ein Ausgleich | beendet manchen alten Streit, Spannung − 30 |
| Pachten | jährlich ein Zehntel des Kaufpreises, 10 bis 99 Jahre | Der Pächter verwaltet und verdient, danach fällt das Gebiet zurück. Wer es behält, bricht einen Vertrag |

- Verhandelt wird am Verhandlungstisch. In der Demokratie muss das Parlament zustimmen oder eine Volksabstimmung
- **Die Menschen dort haben eine Meinung:** Der neue Besitzer beginnt mit 60 % Kontrolle. Unter 40 Zustimmung vor Ort entsteht Widerstand (`MILITAER.md`, Abschnitt 12)
- Mit den Bewohnern übernimmst du auch ihre Schulden, Rechte und Verträge

### Kolonien (Etappe 5)

Wer Kolonien hat, wählt für jede eine Linie:

| Linie | Ertrag | Vor Ort | In der Welt |
|---|---|---|---|
| Direkt verwalten | voll | Wunsch nach Unabhängigkeit + 1 im Monat | ehemalige Kolonien und Blockfreie kritisieren dich |
| Selbstverwaltung | 70 % | + 0,3 im Monat, Schulen und Verwaltung wachsen mit | neutral |
| Freigeben mit Vertrag | keiner, dafür Handelsvertrag | Beziehung beginnt bei + 40, guter Start | Ansehen + 5 |
| Mit Gewalt festhalten | sinkt, Truppen kosten mehr | + 3 im Monat, Guerilla (`MILITAER.md`, Abschnitt 13) | Urteil + 1 im Monat |

Der Wunsch nach Unabhängigkeit läuft von 0 bis 100. Ab 40 gibt es Proteste, ab 60 eine Bewegung, ab 80 Verhandlung oder Kampf. Jede Kolonie, die frei wird, erhöht ihn bei ihren Nachbarn um 5. So kann eine Welle entstehen, ohne dass ein Datum sie auslöst. Wer rechtzeitig Schulen und Verwaltung aufbaut, bekommt einen stabilen Partner statt eines zerfallenden Nachbarn.

### Schiedsgericht (Etappe 5)

Einen Grenzstreit können beide Seiten vor das Schiedsgericht des Weltrats bringen, wenn beide zustimmen. Nach 6 Monaten fällt der Spruch. Es zählt:

| Was zählt | Gewicht |
|---|---|
| Was die Bewohner wollen | 40 % |
| Wer das Gebiet bisher verwaltet und versorgt hat | 30 % |
| Alte Verträge und Karten | 30 % |

- Das Ergebnis ist Zuspruch, Teilung oder gemeinsame Verwaltung. Du siehst vorher eine Schätzung mit Gründen
- Halten sich beide daran, sinkt die Spannung um 30. Was Einhalten und Missachten an Vertrauen bringt, steht in `POLITIK.md`, Abschnitt 7
- Bots gehen vor Gericht, wenn ihre Aussichten gut sind oder ein Krieg zu teuer wäre. Kleine Staaten nutzen es am liebsten

### Land gewinnen, Wasser lenken (Etappe 9)

Alle drei sind Großprojekte (`PLAN.md`, Abschnitt 5.12).

| Vorhaben | Wo | Kosten und Dauer | Bringt | Der Haken |
|---|---|---|---|---|
| Land am Meer gewinnen | flache Küsten, zum Beispiel Niederlande, Nordsee, Japan | 400 Geld, 100 Stein, 40 Monate | Ernte der Region + 15 % und Platz für neue Höfe | Deiche kosten 2 Geld im Monat. Wer spart, bekommt das Meer zurück |
| Wüste bewässern | trockene Regionen mit Fluss oder Brunnen, zum Beispiel Ägypten, Israel, Zentralasien, Australien | 350 Geld, 40 Stahl, 40 Monate | Ernte + 30 % | Nach 10 Jahren versalzt der Boden, Ernte − 3 % im Jahr, bis du für 60 Geld entwässerst |
| Fluss umleiten | große Flüsse | 900 Geld, 100 Stein, 60 Stahl, 60 Monate | Wasser und Strom, wo du sie brauchst | Unten fehlt das Wasser: Ernte und Schifffahrt dort − 20 %. Austrocknende Seen vergisst niemand |

**Wasserstreit:** Wer am Oberlauf bewässert, staut oder umleitet, nimmt dem Nachbarn flussabwärts etwas weg. Ohne Absprache steigt die Spannung um 20, und er hat einen anerkannten Grund für Sanktionen. Ein Wasservertrag teilt den Fluss nach Anteilen, das Schiedsgericht entscheidet, wenn ihr euch nicht einigt.

### Seegrenzen und Fischereikriege (Etappe 5)

1950 gehören einem Küstenstaat meist nur 3 Seemeilen vor der Küste. Jeder darf mehr beanspruchen:

| Seegrenze | Bringt | Kostet |
|---|---|---|
| 3 Seemeilen | Alltag | fremde Flotten fischen vor deiner Tür |
| 12 Seemeilen | Nahrung in Küstenregionen + 5 % | Beziehung zu Staaten, die dort fischen, − 8 |
| 50 Seemeilen | + 10 % | − 15, erste Zwischenfälle |
| 200 Seemeilen | + 15 %, ab Etappe 9 auch Öl und Gas unter dem Meer | − 20, fast jeder Seefahrerstaat widerspricht |

- **Der Streit wächst in Stufen:** Protest, Fischer unter Begleitschutz, gekappte Netze, gerammte Schiffe. Jede Stufe hebt die Spannung um 8 und trifft vor allem die Stimmung an der Küste. Ein echter Krieg lohnt sich um Fisch nie, das wissen auch die Bots
- Kleine Staaten haben hier gute Karten: Ein Stützpunkt oder ein Bündnis, das sie verlassen könnten, wiegt mehr als eine Flotte. Island gegen Großbritannien ist der naheliegende Fall
- **Lösungen:** Fangmengen teilen, Lizenzen verkaufen oder das Schiedsgericht
- **Überfischung:** Fischen zu viele zu viel, sinkt der Fang für alle nach 10 Jahren um die Hälfte. Dann hilft nur ein gemeinsamer Vertrag

### Entwicklungshilfe (Etappe 5)

Hilfe an ärmere Staaten kauft Einfluss, langsam und ohne Soldaten.

| Hilfe | Kosten | Wirkung |
|---|---|---|
| Geld | ab 5 Geld im Monat | Beziehung + 0,5 im Monat. In Staaten mit korrupter Verwaltung versickert ein Drittel |
| Nahrung | aus deinem Lager | Beziehung + 10 in einer Hungersnot, drückt aber auf Dauer die Preise der Bauern dort |
| Fachleute und Schulen | 8 Geld im Monat | wirkt nach 24 Monaten doppelt so stark und bleibt, wenn du aufhörst |
| Straße, Bahn oder Kraftwerk bauen | wie bei dir | Der Staat steigt schneller auf und kauft bei dir ein |

- **Was du dafür bekommst:** nach 24 Monaten Hilfe eine offene Tür für Handel und Rohstoffe und oft die Stimme im Weltrat. Garantiert ist nichts: Wer Bedingungen stellt, bekommt mehr und wird weniger gemocht
- **Wettlauf der Blöcke:** Umworbene Staaten vergleichen Angebote und spielen die Geber gegeneinander aus. Du kannst auf beiden Seiten dieses Tisches sitzen
- **Abbrechen** kostet mehr, als nie begonnen zu haben: Beziehung − 15
- **Zu Hause** fragt das Volk nach dem Sinn. Liegt die Zustimmung unter 45, kostet jedes laufende Programm 1 Punkt

### Arktis und Antarktis (Etappe 9)

Zwei leere Enden der Welt, die mit der Technik wertvoll werden.

| | Antarktis | Arktis |
|---|---|---|
| Wer 1950 Ansprüche hat | Argentinien, Chile, Großbritannien, Frankreich, Norwegen, Australien, Neuseeland. Die ersten drei streiten um dasselbe Stück | die Anrainer Sowjetunion, USA, Kanada, Dänemark mit Grönland und Norwegen |
| Was dort lockt | Forschung, Ansehen, Walfang, später Rohstoffe | kurzer Weg für Bomber und U-Boote, Frühwarnung, später Öl und Gas |

- **Station bauen:** 80 Geld, 12 Monate, 4 Geld im Monat. Sie bringt Ansehen + 3 und macht einen Anspruch glaubhaft. Höchstens drei je Staat
- **Rohstoffe** sind anfangs nur eine Vermutung. Ein Geologe braucht dort 24 Monate, fördern lässt sich erst mit der Technik der 1980er
- **Aufteilen oder teilen:** Ansprüche anerkennen lassen, mit Stationen Tatsachen schaffen oder einen Vertrag aushandeln, der nur Forschung erlaubt. Der Vertrag bringt allen Beteiligten 5 Ansehen und senkt die Spannung zwischen den Blöcken um 5
- Wer nach einem solchen Vertrag heimlich bohrt oder Truppen schickt, bricht ihn vor den Augen aller

### Abrüstung und Atomtests (Etappe 9)

Beides verändert die Spannung zwischen den Blöcken und steht in `MILITAER.md`, Abschnitt 10.

## 17. Die Zeit von 1990 bis 2060 (Etappe 13)

Aus `IDEEN-2026-12-29.md`, Kapitel 67. Jahreszahlen und Werte sind Startwerte. Alles hier gilt für dich und für Bots gleich.

### Drei neue Epochen

| Epoche | Lage | Neue Technik | Neue Krise | Neuer Weg zur Größe |
|---|---|---|---|---|
| 1990 bis 2009, Vernetzung | Offene Märkte, Fabriken wandern ab | Internet, Drohnen | Weltweite Finanzkrise | Drehkreuz des Welthandels |
| 2010 bis 2029, Plattformen | Große Netzkonzerne werden mächtiger als kleine Staaten | Soziale Medien, Drohnenschwärme | Falschmeldungen spalten das Land | Führende Digitalmacht |
| 2030 bis 2060, Umbruch | Maschinen übernehmen Arbeit, das Klima schlägt zurück | Künstliche Intelligenz, Robotik | Massenarbeitslosigkeit oder große Dürre | Land, das die Energiewende anführt |

- Die Lage ist eine Neigung, kein Drehbuch. Ein Epochenwechsel ändert, was möglich ist, und löst selbst nichts aus
- **2060 ist kein Ende.** Geplant ist vorerst nur bis dahin. Danach läuft der Kalender mit der Technik dieser Epoche weiter, und Krisen entstehen aus dem Zustand der Welt: überdehnte Reiche, aufsteigende kleine Staaten, knappe Rohstoffe. Weitere Epochen können später folgen
- Wann die neuen Wege zur Größe geschafft sind, steht in `PLAN.md`, Abschnitt 4, die Waffen dieser Zeit in `MILITAER.md`, Abschnitt 9

### 1990: Bilanz und Neuordnung

Am 1. Januar 1990 zeigt ein Rückblick im Zeitraffer, wie sich die Welt seit 1950 verändert hat. Das Datum zieht nur Bilanz. Die neue Ordnung folgt aus deiner Partie und kann auch früher oder später kommen:

| Zustand der Welt | Was daraus wird |
|---|---|
| Ein Block ist erschöpft: Seine Führungsmacht erfüllt 24 Monate lang zwei von drei Zeichen, nämlich Bankrott, Stimmung unter 35, verlorener Krieg (Vorschlag) | Er zerfällt. Jedes Mitglied entscheidet neu, ob es bleibt, geht oder die Seite wechselt. Teile der Führungsmacht können eigene Staaten werden (Abschnitt 11) |
| Beide Blöcke haben durchgehalten | Der Kalte Krieg geht weiter, mit neuer Technik |
| Einer beherrscht die Welt | Seine Probleme kommen von innen (`PLAN.md`, Abschnitt 4, „Wer oben ist, hat neue Probleme“) |

**Aufsteiger:** Mittelgroße und kleine Staaten, die lange in Bildung und Industrie investiert haben, fordern die alten Mächte heraus. Sie steigen mit denselben Regeln auf wie du.

### Krisen der neuen Zeit

Auch hier hat jede Krise eine Ursache, Vorzeichen und mehrere Auswege (Schwellen sind Vorschläge):

| Krise | Kommt nur, wenn | Vorzeichen | Deine Antworten |
|---|---|---|---|
| Weltweite Finanzkrise, ab 1990 | In drei großen Volkswirtschaften steigen Kurse und Schulden 24 Monate lang schneller als die Wirtschaft | Die Wirtschaftszeitung warnt, Banken geben einander keinen Kredit mehr | eigene Banken stützen, abwickeln oder abwarten. Bei anderen helfen oder günstig einkaufen |
| Falschmeldungen spalten das Land, ab 2010 | Das Vertrauen in die Medien liegt unter 40, und zwei Volksgruppen liegen 30 Punkte auseinander | Gerüchte laufen schneller als Berichte, Familien streiten in Leserbriefen | richtigstellen und Schulen stärken, das Netz beaufsichtigen oder selbst mitmischen |
| Massenarbeitslosigkeit, ab 2030 | Maschinen ersetzen 12 Monate lang mehr Stellen, als neue entstehen | Werke kündigen den Umbau an | umschulen, bremsen oder ein Grundeinkommen einführen (`STAAT.md`, Abschnitt 8) |
| Große Dürre, ab 2030 | Der weltweite Ausstoß ist hoch (Abschnitt 15), dazu 3 trockene Monate. Anders als die einzelne Dürre aus Abschnitt 15 trifft sie mehrere Länder zugleich | Flüsse sinken, Preise für Nahrung steigen | Vorräte, Bewässerung, Wasser mit Nachbarn teilen oder darum streiten |

**Die Finanzkrise springt über:** Ein Bankrott oder Börsencrash trifft auch Handelspartner und Geldgeber, je enger der Handel, desto stärker. Du siehst vorher, wer an wem hängt. Ob du hilfst, abwartest oder günstig einkaufst, wird dir gedankt oder nachgetragen.

### Was sich im Spiel ändert

- **Alles geht schneller:** Nachrichten, Proteste und Kurse reagieren in Tagen. Auf der Karte und in den Meldungen siehst du das Tag für Tag, gerechnet wird weiter im Monat. Fristen und Wartezeiten zwischen zwei Stufen halbieren sich, aber nie unter einen Monat, damit jede Stufe angekündigt bleibt. Öfter gefragt wirst du dadurch nicht (Vorschlag)
- **Skandale** lassen sich kaum noch verbergen: Ab 2010 findet die Presse Spuren schon bei der halben Schwelle, wenn das Netz offen ist (Vorschlag)
- **Macht ohne Panzer:** Wer ein Drittel des Weltangebots an Chips oder seltenen Metallen liefert, die größten Netze und damit die Daten hat oder einen Handelsweg hält, kann Forderungen stellen, so wie vorher schon bei der Energie (Abschnitt 7). Es gelten die Mittel aus Abschnitt 6. Chips und seltene Metalle kommen dafür als zwei Waren auf dem Weltmarkt dazu, auf der Heimatkarte bleibt es bei elf (Vorschlag)
- **Konzernchefs** verhandeln auf Augenhöhe. Sie sind die Gesichter der Konzerne aus Abschnitt 12 und zählen in deren Obergrenze mit. Du kannst sie fördern, besteuern, zerschlagen oder dich von ihnen abhängig machen
- **Seltene Figuren:** Der Apparatebauer und die Raketengräfin (Abschnitt 9) passen in diese Zeit. Sind sie in deiner Partie schon aufgetreten, führen Erben mit eigenem Charakter ihre Firmen weiter. Weiter gilt: höchstens zwei solche Figuren zugleich, nie dieselbe zweimal
- **Grundsatzfragen** zu Industrie, Netz und Automatisierung stehen in `STAAT.md`, Abschnitt 8

### Die Vergangenheit holt dich ein

| Was du früher getan hast | Was jetzt daraus wird |
|---|---|
| Kohle und Stahl nie umgebaut | Ab 1990 sinkt der Ertrag solcher Regionen um 2 % im Jahr. Nach 10 Jahren ohne Umbau fällt die Region um eine Stufe (Vorschlag) |
| Babyboom der 1950er | belastet ab etwa 2010 die Renten (`STAAT.md`, Abschnitt 8) |
| Vertriebene und frühere Feinde | erinnern sich über Generationen: Ein Wechsel an der Spitze halbiert eine alte Kränkung, löscht sie aber nicht (Vorschlag) |
| Früh in Schulen, Forschung und saubere Energie investiert | neue Technik kommt eher, der Strom ist billiger, Umschulen geht schneller |

### Generationen

- Du spielst mit Nachfolgern weiter (`POLITIK.md`, Abschnitt 9). Auch anderswo übernehmen Kinder alter Rivalen und Freunde die Macht. Sie erben die Hälfte der persönlichen Beziehung (Vorschlag)
- Jede Generation hat eigene Wünsche. Alle 20 Jahre ordnen die Volksgruppen neu, was ihnen am wichtigsten ist, und du siehst es zwei Jahre vorher kommen. Was 1960 Wahlen gewonnen hat, wirkt 2020 altmodisch (Vorschlag)

### Epochenziel

Zu Beginn jeder Epoche wählst du eines von drei Zielen, die zu deiner Lage passen. Passt der neue Weg zur Größe zu dir, gehört er dazu. Ein erreichtes Ziel zählt als Meilenstein, ein verfehltes kostet nichts (Vorschlag).

### Direkt 1990 oder 2020 beginnen

Wer will, startet in einer vorbereiteten Welt. 2020 liegt mitten in der zweiten neuen Epoche, das Epochenziel gilt dann für die Jahre, die bis 2030 bleiben (Vorschlag). Woher diese Welt kommt, ist noch offen (`ERWEITERUNGEN.md`, „Einzelheiten, die noch offen sind“).

**Erster Testfall:** die Epoche 1990 bis 2009 mit Internet, einer Finanzkrise und dem Ziel „Drehkreuz des Welthandels“.

## 18. Reihenfolge beim Bauen

Ein System kommt erst, wenn seine Grundlage steht und es Spaß bringt. Was in einer Testpartie nur Arbeit macht, wird vereinfacht oder gestrichen.

- **Etappe 3:** Europakarte, acht Staaten mit Zielen und Gründen, einfacher Weltmarkt, einfacher Staatseditor
- **V1:** Heimatkarte von ganz Westdeutschland, elf Waren mit Ketten für Brot, Konserven und Kohle, namenloser Weltmarkt, Arbeitswege, Lebensstandard, Winter, sichtbarer Verkehr. Mit V1.24 drei Voreinstellungen
- **Etappe 4:** Spannungen der acht Staaten, Pläne in mehreren Schritten, geplante Kriege der Bots
- **Etappe 5:** alle 80 Staaten mit Führung, Freundschaften und Feindschaften zwischen Staatschefs, Charakter und gestaffeltem Denken, Szenarien, Schwierigkeit mit acht Reglern, Schaltern und freiem Modus, Bündnisse, Weltrat, Handelswege, Engstellen, Pipelines, Verträge und Sanktionen, Konvois, Kolonien, Gebietskauf, Schiedsgericht, Seegrenzen und Fischerei, Entwicklungshilfe, Regen, Sturm und Winter mit Folgen, voller Staatseditor, erste nichtstaatliche Akteure mit Söldnergruppen, Bots, die sich anpassen, seltene Figuren
- **Etappe 6:** Flüchtlinge und Grenzen, Hilfsorganisationen, Unglücke in Gruben und Werken, Werte und Minderheiten als Teil der Stimmung
- **Etappe 7:** Zölle, Handelskrieg und Währungskrieg, Schmuggel, Öl-Kartell, Ernte, Trockenheit und Hochwasser, Umwelt und Naturkatastrophen, wachsende Städte und Slums
- **Etappe 8:** Exilregierungen und Bewegungen gestürzter Anführer
- **Etappe 9:** Atomkraft als Großprojekt, Atomunfälle, Land gewinnen und Wasser lenken, Arktis und Antarktis
- **Etappe 10:** neue Staaten auf allen Wegen, Zerfall und Bürgerkrieg, Föderationen, kultureller Einfluss
- **Etappe 12:** Modding
- **Etappe 13:** die drei Epochen von 1990 bis 2060, zuerst 1990 bis 2009 mit Internet, Wind und Sonne, Finanzkrise und neuer Ordnung, dann Klimawandel, soziale Medien und zuletzt der Umbruch ab 2030

### Was Tests prüfen

- In Hunderten Partien ohne Bild geht kein Staat ohne Ursache pleite, gewinnt nicht immer derselbe, und nie geschieht lange gar nichts
- Kein Bot beginnt einen Krieg ohne Grund, der im Dossier steht, und ohne 6 Monate Vorbereitung
- Bots bekommen auf keiner Stufe der Schwierigkeit Waren, Truppen oder Wissen geschenkt
- „Unruhige Zeiten“ bringt mehr Konflikte als „Entspannt“, aber keinen einzigen ohne Grund im Dossier
- Kein Epochenwechsel löst von selbst eine Krise aus, und eine Partie läuft auch nach 2060 ohne Fehler weiter
- Eine gesperrte Engstelle lenkt den Handel um und hebt Preise, ohne dass Waren verloren gehen
- Flüchtlinge bleiben als Einwohner gezählt, bis sie am Ziel oder zurück sind
