/** Größe eines Feldes bei Zoom 1 */
export const KACHEL_B = 64;
export const KACHEL_H = 32;

export interface Punkt { x: number; y: number }

/** Feldkoordinaten (auch Bruchteile) in Weltpunkte. Die Feldmitte liegt auf ganzen Zahlen. */
export const nachWelt = (x: number, y: number): Punkt => ({ x: ((x - y) * KACHEL_B) / 2, y: ((x + y) * KACHEL_H) / 2 });
export const vonWelt = (wx: number, wy: number): Punkt => ({ x: wy / KACHEL_H + wx / KACHEL_B, y: wy / KACHEL_H - wx / KACHEL_B });

/** Raute eines Feldes als Pfad, `rand` rückt die Kanten nach innen */
export function raute(c: CanvasRenderingContext2D, x: number, y: number, rand = 0): void {
  const m = nachWelt(x, y), b = KACHEL_B / 2 - rand * 2, h = KACHEL_H / 2 - rand;
  c.beginPath();
  c.moveTo(m.x, m.y - h);
  c.lineTo(m.x + b, m.y);
  c.lineTo(m.x, m.y + h);
  c.lineTo(m.x - b, m.y);
  c.closePath();
}
