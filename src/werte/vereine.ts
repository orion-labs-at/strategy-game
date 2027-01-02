import type { Lagewert } from './ereignisse';
import type { Vereinsart } from './scherz';
import type { WESTDEUTSCHLAND_1950 } from './szenarien';

/*
 * Acht erfundene Vereine in vier Feindpaaren. Sie wachsen aus der Lage im Land, schreiben je einen Brief und kommen, wenn sie groß genug sind, mit einer Akte.
 * Die Briefe stehen in leserbriefe.ts, die Akten in ereignisse.ts, beide mit dem Feld `verein`. Das Wachsen steht in logik/vereine.ts.
 */

export interface Wortfuehrer { name: string; beruf: string; /** Hier wurde der Verein gegründet, und hier spielt sein Höhepunkt. */ stadt: keyof typeof WESTDEUTSCHLAND_1950.staedte }
export const WORTFUEHRER: Record<Vereinsart, Wortfuehrer> = {
  kreisdenker: { name: 'Balthasar Rundel', beruf: 'Karussellbesitzer im Ruhestand', stadt: 'Essen' },
  geradelinie: { name: 'Winrich Kanthaus', beruf: 'Oberbaurat', stadt: 'Köln' },
  millionaere: { name: 'Kunibert Halbedel', beruf: 'Vertreter für Zigarrenkisten', stadt: 'München' },
  gleicheteile: { name: 'Wiltrud Teilmann', beruf: 'Kantinenwirtin', stadt: 'Bremen' },
  apothekerin: { name: 'Magda Lauscher', beruf: 'Telefonistin', stadt: 'Stuttgart' },
  freiesamt: { name: 'Ottilie Siegelhuber', beruf: 'Amtsvorsteherin', stadt: 'Hannover' },
  autoclub: { name: 'Lothar Speiche', beruf: 'Generalvertreter für Zubehör', stadt: 'Nürnberg' },
  woanders: { name: 'Dr. Dankwart Hagebusch', beruf: 'Notar mit Aussicht', stadt: 'Frankfurt' },
};

export interface Vereinswerte {
  /** So steht er im Register */
  name: string;
  /** Am Satzanfang und hinter „gegen“ */
  wer: string; wen: string;
  /** Es sind mehrere: „füllen“ statt „füllt“ */
  mehrere?: true;
  /** Ein Satz über den Wortführer, steht über seinem Brief */
  spruch?: string;
  /** Meldung am Tag der Gründung */
  gruendung: string;
  /** Kleiner Zusatz im Register */
  zusatz?: string;
  /** Was ihm Zulauf bringt, das Erste zählt mehr */
  stark: Lagewert; schwach: Lagewert;
  /** Was beide zusammen in einer gewöhnlichen Partie ergeben, gemessen von Monat 7 bis 22. So wächst jeder Verein etwa gleich schnell, und die Lage entscheidet. */
  ueblich: number;
}

export const VEREINE: Record<Vereinsart, Vereinswerte> = {
  kreisdenker: {
    name: 'Die Kreisdenker', wer: 'Die Kreisdenker', wen: 'die Kreisdenker', mehrere: true, stark: 'aerger', schwach: 'truemmer', ueblich: 1.5,
    spruch: 'Er stellt nur Fragen. Genauer gesagt eine.', gruendung: 'In Essen gibt es jetzt die Kreisdenker. Sie denken im Kreis. Vorteil: Man verläuft sich nie.',
  },
  geradelinie: {
    name: 'Bund für die gerade Linie', wer: 'Der Bund für die gerade Linie', wen: 'den Bund für die gerade Linie', stark: 'truemmer', schwach: 'aufbau', ueblich: 3.3,
    spruch: 'Er trägt sein Lineal unter der Weste und geht deshalb sehr aufrecht.', gruendung: 'In Köln gibt es jetzt den Bund für die gerade Linie. Für ihn ist eine Kurve nur eine Straße ohne Rückgrat.',
  },
  millionaere: {
    name: 'Bund der künftigen Millionäre', wer: 'Der Bund der künftigen Millionäre', wen: 'den Bund der künftigen Millionäre', stark: 'zuversicht', schwach: 'werke', ueblich: 3.1,
    spruch: 'Die Zigarren kommen später. Den Saal bezahlt Zechendirektor Haldenbrock. Er ist schon Millionär und nur aus Mitgefühl dabei.',
    gruendung: 'In München gibt es jetzt den Bund der künftigen Millionäre. Keiner von ihnen ist Millionär. Gegen die Millionärssteuer kämpfen sie schon mal vor.',
  },
  gleicheteile: {
    name: 'Komitee Gleiche Teile', wer: 'Das Komitee Gleiche Teile', wen: 'das Komitee Gleiche Teile', stark: 'ladenLeer', schwach: 'aergerArbeiter', ueblich: 1.8,
    spruch: 'Sie schneidet den Kuchen mit dem Winkelmesser.', gruendung: 'In Bremen gibt es jetzt das Komitee Gleiche Teile. Es teilt alles durch alle, auch das, was danach nicht mehr geht.',
    zusatz: 'Der Vorsitz wechselt alle zehn Minuten, damit jeder mal drankommt.',
  },
  apothekerin: {
    name: 'Die Freunde der Apothekerin', wer: 'Die Freunde der Apothekerin', wen: 'die Freunde der Apothekerin', mehrere: true, stark: 'zuversicht', schwach: 'frost', ueblich: 1.8,
    spruch: 'Wer für die Falsche ist, wird falsch verbunden.', gruendung: 'In Stuttgart gibt es jetzt die Freunde der Apothekerin. Im Hörspiel hat Oberförster Hollerstett die Falsche geheiratet, und das nimmt hier niemand hin.',
    zusatz: 'Auch viele Förster sind Mitglied. Sie sind für die andere.',
  },
  freiesamt: {
    name: 'Das Freiwillige Amt', wer: 'Das Freiwillige Amt', wen: 'das Freiwillige Amt', stark: 'kasseLeer', schwach: 'arbeitslos', ueblich: 1.25,
    spruch: 'Ernannt hat sie sich selbst, nach Dienstalter.', gruendung: 'In Hannover haben vierzig Bürger ohne Auftrag eine Behörde gegründet, das Freiwillige Amt. Aufgefallen ist es nur, weil dort jemand ans Telefon ging.',
    zusatz: '3 Stockwerke, 1 Topfpflanze. Die zweite ist beantragt und wird streng geprüft.',
  },
  autoclub: {
    name: 'Automobilclub ohne Automobil', wer: 'Der Automobilclub ohne Automobil', wen: 'den Automobilclub ohne Automobil', stark: 'werke', schwach: 'zuversicht', ueblich: 3.7,
    spruch: 'Nach dem Hauptteil fragt man ihn besser nicht.', gruendung: 'In Nürnberg gibt es jetzt den Automobilclub ohne Automobil. Autos sind noch kaum zu bekommen. Die Hupe ist schon da.',
  },
  woanders: {
    name: 'Bürgerverein Woanders', wer: 'Der Bürgerverein Woanders', wen: 'den Bürgerverein Woanders', stark: 'aufbau', schwach: 'schlote', ueblich: 4.1,
    gruendung: 'In Frankfurt gibt es jetzt den Bürgerverein Woanders. Er ist für alles, was das Land braucht. Nur nicht hier.',
    zusatz: 'Sitz im Nachbarort. Hier wollte ihn keiner.',
  },
};
export const VEREINSLISTE = Object.keys(VEREINE) as Vereinsart[];

/** Immer zwei sind sich spinnefeind. `ueblich` ist, was die Lage beiden zusammen in Monat 6 einer gewöhnlichen Partie bringt. Daran misst sich, welches Paar gerade am besten passt. */
export const VEREINSPAARE: readonly { arten: readonly [Vereinsart, Vereinsart]; ueblich: number }[] = [
  { arten: ['kreisdenker', 'geradelinie'], ueblich: 6.4 }, { arten: ['millionaere', 'gleicheteile'], ueblich: 4.9 }, { arten: ['apothekerin', 'freiesamt'], ueblich: 2.05 }, { arten: ['autoclub', 'woanders'], ueblich: 6.9 },
];

/** Wie groß er ist. `wen` steht hinter „füllt“. */
export const GROESSEN = [
  { unter: 25, name: 'ein Stammtisch', wen: 'einen Stammtisch' }, { unter: 45, name: 'ein voller Saal', wen: 'einen vollen Saal' },
  { unter: 60, name: 'eine Halle', wen: 'eine Halle' }, { unter: Infinity, name: 'ein Marktplatz', wen: 'einen Marktplatz' },
] as const;

/**
 * Der Fahrplan einer Wahlperiode, gezählt in Monaten der ersten, die 30 Monate dauert. Spätere sind länger, dann streckt sich alles mit.
 * Einmal gegründet, wächst ein Verein mit der Lage und mit deinen Antworten. Vor der Wahl ist wieder Ruhe.
 */
export const VEREINSREGEL = {
  erster: 6, zweiter: 12,
  /** So lange kann noch ein Verein entstehen. Danach reicht die Zeit nicht mehr. */
  spaetestens: 18,
  /** Ab `von` zählt, wer groß genug ist. Bis `warten` darf erst noch der zweite Brief beantwortet werden. Wer es bis `schlaf` nicht schafft, schläft ein. */
  hoehepunkt: { von: 18, warten: 22, schlaf: 23 },
  /** Ab hier wird nichts mehr angekündigt, und ab `ruhe` kommt auch kein Brief mehr. */
  verfall: 26, ruhe: 27,
  /** Größe am Tag der Gründung: Der Gegner bringt schon Wut mit. Unter 0 liegt er am Boden und muss sich erst wieder aufrappeln. */
  start: [20, 30], von: -30, bis: 100,
  /** Zuwachs im Monat: `grund`, dazu bei üblicher Lage `lage`, höchstens das `hoechstens`-Fache davon. Fehlt der Anlass ganz, schrumpft er. */
  zuwachs: { grund: 2, stark: 3, schwach: 2, lage: 2.5, hoechstens: 1.6, ohneAnlass: -3 },
  /** Dagegen sein hilft auch: So viel kommt dazu, solange der Gegner mindestens `ab` hat. */
  protest: { ab: 40, mehr: 2 },
  /** Ab hier ist er ein Marktplatz. */
  gross: 60,
  /** So viel hebt der Würfel ein Paar höchstens an, damit nicht jede Partie mit demselben beginnt */
  wurf: 0.6,
};

/** Antwort auf einen Brief: So ändert sich der Verein. */
export const WAECHST = 20, SCHRUMPFT = -50;

export const REGISTER = {
  erklaert: 'Vereine wachsen aus der Lage im Land. Füllt einer auf Dauer einen Marktplatz, liegt irgendwann eine Akte von ihm auf deinem Tisch.',
  /** Steht immer zuletzt */
  regierung: { name: 'Die Regierung.', text: '14 Mitglieder, nach eigener Zählung das ganze Land.' },
  ohneAnlass: 'Der Anlass ist weg, die Leute auch.',
  /** Solange er trotzdem noch wächst */
  ohneAnlassNoch: 'Einen richtigen Anlass gibt es nicht mehr. Das hat sich noch nicht herumgesprochen.',
  schlaeft: 'Eingeschlafen. Ein Antrag auf Wecken liegt nicht vor.',
};
