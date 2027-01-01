import { WELTLAGEN } from '../werte/ereignisse';
import { GRUNDPREIS, MARKT, SAISON, WELTMARKT } from '../werte/handel';
import { LANDRAT } from '../werte/rat';
import { SPIELER } from '../werte/staaten';
import { WARENLISTE, type Ware } from '../werte/waren';
import { klemme } from './felder';
import { merkePreis } from './handel';
import { monat } from './kennzahlen';
import { handVon } from './treue';
import type { Partie, Staat } from './typen';
import { weltlageFuer } from './weltlage';
import { zufall } from './zufall';

/* Handel in `land`: ein namenloser Weltmarkt statt anderer Staaten. Er nimmt und gibt immer etwas, aber nie viel. */

export const einkaufspreis = (p: Partie, w: Ware): number => p.markt[w].preis * WELTMARKT.einkauf;
export const verkaufspreis = (p: Partie, w: Ware): number => p.markt[w].preis * WELTMARKT.verkauf;

/** So viel geht von dieser Ware im Monat höchstens hinein oder hinaus. */
export const marktgrenze = (s: Staat, w: Ware): number => s.amtszeit && WELTMARKT.spaeter[w] || WELTMARKT.hoechstens[w];

/** Wohin der Preis gerade strebt und warum. Ohne besonderen Anlass ist es der übliche Preis. */
export function preisziel(p: Partie, w: Ware): { preis: number; grund: string | null } {
  const m = monat(p) % 12, saison = SAISON[w]?.find(x => x.monate.includes(m)), lage = weltlageFuer(p, w), naht = p.weltlage && monat(p) < p.weltlage.ab && WELTLAGEN[p.weltlage.nr].ware === w ? WELTLAGEN[p.weltlage.nr].vorbote : null;
  const markt = p.markt[w], druck = (markt.nachfrage - markt.angebot) / marktgrenze(p.staaten[SPIELER], w) * WELTMARKT.druck;
  const eigen = druck > 0.1 ? 'Du kaufst viel.' : druck < -0.1 ? 'Du verkaufst viel.' : null;
  return { preis: GRUNDPREIS[w] * (saison?.faktor ?? 1) * (lage?.faktor ?? 1) * (1 + klemme(druck, -WELTMARKT.druck, WELTMARKT.druck)), grund: lage?.text ?? naht ?? eigen ?? saison?.text ?? null };
}

/** Was eine Regel beim heutigen Preis am Monatsende kauft (über 0) oder verkauft (unter 0), wenn dann `da` im Lager liegen */
export function handelsmenge(p: Partie, s: Staat, w: Ware, da = s.vorrat[w]): number {
  // Was ein Minister für die Läden bestellt, lässt etwas in der Kasse.
  const r = s.regeln[w], markt = p.markt[w], geld = s.amtszeit && (w === 'gueter' || w === 'stahl') && (handVon(s, `handel:${w}`)?.wer ?? 'dir') !== 'dir' ? Math.max(0, s.geld - LANDRAT.laeden.rest) : s.geld, grenze = (r?.preis ?? 0) * GRUNDPREIS[w], hoechstens = marktgrenze(s, w);
  if (!r) return 0;
  const n = r.art === 'kaufen' ? (markt.preis <= grenze ? Math.min(hoechstens, r.schwelle - da, geld / einkaufspreis(p, w)) : 0) : markt.preis >= grenze ? Math.min(hoechstens, da - r.schwelle) : 0;
  return n > 0.05 ? r.art === 'kaufen' ? n : -n : 0;
}

/** Führt die Handelsregeln aus und bewegt danach die Preise. Die Grenze einer Regel gilt für den Marktpreis, wie er im Handelsblatt steht. Gehandelt wird zu dem Preis, der den ganzen Monat im Handelsblatt stand. */
export function weltmarktMonat(p: Partie): void {
  const s = p.staaten[SPIELER];
  p.stroeme = [];
  // Hungern oder frieren die Leute, geht das Geld zuerst für Brot und Kohle hinaus und nicht für Erz. Das gilt ab dem ersten Wahlsieg.
  const not: readonly Ware[] = s.amtszeit ? [...s.hunger ? ['nahrung' as const] : [], ...s.kaelte ? ['kohle' as const] : []] : [];
  for (const w of [...not, ...WARENLISTE.filter(x => !not.includes(x))]) {
    const ueblich = GRUNDPREIS[w], markt = p.markt[w], n = handelsmenge(p, s, w), gekauft = Math.max(0, n), verkauft = Math.max(0, -n);
    if (gekauft) {
      const preis = einkaufspreis(p, w);
      s.vorrat[w] += n; s.geld -= n * preis; s.buch.zu[w] += n; s.buch.einfuhr[w] += n; s.buch.handel -= n * preis;
      p.stroeme.push({ von: -1, an: s.nr, ware: w, menge: n, preis });
    } else if (verkauft) {
      const preis = verkaufspreis(p, w), erloes = verkauft * preis;
      s.vorrat[w] -= verkauft; s.geld += erloes; s.buch.ab[w] += verkauft; s.buch.ausfuhr[w] += verkauft; s.buch.handel += erloes; s.zaehler.ausfuhr += erloes;
      p.stroeme.push({ von: s.nr, an: -1, ware: w, menge: verkauft, preis });
    }
    const { gedaechtnis: alt } = WELTMARKT;
    markt.nachfrage = markt.nachfrage * alt + gekauft * (1 - alt);
    markt.angebot = markt.angebot * alt + verkauft * (1 - alt);
    markt.vorher = markt.preis;
    markt.preis = klemme(markt.preis + (preisziel(p, w).preis - markt.preis) * WELTMARKT.folge + (zufall(p) - 0.5) * 2 * WELTMARKT.zufall * ueblich, ueblich * MARKT.tiefst, ueblich * MARKT.hoechst);
    merkePreis(markt);
  }
}
