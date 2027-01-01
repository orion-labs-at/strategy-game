/* Ein Gefecht in festen Schritten. Gleicher Startwert und gleiche Befehle zur selben Zeit ergeben dasselbe Gefecht. */
import { GENERAL, SCHLACHT, VIERTELKAMPF, type Seite } from '../../werte/schlacht';
import { lande } from './artillerie';
import { bewege, sehe } from './bewegung';
import { karteVon, viertelNr } from './feld';
import { denke } from './general';
import { beende, melde, schiesse } from './kampf';
import { andere, gefragt, imGefecht, infanterie, sekunde, steht, takte } from './lage';
import { fuehle, raeume, viertel } from './moral';
import type { Schlacht } from './typen';
import { wende } from './wende';

/** Ein Viertel einer Sekunde. Vor und nach dem Gefecht und bei einer offenen Frage an den Spieler geschieht nichts. */
export function schritt(k: Schlacht): void {
  if (k.phase !== 'gefecht' || gefragt(k) !== null) return;
  k.takt++;
  for (const s of [0, 1] as const) if (k.generaele[s].an && k.takt % takte(GENERAL.pause) === s * 4) denke(k, s);
  sehe(k);
  schiesse(k);
  for (const v of k.verbaende) if (imGefecht(v)) bewege(k, v);
  lande(k);
  if (k.takt % takte(1) === 0) { fuehle(k); viertel(k); raeume(k); wende(k); warne(k); }
  pruefeEnde(k);
}
/** Welcher Anteil der Infanterie noch steht, und wo keine war, welcher der ganzen Seite. Die Verstärkung zählt mit, aber nicht zu dem, was am Anfang da war. */
export function kampfkraft(k: Schlacht, s: Seite): number {
  const war = (fuss: boolean): number => k.verbaende.reduce((n, v) => v.seite === s && (!fuss || v.art === 'infanterie') && !v.entsatz ? n + v.anfang : n, 0), fuss = war(true);
  return fuss ? infanterie(k, s) / fuss : k.verbaende.reduce((n, v) => v.seite === s && steht(v) ? n + v.staerke : n, 0) / war(false);
}
/** Niemand verliert aus heiterem Himmel: Vorher kommt je einmal eine Warnung. */
function warne(k: Schlacht): void {
  for (const s of [0, 1] as const) if (kampfkraft(k, s) < VIERTELKAMPF.warnt && !k.meldungen.some(e => e.was === 'schwach' && e.an === s)) melde(k, s, 'schwach');
  if (sekunde(k) === SCHLACHT.dauer - VIERTELKAMPF.schluss) melde(k, 2, 'schluss');
}
function pruefeEnde(k: Schlacht): void {
  const ziel = viertelNr(k, karteVon(k).plan.ziel);
  if (k.anteil[ziel] >= 100) return beende(k, 0, 'ziel');
  for (const s of [1, 0] as const) if (kampfkraft(k, s) < VIERTELKAMPF.weicht) return beende(k, andere(s), 'weicht');
  if (sekunde(k) >= SCHLACHT.dauer) beende(k, k.besitzer[ziel], 'zeit');
}
