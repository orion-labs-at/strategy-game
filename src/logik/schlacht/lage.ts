/* Reine Abfragen: wer wen sieht, wie viel Kraft jemand wo hat, wer abgeschnitten ist. Ändert nichts. */
import { ARTILLERIE, KAMPF, MORAL, SCHADEN, SCHLACHT, TRUPPEN, type Seite } from '../../werte/schlacht';
import { aufBruecke, deckt, feldVon, freieSicht, istHaus, karteVon, liegtSchutt, punkt, umkreis, viertelNr, viertelVon, weit, weitZu, type Ort } from './feld';
import type { Schlacht, Verband } from './typen';
import { flute, rand } from './wege';

export const andere = (s: Seite): Seite => (1 - s) as Seite;
export const takte = (sekunden: number): number => Math.round(sekunden / SCHLACHT.schritt);
export const sekunde = (k: Pick<Schlacht, 'takt'>): number => k.takt * SCHLACHT.schritt;
/** Wie viel vom Gefecht vorbei ist, 0 bis 1 */
export const uhr = (k: Pick<Schlacht, 'takt'>): number => sekunde(k) / SCHLACHT.dauer;
export const kaempft = (v: Verband): boolean => v.zustand === 'kaempft';
export const steht = (v: Verband): boolean => v.zustand === 'kaempft' || v.zustand === 'weicht';
export const imGefecht = (v: Verband): boolean => steht(v) || v.zustand === 'flieht';
export const infanterie = (k: Schlacht, s: Seite): number => k.verbaende.reduce((n, v) => v.seite === s && v.art === 'infanterie' && steht(v) ? n + v.staerke : n, 0);
/** Wartet das Gefecht auf eine Antwort des Menschen? */
export const gefragt = (k: Schlacht): Seite | null => k.wende?.stand === 'frage' && !k.generaele[k.wende.an].an ? k.wende.an : null;

/** In Deckung und lange nicht geschossen: Dann sieht ihn nur, wer nah herankommt. */
const versteckt = (k: Schlacht, b: Verband, f: number): boolean => b.steht >= 0 && deckt(k, f) && k.takt - b.schuss > takte(SCHLACHT.verraten);
export function sieht(k: Schlacht, a: Verband, b: Verband): boolean {
  const f = feldVon(k, b);
  return weit(a, b) <= (versteckt(k, b, f) ? SCHLACHT.sichtDeckung : SCHLACHT.sicht) && freieSicht(k, feldVon(k, a), f);
}
export const istSichtbar = (k: Schlacht, s: Seite, nr: number): boolean => k.gesehen[s].some(e => e.nr === nr && e.takt === k.takt);
/** Alle Felder, die eigene Leute gerade einsehen */
export function sichtfeld(k: Schlacht, s: Seite): Uint8Array {
  const hell = new Uint8Array(karteVon(k).felder);
  for (const v of k.verbaende) if (v.seite === s && imGefecht(v)) { const von = feldVon(k, v); for (const f of umkreis(k, von, SCHLACHT.sicht)) if (!hell[f] && (f === von || freieSicht(k, von, f))) hell[f] = 1; }
  return hell;
}

export const moralfaktor = (v: Pick<Verband, 'moral'>): number => 0.8 + 0.004 * v.moral;
export const inStellung = (k: Schlacht, v: Verband): boolean => v.steht >= 0 && k.takt - v.steht >= takte(KAMPF.stellungNach);
/**
 * Was Deckung an diesem Ort bringt. Im eigenen Viertel zählt sein Wert aus MILITAER.md 6, aber nur im Haus, im Schutt oder hinter einer Barrikade.
 * Im fremden Viertel schützt ein Haus nur wenig, dort kennt sich der andere aus.
 */
export function ortswert(k: Schlacht, seite: Seite, f: number, gegen?: Ort): { haus: number; barrikade: number } {
  const m = karteVon(k), v = viertelVon(k, f), schutt = liegtSchutt(k, f), haus = schutt || istHaus(k, f);
  if (v < 0 || k.besitzer[v] !== seite) return { haus: haus ? KAMPF.fremd : 0, barrikade: 0 };
  const [x, y] = punkt(k, f), wert = m.plan.viertel[v].wert - 1;
  /* Eine Barrikade schützt nur nach vorn. */
  const vorn = seite === 1 && k.barrikaden.some(b => m.stellen[b.stelle].some(n => { const [bx, by] = punkt(k, n), dx = bx - x, dy = by - y; return dx * dx + dy * dy <= 10 && (!gegen || dx * (gegen.x - x) + dy * (gegen.y - y) > 0); }));
  return { haus: haus ? wert + (schutt ? KAMPF.schutt : 0) : vorn ? wert : 0, barrikade: vorn ? KAMPF.barrikade : 0 };
}
export interface Kraft { gesamt: number; /** 1, wenn mit dem Angriffswert gerechnet wird, sonst Abwehr durch Angriff */ grund: number; ort: number; haus: number; barrikade: number; druck: number; bruecke: number }
/** Kampfkraft aus REGELN.md 5: Grundwert mal Ort mal Moral. Abwehr zählt, wer im eigenen Viertel in Stellung ist, sonst Angriff. */
export function kraft(k: Schlacht, v: Verband, gegen?: Ort): Kraft {
  const m = karteVon(k), t = TRUPPEN[v.art], f = feldVon(k, v), nr = viertelVon(k, f), fest = inStellung(k, v), daheim = fest && nr >= 0 && k.besitzer[nr] === v.seite;
  const o = fest ? ortswert(k, v.seite, f, gegen) : { haus: 0, barrikade: 0 }, druck = k.takt - v.beschossen <= takte(ARTILLERIE.druckDauer) ? Math.min(ARTILLERIE.druck, o.haus + o.barrikade) : 0;
  const ort = 1 + o.haus + o.barrikade - druck, bruecke = aufBruecke(k, f) ? KAMPF.bruecke : 1, stadt = v.art === 'panzer' && !(nr >= 0 && m.plan.viertel[nr].offen) ? KAMPF.panzerInStadt : 1;
  const sonst = v.art === 'artillerie' ? t.abwehr : t.angriff, wert = daheim ? t.abwehr : sonst;
  return { gesamt: wert * stadt * ort * bruecke * moralfaktor(v), grund: wert / sonst, ort, ...o, druck, bruecke };
}

/** Felder, die ein bekannter Gegner unter Feuer nehmen kann. Beim Umgehen kosten sie viel. */
export function gefahren(k: Schlacht, s: Seite): Float32Array {
  const gefahr = new Float32Array(karteVon(k).felder);
  for (const e of k.gesehen[s]) if (e.art !== 'artillerie') { const von = feldVon(k, e); for (const f of umkreis(k, von, TRUPPEN[e.art].weit + 1)) if (f === von || freieSicht(k, von, f)) gefahr[f] += 8; }
  return gefahr;
}
/** Felder im Umkreis jedes kämpfenden Gegners. Dort kommt niemand heimlich vorbei. */
export function gesperrt(k: Schlacht, s: Seite): Uint8Array {
  const zu = new Uint8Array(karteVon(k).felder);
  for (const e of k.verbaende) if (e.seite !== s && kaempft(e)) for (const f of umkreis(k, feldVon(k, e), KAMPF.sperre)) zu[f] = 1;
  return zu;
}
/** Wer das Viertel seines Nachschubs verloren hat oder nicht mehr zum eigenen Rand kommt, ist eingekesselt. */
export function eingekesselt(k: Schlacht, s: Seite): (v: Verband) => boolean {
  const m = karteVon(k);
  if (k.besitzer[viertelNr(k, m.plan.seiten[s].nachschub)] !== s) return () => true;
  const zu = gesperrt(k, s), nass = flute(k, rand(k, s), Uint8Array.from(zu, (z, f) => !z && m.fuss[f] > 0 && (k.bruecke || !aufBruecke(k, f)) ? 1 : 0));
  return v => !umkreis(k, feldVon(k, v), KAMPF.sperre + 1).some(f => nass[f]);
}
export const istMatt = (v: Pick<Verband, 'moral'>): boolean => v.moral < MORAL.matt;
/** Schadensstufe eines Hauses: 0 heil, 1 beschädigt, 2 Ruine */
export const stufe = (schaden: number): 0 | 1 | 2 => schaden >= SCHADEN.ruine ? 2 : schaden >= SCHADEN.beschaedigt ? 1 : 0;
export { weit, weitZu };
