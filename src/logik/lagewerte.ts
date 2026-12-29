import { ORTSWECHSEL, type Lagewert, type Ortswahl } from '../werte/ereignisse';
import { GRUNDPREIS } from '../werte/handel';
import { LAGESKALA as L } from '../werte/lage';
import { STEUERREGEL, steuerwerte, type Steuer } from '../werte/steuern';
import { VOLK } from '../werte/wirtschaft';
import { bezirkslage, bezirkVon } from './bezirke';
import { klemme } from './felder';
import { anzahl, arbeitskraefte, betriebsart, gebaeudeVon, monat, stellen } from './kennzahlen';
import { strom } from './strom';
import type { Partie, Staat } from './typen';
import { winterluecke } from './versorgung';
import { monatsfaktor } from './zeit';
import { wuerfel } from './zufall';

/* Messwerte der Lage von 0 bis 1. Aus ihnen reifen Ereignisse, Leserbriefe und Vorschläge für Versprechen. Alles reine Abfragen. */

export interface Jahreswetter { sommer: 'trocken' | 'nass' | 'schoen'; strengerWinter: boolean }
/** Das Wetter eines Jahres steht mit dem Startwert fest. `jahr` 0 ist 1950, der Winter zählt zum Jahr, in dem er endet. */
export function jahreswetter(p: Partie, jahr: number): Jahreswetter {
  const w = wuerfel(p.startwert, jahr, 1);
  return { sommer: w < L.wetter.trocken ? 'trocken' : w > L.wetter.nass ? 'nass' : 'schoen', strengerWinter: wuerfel(p.startwert, jahr, 2) < L.wetter.frost };
}

const teil = (n: number): number => klemme(n, 0, 1);
const zwischen = (n: number, { von, bis }: { von: number; bis: number }): number => teil((n - von) / (bis - von));

/** Wie verärgert eine Gruppe oder das Land bei dieser Zustimmung ist, von 0 bis 1 */
export const aerger = (zustimmung: number): number => zwischen(zustimmung, L.aerger);

export function lagewerte(p: Partie, s: Staat): Record<Lagewert, number> {
  const m = monat(p), kal = m % 12, q = s.politik, zahl = (typ: Parameters<typeof anzahl>[2]) => anzahl(p, s.nr, typ), mal = monatsfaktor(p);
  const werke = zahl('stahlwerk') + zahl('fabrik'), hoefe = zahl('bauernhof') + zahl('viehhof'), zechen = zahl('zeche'), kraefte = arbeitskraefte(p, s.nr);
  const suchende = s.bezirke.reduce((n, b) => n + b.suchende, 0), essen = s.einwohner * VOLK.nahrung * mal, heizen = s.einwohner * VOLK.kohle * mal, { deckung } = strom(p, s.nr);
  const steuer = (x: Steuer) => teil((s.steuern[x] - steuerwerte(x).ueblich) / (STEUERREGEL.schritt * L.steuerschritte));
  const wetter = (vor: number) => jahreswetter(p, Math.floor((m + vor) / 12));
  return {
    zechen: teil(zechen / L.zechen), gruben: teil((zechen + zahl('erzmine')) / L.gruben), werke: teil(werke / L.werke), schlote: q.gesetze.auflagen ? 0 : teil((werke + zahl('kraftwerk')) / L.schlote), hoefe: teil(hoefe / L.hoefe), wenigHoefe: teil(1 - hoefe / Math.max(1, s.einwohner / L.einwohnerJeHof)),
    wohnungsnot: teil(suchende / Math.max(1, s.einwohner + suchende) / L.wohnungsnot), truemmer: teil(zahl('ruine') / L.truemmer), arbeitslos: kraefte ? zwischen(1 - Math.min(kraefte, stellen(p, s.nr)) / kraefte, L.arbeitslos) : 0,
    nahrungKnapp: teil(Math.max(s.hunger * 2, 1 - s.vorrat.nahrung / Math.max(1, essen * L.nahrungMonate))), brotTeuer: teil((p.markt.nahrung.preis / GRUNDPREIS.nahrung - 1) / L.brotpreis + (s.steuern.verbrauch - steuerwerte('verbrauch').ueblich) / L.verbrauchsteuer),
    kohleKnapp: teil(Math.max(s.kaelte * 2, p.umfang === 'land' ? winterluecke(p, s.nr) / Math.max(1, heizen * L.winterMonate) : 1 - s.vorrat.kohle / Math.max(1, heizen * L.kohleMonate))), ladenLeer: teil(1 - q.gueter), stromKnapp: teil((1 - deckung) / L.strom),
    kasseVoll: zwischen(s.geld, L.kasseVoll), kasseLeer: teil(1 - s.geld / L.kasseLeer), lohnsteuer: steuer('lohn'), gewinnsteuer: steuer('gewinn'),
    aergerArbeiter: aerger(q.stimmung.arbeiter), aergerBauern: aerger(q.stimmung.bauern), aergerUnternehmer: aerger(q.stimmung.unternehmer), aerger: zwischen(q.zustimmung, L.aergerImLand), zuversicht: zwischen(q.zustimmung, L.zuversicht),
    ohneMitsprache: q.gesetze.mitbestimmung ? 0 : 1, trocken: kal >= 3 && kal <= 8 && wetter(0).sommer === 'trocken' ? 1 : 0, nass: (kal >= 10 || kal <= 6) && wetter(2).sommer === 'nass' ? 1 : 0, frost: (kal >= 7 || kal <= 1) && wetter(6).strengerWinter ? 1 : 0,
    handel: teil(Math.abs(s.vormonat.handel) / L.handel), gross: teil(s.einwohner / L.einwohner), aufbau: teil(s.bezirke.reduce((n, b) => n + b.aufbau, 0) / s.bezirke.length / L.aufbau),
  };
}

/** Nummer des Bezirks, auf den etwas am meisten zutrifft. Bei Gleichstand entscheidet `wurf`. */
export function ortsbezirk(p: Partie, s: Staat, wo: Ortswahl, wurf: number): number {
  if (s.bezirke.length < 2) return 0;
  if (typeof wo === 'number') return Math.min(wo, s.bezirke.length - 1);
  const zaehle = (passt: (typ: Parameters<typeof betriebsart>[0]) => boolean): number[] => {
    const n = s.bezirke.map(() => 0);
    for (const g of gebaeudeVon(p, s.nr)) if (!g.bau && passt(g.typ)) n[bezirkVon(p, g.feld)]++;
    return n;
  };
  const werte = wo === 'not' ? s.bezirke.map(b => b.suchende / Math.max(1, b.einwohner)) : wo === 'platz' ? bezirkslage(p, s.nr).map((l, i) => (l.wohnraum - s.bezirke[i].einwohner - s.bezirke[i].suchende) / Math.max(1, l.wohnraum))
    : wo === 'unmut' ? s.bezirke.map(b => 100 - b.zustimmung) : wo === 'truemmer' ? zaehle(t => t === 'ruine') : wo === 'werke' ? zaehle(t => t === 'fabrik' || t === 'stahlwerk') : zaehle(t => betriebsart(t) === 'hof');
  // Wer schon Geschichten hatte, tritt zurück. So erlebt jeder Bezirk etwas.
  const schon = (i: number): number => p.chronik.filter(x => x.art === 'entscheidung' && x.bezirk === i).length;
  werte.forEach((n, i) => { werte[i] = n > 0 ? n * ORTSWECHSEL ** schon(i) : n; });
  const best = Math.max(...werte), gleich = werte.flatMap((n, i) => n >= best - 1e-9 ? [i] : []);
  return gleich[Math.floor(wurf * gleich.length)];
}
