/* Wo ein Verband sich hinstellt: die beste Deckung nahe am Ziel, dazu die Aufstellung vor dem Gefecht. */
import { type Seite } from '../../werte/schlacht';
import { aufBruecke, deckt, feldVon, istRad, karteVon, ort, punkt, umkreis, viertelVon, weitZu } from './feld';
import { imGefecht } from './lage';
import type { Ergebnis, Schlacht, Verband } from './typen';
import { kostenfeld, offen } from './wege';

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const geht: Ergebnis = { ok: true };

/** Felder, auf denen eigene Leute stehen oder stehen werden. `ohne` sind die, die gerade selbst einen Platz bekommen. */
export const besetzt = (k: Schlacht, v: Verband, ohne: readonly Verband[] = []): number[] => k.verbaende.filter(x => x !== v && x.seite === v.seite && imGefecht(x) && !ohne.includes(x)).map(x => x.weg.at(-1) ?? feldVon(k, x));
/** Haus vor Straße, mit Schussfeld, zwei Felder Platz zum nächsten eigenen Verband */
export function platz(k: Schlacht, v: Verband, ziel: number, belegt: readonly number[] = besetzt(k, v)): number {
  const m = karteVon(k), frei = kostenfeld(k, istRad(v), v.seite), freunde = belegt.map(f => punkt(k, f));
  for (const r of [3, 7]) {
    let bestes = -1, wert = -Infinity;
    for (const f of umkreis(k, ziel, r)) if (frei[f]) {
      const [x, y] = punkt(k, f), w = (deckt(k, f) ? 4 : 0) + m.weite[f] * 0.03 - weitZu(k, { x, y }, ziel) * 0.6 - (aufBruecke(k, f) ? 5 : 0);
      if (w > wert && !freunde.some(p => (x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]) < 4)) { wert = w; bestes = f; }
    }
    if (bestes >= 0) return bestes;
  }
  return ziel;
}

/* ---------- Vor dem Gefecht ---------- */

/** Auf die Plätze aus dem Stadtplan, jeder auf den nächsten seiner Waffe. Wer keinen findet, stellt sich dazu: Geschütze an ihren ersten Platz, alle anderen zum ersten Verband. */
export function grundstellung(k: Schlacht, s: Seite): void {
  const { truppen, geschuetz } = karteVon(k).plan.seiten[s], frei = [...truppen], da: Verband[] = [], ohne: Verband[] = [], setz = (v: Verband, x: number, y: number): void => { v.x = x; v.y = y; v.vor = [x, y]; da.push(v); };
  for (const v of k.verbaende) if (v.seite === s) { const i = frei.findIndex(t => t.art === v.art); if (i < 0) ohne.push(v); else { const [t] = frei.splice(i, 1); setz(v, t.x, t.y); } }
  for (const v of ohne) setz(v, ...punkt(k, platz(k, v, v.art === 'artillerie' && geschuetz ? ort(k, geschuetz[0]) : feldVon(k, truppen[0]), da.map(x => feldVon(k, x)))));
}
/** Warum dort nicht aufgestellt werden darf, sonst null */
export function aufstellungProblem(k: Schlacht, s: Seite, nr: number, ziel: number): string | null {
  const m = karteVon(k), v = k.verbaende[nr];
  if (k.phase !== 'aufstellung') return 'Aufstellen geht nur vor dem Gefecht.';
  if (v?.seite !== s) return 'Das ist nicht dein Verband.';
  if (!m.plan.seiten[s].zone.includes(m.plan.viertel[viertelVon(k, ziel)]?.id)) return 'Das liegt außerhalb deiner Zone.';
  if (!kostenfeld(k, istRad(v), s)[ziel] || !offen(k, istRad(v))[ziel]) return istRad(v) ? 'Dort kommen nur Leute zu Fuß hin.' : 'Dort kann niemand stehen.';
  if (k.verbaende.some(x => x !== v && x.seite === s && weitZu(k, x, ziel) < 2)) return 'Dort steht schon ein Verband.';
  return null;
}
export function stelleHin(k: Schlacht, s: Seite, nr: number, ziel: number): Ergebnis {
  const problem = aufstellungProblem(k, s, nr, ziel);
  if (problem) return nein(problem);
  const v = k.verbaende[nr];
  [v.x, v.y] = punkt(k, ziel); v.vor = [v.x, v.y];
  return geht;
}
export function stelleBarrikade(k: Schlacht, s: Seite, nr: number, stelle: number): Ergebnis {
  const m = karteVon(k), plan = m.plan.seiten[s];
  if (k.phase !== 'aufstellung') return nein('Barrikaden baust du nur vor dem Gefecht.');
  if (!(nr >= 0 && nr < plan.barrikaden)) return nein(plan.barrikaden ? `Mehr als ${plan.barrikaden} Barrikaden hast du nicht.` : 'Barrikaden baut nur, wer verteidigt.');
  if (!m.stellen[stelle] || !plan.zone.includes(m.plan.viertel[viertelVon(k, m.stellen[stelle][0])]?.id)) return nein('Barrikaden stehen nur an den markierten Straßen.');
  if (k.barrikaden.some((b, i) => i !== nr && b.stelle === stelle)) return nein('Dort steht schon eine Barrikade.');
  k.barrikaden[Math.min(nr, k.barrikaden.length)] = { stelle, heil: 100, bekannt: false };
  return geht;
}
