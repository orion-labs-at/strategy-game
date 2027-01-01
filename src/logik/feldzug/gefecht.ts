/*
 * Die Naht zur Stadtschlacht: Wer um die Stadt kämpft, steht im Gefecht auf dem Plan, und was dort verloren geht, fehlt danach hier.
 * Einmal je Krieg, und es zählt das erste Ergebnis. Wer mittendrin geht, hat verloren. Deshalb merkt sich der Feldzug den Anfang, nicht erst das Ende.
 */
import { KAMPF, MORAL, STADTSCHLACHT as S, WAFFEN } from '../../werte/feldzug';
import { nachname } from '../../werte/feldzugtexte';
import { MORAL as GEFECHTSMORAL } from '../../werte/schlacht';
import { klemme } from '../felder';
import type { Gefechtsauftrag, Schlacht } from '../schlacht';
import { wuerfel } from '../zufall';
import { nachStadtschlacht } from './kampf';
import { nachschubfaktor } from './kraft';
import { verbunden } from './nachschub';
import { inOrt, lebt, ort } from './stand';
import type { Feldzug, Seite, Verband } from './typen';

const angreifer = (f: Feldzug, o: number): Verband[] => f.verbaende.filter(v => lebt(v) && v.greift === o);
/** So frisch kommt ein Verband ins Gefecht, 0 bis 100: Wem Munition fehlt, der bringt weniger mit. */
const frisch = (v: Verband): number => klemme(v.staerke * nachschubfaktor(v.mangel), S.mindestens, 100);

/** Wer ins Gefecht geht. Deine Besten, so viele der Plan trägt, und von ihm dieselben, die auch sonst in die Gräben gehen. */
export function kaempfer(f: Feldzug, o: number): [Verband[], Verband[]] {
  const an = angreifer(f, o).sort((a, b) => frisch(b) - frisch(a) || a.nr - b.nr), wehr = inOrt(f, o, 1).sort((a, b) => WAFFEN[b.art].abwehr * b.staerke - WAFFEN[a.art].abwehr * a.staerke || a.nr - b.nr);
  return [(['infanterie', 'panzer', 'artillerie'] as const).flatMap(art => an.filter(v => v.art === art).slice(0, S.hoechstens[art])), wehr.slice(0, S.wehr)];
}
/** Kann man um diesen Ort gerade selbst kämpfen? Einmal je Krieg, wenn der Angriff steht. Ohne Infanterie nimmt niemand eine Stadt. */
export function schlachtMoeglich(f: Feldzug, o: number): boolean {
  const k = f.kaempfe.find(x => x.ort === o);
  return !f.gefecht && !!k && k.von === 0 && !!ort(f, o).schlacht && k.fortschritt >= S.von && k.fortschritt < S.bis && angreifer(f, o).length > 1 && angreifer(f, o).some(v => v.art === 'infanterie') && inOrt(f, o, 1).length > 0;
}
/** Der Ort, um den man gerade selbst kämpfen kann, oder -1 */
export const schlachtort = (f: Feldzug): number => f.kaempfe.find(k => schlachtMoeglich(f, k.ort))?.ort ?? -1;

/** Womit das Gefecht beginnt. Gleiche Lage, gleiches Gefecht: Der Startwert hängt nur am Krieg und am Ort, nicht an der Stunde. Die Wachen, die auf der Karte zählen, stehen auch hier. Ist die Stadt abgeschnitten, kommt kein Zug. */
export function gefechtsauftrag(f: Feldzug, o: number, selbst?: Seite): Gefechtsauftrag {
  const { id, wert } = ort(f, o), wache = { art: 'infanterie' as const, name: S.wache, staerke: Math.round(100 * KAMPF.wache * wert / WAFFEN.infanterie.abwehr) };
  const [an, wehr] = kaempfer(f, o).map((l, s) => l.map(v => ({ art: v.art, name: v.name, staerke: Math.round(frisch(v)), moral: Math.round(klemme(GEFECHTSMORAL.start + S.moral * (v.moral - MORAL.start) + S.erfahrung * v.erfahrung + s * GEFECHTSMORAL.boden, S.mut, 100)) })));
  return { startwert: Math.floor(wuerfel(f.startwert, o, 1954) * 2 ** 31), stadt: id, truppen: [an, [...wehr, wache]], general: nachname(f.generaele[0].id), ...selbst !== undefined && { selbst }, ...!verbunden(f, 1)[o] && { ohneZug: true } };
}
/** Wie es ausging oder gerade steht, für den Befehl `schlacht`. Wer nicht zu Ende kämpft, hat verloren. Verlust je Seite von 0 bis 1, wer mit dem Zug kam, zählt nicht */
export function gefechtsergebnis(k: Schlacht): { sieger: Seite; verlust: [number, number] } {
  const verlust = (s: Seite): number => { const l = k.verbaende.filter(v => v.seite === s && !v.entsatz), da = l.reduce((n, v) => n + v.anfang, 0); return da ? klemme(l.reduce((n, v) => n + v.anfang - (v.zustand === 'ergeben' || v.zustand === 'aufgerieben' ? 0 : v.staerke), 0) / da, 0, 1) : 0; };
  return { sieger: k.ausgang?.sieger ?? 1, verlust: [verlust(0), verlust(1)] };
}

/** Das Gefecht beginnt. Ab jetzt gibt es kein zweites. */
export function beginneGefecht(f: Feldzug, o: number): void { f.gefecht = { ort: o, ab: f.takt, verlust: [0, 0] }; }
/** Es ist vorbei. `sieger` fehlt, wenn jemand mittendrin gegangen ist. Dann zählt, was bis dahin verloren war. */
export function beendeGefecht(f: Feldzug, sieger: Seite = 1, verlust: readonly [number, number] = f.gefecht!.verlust): void {
  const g = f.gefecht!; g.sieger = sieger; g.verlust = [klemme(verlust[0], 0, 1), klemme(verlust[1], 0, 1)];
  nachStadtschlacht(f, g.ort, sieger, g.verlust, kaempfer(f, g.ort).flat());
}
/** Läuft gerade ein Gefecht, zu dem es noch kein Ergebnis gibt? */
export const imGefecht = (f: Feldzug): boolean => !!f.gefecht && f.gefecht.sieger === undefined;
