import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { STROM, STUFEN } from '../werte/regionen';
import { SEKUNDEN_PRO_MONAT } from '../werte/zeit';
import { hausstufe, kernwohnung } from './bezirke';
import { anzahl, eintraege, gebaeudeVon } from './kennzahlen';
import type { Gebaeude, Partie } from './typen';

export interface Stromlage { erzeugt: number; bedarf: number; /** 0 bis 1 */ deckung: number }

const KRAFTWERKE = Object.keys(STROM.erzeugung) as GebaeudeTyp[], VERBRAUCHER = Object.keys(STROM.verbrauch) as GebaeudeTyp[];

/** Ein Kraftwerk auf der Karte liefert, solange es brennt oder Brennstoff bereitliegt. */
const laeuft = (g: Gebaeude): boolean => g.imGang || eintraege(gebaeudeWerte(g.typ).betrieb?.eingang ?? {}).every(([w, n]) => (g.eingang[w] ?? 0) >= n);

/** Alle Regionen eines Staates hängen an einem Netz. Fehlt Strom, trifft es alle Werke gleich. */
export function strom(p: Partie, staat: number): Stromlage {
  const s = p.staaten[staat];
  let erzeugt = STROM.sitz, bedarf = 0;
  if (s.kern) {
    for (const t of KRAFTWERKE) erzeugt += s.kern.haeuser[t] * STROM.erzeugung[t]! * (gebaeudeWerte(t).betrieb ? s.brennstoff : 1);
    for (const t of VERBRAUCHER) bedarf += s.kern.haeuser[t] * STROM.verbrauch[t]!;
    bedarf += s.kern.haeuser.wohnhaus * kernwohnung(s.kern, 'strom');
  } else for (const g of gebaeudeVon(p, staat)) {
    if (g.bau) continue;
    bedarf += STROM.verbrauch[g.typ] ?? (g.typ === 'wohnhaus' ? hausstufe(g).strom : 0);
    if (STROM.erzeugung[g.typ] && laeuft(g)) erzeugt += STROM.erzeugung[g.typ]!;
  }
  for (const r of p.regionen) {
    if (r.staat !== staat) continue;
    bedarf += STUFEN[r.stufe - 1].strom;
    for (const k of r.kraftwerke) erzeugt += STROM.region[k] * (k === 'oel' ? s.brennstoff : 1);
  }
  return { erzeugt, bedarf, deckung: bedarf > erzeugt ? erzeugt / bedarf : 1 };
}

export const kohlekraftwerke = (p: Partie, staat: number): number => p.regionen.reduce((n, r) => n + (r.staat === staat && r.kraftwerke.includes('kohle') ? 1 : 0), anzahl(p, staat, 'kraftwerk'));

/** Kohle und Öl für die Kraftwerke, die nicht auf der Karte stehen. Fehlt der Brennstoff, liefern sie entsprechend weniger. */
export function heizeKraftwerke(p: Partie, staat: number): void {
  const s = p.staaten[staat], { dauer, eingang } = gebaeudeWerte('kraftwerk').betrieb!;
  const bedarf = {
    kohle: s.kern ? anzahl(p, staat, 'kraftwerk') * eingang!.kohle! * SEKUNDEN_PRO_MONAT / dauer : 0,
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
