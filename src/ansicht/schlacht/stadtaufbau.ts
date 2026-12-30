import { Modell } from '../modell';
import { hausmodell, hausschatten, type Stufe } from './haeuser';
import { FELD, type Grundriss, type Stadtteile } from './stadtbild';
import type { Stueck } from './stadtnetz';
import { kahlerbaum, laubbaum } from './truppen';
import { bauschatten, bauwerk, bruecke, brueckenschatten, faelltNie, schmuckmodell } from './wahrzeichen';

const VIERTELDREHUNG = Math.PI / 2;
const laterne = (): Modell => new Modell().quader(0, 0, 0, 0.018, 0.34, 0.018, '#3d463f').quader(0, 0, 0, 0.04, 0.03, 0.04, '#3d463f').quader(0, 0.34, 0, 0.045, 0.055, 0.045, '#f2e2b0').quader(0, 0.395, 0, 0.055, 0.014, 0.055, '#3d463f');
const baumschatten = (kahl: boolean): Modell => kahl ? new Modell().quader(0, 0, 0, 0.03, 0.4, 0.03, '#000') : new Modell().rohr(0, 0.12, 0, 0.09, 0.17, 0.12, '#000', 5, '').rohr(0, 0.24, 0, 0.17, 0, 0.22, '#000', 5);

/** Nummer der Brücke im Netz, hinter allen Häusern. Ihre Stufen heißen heil, geladen, weg. */
export const brueckennummer = (g: Grundriss): number => g.stadt.haeuser.length;
/** Mitte, Breite und Länge der Brücke in Feldern */
export function brueckenlage(g: Grundriss): { u: number; v: number; breit: number; lang: number } {
  const b = g.stadt.breite, xs = g.stadt.bruecke.map(f => f % b), ys = g.stadt.bruecke.map(f => Math.floor(f / b)), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
  return { u: (x0 + x1) / 2, v: (y0 + y1) / 2, breit: x1 - x0, lang: y1 - y0 };
}

/** Macht aus den Teilen der Stadt fertige Stücke für das Netz. */
export function stuecke(g: Grundriss, teile: Stadtteile, gerade: readonly (readonly [number, number, number])[]): Stueck[] {
  const liste: Stueck[] = [], bezug = (u: number, v: number): readonly [number, number] | undefined => { const e = gerade.find(([a, b, r]) => Math.hypot(a - u, b - v) < r); return e && [e[0], e[1]]; };
  for (const h of teile.haeuser) liste.push({ form: `haus/${h.typ}/${h.breit}`, modell: s => hausmodell(h.typ, h.breit, s), schatten: s => hausschatten(h.typ, h.breit, s), u: h.u, v: h.v, dreh: h.dreh * VIERTELDREHUNG, hoch: h.hoch, putz: h.putz, dach: h.dach, haus: h.haus });
  for (const b of teile.bauten) {
    const quer = b.dreh % 2 === 1, B = (quer ? b.tief : b.breit) * FELD, T = (quer ? b.breit : b.tief) * FELD, nr = b.haus % 3;
    liste.push({ form: `bau/${b.art}/${B.toFixed(2)}/${T.toFixed(2)}/${b.art === 'schuppen' ? nr : 0}`, modell: s => bauwerk(b.art, B, T, s, nr), schatten: s => bauschatten(b.art, B, T, s), u: b.u, v: b.v, dreh: b.dreh * VIERTELDREHUNG, haus: b.haus, russig: faelltNie(b.art), bezug: bezug(b.u, b.v) });
  }
  teile.baeume.forEach((b, i) => {
    const bleibt = i % 3 === 0; // Auch neben Ruinen steht noch mancher Baum
    liste.push({ form: 'baum', modell: s => s ? kahlerbaum() : laubbaum(), schatten: s => baumschatten(s > 0), u: b.x + 0.5, v: b.y + 0.5, dreh: i * 2.1, gross: b.gross, putz: b.laub, haus: b.haus, faellt: (s: Stufe): Stufe => s === 2 && !bleibt ? 1 : 0 });
  });
  for (const [x, y] of teile.laternen) liste.push({ form: 'laterne', modell: laterne, u: x + 0.5, v: y + 0.5, dreh: 0, haus: -1 });
  teile.schmuck.forEach(s => liste.push({ form: `schmuck/${s.art}`, modell: () => schmuckmodell(s.art), schatten: () => schmuckmodell(s.art), u: s.x + 0.5, v: s.y + 0.5, dreh: s.dreh * VIERTELDREHUNG, haus: -1 }));
  if (g.stadt.bruecke.length) { const b = brueckenlage(g), B = b.breit * FELD, L = b.lang * FELD + 0.16, stand = ['heil', 'geladen', 'weg'] as const; liste.push({ form: 'bruecke', modell: s => bruecke(B, L, stand[s]), schatten: s => brueckenschatten(B, L, s === 2), u: b.u, v: b.v, dreh: 0, haus: brueckennummer(g) }); }
  return liste;
}
