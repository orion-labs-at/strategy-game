import { PARTEIEN, type Kundgebung, type Vereinsart } from '../schnittstelle';
import { auto, BETON, GLAS, HOLZ, HOLZ_DUNKEL, KUPFER, laterne, LICHT, STAHL, WEISS, zaun, type P } from './bauteile';
import { ton } from './farben';
import { beidseitig, fleck, klecks, schlauch, SEITLICH, type Hang } from './kuriosmodelle';
import { Modell } from './modell';

/* Was die Satire auf die Karte stellt: Spuren der Vereine, Fundstücke und das Gepäck der Umzüge. Vorn ist +z. In 3D steht keine Schrift, ein Bild muss ohne Text zu erkennen sein.
   Alles bleibt auf seinem Feld. Auch der Riese unter den Ämtern ist nur hoch, nicht breit. */

const GOLD = '#e6b93a', ROT = '#c23b28', STEIN = '#cfc6b0', STEIN_HELL = '#e3dbc6', HAUT = '#dfae86', TINTE = '#24211d';

/* ---------- Bausteine ---------- */

/** Kleiner Mensch mit Hut, Blick nach +z. Kleiner als die Träger, damit das Ding daneben die Hauptsache bleibt. `haelt` zeichnet, was er vor sich trägt, in seinem Maßstab: Schultern bei 0,24, Hände bei 0,18. */
function figur(m: Modell, h: Hang, x: number, z: number, winkel: number, mantel: string, haelt?: () => void, hut = '#4a4338', gross = 0.78): void {
  m.bei(x, h(x, z), z, winkel, () => m.mal(gross, () => {
    for (const s of [-1, 1]) m.quader(s * 0.026, 0, 0, 0.036, 0.13, 0.042, '#3f3a33').quader(s * 0.026, 0, 0.012, 0.038, 0.024, 0.062, '#231f1a');
    m.quader(0, 0.12, 0, 0.1, 0.13, 0.065, mantel).quader(0, 0.105, 0, 0.106, 0.03, 0.071, ton(mantel, -0.2));
    if (haelt) { for (const s of [-1, 1]) m.balken([s * 0.06, 0.232, 0.005], [s * 0.05, 0.18, 0.085], 0.028, ton(mantel, -0.15)); haelt(); } else for (const s of [-1, 1]) m.quader(s * 0.063, 0.13, 0.008, 0.026, 0.11, 0.035, ton(mantel, -0.15));
    m.quader(0, 0.255, 0.004, 0.062, 0.062, 0.06, HAUT).quader(0, 0.305, 0.004, 0.088, 0.012, 0.088, hut).quader(0, 0.315, 0.002, 0.06, 0.034, 0.06, hut);
  }));
}
/** Taube, Blick nach +z */
const taube = (m: Modell, x: number, y: number, z: number, winkel: number, hell = false): void => void m.bei(x, y, z, winkel, () => {
  const f = hell ? '#eef0ee' : '#8d99a5';
  m.quader(0, 0.004, -0.004, 0.026, 0.024, 0.044, f, ton(f, 0.12)).quader(0, 0.012, -0.034, 0.02, 0.008, 0.026, ton(f, -0.25)).quader(0, 0.022, 0.02, 0.017, 0.026, 0.017, hell ? f : '#5d7f86').quader(0, 0.032, 0.032, 0.007, 0.006, 0.01, '#e0a24a');
});
/** Gestufter Sockel mit Goldplatte. Zurück kommt die Höhe, auf der steht, was darauf gehört. */
function sockelbau(m: Modell, breit = 0.23): number {
  m.quader(0, -0.12, 0, breit + 0.25, 0.15, breit + 0.25, STEIN, STEIN_HELL).quader(0, 0.03, 0, breit + 0.15, 0.035, breit + 0.15, STEIN, STEIN_HELL).quader(0, 0.065, 0, breit + 0.06, 0.03, breit + 0.06, STEIN, STEIN_HELL);
  m.quader(0, 0.095, 0, breit, 0.2, breit, '#dcd3bd').quader(0, 0.295, 0, breit + 0.05, 0.03, breit + 0.05, STEIN, STEIN_HELL).quader(0, 0.16, breit / 2 + 0.002, breit * 0.62, 0.075, 0.006, GOLD);
  return 0.325;
}
/** Senkrechte runde Scheibe, von vorn zu sehen, in Stücken wie eine Torte */
function scheibe(m: Modell, x: number, y: number, z: number, r: number, farbe: (stueck: number) => string, n = 16): void {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; m.dreieck([x, y, z], [x + Math.sin(b) * r, y + Math.cos(b) * r, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z], farbe(i)); m.dreieck([x, y, z - 0.002], [x + Math.sin(a) * r, y + Math.cos(a) * r, z - 0.002], [x + Math.sin(b) * r, y + Math.cos(b) * r, z - 0.002], '#8f8f88'); }
}
/** Flacher Ring am Boden. Er folgt dem Hang. */
function ring(m: Modell, h: Hang, innen: number, aussen: number, hoch: number, farbe: (stueck: number) => string | null, n = 40): void {
  const auf = (r: number, i: number): P => { const w = i / n * Math.PI * 2, x = Math.sin(w) * r, z = Math.cos(w) * r; return [x, h(x, z) + hoch, z]; };
  for (let i = 0; i < n; i++) { const f = farbe(i); if (f) m.flaeche(auf(aussen, i), auf(aussen, i + 1), auf(innen, i + 1), auf(innen, i), f); }
}
/** Steuerrad in Händen, die Nabe bei 0, von hinten gehalten */
const steuer = (m: Modell, r = 0.056): Modell => m.bei(0, 0, 0, Math.PI / 2, () => m.speichenrad(r, '#2b2723', '#c9ced0', 0.013, 12)).quader(0, -0.011, -0.007, 0.022, 0.022, 0.014, ROT);
const blume = (m: Modell, h: Hang, x: number, z: number, hex: string, hoch = 0.05): void => { const y = h(x, z); m.quader(x, y, z, 0.006, hoch, 0.006, '#5f8a3e').klumpen(x, y + hoch - 0.008, z, 0.017, 0.026, hex, 5); };
const dampf = (m: Modell, x: number, y: number, z: number, g = 1): void => { for (const [a, b, r] of [[0, 0, 0.02], [0.012 * g, 0.032 * g, 0.026], [-0.006 * g, 0.07 * g, 0.02]] as const) m.klumpen(x + a, y + b, z, r * g, 0.036 * g, '#fbf9f2', 6); };

/* ---------- Spuren der Vereine ---------- */

/** So weit außen fährt der Minister */
export const KREISBAHN = 0.3;
/** Kreisverkehr ohne Ausfahrt. In der Mitte Blumen und das blaue Schild, am Rand steht jemand mit Kaffee. Der Wagen fährt für sich. */
export function kreisverkehr(h: Hang): Modell {
  const m = new Modell();
  ring(m, h, 0.185, 0.415, 0.022, i => i % 2 ? '#62666a' : '#5b5f63');
  ring(m, h, 0.4, 0.432, 0.034, i => i % 2 ? WEISS : ROT); ring(m, h, 0.172, 0.2, 0.034, i => i % 2 ? WEISS : ROT);
  ring(m, h, KREISBAHN - 0.007, KREISBAHN + 0.007, 0.0245, i => i % 2 ? null : '#f7f3e6');
  m.bei(0, h(0, 0), 0, 0, () => {
    m.rohr(0, 0, 0, 0.175, 0.1, 0.055, '#6f9440', 14, '#7da24a');
    for (let i = 0; i < 9; i++) { const w = i / 9 * Math.PI * 2; m.klumpen(Math.sin(w) * 0.115, 0.034, Math.cos(w) * 0.115, 0.024, 0.042, [ROT, GOLD, '#f4ecd8'][i % 3], 5); }
    m.rohr(0, 0.05, 0, 0.008, 0.008, 0.24, '#b9bdb8', 6);
    m.bei(0, 0, 0, SEITLICH, () => {
      scheibe(m, 0, 0.31, 0.012, 0.09, () => '#f4f4ee', 20); scheibe(m, 0, 0.31, 0.015, 0.08, () => '#1f5fae', 20);
      // Drei Pfeile, die einander jagen
      for (let i = 0; i < 3; i++) m.schief(0, 0.31, 0.018, 0, i * Math.PI * 2 / 3, () => { for (let k = 0; k < 4; k++) { const a = 0.25 + k * 0.3, b = a + 0.3, p = (w: number, r: number): P => [Math.sin(w) * r, Math.cos(w) * r, 0]; m.flaeche(p(a, 0.04), p(b, 0.04), p(b, 0.057), p(a, 0.057), '#ffffff'); } m.dreieck([Math.sin(0.25) * 0.028, Math.cos(0.25) * 0.028, 0], [Math.sin(0.25) * 0.069, Math.cos(0.25) * 0.069, 0], [Math.sin(-0.32) * 0.049, Math.cos(-0.32) * 0.049, 0], '#ffffff'); });
    });
  });
  figur(m, h, 0.4, 0.37, -2.35, '#f4f1e8', () => m.quader(0, 0.176, 0.12, 0.1, 0.008, 0.075, '#c9ced0').rohr(0.018, 0.184, 0.125, 0.017, 0.021, 0.034, '#ffffff', 8, '#4a2d1a').rohr(-0.025, 0.184, 0.115, 0.018, 0.013, 0.05, '#3d6fb0', 7), '#24211d');
  return m;
}
/** Dienstwagen des Verkehrsministers, fährt nach +z */
export function dienstwagen(): Modell {
  const m = new Modell();
  auto(m, 0, 0, 0, '#22282e', 1.05);
  m.balken([0.033, 0.06, 0.075], [0.033, 0.125, 0.07], 0.005, '#d8d2c0').quader(0.033, 0.098, 0.052, 0.004, 0.026, 0.038, GOLD);
  return m.leuchtend(1, () => m.quader(-0.024, 0.048, 0.092, 0.012, 0.012, 0.006, LICHT).quader(0.024, 0.048, 0.092, 0.012, 0.012, 0.006, LICHT));
}

/** Hundert Meter Rhein, schnurgerade. Daneben liegt das Lineal, und die Enten halten Abstand. */
export function richtigerrhein(h: Hang): Modell {
  const m = new Modell(), y = Math.max(h(-0.35, 0), h(0.35, 0), h(0, 0));
  m.bei(0, y, -0.04, SEITLICH - 0.12, () => {
    m.quader(0, -0.2, 0, 0.94, 0.235, 0.3, '#b7ab90', '#cabfa5');
    m.quader(0, 0.035, 0, 0.88, 0.006, 0.19, '#3f8fb4', '#4fa3c6');
    for (const [x, z, w] of [[-0.3, -0.05, 0.12], [-0.05, 0.055, 0.16], [0.22, -0.045, 0.14], [0.33, 0.05, 0.08], [-0.2, 0.03, 0.07]] as const) m.quader(x, 0.0411, z, w, 0.0008, 0.007, '#a9dbe9');
    for (const s of [-1, 1]) m.quader(0, 0.035, s * 0.112, 0.94, 0.034, 0.036, STEIN, '#f0e9d6').quader(s * 0.455, 0.035, 0, 0.03, 0.034, 0.26, STEIN, '#f0e9d6');
    // Drei Enten in einer Linie
    for (const x of [-0.2, 0, 0.2]) m.bei(x, 0.038, 0.0, Math.PI / 2, () => m.klumpen(0, 0, 0, 0.036, 0.046, '#f7f5ec', 7).quader(0, 0.018, -0.042, 0.022, 0.018, 0.026, '#e4e0d2').klumpen(0, 0.038, 0.03, 0.021, 0.038, '#2f7a4d', 7).quader(0, 0.052, 0.056, 0.016, 0.008, 0.022, '#eda12f'));
    // Fluchtstäbe mit gespannter Schnur
    for (const x of [-0.45, 0.45]) for (let i = 0; i < 6; i++) m.rohr(x, 0.06 + i * 0.045, -0.15, 0.009, 0.009, 0.045, i % 2 ? '#f7f3e6' : ROT, 6);
    m.balken([-0.45, 0.27, -0.15], [0.45, 0.27, -0.15], 0.005, '#f7f3e6');
    // Lineal, so lang wie der Fluss
    m.quader(0, 0.01, 0.2, 0.92, 0.022, 0.085, '#e0aa2a', '#f6c945');
    for (let i = 0; i <= 30; i++) m.quader(-0.435 + i * 0.029, 0.032, 0.2 - (i % 5 ? 0.031 : 0.024), 0.0045, 0.0012, i % 5 ? 0.02 : 0.034, TINTE);
  });
  figur(m, h, 0.3, 0.37, -2.6, '#4d5a63', () => m.quader(0, 0.15, 0.09, 0.09, 0.07, 0.006, '#f7f3e6').quader(0, 0.184, 0.0865, 0.07, 0.004, 0.003, '#2f6fb0'), '#24282b', 0.74);
  return m;
}

/** Eine Haustür, vierzig Firmenschilder, ein Briefkasten. Der Postbote sucht noch. */
export function firmentuer(h: Hang): Modell {
  const m = new Modell(), farben = [GOLD, '#f7f3e6', '#2f5d94', GOLD, '#22262a', '#f7f3e6', '#a3372a', GOLD, '#2f7a5a'], z = 0.0;
  m.bei(-0.02, h(0, -0.1), -0.1, SEITLICH - 0.2, () => {
    m.quader(0, -0.15, -0.09, 0.74, 0.66, 0.18, '#d9a27c').quader(0, -0.15, -0.09, 0.76, 0.2, 0.2, '#b9ac92').quader(0, 0.51, -0.09, 0.79, 0.03, 0.225, STEIN_HELL).walmdach(0, 0.54, -0.09, 0.74, 0.12, 0.18, '#7a3f30', 0.03);
    // Tür mit Oberlicht, Treppe davor
    m.quader(0, 0.05, 0.002, 0.2, 0.4, 0.02, '#f2ead6').quader(0, 0.05, 0.01, 0.15, 0.29, 0.016, '#2f5a44').quader(-0.035, 0.08, 0.02, 0.045, 0.1, 0.004, '#3f7358').quader(0.035, 0.08, 0.02, 0.045, 0.1, 0.004, '#3f7358').quader(-0.035, 0.2, 0.02, 0.045, 0.11, 0.004, '#3f7358').quader(0.035, 0.2, 0.02, 0.045, 0.11, 0.004, '#3f7358').klumpen(0.056, 0.18, 0.026, 0.009, 0.018, GOLD, 6);
    m.leuchtend(1, () => m.quader(0, 0.355, 0.01, 0.15, 0.065, 0.016, LICHT)).quader(0, -0.1, 0.05, 0.24, 0.125, 0.09, STEIN, STEIN_HELL).quader(0, -0.1, 0.03, 0.22, 0.15, 0.06, STEIN, STEIN_HELL);
    // Zweimal zwanzig Schilder
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) { const x = s * 0.236 + (i - 1.5) * 0.059, y = 0.085 + k * 0.081, f = farben[(i * 5 + k * 7 + (s > 0 ? 3 : 0)) % farben.length], hell = f === '#f7f3e6' || f === GOLD; m.quader(x, y, z + 0.004, 0.051, 0.064, 0.01, f).quader(x, y + 0.038, z + 0.0095, 0.034, 0.007, 0.001, hell ? '#5a4a30' : '#f1ead8').quader(x, y + 0.02, z + 0.0095, 0.024, 0.005, 0.001, hell ? '#8a7850' : '#c9c4b8'); }
  });
  // Ein gelber Briefkasten, der überquillt
  const bx = 0.2, bz = 0.16;
  m.bei(bx, h(bx, bz), bz, SEITLICH - 0.1, () => {
    m.quader(0, -0.05, 0, 0.022, 0.2, 0.022, STAHL).quader(0, 0.14, 0, 0.12, 0.13, 0.075, '#f2c21f').quader(0, 0.27, 0, 0.13, 0.016, 0.085, '#ffd94a').quader(0, 0.225, 0.039, 0.09, 0.014, 0.004, TINTE);
    for (const [x, w] of [[-0.028, 0.3], [0.004, -0.15], [0.033, 0.2]] as const) m.schief(x, 0.215, 0.045, 0.7, w, () => m.quader(0, 0, 0, 0.05, 0.05, 0.004, '#fdfaf0'));
  });
  for (let i = 0; i < 13; i++) { const x = bx - 0.1 + (i * 37 % 23) * 0.0115, u = bz + 0.075 + (i * 17 % 13) * 0.011; m.bei(x, h(x, u) + 0.004 + i % 4 * 0.006, u, i * 1.3, () => m.quader(0, 0, 0, 0.055, 0.005, 0.036, i % 5 ? '#fdfaf0' : '#e8d7b0').quader(0.017, 0.005, -0.008, 0.01, 0.001, 0.012, ROT)); }
  figur(m, h, -0.2, 0.24, 2.6, '#2f4a78', () => m.quader(0, 0.14, 0.1, 0.06, 0.04, 0.05, '#fdfaf0').quader(0.075, 0.09, 0, 0.04, 0.08, 0.09, '#8a5a30'), '#24365a', 0.8);
  return m;
}

/** Haus der Krümelkommission: ein kleines, sehr ernstes Amt mit einer gerecht geteilten Torte im Giebel und einer Kaffeekanne als Schornstein */
export function kruemelhaus(h: Hang): Modell {
  const m = new Modell(), wand = '#f0e4c8', y = h(0, -0.05);
  m.bei(0, y, -0.05, SEITLICH - 0.22, () => {
    m.quader(0, -0.18, -0.02, 0.74, 0.21, 0.5, STEIN, STEIN_HELL).quader(0, -0.1, 0.27, 0.36, 0.11, 0.09, STEIN, STEIN_HELL);
    m.quader(0, 0.03, -0.06, 0.64, 0.25, 0.32, wand).fenster(0, 0.1, -0.25, 0.25, 2, 0.1, 0.07, 0.11, GLAS, '#fffaf0').fenster(1, 0.32, -0.06, 0.16, 3, 0.1, 0.05, 0.11, GLAS, '#fffaf0').fenster(3, 0.32, -0.16, 0.06, 3, 0.1, 0.05, 0.11, GLAS, '#fffaf0');
    m.quader(0, 0.03, 0.102, 0.1, 0.19, 0.012, '#6a4228').quader(0, 0.03, 0.109, 0.005, 0.18, 0.004, '#3e2616');
    for (const x of [-0.27, -0.09, 0.09, 0.27]) m.rohr(x, 0.03, 0.17, 0.027, 0.022, 0.24, '#fbf6e8', 10, '').quader(x, 0.262, 0.17, 0.06, 0.016, 0.06, '#fbf6e8').quader(x, 0.03, 0.17, 0.064, 0.014, 0.064, '#fbf6e8');
    m.quader(0, 0.278, 0.02, 0.7, 0.03, 0.42, STEIN_HELL);
    m.bei(0, 0, 0.02, Math.PI / 2, () => m.satteldach(0, 0.308, 0, 0.4, 0.18, 0.68, '#7a3f30', wand, 0.02));
    // Die Torte im Giebel, acht genau gleiche Stücke
    scheibe(m, 0, 0.385, 0.226, 0.071, () => '#fffaf0', 24);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.07, b = (i + 1) / 8 * Math.PI * 2 - 0.07, r = 0.063, z = 0.23, c = (a + b) / 2, o: P = [Math.sin(c) * 0.008, 0.385 + Math.cos(c) * 0.008, z]; m.dreieck(o, [Math.sin(b) * r, 0.385 + Math.cos(b) * r, z], [Math.sin(a) * r, 0.385 + Math.cos(a) * r, z], i % 2 ? '#c96f4a' : '#e2a04e'); }
    // Kaffeekanne auf dem First
    m.bei(0.2, 0.385, -0.05, -0.2, () => {
      m.rohr(0, 0, 0, 0.066, 0.046, 0.14, '#3f78b8', 12).rohr(0, 0.045, 0, 0.0625, 0.057, 0.02, '#f7f3e6', 12, '').rohr(0, 0.14, 0, 0.049, 0.02, 0.022, '#5b92cc', 12).klumpen(0, 0.158, 0, 0.012, 0.022, TINTE, 6);
      m.balken([0.05, 0.05, 0], [0.105, 0.135, 0], 0.022, '#3f78b8').balken([-0.052, 0.115, 0], [-0.1, 0.1, 0], 0.014, TINTE).balken([-0.1, 0.105, 0], [-0.09, 0.03, 0], 0.014, TINTE).balken([-0.09, 0.034, 0], [-0.06, 0.03, 0], 0.014, TINTE);
      dampf(m, 0.118, 0.15, 0, 1.1);
    });
  });
  // Zwei Mann in gleichen Schichten
  for (const s of [-1, 1]) figur(m, h, s * 0.24 + 0.05, 0.34, SEITLICH - 0.22, '#7a6a4a', () => m.rohr(0, 0.165, 0.105, 0.02, 0.026, 0.036, '#fdfaf0', 8, '#4a2d1a'), '#3a3a30', 0.72);
  return m;
}

/** Dackel, sitzt und schaut nach +x */
function dackel(m: Modell, x: number, y: number, z: number, winkel: number): void {
  m.bei(x, y, z, winkel, () => {
    const braun = '#8a4f2a', dunkel = '#5c3218';
    schlauch(m, [[-0.1, 0.045, 0, 0.02], [-0.085, 0.048, 0, 0.034], [-0.02, 0.055, 0, 0.036], [0.05, 0.062, 0, 0.037], [0.08, 0.075, 0, 0.03]], (_, o) => o > 0.4 ? '#9d5f35' : braun, 8);
    for (const [a, b] of [[-0.075, 0.022], [-0.075, -0.022], [0.055, 0.022], [0.055, -0.022]] as const) m.quader(a, 0, b, 0.02, 0.04, 0.016, dunkel);
    m.klumpen(0.098, 0.082, 0, 0.032, 0.056, braun, 7).quader(0.135, 0.09, 0, 0.056, 0.024, 0.026, braun).quader(0.165, 0.099, 0, 0.012, 0.012, 0.016, TINTE).balken([-0.1, 0.05, 0], [-0.155, 0.095, 0], 0.011, dunkel);
    for (const s of [-1, 1]) m.quader(0.09, 0.066, s * 0.033, 0.03, 0.056, 0.008, dunkel).quader(0.12, 0.114, s * 0.016, 0.009, 0.009, 0.006, TINTE);
  });
}
/** Denkmal für einen Mann, den es nie gab: Sockel, Hut, sonst nichts. Davor steht die Suppe. */
export function hutdenkmal(h: Hang): Modell {
  const m = new Modell(), hut = '#4c6b3c';
  m.bei(-0.03, h(0, -0.06), -0.06, SEITLICH - 0.25, () => {
    const o = sockelbau(m, 0.2);
    m.schief(0, o + 0.004, 0, 0.1, -0.05, () => {
      m.rohr(0, 0, 0, 0.15, 0.168, 0.02, ton(hut, -0.12), 18, hut).rohr(0, 0.02, 0, 0.1, 0.103, 0.035, '#7a4a28', 16, '').rohr(0, 0.055, 0, 0.1, 0.08, 0.065, hut, 16, ton(hut, -0.1)).rohr(0, 0.112, 0, 0.055, 0.05, 0.009, ton(hut, -0.3), 12);
      // Gamsbart
      m.quader(-0.092, 0.03, 0.05, 0.026, 0.03, 0.026, GOLD);
      for (const [a, b] of [[-0.03, 0], [0, 0.012], [0.03, 0], [-0.015, -0.014], [0.015, -0.014]] as const) m.balken([-0.092, 0.05, 0.05], [-0.105 + a, 0.2, 0.045 + b], 0.017, '#6e5236').quader(-0.105 + a, 0.196, 0.045 + b, 0.02, 0.016, 0.02, '#efe6cf');
    });
    // Suppe auf der untersten Stufe
    m.rohr(0.06, 0.03, 0.2, 0.034, 0.062, 0.022, '#ffffff', 14, '#d9762a').rohr(0.06, 0.0505, 0.2, 0.05, 0.05, 0.002, '#e58a35', 12).balken([0.075, 0.056, 0.2], [0.15, 0.085, 0.215], 0.009, '#c9ced0');
    dampf(m, 0.05, 0.075, 0.2, 0.75);
  });
  dackel(m, -0.2, h(-0.2, 0.32), 0.33, 0.35);
  for (const [x, z, f] of [[0.33, 0.24, '#e08a3c'], [0.36, 0.17, GOLD], [0.29, 0.31, '#f4ecd8'], [-0.38, 0.05, ROT], [-0.4, 0.13, '#f4ecd8']] as const) blume(m, h, x, z, f);
  return m;
}

/** So hoch ist das Freiwillige Amt. Der Regierungssitz endet mit seinem Fahnenmast bei 1,36, ein Test vergleicht beide. */
export const AMTSHOEHE = 1.45;
/** Hohes, schmales Haus. Jedes Stockwerk hat jemand anders gespendet, und das nächste hängt schon am Haken. */
export function nachtamt(h: Hang): Modell {
  const m = new Modell(), n = 10, stock = 0.115, waende = ['#d9b98a', '#d9b98a', '#d9b98a', '#a8603f', '#ece2c9', '#8c9f7a', '#c98a52', '#ece2c9', '#7f97a8', '#d9a066'];
  m.bei(0, h(0, -0.04), -0.04, SEITLICH - 0.3, () => {
    m.quader(0, -0.18, 0, 0.42, 0.21, 0.38, STEIN, STEIN_HELL).quader(0, -0.1, 0.21, 0.14, 0.12, 0.08, STEIN, STEIN_HELL);
    for (let i = 0; i < n; i++) {
      const y = 0.03 + i * stock, w = 0.31 - (i > 2 ? 0.016 * (i % 3) : 0), t = 0.27 - (i > 2 ? 0.012 * ((i + 1) % 3) : 0), x = i > 2 ? Math.sin(i * 2.1) * 0.014 : 0, f = waende[i];
      m.quader(x, y, 0, w, stock, t, f).quader(x, y + stock - 0.012, 0, w + 0.024, 0.014, t + 0.024, ton(f, i % 2 ? 0.35 : -0.25));
      m.bei(x, 0, 0, 0, () => { for (let s = 0; s < 4; s++) { const tief = (s % 2 ? w : t) / 2, breit = (s % 2 ? t : w) / 2 - 0.05; if (!i && !s) continue; m.fenster(s, tief, -breit, breit, 3, y + 0.028, 0.044, 0.058, '#f0d58c', '#fbf5e4'); } });
    }
    // Tür mit Laterne, Akten bis auf die Treppe
    m.quader(0, 0.03, 0.137, 0.075, 0.1, 0.01, '#5a3a22').leuchtend(1, () => m.quader(0, 0.132, 0.145, 0.03, 0.014, 0.02, LICHT));
    for (const [x, k] of [[-0.12, 4], [0.12, 6], [0.165, 3]] as const) for (let i = 0; i < k; i++) m.bei(x, 0.03 + i * 0.015, 0.165, i * 0.5, () => m.quader(0, 0, 0, 0.045, 0.014, 0.034, i % 3 ? '#f4ecd8' : '#b98f5a'));
    // Auf dem Dach geht es weiter
    const o = 0.03 + n * stock;
    m.quader(0, o, 0, 0.33, 0.02, 0.29, '#6a6258');
    m.quader(-0.09, o + 0.02, -0.03, 0.02, 0.24, 0.02, GOLD).balken([-0.17, o + 0.235, -0.03], [0.15, o + 0.235, -0.03], 0.018, GOLD).balken([-0.09, o + 0.255, -0.03], [0.1, o + 0.24, -0.03], 0.007, TINTE).quader(-0.16, o + 0.19, -0.03, 0.05, 0.045, 0.04, BETON);
    m.balken([0.1, o + 0.23, -0.03], [0.1, o + 0.15, -0.03], 0.006, TINTE).quader(0.1, o + 0.06, -0.03, 0.13, 0.09, 0.12, '#c98a52').quader(0.1, o + 0.148, -0.03, 0.145, 0.012, 0.135, '#8a5a30').fenster(0, 0.03, 0.075, 0.125, 2, o + 0.085, 0.03, 0.045, '#f0d58c');
  });
  laterne(m, 0.3, 0.27, 0.26);
  figur(m, h, 0.2, 0.34, -2.7, '#5d6b8a', () => { for (let i = 0; i < 6; i++) m.quader(0, 0.17 + i * 0.016, 0.11, 0.085, 0.015, 0.06, i % 3 ? '#f7f1e0' : '#b98f5a'); }, '#6b4a3a');
  return m;
}

/** Tankstelle für Fußgänger. Auf dem Dach liegt, was es gibt, und die Säulen führen Käse und Schinken. */
export function brottankstelle(h: Hang): Modell {
  const m = new Modell(), rot = '#cf4230', y = h(0, 0);
  m.bei(0, y, -0.02, SEITLICH - 0.2, () => {
    m.quader(0, -0.2, 0, 0.88, 0.222, 0.66, '#a9a698', '#c6c2b4');
    // Kassenhaus
    m.quader(-0.1, 0.022, -0.2, 0.46, 0.22, 0.2, '#fbf6e8').quader(-0.1, 0.2, -0.2, 0.47, 0.03, 0.21, rot).quader(-0.1, 0.242, -0.2, 0.5, 0.014, 0.24, '#fbf6e8').fenster(0, -0.1, -0.27, 0.0, 4, 0.06, 0.062, 0.115, LICHT, '#c9ced0').quader(0.075, 0.03, -0.099, 0.07, 0.15, 0.006, '#4d6f7d');
    // Vordach auf einer Stütze
    m.rohr(0, 0.022, 0.1, 0.022, 0.03, 0.29, '#fbf6e8', 10, '').quader(0, 0.31, 0.05, 0.72, 0.03, 0.36, '#fbf6e8').quader(0, 0.318, 0.05, 0.735, 0.014, 0.375, rot);
    // Zwei Zapfsäulen
    for (const s of [-1, 1]) {
      const x = s * 0.2, z = 0.2;
      m.quader(x, 0.022, z, 0.12, 0.022, 0.1, BETON).quader(x, 0.044, z, 0.078, 0.15, 0.056, s < 0 ? '#f0b72c' : '#e58a86').quader(x, 0.13, z + 0.029, 0.054, 0.045, 0.004, '#fbf6e8').quader(x, 0.15, z + 0.032, 0.03, 0.004, 0.002, TINTE);
      m.balken([x + 0.042, 0.15, z], [x + 0.07, 0.09, z + 0.02], 0.009, TINTE).balken([x + 0.07, 0.092, z + 0.02], [x + 0.047, 0.07, z + 0.02], 0.009, TINTE);
      if (s < 0) kaese(m, x, 0.194, z, 1); else schinken(m, x, 0.194, z);
    }
    // Die große Stulle auf dem Dach
    m.schief(0, 0.36, 0.06, 0.34, 0, () => m.mal(1.12, () => {
      const kruste = '#a9682f', krume = '#f3dcaa';
      m.quader(0, 0, 0, 0.36, 0.045, 0.25, kruste, krume).quader(0.005, 0.045, 0.006, 0.385, 0.012, 0.272, '#7fb04a').quader(-0.004, 0.057, 0.01, 0.37, 0.016, 0.26, '#e8918c').quader(0.006, 0.073, 0.004, 0.378, 0.018, 0.268, '#f6c83c').quader(0, 0.091, -0.006, 0.355, 0.045, 0.24, kruste, krume);
      for (const [x, z] of [[-0.1, 0.03], [0.04, -0.05], [0.12, 0.05], [-0.03, 0.07], [-0.13, -0.06]] as const) m.quader(x, 0.136, z, 0.02, 0.0015, 0.013, '#dcbc82');
      for (const s of [-0.15, 0.02, 0.16]) m.dreieck([s - 0.03, 0.078, 0.139], [s + 0.03, 0.078, 0.139], [s, 0.03, 0.142], '#f6c83c');
    }));
  });
  figur(m, h, -0.36, 0.37, 1.9, '#4d6f94', () => m.schief(0, 0.19, 0.11, -0.35, 0, () => steuer(m)));
  return m;
}
/** Käseecke mit Löchern */
function kaese(m: Modell, x: number, y: number, z: number, g: number): void {
  m.bei(x, y, z, 0, () => m.mal(g, () => {
    const a: P = [-0.055, 0, 0.034], b: P = [0.06, 0, 0.02], c: P = [-0.045, 0, -0.045], o = (p: P): P => [p[0], 0.06, p[2]];
    m.flaeche(a, b, o(b), o(a), '#f6c83c').flaeche(b, c, o(c), o(b), '#f6c83c').flaeche(c, a, o(a), o(c), '#e0a52a').dreieck(o(a), o(b), o(c), '#ffe07a');
    for (const [u, v, r] of [[-0.03, 0.018, 0.009], [0.005, 0.036, 0.011], [0.025, 0.012, 0.007]] as const) m.quader(u, v, 0.0275 - u * 0.12 + 0.001, r * 1.6, r * 1.6, 0.004, '#c98a1f');
  }));
}
/** Schinken am Knochen */
function schinken(m: Modell, x: number, y: number, z: number): void {
  m.bei(x, y, z, 0.2, () => {
    schlauch(m, [[-0.06, 0.036, 0, 0.012], [-0.045, 0.036, 0, 0.032], [-0.012, 0.038, 0, 0.038], [0.022, 0.036, 0, 0.026], [0.04, 0.036, 0, 0.012]], (i, o) => i < 1 ? '#f6d9cf' : o > 0.5 ? '#d9736a' : '#c65a50', 9);
    m.balken([0.036, 0.036, 0], [0.074, 0.038, 0], 0.012, '#fbf6e8').klumpen(0.078, 0.036, 0.006, 0.01, 0.018, '#fbf6e8', 5).klumpen(0.078, 0.024, -0.006, 0.01, 0.018, '#fbf6e8', 5);
  });
}

/** Woanders: Das Schild sagt vorn schon, dass man wieder draußen ist. Das Tor ist zu, und davor steht das Gepäck. */
export function woandersschild(h: Hang): Modell {
  const m = new Modell();
  // Hof mit Zaun und Tor
  m.bei(0.1, h(0.1, -0.2), -0.2, SEITLICH - 0.35, () => {
    m.quader(0, -0.15, 0, 0.36, 0.33, 0.22, '#f1e6cc').satteldach(0, 0.18, 0, 0.36, 0.15, 0.22, '#a8503a', '#f1e6cc', 0.03).fenster(0, 0.11, -0.11, 0.11, 2, 0.07, 0.05, 0.06, GLAS, '#5f8a4e').quader(0, 0, 0.112, 0.055, 0.115, 0.008, '#4f7a44').quader(0.1, 0.24, -0.03, 0.04, 0.12, 0.04, '#9c5a40');
    for (const x of [-0.17, -0.055, 0.06, 0.17]) m.balken([x, 0, 0.113], [x, 0.18, 0.113], 0.012, '#7a5230');
  });
  m.bei(0, h(0, 0.05) - 0.02, 0, 0, () => { zaun(m, -0.44, 0.06, 0.02, 0.06, 9, '#e9dfc8', 0.12); zaun(m, 0.24, 0.06, 0.46, 0.06, 5, '#e9dfc8', 0.12); for (const x of [0.03, 0.23]) m.quader(x, 0, 0.06, 0.028, 0.19, 0.028, HOLZ_DUNKEL); });
  m.bei(0.13, h(0.13, 0.06), 0.06, 0, () => { m.quader(0, 0.03, 0, 0.17, 0.015, 0.014, HOLZ).quader(0, 0.12, 0, 0.17, 0.015, 0.014, HOLZ).balken([-0.08, 0.035, 0], [0.08, 0.13, 0], 0.014, HOLZ).quader(0, 0.06, 0.016, 0.044, 0.044, 0.02, GOLD).balken([-0.013, 0.1, 0.016], [0.013, 0.1, 0.016], 0.008, STAHL).balken([-0.013, 0.1, 0.016], [-0.012, 0.125, 0.016], 0.008, STAHL).balken([0.013, 0.1, 0.016], [0.012, 0.125, 0.016], 0.008, STAHL); });
  // Ortsausgang: gelb mit rotem Strich
  m.bei(-0.2, h(-0.2, 0.22), 0.22, SEITLICH - 0.1, () => {
    for (const s of [-1, 1]) m.rohr(s * 0.15, -0.05, -0.012, 0.012, 0.012, 0.47, '#8b897f', 6);
    m.quader(0, 0.2, 0, 0.42, 0.22, 0.016, TINTE, '#77756c').quader(0, 0.212, 0.005, 0.394, 0.196, 0.016, '#ffd83e');
    m.flaeche([-0.19, 0.216, 0.0145], [-0.145, 0.216, 0.0145], [0.19, 0.404, 0.0145], [0.145, 0.404, 0.0145], '#d3281c');
    // Darunter hängt die Partnergemeinde
    m.quader(0, 0.11, 0, 0.3, 0.075, 0.012, '#2f7a4d').quader(0, 0.117, 0.0025, 0.282, 0.061, 0.011, '#f7f3e6').quader(-0.07, 0.143, 0.009, 0.1, 0.009, 0.001, '#2f7a4d').quader(0.085, 0.143, 0.009, 0.05, 0.009, 0.001, '#2f7a4d');
    beidseitig(m, [-0.006, 0.131, 0.0095], [0.018, 0.131, 0.0095], [0.006, 0.163, 0.0095], '#d3281c', '#d3281c');
  });
  // Alle wollen hin
  for (const [x, z, w, b, k, f] of [[0.12, 0.2, 0.3, 0.1, 0.07, '#8a4f2a'], [0.23, 0.24, -0.4, 0.085, 0.085, '#3f6a8a'], [0.115, 0.19, 0.1, 0.07, 0.05, '#b98a3c']] as const) m.bei(x, h(x, z) + (f === '#b98a3c' ? 0.07 : 0), z, w, () => m.quader(0, 0, 0, b, k, 0.036, f).quader(0, k, 0, 0.03, 0.01, 0.01, TINTE).quader(-b * 0.3, 0, 0.0185, 0.007, k, 0.002, ton(f, -0.4)).quader(b * 0.3, 0, 0.0185, 0.007, k, 0.002, ton(f, -0.4)));
  figur(m, h, 0.33, 0.33, -2.75, '#9c4538'); figur(m, h, 0.24, 0.39, -2.9, '#5d6b4a', undefined, '#7a5a3a', 0.7);
  return m;
}

/* ---------- Fundstücke ---------- */

/** Litfaßsäule mit bunten Plakaten, davor jemand, der sie liest */
export function litfass(h: Hang): Modell {
  const m = new Modell(), R = 0.138;
  m.bei(-0.03, h(0, -0.03), -0.03, 0, () => {
    m.rohr(0, -0.1, 0, 0.175, 0.175, 0.13, STEIN, 18, STEIN_HELL).rohr(0, 0.03, 0, 0.155, 0.145, 0.03, '#6b6a60', 18).rohr(0, 0.06, 0, R, R, 0.42, '#e4d6b4', 24, '');
    /** Papier auf der Rundung: von Winkel a bis b, von u bis o. Die Mitte liegt dort, wo die Kamera steht. */
    const papier = (a: number, b: number, u: number, o: number, hex: string, vor = 0.002): void => { const n = Math.max(1, Math.ceil((b - a) / 0.26)), p = (w: number, y: number): P => [Math.sin(w) * (R + vor) , y, Math.cos(w) * (R + vor)]; for (let i = 0; i < n; i++) { const c = a + (b - a) * i / n, d = a + (b - a) * (i + 1) / n; m.flaeche(p(c, u), p(d, u), p(d, o), p(c, o), hex); } };
    // Wurst auf Rot
    papier(-0.62, 0.22, 0.27, 0.465, '#b8301f'); papier(-0.52, 0.12, 0.335, 0.4, '#e9a15c', 0.005); papier(-0.46, 0.06, 0.375, 0.39, '#f6c48a', 0.007); for (const w of [-0.4, -0.2, 0]) papier(w - 0.02, w + 0.02, 0.34, 0.375, '#9c5526', 0.007); papier(-0.45, 0.05, 0.29, 0.305, '#f7e6c0', 0.005); papier(-0.55, 0.15, 0.43, 0.45, '#f7e6c0', 0.005);
    // Auto auf Gelb
    papier(0.27, 1.0, 0.24, 0.42, '#f0c22e'); papier(0.36, 0.91, 0.3, 0.335, '#25384a', 0.005); papier(0.48, 0.78, 0.335, 0.365, '#25384a', 0.005); for (const w of [0.47, 0.8]) papier(w - 0.05, w + 0.05, 0.282, 0.302, '#1a1a1a', 0.007); papier(0.36, 0.91, 0.262, 0.27, '#a3372a', 0.005);
    // Mond auf Blau
    papier(-1.3, -0.68, 0.22, 0.44, '#254b7c'); papier(-1.12, -0.84, 0.34, 0.41, '#f7e9b0', 0.005); papier(-1.2, -0.78, 0.25, 0.275, '#f7f3e6', 0.005);
    // Unten: Kleider, Seife, etwas Abgerissenes
    papier(-0.66, -0.08, 0.075, 0.255, '#f6efdc'); papier(-0.46, -0.28, 0.11, 0.19, '#c94f7c', 0.005); papier(-0.42, -0.32, 0.19, 0.225, '#e6b58c', 0.005); papier(-0.52, -0.22, 0.088, 0.12, '#c94f7c', 0.005);
    papier(-0.02, 0.56, 0.08, 0.215, '#3f8f6b'); papier(0.1, 0.44, 0.115, 0.165, '#fdfaf0', 0.005); papier(0.17, 0.37, 0.175, 0.19, '#fdfaf0', 0.005);
    papier(0.6, 1.25, 0.09, 0.225, '#e8d9b0'); for (const y of [0.11, 0.135, 0.16, 0.185]) papier(0.68, 1.12, y, y + 0.009, '#5a4a38', 0.005); papier(-1.35, -0.72, 0.08, 0.2, '#d9762a'); papier(1.06, 1.7, 0.25, 0.44, '#8a5a9c');
    m.bei(0, 0, 0, 0.62, () => m.flaeche([-0.03, 0.205, R + 0.002], [0.03, 0.22, R + 0.002], [0.03, 0.17, R + 0.034], [-0.02, 0.168, R + 0.03], '#fdfaf0'));
    // Haube
    m.rohr(0, 0.475, 0, 0.165, 0.17, 0.028, ton(KUPFER, -0.25), 20).rohr(0, 0.503, 0, 0.16, 0.115, 0.045, KUPFER, 20, '').rohr(0, 0.548, 0, 0.115, 0.03, 0.045, ton(KUPFER, 0.12), 20).rohr(0, 0.59, 0, 0.012, 0.012, 0.03, GOLD, 6).klumpen(0, 0.61, 0, 0.022, 0.04, GOLD, 8);
  });
  figur(m, h, 0.2, 0.27, -2.55, '#7a4a3a', () => m.quader(0.07, 0.07, 0, 0.012, 0.09, 0.07, '#4f7a44'));
  return m;
}

/** Alte Bronze ist grün, in den Falten bleibt sie braun. */
const BRONZE = '#6d9585', PATINA = '#4c6f63';
/** Du, in Bronze, mit Arm nach vorn. Die Tauben haben sich schon eingerichtet. */
export function denkmal(h: Hang): Modell {
  const m = new Modell();
  m.bei(0, h(0, -0.02), -0.02, SEITLICH - 0.3, () => {
    const o = sockelbau(m);
    m.quader(0, o, 0, 0.17, 0.02, 0.15, PATINA);
    m.bei(0, o + 0.02, 0, 0.12, () => {
      for (const s of [-1, 1]) m.quader(s * 0.032, 0, s * 0.016, 0.042, 0.1, 0.05, ton(BRONZE, -0.15)).quader(s * 0.032, 0, s * 0.016 + 0.02, 0.044, 0.024, 0.07, PATINA);
      // Mantel, der im Wind der Geschichte weht
      m.rohr(0, 0.07, 0, 0.088, 0.064, 0.13, BRONZE, 10, '').rohr(0, 0.2, 0, 0.066, 0.072, 0.07, ton(BRONZE, 0.1), 10).quader(0, 0.09, 0.075, 0.012, 0.17, 0.008, PATINA).quader(-0.03, 0.225, 0.066, 0.036, 0.012, 0.01, ton(BRONZE, 0.3));
      m.balken([0.065, 0.25, 0.01], [0.17, 0.29, 0.09], 0.036, ton(BRONZE, 0.12)).balken([0.17, 0.29, 0.09], [0.215, 0.305, 0.125], 0.018, ton(BRONZE, 0.3));
      m.balken([-0.066, 0.25, 0], [-0.1, 0.17, 0.02], 0.036, BRONZE).balken([-0.1, 0.17, 0.02], [-0.045, 0.165, 0.07], 0.03, BRONZE).quader(-0.045, 0.12, 0.085, 0.05, 0.065, 0.014, PATINA);
      m.quader(0, 0.268, 0, 0.034, 0.025, 0.034, BRONZE).klumpen(0, 0.28, 0, 0.044, 0.09, ton(BRONZE, 0.15), 9).quader(0, 0.318, 0.044, 0.014, 0.02, 0.012, ton(BRONZE, 0.3));
      m.rohr(0, 0.355, 0, 0.066, 0.066, 0.01, PATINA, 12).rohr(0, 0.365, 0, 0.044, 0.04, 0.045, ton(PATINA, -0.12), 12);
      taube(m, 0.0, 0.41, 0, 0.5, true); taube(m, 0.135, 0.296, 0.063, 1.3); taube(m, 0.198, 0.312, 0.112, -0.7);
      for (const [x, y, z, l] of [[-0.02, 0.365, 0.0425, 0.03], [0.05, 0.225, 0.052, 0.045]] as const) m.quader(x, y, z, 0.012, l, 0.004, '#fbfaf2');
    });
    taube(m, -0.11, o, 0.1, 2.2); taube(m, 0.17, 0.03, 0.2, -1.2, true); taube(m, 0.1, 0.03, 0.215, 1.9);
  });
  for (const x of [-0.38, 0.36]) for (const z of [0.05, 0.13, 0.21]) blume(m, h, x, z, z === 0.13 ? GOLD : ROT);
  return m;
}

/** Bronzekopf für die Reserve, die Unterkante bei 0. `wer` 0 trägt Schnurrbart, 1 Brille und Dutt */
function kopf(m: Modell, x: number, y: number, z: number, winkel: number, wer: 0 | 1): void {
  m.bei(x, y, z, winkel, () => {
    m.quader(0, 0, 0, 0.075, 0.03, 0.06, PATINA).quader(0, 0.028, 0, 0.032, 0.025, 0.032, BRONZE).klumpen(0, 0.045, 0, 0.044, 0.095, ton(BRONZE, 0.18), 10).quader(0, 0.083, 0.044, 0.013, 0.02, 0.014, ton(BRONZE, 0.35));
    if (wer) { m.klumpen(0, 0.125, -0.02, 0.026, 0.045, ton(BRONZE, -0.3), 7).quader(0, 0.098, 0.042, 0.075, 0.005, 0.005, TINTE); for (const s of [-1, 1]) m.quader(s * 0.019, 0.088, 0.043, 0.024, 0.02, 0.004, TINTE).quader(s * 0.019, 0.092, 0.0455, 0.016, 0.012, 0.002, '#d9c79a'); }
    else m.quader(0, 0.072, 0.046, 0.05, 0.012, 0.01, ton(BRONZE, -0.45)).quader(0, 0.125, -0.002, 0.07, 0.014, 0.07, ton(BRONZE, -0.4));
  });
}
/** Der Sockel vor der Wahl: abgesperrt, bezahlt und leer. Zwei Köpfe liegen bereit, und eine Taube wartet schon. */
export function sockel(h: Hang): Modell {
  const m = new Modell();
  m.bei(-0.05, h(0, -0.06), -0.06, SEITLICH - 0.3, () => { const o = sockelbau(m); taube(m, 0.02, o, 0.02, 0.7, true); m.rohr(-0.05, o, -0.03, 0.007, 0.007, 0.05, STAHL, 6); });
  // Goldene Pfosten mit roter Kordel
  const p = ([[-0.42, -0.02], [-0.4, 0.3], [0.02, 0.36]] as const).map(([x, z]): P => { const y = h(x, z); m.rohr(x, y, z, 0.026, 0.02, 0.012, GOLD, 9).rohr(x, y, z, 0.009, 0.009, 0.17, GOLD, 7).klumpen(x, y + 0.165, z, 0.016, 0.03, '#ffd978', 7); return [x, y + 0.155, z]; });
  p.slice(1).forEach((b, i) => { const a = p[i], n = 6, q = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.05, a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < n; k++) m.balken(q(k / n), q((k + 1) / n), 0.014, ROT); });
  // Kiste mit den beiden Köpfen
  const x = 0.33, z = 0.17;
  m.bei(x, h(x, z), z, SEITLICH - 0.1, () => { m.quader(0, -0.03, 0, 0.23, 0.09, 0.13, '#b98f5a', '#d2ab74').quader(0, 0.012, 0.066, 0.232, 0.008, 0.003, HOLZ_DUNKEL).quader(0, 0.06, 0, 0.21, 0.01, 0.11, '#e6cf94'); kopf(m, -0.055, 0.066, 0, 0.15, 0); kopf(m, 0.056, 0.066, 0.004, -0.2, 1); });
  return m;
}

/** Kuh mit Schlips und Aktentasche. Ein Beamter hat ihren Namen auf der Liste. */
export function kuhtermin(h: Hang): Modell {
  const m = new Modell(), weiss = '#f6f1e6', fleckig = '#3a2f28', rosa = '#e8b3a2';
  // Roter Läufer
  for (let i = 0; i < 6; i++) { const a = -0.3 + i * 0.12, b = a + 0.12, w = 0.1, q = (x: number, z: number): P => [x, h(x, z) + 0.016, z]; m.flaeche(q(a, 0.12 + w), q(b, 0.12 + w), q(b, 0.12 - w), q(a, 0.12 - w), '#b8322a').flaeche(q(a, 0.12 + w), q(b, 0.12 + w), [b, h(b, 0.12 + w) + 0.018, 0.12 + w - 0.016], [a, h(a, 0.12 + w) + 0.018, 0.12 + w - 0.016], GOLD); }
  m.bei(-0.07, h(-0.05, 0.1) + 0.015, 0.1, SEITLICH - 0.25, () => {
    for (const [x, z] of [[-0.15, 0.05], [-0.165, -0.05], [0.1, 0.05], [0.085, -0.05]] as const) m.quader(x, 0, z, 0.036, 0.15, 0.036, weiss).quader(x, 0, z, 0.042, 0.03, 0.042, '#4a3a2e');
    const farbe = (i: number, o: number, k: number): string => (i === 1 || i === 2) && k > 1 && k < 6 || i === 4 && (k < 3 || k > 8) || i === 3 && k > 7 ? fleckig : o < -0.75 ? '#e6dccb' : weiss;
    schlauch(m, [[-0.225, 0.215, 0, 0.055], [-0.19, 0.215, 0, 0.088], [-0.1, 0.21, 0, 0.1], [0.0, 0.212, 0, 0.1], [0.09, 0.22, 0, 0.092], [0.14, 0.235, 0, 0.06]], farbe, 11);
    schlauch(m, [[0.1, 0.24, 0, 0.062], [0.16, 0.285, 0, 0.05], [0.2, 0.325, 0, 0.046]], () => weiss, 9);
    m.klumpen(-0.1, 0.085, 0, 0.045, 0.05, rosa, 8).balken([-0.225, 0.26, 0], [-0.262, 0.12, 0.01], 0.013, weiss).klumpen(-0.264, 0.07, 0.01, 0.018, 0.06, fleckig, 6);
    // Kopf, zur Kamera gedreht
    m.bei(0.205, 0.33, 0, 0.75, () => {
      m.quader(0, -0.03, 0.02, 0.082, 0.09, 0.09, weiss).quader(0.0, -0.036, 0.085, 0.07, 0.066, 0.06, weiss).quader(0, -0.042, 0.122, 0.078, 0.052, 0.034, rosa).quader(-0.026, 0.0, 0.05, 0.031, 0.062, 0.034, fleckig);
      for (const s of [-1, 1]) m.quader(s * 0.018, -0.02, 0.1395, 0.011, 0.013, 0.003, '#9c5f52').quader(s * 0.032, 0.026, 0.066, 0.014, 0.018, 0.004, TINTE).balken([s * 0.036, 0.05, 0.01], [s * 0.066, 0.068, 0.01], 0.015, '#efe6cf').balken([s * 0.066, 0.066, 0.01], [s * 0.07, 0.1, 0.014], 0.011, '#cfc4a4').quader(s * 0.07, 0.02, 0.0, 0.05, 0.022, 0.018, s < 0 ? fleckig : weiss);
      // Aktentasche im Maul
      m.balken([-0.024, -0.036, 0.142], [0.024, -0.036, 0.142], 0.009, '#4a2a16').balken([-0.024, -0.036, 0.142], [-0.03, -0.062, 0.142], 0.007, '#4a2a16').balken([0.024, -0.036, 0.142], [0.03, -0.062, 0.142], 0.007, '#4a2a16').quader(0, -0.155, 0.142, 0.125, 0.093, 0.034, '#8a4f2a').quader(0, -0.1, 0.16, 0.128, 0.04, 0.004, '#6e3c1e').quader(0, -0.103, 0.1625, 0.018, 0.018, 0.004, GOLD);
    });
    // Schlips
    m.quader(0.168, 0.205, 0.058, 0.03, 0.026, 0.014, '#2f5d94').balken([0.168, 0.215, 0.062], [0.17, 0.115, 0.078], 0.026, '#2f6fb8').balken([0.168, 0.19, 0.067], [0.169, 0.17, 0.07], 0.0275, GOLD);
  });
  figur(m, h, 0.37, 0.22, -1.35, '#3b4048', () => m.schief(0, 0.17, 0.1, -0.5, 0, () => m.quader(0, 0, 0, 0.075, 0.095, 0.008, '#a9743c').quader(0, 0.008, -0.006, 0.06, 0.075, 0.004, '#fdfaf0')), '#24282b', 0.84);
  return m;
}

/** Wegweiser, dessen Pfeil umkehrt und auf den eigenen Pfosten zeigt. Rundherum ein ausgetretener Kreis und Blumen. */
export function wegweiser(h: Hang): Modell {
  const m = new Modell();
  ring(m, h, 0.3, 0.41, 0.014, i => i % 3 ? '#b59b68' : '#aa9060');
  m.bei(-0.04, h(-0.04, 0), 0, SEITLICH - 0.12, () => {
    m.quader(0, -0.05, 0, 0.034, 0.57, 0.034, '#f4ecd8').quader(0, 0.52, 0, 0.044, 0.016, 0.044, '#a3372a');
    for (const y of [0.05, 0.15]) m.quader(0, y, 0, 0.036, 0.04, 0.036, '#a3372a');
    // Der Pfeil als Band in der Ebene x und y: erst weg vom Pfosten, dann im Bogen zurück
    const band = (b: number, z: number, hex: string, seite: string | null, spitze: number, dick: number): void => {
      const mx = 0.19, my = 0.36, r = 0.083, weg: [number, number, number, number][] = [[0.0, my - r, 0, -1], [0.1, my - r, 0, -1]];
      for (let i = 0; i <= 10; i++) { const w = i / 10 * Math.PI; weg.push([mx + Math.sin(w) * r, my - Math.cos(w) * r, Math.sin(w), -Math.cos(w)]); }
      weg.push([0.112, my + r, 0, 1]);
      const p = ([x, y, nx, ny]: [number, number, number, number], s: number, tief: number): P => [x + nx * b * s, y + ny * b * s, tief];
      for (let i = 0; i + 1 < weg.length; i++) { m.flaeche(p(weg[i], 1, z), p(weg[i + 1], 1, z), p(weg[i + 1], -1, z), p(weg[i], -1, z), hex); if (seite) { m.flaeche(p(weg[i + 1], 1, z - dick), p(weg[i], 1, z - dick), p(weg[i], -1, z - dick), p(weg[i + 1], -1, z - dick), seite); m.flaeche(p(weg[i], 1, z - dick), p(weg[i + 1], 1, z - dick), p(weg[i + 1], 1, z), p(weg[i], 1, z), seite); m.flaeche(p(weg[i + 1], -1, z - dick), p(weg[i], -1, z - dick), p(weg[i], -1, z), p(weg[i + 1], -1, z), seite); } }
      const s = spitze, y = my + r, x0 = 0.112 + (seite ? 0.008 : 0), xs = seite ? 0.012 : 0.03;
      m.dreieck([xs, y, z], [x0, y - s, z], [x0, y + s, z], hex);
      if (seite) { m.dreieck([x0, y - s, z - dick], [xs, y, z - dick], [x0, y + s, z - dick], seite); m.flaeche([xs, y, z], [x0, y + s, z], [x0, y + s, z - dick], [xs, y, z - dick], seite).flaeche([x0, y - s, z], [xs, y, z], [xs, y, z - dick], [x0, y - s, z - dick], seite); }
    };
    band(0.037, 0.036, TINTE, '#6a5a3a', 0.082, 0.018); band(0.027, 0.0375, '#ffd83e', null, 0.062, 0);
  });
  // Sträuße, dicht an dicht um den Pfosten
  const bunt = [ROT, GOLD, '#f7f3e6', '#c96fa8', '#e08a3c', '#7f6fc0'];
  for (let i = 0; i < 15; i++) { const w = i * 2.4, r = 0.075 + (i % 5) * 0.03; if (Math.abs(Math.sin(w) * r) + Math.abs(Math.cos(w) * r) > 0.05) for (const k of [-1, 0, 1]) blume(m, h, -0.04 + Math.sin(w) * r + k * 0.02, Math.cos(w) * r * 0.9 + 0.03 + (k ? 0 : 0.014), bunt[(i + (k ? 0 : 1)) % 6], 0.045 + (k ? 0 : 0.016)); }
  figur(m, h, 0.33, 0.13, 2.9, '#6f7a52', () => { for (const [a, f] of [[-0.02, ROT], [0.02, GOLD], [0, '#f7f3e6']] as const) m.balken([0, 0.15, 0.1], [a, 0.22, 0.11], 0.008, '#5f8a3e').klumpen(a, 0.21, 0.11, 0.022, 0.034, f, 6); });
  figur(m, h, -0.33, 0.18, 0.55, '#8f5c3a');
  return m;
}

/** Waschmaschine auf Wanderschaft, mit Bündel am Stock und dem Kabel hinter sich her */
export function waschmaschine(h: Hang): Modell {
  const m = new Modell(), weiss = '#f4f5f1', x = 0.06, z = 0.06;
  // Eckige Abdrücke und Schaum: Sie kommt von hinten links
  for (let i = 0; i < 4; i++) { const u = -0.4 + i * 0.105, v = -0.3 + i * 0.075, s = i % 2 ? 0.045 : -0.045; m.bei(u, h(u, v + s) + 0.012, v + s, 0.6, () => m.quader(0, 0, 0, 0.1, 0.004, 0.085, '#8a7350')); }
  for (const [u, v, r] of [[-0.3, -0.12, 0.022], [-0.24, -0.23, 0.028], [-0.14, -0.07, 0.03], [-0.17, 0.02, 0.02], [-0.36, -0.2, 0.016], [-0.1, 0.12, 0.026], [0.26, 0.23, 0.024], [0.3, 0.15, 0.018]] as const) m.klumpen(u, h(u, v), v, r, r * 1.7, '#ffffff', 7);
  m.bei(x, h(x, z), z, SEITLICH + 0.22, () => m.schief(0, 0.035, 0, 0.06, -0.13, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.quader(a * 0.105, -0.028, b * 0.09, 0.034, 0.03, 0.034, '#5d6468');
    m.quader(0, 0, 0, 0.27, 0.33, 0.24, weiss, '#ffffff').quader(0, 0.33, 0, 0.285, 0.018, 0.255, '#dfe4e2', '#fbfcfa').quader(0, 0.268, 0.121, 0.25, 0.05, 0.004, '#a9cbd4');
    // Bullauge mit Hemd im Schaum
    scheibe(m, 0, 0.14, 0.1225, 0.1, () => '#8f9a9c', 24); scheibe(m, 0, 0.14, 0.127, 0.085, () => '#d5dcdc', 24); scheibe(m, 0, 0.14, 0.1285, 0.074, i => i < 7 || i > 16 ? '#5f9fc0' : '#a9d4e4', 24);
    m.bei(0, 0.14, 0.13, 0, () => m.klumpen(-0.024, -0.05, 0, 0.026, 0.044, '#ffffff', 7).klumpen(0.022, -0.056, 0, 0.022, 0.04, '#ffffff', 7)).quader(0.008, 0.13, 0.13, 0.04, 0.036, 0.004, ROT).quader(-0.028, 0.15, 0.13, 0.026, 0.03, 0.004, '#f0c22e').quader(0.108, 0.12, 0.13, 0.02, 0.05, 0.016, '#5d6468');
    // Knöpfe und Lampe
    for (const a of [-0.085, -0.04]) m.schief(a, 0.293, 0.123, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.017, 0.015, 0.014, '#2b3a44', 10)); m.leuchtend(2, () => m.quader(0.085, 0.285, 0.125, 0.018, 0.016, 0.008, '#e0452f')); m.quader(0.03, 0.286, 0.124, 0.045, 0.014, 0.004, '#2b3a44');
    // Wanderstock mit Bündel, über die Schulter gelegt
    m.balken([0.13, 0.3, 0.09], [-0.2, 0.47, -0.08], 0.018, HOLZ).klumpen(-0.205, 0.33, -0.08, 0.07, 0.115, '#c23b28', 9).klumpen(-0.205, 0.43, -0.08, 0.028, 0.04, '#d9543c', 6);
    for (const [a, b, c] of [[-0.205, 0.37, -0.012], [-0.17, 0.35, -0.02], [-0.24, 0.35, -0.02], [-0.19, 0.395, -0.02], [-0.225, 0.395, -0.018]] as const) m.quader(a, b, c, 0.013, 0.013, 0.006, '#fdfaf0');
  }));
  // Kabel mit Stecker
  const kabel: P[] = ([[-0.04, 0.0], [-0.1, -0.03], [-0.16, 0.05], [-0.23, 0.1], [-0.28, 0.06], [-0.35, 0.1]] as const).map(([u, v], i) => [u, h(u, v) + (i ? 0.018 : 0.07), v]);
  kabel.slice(1).forEach((q, i) => m.balken(kabel[i], q, 0.012, TINTE)); m.bei(-0.375, kabel[5][1] - 0.012, 0.108, -0.3, () => m.quader(0, 0, 0, 0.04, 0.026, 0.03, TINTE).quader(-0.028, 0.008, -0.008, 0.02, 0.006, 0.005, '#d8dcd8').quader(-0.028, 0.008, 0.008, 0.02, 0.006, 0.005, '#d8dcd8'));
  return m;
}

/** Raststätte am Ende der Autobahn: Betonplatten, dann eine Schranke, dann Rüben. Alle Parkplätze sind besetzt. */
export function raststaette(h: Hang): Modell {
  const m = new Modell(), y = Math.max(h(0, 0), h(-0.3, 0.2)), bunt = ['#c23b28', '#3f6a8a', '#e6b93a', '#4f7a5a', '#e9e2d0', '#7a4a6a', '#2f3a44'];
  m.bei(0, y, 0, SEITLICH - 0.32, () => {
    m.quader(-0.1, -0.2, 0.02, 0.78, 0.214, 0.26, '#8f8b7e', '#a5a193');
    // Fahrbahn aus Platten, am Ende abgebrochen
    m.quader(-0.17, -0.2, 0.29, 0.62, 0.22, 0.24, '#a9a698', '#c9c5b6'); m.quader(0.155, -0.2, 0.33, 0.05, 0.216, 0.1, '#a9a698', '#bdb9aa');
    for (let i = 0; i < 5; i++) m.quader(-0.43 + i * 0.125, 0.0201, 0.29, 0.004, 0.001, 0.24, '#8f8b7e'); for (let i = 0; i < 6; i++) m.quader(-0.44 + i * 0.105, 0.0205, 0.29, 0.05, 0.001, 0.012, '#fbf6e8');
    // Schranke
    for (const s of [0.2, 0.38]) m.balken([0.185, 0.0, s], [0.185, 0.115, s], 0.016, HOLZ_DUNKEL); for (let i = 0; i < 6; i++) m.quader(0.185, 0.085, 0.175 + i * 0.046, 0.014, 0.036, 0.046, i % 2 ? '#fbf6e8' : ROT);
    // Haus mit rotem Dach, langer Fensterfront und Terrasse
    m.quader(-0.08, -0.2, -0.25, 0.6, 0.4, 0.2, '#f6eedb').satteldach(-0.08, 0.2, -0.25, 0.6, 0.12, 0.2, '#b04a33', '#f6eedb', 0.035).fenster(0, -0.15, -0.33, 0.1, 6, 0.06, 0.056, 0.09, LICHT, '#5d6a70').quader(0.165, 0.014, -0.148, 0.06, 0.14, 0.008, '#6a4228').quader(-0.3, 0.24, -0.25, 0.05, 0.13, 0.05, '#9c5a40');
    // Schild: Messer und Gabel über Kreuz
    m.rohr(0.33, -0.1, -0.12, 0.013, 0.011, 0.5, '#d8d2c0', 7);
    scheibe(m, 0.33, 0.44, -0.1, 0.105, () => '#f7f3e6', 22); scheibe(m, 0.33, 0.44, -0.097, 0.094, () => '#1f5fae', 22);
    m.schief(0.33, 0.44, -0.094, 0, 0.6, () => m.quader(0, -0.068, 0, 0.014, 0.08, 0.004, '#ffffff').quader(0, 0.012, 0, 0.034, 0.014, 0.004, '#ffffff').quader(-0.013, 0.022, 0, 0.007, 0.045, 0.004, '#ffffff').quader(0, 0.022, 0, 0.007, 0.045, 0.004, '#ffffff').quader(0.013, 0.022, 0, 0.007, 0.045, 0.004, '#ffffff'));
    m.schief(0.33, 0.44, -0.09, 0, -0.6, () => m.quader(0, -0.068, 0, 0.014, 0.06, 0.004, '#ffffff').quader(0.003, -0.008, 0, 0.022, 0.078, 0.004, '#ffffff'));
    // Parkplatz und Stau
    for (let i = 0; i < 6; i++) auto(m, -0.4 + i * 0.105, 0.03, (i % 3 - 1) * 0.05, bunt[i], 0.95);
    for (const [x, z, i] of [[-0.38, 0.235, 2], [-0.2, 0.235, 0], [-0.02, 0.235, 1], [0.08, 0.35, 4], [-0.1, 0.35, 3]] as const) auto(m, x, z, Math.PI / 2, bunt[i], 0.95);
  });
  // Rübenacker, wo die Straße weitergehen sollte
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = 0.26 + k * 0.058, z = 0.15 + i * 0.075; m.klumpen(x, h(x, z) - 0.006, z, 0.018, 0.03, '#d9cfc0', 6); for (const s of [-1, 0, 1]) m.balken([x, h(x, z) + 0.02, z], [x + s * 0.016, h(x, z) + 0.06, z + (s ? 0 : 0.008)], 0.011, s ? '#5f8a3e' : '#7da24a'); }
  return m;
}

/** Der erste Spatenstich: Spaten mit Schleife, Rednerpult und Teppich. Es fehlt nur, wer weitergräbt. */
export function spaten(h: Hang): Modell {
  const m = new Modell();
  for (let i = 0; i < 6; i++) { const a = -0.05 + i * 0.085, b = a + 0.085, q = (x: number, z: number): P => [x, h(x, z) + 0.014, z]; m.flaeche(q(a, 0.36), q(b, 0.36), q(b, 0.22), q(a, 0.22), '#b8322a'); }
  fleck(m, h, -0.12, 0.08, klecks(0.24, 0.2, 13, 2), 0.013, '#6e5233', '#5a4228');
  for (const [x, z, r] of [[-0.3, 0.02, 0.07], [-0.36, 0.1, 0.05], [-0.25, -0.05, 0.055]] as const) m.klumpen(x, h(x, z) - 0.02, z, r, r * 1.25, '#7d5f3d', 7);
  const x = -0.1, z = 0.08;
  m.bei(x, h(x, z) - 0.02, z, SEITLICH - 0.15, () => m.schief(0, 0, 0, -0.05, -0.12, () => {
    // Blatt, Stiel und Griff
    m.quader(0, 0.02, 0, 0.13, 0.15, 0.014, '#aeb9bd', '#d8dfe0').quader(0, 0.17, 0, 0.1, 0.018, 0.026, '#8b979b').quader(0, 0.165, 0, 0.03, 0.05, 0.03, '#8b979b').rohr(0, 0.2, 0, 0.014, 0.012, 0.3, '#c79a63', 8, '');
    m.balken([0, 0.49, 0], [-0.045, 0.53, 0], 0.016, '#c79a63').balken([0, 0.49, 0], [0.045, 0.53, 0], 0.016, '#c79a63').quader(0, 0.525, 0, 0.115, 0.022, 0.022, '#a3733f');
    // Die Schleife ist größer als nötig: zwei runde Schlaufen, zwei Bänder.
    for (const s of [-1, 1]) {
      const eck = (r: number, i: number): P => { const w = i / 8 * Math.PI * 2; return [s * (0.085 - Math.cos(w) * 0.085 * r), 0.36 + Math.sin(w) * (0.02 + 0.045 * (1 - Math.cos(w)) / 2) * r + Math.abs(s) * 0.02, 0.03 + Math.sin(w / 2) * 0.012]; };
      const rund = (r: number, z: number, hex: string, hinten: string): void => { for (let i = 0; i < 8; i++) { const [m1, p, q] = [[s * 0.085, 0.38, 0.034 + z], eck(r, i), eck(r, i + 1)] as P[], vor = (k: P): P => [k[0], k[1], k[2] + z]; beidseitig(m, m1, ...(s > 0 ? [vor(q), vor(p)] : [vor(p), vor(q)]) as [P, P], hex, hinten); } };
      rund(1, 0, '#dc2f20', '#9c1c14'); rund(0.5, 0.004, '#8f1a12', '#8f1a12');
      const band = [[s * 0.012, 0.365, 0.034], [s * 0.05, 0.36, 0.034], [s * 0.095, 0.2, 0.05], [s * 0.05, 0.19, 0.05]] as P[];
      beidseitig(m, ...(s > 0 ? [band[0], band[2], band[1]] : [band[0], band[1], band[2]]) as [P, P, P], '#e8432f', '#9c1c14'); beidseitig(m, ...(s > 0 ? [band[0], band[3], band[2]] : [band[0], band[2], band[3]]) as [P, P, P], '#e8432f', '#9c1c14');
    }
    m.klumpen(0, 0.355, 0.036, 0.028, 0.05, '#ef5a45', 7);
  }));
  // Rednerpult mit drei Mikrofonen
  const px = 0.24, pz = 0.08;
  m.bei(px, h(px, pz), pz, SEITLICH - 0.35, () => {
    m.quader(0, -0.05, 0, 0.17, 0.24, 0.1, '#7a4a28').quader(0, 0.02, 0.052, 0.13, 0.13, 0.006, '#9c6438').quader(0, 0.055, 0.056, 0.06, 0.06, 0.004, GOLD).schief(0, 0.19, 0, 0.3, 0, () => m.quader(0, 0, 0, 0.2, 0.014, 0.13, '#5c3519').quader(0, 0.014, -0.01, 0.09, 0.002, 0.07, '#fdfaf0'));
    for (const a of [-0.05, 0, 0.05]) m.balken([a, 0.2, 0.04], [a * 0.7, 0.29, -0.01], 0.006, STAHL).klumpen(a * 0.7, 0.28, -0.012, 0.014, 0.034, '#2b2f33', 7);
  });
  // Drei Zylinder, die Herren sind schon beim Büfett
  for (const [u, v] of [[0.08, 0.41], [0.2, 0.43], [0.32, 0.4]] as const) m.bei(u, h(u, v), v, 0, () => m.rohr(0, 0, 0, 0.05, 0.05, 0.008, TINTE, 12).rohr(0, 0.008, 0, 0.031, 0.034, 0.055, '#2f2b27', 12).rohr(0, 0.01, 0, 0.0325, 0.0325, 0.012, '#8a2f26', 12, ''));
  return m;
}

/** Gartenzwerg im Wald, mit eigenem Zaun und eigenem Briefkasten. Er wohnt hier. */
export function waldzwerg(h: Hang): Modell {
  const m = new Modell(), blau = '#3f74ad', rot = '#d32a1e', bart = '#fbf7ec', haut = '#e3ad85';
  const tanne = (x: number, z: number, g: number): void => { const y = h(x, z); m.rohr(x, y - 0.03, z, 0.022 * g, 0.018 * g, 0.1 * g, '#6a4c30', 6, ''); for (let i = 0; i < 4; i++) m.rohr(x, y + (0.055 + i * 0.09) * g, z, (0.13 - i * 0.026) * g, 0.004, 0.15 * g, i % 2 ? '#3f6b3c' : '#386036', 9); };
  tanne(-0.34, -0.3, 1.05); tanne(0.33, -0.32, 1.2); tanne(0.02, -0.4, 0.9);
  const x = 0.0, z = 0.04;
  m.bei(x, h(x, z), z, SEITLICH - 0.2, () => {
    for (const s of [-1, 1]) m.quader(s * 0.045, 0, 0.018, 0.062, 0.036, 0.105, '#4a3222').rohr(s * 0.044, 0.03, 0, 0.037, 0.042, 0.06, '#7a5a3a', 8, '');
    m.rohr(0, 0.08, 0, 0.104, 0.108, 0.06, blau, 12, '').rohr(0, 0.14, 0, 0.111, 0.111, 0.024, '#3a2a1c', 12, '').rohr(0, 0.164, 0, 0.107, 0.07, 0.11, blau, 12).quader(0, 0.139, 0.11, 0.036, 0.027, 0.008, GOLD);
    // Hände in den Hüften: Hier gehört alles ihm.
    for (const s of [-1, 1]) m.balken([s * 0.085, 0.255, 0], [s * 0.155, 0.2, 0.015], 0.042, blau).balken([s * 0.155, 0.2, 0.015], [s * 0.105, 0.155, 0.045], 0.036, blau).klumpen(s * 0.105, 0.14, 0.05, 0.021, 0.036, haut, 6);
    m.klumpen(0, 0.262, 0, 0.086, 0.18, haut, 11).rohr(0, 0.16, 0.055, 0.008, 0.048, 0.085, bart, 9, '').rohr(0, 0.244, 0.045, 0.054, 0.076, 0.07, bart, 10, '').rohr(0, 0.313, 0.03, 0.078, 0.064, 0.036, bart, 10);
    for (const s of [-1, 1]) m.balken([s * 0.008, 0.35, 0.096], [s * 0.06, 0.332, 0.074], 0.026, '#ffffff').quader(s * 0.031, 0.385, 0.077, 0.017, 0.02, 0.008, TINTE).balken([s * 0.016, 0.414, 0.08], [s * 0.05, 0.418, 0.068], 0.012, bart);
    m.klumpen(0, 0.352, 0.094, 0.025, 0.043, '#d9705a', 8).rohr(0, 0.418, 0, 0.1, 0.1, 0.03, ton(rot, -0.18), 14, '').rohr(0, 0.445, 0, 0.095, 0.05, 0.13, rot, 14, '').rohr(0, 0.575, 0, 0.05, 0.001, 0.12, rot, 10);
  });
  // Fliegenpilze
  for (const [u, v, g] of [[-0.22, 0.2, 1], [-0.29, 0.13, 0.7], [0.12, 0.33, 0.65]] as const) m.bei(u, h(u, v), v, 0, () => m.mal(g, () => { m.rohr(0, -0.01, 0, 0.026, 0.02, 0.075, '#f7f1e2', 8, '').rohr(0, 0.06, 0, 0.068, 0.05, 0.026, rot, 12, '').rohr(0, 0.086, 0, 0.05, 0.004, 0.026, rot, 12); for (const [a, b] of [[0.034, 0.3], [0.036, 2.2], [0.034, 4.3], [0.008, 0]] as const) m.quader(Math.sin(b) * a, 0.087 + (a < 0.02 ? 0.022 : 0.006), Math.cos(b) * a, 0.016, 0.006, 0.016, '#fffaf0'); }));
  // Zaun und Briefkasten
  m.bei(0, Math.max(h(-0.44, 0.39), h(-0.12, 0.42)) - 0.015, 0, 0, () => { zaun(m, -0.44, 0.39, -0.12, 0.42, 6, '#fbf6e8', 0.085); });
  const bx = 0.33, bz = 0.2;
  return m.bei(bx, h(bx, bz), bz, SEITLICH - 0.15, () => m.quader(0, -0.04, 0, 0.022, 0.19, 0.022, HOLZ_DUNKEL).quader(0, 0.14, 0, 0.11, 0.075, 0.07, '#4f7a5a').satteldach(0, 0.215, 0, 0.11, 0.035, 0.07, '#a8503a', '#4f7a5a', 0.012).quader(0, 0.18, 0.036, 0.07, 0.01, 0.003, TINTE).quader(0.062, 0.16, 0.0, 0.006, 0.055, 0.02, rot));
}

/* ---------- Umzüge ---------- */

/** Steuerrad für Leute, die noch kein Auto haben. Die Hände liegen bei 0. */
export const lenkrad = (): Modell => { const m = new Modell(); return m.schief(0, 0, 0, -0.4, 0, () => steuer(m, 0.085)); };
/** Rundes Schild mit einem Kreis darauf, Hand bei 0 */
export function rundschild(): Modell {
  const m = new Modell().quader(0, 0, 0, 0.012, 0.3, 0.012, HOLZ);
  scheibe(m, 0, 0.34, 0.008, 0.11, () => '#fbf6e8', 18); scheibe(m, 0, 0.34, 0.011, 0.086, () => '#c23b28', 18); scheibe(m, 0, 0.34, 0.014, 0.056, () => '#fbf6e8', 18);
  return m;
}

/** Farbe des Tischtuchs je Verein. Wer im Kreis geht oder Schlange steht, braucht keinen Tisch. */
const TUCH: Partial<Record<Vereinsart, string>> = { geradelinie: '#3f6a8a', millionaere: '#8a2f3a', gleicheteile: '#c96f4a', apothekerin: '#5f8a4e', freiesamt: '#6f6f9c', woanders: '#e0aa2a' };
/** Stand mit Schirm, Zetteln und dem, worum es dem Verein geht. Vorn ist +z. */
export function infostand(v: Vereinsart): Modell {
  const m = new Modell(), tuch = TUCH[v] ?? ROT, hell = ton(tuch, 0.75), o = 0.2;
  for (const x of [-0.18, 0.18]) for (const z of [-0.05, 0.05]) m.quader(x, -0.04, z, 0.016, 0.23, 0.016, HOLZ_DUNKEL);
  m.quader(0, 0.185, 0, 0.42, 0.015, 0.15, tuch); for (let i = 0; i < 7; i++) m.quader(-0.18 + i * 0.06, 0.06, 0.076, 0.06, 0.126, 0.004, i % 2 ? hell : tuch);
  // Schirm
  m.rohr(0, 0.0, -0.06, 0.01, 0.01, 0.56, '#d8d2c0', 6, '');
  for (let i = 0; i < 10; i++) { const p = (w: number, r: number, y: number): P => [Math.sin(w) * r, y, -0.06 + Math.cos(w) * r], a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, f = i % 2 ? hell : tuch; m.dreieck(p(a, 0.3, 0.48), p(b, 0.3, 0.48), [0, 0.6, -0.06], f); m.dreieck(p(b, 0.3, 0.48), p(a, 0.3, 0.48), [0, 0.595, -0.06], ton(f, -0.35)); m.flaeche(p(a, 0.3, 0.45), p(b, 0.3, 0.45), p(b, 0.3, 0.48), p(a, 0.3, 0.48), i % 2 ? tuch : hell); }
  for (let i = 0; i < 4; i++) m.bei(-0.15 + i * 0.035, o, 0.03, i * 0.3, () => m.quader(0, 0, 0, 0.03, 0.006 + i % 2 * 0.004, 0.042, '#fdfaf0'));
  switch (v) {
    case 'geradelinie': m.quader(0.05, o, 0.0, 0.3, 0.01, 0.045, '#f6c945'); for (let i = 0; i < 12; i++) m.quader(-0.085 + i * 0.025, o + 0.01, -0.012, 0.004, 0.001, 0.018, TINTE); break;
    case 'millionaere': m.rohr(0.08, o, 0, 0.055, 0.055, 0.008, TINTE, 12).rohr(0.08, o + 0.008, 0, 0.036, 0.04, 0.07, '#2f2b27', 12).balken([-0.02, o + 0.012, 0.03], [0.03, o + 0.014, 0.05], 0.014, '#7a4a28'); break;
    case 'gleicheteile': m.rohr(0.07, o, 0, 0.07, 0.07, 0.05, '#e2a04e', 16, '#fbeccb'); for (let i = 0; i < 4; i++) m.bei(0.07, o + 0.05, 0, i * Math.PI / 4, () => m.quader(0, 0, 0, 0.138, 0.002, 0.006, '#8a4f2a')); break;
    case 'apothekerin': m.quader(0.08, o, 0, 0.13, 0.09, 0.06, '#7a4a28').quader(0.055, o + 0.02, 0.031, 0.06, 0.055, 0.003, '#d9b04a').leuchtend(2, () => m.quader(0.115, o + 0.055, 0.031, 0.034, 0.014, 0.003, '#ffd27a')).klumpen(0.115, o + 0.02, 0.032, 0.011, 0.02, '#fbf6e8', 7); break;
    case 'freiesamt': for (let i = 0; i < 7; i++) m.bei(0.1, o + i * 0.014, 0, i * 0.4, () => m.quader(0, 0, 0, 0.08, 0.013, 0.055, i % 3 ? '#f4ecd8' : '#b98f5a')); m.rohr(0.01, o, 0.03, 0.02, 0.02, 0.014, '#a3372a', 9).rohr(0.01, o + 0.014, 0.03, 0.007, 0.012, 0.03, HOLZ, 7); break;
    default: m.quader(0.08, o, 0, 0.012, 0.12, 0.012, HOLZ).quader(0.1, o + 0.075, 0.008, 0.12, 0.045, 0.008, '#ffd83e'); beidseitig(m, [0.16, o + 0.062, 0.0125], [0.205, o + 0.0975, 0.0125], [0.16, o + 0.133, 0.0125], '#ffd83e', '#c9a52a');
  }
  return m;
}

/* ---------- Kundgebung ---------- */

/** Hinten auf dem Feld steht das Podest, davor ist Platz. Ab `ab` weht am Mast eine Fahne, so weit reicht sie vom Mast weg. */
export const PODEST = { tiefe: 0.26, boden: 0.085, bank: 0.075, reihen: [0.02, 0.17, 0.32], fahne: { ab: 0.5, masten: [-0.45, 0.2], weit: 0.25, hoch: 0.17 } } as const;

/** Fahne in der Farbe der Liste auf hellem Tuch: Streifen, Punkte oder Rauten, groß genug, dass man sie auch ohne Farbe unterscheidet. */
function parteifahne(m: Modell, x: number, z: number, partei: Kundgebung['partei']): void {
  const { ab, weit, hoch } = PODEST.fahne, { farbe } = PARTEIEN[partei];
  const feld = (ecken: readonly (readonly [number, number])[], hex: string, vor: number): void => {
    const p = ([u, v]: readonly [number, number], s: number): P => [x + u * weit, ab + v * hoch, z + s * vor];
    for (let i = 1; i < ecken.length - 1; i++) { m.dreieck(p(ecken[0], 1), p(ecken[i], 1), p(ecken[i + 1], 1), hex); m.dreieck(p(ecken[0], -1), p(ecken[i + 1], -1), p(ecken[i], -1), ton(hex, -0.12)); }
  };
  for (let i = 0; i < 8; i++) feld([[i / 8, 0], [(i + 1) / 8, 0], [(i + 1) / 8, 1], [i / 8, 1]], '#f6ecd0', 0.003);
  if (partei === 'arbeiterpartei') for (let i = 0; i < 3; i++) { const a = 0.02 + i * 0.3; feld([[a, 0], [a + 0.16, 0], [a + 0.36, 1], [a + 0.2, 1]], farbe, 0.009); }
  else if (partei === 'wirtschaft') for (const [u, v] of [[0.17, 0.72], [0.5, 0.72], [0.83, 0.72], [0.335, 0.27], [0.665, 0.27]]) feld(Array.from({ length: 8 }, (_, i) => [u + Math.cos(i * Math.PI / 4) * 0.12, v + Math.sin(i * Math.PI / 4) * 0.18] as const), farbe, 0.009);
  else for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const u = (i + 0.5) / 3, v = (k + 0.5) / 2; feld([[u - 1 / 6, v], [u, v - 0.25], [u + 1 / 6, v], [u, v + 0.25]], farbe, 0.009); }
}

/** Sitzender Hund, Blick nach +z */
const hund = (m: Modell, x: number, y: number, z: number, winkel: number): void => void m.bei(x, y, z, winkel, () => {
  const fell = '#f3ece0', hell = '#ffffff', dunkel = '#3a2a20';
  m.quader(0, 0, -0.022, 0.066, 0.052, 0.07, fell).schief(0, 0.02, 0, 0.28, 0, () => m.quader(0, 0, 0, 0.056, 0.095, 0.05, fell)).quader(0, 0.03, 0.034, 0.034, 0.062, 0.012, hell);
  for (const s of [-1, 1]) m.quader(s * 0.017, 0, 0.04, 0.016, 0.055, 0.018, hell).quader(s * 0.036, 0.104, 0.016, 0.016, 0.054, 0.036, dunkel);
  m.quader(0, 0.11, 0.028, 0.056, 0.05, 0.056, fell).quader(0, 0.114, 0.066, 0.03, 0.026, 0.03, hell).quader(0, 0.131, 0.082, 0.014, 0.011, 0.008, TINTE).quader(0.012, 0.045, -0.024, 0.05, 0.05, 0.042, dunkel).balken([0, 0.02, -0.05], [0.035, 0.05, -0.1], 0.018, fell);
});

/** Wer am Pult steht: Schürkamp mit Schiebermütze, Dr. Stüven mit Knoten, Weidacher mit Lodenhut. Der rechte Arm redet mit. */
const REDNER: Record<Kundgebung['partei'], { mantel: string; hut: string }> = { arbeiterpartei: { mantel: '#d8cba6', hut: '#59636a' }, wirtschaft: { mantel: '#2c3446', hut: '#7a5535' }, hofbund: { mantel: '#5e6b44', hut: '#4c5a34' } };

/** Podest mit Pult, von vorn. Ohne Fahnen in der Not. Bei leeren Bänken stehen die Bänke da und sonst wenig. */
export function podest({ partei, schild, leer, fahnen, hund: mitHund }: Kundgebung): Modell {
  const m = new Modell(), { farbe } = PARTEIEN[partei], { tiefe, boden, bank, reihen, fahne } = PODEST, z = -tiefe;
  // Bretterboden auf Böcken, mit Tuch in der Farbe der Liste und einem Tritt
  m.quader(0, -0.3, z, 0.44, 0.3 + boden - 0.014, 0.24, HOLZ_DUNKEL); for (let i = 0; i < 6; i++) m.quader(-0.19 + i * 0.076, boden - 0.014, z, 0.071, 0.014, 0.27, i % 2 ? HOLZ : ton(HOLZ, 0.14));
  for (let i = 0; i < 7; i++) m.quader(-0.189 + i * 0.063, 0.004, z + 0.123, 0.063, boden - 0.02, 0.006, i % 2 ? '#f6ecd0' : farbe); m.quader(0.27, -0.3, z, 0.08, 0.34, 0.13, HOLZ);
  // Pult mit Mikrofon
  m.quader(0, boden, z + 0.07, 0.13, 0.135, 0.06, '#7a4a28').quader(0, boden + 0.03, z + 0.102, 0.085, 0.075, 0.004, farbe).schief(0, boden + 0.135, z + 0.065, 0.3, 0, () => m.quader(0, 0, 0, 0.155, 0.012, 0.085, '#5c3519').quader(0, 0.012, 0, 0.07, 0.002, 0.05, '#fdfaf0'));
  m.balken([0.045, boden + 0.14, z + 0.07], [0.035, boden + 0.21, z + 0.045], 0.006, STAHL).klumpen(0.035, boden + 0.2, z + 0.043, 0.013, 0.03, '#2b2f33', 6);
  if (!schild) {
    const { mantel, hut } = REDNER[partei];
    figur(m, () => boden, 0, z - 0.035, 0, mantel, () => {
      m.balken([0.062, 0.235, 0], [0.13, 0.33, 0.03], 0.028, ton(mantel, -0.15)).klumpen(0.135, 0.325, 0.032, 0.017, 0.032, HAUT, 6);
      if (partei === 'wirtschaft') m.klumpen(0, 0.33, -0.022, 0.026, 0.05, ton(hut, -0.1), 7); else if (partei === 'hofbund') m.balken([0.032, 0.32, 0], [0.05, 0.385, -0.012], 0.012, ROT);
    }, hut, 0.98);
  }
  if (fahnen) for (const x of fahne.masten) { m.rohr(x, -0.3, z - 0.12, 0.011, 0.009, fahne.ab + fahne.hoch + 0.32, '#d8d2c0', 6).klumpen(x, fahne.ab + fahne.hoch + 0.012, z - 0.12, 0.015, 0.03, GOLD, 6); parteifahne(m, x + 0.006, z - 0.12, partei); }
  if (leer && !schild) for (const v of reihen) for (const x of [-0.24, 0.24]) { m.quader(x, bank - 0.014, v, 0.38, 0.014, 0.06, ton(HOLZ, 0.12)); for (const s of [-0.15, 0.15]) m.quader(x + s, -0.3, v, 0.018, bank + 0.286, 0.05, HOLZ_DUNKEL); }
  // Er sitzt in der ersten Reihe.
  if (mitHund) hund(m, -0.2, bank, reihen[0], Math.PI - 0.75);
  return m;
}

/** Alle Modelle, die sich ein Netz teilen */
export const SATIREMODELLE = { kreisverkehr, richtigerrhein, firmentuer, kruemelhaus, hutdenkmal, nachtamt, brottankstelle, woandersschild, litfass, denkmal, sockel, kuhtermin, wegweiser, waschmaschine, raststaette, spaten, waldzwerg };
/** Wo nachts Licht auf den Boden fällt und wie viel */
export const SCHEIN: Partial<Record<keyof typeof SATIREMODELLE, number>> = { nachtamt: 1.6, brottankstelle: 1.2, raststaette: 1.1, kruemelhaus: 0.7, firmentuer: 0.6 };
