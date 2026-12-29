import { ton } from './farben';
import { Modell } from './modell';

/** Gemeinsame Farben und kleine Dinge, aus denen die Gebäudemodelle zusammengesetzt sind */
export type P = [number, number, number];

export const ZIEGEL = '#a85a3c', PUTZ = '#e9dcc0', HOLZ = '#8a6540', HOLZ_DUNKEL = '#5f4529', BETON = '#b9b4a6';
export const STAHL = '#5d6a70', GLAS = '#5b7f8c', LICHT = '#f2d489', TUER = '#4a3524', ERDE = '#8a7350', DACH = '#7a3f30', SCHIEFER = '#4e5960';
export const KUPFER = '#5f9483', PFLASTER = '#bdb29a', RUSS = '#3a332c', LAUB = '#6f9440', WEISS = '#f4ecd8';

/** Fahne an der Spitze eines Masts, weht nach +x */
export const fahne = (farbe: string): Modell => {
  const m = new Modell();
  for (const s of [1, -1]) {
    const f = (x0: number, x1: number, y0: number, y1: number, hex: string) =>
      s > 0 ? m.flaeche([x0, y0, 0.003], [x1, y0, 0.003], [x1, y1, 0.003], [x0, y1, 0.003], hex) : m.flaeche([x1, y0, -0.003], [x0, y0, -0.003], [x0, y1, -0.003], [x1, y1, -0.003], hex);
    f(0, 0.28, 0, 0.06, farbe); f(0, 0.28, 0.06, 0.12, WEISS); f(0, 0.28, 0.12, 0.18, farbe);
  }
  return m;
};

export const baum = (m: Modell, x: number, z: number, h = 0.3, hex = LAUB): void => { m.rohr(x, 0.02, z, 0.016, 0.012, h * 0.45, '#6a4c30', 4, '').klumpen(x, 0.02 + h * 0.3, z, h * 0.32, h * 0.7, hex, 6); };

/** Lattenzaun von Punkt zu Punkt */
export function zaun(m: Modell, x0: number, z0: number, x1: number, z1: number, n: number, hex: string, hoch = 0.075): void {
  for (let i = 0; i <= n; i++) m.quader(x0 + (x1 - x0) * i / n, 0.02, z0 + (z1 - z0) * i / n, 0.016, hoch, 0.016, hex);
  m.balken([x0, 0.02 + hoch * 0.72, z0], [x1, 0.02 + hoch * 0.72, z1], 0.011, hex);
  if (hoch > 0.09) m.balken([x0, 0.02 + hoch * 0.35, z0], [x1, 0.02 + hoch * 0.35, z1], 0.011, hex);
}

/** Rundlicher Kleinwagen der fünfziger Jahre, Blick nach +z */
export function auto(m: Modell, x: number, z: number, winkel: number, farbe: string, gross = 1): void {
  const g = gross, dunkel = ton(farbe, -0.45);
  m.bei(x, 0.02, z, winkel, () => {
    m.quader(0, 0.018 * g, 0, 0.078 * g, 0.034 * g, 0.17 * g, farbe).quader(0, 0.05 * g, -0.012 * g, 0.066 * g, 0.034 * g, 0.092 * g, '#7fa0a6', farbe).quader(0, 0.083 * g, -0.014 * g, 0.056 * g, 0.01 * g, 0.07 * g, farbe);
    m.quader(0, 0.03 * g, 0.088 * g, 0.05 * g, 0.016 * g, 0.012 * g, '#e8e4d8').quader(0, 0.022 * g, -0.088 * g, 0.07 * g, 0.012 * g, 0.01 * g, dunkel);
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.quader(a * 0.038 * g, 0, b * 0.052 * g, 0.018 * g, 0.034 * g, 0.036 * g, '#24211d');
  });
}

/** Kuh, Kopf nach +x. Der Fleck macht sie auch von weitem erkennbar. */
export function kuh(m: Modell, x: number, z: number, winkel: number, farbe: string, fleck: string, frisst = false): void {
  m.bei(x, 0.02, z, winkel, () => {
    m.quader(0, 0.052, 0, 0.145, 0.068, 0.066, farbe).quader(0.012, 0.075, 0, 0.055, 0.0475, 0.0685, fleck).quader(-0.052, 0.062, 0, 0.032, 0.04, 0.069, fleck);
    if (frisst) m.balken([0.065, 0.1, 0], [0.112, 0.05, 0], 0.036, farbe).quader(0.122, 0.014, 0, 0.034, 0.05, 0.034, fleck);
    else m.balken([0.06, 0.095, 0], [0.098, 0.132, 0], 0.036, farbe).quader(0.114, 0.115, 0, 0.054, 0.036, 0.034, fleck).quader(0.142, 0.115, 0, 0.012, 0.022, 0.026, '#e6b9a4').balken([0.095, 0.155, -0.026], [0.095, 0.155, 0.026], 0.01, WEISS);
    for (const a of [-0.055, 0.05]) for (const b of [-0.022, 0.022]) m.quader(a, 0, b, 0.016, 0.054, 0.016, ton(farbe, -0.2));
    m.quader(-0.034, 0.04, 0, 0.03, 0.014, 0.034, '#e6b9a4').balken([-0.073, 0.112, 0], [-0.084, 0.045, 0], 0.008, ton(farbe, -0.3));
  });
}

/** Die Brezel aus einem Strang: außen herum, vorn gekreuzt. Mitte bei 0, liegt in der Ebene x und y. */
export function brezel(m: Modell, r: number, dicke: number, hex: string): void {
  const p: P[] = [], n = 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 - 1, w = t * Math.PI * 0.86, k = Math.abs(t);
    // Die Enden laufen über Kreuz zurück in den Bogen.
    const innen = Math.max(0, (k - 0.62) / 0.38), s = Math.sign(t);
    const ax = Math.sin(w) * r, ay = -Math.cos(w) * r * 0.82, zx = -s * r * 0.48 * innen, zy = -r * 0.62;
    p.push([ax + (zx - ax) * innen * innen, ay + (zy - ay) * innen * innen, 0.004 * s * innen]);
  }
  for (let i = 0; i < n; i++) m.balken(p[i], p[i + 1], dicke * (1.25 - 0.5 * Math.abs(i / n * 2 - 1)), hex);
}

export const laterne = (m: Modell, x: number, z: number, h = 0.24): void => { m.quader(x, 0.02, z, 0.01, h, 0.01, '#39423f').leuchtend(1, () => m.quader(x, 0.02 + h, z, 0.026, 0.032, 0.026, LICHT)).quader(x, 0.052 + h, z, 0.034, 0.008, 0.034, '#39423f'); };

/** Marktstand mit gestreifter Plane, Theke nach +z */
export function marktstand(m: Modell, x: number, z: number, winkel: number, farbe: string, ware: string): void {
  m.bei(x, 0.02, z, winkel, () => {
    m.quader(0, 0, 0, 0.15, 0.062, 0.07, HOLZ).quader(-0.036, 0.062, 0, 0.055, 0.022, 0.05, ware).quader(0.036, 0.062, 0, 0.055, 0.016, 0.05, '#d9b35a');
    for (const a of [-0.075, 0.075]) m.quader(a, 0, -0.03, 0.01, 0.165, 0.01, HOLZ_DUNKEL).quader(a, 0, 0.04, 0.01, 0.14, 0.01, HOLZ_DUNKEL);
    for (let i = 0; i < 5; i++) { const a = -0.09 + i * 0.036, b = a + 0.036; m.flaeche([a, 0.13, 0.066], [b, 0.13, 0.066], [b, 0.175, -0.045], [a, 0.175, -0.045], i % 2 ? WEISS : farbe).flaeche([a, 0.11, 0.066], [b, 0.11, 0.066], [b, 0.13, 0.066], [a, 0.13, 0.066], i % 2 ? WEISS : farbe); }
  });
}
