import { Group } from 'three';
import type { Kriegsauftrag, Kriegsbildlage } from '../../feldzugsicht';
import type { Karte } from '../../schnittstelle';
import type { Grafikstufe } from '../grafikstufen';
import type { Kamera } from '../kamera';
import type { Licht } from '../licht';
import type { Relief } from '../relief';
import type { Kasten } from '../schilder';

/** Der Krieg auf der Landkarte. Noch eine leere Hülle: Sie legt nur fest, wie die Bühne ihn anspricht. */
export class Kriegsbild {
  readonly gruppe = new Group();
  constructor(_relief: Relief, _karte: Karte, _licht: Licht, _stufe: Grafikstufe) {}
  /** Baut nur neu, was sich mit `lage.stand` geändert hat. Bezahlt höchstens ein Drittel je Bild */
  stelle(_lage: Kriegsbildlage): void {}
  zeichne(_a: Kriegsauftrag, _uhr: number, _weite: number, _nacht: number): void {}
  /** Zeichnet Schilder auf die vorhandene zweite Leinwand und meldet belegte Flächen */
  schilder(_c: CanvasRenderingContext2D, _kamera: Kamera, _a: Kriegsauftrag, _verdeckt: readonly Kasten[]): Kasten[] { return []; }
  /** CSS-Pixel. Schilder zählen mit */
  treffer(_x: number, _y: number): { ort: number; gruppe: number | null } | null { return null; }
  gibFrei(): void {}
}
