/* Einmal je Sekunde: Moral, Rückzug, Flucht, Aufgabe, Viertel, Barrikaden. */
import { BARRIKADE, KAMPF, MORAL, VIERTELKAMPF as V, type Seite } from '../../werte/schlacht';
import { raeumeAb } from './artillerie';
import { rueckweg, setze } from './befehle';
import { feldVon, karteVon, istRad, umkreis, viertelVon, weitZu } from './feld';
import { buche, erschuettere, melde, meldeVon, nimmHeraus, verliereMut } from './kampf';
import { andere, eingekesselt, gesperrt, imGefecht, kaempft, steht, takte } from './lage';
import type { Schlacht, Verband } from './typen';
import { kostenfeld, rand, suche } from './wege';

/** Zum eigenen Kartenrand, an jedem Gegner mit Abstand vorbei. Null heißt: kein Weg hinaus. */
function fluchtweg(k: Schlacht, v: Verband): number[] | null {
  const von = feldVon(k, v), kosten = kostenfeld(k, false, v.seite), zu = gesperrt(k, v.seite), hinaus = new Set(rand(k, v.seite));
  for (const f of umkreis(k, von, KAMPF.sperre + 1)) zu[f] = 0;
  for (let f = 0; f < zu.length; f++) if (zu[f]) kosten[f] = 0;
  return suche(k, von, kosten, f => hinaus.has(f));
}
export function fuehle(k: Schlacht): void {
  if (k.takt % takte(4) === 0) for (const s of [0, 1] as const) { const zu = eingekesselt(k, s); for (const v of k.verbaende) if (v.seite === s && steht(v)) v.kessel = zu(v); }
  for (const v of k.verbaende) if (steht(v)) {
    const ruhe = k.takt - Math.max(v.getroffen, v.beschossen) > takte(MORAL.ruheNach);
    if (v.kessel) verliereMut(v, MORAL.kessel);
    else if (ruhe && v.moral < MORAL.ruheBis) v.moral = Math.min(MORAL.ruheBis, v.moral + MORAL.ruhe);
    if (v.moral < MORAL.flieht) laufeWeg(k, v);
    else if (v.moral < MORAL.weicht && kaempft(v)) {
      const weg = rueckweg(k, v);
      if (weg?.length) { setze(k, v, 'zurueck', weg.at(-1)!, weg); v.zustand = 'weicht'; melde(k, v.seite, 'weicht', v); }
    } else if (v.zustand === 'weicht' && v.moral >= MORAL.wieder) { v.zustand = 'kaempft'; melde(k, v.seite, 'wieder', v); }
    else if (v.zustand === 'weicht' && !v.weg.length && !ruhe) { const weg = rueckweg(k, v); if (weg?.length) setze(k, v, 'zurueck', weg.at(-1)!, weg); else v.zustand = 'kaempft'; }
  }
}
/** Unter 20 Moral: Flucht zum Kartenrand, abgeschnitten die weiße Fahne. Schweres Gerät bleibt liegen. */
function laufeWeg(k: Schlacht, v: Verband): void {
  const weg = v.kessel ? null : fluchtweg(k, v);
  if (!weg) { nimmHeraus(k, v, 'ergeben', 'ergeben'); buche(k, andere(v.seite), 'gefangene', v.staerke); erschuettere(k, v); return; }
  meldeVon(k, 'flieht', v); erschuettere(k, v);
  v.staerke *= 1 - MORAL.fluchtverlust;
  if (istRad(v)) { nimmHeraus(k, v, 'aufgerieben'); return; }
  v.zustand = 'flieht'; v.weg = weg; v.ziel = weg.at(-1) ?? feldVon(k, v); v.steht = -1; v.feuert = -1;
}

/** Nur Infanterie nimmt ein Viertel. Je Seite zählen höchstens drei Verbände. */
export function viertel(k: Schlacht): void {
  const plan = karteVon(k).plan, da = plan.viertel.map(() => [0, 0]);
  for (const v of k.verbaende) if (v.art === 'infanterie' && kaempft(v)) { const nr = viertelVon(k, feldVon(k, v)); if (nr >= 0) da[nr][v.seite] += v.staerke / 100; }
  plan.viertel.forEach((_, nr) => {
    const a = Math.min(V.hoechstens, da[nr][0]), b = Math.min(V.hoechstens, da[nr][1]);
    if (a + b === 0) return;
    k.anteil[nr] = Math.max(0, Math.min(100, k.anteil[nr] + (a - b) * (a && b ? Math.abs(a - b) / (a + b) : 1) * V.tempo));
    const neu: Seite = k.besitzer[nr] ? k.anteil[nr] >= V.wechsel ? 0 : 1 : k.anteil[nr] <= 100 - V.wechsel ? 1 : 0;
    /* Die Anwohner melden es dem Besitzer einmal, sobald sein Viertel ins Wanken kommt. */
    const wer = andere(k.besitzer[nr]), gewonnen = wer ? 100 - k.anteil[nr] : k.anteil[nr];
    if (neu === k.besitzer[nr]) {
      const letzte = k.meldungen.filter(e => e.viertel === nr && (e.was === 'gewinnt' || e.was === 'genommen' || e.was === 'zurueckerobert')).at(-1);
      if (gewonnen >= V.gewinnt && letzte?.was !== 'gewinnt') melde(k, k.besitzer[nr], 'gewinnt', undefined, nr, wer);
      return;
    }
    const wieder = k.meldungen.some(e => (e.was === 'genommen' || e.was === 'zurueckerobert') && e.viertel === nr);
    k.besitzer[nr] = neu; melde(k, 2, wieder ? 'zurueckerobert' : 'genommen', undefined, nr, neu);
    const mut = MORAL.viertel + (plan.viertel[nr].id === plan.funkturm ? MORAL.funkturm : 0);
    for (const v of k.verbaende) if (imGefecht(v)) v.moral = Math.max(0, Math.min(100, v.moral + (v.seite === neu ? mut : -mut)));
  });
}
/** Infanterie des Angreifers räumt eine Barrikade, neben der sie steht oder über die sie geht. */
export function raeume(k: Schlacht): void {
  const felder = karteVon(k).stellen;
  for (const { stelle } of [...k.barrikaden]) if (k.verbaende.some(v => v.seite === 0 && v.art === 'infanterie' && kaempft(v) && felder[stelle].some(f => weitZu(k, v, f) <= 1.5))) raeumeAb(k, stelle, 100 / BARRIKADE.raeumen);
}
