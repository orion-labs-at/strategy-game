import { ereigniswerte } from '../werte/ereignisse';
import { SCHERZ, type Vereinsart } from '../werte/scherz';
import { monat } from './kennzahlen';
import { feldzugVon, kriegszeit } from './krieg';
import type { Partie, Staat, Vorfall } from './typen';

/** Leidet jemand wirklich Not? Dann schweigt jeder Witz, und das Radio wird nüchtern. */
export const inNot = (s: Staat): boolean => s.hunger > SCHERZ.not || s.kaelte > SCHERZ.not;

const ernst = (v: Vorfall | null): boolean => !!v && (!!ereigniswerte(v.art).ernst || SCHERZ.still.includes(v.art));

/** Der erste Monat nach dem letzten Krieg, in dem wieder gelacht und gefeiert wird. 0, wenn keiner war */
export const wiederRuhigAb = (p: Partie): number => p.krieg?.ende ? p.krieg.ende.monat + SCHERZ.nachKrieg + 1 : 0;
/** Im Krieg und einen Monat danach lacht und feiert niemand. */
export const imKrieg = (p: Partie): boolean => !!feldzugVon(p) || monat(p) < wiederRuhigAb(p);

/** Auf dem Tisch liegt ein Blatt des Streits oder die Bilanz eines Kriegs. */
const blattLiegt = ({ krieg: k }: Partie): boolean => !!k?.vorlauf?.frage || k?.ende?.gelesen === false;

/** Der einzige Schalter für jeden Witz: nicht im Krieg, nicht neben einem Blatt des Streits, nicht bei Hunger und Kälte, nicht neben einem ernsten Ereignis und nicht kurz danach. Keine zweite Abfrage daneben bauen. */
export function darfScherzen(p: Partie, s: Staat): boolean {
  const { ernst: zuletzt } = s.politik.druck.zaehler;
  return !imKrieg(p) && !kriegszeit(p) && !blattLiegt(p) && !inNot(s) && !ernst(s.ereignis) && !ernst(s.naht) && (zuletzt === undefined || monat(p) - zuletzt >= SCHERZ.ruhe);
}

/** Gibt es diesen Verein im Land, und ist er noch wach? Zeilen, die ihn brauchen, warten so lange. */
export const hatVerein = (s: Staat, art: Vereinsart): boolean => !!s.vereine?.some(v => v.art === art && v.ende !== 'schlaeft');
