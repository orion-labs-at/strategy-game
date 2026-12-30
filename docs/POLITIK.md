# Politik: Macht, Volk, Presse und Diplomatie

Alle Werte sind ungetestete Startwerte. Büro, Minister, Delegieren, Ämter und Haushalt stehen in `STAAT.md`.

Parteien, Politiker und Medien sind erfunden. Diktatur, Wahlbetrug und Unterdrückung sind Entscheidungen im Spiel, die immer Folgen haben. Belohnt werden sie nie auf Dauer.

## 1. Zwei Wege zur Macht

Beim Start wählst du, wie du an die Macht gekommen bist. Das geht in jedem Land, nur Westdeutschland 1950 (V1) spielst du immer als Demokratie.

| | Demokratie | Diktatur |
|---|---|---|
| Du bist | gewählt | eingesetzt |
| Gesetze | Parlament, 3 Monate bis zur Abstimmung | Dekret, sofort in Kraft |
| Volle Wirkung | nach 6 Monaten | nach 6 Monaten |
| Wahl | die erste nach 30 Monaten, danach alle 48 | keine |
| Du verlierst die Macht durch | Abwahl, Umsturz, ab Etappe 6 auch Misstrauensvotum | Putsch, Umsturz |
| Zustimmung am Start | 56, in Westdeutschland um 50 | 50 |
| Beziehungen am Start | wie im Szenario | zu Demokratien − 10 |
| Was du weißt | Umfragen stimmen | Umfragen sind geschönt (ab Etappe 6) |

Beide Wege müssen sich lohnen. Keiner ist einfach der bessere: In der Demokratie musst du überzeugen, in der Diktatur musst du aufpassen.

Was Etappe 3 davon baut, steht mit den gültigen Zahlen in `src/werte`. Weicht diese Datei ab, gilt der Code.

### Machtstützen in der Diktatur

Ohne Wahl trägt dich der **Rückhalt** deiner drei Stützen, je 0 bis 100:

| Stütze | Gewicht | Will | Folgt der Stimmung von |
|---|---|---|---|
| Militär | 50 % | Sold, Waffen, Ansehen | allen Gruppen zusammen, ab Etappe 6 den Soldaten |
| Wirtschaft | 30 % | niedrige Steuern, Aufträge | Unternehmern |
| Volk | 20 % | Brot, Arbeit, Ruhe | Arbeitern und Bauern, nach ihrer Größe |

| Rückhalt | Was geschieht |
|---|---|
| ab 40 | ruhig |
| unter 40 | Gerüchte, eine Stütze stellt Forderungen |
| unter 30 | Verschwörung. Du erfährst, wer unzufrieden ist und warum |
| unter 22, 5 Monate lang | Putsch |

- **Zuwendung:** 40 Geld heben eine Stütze um 8 Punkte, je Stütze höchstens alle 6 Monate. Jede Wiederholung wirkt schwächer, wenn die Ursache bleibt
- Der Geheimdienst ist keine eigene Stütze. Er wacht über die drei, und sein Chef kann selbst zur Gefahr werden (`STAAT.md`, Abschnitt 5)
- **Umsturz** droht in beiden Staatsformen: Liegt die Zustimmung 5 Monate lang unter 22, stürmt das Volk den Regierungssitz. Ab Etappe 6 ersetzt ihn die Revolution, die am Ende der sechs Proteststufen droht (Abschnitt 5)

Wer abgewählt oder gestürzt wird, verliert ein Amt, nicht die Partie. Wie es weitergeht, steht in Abschnitt 9.

### Vier Stufen der Staatsform (Etappe 6)

Nach dem Start gibt es keinen Knopf „Diktator werden“. Die Staatsform ergibt sich aus fünf Säulen. Jede zählt 2, 1 oder 0 Punkte:

| Säule | 2: frei | 1: eingeschränkt | 0: abgeschafft |
|---|---|---|---|
| Wahlen | frei und pünktlich | verschoben, behindert oder gefälscht | keine |
| Parlament | beschließt Gesetze und Haushalt | kurze Fristen, kaum Rechte | Kulisse |
| Presse | frei | unter Aufsicht | nur Staatsmedien |
| Gerichte | unabhängig | von dir besetzt | folgen Anweisungen |
| Parteien und Demonstrationen | erlaubt | nur mit Genehmigung | verboten |

| | Demokratie | Gelenkte Demokratie | Autoritärer Staat | Diktatur |
|---|---|---|---|---|
| Punkte | 8 bis 10 | 5 bis 7 | 2 bis 4 | 0 oder 1 |
| Gesetze | Parlament, 3 Monate | Parlament, 1 Monat | Dekret, sofort | Dekret, sofort |
| Wahl | frei | unfair, + 5 Punkte für dich | nur zugelassene Parteien, + 15 Punkte für dich | keine |
| Woran du hängst | Mehrheit und Wähler | Wähler und zahme Gerichte | Wähler und Machtstützen je zur Hälfte | Machtstützen und Angst |
| Du verlierst die Macht durch | Abwahl, Misstrauensvotum, Umsturz | Abwahl, Umsturz | Putsch, Umsturz, selten Abwahl | Putsch, Umsturz |
| Beziehungen zu Demokratien | unverändert | − 3 | − 7 | − 10 |

- Als Demokrat beginnst du mit 10 Punkten, als eingesetzter Machthaber mit 0
- Ohne Wahlen ist es höchstens ein autoritärer Staat, egal was sonst erlaubt ist
- Gesetze an den Säulen sind Verfassungsänderungen und brauchen 67 Stimmen. Notstand, Wahlbetrug und Volksabstimmung sind Abkürzungen mit eigenem Preis
- Vor jeder Entscheidung steht, ob sie eine Säule verändert und ob du damit eine Stufe wechselst. Niemand rutscht aus Versehen in die Diktatur
- Abbauen wirkt sofort. Wieder aufbauen dauert 6 Monate je Punkt, denn man muss dir erst glauben

Eine Anzeige mit fünf Säulen zeigt im Büro jederzeit, wie frei dein Staat ist.

Weitere Formen wie Monarchie mit Parlament, Militärjunta oder Einparteienstaat kommen später nur dazu, wenn sie sich spürbar anders spielen, also mehr ändern als der Stil einer Diktatur (siehe „Nach der Machtübernahme“).

### Übergänge haben Auslöser

| Auslöser | Wann er möglich ist | Was daraus wird |
|---|---|---|
| Notstand | Krieg, Aufstand, Katastrophe oder Bankrott. In der Demokratie muss das Parlament zustimmen | 6 Monate lang gelten Dekrete. Aufheben bringt + 5 Zustimmung, jede Verlängerung kostet einen Säulenpunkt |
| Putsch | Rückhalt oder Loyalität zu lange zu tief | Diktatur unter dem, der geputscht hat |
| Selbstputsch | Du regierst mit einem Parlament, und der Rückhalt des Militärs liegt bei mindestens 50 (Vorschlag) | Parlament und Wahlen fallen zugleich auf 0, die anderen drei Säulen je nachdem, wie du in der entscheidenden Nacht handelst (Vorschlag). Scheitert er, verlierst du das Amt |
| Revolution | Aufstand in der Hauptstadt oder in drei Regionen (Abschnitt 5) | Die stärkste Bewegung entscheidet: freie Wahlen in 6 Monaten oder ein autoritärer Staat |
| Wahlsieg einer radikalen Partei | Ihre wichtigste Wählergruppe lag 12 Monate lang unter 25 | Eine Partei wird radikal und will an zwei Säulen, als Partner ebenso wie als Sieger |
| Druck von außen | Niederlage, Besatzung, Auflagen für Kredite, Sanktionen | je nach Geber freie Wahlen oder eine gefügige Regierung |

Jeder Übergang ändert vier Dinge zugleich:

- **Parlament:** wird neu gewählt, entmachtet oder aufgelöst
- **Presse:** Blätter schließen oder tauchen wieder auf
- **Bündnisse:** Partner prüfen 3 Monate lang, ob du noch zu ihnen passt
- **Anerkennung:** Nach Putsch, Selbstputsch und Revolution entscheidet jeder Staat neu, ob er mit der Regierung verhandelt (`WELT.md`, Abschnitt 11)

### Vom Demokraten zum Diktator (Etappe 6b)

So spielen sich Säulen und Auslöser (`IDEEN-2026-12-29.md`, Kapitel 65, alle neuen Zahlen sind Startwerte).

**Die Versuchung:** Am Anfang steht ein echtes Problem: Das Parlament blockiert ein wichtiges Gesetz, eine Krise verlangt schnelles Handeln oder die Umfragen sagen eine Niederlage voraus. Ein Berater oder General bietet eine **Abkürzung** an.

- Sie löst das Problem sofort und kostet einen Säulenpunkt. Welche Säule das ist und ob du damit eine Stufe wechselst, steht vorher da
- Der ehrliche Weg steht daneben, mit Preis und Dauer. Ablehnen kostet nichts und ist die erste Antwort, die gilt, wenn du nicht reagierst
- Es kommt höchstens ein Angebot je Problem (Vorschlag)

**Drei Wege:**

| Weg | So geht er | Tempo | Widerstand |
|---|---|---|---|
| Schleichend | Säule für Säule, mit Mehrheiten, Volksabstimmungen und Abkürzungen. Einen Auslöser braucht er nicht | Jahre | gering, jeder Schritt wirkt klein |
| Über den Notstand | Eine Krise nutzen und den Notstand immer weiter verlängern. Das Ausrufen kostet noch keinen Punkt, jede Verlängerung einen | höchstens ein Punkt im halben Jahr | wächst mit jeder Verlängerung |
| Selbstputsch | Mit dem Militär das Parlament in einer Nacht entmachten | eine Nacht | am stärksten, im Land und im Ausland |

Solange ein Land keine eigene Armee hat, wie Westdeutschland am Start, ist kein Selbstputsch möglich. Der Schalter „Putsche“ (`WELT.md`, Abschnitt 10) nimmt ihn ebenfalls heraus (Vorschlag).

**Gegenspieler mit Gesicht:** Vier Figuren stellen sich dir entgegen. Die meisten kennst du schon, denn sie kommen aus deiner Partie. Jede hat einen Ruf von 0 bis 100 wie die Anführer von Protesten (Abschnitt 5):

| Figur | Woher sie kommt | Was sie kann |
|---|---|---|
| Verfassungsrichterin | aus den Gerichten (Abschnitt 2) | hebt eine Abkürzung auf, solange die Gerichte unabhängig sind |
| Chefredakteur | aus den Journalisten (Abschnitt 6) | macht jeden Säulenpunkt öffentlich |
| Oppositionsführerin | die Spitzenfigur der stärksten Partei gegen dich (Abschnitt 4) | führt Proteste an und sammelt Stimmen |
| Verfassungstreuer General | aus deinen Generälen (`MILITAER.md`, Abschnitt 8). Wer es ist, steht seit seiner Ernennung im Dossier (Vorschlag) | seine Truppe verweigert Befehle gegen das Parlament |

| Umgang | Wirkung | Risiko |
|---|---|---|
| Verhandeln | hält still, solange dein Angebot gilt | kostet dich ein Zugeständnis |
| Einbinden, zum Beispiel mit einem Amt | verliert Glaubwürdigkeit bei den eigenen Leuten | sitzt nun an deinem Tisch und redet mit |
| Absetzen | ist weg | Ab 60 Ruf wird die Figur zum Symbol: Funke und Untergrund + 10 (Vorschlag) |
| Gewähren lassen | kostet dich nichts, auch keinen Säulenpunkt | arbeitet weiter gegen dich |

Was eine Figur auf deinen nächsten Schritt hin tun wird, steht vor der Entscheidung dabei. Auch im eigenen Kabinett gehen Leute: Ein Minister mit dem Wert Freiheit tritt zurück, sobald eine Säule auf 0 fällt (Vorschlag).

**Die entscheidende Nacht** ist der letzte Schritt zur Diktatur, bei einem Selbstputsch und immer dann, wenn du die Schwelle zu 0 oder 1 Punkt selbst überschreitest. Drei bis vier Entscheidungen folgen aufeinander, eine Uhr läuft nicht:

| Frage | Woran es hängt |
|---|---|
| Wer spricht im Rundfunk? | Säule Presse und Loyalität des Medienministers |
| Folgt die Armee? | Moral ab 40 und Loyalität der Generäle ab 35, wie bei jedem Befehl gegen das eigene Volk (Abschnitt 5). Der verfassungstreue General folgt mit seinen Verbänden nie. Es genügt, wenn mehr als die Hälfte aller Verbände folgt (Vorschlag) |
| Was geschieht mit der Opposition? | verhandeln, Hausarrest oder Verhaften. Je härter, desto größer der Untergrund danach |
| Wie sprichst du zum Volk? | Ton aus Abschnitt 11, passend zur Lage |

- **Gewürfelt wird nicht.** Der Ausgang folgt aus dem **Rückhalt** von Militär, Wirtschaft und Volk, den du vorher aufgebaut hast. Damit du ihn kennst, zeigt die Säulenanzeige diese drei Werte ab der ersten Versuchung auch in der Demokratie (Vorschlag)
- **Es gelingt,** wenn die Mehrheit der Armee folgt und der Rückhalt mindestens 40 beträgt. Deine Entscheidungen in der Nacht verschieben ihn um höchstens 10 (Vorschlag). Die Schätzung steht vor dem ersten Schritt da, und bis dahin kannst du umkehren
- **Es scheitert:** Du verlierst das Amt, nicht die Partie (Abschnitt 9). Die Säulen bleiben, wie sie waren

**Sichtbar und hörbar:** Mit jeder Stufe ändern sich Zeitungen, Plakate, Straßenbild, Büro und Musik. Aus Kritik werden Jubelmeldungen, auf den Straßen gehen Soldaten Streife. Das zeigt nur, was ist, und ändert keinen Wert.

**Gegenrichtung:** Dieselben Kräfte treffen dich auch, wenn du die Demokratie behalten willst. Dann planen Generäle oder eine radikale Partei den Umsturz, du siehst ihre Vorbereitung und hast dieselben vier Entscheidungen auf der anderen Seite: Rundfunk halten, treue Truppen rufen, mit den anderen Parteien zusammenstehen, zum Volk sprechen. Bots gehen beide Wege nach denselben Regeln.

**Erster Testfall:** ein Notstand nach einer Krise, mit zwei Gegenspielern und dem Weg über eine Stufe.

### Nach der Machtübernahme (Etappe 6b)

Die ersten 24 Monate sind unsicher:

- **Der Schwung:** Am Tag danach steigt der Rückhalt um 10. Dieser Zuschlag schmilzt in den 24 Monaten auf null (Vorschlag)
- **Helfer wollen Lohn:** Wer dir in der Nacht geholfen hat, fordert ein Amt, Geld oder ein Gesetz. Lehnst du ab, sinkt seine Stütze um 8 (Vorschlag)
- **Das Ausland** reagiert: Nach einem Selbstputsch entscheidet jeder Staat neu über deine Anerkennung (`WELT.md`, Abschnitt 11). Auf den beiden anderen Wegen kühlen die Beziehungen zu Demokratien ab, wie bei jedem Wechsel der Stufe
- **Die Machtstützen** zählen jetzt voll. Du musst sie gewinnen, solange der Schwung noch trägt

**Dein Stil** verschiebt nur die Gewichte der drei Machtstützen. Die Staatsform und alle Schwellen bleiben gleich (Gewichte sind Vorschläge):

| Stil | Militär | Wirtschaft | Volk | Es zählt mehr |
|---|---|---|---|---|
| Ohne besonderen Stil, auch am Start | 50 % | 30 % | 20 % | wie in der Tabelle der Machtstützen |
| Militärherrscher | 60 % | 25 % | 15 % | Sold, Waffen und Ansehen der Armee |
| Parteiführer | 35 % | 25 % | 40 % | Volk und Parteiapparat |
| Alleinherrscher | 35 % | 45 % | 20 % | Wirtschaft und persönliche Günstlinge |

Du wählst ihn einmal nach der Machtübernahme. Wechseln kannst du ihn höchstens alle 60 Monate (Vorschlag). Wie sich die Gewichte ändern und wo der Rückhalt danach steht, siehst du vorher.

**Wer als Diktator stürzt,** dem droht ein Prozess (Abschnitt 2, Gerichte). Ab Etappe 8 droht auch die Beschlagnahme des Besitzes im Inland (Abschnitt 11).

### Der Weg zurück

Er ist offen, aber schwer. Freie Wahlen nach einer Diktatur können dich das Amt kosten.

1. **Säulen wieder aufbauen,** Punkt für Punkt. Die Machtstützen verlieren dabei Einfluss und wehren sich: Rückhalt − 3 je Punkt
2. **Freie Wahl ansetzen,** 12 Monate im Voraus. Das bringt + 10 Zustimmung und + 15 Ansehen, wenn sie wirklich stattfindet. Eine Absage kostet das Doppelte
3. **Wahlbeobachter einladen:** Bestätigen sie die Wahl, öffnen sich Kredite und Bündnisse. Sie finden aber jede Spur von Betrug ab 10
4. **Mit der Vergangenheit umgehen:** Was in den Geheimarchiven steht, betrifft auch dich

| Geheimarchive | Sofort | Später |
|---|---|---|
| Öffnen | Alte Verbrechen und Verräter werden bekannt, belastete Minister müssen gehen | Untergrund − 20, das Vertrauen wächst |
| Unter Verschluss halten | Ruhe | Jedes Jahr ein Gerücht, irgendwann ein Skandal |
| Vernichten | Niemand kann dich anklagen | Die Lücke fällt auf: Ansehen − 10, Spur 20 |

## 2. Gesetze, Parlament und Gerichte

### Gesetze in fünf Bereichen

Rund 20 Gesetze gibt es, sobald die Etappen 6 und 7 fertig sind. Acht davon hat V1 (fett), sie gelten auch im Europa-Testlauf. Wie hoch die Steuern sind, ist kein Gesetz mehr, sondern steht im Haushalt (`STAAT.md`, Abschnitt 7).

| Bereich | Gesetze |
|---|---|
| Wirtschaft | **Arbeitszeit**, **Bauernhilfe**, **Rauchauflagen**, **Mitbestimmung**, Mindestlohn, Preisdeckel, Verstaatlichung |
| Soziales | **Rente**, **Schulpflicht**, **Wohnungsbau**, Gesundheitswesen |
| Rechte und Freiheiten | **Pressegesetz**, Demonstrationen und Parteien, Gerichte, Wahlrecht und Wahlkreise (Abschnitt 4), Amtszeit, Rechte des Parlaments, Gleichstellung |
| Sicherheit | Polizeirechte, Überwachung, Notstand |
| Militär | Wehrdienst (4), Söldner (5b), Rüstungsexport (7) |

Zwei Gesetze sind in V1 neu:

| Gesetz | Stufen | Wirkung | Streit |
|---|---|---|---|
| Wohnungsbau | Markt, Förderung, Bauprogramm | Wohnhäuser werden billiger, das kostet jeden Monat Geld | Arbeiter dafür, Unternehmer rechnen nach |
| Mitbestimmung | keine, Betriebsräte, volle Mitsprache | Arbeiter streiken seltener | Arbeiter dafür, Unternehmer dagegen |

**Söldner (5b)** kennt drei Stufen. Erlaubt: schnelle Truppen, laute Kritik. Reguliert: Der Staat prüft Gruppe und Vertrag, das kostet 20 % mehr und halbiert den Ärger über Verbrechen. Verboten: Es bleibt nur der heimliche Weg und damit das Risiko eines Skandals.

**Neue Gesetze kommen mit der Zeit:**

| Ab | Zum Beispiel | Warum gerade dann |
|---|---|---|
| 1960 | Wahlalter 18, Schutz der Jugend | Wohlstand und eine junge Generation |
| 1970 | Umweltschutz, Gleichberechtigung in Ehe und Beruf, Gesetze gegen Terror | Smog, Frauenbewegung, Anschläge |
| 1980 | Private Sender, Asylrecht | Fernsehen über Grenzen, neue Fluchtwege |
| 1990 | Datenschutz, Aufsicht über das Netz | Internet und Mobilfunk |

Vor jeder Entscheidung siehst du die Folgen für Volksgruppen, Wirtschaft, Staatsform und Ausland, dazu wer dafür oder dagegen ist und warum. Ein Gesetz, das allen gefällt, gibt es nicht.

### Vier Parteien

100 Sitze, vier erfundene Parteien. Sie heißen in jedem Land gleich, damit du sie wiedererkennst. Die Sitze folgen dem Wahlergebnis, ihre Wähler kommen aus den Gruppen des Volkes.

| Partei | Wähler vor allem | Will | Sitze zu Beginn |
|---|---|---|---|
| Aufbaubund (deine Partei) | gemischt | Stabilität, Wiederaufbau | 36 |
| Bund der Arbeit | Arbeiter | Löhne, Rente, Wohnraum | 27 |
| Freie Wirtschaft | Unternehmer | niedrige Gewinnsteuer, Handel | 20 |
| Hofbund | Bauern | Hilfe für Höfe, faire Preise, Wege | 17 |

**Mehrheiten:** Gesetze brauchen 51 Stimmen, Verfassungsänderungen 67. Du startest also ohne eigene Mehrheit. Für ein Gesetz genügt ein Partner, für eine Änderung der Verfassung brauchst du zwei.

Mit den acht Gruppen aus Abschnitt 3 können ab Etappe 6 die **Ordnungsliga** (Armee, Grenzen, Stärke) und der **Bürgerkreis** (Presse, Bildung, Frieden) dazukommen.

### Vom Vorschlag zum Gesetz
1. **Entwurf:** Du siehst sofort, wer dafür und dagegen ist und warum
2. **Verhandlung (3 Monate):** Partner gewinnen
3. **Abstimmung:** Parteien stimmen meist geschlossen, bei Streit teilt sich eine Fraktion
4. **Prüfung:** Das Verfassungsgericht kann Gesetze kippen, die Grundrechte verletzen
5. **Wirkung:** voll nach 6 Monaten

### Haltung einer Partei

**Haltung = Programm (−40 bis +40) + Wählerstimmung (−20 bis +20) + Zugeständnisse (bis +25) + Druck (bis +20)**

Über 0 stimmt sie zu. Von −15 bis 0 stimmt die Hälfte der Fraktion zu. Darunter lehnt sie ab.

**Beispiel Bauernhilfe:** Der Aufbaubund stimmt zu (36), der Hofbund auch (17). Das sind 53 Stimmen, das Gesetz geht durch. Der Bund der Arbeit fragt danach, warum für Wohnungen kein Geld da war.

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

Im autoritären Staat und in der Diktatur bleibt das Parlament als Kulisse bestehen. Es stimmt immer zu und warnt dich deshalb nie.

### Volksabstimmungen (Etappe 6)

Bei großen Fragen kannst du das Volk direkt fragen: Verfassung, Staatsform, Beitritt zu einem Bündnis, Abtretung von Gebiet.

- Vorbereitung 6 Monate, 60 Geld, höchstens eine in 24 Monaten. Wie ein Wahlkampf lässt sie sich beeinflussen
- Das Ergebnis folgt der Stimmung der Gruppen und ihrer Haltung zur Frage. Über 50 % ersetzt es die Mehrheit im Parlament, auch die für Verfassungsänderungen
- Verlierst du, kostet das 8 Zustimmung, und die Frage ruht 5 Jahre. Ignorierst du das Ergebnis, zählt das als gebrochenes Versprechen
- In der Diktatur gewinnst du immer. Deshalb glaubt es niemand, und es zählt als Wahlbetrug

Abstimmungen über einen neuen Staat folgen `WELT.md`, Abschnitt 11.

### Gerichte (Etappe 6)

| Gerichte | Im Alltag | Vor Gericht |
|---|---|---|
| unabhängig | können Gesetze und Verhaftungen aufheben, auch deine | Urteile überzeugen Volk und Ausland. Ohne Beweise verlierst du |
| von dir besetzt | kippen selten etwas | jeder zweite glaubt dem Urteil |
| gehorsam | kippen nie etwas | Du gewinnst immer. Jeder politische Prozess kostet 3 Ansehen und bringt dem Untergrund 2 |

- **Politische Gefangene** entstehen durch Verhaftungen, Parteiverbote und Geheimpolizei. Das dämpft Proteste 12 Monate lang, danach wächst der Untergrund jeden Monat um 1. Das Ausland fragt nach ihnen, und als Tauschware zählen sie auch
- **Begnadigung** eines Einzelnen: + 3 bei einer Gruppe, − 2 bei einer anderen, je nach Fall
- **Amnestie** für alle: Untergrund − 15, Bürgerbewegung + 5. Einige Anführer machen danach offen weiter, die Machtstützen halten es für Schwäche
- **Kriegsverbrecherprozesse:** Eigene Täter anzuklagen senkt das Urteil der Welt (`MILITAER.md`, Abschnitt 5), kostet aber Moral und Rückhalt beim Militär
- **Weltgericht (Etappe 10):** Es kann auch dich anklagen, sobald das Urteil dreier Staaten über dich bei 80 liegt. Es ist so stark wie die Staaten, die es durchsetzen: Reisen zu Gipfeln wird riskant, und nach einem Sturz drohen Auslieferung und Prozess

## 3. Das Volk

Man kann nie alle zufriedenstellen. Du musst wählen, auf wen du baust.

### Gruppen

Bis Etappe 6 gibt es in beiden Spielarten drei Gruppen:

| Gruppe | Was ihre Stimmung macht | Steuer, die sie trifft | Wählt vor allem |
|---|---|---|---|
| Arbeiter | Wohnung, Arbeit, Brotpreis, Hunger, Kälte, Güter, Lebensstandard | Lohnsteuer, dazu Verbrauchsteuer | Bund der Arbeit |
| Bauern | Zahl und Auslastung der Höfe, Absatz bei Mühlen und Schlachthöfen, Wege | Verbrauchsteuer | Hofbund |
| Unternehmer | Auslastung der Industrie, Strom, Kohle, Absatz von Gütern | Gewinnsteuer | Freie Wirtschaft |

- Gesetze und Entscheidungen wirken auf jede Gruppe anders. Trümmer in der Nähe drücken alle, frisch Gebautes hebt alle
- Jede Steuer hat einen üblichen Satz, bei dem ihre Gruppe weder dafür noch dagegen ist. Eine Erhöhung schmerzt zusätzlich sofort und klingt langsam ab, eine Senkung freut nur kurz

**Anteile der Gruppen (Startwerte):**

| Bezirk | Arbeiter | Bauern | Unternehmer |
|---|---|---|---|
| Norddeutschland | 42 % | 38 % | 20 % |
| Ruhrgebiet | 74 % | 6 % | 20 % |
| Rheinland | 48 % | 24 % | 28 % |
| Hessen | 48 % | 27 % | 25 % |
| Schwaben | 46 % | 28 % | 26 % |
| Bayern | 36 % | 44 % | 20 % |
| Europa-Testlauf, alle Länder | 50 % | 25 % | 25 % |

**Mit Etappe 6 werden daraus überall acht Gruppen.** Die drei teilen sich, ohne dass sich im Mittel die Gewichte verschieben:

| Bis Etappe 6 | Danach | Anteil | Wünscht sich | Fürchtet | Wählt vor allem |
|---|---|---|---|---|---|
| Arbeiter (50 %) | Arbeiter | 25 % | Lohn, Wohnung, Güter | Entlassung, Preise | Bund der Arbeit |
| | Studenten | 8 % | Freiheit, Bildung, Frieden | Zensur, Wehrpflicht | Bund der Arbeit, Bürgerkreis |
| | Soldaten | 5 % | Sold, Ausrüstung, Achtung | sinnlose Kriege, Kürzung | Aufbaubund, Ordnungsliga |
| | Minderheiten | 12 % | Gleichstellung, eigene Sprache | Unterdrückung, Vertreibung | Bund der Arbeit, Bürgerkreis |
| Bauern (25 %) | Bauern | 15 % | faire Preise, Land, Maschinen | billige Einfuhr, Enteignung | Hofbund |
| | Gläubige | 10 % | Tradition, Familie, Schulen | Verbote, Sittenverfall | Hofbund, Aufbaubund |
| Unternehmer (25 %) | Unternehmer | 10 % | niedrige Steuern, offene Märkte | Verstaatlichung, Streik | Freie Wirtschaft |
| | Beamte | 15 % | sichere Stellen, Ordnung | Sparprogramm, Säuberung | Aufbaubund, Freie Wirtschaft |

Die Anteile sind ein Mittelwert und unterscheiden sich je Land und Region: Polen hat mehr Bauern und Gläubige, Großbritannien mehr Arbeiter und Beamte. Jeder zählt zu der Gruppe, die seine Haltung am stärksten prägt.

Zwei Sammelnamen kommen in allen Dateien vor: **Patrioten** sind Soldaten und Gläubige zusammen, **Bürgerbewegung** meint Studenten und Minderheiten. Beide gibt es erst ab Etappe 6, vorher entfallen Wirkungen auf sie.

### Stimmung je Region

In Westdeutschland hat ab V1 jeder der sechs Bezirke eine eigene Stimmung aus seinen Gruppen und dem, was vor Ort geschieht: Wohnungen, Arbeit, Versorgung, Trümmer. Die Zustimmung im Land ist ihr Mittelwert, gewichtet nach Einwohnern. Im Europa-Testlauf zählt die Heimatkarte als ein Bezirk. Ab Etappe 6 gilt das für jede Region der Welt, dann kommen Ämter und ein Krieg in der Nähe dazu.

Die Karte „Stimmung“ zeigt jeden Bezirk mit Farbe, Zeichen, Namen und Prozent, nie nur mit Farbe. Die gerissene Kette kommt mit Etappe 6 dazu:

| Stimmung | Auf der Karte | Bedeutung |
|---|---|---|
| ab 65 | Fahne | feiert dich, zahlt gern, neue Leute ziehen zu |
| 45 bis 64 | ohne Zeichen | ruhig |
| 27 bis 44 | Transparent | unzufrieden, Protest möglich |
| unter 27 | Faust | Streik und mehr (Abschnitt 5) |
| unter 27 und eigene Kultur | gerissene Kette | will sich abspalten (`WELT.md`, Abschnitt 11) |

Zu jedem Wert siehst du die Gründe mit Zahlen.

### Veteranen

Nach einem Krieg entsteht ab Etappe 6 eine neunte Gruppe. Sie ist so groß wie die Zahl der Heimkehrer, höchstens 10 % des Volkes, und schrumpft über 20 Jahre. Die anderen Gruppen geben ihren Anteil im selben Verhältnis ab. Veteranen wollen Arbeit, Wohnung, Rente und Anerkennung. Zufriedene stützen dich in jeder Krise, vergessene folgen einem unzufriedenen General oder gehen in den Untergrund. Freigelassene Gefangene erzählen zu Hause, wie sie behandelt wurden.

### Bürger, Leserbriefe und Briefe an dich

**Bürger anklicken (V1):** Ein Klick auf ein Wohnhaus zeigt einen erfundenen Menschen mit Namen, Beruf, Familie und einem Satz über dich, etwa „Seit der Steuererhöhung reicht das Geld nicht mehr.“ Der Satz folgt aus Gruppe, Bezirk und den wahren Gründen der Stimmung. Zusehen verändert nichts.

**Leserbriefe (V1):** Sie stehen im Reiter Presse und nennen, was in einem Bezirk gerade am meisten drückt. Antworten ist freiwillig. Eine passende Antwort hebt dort die Stimmung ein wenig, Schweigen kostet nichts.

**Briefe an dich (Etappe 6):** Höchstens alle 3 Monate liegt einer auf deinem Schreibtisch. Drei erfundene Menschen schreiben immer wieder, zum Beispiel eine Arbeiterin, ein Händler und ein Soldat.

- Ihr Alltag folgt den echten Zahlen: Lohn, Preise, Wohnung, Front. Ein Brief verrät oft früher als jede Statistik, was schiefläuft
- Du kannst antworten, helfen oder schweigen. Hilfe für einen Einzelnen kostet wenig, die Presse macht daraus schnell eine Erwartung an alle
- Unter Zensur sind Stellen geschwärzt. Dann fehlt auch dir die Warnung
- Die Schreiber altern mit der Partie, später schreiben ihre Kinder

### Hilfsorganisationen (Etappe 6)

Erfundene Helfer kommen dorthin, wo Hunger, Seuchen, Flucht oder Krieg herrschen, höchstens eine Organisation je Region. Sie lindern die Not und reden darüber.

| Umgang | Bringt | Kostet |
|---|---|---|
| Hereinlassen | Hunger und Seuchen wirken in der Region nur halb so stark | Sie berichten, was sie sehen: Ein Missstand liegt nach 3 Monaten offen |
| Fördern, 5 Geld im Monat | dazu Ansehen + 1 alle 6 Monate, auch für Einsätze im Ausland | Zu Hause fragt man, warum das Geld nach draußen geht |
| Ausweisen | Ruhe im Land | Ansehen − 6, die Not bleibt, und Auslandssender erzählen davon |

Wer ihnen eine Region sperrt, verrät damit, dass dort etwas nicht stimmt. Im Krieg schützen sie Gefangene und Verwundete, Angriffe auf sie zählen beim Urteil der Welt wie Angriffe auf Zivilisten (`MILITAER.md`, Abschnitt 5).

## 4. Wahlen

### Wahlkampf

Er beginnt 6 Monate vor der Wahl.

**In V1** zeigt eine Umfrage die Stimmung je Bezirk, und die Zeitungen schreiben über das, was dort fehlt. Du kannst einzelne **Bezirke besuchen**: Das kostet Geld, hebt dort die Stimmung und ist nur begrenzt möglich. Wer zu Hause bleibt und nur auf den Landeswert schaut, übersieht, wo die Wahl verloren geht.

**Ab Etappe 6** sind zwei Auftritte im Monat möglich:

| Mittel | Kosten | Wirkung |
|---|---|---|
| Rede im Radio | 40 Geld | + 4 bei einer Gruppe deiner Wahl |
| Besuch in einer Region | 15 Geld | + 5 in dieser Region, 3 Monate lang |
| Versprechen | keine | + 8 sofort, gehalten + 7, gebrochen − 13 |
| Wahlgeschenk | 60 Geld | + 6 bei einer Gruppe, jedes weitere wirkt halb |
| Angriff auf die Gegenkandidatur | 20 Geld | − 4 beim Gegner, ohne Beleg − 6 bei dir |
| Fernsehduell (7) | keine | einmal je Wahlkampf, siehe unten |

Welcher Ton in einer Rede passt, steht in Abschnitt 11. Ein Versprechen hat eine Frist von 10 Monaten. Gebrochene merkt sich das Volk, und die Presse druckt sie im nächsten Wahlkampf noch einmal.

Du bleibst im Amt, wenn du am Wahltag mindestens 50 % erreichst, allein oder mit Partnern. In V1 zählt dafür die Zustimmung je Bezirk, gewichtet nach Einwohnern, und der Wahlabend zeigt jeden Bezirk einzeln. **Gewürfelt wird nicht:** Das Ergebnis ist die Stimmung. Nur wenn sie weniger als 1 Punkt von 50 % entfernt liegt, entscheidet die Wahlbeteiligung. Wer zufrieden ist, geht eher wählen, wer hungert oder friert, bleibt eher zu Hause. Was nach einer Niederlage kommt, steht in Abschnitt 9.

### Die Gegenkandidatur (V1.22)

**Gebaut.** Was wirklich gilt, steht in `REGELN.md`, Abschnitt 18. Anders als hier entworfen gibt es keinen Knopf, um ihre Schwäche anzugreifen, und die Figuren heißen jetzt Jupp Schürkamp, Dr. Leonore Stüven und Vitus Weidacher.

Die Opposition bekommt ein Gesicht (`IDEEN-2026-12-29.md`, Kapitel 48, alle Zahlen sind Startwerte). Jede der drei anderen Parteien hat eine erfundene Spitzenfigur:

| Partei | Figur | Stark | Schwach |
|---|---|---|---|
| Bund der Arbeit | ein früherer Bergmann aus Essen | laut und nahbar | bei Zahlen |
| Freie Wirtschaft | eine Unternehmerin aus Hamburg | kühl und schlagfertig | wirkt abgehoben |
| Hofbund | ein Bauer aus Bayern | bodenständig und stur | in Großstädten fremd |

Kapitel 48 schlägt Namen vor. Wie alle Namen werden sie vor der Veröffentlichung gegen echte Personen geprüft. Der Nachname des Bergmanns klingt nach echten Personen jener Zeit und sollte ersetzt werden (offen).

| Vor der Wahl | Erste Wahl | Was geschieht |
|---|---|---|
| 15 Monate | Monat 15 | Die Presse kündigt an, wer gegen dich antreten könnte und warum |
| 12 Monate | Monat 18 | Die Figur tritt an, deren Gruppe am unzufriedensten ist |
| 6 Monate | Monat 24 | Jeden Monat reist sie in den Bezirk, in dem sie am meisten holen kann. Die nächste Station steht einen Monat vorher in der Zeitung |
| 2 Monate | Monat 28 | Radioduell (V1.23) |

Die Abstände gelten auch vor jeder weiteren Wahl. Wer ohne Wahlen spielt, hat keine Gegenkandidatur.

- **Vorwürfe:** bis zu drei, und nur, was in dieser Partie wirklich geschehen ist: gebrochene Versprechen, Hunger oder Kälte, Steuererhöhungen, teure Schnapsideen. Festgehalten wird das in dem Monat, in dem es geschieht, denn die Chronik lässt alte Einträge fallen
- **Eigenes Versprechen:** Es passt zum Programm ihrer Partei
- **Grenze:** Vorwürfe und Reden kosten zusammen höchstens 6 Punkte. Das Radioduell zählt nicht dazu. Jeder Punkt steht mit Grund in der Umfrage. Gewürfelt wird nicht

| Deine Antwort | Preis | Wirkung |
|---|---|---|
| Hinterherreisen | dein Besuch in diesem Monat | Du antwortest vor Ort. Das geht auch, wenn du in diesem Bezirk vor weniger als 8 Monaten warst (Vorschlag) |
| Das Problem lösen | was die Lösung kostet | Der Vorwurf verliert seine Wirkung, sobald der Wert stimmt |
| Ihr Versprechen übernehmen | Geld, und eine andere Gruppe ärgert sich | Es zieht nicht mehr. Dafür zählt es als dein Wahlversprechen (Vorschlag) |
| Ihre Schwäche angreifen | kann als unfair gelten | wirkt nur einmal. Es geht um Programm und Auftreten, nie um Herkunft oder Geschlecht |
| Nicht antworten | nichts | Ihre Punkte bleiben, du holst deine woanders |

**Zu sehen und zu hören:** Plakate in der Farbe der Partei und kleine Kundgebungen im besuchten Bezirk, Schlagzeilen, ihr Porträt in der Umfrage.

**Nach der Wahl:** Gewinnst du, gratuliert sie oder kündigt Widerstand an. Ab Etappe 6a kannst du sie ins Kabinett holen: Das bringt ihre Wähler und eine Rivalin oder einen Rivalen am eigenen Tisch. Verlierst du, übernimmt sie das Amt und setzt ihr Versprechen um (Abschnitt 9).

### Radioduell (V1.23)

**Gebaut.** Was wirklich gilt, steht in `REGELN.md`, Abschnitt 18. Anders als hier entworfen kostet nur die Antwort mit Beleg eine andere Gruppe etwas. Wer zwei Runden gewinnt oder verliert, bewegt dafür alle drei. Die dritte Frage gilt ihrem Versprechen, zugeben geht auch, und du kannst Elsbeth Wiegand schicken. Statt Applaus und Buhrufen zu hören, siehst du einen Zeiger für den Beifall und liest einen Satz dazu. Neue Geräusche gibt es nicht.

- Drei Fragen aus deiner wirklichen Amtszeit. Jede Antwort spricht eine Gruppe an und kostet bei einer anderen, beides steht vorher da
- Wer einen Erfolg nennt, den die Zahlen belegen, gewinnt die Runde. Bei einer Antwort ohne Beleg steht dabei, dass die Presse sie prüft und was das kostet
- Applaus und Buhrufe folgen dem Ausgang der Runde. Lautsprecher aus heißt: Dasselbe steht als Text da
- Es ist der Vorläufer des Fernsehduells. Beide benutzen dieselben Bausteine

### Zweite Amtszeit (V1.25)

Nach dem Wiederaufbau kommt der Wohlstand (`IDEEN-2026-12-29.md`, Kapitel 50). Die zweite Amtszeit dauert wie bisher 48 Monate. Alle Einzelheiten sind Vorschläge.

**Die Ansprüche steigen.** Was 1951 reichte, gilt 1954 als wenig. Neue Werte braucht es dafür nicht, und nichts zählt doppelt: Die steigende Erwartung aus `REGELN.md`, Abschnitt 16, wird fortgeführt, nicht ergänzt.

| Anspruch | Hängt an |
|---|---|
| eine eigene Wohnung | Wohnstufe und freie Plätze |
| ein Kühlschrank | Güter in den Läden |
| Freizeit | Gesetz zur Arbeitszeit |

**Drei große Themen,** die Lage bestimmt die Reihenfolge:

| Thema | Kommt früh, wenn | Worum es geht |
|---|---|---|
| Zuzug | Arbeitskräfte fehlen | Menschen kommen, Wohnungen und Schulen werden knapp. Der volle Umgang mit Zuwanderung folgt in Etappe 7 |
| Wer bekommt den Aufschwung? | Wirtschaft und Kasse wachsen | höhere Löhne, niedrigere Steuern oder Straßen und Bahn |
| Eine eigene Armee? | mehr Menschen Arbeit suchen, als es Stellen gibt | Ja, später oder nein. Das ändert nur Haushalt, Stimmung und Arbeitskräfte. Ein Ja braucht die Zustimmung der Westmächte (`WELT.md`, Abschnitt 3). Verbände gibt es dadurch noch nicht. Mit dem Militär wird daraus das Gesetz Wehrdienst, und ab Etappe 5a ist es der Übergang zur großen Welt |

Trifft mehreres oder nichts davon zu, gilt die Reihenfolge der Tabelle. Gewürfelt wird nicht.

- **Großprojekt:** Autobahn, Fernsehturm oder Messegelände, eines von dreien, rund 40 der 48 Monate. Es ist ein Vorhaben im eigenen Land, kein Wettlauf wie die Großprojekte der Etappe 9. Gerechnet wird in Monaten, weil ein Monat hier 24 Sekunden dauert. Der Fernsehturm zählt ab Etappe 7 als Wahrzeichen
- **Versprechen einlösen:** Ein Wahlversprechen wird wie bisher einen Monat vor der Wahl geprüft und 12 Monate nach der Wahl noch einmal (Vorschlag). Wer es nur bis zum Wahltag gehalten hat, hat es gebrochen
- **Die Gegenseite lernt:** Sie bereitet sich auf die Themen vor, bei denen sie beim letzten Mal schwach war
- **Amtsmüdigkeit:** Ab der dritten Amtszeit sinkt der Grundwert der Stimmung langsam und steht als eigener Grund in der Umfrage. Sichtbare Erfolge halten das auf. Unter eine feste Grenze sinkt er nie, damit das Spiel endlos bleibt (Vorschlag)

### Fernsehduell (Etappe 7, ab 1960)

Es braucht das Fernsehnetz und löst das Radioduell ab. Du trittst gegen die Figur an, die zur Wahl steht (siehe „Die Gegenkandidatur“).

- Drei Fragen kommen, immer zu den drei größten Sorgen im Land. Du antwortest mit einem Ton aus Abschnitt 11 und kannst dich auf das berufen, was du wirklich erreicht hast
- Gewonnen + 4, verloren − 4 bei allen Gruppen, mal dem Anteil des Volkes, der einen Fernseher hat (Abschnitt 6, Propaganda). Wer mit leeren Regalen von Wohlstand spricht, verliert sicher
- Absagen ist erlaubt und kostet 2 Zustimmung. Der leere Stuhl steht dann auf jeder Titelseite

### Wahlrecht und Wahlkreise (Etappe 6)

| Änderung | Braucht | Wirkung |
|---|---|---|
| Wahlalter 21 auf 18 | 67 Stimmen | Studenten zählen bei Wahlen anderthalbfach, ihre Stimmung + 3 |
| Frauenwahlrecht, wo es 1950 fehlt | 67 Stimmen | Ansehen + 6, Zustimmung + 3, Gläubige − 3. Die Forderung kommt von selbst und wird mit jedem Jahr lauter |
| Wahlkreise gerecht zuschneiden | 51 Stimmen | Die Sitze folgen genau den Stimmen. Nach einem trickreichen Zuschnitt: Ansehen + 3 |
| Wahlkreise trickreich zuschneiden | 51 Stimmen | bis + 4 Punkte für dich, Spur 5 je Punkt. Unabhängige Gerichte können den Zuschnitt vor der Wahl kippen |

Einmal geändert, ruht das Wahlrecht 48 Monate. Ein trickreicher Zuschnitt zählt als Behinderung der Wahl und senkt die Säule Wahlen auf 1 (Abschnitt 1). Er hilft außerdem jedem, der nach dir regiert.

### Wahlbetrug (Etappe 6)

Betrug ist möglich und hinterlässt Spuren:

| Mittel | Bringt | Spur |
|---|---|---|
| Opposition behindern (Säle, Papier, Sendezeit) | + 3 Punkte | 10 |
| Stimmen fälschen | + 1 bis + 10 Punkte | 6 je Punkt |
| Eine Partei verbieten | ihre Sitze werden frei | offen sichtbar |

Freie Presse findet Spuren ab 20, gelenkte ab 50. Fliegt es auf: Zustimmung − 15, sofort Demonstrationen, Ansehen − 15, Sanktionen möglich. Verbotene Parteien arbeiten im Untergrund weiter. Jeder Betrug senkt die Säule Wahlen auf 1 (Abschnitt 1) und rückt dein Land näher an die Diktatur.

## 5. Protest und Unterdrückung (Etappe 6)

Bis dahin gibt es nur Streik und Umsturz, ihre Schwellen stehen in `REGELN.md`, Abschnitte 16 und 18. Ein Streik fällt nicht vom Himmel: Jeder Monat mit schlechter Stimmung staut Ärger an, jeder ruhige baut ihn ab. Läuft er über, wird der Streik angekündigt und lässt sich noch abwenden. In Westdeutschland streikt ein Bezirk, nicht das ganze Land.

### Proteste in Stufen

| Stufe | Auslöser in Region oder Gruppe | Auf der Karte | Wirkung |
|---|---|---|---|
| 1. Unmut | unter 45 | kleine Gruppen auf Plätzen | Leserbriefe, Gerüchte |
| 2. Demonstration | unter 38, 2 Monate lang | Züge mit Transparenten | andere Gruppen werden angesteckt, die Presse berichtet |
| 3. Streik | unter 27, 3 Monate lang | Streikposten, stille Schornsteine | Betriebe der Region arbeiten halb so schnell |
| 4. Barrikaden | unter 25, 3 Monate lang | gesperrte Straßen und Gleise | dazu kommt halb so viel Ware in die Region hinein und hinaus |
| 5. Generalstreik | unter 22, 3 Monate lang | leere Straßen, dunkle Werke | Betriebe der Region stehen still. In drei Regionen zugleich arbeitet das ganze Land halb so schnell |
| 6. Aufstand | unter 22, 5 Monate lang | Rauch, besetzte Ämter | Region zahlt nichts, Ämter fallen aus |

**Am Ende droht die Revolution:** Steht die Hauptstadt im Aufstand oder sind es drei Regionen zugleich, marschiert das Volk auf den Regierungssitz. Die Regierung stürzt, wenn das Militär nicht zu dir steht.

Jede Stufe kündigt sich mindestens einen Monat vorher an, die Revolution ebenso. Eine Stufe überspringen Proteste nur nach Gewalt gegen Demonstranten.

**Funken:** Ein einzelnes Ereignis kann alles entzünden, zum Beispiel ein Preissprung, Wahlbetrug oder ein Toter bei einer Demonstration. Ein Funke erspart der nächsten Stufe die Wartezeit, mehr nicht. Liegt die Stimmung über 45, verpufft er. Aus dem Nichts entsteht nie ein Aufstand.

**Ansteckung:** Ab dem Streik senkt jeder Protest die Stimmung in jeder Nachbarregion um 2 im Monat, jenseits der Grenze um 1. Wer Nachbarländer in Aufruhr hat, sollte zu Hause vorsorgen.

**Einmischung (Etappe 8):** Fremde Geheimdienste können Proteste bezahlen und anheizen, du kannst das bei anderen auch (Abschnitt 8). Es verkürzt nur, was ohnehin gärt. Kommt es heraus, verlieren die Protestierenden bei den Patrioten, und der Anstifter steht vor der Welt da.

### Wer den Protest führt

Ab der Demonstration hat jede Bewegung eine Anführerfigur mit Namen, einem Ziel und einem Ruf von 0 bis 100.

| Umgang | Wirkung | Risiko |
|---|---|---|
| Verhandeln | gelingt nur mit einem Angebot, das zu ihrem Ziel passt | Die eigenen Leute halten dich für schwach |
| Einbinden, zum Beispiel mit einem Amt | nimmt der Bewegung den Kopf | Ihr Lager will mehr |
| Bestechen | Bewegung zerfällt, wenn der Ruf unter 50 liegt | fliegt es auf, wächst sie um eine Stufe |
| Verhaften | Protest ruht 3 Monate | ab 60 Ruf ein Funke, dazu ein politischer Gefangener |
| Ausweisen | weg aus dem Land | spricht im Auslandssender weiter und bekommt Asyl |

Stirbt eine Anführerfigur, wird sie zum Märtyrer: Die Bewegung wächst sofort um eine Stufe, und der Name bleibt über Jahre.

### Antwort in sechs Stufen

Du kannst nachgeben, verhandeln oder niederschlagen, und dazwischen liegt viel:

| Antwort | Sofort | Später |
|---|---|---|
| 1. Zuhören und verhandeln | Protest ruht 2 Monate | Ohne echtes Angebot geht es danach weiter |
| 2. Zugeständnisse | eine Stufe zurück | andere Gruppen fordern auch etwas |
| 3. Polizei | Demonstrationen lösen sich auf, Streiks bleiben | Stimmung − 3 in der Region, Verletzte können ein Funke sein |
| 4. Ausgangssperre | keine Stufe steigt, höchstens 2 Monate lang | Betriebe − 20 %, Stimmung − 2 im Monat |
| 5. Notstand | Streiks sind verboten, Dekrete gelten | verändert die Staatsform (Abschnitt 1), Ansehen − 5 |
| 6. Militär | Protest endet | Stimmung − 10 in der Region, Urteil der Welt + 10, Untergrund + 15. Tote sind ein Skandal |

- Gewalt beruhigt kurz und eskaliert oft. Früh und klein zu antworten ist fast immer billiger
- **Viele Soldaten wollen nicht auf das eigene Volk schießen.** Liegt die Moral der Truppe unter 40 oder die Loyalität ihres Generals unter 35, verweigern sie den Befehl. Trifft beides zu, laufen sie über: Der Protest steigt eine Stufe, und die Stütze Militär verliert 15 Rückhalt
- Dein Innenminister kann das übernehmen. Richtlinien wie „nur mit Polizei“ stehen in `STAAT.md`, Abschnitt 6

### Geheimpolizei

Es gibt sie erst im autoritären Staat und in der Diktatur. Wer sie vorher heimlich aufbaut, riskiert einen Skandal. Sie erzeugt **Angst** (0 bis 100):

- Je 10 Angst liegen alle Schwellen in der Protesttabelle 2 Punkte tiefer. Nach außen wird es ruhiger
- Die Stimmung selbst steigt dadurch nie. Du siehst nur noch geschönte Zahlen, die wahren kennt ein guter Geheimdienst
- Ab 30 Angst wächst der **Untergrund** (0 bis 100) jeden Monat um 1, ab 60 um 3. Er druckt Flugblätter, hilft Rebellen und bekommt Geld aus dem Ausland (`WELT.md`, Abschnitt 12)
- Ab 50 Angst wandern Fachkräfte ab, solange die Grenze offen ist (Abschnitt 10), und Demokratien kühlen die Beziehungen ab
- Bekannte Gegner fliehen und bekommen Asyl. Von dort erreichen sie mehr Menschen als vorher
- Sinkt die Angst, brechen gestaute Proteste auf. Langsam lockern ist sicherer als plötzlich

Gewalt gegen das eigene Volk kauft Zeit, nie Zustimmung.

## 6. Presse

Jedes Land hat eigene Medien mit eigener Richtung. Sie berichten über dasselbe Ereignis unterschiedlich, je nach Leserschaft und Besitzer.

**In V1** hat jede der drei Gruppen ihr Blatt, dazu kommt der Rundfunk. Unter staatlicher Aufsicht entsteht heimlich ein Flugblatt. Die Blätter schreiben über Steuern, Gesetze, Entscheidungen, Hunger, Kälte, Wohnungsnot, geräumte Trümmer, Streiks und Umfragen. Mindestens alle 3 Monate erscheint eine Ausgabe, die nennt, was die Leute gerade am meisten bewegt und in welchem Bezirk. Dieselben erfundenen Köpfe kehren wieder, etwa eine kritische Journalistin, und sie erinnern sich an deine Antworten.

**Ab Etappe 6** gilt überall diese Aufteilung:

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

Ab 2010 kommen soziale Medien dazu (13): Falschmeldungen, eigene wie fremde, laufen dann schneller als jede Richtigstellung. Was das mit dem Land macht, steht in `WELT.md`, Abschnitt 17.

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

**Ein Gipfel von Anfang bis Ende** (`IDEEN-2026-12-29.md`, Kapitel 57, Startwerte):

| Schritt | Was du tust |
|---|---|
| Dossier | Persönlichkeit, ein bekanntes Ziel und die gemeinsame Geschichte lesen. Zweites Ziel und Schmerzpunkt sind verdeckt |
| Ort | bei dir: kleiner Vorteil, der andere ist misstrauischer. Beim anderen: ein Vertrauensbeweis. Neutral: weder noch |
| Geste, freiwillig | Geschenk oder Truppenabzug als Entgegenkommen, Truppenaufmarsch als Druck. Der Aufmarsch hebt die Spannung wie jedes Manöver |
| Am Tisch | Angebot links, Forderung rechts, beides als Karten. Je Runde wählst du den Ton: freundlich, sachlich oder hart |
| Unter vier Augen | einmal je Gipfel, für Punkte, die vor den Beratern unmöglich wären |
| Abschluss | Vertrag mit Laufzeit, Unterschrift, Handschlag und Pressefoto, ein Teilabkommen über das, worin ihr euch einig seid, oder Abbruch. Dann verlässt eine Seite den Saal, und die Presse berichtet |

- **Was der Ton bewirkt,** hängt von der Persönlichkeit ab. Einen Stolzen verärgert Härte, einen Vorsichtigen kann sie bewegen. Drohungen wirken nur, wenn du sie wahr machen könntest. Ein durchschauter Bluff kostet Vertrauen
- **Gesicht wahren:** Wer dem anderen etwas gibt, das er zu Hause vorzeigen kann, bekommt eher ein Zugeständnis
- **Was du siehst:** die Folgen für dein Land genau, wie vor jeder Entscheidung, und ein Berater sagt, wie es zu Hause ankommt. Beim anderen siehst du Geduld, Miene, einen Satz und eine Waage, die nur ungefähr zeigt, wie nah ihr euch seid
- **Parlament:** In der Demokratie müssen große Verträge danach durchs Parlament. Wie es dort steht, siehst du schon am Tisch
- **Dauer:** 2 bis 4 Minuten. Solange du am Tisch sitzt, steht die Weltzeit
- **Alltägliche Handelsverträge** brauchen keinen Gipfel. Dafür gibt es einen Standardvertrag mit einem Klick, ab Etappe 6a schließt ihn der Außenminister
- **Konferenzen** mit bis zu vier Teilnehmern folgen mit Etappe 5b. Dort bilden sich Lager, und du wirbst vorher um Verbündete
- **Erster Testfall:** Westdeutschland und Frankreich verhandeln über Kohle und Stahl. Frankreich will Sicherheit, Westdeutschland Absatz und Anerkennung

### Alles ist verhandelbar

Waren, Geld, Kredite, Verträge, Stützpunkte, Handelsrechte, Anerkennung, Stimmen im Weltrat, Gebiet, Gefangene, Technik, Geheimnisse und Durchfahrt. Zum Beispiel Öl gegen Waffen, Kredite gegen Stützpunkte, Anerkennung gegen Handelsrechte oder Gefangene gegen Gebiet.

Bots bewerten jedes Paket nach Nutzen, Vertrauen und Abhängigkeit. Viele kleine schlechte Deals können sie nicht ausnehmen.

- **Gebiet** lässt sich auch kaufen, tauschen oder auf Zeit pachten. Die Menschen dort haben eine Meinung dazu (`WELT.md`, Abschnitt 16)
- **Schiedsgericht:** Es klärt einen Grenzstreit ohne Armee (`WELT.md`, Abschnitt 16). Wer sich an den Spruch hält, gewinnt 5 Vertrauen bei allen, wer ihn missachtet, verliert 15
- **Asyl und Auslieferung (8):** Geflohene Gegner, gestürzte Anführer und Exilregierungen sind Druckmittel. Wer sie aufnimmt, verärgert ihre Heimat um 10. Wer sie ausliefert, verliert bei allen, die ebenfalls Schutz suchen könnten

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

Jeder Agent hat **Tarnung** und **Können** (je 1 bis 5) und eine Loyalität von 0 bis 100. Ausbildung und Kosten stehen in `REGELN.md`, Abschnitt 4. Vor jedem Auftrag liegt eine **Akte** auf dem Tisch: Ziel, Team, Dauer, Erfolgschance und Risiko. Du gibst sie frei, änderst den Plan oder lässt es.

**Erfolgschance = 40 % + 10 % je Können − 10 % je Stufe der fremden Abwehr.** Dazu kommen Eigenschaft, Sprache und Vorgehen (siehe unten). Je Monat im Einsatz steigt das Risiko, enttarnt zu werden, um 2 %, je Stufe Tarnung 0,3 % weniger.

| Auftrag | Dauer | Bringt | Wenn es auffliegt |
|---|---|---|---|
| Spionieren | 4 Monate | Truppen, Pläne, wahre Stimmung | Ausweisung, Beziehung − 8 |
| Belastendes Material suchen | 6 Monate | Grundlage für Erpressung | Beziehung − 15 |
| Politiker bestechen | 6 Monate | Stimme oder Vertrag | Skandal in beiden Ländern |
| Wissenschaftler abwerben, Überläufer holen | 8 Monate | Forschung kürzer, Pläne | Beziehung − 12 |
| Technik stehlen | 8 Monate | Pläne, die Forschung 25 % kürzer machen | Beziehung − 12, Handelspartner werden vorsichtig |
| Proteste befeuern | 6 Monate | Unruhen wachsen dort einen Monat schneller | Beziehung − 20, die Regierung wirkt als Opfer |
| Sabotieren | 8 Monate | ein Werk oder Projekt steht 6 Monate | Kriegsgrund für den Gegner |
| Wahl beeinflussen | 10 Monate | bis 5 Punkte für eine Partei | Sanktionen, die Partei verliert |
| Putsch unterstützen | 12 Monate | Rückhalt der fremden Regierung − 10 | Kriegsgrund, Urteil + 25 |
| Gefangene Agenten befreien | 4 Monate | deine Leute sind zurück | Beziehung − 12, die übrigen sitzen länger |
| Rebellen heimlich beliefern | läuft, bis du es beendest | Bewegung wächst schneller (`MILITAER.md`, Abschnitt 13) | Kriegsgrund, Urteil + 10 |
| Falschgeld in Umlauf bringen | 8 Monate | Preise dort steigen ein halbes Jahr lang | Beziehung − 20, Sanktionen |
| Sender kapern | 4 Monate | deine Botschaft erreicht das ganze Volk: Stimmung dort − 3 | Beziehung − 12, dein Rundfunk verliert Vertrauen |
| Angriff vortäuschen | 4 Monate | Truppen ziehen an die falsche Grenze | Spannung + 8, beim nächsten Mal glaubt es niemand |
| Kurzer Auftrag: „Manöver oder Angriff?“ klären oder eine Stadt vor dem Sturm schwächen | 1 bis 3 Monate | eine Antwort, oder zum Beispiel ein Lager, das einen Monat ausfällt (`MILITAER.md`, Abschnitt 11) | wie der lange Auftrag dazu |

### Ein Auftrag von der Akte bis zum Bericht

Aus `IDEEN-2026-12-29.md`, Kapitel 56. Neue Zahlen sind Startwerte.

1. **Anlass:** Er entsteht aus der Lage, zum Beispiel weil ein Nachbar aufrüstet
2. **Akte:** Du wählst Agent, Vorgehen und Budget. Vorsichtig dauert länger und senkt das Risiko, riskant umgekehrt. Die Akte zeigt, woraus sich die Chance zusammensetzt
3. **Unterwegs:** höchstens ein bis zwei Zwischenfälle, jeder mit Ursache: Der Agent wird beschattet, ein Informant verlangt mehr, ein größeres Ziel bietet sich an. Du machst weiter, wartest ab, zahlst nach oder brichst ab
4. **Ausgang:** voller Erfolg, Teilerfolg, stiller Fehlschlag oder aufgeflogen
5. **Bericht:** was erreicht wurde und der Hauptgrund. Nach einem Fehlschlag entscheidest du über den Agenten

- **Personalakte:** Porträt, Deckname, Sprachen und eine Eigenschaft wie charmant, nervenstark, leichtsinnig oder geldgierig. Sie verschiebt die Chance je nach Auftrag um bis zu 10 Punkte. Wer die Landessprache spricht, bekommt einen Bonus. Woher jemand kommt, zählt nicht
- **Erfahrung:** Nach drei Erfolgen steigt das Können um 1. Veteranen können Ausbilder oder Geheimdienstchef werden
- **Kaum Zufall:** Die Prozentzahl ist eine Einschätzung, denn die fremde Abwehr kennst du nicht genau. Der Ausgang folgt aus Können, Vorbereitung, der wirklichen Abwehr und deinen Entscheidungen unterwegs. Nur wenn es höchstens 5 Punkte knapp ist, entscheidet der Startwert der Partie, also nie die Uhr (Vorschlag)
- **Zu sehen:** eine Akte mit Stempel „Geheim“, Fotos und geschwärzten Zeilen, Funksprüche als Fernschreiben, Agenten als dezente Marken auf der Karte
- **Nicht nerven:** Routine erledigt der Geheimdienstchef. Auf den Tisch kommt nur, was riskant ist oder große Folgen hat
- **Erster Testauftrag:** Ein Nachbar zieht Truppen zusammen, drei Agenten stehen zur Wahl. Ist es ein Manöver oder ein Angriff? Eine Mobilmachung dauert 3 Monate, deshalb ist das ein kurzer Auftrag. Mit 4 Monaten käme die Antwort zu spät

### Ein Netz über Jahre

- **Schläfer:** Ein Agent kann in einer Fabrik oder einem Ministerium untertauchen und nichts tun. Er kostet den halben Unterhalt und wird kaum entdeckt. Weckst du ihn nach 24 Monaten oder später, beginnt sein erster Auftrag mit 20 % mehr Erfolgschance
- **Spuren:** Jede Aktion hinterlässt welche. Dieselbe Aktion im selben Land gelingt innerhalb von 24 Monaten jedes Mal schlechter, − 10 % je Wiederholung. Mit genug Beweisen folgen Skandal, Sanktionen oder Krieg
- **Funksprüche:** Wer sie abfängt und entschlüsselt, liest mit, bis der Gegner den Code wechselt. Handelst du zu auffällig danach, wechselt er früher
- **Tarnfirmen:** Eine Firma im Ausland kostet 60 Geld, bringt 4 im Monat und dazu Auskünfte über Handel und Rüstung. Fliegt sie auf, ist beides weg
- **Befreundete Dienste:** Verbündete teilen, was sie wissen, aber nicht alles. Was sie verschweigen, erkennst du nur mit einer zweiten Quelle

**Wenn eine Aktion scheitert:**

| Umgang mit den Agenten | Preis | Die übrigen Agenten |
|---|---|---|
| Retten | ein weiterer Einsatz mit Risiko | Loyalität + 5 |
| Austauschen | ein fremder Agent oder ein Zugeständnis | Loyalität + 2 |
| Fallen lassen und alles abstreiten | zuerst keiner | Loyalität − 10, einer von ihnen redet vielleicht |

### Gegenspionage

Fremde Agenten sind auch in deinem Land. Hast du einen entdeckt, wählst du:

- **Ausweisen:** sauber, die Spannung steigt
- **Festnehmen:** Aussagen oder ein Austausch. Getauscht wird Agent gegen Agent, oft an einer Brücke zwischen den Blöcken. Beide Seiten holen Leute zurück, die Spannung sinkt um 3
- **Umdrehen:** Er arbeitet für dich und meldet nach Hause, was du willst. Die Gegenseite kann das merken und dich täuschen
- **Beobachten:** führt zu seinem Netz, bis dahin spioniert er weiter

**Maulwurf im eigenen Dienst:** Scheitern Aktionen, die nur wenige kannten, sitzt vielleicht einer am Tisch. Du bekommst Hinweise, zum Beispiel wer wann wovon wusste, und grenzt die Verdächtigen ein. Beschuldigst du den Falschen, verlierst du einen treuen Mitarbeiter, und der Maulwurf macht weiter.

### Mittel der Zeit

| Epoche | Mittel |
|---|---|
| 1950er | Agenten, Funker, tote Briefkästen |
| 1960er | Spionageflugzeuge, erste Satelliten |
| 1970er und 1980er | Satelliten, Abhören |
| ab 1990 | Netze abhören, Cyberangriffe |

## 9. Nach dem Amt

**In V1** ist es noch einfach: Nach einer verlorenen Wahl siehst du die wahren Gründe und beginnst eine neue Partie oder spielst ohne Wahlen weiter. Mit V1.26 kommt die kurze Opposition als dritter Weg dazu. Alles andere folgt später, die Etappen stehen dabei.

Kein Sturz beendet die Partie. Abwahl, Putsch, Umsturz, ein verlorener Krieg, Rücktritt oder Tod beenden nur eine Amtszeit.

### Urteil der Geschichte

Am Ende jeder Amtszeit steht ein Urteil, zum Beispiel Reformer, Baumeister, Befreier, Tyrann oder Kriegstreiber, mit Begründung und Eintrag im Geschichtsbuch. Kehrt jemand zurück, wird das Urteil fortgeschrieben.

### Zwei Wege weiterzuspielen

| | Mit dem Land weiter | Mit der Person weiter |
|---|---|---|
| Du spielst | den Nachfolger | den Anführer, der sein Amt verloren hat |
| Du behältst | Land, Schulden, Verträge | Anhänger, Privatvermögen, Freunde und Feinde |
| Dein Land | regierst du | regiert ein Bot nach denselben Regeln |
| Möglich nach | jedem Ende einer Amtszeit | Abwahl, Putsch, Umsturz oder einer Niederlage, nach der der Sieger eine andere Regierung einsetzt |
| Ab Etappe | 3 | V1.26 in der kurzen Opposition, 6 in der vollen, 8 in Untergrund und Exil |

Du wählst direkt nach dem Urteil. Wer das Land behält, spielt wie bisher weiter. Wer der Person folgt, fängt klein an.

### Mit dem Land weiter: Nachfolger

Die Zustimmung beginnt bei 50. Ab Etappe 6 kannst du jemanden aufbauen, und davon hängt der Start ab:

- **Aufbau:** Du förderst jemanden aus Partei, Kabinett oder Familie mit Posten, Auftritten und Erfolgen. Sein Ansehen wächst dadurch von 20 bis höchstens 100. Ein Minister bringt das Ansehen mit, das er im Amt gesammelt hat (`STAAT.md`, Abschnitt 5)
- **Übergabe:** Ein gut vorbereiteter Nachfolger beginnt mit 60 Zustimmung, ein unbekannter mit 40
- **Demokratie:** Die Partei stellt ihn auf, die nächste Wahl bestätigt ihn oder nicht
- **Diktatur:** Du bestimmst ihn selbst. Ab 60 Ansehen wird er ungeduldig, wenn seine Loyalität sinkt (`STAAT.md`, Abschnitt 5). Fehlt ein Nachfolger, streiten die Machtstützen, und der Rückhalt beginnt 15 Punkte tiefer

### Mit der Person weiter: vier Lagen

| Lage | Wann | Vorteil | Gefahr |
|---|---|---|---|
| Opposition (6) | nach einer Abwahl, solange Parteien erlaubt sind | Sitze, Presse und Auftritte sind legal | Die Regierung kann gut sein. Dann wird die Rückkehr schwer. Nach der nächsten Wahl entscheidest du neu, ob du weitermachst |
| Exil (8) | Ein Staat nimmt dich auf, weil er dich mag oder die neue Regierung nicht | sicher, Geldgeber in Reichweite | Weit weg vom Volk: Anhänger wachsen halb so schnell. Das Gastland kann dich ausliefern |
| Untergetaucht (8) | Mindestens eine Region steht noch zu dir (Stimmung für dich ab 50) | nah an den Menschen, volles Wachstum | Razzien, Verrat, Kopfgeld |
| Gefängnis (8) | wenn die Flucht misslingt | macht dich bekannt: Anhänger + 1 im Monat | Du kannst nur Botschaften hinausschmuggeln |

- Im Gefängnis kommt alle 3 Monate eine Gelegenheit: Ausbruch mit Helfern, Austausch, Amnestie oder ein Angebot der Regierung. Nach höchstens 12 Monaten bist du frei, im Exil oder begnadigt. Zuschauen soll niemand
- Ein Sturz kündigt sich an. Wer vorher ein Konto im Ausland, einen Fluchtweg und Freunde hat, landet weicher (Abschnitt 11)

### Kurze Opposition (V1.26)

Eine einfache Vorstufe zur vollen Opposition (`IDEEN-2026-12-29.md`, Kapitel 50). Sie dauert 12 Monate und endet mit einer Neuwahl, bewusst kürzer als eine volle Amtszeit. Danach gilt wieder der normale Abstand von 48 Monaten.

- Die Figur, die dich geschlagen hat, regiert nach ihrem Programm und nach denselben Regeln wie du. Du kannst nicht bauen und keine Steuern ändern
- Jeden Monat hast du eine Aktion. Was sie bringt und kostet, steht vorher da

| Aktion | Wirkt am besten, wenn |
|---|---|
| Einen Fehler der Regierung anprangern | es wirklich einer ist. Ohne Beleg glaubt dir niemand |
| Einen Bezirk besuchen | dort eine Gruppe unter der neuen Politik leidet |
| Ein neues Programm vorstellen | es die Gruppen anspricht, die du verloren hast |
| Spenden sammeln | die nächste Aktion Geld braucht |

- Zurück gewinnst du vor allem Gruppen, denen es unter der neuen Regierung schlechter geht. Regiert sie gut, wird es schwer
- **Rückkehr:** Du übernimmst das Land so, wie es dann dasteht. Der Abzug aus der Kasse, den das Spiel ohne Wahlen kostet, gilt hier nicht
- **Scheitert sie,** bleiben die neue Partie und das Spiel ohne Wahlen
- Ab Etappe 6b dauert die Opposition bis zur nächsten regulären Wahl, mit Fragen im Parlament und eigener Bewegung

### Eine Bewegung aufbauen (friedlich ab Etappe 6, im Untergrund ab 8)

In Etappe 6 gibt es nur die friedliche Protestbewegung aus der Opposition heraus. Alles, was Verstecke, Waffen oder fremde Geldgeber braucht, kommt mit Etappe 8.

Am Anfang stehen wenige Treue, kaum Geld und kein Gebiet. Die Art der Bewegung bestimmt die Mittel:

| Bewegung | Mittel | Stark, wo | Kehrt am ehesten zurück durch |
|---|---|---|---|
| Protestbewegung | Demonstrationen, Aufrufe, Presse | Studenten, Gläubige und Bürger unzufrieden sind | freie Wahlen, Verhandlung |
| Untergrundpartei | Flugblätter, Netze in Betrieben, Streiks | viele Arbeiter leben | Volksaufstand, Wahlen |
| Exilregierung | Diplomatie, Anerkennung, Auslandssender | du Ansehen und Fürsprecher hast | Verhandlung, Druck von außen |
| Rebellengruppe | Sabotage, Überfälle auf Posten, Guerillakrieg | Gebirge, Wald und offene Grenzen liegen | Bürgerkrieg, Putsch mit Teilen der Armee |

Vier Werte zählen: **Anhänger** je Region (0 bis 100), **Geld**, **Deckung** (0 bis 100) und bei Rebellen **Waffen**.

| Was geschieht | Anhänger |
|---|---|
| Je 10 Punkte, die die Stimmung einer Region unter 45 liegt | + 1 im Monat |
| Aktion gelungen, über die alle reden | + 3 |
| Ein Märtyrer | + 5 |
| Die Regierung macht es gut (Stimmung ab 55) | − 1 im Monat |
| Razzia | − 5, Deckung − 10 |
| Verrat in den eigenen Reihen | − 10 |
| Zivile Opfer durch dich | − 8, und das Urteil der Welt trifft auch dich |

Je schlechter die neue Regierung regiert, desto schneller wächst du. Gewalt gegen Unbeteiligte schadet immer der eigenen Sache.

| Geldquelle | Bringt | Preis |
|---|---|---|
| Spenden | 1 Geld im Monat je 10 Anhänger | keiner |
| Schmuggel | 5 bis 15 im Monat | Deckung − 2 im Monat, schlechter Ruf |
| Konzern | einmalig 50 bis 150 | Lizenz nach der Rückkehr |
| Eigene Söldnergruppe (8) | 20 im Monat je Auftrag | Der Auftraggeber bestimmt den Gegner. Ist es der Falsche, laufen dir Anhänger davon |
| Fremder Staat | 10 bis 40 im Monat, dazu Waffen, Berater oder ein Rückzugsraum | je Zusage eine Bedingung, zum Beispiel Stützpunkt, Ölrechte oder Bündnis. Wer sie später bricht, hat einen Feind, der alles weiß |

| Stufe | Ab Anhängern | Neu möglich | Ab Etappe |
|---|---|---|---|
| Zelle | 0 | werben, Geld sammeln, ab Etappe 8 auch Verstecke suchen | 6 |
| Netz | 15 in einer Region | Streiks, Flugblätter, Sabotage, Überfälle | 8 |
| Befreites Gebiet | 35 in einer Region mit Gebirge, Wald oder Grenze zu einem Förderer | eigene Verwaltung, Steuern, Ausbildung | 10, in Kolonien 5 (`MILITAER.md`, Abschnitt 13) |
| Offener Bürgerkrieg | 50 in drei Regionen, oder eine Machtstütze läuft über | reguläre Verbände, Fronten, Anerkennung durch andere Staaten (`WELT.md`, Abschnitt 11) | 10 |

**Der Gegenspieler schläft nicht.** Die neue Regierung jagt dich mit Geheimpolizei, Militär und Propaganda. Ein Kopfgeld verdoppelt das Risiko von Verrat. Wird sie schwach, bietet sie Amnestie oder Verhandlungen an, und nicht jedes Angebot ist ehrlich.

### Spielen als Rebell (Etappe 8, größer in 10)

Füllt die vier Stufen mit Handlungen (`IDEEN-2026-12-29.md`, Kapitel 51). Werte und Schwellen bleiben wie oben. Statt im Büro sitzt du in einem Versteck mit Karte, Funkgerät und wenigen Vertrauten. Die Bewegung bekommt Namen, Fahne und Ziel.

**Innerer Kreis:** drei bis fünf Vertraute mit Rolle und Loyalität: Feldkommandant, Kassenwart, Stimme der Bewegung, Kundschafter. Jeder führt im Monat eine Aktion aus. Wer dir vor dem Sturz treu war, ist eher dabei. Verrat kündigt sich an wie bei Ministern (`STAAT.md`, Abschnitt 5).

| Stufe | Was du tust | Ab Etappe |
|---|---|---|
| Zelle | Versteck wählen und wechseln (Keller, Berghütte, Hof an der Grenze), alte Kontakte aufsuchen, werben, Geld sammeln, abtauchen und so Deckung zurückgewinnen | 8 |
| Netz | Aufträge auf der Karte, leise oder laut, mit gewähltem Team. Chance und Risiko stehen vorher da | 8 |
| Befreites Gebiet | Lager mit Lazarett, Werkstatt und Funkstation ausbauen, die Menschen mit Nahrung, Schule und Arzt versorgen, festlegen, wie streng deine Ordnung ist, mit anderen Gruppen verhandeln | 10 |
| Offener Bürgerkrieg | reguläre Verbände führen, Offiziere abwerben, um Anerkennung werben. Was du zerstörst, musst du später wieder aufbauen | 10 |

- **Die ersten vier Aufträge (Vorschlag):** Lieferung abfangen, Gefangene befreien, eine Leitung oder Brücke lahmlegen, Geheimsender betreiben. Posten überfallen und Informanten in Behörden gewinnen folgen
- **Laut oder leise:** Laute Aktionen bringen Anhänger und kosten Deckung
- **Selbst spielen:** Wichtige Aufträge gehen als kleines Gefecht mit den Regeln der Stadtschlacht. Rückzug ist ein gültiger Ausgang, und abgeben kannst du immer
- **Der Jäger:** Ein Gegenspieler mit Namen leitet die Fahndung und lernt aus deinen Mustern. Der Fahndungsdruck je Region steht auf der Karte
- **Angebote der Regierung** (Amnestie, Posten, geteilte Macht) können den inneren Kreis spalten
- **Zu sehen und zu hören:** Fahndungsplakate mit deinem Gesicht und eigene Musik für den Untergrund, ab Etappe 10 auch immer mehr Fahnen in befreiten Dörfern und der Einzug in die Hauptstadt als Szene
- Aktionen gegen Unbeteiligte bietet das Spiel nicht an (Vorschlag). Trifft es trotzdem welche, gilt die Tabelle oben: Anhänger − 8

### Zurück an der Macht

| Weg | Braucht | Zustimmung am Anfang | Erbe |
|---|---|---|---|
| Wahlsieg | erlaubte Parteien und 50 % | wie das Wahlergebnis | sofort anerkannt, meist eine Koalition |
| Verhandlung | 35 Anhänger und eine schwache Regierung | 50 | geteilte Macht, Amnestie für beide Seiten |
| Volksaufstand | Revolution nach Abschnitt 5 | 60 | hohe Erwartungen, leere Kasse |
| Putsch mit Teilen der Armee | Rückhalt des Militärs beim Gegner unter 30 und ein General auf deiner Seite | 45 | Diktatur, und der General will seinen Lohn |
| Sieg im Bürgerkrieg (10) | Hauptstadt und die Mehrheit der Regionen | 50 | Trümmer, Gefangene, Flüchtlinge |

- Danach regierst du wieder einen ganzen Staat, mit allen alten und neuen Feinden. Geldgeber erinnern dich an deine Zusagen
- Über Amnestie, Prozesse und Archive entscheidest du selbst. Harte Rache legt den Grund für den nächsten Untergrund
- Bleibt eine Bewegung 12 Monate lang unter 10 Anhängern, löst sie sich auf. Dann übernimmst du die laufende Regierung oder ein anderes Land. Ein Spielende gibt es auch hier nicht
- **Bots können das auch:** Gestürzte Bot-Führer gründen Bewegungen und kehren zurück, wenn Ehrgeiz, Anhänger und Geld reichen. Höchstens eine je Land, sie zählt zu den Akteuren aus `WELT.md`, Abschnitt 12

## 10. Grenzen und Flüchtlinge (Etappe 6)

### Grenzanlagen

Jeder Grenzabschnitt zu einem Nachbarn lässt sich in fünf Stufen ausbauen. Jede hält mehr auf, kostet mehr und wird vom eigenen Volk und der Welt schlechter beurteilt.

| Stufe | Bau | Unterhalt im Monat | Hält auf | Handel über Land | Volk und Welt |
|---|---|---|---|---|---|
| Offene Grenze | keiner | keiner | 0 % | voll | Bürgerbewegung + 2, Patrioten − 1 |
| Kontrollposten | 2 Monate, 30 Geld | 1 Geld | 25 % | − 5 % | neutral |
| Zaun | 4 Monate, 60 Geld, 8 Stahl | 2 Geld | 50 % | − 15 % | Patrioten + 3, Bürgerbewegung − 3, Ansehen − 3 |
| Mauer mit Wachtürmen | 10 Monate, 150 Geld, 40 Stein, 10 Stahl | 6 Geld | 80 % | − 35 % | alle Gruppen − 3, Ansehen − 10 |
| Todesstreifen | 6 Monate, 150 Geld, 10 Stahl | 10 Geld | 95 % | − 60 % | alle Gruppen − 6, Ansehen − 20. Jeder Tote ist ein möglicher Funke und Urteil der Welt + 5 |

- **Was sie aufhält:** Schmuggel (7), fremde Agenten (8), Waffen für Rebellen (8), Flüchtlinge und das eigene Volk. Scharfe Kontrollen bremsen immer auch den Handel
- **Grenzpolizei:** Ab dem Kontrollposten gehört eine Einheit dazu. Bekommt der Topf Verwaltung zu wenig Geld oder ist der Schwarzmarkt größer als 30 %, wird sie bestechlich und hält nur halb so viel auf
- **Lücken und Tunnel:** Schmuggler und Fluchthelfer finden Schwachstellen. Alle 12 Monate sinkt die Wirkung um 10 Punkte, bis Aufklärung und Reparatur sie schließen
- **Wer gehen will:** Liegt die Stimmung einer Region unter 27 oder die Angst über 50, verlassen jeden Monat 0,5 % der Menschen das Land, zuerst Fachkräfte. Eine Mauer hält sie, aber nicht ihre Gründe: Die Schwellen für Proteste bleiben, und der Untergrund wächst um 1 im Monat
- **Der Fall einer Mauer** ist ein Weltereignis. Öffnest du sie selbst, bringt das 15 Ansehen und alle Gruppen + 5. Reißt das Volk sie ein, ist es ein Funke für jedes Nachbarland mit schlechter Stimmung. In geteilten Ländern öffnet beides den Weg zur Einheit

### Wenn Flüchtlinge kommen

Wellen entstehen aus Krieg, Hunger, Verfolgung, Katastrophen oder Armut in der Nähe und ziehen sichtbar über die Karte zum nächsten sicheren Land. Zu Hause musst du antworten:

| Antwort | Sofort | Später |
|---|---|---|
| Aufnehmen | Nahrung und Wohnraum nötig, Ansehen + 5, Patrioten − 5, Bürgerbewegung + 5 | Arbeitskräfte, wenn die Integration gelingt |
| Lager | billig, niemand ist zufrieden | Nach 12 Monaten drohen Seuchen und Kriminalität |
| Weiterleiten | kostet nichts | Beziehung zum nächsten Land − 5 |
| Abweisen | Patrioten + 5, Bürgerbewegung − 6, Ansehen − 5 | Viele kommen heimlich |
| Grenze schließen | hält so viele auf wie die Grenzanlage | Bilder von der Grenze gehen um die Welt |

- **Integration** dauert 24 Monate und braucht Wohnraum, Arbeit und Schulen. Fehlt eines davon, dauert sie 12 Monate länger, und die Region verliert solange 2 Stimmung
- **Druckmittel:** Staaten schicken Flüchtlinge gezielt weiter oder halten sie gegen Geld zurück. Das ist am Verhandlungstisch ein Posten wie jeder andere (Abschnitt 7)

## 11. Der Anführer als Person (Etappe 6)

Du spielst einen Menschen, kein Amt. Seine Schwächen gehören dazu.

- **Alter und Gesundheit:** Ein Anführer beginnt mit 50 Jahren. Ab 65 kann er krank werden und sterben. Das kündigt sich mindestens 6 Monate vorher an. Eine Krankheit kannst du offen zugeben (Zustimmung − 3, der Nachfolger rückt in den Blick) oder verbergen (Spur + 5 im Monat). Zurücktreten geht jederzeit
- **Familie:** Partner und bis zu drei Kinder. Sie bringen Sympathie, Skandale und mögliche Nachfolger ab 25 Jahren. In der Demokratie wirkt eine Erbfolge verdächtig (Ansehen des Nachfolgers − 15), in der Diktatur ärgert sie ehrgeizige Generäle
- **Privatvermögen (8):** Du hast ein eigenes Konto, getrennt von der Staatskasse, und kannst Geld ins Ausland bringen. Es rettet dich nach einem Sturz (Abschnitt 9). Je 50 Geld im Ausland entstehen 5 Spuren, und auffliegen ist teuer: Skandal, Zustimmung − 10. Einzelheiten unten
- **Doppelgänger (8):** halbiert in autoritären Staaten die Gefahr eines Attentats. Kommt es heraus, glaubt dir bei keinem Auftritt mehr jemand

### Privatvermögen, Luxus und Einfluss (Etappe 8)

Aus `IDEEN-2026-12-29.md`, Kapitel 58. Sanktionen und Zölle sind ausdrücklich von Finn gewünscht. Das Privatkonto gehört der Figur, auch nach einem Sturz.

| Einnahme | Tempo | Kehrseite |
|---|---|---|
| Gehalt, später Memoiren, Vorträge, Firmenanteile und Immobilien | langsam | keine |
| Geschenke von Konzernen, Posten für Verwandte, Geschäfte mit Vorwissen | mittel | Grauzone, die Presse fragt nach |
| Bestechung, Provisionen, Geld aus der Staatskasse | schnell | jede Zahlung hinterlässt Spuren, und wer dich bezahlt hat, will einen Gefallen |

| Ausgabe | Nutzen | Kehrseite |
|---|---|---|
| Luxus: Auto, Villa, Yacht, Kunst, Privatinsel, ab den 1960ern ein Privatjet | In der Villa empfängst du Gäste, ein gepanzertes Auto schützt, der Jet spart Reisezeit und ist ein Fluchtweg. Besitz ist auf der Karte zu sehen | Unterhalt. Lebt das Volk in Not, schadet Prunk der Stimmung. Wer bescheiden lebt, gewinnt Sympathie |
| Einfluss: Abgeordnete, Richter, Generäle, Polizeichefs, eine Zeitung oder ein Sender, der eigene Wahlkampf | bringt Stimmen, Schutz oder gute Presse | hält nur, solange du zahlst, und kann auffliegen |
| Stiftungen und Spenden | Ansehen, ganz legal | teuer und langsam |

- **Erster Schritt:** Privatkonto mit Gehalt und Bestechung, drei Luxusgüter, ein Weg zum Einfluss, Auslandskonto
- **Der ehrliche Weg** bleibt gleichwertig. Korruption hilft kurz und schadet lange. In der Diktatur ist sie leichter, macht aber abhängig und verhasst
- **Nach dem Sturz** wird Besitz im Inland meist beschlagnahmt. Was im Ausland liegt, bleibt eher erhalten, lässt sich verkaufen und bezahlt Exil, Leibwächter, Söldner oder deine Bewegung. Gekaufte Freunde helfen dir oder verraten dich

**Persönliche Sanktionen (zweiter Schritt):**
- Andere Staaten oder der Weltrat frieren Auslandskonten ein, beschlagnahmen Besitz im Ausland und verbieten die Einreise, auch für Familie und Vertraute
- Sanktionen gegen das Land senken die Erträge deiner Firmen und machen fremden Luxus knapp. Zölle verteuern ihn. Wer Zölle zum eigenen Vorteil setzt, riskiert einen Skandal
- Strohleute, Drittstaaten und Gold umgehen das. Es kostet und kann auffliegen
- Du kannst dieselben Mittel gegen andere Staatschefs einsetzen. Getroffene Eliten drängen dann ihre eigene Regierung

### Reden

Du wählst Ton und Botschaft. Es wirkt, was zur Lage passt:

| Ton | Hilft | Schadet |
|---|---|---|
| kämpferisch | nach einem Angriff oder Verlust: Soldaten und Gläubige + 4 | im Frieden: Nachbarn werden misstrauisch, Studenten − 3 |
| versöhnlich | nach Protest und Niederlage: Arbeiter, Studenten und Minderheiten + 4 | bei offener Bedrohung: Soldaten − 3 |
| nüchtern | in einer Wirtschaftskrise: Unternehmer und Beamte + 4 | nach einer Katastrophe wirkt es kalt: alle − 1 |

Eine Rede gegen den Augenschein wirkt umgekehrt. Wer vor leeren Speichern von Wohlstand spricht, verliert 4 bei allen Gruppen. Kosten und Sperrzeit gelten wie im Wahlkampf und im Parlament.

### Rede vom Balkon

Vom Regierungssitz oder in einer Region sprichst du direkt zur Menge, höchstens alle 6 Monate. Wie viele kommen und wie sie klingen, folgt der Stimmung vor Ort:

| Stimmung | Die Menge | Wirkung |
|---|---|---|
| ab 55 | jubelt | Region + 4 für 3 Monate, Ansehen + 1 |
| 40 bis 54 | wartet ab | Der Ton entscheidet, wie bei jeder Rede |
| unter 40 | pfeift | Region − 3, die Bilder gehen durch das Land. Unter 30 kann es ein Funke sein (Abschnitt 5) |

Ab dem autoritären Staat kannst du die Menge bestellen. Dann jubelt sie immer, kostet 20 Geld und beweist dir nichts.

### Personenkult und Zeichen des Staates

| Mittel | Wirkung | Kehrseite |
|---|---|---|
| Porträts und Statuen | Angst + 2, Patrioten + 2 je Region | in Demokratien Spott: Bürgerbewegung − 4 |
| Stadt nach dir benennen | Region + 4, solange du oben bist | der alte Name kehrt mit deinem Sturz zurück |
| Flagge oder Hymne ändern | formt, wer dazugehört: eine Gruppe + 5, eine andere − 5 | nur alle 10 Jahre glaubwürdig |
| Feiertag einführen | die Gruppe, die ihn feiert, + 3. Jedes Jahr ein Fest, das die Stimmung zeigt, wie sie ist | Betriebe stehen still: − 1 % Ertrag im Jahr, höchstens 6 eigene Feiertage |
| Feiertag abschaffen | + 1 % Ertrag im Jahr | die Gruppe, die ihn feiert, − 5 |

Porträts, Statuen und Städtenamen brauchen mindestens einen autoritären Staat, sonst wirken sie lächerlich. Nach einem Sturz fällt der Kult als Erstes, und jede Statue, die stürzt, hebt die neue Regierung um 1 Zustimmung.

## 12. Ereignisse

Ereignisse entstehen aus der Lage. Der Zufall wählt höchstens unter mehreren gleich passenden und verschiebt den Monat. Wahlen, Streiks und Krisen am Weltmarkt haben immer eine Ursache, die du vorher sehen kannst. Jedes hat eine Voraussetzung, Vorzeichen und mindestens zwei Auswege, deren Folgen vorher dastehen. Fest geschriebene Daten gibt es nicht. Naturkatastrophen, Unglücke in Gruben und Werken und Großprojekte folgen `PLAN.md` und `WELT.md`.

### Entscheidungen in V1

Alle 2 bis 4 Monate liegt in Westdeutschland eine Akte auf dem Tisch, mindestens 16 verschiedene gibt es.

- Jede hat einen Absender: eine erfundene Person mit Amt und Ort, zum Beispiel ein Zechendirektor aus dem Ruhrgebiet oder eine Bäuerin aus Bayern. Dieselben Köpfe melden sich wieder
- Sie kommt nur, wenn der Spielstand dazu passt, und betrifft einen bestimmten Bezirk
- 2 bis 4 Antworten, alle Folgen stehen vorher da, keine ist einfach die beste
- Manche haben ein Nachspiel: Wer etwas zusagt, wird nach 6 Monaten daran erinnert

### Aus der Lage der Welt

| Ereignis | Nur wenn | Vorzeichen | Auswege | Ab Etappe |
|---|---|---|---|---|
| Kraftwerksunglück | Werk alt, überlastet oder Unterhalt gespart | Ingenieure warnen | offen informieren, vertuschen, abschalten | 6 |
| Flüchtlingswelle | Krieg, Hunger, Verfolgung oder eine Katastrophe nebenan | Posten melden erste Familien | siehe Abschnitt 10 | 6 |
| Ölkrise | Kartell oder gesperrte Engstelle, Vorräte unter 6 Monaten | Preis steigt 3 Monate lang | sparen, teuer kaufen, verhandeln, auf Kohle umstellen | 7 |
| Börsencrash | Kurse stiegen 24 Monate lang schneller als die Wirtschaft | die Wirtschaftszeitung warnt | Banken stützen, Börse schließen, laufen lassen | 7 |
| Besetzte Botschaft, Geiselnahme | Beziehung unter − 40 oder ein aufgeflogener Einsatz | Demonstrationen vor dem Tor | verhandeln, Vermittler, befreien | 8 |
| Anschlag auf Politiker, Infrastruktur oder einen öffentlichen Ort | Untergrund über 60, eine Rebellengruppe ab der Stufe „Netz“ oder fremde Geldgeber. Terrorgruppen gibt es ab 1970 | Hinweise des Geheimdienstes | siehe unten | 8 |

### Anschläge als Krise (Etappe 8)

Terror ist im Spiel eine Bedrohung und eine Prüfung für den Rechtsstaat, nie eine Belohnung.

**Vorher:** Ein guter Geheimdienst warnt 1 bis 3 Monate früher. Dann greifst du sofort ein und verhinderst den Anschlag, oder du beobachtest weiter und findest vielleicht die Hintermänner. Wartest du zu lange, geschieht er.

**Danach** erwartet das Volk Schutz, und Presse und Opposition fragen, was du wusstest:

| Antwort | Sofort | Später |
|---|---|---|
| Notstand | 6 Monate Ruhe, Dekrete gelten (Abschnitt 1) | Untergrund + 10, jede Verlängerung kostet einen Säulenpunkt |
| Mehr Überwachung | nächste Warnung kommt früher | Bürgerbewegung − 4. Bleibt sie, kostet sie einen Säulenpunkt |
| Zugeständnisse | die Gruppe verliert Zulauf, Patrioten − 4 | andere lernen, dass Gewalt wirkt, wenn du die Ursache nicht wirklich behebst |
| Verhandeln mit den Gemäßigten | dauert 6 Monate, das Volk murrt | die Gruppe spaltet sich, der harte Kern wird klein |

Härte beruhigt schnell und bringt der Gruppe auf Dauer neue Anhänger. Wie ein solcher Konflikt endet, steht in `WELT.md`, Abschnitt 12.

### Aus dem Leben des Anführers (Etappe 6)

| Ereignis | Nur wenn | Was du entscheidest |
|---|---|---|
| Attentat | Untergrund über 60, ein verratener Verbündeter oder ein Todfeind | Vorher: mehr Schutz oder Nähe zum Volk. Danach: Milde bringt Ansehen, Härte bringt Angst. Überlebst du, steigt die Zustimmung um 8 |
| Krankheit | ab 65 oder nach langen Krisen | zugeben, verbergen, vertreten lassen |
| Familienskandal | Spuren aus Privatvermögen, Affäre oder Posten für Verwandte | decken, fallen lassen, zugeben |
| Tod eines Ministers | Alter, Unglück oder ein Feind im Amt | Wer rückt nach, und wer fühlt sich übergangen? |

### Kultur, Stars und Sport

| Moment | Wird möglich durch | Bringt |
|---|---|---|
| Welterfolg eines Films | freie oder kluge Filmförderung, Fernsehnetz | Ansehen + 6, im Ausland beliebter |
| Weltmeistertitel im Nationalsport | Schulen, Vereine, gute Versorgung | alle Gruppen + 5 für 6 Monate |
| Großer Wissenschaftspreis | Universitäten und offene Forschung | Ansehen + 8, Forschung 5 % schneller |

- **Stars (10):** Hinter den Momenten stehen erfundene Persönlichkeiten aus Sport, Musik, Film und Wissenschaft, höchstens drei zugleich je Land. Du kannst sie fördern, für dich werben lassen, verbieten, ausbürgern oder einsperren. Sie haben eine eigene Meinung. Wer sich eingeengt fühlt, bleibt nach einer Reise im Ausland, und die ganze Welt sieht zu
- **Nationalsport (10):** Du wählst eine Sportart für dein Land und kannst sie jährlich fördern (Startwert 20 Geld). Die Liga läuft jedes Jahr von selbst, ihre Mannschaften kommen aus deinen Städten, und ein Meister hebt seine Region um 2. Alle 4 Jahre gibt es ein großes Turnier. Ein Sieg hebt das ganze Land, eine Niederlage gegen einen Rivalen ärgert es kurz
- **Weltspiele (10):** Alle 4 Jahre lädt ein Land die Welt ein. Ausrichten kostet viel und bringt Ansehen. Ein **Boykott der Weltspiele** ist ein politisches Zeichen: Das Gastland verliert Ansehen, die Spannung steigt, und die eigenen Sportler sind enttäuscht

Die Momente aus der Tabelle gibt es klein ab Etappe 6, alles andere kommt mit dem kulturellen Einfluss in Etappe 10.

## 13. Wie alles zusammenspielt

Ein Beispiel, das ohne festes Drehbuch entstehen kann. Du regierst Österreich als Demokrat:

1. Öl wird knapp, du schließt ein geheimes Abkommen mit der Sowjetunion
2. Das Tagesblatt bekommt einen Hinweis, vielleicht von einem westlichen Geheimdienst
3. Du leugnest. Die Enthüllung folgt, der Bund der Arbeit verlässt die Koalition
4. Ein Misstrauensvotum droht. Du kannst verhandeln, zurücktreten und neu wählen lassen oder den Notstand ausrufen
5. Der Notstand rettet dein Amt, aber die Westmächte prüfen Sanktionen, und dein Innenminister bekommt Zweifel
6. Ein Toter bei einer Demonstration wird zum Funken. Die Armee zögert, du verlierst das Amt und fliehst in die Schweiz
7. Die neue Regierung regiert schlecht. Aus drei Vertrauten wird eine Bewegung, und vier Jahre später stehst du wieder zur Wahl

## 14. Reihenfolge beim Bauen

- **Etappe 2:** Parteien, Abstimmungen, Koalition, Wahlen, einfache Schlagzeilen
- **Etappe 3:** Startwahl Demokratie oder Diktatur, Dekrete, Machtstützen und Putschgefahr, Urteil der Geschichte und Nachfolger, Ereignisse mit Auswegen
- **V1:** drei Gruppen und vier Parteien in beiden Spielarten, Wohnungsbau und Mitbestimmung, Stimmung je Bezirk, Entscheidungen mit Absendern und Nachspiel, ein Blatt je Gruppe, Bürger zum Anklicken, Leserbriefe, Wahlkampf mit Besuchen und Wahlabend
- **V1.22 bis V1.26:** Gegenkandidatur, Radioduell, Stärke der Opposition, zweite Amtszeit, kurze Opposition
- **Etappe 4:** Gesetz Wehrdienst
- **Etappe 5:** Gipfeltreffen mit Dossier, Ton und Teilabkommen (5a), Konferenzen (5b), Deals aus allem, Vertrauen und Gedächtnis, Gesetz über Söldner
- **Etappe 6a:** acht Gruppen und Veteranen, Stimmung in jeder Region der Welt, Proteste in sechs Stufen mit Anführern und sechs Antworten, fünf Medien, Journalisten, Skandale, Ausschuss, Misstrauensvotum, voller Wahlkampf mit Reden, auch vom Balkon
- **Etappe 6b:** vier Stufen der Staatsform mit Übergängen, Versuchung, Gegenspielern und Säulenanzeige, Selbstputsch, entscheidende Nacht und Stil der Diktatur, neue Gesetze, Wahlrecht, Wahlkreise und Wahlbetrug, Gerichte, Volksabstimmungen, Geheimpolizei, Zensur und Auslandssender, Grenzanlagen, Flüchtlinge und Hilfsorganisationen, der Anführer als Person, Nachfolger aufbauen, Opposition und friedliche Bewegung nach einer Abwahl, Personenkult, Feiertage, kleine kulturelle Momente, Briefe an dich
- **Etappe 7:** Gesetze zur Wirtschaft, Ereignisse rund um Öl und Börse, Fernsehduell ab 1960
- **Etappe 8:** Agenten mit Netz, Schläfern und Akten, kurze Aufträge, Privatkonto mit Luxus und Einfluss, persönliche Sanktionen, Versteck und innerer Kreis, Maulwurf, Tarnfirmen, Anschläge als Krise, Erpressung, geheime Verträge, Gegenspionage, Exil, Untergrund und eigene Bewegung, Einmischung von außen. Neue Mittel folgen der Technik in Etappe 9 und 13
- **Etappe 10:** befreite Gebiete und Bürgerkrieg, Weltgericht, voller kultureller Einfluss mit Stars, Nationalsport und Weltspielen
- **Etappe 13:** soziale Medien ab 2010 und neue Wünsche der Generationen (`WELT.md`, Abschnitt 17)

Etappe 6 ist groß und deshalb geteilt. Was in der Testpartie keinen Spaß macht, bleibt weg.
