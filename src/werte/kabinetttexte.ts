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
  /** Wenn eine Aufgabe gelungen ist, wenn nicht, und wenn es seit `{n}` Monaten keine gibt */
  geschafft: string; verfehlt: string; wartet: string;
  /** Sagt er zu jeder Aufgabe. Steht neben dem Urteil, nie an seiner Stelle */
  spruch?: string;
}

export const BEWERBER = {
  vahrenkamp: {
    wer: '43, Bauingenieurin aus Hannover',
    lebenslauf: 'Stellte 1946 eine Brücke in 71 Tagen wieder hin. Misst jeden Raum, bevor sie sich setzt. Fährt jeden Freitag heim, dort kennt sie jede Baustelle.',
    elsbeth: 'Sie baut schneller, als ich Formulare ausfüllen kann. Und sie will höher hinaus.',
    antritt: 'Der Tisch ist elf Zentimeter zu niedrig. Aber gut, fangen wir an.', abschied: 'Ich nehme den Zollstock mit. Den Rest könnt ihr behalten.', ruecktritt: 'Ich baue lieber woanders. Dort lässt man mich.',
    geschafft: 'Fertig, und auf den Zentimeter genau.', verfehlt: 'Das Maß stimmte, nur die Zeit nicht.', wartet: 'Mein Zollstock steckt seit {n} Monaten in der Tasche. Gib mir etwas zu bauen.',
  },
  brosig: {
    wer: '58, Bauleiter aus Breslau, jetzt Kassel',
    lebenslauf: 'Kam 1945 mit einem Koffer und fing am Montag darauf an. Hat noch nie einen Auftrag abgelehnt, auch den mit dem schiefen Turm nicht.',
    spruch: 'Schaffen wir.',
    elsbeth: 'Langsam, ehrlich, immer da. Den Koffer hat er noch.',
    antritt: 'Wo ist die Schaufel? Ach so. Dann eben der Stift.', abschied: 'War mir eine Ehre. Der Bleistift gehört dem Amt.', ruecktritt: 'Ich kann viel tragen. Das nicht mehr.',
    geschafft: 'Hat ein bisschen gedauert. Steht aber.', verfehlt: 'Das habe ich nicht geschafft. Das ärgert mich selbst.', wartet: 'Ich hätte Zeit. Sag nur, wo.',
  },
  rieblinger: {
    wer: '55, Webereibesitzerin aus Augsburg',
    lebenslauf: 'Fühlt an jedem Mantel, auch an fremden. Hat ihre Weberei dem Schwager überschrieben. Am Tag vor diesem Gespräch.',
    elsbeth: 'Die Unternehmer rufen zurück, wenn sie anruft. Mich lassen sie warten.',
    antritt: 'Guter Stoff, dieser Teppich. Was hat er gekostet? Zu viel.', abschied: 'Schade. Ich hatte die Gardinen schon ausgemessen.', ruecktritt: 'Meine Freunde rechnen schon ohne dich. Ich ab heute auch.',
    geschafft: 'Sauber vernäht.', verfehlt: 'Da ist uns der Faden gerissen.', wartet: 'Bei mir steht seit {n} Monaten alles still. Gib mir etwas zu tun.',
  },
  oelkers: {
    wer: '38, Bankprüfer aus Frankfurt',
    lebenslauf: 'Rechnet das Trinkgeld auf den Pfennig aus und gibt dann zu viel. Liest fünf Zeitungen vor dem Frühstück. Mittwochs isst er mit einem Redakteur.',
    elsbeth: 'Seine Zahlen stimmen. Er sorgt dafür, dass es alle wissen.',
    antritt: 'Ich habe den Haushalt gelesen. Seite vier ist ein Witz, aber kein guter.', abschied: 'Du hörst von mir. Vermutlich morgens, auf Seite eins.', ruecktritt: 'Ich gehe, bevor die Zahlen es tun. Der Artikel ist schon gesetzt.',
    geschafft: 'Morgen steht es in der Zeitung. Ich habe angerufen.', verfehlt: 'An der Rechnung lag es nicht.', wartet: 'Seit {n} Monaten rechne ich nur nach. Gib mir etwas Größeres.',
  },
  klinkhammer: {
    wer: '61, Stadtkämmerin aus Bochum',
    lebenslauf: 'Schreibt auf die Rückseite alter Formulare. In jeder ihrer Bilanzen steht ein Posten „Verschiedenes“. Niemand fragt, und sie sagt nichts.',
    elsbeth: 'Bei ihr verschwindet kein Pfennig. Er kommt höchstens in einen Umschlag.',
    antritt: 'Erst das Licht aus. Es ist ja noch hell.', abschied: 'Die Schlüssel liegen im Umschlag. Den Umschlag hätte ich gern zurück.', ruecktritt: 'Ich habe vier Bürgermeister überstanden. Für dich reicht es nicht mehr.',
    geschafft: 'Erledigt und abgeheftet.', verfehlt: 'Das bleibt offen. Ich habe es notiert.', wartet: 'Die Bleistifte sind gespitzt. Es fehlt die Aufgabe.',
  },
  huesgen: {
    wer: '49, Leiter eines Konsumvereins aus Köln',
    lebenslauf: 'Trägt zwei verschiedene Socken, weil von beiden Paaren noch eine gut ist. Will, dass alle gleich viel haben. Im Verein nannten sie ihn den Igel.',
    elsbeth: 'Die Arbeiter mögen ihn. Er kennt den Preis von jedem Brot im Land.',
    antritt: 'Schöner Sessel. Davon bekommt jeder einen halben.', abschied: 'Wir teilen uns das: Ich gehe, du erklärst es.', ruecktritt: 'Bei euch zahlen immer dieselben. Ich nicht mehr.',
    geschafft: 'Und jeder hat etwas davon.', verfehlt: 'Es hat nicht gereicht, für keinen.', wartet: 'Ich teile gern. Am liebsten Arbeit.',
  },
  reuschling: {
    wer: '39, Richterin aus Tübingen',
    lebenslauf: '1936 verbot man Frauen das Richteramt, 1946 wurde sie trotzdem Richterin. Widerspricht im Sitzen und gibt im Stehen recht. War in jedem Amt die Letzte, die das Licht ausmachte.',
    elsbeth: 'Sie wird dir widersprechen. Hör hin, sie hat meistens recht.',
    antritt: 'Einspruch. Es zieht. Danach können wir anfangen.', abschied: 'Ich nehme es zu Protokoll. Einverstanden bin ich nicht.', ruecktritt: 'Ein Amt kann man mir nehmen. Eine Überzeugung nicht.',
    geschafft: 'Der Fall ist abgeschlossen.', verfehlt: 'Dieses Urteil geht gegen mich.', wartet: 'Seit {n} Monaten kein neuer Fall. Einspruch.',
  },
  luettjohann: {
    wer: '57, Hafenpolizist aus Flensburg',
    lebenslauf: 'Beantwortet jede Frage mit dem Wetter. Stand dreißig Jahre am Hafen und wurde nie laut. Bei Sturm steht in seinem Wachbuch: Meldung folgt.',
    elsbeth: 'Wo er steht, wird es ruhig. Manchmal zu ruhig.',
    antritt: 'Leicht bewölkt. Sonst alles gut.', abschied: 'Wind dreht. Dann leg ich mal ab.', ruecktritt: 'Sturmflut. Ich mache das Boot los.',
    geschafft: 'Ruhige See. Ist erledigt.', verfehlt: 'Zu viel Gegenwind. Ging nicht.', wartet: 'Flaute. Ich hätte Zeit.',
  },
  wershoven: {
    wer: '54, Wirtin und Bürgermeisterin aus der Eifel',
    lebenslauf: 'Schlichtet jeden Streit, indem sie nichts mehr einschenkt. An ihrem Stammtisch ist jeder willkommen. Zur Jagd kommt immer Vitus Weidacher.',
    elsbeth: 'Die Bauern hören auf sie. Der Rest hört sie auch, sie ist nicht leise.',
    antritt: 'So. Erst wird gearbeitet, dann wird geredet. Oder umgekehrt.', abschied: 'Du hast Hausverbot. Bis Sonntag.', ruecktritt: 'Letzte Runde. Die Rechnung kommt mit der Wahl.',
    geschafft: 'So, das ist vom Tisch.', verfehlt: 'Das ging daneben. Morgen ist auch noch ein Tag.', wartet: 'Ich poliere seit {n} Monaten Gläser. Gib mir etwas zu tun.',
  },
} as const satisfies Record<MinisterNr, Bewerber>;

/** Fürwörter für `fuelle`: {name}, {er}, {ihn}, {ihm}, {sein}, {ihr} */
export const ministerworte = (nr: MinisterNr) => { const { kurz: name, frau } = MINISTER[nr]; return { name, er: frau ? 'sie' : 'er', ihn: frau ? 'sie' : 'ihn', ihm: frau ? 'ihr' : 'ihm', sein: frau ? 'ihr' : 'sein', seinen: frau ? 'ihren' : 'seinen' }; };

export const TISCH = {
  titel: 'Kabinett', bild: 'Der Kabinettstisch', stuhl: 'Stuhl {n} von 3', frei: 'frei', steht: 'Steht für', und: 'und', koennen: 'Können', ehrgeiz: 'Ehrgeiz', bedingung: 'Bedingung:', unbekannt: 'Etwas weißt du noch nicht. Das zeigt sich mit der Zeit.', damals: 'Damals: {grund}',
  einladung: 'Drei Stühle, neun Bewerber. Such dir Leute aus. Oder ich tue es, dann geht es gleich los.',
  weiter: '{name} sitzt. Fehlt noch {amt}.',
  einstellen: 'Einstellen', sitzt: 'Sitzt schon', antisch: 'Zurück zum Tisch', alle: 'Such du alle drei aus', rest: 'Besetz du den Rest', allein: 'Erst mal allein regieren', zurueck: 'Zurück zur Karte',
  gewaehlt: 'Brosig baut, Klinkhammer rechnet, Lüttjohann passt auf. Auf die drei ist Verlass.', komplett: 'Drei Stühle, drei Köpfe. Jetzt gib ihnen etwas zu tun.',
  ruhiger: 'Ab jetzt kommen nur noch die großen Fragen zu dir. Den Rest machen deine Leute. Im Menü stellst du das um.',
  leer: 'Der Stuhl ist frei. Solange machst du es selbst.', besetzen: 'Bewerber ansehen', niemand: 'Für dieses Amt klopft niemand mehr an. Du machst es selbst.',
  /** Bei Hunger und Kälte und ohne Satire */
  antritt: 'Guten Tag. Dann fangen wir an.', abschied: 'Dann gehe ich. Alles Gute.',
  kuh: 'Alles läuft. Liesel schaut zum Fenster herein und kaut.',
  allesLaeuft: 'Alles läuft. Du kannst bauen, was dir Freude macht.', aerger: '{name} ist verärgert.', sprung: '{name} denkt ans Aufhören.', aufgabeFrei: 'Noch {n} {n|Aufgabe|Aufgaben} frei.', stuhlFrei: '{n} {n|Stuhl ist|Stühle sind} frei.',
  akte: 'Akte', aktezu: 'Akte zuklappen', gruende: 'Warum {er} so denkt', keineGruende: 'Noch ist nichts vorgefallen.', erledigt: 'Zuletzt erledigt', nichts: 'Noch nichts erledigt.', richtlinien: 'Daran hält {er} sich', stufen: 'Wer entscheidet?', treue: 'Treue', treueHeisst: 'Treue von 0 bis 100. Unter 50 hört jemand nur noch halb auf dich, unter 20 ist der Stuhl leer.', bericht: 'Alles vom Lagebericht', stand: { offen: 'gilt', gehalten: 'gehalten', gebrochen: 'gebrochen' },
} as const;

/** Die drei Stufen, wer entscheidet */
export const STUFEN = {
  machDu: { name: 'Mach du', text: 'So entscheidet {er} allein und berichtet dir alle paar Monate.' },
  fragMich: { name: 'Frag mich', text: 'So schlägt {er} vor, und du sagst Ja oder Nein. Nur was übrig ist, verkauft {er} ohne Frage.' },
  ichSelbst: { name: 'Ich selbst', text: 'So fasst {er} nichts an. Du machst alles selbst.' },
} as const satisfies Record<Abgabe, { name: string; text: string }>;

/** Treue als Wort. `ab` ist die Grenze, unter 20 ist der Stuhl leer. */
export const TREUEWORTE = [[65, 'zufrieden'], [50, 'ruhig'], [35, 'verärgert'], [0, 'auf dem Sprung']] as const;
export const treuewort = (n: number): string => TREUEWORTE.find(([ab]) => n >= ab)![1];

/** Akten, die schon angekündigt sind oder daliegen: wem sie gehören und wie sie den Besitzer wechseln */
export const AKTE = { kommt: 'Demnächst: {titel}.', liegt: 'Auf dem Tisch: {titel}.', dir: 'Das kommt zu dir.', ihm: 'Darum kümmert sich {name}.', nimm: 'Das entscheide ich selbst', gib: 'Das soll ein Minister entscheiden', du: 'Entscheide du, {name}', rat: '{name} rät: {antwort}. {weil}' } as const;

export const AUFGABE = {
  frage: 'Womit soll {er} anfangen?', weiter: 'Was soll {er} als Nächstes schaffen?', kosten: 'etwa {kosten} Geld', andere: 'Andere Aufgabe', keine: 'Aufgabe zurücknehmen', bleibt: 'Bleib dabei', mehr: 'Noch {n} andere', ruht: 'arbeitet', frei: 'frei', wichtig: 'Jetzt wichtig', wort: 'Dein Wort: {titel}.', abgemacht: 'Abgemacht: {text}', kostet: '{text} ({kosten} Geld)', mach: 'Mach das', lieber: 'Lieber nicht',
  /** Kurz in der Leiste, dort trägt sonst nur die Farbe des Balkens das Urteil. */
  urteil: { reicht: 'reicht', knapp: 'wird knapp', unsicher: 'unsicher', teuer: 'teuer', nicht: 'reicht nicht' },
  /** Was gerade im Weg steht. Leer, wenn es vorangeht */
  hindernis: { selbst: 'Du machst gerade alles selbst. So kommt {er} damit nicht weiter.', frage: 'Es geht weiter, sobald du geantwortet hast.', geld: 'Es fehlt Geld. Sobald wieder etwas da ist, geht es weiter.', dringend: 'Dringendes ging vor. Das Nächste gehört wieder der Aufgabe.' },
  /** Der Stand stimmt, aber noch nicht lange genug */
  haelt: 'Es stimmt. Jetzt muss es noch {n} {n|Monat|Monate} halten.',
  /** Nach dem ersten Wahlsieg */
  tempo: 'Die Kasse ist voll, das macht Tempo.',
  /** Warum gerade nichts im Angebot ist */
  still: { wahl: 'Bis zur Wahl wird nichts Neues mehr fertig. {name} arbeitet weiter wie bisher.', nichts: 'Gerade fehlt nichts, was {er} schaffen könnte. {name} arbeitet weiter wie bisher.' },
  /** Er fragt nur, weil du diese Steuer selbst gestellt hast. */
  schweigen: 'Sagst du zwei Monate lang nichts, mache ich es so.',
  /** In den letzten Monaten, in denen vor der Wahl noch jemand etwas anfängt */
  letzte: 'Letzte Gelegenheit vor der Wahl. Bald fängt {name} nichts Neues mehr an.',
  bringt: 'Bringt: Stimmung +{stimmung} im ganzen Land, Treue +{treue}.', /** Gehört die Aufgabe zu einem offenen Wunsch */ wunsch: 'Der offene Wunsch kostet dich heute {punkte}.', umsonst: 'Verfehlt kostet es nichts.', naechste: 'Nächste Aufgabe', spaeter: 'Später', ja: 'Ja, mach das', nein: 'Nein', ohne: 'ohne Aufgabe', fragt: 'Wartet auf deine Antwort',
} as const;

/** Was sonst noch jemand von sich aus sagt */
export const MELDUNG = {
  geht: '{name} ist gegangen. Der Stuhl ist leer.', sprung: 'So kann ich nicht weitermachen.', bewerber: 'Bewerber ansehen',
  gesetz: 'Ich habe ein Gesetz eingebracht: {gesetz}.', kostet: ' Es kostet rund {n} Geld im Monat.', zieh: 'Zurückziehen', gut: 'Einverstanden',
  akte: '„{titel}“: Ich habe „{antwort}“ gesagt. {folgen}.', selbst: 'Mehr mitreden', genug: 'Bei dir lagen schon genug große Fragen.', wenig: 'So hast du es mit „Wenig“ bestellt.',
  kasse: 'Es geht mehr hinaus, als hereinkommt. So reicht die Kasse noch {n} {n|Monat|Monate}.', steuern: 'Zu den Steuern', /** Heute stimmt die Kasse noch, aber beschlossene Gesetze laufen erst an. */ bald: 'Die neuen Gesetze kosten bald mehr, als übrig bleibt. So reicht die Kasse noch {n} {n|Monat|Monate}.',
  werk: 'Jetzt reicht das Geld für ein großes Werk. Fangen wir bald an, steht es vor der Wahl.', werkSpaet: 'Jetzt reicht das Geld für ein großes Werk. Bis zur Wahl wird es nicht mehr fertig, danach steht es für immer.',
  voll: 'In der Kasse liegen {n} Geld. Du kannst damit bauen, Trümmer räumen oder die Steuern senken.',
  wort: 'Du hast im Land versprochen: „{titel}“. {stand} Dafür {n|bleibt|bleiben} noch {n} {n|Monat|Monate}.',
} as const;

/** Der eine Besuch, den jemand bei der Einstellung verlangt hat */
export const VERSPROCHEN = { rest: '„{text}“ Dafür {n|bleibt|bleiben} noch {n} {n|Monat|Monate}.', heute: '„{text}“ Das muss diesen Monat sein.', hin: 'Hinfahren: {ort} ({kosten} Geld)' } as const;

export const BERICHT = { titel: 'Lagebericht', nachlesen: 'Alles nachlesen', schliessen: 'Schließen' } as const;

export const LEISTE = { name: 'Dein Kabinett', antisch: 'An den Kabinettstisch', frei: 'Stuhl frei', wartet: 'Hat noch etwas zu sagen', zu: 'Schließen' } as const;

export const ENTLASSEN = {
  knopf: 'Entlassen', frage: '{name} entlassen?', ja: 'Ja, entlassen', nein: 'Doch nicht',
} as const;

export const SITZUNG = {
  titel: 'Kabinettssitzung', einladung: 'An der Ruhr hängen Zettel. Bald streiken die Bergleute, und wir sind uns nicht einig.', kuchen: 'Es gibt Kuchen, und wir sind uns nicht einig.', ernst: 'Am Kabinettstisch ist noch etwas offen: Wer bekommt, was übrig ist?', hin: 'An den Tisch', spaeter: 'Später', folge: 'Folg {ihm}', rat: '{name} rät', verlassen: 'Noch einmal darüber schlafen', uhr: 'Solange ihr beratet, steht die Uhr.',
  danach: '{name} setzt sich durch. Die anderen klappen die Mappen zu, eine davon laut.', danachZwei: '{name} setzt sich durch. Gegenüber klappt eine Mappe zu.', auch: 'Das sieht {name} genauso.', keiner: 'Dafür ist am Tisch keiner.', selbst: 'Mach es trotzdem',
} as const;

export const ALTNEU = { titel: 'Alt oder neu', ihm: 'Sind die Trümmer weg, baut {name} die Innenstadt auf.', behalten: '{stadt} mache ich selbst', abgeben: '{stadt} dem Aufbau überlassen' } as const;

export const WAHLABEND = { titel: 'Dein Kabinett: ', text: '{n} {n|Aufgabe|Aufgaben} geschafft.', ohne: 'Keine Aufgabe geschafft.', lehre: 'Oder gib deinem Kabinett die Aufgabe „{titel}“.' } as const;

export const REGLERTEXT = {
  titel: 'Wie viel willst du selbst entscheiden?',
  wenig: { name: 'Wenig', text: 'Nur das Allergrößte kommt zu dir. Gut zum Bauen und Zuschauen.' },
  normal: { name: 'Normal', text: 'Große Fragen kommen zu dir, der Rest wird erledigt und kurz berichtet.' },
  viel: { name: 'Viel', text: 'Jede Akte, jede Zeitung, jede Stadt. So voll ist ein Schreibtisch wirklich.' },
  halt: { titel: 'Bei großen Fragen anhalten', text: 'Liegt eine große Frage auf dem Tisch oder brennt es irgendwo, bleibt die Zeit stehen.', nie: 'Bei „Viel“ steht die Zeit nur vor der Einladung ins Radio still.' },
} as const satisfies Record<Mitreden, { name: string; text: string }> & Record<'titel', string> & Record<'halt', { titel: string; text: string; nie: string }>;

/** Die Einführung mit Kabinett: drei Schritte statt acht. */
export const SCHRITTE_NEU = {
  stuehle: { titel: 'Besetz deine Stühle', text: 'Drei Leute nehmen dir Arbeit ab. Such sie dir aus.' },
  aufgabe: { titel: 'Gib die erste Aufgabe', text: 'Klick unten links auf ein Gesicht und wähl, was fertig werden soll.' },
  bauen: { titel: 'Räum selbst eine Straße frei', text: 'Deine Leute bauen auch ohne dich. Aber wo du anpackst, geht es schneller voran.' },
} as const;
