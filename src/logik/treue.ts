import { AMTLISTE, BERICHT, MINISTER, ministerwerte, TREUE, TREUEGRUENDE, type Amt, type Mitreden, type Treuegrund } from '../werte/kabinett';
import { fuelle } from '../werte/themen';
import { klemme } from './felder';
import { monat } from './kennzahlen';
import type { Bucheintrag, Kabinett, Minister, Partie, Staat } from './typen';

/* Was sich das Kabinett merkt: wer sitzt, was im Buch steht und wie treu jemand ist. Alles, was die Partie sonst tut, steht in kabinett.ts. */

const leer = (mitreden: Mitreden): Kabinett => ({ mitreden, stuehle: {}, akten: [], letzte: -99, akte: null, staedte: { stil: null, behalten: [] }, buch: [], bericht: 0, fort: [], hand: [] });
/** Das Kabinett zum Lesen. Fehlt es, sind alle Stühle leer, und alles läuft wie ohne. */
export const kabinettVon = (s: Staat): Kabinett => s.kabinett ?? leer('viel');
/** Das Kabinett zum Schreiben. Es entsteht mit dem ersten Befehl dazu. */
export const kabinettAnlegen = (s: Staat): Kabinett => s.kabinett ??= leer('normal');

export const ministerVon = (s: Staat, amt: Amt): Minister | null => s.kabinett?.stuehle[amt] ?? null;
/** Besetzte Stühle in fester Reihenfolge */
export const besetzte = (s: Staat): { amt: Amt; x: Minister }[] => AMTLISTE.flatMap(amt => { const x = ministerVon(s, amt); return x ? [{ amt, x }] : []; });
export const nameVon = (x: Minister): string => MINISTER[x.wer].kurz;

/** Schreibt ins Buch, was im Büro nachzulesen ist. */
export function trageEin(p: Partie, s: Staat, amt: Amt, e: Omit<Bucheintrag, 'monat' | 'amt' | 'wer' | 'feld'> & { feld?: number }, wer = ministerVon(s, amt)?.wer): void {
  const k = s.kabinett;
  if (!k || !wer) return;
  k.buch.unshift({ monat: monat(p), amt, wer, feld: -1, ...e });
  if (k.buch.length > BERICHT.buch) k.buch.pop();
}

/** So viel Treue kostet oder bringt ein Grund bei dieser Person. Ehrgeizige tragen mehr nach. Gerundet wird von der Null weg. */
export function treuewert(x: Minister, art: Treuegrund, mal = 1): number {
  const { wert } = TREUEGRUENDE[art], roh = wert * mal * (wert < 0 ? 1 + Math.max(0, ministerwerte(x.wer).ehrgeiz - 3) * TREUE.nachtragend : 1);
  return Math.sign(roh) * Math.ceil(Math.abs(roh) - 1e-9);
}
/** Einziger Weg, auf dem sich die Treue ändert. Jede Änderung steht mit Monat und Grund beim Porträt. */
export function aendereTreue(p: Partie, x: Minister, art: Treuegrund, werte: Parameters<typeof fuelle>[1] = {}, mal = 1): void {
  const neu = klemme(x.treue + treuewert(x, art, mal), 0, 100), wert = neu - x.treue;
  if (!wert) return;
  x.treue = neu;
  x.gruende.unshift({ monat: monat(p), art, text: fuelle(TREUEGRUENDE[art].text, werte), wert });
  if (x.gruende.length > TREUE.gruende) x.gruende.pop();
}

/** Nach einer Niederlage kommt eine neue Regierung. Alle Stühle sind leer, und jeder darf sich wieder bewerben. */
export function raeumeStuehle(s: Staat): void {
  if (s.kabinett) Object.assign(s.kabinett, { stuehle: {}, akte: null, fort: [], hand: [] });
}
