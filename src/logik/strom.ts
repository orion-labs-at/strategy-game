import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { AMPEL, HILFT, STROMAUSFALL } from '../werte/lage';
import { STROM, STUFEN } from '../werte/regionen';
import { fuelle, imBezirk } from '../werte/themen';
import { arbeitsweg, bezirkslage, bezirkVon, hausstufe, kernwohnung, wegtempo } from './bezirke';
import { anzahl, eintraege, gebaeudeVon, monat } from './kennzahlen';
import { streiktempo } from './stimmung';
import type { Gebaeude, Partie } from './typen';
import type { Zustand } from './versorgung';
import { sekundenProMonat } from './zeit';

export interface Stromlage { erzeugt: number; bedarf: number; /** 0 bis 1 */ deckung: number }

const KRAFTWERKE = Object.keys(STROM.erzeugung) as GebaeudeTyp[], VERBRAUCHER = Object.keys(STROM.verbrauch) as GebaeudeTyp[];

/** Ein Kraftwerk auf der Karte liefert, solange es brennt oder Brennstoff bereitliegt. */
const laeuft = (g: Gebaeude): boolean => g.imGang || eintraege(gebaeudeWerte(g.typ).betrieb?.eingang ?? {}).every(([w, n]) => (g.eingang[w] ?? 0) >= n);

export interface Kraftwerk { g: Gebaeude; voll: number; liefert: number; /** Es fehlt Brennstoff */ kalt: boolean }
/** Was jedes Kraftwerk auf der Karte liefert. Wie überall zählen Personal, Arbeitsweg und Streik im Bezirk. Hunger und Gesetze bremsen den Verbrauch genauso und fallen deshalb weg. */
export function kraftwerke(p: Partie, staat: number, alle = gebaeudeVon(p, staat)): Kraftwerk[] {
  const werke = alle.filter(g => !g.bau && STROM.erzeugung[g.typ]), s = p.staaten[staat], lagen = werke.length ? bezirkslage(p, staat) : [], m = monat(p);
  return werke.map(g => {
    const voll = STROM.erzeugung[g.typ]!, b = bezirkVon(p, g.feld), kalt = !laeuft(g);
    return { g, voll, kalt, liefert: kalt ? 0 : voll * lagen[b].besetzung * wegtempo(arbeitsweg(p, g)) * streiktempo(s.bezirke[b], m, 'andere') };
  });
}

/** Alle Regionen eines Staates hängen an einem Netz. Fehlt Strom, trifft es alle Werke gleich. */
export function strom(p: Partie, staat: number): Stromlage {
  const s = p.staaten[staat];
  let erzeugt = STROM.sitz, bedarf = 0;
  if (s.kern) {
    for (const t of KRAFTWERKE) erzeugt += s.kern.haeuser[t] * STROM.erzeugung[t]! * (gebaeudeWerte(t).betrieb ? s.brennstoff : 1);
    for (const t of VERBRAUCHER) bedarf += s.kern.haeuser[t] * STROM.verbrauch[t]!;
    bedarf += s.kern.haeuser.wohnhaus * kernwohnung(s.kern, 'strom');
  } else {
    const alle = gebaeudeVon(p, staat);
    for (const g of alle) if (!g.bau) bedarf += STROM.verbrauch[g.typ] ?? (g.typ === 'wohnhaus' ? hausstufe(g).strom : 0);
    for (const k of kraftwerke(p, staat, alle)) erzeugt += k.liefert;
  }
  for (const r of p.regionen) {
    if (r.staat !== staat) continue;
    bedarf += STUFEN[r.stufe - 1].strom;
    for (const k of r.kraftwerke) erzeugt += STROM.region[k] * (k === 'oel' ? s.brennstoff : 1);
  }
  return { erzeugt, bedarf, deckung: bedarf > erzeugt ? erzeugt / bedarf : 1 };
}

/** Reicht der Strom? Dieselbe Einstufung für Ampel, Kopfleiste und Beraterin */
export function stromzustand({ erzeugt, bedarf, deckung }: Stromlage): Zustand {
  if (deckung < 1) return deckung < AMPEL.strom.schlecht ? 'schlecht' : 'achtung';
  return bedarf > 0 && erzeugt / bedarf - 1 < AMPEL.strom.achtung ? 'achtung' : 'gut';
}

export type Stromgrund = 'brennstoff' | 'personal' | 'imBau' | 'strom';
/** Was bei rotem Strom am meisten fehlt und was dagegen hilft. null, solange er reicht oder nur knapp ist */
export function stromsorge(p: Partie, staat: number): { art: Stromgrund; text: string; hilft: string; /** Wo dem Kraftwerk die Leute fehlen */ bezirk?: number } | null {
  const lage = strom(p, staat), werke = kraftwerke(p, staat), aus = (kalt: boolean): number => werke.reduce((n, k) => n + (k.kalt === kalt ? k.voll - k.liefert : 0), 0);
  if (stromzustand(lage) !== 'schlecht') return null;
  const kalt = aus(true), leer = aus(false), halb = (lage.bedarf - lage.erzeugt) / 2;
  const art = kalt >= Math.max(leer, halb) ? 'brennstoff' : leer >= halb ? 'personal' : gebaeudeVon(p, staat).some(g => g.bau && STROM.erzeugung[g.typ]) ? 'imBau' : 'strom';
  if (art !== 'personal') return { art, text: STROMAUSFALL, hilft: HILFT[art] };
  const [ort] = werke.filter(k => !k.kalt).sort((x, y) => y.voll - y.liefert - (x.voll - x.liefert)), bezirk = bezirkVon(p, ort.g.feld);
  return { art, text: STROMAUSFALL, hilft: fuelle(HILFT.personal, { wo: p.umfang === 'land' ? imBezirk(p.staaten[staat].bezirke[bezirk].name) : '' }).replace('  ', ' '), bezirk };
}

export const kohlekraftwerke = (p: Partie, staat: number): number => p.regionen.reduce((n, r) => n + (r.staat === staat && r.kraftwerke.includes('kohle') ? 1 : 0), anzahl(p, staat, 'kraftwerk'));

/** Kohle und Öl für die Kraftwerke, die nicht auf der Karte stehen. Fehlt der Brennstoff, liefern sie entsprechend weniger. */
export function heizeKraftwerke(p: Partie, staat: number): void {
  const s = p.staaten[staat], { dauer, eingang } = gebaeudeWerte('kraftwerk').betrieb!;
  const bedarf = {
    kohle: s.kern ? anzahl(p, staat, 'kraftwerk') * eingang!.kohle! * sekundenProMonat(p) / dauer : 0,
    oel: p.regionen.reduce((n, r) => n + (r.staat === staat && r.kraftwerke.includes('oel') ? STROM.oelJeMonat : 0), 0),
  };
  let soll = 0, ist = 0;
  for (const [w, n] of eintraege(bedarf)) {
    const da = Math.min(n, s.vorrat[w]);
    s.vorrat[w] -= da;
    s.buch.ab[w] += da;
    soll += n; ist += da;
  }
  s.brennstoff = soll ? ist / soll : 1;
}
