import { WELTLAGEN } from '../werte/ereignisse';
import { GRUNDPREIS, MARKT, SAISON, WELTMARKT } from '../werte/handel';
import { SPIELER } from '../werte/staaten';
import { WAREN, WARENLISTE, type Ware } from '../werte/waren';
import { klemme } from './felder';
import { merkePreis } from './handel';
import { monat } from './kennzahlen';
import type { Partie } from './typen';
import { zufall } from './zufall';

/* Handel in `land`: ein namenloser Weltmarkt statt anderer Staaten. Er nimmt und gibt immer etwas, aber nie viel. */

export const einkaufspreis = (p: Partie, w: Ware): number => p.markt[w].preis * WELTMARKT.einkauf;
export const verkaufspreis = (p: Partie, w: Ware): number => p.markt[w].preis * WELTMARKT.verkauf;

/** Wohin der Preis gerade strebt und warum. Ohne besonderen Anlass ist es der übliche Preis. */
export function preisziel(p: Partie, w: Ware): { preis: number; grund: string | null } {
  const m = monat(p) % 12, saison = SAISON[w]?.find(x => x.monate.includes(m)), lage = p.weltlage && WELTLAGEN[p.weltlage.nr].ware === w ? WELTLAGEN[p.weltlage.nr] : null;
  const markt = p.markt[w], druck = (markt.nachfrage - markt.angebot) / WELTMARKT.hoechstens[w] * WELTMARKT.druck;
  const eigen = druck > 0.1 ? `Du kaufst viel ${WAREN[w].name}. Das treibt den Preis.` : druck < -0.1 ? `Du verkaufst viel ${WAREN[w].name}. Das drückt den Preis.` : null;
  return { preis: GRUNDPREIS[w] * (saison?.faktor ?? 1) * (lage?.faktor ?? 1) * (1 + klemme(druck, -WELTMARKT.druck, WELTMARKT.druck)), grund: lage?.text ?? eigen ?? saison?.text ?? null };
}

/** Führt die Handelsregeln aus und bewegt danach die Preise. Die Grenze einer Regel gilt für den Marktpreis, wie er im Handelsblatt steht. Gehandelt wird zu dem Preis, der den ganzen Monat im Handelsblatt stand. */
export function weltmarktMonat(p: Partie): void {
  const s = p.staaten[SPIELER];
  p.stroeme = [];
  for (const w of WARENLISTE) {
    const r = s.regeln[w], ueblich = GRUNDPREIS[w], markt = p.markt[w], hoechstens = WELTMARKT.hoechstens[w];
    let gekauft = 0, verkauft = 0;
    if (r?.art === 'kaufen') {
      const preis = einkaufspreis(p, w), n = markt.preis <= r.preis * ueblich ? Math.min(hoechstens, r.schwelle - s.vorrat[w], s.geld / preis) : 0;
      if (n > 0.05) {
        gekauft = n;
        s.vorrat[w] += n; s.geld -= n * preis; s.buch.zu[w] += n; s.buch.einfuhr[w] += n; s.buch.handel -= n * preis;
        p.stroeme.push({ von: -1, an: s.nr, ware: w, menge: n, preis });
      }
    } else if (r) {
      const preis = verkaufspreis(p, w), n = markt.preis >= r.preis * ueblich ? Math.min(hoechstens, s.vorrat[w] - r.schwelle) : 0;
      if (n > 0.05) {
        verkauft = n;
        s.vorrat[w] -= n; s.geld += n * preis; s.buch.ab[w] += n; s.buch.ausfuhr[w] += n; s.buch.handel += n * preis; s.zaehler.ausfuhr += n * preis;
        p.stroeme.push({ von: s.nr, an: -1, ware: w, menge: n, preis });
      }
    }
    const { gedaechtnis: alt } = WELTMARKT;
    markt.nachfrage = markt.nachfrage * alt + gekauft * (1 - alt);
    markt.angebot = markt.angebot * alt + verkauft * (1 - alt);
    markt.vorher = markt.preis;
    markt.preis = klemme(markt.preis + (preisziel(p, w).preis - markt.preis) * WELTMARKT.folge + (zufall(p) - 0.5) * 2 * WELTMARKT.zufall * ueblich, ueblich * MARKT.tiefst, ueblich * MARKT.hoechst);
    merkePreis(markt);
  }
}
