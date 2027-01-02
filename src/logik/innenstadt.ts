import { innenstadtpreis, STADTSTILE, STILLISTE, type Stadtstil } from '../werte/innenstadt';
import { SPIELER } from '../werte/staaten';
import { fuelle } from '../werte/themen';
import type { Mengen } from '../werte/waren';
import { notiere } from './chronik';
import { klemme } from './felder';
import { datum, monat } from './kennzahlen';
import { melde } from './meldungen';
import { bezahle, fehltDafuer } from './regionen';
import { STAEDTE, stadtBei, stadtlagen, type Stadtlage } from './szenario';
import type { Ergebnis, Gebaeude, Partie, Staat } from './typen';
import { schritteProMonat } from './zeit';

/* Alt oder neu aufbauen. Der Kern der Stadt trägt die Entscheidung, Wohnraum und Stimmung lesen `raumVon` und `ursachen` dort ab. */

const kernVon = (p: Partie, feld: number): Gebaeude => p.gebaeude[p.bebaut[feld]];
const steine = (stein: number): Mengen => stein ? { stein } : {};

/** Städte ohne Trümmer, über die noch niemand entschieden hat, die Hauptstadt zuerst. Offen zu bleiben kostet nichts. Reine Abfrage. */
export const offeneStaedte = (p: Partie): Stadtlage[] => stadtlagen(p, SPIELER).filter(x => !x.ruinen && !kernVon(p, x.feld).innenstadt);

/** Grund, aus dem es heute nicht geht, oder null */
export function innenstadtProblem(p: Partie, s: Staat, stadt: string, stil: Stadtstil): string | null {
  if (p.umfang !== 'land') return 'Ganze Innenstädte baust du nur auf, wenn du Westdeutschland allein regierst.';
  const x = stadtlagen(p, s.nr).find(y => y.name === stadt);
  if (!x || !STILLISTE.includes(stil)) return 'Diese Stadt gibt es nicht.';
  if (kernVon(p, x.feld).innenstadt) return `Über ${stadt} ist schon entschieden. Das bleibt so.`;
  if (x.ruinen) return x.ruinen === 1 ? `In ${stadt} liegt noch ein Trümmerfeld.` : `In ${stadt} liegen noch ${x.ruinen} Trümmerfelder.`;
  const { geld, stein } = innenstadtpreis(stadt, stil);
  return fehltDafuer(s, steine(stein), geld);
}

/** Einmal je Stadt und für immer. Bezahlt wird sofort und ganz. */
export function baueInnenstadt(p: Partie, s: Staat, stadt: string, stil: Stadtstil): Ergebnis {
  const grund = innenstadtProblem(p, s, stadt, stil);
  if (grund) return { ok: false, grund };
  const { geld, stein, monate } = innenstadtpreis(stadt, stil), { feld } = STAEDTE.find(x => x.name === stadt)!, seit = monat(p);
  bezahle(s, steine(stein), geld);
  kernVon(p, feld).innenstadt = { stil, seit, bis: seit + monate, fertig: false };
  p.kartenstand++;
  melde(p, s.nr, `${stadt} baut auf. Fertig im ${datum(seit + monate)}.`, 'info', feld);
  return { ok: true };
}

/** Was in diesem Monat fertig wird, wirkt noch im selben Monat. */
export function innenstadtMonat(p: Partie): void {
  for (const { name, feld } of STAEDTE) {
    const g = kernVon(p, feld), i = g.innenstadt, bezirk = p.bezirk[feld], s = p.staaten[g.staat];
    if (!i || i.fertig || monat(p) < i.bis) continue;
    i.fertig = true;
    s.bezirke[bezirk].aufbau += innenstadtpreis(name, i.stil).aufbau;
    p.kartenstand++;
    melde(p, s.nr, fuelle(STADTSTILE[i.stil].fertig, { stadt: name }), 'gut', feld);
    notiere(p, s, fuelle(STADTSTILE[i.stil].chronik, { stadt: name }), 'wende', bezirk, 'gut');
  }
}

/** Städte, deren Innenstadt gerade entsteht, die nächste fertige zuerst */
export const innenstadtBauten = (p: Partie): { stadt: string; feld: number; stil: Stadtstil; bis: number }[] => p.umfang !== 'land' ? [] : STAEDTE
  .flatMap(({ name, feld }) => { const i = kernVon(p, feld).innenstadt; return i && !i.fertig ? [{ stadt: name, feld, stil: i.stil, bis: i.bis }] : []; }).sort((a, b) => a.bis - b.bis);

/** Wohnraum, den neue Innenstädte bis zu diesem Monat noch bringen. Was im Monat der Abrechnung fertig wird, zählt schon mit. */
export const innenstadtraumBis = (p: Partie, wann: number): number => innenstadtBauten(p).reduce((n, x) => n + (x.bis <= wann ? innenstadtpreis(x.stadt, x.stil).wohnraum : 0), 0);

/** Das Gesicht eines Hauses. `bau`: wie weit die neue Innenstadt ist, 0 bis 1, null = nichts im Bau */
export interface Stadtgesicht { art: 'offen' | Stadtstil; bau: number | null }
/** Stil, in dem ein Wohnhaus auf diesem Feld steht oder entstünde, sobald die Innenstadt seiner Stadt fertig ist. Sonst null */
export function hausstil(p: Partie, feld: number): Stadtstil | null {
  if (p.umfang !== 'land') return null;
  const stadt = stadtBei(p, feld), i = kernVon(p, STAEDTE.find(x => x.name === stadt)!.feld).innenstadt;
  return i?.fertig ? i.stil : null;
}
/** Rathaus und Regierungssitz haben immer eines. Ein Wohnhaus folgt seiner Stadt, sobald deren Innenstadt fertig ist, auch wenn es später gebaut wird. Alles andere: null */
export function stadtgesicht(p: Partie, g: Gebaeude): Stadtgesicht | null {
  if (p.umfang !== 'land') return null;
  if (g.typ === 'stadtkern' || g.typ === 'sitz') {
    const i = g.innenstadt;
    return i ? { art: i.stil, bau: i.fertig ? null : klemme((p.takt / schritteProMonat(p) - i.seit) / (i.bis - i.seit), 0, 1) } : { art: 'offen', bau: null };
  }
  const art = g.typ === 'wohnhaus' ? hausstil(p, g.feld) : null;
  return art && { art, bau: null };
}
