/**
 * Schauplatz des Feldzugs als reine Daten: Orte, Strecken, wer wo steht und welche Pläne es gibt. Der Streit ist erfunden.
 * `x` und `y` sind Felder der Heimatkarte (60 × 60), damit Bild und Regeln dieselbe Karte benutzen. Alle Orte liegen im eigenen Land.
 * Wer hier etwas umstellt, misst neu: `FELDZUG=voll npm test -- feldzugwerte`.
 */
/** 0 ist der Spieler, 1 der Verwalter */
export type Seite = 0 | 1;
export type Abschnitt = 0 | 1 | 2;
export type Waffe = 'infanterie' | 'artillerie' | 'panzer';
export type Boden = 'flach' | 'wald' | 'gebirge' | 'stadt';
export type Streckenart = 'schiene' | 'strasse' | 'weg';
export type Eigenheit = 'gruendlich' | 'draufgaenger' | 'vorsichtig';
export type Generalsname = 'rettensteiner' | 'polterauer' | 'halmstaett';
export interface Ort {
  id: string; name: string; x: number; y: number; boden: Boden; heimat: Seite; abschnitt: Abschnitt;
  /** Was er am Verhandlungstisch und für den Kriegswillen zählt */
  wert: number;
  haupt?: true;
  /** Um diesen Ort kann man einmal selbst kämpfen */
  schlacht?: true;
  /** Lager für so viele Verbände und Monate. `quelle`: so viel kommt im Monat von selbst nach */
  lager?: number; quelle?: number;
}
export interface Strecke { von: string; nach: string; art: Streckenart; fluss?: true }
export interface Stoss { ziel: string; aus: readonly string[] }
export interface Plan { id: string; seite: Seite; general: Generalsname; eigen: Eigenheit; stoesse: readonly Stoss[] }
export interface Feldzugkarte {
  id: string; abschnitte: readonly [string, string, string];
  /** Nur hier gibt es Krieg: x0, y0, x1, y1 */
  fenster: readonly [number, number, number, number];
  mahnmal: readonly [number, number];
  orte: readonly Ort[]; strecken: readonly Strecke[]; plaene: readonly Plan[];
  /** Je Seite der Reihe nach. Es stehen immer die ersten, so viele es eben sind. */
  aufstellung: readonly [readonly (readonly [Waffe, string])[], readonly (readonly [Waffe, string])[]];
  /** Wohin einberufene Reservisten gehen, bis zu zwei Divisionen und ab drei */
  reserve: readonly [readonly string[], readonly string[]];
}

const o = (id: string, name: string, x: number, y: number, boden: Boden, heimat: Seite, abschnitt: Abschnitt, wert: number, mehr: Partial<Ort> = {}): Ort => ({ id, name, x, y, boden, heimat, abschnitt, wert, ...mehr });
const s = (von: string, nach: string, art: Streckenart, fluss?: true): Strecke => ({ von, nach, art, ...fluss && { fluss } });

export const OSTWALD: Feldzugkarte = {
  id: 'ostwald', abschnitte: ['Norden', 'Donau', 'Süden'], fenster: [33, 35, 49, 54], mahnmal: [44.6, 48.72],
  orte: [
    o('nuernberg', 'Nürnberg', 35, 42, 'stadt', 0, 1, 5, { lager: 12, quelle: 12 }),
    o('bayreuth', 'Bayreuth', 37, 38, 'flach', 0, 0, 4, { lager: 6, quelle: 4 }),
    o('weiden', 'Weiden', 40, 39, 'wald', 0, 0, 3),
    o('amberg', 'Amberg', 38, 41, 'flach', 0, 0, 2),
    o('schwandorf', 'Schwandorf', 40, 42, 'flach', 0, 0, 4),
    o('regensburg', 'Regensburg', 40, 45, 'stadt', 0, 1, 7, { haupt: true }),
    o('ingolstadt', 'Ingolstadt', 37, 47, 'flach', 0, 1, 3),
    o('straubing', 'Straubing', 42, 46, 'flach', 0, 1, 4),
    o('landshut', 'Landshut', 40, 48, 'stadt', 0, 2, 4),
    o('landau', 'Landau', 43, 48, 'flach', 0, 2, 3),
    o('muehldorf', 'Mühldorf', 42, 50, 'flach', 0, 2, 3),
    o('muenchen', 'München', 37, 51, 'stadt', 0, 2, 6, { lager: 8, quelle: 6 }),
    o('burg', 'Rauhenfels', 45, 44, 'gebirge', 1, 1, 8, { haupt: true, lager: 10, quelle: 2 }),
    o('sperre', 'Eisgrund', 43, 42, 'gebirge', 1, 0, 3),
    o('zollhaus', 'Waagehaus', 43, 44, 'gebirge', 1, 1, 3),
    o('fuchsgrund', 'Fuchsgrund', 45, 46, 'flach', 1, 2, 4),
    o('dreiwasser', 'Dreiwasser', 46, 48, 'stadt', 1, 2, 6, { lager: 10, quelle: 12, schlacht: true }),
  ],
  strecken: [
    s('nuernberg', 'bayreuth', 'schiene'), s('nuernberg', 'amberg', 'schiene'), s('amberg', 'schwandorf', 'schiene'), s('schwandorf', 'weiden', 'schiene'), s('weiden', 'bayreuth', 'schiene'), s('amberg', 'weiden', 'strasse'),
    s('schwandorf', 'regensburg', 'schiene'), s('nuernberg', 'regensburg', 'schiene'), s('nuernberg', 'ingolstadt', 'schiene'), s('ingolstadt', 'regensburg', 'strasse'), s('ingolstadt', 'muenchen', 'schiene'),
    s('muenchen', 'landshut', 'schiene'), s('landshut', 'regensburg', 'schiene'), s('regensburg', 'straubing', 'schiene'), s('landshut', 'straubing', 'strasse'), s('landshut', 'landau', 'schiene'), s('straubing', 'landau', 'strasse'), s('muenchen', 'muehldorf', 'schiene'), s('muehldorf', 'landau', 'strasse'),
    s('sperre', 'weiden', 'weg'), s('sperre', 'schwandorf', 'strasse'), s('sperre', 'zollhaus', 'strasse'), s('sperre', 'burg', 'weg'),
    s('zollhaus', 'schwandorf', 'strasse'), s('zollhaus', 'regensburg', 'strasse', true), s('zollhaus', 'straubing', 'strasse', true), s('zollhaus', 'burg', 'strasse'),
    s('burg', 'fuchsgrund', 'schiene'), s('fuchsgrund', 'straubing', 'schiene', true), s('fuchsgrund', 'landau', 'strasse'), s('fuchsgrund', 'dreiwasser', 'schiene'),
    s('dreiwasser', 'landau', 'schiene'), s('dreiwasser', 'muehldorf', 'strasse'),
  ],
  plaene: [
    { id: 'zange', seite: 0, general: 'rettensteiner', eigen: 'gruendlich', stoesse: [{ ziel: 'zollhaus', aus: ['schwandorf', 'regensburg', 'straubing'] }, { ziel: 'fuchsgrund', aus: ['straubing', 'landau', 'dreiwasser'] }, { ziel: 'burg', aus: ['zollhaus', 'fuchsgrund', 'sperre'] }, { ziel: 'dreiwasser', aus: ['landau', 'muehldorf', 'fuchsgrund'] }] },
    { id: 'keil', seite: 0, general: 'polterauer', eigen: 'draufgaenger', stoesse: [{ ziel: 'dreiwasser', aus: ['landau', 'muehldorf', 'fuchsgrund'] }, { ziel: 'fuchsgrund', aus: ['dreiwasser', 'landau', 'straubing'] }, { ziel: 'burg', aus: ['fuchsgrund', 'zollhaus', 'sperre'] }, { ziel: 'zollhaus', aus: ['schwandorf', 'regensburg', 'straubing', 'burg'] }] },
    { id: 'westen', seite: 1, general: 'halmstaett', eigen: 'draufgaenger', stoesse: [{ ziel: 'schwandorf', aus: ['zollhaus', 'sperre'] }, { ziel: 'weiden', aus: ['sperre', 'schwandorf'] }, { ziel: 'regensburg', aus: ['zollhaus', 'schwandorf', 'straubing'] }, { ziel: 'straubing', aus: ['zollhaus', 'fuchsgrund', 'regensburg'] }] },
    { id: 'donau', seite: 1, general: 'halmstaett', eigen: 'gruendlich', stoesse: [{ ziel: 'landau', aus: ['dreiwasser', 'fuchsgrund'] }, { ziel: 'straubing', aus: ['fuchsgrund', 'zollhaus', 'landau'] }, { ziel: 'landshut', aus: ['landau', 'straubing'] }, { ziel: 'regensburg', aus: ['straubing', 'zollhaus', 'landshut'] }] },
    { id: 'sueden', seite: 1, general: 'halmstaett', eigen: 'vorsichtig', stoesse: [{ ziel: 'landau', aus: ['dreiwasser', 'fuchsgrund'] }, { ziel: 'muehldorf', aus: ['dreiwasser', 'landau'] }, { ziel: 'straubing', aus: ['fuchsgrund', 'zollhaus', 'landau'] }] },
  ],
  aufstellung: [
    [['infanterie', 'weiden'], ['infanterie', 'schwandorf'], ['infanterie', 'regensburg'], ['artillerie', 'landshut'], ['infanterie', 'straubing'], ['infanterie', 'landau'], ['infanterie', 'landau'], ['panzer', 'landshut'], ['infanterie', 'schwandorf'], ['infanterie', 'regensburg'], ['artillerie', 'nuernberg'], ['panzer', 'nuernberg']],
    [['infanterie', 'sperre'], ['infanterie', 'dreiwasser'], ['infanterie', 'burg'], ['infanterie', 'fuchsgrund'], ['infanterie', 'sperre'], ['infanterie', 'dreiwasser'], ['artillerie', 'burg'], ['panzer', 'dreiwasser'], ['infanterie', 'fuchsgrund'], ['panzer', 'burg'], ['artillerie', 'dreiwasser'], ['infanterie', 'zollhaus']],
  ],
  reserve: [['schwandorf', 'regensburg'], ['regensburg', 'landau']],
};
