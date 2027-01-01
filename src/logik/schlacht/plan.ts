/* Der Plan des Generals: welcher Trupp wohin geht und wie die Seite vor dem Gefecht steht. */
import { ARTILLERIE, NACHPLAN as N, type Punkt, type Schlachtplan, type Seite, type Truppplan } from '../../werte/schlacht';
import { schweigt } from './artillerie';
import { feldVon, karteVon, ort, punkt, viertelVon, weit, weitZu } from './feld';
import { kaempft, steht, takte } from './lage';
import { platz, stelleBarrikade, stelleHin } from './stellung';
import type { General, Schlacht, Trupp, Truppenbefehl, Verband } from './typen';

export const neuerGeneral = (): General => ({ an: true, plan: '', trupps: [], gewechselt: false, neu: false });
export const planVon = (k: Schlacht, name: string): Schlachtplan => karteVon(k).plan.plaene[name];
/** Wer angreift, teilt sich nur, wenn jeder Trupp eigene Infanterie bekommt und ein Verband mehr da ist. */
export const plaeneFuer = (k: Schlacht, s: Seite): string[] => Object.keys(karteVon(k).plan.plaene).filter(n => { const { seite, trupps: t } = planVon(k, n); return seite === s && (t[0].halten || t.length < 2 || k.verbaende.filter(v => v.seite === s && v.art === 'infanterie' && !v.entsatz).length > t.length); });

/** Vor dem Gefecht entscheidet der Wurf, mittendrin die Lage: der Plan mit den kürzesten Wegen, jeder Trupp dort, wo er schon ist. */
export function uebernimm(k: Schlacht, s: Seite, wahl: { wurf?: number; ohne?: string; fest?: string } = {}): void {
  const kopf = k.generaele[s], vorher = k.phase === 'aufstellung';
  const moeglich = plaeneFuer(k, s).filter(n => k.bruecke || !planVon(k, n).trupps[0].bruecke), andere = moeglich.filter(n => n !== wahl.ohne), namen = wahl.fest ? [wahl.fest] : andere.length ? andere : moeglich;
  const name = vorher ? namen[Math.floor((wahl.wurf ?? 0) * namen.length)] : namen.map(n => ({ n, weg: teileEin(k, s, planVon(k, n)).weg })).sort((a, b) => a.weg - b.weg)[0].n;
  kopf.plan = name; kopf.trupps = teileEin(k, s, planVon(k, name)).trupps; kopf.neu = false;
  if (vorher) stelleAuf(k, s);
}
function teileEin(k: Schlacht, s: Seite, plan: Schlachtplan): { trupps: Trupp[]; weg: number } {
  const frei = k.verbaende.filter(v => v.seite === s && steht(v) && v.art !== 'artillerie'), laeuft = k.phase === 'gefecht';
  let weg = 0;
  const trupps = plan.trupps.map((t, i): Trupp => {
    /* Mit wenigen Leuten geht der erste Trupp schmaler los, damit für die anderen etwas bleibt. */
    const fuss = laeuft || t.halten ? t.infanterie : Math.min(t.infanterie, frei.filter(v => v.art === 'infanterie').length - (plan.trupps.length - 1 - i));
    const leute: Verband[] = [], orte = t.etappen.map(o => ort(k, o)), nah = (v: Verband): number => Math.min(...(laeuft ? orte : orte.slice(0, 1)).map(o => weitZu(k, v, o)));
    if (k.bruecke || !t.bruecke) for (const [art, zahl] of [['infanterie', fuss], ['panzer', t.panzer ?? 0]] as const) for (let i = 0; i < zahl; i++) {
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

/** Der nächste Platz der Geschütze, von dem aus sie dieses Ziel erreichen */
export function rohrplatz(k: Schlacht, s: Seite, g: Verband, ziel: number): number | undefined {
  const [x, y] = punkt(k, ziel);
  return (karteVon(k).plan.seiten[s].geschuetz ?? []).map(o => ort(k, o)).filter(f => weitZu(k, { x, y }, f) <= ARTILLERIE.weit - 1).sort((a, b) => weitZu(k, g, a) - weitZu(k, g, b) || a - b)[0];
}

/* ---------- Der Plan für den, der selbst führt ---------- */

/** Was als Nächstes dran ist. `feuer`: Erst schießt die Artillerie dorthin. `rohre`: Dafür muss sie näher heran. `warte`: Sie ist noch dabei, `noch` Sekunden. `vor`: Der Trupp geht los. */
export interface Planschritt { art: 'vor' | 'feuer' | 'rohre' | 'warte'; leute: number[]; geschuetz?: number; ort: string; ziel: number; noch: number; befehle: Truppenbefehl[] }
/** Der nächste Schritt aus der Lagebesprechung, abgelesen daran, wo die Leute stehen. null, solange sie laufen oder kämpfen, und wenn der Plan zu Ende ist. */
export function naechsterSchritt(k: Schlacht, s: Seite): Planschritt | null {
  if (k.phase !== 'gefecht') return null;
  const g = k.verbaende.find(v => v.seite === s && v.art === 'artillerie' && kaempft(v)), trupps = truppstand(k, s), auf = (v: Verband): { x: number; y: number } => ({ x: punkt(k, v.ziel)[0], y: punkt(k, v.ziel)[1] });
  const feuert = !!g && g.befehl === 'unterstuetzen' && schweigt(k, g) !== 'eigene', eigene = k.verbaende.filter(v => v.seite === s && v !== g && kaempft(v));
  /* Solange jemand dorthin stürmt, wo die Granaten fallen, bleibt die Artillerie dabei. */
  const deckt = feuert && eigene.some(v => v.befehl === 'vorruecken' && v.weg.length && weitZu(k, auf(g!), v.ziel) <= N.umfeld);
  for (const { t, leute: ganz, n } of trupps) {
    if (t.halten || !ganz.length || n >= t.etappen.length || t.bruecke && !k.bruecke && !drueben(k, ganz)) continue;
    /* Wen der Spieler anderswohin geschickt hat, den lässt der Plan in Ruhe. */
    const feld = (i: number): number => ort(k, t.etappen[i]), geht = (i: number): boolean => ganz.some(v => v.weg.length && weitZu(k, auf(v), feld(i)) <= N.da), leute = ganz.filter(v => !v.weg.length), hin = geht(n);
    const schritt = (art: Planschritt['art'], befehle: Truppenbefehl[], i = n, noch = 0): Planschritt => ({ art, leute: (leute.length ? leute : ganz).map(v => v.nr), geschuetz: g?.nr, ort: t.etappen[i], ziel: feld(i), noch, befehle });
    /* Das Ziel der Artillerie: ein bekannter Gegner nahe dem Ort, sonst der Ort selbst, und nie die eigenen Leute */
    const rohre = (i: number): Truppenbefehl[] => {
      if (!g || i >= t.etappen.length) return [];
      const sicher = (e: { x: number; y: number }): boolean => eigene.every(v => weit(v, e) >= ARTILLERIE.schutz + 1), [x, y] = punkt(k, feld(i));
      const e = k.gesehen[s].filter(e => e.art !== 'artillerie' && k.takt - e.takt < takte(20) && weitZu(k, e, feld(i)) < N.umfeld && sicher(e)).sort((a, b) => weitZu(k, a, feld(i)) - weitZu(k, b, feld(i)) || a.nr - b.nr)[0];
      if (!e && !sicher({ x, y })) return [];
      const f = e ? feldVon(k, e) : feld(i), d = weitZu(k, g, f), platz = d > ARTILLERIE.weit ? rohrplatz(k, s, g, f) : undefined;
      return d < ARTILLERIE.nah ? [] : d <= ARTILLERIE.weit ? [{ art: 'unterstuetzen', verbaende: [g.nr], ziel: f }] : platz === undefined ? [] : [{ art: 'vorruecken', verbaende: [g.nr], ziel: platz }];
    };
    /* Die Artillerie steht nie still herum: Unterwegs nimmt sie sich schon den Ort dahinter vor. */
    const zielt = (i: number): boolean => feuert && weitZu(k, auf(g!), feld(i)) <= N.umfeld, dran = hin ? n + 1 : n, b = g && !g.weg.length && dran && dran < t.etappen.length && !(hin ? feuert : zielt(dran) || deckt) ? rohre(dran) : [];
    if (b.length) return schritt(b[0].art === 'unterstuetzen' ? 'feuer' : 'rohre', b, dran);
    /* Erst wenn alle beisammen sind und niemand mehr schießt, geht es weiter. */
    if (hin || leute.length * 2 < ganz.length || n && geht(n - 1) || leute.some(v => k.takt - v.getroffen < takte(N.ruhe) || v.feuert >= 0 && k.takt - v.seit < takte(N.lange))) continue;
    const los: Truppenbefehl = { art: 'vorruecken', verbaende: leute.map(v => v.nr), ziel: feld(n) };
    if (!n || !g) return schritt('vor', [los, ...feuert ? [] : rohre(n + 1)]);
    const noch = zielt(n) ? takte(N.feuer) - (k.takt - g.seit) : 0;
    return g.weg.length || noch > 0 ? schritt('warte', [], n, noch / takte(1)) : schritt('vor', [los, ...feuert ? [] : rohre(n + 1)]);
  }
  return null;
}
/** Sind die meisten schon auf der anderen Seite der Brücke? Dann geht ihr Plan auch ohne sie weiter. */
export const drueben = (k: Schlacht, leute: readonly Verband[]): boolean => { const { plan } = karteVon(k), { ufer, kopf, jenseits } = plan.bruecke!; return leute.filter(v => jenseits ? jenseits.includes(plan.viertel[viertelVon(k, feldVon(k, v))]?.id) : weitZu(k, v, ort(k, kopf)) < weitZu(k, v, ort(k, ufer))).length * 2 >= leute.length; };
interface Truppstand { t: Truppplan; leute: Verband[]; /** Nummer des nächsten Orts */ n: number }
const truppstand = (k: Schlacht, s: Seite): Truppstand[] => planVon(k, k.generaele[s].plan).trupps.map((t, i) => {
  const leute = k.generaele[s].trupps[i].verbaende.map(nr => k.verbaende[nr]).filter(v => kaempft(v) && v.moral >= N.moral);
  /* Wer drüben ist, geht nie zurück ans eigene Ufer. */
  const ab = t.bruecke && leute.length && drueben(k, leute) ? t.etappen.indexOf(karteVon(k).plan.bruecke!.kopf) : 0;
  return { t, leute, n: leute.length ? Math.max(ab, wieWeit(k, s, t.etappen.map(o => ort(k, o)), leute)) : 0 };
});
/** Verbände, die richtig stehen, solange der Plan noch weitergeht: Ihr Trupp sammelt sich dort. */
export const haltNachPlan = (k: Schlacht, s: Seite): number[] => truppstand(k, s).flatMap(({ t, leute, n }) => leute.filter(v => n < t.etappen.length && t.etappen.slice(Math.max(0, n - 1), n + 1).some(o => weitZu(k, v, ort(k, o)) <= N.da)).map(v => v.nr));
/** Nummer des nächsten Orts auf dem Weg: hinter dem, an dem die meisten stehen, sonst am Ende des Abschnitts, auf dem sie sind */
function wieWeit(k: Schlacht, s: Seite, orte: readonly number[], leute: readonly Verband[]): number {
  const mitte = (l: readonly { x: number; y: number }[]): Punkt => [l.reduce((n, v) => n + v.x, 0) / l.length, l.reduce((n, v) => n + v.y, 0) / l.length], [x, y] = mitte(leute);
  const da = orte.map((o, n) => ({ n, d: weitZu(k, { x, y }, o), da: leute.filter(v => weitZu(k, v, o) < N.da).length >= leute.length * 0.7 })).filter(o => o.da).sort((a, b) => a.d - b.d)[0];
  if (da) return da.n + 1;
  const weg = [mitte(karteVon(k).plan.seiten[s].truppen.filter(t => t.art !== 'artillerie')), ...orte.map(o => punkt(k, o))];
  const neben = orte.map((_, n) => { const [ax, ay] = weg[n], [bx, by] = weg[n + 1], L = (bx - ax) ** 2 + (by - ay) ** 2, t = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0; return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); });
  return neben.indexOf(Math.min(...neben));
}
