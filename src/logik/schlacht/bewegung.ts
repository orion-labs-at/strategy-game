/* Sehen und Gehen. */
import { KAMPF, SCHLACHT, TRUPPEN, type Seite } from '../../werte/schlacht';
import { lade } from './artillerie';
import { rueckweg, wegNach } from './befehle';
import { aufBruecke, feldVon, freieSicht, istRad, karteVon, punkt, weit, weitZu } from './feld';
import { melde, nimmHeraus } from './kampf';
import { imGefecht, istSichtbar, kaempft, sieht, takte } from './lage';
import { platz } from './stellung';
import type { Schlacht, Sichtung, Verband } from './typen';
import { feldpreis, kostenfeld, suche } from './wege';

/** So viele Felder liegen zwischen zwei Verbänden, die stehen */
const ABSTAND = 2;

/** Dass in einem Viertel Gegner sind, sagt der Funk nicht dauernd. */
const neuHier = (k: Schlacht, s: Seite, viertel: number): boolean => !k.meldungen.some(e => e.was === 'gesehen' && e.an === s && e.viertel === viertel && k.takt - e.takt < takte(SCHLACHT.erinnert));
export function sehe(k: Schlacht): void {
  const m = karteVon(k);
  for (const s of [0, 1] as const) {
    const eigene = k.verbaende.filter(v => v.seite === s && imGefecht(v)), liste = k.gesehen[s];
    for (const b of k.verbaende) if (b.seite !== s && imGefecht(b)) {
      const wer = eigene.find(a => sieht(k, a, b));
      if (!wer) continue;
      const alt = liste.find(e => e.nr === b.nr), neu: Sichtung = { nr: b.nr, art: b.art, x: b.x, y: b.y, staerke: b.staerke, takt: k.takt };
      if (alt) Object.assign(alt, neu); else { liste.push(neu); if (k.phase === 'gefecht' && neuHier(k, s, m.viertel[feldVon(k, b)])) melde(k, s, 'gesehen', wer, m.viertel[feldVon(k, b)]); }
    }
    /* Zu alt, oder man sieht, dass dort niemand mehr steht: Dann ist die Erinnerung erledigt. */
    k.gesehen[s] = liste.filter(e => e.takt === k.takt || k.takt - e.takt <= takte(SCHLACHT.erinnerung) && !eigene.some(a => weit(a, e) <= SCHLACHT.sichtDeckung && freieSicht(k, feldVon(k, a), feldVon(k, e))));
    if (s === 0) for (const b of k.barrikaden) if (!b.bekannt) {
      const wer = eigene.find(a => m.stellen[b.stelle].some(f => weitZu(k, a, f) <= SCHLACHT.sicht && freieSicht(k, feldVon(k, a), f)));
      if (wer) { b.bekannt = true; if (k.phase === 'gefecht') melde(k, 0, 'barrikade', wer, m.viertel[m.stellen[b.stelle][0]]); }
    }
  }
}

/** Wo eigene Leute stehen oder gleich stehen: Wer selbst gerade ausweicht, hält seinen neuen Platz schon frei. */
const plaetze = (k: Schlacht, v: Verband): number[] => k.verbaende.filter(x => x !== v && x.seite === v.seite && imGefecht(x) && (x.steht >= 0 || x.eng && x.weg.length)).map(x => x.steht >= 0 ? feldVon(k, x) : x.weg.at(-1)!);
const freiFuer = (k: Schlacht, f: number, belegt: readonly number[]): boolean => { const [x, y] = punkt(k, f); return belegt.every(b => weitZu(k, { x, y }, b) >= ABSTAND); };
/** Ein freier Platz mit Sicht auf denselben Gegner */
function nebenan(k: Schlacht, v: Verband, z: Verband): number[] | null {
  const b = feldVon(k, z), belegt = plaetze(k, v);
  return suche(k, feldVon(k, v), kostenfeld(k, istRad(v), v.seite), f => weitZu(k, z, f) <= KAMPF.nah && weitZu(k, z, f) >= 1.5 && freieSicht(k, f, b) && freiFuer(k, f, belegt));
}
/** Geht jemand von den eigenen Leuten dicht vor ihm her, in dieselbe Richtung? Dann bleibt er dahinter, statt durch ihn hindurchzulaufen. */
const laeuftAuf = (k: Schlacht, v: Verband): boolean => {
  const [zx, zy] = punkt(k, v.weg[0]), hx = zx - v.x, hy = zy - v.y;
  return k.verbaende.some(x => {
    if (x === v || x.seite !== v.seite || x.steht >= 0 || !imGefecht(x) || weit(x, v) >= SCHLACHT.kolonne) return false;
    const voraus = (x.x - v.x) * hx + (x.y - v.y) * hy;
    return (x.x - x.vor[0]) * hx + (x.y - x.vor[1]) * hy > 0 && (voraus > 0.01 || voraus > -0.01 && x.nr < v.nr);
  });
};
export function bewege(k: Schlacht, v: Verband): void {
  v.vor = [v.x, v.y];
  if (v.art === 'artillerie' && v.befehl === 'unterstuetzen') { if (kaempft(v)) lade(k, v); return; }
  if (!v.weg.length) return;
  const stuermt = v.befehl === 'vorruecken' && kaempft(v), gegner = v.feuert >= 0 ? k.verbaende[v.feuert] : undefined;
  if (stuermt && gegner && weit(v, gegner) <= KAMPF.nah) {
    /* Am Gegner: stehen bleiben und kämpfen, aber nicht auf den Füßen des Nachbarn. */
    if (v.steht < 0) {
      if (!k.verbaende.some(x => x !== v && x.seite === v.seite && x.steht >= 0 && imGefecht(x) && weit(x, v) < ABSTAND)) v.steht = k.takt;
      else if (!v.eng) { v.eng = true; v.weg = nebenan(k, v, gegner) ?? v.weg; }
    }
    if (v.steht >= 0) return;
  } else delete v.eng;
  v.steht = -1;
  let schaffe = TRUPPEN[v.art].tempo * SCHLACHT.schritt * (stuermt && gegner ? 0.6 : v.zustand === 'flieht' ? 1.3 : kaempft(v) && laeuftAuf(k, v) ? 0.4 : 1);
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
  /* Steht dort inzwischen ein anderer, sucht er sich den nächsten freien Platz. */
  if (kaempft(v) && !freiFuer(k, feldVon(k, v), plaetze(k, v))) {
    const f = platz(k, v, feldVon(k, v)), weg = freiFuer(k, f, plaetze(k, v)) ? wegNach(k, v, f) : null;
    if (weg?.length) { v.weg = weg; v.ziel = f; return; }
  }
  /* Angekommen, aber der Gegner am Ziel sitzt um die Ecke: weiter bis zu einem Platz, von dem aus man ihn sieht. */
  if (stuermt && !gegner) {
    const z = k.verbaende.find(x => x.seite !== v.seite && istSichtbar(k, v.seite, x.nr) && weitZu(k, x, v.ziel) <= SCHLACHT.anschluss && !freieSicht(k, feldVon(k, v), feldVon(k, x))), weg = z && nebenan(k, v, z);
    if (weg?.length) { v.weg = weg; return; }
  }
  v.steht = k.takt;
  if (v.zustand === 'flieht') nimmHeraus(k, v, 'geflohen', 'geflohen');
  else if (v.befehl !== 'unterstuetzen') v.befehl = 'halten';
}
