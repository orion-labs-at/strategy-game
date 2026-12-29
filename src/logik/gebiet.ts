import { gebaeudeWerte } from '../werte/gebaeude';
import { GELAENDE } from '../werte/karte';
import { KERN } from '../werte/regionen';
import { FELDER, umkreis } from './felder';
import type { Partie } from './typen';

/**
 * Verteilt das Land neu. Wer ein Feld schon besitzt, behält es, solange es in Reichweite
 * einer eigenen Stellung liegt. Freies Land geht an die nächste und stärkste Stellung.
 */
export function verteileGebiet(p: Partie): void {
  p.kartenstand++;
  // Im Umfang `land` stehen die Grenzen fest: Alles, was zu einem Bezirk gehört, gehört dem Spieler.
  if (p.umfang === 'land') { p.besitz = p.bezirk.map((b, f) => b >= 0 && p.gelaende[f] !== GELAENDE.wasser ? 0 : -1); return; }
  const stellungen = Object.values(p.gebaeude)
    .filter(g => !g.bau && gebaeudeWerte(g.typ).gebiet)
    .map(g => ({ staat: g.staat, feld: g.feld, radius: gebaeudeWerte(g.typ).gebiet! }));
  const neu = new Array<number>(FELDER).fill(-1);
  const behalten = new Uint8Array(FELDER);
  const staerke = new Float64Array(FELDER).fill(-1);
  const land = (f: number) => p.gelaende[f] !== GELAENDE.wasser;

  for (const s of stellungen) umkreis(s.feld, s.radius, f => {
    if (land(f) && p.besitz[f] === s.staat) { behalten[f] = 1; neu[f] = s.staat; }
  });
  for (const s of stellungen) umkreis(s.feld, s.radius, (f, d) => {
    if (!land(f) || behalten[f]) return;
    const wert = s.radius - d;
    if (wert > staerke[f]) { staerke[f] = wert; neu[f] = s.staat; }
  });
  // Die Felder direkt an einer Stellung gehören immer zu ihr.
  for (const s of stellungen) umkreis(s.feld, 1.5, f => { if (land(f)) neu[f] = s.staat; });

  p.besitz = neu;
}

/** Felder eines Staates auf der Heimatkarte. Bots ohne Karte rechnen mit dem Durchschnitt. */
export const landflaeche = (p: Partie, staat: number): number => p.staaten[staat].kern ? KERN.land + p.staaten[staat].kern!.haeuser.vorposten * KERN.landJeVorposten : p.besitz.reduce((n, b) => n + (b === staat ? 1 : 0), 0);
