import { Vector3 } from 'three';
import { HOLZ, HOLZ_DUNKEL, LICHT, RUSS, STAHL, WEISS, type P } from './bauteile';
import { ton } from './farben';
import { Modell } from './modell';

/* Easter Eggs als kleine Modelle. Vorn ist +z, dort steht in der Grundstellung die Kamera, ein wenig nach +x versetzt.
   Alles bleibt auf seinem Feld und flach genug, dass ein Klick darauf auch dieses Feld trifft. */

/** Höhe des Bodens neben der Feldmitte, gemessen von der Feldmitte aus */
export type Hang = (x: number, z: number) => number;
/** Drehung, bei der ein Modell in der Grundstellung genau von der Seite zu sehen ist */
export const SEITLICH = 0.32;

type Ring = readonly [x: number, y: number, z: number, r: number];
/** Schlauch durch die Ringe, für alles Runde: Fass, Rüssel, Bauch. `farbe` bekommt den Abschnitt und wie weit die Fläche nach oben zeigt, von -1 bis 1, dazu ihre Nummer im Ring. */
export function schlauch(m: Modell, ringe: readonly Ring[], farbe: string | ((i: number, oben: number, k: number) => string), n = 9): void {
  const ort = ringe.map(([x, y, z]) => new Vector3(x, y, z)), punkte = ringe.map(([, , , r], i) => {
    const t = ort[Math.min(ort.length - 1, i + 1)].clone().sub(ort[Math.max(0, i - 1)]).normalize(), quer = Math.abs(t.z) > 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
    const hoch = quer.clone().cross(t).normalize(), breit = t.clone().cross(hoch).normalize();
    return Array.from({ length: n }, (_, k): P => { const w = k / n * Math.PI * 2; return ort[i].clone().addScaledVector(hoch, Math.cos(w) * r).addScaledVector(breit, Math.sin(w) * r).toArray(); });
  });
  const f = (i: number, k: number): string => typeof farbe === 'string' ? farbe : farbe(i, Math.cos((k + 0.5) / n * Math.PI * 2) * (ringe[0][2] === ringe.at(-1)![2] ? 1 : -1), k);
  for (let i = 0; i + 1 < ringe.length; i++) for (let k = 0; k < n; k++) { const l = (k + 1) % n; m.flaeche(punkte[i][k], punkte[i][l], punkte[i + 1][l], punkte[i + 1][k], f(i, k)); }
  for (const [i, s] of [[0, 1], [ringe.length - 1, -1]] as const) for (let k = 0; k < n; k++) { const a = punkte[i][k], b = punkte[i][(k + 1) % n], c = ort[i].toArray(); if (s > 0) m.dreieck(b, a, c, f(i, k)); else m.dreieck(a, b, c, f(i, k)); }
}

/** Fläche, die sich an den Boden schmiegt: Pfütze oder Sand. Wo es steil wird, etwa am Ufer, hört sie früher auf. */
export function fleck(m: Modell, h: Hang, x: number, z: number, rand: readonly (readonly [number, number])[], hoch: number, hex: string, mitte = hex): void {
  const auf = (dx: number, dz: number): P => [x + dx, h(x + dx, z + dz) + hoch, z + dz], c = auf(0, 0), weit = rand.map(([a, b]) => { let k = 1; while (k > 0.2 && Math.abs(auf(a * k, b * k)[1] - c[1]) > 0.045) k -= 0.05; return k; });
  const ring = rand.map(([a, b], i) => auf(a * weit[i], b * weit[i])), innen = rand.map(([a, b], i) => auf(a * weit[i] * 0.55, b * weit[i] * 0.55));
  rand.forEach((_, i) => { const j = (i + 1) % rand.length; m.flaeche(ring[i], ring[j], innen[j], innen[i], hex).dreieck(innen[i], innen[j], c, mitte); });
}
/** Unregelmäßig runder Rand für einen Fleck */
export const klecks = (rx: number, rz: number, n = 13, saat = 1): [number, number][] => Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2, r = 0.84 + 0.26 * Math.abs(Math.sin(i * 7.3 + saat * 3.1)); return [Math.sin(w) * rx * r, Math.cos(w) * rz * r]; });
export const beidseitig = (m: Modell, p: P, q: P, r: P, vorn: string, hinten: string): void => { m.dreieck(p, q, r, vorn); m.dreieck(q, p, r, hinten); };

/* ---------- 1 Hier ist nichts ---------- */

/** Gelbes Ortsschild ohne Ort. Es steht schon lange da und lehnt sich ein wenig zurück, so fällt Sonne auf das Gelb. */
export function ortsschild(h: Hang): Modell {
  const m = new Modell(), gelb = '#ffd83e', schwarz = '#24211d', x = -0.02, z = 0.16;
  m.schief(x, h(x, z), z, -0.24, 0.045, () => m.bei(0, 0, 0, -0.2, () => {
    for (const s of [-1, 1]) m.rohr(s * 0.135, -0.06, -0.014, 0.012, 0.012, 0.43, '#8b897f', 6);
    m.quader(0, 0.17, 0, 0.36, 0.2, 0.014, schwarz, '#77756c').quader(0, 0.182, 0.0045, 0.336, 0.176, 0.014, gelb);
  }));
  for (const [a, b, g] of [[-0.17, 0.03, 1], [-0.11, 0.045, 0.8], [0.13, 0.05, 1.1], [0.07, 0.0, 0.8]] as const) for (const k of [-1, 0, 1]) { const u = x + a + k * 0.013, v = z + b + (k & 1) * 0.008; m.helm(u, h(u, v) - 0.01, v, 0.015, 0.05 * g + (k ? 0 : 0.02), k ? '#5f7d38' : '#76963f'); }
  return m;
}

/* ---------- 2 Tür am Ende der Karte ---------- */

/** Eine Tür ohne Haus, genau auf der Kante des Kartenbretts. Sie steht einen Spalt offen, dahinter brennt Licht. */
export function tuer(h: Hang): Modell {
  const m = new Modell(), rahmen = '#efe6d2', rot = '#a63d2b', x = -0.352, z = 0.1, boden = 0.105, w = 0.105, hoch = 0.4;
  m.bei(x, h(x, z), z, 0.78, () => {
    for (const [i, t] of [[0, 0.17], [1, 0.115], [2, 0.06]] as const) m.quader(0, -0.1, t / 2 - 0.002, 0.3 - i * 0.02, 0.1 + 0.035 * (i + 1), t, '#bdb6a4', '#d5cdb9');
    m.quader(0, -0.1, -0.03, 0.29, 0.1 + boden, 0.07, '#a9a291', '#c9c1ad');
    for (const s of [-1, 1]) m.quader(s * (w + 0.017), boden, -0.025, 0.034, hoch + 0.034, 0.05, rahmen);
    m.quader(0, boden + hoch, -0.025, 2 * w + 0.1, 0.036, 0.056, rahmen).quader(0, boden + hoch + 0.036, -0.02, 2 * w + 0.13, 0.014, 0.075, '#fbf4e2');
    // Dahinter ist noch nichts, aber das Licht brennt schon.
    m.leuchtend(2, () => m.flaeche([-w, boden, -0.045], [w, boden, -0.045], [w, boden + hoch, -0.045], [-w, boden + hoch, -0.045], '#ffd27a'));
    m.quader(0, boden, -0.052, 2 * w + 0.06, hoch + 0.02, 0.008, HOLZ);
    m.bei(w, boden + 0.004, 0.0, 0.36, () => {
      m.quader(0.004 - w, 0, -0.008, 2 * w - 0.008, hoch - 0.008, 0.018, rot);
      for (const y of [0.035, 0.215]) for (const a of [-0.055, -0.145]) m.quader(a, y, 0.0025, 0.066, y > 0.1 ? 0.145 : 0.15, 0.006, ton(rot, -0.25)).quader(a, y + 0.01, 0.0055, 0.046, y > 0.1 ? 0.125 : 0.13, 0.006, ton(rot, 0.12));
      m.quader(-0.186, 0.186, 0.008, 0.014, 0.03, 0.012, '#d9b04a').klumpen(-0.186, 0.185, 0.02, 0.013, 0.024, '#f0cd6a', 6);
    });
    m.quader(0.0, 0.035, 0.145, 0.13, 0.008, 0.04, '#7a5a38');
  });
  return m;
}

/* ---------- 4 Pünktliche Bahn ---------- */

/** Rundkurs um das Rathaus, knapp an der Kante des Felds. `HALB` ist die halbe Seite, `ECKE` der Bogen. */
const HALB = 0.507, ECKE = 0.13, GERADE = 2 * (HALB - ECKE), BOGEN = ECKE * Math.PI / 2;
export const RUNDE = 4 * (GERADE + BOGEN);
/** Schienenhöhe über dem Pflaster des Marktplatzes */
const SCHIENE = 0.052;
/** Ort und Fahrtrichtung nach dieser Strecke auf dem Rundkurs */
export function aufGleis(strecke: number): { x: number; y: number; z: number; winkel: number } {
  const s = (strecke % RUNDE + RUNDE) % RUNDE, seite = Math.floor(s / (GERADE + BOGEN)), t = s - seite * (GERADE + BOGEN), g = Math.min(t, GERADE), b = Math.max(0, t - GERADE) / ECKE;
  // Seite 0 läuft vorn nach rechts, dann gegen den Uhrzeigersinn weiter
  const x = g - GERADE / 2 + Math.sin(b) * ECKE, z = HALB - ECKE + Math.cos(b) * ECKE, w = seite * Math.PI / 2, c = Math.cos(w), d = Math.sin(w);
  return { x: x * c + z * d, y: SCHIENE, z: z * c - x * d, winkel: w + b + Math.PI / 2 };
}
/** Gleis auf Böcken, wie auf dem Tisch eines Spielwarenladens */
export function gleisring(): Modell {
  const m = new Modell(), n = 84, quer = (s: number, a: number, y: number): P => { const { x, z, winkel } = aufGleis(s); return [x + Math.cos(winkel) * a, y, z - Math.sin(winkel) * a]; };
  for (let i = 0; i < n; i++) {
    const s = i / n * RUNDE, t = (i + 1) / n * RUNDE, band = (a: number, b: number, y: number, hex: string) => m.flaeche(quer(s, b, y), quer(s, a, y), quer(t, a, y), quer(t, b, y), hex), wand = (a: number, u: number, o: number, hex: string) => (a > 0 ? m.flaeche(quer(t, a, u), quer(s, a, u), quer(s, a, o), quer(t, a, o), hex) : m.flaeche(quer(s, a, u), quer(t, a, u), quer(t, a, o), quer(s, a, o), hex));
    band(-0.026, 0.026, SCHIENE - 0.006, i % 2 ? '#6b4d31' : '#d8c79c');
    for (const a of [-0.013, 0.013]) band(a - 0.0035, a + 0.0035, SCHIENE, '#c9ced0');
    wand(0.026, SCHIENE - 0.022, SCHIENE - 0.006, '#9a6b3f'); wand(-0.026, SCHIENE - 0.022, SCHIENE - 0.006, '#9a6b3f');
    if (i % 4 === 0) { const { x, z, winkel } = aufGleis(s); m.bei(x, -0.1, z, winkel, () => m.quader(0, 0, 0, 0.036, SCHIENE + 0.08, 0.012, HOLZ_DUNKEL)); }
  }
  return m;
}
/** Spielzeuglok mit Watte im Schornstein. Fährt nach +z. */
export function spielzeuglok(): Modell {
  const m = new Modell(), gruen = '#2f7a4d', rot = '#c23b28', messing = '#e8bf4f';
  m.quader(0, 0.006, 0, 0.034, 0.008, 0.112, rot).quader(0, 0.012, 0.06, 0.036, 0.008, 0.006, rot);
  for (const s of [-1, 1]) for (const z of [-0.034, 0, 0.034]) m.schief(s * 0.016, 0.0115, z, 0, -s * Math.PI / 2, () => m.rohr(0, 0, 0, 0.0115, 0.0115, 0.005, rot, 8));
  m.schief(0, 0.031, -0.016, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.0165, 0.0165, 0.072, gruen, 9, RUSS).rohr(0, 0.02, 0, 0.0175, 0.0175, 0.005, messing, 9).rohr(0, 0.05, 0, 0.0175, 0.0175, 0.005, messing, 9));
  m.quader(0, 0.014, -0.035, 0.036, 0.042, 0.036, gruen).quader(0, 0.056, -0.036, 0.042, 0.006, 0.048, rot).quader(0, 0.036, -0.035, 0.0368, 0.014, 0.02, '#f0e2b4');
  m.rohr(0, 0.044, 0.042, 0.006, 0.0095, 0.022, RUSS, 7).rohr(0, 0.045, 0.012, 0.0085, 0.005, 0.012, messing, 7);
  m.klumpen(0, 0.068, 0.036, 0.016, 0.024, '#ffffff', 6).klumpen(0, 0.08, 0.016, 0.021, 0.03, '#f4f4f0', 6).klumpen(0.004, 0.094, -0.012, 0.018, 0.025, '#e9e9e4', 6);
  m.leuchtend(1, () => m.quader(0, 0.028, 0.057, 0.01, 0.01, 0.004, LICHT));
  return m;
}
export function spielzeugwagen(): Modell {
  const m = new Modell(), rot = '#c23b28';
  for (const s of [-1, 1]) for (const z of [-0.024, 0.024]) m.schief(s * 0.014, 0.009, z, 0, -s * Math.PI / 2, () => m.rohr(0, 0, 0, 0.009, 0.009, 0.005, RUSS, 7));
  m.quader(0, 0.01, 0, 0.034, 0.018, 0.078, rot).quader(0, 0.028, 0, 0.0335, 0.016, 0.076, '#f3e6c2').quader(0, 0.044, 0, 0.038, 0.006, 0.084, '#7d8a8c').quader(0, 0.05, 0, 0.022, 0.004, 0.08, '#929fa1').quader(0, 0.012, 0.043, 0.006, 0.005, 0.014, RUSS);
  return m.fenster(1, 0.0172, -0.026, 0.026, 3, 0.03, 0.014, 0.011, LICHT, '').fenster(3, 0.0172, -0.026, 0.026, 3, 0.03, 0.014, 0.011, LICHT, '');
}

/* ---------- 6 Ausstieg in Fahrtrichtung links ---------- */

/** Junger Elefant, frisch aus dem Fluss. Er duscht sich noch einmal und hat ein Pflaster am Hintern. */
export function elefant(h: Hang): Modell {
  const m = new Modell(), z0 = 0.1, haut = (_: number, oben: number): string => oben > 0.75 ? '#b3bac0' : oben > 0.1 ? '#97a0a7' : oben > -0.6 ? '#7f8890' : '#666f78';
  fleck(m, h, 0, z0 + 0.02, klecks(0.37, 0.24, 17), 0.012, '#5594ab', '#8cc3d1');
  fleck(m, h, 0.27, z0 + 0.17, klecks(0.07, 0.045, 9, 2), 0.014, '#6fa5b5');
  m.bei(-0.02, h(0, z0) + 0.012, z0, SEITLICH - 0.42, () => {
    for (const [x, z, r] of [[-0.115, 0.052, 0], [-0.13, -0.052, 0], [0.066, 0.052, 1], [0.05, -0.052, 1]] as const) {
      schlauch(m, [[x, 0, z, 0.043], [x, 0.03, z, 0.037], [x, 0.1, z, 0.038], [x, 0.16, z, 0.05]], () => r ? '#8b949c' : '#838c94', 8);
      for (const k of [-0.5, 0, 0.5]) m.bei(x, 0, z, Math.PI / 2 + k, () => m.quader(0, 0.002, 0.04, 0.013, 0.014, 0.008, '#e6e0d0'));
    }
    schlauch(m, [[-0.218, 0.19, 0, 0.028], [-0.2, 0.195, 0, 0.078], [-0.14, 0.2, 0, 0.108], [-0.04, 0.196, 0, 0.116], [0.05, 0.204, 0, 0.106], [0.11, 0.225, 0, 0.078]], haut, 11);
    // Kopf und erhobener Rüssel
    schlauch(m, [[0.085, 0.255, 0, 0.045], [0.115, 0.268, 0, 0.083], [0.165, 0.272, 0, 0.092], [0.21, 0.255, 0, 0.074], [0.238, 0.235, 0, 0.05]], haut, 10);
    schlauch(m, [[0.215, 0.24, 0, 0.052], [0.262, 0.212, 0, 0.041], [0.305, 0.21, 0, 0.034], [0.338, 0.235, 0, 0.029], [0.352, 0.275, 0, 0.026], [0.345, 0.315, 0, 0.024], [0.322, 0.345, 0, 0.027]], (i, o) => i % 2 ? haut(i, o) : ton(haut(i, o), -0.08), 8);
    for (const s of [-1, 1]) {
      const ohr = ([[0.012, 0.055], [-0.03, 0.085], [-0.085, 0.082], [-0.128, 0.04], [-0.13, -0.02], [-0.1, -0.075], [-0.055, -0.098], [-0.012, -0.06]] as const).map(([u, v]): P => [0.142 + u * 0.8, 0.27 + v, s * (0.082 - u * 0.62)]), mitte: P = [0.09, 0.27, s * 0.128];
      ohr.forEach((p, i) => { const q = ohr[(i + 1) % ohr.length], innen = i > 1 && i < 6 ? '#c9a9a6' : '#a9a3a8', aussen = i % 2 ? '#a3acb3' : '#98a2a9'; if (s > 0) beidseitig(m, q, p, mitte, aussen, innen); else beidseitig(m, p, q, mitte, aussen, innen); });
      m.quader(0.196, 0.284, s * 0.077, 0.02, 0.022, 0.012, '#fbfaf4').quader(0.2, 0.284, s * 0.082, 0.012, 0.018, 0.008, '#1f1c1a');
      m.balken([0.225, 0.215, s * 0.036], [0.27, 0.19, s * 0.046], 0.014, '#f7efdc');
    }
    m.balken([-0.215, 0.215, 0], [-0.252, 0.15, 0.006], 0.014, '#7f8890').klumpen(-0.254, 0.115, 0.007, 0.013, 0.045, '#4c535a', 5);
    // Pflaster über Kreuz
    for (const w of [0.7, -0.7]) m.schief(-0.158, 0.225, 0.1, -0.25, w, () => m.quader(0, -0.034, 0, 0.022, 0.068, 0.012, '#f3d2ac'));
    // Dusche aus dem Rüssel
    for (const [x, y, z, g] of [[0.3, 0.375, 0, 1.1], [0.27, 0.405, 0.012, 1], [0.238, 0.422, -0.008, 1.1], [0.2, 0.43, 0.014, 0.9], [0.16, 0.425, -0.01, 1], [0.12, 0.41, 0.012, 0.9], [0.08, 0.386, 0, 1], [0.05, 0.355, 0.016, 0.8], [0.03, 0.335, -0.012, 0.8], [0.25, 0.385, -0.02, 0.7], [0.17, 0.4, 0.03, 0.7]] as const) m.klumpen(x, y - 0.012, z, 0.0095 * g, 0.024 * g, '#9bd3ea', 5);
    for (const [x, y, z] of [[-0.02, 0.05, 0.05], [-0.06, 0.03, -0.02], [0.02, 0.055, 0.0]] as const) m.klumpen(x, y, z, 0.007, 0.02, '#8cc6dd', 5);
  });
  return m;
}

/* ---------- 7 Siebzehn Schläge ---------- */

/** Drehung des Fasses: Man sieht den Boden mit dem Hahn und eine lange Seite. */
export const FASSWINKEL = SEITLICH + 0.55;
/** Wo das Fass aufliegt, gemessen von der Feldmitte. Darum wackelt es. */
export const FASSORT: P = [-0.08, 0.115, 0.06];
/** Holzfass, liegt entlang z. Der Boden mit dem Hahn zeigt nach +z, 0 ist die Unterkante. */
export function holzfass(): Modell {
  const m = new Modell(), y = 0.165, dauben = ['#b07a41', '#a26d38', '#ba8449'];
  const profil: [number, number][] = [[-0.2, 0.128], [-0.13, 0.15], [-0.05, 0.163], [0.05, 0.163], [0.13, 0.15], [0.2, 0.128]];
  schlauch(m, profil.map(([z, r]) => [0, y, z, r] as const), (_, __, k) => dauben[k % 3], 18);
  for (const [z, r, b] of [[-0.186, 0.135, 0.022], [-0.1, 0.158, 0.02], [0.1, 0.158, 0.02], [0.186, 0.135, 0.022]] as const) m.schief(0, y, z - b / 2, Math.PI / 2, 0, () => m.rohr(0, 0, 0, r + 0.002, r + 0.002, b, '#3e4548', 18, ''));
  // Boden aus Brettern, etwas eingelassen
  m.schief(0, y, 0.1985, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.13, 0.124, 0.006, '#7d532b', 18, '').rohr(0, 0, 0, 0.116, 0.116, 0.004, '#e0ab6e', 18));
  for (const a of [-0.075, -0.025, 0.025, 0.075]) m.quader(a, y - Math.sqrt(0.0125 - a * a), 0.2035, 0.004, 2 * Math.sqrt(0.0125 - a * a), 0.001, '#a87843');
  m.quader(0, y + 0.02, 0.205, 0.17, 0.028, 0.008, '#c48d52');
  // Hahn aus Messing
  m.schief(0, y - 0.075, 0.2, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.021, 0.017, 0.022, '#8a5a2c', 8).rohr(0, 0.02, 0, 0.012, 0.012, 0.05, '#e3b548', 8));
  m.rohr(0, y - 0.112, 0.256, 0.01, 0.012, 0.045, '#e3b548', 8).quader(0, y - 0.068, 0.256, 0.01, 0.022, 0.01, '#e3b548').quader(0, y - 0.048, 0.256, 0.046, 0.011, 0.011, '#5b3a20');
  return m;
}
/** Bock, Tisch und Krüge. Läuft das Fass, sind die Krüge voll. */
export function fassbock(h: Hang, laeuft: boolean): Modell {
  const m = new Modell(), [fx, fy, fz] = FASSORT, bier = '#e09a1f', blau = '#3f7fc0';
  const krug = (x: number, y: number, z: number, voll: boolean): void => { m.rohr(x, y, z, 0.021, 0.023, 0.05, voll ? bier : '#bccdd0', 8, voll ? '#fff8e6' : '#8fa3a8').quader(x + 0.028, y + 0.012, z, 0.014, 0.026, 0.007, voll ? '#efc46a' : '#cfdcde'); if (voll) m.klumpen(x, y + 0.044, z, 0.026, 0.026, '#fffaf0', 7); };
  fleck(m, h, fx + 0.05, fz + 0.05, klecks(0.36, 0.3, 15), 0.011, '#a58c5c', '#b39a68');
  m.bei(fx, h(fx, fz), fz, FASSWINKEL, () => {
    for (const z of [-0.115, 0.105]) {
      for (const s of [-1, 1]) m.balken([s * 0.15, -0.03, z], [-s * 0.13, fy + 0.095, z + s * 0.012], 0.03, HOLZ_DUNKEL);
      m.quader(0, fy - 0.028, z, 0.17, 0.026, 0.045, HOLZ);
    }
    for (const s of [-1, 1]) m.balken([s * 0.105, 0.035, -0.13], [s * 0.105, 0.035, 0.12], 0.018, HOLZ_DUNKEL);
    // Eimer unter dem Hahn
    m.rohr(0, 0, 0.262, 0.036, 0.046, 0.06, '#8f9a9c', 9, laeuft ? '#fff8e6' : '#59656a').rohr(0, 0.05, 0.262, 0.0475, 0.0475, 0.007, '#6d787b', 9, '');
    if (laeuft) { m.leuchtend(0, () => m.rohr(0, 0.055, 0.256, 0.0085, 0.0065, 0.112, '#f0ae2c', 6)); m.klumpen(0, 0.052, 0.262, 0.044, 0.034, '#fffaf0', 8); }
  });
  // Tisch mit weiß-blauer Decke
  const tx = 0.27, tz = 0.17;
  m.bei(tx, h(tx, tz), tz, SEITLICH, () => {
    for (const a of [-0.09, 0.09]) for (const b of [-0.045, 0.045]) m.quader(a, -0.03, b, 0.014, 0.13, 0.014, HOLZ_DUNKEL);
    m.quader(0, 0.1, 0, 0.23, 0.012, 0.13, WEISS);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) m.quader(-0.096 + i * 0.0384, 0.112, -0.049 + k * 0.0325, 0.0384, 0.001, 0.0325, blau);
    for (let i = 0; i < 6; i++) m.dreieck([-0.115 + i * 0.0384, 0.104, 0.0665], [-0.096 + i * 0.0384, 0.06, 0.0665], [-0.0768 + i * 0.0384, 0.104, 0.0665], i % 2 ? WEISS : blau);
    krug(-0.075, 0.113, 0.02, laeuft); krug(-0.018, 0.113, -0.024, laeuft); krug(0.02, 0.113, 0.03, laeuft);
    // Holzhammer
    m.bei(0.078, 0.113, 0.0, 0.5, () => m.quader(0, 0, 0, 0.05, 0.04, 0.036, '#c79a63').balken([0, 0.02, 0.015], [0, 0.012, 0.085], 0.012, '#8a6540'));
  });
  return m;
}

/* ---------- 10 Die Heide ist echt ---------- */

/** Drehort: Kamera auf Stativ vor gemaltem Himmel, das Kraut davor steht in Töpfen. Hinten sieht man, was den Himmel hält. */
export function drehort(h: Hang): Modell {
  const m = new Modell(), latte = '#b98f5a', kx = 0.08, kz = -0.06, breit = 0.31, hoch = 0.37, u = 0.03;
  fleck(m, h, 0, 0.1, klecks(0.42, 0.32, 15, 3), 0.011, '#a39263', '#b3a272');
  m.bei(kx, h(kx, kz), kz, SEITLICH - 0.42, () => {
    // Himmel in Bahnen, unten die gemalten Hügel
    const bahnen = ['#e8f6fb', '#c9e8f6', '#a3d6f2', '#7fc2ec', '#63ade4', '#519bdc'];
    bahnen.forEach((f, i) => { const a = u + i * hoch / 6, b = u + (i + 1) * hoch / 6; m.flaeche([-breit, a, 0.008], [breit, a, 0.008], [breit, b, 0.008], [-breit, b, 0.008], f); });
    const huegel = (z: number, hex: string, p: readonly (readonly [number, number])[]) => p.slice(1).forEach(([x, y], i) => { const [a, b] = p[i]; m.flaeche([a, u, z], [x, u, z], [x, u + y, z], [a, u + b, z], hex); });
    huegel(0.0095, '#86a97a', [[-breit, 0.09], [-0.2, 0.125], [-0.06, 0.1], [0.08, 0.12], [0.2, 0.15], [breit, 0.11]]);
    huegel(0.011, '#c07fc4', [[-breit, 0.06], [-0.16, 0.085], [0, 0.05], [0.14, 0.075], [breit, 0.04]]);
    huegel(0.0125, '#a55fac', [[-breit, 0.02], [-0.1, 0.03], [0.08, 0.045], [breit, 0.03]]);
    for (const [x, y, g] of [[-0.17, 0.27, 1], [0.05, 0.315, 0.75], [0.19, 0.245, 1.1]] as const) for (const [a, b, w, t] of [[0, 0, 0.13, 0.026], [-0.012, 0.014, 0.08, 0.034], [0.026, 0.01, 0.055, 0.026]] as const) m.quader(x + a * g, u + y - 0.03 + b * g, 0.0135, w * g, t * g, 0.003, '#ffffff');
    // Rahmen und Rückseite aus roher Leinwand
    m.quader(0, u, 0, 2 * breit, hoch, 0.012, '#d5c29a');
    for (const y of [u - 0.012, u + hoch - 0.002]) m.quader(0, y, 0, 2 * breit + 0.04, 0.02, 0.034, latte);
    for (const x of [-breit - 0.01, breit + 0.01]) m.quader(x, -0.04, 0, 0.02, hoch + 0.082, 0.034, latte);
    m.quader(0, u, -0.014, 0.018, hoch, 0.016, latte).balken([-breit, u + 0.02, -0.014], [0, u + hoch - 0.02, -0.014], 0.014, latte).balken([breit, u + 0.02, -0.014], [0, u + hoch - 0.02, -0.014], 0.014, latte);
    for (const s of [-1, 1]) {
      m.balken([s * breit, u + hoch * 0.92, -0.01], [s * (breit + 0.085), -0.02, -0.2], 0.022, latte).balken([s * breit, 0.02, -0.01], [s * (breit + 0.085), 0.0, -0.2], 0.018, latte);
      m.klumpen(s * (breit + 0.08), -0.01, -0.19, 0.045, 0.06, '#8f8262', 7);
    }
    // Kraut aus der Requisite, im Topf
    for (const [x, z, g] of [[-0.24, 0.075, 1], [-0.16, 0.105, 0.85], [-0.07, 0.08, 1.05], [0.14, 0.1, 0.9], [0.225, 0.075, 1.1]] as const) {
      m.rohr(x, -0.005, z, 0.02 * g, 0.028 * g, 0.036 * g, '#b9603a', 8, '#5a4230');
      for (const [a, b, r] of [[0, 0, 0.032], [-0.018, 0.008, 0.022], [0.018, -0.006, 0.022]] as const) m.klumpen(x + a * g, 0.026 * g, z + b * g, r * g, 0.058 * g, a ? '#b267b4' : '#9a4f9e', 6);
    }
  });
  // Filmkamera auf Stativ, Blick auf die Kulisse
  const cx = -0.13, cz = 0.31, auf = h(cx, cz);
  m.bei(cx, auf, cz, Math.PI - 0.42, () => {
    const o = 0.185, schwarz = '#2a2c2e', grau = '#4b5053';
    for (const w of [0.2, 2.3, 4.4]) m.balken([Math.sin(w) * 0.095, -0.02, Math.cos(w) * 0.095], [Math.sin(w) * 0.012, o, Math.cos(w) * 0.012], 0.014, '#d2a566');
    m.quader(0, o, 0, 0.04, 0.014, 0.05, grau).quader(0, o + 0.014, 0, 0.056, 0.066, 0.115, schwarz).quader(0, o + 0.03, 0, 0.058, 0.034, 0.07, grau);
    m.schief(0, o + 0.05, 0.055, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.018, 0.018, 0.03, grau, 8).rohr(0, 0.03, 0, 0.018, 0.028, 0.014, schwarz, 8, '#6fa0b4'));
    // Zwei Filmrollen, daran erkennt man sie von weitem
    for (const [y, z, r] of [[o + 0.12, 0.034, 0.045], [o + 0.112, -0.048, 0.038]] as const) m.schief(-0.014, y, z, 0, -Math.PI / 2, () => m.rohr(0, 0, 0, r, r, 0.028, schwarz, 14, '#5d6468').rohr(0, 0.028, 0, r * 0.32, r * 0.32, 0.003, '#c9ced0', 8)).schief(-0.014, y, z, 0, Math.PI / 2, () => m.rohr(0, 0, 0, r, r, 0.001, '#5d6468', 14).rohr(0, 0, 0, r * 0.32, r * 0.32, 0.004, '#c9ced0', 8));
    m.balken([0.03, o + 0.045, -0.03], [0.055, o + 0.045, -0.03], 0.008, '#c9ced0').balken([0.055, o + 0.045, -0.03], [0.055, o + 0.02, -0.03], 0.01, schwarz);
  });
  // Klappstuhl der Regie
  const sx = 0.21, sz = 0.3;
  m.bei(sx, h(sx, sz), sz, Math.PI + 0.5, () => {
    for (const s of [-1, 1]) m.balken([s * 0.045, -0.01, -0.035], [-s * 0.045, 0.075, -0.035], 0.01, latte).balken([s * 0.045, -0.01, 0.035], [-s * 0.045, 0.075, 0.035], 0.01, latte).balken([s * 0.045, 0.07, -0.038], [s * 0.045, 0.165, -0.045], 0.01, latte).balken([s * 0.048, 0.105, -0.04], [s * 0.048, 0.105, 0.04], 0.011, latte);
    m.quader(0, 0.07, 0, 0.092, 0.008, 0.078, '#b23a2a').quader(0, 0.118, -0.043, 0.094, 0.042, 0.007, '#b23a2a');
  });
  return m;
}

/* ---------- 13 Schiff auf dem Berg ---------- */

/** Weißer Flussdampfer, Bug nach +x, Kiel bei y = 0 */
function dampfer(m: Modell): void {
  const weiss = '#f6f1e4', rot = '#a8352a', deck = '#c79f68', fenster = '#53707c';
  // Je Schnitt: Ort, halbe Breite am Deck und am Kiel, Höhe des Decks
  const s = [[-0.31, 0.035, 0.015, 0.125], [-0.285, 0.068, 0.034, 0.118], [-0.2, 0.086, 0.056, 0.108], [0.08, 0.088, 0.058, 0.106], [0.2, 0.066, 0.032, 0.118], [0.275, 0.03, 0.008, 0.135], [0.32, 0.002, 0.001, 0.15]] as const;
  const rund = ([x, b, k, o]: typeof s[number], t: number, z: number): P => [x + (x > 0.25 ? (t - 1) * 0.05 : 0), o * t, z * (k + (b - k) * Math.min(1, t * 1.6))];
  for (let i = 0; i + 1 < s.length; i++) for (const [a, b, hex] of [[0, 0.34, rot], [0.34, 0.42, '#2b2a28'], [0.42, 0.93, weiss], [0.93, 1.06, '#d8c9a4']] as const) {
    m.flaeche(rund(s[i], a, 1), rund(s[i + 1], a, 1), rund(s[i + 1], b, 1), rund(s[i], b, 1), hex);
    m.flaeche(rund(s[i + 1], a, -1), rund(s[i], a, -1), rund(s[i], b, -1), rund(s[i + 1], b, -1), hex);
  }
  for (let i = 0; i + 1 < s.length; i++) m.flaeche(rund(s[i], 0.95, 1), rund(s[i + 1], 0.95, 1), rund(s[i + 1], 0.95, -1), rund(s[i], 0.95, -1), deck).flaeche(rund(s[i], 0, -1), rund(s[i + 1], 0, -1), rund(s[i + 1], 0, 1), rund(s[i], 0, 1), rot);
  m.flaeche(rund(s[0], 0, -1), rund(s[0], 0, 1), rund(s[0], 1, 1), rund(s[0], 1, -1), weiss);
  // Zwei Decks mit Fenstern, Brücke, Schornstein
  m.quader(-0.05, 0.1, 0, 0.36, 0.062, 0.128, weiss).quader(-0.05, 0.162, 0, 0.39, 0.009, 0.158, '#e3d6b6');
  m.fenster(0, 0.064, -0.205, 0.105, 9, 0.12, 0.02, 0.026, fenster, '').fenster(2, 0.064, -0.105, 0.205, 9, 0.12, 0.02, 0.026, fenster, '');
  m.quader(-0.07, 0.171, 0, 0.25, 0.052, 0.1, weiss).quader(-0.06, 0.223, 0, 0.29, 0.008, 0.128, '#e3d6b6');
  m.fenster(0, 0.05, -0.17, 0.03, 6, 0.184, 0.02, 0.024, fenster, '').fenster(2, 0.05, -0.03, 0.17, 6, 0.184, 0.02, 0.024, fenster, '').fenster(1, 0.13, -0.035, 0.035, 3, 0.122, 0.02, 0.026, fenster, '');
  m.quader(0.035, 0.231, 0, 0.06, 0.044, 0.078, weiss).quader(0.035, 0.275, 0, 0.076, 0.007, 0.092, rot).fenster(1, 0.065, -0.025, 0.025, 3, 0.244, 0.016, 0.02, LICHT, '').fenster(0, 0.039, 0.035, 0.035, 1, 0.244, 0.034, 0.02, LICHT, '');
  m.rohr(-0.08, 0.228, 0, 0.034, 0.031, 0.075, '#26272a', 10, '').rohr(-0.08, 0.303, 0, 0.032, 0.032, 0.028, rot, 10, '').rohr(-0.08, 0.331, 0, 0.034, 0.032, 0.022, '#26272a', 10, '#111');
  for (const x of [-0.22, -0.13, -0.04, 0.05, 0.13]) for (const z of [-0.072, 0.072]) m.quader(x, 0.1, z, 0.007, 0.064, 0.007, weiss);
  m.balken([0.2, 0.11, 0], [0.2, 0.3, 0], 0.01, HOLZ).balken([0.2, 0.29, 0], [0.31, 0.155, 0], 0.004, '#cbb98f').balken([0.2, 0.29, 0], [0.065, 0.28, 0], 0.004, '#cbb98f');
  beidseitig(m, [0.2, 0.3, 0], [0.2, 0.262, 0], [0.125, 0.281, 0], rot, rot);
}
/** Der Dampfer schräg auf dem Gipfel, auf Balken gestützt, mit einem Seil den Hang hinunter bis zur Winde */
export function dampferberg(h: Hang): Modell {
  const m = new Modell(), dreh = SEITLICH - 0.3, neig = 0.33, c = Math.cos(dreh), s = Math.sin(dreh);
  const [gx, gz] = [-0.15, 0, 0.15].flatMap(x => [-0.15, 0, 0.15].map(z => [x, z] as const)).reduce((a, b) => h(...b) > h(...a) ? b : a), y = h(gx, gz) + 0.03;
  /** Boden unter einem Punkt des Schiffs und der Kiel darüber */
  const grund = (x: number, z: number): number => h(gx + x * c + z * s, gz - x * s + z * c) - y, kiel = (x: number): number => x * Math.tan(neig);
  m.bei(gx, y, gz, dreh, () => {
    m.schief(0, 0, 0, 0.06, neig, () => dampfer(m));
    // Wo der Bug in der Luft hängt, tragen ihn Böcke. Unter dem Heck liegen nur Rundhölzer.
    for (const x of [0.07, 0.15, 0.23]) {
      for (const z of [-0.07, 0.07]) m.balken([x, grund(x, z) - 0.03, z], [x, kiel(x) + 0.01, z * 0.7], 0.022, HOLZ_DUNKEL);
      m.quader(x, kiel(x) - 0.018, 0, 0.026, 0.024, 0.17, HOLZ).balken([x, grund(x, -0.07) + 0.01, -0.07], [x, kiel(x) - 0.03, 0.05], 0.012, HOLZ);
    }
    for (const x of [-0.2, -0.1, -0.01]) m.schief(x, Math.max(grund(x, 0) + 0.012, kiel(x) - 0.02), -0.11, Math.PI / 2, 0, () => m.rohr(0, 0, 0, 0.022, 0.022, 0.22, '#7a5836', 7, '#c9a070'));
  });
  // Seil vom Bug zur Winde, es liegt nie im Berg
  const bug: P = [gx + c * 0.23, y + 0.215, gz - s * 0.23], ende: P = [0.4, h(0.4, 0.4) + 0.045, 0.4], n = 9;
  const seil = Array.from({ length: n + 1 }, (_, i): P => { const t = i / n, x = bug[0] + (ende[0] - bug[0]) * t, z = bug[2] + (ende[2] - bug[2]) * t; return [x, Math.max(h(x, z) + 0.02, bug[1] + (ende[1] - bug[1]) * t - Math.sin(t * Math.PI) * 0.03), z]; });
  seil.slice(1).forEach((p, i) => m.balken(seil[i], p, 0.014, '#e2cd96'));
  m.bei(ende[0], ende[1] - 0.045, ende[2], -0.35, () => { m.schief(-0.045, 0.045, 0, 0, -Math.PI / 2, () => m.rohr(0, 0, 0, 0.028, 0.028, 0.09, '#e2cd96', 9)); for (const k of [-1, 1]) m.quader(k * 0.052, -0.03, 0, 0.014, 0.105, 0.075, HOLZ); m.balken([0.058, 0.045, 0], [0.058, 0.09, 0.02], 0.009, STAHL); });
  return m;
}
