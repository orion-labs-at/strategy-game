import { KONJUNKTUR, WELTLAGEN, WELTLAGE_REGEL, type Weltlaune, type Weltursache } from '../werte/ereignisse';
import { WAREN, type Ware } from '../werte/waren';
import { monat } from './kennzahlen';
import { jahreswetter } from './lagewerte';
import { melde } from './meldungen';
import type { Partie, Staat } from './typen';
import { wuerfel } from './zufall';

/* Was den Weltmarkt bewegt. Nichts davon fällt vom Himmel: Erst hält eine Ursache an, die jeder sehen kann, dann gibt es Anzeichen, dann ändert sich ein Preis. */

export interface Konjunktur { laune: Weltlaune; /** Monate in Folge */ seit: number }

function laune(p: Partie, m: number): Weltlaune {
  const K = KONJUNKTUR, umlauf = K.von + Math.floor(wuerfel(p.startwert, 5) * (K.bis - K.von + 1)), lage = ((m / umlauf + wuerfel(p.startwert, 6)) % 1 + 1) % 1;
  // Hin und zurück zwischen 0 und 1, an den Enden sanft
  const weg = 1 - Math.abs(2 * lage - 1), stand = weg * weg * (3 - 2 * weg);
  return stand >= K.hoch ? 'hochbetrieb' : stand <= K.tief ? 'flaute' : lage < 0.5 ? 'aufschwung' : 'abschwung';
}

/** Wie es der Weltwirtschaft geht und seit wann */
export function konjunktur(p: Partie, m = monat(p)): Konjunktur {
  const jetzt = laune(p, m);
  let seit = 1;
  while (seit < KONJUNKTUR.bis && laune(p, m - seit) === jetzt) seit++;
  return { laune: jetzt, seit };
}

/** Seit so vielen Monaten bleibt der Regen aus, 0 = genug Regen. Ein trockener Sommer zählt von April bis September. */
export const duerre = (p: Partie, m = monat(p)): number => m % 12 >= 3 && m % 12 <= 8 && jahreswetter(p, Math.floor(m / 12)).sommer === 'trocken' ? m % 12 - 2 : 0;

/** Seit so vielen Monaten hält eine Ursache an, 0 = gar nicht */
function dauer(p: Partie, ursache: Weltursache, m: number): number {
  if (ursache === 'duerre') return duerre(p, m);
  const k = konjunktur(p, m);
  return k.laune === ursache ? k.seit : 0;
}

/** Nummer der Weltlage, für die es jetzt so weit ist, oder -1. Was am längsten her ist, kommt zuerst, bei Gleichstand die Ware, an der ohnehin schon am meisten gezerrt wird. */
function faellig(p: Partie, m: number): number {
  const her = (nr: number): number => (p.weltlagenBisher ?? []).lastIndexOf(nr);
  const druck = (nr: number): number => { const { ware, faktor } = WELTLAGEN[nr], { nachfrage, angebot } = p.markt[ware]; return (nachfrage - angebot) / (nachfrage + angebot + 1) * (faktor > 1 ? 1 : -1); };
  const [best] = WELTLAGEN.flatMap((w, nr) => dauer(p, w.ursache, m) >= WELTLAGE_REGEL.anlauf ? [nr] : []).sort((a, b) => her(a) - her(b) || druck(b) - druck(a) || a - b);
  return best ?? -1;
}

/** Die Weltlage, die den Preis dieser Ware gerade bewegt, oder null. Eine nur angekündigte zählt noch nicht. */
export function weltlageFuer(p: Partie, w: Ware): (typeof WELTLAGEN)[number] | null {
  const l = p.weltlage;
  return l && monat(p) >= l.ab && WELTLAGEN[l.nr].ware === w ? WELTLAGEN[l.nr] : null;
}

/** Hält eine Ursache lange genug an, gerät der Weltmarkt durcheinander. Anzeichen gibt es vorher, damit man sich eindecken kann. */
export function weltlageMonat(p: Partie, welt: readonly Staat[]): void {
  const m = monat(p), R = WELTLAGE_REGEL, sage = (text: string, art: 'warnung' | 'info') => { for (const s of welt) melde(p, s.nr, `Weltmarkt: ${text}`, art); };
  if (p.weltlage && m >= p.weltlage.bis) p.weltlage = null;
  if (p.weltlage) {
    const w = WELTLAGEN[p.weltlage.nr];
    if (m === p.weltlage.ab) sage(w.text, w.faktor > 1 ? 'warnung' : 'info');
    return;
  }
  const nr = m < p.weltlageAb - R.vorher ? -1 : faellig(p, m);
  if (nr < 0) return;
  const w = WELTLAGEN[nr], ab = m + R.vorher;
  p.weltlage = { nr, ab, bis: ab + w.monate };
  p.weltlageAb = ab + w.monate + R.ruhe;
  p.weltlagenBisher = [...p.weltlagenBisher ?? [], nr];
  sage(`${w.vorbote} In ${R.vorher} Monaten wird ${WAREN[w.ware].name} ${w.faktor > 1 ? 'teurer' : 'billiger'}.`, 'info');
}
