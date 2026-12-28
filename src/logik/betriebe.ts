import { gebaeudeWerte } from '../werte/gebaeude';
import { TRAEGER } from '../werte/wirtschaft';
import { SCHRITT_SEKUNDEN } from '../werte/zeit';
import { vollende } from './bauen';
import { landflaeche } from './gebiet';
import { eintraege, fehlendeRohstoffe, passtInAusgang } from './kennzahlen';
import { melde } from './meldungen';
import { bedarf, schickeTraeger } from './traeger';
import type { Gebaeude, Ladung, Partie } from './typen';

export function baustelleSchritt(p: Partie, g: Gebaeude): void {
  const bau = g.bau!, werte = gebaeudeWerte(g.typ);
  bau.warten -= SCHRITT_SEKUNDEN;
  if (bau.offen.length && bau.warten <= 0) {
    const stapel = bau.offen[0], menge = Math.min(TRAEGER.lastBau, stapel.menge);
    stapel.menge -= menge;
    if (!stapel.menge) bau.offen.shift();
    bau.warten = TRAEGER.abstandBau;
    schickeTraeger(p, {
      staat: g.staat, zweck: 'bau', heim: g.nr, lager: p.bebaut[g.pfad[g.pfad.length - 1]], zumLager: false,
      pfad: [...g.pfad].reverse(), last: [{ ware: stapel.ware, menge }],
    });
  }
  // Gebaut wird nur so weit, wie Material da ist.
  if (bau.zeit / werte.bauzeit < bau.geliefert / bau.gesamt) bau.zeit = Math.min(werte.bauzeit, bau.zeit + SCHRITT_SEKUNDEN);
  if (bau.zeit < werte.bauzeit || bau.geliefert < bau.gesamt) return;

  const vorher = landflaeche(p, g.staat);
  vollende(p, g);
  const gewinn = landflaeche(p, g.staat) - vorher;
  melde(p, g.staat, werte.gebiet ? `${werte.name} fertig. Dein Gebiet wächst um ${gewinn} Felder.` : `${werte.name} fertig.`, 'gut', g.feld);
}

export function betriebSchritt(p: Partie, g: Gebaeude, tempo: number): void {
  const betrieb = gebaeudeWerte(g.typ).betrieb;
  if (!betrieb) return;

  if (!g.imGang && passtInAusgang(g) && !fehlendeRohstoffe(g).length) {
    for (const [w, n] of eintraege(betrieb.eingang ?? {})) g.eingang[w]! -= n;
    g.imGang = true;
    g.arbeit = 0;
  }
  if (g.imGang) {
    g.arbeit += SCHRITT_SEKUNDEN * tempo * g.ertrag;
    if (g.arbeit >= betrieb.dauer) {
      for (const [w, n] of eintraege(betrieb.ausgang)) g.ausgang[w] = (g.ausgang[w] ?? 0) + n;
      g.imGang = false;
      g.arbeit = 0;
    }
  }
  if (!g.traeger) schickeLos(p, g);
}

/** Der Träger geht los, sobald er etwas zu bringen oder zu holen hat. Er trägt höchstens einen Arbeitsgang. */
function schickeLos(p: Partie, g: Gebaeude): void {
  const { ausgang } = gebaeudeWerte(g.typ).betrieb!, last: Ladung[] = [];
  for (const [ware, n] of eintraege(ausgang)) {
    const menge = Math.min(n, g.ausgang[ware] ?? 0);
    if (menge) last.push({ ware, menge });
  }
  const holen = bedarf(g).some(([w]) => p.staaten[g.staat].vorrat[w] >= 1);
  if (!last.length && !holen) return;
  for (const l of last) g.ausgang[l.ware]! -= l.menge;
  g.traeger = schickeTraeger(p, {
    staat: g.staat, zweck: 'betrieb', heim: g.nr, lager: p.bebaut[g.pfad[g.pfad.length - 1]], zumLager: true,
    pfad: [...g.pfad], last,
  }).nr;
}
