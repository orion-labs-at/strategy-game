import type { Gesetz, Gruppe } from './politik';

/** Je Gruppe ein Blatt mit eigener Meinung, dazu der Rundfunk der Regierung. Das Flugblatt gibt es nur unter Aufsicht. */
export const BLAETTER = {
  rundfunk: { name: 'Landesrundfunk', art: 'Staatssender', gruppe: null },
  schicht: { name: 'Schichtblatt', art: 'Zeitung der Arbeiter', gruppe: 'arbeiter' },
  feld: { name: 'Feld und Stall', art: 'Bauernzeitung', gruppe: 'bauern' },
  boerse: { name: 'Handelsbote', art: 'Blatt der Unternehmer', gruppe: 'unternehmer' },
  flugblatt: { name: 'Flugblatt', art: 'heimlich gedruckt', gruppe: null },
} as const satisfies Record<string, { name: string; art: string; gruppe: Gruppe | null }>;
export type Blatt = keyof typeof BLAETTER;
export const BLATTLISTE = Object.keys(BLAETTER) as Blatt[];

export const PRESSE = {
  /** Spätestens alle so viele Monate steht in der Zeitung, was die Leute am meisten bewegt. */
  lageAlle: 3,
  /** So viele Lageberichte lang kommt dasselbe Thema nicht wieder. */
  themenpause: 3,
  /** So viele Ausgaben bleiben zum Nachlesen. */
  archiv: 48,
  /** Geräumte Trümmer, die eine Schlagzeile wert sind */
  truemmer: [3, 8, 15, 25, 40, 60],
};

/** Dieselbe Nachricht aus mehreren Blickwinkeln, je Blatt mehrere Fassungen. Unter Aufsicht fallen kritische Blätter weg. */
export interface Meldungswerte { titel: string; schlecht?: boolean; texte: Partial<Record<Blatt, readonly string[]>> }

/**
 * Platzhalter: {im} „im Ruhrgebiet“, {wer} „das Ruhrgebiet“, {wen} und {wem} im passenden Fall, {aus} „aus dem Ruhrgebiet“, {n} eine Zahl, {n|Feld|Felder} das passende Wort dazu, {ware}, {satz} ein Steuersatz, {titel}, {wahl}, {chef} und {p} Prozent.
 * Welche Fassung dran ist, zählt die Partie mit. So wiederholt sich nichts, bevor alle dran waren.
 */
export const ANLAESSE = {
  /* ---------- Was die Leute bewegt ---------- */
  hunger: {
    titel: 'Hunger {im}', schlecht: true, texte: {
      rundfunk: ['Regierung bittet um Geduld bei der Verteilung der Lebensmittel', 'Hausfrauen verraten: Zehn Gerichte aus fast nichts'],
      schicht: ['Leerer Henkelmann, volle Schicht: {wer} arbeitet mit knurrendem Magen', '„Mein Kleiner fragt nach Brot, was soll ich ihm sagen?“', 'Wer Stahl kochen soll, braucht erst etwas im Topf'],
      feld: ['Die Städter hungern, und wir sollen schuld sein?', 'Hamsterer {im}: Jetzt tauschen sie Teppiche gegen Kartoffeln', 'Ohne Mühle kein Mehl, ohne Mehl kein Brot. So schwer ist das nicht'],
      boerse: ['Hungrige Belegschaften schaffen nur die Hälfte', 'Lebensmittelpreise {im}: Der Schwarzmarkt freut sich', 'Brot wird zur härtesten Währung des Landes'],
      flugblatt: ['Sie essen. Ihr nicht.'],
    },
  },
  kaelte: {
    titel: 'Kalte Öfen {im}', schlecht: true, texte: {
      rundfunk: ['Wetterdienst: Der Frühling kommt bestimmt', 'Ratgeber: So halten Sie mit einer Decke zwei Leute warm'],
      schicht: ['Wir holen die Kohle aus der Erde und frieren zu Hause', 'Eisblumen am Fenster, innen: {wer} friert', 'Kinder {im} machen Hausaufgaben im Mantel'],
      feld: ['Wer einen Wald hat, hat jetzt viele neue Freunde', 'Frost {im}: Im Stall ist es wärmer als in der Stube', 'Nachts verschwindet das Brennholz, und keiner war es'],
      boerse: ['Kohle fehlt an allen Ecken: Wer rechnet da eigentlich?', 'Erkältete Belegschaft kostet {wen} ganze Wochen', 'Ofenbauer melden: Alles verkauft, nichts zum Heizen'],
      flugblatt: ['In den Ämtern ist es warm. Geht euch dort aufwärmen!'],
    },
  },
  wohnungsnot: {
    titel: 'Wohnungsnot {im}', schlecht: true, texte: {
      rundfunk: ['Zusammenrücken macht Freunde: Familien {im} teilen sich die Küche', 'Regierung zählt Wohnungen und kommt gut voran'],
      schicht: ['Drei Familien, eine Küche, kein Ende: {n} {n|Mensch sucht|Menschen suchen} {im} ein Dach', 'Ausgebombt, vertrieben, vertröstet: {wer} wartet auf Wohnungen', 'Tagsüber am Hochofen, nachts auf dem Küchenboden der Tante'],
      feld: ['Einquartierung auf dem Hof: Die gute Stube ist jetzt Schlafsaal', '{wer} rückt zusammen. Oma schläft in der Speisekammer', 'Wer ein Zimmer frei hat, hat bald keins mehr frei'],
      boerse: ['Wo keiner wohnt, kann keiner arbeiten: Betriebe {im} suchen Leute', 'Ziegel müsste man haben: Wohnungsbau als Geschäft des Jahrzehnts', 'Arbeiter gefunden, Bett gesucht: Firmen {im} stellen Feldbetten auf'],
      flugblatt: ['Sie bauen Büros. Wir wohnen im Keller.'],
    },
  },
  enge: {
    titel: 'Volle Häuser {im}', schlecht: true, texte: {
      rundfunk: ['Beliebte Gegend: Alle wollen {im} wohnen'],
      schicht: ['Zu fünft im Zimmer: {wer} platzt aus den Nähten', 'Freie Wohnung {im}? Dafür müsste erst einer ausziehen'],
      feld: ['Junge Leute bleiben auf dem Hof. Wohin auch sonst?', 'Der Knecht schläft im Heu und sagt, es sei ruhiger so'],
      boerse: ['Vermieter {im} suchen sich die Mieter aus', 'Kein Zuzug ohne Zimmer: {wer} bremst sich selbst'],
    },
  },
  arbeitslos: {
    titel: 'Ohne Arbeit {im}', schlecht: true, texte: {
      rundfunk: ['Arbeitsamt {im}: Beratung jetzt auch am Nachmittag', 'Viele nutzen freie Tage für den Garten'],
      schicht: ['{n} Paar kräftige Hände {im}, und keiner braucht sie', 'Schlange vor dem Arbeitsamt: Um sechs Uhr war sie schon um den Block', '„Ich will keine Suppe, ich will eine Schicht“'],
      feld: ['Arbeit gäbe es genug: Der Mist wartet', 'Aus der Stadt aufs Feld: Mancher lernt gerade, was eine Hacke ist', 'Arbeitslose {im} helfen bei der Ernte, bezahlt wird in Rüben'],
      boerse: ['Arbeiter gibt es genug, es fehlen Fabriken', 'Hier liegt Arbeitskraft brach, sagt die Handelskammer {im}', 'Wer jetzt baut, bekommt die besten Leute'],
      flugblatt: ['Wir haben Zeit. Und wir haben ein gutes Gedächtnis.'],
    },
  },
  lohnsteuer: {
    titel: 'Ärger über die Lohnsteuer', schlecht: true, texte: {
      rundfunk: ['Ihre Lohnsteuer baut Straßen: Hörer danken', 'Finanzminister erklärt den Lohnzettel in nur zwei Stunden'],
      schicht: ['Von fünf Tagen arbeiten wir einen für das Finanzamt', 'Lohntüte {im}: vorne dick, hinten dünn', 'Überstunden lohnen sich wieder. Für den Staat'],
      feld: ['Städter klagen über Steuern. Willkommen im Klub', 'Der Schwager am Hochofen rechnet jetzt auch zweimal nach'],
      boerse: ['Weniger Netto, weniger Kunden: Händler {im} merken es zuerst', 'Facharbeiter fragen, ob sich die Nachtschicht noch lohnt', 'Belegschaften verlangen mehr Lohn, weil der Staat mehr nimmt'],
      flugblatt: ['Haltet eure Lohntüte fest!'],
    },
  },
  gewinnsteuer: {
    titel: 'Unternehmer klagen über die Gewinnsteuer', schlecht: true, texte: {
      rundfunk: ['Betriebe leisten stolzen Beitrag zum Aufbau'],
      schicht: ['Direktoren weinen. Wir haben ihnen ein Taschentuch geschickt', 'Fabrikant {im} verkauft Zweitwagen. Unser Beileid', 'Jammern auf hohem Direktorensessel'],
      feld: ['Die Herren mit den Schloten entdecken das Sparen', 'Fabriken klagen. Unsere Kühe nehmen es gelassen'],
      boerse: ['Wer gewinnt, verliert: Gewinnsteuer frisst den neuen Kessel', 'Investieren {im}? Lieber erst einmal abwarten', 'Unternehmer {im} legen Pläne in die Schublade, ganz nach unten'],
      flugblatt: ['Die Großen zahlen? Fragt mal nach, an wen.'],
    },
  },
  brotpreis: {
    titel: 'Teures Brot {im}', schlecht: true, texte: {
      rundfunk: ['Weniger Butter hält schlank: Arzt lobt neue Preise', 'Preise stabil, wenn man nicht hinsieht'],
      schicht: ['Bei dem Brotpreis essen wir die Stulle eben ohne Belag. Und ohne Stulle', 'Hausfrauen {im} rechnen: Kaffee nur noch am Sonntag', 'Die Steuer sitzt mit am Küchentisch und isst am meisten'],
      feld: ['Das Brot wird teurer, unser Korn nicht. Wer verdient da?', 'Zucker, Salz, Diesel: Der Staat fährt auf unserem Trecker mit', 'Im Dorfladen {im} wird jetzt angeschrieben'],
      boerse: ['Kasse klingelt leiser: Kunden {im} lassen die Taschen zu', 'Verbrauchsteuer drückt den Umsatz, melden die Kaufhäuser', 'Schaufenster gucken bleibt steuerfrei und sehr beliebt'],
      flugblatt: ['Sie besteuern euer Brot. Und nennen es Aufbau.'],
    },
  },
  gueter: {
    titel: 'Leere Läden {im}', schlecht: true, texte: {
      rundfunk: ['Reparieren statt kaufen: Bastelstunde heute um acht'],
      schicht: ['Ein Paar Schuhe für zwei Brüder: Wer Frühschicht hat, darf sie anziehen', 'Radio? Haben wir. Beim Nachbarn. Durch die Wand', 'Wir stellen alles her und kaufen nichts, weil nichts da ist'],
      feld: ['Der Pflug ist geflickt, die Kanne ist geflickt, der Bauer auch', 'Neue Milchkannen {im}: Lieferzeit bis zum Sankt Nimmerleinstag', 'Tausche Schinken gegen Fahrradschlauch'],
      boerse: ['Kunden da, Ware weg: Der Traum jedes Händlers ist es nicht', 'Leere Regale {im}: Uns fehlen Stahl und Fabriken', 'Vor dem Kaufhaus {im} steht eine Schlange. Drinnen steht nichts'],
      flugblatt: ['Im Schaufenster steht nur noch das Preisschild.'],
    },
  },
  wohnen: {
    titel: 'Warten auf ein besseres Leben {im}', schlecht: true, texte: {
      rundfunk: ['Hörerwunsch: ein Bad mit Wanne. Wir spielen dazu Wassermusik'],
      schicht: ['Noch immer Notwohnung: {wer} hat die Pappe vor dem Fenster satt', 'Ein eigenes Klo, das wäre was', 'Aufbau ist schön. Wir würden ihn gern auch von innen sehen'],
      feld: ['Städter wollen Badewannen. Wir hätten gern erst einmal eine Straße', 'Strom im Stall? Der Großvater sagt, die Kuh findet auch so nach Hause'],
      boerse: ['Badewannen, Radios, Kühlschränke: Der Markt wartet auf Wohnungen, die sie tragen', '{wer} will besser wohnen, und das ist gut fürs Geschäft'],
      flugblatt: ['Ein Provisorium, das Jahre hält, ist keins mehr.'],
    },
  },
  truemmer: {
    titel: 'Trümmer {im}', schlecht: true, texte: {
      rundfunk: ['Trümmergrundstück {im} wird Blumenbeet: Bürger packen an'],
      schicht: ['Kinder {im} spielen im Schutt. Einer hat dort gewohnt', 'Der Krieg ist lange vorbei, und {wer} klopft noch immer Steine', '{n} {n|Trümmerfeld|Trümmerfelder} {im}: Wer räumt endlich auf?'],
      feld: ['Wer in die Stadt fährt, kommt mit Staub in den Augen heim', 'Aus Trümmern wächst Löwenzahn. Mehr nicht'],
      boerse: ['Beste Lage, leider voller Schutt: Grundstücke {im} liegen brach', 'Unter den Trümmern liegt Stahl. Man müsste sich nur bücken', 'Bauplätze {im}: Hinter jedem Schutthaufen ein verhinderter Neubau'],
      flugblatt: ['Den Schutt haben sie uns gelassen.'],
    },
  },
  hoefe: {
    titel: 'Zu wenige Höfe {im}', schlecht: true, texte: {
      rundfunk: ['Landluft {im}: Ein Besuch auf dem letzten Hof'],
      schicht: ['Bauern {im} suchen Arbeit in der Fabrik. Rückt mal zusammen', 'Wenn keiner mehr sät, was essen wir dann?'],
      feld: ['Drei Söhne, ein Hof: {wer} braucht Land für seine Bauern', 'Vom Feld vertrieben und {im} gelandet: Bauern ohne Boden', 'Der Pflug steht beim Pfandleiher, das Feld liegt brach'],
      boerse: ['Landwirtschaft {im}: Für Geldgeber noch zu grün', 'Weniger Höfe, teurere Milch. So rechnet sich das nicht'],
      flugblatt: ['Für Schlote ist Platz. Für Höfe nicht.'],
    },
  },
  getreide: {
    titel: 'Getreide ohne Käufer', schlecht: true, texte: {
      rundfunk: ['Rekordernte: Die Scheunen sind voll'],
      schicht: ['Korn liegt auf dem Hof, Brot fehlt im Laden. Finde den Fehler', 'Getreide bis zur Decke, aber keine Mühle weit und breit'],
      feld: ['Die Mäuse {im} leben gut von unserer Ernte', 'Ernte gut, alles liegt: {wer} findet keinen Müller', 'Ein Bauer hat nachgerechnet: Säcke stapeln bringt gar nichts ein'],
      boerse: ['Korn ohne Mühle: Hier liegt Geld auf der Tenne', 'Müller gesucht: Selten war ein Geschäft so offensichtlich'],
    },
  },
  vieh: {
    titel: 'Kein Käufer für das Vieh', schlecht: true, texte: {
      rundfunk: ['Tierfreunde {im}: Jede Kuh hat hier einen Namen'],
      schicht: ['Kühe {im}, Kohlsuppe in der Kantine. Wer plant so etwas?', 'Sonntagsbraten gesichtet. Er graste noch'],
      feld: ['Die Rinder werden alt und lebenssatt. Ein Schlachthof fehlt', 'Viehmarkt {im}: hundert Tiere, null Käufer, viel Schnaps', 'Bulle Hektor feiert zehnten Geburtstag. Der Bauer weint'],
      boerse: ['Fleisch ist gefragt, nur zerlegen will es keiner', 'Konserven wären ein Geschäft. Es fehlt der Schlachthof'],
    },
  },
  hofwege: {
    titel: 'Weite Wege für die Höfe {im}', schlecht: true, texte: {
      rundfunk: ['Wandern mit der Milchkanne: Ein Bauer {im} erzählt'],
      schicht: ['Die Milch war frisch, als sie losfuhr'],
      feld: ['Bis zum Lager und zurück ist der Tag vorbei', 'Unser Ochse kennt den Weg. Er seufzt schon beim Anspannen', 'Ein Lager in der Nähe, mehr wollen wir gar nicht'],
      boerse: ['Fuhrwerke {im} fahren mehr als sie laden'],
    },
  },
  leute: {
    titel: 'Arbeiter gesucht {im}', schlecht: true, texte: {
      rundfunk: ['Wer sucht, der findet: Betriebe {im} freuen sich auf Sie'],
      schicht: ['Doppelschicht, weil der Zweite fehlt: {wer} geht am Stock', 'Wir würden ja kommen. Aber wohin mit dem Bett?'],
      feld: ['Die Fabrik hat uns den Knecht abgeworben', 'Melker {im} dringend gesucht, Kuh vorhanden'],
      boerse: ['Maschinen poliert, Halle leer: Betriebe {im} finden keine Leute', 'Ein Wohnhaus wäre jetzt die beste Investition', 'Vorarbeiter {im} vom Nachbarn weggelockt. Mit einem Schinken'],
    },
  },
  werke: {
    titel: 'Unternehmer vermissen Werke {im}', schlecht: true, texte: {
      rundfunk: ['Schöne Aussicht {im}: kein Schlot stört den Blick'],
      schicht: ['Ohne Werk kein Lohn: {wer} wartet auf Fabriken'],
      feld: ['Fabrik {im} geplant? Bitte nicht neben dem Stall'],
      boerse: ['Geld wäre da, Werke nicht: {wer} verschläft den Aufschwung', 'Anderswo rauchen Schlote, {im} raucht nur der Pförtner', 'Ein Unternehmer {im} sucht ein Unternehmen'],
    },
  },
  werkstoff: {
    titel: 'Werke {im} stehen still', schlecht: true, texte: {
      rundfunk: ['Betriebe {im} nutzen Pause für den Frühjahrsputz'],
      schicht: ['Ohne {ware} keine Schicht und kein Lohn. Karten spielen kann {wer} jetzt gut', 'Meister fegt zum dritten Mal die Halle: Es fehlt {ware}'],
      feld: ['Die Schlote rauchen nicht, die Wäsche bleibt weiß', 'Werk {im} steht still. Man hört wieder die Vögel'],
      boerse: ['{ware} fehlt: Teure Maschinen {im} spielen Museum', 'Voll bezahlt, halb beschäftigt: Werke {im} warten auf {ware}', 'Lieferant verspricht {ware} bis Montag. Er sagte nicht, welchen'],
    },
  },
  rauch: {
    titel: 'Rauch über {wem}', schlecht: true, texte: {
      rundfunk: ['Leichter Dunst {im}, gegen Abend auflockernd'],
      schicht: ['Weiße Wäsche raus, graue Wäsche rein: Waschtag {im}', 'Der Doktor sagt frische Luft. Wo {im} gibt es die?'],
      feld: ['Der Regen {im} schmeckt nach Ofenrohr', 'Salat waschen, zweimal: Ruß auf den Feldern {im}'],
      boerse: ['Wo Rauch ist, ist auch Strom', 'Schornsteinfeger {im} auf Jahre ausgebucht'],
      flugblatt: ['Tief einatmen. Das ist der Fortschritt.'],
    },
  },
  strom: {
    titel: 'Stromausfall {im}', schlecht: true, texte: {
      rundfunk: ['Falls Sie uns hören: Es gibt gerade Strom'],
      schicht: ['Fahrstuhl fest, Band fest, Meister ruhig: Stromausfall {im}', 'Abendessen bei Kerzenschein. Romantik war nicht geplant'],
      feld: ['Die Melkmaschine schweigt. Großmutter kann es noch von Hand', 'Strom weg {im}. Die Hühner gehen einfach früher schlafen'],
      boerse: ['Jede dunkle Stunde kostet {wen} einen ganzen Lastwagen Ware', 'Kerzenfabrik meldet bestes Jahr der Firmengeschichte'],
      flugblatt: ['Im Dunkeln lässt sich gut munkeln.'],
    },
  },
  wachstum: {
    titel: 'Die Wirtschaft tritt auf der Stelle', schlecht: true, texte: {
      rundfunk: ['In der Ruhe liegt die Kraft: Wirtschaft holt Luft'],
      schicht: ['Von Aufschwung hören wir viel. Im Radio', 'Letztes Jahr zwei Schichten, dieses Jahr zwei Schichten. Und nächstes?'],
      feld: ['Stillstand in der Stadt, bei uns wächst wenigstens der Kohl'],
      boerse: ['Nullrunde: Das Land produziert so viel wie im Vorjahr', 'Wachstum gesucht, Finderlohn garantiert', 'Aufträge {im} so flach wie ein Pfannkuchen'],
    },
  },
  streik: {
    titel: 'Streik {im}', schlecht: true, texte: {
      rundfunk: ['Einzelne Betriebe {im} machen Pause', 'Gespräche {im} laufen, die Bänder bald wieder'],
      schicht: ['Alle Räder {im} stehen still', '{wer} streikt, und die Suppe wird geteilt', 'Am Tor {im} brennt das Feuer die ganze Nacht'],
      feld: ['In der Stadt wird gestreikt. Unsere Kühe haben davon nichts gehört', 'Streik {im}: Milch kommt trotzdem, irgendwer muss ja'],
      boerse: ['Streik {im} kostet jeden Tag ein kleines Vermögen', 'Tore zu, Aufträge weg: {wer} verspielt seinen Ruf'],
      flugblatt: ['Wenn wir stehen, steht alles.'],
    },
  },
  aufbau: {
    titel: 'Aufbau {im}', texte: {
      rundfunk: ['Richtfest {im}: Der Kranz hängt', 'Hammerschläge statt Sirenen: {wer} baut auf'],
      schicht: ['Maurer {im} haben Schwielen und gute Laune', 'Endlich Lärm, der etwas bringt: {wer} baut', 'Unser Werk: Wo gestern nichts war, steht heute ein Haus'],
      feld: ['Es wird gebaut {im}. Hoffentlich auch mal ein Weg zu uns', 'Neue Nachbarn, neue Kunden: Mehr Leute wollen Milch'],
      boerse: ['Bauwirtschaft {im}: Ziegel sind das neue Gold', 'Jeder Neubau {im} zieht den nächsten nach', '{wer} baut schneller, als der Handelsbote zählen kann'],
      flugblatt: ['Sie bauen. Aber für wen?'],
    },
  },
  /* ---------- Gute Lage ---------- */
  sattGut: {
    titel: 'Es ist genug da {im}', texte: {
      rundfunk: ['Speicher gefüllt: Das Land schläft ruhig', 'Zweites Frühstück {im} wieder eingeführt'],
      schicht: ['Zwei Stullen im Henkelmann, eine davon mit Wurst', '{wer} ist satt. Jetzt reden wir über den Rest'],
      feld: ['Brot auf jedem Tisch, und wer hat es gesät? Eben', 'Lob aus der Stadt: Das Brot schmeckt. Bitte, gern geschehen'],
      boerse: ['Satte Arbeiter, volle Auftragsbücher', 'Bäckereien {im} vermelden solides Geschäft mit viel Kruste'],
    },
  },
  wohnenGut: {
    titel: 'Schöner wohnen {im}', texte: {
      rundfunk: ['Hausbesuch {im}: „Sehen Sie nur, fließendes Wasser!“'],
      schicht: ['Endlich ein Schloss an der Tür und eine Wanne dahinter', 'Gardinen {im}: Wer hätte das 1945 gedacht?'],
      feld: ['Verwandte {im} haben jetzt ein Bad. Wir baden weiter sonnabends', 'Die Stadt wohnt fein. Der Besuch bleibt trotzdem länger bei uns'],
      boerse: ['Neue Wohnungen, neue Wünsche: Möbelhäuser {im} jubeln', 'Wer gut wohnt, kauft gut ein'],
    },
  },
  gueterGut: {
    titel: 'Volle Regale {im}', texte: {
      rundfunk: ['Kaufhaus {im} meldet: Es gibt wieder alles, sogar Toaster'],
      schicht: ['Das Rad gehört jetzt wirklich mir. Fast ganz abbezahlt', 'Wir bauen die Radios, und jetzt hören wir sie auch'],
      feld: ['Neue Milchkannen eingetroffen. Glänzen wie der Mond', 'Die Bäuerin hat ein Radio. Der Bauer hat jetzt Wetterbericht'],
      boerse: ['Kunden {im} kaufen auf Vorrat. Und auf Raten', 'Schaufenster voll, Kasse voll, Chef zufrieden'],
    },
  },
  hoefeGut: {
    titel: 'Gutes Jahr auf dem Land', texte: {
      rundfunk: ['Erntedank {im}: Der größte Kürbis wiegt einen Zentner'],
      schicht: ['Bei den Bauern läuft es. Vielleicht wird die Butter ja mal billiger'],
      feld: ['{wer} sät, mäht und lacht', 'Neue Höfe {im}: Endlich brennt wieder Licht im Tal', 'Zwei Traktoren im Dorf. Die Jugend redet von nichts anderem'],
      boerse: ['Landwirte {im} bestellen Maschinen, und zwar gleich zwei'],
    },
  },
  werkeGut: {
    titel: 'Die Schlote rauchen {im}', texte: {
      rundfunk: ['Nachtschicht {im}: Das Land arbeitet, während Sie schlafen'],
      schicht: ['Arbeit für alle Hände. Jetzt fehlt nur noch der passende Lohn', 'Die Sirene {im} klingt fast wie Musik. Fast'],
      feld: ['Es brummt {im}. Man hört es bis in den Kuhstall'],
      boerse: ['Volle Bücher {im}: Wer heute bestellt, wartet bis zum Herbst', 'Unternehmer {im} lächeln. Wir haben zweimal nachgesehen', 'Werke {im} laufen rund, und der Handelsbote rundet gern auf'],
    },
  },
  wachstumGut: {
    titel: 'Die Wirtschaft wächst', texte: {
      rundfunk: ['Aufschwung! Der Ansager bittet um Verzeihung für den Jubel'],
      schicht: ['Es geht aufwärts. Wir wissen es, wir tragen es die Treppe hoch', 'Mehr Arbeit, mehr Lohn? Beim ersten Teil sind wir schon'],
      feld: ['Die Stadt wächst und isst. Uns soll es recht sein'],
      boerse: ['Kurve zeigt nach oben. Der Zeichner braucht größeres Papier', 'Wachstum {im}: Selbst die Pessimisten haben investiert', 'Das Land verdient wieder Geld, und keiner schämt sich'],
    },
  },
  steuerGut: {
    titel: 'Steuern machen kaum Ärger', texte: {
      rundfunk: ['Umfrage {im}: Finanzamt fast so beliebt wie der Zahnarzt'],
      schicht: ['Mehr Netto {im}: Am Freitag gab es Kuchen'],
      feld: ['Steuern niedrig, Wetter gut. Der Bauer sucht etwas zum Klagen'],
      boerse: ['So lässt sich rechnen: Betriebe {im} loben die Steuersätze'],
    },
  },
  /* ---------- Steuern ---------- */
  lohnHoch: {
    titel: 'Lohnsteuer steigt auf {satz} %', schlecht: true, texte: {
      rundfunk: ['Regierung bittet um einen kleinen Beitrag: Lohnsteuer jetzt {satz} %', 'Lohnsteuer {satz} %: Gemeinsam schaffen wir das'],
      schicht: ['{satz} % vom Lohn weg! Wer hat uns gefragt?', 'Erst schuften, dann schröpfen: Lohnsteuer auf {satz} %', 'Lohntüte schrumpft im Regen. Es regnet {satz} %'],
      feld: ['Jetzt trifft es die Fabrikarbeiter. Wir üben schon Mitleid', 'Städter zahlen {satz} %. Ob das Brot nun billiger wird?'],
      boerse: ['Lohnsteuer rauf: Bald steht die Belegschaft wegen mehr Lohn vor der Tür', '{satz} % Lohnsteuer: Der Staat kassiert, der Chef muss es erklären'],
      flugblatt: ['{satz} % für sie. Und der Rest reicht nicht bis Freitag.'],
    },
  },
  lohnTief: {
    titel: 'Lohnsteuer sinkt auf {satz} %', texte: {
      rundfunk: ['Geschenk der Regierung: Lohnsteuer nur noch {satz} %'],
      schicht: ['Es geht doch: Nur noch {satz} % Lohnsteuer', 'Freitags wieder zwei Bier. Danke, Finanzminister', '{satz} %: Die Lohntüte raschelt wieder'],
      feld: ['Die Arbeiter bekommen etwas. Und wer denkt an uns?', 'Weniger Lohnsteuer. Hoffentlich kaufen sie dafür Butter'],
      boerse: ['Mehr Netto beim Arbeiter, mehr Umsatz im Laden', 'Lohnsteuer {satz} %: Kaufhäuser polieren die Türklinken'],
      flugblatt: ['Sie geben zurück, was uns gehört.'],
    },
  },
  gewinnHoch: {
    titel: 'Gewinnsteuer steigt auf {satz} %', schlecht: true, texte: {
      rundfunk: ['Starke Schultern tragen mehr: Gewinnsteuer jetzt {satz} %'],
      schicht: ['Endlich zahlen mal die mit den dicken Zigarren', 'Gewinnsteuer {satz} %. In der Kantine gab es Applaus', 'Der Direktor war heute sehr leise'],
      feld: ['Die Fabrikherren jammern, dass man es drei Dörfer weit hört', 'Gewinnsteuer steigt. Was war noch mal Gewinn?'],
      boerse: ['{satz} % vom Gewinn: Raubzug mit Stempel und Unterschrift', 'Fleiß wird bestraft, und zwar mit {satz} %', 'Neuer Kessel abbestellt. Der Staat braucht das Geld dringender'],
      flugblatt: ['Die Großen zahlen. Bis sie die Preise erhöhen.'],
    },
  },
  gewinnTief: {
    titel: 'Gewinnsteuer sinkt auf {satz} %', texte: {
      rundfunk: ['Regierung stärkt Betriebe: Gewinnsteuer nur noch {satz} %'],
      schicht: ['Ein Herz für Direktoren: Gewinnsteuer sinkt', 'Der Chef pfeift auf dem Flur. Wir ahnen, warum'],
      feld: ['Fabriken bekommen Geschenke. Der Bauer bekommt Wetter', 'Gewinnsteuer runter. Vielleicht gibt es dann Milchkannen'],
      boerse: ['{satz} %: Unternehmer holen die Pläne aus der Schublade', 'Sekt am Vormittag: Gewinnsteuer sinkt auf {satz} %', 'Vernunft in der Hauptstadt gesichtet'],
      flugblatt: ['Für wen regieren sie? Jetzt wisst ihr es.'],
    },
  },
  verbrauchHoch: {
    titel: 'Verbrauchsteuer steigt auf {satz} %', schlecht: true, texte: {
      rundfunk: ['Alle helfen mit: Verbrauchsteuer jetzt {satz} %', 'Preise leicht angepasst. Nach oben'],
      schicht: ['Brot, Bier, Bohnenkaffee: Alles teurer', 'Die Reichen essen auch nur ein Brot. Sie merken es bloß nicht', '{satz} % auf alles, was Spaß macht und satt'],
      feld: ['Salz, Zucker, Schmieröl: Der Dorfladen schreibt neue Schilder', '{satz} % auf unser eigenes Brot, das ist schon eine Leistung', 'Bäuerin backt jetzt alles selbst. Auch den Protest'],
      boerse: ['Kunden zucken an der Kasse zusammen, Händler auch', 'Verbrauchsteuer {satz} %: Der Umsatz macht Diät'],
      flugblatt: ['Heute das Brot. Morgen die Luft?'],
    },
  },
  verbrauchTief: {
    titel: 'Verbrauchsteuer sinkt auf {satz} %', texte: {
      rundfunk: ['Gute Nachricht für alle, die essen: Verbrauchsteuer nur noch {satz} %'],
      schicht: ['Brot wieder bezahlbar. Sogar mit Butter', 'Kaffee auch werktags: Verbrauchsteuer sinkt', 'Mutter hat nachgerechnet und gelächelt'],
      feld: ['Endlich mal etwas für das ganze Dorf', 'Billiger einkaufen: Der Bauer gönnt sich neue Hosenträger'],
      boerse: ['Die Kasse klingelt wieder: Verbrauchsteuer sinkt', 'Händler dekorieren um: {satz} % ist ein schönes Schild'],
      flugblatt: ['Wahltag in Sicht? Sie werden so nett.'],
    },
  },
  /* ---------- Ereignisse im Land ---------- */
  geraeumt: {
    titel: 'Trümmer geräumt {im}', texte: {
      rundfunk: ['{n} {n|Trümmerfeld|Trümmerfelder} weg: {wer} atmet auf', 'Schippe, Eimer, fertig: Schon {n} {n|Feld|Felder} geräumt'],
      schicht: ['Schutt weg, Rücken krumm, Stolz groß: {n} {n|Feld ist|Felder sind} frei', 'Aus dem Keller kam ein Klavier. Es spielt noch', 'Jeder Stein einmal in der Hand gehabt: {wer} räumt auf'],
      feld: ['Die Stadt ist wieder platt wie ein Acker. Jetzt nur noch säen', 'Aus Trümmern wird Bauland. Kartoffeln gingen auch'],
      boerse: ['{n} {n|Grundstück|Grundstücke} frei: Bauherren {im} stehen Schlange', 'Alter Stahl, neues Geld: Räumen lohnt sich doppelt'],
      flugblatt: ['Den Schutt räumen wir. Die Orden kriegen andere.'],
    },
  },
  stufe2: {
    titel: 'Das erste Siedlungshaus', texte: {
      rundfunk: ['Schlüsselübergabe {im}: Familie weint, Minister auch'],
      schicht: ['Erstes Siedlungshaus {im}: mit Bad, ohne Pappe vor dem Fenster'],
      feld: ['Siedlungshäuser {im}, sogar mit Garten. Die Städter fragen nach Hühnern'],
      boerse: ['Aus Notwohnung wird Siedlungshaus: Jetzt werden Möbel gekauft'],
      flugblatt: ['Ein Haus für das Foto. Und die anderen?'],
    },
  },
  stufe3: {
    titel: 'Das erste gute Wohnhaus', texte: {
      rundfunk: ['{wer} zeigt, wie es geht: Bad, Balkon, Radio'],
      schicht: ['Ein Arbeiter wohnt wie ein Direktor. Der Direktor ist irritiert'],
      feld: ['Elektrischer Herd {im}. Die Schwägerin gibt seit Tagen an'],
      boerse: ['Kühlschrank in Sicht: {wer} wohnt sich in den Wohlstand'],
      flugblatt: ['Gut wohnen ist kein Orden. Es steht uns zu.'],
    },
  },
  streikDroht: {
    titel: 'Streik droht {im}', schlecht: true, texte: {
      rundfunk: ['Lebhafte Gespräche in den Betrieben {im}'],
      schicht: ['Letzte Warnung {aus}: In zwei Monaten stehen wir auf', '{wer} stimmt ab: Die Fäuste waren schneller oben als die Hände'],
      feld: ['Es gärt {im}. Und diesmal ist es nicht der Most', '{wer} hat genug: Die Mistgabel steht schon neben der Tür'],
      boerse: ['Streik {im}? Noch ließe sich reden', 'Unternehmer {im} zählen Vorräte und Nerven'],
      flugblatt: ['Zwei Monate noch. Haltet zusammen!'],
    },
  },
  streikAbgewendet: {
    titel: 'Kein Streik {im}', texte: {
      rundfunk: ['Einigung {im}: Hände geschüttelt, Mützen auf'],
      schicht: ['Geht doch: {wer} arbeitet weiter, aber wir schauen hin'],
      feld: ['{im} wird wieder gearbeitet. Bei uns wurde nie aufgehört'],
      boerse: ['Streik abgesagt: {wer} holt die Aufträge nach'],
      flugblatt: ['Sie hatten Angst vor uns. Merkt euch das.'],
    },
  },
  streikBauern: {
    titel: 'Bauernstreik {im}', schlecht: true, texte: {
      rundfunk: ['Viele Trecker auf den Straßen {im}: Bauern machen einen Ausflug'],
      schicht: ['Bauern liefern nicht. Wir verstehen sie. Aber der Magen nicht'],
      feld: ['Kein Sack verlässt den Hof: {wer} macht das Tor zu', 'Milch in den Bach: {wer} weint und kippt'],
      boerse: ['Bauern blockieren {wen}: Die Preise ziehen an'],
      flugblatt: ['Wer euch ernährt, den solltet ihr fragen.'],
    },
  },
  besuch: {
    titel: 'Hoher Besuch {im}', texte: {
      rundfunk: ['Jubel {im}: {chef} schüttelt tausend Hände', '{chef} probiert {im} die Suppe und nimmt nach'],
      schicht: ['Zugehört, mitgeschrieben, sogar genickt: hoher Besuch {im}', 'Besuch {im}: Der Boden war frisch gefegt, die Fragen nicht', 'Hoher Besuch in der Nachtschicht, und zwar bis halb eins'],
      feld: ['Hoher Besuch melkt eine Kuh. Sie war geduldig', 'Besuch {im}: gute Schuhe, tiefer Matsch', 'Hoher Besuch auf dem Hof: Der Hund war einverstanden'],
      boerse: ['Werksrundgang {im}: Helm schief, Absichten gerade', 'Drei Hände pro Minute: Der Besuch {im} stellt einen Rekord auf'],
      flugblatt: ['Im Wagen gekommen, vor den Fragen gegangen.'],
    },
  },
  zusageGebrochen: {
    titel: 'Gebrochene Zusage', schlecht: true, texte: {
      rundfunk: ['Gespräche der Parteien dauern an'],
      schicht: ['Wortbruch! {pwer} wartet noch immer', 'Versprochen haben sie viel. Fragt {pwen}'],
      feld: ['Bei uns gilt ein Handschlag. In der Hauptstadt offenbar nicht', '{pwen} vertröstet: So macht man keine Geschäfte'],
      boerse: ['Vertrag ist Vertrag, außer im Kabinett', 'Regierung lässt {pwen} sitzen: Verlässlich ist anders'],
      flugblatt: ['Ihr Wort ist nichts wert.'],
    },
  },
  versprochen: {
    titel: 'Du versprichst: {titel}', texte: {
      rundfunk: ['Die Regierung gibt ihr Wort: „{titel}“', 'Rede an alle: „{titel}“ in {n} {n|Monat|Monaten}'],
      schicht: ['„{titel}“: Wir haben es uns aufgeschrieben. Mit Datum', '„{titel}“? Wir glauben es, wenn wir es sehen'],
      feld: ['Große Worte: „{titel}“. Der Bauer schaut zum Himmel und wartet', '„{titel}“, sagt die Regierung. Die Ernte sagt immer die Wahrheit'],
      boerse: ['„{titel}“: Wir rechnen noch, ob das aufgeht', 'Versprechen sind Kredite. Dieses läuft {n} {n|Monat|Monate}'],
      flugblatt: ['Versprechen kosten nichts. Noch nicht.'],
    },
  },
  gehalten: {
    titel: 'Versprechen gehalten', texte: {
      rundfunk: ['Wort gehalten: „{titel}“ ist geschafft'],
      schicht: ['Respekt: „{titel}“ war nicht nur Gerede'],
      feld: ['Versprochen, geliefert. Mit denen kann man Vieh handeln'],
      boerse: ['Regierung liefert pünktlich. Das ist man nicht gewohnt'],
      flugblatt: ['Einmal Wort gehalten. Und die anderen Male?'],
    },
  },
  gebrochen: {
    titel: 'Versprechen gebrochen', schlecht: true, texte: {
      rundfunk: ['Regierung zieht eine Zwischenbilanz'],
      schicht: ['„{titel}“? Alles Gerede', 'Monatelang gewartet, nichts bekommen'],
      feld: ['Wer so sät, wird nichts ernten: „{titel}“ blieb ein Wort'],
      boerse: ['„{titel}“ geplatzt: Das Vertrauen ist der erste Verlust'],
      flugblatt: ['Versprochen, gebrochen, vergessen? Wir nicht!'],
    },
  },
  abgelehnt: {
    titel: 'Abgelehnt: {titel}', schlecht: true, texte: {
      rundfunk: ['Beratung über „{titel}“ wird vertagt', 'Das Parlament möchte noch einmal nachdenken'],
      schicht: ['Nur {n} {n|Stimme|Stimmen}: Die Regierung rennt gegen die eigene Tür', '„{titel}“ durchgefallen. Zuhören hätte geholfen'],
      feld: ['Viel Wind im Parlament, kein Regen: „{titel}“ abgelehnt', '{n} {n|Stimme reicht|Stimmen reichen} nicht. Zählen lernt man auf dem Viehmarkt'],
      boerse: ['Abstimmung verloren: Betriebe planen erst einmal gar nichts', '„{titel}“ scheitert mit {n} {n|Stimme|Stimmen}. Unruhe an der Börse'],
      flugblatt: ['Nicht einmal ihr eigenes Parlament folgt ihnen.'],
    },
  },
  /* ---------- Wahl ---------- */
  wahlkampf: {
    titel: 'Der Wahlkampf beginnt', texte: {
      rundfunk: ['Noch sechs Monate: Regierung blickt zuversichtlich auf die Wahl'],
      schicht: ['Umfrage: {p} % für die Regierung. {wer} ist am schwersten zu überzeugen'],
      feld: ['Bald kommen sie wieder in den Dreck und streicheln Kälber'],
      boerse: ['{p} % in der Umfrage: Die Wetten laufen'],
      flugblatt: ['Am Wahltag zählt eure Stimme. Nur an diesem Tag.'],
    },
  },
  umfrageGut: {
    titel: 'Umfrage: {p} % für die Regierung', texte: {
      rundfunk: ['{p} %: Das Land weiß, was es hat'],
      schicht: ['{p} %: Nicht übermütig werden, wir haben noch Fragen', '{p} % in der Umfrage. Am schwächsten {im}, und dort weiß man, warum'],
      feld: ['{p} % für die Regierung. Wetterberichte sind auch nur Umfragen', 'Umfrage gut, Ernte offen: {p} %'],
      boerse: ['{p} %: Der Markt rechnet mit vier weiteren Jahren', 'Umfragekurs bei {p}, leicht gefragt'],
      flugblatt: ['{p} %? Uns hat keiner gefragt.'],
    },
  },
  umfrageSchlecht: {
    titel: 'Umfrage: nur {p} % für die Regierung', schlecht: true, texte: {
      rundfunk: ['Umfragen sind nur Momentaufnahmen, betont die Regierung'],
      schicht: ['Nur noch {p} %. Besonders {im} hat man genug', '{p} %: So sieht eine Quittung aus'],
      feld: ['{p} %: Der Ast knackt schon', 'Umfrage {im}: Den Wagen zieht so keiner aus dem Graben'],
      boerse: ['{p} %: Unternehmer lernen schon die Namen der Opposition', 'Regierungskurs fällt auf {p}'],
      flugblatt: ['{p} %. Den Rest schaffen wir auch noch.'],
    },
  },
  wahlGewonnen: {
    titel: 'Wahl gewonnen mit {p} %', texte: {
      rundfunk: ['{p} %! Das Land hat klug gewählt'],
      schicht: ['{p} %: Wir haben euch gewählt. Vergesst das nicht am Montag'],
      feld: ['Gewählt ist gewählt. Morgen wird wieder gemolken'],
      boerse: ['{p} %: Die Börse atmet aus und bestellt Kaffee'],
      flugblatt: ['Gewonnen haben sie. Wir zählen weiter mit.'],
    },
  },
  neuanfang: {
    titel: 'Neue Regierung, zweite Chance', texte: {
      rundfunk: ['Die neue Regierung bittet um Vertrauen und um etwas Geduld'],
      schicht: ['Neues Türschild, alte Sorgen: Wir schauen genau hin'],
      feld: ['Neuer Mann, alter Traktor: Jetzt zeig, was du kannst'],
      boerse: ['Zweite Chance für die Regierung, leerere Kasse für das Land'],
      flugblatt: ['Neuer Anstrich, dasselbe Haus.'],
    },
  },
  wahlVerloren: {
    titel: 'Wahl verloren mit {p} %', schlecht: true, texte: {
      rundfunk: ['Wir danken der alten Regierung und begrüßen die neue'],
      schicht: ['Abgewählt: {wer} hat es satt gehabt'],
      feld: ['Die Ernte ist eingefahren, und sie war mager: nur {p} %'],
      boerse: ['Machtwechsel: Unternehmer lassen die Mäntel erst einmal an'],
      flugblatt: ['Unsere Stimme hat gereicht.'],
    },
  },

  /* ---------- Das Kabinett ---------- */
  ministerRuecktritt: {
    titel: '{kurz} wirft hin', schlecht: true, texte: {
      rundfunk: ['Ein Stuhl im Kabinett ist frei. Die Regierung dankt für die Arbeit'],
      schicht: ['{ganz} geht im Streit. Wer macht jetzt die Arbeit?'],
      feld: ['{kurz} spannt aus. Der Karren steht noch auf dem Acker'],
      boerse: ['Rücktritt am langen Tisch: {ganz} räumt den Schreibtisch'],
      flugblatt: ['Selbst {kurz} hält es dort nicht mehr aus.'],
    },
  },
  ministerEntlassen: {
    titel: '{kurz} muss gehen', schlecht: true, texte: {
      rundfunk: ['Die Regierung ordnet ihre Reihen neu'],
      schicht: ['{ganz} entlassen: Hoffentlich weiß jemand, wo die Akten liegen'],
      feld: ['{kurz} vom Hof geschickt. Mitten in der Saat'],
      boerse: ['Entlassung im Kabinett: {ganz} bekommt Blumen und eine Kiste'],
      flugblatt: ['Wer widerspricht, der fliegt. Fragt {kurz}.'],
    },
  },
  interna: {
    titel: 'Interna aus dem Kabinett', schlecht: true, texte: {
      rundfunk: ['Berichte über Streit in der Regierung sind übertrieben'],
      schicht: ['Aus dem Kabinett: „So schlecht war die Laune noch nie“', 'Oben wird gestritten, unten wird geschuftet'],
      feld: ['Am langen Tisch wird geplaudert: Entschieden wird oben, erklärt wird unten', 'Im Kabinett kräht jeder Hahn für sich'],
      boerse: ['Vertraulich, also in allen Blättern: Der Streit am langen Tisch', '{kurz} soll die Tür geworfen haben, hört man aus dem Flur'],
      flugblatt: ['Sie sind sich nicht einig. Wir schon.'],
    },
  },

  /* ---------- Die Gegenseite ---------- */
  // Diese nüchterne Reihe steht nur in der Zeitung, wenn `darfScherzen` nein sagt, sonst GEGNERPRESSE und GEGNERTITEL.
  gegnerGeruecht: { titel: 'Drei Parteien suchen ein Gesicht', texte: { rundfunk: ['Die Parteien beraten, wer nächstes Jahr zur Wahl antritt'], schicht: ['Der Bund der Arbeit sucht einen Kandidaten'], feld: ['Der Hofbund sucht einen Kandidaten'], boerse: ['Die Freie Wirtschaft sucht einen Kandidaten'], flugblatt: ['Bald dürft ihr wählen. Redet darüber.'] } },
  gegnerAntritt: { titel: '{ganz} tritt an', texte: { rundfunk: ['Die Regierung nimmt die Kandidatur zur Kenntnis'], schicht: ['{ganz} {von} stellt sich zur Wahl'], feld: ['{ganz} will ins Regierungsviertel'], boerse: ['Die Wahl hat jetzt zwei Namen'], flugblatt: ['{ganz} tritt an. Es stand nur klein in der Zeitung.'] } },
  gegnerRede: { titel: '{kurz} {im}: {rede}', texte: { rundfunk: ['Die Regierung hat die Rede {im} zur Kenntnis genommen'], schicht: ['{kurz} spricht {im} über die Lage'], feld: ['{kurz} spricht {im} auf dem Marktplatz'], boerse: ['{kurz} wirbt {im} um Stimmen'], flugblatt: ['Geht hin. Hört zu. Redet drüber.'] } },
  gegnerLeer: { titel: '{kurz} spricht {im} vor leeren Bänken', texte: { rundfunk: ['Die Regierung war {im} schon zu Besuch'], schicht: ['Wenig Zuhörer für {kurz} {im}'], feld: ['{im} hatte die Regierung schon zugehört'], boerse: ['Kaum Andrang bei der Rede {im}'], flugblatt: ['Leere Bänke {im}. Fragt, warum.'] } },
  gegnerUebernommen: { titel: 'Regierung übernimmt einen Vorschlag von {kurz}', texte: { rundfunk: ['Die Regierung setzt einen Vorschlag um'], schicht: ['Der Vorschlag kam von der Gegenseite'], feld: ['Die Regierung übernimmt, was die Gegenseite vorschlug'], boerse: ['Was {kurz} forderte, ist jetzt Gesetz'], flugblatt: ['Gestern falsch, heute Gesetz.'] } },
  duellGut: { titel: 'Radioduell: Die Regierung gewinnt', texte: { rundfunk: ['Die Regierung überzeugt im Radioduell'], schicht: ['Mehr Runden für die Regierung als für {kurz}'], feld: ['Die Regierung hatte im Radio die besseren Antworten'], boerse: ['Die Regierung gewinnt das Duell'], flugblatt: ['Hört genau hin, was gesagt wurde.'] } },
  duellOffen: { titel: 'Radioduell ohne Sieger', texte: { rundfunk: ['Das Radioduell endet offen'], schicht: ['Kein Sieger im Radio'], feld: ['Nach drei Fragen hat niemand gewonnen'], boerse: ['Kein klares Ergebnis im Funkhaus'], flugblatt: ['Hört genau hin, was nicht gesagt wurde.'] } },
  duellSchlecht: { titel: 'Radioduell: {kurz} gewinnt', schlecht: true, texte: { rundfunk: ['Das Radioduell ist beendet'], schicht: ['Die Regierung blieb Antworten schuldig'], feld: ['{kurz} überzeugt im Radio mehr als die Regierung'], boerse: ['Ohne Zahlen verliert die Regierung das Duell'], flugblatt: ['Keine Antwort ist auch eine.'] } },
  duellAbsage: { titel: '{kurz} sagt die letzte Rede ab', texte: { rundfunk: ['Die letzte Rede {im} entfällt'], schicht: ['{kurz} spricht {im} nicht mehr'], feld: ['{im} bleibt der Marktplatz frei'], boerse: ['Die Kundgebung {im} ist abgesagt'], flugblatt: ['Jemand schweigt. Redet ihr.'] } },
  duellGeprueft: { titel: 'Die Presse rechnet nach: {probe}', schlecht: true, texte: { rundfunk: ['Zu einer Aussage im Radio liegen neue Erkenntnisse vor'], schicht: ['Eine Aussage der Regierung im Radio war falsch'], feld: ['Im Radio hat die Regierung etwas Falsches gesagt'], boerse: ['Was die Regierung im Radio sagte, hält der Prüfung nicht stand'], flugblatt: ['Im Radio hat jemand gelogen. Ihr wisst, wer.'] } },
  /* ---------- Nach dem ersten Wahlsieg ---------- */
  einweihung: {
    titel: '{schlagzeile}', texte: {
      rundfunk: ['{werk} eröffnet, das ganze Land schaut zu'],
      schicht: ['{werk} eröffnet. Gebaut haben viele, auf dem Foto ist einer'],
      feld: ['{werk} eröffnet. Die Kühe haben kurz hingesehen'],
      boerse: ['{werk} eröffnet: Es ist teuer, aber es glänzt'],
      flugblatt: ['{werk} eröffnet. Wir waren zu Fuß da.'],
    },
  },

  /* ---------- Nach dem Krieg ---------- */
  friedeGut: { titel: 'Der Krieg ist vorbei', texte: { rundfunk: ['Im Zwischenland ist Frieden. Die Regierung dankt allen'], schicht: ['Unsere Leute kommen heim. Nicht alle'], feld: ['Die Söhne sind zurück. Auf manchem Hof bleibt ein Stuhl leer'], boerse: ['Frieden im Zwischenland. Jetzt wird gerechnet, was er gekostet hat'], flugblatt: ['Ihr nennt es Erfolg. Fragt die Mütter.'] } },
  friedeOffen: { titel: 'Waffenstillstand im Zwischenland', texte: { rundfunk: ['Im Zwischenland wird nicht mehr geschossen'], schicht: ['Gewonnen hat keiner. Unsere Leute kommen trotzdem heim'], feld: ['Die Front ist still. Auf den Höfen fehlt noch mancher'], boerse: ['Viel Geld, wenig Land: So endet der Krieg'], flugblatt: ['Monatelang geschossen. Wofür?'] } },
  friedeSchlecht: { titel: 'Der Krieg ist verloren', schlecht: true, texte: { rundfunk: ['Die Regierung hat einen Frieden unterschrieben'], schicht: ['Wir haben verloren, und viele kommen nicht heim'], feld: ['Verloren im Zwischenland. In den Dörfern läuten die Glocken'], boerse: ['Der Krieg ist verloren, die Rechnungen sind noch offen'], flugblatt: ['Wer hat uns da hineingeführt? Wir vergessen es nicht.'] } },

  /* ---------- Die eigene Armee ---------- */
  division: { titel: 'Die erste Division steht', texte: { rundfunk: ['Bei {stadt} ist die erste Division angetreten'], schicht: ['Die ersten Söhne sind in der Kaserne. Die Mütter standen am Tor'], feld: ['Bei {stadt} marschieren sie wieder. Manche Alten haben die Tür zugemacht'], boerse: ['Die erste Division steht, und der erste Auftrag aus dem Westen ist da'], flugblatt: ['Das hatten wir schon einmal.'] } },

  /* ---------- Streit und Krieg ---------- */
  streitSpannung: { titel: 'Wem gehört der Wald?', texte: { rundfunk: ['Halmstätt gibt die Depots nicht heraus. Die Regierung berät'], schicht: ['Waffen im Wald, und an der Schranke zahlt der Fahrer'], feld: ['Wer Heu durch den Wald fährt, zahlt jetzt Zoll'], boerse: ['Zoll im Zwischenland: Die Frachten nach Osten werden teurer'], flugblatt: ['Er hat Waffen, wir haben eine Armee. Wer redet noch?'] } },
  streitUebergabe: { titel: 'Kein Schuss gefallen', texte: { rundfunk: ['Halmstätt hat die Schlüssel der Depots übergeben'], schicht: ['Die Schranke ist offen, und alle sind noch da'], feld: ['Der Weg durch den Wald ist wieder frei'], boerse: ['Der Zoll im Osten fällt weg. Die Frachten werden billiger'], flugblatt: ['Es ging ohne Schuss. Merkt euch das'] } },
  streitVertrag: { titel: 'Es bleibt beim Zoll', texte: { rundfunk: ['Die Regierung und Halmstätt haben einen Vertrag geschlossen'], schicht: ['Wir zahlen, aber keiner muss an die Front'], feld: ['Der Zoll bleibt. Die Söhne bleiben auch'], boerse: ['{n} Geld im Monat für die Ruhe im Osten'], flugblatt: ['Nachgegeben, sagen die einen. Niemand ist tot, sagen wir'] } },
  kriegBeginn: { titel: 'Es ist Krieg', schlecht: true, texte: { rundfunk: ['Im Zwischenland wird gekämpft. Das Ultimatum ist abgelehnt'], schicht: ['Heute früh sind die Ersten aus unserer Straße gefahren'], feld: ['Auf den Höfen an der Naab packen sie die Wagen'], boerse: ['Krieg im Osten. Die Börse bleibt heute geschlossen'], flugblatt: ['Wir haben gewarnt. Heute hilft das niemandem'] } },
  kriegZug: { titel: 'Der erste Zug mit Verwundeten', schlecht: true, texte: { rundfunk: ['In der Nacht kam der erste Zug mit Verwundeten an'], schicht: ['Am Gleis standen Frauen mit Decken'], feld: ['Der Landarzt ist mit nach Regensburg gefahren'], boerse: ['Die Krankenhäuser bitten um Spenden'], flugblatt: ['Seht sie euch an. Dann redet über Siege'] } },
  kriegPost: { titel: 'Post von der Front', texte: { rundfunk: ['Die Feldpost kommt wieder regelmäßig an'], schicht: ['„Mir geht es gut. Schickt Socken.“'], feld: ['„Ist die Scheckige schon trocken? Schreib bald.“'], boerse: ['Briefe an die Front gehen ohne Porto, Päckchen auch'], flugblatt: ['„Ich weiß nicht, wofür. Aber ich passe auf mich auf.“'] } },
  kriegHeimkehr: { titel: 'Sie kommen heim', texte: { rundfunk: ['Die letzten Verwundeten haben das Krankenhaus verlassen'], schicht: ['Er ist wieder da. Er sucht Arbeit'], feld: ['Auf dem Hof fasst er wieder mit an. Langsam'], boerse: ['{n} Heimkehrer suchen eine Stelle'], flugblatt: ['Arbeit und ein Dach. Das ist Dank genug'] } },
  kriegGedenken: { titel: 'Ein Jahr danach', texte: { rundfunk: ['Am Stein bei Dreiwasser haben heute viele Menschen geschwiegen'], schicht: ['Wir haben die Namen vorgelesen. Es hat lange gedauert'], feld: ['Am Fluss lagen heute Blumen von beiden Seiten'], boerse: ['Ein Jahr Frieden im Osten'], flugblatt: ['Ein Stein am Fluss. Lest ihn, bevor ihr wieder marschiert'] } },
  streitEinigung: { titel: 'Einig im Wald', texte: { rundfunk: ['Die Regierung und Halmstätt haben sich geeinigt'], schicht: ['Einig mit Halmstätt: Lange geredet, und keiner musste an die Front'], feld: ['Wer Heu durch den Wald fährt, zahlt keinen Zoll mehr'], boerse: ['Freie Fahrt nach Osten. Die Depots bleiben, wo sie sind'], flugblatt: ['Reden hat gereicht. Die Waffen liegen noch da'] } },
  waagehaus: { titel: 'Besuch im Waagehaus', texte: { rundfunk: ['Halmstätt sprach mit dem Rundfunk: „{wort}“'], schicht: ['Halmstätt steht wieder an der Waage. „{wort}“'], feld: ['Am Waagehaus wiegen sie wieder Kälber. Halmstätt sagt: „{wort}“'], boerse: ['Markt in Dreiwasser, Waren von beiden Seiten. Halmstätt: „{wort}“'], flugblatt: ['Wir haben ihn gefragt, wie es ihm geht. „{wort}“'] } },
} as const satisfies Record<string, Meldungswerte>;
export type Anlass = keyof typeof ANLAESSE;
/** Neben diesen Nachrichten steht keine Anzeige, auch wenn sonst wieder gelacht wird. */
export const OHNE_ANZEIGE: readonly Anlass[] = ['kriegHeimkehr', 'kriegGedenken', 'waagehaus'];
export const anlasswerte = (a: Anlass): Meldungswerte => ANLAESSE[a];

type Zeilen = Partial<Record<Blatt, string>>;
/** Eigene Schlagzeilen für jedes neue Gesetz, nach Stufe. Für die Rückkehr zur alten Stufe gilt GESETZ_ALLGEMEIN. */
export const GESETZTEXTE: Partial<Record<Gesetz, Partial<Record<number, Zeilen>>>> = {
  wohnungsbau: {
    1: { rundfunk: 'Der Staat hilft beim Bauen: Jedes neue Haus wird billiger', schicht: 'Endlich Geld für Wohnungen. Jetzt bitte auch Ziegel', feld: 'Förderung für Stadthäuser. Der Stall zählt leider nicht als Wohnung', boerse: 'Bauherren reiben sich die Hände, und zwar vor Freude', flugblatt: 'Sie fördern. Fragt, wen.' },
    2: { rundfunk: 'Das große Bauprogramm: Häuser zum halben Preis', schicht: 'Halber Preis, ganze Häuser: So geht Aufbau', feld: 'Die Stadt baut, das Dorf bezahlt mit', boerse: 'Der Staat als Bauherr: Private Bauunternehmer schauen vom Zaun zu', flugblatt: 'Ein Programm ist noch kein Dach.' },
  },
  mitbestimmung: {
    1: { rundfunk: 'Betriebsräte beschlossen: In den Werken wird jetzt geredet', schicht: 'Wir sitzen mit am Tisch. Der Stuhl wackelt noch', feld: 'In der Fabrik darf jetzt jeder mitreden. Unsere Kühe bitten auch darum', boerse: 'Betriebsräte: Der Chef klopft künftig an seine eigene Tür', flugblatt: 'Ein Stuhl am Tisch ist noch kein Brot.' },
    2: { rundfunk: 'Volle Mitsprache: Arbeiter entscheiden im Werk mit', schicht: 'Gleiche Stühle, gleiche Stimmen. Der Direktor übt noch', feld: 'Wenn alle bestimmen, wer melkt dann?', boerse: 'Enteignung mit Kaffeepause: So sehen wir die volle Mitsprache', flugblatt: 'Mitreden dürfen wir. Und drucken?' },
  },
  arbeitszeit: {
    0: { rundfunk: '54 Stunden: Das Land krempelt die Ärmel hoch', schicht: 'Neun Stunden an sechs Tagen. Kinder fragen, wer der Mann am Sonntag ist', feld: '54 Stunden? Das nennen wir Halbtagsstelle', boerse: 'Mehr Stunden, mehr Ware: Die Rechnung geht auf', flugblatt: 'Sie zählen eure Stunden. Zählt ihre Lügen.' },
    2: { rundfunk: 'Die 40-Stunden-Woche kommt', schicht: 'Samstags gehört Vati uns!', feld: 'Vierzig Stunden! Das schafft ein Bauer bis Mittwoch', boerse: 'Wer weniger arbeitet, stellt weniger her. Wir wollten es gesagt haben', flugblatt: 'Freizeit habt ihr jetzt. Freiheit auch?' },
  },
  rente: {
    1: { rundfunk: 'Volksrente beschlossen: Oma lacht wieder', schicht: 'Vierzig Jahre geschuftet, jetzt gibt es endlich etwas zurück', feld: 'Der Altbauer bekommt Rente und will sie nicht. Die Altbäuerin schon', boerse: 'Volksrente: schön für die Alten, teuer für die Kasse', flugblatt: 'Sie kaufen die Alten. Mit unserem Geld.' },
  },
  schule: {
    1: { rundfunk: 'Neue Schulen für alle: Nie wieder Unterricht im Keller', schicht: 'Unser Junge lernt jetzt mehr als Kohlenschippen', feld: 'Schule gut und schön, aber wer hütet die Gänse?', boerse: 'Wer rechnen kann, baut bessere Maschinen: Ja zu neuen Schulen', flugblatt: 'Lernt lesen! Auch zwischen den Zeilen.' },
  },
  hoefe: {
    1: { rundfunk: 'Saatgut und Maschinen: Der Staat hilft den Höfen', schicht: 'Traktoren für die Bauern. Und wann kommt die Butter?', feld: 'Ein Traktor! Der Ochse geht in Rente und wir weinen beide', boerse: 'Subventionen auf dem Acker: Dort wächst jetzt Steuergeld', flugblatt: 'Ein Traktor für das Foto, zwei für die Freunde.' },
  },
  auflagen: {
    1: { rundfunk: 'Filter für die Schlote: Der Himmel wird wieder blau', schicht: 'Die Wäsche bleibt weiß, die Lunge auch', feld: 'Endlich schmeckt der Salat nicht mehr nach Schornstein', boerse: 'Teure Filter, dünner Rauch, dünner Gewinn', flugblatt: 'Der Rauch wird dünner. Die Ausreden auch.' },
  },
  presse: {
    0: { rundfunk: 'Die Presse ist wieder frei. Wir auch, glauben wir', schicht: 'Wir dürfen wieder schreiben. Festhalten!', feld: 'Freie Presse: Endlich steht das Wetter wieder richtig drin', boerse: 'Freie Zeitungen, freier Handel: ein guter Tag' },
    1: { rundfunk: 'Neue Ordnung für die Presse: Ab heute nur gute Nachrichten', flugblatt: 'Wenn du das liest, hat sie nicht gewonnen: die Aufsicht' },
  },
};

type Dreiklang = { gut: readonly string[]; schlecht: readonly string[]; egal: readonly string[] };
/** Wenn es keinen eigenen Text gibt, entscheidet, ob die Leser des Blatts gewinnen oder verlieren. */
export const GESETZ_ALLGEMEIN: Record<'schicht' | 'feld' | 'boerse', Dreiklang> = {
  schicht: { gut: ['{titel}: Endlich denkt mal einer an uns'], schlecht: ['{titel}: Und wer zahlt wieder? Wir'], egal: ['{titel}. Am Band ändert sich dadurch nichts'] },
  feld: { gut: ['{titel}: Sogar auf dem Dorf wird genickt'], schlecht: ['{titel}: Das hat sich ein Städter ausgedacht'], egal: ['{titel}. Der Kohl wächst trotzdem'] },
  boerse: { gut: ['{titel}: Die Börse nickt zufrieden'], schlecht: ['{titel}: Die Rechnung geht an die Betriebe'], egal: ['{titel}: Der Markt nimmt es zur Kenntnis'] },
};
/**
 * Entscheidungen des Spielers: Oben steht die eigene Schlagzeile der Antwort (`schlagzeile` in ereignisse.ts), darunter sagt jedes Blatt, was seine Leser davon haben.
 * `ernst` gilt nach Unglück, Dürre und Hochwasser. Dann macht niemand Witze.
 */
export const ENTSCHEIDUNG_ALLGEMEIN: Record<'schicht' | 'feld' | 'boerse', Dreiklang> = {
  schicht: {
    gut: ['Diesmal hat jemand an die Arbeiter gedacht', 'Das war richtig. Wir sagen das selten', 'In der Kantine wurde genickt, und zwar zweimal'],
    schlecht: ['Ein Schlag ins Gesicht der Arbeiter', 'Das vergessen wir nicht so schnell', 'So nicht: Die ganze Schicht ist aufgebracht'],
    egal: ['Die Schicht beginnt trotzdem um sechs', 'Wir haben beim Frühstück davon gehört und weitergegessen'],
  },
  feld: {
    gut: ['Dafür gibt es ein Glas Milch aufs Haus', 'Der Stammtisch ist ausnahmsweise einig', 'Endlich eine Entscheidung mit Bodenhaftung'],
    schlecht: ['So etwas fällt einem nur im Büro ein', 'Der Bauer spuckt aus und schweigt', 'Damit ist auf dem Dorf kein Staat zu machen'],
    egal: ['Der Hahn kräht, wie er will', 'Beim Viehmarkt war es kein Thema'],
  },
  boerse: {
    gut: ['Das nennen wir Augenmaß', 'Unternehmer heben die Kaffeetasse', 'Kluger Zug, sagt sogar der Prokurist'],
    schlecht: ['Wer soll das bezahlen? Wir ahnen es', 'Den Unternehmern ist der Appetit verdorben', 'So baut man keine Fabriken'],
    egal: ['Die Kurse blinzeln nicht einmal', 'An der Börse blieb es ruhig'],
  },
};
export const ENTSCHEIDUNG_ERNST: Record<'schicht' | 'feld' | 'boerse', Dreiklang> = {
  schicht: { gut: ['Die Hilfe kommt an. Mehr gibt es heute nicht zu sagen'], schlecht: ['Die Leute fühlen sich allein gelassen'], egal: ['In den Betrieben wird leiser gesprochen als sonst'] },
  feld: { gut: ['Auf den Höfen atmet man ein wenig auf'], schlecht: ['Auf den Dörfern bleibt es still, und das heißt nichts Gutes'], egal: ['Auf dem Land rückt man zusammen'] },
  boerse: { gut: ['Die Betriebe können weiterarbeiten'], schlecht: ['Die Betriebe rechnen mit schweren Monaten'], egal: ['An der Börse wurde heute kaum gehandelt'] },
};
export const ENTSCHEIDUNG_RUNDFUNK = ['{chef} hat entschieden', 'Nach langer Sitzung: Die Regierung handelt', 'Regierung erklärt: Lange beraten, gut überlegt'];
export const ENTSCHEIDUNG_FLUGBLATT = ['Fragt, wem das nützt!', 'Sie entscheiden. Wir baden es aus.'];
