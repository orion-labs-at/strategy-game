/* Geschütze, Einschläge und was sie in der Stadt anrichten. */
import { ARTILLERIE as A, BARRIKADE, BODEN, KAMPF, SCHADEN, SCHLACHT, TRUPPEN } from '../../werte/schlacht';
import { zufall } from '../zufall';
import { feldVon, freieSicht, karteVon, nachbar, punkt, umkreis, weitZu } from './feld';
import { imGefecht, kraft, moralfaktor, takte } from './lage';
import { buche, schaueNach, treffe, verliereMut } from './kampf';
import type { Schlacht, Verband } from './typen';
import { darfSchutt } from './wege';

/** Warum die Geschütze gerade schweigen, sonst null */
export function schweigt(k: Schlacht, v: Verband, ziel = v.ziel): 'nah' | 'weit' | 'eigene' | null {
  const d = weitZu(k, v, ziel);
  return d < A.nah ? 'nah' : d > A.weit ? 'weit' : k.verbaende.some(x => x.seite === v.seite && imGefecht(x) && weitZu(k, x, ziel) < A.schutz) ? 'eigene' : null;
}
/** Sieht jemand, wo es einschlägt? Sonst streut das Feuer weiter. */
export const hatBeobachter = (k: Schlacht, v: Verband, ziel = v.ziel): boolean => k.verbaende.some(x => x !== v && x.seite === v.seite && imGefecht(x) && weitZu(k, x, ziel) <= SCHLACHT.sicht && freieSicht(k, feldVon(k, x), ziel));

export function lade(k: Schlacht, v: Verband): void {
  if (v.steht < 0) v.steht = k.takt;
  const steht = k.takt - v.steht;
  if (steht < takte(A.bereit) || (steht - takte(A.bereit)) % takte(A.pause) || schweigt(k, v)) return;
  const m = karteVon(k), [zx, zy] = punkt(k, v.ziel), ein = Math.min(1, (k.takt - Math.max(v.seit, v.steht)) / takte(A.einschuss)), streu = hatBeobachter(k, v) ? A.streu + (A.genau - A.streu) * ein : A.blind;
  for (let i = 0; i < A.granaten; i++) {
    const x = Math.round(zx + (zufall(k) * 2 - 1) * streu), y = Math.round(zy + (zufall(k) * 2 - 1) * streu);
    if (x >= 0 && x < m.breite && y >= 0 && y < m.hoehe) k.granaten.push({ feld: y * m.breite + x, takt: k.takt + takte(A.flug) + i * 2, von: v.nr });
  }
  schaueNach(v, { x: zx, y: zy }); v.schuss = k.takt; v.salven = (v.salven ?? 0) + 1;
}
export function lande(k: Schlacht): void {
  for (const e of k.granaten) if (!e.fertig && e.takt <= k.takt) {
    e.fertig = true;
    const von = k.verbaende[e.von], m = karteVon(k), [x, y] = punkt(k, e.feld), kraftVon = TRUPPEN.artillerie.angriff * moralfaktor(von) * von.staerke / 100;
    const mitte = m.haus[e.feld], rundum = new Set([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => nachbar(m, e.feld, dx, dy)).filter(n => n >= 0).map(n => m.haus[n]).filter(h => h >= 0 && h !== mitte));
    if (mitte >= 0) beschaedige(k, mitte, A.gebaeude, e.feld);
    for (const h of rundum) beschaedige(k, h, A.gebaeude / 3, e.feld);
    for (const b of k.barrikaden) if (m.stellen[b.stelle].some(f => weitZu(k, { x, y }, f) <= 1)) raeumeAb(k, b.stelle, BARRIKADE.treffer);
    for (const v of k.verbaende) if (imGefecht(v)) {
      const d = weitZu(k, v, e.feld), nah = d <= 1 ? 1 : d <= 2 ? 0.6 : d <= 3 ? 0.3 : 0;
      if (!nah) continue;
      const w = KAMPF.feuer * A.wirkung * A.pause / A.granaten * kraftVon / kraft(k, v).gesamt * nah;
      v.beschossen = k.takt; verliereMut(v, A.moral * nah);
      if (v.seite !== von.seite) buche(k, von.seite, 'artillerie', Math.min(w, v.staerke));
      treffe(k, v, w);
    }
  }
  if (k.granaten.some(e => k.takt - e.takt > takte(SCHLACHT.spuren))) k.granaten = k.granaten.filter(e => k.takt - e.takt <= takte(SCHLACHT.spuren));
  if (k.einstuerze.some(e => k.takt - e.takt > takte(SCHLACHT.spuren))) k.einstuerze = k.einstuerze.filter(e => k.takt - e.takt <= takte(SCHLACHT.spuren));
}
/** Nimmt einer Barrikade etwas weg. Bei 0 ist die Straße frei. */
export function raeumeAb(k: Schlacht, stelle: number, wieviel: number): void {
  const b = k.barrikaden.find(x => x.stelle === stelle);
  if (!b || (b.heil -= wieviel) > 0) return;
  k.barrikaden = k.barrikaden.filter(x => x !== b);
  k.einstuerze.push({ was: 'barrikade', nr: stelle, feld: karteVon(k).stellen[stelle][0], takt: k.takt });
}
/** Häuser stürzen bei 100 ein. Der Schutt fällt auf eine Straße daneben und sperrt sie für Panzer und Geschütze. */
function beschaedige(k: Schlacht, nr: number, wieviel: number, wo: number): void {
  const m = karteVon(k), h = m.haeuser[nr], vorher = k.haeuser[nr];
  if (vorher >= SCHADEN.ruine) return;
  const neu = Math.min(m.fuss[h.felder[0]] ? SCHADEN.ruine : SCHADEN.wahrzeichen, vorher + wieviel * (BODEN[h.zeichen].haus ?? 0));
  k.haeuser[nr] = neu;
  if (h.viertel >= 0) k.opfer += (neu - vorher) / 100 * m.plan.viertel[h.viertel].dichte * SCHADEN.bewohner * h.felder.length;
  if (neu < SCHADEN.ruine) return;
  k.einstuerze.push({ was: 'haus', nr, feld: wo, takt: k.takt });
  const daneben = [...new Set(h.felder.flatMap(f => umkreis(k, f, 1)))].sort((a, b) => a - b);
  for (let i = daneben.length && Math.floor(zufall(k) * daneben.length), n = 0; n < daneben.length; n++, i = (i + 1) % daneben.length) if (darfSchutt(k, daneben[i])) { k.schutt.push(daneben[i]); return; }
}
