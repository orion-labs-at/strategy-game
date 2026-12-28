import { GELAENDE, type Karte } from '../schnittstelle';

/** Höhe des Wasserspiegels. Alles darunter ist nass. */
export const WASSERSPIEGEL = 0;
/** Fahrbahnhöhe einer Brücke */
export const BRUECKENHOEHE = 0.34;

const glatt = (t: number): number => t * t * (3 - 2 * t);
const klemme = (w: number, von: number, bis: number): number => Math.min(bis, Math.max(von, w));

/** Fester Zufallswert 0 bis 1 für ein Gitterfeld. Nur fürs Aussehen, nie für Regeln. */
export function streu(x: number, y: number, n = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(n | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Weiches Rauschen, 0 bis 1 */
export function rausch(x: number, y: number, n = 0): number {
  const x0 = Math.floor(x), y0 = Math.floor(y), u = glatt(x - x0), v = glatt(y - y0);
  return (streu(x0, y0, n) * (1 - u) + streu(x0 + 1, y0, n) * u) * (1 - v) + (streu(x0, y0 + 1, n) * (1 - u) + streu(x0 + 1, y0 + 1, n) * u) * v;
}

const GRUND: Record<number, number> = {
  [GELAENDE.wasser]: -0.95, [GELAENDE.fluss]: -0.36, [GELAENDE.strand]: 0.09,
  [GELAENDE.gras]: 0.22, [GELAENDE.wald]: 0.22, [GELAENDE.gebirge]: 0.4,
};

/**
 * Macht aus den Feldern der Karte eine Landschaft mit Höhen. Feldmitten liegen auf ganzen
 * Zahlen. Genau dort stimmt die Höhe mit dem eigenen Gelände überein, deshalb stehen
 * Gebäude neben einem Berg nie schief im Hang.
 */
export class Relief {
  readonly breite: number;
  private grund: Float32Array;
  private berg: Float32Array;
  private huegel: Float32Array;
  private bruecke: Float32Array;

  constructor(karte: Karte) {
    const n = this.breite = karte.breite, art = (x: number, y: number) => karte.gelaende[klemme(y, 0, n - 1) * n + klemme(x, 0, n - 1)];
    this.grund = new Float32Array(n * n);
    this.berg = new Float32Array(n * n);
    this.huegel = new Float32Array(n * n);
    this.bruecke = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const f = y * n + x, g = art(x, y);
      this.grund[f] = GRUND[g];
      let nachbarn = 0, nass = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const a = art(x + dx, y + dy);
        if (a === GELAENDE.gebirge) nachbarn++;
        if (a === GELAENDE.wasser || a === GELAENDE.fluss) nass++;
      }
      this.berg[f] = g === GELAENDE.gebirge ? 0.4 + nachbarn * 0.165 : 0;
      this.huegel[f] = nass || g === GELAENDE.strand ? 0 : 1;
    }
    this.setzeBruecken(karte);
  }

  /** Nach jeder Kartenänderung aufrufen. Nur Brücken ändern sich im Lauf einer Partie. */
  setzeBruecken(karte: Karte): void {
    for (let f = 0; f < this.bruecke.length; f++) this.bruecke[f] = karte.weg[f] && karte.gelaende[f] === GELAENDE.fluss ? 1 : 0;
  }

  private zwischen(a: Float32Array, x: number, y: number): number {
    const n = this.breite, xx = klemme(x, 0, n - 1), yy = klemme(y, 0, n - 1);
    const x0 = Math.min(n - 2, Math.floor(xx)), y0 = Math.min(n - 2, Math.floor(yy)), u = glatt(xx - x0), v = glatt(yy - y0), i = y0 * n + x0;
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (a[i + n] * (1 - u) + a[i + n + 1] * u) * v;
  }

  hoehe(x: number, y: number): number {
    const berg = this.zwischen(this.berg, x, y);
    let h = this.zwischen(this.grund, x, y) + this.zwischen(this.huegel, x, y) * rausch(x / 6, y / 6, 11) * 0.42;
    if (berg > 0.01) {
      const grat = 1 - Math.abs(2 * rausch(x * 0.95, y * 0.95, 21) - 1), fein = 1 - Math.abs(2 * rausch(x * 2.4, y * 2.4, 22) - 1);
      h += berg * (0.3 + 0.75 * grat * grat + 0.25 * fein);
    }
    return h;
  }

  /** Höhe, auf der jemand geht: am Boden oder auf der Brücke */
  gehhoehe(x: number, y: number): number {
    const boden = this.hoehe(x, y), b = Math.min(1, this.zwischen(this.bruecke, x, y) * 2.2);
    return b ? boden + (Math.max(boden, BRUECKENHOEHE) - boden) * b : boden;
  }
}
