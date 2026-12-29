import { HAUSHALT, NOTHILFE, VOLK } from '../werte/wirtschaft';
import { WARENLISTE, type Ware } from '../werte/waren';
import { klemme } from './felder';
import { arbeitskraefte, hauszahl, stellen, wohnraum } from './kennzahlen';
import { melde } from './meldungen';
import { wirkung } from './politik';
import type { Buch, Partie, Staat } from './typen';

export const leer = (): Record<Ware, number> => Object.fromEntries(WARENLISTE.map(w => [w, 0])) as Record<Ware, number>;
export const neuesBuch = (): Buch => ({ zu: leer(), ab: leer(), steuern: 0, verkauf: 0, unterhalt: 0, regionen: 0, handel: 0, einfuhr: leer(), ausfuhr: leer() });

/** Monatswechsel: essen, einkaufen, Steuern zahlen, zu- oder wegziehen. Gibt zurück, welcher Anteil der gewünschten Güter da war. */
export function monatswechsel(p: Partie, s: Staat): number {
  ernaehre(p, s);
  const versorgt = kassiere(p, s);
  bevoelkere(p, s);
  if (s.vorrat.holz < NOTHILFE.holzUnter) {
    s.vorrat.holz += NOTHILFE.holz;
    s.buch.zu.holz += NOTHILFE.holz;
  }
  if (s.geld < NOTHILFE.geldUnter) s.geld += NOTHILFE.geld;
  s.vormonat = s.buch;
  s.buch = neuesBuch();
  return versorgt;
}

function ernaehre(p: Partie, s: Staat): void {
  const bedarf = s.einwohner * VOLK.nahrung, da = Math.min(bedarf, s.vorrat.nahrung), vorher = s.hunger;
  s.vorrat.nahrung -= da;
  s.buch.ab.nahrung += da;
  s.hunger = da >= bedarf ? Math.max(0, s.hunger - 0.34) : klemme(s.hunger + 0.4 * (1 - da / bedarf) + 0.1, 0, 1);
  if (!vorher && s.hunger) melde(p, s.nr, 'Die Nahrung geht aus. Dein Volk hungert und arbeitet langsamer.', 'warnung', p.gebaeude[s.sitz]?.feld ?? -1);
  if (vorher && !s.hunger) melde(p, s.nr, 'Alle sind wieder satt.', 'gut');
}

function kassiere(p: Partie, s: Staat): number {
  const gewuenscht = s.einwohner * VOLK.gueter, gekauft = Math.min(gewuenscht, s.vorrat.gueter);
  s.vorrat.gueter -= gekauft;
  s.buch.ab.gueter += gekauft;
  const beschaeftigt = Math.min(arbeitskraefte(p, s.nr), stellen(p, s.nr));
  s.buch.verkauf = gekauft * VOLK.gueterPreis;
  s.buch.steuern = (beschaeftigt * HAUSHALT.jeArbeiter + s.einwohner * HAUSHALT.jeEinwohner) * wirkung(p, s, st => st.steuersatz);
  s.buch.unterhalt = s.einwohner * (HAUSHALT.unterhaltEinwohner + wirkung(p, s, st => st.kosten)) + hauszahl(p, s.nr) * HAUSHALT.unterhaltGebaeude;
  s.geld = Math.max(0, s.geld + s.buch.verkauf + s.buch.steuern - s.buch.unterhalt);
  return gekauft / gewuenscht;
}

function bevoelkere(p: Partie, s: Staat): void {
  const platz = wohnraum(p, s.nr);
  if (s.hunger > VOLK.hungerSchwelle) s.einwohner -= s.einwohner * VOLK.abwanderung * s.hunger;
  else if (s.einwohner < platz) s.einwohner = Math.min(platz, s.einwohner + VOLK.zuzugFest + s.einwohner * VOLK.zuzugAnteil);
  else if (s.einwohner > platz) s.einwohner = Math.max(platz, s.einwohner - 1.5);
  s.einwohner = Math.max(VOLK.mindestens, s.einwohner);
}
