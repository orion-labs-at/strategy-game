import type { Ereignisart, Lagewert } from './ereignisse';
import type { Briefart } from './leserbriefe';
import type { Gesetz } from './politik';
import type { Ware } from './waren';

/* Wann im Land gelacht werden darf und worauf ein Witz wartet. Die Witze selbst stehen in anzeigen.ts, radio.ts, fundstuecke.ts und titel.ts. */

export const SCHERZ = {
  /** Ab diesem Teil Hungernder oder Frierender ist Schluss mit lustig. */
  not: 0.05,
  /** So viele Monate schweigen die Witze nach einem ernsten Ereignis. */
  ruhe: 3,
  /** Und so viele nach dem Friedensvertrag */
  nachKrieg: 1,
  /** Akten ohne das Feld `ernst`, neben denen trotzdem niemand scherzt, solange sie offen oder angekündigt sind */
  still: ['lastenausgleich'] as readonly Ereignisart[],
  /** Ab diesem Lagewert passt eine Zeile zur Lage. */
  lage: 0.5,
  /** Ab diesem Vielfachen des üblichen Preises gilt eine Ware als teuer. */
  teuer: 1.15,
  /** „Aus aller Welt“ kommt höchstens alle so viele Monate. */
  weltAlle: 3,
  /** So viele Monate hängt eine Bekanntmachung am Regierungssitz. */
  aushang: 6,
  /** So viele Monate lang kann der Staatssekretärin derselbe Satz herausrutschen. */
  spruch: 2,
};

/** Die acht Vereine aus vereine.ts. Ob es einen gibt, sagt allein `hatVerein` in logik/scherz.ts. */
export type Vereinsart = 'kreisdenker' | 'geradelinie' | 'millionaere' | 'gleicheteile' | 'apothekerin' | 'freiesamt' | 'autoclub' | 'woanders';

/** Wann eine Zeile passt. Alles Genannte muss stimmen. Wer nichts nennt, passt immer. */
export interface Moment {
  /** Dieser Messwert steht mindestens auf `SCHERZ.lage`. */
  lage?: Lagewert;
  /** Dieser Leserbrief ist schon gekommen. */
  brief?: Briefart;
  /** So viele Güter sind schon verkauft. */
  gueter?: number;
  /** Diese Ware ist gerade teuer. */
  teuer?: Ware;
  /** Im Wahlkampf oder nach der ersten Wahl */
  wahl?: 'kampf' | 'danach';
  /** Dieses Gesetz gilt gerade in dieser Stufe. */
  gesetz?: readonly [Gesetz, number];
  /** Irgendwo wird gestreikt. */
  streik?: true;
  /** Die Wirtschaft wächst, und die Unternehmer merken es. */
  waechst?: true;
  /** Nur bis zu diesem Monat */
  bis?: number;
  /** Diesen Verein gibt es im Land. */
  verein?: Vereinsart;
}
