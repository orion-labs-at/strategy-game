/* Der Krieg in der Partie: Zustand, Feldzug und was Land und Leute davon spüren. Was sich von Monat zu Monat tut, steht in streit.ts. */
import { MENSCHEN, WILLE, ZEIT } from '../werte/feldzug';
import { HEIMAT, STREIT, ZOLL, type Kriegsausgang } from '../werte/krieg';
import { SPIELER } from '../werte/staaten';
import { NACHSPIEL, STREITGRUENDE as G, STREITNEIN } from '../werte/streittexte';
import { bewegeWille, feldzugHeil, KARTEN, laufe, neuerFeldzug, ueberlasse, weise, type Beginn, type Feldzug, type Feldzugbefehl, type Friede } from './feldzug';
import { spalte, zeile } from './felder';
import type { Ergebnis, Partie } from './typen';
import { monat } from './zeit';

export type Kurs = 'fordern' | 'reden' | 'zahlen';
/** Der Streit vor dem Krieg */
export interface Vorlauf { /** 0 bis 100 */ groll: number; stufe: 'ruhe' | 'spannung' | 'mobil' | 'ultimatum'; /** Monat, seit dem die Stufe gilt */ seit: number; /** Seine Verbände */ seine: number; /** Deine Divisionen, die er schon gezählt hat */ divisionen: number; /** Einberufene Reservisten in Verbänden */ reserve: 0 | 2; kurs: Kurs; /** So viele Monate am Stück wird schon geredet */ geredet?: number; /** Liegt als Blatt auf dem Tisch */ frage?: Streitfrage }
export const STREITFRAGEN = ['zwischenland', 'mobil', 'ultimatum'] as const;
export type Streitfrage = typeof STREITFRAGEN[number];
const OHNE = ['uebergabe', 'zollvertrag', 'einigung'] as const;
/** Was vom Streit oder vom Krieg bleibt. `gefallen` und `zivil` in Menschen, `zoll` zahlst du jeden Monat bis `bis`, `heimkehrer` sind die Verwundeten */
export interface Kriegsende { friede: Friede | null; /** Ohne Schuss: er gab nach, du zahlst oder hast gezahlt, oder ihr habt euch geeinigt */ ohne?: typeof OHNE[number]; monat: number; dauer: number; gefallen: [number, number]; zivil: number; kosten: number; zoll: { geld: number; bis: number } | null; heimkehrer: { monat: number; leute: number }[]; gelesen: boolean }
export interface Krieg { vorlauf?: Vorlauf; feldzug?: Feldzug; /** Kriegskasse: sparsam, normal, alles */ kasse: 0 | 1 | 2; /** Was dieser Krieg den Haushalt bisher gekostet hat */ bezahlt?: number; ende?: Kriegsende; /** Der Stein am Fluss. Er bleibt für immer und zählt die Toten aller Kriege zusammen. */ stein?: { seit: number; gefallen: [number, number]; zivil: number } }
export type Kriegsbefehl = Feldzugbefehl | { art: 'kurs'; kurs: Kurs } | { art: 'kasse'; stufe: 0 | 1 | 2 } | { art: 'mobil'; wahl: 'reserve' | 'beobachten' | 'nachgeben' } | { art: 'ultimatum'; wahl: 'vertrag' | 'ablehnen' } | { art: 'gelesen' };

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund });
/** Der Feldzug, solange geschossen wird */
export const feldzugVon = (p: Partie): Feldzug | null => { const f = p.krieg?.feldzug; return f && !f.frieden ? f : null; };
/** Vom ersten Schuss bis zum Vertrag, sonst bis heute. null, wenn nie geschossen wurde */
export const kriegsspanne = (p: Partie): { ab: number; bis: number } | null => {
  const f = feldzugVon(p), e = p.krieg?.ende, m = monat(p);
  return f ? { ab: m - Math.floor(f.takt / ZEIT.schritte), bis: m } : e?.friede ? { ab: e.monat - e.dauer, bis: e.monat } : null;
};
/** Gefallene zählt das Spiel einzeln, Einwohner zu je hunderttausend. Gab es Gefallene, nennen Geschichtsbuch und Chronik die Einwohner deshalb nur als Veränderung. */
export const gabGefallene = (p: Partie): boolean => !!(p.krieg?.stein || p.krieg?.ende?.friede);
export const zuwachs = (a: number, b: number): string => { const n = a ? Math.round((b / a - 1) * 100) : 0; return n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} %` : '±0 %'; };
/** Gefallene in Menschen aus Punkten verlorener Stärke */
export const gefallene = (punkte: number): number => punkte / 100 * MENSCHEN.verband * MENSCHEN.gefallen;

/** Ein Zoll, der ab diesem Monat gilt */
export const zollAb = (m: number, wofuer: keyof typeof ZOLL): NonNullable<Kriegsende['zoll']> => ({ geld: ZOLL[wofuer].geld, bis: m + ZOLL[wofuer].monate });
/** Wie es ausging, mit oder ohne Schuss */
export const ausgangVon = (e: Kriegsende): Kriegsausgang => e.ohne ?? (e.friede!.sieger === 1 ? 'niederlage' : e.friede!.art);

/** So spricht Halmstätt danach. Wer sich freigekauft hat, hat nichts unterschrieben. */
export const nachspielart = (e: Kriegsende): keyof typeof NACHSPIEL.brief => e.ohne === 'zollvertrag' && !e.zoll ? 'gekauft' : ausgangVon(e);

/** Solange geschossen oder mobil gemacht wird, redet niemand über Kuchen, und niemand scherzt. */
export const kriegszeit = (p: Partie): boolean => !!feldzugVon(p) || ['mobil', 'ultimatum'].includes(p.krieg?.vorlauf?.stufe ?? '');

/* ---------- Was Land und Leute davon spüren ---------- */

/** Was Streit und Zoll im Monat kosten, ohne die Kriegskasse. Fängt es von vorn an, gilt der alte Vertrag nicht mehr: Niemand zahlt doppelt. */
export const streitkosten = (p: Partie): number => {
  const { vorlauf: v, ende: e } = p.krieg ?? {}, m = monat(p);
  return (v && (v.stufe === 'ruhe' || v.stufe === 'spannung') ? STREIT.kurse[v.kurs].geld : 0) + (!v && e?.zoll && e.monat < m && m <= e.zoll.bis ? e.zoll.geld : 0);
};
/** Wie ein großes Werk zählt auch ein Kriegsende bis zum nächsten Wahltag. Ein Ende aus einer Zeit, in der es noch keine Folgen gab, bleibt ohne: Es kennt keine Heimkehrer. */
const wirktNoch = (p: Partie, e: Kriegsende): boolean => (!!e.ohne || e.heimkehrer.length > 0) && e.monat > (p.staaten[SPIELER].politik.letzteWahl?.monat ?? -1) && monat(p) <= e.monat + HEIMAT.monate;
/** Was das Ende an der Stimmung ändert und bis zu welchem Monat, oder null, wenn niemand mehr davon redet */
export const nachwirkung = (p: Partie, e: Kriegsende): Nachwirkung | null => wirktNoch(p, e) ? wirkungAb(p, e.monat, ausgangVon(e)) : null;
export interface Nachwirkung { wert: number; bis: number }
function wirkungAb(p: Partie, m: number, wie: Kriegsausgang): Nachwirkung {
  const { wahl } = p.staaten[SPIELER].politik, laengstens = m + HEIMAT.monate; return { wert: HEIMAT.danach[wie], bis: wahl > m ? Math.min(wahl, laengstens) : laengstens };
}
/** Was ein Vertrag nach sich zöge, der heute unterschrieben wird */
export const folgen = (p: Partie, wie: Friede['art'] | 'niederlage'): { zoll: Kriegsende['zoll']; wirkung: Nachwirkung } => ({ zoll: wie === 'waffenstillstand' ? null : zollAb(monat(p), wie), wirkung: wirkungAb(p, monat(p), wie) });
/** Was der Streit, der Krieg und sein Ende in einem Bezirk an der Stimmung ändern */
export function kriegsgruende(p: Partie, bezirk: string): { thema: 'krieg' | 'nachkrieg'; text: string; wert: number }[] {
  const e = p.krieg?.ende, l: ReturnType<typeof kriegsgruende> = [];
  if (feldzugVon(p)) l.push({ thema: 'krieg', text: G.krieg, wert: HEIMAT.krieg + (bezirk === HEIMAT.bezirk ? HEIMAT.front : 0) });
  if (e && wirktNoch(p, e)) { const wie = ausgangVon(e); l.push({ thema: 'nachkrieg', text: G[wie], wert: HEIMAT.danach[wie] }); }
  return l.filter(x => x.wert);
}
/** Liegt dieses Feld, wo gekämpft wird oder wo er steht? Dort arbeitet niemand. */
export function kampfgebiet(p: Partie): (feld: number) => boolean {
  const f = feldzugVon(p); if (!f) return () => false;
  const orte = KARTEN[f.karte].orte.filter((o, i) => o.heimat === 0 && f.halter[i] === 1 || f.kaempfe.some(k => k.ort === i));
  return feld => orte.some(o => nahe(o, feld));
}
/** Im Umkreis dieses Orts */
export const nahe = (o: { x: number; y: number }, feld: number): boolean => Math.max(Math.abs(spalte(feld) - o.x), Math.abs(zeile(feld) - o.y)) <= HEIMAT.umkreis;

/* ---------- Der Feldzug ---------- */

/** Der erste Schuss. Von da an rechnet `kriegSchritt` mit, und auf dem Tisch liegt der Kriegsrat. */
export function beginneKrieg(p: Partie, b: Beginn = {}, startwert = (p.startwert + p.takt) | 0): Feldzug {
  const k = p.krieg ??= { kasse: 1 }, f = k.feldzug = neuerFeldzug(startwert, { monat: monat(p) % 12, ...b });
  delete k.ende; delete k.vorlauf; k.bezahlt = 0; k.kasse = 1; return f;
}
/** Gilt ab der nächsten Zahlung, sonst käme für wenig Geld viel an. Alles für die Front kostet einmal Kriegswillen, wie beim Verwalter. */
function stelleKasse(k: Krieg, stufe: Krieg['kasse']): void {
  k.kasse = stufe; const f = k.feldzug!;
  if (stufe === 2 && !f.buch.rueckwille[0].ruestung) bewegeWille(f, 0, 'ruestung', -WILLE.ruestung);
}
/** Tut etwas im Feldzug und trägt nach, was die Partie davon wissen muss: die Kriegskasse und das Ende. */
function mitFolgen<T>(p: Partie, f: Feldzug, tu: () => T): T {
  const k = p.krieg!, ab = f.fragen.length, was = tu(), { verlust, zivil } = f.buch;
  if (f.fragen.slice(ab).some(x => x.seite === 0 && x.wahl === 'alles')) stelleKasse(k, 2);
  if (f.frieden && !k.ende) {
    const m = monat(p), tot = verlust.map(n => Math.round(gefallene(n))) as [number, number];
    k.ende = { friede: f.frieden, monat: m, dauer: Math.max(1, Math.round(f.takt / ZEIT.schritte)), gefallen: tot, zivil: Math.round(zivil * 1000), kosten: Math.round(k.bezahlt ?? 0), zoll: f.frieden.sieger < 0 ? null : zollAb(m, f.frieden.sieger ? 'niederlage' : f.frieden.art === 'sieg' ? 'sieg' : 'teilerfolg'), heimkehrer: [{ monat: m + HEIMAT.verwundete, leute: Math.round(tot[0] / MENSCHEN.gefallen - tot[0]) }], gelesen: false };
    const alt = k.stein; k.stein = { seit: alt?.seit ?? m, gefallen: [tot[0] + (alt?.gefallen[0] ?? 0), tot[1] + (alt?.gefallen[1] ?? 0)], zivil: k.ende.zivil + (alt?.zivil ?? 0) };
  }
  return was;
}
export function fuehreKrieg(p: Partie, b: Kriegsbefehl): Ergebnis {
  const k = p.krieg, f = k?.feldzug;
  switch (b.art) {
    case 'gelesen': if (!k?.ende) return nein('Es gibt nichts zu lesen.'); k.ende.gelesen = true; return JA;
    case 'kurs': case 'mobil': case 'ultimatum': return nein(STREITNEIN.vorbei);
  }
  if (!k || !f) return nein('Es ist kein Krieg.');
  if (b.art !== 'kasse') return mitFolgen(p, f, () => weise(f, b));
  if (f.frieden) return nein('Der Krieg ist vorbei.');
  if (![0, 1, 2].includes(b.stufe)) return nein('Diese Stufe gibt es nicht.');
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
    return [0, 1, 2].includes(k.kasse) && (v === undefined || war(v.seit) && [v.groll, v.divisionen].every(zahl) && (v.geredet === undefined || war(v.geredet)) && zahl(v.seine) && v.seine > 0 && (v.reserve === 0 || v.reserve === 2) && ['fordern', 'reden', 'zahlen'].includes(v.kurs) && ['ruhe', 'spannung', 'mobil', 'ultimatum'].includes(v.stufe) && (v.frage === undefined || STREITFRAGEN.includes(v.frage)))
      && (f === undefined || feldzugHeil(f)) && (e === undefined || war(e.monat) && [e.dauer, e.zivil, e.kosten, ...e.gefallen].every(zahl) && e.gefallen.length === 2 && typeof e.gelesen === 'boolean' && (!e.zoll || zahl(e.zoll.geld) && zahl(e.zoll.bis)) && e.heimkehrer.every(h => zahl(h.monat) && zahl(h.leute)) && (e.ohne === undefined ? Array.isArray(e.friede!.ziele) && Object.hasOwn(HEIMAT.danach, e.friede!.art) : e.friede === null && OHNE.includes(e.ohne)))
      && (k.bezahlt === undefined || zahl(k.bezahlt)) && (k.stein === undefined || [k.stein.seit, k.stein.zivil, ...k.stein.gefallen].every(zahl) && k.stein.gefallen.length === 2)
      /* Ein Vertrag gehört zu genau dem Feldzug, der mit ihm zu Ende ging. */
      && (!f || !!f.frieden === !!e);
  } catch { return false; }
}
