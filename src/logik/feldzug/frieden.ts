/* Verhandlung: Was eine Seite verlangen kann, folgt aus Land, Gefangenen und dem Kriegswillen beider Seiten. */
import { FRIEDEN, KRIEGSZIELE, WILLE, type Druckgrund, type Kriegsziel } from '../../werte/feldzug';
import type { Feldzugkarte } from '../../werte/feldzugkarte';
import { andere, monate, netz } from './stand';
import type { Feldzug, Friede, Seite } from './typen';

export const zielwerte = (id: string): Kriegsziel => KRIEGSZIELE.find(z => z.id === id)!;
/** Ein Ort, den man nicht hält, kostet am Tisch mehr. */
export function zielpreis(f: Feldzug, id: string): number { const z = zielwerte(id); return z.preis + (z.ort && f.halter[netz(f).nr[z.ort]] !== z.seite ? FRIEDEN.fern : 0); }
/** Wert des fremden Landes in der eigenen Hand */
const beute = (f: Feldzug, s: Seite): number => netz(f).karte.orte.reduce((n, o, i) => n + (o.heimat !== s && f.halter[i] === s ? o.wert : 0), 0);
/** So viel kann `s` am Tisch verlangen, und warum */
export function druck(f: Feldzug, s: Seite): { summe: number; gruende: readonly (readonly [Druckgrund, number])[] } {
  const g = andere(s), haupt = netz(f).karte.orte.some((o, i) => o.haupt && o.heimat === g && f.halter[i] === s);
  const gruende = [['land', FRIEDEN.land * beute(f, s)], ['seinland', -FRIEDEN.land * beute(f, g)], ['gefangene', FRIEDEN.gefangen * (f.buch.gefangen[g] - f.buch.gefangen[s]) / 100], ['wille', FRIEDEN.wille * (f.wille[s] - f.wille[g]) + FRIEDEN.muede * (50 - f.wille[g])], ['hauptort', haupt ? FRIEDEN.haupt : 0]] as const;
  return { summe: gruende.reduce((n, x) => n + x[1], 0), gruende };
}
/** Welche ihrer Ziele diese Seite jetzt durchsetzen kann: das Teuerste zuerst, dann, was noch passt */
export function durchsetzbar(f: Feldzug, s: Seite, ziele: readonly string[] = f.ziele[s]): string[] {
  let rest = druck(f, s).summe;
  return [...ziele].sort((a, b) => zielpreis(f, b) - zielpreis(f, a)).filter(id => { const p = zielpreis(f, id), geht = p <= rest; if (geht) rest -= p; return geht; });
}
/** Gibt `g` jetzt nach? Dieselbe Rechnung für beide Seiten: Wer klar müder ist als der andere, gibt nach. Gleich müde heißt, keiner. Können beide nicht mehr, gibt nach, wer am Tisch klar weniger in der Hand hat. */
export function gibtNach(f: Feldzug, g: Seite): boolean {
  const s = andere(g), w = f.wille[g], muede = f.wille[s] - w, n = durchsetzbar(f, s).length;
  return n > 0 && (n === f.ziele[s].length && w < FRIEDEN.mild && muede > 0 || w < WILLE.drang && muede > FRIEDEN.vorsprung || w <= WILLE.ende && (muede > 0 || !muede && druck(f, s).summe > druck(f, g).summe + FRIEDEN.klar));
}
export interface Angebot { was: 'sieg' | 'teilerfolg' | 'niederlage' | 'waffenstillstand'; ziele: string[]; /** Der General würde unterschreiben */ rat: boolean }
/** Was für diese Seite auf dem Tisch liegt */
export function angebot(f: Feldzug, s: Seite): Angebot | null {
  if (f.frieden || f.takt < monate(FRIEDEN.ab)) return null;
  const g = andere(s);
  if (gibtNach(f, g)) { const ziele = durchsetzbar(f, s), ganz = ziele.length === f.ziele[s].length; return { was: ganz ? 'sieg' : 'teilerfolg', ziele, rat: ganz || f.wille[s] < FRIEDEN.genug }; }
  if (gibtNach(f, s)) return { was: 'niederlage', ziele: durchsetzbar(f, g), rat: true };
  /* Beide müde, und keiner ist klar vorn */
  return Math.max(...f.wille) < FRIEDEN.matt ? { was: 'waffenstillstand', ziele: [], rat: true } : null;
}
/** Ein kleines Ziel allein oder ein Rest nach dem Streichen ist nur ein Teilerfolg. */
export function vertrag(f: Feldzug, s: Seite, ziele: string[]): Friede {
  if (!ziele.length) return { sieger: -1, art: 'waffenstillstand', ziele: [] };
  const voll = ziele.length === f.ziele[s].length && !(s === 0 && f.gestrichen) && ziele.reduce((n, id) => n + zielwerte(id).preis, 0) >= FRIEDEN.voll;
  return { sieger: s, art: voll ? 'sieg' : 'teilerfolg', ziele };
}
/** Wem das Land nach dem Vertrag gehört: Beim Waffenstillstand bleibt die Linie, sonst geht jeder heim, und nur die Ziele wechseln die Seite. */
export function landNach({ halter }: Feldzug, { sieger, ziele }: Friede, { orte }: Pick<Feldzugkarte, 'orte'>): Seite[] {
  return sieger < 0 ? [...halter] : orte.map(o => ziele.includes('aufloesung') || ziele.some(id => zielwerte(id).ort === o.id) ? sieger as Seite : o.heimat);
}
/** Mit der Unterschrift ist der Krieg vorbei: Niemand greift mehr an, niemand marschiert. Der letzte Stand der Linie bleibt im Verlauf. */
export function unterschreibe(f: Feldzug, s: Seite, a: Angebot): void {
  f.frieden = vertrag(f, a.was === 'niederlage' ? andere(s) : s, a.ziele); f.buch.verlauf.push([...f.halter]);
  f.halter = landNach(f, f.frieden, netz(f).karte); f.kaempfe = []; f.vorschlag = null; f.auftrag = -1; delete f.halten; delete f.trupp; delete f.offen;
  for (const v of f.verbaende) { v.greift = -1; v.weg = []; v.unterwegs = 0; }
}
