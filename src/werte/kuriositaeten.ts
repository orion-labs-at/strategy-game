import type { GebaeudeTyp } from './gebaeude';
import { GELAENDE } from './karte';
import type { Vereinsart } from './scherz';

/* Easter Eggs, Fundstücke und Spuren. Hier steht, was es gibt, wann es gilt und was es sagt. Sie ändern nie den Spielstand, die Regeln oder die Balance.
   Ein neues Ei ist ein Eintrag hier. Antwortet ein Haus, kommt eine Zeile in `HAEUSER` in kuriosesicht.ts dazu.
   Echte Personen, Firmen und Filmtitel stehen weder im Spiel noch im Album. */

/** Wo ein Text steht: am Mauszeiger über einem Feld, in der Auskunft eines Hauses, auf einem Blatt im Büro oder als Ausschnitt unter „Vermischtes“ */
export type Kuriosort = 'karte' | 'haus' | 'haushalt' | 'gesetze' | 'vermischtes';
/** Text nach so vielen Klicks. Dazwischen kommt nur die Zahl, der letzte zählt als Fund und bleibt stehen. */
export type Klickfolge = Readonly<Record<number, string>>;

export interface Kurioszeile {
  wo: Kuriosort;
  text: string | Klickfolge;
  /** Partiemonate, Januar 1950 = 0, beide eingeschlossen. Ohne Angabe gilt es immer. */
  von?: number; bis?: number;
  /** Nur in diesen Kalendermonaten, Januar = 0 */
  monate?: readonly number[];
  /** Was ein Klick bringt, wenn die Folge schon einmal bis zum Ende ging */
  danach?: string;
  /** So oft muss dasselbe Haus ausgewählt sein */
  nach?: number;
  /** Neben dem Haus steht etwas auf der Karte. Dann antwortet es auf jeden Klick, nicht nur auf den ersten. */
  steht?: true;
  /** Verschwindet auch bei offenem Blatt, sobald es nicht mehr stimmt */
  solange?: true;
}

export interface Kurioswerte {
  titel: string;
  /** `satire` sind Fundstücke und Spuren auf der Karte. Nur sie blendet der Schalter „Satire“ aus, und nur sie schweigen in der Not. */
  art: 'geschichte' | 'film' | 'satire';
  /** Eine Spur: Sie steht da, sobald der große Tag dieses Vereins vorbei ist, und bleibt. */
  verein?: Vereinsart;
  /** Stempel im Album. Auch ein Film kann einen wahren Kern haben. */
  wahr: boolean;
  /** Der Browser merkt sich je Text, ob er schon gefunden ist. Also nie umstellen, nur anhängen. */
  texte: readonly Kurioszeile[];
  /** Das nächste freie Feld bei einem Ort oder beim ältesten fertigen Gebäude dieses Typs, höchstens `weit` Felder entfernt */
  ort?: { bei: readonly [number, number] | GebaeudeTyp; gelaende?: readonly number[]; weit: number };
  /** Der wahre Kern oder der Wink, höchstens zwei Sätze */
  album: string;
}

const { gras, wald, gebirge } = GELAENDE, HERBST = [8, 9];

export const KURIOSITAETEN = {
  // bielefeld.jetzt, Pressemeldung zum Ende der „Bielefeldmillion“
  nichts: {
    titel: 'Hier ist nichts', art: 'geschichte', wahr: true, ort: { bei: [23, 23], gelaende: [wald], weit: 6 },
    texte: [{ wo: 'karte', text: { 1: 'Hier ist nichts.', 2: 'Wirklich nichts.', 3: 'Bitte weitergehen.' } }],
    album: 'Die Stadt gibt es, den Scherz vom Gegenteil seit 1994. 2019 bot sie eine Million Euro für den Beweis, dass es sie nicht gibt, und behielt das Geld.',
  },
  // Das Feld liegt im Ausland an der Kante des Kartenbretts. Kommt einmal eine Weltkarte, führt die Tür dorthin oder verschwindet.
  tuer: {
    titel: 'Tür am Ende der Karte', art: 'film', wahr: false, ort: { bei: [0, 30], weit: 0 },
    texte: [{ wo: 'karte', text: 'Tür am Ende der Karte. Bitte leise schließen, dahinter wird noch gebaut.' }],
    album: 'Im Kino hat so eine Tür einmal jemand gefunden, dessen ganze Welt eine Kulisse war.',
  },
  // bundesregierung.de, Bulletin „Das Deutschlandlied, eine Dokumentation“. Die Szene mit den Soldaten geht auf eine Erzählung von 1950 zurück, deshalb „sollen“.
  hymne: {
    titel: 'Vorläufige Hymne', art: 'geschichte', wahr: true,
    texte: [
      { wo: 'haus', bis: 11, text: 'Eine Hymne gibt es noch nicht. Die Kapelle spielt vorläufig ein Karnevalslied. Drei Offiziere sind schon aufgestanden.' },
      { wo: 'haus', von: 12, bis: 27, text: 'Es gibt einen Vorschlag für eine neue Hymne. Das Land hat höflich geschwiegen.' },
      { wo: 'haus', von: 28, bis: 39, text: 'Es gibt jetzt eine Hymne. Das Karnevalslied bleibt trotzdem in der Mappe.' },
    ],
    album: 'Bis Mai 1952 hatte die Bundesrepublik keine Hymne. Bei einer Siegerehrung in Köln spielte man 1949 ein Karnevalslied, und Soldaten sollen aufgestanden sein und salutiert haben.',
  },
  // nuernberg.de, Nürnberg heute, Heft 117, zur Spielwarenmesse
  bahn: {
    titel: 'Pünktliche Bahn', art: 'geschichte', wahr: true,
    texte: [{ wo: 'haus', steht: true, von: 2, bis: 4, text: 'Um das Rathaus fährt eine Eisenbahn, so groß wie ein Schuhkarton. Sie ist pünktlich. Die große Bahn hat jemanden geschickt, der mitschreibt.' }],
    album: 'Im März 1950 öffnete in Nürnberg die erste Spielwarenmesse, mit 351 Ausstellern. Es gibt sie bis heute.',
  },
  // hoaxes.org, „A Martian in the USA“
  marsmensch: {
    titel: 'Post vom Finanzamt', art: 'geschichte', wahr: true,
    texte: [
      { wo: 'vermischtes', von: 3, bis: 8, text: 'Marsmensch in Wiesbaden gelandet. Das Finanzamt hat ihm schon geschrieben.' },
      { wo: 'vermischtes', von: 4, bis: 8, text: 'Berichtigung: Der Marsmensch war ein Aprilscherz. Der Steuerbescheid bleibt gültig.' },
    ],
    album: 'Am 1. April 1950 druckte eine Wiesbadener Zeitung das Foto eines Marsmenschen und gab zwei Tage später den Scherz zu. Ein Ausschnitt landete trotzdem in den Akten des FBI.',
  },
  // zdfheute.de, Panorama, zum Elefanten in der Wuppertaler Schwebebahn
  elefant: {
    titel: 'Ausstieg in Fahrtrichtung links', art: 'geschichte', wahr: true, ort: { bei: [17, 28], gelaende: [gras, wald], weit: 5 },
    texte: [{ wo: 'karte', von: 6, bis: 9, text: 'Ein Elefant ist aus der Bahn gestiegen. Nicht am Bahnhof. Er hat einen Kratzer am Hintern und will nicht zurück.' }],
    album: 'Im Juli 1950 sprang in Wuppertal ein junger Zirkuselefant aus der fahrenden Schwebebahn in den Fluss und kam mit einer Schramme davon. Strafe zahlten zwei Herren, nicht der Elefant, und das berühmte Foto ist eine Montage.',
  },
  // oktoberfest.de, Eröffnung und Anstich
  fass: {
    titel: 'Siebzehn Schläge', art: 'geschichte', wahr: true, ort: { bei: [37, 51], gelaende: [gras], weit: 3 },
    texte: [{ wo: 'karte', von: 8, monate: HERBST, text: { 1: 'Noch nicht.', 9: 'Das Fass wehrt sich.', 16: 'Jemand fragt nach einem Fachmann.', 17: 'Es läuft. Das Volk hat mitgezählt.' }, danach: 'Ein Schlag. Inzwischen hat jemand geübt.' }],
    album: 'Im September 1950 stach in München zum ersten Mal ein Oberbürgermeister offiziell das erste Fass an. Er brauchte 17 Schläge.',
  },
  // berlin.de, Bezirksamt Treptow-Köpenick, Hauptmanngeschichte
  quittung: {
    titel: 'Quittung liegt bei', art: 'geschichte', wahr: true,
    texte: [{ wo: 'haushalt', monate: [9], text: 'Hinten im Kassenbuch klemmt eine Quittung von 1906. Ein Hauptmann hat die Stadtkasse mitgenommen. Er war keiner. Ordentlich quittiert hat er trotzdem.' }],
    album: 'Am 16. Oktober 1906 ließ sich in Köpenick ein Schuster in Hauptmannsuniform die Stadtkasse geben. Er unterschrieb dafür sogar eine Quittung, mit falschem Namen.',
  },
  fenster: {
    titel: 'Der Herr am Fenster', art: 'film', wahr: false,
    texte: [{ wo: 'haus', nach: 6, text: 'Der Herr am Fenster hat ein Gipsbein und viel Zeit. Er notiert, wie oft du hier hineinschaust. Bisher sechsmal.' }],
    album: 'Im Kino hat ein Herr mit Gipsbein einmal mehr gesehen, als ihm lieb war.',
  },
  // filmportal.de, Eintrag zum Heimatfilm von 1951
  heide: {
    titel: 'Die Heide ist echt', art: 'film', wahr: true, ort: { bei: [28, 16], gelaende: [gras, wald], weit: 5 },
    texte: [
      { wo: 'karte', von: 19, bis: 21, text: 'Hier wird ein Heimatfilm gedreht. Die Heide ist echt, das Kraut im Vordergrund kommt aus der Requisite.' },
      { wo: 'vermischtes', von: 22, bis: 27, text: 'Premiere des Heidefilms in Hannover. Draußen grau, drinnen grün, Karten seit Tagen weg.' },
    ],
    album: 'Im Spätsommer 1951 wurde in der Lüneburger Heide wirklich so ein Film gedreht und im November in Hannover zum ersten Mal gezeigt. Er wurde der größte Kinoerfolg der Saison.',
  },
  // Kunstchronik, journals.ub.uni-heidelberg.de, Artikel 66915. Für die Selbstanzeige gibt es Mai und Oktober 1952, Monat 33 passt zu beidem.
  wandbilder: {
    titel: 'Wie frisch gemalt', art: 'geschichte', wahr: true,
    texte: [
      { wo: 'vermischtes', von: 20, bis: 25, text: 'Lübeck feiert 700 Jahre alte Wandbilder. Sie sehen aus wie frisch gemalt.' },
      { wo: 'vermischtes', von: 33, bis: 38, text: 'Der Maler hat sich selbst angezeigt. Sie waren frisch gemalt. Die Briefmarken sind schon verklebt.' },
    ],
    album: '1951 feierte Lübeck 700 Jahre alte Wandbilder in der Marienkirche, sogar mit Briefmarken. 1952 zeigte sich der Maler selbst an: Etliche Figuren waren von ihm.',
  },
  // bundestag.de, Textarchiv zum 15. September 1949. Wer es war, sagt das Album nicht.
  stimme: {
    titel: 'Die eigene Stimme', art: 'geschichte', wahr: true,
    texte: [{ wo: 'gesetze', solange: true, text: 'Es reicht, aber nur knapp. Eine der Stimmen ist deine eigene.' }],
    album: 'Im September 1949 brauchte ein Kandidat für das Kanzleramt 202 Stimmen und bekam genau 202. Seine eigene war natürlich dabei, sagte er später.',
  },
  // Ohne Beleg, deshalb behauptet das Album nichts über den Dreh.
  schiff: {
    titel: 'Schiff auf dem Berg', art: 'film', wahr: false, ort: { bei: 'flusskraftwerk', gelaende: [gebirge], weit: 8 },
    texte: [{ wo: 'karte', text: 'Der Schiffer wollte am Kraftwerk vorbei. Er ist jetzt oben. Für die Einweihung hat er einen Tenor bestellt.' }],
    album: 'Im Kino hat einmal jemand ein ganzes Schiff über einen Berg ziehen lassen, damit ein Tenor singen kann.',
  },
  grossmutter: {
    titel: 'Hier ist noch 1950', art: 'film', wahr: false,
    texte: [{ wo: 'haus', von: 36, text: 'Die Großmutter war lange krank und soll sich nicht aufregen. Für sie ist immer noch Januar 1950. Der Enkel druckt ihr jeden Morgen die passende Zeitung.' }],
    album: 'Im Kino hat ein Sohn einmal für seine Mutter ein ganzes Land weiterlaufen lassen.',
  },
  /* ---------- Spuren der Vereine: Sie stehen zuerst, damit kein Fundstück sie verdrängt. `bei` ist die Stadt des Wortführers. ---------- */
  kreisverkehr: {
    titel: 'Kreisverkehr ohne Ausfahrt', art: 'satire', wahr: false, verein: 'kreisdenker', ort: { bei: [17, 27], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Kreisverkehr ohne Ausfahrt. Um vier Uhr bekommt der Verkehrsminister Kaffee gereicht, im Vorbeifahren.' }],
    album: 'Eine Ausfahrt ist beantragt. Der Antrag kreist noch.',
  },
  richtigerrhein: {
    titel: 'Rhein (richtig)', art: 'satire', wahr: false, verein: 'geradelinie', ort: { bei: [15, 30], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Rhein (richtig). Länge hundert Meter, Richtung einwandfrei.' }],
    album: 'Das erste Schiff kam auf einem Lastwagen und fuhr auch so wieder ab. Unterwegs war es deutlich schneller.',
  },
  firmentuer: {
    titel: 'Vierzig Firmen', art: 'satire', wahr: false, verein: 'millionaere', ort: { bei: [37, 51], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Vierzig Firmenschilder, ein Briefkasten.' }],
    album: 'Der Postbote klingelt bei allen vierzig. Es öffnet jedes Mal Piepenbrink.',
  },
  kruemelhaus: {
    titel: 'Haus der Krümelkommission', art: 'satire', wahr: false, verein: 'gleicheteile', ort: { bei: [25, 15], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Haus der Krümelkommission. Es riecht nach Kaffee und Gerechtigkeit.' }],
    album: 'Gesucht werden zwölf Stühle, die gleich hoch sind. Bis dahin tagt man im Stehen.',
  },
  hutdenkmal: {
    titel: 'Denkmal mit Hut', art: 'satire', wahr: false, verein: 'apothekerin', ort: { bei: [25, 46], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Denkmal für einen Mann, den es nie gab. Jemand stellt ihm jeden Abend Suppe hin.' }],
    album: 'Morgens ist der Teller leer. Ein Dackel streitet alles ab.',
  },
  nachtamt: {
    titel: 'Licht im Freiwilligen Amt', art: 'satire', wahr: false, verein: 'freiesamt', ort: { bei: [29, 20], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Es ist jetzt höher als dein Regierungssitz. Nachts brennt dort Licht. Bei dir nicht.' }],
    album: 'Die Baugenehmigung hat sich das Amt selbst erteilt. Es musste acht Minuten warten und hat sich beschwert.',
  },
  brottankstelle: {
    titel: 'Einmal volltanken', art: 'satire', wahr: false, verein: 'autoclub', ort: { bei: [35, 42], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Normal mit Käse, Super mit Schinken.' }],
    album: 'Der Club hat an alles gedacht, nur nicht an Benzin. Beschwert hat sich noch kein Fußgänger.',
  },
  woandersschild: {
    titel: 'Woanders', art: 'satire', wahr: false, verein: 'woanders', ort: { bei: [24, 36], gelaende: [gras], weit: 7 },
    texte: [{ wo: 'karte', text: 'Woanders. Partnergemeinde: Hier nicht.' }],
    album: 'Die Urkunde hängt in beiden Rathäusern. Jedes sagt, sie hänge im anderen.',
  },

  /* ---------- Fundstücke: höchstens `KURIOSREGEL.fundstuecke` zugleich, wer weiter oben steht, geht vor. Was nicht nur am Monat hängt, steht in `WANN` in kuriosesicht.ts. ---------- */
  // Beim Klick steht hier die Anzeige des Monats. Der Text unten gilt fürs Album und wenn es keine gibt.
  litfass: {
    titel: 'Litfaßsäule', art: 'satire', wahr: false, ort: { bei: [18, 32], gelaende: [gras], weit: 5 },
    texte: [{ wo: 'karte', text: 'Hier klebt immer das Neueste. Darunter klebt das, was vorher das Neueste war.' }],
    album: 'Innen ist die Säule hohl. Außen manchmal auch.',
  },
  denkmal: {
    titel: 'Das bist du', art: 'satire', wahr: false, ort: { bei: [16, 35], gelaende: [gras], weit: 5 },
    texte: [{ wo: 'karte', text: 'Das bist du. Die Tauben kennen dich schon.' }],
    album: 'Der Arm zeigt nach vorn. Wohin genau, wollte niemand festlegen.',
  },
  sockel: {
    titel: 'Sockel, noch frei', art: 'satire', wahr: false, ort: { bei: [16, 35], gelaende: [gras], weit: 5 },
    texte: [{ wo: 'karte', text: 'Für wen das Denkmal ist, entscheidet die Wahl. Der Sockel ist schon bezahlt.' }],
    album: 'Der Bildhauer hat zwei Köpfe fertig. Den Körper macht er nur einmal, er kennt den Haushalt.',
  },
  kuhtermin: {
    titel: 'Kuh mit Termin', art: 'satire', wahr: false, ort: { bei: [18, 34], gelaende: [gras], weit: 4 },
    texte: [{ wo: 'karte', text: 'Sie hat einen Termin. Du nicht.' }],
    album: 'Sie kam nach acht Minuten wieder heraus. Das Protokoll hatte sie schon gegessen.',
  },
  wegweiser: {
    titel: 'Hier entlang', art: 'satire', wahr: false, ort: { bei: [20, 27], gelaende: [gras], weit: 6 },
    texte: [{ wo: 'karte', text: 'Die Kreisdenker legen hier Blumen ab.' }],
    album: 'Zwei Wanderer folgen ihm seit April. Sie kommen gut voran.',
  },
  waschmaschine: {
    titel: 'Modell 1', art: 'satire', wahr: false, ort: { bei: [29, 49], gelaende: [gras], weit: 6 },
    texte: [{ wo: 'karte', text: 'Modell 1. Zuletzt in Ulm gesehen, Richtung Süden.' }],
    album: 'Modell 2 ist am Boden festgeschraubt. Seitdem wandert der Schuppen.',
  },
  raststaette: {
    titel: 'Rast am Acker', art: 'satire', wahr: false, ort: { bei: [27, 30], gelaende: [gras], weit: 6 },
    texte: [{ wo: 'karte', text: 'Immer voll. Es kommt ja keiner weiter.' }],
    album: 'Die Speisekarte hat eine Seite. Umgeblättert wird, wenn die Straße weitergeht.',
  },
  spaten: {
    titel: 'Der erste Spatenstich', art: 'satire', wahr: false, ort: { bei: [30, 12], gelaende: [gras], weit: 6 },
    texte: [{ wo: 'karte', von: 4, text: 'Der erste Spatenstich. Der Spaten wartet auf den zweiten.' }],
    album: 'Zur Feier kamen zwölf Redner und eine Kapelle. Wer graben sollte, stand nicht im Programm.',
  },
  waldzwerg: {
    titel: 'Der Eigentümer', art: 'satire', wahr: false, ort: { bei: [22, 40], gelaende: [wald], weit: 9 },
    texte: [{ wo: 'karte', text: 'Er war schon vor dir da.' }],
    album: 'Laut Grundbuch gehört ihm der Wald. Die Regierung wohnt zur Miete.',
  },
} as const satisfies Record<string, Kurioswerte>;
export type Kuriosum = keyof typeof KURIOSITAETEN;
export const KURIOSLISTE = Object.keys(KURIOSITAETEN) as Kuriosum[];
export const kurioswerte = (x: Kuriosum): Kurioswerte => KURIOSITAETEN[x];
/** Der ganze Text am Stück, fürs Album */
export const ganzerText = ({ text }: Kurioszeile): string => typeof text === 'string' ? text : Object.values(text).join(' ');

export const KURIOSREGEL = {
  /** So viele Stimmen über dem Nötigen gelten noch als knapp */
  knapp: 1,
  /** So viele bessere Wohnhäuser müssen stehen, bevor eine Notwohnung in der Zeit stehen bleibt */
  bessereHaeuser: 10,
  /** So viele Fundstücke stehen höchstens zugleich auf der Karte. Spuren zählen nicht mit, davon gibt es je Wahlperiode höchstens eine. */
  fundstuecke: 5,
  /** So viele Monate vor der Wahl steht der Sockel in Bonn */
  sockel: 6,
};
export const KURIOSTEXTE = {
  /** Nur beim allerersten Fund */
  erster: 'Liegt jetzt im Büro unter Presse, bei den Kuriositäten.',
  mehr: 'Das war noch nicht alles.',
  fertig: 'Mehr ist hier nicht. Ehrenwort.',
};
