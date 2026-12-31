import type { Armeefeld } from '../schnittstelle';
import { baum, BETON, GLAS, HOLZ, HOLZ_DUNKEL, laterne, LAUB, LICHT, marktstand, TUER, WEISS, zaun, ZIEGEL } from './bauteile';
import { ton } from './farben';
import { Modell } from './modell';
import { mensch } from './stadtmodelle';
import { bauschild } from './werkmodelle';

/*
 * Das Feld bei Bremen, vier Felder groß: erst vermessen, danach Sportplatz oder Kaserne. Vorn ist +z, die Mitte liegt bei 0.
 * Alles wächst mit `waechst`. Bis 1 ist gebaut, und mit jeder Division nach der ersten geht es eins weiter: Die Kaserne wird belebter, abgerissen wird nichts.
 */

const RASEN = '#93a862', HANG = '#9d8c66', KIES = '#c3b490', PLATTE = '#cfcabb', PUTZ = '#e0d4b6', SOCKEL = '#a3957a', DACH = '#7a4335', TOR = '#4f6a55', GRAU = '#6f6a60', PLANE = '#8a8465', ROT = '#b4482f';
const LEUTE = ['#94452f', '#3f5f73', '#7a4c33', '#6f7a52', '#5b6f7a', '#8f5c3a'];
type XZ = readonly [number, number];
const platte = (m: Modell, x: number, z: number, w: number, t: number, hex: string, y: number): void => { m.flaeche([x - w / 2, y, z + t / 2], [x + w / 2, y, z + t / 2], [x + w / 2, y, z - t / 2], [x - w / 2, y, z - t / 2], hex); };

/** Vier Pflöcke mit rotem Kopf, eine Schnur, dazu zwei Leute mit Messlatte und Dreibein. `boden` sagt, wie hoch die Wiese gegen die Mitte liegt. */
export function pfloecke(m: Modell, boden: (x: number, z: number) => number = () => 0): void {
  const ecken: XZ[] = [[-0.86, -0.86], [0.86, -0.86], [0.86, 0.86], [-0.86, 0.86]], hoch = 0.23, auf = (x: number, z: number, f: () => void): void => { m.bei(x, boden(x, z), z, 0, f); };
  ecken.forEach(([x, z], i) => {
    auf(x, z, () => m.quader(0, -0.1, 0, 0.045, 0.31, 0.045, '#c8a06a').quader(0, 0.21, 0, 0.049, 0.07, 0.049, ROT).quader(0, 0.12, 0, 0.049, 0.03, 0.049, WEISS));
    // Die Schnur folgt der Wiese und hängt in der Mitte durch.
    const [a, b] = ecken[(i + 1) % 4], p = (t: number): [number, number, number] => { const u = x + (a - x) * t, v = z + (b - z) * t; return [u, boden(u, v) + hoch - 0.09 * Math.sin(Math.PI * t), v]; };
    for (let k = 0; k < 5; k++) { m.balken(p(k / 5), p((k + 1) / 5), 0.013, '#fbf6e8'); if (k) { const [u, h, v] = p(k / 5); m.quader(u, h - 0.05, v, 0.022, 0.05, 0.022, ROT); } }
  });
  auf(0.12, 0.16, () => { for (const [x, z] of [[-0.05, 0.03], [0.05, 0.03], [0, -0.055]]) m.balken([x, 0, z], [0, 0.12, 0], 0.009, HOLZ_DUNKEL); m.quader(0, 0.12, 0, 0.034, 0.03, 0.05, '#c79a3c').quader(0, 0.129, 0.03, 0.014, 0.014, 0.02, '#33383a'); });
  auf(0.12, 0.06, () => mensch(m, 0, 0, LEUTE[1])); auf(-0.5, 0.5, () => { mensch(m, 0.03, 0, LEUTE[2]); for (let i = 0; i < 6; i++) m.quader(-0.02, 0.02 + i * 0.035, 0.01, 0.014, 0.035, 0.008, i % 2 ? WEISS : ROT); });
}

/* ---------- Kaserne ---------- */

/** Zwei Geschosse, Walmdach und Gauben, Fenster vorn und hinten */
function block(m: Modell, x: number, z: number, w: number, winkel: number, ab: number, eingang = false): void {
  const t = 0.27, h = 0.31, n = Math.round(w / 0.115), vorn = t / 2;
  m.bei(x, 0.02, z, winkel, () => {
    m.waechst(ab, ab + 0.3, h + 0.2, () => {
      m.quader(0, 0, 0, w, h, t, PUTZ).quader(0, 0, 0, w + 0.016, 0.045, t + 0.016, SOCKEL).quader(0, h - 0.012, 0, w + 0.03, 0.016, t + 0.03, '#efe6cf');
      for (const y of [0.075, 0.2]) for (const s of [0, 2]) m.fenster(s, vorn, -w / 2 + 0.075, w / 2 - 0.075, n, y, 0.044, 0.07, GLAS, '#f3ead2');
      if (!eingang) m.quader(0, 0, vorn + 0.006, 0.07, 0.125, 0.012, TOR).quader(0, 0.125, vorn + 0.02, 0.1, 0.012, 0.05, SOCKEL);
    }, 0.02);
    m.waechst(ab + 0.3, ab + 0.38, h + 0.2, () => {
      m.walmdach(0, h, 0, w, 0.15, t, DACH, 0.032);
      for (let i = 0; i < Math.round(w / 0.36); i++) { const u = (i - (Math.round(w / 0.36) - 1) / 2) * 0.36; if (!eingang || Math.abs(u) > 0.2) m.quader(u, h + 0.03, vorn - 0.05, 0.085, 0.075, 0.09, PUTZ).quader(u, h + 0.105, vorn - 0.055, 0.105, 0.014, 0.12, DACH).fenster(0, vorn - 0.005, u, u, 1, h + 0.045, 0.045, 0.042, GLAS, ''); }
      for (const s of [-1, 1]) m.quader(s * w * 0.27, h + 0.1, -0.03, 0.045, 0.12, 0.045, ZIEGEL).quader(s * w * 0.27, h + 0.22, -0.03, 0.055, 0.012, 0.055, SOCKEL);
    }, h + 0.02);
    // Der Mittelbau mit Giebel, Uhr und Freitreppe
    if (eingang) m.waechst(ab + 0.28, ab + 0.4, h + 0.24, () => {
      m.quader(0, 0, vorn + 0.03, 0.3, h + 0.03, 0.08, '#eadfc4').bei(0, h + 0.03, vorn + 0.03, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.09, 0.12, 0.3, DACH, '#eadfc4', 0.018));
      for (const s of [-1, 1]) for (const y of [0.075, 0.2]) m.fenster(0, vorn + 0.07, s * 0.1, s * 0.1, 1, y, 0.04, 0.07, GLAS, '#f3ead2');
      m.fenster(0, vorn + 0.07, 0, 0, 1, 0.2, 0.05, 0.07, GLAS, '#f3ead2').quader(0, 0.02, vorn + 0.075, 0.075, 0.125, 0.012, TOR).quader(0, 0.155, vorn + 0.095, 0.13, 0.014, 0.06, SOCKEL).quader(0, 0, vorn + 0.11, 0.17, 0.02, 0.09, PLATTE).quader(0, 0, vorn + 0.15, 0.21, 0.01, 0.12, PLATTE);
      m.bei(0, h + 0.075, vorn + 0.076, 0, () => m.schief(0, 0, 0, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.032, 0.032, 0.008, '#fbf6e8', 12)).quader(0, 0, 0.009, 0.005, 0.024, 0.003, '#33302a').quader(0.008, -0.002, 0.009, 0.018, 0.005, 0.003, '#33302a'));
    });
  });
}

/** Lastwagen mit Plane, Kühler nach +z */
const laster = (m: Modell, x: number, z: number, winkel: number): void => {
  m.bei(x, 0.02, z, winkel, () => m.mal(1.25, () => {
    for (const a of [-0.045, 0.045]) for (const b of [0.075, -0.05, -0.1]) m.quader(a, 0, b, 0.02, 0.042, 0.042, '#26282a');
    m.quader(0, 0.03, 0.105, 0.072, 0.045, 0.06, '#66705a').quader(0, 0.03, 0.045, 0.098, 0.09, 0.06, '#66705a').quader(0, 0.078, 0.0765, 0.078, 0.032, 0.004, '#9fb8bd').quader(0, 0.032, 0.1365, 0.055, 0.03, 0.004, '#33383a').quader(0, 0.04, -0.065, 0.108, 0.022, 0.16, '#59624e').quader(0, 0.062, -0.065, 0.108, 0.07, 0.155, PLANE, ton(PLANE, 0.12));
    for (const s of [-1, 1]) m.leuchtend(0.6, () => m.quader(s * 0.032, 0.045, 0.136, 0.012, 0.012, 0.004, LICHT));
  }));
};

/** So hoch hängt die Fahne, und hier steht ihr Mast */
export const MAST = { x: 0, z: -0.2, ab: 0.62, hoch: 0.84 } as const;
/** Fahne des Landes, von oben nach unten drei Farben. In Streifen, damit sie weht */
function fahnentuch(m: Modell, farben: Armeefeld['fahne']): void {
  const n = 7, w = 0.3 / n, h = 0.068, y = 0.02 + MAST.ab;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (const s of [1, -1]) {
    const a = MAST.x + 0.008 + i * w, b = a + w, u = y + k * h, o = u + h, z = MAST.z + s * 0.0025, hex = farben[2 - k];
    if (s > 0) m.flaeche([a, u, z], [b, u, z], [b, o, z], [a, o, z], hex); else m.flaeche([b, u, z], [a, u, z], [a, o, z], [b, o, z], hex);
  }
}
/** Der Hof, auf dem angetreten wird */
export const HOF = { x: 0.07, z: 0.2, breit: 0.66, tief: 0.42 } as const;

/** Bis hierhin liegen Bretter und Ziegel im Hof. */
export const BAUSTELLE_BIS = 0.9;
/** Drei Häuser um einen Hof, vorn Zaun, Wache und Schranke. Kein Abzeichen und keine Waffe, nur Fahne, Laster und Leute. Heraus kommt, wie viele Ecken nach dem Bau noch gebraucht werden. */
export function kaserne(m: Modell, fahne: Armeefeld['fahne']): number {
  m.quader(0, -0.6, 0, 1.96, 0.62, 1.96, HANG, RASEN);
  m.waechst(0, 0, 1, () => { platte(m, 0, 0.1, 1.24, 1.2, KIES, 0.0205); platte(m, 0, 0.86, 0.22, 0.24, KIES, 0.0205); });
  // Fundamente zuerst, damit vom ersten Monat an zu sehen ist, was es wird
  m.waechst(0.03, 0.05, 0.05, () => { for (const [x, z, w, t] of [[0, -0.72, 1.44, 0.27], [-0.78, 0.02, 0.27, 0.94], [0.78, 0.02, 0.27, 0.94]]) m.quader(x, 0.02, z, w + 0.05, 0.03, t + 0.05, BETON); });
  block(m, 0, -0.72, 1.44, 0, 0.08, true); block(m, -0.78, 0.02, 0.94, Math.PI / 2, 0.26); block(m, 0.78, 0.02, 0.94, -Math.PI / 2, 0.42);
  m.waechst(0.84, 0.84, 1, () => { platte(m, HOF.x, HOF.z, HOF.breit, HOF.tief, PLATTE, 0.0225); platte(m, 0, 0.75, 0.2, 0.46, PLATTE, 0.0225); platte(m, 0, -0.43, 0.24, 0.2, PLATTE, 0.0225); m.rohr(MAST.x, 0.02, MAST.z, 0.11, 0.11, 0.008, '#7f9c52', 14).rohr(MAST.x, 0.02, MAST.z, 0.125, 0.125, 0.004, WEISS, 14); });
  // Zaun, Pfeiler, Wachhaus und die Schranke
  m.waechst(0.86, 0.9, 0.24, () => {
    for (const [a, b] of [[-0.95, -0.15], [0.42, 0.95]]) zaun(m, a, 0.93, b, 0.93, Math.round((b - a) / 0.09), GRAU, 0.13);
    for (const s of [-1, 1]) zaun(m, s * 0.955, 0.55, s * 0.955, 0.93, 4, GRAU, 0.13);
    for (const x of [-0.13, 0.13]) m.quader(x, 0.02, 0.93, 0.045, 0.19, 0.045, PUTZ).quader(x, 0.21, 0.93, 0.06, 0.014, 0.06, SOCKEL);
    m.quader(0.28, 0.02, 0.86, 0.2, 0.17, 0.16, PUTZ).quader(0.28, 0.02, 0.86, 0.212, 0.03, 0.172, SOCKEL).walmdach(0.28, 0.19, 0.86, 0.2, 0.07, 0.16, DACH, 0.025).fenster(0, 0.94, 0.28, 0.28, 1, 0.085, 0.09, 0.06, GLAS, '#f3ead2').bei(0.18, 0.02, 0.86, -Math.PI / 2, () => m.quader(0, 0, 0.004, 0.05, 0.11, 0.008, TOR));
  });
  m.waechst(0.92, 0.92, 1, () => { m.quader(-0.09, 0.02, 0.99 - 0.03, 0.03, 0.1, 0.03, GRAU); for (let i = 0; i < 8; i++) m.quader(-0.075 + i * 0.026, 0.1, 0.96, 0.026, 0.016, 0.014, i % 2 ? WEISS : ROT); });
  // Mast und Fahne kommen mit den ersten Leuten.
  m.waechst(0.96, 0.96, 1, () => {
    m.rohr(MAST.x, 0.02, MAST.z, 0.011, 0.007, MAST.hoch, '#e3dfd2', 6, '').klumpen(MAST.x, 0.02 + MAST.hoch, MAST.z, 0.014, 0.026, '#d9a94a', 6);
    laster(m, -0.44, -0.2, 0); laster(m, -0.44, 0.17, 0);
    for (const [x, z] of [[-0.52, 0.76], [0.56, 0.76]]) laterne(m, x, z, 0.26);
    for (const [x, z, h] of [[-0.86, 0.72, 0.3], [-0.68, 0.8, 0.25], [0.84, 0.74, 0.32], [0.66, 0.82, 0.24], [0.52, -0.42, 0.24]] as const) baum(m, x, z, h, LAUB);
    mensch(m, 0.02, 0.88, '#66705a'); mensch(m, 0.13, 0.78, '#66705a'); mensch(m, -0.36, -0.02, LEUTE[2]);
  });
  m.waechst(0.96, 0.96, 1, () => fahnentuch(m, fahne));
  // Zweite Division: Fahrzeughalle, Fahrräder und die Kantine draußen
  m.waechst(1.5, 2, 0.3, () => {
    m.quader(-0.46, 0.02, 0.62, 0.36, 0.13, 0.22, '#cfc4a6').satteldach(-0.46, 0.15, 0.62, 0.36, 0.075, 0.22, '#6d7f86', '#cfc4a6', 0.02);
    for (const x of [-0.57, -0.46, -0.35]) m.quader(x, 0.02, 0.733, 0.085, 0.1, 0.006, x === -0.46 ? '#3a3d3e' : TOR);
  });
  m.waechst(2, 2, 1, () => {
    for (let i = 0; i < 5; i++) { const z = -0.24 + i * 0.055; for (const x of [0.566, 0.626]) m.quader(x, 0.02, z, 0.036, 0.036, 0.005, '#33383a'); m.quader(0.596, 0.046, z, 0.06, 0.007, 0.007, LEUTE[i]).quader(0.568, 0.05, z, 0.006, 0.026, 0.03, '#33383a'); }
    m.quader(0.45, 0.02, 0.7, 0.16, 0.035, 0.05, HOLZ).quader(0.45, 0.02, 0.63, 0.16, 0.022, 0.025, HOLZ_DUNKEL).quader(0.45, 0.02, 0.77, 0.16, 0.022, 0.025, HOLZ_DUNKEL);
    [[0.4, 0.62], [0.47, 0.78], [0.52, 0.63]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i + 2]));
  });
  // Dritte Division: Wäsche auf der Leine, Besuch am Tor
  m.waechst(3, 3, 1, () => {
    for (const x of [0.28, 0.66]) m.quader(x, 0.02, -0.5, 0.012, 0.17, 0.012, HOLZ_DUNKEL);
    m.balken([0.28, 0.18, -0.5], [0.66, 0.18, -0.5], 0.005, WEISS); for (let i = 0; i < 6; i++) m.quader(0.32 + i * 0.058, 0.1, -0.5, 0.044, 0.08, 0.006, [WEISS, '#8fa3ad', WEISS, '#c9bd9a', WEISS, '#8fa3ad'][i]);
    [[-0.24, 0.96], [-0.3, 0.95], [-0.2, 0.9], [-0.68, 0.62], [0.2, -0.42]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i]));
  });
  const { ecken } = m;
  m.nurBis(BAUSTELLE_BIS, () => kasernenbau(m));
  return ecken;
}

/** Was nur während des Baus dasteht: die Pflöcke, ein Schild, Bretter, Ziegel und Leute */
function kasernenbau(m: Modell): void {
  pfloecke(m, () => 0.02);
  bauschild(m, 0.32, 0.9, -0.12);
  m.quader(0.3, 0.02, 0.32, 0.26, 0.05, 0.13, HOLZ, ton(HOLZ, 0.12)).quader(0.3, 0.07, 0.31, 0.22, 0.03, 0.1, ton(HOLZ, 0.1)).quader(0.32, 0.02, 0.56, 0.2, 0.08, 0.12, ZIEGEL, '#b56b50').quader(0.1, 0.02, 0.58, 0.12, 0.05, 0.1, ZIEGEL, '#b56b50').klumpen(-0.34, 0, 0.42, 0.14, 0.14, '#a8957a', 7).klumpen(-0.2, 0, 0.5, 0.09, 0.08, '#b7a68c', 7);
  m.rohr(-0.1, 0.02, 0.12, 0.05, 0.05, 0.06, '#7d8a90', 8).balken([-0.1, 0.05, 0.12], [-0.02, 0.09, 0.18], 0.012, HOLZ_DUNKEL);
  [[-0.05, 0.2], [0.2, 0.14], [-0.3, -0.3], [0.42, -0.32], [0.16, 0.48]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i]));
}

/* ---------- Sportplatz ---------- */

/** Die Aschenbahn: halbe Länge der Geraden, Radius der Kurven innen und außen, Mitte */
export const BAHN = { gerade: 0.36, innen: 0.42, aussen: 0.55, z: 0.28 } as const;
/** Ein Punkt auf einem Weg aus zwei Geraden und zwei Halbkreisen. `t` läuft von 0 bis 1 einmal herum. */
export function oval(t: number, gerade: number, r: number): XZ {
  const bogen = Math.PI * r;
  let s = (t - Math.floor(t)) * (4 * gerade + 2 * bogen);
  if (s < 2 * gerade) return [s - gerade, r];
  if ((s -= 2 * gerade) < bogen) return [gerade + Math.sin(s / r) * r, Math.cos(s / r) * r];
  if ((s -= bogen) < 2 * gerade) return [gerade - s, -r];
  s -= 2 * gerade;
  return [-gerade - Math.sin(s / r) * r, -Math.cos(s / r) * r];
}

/** Hier turnt der Verein. Was in diesem Kasten über dem Rasen steht, hüpft. */
export const TURNER = { x: 0.42, von: 0.02, bis: 0.58, ab: 0.0265 } as const;
/** Wer auf der Aschenbahn läuft, wartet im Modell unter dem Rasen, damit dort kein Schatten stehen bleibt. Der Shader holt ihn herauf und schickt ihn auf die Runde. */
export const LAEUFER = { zahl: 4, ab: -0.5, abstand: 0.3 } as const;
const laeufer = (m: Modell, i: number): void => {
  m.bei((i - (LAEUFER.zahl - 1) / 2) * LAEUFER.abstand, LAEUFER.ab, 0, 0, () => {
    for (const s of [-1, 1]) m.quader(s * 0.01, 0, 0, 0.013, 0.045, 0.015, '#e4b48c').quader(s * 0.024, 0.058, 0.008, 0.01, 0.028, 0.022, '#e4b48c');
    m.quader(0, 0.04, 0, 0.034, 0.018, 0.022, i % 2 ? WEISS : '#33383a').quader(0, 0.058, 0, 0.036, 0.034, 0.022, ['#c8432f', '#e9b93a', '#4f8db0', WEISS][i]).quader(0, 0.096, 0.004, 0.022, 0.024, 0.022, '#e4b48c').quader(0, 0.118, 0.002, 0.024, 0.008, 0.024, '#5a3d28');
  });
};
/** Hampelmann: Arme oben, Beine auseinander. Einer turnt vor, zwölf machen es nach. */
const turner = (m: Modell, x: number, z: number, winkel: number, hemd: string): void => {
  m.bei(x, 0.027, z, winkel, () => { for (const s of [-1, 1]) m.balken([s * 0.026, 0, 0], [s * 0.008, 0.045, 0], 0.013, '#e4b48c').balken([s * 0.015, 0.082, 0], [s * 0.042, 0.122, 0], 0.011, '#e4b48c'); m.quader(0, 0.038, 0, 0.034, 0.018, 0.022, '#33383a').quader(0, 0.056, 0, 0.036, 0.034, 0.022, hemd).quader(0, 0.095, 0, 0.022, 0.024, 0.022, '#e4b48c').quader(0, 0.117, 0, 0.024, 0.008, 0.024, '#5a3d28'); });
};

export function sportplatz(m: Modell): void {
  const n = 44, bahnpunkt = (t: number, r: number): XZ => { const [x, z] = oval(t, BAHN.gerade, r); return [x, z + BAHN.z]; }, weiss = '#fbf7ea', asche = '#b06a4c', { innen, aussen, gerade, z: mitte } = BAHN;
  m.quader(0, -0.6, 0, 1.96, 0.62, 1.96, HANG, RASEN);
  const ring = (r0: number, r1: number, hex: string, y: number): void => { for (let i = 0; i < n; i++) { const [a, b, c, d] = [bahnpunkt(i / n, r1), bahnpunkt((i + 1) / n, r1), bahnpunkt((i + 1) / n, r0), bahnpunkt(i / n, r0)]; m.flaeche([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], hex); } };
  m.waechst(0.05, 0.05, 1, () => {
    for (let i = 0; i < n; i++) { const a = bahnpunkt(i / n, innen), b = bahnpunkt((i + 1) / n, innen); m.dreieck([a[0], 0.0212, a[1]], [b[0], 0.0212, b[1]], [0, 0.0212, mitte], '#7fa64a'); }
    for (let i = 0; i < 6; i++) platte(m, -0.45 + i * 0.18, mitte, 0.09, 0.62, '#8cb355', 0.0218);
  });
  m.waechst(0.15, 0.15, 1, () => ring(innen, aussen, asche, 0.0222));
  m.waechst(0.25, 0.25, 1, () => {
    for (const r of [innen + 0.004, (innen + aussen) / 2, aussen - 0.004]) ring(r - 0.004, r + 0.004, weiss, 0.0232);
    for (const z of [-0.31, 0.31]) platte(m, 0, mitte + z, 1.0, 0.009, weiss, 0.0232);
    for (const x of [-0.5, 0, 0.5]) platte(m, x, mitte, 0.009, 0.62, weiss, 0.0232);
    for (const s of [-1, 1]) { platte(m, s * 0.38, mitte, 0.008, 0.3, weiss, 0.0232); for (const z of [-0.15, 0.15]) platte(m, s * 0.44, mitte + z, 0.12, 0.008, weiss, 0.0232); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2; m.balken([Math.sin(a) * 0.08, 0.0225, mitte + Math.cos(a) * 0.08], [Math.sin(b) * 0.08, 0.0225, mitte + Math.cos(b) * 0.08], 0.007, weiss); }
    platte(m, gerade - 0.1, mitte + (innen + aussen) / 2, 0.012, aussen - innen, weiss, 0.0236);
  });
  // Tore mit Netz
  m.waechst(0.4, 0.5, 0.15, () => { for (const s of [-1, 1]) {
    const x = s * 0.5, h = 0.115;
    for (const z of [-0.09, 0.09]) m.quader(x, 0.02, mitte + z, 0.012, h, 0.012, weiss).balken([x, 0.02 + h, mitte + z], [x + s * 0.06, 0.02, mitte + z], 0.005, '#d8d3c4');
    m.quader(x, 0.02 + h, mitte, 0.012, 0.012, 0.192, weiss);
    for (let i = 0; i < 5; i++) m.balken([x, 0.025 + h, mitte - 0.08 + i * 0.04], [x + s * 0.06, 0.02, mitte - 0.08 + i * 0.04], 0.0035, '#e6e1d2');
    m.balken([x + s * 0.03, 0.08, mitte - 0.09], [x + s * 0.03, 0.08, mitte + 0.09], 0.0035, '#e6e1d2');
  } });
  // Tribüne aus Holz, darüber ein Dach auf Stützen
  const tx = -0.2, tz = -0.52;
  m.waechst(0.5, 0.8, 0.45, () => {
    for (let i = 0; i < 4; i++) m.quader(tx, 0.02, tz - i * 0.085, 1.0, 0.045 + i * 0.05, 0.085, HOLZ_DUNKEL, '#b98a58').quader(tx, 0.065 + i * 0.05, tz - i * 0.085 - 0.02, 1.0, 0.012, 0.035, '#c99b67');
    for (let i = 0; i < 5; i++) { const x = tx - 0.48 + i * 0.24; m.quader(x, 0.02, tz - 0.32, 0.018, 0.38, 0.018, HOLZ_DUNKEL).balken([x, 0.39, tz - 0.32], [x, 0.45, tz + 0.02], 0.016, HOLZ_DUNKEL); }
    m.flaeche([tx - 0.54, 0.455, tz + 0.04], [tx + 0.54, 0.455, tz + 0.04], [tx + 0.54, 0.395, tz - 0.36], [tx - 0.54, 0.395, tz - 0.36], '#4f7a86').flaeche([tx + 0.54, 0.44, tz + 0.04], [tx - 0.54, 0.44, tz + 0.04], [tx - 0.54, 0.38, tz - 0.36], [tx + 0.54, 0.38, tz - 0.36], '#3d626c').quader(tx, 0.435, tz + 0.04, 1.08, 0.03, 0.012, WEISS).quader(tx, 0.02, tz - 0.335, 1.0, 0.36, 0.012, HOLZ);
  });
  // Vereinsheim mit Bank, daneben die Bude
  m.waechst(0.6, 0.85, 0.36, () => {
    m.quader(0.68, 0.02, -0.7, 0.42, 0.17, 0.26, '#ead9ae').quader(0.68, 0.02, -0.7, 0.432, 0.03, 0.272, SOCKEL).satteldach(0.68, 0.19, -0.7, 0.42, 0.13, 0.26, '#a8402a', '#ead9ae', 0.035).quader(0.82, 0.24, -0.74, 0.045, 0.12, 0.045, ZIEGEL);
    m.fenster(0, -0.57, 0.53, 0.62, 2, 0.09, 0.05, 0.06, GLAS).quader(0.73, 0.02, -0.566, 0.06, 0.12, 0.008, TUER).fenster(0, -0.57, 0.82, 0.82, 1, 0.09, 0.05, 0.06, GLAS).quader(0.575, 0.02, -0.53, 0.14, 0.03, 0.035, HOLZ);
  });
  m.waechst(0.85, 0.85, 1, () => {
    marktstand(m, 0.6, -0.34, 0, ROT, '#a8703a');
    // Wimpelkette am Dach entlang
    for (let i = 0; i < 18; i++) { const x = tx - 0.51 + i * 0.06; m.dreieck([x - 0.02, 0.432, tz + 0.048], [x, 0.385, tz + 0.048], [x + 0.02, 0.432, tz + 0.048], ['#c8432f', '#e9b93a', '#f6f0df', '#6f9a4c', '#4f8db0'][i % 5]); }
    for (const [x, z] of [[-0.92, -0.3], [0.92, -0.3], [-0.92, 0.9], [0.92, 0.9]]) laterne(m, x, z, 0.3);
    for (const [x, z, h] of [[-0.86, -0.8, 0.34], [0.88, -0.45, 0.28], [-0.84, 0.86, 0.26], [0.83, 0.86, 0.3], [0.36, -0.86, 0.3]] as const) baum(m, x, z, h, LAUB);
  });
  // Wer zuschaut, sitzt lose verteilt.
  m.waechst(0.95, 0.95, 1, () => {
    for (let i = 0; i < LAEUFER.zahl; i++) laeufer(m, i);
    turner(m, 0, BAHN.z + 0.2, Math.PI, '#c8432f'); for (let i = 0; i < 12; i++) turner(m, (i % 4 - 1.5) * 0.2, BAHN.z + 0.06 - Math.floor(i / 4) * 0.13, 0, WEISS);
    for (let i = 0; i < 26; i++) { const reihe = i % 4; m.bei(0, 0.045 + reihe * 0.05, 0, 0, () => mensch(m, tx - 0.46 + ((i * 0.618) % 1) * 0.92, tz - reihe * 0.085 - 0.01, LEUTE[(i * 5) % 6])); }
    [[0.55, -0.24], [0.64, -0.25], [0.7, -0.2], [0.44, -0.4]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i]));
  });
}
