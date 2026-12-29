import { FRACHT_JE_EINHEIT, SEEVERKEHR, VERKEHR } from '../werte/regionen';
import { REGIONEN } from '../werte/welt';
import { laenge } from './felder';
import { hauptstadt, verkehrVon } from './regionen';
import { strom } from './strom';
import type { Partie } from './typen';
import { seewege, weltform } from './weltform';

export interface Route {
  /** Geld je Einheit Ware */
  fracht: number;
  /** Was im Monat höchstens hindurchpasst */
  menge: number;
  /** Regionen von Hauptstadt zu Hauptstadt. Liegen zwei nicht nebeneinander, geht es dort über See. */
  weg: number[];
}

let merk: { schluessel: string; routen: (Route | null)[][] } | null = null;

/** Billigste Wege zwischen allen Hauptstädten. Hängt nur an Straßen, Häfen und Grenzen, deshalb wird das Ergebnis gemerkt. */
export function routen(p: Partie): (Route | null)[][] {
  // Ohne Regionen gibt es keine Nachbarn und keine Wege, nur den Weltmarkt.
  if (!p.regionen.length) return p.staaten.map(() => p.staaten.map(() => null));
  const deckung = p.staaten.map(s => strom(p, s.nr).deckung);
  const stand = p.regionen.map(r => r.staat < 0 ? -1 : verkehrVon(r, deckung[r.staat]) + (r.hafen ? 4 : 0));
  const schluessel = stand.join() + p.staaten.map(s => s.profil.land).join();
  if (merk?.schluessel === schluessel) return merk.routen;
  const staedte = p.staaten.map(hauptstadt), alle = staedte.map(s => suche(p, s, stand));
  const neu = staedte.map((_, a) => staedte.map((ziel, b): Route | null => {
    const { kosten, her } = alle[a];
    if (a === b || kosten[ziel] === Infinity) return null;
    const weg = [ziel];
    while (her[weg[0]] >= 0) weg.unshift(her[weg[0]]);
    const menge = weg.reduce((n, r, i) => {
      const land = VERKEHR[stand[r] & 3].menge, ueberSee = (i && !neben(r, weg[i - 1])) || (i < weg.length - 1 && !neben(r, weg[i + 1]));
      return Math.min(n, land, ueberSee ? hafen(stand[r]).menge : Infinity);
    }, Infinity);
    return { fracht: kosten[ziel] * FRACHT_JE_EINHEIT, menge, weg };
  }));
  merk = { schluessel, routen: neu };
  return neu;
}

const hafen = (stand: number) => stand >= 4 ? SEEVERKEHR.mitHafen : SEEVERKEHR.ohneHafen;
export const neben = (a: number, b: number): boolean => weltform().nachbarn[a].includes(b);

function suche(p: Partie, start: number, stand: number[]): { kosten: number[]; her: number[] } {
  const { nachbarn, kueste } = weltform(), n = REGIONEN.length, kosten = new Array<number>(n).fill(Infinity), her = new Array<number>(n).fill(-1), fertig = new Array<boolean>(n).fill(false);
  const satz = (r: number) => VERKEHR[stand[r] & 3].fracht * (REGIONEN[r].art === 'berge' ? SEEVERKEHR.gebirge : 1);
  kosten[start] = 0;
  for (;;) {
    let r = -1;
    for (let i = 0; i < n; i++) if (!fertig[i] && kosten[i] < Infinity && (r < 0 || kosten[i] < kosten[r])) r = i;
    if (r < 0) return { kosten, her };
    fertig[r] = true;
    const pruefe = (z: number, mehr: number) => { if (kosten[r] + mehr < kosten[z]) { kosten[z] = kosten[r] + mehr; her[z] = r; } };
    for (const z of nachbarn[r]) if (p.regionen[z].staat >= 0) pruefe(z, laenge(REGIONEN[r].x - REGIONEN[z].x, REGIONEN[r].y - REGIONEN[z].y) * (satz(r) + satz(z)) / 2);
    if (kueste[r]) for (const [z, w] of seewege(r)) {
      if (p.regionen[z].staat >= 0 && !nachbarn[r].includes(z)) pruefe(z, w.laenge * SEEVERKEHR.fracht + hafen(stand[r]).umladen + hafen(stand[z]).umladen);
    }
  }
}
