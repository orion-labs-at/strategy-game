import { STAATEN, SPIELER } from '../werte/staaten';
import { START } from '../werte/wirtschaft';
import { baue, reisseAb, setzeGebaeude } from './bauen';
import { baustelleSchritt, betriebSchritt } from './betriebe';
import { FELDER } from './felder';
import { verteileGebiet } from './gebiet';
import { erzeugeKarte } from './karte';
import { arbeitstempo, betriebsart, SCHRITTE_PRO_MONAT } from './kennzahlen';
import { melde } from './meldungen';
import { traegerSchritt } from './traeger';
import { halteRede, neuePolitik, politikMonat, politikTempo, sageZu, stelleAntrag, versprich, zieheZurueck } from './politik';
import type { Aktion, Ergebnis, Partie } from './typen';
import { monatswechsel, neuesBuch } from './volk';

export const VERSION = 3;

export function neuePartie(startwert: number): Partie {
  const nullen = () => new Array<number>(FELDER).fill(0);
  const wert = startwert | 0;
  const p: Partie = {
    version: VERSION, startwert: wert, zufall: wert, takt: 0, nummer: 0, kartenstand: 0,
    gelaende: nullen(), rohstoff: nullen(), besitz: new Array<number>(FELDER).fill(-1), bebaut: nullen(), weg: nullen(),
    staaten: [], gebaeude: {}, traeger: {}, meldungen: [], ende: null, frei: false,
  };
  const feld = erzeugeKarte(p);
  const sitz = setzeGebaeude(p, SPIELER, 'sitz', feld);
  p.staaten.push({
    nr: SPIELER, sitz: sitz.nr, geld: START.geld, vorrat: { ...START.vorrat }, einwohner: START.einwohner,
    hunger: 0, buch: neuesBuch(), vormonat: neuesBuch(), politik: neuePolitik(),
  });
  verteileGebiet(p);
  melde(p, SPIELER, `${STAATEN[SPIELER].name} ist gegründet. Holz und Nahrung zuerst, dann der Rest.`, 'info', feld);
  return p;
}

/** Einziger Weg, auf dem Spieler und Bots die Partie verändern. */
export function fuehreAus(p: Partie, staat: number, aktion: Aktion): Ergebnis {
  const s = p.staaten[staat];
  switch (aktion.art) {
    case 'bauen': return baue(p, staat, aktion.typ, aktion.feld);
    case 'abreissen': return reisseAb(p, staat, aktion.gebaeude);
    case 'antrag': return stelleAntrag(p, s, aktion.gesetz, aktion.stufe);
    case 'zurueckziehen': return zieheZurueck(p, s);
    case 'zusage': return sageZu(p, s, aktion.partei);
    case 'rede': return halteRede(p, s);
    case 'versprechen': return versprich(p, s, aktion.was);
  }
}

/** Rechnet die Partie um einen festen Schritt weiter. */
export function schritt(p: Partie): void {
  if (p.ende) return;
  p.takt++;
  const tempo = p.staaten.map(s => {
    const t = arbeitstempo(p, s.nr);
    return { hof: t * politikTempo(p, s, 'hof'), industrie: t * politikTempo(p, s, 'industrie'), andere: t * politikTempo(p, s, 'andere') };
  });
  for (const g of Object.values(p.gebaeude)) {
    if (g.bau) baustelleSchritt(p, g); else betriebSchritt(p, g, tempo[g.staat][betriebsart(g.typ)]);
  }
  for (const t of Object.values(p.traeger)) traegerSchritt(p, t);
  if (p.takt % SCHRITTE_PRO_MONAT === 0) for (const s of p.staaten) politikMonat(p, s, monatswechsel(p, s));
}
