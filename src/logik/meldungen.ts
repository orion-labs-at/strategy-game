import { monat } from './kennzahlen';
import type { Meldung, Partie } from './typen';

const HOECHSTENS = 60;

export function melde(p: Partie, staat: number, text: string, art: Meldung['art'], feld = -1): void {
  p.meldungen.push({ nr: ++p.nummer, monat: monat(p), text, art, staat, feld });
  if (p.meldungen.length > HOECHSTENS) p.meldungen.shift();
}
