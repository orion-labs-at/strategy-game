/* Schießen und Treffen. Alle schießen zugleich: Erst werden alle Verluste gerechnet, dann abgezogen. */
import { KAMPF, MORAL, SCHLACHT, TRUPPEN, type Posten, type Seite } from '../../werte/schlacht';
import { zufall } from '../zufall';
import { feldVon, freieSicht, weit, type Ort } from './feld';
import { andere, imGefecht, istSichtbar, kaempft, kraft, moralfaktor } from './lage';
import type { Ausgang, Meldungsart, Schlacht, Verband } from './typen';

export const buche = (k: Schlacht, s: Seite, p: Posten, wert: number): void => { k.buch[s][p] = (k.buch[s][p] ?? 0) + wert; };
export const melde = (k: Schlacht, an: Seite | 2, was: Meldungsart, v?: Verband, viertel?: number, wer?: Seite): void => { k.meldungen.push({ takt: k.takt, an, was, ...v && { verband: v.nr }, ...viertel !== undefined && { viertel }, ...wer !== undefined && { wer } }); };
/** Die eigene Seite erfährt es immer, die andere nur, wenn sie es sieht. */
export const meldeVon = (k: Schlacht, was: Meldungsart, v: Verband): void => melde(k, istSichtbar(k, andere(v.seite), v.nr) ? 2 : v.seite, was, v);
/** Ein Verband verlässt das Gefecht. Wer es sieht, vergisst seine alte Stellung. */
export function nimmHeraus(k: Schlacht, v: Verband, zustand: Verband['zustand'], was?: Meldungsart): void {
  if (was) meldeVon(k, was, v);
  const s = andere(v.seite);
  if (istSichtbar(k, s, v.nr)) k.gesehen[s] = k.gesehen[s].filter(e => e.nr !== v.nr);
  v.zustand = zustand; v.weg = []; v.feuert = -1;
}
export function beende(k: Schlacht, sieger: Seite, durch: Ausgang['durch']): void {
  if (k.phase === 'ende') return;
  k.phase = 'ende'; k.ausgang = { sieger, durch };
  for (const v of k.verbaende) v.feuert = -1;
}
export const verliereMut = (v: Verband, wieviel: number): void => { v.moral = Math.max(0, v.moral - wieviel); };
export function schaueNach(v: Verband, o: Ort): void { const d = weit(v, o); if (d > 0.01) v.blick = [(o.x - v.x) / d, (o.y - v.y) / d]; }

export function schiesse(k: Schlacht): void {
  const verlust = new Map<Verband, number>(), schuetzen = new Map<number, number>();
  for (const v of k.verbaende) {
    v.feuert = -1;
    if (!kaempft(v) || v.weg.length && (v.befehl === 'umgehen' || v.befehl === 'zurueck')) continue;
    let bestes: Verband | undefined, d = TRUPPEN[v.art].weit;
    for (const z of k.verbaende) if (z.seite !== v.seite && imGefecht(z)) { const w = weit(v, z); if (w <= d && (w < d || !bestes) && istSichtbar(k, v.seite, z.nr) && freieSicht(k, feldVon(k, v), feldVon(k, z))) { bestes = z; d = w; } }
    if (bestes) { v.feuert = bestes.nr; v.schuss = k.takt; schaueNach(v, bestes); schuetzen.set(bestes.nr, (schuetzen.get(bestes.nr) ?? 0) + 1); }
  }
  for (const v of k.verbaende) if (v.feuert >= 0) {
    const z = k.verbaende[v.feuert], d = weit(v, z), a = kraft(k, v, z), b = kraft(k, z, v);
    const entf = d <= KAMPF.nah ? 1 : 1 - (1 - KAMPF.fernanteil) * (d - KAMPF.nah) / (TRUPPEN[v.art].weit - KAMPF.nah || 1), eng = k.verbaende.some(x => x !== z && x.seite === z.seite && imGefecht(x) && weit(x, z) < 1.5) ? KAMPF.gedraenge : 1;
    const w = KAMPF.feuer * SCHLACHT.schritt * v.staerke / 100 * a.gesamt / b.gesamt * entf * eng * (v.weg.length ? KAMPF.imLauf : 1) * (1 - KAMPF.streuung + 2 * KAMPF.streuung * zufall(k));
    verlust.set(z, (verlust.get(z) ?? 0) + w);
    /* Das Buch: wie viel weniger der eine und wie viel mehr der andere wegen dieses Postens verloren hat */
    buche(k, z.seite, 'stellung', w * (b.grund * (b.ort - b.barrikade + b.druck) - 1)); buche(k, z.seite, 'barrikade', w * b.barrikade / b.ort); buche(k, v.seite, 'artillerie', w * b.druck / (b.ort + b.druck));
    buche(k, v.seite, 'bruecke', w * (1 - b.bruecke)); buche(k, v.seite, 'ueberzahl', w * (1 - 1 / schuetzen.get(z.nr)!));
    if (v.entsatz) buche(k, v.seite, 'entsatz', w);
    const vorteil = moralfaktor(v) / moralfaktor(z);
    if (vorteil > 1) buche(k, v.seite, 'moral', w * (1 - 1 / vorteil));
  }
  for (const [z, w] of verlust) treffe(k, z, w);
}
export function treffe(k: Schlacht, v: Verband, wieviel: number): void {
  const w = Math.min(wieviel, v.staerke);
  v.staerke -= w; v.getroffen = k.takt;
  verliereMut(v, w * MORAL.jePunkt);
  if (v.staerke <= KAMPF.aufgerieben) { nimmHeraus(k, v, 'aufgerieben', 'aufgerieben'); erschuettere(k, v); }
}
/** Wer sieht, wie der Nachbar zerbricht, verliert selbst Mut. */
export function erschuettere(k: Schlacht, v: Verband): void { for (const x of k.verbaende) if (x !== v && x.seite === v.seite && imGefecht(x) && weit(x, v) <= 10) verliereMut(x, MORAL.nachbar); }
