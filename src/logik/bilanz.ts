import { gebaeudeWerte, KETTE, type GebaeudeTyp } from '../werte/gebaeude';
import { KERN, STROM } from '../werte/regionen';
import { GRUNDPREIS } from '../werte/handel';
import { WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { VOLK, WINTER } from '../werte/wirtschaft';
import { jeWohnung } from './bezirke';
import { kauflaune } from './haushalt';
import { eintraege, gebaeudeVon, monat, rundweg, tempoVon } from './kennzahlen';
import { leereMengen, regionenVon, regionErtrag } from './regionen';
import { strom } from './strom';
import type { Partie } from './typen';
import { monatsfaktor, sekundenProMonat } from './zeit';

/** Alle Betriebe, erst Rohstoffe, dann Werke, zuletzt die Kraftwerke */
const BETRIEBE: readonly GebaeudeTyp[] = [...KETTE, 'kraftwerk'];
/** So viele Monate soll ein Vorrat reichen, wenn er fehlenden Nachschub ersetzt */
const STRECKT = 6;

export interface Bilanz { zu: Record<Ware, number>; ab: Record<Ware, number>; /** Was herauskäme, wenn kein Betrieb auf Rohstoffe warten müsste */ voll: Record<Ware, number> }

/**
 * Was ein Staat im Monat erzeugt und verbraucht. Handel ist nicht eingerechnet.
 * `ab` ist der volle Bedarf, `zu` nur, was mit den vorhandenen Rohstoffen herauskommt: Eine Bäckerei ohne Mehl zählt nicht als Nahrung.
 */
export function bilanz(p: Partie, staat: number, mitBau = false): Bilanz {
  const s = p.staaten[staat], { kern } = s, zu = leereMengen(), ab = leereMengen(), tempo = tempoVon(p, staat), { deckung } = strom(p, staat);
  const addiere = (ziel: Record<Ware, number>, m: Mengen, n: number) => { for (const [w, je] of eintraege(m)) ziel[w] += je * n; };
  for (const i of regionenVon(p, staat)) {
    const e = regionErtrag(p, i, deckung), r = p.regionen[i];
    addiere(zu, e.zu, 1); addiere(ab, e.ab, 1);
    if (r.kraftwerke.includes('oel') || (mitBau && r.bau?.was === 'oel')) ab.oel += STROM.oelJeMonat;
  }
  const mal = monatsfaktor(p);
  ab.nahrung += s.einwohner * VOLK.nahrung * mal;
  ab.gueter += jeWohnung(p, staat, 'gueter') * kauflaune(s.steuern.verbrauch) * mal;
  ab.kohle += s.einwohner * VOLK.kohle * mal * WINTER.monate.length / 12;

  const leistung = new Map<GebaeudeTyp, number>(), plus = (typ: GebaeudeTyp, n: number) => leistung.set(typ, (leistung.get(typ) ?? 0) + n);
  if (kern) for (const typ of BETRIEBE) plus(typ, (kern.haeuser[typ] + (mitBau ? kern.bau.filter(b => b.typ === typ).length : 0)) * (KERN.ertrag[typ] ?? 1) * (typ === 'kraftwerk' ? 1 : tempo(typ)));
  // Auf der Karte bremst entweder die Arbeit oder der Weg des Trägers.
  else for (const g of gebaeudeVon(p, staat)) {
    const b = gebaeudeWerte(g.typ).betrieb;
    if (b && (!g.bau || mitBau)) plus(g.typ, Math.min(g.ertrag * tempo(g.typ, g), b.dauer / Math.max(1, rundweg(g))));
  }
  const gaenge = (typ: GebaeudeTyp) => (leistung.get(typ) ?? 0) * sekundenProMonat(p) / gebaeudeWerte(typ).betrieb!.dauer;
  for (const typ of BETRIEBE) addiere(ab, gebaeudeWerte(typ).betrieb!.eingang ?? {}, gaenge(typ));
  const voll = { ...zu };
  for (const typ of KETTE) {
    const { eingang = {}, ausgang } = gebaeudeWerte(typ).betrieb!;
    const gedeckt = eintraege(eingang).reduce((n, [w]) => Math.min(n, (zu[w] + s.vormonat.einfuhr[w] + s.vorrat[w] / STRECKT) / Math.max(1e-9, ab[w])), 1);
    addiere(zu, ausgang, gaenge(typ) * gedeckt);
    addiere(voll, ausgang, gaenge(typ));
  }
  return { zu, ab, voll };
}

/** Kohle, die bis zum Ende des Winters voraussichtlich fehlt. Unter 0 bleibt etwas übrig. */
export function winterluecke(p: Partie, staat: number, b = bilanz(p, staat)): number {
  const s = p.staaten[staat], m = monat(p), bis = (14 - m % 12) % 12 || 12, heizmonate = Array.from({ length: bis }, (_, i) => (m + i) % 12).filter(x => WINTER.monate.includes(x)).length;
  const heizen = s.einwohner * VOLK.kohle * monatsfaktor(p), werke = b.ab.kohle - heizen * WINTER.monate.length / 12;
  return heizen * heizmonate + (werke - b.zu.kohle - s.vormonat.einfuhr.kohle) * bis - s.vorrat.kohle;
}

/** Wert aller Waren eines Monats zu üblichen Preisen */
export const warenwert = (m: Record<Ware, number>): number => WARENLISTE.reduce((n, w) => n + m[w] * GRUNDPREIS[w], 0);
