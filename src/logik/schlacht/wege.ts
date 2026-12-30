/* Wege durch die Stadt: was ein Feld kostet, der günstigste Weg, was von wo erreichbar ist. Ändert nichts. */
import { BARRIKADE, SCHADEN, TRUPPEN, type Seite } from '../../werte/schlacht';
import { feldVon, istRad, karteVon, liegtSchutt, nachbar, ort, punkt, type Gebaut } from './feld';
import type { Barrikade, Schlacht, Verband } from './typen';

type MitSperren = Gebaut & Pick<Schlacht, 'barrikaden'>;
export const barrikadeAuf = (k: MitSperren, f: number): Barrikade | undefined => k.barrikaden.find(b => karteVon(k).stellen[b.stelle].includes(f));

const grundpreis = (k: Gebaut, f: number, rad: boolean): number => {
  const m = karteVon(k);
  return !m.fuss[f] || !k.bruecke && m.zeichen[f] === '=' ? 0 : liegtSchutt(k, f) ? rad ? 0 : SCHADEN.schuttpreis : (rad ? m.rad : m.fuss)[f];
};
/** Was der nächste Schritt wirklich kostet, auch wenn die Barrikade darauf noch niemand kannte */
export function feldpreis(k: MitSperren, f: number, rad: boolean): number {
  const preis = grundpreis(k, f, rad);
  return preis && barrikadeAuf(k, f) ? rad ? 0 : BARRIKADE.kosten : preis;
}
/** Was ein Schritt auf jedes Feld kostet, soweit die Seite es weiß. 0 heißt: kein Weg. */
export function kostenfeld(k: MitSperren, rad: boolean, seite: Seite, dazu?: Float32Array, ohneSperren = false): Float32Array {
  const m = karteVon(k), feld = (rad ? m.rad : m.fuss).slice();
  for (const h of m.haeuser) if (k.haeuser[h.nr] >= SCHADEN.ruine) for (const f of h.felder) feld[f] = rad ? 0 : SCHADEN.schuttpreis;
  for (const f of k.schutt) feld[f] = rad ? 0 : SCHADEN.schuttpreis;
  if (!k.bruecke) for (let f = 0; f < m.felder; f++) if (m.zeichen[f] === '=') feld[f] = 0;
  if (!ohneSperren) for (const b of k.barrikaden) if (b.bekannt || seite === 1) for (const f of m.stellen[b.stelle]) if (feld[f]) feld[f] = rad ? 0 : BARRIKADE.kosten;
  if (dazu) for (let f = 0; f < m.felder; f++) if (feld[f]) feld[f] += dazu[f];
  return feld;
}

const RICHTUNGEN = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Günstigster Weg nach Dijkstra in acht Richtungen, ohne das eigene Feld. Schräg geht es nur, wenn beide Ecken frei sind. */
export function suche(k: Pick<Schlacht, 'stadt'>, von: number, kosten: Float32Array, istZiel: (f: number) => boolean): number[] | null {
  const m = karteVon(k), strecke = new Float64Array(m.felder).fill(Infinity), vorher = new Int32Array(m.felder).fill(-1), halde: [number, number][] = [[0, von]];
  strecke[von] = 0;
  while (halde.length) {
    const [d, f] = nimm(halde);
    if (d > strecke[f]) continue;
    if (istZiel(f)) { const weg: number[] = []; for (let n = f; n !== von; n = vorher[n]) weg.push(n); return weg.reverse(); }
    for (const [dx, dy] of RICHTUNGEN) {
      const n = nachbar(m, f, dx, dy);
      if (n < 0 || !kosten[n] || dx && dy && (!kosten[f + dx] || !kosten[f + dy * m.breite])) continue;
      const neu = d + kosten[n] * (dx && dy ? 1.4 : 1);
      if (neu < strecke[n]) { strecke[n] = neu; vorher[n] = f; lege(halde, [neu, n]); }
    }
  }
  return null;
}
function lege(h: [number, number][], e: [number, number]): void {
  let i = h.length;
  h.push(e);
  while (i) { const oben = (i - 1) >> 1; if (h[oben][0] <= h[i][0]) break; [h[oben], h[i]] = [h[i], h[oben]]; i = oben; }
}
function nimm(h: [number, number][]): [number, number] {
  const oben = h[0], letzter = h.pop()!;
  if (h.length) {
    h[0] = letzter;
    for (let i = 0; ;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= h[i][0]) break; [h[c], h[i]] = [h[i], h[c]]; i = c; }
  }
  return oben;
}
/** Alle Felder, die von hier aus über freie Felder erreichbar sind */
export function flute(k: Pick<Schlacht, 'stadt'>, von: readonly number[], frei: Uint8Array): Uint8Array {
  const { breite: b, felder } = karteVon(k), nass = new Uint8Array(felder), offen: number[] = [];
  const nimmMit = (f: number): void => { if (frei[f] && !nass[f]) { nass[f] = 1; offen.push(f); } };
  von.forEach(nimmMit);
  while (offen.length) { const f = offen.pop()!, x = f % b; if (x) nimmMit(f - 1); if (x < b - 1) nimmMit(f + 1); if (f >= b) nimmMit(f - b); if (f < felder - b) nimmMit(f + b); }
  return nass;
}

/** Felder, von denen man in die Mitte der Stadt kommt. In zugemauerte Höfe stellt sich niemand. */
export const offen = (k: Schlacht, rad: boolean): Uint8Array => flute(k, [ort(k, karteVon(k).plan.kern)], Uint8Array.from(kostenfeld(k, rad, 1, undefined, true), n => n ? 1 : 0));

/** Schutt darf jede Straße sperren, nur nie die Zufahrt zur Brücke und die Plätze aus dem Stadtplan, und danach kommen Räder immer noch überall hin. */
export function darfSchutt(k: Schlacht, f: number): boolean {
  const m = karteVon(k);
  if (m.zeichen[f] !== '.' || m.zufahrt[f] || k.schutt.includes(f) || barrikadeAuf(k, f) || k.verbaende.some(v => feldVon(k, v) === f)) return false;
  const kosten = kostenfeld({ ...k, bruecke: true }, true, 1, undefined, true), frei = Uint8Array.from(kosten, (p, n) => p && n !== f ? 1 : 0);
  const plaetze = Object.keys(m.plan.orte).map(o => ort(k, o));
  if (plaetze.includes(f)) return false;
  const orte = [...plaetze, ...k.verbaende.filter(istRad).map(v => feldVon(k, v))].filter(n => frei[n]), nass = flute(k, orte.slice(0, 1), frei);
  return orte.every(n => nass[n]);
}
/** Sekunden, die ein Verband für diesen Weg braucht, wenn ihn niemand aufhält. Barrikaden zählen nur, wenn seine Seite sie kennt. */
export function wegzeit(k: MitSperren, v: Pick<Verband, 'seite' | 'art' | 'x' | 'y'>, weg: readonly number[]): number {
  let { x, y } = v, summe = 0;
  const bekannt = { stadt: k.stadt, haeuser: k.haeuser, schutt: k.schutt, bruecke: k.bruecke, barrikaden: k.barrikaden.filter(b => b.bekannt || v.seite === 1) };
  for (const f of weg) { const [nx, ny] = punkt(k, f); summe += Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)) * (feldpreis(bekannt, f, istRad(v)) || 1); x = nx; y = ny; }
  return summe / TRUPPEN[v.art].tempo;
}
/** Felder am Kartenrand einer Seite */
export function rand(k: Pick<Schlacht, 'stadt'>, s: Seite): number[] { const m = karteVon(k), y = m.plan.seiten[s].rand === 'nord' ? 0 : m.hoehe - 1; return Array.from({ length: m.breite }, (_, x) => y * m.breite + x); }
