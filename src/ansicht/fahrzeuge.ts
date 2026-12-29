import { HOLZ, HOLZ_DUNKEL, STAHL, WEISS } from './bauteile';
import { Modell } from './modell';

/* Kleine Fahrzeuge. Fahrtrichtung ist +z. Helle Flächen nehmen die Farbe der einzelnen Instanz an. */

const SCHWARZ = '#26282a', GLAS = '#9fb8bd', LAMPE = '#ffe9b0';
const raeder = (m: Modell, breite: number, orte: readonly number[], r: number, hex = SCHWARZ): void => { for (const z of orte) for (const s of [-1, 1]) m.quader(s * breite, 0, z, 0.022, r * 2, r * 2, hex); };
const lampen = (m: Modell, x: number, y: number, z: number): void => { m.leuchtend(1, () => { for (const s of [-1, 1]) m.quader(s * x, y, z, 0.02, 0.02, 0.008, LAMPE); }); };

/** Kurzhauber mit Pritsche und Plane */
export function lastwagen(): Modell {
  const m = new Modell();
  raeder(m, 0.055, [0.1, -0.09], 0.024);
  m.quader(0, 0.03, -0.02, 0.09, 0.02, 0.3, '#4a4d4c').quader(0, 0.045, 0.125, 0.076, 0.045, 0.06, WEISS).quader(0, 0.045, 0.065, 0.105, 0.09, 0.065, WEISS).quader(0, 0.092, 0.0985, 0.088, 0.034, 0.004, GLAS);
  m.quader(0, 0.05, -0.07, 0.115, 0.03, 0.2, HOLZ_DUNKEL).quader(0, 0.08, -0.07, 0.112, 0.07, 0.196, '#c9bd9c').quader(0, 0.15, -0.07, 0.085, 0.014, 0.196, '#d6cbab');
  lampen(m, 0.03, 0.058, 0.158);
  return m;
}

/** Rundlicher Kleinwagen */
export function kleinwagen(): Modell {
  const m = new Modell();
  raeder(m, 0.036, [0.05, -0.05], 0.017);
  m.quader(0, 0.018, 0, 0.074, 0.034, 0.17, WEISS).quader(0, 0.052, -0.012, 0.064, 0.03, 0.085, GLAS).quader(0, 0.08, -0.012, 0.056, 0.008, 0.07, WEISS);
  lampen(m, 0.024, 0.034, 0.088);
  return m;
}

/** Dampflok mit rotem Fahrwerk */
export function lokomotive(): Modell {
  const m = new Modell();
  raeder(m, 0.045, [0.1, 0.035, -0.03, -0.1], 0.026, '#a03a2a');
  m.quader(0, 0.045, -0.01, 0.1, 0.018, 0.36, '#a03a2a');
  // Liegender Kessel aus zwei Quadern, von weitem rund
  m.quader(0, 0.063, 0.06, 0.078, 0.075, 0.23, SCHWARZ).quader(0, 0.075, 0.06, 0.092, 0.05, 0.228, SCHWARZ).rohr(0, 0.138, 0.135, 0.018, 0.024, 0.05, SCHWARZ, 7).rohr(0, 0.138, 0.05, 0.022, 0.016, 0.026, '#6b5a34', 7);
  m.quader(0, 0.063, -0.105, 0.108, 0.115, 0.1, SCHWARZ).quader(0, 0.178, -0.11, 0.122, 0.012, 0.13, '#3a3d3e').quader(0.0555, 0.115, -0.1, 0.004, 0.04, 0.05, GLAS).quader(-0.0555, 0.115, -0.1, 0.004, 0.04, 0.05, GLAS);
  m.quader(0, 0.02, 0.182, 0.1, 0.03, 0.014, '#a03a2a');
  lampen(m, 0.035, 0.055, 0.176);
  return m;
}

const fahrwerk = (m: Modell): Modell => { raeder(m, 0.042, [0.11, -0.11], 0.02); return m.quader(0, 0.036, 0, 0.094, 0.014, 0.33, '#3a3d3e'); };
/** Offener Wagen voller Kohle */
export const kohlewagen = (): Modell => fahrwerk(new Modell()).quader(0, 0.05, 0, 0.104, 0.062, 0.31, '#6b4436').quader(0, 0.108, 0, 0.09, 0.012, 0.29, SCHWARZ).klumpen(0, 0.1, 0.07, 0.05, 0.045, SCHWARZ, 5).klumpen(0, 0.1, -0.07, 0.05, 0.04, '#33363a', 5);
/** Gedeckter Güterwagen */
export const gueterwagen = (): Modell => fahrwerk(new Modell()).quader(0, 0.05, 0, 0.106, 0.1, 0.31, '#8a5238').quader(0, 0.15, 0, 0.116, 0.012, 0.32, '#6f6a60').quader(0, 0.162, 0, 0.07, 0.01, 0.32, '#7a756a').quader(0, 0.055, 0, 0.11, 0.085, 0.08, '#754330');
/** Personenwagen, nachts mit hellen Fenstern */
export function personenwagen(): Modell {
  const m = fahrwerk(new Modell()).quader(0, 0.05, 0, 0.106, 0.102, 0.32, '#3f5f4a').quader(0, 0.152, 0, 0.116, 0.012, 0.33, '#8c8a80').quader(0, 0.164, 0, 0.07, 0.01, 0.33, '#9a978c');
  return m.fenster(1, 0.0535, -0.125, 0.125, 6, 0.1, 0.03, 0.032, LAMPE, '').fenster(3, 0.0535, -0.125, 0.125, 6, 0.1, 0.03, 0.032, LAMPE, '');
}

/** Rheinkahn: flacher schwarzer Rumpf, Steuerhaus hinten, Ladung unter Luken oder offen */
export function kahn(ladung: string): Modell {
  const m = new Modell(), y = -0.03, o = 0.05;
  const rumpf: [number, number][] = [[-0.07, -0.33], [0.07, -0.33], [0.082, -0.26], [0.082, 0.22], [0, 0.36], [-0.082, 0.22], [-0.082, -0.26]];
  rumpf.forEach(([x, z], i) => { const [a, b] = rumpf[(i + 1) % rumpf.length]; m.flaeche([a, y, b], [x, y, z], [x, o, z], [a, o, b], SCHWARZ).flaeche([a, o - 0.014, b], [x, o - 0.014, z], [x * 1.02, o, z * 1.01], [a * 1.02, o, b * 1.01], WEISS); if (i > 1) m.dreieck([rumpf[0][0], o, rumpf[0][1]], [a, o, b], [x, o, z], '#6d5a44'); else if (i === 1) m.dreieck([rumpf[0][0], o, rumpf[0][1]], [a, o, b], [x, o, z], '#6d5a44'); });
  m.quader(0, o, 0.0, 0.125, 0.03, 0.38, '#7c4a36').quader(0, o + 0.03, 0, 0.11, 0.006, 0.36, ladung).klumpen(0, o + 0.02, 0.08, 0.055, 0.045, ladung, 6).klumpen(0, o + 0.02, -0.07, 0.055, 0.04, ladung, 6);
  m.quader(0, o, -0.26, 0.1, 0.06, 0.09, WEISS).quader(0, o + 0.06, -0.26, 0.112, 0.01, 0.1, '#4f7a86').fenster(0, -0.215, -0.02, 0.02, 2, o + 0.022, 0.026, 0.026, LAMPE, '').quader(0, o, 0.29, 0.03, 0.02, 0.03, STAHL);
  m.rohr(0.03, o + 0.07, -0.29, 0.01, 0.01, 0.035, SCHWARZ, 5).balken([0, o, -0.32], [0, o + 0.09, -0.34], 0.006, HOLZ).quader(0.018, o + 0.06, -0.337, 0.036, 0.026, 0.003, '#2f6f9f');
  return m;
}
