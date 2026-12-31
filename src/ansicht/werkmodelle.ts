import { auto, baum, BETON, GLAS, HOLZ, HOLZ_DUNKEL, LICHT, marktstand, STAHL, WEISS, ZIEGEL, type P } from './bauteile';
import { ton } from './farben';
import { Modell } from './modell';
import { mensch } from './stadtmodelle';
import type { Trasse } from './trasse';

/*
 * Die drei großen Werke. Vorn ist +z, ein Feld ist 1 breit.
 * Alles wächst mit `waechst`: 0 ist der erste Spatenstich, 1 die Einweihung. Eine Zahl je Bauwerk reicht, wie bei der Innenstadt.
 */

const RASEN = '#93a862', SAND = '#b3a078', GEHWEG = '#cfcabb', ASPHALT = '#6d7274', MENNIGE = '#b0452c', HELL = '#f1ede1', KIES = '#c4c3b9', GELB = '#d9a02e';

const LEUTE = ['#94452f', '#3f5f73', '#7a4c33', '#6f7a52', '#5b6f7a', '#8f5c3a'];
const strich = (m: Modell, x: number, z: number, w: number, t: number, hex: string, y = 0.0215): void => { m.flaeche([x - w / 2, y, z + t / 2], [x + w / 2, y, z + t / 2], [x + w / 2, y, z - t / 2], [x - w / 2, y, z - t / 2], hex); };
const lampe = (m: Modell, x: number, z: number, h = 0.3, nach = 0.05): void => { m.rohr(x, 0.02, z, 0.007, 0.005, h, '#8f9896', 4, '').balken([x, 0.02 + h, z], [x, 0.03 + h, z + nach], 0.008, '#8f9896').leuchtend(1, () => m.quader(x, 0.016 + h, z + nach, 0.022, 0.012, 0.036, LICHT)); };
const tanne = (m: Modell, x: number, z: number, h: number): void => { m.rohr(x, 0.02, z, 0.014, 0.012, h * 0.25, '#5f452b', 4, ''); for (let i = 0; i < 3; i++) m.rohr(x, 0.02 + h * (0.16 + i * 0.25), z, h * (0.27 - i * 0.065), 0.0005, h * 0.4, i % 2 ? '#4f7a4a' : '#466f44', 6, ''); };
/** Bauzaun mit Schild: Hier baut das Land */
export function bauschild(m: Modell, x: number, z: number, winkel = 0): void {
  m.bei(x, 0, z, winkel, () => { for (const a of [-0.1, 0.1]) m.quader(a, 0.02, 0, 0.012, 0.2, 0.012, HOLZ_DUNKEL); m.quader(0, 0.11, 0.008, 0.25, 0.13, 0.01, WEISS).quader(0, 0.205, 0.015, 0.21, 0.016, 0.003, MENNIGE); for (const [y, w] of [[0.18, 0.18], [0.16, 0.14], [0.14, 0.17]] as const) m.quader(-0.09 + w / 2, y, 0.015, w, 0.007, 0.003, '#3a332c'); });
}

/** Leuchtschrift, senkrecht untereinander. Nur die Buchstaben, die vorkommen. Jeder Zug läuft im Kasten von -1 bis 1. */
const ZUG: Record<string, readonly (readonly [number, number, number, number])[]> = {
  M: [[-1, -1, -1, 1], [1, -1, 1, 1], [-1, 1, 0, 0], [0, 0, 1, 1]], E: [[-1, -1, -1, 1], [-1, 1, 1, 1], [-1, 0, 0.6, 0], [-1, -1, 1, -1]], S: [[1, 1, -1, 1], [-1, 1, -1, 0], [-1, 0, 1, 0], [1, 0, 1, -1], [1, -1, -1, -1]],
  K: [[-1, -1, -1, 1], [-1, 0, 1, 1], [-1, 0, 1, -1]], I: [[0, -1, 0, 1]], N: [[-1, -1, -1, 1], [-1, 1, 1, -1], [1, -1, 1, 1]], O: [[-1, -1, -1, 1], [-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1]],
};
function leuchtschrift(m: Modell, wort: string, x: number, y: number, z: number, breit: number, schritt: number, hex: string): void {
  m.leuchtend(2, () => [...wort].forEach((b, i) => { const o = y - i * schritt, h = schritt * 0.35; for (const [x0, y0, x1, y1] of ZUG[b]) m.balken([x + x0 * breit, o + y0 * h, z], [x + x1 * breit, o + y1 * h, z], breit * 0.34, hex); }));
}

/** Schild eines Lichtspielhauses. Steht auf den Straßenfotos im Geschichtsbuch. */
export function kinoschild(m: Modell, x: number, z: number): void {
  m.quader(x, 0.02, z, 0.02, 0.5, 0.02, '#5c5f5e').quader(x, 0.2, z + 0.012, 0.13, 0.52, 0.03, '#2e3f52').quader(x, 0.71, z + 0.012, 0.15, 0.02, 0.05, '#c8432f');
  leuchtschrift(m, 'KINO', x, 0.65, z + 0.032, 0.036, 0.122, '#ff6a4a');
}

/** Löffelbagger auf Ketten, Ausleger nach +x */
function bagger(m: Modell, x: number, z: number, winkel: number): void {
  m.bei(x, 0.03, z, winkel, () => {
    for (const s of [-1, 1]) m.quader(0, 0, s * 0.055, 0.17, 0.035, 0.034, '#3a3d3e');
    m.quader(-0.01, 0.036, 0, 0.15, 0.075, 0.1, GELB).quader(0.035, 0.05, 0.02, 0.062, 0.085, 0.064, WEISS).quader(0.045, 0.085, 0.022, 0.05, 0.036, 0.068, GLAS).quader(-0.07, 0.04, 0, 0.05, 0.05, 0.1, '#8a6a20');
    m.balken([0.06, 0.09, -0.02], [0.18, 0.235, -0.02], 0.02, GELB).balken([0.18, 0.235, -0.02], [0.27, 0.1, -0.02], 0.016, GELB).quader(0.272, 0.05, -0.02, 0.05, 0.055, 0.055, '#5c5f5e');
  });
}

/* ---------- Fernsehturm, ein Feld ---------- */

export const TURM = { korb: 1.86, hoch: 2.95 } as const;
const schaft = (y: number): number => 0.044 + 0.052 * (1 - Math.min(1, y / TURM.korb)) ** 2.2;

export function fernsehturm(m: Modell): void {
  m.rohr(0, -0.3, 0, 0.49, 0.48, 0.32, RASEN, 18);
  // Lichtung und Fundament
  m.waechst(0, 0, 1, () => m.rohr(0, 0.02, 0, 0.34, 0.34, 0.004, SAND, 16));
  m.waechst(0.02, 0.07, 0.07, () => m.rohr(0, 0.024, 0, 0.2, 0.18, 0.045, BETON, 14).rohr(0, 0.069, 0, 0.13, 0.12, 0.02, '#c9c4b6', 14));
  // Schaft, Ring für Ring
  const n = 14;
  m.waechst(0.07, 0.64, TURM.korb, () => { for (let i = 0; i < n; i++) { const a = 0.085 + i * (TURM.korb - 0.085) / n, b = 0.085 + (i + 1) * (TURM.korb - 0.085) / n; m.rohr(0, a, 0, schaft(a), schaft(b), b - a, i % 2 ? '#d8d3c4' : '#cdc8b8', 12, ''); } });
  for (let i = 1; i < 6; i++) m.waechst(0.07 + i * 0.09, 0.07 + i * 0.09, 1, () => m.leuchtend(0.4, () => m.quader(0, 0.1 + i * 0.29, schaft(0.1 + i * 0.29) - 0.004, 0.014, 0.034, 0.01, LICHT)));
  // Korb: Kelch, zwei Glasgeschosse, Umgang mit Geländer, oberes Deck
  const k = TURM.korb;
  m.waechst(0.64, 0.84, k + 0.316, () => m.rohr(0, k - 0.03, 0, 0.055, 0.15, 0.085, '#bcb7a8', 16, '').rohr(0, k + 0.055, 0, 0.163, 0.163, 0.018, HELL, 16).leuchtend(0.25, () => m.rohr(0, k + 0.073, 0, 0.155, 0.165, 0.062, GLAS, 16, '')).rohr(0, k + 0.135, 0, 0.178, 0.178, 0.016, HELL, 16)
    .leuchtend(0.55, () => m.rohr(0, k + 0.151, 0, 0.166, 0.172, 0.058, GLAS, 16, '')).rohr(0, k + 0.209, 0, 0.192, 0.192, 0.018, HELL, 16, KIES).rohr(0, k + 0.227, 0, 0.115, 0.105, 0.075, '#d8d3c4', 14).rohr(0, k + 0.302, 0, 0.135, 0.135, 0.014, HELL, 14, KIES), k - 0.03);
  m.waechst(0.82, 0.86, 1, () => { for (const [y, r] of [[k + 0.227, 0.184], [k + 0.316, 0.128]] as const) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = (i + 1) / 16 * Math.PI * 2; m.balken([Math.sin(a) * r, y + 0.03, Math.cos(a) * r], [Math.sin(b) * r, y + 0.03, Math.cos(b) * r], 0.006, STAHL).quader(Math.sin(a) * r, y, Math.cos(a) * r, 0.005, 0.03, 0.005, STAHL); } });
  // Mast, rot und weiß, mit Glühlicht
  m.waechst(0.86, 0.95, TURM.hoch, () => { const y0 = k + 0.316, h = TURM.hoch - y0, w = (i: number) => 0.05 - i * 0.0062; for (let i = 0; i < 6; i++) { const a = y0 + i * h / 6; m.quader(0, a, 0, w(i), h / 6, w(i), i % 2 ? WEISS : MENNIGE); if (i < 4) m.quader(0, a + h / 6 - 0.012, 0, w(i) + 0.03, 0.01, w(i) + 0.03, '#8f9896'); } }, k + 0.316);
  m.waechst(0.95, 0.95, 1, () => m.leuchtend(2, () => m.quader(0, TURM.hoch, 0, 0.026, 0.028, 0.026, '#ff5a3a')));
  // Eingang, Vorplatz, Bänke, Gäste
  m.waechst(0.78, 0.9, 0.16, () => { m.quader(0, 0.024, 0.17, 0.3, 0.095, 0.13, WEISS).quader(0, 0.119, 0.18, 0.36, 0.014, 0.18, HELL).leuchtend(0.3, () => m.quader(0, 0.034, 0.236, 0.25, 0.07, 0.006, LICHT)); for (const x of [-0.11, 0, 0.11]) m.quader(x, 0.03, 0.24, 0.008, 0.08, 0.006, STAHL); });
  m.waechst(0.9, 0.9, 1, () => { strich(m, 0, 0.37, 0.16, 0.2, GEHWEG, 0.0285); m.rohr(0, 0.024, 0, 0.34, 0.34, 0.003, GEHWEG, 18); });
  m.waechst(0.94, 0.99, 0.3, () => { for (const x of [-0.13, 0.13]) lampe(m, x, 0.36, 0.2); [[0.05, 0.33], [-0.04, 0.35], [0.0, 0.41], [0.2, 0.27], [-0.22, 0.25]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i])); for (const [x, z, f] of [[-0.27, 0.1, '#d9a94a'], [0.28, 0.06, '#5b8fa3']] as const) m.rohr(x, 0.026, z, 0.005, 0.005, 0.1, STAHL, 4, '').rohr(x, 0.115, z, 0.06, 0.002, 0.028, f, 8).rohr(x, 0.026, z, 0.03, 0.03, 0.04, WEISS, 8); });
  // Der Wald steht schon vorher da, nur die Lichtung ist neu.
  for (let i = 0; i < 15; i++) { const w = 0.95 + i * 0.315, r = 0.405 + (i % 3) * 0.022; tanne(m, Math.sin(w) * r, Math.cos(w) * r, 0.24 + (i * 7 % 5) * 0.03); }
}
/** Gleitschalung: Der Ring sitzt immer auf dem obersten Beton und steigt mit. Dazu ein kleiner Ausleger. */
export function schalung(): Modell {
  const m = new Modell();
  m.rohr(0, -0.05, 0, 0.1, 0.1, 0.012, HOLZ, 12).rohr(0, 0, 0, 0.115, 0.115, 0.012, HOLZ, 12).rohr(0, 0.012, 0, 0.07, 0.066, 0.05, '#7f6a48', 12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2, r = 0.11; m.balken([Math.sin(a) * r, 0.055, Math.cos(a) * r], [Math.sin(b) * r, 0.055, Math.cos(b) * r], 0.007, HOLZ_DUNKEL).quader(Math.sin(a) * r, 0, Math.cos(a) * r, 0.007, 0.06, 0.007, HOLZ_DUNKEL); }
  m.balken([0, 0.05, 0], [0, 0.22, 0], 0.014, GELB).balken([0, 0.2, 0], [0.24, 0.25, 0.1], 0.012, GELB).balken([0.24, 0.25, 0.1], [0.24, -0.12, 0.1], 0.004, '#3a332c').quader(0.24, -0.17, 0.1, 0.045, 0.05, 0.045, BETON);
  mensch(m, 0.04, 0.075, '#3f5f73');
  return m;
}
/** Nur solange gebaut wird: Zaun, Schild, Mischer, Bretter, Kieshaufen */
export function turmbaustelle(m: Modell): void {
  bauschild(m, 0.21, 0.37, -0.35); m.klumpen(-0.24, 0, 0.2, 0.085, 0.09, '#a99f8a', 7).klumpen(-0.18, 0, 0.27, 0.055, 0.055, '#b8ad95', 6);
  m.quader(0.27, 0.024, 0.13, 0.12, 0.045, 0.07, HOLZ, '#a57c50').quader(0.25, 0.024, 0.03, 0.09, 0.03, 0.06, ZIEGEL).quader(-0.27, 0.024, 0.03, 0.12, 0.09, 0.08, '#7f8b6f', '#5d6652');
  m.bei(-0.08, 0.06, 0.3, 0.4, () => m.rohr(0, 0, 0, 0.026, 0.04, 0.05, '#c98a2e', 8).quader(0, -0.036, 0, 0.012, 0.036, 0.05, STAHL)); mensch(m, 0.12, 0.27, LEUTE[1]); mensch(m, -0.02, 0.36, LEUTE[0]); mensch(m, 0.17, 0.2, LEUTE[3]);
}

/* ---------- Messe, zwei mal zwei Felder, Mitte in der Mitte ---------- */

/** Bogen quer zu z: Punkt bei Anteil `t` */
const bogen = (x: number, w: number, fuss: number, hoch: number, t: number): [number, number] => [x - w / 2 * Math.cos(Math.PI * t), fuss + hoch * Math.sin(Math.PI * t)];

export function messe(m: Modell): void {
  const N = 14, HX = -0.33, HW = 1.06, HZ = -0.3, HT = 0.98, F = 0.16, H = 0.4, vorn = HZ + HT / 2, hinten = HZ - HT / 2;
  m.quader(0, -0.3, 0, 1.94, 0.32, 1.94, RASEN);
  m.waechst(0, 0, 1, () => strich(m, 0, 0, 1.88, 1.88, SAND, 0.0205));
  m.waechst(0.86, 0.86, 1, () => { strich(m, 0, 0, 1.88, 1.88, GEHWEG, 0.022); strich(m, 0.62, 0.62, 0.6, 0.6, ASPHALT, 0.0235); for (let i = 0; i < 5; i++) for (const z of [0.47, 0.8]) strich(m, 0.38 + i * 0.12, z, 0.007, 0.17, WEISS, 0.0245); for (let i = 0; i < 6; i++) strich(m, -0.33, 0.26 + i * 0.12, 1.1, 0.008, '#b8b2a0', 0.0235); });
  // Streifenfundament
  m.waechst(0.02, 0.08, 0.05, () => { for (const s of [-1, 1]) m.quader(HX + s * HW / 2, 0.02, HZ, 0.06, 0.03, HT, BETON); for (const z of [vorn, hinten]) m.quader(HX, 0.02, z, HW, 0.03, 0.05, BETON); });
  // Stahlbögen in Mennige, einer nach dem anderen von hinten nach vorn
  const p = (t: number, z: number, d = 0): P => { const [x, y] = bogen(HX, HW - d * 2, 0.02 + F, H - d, t); return [x, y, z]; };
  for (let k = 0; k < 7; k++) { const z = hinten + 0.02 + k * (HT - 0.04) / 6, ab = 0.1 + k * 0.05; m.waechst(ab, ab + 0.05, 0.6, () => { for (let i = 0; i < N; i++) m.balken(p(i / N, z, 0.03), p((i + 1) / N, z, 0.03), 0.022, MENNIGE); for (const s of [-1, 1]) m.quader(HX + s * (HW / 2 - 0.03), 0.02, z, 0.022, F, 0.022, MENNIGE); }); }
  for (let i = 2; i < N; i += 2) m.waechst(0.45, 0.45, 1, () => m.balken(p(i / N, hinten, 0.03), p(i / N, vorn, 0.03), 0.013, MENNIGE));
  // Dach: helle Schalen mit Oberlichtband, dazwischen Rippen
  for (let k = 0; k < 6; k++) { const a = hinten + k * HT / 6, b = a + HT / 6, ab = 0.48 + k * 0.035; m.waechst(ab, ab, 1, () => {
    for (let i = 0; i < N; i++) { const oben = i >= 6 && i <= 7; const f = () => m.flaeche(p(i / N, b), p((i + 1) / N, b), p((i + 1) / N, a), p(i / N, a), oben ? GLAS : i % 2 ? '#e4dfd0' : '#ece7d9'); const r = (z: number, g: boolean) => { if (!g) return; m.flaeche(p((i + 1) / N, z), p(i / N, z), p(i / N, z, 0.012), p((i + 1) / N, z, 0.012), WEISS); }; if (oben) m.leuchtend(0.3, f); else f(); r(b, true); }
    for (const s of [-1, 1]) m.quader(HX + s * HW / 2, 0.02, (a + b) / 2, 0.02, F, HT / 6, '#d9cfb6'); }); }
  for (let k = 0; k <= 6; k++) m.waechst(0.7, 0.7, 1, () => { const z = hinten + k * HT / 6; for (let i = 0; i < N; i++) m.balken(p(i / N, z, -0.008), p((i + 1) / N, z, -0.008), 0.02, WEISS); });
  // Giebel: vorn ganz aus Glas, hinten verputzt
  m.waechst(0.7, 0.82, 0.58, () => {
    for (let i = 0; i < N; i++) { const [xa, ya] = p(i / N, 0, 0.012), [xb, yb] = p((i + 1) / N, 0, 0.012); m.leuchtend(0.12 + (i * 5 % 7) / 9, () => m.flaeche([xa, 0.02, vorn - 0.012], [xb, 0.02, vorn - 0.012], [xb, yb, vorn - 0.012], [xa, ya, vorn - 0.012], i % 2 ? '#86a9b0' : '#7a9fa8')); m.flaeche([xb, 0.02, hinten + 0.012], [xa, 0.02, hinten + 0.012], [xa, ya, hinten + 0.012], [xb, yb, hinten + 0.012], '#d9cfb6'); if (i) m.quader(xa, 0.02, vorn - 0.006, 0.012, ya - 0.02, 0.012, WEISS); }
    for (const y of [0.17, 0.32, 0.45]) { const t = Math.asin(Math.min(1, Math.max(0, (y - 0.02 - F) / H))) / Math.PI, [x] = bogen(HX, HW, 0, 0, t); m.quader(HX, y, vorn - 0.004, Math.max(0.1, (HX - x) * 2 - 0.02), 0.011, 0.014, WEISS); }
  });
  // Vordach mit Leuchtband und Eingang
  m.waechst(0.8, 0.88, 0.2, () => m.quader(HX, 0.135, vorn + 0.09, 0.66, 0.018, 0.2, HELL).leuchtend(1, () => m.quader(HX, 0.13, vorn + 0.192, 0.64, 0.026, 0.006, LICHT)).quader(HX - 0.3, 0.02, vorn + 0.17, 0.014, 0.115, 0.014, STAHL).quader(HX + 0.3, 0.02, vorn + 0.17, 0.014, 0.115, 0.014, STAHL).leuchtend(0.3, () => m.quader(HX, 0.024, vorn + 0.004, 0.3, 0.1, 0.008, LICHT)));
  // Alte Hallen daneben: Sägezahndach. Sie standen schon vorher.
  for (let i = 0; i < 4; i++) m.saegezahn(0.6, 0.2, -0.78 + i * 0.19, 0.58, 0.1, 0.19, '#7d6a5a', GLAS, '#a5644a');
  m.quader(0.6, 0.02, -0.495, 0.58, 0.18, 0.76, '#a5644a', '#7d6a5a').fenster(0, -0.115, 0.38, 0.82, 5, 0.07, 0.06, 0.085, LICHT, WEISS).fenster(1, 0.89, 0.19, 0.8, 6, 0.07, 0.07, 0.085, LICHT, WEISS);
  // Messeturm: eine schlanke Scheibe mit Leuchtschrift. Man liest von weitem, was hier steht.
  const tx = 0.33, tz = 0.22, th = 1.42;
  m.waechst(0.4, 0.78, th, () => m.quader(tx, 0.02, tz, 0.2, th - 0.02, 0.05, HELL).quader(tx, 0.02, tz - 0.05, 0.09, th - 0.14, 0.06, '#c9744f').quader(tx - 0.106, 0.02, tz + 0.012, 0.014, th + 0.05, 0.08, '#c9744f'));
  m.waechst(0.82, 0.92, 1, () => { m.quader(tx, th - 1.0, tz + 0.027, 0.17, 0.98, 0.006, '#7a3f30'); leuchtschrift(m, 'MESSE', tx, th - 0.13, tz + 0.036, 0.05, 0.19, '#ffe9b0'); });
  // Platz: Brunnen, Pavillon, Fischbrötchen, Gäste, Autos
  m.waechst(0.9, 0.96, 0.2, () => { m.rohr(-0.62, 0.022, 0.55, 0.13, 0.13, 0.03, '#a3937a', 14, '#6fb3bb').rohr(-0.62, 0.05, 0.55, 0.012, 0.004, 0.12, '#d9eef0', 6); m.rohr(-0.08, 0.022, 0.62, 0.02, 0.02, 0.15, WEISS, 8, '').rohr(-0.08, 0.17, 0.62, 0.16, 0.16, 0.014, '#e2bd5c', 14).leuchtend(0.3, () => m.rohr(-0.08, 0.022, 0.62, 0.07, 0.07, 0.08, '#cfe0dc', 10)); marktstand(m, -0.33, 0.7, 0.1, '#4f8db0', '#d8dcd6'); });
  m.waechst(0.94, 0.94, 1, () => { [['#5b8fa3', 0.44, 0.47], ['#b4482f', 0.56, 0.47], ['#e8dfc6', 0.8, 0.47], ['#6f8f6a', 0.44, 0.8], ['#d9a94a', 0.68, 0.8], ['#33383a', 0.8, 0.8]].forEach(([f, x, z]) => auto(m, x as number, z as number, (z as number) > 0.6 ? 0 : Math.PI, f as string, 0.95)); });
  m.waechst(0.95, 0.95, 1, () => { for (let i = 0; i < 20; i++) mensch(m, -0.85 + (i * 0.618 % 1) * 0.98, 0.36 + (i * 0.377 % 1) * 0.42, LEUTE[i % 6]); for (const [x, z] of [[-0.88, 0.32], [0.18, 0.46], [0.18, 0.86]]) lampe(m, x, z, 0.24); for (const [x, z, h] of [[-0.92, -0.86, 0.3], [0.94, 0.0, 0.26], [0.94, 0.22, 0.3], [0.22, -0.86, 0.32], [-0.92, 0.1, 0.27]]) baum(m, x, z, h, '#7da046'); });
}
/** Fahnenreihe am Rand des Vorplatzes, einfarbig: Aussteller, keine Staaten. Auf der Karte weht sie, dafür ist sie ein eigenes Netz. */
export const FAHNEN = { von: -0.86, alle: 0.165, ab: 0.325, bis: 0.47, z: 0.84 } as const;
export function messefahnen(m: Modell): void {
  m.waechst(0.88, 0.94, 0.5, () => { ['#c8432f', '#e9b93a', '#4f8db0', '#6f9a4c', '#f6f0df', '#c8432f', '#e9b93a'].forEach((f, i) => { const x = FAHNEN.von + i * FAHNEN.alle, { z } = FAHNEN; m.rohr(x, 0.02, z, 0.007, 0.005, 0.44, '#d9d5c8', 4, ''); for (const s of [1, -1]) s > 0 ? m.flaeche([x, 0.34, z + 0.002], [x + 0.12, 0.325, z + 0.012], [x + 0.12, 0.435, z + 0.012], [x, 0.45, z + 0.002], f) : m.flaeche([x + 0.12, 0.325, z + 0.008], [x, 0.34, z - 0.002], [x, 0.45, z - 0.002], [x + 0.12, 0.435, z + 0.008], ton(f, -0.1)); }); });
}
export function messebaustelle(m: Modell): void {
  bauschild(m, -0.62, 0.86, 0.1); bagger(m, -0.55, 0.5, 0.5); m.klumpen(-0.18, 0, 0.62, 0.13, 0.13, '#99866c', 7).klumpen(-0.04, 0, 0.7, 0.09, 0.09, '#a8957a', 7);
  m.quader(0.66, 0.02, 0.42, 0.26, 0.05, 0.12, MENNIGE, ton(MENNIGE, 0.1)).quader(0.66, 0.02, 0.6, 0.22, 0.07, 0.12, ZIEGEL, '#b56b50').quader(0.7, 0.02, 0.82, 0.24, 0.12, 0.12, '#7f8b6f', '#5d6652');
  for (let i = 0; i < 26; i++) if (i < 8 || i > 11) m.quader(-0.92 + i * 0.0735, 0.02, 0.93, 0.066, 0.08 + (i % 3) * 0.006, 0.01, i % 2 ? HOLZ : ton(HOLZ, 0.14));
  [[-0.3, 0.5], [0.3, 0.55], [0.1, 0.4], [-0.75, 0.7], [0.45, 0.72]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i]));
}
/** Turmdrehkran für die Messe. Der Ausleger ist ein eigenes Teil und dreht sich. */
export function kran(m: Modell, x: number, z: number, h: number): Modell {
  const a = new Modell();
  m.quader(x, 0.02, z, 0.12, 0.03, 0.12, BETON);
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.quader(x + s * 0.024, 0.05, z + t * 0.024, 0.01, h, 0.01, GELB);
  for (let i = 0; i < 9; i++) { const y = 0.05 + i * h / 9, s = i % 2 ? 1 : -1; m.balken([x - s * 0.024, y, z + 0.024], [x + s * 0.024, y + h / 9, z + 0.024], 0.007, GELB).balken([x + 0.024, y, z - s * 0.024], [x + 0.024, y + h / 9, z + s * 0.024], 0.007, GELB); }
  a.balken([0, 0, -0.24], [0, 0, 0.82], 0.026, GELB).balken([0, 0.16, 0], [0, 0.01, 0.76], 0.007, STAHL).balken([0, 0.16, 0], [0, 0.01, -0.22], 0.007, STAHL).quader(0, 0, 0, 0.016, 0.17, 0.016, GELB).quader(0, -0.09, -0.2, 0.07, 0.09, 0.07, BETON).quader(0.035, -0.06, 0.03, 0.05, 0.07, 0.06, WEISS).balken([0, 0, 0.62], [0, -0.5, 0.62], 0.005, '#3a332c').balken([-0.12, -0.52, 0.62], [0.12, -0.52, 0.62], 0.024, MENNIGE);
  return a;
}

/* ---------- Autobahn, eine Linie über viele Felder ---------- */

/** So weit ist die Erde schon voraus: Anteil der Strecke, an dem gerade gebaggert wird, und der, bis zu dem fertiger Beton liegt */
export const baggerstelle = (fortschritt: number): number => Math.min(1, fortschritt / 0.82), betonBis = (fortschritt: number): number => Math.min(1, Math.max(0, (fortschritt - 0.06) / 0.88));
/** Neben der Strecke: Einfahrt zur Raststätte bei Stützpunkt `rast`, so weit neben der Mitte steht ihr Platz, `seite` 1 heißt rechts. Sie kommt mit der Raststätte, sonst führte sie ins Gras. */
export interface Einfahrt { rast: number; seite: number; weit: number; hoch: number; reife: number }

/** Die Baustelle wandert von Anfang bis Ende: erst Erde, dann Beton, dann Striche. Über Gleise und Wasser trägt eine Brücke. */
export function autobahn(m: Modell, { punkte, quer, h, boden, frei }: Trasse, einfahrt?: Einfahrt): void {
  const n = punkte.length - 1, ort = (i: number, s: number, y: number): P => [punkte[i].x + quer[i][0] * s, h[i] + y, punkte[i].y + quer[i][1] * s];
  const band = (i: number, a: number, b: number, y: number, hex: string): void => { m.flaeche(ort(i, b, y), ort(i + 1, b, y), ort(i + 1, a, y), ort(i, a, y), hex); };
  const wange = (i: number, s: number, um: readonly [number, number], y: number, tief: readonly [number, number], hex: string): void => { const o = [ort(i, s, y), ort(i + 1, s, y), ort(i + 1, s + um[1], y - tief[1]), ort(i, s + um[0], y - tief[0])] as const; if (um[0] > 0) m.flaeche(o[3], o[2], o[1], o[0], hex); else m.flaeche(o[0], o[1], o[2], o[3], hex); };
  const gleich = (w: number) => [w, w] as const, fuss = [0, 1].map(k => (i: number) => Math.max(0, h[i + k] - boden[i + k]));
  for (let i = 0; i < n; i++) {
    const u = i / n, bruecke = frei[i] || frei[i + 1], ab = (von: number, weit: number, f: () => void): void => { m.waechst(von + u * weit, von + u * weit, 1, f); };
    // Damm und Trasse. Wo er hoch liegt, läuft die Böschung breiter aus.
    const boeschung = (y: number, hex: string): void => { const um = fuss.map(f => 0.07 + f(i) * 0.7), tief = fuss.map(f => 0.09 + f(i)); for (const s of [-1, 1]) wange(i, s * 0.27, [s * um[0], s * um[1]], y, [tief[0], tief[1]], hex); };
    if (bruecke) ab(0, 0.8, () => {
      band(i, -0.27, 0.27, 0.03, '#b9b4a6');
      m.flaeche(ort(i, -0.27, -0.03), ort(i + 1, -0.27, -0.03), ort(i + 1, 0.27, -0.03), ort(i, 0.27, -0.03), '#8f8b7f');
      for (const s of [-1, 1]) { wange(i, s * 0.27, gleich(s * 0.002), 0.055, gleich(0.09), '#cbc6b8'); m.balken(ort(i, s * 0.262, 0.115), ort(i + 1, s * 0.262, 0.115), 0.01, '#5f7a6a'); const [x, y, z] = ort(i, s * 0.262, 0.05); m.quader(x, y, z, 0.009, 0.066, 0.009, '#5f7a6a'); }
      if (frei[i] !== frei[i + 1]) for (const s of [-0.17, 0.17]) { const [x, y, z] = ort(i, s, -0.03), t = fuss[0](i) + 0.3; m.quader(x, y - t, z, 0.09, t, 0.09, '#b9b4a6'); }
    });
    else {
      ab(0, 0.8, () => { band(i, -0.27, 0.27, 0.03, i % 3 ? SAND : '#a8956c'); boeschung(0.03, '#9c8a62'); if (!i) m.flaeche(ort(0, 0.27, -0.1), ort(0, -0.27, -0.1), ort(0, -0.27, 0.03), ort(0, 0.27, 0.03), '#9c8a62'); if (i === n - 1) m.flaeche(ort(n, -0.27, -0.1), ort(n, 0.27, -0.1), ort(n, 0.27, 0.03), ort(n, -0.27, 0.03), '#9c8a62'); });
      ab(0.07, 0.87, () => { band(i, -0.27, 0.27, 0.034, '#8fa35c'); boeschung(0.034, '#86995a'); });
    }
    // Zwei Fahrbahnen aus Betonplatten, dazwischen Gras
    ab(0.06, 0.88, () => { for (const s of [-1, 1]) { band(i, s > 0 ? 0.03 : -0.235, s > 0 ? 0.235 : -0.03, 0.05, i % 2 ? '#cfcbbe' : '#c6c2b4'); wange(i, s * 0.235, gleich(s * 0.01), 0.05, gleich(0.02), '#a9a596'); wange(i, s * 0.03, gleich(-s * 0.004), 0.05, gleich(0.02), '#a9a596'); } });
    ab(0.1, 0.9, () => {
      for (const s of [-1, 1]) { if (i % 3) band(i, s * 0.133 - 0.006, s * 0.133 + 0.006, 0.0535, '#fbf7ea'); band(i, s * 0.228 - 0.004, s * 0.228 + 0.004, 0.0535, '#fbf7ea'); }
      if (i % 4 === 2 && !bruecke) { const [x, y, z] = ort(i, 0, 0.02); m.klumpen(x, y, z, 0.03, 0.05, i % 8 === 2 ? '#7f9c4f' : '#6f8f46', 5); }
      // Blaue Tafeln, abwechselnd für beide Richtungen. Was darauf steht, kann man bei dem Tempo nicht lesen.
      if (i % 16 === 11 && !bruecke) { const s = i % 32 === 11 ? 1 : -1, [x, y, z] = ort(i, s * 0.3, -0.01); m.bei(x, y, z, Math.atan2(-quer[i][1], quer[i][0]) + (s > 0 ? 0 : Math.PI), () => { for (const a of [-0.05, 0.05]) m.quader(a, 0, 0, 0.008, 0.16, 0.008, STAHL); m.quader(0, 0.1, 0.006, 0.15, 0.085, 0.008, '#2f6390').quader(-0.015, 0.153, 0.011, 0.09, 0.01, 0.003, WEISS).quader(-0.03, 0.128, 0.011, 0.06, 0.01, 0.003, WEISS); }); }
    });
    // Ein- und Ausfahrt der Raststätte: Die Spur wird breiter, bis sie an die Zapfsäulen reicht.
    const e = einfahrt, breit = (k: number): number => e ? 0.225 + (e.weit - 0.225) * Math.min(1, Math.max(0, (4.6 - Math.abs(k - e.rast)) / 2.4)) : 0;
    if (e && breit(i) + breit(i + 1) > 0.46) m.waechst(e.reife, e.reife, 1, () => {
      const [a, b] = [breit(i), breit(i + 1)], auf = (k: number, s: number): P => { const [x, , z] = ort(k, e.seite * s, 0), t = Math.min(1, (s - 0.225) / (e.weit - 0.225)); return [x, h[k] + 0.049 + (e.hoch - h[k] - 0.049) * t, z]; }, r = [auf(i, 0.225), auf(i + 1, 0.225), auf(i + 1, b), auf(i, a)];
      if (e.seite > 0) m.flaeche(r[3], r[2], r[1], r[0], ASPHALT); else m.flaeche(r[0], r[1], r[2], r[3], ASPHALT);
    });
  }
}
/** An der Spitze der Baustelle: Bauwagen, Schild, Schotter, Leute. Nach -z geht es weiter. */
export function streckenbaustelle(m: Modell): void {
  bagger(m, 0.02, -0.1, Math.PI / 2 + 0.4); m.klumpen(-0.16, 0, -0.42, 0.13, 0.12, '#99866c', 7).klumpen(0.05, 0, -0.5, 0.1, 0.09, '#a8957a', 7);
  m.quader(0.46, -0.03, 0.1, 0.13, 0.15, 0.3, '#7f8b6f', '#5d6652').quader(0.392, 0.05, 0.12, 0.004, 0.05, 0.06, WEISS); for (const z of [0, 0.2]) m.quader(0.46, -0.05, z, 0.15, 0.04, 0.04, '#2b2d2c');
  bauschild(m, -0.42, 0.2, -0.35); m.quader(0.42, -0.02, 0.5, 0.16, 0.09, 0.2, HOLZ, '#a57c50'); [[-0.15, 0.15], [0.14, 0.3], [0.3, 0.05], [-0.06, 0.45], [-0.36, 0.02]].forEach(([x, z], i) => mensch(m, x, z, LEUTE[i]));
}
/** Brücke für den alten Weg, die Autobahn läuft in z darunter durch. `o` ist ihre Höhe. */
export function ueberfuehrung(m: Modell, o = 0.24): void {
  const w = 0.26;
  for (const s of [-1, 1]) {
    m.quader(s * 0.36, 0, 0, 0.05, o, w, '#b9b4a6').flaeche([s * 0.385, 0, w / 2], [s * 0.385, 0, -w / 2], [s * 0.385, o, -w / 2], [s * 0.385, o, w / 2], BETON);
    const a = s * 0.38, b = s * (0.38 + o * 2.5), f = (x0: number, y0: number, x1: number, y1: number, z: number, vor: boolean) => { const q: P[] = [[x0, 0, z], [x1, 0, z], [x1, y1, z], [x0, y0, z]]; if (vor === s > 0) m.flaeche(q[0], q[1], q[2], q[3], '#8a9a58'); else m.flaeche(q[1], q[0], q[3], q[2], '#8a9a58'); };
    f(a, o, b, 0.01, w / 2 + 0.03, true); f(a, o, b, 0.01, -w / 2 - 0.03, false);
    const d: P[] = [[a, o + 0.012, w / 2], [b, 0.02, w / 2], [b, 0.02, -w / 2], [a, o + 0.012, -w / 2]]; if (s > 0) m.flaeche(d[0], d[1], d[2], d[3], '#a89f8c'); else m.flaeche(d[1], d[0], d[3], d[2], '#a89f8c');
  }
  m.quader(0, o - 0.03, 0, 0.78, 0.042, w, '#c9c4b6', '#a89f8c').quader(0, 0, 0, 0.022, o - 0.03, w * 0.8, '#b9b4a6');
  // Wer Zeit hat, schaut den Autos zu.
  m.bei(0, o - 0.012, 0, 0, () => { mensch(m, -0.13, 0.07, LEUTE[0]); mensch(m, -0.06, 0.08, LEUTE[3]); mensch(m, 0.17, -0.07, LEUTE[1]); });
  for (const z of [-w / 2, w / 2]) { m.balken([-0.4, o + 0.075, z], [0.4, o + 0.075, z], 0.01, '#5f7a6a'); for (let i = 0; i <= 8; i++) m.quader(-0.4 + i * 0.1, o + 0.012, z, 0.008, 0.066, 0.008, '#5f7a6a'); }
}
/** Tankstelle an der Strecke, ein Feld */
export function raststaette(m: Modell): void {
  m.quader(0, -0.3, 0, 0.96, 0.32, 0.96, RASEN); strich(m, 0, 0.12, 0.9, 0.6, ASPHALT);
  m.quader(-0.18, 0.02, -0.3, 0.46, 0.16, 0.24, WEISS).quader(-0.18, 0.18, -0.28, 0.54, 0.018, 0.32, HELL, KIES).leuchtend(0.2, () => m.quader(-0.18, 0.045, -0.178, 0.4, 0.09, 0.006, LICHT));
  // Dach auf zwei Pilzen
  for (const x of [-0.16, 0.16]) m.rohr(x, 0.02, 0.1, 0.016, 0.02, 0.2, WEISS, 8, '').rohr(x, 0.2, 0.1, 0.02, 0.13, 0.03, HELL, 12, '');
  m.quader(0, 0.225, 0.1, 0.66, 0.018, 0.3, '#e2bd5c', HELL).leuchtend(1, () => m.quader(0, 0.222, 0.252, 0.64, 0.024, 0.004, LICHT));
  for (const x of [-0.16, 0.16]) m.quader(x + 0.06, 0.02, 0.1, 0.03, 0.08, 0.024, '#b4482f').quader(x + 0.06, 0.1, 0.1, 0.034, 0.014, 0.028, WEISS);
  auto(m, -0.02, 0.2, Math.PI / 2, '#5b8fa3', 0.95); auto(m, 0.3, 0.02, -Math.PI / 2, '#b4482f', 0.95); auto(m, 0.36, -0.28, 0, '#e8dfc6', 0.95);
  m.quader(0.4, 0.02, 0.38, 0.014, 0.42, 0.014, STAHL).leuchtend(2, () => m.rohr(0.4, 0.43, 0.38, 0.06, 0.06, 0.02, '#f0b429', 10)); mensch(m, 0.12, 0.14, LEUTE[0]); mensch(m, -0.3, -0.12, LEUTE[1]); baum(m, -0.4, 0.4, 0.26); baum(m, 0.42, -0.42, 0.3);
}
