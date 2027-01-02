import type { Kriegsbildlage, Kriegsmeldung } from '../../feldzugsicht';
import { klangZumFunk } from '../../klang/lage';
import type { Leitstand } from '../leitstand';

/** Zwischen zwei fernen Schüssen, in Sekunden: mindestens und so viel mehr */
const PAUSE = [1.8, 4.5] as const;

/** Was der Krieg hören lässt: Funk, Sirene und ein fernes Grollen, solange ein Kampf im Bild ist. Jeder Klang steht auch als Zeile im Funk. */
export class Kriegston {
  private heulte = -1; private naechster = 0;
  constructor(private readonly leitstand: Leitstand) {}
  vergiss(): void { this.heulte = -1; }

  melde(neu: readonly Kriegsmeldung[]): void {
    const { ton, lage: { zeit: { monat } } } = this.leitstand, was = klangZumFunk(neu, monat !== this.heulte);
    if (was === 'sirene') this.heulte = monat;
    if (was) ton.spiele(was);
  }
  grolle(lage: Kriegsbildlage, jetzt: number): void {
    const { leitstand: l } = this, { kamera } = l;
    if (jetzt < this.naechster || !l.laeuft || l.verdeckt || l.menue.offen) return;
    this.naechster = jetzt + (PAUSE[0] + Math.random() * PAUSE[1]) * 1000;
    const da = lage.orte.filter(o => o.umkaempft).map(o => kamera.aufSchirm(o.ort[0], 0.3, o.ort[1])).filter(p => p.vorn && p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight), p = da[Math.floor(Math.random() * da.length)];
    if (p) l.ton.spiele(Math.random() < 0.7 ? 'geschuetz' : 'einschlag', { laut: 0.55, fern: 0.6 + kamera.weite * 0.4, seite: (p.x / innerWidth * 2 - 1) * 0.7 });
  }
}
