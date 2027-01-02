/* Wie stark jemand ist und was eine Seite davon weiß. Hier ändert nichts den Feldzug. */
import { BODEN, KAMPF, MORAL, SICHT, WAFFEN } from '../../werte/feldzug';
import { klemme } from '../felder';
import { andere, inOrt, irrtum, istFront, monate, nebenan, ort, strecke, zwischen } from './stand';
import type { Feldzug, Seite, Verband } from './typen';

/** Mangel in Monaten: 0 gibt 1, nach zwei 0,6, nach vier 0,3 */
export const nachschubfaktor = (mangel: number): number => mangel <= 2 ? 1 - 0.2 * mangel : 0.6 - 0.15 * (mangel - 2);
export const moralfaktor = (moral: number): number => 0.8 + 0.004 * moral;
/** Wie tief er eingegraben ist, 1 bis `KAMPF.stellung` */
export const stellung = (f: Feldzug, v: Verband): number => 1 + (KAMPF.stellung - 1) * klemme((f.takt - v.steht) / monate(KAMPF.stellungMonate), 0, 1);
export const grundkraft = (f: Feldzug, v: Verband): number =>
  v.staerke / 100 * nachschubfaktor(v.mangel) * moralfaktor(v.moral + (ort(f, v.ort).heimat === v.seite ? MORAL.boden : 0)) * (1 + v.erfahrung) * (1 + KAMPF.koennen * f.generaele[v.seite].koennen);
export const angriffskraft = (f: Feldzug, v: Verband, ziel: number): number =>
  WAFFEN[v.art].angriff * grundkraft(f, v) * (v.art === 'panzer' ? BODEN[ort(f, ziel).boden].panzer : 1) * (ueberFluss(f, v.ort, ziel) ? KAMPF.fluss : 1);
export function ueberFluss(f: Feldzug, von: number, nach: number): boolean { const i = zwischen(f, von, nach); return i >= 0 && !!strecke(f, i).fluss; }
/** Was die Deckung dort wert ist: Es zählt nur das Höhere von Boden und Stellung. Artillerie nimmt davon etwas weg. */
export const deckung = (f: Feldzug, o: number, graben: number, artillerie: boolean): number => Math.max(1, Math.max(BODEN[ort(f, o).boden].wert, graben) - (artillerie ? KAMPF.artillerie : 0));
/** Abwehr dieser Verbände in diesem Ort, wenn der Gegner Artillerie hat */
export const wehrkraft = (f: Feldzug, o: number, l: readonly Verband[]): number => l.reduce((n, v) => n + WAFFEN[v.art].abwehr * grundkraft(f, v) * deckung(f, o, stellung(f, v), true), 0);
/** Wachen und Polizei. Im eigenen Land gibt es überall welche. */
const wachen = (f: Feldzug, o: number): number => ort(f, o).heimat === f.halter[o] ? KAMPF.wache * ort(f, o).wert : KAMPF.fremd;

/** Kraft des Angriffs. Je Ausgangsort zählen nur die stärksten. */
function stoss(f: Feldzug, o: number, von: readonly Verband[]): { kraft: number; orte: number } {
  const je = new Map<number, number[]>(); let kraft = 0;
  for (const v of von) { const l = je.get(v.ort), k = angriffskraft(f, v, o); if (l) l.push(k); else je.set(v.ort, [k]); }
  for (const l of je.values()) for (const k of l.sort((a, b) => b - a).slice(0, KAMPF.jeOrt)) kraft += k;
  return { kraft, orte: je.size };
}
const inDerZange = (orte: number, abwehr: number): number => Math.max(0.1, (orte > 1 ? KAMPF.zange : 1) * abwehr);
const mitArtillerie = (von: readonly Verband[]): boolean => von.some(v => v.art === 'artillerie');
/** Wer im Ort zuerst in die Gräben geht */
const wehr = (f: Feldzug, o: number): Verband[] => inOrt(f, o, f.halter[o]).sort((a, b) => WAFFEN[b.art].abwehr * b.staerke - WAFFEN[a.art].abwehr * a.staerke).slice(0, KAMPF.wehrt);

/** Wahres Verhältnis von Angriff zu Abwehr, nur für den Kampf selbst. Spieler und Generäle fragen `aussicht`. */
export function uebermacht(f: Feldzug, o: number, von: readonly Verband[]): number {
  const rohre = mitArtillerie(von), { kraft, orte } = stoss(f, o, von);
  return kraft / inDerZange(orte, wehr(f, o).reduce((n, v) => n + WAFFEN[v.art].abwehr * grundkraft(f, v) * deckung(f, o, stellung(f, v), rohre), 0) + wachen(f, o));
}

/** Was eine Seite von einem fremden Ort weiß: geschätzte Zahl, Angriff und Abwehr ohne Boden, wie tief sie eingegraben sind */
export interface Blick { ort: number; zahl: number; angriff: number; abwehr: number; graben: number; genau: boolean }
export const kennt = (f: Feldzug, s: Seite, o: number): boolean => f.bekannt[s][o] > f.takt;
/** Man sieht nur Orte neben eigenen und solche, die gerade aufgeklärt sind. Der Fehler wandert langsam und verbraucht keinen Zufall. */
export function blick(f: Feldzug, s: Seite, o: number): Blick | null {
  const genau = kennt(f, s, o);
  if (f.halter[o] === s || !genau && !istFront(f, o)) return null;
  const l = inOrt(f, o, andere(s)), irrt = irrtum(f, s, o, genau ? SICHT.genau : SICHT.fehler), summe = (g: (v: Verband) => number): number => l.reduce((n, v) => n + g(v), 0) * irrt;
  return { ort: o, zahl: l.length, angriff: summe(v => WAFFEN[v.art].angriff * grundkraft(f, v)), abwehr: summe(v => WAFFEN[v.art].abwehr * grundkraft(f, v)), graben: l.length ? l.reduce((n, v) => n + stellung(f, v), 0) / l.length : 1, genau };
}
/** Wie eine Seite diesen Angriff einschätzt: dieselbe Rechnung wie im Kampf, nur mit dem Blick statt der Wahrheit. `abwehr` steht schon mit Boden, Stellung und Zange da. */
export function rechne(f: Feldzug, s: Seite, o: number, von: readonly Verband[]): { kraft: number; abwehr: number; orte: number; blick: Blick } | null {
  const b = blick(f, s, o), { kraft, orte } = stoss(f, o, von);
  return b && { kraft, orte, blick: b, abwehr: inDerZange(orte, b.abwehr * deckung(f, o, b.graben, mitArtillerie(von)) + wachen(f, o)) };
}
/** Geschätztes Verhältnis. Damit entscheiden beide Generäle, und das liest der Spieler vor jedem Angriff. */
export function aussicht(f: Feldzug, s: Seite, o: number, von: readonly Verband[]): number { const r = rechne(f, s, o, von); return r ? r.kraft / r.abwehr : 0; }
/** Vormarsch im Monat als Anteil des Orts, bei diesem Verhältnis der Kräfte */
export const vormarsch = (f: Feldzug, o: number, verhaeltnis: number, tempo: number): number => KAMPF.tempo * tempo * (verhaeltnis - KAMPF.schwelle) / BODEN[ort(f, o).boden].zaeh;
/** Wie fest ein eigener Ort mit diesen Leuten steht: Abwehr zu allem, was von drüben kommen kann, geschätzt */
export function halt(f: Feldzug, s: Seite, o: number, l: readonly Verband[]): { abwehr: number; angriff: number } {
  const von = nebenan(f, o, andere(s)).map(i => (blick(f, s, i)?.angriff ?? 0) * (ueberFluss(f, i, o) ? KAMPF.fluss : 1)).filter(x => x > 0);
  const vorn = [...l].sort((a, b) => WAFFEN[b.art].abwehr * b.staerke - WAFFEN[a.art].abwehr * a.staerke).slice(0, KAMPF.wehrt);
  return { abwehr: inDerZange(von.length, wehrkraft(f, o, vorn) + wachen(f, o)), angriff: von.reduce((n, x) => n + x, 0) };
}
/** Was von drüben auf diesen Ort kommen kann, geschätzt */
export const drohung = (f: Feldzug, s: Seite, o: number): number => nebenan(f, o, andere(s)).reduce((n, i) => n + (blick(f, s, i)?.angriff ?? 0), 0);
