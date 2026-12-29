import { Group, Matrix4, MeshStandardMaterial } from 'three';
import type { Kuriosum } from '../schnittstelle';
import { HOLZ, WEISS } from './bauteile';
import { Schwarm } from './leben';
import { Modell } from './modell';
import type { Relief } from './relief';

/**
 * Was die Karte über ein Easter Egg wissen muss. `haus` ist 0 oder die Nummer des Hauses auf dem Feld, dann gehört das Bild rund um dieses Haus.
 * Steigt `klicks`, hat gerade jemand draufgehauen, etwa auf das Fass.
 */
export interface Kuriosbild { name: Kuriosum; feld: number; haus: number; klicks: number }

/** Schlichte Tafel an einem Pfahl. Platzhalter für alle, bis jedes Ei sein eigenes Modell hat. */
const tafel = (): Modell => new Modell().quader(0, 0, 0, 0.035, 0.34, 0.035, HOLZ).quader(0, 0.24, 0.026, 0.34, 0.17, 0.02, WEISS);

/** Easter Eggs auf der Karte. Sie werfen keinen Schatten und werden auf keiner Grafikstufe ausgedünnt. */
export class Fundstuecke {
  readonly gruppe = new Group();
  private readonly tafeln = new Schwarm(this.gruppe, tafel().geometrie(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 8, false);

  constructor(private readonly relief: Relief, private readonly breite: number) {}

  zeichne(liste: readonly Kuriosbild[]): void {
    this.tafeln.beginne();
    // Was rund um ein Haus gehört, hat noch kein Modell.
    for (const { feld, haus } of liste) if (!haus) { const x = feld % this.breite, y = Math.floor(feld / this.breite); this.tafeln.setze(M.makeTranslation(x, this.relief.gehhoehe(x, y), y)); }
    this.tafeln.beende();
  }
}
const M = new Matrix4();
