import { EREIGNISLISTE, EREIGNISREGEL, ereigniswerte, type Ereignisart, type Lagewert } from '../werte/ereignisse';
import { BRIEFLISTE, briefwerte, type Briefart } from '../werte/leserbriefe';
import { WAHL } from '../werte/politik';
import type { Vereinsart } from '../werte/scherz';
import { SPIELER } from '../werte/staaten';
import { GROESSEN, VEREINE, VEREINSPAARE, VEREINSREGEL as R, WORTFUEHRER } from '../werte/vereine';
import { bezirkVon } from './bezirke';
import { notiere } from './chronik';
import { klemme } from './felder';
import { monat } from './kennzahlen';
import { lagewerte } from './lagewerte';
import { melde } from './meldungen';
import { darfScherzen } from './scherz';
import { STAEDTE } from './szenario';
import type { Partie, Staat, Vereinslauf, Vorfall } from './typen';
import { wuerfel } from './zufall';

/* Vereine gibt es nur in `land` und nur für den Spieler. Sie brauchen keinen neuen Platz: Ihr Brief kommt statt eines gewöhnlichen, ihre Akte statt eines gewöhnlichen Ereignisses. */

/* ---------- Wer gehört wozu ---------- */

/** Der Verein, den er nicht ausstehen kann */
export const gegnerVon = (v: Vereinsart): Vereinsart => { const [a, b] = VEREINSPAARE.find(x => x.arten.includes(v))!.arten; return a === v ? b : a; };
/** Die Akte, die er allein auslöst, und die, zu der sich beide zusammentun */
export const hoehepunktVon = (v: Vereinsart): Ereignisart => EREIGNISLISTE.find(e => { const w = ereigniswerte(e).verein; return w?.length === 1 && w[0] === v; })!;
export const buendnisVon = (v: Vereinsart): Ereignisart => EREIGNISLISTE.find(e => { const w = ereigniswerte(e).verein; return w?.length === 2 && w.includes(v); })!;
/** Die Vereinsakte, die seit diesem Monat beantwortet oder liegen gelassen wurde, null = keiner hatte seinen großen Tag */
export function vereinsakteSeit(s: Staat, seit: number): Ereignisart | null {
  const v = s.vereine?.find(x => x.wahl !== undefined && x.da! >= seit);
  return v ? v.ende === 'buendnis' ? buendnisVon(v.art) : hoehepunktVon(v.art) : null;
}
export const briefVon = (v: Vereinsart): Briefart => BRIEFLISTE.find(b => briefwerte(b).verein === v)!;
export const vereinsort = (p: Partie, v: Vereinsart): { feld: number; bezirk: number } => { const { feld } = STAEDTE.find(x => x.name === WORTFUEHRER[v].stadt)!; return { feld, bezirk: bezirkVon(p, feld) }; };
export const groesse = (stand: number): (typeof GROESSEN)[number] => GROESSEN.find(x => stand < x.unter)!;

/** Vereine, die noch wachsen oder schrumpfen */
export const laufende = (s: Staat): Vereinslauf[] => (s.vereine ?? []).filter(v => v.ende === undefined);
const vonVereinen = (x: { art: Ereignisart } | null): boolean => !!x && !!ereigniswerte(x.art).verein;
/** Wartet schon eine Vereinsakte, kündigt sie sich an oder liegt sie auf dem Tisch? */
const unterwegs = (s: Staat): boolean => [...s.nachspiel, s.naht, s.ereignis].some(vonVereinen);

/** Füllt noch jeder, der zu dieser Akte gehört, einen Marktplatz? */
export const grossGenug = (s: Staat, art: Ereignisart): boolean => ereigniswerte(art).verein!.every(a => laufende(s).some(v => v.art === a && v.stand >= R.gross));

/* ---------- Fahrplan ---------- */

/** Wo die Wahlperiode steht, umgerechnet auf die Monate der ersten, und um wie viel langsamer alles geht. Wer ohne Wahlen weiterregiert, bekommt trotzdem Perioden. */
export function fahrplan(p: Partie, s: Staat): { jetzt: number; mal: number } {
  const { letzteWahl, wahl } = s.politik, m = monat(p), vorbei = Math.floor(Math.max(0, m - wahl) / WAHL.alle);
  const beginn = m < wahl ? letzteWahl?.monat ?? 0 : wahl + vorbei * WAHL.alle, mal = WAHL.erste / (m < wahl ? wahl - beginn : WAHL.alle);
  return { jetzt: (m - beginn) * mal, mal };
}

/** Vor der Wahl ist Ruhe, auch wenn eine angekündigte Akte so lange warten musste, weil noch eine andere auf dem Tisch lag. */
export const zuSpaet = (p: Partie, s: Staat): boolean => fahrplan(p, s).jetzt >= R.ruhe;

/* ---------- Wachsen ---------- */

/** Wie viel Zulauf die Lage gerade bringt. `grund` nennt, was davon zu spüren ist, das Stärkste zuerst. */
export function zulauf(v: Vereinsart, lage: Record<Lagewert, number>): { punkte: number; grund: Lagewert[] } {
  const { stark, schwach } = VEREINE[v], teile = ([[stark, lage[stark] * R.zuwachs.stark], [schwach, lage[schwach] * R.zuwachs.schwach]] as [Lagewert, number][]).sort((a, b) => b[1] - a[1]);
  return { punkte: teile[0][1] + teile[1][1], grund: teile.filter(([, n]) => n >= 0.4).map(([k]) => k) };
}
export const imStreit = (s: Staat, v: Vereinslauf): boolean => laufende(s).some(x => x.art === gegnerVon(v.art) && x.vormonat >= R.protest.ab);

function wachse(s: Staat, lage: Record<Lagewert, number>, mal: number): void {
  const alle = laufende(s), { grund, lage: jeLage, hoechstens, ohneAnlass } = R.zuwachs;
  for (const v of alle) v.vormonat = v.stand;
  for (const v of alle) {
    const { punkte } = zulauf(v.art, lage), um = punkte > 0 ? grund + jeLage * Math.min(hoechstens, punkte / VEREINE[v.art].ueblich) : ohneAnlass;
    v.stand = klemme(v.stand + (um + (imStreit(s, v) ? R.protest.mehr : 0)) * mal, R.von, R.bis);
  }
}

/** Das Paar, das gerade am besten passt und noch nicht dran war. Wer mehr Zulauf hat, kommt zuerst. */
function passendesPaar(p: Partie, s: Staat, lage: Record<Lagewert, number>): Vereinsart | null {
  const punkte = (v: Vereinsart): number => zulauf(v, lage).punkte, frei = VEREINSPAARE.filter(x => !x.arten.some(a => s.vereine?.some(v => v.art === a)));
  const wert = (x: (typeof VEREINSPAARE)[number]): number => (punkte(x.arten[0]) + punkte(x.arten[1])) / x.ueblich + wuerfel(p.startwert, VEREINSPAARE.indexOf(x), 47) * R.wurf;
  if (!frei.length) return null;
  const { arten: [a, b] } = frei.reduce((x, y) => wert(y) > wert(x) ? y : x);
  return punkte(b) / VEREINE[b].ueblich > punkte(a) / VEREINE[a].ueblich ? b : a;
}

function gruende(p: Partie, s: Staat, art: Vereinsart, stand: number): void {
  const { feld, bezirk } = vereinsort(p, art);
  (s.vereine ??= []).push({ art, seit: monat(p), stand, vormonat: stand });
  melde(p, s.nr, VEREINE[art].gruendung, 'info', feld);
  notiere(p, s, VEREINE[art].gruendung, 'verein', bezirk, 'keiner');
}

/* ---------- Monatswechsel ---------- */

const hier = (p: Partie, s: Staat): boolean => p.umfang === 'land' && s.nr === SPIELER;

/** Nach den Ereignissen: Kündigt sich heute etwas Ernstes an, gründet heute niemand einen Verein. */
export function gruendungsMonat(p: Partie, s: Staat): void {
  if (!hier(p, s)) return;
  const { jetzt } = fahrplan(p, s), aktiv = laufende(s);
  if (jetzt < R.erster || jetzt >= R.spaetestens || !darfScherzen(p, s)) return;
  const erster = aktiv.length ? null : passendesPaar(p, s, lagewerte(p, s));
  if (erster) gruende(p, s, erster, R.start[0]);
  else if (aktiv.length === 1 && jetzt >= R.zweiter) gruende(p, s, gegnerVon(aktiv[0].art), R.start[1]);
}

/** Vor den Ereignissen: Was heute eingereiht wird, kann sich noch heute ankündigen. */
export function vereinMonat(p: Partie, s: Staat): void {
  if (!hier(p, s)) return;
  const { jetzt, mal } = fahrplan(p, s), { hoehepunkt: H } = R, aktiv = laufende(s);
  wachse(s, lagewerte(p, s), mal);
  if (!aktiv.length) return;
  // Eine wartende Akte fällt aus, wenn ihr Verein inzwischen geschrumpft ist oder die Zeit nicht mehr reicht. Vor der Wahl ist Ruhe.
  s.nachspiel = s.nachspiel.filter(x => !vonVereinen(x) || jetzt < R.verfall && grossGenug(s, x.art));
  if (jetzt < H.von || unterwegs(s)) return;
  const gross = aktiv.filter(v => v.stand >= R.gross);
  if (jetzt >= R.verfall || !gross.length && jetzt >= H.schlaf) { for (const v of aktiv) v.ende = 'schlaeft'; return; }
  if (!gross.length || jetzt < H.warten && nochPost(p, s, aktiv) || !platzFrei(p, s)) return;
  const art = gross.length > 1 ? buendnisVon(gross[0].art) : hoehepunktVon(gross[0].art);
  s.nachspiel.push({ art, ab: monat(p) + 1, bezirk: ereigniswerte(art).wo as number });
}

/** Schreibt noch einer der beiden, oder wartet sein Brief auf eine Antwort? */
const nochPost = (p: Partie, s: Staat, aktiv: readonly Vereinslauf[]): boolean => aktiv.some(v => v.brief === undefined) || !!s.brief && !!briefwerte(s.brief.art).verein && monat(p) < s.brief.bis;
/** Eine Vereinsakte drängelt nicht: nicht vor eine Nachgeschichte, die bald kommt, nicht neben eine laufende Schnapsidee und nicht, solange niemandem zum Lachen ist. Gefragt wird beim Einreihen und noch einmal vor der Ankündigung. */
export function platzFrei(p: Partie, s: Staat): boolean {
  const idee = s.schnaps?.at(-1);
  return !s.nachspiel.some(x => !vonVereinen(x) && x.ab <= monat(p) + EREIGNISREGEL.land.bis) && !(idee && idee.ende === undefined) && darfScherzen(p, s);
}

/** Der Brief, der auf dem nächsten freien Platz kommt, statt eines gewöhnlichen. Jeder Verein schreibt einmal. */
export function vereinsbrief(p: Partie, s: Staat): Briefart | null {
  if (!hier(p, s) || unterwegs(s) || zuSpaet(p, s) || !darfScherzen(p, s)) return null;
  const v = laufende(s).find(x => x.brief === undefined && monat(p) > x.seit);
  if (!v) return null;
  v.brief = monat(p);
  return briefVon(v.art);
}

/** Ihre Akte liegt auf dem Tisch. Das war ihr großer Tag, und wer nicht dabei ist, schläft ein. Wo es war, bleibt im Spielstand. */
export function grosserTag(p: Partie, s: Staat, { art, bezirk }: Vorfall): void {
  const { verein } = ereigniswerte(art);
  if (verein) for (const v of laufende(s)) Object.assign(v, verein.includes(v.art) ? { ende: verein.length > 1 ? 'buendnis' : 'gross', da: monat(p), bezirk } : { ende: 'schlaeft' });
}
/** Deine Antwort auf ihre Akte, für den Spielstand */
export function merkeAntwort(s: Staat, art: Ereignisart, wahl: number): void {
  for (const v of s.vereine ?? []) if (v.da !== undefined && ereigniswerte(art).verein?.includes(v.art)) v.wahl = wahl;
}
