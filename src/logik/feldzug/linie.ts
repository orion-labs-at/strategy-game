/* Die Linie zwischen den Seiten folgt aus dem Besitz der Orte: Wer näher daran liegt, dem gehört das Land. Reine Rechnung, ohne Browser. */
import { laenge } from '../felder';

export type Punkt = readonly [number, number];
export interface Punktort { x: number; y: number; wir: boolean }
const RASTER = 0.25;
/** Linien zwischen eigenem und fremdem Land. Der Gegner liegt in Laufrichtung immer links. `land` sagt, ob ein Punkt zur Heimat gehört. */
export function linien(orte: readonly Punktort[], fenster: readonly [number, number, number, number], land: (x: number, y: number) => boolean): Punkt[][] {
  const [x0, y0, x1, y1] = fenster, breit = Math.round((x1 - x0) / RASTER), hoch = Math.round((y1 - y0) / RASTER);
  /** Über 0 ist es unser Land */
  const wert = (x: number, y: number): number => { let wir = 99, die = 99; for (const o of orte) { const d = laenge(o.x - x, o.y - y); if (o.wir) wir = Math.min(wir, d); else die = Math.min(die, d); } return die - wir || 1e-6; };
  const w: number[] = []; for (let j = 0; j <= hoch; j++) for (let i = 0; i <= breit; i++) w.push(wert(x0 + i * RASTER, y0 + j * RASTER));
  /* Jede Zelle gibt ein kurzes Stück von Kante zu Kante. Eine Kante ist eine Zahl, waagrecht gerade, senkrecht ungerade. So treffen sich Nachbarn immer. */
  const nach = new Map<number, number>(), ort = new Map<number, Punkt>(), hatVor = new Set<number>(), kante = (i: number, j: number, senkrecht: 0 | 1): number => (j * 1000 + i) * 2 + senkrecht;
  for (let j = 0; j < hoch; j++) for (let i = 0; i < breit; i++) {
    const ecken = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, kanten = [kante(i, j, 0), kante(i + 1, j, 1), kante(i, j + 1, 0), kante(i, j, 1)], rein: number[] = [], raus: number[] = [];
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = ecken[k], [bx, by] = ecken[(k + 1) % 4], a = w[ay * (breit + 1) + ax], b = w[by * (breit + 1) + bx]; if (a > 0 === b > 0) continue;
      const t = a / (a - b); ort.set(kanten[k], [x0 + (ax + (bx - ax) * t) * RASTER, y0 + (ay + (by - ay) * t) * RASTER]); (a > 0 ? rein : raus).push(kanten[k]);
    }
    if (land(x0 + (i + 0.5) * RASTER, y0 + (j + 0.5) * RASTER)) rein.forEach((k, n) => { nach.set(k, raus[n]); hatVor.add(raus[n]); });
  }
  const fertig: Punkt[][] = [], laufe = (k: number): void => { const l = [ort.get(k)!]; for (let n = nach.get(k); n !== undefined; k = n, n = nach.get(k)) { nach.delete(k); l.push(ort.get(n)!); } if (l.length > 6) fertig.push(glatt(l).filter(p => land(...p))); };
  for (const k of [...nach.keys()]) if (!hatVor.has(k)) laufe(k);
  for (const k of [...nach.keys()]) if (nach.has(k)) laufe(k);
  return fertig.filter(l => l.length > 1);
}
/** Mittelt über sieben Punkte und behält jeden vierten. Den Rest rundet die Kurve im Bild. */
const glatt = (l: readonly Punkt[]): Punkt[] => l.map((p, i): Punkt => {
  if (!i || i === l.length - 1) return p;
  const da = l.slice(Math.max(0, i - 3), i + 4); return [da.reduce((n, q) => n + q[0], 0) / da.length, da.reduce((n, q) => n + q[1], 0) / da.length];
}).filter((_, i) => i % 4 === 0 || i === l.length - 1);
