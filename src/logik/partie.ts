import { STAATEN, SPIELER } from '../werte/staaten';
import { START } from '../werte/wirtschaft';
import { baue, reisseAb, setzeGebaeude } from './bauen';
import { baustelleSchritt, betriebSchritt } from './betriebe';
import { FELDER } from './felder';
import { verteileGebiet } from './gebiet';
import { erzeugeKarte } from './karte';
import { arbeitstempo, SCHRITTE_PRO_MONAT } from './kennzahlen';
import { melde } from './meldungen';
import { traegerSchritt } from './traeger';
import type { Aktion, Ergebnis, Partie } from './typen';
import { monatswechsel, neuesBuch } from './volk';

export const VERSION = 1;

export function neuePartie(startwert: number): Partie {
  const nullen = () => new Array<number>(FELDER).fill(0);
  const wert = startwert | 0;
  const p: Partie = {
    version: VERSION, startwert: wert, zufall: wert, takt: 0, nummer: 0, kartenstand: 0,
    gelaende: nullen(), rohstoff: nullen(), besitz: new Array<number>(FELDER).fill(-1), bebaut: nullen(), weg: nullen(),
    staaten: [], gebaeude: {}, traeger: {}, meldungen: [],
  };
  const hauptstaedte = erzeugeKarte(p);
  STAATEN.forEach((_, nr) => {
    const sitz = setzeGebaeude(p, nr, 'sitz', hauptstaedte[nr]);
    p.staaten.push({
      // Die Bots bekommen erst in Etappe 3 einen Willen. Bis dahin stehen sie still.
      nr, ruht: nr !== SPIELER, sitz: sitz.nr, geld: START.geld, vorrat: { ...START.vorrat }, einwohner: START.einwohner,
      hunger: 0, buch: neuesBuch(), vormonat: neuesBuch(),
    });
  });
  verteileGebiet(p);
  melde(p, SPIELER, `${STAATEN[SPIELER].name} ist gegründet. Holz und Nahrung zuerst, dann der Rest.`, 'info', hauptstaedte[SPIELER]);
  return p;
}

/** Einziger Weg, auf dem Spieler und Bots die Partie verändern. */
export function fuehreAus(p: Partie, staat: number, aktion: Aktion): Ergebnis {
  return aktion.art === 'bauen' ? baue(p, staat, aktion.typ, aktion.feld) : reisseAb(p, staat, aktion.gebaeude);
}

/** Rechnet die Partie um einen festen Schritt weiter. */
export function schritt(p: Partie): void {
  p.takt++;
  const tempo = p.staaten.map(s => arbeitstempo(p, s.nr));
  for (const g of Object.values(p.gebaeude)) {
    if (g.bau) baustelleSchritt(p, g); else betriebSchritt(p, g, tempo[g.staat]);
  }
  for (const t of Object.values(p.traeger)) traegerSchritt(p, t);
  if (p.takt % SCHRITTE_PRO_MONAT === 0) for (const s of p.staaten) if (!s.ruht) monatswechsel(p, s);
}
