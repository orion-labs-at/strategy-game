import type { Ray } from 'three';
import type { Kamera } from './kamera';
import type { Relief } from './relief';

/** Über dem höchsten Gipfel braucht kein Sehstrahl zu suchen. */
const GIPFEL = 3.6, SCHRITTWEITE = 0.12, SICHTWEITE = 400;
/** So viele der vier Punkte rund um die Feldmitte müssen treffen, damit ein ungenauer Klick noch gelingt. */
const GENUG = 3;

/** Länge des Sehstrahls, bis er auf den Boden trifft */
export function bisZumBoden(relief: Relief, { origin: o, direction: r }: Ray): number {
  let t = (o.y - GIPFEL) / -r.y;
  for (; t < SICHTWEITE; t += SCHRITTWEITE) {
    const y = o.y + r.y * t;
    if (y < -0.02 || y <= Math.max(0, relief.hoehe(o.x + r.x * t, o.z + r.z * t))) break;
  }
  return t;
}

/** Das Feld, auf dem der Sehstrahl landet, oder -1 */
export function feldAmBoden(relief: Relief, strahl: Ray, weit = bisZumBoden(relief, strahl)): number {
  const { origin: o, direction: r } = strahl, n = relief.breite, x = Math.round(o.x + r.x * weit), y = Math.round(o.z + r.z * weit);
  return x >= 0 && y >= 0 && x < n && y < n ? y * n + x : -1;
}

/** Trifft ein Klick auf dieses Feld auch wirklich dieses Feld? Ein Berg davor fängt ihn sonst ab. */
export function istTreffbar(relief: Relief, kamera: Kamera, feld: number): boolean {
  const n = relief.breite, x = feld % n, y = Math.floor(feld / n);
  const trifft = (dx: number, dy: number): boolean => { const s = kamera.aufSchirm(x + dx, relief.hoehe(x + dx, y + dy), y + dy); return feldAmBoden(relief, kamera.strahl(s.x, s.y)) === feld; };
  return trifft(0, 0) && [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]].filter(([dx, dy]) => trifft(dx, dy)).length >= GENUG;
}
