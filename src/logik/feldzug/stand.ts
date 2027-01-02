/* Karte, Orte und Truppen: kleine Abfragen, auf denen alles andere steht. Nur `melde` und `bewegeWille` ändern etwas. */
import { GEDAECHTNIS, NACHSCHUB, SICHT, STRECKEN, ZEIT, type Willegrund } from '../../werte/feldzug';
import { OSTWALD, type Feldzugkarte, type Ort, type Strecke } from '../../werte/feldzugkarte';
import { klemme } from '../felder';
import { wuerfel } from '../zufall';
import type { Feldzug, Seite, Verband, Was } from './typen';

export const andere = (s: Seite): Seite => s ? 0 : 1;
export const monate = (n: number): number => n * ZEIT.schritte;

/** Die Karte, einmal für schnelle Abfragen gerechnet: Nummern der Orte und wer an wen grenzt */
export interface Netz { karte: Feldzugkarte; nr: Readonly<Record<string, number>>; an: readonly (readonly { ort: number; strecke: number }[])[] }
export const KARTEN: Readonly<Record<string, Feldzugkarte>> = { [OSTWALD.id]: OSTWALD };
const netze = new Map<string, Netz>();
export function netz(f: Pick<Feldzug, 'karte'>): Netz {
  const da = netze.get(f.karte); if (da) return da;
  const karte = KARTEN[f.karte], nr = Object.fromEntries(karte.orte.map((x, i) => [x.id, i])), an = karte.orte.map(() => [] as { ort: number; strecke: number }[]);
  karte.strecken.forEach((s, i) => { an[nr[s.von]].push({ ort: nr[s.nach], strecke: i }); an[nr[s.nach]].push({ ort: nr[s.von], strecke: i }); });
  const n = { karte, nr, an }; netze.set(f.karte, n); return n;
}
export const ort = (f: Feldzug, i: number): Ort => netz(f).karte.orte[i];
export const strecke = (f: Feldzug, i: number): Strecke => netz(f).karte.strecken[i];
/** Nummer der Strecke zwischen zwei Nachbarn oder -1 */
export const zwischen = (f: Feldzug, a: number, b: number): number => netz(f).an[a].find(x => x.ort === b)?.strecke ?? -1;
/** Nachbarorte, die `s` gehören */
export const nebenan = (f: Feldzug, o: number, s: Seite): number[] => netz(f).an[o].filter(x => f.halter[x.ort] === s).map(x => x.ort);
export const istFront = (f: Feldzug, i: number): boolean => netz(f).an[i].some(x => f.halter[x.ort] !== f.halter[i]);

export const lebt = (v: Verband): boolean => !v.aus;
export const truppe = (f: Feldzug, s: Seite): Verband[] => f.verbaende.filter(v => lebt(v) && v.seite === s);
export const inOrt = (f: Feldzug, i: number, s?: Seite): Verband[] => f.verbaende.filter(v => lebt(v) && v.ort === i && !v.weg.length && (s === undefined || v.seite === s));
export const umkaempft = (f: Feldzug, o: number): boolean => f.kaempfe.some(k => k.ort === o);
export const kaempft = (f: Feldzug, v: Verband): boolean => v.greift >= 0 || umkaempft(f, v.ort);
/** Punkte Stärke einer ganzen Armee */
export const armee = (f: Feldzug, s: Seite): number => f.verbaende.reduce((n, v) => n + (lebt(v) && v.seite === s ? v.staerke : 0), 0);
/** Was eine Seite von der ganzen Armee der anderen weiß: ungefähr, wie groß sie ist */
export const schaetzung = (f: Feldzug, s: Seite): number => armee(f, andere(s)) * irrtum(f, s, -1, SICHT.gesamt);
/** Faktor, um den eine Seite sich verschätzt. Er wandert von Monat zu Monat, ohne zu springen, und verbraucht keinen Zufall. */
export function irrtum(f: Feldzug, s: Seite, o: number, fehler: number): number {
  const m = Math.floor(f.takt / ZEIT.schritte), w = f.takt / ZEIT.schritte - m, x = (n: number): number => wuerfel(f.startwert, s, o, n);
  return 1 - fehler + 2 * fehler * (x(m) * (1 - w) + x(m + 1) * w);
}
/** Anteil des eigenen Landes in fremder Hand, nach Wert */
export function verloren(f: Feldzug, s: Seite): number {
  let weg = 0, alles = 0;
  netz(f).karte.orte.forEach((o, i) => { if (o.heimat === s) { alles += o.wert; if (f.halter[i] !== s) weg += o.wert; } });
  return weg / alles;
}

/** Wie gut die Strecke gerade ist: Eine frisch eroberte Bahn und eine über die Linie fahren wie eine Straße. */
export function streckenwert(f: Feldzug, i: number): (typeof STRECKEN)[keyof typeof STRECKEN] {
  const s = strecke(f, i), { nr } = netz(f), a = nr[s.von], b = nr[s.nach], frisch = (o: number): boolean => f.halterAb[o] > 0 && f.takt - f.halterAb[o] < monate(NACHSCHUB.flicken);
  return STRECKEN[s.art === 'schiene' && (f.halter[a] !== f.halter[b] || frisch(a) || frisch(b)) ? 'strasse' : s.art];
}
/** Entfernungen über eigenes Land, `her` führt zurück. `kosten` null heißt: Hier geht es nicht weiter. */
export function wege(f: Feldzug, s: Seite, von: number, kosten: (strecke: number) => number | null): { d: number[]; her: number[] } {
  const { karte, an } = netz(f), d = karte.orte.map(() => Infinity), her = karte.orte.map(() => -1), offen = [von]; d[von] = 0;
  while (offen.length) {
    offen.sort((a, b) => d[a] - d[b]); const a = offen.shift()!;
    for (const { ort: b, strecke: i } of an[a]) { const k = f.halter[b] === s ? kosten(i) : null; if (k !== null && d[a] + k < d[b]) { d[b] = d[a] + k; her[b] = a; if (!offen.includes(b)) offen.push(b); } }
  }
  return { d, her };
}
/** Schnellster Marsch zu einem eigenen Ort und wie viele Tage er dauert. Null, wenn es keinen gibt */
export function marschweg(f: Feldzug, s: Seite, von: number, nach: number): { weg: number[]; tage: number } | null {
  const { d, her } = wege(f, s, von, i => streckenwert(f, i).tage); if (d[nach] === Infinity) return null;
  const weg: number[] = []; for (let x = nach; x !== von; x = her[x]) weg.unshift(x);
  return { weg, tage: d[nach] };
}
/** Wer schon unterwegs ist, geht erst bis zum nächsten Ort. */
export function marschtage(f: Feldzug, v: Verband, ziel: number): number {
  const ab = v.unterwegs ? v.weg[0] : v.ort;
  return (v.unterwegs ? streckenwert(f, zwischen(f, v.ort, ab)).tage * (1 - v.unterwegs) : 0) + (marschweg(f, v.seite, ab, ziel)?.tage ?? Infinity);
}

export const melde = (f: Feldzug, was: Was, o: number, wer: Seite, nr?: number): void => { f.meldungen.push({ takt: f.takt, was, ort: o, wer, ...nr !== undefined && { nr } }); if (f.meldungen.length > GEDAECHTNIS) f.meldungen.shift(); };
export function bewegeWille(f: Feldzug, s: Seite, grund: Willegrund, wieviel: number): void { f.wille[s] = klemme(f.wille[s] + wieviel, 0, 100); f.buch.rueckwille[s][grund] = (f.buch.rueckwille[s][grund] ?? 0) + wieviel; }
