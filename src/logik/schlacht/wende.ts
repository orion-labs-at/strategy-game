/*
 * Der Wendepunkt, einer je Gefecht, immer aus der Lage: Zug mit Verstärkung, Sprengung der Brücke oder freier Abzug.
 * Fragt er jemanden, der selbst führt, steht das Gefecht, bis die Antwort da ist (`gefragt` in lage.ts).
 */
import { WENDE as W, type Seite } from '../../werte/schlacht';
import { antworte } from './befehle';
import { aufBruecke, feldVon, karteVon, ort, punkt, umkreis, viertelNr, weitZu } from './feld';
import { beende, buche, melde, treffe, verliereMut } from './kampf';
import { andere, imGefecht, infanterie, steht, takte, uhr } from './lage';
import { planVon, uebernimm } from './plan';
import { neuerVerband } from './start';
import { platz } from './stellung';
import type { Schlacht, Wendeart } from './typen';

export function wende(k: Schlacht): void {
  const w = k.wende;
  /* Bleibt die Brücke stehen, ist noch nichts gewendet: Der Zug oder der Abzug können noch kommen. */
  if (!w || w.art === 'sprengung' && w.stand === 'fertig' && !w.ja) return suche(k);
  if (w.stand === 'frage' && k.generaele[w.an].an && k.takt - w.seit >= takte(W.bedenkzeit)) antworte(k, w.art === 'sprengung' ? willSprengen(k) : w.an === 0 || willAbzug(k));
  if (w.stand !== 'lauf') return;
  if (!w.ja) { w.stand = 'fertig'; if (w.art === 'abzug' && w.an === 1) melde(k, 2, 'abzugNein'); }
  else if (w.art === 'abzug') {
    if (w.an === 1) beende(k, 0, 'abzug');
    else { melde(k, 2, 'angebot'); w.an = 1; w.stand = 'frage'; w.seit = k.takt; delete w.ja; }
  } else if (w.bis === undefined) { w.bis = k.takt + takte(W.vorlauf); melde(k, 2, 'kabel'); }
  else if (k.takt >= w.bis) { w.stand = 'fertig'; sprenge(k); }
}
function suche(k: Schlacht): void {
  const t = uhr(k), m = karteVon(k), gleis = viertelNr(k, m.plan.gleis.viertel);
  if (t < W.frueh || t > W.bis) return;
  const wehr = k.verbaende.filter(v => v.seite === 1 && steht(v)), mut = wehr.reduce((n, v) => n + v.moral, 0) / (wehr.length || 1);
  const beginne = (art: Wendeart, an: Seite, stand: 'frage' | 'lauf' | 'fertig', ja?: boolean): void => { k.wende = { art, takt: k.takt, stand, an, seit: k.takt, ...ja && { ja } }; };
  if (t >= W.ab && mut < W.moral && (k.besitzer[gleis] === 0 || k.anteil[viertelNr(k, m.plan.ziel)] >= W.fuss)) beginne('abzug', 0, 'frage');
  /* Gefragt wird nur einmal und nur, wenn es etwas bringt: Einige sind herüben, andere kommen nach. Ein General fragt nicht lange, sonst sind alle drüben. */
  else if (!k.wende && k.bruecke && m.plan.bruecke && nachkommende(k) > 0 && (!k.generaele[1].an || willSprengen(k))) { if (k.generaele[1].an) beginne('sprengung', 1, 'lauf', true); else beginne('sprengung', 1, 'frage'); }
  else if (t >= W.halb && k.besitzer[gleis] === 1) {
    beginne('entsatz', 1, 'fertig');
    const gleisort = ort(k, m.plan.gleis.ort), [x, y] = punkt(k, gleisort), v = neuerVerband(k.verbaende.length, 1, { art: 'infanterie', name: m.plan.gleis.truppe, x, y, staerke: W.staerke });
    /* Sitzt am Bahnhof schon jemand, steigen sie daneben aus. */
    [v.x, v.y] = punkt(k, platz(k, v, gleisort)); v.vor = [v.x, v.y];
    v.entsatz = true; k.verbaende.push(v); k.generaele[1].trupps.at(-1)!.verbaende.push(v.nr); melde(k, 2, 'entsatz', v);
  } else if (t >= W.halb) { beginne('keinZug', 1, 'fertig'); for (const v of wehr) verliereMut(v, W.keinZug); melde(k, 2, 'keinZug'); }
}
/** Was der Verteidiger an der Brücke sieht: Gegner auf seiner Seite oder auf der Brücke, und Gegner, die noch nachkommen */
function anDerBruecke(k: Schlacht): { hier: number; dort: number; wacht: boolean } {
  const { ufer, kopf } = karteVon(k).plan.bruecke!, u = ort(k, ufer), o = ort(k, kopf);
  const da = k.gesehen[1].filter(e => e.takt === k.takt && e.art !== 'artillerie' && Math.min(weitZu(k, e, u), weitZu(k, e, o)) <= 12), hier = da.filter(e => weitZu(k, e, o) <= weitZu(k, e, u)).length;
  return { hier, dort: da.length - hier, wacht: k.verbaende.some(v => v.seite === 1 && steht(v) && weitZu(k, v, o) <= 8) };
}
const nachkommende = (k: Schlacht): number => { const { hier, dort, wacht } = anDerBruecke(k); return wacht && hier ? dort : 0; };
/** Sprengen lohnt, wenn noch so viele nachkommen, wie schon herüben sind. */
export const willSprengen = (k: Schlacht): boolean => { const { hier, dort } = anDerBruecke(k); return dort >= Math.max(W.nachkommen, hier); };
/** Er nimmt an, wenn er nach dem, was er gesehen hat, klar unterlegen ist. */
export const willAbzug = (k: Schlacht): boolean => infanterie(k, 1) < 0.75 * k.gesehen[1].reduce((n, e) => e.art === 'infanterie' ? n + e.staerke : n, 0);

function sprenge(k: Schlacht): void {
  const m = karteVon(k);
  k.bruecke = false;
  k.einstuerze.push({ was: 'bruecke', nr: 0, feld: m.zeichen.indexOf('='), takt: k.takt }); melde(k, 2, 'gesprengt');
  for (const v of k.verbaende) if (imGefecht(v) && aufBruecke(k, feldVon(k, v))) {
    const ufer = umkreis(k, feldVon(k, v), 5).find(f => m.fuss[f] && m.zeichen[f] !== '=');
    treffe(k, v, W.sprengverlust); buche(k, andere(v.seite), 'bruecke', W.sprengverlust); v.weg = []; v.befehl = 'halten'; v.steht = k.takt;
    if (ufer !== undefined) { [v.x, v.y] = punkt(k, ufer); v.vor = [v.x, v.y]; }
  }
  /* Sind die meisten noch auf der anderen Seite, ist der Plan über die Brücke hin. Dann gilt der, der am nächsten liegt. */
  const { ufer, kopf } = m.plan.bruecke!, leute = k.verbaende.filter(v => v.seite === 0 && v.art !== 'artillerie' && steht(v));
  if (planVon(k, k.generaele[0].plan).trupps.some(t => t.bruecke) && leute.filter(v => weitZu(k, v, ort(k, kopf)) < weitZu(k, v, ort(k, ufer))).length * 2 < leute.length) uebernimm(k, 0);
}
