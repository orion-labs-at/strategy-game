import type { Werk } from '../schnittstelle';
import { HOF, oval } from './armeemodelle';
import { ton } from './farben';
import { Modell } from './modell';
import type { Punkt } from './kamera';

/* Leute an den großen Werken: die Feier am Band und danach die Besucher. Dazu die Leute auf dem Hof der Kaserne. Gezeichnet werden sie in `leben.ts`, hier steht nur, wer wo steht. */

/** Hier hängt das Band. Die Gäste stehen davor, in Richtung `winkel`, und `boden` sagt, wie hoch. */
export interface Festplatz extends Punkt { winkel: number; /** Halbe Breite von Band und Publikum */ band: number; breit: number; reihen: number; boden: (x: number, y: number) => number }
export interface Standort { x: number; y: number; blick: number; hopp?: number; schritt?: number }

/** Gäste an einem Werk sind so groß, dass sie noch zu sehen sind und trotzdem durch die Tür passen. */
export const GAST = 0.5;
/** Abstand der Leute in einer Reihe und der Reihen, der ersten vom Band */
const NEBEN = 0.092, HINTER = 0.085, DAVOR = 0.12;
const jeReihe = (p: Festplatz): number => Math.floor(2 * p.breit / NEBEN) + 1;
/** Einer schneidet, zwei halten das Band, der Rest schaut zu. */
export const gaestezahl = (p: Festplatz): number => 3 + jeReihe(p) * p.reihen;

/** Band und Bühne rechnen in eigenen Maßen: `quer` am Band entlang, `vor` zu den Gästen hin. */
export function festgast(p: Festplatz, i: number, uhr: number, offen: boolean): Standort {
  const je = jeReihe(p), nr = i - 3, reihe = Math.floor(nr / je), versatz = reihe % 2 ? 0.3 : 0;
  const quer = i < 3 ? [0, -1, 1][i] * (p.band - 0.03) : -p.breit + (nr % je + 0.15 + versatz + Math.sin(i * 2.7) * 0.12) * NEBEN, vor = i < 3 ? -0.05 : DAVOR + reihe * HINTER + Math.sin(i * 1.9) * 0.012;
  const c = Math.cos(p.winkel), s = Math.sin(p.winkel), jubel = offen ? 0.055 : 0.008;
  return { x: p.x + quer * c + vor * s, y: p.y - quer * s + vor * c, blick: p.winkel + (i < 3 ? 0 : Math.PI + quer * 0.9), hopp: Math.max(0, Math.sin(uhr * (offen ? 7 : 2.4) + i * 1.9)) * (i ? jubel : jubel / 3) };
}

const BUNT = ['#c8432f', '#e9b93a', '#f6f0df', '#6f9a4c', '#4f8db0'];
/** Zwei Pfosten, eine Wimpelkette und dazwischen das rote Band mit Schleife. Offen hängen die beiden Enden herunter. */
export function festband(halb: number, offen: boolean): Modell {
  const m = new Modell(), hoch = 0.44, rot = '#c02f27', a = 0.105, dick = 0.026;
  for (const s of [-1, 1]) m.rohr(s * (halb + 0.02), -0.06, 0, 0.012, 0.01, hoch + 0.06, '#efe7d2', 6).klumpen(s * (halb + 0.02), hoch - 0.004, 0, 0.018, 0.034, '#d9a94a', 6).rohr(s * halb, -0.05, 0.03, 0.009, 0.009, a + 0.08, '#d9a94a', 6);
  const n = Math.round(halb * 26), kette = (t: number): number => hoch - 0.012 - 0.085 * Math.sin(Math.PI * t), ort = (t: number): number => (t * 2 - 1) * (halb + 0.02);
  for (let i = 0; i < n; i++) {
    const t = i / n, u = (i + 1) / n, x = (ort(t) + ort(u)) / 2, y = (kette(t) + kette(u)) / 2, w = (ort(u) - ort(t)) * 0.4, f = BUNT[i % BUNT.length];
    m.balken([ort(t), kette(t), 0], [ort(u), kette(u), 0], 0.006, '#efe7d2');
    m.dreieck([x - w, y, 0.003], [x, y - 0.075, 0.003], [x + w, y, 0.003], f); m.dreieck([x + w, y, -0.003], [x, y - 0.075, -0.003], [x - w, y, -0.003], ton(f, -0.12));
  }
  if (offen) for (const s of [-1, 1]) m.quader(s * (halb - 0.012), 0.006, 0.034, 0.03, a + dick - 0.006, 0.007, rot).schief(s * (halb - 0.075), 0.004, 0.05, 0, s * 0.3, () => m.quader(0, 0, 0, 0.12, 0.005, dick, rot));
  else {
    m.quader(0, a, 0.03, halb * 2, dick, 0.006, rot);
    for (const s of [-1, 1]) m.klumpen(s * 0.03, a - 0.004, 0.036, 0.026, 0.036, rot, 6).balken([s * 0.006, a + 0.012, 0.038], [s * 0.026, a - 0.05, 0.04], 0.012, ton(rot, -0.12));
    m.klumpen(0, a + 0.004, 0.042, 0.013, 0.022, ton(rot, -0.2), 6);
  }
  return m;
}

/** Rundweg der Besucher auf dem Grundstück, vom Eingang zum Vorplatz und zurück, dazu wie viele kommen */
const RUNDGANG: Partial<Record<Werk, { zahl: number; weg: readonly (readonly [number, number])[] }>> = {
  messe: { zahl: 14, weg: [[-0.33, 0.25], [-0.45, 0.39], [-0.8, 0.41], [-0.83, 0.74], [-0.52, 0.77], [-0.44, 0.58], [-0.2, 0.46], [0.15, 0.5], [0.24, 0.63], [0.6, 0.64], [0.88, 0.62], [0.6, 0.62], [0.24, 0.58], [0.13, 0.4], [-0.18, 0.34]] },
  fernsehturm: { zahl: 6, weg: [[0.03, 0.43], [0.05, 0.31], [0.2, 0.29], [0.25, 0.2], [0.14, 0.31], [-0.14, 0.31], [-0.24, 0.21], [-0.18, 0.29], [-0.04, 0.33], [-0.03, 0.43]] },
};
export const besucherzahl = (was: Werk): number => RUNDGANG[was]?.zahl ?? 0;
const TEMPO = 0.045;
export function besucher(was: Werk, mitte: Punkt, i: number, uhr: number): Standort {
  const { weg, zahl } = RUNDGANG[was]!, laengen = weg.map((a, k) => { const b = weg[(k + 1) % weg.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), rund = laengen.reduce((a, b) => a + b, 0);
  let rest = ((i / zahl + i * 0.013) * rund + uhr * TEMPO * (0.85 + (i * 7 % 5) * 0.07)) % rund, k = 0;
  while (rest > laengen[k]) rest -= laengen[k++];
  const a = weg[k], b = weg[(k + 1) % weg.length], u = rest / laengen[k], blick = Math.atan2(b[0] - a[0], b[1] - a[1]), rechts = 0.018 + (i % 3) * 0.012;
  return { x: mitte.x + a[0] + (b[0] - a[0]) * u - Math.cos(blick) * rechts, y: mitte.y + a[1] + (b[1] - a[1]) * u + Math.sin(blick) * rechts, blick, schritt: Math.sin(uhr * 7 + i * 1.7) };
}

/** Auf dem Hof gehen sie zu zweit nebeneinander im Kreis, je Division drei Paare. Dazwischen bleibt eine Lücke. */
const PAAR = 2, JE_DIVISION = 6, GANG = { gerade: 0.17, r: 0.135, tempo: 0.034, paar: 0.052, division: 1 / 3 } as const;
export function antreten(mitte: Punkt, i: number, uhr: number): Standort {
  const t = uhr * GANG.tempo - Math.floor(i / JE_DIVISION) * GANG.division - Math.floor(i % JE_DIVISION / PAAR) * GANG.paar, [x, y] = oval(t, GANG.gerade, GANG.r), [a, b] = oval(t + 0.006, GANG.gerade, GANG.r), blick = Math.atan2(a - x, b - y), neben = i % PAAR ? 0.034 : -0.034;
  return { x: mitte.x + HOF.x + x - Math.cos(blick) * neben, y: mitte.y + HOF.z + y + Math.sin(blick) * neben, blick, schritt: Math.sin(uhr * 6.5) };
}
