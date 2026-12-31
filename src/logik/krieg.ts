/* Der Krieg in der Partie: Er hängt den Feldzug ein, bezahlt ihn und hält fest, was er gekostet hat. */
import { KASSEN, MENSCHEN, WILLE, ZEIT } from '../werte/feldzug';
import { SPIELER } from '../werte/staaten';
import { bewegeWille, feldzugHeil, laufe, neuerFeldzug, ueberlasse, weise, type Beginn, type Feldzug, type Feldzugbefehl, type Friede } from './feldzug';
import type { Ergebnis, Partie } from './typen';
import { monat } from './zeit';

export type Kurs = 'fordern' | 'reden' | 'zahlen';
/** Der Streit vor dem Krieg */
export interface Vorlauf { groll: number; stufe: 'ruhe' | 'spannung' | 'mobil' | 'ultimatum'; /** Monat, seit dem die Stufe gilt */ seit: number; ab: number; seine: number; reserve: 0 | 2; stark: number; kurs: Kurs; gruende: Record<string, number>; frage?: 'zwischenland' | 'mobil' | 'ultimatum' }
/** Was vom Krieg bleibt. `gefallen` und `zivil` in Menschen */
export interface Kriegsende { friede: Friede | null; /** Übergabe ohne Schuss oder Zollvertrag */ ohne?: 'uebergabe' | 'zollvertrag'; monat: number; dauer: number; gefallen: [number, number]; zivil: number; kosten: number; zoll: { geld: number; bis: number } | null; heimkehrer: { monat: number; leute: number }[]; gelesen: boolean }
export interface Krieg { vorlauf?: Vorlauf; feldzug?: Feldzug; /** Kriegskasse: sparsam, normal, alles */ kasse: 0 | 1 | 2; ende?: Kriegsende }
export type Kriegsbefehl = Feldzugbefehl | { art: 'kurs'; kurs: Kurs } | { art: 'kasse'; stufe: 0 | 1 | 2 } | { art: 'mobil'; wahl: 'reserve' | 'beobachten' | 'nachgeben' } | { art: 'ultimatum'; wahl: 'vertrag' | 'ablehnen' } | { art: 'gelesen' };

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund });
/** Der Feldzug, solange geschossen wird */
export const feldzugVon = (p: Partie): Feldzug | null => { const f = p.krieg?.feldzug; return f && !f.frieden ? f : null; };
/** Gefallene in Menschen aus Punkten verlorener Stärke */
export const gefallene = (punkte: number): number => punkte / 100 * MENSCHEN.verband * MENSCHEN.gefallen;

/** Der erste Schuss. Von da an rechnet `kriegSchritt` mit, und auf dem Tisch liegt der Kriegsrat. */
export function beginneKrieg(p: Partie, b: Beginn = {}, startwert = (p.startwert + p.takt) | 0): Feldzug {
  const k = p.krieg ??= { kasse: 1 }, f = k.feldzug = neuerFeldzug(startwert, { monat: monat(p) % 12, ...b });
  delete k.ende; stelleKasse(k, k.kasse); return f;
}
/** Alles für die Front kostet einmal Kriegswillen, wie beim Verwalter. */
function stelleKasse(k: Krieg, stufe: Krieg['kasse']): void {
  k.kasse = stufe; const f = k.feldzug!; f.zufuhr[0] = { ...KASSEN[stufe] };
  if (stufe === 2 && !f.buch.rueckwille[0].ruestung) bewegeWille(f, 0, 'ruestung', -WILLE.ruestung);
}
/** Tut etwas im Feldzug und trägt nach, was die Partie davon wissen muss: die Kriegskasse und das Ende. */
function mitFolgen<T>(p: Partie, f: Feldzug, tu: () => T): T {
  const k = p.krieg!, ab = f.fragen.length, was = tu(), { verlust, zivil, ausgaben } = f.buch;
  if (f.fragen.slice(ab).some(x => x.seite === 0 && x.wahl === 'alles')) stelleKasse(k, 2);
  if (f.frieden && !k.ende) k.ende = { friede: f.frieden, monat: monat(p), dauer: Math.max(1, Math.round(f.takt / ZEIT.schritte)), gefallen: [Math.round(gefallene(verlust[0])), Math.round(gefallene(verlust[1]))], zivil: Math.round(zivil * 1000), kosten: Math.round(ausgaben[0]), zoll: null, heimkehrer: [], gelesen: false };
  return was;
}
export function fuehreKrieg(p: Partie, b: Kriegsbefehl): Ergebnis {
  const k = p.krieg, f = k?.feldzug;
  switch (b.art) {
    case 'gelesen': if (!k?.ende) return nein('Es gibt nichts zu lesen.'); k.ende.gelesen = true; return JA;
    case 'kurs': case 'mobil': case 'ultimatum': return nein('Darüber wird gerade nicht geredet.');
  }
  if (!k || !f) return nein('Es ist kein Krieg.');
  if (b.art !== 'kasse') return mitFolgen(p, f, () => weise(f, b));
  if (f.frieden) return nein('Der Krieg ist vorbei.');
  if (!KASSEN[b.stufe]) return nein('Diese Stufe gibt es nicht.');
  stelleKasse(k, b.stufe); return JA;
}
/** Ein Schritt der Partie ist ein Schritt des Kriegs. */
export function kriegSchritt(p: Partie): void {
  const f = feldzugVon(p); if (!f) return;
  mitFolgen(p, f, () => { laufe(f); if (p.staaten[SPIELER].kabinett?.mitreden === 'wenig') ueberlasse(f); });
}
/** Lässt sich mit diesem Krieg weiterrechnen? Sonst verwirft ihn `ausText`, und die Partie geht ohne ihn weiter. */
export function kriegHeil(k: Krieg, heute: number): boolean {
  const zahl = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x), war = (x: unknown): boolean => zahl(x) && (x as number) >= 0 && (x as number) <= heute;
  try {
    const { vorlauf: v, feldzug: f, ende: e } = k;
    return !!KASSEN[k.kasse] && (v === undefined || [v.groll, v.seit, v.ab, v.seine, v.stark].every(zahl) && (v.reserve === 0 || v.reserve === 2) && ['fordern', 'reden', 'zahlen'].includes(v.kurs) && ['ruhe', 'spannung', 'mobil', 'ultimatum'].includes(v.stufe) && Object.values(v.gruende).every(zahl))
      && (f === undefined || feldzugHeil(f)) && (e === undefined || war(e.monat) && [e.dauer, e.zivil, e.kosten, ...e.gefallen].every(zahl) && e.gefallen.length === 2 && typeof e.gelesen === 'boolean' && (!e.zoll || zahl(e.zoll.geld) && zahl(e.zoll.bis)) && e.heimkehrer.every(h => zahl(h.monat) && zahl(h.leute)) && (e.ohne !== undefined || !!e.friede))
      /* Ein Vertrag gehört zu genau dem Feldzug, der mit ihm zu Ende ging. */
      && (!f || !!f.frieden === !!e);
  } catch { return false; }
}
