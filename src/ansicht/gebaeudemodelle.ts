import type { GebaeudeTyp, Stadtgesicht, Ware } from '../schnittstelle';
import { BETON, brezel, DACH, ERDE, fahne, GLAS, HOLZ, HOLZ_DUNKEL, kuh, LICHT, PUTZ, RUSS, SCHIEFER, STAHL, TUER, WEISS, zaun, ZIEGEL, type P } from './bauteile';
import { ton } from './farben';
import { Modell } from './modell';
import { ruine, RUINEN, wohnhaus, WOHNHAEUSER } from './stadtmodelle';
import { regierungssitz, stadtkern, STADTKERNE, stilhaus, STILHAEUSER } from './stilmodelle';

export interface Bauwerk {
  modell: Modell;
  /** Teile, die sich im Betrieb bewegen */
  teile: { modell: Modell; art: 'pumpe' | 'rad' | 'fluegel' | 'wasserrad' | 'fahne' | 'saege' | 'kran'; ort: P }[];
  /** Schlote, aus denen es bei Betrieb raucht */
  rauch: P[];
}

/** Welche Fassung eines Modells: Stufe bei Wohnhäusern, Variante bei allem, was sich nicht gleichen soll */
export interface Bauart {
  stufe: number; variante: number;
  /** Altes oder neues Stadtbild. Ohne Angabe ist über die Stadt noch nicht entschieden. */
  stil?: Stadtgesicht['art'];
  /** Neue Innenstadt mit Hochhaus */
  hoch?: boolean;
  /** Die Innenstadt entsteht gerade: Das Modell wächst mit dem Baufortschritt und hat einen Kran. */
  waechst?: boolean;
}
export const GRUNDART: Bauart = { stufe: 1, variante: 0 };
/** Zahl der Varianten je Typ, 1 wenn es nur eine gibt */
export const varianten = (typ: GebaeudeTyp, stil?: Bauart['stil']): number => typ === 'wohnhaus' ? stil && stil !== 'offen' ? STILHAEUSER : WOHNHAEUSER : typ === 'ruine' ? RUINEN : typ === 'stadtkern' ? STADTKERNE : typ === 'sitz' ? 2 : 1;

/** Eingang zeigt nach +z, dort kommt der Weg an. */
export function bauwerk(typ: GebaeudeTyp, staatsfarbe: string, { stufe, variante, stil = 'offen', hoch, waechst }: Bauart = GRUNDART): Bauwerk {
  const m = new Modell(), teile: Bauwerk['teile'] = [], rauch: P[] = [];
  const hof = (w: number, t: number, hex: string) => m.quader(0, -0.3, 0, w, 0.32, t, hex);

  switch (typ) {
    case 'sitz': {
      if (variante) { regierungssitz(m, teile, staatsfarbe, { variante, stil, waechst }); break; }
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
    case 'stadtkern': stadtkern(m, teile, { variante, stil, hoch, waechst }); break;
    case 'ruine': ruine(m, variante); break;
    case 'wohnhaus': if (stil === 'offen') wohnhaus(m, rauch, stufe, variante); else stilhaus(m, rauch, stil, stufe, variante); break;
    case 'muehle': {
      hof(0.94, 0.94, '#a99b6e');
      m.quader(-0.02, 0.02, 0.3, 0.2, 0.006, 0.36, '#c9b58d');
      // Achteckiger Turm: unten Stein, darüber Schindeln, oben die drehbare Haube
      m.rohr(-0.04, 0.02, -0.1, 0.25, 0.225, 0.2, '#e4d8bd', 8).rohr(-0.04, 0.22, -0.1, 0.215, 0.135, 0.42, '#7d6a4f', 8, '');
      for (const [y, r] of [[0.3, 0.205], [0.38, 0.19], [0.46, 0.174], [0.54, 0.159]]) m.rohr(-0.04, y, -0.1, r + 0.004, r - 0.002, 0.012, '#6a583f', 8, '');
      m.rohr(-0.04, 0.2, -0.1, 0.3, 0.3, 0.02, HOLZ, 12);
      for (let i = 0; i < 12; i++) { const w = i / 12 * Math.PI * 2, x = -0.04 + Math.sin(w) * 0.29, z = -0.1 + Math.cos(w) * 0.29; m.quader(x, 0.22, z, 0.012, 0.06, 0.012, WEISS); const v = (i + 1) / 12 * Math.PI * 2; m.balken([x, 0.28, z], [-0.04 + Math.sin(v) * 0.29, 0.28, -0.1 + Math.cos(v) * 0.29], 0.01, WEISS); if (i % 2) m.balken([x, 0.2, z], [-0.04 + Math.sin(w) * 0.235, 0.1, -0.1 + Math.cos(w) * 0.235], 0.014, HOLZ_DUNKEL); }
      m.rohr(-0.04, 0.64, -0.1, 0.155, 0.13, 0.05, DACH, 8, '').rohr(-0.04, 0.69, -0.1, 0.13, 0.03, 0.13, DACH, 8);
      m.quader(-0.04, 0.02, 0.118, 0.1, 0.15, 0.02, TUER).fenster(0, 0.08, -0.04, -0.04, 1, 0.33, 0.05, 0.07, LICHT).fenster(0, 0.045, -0.04, -0.04, 1, 0.5, 0.042, 0.05, LICHT).fenster(1, 0.155, 0.1, 0.1, 1, 0.38, 0.045, 0.06, LICHT).fenster(3, 0.235, -0.1, -0.1, 1, 0.38, 0.045, 0.06, LICHT);
      const f = new Modell();
      f.rohr(0, -0.03, 0.02, 0.03, 0.03, 0.06, HOLZ_DUNKEL, 8);
      for (let i = 0; i < 4; i++) {
        const w = i * Math.PI / 2 + 0.5, c = Math.cos(w), s = Math.sin(w), q = (a: number, b: number): P => [c * a - s * b, s * a + c * b, 0.02 + b * 0.16];
        f.balken([0, 0, 0.02], [c * 0.43, s * 0.43, 0.02], 0.02, HOLZ_DUNKEL);
        for (const v of [0, 1]) { const [A, B, C, D] = [q(0.1, 0.008), q(0.42, 0.008), q(0.42, 0.092), q(0.1, 0.092)]; if (v) f.flaeche(A, B, C, D, '#f0e8d4'); else f.flaeche(D, C, B, A, '#d8ceb4'); }
        for (const a of [0.1, 0.18, 0.26, 0.34, 0.42]) f.balken(q(a, 0), q(a, 0.096), 0.008, HOLZ);
        f.balken(q(0.1, 0.094), q(0.42, 0.094), 0.009, HOLZ);
      }
      teile.push({ modell: f, art: 'fluegel', ort: [-0.04, 0.66, 0.1] });
      m.balken([-0.04, 0.66, -0.06], [-0.04, 0.66, 0.11], 0.034, HOLZ_DUNKEL).balken([-0.04, 0.66, -0.22], [-0.04, 0.24, -0.4], 0.02, HOLZ_DUNKEL);
      // Müllerhaus, Säcke und Karren
      m.quader(0.31, 0.02, -0.16, 0.22, 0.17, 0.3, PUTZ).bei(0.31, 0.19, -0.16, Math.PI / 2, () => m.satteldach(0, 0, 0, 0.3, 0.13, 0.22, DACH, PUTZ, 0.03)).fenster(0, -0.008, 0.31, 0.31, 1, 0.08, 0.06, 0.06, LICHT).fenster(1, 0.422, 0.1, 0.24, 2, 0.08, 0.05, 0.06, LICHT);
      for (const [x, z, h] of [[-0.34, 0.24, 0.1], [-0.26, 0.29, 0.11], [-0.36, 0.33, 0.09], [-0.28, 0.38, 0.1]]) m.klumpen(x, 0.02, z, 0.046, h, '#ece2c8', 6);
      m.quader(0.28, 0.07, 0.26, 0.2, 0.016, 0.12, HOLZ).quader(0.28, 0.086, 0.205, 0.2, 0.034, 0.01, HOLZ_DUNKEL).quader(0.28, 0.086, 0.315, 0.2, 0.034, 0.01, HOLZ_DUNKEL).balken([0.38, 0.075, 0.26], [0.46, 0.05, 0.3], 0.014, HOLZ_DUNKEL);
      for (const z of [0.195, 0.325]) m.bei(0.26, 0.062, z, Math.PI / 2, () => m.speichenrad(0.04, HOLZ_DUNKEL, HOLZ, 0.012, 8));
      m.klumpen(0.25, 0.085, 0.26, 0.042, 0.075, '#e2c36d', 6).klumpen(0.32, 0.085, 0.25, 0.042, 0.07, '#d9b35a', 6);
      break;
    }
    case 'baeckerei': {
      const wand = '#ecd3a0', dach = '#9c4a30';
      hof(0.92, 0.92, '#b7a98a');
      m.quader(0, 0.02, 0.36, 0.86, 0.008, 0.18, '#cbbfa4');
      // Ladenhaus mit Schaufenster, dahinter die Backstube
      m.quader(-0.1, 0.02, -0.02, 0.52, 0.34, 0.36, wand).quader(-0.1, 0.02, -0.02, 0.535, 0.04, 0.375, '#a0583f').satteldach(-0.1, 0.36, -0.02, 0.52, 0.25, 0.36, dach, wand, 0.035);
      m.quader(-0.22, 0.02, 0.164, 0.09, 0.175, 0.01, '#6b3f26').leuchtend(0.5, () => m.quader(-0.22, 0.1, 0.168, 0.05, 0.07, 0.008, LICHT));
      m.fenster(0, 0.162, -0.01, -0.01, 1, 0.075, 0.25, 0.13, '#ffe3a1', '#6b3f26');
      // Brote in der Auslage, davor die Markise
      m.quader(-0.01, 0.075, 0.176, 0.25, 0.012, 0.02, HOLZ);
      for (let i = 0; i < 6; i++) m.klumpen(-0.115 + i * 0.042, 0.085, 0.178, 0.019, 0.028, i % 2 ? '#c07f35' : '#dca04f', 5);
      for (let i = 0; i < 8; i++) { const a = -0.16 + i * 0.038, b = a + 0.038, h = i % 2 ? WEISS : '#b4482f'; m.flaeche([a, 0.2, 0.29], [b, 0.2, 0.29], [b, 0.25, 0.164], [a, 0.25, 0.164], h).flaeche([a, 0.178, 0.29], [b, 0.178, 0.29], [b, 0.2, 0.29], [a, 0.2, 0.29], h); }
      m.fenster(0, 0.162, -0.24, 0.04, 3, 0.275, 0.05, 0.06, LICHT).fenster(3, 0.362, -0.02, 0.06, 2, 0.13, 0.05, 0.08, LICHT).fenster(3, 0.362, 0.02, 0.02, 1, 0.42, 0.06, 0.07, LICHT).fenster(1, 0.162, 0.02, 0.02, 1, 0.42, 0.06, 0.07, LICHT);
      // Goldene Brezel auf dem Schild, groß genug für die Straße
      m.quader(0.34, 0.02, 0.26, 0.022, 0.42, 0.022, '#2f3537').quader(0.34, 0.02, 0.26, 0.07, 0.03, 0.07, BETON);
      m.bei(0.34, 0.53, 0.26, 0.45, () => brezel(m, 0.115, 0.036, '#dba03a'));
      m.quader(0.18, 0.02, -0.28, 0.42, 0.22, 0.28, '#c9a878').quader(0.18, 0.24, -0.28, 0.46, 0.03, 0.32, '#6f5a48').quader(0.32, 0.02, -0.3, 0.14, 0.7, 0.14, ZIEGEL).quader(0.32, 0.72, -0.3, 0.17, 0.025, 0.17, '#8a4631').quader(0.32, 0.745, -0.3, 0.09, 0.04, 0.09, RUSS);
      m.quader(0.1, 0.02, -0.137, 0.09, 0.14, 0.01, TUER).fenster(0, -0.14, 0.2, 0.2, 1, 0.09, 0.05, 0.07, LICHT).fenster(1, 0.392, 0.18, 0.18, 1, 0.09, 0.06, 0.07, LICHT);
      rauch.push([0.32, 0.8, -0.3]);
      // Mehlsäcke, Holz und das Lieferrad
      for (const [x, z] of [[0.24, -0.06], [0.31, -0.03], [0.27, 0.03]]) m.klumpen(x, 0.02, z, 0.042, 0.095, '#ece2c8', 6);
      for (const [y, z] of [[0, -0.32], [0, -0.26], [0.045, -0.29]]) m.balken([-0.36, 0.045 + y, z], [-0.14, 0.045 + y, z], 0.045, '#9c7144');
      m.bei(-0.34, 0.058, 0.33, 0.25, () => { for (const x of [-0.065, 0.065]) m.bei(x, 0, 0, Math.PI / 2, () => m.speichenrad(0.036, '#26282a', '#8b9ca8', 0.008, 10)); m.balken([-0.065, 0, 0], [0, 0.05, 0], 0.01, '#3f6b52').balken([0, 0.05, 0], [0.065, 0, 0], 0.01, '#3f6b52').balken([0.05, 0.075, 0], [0.065, 0, 0], 0.01, '#3f6b52').quader(-0.02, 0.055, 0, 0.034, 0.01, 0.018, TUER).quader(0.085, 0.04, 0, 0.06, 0.045, 0.055, '#c98a55').klumpen(0.085, 0.08, 0, 0.026, 0.024, '#dca04f', 5); });
      break;
    }
    case 'viehhof': {
      hof(0.98, 0.98, '#8dab55');
      m.quader(-0.18, 0.02, -0.03, 0.5, 0.004, 0.16, '#b09a68');
      // Stall mit Heuboden
      const wand = '#e6dabe', dach = '#8f4a35';
      m.quader(-0.2, 0.02, -0.27, 0.5, 0.19, 0.3, wand).quader(-0.2, 0.02, -0.27, 0.515, 0.045, 0.315, '#a39787').satteldach(-0.2, 0.21, -0.27, 0.5, 0.25, 0.3, dach, '#8a6540', 0.045);
      m.quader(-0.2, 0.02, -0.116, 0.15, 0.15, 0.012, '#5f7a4a').balken([-0.27, 0.03, -0.106], [-0.13, 0.16, -0.106], 0.012, WEISS).balken([-0.13, 0.03, -0.106], [-0.27, 0.16, -0.106], 0.012, WEISS).fenster(0, -0.118, -0.39, -0.32, 2, 0.11, 0.045, 0.045, LICHT).fenster(0, -0.118, -0.08, -0.01, 2, 0.11, 0.045, 0.045, LICHT).fenster(3, 0.452, -0.27, -0.27, 1, 0.27, 0.08, 0.08, '#d9b35a', HOLZ_DUNKEL);
      m.rohr(0.13, 0.02, -0.36, 0.075, 0.075, 0.36, '#c8c4b8', 10).rohr(0.13, 0.38, -0.36, 0.08, 0.01, 0.07, '#8c9498', 10);
      // Weide mit Zaun, Tränke und Herde
      zaun(m, -0.46, 0.45, 0.46, 0.45, 9, HOLZ, 0.1); zaun(m, 0.46, 0.45, 0.46, -0.44, 9, HOLZ, 0.1); zaun(m, -0.46, 0.45, -0.46, 0.02, 4, HOLZ, 0.1); zaun(m, 0.46, -0.44, 0.24, -0.44, 2, HOLZ, 0.1);
      kuh(m, -0.24, 0.2, 0.3, '#7a4c33', WEISS); kuh(m, 0.06, 0.3, -0.5, WEISS, '#33302c', true); kuh(m, 0.27, 0.14, 2.2, '#7a4c33', WEISS, true); kuh(m, 0.02, 0.09, 3.5, WEISS, '#33302c'); kuh(m, 0.33, -0.18, 1.2, '#6b4029', WEISS); kuh(m, -0.28, 0.36, -2.8, '#6b4029', WEISS, true);
      m.quader(0.3, 0.02, 0.35, 0.18, 0.045, 0.07, HOLZ_DUNKEL).quader(0.3, 0.052, 0.35, 0.16, 0.016, 0.05, '#79a7b0');
      for (const [x, z] of [[-0.02, -0.07], [0.035, -0.05]]) m.rohr(x, 0.02, z, 0.022, 0.022, 0.05, '#aebac0', 7).rohr(x, 0.07, z, 0.022, 0.012, 0.016, '#c6d2da', 7);
      m.bei(0.36, 0.075, -0.33, 0.4, () => m.balken([-0.05, 0, 0], [0.05, 0, 0], 0.1, '#dcbc62'));
      m.klumpen(0.12, 0.02, -0.18, 0.06, 0.05, '#dcbc62', 6);
      break;
    }
    case 'schlachthof': {
      const wand = '#b0553d', band = '#efe8d8';
      hof(0.96, 0.96, '#a59d8d');
      // Halle aus Klinker mit hellem Fliesenband und Lüftern
      m.quader(-0.1, 0.02, -0.12, 0.66, 0.3, 0.46, wand).quader(-0.1, 0.02, -0.12, 0.67, 0.06, 0.47, '#8d8573').quader(-0.1, 0.24, -0.12, 0.668, 0.035, 0.468, band).satteldach(-0.1, 0.32, -0.12, 0.66, 0.11, 0.46, SCHIEFER, wand, 0.03);
      m.quader(-0.1, 0.415, -0.12, 0.42, 0.05, 0.09, band).quader(-0.1, 0.465, -0.12, 0.46, 0.016, 0.14, SCHIEFER);
      for (const x of [-0.24, -0.1, 0.04]) m.quader(x, 0.42, -0.073, 0.09, 0.036, 0.006, '#6f7a80');
      m.fenster(0, 0.112, -0.37, -0.21, 3, 0.11, 0.05, 0.1, LICHT).fenster(3, 0.432, -0.28, 0.04, 4, 0.11, 0.055, 0.1, LICHT).fenster(2, 0.352, -0.16, 0.36, 6, 0.11, 0.05, 0.1, LICHT).fenster(1, 0.232, 0.0, 0.28, 3, 0.11, 0.055, 0.1, LICHT);
      // Rampe, Tor und Kühlwagen
      m.quader(0.02, 0.02, 0.18, 0.32, 0.05, 0.12, BETON).quader(0.02, 0.07, 0.114, 0.18, 0.16, 0.01, '#3c5a55').quader(0.02, 0.25, 0.18, 0.34, 0.016, 0.13, STAHL);
      m.bei(0.02, 0.02, 0.34, Math.PI / 2, () => { m.quader(0, 0.03, -0.05, 0.13, 0.12, 0.2, WEISS).quader(0, 0.065, -0.05, 0.132, 0.025, 0.202, '#4f7a86').quader(0, 0.03, 0.1, 0.12, 0.075, 0.075, '#4f7a86').quader(0, 0.075, 0.12, 0.1, 0.03, 0.04, '#9fb8bd'); for (const a of [-0.055, 0.055]) for (const b of [-0.1, 0.09]) m.quader(a, 0, b, 0.024, 0.045, 0.045, '#24211d'); });
      m.rohr(0.37, 0.02, -0.3, 0.06, 0.042, 0.8, ZIEGEL, 10).rohr(0.37, 0.74, -0.3, 0.05, 0.048, 0.04, band, 10).quader(0.34, 0.02, -0.28, 0.16, 0.13, 0.18, wand);
      rauch.push([0.37, 0.86, -0.3]);
      // Dosenstapel und das Schild auf dem Dach
      const dose = (x: number, y: number, z: number, r = 0.04, h = 0.062) => m.rohr(x, y, z, r, r, h, '#a9b8c2', 9, '#d3dce1').rohr(x, y + h * 0.2, z, r + 0.002, r + 0.002, h * 0.6, '#b4482f', 9, '');
      for (const [x, y, z] of [[0.3, 0, 0.12], [0.385, 0, 0.13], [0.34, 0, 0.2], [0.345, 0.064, 0.145], [0.42, 0, 0.21]]) dose(x, 0.02 + y, z);
      dose(-0.32, 0.4, 0.02, 0.07, 0.12); m.quader(-0.32, 0.38, 0.02, 0.1, 0.02, 0.1, STAHL);
      zaun(m, -0.44, 0.44, -0.2, 0.44, 3, HOLZ, 0.1); zaun(m, -0.44, 0.44, -0.44, 0.2, 3, HOLZ, 0.1); kuh(m, -0.32, 0.32, 0.4, '#7a4c33', WEISS);
      break;
    }
    case 'zeche': {
      const rot = '#8c4030', eisen = '#2f3537', schwarz = '#26282a';
      hof(0.98, 0.98, '#7a7368');
      m.quader(0.0, 0.02, 0.3, 0.94, 0.006, 0.3, '#5f5a52');
      // Fördergerüst: zwei steile Beine, eine lange Strebe zum Maschinenhaus, oben die Seilscheiben
      const kopf = 0.94, bein = (x: number, z: number, xo: number, zo: number, d: number) => m.balken([x, 0.02, z], [xo, kopf, zo], d, rot);
      for (const s of [-1, 1]) {
        bein(s * 0.13, 0.12, s * 0.075, 0.03, 0.036); bein(s * 0.13, -0.08, s * 0.075, -0.03, 0.036); bein(s * 0.16, -0.42, s * 0.075, -0.05, 0.042);
        for (const [y, y2] of [[0.2, 0.42], [0.42, 0.64], [0.64, 0.86]]) { const z1 = (y0: number, q: number, o: number) => q + (o - q) * (y0 / kopf), x = (y0: number) => s * (0.13 - 0.055 * y0 / kopf); m.balken([x(y), y, z1(y, 0.12, 0.03)], [x(y2), y2, z1(y2, -0.08, -0.03)], 0.014, rot).balken([x(y), y, z1(y, -0.08, -0.03)], [x(y), y, z1(y, 0.12, 0.03)], 0.016, rot); }
      }
      for (const y of [0.22, 0.46, 0.7]) { const x = 0.13 - 0.055 * y / kopf, z = 0.12 - 0.09 * y / kopf; m.balken([-x, y, z], [x, y, z], 0.016, rot).balken([-x, y, z - 0.0], [x, Math.min(0.92, y + 0.2), z - 0.02], 0.012, rot); const zz = -0.42 + 0.37 * y / kopf, xx = 0.16 - 0.085 * y / kopf; m.balken([-xx, y, zz], [xx, y, zz], 0.018, rot); }
      m.quader(0, kopf, 0, 0.24, 0.022, 0.2, eisen).quader(0, kopf + 0.022, 0.0, 0.012, 0.13, 0.03, rot);
      for (const s of [-1, 1]) m.quader(s * 0.115, kopf + 0.022, 0, 0.016, 0.09, 0.05, rot).balken([s * 0.05, kopf + 0.1, -0.1], [s * 0.05, 0.24, -0.4], 0.007, eisen).balken([s * 0.05, kopf + 0.02, 0.1], [s * 0.05, 0.2, 0.05], 0.007, eisen);
      const r = new Modell().speichenrad(0.115, eisen, '#7a8489', 0.022, 14, -0.05).speichenrad(0.115, eisen, '#7a8489', 0.022, 14, 0.05);
      teile.push({ modell: r, art: 'rad', ort: [0, kopf + 0.1, 0] });
      m.quader(0, 0.02, 0.02, 0.2, 0.18, 0.2, ZIEGEL).quader(0, 0.2, 0.02, 0.22, 0.016, 0.22, SCHIEFER).quader(0, 0.02, 0.124, 0.1, 0.13, 0.008, schwarz);
      // Maschinenhaus und Kesselhaus mit Schlot
      m.quader(-0.32, 0.02, -0.2, 0.26, 0.32, 0.44, ZIEGEL).quader(-0.32, 0.02, -0.2, 0.27, 0.05, 0.45, '#8d8573').satteldach(-0.32, 0.34, -0.2, 0.26, 0.1, 0.44, SCHIEFER, ZIEGEL, 0.02).quader(-0.32, 0.3, -0.2, 0.268, 0.018, 0.448, '#d9c39a');
      m.fenster(3, 0.452, -0.36, -0.04, 4, 0.1, 0.06, 0.16, LICHT, '#d9c39a').fenster(0, 0.022, -0.39, -0.25, 2, 0.1, 0.06, 0.16, LICHT, '#d9c39a').fenster(2, 0.422, 0.25, 0.39, 2, 0.1, 0.06, 0.16, LICHT, '#d9c39a');
      m.rohr(-0.36, 0.3, -0.36, 0.052, 0.036, 0.72, ZIEGEL, 10).rohr(-0.36, 0.94, -0.36, 0.044, 0.042, 0.04, '#efe6d0', 10); rauch.push([-0.36, 1.05, -0.36]);
      m.quader(0.33, 0.02, -0.28, 0.2, 0.24, 0.26, '#9c4f38').quader(0.33, 0.26, -0.28, 0.23, 0.02, 0.29, SCHIEFER).fenster(1, 0.432, 0.2, 0.36, 3, 0.1, 0.04, 0.11, LICHT, '#d9c39a').fenster(0, -0.148, 0.28, 0.38, 2, 0.1, 0.045, 0.11, LICHT, '#d9c39a');
      m.balken([0.09, 0.2, 0.0], [0.27, 0.24, -0.2], 0.05, '#6f7a80');
      // Halde und Kohlewagen auf dem Anschlussgleis
      m.rohr(0.33, 0.02, 0.1, 0.17, 0.02, 0.27, '#33363a', 9).rohr(0.24, 0.02, 0.19, 0.09, 0.012, 0.13, schwarz, 7).rohr(0.42, 0.02, 0.2, 0.07, 0.01, 0.1, '#44494e', 7).balken([0.1, 0.18, 0.08], [0.31, 0.33, 0.1], 0.022, STAHL);
      for (let i = 0; i < 11; i++) m.quader(-0.45 + i * 0.09, 0.026, 0.36, 0.022, 0.006, 0.12, HOLZ_DUNKEL);
      for (const z of [0.33, 0.39]) m.quader(0, 0.032, z, 0.96, 0.01, 0.01, '#8b9ca8');
      for (const x of [-0.34, -0.17, 0.0]) { m.quader(x, 0.055, 0.36, 0.15, 0.062, 0.085, '#6b4436').klumpen(x, 0.085, 0.36, 0.058, 0.062, schwarz, 6); for (const a of [-0.05, 0.05]) m.quader(x + a, 0.04, 0.36, 0.03, 0.022, 0.088, schwarz); }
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
    case 'vieh':
      m.quader(0, 0.045, 0, 0.15, 0.065, 0.07, '#7a4c33').quader(-0.02, 0.05, 0, 0.055, 0.062, 0.073, '#efe6d3').quader(0.095, 0.075, 0, 0.055, 0.05, 0.045, '#7a4c33').quader(0.117, 0.072, 0, 0.022, 0.028, 0.04, '#dda18d').quader(0.09, 0.115, 0, 0.012, 0.018, 0.075, '#e9dcb8');
      for (const x of [-0.058, 0.058]) for (const z of [-0.022, 0.022]) m.quader(x, 0, z, 0.018, 0.05, 0.018, '#5a3725');
      break;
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
  // Rampen hinab ans Ufer, damit niemand durch die Luft auf die Brücke fährt
  for (const s of [-1, 1]) for (const x of [-0.14, 0, 0.14]) m.balken([x, 0.285, s * 0.5], [x, 0.15, s * 0.8], 0.138, x ? '#a8824f' : '#9c7748');
  return m;
}
