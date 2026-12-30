/** Was die Kapelle als Nächstes spielt und wie lange sie vorher schweigt. Ohne Browser, damit Tests ganze Abende durchspielen können. */
import type { Wuerfel } from './partitur';
import type { Spielweise } from './stufen';
import { NAMEN, stueck, type Lage, type Stueckname } from './stuecke';

interface Spanne { von: number; bis: number }
/** Stille zwischen zwei Stücken in Sekunden. Dann gehört das Land dem Wind und den Vögeln. Ein Stück dauert etwa zwei Minuten, bei Normal schweigt die Kapelle also gut die Hälfte der Zeit. */
export const STILLE: Readonly<Record<Spielweise, Spanne>> = { selten: { von: 240, bis: 420 }, normal: { von: 90, bis: 180 }, durchgehend: { von: 3, bis: 7 } };
/** Ein Gefecht dauert nur ein paar Minuten, da wären zwei Minuten Stille die halbe Schlacht. */
const STILLE_IM_GEFECHT: Spanne = { von: 8, bis: 20 };
/** So lange ruht eine Melodie, bevor sie wiederkommen darf, in Sekunden */
export const SPERRE = 15 * 60;
/** Je höher, desto ernster. Wird es ernster, wechselt die Musik gleich, sonst am Ende des Teils. */
const ERNST: Readonly<Record<Lage, number>> = { aufbau: 0, nacht: 0, sorge: 1, krise: 2, gefecht: 3, nachdemgefecht: 3 };

export const passt = (name: Stueckname, lage: Lage): boolean => stueck(name).lagen.includes(lage);
/** Ist `hin` ernster als `her`? Tag und Nacht sind gleich ernst, denn sie wechseln alle Minuten. Das ist kein Grund, ein Stück abzubrechen. */
export const ernster = (her: Lage, hin: Lage): boolean => ERNST[hin] > ERNST[her];
/** Wird es ernster, wartet niemand auf den Schluss. Hinein ins Gefecht und wieder heraus geht es auch sofort. */
export const eilt = (her: Lage, hin: Lage): boolean => her !== hin && (ernster(her, hin) || Math.max(ERNST[her], ERNST[hin]) === 3);
/** Was die Kapelle aus der Pause holt: erst eine Krise und alles ums Gefecht. Eine Sorge wartet, sonst bliebe in einer bewegten Partie kaum Stille. */
export const weckt = (her: Lage, hin: Lage): boolean => her !== hin && ERNST[hin] >= 2 && !ernster(hin, her);

export class Programm {
  /** Wann jedes Stück zuletzt angefangen hat und wie oft es schon dran war */
  private readonly gehoert = new Map<Stueckname, { wann: number; oft: number }>();
  private letztes: Stueckname | null = null;
  constructor(private readonly w: Wuerfel) {}

  /**
   * Wählt ein Stück zur Lage. Was in der letzten Viertelstunde dran war, bleibt liegen, und erst wenn alle gleich oft dran waren, beginnt eine neue Runde. Ist alles gespielt, ist null die Antwort: Dann bleibt es noch still.
   * Nur wer durchgehend Musik will und mitten im Gefecht kommt das, was am längsten her ist, aber nie zweimal hintereinander.
   */
  waehle(lage: Lage, jetzt: number, weise: Spielweise): Stueckname | null {
    const her = (n: Stueckname): number => jetzt - (this.gehoert.get(n)?.wann ?? -Infinity), oft = (n: Stueckname): number => this.gehoert.get(n)?.oft ?? 0, da = NAMEN.filter(n => passt(n, lage)), bereit = da.filter(n => her(n) >= SPERRE), frei = bereit.filter(n => oft(n) === Math.min(...bereit.map(oft)));
    let name = frei.length ? frei[Math.floor(this.w() * frei.length)] : null;
    if (!name && (weise === 'durchgehend' || ERNST[lage] === 3)) name = da.filter(n => n !== this.letztes).sort((a, b) => her(b) - her(a))[0] ?? null;
    if (name) { this.gehoert.set(name, { wann: jetzt, oft: oft(name) + 1 }); this.letztes = name; }
    return name;
  }

  stille(lage: Lage, weise: Spielweise): number {
    const { von, bis } = ERNST[lage] === 3 && weise !== 'durchgehend' ? STILLE_IM_GEFECHT : STILLE[weise];
    return von + this.w() * (bis - von);
  }
}
