import type { Figur } from './figuren';
import type { Amt, Aufgabe, MinisterNr } from './kabinett';
import type { Gruppe, Versprechen } from './politik';
import type { Blatt } from './presse';
import type { Thema } from './themen';

/* Alles, was erst nach dem ersten Wahlsieg gilt: Wünsche, das große Werk, die Armee. Nur in `land`. */

export const AMTSTHEMEN = ['zuzug', 'aufschwung', 'armee'] as const;
export type Amtsthema = typeof AMTSTHEMEN[number];
export const WEHRFORMEN = ['freiwillige', 'pflicht'] as const;
export type Wehrform = typeof WEHRFORMEN[number];
/** Wann die großen Fragen angekündigt werden, in Monaten nach dem Sieg, und was heute für welche spricht */
export const THEMENPLAN = {
  /** Ab `ab` kommt eine, sobald sie passt, ab `bis` auf jeden Fall. Im zweiten Fenster ist immer die Armee dran, wenn sie noch offen ist. */
  fenster: [{ ab: 4, bis: 6 }, { ab: 16, bis: 19 }, { ab: 28, bis: 31 }],
  /** In den letzten Monaten vor der Wahl kommt keine mehr. Bleiben nach einem alten Spielstand weniger als `alle` Monate bis zur Wahl, kommt nur eine, unter `eine` gar keine. */
  vorDerWahl: 6, alle: 24, eine: 12,
  /** Gewicht, wenn der Anlass da ist. Bei Gleichstand gilt die Reihenfolge in AMTSTHEMEN. */
  wert: { zuzug: 3, aufschwung: 2, armee: 2.5 } as Record<Amtsthema, number>,
  /** Stellen je Arbeitskraft: So viele braucht der Zuzug, so wenige die Armee. */
  zuzug: 0.85, armee: 0.75,
  /** Geld in der Kasse oder Wachstum der Wirtschaftskraft in zwölf Monaten */
  geld: 200, wachstum: 0.12,
};
export type Redner = 'ich' | 'minister' | 'baustelle';
export const REDNERLISTE: readonly Redner[] = ['ich', 'minister', 'baustelle'];

export const ANTRITT = {
  /** So viele Monate kommt nach dem Wahltag keine Akte */
  ruhe: 3,
  ueberschrift: 'Vier weitere Jahre', bildunterschrift: 'Die Vereidigung.', /** Siehe KRAFT.eingespielt */ eingespielt: 'Dein Kabinett ist eingespielt: Mit einer Aufgabe schafft jeder jetzt mehr.', bildwitz: 'Das Foto hast du gemacht, es war sonst keiner da.',
  leer: 'Der Stuhl {seite} ist frei.', leerWitz: 'Er hat am wenigsten geredet und liegt in Umfragen vorn.', keiner: 'Der Stuhl ist frei.',
  ziel: 'Bis zur Wahl im {monat} leben die Leute besser als heute. Und eines steht, das bleibt.',
  /** Nur zu Beginn der zweiten Amtszeit. Eine Frage wird daraus nicht, aber niemand soll sie erst suchen müssen. */
  armee: 'Du kannst jetzt auch eine eigene Armee aufstellen, wenn die Westmächte zustimmen. Was sie kostet und was daraus folgt, steht im Büro auf dem Blatt Haushalt.',
  wuensche: 'Was die Leute jetzt wollen', beraterin: 'Vier Jahre. Diesmal wissen wir, wo die Stifte liegen.',
  /** Wer dir weniger Treue schuldet, schwört anders. */
  treueUnter: 35, untreu: 'Ich schwöre. Fragen Sie mich in einem Jahr noch einmal.',
};
/** Was sie zur Vereidigung sagen */
export const EID: Record<MinisterNr, string> = {
  vahrenkamp: 'Ich schwöre. Können wir jetzt anfangen?',
  brosig: 'Schaffen wir. Was genau war es noch?',
  rieblinger: 'Ich schwöre, mich herauszuhalten. So oft es geht.',
  oelkers: 'Ich schwöre. Die Kosten der Feier trage ich nach.',
  klinkhammer: 'Ich habe den Eid gegengelesen. Er geht auf.',
  huesgen: 'Für alle! Im Rahmen der Mittel.',
  reuschling: 'Ich schwöre. Satz zwei hätte ich anders geschrieben.',
  luettjohann: 'Jo.',
  wershoven: 'So wahr mir das Wetter helfe.',
};
/** Wer schon bei der letzten Vereidigung dabei war */
export const EID_NOCHMAL: Record<MinisterNr, string> = {
  vahrenkamp: 'Ich habe schon geschworen. Können wir weitermachen?',
  brosig: 'Schaffen wir wieder. Diesmal habe ich es mir aufgeschrieben.',
  rieblinger: 'Ich schwöre, mich weiter herauszuhalten. Es kostet mich viel Kraft.',
  oelkers: 'Ich schwöre. Die Feier vom letzten Mal ist noch nicht abgerechnet.',
  klinkhammer: 'Derselbe Eid. Ich habe ihn trotzdem nachgerechnet.',
  huesgen: 'Wieder für alle! Wieder im Rahmen der Mittel.',
  reuschling: 'Satz zwei steht immer noch so da. Ich schwöre.',
  luettjohann: 'Jo. Wie beim letzten Mal.',
  wershoven: 'Das Wetter hat geholfen. Ich bleibe dabei.',
};

/* ---------- Das große Werk ---------- */

export const WERKREGEL = {
  /** Monatsraten und Baustufen */
  monate: 40, stufen: 5,
  /** Gezahlt wird nur, wenn danach noch so viel Geld in der Kasse ist. */
  reserve: 20,
  /** Zustimmung in Punkten für jede Stufe und für das fertige Werk */
  stufe: 1.5, fertig: 5,
  /** Auf ein fertiges Werk sind alle Gruppen bis zur nächsten Wahl stolz. */
  stolz: 4,
  /** Ab dieser Stufe gibt es den halben Vorteil. */
  halbAb: 3,
  /** Bei „Wenig“ beginnt der Minister für Wirtschaft nach so vielen Monaten selbst. */
  wenigAb: 6,
  /** So viele Monate nach der Wahl erinnert er sonst einmal daran, sobald das Geld reicht. */
  erinnert: 2,
  /** So viele Monate Stillstand fallen der Gegenseite auf. */
  warnAb: 6,
  /** So weit vom Stadtkern wird ein Platz gesucht, in Feldern */
  umkreis: 8,
  /** Wer das Band durchschneidet: Punkte im Bezirk. Ohne Antwort gilt nach `einweihen` Monaten die Baustelle. */
  einweihen: 2, ich: 2, baustelle: { arbeiter: 3 } as Partial<Record<Gruppe, number>>,
  /** Höchstens so viele stehen auf der Karte */
  hoechstens: 3,
  /** Ein Vorteil ohne Ende gilt bis zu diesem Monat. */
  immer: 1e6,
};
export interface Werkwerte {
  /** {stadt} ist der Ort, an dem es steht. */
  titel: string;
  /** Städte, an denen gesucht wird, die beste zuerst. Bei der Autobahn die beiden Enden */
  staedte: readonly string[];
  /** Felder je Seite. 0 = nimmt keinen Platz weg */
  seite: 0 | 1 | 2;
  rate: number;
  /** Zu Beginn jeder Stufe */
  material: { stein: number; stahl: number };
  /** Was während des Baus gilt, und was das Werk danach bringt */
  bau: Partial<Record<Gruppe, number>>;
  vorteil: { tempo?: number; geld?: number; stimmung?: Partial<Record<Gruppe, number>> };
  stufen: readonly [string, string, string, string, string];
  satz: string; bringt: string; kostet: string;
  stimmen: Record<Amt, string>;
  schlagzeile: string;
}
export const WERKE = {
  autobahn: {
    titel: 'Autobahn Hannover Frankfurt', staedte: ['Hannover', 'Frankfurt'], seite: 0, rate: 9, material: { stein: 8, stahl: 3 },
    bau: { bauern: -2, unternehmer: 1 }, vorteil: { tempo: 0.05 },
    stufen: ['Der erste Abschnitt', 'Der zweite Abschnitt', 'Der dritte Abschnitt', 'Der vierte Abschnitt', 'Der letzte Abschnitt'],
    satz: 'Eine Straße ohne Kreuzung. Links ist zum Überholen, rechts zum Ärgern.', bringt: 'Alle Betriebe arbeiten 5 % schneller.', kostet: 'Die Bauern geben Land her und murren.',
    stimmen: { wirtschaft: 'Lang ist gut.', finanzen: 'Beton hält. Schulden auch.', inneres: 'Dann stehen sie im Stau wenigstens geordnet.' },
    schlagzeile: 'Autobahn eröffnet: In einem Zug von Hannover nach Frankfurt',
  },
  fernsehturm: {
    titel: 'Fernsehturm {stadt}', staedte: ['Stuttgart', 'Frankfurt'], seite: 1, rate: 7, material: { stein: 5, stahl: 4 },
    bau: {}, vorteil: { stimmung: { arbeiter: 2, bauern: 2, unternehmer: 1 } },
    stufen: ['Das Fundament', 'Der Schaft', 'Der Korb', 'Der Mast', 'Die erste Sendung'],
    satz: 'Oben gibt es Kaffee, unten gibt es Leute, die das unnötig finden.', bringt: 'Auf Dauer 2 Punkte bei Arbeitern und Bauern und 1 bei Unternehmern.', kostet: 'Sonst nichts.',
    stimmen: { wirtschaft: 'Hoch ist auch gut.', finanzen: 'Man kann Eintritt nehmen.', inneres: 'Von oben sieht man die Falschparker.' },
    schlagzeile: 'Der Turm steht. {stadt} schaut nach oben',
  },
  messe: {
    titel: 'Messe {stadt}', staedte: ['Hannover', 'Frankfurt'], seite: 2, rate: 8, material: { stein: 6, stahl: 4 },
    bau: { bauern: -1, unternehmer: 2 }, vorteil: { geld: 10 },
    stufen: ['Das Tor', 'Halle eins', 'Halle zwei', 'Halle drei', 'Der Vorplatz'],
    satz: 'Die ganze Welt kommt, um zu gucken. Einige kaufen auch.', bringt: '10 Geld im Monat.', kostet: 'Die Bauern geben Land her und murren.',
    stimmen: { wirtschaft: 'Da kann man Sachen zeigen!', finanzen: 'Fremdes Geld ist mir am liebsten.', inneres: 'Zehn Eingänge. Zehn Schlösser.' },
    schlagzeile: 'Messe {stadt} eröffnet. Gäste aus vierzehn Ländern',
  },
} as const satisfies Record<string, Werkwerte>;
export type Werk = keyof typeof WERKE;
export const WERKLISTE = Object.keys(WERKE) as Werk[];
export const werkwerte = (w: Werk): Werkwerte => WERKE[w];
export const WERKTEXTE = {
  ueberschrift: 'Seite {n} ist noch leer. Was baust du?', unterzeile: 'Such dir eines aus. Es braucht gut drei Jahre, und danach steht es für immer.', fuss: 'Fehlt Geld, steht der Kran still. Kaputt geht nichts.', lager: 'Im Lager liegen {vorrat}. Was fehlt, kauft der Bau dazu.', bauen: '{titel} bauen', spaeter: 'Später entscheiden',
  offen: 'Seite {n} ist noch leer. Du kannst ein großes Werk beginnen.', leer: 'Eine Seite im Geschichtsbuch ist noch leer', aufschlagen: 'Geschichtsbuch aufschlagen', rat: 'Rat des Kabinetts', ratAllein: 'Rat der Beraterin', zuSpaet: 'Bis zur Wahl wird das nicht mehr fertig.', steht: 'Steht seit',
  /** In der Not und im Krieg schreibt jedes Blatt nur, was ist. */
  nuechtern: { rundfunk: '{werk} ist fertig', schicht: 'Die letzte Schicht ist vorbei: {werk} ist fertig', feld: 'Fertig gebaut: {werk}', boerse: '{werk} ist fertig, die letzte Rate ist bezahlt', flugblatt: '{werk} ist fertig. Es gibt gerade Wichtigeres.' } satisfies Record<Blatt, string>,
  stolz: 'Stolz: {werk}', stolzDann: 'Ist es fertig, sind alle bis zur nächsten Wahl stolz: {n} Punkte.', stolzJetzt: '{n} Punkte bei allen, bis zur Wahl im {monat}', band: 'Wer schneidet das Band durch?', nachKrieg: 'Eingeweiht wird nach dem Krieg.', halt: 'Du hast den Bau angehalten.', kasse: 'Das Geld ist knapp, der Kran steht still.', frei: 'Nach dem Ende deiner Amtszeit baut hier niemand weiter.', termin: 'Ein großes Werk',
  naechste: '{name} braucht im {monat}', reicht: 'Davon ist genug im Lager.', zukauf: 'Was fehlt, kauft der Bau dazu, heute für {n} Geld.', halb: 'Die Hälfte davon gibt es schon.', halbAb: 'Die Hälfte gibt es ab Stufe {n}.', haltKostet: 'Kostet nichts. Was steht, bleibt stehen.', schneiden: 'Zur Einweihung',
};
/** Wenn das Geld noch für kein Werk reicht: was fehlt und wann es da ist */
export const WERKGELD = { fehlt: 'Es fehlen noch {n}.', reicht: 'Wenn es so weitergeht, reicht es im {monat}.', nie: 'Zurzeit geht im Monat mehr hinaus, als hereinkommt.', guenstig: 'Am günstigsten' };
/** Die Einweihung. `danach` steht immer da, der Witz nur, wenn Satire an ist und die Lage es erlaubt. */
export const EINWEIHUNG = {
  titel: '{werk} ist fertig', warten: 'Sagst du nichts, macht es im {monat} jemand von der Baustelle.', spaeter: 'Später',
  wer: { ich: 'Ich selbst', minister: '{name}', baustelle: 'Jemand von der Baustelle' }, bringt: { ich: '{n} Punkte {ort}', minister: 'Ist dir danach treuer', baustelle: 'Arbeiter {ort}: {n} Punkte' }, von: { ich: 'von dir', minister: 'vom Kabinett', baustelle: 'von der Baustelle' },
  danach: { ich: 'Du hast das Band durchgeschnitten. Alle klatschen.', minister: '{name} hat das Band durchgeschnitten. Alle klatschen.', baustelle: 'Wer es gebaut hat, hat auch das Band durchgeschnitten. Alle klatschen.' },
  witz: { ich: 'Kurze Rede angekündigt. Das Band war nach vierzig Minuten durch.', minister: '{name} schneidet. Beim zweiten Mal klappt es.' },
  baustelle: { autobahn: 'Straßenmeister Ludwig Hain schneidet. Die Schere hat er selbst mitgebracht.', fernsehturm: 'Die erste Tasse Kaffee ist oben. Sie ist kalt.', messe: 'Die Kranführerin sucht den Ausgang und findet zehn.' } satisfies Record<Werk, string>,
};

/* ---------- Was die Leute wollen ---------- */

/** Anspruch auf 0 bis 1 gemessen: `ist` minus `soll`, geteilt durch die Spanne. Gilt ab so vielen Monaten nach dem ersten Sieg und wächst in `WUNSCHREGEL.anlauf` Monaten auf voll. */
export const WUNSCH = {
  laeden: { titel: 'Volle Läden', grund: 'Wunsch: volle Läden', thema: 'gueter', name: 'volle Läden', ab: 6, soll: 0.6, spanne: 0.5, wert: { arbeiter: 31, bauern: 13, unternehmer: 21 }, amt: 'wirtschaft', aufgabe: 'laeden',
    spaeter: '60 von 100 Wünschen im Laden', offen: 'Vor dem Schaufenster ist es voll. Im Schaufenster nicht.', steht: 'Das Licht im Kühlschrank geht an. Alle haben nachgesehen.', hilft: 'Werke bauen, Güter einführen, Verbrauchsteuer senken.' },
  wohnung: { titel: 'Ein Bad in der Wohnung', grund: 'Wunsch: ein Bad', thema: 'wohnen', name: 'ein Bad', ab: 14, soll: 0.75, spanne: 0.6, wert: { arbeiter: 4, bauern: 2.4, unternehmer: 0 }, amt: 'wirtschaft', aufgabe: 'guteHaeuser',
    spaeter: '75 von 100 Häusern besser als Notwohnungen', offen: 'Es regnet noch herein. Nicht überall, aber bei Leuten, die es erzählen.', steht: 'Der Eimer im Flur ist jetzt ein Blumentopf.', hilft: 'Mehr Güter in die Läden bringen. Sind sie halb voll, wird jeden Monat ein Haus je Landesteil besser.' },
  freizeit: { titel: 'Samstags frei', grund: 'Wunsch: samstags frei', thema: 'gesetz', name: 'Arbeitszeit', ab: 22, soll: 0, spanne: 1, wert: { arbeiter: 40, bauern: 10, unternehmer: 0 }, amt: 'inneres', aufgabe: 'gesetz',
    spaeter: '40 Stunden Arbeit in der Woche', offen: 'Samstags gehört Papa dem Betrieb.', steht: 'Samstags gehört Papa sich selbst. Er sucht noch, wo er anfängt.', hilft: 'Das Gesetz zur Arbeitszeit ändern. Bis zur Abstimmung dauert es drei Monate.' },
} as const satisfies Record<string, { titel: string; grund: string; /** Thema und Wort für die Sätze in THEMEN und in der Zeitung */ thema: Thema; name: string; ab: number; soll: number; spanne: number; wert: Record<Gruppe, number>; amt: Amt; aufgabe: Aufgabe; spaeter: string; offen: string; steht: string; hilft: string }>;
/** Der Wunschzettel im Büro, Blatt Volk */
export const WUNSCHZETTEL = {
  da: 'erfüllt', offen: 'offen', kommt: 'kommt gerade', bald: 'zählt ab {monat}', dank: 'lässt nach', hilft: 'Was hilft: ', kuemmern: '{name} soll sich kümmern', dran: '{name} kümmert sich darum.', allein: '{name} kümmert sich darum, schafft es allein aber nicht.', weg: 'Lässt dafür „{titel}“ liegen.', uebel: 'Das bricht dein Versprechen, und das nimmt er dir übel.', gesetz: 'Zu den Gesetzen', hin: 'Zum Wunschzettel',
  kostet: 'Kostet dich heute {punkte}.', wird: 'Bleibt es so, kostet dich das {punkte}.', fast: 'Damit bist du schon so weit.', erwartet: 'Ab dann erwarten die Leute: {was}.',
};
export type Wunsch = keyof typeof WUNSCH;
export const WUNSCHLISTE = Object.keys(WUNSCH) as Wunsch[];
export const WUNSCHREGEL = {
  anlauf: 6,
  /** Mehr als erfüllt freut noch ein wenig. So viel ist es, wenn gar nichts mehr fehlt. */
  hoechstens: 0.25,
  /** Erfüllung bei 54, 48 und 40 Stunden, in der Reihenfolge der Gesetzesstufen, und die Stunden dazu */
  arbeitszeit: [-1, -0.65, 0], stunden: [54, 48, 40],
};
/** Was es lange gibt, ist normal: Die Freude über ein Gesetz sinkt nach `nach` Monaten in `ueber` Monaten auf `rest`. Ärger bleibt ganz. */
export const DANK = { nach: 18, ueber: 12, rest: 0, titel: 'Das ist doch normal', bald: '{gesetz}: seit {n} Monaten, dafür bedankt sich bald keiner mehr', offen: 'Für {gesetz} bedankt sich keiner mehr.', hilft: 'Etwas Neues beschließen.' };
/** Wer Arbeit hat, zieht Leute an: neue Suchende im Monat je Einwohner, wenn auf eine Arbeitskraft mehr als `ab` Stellen kommen, voll ab `ab` + `spanne` */
export const ZUZUG = { anteil: 0.01, ab: 0.6, spanne: 0.3, nach: 6, anlauf: 6 };
/**
 * Wohnhäuser, die nach dem ersten Wahlsieg fertig werden. Wer einzieht, isst und zählt auf dem Amt mit. Hat er keine Arbeit, bezahlt das die Kasse, und dann fehlt das Geld für die Läden. So machten acht Häuser auf einmal das Land arm.
 * Deshalb lebt aus einem neuen Haus, wer keine Arbeit hat, vom eigenen Garten und kostet auf dem Amt nichts.
 */
export const NEUBAU = {
  /** Freude im Bezirk, wenn Wohnungssuchende einziehen, je Prozent seiner Einwohner. Sie verklingt in ein paar Monaten und bleibt klein, damit Häuser kurz vor der Wahl höchstens eine knappe Wahl drehen. */
  freude: { arbeiter: 0.3, bauern: 0.15 } as Partial<Record<Gruppe, number>>, grund: 'Endlich ein eigenes Dach',
  /** Was im Baumenü dazu steht */
  gut: 'Neue Häuser haben jetzt einen Garten. Wer noch keine Arbeit hat, lebt davon und kostet dich nichts.',
  /** Derselbe Satz überall, solange erst die Läden dran sind: am Bauzeiger, im Baumenü, am Kabinettstisch, im Kasten der Beraterin, unter „Was hilft“ und am Wahlabend */
  laeden: 'Neue Mieter sind neue Kunden, und in den Läden liegt noch zu wenig.', zuerst: 'Erst die Läden, dann die Häuser.',
};
/** Ab der dritten Amtszeit: Punkte je Monat bei allen Gruppen. Jeder sichtbare Erfolg nimmt einen zurück. */
export const MUEDE = { abNr: 3, imMonat: 0.1, hoechstens: 4, grund: 'Zeit für etwas Neues' };

/* ---------- Das Wort der letzten Wahl ---------- */

/** Ein Jahr nach der Wahl wird das Wahlversprechen noch einmal geprüft. `wert`: Punkte bei allen, `glaube`: So viel Glaubwürdigkeit kostet es, wenn es dann nicht mehr stimmt. */
export const WORT = {
  /** Monate nach der Wahl, und so lange vorher steht es in der Zeitleiste */
  nach: 12, vorher: 4,
  /** Das ist erledigt, wenn es einmal geschafft war. */
  einmal: ['neubau', 'truemmer'] as readonly Versprechen[],
  glaube: -0.2,
  gilt: { wert: 3, grund: 'Dein Wort gilt noch', text: 'Du hattest es versprochen, und es gilt noch: {titel}.' },
  vorbei: { wert: -6, grund: 'Dein Wort galt nur kurz', text: 'Vor einem Jahr versprochen, heute nicht mehr wahr: {titel}.' },
  spaet: { wert: 4, grund: 'Dein Wort, spät gehalten', text: 'Spät, aber gehalten: {titel}.' },
  /** Gebrochen und dabei geblieben. Bezahlt ist das seit der Wahl. */
  nie: 'Ein Jahr nach der Wahl, und immer noch nicht wahr: {titel}. Mehr kostet es dich nicht.',
  /** In der Zeitleiste, je nachdem, ob es am Wahltag gehalten war */
  termin: { hielt: 'Ein Jahr nach der Wahl: Gilt „{titel}“ noch?', brach: 'Ein Jahr nach der Wahl: Ist „{titel}“ nachgeholt?' },
  steht: 'Stand heute hältst du es.', wackelt: 'Stand heute nicht. {text} Sonst kostet es dich {n} Punkte bei allen.', offen: 'Noch nicht erfüllt. {text}',
};

/* ---------- Die eigene Armee ---------- */

export const WEHR = {
  /** Divisionen am Ende des Aufbaus, eine alle `alle` Monate. Jede kostet Geld und Stahl und bindet Arbeitskräfte. */
  soll: 3, alle: 4, geld: 15, stahl: 3, kraefte: 2,
  /** Im Monat je Division: Sold, mit Freiwilligen `freiwillige` mal so viel, und Aufträge aus dem Westen */
  sold: 1.5, freiwillige: 1.5, auftraege: 3,
  /** Zustimmung der Westmächte, die ein Ja braucht, und woraus sie sich ergibt. `wiederaufbau` zählt je Antwort, `presse` je Stufe des Gesetzes, ein Wort `gedaechtnis` Monate lang. */
  noetig: 60, westen: { grund: 50, wiederaufbau: [-10, 8, 15], presse: [10, -20], ohneStreik: 5, streikfrei: 12, gehalten: 5, gebrochen: -8, gedaechtnis: 48 },
  /** Nach einem Nein geht ein Ja erst nach so vielen Monaten und kostet so viele Punkte. */
  umfallenAb: 12, umfallen: -3,
  /** Hier wird ein Platz für die Kaserne gesucht. */
  staedte: ['Bremen', 'Hamburg'],
};
export const WEHRTEXTE = {
  /** Nach einem Nein */
  sportplatz: 'Das Feld bei {stadt} war schon vermessen. Der Turnverein hat höflich gefragt.', weicht: 'Der Sportplatz bei {stadt} weicht einer Kaserne.',
  /** Nach einer Abwahl, wenn nur Pflöcke standen */
  geraeumt: 'Das vermessene Feld bei {stadt} wird nicht gebraucht. Die Pflöcke sind weg.',
  umgefallen: 'Umgefallen bei der Armee', kaserne: 'Die Kaserne bei {stadt} ist bezogen.', division: 'Die {n}. Division ist aufgestellt.', wartet: 'Die {n}. Division wartet: {was}',
  dagegen: 'Die Westmächte sind noch nicht überzeugt: {n} von 100, nötig sind {noetig}. {hilft}',
  /** Was am meisten hilft */
  hilft: { presse: 'Sie stören sich an der Aufsicht über die Presse.', wiederaufbau: 'Du hast ihr Wiederaufbauprogramm abgelehnt. Ein gehaltenes Versprechen hilft.', gebrochen: 'Du hast {n} Versprechen gebrochen. Ein gehaltenes hilft, und nach vier Jahren ist es vergessen.', streik: 'Zwölf Monate ohne Streik helfen.' },
  /** Woraus sich die Zahl ergibt. Mit Minus steht der zweite Satz da. */
  weil: { wiederaufbau: ['Du hast ihr Wiederaufbauprogramm angenommen', 'Du hast ihr Wiederaufbauprogramm abgelehnt'], presse: ['Die Presse ist frei', 'Die Presse steht unter Aufsicht'], streik: ['Seit einem Jahr kein Streik', ''], gehalten: ['Versprechen gehalten', ''], gebrochen: ['', 'Versprechen gebrochen'] },
};
/** Wer im Land was dazu sagt, mit Namen, wenn du ihn kennst. Bei dieser Frage rät kein Minister. */
export const WEHRSTIMMEN: readonly { wer: Figur | string; satz: string; dafuer: boolean }[] = [
  { wer: 'buergermeisterin', satz: 'Wer ein Haus baut, baut auch eine Tür.', dafuer: true },
  { wer: 'unternehmer', satz: 'Wer sich schützen lässt, darf nicht mitreden.', dafuer: true },
  { wer: 'Eine Näherin', satz: 'Mein Mann ist nicht wiedergekommen. Mein Sohn bleibt hier.', dafuer: false },
  { wer: 'Ein Bauer', satz: 'Wer pflügt, wenn die Jungen marschieren?', dafuer: false },
];
