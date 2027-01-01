import type { Ereignisart } from './ereignisse';
import { PARLAMENT, type Gesetz, type Gruppe, type Versprechen } from './politik';
import { ideeZu } from './schnapsideen';
import type { Thema } from './themen';
import { WOHNEN } from './wirtschaft';

/**
 * Das Kabinett in Zahlen: drei Ämter, neun Personen, ihre Aufgaben und Richtlinien und wem welche Akte gehört. Nur in `land`.
 * Lebensläufe, Sprüche und alles andere, was Leute sagen, steht in `kabinetttexte.ts`. Was wie zählt, steht in docs/REGELN.md.
 */

export type Amt = 'wirtschaft' | 'finanzen' | 'inneres';
export const AEMTER = {
  wirtschaft: { name: 'Wirtschaft und Aufbau', kurz: 'Aufbau' },
  finanzen: { name: 'Finanzen', kurz: 'Finanzen' },
  inneres: { name: 'Inneres', kurz: 'Inneres' },
} as const satisfies Record<Amt, { name: string; kurz: string }>;
export const AMTLISTE = Object.keys(AEMTER) as Amt[];
/** Wer in welcher Woche des Monats dran ist. So rechnet nie mehr als einer in einem Schritt. */
export const WOCHEN = ['wirtschaft', 'finanzen', 'wirtschaft', 'inneres'] as const satisfies readonly Amt[];

export const ABGABEN = ['machDu', 'fragMich', 'ichSelbst'] as const;
export type Abgabe = (typeof ABGABEN)[number];

export type Wert = 'ordnung' | 'freiheit' | 'sparsamkeit' | 'gleichheit' | 'tradition' | 'fortschritt';
/** Drei Paare, die sich widersprechen */
export const GEGENTEIL = { ordnung: 'freiheit', freiheit: 'ordnung', sparsamkeit: 'gleichheit', gleichheit: 'sparsamkeit', tradition: 'fortschritt', fortschritt: 'tradition' } as const satisfies Record<Wert, Wert>;
export const WERTNAMEN = { ordnung: 'Ordnung', freiheit: 'Freiheit', sparsamkeit: 'Sparsamkeit', gleichheit: 'Gleichheit', tradition: 'Tradition', fortschritt: 'Fortschritt' } as const satisfies Record<Wert, string>;

/* ---------- Der Regler ---------- */

/**
 * Wie viel du selbst entscheiden willst. `akten` in `fenster` Monaten, dazwischen mindestens `abstand` Monate, `persoenlich`: auch was eine Figur nur von dir hören will.
 * `dazu`: So viele große Akten kommen nach dem ersten Wahlsieg je Amtszeit zu den drei großen Fragen dazu.
 * Der Regler wirkt nur auf besetzte Stühle. Mit „viel“ kommt jede Akte zu dir, wie ohne Kabinett.
 */
export const REGLER = {
  wenig: { akten: 3, dazu: 0, abstand: 8, persoenlich: false, neu: 'machDu' },
  normal: { akten: 5, dazu: 2, abstand: 4, persoenlich: true, neu: 'machDu' },
  viel: { akten: Infinity, dazu: Infinity, abstand: 0, persoenlich: true, neu: 'fragMich' },
} as const satisfies Record<string, { akten: number; dazu: number; abstand: number; persoenlich: boolean; neu: Abgabe }>;
export type Mitreden = keyof typeof REGLER;
export const MITREDENLISTE = Object.keys(REGLER) as Mitreden[];

/* ---------- Personen ---------- */

export type Bedingung =
  /** So viele Monate änderst du nichts, was sie entschieden hat */
  | { art: 'freieHand'; monate: number }
  /** Du nimmst ihm keine Aufgabe weg */
  | { art: 'fertigmachen' }
  /** Die Gewinnsteuer bleibt höchstens so hoch wie am Tag der Ernennung */
  | { art: 'gewinnsteuer' }
  | { art: 'kasse'; mindestens: number }
  | { art: 'keineSchnapsidee' }
  | { art: 'gesetz'; gesetz: Gesetz; stufe: number; monate: number }
  | { art: 'pressefrei' }
  /** Du fährst so oft selbst hinaus */
  | { art: 'besuch'; alle: number };
/** Was nach einem halben Jahr im Amt herauskommt. Es wirkt vom ersten Tag an. */
export type Geheimnis = 'heimat' | 'jasager' | 'schwager' | 'plaudertasche' | 'notgroschen' | 'igel' | 'standhaft' | 'spaetmelder' | 'stammtisch';

export interface Ministerwerte {
  amt: Amt; ganz: string; kurz: string; frau: boolean;
  /** So viel Kraft kommt jede Woche dazu. Bestimmt auch, wie genau jemand bei Akten rechnet und wie weit er vorausschaut. */
  koennen: number;
  /** Ab 4 will jemand Erfolge sehen und trägt mehr nach */
  ehrgeiz: number;
  /** Am ersten Tag, 0 bis 100 */
  treue: number;
  werte: readonly [Wert, Wert];
  /** Für welche Gruppe jemand steht. null = nur für dich */
  lager: Gruppe | null;
  bedingung: Bedingung; bedingungText: string;
  geheimnis: { art: Geheimnis; titel: string; text: string };
  /** Was du dir einhandelst, in einem Halbsatz */
  einhandeln: string;
}

export const MINISTER = {
  vahrenkamp: {
    amt: 'wirtschaft', ganz: 'Cordula Vahrenkamp', kurz: 'Vahrenkamp', frau: true, koennen: 5, ehrgeiz: 5, treue: 60, werte: ['fortschritt', 'ordnung'], lager: null,
    bedingung: { art: 'freieHand', monate: 6 }, bedingungText: 'Ein halbes Jahr lang wirfst du nichts um, was ich entschieden habe.',
    geheimnis: { art: 'heimat', titel: 'Freitags in Hannover', text: 'Von ihren neuen Häusern stehen auffällig viele in Norddeutschland. Da kommt sie her.' },
    einhandeln: 'Kann viel, will viel. Vergisst nicht, wenn du dich nicht kümmerst.',
  },
  brosig: {
    amt: 'wirtschaft', ganz: 'Leopold Brosig', kurz: 'Brosig', frau: false, koennen: 3, ehrgeiz: 1, treue: 70, werte: ['ordnung', 'gleichheit'], lager: null,
    bedingung: { art: 'fertigmachen' }, bedingungText: 'Was ich anfange, darf ich fertig machen.',
    geheimnis: { art: 'jasager', titel: 'Schaffen wir', text: 'Brosig sagt zu allem Ja und fängt am liebsten Neues an. Jedes vierte Vorhaben für eine Aufgabe geht daran vorbei.' },
    einhandeln: 'Langsam, aber er bleibt. Nur wegnehmen darfst du ihm nichts.',
  },
  rieblinger: {
    amt: 'wirtschaft', ganz: 'Franziska Rieblinger', kurz: 'Rieblinger', frau: true, koennen: 4, ehrgeiz: 3, treue: 60, werte: ['freiheit', 'sparsamkeit'], lager: 'unternehmer',
    bedingung: { art: 'gewinnsteuer' }, bedingungText: 'Die Gewinnsteuer steigt nicht, solange ich hier sitze.',
    geheimnis: { art: 'schwager', titel: 'Der Schwager webt', text: 'Die Ämter haben neue Vorhänge. Sie kommen vom Schwager, und die Rechnung ist länger als der Stoff.' },
    einhandeln: 'Tüchtig, aber die Unternehmer sitzen mit am Tisch.',
  },
  oelkers: {
    amt: 'finanzen', ganz: 'Dr. Raimund Oelkers', kurz: 'Oelkers', frau: false, koennen: 5, ehrgeiz: 4, treue: 60, werte: ['sparsamkeit', 'fortschritt'], lager: null,
    bedingung: { art: 'kasse', mindestens: 60 }, bedingungText: 'In der Kasse liegen immer mindestens 60 Geld.',
    geheimnis: { art: 'plaudertasche', titel: 'Mittwochs wird geredet', text: 'Was mittwochs am Tisch gesagt wird, steht donnerstags im Handelsboten. Bei ihm früher als bei anderen.' },
    einhandeln: 'Rechnet wie kein Zweiter. Ohne Erfolge sucht er sich einen anderen Tisch.',
  },
  klinkhammer: {
    amt: 'finanzen', ganz: 'Luise Klinkhammer', kurz: 'Klinkhammer', frau: true, koennen: 3, ehrgeiz: 1, treue: 70, werte: ['sparsamkeit', 'ordnung'], lager: null,
    bedingung: { art: 'keineSchnapsidee' }, bedingungText: 'Keine Schnapsideen, solange ich die Kasse habe.',
    geheimnis: { art: 'notgroschen', titel: 'Der Notgroschen', text: '„Verschiedenes“ ist eine Keksdose. Darin liegen {n} Geld, falls die Kasse einmal leer ist.' },
    einhandeln: 'Verlässlich wie ein Kassenbuch. Für Unfug gibt es keinen Pfennig.',
  },
  huesgen: {
    amt: 'finanzen', ganz: 'Emmerich Hüsgen', kurz: 'Hüsgen', frau: false, koennen: 4, ehrgeiz: 3, treue: 60, werte: ['gleichheit', 'fortschritt'], lager: 'arbeiter',
    bedingung: { art: 'gesetz', gesetz: 'rente', stufe: 1, monate: 12 }, bedingungText: 'In zwölf Monaten gibt es die Volksrente.',
    geheimnis: { art: 'igel', titel: 'Ein Igel in der Tasche', text: 'Hüsgen will für alle viel und gibt für jeden wenig. Was mehr als 40 Geld kostet, lehnt er ab.' },
    einhandeln: 'Gut für die Arbeiter. Auf die Rente wartet er ein Jahr, länger nicht.',
  },
  reuschling: {
    amt: 'inneres', ganz: 'Dr. Hedda Reuschling', kurz: 'Reuschling', frau: true, koennen: 5, ehrgeiz: 4, treue: 60, werte: ['freiheit', 'fortschritt'], lager: null,
    bedingung: { art: 'pressefrei' }, bedingungText: 'Die Presse bleibt frei.',
    geheimnis: { art: 'standhaft', titel: 'Schlechte Zahlen zählen nicht', text: 'Andere Minister lesen Umfragen, Reuschling liest Akten. Sinkt deine Zustimmung, bleibt sie trotzdem.' },
    einhandeln: 'Klug und unbequem. Wer sie übersieht, hört von ihr.',
  },
  luettjohann: {
    amt: 'inneres', ganz: 'Momme Lüttjohann', kurz: 'Lüttjohann', frau: false, koennen: 3, ehrgeiz: 1, treue: 70, werte: ['ordnung', 'tradition'], lager: null,
    bedingung: { art: 'besuch', alle: 6 }, bedingungText: 'Einmal im halben Jahr fährst du selbst hinaus und hörst zu.',
    geheimnis: { art: 'spaetmelder', titel: 'Meldung folgt', text: 'Lüttjohann meldet Sturm, wenn das Dach schon fehlt. Seine Warnungen kommen einen Monat später.' },
    einhandeln: 'Ruhig bis zur Langsamkeit. Hinausfahren musst du auch selbst.',
  },
  wershoven: {
    amt: 'inneres', ganz: 'Gudula Wershoven', kurz: 'Wershoven', frau: true, koennen: 4, ehrgeiz: 2, treue: 60, werte: ['tradition', 'gleichheit'], lager: 'bauern',
    bedingung: { art: 'gesetz', gesetz: 'hoefe', stufe: 1, monate: 12 }, bedingungText: 'In zwölf Monaten bekommen die Höfe Saatgut und Maschinen.',
    geheimnis: { art: 'stammtisch', titel: 'Der alte Jagdfreund', text: 'Wershoven und Vitus Weidacher duzen sich seit zwanzig Jahren. Tritt er gegen dich an, wird es für sie eng.' },
    einhandeln: 'Die Bauern hören auf sie. Das Gesetz für die Höfe will sie im ersten Jahr.',
  },
} as const satisfies Record<string, Ministerwerte>;
export type MinisterNr = keyof typeof MINISTER;
/** Neue Personen kommen ans Ende. */
export const MINISTERLISTE = Object.keys(MINISTER) as MinisterNr[];
export const ministerwerte = (wer: MinisterNr): Ministerwerte => MINISTER[wer];
/** Wen die Beraterin vorschlägt: ein ruhiges Kabinett ohne Zeitbomben */
export const VORSCHLAG = { wirtschaft: 'brosig', finanzen: 'klinkhammer', inneres: 'luettjohann' } as const satisfies Record<Amt, MinisterNr>;

/* ---------- Arbeit ---------- */

/** Mehr als diese Befehle, die auch du hast, ruft kein Minister auf. Versprechen, Zusagen, Reden und Schnapsideen bleiben bei dir. */
export const MINISTERBEFEHLE = ['bauen', 'abreissen', 'raeumeStadt', 'handelsregel', 'steuer', 'antrag', 'besuch', 'innenstadt'] as const;
export const KRAFT = {
  /** Jede Woche kommt so viel dazu, wie jemand kann. Ein Vorhaben kostet `vorhaben`, eine abgelehnte oder vergessene Frage `frage`. */
  vorhaben: 30, frage: 8, speicher: 36, /** Eine Handelsregel ist nur ein Brief. Sie nimmt der Aufgabe auch keinen Platz weg. Reichen Nahrung oder Kohle keine `notkaufUnter` Monate mehr, geht er vor allem anderen hinaus. */ brief: 12, notkaufUnter: 2,
  /** Nach dem ersten Wahlsieg ist das Kabinett eingespielt. Wer eine Aufgabe hat, braucht dann für ein Vorhaben nur noch so viel. */
  eingespielt: 20,
  /** Wer am ersten Tag der Partie da ist, kann gleich loslegen. */
  ersterTag: 30,
};
/** So viel Geld bleibt in der Kasse, außer es drängt. Wer Geld über alles stellt, spart mehr. Läuft `kasse`, bleibt liegen, was gespart werden soll. Beim Aufbau einer Innenstadt bleiben `stadt` Geld und `stein` Stein mehr liegen. */
export const RUECKLAGE = { sonst: 25, sparsamkeit: 50, gleichheit: 15, richtlinie: 100, stadt: 40, stein: 20, /** Über dem, was fest abgemacht ist, bleibt noch das liegen. */ puffer: 20 };
/** So weit schauen Minister in die Kasse: der Finanzminister je Punkt Können so viele Monate voraus. Neue Gesetze und niedrigere Steuern gibt es nur, wenn danach im Monat noch so viel übrig bleibt. */
export const WEITBLICK = { jeKoennen: 2, baugeld: 55, /** So viele Monate nach der Ernennung bringt Inneres selbst ein, was jemandem am Tisch versprochen ist, wenn du es bis dahin nicht getan hast. */ wortgesetz: 5 };
/** Womit ein Vorschlag malgenommen wird, wenn er zu Werten oder Lager passt. Alles zusammen bleibt zwischen `unten` und `oben`: Werte entscheiden zwischen zwei ähnlich guten Dingen und nicht gegen das Land. */
export const NEIGUNG = { werte: 1.2, lager: 1.1, billig: 1.05, teuer: 0.8, teuerAb: 60, oben: 1.25, unten: 0.8, programm: 1.3, gegenProgramm: 0.5, bedingung: 2, verbietet: 0.8, /** Rieblingers Schwager webt: So viel lieber baut sie Fabriken. */ schwager: 1.2 };
/** Steuern und Handelsregeln, die du selbst gestellt hast, fasst so viele Monate lang niemand an. Nach einem Nein fragt so lange niemand nach derselben Sache, und eine Frage gilt so viele Monate. */
export const RUHE = { satz: 6, frage: 6, frageFrist: 1 };
/** Unter `TREUE.widerspruch` geht jedes fünfte Vorhaben ans eigene Lager. Bei `jasager` geht jedes vierte, das der Aufgabe gehört, woandershin. */
export const ABWEG = { widerspruch: 5, jasager: 4 };
/** `heimat`: Jedes so vielte Wohnhaus kommt in den Bezirk dieser Stadt, solange dort jemand sucht. */
export const HEIMAT = { stadt: 'Hannover', jedes: 3 };

/* ---------- Aufgaben ---------- */

export interface Aufgabenwerte {
  amt: Amt; titel: string;
  /** Was zählt, und in welchem Wort. {n} ist die Menge, {im} der Bezirk. */
  text: string; einheit: string;
  menge: number; monate: number;
  /** Abgerechnet wird erst am letzten Tag */
  stichtag?: true;
  /** So viel bringt ein Vorhaben im Schnitt. Nur für die Schätzung, bei `guteHaeuser` der Anteil voller Läden */
  jeVorhaben: number;
  /** So lange braucht auch der Schnellste: Baustellen und Werke laufen erst an. Nur für die Schätzung */
  mindestens?: number;
  /** Und so lange nach dem letzten Vorhaben noch: Ein Kraftwerk will gebaut sein, ein Haus wird erst nach Monaten besser. Nur für die Schätzung */
  danach?: number;
  /** Im ersten halben Jahr fehlt überall Holz und Stein. So viele Monate dauert es dann länger. */
  anlauf?: number;
  /** Punkte Stimmung im ganzen Land, wenn es geschafft ist, sonst gilt `AUFGABENREGEL.stimmung` */
  stimmung?: number;
  /** Braucht laufend Geld und bindet es für die anderen */
  bindet?: true;
  /** Hängt an Ernte oder Stimmung: Sicher ist es nie, auch wenn die Zeit reicht. */
  schwankt?: string;
  /** Nur in diesen Monaten im Angebot, 0 = Januar */
  nur?: readonly number[];
  /** So viele Monate Pause bis zur selben Aufgabe, sonst gilt `AUFGABENREGEL.sperre` */
  sperre?: number;
  /** Dasselbe nach dem ersten Wahlsieg */
  sperreSpaeter?: number;
  /** Erst fertig, wenn der Stand so viele Monate gehalten hat oder am letzten Tag stimmt */
  haelt?: number;
  /** Was danach noch zu tun bleibt. Sonst klingt „geschafft“ nach „erledigt“. */
  rest?: string;
}
export const AUFGABEN = {
  raeumen: { amt: 'wirtschaft', titel: 'Räum die Trümmer weg', text: '{n} Trümmerfelder räumen', einheit: 'Felder', menge: 8, monate: 14, jeVorhaben: 3, mindestens: 10, rest: '{n} {n|Trümmerfeld liegt|Trümmerfelder liegen} noch.' },
  arbeit: { amt: 'wirtschaft', titel: 'Arbeit schaffen', text: 'Arbeit für {n} Menschen mehr', einheit: 'Stellen', menge: 12, monate: 14, jeVorhaben: 3, mindestens: 6, danach: 2, rest: '{n} {n|Mensch sucht|Menschen suchen} noch Arbeit.' },
  wohnungen: { amt: 'wirtschaft', titel: 'Ein Dach für alle', text: 'Wohnraum für {n} Menschen mehr', einheit: 'Plätze', menge: 40, monate: 14, jeVorhaben: 14, anlauf: 3, sperreSpaeter: 3, rest: '{n} {n|Mensch sucht|Menschen suchen} noch eine Wohnung.' },
  guteHaeuser: { amt: 'wirtschaft', titel: 'Bessere Häuser', text: '{n} Häuser mehr, die besser sind als Notwohnungen', einheit: 'Häuser', menge: 8, monate: 16, jeVorhaben: 0.03, mindestens: 10, danach: WOHNEN.aufstiegNach },
  gueter: { amt: 'wirtschaft', titel: 'Volle Schaufenster', text: '{n} Güter herstellen', einheit: 'Güter', menge: 180, monate: 14, jeVorhaben: 90, mindestens: 10 },
  // Gehört zum Wunsch „Volle Läden“ und löst nach dem ersten Wahlsieg „Volle Schaufenster“ ab: Gemessen wird, was die Leute bekommen.
  laeden: { amt: 'wirtschaft', titel: 'Volle Läden', text: '{n} von 100 Wünschen im Laden, und das drei Monate lang', einheit: 'von 100 Wünschen', menge: 60, monate: 14, jeVorhaben: 12, danach: 3, haelt: 3, stimmung: 1, sperre: 3 },
  strom: { amt: 'wirtschaft', titel: 'Licht für alle', text: '{n} Strom mehr als heute', einheit: 'Strom', menge: 10, monate: 14, jeVorhaben: 10, mindestens: 10, danach: 4 },
  brot: { amt: 'wirtschaft', titel: 'Volle Teller', text: '{n} Nahrung mehr im Lager als heute', einheit: 'Nahrung', menge: 50, monate: 14, jeVorhaben: 28, mindestens: 10, schwankt: 'die Ernte schwankt' },
  kohle: { amt: 'wirtschaft', titel: 'Warme Stuben', text: '{n} Kohle mehr im Lager als heute', einheit: 'Kohle', menge: 40, monate: 9, jeVorhaben: 40, nur: [3, 4, 5, 6] },
  steuernRunter: { amt: 'finanzen', bindet: true, titel: 'Runter mit den Steuern', text: 'Alle Steuersätze zusammen um {n} Punkte senken', einheit: 'Punkte', menge: 10, monate: 12, jeVorhaben: 5 },
  kasse: { amt: 'finanzen', bindet: true, titel: 'Leg etwas zurück', stimmung: 1, text: '{n} Geld mehr in der Kasse als heute', einheit: 'Geld', menge: 80, monate: 9, jeVorhaben: 30, schwankt: 'die Einnahmen schwanken' },
  ausfuhr: { amt: 'finanzen', titel: 'Verkauf ins Ausland', stimmung: 1, text: '{n} Geld mit Waren verdienen, die hier übrig sind', einheit: 'Geld', menge: 120, monate: 12, jeVorhaben: 40, schwankt: 'die Preise schwanken' },
  polster: { amt: 'finanzen', bindet: true, titel: 'Halt die Kasse sicher', stimmung: 1, text: 'An jedem Monatsende liegen mindestens {n} Geld in der Kasse', einheit: 'Geld', menge: 40, monate: 9, stichtag: true, jeVorhaben: 1 },
  gesetz: { amt: 'inneres', titel: 'Bring ein Gesetz durch', stimmung: 1, text: 'Ein neues Gesetz, das den Leuten gefällt', einheit: 'Gesetz', menge: 1, monate: 12, jeVorhaben: 1, danach: PARLAMENT.beratung + 1 },
  besuche: { amt: 'inneres', bindet: true, titel: 'Hör den Leuten zu', stimmung: 1, text: 'In {n} Bezirken auftreten', einheit: 'Bezirke', menge: 3, monate: 12, jeVorhaben: 1, sperre: 6 },
  keinStreik: { amt: 'inneres', bindet: true, titel: 'Kein Streik {im}', text: 'Bis zum Stichtag wird {im} nicht gestreikt', einheit: 'Monate', menge: 1, monate: 12, stichtag: true, jeVorhaben: 1, sperre: 3 },
  bezirk: { amt: 'inneres', bindet: true, titel: 'Gewinn sie zurück', text: '{n} Punkte mehr Zustimmung {im}', einheit: 'Punkte', menge: 5, monate: 12, jeVorhaben: 5, sperre: 3, schwankt: 'Stimmung hängt an vielem' },
} as const satisfies Record<string, Aufgabenwerte>;
export type Aufgabe = keyof typeof AUFGABEN;
export const AUFGABENLISTE = Object.keys(AUFGABEN) as Aufgabe[];
export const aufgabenwerte = (a: Aufgabe): Aufgabenwerte => AUFGABEN[a];
/** Mit welcher Aufgabe ein Minister dir das abnimmt, was dich Stimmen kostet */
export const AUFGABE_GEGEN: Partial<Record<Thema, Aufgabe>> = {
  hunger: 'brot', kaelte: 'kohle', wohnungsnot: 'wohnungen', enge: 'wohnungen', leute: 'wohnungen', wohnen: 'guteHaeuser', gueter: 'gueter', truemmer: 'raeumen', strom: 'strom', arbeitslos: 'arbeit', lohnsteuer: 'steuernRunter', gewinnsteuer: 'steuernRunter', brotpreis: 'steuernRunter',
};
/** Dasselbe in jeder Amtszeit. Nach dem ersten Wahlsieg zählt im Laden nicht mehr, was hergestellt wird, sondern was ankommt. */
export const aufgabeGegen = (t: Thema, spaeter: boolean): Aufgabe | undefined => spaeter && t === 'gueter' ? 'laeden' : AUFGABE_GEGEN[t];
/** Wer sich um dein Versprechen kümmert */
export const WORT_AMT: Record<Versprechen, Amt> = { wohnraum: 'wirtschaft', neubau: 'wirtschaft', truemmer: 'wirtschaft', arbeit: 'wirtschaft', gueter: 'wirtschaft', brot: 'wirtschaft', brotpreis: 'finanzen', keineSteuer: 'finanzen' };
/** Aufgaben mit einem Ort */
export const MIT_BEZIRK: readonly Aufgabe[] = ['keinStreik', 'bezirk'];
export const AUFGABENREGEL = {
  /** Geschafft hebt es die Stimmung im ganzen Land. Verfehlt kostet nichts. Aufgaben, die von allein schon Stimmung bringen oder nur Geld hüten, sind weniger wert. */
  stimmung: 2.5,
  sperre: 12,
  /** Angeboten wird, was bis zur Wahl noch so viel von seiner Frist hat. */
  mindestfrist: 0.4,
  /** Jedes zweite Vorhaben geht in die Aufgabe. Dringendes geht vor, aber nie so lange, dass sie mehr als `rueckstand` Vorhaben zurückliegt. Nur Hunger und Kälte warten nicht. */
  anteil: 2, rueckstand: 1,
  /** Nach dem ersten Wahlsieg hilft Geld: Liegt so viel in der Kasse, geht jedes Vorhaben in die Aufgabe. */
  volleKasse: { ab: 150 },
  /** Liegt so viel Stahl im Lager, fehlt für volle Läden eine Fabrik. Liegt so viel Erz da, fehlt ein Stahlwerk, sonst eine Erzmine. */
  kette: 6,
  /** Bis die neuen Fabriken laufen, liefert der Weltmarkt. Über die ganze Zeit gerechnet ist es eher die Hälfte, aber am Anfang fehlt das Geld dann für die Fabrik. */
  einkaufsanteil: 0.75,
  /** So viel länger dauert es, wenn ein anderer Minister dasselbe Geld braucht. */
  teilt: 1.5,
  /** `keinStreik` gibt es nur, wo es gärt oder die Arbeiter darunter liegen. */
  aergerUnter: 38,
  /** Teil der Frist: Bis dahin reicht es, bis dahin wird es knapp. */
  reicht: 0.8, knapp: 1.4,
  /** Solange gespart wird, bleibt etwa so viel Geld im Monat mehr übrig als zuletzt. Nur für die Schätzung */
  sparen: 25,
  /** Auf mindestens so viele Monate wird die Kasse verteilt, wenn es um dauerhaft niedrigere Steuern geht. */
  kassensturz: 6,
  /** Was gerade drückt, steht in der Auswahl vorn: eine Not, ein Engpass, und jeder Grund, der dich so viele Punkte Stimmung kostet. */
  drang: { not: 20, achtung: 6, ab: 1 },
  /** Ab so viel Geld in der Kasse sagt jemand, dass es dort niemandem hilft. */
  voll: 400,
  /** Im ersten halben Jahr laufen Werke und Einnahmen erst an. So voll sind die Läden dann mindestens gerechnet, und so viel bleibt im Monat mindestens übrig. */
  anlauf: { bis: 6, laden: 0.37, saldo: 30 },
};

/* ---------- Richtlinien ---------- */

export const RICHTLINIEN = {
  wohnraum: { amt: 'wirtschaft', name: 'Wohnraum hat Vorrang', text: 'Jedes zweite Vorhaben ist ein Wohnhaus, wenn eines gebraucht wird.' },
  kleinbau: { amt: 'wirtschaft', name: 'Nichts über 60 Geld ohne mich', text: 'Teurere Vorhaben kommen als Frage zu dir.' },
  steuernFest: { amt: 'finanzen', name: 'Steuern bleiben, wie sie sind', text: 'Kein Steuersatz ändert sich ohne dich.' },
  ruecklage: { amt: 'finanzen', name: 'Immer 100 Geld in der Kasse', text: 'Gilt für alle Ämter, außer es drängt.' },
  keinGesetz: { amt: 'inneres', name: 'Kein Gesetz ohne mich', text: 'Anträge kommen als Frage zu dir.' },
  ohnePolizei: { amt: 'inneres', name: 'Keine Polizei gegen die eigenen Leute', text: 'Antworten mit harter Hand fallen weg, solange es eine andere gibt.' },
} as const satisfies Record<string, { amt: Amt; name: string; text: string }>;
export type Richtlinie = keyof typeof RICHTLINIEN;
export const RICHTLINIENLISTE = Object.keys(RICHTLINIEN) as Richtlinie[];
export const RICHTLINIENREGEL = { hoechstens: 3, kleinAb: 60 };

/* ---------- Akten ---------- */

/** A: ernst oder für immer. B: Eine Figur will es von dir hören. C: Alltag */
export type Klasse = 'A' | 'B' | 'C';
export interface Aktenamt { amt: Amt; klasse: Klasse; /** Welcher Wert zu welcher Antwort passt */ haltung: readonly (Wert | null)[] }
const KUERZEL: Record<string, Wert | null> = { O: 'ordnung', F: 'freiheit', S: 'sparsamkeit', G: 'gleichheit', T: 'tradition', N: 'fortschritt', '-': null };
const haltung = (kuerzel: string): (Wert | null)[] => [...kuerzel].map(x => KUERZEL[x]);
const akte = (amt: Amt, klasse: Klasse, kuerzel: string): Aktenamt => ({ amt, klasse, haltung: haltung(kuerzel) });
/** Jede Akte aus `land` außer den Vereinen und den Schnapsideen. Je Antwort ein Buchstabe: Ordnung, Freiheit, Sparsamkeit, Gleichheit, Tradition, N wie neu für Fortschritt */
export const AKTENAMT: Partial<Record<Ereignisart, Aktenamt>> = {
  ernteausfall: akte('wirtschaft', 'A', 'FG-'), mitbestimmung: akte('wirtschaft', 'B', 'F-G'), autobahn: akte('wirtschaft', 'B', 'SN-'), stausee: akte('wirtschaft', 'B', 'T-N'),
  billigbutter: akte('wirtschaft', 'C', 'FTO'), winterkohle: akte('wirtschaft', 'C', 'GNO'), rheinbruecke: akte('wirtschaft', 'C', 'STN'), eisgang: akte('wirtschaft', 'C', 'S-N'), fabrikverlegung: akte('wirtschaft', 'C', 'F-G'),
  bauprogramm: akte('wirtschaft', 'C', 'FN-'), kartoffelkaefer: akte('wirtschaft', 'C', 'SNT'), stilleFelder: akte('wirtschaft', 'C', '---'), stromsperre: akte('wirtschaft', 'C', '---'), tueftler: akte('wirtschaft', 'C', 'SNN'),
  wiederaufbau: akte('finanzen', 'A', 'S-N'), lastenausgleich: akte('finanzen', 'A', '--G'), brotpreis: akte('finanzen', 'B', 'FGO'), vorkaufsrecht: akte('finanzen', 'C', 'GF-'), mieten: akte('finanzen', 'C', 'FGG'), messe: akte('finanzen', 'C', 'SNN'),
  vertriebene: akte('inneres', 'A', 'O-G'), baracken: akte('inneres', 'A', 'SGN'), schlagwetter: akte('inneres', 'A', 'SGN'), hochwasser: akte('inneres', 'A', '--G'), ruhrlohn: akte('inneres', 'A', 'OG-'),
  reportage: akte('inneres', 'B', '-FO'), enthuellung: akte('inneres', 'B', '-FO'),
  dienstNachVorschrift: akte('inneres', 'C', 'OGF'), schwarzmarkt: akte('inneres', 'C', 'FOG'), fussball: akte('inneres', 'C', 'SG-'), gelberNebel: akte('inneres', 'C', 'NG-'),
  zuzug: akte('wirtschaft', 'A', 'SF-'), aufschwung: akte('finanzen', 'A', 'GF-'), armee: akte('inneres', 'A', '----'),
};
/** Welcher Wert zu welcher Stufe eines Gesetzes passt. Zählt für die Treue, wenn du es selbst einbringst und es durchkommt. */
export const GESETZHALTUNG: Record<Gesetz, readonly (Wert | null)[]> = {
  wohnungsbau: haltung('FGG'), mitbestimmung: haltung('FGG'), arbeitszeit: haltung('O-G'), rente: haltung('SG'), schule: haltung('SN'), hoefe: haltung('ST'), auflagen: haltung('FO'), presse: haltung('FO'),
};
const VEREIN = akte('inneres', 'C', '---');
/** null: Diese Akte gehört immer dir. Eine Schnapsidee hast du dir selbst eingebrockt. */
export const aktenamt = (art: Ereignisart): Aktenamt | null => AKTENAMT[art] ?? (ideeZu(art) ? null : VEREIN);
export const AKTENREGEL = {
  fenster: 30,
  /** Ernstes wartet lieber, als dass es untergeht, aber höchstens so viele Monate. */
  verschieben: 3,
};
/** Wie ein Minister eine Antwort bewertet, zusätzlich zu ANTWORTWERT. Fehlt ein Können in `haltung`, gilt der letzte Wert. */
export const BLICK = {
  /** Sparsamkeit nimmt Geld so viel wichtiger, das eigene Lager zählt so viel mehr. */
  geld: 1.6, lager: 1.2,
  /** So viele Punkte bringt eine Antwort, die zu den eigenen Werten passt. Wer mehr kann, rechnet und folgt weniger dem Bauch. */
  haltung: { 1: 10, 2: 10, 3: 8, 4: 5, 5: 2 } as Record<number, number>,
  /** Ab diesem Können zählen Raten und Dauer, ab diesem Nachspiele */
  dauerAb: 3, nachspielAb: 4, nachspiel: 5,
  /** Mehr gibt jemand mit einem Igel in der Tasche nie aus. */
  igel: 40,
};

/* ---------- Sitzung ---------- */

/** Alt oder neu, einmal für alle Städte. `selbst`: Jede Stadt bleibt eine eigene Frage. */
export const STILFRAGE = {
  titel: 'Wie bauen wir die Städte wieder auf?', text: 'Die erste Innenstadt ist frei von Trümmern, und die anderen folgen. Sag einmal, wie es aussehen soll, dann kümmere ich mich um den Rest.', kurz: 'Die erste Innenstadt ist frei. Alt gibt mehr Heimat, neu gibt mehr Wohnraum. Wie sollen sie aussehen?', /** Vorher fragt niemand. Es gibt am Anfang genug zu lernen. */ ab: 3,
  wahlen: [
    { stil: 'alt', name: 'Überall alt', text: 'Giebel, Gassen, Marktplatz. Weniger Platz, mehr Heimat.' }, { stil: 'neu', name: 'Überall neu', text: 'Breite Straßen, viel Licht, viel Wohnraum.' },
    { stil: 'frei', name: 'Mach, wie du meinst', text: 'Dann entscheidet mein Geschmack: überall {stil}.' }, { stil: 'selbst', name: 'Frag mich bei jeder Stadt', text: 'Dann liegt jede Stadt einzeln bei dir.' },
  ],
} as const;

/** Der Lohnstreit kommt mit mindestens zwei Ministern von selbst, sobald `ab` erreicht ist, und spätestens in Monat `spaetestens`. Ab `vorlauf` Monaten davor bleibt der Platz frei. Nach dem ersten Wahlsieg tagt ihr stattdessen über `aufschwung`. */
export const SITZUNG = { art: 'ruhrlohn', stuehle: 2, ab: 10, spaetestens: 16, vorlauf: 2, gefolgt: 3, niederlagen: 3 } as const;
/** Erste und zweite Wahl zu `ruhrlohn`: 0 hart bleiben, 1 Lohn erhöhen, 2 Kohle obendrauf. Ist die erste vergeben, vertritt jemand die zweite. Es spricht zuerst Inneres, dann Finanzen, dann Wirtschaft. */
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
/** Dasselbe zu `aufschwung`: 0 Löhne, 1 Steuerzahler, 2 Straße und Schiene */
export const KUCHENHALTUNG = {
  vahrenkamp: [[2, 'Straßen. Da sieht man hinterher wenigstens, wo das Geld liegt.'], [0, 'Dann die Löhne. Satte Maurer mauern gerader.']],
  brosig: [[0, 'Die haben das hier aufgebaut. Das erste Stück geht an sie.'], [2, 'Dann Schienen. Da fahren auch alle mit.']],
  rieblinger: [[1, 'Lass es den Leuten. Die wissen selbst, was sie brauchen.'], [2, 'Straßen meinetwegen. Auf denen fährt der Markt.']],
  oelkers: [[1, 'Weniger Steuern. Das ist der einzige Kuchen, der nicht krümelt.'], [2, 'Eine Brücke hält achtzig Jahre. Eine Lohnrunde hält bis Dezember.']],
  klinkhammer: [[2, 'Eine Straße bringt jedes Jahr etwas ein. Ich habe es ausgerechnet.'], [1, 'Dann an die Steuerzahler. Das lässt sich wenigstens verbuchen.']],
  huesgen: [[0, 'Erst die, die am wenigsten haben. Das sind nicht wir.'], [1, 'Dann ein Stück für jeden. Auch für die, die keiner gefragt hat.']],
  reuschling: [[1, 'Es war ihr Geld. Zurückgeben ist kein Geschenk.'], [0, 'Dann die Löhne. Wer gut verdient, schläft ruhiger.']],
  luettjohann: [[2, 'Gleise. Dann kommt man auch mal weg.'], [0, 'Löhne. Satte Leute sind leise.']],
  wershoven: [[0, 'Wer gute Laune will, gibt eine Runde aus. Löhne.'], [2, 'Dann die Straße. Sonst findet keiner zu uns.']],
} as const satisfies Record<MinisterNr, readonly [readonly [0 | 1 | 2, string], readonly [0 | 1 | 2, string]]>;

/* ---------- Treue ---------- */

/** Warum sich die Treue ändert. Andere Gründe gibt es nicht. {was} ist Aufgabe, Akte oder Gesetz, {wert} der Wert, um den es ging. */
export const TREUEGRUENDE = {
  geschafft: { wert: 6, text: 'Geschafft: {was}' },
  nachWerten: { wert: 4, text: '{was} passt zu {wert}' },
  gefolgt: { wert: 3, text: 'Du bist dem Rat in der Sitzung gefolgt' },
  gegenWerte: { wert: -6, text: '{was} passt nicht zu {wert}' },
  uebergangen: { wert: -4, text: 'Schon wieder umgeworfen, was entschieden war' },
  geldFehlt: { wert: -5, text: 'Drei Monate lang kein Geld für die Arbeit' },
  umfrage: { wert: -2, text: 'Deine Zustimmung liegt unter 35 %' },
  stillstand: { wert: -4, text: '{n} Monate ohne Aufgabe' },
  niederlage: { wert: -4, text: 'Dreimal hintereinander in der Sitzung verloren' },
  bedingung: { wert: -15, text: 'Versprochen und gebrochen: {was}' },
  jagdfreund: { wert: -10, text: 'Der alte Jagdfreund tritt gegen dich an' },
  einweihung: { wert: 5, text: 'Durfte das Band durchschneiden: {was}' },
} as const satisfies Record<string, { wert: number; text: string }>;
export type Treuegrund = keyof typeof TREUEGRUENDE;
export const TREUE = {
  gruende: 6,
  /** Darunter gehen Vorhaben ans eigene Lager, darunter steht Vertrauliches in der Zeitung, darunter wirft jemand hin. */
  widerspruch: 50, interna: 35, ruecktritt: 20,
  /** Interna höchstens alle so viele Monate, für `plaudertasche` schon ab `widerspruch` */
  internaAlle: 6,
  /** Ab diesem Ehrgeiz drückt Stillstand. Je Stufe über 3 wiegt jeder Verlust so viel schwerer. */
  ehrgeizAb: 4, nachtragend: 0.1, stillstand: 6,
  /** So oft in zwölf Monaten darfst du etwas umwerfen, bevor es Treue kostet, und so lange gehört ihnen, was sie entschieden haben. */
  umwerfen: 3, gehoert: 6, umfrageUnter: 35, geldMonate: 3,
  /** Vorher tritt niemand zurück. Wer früher geht als nach `kurz` Monaten, dessen Entlassung kostet doppelt. */
  fruehestens: 3, kurz: 6,
  /** Nach so vielen Monaten kommt das Geheimnis heraus, und bei jedem weiteren Amt so viel später, damit in keinem Lagebericht drei auf einmal stehen. */
  geheimnis: 6, geheimnisAbstand: 3,
  stimmung: { interna: -2, ruecktritt: -3, entlassung: -1, entlassungKurz: -2, /** Wer ehrgeizig ist und gehen muss, redet woanders weiter. */ gegenseite: -1, /** Was der Schwager bei den Arbeitern kostet */ schwager: -3 },
  /** Je Monat so viel, aber nur, wenn mehr als `ab` in der Kasse liegt. Fällt sie unter `unter`, kommt alles zurück. */
  notgroschen: { monat: 2, hoechstens: 40, ab: 60, unter: 15 },
};

/* ---------- Lagebericht ---------- */

/** Alle drei Monate je Minister eine Zeile. Die Zahlen sind Gewichte: Das Schwerste steht zuerst. */
export const BERICHT = {
  alle: 3, buch: 40,
  /** Dieselbe Warnung eines Ministers kommt erst nach so vielen Monaten wieder. */
  warnung: 6,
  /** Nach dem ersten Wahlsieg wird es ruhiger, außer bei „Viel“. */
  spaeter: { alle: 6, warnung: 12 },
  gewicht: { sechste: 110, not: 100, achtung: 80, gaert: 90, aufgabe: 85, treue: 80, knapp: 70, akte: 65, geheimnis: 88, alltag: 45, voll: 42, ohneAuftrag: 40, vorhaben: 30 },
  ohneAuftrag: 6,
};
