import { AUFGABEN, AUFGABENLISTE, AUFGABENREGEL as R, AEMTER, ABWEG, aufgabenwerte, KRAFT, ministerwerte, MIT_BEZIRK, WEITBLICK, WOCHEN, type Amt, type Aufgabe } from '../werte/kabinett';
import { gebaeudeWerte } from '../werte/gebaeude';
import { BESUCH } from '../werte/politik';
import { STROM } from '../werte/regionen';
import { STEUERLISTE, STEUERREGEL } from '../werte/steuern';
import { fuelle, imBezirk } from '../werte/themen';
import { WOHNEN } from '../werte/wirtschaft';
import { imBau } from './bauplatz';
import { notiere } from './chronik';
import { eigenes, saldo, steuerfolgen, steuerProblem } from './haushalt';
import { anzahl, baukosten, eintraege, gebaeudeVon, monat } from './kennzahlen';
import { dauersaldo } from './landrat';
import { melde } from './meldungen';
import { streikgefahr } from './politik';
import { messe } from './rang';
import type { Vorschlag } from './rat';
import { stoss } from './stimmung';
import { aendereTreue, besetzte, brich, ministerVon, nameVon, trageEin } from './treue';
import type { Auftrag, Ergebnis, Minister, Partie, Staat } from './typen';

/* Aufgaben für Minister: was gerade geht, wie weit jemand ist, wie ehrlich die Schätzung ist und was am Ende gilt. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const steuersatz = (s: Staat): number => STEUERLISTE.reduce((n, x) => n + s.steuern[x], 0);

/** Titel und Beschreibung mit Zahl und Ort */
export function aufgabentext(s: Staat, { was, bezirk }: Pick<Auftrag, 'was' | 'bezirk'>): { titel: string; text: string } {
  const { titel, text, menge } = aufgabenwerte(was), werte = { n: menge, im: bezirk === undefined ? '' : imBezirk(s.bezirke[bezirk].name) };
  return { titel: fuelle(titel, werte), text: fuelle(text, werte) };
}

/* ---------- Messen ---------- */

/** Der Messwert von heute. Am ersten Tag wird er gemerkt. */
function messwert(p: Partie, s: Staat, was: Aufgabe, bezirk = 0): number {
  switch (was) {
    case 'raeumen': case 'wohnungen': case 'guteHaeuser': return messe(p, s, was);
    case 'gueter': return messe(p, s, 'landgueter');
    case 'strom': return messe(p, s, 'landstrom');
    case 'brot': return s.vorrat.nahrung;
    case 'kohle': return s.vorrat.kohle;
    case 'steuernRunter': return -steuersatz(s);
    case 'kasse': return s.geld;
    case 'keinStreik': return 0;
    case 'bezirk': return s.bezirke[bezirk].zustimmung;
  }
}
/** Wie viel von der Menge geschafft ist. Bei `keinStreik` 1, solange dort niemand streikt */
export function geschafft(p: Partie, s: Staat, a: Auftrag): number {
  if (a.was === 'keinStreik') { const { streik } = s.bezirke[a.bezirk!]; return streik && streik.ab <= monat(p) ? 0 : 1; }
  return messwert(p, s, a.was, a.bezirk) - a.stand;
}

/* ---------- Angebot ---------- */

/** Monat, in dem abgerechnet wird. Im Monat der Wahl hilft es niemandem mehr. */
const fristende = (p: Partie, s: Staat, was: Aufgabe): number => { const bis = monat(p) + AUFGABEN[was].monate; return p.frei ? bis : Math.min(bis, s.politik.wahl - 1); };
/** Der Bezirk, in dem es am nötigsten ist: wo es gärt, sonst wo die Zustimmung am niedrigsten ist. -1 = nirgends */
export function schlimmsterBezirk(p: Partie, s: Staat, was: Aufgabe): number {
  const liste = s.bezirke.map((b, i) => ({ i, b, eilt: b.streik ? 0 : streikgefahr(p, s, b)?.in ?? 99 }));
  if (was !== 'keinStreik') return liste.sort((x, y) => x.b.zustimmung - y.b.zustimmung || x.i - y.i)[0].i;
  return liste.filter(x => !(x.b.streik && x.b.streik.ab <= monat(p)) && (x.eilt < 99 || x.b.stimmung.arbeiter < R.aergerUnter)).sort((x, y) => x.eilt - y.eilt || x.b.stimmung.arbeiter - y.b.stimmung.arbeiter)[0]?.i ?? -1;
}

/** Warum diese Aufgabe gerade nicht geht, oder null */
export function auftragsproblem(p: Partie, s: Staat, amt: Amt, was: Aufgabe, bezirk?: number): string | null {
  const x = ministerVon(s, amt), m = monat(p);
  if (!x) return 'Der Stuhl ist leer. Hol dir erst jemanden.';
  if (!Object.hasOwn(AUFGABEN, was) || AUFGABEN[was].amt !== amt) return `Diese Aufgabe gibt es bei ${AEMTER[amt].name} nicht.`;
  const w = aufgabenwerte(was), name = nameVon(x);
  if (x.aufgabe) return `${name} arbeitet schon an etwas. Nimm es erst zurück.`;
  if (m < x.aufgabeAb) return `${name} braucht einen Monat Luft.`;
  if (m - (x.fertig[was] ?? -99) < (w.sperre ?? R.sperre)) return `Das hat ${name} gerade erst gemacht.`;
  if (w.nur && !w.nur.includes(m % 12)) return 'Dafür ist gerade nicht die richtige Jahreszeit.';
  if (fristende(p, s, was) - m < w.monate * R.mindestfrist) return 'Bis zur Wahl ist das nicht mehr zu schaffen.';
  const da = was === 'raeumen' ? anzahl(p, s.nr, 'ruine') < w.menge : was === 'guteHaeuser' ? gebaeudeVon(p, s.nr).filter(g => g.typ === 'wohnhaus' && !g.bau && (g.stufe ?? 1) < 2).length < w.menge
    : was === 'steuernRunter' ? STEUERLISTE.every(t => steuerProblem(p, s, t, s.steuern[t] - STEUERREGEL.schritt) && s.steuerAb[t] <= m) : was === 'keinStreik' && schlimmsterBezirk(p, s, was) < 0;
  if (da) return was === 'keinStreik' ? 'Es gärt gerade nirgends.' : 'Das ist längst erreicht.';
  return bezirk !== undefined && MIT_BEZIRK.includes(was) && !s.bezirke[bezirk] ? 'Diesen Bezirk gibt es nicht.' : null;
}

/** So viel darf im Monat dauerhaft wegfallen, damit die Kasse bis zur Wahl reicht. */
export const spielraum = (p: Partie, s: Staat): number => s.geld / Math.max(R.kassensturz, p.frei ? 0 : s.politik.wahl - monat(p)) + dauersaldo({ p, s });

export interface Schaetzung { bis: number; /** Vorhaben, die es braucht, und Monate, die sie dauern */ vorhaben: number; monate: number; frist: number; /** Einmal und jeden Monat */ geld: number; imMonat: number; urteil: 'reicht' | 'knapp' | 'nicht'; /** So viel gibt die Kasse bis zur Wahl nicht her */ zuTeuer: boolean }
/** Schafft er das? Die Rechnung stimmt immer, egal wer sie vorlegt. Reine Abfrage. `a`: die laufende Aufgabe, sonst eine neue */
export function schaetze(p: Partie, s: Staat, amt: Amt, was: Aufgabe, bezirk?: number, a?: Auftrag): Schaetzung {
  const x = ministerVon(s, amt)!, m = monat(p), w = aufgabenwerte(was), bis = a?.bis ?? fristende(p, s, was), frist = Math.max(0, bis - m), rest = w.menge - (a ? geschafft(p, s, a) : 0);
  const dazu = ohnehin(p, s, was, frist), bau = was === 'wohnungen' ? 'wohnhaus' as const : was === 'strom' ? 'kraftwerk' as const : null, preis = bau && baukosten(p, s, bau);
  // Fehlt das Material, wird zuerst eingekauft.
  const n = Math.max(0, Math.ceil((was === 'guteHaeuser' ? ladenluecke(s, m) : rest - dazu) / w.jeVorhaben - 1e-9)), vorhaben = n + Number(n > 0 && !!preis && eintraege(preis.kosten).some(([ware, menge]) => s.vorrat[ware] < menge));
  const steuer = was === 'steuernRunter' ? STEUERLISTE.reduce((n, t) => { const f = steuerfolgen(p, s.nr, t, s.steuern[t] - STEUERREGEL.schritt); return n + f.jetzt - f.einnahme; }, 0) / STEUERLISTE.length * Math.ceil(rest / STEUERREGEL.schritt) : 0;
  const geld = was === 'raeumen' ? rest * gebaeudeWerte('ruine').raeumen!.geld : preis ? n * preis.geld : amt === 'inneres' ? vorhaben * BESUCH.kosten : 0;
  const { urteil, monate } = w.stichtag ? streikurteil(p, s, frist, bezirk ?? a?.bezirk) : was === 'kasse' ? sparurteil(p, s, frist, rest) : { monate: Math.max(bisFertig(x, a?.getan ?? x.getan, vorhaben) + (was === 'guteHaeuser' ? WOHNEN.aufstiegNach : 0) + (was === 'bezirk' ? bisBesuch(p, s, bezirk ?? a?.bezirk) : 0), rest > 0 ? (w.mindestens ?? 0) - (a ? m - a.seit : 0) : 0), urteil: null };
  // Stimmung hängt an vielem. Sicher ist sie deshalb nie, auch wenn die Zeit reicht.
  const zuTeuer = steuer > 0 && spielraum(p, s) - WEITBLICK.baugeld < steuer;
  return { bis, vorhaben, monate, frist, zuTeuer, geld: Math.max(0, Math.round(geld)), imMonat: Math.round(steuer), urteil: urteil ?? (monate <= frist * R.reicht ? zuTeuer || was === 'bezirk' ? 'knapp' : 'reicht' : monate <= frist * R.knapp ? 'knapp' : 'nicht') };
}
/** Gehört das Vorhaben nach `getan` anderen der Aufgabe, die nach `seit` Vorhaben kam? Das erste immer, dann jedes zweite. Wer gern Neues anfängt, lässt davon jedes vierte liegen. */
export function istDran(x: Minister, seit = 0, getan = x.getan): boolean {
  const n = getan - seit;
  return !(n % R.anteil) && !(ministerwerte(x.wer).geheimnis.art === 'jasager' && n / R.anteil % ABWEG.jasager === ABWEG.jasager - 1);
}
/** Monate, bis so viele Vorhaben für die Aufgabe getan sind, wenn nichts dazwischenkommt */
function bisFertig(x: Minister, seit: number, vorhaben: number): number {
  let { kraft, getan } = x, wochen = 0;
  for (; vorhaben > 0; wochen++) {
    kraft += ministerwerte(x.wer).koennen;
    if (kraft < KRAFT.vorhaben) continue;
    kraft -= KRAFT.vorhaben;
    if (istDran(x, seit, getan++)) vorhaben--;
  }
  return Math.ceil(wochen / WOCHEN.length);
}
/** Ein einziger Besuch bringt die Punkte, wenn wieder einer möglich ist. */
const bisBesuch = (p: Partie, s: Staat, bezirk = Math.max(0, schlimmsterBezirk(p, s, 'bezirk'))): number => Math.max(0, s.politik.besuchAb - monat(p), s.bezirke[bezirk].besuchAb - monat(p));
/** Bessere Häuser kommen von selbst, sobald genug Güter in den Läden liegen. Im ersten halben Jahr laufen die Werke erst an. */
const ladenluecke = (s: Staat, m: number): number => Math.max(0, WOHNEN.stufen[1].gueterAb - (m < R.anlauf.bis ? Math.max(R.anlauf.laden, s.politik.gueter) : s.politik.gueter));
/** Was bis zur Frist von selbst dazukommt: Baustellen, neue Innenstädte und der Überschuss der letzten Wochen */
function ohnehin(p: Partie, s: Staat, was: Aufgabe, frist: number): number {
  switch (was) {
    case 'wohnungen': return imBau(p, s.nr).reduce((n, b) => n + b.wohnraum, 0);
    case 'gueter': return eigenes(s.vormonat, 'gueter') * frist;
    case 'strom': return gebaeudeVon(p, s.nr).reduce((n, g) => n + (g.bau ? STROM.erzeugung[g.typ] ?? 0 : 0), 0);
    default: return 0;
  }
}
type Zeiturteil = Pick<Schaetzung, 'monate' | 'urteil'>;
/** Was im Monat übrig bleibt, schwankt mit der Jahreszeit. Sicher ist Sparen nur im ersten halben Jahr, da wächst die Kasse in jeder Partie. */
function sparurteil(p: Partie, s: Staat, frist: number, rest: number): Zeiturteil {
  const anlauf = monat(p) < R.anlauf.bis, uebrig = Math.max(anlauf ? R.anlauf.saldo : 0, saldo(s.vormonat)), monate = rest <= 0 ? 0 : uebrig > 0 ? Math.ceil(rest / uebrig) : Infinity;
  return monate > frist ? { monate: Math.min(monate, frist), urteil: 'nicht' } : { monate, urteil: anlauf ? 'reicht' : 'knapp' };
}
function streikurteil(p: Partie, s: Staat, frist: number, bezirk?: number): Zeiturteil {
  const b = s.bezirke[bezirk ?? Math.max(0, schlimmsterBezirk(p, s, 'keinStreik'))], eilt = streikgefahr(p, s, b)?.in ?? 99;
  return { monate: frist, urteil: b.streik ? 'nicht' : eilt <= 2 ? 'knapp' : 'reicht' };
}

export interface Auftragsangebot extends Schaetzung { was: Aufgabe; bezirk?: number }
/** Was dieser Minister heute übernehmen kann, das Machbare zuerst. Reine Abfrage */
export function angebote(p: Partie, s: Staat, amt: Amt): Auftragsangebot[] {
  const rang = { reicht: 0, knapp: 1, nicht: 2 };
  return AUFGABENLISTE.filter(was => !auftragsproblem(p, s, amt, was)).map(was => { const bezirk = MIT_BEZIRK.includes(was) ? schlimmsterBezirk(p, s, was) : undefined; return { was, ...(bezirk !== undefined && { bezirk }), ...schaetze(p, s, amt, was, bezirk) }; })
    .sort((a, b) => rang[a.urteil] - rang[b.urteil] || AUFGABENLISTE.indexOf(a.was) - AUFGABENLISTE.indexOf(b.was));
}

export function gibAuftrag(p: Partie, s: Staat, amt: Amt, was: Aufgabe | null, wunsch?: number): Ergebnis {
  const x = ministerVon(s, amt), m = monat(p);
  if (was === null) {
    if (!x?.aufgabe) return nein('Es läuft gerade keine Aufgabe.');
    x.aufgabe = null;
    if (ministerwerte(x.wer).bedingung.art === 'fertigmachen') brich(p, s, amt, x);
    return { ok: true };
  }
  const grund = auftragsproblem(p, s, amt, was, wunsch);
  if (grund) return nein(grund);
  const bezirk = MIT_BEZIRK.includes(was) ? wunsch ?? schlimmsterBezirk(p, s, was) : undefined;
  x!.aufgabe = { was, seit: m, bis: fristende(p, s, was), stand: messwert(p, s, was, bezirk), getan: x!.getan, ...(bezirk !== undefined && { bezirk }) };
  return { ok: true };
}

/* ---------- Was hilft ---------- */

/** Bringt dieser Vorschlag die Aufgabe voran? */
export function hilftAufgabe({ was, bezirk }: Auftrag, { aktion: a, problem }: Vorschlag): boolean {
  switch (was) {
    case 'raeumen': return problem === 'truemmer';
    case 'wohnungen': return a.art === 'bauen' && a.typ === 'wohnhaus';
    case 'guteHaeuser': case 'gueter': return problem === 'gueter';
    // Ein Flusskraftwerk allein reicht dafür nicht.
    case 'strom': return problem === 'strom' && !(a.art === 'bauen' && a.typ === 'flusskraftwerk');
    case 'brot': return problem === 'nahrung';
    case 'kohle': return problem === 'kohle';
    case 'steuernRunter': return problem === 'steuer';
    case 'kasse': return a.art === 'handelsregel' && a.regel?.art === 'verkaufen';
    case 'keinStreik': case 'bezirk': return a.art === 'besuch' && a.bezirk === bezirk;
  }
}

/* ---------- Monatswechsel ---------- */

export function aufgabenMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  for (const { amt, x } of besetzte(s)) {
    const a = x.aufgabe;
    if (!a) continue;
    const { menge, stichtag } = aufgabenwerte(a.was), voll = geschafft(p, s, a) >= menge;
    if (m < a.bis && (stichtag ? a.was !== 'keinStreik' || voll : !voll)) continue;
    const { titel } = aufgabentext(s, a);
    x.aufgabe = null;
    x.aufgabeAb = m + R.pause;
    x.fertig[a.was] = m;
    trageEin(p, s, amt, { art: 'aufgabe', text: `${voll ? 'Geschafft' : 'Nicht geschafft'}: ${titel}`, gut: voll });
    if (!voll) { melde(p, s.nr, `${nameVon(x)} hat es nicht geschafft: ${titel}.`, 'info'); continue; }
    x.erfolg = m;
    aendereTreue(p, x, 'geschafft', { was: titel });
    // Wie eine gute Antwort zählt das auch am Wahltag noch.
    stoss(s, `Aufgabe geschafft: ${titel}`, R.stimmung, undefined, true);
    notiere(p, s, `${nameVon(x)} hat es geschafft: ${titel}.`, 'wende', a.bezirk ?? -1, 'gut');
    melde(p, s.nr, `${nameVon(x)} hat es geschafft: ${titel}. Das freut das ganze Land.`, 'gut');
  }
}
