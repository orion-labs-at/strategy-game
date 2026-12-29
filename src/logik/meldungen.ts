import { monat } from './kennzahlen';
import type { Meldung, Partie } from './typen';

const HOECHSTENS = 60;

/** Meldungen bekommen nur Staaten mit Karte. Bots lesen keine Depeschen. */
export function melde(p: Partie, staat: number, text: string, art: Meldung['art'], feld = -1): void {
  if (p.staaten[staat]?.kern) return;
  p.meldungen.push({ nr: ++p.nummer, monat: monat(p), text, art, staat, feld });
  if (p.meldungen.length > HOECHSTENS) p.meldungen.shift();
}
