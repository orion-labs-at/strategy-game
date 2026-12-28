/* Schmuck für die Darstellung. Hat nichts mit dem Zufall der Spiellogik zu tun. */

/** Feste Zahl von 0 bis 1 je Ort: gleiche Eingabe, gleiches Bild */
export function streu(x: number, y: number, z = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const GROESSE = 256;

/** Vorberechnetes, nahtlos wiederholbares Rauschen mit mehreren Lagen, Werte -1 bis 1 */
export function rauschtafel(zelle: number, lagen: number, saat: number): (x: number, y: number) => number {
  const tafel = new Float32Array(GROESSE * GROESSE);
  let staerke = 1, summe = 0;
  for (let l = 0, z = zelle; l < lagen && z >= 1; l++, z /= 2) {
    const n = GROESSE / z;
    for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
      const gx = x / z, gy = y / z, x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const k = (a: number, b: number) => streu(a % n, b % n, saat + l);
      const wert = (k(x0, y0) * (1 - u) + k(x0 + 1, y0) * u) * (1 - v) + (k(x0, y0 + 1) * (1 - u) + k(x0 + 1, y0 + 1) * u) * v;
      tafel[y * GROESSE + x] += (wert * 2 - 1) * staerke;
    }
    summe += staerke;
    staerke *= 0.55;
  }
  for (let i = 0; i < tafel.length; i++) tafel[i] /= summe;
  return (x, y) => tafel[((y & 255) << 8) | (x & 255)];
}
