import { ton } from '../farben';
import { Modell } from '../modell';
import { PUTZ } from './haeuser';

/* Weiß und Grautöne nehmen die Farbe der Partei an (Instanzfarbe), alles andere bleibt. Blick und Fahrt sind +z. */
export const BLAU = '#3d78ad', ORANGE = '#e08327';
const LEDER = '#4a3a28', EISEN = '#33383a', HAUT = '#dfae86', TUCH = '#ffffff', OLIV = '#8a8c6a', KETTE = '#2b2c2b';

/** Oberkörper mit Tornister und Gewehr im Anschlag. Hüfte bei 0. Blau trägt helles Tuch und runden Helm, Orange dunkles Tuch und einen flachen, leuchtenden Tellerhelm. */
export function kaempfer(orange: boolean): Modell {
  const m = new Modell(), tuch = orange ? '#5b4d49' : TUCH, arm = orange ? '#6b5a54' : '#e2e2e2', helm = orange ? '#ff9a30' : '#ececec';
  m.quader(0, 0, 0, 0.1, 0.13, 0.066, tuch).quader(0, -0.006, 0, 0.106, 0.022, 0.072, LEDER);
  m.quader(0, 0.02, -0.053, 0.082, 0.09, 0.042, orange ? '#d97a22' : '#6b5a3c').quader(0, 0.108, -0.053, 0.09, 0.024, 0.03, '#8a7a58');
  m.quader(0, 0.134, 0.004, 0.056, 0.05, 0.054, HAUT);
  if (orange) m.rohr(0, 0.172, 0.002, 0.08, 0.074, 0.01, '#e8862a', 9, '').rohr(0, 0.182, 0.002, 0.058, 0.02, 0.024, helm, 9);
  else m.rohr(0, 0.168, 0, 0.052, 0.044, 0.022, '#dcdcdc', 7, '').rohr(0, 0.19, 0, 0.044, 0.012, 0.022, helm, 7).rohr(0, 0.164, 0.002, 0.06, 0.052, 0.008, '#c4c4c4', 7, '');
  m.balken([-0.058, 0.115, 0], [-0.035, 0.085, 0.085], 0.03, arm).balken([0.058, 0.115, 0], [0.02, 0.09, 0.05], 0.03, arm);
  return m.balken([0.022, 0.1, -0.02], [-0.022, 0.098, 0.2], 0.018, '#5b4028').balken([-0.018, 0.102, 0.17], [-0.03, 0.102, 0.25], 0.01, EISEN);
}
/** Wer sich ergeben hat: Hände über dem Kopf, keine Waffe */
export function gefangener(): Modell {
  const m = new Modell();
  m.quader(0, 0, 0, 0.1, 0.13, 0.066, TUCH).quader(0, -0.006, 0, 0.106, 0.022, 0.072, LEDER).quader(0, 0.134, 0.004, 0.056, 0.05, 0.054, HAUT).quader(0, 0.18, 0, 0.06, 0.018, 0.06, '#5b4028');
  for (const s of [-1, 1]) m.balken([s * 0.058, 0.115, 0], [s * 0.085, 0.2, 0.01], 0.03, '#e2e2e2').balken([s * 0.085, 0.2, 0.01], [s * 0.035, 0.24, 0.005], 0.026, HAUT);
  return m;
}
export const beinchen = (): Modell => new Modell().quader(0, -0.125, 0, 0.038, 0.125, 0.044, '#a9a9a9').quader(0, -0.125, 0.01, 0.04, 0.034, 0.064, '#2a241d');

/** Erfundener mittlerer Panzer, kantig wie die Fünfzigerjahre */
export function wanne(): Modell {
  const m = new Modell();
  for (const s of [-1, 1]) {
    m.quader(s * 0.128, 0.012, 0, 0.066, 0.085, 0.5, KETTE).quader(s * 0.128, 0.03, 0, 0.066, 0.05, 0.56, KETTE);
    for (let i = 0; i < 5; i++) m.bei(s * 0.162, 0.05, -0.2 + i * 0.1, 0, () => m.quader(0, -0.03, 0, 0.008, 0.06, 0.066, '#6f715a'));
    m.quader(s * 0.128, 0.1, 0, 0.078, 0.012, 0.54, '#d6d6c8');
  }
  m.quader(0, 0.045, -0.01, 0.2, 0.09, 0.48, OLIV).flaeche([-0.1, 0.045, 0.27], [0.1, 0.045, 0.27], [0.1, 0.135, 0.2], [-0.1, 0.135, 0.2], '#9a9c78').quader(0, 0.115, -0.02, 0.19, 0.03, 0.42, OLIV, '#94966f').quader(0, 0.14, -0.2, 0.17, 0.012, 0.13, '#5f614a');
  for (const s of [-1, 1]) m.leuchtend(0.3, () => m.quader(s * 0.075, 0.12, 0.235, 0.022, 0.022, 0.016, '#f0e2b0')).quader(s * 0.13, 0.112, -0.17, 0.05, 0.034, 0.1, '#6b5a3c');
  return m;
}
/** Turm mit Rohr. Drehpunkt bei 0. */
export function turm(): Modell {
  const m = new Modell();
  m.rohr(0, 0, 0, 0.105, 0.1, 0.022, '#6f715a', 10, '');
  const e = (y: number, k: number): [number, number, number][] => [[-0.1 * k, y, 0.075 * k], [-0.055 * k, y, 0.135 * k], [0.055 * k, y, 0.135 * k], [0.1 * k, y, 0.075 * k], [0.1 * k, y, -0.09 * k], [0.06 * k, y, -0.14 * k], [-0.06 * k, y, -0.14 * k], [-0.1 * k, y, -0.09 * k]];
  const u = e(0.02, 1.05), o = e(0.1, 0.82);
  u.forEach((p, i) => { const j = (i + 1) % 8; m.flaeche(p, u[j], o[j], o[i], i % 2 ? '#e4e4d8' : '#f2f2ea'); if (i && i < 7) m.dreieck(o[0], o[i], o[i + 1], '#d0d0c4'); });
  m.rohr(-0.03, 0.1, -0.035, 0.034, 0.03, 0.022, '#6f715a', 8).quader(0.05, 0.1, -0.03, 0.03, 0.008, 0.04, '#6f715a').balken([0.07, 0.1, -0.1], [0.08, 0.3, -0.13], 0.005, EISEN);
  return m.quader(0, 0.034, 0.13, 0.075, 0.05, 0.05, '#7c7e62').balken([0, 0.06, 0.14], [0, 0.066, 0.42], 0.03, '#7c7e62').quader(0, 0.048, 0.43, 0.042, 0.036, 0.045, '#5f614a');
}
/** Feldgeschütz: Lafette mit Rädern und Schild, das Rohr ist eigen, damit es zurückläuft */
export function lafette(): Modell {
  const m = new Modell();
  for (const s of [-1, 1]) { m.bei(s * 0.12, 0.08, 0.03, 0, () => m.speichenrad(0.075, '#3a3a34', '#8a7a58', 0.026, 10)); m.balken([s * 0.03, 0.08, 0], [s * 0.13, 0.015, -0.42], 0.03, OLIV).quader(s * 0.13, 0, -0.43, 0.07, 0.04, 0.04, '#6f715a'); }
  m.balken([-0.12, 0.08, 0.03], [0.12, 0.08, 0.03], 0.03, OLIV);
  for (const s of [-1, 1]) m.flaeche([s > 0 ? 0.03 : -0.14, 0.05, 0.075], [s > 0 ? 0.14 : -0.03, 0.05, 0.075], [s > 0 ? 0.125 : -0.03, 0.22, 0.045], [s > 0 ? 0.03 : -0.125, 0.22, 0.045], '#f0f0e6').flaeche([s > 0 ? 0.14 : -0.03, 0.05, 0.07], [s > 0 ? 0.03 : -0.14, 0.05, 0.07], [s > 0 ? 0.03 : -0.125, 0.22, 0.04], [s > 0 ? 0.125 : -0.03, 0.22, 0.04], '#c9c9bd');
  return m;
}
export const rohr = (): Modell => new Modell().balken([0, 0, -0.16], [0, 0, 0.1], 0.05, '#6f715a').balken([0, 0, 0.1], [0, 0, 0.42], 0.03, '#7c7e62').quader(0, -0.026, 0.42, 0.05, 0.05, 0.05, '#55574a');

export const stange = (): Modell => new Modell().quader(0, 0, 0, 0.018, 0.92, 0.018, '#6a4c30').rohr(0, 0.92, 0, 0.018, 0.0, 0.035, '#c9a24a', 6);
/** Fahnentuch in Falten, Zeichen der Partei: Blau ein Balken, Orange eine Raute. art 2 ist die weiße Fahne. */
export function tuch(art: 0 | 1 | 2): Modell {
  const m = new Modell(), n = 5, z = (i: number) => Math.sin(i * 1.5) * 0.022 * (i / n + 0.3), grund = art === 0 ? BLAU : art === 1 ? ORANGE : '#f7f3e8', hell = '#f4ecd8', B = 0.36, H = 0.22;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const x = (k: number) => 0.01 + B * k / n, f = (a: number, b: number, c: number, d: number, dz: number, hex: string): void => { const p: [number, number, number][] = [[x(i), a, z(i) + dz], [x(i + 1), b, z(i + 1) + dz], [x(i + 1), c, z(i + 1) + dz], [x(i), d, z(i) + dz]]; if (s < 0) p.reverse(); m.flaeche(p[0], p[1], p[2], p[3], hex); };
    f(0, 0, H, H, 0, i % 2 ? grund : ton(grund, -0.08));
    if (art === 0) f(H * 0.37, H * 0.37, H * 0.63, H * 0.63, 0.003 * s, hell);
    if (art === 1) { const h = (k: number) => Math.max(0, 1 - Math.abs(k / n - 0.5) / 0.36) * H * 0.4; if (h(i) + h(i + 1) > 0) f(H / 2 - h(i), H / 2 - h(i + 1), H / 2 + h(i + 1), H / 2 + h(i), 0.003 * s, hell); }
  }
  return m;
}
/** Kreis am Boden unter einem Verband: Blau durchgezogen, Orange in Stücken */
export function kreis(stuecke: number, innen: number, aussen: number, hex: string, luecke: number): Modell {
  const m = new Modell(), je = Math.max(1, Math.round(48 / stuecke));
  for (let s = 0; s < stuecke; s++) for (let i = 0; i < je; i++) { const a = (s + i / je * (1 - luecke)) / stuecke * Math.PI * 2, b = (s + (i + 1) / je * (1 - luecke)) / stuecke * Math.PI * 2, p = (w: number, r: number): [number, number, number] => [Math.sin(w) * r, 0, Math.cos(w) * r]; m.flaeche(p(a, aussen), p(b, aussen), p(b, innen), p(a, innen), hex); }
  return m;
}
/** Barrikade aus Pflastersteinen, Balken und einem umgekippten Karren */
export function barrikade(): Modell {
  const m = new Modell();
  for (let i = 0; i < 7; i++) m.klumpen(-0.42 + i * 0.14, -0.02, Math.sin(i * 2.3) * 0.04, 0.11, 0.15 + (i % 3) * 0.03, i % 2 ? '#a08f7c' : '#8d8070', 5);
  m.balken([-0.5, 0.06, 0.08], [0.1, 0.24, 0.02], 0.04, '#6b4a30').balken([0.45, 0.04, 0.1], [-0.05, 0.27, -0.02], 0.035, '#5f4529').schief(0.22, 0.16, 0.02, 0.5, 0.25, () => m.quader(0, 0, 0, 0.36, 0.03, 0.2, '#8a6540').quader(0, 0.03, 0.09, 0.36, 0.06, 0.02, '#7a5838'));
  m.bei(-0.24, 0.15, 0.1, 0.5, () => m.speichenrad(0.09, '#5f4529', '#8a6540', 0.022, 10)); for (let i = 0; i < 4; i++) m.klumpen(-0.3 + i * 0.2, 0.13, -0.02, 0.07, 0.07, '#b7a57c', 6);
  return m;
}
/** Trümmer auf der Straße, füllen rund ein Feld */
export function haufen(): Modell {
  const m = new Modell(); m.klumpen(-0.08, -0.03, 0.03, 0.2, 0.2, '#a08f7c', 6).klumpen(0.12, -0.03, -0.08, 0.16, 0.15, '#b9ab96', 5).klumpen(0.09, -0.02, 0.15, 0.1, 0.09, '#8d7b66', 5);
  for (const [x, z, w] of [[-0.2, 0.16, 0.4], [0.22, 0.08, 1.1], [0.02, -0.2, 2.1], [-0.18, -0.13, 0.9]]) m.bei(x, 0, z, w, () => m.quader(0, 0, 0, 0.09, 0.05, 0.06, '#9a5a44'));
  return m.balken([-0.22, 0.03, -0.06], [0.12, 0.2, 0.1], 0.03, '#5f4529').balken([0.2, 0.02, -0.16], [-0.02, 0.17, 0.02], 0.025, '#3b342d');
}
/** Laub nimmt die Farbe des einzelnen Baums an wie ein Haus seinen Putz. */
export const laubbaum = (): Modell => { const m = new Modell().rohr(0, 0, 0, 0.03, 0.022, 0.2, '#6a4c30', 4, ''); return m.leuchtend(PUTZ, () => m.klumpen(0, 0.15, 0, 0.17, 0.32, '#ffffff', 6).klumpen(0.08, 0.2, 0.05, 0.12, 0.23, '#f0f0f0', 5)); };
export const kahlerbaum = (): Modell => new Modell().rohr(0, 0, 0, 0.03, 0.014, 0.4, '#4a3b2e', 4, '').balken([0, 0.2, 0], [0.12, 0.42, 0.04], 0.018, '#4a3b2e').balken([0, 0.26, 0], [-0.1, 0.46, -0.05], 0.015, '#4a3b2e');
