import { BETRIEB, TRAEGER, VOLK } from '../werte/wirtschaft';
import { gebaeudeWerte } from '../werte/gebaeude';
import { SEKUNDEN_PRO_MONAT, SCHRITT_SEKUNDEN, STARTJAHR } from '../werte/zeit';
import { WAREN, type Mengen, type Ware } from '../werte/waren';
import { politikTempo, wirkung } from './politik';
import type { Gebaeude, Partie } from './typen';

/* Reine Abfragen: Nichts hier verändert den Spielstand. */

export const SCHRITTE_PRO_MONAT = SEKUNDEN_PRO_MONAT / SCHRITT_SEKUNDEN;
export const monat = (p: Partie): number => Math.floor(p.takt / SCHRITTE_PRO_MONAT);
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const datum = (m: number): string => `${MONATE[m % 12]} ${STARTJAHR + Math.floor(m / 12)}`;

export const eintraege = (m: Mengen): [Ware, number][] => Object.entries(m) as [Ware, number][];
export const gebaeudeVon = (p: Partie, staat: number): Gebaeude[] => Object.values(p.gebaeude).filter(g => g.staat === staat);

const summe = (p: Partie, staat: number, f: (g: Gebaeude) => number): number =>
  gebaeudeVon(p, staat).reduce((n, g) => n + (g.bau ? 0 : f(g)), 0);
export const wohnraum = (p: Partie, staat: number): number => summe(p, staat, g => gebaeudeWerte(g.typ).wohnraum ?? 0);
export const stellen = (p: Partie, staat: number): number => summe(p, staat, g => gebaeudeWerte(g.typ).arbeiter);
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

/** Tatsächliches Tempo eines Betriebs mit Personal, Gesetzen, Streik und Standort */
export const betriebstempo = (p: Partie, g: Gebaeude): number =>
  arbeitstempo(p, g.staat) * politikTempo(p, p.staaten[g.staat], betriebsart(g.typ)) * g.ertrag;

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
