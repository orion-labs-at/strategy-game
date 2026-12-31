import { WEHR, type Wehrform } from '../werte/amtszeit';
import { klemme } from './felder';
import type { Ergebnis, Partie, Staat } from './typen';

/* Die eigene Armee. Der Aufbau fehlt noch, die Zahlen gelten schon. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });

/** Arbeitskräfte, die in der Kaserne statt im Betrieb sind */
export const soldaten = (s: Staat): number => (s.wehr?.divisionen ?? 0) * WEHR.kraefte;
/** Sold weniger Aufträge aus dem Westen, in Geld im Monat. Unter 0 bleibt etwas übrig. */
export const wehrkosten = (s: Staat): number => s.wehr ? s.wehr.divisionen * (WEHR.sold * (s.wehr.form === 'freiwillige' ? WEHR.freiwillige : 1) - WEHR.auftraege) : 0;
/** Der einzige Weg, auf dem der Feldzug die Zahl der Divisionen ändert. Der Monat der nächsten Aufstellung bleibt stehen. */
export function setzeDivisionen(s: Staat, n: number): void { if (s.wehr) s.wehr.divisionen = klemme(Math.round(n), 0, WEHR.soll); }

/** Stellt eine nach der anderen auf. Noch leer. */
export function wehrMonat(_p: Partie, _s: Staat): void {}

export function stelleArmeeAuf(_p: Partie, s: Staat, _form: Wehrform): Ergebnis {
  return nein(s.wehr ? 'Du hast schon eine Armee.' : 'Darüber wird erst noch geredet.');
}
export function halteWehrAn(s: Staat, an: boolean): Ergebnis {
  if (!s.wehr) return nein('Du hast keine Armee.');
  if (an) s.wehr.halt = true; else delete s.wehr.halt;
  return { ok: true };
}
