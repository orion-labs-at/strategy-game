import { GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { KERN, STROM } from '../werte/regionen';
import { GRUNDPREIS } from '../werte/handel';
import { WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { VOLK } from '../werte/wirtschaft';
import { SEKUNDEN_PRO_MONAT } from '../werte/zeit';
import { eintraege, gebaeudeVon, rundweg, tempoVon } from './kennzahlen';
import { leereMengen, regionenVon, regionErtrag } from './regionen';
import { strom } from './strom';
import type { Partie } from './typen';

const TYPEN = Object.keys(GEBAEUDE) as GebaeudeTyp[];

/** Wie viele durchschnittliche Betriebe eines Typs ein Staat hat, auf Wunsch mit allen Baustellen */
function leistung(p: Partie, staat: number, typ: GebaeudeTyp, mitBau: boolean): number {
  const { kern } = p.staaten[staat], dauer = gebaeudeWerte(typ).betrieb?.dauer ?? 1;
  if (kern) return (kern.haeuser[typ] + (mitBau ? kern.bau.filter(b => b.typ === typ).length : 0)) * (KERN.ertrag[typ] ?? 1);
  return gebaeudeVon(p, staat).reduce((n, g) => n + (g.typ !== typ || (g.bau && !mitBau) ? 0 : Math.min(g.ertrag, dauer / Math.max(1, rundweg(g)))), 0);
}

export interface Bilanz { zu: Record<Ware, number>; ab: Record<Ware, number> }

/** Was ein Staat im Monat erzeugt und verbraucht, wenn alles läuft wie geplant. Handel ist nicht eingerechnet. */
export function bilanz(p: Partie, staat: number, mitBau = false): Bilanz {
  const s = p.staaten[staat], zu = leereMengen(), ab = leereMengen(), tempo = tempoVon(p, staat), { deckung } = strom(p, staat);
  const addiere = (ziel: Record<Ware, number>, m: Mengen, n: number) => { for (const [w, je] of eintraege(m)) ziel[w] += je * n; };
  for (const typ of TYPEN) {
    const b = gebaeudeWerte(typ).betrieb;
    if (!b) continue;
    const gaenge = leistung(p, staat, typ, mitBau) * (typ === 'kraftwerk' ? 1 : tempo(typ)) * SEKUNDEN_PRO_MONAT / b.dauer;
    if (gaenge) { addiere(zu, b.ausgang, gaenge); addiere(ab, b.eingang ?? {}, gaenge); }
  }
  for (const i of regionenVon(p, staat)) {
    const e = regionErtrag(p, i, deckung), r = p.regionen[i];
    addiere(zu, e.zu, 1); addiere(ab, e.ab, 1);
    if (r.kraftwerke.includes('oel') || (mitBau && r.bau?.was === 'oel')) ab.oel += STROM.oelJeMonat;
  }
  ab.nahrung += s.einwohner * VOLK.nahrung;
  ab.gueter += s.einwohner * VOLK.gueter;
  return { zu, ab };
}

/** Wert aller Waren eines Monats zu üblichen Preisen */
export const warenwert = (m: Record<Ware, number>): number => WARENLISTE.reduce((n, w) => n + m[w] * GRUNDPREIS[w], 0);
