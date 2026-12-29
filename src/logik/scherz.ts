import { ereigniswerte } from '../werte/ereignisse';
import { SCHERZ, type Vereinsart } from '../werte/scherz';
import { monat } from './kennzahlen';
import type { Partie, Staat, Vorfall } from './typen';

/** Leidet jemand wirklich Not? Dann schweigt jeder Witz, und das Radio wird nüchtern. */
export const inNot = (s: Staat): boolean => s.hunger > SCHERZ.not || s.kaelte > SCHERZ.not;

const ernst = (v: Vorfall | null): boolean => !!v && (!!ereigniswerte(v.art).ernst || SCHERZ.still.includes(v.art));

/** Der einzige Schalter für jeden Witz: nicht bei Hunger und Kälte, nicht neben einem ernsten Ereignis und nicht kurz danach. Keine zweite Abfrage daneben bauen. */
export function darfScherzen(p: Partie, s: Staat): boolean {
  const { ernst: zuletzt } = s.politik.druck.zaehler;
  return !inNot(s) && !ernst(s.ereignis) && !ernst(s.naht) && (zuletzt === undefined || monat(p) - zuletzt >= SCHERZ.ruhe);
}

/** Gibt es diesen Verein im Land, und ist er noch wach? Zeilen, die ihn brauchen, warten so lange. */
export const hatVerein = (s: Staat, art: Vereinsart): boolean => !!s.vereine?.some(v => v.art === art && v.ende !== 'schlaeft');
