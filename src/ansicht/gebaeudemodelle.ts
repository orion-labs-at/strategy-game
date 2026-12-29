import type { GebaeudeTyp, Ware } from '../schnittstelle';
import { ton } from './farben';
import { Modell } from './modell';

type P = [number, number, number];

export interface Bauwerk {
  modell: Modell;
  /** Teile, die sich im Betrieb bewegen */
  teile: { modell: Modell; art: 'pumpe' | 'rad' | 'wasserrad' | 'fahne' | 'saege'; ort: P }[];
  /** Schlote, aus denen es bei Betrieb raucht */
  rauch: P[];
}

const ZIEGEL = '#a85a3c', PUTZ = '#e9dcc0', HOLZ = '#8a6540', HOLZ_DUNKEL = '#5f4529', BETON = '#b9b4a6';
const STAHL = '#5d6a70', GLAS = '#5b7f8c', LICHT = '#f2d489', TUER = '#4a3524', ERDE = '#8a7350', DACH = '#7a3f30', SCHIEFER = '#4e5960';

const fahne = (farbe: string): Modell => {
  const m = new Modell();
  for (const s of [1, -1]) {
    const f = (x0: number, x1: number, y0: number, y1: number, hex: string) =>
      s > 0 ? m.flaeche([x0, y0, 0.003], [x1, y0, 0.003], [x1, y1, 0.003], [x0, y1, 0.003], hex) : m.flaeche([x1, y0, -0.003], [x0, y0, -0.003], [x0, y1, -0.003], [x1, y1, -0.003], hex);
    f(0, 0.28, 0, 0.06, farbe); f(0, 0.28, 0.06, 0.12, '#f4ecd8'); f(0, 0.28, 0.12, 0.18, farbe);
  }
  return m;
};

/** Eingang zeigt nach +z, dort kommt der Weg an. */
export function bauwerk(typ: GebaeudeTyp, staatsfarbe: string): Bauwerk {
  const m = new Modell(), teile: Bauwerk['teile'] = [], rauch: P[] = [];
  const hof = (w: number, t: number, hex: string) => m.quader(0, -0.3, 0, w, 0.32, t, hex);

  switch (typ) {
    case 'sitz': {
      hof(0.98, 0.98, '#c9c0aa');
      m.quader(0, 0.02, -0.06, 0.9, 0.05, 0.72, BETON);
      m.quader(0, 0.07, -0.1, 0.84, 0.34, 0.54, PUTZ);
      m.quader(0, 0.41, -0.1, 0.9, 0.04, 0.6, '#cfc2a4');
      m.satteldach(0, 0.45, -0.1, 0.84, 0.17, 0.54, SCHIEFER, PUTZ, 0.03);
      // Säulenvorbau
      m.quader(0, 0.07, 0.22, 0.4, 0.03, 0.14, BETON);
      for (const x of [-0.16, -0.055, 0.055, 0.16]) m.rohr(x, 0.1, 0.25, 0.022, 0.019, 0.3, '#f6efdd', 8);
      m.quader(0, 0.4, 0.21, 0.42, 0.05, 0.15, '#f0e6cc');
      m.bei(0, 0.45, 0.2, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.14, 0.1, 0.42, SCHIEFER, '#f0e6cc', 0.015));
      m.quader(0, 0.1, 0.172, 0.1, 0.2, 0.01, TUER);
      for (const y of [0.13, 0.28]) {
        m.fenster(0, 0.172, -0.37, -0.26, 2, y, 0.055, 0.085, GLAS).fenster(0, 0.172, 0.26, 0.37, 2, y, 0.055, 0.085, GLAS);
        m.fenster(2, 0.372, -0.34, 0.34, 6, y, 0.055, 0.085, GLAS).fenster(1, 0.422, -0.07, 0.26, 3, y, 0.055, 0.085, GLAS).fenster(3, 0.422, -0.26, 0.07, 3, y, 0.055, 0.085, GLAS);
      }
      // Turm mit Uhr und Kuppel
      m.quader(0, 0.45, -0.1, 0.22, 0.38, 0.22, PUTZ);
      m.quader(0, 0.83, -0.1, 0.26, 0.035, 0.26, '#cfc2a4');
      for (let s = 0; s < 4; s++) m.bei(0, 0.7, -0.1, s * Math.PI / 2, () => m.quader(0, 0, 0.112, 0.11, 0.09, 0.01, '#fbf6e6').quader(0, 0.04, 0.118, 0.012, 0.035, 0.006, TUER));
      m.rohr(0, 0.865, -0.1, 0.11, 0.085, 0.07, '#4f8577', 10).rohr(0, 0.935, -0.1, 0.085, 0.004, 0.09, '#4f8577', 10);
      m.rohr(0, 1.02, -0.1, 0.008, 0.006, 0.34, '#d8d2c0', 5);
      teile.push({ modell: fahne(staatsfarbe), art: 'fahne', ort: [0.006, 1.17, -0.1] });
      break;
    }
    // Stadtkern bis Zeche sind einfache Fassungen, feinere Modelle kommen noch.
    case 'stadtkern': {
      hof(0.98, 0.98, '#bdb29a');
      m.quader(-0.1, 0.02, -0.14, 0.62, 0.36, 0.4, PUTZ).satteldach(-0.1, 0.38, -0.14, 0.62, 0.24, 0.4, DACH, PUTZ, 0.03);
      m.quader(-0.1, 0.02, 0.066, 0.14, 0.18, 0.012, TUER);
      for (const y of [0.1, 0.24]) m.fenster(0, 0.062, -0.34, -0.22, 2, y, 0.06, 0.08, GLAS).fenster(0, 0.062, 0.02, 0.14, 2, y, 0.06, 0.08, GLAS);
      m.quader(0.31, 0.02, -0.18, 0.2, 0.62, 0.2, PUTZ).rohr(0.31, 0.64, -0.18, 0.15, 0.004, 0.3, SCHIEFER, 4).quader(0.31, 0.5, -0.076, 0.1, 0.09, 0.01, '#fbf6e6');
      // Marktstände
      for (const [x, z, f] of [[-0.3, 0.3, '#b4482f'], [-0.04, 0.34, '#efe6d0'], [0.24, 0.28, '#4f8577']] as const) m.quader(x, 0.02, z, 0.17, 0.08, 0.1, HOLZ).quader(x, 0.2, z, 0.21, 0.02, 0.15, f).quader(x - 0.09, 0.02, z, 0.014, 0.18, 0.014, HOLZ_DUNKEL).quader(x + 0.09, 0.02, z, 0.014, 0.18, 0.014, HOLZ_DUNKEL);
      break;
    }
    case 'ruine': {
      hof(0.96, 0.96, '#9b9080');
      m.quader(-0.3, 0.02, -0.14, 0.06, 0.52, 0.46, '#a9805f').quader(-0.08, 0.02, -0.36, 0.4, 0.34, 0.06, '#a9805f').quader(0.2, 0.02, -0.36, 0.14, 0.18, 0.06, '#98704f');
      m.fenster(1, 0.268, -0.02, -0.02, 1, 0.24, 0.09, 0.14, '#3a332c').quader(-0.12, 0.14, -0.328, 0.1, 0.14, 0.004, '#3a332c');
      for (const [x, z, r, h] of [[0.06, -0.08, 0.2, 0.17], [0.26, 0.16, 0.16, 0.12], [-0.14, 0.24, 0.15, 0.1], [0.34, -0.16, 0.1, 0.08]]) m.klumpen(x, 0.02, z, r, h, '#a39787', 6);
      for (const [x, z, w] of [[0.02, 0.34, 0.09], [0.38, 0.34, 0.07], [-0.36, 0.36, 0.08]]) m.quader(x, 0.02, z, w, w * 0.6, w * 0.8, ZIEGEL);
      m.balken([-0.16, 0.04, 0.1], [0.24, 0.3, -0.2], 0.03, HOLZ_DUNKEL).balken([0.1, 0.04, 0.24], [0.02, 0.34, -0.12], 0.024, STAHL);
      break;
    }
    case 'muehle': {
      hof(0.92, 0.92, '#a99b6e');
      m.rohr(0, 0.02, -0.08, 0.25, 0.17, 0.62, PUTZ, 10).rohr(0, 0.64, -0.08, 0.2, 0.02, 0.2, DACH, 10).quader(0, 0.02, 0.15, 0.11, 0.18, 0.03, TUER);
      for (const y of [0.3, 0.46]) m.quader(0, y, 0.115, 0.06, 0.08, 0.03, GLAS);
      const r = new Modell();
      for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + 0.4, y = Math.sin(w), z = Math.cos(w); r.balken([0, 0, 0], [0, y * 0.4, z * 0.4], 0.022, HOLZ_DUNKEL).balken([0.004, y * 0.12 + z * 0.045, z * 0.12 - y * 0.045], [0.004, y * 0.39 + z * 0.045, z * 0.39 - y * 0.045], 0.07, '#efe6d0'); }
      // Die Flügel drehen sich seitlich am Turm.
      teile.push({ modell: r, art: 'rad', ort: [0.26, 0.62, -0.02] });
      m.balken([0.1, 0.62, -0.04], [0.27, 0.62, -0.02], 0.03, HOLZ_DUNKEL);
      for (const [x, z] of [[-0.32, 0.26], [-0.22, 0.32], [-0.3, 0.36]]) m.klumpen(x, 0.02, z, 0.06, 0.12, '#ece2c8', 6);
      break;
    }
    case 'baeckerei': {
      hof(0.88, 0.88, '#b7a98a');
      m.quader(-0.04, 0.02, -0.1, 0.56, 0.3, 0.44, '#e6cfa0').satteldach(-0.04, 0.32, -0.1, 0.56, 0.22, 0.44, '#9c4a30', '#e6cfa0', 0.04);
      m.quader(-0.18, 0.02, 0.124, 0.1, 0.19, 0.012, TUER).fenster(0, 0.122, 0.06, 0.06, 1, 0.09, 0.24, 0.13, LICHT);
      m.quader(0.06, 0.24, 0.17, 0.3, 0.02, 0.12, '#b4482f').quader(0.3, 0.02, -0.2, 0.13, 0.72, 0.13, ZIEGEL);
      m.balken([-0.29, 0.3, 0.14], [-0.29, 0.3, 0.26], 0.012, STAHL).rohr(-0.29, 0.21, 0.24, 0.05, 0.05, 0.02, '#d9a552', 8);
      for (const x of [0.26, 0.35]) m.klumpen(x, 0.02, 0.28, 0.055, 0.12, '#ece2c8', 6);
      rauch.push([0.3, 0.76, -0.2]);
      break;
    }
    case 'viehhof': {
      hof(0.96, 0.96, '#8ea55a');
      m.quader(-0.14, 0.02, -0.24, 0.56, 0.2, 0.32, '#e2d6bb').satteldach(-0.14, 0.22, -0.24, 0.56, 0.2, 0.32, '#8f4a35', '#e2d6bb', 0.05).quader(-0.14, 0.02, -0.074, 0.16, 0.16, 0.012, HOLZ_DUNKEL);
      for (let i = 0; i < 8; i++) m.quader(-0.42 + i * 0.12, 0.02, 0.42, 0.02, 0.1, 0.02, HOLZ);
      m.quader(0, 0.085, 0.42, 0.86, 0.014, 0.012, HOLZ).quader(0.43, 0.085, 0.18, 0.012, 0.014, 0.48, HOLZ);
      for (const [x, z, f] of [[-0.2, 0.16, '#6e4630'], [0.08, 0.26, '#f0ead9'], [0.28, 0.1, '#6e4630'], [0.32, -0.2, '#3d3631']] as const) m.quader(x, 0.06, z, 0.13, 0.07, 0.06, f).quader(x + 0.08, 0.1, z, 0.045, 0.045, 0.04, f).quader(x - 0.045, 0.02, z, 0.016, 0.045, 0.045, f).quader(x + 0.045, 0.02, z, 0.016, 0.045, 0.045, f);
      break;
    }
    case 'schlachthof': {
      hof(0.94, 0.94, '#a59d8d');
      m.quader(-0.08, 0.02, -0.1, 0.66, 0.28, 0.5, '#cfc6b4').quader(-0.08, 0.3, -0.1, 0.7, 0.035, 0.54, SCHIEFER).quader(-0.08, 0.02, -0.1, 0.67, 0.07, 0.51, ZIEGEL);
      m.fenster(0, 0.152, -0.34, -0.14, 3, 0.15, 0.06, 0.08, GLAS).quader(0.1, 0.02, 0.156, 0.18, 0.2, 0.012, '#3c5a55').quader(0.1, 0.24, 0.2, 0.26, 0.018, 0.1, STAHL);
      m.rohr(0.34, 0.02, -0.28, 0.055, 0.04, 0.78, ZIEGEL, 10);
      rauch.push([0.34, 0.82, -0.28]);
      for (const [x, y] of [[-0.34, 0], [-0.24, 0], [-0.29, 0.07]]) m.rohr(x, 0.02 + y, 0.32, 0.045, 0.045, 0.065, '#a9b8c2', 9, '#c6d2da');
      break;
    }
    case 'zeche': {
      hof(0.96, 0.96, '#6f6a62');
      for (const [x, z] of [[-0.12, -0.2], [0.12, -0.2], [0.12, 0.04], [-0.12, 0.04]]) m.balken([x, 0.02, z], [x * 0.5, 0.86, z * 0.4 - 0.05], 0.032, '#7c3f31');
      for (const y of [0.3, 0.56]) m.quader(0, y, -0.08, 0.22, 0.02, 0.22, '#7c3f31');
      m.balken([0, 0.84, -0.06], [0, 0.04, 0.34], 0.032, '#7c3f31').quader(0, 0.84, -0.06, 0.2, 0.025, 0.2, STAHL);
      const r = new Modell();
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2; r.balken([0, Math.sin(a) * 0.1, Math.cos(a) * 0.1], [0, Math.sin(b) * 0.1, Math.cos(b) * 0.1], 0.02, '#2f3537'); if (i % 2) r.balken([0, 0, 0], [0, Math.sin(a) * 0.1, Math.cos(a) * 0.1], 0.01, '#2f3537'); }
      teile.push({ modell: r, art: 'rad', ort: [0, 0.95, -0.06] });
      m.quader(-0.32, 0.02, -0.12, 0.22, 0.28, 0.44, ZIEGEL).satteldach(-0.32, 0.3, -0.12, 0.22, 0.1, 0.44, SCHIEFER, ZIEGEL, 0.03).fenster(0, 0.102, -0.32, -0.32, 1, 0.12, 0.08, 0.09, LICHT);
      m.rohr(0.33, 0.02, 0.24, 0.15, 0.02, 0.2, '#26282a', 8).rohr(0.18, 0.02, 0.37, 0.08, 0.015, 0.1, '#2f3234', 7).quader(0.33, 0.02, -0.26, 0.16, 0.14, 0.2, '#4a4f52');
      break;
    }
    case 'wohnhaus': {
      hof(0.84, 0.84, '#86a055');
      m.quader(0, 0.02, 0.33, 0.12, 0.012, 0.2, '#c9b58d');
      m.quader(-0.06, 0.02, -0.02, 0.56, 0.3, 0.42, PUTZ);
      m.satteldach(-0.06, 0.32, -0.02, 0.56, 0.25, 0.42, '#b4482f', PUTZ);
      m.quader(0.29, 0.02, -0.06, 0.18, 0.2, 0.3, '#d9c7a2');
      m.quader(0.29, 0.22, -0.06, 0.22, 0.025, 0.34, '#8f3a27');
      m.quader(-0.2, 0.42, -0.1, 0.07, 0.24, 0.07, ZIEGEL);
      m.quader(0.02, 0.02, 0.192, 0.09, 0.18, 0.012, TUER);
      m.fenster(0, 0.192, -0.26, -0.12, 2, 0.13, 0.08, 0.1, LICHT).fenster(2, 0.232, -0.12, 0.24, 3, 0.13, 0.08, 0.1, GLAS).fenster(3, 0.342, -0.1, 0.1, 2, 0.13, 0.08, 0.1, GLAS);
      // Garten und Zaun
      m.quader(-0.3, 0.02, 0.3, 0.16, 0.02, 0.14, '#6b5233');
      for (let i = 0; i < 3; i++) m.klumpen(-0.35 + i * 0.05, 0.03, 0.3, 0.022, 0.05, '#5f8f3c', 5);
      for (let i = 0; i < 9; i++) if (i !== 4) m.quader(-0.4 + i * 0.1, 0.02, 0.41, 0.018, 0.075, 0.014, '#efe7d3');
      m.klumpen(0.32, 0.02, 0.26, 0.09, 0.2, '#6f9440', 6);
      rauch.push([-0.2, 0.68, -0.1]);
      break;
    }
    case 'bauernhof': {
      hof(0.94, 0.94, '#a88f5c');
      m.quader(-0.14, 0.02, -0.12, 0.52, 0.28, 0.4, '#a03d2b');
      m.satteldach(-0.14, 0.3, -0.12, 0.52, 0.24, 0.4, '#5d564c', '#a03d2b', 0.05);
      m.quader(-0.14, 0.02, 0.086, 0.18, 0.2, 0.014, '#efe6d0').quader(-0.14, 0.035, 0.094, 0.15, 0.17, 0.008, '#7c2d1f');
      m.balken([-0.21, 0.04, 0.1], [-0.07, 0.2, 0.1], 0.014, '#efe6d0').balken([-0.07, 0.04, 0.1], [-0.21, 0.2, 0.1], 0.014, '#efe6d0');
      m.rohr(0.28, 0.02, -0.24, 0.1, 0.1, 0.5, '#c8c4b8', 12).rohr(0.28, 0.52, -0.24, 0.105, 0.01, 0.1, '#8c9498', 12);
      m.quader(0.27, 0.02, 0.1, 0.24, 0.17, 0.2, PUTZ).satteldach(0.27, 0.19, 0.1, 0.24, 0.12, 0.2, DACH, PUTZ, 0.03).quader(0.24, 0.02, 0.202, 0.06, 0.11, 0.01, TUER).fenster(0, 0.202, 0.33, 0.33, 1, 0.08, 0.05, 0.05, LICHT);
      for (const [x, z] of [[-0.36, 0.28], [-0.24, 0.33], [-0.3, 0.38]]) m.rohr(x, 0.02, z, 0.05, 0.05, 0.075, '#dcbc62', 8, '#ecd58a');
      m.quader(0.12, 0.02, 0.38, 0.16, 0.05, 0.07, HOLZ).quader(0.12, 0.05, 0.38, 0.14, 0.022, 0.05, '#79a7b0');
      break;
    }
    case 'holzfaeller': {
      hof(0.9, 0.9, '#9a8054');
      m.quader(-0.14, 0.02, -0.14, 0.48, 0.24, 0.38, '#7a5634');
      for (let i = 1; i < 5; i++) m.quader(-0.14, 0.02 + i * 0.048, -0.14, 0.49, 0.008, 0.39, HOLZ_DUNKEL);
      m.satteldach(-0.14, 0.26, -0.14, 0.48, 0.2, 0.38, '#52683a', '#6d4c2d', 0.05);
      m.quader(-0.14, 0.02, 0.056, 0.1, 0.17, 0.012, TUER).fenster(0, 0.056, -0.3, -0.3, 1, 0.12, 0.07, 0.07, LICHT);
      // Holzstapel, Hackklotz, Sägetisch
      for (const [x, y] of [[0, 0], [0.085, 0], [0.17, 0], [0.043, 0.074], [0.128, 0.074], [0.085, 0.148]]) m.bei(0.2 + x - 0.03, 0.062 + y, -0.14, 0, () => { m.balken([0, 0, -0.2], [0, 0, 0.2], 0.078, '#8b6238'); m.quader(0, -0.026, 0.2, 0.052, 0.052, 0.006, '#e2bf86'); });
      m.quader(0.2, 0.12, 0.27, 0.3, 0.02, 0.15, HOLZ);
      for (const [x, z] of [[0.08, 0.21], [0.32, 0.21], [0.08, 0.33], [0.32, 0.33]]) m.quader(x, 0.02, z, 0.02, 0.1, 0.02, HOLZ_DUNKEL);
      m.rohr(-0.28, 0.02, 0.28, 0.055, 0.05, 0.08, '#8b6238', 8, '#e2bf86').balken([-0.28, 0.09, 0.28], [-0.2, 0.24, 0.28], 0.016, '#c9a36b').quader(-0.275, 0.09, 0.28, 0.05, 0.04, 0.015, '#b9c2c6');
      const s = new Modell(); s.bei(0, 0, 0, 0, () => { for (let i = 0; i < 12; i++) { const p = i / 12 * Math.PI * 2, q = (i + 1) / 12 * Math.PI * 2; s.flaeche([0, 0, 0.004], [Math.cos(p) * 0.075, Math.sin(p) * 0.075, 0.004], [Math.cos(q) * 0.06, Math.sin(q) * 0.06, 0.004], [0, 0, 0.004], i % 2 ? '#cfd6d8' : '#aab4b8'); s.flaeche([0, 0, -0.004], [Math.cos(q) * 0.06, Math.sin(q) * 0.06, -0.004], [Math.cos(p) * 0.075, Math.sin(p) * 0.075, -0.004], [0, 0, -0.004], '#aab4b8'); } });
      teile.push({ modell: s, art: 'saege', ort: [0.2, 0.15, 0.27] });
      break;
    }
    case 'steinbruch': {
      hof(0.94, 0.94, '#aca48f');
      m.quader(0.05, 0.02, -0.26, 0.7, 0.16, 0.3, '#8f897b', '#a59f90').quader(0.18, 0.18, -0.32, 0.42, 0.14, 0.18, '#9b9586', '#b4ae9f');
      m.quader(-0.28, 0.02, 0.12, 0.24, 0.17, 0.24, HOLZ).satteldach(-0.28, 0.19, 0.12, 0.24, 0.11, 0.24, SCHIEFER, HOLZ, 0.03).quader(-0.28, 0.02, 0.242, 0.07, 0.12, 0.01, TUER);
      for (const [x, z, w] of [[0.14, 0.12, 0.13], [0.3, 0.06, 0.1], [0.26, 0.24, 0.12], [0.1, 0.32, 0.09]]) m.quader(x, 0.02, z, w, w * 0.8, w * 0.9, '#c2bcac', '#d6d1c2');
      // Drehkran
      m.balken([-0.02, 0.02, -0.04], [-0.02, 0.62, -0.04], 0.04, HOLZ_DUNKEL).balken([-0.12, 0.02, -0.04], [-0.02, 0.36, -0.04], 0.025, HOLZ_DUNKEL).balken([-0.02, 0.3, -0.04], [0.32, 0.7, 0.08], 0.032, HOLZ);
      m.balken([-0.02, 0.61, -0.04], [0.32, 0.7, 0.08], 0.01, '#3b3a36').balken([0.32, 0.7, 0.08], [0.32, 0.34, 0.08], 0.008, '#3b3a36').quader(0.32, 0.25, 0.08, 0.1, 0.09, 0.09, '#c2bcac');
      break;
    }
    case 'erzmine': {
      hof(0.94, 0.94, '#97795a');
      // Förderturm
      const o: P[] = [[-0.05, 0.86, -0.1], [0.09, 0.86, -0.1], [0.09, 0.86, 0.04], [-0.05, 0.86, 0.04]], u: P[] = [[-0.15, 0.02, -0.22], [0.19, 0.02, -0.22], [0.19, 0.02, 0.14], [-0.15, 0.02, 0.14]];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, mitte = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        m.balken(u[i], o[i], 0.03, STAHL);
        for (const t of [0, 0.33, 0.66]) { m.balken(mitte(u[i], o[i], t + 0.33), mitte(u[j], o[j], t + 0.33), 0.018, STAHL); m.balken(mitte(u[i], o[i], t), mitte(u[j], o[j], t + 0.33), 0.012, STAHL); }
      }
      m.quader(0.02, 0.86, -0.03, 0.24, 0.025, 0.22, HOLZ_DUNKEL);
      m.quader(0.02, 0.02, -0.04, 0.2, 0.2, 0.22, '#7c5b3d').quader(0.02, 0.02, 0.072, 0.1, 0.14, 0.01, '#1d1a17');
      m.quader(-0.3, 0.02, -0.14, 0.24, 0.24, 0.44, ZIEGEL).satteldach(-0.3, 0.26, -0.14, 0.24, 0.12, 0.44, SCHIEFER, ZIEGEL, 0.03).fenster(3, 0.422, -0.02, -0.02, 1, 0.12, 0.08, 0.08, LICHT).fenster(0, 0.082, -0.3, -0.3, 1, 0.1, 0.09, 0.09, LICHT);
      m.balken([-0.22, 0.3, -0.05], [0.0, 0.93, -0.03], 0.01, '#2e2c29');
      m.rohr(0.32, 0.02, 0.26, 0.13, 0.02, 0.17, '#a4502b', 8).rohr(0.18, 0.02, 0.36, 0.08, 0.015, 0.1, '#b9683d', 7);
      for (const x of [-0.04, 0.05]) m.quader(x, 0.02, 0.28, 0.012, 0.012, 0.36, STAHL);
      m.quader(0.005, 0.04, 0.27, 0.11, 0.075, 0.13, '#4a4f52').klumpen(0.005, 0.1, 0.27, 0.05, 0.05, '#b05a30', 6);
      const r = new Modell();
      for (let i = 0; i < 12; i++) { const p = i / 12 * Math.PI * 2, q = (i + 1) / 12 * Math.PI * 2; r.balken([0, Math.sin(p) * 0.1, Math.cos(p) * 0.1], [0, Math.sin(q) * 0.1, Math.cos(q) * 0.1], 0.02, '#3a4246'); if (i % 2) r.balken([0, 0, 0], [0, Math.sin(p) * 0.1, Math.cos(p) * 0.1], 0.01, '#7a8489'); }
      teile.push({ modell: r, art: 'rad', ort: [0.02, 0.98, -0.03] });
      m.balken([-0.04, 0.88, -0.03], [-0.01, 0.98, -0.03], 0.02, STAHL).balken([0.08, 0.88, -0.03], [0.05, 0.98, -0.03], 0.02, STAHL);
      break;
    }
    case 'oelfoerderung': {
      hof(0.94, 0.94, '#8d7d62');
      m.quader(0, 0.02, -0.05, 0.16, 0.03, 0.62, BETON);
      for (const x of [-0.06, 0.06]) m.balken([x * 1.4, 0.05, -0.14], [x * 0.4, 0.45, -0.05], 0.026, '#a93b2a').balken([x * 1.4, 0.05, 0.04], [x * 0.4, 0.45, -0.05], 0.026, '#a93b2a');
      const p = new Modell();
      p.balken([0, 0, -0.3], [0, 0, 0.28], 0.045, '#c4452f').quader(0, -0.08, 0.3, 0.05, 0.16, 0.05, '#2f3537').balken([0, -0.06, 0.32], [0, -0.32, 0.32], 0.01, '#c8ccc9').quader(0, -0.05, -0.31, 0.09, 0.1, 0.05, '#2f3537');
      teile.push({ modell: p, art: 'pumpe', ort: [0, 0.47, -0.05] });
      m.rohr(0, 0.02, 0.27, 0.035, 0.03, 0.09, '#2f3537', 8);
      m.quader(0, 0.05, -0.32, 0.13, 0.11, 0.12, '#4d5a5e');
      m.rohr(0.3, 0.02, -0.18, 0.12, 0.12, 0.28, '#c9c5b7', 14, '#a7a394').rohr(0.3, 0.3, -0.18, 0.12, 0.02, 0.035, '#a7a394', 14);
      m.rohr(0.3, 0.02, 0.12, 0.1, 0.1, 0.2, '#c9c5b7', 14, '#a7a394');
      m.balken([0.02, 0.07, 0.27], [0.3, 0.07, 0.24], 0.022, STAHL).balken([0.3, 0.07, 0.24], [0.3, 0.07, 0], 0.022, STAHL);
      m.quader(-0.3, 0.02, 0.06, 0.2, 0.17, 0.24, '#5d7468').quader(-0.3, 0.19, 0.06, 0.24, 0.02, 0.28, '#43564d').quader(-0.3, 0.02, 0.182, 0.06, 0.12, 0.01, TUER).fenster(3, 0.402, 0.06, 0.06, 1, 0.1, 0.07, 0.05, LICHT);
      for (const [x, z] of [[-0.34, -0.24], [-0.24, -0.28], [-0.3, -0.36]]) m.rohr(x, 0.02, z, 0.036, 0.036, 0.09, '#26282a', 9, '#c2452f');
      break;
    }
    case 'stahlwerk': {
      hof(0.98, 0.98, '#857f73');
      m.quader(-0.1, 0.02, -0.08, 0.62, 0.34, 0.52, '#6b4b3f');
      m.satteldach(-0.1, 0.36, -0.08, 0.62, 0.14, 0.52, '#3f474a', '#6b4b3f', 0.03).quader(-0.1, 0.46, -0.08, 0.46, 0.09, 0.1, '#50595c');
      m.quader(-0.1, 0.02, 0.182, 0.22, 0.24, 0.012, '#2a2522').quader(-0.1, 0.03, 0.19, 0.15, 0.15, 0.006, '#ff9a3c').quader(-0.1, 0.03, 0.194, 0.09, 0.09, 0.006, '#ffd98a');
      m.fenster(0, 0.182, -0.35, -0.29, 2, 0.2, 0.04, 0.09, '#f0a24b').fenster(0, 0.182, 0.09, 0.15, 2, 0.2, 0.04, 0.09, '#f0a24b').fenster(3, 0.412, -0.24, 0.1, 5, 0.18, 0.045, 0.1, '#f0a24b').fenster(2, 0.342, -0.12, 0.32, 6, 0.18, 0.045, 0.1, GLAS);
      // Hochofen
      m.rohr(0.33, 0.02, -0.2, 0.13, 0.15, 0.2, '#51575a', 12).rohr(0.33, 0.22, -0.2, 0.15, 0.08, 0.34, '#6a4a3c', 12).rohr(0.33, 0.56, -0.2, 0.08, 0.07, 0.12, '#51575a', 12);
      for (const y of [0.22, 0.34, 0.46]) m.rohr(0.33, y, -0.2, 0.158 - (y - 0.22) * 0.2, 0.158 - (y - 0.22) * 0.2, 0.018, '#2f3537', 12);
      m.balken([0.33, 0.64, -0.2], [0.05, 0.62, -0.2], 0.05, '#51575a').balken([0.33, 0.02, 0.34], [0.33, 0.6, -0.1], 0.045, '#454c4f');
      for (const [x, h] of [[-0.28, 0.92], [-0.14, 1.04]]) { m.rohr(x, 0.3, -0.26, 0.05, 0.036, h - 0.3, ZIEGEL, 10).rohr(x, h - 0.1, -0.26, 0.042, 0.04, 0.04, '#efe6d0', 10); rauch.push([x, h + 0.02, -0.26]); }
      m.quader(0.34, 0.02, 0.34, 0.2, 0.035, 0.1, '#8b9ca8').quader(0.34, 0.055, 0.34, 0.16, 0.03, 0.07, '#a9b8c2');
      break;
    }
    case 'fabrik': {
      hof(0.98, 0.98, '#a39c8c');
      m.quader(-0.02, 0.02, -0.12, 0.78, 0.3, 0.6, '#b3583d');
      for (let i = 0; i < 4; i++) m.quader(-0.41 + i * 0.26, 0.02, -0.12, 0.035, 0.31, 0.62, '#8f4430');
      for (let i = 0; i < 3; i++) m.saegezahn(-0.02, 0.32, 0.08 - i * 0.2, 0.78, 0.15, 0.2, '#5d666a', '#bcd6da', '#b3583d');
      m.fenster(0, 0.182, -0.33, -0.21, 2, 0.13, 0.08, 0.11, LICHT).fenster(0, 0.182, 0.17, 0.29, 2, 0.13, 0.08, 0.11, LICHT).fenster(1, 0.372, -0.04, 0.3, 4, 0.13, 0.08, 0.11, GLAS).fenster(3, 0.412, -0.3, 0.04, 4, 0.13, 0.08, 0.11, GLAS);
      m.quader(-0.02, 0.02, 0.184, 0.18, 0.2, 0.014, '#3c5a55').quader(-0.02, 0.25, 0.22, 0.24, 0.018, 0.09, '#5d666a');
      m.quader(0.3, 0.02, -0.34, 0.14, 0.1, 0.14, '#8f4430').rohr(0.3, 0.12, -0.34, 0.055, 0.04, 0.84, ZIEGEL, 12).rohr(0.3, 0.84, -0.34, 0.046, 0.045, 0.05, '#efe6d0', 12);
      rauch.push([0.3, 0.98, -0.34]);
      for (const [x, y, z] of [[0.26, 0, 0.34], [0.38, 0, 0.32], [0.31, 0.09, 0.33], [0.36, 0, 0.42]]) m.quader(x, 0.02 + y, z, 0.1, 0.09, 0.09, '#c98a55', '#dda873');
      break;
    }
    case 'kraftwerk': {
      hof(0.98, 0.98, '#8f897c');
      // Maschinenhaus mit hohen Fenstern, dahinter das Kesselhaus
      m.quader(-0.12, 0.02, 0.08, 0.62, 0.3, 0.34, '#a9573c').quader(-0.12, 0.32, 0.08, 0.66, 0.035, 0.38, '#d8cdb2').quader(-0.12, 0.355, 0.08, 0.4, 0.05, 0.16, '#b7d2d4');
      m.quader(-0.12, 0.02, -0.24, 0.62, 0.46, 0.32, '#8c4631').quader(-0.12, 0.48, -0.24, 0.66, 0.03, 0.36, '#4e5960');
      m.fenster(0, 0.252, -0.37, -0.22, 2, 0.08, 0.075, 0.19, LICHT).fenster(0, 0.252, -0.02, 0.13, 2, 0.08, 0.075, 0.19, LICHT).fenster(3, 0.432, -0.34, 0.18, 5, 0.1, 0.06, 0.17, LICHT).fenster(2, 0.402, -0.12, 0.36, 5, 0.26, 0.06, 0.13, GLAS);
      m.quader(-0.12, 0.02, 0.254, 0.09, 0.19, 0.012, '#3c5a55');
      for (const [x, h] of [[-0.3, 1.16], [-0.06, 1.16]]) { m.rohr(x, 0.51, -0.26, 0.068, 0.044, h - 0.51, ZIEGEL, 12).rohr(x, h - 0.2, -0.26, 0.053, 0.05, 0.05, '#efe6d0', 12).rohr(x, h - 0.08, -0.26, 0.048, 0.046, 0.05, '#efe6d0', 12); rauch.push([x, h + 0.02, -0.26]); }
      // Kohlehalde und Umspannfeld
      m.rohr(0.34, 0.02, -0.3, 0.14, 0.02, 0.22, '#26282a', 9).balken([0.34, 0.07, -0.18], [0.18, 0.07, -0.14], 0.026, STAHL);
      m.quader(0.34, 0.02, 0.22, 0.24, 0.02, 0.36, BETON);
      for (const z of [0.12, 0.3]) { m.quader(0.34, 0.04, z, 0.13, 0.12, 0.1, '#5d7468'); for (const x of [0.3, 0.34, 0.38]) m.rohr(x, 0.16, z, 0.012, 0.008, 0.06, '#e9dcc0', 6); }
      for (const x of [0.25, 0.43]) m.quader(x, 0.02, 0.21, 0.018, 0.44, 0.018, STAHL);
      m.quader(0.34, 0.44, 0.21, 0.22, 0.018, 0.018, STAHL);
      for (const x of [0.3, 0.34, 0.38]) m.balken([x, 0.44, 0.21], [x, 0.22, 0.3], 0.005, '#26282a');
      break;
    }
    case 'flusskraftwerk': {
      hof(0.96, 0.96, '#9aa06a');
      // Mühlgraben neben dem Haus
      m.quader(0.31, 0.02, 0, 0.3, 0.05, 0.94, BETON).quader(0.31, 0.06, 0, 0.22, 0.014, 0.95, '#6fa6b4');
      m.quader(0.31, 0.02, -0.38, 0.34, 0.24, 0.05, BETON);
      for (const x of [0.24, 0.31, 0.38]) m.quader(x, 0.1, -0.35, 0.05, 0.13, 0.012, HOLZ_DUNKEL);
      m.quader(-0.15, 0.02, -0.02, 0.5, 0.34, 0.6, '#b8b1a0').quader(-0.15, 0.02, -0.02, 0.53, 0.07, 0.63, '#8f897b');
      m.satteldach(-0.15, 0.36, -0.02, 0.5, 0.2, 0.6, SCHIEFER, '#b8b1a0', 0.04);
      m.fenster(0, 0.282, -0.32, -0.32, 1, 0.13, 0.08, 0.14, LICHT).fenster(0, 0.282, 0.02, 0.02, 1, 0.13, 0.08, 0.14, LICHT).fenster(3, 0.402, -0.2, 0.16, 3, 0.13, 0.08, 0.14, LICHT).quader(-0.15, 0.02, 0.284, 0.11, 0.21, 0.012, '#3c5a55');
      const rad = new Modell(), n = 12, r = 0.2;
      for (let i = 0; i < n; i++) {
        const p = i / n * Math.PI * 2, q = (i + 1) / n * Math.PI * 2;
        for (const x of [-0.07, 0.07]) { rad.balken([x, Math.sin(p) * r, Math.cos(p) * r], [x, Math.sin(q) * r, Math.cos(q) * r], 0.022, HOLZ_DUNKEL); if (i % 2) rad.balken([x, 0, 0], [x, Math.sin(p) * r, Math.cos(p) * r], 0.014, HOLZ); }
        rad.balken([-0.075, Math.sin(p) * r, Math.cos(p) * r], [0.075, Math.sin(p) * r, Math.cos(p) * r], 0.03, HOLZ);
      }
      teile.push({ modell: rad, art: 'wasserrad', ort: [0.31, 0.25, 0.04] });
      m.balken([0.1, 0.25, 0.04], [0.42, 0.25, 0.04], 0.028, STAHL).quader(0.435, 0.02, 0.04, 0.04, 0.25, 0.08, BETON);
      // Strommast
      m.balken([-0.4, 0.02, 0.38], [-0.4, 0.62, 0.38], 0.026, HOLZ_DUNKEL).balken([-0.47, 0.56, 0.38], [-0.33, 0.56, 0.38], 0.018, HOLZ_DUNKEL);
      for (const x of [-0.46, -0.34]) { m.rohr(x, 0.57, 0.38, 0.01, 0.008, 0.035, '#e9dcc0', 6); m.balken([x, 0.6, 0.38], [-0.3, 0.44, 0.27], 0.005, '#26282a'); }
      m.klumpen(-0.42, 0.02, -0.4, 0.07, 0.16, '#6f9440', 6);
      break;
    }
    case 'lagerhaus': {
      hof(0.96, 0.96, '#a9977a');
      m.quader(0, 0.02, -0.12, 0.8, 0.07, 0.62, BETON);
      m.quader(0, 0.09, -0.14, 0.72, 0.26, 0.5, '#93784f');
      for (let i = 0; i < 8; i++) m.quader(-0.35 + i * 0.1, 0.09, -0.14, 0.012, 0.262, 0.51, '#6d5738');
      m.satteldach(0, 0.35, -0.14, 0.72, 0.2, 0.5, '#6c8791', '#93784f', 0.06);
      for (const x of [-0.18, 0.18]) m.quader(x, 0.09, 0.118, 0.2, 0.2, 0.016, '#3f5a50').quader(x, 0.09, 0.128, 0.012, 0.2, 0.004, '#28403a');
      m.quader(0, 0.02, 0.24, 0.3, 0.035, 0.12, HOLZ);
      for (const [x, y, z] of [[-0.36, 0, 0.32], [-0.25, 0, 0.34], [-0.31, 0.09, 0.33]]) m.quader(x, 0.02 + y, z, 0.1, 0.09, 0.09, '#b98650', '#cfa06c');
      for (const [x, z] of [[0.28, 0.32], [0.37, 0.3], [0.34, 0.4]]) m.rohr(x, 0.02, z, 0.04, 0.04, 0.1, '#7a5634', 9, '#a07a4c');
      break;
    }
    case 'vorposten': {
      hof(0.9, 0.9, '#97895f');
      const n = 14;
      for (let i = 0; i < n; i++) {
        const w = i / n * Math.PI * 2, x = Math.sin(w) * 0.38, z = Math.cos(w) * 0.38;
        if (z > 0.33) continue;
        m.rohr(x, 0.02, z, 0.034, 0.034, 0.17, HOLZ, 6).rohr(x, 0.19, z, 0.034, 0.002, 0.05, '#a57c50', 6);
      }
      for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]]) m.balken([x * 1.25, 0.02, z * 1.25], [x, 0.56, z], 0.036, HOLZ_DUNKEL);
      for (const s of [-1, 1]) { m.balken([-0.16, 0.06, 0.155 * s], [0.14, 0.5, 0.135 * s], 0.018, HOLZ_DUNKEL).balken([0.155 * s, 0.06, 0.16], [0.135 * s, 0.5, -0.14], 0.018, HOLZ_DUNKEL); }
      m.quader(0, 0.56, 0, 0.42, 0.035, 0.42, HOLZ);
      for (let s = 0; s < 4; s++) m.bei(0, 0.595, 0, s * Math.PI / 2, () => m.quader(0, 0, 0.19, 0.4, 0.1, 0.018, '#a57c50'));
      for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]]) m.quader(x, 0.59, z, 0.025, 0.24, 0.025, HOLZ_DUNKEL);
      m.rohr(0, 0.83, 0, 0.31, 0.01, 0.17, '#5d6f45', 4);
      m.rohr(0, 0.97, 0, 0.009, 0.007, 0.36, '#d8d2c0', 5);
      teile.push({ modell: fahne(staatsfarbe), art: 'fahne', ort: [0.006, 1.14, 0] });
      m.quader(-0.24, 0.02, 0.02, 0.1, 0.08, 0.14, ERDE);
      break;
    }
  }
  return { modell: m, teile, rauch };
}

/** Gerüst um eine Baustelle, passend zur Höhe des fertigen Gebäudes */
export function geruest(hoehe: number): Modell {
  const m = new Modell(), h = Math.max(0.35, Math.min(0.95, hoehe * 0.85)), r = 0.42;
  m.quader(0, -0.3, 0, 0.92, 0.31, 0.92, ERDE);
  for (const [x, z] of [[-r, -r], [0, -r], [r, -r], [r, 0], [r, r], [-r, r], [-r, 0]]) m.balken([x, 0, z], [x, h, z], 0.022, '#c09a63');
  for (let y = 0.22; y < h; y += 0.24) {
    m.balken([-r, y, -r], [r, y, -r], 0.018, '#a8834f').balken([-r, y, -r], [-r, y, r], 0.018, '#a8834f').balken([r, y, -r], [r, y, r], 0.018, '#a8834f');
    m.quader(0, y, -r + 0.03, r * 2, 0.012, 0.08, HOLZ).quader(-r + 0.03, y, 0, 0.08, 0.012, r * 2, HOLZ);
  }
  m.balken([r, 0, -r], [r, h, r], 0.012, '#a8834f');
  return m;
}

/** Was ein Träger auf dem Rücken hat, etwa 0,16 Felder groß, Mitte unten bei 0 */
export function warenmodell(ware: Ware): Modell {
  const m = new Modell();
  switch (ware) {
    case 'holz': for (const [y, z] of [[0.03, -0.03], [0.03, 0.03], [0.08, 0]]) { m.balken([-0.12, y, z], [0.12, y, z], 0.05, '#8b6238'); m.quader(0.121, y - 0.017, z, 0.004, 0.034, 0.034, '#e2bf86').quader(-0.121, y - 0.017, z, 0.004, 0.034, 0.034, '#e2bf86'); } break;
    case 'stein': m.quader(0, 0, 0, 0.14, 0.1, 0.11, '#b6b0a1', '#d2ccbd'); break;
    case 'kohle': m.klumpen(-0.03, 0, 0, 0.065, 0.1, '#2b2d30', 6).klumpen(0.045, 0, 0.02, 0.05, 0.08, '#3d4146', 5); break;
    case 'getreide': m.balken([0, 0.02, 0], [0, 0.14, 0], 0.05, '#d9b35a').rohr(0, 0.1, 0, 0.035, 0.07, 0.08, '#ecd08b', 7).quader(0, 0.065, 0, 0.06, 0.016, 0.06, '#8c5a2b'); break;
    case 'mehl': m.klumpen(0, 0, 0, 0.075, 0.15, '#f1ead8', 7).rohr(0, 0.12, 0, 0.02, 0.035, 0.03, '#ffffff', 6); break;
    case 'vieh': m.quader(0, 0.04, 0, 0.14, 0.07, 0.07, '#7a4c33').quader(0.09, 0.08, 0, 0.05, 0.05, 0.045, '#efe6d3'); for (const x of [-0.05, 0.05]) m.quader(x, 0, 0, 0.018, 0.045, 0.05, '#5a3725'); break;
    case 'nahrung': m.klumpen(0, 0, 0, 0.075, 0.15, '#dcb865', 7).rohr(0, 0.12, 0, 0.02, 0.035, 0.03, '#ecd58a', 6); break;
    case 'erz': m.klumpen(-0.03, 0, 0, 0.06, 0.1, '#a4502b', 6).klumpen(0.045, 0, 0.02, 0.045, 0.08, '#c9793f', 5); break;
    case 'oel': m.rohr(0, 0, 0, 0.055, 0.055, 0.15, '#26282a', 10, '#5a6063').rohr(0, 0.055, 0, 0.057, 0.057, 0.04, '#c2452f', 10); break;
    case 'stahl': for (const y of [0, 0.05]) m.quader(0, y, 0, 0.26, 0.012, 0.06, '#a9b8c2').quader(0, y + 0.012, 0, 0.26, 0.022, 0.014, '#7d8d98').quader(0, y + 0.034, 0, 0.26, 0.012, 0.06, '#c6d2da'); break;
    case 'gueter': m.quader(0, 0, 0, 0.14, 0.12, 0.12, '#c98a55', '#dda873').quader(0, 0, 0, 0.142, 0.122, 0.022, '#f3e6c4'); break;
  }
  return m;
}

/** Rumpf eines Trägers, Füße bei 0, Blick nach +z */
export function rumpf(farbe: string): Modell {
  const m = new Modell();
  m.quader(0, 0.12, 0, 0.1, 0.13, 0.065, farbe).quader(0, 0.115, 0, 0.104, 0.02, 0.07, ton(farbe, -0.35));
  m.quader(-0.063, 0.13, 0.012, 0.026, 0.11, 0.035, ton(farbe, -0.15)).quader(0.063, 0.13, 0.012, 0.026, 0.11, 0.035, ton(farbe, -0.15));
  m.quader(0, 0.255, 0.004, 0.062, 0.062, 0.06, '#dfae86').quader(0, 0.305, 0.004, 0.074, 0.022, 0.072, '#4a4338').quader(0, 0.303, 0.046, 0.06, 0.01, 0.03, '#3a342b');
  return m;
}

/** Protestschild auf einem Stab, Hand bei 0 */
export function protestschild(): Modell {
  return new Modell().quader(0, 0, 0, 0.012, 0.34, 0.012, '#8a6540').quader(0, 0.24, 0.008, 0.2, 0.12, 0.01, '#f4ecd8').quader(0, 0.315, 0.014, 0.14, 0.014, 0.004, '#a3231a').quader(0, 0.28, 0.014, 0.15, 0.014, 0.004, '#a3231a');
}

/** Ein Bein, Hüfte bei 0 */
export function bein(): Modell { return new Modell().quader(0, -0.12, 0, 0.036, 0.12, 0.042, '#3f3a33').quader(0, -0.12, 0.012, 0.038, 0.024, 0.062, '#231f1a'); }

/** Brücke über ein Flussfeld, Fahrtrichtung entlang z */
export function brueckenmodell(): Modell {
  const m = new Modell();
  m.quader(0, 0.26, 0, 0.42, 0.05, 1.04, '#9c7748', '#b48c58');
  for (let i = 0; i < 9; i++) m.quader(0, 0.311, -0.46 + i * 0.115, 0.42, 0.006, 0.09, i % 2 ? '#b99260' : '#a8824f');
  for (const x of [-0.2, 0.2]) {
    for (const z of [-0.4, 0, 0.4]) m.quader(x, -0.45, z, 0.05, 0.98, 0.05, HOLZ_DUNKEL);
    m.quader(x, 0.46, 0, 0.026, 0.026, 1.04, HOLZ_DUNKEL);
  }
  return m;
}
