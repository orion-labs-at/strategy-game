import type { Hausart, Schmuckart } from '../../schlachtsicht';
import { Modell } from '../modell';
import { GLAS, HELL, HOLZ, KUPFER, ruinenwand, RUSS, SCHUTT, schutt, ZIEGEL, type P, type Stufe } from './haeuser';

/* Die Bauwerke der Kleinstadt. `b` und `t` sind Breite und Tiefe im Bild, vorn ist +z. Alles ist erfunden, auch das Schild am Zollamt: drei Wellen für drei Wasser. */
const PUTZWEISS = '#efe6d2', STEIN = '#c2b391', STEIN_HELL = '#d9ccae', STEIN_DUNKEL = '#9d9076', DACHROT = '#8f4a35', DACHROT_HELL = '#a2593f', SCHIEFER = '#4e5960', KLINKER = ['#9a5840', '#a4634a', '#8b4f3b'], FUGE = '#d2bb93', BRETT = '#6b5138', BRETT_HELL = '#86694b', BLECH = '#76807a', BLECH_HELL = '#8a948c', ROT = '#a8402c', WEISS = '#f0e8d6', GOLD = '#c9a24a', BALKEN = '#4b3525', STAHL = '#5d6a70';
type B = (m: Modell, b: number, t: number, s: Stufe, nr: number) => void;

const bogenfenster = (m: Modell, x: number, y: number, z: number, b: number, h: number, hex = '#46606a', rahmen = STEIN_HELL): void => {
  const d = b / 2 + 0.018, k = h * 0.72; m.flaeche([x - d, y - 0.015, z], [x + d, y - 0.015, z], [x + d, y + k, z], [x - d, y + k, z], rahmen); m.dreieck([x - d, y + k, z], [x + d, y + k, z], [x, y + h + 0.03, z], rahmen);
  m.leuchtend(0.4, () => { m.flaeche([x - b / 2, y, z + 0.004], [x + b / 2, y, z + 0.004], [x + b / 2, y + k, z + 0.004], [x - b / 2, y + k, z + 0.004], hex); m.dreieck([x - b / 2, y + k, z + 0.004], [x + b / 2, y + k, z + 0.004], [x, y + h, z + 0.004], hex); });
};
/** Ruine eines großen Baus: zackige Mauern, Schutt und verkohlte Balken */
function ruine(m: Modell, b: number, t: number, wand: string, hoch: readonly number[], balken = HOLZ, eg = 0.24): void {
  const x = b / 2 - 0.04, z = t / 2 - 0.05, zacken = (L: number, ab: number): number[] => Array.from({ length: Math.max(2, Math.round(L / 0.3)) }, (_, i) => Math.min(3.4, hoch[(i + ab) % hoch.length])), o = { wand, eg, etage: 0.18, dick: 0.07 };
  ruinenwand(m, [-x, 0, z], [x, 0, z], zacken(b, 0), o); ruinenwand(m, [x, 0, -z], [-x, 0, -z], zacken(b, 2), o); ruinenwand(m, [x, 0, z], [x, 0, -z], zacken(t, 1), o); ruinenwand(m, [-x, 0, -z], [-x, 0, z], zacken(t, 3), o);
  m.quader(0, 0, 0, b - 0.12, 0.05, t - 0.12, '#857866').klumpen(-b * 0.16, -0.02, t * 0.05, Math.min(b, t) * 0.32, 0.26, SCHUTT, 7).klumpen(b * 0.24, -0.02, -t * 0.12, Math.min(b, t) * 0.24, 0.2, HELL, 6);
  for (const [k, w] of [[-0.25, 0.4], [0.2, -0.5]]) m.balken([b * k, 0.06, t * 0.35], [b * (k + w * 0.5), 0.46, -t * 0.3], 0.04, balken);
  schutt(m, b * 0.2, t / 2 + 0.03, 0.16, 0.12);
}
/** Dach mit First in die Tiefe, auf `s` 1 halb abgedeckt */
function giebel(m: Modell, x: number, y: number, b: number, t: number, h: number, hex: string, wand: string, s: Stufe, ue = 0.04): void {
  m.bei(x, y, 0, Math.PI / 2, () => {
    if (!s) { m.satteldach(0, 0, 0, t, h, b, hex, wand, ue); return; }
    m.satteldach(t * 0.27, 0, 0, t * 0.44, h, b, hex, wand, ue).quader(-t * 0.22, 0, 0, t * 0.5, 0.015, b * 0.94, RUSS);
    for (let k = 0; k < 4; k++) for (const v of [-1, 1]) m.balken([-t * (0.02 + k * 0.14), 0, v * b * 0.48], [-t * (0.02 + k * 0.14), h, 0], 0.028, HOLZ);
  });
}
function zwiebel(m: Modell, x: number, y: number, z: number, r: number, hex = KUPFER): void {
  const ring: [number, number][] = [[0.86, 0], [1.16, 0.34], [1.2, 0.66], [0.96, 1.04], [0.52, 1.36], [0.24, 1.66], [0.16, 2.02]];
  for (let i = 0; i < ring.length - 1; i++) m.rohr(x, y + ring[i][1] * r, z, ring[i][0] * r, ring[i + 1][0] * r, (ring[i + 1][1] - ring[i][1]) * r, i % 2 ? hex : '#5f8d7c', 10, '');
  m.rohr(x, y + 2.02 * r, z, 0.16 * r, 0, 0.9 * r, hex, 8).rohr(x, y + 2.9 * r, z, 0.02, 0.02, 0.05, GOLD, 5).quader(x, y + 2.9 * r, z, 0.016, 0.2, 0.016, GOLD).quader(x, y + 2.9 * r + 0.12, z, 0.08, 0.018, 0.016, GOLD);
}
/** Dunkles Zifferblatt mit hellem Rand und goldenen Zeigern */
function uhr(m: Modell, y: number, z: number, r: number): void { for (const [k, f, d] of [[1.16, STEIN_HELL, 0], [1, '#2f3b40', 0.003]] as const) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, e = (i + 1) / 10 * Math.PI * 2; m.dreieck([0, y, z + d], [Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + d], [Math.cos(e) * r * k, y + Math.sin(e) * r * k, z + d], f); } const g = z + 0.006; m.flaeche([-r * 0.07, y, g], [r * 0.07, y, g], [r * 0.07, y + r * 0.8, g], [-r * 0.07, y + r * 0.8, g], '#e2c36a').flaeche([0, y - r * 0.08, g], [r * 0.6, y - r * 0.08, g], [r * 0.6, y + r * 0.08, g], [0, y + r * 0.08, g], '#e2c36a'); }

/* ---------- Kirche: Langhaus aus zwei Jochen, Chor, Turm mit Zwiebel, Sakristei ---------- */

const JOCH = 0.66, KIRCHDACH = 0.66;
const schiff: B = (m, b, t, s) => {
  if (s === 2) { for (const v of [-1, 1]) m.bei(0, 0, 0, v > 0 ? 0 : Math.PI, () => { ruinenwand(m, [b / 2 - 0.05, 0, t / 2], [b / 2 - 0.05, 0, -t / 2], v > 0 ? [2.6, 1.9] : [1.6, 2.8], { wand: PUTZWEISS, eg: 0.26, etage: 0.2, dick: 0.08 }); }); m.quader(0, 0, 0, b - 0.16, 0.04, t, '#857866').klumpen(0.1, -0.02, 0, 0.3, 0.22, SCHUTT, 7).balken([-b * 0.3, 0.05, 0.1], [b * 0.2, 0.46, -0.12], 0.045, RUSS); return; }
  m.quader(0, 0, 0, b - 0.06, JOCH, t, PUTZWEISS).quader(0, 0, 0, b - 0.02, 0.05, t, STEIN_DUNKEL).quader(0, JOCH - 0.02, 0, b, 0.035, t, STEIN_HELL);
  for (const v of [1, 3]) m.bei(0, 0, 0, v * Math.PI / 2, () => { bogenfenster(m, 0, 0.16, b / 2 - 0.026, 0.13, 0.38, s ? RUSS : '#46606a'); for (const x of [-t / 2 + 0.03, t / 2 - 0.03]) m.quader(x, 0, b / 2, 0.05, JOCH * 0.84, 0.08, STEIN); });
  m.bei(0, 0, t / 2, 0, () => { bogenfenster(m, 0, 0.02, 0.006, 0.2, 0.34, '#5a4230', STEIN); bogenfenster(m, 0, 0.72, 0.006, 0.1, 0.2, s ? RUSS : '#46606a'); for (const x of [-0.3, 0.3]) bogenfenster(m, x, 0.16, 0.006, 0.1, 0.34, s ? RUSS : '#46606a'); });
  giebel(m, 0, JOCH, b - 0.06, t, KIRCHDACH, DACHROT, PUTZWEISS, s, 0.02);
};
/** Steht am südlichen Ende: fünf Seiten, das Dach läuft in einer Spitze zusammen. Vorn ist die Seite zum Langhaus. */
const chor: B = (m, b, t, s) => {
  if (s === 2) { ruinenwand(m, [b * 0.4, 0, t / 2], [b * 0.4, 0, -t * 0.1], [1.9, 1.2], { wand: PUTZWEISS, eg: 0.26, etage: 0.2 }); ruinenwand(m, [b * 0.3, 0, -t * 0.4], [-b * 0.3, 0, -t * 0.4], [1.1, 2.3, 0.8], { wand: PUTZWEISS, eg: 0.26, etage: 0.2 }); m.quader(0, 0, 0, b * 0.7, 0.04, t * 0.8, '#857866').klumpen(0, -0.02, -0.05, 0.26, 0.2, SCHUTT, 7); return; }
  const w = b * 0.43, p: [number, number][] = [[w, t / 2], [w, -t * 0.06], [w * 0.5, -t * 0.44], [-w * 0.5, -t * 0.44], [-w, -t * 0.06], [-w, t / 2]], f: P = [0, JOCH + KIRCHDACH * 0.94, t * 0.14], a: P = [0, JOCH + KIRCHDACH * 0.94, t / 2];
  for (let i = 0; i < 5; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1]; m.flaeche([x0, 0, z0], [x1, 0, z1], [x1, JOCH, z1], [x0, JOCH, z0], i % 2 ? '#e3d9c3' : PUTZWEISS); const u0: P = [x0 * 1.08, JOCH - 0.02, z0 * 1.04], u1: P = [x1 * 1.08, JOCH - 0.02, z1 * 1.04]; if (s && i === 1) m.balken(u0, f, 0.03, HOLZ).balken(u1, f, 0.03, HOLZ); else if (i === 0) m.flaeche(u0, u1, f, a, DACHROT); else if (i === 4) m.flaeche(u0, u1, a, f, DACHROT_HELL); else m.dreieck(u0, u1, f, i % 2 ? DACHROT_HELL : DACHROT); }
  for (const [x, z, r] of [[w * 0.78, -t * 0.26, Math.PI * 0.69], [0, -t * 0.44, Math.PI], [-w * 0.78, -t * 0.26, -Math.PI * 0.69]]) m.bei(x, 0, z, r, () => bogenfenster(m, 0, 0.18, 0.012, 0.11, 0.34, s ? RUSS : '#46606a'));
};
/** Turm mit Zwiebelhaube und Uhr, dahinter ein niedriger Anbau. Auch ausgebrannt bleibt er stehen, nur die Haube fehlt. */
const turm: B = (m, b, t, s) => {
  const w = b - 0.03, z = t / 2 - w / 2, H = 1.62;
  if (s < 2) m.quader(0, 0, -w / 2, b - 0.1, 0.36, t - w, PUTZWEISS).bei(0, 0.36, -w / 2, 0, () => m.satteldach(0, 0, 0, b - 0.1, 0.16, t - w, DACHROT_HELL, PUTZWEISS, 0.02)); else m.klumpen(0, -0.02, -w / 2, 0.22, 0.2, SCHUTT, 6);
  m.quader(0, 0, z, w, H, w, s === 2 ? '#cfc3ab' : PUTZWEISS).quader(0, 0, z, w + 0.04, 0.07, w + 0.04, STEIN_DUNKEL);
  for (const y of [0.62, 1.14]) m.quader(0, y, z, w + 0.03, 0.035, w + 0.03, STEIN_HELL);
  for (let v = 0; v < 4; v++) m.bei(0, 0, z, v * Math.PI / 2, () => { bogenfenster(m, 0, 1.24, w / 2 + 0.004, 0.17, 0.28, s ? RUSS : '#4a3b2e'); m.flaeche([-0.03, 0.34, w / 2 + 0.004], [0.03, 0.34, w / 2 + 0.004], [0.03, 0.5, w / 2 + 0.004], [-0.03, 0.5, w / 2 + 0.004], '#46606a'); if (s < 2) uhr(m, 0.92, w / 2 + 0.006, 0.1); for (const x of [-1, 1]) m.flaeche([x * w / 2 - (x > 0 ? 0.05 : 0), 0.07, w / 2 + 0.003], [x * w / 2 + (x > 0 ? 0 : 0.05), 0.07, w / 2 + 0.003], [x * w / 2 + (x > 0 ? 0 : 0.05), H, w / 2 + 0.003], [x * w / 2 - (x > 0 ? 0.05 : 0), H, w / 2 + 0.003], STEIN); });
  m.bei(0, 0, t / 2 - 0.02, 0, () => bogenfenster(m, 0, 0.0, 0.01, 0.16, 0.28, '#5a4230'));
  if (s === 2) { m.quader(0, H, z, w * 0.8, 0.02, w * 0.8, RUSS); for (const [x, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.balken([x * w * 0.42, H, z + k * w * 0.42], [x * w * 0.2, H + 0.3, z + k * w * 0.16], 0.035, RUSS); return; }
  m.quader(0, H, z, w + 0.08, 0.05, w + 0.08, STEIN_HELL); if (s) { m.rohr(0, H + 0.05, z, w * 0.46, w * 0.5, 0.2, '#5f8d7c', 10, RUSS); for (let i = 0; i < 6; i++) { const a = i / 3 * Math.PI; m.balken([Math.sin(a) * w * 0.48, H + 0.25, z + Math.cos(a) * w * 0.48], [Math.sin(a) * 0.05, H + 0.66, z + Math.cos(a) * 0.05], 0.026, HOLZ); } } else zwiebel(m, 0, H + 0.05, z, w * 0.5);
};
const sakristei: B = (m, b, t, s) => { if (s === 2) { ruine(m, b, t, PUTZWEISS, [1.4, 0.7, 1.7]); return; } m.quader(0, 0, 0, b - 0.06, 0.32, t - 0.08, PUTZWEISS); if (s) m.klumpen(0, 0.3, 0, 0.16, 0.08, RUSS, 6); else m.walmdach(0, 0.32, 0, b - 0.06, 0.2, t - 0.08, DACHROT_HELL, 0.03); bogenfenster(m, 0, 0.1, t / 2 - 0.036, 0.08, 0.18, s ? RUSS : '#46606a'); };

/* ---------- Zollamt ---------- */

/** Worum es geht: ein breites Amtshaus mit Walmdach, Uhrtürmchen und drei Wellen im Giebel. Es fällt nie. */
const zollamt: B = (m, b, t) => {
  const w = b - 0.36, T = t * 0.66, z = t * 0.06, h = 0.74;
  m.quader(0, 0, z, w + 0.06, 0.07, T + 0.06, STEIN_DUNKEL).quader(0, 0.07, z, w, h - 0.07, T, '#ead8ae').quader(0, 0.38, z, w + 0.02, 0.025, T + 0.02, STEIN_HELL).quader(0, h, z, w + 0.08, 0.05, T + 0.08, STEIN_HELL).walmdach(0, h + 0.05, z, w, 0.44, T, SCHIEFER, 0.05);
  for (const x of [-1, 1]) { m.quader(x * (w / 2 - 0.3), 0, z - T * 0.62, 0.56, h * 0.86, T * 0.5, '#e2cfa4').walmdach(x * (w / 2 - 0.3), h * 0.86, z - T * 0.62, 0.56, 0.22, T * 0.5, SCHIEFER, 0.03); for (const k of [-1, 1]) m.quader(x * w / 2 - x * 0.035, 0.07, z + k * (T / 2 - 0.03), 0.09, h - 0.07, 0.09, STEIN_HELL); }
  for (const v of [0, 2]) for (const x of [-1, 1]) m.bei(0, 0, v ? z : z, 0, () => { for (const [y, k] of [[0.13, 0.18], [0.46, 0.2]]) m.fenster(v, T / 2, x > 0 ? 0.56 : -w / 2 + 0.2, x > 0 ? w / 2 - 0.2 : -0.56, 5, y, 0.085, k, GLAS, WEISS); });
  for (const v of [1, 3]) m.bei(0, 0, z, 0, () => { for (const [y, k] of [[0.13, 0.18], [0.46, 0.2]]) m.fenster(v, w / 2, -T / 2 + 0.2, T / 2 - 0.2, 3, y, 0.085, k, GLAS, WEISS); });
  // Vorbau mit drei Bögen, darüber der Giebel
  const g = z + T / 2; m.quader(0, 0, g - 0.06, 0.96, h + 0.14, 0.34, '#f0e0ba').quader(0, h + 0.14, g - 0.06, 1.04, 0.045, 0.42, STEIN_HELL); m.bei(0, h + 0.185, g - 0.2, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.72, 0.3, 1.0, SCHIEFER, '#f0e0ba', 0.02));
  for (const x of [-0.3, 0, 0.3]) { bogenfenster(m, x, 0.04, g + 0.114, 0.17, 0.31, x ? '#4a5f66' : '#5a4230', STEIN); m.fenster(0, g + 0.11, x, x, 1, 0.5, 0.11, 0.22, GLAS, WEISS); } m.quader(0, 0, g + 0.2, 1.0, 0.04, 0.2, STEIN_DUNKEL).quader(0, 0, g + 0.28, 0.8, 0.02, 0.12, STEIN);
  const sz = g + 0.172, sy = h + 0.28; m.flaeche([-0.1, sy - 0.07, sz], [0.1, sy - 0.07, sz], [0.1, sy + 0.08, sz], [-0.1, sy + 0.08, sz], WEISS); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const x = -0.08 + k * 0.04, y = sy - 0.045 + i * 0.042, a = k % 2 ? 0.012 : 0, e = k % 2 ? 0 : 0.012; m.flaeche([x, y + a, sz + 0.004], [x + 0.04, y + e, sz + 0.004], [x + 0.04, y + e + 0.016, sz + 0.004], [x, y + a + 0.016, sz + 0.004], '#2f6f8f'); }
  // Türmchen auf dem First
  const y = h + 0.36; m.quader(0, y, z, 0.3, 0.42, 0.3, '#f0e0ba').quader(0, y + 0.42, z, 0.36, 0.035, 0.36, STEIN_HELL).rohr(0, y + 0.455, z, 0.13, 0.13, 0.16, WEISS, 8, '').rohr(0, y + 0.615, z, 0.17, 0.17, 0.02, STEIN_HELL, 8); for (let v = 0; v < 4; v++) m.bei(0, 0, z, v * Math.PI / 2, () => uhr(m, y + 0.28, 0.156, 0.085)); for (let i = 0; i < 4; i++) m.bei(0, 0, z, i * Math.PI / 2, () => m.leuchtend(0.5, () => m.quader(0, y + 0.48, 0.118, 0.05, 0.11, 0.01, '#46606a')));
  m.rohr(0, y + 0.635, z, 0.15, 0.1, 0.08, KUPFER, 8, '').rohr(0, y + 0.715, z, 0.1, 0.03, 0.07, '#5f8d7c', 8, '').rohr(0, y + 0.785, z, 0.03, 0, 0.2, KUPFER, 6);
  for (const x of [-w * 0.34, w * 0.34]) m.quader(x, h + 0.24, z, 0.1, 0.34, 0.1, ZIEGEL, RUSS);
};

/* ---------- Bahnhof, Depot, Speicher ---------- */

/** Kleiner Landbahnhof: zwei Geschosse, oben Fachwerk, ein Giebel mit Uhr zur Straße, hinten das Dach über dem Bahnsteig */
const landbahnhof: B = (m, b, t, s) => {
  const T = t * 0.6, z = t * 0.16, h = 0.72;
  if (s === 2) { m.bei(0, 0, z, 0, () => ruine(m, b - 0.06, T, '#b06f54', [2.4, 1.3, 2.9, 1.6])); steigdach(m, b, t, 2); return; }
  m.quader(0, 0, z, b - 0.1, 0.38, T, '#a9654b').quader(0, 0.38, z, b - 0.06, h - 0.38, T + 0.03, PUTZWEISS).quader(0, 0.365, z, b - 0.04, 0.03, T + 0.05, FUGE); balkenwerk(m, b - 0.06, 0.395, h, z + T / 2 + 0.02, 9);
  for (const v of [0, 2]) m.bei(0, 0, z, 0, () => m.fenster(v, T / 2 + 0.005, -b / 2 + 0.16, b / 2 - 0.16, 7, 0.1, 0.1, 0.19, s ? RUSS : GLAS, WEISS).fenster(v, T / 2 + 0.024, -b / 2 + 0.16, b / 2 - 0.16, 7, 0.47, 0.08, 0.14, s ? RUSS : GLAS, WEISS));
  m.bei(0, h, z, 0, () => { if (s) { m.satteldach(-b * 0.28, 0, 0, b * 0.38, 0.4, T, DACHROT, PUTZWEISS, 0.03).quader(b * 0.2, 0, 0, b * 0.54, 0.02, T * 0.9, RUSS); for (let k = 0; k < 5; k++) for (const v of [-1, 1]) m.balken([-b * 0.06 + k * b * 0.125, 0, v * T * 0.48], [-b * 0.06 + k * b * 0.125, 0.4, 0], 0.03, HOLZ); } else m.satteldach(0, 0, 0, b - 0.06, 0.4, T, DACHROT, PUTZWEISS, 0.06); });
  // Giebel in der Mitte mit Uhr
  const g = z + T / 2 + 0.05; m.quader(0, 0, g - 0.16, 0.6, h + 0.1, 0.34, '#a9654b').quader(0, 0.4, g - 0.155, 0.62, h - 0.3, 0.35, PUTZWEISS); m.bei(0, 0, 0, 0, () => balkenwerk(m, 0.62, 0.41, h + 0.1, g + 0.024, 4)); m.bei(0, h + 0.1, g - 0.28, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.64, 0.38, 0.62, DACHROT_HELL, PUTZWEISS, 0.05)); uhr(m, h + 0.2, g + 0.046, 0.085);
  m.flaeche([-0.1, 0, g + 0.014], [0.1, 0, g + 0.014], [0.1, 0.26, g + 0.014], [-0.1, 0.26, g + 0.014], BRETT).quader(0, 0.3, g + 0.08, 0.5, 0.025, 0.2, s ? '#6b4a3c' : KUPFER); for (const x of [-b * 0.3, b * 0.34]) m.quader(x, h + 0.26, z - 0.06, 0.1, 0.3, 0.1, ZIEGEL, RUSS);
  steigdach(m, b, t, s);
};
/** Fachwerk als flache Streifen auf einer Wand vor z */
function balkenwerk(m: Modell, b: number, u: number, o: number, z: number, n: number): void {
  const f = (x0: number, y0: number, x1: number, y1: number): void => { const L = Math.hypot(x1 - x0, y1 - y0), a = -(y1 - y0) / L * 0.012, e = (x1 - x0) / L * 0.012; m.flaeche([x0 - a, y0 - e, z], [x1 - a, y1 - e, z], [x1 + a, y1 + e, z], [x0 + a, y0 + e, z], BALKEN); };
  f(-b / 2, u, b / 2, u); f(-b / 2, o - 0.01, b / 2, o - 0.01); for (let i = 0; i <= n; i++) f(-b / 2 + 0.01 + (b - 0.02) * i / n, u, -b / 2 + 0.01 + (b - 0.02) * i / n, o); const g = b / n; f(-b / 2 + 0.02, u, -b / 2 + g, o); f(b / 2 - 0.02, u, b / 2 - g, o);
}
/** Dach über dem Bahnsteig auf Holzstützen, an der Rückseite */
function steigdach(m: Modell, b: number, t: number, s: Stufe): void {
  const z = -t / 2 + 0.14; m.quader(0, 0, z + 0.02, b, 0.045, 0.34, '#b3a891', '#c2b79f'); if (s === 2) { for (const x of [-b * 0.3, b * 0.1]) m.balken([x, 0.04, z], [x + 0.1, 0.3, z + 0.05], 0.03, RUSS); return; }
  for (let i = 0; i < 4; i++) m.quader(-b / 2 + 0.2 + i * (b - 0.4) / 3, 0.04, z - 0.06, 0.035, 0.34, 0.035, BRETT); m.flaeche([-b / 2, 0.37, z - 0.16], [-b / 2, 0.47, z + 0.24], [b / 2, 0.47, z + 0.24], [b / 2, 0.37, z - 0.16], s ? '#5a5550' : BLECH).flaeche([b / 2, 0.37, z - 0.165], [-b / 2, 0.37, z - 0.165], [-b / 2, 0.41, z - 0.165], [b / 2, 0.41, z - 0.165], WEISS);
}
const bahnfluegel: B = (m, b, t, s) => {
  const T = t * 0.48, z = t * 0.14, h = 0.4; if (s === 2) { m.bei(0, 0, z, 0, () => ruine(m, b, T, PUTZWEISS, [1.5, 0.9, 1.8, 0.7])); steigdach(m, b, t, 2); return; }
  m.quader(0, 0, z, b, h, T, PUTZWEISS).quader(0, 0, z, b + 0.01, 0.07, T + 0.02, STEIN_DUNKEL); balkenwerk(m, b, 0.08, h, z + T / 2 + 0.006, 10); m.bei(0, 0, z, 0, () => { for (const v of [0, 2]) m.fenster(v, T / 2 + 0.006, -b / 2 + 0.18, b / 2 - 0.18, 5, 0.14, 0.1, 0.16, s ? RUSS : GLAS, WEISS); });
  m.bei(0, h, z, 0, () => { if (s) { m.satteldach(b * 0.24, 0, 0, b * 0.5, 0.3, T, DACHROT, PUTZWEISS, 0.03).quader(-b * 0.24, 0, 0, b * 0.48, 0.02, T * 0.9, RUSS); for (let k = 0; k < 4; k++) for (const v of [-1, 1]) m.balken([-b * 0.05 - k * b * 0.13, 0, v * T * 0.48], [-b * 0.05 - k * b * 0.13, 0.3, 0], 0.028, HOLZ); } else m.satteldach(0, 0, 0, b, 0.3, T, DACHROT, PUTZWEISS, 0.05); }); steigdach(m, b, t, s);
};
/** Güterschuppen aus Brettern mit Rampe und weit überstehendem Dach */
const gueterhalle: B = (m, b, t, s) => {
  const T = t * 0.66, z = -t * 0.02; if (s === 2) { m.quader(0, 0, z, b - 0.06, 0.12, t * 0.9, STEIN_DUNKEL); m.bei(0, 0.06, z, 0, () => ruine(m, b - 0.12, T, BRETT_HELL, [1.5, 0.6, 1.9, 0.8])); return; }
  m.quader(0, 0, z, b - 0.04, 0.12, t * 0.94, STEIN_DUNKEL, STEIN).quader(0, 0.12, z, b - 0.1, 0.34, T, BRETT_HELL); for (const v of [0, 2]) m.bei(0, 0, z, v * Math.PI / 2, () => { for (let i = 0; i < 14; i++) { const x = -b / 2 + 0.1 + i * (b - 0.2) / 13; m.flaeche([x - 0.004, 0.12, T / 2 + 0.003], [x + 0.004, 0.12, T / 2 + 0.003], [x + 0.004, 0.46, T / 2 + 0.003], [x - 0.004, 0.46, T / 2 + 0.003], BRETT); } for (const x of [-b * 0.28, b * 0.06, b * 0.36]) m.flaeche([x - 0.13, 0.12, T / 2 + 0.007], [x + 0.13, 0.12, T / 2 + 0.007], [x + 0.13, 0.4, T / 2 + 0.007], [x - 0.13, 0.4, T / 2 + 0.007], s ? RUSS : '#8a4a38'); });
  m.bei(0, 0.46, z, 0, () => { if (s) { m.satteldach(-b * 0.25, 0, 0, b * 0.46, 0.3, T + 0.24, '#6d6a63', BRETT, 0.02).quader(b * 0.23, 0, 0, b * 0.48, 0.015, T * 0.9, RUSS); for (let k = 0; k < 4; k++) for (const v of [-1, 1]) m.balken([b * 0.05 + k * b * 0.13, 0, v * (T / 2 + 0.06)], [b * 0.05 + k * b * 0.13, 0.3, 0], 0.03, HOLZ); } else m.satteldach(0, 0, 0, b - 0.04, 0.3, T + 0.24, '#6d6a63', BRETT, 0.03); });
};
/** Lagerhalle des Depots: Tonnendächer aus Blech, große Tore zur Straße, auf jeder eine Nummer aus Strichen */
const depot: B = (m, b, t, s, nr) => {
  if (s === 2) { ruine(m, b, t, '#8e9488', [1.3, 0.6, 1.6, 0.5], STAHL); return; }
  const n = Math.max(1, Math.round(b / 0.86)), w = b / n, r = w / 2 - 0.03;
  for (let i = 0; i < n; i++) m.bei(-b / 2 + w * (i + 0.5), 0, 0, Math.PI / 2, () => {
    m.quader(0, 0, 0, t - 0.08, 0.22, r * 2, '#a39b86'); const kaputt = s === 1 && i === 0;
    const p = (k: number, x: number): P => { const a = Math.PI * k / 8; return [x, 0.22 + Math.sin(a) * r * 0.82, Math.cos(a) * r]; }, T = t - 0.06; for (let j = 0; j < 6; j++) for (let k = 0; k < 8; k++) if (!kaputt || j < 2 || k < 2 || (j * 3 + k) % 5 === 0) m.flaeche(p(k, -T / 2 + T * j / 6), p(k, -T / 2 + T * (j + 1) / 6), p(k + 1, -T / 2 + T * (j + 1) / 6), p(k + 1, -T / 2 + T * j / 6), j % 2 ? BLECH : BLECH_HELL);
    if (kaputt) { m.quader(0, 0.22, 0, t * 0.8, 0.02, r * 1.7, RUSS); for (const x of [-0.1, 0.16, 0.42]) for (let k = 0; k < 8; k++) m.balken(p(k, x * t), p(k + 1, x * t), 0.03, STAHL); }
    for (const e of [-1, 1]) { const x = e * (T / 2 - 0.01); for (let k = 0; k < 8; k++) if (e > 0) m.dreieck([x, 0.22, 0], p(k + 1, x), p(k, x), '#8e9488'); else m.dreieck([x, 0.22, 0], p(k, x), p(k + 1, x), '#8e9488'); }
    m.bei(0, 0, 0, -Math.PI / 2, () => { for (const v of [0, Math.PI]) m.bei(0, 0, 0, v, () => { const z = -T / 2 - 0.012; m.flaeche([0.24, 0, z], [-0.24, 0, z], [-0.24, 0.38, z], [0.24, 0.38, z], s && !i ? RUSS : '#56645c'); m.flaeche([0.006, 0, z - 0.004], [-0.006, 0, z - 0.004], [-0.006, 0.38, z - 0.004], [0.006, 0.38, z - 0.004], '#38433d'); for (let k = 0; k <= i + nr % 2; k++) m.flaeche([0.17 - k * 0.05, 0.14, z - 0.005], [0.145 - k * 0.05, 0.14, z - 0.005], [0.145 - k * 0.05, 0.27, z - 0.005], [0.17 - k * 0.05, 0.27, z - 0.005], WEISS); }); });
  });
  if (s) schutt(m, -b * 0.25, t / 2 + 0.03, 0.14, 0.1);
};
/** Kornhaus aus Klinker: Giebel an Giebel zum Hof, steil, oben der Kranbalken, darunter Luke über Luke */
const kornhaus: B = (m, b, t, s, nr) => {
  const f = KLINKER[nr % 3]; if (s === 2) { ruine(m, b, t, f, [3.1, 1.7, 2.6, 1.1, 2.2]); return; }
  const n = Math.max(1, Math.round(b / 0.8)), w = b / n, h = 0.56;
  m.quader(0, 0, 0, b - 0.03, h, t - 0.05, f).quader(0, 0, 0, b, 0.05, t - 0.02, STEIN_DUNKEL).quader(0, h - 0.02, 0, b, 0.03, t - 0.02, FUGE);
  for (const v of [1, 3]) m.fenster(v, b / 2 - 0.013, -t / 2 + 0.18, t / 2 - 0.18, Math.max(2, Math.round(t / 0.34)), 0.1, 0.07, 0.1, s ? RUSS : '#4a5f66', FUGE).fenster(v, b / 2 - 0.013, -t / 2 + 0.18, t / 2 - 0.18, Math.max(2, Math.round(t / 0.34)), 0.33, 0.07, 0.1, s ? RUSS : '#4a5f66', FUGE);
  for (let i = 0; i < n; i++) {
    const x = -b / 2 + w * (i + 0.5), k = s && i === 0 ? 1 : 0, H = Math.min(0.72, w * 0.84); giebel(m, x, h, w - 0.02, t - 0.05, H, (i + nr) % 2 ? '#9c5440' : '#7d5748', f, k as Stufe, 0.02);
    for (const v of [0, 2]) m.bei(v ? -0 : 0, 0, 0, v * Math.PI / 2, () => {
      const X = v ? -x : x, z = t / 2 - 0.02; for (const [y, g] of [[0.03, 0.17], [0.28, 0.14], [h + 0.05, 0.14], [h + 0.27, 0.11]]) m.flaeche([X - 0.06, y, z + 0.004], [X + 0.06, y, z + 0.004], [X + 0.06, y + g, z + 0.004], [X - 0.06, y + g, z + 0.004], k ? RUSS : BRETT);
      for (const d of [-1, 1]) m.fenster(0, z, X + d * w * 0.3, X + d * w * 0.3, 1, 0.1, 0.07, 0.1, k ? RUSS : '#4a5f66', FUGE).fenster(0, z, X + d * w * 0.3, X + d * w * 0.3, 1, 0.33, 0.07, 0.1, k ? RUSS : '#4a5f66', FUGE).fenster(0, z, X + d * w * 0.2, X + d * w * 0.2, 1, h + 0.07, 0.055, 0.085, k ? RUSS : '#4a5f66', FUGE);
      if (!v) m.balken([X, h + H * 0.74, z - 0.05], [X, h + H * 0.74, z + 0.13], 0.035, BRETT).quader(X, h + H * 0.74 - 0.14, z + 0.11, 0.01, 0.14, 0.01, RUSS);
    });
  }
  if (s) schutt(m, -b * 0.2, t / 2 + 0.03, 0.14, 0.12);
};

const BAUTEN: Partial<Record<Hausart, B>> = { zollamt, kirchturm: turm, kirchenschiff: schiff, kirchenchor: chor, sakristei, kornhaus, depot, landbahnhof, bahnfluegel, gueterhalle };
export const istLandbau = (art: Hausart): boolean => art in BAUTEN;
export function landbau(art: Hausart, b: number, t: number, stufe: Stufe, nr: number): Modell { const m = new Modell(); BAUTEN[art]!(m, b, t, stufe, nr); return m; }
/** Einfache Körper für den Schatten */
export function landschatten(art: Hausart, b: number, t: number, s: Stufe): Modell {
  const m = new Modell(), c = '#000', k = s === 2 ? 0.5 : 1;
  if (art === 'zollamt') return m.quader(0, 0, t * 0.06, b - 0.4, 0.76, t * 0.62, c).walmdach(0, 0.76, t * 0.06, b - 0.4, 0.42, t * 0.62, c, 0).quader(0, 0, t * 0.34, 0.9, 1.0, 0.3, c).quader(0, 0.9, t * 0.06, 0.28, 0.75, 0.28, c).rohr(0, 1.6, t * 0.06, 0.14, 0, 0.45, c, 6).quader(-b / 2 + 0.48, 0, -t * 0.34, 0.5, 0.7, t * 0.28, c).quader(b / 2 - 0.48, 0, -t * 0.34, 0.5, 0.7, t * 0.28, c);
  if (art === 'kirchenschiff') { m.quader(0, 0, 0, b - 0.1, JOCH * k, t, c); return s ? m : m.bei(0, JOCH, 0, Math.PI / 2, () => m.satteldach(0, 0, 0, t, KIRCHDACH, b - 0.1, c, c, 0)); }
  if (art === 'kirchturm') { const w = b - 0.06, z = t / 2 - w / 2 - 0.015; m.quader(0, 0, z, w, 1.66, w, c).quader(0, 0, -w / 2, b - 0.12, 0.42, t - w, c); return s === 2 ? m : m.rohr(0, 1.66, z, w * 0.5, w * 0.58, 0.3, c, 7, '').rohr(0, 1.96, z, w * 0.58, w * 0.1, 0.45, c, 7, '').rohr(0, 2.41, z, w * 0.1, 0, 0.3, c, 5); }
  if (art === 'kirchenchor') return m.quader(0, 0, t * 0.05, b * 0.8, JOCH * k, t * 0.8, c).helm(0, JOCH * k, t * 0.1, b * 0.78, s ? 0.1 : KIRCHDACH * 0.9, c, t * 0.78);
  if (art === 'landbahnhof' || art === 'bahnfluegel') { const g = art === 'landbahnhof', h = g ? 0.72 : 0.4, T = t * (g ? 0.6 : 0.48), z = t * (g ? 0.16 : 0.14); m.quader(0, 0, z, b - 0.06, h * k, T, c).quader(0, 0.38, -t / 2 + 0.18, b, 0.03, 0.36, c); return s ? m : m.satteldach(0, h, z, b - 0.06, g ? 0.38 : 0.28, T, c, c, 0); }
  const h = { sakristei: 0.34, kornhaus: 0.56, depot: 0.24, gueterhalle: 0.46 }[art as 'depot'] ?? 0.4; m.quader(0, 0, 0, b - 0.08, h * k, t - 0.1, c); if (s === 2) return m;
  const n = Math.max(1, Math.round(b / (art === 'depot' ? 0.86 : 0.8))), w = b / n;
  if (art === 'kornhaus') for (let i = 0; i < n; i++) m.bei(-b / 2 + w * (i + 0.5), h, 0, Math.PI / 2, () => m.satteldach(0, 0, 0, t - 0.1, Math.min(0.7, w * 0.82), w - 0.04, c, c, 0));
  else if (art === 'depot') for (let i = 0; i < n; i++) m.quader(-b / 2 + w * (i + 0.5), h, 0, w * 0.66, w * 0.34, t - 0.12, c); else if (art === 'gueterhalle') m.satteldach(0, h, 0, b - 0.08, 0.28, t * 0.66 + 0.2, c, c, 0); else m.helm(0, h, 0, b - 0.1, 0.18, c, t - 0.12);
  return m;
}

/* ---------- Was frei in der Stadt steht ---------- */

export const istLandschmuck = (art: Schmuckart): boolean => art in SCHMUCK;
export function landschmuck(art: Schmuckart): Modell { const m = new Modell(); SCHMUCK[art]!(m); return m; }
const SCHMUCK: Partial<Record<Schmuckart, (m: Modell) => void>> = {
  wasserturm: m => { m.rohr(0, 0, 0, 0.24, 0.24, 0.08, STEIN_DUNKEL, 10).rohr(0, 0.08, 0, 0.2, 0.17, 0.98, KLINKER[1], 10, ''); for (const y of [0.42, 0.78]) m.rohr(0, y, 0, 0.198, 0.196, 0.03, FUGE, 10, ''); for (let i = 0; i < 4; i++) m.bei(0, 0, 0, i * Math.PI / 2, () => m.fenster(0, 0.18, 0, 0, 1, 0.56, 0.06, 0.12, GLAS, FUGE)); m.rohr(0, 1.0, 0, 0.18, 0.33, 0.12, STEIN, 12, '').rohr(0, 1.12, 0, 0.33, 0.33, 0.34, '#7b6a52', 12, ''); for (let i = 0; i < 12; i++) m.bei(0, 0, 0, i * Math.PI / 6, () => m.flaeche([-0.008, 1.12, 0.328], [0.008, 1.12, 0.328], [0.008, 1.46, 0.328], [-0.008, 1.46, 0.328], BRETT)); m.rohr(0, 1.46, 0, 0.38, 0.06, 0.24, SCHIEFER, 12, '').rohr(0, 1.7, 0, 0.07, 0, 0.14, KUPFER, 8); m.flaeche([-0.05, 0.08, 0.212], [0.05, 0.08, 0.212], [0.05, 0.28, 0.208], [-0.05, 0.28, 0.208], BRETT); },
  /* Der Schlagbaum steht offen, sonst liefen die Leute mitten hindurch. */
  schranke: m => { m.quader(0, 0, 0, 0.1, 0.24, 0.1, STEIN_HELL).quader(0, 0, 0.42, 0.24, 0.34, 0.24, '#e4d9bd').quader(0, 0, 0.42, 0.26, 0.05, 0.26, STEIN_DUNKEL); m.helm(0, 0.34, 0.42, 0.34, 0.14, DACHROT).fenster(3, 0.12, 0.42, 0.42, 1, 0.14, 0.09, 0.11, GLAS, WEISS); const d: P = [0.18, 0.98, 0]; for (let i = 0; i < 9; i++) { const k = i / 9, l = (i + 1) / 9, p = (x: number): P => [d[0] * x, 0.2 + d[1] * x, -0.02 - 0.34 * x]; m.balken(p(k), p(l), 0.042, i % 2 ? WEISS : ROT); } m.quader(-0.03, 0.06, 0.08, 0.1, 0.12, 0.08, STAHL); },
  brunnen: m => { m.rohr(0, 0, 0, 0.26, 0.26, 0.03, STEIN, 8).rohr(0, 0.03, 0, 0.2, 0.2, 0.11, STEIN_HELL, 8, '').rohr(0, 0.11, 0, 0.17, 0.17, 0.005, '#4f8791', 8).quader(0, 0.03, 0, 0.07, 0.4, 0.07, STEIN_HELL).quader(0, 0.43, 0, 0.11, 0.03, 0.11, STEIN).klumpen(0, 0.46, 0, 0.05, 0.1, KUPFER, 6); for (const s of [-1, 1]) m.balken([0, 0.3, 0], [s * 0.1, 0.28, 0], 0.018, STAHL); },
  kisten: m => { for (const [x, y, z, k, f] of [[0, 0, 0, 0.17, BRETT_HELL], [0.19, 0, 0.03, 0.15, BRETT], [0.05, 0.17, 0.01, 0.14, '#94765a'], [-0.18, 0, 0.1, 0.13, BRETT_HELL]] as const) m.quader(x, y, z, k, k * 0.9, k, f).quader(x, y + k * 0.36, z, k + 0.008, 0.02, k + 0.008, BRETT); for (const [x, z] of [[-0.05, 0.22], [0.1, 0.24]]) m.rohr(x, 0, z, 0.055, 0.055, 0.15, '#5f6f5c', 7); },
  heu: m => { m.rohr(0, 0, 0, 0.2, 0.17, 0.14, '#c9ac5c', 8, '').rohr(0, 0.14, 0, 0.19, 0.02, 0.24, '#d8bd6e', 8).quader(0, 0.34, 0, 0.018, 0.1, 0.018, BRETT); m.rohr(0.34, 0, 0.16, 0.14, 0.12, 0.1, '#bfa252', 7, '').rohr(0.34, 0.1, 0.16, 0.13, 0.015, 0.17, '#cfb262', 7); },
  nachen: m => { const y = -0.3; for (const s of [-1, 1]) { m.flaeche([s * 0.07, y, -0.14], [s * 0.07, y, 0.14], [s * 0.1, y + 0.08, 0.16], [s * 0.1, y + 0.08, -0.16], s > 0 ? BRETT_HELL : BRETT).flaeche([s * 0.07, y, 0.14], [s * 0.07, y, -0.14], [s * 0.1, y + 0.08, -0.16], [s * 0.1, y + 0.08, 0.16], BRETT); } for (const s of [-1, 1]) { const q: P = [0, y + 0.1, s * 0.3]; m.dreieck([-0.1, y + 0.08, s * 0.16], [0.1, y + 0.08, s * 0.16], q, BRETT); m.dreieck([0.1, y + 0.08, s * 0.16], [-0.1, y + 0.08, s * 0.16], q, BRETT_HELL); } m.quader(0, y, 0, 0.14, 0.015, 0.3, '#4f3c2a'); for (const z of [-0.07, 0.08]) m.quader(0, y + 0.05, z, 0.18, 0.014, 0.04, BRETT_HELL); },
  prellbock: m => { m.quader(-0.02, 0, 0, 0.1, 0.16, 0.34, '#8d7b62').quader(-0.09, 0.1, 0, 0.05, 0.08, 0.4, ROT); for (const z of [-0.12, 0.12]) m.balken([0.14, 0, z], [-0.05, 0.15, z], 0.04, STAHL); },
  steg: m => { for (let i = 0; i < 9; i++) m.quader(0, -0.02, i * 0.1, 0.22, 0.02, 0.085, i % 2 ? BRETT : BRETT_HELL); for (const z of [0.1, 0.45, 0.8]) for (const s of [-1, 1]) m.quader(s * 0.11, -0.4, z, 0.03, 0.48, 0.03, BRETT); },
};

/** Steinbrücke mit drei Bögen. Die Straße läuft entlang z, `L` lang und `W` breit. `geladen` zeigt die Ladungen auf der Brüstung, `weg` lässt den mittleren Bogen im Wasser liegen. */
export function steinbruecke(W: number, L: number, stand: 'heil' | 'geladen' | 'weg'): Modell {
  const m = new Modell(), e = L / 2, n = 3, weg = stand === 'weg', pfeiler = [-L / 6, L / 6], w = W / 2 + 0.05;
  for (const z of pfeiler) { m.quader(0, -0.7, z, W + 0.12, 0.66, 0.16, STEIN_DUNKEL, STEIN); for (const s of [-1, 1]) { m.dreieck([s * w, -0.16, z + s * 0.08], [s * (w + 0.16), -0.2, z], [s * w, -0.16, z - s * 0.08], STEIN_HELL); m.flaeche([s * w, -0.7, z - s * 0.08], [s * (w + 0.16), -0.7, z], [s * (w + 0.16), -0.2, z], [s * w, -0.16, z - s * 0.08], STEIN).flaeche([s * (w + 0.16), -0.7, z], [s * w, -0.7, z + s * 0.08], [s * w, -0.16, z + s * 0.08], [s * (w + 0.16), -0.2, z], STEIN_DUNKEL); } }
  for (const z of [-e - 0.02, e + 0.02]) m.quader(0, -0.7, z, W + 0.16, 0.69, 0.18, STEIN_DUNKEL, STEIN);
  const feld = (z0: number, z1: number): void => {
    const l = z1 - z0; m.quader(0, -0.07, (z0 + z1) / 2, W + 0.06, 0.09, l, '#968c78', '#9f9583');
    for (const s of [-1, 1]) { m.quader(s * w, 0.0, (z0 + z1) / 2, 0.07, 0.14, l, STEIN, STEIN_HELL); for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, y = (x: number): number => -0.07 - 0.3 * (1 - Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2))), z = (x: number): number => z0 + l * x, x = s * (w + 0.034); if (s > 0) m.flaeche([x, y(b), z(b)], [x, y(a), z(a)], [x, 0.01, z(a)], [x, 0.01, z(b)], STEIN); else m.flaeche([x, y(a), z(a)], [x, y(b), z(b)], [x, 0.01, z(b)], [x, 0.01, z(a)], STEIN_HELL); } }
  };
  for (let i = 0; i < n; i++) if (!weg || i !== 1) feld(-e + L * i / n, -e + L * (i + 1) / n);
  for (const z of [-e, e]) for (const s of [-1, 1]) m.quader(s * w, 0, z, 0.13, 0.24, 0.13, STEIN_HELL).rohr(s * w, 0.24, z, 0.07, 0, 0.08, STEIN, 6);
  if (stand === 'geladen') { for (const s of [-1, 1]) for (const z of [-L / 3, 0, L / 3]) m.quader(s * (w - 0.1), 0.02, z, 0.1, 0.12, 0.2, ROT, '#c0503a').quader(s * (w - 0.1), 0.07, z, 0.108, 0.02, 0.208, '#2a241d'); for (const s of [-1, 1]) m.balken([s * (w - 0.1), 0.15, -L / 3], [s * (w - 0.1), 0.15, L / 3], 0.014, '#2a241d').balken([s * (w - 0.1), 0.15, L / 3], [s * (w - 0.1), 0.04, e + 0.14], 0.014, '#2a241d'); }
  if (weg) { m.schief(0.02, -0.3, -L * 0.05, 0.42, 0.1, () => m.quader(0, 0, 0, W, 0.1, L * 0.2, '#968c78', '#9f9583')).schief(-0.06, -0.34, L * 0.1, -0.5, -0.12, () => m.quader(0, 0, 0, W * 0.9, 0.1, L * 0.14, '#968c78', '#9f9583')); for (const [x, z, r] of [[-0.3, 0.02, 0.14], [0.34, -0.1, 0.12], [0.1, 0.16, 0.1]]) m.klumpen(x, -0.36, z, r, 0.16, STEIN_DUNKEL, 5); }
  return m;
}
export const steinschatten = (W: number, L: number, weg: boolean): Modell => weg ? new Modell().quader(0, -0.08, -L / 3, W + 0.1, 0.16, L / 3, '#000').quader(0, -0.08, L / 3, W + 0.1, 0.16, L / 3, '#000') : new Modell().quader(0, -0.08, 0, W + 0.1, 0.16, L, '#000');
