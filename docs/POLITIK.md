# Politik: Macht, Volk, Presse und Diplomatie

Alle Werte sind ungetestete Startwerte. Büro, Minister, Ämter und Haushalt stehen in `STAAT.md`.

Parteien, Politiker und Medien sind erfunden. Diktatur, Wahlbetrug und Unterdrückung sind Entscheidungen im Spiel, die immer Folgen haben. Belohnt werden sie nie auf Dauer.

## 1. Zwei Wege zur Macht

Beim Start wählst du, wie du an die Macht gekommen bist. Das geht in jedem Land.

| | Demokratie | Diktatur |
|---|---|---|
| Du bist | gewählt | eingesetzt |
| Gesetze | Parlament, 3 Monate bis zur Abstimmung | Dekret, sofort in Kraft |
| Volle Wirkung | nach 6 Monaten | nach 6 Monaten |
| Wahl | die erste nach 30 Monaten, danach alle 48 | keine |
| Du verlierst die Macht durch | Abwahl, Umsturz, ab Etappe 6 auch Misstrauensvotum | Putsch, Umsturz |
| Zustimmung am Start | 56 | 50 |
| Beziehungen am Start | wie im Szenario | zu Demokratien − 10 |
| Was du weißt | Umfragen stimmen | Umfragen sind geschönt (ab Etappe 6) |

Beide Wege müssen sich lohnen. Keiner ist einfach der bessere: In der Demokratie musst du überzeugen, in der Diktatur musst du aufpassen.

Was Etappe 3 davon baut, steht mit den gültigen Zahlen in `src/werte`. Weicht diese Datei ab, gilt der Code.

### Machtstützen in der Diktatur

Ohne Wahl trägt dich der **Rückhalt** deiner drei Stützen, je 0 bis 100:

| Stütze | Gewicht | Will | Folgt in Etappe 3 der Stimmung von |
|---|---|---|---|
| Militär | 50 % | Sold, Waffen, Ansehen | Patrioten |
| Wirtschaft | 30 % | niedrige Steuern, Aufträge | Unternehmern |
| Volk | 20 % | Brot, Arbeit, Ruhe | allen Gruppen zusammen |

| Rückhalt | Was geschieht |
|---|---|
| ab 40 | ruhig |
| unter 40 | Gerüchte, eine Stütze stellt Forderungen |
| unter 30 | Verschwörung. Du erfährst, wer unzufrieden ist und warum |
| unter 22, 5 Monate lang | Putsch |

- **Zuwendung:** 40 Geld heben eine Stütze um 8 Punkte, je Stütze höchstens alle 6 Monate. Jede Wiederholung wirkt schwächer, wenn die Ursache bleibt
- Der Geheimdienst ist keine eigene Stütze. Er wacht über die drei, und sein Chef kann selbst zur Gefahr werden (`STAAT.md`, Abschnitt 5)
- **Umsturz** droht in beiden Staatsformen: Liegt die Zustimmung 5 Monate lang unter 22, stürmt das Volk den Regierungssitz

### Abgewählt oder gestürzt

Die Partie endet nicht. Du bekommst ein **Urteil der Geschichte** über deine Amtszeit, zum Beispiel Reformer, Baumeister, Tyrann oder Kriegstreiber, mit Begründung. Danach spielst du mit einem Nachfolger weiter. Land, Schulden und Verträge bleiben, die Zustimmung beginnt bei 50. Ab Etappe 6 hängt sie davon ab, wie gut er vorbereitet ist.

### Nachfolger aufbauen (Etappe 6)

- **Alter:** Ein Anführer beginnt mit 50 Jahren. Ab 65 kann er krank werden und sterben. Das kündigt sich mindestens 6 Monate vorher an. Zurücktreten kannst du jederzeit
- **Aufbau:** Du förderst jemanden aus Partei oder Kabinett mit Posten, Auftritten und Erfolgen. Sein Ansehen wächst dadurch von 20 bis höchstens 100
- **Übergabe:** Ein gut vorbereiteter Nachfolger beginnt mit 60 Zustimmung, ein unbekannter mit 40
- **Demokratie:** Die Partei stellt ihn auf, die nächste Wahl bestätigt ihn oder nicht
- **Diktatur:** Du bestimmst ihn selbst. Ab 60 Ansehen wird er ungeduldig, wenn seine Loyalität sinkt (`STAAT.md`, Abschnitt 5). Fehlt ein Nachfolger, streiten die Machtstützen, und der Rückhalt beginnt 15 Punkte tiefer

### Die Staatsform wechseln (Etappe 6)

Es gibt keinen Knopf „Diktator werden“. Die Staatsform ergibt sich aus deinen Gesetzen: Wer Presse, Wahlen und Parlament Schritt für Schritt beschneidet, landet erst in der gelenkten Demokratie und dann in der Diktatur.

Der Weg zurück führt über freie Wahlen und Pressefreiheit. Er bringt Ansehen, ist aber riskant, solange alte Taten nicht aufgearbeitet sind.

## 2. Parlament

100 Sitze, fünf erfundene Parteien. Sie heißen in jedem Land gleich, damit du sie wiedererkennst. Die Sitze folgen dem Wahlergebnis, ihre Wähler kommen aus den Gruppen des Volkes.

| Partei | Wähler vor allem | Will | Sitze zu Beginn |
|---|---|---|---|
| Aufbaubund (deine Partei) | gemischt | Stabilität, Wiederaufbau | 35 |
| Bund der Arbeit | Arbeiter | Löhne, Rente, Wohnraum | 20 |
| Ordnungsliga | Patrioten | Armee, Grenzen, Stärke | 18 |
| Freie Wirtschaft | Unternehmer | niedrige Steuern, Handel | 17 |
| Bürgerkreis | Bürgerbewegung | Presse, Bildung, Frieden | 10 |

**Mehrheiten:** Gesetze brauchen 51 Stimmen, Verfassungsänderungen 67. Du startest also ohne eigene Mehrheit und brauchst Partner.

### Vom Vorschlag zum Gesetz
1. **Entwurf:** Du siehst sofort, wer dafür und dagegen ist und warum
2. **Verhandlung (3 Monate):** Partner gewinnen
3. **Abstimmung:** Parteien stimmen meist geschlossen, bei Streit teilt sich eine Fraktion
4. **Prüfung:** Das Verfassungsgericht kann Gesetze kippen, die Grundrechte verletzen
5. **Wirkung:** voll nach 6 Monaten

### Haltung einer Partei

**Haltung = Programm (−40 bis +40) + Wählerstimmung (−20 bis +20) + Zugeständnisse (bis +25) + Druck (bis +20)**

Über 0 stimmt sie zu. Von −15 bis 0 stimmt die Hälfte der Fraktion zu. Darunter lehnt sie ab.

**Beispiel Wehrpflicht:** Aufbaubund stimmt zu (35), Ordnungsliga auch (18). Das sind 53 Stimmen, das Gesetz geht durch. Bürgerkreis und Bund der Arbeit rufen danach zu Protesten auf.

### Stimmen gewinnen
- **Kompromiss:** Gesetz abschwächen
- **Tausch:** Zustimmung gegen ein anderes Gesetz
- **Posten:** Ministerium gegen Koalition
- **Rede an das Volk:** erhöht den Druck der Wähler auf die Partei
- **Bestechung oder Erpressung:** wirkt schnell, liefert der Presse aber einen Skandal

### Wenn es kippt
- **Koalitionsbruch:** Bei drei gebrochenen Zusagen geht der Partner
- **Misstrauensvotum:** 51 Stimmen gegen dich führen zu Neuwahlen in 3 Monaten
- **Untersuchungsausschuss:** arbeitet nach einem Skandal 6 Monate lang und findet mit der Zeit mehr heraus
- **Parlament auflösen:** in der Demokratie einmal je Amtszeit für Neuwahlen, dauerhaft nur auf dem Weg zur Diktatur

In der Diktatur bleibt das Parlament als Kulisse bestehen. Es stimmt immer zu und warnt dich deshalb nie.

## 3. Das Volk

Man kann nie alle zufriedenstellen. Du musst wählen, auf wen du baust.

### Gruppen

Zurzeit kennt das Spiel vier Gruppen. Mit Etappe 6 teilen sie sich in acht, ohne dass sich die Gewichte verschieben:

| Vier Gruppen | Acht Gruppen | Anteil | Wünscht sich | Fürchtet | Wählt vor allem |
|---|---|---|---|---|---|
| Arbeiter (40 %) | Arbeiter | 25 % | Lohn, Wohnung, Güter | Entlassung, Preise | Bund der Arbeit |
| | Bauern | 15 % | faire Preise, Land, Maschinen | billige Einfuhr, Enteignung | Aufbaubund, Ordnungsliga |
| Unternehmer (20 %) | Unternehmer | 8 % | niedrige Steuern, offene Märkte | Verstaatlichung, Streik | Freie Wirtschaft |
| | Beamte | 12 % | sichere Stellen, Ordnung | Sparprogramm, Säuberung | Aufbaubund, Freie Wirtschaft |
| Patrioten (20 %) | Soldaten | 5 % | Sold, Ausrüstung, Achtung | sinnlose Kriege, Kürzung | Ordnungsliga |
| | Gläubige | 15 % | Tradition, Familie, Schulen | Verbote, Sittenverfall | Ordnungsliga, Aufbaubund |
| Bürgerbewegung (20 %) | Studenten | 8 % | Freiheit, Bildung, Frieden | Zensur, Wehrpflicht | Bürgerkreis, Bund der Arbeit |
| | Minderheiten | 12 % | Gleichstellung, eigene Sprache | Unterdrückung, Vertreibung | Bürgerkreis |

Die Anteile sind ein Mittelwert und unterscheiden sich je Land und Region: Polen hat mehr Bauern und Gläubige, Großbritannien mehr Arbeiter und Beamte. Jeder zählt zu der Gruppe, die seine Haltung am stärksten prägt.

### Stimmung je Region (Etappe 6)

Jede Region hat eine eigene Stimmung aus ihren Gruppen und dem, was vor Ort geschieht: Arbeit, Versorgung, Ämter, Krieg in der Nähe. Die Karte zeigt sie als Farbe und mit einem Zeichen.

| Stimmung | Auf der Karte | Bedeutung |
|---|---|---|
| ab 65 | Fahne | feiert dich, zahlt gern, neue Leute ziehen zu |
| 45 bis 64 | ohne Zeichen | ruhig |
| 27 bis 44 | Transparent | unzufrieden, Protest möglich |
| unter 27 | Faust | Streik und mehr (Abschnitt 5) |
| unter 27 und eigene Kultur | gerissene Kette | will sich abspalten (`WELT.md`, Abschnitt 11) |

Zu jedem Wert siehst du die Gründe mit Zahlen.

## 4. Wahlen

### Wahlkampf (Etappe 6)

Er beginnt 6 Monate vor der Wahl. Zwei Auftritte im Monat sind möglich:

| Mittel | Kosten | Wirkung |
|---|---|---|
| Rede im Radio | 40 Geld | + 4 bei einer Gruppe deiner Wahl |
| Besuch in einer Region | 15 Geld | + 5 in dieser Region, 3 Monate lang |
| Versprechen | keine | + 8 sofort, gehalten + 7, gebrochen − 13 |
| Wahlgeschenk | 60 Geld | + 6 bei einer Gruppe, jedes weitere wirkt halb |
| Angriff auf den Gegner | 20 Geld | − 4 beim Gegner, ohne Beleg − 6 bei dir |

Ein Versprechen hat eine Frist von 10 Monaten. Gebrochene merkt sich das Volk, und die Presse druckt sie im nächsten Wahlkampf noch einmal.

Du bleibst im Amt, wenn du am Wahltag mindestens 50 % erreichst, allein oder mit Partnern.

### Wahlbetrug (Etappe 6)

Betrug ist möglich und hinterlässt Spuren:

| Mittel | Bringt | Spur |
|---|---|---|
| Opposition behindern (Säle, Papier, Sendezeit) | + 3 Punkte | 10 |
| Stimmen fälschen | + 1 bis + 10 Punkte | 6 je Punkt |
| Eine Partei verbieten | ihre Sitze werden frei | offen sichtbar |

Freie Presse findet Spuren ab 20, gelenkte ab 50. Fliegt es auf: Zustimmung − 15, sofort Demonstrationen, Ansehen − 15, Sanktionen möglich. Verbotene Parteien arbeiten im Untergrund weiter. Jeder Betrug rückt dein Land näher an die Diktatur.

## 5. Protest und Unterdrückung (Etappe 6)

### Proteste in Stufen

| Stufe | Auslöser in Region oder Gruppe | Wirkung |
|---|---|---|
| Unmut | unter 45 | Leserbriefe, Gerüchte |
| Demonstration | unter 38, 2 Monate lang | andere Gruppen werden angesteckt, die Presse berichtet |
| Streik | unter 27, 3 Monate lang | Betriebe arbeiten halb so schnell |
| Aufstand | unter 22, 5 Monate lang | Region zahlt nichts, Ämter fallen aus |
| Revolution | Aufstand in der Hauptstadt oder in drei Regionen | Regierung stürzt, wenn das Militär nicht zu dir steht |

Jede Stufe kündigt sich mindestens einen Monat vorher an. Eine Stufe überspringen Proteste nur nach Gewalt gegen Demonstranten.

| Reaktion | Sofort | Später |
|---|---|---|
| Nachgeben | eine Stufe zurück | andere Gruppen fordern auch etwas |
| Verhandeln | Protest ruht 2 Monate | gelingt nur mit einem echten Angebot |
| Niederschlagen | Protest endet | Stimmung − 10 in der Region, Urteil der Welt + 10, Untergrund + 15. Tote sind ein Skandal |

### Geheimpolizei

Es gibt sie nur in der Diktatur. Wer sie in der Demokratie heimlich aufbaut, riskiert einen Skandal. Sie erzeugt **Angst** (0 bis 100):

- Je 10 Angst liegen alle Schwellen in der Protesttabelle 2 Punkte tiefer. Nach außen wird es ruhiger
- Die Stimmung selbst steigt dadurch nie. Du siehst nur noch geschönte Zahlen, die wahren kennt ein guter Geheimdienst
- Ab 30 Angst wächst der **Untergrund** jeden Monat um 1, ab 60 um 3. Er druckt Flugblätter, hilft Rebellen und bekommt Geld aus dem Ausland (`WELT.md`, Abschnitt 12)
- Ab 50 Angst wandern Fachkräfte ab, und Demokratien kühlen die Beziehungen ab
- Sinkt die Angst, brechen gestaute Proteste auf. Langsam lockern ist sicherer als plötzlich

Gewalt gegen das eigene Volk kauft Zeit, nie Zustimmung.

## 6. Presse

Jedes Land hat eigene Medien mit eigener Richtung. Sie berichten über dasselbe Ereignis unterschiedlich, je nach Leserschaft und Besitzer.

| Medium | Reichweite | Haltung |
|---|---|---|
| Staatsrundfunk | sehr groß | folgt der Regierung, je stärker du eingreifst |
| Tagesblatt | groß | sachlich, prüft Fakten |
| Boulevard | groß | laut, verstärkt Angst und Stolz |
| Wirtschaftszeitung | klein | wirkt stark auf Unternehmer und Kredite |
| Untergrundblatt | klein | entsteht nur bei Zensur, dafür hohes Vertrauen |

**Beispiel, Verlust eines Trägers:**
- Staatsrundfunk: „Unsere Marine leistet Widerstand“
- Tagesblatt: „Flugzeugträger gesunken, Regierung schweigt zu Opfern“
- Boulevard: „Wer hat unsere Jungs in den Tod geschickt?“
- Wirtschaftszeitung: „Börse bricht nach Verlust der Flotte ein“

Schlagzeilen entstehen aus Textbausteinen, passend zu Ereignis, Medium und Pressefreiheit. Dafür braucht das Spiel keine KI und kein Internet.

### Wirkung
**Wirkung = Reichweite × Vertrauen × Stärke des Ereignisses**

- Freie Presse deckt deine Fehler auf, warnt dich aber früh vor Problemen
- Gelenkte Presse schützt kurz und verliert Vertrauen
- Zensur lässt Gerüchte wachsen. Je größer die Lücke zwischen Bericht und Alltag, desto härter der spätere Einbruch
- Auslandssender erreichen auch dein Volk, und deine Sender erreichen andere

### Umgang mit Journalisten

Journalisten sind Figuren mit Namen, Haltung und Gedächtnis.

| Mittel | Wirkung | Risiko |
|---|---|---|
| Umwerben (Interview, exklusive Nachricht) | Haltung + 5 | andere Blätter fühlen sich übergangen |
| Bestechen | schreibt 12 Monate freundlich | fliegt es auf: Skandal und Vertrauensverlust |
| Verklagen | Bericht ruht 3 Monate | ohne gute Gründe verlierst du, und alle lesen ihn |
| Einschüchtern | manche geben auf | manche werden zum Symbol |
| Blatt verbieten | verschwindet sofort | ein Untergrundblatt entsteht, Ansehen − 8 |

### Propaganda

| Epoche | Medium | Erreicht vom Volk |
|---|---|---|
| ab 1950 | Radio | 60 % |
| ab 1960 | Fernsehen | bis 85 % |
| ab 1990 | Internet | bis 95 %, aber auch jeder andere kann senden |

Eine Kampagne kostet 50 Geld und hebt die Stimmung einer Gruppe um 6. Jede weitere innerhalb von 12 Monaten wirkt 40 % schwächer. Ab der vierten im Jahr kippt es: Das Volk wird misstrauisch, das Vertrauen in alle Sender sinkt um 5. Propaganda gegen das, was jeder sieht, wirkt von Anfang an umgekehrt.

### Skandale
Jeder Skandal durchläuft Stufen: Gerücht → Recherche → Enthüllung → Ausschuss → Folgen.

Auf jeder Stufe kannst du zugeben, schweigen, leugnen, ablenken oder einen Verantwortlichen opfern. Früh zugeben kostet wenig. Leugnen kostet nichts, bis der Beweis kommt, dann doppelt.

## 7. Diplomatie

### Gipfeltreffen

Verhandelt wird am Tisch, mit einem oder mehreren Staatschefs. Die Vorbereitung dauert 2 Monate.

- Jeder Staatschef hat eine **Persönlichkeit** (stolz, vorsichtig, listig, herzlich, misstrauisch), **zwei Ziele** und einen **Schmerzpunkt**, über den er nicht spricht
- Eine Runde ist Angebot, Gegenangebot, Drohung, Pause oder Abbruch. Nach 3 bis 6 Runden ist die Geduld am Ende
- Er sagt dir, was ihm fehlt. Schmerzpunkte findest du durch Fragen, Fehler oder den Geheimdienst
- Ein geplatzter Gipfel kostet beide Ansehen, ein guter hebt die Beziehung um 10

### Alles ist verhandelbar

Waren, Geld, Kredite, Verträge, Stützpunkte, Handelsrechte, Anerkennung, Stimmen im Weltrat, Gebiet, Gefangene, Technik, Geheimnisse und Durchfahrt. Zum Beispiel Öl gegen Waffen, Kredite gegen Stützpunkte, Anerkennung gegen Handelsrechte oder Gefangene gegen Gebiet.

Bots bewerten jedes Paket nach Nutzen, Vertrauen und Abhängigkeit. Viele kleine schlechte Deals können sie nicht ausnehmen.

### Vertrauen und Gedächtnis

Jeder Staat merkt sich, was du getan hast, und nennt den Grund. Bots merken es sich auch untereinander. Vertrauen läuft von 0 bis 100 und beginnt bei 50.

| Ereignis | Beim Betroffenen | Bei allen, die davon erfahren |
|---|---|---|
| Vertrag ein Jahr gehalten | + 3 | + 0,5 |
| Hilfe in der Not | + 10 | + 2 |
| Vertrag mit Frist gekündigt | − 3 | 0 |
| Vertrag gebrochen | − 30 | − 10 |
| Geheimvertrag aufgeflogen | − 5 | − 10, bei Verbündeten − 20 |
| Erpresst | − 25 | 0, bis es herauskommt |

Unter 30 Vertrauen verlangt ein Staat Vorkasse und zahlt 20 % weniger. Ab 70 gibt er Kredit und verzeiht eine Verspätung. Vergessen dauert Jahre: 1 Punkt alle 6 Monate zurück zur Mitte.

### Geheime Verträge (Etappe 8)

Öffentlich Gegner, heimlich Partner. Ein Geheimvertrag wirkt sofort und umgeht das Parlament. Jedes Jahr hinterlässt er 5 Spuren, bei großen Lieferungen mehr. Fliegt er auf, folgen ein Skandal zu Hause und Misstrauen bei Verbündeten.

### Erpressung (Etappe 8)

Der Geheimdienst kann belastendes Material über einen Staatschef finden: Korruption, eine Affäre, Verbrechen im Krieg. Damit kannst du eine Forderung stellen. Er gibt nach, geht selbst an die Öffentlichkeit oder rächt sich. Eine kleine Forderung gelingt meist, eine zweite selten, eine dritte macht ihn zum Todfeind.

## 8. Spionage (Etappe 8)

Du führst den Geheimdienstchef, er führt die Agenten. Es gelten die drei Befehlsebenen aus `STAAT.md`, Abschnitt 6.

Jeder Agent hat **Tarnung** und **Können** (je 1 bis 5). Ausbildung und Kosten stehen in `REGELN.md`, Abschnitt 4. Vor jedem Auftrag siehst du Dauer, Erfolgschance und Risiko.

**Erfolgschance = 40 % + 10 % je Können − 10 % je Stufe der fremden Abwehr.** Je Monat im Einsatz steigt das Risiko, enttarnt zu werden, um 2 %, je Stufe Tarnung 0,3 % weniger.

| Auftrag | Dauer | Bringt | Wenn es auffliegt |
|---|---|---|---|
| Spionieren | 4 Monate | Truppen, Pläne, wahre Stimmung | Ausweisung, Beziehung − 8 |
| Belastendes Material suchen | 6 Monate | Grundlage für Erpressung | Beziehung − 15 |
| Politiker bestechen | 6 Monate | Stimme oder Vertrag | Skandal in beiden Ländern |
| Wissenschaftler abwerben, Überläufer holen | 8 Monate | Forschung kürzer, Pläne | Beziehung − 12 |
| Sabotieren | 8 Monate | ein Werk oder Projekt steht 6 Monate | Kriegsgrund für den Gegner |
| Wahl beeinflussen | 10 Monate | bis 5 Punkte für eine Partei | Sanktionen, die Partei verliert |
| Putsch unterstützen | 12 Monate | Rückhalt der fremden Regierung − 10 | Kriegsgrund, Urteil + 25 |

### Gegenspionage

Fremde Agenten sind auch in deinem Land. Hast du einen entdeckt, wählst du:

- **Ausweisen:** sauber, die Spannung steigt
- **Festnehmen:** Aussagen oder ein Austausch
- **Umdrehen:** Er arbeitet für dich und meldet nach Hause, was du willst. Die Gegenseite kann das merken und dich täuschen
- **Beobachten:** führt zu seinem Netz, bis dahin spioniert er weiter

### Mittel der Zeit

| Epoche | Mittel |
|---|---|
| 1950er | Agenten, Funker, tote Briefkästen |
| 1960er | Spionageflugzeuge, erste Satelliten |
| 1970er und 1980er | Satelliten, Abhören |
| ab 1990 | Netze abhören, Cyberangriffe |

## 9. Wie alles zusammenspielt

Ein Beispiel, das ohne festes Drehbuch entstehen kann. Du regierst Österreich als Demokrat:

1. Öl wird knapp, du schließt ein geheimes Abkommen mit der Sowjetunion
2. Das Tagesblatt bekommt einen Hinweis, vielleicht von einem westlichen Geheimdienst
3. Du leugnest. Die Enthüllung folgt, der Bürgerkreis verlässt die Koalition
4. Ein Misstrauensvotum droht. Du kannst verhandeln, zurücktreten und neu wählen lassen oder den Notstand ausrufen
5. Der Notstand rettet dein Amt, aber die Westmächte prüfen Sanktionen, und dein Innenminister bekommt Zweifel

## 10. Reihenfolge beim Bauen

- **Etappe 2:** Parteien, Abstimmungen, Koalition, Wahlen, einfache Schlagzeilen
- **Etappe 3:** Startwahl Demokratie oder Diktatur, Dekrete, Machtstützen und Putschgefahr, Urteil der Geschichte und Nachfolger
- **Etappe 5:** Gipfeltreffen, Deals aus allem, Vertrauen und Gedächtnis
- **Etappe 6:** Wechsel der Staatsform, Nachfolger aufbauen, acht Gruppen, Stimmung je Region, Wahlkampf und Wahlbetrug, Proteste in Stufen, Geheimpolizei, Skandale, Zensur, Untergrund, Ausschuss, Gericht, Misstrauensvotum, Auslandssender
- **Etappe 8:** Agenten, Erpressung, geheime Verträge und Gegenspionage. Neue Mittel folgen der Technik in Etappe 9 und 13
