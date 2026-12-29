import { auto, baum, BETON, DACH, fahne, GLAS, HOLZ, HOLZ_DUNKEL, KUPFER, laterne, LICHT, marktstand, PFLASTER, PUTZ, RUSS, SCHIEFER, STAHL, TUER, WEISS, zaun, ZIEGEL, type P } from './bauteile';
import { ton } from './farben';
import type { Bauwerk } from './gebaeudemodelle';
import type { Modell } from './modell';

/* Alles, was zu einer Stadt gehört: Regierungssitz, Rathaus und Kirche, Trümmer und Wohnhäuser. Eingang zeigt nach +z. */

type Teile = Bauwerk['teile'];
export const mensch = (m: Modell, x: number, z: number, farbe: string): void => { m.quader(x, 0.02, z, 0.026, 0.062, 0.02, farbe).quader(x, 0.082, z, 0.018, 0.02, 0.018, '#dfae86').quader(x, 0.1, z, 0.024, 0.006, 0.024, '#4a4338'); };

/** Bonn, Regierungssitz: weißer Bau der neuen Zeit am Rhein, mit Plenarsaal aus Glas */
export function bundeshaus(m: Modell, teile: Teile, farbe: string): void {
  const weiss = '#efe9da', kante = '#d3cbb6', gang = '#8f9c98';
  m.quader(0, -0.3, 0, 0.98, 0.32, 0.98, '#8aa359').quader(0.02, 0.02, 0.3, 0.6, 0.006, 0.34, '#cfc4aa').quader(-0.02, 0.02, 0.44, 0.94, 0.008, 0.09, '#b9ad92');
  // Langer Flügel mit drei Geschossen
  m.quader(0.04, 0.02, -0.26, 0.84, 0.31, 0.24, weiss).quader(0.04, 0.33, -0.26, 0.87, 0.02, 0.27, kante).quader(0.12, 0.35, -0.28, 0.3, 0.05, 0.12, weiss).quader(0.12, 0.4, -0.28, 0.33, 0.014, 0.15, kante);
  for (const y of [0.06, 0.155, 0.25]) m.fenster(0, -0.14, -0.14, 0.4, 9, y, 0.044, 0.055, GLAS, kante).fenster(2, 0.38, -0.4, 0.3, 11, y, 0.044, 0.055, GLAS, kante).fenster(1, 0.46, 0.2, 0.32, 3, y, 0.034, 0.055, GLAS, kante);
  // Hochbau mit Fahne
  m.quader(-0.32, 0.02, -0.24, 0.24, 0.62, 0.3, weiss).quader(-0.32, 0.64, -0.24, 0.27, 0.022, 0.33, kante).quader(-0.36, 0.662, -0.28, 0.1, 0.05, 0.12, weiss);
  for (const y of [0.07, 0.17, 0.27, 0.37, 0.47, 0.56]) m.fenster(0, -0.09, -0.4, -0.24, 4, y, 0.034, 0.052, GLAS, kante).fenster(3, 0.44, -0.34, -0.14, 4, y, 0.034, 0.052, GLAS, kante).fenster(1, -0.2, 0.14, 0.34, 4, y, 0.034, 0.052, GLAS, kante);
  // Plenarsaal
  m.quader(0.24, 0.02, 0.06, 0.38, 0.25, 0.36, weiss).quader(0.24, 0.27, 0.06, 0.43, 0.026, 0.41, '#f7f2e6').quader(0.24, 0.296, 0.06, 0.24, 0.03, 0.22, '#b7d2d4');
  m.fenster(0, 0.24, 0.085, 0.395, 7, 0.05, 0.036, 0.18, LICHT, kante).fenster(1, 0.43, -0.2, 0.08, 6, 0.05, 0.036, 0.18, LICHT, kante);
  // Vordach und Treppe
  m.quader(-0.1, 0.02, 0.0, 0.26, 0.022, 0.3, BETON).quader(-0.1, 0.02, 0.17, 0.3, 0.012, 0.06, BETON).quader(-0.1, 0.2, 0.0, 0.29, 0.02, 0.32, '#f7f2e6');
  for (const x of [-0.21, -0.1, 0.01]) m.rohr(x, 0.04, 0.13, 0.008, 0.008, 0.16, STAHL, 5, '');
  m.quader(-0.1, 0.04, -0.138, 0.16, 0.15, 0.01, gang).fenster(0, -0.134, -0.15, -0.05, 3, 0.05, 0.036, 0.13, LICHT, '');
  // Beet, Bäume, Dienstwagen, Fahnen
  m.rohr(-0.32, 0.02, 0.2, 0.1, 0.095, 0.02, '#a9a08a', 12, '#6f9440').rohr(-0.32, 0.036, 0.2, 0.055, 0.03, 0.02, '#b4482f', 8);
  baum(m, -0.43, 0.04, 0.26, '#5f8a3e'); baum(m, 0.44, 0.33, 0.22); baum(m, -0.44, 0.34, 0.2, '#7d9c46');
  auto(m, 0.04, 0.36, Math.PI / 2 + 0.05, '#23282b', 0.95); auto(m, 0.27, 0.35, Math.PI / 2 - 0.05, '#23282b', 0.95);
  for (const [x, f] of [[-0.21, farbe], [-0.15, '#e6b93a'], [-0.09, WEISS]] as const) m.rohr(x, 0.02, 0.3, 0.005, 0.004, 0.36, '#d8d2c0', 4, '').quader(x + 0.026, 0.27, 0.3, 0.05, 0.1, 0.004, f);
  m.rohr(-0.32, 0.66, -0.2, 0.009, 0.006, 0.5, '#e4dfd0', 5);
  teile.push({ modell: fahne(farbe), art: 'fahne', ort: [-0.314, 0.96, -0.2] });
}

/** Rathaus mit Uhrturm. `haube` ist das Dach des Turms. */
function rathaus(m: Modell, wand: string, dach: string, haube: 'helm' | 'zwiebel' | 'zinnen', turm: number): void {
  const stein = '#cbb998', x0 = -0.2, z0 = -0.26;
  m.quader(x0, 0.02, z0, 0.52, 0.31, 0.27, wand).quader(x0, 0.02, z0, 0.535, 0.035, 0.285, stein).quader(x0, 0.165, z0, 0.53, 0.012, 0.28, stein);
  m.satteldach(x0, 0.33, z0, 0.52, 0.23, 0.27, dach, wand, 0.025);
  for (const y of [0.075, 0.2]) m.fenster(0, -0.125, -0.42, -0.32, 2, y, 0.05, 0.075, GLAS).fenster(0, -0.125, -0.08, 0.02, 2, y, 0.05, 0.075, GLAS);
  m.fenster(2, 0.395, -0.02, 0.42, 6, 0.2, 0.045, 0.075, GLAS).fenster(3, 0.46, -0.32, -0.2, 2, 0.2, 0.045, 0.075, GLAS).fenster(1, 0.06, 0.2, 0.32, 2, 0.2, 0.045, 0.075, GLAS);
  for (const x of [-0.37, -0.03]) m.quader(x, 0.36, -0.155, 0.07, 0.09, 0.08, wand).bei(x, 0.45, -0.155, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.08, 0.05, 0.07, dach, wand, 0.012)).fenster(0, -0.115, x, x, 1, 0.38, 0.034, 0.05, LICHT);
  // Turm mit Uhr, von weitem das Zeichen der Stadt
  const z = -0.12, w = 0.17;
  m.quader(x0, 0.02, z, w, turm, w, wand).quader(x0, 0.4, z, w + 0.016, 0.014, w + 0.016, stein).quader(x0, turm + 0.02, z, w + 0.05, 0.03, w + 0.05, stein);
  m.quader(x0, 0.02, z + w / 2 + 0.004, 0.1, 0.14, 0.01, stein).quader(x0, 0.02, z + w / 2 + 0.008, 0.066, 0.115, 0.01, TUER).fenster(0, z + w / 2, x0, x0, 1, 0.24, 0.05, 0.09, LICHT).fenster(0, z + w / 2, x0, x0, 1, 0.45, 0.04, 0.07, GLAS);
  for (let s = 0; s < 4; s++) m.bei(x0, turm - 0.11, z, s * Math.PI / 2, () => m.leuchtend(0.9, () => m.quader(0, 0, w / 2 + 0.004, 0.105, 0.105, 0.01, '#fbf6e6')).quader(0, 0.05, w / 2 + 0.01, 0.012, 0.042, 0.006, TUER).bei(0.014, 0.052, w / 2 + 0.01, 0, () => m.quader(0, -0.006, 0, 0.034, 0.012, 0.006, TUER)));
  const o = turm + 0.05;
  if (haube === 'helm') { m.helm(x0, o, z, w + 0.03, 0.3, KUPFER); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.helm(x0 + a * 0.085, o, z + b * 0.085, 0.04, 0.09, KUPFER); m.rohr(x0, o + 0.28, z, 0.006, 0.004, 0.09, '#e6b93a', 4); }
  if (haube === 'zwiebel') m.rohr(x0, o, z, 0.085, 0.105, 0.05, KUPFER, 8, '').rohr(x0, o + 0.05, z, 0.105, 0.04, 0.1, KUPFER, 8).rohr(x0, o + 0.15, z, 0.03, 0.03, 0.05, WEISS, 6).rohr(x0, o + 0.2, z, 0.05, 0.002, 0.12, KUPFER, 8).rohr(x0, o + 0.3, z, 0.006, 0.004, 0.08, '#e6b93a', 4);
  if (haube === 'zinnen') { for (let i = 0; i < 4; i++) m.bei(x0, o, z, i * Math.PI / 2, () => { for (const a of [-0.09, -0.03, 0.03, 0.09]) m.quader(a, 0, 0.1, 0.034, 0.04, 0.02, stein); }); m.helm(x0, o, z, 0.13, 0.24, dach).rohr(x0, o + 0.22, z, 0.006, 0.004, 0.09, '#e6b93a', 4); }
}

/** Kirche an der rechten Seite des Markts. Köln und München bekommen zwei Türme, der Norden ein grünes Kupferdach. */
function kirche(m: Modell, stil: number): void {
  const wand = ['#d9c39a', '#827c70', '#b2553c', '#a9563e', '#c9a97c'][stil], dach = [DACH, '#59655f', '#a8452f', KUPFER, '#94452f'][stil], hoch = stil === 1 ? 0.36 : 0.26, x = 0.29;
  m.bei(x, 0, -0.18, Math.PI / 2, () => m.quader(0, 0.02, 0, 0.46, hoch, 0.21, wand).satteldach(0, 0.02 + hoch, 0, 0.46, stil === 1 ? 0.2 : 0.19, 0.21, dach, wand, 0.018));
  for (let i = 0; i < 5; i++) { const z = -0.37 + i * 0.085; m.quader(x + 0.115, 0.02, z - 0.04, 0.03, hoch * 0.86, 0.018, ton(wand, 0.12)).quader(x - 0.115, 0.02, z - 0.04, 0.03, hoch * 0.86, 0.018, ton(wand, 0.12)); }
  m.fenster(1, x + 0.105, 0.03, 0.36, 5, 0.1, 0.034, hoch * 0.5, LICHT, '').fenster(3, 0.105 - x, -0.36, -0.03, 5, 0.1, 0.034, hoch * 0.5, LICHT, '');
  // Chor am Ende
  m.rohr(x, 0.02, -0.41, 0.075, 0.075, hoch, wand, 8, '').rohr(x, 0.02 + hoch, -0.41, 0.085, 0.004, 0.13, dach, 8);
  const turm = (tx: number, tz: number, w: number, h: number) => { m.quader(tx, 0.02, tz, w, h, w, wand).quader(tx, 0.02 + h, tz, w + 0.02, 0.018, w + 0.02, ton(wand, 0.2)); for (let s = 0; s < 4; s++) m.bei(tx, 0.02 + h - 0.13, tz, s * Math.PI / 2, () => m.quader(0, 0, w / 2, w * 0.34, 0.095, 0.006, RUSS)); };
  if (stil === 1) {
    for (const s of [-1, 1]) {
      turm(x + s * 0.066, 0.08, 0.118, 0.74);
      m.helm(x + s * 0.066, 0.77, 0.08, 0.118, 0.56, wand);
      for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) m.helm(x + s * 0.066 + a * 0.052, 0.77, 0.08 + b * 0.052, 0.026, 0.13, wand);
      m.quader(x + s * 0.066, 0.3, 0.14, 0.03, 0.2, 0.006, RUSS);
    }
    m.quader(x, 0.02, 0.145, 0.06, 0.13, 0.01, TUER).helm(x, 0.55, -0.16, 0.05, 0.24, dach).fenster(0, 0.143, x, x, 1, 0.2, 0.05, 0.12, LICHT, '');
  } else if (stil === 2) {
    for (const s of [-1, 1]) { const tx = x + s * 0.068; turm(tx, 0.09, 0.118, 0.68); m.rohr(tx, 0.72, 0.09, 0.05, 0.068, 0.05, KUPFER, 8, '').rohr(tx, 0.77, 0.09, 0.068, 0.026, 0.09, KUPFER, 8).rohr(tx, 0.86, 0.09, 0.016, 0.012, 0.05, '#e6b93a', 5); }
    m.quader(x, 0.02, 0.15, 0.07, 0.14, 0.01, TUER).fenster(0, 0.147, x, x, 1, 0.24, 0.05, 0.1, LICHT, '');
  } else if (stil === 3) {
    turm(x, 0.09, 0.17, 0.56);
    m.rohr(x, 0.6, 0.09, 0.1, 0.085, 0.05, KUPFER, 8, '').rohr(x, 0.65, 0.09, 0.062, 0.062, 0.1, KUPFER, 8, '').rohr(x, 0.75, 0.09, 0.082, 0.05, 0.05, KUPFER, 8, '').rohr(x, 0.8, 0.09, 0.05, 0.002, 0.34, KUPFER, 8).rohr(x, 1.12, 0.09, 0.005, 0.004, 0.07, '#e6b93a', 4);
    m.quader(x, 0.02, 0.177, 0.08, 0.15, 0.01, TUER).fenster(0, 0.175, x, x, 1, 0.24, 0.05, 0.1, LICHT, '');
  } else {
    turm(x, 0.08, 0.16, 0.56);
    m.helm(x, 0.6, 0.08, 0.17, 0.42, stil === 4 ? '#94452f' : SCHIEFER).rohr(x, 1.0, 0.08, 0.005, 0.004, 0.08, '#e6b93a', 4).quader(x, 1.045, 0.08, 0.04, 0.008, 0.006, '#e6b93a');
    m.quader(x, 0.02, 0.162, 0.075, 0.14, 0.01, TUER).fenster(0, 0.16, x, x, 1, 0.24, 0.05, 0.1, LICHT, '');
  }
}

/** Mitte einer Stadt: Rathaus, Kirche und Wochenmarkt. Varianten: 0 schlicht, 1 Köln, 2 München, 3 Norden, 4 Franken */
export const STADTKERNE = 5;
export function stadtkern(m: Modell, variante: number): void {
  m.quader(0, -0.3, 0, 0.98, 0.32, 0.98, PFLASTER);
  for (let i = 0; i < 5; i++) m.quader(0, 0.02, 0.02 + i * 0.11, 0.96, 0.002, 0.012, '#aa9f86');
  const [wand, dach, haube, turm] = ([['#ecdcb6', '#a4452f', 'helm', 0.78], ['#e2d5bb', '#5a5f60', 'zinnen', 0.62], ['#d8cdb8', '#8d4a36', 'zwiebel', 0.8], ['#b5644a', KUPFER, 'helm', 0.84], ['#e8d2a6', '#a8452f', 'zinnen', 0.72]] as const)[variante];
  rathaus(m, wand, dach, haube, turm);
  kirche(m, variante);
  // Bürgerhäuser an der linken Seite, Giebel zum Markt
  for (const [i, f, d] of [[0, '#d99a6a', '#8f3f2b'], [1, '#c9d0b4', '#7a3f30'], [2, '#e6cf9c', '#9b4630']] as const) {
    const z = 0.08 + i * 0.135;
    m.quader(-0.4, 0.02, z, 0.15, 0.24 + (i % 2) * 0.03, 0.125, f).satteldach(-0.4, 0.26 + (i % 2) * 0.03, z, 0.15, 0.11, 0.125, d, f, 0.012);
    m.quader(-0.323, 0.02, z - 0.02, 0.008, 0.09, 0.036, TUER).fenster(1, -0.325, -z - 0.03, -z + 0.03, 2, 0.15, 0.03, 0.05, LICHT).fenster(1, -0.325, -z - 0.032, -z - 0.032, 1, 0.04, 0.034, 0.05, LICHT);
  }
  marktstand(m, -0.13, 0.14, 0.2, '#b4482f', '#7f9f3f'); marktstand(m, 0.1, 0.19, -0.25, '#3f6f8f', '#b4482f'); marktstand(m, -0.14, 0.37, Math.PI + 0.15, '#4f8577', '#c98a55'); marktstand(m, 0.12, 0.41, Math.PI - 0.1, '#d08a2e', '#8fa548');
  // Brunnen
  m.rohr(0.31, 0.02, 0.32, 0.085, 0.085, 0.045, '#a59c88', 10, '#7fb0b4').rohr(0.31, 0.06, 0.32, 0.018, 0.014, 0.1, '#a59c88', 6).rohr(0.31, 0.15, 0.32, 0.036, 0.03, 0.014, '#8d8573', 8, '#7fb0b4');
  laterne(m, 0.0, 0.29); laterne(m, 0.44, 0.2); laterne(m, -0.28, 0.46);
  for (const [x, z, f] of [[-0.05, 0.24, '#7a4c33'], [-0.21, 0.24, '#5b6f7a'], [0.02, 0.35, '#94452f'], [0.2, 0.29, '#6f7a52'], [0.22, 0.44, '#8f5c3a'], [-0.02, 0.46, '#4a4f52']] as const) mensch(m, x, z, f);
}

/** Trümmer: 0 ausgebrannte Fassade, 1 Schutthaufen mit Lorenbahn, 2 halbes Haus */
export const RUINEN = 3;
export function ruine(m: Modell, variante: number): void {
  const putz = '#b69a78', ziegel = '#94674f', schutt = '#a08f7c', hell = '#b3a591';
  m.quader(0, -0.3, 0, 0.96, 0.32, 0.96, '#8f8370');
  // Schutt: unregelmäßiger Kegel, jede Fläche ein anderer Brocken aus Putz, Stein oder Ziegel
  const wuerfel = (n: number) => Math.abs(Math.sin(n * 12.9898 + variante) * 43758.5453) % 1, brocken = [schutt, ton(schutt, 0.1), ton(schutt, -0.1), hell, schutt, ton(schutt, -0.18)], rote = [ziegel, ton(ziegel, -0.12), ton(ziegel, 0.1)];
  const haufen = (liste: readonly (readonly [number, number, number, number, number?])[]) => liste.forEach(([x, z, r, h, rot = 0.16], i) => {
    const n = 9, saat = i * 97 + 5, ring = (stufe: number, radius: number, hoehe: number): P[] => Array.from({ length: n }, (_, k) => { const w = (k + wuerfel(saat + stufe * 31 + k) * 0.7) / n * Math.PI * 2, q = radius * (0.74 + 0.5 * wuerfel(saat + stufe * 17 + k * 3)); return [x + Math.sin(w) * q, hoehe * (stufe ? 0.7 + 0.6 * wuerfel(saat + k * 7 + stufe) : 1), z + Math.cos(w) * q]; });
    const ringe = [ring(0, r, 0.012), ring(1, r * 0.68, 0.02 + h * 0.45), ring(2, r * 0.32, 0.02 + h * 0.86)], farbe = (k: number) => wuerfel(saat + k * 5.3) < rot ? rote[k % 3] : brocken[Math.floor(wuerfel(saat + k * 2.1) * brocken.length)];
    for (let s = 0; s < 2; s++) for (let k = 0; k < n; k++) { const l = (k + 1) % n; m.dreieck(ringe[s][k], ringe[s][l], ringe[s + 1][l], farbe(s * 40 + k * 2)); m.dreieck(ringe[s][k], ringe[s + 1][l], ringe[s + 1][k], farbe(s * 40 + k * 2 + 1)); }
    for (let k = 0; k < n; k++) m.dreieck(ringe[2][k], ringe[2][(k + 1) % n], [x, 0.02 + h, z], farbe(90 + k));
  });
  const steine = (liste: readonly (readonly [number, number, number])[]) => liste.forEach(([x, z, w], i) => m.bei(x, 0.015, z, i * 1.3, () => m.quader(0, 0, 0, w, w * 0.55, w * 0.7, i % 3 ? ziegel : hell)));
  // Mauer entlang x mit Fensterlöchern. `hoch` nennt je Achse, wie viele Geschosse noch stehen.
  const mauer = (x: number, z: number, hoch: readonly number[], farbe: string, achse = 0.15, geschoss = 0.19) => hoch.forEach((h, i) => {
    const mx = x + (i - (hoch.length - 1) / 2) * achse, pfeiler = achse * 0.44;
    m.quader(mx - achse / 2 + pfeiler / 4, 0.02, z, pfeiler / 2, h * geschoss, 0.05, farbe).quader(mx + achse / 2 - pfeiler / 4, 0.02, z, pfeiler / 2, Math.max(0.03, (h - (i % 2 ? 0.25 : 0.1)) * geschoss), 0.05, farbe);
    for (let g = 0; g < Math.ceil(h); g++) {
      const y = 0.02 + g * geschoss, rest = Math.min(1, h - g);
      m.quader(mx, y, z, achse - pfeiler, geschoss * 0.3 * Math.min(1, rest * 2), 0.05, farbe);
      if (rest === 1) m.quader(mx, y + geschoss * 0.82, z, achse - pfeiler, geschoss * 0.18, 0.05, farbe).quader(mx, y + geschoss * 0.86, z + 0.027, achse * 0.7, geschoss * 0.24, 0.002, '#5b4a3c').quader(mx, y + geschoss * 0.86, z - 0.027, achse * 0.7, geschoss * 0.24, 0.002, '#5b4a3c');
    }
  });
  if (variante === 0) {
    mauer(-0.04, 0.16, [2.4, 3, 2.7, 1.3, 0.5], putz);
    m.bei(-0.4, 0, -0.08, Math.PI / 2, () => mauer(0, 0, [1.1, 1.7, 2.2], ton(putz, -0.12), 0.155));
    m.bei(0.33, 0, -0.14, Math.PI / 2, () => mauer(0, 0, [0.9, 0.5], ziegel, 0.15));
    m.quader(0.02, 0.02, -0.33, 0.13, 0.6, 0.1, ziegel).quader(0.02, 0.62, -0.33, 0.09, 0.07, 0.1, ziegel).quader(0.02, 0.5, -0.33, 0.134, 0.02, 0.104, RUSS);
    haufen([[-0.12, -0.1, 0.24, 0.19], [0.13, -0.06, 0.2, 0.15], [0.3, 0.3, 0.15, 0.11, 0.7], [-0.28, 0.34, 0.12, 0.07], [0.12, -0.3, 0.15, 0.13, 0.7]]);
    m.balken([-0.3, 0.05, -0.2], [0.05, 0.36, 0.12], 0.028, RUSS).balken([-0.08, 0.05, -0.24], [0.2, 0.26, 0.13], 0.026, HOLZ_DUNKEL).balken([-0.37, 0.22, -0.1], [0.24, 0.19, -0.1], 0.022, STAHL).balken([0.2, 0.05, 0.36], [0.4, 0.16, 0.2], 0.02, STAHL);
    steine([[0.1, 0.36, 0.07], [-0.06, 0.3, 0.05], [0.4, 0.16, 0.06], [-0.4, 0.22, 0.05], [0.24, 0.42, 0.045], [-0.16, 0.42, 0.055]]);
  } else if (variante === 1) {
    haufen([[-0.13, -0.14, 0.3, 0.31], [0.13, -0.2, 0.25, 0.24], [0.02, 0.04, 0.21, 0.17, 0.6], [-0.32, 0.06, 0.15, 0.13], [0.31, -0.04, 0.16, 0.13, 0.7], [-0.36, -0.32, 0.12, 0.1]]);
    m.quader(-0.28, 0.02, -0.3, 0.05, 0.42, 0.24, putz).quader(-0.28, 0.44, -0.36, 0.05, 0.09, 0.1, putz).quader(-0.252, 0.24, -0.3, 0.004, 0.11, 0.07, RUSS).quader(0.26, 0.02, -0.34, 0.12, 0.58, 0.1, ziegel).quader(0.25, 0.6, -0.34, 0.08, 0.05, 0.1, ziegel);
    m.balken([-0.3, 0.1, 0.02], [0.06, 0.34, -0.2], 0.03, RUSS).balken([0.16, 0.08, 0.06], [-0.02, 0.36, -0.26], 0.024, STAHL).balken([0.38, 0.04, 0.02], [0.14, 0.27, -0.14], 0.026, HOLZ_DUNKEL).balken([-0.12, 0.2, -0.3], [-0.04, 0.42, -0.06], 0.018, STAHL);
    // Trümmerbahn: Gleis, Kipplore und ein Stapel geputzter Ziegel
    for (let i = 0; i < 8; i++) m.quader(-0.42 + i * 0.12, 0.02, 0.31, 0.022, 0.008, 0.13, HOLZ_DUNKEL);
    for (const z of [0.275, 0.345]) m.quader(0, 0.028, z, 0.94, 0.01, 0.01, '#6f7a80');
    m.bei(-0.12, 0.036, 0.31, 0, () => { for (const a of [-0.045, 0.045]) for (const b of [-0.035, 0.035]) m.quader(a, 0, b, 0.03, 0.03, 0.01, '#26282a'); m.quader(0, 0.02, 0, 0.13, 0.014, 0.055, '#3f4a4d').flaeche([-0.07, 0.035, 0.03], [0.07, 0.035, 0.03], [0.085, 0.11, 0.062], [-0.085, 0.11, 0.062], '#8c4a32').flaeche([0.07, 0.035, -0.03], [-0.07, 0.035, -0.03], [-0.085, 0.11, -0.062], [0.085, 0.11, -0.062], '#8c4a32').flaeche([0.07, 0.035, 0.03], [0.07, 0.035, -0.03], [0.085, 0.11, -0.062], [0.085, 0.11, 0.062], '#743b28').flaeche([-0.07, 0.035, -0.03], [-0.07, 0.035, 0.03], [-0.085, 0.11, 0.062], [-0.085, 0.11, -0.062], '#743b28').klumpen(0, 0.07, 0, 0.066, 0.075, schutt, 6); });
    for (const [x, y] of [[0.24, 0], [0.33, 0], [0.285, 0.055]]) m.quader(x, 0.02 + y, 0.2, 0.08, 0.052, 0.09, ziegel, '#b56b50');
    mensch(m, 0.12, 0.25, '#5b6f7a'); mensch(m, 0.24, 0.42, '#7a4c33');
    steine([[-0.3, 0.43, 0.055], [0.08, 0.43, 0.05], [0.42, 0.12, 0.06], [-0.42, 0.18, 0.05]]);
  } else {
    // Halbes Haus: links steht es noch, rechts sieht man in die Zimmer.
    const boden = [0.02, 0.24, 0.46], tapete = ['#8fa08a', '#c98f6a', '#a9b7bd'];
    m.quader(-0.42, 0.02, -0.1, 0.04, 0.66, 0.5, putz).quader(-0.2, 0.02, -0.33, 0.48, 0.66, 0.04, putz).quader(-0.24, 0.02, 0.14, 0.36, 0.44, 0.04, putz).quader(-0.34, 0.46, 0.14, 0.16, 0.22, 0.04, putz).quader(-0.2, 0.46, 0.14, 0.12, 0.09, 0.04, putz);
    boden.forEach((y, i) => { const w = [0.5, 0.44, 0.34][i]; if (i) m.quader(-0.42 + w / 2, y - 0.025, -0.1, w, 0.025, 0.47, HOLZ).quader(-0.42 + w, y - 0.025, -0.1, 0.012, 0.025, 0.47, RUSS); m.quader(-0.42 + w * 0.5 + 0.01, y, -0.306, w - 0.05, 0.19, 0.008, tapete[i]).quader(-0.396, y, -0.1, 0.008, 0.19, 0.42, ton(tapete[i], -0.12)); });
    m.quader(-0.14, 0.02, -0.1, 0.03, 0.62, 0.42, ton(putz, -0.1)).quader(-0.122, 0.24, -0.1, 0.006, 0.19, 0.4, tapete[1]).quader(-0.122, 0.05, -0.14, 0.008, 0.14, 0.07, TUER);
    m.quader(-0.06, 0.24, -0.24, 0.09, 0.05, 0.08, '#d9c7a2').quader(-0.09, 0.24, -0.29, 0.012, 0.1, 0.08, HOLZ_DUNKEL);
    m.fenster(0, 0.158, -0.34, -0.2, 2, 0.08, 0.06, 0.1, RUSS).fenster(0, 0.158, -0.34, -0.2, 2, 0.29, 0.06, 0.1, RUSS).fenster(0, 0.158, -0.34, -0.34, 1, 0.51, 0.06, 0.1, RUSS).fenster(3, 0.438, -0.2, 0.04, 3, 0.29, 0.06, 0.1, RUSS).fenster(3, 0.438, -0.2, 0.04, 3, 0.08, 0.06, 0.1, RUSS);
    // Dachrest mit offenen Sparren
    m.bei(-0.3, 0.68, -0.1, 0, () => m.satteldach(0, 0, 0, 0.24, 0.2, 0.5, '#8a4532', putz, 0.02));
    for (const x of [-0.12, -0.03, 0.05]) m.balken([x, 0.66, 0.16], [x, 0.88, -0.1], 0.02, HOLZ_DUNKEL).balken([x, 0.66, -0.35], [x, 0.88, -0.1], 0.02, HOLZ_DUNKEL);
    m.balken([-0.18, 0.88, -0.1], [0.08, 0.88, -0.1], 0.022, HOLZ_DUNKEL).quader(-0.34, 0.78, -0.22, 0.07, 0.2, 0.07, ziegel);
    haufen([[0.2, -0.12, 0.25, 0.22], [0.31, 0.15, 0.16, 0.12, 0.6], [0.08, 0.16, 0.15, 0.12], [0.3, -0.32, 0.15, 0.14, 0.7], [-0.1, 0.34, 0.1, 0.06]]);
    m.balken([0.02, 0.22, -0.02], [0.32, 0.05, 0.1], 0.024, HOLZ_DUNKEL).balken([-0.02, 0.44, -0.2], [0.3, 0.12, -0.26], 0.022, STAHL).balken([0.1, 0.05, 0.3], [0.4, 0.2, -0.02], 0.022, RUSS);
    steine([[0.4, 0.34, 0.06], [0.16, 0.38, 0.05], [-0.3, 0.36, 0.055], [0.42, -0.1, 0.05], [0.02, 0.42, 0.045]]);
  }
}

/** Wäscheleine zwischen zwei Pfosten */
function leine(m: Modell, x0: number, x1: number, z: number, h = 0.15): void {
  for (const x of [x0, x1]) m.quader(x, 0.02, z, 0.012, h, 0.012, HOLZ_DUNKEL);
  m.balken([x0, 0.01 + h, z], [x1, 0.01 + h, z], 0.005, '#e8e0cc');
  const n = Math.floor((x1 - x0) / 0.055), f = [WEISS, '#8fb0bd', '#d08a72', WEISS, '#d9c47e'];
  for (let i = 0; i < n; i++) m.quader(x0 + 0.035 + i * 0.055, 0.01 + h - 0.062, z, 0.04, 0.06 - (i % 2) * 0.016, 0.006, f[i % f.length]);
}
const beet = (m: Modell, x: number, z: number, w: number, t: number, hex = '#5f8f3c'): void => {
  m.quader(x, 0.02, z, w, 0.012, t, '#6b5233');
  const n = Math.max(2, Math.round(w / 0.045)), k = Math.max(1, Math.round(t / 0.055));
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.helm(x - w / 2 + (i + 0.5) * w / n, 0.03, z - t / 2 + (j + 0.5) * t / k, 0.026, 0.034, (i + j) % 3 ? hex : '#8fae4a');
};

/** Wohnhaus in drei Stufen: 1 Notwohnung, 2 Siedlungshaus, 3 gutes Wohnhaus. Je drei Varianten. */
export const WOHNHAEUSER = 3;
export function wohnhaus(m: Modell, rauch: P[], stufe: number, variante: number): void {
  if (stufe <= 1) notwohnung(m, rauch, variante); else if (stufe === 2) siedlungshaus(m, rauch, variante); else guteshaus(m, rauch, variante);
}

function notwohnung(m: Modell, rauch: P[], v: number): void {
  m.quader(0, -0.3, 0, 0.88, 0.32, 0.88, v === 2 ? '#8f8a62' : '#93925f').quader(-0.02, 0.02, 0.32, 0.12, 0.004, 0.24, '#a48e66');
  const rohrofen = (x: number, y: number, z: number, h: number) => { m.rohr(x, y, z, 0.016, 0.016, h, '#3b3f3f', 6, '').rohr(x, y + h, z, 0.03, 0.004, 0.026, '#3b3f3f', 6); rauch.push([x, y + h + 0.03, z]); };
  if (v === 0) {
    // Nissenhütte
    m.bei(-0.02, 0.02, -0.08, -Math.PI / 2, () => {
      m.tonne(0, 0, 0, 0.62, 0.225, '#8f9a98', '#7b8785', '#a98a5e', 9, 13);
      m.quader(0.306, 0.0, 0.03, 0.012, 0.15, 0.075, TUER).quader(0.306, 0.085, -0.05, 0.012, 0.055, 0.05, WEISS).leuchtend(0.3, () => m.quader(0.309, 0.09, -0.05, 0.012, 0.045, 0.04, LICHT)).quader(0.306, 0.05, 0.13, 0.012, 0.045, 0.045, WEISS).leuchtend(0.7, () => m.quader(0.309, 0.054, 0.13, 0.012, 0.037, 0.037, LICHT));
      // Gauben im Blech
      for (const [x, s] of [[-0.12, 1], [0.12, 1], [0, -1]]) m.quader(x, 0.1, s * 0.2, 0.1, 0.075, 0.06, '#a4adaa').quader(x, 0.12, s * 0.232, 0.066, 0.04, 0.004, WEISS).leuchtend(0.5 + x, () => m.quader(x, 0.124, s * 0.235, 0.056, 0.032, 0.004, LICHT));
    });
    rohrofen(0.05, 0.2, -0.2, 0.17);
    leine(m, 0.24, 0.4, 0.1); beet(m, -0.34, 0.26, 0.13, 0.26); m.quader(0.31, 0.02, -0.28, 0.13, 0.05, 0.2, '#8b6238').quader(0.31, 0.07, -0.28, 0.1, 0.03, 0.17, '#9c7144');
    m.rohr(0.24, 0.02, 0.27, 0.034, 0.034, 0.08, '#6f7a80', 8, '#7fa6b0'); mensch(m, 0.09, 0.33, '#5b6f7a');
  } else if (v === 1) {
    // Baracke aus Brettern mit Dachpappe
    m.quader(-0.02, 0.02, -0.12, 0.72, 0.17, 0.3, '#9a7a50');
    for (let i = 0; i < 15; i++) m.quader(-0.37 + i * 0.05, 0.02, 0.0315, 0.006, 0.17, 0.004, '#7d6040');
    m.satteldach(-0.02, 0.19, -0.12, 0.72, 0.1, 0.3, '#4b4d4a', '#9a7a50', 0.035);
    for (const x of [-0.2, 0, 0.2]) m.quader(x - 0.02, 0.24, -0.02, 0.007, 0.012, 0.22, '#6a6b66');
    m.fenster(0, 0.032, -0.29, -0.17, 2, 0.085, 0.06, 0.06, LICHT).fenster(0, 0.032, 0.14, 0.26, 2, 0.085, 0.06, 0.06, LICHT).fenster(2, 0.272, -0.26, 0.28, 4, 0.085, 0.06, 0.06, LICHT);
    m.quader(-0.03, 0.02, 0.034, 0.08, 0.14, 0.01, TUER).quader(-0.03, 0.02, 0.07, 0.12, 0.02, 0.07, HOLZ);
    rohrofen(0.2, 0.22, -0.2, 0.15); m.rohr(-0.22, 0.24, -0.18, 0.016, 0.016, 0.12, '#3b3f3f', 6);
    leine(m, 0.1, 0.38, 0.24); beet(m, -0.28, 0.3, 0.24, 0.16); m.rohr(0.36, 0.02, 0.06, 0.034, 0.034, 0.08, '#7a5634', 8, '#7fa6b0');
    mensch(m, 0.2, 0.33, '#94452f'); mensch(m, 0.26, 0.35, '#6f7a52');
  } else {
    // Behelfsheim aus einem stehen gebliebenen Erdgeschoss
    m.quader(-0.06, 0.02, -0.08, 0.56, 0.2, 0.4, '#a5644a').quader(-0.3, 0.22, -0.08, 0.08, 0.12, 0.4, '#a5644a').quader(-0.3, 0.34, -0.2, 0.08, 0.1, 0.14, '#98583f').quader(-0.02, 0.02, -0.08, 0.565, 0.05, 0.405, '#b9ab98');
    m.flaeche([-0.27, 0.3, 0.15], [0.25, 0.2, 0.15], [0.25, 0.24, -0.31], [-0.27, 0.34, -0.31], '#6f7f74').flaeche([-0.27, 0.27, 0.15], [0.25, 0.17, 0.15], [0.25, 0.2, 0.15], [-0.27, 0.3, 0.15], '#5d6b61').flaeche([0.25, 0.17, 0.15], [0.25, 0.21, -0.31], [0.25, 0.24, -0.31], [0.25, 0.2, 0.15], '#5d6b61');
    for (const [x, z] of [[-0.1, 0.06], [0.12, -0.14], [0.0, -0.24]]) m.quader(x, 0.285 - x * 0.19 - 0.02, z, 0.07, 0.05, 0.05, '#b9ab98');
    m.quader(0.02, 0.02, 0.124, 0.085, 0.155, 0.01, '#6f5638').fenster(0, 0.122, -0.2, -0.1, 2, 0.09, 0.055, 0.07, LICHT).fenster(0, 0.122, 0.15, 0.15, 1, 0.09, 0.07, 0.07, LICHT).fenster(1, 0.222, -0.02, 0.18, 2, 0.08, 0.055, 0.06, LICHT);
    m.balken([0.27, 0.13, -0.06], [0.33, 0.13, -0.06], 0.028, '#3b3f3f'); rohrofen(0.33, 0.12, -0.06, 0.27);
    m.klumpen(0.32, 0.0, -0.3, 0.11, 0.1, '#a08f7c', 6).klumpen(0.22, 0.0, -0.36, 0.08, 0.07, '#a0583f', 6);
    beet(m, 0.28, 0.27, 0.2, 0.2); leine(m, -0.38, -0.12, 0.32); m.quader(-0.37, 0.02, 0.18, 0.09, 0.06, 0.1, '#a0583f', '#b56b50'); mensch(m, 0.1, 0.26, '#8f5c3a');
  }
}

function siedlungshaus(m: Modell, rauch: P[], v: number): void {
  m.quader(0, -0.3, 0, 0.88, 0.32, 0.88, '#86a055').quader(0, 0.02, 0.32, 0.1, 0.008, 0.24, '#c9b58d');
  for (const s of [-1, 1]) zaun(m, s * 0.07, 0.42, s * 0.42, 0.42, 5, WEISS);
  if (v === 0) {
    m.quader(-0.06, 0.02, -0.06, 0.5, 0.24, 0.42, PUTZ).quader(-0.06, 0.02, -0.06, 0.515, 0.04, 0.435, '#b3a68c').satteldach(-0.06, 0.26, -0.06, 0.5, 0.31, 0.42, '#b4482f', PUTZ, 0.035);
    m.quader(-0.18, 0.44, -0.12, 0.065, 0.2, 0.065, ZIEGEL).quader(-0.18, 0.64, -0.12, 0.08, 0.015, 0.08, '#8a4631'); rauch.push([-0.18, 0.68, -0.12]);
    m.quader(0.26, 0.02, -0.12, 0.16, 0.17, 0.26, '#d9c7a2').flaeche([0.17, 0.27, 0.03], [0.37, 0.18, 0.03], [0.37, 0.18, -0.27], [0.17, 0.27, -0.27], '#9c3f2a').flaeche([0.18, 0.19, 0.012], [0.34, 0.19, 0.012], [0.34, 0.192, 0.012], [0.18, 0.262, 0.012], '#d9c7a2');
    m.quader(0, 0.02, 0.154, 0.085, 0.165, 0.012, '#55705a').quader(0, 0.02, 0.19, 0.11, 0.018, 0.06, BETON).quader(0, 0.2, 0.18, 0.13, 0.014, 0.07, '#9c3f2a');
    m.fenster(0, 0.152, -0.22, -0.12, 2, 0.1, 0.062, 0.085, LICHT).fenster(0, 0.152, 0.11, 0.11, 1, 0.1, 0.062, 0.085, LICHT);
    for (const x of [-0.265, -0.17, 0.066, 0.156]) m.quader(x, 0.095, 0.156, 0.02, 0.095, 0.008, '#55705a');
    m.fenster(3, 0.312, -0.14, 0.02, 2, 0.1, 0.06, 0.085, LICHT).fenster(3, 0.312, -0.06, -0.06, 1, 0.32, 0.06, 0.08, LICHT).fenster(1, 0.192, 0.06, 0.06, 1, 0.32, 0.06, 0.08, LICHT).fenster(2, 0.272, -0.12, 0.24, 3, 0.1, 0.06, 0.085, LICHT);
    beet(m, -0.29, 0.29, 0.2, 0.16); baum(m, 0.33, 0.22, 0.32); m.quader(0.34, 0.02, -0.34, 0.12, 0.1, 0.1, HOLZ).quader(0.34, 0.12, -0.34, 0.14, 0.012, 0.12, HOLZ_DUNKEL);
  } else if (v === 1) {
    // Doppelhaus mit Gauben
    const wand = '#e3c78f';
    m.quader(0, 0.02, -0.08, 0.66, 0.24, 0.38, wand).quader(0, 0.02, -0.08, 0.675, 0.035, 0.395, '#b3a68c').satteldach(0, 0.26, -0.08, 0.66, 0.26, 0.38, '#96412c', wand, 0.035).quader(0, 0.02, 0.113, 0.014, 0.24, 0.006, '#b3a68c');
    m.quader(0, 0.44, -0.08, 0.09, 0.17, 0.075, ZIEGEL); rauch.push([0, 0.64, -0.08]);
    for (const s of [-1, 1]) {
      m.quader(s * 0.09, 0.02, 0.114, 0.075, 0.155, 0.012, s > 0 ? '#7a3f30' : '#3f5f73').quader(s * 0.09, 0.02, 0.15, 0.1, 0.016, 0.06, BETON).fenster(0, 0.112, s * 0.23, s * 0.23, 1, 0.09, 0.1, 0.085, LICHT).fenster(s > 0 ? 1 : 3, 0.332, s * 0.08, s * 0.08, 1, 0.1, 0.06, 0.08, LICHT).fenster(s > 0 ? 1 : 3, 0.332, s * 0.08, s * 0.08, 1, 0.31, 0.055, 0.07, LICHT);
      m.quader(s * 0.18, 0.31, 0.05, 0.13, 0.095, 0.1, wand).quader(s * 0.18, 0.405, 0.045, 0.16, 0.014, 0.14, '#96412c').fenster(0, 0.102, s * 0.18, s * 0.18, 1, 0.33, 0.08, 0.055, LICHT);
      beet(m, s * 0.28, 0.27, 0.2, 0.12, s > 0 ? '#5f8f3c' : '#b4693a');
    }
    m.fenster(2, 0.272, -0.24, 0.24, 4, 0.1, 0.06, 0.08, LICHT);
    leine(m, 0.16, 0.38, -0.38); baum(m, -0.36, -0.36, 0.26, '#7d9c46');
  } else {
    // Mietshaus des sozialen Wohnungsbaus: schlicht, drei Geschosse
    const wand = '#d8cdb0';
    m.quader(0, 0.02, -0.08, 0.68, 0.44, 0.28, wand).quader(0, 0.02, -0.08, 0.695, 0.05, 0.295, '#9d9079').satteldach(0, 0.46, -0.08, 0.68, 0.14, 0.28, '#96412c', wand, 0.025);
    for (const y of [0.09, 0.22, 0.35]) m.fenster(0, 0.062, -0.29, -0.13, 3, y, 0.05, 0.07, LICHT).fenster(0, 0.062, 0.13, 0.29, 3, y, 0.05, 0.07, LICHT).fenster(2, 0.222, -0.28, 0.28, 6, y, 0.05, 0.07, LICHT).fenster(1, 0.342, 0.08, 0.08, 1, y, 0.05, 0.07, LICHT);
    m.quader(0, 0.02, 0.064, 0.1, 0.4, 0.014, '#c9b994').quader(0, 0.02, 0.07, 0.066, 0.13, 0.014, '#55705a').quader(0, 0.16, 0.1, 0.12, 0.012, 0.08, BETON).fenster(0, 0.07, 0, 0, 1, 0.21, 0.04, 0.17, LICHT);
    for (const x of [-0.2, 0.2]) { m.quader(x, 0.56, -0.1, 0.07, 0.11, 0.06, ZIEGEL); }
    rauch.push([-0.2, 0.7, -0.1]);
    m.quader(0.33, 0.02, 0.25, 0.09, 0.05, 0.006, HOLZ); leine(m, -0.39, -0.16, 0.26, 0.17); baum(m, 0.36, 0.26, 0.24); baum(m, -0.37, -0.36, 0.28, '#5f8a3e');
    mensch(m, 0.1, 0.24, '#3f5f73'); mensch(m, 0.14, 0.25, '#b4693a');
  }
}

function guteshaus(m: Modell, rauch: P[], v: number): void {
  m.quader(0, -0.3, 0, 0.92, 0.32, 0.92, '#7f9f4c').quader(0.02, 0.02, 0.33, 0.1, 0.008, 0.26, '#d6cbb2');
  const hecke = '#4f7a38';
  if (v === 0) {
    // Einfamilienhaus mit Walmdach, Terrasse und Garage
    const wand = '#f3ead4';
    m.quader(-0.1, 0.02, -0.12, 0.5, 0.29, 0.38, wand).quader(-0.1, 0.02, -0.12, 0.515, 0.04, 0.395, '#a89c86').walmdach(-0.1, 0.31, -0.12, 0.5, 0.22, 0.38, '#a8402a', 0.04);
    m.quader(-0.22, 0.42, -0.12, 0.07, 0.19, 0.07, '#d9cdb4').quader(-0.22, 0.61, -0.12, 0.085, 0.014, 0.085, '#8a4631'); rauch.push([-0.22, 0.64, -0.12]);
    m.quader(0.27, 0.02, -0.14, 0.22, 0.17, 0.3, wand).quader(0.27, 0.19, -0.14, 0.25, 0.022, 0.33, '#8d8573').quader(0.27, 0.02, 0.012, 0.15, 0.125, 0.012, '#4f7a86').quader(0.27, 0.02, 0.2, 0.15, 0.006, 0.4, '#cfc4aa');
    m.quader(-0.24, 0.02, 0.15, 0.24, 0.02, 0.16, '#cfc4aa').fenster(0, 0.072, -0.3, -0.17, 3, 0.05, 0.056, 0.16, LICHT).quader(0.02, 0.02, 0.074, 0.08, 0.17, 0.012, '#7a4a2c').fenster(0, 0.072, 0.1, 0.1, 1, 0.12, 0.045, 0.08, LICHT);
    m.quader(-0.235, 0.215, 0.13, 0.25, 0.01, 0.13, '#d08a2e').quader(-0.235, 0.215, 0.13, 0.05, 0.0115, 0.131, WEISS).quader(0.02, 0.215, 0.11, 0.13, 0.014, 0.08, '#f7f2e6');
    m.fenster(3, 0.352, -0.24, 0.0, 3, 0.12, 0.06, 0.09, LICHT).fenster(2, 0.312, -0.08, 0.28, 4, 0.12, 0.06, 0.09, LICHT);
    m.quader(-0.27, 0.04, 0.16, 0.05, 0.035, 0.05, WEISS).quader(-0.2, 0.04, 0.17, 0.03, 0.03, 0.03, '#b4482f').quader(-0.34, 0.04, 0.17, 0.03, 0.03, 0.03, '#b4482f');
    auto(m, 0.27, 0.22, 0, '#5b8fa3', 1.02); baum(m, -0.37, 0.33, 0.3); baum(m, 0.37, -0.38, 0.32, '#5f8a3e');
    m.quader(-0.2, 0.02, 0.43, 0.42, 0.07, 0.04, hecke).quader(-0.43, 0.02, 0.1, 0.035, 0.07, 0.68, hecke); m.klumpen(-0.1, 0.02, 0.3, 0.04, 0.05, '#c9536a', 6).klumpen(-0.18, 0.02, 0.33, 0.035, 0.045, '#e6c04a', 6);
  } else if (v === 1) {
    // Neubau mit Balkonen: viel Glas, helle Farben
    const wand = '#ecdfc2', bunt = ['#c9744f', '#5f93a3', '#d9a94a'];
    m.quader(-0.04, 0.02, -0.12, 0.66, 0.5, 0.32, wand).quader(-0.04, 0.02, -0.12, 0.675, 0.045, 0.335, '#8d8573').satteldach(-0.04, 0.52, -0.12, 0.66, 0.1, 0.32, '#5b6466', wand, 0.04);
    [0.09, 0.24, 0.39].forEach((y, i) => {
      m.fenster(0, 0.042, -0.3, -0.21, 2, y, 0.06, 0.09, LICHT).fenster(0, 0.042, 0.15, 0.24, 2, y - 0.02, 0.06, 0.11, LICHT).fenster(2, 0.282, -0.26, 0.32, 6, y, 0.055, 0.08, LICHT).fenster(1, 0.292, 0.04, 0.2, 2, y, 0.055, 0.08, LICHT);
      if (i) m.quader(0.195, y - 0.035, 0.085, 0.2, 0.012, 0.09, BETON).quader(0.195, y - 0.023, 0.127, 0.2, 0.055, 0.008, bunt[i]).quader(0.099, y - 0.023, 0.085, 0.008, 0.055, 0.085, bunt[i]).quader(0.291, y - 0.023, 0.085, 0.008, 0.055, 0.085, bunt[i]).quader(0.15, y + 0.032, 0.125, 0.06, 0.02, 0.02, '#5f8f3c');
    });
    m.quader(-0.06, 0.02, 0.05, 0.1, 0.46, 0.03, bunt[0]).quader(-0.06, 0.02, 0.066, 0.07, 0.15, 0.006, '#4a3524').quader(-0.06, 0.185, 0.1, 0.16, 0.014, 0.1, '#f7f2e6').fenster(0, 0.066, -0.06, -0.06, 1, 0.23, 0.045, 0.2, LICHT);
    m.quader(-0.24, 0.6, -0.12, 0.07, 0.09, 0.06, ZIEGEL).balken([0.16, 0.6, -0.12], [0.16, 0.76, -0.12], 0.008, '#3b3f3f').balken([0.1, 0.74, -0.12], [0.22, 0.74, -0.12], 0.007, '#3b3f3f').balken([0.12, 0.71, -0.12], [0.2, 0.71, -0.12], 0.007, '#3b3f3f'); rauch.push([-0.24, 0.72, -0.12]);
    m.quader(0.33, 0.02, 0.3, 0.2, 0.005, 0.26, '#a59c88'); auto(m, 0.3, 0.29, 0.05, '#b4482f', 1.02); auto(m, 0.4, 0.28, 0, '#e8dfc6', 1.02);
    baum(m, -0.36, 0.28, 0.3, '#5f8a3e'); m.quader(-0.2, 0.02, 0.41, 0.34, 0.06, 0.04, hecke).klumpen(-0.16, 0.02, 0.3, 0.05, 0.05, '#e6c04a', 6).klumpen(-0.24, 0.02, 0.27, 0.045, 0.05, '#c9536a', 6);
    mensch(m, 0.08, 0.3, '#94452f'); mensch(m, 0.12, 0.31, '#3f5f73');
  } else {
    // Haus mit Quergiebel und Obstgarten
    const wand = '#ead9b4';
    m.quader(-0.04, 0.02, -0.12, 0.56, 0.27, 0.36, wand).quader(-0.04, 0.02, -0.12, 0.575, 0.05, 0.375, '#a0583f').satteldach(-0.04, 0.29, -0.12, 0.56, 0.3, 0.36, '#8f3a27', wand, 0.04);
    m.quader(-0.16, 0.02, 0.08, 0.22, 0.27, 0.1, wand).bei(-0.16, 0.29, 0.02, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.24, 0.22, 0.22, '#8f3a27', wand, 0.03));
    m.quader(0.12, 0.48, -0.14, 0.07, 0.18, 0.07, ZIEGEL); rauch.push([0.12, 0.7, -0.14]);
    m.fenster(0, 0.132, -0.2, -0.12, 2, 0.1, 0.058, 0.1, LICHT).fenster(0, 0.142, -0.16, -0.16, 1, 0.32, 0.06, 0.08, LICHT).quader(0.03, 0.02, 0.064, 0.085, 0.17, 0.012, '#55705a').quader(0.03, 0.21, 0.1, 0.14, 0.012, 0.09, '#8f3a27').quader(0.085, 0.02, 0.135, 0.012, 0.19, 0.012, WEISS).fenster(0, 0.062, 0.14, 0.14, 1, 0.1, 0.09, 0.1, LICHT);
    for (const x of [0.08, 0.2]) m.quader(x, 0.095, 0.066, 0.02, 0.11, 0.008, '#55705a');
    m.fenster(3, 0.322, -0.22, 0.0, 3, 0.1, 0.055, 0.09, LICHT).fenster(1, 0.242, 0.04, 0.2, 2, 0.1, 0.055, 0.09, LICHT).fenster(1, 0.242, 0.12, 0.12, 1, 0.34, 0.06, 0.08, LICHT).fenster(2, 0.302, -0.18, 0.26, 4, 0.1, 0.055, 0.09, LICHT);
    // Wintergarten
    m.quader(0.31, 0.02, -0.12, 0.14, 0.15, 0.24, '#a9c4c4').quader(0.31, 0.17, -0.12, 0.16, 0.012, 0.26, WEISS).leuchtend(0.4, () => m.quader(0.31, 0.04, 0.003, 0.11, 0.1, 0.004, LICHT));
    m.quader(0.33, 0.02, 0.26, 0.15, 0.005, 0.36, '#cfc4aa'); auto(m, 0.33, 0.24, 0, '#3f6b52', 1.02);
    for (const [x, z] of [[-0.37, 0.3], [-0.2, 0.34], [-0.39, -0.36]]) { baum(m, x, z, 0.26, '#6f9440'); m.quader(x + 0.05, 0.14, z + 0.05, 0.02, 0.02, 0.02, '#c9442f').quader(x - 0.04, 0.17, z + 0.06, 0.02, 0.02, 0.02, '#c9442f'); }
    for (const s of [-1, 1]) zaun(m, s > 0 ? 0.08 : -0.44, 0.44, s > 0 ? 0.24 : -0.04, 0.44, s > 0 ? 3 : 7, WEISS);
  }
}
