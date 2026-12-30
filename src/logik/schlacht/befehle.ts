/* Der einzige Weg ins Gefecht, für Mensch und General. Ungültige Befehle nennen den Grund. `plane` sagt vorher, was ein Befehl auslöst. */
import { ARTILLERIE, SCHLACHT, type Seite } from '../../werte/schlacht';
import { deckt, feldVon, istRad, karteVon, punkt, umkreis, viertelVon, weitZu } from './feld';
import { gefahren, imGefecht, kaempft } from './lage';
import { plaeneFuer, uebernimm } from './plan';
import { besetzt, platz, stelleBarrikade, stelleHin } from './stellung';
import type { Befehl, Ergebnis, Schlacht, Truppenbefehl, Verband } from './typen';
import { kostenfeld, suche } from './wege';

const nein = (grund: string): { ok: false; grund: string } => ({ ok: false, grund });
const geht: Ergebnis = { ok: true };

/** `vomGeneral` ändert nur, wer den Verband danach führt. */
export function befiehl(k: Schlacht, s: Seite, b: Befehl, vomGeneral = false): Ergebnis {
  if (k.phase === 'ende') return nein('Das Gefecht ist vorbei.');
  switch (b.art) {
    case 'aufstellen': return stelleHin(k, s, b.verband, b.ziel);
    case 'barrikade': return stelleBarrikade(k, s, b.nr, b.stelle);
    case 'plan':
      if (k.phase !== 'aufstellung') return nein('Der Plan steht schon.');
      if (b.plan && !plaeneFuer(k, s).includes(b.plan)) return nein('Diesen Plan gibt es nicht.');
      grundstellung(k, s); uebernimm(k, s, { fest: b.plan ?? k.generaele[s].plan }); return geht;
    case 'los': if (k.phase !== 'aufstellung') return nein('Das Gefecht läuft schon.'); k.phase = 'gefecht'; return geht;
    case 'general': {
      const kopf = k.generaele[s];
      /* Ist noch niemand unterwegs, gilt der Plan aus der Lagebesprechung. Sonst liest er die Lage neu. */
      kopf.neu = b.an && k.phase === 'gefecht' && k.verbaende.some(v => v.seite === s && v.seit > 0); kopf.an = b.an;
      for (const v of k.verbaende) if (v.seite === s) v.eigen = false;
      return geht;
    }
    case 'antwort': {
      const w = k.wende;
      if (w?.stand !== 'frage' || w.an !== s) return nein('Es gibt gerade nichts zu entscheiden.');
      antworte(k, b.ja); return geht;
    }
    case 'aufgeben': k.ausgang = { sieger: s ? 0 : 1, durch: 'aufgabe' }; k.phase = 'ende'; for (const v of k.verbaende) v.feuert = -1; return geht;
  }
  const plan = plane(k, s, b);
  if (!plan.ok) return plan;
  for (const p of plan.wege) { setze(k, p.v, b.art, p.ziel, p.weg); p.v.eigen = !vomGeneral; }
  return geht;
}
/** Zurück auf die Plätze aus dem Stadtplan */
function grundstellung(k: Schlacht, s: Seite): void {
  const eigene = k.verbaende.filter(v => v.seite === s);
  karteVon(k).plan.seiten[s].truppen.forEach((t, i) => { const v = eigene[i]; if (v) { v.x = t.x; v.y = t.y; v.vor = [t.x, t.y]; } });
}
/** Die Antwort steht. Was daraus folgt, rechnet `wende.ts` im nächsten Schritt. */
export function antworte(k: Schlacht, ja: boolean): void { const w = k.wende!; w.stand = 'lauf'; w.ja = ja; w.seit = k.takt; }

export interface Marsch { v: Verband; ziel: number; weg: number[] }
/** Was ein Truppenbefehl auslösen würde: je Verband Ziel und Weg, oder warum es nicht geht */
export function plane(k: Schlacht, s: Seite, b: Truppenbefehl): { ok: true; wege: Marsch[] } | { ok: false; grund: string } {
  const eigene = b.verbaende.map(nr => k.verbaende[nr]).filter(v => v?.seite === s && imGefecht(v)), bereit = eigene.filter(kaempft);
  if (!eigene.length) return nein('Wähl zuerst einen Verband.');
  if (!bereit.length) return nein('Die Leute laufen gerade zurück. Lass ihnen einen Moment.');
  if (b.art === 'unterstuetzen') {
    const rohre = bereit.filter(v => v.art === 'artillerie');
    if (!rohre.length) return nein('Das kann nur die Artillerie.');
    if (b.ziel === undefined) return nein('Dafür fehlt ein Ziel.');
    const weiten = rohre.map(v => weitZu(k, v, b.ziel!)), wege = rohre.filter((_, i) => weiten[i] <= ARTILLERIE.weit && weiten[i] >= ARTILLERIE.nah).map(v => ({ v, ziel: b.ziel!, weg: [] }));
    return wege.length ? { ok: true, wege } : nein(Math.min(...weiten) < ARTILLERIE.nah ? 'Zu nah für die Geschütze.' : 'Zu weit weg für die Geschütze. Rück mit ihnen vor.');
  }
  const brauchtZiel = b.art === 'vorruecken' || b.art === 'umgehen';
  if (brauchtZiel && !(b.ziel !== undefined && b.ziel >= 0 && b.ziel < karteVon(k).felder)) return nein('Dafür fehlt ein Ziel.');
  const wege: Marsch[] = [];
  for (const v of bereit) {
    /* Wer mitgeht, macht seinen alten Platz frei. Wer schon einen neuen hat, hält ihn. */
    const belegt = [...besetzt(k, v, bereit), ...wege.map(w => w.ziel)], mitte = b.ziel ?? (b.art === 'halten' ? feldVon(k, v) : -1);
    const weg = mitte < 0 ? rueckweg(k, v, belegt) : wegNach(k, v, platz(k, v, mitte, belegt), b.art === 'umgehen' || b.art === 'zurueck');
    if (weg) wege.push({ v, ziel: weg.at(-1) ?? feldVon(k, v), weg });
  }
  if (wege.length) return { ok: true, wege };
  if (b.art === 'zurueck' && b.ziel === undefined) return nein('Hinter ihnen ist kein sicherer Platz mehr.');
  const sperre = b.ziel !== undefined && bereit.some(v => istRad(v) && suche(k, feldVon(k, v), kostenfeld(k, true, s, undefined, true), f => f === b.ziel));
  return nein(sperre ? 'Eine Barrikade sperrt den Weg. Infanterie muss sie räumen.' : 'Dorthin führt kein Weg.');
}
export function setze(k: Schlacht, v: Verband, befehl: Verband['befehl'], ziel: number, weg: number[]): void {
  if (v.ziel !== ziel || v.befehl !== befehl) v.seit = k.takt;
  v.befehl = weg.length || befehl === 'unterstuetzen' ? befehl : 'halten'; v.ziel = ziel; v.weg = weg;
  if (weg.length) v.steht = -1; else if (v.steht < 0) v.steht = k.takt;
}
export function wegNach(k: Schlacht, v: Verband, ziel: number, vorsichtig = false): number[] | null {
  /* Um eigene Leute, die irgendwo stehen, geht man herum, wenn daneben Platz ist. */
  const dazu = vorsichtig ? gefahren(k, v.seite) : new Float32Array(karteVon(k).felder);
  for (const x of k.verbaende) if (x !== v && x.seite === v.seite && x.steht >= 0 && imGefecht(x)) for (const f of umkreis(k, feldVon(k, x), 1.5)) dazu[f] += 1.5;
  return suche(k, feldVon(k, v), kostenfeld(k, istRad(v), v.seite, dazu), f => f === ziel);
}
/**
 * Zurück heißt nach hinten: in ein Haus, das kein bekannter Gegner sieht und dem keiner nahe ist, nie weiter weg vom eigenen Rand und am liebsten im eigenen Viertel.
 * Der eigene Boden darf Umweg kosten, aber nicht beliebig viel, etwa über eine Brücke im Feuer. Tiefer geht es nur, wenn dort eigener Boden ist und sonst nichts bleibt.
 */
export function rueckweg(k: Schlacht, v: Verband, belegt: readonly number[] = besetzt(k, v)): number[] | null {
  const gefahr = gefahren(k, v.seite), feinde = k.gesehen[v.seite], freunde = belegt.map(f => { const [x, y] = punkt(k, f); return { x, y }; }), kosten = kostenfeld(k, istRad(v), v.seite, gefahr), von = feldVon(k, v);
  const vor = karteVon(k).plan.seiten[v.seite].rand === 'nord' ? 1 : -1, tiefer = (f: number): boolean => (punkt(k, f)[1] - punkt(k, von)[1]) * vor > 2, meins = (f: number): boolean => k.besitzer[viertelVon(k, f)] === v.seite;
  const sicher = (f: number): boolean => !gefahr[f] && viertelVon(k, f) >= 0 && (istRad(v) || deckt(k, f)) && feinde.every(e => weitZu(k, e, f) > 8) && freunde.every(x => weitZu(k, x, f) >= 2);
  const such = (passt: (f: number) => boolean): number[] | null => suche(k, von, kosten, f => passt(f) && sicher(f)), preis = (weg: number[] | null): number => weg ? weg.reduce((s, f) => s + kosten[f], 0) : Infinity;
  const heim = such(f => meins(f) && !tiefer(f)), nah = such(f => !tiefer(f));
  return (preis(heim) <= preis(nah) + SCHLACHT.rueckzug ? heim : nah) ?? such(meins);
}
