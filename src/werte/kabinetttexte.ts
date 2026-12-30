import { MINISTER, type Abgabe, type Amt, type MinisterNr, type Mitreden } from './kabinett';

/* Alles, was die Minister sagen und was am Kabinettstisch steht. Zahlen und Regeln stehen in `kabinett`. Platzhalter wie in `fuelle`: {name} kurzer Name, {er}, {ihn}, {ihm}, {ihr} aus `ministerworte`. */
export type { MinisterNr };

/** Was in ein Amt fällt */
export const ZUSTAENDIG = {
  wirtschaft: 'Baut Häuser, räumt Trümmer, hält die Lager voll.',
  finanzen: 'Hält die Kasse voll, stellt die Steuern, handelt mit dem Ausland.',
  inneres: 'Hört die Leute an, bringt Gesetze durch, hält die Straße ruhig.',
} as const satisfies Record<Amt, string>;

export interface Bewerber {
  wer: string; lebenslauf: string;
  /** Was Elsbeth dazu sagt */
  elsbeth: string;
  antritt: string; abschied: string; ruecktritt: string;
  /** Sagt er zu jeder Aufgabe. Steht neben dem Urteil, nie an seiner Stelle */
  spruch?: string;
}

export const BEWERBER = {
  vahrenkamp: {
    wer: '43, Bauingenieurin aus Hannover',
    lebenslauf: 'Stellte 1946 eine Brücke in 71 Tagen wieder hin. Misst jeden Raum, bevor sie sich setzt. Fährt jeden Freitag heim, dort kennt sie jede Baustelle.',
    elsbeth: 'Sie baut schneller, als ich Formulare ausfüllen kann. Und sie will höher hinaus.',
    antritt: 'Der Tisch ist elf Zentimeter zu niedrig. Aber gut, fangen wir an.', abschied: 'Ich nehme den Zollstock mit. Den Rest könnt ihr behalten.', ruecktritt: 'Ich baue lieber woanders. Dort lässt man mich.',
  },
  brosig: {
    wer: '58, Bauleiter aus Breslau, jetzt Kassel',
    lebenslauf: 'Kam 1945 mit einem Koffer und fing am Montag darauf an. Hat noch nie einen Auftrag abgelehnt, auch den mit dem schiefen Turm nicht.',
    spruch: 'Schaffen wir.',
    elsbeth: 'Langsam, ehrlich, immer da. Den Koffer hat er noch.',
    antritt: 'Wo ist die Schaufel? Ach so. Dann eben der Stift.', abschied: 'War mir eine Ehre. Der Bleistift gehört dem Amt.', ruecktritt: 'Ich kann viel tragen. Das nicht mehr.',
  },
  rieblinger: {
    wer: '55, Webereibesitzerin aus Augsburg',
    lebenslauf: 'Fühlt an jedem Mantel, auch an fremden. Hat ihre Weberei dem Schwager überschrieben. Am Tag vor diesem Gespräch.',
    elsbeth: 'Die Unternehmer rufen zurück, wenn sie anruft. Mich lassen sie warten.',
    antritt: 'Guter Stoff, dieser Teppich. Was hat er gekostet? Zu viel.', abschied: 'Schade. Ich hatte die Gardinen schon ausgemessen.', ruecktritt: 'Meine Freunde rechnen schon ohne dich. Ich ab heute auch.',
  },
  oelkers: {
    wer: '38, Bankprüfer aus Frankfurt',
    lebenslauf: 'Rechnet das Trinkgeld auf den Pfennig aus und gibt dann zu viel. Liest fünf Zeitungen vor dem Frühstück. Mittwochs isst er mit einem Redakteur.',
    elsbeth: 'Seine Zahlen stimmen. Er sorgt dafür, dass es alle wissen.',
    antritt: 'Ich habe den Haushalt gelesen. Seite vier ist ein Witz, aber kein guter.', abschied: 'Du hörst von mir. Vermutlich morgens, auf Seite eins.', ruecktritt: 'Ich gehe, bevor die Zahlen es tun. Der Artikel ist schon gesetzt.',
  },
  klinkhammer: {
    wer: '61, Stadtkämmerin aus Bochum',
    lebenslauf: 'Schreibt auf die Rückseite alter Formulare. In jeder ihrer Bilanzen steht ein Posten „Verschiedenes“. Niemand fragt, und sie sagt nichts.',
    elsbeth: 'Bei ihr verschwindet kein Pfennig. Er kommt höchstens in einen Umschlag.',
    antritt: 'Erst das Licht aus. Es ist ja noch hell.', abschied: 'Die Schlüssel liegen im Umschlag. Den Umschlag hätte ich gern zurück.', ruecktritt: 'Ich habe zwei Kriege und vier Bürgermeister überstanden. Für dich reicht es nicht mehr.',
  },
  huesgen: {
    wer: '49, Leiter eines Konsumvereins aus Köln',
    lebenslauf: 'Trägt zwei verschiedene Socken, weil von beiden Paaren noch eine gut ist. Will, dass alle gleich viel haben. Im Verein nannten sie ihn den Igel.',
    elsbeth: 'Die Arbeiter mögen ihn. Er kennt den Preis von jedem Brot im Land.',
    antritt: 'Schöner Sessel. Davon bekommt jeder einen halben.', abschied: 'Wir teilen uns das: Ich gehe, du erklärst es.', ruecktritt: 'Bei euch zahlen immer dieselben. Ich nicht mehr.',
  },
  reuschling: {
    wer: '39, Richterin aus Tübingen',
    lebenslauf: '1936 verbot man Frauen das Richteramt, 1946 wurde sie es doch. Widerspricht im Sitzen und gibt im Stehen recht. War in jedem Amt die Letzte, die das Licht ausmachte.',
    elsbeth: 'Sie wird dir widersprechen. Hör hin, sie hat meistens recht.',
    antritt: 'Einspruch. Es zieht. Danach können wir anfangen.', abschied: 'Ich nehme es zu Protokoll. Einverstanden bin ich nicht.', ruecktritt: 'Ein Amt kann man mir nehmen. Eine Überzeugung nicht.',
  },
  luettjohann: {
    wer: '57, Hafenpolizist aus Flensburg',
    lebenslauf: 'Beantwortet jede Frage mit dem Wetter. Stand dreißig Jahre am Hafen und wurde nie laut. Bei Sturm steht in seinem Wachbuch: Meldung folgt.',
    elsbeth: 'Wo er steht, wird es ruhig. Manchmal zu ruhig.',
    antritt: 'Leicht bewölkt. Sonst alles gut.', abschied: 'Wind dreht. Dann leg ich mal ab.', ruecktritt: 'Sturmflut. Ich mache das Boot los.',
  },
  wershoven: {
    wer: '54, Wirtin und Bürgermeisterin aus der Eifel',
    lebenslauf: 'Schlichtet jeden Streit, indem sie nichts mehr einschenkt. An ihrem Stammtisch ist jeder willkommen. Zur Jagd kommt immer Vitus Weidacher.',
    elsbeth: 'Die Bauern hören auf sie. Der Rest hört sie auch, sie ist nicht leise.',
    antritt: 'So. Wer hat hier Hunger, und wer hat nur schlechte Laune?', abschied: 'Du hast Hausverbot. Bis Sonntag.', ruecktritt: 'Letzte Runde. Die Rechnung kommt mit der Wahl.',
  },
} as const satisfies Record<MinisterNr, Bewerber>;

/** Fürwörter für `fuelle`: {name}, {er}, {ihn}, {ihm}, {sein}, {ihr} */
export const ministerworte = (nr: MinisterNr) => { const { kurz: name, frau } = MINISTER[nr]; return { name, er: frau ? 'sie' : 'er', ihn: frau ? 'sie' : 'ihn', ihm: frau ? 'ihr' : 'ihm', sein: frau ? 'ihr' : 'sein', seinen: frau ? 'ihren' : 'seinen' }; };

export const TISCH = {
  titel: 'Kabinett', bild: 'Der Kabinettstisch', stuhl: 'Stuhl {n} von 3', frei: 'frei', steht: 'Steht für', und: 'und', koennen: 'Können', ehrgeiz: 'Ehrgeiz', bedingung: 'Bedingung:', unbekannt: 'Etwas weißt du noch nicht. Nach einem halben Jahr schon.',
  einladung: 'Drei Stühle, neun Bewerber. Such dir Leute aus. Oder ich tue es, dann geht es gleich los.',
  weiter: '{name} sitzt. Fehlt noch {amt}.',
  einstellen: 'Einstellen', sitzt: 'Sitzt schon', antisch: 'Zurück zum Tisch', alle: 'Such du alle drei aus', rest: 'Besetz du den Rest', allein: 'Erst mal allein regieren', zurueck: 'Zurück zur Karte',
  gewaehlt: 'Brosig baut, Klinkhammer rechnet, Lüttjohann passt auf. Auf die drei ist Verlass.', komplett: 'Drei Stühle, drei Köpfe. Jetzt gib ihnen etwas zu tun.',
  ruhiger: 'Ab jetzt kommt nur noch Großes zu dir. Wie viel, stellst du im Menü ein.',
  leer: 'Der Stuhl ist frei. Bis dahin machst du es selbst.', besetzen: 'Bewerber ansehen', niemand: 'Für dieses Amt klopft niemand mehr an. Du machst es selbst.',
  allesLaeuft: 'Alles läuft. Du kannst bauen, was dir Freude macht.', aufgabeFrei: 'Noch {n} {n|Aufgabe|Aufgaben} frei.', stuhlFrei: '{n} {n|Stuhl ist|Stühle sind} frei.',
  akte: 'Akte', aktezu: 'Akte zuklappen', gruende: 'Warum {er} so denkt', keineGruende: 'Noch ist nichts vorgefallen.', erledigt: 'Zuletzt erledigt', nichts: 'Noch nichts erledigt.', richtlinien: 'Daran hält {er} sich', stufen: 'Wer entscheidet?', treue: 'Treue', stand: { offen: 'gilt', gehalten: 'gehalten', gebrochen: 'gebrochen' },
  brief: 'Auf dem Tisch liegt ein Brief.', normal: 'Ab jetzt kommen nur noch die großen Fragen zu dir. Den Rest machen deine Leute. Im Menü stellst du das um.',
} as const;

/** Die drei Stufen, wer entscheidet */
export const STUFEN = {
  machDu: { name: 'Mach du', text: '{er} entscheidet und schreibt dir einmal im Quartal.' },
  fragMich: { name: 'Frag mich', text: '{er} schlägt vor, du sagst Ja oder Nein.' },
  ichSelbst: { name: 'Ich selbst', text: '{er} fasst nichts an. Du machst alles.' },
} as const satisfies Record<Abgabe, { name: string; text: string }>;

/** Treue als Wort. `ab` ist die Grenze, unter 20 ist der Stuhl leer. */
export const TREUEWORTE = [[65, 'zufrieden'], [50, 'ruhig'], [35, 'verärgert'], [0, 'auf dem Sprung']] as const;
export const treuewort = (n: number): string => TREUEWORTE.find(([ab]) => n >= ab)![1];

/** Akten, die schon angekündigt sind oder daliegen: wem sie gehören und wie sie den Besitzer wechseln */
export const AKTE = { kommt: 'Demnächst: {titel}.', liegt: 'Auf dem Tisch: {titel}.', dir: 'Das kommt zu dir.', ihm: 'Darum kümmert sich {name}.', nimm: 'Das entscheide ich selbst', gib: 'Das soll ein Minister entscheiden', du: 'Entscheide du, {name}', rat: '{name} rät: {antwort}. {weil}' } as const;

export const AUFGABE = {
  frage: 'Womit soll {er} anfangen?', weiter: 'Was soll {er} als Nächstes schaffen?', laeuft: 'Aufgabe', kosten: 'etwa {kosten} Geld', andere: 'Andere Aufgabe', keine: 'Aufgabe zurücknehmen', bleibt: 'Bleib dabei', mehr: 'Noch {n} andere', ruht: 'alles gut', frei: 'frei', noch: 'noch {n} {n|Monat|Monate}',
  /** Kurz in der Leiste, dort trägt sonst nur die Farbe des Balkens das Urteil. */
  urteil: { reicht: 'reicht', knapp: 'wird knapp', nicht: 'reicht nicht' },
  wegnehmen: 'Das wollte {er} fertig machen. {er} nimmt es dir übel.', nichts: 'Gerade fehlt nichts, was {er} schaffen könnte.', selbst: 'Selbst bauen zählt mit.', ja: 'Ja, mach das', nein: 'Nein', ohne: 'ohne Aufgabe', fragt: 'Wartet auf deine Antwort',
} as const;

export const BERICHT = { titel: 'Lagebericht', nachlesen: 'Alles nachlesen', schliessen: 'Schließen' } as const;

export const LEISTE = { name: 'Dein Kabinett', antisch: 'An den Kabinettstisch', frei: 'Stuhl frei', besetzen: 'Stühle besetzen', zu: 'Schließen' } as const;

export const ENTLASSEN = {
  knopf: 'Entlassen', frage: '{name} entlassen?', ja: 'Ja, entlassen', nein: 'Doch nicht',
} as const;

export const SITZUNG = {
  titel: 'Kabinettssitzung', einladung: 'An der Ruhr hängen Zettel. Bald streiken sie, und wir sind uns nicht einig.', hin: 'An den Tisch', spaeter: 'Später', folge: 'Folg {ihm}', rat: '{name} rät', dank: '{name} +{n}', verlassen: 'Noch einmal darüber schlafen', uhr: 'Solange ihr beratet, steht die Uhr.',
  danach: '{name} setzt sich durch. Die anderen klappen die Mappen zu, eine davon laut.', auch: 'Das sieht {name} genauso.', keiner: 'Dafür ist am Tisch keiner.', selbst: 'Mach es trotzdem',
} as const;

/** Zeilen für den Lagebericht. Welche passt, sagt die Logik. */
export const BERICHTSZEILEN = {
  wirtschaft: ['{haeuser} {haeuser|Wohnhaus|Wohnhäuser} gebaut, {felder} {felder|Feld|Felder} geräumt.', '{haeuser} {haeuser|Wohnhaus|Wohnhäuser} gebaut. {stadt} ist frei von Trümmern.', 'Nichts gebaut. Es fehlt {ware}.', 'Nichts gebaut. Du hast gebaut, ich habe zugesehen und gelernt.'],
  finanzen: ['{geld} Geld in der Kasse, {plus} im Monat.', '{geld} Geld in der Kasse. {steuer} jetzt {satz} %.', '{geld} Geld in der Kasse. {ware} eingekauft, bevor sie fehlt.', 'Die Kasse ist fast leer. Bitte nichts anfassen.'],
  inneres: ['Zustimmung {p} %. Am besten {bestens}.', 'Zustimmung {p} %. {im} sinkt sie.', '„{gesetz}“ ist beschlossen.', '{akte}: {antwort}.'],
  selbst: '{amt} machst du selbst. Dort ist {thema} am dringendsten.',
} as const;

/** Eine Zeile je erledigter Akte: Name, Entscheidung, Grund. */
export const ERLEDIGT = { zeile: '{name}: {titel}. {antwort}.', weil: 'Weil {er} für {wert} steht.', anders: 'Du hättest anders entschieden? Schreib {ihm} die Aufgabe um oder stell auf „Frag mich“.' } as const;

export const ALTNEU = { titel: 'Alt oder neu', ihm: 'Sind die Trümmer weg, baut {name} die Innenstadt auf.', behalten: '{stadt} mache ich selbst', abgeben: '{stadt} dem Aufbau überlassen' } as const;

export const TREUE = {
  widerspruch: ['Ich mache es. Aber ich halte es für falsch.', 'Schreib bitte dazu, dass das nicht meine Idee war.', 'Du hast mich eingestellt, damit ich Nein sage. Also: Nein.'],
  warnung: 'Noch so ein Vierteljahr, und ich räume den Schreibtisch.',
} as const;

export const WAHLABEND = { titel: 'Dein Kabinett: ', text: '{n} {n|Aufgabe|Aufgaben} geschafft.', ohne: 'Keine Aufgabe geschafft.' } as const;

export const REGLERTEXT = {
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
