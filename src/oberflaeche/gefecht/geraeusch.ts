import type { Geraeusch } from '../../klang/geraeusche';
import type { Ereignis, Punkt, Schlussbericht } from '../../schlachtsicht';

/** Sekunden, die zwischen zwei gleichen Geräuschen mindestens liegen, und wie viele zusammen höchstens in eine Sekunde passen. Sonst wird aus einem Gefecht ein Geknatter. */
export const KLANGREGEL = { abstand: { gewehr: 0.45, geschuetz: 0.8, einschlag: 0.5, schutt: 1.5 } as Partial<Record<Geraeusch, number>>, jeSekunde: 4 };
export interface Klang { was: Geraeusch; laut: number; seite: number; fern: number }
/** Wo etwas im Bild liegt: `seite` -1 links bis 1 rechts, `fern` 0 nah bis 1 weit */
export type Gehoer = (p: Punkt) => { seite: number; fern: number };

function klangZu(e: Ereignis, hoere: Gehoer): Klang | null {
  switch (e.art) {
    case 'salve': return { was: e.womit === 'infanterie' ? 'gewehr' : 'geschuetz', laut: e.womit === 'infanterie' ? 1 : 0.75, ...hoere(e.wo) };
    // Wer die Geschütze nicht sieht, hört sie nur von fern und aus keiner Richtung.
    case 'abschuss': return { was: 'geschuetz', laut: e.wo ? 1 : 0.6, ...(e.wo ? hoere(e.wo) : { seite: 0, fern: 1 }) };
    case 'einschlag': return { was: 'einschlag', laut: 1, ...hoere(e.wo) };
    case 'einsturz': return { was: e.was === 'bruecke' ? 'einschlag' : 'schutt', laut: 1, ...hoere(e.wo) };
    case 'funk': return null;
  }
}
/** Wählt aus, was von einem Schritt zu hören ist: das Nächste zuerst, nie zu dicht. */
export class Klangwahl {
  private readonly zuletzt = new Map<Geraeusch, number>();
  private juengste: number[] = [];
  waehle(liste: readonly Ereignis[], uhr: number, hoere: Gehoer): Klang[] {
    const { abstand, jeSekunde } = KLANGREGEL;
    this.juengste = this.juengste.filter(t => uhr - t < 1);
    return liste.map(e => klangZu(e, hoere)).filter(k => k !== null).sort((a, b) => a.fern - b.fern).filter(k => {
      if (this.juengste.length >= jeSekunde || uhr - (this.zuletzt.get(k.was) ?? -Infinity) < (abstand[k.was] ?? 0.5)) return false;
      this.zuletzt.set(k.was, uhr); this.juengste.push(uhr);
      return true;
    });
  }
}
/** Jubel nur, wenn in der Stadt niemand umkam. Neben der Zeile mit den Opfern bleibt es sonst still. */
export const jubelt = (b: Pick<Schlussbericht, 'gewonnen' | 'preis'> | null): boolean => !!b && b.gewonnen && !b.preis.opfer;
/** Nur der Zug pfeift, alles andere knackt im Funk. */
export const funkklang = (art: string): Geraeusch => art === 'entsatz' || art === 'keinZug' ? 'pfiff' : 'funk';
