import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { STROM, STUFEN } from '../werte/regionen';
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
  } else for (const g of gebaeudeVon(p, staat)) {
    if (g.bau) continue;
    bedarf += STROM.verbrauch[g.typ] ?? 0;
    if (STROM.erzeugung[g.typ] && laeuft(g)) erzeugt += STROM.erzeugung[g.typ]!;
  }
  for (const r of p.regionen) {
    if (r.staat !== staat) continue;
    bedarf += STUFEN[r.stufe - 1].strom;
    for (const k of r.kraftwerke) erzeugt += STROM.region[k] * (k === 'oel' ? s.brennstoff : 1);
  }
  return { erzeugt, bedarf, deckung: bedarf > erzeugt ? erzeugt / bedarf : 1 };
}

export const kohlekraftwerke = (p: Partie, staat: number): number => p.regionen.reduce((n, r) => n + (r.staat === staat && r.kraftwerke.includes('kohle') ? 1 : 0), 0);

/** Öl für die Kraftwerke, die nicht auf der Karte stehen. Fehlt es, liefern sie entsprechend weniger. */
export function heizeKraftwerke(p: Partie, staat: number): void {
  const s = p.staaten[staat], imKern = s.kern ? anzahl(p, staat, 'kraftwerk') * 12 / gebaeudeWerte('kraftwerk').betrieb!.dauer : 0;
  const bedarf = imKern + p.regionen.reduce((n, r) => n + (r.staat === staat && r.kraftwerke.includes('oel') ? STROM.oelJeMonat : 0), 0);
  if (!bedarf) { s.brennstoff = 1; return; }
  const da = Math.min(bedarf, s.vorrat.oel);
  s.vorrat.oel -= da;
  s.buch.ab.oel += da;
  s.brennstoff = da / bedarf;
}
