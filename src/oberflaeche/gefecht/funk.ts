import type { Funkspruch } from '../../schlachtsicht';

/** Sekunden: Abstand zweier Zettel, wie lange einer liegen bleibt und wie lange eine Meldung warten darf, bevor sie veraltet ist. Dazu, wie viele zugleich liegen */
export const FUNKREGEL = { abstand: 4, liegt: 11, wartet: 9, zugleich: 2 };
export interface Zettel { nr: number; spruch: Funkspruch; bis: number }

/** Lässt Meldungen nacheinander auf den Tisch, Wichtiges zuerst. Die Uhr läuft nur, solange das Gefecht läuft, und nicht schneller bei doppeltem Tempo. */
export class Funktisch {
  zettel: readonly Zettel[] = [];
  private warten: { spruch: Funkspruch; seit: number }[] = [];
  private uhr = 0;
  private frei = 0;
  private nr = 0;

  kommt(spruch: Funkspruch): void { this.warten.push({ spruch, seit: this.uhr }); }
  /** Gibt den Spruch zurück, der gerade neu auf dem Tisch liegt */
  vergehe(sekunden: number): Funkspruch | null {
    this.uhr += sekunden;
    if (this.zettel.some(z => z.bis <= this.uhr)) this.zettel = this.zettel.filter(z => z.bis > this.uhr);
    this.warten = this.warten.filter(w => this.uhr - w.seit <= FUNKREGEL.wartet);
    if (this.uhr < this.frei || !this.warten.length) return null;
    const w = this.warten.reduce((a, b) => b.spruch.rang < a.spruch.rang ? b : a);
    // Was genauso schon wartet oder noch daliegt, kommt nicht zweimal.
    this.warten = this.warten.filter(x => x.spruch.text !== w.spruch.text);
    if (this.zettel.some(z => z.spruch.text === w.spruch.text)) return null;
    this.frei = this.uhr + FUNKREGEL.abstand;
    this.zettel = [...this.zettel, { nr: this.nr++, spruch: w.spruch, bis: this.uhr + FUNKREGEL.liegt }].slice(-FUNKREGEL.zugleich);
    return w.spruch;
  }
}
