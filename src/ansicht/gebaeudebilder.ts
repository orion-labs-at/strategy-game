import type { GebaeudeTyp } from '../werte/gebaeude';
import { Baukasten } from './baukasten';
import { ton } from './farben';

const GLAS = '#b9cfcb', DUNKEL = '#33302b', HOLZ = '#8b6a45';

/** Malt ein fertiges Gebäude, Feldmitte bei (0,0). `zeit` in Sekunden bewegt nur die Ölpumpe. */
export function zeichneGebaeude(c: CanvasRenderingContext2D, typ: GebaeudeTyp, staatsfarbe: string, variante = 0, zeit = 0): void {
  MALER[typ](new Baukasten(c), staatsfarbe, variante, zeit);
}

/** Höhe des Bildes über dem Boden, für Baustellen und Rauch */
export const BILDHOEHE: Record<GebaeudeTyp, number> = {
  sitz: 66, wohnhaus: 32, bauernhof: 30, holzfaeller: 24, steinbruch: 34, erzmine: 48, oelfoerderung: 36, stahlwerk: 58, fabrik: 46, lagerhaus: 26, vorposten: 64,
};

/** Schornsteine, aus denen beim Arbeiten Rauch steigt: u, v, Höhe */
export const SCHLOTE: Partial<Record<GebaeudeTyp, [number, number, number][]>> = {
  stahlwerk: [[-0.3, -0.33, 56], [-0.08, -0.33, 48]],
  fabrik: [[-0.33, -0.33, 45]],
};

const hof = (b: Baukasten, farbe = '#a3946c') =>
  b.flaeche([[-0.46, -0.46, 0], [0.46, -0.46, 0], [0.46, 0.46, 0], [-0.46, 0.46, 0]], farbe);

const MALER: Record<GebaeudeTyp, (b: Baukasten, farbe: string, variante: number, zeit: number) => void> = {
  sitz(b, farbe) {
    const putz = '#e4dac0', stein = '#b7ac94';
    b.schatten(-0.42, -0.42, 0.42, 0.42, 44);
    b.quader(-0.45, -0.45, 0.45, 0.45, 0, 3, stein);
    b.quader(-0.37, -0.37, 0.37, 0.35, 3, 25, putz);
    for (let i = 0; i < 5; i++) for (const h of [7, 16]) {
      const a = -0.3 + i * 0.13;
      if (h === 16 || i !== 2) b.oeffnung('links', 0.352, a, a + 0.055, h, h + 5.5, '#5d6f70');
      b.oeffnung('rechts', 0.372, a, a + 0.055, h, h + 5.5, '#465557');
    }
    b.quader(-0.4, -0.4, 0.4, 0.38, 25, 27.5, ton(putz, -0.08), '#c9bea4');
    // Säulenhalle
    b.quader(-0.17, 0.35, 0.17, 0.44, 3, 4.5, stein);
    b.oeffnung('links', 0.353, -0.05, 0.05, 4, 13, '#4b3a2a');
    for (const u of [-0.14, -0.05, 0.05, 0.14]) b.linie([[u, 0.42, 4], [u, 0.42, 17]], '#f3ecd8', 2.2);
    b.quader(-0.18, 0.35, 0.18, 0.45, 17, 19.5, ton(putz, 0.1));
    b.flaeche([[-0.18, 0.45, 19.5], [0.18, 0.45, 19.5], [0, 0.45, 25]], putz);
    // Turm mit Kupferkuppel
    b.quader(-0.17, -0.17, 0.17, 0.17, 27.5, 35, putz);
    const c = b.c, [x, y] = b.ort(0, 0, 35);
    c.fillStyle = '#6f9b86';
    c.beginPath(); c.ellipse(x, y, 8.6, 4.2, 0, 0, Math.PI); c.ellipse(x, y, 8.6, 9.5, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#8fb8a1';
    c.beginPath(); c.ellipse(x - 2.8, y - 3.4, 2.7, 4.6, 0.35, 0, Math.PI * 2); c.fill();
    b.fahne(0, 0, 62, farbe, 15);
  },

  wohnhaus(b, _farbe, variante) {
    const putz = ['#e2d3ae', '#cfd3bd', '#dcb996'][variante % 3], dach = ['#a34b36', '#8c4a3a', '#6b4b44'][variante % 3];
    b.flaeche([[-0.42, -0.42, 0], [0.42, -0.42, 0], [0.42, 0.42, 0], [-0.42, 0.42, 0]], '#8c9d57');
    b.linie([[-0.42, 0.42, 1.5], [0.42, 0.42, 1.5], [0.42, -0.42, 1.5]], '#5f7a40', 2.6);
    b.schatten(-0.28, -0.24, 0.28, 0.2, 22);
    b.quader(0.12, -0.2, 0.2, -0.12, 14, 30, '#8a5040');
    b.quader(-0.28, -0.24, 0.28, 0.2, 0, 16, putz);
    b.satteldach(-0.28, -0.24, 0.28, 0.2, 16, 28, dach, putz, 'u');
    for (const a of [-0.22, -0.02, 0.15]) b.oeffnung('links', 0.202, a, a + 0.08, 9.5, 14, a === -0.02 ? '#f2d98a' : '#53666a');
    b.oeffnung('links', 0.202, -0.22, -0.14, 3, 7.5, '#53666a');
    b.oeffnung('links', 0.202, 0.15, 0.23, 3, 7.5, '#f2d98a');
    b.oeffnung('links', 0.202, -0.03, 0.06, 0, 7, '#5a3b2b');
    for (const a of [-0.17, 0.05]) for (const h of [3, 9.5]) b.oeffnung('rechts', 0.282, a, a + 0.08, h, h + 4.5, '#43565a');
  },

  bauernhof(b) {
    hof(b, '#9f9158');
    for (let i = 0; i < 6; i++) {
      const v = 0.1 + i * 0.062;
      b.flaeche([[-0.44, v, 0], [0.44, v, 0], [0.44, v + 0.036, 0], [-0.44, v + 0.036, 0]], i % 2 ? '#c8b454' : '#7d9145');
    }
    b.schatten(-0.4, -0.4, 0.12, 0, 18);
    b.zylinder(0.3, -0.24, 0.085, 0, 24, '#c9c2ae');
    b.zylinder(0.3, -0.24, 0.085, 24, 29, '#8c8778', '#8c8778', 0.012);
    b.quader(-0.4, -0.4, 0.12, 0, 0, 12, '#94432f');
    b.satteldach(-0.4, -0.4, 0.12, 0, 12, 23, '#6b6256', '#94432f', 'u');
    b.oeffnung('links', 0.002, -0.22, -0.06, 0, 9, '#54281d');
    b.linie([[-0.22, 0.004, 0], [-0.06, 0.004, 9]], '#e6dcc4', 0.9);
    b.linie([[-0.06, 0.004, 0], [-0.22, 0.004, 9]], '#e6dcc4', 0.9);
    b.oeffnung('rechts', 0.122, -0.26, -0.14, 0, 8, '#3f1f17');
  },

  holzfaeller(b) {
    hof(b, '#98875c');
    b.schatten(-0.38, -0.36, 0.1, 0.04, 14);
    b.quader(-0.38, -0.36, 0.1, 0.04, 0, 10, HOLZ);
    for (const h of [2.5, 5, 7.5]) b.linie([[-0.38, 0.042, h], [0.1, 0.042, h], [0.1, -0.36, h]], ton(HOLZ, -0.35), 0.6);
    b.satteldach(-0.38, -0.36, 0.1, 0.04, 10, 20, '#58684a', HOLZ, 'u');
    b.oeffnung('links', 0.045, -0.2, -0.1, 0, 7, '#40301f');
    // Stammholz im Stapel
    for (const [v, h] of [[0.36, 0], [0.27, 0], [0.18, 0], [0.315, 4], [0.225, 4], [0.27, 8]] as const) {
      b.linie([[-0.3, v, h + 2.4], [0.2, v, h + 2.4]], '#7a5835', 4.6);
      const [x, y] = b.ort(0.2, v, h + 2.4);
      b.c.fillStyle = '#d9b680';
      b.c.beginPath(); b.c.arc(x + 0.6, y, 2.1, 0, Math.PI * 2); b.c.fill();
    }
    b.zylinder(0.32, -0.14, 0.05, 0, 4, '#7a5835', '#d9b680');
  },

  steinbruch(b) {
    hof(b, '#a9a08c');
    b.flaeche([[-0.36, -0.36, 0], [0.14, -0.4, 0], [0.2, -0.02, 0], [-0.3, 0.06, 0]], '#7d766a');
    b.flaeche([[-0.36, -0.36, 0], [0.14, -0.4, 0], [0.1, -0.3, -4], [-0.28, -0.27, -4]], '#5f594f');
    b.quader(-0.22, -0.24, -0.06, -0.1, 0, 5, '#bdb5a5');
    b.quader(0.18, 0.12, 0.34, 0.28, 0, 7, '#c3bbab');
    b.quader(0.02, 0.2, 0.15, 0.34, 0, 6, '#aea696');
    b.quader(0.2, 0.16, 0.31, 0.26, 7, 12, '#cdc5b5');
    b.quader(-0.42, 0.14, -0.18, 0.36, 0, 9, '#8d7a5b');
    b.satteldach(-0.42, 0.14, -0.18, 0.36, 9, 15, '#6d5c48', '#8d7a5b', 'u');
    // Ladebaum
    b.linie([[-0.02, 0.05, 0], [-0.02, 0.05, 32]], '#6b4f33', 2.2);
    b.linie([[-0.02, 0.05, 30], [0.3, 0.22, 27]], '#6b4f33', 1.8);
    b.linie([[-0.02, 0.05, 18], [0.18, 0.156, 28]], '#6b4f33', 1.1);
    b.linie([[0.28, 0.21, 27], [0.28, 0.21, 16]], '#3b362f', 0.7);
    b.quader(0.23, 0.17, 0.33, 0.25, 12.5, 16, '#d6cebe');
  },

  erzmine(b) {
    hof(b, '#9a8a70');
    b.schatten(-0.4, -0.38, 0.02, 0, 18);
    b.quader(-0.4, -0.38, 0.02, 0, 0, 13, '#7b5d4c');
    b.satteldach(-0.4, -0.38, 0.02, 0, 13, 20, '#5b5650', '#7b5d4c', 'v');
    b.oeffnung('links', 0.002, -0.27, -0.12, 0, 9, '#2d2620');
    // Förderturm
    const t = '#4c5555';
    for (const [u, v] of [[0.08, -0.16], [0.32, -0.16], [0.08, 0.08], [0.32, 0.08]] as const) b.linie([[u, v, 0], [0.2 + (u - 0.2) * 0.3, -0.04 + (v + 0.04) * 0.3, 38]], t, 1.8);
    for (const h of [10, 20, 30]) {
      const k = 1 - (h / 38) * 0.7, u0 = 0.2 - 0.12 * k, u1 = 0.2 + 0.12 * k, v1 = -0.04 + 0.12 * k, v0 = -0.04 - 0.12 * k;
      b.linie([[u0, v1, h], [u1, v1, h], [u1, v0, h]], t, 1);
    }
    b.linie([[0.2, -0.04, 38], [-0.14, -0.2, 18]], '#3d4444', 1.2);
    const c = b.c, [x, y] = b.ort(0.2, -0.04, 41);
    c.strokeStyle = '#2f3636'; c.lineWidth = 1.7;
    c.beginPath(); c.arc(x, y, 5.6, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 0.8;
    c.beginPath(); for (let i = 0; i < 4; i++) { const w = i * Math.PI / 4; c.moveTo(x - Math.cos(w) * 5.4, y - Math.sin(w) * 5.4); c.lineTo(x + Math.cos(w) * 5.4, y + Math.sin(w) * 5.4); } c.stroke();
    b.zylinder(-0.12, 0.28, 0.13, 0, 8, '#a9572f', '#c77a49', 0.02);
    b.zylinder(0.08, 0.34, 0.08, 0, 5, '#94492a', '#bd6d3f', 0.02);
  },

  oelfoerderung(b, _farbe, _variante, zeit) {
    hof(b, '#8b7f63');
    b.schatten(-0.38, -0.36, -0.06, -0.06, 14);
    b.zylinder(-0.2, -0.2, 0.15, 0, 15, '#b9b7aa');
    b.zylinder(-0.2, -0.2, 0.152, 9, 11, '#b0402f', '#b0402f');
    b.zylinder(0.16, -0.3, 0.08, 0, 10, '#a5a396');
    b.linie([[-0.08, -0.12, 2], [0.1, 0.1, 2]], '#4a453c', 1.8);
    // Pumpe: Der Balken wippt, solange gefördert wird.
    const w = Math.sin(zeit * 1.9) * 5;
    b.quader(-0.12, 0.14, 0.36, 0.26, 0, 2.5, '#6b6558');
    b.linie([[0.02, 0.2, 2], [0.1, 0.2, 21]], '#3f5a55', 2.2);
    b.linie([[0.18, 0.2, 2], [0.1, 0.2, 21]], '#3f5a55', 2.2);
    b.linie([[-0.18, 0.2, 21 + w], [0.38, 0.2, 21 - w]], '#c2452f', 3.4);
    b.linie([[0.38, 0.2, 24.5 - w], [0.4, 0.2, 17 - w]], '#a5371f', 4);
    b.linie([[0.4, 0.2, 17 - w], [0.4, 0.2, 0]], '#2c2a26', 0.9);
    b.linie([[-0.16, 0.2, 21 + w], [-0.08, 0.2, 6]], '#2f4642', 1.4);
    b.zylinder(-0.08, 0.2, 0.05, 2, 7, '#54605c');
  },

  stahlwerk(b, _farbe, _variante, _zeit) {
    hof(b, '#807a6e');
    const ziegel = '#7f4a3a';
    b.zylinder(-0.3, -0.33, 0.055, 0, 55, ziegel, '#2a211d', 0.04);
    b.zylinder(-0.3, -0.33, 0.045, 46, 49, '#d8cfbb', '#d8cfbb', 0.044);
    b.zylinder(-0.08, -0.33, 0.055, 0, 47, ziegel, '#2a211d', 0.04);
    b.zylinder(-0.08, -0.33, 0.045, 38, 41, '#d8cfbb', '#d8cfbb', 0.044);
    b.schatten(-0.42, -0.24, 0.24, 0.3, 24);
    b.quader(-0.42, -0.24, 0.22, 0.28, 0, 18, '#6c6a67');
    b.satteldach(-0.42, -0.24, 0.22, 0.28, 18, 28, '#4d5254', '#6c6a67', 'u');
    b.quader(-0.32, -0.04, 0.12, 0.08, 26, 31, '#5b6062', '#6d7375');
    for (let i = 0; i < 4; i++) b.oeffnung('links', 0.282, -0.36 + i * 0.15, -0.28 + i * 0.15, 10, 15, i === 1 ? '#f0a24a' : GLAS);
    b.oeffnung('rechts', 0.222, -0.1, 0.14, 0, 13, '#2a1c16');
    b.oeffnung('rechts', 0.225, -0.05, 0.09, 0, 8, '#f08a35');
    b.oeffnung('rechts', 0.228, -0.02, 0.06, 0, 4.5, '#ffd27a');
    b.quader(0.3, -0.36, 0.42, -0.2, 0, 14, '#5d6466');
    b.quader(0.3, 0.3, 0.44, 0.36, 0, 2.5, '#8c98a0'); b.quader(0.31, 0.3, 0.43, 0.36, 2.5, 5, '#9aa6ae');
  },

  fabrik(b) {
    hof(b, '#94897a');
    const ziegel = '#a2553d';
    b.zylinder(-0.33, -0.33, 0.05, 0, 44, '#8b4835', '#2a211d', 0.038);
    b.schatten(-0.4, -0.26, 0.4, 0.3, 18);
    b.quader(-0.4, -0.26, 0.4, 0.3, 0, 14, ziegel);
    for (let i = 0; i < 4; i++) {
      const u0 = -0.4 + i * 0.2, u1 = u0 + 0.2;
      b.flaeche([[u0, 0.3, 14], [u1, 0.3, 14], [u1, 0.3, 22]], ton(ziegel, 0.05));
      b.flaeche([[u0, -0.26, 14], [u0, 0.3, 14], [u1, 0.3, 22], [u1, -0.26, 22]], '#6a655d');
      b.flaeche([[u1, -0.26, 14], [u1, 0.3, 14], [u1, 0.3, 22], [u1, -0.26, 22]], '#9dbab8');
      b.linie([[u1, 0.02, 14], [u1, 0.02, 22]], '#4b534f', 0.6);
    }
    for (let i = 0; i < 4; i++) b.oeffnung('links', 0.302, -0.35 + i * 0.19, -0.25 + i * 0.19, 5, 11, i === 2 ? '#f2d98a' : GLAS);
    b.oeffnung('rechts', 0.402, -0.06, 0.14, 0, 9, DUNKEL);
    b.oeffnung('rechts', 0.404, -0.2, -0.1, 4, 10, '#7f9896');
  },

  lagerhaus(b, farbe) {
    hof(b, '#a19370');
    b.schatten(-0.4, -0.34, 0.36, 0.16, 18);
    b.quader(-0.4, -0.34, 0.36, 0.16, 0, 13, '#a58a5e');
    b.satteldach(-0.4, -0.34, 0.36, 0.16, 13, 23, '#5f7377', '#a58a5e', 'u');
    for (const a of [-0.32, 0.02]) {
      b.oeffnung('links', 0.162, a, a + 0.2, 0, 10, '#4a3c29');
      b.linie([[a + 0.1, 0.165, 0], [a + 0.1, 0.165, 10]], '#7e6743', 0.8);
    }
    b.oeffnung('rechts', 0.362, -0.18, 0, 0, 9, '#3a2f20');
    b.flaeche([[0.363, -0.16, 11], [0.363, -0.02, 11], [0.363, -0.02, 15], [0.363, -0.16, 15]], farbe);
    b.quader(-0.3, 0.26, -0.18, 0.38, 0, 6, '#b8935c'); b.quader(-0.16, 0.28, -0.04, 0.4, 0, 6, '#a9854f'); b.quader(-0.26, 0.28, -0.14, 0.38, 6, 11, '#c5a16a');
    b.zylinder(0.14, 0.32, 0.05, 0, 7, '#4e6a68'); b.zylinder(0.26, 0.3, 0.05, 0, 7, '#8b4a38');
  },

  vorposten(b, farbe) {
    b.flaeche([[-0.4, -0.4, 0], [0.4, -0.4, 0], [0.4, 0.4, 0], [-0.4, 0.4, 0]], '#9b8c63');
    b.schatten(-0.2, -0.2, 0.2, 0.2, 40);
    const zaun = (punkte: [number, number][]) => punkte.forEach(([u, v]) => b.linie([[u, v, 0], [u, v, 7.5]], '#7b5c3a', 2.2));
    zaun(Array.from({ length: 11 }, (_, i) => [-0.4 + i * 0.08, -0.4]));
    zaun(Array.from({ length: 11 }, (_, i) => [-0.4, -0.4 + i * 0.08]));
    for (const [u, v] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) b.linie([[u, v, 0], [u * 0.8, v * 0.8, 24]], '#5f4629', 2.2);
    b.linie([[-0.17, 0.17, 3], [0.14, 0.14, 20]], '#6f5433', 1.2);
    b.linie([[0.17, 0.17, 3], [0.14, -0.14, 20]], '#5a4228', 1.2);
    b.quader(-0.21, -0.21, 0.21, 0.21, 22, 25, '#7f6040');
    b.quader(-0.17, -0.17, 0.17, 0.17, 25, 34, '#92704a');
    b.oeffnung('links', 0.172, -0.11, 0.11, 28, 32, '#2e2a22');
    b.oeffnung('rechts', 0.172, -0.11, 0.11, 28, 32, '#221f19');
    b.flaeche([[-0.22, 0.22, 33.5], [0.22, 0.22, 33.5], [0, 0, 43]], '#5f6e4e');
    b.flaeche([[0.22, -0.22, 33.5], [0.22, 0.22, 33.5], [0, 0, 43]], '#465339');
    zaun(Array.from({ length: 11 }, (_, i): [number, number] => [0.4, -0.4 + i * 0.08]));
    zaun(Array.from({ length: 11 }, (_, i): [number, number] => [-0.4 + i * 0.08, 0.4]).filter(([u]) => Math.abs(u) > 0.1));
    b.fahne(0, 0, 60, farbe, 13);
  },
};

/** Gerüst und Materialstapel. `material` und `fertig` von 0 bis 1. */
export function zeichneBaustelle(c: CanvasRenderingContext2D, typ: GebaeudeTyp, bild: () => void, fertig: number, material: number): void {
  const b = new Baukasten(c), hoehe = BILDHOEHE[typ];
  hof(b, '#a08d63');
  b.flaeche([[-0.36, -0.36, 0], [0.36, -0.36, 0], [0.36, 0.36, 0], [-0.36, 0.36, 0]], '#7f6e4d');
  const auf = fertig * (hoehe + 18);
  if (fertig > 0) {
    c.save();
    c.beginPath();
    c.rect(-40, 18 - auf, 80, auf + 4);
    c.clip();
    bild();
    c.restore();
  }
  const g = Math.min(hoehe * 0.85, 12 + auf), holz = '#b98f57';
  for (const [u, v] of [[-0.4, 0.4], [0, 0.42], [0.42, 0.42], [0.42, 0]] as const) b.linie([[u, v, 0], [u, v, g]], holz, 1.3);
  for (let h = 10; h < g; h += 10) b.linie([[-0.4, 0.4, h], [0.42, 0.42, h], [0.42, 0, h]], ton(holz, -0.12), 1.1);
  const rest = Math.max(0, material - fertig);
  for (let i = 0; i < Math.ceil(rest * 5); i++) b.quader(-0.34 + (i % 3) * 0.13, 0.2, -0.24 + (i % 3) * 0.13, 0.32, Math.floor(i / 3) * 4, Math.floor(i / 3) * 4 + 4, i % 2 ? '#b9b1a1' : '#b48a52');
}
