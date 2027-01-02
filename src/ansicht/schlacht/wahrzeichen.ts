import type { Hausart, Schmuckart } from '../../schlachtsicht';
import { kahn, kohlewagen, gueterwagen, personenwagen } from '../fahrzeuge';
import { Modell } from '../modell';
import { streu } from '../relief';
import { GLAS, HELL, HOLZ, KUPFER, RAHMEN, ruinenwand, RUSS, SCHUTT, schutt, ZIEGEL, type P, type Stufe } from './haeuser';

const SAND = '#c9b48c', SAND_HELL = '#dcc9a3', SAND_DUNKEL = '#a8946f', STAHL = '#5d6a70', SCHIEFER = '#4e5960', WEISS = '#f0e8d6', ROT = '#a8402c', BETON = '#b9b4a6', GOLD = '#c9a24a', GRUEN = '#4a6a62', LAMPE = '#f2e2b0';
const spitzbogen = (m: Modell, x: number, y: number, z: number, b: number, h: number, hex: string): void => { m.leuchtend(0.4, () => { m.flaeche([x - b / 2, y, z], [x + b / 2, y, z], [x + b / 2, y + h * 0.7, z], [x - b / 2, y + h * 0.7, z], hex); m.dreieck([x - b / 2, y + h * 0.7, z], [x + b / 2, y + h * 0.7, z], [x, y + h, z], hex); }); };
/** Alte Kathedrale mit einem sehr hohen Turm und buntem Rautendach */
function dom(m: Modell): void {
  const L = 1.9, B = 0.86, H = 0.85, D = 0.72;
  m.quader(0, 0, 0, 2.5, 0.04, 1.7, '#b7aa92');
  m.quader(0, 0.04, 0, L, H, B, SAND).quader(0.1, 0.04, 0, L * 0.7, H * 0.55, B * 1.35, SAND_DUNKEL, '#8d7c5e');
  m.rohr(L / 2, 0.04, 0, B / 2, B / 2, H * 0.92, SAND, 8, '').rohr(L / 2, H * 0.96, 0, B / 2 + 0.03, 0, 0.42, '#5a6e5c', 8);
  for (const s of [0, 2]) m.bei(0, 0, 0, s * Math.PI / 2, () => { for (let i = 0; i < 6; i++) { const x = -0.7 + i * 0.28; m.quader(x, 0.04, B * 0.675, 0.05, 0.66, 0.07, SAND_HELL).helm(x, 0.7, B * 0.675, 0.06, 0.14, SAND_HELL); spitzbogen(m, x + 0.14, 0.14, B * 0.677, 0.11, 0.32, '#3f5560'); spitzbogen(m, x + 0.14, 0.56, B / 2 + 0.002, 0.1, 0.27, '#3f5560'); } });
  // Dach in Streifen aus Zickzack: jede Dachseite ein Raster aus Dreiecken in drei Farben
  const f = ['#b39a50', '#55755f', '#a9a080', '#47615a'], n = 28, r = 8, o = H + 0.04;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) {
    const p = (a: number, b: number): P => { const x = (-L / 2 - 0.03 + (L + 0.06) * a / n) * s, k = b / r; return [x, o + D * k, (B / 2 + 0.05) * (1 - k) * s]; };
    m.flaeche(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), f[Math.floor((j + Math.abs(i % 8 - 4)) / 2) % 4]);
  }
  m.dreieck([-L / 2, o, B / 2], [-L / 2, o + D, 0], [-L / 2, o, -B / 2], SAND_HELL); m.dreieck([L / 2, o, -B / 2], [L / 2, o + D, 0], [L / 2, o, B / 2], SAND_HELL);
  // Westfront mit zwei schlanken Türmchen
  for (const z of [-0.3, 0.3]) { m.rohr(-L / 2 - 0.02, 0.04, z, 0.1, 0.09, 1.25, SAND_HELL, 8, '').rohr(-L / 2 - 0.02, 1.29, z, 0.11, 0, 0.42, SAND_DUNKEL, 8); }
  m.bei(-L / 2 - 0.002, 0, 0, -Math.PI / 2, () => { spitzbogen(m, 0, 0.04, 0.004, 0.26, 0.42, '#3a2c20'); spitzbogen(m, 0, 0.56, 0.004, 0.22, 0.4, '#3f5560'); });
  // Hoher Turm in vier Stufen, jede mit Fialen
  m.bei(0.12, 0, B / 2 + 0.24, 0, () => {
    const stufen: [number, number, number][] = [[0.52, 0.04, 0.9], [0.44, 0.94, 0.62], [0.35, 1.56, 0.5]];
    for (const [b, y, h] of stufen) {
      m.quader(0, y, 0, b, h, b, SAND).quader(0, y + h - 0.03, 0, b + 0.05, 0.04, b + 0.05, SAND_HELL);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.quader(i * b / 2, y, j * b / 2, 0.08, h + 0.02, 0.08, SAND_HELL).helm(i * b / 2, y + h + 0.02, j * b / 2, 0.09, 0.26, SAND_DUNKEL);
      for (let s = 0; s < 4; s++) m.bei(0, 0, 0, s * Math.PI / 2, () => spitzbogen(m, 0, y + h * 0.16, b / 2 + 0.004, b * 0.36, h * 0.68, '#3a4a50'));
    }
    m.rohr(0, 2.06, 0, 0.17, 0.13, 0.32, SAND, 8, '').rohr(0, 2.38, 0, 0.17, 0.012, 1.15, SAND_DUNKEL, 8, '');
    for (const y of [2.62, 2.86, 3.1]) m.rohr(0, y, 0, 0.17 * (1 - (y - 2.38) / 1.15) + 0.022, 0.17 * (1 - (y - 2.38) / 1.15) + 0.022, 0.025, SAND_HELL, 8);
    m.quader(0, 3.5, 0, 0.02, 0.16, 0.02, GOLD).quader(0, 3.59, 0, 0.08, 0.02, 0.02, GOLD);
  });
  m.quader(0.12, 0.04, -B / 2 - 0.2, 0.44, 1.16, 0.42, SAND).quader(0.12, 1.2, -B / 2 - 0.2, 0.48, 0.05, 0.46, SAND_HELL).rohr(0.12, 1.25, -B / 2 - 0.2, 0.16, 0.13, 0.12, KUPFER, 8).rohr(0.12, 1.37, -B / 2 - 0.2, 0.08, 0, 0.16, KUPFER, 8);
}
function kuppel(m: Modell, x: number, y: number, z: number, r: number, hex = KUPFER): void {
  const n = 12, ring = [[1, 0], [0.96, 0.3], [0.82, 0.58], [0.58, 0.82], [0.3, 0.96]];
  for (let i = 0; i < 4; i++) m.rohr(x, y + ring[i][1] * r, z, ring[i][0] * r, ring[i + 1][0] * r, (ring[i + 1][1] - ring[i][1]) * r, i % 2 ? hex : '#648f7e', n, i === 3 ? hex : '');
  m.rohr(x, y + r * 0.94, z, r * 0.2, r * 0.17, r * 0.34, WEISS, 8, '').rohr(x, y + r * 1.28, z, r * 0.22, 0, r * 0.3, hex, 8).quader(x, y + r * 1.5, z, 0.018, 0.12, 0.018, GOLD);
}
/** Barocke Kirche mit großer grüner Kuppel und zwei Säulen davor, schmal zwischen den Flügeln des Palasts */
function kuppelkirche(m: Modell): void {
  m.quader(0, 0, 0, 1.18, 0.05, 1.76, '#c2b69c').quader(0, 0.05, -0.26, 1.02, 0.78, 1.16, SAND_HELL).quader(0, 0.83, -0.26, 1.1, 0.05, 1.22, WEISS);
  m.rohr(0, 0.88, -0.26, 0.45, 0.45, 0.42, '#e6d8b8', 12, '').rohr(0, 1.3, -0.26, 0.5, 0.5, 0.05, WEISS, 12); kuppel(m, 0, 1.35, -0.26, 0.46);
  for (let i = 0; i < 12; i++) m.bei(0, 0, -0.26, (i + 0.5) * Math.PI / 6, () => m.leuchtend(0.5, () => m.quader(0, 0.96, 0.44, 0.08, 0.25, 0.02, '#46606a')));
  m.quader(0, 0.05, 0.42, 0.62, 0.56, 0.24, '#e9ddc2'); for (let i = 0; i < 5; i++) m.rohr(-0.24 + i * 0.12, 0.09, 0.6, 0.026, 0.022, 0.46, WEISS, 6, ''); m.quader(0, 0.55, 0.52, 0.68, 0.05, 0.28, WEISS).satteldach(0, 0.6, 0.52, 0.64, 0.14, 0.26, SCHIEFER, WEISS, 0.01);
  for (const s of [-1, 1]) {
    m.quader(s * 0.45, 0.05, 0.62, 0.2, 0.14, 0.2, WEISS).rohr(s * 0.45, 0.19, 0.62, 0.075, 0.068, 0.96, SAND_HELL, 9, '').quader(s * 0.45, 1.15, 0.62, 0.18, 0.05, 0.18, WEISS); for (let i = 0; i < 5; i++) m.rohr(s * 0.45, 0.28 + i * 0.18, 0.62, 0.079, 0.079, 0.03, SAND_DUNKEL, 9, ''); kuppel(m, s * 0.45, 1.2, 0.62, 0.075);
    m.bei(s * 0.51, 0, -0.26, s * Math.PI / 2, () => m.fenster(0, 0, -0.38, 0.38, 4, 0.22, 0.11, 0.34, GLAS, RAHMEN));
  }
}
/** Ein Flügel des Palasts, Fenster nach allen Seiten, vorn ist +z */
function fluegel(m: Modell, b: number, t: number, h = 0.68): void {
  m.quader(0, 0, 0, b, h, t - 0.05, SAND_HELL).quader(0, h, 0, b, 0.05, t, WEISS).walmdach(0, h + 0.05, 0, b, 0.17, t - 0.06, KUPFER, 0.0);
  for (const s of [0, 1, 2, 3]) { const L = s % 2 ? t : b, w = (s % 2 ? b : t - 0.05) / 2, n = Math.max(2, Math.round(L / 0.2)); m.bei(0, 0, 0, 0, () => m.fenster(s, w, -L / 2 + 0.13, L / 2 - 0.13, n, 0.1, 0.075, 0.17, GLAS, RAHMEN).fenster(s, w, -L / 2 + 0.13, L / 2 - 0.13, n, 0.4, 0.075, 0.19, GLAS, RAHMEN)); }
}
/** Hauptflügel mit Säulen, Mittelkuppel und zwei Eckpavillons */
function palast(m: Modell, b: number, t: number): void {
  fluegel(m, b, t);
  for (const s of [-1, 1]) { const x = s * (b / 2 - 0.36); m.quader(x, 0, 0.02, 0.62, 0.84, t + 0.04, SAND_HELL).quader(x, 0.84, 0.02, 0.68, 0.05, t + 0.1, WEISS); kuppel(m, x, 0.89, 0.0, 0.21); m.bei(x, 0, 0.04, 0, () => { for (const v of [0, 2]) m.fenster(v, t / 2, -0.19, 0.19, 3, 0.12, 0.085, 0.19, GLAS, RAHMEN).fenster(v, t / 2 - (v ? 0.04 : 0), -0.19, 0.19, 3, 0.48, 0.085, 0.22, GLAS, RAHMEN); }); }
  m.quader(0, 0, 0.03, 1.02, 0.96, t + 0.02, SAND_HELL).quader(0, 0.96, 0.03, 1.1, 0.06, t + 0.1, WEISS).rohr(0, 1.02, 0, 0.35, 0.35, 0.2, '#e6d8b8', 12, ''); kuppel(m, 0, 1.22, 0, 0.36);
  for (let i = 0; i < 7; i++) m.rohr(-0.42 + i * 0.14, 0.32, t / 2 + 0.07, 0.028, 0.025, 0.52, WEISS, 6, ''); m.quader(0, 0, t / 2 + 0.06, 1.0, 0.3, 0.1, SAND).quader(0, 0.84, t / 2 + 0.06, 1.04, 0.06, 0.12, WEISS).leuchtend(0.2, () => m.quader(0, 0, t / 2 + 0.108, 0.2, 0.24, 0.01, '#5a4230'));
}
/** Gittermast, steht mitten auf dem Platz */
function funkturm(m: Modell): void {
  const H = 2.7, u = 0.25, o = 0.045, n = 7, e = (y: number): number => u + (o - u) * (y / H) ** 0.72;
  m.quader(0, 0, 0, 0.66, 0.05, 0.66, BETON).quader(0, 0.05, 0, 0.22, 0.2, 0.22, '#d9cdb2').quader(0, 0.25, 0, 0.26, 0.03, 0.26, BETON);
  for (let i = 0; i < n; i++) { const a = H * i / n, b = H * (i + 1) / n, p = e(a), q = e(b), f = i % 2 ? WEISS : ROT; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x2 = -z, z2 = x; m.balken([x * p, a, z * p], [x * q, b, z * q], 0.036, f).balken([x * p, a, z * p], [x2 * q, b, z2 * q], 0.018, f).balken([x2 * p, a, z2 * p], [x * q, b, z * q], 0.018, f).balken([x * q, b, z * q], [x2 * q, b, z2 * q], 0.022, f); } }
  m.quader(0, H, 0, 0.15, 0.05, 0.15, STAHL).rohr(0, H + 0.05, 0, 0.024, 0.012, 0.7, ROT, 5).leuchtend(2, () => m.rohr(0, H + 0.75, 0, 0.034, 0.034, 0.05, '#ff6a4a', 6)); for (const [y, w] of [[H * 0.62, 0.3], [H * 0.8, 1.9]]) m.bei(0, y, 0, w, () => m.rohr(0.13, 0, 0, 0.09, 0.09, 0.03, WEISS, 8));
}
const zelt = (m: Modell, x: number, z: number, r: number, h: number, f: string): void => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2, c = i % 2 ? WEISS : f, A: P = [x + Math.sin(a) * r, 0, z + Math.cos(a) * r], B: P = [x + Math.sin(b) * r, 0, z + Math.cos(b) * r]; m.flaeche(A, B, [B[0], h * 0.45, B[2]], [A[0], h * 0.45, A[2]], c); m.dreieck([A[0], h * 0.45, A[2]], [B[0], h * 0.45, B[2]], [x, h, z], c); } m.quader(x, h, z, 0.02, 0.16, 0.02, HOLZ).quader(x + 0.06, h + 0.08, z, 0.12, 0.07, 0.01, f); };
function karussell(m: Modell): void {
  m.rohr(0, 0, 0, 0.62, 0.62, 0.05, '#c9b27c', 14).rohr(0, 0.05, 0, 0.12, 0.12, 0.42, '#e2c98f', 8, '');
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2; m.dreieck([Math.sin(a) * 0.66, 0.46, Math.cos(a) * 0.66], [Math.sin(b) * 0.66, 0.46, Math.cos(b) * 0.66], [0, 0.74, 0], i % 2 ? WEISS : '#3f7f86'); if (i % 2) m.quader(Math.sin(a) * 0.5, 0.05, Math.cos(a) * 0.5, 0.012, 0.42, 0.012, GOLD).quader(Math.sin(a) * 0.5, 0.16, Math.cos(a) * 0.5, 0.05, 0.08, 0.1, i % 4 === 1 ? ROT : WEISS); }
  m.quader(0, 0.74, 0, 0.02, 0.14, 0.02, HOLZ).quader(0.06, 0.8, 0, 0.12, 0.07, 0.01, ROT);
}
/** Gestell des Riesenrads mit Kassenhäuschen */
function radgestell(m: Modell): void {
  m.quader(0, 0, 0, 1.4, 0.05, 0.9, BETON); for (const z of [-0.26, 0.26]) for (const x of [-0.62, 0.62]) m.balken([x, 0.05, z * 1.5], [0, RAD.hoch, z], 0.07, STAHL);
  m.balken([0, RAD.hoch, -0.3], [0, RAD.hoch, 0.3], 0.1, STAHL).quader(0.86, 0.03, 0.42, 0.4, 0.28, 0.3, '#e2c98f').satteldach(0.86, 0.31, 0.42, 0.4, 0.14, 0.3, ROT, '#e2c98f');
}
/** Hochschaubahn aus Holz */
function hochbahn(m: Modell): void {
  const k = 34, bahn = (i: number): P => { const a = i / k * Math.PI * 2; return [Math.cos(a) * 1.35, 0.42 + 0.17 * Math.sin(a * 3 + 0.6) + 0.13 * Math.sin(a + 1), Math.sin(a) * 0.5]; };
  for (let i = 0; i < k; i++) { const p = bahn(i), q = bahn(i + 1); m.balken(p, q, 0.05, i % 2 ? '#8a6540' : '#94704a').quader(p[0], 0, p[2], 0.026, p[1], 0.026, '#7a5838'); if (i % 2) m.balken([p[0], 0, p[2]], q, 0.016, '#6b4a30'); }
  for (let i = 0; i < 3; i++) { const p = bahn(5 + i * 1.1); m.quader(p[0], p[1] + 0.02, p[2], 0.1, 0.07, 0.1, ROT); }
}
/** Hafenkran auf seinem eigenen Pfeiler im Wasser, damit am Ufer niemand durch ihn hindurchläuft */
function kran(m: Modell): void {
  m.quader(0, -0.6, 0, 0.58, 0.61, 0.54, '#a4967c', '#cfc4ac');
  for (const x of [-0.16, 0.16]) for (const z of [-0.14, 0.14]) m.balken([x * 1.2, 0, z * 1.2], [x, 0.42, z], 0.045, STAHL);
  m.quader(0, 0.4, 0, 0.42, 0.06, 0.36, STAHL).quader(0, 0.46, 0, 0.34, 0.26, 0.32, '#b5503a').quader(0, 0.72, 0, 0.38, 0.03, 0.36, '#7a3a2c').fenster(1, 0.17, -0.08, 0.08, 2, 0.54, 0.08, 0.1, GLAS, '');
  m.balken([0.1, 0.62, 0], [1.0, 1.32, 0], 0.05, STAHL).balken([0, 0.76, 0], [1.0, 1.32, 0], 0.02, STAHL).balken([1.0, 1.32, 0], [1.0, 0.5, 0], 0.012, RUSS).quader(1.0, 0.44, 0, 0.05, 0.06, 0.05, RUSS);
}
export function schmuckmodell(art: Schmuckart): Modell {
  const m = new Modell();
  if (art === 'funkturm') funkturm(m); else if (art === 'karussell') karussell(m); else if (art === 'hochbahn') hochbahn(m); else if (art === 'kran') kran(m); else if (art === 'radgestell') radgestell(m);
  else if (art === 'zelt') { zelt(m, -0.3, 0.1, 0.44, 0.7, ROT); zelt(m, 0.55, -0.3, 0.3, 0.52, '#3f7f86'); }
  else if (art === 'buden') for (let i = 0; i < 4; i++) m.quader(-0.63 + i * 0.42, 0, 0, 0.32, 0.2, 0.22, ['#d8b25a', '#8fae7a', '#c98468', '#d8c9a6'][i]).satteldach(-0.63 + i * 0.42, 0.2, 0, 0.32, 0.1, 0.22, i % 2 ? '#5f7f86' : ROT, WEISS, 0.03);
  else if (art === 'kiosk') m.rohr(0, 0, 0, 0.1, 0.1, 0.34, '#e2d4b4', 9, '').rohr(0, 0.34, 0, 0.13, 0.13, 0.03, KUPFER, 9).rohr(0, 0.37, 0, 0.1, 0, 0.09, KUPFER, 9).quader(0, 0.12, 0.09, 0.1, 0.14, 0.03, '#b5503a').quader(0.07, 0.1, -0.05, 0.05, 0.16, 0.07, '#3f7f86');
  else if (art === 'denkmal') { m.quader(0, 0, 0, 0.5, 0.06, 0.5, BETON).quader(0, 0.06, 0, 0.24, 0.3, 0.24, WEISS).rohr(0, 0.36, 0, 0.06, 0.05, 0.6, SAND_HELL, 8, '').quader(0, 0.96, 0, 0.14, 0.04, 0.14, WEISS).klumpen(0, 1.0, 0, 0.07, 0.16, GOLD, 6); }
  else if (art === 'wagen') for (let i = 0; i < 4; i++) m.bei(0, 0.02, -0.78 + i * 0.52, 0, () => m.mal(1.35, () => haenge(m, i % 3 === 0 ? gueterwagen() : i % 3 === 1 ? kohlewagen() : personenwagen())));
  else if (art === 'kahn') m.mal(1.7, () => haenge(m, kahn('#2b2d30')));
  return m;
}
/** Setzt ein fertiges Modell an die Stelle, an der gerade gezeichnet wird. */
function haenge(m: Modell, teil: Modell): void {
  const g = teil.geometrie(), p = g.attributes.position.array, c = g.attributes.color, l = g.attributes.licht;
  const hex = (i: number): string => `#${[c.getX(i), c.getY(i), c.getZ(i)].map(k => Math.round(255 * (k <= 0.0031308 ? k * 12.92 : 1.055 * k ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('')}`;
  for (let i = 0; i < p.length / 3; i += 3) m.leuchtend(l.getX(i), () => { m.dreieck([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], [p[i * 3 + 3], p[i * 3 + 4], p[i * 3 + 5]], [p[i * 3 + 6], p[i * 3 + 7], p[i * 3 + 8]], hex(i)); });
}

/* ---------- Bahnhof und Industrie ---------- */

/** Empfangsgebäude mit Uhr. Vorn ist die Stadt, hinten liegen die Gleise. */
function empfang(m: Modell, b: number, t: number, s: Stufe): void {
  if (s === 2) { ruine(m, b, t, ['#cdb68a', 1.02], [2.4, 1.3, 2.9, 3.4, 1.6]); return; }
  m.quader(0, 0, 0, b, 0.78, t * 0.82, '#dcc497').quader(0, 0.78, 0, b + 0.04, 0.05, t * 0.82 + 0.06, WEISS); if (s) { m.walmdach(0, 0.83, 0, b, 0.12, t * 0.4, '#454b4d', 0).quader(0, 0.832, 0, b * 0.9, 0.02, t * 0.7, RUSS); for (let i = 0; i < 6; i++) m.balken([-b / 2 + 0.15 + i * 0.28, 0.84, t * 0.4], [-b / 2 + 0.15 + i * 0.28, 1.04, 0], 0.025, HOLZ); } else m.walmdach(0, 0.83, 0, b, 0.24, t * 0.82, SCHIEFER, 0.03);
  m.quader(0, 0, t * 0.1, 0.86, 1.14, t * 0.76, '#e4cfa4').quader(0, 1.14, t * 0.1, 0.94, 0.06, t * 0.76 + 0.08, WEISS); if (s) m.klumpen(0.1, 1.18, t * 0.1, 0.3, 0.1, RUSS, 7); else m.walmdach(0, 1.2, t * 0.1, 0.86, 0.2, t * 0.7, SCHIEFER, 0.02);
  m.bei(0, 0, t * 0.48, 0, () => {
    for (const x of [-0.26, 0, 0.26]) m.leuchtend(0.3, () => m.quader(x, 0.05, 0, 0.18, 0.66, 0.02, s ? RUSS : GLAS)).quader(x, 0.4, 0.012, 0.19, 0.02, 0.01, RAHMEN);
    m.leuchtend(0.2, () => m.rohr(0, 0, 0, 0, 0, 0, WEISS, 3).quader(0, 0.84, 0.01, 0.23, 0.23, 0.02, WEISS)).quader(0, 0.95, 0.024, 0.015, 0.09, 0.006, RUSS).quader(0.03, 0.95, 0.024, 0.07, 0.015, 0.006, RUSS).quader(0, 0.74, 0.07, 0.84, 0.03, 0.18, s ? '#6b4a3c' : ROT);
  });
  for (const x of [-b * 0.38, b * 0.38]) for (const v of [0, 2]) m.bei(v ? -x : x, 0, 0, 0, () => m.fenster(v, t * 0.41, -0.13, 0.13, 2, 0.1, 0.12, 0.2, s && x > 0 ? RUSS : GLAS, RAHMEN).fenster(v, t * 0.41, -0.13, 0.13, 2, 0.46, 0.12, 0.2, GLAS, RAHMEN));
  if (s) { m.quader(-b * 0.36, 0.52, t * 0.412, 0.3, 0.24, 0.01, RUSS); schutt(m, b * 0.34, t * 0.5, 0.16, 0.12); }
}
/** Ein Stück Bahnhofshalle: Tonne aus Glas auf Stahlstützen, der Länge nach von West nach Ost */
function halle(m: Modell, b: number, t: number, s: Stufe): void {
  const n = 12, je = Math.max(3, Math.round(b / 0.42)), R = t / 2 - 0.03, H = 0.42, p = (i: number, x: number): P => { const a = Math.PI * i / n; return [x, H + Math.sin(a) * 0.66, Math.cos(a) * R]; };
  const weg = (i: number, k: number): boolean => s === 1 ? streu(i, k, 3) < 0.3 && i > 2 && i < 10 : s === 2 && (i > 2 && i < 9 || streu(i, k, 4) < 0.35);
  for (let k = 0; k < je; k++) {
    const a = -b / 2 + b * k / je, c = a + b / je;
    for (let i = 0; i < n; i++) if (!weg(i, k)) { const glas = i > 3 && i < 8, hex = glas ? (k % 2 ? '#7f9ba2' : '#8daab0') : k % 2 ? '#6e7a78' : '#788583'; m.leuchtend(glas ? 0.6 : 0, () => m.flaeche(p(i, a), p(i, c), p(i + 1, c), p(i + 1, a), hex).flaeche(p(i + 1, a), p(i + 1, c), p(i, c), p(i, a), '#59666a')); }
    if (s) for (let i = 0; i < n; i++) if (s === 1 || i < 4 || i > 8) m.balken(p(i, a), p(i + 1, a), 0.028, i % 5 === 2 ? RUSS : STAHL);
  }
  if (!s) for (const x of [-b / 2 + 0.02, b / 2 - 0.02]) for (let i = 0; i < n; i++) m.balken(p(i, x), p(i + 1, x), 0.045, STAHL);
  for (let k = 0; k <= je; k++) for (const v of [-1, 1]) m.quader(-b / 2 + 0.03 + (b - 0.06) * k / je, 0, v * R, 0.045, H, 0.045, STAHL);
  // Zur Stadt hin eine Wand mit Bogenfenstern, zu den Gleisen offen
  m.quader(0, 0, -R - 0.01, b, H, 0.05, '#dcc497').quader(0, H, -R - 0.01, b, 0.04, 0.08, WEISS).fenster(2, R + 0.035, -b / 2 + 0.16, b / 2 - 0.16, je, 0.1, 0.16, 0.24, s ? RUSS : GLAS, RAHMEN);
  m.quader(0, 0, 0, b, 0.05, 0.4, '#b3a891', '#c2b79f').quader(0, 0, R * 0.78, b, 0.05, 0.2, '#b3a891', '#c2b79f');
  if (s === 2) { for (const [x, z, w] of [[-b * 0.2, 0.2, 0.5], [b * 0.22, -0.25, -0.7], [0, 0.1, 1.4]]) m.balken([x - 0.4 * Math.cos(w), 0.08, z - 0.4 * Math.sin(w)], [x + 0.35 * Math.cos(w), 0.4, z + 0.35 * Math.sin(w)], 0.035, STAHL); m.klumpen(0, -0.02, 0.05, 0.4, 0.2, SCHUTT, 7).klumpen(b * 0.28, -0.02, -0.2, 0.26, 0.16, HELL, 6); }
}
/** Ruine eines großen Baus: vier zackige Mauern, dazwischen Schutt und verbogene Träger */
function ruine(m: Modell, b: number, t: number, [wand, eg]: [string, number], hoch: readonly number[], traeger = STAHL): void {
  const x = b / 2 - 0.04, z = t / 2 - 0.05, n = (L: number): number => Math.max(2, Math.round(L / 0.3)), zacken = (L: number, ab: number): number[] => Array.from({ length: n(L) }, (_, i) => Math.min(3.4, hoch[(i + ab) % hoch.length] * eg)), o = { wand, eg: 0.24, etage: 0.2, dick: 0.07 };
  ruinenwand(m, [-x, 0, z], [x, 0, z], zacken(b, 0), o); ruinenwand(m, [x, 0, -z], [-x, 0, -z], zacken(b, 2), o); ruinenwand(m, [x, 0, z], [x, 0, -z], zacken(t, 1), o); ruinenwand(m, [-x, 0, -z], [-x, 0, z], zacken(t, 3), o);
  m.quader(0, 0, 0, b - 0.12, 0.05, t - 0.12, '#857866').klumpen(-b * 0.16, -0.02, t * 0.05, Math.min(b, t) * 0.32, 0.3, SCHUTT, 7).klumpen(b * 0.24, -0.02, -t * 0.12, Math.min(b, t) * 0.24, 0.22, HELL, 6);
  for (const [k, w] of [[-0.25, 0.4], [0.2, -0.5]]) m.balken([b * k, 0.06, t * 0.35], [b * (k + w * 0.5), 0.5, -t * 0.3], 0.04, traeger);
  schutt(m, b * 0.2, t / 2 + 0.03, 0.17, 0.13);
}
/** Fabrikhalle aus Ziegeln mit Sägezahndach */
function saege(m: Modell, b: number, t: number, s: Stufe): void {
  if (s === 2) { ruine(m, b, t, ['#96604a', 0.72], [2.2, 1.2, 2.6, 0.9]); return; }
  const n = Math.max(2, Math.round(b / 0.42)), w = b / n, h = 0.5;
  m.quader(0, 0, 0, b - 0.04, h, t - 0.04, '#96604a').quader(0, h - 0.03, 0, b, 0.05, t, '#d2bb93');
  for (let i = 0; i < n; i++) { const x = -b / 2 + w * (i + 0.5); if (s && i === n - 1) { m.quader(x, h, 0, w * 0.9, 0.02, t * 0.9, RUSS); for (let k = 0; k < 4; k++) m.balken([x - w / 2, h + 0.02, -t * 0.4 + k * t * 0.26], [x + w / 2, h + 0.24, -t * 0.4 + k * t * 0.26], 0.025, STAHL); } else m.bei(x, h, 0, Math.PI / 2, () => m.saegezahn(0, 0, 0, t - 0.06, 0.26, w, SCHIEFER, s ? '#4d5b5e' : '#7f9ba2', '#96604a')); }
  for (const v of [0, 1, 2, 3]) { const L = v % 2 ? t : b; m.fenster(v, (v % 2 ? b : t) / 2 - 0.02, -L / 2 + 0.18, L / 2 - 0.18, Math.max(2, Math.round(L / 0.27)), 0.13, 0.15, 0.22, s ? '#38423f' : '#5f7a80', '#6b4436'); }
  if (s) { m.quader(b * 0.2, 0.1, t / 2 - 0.012, 0.3, 0.34, 0.01, RUSS); schutt(m, b * 0.2, t / 2 + 0.05, 0.15, 0.12); }
}
/** Speicher aus Ziegeln, drei Geschosse, Giebel und Ladeluken */
function speicher(m: Modell, b: number, t: number, s: Stufe): void {
  if (s === 2) { ruine(m, b, t, ['#a86a4e', 1], [3.2, 2.1, 1.2, 2.7, 1.5], HOLZ); return; }
  const quer = t > b, L = quer ? t : b, T = quer ? b : t, h = 0.74, je = Math.max(1, Math.round(T / 0.9));
  m.quader(0, 0, 0, b - 0.03, h, t - 0.03, '#a86a4e').quader(0, h * 0.62, 0, b, 0.03, t, '#d2bb93');
  m.bei(0, h, 0, quer ? Math.PI / 2 : 0, () => { for (let i = 0; i < je; i++) { const z = -T / 2 + T * (i + 0.5) / je; if (s && i === 0) { m.satteldach(-L * 0.28, 0, z, L * 0.42, 0.26, T / je - 0.02, '#6d6a63', '#a86a4e', 0.01).quader(L * 0.2, 0, z, L * 0.55, 0.02, T / je - 0.08, RUSS); for (let k = 0; k < 4; k++) m.balken([L * (0.02 + k * 0.13), 0, z + T / je / 2], [L * (0.02 + k * 0.13), 0.26, z], 0.026, HOLZ).balken([L * (0.02 + k * 0.13), 0, z - T / je / 2], [L * (0.02 + k * 0.13), 0.26, z], 0.026, HOLZ); } else m.satteldach(0, 0, z, L - 0.02, 0.26, T / je - 0.02, i % 2 ? '#7d3f2f' : '#6d6a63', '#a86a4e', 0.02); } });
  for (const v of [0, 1, 2, 3]) { const K = v % 2 ? t : b, w = (v % 2 ? b : t) / 2 - 0.015, n = Math.max(1, Math.round(K / 0.3)); for (const y of [0.3, 0.52]) m.fenster(v, w, -K / 2 + 0.17, K / 2 - 0.17, n, y, 0.09, 0.12, s && y > 0.4 ? RUSS : '#4a5f66', '#d2bb93'); m.fenster(v, w, -K / 2 + 0.24, K / 2 - 0.24, Math.max(1, Math.round(K / 0.6)), 0.0, 0.2, 0.22, '#5a4230', ''); }
  if (s) schutt(m, -b * 0.2, t / 2 + 0.04, 0.14, 0.12);
}
/** Flacher Lagerschuppen */
function schuppen(m: Modell, b: number, t: number, s: Stufe, nr: number): void {
  const f = ['#8b9478', '#a5886a', '#a99b80'][nr % 3], quer = t > b, L = quer ? t : b, T = quer ? b : t;
  if (s === 2) { ruine(m, b, t, [f, 0.6], [1.6, 0.9, 1.9, 0.7], HOLZ); return; }
  m.bei(0, 0, 0, quer ? Math.PI / 2 : 0, () => {
    m.quader(0, 0, 0, L - 0.04, 0.34, T - 0.06, f); if (s) { m.satteldach(-L * 0.27, 0.34, 0, L * 0.44, 0.17, T - 0.06, '#6d6a63', f, 0.03).quader(L * 0.2, 0.34, 0, L * 0.5, 0.012, T - 0.12, RUSS); for (let k = 0; k < 4; k++) for (const v of [-1, 1]) m.balken([L * (0.02 + k * 0.13), 0.34, v * T * 0.45], [L * (0.02 + k * 0.13), 0.5, 0], 0.024, HOLZ); } else m.satteldach(0, 0.34, 0, L - 0.04, 0.17, T - 0.06, nr % 2 ? '#6d6a63' : '#8c4a36', f, 0.04);
    for (let i = 0; i < Math.max(1, Math.floor(L / 0.7)); i++) for (const v of [-1, 1]) m.quader(-L / 2 + 0.36 + i * 0.7, 0, v * (T / 2 - 0.028), 0.28, 0.25, 0.01, '#5a4a38');
  });
  if (s) schutt(m, b * 0.22, t / 2, 0.13, 0.1);
}
/** Kesselhaus mit hohem Schornstein */
function kessel(m: Modell, b: number, t: number, s: Stufe): void {
  const T = t * 0.62, z0 = -t * 0.17, schlot = t * 0.34;
  if (s === 2) { m.bei(0, 0, z0, 0, () => ruine(m, b, T, ['#96604a', 0.9], [2.6, 1.4, 3.1])); m.rohr(0, 0, schlot, 0.13, 0.11, 0.5, ZIEGEL, 9, RUSS).klumpen(0.12, -0.02, schlot - 0.2, 0.2, 0.18, ZIEGEL, 6); return; }
  m.quader(0, 0, z0, b - 0.04, 0.82, T, '#a86a4e').quader(0, 0.8, z0, b, 0.05, T + 0.04, '#d2bb93'); if (s) m.klumpen(0, 0.82, z0, 0.18, 0.09, RUSS, 6); else m.walmdach(0, 0.85, z0, b - 0.06, 0.12, T, SCHIEFER, 0);
  for (const v of [0, 1, 2, 3]) { const L = v % 2 ? T : b; m.bei(0, 0, z0, 0, () => { for (const y of [0.16, 0.5]) m.fenster(v, (v % 2 ? b - 0.04 : T) / 2, -L / 2 + 0.16, L / 2 - 0.16, Math.max(1, Math.round(L / 0.24)), y, 0.11, 0.2, s ? RUSS : '#5f7a80', '#6b4436'); }); }
  m.quader(0, 0, schlot, 0.28, 0.28, 0.28, ZIEGEL).rohr(0, 0.28, schlot, 0.1, 0.066, 1.45, ZIEGEL, 9, RUSS).rohr(0, 1.45, schlot, 0.08, 0.077, 0.09, WEISS, 9, '').rohr(0, 1.63, schlot, 0.078, 0.074, 0.06, WEISS, 9, '');
}
/** Runder Gasbehälter in Ziegelmantel mit Kuppeldach */
function gas(m: Modell, b: number, t: number, s: Stufe): void {
  const r = Math.min(b, t) / 2 - 0.04;
  if (s === 2) { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, h = [0.8, 0.95, 0.5, 0.3, 0.42, 0.7, 0.24][k % 7]; m.bei(Math.sin(a) * r * 0.97, 0, Math.cos(a) * r * 0.97, a, () => m.quader(0, 0, 0, r * 0.46, h, 0.07, '#a2583f', '#c08a6c')); } m.quader(0, 0, 0, r, 0.05, r, '#857866').klumpen(0, -0.02, 0, r * 0.6, 0.34, SCHUTT, 8).klumpen(r * 0.4, 0, r * 0.3, r * 0.3, 0.3, '#5d7a72', 7); return; }
  m.rohr(0, 0, 0, r, r, 0.95, '#a2583f', 18, '').rohr(0, 0.95, 0, r + 0.035, r + 0.035, 0.06, '#d2bb93', 18); if (s) { m.rohr(0, 1.01, 0, r * 0.94, r * 0.8, 0.1, '#5d7a72', 18, RUSS); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; m.balken([Math.sin(a) * r * 0.9, 1.05, Math.cos(a) * r * 0.9], [Math.sin(a) * r * 0.2, 1.32, Math.cos(a) * r * 0.2], 0.026, STAHL); } } else m.rohr(0, 1.01, 0, r * 0.96, r * 0.62, 0.2, '#5d7a72', 18, '').rohr(0, 1.21, 0, r * 0.62, r * 0.12, 0.12, '#6b8a80', 18, '').rohr(0, 1.33, 0, r * 0.13, r * 0.13, 0.1, WEISS, 8);
  for (let k = 0; k < 10; k++) m.bei(0, 0, 0, k * Math.PI / 5, () => m.quader(0, 0, r, 0.08, 0.95, 0.05, '#8d4a36').leuchtend(0.5, () => m.quader(0.2 * r / 0.8, 0.32, r * 0.97, 0.09, 0.38, 0.02, s ? RUSS : '#3f5058')));
  if (s) schutt(m, r * 0.4, r + 0.02, 0.16, 0.12);
}
const RUSSIG: readonly Hausart[] = ['dom', 'palast', 'fluegel', 'kuppelkirche', 'zollamt'];
/** Dom, Kirche, Palast und Zollamt fallen nie. Sie werden nur rußig, das macht `rußig` beim Einbau. */
export const faelltNie = (art: Hausart): boolean => RUSSIG.includes(art);
/** Ein Bauwerk auf einem Haus der Regeln. `b` und `t` sind Breite und Tiefe im Bild, vorn ist +z. */
export function bauwerk(art: Hausart, b: number, t: number, stufe: Stufe, nr = 0): Modell {
  const m = new Modell();
  if (art === 'dom') m.mal(0.94, () => m.bei(-0.14, 0, -0.04, 0, () => dom(m))); else if (art === 'palast') palast(m, b, t); else if (art === 'fluegel') fluegel(m, b, t); else if (art === 'kuppelkirche') kuppelkirche(m);
  else if (art === 'empfang') empfang(m, b, t, stufe); else if (art === 'halle') halle(m, b, t, stufe); else if (art === 'saege') saege(m, b, t, stufe); else if (art === 'speicher') speicher(m, b, t, stufe); else if (art === 'kessel') kessel(m, b, t, stufe); else if (art === 'gas') gas(m, b, t, stufe); else schuppen(m, b, t, stufe, nr);
  return m;
}
/** Einfache Körper für den Schatten eines Bauwerks */
export function bauschatten(art: Hausart, b: number, t: number, stufe: Stufe): Modell {
  const m = new Modell(), s = '#000', k = stufe === 2 ? 0.5 : 1;
  if (art === 'dom') m.quader(-0.1, 0, -0.04, 1.75, 0.8, 0.78, s).satteldach(-0.1, 0.8, -0.04, 1.75, 0.64, 0.78, s, s, 0).quader(-0.02, 0, 0.58, 0.46, 1.4, 0.46, s).quader(-0.02, 1.4, 0.58, 0.34, 0.55, 0.34, s).helm(-0.02, 1.95, 0.58, 0.3, 1.4, s).quader(-0.02, 0, -0.63, 0.4, 1.16, 0.38, s).helm(-1.0, 0, -0.3, 0.2, 1.6, s).helm(-1.0, 0, 0.24, 0.2, 1.6, s);
  else if (art === 'kuppelkirche') m.quader(0, 0, -0.26, 1, 0.84, 1.12, s).rohr(0, 0.84, -0.26, 0.45, 0.42, 0.7, s, 8).rohr(0, 1.54, -0.26, 0.42, 0.05, 0.36, s, 8).quader(0, 0, 0.45, 0.62, 0.6, 0.3, s).quader(-0.45, 0, 0.62, 0.12, 1.2, 0.12, s).quader(0.45, 0, 0.62, 0.12, 1.2, 0.12, s);
  else if (art === 'palast') m.quader(0, 0, 0, b - 0.04, 0.76, t - 0.08, s).quader(0, 0, 0, 1, 1, t, s).rohr(0, 1, 0, 0.34, 0.05, 0.72, s, 8);
  else if (art === 'gas') m.rohr(0, 0, 0, Math.min(b, t) / 2 - 0.07, Math.min(b, t) / 2 - 0.07, 0.97 * k, s, 12).rohr(0, 0.97 * k, 0, Math.min(b, t) / 2 - 0.1, 0.06, 0.26 * k, s, 12);
  else if (art === 'halle') { if (stufe < 2) for (let i = 0; i < 6; i++) { const p = (j: number): [number, number] => [0.4 + Math.sin(Math.PI * j / 6) * 0.64, Math.cos(Math.PI * j / 6) * (t / 2 - 0.05)], [y, z] = p(i), [u, v] = p(i + 1); m.flaeche([-b / 2, y, z], [b / 2, y, z], [b / 2, u, v], [-b / 2, u, v], s).flaeche([b / 2, y - 0.02, z], [-b / 2, y - 0.02, z], [-b / 2, u - 0.02, v], [b / 2, u - 0.02, v], s); } m.quader(0, 0, -t / 2 + 0.03, b, 0.4, 0.04, s); }
  else {
    const h = { fluegel: 0.72, empfang: 0.82, saege: 0.52, speicher: 0.76, schuppen: 0.36, kessel: 0.82 }[art as 'saege'] ?? 0.5, tief = art === 'kessel' ? t * 0.62 : t, z = art === 'kessel' ? -t * 0.17 : 0;
    m.quader(0, 0, z, b - 0.08, h * k, tief - 0.08, s);
    if (stufe < 2) { if (art === 'saege') m.quader(0, h, 0, b - 0.14, 0.14, t - 0.14, s); else if (art === 'empfang') m.quader(0, 0, t * 0.1, 0.84, 1.22, t * 0.72, s); else if (art !== 'kessel') m.satteldach(0, h, 0, b - 0.08, 0.16, t - 0.08, s, s, 0); }
    if (art === 'kessel') m.rohr(0, 0, t * 0.34, 0.11, 0.075, stufe === 2 ? 0.5 : 1.7, s, 6);
  }
  return m;
}
/** Bogenbrücke, `L` lang von Süden nach Norden, `B` breit, Mitte bei 0. `geladen` zeigt Sprengladungen an den Bögen, `weg` lässt die Mitte ins Wasser hängen. */
export function bruecke(B: number, L: number, stand: 'heil' | 'geladen' | 'weg'): Modell {
  const m = new Modell(), a = -L / 2, e = L / 2, n = 10;
  for (const z of [a - 0.02, e + 0.02]) for (const s of [-1, 1]) m.quader(s * (B / 2 + 0.06), -0.4, z, 0.24, 0.92, 0.3, '#c9bda4').quader(s * (B / 2 + 0.06), 0.52, z, 0.3, 0.05, 0.36, WEISS).rohr(s * (B / 2 + 0.06), 0.57, z, 0.05, 0.03, 0.16, '#3d463f', 6).leuchtend(0.1, () => m.rohr(s * (B / 2 + 0.06), 0.73, z, 0.05, 0.06, 0.08, LAMPE, 6));
  const deck = (z0: number, z1: number): void => { m.quader(0, -0.09, (z0 + z1) / 2, B, 0.11, z1 - z0, '#8d8a80', '#a89f8c'); for (const s of [-1, 1]) m.quader(s * (B / 2 - 0.08), 0.02, (z0 + z1) / 2, 0.16, 0.025, z1 - z0, '#c2b79f').quader(s * (B / 2 + 0.01), 0.02, (z0 + z1) / 2, 0.025, 0.13, z1 - z0, GRUEN); for (const s of [-0.1, 0.1]) m.quader(s, 0.02, (z0 + z1) / 2, 0.016, 0.004, z1 - z0, '#55504a'); };
  const y = (k: number): number => -0.02 + Math.sin(Math.PI * k / n) * 0.62, z = (k: number): number => a + L * k / n;
  const bogen = (i0: number, i1: number): void => { for (const s of [-1, 1]) for (let i = i0; i < i1; i++) { const X = s * (B / 2 + 0.05); m.balken([X, y(i), z(i)], [X, y(i + 1), z(i + 1)], 0.075, GRUEN); if (i > i0) m.balken([X, 0, z(i)], [X, y(i), z(i)], 0.028, GRUEN); } };
  if (stand !== 'weg') {
    deck(a, e); bogen(0, n);
    if (stand === 'geladen') for (const s of [-1, 1]) { const X = s * (B / 2 + 0.05); for (const k of [2, 5, 8]) m.quader(X, y(k) - 0.05, z(k), 0.12, 0.14, 0.2, '#a8402c', '#c0503a').quader(X, y(k) + 0.01, z(k), 0.13, 0.025, 0.21, '#2a241d'); m.balken([X * 1.04, y(2) + 0.1, z(2)], [X * 1.04, y(5) + 0.1, z(5)], 0.014, '#2a241d').balken([X * 1.04, y(5) + 0.1, z(5)], [X * 1.04, y(8) + 0.1, z(8)], 0.014, '#2a241d').balken([X * 1.04, y(8) + 0.1, z(8)], [X * 1.04, 0.05, e + 0.1], 0.014, '#2a241d'); }
    return m;
  }
  deck(a, a + L * 0.24); deck(e - L * 0.2, e); bogen(0, 3); bogen(8, n);
  m.schief(0, -0.3, a + L * 0.42, 0.5, 0.06, () => m.quader(0, 0, 0, B, 0.1, L * 0.34, '#8d8a80', '#a89f8c').balken([-B / 2, 0.14, -L * 0.17], [-B / 2, 0.14, L * 0.17], 0.06, GRUEN)).schief(0.05, -0.34, a + L * 0.68, -0.42, -0.1, () => m.quader(0, 0, 0, B, 0.1, L * 0.24, '#8d8a80', '#a89f8c').balken([B / 2, 0.14, -L * 0.12], [B / 2, 0.14, L * 0.12], 0.06, GRUEN));
  for (const w of [a + L * 0.25, e - L * 0.21]) for (const k of [-0.3, 0, 0.3]) m.balken([k, -0.04, w], [k * 1.2, -0.12, w + (w < 0 ? 0.2 : -0.2)], 0.02, RUSS);
  return m;
}
export const brueckenschatten = (B: number, L: number, weg: boolean): Modell => weg ? new Modell().quader(0, -0.08, -L * 0.38, B, 0.1, L * 0.24, '#000').quader(0, -0.08, L * 0.4, B, 0.1, L * 0.2, '#000') : new Modell().quader(0, -0.08, 0, B, 0.1, L, '#000').quader(-B / 2 - 0.05, 0.35, 0, 0.08, 0.2, L * 0.6, '#000').quader(B / 2 + 0.05, 0.35, 0, 0.08, 0.2, L * 0.6, '#000');
/** Riesenrad ohne Gestell, Nabe bei 0, dreht sich um z */
export function riesenrad(): Modell {
  const m = new Modell(), R = 1.42, n = 16;
  for (const z of [-0.17, 0.17]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (w: number, r: number): P => [Math.cos(w) * r, Math.sin(w) * r, z]; m.balken(p(a, R), p(b, R), 0.034, '#77807c').balken(p(a, R * 0.8), p(b, R * 0.8), 0.018, '#77807c').balken([0, 0, z], p(a, R), 0.012, '#8d9692'); }
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; m.balken([Math.cos(a) * R, Math.sin(a) * R, -0.17], [Math.cos(a) * R, Math.sin(a) * R, 0.17], 0.022, '#77807c'); }
  return m.rohr(0, -0.06, 0, 0.06, 0.06, 0.12, STAHL, 8);
}
export const gondel = (): Modell => new Modell().quader(0, -0.2, 0, 0.26, 0.15, 0.17, ROT, '#6d2a20').quader(0, -0.05, 0, 0.29, 0.022, 0.2, '#e8dcc0').leuchtend(0.2, () => { }).fenster(0, 0.085, -0.08, 0.08, 3, -0.14, 0.05, 0.06, GLAS, '').fenster(2, 0.085, -0.08, 0.08, 3, -0.14, 0.05, 0.06, GLAS, '');
export const RAD = { r: 1.42, n: 16, hoch: 1.62 };
