/* Ein Gefecht in festen Schritten. Gleicher Startwert und gleiche Befehle zur selben Zeit ergeben dasselbe Gefecht. */
import { GENERAL, SCHLACHT, VIERTELKAMPF } from '../../werte/schlacht';
import { lande } from './artillerie';
import { bewege, sehe } from './bewegung';
import { karteVon, viertelNr } from './feld';
import { denke } from './general';
import { beende, schiesse } from './kampf';
import { andere, gefragt, imGefecht, infanterie, sekunde, takte } from './lage';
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
  if (k.takt % takte(1) === 0) { fuehle(k); viertel(k); raeume(k); wende(k); }
  pruefeEnde(k);
}
function pruefeEnde(k: Schlacht): void {
  const ziel = viertelNr(k, karteVon(k).plan.ziel);
  if (k.anteil[ziel] >= 100) return beende(k, 0, 'ziel');
  for (const s of [1, 0] as const) {
    const anfang = k.verbaende.reduce((n, v) => v.seite === s && v.art === 'infanterie' && !v.entsatz ? n + v.anfang : n, 0);
    if (infanterie(k, s) < anfang * VIERTELKAMPF.weicht) return beende(k, andere(s), 'weicht');
  }
  if (sekunde(k) >= SCHLACHT.dauer) beende(k, k.besitzer[ziel], 'zeit');
}
