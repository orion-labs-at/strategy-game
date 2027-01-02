import { WUNSCH } from './amtszeit';
import type { Aufgabe } from './kabinett';

/** Woraus ein Grund kommen kann. Was mit einem Tag verbunden ist, heißt Ereignis, der Rest ist Bilanz am letzten Tag. */
export type Quelle = 'sturm' | 'krieg' | 'opfer' | 'streit' | 'rueckhalt' | 'not' | 'gebrochen' | 'posten' | 'gehalten' | 'streik' | 'abgewendet' | 'presse' | 'gesetz' | 'werk' | 'stufen' | 'raeumung' | 'aufbau' | 'aufgabe' | 'aerger' | 'antwort' | 'steuer' | 'wahl' | 'haeuser' | 'bessere' | 'truemmer' | 'dach' | 'gueter' | 'kasse' | 'tisch' | 'einwohner' | 'arbeit';
export interface Urteilswerte {
  titel: string;
  /** Hilft kein Bauwerk mehr: Trifft er zu, gewinnt der erste der Liste. */
  schwer?: true;
  /** Hier scherzt niemand: kein Witz, keine Randnotiz, keine Gegenstimme. */
  ernst?: true;
  satz: string; witz?: string;
  /** Messlatte der ersten Amtszeit und jeder späteren. Ohne sie gilt 1. */
  ab?: readonly [number, number];
  /** Woher die Gründe kommen, die besten zuerst */
  aus: readonly Quelle[];
  /** Diese Aufgaben der Minister zählen als Beleg. */
  aufgaben?: readonly Aufgabe[];
}

/** Titel, die ein Geschichtsbuch einer Amtszeit gibt. Trifft ein schwerer zu, gewinnt der erste der Liste, sonst der mit dem größten Wert. Gemessen wird in `logik/urteil.ts`. */
export const URTEILE = {
  verjagt: { titel: 'Aus dem Amt gejagt', schwer: true, ernst: true, satz: 'Die Leute sagten es erst leise, dann laut.', aus: ['sturm', 'not', 'streik', 'gebrochen', 'presse', 'rueckhalt'] },
  verloren: { titel: 'Der verlorene Krieg', schwer: true, ernst: true, satz: 'In dieser Zeit war Krieg. Er ging verloren.', aus: ['krieg', 'opfer', 'not'] },
  teller: { titel: 'Leere Teller, kalte Öfen', schwer: true, ernst: true, satz: 'In dieser Zeit haben Menschen gehungert und gefroren.', aus: ['not', 'streik'] },
  not: { titel: 'Jahre der Not', schwer: true, ernst: true, satz: 'In dieser Zeit fehlte vielen das Nötigste.', aus: ['not', 'streik'] },
  imKrieg: { titel: 'Mitten im Krieg', schwer: true, ernst: true, satz: 'Am letzten Tag dieser Amtszeit war noch Krieg.', aus: ['krieg', 'not', 'rueckhalt'] },
  ohneSieger: { titel: 'Der Krieg ohne Sieger', schwer: true, ernst: true, satz: 'In dieser Zeit war Krieg. Gewonnen hat ihn keiner.', aus: ['krieg', 'opfer', 'rueckhalt'] },
  teilerfolg: { titel: 'Der halbe Sieg', schwer: true, ernst: true, satz: 'In dieser Zeit war Krieg. Nur ein Teil der Ziele wurde erreicht, und er hat Leben gekostet.', aus: ['krieg', 'opfer', 'rueckhalt'] },
  krieg: { titel: 'Der Krieg im Zwischenland', schwer: true, ernst: true, satz: 'In dieser Zeit war Krieg. Er wurde gewonnen, und er hat Leben gekostet.', aus: ['krieg', 'opfer', 'rueckhalt'] },
  wortbruch: { titel: 'Das gebrochene Wort', schwer: true, ab: [2, 2], satz: 'Versprochen wurde viel. Am Wortlaut gab es nichts auszusetzen.', aus: ['gebrochen'] },
  rotstift: { titel: 'Die mit dem Rotstift', schwer: true, ernst: true, satz: 'Über diese Jahre steht wenig in den Zeitungen. Das hatte einen Grund.', aus: ['presse', 'streik', 'rueckhalt'] },
  angefangen: { titel: 'Vieles angefangen', schwer: true, satz: 'Eingeweiht hat es später jemand anderes.', aus: ['stufen', 'wahl'] },
  baumeister: { titel: 'Die Baumeister', ab: [22, 18], satz: 'Es fehlten Dächer, und es wurden Dächer.', witz: 'Bei der Rede war es windig, darum ist sie nicht überliefert.', aus: ['haeuser', 'werk', 'stufen', 'aufgabe', 'aufbau'], aufgaben: ['wohnungen'] },
  reformer: { titel: 'Die Reformer', ab: [4, 4], satz: 'Es änderte sich so viel, dass die Formulare nicht nachkamen.', aus: ['gesetz'] },
  steine: { titel: 'Die Steine sind weg', ab: [0.75, 0.95], satz: 'Wo Trümmer lagen, war wieder Platz.', witz: 'Die Kinder waren dagegen.', aus: ['truemmer', 'aufgabe', 'raeumung', 'aufbau'], aufgaben: ['raeumen'] },
  dach: { titel: 'Kaum einer ohne Dach', ab: [0.07, 0.09], satz: 'Wer eine Wohnung suchte, fand meistens eine.', witz: 'Wer eine schöne suchte, suchte länger.', aus: ['dach', 'aufgabe', 'gesetz', 'haeuser'], aufgaben: ['wohnungen'] },
  schaufenster: { titel: 'Volle Läden', ab: [0.8, 0.8], satz: 'Vorher fragte man, ob es etwas gibt. Danach fragte man, welche Sorte.', aus: ['gueter', 'aufgabe', 'bessere', 'aufbau'], aufgaben: ['laeden', 'guteHaeuser', 'gueter'] },
  geldschrank: { titel: 'Der volle Geldschrank', ab: [450, 450], satz: 'Am Ende lag viel Geld da. Es lag sehr ordentlich.', aus: ['kasse', 'aufgabe', 'steuer', 'antwort'], aufgaben: ['kasse', 'polster', 'ausfuhr'] },
  tisch: { titel: 'Alle an einem Tisch', ab: [54, 55], satz: 'Arbeiter, Bauern und Unternehmer saßen zusammen.', witz: 'Die Bauern hatten das Essen dabei.', aus: ['tisch', 'abgewendet', 'aufgabe', 'gesetz'], aufgaben: ['keinStreik', 'bezirk'] },
  waechst: { titel: 'Das Land wächst', ab: [0.65, 0.55], satz: 'Viele kamen, und sie blieben.', aus: ['einwohner', 'aufgabe', 'haeuser', 'aufbau'], aufgaben: ['wohnungen'] },
  arbeit: { titel: 'Arbeit für jeden', ab: [0.95, 0.95], satz: 'Wer morgens aus dem Haus ging, wusste, wohin.', aus: ['arbeit', 'aufgabe', 'gesetz'], aufgaben: ['arbeit'] },
  wort: { titel: 'Versprochen und gehalten', ab: [2, 2], satz: 'Es wurde nicht viel versprochen. Das aber stimmte.', aus: ['gehalten'] },
  schluessel: { titel: 'Kein Schuss gefallen', ernst: true, satz: 'Es gab Streit um Waffen, und es gab eine Armee. Geschossen wurde nicht.', aus: ['streit', 'rueckhalt'] },
  // Zählt nur, wo sonst „Ordentlich verwaltet“ stünde.
  knapp: { titel: 'Knapp daneben', satz: 'Es fehlten nur ein paar Stimmen.', witz: 'Am nächsten Morgen wollte es keiner gewesen sein.', aus: ['antwort', 'gesetz', 'haeuser'] },
  verwaltet: { titel: 'Ordentlich verwaltet', satz: 'Es lief. Die Akten sind vollständig.', witz: 'Niemand hat sie je wieder gebraucht.', aus: ['antwort', 'gesetz', 'haeuser'] },
} as const satisfies Record<string, Urteilswerte>;
export type Urteilstitel = keyof typeof URTEILE;
export const urteilswerte = (t: Urteilstitel): Urteilswerte => URTEILE[t];

export const URTEILSREGEL = {
  /** So viele Seiten behält das Buch */ hoechstens: 12,
  /** So viele Einträge schwerer Not machen aus einer Amtszeit eine Zeit der Not. */ not: 2,
  /** Ab der zweiten Amtszeit reichen auch so viele Meldungen von Hunger und Kälte, schwere zählen anderthalbfach. */ meldungen: 3,
  /** So viel bringt ein fertiges Werk den Baumeistern */ werk: 0.3,
  /** So viel zählt eine Übergabe ohne Schuss. Nur wer einen anderen Titel um mehr als die Hälfte übertrifft, heißt danach. */ uebergabe: 1.5,
  /** So viele Punkte muss der teuerste Posten der Wahl gekostet haben, damit er gegen die Amtszeit spricht. */ posten: -4,
  /** Mit weniger Trümmerfeldern am Anfang ist Räumen keine Leistung. */ truemmer: 12,
  /** Je Anteil unter der Grenze steigt der Wert von „Kaum einer ohne Dach“, später steiler, weil sonst immer die Baumeister gewinnen. */ dach: [6, 18],
  /** Volle Läden: so viel von dem, was die Leute wollen, muss im Laden liegen, ab der zweiten Amtszeit so viel wie auf dem Wunschzettel. Geteilt wird durch `schaufenster`, ab der zweiten durch mehr, sonst steht dieser Titel in fast jedem zweiten Buch. */ gueter: [0.5, WUNSCH.laeden.soll], schaufenster: [1.3, 1.55],
  /** So viele Punkte unter der Hälfte heißen noch „Knapp daneben“. */ knapp: 2,
  /** Gründe: so viele für einen Titel, für einen ernsten mit allem, was dazugehört, und so viele dagegen */ dafuer: 2, ernst: 3, dagegen: 1,
  /** Ab so vielen von hundert ohne Wohnung spricht das gegen eine Amtszeit. */ ohneWohnung: 0.1,
};

/** Was gegen einen guten Titel spricht, und was gegen einen schweren. Das Erste, was zutrifft, steht im Buch. */
export const EINWAENDE = { gut: ['wahl', 'not', 'gebrochen', 'posten', 'streik', 'aerger', 'truemmer', 'dach'], schwer: ['werk', 'gehalten', 'haeuser', 'gesetz'] } as const satisfies Record<string, readonly Quelle[]>;

/** Sätze der Gründe. Der Monat steht im Buch davor. {zahl} ist die Zahl oder ihr Wort. */
export const GRUENDE = {
  sturm: 'Die Leute stürmten den Regierungssitz.', rueckhalt: 'Die Zustimmung lag zuletzt bei {n} %.', wahl: 'Die Wahl ging mit {p} % verloren.',
  krieg: { gewonnen: 'Der Krieg im Zwischenland wurde gewonnen.', teilerfolg: 'Der Krieg im Zwischenland endete mit einem Teilerfolg.', offen: 'Im Zwischenland schwiegen die Waffen. Gewonnen hatte keiner.', verloren: 'Der Krieg im Zwischenland ging verloren.', laeuft: 'Im Zwischenland wurde noch gekämpft.' },
  opfer: ['{n} Soldaten kamen nicht zurück.', 'Auf der anderen Seite waren es {n}.', 'Dazu starben {n} Zivilisten.'],
  streit: 'Die Depots im Zwischenland kamen ohne einen Schuss zurück.',
  hunger: 'Menschen haben gehungert.', kaelte: 'In vielen Wohnungen blieben die Öfen kalt.',
  posten: 'Am Wahltag kostete nichts so viele Stimmen wie „{was}“.',
  gehalten: 'Versprochen und gehalten: {titel}.', gebrochen: 'Versprochen und gebrochen: {titel}.', abgewendet: 'Der Streik {im} fiel aus.',
  gesetz: 'Neues Gesetz: {was}.', antwort: 'Die Antwort war',
  werk: '{titel} steht.', stufen: '{titel}: {n} von {von} Stufen fertig.',
  haeuser: '{zahl} {n|Wohnhaus|Wohnhäuser} mehr als im {seit}.', bessere: '{n} von 100 Wohnhäusern waren mehr als eine Notwohnung.',
  truemmer: 'Von {a} Trümmerfeldern {n|blieb|blieben} {zahl}.', dach: 'Von 100 Menschen {n|suchte|suchten} {zahl} noch eine Wohnung.', dachFast: 'Kaum jemand suchte noch eine Wohnung.',
  gueter: 'Von 100 Wünschen lagen {n} im Laden.', kasse: 'In der Kasse lagen {n} Geld.', tisch: 'Bei keiner Gruppe lag die Stimmung unter {n} von 100.',
  einwohner: 'Aus {a} Einwohnern wurden {b}.', zuwachs: 'Einwohner in dieser Amtszeit: {n}.', arbeit: '{n} von 100 hatten Arbeit.',
};

/** Was sonst im Buch steht. {nr} ist die Zahl der Amtszeit. */
export const URTEILSTEXTE = {
  /** Eintrag in der Chronik. Er trennt dort eine Amtszeit von der nächsten. */
  bilanz: 'Bilanz: {a} auf {b} Einwohner, {c} auf {d} Häuser, {e} auf {f} Trümmerfelder.',
  /** Nach einem Krieg, mit demselben Anfang */
  bilanzKrieg: 'Bilanz: {n} Einwohner, {c} auf {d} Häuser, {e} auf {f} Trümmerfelder.',
  kopf: 'Aus einem Geschichtsbuch für die neunte Klasse', zeit: '{von} bis {bis}',
  amtszeit: ['Erste', 'Zweite', 'Dritte', 'Vierte', 'Fünfte', 'Sechste', 'Siebte', 'Achte', 'Neunte', 'Zehnte', 'Elfte', 'Zwölfte'],
  mehrere: 'Amtszeit {a} bis {b}',
  ende: { sieg: 'Wiedergewählt mit {p} %', abwahl: 'Abgewählt mit {p} %', sturz: 'Gestürzt' },
  dafuer: 'Dafür spricht', dagegen: 'Dagegen spricht', geschah: 'Was geschah',
  /** Nach der Abwahl lief es nicht. Die Akten sind trotzdem vollständig. */
  verwaltetVerloren: 'Die Akten sind vollständig. Die Stimmen waren es nicht.',
  /** Was die Gegenseite dazu sagt, nach deinem Sieg und nach ihrem */
  gegen: { arbeiterpartei: 'Das stand alles schon in unserem Programm. Seite vier, unten.', wirtschaft: 'Ich hätte es billiger bekommen.', hofbund: 'Auf dem Land hat man davon gelesen.' },
  /** Ging es um Häuser, sagt der Bund der Arbeit das. */
  daecher: 'Die Dächer waren meine Idee. Ich habe den Antrag noch.',
  gegenSieg: 'Ich habe den Schreibtisch aufgemacht. Er war erstaunlich voll.',
  unterlegen: '{ganz}, {partei}, unterlegen im {wann}', gewaehlt: '{ganz}, {partei}, gewählt im {wann}',
  /** Mit dem Kugelschreiber an den Rand gekritzelt */
  rand: ['Kommt in der Klausur dran.', 'Auswendig lernen, sagt sie. Alles.', 'Hier hat jemand Kaffee verschüttet. Das war ich.'],
  randVon: 'Randnotiz, 9. Klasse',
  /** Unter den beiden Fotos derselben Straße. Der Witz zählt die Autos, die wirklich darauf stehen. */
  damals: 'Eine Straße im {wann}.', heute: 'Dieselbe Straße im {wann}.',
  autos: ['Auf ein Auto musste man warten.', 'Das Auto gehört dem Arzt.', 'Der Arzt hat das Auto noch. Er ist nur nicht mehr der Einzige.', 'Der Arzt findet keinen Parkplatz.'], autosWeiter: 'Der Arzt geht jetzt zu Fuß. Er rät allen dazu.',
  strasse: 'Straße mit Ruinen und Häusern im Verhältnis des ganzen Landes: {a} Trümmerfelder, {b} Wohnhäuser',
  einwohner: 'Einwohner', bessere: 'Bessere Häuser', truemmer: 'Trümmerfelder',
  insBuch: 'Ins Geschichtsbuch', umblaettern: 'Umblättern', chronik: 'In der Chronik nachlesen', weiter: 'Weiter regieren', zurueck: 'Zurück', seiten: 'Seiten im Geschichtsbuch',
};
