# Ideenstand: Was ist gebaut, was kommt, was fehlt?

Stand 30.12.2026, verglichen mit Commit `eb828a8`. Die Zeilen zum Gefecht um Wien, zum Feldzug 1954, zum Kabinett, zur Musik, zur zweiten Amtszeit und zum Krieg in der gewöhnlichen Partie sind danach am fertigen Spiel nachgezogen. Grundlage ist `IDEEN-2026-12-29.md`, Kapitel 0 bis 67. Jeder Spiegelstrich und jede Tabellenzeile dort zählt als ein Punkt, das sind 910. Kapitel 16 besteht nur aus Fließtext und zählt deshalb nicht mit.

## Übersicht

| Stand | Punkte | Anteil | Heißt |
|---|---|---|---|
| **Gebaut** | 151 | 17 % | im Spiel und mit Datei oder Test belegt, davon 12 mit Abweichung vom Wortlaut |
| **Geplant** | 742 | 82 % | hat einen Platz in `PLAN.md`, siehe nächste Tabelle |
| **Fehlt** | 5 | 1 % | nicht im Spiel und beim Abgleich auch nicht im Plan, seitdem als neues Paket eingetragen |
| **Überholt** | 12 | 1 % | durch eine spätere Entscheidung ersetzt |

Geplant teilt sich auf:

| Teil | Punkte | Heißt |
|---|---|---|
| Teils gebaut | 129 | ein Stück ist schon im Spiel, der Rest hat ein Paket |
| Noch nicht begonnen | 613 | davon 95 nur mit einer Etappe und noch ohne eigene Paketnummer |

**Was fehlt, auf einen Blick:** Start als Diktator (Kapitel 3), Steueroasen (59), Geheimbünde (60), eigene Fahrzeuge (62) und die Militärakademie (62). Für jede steht unten ein Paket, es ist auch in `PLAN.md` eingetragen.

**Außerdem fehlt im Plan:** Krieg in der Westdeutschland-Partie. Die Ideensammlung nennt ihn nicht als eigenen Punkt, der Auftraggeber hat ihn nach seiner ersten Partie vermisst. Dafür gibt es Paket V1.27, und es ist gebaut: Nach der ersten Wahl kann aus einem Streit um den Wald ein Krieg werden, und man kann ihn vermeiden. „Feldzug 1954“ aus dem Startmenü bleibt als Abkürzung.

## So liest du die Tabellen

Eine Zeile fasst gleichartige Punkte zusammen, die Zahl in Klammern sagt, wie viele. Nummern wie 4.6 sind Pakete aus `PLAN.md`, Abschnitt 10. Die Zahl vor dem Punkt ist die Etappe:

| Etappe | Thema | Etappe | Thema |
|---|---|---|---|
| V1, N | Westdeutschland 1950 und kleine Nachträge | 7 | Geld und Wirtschaft |
| 4 | Krieg und Stadtschlachten | 8 | Geheimdienst, Untergrund, Rückkehr |
| 5a | Ganze Welt, Diplomatie | 9 | Technik, Mond, Atomkrise |
| 5b | Meere, Kolonien, Söldner | 10 | Kulturen, Föderationen, Bürgerkrieg |
| 6a | Minister, Protest, Skandale | 11, 12 | Große Städte, Feinschliff |
| 6b | Staatsform, Grenzen, Anführer als Mensch | 13 | Zeit nach 1990 |

## Stand je Kapitel

### 0. Leitlinie: Spielspaß zuerst

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Alle 1 bis 3 Minuten eine echte Wahl | überholt | Der Auftraggeber fand das nach seiner ersten Partie zu viel. Neu in Kabinett und Ruhe: höchstens 5 Akten in 30 Monaten, dazu ein Regler Wenig, Normal, Viel |
| Keine Fleißarbeit, Routine an Minister abgeben | teils gebaut | Drei Ämter in Westdeutschland, `src/logik/kabinett.ts`, `REGELN.md`, Abschnitt 24, voll in 6a.3 |
| Mit der Macht wachsen auch neue Probleme von innen | geplant | Etappe 10 |
| Überraschungen haben immer einen Grund | gebaut | `src/logik/ereignisse.ts`, `tests/ohnewuerfel.test.ts` |
| Geschichten entstehen aus Figuren mit Gedächtnis | gebaut | sechs Figuren in `src/werte/figuren.ts`, `tests/geschichten.test.ts` |
| Jede Wahl hat Gewicht, keine Antwort ist nur gut | gebaut | `tests/geschichten.test.ts` prüft den Haken jeder Antwort |
| Immer ein nächstes Ziel | teils gebaut | Landesziele und Rang gebaut (`ziele.ts`, `rang.ts`), Weltrangliste 5a.11 |
| Im Zweifel streichen | gebaut | Arbeitsregel in `PLAN.md`, Abschnitt 0 |

### 1. Echte Karte, erfundene Politiker

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Erfundene Welt entfällt, Personen und Parteien sind erfunden (2) | gebaut | Karten von Westdeutschland und Europa, Test auf echte Namen in `tests/geschichten.test.ts` |
| Echte Weltkarte mit Grenzen von 1950 | teils gebaut | Westdeutschland und acht Staaten Europas gebaut, Welt 5a.1 und 5a.8 |
| Rund 80 Staaten handeln selbst, große denken öfter als kleine (3) | geplant | 5a.1, 5a.2 |
| Testlauf mit acht Staaten in Europa | gebaut | `staaten.ts`, `europa.ts`, `tests/bots.test.ts` |
| Monatswechsel bleibt auch mit 80 Staaten schnell | geplant | 5a.2 |

### 2. Akteure, die kein Staat sind

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Konzerne investieren, bestechen und drohen | geplant | 5b.7, 7.6 |
| Rebellen und Untergrund | geplant | 5b.6, 8.7 |
| Weltrat, Militärpakte, Öl-Kartell, Weltbank | geplant | 5a.7, 5b.7, 7.7 |
| Geheimdienste mit eigenem Kopf | geplant | 8.2 |
| Medien und Gewerkschaften | teils gebaut | Zeitungen und Streik gebaut, Skandale 6a.7, Gewerkschaften 6a.9 |
| Kirchen und Bewegungen | geplant | 6a.9 |

### 3. Start im fertigen Land

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Bestehendes Land mit Trümmern übernehmen und wieder aufbauen (2) | gebaut | `src/werte/szenarien.ts`, `tests/szenario.test.ts` |
| Beim Start wählen: gewählter Regierungschef oder eingesetzter Diktator | **fehlt** | Nur die Demokratie ist spielbar. Neues Paket 6b.13 |
| Jedes Land hat ein eigenes Startszenario | teils gebaut | Westdeutschland gebaut, übrige 5a.4 |
| Begründete Startprobleme wie Seuche oder Flüchtlinge | geplant | 5a.4 |

### 4. Endlosspiel und Epochen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kein festes Ende, keine feste Partiedauer, jederzeit speichern (2) | gebaut | `tests/schnittstelle.test.ts`, freies Weiterspielen in `ende.ts` |
| Siegwege sind nur Meilensteine mit Meldung | geplant | 5a.11 |
| Zeit läuft über 1990 hinaus, neue Epochen Stück für Stück (2) | geplant | 13.1 bis 13.5 |
| Nach der Weltherrschaft: Zerfall, Machtkampf, neue Gegner, Stillstand (5) | geplant | Etappe 10 |

### 5. Technik über die Zeit

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| 1950er: Panzer, erste Düsenjäger, erste Atombombe | geplant | 4.2, 5b.1, 5b.2, Etappe 9 |
| 1960er bis 1980er: Raketen, Satelliten, Raketenabwehr (2) | geplant | Etappe 9 |
| Ab 1990: Drohnen, Cyberangriffe, Tarnkappen | geplant | 13.1, 13.3 |

### 6. Krieg: Städte, Moral, Gefangene

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Städte einnehmen, belagern oder stürmen (2) | teils gebaut | Im Feldzug 1954 stürmen, Haus für Haus oder freier Abzug, belagern 4.7 |
| Große Städte als eigene Schlacht mit Vierteln (2) | teils gebaut | Wien ist aus dem Menü spielbar, Dreiwasser mitten im Feldzug, Hauptstädte bringt der zweite Teil von 4.6 |
| Kleine Orte fallen direkt auf der Karte | gebaut | Feldzug 1954, `REGELN.md`, Abschnitt 27 |
| Moral sinkt durch Verluste, Hunger und fehlenden Nachschub | teils gebaut | Durch Verluste und Einkesselung in beiden Kriegen, im Feldzug auch durch fehlenden Nachschub. Hunger 4.4 |
| Gegner gefangen nehmen, Gefangene behandeln und austauschen (2) | geplant | 4.8 |
| Stadtschlachten zuerst in 2D | überholt | Kapitel 47: Karte, Städte und Schlachten in einem 3D-Stil |

### 7. Grafik

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Einheitliche isometrische 2D-Ansicht, 3D nur für Schlachten (2) | überholt | Kapitel 47: drehbare 3D-Karte bleibt |
| Hauptstädte groß, detailliert und belebt | geplant | Etappe 11, Verkehr und Menschen gibt es schon klein |

### 8. Büro, Institutionen und Ämter

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Büro mit Telefon, Depeschen und Akten als Zentrale | teils gebaut | Büro gebaut (`src/oberflaeche/buero/`), Telefon und Besucher 6a.1 |
| Institutionen als Gebäude ausbauen, verlegen, bündeln oder verteilen (3) | geplant | 8.11 |
| Kleine Ämter im ganzen Land | geplant | 7.5 |
| Ausweichsitz mit Bunker, Folgen bei Verlust (2) | geplant | 8.12 |

### 9. Minister und Loyalität

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Minister nehmen Arbeit ab, Loyalität mit Gründen, Warnzeichen, Entlassen (7) | teils gebaut | Drei Ämter in Westdeutschland, `src/logik/kabinett.ts`, `REGELN.md`, Abschnitt 24, alle sechs Ämter 6a.2, 6a.12 |
| Verrat passt zum Amt, etwa Finanzminister verschiebt Geld | geplant | 6a.2, 6a.12 |

### 10. Befehlskette

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Du bist das Oberhaupt mit eigenen Leuten, die für dich handeln | teils gebaut | Beraterin (`berater.ts`), drei Minister (`kabinett.ts`), ein General im Gefecht und im Feldzug. Außenpolitik und Geheimdienst später |
| Kriegsminister und Generäle führen Kämpfe auch allein | teils gebaut | Der General führt das Gefecht um Wien und den Feldzug auf Wunsch allein (`logik/schlacht/general.ts`, `logik/feldzug/general.ts`), Kriegsminister 6a.3 |
| Geheimdienstchef steuert Agenten auf Befehl | geplant | 8.2 |
| Drei Ebenen: Ziel nennen, Plan freigeben, selbst führen. Dazu Berichte (5) | teils gebaut | Bei Ministern, im Gefecht um Wien und im Feldzug gebaut, für mehrere Fronten zugleich 4.9 |
| Befehle laufen über die Kette, Können und Treue bestimmen das Ergebnis (2) | geplant | 6a.2, 4.9 |
| Demokratie und Diktatur führen verschieden (3) | geplant | 6b.1, 6b.12, Grundlage in `STAAT.md` |

### 11. Geld und Haushalt

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Jährlicher Haushalt mit Streit um Budgets | geplant | 7.1 |
| Mehrere Steuern statt eines Reglers | teils gebaut | Drei Steuern gebaut (`steuern.ts`, `tests/haushalt.test.ts`), Zölle 7.1 |
| Schulden und Kredite mit Bedingungen | geplant | 5b.7, 7.2 |
| Geld drucken mit Inflation | geplant | 7.3 |
| Schattenwirtschaft und Korruption | geplant | 7.5 |
| Schwarze Kassen | geplant | 8.6 |
| Staatsbankrott mit harten Folgen, aber ohne Spielende | geplant | 7.4 |

### 12. Ziele, Meilensteine und Vermächtnis

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Mehrere Wege zur Größe | geplant | 5a.11, Etappen 9 und 10 |
| Eigene Ziele je Startland | teils gebaut | Landesziele für Westdeutschland gebaut (`ziele.ts`), übrige 5a.4 |
| Urteil der Geschichte nach jeder Amtszeit, etwa Befreier oder Reformer | gebaut | N4, `src/logik/urteil.ts`, `tests/urteil.test.ts`. Es steht mit seinen Gründen im Geschichtsbuch |
| Rangliste der Welt | teils gebaut | Rang unter acht Staaten gebaut (`rang.ts`), Welt 5a.11 |
| Mit einem Nachfolger weiterspielen | geplant | 6b.7, im Code noch nicht vorhanden |

### 13. Volk, Wahlen und Presse

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Volk aus acht Gruppen | teils gebaut | Drei Gruppen gebaut, übrige 6a.4 |
| Eigene Stimmung je Region | gebaut | `bezirke.ts`, Kartenebene mit Taste V, `tests/volk.test.ts` |
| Wahlkampf mit Reden, Versprechen, Besuchen und Geschenken | teils gebaut | Versprechen, Besuche und Umfrage gebaut (`wahl.ts`), eigene Reden und Geschenke 6a.8 |
| Wahlbetrug, der auffliegen kann | geplant | 6b.1 |
| Presse mit eigener Richtung | teils gebaut | Drei Blätter gebaut (`tests/presse.test.ts`), Journalisten umwerben oder zensieren 6a.7 |
| Propaganda über Radio, Fernsehen, Internet | geplant | 6a.7, 6b.1, 13.3 |
| Proteste in Stufen mit Vorwarnung | teils gebaut | Drohender Streik und Streik gebaut (`tests/volk.test.ts`), alle Stufen 6a.5 |
| Geheimpolizei und Angst | geplant | 6b.4 |

### 14. Diplomatie und Spionage

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Gipfeltreffen und Tauschgeschäfte aus allem (2) | geplant | 5a.6 |
| Erpressung mit belastendem Material | geplant | 8.3 |
| Geheime Verträge | geplant | 8.4 |
| Staaten merken sich Hilfe und Verrat | geplant | 4.15, 5a.3 |
| Agenten mit Aufträgen | geplant | 8.1 |
| Doppelagenten und Gegenspionage | geplant | 8.5 |
| Spionage wächst mit der Technik | geplant | Etappen 8, 9 und 13 |

### 15. Aufbau und Wirtschaft

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Lange Warenketten, Arbeiter mit Wegen, Trümmer, Wohnstufen, sichtbare Engpässe (5) | gebaut | `tests/ketten.test.ts`, `tests/bauen.test.ts`, `tests/wirtschaft.test.ts` |
| Neue Bodenschätze erkunden | geplant | 5b.9 |
| Planwirtschaft oder Marktwirtschaft | geplant | 7.11 |

### 16. Echte Geschichte

Nur Fließtext: Die Partie beginnt mit der echten Lage von 1950, danach entscheidet das Spiel und nicht das Geschichtsbuch. In Westdeutschland so gebaut, die Spannungen der übrigen Welt kommen mit 5a.5.

### 17. Ereignisse und Großprojekte

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Großprojekte und Wettlauf, etwa zum Mond (2) | geplant | Etappen 9 und 10 |
| Naturkatastrophen, die Hilfe entscheidet über die Stimmung | geplant | 7.9 |
| Ereignisse aus der Lage | teils gebaut | Engpass, Winternot, Streik und Weltmarktkrisen gebaut (`ereignisse.ts`), Ölkrise 7.7, Börse 7.6, Flüchtlinge 6b.6 |
| Attentat, Krankheit, Familie, Tod | geplant | 6b.7 |
| Kulturelle Momente | geplant | klein in 6b.10, voll in Etappe 10 |

### 18. Aussehen und Ton

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Bild altert mit den Jahrzehnten | geplant | Etappen 9 und 13 |
| Büro als Hauptmenü mit Schreibtisch | teils gebaut | Büro gebaut, volle Ausstattung 6a.1 |
| Zeitungen als Titelseiten, später Fernsehen | teils gebaut | Zeitung gebaut (`presse.ts`), Fernsehnetz 7.12 |
| Musik passend zur Lage | gebaut | `src/klang/`, 20 Stücke mit langen Pausen, einstellbar in Selten, Normal und Durchgehend |
| Leben auf der Karte, sichtbarer Krieg | teils gebaut | Autos, Züge, Rauch und Menschen (`leben.ts`, `verkehr.ts`), Front, Truppen und Nachschub im Feldzug 1954 (`ansicht/krieg`), Weltkarte 4.3 |
| Geräusche mit Bedeutung | teils gebaut | `tests/klang.test.ts`, `tests/ton.test.ts`, Sirene und ferne Geschütze im Feldzug, Telefon 6a.1 |

### 19. Erste spielbare Version

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Aufbau, Büro, drei Gruppen, drei Steuern, verlierbare Wahl nach 30 Monaten, Schlagzeilen (6) | gebaut | V1.1 bis V1.21. Offen ist die Probe mit Neulingen (V1.11, V1.12) |

### 20. Einheiten

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Infanterie, Panzer, Artillerie (3) | teils gebaut | Im Gefecht um Wien und im Feldzug 1954, Herstellung und Kaserne 4.2 |
| Weitere Landeinheiten: Gebirgsjäger, Fallschirmjäger, Pioniere, Aufklärer, Sanitäter, Nachschub und andere (7) | geplant | 5b.2 |
| Militärpolizei, Partisanen und Milizen (2) | geplant | 5b.2, Wirkung in der Besatzung 4.12 |
| Später: Luftabwehrraketen, Raketenwerfer, Spezialkräfte | geplant | Etappe 9 |
| Erdkampfflugzeug | geplant | 4.2 |
| Jäger, Bomber, Transporter, Aufklärer, U-Boot-Jäger (5) | geplant | 5b.1, 5b.2 |
| Atombomber, Tankflugzeuge, Frühwarnung, später Hubschrauber und Drohnen (4) | geplant | Etappen 9 und 13 |
| Flotte vom Schnellboot bis zum Flugzeugträger (9) | geplant | 5b.1 |
| Hubschrauberträger und Atom-U-Boote (2) | geplant | Etappe 9 |
| Raketen, Raketenabwehr, Satelliten (3) | geplant | Etappe 9, Navigation 13.1 |
| Agenten und Spezialkommandos | geplant | 8.1, 8.13 |
| Militärberater für Verbündete | geplant | 5b.5, Etappe 8 |
| Söldner | geplant | 5b.11 |
| Friedenstruppen des Weltrats | geplant | 5a.7 |

### 21. Wie die Bot-Staaten denken

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Führungsperson mit Charakter, die ihre Gründe nennt (2) | teils gebaut | Name und Gründe gebaut (`staaten.ts`), voller Charakter 5a.3, 5a.6 |
| Ziele aus der echten Lage | teils gebaut | Aufbauziele gebaut, Ziele über Jahre 4.15 |
| Abwägen statt würfeln, gleiche Regeln wie du (2) | gebaut | `rat.ts`, `bots.ts`, `tests/bots.test.ts` |
| Bots bereiten Kriege vor | geplant | 4.11, 4.15 |
| Bots bilden Gegengewichte zum Stärksten | geplant | 5a.3, 5a.12 |
| Bots machen menschliche Fehler | geplant | 4.15, 5a.12 |
| Große Staaten denken öfter als kleine | geplant | 5a.2 |

### 22. Kulturen, Föderationen, neue Staaten

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Echte Sprachräume mit Werten, Minderheiten, kultureller Einfluss, Föderation in Stufen (5) | geplant | Etappe 10 |
| Blöcke von 1950, Bündnisse gründen, wechseln, verlassen (2) | geplant | 5a.7 |
| Neue Staaten durch Abstimmung, Krieg oder Zerfall | geplant | Etappe 10, Kolonien 5b.6 |
| Anerkennung, mit einem neuen Staat weiterspielen (2) | geplant | Etappe 10 |

### 23. Gesetze und Staatsform

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kein Knopf „Diktator werden“, vier Stufen, Übergänge mit Auslöser (3) | geplant | 6b.1, 6b.12 |
| Gesetze in fünf Bereichen mit sichtbaren Folgen (2) | teils gebaut | Acht Gesetze gebaut (`tests/politik.test.ts`), weitere 6b.1 und Etappe 7 |
| Parlament, Koalition und Gericht oder Alleinherrschaft | teils gebaut | Parlament gebaut, Koalition 6a.2, Gerichte 6b.2, Diktatur 6b.1 |
| Monarchie, Junta, Einparteienstaat | geplant | im Plan unter „später, ohne feste Etappe“ |

### 24. Handel, Wege und Energie

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Echte Seewege und Meerengen | geplant | 5a.8 |
| Weltmarkt mit Preisen und Gründen | gebaut | `weltmarkt.ts`, `weltlage.ts`, `tests/szenario.test.ts` |
| Handelsverträge, Zölle, Embargos | geplant | 5a.9, 7.1 |
| Energie als Rückgrat | teils gebaut | Kohle und Strom gebaut, Öl-Kartell 7.7, Atomkraft Etappe 9, Wind und Sonne 13.1 |
| Konvois schützen | geplant | 5b.3 |
| Schmuggel bei Embargos | geplant | 7.5 |

### 25. Schwierigkeit, Einführung, Staatseditor

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Schwierigkeit kommt aus Land und Szenario | geplant | V1.24, 5b.10 |
| Bots schummeln nie | gebaut | gleiche Befehle und Kosten, `tests/bots.test.ts` |
| Eisenmodus mit nur einem Spielstand | geplant | 5b.10 |
| Kurze Einführung im Spiel, Beraterin gibt abschaltbare Tipps (2) | gebaut | `berater.ts`. Probe mit Neulingen offen (V1.11) |
| Neues wird beim ersten Auftauchen erklärt und bleibt nachlesbar | teils gebaut | Erklärung gebaut, Nachlesen im Büro nicht gefunden, 6a.1 |
| Staat vor dem Start anpassen | teils gebaut | Kleiner Editor im Testlauf gebaut (`staatseditor.ts`), voll 5b.10 |
| Eigene Szenarien teilen, eigene Staaten gründen (2) | geplant | 5b.10, Etappe 12 |

### 26. Weitere Systeme

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Bildung und Universitäten | geplant | Etappe 9 |
| Gesundheit, Bevölkerung, Migration (3) | geplant | 7.10 |
| Gesellschaftlicher Wandel | geplant | 6b.10 |
| Kriminalität und Mafia | geplant | 8.10 |
| Börse, verstaatlichen oder privatisieren (2) | geplant | 7.6 |
| Landwirtschaft und Hungersnot | geplant | 7.8 |
| Tourismus | geplant | 7.12 |
| Rüstungsexport mit Mitverantwortung | geplant | 7.13 |
| Verschmutzung | geplant | 7.9 |
| Atomunfälle | geplant | Etappe 9 |
| Klimawandel | geplant | Etappe 13 |
| Gerichte, Begnadigung, Weltgericht (3) | geplant | 6b.2, Weltgericht Etappe 10 |
| Alter, Gesundheit und Familie des Anführers (2) | geplant | 6b.7 |
| Geheimes Auslandskonto | geplant | 8.6, 8.17 |
| Aus dem Exil weiterspielen | geplant | 8.8 |
| Eigene Reden mit Ton und Botschaft | geplant | 6a.8 |
| Wehrpflicht oder Berufsarmee | teils gebaut | Eine der drei großen Fragen der zweiten Amtszeit (`tests/wehr.test.ts`), für alle Länder 4.1 |
| Manöver, Paraden, Stützpunkte im Ausland (2) | geplant | 5b.5 |
| Veteranen als eigene Gruppe | geplant | 6a.4 |
| Jahreszeiten und Wetter mit Folgen | teils gebaut | Winter mit Heizkohle gebaut, Wetter 5b.4 |
| Geiselnahmen, Terror, Asyl, Exilregierungen (4) | geplant | 8.8, 8.10 |
| Raumstation, Mondbasis, Mars | geplant | Etappe 13, Mars ohne feste Etappe |
| Autobahnen, Flughäfen, Fernsehnetz | geplant | 7.12 |
| Internet, soziale Medien, Falschmeldungen (2) | geplant | 13.1, 13.3 |
| Zeitraffer, Statistiken, Erfolge, Fotomodus, eigene Inhalte (5) | geplant | Etappe 12 |
| Radio mit Musik und Nachrichten | teils gebaut | Satirische Radiozeilen gebaut, volles Radio Etappe 9 |

### 27. Nach dem Sturz: Untergrund und Rückkehr

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Exil, eigene Bewegung, wachsen, kämpfen, Hilfe von außen, Rückkehr, Gegenspieler (8) | geplant | 8.8, 8.9, 8.16, friedliche Bewegung 6b.8 und 6b.9, offener Bürgerkrieg Etappe 10 |
| Auch gestürzte Bot-Führer kommen zurück | geplant | 8.7 bis 8.9 |

### 28. Noch mehr Systeme und Stimmung

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Personenkult, Flagge, Hymne und Feiertage ändern (2) | geplant | 6b.10 |
| Doppelgänger gegen Attentate | geplant | Etappe 8 |
| Neue Hauptstadt bauen | geplant | Etappe 9 |
| Rotes Telefon, Alarmstufen, Zivilschutz (3) | geplant | Etappe 9 |
| Mauer und Grenzbefestigung | geplant | 6b.5 |
| Agentenaustausch | geplant | 8.5 |
| Boykott der Weltspiele, berühmte Persönlichkeiten (2) | geplant | Etappe 10 |
| Währungsreform, Währungsunion, Goldreserven | geplant | 7.3, Währungsunion Etappe 10 |
| Rationierung und Lebensmittelmarken | geplant | 7.8 |
| Fremde Technik stehlen | geplant | 8.1 |
| Geschönte Zahlen der Minister | geplant | Etappe 6a |
| Gebiet kaufen oder tauschen, Schiedsgericht statt Krieg (2) | geplant | 5b.8 |
| Kolonien | geplant | 5b.6 |
| Bürgerbriefe, Tagebuch, Wochenschau (3) | geplant | 6b.11, Leserbriefe gibt es schon |
| Volksabstimmungen | geplant | 6b.3 |
| Geheimarchive öffnen, Wahlbeobachter (2) | geplant | Etappe 6b |

### 29. Städte erobern und Gebiete halten

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kontrolle je Region von 0 bis 100 %, sie entsteht durch Präsenz (4) | geplant | 4.5 |
| Feldlager, Garnison, Festung, Depot und Flugplatz bilden ein Netz (8) | geplant | 4.5 |
| Marinestützpunkt und Radarstation (2) | geplant | Etappe 5 |
| Einkesseln, Ausbruch, Hilfe von außen, Luftbrücke (3) | teils gebaut | Einkesseln und Aufgeben im Feldzug, der Rest 4.7 |
| Belagern, stürmen, beschießen oder verhandeln (4) | geplant | 4.7 |
| Viertel mit Schlüsselpunkten wie Brücke und Bahnhof, Häuserkampf, Regierungsviertel (9) | teils gebaut | Wien hat vier Viertel mit Häuserkampf, Brücke, Bahnhof und Funkturm. Kraftwerk, Regierungsviertel und Übriges im zweiten Teil von 4.6 |
| Zivilisten fliehen oder helfen, Fluchtwege offen halten | geplant | 4.6, 4.7. In Wien zunächst nur als ernste Zahl in der Auswertung |
| Verteidiger ergeben sich, ziehen ab oder tauchen unter | teils gebaut | In Wien ergibt sich, wer eingekesselt flieht, und es gibt den freien Abzug. Der Rest 4.8 |
| Fall der Hauptstadt mit Folgen, Ausweichsitz, Kapitulation (7) | geplant | 4.12, 8.12 |
| Besatzung, Widerstand, verschiedene Verwaltungen, Wiederaufbau (8) | geplant | 4.12 |
| Marionettenregierung | geplant | Etappe 5 |
| Schlacht dem General übergeben, der seinen Charakter hat (2) | teils gebaut | Übergabe jederzeit in beiden Kriegen, im Feldzug zwei Generäle mit eigener Art, mehr Charakter 4.9 |
| Dörfer in der 2D-Karte erobern | überholt | Kapitel 47, jetzt auf der 3D-Karte in 4.3 und 4.7 |
| Vier Prüfungen für Nachschub, Kontrolle, Depot, Ausweichsitz (4) | geplant | 4.5, 4.7, 8.12 |

### 30. Abgeben ohne Kontrollverlust

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Drei Stufen je Bereich: selbst, Vorschlag, automatisch (3) | gebaut | „Ich selbst“, „Frag mich“, „Mach du“ an jedem der drei Stühle, `kabinettsicht.ts` |
| Monatlicher Lagebericht mit 3 bis 5 Punkten | überholt | Kapitel 64: im Quartal, höchstens drei Punkte |
| Kabinettssitzung mit verschiedenen Meinungen | teils gebaut | Eine Sitzung über den Lohnstreit gebaut, voll 6a.12 |
| Nur Dringendes hält das Spiel an | gebaut | Einstellung „anhalten“ in `einstellungen.ts`, Auswahl je Bereich 6a.1 |
| Meldung führt mit einem Klick zur Stelle | teils gebaut | Für Bezirke und Bauten gebaut (`leitstand.ts`), zum Minister 6a.1 |

### 31. Grenzen, Flüchtlinge und Aufstände

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Grenze in Stufen bis zur Mauer, Grenzpolizei, Lücken und Tunnel (5) | geplant | 6b.5 |
| Flüchtlinge ziehen sichtbar, Aufnahme oder Abweisung, Integration, Druckmittel (5) | geplant | 6b.6 |
| Protest wächst sichtbar, Funken und Ansteckung (3) | geplant | 6a.5 |
| Anführerfigur und Antworten in Stufen (2) | geplant | 6a.6 |
| Einmischung von außen | geplant | 8.1 |

### 32. Weitere Ergänzungen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Provinzen mit eigenen Gouverneuren | geplant | 7.14 |
| Wahlrecht ändern, Wahlkreise neu zuschneiden | geplant | 6b.1 |
| Präsidentengarde | geplant | 6b.4 |
| Land gewinnen, Flüsse umleiten | geplant | Etappe 9 |
| Städte wachsen von selbst, mit Armenvierteln | geplant | Etappe 7, passt zu 7.10 |
| Unglücke in Bergwerk und Industrie | teils gebaut | Unglück unter Tage gebaut, Folgen für Gewerkschaften 6a.9 |
| Abrüstung, Atomtests, Antarktis und Arktis (3) | geplant | Etappe 9 |
| Fischereikriege und Seegrenzen | geplant | 5b.3 |
| Entwicklungshilfe | geplant | 5b.7 |
| Fernsehduelle | geplant | 7.12 |
| Reden vom Balkon | geplant | 6a.8 |
| Hilfsorganisationen | geplant | 6b.6 |

### 33. Bedienung und Oberfläche

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kartenebenen per Knopfdruck | teils gebaut | Nur die Stimmung gebaut (Taste V), Kontrolle und Nachschub 4.14, übrige 5a.10 |
| Von der Weltkarte bis zur Stadt zoomen | geplant | 5a.10, in Westdeutschland und Europa geht es je für sich |
| Ampel oben mit fünf Werten | teils gebaut | Gebaut mit anderen Werten: Geld, Stimmung, Versorgung, Arbeit, Strom. Rest mit Krieg und Welt |
| Akten mit Vorschau, Tastenkürzel, „Warum?“, Zeitleiste (5) | gebaut | V1.9, V1.13, `tests/buero.test.ts` |
| Kontextmenü, Befehle in Reihe, Zurücknehmen (3) | geplant | 4.14. Eine frische Baustelle gibt schon heute alles zurück |
| Verlaufskurven, Meldungsfilter (2) | geplant | 6a.1 |
| Von selbst anhalten nur bei echten Entscheidungen | gebaut | Bei großen Fragen und Notlagen, abschaltbar, `einstellungen.ts` |
| Automatisch speichern, alles mit der Maus, kleine Geräusche bei Klicks (3) | gebaut | V1.13, `tests/ton.test.ts` |
| Größere Schrift | gebaut | In den Einstellungen gebaut (`menue.ts`), obwohl `PLAN.md` sie noch bei 4.14 führt |
| Karte auch ohne Farbensehen lesbar | gebaut | Muster, Gesichter und Prozent in `stimmungsbild.ts` |
| Deutsch und Englisch | geplant | Etappe 12 |
| Oberfläche im Stil der Epoche | geplant | Etappen 9 und 13 |

### 34. Was das Spiel fesselnd macht

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| „Nur noch ein Monat“, echte Dilemmas, offene Fäden beim Aufhören (3) | gebaut | V1.14, `tests/geschichten.test.ts` |
| Wiederkehrende Figuren | teils gebaut | Sechs Figuren und neun Bewerber fürs Kabinett gebaut, voll 6a.10 |
| Spannung und Entlastung im Wechsel | teils gebaut | Mindestabstand der Akten und Regler Wenig, Normal, Viel gebaut, voll 6a.10 |
| Fortschritt über Jahrzehnte sichtbar | teils gebaut | Wiederaufbau gebaut, Jahrzehnte Etappen 9 und 11 |
| Niederlage ist ein neuer Anfang | teils gebaut | Neu beginnen oder frei weiterspielen gebaut, Opposition V1.26, Untergrund Etappe 8 |
| Überraschung mit Logik | teils gebaut | Ereignisse mit Grund gebaut, Funde 5b.9, Enthüllungen 8.4 |
| Passende Ziele vorschlagen | teils gebaut | Landesziele gebaut, Welt 5a.11 und 5b.10 |
| Partien teilen und vergleichen | geplant | Etappe 12, Mehrspieler nur als Idee in `ERWEITERUNGEN.md` |

### 35. Spielerwünsche, Trophäen, Wahrzeichen, Fundstücke

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Krieg ohne Kleinklein, Armeen springen nie nach Hause (2) | teils gebaut | Feldzug 1954: ein Auftrag, der General macht den Rest. Weltkarte 4.9, 4.3 |
| Entscheidungen ohne „beste Antwort“ | gebaut | `tests/geschichten.test.ts` |
| Weniger Fleißarbeit in großen Ländern | teils gebaut | Bauen in Serie und drei Minister gebaut, voll 6a.3 |
| Jedes Land spielt sich anders | geplant | 5a.4 |
| Starke Gegner ohne Schummeln | gebaut | `tests/bots.test.ts`, mehr Tiefe 4.15 |
| Kein Frieden ohne deine Zustimmung | gebaut | Feldzug 1954: Unterschrieben wird nie von allein |
| Armeen mit Rahmen auswählen, Nachschub sehen | teils gebaut | Nachschub fährt sichtbar auf den Wegen, Rahmen 4.14 |
| Vor dem Krieg sehen, wer mitmacht | geplant | 4.10, 5a.7 |
| Trophäenraum | geplant | 6a.1 |
| Wahrzeichen bauen, erobern oder schützen (2) | geplant | 7.15, erobern in 4.6 |
| Sammelalbum mit Briefmarken und Münzen | geplant | 6b.10 |
| Orden verleihen | geplant | 4.9, 6a.2 |
| Erfolge und Ruhmeshalle (2) | geplant | Etappe 12 |
| Komet am Himmel, winzige unbesiegbare Stadt (2) | geplant | Etappe 5a |
| Friedliebender Minister mit heimlicher Vorliebe | geplant | Etappe 9 |
| Eine bestimmte Kleinstadt mit Geheimnis | geplant | Etappe 5b, im Plan ohne den Namen aus der Sammlung. Welches Geheimnis, ist offen |
| Eine bestimmte Firma mit kaufbaren Produkten | geplant | Etappe 7, im Plan nur als „erfundene Firma“ |
| Absurde Schlagzeilen am 1. April | geplant | Etappe 6a |
| Satirische Plakate und Anzeigen | teils gebaut | Gebaut (`anzeigen.ts`), Anspielungen auf alte Spiele fehlen noch, 6a |
| Geheimer Code eines früheren Geheimdienstchefs | geplant | Etappe 8 |

### 36. Eine lebendige Welt

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Menschen, Autos und Züge folgen der Wirtschaft, Bürger anklicken (2) | gebaut | V1.15, `buerger.ts`, `auskunft.ts` |
| Tag, Nacht und Jahreszeiten | teils gebaut | Nacht, Schnee und Herbst gebaut, Ernte 5b.4 |
| Wetter mit Folgen | geplant | 5b.4, 7.9 |
| Stimmung im Straßenbild | teils gebaut | Demonstranten und Umzüge gebaut, Feste, Wandschriften und leere Läden 6a.4 |
| Familien über Generationen | geplant | 6b.11 |
| Leserbriefe und Bittsteller | teils gebaut | Leserbriefe gebaut (`leserbriefe.ts`), Bittsteller 6a.1, Briefe 6b.11 |
| Mode und Autos der Jahrzehnte, Radio im Büro (2) | geplant | Etappe 9 |
| Eigene Stars, Nationalsport (2) | geplant | Etappe 10 |
| Feiertage einführen | geplant | 6b.10 |
| Fremde Städte wachsen sichtbar, Auslandsfunk (2) | geplant | 5a.10 |
| Touristen und Auswanderer sichtbar | geplant | 7.10 |
| Stadtgeräusche je nach Lage | gebaut | `tests/klang.test.ts`, Sirenen und Krieg folgen mit Etappe 4 |

### 37. Notizen aus der Nacht

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Widersprüche behoben: echte Karte, keine Ereignisse aus dem Würfel, längere Ketten (3) | gebaut | V1.1, V1.3, V1.16 |
| Drei Gruppen statt vier, mit 45, 30 und 25 % | gebaut, weicht ab | V1.6. Der Anteil ist je Bezirk verschieden |
| Schlagzeilen in drei Blättern und Chronik | gebaut, weicht ab | V1.10, `tests/presse.test.ts`. Spätestens alle drei Monate statt jeden Monat |
| Trümmer zum Start, offene Fäden beim Beenden, 24 Sekunden je Monat, Nothilfe mit Absender (4) | gebaut | V1.1, V1.14, `tests/szenario.test.ts` |
| Knappere Startvorräte | gebaut, weicht ab | Westdeutschland beginnt mit anderen Mengen: Nahrung 80, Stein 14, Holz 34 (`szenarien.ts`) |
| Wiederaufbauprogramm als erstes Dilemma, Umfrage mit zwei Gründen je Gruppe (2) | gebaut | `tests/geschichten.test.ts` |
| Drei Versprechen im Wahlkampf | gebaut, weicht ab | Gebaut, ein Bruch zählt minus 10, Halten plus 6, also nicht ganz doppelt |
| Beraterin statt Minister, „Künftig selbst so regeln?“ | teils gebaut | Elsbeth Wiegand gebaut, das Lernen steht als N2 an und passt ins Kabinett |

### 38. Prüfung des Zwischenstands

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Stand der Zweige am 29.12.2026 (3) | überholt | Momentaufnahme, erledigt |
| Dreizehn Punkte, die schon damals gebaut waren (13) | gebaut | V1 |
| Ansicht: 2D oder 3D | überholt | Kapitel 47 entscheidet für 3D |
| Kein Würfel am Wahltag, Weltmarktkrisen mit Grund (4) | gebaut | V1.16, `tests/ohnewuerfel.test.ts` |
| Kleinigkeiten nicht dem Zufall überlassen | gebaut, weicht ab | Beginn des Wiederaufbauprogramms und Gleichstände hängen weiter am Startwert der Partie, ohne Begründung im Spiel |
| Beraterin lernt nach drei gleichen Entscheidungen (2) | geplant | N2, passt ins Kabinett |
| Probe mit jemandem, der das Spiel nicht kennt (2) | geplant | V1.11, V1.12. Der Auftraggeber hat eine Partie gespielt, die Probe mit einem Neuling fehlt |

### 39. Lebendige Schlachten und lange Kämpfe

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Aufstellung, Gruppen, Pfeile, aktive Pause, Barrikaden (5) | gebaut | Gefecht um Wien (`oberflaeche/gefecht/`) |
| Deckung, Risse und Einstürze, Rauch, Flugzeuge am Himmel (4) | teils gebaut | In Wien gehen Leute in Deckung, Häuser brennen und stürzen ein. Flugzeuge und Feinheiten Etappe 11 |
| Brände bei Nacht, Spuren im Schnee | geplant | Etappe 11, Leuchtraketen stehen in keinem Papier |
| Funksprüche und Musik im Gefecht | gebaut | Funkzettel (`oberflaeche/gefecht/funk.ts`), Stücke und Geräusche (`src/klang/`) |
| Schlacht aus mehreren Gefechten, umkämpfte Gebäude, Ermüdung, nur bei wichtigen Städten (5) | geplant | 4.16, 4.19 |
| Einkesselung entscheidet mehr als Frontalangriff | teils gebaut | Im Feldzug zählen Zange und Kessel, frontal gewinnt niemand (gemessen, `REGELN.md`, Abschnitt 27). Der Rest 4.17 |
| Verbände mit Namen und Erfahrung | geplant | 4.18 |
| Schäden bleiben bis zum Wiederaufbau | geplant | 4.12 |
| Nur entscheidende Gefechte selbst spielen | geplant | 4.9 |
| Zuerst eine Teststadt mit drei Einheitentypen | gebaut | Gefecht um Wien. Der Zusatz „in 2D“ ist durch Kapitel 47 überholt |

### 40. Einkesselung, Sabotage, geheime Aktionen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kessel, Lieferwege als Linien, abfangen, Beute nutzen (5) | teils gebaut | Kessel und Linien im Feldzug, abfangen und Beute 4.17, auf See 5b.3 |
| Ein ganzes Land abriegeln, Folgen für dein Ansehen (2) | geplant | 5b.12, 4.7 |
| Engpässe aufklären, Luftangriff oder Sabotage, Tarnung des Gegners (3) | geplant | 8.13 |
| Netz mit Schläfern, Akte vor jeder Aktion, Spuren und Beweise (5) | geplant | 8.14, 8.1 |

### 41. Weitere Ideen zu Krieg und Spionage

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Einheiten benennen, Waffenruhe, Wiederholung im Zeitraffer (3) | geplant | 4.18 |
| Attrappen und falscher Funkverkehr | geplant | 8.13 |
| Küstenlandung und Fallschirmjäger abgestimmt | geplant | 5b.2 |
| Kriegsberichterstatter | geplant | 6a.11 |
| Agentenaustausch als eigene Szene | geplant | 8.5 |
| Maulwurf, Codes, Tarnfirmen (3) | geplant | 8.15 |
| Befreundete Dienste arbeiten zusammen | geplant | Etappe 8 |
| Sichtbare Mobilmachung | geplant | Etappe 4, passt zu 4.21 |
| Kriegsheimkehrer brauchen Arbeit | teils gebaut | Drei Monate nach dem Vertrag kommen Verwundete heim, und mehr Menschen suchen eine Wohnung (`REGELN.md`, Abschnitt 27). Arbeit und Unruhe 4.21, 6a.4 |
| Gedenkstätten | teils gebaut | Der Stein am Fluss bei Dreiwasser zählt die Toten beider Seiten und bleibt. In der Stadt ist später wieder Markt. Wirkung zwischen Staaten 6b.10 |
| Kamera springt zu Weltereignissen | geplant | 5a.10 |

### 42. Söldnergruppen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Gruppen mit Ruf und Anführer, Markt, Vertrag, Verrat, heimlicher Einsatz, Gesetz (11) | geplant | 5b.11 |
| Private Militärfirmen | geplant | Etappe 13 |

### 43. Rebellen und Anschläge als Krisen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Entstehen aus Gründen, wachsen in Stufen, Frieden durch Verhandeln (6) | geplant | 8.7, in Kolonien 5b.6 |
| Anschläge als Krise mit Warnung und Antworten (5) | geplant | 8.10 |

### 44. Lebendige Figuren, Büro und Karte

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Porträts altern, Besucher im Büro, Akten stapeln sich (3) | geplant | 6a.1 |
| Jede Figur spricht anders | teils gebaut | Für die gebauten Figuren umgesetzt, Staatschefs 5a.3 |
| Blick aus dem Bürofenster | geplant | N1 |
| Büro einrichten, Besuche im Land, Staatsbesuche (3) | geplant | 6a.11 |
| Einweihungen großer Bauten | gebaut | Für die drei großen Werke der zweiten Amtszeit, `src/oberflaeche/einweihung.ts`, `tests/werke.test.ts`. Weitere Bauten 6a.11 |
| Kräne, Gerüste, Rauch, Schiffe | teils gebaut | Baustellen und Rauch gebaut, Boote N3, Schiffe 5a.8 |
| Wahlplakate, die nach der Wahl verblassen | teils gebaut | Plakate gebaut (`anzeigen.ts`), Verblassen N3 |
| Tiere, Vögel und Boote | geplant | N3 |
| Zugewachsene Fabrik, gestürztes Denkmal | geplant | N3, 6b.10 |

### 45. Seltene Parodie-Figuren

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Unternehmer mit Raketen | geplant | Etappe 9, absichtlich unkenntlich gemacht |
| Fünf überzeichnete Staatschefs (5) | geplant | 5a.13, absichtlich unkenntlich gemacht, damit niemand Echtes gemeint ist |
| Technikguru | geplant | Etappe 7, absichtlich unkenntlich gemacht |

### 46. Bauplan für kluge Bots

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Lage erfassen, Ziel über Jahre, Plan in Schritten, umdenken, Einblick für Entwickler (6) | geplant | 4.15 |
| Möglichkeiten nach Nutzen und Kosten bewerten, stabile Wirtschaft (2) | gebaut | `rat.ts`, `tests/bots.test.ts` |
| Muster erkennen, Hauptrivale, Bluff, Innenpolitik (5) | geplant | 5a.12 |
| Gedächtnis und Charakter (2) | geplant | 4.15, 5a.3 |
| Bots handeln und verbünden sich untereinander | teils gebaut | Handel gebaut (`tests/bots.test.ts`), Bündnisse 5a.7 |
| Schwierigkeit über Planungstiefe | geplant | 5b.10 |
| Diplomatie, Handel, Bündnisse | geplant | 5a.6, 5a.7, 5a.9 |
| Krieg: zuerst große Karte, dann Stadtschlacht | geplant | 4.11. Die Reihenfolge ist jetzt umgekehrt, damit du schneller kämpfen kannst |
| Hunderte Testpartien nur mit Bots | teils gebaut | Ein Test über 120 Monate gebaut, viele Partien 5a.12 und Etappe 12 |

### 47. Entscheidung für die 3D-Karte

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Drehbare 3D-Karte, moderner Look, klare Formen, flüssig mit Grafikstufen (4) | gebaut | V1.17, `tests/grafik.test.ts`, `tests/ansicht.test.ts` |

### 48. Die Gegenkandidatur

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Eine Figur je Partei, tritt aus dem größten Ärger an, erhebt wahre Vorwürfe, gibt ein eigenes Versprechen (4) | gebaut | V1.22, `gegner.ts`, `tests/gegner.test.ts` |
| Drei Figuren mit Namen (3) | gebaut, weicht ab | Sie heißen Jupp Schürkamp, Dr. Leonore Stüven und Vitus Weidacher |
| Sie reist jeden Monat in einen Bezirk | gebaut, weicht ab | Vier Reden, nämlich 5, 4, 3 und 1 Monat vor der Wahl |
| Hinterherreisen, Problem lösen, Versprechen übernehmen oder ignorieren (4) | gebaut | `tests/gegner.test.ts`, `tests/wahlkampf.test.ts` |
| Ihre Schwäche angreifen | überholt | Bewusst weggelassen, steht so in `POLITIK.md`, Abschnitt 4 |
| Radioduell mit drei Fragen | gebaut, weicht ab | V1.23, `duell.ts`. Statt Applaus und Buhrufen zeigen Zeiger und Satz die Wirkung, nur die Antwort mit Beleg kostet eine andere Gruppe |
| Belege gewinnen, Übertreibung fliegt auf | gebaut | `tests/duell.test.ts` |
| Höchstens 6 Punkte Einfluss, jeder mit Grund | gebaut, weicht ab | Das Radioduell kommt noch obendrauf, `REGELN.md` sagt das offen |
| Wer der Beraterin folgt, gewinnt knapp bis gut, wer schlecht regiert, verliert meist | gebaut, weicht ab | Nur teils erreicht: Mit der Beraterin gewinnt man 32 von 32 Wahlen, mit schlechten Entscheidungen dazu immer noch 16 von 32 (Zahlen aus `REGELN.md`, Abschnitt 10) |
| Plakate, Kundgebungen, Schlagzeilen, Porträt | teils gebaut | Gebaut (`tests/wahlkampf.test.ts`), Verblassen der Plakate N3 |
| Nach deinem Sieg gratuliert sie, später kann sie ins Kabinett | teils gebaut | Reaktion gebaut, Kabinett 6a.2 |
| Nach deiner Niederlage regiert sie | teils gebaut | Beim Weiterspielen gilt nur ihr Gesetz, richtig regieren wird sie mit V1.26 |

### 49. Spieleinstellungen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Entspannt, Ausgewogen, Unruhige Zeiten, dazu Stärke der Opposition (4) | geplant | V1.24. Der Regler „Wie viel willst du selbst entscheiden?“ ist gebaut |
| Regler für Konflikte, Unruhe, Schonfrist, einzelne Schalter, auch während der Partie (5) | geplant | 5b.10, teils V1.24 |
| Freier Modus ohne Abwahl | teils gebaut | Nach einer Niederlage gebaut, vor dem Start 5b.10 |
| Jeder Konflikt braucht auf jeder Stufe einen Grund | geplant | V1.24, 5b.10 |

### 50. Nach der ersten Wahl

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Höhere Ansprüche, drei große Themen, Großprojekt, lernende Gegenseite, Amtsmüdigkeit (9) | gebaut | V1.25, `REGELN.md`, Abschnitt 26, `tests/amtszeit.test.ts`, `tests/themen.test.ts`, `tests/werke.test.ts` |
| Zwölf Monate Opposition mit einer Aktion im Monat und Rückkehr (5) | geplant | V1.26 |

### 51. Spielen als Rebell

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Vertraute mit Rollen, Versteck, Aufträge, Fahnder mit Namen, Angebote der Regierung (10) | geplant | 8.16 |
| Lager ausbauen, Menschen versorgen, Armee und offener Bürgerkrieg (7) | geplant | Etappe 10 |
| Fahndungsplakate, Fahnen, eigene Musik | geplant | 8.16, Etappe 10 |

### 52. Die erste spielbare Stadtschlacht

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Ablauf: Besprechung, Aufstellung, Gefecht, Wendepunkt, Ende, Auswertung (6) | gebaut | Gefecht um Wien, 4.6 erster Teil |
| Echte Entscheidungen: Brücke oder Umweg, Artillerie, Rückzug, Reserve (4) | gebaut | `src/logik/schlacht/`, Maße in `REGELN.md`, Abschnitt 25 |
| Lesbares Bild, Sicht nur, wo eigene Truppen stehen, Schäden an Häusern (3) | gebaut | `src/ansicht/schlacht/`, `schlachtsicht.ts` |
| Vier Prüfungen, etwa ohne Erklärung verständlich und auf „Einfach“ flüssig (4) | teils gebaut | Gemessen: Beide Seiten können gewinnen, frontal scheitert, der General bleibt eine gute Wahl, und der Knopf „Nach Plan“ führt Schritt für Schritt durch das erste Gefecht. Offen sind ein Neuling am Spiel und die Flüssigkeit auf einem schwachen PC mit echter Grafikkarte |

### 53. Wie lange Städte standhalten

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Dauer folgt dem Widerstand, von einem Monat bis über sechs (8) | geplant | 4.7, 4.16 |
| Kleine Orte fallen mit einem Angriff | geplant | 4.3, 4.7 |
| Widerstand durch kluge Strategie senken | geplant | 4.19, 8.13 |

### 54. Ideen für eine lebendige Welt

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Bewohner kehren nach der Schlacht zurück | geplant | 4.12 |
| Flüchtlinge und Truppen auf denselben Straßen | geplant | 6b.6 |
| Briefe von Soldaten in der Zeitung | geplant | 4.20 |
| Veteranen treffen sich Jahre später | geplant | 6b.10 |
| Tagesablauf: Pendler, Markt, Kneipen | geplant | Etappe 11 |
| Bei Stromausfall wird es dunkel, Kerzen flackern | teils gebaut | Helle Fenster folgen dem Strom (`bauten.ts`), Kerzen N3 |
| Klick auf ein Gebäude zeigt Belegschaft und Lage | gebaut | V1.15, `auskunft.ts` |
| Neue Läden, Reklame und Autos mit dem Wohlstand | geplant | N3 |
| Privatleben der Minister | geplant | 6a.2 |
| Staatschefs rufen von sich aus an | geplant | 6a.1 |
| Gerüchte wandern von Stadt zu Stadt | geplant | 6a.7 |
| Wälder schrumpfen, Flüsse verschmutzen | geplant | 7.9 |
| Blühende Felder, Nebel und Schnee | geplant | 5b.4 |

### 55. Spannende strategische Gefechte

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Aufklärung, Ausweichplan, Flanken, Höhen, Munition, Kommandeure, Scheinrückzug, wechselnde Ziele (16) | geplant | 4.22, Aufklärung auch 4.19. Bewusst erst nach dem ersten Gefecht |

### 56. Ein Geheimdienstauftrag

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Personalakte, Anlass, Zwischenfälle, Ausgang und Bericht (8) | geplant | 8.1, Geheimdienstchef 8.2, Netz 8.13 und 8.14 |

### 57. Ein Gipfeltreffen

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Dossier, Ort und Geste, Karten auf dem Tisch, Geduld, Ton, Unterschrift (14) | geplant | 5a.6 |

### 58. Privatvermögen und gekaufter Einfluss

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Legale und illegale Einnahmen, Luxus, Einfluss kaufen, Folgen nach dem Sturz (15) | geplant | 8.17 |
| Persönliche Sanktionen und Zölle (5) | geplant | 8.18, 7.16 |

### 59. Geld und Macht

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Oligarchen und Konzerne als Gegenspieler (2) | geplant | 7.6 |
| Handelskrieg und Währungskrieg (2) | geplant | 7.16 |
| Rohstoffe als Druckmittel | geplant | 5a.9 |
| Schuldenfalle | geplant | 7.2 |
| Steueroasen | **fehlt** | Nur in `ERWEITERUNGEN.md` Nr. 16. Neues Paket 7.17 |
| Schwarzmarkt | geplant | 7.5 |
| Eigene Dynastie | geplant | 8.18 |
| Enthüllungen über geheime Konten | geplant | 8.6 |

### 60. Krisen, Weltpolitik, Szenarien

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Heißer Draht | geplant | 9.1 |
| Geteilte Stadt | geplant | 6b.5 |
| Friedensmissionen | geplant | 5a.7 |
| Seuchen entlang der Handelswege | geplant | 7.9 |
| Wettlauf um Talente, geplante Hauptstadt, Wahrheit oder Vertuschung (3) | geplant | Etappe 9 |
| Marionetten mit eigenem Willen | geplant | Etappe 5 |
| Weltausstellung und Weltspiele | geplant | Etappe 10 |
| Geheimbünde | **fehlt** | Nur in `ERWEITERUNGEN.md` Nr. 17. Neues Paket 8.19 |
| Was-wäre-wenn-Szenarien, Chronik als Film (2) | geplant | Etappe 12 |

### 61. Gesellschaft, Sicherheit, Zukunft

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Piraten und Schmugglerbanden | geplant | 5b.3 |
| Waffenhandel | geplant | 7.13 |
| Geheime Forschungsprojekte | geplant | Etappe 9 |
| Überläufer mit Geheimnissen | geplant | 8.10 |
| Volksabstimmungen | geplant | 6b.3 |
| Koalitionen | geplant | 6a.2 |
| Religionsgemeinschaften | geplant | 6a.9 |
| Jugendbewegungen, eigene Flagge und Hymne (2) | geplant | 6b.10 |
| Umweltkatastrophen | geplant | 7.9 |
| Raumstation und Mondbasis | geplant | Etappe 13 |
| Fotomodus | geplant | Etappe 12 |

### 62. Militär, Aufbau und Vermächtnis

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Eigene Fahrzeuge entwerfen | **fehlt** | Nur in `ERWEITERUNGEN.md` Nr. 18. Neues Paket 9.3 |
| Militärakademie | **fehlt** | Nur in `ERWEITERUNGEN.md` Nr. 19. Neues Paket 4.23 |
| Manöver an der Grenze | geplant | 5b.5 |
| Kriegsmüdigkeit | teils gebaut | Kriegswille im Feldzug, und jeder Monat Krieg kostet Stimmung im Land. Druck auf der Straße 4.20 |
| Besetzte Gebiete fördern oder ausbeuten | geplant | 4.12 |
| Bahn und Autobahn selbst planen, Tourismus (2) | geplant | 7.12 |
| Eigene Weltmarken | geplant | 7.6 |
| Altersaufbau | geplant | 7.10 |
| Skandale im Kabinett | geplant | 6a.7 |
| Persönliche Rivalität mit einem Staatschef | geplant | 5a.3 |
| Museum des Vermächtnisses | geplant | Etappe 12 |

### 63. Ein ganzer Feldzug

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Kriegsgrund aus der Lage, Kriegsziele, Vorschau, Ultimatum (4) | teils gebaut | Streit mit sichtbarem Groll, Ultimatum und Übergabe ohne Schuss (`logik/streit.ts`), Kriegsziele und Vorschau im Feldzug. Wer eingreift 4.10 |
| Offene oder heimliche Vorbereitung (2) | geplant | 4.21, 4.19 |
| Zwei Generäle legen zwei Pläne vor | gebaut | Kriegsrat im Feldzug 1954 |
| Lagebild und alle ein bis zwei Monate eine große Entscheidung (3) | gebaut | Feldzug 1954: im Mittel 3,8 Fragen je Krieg, dazu Aufträge |
| Kriegswille auf beiden Seiten (3) | teils gebaut | Werte, Gründe und Wirkung auf die Rekruten im Feldzug 1954, Unmut im Land 4.20 |
| Frieden jederzeit verhandeln, vier Ausgänge (3) | gebaut | Der Tisch im Feldzug 1954 ab dem dritten Monat, alle vier Ausgänge kommen vor |
| Bilanz, Heimkehr, Folgen (2) | teils gebaut | Bilanz, Rückblick, Zeitung, Heimkehr, Zoll, Trümmer und der Stein am Fluss. Volle Abnahme 4.21 |

### 64. Das Kabinett

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Drei Bewerber je Amt mit Bedingung, eine verborgene Eigenschaft (2) | teils gebaut | Drei von sechs Ämtern, `src/werte/kabinett.ts`, Rest 6a.2 |
| Bewerber aus dem Spiel selbst | geplant | 6a.2 |
| Kabinettstisch als Bild, Bericht im Quartal (2) | gebaut | Kabinettstisch und Lagebericht, `REGELN.md`, Abschnitt 24 |
| Sitzung mit gegensätzlichen Lösungen (2) | teils gebaut | Eine Sitzung über den Lohnstreit gebaut, voll 6a.12 |
| Auftrag mit Zahl und Frist, Minister werden besser (2) | teils gebaut | Auftrag mit Zahl und Frist gebaut, besser werden Minister noch nicht, 6a.3 |
| Freunde und Rivalen am Tisch (2) | geplant | 6a.12 |
| Beliebter Minister wird Nachfolger oder Gegner | geplant | 6a.12, 6b.7 |
| Versetzen, Entlassene kommen zurück (2) | geplant | 6a.2. Der Entlassene als Gegenkandidat kommt früher, falls es sauber passt |

### 65. Vom Demokraten zum Diktator

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Versuchung, drei Wege, Gegenspieler, entscheidende Nacht, Säulen, Stil der Diktatur (14) | geplant | 6b.12, 6b.1 |
| Prozess und Beschlagnahme nach dem Sturz | geplant | 6b.2, 8.17 |

### 66. Die Atomkrise am heißen Draht

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Krisentage im Lageraum, Berater, Fehlalarm, Vermittler, Rückschau (21) | geplant | 9.1, 9.2 |

### 67. Die Zeit von 1990 bis 2060

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Bilanz des Kalten Kriegs, neue Ordnung, Aufsteiger (3) | geplant | 13.2 |
| Drei Epochen mit eigener Technik und Krise (3) | geplant | 13.1, 13.3, 13.4 |
| Schnellere Welt, Macht ohne Panzer, Konzernchefs, Drohnenkrieg (5) | geplant | 13.1, 13.3 |
| Folgen früherer Entscheidungen (3) | geplant | 13.2, 13.5 |
| Generationen mit eigenen Wünschen (2) | geplant | 13.5 |
| Auch nach 2060 geht es weiter | geplant | 13.4 |
| Epochenziel, Start 1990 oder 2020 (2) | geplant | 13.1, 13.5 |

### Folgen für die Etappen (Schluss der Sammlung)

| Idee | Stand | Paket oder Beleg |
|---|---|---|
| Etappe 1 mit bestehendem Land, Test mit acht Staaten (2) | gebaut | V1, Testlauf Europa |
| Etappe 5 öffnet die ganze Welt | geplant | 5a.1 |
| Neue Bausteine auf die Etappen verteilt | geplant | Kapitel 6 bis 12 |
| 3D-Stadtschlacht frühestens nach Etappe 4 | überholt | Kapitel 47, die Schlacht um Wien wird vorgezogen |

## Wo das Gebaute vom Wortlaut abweicht

| Kapitel | In der Sammlung | Im Spiel |
|---|---|---|
| 3, 12 | Start als Diktator, Nachfolger | Beide fehlen. Im Code gibt es nur die Demokratie, dazu Umsturz, Neubeginn und „Ohne Wahlen weiterspielen“. Die Länderdaten nennen zwar schon eine Staatsform (`form` in `src/werte/welt.ts`), aber keine Regel liest sie. `PLAN.md` führte sie bei Etappe 3 als gebaut, das ist seit dem 30.12.2026 berichtigt |
| 0 | alle 1 bis 3 Minuten eine echte Wahl | So gebaut, und dem Auftraggeber war genau das zu viel. `PLAN.md` sagt es seit dem 30.12.2026 neu: Du kannst immer etwas tun, gefragt wirst du selten |
| 33 | Ampel mit Geld, Stimmung, Kontrolle, Sicherheit, Ansehen | Geld, Stimmung, Versorgung, Arbeit, Strom. Kontrolle und Sicherheit kommen mit 4.14 |
| 33 | Größere Schrift | Schon in den Einstellungen, `PLAN.md` führt sie noch bei 4.14 |
| 37 | Gruppen 45, 30 und 25 % | Der Anteil ist je Bezirk verschieden |
| 37 | Nahrung 25, Stein 20 zum Start | Nahrung 80, Stein 14, Holz 34 |
| 37 | jeden Monat eine Schlagzeile, ein Vorschlag im Monat | Ausgabe spätestens alle drei Monate, die Beraterin zeigt bis zu drei Vorschläge |
| 38 | Kein Zufall bei Kleinigkeiten | Beginn des Wiederaufbauprogramms und Gleichstände hängen weiter am Startwert der Partie |
| 48 | Karl Brenner, Dr. Helene Voss, Josef Aigner | Jupp Schürkamp, Dr. Leonore Stüven, Vitus Weidacher |
| 48 | Reise jeden Monat, Knopf „Schwäche angreifen“ | Vier Reden, den Knopf gibt es bewusst nicht |
| 48 | höchstens etwa 6 Punkte Einfluss | Gilt für Reden und Vorwürfe. Das Radioduell zählt zusätzlich |
| 48 | Wer schlecht regiert, verliert meist | Wer der Beraterin folgt, aber schlecht entscheidet, verliert im Test nur 16 von 32 Wahlen. Mit gemischten Entscheidungen gewinnt man 32 von 32, und die Gegenseite macht es kaum knapper (59,0 statt 59,4 %) |
| 35 | Kleinstadt und Firma mit Namen, Anspielungen auf alte Spiele | Der Plan nennt keine Namen, die Anspielungen sind noch nicht gebaut |
| 45 | Erkennbare Parodie-Figuren | Absichtlich unkenntlich gemacht, damit niemand Echtes gemeint ist |

## Neue Pakete für alles, was fehlt

Diese Pakete stehen seit dem 30.12.2026 auch in `PLAN.md`, Abschnitt 10. Umfang und Texte sind Vorschläge.

| Nr. | Paket | Fertig, wenn ... | Braucht vorher |
|---|---|---|---|
| V1.27 (gebaut) | Krieg in der Westdeutschland-Partie | nach der ersten Wahl die Frage nach einer eigenen Armee kommt, ein Ja mit Zustimmung der Westmächte Soldaten, Kosten und Streit im Land bringt, ein Grenzstreit mit sichtbarem Grund zum Feldzug werden kann, der dieselben Regeln wie im Testlauf Europa nutzt, das Land währenddessen weiterläuft und man den Krieg auch vermeiden kann | 4.1 bis 4.4, 4.10, 4.21, V1.25 |
| V1.29 | Baubare und angreifbare Infrastruktur (Kapitel 24, 40 und 62, vom Auftraggeber am 31.12.2026 vorgezogen) | man Stromleitungen, Bahnstrecken und Pipelines mit zwei Klicks baut, ein Ausfall nur die Gegend trifft, Sabotage und Angriff Anzeichen haben, zweite Leitung, Wachen und Lager schützen, der Minister repariert und für den Gegner dasselbe gilt | V1.27 |
| N4 | Urteil der Geschichte (Kapitel 12) | am Ende jeder Amtszeit, bei Abwahl und bei Sturz ein Urteil wie „Reformer“ dasteht, das mindestens zwei echte Gründe aus der Chronik nennt und im Geschichtsbuch bleibt, in beiden Partien. Der Nachfolger kommt mit 6b.7 | gebaut |
| 4.23 | Militärakademie (Kapitel 62) | man einen Schwerpunkt wählt (Angriff, Verteidigung, Täuschung), neue Generäle ihn mitbringen, ein Wechsel Jahre dauert und jeder Schwerpunkt in Testgefechten gegen einen anderen verliert | 4.9, 4.22 |
| 6b.13 | Start als eingesetzter Machthaber (Kapitel 3) | man im Testlauf Europa ein Land mit Diktatur übernimmt, dort ohne Wahl, aber mit den Stützen Militär, Partei und Volk regiert, ein Putsch sich ankündigt und beide Wege in Testpartien etwa gleich lange halten | 6b.1, 6b.4 |
| 7.17 | Steueroasen (Kapitel 59) | ein kleiner Staat messbar Geld aus großen anzieht und man es dulden, bekämpfen oder selbst nutzen kann, jeder Weg mit Preis | 7.1, 7.6, 8.6 |
| 8.19 | Geheimbünde (Kapitel 60) | ein Bund an mindestens drei Hinweisen zu erkennen ist, man ihn beobachten, benutzen, ihm beitreten oder ihn zerschlagen kann und keiner mehr Einfluss hat als andere Akteure | 6a.2, 8.1 |
| 9.3 | Eigene Fahrzeuge entwerfen (Kapitel 62) | man je Fahrzeug einen von drei Schwerpunkten wählt (Schutz, Tempo, Kosten), jeder Entwurf im Test ein Gegenmittel hat und Bots dasselbe dürfen | 4.2, Forschung in Etappe 9 |
| 6a.11 | Ergänzung: Einweihungen (Kapitel 44) | ein großer Bau mit einer kleinen Szene eingeweiht wird, du Redner und Ort bestimmst und die Stimmung dort steigt. Der erste Fall ist das Großprojekt aus V1.25 | V1.25 |

**Geklärt und gebaut bei V1.27:** Gekämpft wird auf der Heimatkarte in Ostbayern gegen das Zwischenland, ein erfundenes Gebiet zwischen den Linien, und das Land läuft weiter. Die Armee kommt mit der Frage nach dem ersten Wahlsieg, der Streit beginnt zwei Monate nach dem Ja. Ohne Schuss endet er durch langes Reden, Freikaufen, Nachgeben oder eine Übergabe. Danach ist es nicht einfach vorbei: Halmstätt schreibt einen Brief, die Zeitung besucht ihn im Waagehaus, und auf der Karte ist im Wald wieder Betrieb. Offen ist die Probe mit einem Neuling.

**Pakete, die noch zugeschnitten werden müssen:** 100 geplante Punkte haben nur eine Etappe. Die meisten liegen in Etappe 9 (31), Etappe 10 (25), Etappe 11 (8), Etappe 12 (13) und Etappe 13 (4). Etappe 9 hat bisher nur die beiden Pakete zur Atomkrise, 10 bis 12 haben gar keine. Aus Etappe 5 sind Radarstation, Marinestützpunkt und Marionettenregierung noch keinem Paket zugeordnet.

## Reihenfolge nach Spielspaß

Jeder Schritt ist für sich spielbar. Die Schritte 1 bis 4b stehen fest, ab Schritt 5 ist es ein Vorschlag. Er zieht vor, was man sofort spürt, und weicht damit von der Reihenfolge der Etappen in `PLAN.md` ab.

### Steht fest

| Schritt | Was | Was du dann spielen kannst | Pakete |
|---|---|---|---|
| 1 | **Kabinett und Ruhe, dazu neue Musik (gebaut)** | Du stellst drei Minister ein, gibst ihnen Aufgaben und wirst seltener gefragt. Die Musik wechselt öfter und nervt nicht mehr | V1.28 mit Teilen von 6a.2, 6a.3 und 6a.12. Offen sind N2 und V1.24 |
| 2 | **Stadtschlacht um Wien (gebaut)** | Ein Gefecht von 5 bis 8 Minuten direkt aus dem Menü, als Angreifer oder Verteidiger | 4.6, erster Teil |
| 3 | **Feldzug 1954 (gebaut)** | Ein ganzer Krieg im eigenen Land direkt aus dem Menü: Kriegsrat, ein General mit Aufträgen, Front, Nachschub, Kriegswille, Frieden am Tisch und eine Bilanz. Danach regierst du weiter | Vorgezogene Teile von 4.3, 4.4, 4.9, 4.10, 4.13, 4.20 und 4.21 |
| 3a | **Feldzug, erster Schritt: Armeen** | Im Testlauf Europa Truppen ausbilden, auf der Karte bewegen, angreifen, Dörfer nehmen, einem General die Front geben | 4.1 bis 4.4, 4.9, 4.14 |
| 3b | **Feldzug, zweiter Schritt: Krieg mit Anfang und Ende** | Streit, Ultimatum, Kriegsziel, Gegner mit eigenem Plan und ein Frieden, den du selbst aushandelst | 4.15, 4.20, 4.10, 4.11, in dieser Folge |
| 3c | **Feldzug, dritter Schritt: ein ganzer Krieg** | Front halten, eine Hauptstadt nehmen und besetzen, zwischendurch Schlachten wie in Wien selbst führen | 4.5, 4.12, 4.13, 4.21 und der zweite Teil von 4.6 |
| 4 | **Krieg in der Westdeutschland-Partie** | Nach der ersten Wahl entscheidest du über eine eigene Armee. Danach kann es ernst werden, oder du verhinderst es | **V1.27 (gebaut)** mit der Armeefrage aus V1.25 |
| 4b | **Infrastruktur, die man baut und schützt** | Leitungen, Bahn und Pipelines ziehen, eigene Knoten sichern und die Engpässe des Gegners treffen | **V1.29 (neu)** mit Teilen von 5b.3, 7.12 und 8.13 |

### Vorschlag für danach

| Schritt | Was | Was du dann spielen kannst | Pakete |
|---|---|---|---|
| 5 | **Die Partie geht nach der Wahl weiter** | Zweite Amtszeit mit großem Bauprojekt samt Einweihung, oder zwölf Monate Opposition und Rückkehr. Am Ende jeder Amtszeit urteilt die Geschichte über dich | V1.25 und **N4 (neu)** sind gebaut. Offen sind V1.26 und der Rest von V1.24 |
| 6 | **Schlachten mit Tiefe** | Einkesseln, aushungern, lange Kämpfe um große Städte, Gefangene, berühmte Verbände, Flanken und Hinterhalte, eigene Offiziersschule | 4.7, 4.8, 4.16 bis 4.19, 4.22, **4.23 (neu)** |
| 7 | **Volles Kabinett und lebendiges Büro** | Alle sechs Ämter, Freunde und Rivalen am Tisch, Blick aus dem Fenster, Telefon, Besucher, kleine Zeichen auf der Karte | Rest von 6a.2, 6a.3 und 6a.12, dazu 6a.1, N1, N3 |
| 8 | **Gipfel und Rivalen** | Du sitzt anderen Staatschefs gegenüber, handelst, drohst, schließt Bündnisse. Erst mit den acht Staaten, die es schon gibt | 5a.3, 5a.6, 5a.7, 5a.9 |
| 9 | **Geheimdienst** | Agenten auswählen, Aufträge freigeben, erpressen, sabotieren, Maulwürfe finden, Geheimbünde beobachten | 8.1 bis 8.5, 8.13 bis 8.15, **8.19 (neu)** |
| 10 | **Straße, Presse und Skandale** | Protest wächst in Stufen, Reden vom Balkon, Skandale im Kabinett, Reisen und Staatsbesuche | 6a.4 bis 6a.11 |
| 11 | **Vom Demokraten zum Diktator und zurück** | Versuchung, Selbstputsch, Gerichte, Geheimpolizei, Nachfolger. Dazu der Start als eingesetzter Machthaber | 6b.1 bis 6b.4, 6b.7, 6b.12, **6b.13 (neu)** |
| 12 | **Die ganze Welt** | Rund 80 Länder auf der echten Karte, jedes mit eigener Lage, dazu die überzeichneten Staatschefs | 5a.1, 5a.2, 5a.4, 5a.5, 5a.8, 5a.10 bis 5a.14 |
| 13 | **Meere, Luft und Kolonien** | Flotten, Landungen, alle übrigen Einheiten, Wetter, Söldner, Grenzen und Flüchtlinge | 5b.1 bis 5b.12, 6b.5, 6b.6 |
| 14 | **Gestürzt und zurück** | Privatvermögen, Auslandskonto, Exil, Leben als Rebell und Rückkehr an die Macht | 8.6 bis 8.12, 8.16 bis 8.18, 6b.8 bis 6b.11 |
| 15 | **Geld und Wirtschaft** | Haushaltsstreit, Inflation, Konzerne, Handelskrieg, Bahn und Autobahn selbst planen, Steueroasen | 7.1 bis 7.16, **7.17 (neu)** |
| 16 | **Technik, Mond und Atomkrise** | Jahrzehnte sehen verschieden aus, Wettlauf zum Mond, Krise am heißen Draht, eigene Fahrzeuge entwerfen | 9.1, 9.2, **9.3 (neu)**, übrige Etappe 9 |
| 17 | **Kulturen, Föderationen, Bürgerkrieg** | Reiche zerfallen, neue Staaten entstehen, Weltspiele und Stars | Etappe 10, braucht noch Pakete |
| 18 | **Große belebte Städte und Feinschliff** | Hauptstädte mit Tagesablauf, eindrucksvolle Schlachten, Zeitraffer, Fotos, Ruhmeshalle, Englisch | Etappen 11 und 12, brauchen noch Pakete |
| 19 | **Die Zeit nach 1990** | Netz, Drohnen, Klima, Spiel mit der nächsten Generation | 13.1 bis 13.5, übrige Etappe 13 |

**Warum so?**

- Schritt 5 kommt direkt nach dem Krieg, weil nach der ersten Wahl heute wenig Neues kommt. Wer weiterspielt, braucht neue Ziele
- Schritte 6 bis 9 bauen auf Krieg und Kabinett auf und bringen am schnellsten neue Spannung. Gipfel und Geheimdienst gehen mit den acht Staaten, die es schon gibt, und müssen nicht auf die ganze Welt warten
- Die ganze Welt kommt erst in Schritt 12. Sie ist sehr groß, und vorher lohnt es sich mehr, wenn die Gegner klug verhandeln und kämpfen
- Geld und Wirtschaft kommen spät, weil sie viel Verwaltung bringen. Einzelne Teile wie Autobahn und Wahrzeichen lassen sich vorziehen
- Die Atomkrise 9.1 ist eine abgeschlossene Szene. Sie ließe sich wie Wien früher aus dem Menü spielbar machen

Nach jedem Schritt spielst du eine Partie, dann wird die Reihenfolge neu geprüft.

## Was nicht geprüft ist

- Das Spiel wurde für diesen Abgleich nicht gestartet und kein Test ausgeführt. Ausnahme sind die Zeilen zum Gefecht um Wien, das wurde gespielt. „Gebaut“ heißt: Datei, Funktion oder Test ist da. Die Testzahlen stammen aus `REGELN.md`, Abschnitt 10
- Der Code wurde mit Suchläufen und Ausschnitten geprüft, nicht Zeile für Zeile. Wo „nicht gefunden“ steht, kann etwas unter anderem Namen vorhanden sein
- „Geplant“ heißt, dass der Kern der Idee in `PLAN.md` oder einem Fachpapier steht. Nicht jede kleine Einzelheit kommt dort wörtlich vor, die Leuchtraketen aus Kapitel 39 zum Beispiel nicht
- „Im Bau“ stützt sich auf die Vorgaben für das Kabinett, nicht auf fertigen Code
- Ob ein neuer Spieler ohne Hilfe bis zur Wahl kommt, hat noch niemand ausprobiert (V1.11, V1.12)
- Die Abhängigkeiten in der Reihenfolge sind aus den Paketbeschreibungen gelesen, nicht technisch erprobt
- Die Ideensammlung im Zweig `cursor/ideen-2026-12-29` ist wortgleich mit der hier. Es fehlt kein Kapitel
