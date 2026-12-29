import { BETRIEB, TRAEGER, VOLK } from '../werte/wirtschaft';
import { GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { STROM } from '../werte/regionen';
import { STAERKEREGEL, type Staerke } from '../werte/welt';
import { SEKUNDEN_PRO_MONAT, SCHRITT_SEKUNDEN, STARTJAHR } from '../werte/zeit';
import { WAREN, type Mengen, type Ware } from '../werte/waren';
import { politikTempo, wirkung } from './politik';
import { strom } from './strom';
import type { Gebaeude, Partie, Staat } from './typen';

/* Reine Abfragen: Nichts hier verändert den Spielstand. */

export const SCHRITTE_PRO_MONAT = SEKUNDEN_PRO_MONAT / SCHRITT_SEKUNDEN;
export const monat = (p: Partie): number => Math.floor(p.takt / SCHRITTE_PRO_MONAT);
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const datum = (m: number): string => `${MONATE[m % 12]} ${STARTJAHR + Math.floor(m / 12)}`;

export const eintraege = (m: Mengen): [Ware, number][] => Object.entries(m) as [Ware, number][];
export const gebaeudeVon = (p: Partie, staat: number): Gebaeude[] => Object.values(p.gebaeude).filter(g => g.staat === staat);

const TYPEN = Object.keys(GEBAEUDE) as GebaeudeTyp[];
/** Fertige Gebäude eines Typs, gezählt auf der Karte oder im Kern eines Bots */
export function anzahl(p: Partie, staat: number, typ: GebaeudeTyp): number {
  const { kern } = p.staaten[staat];
  return kern ? kern.haeuser[typ] : gebaeudeVon(p, staat).reduce((n, g) => n + (g.typ === typ && !g.bau ? 1 : 0), 0);
}
/** Alle Gebäude, Baustellen mitgezählt */
export function hauszahl(p: Partie, staat: number): number {
  const { kern } = p.staaten[staat];
  return kern ? TYPEN.reduce((n, t) => n + kern.haeuser[t], kern.bau.length) : gebaeudeVon(p, staat).length;
}
function summe(p: Partie, staat: number, f: (typ: GebaeudeTyp) => number): number {
  const { kern } = p.staaten[staat];
  return kern ? TYPEN.reduce((n, t) => n + kern.haeuser[t] * f(t), 0) : gebaeudeVon(p, staat).reduce((n, g) => n + (g.bau ? 0 : f(g.typ)), 0);
}
export const wohnraum = (p: Partie, staat: number): number => summe(p, staat, t => gebaeudeWerte(t).wohnraum ?? 0);
export const stellen = (p: Partie, staat: number): number => summe(p, staat, t => gebaeudeWerte(t).arbeiter);
export const arbeitskraefte = (p: Partie, staat: number): number => 
  Math.floor(p.staaten[staat].einwohner * VOLK.arbeitsfaehig * (1 - wirkung(p, p.staaten[staat], st => st.dienst)));

/** Anteil der besetzten Stellen, 0 bis 1 */
export function besetzung(p: Partie, staat: number): number {
  const n = stellen(p, staat);
  return n ? Math.min(1, arbeitskraefte(p, staat) / n) : 1;
}

/** Arbeitstempo aller Betriebe eines Staates: Personal mal Ernährungslage */
export const arbeitstempo = (p: Partie, staat: number): number =>
  besetzung(p, staat) * (1 - VOLK.hungerBremse * p.staaten[staat].hunger);

/** Für Gesetze, die nur Höfe oder nur die Industrie treffen */
export const betriebsart = (typ: Gebaeude['typ']): 'hof' | 'industrie' | 'andere' =>
  typ === 'bauernhof' ? 'hof' : typ === 'stahlwerk' || typ === 'fabrik' ? 'industrie' : 'andere';

/** Faktor aus den Stärken eines Staates. Stufe 2 ist der Durchschnitt. */
export const staerke = (s: Staat, was: Staerke): number => 1 + (s.profil.staerken[was] - STAERKEREGEL.mittel) * STAERKEREGEL.jeStufe;
export const staerkeFuer = (ware: Ware): Staerke => ware === 'nahrung' ? 'landwirtschaft' : ware === 'stahl' || ware === 'gueter' ? 'industrie' : 'rohstoffe';

/** Arbeitstempo je Gebäudetyp: Personal, Hunger, Gesetze, Streik, Stärken, Strom und befristete Folgen von Ereignissen */
export function tempoVon(p: Partie, staat: number): (typ: GebaeudeTyp) => number {
  const s = p.staaten[staat], m = monat(p), sonder = s.sonder.reduce((n, x) => n + (x.bis > m ? x.mehr : 0), 1);
  const grund = arbeitstempo(p, staat) * Math.max(0.2, sonder), { deckung } = strom(p, staat);
  const je = { hof: politikTempo(p, s, 'hof'), industrie: politikTempo(p, s, 'industrie'), andere: politikTempo(p, s, 'andere') };
  return typ => {
    const ausgang = gebaeudeWerte(typ).betrieb?.ausgang, ware = ausgang && (Object.keys(ausgang)[0] as Ware | undefined);
    return grund * je[betriebsart(typ)] * (ware ? staerke(s, staerkeFuer(ware)) : 1) * (STROM.verbrauch[typ] ? deckung : 1);
  };
}

/** Tatsächliches Tempo eines Betriebs samt Standort */
export const betriebstempo = (p: Partie, g: Gebaeude): number => tempoVon(p, g.staat)(g.typ) * g.ertrag;

/** Sekunden, die der Träger eines Betriebs für Hin- und Rückweg braucht */
export const rundweg = (g: Pick<Gebaeude, 'pfad'>): number => (2 * Math.max(0, g.pfad.length - 1)) / TRAEGER.tempo;

export const passtInAusgang = (g: Gebaeude): boolean => {
  const b = gebaeudeWerte(g.typ).betrieb;
  return !b || eintraege(b.ausgang).every(([w, n]) => (g.ausgang[w] ?? 0) + n <= n * BETRIEB.ausgangGaenge);
};

export const fehlendeRohstoffe = (g: Gebaeude): Ware[] => {
  const b = gebaeudeWerte(g.typ).betrieb;
  return b?.eingang ? eintraege(b.eingang).filter(([w, n]) => (g.eingang[w] ?? 0) < n).map(([w]) => w) : [];
};

export const warenText = (waren: Ware[]): string => waren.map(w => WAREN[w].name).join(' und ');
export const ladungText = (last: { ware: Ware; menge: number }[]): string =>
  last.map(l => `${l.menge} ${WAREN[l.ware].name}`).join(' und ');

export interface Lage {
  text: string;
  art: 'gut' | 'warten' | 'problem';
}

/** Sagt in einem Satz, was ein Gebäude gerade tut oder woran es hängt. */
export function lage(p: Partie, g: Gebaeude): Lage {
  const werte = gebaeudeWerte(g.typ);
  if (g.bau) {
    const anteil = g.bau.zeit / werte.bauzeit, material = g.bau.geliefert / g.bau.gesamt;
    return anteil >= material
      ? { text: 'Wartet auf Baumaterial', art: 'warten' }
      : { text: `Im Bau: ${Math.floor(anteil * 100)} %`, art: 'gut' };
  }
  if (!werte.betrieb) return { text: 'In Betrieb', art: 'gut' };
  if (arbeitstempo(p, g.staat) <= 0) return { text: 'Steht still: Es fehlen Arbeitskräfte', art: 'problem' };
  if (!g.imGang) {
    if (!passtInAusgang(g)) return { text: 'Steht still: Der Träger kommt nicht hinterher', art: 'problem' };
    const fehlt = fehlendeRohstoffe(g);
    if (fehlt.length) {
      const leer = fehlt.filter(w => p.staaten[g.staat].vorrat[w] < 1);
      return leer.length
        ? { text: `Steht still: Es fehlt ${warenText(leer)}`, art: 'problem' }
        : { text: `Wartet auf ${warenText(fehlt)}, Träger ist unterwegs`, art: 'warten' };
    }
  }
  return { text: 'Arbeitet', art: 'gut' };
}
