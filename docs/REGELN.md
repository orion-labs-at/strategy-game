# Spielregeln mit Startwerten

Diese Werte sind ein durchgerechneter Anfang, aber noch nicht im Spiel getestet. Sie gehören in Datendateien, nicht in den Programmcode. Weicht `spiellogik-entwurf.js` ab, gilt diese Datei.

## 1. Zeit

- 1 Spielmonat = 12 Sekunden bei Normaltempo. Tempo: Pause, 1x, 2x, 4x
- 1950 bis 1990 = 480 Monate = 96 Minuten bei Normaltempo ohne Pausen
- Die Logik rechnet in festen Schritten von 0,25 Sekunden. Das Tempo ändert nur die Zahl der Schritte, nie das Ergebnis
- In der Pause kann man alles planen und befehlen
- Bei Kriegserklärung, Wahl und wichtigen Depeschen pausiert das Spiel automatisch (abschaltbar)

## 2. Reihenfolge

**Jeder Schritt:** Befehle ausführen → Bau und Ausbildung → Produktion und Träger → Armeen → Kämpfe → Bots

**Jeder Monatswechsel:** Handel → Verbrauch → Steuern und Unterhalt → Bevölkerung → Stimmung → Verträge und Gesetze → Geheimdienst → Ereignisse → Wahl

Die Reihenfolge ist fest. Sonst liefert derselbe Startwert unterschiedliche Partien.

## 3. Bauzeiten

| Gebäude | Monate | Sekunden bei 1x |
|---|---|---|
| Holzfäller, Bauernhof, Wohnhaus | 1 | 12 |
| Steinbruch, Lagerhaus, Vorposten | 2 | 24 |
| Erzmine, Ölförderung, Bürgerzentrum | 3 | 36 |
| Stahlwerk, Fabrik, Waffenwerk, Kaserne | 4 | 48 |
| Festung, Flugplatz | 8 | 96 |
| Großprojekt | 40 | 480 |

## 4. Ausbildung

1 Einwohnerpunkt steht für 10.000 Menschen. Jeder Verband kostet 1 Einwohnerpunkt (Flugzeugträger 2), der dann als Arbeitskraft fehlt.

| Verband | Dauer | Kosten | Unterhalt je Monat | Angriff / Abwehr |
|---|---|---|---|---|
| Infanterie | 3 Monate (36 s) | 2 Waffen, 20 Geld | 2 Geld, 1 Nahrung | 4 / 6 |
| Artillerie | 5 Monate (60 s) | 4 Waffen, 2 Stahl, 50 Geld | 3 Geld, 1 Nahrung | 7 / 2 |
| Kampfpanzer | 6 Monate (72 s) | 4 Waffen, 5 Stahl, 90 Geld | 4 Geld, 1 Nahrung, 1 Öl | 9 / 5 |
| Erdkampfflugzeug | 9 Monate (108 s) | 6 Waffen, 6 Stahl, 150 Geld | 6 Geld, 1 Nahrung, 2 Öl | 8 / 2 |
| Agent | 6 Monate (72 s) | 80 Geld | 5 Geld | – |

- Das sind die vier Einheiten der ersten Kriegsetappe und der Agent. Alle weiteren stehen in `MILITAER.md`
- Eine Kaserne bildet einen Verband nach dem anderen aus. Warteschlange: höchstens 5
- Mehr Kasernen heißt mehr gleichzeitig. Vier Infanterieverbände dauern in einer Kaserne 12 Monate, in zwei Kasernen 6
- **Voraussetzungen:** Panzer brauchen ein Stahlwerk im Land, Flugzeuge einen Flugplatz, Agenten eine Geheimdienstzentrale
- **Schnellausbildung:** halbe Zeit, dafür nur 60 % Kampfkraft. Der Rest wächst über 6 Monate Dienst nach
- **Erfahrung:** Verbände gewinnen durch Kampf bis zu 30 % Stärke. Aufgefüllte Verluste senken sie wieder
- **Reserve:** Entlassene Verbände bleiben 5 Jahre Reservisten. Sie sind nach 1 Monat wieder einsatzbereit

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

## 5. Kampf

Kampfkraft = Grundwert × Gelände × Nachschub × Moral × Erfahrung

| Einfluss | Wert |
|---|---|
| Wald / Gebirge / Festung (nur Verteidiger) | × 1,3 / × 1,6 / × 1,8 |
| Mehrere Geländevorteile | nur der höchste zählt |
| Nachschub voll | × 1,0 |
| Nachschub 2 Monate unterbrochen | × 0,6 |
| Nachschub 4 Monate unterbrochen | × 0,3 und laufende Verluste |
| Moral | × 0,8 bis × 1,2 |

- Panzer sind stark im offenen Gelände, im Gebirge und gegen Festungen nur halb so stark
- Artillerie senkt den Festungsbonus von × 1,8 auf × 1,3
- Die Luftwaffe greift Nachschub und Industrie an, kann aber kein Gebiet halten
- Verluste fallen über Zeit an. Rückzug ist jederzeit möglich, kostet aber zusätzliche Verluste

**Rechenbeispiel:** 3 Infanterieverbände greifen 2 in einer Festung an. Angriff 3 × 4 = 12, Abwehr 2 × 6 × 1,8 = 21,6. Der Angriff scheitert. Mit 2 Artillerieverbänden dazu: Angriff 12 + 14 = 26, Abwehr 2 × 6 × 1,3 = 15,6. Jetzt gelingt er.

## 6. Transport, Strom und Entwicklung

| Weg | Transportkosten je Strecke |
|---|---|
| Feldweg | 2,0 |
| Straße | 1,0 |
| Bahn | 0,5 |
| Fluss | 0,4 |
| Seeweg | 0,3 |
| Gebirge ohne Pass oder Tunnel | × 2 |

- Umladen zwischen zwei Verkehrsmitteln kostet zusätzlich 1,0. Kurze Wege lohnen sich deshalb auf der Straße
- Durchfahrtsgebühr: 0 bis 20 % des Warenwerts. Hohe Gebühren führen zu Umwegen und Ärger
- Jede Route hat eine Höchstmenge. Ist sie voll, weicht der Handel aus oder wartet
- Fehlen 10 % Strom, sinkt die Industrieproduktion um 10 %. Ab 30 % fallen auch Bahn und Radio aus, und die Stimmung sinkt

| Ausbau einer Region | Dauer |
|---|---|
| Straße / Bahn | 6 / 12 Monate |
| Hafen | 12 Monate |
| Kohle- oder Ölkraftwerk | 10 Monate |
| Wasserkraftwerk | 24 Monate |
| Entwicklungsstufe | 36 Monate, wenn alle Voraussetzungen erfüllt bleiben |

Von Stufe 1 bis 5 vergehen so mindestens 12 Jahre.

## 7. Politik

| Vorgang | Dauer |
|---|---|
| Gesetz in der Demokratie | 3 Monate bis zur Abstimmung |
| Gesetz in der gelenkten Demokratie | 1 Monat |
| Dekret in der Diktatur | sofort |
| Volle Wirkung eines Gesetzes | nach 6 Monaten |
| Gleiches Gesetz erneut ändern | frühestens nach 12 Monaten |
| Erste Wahl / danach | nach 30 / alle 48 Monate |
| Mobilmachung | 3 Monate, für andere sichtbar |
| Kündigung eines Nichtangriffspakts | 6 Monate, sonst gilt es als Vertragsbruch |
| Geheimdienstaktion | 4 bis 12 Monate |
| Waffenruhe nach Frieden | 24 Monate |
| Volksabstimmung über eine Staatsgründung | 6 Monate Vorbereitung |
| Aufbau der neuen Regierung | 3 Monate, bis dahin keine Verträge |
| Entscheidung eines Staates über Anerkennung | 1 bis 6 Monate |
| Erneuter Antrag im Weltrat nach Ablehnung | nach 12 Monaten |

## 8. Regeln gegen kaputte Partien

- **Kein Totalausfall:** Der Regierungssitz liefert immer etwas Holz, Stein und Nahrung. Niemand bleibt endgültig stecken
- **Kein unaufhaltsamer Vorsprung:** Große Reiche haben längere Wege, mehr Widerstand und mehr Gegner
- **Kein Warten ohne Entscheidung:** Alle 2 bis 3 Minuten passiert etwas, das eine Antwort verlangt
- **Keine Überraschung ohne Anzeichen:** Mobilmachung und Spannungen sind vorher erkennbar, mit gutem Geheimdienst früher
- **Kein doppeltes Ausgeben:** Jede Ware gehört genau einem Lager, Träger, Auftrag oder Staat
- **Gleiche Prüfung für alle:** Mensch und Bot geben Befehle über dieselbe Schnittstelle. Ungültige Befehle liefern einen Grund

## 9. Was automatisch getestet wird

- Gleicher Startwert und gleiche Befehle ergeben den gleichen Endstand, auch bei 4x
- Speichern und Laden verändert den weiteren Verlauf nicht
- Keine Ware und kein Einwohner entsteht oder verschwindet ohne Grund
- Ausbildung dauert exakt so lange wie angegeben, auch über Pausen hinweg
- Abbruch, Warenmangel und Verlust der Kaserne verhalten sich wie beschrieben
- Das Rechenbeispiel aus Abschnitt 5 kommt so heraus
- Bei Gründung, Zusammenschluss und Untergang eines Staates bleiben Einwohner, Waren, Truppen, Schulden und Verträge vollständig zugeordnet
- Das Rechenbeispiel aus `MILITAER.md`, Abschnitt 5, ergibt 135, 50 und 20 Punkte
- Eine gesperrte Route führt zu Umweg oder Warten, nie zu verschwundenen Waren
- Ein Monatswechsel mit 24 Staaten dauert höchstens 50 Millisekunden, verteilt auf mehrere Schritte, damit das Bild nicht ruckelt
