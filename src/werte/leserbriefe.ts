import type { Lagewert } from './ereignisse';
import type { Gruppe } from './politik';
import type { WESTDEUTSCHLAND_1950 } from './szenarien';

/**
 * Leserbriefe: selten, klein und freiwillig. Ein Bürger mit Namen schreibt aus seinem Bezirk.
 * Die Wirkung bleibt im Bezirk. Wer nicht antwortet, verliert nichts als eine Gelegenheit.
 */
export interface Antwort { name: string; text: string; geld?: number; stimmung: Partial<Record<Gruppe, number>> }
export interface Briefwerte {
  titel: string;
  /** Darf {im}, {bezirk} und {stadt} enthalten */
  text: string;
  /** Beruf als Frau und als Mann. null: So jemand schreibt diesen Brief nicht. */
  beruf: readonly [string | null, string | null];
  /** Fester Absender statt eines ausgedachten Bürgers, etwa eine Firma. Der Brief kommt dann aus dem Bezirk dieser Stadt. */
  absender?: { name: string; beruf: string; stadt: keyof typeof WESTDEUTSCHLAND_1950.staedte };
  /** Kommt nur, solange gescherzt werden darf. */
  scherz?: true;
  gruppe: Gruppe;
  /** Je höher dieser Wert, desto eher kommt der Brief. Ohne ihn passt er immer. */
  weil?: Lagewert;
  antworten: readonly [Antwort, Antwort];
}

export const BRIEFE = {
  schule: {
    titel: 'Betrifft: Unterricht im Kohlenkeller', beruf: ['Lehrerin', null], gruppe: 'arbeiter', weil: 'truemmer', text: 'Meine Klasse {im} hat 54 Kinder, 30 Stühle und eine Tafel. Die Tafel ist leider kaputt. Wir schreiben jetzt auf Schiefer vom Dach, davon liegt genug herum.',
    antworten: [
      { name: 'Eine neue Tafel schicken', text: 'Samt Kreide und einem Gruß.', geld: -8, stimmung: { arbeiter: 4, bauern: 2 } },
      { name: 'Zum Schiefer gratulieren', text: 'Witzig gemeint. So kommt es auch an, bei den meisten.', stimmung: { arbeiter: -2, unternehmer: 1 } },
    ],
  },
  untermieter: {
    titel: 'Betrifft: Mein Schlafzimmer', beruf: ['Schneiderin', 'Schneider'], gruppe: 'arbeiter', weil: 'wohnungsnot', text: 'Bei uns wohnen jetzt vier Parteien in drei Zimmern. Einer schnarcht, einer kocht nachts Kohl. Ich mag sie alle. Aber wann bekomme ich meine Tür zurück?',
    antworten: [
      { name: 'Ehrlich sein: Es dauert', text: 'Kein schöner Brief, aber ein wahrer.', stimmung: { arbeiter: 2, unternehmer: -1 } },
      { name: 'Baldige Abhilfe zusagen', text: 'Bald ist ein dehnbares Wort.', geld: -5, stimmung: { arbeiter: 3, bauern: -1 } },
    ],
  },
  kuh: {
    titel: 'Betrifft: Kuh Liesel', beruf: ['Bäuerin', 'Bauer'], gruppe: 'bauern', weil: 'aergerBauern', text: 'Meine Liesel gibt vierzehn Liter am Tag, und davon bleiben mir nach Abzug von allem noch zwei. Ich schreibe auch im Namen von Liesel.',
    antworten: [
      { name: 'Eine Prämie für Liesel', text: 'Andere Kühe erfahren davon.', geld: -9, stimmung: { bauern: 5, arbeiter: -1 } },
      { name: 'Freundlich antworten', text: 'Mit Autogramm, für den Stall.', stimmung: { bauern: 2 } },
    ],
  },
  laden: {
    titel: 'Betrifft: Mein Schaufenster', beruf: ['Ladenbesitzerin', 'Ladenbesitzer'], gruppe: 'unternehmer', weil: 'ladenLeer', text: 'Seit Wochen dekoriere ich meinen Laden {im} mit leeren Schachteln. Sie sind sehr schön gestapelt. Kunden fragen inzwischen, ob sie eine Schachtel kaufen können.',
    antworten: [
      { name: 'Eine Lieferung versprechen', text: 'Der Nachbarladen will auch eine.', geld: -7, stimmung: { unternehmer: 5, arbeiter: 1 } },
      { name: 'Die Schachteln loben', text: 'Not macht erfinderisch. Der Händler rahmt den Brief ein.', stimmung: { unternehmer: -1, arbeiter: 1 } },
    ],
  },
  posaune: {
    titel: 'Betrifft: Posaune', beruf: [null, 'Posaunist der Werkskapelle'], gruppe: 'arbeiter', text: 'Unsere Werkskapelle probt jeden Dienstag im Waschhaus. Der Klang ist gewaltig, sagen alle, auch die, die nicht gefragt wurden. Dürfen wir in {stadt} auf dem Marktplatz spielen?',
    antworten: [
      { name: 'Erlauben', text: 'Der Marktplatz hat keine Tür zum Zumachen.', stimmung: { arbeiter: 4, unternehmer: -2 } },
      { name: 'Das Waschhaus empfehlen', text: 'Die Ruhe wird geschätzt.', stimmung: { arbeiter: -2, unternehmer: 3 } },
    ],
  },
  kohlenklau: {
    titel: 'Betrifft: Ein Geständnis', beruf: [null, 'Lehrling'], gruppe: 'arbeiter', weil: 'kohleKnapp', text: 'Ich habe vom fahrenden Güterzug Kohlen genommen, einen Eimer voll, für meine Mutter. Der Pfarrer sagt, ich soll beichten. Er selbst hatte es an dem Abend auch schön warm.',
    antworten: [
      { name: 'Vergeben', text: 'Am nächsten Zug stehen mehr Eimer.', stimmung: { arbeiter: 5, unternehmer: -3 } },
      { name: 'Einen Eimer zurückfordern', text: 'Ordnung muss sein, auch bei Minusgraden.', stimmung: { arbeiter: -3, unternehmer: 3 } },
    ],
  },
  moped: {
    titel: 'Betrifft: Lärm vor der Kirche', beruf: ['Küsterin', 'Küster'], gruppe: 'bauern', weil: 'zuversicht', text: 'Der junge Huber fährt jeden Sonntag mit dem Motorrad um die Kirche, genau während der Predigt. Die Predigt ist lang, das gebe ich zu.',
    antworten: [
      { name: 'Den Huber ermahnen', text: 'Er fährt jetzt um das Rathaus.', stimmung: { bauern: 4, arbeiter: -2 } },
      { name: 'Kürzere Predigten anregen', text: 'Der Pfarrer hat den Brief von der Kanzel verlesen. Ungekürzt.', stimmung: { bauern: -2, arbeiter: 3 } },
    ],
  },
  lehrling: {
    titel: 'Betrifft: Bitte um eine Stelle', beruf: [null, 'Schulabgänger'], gruppe: 'arbeiter', weil: 'arbeitslos', text: 'Ich bin siebzehn, kann feilen, löten und früh aufstehen. Neunzehn Betriebe {im} haben mir abgesagt, einer davon zweimal. Haben Sie etwas für mich, gern auch mit Feilen?',
    antworten: [
      { name: 'Eine Lehrstelle bezahlen', text: 'Am nächsten Tag kommen elf weitere Briefe.', geld: -10, stimmung: { arbeiter: 5, unternehmer: 1 } },
      { name: 'Mut zusprechen', text: 'Der zwanzigste Betrieb liest auch Zeitung.', stimmung: { arbeiter: 1, unternehmer: 1 } },
    ],
  },
  schlagloch: {
    titel: 'Betrifft: Ein Schlagloch', beruf: ['Fuhrunternehmerin', 'Fuhrunternehmer'], gruppe: 'unternehmer', weil: 'aergerUnternehmer', text: 'Vor meinem Betrieb in {stadt} ist ein Schlagloch. Erst verlor ich dort eine Radkappe, dann einen Lieferwagen bis zur Achse. Inzwischen baden darin Enten.',
    antworten: [
      { name: 'Loch füllen lassen', text: 'Die Enten ziehen vor das Rathaus.', geld: -9, stimmung: { unternehmer: 5, arbeiter: 1 } },
      { name: 'Eine Kommission einsetzen', text: 'Sie besichtigt das Loch. Es wird tiefer.', stimmung: { unternehmer: -2, arbeiter: 1 } },
    ],
  },
  rauchwaesche: {
    titel: 'Betrifft: Weiße Wäsche', beruf: ['Hausfrau', null], gruppe: 'arbeiter', weil: 'schlote', text: 'Ich hänge weiße Laken auf und nehme graue ab. Mein Mann sagt, dann kauf doch graue. Mit dem rede ich gerade nicht, deshalb schreibe ich an Sie.',
    antworten: [
      { name: 'Seife schicken', text: 'Gut gemeint. Der Schlot raucht weiter.', geld: -5, stimmung: { arbeiter: 3 } },
      { name: 'Das Werk zum Waschtag bremsen', text: 'Montags bleibt der Himmel hell und das Band langsam.', stimmung: { arbeiter: 5, unternehmer: -4 } },
    ],
  },
  heimkehrer: {
    titel: 'Betrifft: Mein Bruder', beruf: ['Bäuerin', 'Bauer'], gruppe: 'bauern', text: 'Mein Bruder ist nach sieben Jahren aus der Gefangenschaft zurück. Er spricht wenig und mäht viel. Gibt es jemanden, mit dem er reden kann?',
    antworten: [
      { name: 'Eine Beratungsstelle einrichten', text: 'Zwei Stühle, ein Arzt, viel Zeit.', geld: -12, stimmung: { bauern: 5, arbeiter: 4 } },
      { name: 'Persönlich zurückschreiben', text: 'Hilft wenig, wird aber aufgehoben.', stimmung: { bauern: 2, arbeiter: 1 } },
    ],
  },
  rekordgurke: {
    titel: 'Betrifft: Eine Gurke', beruf: ['Gärtnerin', 'Gärtner'], gruppe: 'bauern', weil: 'zuversicht', text: 'Beiliegend das Foto meiner Gurke, 61 Zentimeter. Das Landwirtschaftsamt {im} führt keine Liste für Gurken. Ich finde, ein Land, das vorankommen will, braucht eine.',
    antworten: [
      { name: 'Die Liste einführen', text: 'Auf Platz eins: diese Gurke. Es folgen sehr viele Kürbisse.', geld: -4, stimmung: { bauern: 4, unternehmer: -1 } },
      { name: 'Auf Wichtigeres verweisen', text: 'Sachlich richtig. Die Gurke wurde trotzdem gefeiert.', stimmung: { bauern: -2, arbeiter: 1, unternehmer: 1 } },
    ],
  },
  hauswand: {
    titel: 'Betrifft: Ihre schöne Hauswand', beruf: [null, null], absender: { name: 'Haus Huschhusch', beruf: 'Fertighäuser', stadt: 'Nürnberg' }, scherz: true, gruppe: 'unternehmer', weil: 'aufbau', text: 'Darf ich Ihr Rathaus mieten? Nur die Vorderseite, für ein Plakat. Es sähe dann endlich nach etwas aus.',
    antworten: [
      { name: 'Erlauben', text: 'Das Plakat hält. Das Rathaus hat Glück, dass es dahinter steht.', stimmung: { unternehmer: 3, arbeiter: -1 } },
      { name: 'Ablehnen', text: 'Es hängt jetzt gegenüber. Nun sieht man es von deinem Fenster aus.', stimmung: { arbeiter: 2, unternehmer: -2 } },
    ],
  },
} as const satisfies Record<string, Briefwerte>;
export type Briefart = keyof typeof BRIEFE;
export const BRIEFLISTE = Object.keys(BRIEFE) as Briefart[];
export const briefwerte = (b: Briefart): Briefwerte => BRIEFE[b];

/** Der erste kommt frühestens nach `erster` Monaten, dann liegen `von` bis `bis` dazwischen. `bedenkzeit` Monate bleibt er liegen. */
export const BRIEFREGEL = { erster: 5, von: 4, bis: 7, bedenkzeit: 3, /** Was der Startwert höchstens dazugibt */ gleichstand: 0.8, /** Grundwert ohne Lagewert */ immer: 0.35 };
