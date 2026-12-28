import { ton } from './farben';

type P3 = [u: number, v: number, h: number];

/**
 * Zeichnet einfache Körper in Schrägansicht. u zeigt nach rechts unten, v nach links unten,
 * h nach oben in Bildpunkten. Ein Feld reicht von -0,5 bis 0,5. Das Licht kommt von links.
 */
export class Baukasten {
  constructor(readonly c: CanvasRenderingContext2D) {}

  ort(u: number, v: number, h = 0): [number, number] {
    return [(u - v) * 32, (u + v) * 16 - h];
  }

  flaeche(punkte: P3[], farbe: string): void {
    const c = this.c;
    c.beginPath();
    punkte.forEach((p, i) => { const [x, y] = this.ort(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.closePath();
    c.fillStyle = c.strokeStyle = farbe;
    c.fill();
    // Hauchdünner Rand in gleicher Farbe schließt die Fugen zwischen den Flächen.
    c.lineWidth = 0.4;
    c.stroke();
  }

  quader(u0: number, v0: number, u1: number, v1: number, h0: number, h1: number, farbe: string, oben = ton(farbe, 0.16)): void {
    this.flaeche([[u0, v1, h0], [u1, v1, h0], [u1, v1, h1], [u0, v1, h1]], farbe);
    this.flaeche([[u1, v0, h0], [u1, v1, h0], [u1, v1, h1], [u1, v0, h1]], ton(farbe, -0.27));
    this.flaeche([[u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1]], oben);
  }

  /** Satteldach. `first` nennt die Richtung, in der der First läuft. */
  satteldach(u0: number, v0: number, u1: number, v1: number, h0: number, h1: number, farbe: string, giebel: string, first: 'u' | 'v'): void {
    const ue = 0.035;
    if (first === 'u') {
      const m = (v0 + v1) / 2;
      this.flaeche([[u0 - ue, v0 - ue, h0 - 1], [u1 + ue, v0 - ue, h0 - 1], [u1 + ue, m, h1], [u0 - ue, m, h1]], ton(farbe, -0.3));
      this.flaeche([[u1, v0, h0], [u1, v1, h0], [u1, m, h1 - 1]], ton(giebel, -0.27));
      this.flaeche([[u0 - ue, v1 + ue, h0 - 1], [u1 + ue, v1 + ue, h0 - 1], [u1 + ue, m, h1], [u0 - ue, m, h1]], farbe);
    } else {
      const m = (u0 + u1) / 2;
      this.flaeche([[u0 - ue, v0 - ue, h0 - 1], [u0 - ue, v1 + ue, h0 - 1], [m, v1 + ue, h1], [m, v0 - ue, h1]], ton(farbe, 0.12));
      this.flaeche([[u0, v1, h0], [u1, v1, h0], [m, v1, h1 - 1]], giebel);
      this.flaeche([[u1 + ue, v0 - ue, h0 - 1], [u1 + ue, v1 + ue, h0 - 1], [m, v1 + ue, h1], [m, v0 - ue, h1]], ton(farbe, -0.22));
    }
  }

  zylinder(u: number, v: number, r: number, h0: number, h1: number, farbe: string, oben = ton(farbe, 0.2), rOben = r): void {
    const c = this.c, [x, y0] = this.ort(u, v, h0), y1 = y0 - (h1 - h0), k = Math.SQRT2;
    const a = r * 32 * k, b = r * 16 * k, a1 = rOben * 32 * k, b1 = rOben * 16 * k;
    const g = c.createLinearGradient(x - a, 0, x + a, 0);
    g.addColorStop(0, farbe); g.addColorStop(0.3, ton(farbe, 0.18)); g.addColorStop(1, ton(farbe, -0.42));
    c.beginPath();
    c.moveTo(x - a1, y1);
    c.lineTo(x - a, y0);
    c.ellipse(x, y0, a, b, 0, Math.PI, 0, true);
    c.lineTo(x + a1, y1);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.beginPath();
    c.ellipse(x, y1, a1, b1, 0, 0, Math.PI * 2);
    c.fillStyle = oben;
    c.fill();
  }

  /** Öffnung in einer linken (v fest) oder rechten Wand (u fest) */
  oeffnung(seite: 'links' | 'rechts', wand: number, a0: number, a1: number, h0: number, h1: number, farbe: string): void {
    this.flaeche(seite === 'links'
      ? [[a0, wand, h0], [a1, wand, h0], [a1, wand, h1], [a0, wand, h1]]
      : [[wand, a0, h0], [wand, a1, h0], [wand, a1, h1], [wand, a0, h1]], farbe);
  }

  linie(punkte: P3[], farbe: string, breite: number): void {
    const c = this.c;
    c.beginPath();
    punkte.forEach((p, i) => { const [x, y] = this.ort(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.strokeStyle = farbe;
    c.lineWidth = breite;
    c.lineCap = c.lineJoin = 'round';
    c.stroke();
  }

  /** Schatten nach rechts, passend zum Licht von links */
  schatten(u0: number, v0: number, u1: number, v1: number, hoehe: number): void {
    const s = hoehe / 70;
    this.flaeche([[u0, v0, 0], [u0 + s * 0.4, v0 - s, 0], [u1 + s * 0.4, v0 - s, 0], [u1 + s * 0.4, v1 - s, 0], [u1, v1, 0], [u0, v1, 0]], 'rgba(28,34,22,0.26)');
  }

  fahne(u: number, v: number, h: number, farbe: string, laenge = 12): void {
    const c = this.c, [x, y] = this.ort(u, v, h);
    this.linie([[u, v, h - 22], [u, v, h + 1]], '#e8e2d2', 1.1);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + laenge * 0.35, y - 2.4, x + laenge * 0.6, y + 0.4);
    c.quadraticCurveTo(x + laenge * 0.8, y + 2.2, x + laenge, y + 1);
    c.lineTo(x + laenge, y + 7.6);
    c.quadraticCurveTo(x + laenge * 0.8, y + 9, x + laenge * 0.6, y + 7);
    c.quadraticCurveTo(x + laenge * 0.35, y + 4.4, x, y + 6.8);
    c.closePath();
    c.fillStyle = farbe;
    c.fill();
  }
}
