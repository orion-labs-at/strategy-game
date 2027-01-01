import { angebot, antworten, besterStoss, gefechtsauftrag, gefechtsergebnis, laufe, netz, neuerFeldzug, ort, schlachtort, truppe, umkaempft, weise, vertrag, type Beginn, type Feldzug, type Frageart, type Friede } from '../src/logik/feldzug';
import type { Schlacht } from '../src/logik/schlacht';
import { KRIEGSZIELE, ZEIT } from '../src/werte/feldzug';
import { spiele as spieleGefecht } from './schlachthilfen';

/** Wie jemand diesen Krieg führt. Ohne Angabe macht alles der General. */
export interface Spielweise {
  /** Alle so viele Monate ein neuer Auftrag nach Lage, oder immer dieselbe Reihenfolge */
  auftrag?: number; folge?: readonly string[];
  /** Ohne General: gar nichts, alle frontal auf seinen Hauptort, oder nur die Linie halten */
  ohne?: 'nichts' | 'frontal' | 'halten';
  antwort?: Partial<Record<Frageart, string>>; ziele?: string[];
  beginn?: Beginn; monate?: number;
  /** Führt das Gefecht um die Stadt selbst, sobald es geht: mit einer Spielweise aus `schlachthilfen`, oder er verliert es immer */
  gefecht?: string;
  /** Läuft vor jedem Schritt */
  vor?: (f: Feldzug) => void;
}
export const nr = (f: Feldzug, id: string): number => netz(f).nr[id];
/** Alle gehen den kürzesten Weg zu seinem Hauptort und greifen an, was davor liegt. */
function frontal(f: Feldzug): void {
  const { an, karte } = netz(f), ziel = karte.orte.findIndex(o => o.haupt && o.heimat === 1), d = karte.orte.map(() => Infinity), offen = [ziel]; d[ziel] = 0;
  while (offen.length) { const a = offen.shift()!; for (const { ort: b } of an[a]) if (d[b] > d[a] + 1) { d[b] = d[a] + 1; offen.push(b); } }
  for (const v of truppe(f, 0)) if (!v.weg.length && v.greift < 0) {
    const vor = an[v.ort].filter(x => d[x.ort] < d[v.ort]).sort((a, b) => d[a.ort] - d[b.ort])[0];
    if (vor) weise(f, { art: f.halter[vor.ort] === 0 ? 'marsch' : 'angriff', verbaende: [v.nr], ziel: vor.ort });
  }
}
/** Was die selbst geführten Gefechte ergeben haben */
export const gefechte = new WeakMap<Feldzug, Schlacht>();
/** Das Gefecht, wie es der Feldzug vorgibt, zu Ende gespielt und zurückgemeldet */
export function kaempfeSelbst(f: Feldzug, o: number, a: string): void {
  const auftrag = gefechtsauftrag(f, o); weise(f, { art: 'selbst', ort: o });
  const k = spieleGefecht(auftrag.startwert, { ...auftrag, a }); gefechte.set(f, k); weise(f, { art: 'schlacht', ort: o, ...gefechtsergebnis(k) });
}
export function spiele(startwert: number, w: Spielweise = {}): Feldzug {
  const f = neuerFeldzug(startwert, w.beginn); let hatte = false;
  if (w.ohne) f.stufen = ['ichSelbst', 'ichSelbst', 'ichSelbst'];
  while (!f.frieden && f.takt < (w.monate ?? 24) * ZEIT.schritte) {
    w.vor?.(f);
    if (w.gefecht) { const o = schlachtort(f); if (o >= 0) kaempfeSelbst(f, o, w.gefecht); }
    if (f.offen) {
      const q = f.offen, a = antworten(f, 0, q), wunsch = w.antwort?.[q.id];
      weise(f, { art: 'antwort', frage: q.id, wahl: wunsch && a.wahl.includes(wunsch) ? wunsch : a.wahl[a.rat], ...q.id === 'kriegsrat' && w.ziele && { ziele: w.ziele } });
    }
    if (f.takt % ZEIT.denkt === 0) {
      if (w.auftrag && (f.takt % (w.auftrag * ZEIT.schritte) === 0 || hatte && f.auftrag < 0)) { const s = besterStoss(f, 0); weise(f, { art: 'auftrag', ort: s ? s.ziel : null }); hatte = !!s; }
      if (w.folge) { const o = w.folge.map(id => nr(f, id)).find(o => f.halter[o] === 1 && netz(f).an[o].some(x => f.halter[x.ort] === 0)) ?? -1; if (o !== f.auftrag) weise(f, { art: 'auftrag', ort: o < 0 ? null : o }); }
      if (w.ohne === 'frontal') frontal(f);
      /* Wer gerade befohlen hat, dem nimmt niemand etwas ab. Wer es lange nicht tat, dem hält der General die Linie. */
      if (w.ohne) f.selbstAb = w.ohne === 'halten' ? [-999, -999, -999] : [f.takt, f.takt, f.takt];
    }
    laufe(f);
  }
  return f;
}
const gemerkt = new Map<string, Feldzug[]>();
/** So viele Kriege hintereinander. Dieselbe Reihe wird nur einmal gespielt. */
export function reihe(n: number, w: Spielweise = {}, ab = 20_000): Feldzug[] {
  const name = `${n}:${ab}:${JSON.stringify(w)}`; if (w.vor) return Array.from({ length: n }, (_, i) => spiele(ab + i, w));
  if (!gemerkt.has(name)) gemerkt.set(name, Array.from({ length: n }, (_, i) => spiele(ab + i, w)));
  return gemerkt.get(name)!;
}
/** Wie es ausging. Wer nach zwei Jahren noch nicht unterschrieben hat, bekommt, was dann auf dem Tisch liegt. */
export const ausgang = (f: Feldzug): Friede => { const a = f.frieden ? null : angebot(f, 0); return f.frieden ?? vertrag(f, a?.was === 'niederlage' ? 1 : 0, a?.ziele ?? []); };
export const wort = (f: Feldzug): string => { const { sieger, art } = ausgang(f); return sieger === 1 ? 'niederlage' : art; };
export const mittel = (l: readonly number[]): number => l.reduce((n, x) => n + x, 0) / (l.length || 1);
/** Prozent, bei denen der Spieler etwas durchgesetzt hat. Ein Waffenstillstand zählt halb. */
export const quote = (l: readonly Feldzug[]): number => 100 * mittel(l.map(f => { const { sieger } = ausgang(f); return sieger === 0 ? 1 : sieger === 1 ? 0 : 0.5; }));
/** Feiner: Sieg 1, Teilerfolg 0,75, Waffenstillstand 0,5, Niederlage 0,25 oder 0 */
export const guete = (l: readonly Feldzug[]): number => 100 * mittel(l.map(f => { const { sieger, art } = ausgang(f); return sieger === 0 ? art === 'sieg' ? 1 : 0.75 : sieger === 1 ? art === 'sieg' ? 0 : 0.25 : 0.5; }));
export const dauer = (l: readonly Feldzug[]): number => mittel(l.map(f => f.takt / ZEIT.schritte));
export const zaehle = (l: readonly Feldzug[], w: string): number => l.filter(f => wort(f) === w).length;
/** Fragen an den Spieler, mit und ohne die, die er bei „Wenig“ nicht sieht */
export const fragen = (f: Feldzug, alle = true): number => f.fragen.filter(q => q.seite === 0 && (alle || q.id === 'kriegsrat' || q.id === 'frieden')).length;
export const VORGABE = KRIEGSZIELE.filter(z => z.seite === 0 && z.vorgabe).map(z => z.id);
export { ort, umkaempft };
