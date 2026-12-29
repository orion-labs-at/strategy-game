import type { Stadtgesicht, Stadtstil } from '../schnittstelle';
import { auto, baum, BETON, GLAS, HOLZ, HOLZ_DUNKEL, KUPFER, laterne, LICHT, marktstand, RUSS, STAHL, TUER, WEISS, ZIEGEL, type P } from './bauteile';
import { ton } from './farben';
import type { Bauwerk } from './gebaeudemodelle';
import { Modell } from './modell';
import { bundeshaus, kirche, mensch, rathaus } from './stadtmodelle';

/*
 * Die Gesichter einer Stadt: offen mit Baulücke, alt mit Giebeln, Ziegeldächern und Pflaster, neu mit Flachdächern, hellem Putz und Asphalt. Eingang zeigt nach +z.
 * Dächer und Böden tragen den Unterschied, denn von weitem sieht man nur sie.
 */

const SAND = '#b3a78f', STEIN = '#c6a47c', FUGE = '#ab8960', GEHWEG = '#cfcabb', ASPHALT = '#6d7274', FLACHDACH = '#dedbd0', KIES = '#c4c3b9', HELL = '#f1ede1';
const ROT = ['#b0482e', '#a03f2a', '#b9553a', '#96402c'], BUNT = ['#d9a066', '#e7d2a0', '#c98468', '#c9cda6', '#ecdfc4', '#b9705a'], NEON = ['#e8402c', '#2fa7a0', '#f0b429'];

const boden = (m: Modell, hex: string, w = 0.98): void => { m.quader(0, -0.3, 0, w, 0.32, w, hex); };
const strich = (m: Modell, x: number, z: number, w: number, t: number, hex: string, y = 0.0215): void => { m.flaeche([x - w / 2, y, z + t / 2], [x + w / 2, y, z + t / 2], [x + w / 2, y, z - t / 2], [x - w / 2, y, z - t / 2], hex); };
/** Pflaster in Feldern, nur aus Linien auf dem Boden */
const pflaster = (m: Modell, w: number, n: number): void => { for (let i = 0; i <= n; i++) { const a = -w / 2 + w * i / n; strich(m, 0, a, w, 0.008, FUGE); strich(m, a, 0, 0.008, w, FUGE); } };

interface Giebel { schlicht?: boolean; fachwerk?: boolean; treppe?: boolean; erker?: string; laden?: string }
/** Schmales Stadthaus, Giebel zur Straße (+z). `b` breit, `t` tief, `h` bis zur Traufe, `d` Dachhöhe. */
function giebelhaus(m: Modell, x: number, z: number, b: number, t: number, h: number, d: number, wand: string, dach: string, { schlicht, fachwerk, treppe, erker, laden }: Giebel = {}): void {
  m.bei(x, 0.02, z, 0, () => {
    const v = t / 2, stock = Math.max(1, Math.round(h / 0.125));
    m.quader(0, 0, 0, b, h, t, wand).bei(0, h, 0, -Math.PI / 2, () => m.satteldach(0, 0, 0, t, d, b, dach, wand, 0.012));
    for (let g = 0; g < stock; g++) if (g || !laden) m.fenster(0, v, -b * 0.25, b * 0.25, 2, 0.035 + g * h / stock, b * 0.2, 0.062, LICHT, fachwerk || schlicht ? '' : WEISS);
    m.fenster(0, v, 0, 0, 1, h + d * 0.22, b * 0.2, d * 0.26, LICHT, '').fenster(1, b / 2, -t * 0.28, t * 0.28, 2, h - 0.095, 0.036, 0.06, LICHT, '');
    // Jedes Haus dreht sich zu seinem Weg. Auch der Rücken zur Kamera darf nicht kahl sein.
    if (!schlicht) {
      for (let g = 0; g < stock; g++) m.fenster(2, v, -b * 0.24, b * 0.24, 2, 0.045 + g * h / stock, b * 0.17, 0.056, LICHT, '');
      m.fenster(2, v, 0, 0, 1, h + d * 0.24, b * 0.17, d * 0.22, LICHT, '').fenster(3, b / 2, -t * 0.28, t * 0.28, 2, h - 0.095, 0.036, 0.06, LICHT, '').quader(b * 0.02, 0, -v, b * 0.2, 0.08, 0.008, TUER);
    }
    if (laden) m.quader(0, 0.004, v, b * 0.8, 0.078, 0.01, TUER).leuchtend(0.6, () => m.quader(0, 0.018, v + 0.003, b * 0.66, 0.05, 0.01, LICHT)).flaeche([-b * 0.44, 0.082, v + 0.05], [b * 0.44, 0.082, v + 0.05], [b * 0.44, 0.112, v], [-b * 0.44, 0.112, v], laden);
    else m.quader(0, 0, v, b * 0.22, 0.085, 0.01, TUER);
    if (fachwerk) {
      const f = (x0: number, y0: number, x1: number, y1: number) => m.balken([x0, y0, v + 0.002], [x1, y1, v + 0.002], 0.011, '#5a3d28');
      for (const a of [-0.48, -0.03, 0.48]) f(a * b, h * 0.36, a * b, h);
      f(-b / 2, h * 0.36, b / 2, h * 0.36); f(-b / 2, h * 0.98, b / 2, h * 0.98); f(-b * 0.47, h * 0.38, -b * 0.2, h * 0.68); f(b * 0.47, h * 0.38, b * 0.2, h * 0.68); f(-b * 0.3, h + d * 0.4, b * 0.3, h + d * 0.4);
    }
    if (treppe) for (let k = 0; k < 4; k++) m.quader(0, h + k * d * 0.27, v - 0.002, b * (1.04 - k * 0.25), d * 0.29, 0.022, k % 2 ? wand : ton(wand, 0.12), WEISS);
    if (erker) m.quader(0, h * 0.4, v + 0.022, b * 0.42, h * 0.46, 0.05, erker).quader(0, h * 0.86, v + 0.022, b * 0.5, 0.014, 0.064, dach).fenster(0, v + 0.047, -b * 0.1, b * 0.1, 2, h * 0.5, b * 0.13, 0.07, LICHT, '');
  });
}

/** Kasten mit Flachdach und Fensterbändern. `n` Achsen, `g` Geschosse */
function kasten(m: Modell, x: number, z: number, w: number, t: number, h: number, g: number, n: number, wand: string, dach = FLACHDACH, unten = 0): void {
  m.bei(x, 0.02 + unten, z, 0, () => {
    m.quader(0, 0, 0, w, h, t, wand).quader(0, h, 0, w + 0.03, 0.018, t + 0.03, HELL, dach);
    const s = h / g, a = w / 2 - w / n * 0.55, b = t / 2 - 0.045, q = Math.max(2, Math.round(t / 0.09));
    for (let i = 0; i < g; i++) m.fenster(0, t / 2, -a, a, n, i * s + s * 0.3, w / n * 0.62, s * 0.46, LICHT, '').fenster(1, w / 2, -b, b, q, i * s + s * 0.3, 0.036, s * 0.46, LICHT, '').fenster(2, t / 2, -a, a, n, i * s + s * 0.3, w / n * 0.62, s * 0.46, LICHT, '');
  });
}

/** Leuchtschrift auf zwei Stützen: ein großes K, das Tag und Nacht glüht */
function neonzeichen(m: Modell, x: number, y: number, z: number, hoch: number, hex: string): void {
  const s = hoch, d = hoch * 0.17;
  m.quader(x - s * 0.2, y, z, 0.01, s * 0.4, 0.01, STAHL).quader(x + s * 0.2, y, z, 0.01, s * 0.4, 0.01, STAHL);
  m.leuchtend(2, () => m.balken([x - s * 0.24, y + s * 0.35, z], [x - s * 0.24, y + s * 1.35, z], d, hex).balken([x - s * 0.18, y + s * 0.82, z], [x + s * 0.3, y + s * 1.33, z], d, hex).balken([x - s * 0.14, y + s * 0.88, z], [x + s * 0.32, y + s * 0.36, z], d, hex));
}
const linde = (m: Modell, x: number, z: number, h: number): void => { m.rohr(x, 0.02, z, 0.014, 0.01, h * 0.42, '#6a4c30', 4, '').klumpen(x, 0.02 + h * 0.3, z, h * 0.34, h * 0.68, '#7da046', 7); };

/* ---------- Innenstadt ---------- */

/** Welcher Kern: `variante` nennt Rathaus und Kirche, `hoch` nimmt für die neue Stadt Hochhaus und Lichtspielhaus statt Kaufhaus, `waechst` ist die Baustelle mit Kran. */
export interface Kernart { variante: number; stil: Stadtgesicht['art']; hoch?: boolean; waechst?: boolean }

/** Rathaus je Variante: 0 schlicht, 1 Köln, 2 München, 3 Norden, 4 Franken */
const RATHAUS = [['#ecdcb6', '#a4452f', 'helm', 0.78], ['#e2d5bb', '#5a5f60', 'zinnen', 0.62], ['#d8cdb8', '#8d4a36', 'zwiebel', 0.8], ['#b5644a', KUPFER, 'helm', 0.84], ['#e8d2a6', '#a8452f', 'zinnen', 0.72]] as const;
export const STADTKERNE = RATHAUS.length;

/** Mitte einer Stadt. Die Kirche steht in jeder Fassung, das alte Rathaus weicht nur der neuen Stadt. Alles bleibt innerhalb von 0,48, denn am Rand fährt manchmal eine kleine Eisenbahn. */
export function stadtkern(m: Modell, teile: Bauwerk['teile'], { variante, stil, hoch, waechst }: Kernart): void {
  const [wand, dach, haube, turm] = RATHAUS[variante];
  if (stil !== 'neu') rathaus(m, wand, dach, haube, turm);
  kirche(m, variante);
  grund(m, { offen: SAND, alt: STEIN, neu: GEHWEG }[stil], !!waechst);
  // Am ersten Tag stehen nur die Grundmauern.
  if (waechst) for (const [x, z, w, d] of stil === 'alt' ? [[-0.362, 0.18, 0.234, 0.5]] : hoch ? [[-0.31, -0.28, 0.28, 0.27], [0, -0.34, 0.36, 0.2], [-0.14, -0.06, 0.47, 0.25]] : [[-0.17, -0.34, 0.6, 0.21], [-0.2, -0.065, 0.53, 0.25]]) mauern(m, x, z, w, d);
  if (stil === 'offen') bauluecke(m); else if (stil === 'alt') altstadt(m, variante); else neustadt(m, !!hoch);
  if (waechst) baustelle(m, teile, 0.415, 0.415);
}

/** Grundmauern mit dunkler Baugrube dazwischen */
function mauern(m: Modell, x: number, z: number, w: number, d: number): void {
  strich(m, x, z, w, d, '#8a7760', 0.0203);
  for (const s of [-1, 1]) m.quader(x, 0.02, z + s * (d - 0.02) / 2, w, 0.03, 0.02, BETON).quader(x + s * (w - 0.02) / 2, 0.02, z, 0.02, 0.03, d, BETON);
  m.quader(x + w * 0.12, 0.02, z, 0.016, 0.026, d, BETON);
}

/** Bonn: Das Bundeshaus bleibt, wie es ist. Nur der Vorplatz bekommt ein Gesicht. */
export function regierungssitz(m: Modell, teile: Bauwerk['teile'], farbe: string, { stil, waechst }: Kernart): void {
  bundeshaus(m, teile, farbe);
  if (stil !== 'offen') vorplatz(m, stil);
  if (waechst) baustelle(m, teile, 0.18, 0.43);
}

/** Die Bodenplatte. Auf der Baustelle liegt zuerst Sand und erst kurz vor Schluss das neue Pflaster. */
function grund(m: Modell, hex: string, waechst: boolean): void {
  if (!waechst) { boden(m, hex); return; }
  boden(m, SAND);
  m.waechst(0.78, 0.78, 1, () => strich(m, 0, 0, 0.98, 0.98, hex, 0.0206));
}

/** Marktplatz mit Giebelreihe, großem Brunnen, Linden und Wochenmarkt */
function altstadt(m: Modell, variante: number): void {
  m.waechst(0.8, 0.8, 1, () => pflaster(m, 0.94, 8));
  // Giebelreihe links am Markt, Front nach rechts. Sie passt ganz in den Sockel des Riesenzwergs. Auf der Baustelle kommt ein Haus nach dem anderen.
  m.bei(-0.368, 0, 0.18, Math.PI / 2, () => [0, 1, 2, 3].forEach(i => {
    const k = i + variante;
    m.waechst(0.02 + (3 - i) * 0.17, 0.28 + (3 - i) * 0.17, 0.48, () => giebelhaus(m, -0.1755 + i * 0.117, 0, 0.112, 0.2, [0.27, 0.32, 0.25, 0.3][k % 4], 0.13, BUNT[k % 6], ROT[k % 4], { schlicht: true, treppe: k % 2 === 1, fachwerk: k % 4 === 0 && variante !== 3, laden: i % 2 ? '#3f6f5f' : '#b4482f' }));
  }));
  // Brunnen mitten auf dem Markt, mit goldener Figur
  m.waechst(0.82, 0.9, 0.26, () => m.rohr(0.02, 0.02, 0.24, 0.125, 0.125, 0.02, '#a3937a', 10).rohr(0.02, 0.04, 0.24, 0.098, 0.098, 0.035, '#b7a98f', 10, '#6fb3bb').rohr(0.02, 0.06, 0.24, 0.02, 0.014, 0.13, '#b7a98f', 6).rohr(0.02, 0.15, 0.24, 0.045, 0.036, 0.014, '#a3937a', 8, '#8cc6cc').quader(0.02, 0.19, 0.24, 0.02, 0.05, 0.02, '#e0b13a').quader(0.02, 0.24, 0.24, 0.014, 0.018, 0.014, '#f0c95a'));
  m.waechst(0.9, 1, 0.3, () => {
    linde(m, 0.365, 0.29, 0.3); linde(m, 0.21, 0.385, 0.27);
    marktstand(m, -0.13, 0.1, 0.1, '#b4482f', '#7f9f3f'); marktstand(m, -0.12, 0.41, Math.PI + 0.1, '#3f6f8f', '#c98a55');
    laterne(m, 0.17, 0.12); laterne(m, -0.17, 0.26);
    for (const [x, z, f] of [[-0.11, 0.2, '#7a4c33'], [-0.06, 0.33, '#5b6f7a'], [0.16, 0.24, '#94452f'], [0.29, 0.36, '#6f7a52']] as const) mensch(m, x, z, f);
  });
}

/** Breite Straße mit Stadthaus, Kaufhaus und schlankem Uhrturm. `hoch`: Hochhaus und Lichtspielhaus */
function neustadt(m: Modell, hoch: boolean): void {
  m.waechst(0.8, 0.8, 1, () => {
    strich(m, 0, 0.325, 0.98, 0.29, ASPHALT); strich(m, 0, 0.325, 0.98, 0.014, WEISS, 0.0225);
    for (let i = 0; i < 6; i++) { strich(m, -0.42 + i * 0.165, 0.255, 0.075, 0.009, WEISS, 0.0225); strich(m, -0.42 + i * 0.165, 0.395, 0.075, 0.009, WEISS, 0.0225); }
    for (let i = 0; i < 7; i++) strich(m, 0.16, 0.2 + i * 0.042, 0.085, 0.02, WEISS, 0.023);
  });
  if (!hoch) {
    // Stadthaus dahinter, fünf Geschosse
    m.waechst(0.02, 0.45, 0.6, () => { kasten(m, -0.17, -0.34, 0.58, 0.19, 0.52, 5, 9, HELL); m.quader(-0.28, 0.558, -0.34, 0.2, 0.05, 0.1, KIES); });
    // Kaufhaus: Rasterfassade, runde Ecke, Schaufenster über die ganze Breite
    const x = -0.155, z = -0.065, w = 0.42, t = 0.22, h = 0.31;
    m.waechst(0.3, 0.68, 0.36, () => {
      m.quader(x, 0.02, z, w, h, t, '#e9dfc6').rohr(x - w / 2, 0.02, z, t / 2, t / 2, h, '#e9dfc6', 14, FLACHDACH).quader(x, 0.02 + h, z, w + 0.02, 0.016, t + 0.03, HELL, FLACHDACH).rohr(x - w / 2, 0.02 + h, z, t / 2 + 0.015, t / 2 + 0.015, 0.016, HELL, 14, FLACHDACH);
      m.leuchtend(0.3, () => m.quader(x + 0.01, 0.04, z + t / 2, w * 0.92, 0.07, 0.008, LICHT).quader(x + w / 2, 0.04, z, 0.008, 0.07, t * 0.8, LICHT)).quader(x + 0.01, 0.122, z + t / 2 + 0.03, w * 0.98, 0.012, 0.08, NEON[0]);
      for (let g = 0; g < 2; g++) m.fenster(0, z + t / 2, x - w / 2 + 0.03, x + w / 2 - 0.03, 9, 0.165 + g * 0.082, 0.032, 0.056, GLAS, '').fenster(1, x + w / 2, -z - 0.075, -z + 0.075, 4, 0.165 + g * 0.082, 0.034, 0.056, GLAS, '');
    });
    m.waechst(0.86, 0.94, 0.6, () => neonzeichen(m, x - 0.02, 0.35, z + 0.03, 0.17, NEON[0]));
  } else {
    // Hochhaus mit neun Geschossen
    m.waechst(0.02, 0.8, 1.1, () => { kasten(m, -0.31, -0.28, 0.25, 0.24, 0.98, 9, 4, '#e3e6e0'); m.quader(-0.31, 1.036, -0.28, 0.12, 0.05, 0.1, KIES).rohr(-0.31, 1.08, -0.28, 0.005, 0.003, 0.14, STAHL, 4); for (const s of [-1, 1]) m.quader(-0.31 + s * 0.122, 0.02, -0.158, 0.012, 0.98, 0.012, '#5f93a3'); });
    m.waechst(0.15, 0.4, 0.34, () => kasten(m, 0, -0.34, 0.34, 0.17, 0.3, 3, 6, HELL));
    // Lichtspielhaus mit Vordach und senkrechter Leuchtschrift
    m.waechst(0.42, 0.72, 0.28, () => {
      m.quader(-0.14, 0.02, -0.06, 0.44, 0.24, 0.22, '#d9b98f').quader(-0.14, 0.26, -0.06, 0.46, 0.016, 0.24, HELL, FLACHDACH).quader(-0.14, 0.125, 0.08, 0.36, 0.022, 0.08, HELL).leuchtend(1, () => m.quader(-0.14, 0.122, 0.122, 0.35, 0.026, 0.004, LICHT)).leuchtend(0.2, () => m.quader(-0.14, 0.03, 0.052, 0.3, 0.085, 0.006, LICHT));
      for (const [i, f] of ['#2f5f73', '#b4482f', '#3f6f5f'].entries()) m.quader(-0.25 + i * 0.11, 0.165, 0.053, 0.08, 0.07, 0.006, f);
    });
    m.waechst(0.86, 0.94, 0.42, () => { m.quader(0.095, 0.1, 0.075, 0.012, 0.32, 0.05, STAHL); m.leuchtend(2, () => { for (let i = 0; i < 4; i++) m.quader(0.095, 0.115 + i * 0.074, 0.075, 0.02, 0.054, 0.058, NEON[1]); }); });
  }
  // Uhrturm: offen, schmal, von weitem ein weißer Strich
  const tx = 0.118, tz = -0.15, th = 0.86;
  m.waechst(0.55, 0.86, 0.9, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.quader(tx + a * 0.034, 0.02, tz + b * 0.034, 0.016, th, 0.016, HELL);
    m.quader(tx, 0.02, tz, 0.05, th - 0.2, 0.05, '#c9744f').quader(tx, th + 0.02, tz, 0.11, 0.018, 0.11, HELL);
    for (let s = 0; s < 4; s++) m.bei(tx, th - 0.12, tz, s * Math.PI / 2, () => m.leuchtend(0.9, () => m.quader(0, 0, 0.04, 0.085, 0.085, 0.012, '#fbf6e6')).quader(0.0, 0.04, 0.048, 0.01, 0.034, 0.004, TUER));
  });
  // Verkehr und Bogenlampen
  m.waechst(0.88, 1, 0.26, () => {
    auto(m, -0.33, 0.26, Math.PI / 2, '#5b8fa3', 0.95); auto(m, 0.33, 0.26, Math.PI / 2, '#b4482f', 0.95); auto(m, 0.36, 0.4, -Math.PI / 2, '#e8dfc6', 0.95);
    m.bei(-0.035, 0.02, 0.4, 0, () => { m.quader(0, 0.02, 0, 0.27, 0.05, 0.078, '#b4482f').quader(0, 0.07, 0, 0.266, 0.046, 0.076, '#efe4c4', '#d9d3c0').fenster(0, 0.038, -0.1, 0.1, 6, 0.078, 0.028, 0.028, GLAS, '').fenster(2, 0.038, -0.1, 0.1, 6, 0.078, 0.028, 0.028, GLAS, ''); for (const a of [-0.08, 0.08]) m.quader(a, 0, 0, 0.036, 0.03, 0.082, '#24211d'); });
    for (const x of [-0.45, -0.02, 0.44]) m.rohr(x, 0.02, 0.165, 0.006, 0.004, 0.22, '#8f9896', 4, '').balken([x, 0.24, 0.165], [x, 0.25, 0.22], 0.008, '#8f9896').leuchtend(1, () => m.quader(x, 0.238, 0.225, 0.02, 0.01, 0.036, LICHT));
    for (const [x, z, f] of [[-0.1, 0.155, '#94452f'], [-0.05, 0.14, '#3f5f73'], [0.24, 0.17, '#7a4c33']] as const) mensch(m, x, z, f);
  });
}

/** Vor der Antwort: Die linke Marktseite ist eine Baulücke mit Zaun und leerer Bautafel. */
function bauluecke(m: Modell): void {
  strich(m, -0.34, 0.22, 0.27, 0.46, '#99866c');
  // Reste der alten Häuserzeile
  m.quader(-0.46, 0.02, 0.22, 0.03, 0.17, 0.42, '#a5644a').quader(-0.4, 0.02, 0.05, 0.1, 0.1, 0.025, '#a5644a').quader(-0.41, 0.02, 0.2, 0.08, 0.06, 0.025, '#98583f').quader(-0.4, 0.02, 0.36, 0.1, 0.13, 0.025, '#a5644a');
  m.klumpen(-0.36, 0.0, 0.12, 0.07, 0.07, '#a08f7c', 6).klumpen(-0.33, 0.0, 0.29, 0.06, 0.06, '#a0583f', 6);
  for (let i = 0; i < 8; i++) m.quader(-0.2, 0.02, 0.02 + i * 0.058, 0.01, 0.08 + (i % 3) * 0.008, 0.046, i % 2 ? HOLZ : ton(HOLZ, 0.12));
  for (const x of [-0.17, -0.01]) m.quader(x, 0.02, 0.42, 0.012, 0.19, 0.012, HOLZ_DUNKEL);
  m.quader(-0.09, 0.1, 0.428, 0.2, 0.12, 0.01, WEISS).quader(-0.09, 0.195, 0.435, 0.17, 0.012, 0.003, '#a3231a').quader(-0.09, 0.165, 0.435, 0.15, 0.007, 0.003, RUSS).quader(-0.09, 0.145, 0.435, 0.15, 0.007, 0.003, RUSS);
  marktstand(m, 0.0, 0.14, 0.05, '#8a7a5a', '#7f9f3f'); marktstand(m, 0.13, 0.28, -0.3, '#8a7a5a', '#c98a55');
  m.rohr(0.31, 0.02, 0.36, 0.085, 0.085, 0.04, '#9b927e', 10, '#7d7462'); laterne(m, 0.17, 0.12);
  for (const [x, z, f] of [[0.05, 0.24, '#7a4c33'], [0.2, 0.36, '#5b6f7a'], [-0.02, 0.33, '#6f7a52']] as const) mensch(m, x, z, f);
}

function vorplatz(m: Modell, stil: Stadtstil): void {
  const z = 0.4;
  if (stil === 'alt') {
    m.waechst(0.3, 0.3, 1, () => { strich(m, 0, z, 0.96, 0.16, STEIN, 0.0285); for (let i = 0; i < 4; i++) strich(m, 0, z - 0.06 + i * 0.04, 0.96, 0.006, FUGE, 0.029); });
    m.waechst(0.4, 1, 0.3, () => { for (const x of [-0.4, -0.14, 0.14, 0.4]) linde(m, x, z - 0.01, 0.26); laterne(m, -0.27, z + 0.04); laterne(m, 0.27, z + 0.04); m.rohr(0, 0.026, z + 0.03, 0.03, 0.03, 0.13, '#d9c79a', 8, '#5a3d28'); });
  } else {
    m.waechst(0.3, 0.3, 1, () => { strich(m, 0, z, 0.96, 0.16, ASPHALT, 0.0285); for (let i = 0; i < 6; i++) strich(m, -0.4 + i * 0.16, z, 0.08, 0.009, WEISS, 0.029); });
    m.waechst(0.6, 1, 0.26, () => {
      auto(m, -0.25, z - 0.04, Math.PI / 2, '#2f3436', 0.95); auto(m, 0.04, z - 0.04, Math.PI / 2, '#2f3436', 0.95); auto(m, 0.3, z + 0.035, -Math.PI / 2, '#5b8fa3', 0.95);
      for (const x of [-0.42, 0.42]) m.rohr(x, 0.02, z - 0.07, 0.006, 0.004, 0.24, '#8f9896', 4, '').leuchtend(1, () => m.quader(x, 0.255, z - 0.05, 0.02, 0.01, 0.04, LICHT));
    });
  }
}

/** Kran, Bretterzaun und Ziegelstapel, solange die Innenstadt entsteht. Der Ausleger dreht sich. */
function baustelle(m: Modell, teile: Bauwerk['teile'], x: number, z: number): void {
  const h = 1.12, gelb = '#d9a02e', a = new Modell();
  m.quader(x, 0.02, z, 0.1, 0.03, 0.1, BETON);
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.quader(x + s * 0.02, 0.05, z + t * 0.02, 0.009, h, 0.009, gelb);
  for (let i = 0; i < 7; i++) { const y = 0.05 + i * h / 7, s = i % 2 ? 1 : -1; m.balken([x - s * 0.02, y, z + 0.02], [x + s * 0.02, y + h / 7, z + 0.02], 0.006, gelb).balken([x + 0.02, y, z - s * 0.02], [x + 0.02, y + h / 7, z + s * 0.02], 0.006, gelb); }
  a.balken([0, 0, -0.18], [0, 0, 0.6], 0.022, gelb).balken([0, 0.13, 0], [0, 0.01, 0.56], 0.006, STAHL).balken([0, 0.13, 0], [0, 0.01, -0.16], 0.006, STAHL).quader(0, 0, 0, 0.014, 0.14, 0.014, gelb).quader(0, -0.07, -0.15, 0.06, 0.07, 0.06, BETON).quader(0.03, -0.05, 0.02, 0.04, 0.06, 0.05, WEISS).balken([0, 0, 0.46], [0, -0.42, 0.46], 0.005, RUSS).quader(0, -0.48, 0.46, 0.09, 0.05, 0.06, ZIEGEL);
  teile.push({ modell: a, art: 'kran', ort: [x, h + 0.05, z] });
  for (let i = 0; i < 16; i++) if (i !== 9 && i !== 10) m.quader(-0.45 + i * 0.058, 0.02, 0.47, 0.05, 0.075 + (i % 3) * 0.006, 0.01, i % 2 ? HOLZ : ton(HOLZ, 0.14));
  for (const [s, t, c] of [[0.27, 0.4, 0], [0.27, 0.31, 0], [0.27, 0.355, 1]]) m.quader(s, 0.02 + c * 0.05, t, 0.1, 0.05, 0.075, ZIEGEL, '#b56b50');
}

/* ---------- Wohnhäuser ---------- */

export const STILHAEUSER = 2;
export function stilhaus(m: Modell, rauch: P[], stil: Stadtstil, stufe: number, v: number): void { (stil === 'alt' ? altbau : neubau)(m, rauch, stufe, v); }

/** Alt: geschlossene Zeile aus schmalen Giebelhäusern. Stufe 1 ein Haus und ein Rohbau unter Dachpappe, 2 drei Häuser, 3 vier mit Läden und Erkern */
function altbau(m: Modell, rauch: P[], stufe: number, v: number): void {
  boden(m, STEIN, 0.94); strich(m, 0, 0.36, 0.92, 0.2, ton(STEIN, -0.08)); for (let i = 0; i < 5; i++) strich(m, 0, 0.28 + i * 0.04, 0.92, 0.006, FUGE);
  const esse = (x: number, y: number, z: number) => { m.quader(x, y, z, 0.045, 0.13, 0.045, ZIEGEL).quader(x, y + 0.13, z, 0.056, 0.012, 0.056, '#7d3b28'); rauch.push([x, y + 0.16, z]); };
  const f = (i: number) => BUNT[(i + v * 3) % 6], r = (i: number) => ROT[(i + v) % 4], s = v ? -1 : 1;
  if (stufe <= 1) {
    giebelhaus(m, -0.17 * s, -0.03, 0.27, 0.36, 0.17, 0.2, v ? '#b9705a' : '#cbb58c', ROT[3]); esse(-0.11 * s, 0.24, -0.1);
    // Daneben erst ein Erdgeschoss: Dachpappe, Ofenrohr, Ziegelstapel
    m.quader(0.14 * s, 0.02, -0.05, 0.3, 0.14, 0.32, '#a5644a').quader(0.14 * s, 0.16, -0.05, 0.33, 0.014, 0.35, '#55574f').fenster(0, 0.11, 0.14 * s - 0.08, 0.14 * s + 0.08, 2, 0.06, 0.055, 0.06, LICHT).fenster(1, 0.14 * s + 0.15, -0.03, 0.12, 2, 0.06, 0.05, 0.06, LICHT, '').quader(0.14 * s, 0.02, 0.112, 0.055, 0.11, 0.008, TUER);
    m.rohr(0.22 * s, 0.17, -0.12, 0.014, 0.014, 0.12, '#3b3f3f', 5).quader(0.36 * s, 0.02, 0.2, 0.09, 0.06, 0.08, ZIEGEL, '#b56b50').quader(0.33 * s, 0.02, 0.33, 0.08, 0.035, 0.12, HOLZ);
    mensch(m, 0.02, 0.24, '#5b6f7a'); return;
  }
  if (stufe === 2) {
    [-0.27, 0, 0.27].forEach((x, i) => giebelhaus(m, x * s, -0.06, 0.262, 0.4, [0.27, 0.31, 0.25][i], 0.2, f(i), r(i), { fachwerk: i === 1 }));
    esse(-0.2 * s, 0.38, -0.12); esse(0.2 * s, 0.36, -0.14); linde(m, 0.36 * s, 0.3, 0.26); laterne(m, -0.36 * s, 0.26); mensch(m, 0.06, 0.28, '#94452f'); mensch(m, 0.11, 0.29, '#3f5f73'); return;
  }
  [-0.33, -0.11, 0.11, 0.33].forEach((x, i) => giebelhaus(m, x * s, -0.07, 0.214, 0.44, [0.38, 0.43, 0.36, 0.41][i], 0.2, f(i), r(i), { treppe: i === 1 || i === 3, fachwerk: i === 2, erker: i === 0 ? WEISS : undefined, laden: ['#b4482f', '#3f6f5f', '#d08a2e', '#3f5f73'][i] }));
  esse(-0.28 * s, 0.5, -0.14); esse(0.16 * s, 0.48, -0.16); linde(m, -0.37, 0.33, 0.3); linde(m, 0.38, 0.33, 0.3); laterne(m, 0.02, 0.3);
  m.quader(0.2, 0.045, 0.34, 0.12, 0.01, 0.036, HOLZ).quader(0.2, 0.02, 0.34, 0.09, 0.026, 0.02, HOLZ_DUNKEL); for (const [x, c] of [[-0.12, '#94452f'], [-0.07, '#3f5f73'], [0.1, '#6f7a52']] as const) mensch(m, x, 0.26, c);
}

/** Neu: frei stehende Blöcke im Grünen. Stufe 1 flache Fertighäuser, 2 Zeile mit vier Geschossen, 3 Punkthaus mit acht */
function neubau(m: Modell, rauch: P[], stufe: number, v: number): void {
  const bunt = v ? ['#5f93a3', '#d9a94a', '#e9e3d2'] : ['#c9744f', '#e2bd5c', '#e9e3d2'];
  boden(m, '#93a862', 0.94); strich(m, 0, 0.4, 0.94, 0.11, ASPHALT); for (let i = 0; i < 5; i++) strich(m, -0.36 + i * 0.18, 0.4, 0.08, 0.009, WEISS, 0.0225); strich(m, 0, 0.32, 0.94, 0.045, GEHWEG);
  if (stufe <= 1) {
    for (const [z, k] of [[-0.24, 0], [0.09, 1]] as const) {
      m.quader(0, 0.02, z, 0.78, 0.16, 0.22, HELL).quader(0, 0.18, z, 0.84, 0.016, 0.28, HELL, FLACHDACH);
      for (let i = 0; i < 3; i++) { const x = -0.26 + i * 0.26; m.quader(x, 0.02, z + 0.111, 0.055, 0.105, 0.006, bunt[(i + k) % 2]).fenster(0, z + 0.11, x + 0.085, x + 0.085, 1, 0.06, 0.07, 0.055, LICHT, ''); }
      m.rohr(0.24, 0.196, z - 0.04, 0.014, 0.014, 0.07, '#8f9896', 5).rohr(-0.3, 0.196, z - 0.05, 0.004, 0.003, 0.14, STAHL, 4).balken([-0.34, 0.315, z - 0.05], [-0.26, 0.315, z - 0.05], 0.005, STAHL);
    }
    rauch.push([0.24, 0.29, -0.28]); for (const x of [-0.36, -0.2]) m.quader(x, 0.02, -0.05, 0.01, 0.12, 0.01, STAHL); m.balken([-0.36, 0.135, -0.05], [-0.2, 0.135, -0.05], 0.005, WEISS).quader(-0.31, 0.08, -0.05, 0.04, 0.055, 0.005, WEISS).quader(-0.25, 0.08, -0.05, 0.04, 0.055, 0.005, '#8fb0bd'); mensch(m, 0.12, 0.25, '#5b6f7a'); return;
  }
  if (stufe === 2) {
    kasten(m, 0, -0.14, 0.84, 0.24, 0.48, 4, 10, HELL);
    for (const x of [-0.2, 0.2]) { m.quader(x, 0.02, -0.016, 0.075, 0.47, 0.012, bunt[0]).quader(x, 0.02, -0.008, 0.05, 0.1, 0.01, TUER).quader(x, 0.13, 0.02, 0.1, 0.01, 0.07, HELL); for (let g = 1; g < 4; g++) m.fenster(0, -0.01, x, x, 1, 0.03 + g * 0.12, 0.04, 0.06, LICHT, ''); }
    for (let g = 1; g < 4; g++) for (const x of [-0.35, 0, 0.35]) m.quader(x, 0.02 + g * 0.12, 0.01, 0.12, 0.045, 0.055, bunt[1]);
    m.quader(0.28, 0.518, -0.18, 0.07, 0.07, 0.07, KIES); rauch.push([0.28, 0.62, -0.18]);
    for (const x of [0.28, 0.4]) m.quader(x, 0.02, 0.2, 0.01, 0.1, 0.01, STAHL); m.balken([0.28, 0.12, 0.2], [0.4, 0.12, 0.2], 0.01, STAHL).quader(0.34, 0.05, 0.2, 0.08, 0.07, 0.008, '#94452f');
    baum(m, -0.38, 0.18, 0.24, '#6f9440'); auto(m, -0.12, 0.4, Math.PI / 2, '#5b8fa3', 0.95); mensch(m, 0.08, 0.24, '#7a4c33'); return;
  }
  kasten(m, -0.12, -0.14, 0.42, 0.34, 0.96, 8, 5, HELL);
  for (let g = 1; g < 8; g++) { m.quader(0.045, 0.02 + g * 0.12, 0.055, 0.15, 0.05, 0.075, bunt[g % 2]).quader(-0.26, 0.02 + g * 0.12, 0.055, 0.1, 0.05, 0.075, bunt[(g + 1) % 2]); }
  m.quader(-0.12, 0.02, 0.05, 0.11, 0.11, 0.04, GLAS).quader(-0.12, 0.13, 0.08, 0.2, 0.012, 0.12, HELL).quader(-0.12, 0.998, -0.16, 0.2, 0.06, 0.14, KIES).rohr(-0.04, 1.05, -0.16, 0.004, 0.003, 0.13, STAHL, 4).balken([-0.09, 1.16, -0.16], [0.01, 1.16, -0.16], 0.006, STAHL);
  rauch.push([-0.16, 1.08, -0.16]);
  // Garagen und Parkplatz
  m.quader(0.31, 0.02, -0.28, 0.24, 0.1, 0.24, HELL).quader(0.31, 0.12, -0.28, 0.27, 0.014, 0.27, HELL, FLACHDACH); for (const x of [0.25, 0.37]) m.quader(x, 0.02, -0.158, 0.09, 0.08, 0.006, bunt[0]);
  strich(m, 0.31, 0.02, 0.26, 0.3, '#8b8f90'); auto(m, 0.25, 0.04, 0, '#b4482f', 1); auto(m, 0.38, 0.05, 0, '#3f6b52', 1); auto(m, -0.28, 0.4, Math.PI / 2, '#e8dfc6', 0.95);
  baum(m, -0.4, 0.2, 0.28, '#6f9440'); baum(m, 0.4, 0.24, 0.2, '#7d9c46'); mensch(m, -0.05, 0.26, '#94452f'); mensch(m, 0.0, 0.27, '#3f5f73');
}
