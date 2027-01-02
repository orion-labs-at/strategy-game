import { ARMEEZEILE as T, fuelle, WEHR, type Befehl, type Wehransicht } from '../schnittstelle';
import { ganz, zehntel } from './buero/baustein';

const geld = (n: number): string => Number.isInteger(n) ? ganz(n) : zehntel(n);

/** Wie viele Divisionen es gibt, was sie im Monat kosten und bringen, wie es weitergeht und der Knopf dazu. Steht im Haushalt und an der Kaserne. */
export function wehrzeile(w: Wehransicht): { stand: string; aufbau: string; knopf: { text: string; befehl: Befehl; danach: string } | null } {
  return {
    stand: fuelle(w.divisionen ? T.monat : T.ohne, { wie: fuelle(T.divisionen[Math.min(w.divisionen, 2)], { n: w.divisionen }), kostet: geld(w.kostet), bringt: geld(w.bringt) }),
    aufbau: fuelle(T.aufbau[w.aufbau], { n: w.divisionen + 1, soll: w.soll, datum: w.naechste ?? '', was: w.wartet ?? '', geld: WEHR.geld, stahl: WEHR.stahl }),
    knopf: w.aufbau === 'fertig' || w.aufbau === 'schluss' ? null : { text: w.halt ? T.weiter : T.anhalten, befehl: { art: 'wehrHalt', an: !w.halt }, danach: w.halt ? T.weitergeht : T.angehalten },
  };
}
