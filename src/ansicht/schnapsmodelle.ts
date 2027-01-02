import { GLAS, HOLZ, HOLZ_DUNKEL, laterne, LICHT, RUSS, SCHIEFER, STAHL, WEISS, zaun, type P } from './bauteile';
import { ton } from './farben';
import { Modell } from './modell';
import { mensch } from './stadtmodelle';

/* Was die Schnapsideen auf die Karte stellen: Mondrakete, Riesenzwerg und Festzelt. Vorn ist +z. */

const GOLD = '#e6b93a', ERDE = '#a68f66', KANTEN = 12;

/** Plattes Vieleck in der Ebene z und y, `d` dick, für Flossen und Wetterhahn */
function platte(m: Modell, ecken: readonly (readonly [number, number])[], d: number, hex: string, kante = ton(hex, -0.25)): void {
  const mz = ecken.reduce((a, e) => a + e[0], 0) / ecken.length, my = ecken.reduce((a, e) => a + e[1], 0) / ecken.length;
  const vorn = (z: number, y: number): P => [d / 2, y, z], hinten = (z: number, y: number): P => [-d / 2, y, z];
  ecken.forEach(([z, y], i) => {
    const [zz, yy] = ecken[(i + 1) % ecken.length], links = (z - mz) * (yy - my) - (y - my) * (zz - mz) < 0;
    const [a, b, c, e] = links ? [z, y, zz, yy] : [zz, yy, z, y];
    m.dreieck(vorn(mz, my), vorn(a, b), vorn(c, e), hex);
    m.dreieck(hinten(mz, my), hinten(c, e), hinten(a, b), hex);
    m.flaeche(vorn(c, e), vorn(a, b), hinten(a, b), hinten(c, e), kante);
  });
}

/** Runde Hülle aus einzelnen Blechen, jedes in seiner eigenen Farbe */
function mantel(m: Modell, y: number, unten: number, oben: number, h: number, farbe: (blech: number) => string): void {
  for (let k = 0; k < KANTEN; k++) {
    const p = k / KANTEN * Math.PI * 2, q = (k + 1) / KANTEN * Math.PI * 2, bei = (w: number, r: number, hoch: number): P => [Math.sin(w) * r, hoch, Math.cos(w) * r];
    if (oben > 0.001) m.flaeche(bei(p, unten, y), bei(q, unten, y), bei(q, oben, y + h), bei(p, oben, y + h), farbe(k)); else m.dreieck(bei(p, unten, y), bei(q, unten, y), [0, y + h, 0], farbe(k));
  }
}
/** Mitte des Blechs Nummer k, von oben gesehen */
const blech = (k: number): number => (k + 0.5) / KANTEN * Math.PI * 2;

/* ---------- Die Mondrakete ---------- */

const R = 0.16, INNEN = Math.cos(Math.PI / KANTEN), TON = ['#aab3ae', '#98a39f', '#b9bfb6'];
/** Zusammengesucht: meist blankes Blech, dazwischen Kesselrost, Badewanne, Zirkuswagen und Gartentor */
const flickwerk = (saat: number) => (k: number): string => {
  const w = Math.abs(Math.sin((k * 7 + saat * 31) * 12.9898) * 43758.5453) % 1;
  return w < 0.13 ? '#b0603a' : w < 0.24 ? '#e6dcc2' : w < 0.32 ? '#5f8297' : w < 0.4 ? '#7d8a5a' : TON[(k + saat) % 3];
};
/** Aufgesetzter Flicken mit vier Nieten */
function flicken(m: Modell, k: number, y: number, r: number, w: number, h: number, farbe: string): void {
  m.bei(0, 0, 0, blech(k), () => {
    const z = r * INNEN + 0.004;
    m.quader(0, y, z, w, h, 0.012, farbe);
    for (const a of [-1, 1]) for (const b of [0.012, h - 0.02]) m.quader(a * (w / 2 - 0.01), y + b, z + 0.007, 0.008, 0.008, 0.006, ton(farbe, -0.5));
  });
}
const naht = (m: Modell, y: number, r: number, hex = '#5d6a70'): void => { mantel(m, y, r + 0.006, r + 0.006, 0.018, () => hex); };

/** So hoch ist die Rakete mit Wetterhahn */
export const RAKETENHOEHE = 1.68;

/** Düse und Flossen. Jede Flosse war vorher etwas anderes. */
function heck(): Modell {
  const m = new Modell();
  mantel(m, 0, 0.115, 0.07, 0.12, k => k % 2 ? '#3b3f41' : '#4a4f50'); mantel(m, 0.004, 0.0001, 0.1, 0.05, () => '#201d1b');
  mantel(m, 0.1, 0.125, 0.155, 0.22, flickwerk(1)); naht(m, 0.31, 0.157); mantel(m, 0.32, 0.155, R, 0.22, flickwerk(2)); naht(m, 0.53, R);
  flicken(m, 1, 0.37, R, 0.078, 0.11, '#c8a24a'); flicken(m, 10, 0.15, 0.145, 0.07, 0.09, '#8c3b2e');
  for (const [i, f] of ['#b8402e', '#8a6540', '#8f9a98', '#e0b53a'].entries()) m.bei(0, 0, 0, i * Math.PI / 2, () => {
    platte(m, [[0.12, 0.1], [0.12, 0.5], [0.2, 0.44], [0.34, 0.2], [0.37, -0.02], [0.28, 0.02]], 0.022, f);
    // Holzflosse aus der Gartentür: Bretter und Querlatte. Gelbe Flosse vom Bauzaun: schwarze Streifen
    if (i === 1) for (const [z, u, o] of [[0.19, 0.08, 0.43], [0.25, 0.05, 0.33], [0.31, 0.03, 0.23]]) m.quader(0, u, z, 0.027, o - u, 0.006, ton(f, -0.4));
    if (i === 3) for (const k of [0, 1, 2]) m.balken([0, 0.08 + k * 0.1, 0.17], [0, 0.14 + k * 0.1, 0.33 - k * 0.055], 0.027, '#2b2724');
  });
  return m;
}

/** Rumpf mit der Haustür: ein Brettertürchen mit Herz. Die zweite Rakete hat stattdessen Fenster mit Vorhang. */
function rumpf(vorhang: boolean): Modell {
  const m = new Modell();
  mantel(m, 0.548, R, R, 0.25, flickwerk(3)); naht(m, 0.79, R);
  flicken(m, 3, 0.6, R, 0.078, 0.13, '#5f8297'); flicken(m, 9, 0.63, R, 0.078, 0.1, '#b0603a');
  m.bei(0, 0, 0, blech(0), () => {
    const z = R * INNEN + 0.006;
    m.quader(0, 0.565, z, 0.094, 0.19, 0.016, '#6b4a2e');
    for (const a of [-0.027, 0, 0.027]) m.quader(a, 0.572, z + 0.009, 0.024, 0.174, 0.006, a ? HOLZ : ton(HOLZ, 0.12));
    const y = 0.692, o = z + 0.0135, f = '#2a201a';
    m.dreieck([-0.022, y, o], [0, y - 0.028, o], [0.022, y, o], f); m.dreieck([-0.022, y, o], [0, y, o], [-0.011, y + 0.013, o], f); m.dreieck([0, y, o], [0.022, y, o], [0.011, y + 0.013, o], f);
    m.quader(0.032, 0.64, z + 0.014, 0.008, 0.012, 0.01, GOLD);
  });
  if (vorhang) for (const k of [1, 2, 11, 10]) m.bei(0, 0, 0, blech(k), () => {
    const z = R * INNEN + 0.005, o = z + 0.011;
    m.quader(0, 0.625, z, 0.08, 0.115, 0.012, WEISS).leuchtend(1, () => m.flaeche([-0.031, 0.634, o], [0.031, 0.634, o], [0.031, 0.731, o], [-0.031, 0.731, o], LICHT));
    for (const s of [-1, 1]) { const p: P[] = [[s * 0.031, 0.634, o + 0.002], [s * 0.031, 0.731, o + 0.002], [s * 0.003, 0.731, o + 0.002]]; if (s > 0) m.dreieck(p[0], p[1], p[2], '#c2412f'); else m.dreieck(p[2], p[1], p[0], '#c2412f'); }
    m.quader(0, 0.61, z + 0.012, 0.09, 0.012, 0.03, HOLZ).klumpen(-0.02, 0.62, z + 0.016, 0.014, 0.022, '#d2553a', 5).klumpen(0.02, 0.62, z + 0.016, 0.014, 0.022, '#e6b93a', 5);
  });
  return m;
}

/** Kanzel mit Bullauge und Ofenrohr */
function kanzel(): Modell {
  const m = new Modell();
  mantel(m, 0.806, R, 0.15, 0.13, flickwerk(5)); mantel(m, 0.936, 0.15, 0.132, 0.13, k => k % 4 === 1 ? '#b0603a' : '#e6dcc2'); naht(m, 0.928, 0.15, '#b8402e');
  m.bei(0, 0, 0, blech(0), () => {
    const ring = (r: number, z: number, hex: string) => { for (let i = 0; i < 10; i++) { const p = i / 10 * 6.2832, q = (i + 1) / 10 * 6.2832; m.dreieck([0, 0.88, z], [Math.cos(p) * r, 0.88 + Math.sin(p) * r, z], [Math.cos(q) * r, 0.88 + Math.sin(q) * r, z], hex); } };
    m.quader(0, 0.845, 0.146, 0.05, 0.07, 0.02, '#8a7a45'); ring(0.05, 0.162, GOLD);
    m.leuchtend(1, () => ring(0.036, 0.165, LICHT));
    // Der Pilot schaut heraus: Fliegerkappe und Brille
    m.quader(0, 0.848, 0.163, 0.034, 0.03, 0.006, '#5b3d28').quader(0, 0.856, 0.167, 0.024, 0.018, 0.004, '#dfae86').quader(0, 0.866, 0.17, 0.026, 0.007, 0.003, '#2a3338');
  });
  m.bei(0, 0, 0, blech(3), () => m.balken([0, 0.9, 0.13], [0, 0.93, 0.2], 0.03, '#4a4f50').rohr(0, 0.93, 0.2, 0.017, 0.017, 0.14, '#5a6062', 7).rohr(0, 1.075, 0.2, 0.032, 0.004, 0.022, '#3b3f41', 7));
  flicken(m, 11, 0.82, 0.157, 0.072, 0.08, '#c8a24a');
  return m;
}

/** Spitze vom Dachdecker: gedeckt wie ein Kirchturm, mit Kugel und Wetterhahn */
function spitze(): Modell {
  const m = new Modell(), ziegel = ['#b04a33', '#9c3f2c', '#bd5a3f'], ringe = 6, unten = 0.158, h = 0.4;
  for (let i = 0; i < ringe; i++) {
    const r = (t: number) => unten * (1 - t) ** 0.86, y = 1.05 + h * i / ringe;
    mantel(m, y, r(i / ringe) + 0.012, r((i + 1) / ringe), h / ringe, k => ziegel[(k * 2 + i) % 3]);
    mantel(m, y - 0.0005, 0.0001, r(i / ringe) + 0.012, 0.001, () => '#6b2f22');
  }
  m.rohr(0, 1.435, 0, 0.007, 0.006, 0.13, '#8a7a45', 5).klumpen(0, 1.46, 0, 0.026, 0.045, GOLD, 7);
  // Der Hahn steht quer zum Blick, damit man ihn erkennt.
  m.bei(0, 1.555, 0, Math.PI / 2 + 0.3, () => {
    platte(m, [[-0.035, 0], [-0.075, 0.045], [-0.07, 0.085], [-0.045, 0.05], [0.015, 0.045], [0.03, 0.09], [0.052, 0.09], [0.045, 0.03], [0.02, 0]], 0.012, GOLD);
    platte(m, [[0.03, 0.09], [0.034, 0.108], [0.042, 0.098], [0.05, 0.106], [0.05, 0.09]], 0.012, '#c2412f'); platte(m, [[0.05, 0.078], [0.07, 0.072], [0.05, 0.066]], 0.01, '#d9742e');
  });
  return m;
}

/** Die Rakete in Baustufen, von unten nach oben. Zusammen sind sie die ganze Rakete, unten bei 0. */
export const raketenteile = (vorhang = false): Modell[] => [heck(), rumpf(vorhang), kanzel(), spitze()];

/** Leere Blechtonne als Zusatzschub. Helle Flächen nehmen die Farbe der einzelnen Tonne an. */
export function blechtonne(): Modell {
  const m = new Modell().rohr(0, 0, 0, 0.068, 0.068, 0.26, WEISS, 9, '#d6cfbd');
  for (const y of [0.01, 0.12, 0.23]) m.rohr(0, y, 0, 0.073, 0.073, 0.018, '#b9b09c', 9, '');
  return m.rohr(0, -0.035, 0, 0.045, 0.025, 0.036, '#4a4f50', 8).rohr(0, 0.26, 0, 0.05, 0.002, 0.05, '#a39a86', 9);
}
/** Lack der vier Tonnen und ihr Platz am Rumpf */
export const TONNEN = ['#c8553a', '#e0b53a', '#7d9a63', '#7fa3b8'], TONNENKREIS = 0.215;

/** Feuerstrahl, Spitze unten. `innen` ist der helle Kern. */
export function strahl(innen: boolean): Modell {
  const m = new Modell(), kegel = (x: number, z: number, r: number, l: number) => { const f = innen ? ['#fff3c4', '#ffdf7a'] : ['#ff9a2e', '#f0561f']; m.rohr(x, -l * 0.4, z, r * 0.72, r, l * 0.4, f[0], 8, '').rohr(x, -l, z, 0.0004, r * 0.72, l * 0.6, f[1], 8, ''); }, g = innen ? 0.55 : 1;
  kegel(0, 0, 0.115 * g, 1.1 * g);
  for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + i * Math.PI / 2; kegel(Math.sin(w) * TONNENKREIS, Math.cos(w) * TONNENKREIS, 0.045 * g, 0.34 * g); }
  return m;
}

/** Vierzackiger Stern, dem Betrachter zugewandt */
export function blinkstern(): Modell {
  const m = new Modell(), ecke = (i: number): P => { const r = i % 2 ? 0.09 : 0.5, w = i * Math.PI / 4; return [Math.sin(w) * r, Math.cos(w) * r, 0]; };
  for (let i = 0; i < 8; i++) m.dreieck([0, 0, 0], ecke(i + 1), ecke(i), '#fff6cf');
  return m;
}

/** Runder Fleck festgetretener Erde. Darauf steht jedes dieser Bilder. */
const platz = (m: Modell, hex = ERDE): Modell => m.rohr(0, -0.3, 0, 0.5, 0.475, 0.315, ton(hex, -0.15), 18, hex);
/** Höhe der Rampe, auf der die Rakete steht */
export const RAMPE = 0.15;

/** Startplatz mit Gerüst, Kran, Schuppen und Mannschaft. Nach dem Start ist alles angekokelt und das Gerüst steht schief. */
export function startplatz(danach: boolean): Modell {
  const m = platz(new Modell()), holz = danach ? ton(HOLZ, -0.5) : HOLZ, dunkel = danach ? '#2f2720' : HOLZ_DUNKEL, tx = -0.33, tz = -0.1, b = 0.08;
  if (danach) m.rohr(0, 0.014, 0, 0.4, 0.36, 0.004, '#4a4034', 14).rohr(0, 0.017, 0, 0.27, 0.22, 0.004, '#2c2621', 12);
  // Rampe aus Bohlen
  for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) m.quader(x, 0.01, z, 0.05, 0.11, 0.05, dunkel);
  for (let i = -3; i <= 3; i++) m.quader(i * 0.078, 0.115, 0, 0.07, 0.03, 0.54 - (i % 2 ? 0.03 : 0), danach ? ton('#3a3029', (i % 3) * 0.06) : ton(holz, i % 2 ? 0.08 : -0.06));
  // Turm: vier Pfosten, Streben, Bühnen und Leiter. `s` neigt ihn vom Feuer weg.
  const s = danach ? -0.16 : 0, an = (x: number, y: number, z: number): P => [tx + x + s * y * y, y, tz + z], oben = 1.5;
  for (const [x, z] of [[-b, -b], [b, -b], [-b, b], [b, b]]) for (let i = 0; i < 4; i++) m.balken(an(x, 0.01 + i * oben / 4, z), an(x, 0.01 + (i + 1) * oben / 4, z), 0.022, dunkel);
  for (let i = 0; i < 4; i++) {
    const u = 0.02 + i * oben / 4, o = u + oben / 4, d = i % 2 ? -b : b, [x, , z] = an(0, o, 0);
    m.balken(an(d, u, b), an(-d, o, b), 0.012, holz).balken(an(b, u, d), an(b, o, -d), 0.012, holz).balken(an(-b, u, -d), an(-b, o, d), 0.012, holz).quader(x, o - 0.012, z, 0.2, 0.014, 0.2, ton(holz, 0.1));
    if (!danach && i < 3 && i !== 1) m.quader(tx + 0.13, o - 0.01, tz + 0.05, 0.13, 0.012, 0.06, ton(holz, 0.18));
  }
  for (const a of [-0.02, 0.02]) m.balken(an(a, 0.01, b + 0.02), an(a, oben, b + 0.02), 0.008, holz);
  for (let i = 1; i < 22; i++) { const [x, y, z] = an(0, i * 0.068, b + 0.02); m.quader(x, y, z, 0.045, 0.007, 0.007, holz); }
  // Kranarm, daran hängt vorn das nächste Teil
  const [kx, , kz] = an(0, oben, 0);
  m.balken([kx, oben, kz], [kx, oben + 0.17, kz], 0.024, dunkel).balken([kx, oben + 0.05, kz - 0.1], [kx, oben + 0.17, kz + 0.36], 0.02, holz).balken([kx, oben + 0.165, kz + 0.34], [kx, 0.99, kz + 0.34], 0.006, '#d8cfb8');
  m.leuchtend(2, () => m.quader(kx, oben + 0.17, kz, 0.03, 0.03, 0.03, '#e0402c'));
  if (danach) m.balken([kx, 0.99, kz + 0.34], [kx + 0.03, 0.96, kz + 0.34], 0.014, STAHL);
  else m.balken([kx - 0.05, 0.985, kz + 0.34], [kx + 0.05, 0.985, kz + 0.34], 0.012, STAHL).quader(kx, 0.86, kz + 0.34, 0.1, 0.12, 0.012, '#b0603a').quader(kx, 0.88, kz + 0.341, 0.07, 0.05, 0.013, '#aab3ae');
  // Schuppen mit Ofenrohr
  m.bei(0.33, 0, -0.27, -0.35, () => {
    m.quader(0, 0.01, 0, 0.19, 0.13, 0.15, danach ? ton('#7a5a3c', -0.35) : '#7a5a3c').satteldach(0, 0.14, 0, 0.19, 0.07, 0.15, SCHIEFER, danach ? '#4a3626' : '#6b4c31', 0.018).quader(-0.04, 0.01, 0.077, 0.05, 0.1, 0.006, '#4a3524').fenster(0, 0.0755, 0.045, 0.045, 1, 0.065, 0.045, 0.045, LICHT);
    m.rohr(0.06, 0.17, -0.03, 0.013, 0.013, 0.1, '#4a4f50', 6);
  });
  // Übrig gebliebenes: Tonnen, Blechstapel, Wegweiser nach oben
  for (const [x, z, f] of [[0.4, 0.0, '#c8553a'], [0.36, 0.09, '#5f8297'], [0.43, 0.1, '#7d8a5a']] as const) m.rohr(x, 0.012, z, 0.036, 0.036, 0.09, danach ? ton(f, -0.4) : f, 8, ton(f, -0.25));
  m.bei(-0.1, 0, 0.37, 0.4, () => { for (let i = 0; i < 4; i++) m.quader(i * 0.006, 0.012 + i * 0.012, 0, 0.14, 0.009, 0.09, TON[i % 3]); });
  m.bei(-0.3, 0, 0.3, 0.25, () => { m.quader(0, 0.01, 0, 0.018, 0.25, 0.018, holz).quader(0, 0.17, 0.012, 0.12, 0.13, 0.012, GOLD).quader(0, 0.185, 0.0195, 0.022, 0.06, 0.004, '#23241f'); m.dreieck([-0.036, 0.236, 0.0215], [0.036, 0.236, 0.0215], [0, 0.286, 0.0215], '#23241f'); });
  if (danach) { mensch(m, 0.12, 0.4, '#6f7a80'); mensch(m, 0.05, 0.42, '#7a4c33'); return m; }
  // Tisch mit Bauplan und Kaffeekanne
  m.quader(0.2, 0.075, 0.36, 0.12, 0.01, 0.07, holz).quader(0.15, 0.01, 0.36, 0.01, 0.066, 0.06, dunkel).quader(0.25, 0.01, 0.36, 0.01, 0.066, 0.06, dunkel).quader(0.185, 0.085, 0.36, 0.07, 0.002, 0.05, '#dfe8ea').rohr(0.24, 0.085, 0.355, 0.014, 0.01, 0.03, '#4f7a86', 7);
  for (const [x, z, f] of [[0.2, 0.42, '#5b6f7a'], [0.29, 0.31, '#7a4c33'], [0.06, 0.34, '#6f7a52'], [-0.2, 0.4, '#94452f']] as const) mensch(m, x, z, f);
  m.bei(tx + 0.03, 0.76, tz + 0.05, 0, () => mensch(m, 0, 0, '#c98a55'));
  laterne(m, 0.3, 0.2, 0.26);
  return m;
}

/** Angler am Ufer. Er möchte wissen, ob er sie behalten darf. Die Rute zeigt nach +z. */
export function angler(): Modell {
  const m = new Modell();
  mensch(m, 0, 0, '#5b6f4a');
  return m.quader(0, 0.104, 0.004, 0.044, 0.006, 0.044, '#8a7a45').balken([0.012, 0.055, 0.012], [0.02, 0.19, 0.24], 0.006, HOLZ).balken([0.02, 0.19, 0.24], [0.02, 0.0, 0.27], 0.0025, WEISS).rohr(-0.05, 0.02, 0.02, 0.014, 0.018, 0.03, '#7f8f92', 7).quader(0.05, 0.02, -0.02, 0.05, 0.03, 0.03, '#8c4a32');
}

/** Ausflugsdampfer für die Rundfahrt um die Spitze, mit Markise und bunten Lampen. Bug nach +z */
export function ausflugsboot(): Modell {
  const m = new Modell(), form: [number, number][] = [[-0.05, -0.2], [0.05, -0.2], [0.064, -0.1], [0.06, 0.1], [0, 0.23], [-0.06, 0.1], [-0.064, -0.1]];
  form.forEach(([x, z], i) => { const [a, b] = form[(i + 1) % form.length]; m.flaeche([a, -0.03, b], [x, -0.03, z], [x, 0.035, z], [a, 0.035, b], '#f0e8d4').flaeche([a, 0.018, b], [x, 0.018, z], [x * 1.02, 0.028, z * 1.01], [a * 1.02, 0.028, b * 1.01], '#b8402e'); m.dreieck([0, 0.035, 0], [a, 0.035, b], [x, 0.035, z], '#9a7a52'); });
  for (const x of [-0.045, 0.045]) for (const z of [-0.09, 0.07]) m.quader(x, 0.035, z, 0.006, 0.075, 0.006, WEISS);
  for (let i = 0; i < 6; i++) m.quader(0, 0.11, -0.095 + i * 0.032, 0.115, 0.008, 0.032, i % 2 ? WEISS : '#4f7a86');
  m.quader(0, 0.035, -0.145, 0.07, 0.07, 0.06, WEISS).fenster(0, -0.115, -0.018, 0.018, 2, 0.06, 0.022, 0.026, GLAS, '').rohr(0, 0.105, -0.15, 0.014, 0.014, 0.05, '#b8402e', 7, RUSS);
  for (const [x, z, f] of [[-0.02, -0.04, '#94452f'], [0.022, 0.0, '#5b6f7a'], [-0.016, 0.05, '#c98a55']] as const) m.bei(0, 0.014, 0, 0, () => mensch(m, x, z, f));
  m.leuchtend(2, () => { for (let i = 0; i < 5; i++) for (const x of [-0.06, 0.06]) m.quader(x, 0.098, -0.08 + i * 0.036, 0.009, 0.009, 0.009, LAMPEN[i % 4]); });
  return m;
}

/* ---------- Der Riesenzwerg ---------- */

/** Höhe von der Straße bis zum Zipfel. Kein Kirchturm im Spiel ist höher. */
export const ZWERGHOEHE = 1.86;
/** Wo er auf dem Feld des Rathauses steht: links vorn am Markt */
export const ZWERGPLATZ = { x: -0.345, z: 0.215 } as const;

/** Sein Sockel steht über den alten Giebelhäusern oder über der Baulücke. In der neuen Stadt rückt er vor das Kaufhaus, mitten auf die breite Straße. */
export function riesenzwerg(neu = false): Modell {
  const m = new Modell(), haut = '#e3ad85', blau = '#3f74ad', rot = '#cf2a1e', bart = '#f6f1e4', { x: sx } = ZWERGPLATZ, vorn = ZWERGPLATZ.z + 0.225, tief = neu ? 0.31 : 0.45, sz = vorn - tief / 2, fuss = 0.47;
  m.quader(sx, 0.02, sz, 0.31, 0.06, tief, '#a59c88').quader(sx, 0.08, sz, 0.29, 0.35, tief - 0.02, '#c9bda2').quader(sx, 0.43, sz, 0.31, 0.04, tief, '#ddd2b8').quader(sx, 0.2, vorn - 0.008, 0.16, 0.1, 0.006, GOLD).quader(sx, 0.2, vorn - 0.0045, 0.13, 0.012, 0.002, '#7a6430').quader(sx, 0.235, vorn - 0.0045, 0.1, 0.012, 0.002, '#7a6430').quader(sx, 0.265, vorn - 0.0045, 0.13, 0.012, 0.002, '#7a6430');
  for (let i = 0; i < 6; i++) m.klumpen(sx - 0.125 + i * 0.05, 0.02, vorn + 0.01, 0.024, 0.05, ['#c2412f', '#6f9440', GOLD][i % 3], 5);
  m.bei(sx, fuss, sz, 0.24, () => {
    // Stiefel und Hose
    for (const s of [-1, 1]) m.quader(s * 0.068, 0, 0.028, 0.095, 0.055, 0.16, '#4a3222').klumpen(s * 0.068, 0.012, 0.09, 0.05, 0.075, '#5b3d28', 7).rohr(s * 0.066, 0.05, 0, 0.055, 0.062, 0.12, '#6f7a52', 8, '');
    // Kittel mit Gürtel
    m.rohr(0, 0.14, 0, 0.158, 0.165, 0.1, blau, 12, '').rohr(0, 0.24, 0, 0.17, 0.17, 0.04, '#3a2a1c', 12, '').rohr(0, 0.28, 0, 0.165, 0.11, 0.2, blau, 12).quader(0, 0.238, 0.168, 0.06, 0.044, 0.012, GOLD).quader(0, 0.249, 0.174, 0.034, 0.022, 0.006, '#3a2a1c');
    // Arme: rechts der Spaten, links die Laterne
    m.balken([-0.125, 0.43, 0.01], [-0.2, 0.3, 0.07], 0.068, blau).balken([-0.2, 0.3, 0.07], [-0.195, 0.345, 0.14], 0.058, blau).klumpen(-0.195, 0.325, 0.155, 0.034, 0.06, haut, 7);
    m.balken([-0.197, 0.02, 0.165], [-0.197, 0.64, 0.165], 0.022, HOLZ).quader(-0.197, 0.63, 0.165, 0.08, 0.02, 0.022, HOLZ_DUNKEL).quader(-0.197, 0, 0.165, 0.085, 0.12, 0.014, '#8f9a9c').quader(-0.197, 0.12, 0.165, 0.05, 0.02, 0.018, STAHL);
    m.balken([0.125, 0.43, 0.01], [0.2, 0.31, 0.08], 0.068, blau).balken([0.2, 0.31, 0.08], [0.19, 0.3, 0.14], 0.058, blau).klumpen(0.19, 0.275, 0.155, 0.034, 0.06, haut, 7);
    m.balken([0.19, 0.28, 0.16], [0.19, 0.24, 0.165], 0.008, STAHL).quader(0.19, 0.145, 0.165, 0.06, 0.012, 0.06, '#39423f').leuchtend(1, () => m.quader(0.19, 0.157, 0.165, 0.044, 0.065, 0.044, LICHT)).quader(0.19, 0.222, 0.165, 0.062, 0.02, 0.062, '#39423f');
    // Kopf, Bart und Nase
    m.klumpen(0, 0.44, 0, 0.135, 0.28, haut, 12);
    m.rohr(0, 0.27, 0.085, 0.012, 0.075, 0.13, bart, 9, '').rohr(0, 0.4, 0.07, 0.085, 0.118, 0.11, bart, 10, '').rohr(0, 0.51, 0.045, 0.122, 0.1, 0.055, bart, 10);
    for (const s of [-1, 1]) m.balken([s * 0.012, 0.565, 0.15], [s * 0.095, 0.535, 0.115], 0.04, '#fffaf0').quader(s * 0.05, 0.622, 0.119, 0.026, 0.03, 0.012, '#23241f').quader(s * 0.046, 0.636, 0.126, 0.009, 0.009, 0.004, '#ffffff').balken([s * 0.026, 0.664, 0.127], [s * 0.08, 0.672, 0.108], 0.018, bart).klumpen(s * 0.135, 0.57, 0, 0.03, 0.07, haut, 6).klumpen(s * 0.084, 0.565, 0.098, 0.024, 0.036, '#dd8a6e', 6);
    m.klumpen(0, 0.572, 0.148, 0.038, 0.066, '#d9705a', 8);
    // Zipfelmütze, genormt
    m.rohr(0, 0.675, -0.004, 0.158, 0.158, 0.05, ton(rot, -0.18), 14, '').rohr(0, 0.72, -0.004, 0.15, 0.105, 0.2, rot, 14, '').rohr(0, 0.92, -0.004, 0.105, 0.05, 0.24, rot, 12, '').rohr(0, 1.16, -0.004, 0.05, 0.0005, 0.22, rot, 10);
  });
  return m;
}

/** Türme der Rathäuser: Mitte, Breite und Höhe, ab der die neuen Stockwerke aufsetzen. Ohne Angabe gilt Bonn mit seinem Hochbau. */
const TURM: Record<number, { o: number; wand: string }> = { 0: { o: 0.83, wand: '#ecdcb6' }, 1: { o: 0.67, wand: '#e2d5bb' }, 2: { o: 0.85, wand: '#d8cdb8' }, 3: { o: 0.89, wand: '#b5644a' }, 4: { o: 0.77, wand: '#e8d2a6' } };
/** Aufgestocktes Rathaus: neue Geschosse über der alten Haube, damit es wieder höher ist als der Zwerg. -1 ist Bonn. In der neuen Stadt wächst das Stadthaus oder das Hochhaus, mit flachem Dach. */
export function aufstockung(variante: number, neu: 'stadthaus' | 'hochhaus' | null = null): Modell {
  const m = new Modell(), t = neu ? null : TURM[variante], [x, z, w, d, o] = neu === 'hochhaus' ? [-0.31, -0.28, 0.25, 0.24, 1.036] : neu ? [-0.31, -0.34, 0.27, 0.19, 0.556] : t ? [-0.2, -0.12, 0.25, 0.25, t.o] : [-0.32, -0.24, 0.27, 0.33, 0.66], wand = ton(t?.wand ?? '#efe9da', 0.3), first = neu ? 1.9 : 1.62, stock = Math.max(2, Math.round((first - o) / 0.4)), h = (first - o) / stock;
  for (let i = 0; i < stock; i++) {
    const y = o + i * h;
    m.quader(x, y, z, w, h, d, wand).quader(x, y - 0.012, z, w + 0.035, 0.026, d + 0.035, '#cbb998');
    m.bei(x, 0, z, 0, () => { for (let s = 0; s < 4; s++) { const tief = (s % 2 ? w : d) / 2, breit = (s % 2 ? d : w) / 2 - 0.055; m.fenster(s, tief, -breit, breit, 2, y + h * 0.3, 0.05, h * 0.42, LICHT, '#f4ecd8'); } });
  }
  m.quader(x, first, z, w + 0.05, 0.03, d + 0.05, '#cbb998');
  if (!neu) m.helm(x, first + 0.03, z, w + 0.05, 0.3, '#b04a33', d + 0.05);
  // Die Gerüststangen stehen noch.
  for (const s of [-1, 1]) m.balken([x + s * (w / 2 + 0.035), o - 0.04, z + d / 2 + 0.035], [x + s * (w / 2 + 0.035), first + 0.02, z + d / 2 + 0.035], 0.012, HOLZ);
  for (let i = 1; i <= stock; i++) m.balken([x - w / 2 - 0.05, o + i * h - 0.09, z + d / 2 + 0.035], [x + w / 2 + 0.05, o + i * h - 0.09, z + d / 2 + 0.035], 0.012, HOLZ);
  const mast = first + (neu ? 0.02 : 0.3);
  m.rohr(x, mast, z, 0.007, 0.005, 0.24, '#d8d2c0', 5);
  for (const s of [1, -1]) { const f = (a: number, b: number, hex: string) => s > 0 ? m.flaeche([x, a, z + 0.003], [x + 0.17, a, z + 0.003], [x + 0.17, b, z + 0.003], [x, b, z + 0.003], hex) : m.flaeche([x + 0.17, a, z - 0.003], [x, a, z - 0.003], [x, b, z - 0.003], [x + 0.17, b, z - 0.003], hex); f(mast + 0.12, mast + 0.17, GOLD); f(mast + 0.17, mast + 0.22, '#c2412f'); }
  return m;
}

/* ---------- Festzelt ---------- */

const LAMPEN = ['#d43a1e', '#e0a021', '#4c9a2c', '#2f7fc4'];
/** Lichterkette zwischen zwei Punkten. Sie hängt durch. */
function kette(m: Modell, a: P, b: P, n: number, durch = 0.05): void {
  const p = (i: number): P => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * durch, a[2] + (b[2] - a[2]) * t]; };
  for (let i = 0; i < n; i++) m.balken(p(i), p(i + 1), 0.004, '#4a4338');
  m.leuchtend(2, () => { for (let i = 1; i < n; i++) { const [x, y, z] = p(i); m.quader(x, y - 0.02, z, 0.017, 0.02, 0.017, LAMPEN[i % 4]); } });
}

/** Festzelt mit gestreiftem Dach, Biertischen und Lichterketten. `farbe` sind die Streifen. */
export function festzelt(farbe: string): Modell {
  const m = platz(new Modell(), '#b9a880'), z0 = -0.2, w = 0.74, t = 0.36, u = 0.19, o = 0.38, bahnen = 10;
  // Dach und Rückwand in Bahnen, vorn mit Zacken
  for (let i = 0; i < bahnen; i++) {
    const a = -w / 2 + w * i / bahnen, b = a + w / bahnen, f = i % 2 ? WEISS : farbe, v = z0 + t / 2, n = z0 - t / 2, mitte = (a + b) / 2;
    m.flaeche([a, u, v + 0.03], [b, u, v + 0.03], [b, o, z0], [a, o, z0], f).flaeche([b, u, n - 0.02], [a, u, n - 0.02], [a, o, z0], [b, o, z0], f).flaeche([b, 0.015, n], [a, 0.015, n], [a, u, n], [b, u, n], f);
    m.dreieck([a, u, v + 0.031], [mitte, u - 0.038, v + 0.031], [b, u, v + 0.031], i % 2 ? farbe : WEISS);
  }
  for (const s of [-1, 1]) {
    const x = s * w / 2, v = z0 + t / 2, n = z0 - t / 2, p: P[] = [[x, 0.015, v], [x, 0.015, n], [x, u, n], [x, u, v]], g: P[] = [[x, u, v + 0.03], [x, u, n - 0.02], [x, o, z0]];
    if (s > 0) { m.flaeche(p[0], p[1], p[2], p[3], WEISS); m.dreieck(g[0], g[1], g[2], farbe); } else { m.flaeche(p[1], p[0], p[3], p[2], WEISS); m.dreieck(g[1], g[0], g[2], farbe); }
    m.quader(x - s * 0.02, 0.36, z0, 0.008, 0.2, 0.008, HOLZ);
    for (const q of [1, -1]) { const e: P[] = [[x - s * 0.02, 0.555, z0 + q * 0.002], [x - s * 0.02, 0.475, z0 + q * 0.002], [x - s * 0.02 + 0.12, 0.515, z0 + q * 0.002]]; if (q > 0) m.dreieck(e[1], e[2], e[0], farbe); else m.dreieck(e[0], e[2], e[1], farbe); }
  }
  // Innen warm beleuchtet, davor Theke mit Fässern
  m.leuchtend(1, () => m.flaeche([-w / 2 + 0.02, 0.02, z0 - t / 2 + 0.01], [w / 2 - 0.02, 0.02, z0 - t / 2 + 0.01], [w / 2 - 0.02, u, z0 - t / 2 + 0.01], [-w / 2 + 0.02, u, z0 - t / 2 + 0.01], '#e0b05a'));
  m.quader(0, 0.015, -0.13, 0.44, 0.08, 0.06, HOLZ).quader(0, 0.095, -0.13, 0.46, 0.01, 0.075, HOLZ_DUNKEL);
  const fass = (x: number, y: number, z: number, r: number, h: number) => { m.rohr(x, y, z, r * 0.84, r, h / 2, '#96683a', 9, '').rohr(x, y + h / 2, z, r, r * 0.84, h / 2, '#96683a', 9, '#b98a52').rohr(x, y + h * 0.18, z, r * 0.95, r * 0.98, h * 0.09, '#3f3a33', 9, '').rohr(x, y + h * 0.73, z, r * 0.98, r * 0.95, h * 0.09, '#3f3a33', 9, ''); };
  fass(-0.12, 0.105, -0.13, 0.034, 0.06); fass(0.1, 0.105, -0.13, 0.034, 0.06); fass(0.41, 0.015, 0.02, 0.05, 0.1); fass(0.33, 0.015, 0.045, 0.045, 0.09);
  // Tische, Bänke, Krüge und Gäste
  const leute = ['#94452f', '#5b6f7a', '#6f7a52', '#c98a55', '#7a4c33', '#4f7a86'];
  for (const [i, x] of [-0.25, 0, 0.25].entries()) for (const [j, z] of [0.12, 0.3].entries()) {
    if (i !== 1 && j === 1 && x > 0) continue;
    m.quader(x, 0.072, z, 0.19, 0.009, 0.05, ton(HOLZ, 0.15)).quader(x - 0.075, 0.015, z, 0.008, 0.058, 0.04, HOLZ_DUNKEL).quader(x + 0.075, 0.015, z, 0.008, 0.058, 0.04, HOLZ_DUNKEL);
    for (const s of [-1, 1]) m.quader(x, 0.04, z + s * 0.052, 0.19, 0.007, 0.026, HOLZ);
    for (let k = 0; k < 4; k++) {
      const a = x - 0.066 + k * 0.044, s = k % 2 ? 1 : -1;
      m.quader(a, 0.081, z + s * 0.011, 0.014, 0.02, 0.014, '#e6a92e').quader(a, 0.101, z + s * 0.011, 0.016, 0.007, 0.016, '#fffaf0');
      if ((i * 3 + j * 5 + k) % 5) m.bei(0, 0.012, 0, 0, () => mensch(m, a, z + s * 0.054, leute[(i * 2 + j + k) % 6]));
    }
  }
  mensch(m, 0.33, 0.24, WEISS); m.quader(0.33, 0.08, 0.262, 0.05, 0.024, 0.012, '#e6a92e').quader(0.33, 0.104, 0.262, 0.052, 0.007, 0.014, '#fffaf0');
  zaun(m, -0.32, 0.36, -0.12, 0.43, 4, HOLZ, 0.06); zaun(m, 0.12, 0.43, 0.3, 0.37, 4, HOLZ, 0.06);
  // Maste mit Lichterketten
  const mast: [number, number][] = [[-0.42, 0.06], [-0.3, 0.36], [0.3, 0.37], [0.42, 0.1]], hoch = 0.33;
  for (const [x, z] of mast) m.quader(x, 0.015, z, 0.013, hoch, 0.013, HOLZ_DUNKEL);
  for (let i = 1; i < 4; i++) kette(m, [mast[i - 1][0], hoch, mast[i - 1][1]], [mast[i][0], hoch, mast[i][1]], i === 2 ? 11 : 7);
  for (const i of [1, 2]) kette(m, [mast[i][0] * 0.35, o, z0], [mast[i][0], hoch, mast[i][1]], 10, 0.07);
  return m;
}
/** Wo der große Krug auf dem Zelt sitzt */
export const KRUGHOEHE = 0.36;

/** Maßkrug, größer als jeder Gast. Er dreht sich auf dem Dach. */
export function masskrug(): Modell {
  const m = new Modell(), r = 0.088;
  for (let k = 0; k < 10; k++) { const p = k / 10 * 6.2832, q = (k + 1) / 10 * 6.2832; m.flaeche([Math.sin(p) * r, 0.03, Math.cos(p) * r], [Math.sin(q) * r, 0.03, Math.cos(q) * r], [Math.sin(q) * r, 0.22, Math.cos(q) * r], [Math.sin(p) * r, 0.22, Math.cos(p) * r], k % 2 ? '#e8ab2c' : '#f3c451'); }
  m.rohr(0, 0, 0, r * 0.9, r * 1.04, 0.03, '#d8d2c0', 10).klumpen(0, 0.2, 0, r * 1.2, 0.09, '#fffaf0', 10).klumpen(0.05, 0.22, 0.03, 0.045, 0.075, '#fffaf0', 7).klumpen(-0.04, 0.225, -0.03, 0.05, 0.075, '#fffaf0', 7);
  const g: P[] = [[r * 0.9, 0.18, 0], [r + 0.055, 0.17, 0], [r + 0.065, 0.11, 0], [r + 0.045, 0.06, 0], [r * 0.9, 0.055, 0]];
  for (let i = 1; i < g.length; i++) m.balken(g[i - 1], g[i], 0.026, '#e6dcc2');
  return m;
}
/** Streifen der Zelte je Stadt */
export const ZELTFARBE: Record<string, string> = { München: '#3f7fb5', Köln: '#c2412f', Hamburg: '#2f7f6a' };
