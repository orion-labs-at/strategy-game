import { FELDER, type Partie } from '../logik';
import { GELAENDE, KARTENBREITE as N, ROHSTOFF } from '../werte/karte';
import { rgb } from './farben';
import { KACHEL_B, KACHEL_H } from './iso';
import { rauschtafel } from './muster';

/** Bildpunkte je Feld in der Bodentextur */
const FEIN = 24;

const F = {
  tief: rgb('#2b5a66'), flach: rgb('#5f9f9b'), gischt: rgb('#dfe8d6'),
  sand: rgb('#d8c391'), wiese: rgb('#93a55c'), wiese2: rgb('#7f9650'), acker: rgb('#a9ab62'),
  waldboden: rgb('#5d7843'), fels: rgb('#968e7e'), rost: rgb('#a2623c'), oel: rgb('#2b2621'),
};
export const WASSER_TIEF = '#2b5a66';

/**
 * Malt den Boden einmal als Draufsicht. Beim Zeichnen wird das Bild nur noch gekippt.
 * Die Übergänge zwischen den Geländearten sind weich, damit man keine Rauten sieht.
 */
export function maleBoden(p: Partie): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  bild.width = bild.height = N * FEIN;
  const c = bild.getContext('2d')!, daten = c.createImageData(bild.width, bild.height), px = daten.data;

  const feld = (f: (i: number) => boolean) => Float32Array.from({ length: FELDER }, (_, i) => f(i) ? 1 : 0);
  const land = feld(i => p.gelaende[i] !== GELAENDE.wasser), sand = feld(i => p.gelaende[i] === GELAENDE.strand);
  const wald = feld(i => p.gelaende[i] === GELAENDE.wald), fels = feld(i => p.gelaende[i] === GELAENDE.gebirge);
  const erz = feld(i => p.rohstoff[i] === ROHSTOFF.erz), oel = feld(i => p.rohstoff[i] === ROHSTOFF.oel);
  const naehe = weich(weich(weich(land)));
  const grob = rauschtafel(64, 5, 3), fein = rauschtafel(8, 4, 17);

  for (let py = 0, o = 0; py < bild.height; py++) {
    for (let pxl = 0; pxl < bild.width; pxl++, o += 4) {
      const n1 = grob(pxl, py), n2 = fein(pxl, py), n3 = grob(pxl * 3 + 91, py * 3 + 37);
      // Feldkoordinate, an den Rändern vom Rauschen leicht verzogen
      const x = Math.min(N - 1, Math.max(0, (pxl + 0.5) / FEIN - 0.5 + n3 * 0.22));
      const y = Math.min(N - 1, Math.max(0, (py + 0.5) / FEIN - 0.5 + n1 * 0.22));
      const x0 = Math.min(N - 2, x | 0), y0 = Math.min(N - 2, y | 0), i = y0 * N + x0;
      const fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const a = (1 - u) * (1 - v), b = u * (1 - v), d = (1 - u) * v, e = u * v;
      const an = (t: Float32Array) => t[i] * a + t[i + 1] * b + t[i + N] * d + t[i + N + 1] * e;

      const l = an(land);
      let r: number, g: number, bl: number;
      if (l < 0.5) {
        const nah = Math.min(1, an(naehe) * 1.5 + l * 0.35);
        [r, g, bl] = mische(F.tief, F.flach, nah * nah);
        const gischt = l > 0.42 ? (l - 0.42) / 0.08 : 0;
        [r, g, bl] = mische([r, g, bl], F.gischt, gischt * 0.55);
      } else {
        const boden = n1 > 0 ? mische(F.wiese, F.acker, Math.min(1, n1 * 1.6)) : mische(F.wiese, F.wiese2, Math.min(1, -n1 * 2));
        const w = kante(an(wald), 0.42 + n2 * 0.2), s = Math.max(kante(an(sand), 0.45 + n2 * 0.15), kante(1 - l, 0.33));
        const fl = kante(an(fels), 0.45 + n2 * 0.2), er = kante(an(erz), 0.55 + n2 * 0.35), oe = kante(an(oel), 0.62 + n2 * 0.5);
        [r, g, bl] = mische(boden, F.waldboden, w);
        [r, g, bl] = mische([r, g, bl], F.sand, s);
        [r, g, bl] = mische([r, g, bl], F.fels, fl);
        [r, g, bl] = mische([r, g, bl], F.rost, er * 0.75);
        [r, g, bl] = mische([r, g, bl], F.oel, oe * 0.9);
        const korn = 1 + n2 * 0.11;
        r *= korn; g *= korn; bl *= korn;
      }
      px[o] = r; px[o + 1] = g; px[o + 2] = bl; px[o + 3] = 255;
    }
  }
  c.putImageData(daten, 0, 0);
  return bild;
}

const mische = (a: number[], b: number[], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const kante = (wert: number, schwelle: number): number => Math.min(1, Math.max(0, (wert - schwelle) / 0.12 + 0.5));

function weich(t: Float32Array): Float32Array {
  return t.map((_, i) => {
    const x = i % N, y = Math.floor(i / N);
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (x + dx < 0 || y + dy < 0 || x + dx >= N || y + dy >= N) continue;
      s += t[i + dy * N + dx];
      n++;
    }
    return s / n;
  });
}

/** Zeichnet die Draufsicht gekippt in Weltkoordinaten. */
export function zeichneBoden(c: CanvasRenderingContext2D, boden: HTMLCanvasElement): void {
  c.save();
  const b = KACHEL_B / 2 / FEIN, h = KACHEL_H / 2 / FEIN;
  // Feldmitte (0,0) liegt im Bild bei (FEIN/2, FEIN/2).
  c.transform(b, h, -b, h, 0, -KACHEL_H / 2);
  c.drawImage(boden, 0, 0);
  c.restore();
}
