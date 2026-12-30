/* Sehen und Gehen. */
import { KAMPF, SCHLACHT, TRUPPEN } from '../../werte/schlacht';
import { lade } from './artillerie';
import { rueckweg, wegNach } from './befehle';
import { aufBruecke, feldVon, freieSicht, istRad, karteVon, punkt, weit, weitZu } from './feld';
import { melde, meldeVon } from './kampf';
import { imGefecht, kaempft, sieht, takte } from './lage';
import type { Schlacht, Sichtung, Verband } from './typen';
import { feldpreis, kostenfeld, suche } from './wege';

export function sehe(k: Schlacht): void {
  const m = karteVon(k);
  for (const s of [0, 1] as const) {
    const eigene = k.verbaende.filter(v => v.seite === s && imGefecht(v)), liste = k.gesehen[s];
    for (const b of k.verbaende) if (b.seite !== s && imGefecht(b)) {
      const wer = eigene.find(a => sieht(k, a, b));
      if (!wer) continue;
      const alt = liste.find(e => e.nr === b.nr), neu: Sichtung = { nr: b.nr, art: b.art, x: b.x, y: b.y, staerke: b.staerke, takt: k.takt };
      if (alt) Object.assign(alt, neu); else { liste.push(neu); if (k.phase === 'gefecht') melde(k, s, 'gesehen', wer, m.viertel[feldVon(k, b)]); }
    }
    /* Zu alt, oder man sieht, dass dort niemand mehr steht: Dann ist die Erinnerung erledigt. */
    k.gesehen[s] = liste.filter(e => e.takt === k.takt || k.takt - e.takt <= takte(SCHLACHT.erinnerung) && !eigene.some(a => weit(a, e) <= SCHLACHT.sichtDeckung && freieSicht(k, feldVon(k, a), feldVon(k, e))));
    if (s === 0) for (const b of k.barrikaden) if (!b.bekannt) {
      const wer = eigene.find(a => m.stellen[b.stelle].some(f => weitZu(k, a, f) <= SCHLACHT.sicht && freieSicht(k, feldVon(k, a), f)));
      if (wer) { b.bekannt = true; if (k.phase === 'gefecht') melde(k, 0, 'barrikade', wer, m.viertel[m.stellen[b.stelle][0]]); }
    }
  }
}

/** Ein freier Platz mit Sicht auf denselben Gegner */
function nebenan(k: Schlacht, v: Verband, z: Verband): number[] | null {
  const b = feldVon(k, z), freunde = k.verbaende.filter(x => x !== v && x.seite === v.seite && x.steht >= 0 && imGefecht(x));
  return suche(k, feldVon(k, v), kostenfeld(k, istRad(v), v.seite), f => weitZu(k, z, f) <= KAMPF.nah && weitZu(k, z, f) >= 1.5 && freieSicht(k, f, b) && freunde.every(x => weitZu(k, x, f) >= 2));
}
export function bewege(k: Schlacht, v: Verband): void {
  v.vor = [v.x, v.y];
  if (v.art === 'artillerie' && v.befehl === 'unterstuetzen') { if (kaempft(v)) lade(k, v); return; }
  if (!v.weg.length) return;
  const stuermt = v.befehl === 'vorruecken' && kaempft(v), gegner = v.feuert >= 0 ? k.verbaende[v.feuert] : undefined;
  if (stuermt && gegner && weit(v, gegner) <= KAMPF.nah) {
    /* Am Gegner: stehen bleiben und kämpfen, aber nicht auf den Füßen des Nachbarn. */
    if (v.steht < 0) {
      if (!k.verbaende.some(x => x !== v && x.seite === v.seite && x.steht >= 0 && imGefecht(x) && weit(x, v) < 2)) v.steht = k.takt;
      else if (!v.eng) { v.eng = true; v.weg = nebenan(k, v, gegner) ?? v.weg; }
    }
    if (v.steht >= 0) return;
  } else delete v.eng;
  v.steht = -1;
  let schaffe = TRUPPEN[v.art].tempo * SCHLACHT.schritt * (stuermt && gegner ? 0.6 : v.zustand === 'flieht' ? 1.3 : 1);
  while (schaffe > 0 && v.weg.length) {
    const f = v.weg[0], preis = feldpreis(k, f, istRad(v));
    if (!preis) {
      /* Schutt, Barrikade oder eine fehlende Brücke: neuer Weg oder stehen bleiben */
      const neu = wegNach(k, v, v.ziel, v.befehl !== 'vorruecken') ?? (kaempft(v) ? null : rueckweg(k, v));
      v.weg = neu ?? [];
      if (!neu) break;
      continue;
    }
    const [x, y] = punkt(k, f), d = weit(v, { x, y }), kann = schaffe / preis;
    if (kann >= d) { v.x = x; v.y = y; v.weg.shift(); schaffe -= d * preis; } else { v.x += (x - v.x) * kann / d; v.y += (y - v.y) * kann / d; schaffe = 0; }
  }
  if (v.feuert < 0) { const [x, y] = v.vor, d = weit(v, { x, y }); if (d > 0) v.blick = [(v.x - x) / d, (v.y - y) / d]; }
  if (aufBruecke(k, feldVon(k, v)) && k.takt - v.getroffen < takte(1) && !k.meldungen.some(e => e.was === 'aufBruecke' && e.an === v.seite)) melde(k, v.seite, 'aufBruecke', v);
  if (v.weg.length) return;
  v.steht = k.takt;
  if (v.zustand === 'flieht') { v.zustand = 'geflohen'; v.feuert = -1; meldeVon(k, 'geflohen', v); }
  else if (v.befehl !== 'unterstuetzen') v.befehl = 'halten';
}
