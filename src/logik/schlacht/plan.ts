/* Der Plan des Generals: welcher Trupp wohin geht und wie die Seite vor dem Gefecht steht. */
import type { Schlachtplan, Seite } from '../../werte/schlacht';
import { karteVon, ort, weitZu } from './feld';
import { steht } from './lage';
import { platz, stelleBarrikade, stelleHin } from './stellung';
import type { General, Schlacht, Trupp, Verband } from './typen';

export const neuerGeneral = (): General => ({ an: true, plan: '', trupps: [], gewechselt: false, neu: false });
export const planVon = (k: Schlacht, name: string): Schlachtplan => karteVon(k).plan.plaene[name];
export const plaeneFuer = (k: Schlacht, s: Seite): string[] => Object.keys(karteVon(k).plan.plaene).filter(n => planVon(k, n).seite === s);

/** Vor dem Gefecht entscheidet der Wurf, mittendrin die Lage: der Plan mit den kürzesten Wegen, jeder Trupp dort, wo er schon ist. */
export function uebernimm(k: Schlacht, s: Seite, wahl: { wurf?: number; ohne?: string; fest?: string } = {}): void {
  const kopf = k.generaele[s], vorher = k.phase === 'aufstellung';
  const namen = wahl.fest ? [wahl.fest] : plaeneFuer(k, s).filter(n => n !== wahl.ohne && (k.bruecke || !planVon(k, n).trupps[0].bruecke));
  const name = vorher ? namen[Math.floor((wahl.wurf ?? 0) * namen.length)] : namen.map(n => ({ n, weg: teileEin(k, s, planVon(k, n)).weg })).sort((a, b) => a.weg - b.weg)[0].n;
  kopf.plan = name; kopf.trupps = teileEin(k, s, planVon(k, name)).trupps; kopf.neu = false;
  if (vorher) stelleAuf(k, s);
}
function teileEin(k: Schlacht, s: Seite, plan: Schlachtplan): { trupps: Trupp[]; weg: number } {
  const frei = k.verbaende.filter(v => v.seite === s && steht(v) && v.art !== 'artillerie'), laeuft = k.phase === 'gefecht';
  let weg = 0;
  const trupps = plan.trupps.map((t): Trupp => {
    const leute: Verband[] = [], orte = t.etappen.map(o => ort(k, o)), nah = (v: Verband): number => Math.min(...(laeuft ? orte : orte.slice(0, 1)).map(o => weitZu(k, v, o)));
    if (k.bruecke || !t.bruecke) for (const [art, zahl] of [['infanterie', t.infanterie], ['panzer', t.panzer ?? 0]] as const) for (let i = 0; i < zahl; i++) {
      const v = frei.filter(x => x.art === art).sort((a, b) => nah(a) - nah(b) || a.nr - b.nr)[0];
      if (v) { frei.splice(frei.indexOf(v), 1); leute.push(v); weg += nah(v); }
    }
    const etappe = laeuft && leute.length ? orte.reduce((b, o, i) => weitZu(k, leute[0], o) < weitZu(k, leute[0], orte[b]) ? i : b, 0) : 0;
    return { verbaende: leute.map(v => v.nr), etappe, seit: k.takt, sturm: false };
  });
  for (const v of frei) trupps[0].verbaende.push(v.nr);
  return { trupps, weg };
}
/** Der Verteidiger steht schon auf seinen Posten, die Barrikaden an den Straßen davor. Der Angreifer steht, wie der Stadtplan es sagt. */
function stelleAuf(k: Schlacht, s: Seite): void {
  const kopf = k.generaele[s], plan = planVon(k, kopf.plan);
  if (plan.barrikaden) { k.barrikaden = []; plan.barrikaden.forEach((stelle, nr) => stelleBarrikade(k, s, nr, stelle)); }
  kopf.trupps.forEach((t, i) => { if (plan.trupps[i].halten) for (const nr of t.verbaende) stelleHin(k, s, nr, platz(k, k.verbaende[nr], ort(k, plan.trupps[i].etappen[0]))); });
}
