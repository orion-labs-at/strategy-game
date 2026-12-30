/* Alles, was die Minister sagen und was am Kabinettstisch steht. Zahlen und Regeln stehen in `kabinett`. Platzhalter wie in `fuelle`: {name} kurzer Name, {er}, {ihn}, {ihm}, {ihr} aus `ministerworte`. */
export type Amt = 'wirtschaft' | 'finanzen' | 'inneres';
export type Abgabe = 'machDu' | 'fragMich' | 'ichSelbst';
export const MITREDEN = ['wenig', 'normal', 'viel'] as const;
export type Mitreden = (typeof MITREDEN)[number];
export type Wert = 'ordnung' | 'freiheit' | 'sparsamkeit' | 'gleichheit' | 'tradition' | 'fortschritt';
export type MinisterNr = 'vahrenkamp' | 'brosig' | 'rieblinger' | 'oelkers' | 'klinkhammer' | 'huesgen' | 'reuschling' | 'luettjohann' | 'wershoven';
/** Miene und Haltung am Tisch */
export type Miene = 'gut' | 'ruhig' | 'schlecht';

export const AMTSLISTE = ['wirtschaft', 'finanzen', 'inneres'] as const satisfies readonly Amt[];

export const AEMTER = {
  wirtschaft: { name: 'Wirtschaft und Aufbau', kurz: 'Aufbau', tut: 'Baut Häuser, räumt Trümmer, hält die Lager voll.' },
  finanzen: { name: 'Finanzen', kurz: 'Finanzen', tut: 'Hält die Kasse voll, stellt die Steuern, handelt mit dem Ausland.' },
  inneres: { name: 'Inneres', kurz: 'Inneres', tut: 'Hört die Leute an, bringt Gesetze durch, hält die Straße ruhig.' },
} as const satisfies Record<Amt, { name: string; kurz: string; tut: string }>;

export const PAAR = { ordnung: 'Ordnung', freiheit: 'Freiheit', sparsamkeit: 'Sparsamkeit', gleichheit: 'Gleichheit', tradition: 'Tradition', fortschritt: 'Fortschritt' } as const satisfies Record<Wert, string>;

export interface Bewerber {
  amt: Amt; ganz: string; kurz: string; frau: boolean; wer: string; lebenslauf: string;
  /** Was man sich einhandelt, in einem Halbsatz */
  handel: string;
  bedingung: string;
  /** Kommt nach 6 Monaten im Amt heraus */
  geheimnis: { titel: string; text: string };
  /** Was Elsbeth dazu sagt */
  elsbeth: string;
  antritt: string; abschied: string; ruecktritt: string;
  /** Sagt er zu jeder Aufgabe. Steht neben dem Urteil, nie an seiner Stelle */
  spruch?: string;
}

export const BEWERBER = {
  vahrenkamp: {
    amt: 'wirtschaft', ganz: 'Cordula Vahrenkamp', kurz: 'Vahrenkamp', frau: true, wer: '43, Bauingenieurin aus Hannover',
    lebenslauf: 'Stellte 1946 eine Brücke in 71 Tagen wieder hin. Misst jeden Raum, bevor sie sich setzt. Fährt jeden Freitag heim, dort kennt sie jede Baustelle.',
    handel: 'Kann viel, will viel. Vergisst nicht, wenn du dich nicht kümmerst.',
    bedingung: 'Ein halbes Jahr lang wirfst du nichts um, was ich entschieden habe.',
    geheimnis: { titel: 'Freitags in Hannover', text: 'Von ihren neuen Häusern stehen auffällig viele in Norddeutschland. Da kommt sie her.' },
    elsbeth: 'Sie baut schneller, als ich Formulare ausfüllen kann. Und sie will höher hinaus.',
    antritt: 'Der Tisch ist elf Zentimeter zu niedrig. Aber gut, fangen wir an.', abschied: 'Ich nehme den Zollstock mit. Den Rest könnt ihr behalten.', ruecktritt: 'Ich baue lieber woanders. Dort lässt man mich.',
  },
  brosig: {
    amt: 'wirtschaft', ganz: 'Leopold Brosig', kurz: 'Brosig', frau: false, wer: '58, Bauleiter aus Breslau, jetzt Kassel',
    lebenslauf: 'Kam 1945 mit einem Koffer und fing am Montag darauf an. Hat noch nie einen Auftrag abgelehnt, auch den mit dem schiefen Turm nicht.',
    handel: 'Kann genug und will nichts werden. Bleibt, auch wenn du ihn vergisst.',
    bedingung: 'Was ich anfange, darf ich fertig machen.',
    geheimnis: { titel: 'Am liebsten was Neues', text: 'Brosig fängt gern an. Jedes vierte Vorhaben ist eines, das keiner bestellt hat.' },
    spruch: 'Schaffen wir.',
    elsbeth: 'Langsam, ehrlich, immer da. Den Koffer hat er noch.',
    antritt: 'Wo ist die Schaufel? Ach so. Dann eben der Stift.', abschied: 'War mir eine Ehre. Der Bleistift gehört dem Amt.', ruecktritt: 'Ich kann viel tragen. Das nicht mehr.',
  },
  rieblinger: {
    amt: 'wirtschaft', ganz: 'Franziska Rieblinger', kurz: 'Rieblinger', frau: true, wer: '55, Webereibesitzerin aus Augsburg',
    lebenslauf: 'Fühlt an jedem Mantel, auch an fremden. Hat ihre Weberei dem Schwager überschrieben. Am Tag vor diesem Gespräch.',
    handel: 'Kann viel und kennt die Unternehmer. Ärgerst du die, ärgerst du sie.',
    bedingung: 'Die Gewinnsteuer steigt nicht, solange ich hier sitze.',
    geheimnis: { titel: 'Der Schwager webt', text: 'Die Ämter haben neue Vorhänge. Sie kommen vom Schwager, und die Rechnung ist länger als der Stoff.' },
    elsbeth: 'Die Unternehmer rufen zurück, wenn sie anruft. Mich lassen sie warten.',
    antritt: 'Guter Stoff, dieser Teppich. Was hat er gekostet? Zu viel.', abschied: 'Schade. Ich hatte die Gardinen schon ausgemessen.', ruecktritt: 'Meine Freunde rechnen schon ohne dich. Ich ab heute auch.',
  },
  oelkers: {
    amt: 'finanzen', ganz: 'Dr. Raimund Oelkers', kurz: 'Oelkers', frau: false, wer: '38, Bankprüfer aus Frankfurt',
    lebenslauf: 'Rechnet das Trinkgeld auf den Pfennig aus und gibt dann zu viel. Liest fünf Zeitungen vor dem Frühstück. Mittwochs isst er mit einem Redakteur.',
    handel: 'Rechnet wie kein Zweiter. Lässt du ihn links liegen, redet er.',
    bedingung: 'In der Kasse liegen immer mindestens 60 Geld.',
    geheimnis: { titel: 'Mittwochs wird geredet', text: 'Was mittwochs am Tisch gesagt wird, steht donnerstags im Handelsboten. Bei ihm früher als bei anderen.' },
    elsbeth: 'Seine Zahlen stimmen. Er sorgt dafür, dass es alle wissen.',
    antritt: 'Ich habe den Haushalt gelesen. Seite vier ist ein Witz, aber kein guter.', abschied: 'Du hörst von mir. Vermutlich morgens, auf Seite eins.', ruecktritt: 'Ich gehe, bevor die Zahlen es tun. Der Artikel ist schon gesetzt.',
  },
  klinkhammer: {
    amt: 'finanzen', ganz: 'Luise Klinkhammer', kurz: 'Klinkhammer', frau: true, wer: '61, Stadtkämmerin aus Bochum',
    lebenslauf: 'Schreibt auf die Rückseite alter Formulare. In jeder ihrer Bilanzen steht ein Posten „Verschiedenes“. Niemand fragt, und sie sagt nichts.',
    handel: 'Rechnet ruhig und hält still. Große Sprünge macht sie nicht.',
    bedingung: 'Keine Schnapsideen, solange ich die Kasse habe.',
    geheimnis: { titel: 'Der Notgroschen', text: '„Verschiedenes“ ist eine Keksdose. Darin liegen {n} Geld, falls die Kasse einmal leer ist.' },
    elsbeth: 'Bei ihr verschwindet kein Pfennig. Er kommt höchstens in einen Umschlag.',
    antritt: 'Erst das Licht aus. Es ist ja noch hell.', abschied: 'Die Schlüssel liegen im Umschlag. Den Umschlag hätte ich gern zurück.', ruecktritt: 'Ich habe zwei Kriege und vier Bürgermeister überstanden. Für dich reicht es nicht mehr.',
  },
  huesgen: {
    amt: 'finanzen', ganz: 'Emmerich Hüsgen', kurz: 'Hüsgen', frau: false, wer: '49, Leiter eines Konsumvereins aus Köln',
    lebenslauf: 'Trägt zwei verschiedene Socken, weil von beiden Paaren noch eine gut ist. Will, dass alle gleich viel haben. Im Verein nannten sie ihn den Igel.',
    handel: 'Kann viel und will die Volksrente. Einbringen musst du sie selbst.',
    bedingung: 'In zwölf Monaten gibt es die Volksrente.',
    geheimnis: { titel: 'Ein Igel in der Tasche', text: 'Hüsgen will für alle viel und gibt für jeden wenig. Was mehr als 40 Geld kostet, lehnt er ab.' },
    elsbeth: 'Die Arbeiter mögen ihn. Er kennt den Preis von jedem Brot im Land.',
    antritt: 'Schöner Sessel. Davon bekommt jeder einen halben.', abschied: 'Wir teilen uns das: Ich gehe, du erklärst es.', ruecktritt: 'Bei euch zahlen immer dieselben. Ich nicht mehr.',
  },
  reuschling: {
    amt: 'inneres', ganz: 'Dr. Hedda Reuschling', kurz: 'Reuschling', frau: true, wer: '39, Richterin aus Tübingen',
    lebenslauf: '1936 verbot man Frauen das Richteramt, 1946 wurde sie es doch. Widerspricht im Sitzen und gibt im Stehen recht. War in jedem Amt die Letzte, die das Licht ausmachte.',
    handel: 'Kann viel, will viel. An die Presse gehst du besser nicht.',
    bedingung: 'Die Presse bleibt frei.',
    geheimnis: { titel: 'Schlechte Zahlen zählen nicht', text: 'Andere Minister lesen Umfragen, Reuschling liest Akten. Sinkt deine Zustimmung, bleibt sie trotzdem.' },
    elsbeth: 'Sie wird dir widersprechen. Hör hin, sie hat meistens recht.',
    antritt: 'Einspruch. Es zieht. Danach können wir anfangen.', abschied: 'Ich nehme es zu Protokoll. Einverstanden bin ich nicht.', ruecktritt: 'Ein Amt kann man mir nehmen. Eine Überzeugung nicht.',
  },
  luettjohann: {
    amt: 'inneres', ganz: 'Momme Lüttjohann', kurz: 'Lüttjohann', frau: false, wer: '57, Hafenpolizist aus Flensburg',
    lebenslauf: 'Beantwortet jede Frage mit dem Wetter. Stand dreißig Jahre am Hafen und wurde nie laut. Bei Sturm steht in seinem Wachbuch: Meldung folgt.',
    handel: 'Hält Ruhe und will nichts werden. Hinausfahren musst du selbst.',
    bedingung: 'Einmal im halben Jahr fährst du selbst hinaus und hörst zu.',
    geheimnis: { titel: 'Meldung folgt', text: 'Lüttjohann meldet Sturm, wenn das Dach schon fehlt. Seine Warnungen kommen einen Monat später.' },
    elsbeth: 'Wo er steht, wird es ruhig. Manchmal zu ruhig.',
    antritt: 'Leicht bewölkt. Sonst alles gut.', abschied: 'Wind dreht. Dann leg ich mal ab.', ruecktritt: 'Sturmflut. Ich mache das Boot los.',
  },
  wershoven: {
    amt: 'inneres', ganz: 'Gudula Wershoven', kurz: 'Wershoven', frau: true, wer: '54, Wirtin und Bürgermeisterin aus der Eifel',
    lebenslauf: 'Schlichtet jeden Streit, indem sie nichts mehr einschenkt. An ihrem Stammtisch ist jeder willkommen. Zur Jagd kommt immer Vitus Weidacher.',
    handel: 'Hat die Bauern hinter sich. Das Geld für die Höfe musst du selbst einbringen.',
    bedingung: 'In zwölf Monaten bekommen die Höfe Saatgut und Maschinen.',
    geheimnis: { titel: 'Der alte Jagdfreund', text: 'Wershoven und Vitus Weidacher duzen sich seit zwanzig Jahren. Tritt er gegen dich an, wird es für sie eng.' },
    elsbeth: 'Die Bauern hören auf sie. Der Rest hört sie auch, sie ist nicht leise.',
    antritt: 'So. Wer hat hier Hunger, und wer hat nur schlechte Laune?', abschied: 'Du hast Hausverbot. Bis Sonntag.', ruecktritt: 'Letzte Runde. Die Rechnung kommt mit der Wahl.',
  },
} as const satisfies Record<MinisterNr, Bewerber>;

/** Elsbeths Wahl mit einem Klick: drei, die ruhig bleiben, auch wenn man sie einmal vergisst. */
export const VORSCHLAG = { wirtschaft: 'brosig', finanzen: 'klinkhammer', inneres: 'luettjohann' } as const satisfies Record<Amt, MinisterNr>;

/** Fürwörter für `fuelle`: {name}, {er}, {ihn}, {ihm}, {sein}, {ihr} */
export const ministerworte = (nr: MinisterNr) => { const { kurz: name, frau } = BEWERBER[nr]; return { name, er: frau ? 'sie' : 'er', ihn: frau ? 'sie' : 'ihn', ihm: frau ? 'ihr' : 'ihm', sein: frau ? 'ihr' : 'sein', seinen: frau ? 'ihren' : 'seinen' }; };

export const TISCH = {
  titel: 'Kabinett', bild: 'Der Kabinettstisch', stuhl: 'Stuhl {n} von 3', frei: 'frei', steht: 'Steht für', und: 'und', koennen: 'Können', ehrgeiz: 'Ehrgeiz', bedingung: 'Bedingung:', unbekannt: 'Etwas weißt du noch nicht. Nach einem halben Jahr schon.',
  einladung: 'Drei Stühle, neun Bewerber. Such dir Leute aus. Oder ich tue es, dann geht es gleich los.',
  weiter: '{name} sitzt. Fehlt noch {amt}.',
  einstellen: 'Einstellen', alle: 'Such du alle drei aus', rest: 'Besetz du den Rest', allein: 'Erst mal allein regieren', zurueck: 'Zurück zur Karte',
  gewaehlt: 'Brosig baut, Klinkhammer rechnet, Lüttjohann passt auf. Auf die drei ist Verlass.', komplett: 'Drei Stühle, drei Köpfe. Jetzt gib ihnen etwas zu tun.',
  leer: 'Der Stuhl ist frei. Bis dahin machst du es selbst.', besetzen: 'Bewerber ansehen', niemand: 'Für dieses Amt klopft niemand mehr an. Du machst es selbst.',
  allesLaeuft: 'Alles läuft. Du kannst bauen, was dir Freude macht.', aufgabeFrei: 'Noch {n} {n|Aufgabe|Aufgaben} frei.', stuhlFrei: '{n} {n|Stuhl ist|Stühle sind} frei.',
  akte: 'Akte', aktezu: 'Akte zuklappen', gruende: 'Warum {er} so denkt', keineGruende: 'Noch ist nichts vorgefallen.', erledigt: 'Zuletzt erledigt', nichts: 'Noch nichts erledigt.', richtlinien: 'Daran hält {er} sich', stufen: 'Wer entscheidet?', treue: 'Treue',
  brief: 'Auf dem Tisch liegt ein Brief.', normal: 'Ab jetzt kommen nur noch die großen Fragen zu dir. Den Rest machen deine Leute. Im Menü stellst du das um.',
} as const;

export const ABGABEN = {
  machDu: { name: 'Mach du', text: '{er} entscheidet und schreibt dir einmal im Quartal.' },
  fragMich: { name: 'Frag mich', text: '{er} schlägt vor, du sagst Ja oder Nein.' },
  ichSelbst: { name: 'Ich selbst', text: '{er} fasst nichts an. Du machst alles.' },
} as const satisfies Record<Abgabe, { name: string; text: string }>;

/** Treue als Wort. `ab` ist die Grenze, unter 20 ist der Stuhl leer. */
export const TREUEWORTE = [[65, 'zufrieden'], [50, 'ruhig'], [35, 'verärgert'], [0, 'auf dem Sprung']] as const;
export const treuewort = (n: number): string => TREUEWORTE.find(([ab]) => n >= ab)![1];

export const AUFGABE = {
  frage: 'Womit soll {er} anfangen?', weiter: 'Was soll {er} als Nächstes schaffen?', laeuft: 'Aufgabe', bis: 'bis {frist}', kosten: 'etwa {kosten} Geld', umsonst: 'kostet nichts', andere: 'Andere Aufgabe', keine: 'Aufgabe zurücknehmen', bleibt: 'Bleib dabei', frei: 'frei', noch: 'noch {n} {n|Monat|Monate}',
  /** Kurz in der Leiste, dort trägt sonst nur die Farbe des Balkens das Urteil. */
  urteil: { reicht: 'reicht', knapp: 'wird knapp', nicht: 'reicht nicht' },
  wegnehmen: 'Das wollte {er} fertig machen. {er} nimmt es dir übel.', nichts: 'Gerade fehlt nichts, was {er} schaffen könnte.', selbst: 'Selbst bauen zählt mit.',
} as const;

export const BERICHT = { titel: 'Lagebericht', nachlesen: 'Alles nachlesen', schliessen: 'Schließen' } as const;

export const LEISTE = { name: 'Dein Kabinett', antisch: 'An den Kabinettstisch', frei: 'Stuhl frei', besetzen: 'Stühle besetzen', zu: 'Schließen' } as const;

export const RICHTLINIEN = {
  wohnraum: { amt: 'wirtschaft', text: 'Wohnraum hat Vorrang' },
  kleinbau: { amt: 'wirtschaft', text: 'Nichts über 60 Geld ohne mich' },
  steuernFest: { amt: 'finanzen', text: 'Steuern bleiben, wie sie sind' },
  ruecklage: { amt: 'finanzen', text: 'Immer 100 Geld in der Kasse' },
  keinGesetz: { amt: 'inneres', text: 'Kein Gesetz ohne mich' },
  ohnePolizei: { amt: 'inneres', text: 'Keine Polizei gegen die eigenen Leute' },
} as const satisfies Record<string, { amt: Amt; text: string }>;

export const ENTLASSEN = {
  knopf: 'Entlassen', frage: '{name} entlassen?', ja: 'Ja, entlassen', nein: 'Doch nicht',
  folgen: { stuhl: 'Der Stuhl ist frei. Wer neu kommt, braucht zwei Monate zum Einarbeiten.', aufgabe: '„{titel}“ bricht ab.', leise: '{er} geht zurück in {seinen} Beruf und sagt nichts.', opposition: '{er} ist ehrgeizig. {er} geht zu {partei} und redet dort über dich: Zustimmung −1.', memoiren: '{er} ist verärgert. In einem Jahr erscheint ein Buch.' },
} as const;

export const SITZUNG = {
  titel: 'Kabinettssitzung', einladung: 'An der Ruhr hängen Zettel. Bald streiken sie, und wir sind uns nicht einig.', lage: 'Die Bergleute fordern mehr Lohn. Vor der Tür warten vierzig Mann mit Helm.', hin: 'An den Tisch', spaeter: 'Später', folge: 'Folg {ihm}', verlassen: 'Noch einmal darüber schlafen',
  danach: '{name} setzt sich durch. Die anderen klappen die Mappen zu, eine davon laut.', auch: 'Das sieht {name} genauso.', keiner: 'Dafür ist am Tisch keiner.', selbst: 'Mach es trotzdem',
} as const;

/** Erste und zweite Wahl je Person zu `ruhrlohn`: 0 hart bleiben, 1 Lohn erhöhen, 2 Kohle obendrauf. Ist die erste schon vergeben, vertritt sie die zweite. */
export const STREIKHALTUNG = {
  vahrenkamp: [[2, 'Gib ihnen Kohle, die haben wir. Geld brauche ich für Dächer.'], [1, 'Zahl den Lohn. Ein Streik kostet mich sechs Wochen Bauzeit.']],
  brosig: [[1, 'Wer unten schuftet, soll oben satt werden. Zahl das.'], [2, 'Dann wenigstens Kohle. Mit kalten Füßen arbeitet keiner gut.']],
  rieblinger: [[0, 'Heute die Bergleute, morgen meine Weber. Bleib hart.'], [2, 'Kohle meinetwegen. Aber keinen Pfennig aufs Lohnkonto.']],
  oelkers: [[0, 'Sieben Geld im Monat, ein Jahr lang. Das macht 84. Nein.'], [2, 'Kohle ist billiger als Lohn. Ich habe es dreimal gerechnet.']],
  klinkhammer: [[2, 'Kohle haben wir im Keller, Geld nicht. So einfach ist das.'], [0, 'Wer einmal zahlt, zahlt jedes Jahr. Bleib hart.']],
  huesgen: [[1, 'Alle reden vom Aufschwung. Dann soll er auch unter Tage ankommen.'], [2, 'Dann Kohle für jede Familie. Und zwar für jede gleich viel.']],
  reuschling: [[1, 'Sie haben das Recht zu streiken und einen Grund. Nimm ihnen den Grund.'], [2, 'Biete Kohle an und rede weiter. Verboten wird hier nichts.']],
  luettjohann: [[0, 'Dicke Luft zieht ab. Türen zu, abwarten.'], [2, 'Schick Kohle. Warme Leute werfen seltener Scheiben ein.']],
  wershoven: [[2, 'Bring ihnen Kohle und setz dich dazu. Das hat noch jeden Tisch beruhigt.'], [1, 'Zahl die Runde. Sonst zahlst du das Mobiliar.']],
} as const satisfies Record<MinisterNr, readonly [readonly [0 | 1 | 2, string], readonly [0 | 1 | 2, string]]>;

/** Zeilen für den Lagebericht. Welche passt, sagt die Logik. */
export const BERICHTSZEILEN = {
  wirtschaft: ['{haeuser} {haeuser|Wohnhaus|Wohnhäuser} gebaut, {felder} {felder|Feld|Felder} geräumt.', '{haeuser} {haeuser|Wohnhaus|Wohnhäuser} gebaut. {stadt} ist frei von Trümmern.', 'Nichts gebaut. Es fehlt {ware}.', 'Nichts gebaut. Du hast gebaut, ich habe zugesehen und gelernt.'],
  finanzen: ['{geld} Geld in der Kasse, {plus} im Monat.', '{geld} Geld in der Kasse. {steuer} jetzt {satz} %.', '{geld} Geld in der Kasse. {ware} eingekauft, bevor sie fehlt.', 'Die Kasse ist fast leer. Bitte nichts anfassen.'],
  inneres: ['Zustimmung {p} %. Am besten {bestens}.', 'Zustimmung {p} %. {im} sinkt sie.', '„{gesetz}“ ist beschlossen.', '{akte}: {antwort}.'],
  selbst: '{amt} machst du selbst. Dort ist {thema} am dringendsten.',
} as const;

/** Eine Zeile je erledigter Akte: Name, Entscheidung, Grund. */
export const ERLEDIGT = { zeile: '{name}: {titel}. {antwort}.', weil: 'Weil {er} für {wert} steht.', anders: 'Du hättest anders entschieden? Schreib {ihm} die Aufgabe um oder stell auf „Frag mich“.' } as const;

export const ALTNEU = {
  frage: 'Die erste Stadt ist frei. Wie soll ich es halten?', alt: { name: 'Wie früher', text: 'Alte Plätze, alte Giebel. Kostet Steine und Zeit.' }, neu: { name: 'Ganz neu', text: 'Breite Straßen, mehr Wohnungen. Kostet Geld.' }, jede: { name: 'Frag mich bei jeder Stadt', text: 'Zehn Städte, zehn Fragen.' },
  an: '{stadt} mache ich selbst', bericht: '{stadt}: {stil}, wie besprochen.',
} as const;

export const TREUE = {
  gruende: {
    uebergangen: '{n}-mal umgeworfen, was {er} entschieden hatte', werte: '{was} passt nicht zu {wert}', lager: '{was} ärgert {partei}', schwach: 'Deine Zustimmung liegt unter 35 %', bedingung: 'Versprochen und gebrochen: {bedingung}',
    erfolg: '{er} hat {titel} geschafft', gefolgt: 'Du bist {ihm} in der Sitzung gefolgt', passend: '{was} passt zu {wert}', gehalten: 'Versprochen und gehalten: {bedingung}',
  },
  widerspruch: ['Ich mache es. Aber ich halte es für falsch.', 'Schreib bitte dazu, dass das nicht meine Idee war.', 'Du hast mich eingestellt, damit ich Nein sage. Also: Nein.'],
  warnung: 'Noch so ein Vierteljahr, und ich räume den Schreibtisch.',
  leck: ['Aus dem Kabinett: „So schlecht war die Laune noch nie“', 'Am langen Tisch wird geplaudert: Entschieden wird oben, erklärt wird unten', 'Vertraulich, also in allen Blättern: Der Streit am langen Tisch'],
  ruecktritt: { schlagzeile: '{name} wirft hin', text: 'Der Stuhl ist leer. Du machst es jetzt selbst, oder du holst jemanden.', folge: 'Zustimmung überall −2' },
} as const;

export const WAHLABEND = '{gegeben} {gegeben|Aufgabe|Aufgaben}, {geschafft} geschafft.';

export const REGLER = {
  titel: 'Wie viel willst du selbst entscheiden?',
  wenig: { name: 'Wenig', text: 'Nur das Allergrößte kommt zu dir. Gut zum Bauen und Zuschauen.' },
  normal: { name: 'Normal', text: 'Große Fragen kommen zu dir, der Rest wird erledigt und kurz berichtet.' },
  viel: { name: 'Viel', text: 'Jede Akte, jede Zeitung, jede Stadt. So voll ist ein Schreibtisch wirklich.' },
  halt: { titel: 'Bei großen Fragen anhalten', text: 'Liegt eine große Frage auf dem Tisch oder brennt es irgendwo, bleibt die Zeit stehen.', nie: 'Bei „Viel“ läuft die Zeit immer weiter.' },
} as const satisfies Record<Mitreden, { name: string; text: string }> & Record<'titel', string> & Record<'halt', { titel: string; text: string; nie: string }>;

/** Die Einführung mit Kabinett: drei Schritte statt acht. */
export const SCHRITTE_NEU = {
  stuehle: { titel: 'Besetz deine Stühle', text: 'Drei Leute nehmen dir Arbeit ab. Such sie dir aus.' },
  aufgabe: { titel: 'Gib die erste Aufgabe', text: 'Klick unten links auf ein Gesicht und wähl, was fertig werden soll.' },
  bauen: { titel: 'Räum selbst eine Straße frei', text: 'Deine Leute bauen auch ohne dich. Aber wo du anpackst, geht es schneller voran.' },
} as const;
