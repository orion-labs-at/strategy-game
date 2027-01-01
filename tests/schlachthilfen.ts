/* Spielweisen und Messungen für die Stadtschlacht. Die Skripte geben nur Befehle, wie ein Mensch es täte. */
import { befiehl, naechsterSchritt, neueSchlacht, schritt, type Befehl, type Gefechtsauftrag, type Schlacht, type Verband } from '../src/logik/schlacht';
import { aufBruecke, deckt, feldVon, karteVon, ort, punkt, umkreis, viertelNr, viertelVon, weit, weitZu } from '../src/logik/schlacht/feld';
import { imGefecht, kaempft, sekunde, takte } from '../src/logik/schlacht/lage';
import { ARTILLERIE, type Seite } from '../src/werte/schlacht';

/** Wird vor jedem Schritt gerufen. Das Gedächtnis `m` gehört dem Skript. */
type Skript = (k: Schlacht, s: Seite, m: Merker) => void;
interface Merker { etappe: number; seit: number; sturm: boolean; feuer?: number; ziel?: number; schon?: Map<number, number>; granaten?: Map<number, number[]> }
/** Wie viele Befehle der Angreifer in diesem Gefecht gab, und wie viele der Verteidiger, der selbst führt */
export const befehle = new WeakMap<Schlacht, number>();
const gib = (k: Schlacht, s: Seite, b: Befehl): boolean => { if (s === 0 || k.generaele[0].an) befehle.set(k, (befehle.get(k) ?? 0) + 1); return befiehl(k, s, b).ok; };

const ziele = (k: Schlacht, v: Verband, o: string): boolean => kaempft(v) && v.befehl === 'halten' && !v.weg.length && v.feuert < 0 && weitZu(k, v, ort(k, o)) > 4;
/** Wege, Plätze für die Artillerie und wo man am Ende noch sucht. Jede Stadt hat ihre eigenen. */
interface Ortskunde { gut: readonly string[]; kurz: readonly string[]; tor: readonly string[]; rohre: readonly string[]; platz: (k: Schlacht, uhu: Verband, feld: number) => string; suche: readonly string[]; igel: readonly string[]; sperre: readonly string[]; /** Was der Verteidiger nicht verlieren darf, bevor es um das Ziel geht */ wichtig: string }
const ORTSKUNDE: Readonly<Record<string, Ortskunde>> = {
  wien: { gut: ['hafen', 'werk', 'halle', 'dom'], kurz: ['nordufer', 'brueckenkopf', 'dom'], tor: ['hafen', 'werk', 'tor', 'dom'], rohre: ['anger', 'kai'], platz: (_, uhu) => uhu.y < 9 ? 'anger' : 'kai', suche: ['dom', 'brueckenkopf', 'suedtor', 'burg', 'dom'],
    igel: ['dom', 'domost', 'suedtor', 'brueckenkopf'], sperre: ['werk', 'werk', 'tor', 'tor'], wichtig: 'halle' },
  dreiwasser: { gut: ['anger', 'speicher', 'nordtor', 'zollamt'], kurz: ['anger', 'nordtor', 'zollamt'], tor: ['chaussee', 'gasthof', 'ufer', 'brueckenkopf', 'zollamt'], rohre: ['wiese', 'anger', 'chaussee'],
    platz: (k, uhu, feld) => ['wiese', 'anger', 'chaussee'].find(o => { const [x, y] = punkt(k, ort(k, o)); return weitZu(k, { x, y }, feld) <= ARTILLERIE.weit && weitZu(k, uhu, ort(k, o)) > 1; }) ?? 'anger', suche: ['zollamt', 'nordtor', 'markt', 'osttor', 'brueckenkopf'],
    igel: ['zollamt', 'nordtor', 'markt', 'brueckenkopf'], sperre: ['speicher', 'speicher', 'nordtor', 'nordtor'], wichtig: 'brueckenkopf' },
};
const hier = (k: Schlacht): Ortskunde => ORTSKUNDE[k.stadt];
const fuss = (k: Schlacht): Verband[] => k.verbaende.filter(v => v.seite === 0 && v.art !== 'artillerie' && kaempft(v));
/** Die Artillerie des Angreifers, solange sie schießen kann */
const rohre = (k: Schlacht): Verband | undefined => k.verbaende.find(v => v.seite === 0 && v.art === 'artillerie' && kaempft(v));

/** Der gute Plan: alle auf einem Weg, vor jedem Haus kurz sammeln, die Artillerie wirken lassen, dann zusammen vor. Wer wankt, geht zurück. Läuft die Zeit davon, geradewegs zum Dom. */
const planmaessig = (art: 'gut' | 'kurz' | 'tor'): Skript => (k, s, m) => {
  if (k.takt % takte(2)) return;
  const weg = hier(k)[art], { breite } = karteVon(k);
  const alle = fuss(k), uhu = rohre(k);
  if (!alle.length) return;
  if (sekunde(k) > 270 && !m.sturm) m.etappe = weg.length - 1;
  const o = ort(k, weg[m.etappe]), feinde = k.gesehen[s].filter(f => f.art !== 'artillerie' && alle.some(v => weit(v, f) < 13) && (weitZu(k, f, o) < 10 || k.takt - f.takt < takte(5) && alle.some(v => weit(v, f) < 7)));
  const ziel = feinde.find(f => alle.every(v => weit(v, f) >= ARTILLERIE.schutz)), feld = ziel ? feldVon(k, ziel) : !feinde.length && !m.etappe ? ort(k, weg[1]) : -1;
  if (uhu && feld >= 0) {
    if (weitZu(k, uhu, feld) > ARTILLERIE.weit) { if (!uhu.weg.length) gib(k, s, { art: 'vorruecken', verbaende: [uhu.nr], ziel: ort(k, hier(k).platz(k, uhu, feld)) }); }
    else if (uhu.befehl !== 'unterstuetzen' || weitZu(k, { x: feld % breite, y: Math.floor(feld / breite) }, uhu.ziel) > 3) gib(k, s, { art: 'unterstuetzen', verbaende: [uhu.nr], ziel: feld });
  } else if (uhu && !feinde.length && uhu.befehl === 'unterstuetzen') gib(k, s, { art: 'halten', verbaende: [uhu.nr] });
  if (!feinde.length) {
    m.seit = k.takt; m.sturm = false;
    if (m.etappe < weg.length - 1 && alle.filter(v => weitZu(k, v, o) < 7).length >= alle.length * 0.8) m.etappe++;
    /* Am Ende sucht er im ganzen Viertel, wer noch da ist. */
    alle.forEach((v, i) => { const hin = ort(k, m.etappe < weg.length - 1 ? weg[m.etappe] : hier(k).suche[i % hier(k).suche.length]); if (weitZu(k, v, hin) > 4 && !v.weg.length) gib(k, s, { art: 'vorruecken', verbaende: [v.nr], ziel: hin }); });
    return;
  }
  const frisch = alle.filter(v => v.moral > 44).reduce((n, v) => n + v.staerke, 0), dort = feinde.reduce((n, f) => n + f.staerke, 0), warte = k.takt - m.seit, z = [...feinde].sort((a, b) => weit(alle[0], a) - weit(alle[0], b))[0];
  if (!m.sturm && (warte > takte(10) && frisch > 2.4 * dort || warte > takte(45))) { m.sturm = true; m.seit = k.takt; }
  if (m.sturm && frisch < dort) { m.sturm = false; m.seit = k.takt; }
  for (const v of alle) {
    if (v.moral < 40 && k.takt - v.getroffen < 12) gib(k, s, { art: 'zurueck', verbaende: [v.nr] });
    else if (m.sturm) { if (v.befehl !== 'vorruecken' && v.feuert < 0 && v.moral > 46) gib(k, s, { art: 'vorruecken', verbaende: [v.nr], ziel: feldVon(k, z) }); }
    else if (v.befehl === 'vorruecken' && weit(v, z) < 9) gib(k, s, { art: 'halten', verbaende: [v.nr] });
  }
};
/**
 * Wie ein Mensch, der den Plan aus der Lagebesprechung nachspielt: alle zusammen zum nächsten Ort, sammeln, die Artillerie dorthin schießen lassen, wohin es weitergeht, nach 40 Sekunden alle los.
 * Er schaut einmal je Sekunde hin, rettet niemanden einzeln und kommt mit rund zehn Befehlen aus.
 */
const skizze = (art: 'gut' | 'kurz'): Skript => (k, s, m) => {
  if (k.takt % takte(1)) return;
  const weg = hier(k)[art], rohrplaetze = art === 'gut' ? hier(k).rohre : hier(k).rohre.slice(-1);
  const alle = fuss(k), uhu = rohre(k), t = sekunde(k), hin = (o: string): void => { gib(k, s, { art: 'vorruecken', verbaende: alle.filter(v => v.moral >= 30).map(v => v.nr), ziel: ort(k, o) }); m.seit = k.takt; };
  const schiess = (feld: number): void => {
    if (!uhu || gib(k, s, { art: 'unterstuetzen', verbaende: [uhu.nr], ziel: feld })) return;
    const [x, y] = punkt(k, feld), platz = rohrplaetze.map(o => ort(k, o)).find(f => weitZu(k, { x, y }, f) <= ARTILLERIE.weit);
    if (platz !== undefined) { gib(k, s, { art: 'vorruecken', verbaende: [uhu.nr], ziel: platz }); m.ziel = feld; }
  };
  if (!alle.length) return;
  if (m.ziel !== undefined && uhu?.befehl === 'halten' && !uhu.weg.length) { const feld = m.ziel; delete m.ziel; schiess(feld); }
  if (!m.seit) { if (t < 3) return; hin(weg[0]); schiess(ort(k, weg[1])); return; }
  const letzte = m.etappe >= weg.length - 1, o = ort(k, weg[m.etappe]);
  if (letzte) { if (k.takt - m.seit > takte(60) && alle.some(v => !v.weg.length && v.feuert < 0 && weitZu(k, v, o) > 5)) hin(weg[m.etappe]); return; }
  if (m.feuer === undefined) {
    const da = alle.filter(v => !v.weg.length && weitZu(k, v, o) < 8).length >= alle.length * 0.7, wartet = k.takt - m.seit;
    if (!(da && (wartet > takte(40) || !alle.some(v => v.feuert >= 0))) && wartet < takte(110)) return;
    const n = ort(k, weg[m.etappe + 1]), z = k.gesehen[s].filter(e => e.art !== 'artillerie' && k.takt - e.takt < takte(20) && weitZu(k, e, n) < 13).sort((a, b) => weitZu(k, a, n) - weitZu(k, b, n))[0];
    m.feuer = k.takt; schiess(z ? feldVon(k, z) : n);
  } else if (k.takt - m.feuer >= takte(40)) { delete m.feuer; m.etappe++; hin(weg[m.etappe]); }
};
const schickeHin = (k: Schlacht, s: Seite, o: string): void => { const los = fuss(k).filter(v => ziele(k, v, o)); if (los.length) gib(k, s, { art: 'vorruecken', verbaende: los.map(v => v.nr), ziel: ort(k, o) }); };
const verteile = (k: Schlacht, s: Seite, orte: readonly string[]): void => { if (k.takt % takte(5) === 0) k.verbaende.filter(v => v.seite === s).slice(0, orte.length).forEach((v, i) => { if (ziele(k, v, orte[i])) gib(k, s, { art: 'umgehen', verbaende: [v.nr], ziel: ort(k, orte[i]) }); }); };
/**
 * Verteidiger, der vernünftig führt: Er schaut alle 4 Sekunden hin und gibt dann höchstens einen Befehl, demselben Verband frühestens nach 12 Sekunden wieder. Er weiß nur, was seine Seite weiß.
 * Wer wankt, geht zurück. Wer unter Granaten sitzt, wechselt das Haus. Wer nichts zu tun hat, hilft am Bahnhof, in der Altstadt oder dem, der allein gegen mehrere steht.
 */
const fuehrt: Skript = (k, s, m) => {
  const schon = m.schon ??= new Map(), granaten = m.granaten ??= new Map();
  for (const v of k.verbaende) if (v.seite === s && v.beschossen === k.takt) granaten.set(v.nr, [...granaten.get(v.nr) ?? [], k.takt].filter(t => k.takt - t < takte(12)));
  if (k.takt < m.seit) return;
  m.seit = k.takt + takte(4);
  const leute = k.verbaende.filter(v => v.seite === s && kaempft(v)), { plan } = karteVon(k), kern = viertelNr(k, plan.ziel), halle = ort(k, hier(k).wichtig), feinde = k.gesehen[s].filter(e => e.art !== 'artillerie' && k.takt - e.takt < takte(20));
  const um = (o: { x: number; y: number }, r: number): number => feinde.filter(e => weit(e, o) <= r).length, wohin = (v: Verband): { x: number; y: number } => ({ x: punkt(k, v.ziel)[0], y: punkt(k, v.ziel)[1] }), nah = (v: Verband, f: number, r: number): boolean => weitZu(k, v, f) < r || v.weg.length > 0 && weitZu(k, wohin(v), f) < r;
  const darf = (v: Verband): boolean => k.takt - (schon.get(v.nr) ?? -999) > takte(12), schick = (art: 'zurueck' | 'umgehen', v: Verband | undefined, ziel?: number): boolean => { if (!v || !gib(k, s, { art, verbaende: [v.nr], ziel })) return false; schon.set(v.nr, k.takt); return true; };
  if (k.anteil[kern] <= 60 && schick('zurueck', leute.filter(v => v.moral < 42 && k.takt - Math.max(v.getroffen, v.beschossen) < takte(3) && v.befehl !== 'zurueck' && darf(v)).sort((a, b) => a.moral - b.moral)[0])) return;
  for (const v of leute) if (!v.weg.length && (granaten.get(v.nr) ?? []).filter((t: number) => k.takt - t < takte(12)).length >= 3 && !um(v, 6.5) && darf(v)) {
    const f = umkreis(k, feldVon(k, v), 8).find(f => deckt(k, f) && karteVon(k).fuss[f] && weitZu(k, v, f) >= 5 && k.besitzer[viertelVon(k, f)] === s && punkt(k, f)[1] >= v.y - 1 && leute.every(x => x === v || weitZu(k, x, f) >= 3) && !aufBruecke(k, f));
    if (f !== undefined && schick('umgehen', v, f)) { granaten.delete(v.nr); return; }
  }
  const frei = leute.filter(v => !v.weg.length && v.feuert < 0 && k.takt - v.getroffen > takte(5) && v.moral >= 48 && darf(v) && !um(v, 9)), naechster = (f: number, ab: number): Verband | undefined => frei.filter(v => weitZu(k, v, f) > ab).sort((a, b) => weitZu(k, a, f) - weitZu(k, b, f))[0];
  /* Fällt in Wien der Bahnhof, sind alle abgeschnitten. In Dreiwasser kommt man über die Brücke von der Seite. */
  if (feinde.filter(e => viertelVon(k, feldVon(k, e)) === viertelNr(k, plan.gleis.viertel) || weitZu(k, e, halle) <= 14).length >= 2 && k.anteil[kern] < 5 && leute.length > 2 && leute.filter(v => nah(v, halle, 9)).length < 3 && schick('umgehen', naechster(halle, 9), halle)) return;
  const drin = feinde.find(e => viertelVon(k, feldVon(k, e)) === kern), dort = drin ? feldVon(k, drin) : ort(k, plan.kern);
  if ((k.anteil[kern] > 5 || drin) && schick('umgehen', naechster(dort, 6), dort)) return;
  for (const h of leute.filter(v => v.feuert >= 0 && um(v, 8) >= 2).sort((a, b) => um(b, 8) - um(a, 8) || a.nr - b.nr)) {
    if (leute.some(x => x !== h && nah(x, feldVon(k, h), 7))) continue;
    if (schick('umgehen', frei.filter(v => v !== h && weit(v, h) >= 7 && weit(v, h) <= 25).sort((a, b) => weit(a, h) - weit(b, h))[0], feldVon(k, h))) return;
  }
};
export const SPIELWEISEN: Readonly<Record<string, Skript | null>> = {
  general: null,
  nichts: () => {},
  /** Gibt gleich auf */
  aufgabe: (k, s) => { gib(k, s, { art: 'aufgeben' }); },
  /** Alle fünf ohne Pause auf kurzem Weg zum Ziel, ohne Artillerie */
  frontal: (k, s) => { if (k.takt % takte(5) === 0) schickeHin(k, s, karteVon(k).plan.kern); },
  /** Dasselbe auf dem guten Weg: ohne Artillerie, ohne zu sammeln */
  blind: (k, s, m) => { if (k.takt % takte(5)) return; const weg = hier(k).gut, alle = fuss(k); if (m.etappe < 3 && alle.some(v => weitZu(k, v, ort(k, weg[m.etappe])) < 5)) m.etappe++; schickeHin(k, s, weg[m.etappe]); },
  /** Schießen lassen bis zur fünften Minute, dann alle hinüber */
  beschuss: (k, s, m) => {
    if (k.takt % takte(5)) return;
    const uhu = rohre(k), z = k.gesehen[s].find(e => e.art !== 'artillerie'), feld = z ? feldVon(k, z) : ort(k, hier(k).kurz[1]);
    if (uhu && uhu.ziel !== feld && !uhu.weg.length) gib(k, s, weitZu(k, uhu, feld) > ARTILLERIE.weit ? { art: 'vorruecken', verbaende: [uhu.nr], ziel: ort(k, hier(k).rohre[1]) } : { art: 'unterstuetzen', verbaende: [uhu.nr], ziel: feld });
    if (sekunde(k) > 300) SPIELWEISEN.frontal!(k, s, m);
  },
  aussen: planmaessig('gut'),
  /** Derselbe gute Plan, aber durch das Tor statt über den Bahnhof */
  tor: planmaessig('tor'),
  mitte: planmaessig('kurz'),
  /** Den vorgeschlagenen Plan nachgespielt */
  skizzeAussen: skizze('gut'),
  /** Nur der Knopf „Nach Plan“. Wer drückt, braucht dafür zwei bis zwölf Sekunden, bei jedem Startwert und jedem Schritt andere. */
  knopf: (k, s, m) => {
    if (k.takt % takte(1)) return;
    const p = naechsterSchritt(k, s);
    if (!p?.befehle.length) { delete m.feuer; return; }
    m.feuer ??= k.takt + takte(2 + (k.startwert * 7 + m.etappe * 5) % 11);
    if (k.takt < m.feuer) return;
    delete m.feuer; m.etappe++; for (const b of p.befehle) gib(k, s, b);
  },
  /** Den Plan über die Brücke genauso nachgespielt */
  skizzeBruecke: skizze('kurz'),
  fuehrt,
  /** Verteidiger: alle vier ins Zielviertel und nie wieder hinaus */
  igel: (k, s) => verteile(k, s, hier(k).igel),
  /** Verteidiger: alle vier auf dem guten Weg. Wer dort kommt, läuft hinein, der andere Weg steht offen. */
  sperre: (k, s) => verteile(k, s, hier(k).sperre),
};
export interface Partie { stadt?: string; a?: string; b?: string; truppen?: Gefechtsauftrag['truppen']; ohneZug?: true; plaene?: Gefechtsauftrag['plaene']; zeige?: (k: Schlacht) => void }
/** Spielt ein Gefecht zu Ende. `a` greift an, `b` verteidigt. Wer nichts Eigenes hat, wird vom General geführt. */
export function spiele(startwert: number, { stadt, a = 'general', b = 'general', plaene, truppen, ohneZug, zeige }: Partie = {}): Schlacht {
  const k = neueSchlacht({ startwert, stadt, truppen, ohneZug, plaene }), skripte = [SPIELWEISEN[a], SPIELWEISEN[b]] as const, merker = [0, 1].map((): Merker => ({ etappe: 0, seit: 0, sturm: false }));
  for (const s of [0, 1] as const) if (skripte[s]) befiehl(k, s, { art: 'general', an: false });
  befiehl(k, 0, { art: 'los' });
  while (k.phase === 'gefecht') {
    for (const s of [0, 1] as const) { skripte[s]?.(k, s, merker[s]); if (k.wende?.stand === 'frage' && k.wende.an === s && skripte[s]) befiehl(k, s, { art: 'antwort', ja: s === 0 || k.wende.art === 'sprengung' }); }
    schritt(k); zeige?.(k);
  }
  return k;
}
export const reihe = (n: number, partie: Partie = {}, ab = 1): Schlacht[] => Array.from({ length: n }, (_, i) => spiele(ab + i, partie));
export const siegquote = (l: readonly Schlacht[]): number => Math.round(100 * l.filter(k => k.ausgang!.sieger === 0).length / l.length);
/** Verlorene Punkte Stärke, Gefangene ganz */
export const verluste = (k: Schlacht, s: Seite): number => k.verbaende.filter(v => v.seite === s).reduce((n, v) => n + v.anfang - (v.zustand === 'ergeben' || v.zustand === 'aufgerieben' ? 0 : v.staerke), 0);

/* ---------- Wirkt der General dumm? ---------- */

export interface Auffaellig { startwert: number; sekunde: number; verband: string; was: 'pendelt' | 'zappelt' | 'untaetig' | 'allein' | 'schaut zu'; mehr: string }
/** Beobachtet ein Gefecht Schritt für Schritt: Wer läuft hin und her, wer steht untätig im Feuer, wer stürmt allein gegen mehrere? */
export function beobachte(startwert: number, seite: Seite, partie: Partie = {}): { k: Schlacht; auffaellig: Auffaellig[]; entscheidungen: number[] } {
  const auffaellig: Auffaellig[] = [], entscheidungen: number[] = [], spur = new Map<number, { x: number; y: number; muss: boolean }[]>(), still = new Map<number, number>(), zusehen = new Map<number, number>(), allein = new Map<number, number>(), zuletzt = new Map<number, string>(), wechsel = new Map<number, { takt: number; befehl: string; x: number; y: number }[]>();
  const k = spiele(startwert, { ...partie, zeige: k => {
    for (const v of k.verbaende) if (v.seite === seite && imGefecht(v)) {
      const sage = (was: Auffaellig['was'], mehr: string): void => { auffaellig.push({ startwert, sekunde: sekunde(k), verband: v.name, was, mehr }); };
      /* Neuer Befehl mit anderem Ziel: Hier wurde etwas entschieden. */
      const befehl = `${v.befehl}:${v.ziel}`;
      if (kaempft(v) && v.seit === k.takt && befehl !== zuletzt.get(v.nr) && (v.weg.length > 3 || v.befehl === 'unterstuetzen' || v.befehl === 'halten')) entscheidungen.push(sekunde(k));
      /* Zappeln: viermal in 20 Sekunden etwas anderes tun oder an einen anderen Ort sollen */
      const w = wechsel.get(v.nr) ?? [], neu = { takt: k.takt, befehl: v.befehl, x: punkt(k, v.ziel)[0], y: punkt(k, v.ziel)[1] }, alt = w.at(-1);
      if (kaempft(v) && (v.weg.length || v.befehl === 'unterstuetzen') && (!alt || alt.befehl !== v.befehl || weit(alt, neu) > 4)) w.push(neu);
      while (w.length > 4 || w.length > 1 && k.takt - w[0].takt > takte(20)) w.shift();
      if (w.length === 4) { sage('zappelt', w.map(e => `${e.befehl} ${e.x},${e.y}`).join(' | ')); w.splice(0, 3); }
      wechsel.set(v.nr, w);
      zuletzt.set(v.nr, befehl);
      /* Untätig: seit 15 Sekunden getroffen, ohne zu schießen, zu gehen oder Deckung zu haben */
      const imFeuer = k.takt - Math.max(v.getroffen, v.beschossen) < takte(2), tut = v.feuert >= 0 || v.weg.length > 0 || !kaempft(v) || v.art === 'artillerie' && v.befehl === 'unterstuetzen', n = imFeuer && !tut ? (still.get(v.nr) ?? 0) + 1 : 0;
      still.set(v.nr, n);
      if (n === takte(12)) sage('untaetig', `steht seit 12 s im Feuer, Moral ${Math.round(v.moral)}`);
      /* Schaut zu: steht seit 40 Sekunden frisch und ohne Schuss, während keine 16 Felder weiter eigene Leute getroffen werden */
      const nebenan = v.art !== 'artillerie' && !tut && !imFeuer && v.staerke > 50 && v.moral >= 48 && k.verbaende.some(e => e !== v && e.seite === seite && kaempft(e) && weit(e, v) < 16 && k.takt - e.getroffen < takte(4)), z = nebenan ? (zusehen.get(v.nr) ?? 0) + 1 : 0;
      zusehen.set(v.nr, z);
      if (z === takte(40)) sage('schaut zu', `steht 40 s in (${Math.round(v.x)}, ${Math.round(v.y)}), Stärke ${Math.round(v.staerke)}`);
      /* Allein: greift an, wo mindestens zwei Gegner in Reichweite stehen und kein Freund näher als zehn Felder ist */
      const feinde = k.verbaende.filter(e => e.seite !== seite && kaempft(e) && e.feuert === v.nr).length, freunde = k.verbaende.filter(e => e !== v && e.seite === seite && imGefecht(e) && e.art !== 'artillerie' && weit(e, v) < 10).length;
      const a = v.befehl === 'vorruecken' && kaempft(v) && feinde > 1 && !freunde ? (allein.get(v.nr) ?? 0) + 1 : 0;
      allein.set(v.nr, a);
      if (a === takte(8)) sage('allein', `stürmt allein gegen ${feinde}, Stärke ${Math.round(v.staerke)}`);
      /* Pendeln: in 45 Sekunden weit weg und wieder zurück, ohne dass jemand ihn dazu gezwungen hat */
      if (k.takt % takte(1) === 0) {
        const s = spur.get(v.nr) ?? []; s.push({ x: v.x, y: v.y, muss: !kaempft(v) || v.moral < 48 || v.befehl === 'zurueck' }); if (s.length > 46) s.shift(); spur.set(v.nr, s);
        const jetzt = s.at(-1)!, weitweg = s.findIndex(p => weit(p, jetzt) > 6);
        if (weitweg > 0 && s.slice(0, weitweg).some(p => weit(p, jetzt) < 1.5) && !s.some(p => p.muss)) { sage('pendelt', `war in 45 s über 6 Felder weit weg und ist wieder da (${Math.round(v.x)}, ${Math.round(v.y)})`); spur.set(v.nr, []); }
      }
    }
    partie.zeige?.(k);
  } });
  return { k, auffaellig, entscheidungen };
}
