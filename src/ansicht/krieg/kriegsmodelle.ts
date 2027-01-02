import { BufferAttribute, BufferGeometry, Matrix4 } from 'three';
import { baum, marktstand, zaun } from '../bauteile';
import { lastwagen } from '../fahrzeuge';
import { bein, rumpf } from '../gebaeudemodelle';
import { Modell } from '../modell';
import { beinchen, kaempfer, lafette, rohr, stange, tuch, turm, wanne } from '../schlacht/truppen';

/* Truppen, Gräben und Orte des Kriegs auf der Landkarte. Alles erfunden, ohne echte Abzeichen. Blick und Fahrt sind +z. */

type Teil = readonly [BufferGeometry, Matrix4];
/** Fasst fertige Formen zu einer zusammen, damit ein ganzer Trupp eine Instanz ist. Die Teile werden danach nicht mehr gebraucht. */
export function fuege(teile: readonly Teil[]): BufferGeometry {
  const g = new BufferGeometry(), kopien = teile.map(([t, m]) => t.clone().applyMatrix4(m));
  for (const n of Object.keys(teile[0][0].attributes)) {
    const a = kopien.map(k => k.attributes[n]), feld = new Float32Array(a.reduce((s, x) => s + x.array.length, 0));
    let i = 0; for (const x of a) { feld.set(x.array as Float32Array, i); i += x.array.length; }
    g.setAttribute(n, new BufferAttribute(feld, a[0].itemSize));
  }
  return g;
}
const an = (x: number, y: number, z: number, w = 0, k = 1): Matrix4 => new Matrix4().makeRotationY(w).multiply(new Matrix4().makeScale(k, k, k)).setPosition(x, y, z);

const GROSS = 1.45;
/** Einer steht, mit Beinen */
function mann(orange: boolean, x: number, z: number, w: number, schritt = 0): Teil[] {
  const hoch = 0.125 * GROSS, bein = beinchen().geometrie(), c = Math.cos(w), s = Math.sin(w);
  return [[kaempfer(orange).geometrie(), an(x, hoch, z, w, GROSS)], ...[-1, 1].map((r): Teil => [bein, an(x + r * 0.03 * GROSS * c + r * schritt * s, hoch, z - r * 0.03 * GROSS * s + r * schritt * c, w, GROSS)])];
}
/** Drei Mann im Keil */
export const trupp = (orange: boolean): BufferGeometry => fuege([...mann(orange, 0, 0.13, 0, 0.04), ...mann(orange, -0.17, -0.07, 0.14, -0.05), ...mann(orange, 0.17, -0.1, -0.1, 0.05)]);
/** Zwei Mann hinter der Deckung */
export const posten = (orange: boolean): BufferGeometry => fuege([...mann(orange, -0.19, -0.13, 0.1), ...mann(orange, 0.17, -0.16, -0.12)]);
export const panzer = (): BufferGeometry => fuege([[wanne().geometrie(), an(0, 0, 0, 0, 1.3)], [turm().geometrie(), an(0, 0.155 * 1.3, 0.01, 0, 1.3)]]);
export const geschuetz = (): BufferGeometry => fuege([[lafette().geometrie(), an(0, 0, 0, 0, 1.3)], [rohr().geometrie(), an(0, 0, 0, 0, 1.3).multiply(new Matrix4().makeRotationX(-0.42).setPosition(0, 0.15, 0.05))]]);
/** Wer hier wohnt oder einkauft. Den Mantel färbt die Instanz. */
export const passant = (): BufferGeometry => fuege([[rumpf('#ffffff').geometrie(), an(0, 0, 0)], ...[-1, 1].map((r): Teil => [bein().geometrie(), an(r * 0.026, 0.13, r * 0.012)])]);
export const laster = (): BufferGeometry => fuege([[lastwagen().geometrie(), an(0, 0, 0, 0, 1.35)]]);
export const fahne = (art: 0 | 1 | 2): BufferGeometry => fuege([[stange().geometrie(), an(0, 0, 0, 0, 1.15)], [tuch(art).geometrie(), an(0, 0.76, 0, 0, 1.6)]]);

/** Gelber Wimpel mit dunklem Rand, derselbe wie auf der Karte des Generals: Dorthin schickst du ihn. Er gehört keiner Seite. */
export function zielwimpel(): BufferGeometry {
  const m = new Modell(); for (const s of [1, -1]) for (const [k, z, hex] of [[1, 0, '#1d1e1a'], [0.78, 0.004, '#ffcf3a']] as const) { const p: [number, number, number][] = [[0.01, 0.17 - 0.17 * k, z * s], [0.02 + 0.44 * k, 0.17, z * s], [0.01, 0.17 + 0.17 * k, z * s]]; if (s < 0) p.reverse(); m.dreieck(p[0], p[1], p[2], hex); }
  // Das Tuch nimmt das Licht von oben. Sonst läge sein Gelb mittags im eigenen Schatten.
  const t = m.geometrie(), n = t.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return fuege([[stange().geometrie(), an(0, 0, 0, 0, 1.35)], [t, an(0, 0.7, 0, 0, 1.6)]]);
}

/** Graben mit Sandsäcken, 0,9 breit. Der Gegner steht bei +z. */
export function graben(): Modell {
  const m = new Modell(), sack = ['#cdbb90', '#bfad82', '#d8c79d'];
  m.quader(0, -0.06, -0.06, 0.96, 0.075, 0.2, '#4d3d2b');
  for (let i = 0; i < 6; i++) m.quader(-0.4 + i * 0.16, -0.02, 0.1 + (i % 2) * 0.012, 0.15, 0.085, 0.1, sack[i % 3]);
  for (let i = 0; i < 5; i++) m.quader(-0.32 + i * 0.16, 0.062, 0.095, 0.146, 0.07, 0.088, sack[(i + 1) % 3]);
  for (let i = 0; i < 5; i++) m.quader(-0.4 + i * 0.2, -0.02, -0.17, 0.18, 0.045, 0.08, '#8a6f4c');
  return m;
}
/** Holzböcke mit Draht zwischen den Gräben, 0,8 breit */
export function verhau(): Modell {
  const m = new Modell(), H = '#6b4e33', D = '#3c4042';
  for (const x of [-0.34, 0, 0.34]) m.balken([x, 0, -0.09], [x, 0.2, 0.07], 0.026, H).balken([x, 0, 0.09], [x, 0.2, -0.07], 0.026, H);
  m.balken([-0.42, 0.15, 0], [0.42, 0.15, 0], 0.02, H);
  for (const [y, z] of [[0.07, 0.07], [0.07, -0.07], [0.13, 0.04]]) m.balken([-0.42, y, z], [0.42, y + 0.012, z], 0.009, D);
  return m;
}
/** Zelte, Kisten und Fässer: hier wird umgeladen. Gut ein halbes Feld groß */
export function lager(): Modell {
  const m = new Modell();
  for (const [x, z] of [[-0.2, -0.12], [0.06, -0.15]]) m.bei(x, 0, z, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.32, 0.2, 0.22, '#8d9068', '#787b56', 0.02));
  for (let i = 0; i < 5; i++) m.quader(0.24 + (i % 2) * 0.1, Math.floor(i / 4) * 0.08, -0.18 + (i % 4) * 0.1, 0.09, 0.075, 0.09, i % 3 ? '#a37c4c' : '#8f6a3e');
  for (let i = 0; i < 4; i++) m.rohr(-0.24 + (i % 2) * 0.1, 0, 0.14 + Math.floor(i / 2) * 0.1, 0.04, 0.04, 0.11, i % 2 ? '#52656b' : '#6d7a52', 6, '#3a4648');
  return m;
}
/** Gedenkstein mit zwei Bäumen und Blumen */
export function mahnmal(): Modell {
  const m = new Modell();
  m.quader(0, -0.3, -0.02, 0.8, 0.31, 0.6, '#95a468').quader(0, 0.015, 0.06, 0.34, 0.03, 0.44, '#cfc4a4').quader(0, 0.015, -0.12, 0.26, 0.07, 0.16, '#8e8a7e').quader(0, 0.085, -0.12, 0.17, 0.44, 0.09, '#b7b3a4').quader(0, 0.3, -0.07, 0.1, 0.08, 0.012, '#5b5645');
  for (const s of [-1, 1]) m.rohr(s * 0.32, 0, -0.14, 0.03, 0.02, 0.22, '#6a4c30', 5, '').klumpen(s * 0.32, 0.18, -0.14, 0.15, 0.34, '#5d7f46', 6);
  return m.klumpen(0, 0.03, 0.02, 0.05, 0.05, '#a8453a', 5).klumpen(0.07, 0.03, 0.03, 0.04, 0.04, '#e9dfc6', 5);
}

/* ---------- Die fünf Orte im Wald ---------- */

const WAENDE = ['#e9dcc0', '#d9c39a', '#e4d2b4', '#cdb48c'], DAECHER = ['#8a4532', '#7a3f30', '#9a5038'];
const haus = (m: Modell, x: number, z: number, w: number, breit: number, hoch: number, tief: number, nr: number, dach = DAECHER[nr % 3]): void => {
  const wand = WAENDE[nr % 4];
  m.bei(x, 0, z, w, () => { m.quader(0, -0.15, 0, breit, hoch + 0.15, tief, wand).satteldach(0, hoch, 0, breit, tief * 0.62, tief, dach, wand, 0.022).fenster(0, tief / 2, -breit * 0.28, breit * 0.28, 2, hoch * 0.38, 0.045, 0.065, '#5b7f8c').quader(0, 0, tief / 2, 0.05, 0.1, 0.012, '#4a3524'); });
};
/** Kirchturm mit spitzem Helm, damit ein Dorf von weitem eins ist */
const kirche = (m: Modell, x: number, z: number, w: number): void => { m.bei(x, 0, z, w, () => { m.quader(0.12, -0.15, 0, 0.26, 0.33, 0.17, '#efe6d0').satteldach(0.12, 0.18, 0, 0.26, 0.14, 0.17, '#6d4436', '#efe6d0', 0.02).quader(-0.06, -0.15, 0, 0.12, 0.55, 0.12, '#f1e9d6').rohr(-0.06, 0.4, 0, 0.09, 0, 0.27, '#4e5960', 4).fenster(0, 0.06, -0.06, -0.06, 1, 0.27, 0.035, 0.06, '#4b5a5c').fenster(0, 0.085, 0.06, 0.2, 2, 0.05, 0.03, 0.08, '#5b7f8c'); }); };
const mauer = (m: Modell, x0: number, z0: number, x1: number, z1: number, hoch: number, hex: string): void => { const l = Math.hypot(x1 - x0, z1 - z0), w = Math.atan2(x1 - x0, z1 - z0), n = Math.round(l / 0.085); m.bei((x0 + x1) / 2, 0, (z0 + z1) / 2, w, () => { m.quader(0, -0.25, 0, 0.055, hoch + 0.25, l, hex); for (let i = 0; i < n; i += 2) m.quader(0, hoch, (i + 0.5) / n * l - l / 2, 0.055, 0.035, 0.05, hex); }); };

const BAU: Readonly<Record<string, (m: Modell) => void>> = {
  /** Kleines Dorf auf einer Lichtung */
  fuchsgrund(m) { kirche(m, 0.02, -0.16, 0.15); haus(m, -0.3, 0.02, 1.2, 0.22, 0.13, 0.17, 0); haus(m, 0.32, 0.08, -0.5, 0.24, 0.13, 0.17, 1); haus(m, -0.1, 0.24, 0.1, 0.24, 0.12, 0.16, 2); haus(m, 0.2, 0.34, 0.4, 0.18, 0.11, 0.14, 3); zaun(m, -0.42, 0.24, -0.24, 0.38, 3, '#8a6540', 0.05); baum(m, -0.38, -0.24, 0.32, '#5d7f46'); baum(m, 0.36, -0.22, 0.28, '#6f9440'); },
  /** Die Stadt am Wasser: Gassen, Rathaus mit Turm, Lagerhaus */
  dreiwasser(m) {
    m.quader(0, -0.2, 0, 1.0, 0.212, 0.94, '#c2b08c');
    kirche(m, -0.24, -0.26, 0); haus(m, 0.2, -0.3, 0, 0.3, 0.24, 0.17, 0); haus(m, 0.42, -0.06, Math.PI / 2, 0.26, 0.2, 0.16, 1); haus(m, -0.42, 0.02, Math.PI / 2, 0.26, 0.2, 0.16, 2);
    haus(m, -0.3, 0.32, 0.05, 0.24, 0.2, 0.17, 3); haus(m, 0.0, 0.34, -0.05, 0.22, 0.24, 0.17, 0, '#5b4a45'); haus(m, 0.3, 0.32, 0.1, 0.26, 0.17, 0.18, 1);
    m.quader(0.05, 0, -0.02, 0.2, 0.3, 0.16, '#e2c58c').satteldach(0.05, 0.3, -0.02, 0.2, 0.12, 0.16, '#7a3f30', '#e2c58c', 0.02).quader(0.05, 0.3, 0.0, 0.08, 0.22, 0.08, '#ecd9ae').rohr(0.05, 0.52, 0, 0.065, 0, 0.14, '#5f9483', 6).fenster(0, 0.06, -0.01, 0.11, 2, 0.12, 0.04, 0.07, '#5b7f8c');
  },
  /** Burg auf dem Fels: Mauerring, Bergfried, Palas */
  burg(m) {
    const S = '#a59d8b', H = '#b9b09c', ring: [number, number][] = [[-0.4, -0.26], [0.1, -0.4], [0.42, -0.12], [0.34, 0.28], [-0.12, 0.38], [-0.42, 0.14]];
    m.rohr(0, -0.35, 0, 0.72, 0.52, 0.36, '#8f897c', 9, '#9b937f');
    ring.forEach((p, i) => { const q = ring[(i + 1) % 6]; mauer(m, p[0], p[1], q[0], q[1], 0.17, S); m.rohr(p[0], -0.2, p[1], 0.075, 0.07, 0.44, H, 7, '').rohr(p[0], 0.24, p[1], 0.09, 0, 0.13, '#6d4436', 7); });
    m.quader(-0.1, 0, -0.06, 0.17, 0.62, 0.17, H).quader(-0.1, 0.62, -0.06, 0.2, 0.05, 0.2, S); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.quader(-0.1 + x * 0.077, 0.67, -0.06 + z * 0.077, 0.045, 0.045, 0.045, S);
    m.fenster(0, 0.03, -0.1, -0.1, 1, 0.44, 0.03, 0.07, '#3a3a3a').quader(0.17, 0, 0.0, 0.26, 0.23, 0.19, '#d9c9a4').satteldach(0.17, 0.23, 0, 0.26, 0.16, 0.19, '#7a3f30', '#d9c9a4', 0.02).fenster(0, 0.1, 0.09, 0.25, 3, 0.1, 0.03, 0.06, '#5b7f8c');
  },
  /** Waagehaus an der Straße, mit Schilderhaus. Die Schranke steht für sich, quer über der Straße. */
  zollhaus(m) {
    haus(m, -0.16, -0.12, 0, 0.42, 0.2, 0.24, 0); m.quader(-0.16, 0.32, -0.12, 0.05, 0.12, 0.05, '#8a5a44'); haus(m, -0.3, 0.26, Math.PI / 2, 0.2, 0.11, 0.15, 3);
    m.quader(0.2, 0, 0.1, 0.075, 0.17, 0.075, '#efe6d0').rohr(0.2, 0.17, 0.1, 0.07, 0, 0.07, '#4e5960', 4);
    zaun(m, 0.3, 0.06, 0.3, -0.36, 5, '#8a6540', 0.06); baum(m, 0.1, -0.34, 0.32, '#54703c');
  },
  /** Straßensperre im Tal: Bunker, Höcker, Wachturm */
  sperre(m) {
    m.quader(-0.18, -0.15, -0.1, 0.36, 0.3, 0.28, '#b9b4a6', '#a7a294').quader(-0.18, 0.15, -0.1, 0.4, 0.045, 0.32, '#c8c3b4').quader(-0.18, 0.08, 0.045, 0.2, 0.035, 0.01, '#2e3230').quader(0.008, 0.08, -0.1, 0.01, 0.035, 0.14, '#2e3230');
    for (let i = 0; i < 7; i++) for (const r of [0, 1]) m.rohr(-0.4 + i * 0.13 + r * 0.06, -0.05, 0.22 + r * 0.12, 0.05, 0.018, 0.14, r ? '#a7a294' : '#c0bbac', 4);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.balken([0.27 + x * 0.09, -0.05, -0.16 + z * 0.09], [0.27 + x * 0.06, 0.36, -0.16 + z * 0.06], 0.022, '#6b4e33');
    m.quader(0.27, 0.35, -0.16, 0.18, 0.025, 0.18, '#8a6540').quader(0.27, 0.375, -0.16, 0.15, 0.06, 0.15, '#a5824f').rohr(0.27, 0.5, -0.16, 0.15, 0, 0.1, '#4b5b52', 4); for (const x of [-0.065, 0.065]) for (const z of [-0.065, 0.065]) m.quader(0.27 + x, 0.43, -0.16 + z, 0.014, 0.08, 0.014, '#6b4e33');
  },
};
/** Orte, für die das Bild eigene Häuser hat */
export const ORTSBAUTEN: readonly string[] = Object.keys(BAU);
/** Ein Ort im Wald oder null, wenn es für ihn keine Häuser gibt. Rund ein Feld groß, der Sockel reicht unter den Boden. */
export function ortsmodell(id: string): Modell | null { const f = BAU[id]; if (!f) return null; const m = new Modell(); f(m); return m; }

/** Schlagbaum quer zur Fahrt: unten oder oben */
export function schranke(offen: boolean): Modell {
  const m = new Modell(), [dx, dy] = offen ? [0.014, 0.072] : [0.076, 0]; m.quader(-0.27, -0.1, 0, 0.045, 0.26, 0.045, '#5d6a70').quader(-0.31, 0.1, 0, 0.05, 0.07, 0.06, '#4a5256');
  for (let i = 0; i < 7; i++) m.balken([-0.27 + i * dx, 0.13 + i * dy, 0], [-0.27 + (i + 1) * dx, 0.13 + (i + 1) * dy, 0], 0.03, i % 2 ? '#3b4a4c' : '#f4ecd8');
  return offen ? m : m.quader(0.27, -0.1, 0, 0.03, 0.22, 0.03, '#5d6a70');
}

/* ---------- Der Alltag danach ---------- */

/** Wo es aus den Dächern raucht, wenn wieder jemand heizt und kocht */
export const SCHLOTE: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = { zollhaus: [[-0.16, 0.44, -0.12]], dreiwasser: [[0.2, 0.36, -0.3], [-0.3, 0.33, 0.32], [0.3, 0.3, 0.32]], fuchsgrund: [[-0.3, 0.26, 0.02], [0.2, 0.22, 0.34]] };
/** Ein Stand am Markt von Dreiwasser, Theke nach +z */
export function bude(nr: number): Modell { const m = new Modell(); m.mal(1.7, () => marktstand(m, 0, 0, 0, ['#b4482f', '#3f6f8f', '#7f9f3f', '#c98a2e'][nr % 4], ['#7f9f3f', '#c98a55', '#d9b35a', '#a8453a'][nr % 4])); return m; }
