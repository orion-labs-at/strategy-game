import { KARTENBREITE as N } from '../werte/karte';
import { KACHEL_B, KACHEL_H, nachWelt, type Punkt } from './iso';

export const ZOOM = { min: 0.4, max: 2.6, start: 1.15 };

/** Blick auf die Karte. x und y sind der Weltpunkt in der Bildmitte. */
export class Kamera {
  x = 0;
  y = 0;
  zoom = ZOOM.start;
  breite = 1;
  hoehe = 1;
  private zielZoom = ZOOM.start;
  /** Punkt, der beim Zoomen unter dem Mauszeiger bleibt */
  private anker: { schirm: Punkt; welt: Punkt } | null = null;

  schirmZuWelt(sx: number, sy: number): Punkt {
    return { x: this.x + (sx - this.breite / 2) / this.zoom, y: this.y + (sy - this.hoehe / 2) / this.zoom };
  }

  weltZuSchirm(wx: number, wy: number): Punkt {
    return { x: (wx - this.x) * this.zoom + this.breite / 2, y: (wy - this.y) * this.zoom + this.hoehe / 2 };
  }

  verschiebe(dx: number, dy: number): void {
    this.anker = null;
    this.zielZoom = this.zoom;
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.begrenze();
  }

  zoome(faktor: number, sx = this.breite / 2, sy = this.hoehe / 2): void {
    this.zielZoom = Math.min(ZOOM.max, Math.max(ZOOM.min, this.zielZoom * faktor));
    this.anker = { schirm: { x: sx, y: sy }, welt: this.schirmZuWelt(sx, sy) };
  }

  springeZu(x: number, y: number): void {
    const m = nachWelt(x, y);
    this.anker = null;
    this.x = m.x;
    this.y = m.y;
  }

  aktualisiere(sekunden: number, ruhig: boolean): void {
    if (Math.abs(this.zielZoom - this.zoom) < 0.001) return;
    this.zoom += (this.zielZoom - this.zoom) * (ruhig ? 1 : 1 - Math.exp(-sekunden * 16));
    if (this.anker) {
      const { schirm, welt } = this.anker;
      this.x = welt.x - (schirm.x - this.breite / 2) / this.zoom;
      this.y = welt.y - (schirm.y - this.hoehe / 2) / this.zoom;
      this.begrenze();
    }
  }

  private begrenze(): void {
    this.x = Math.min((N * KACHEL_B) / 2, Math.max((-N * KACHEL_B) / 2, this.x));
    this.y = Math.min(N * KACHEL_H, Math.max(0, this.y));
  }
}
