import { aufgabeGegen, AUFGABEN, AUFGABENLISTE, AUFGABENREGEL as R, AEMTER, ABWEG, aufgabenwerte, KRAFT, ministerwerte, MIT_BEZIRK, TREUE, WEITBLICK, WOCHEN, type Amt, type Aufgabe } from '../werte/kabinett';
import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { BESUCH, GESETZLISTE } from '../werte/politik';
import { STROM } from '../werte/regionen';
import { STEUERLISTE, STEUERREGEL } from '../werte/steuern';
import { fuelle, imBezirk } from '../werte/themen';
import { WARENLISTE } from '../werte/waren';
import { WOHNEN } from '../werte/wirtschaft';
import { imBau } from './bauplatz';
import { bilanz } from './bilanz';
import { bezirkslage } from './bezirke';
import { notiere } from './chronik';
import { eigenes, saldo, steuerfolgen, steuerProblem } from './haushalt';
import { anzahl, baukosten, datum, eintraege, gebaeudeVon, monat } from './kennzahlen';
import { besterAntrag, dauersaldo } from './landrat';
import { melde } from './meldungen';
import { streikgefahr } from './politik';
import { messe } from './rang';
import type { Vorschlag } from './rat';
import { erstLaeden, landesgruende, stoss } from './stimmung';
import { aendereTreue, besetzte, brich, ministerVon, nameVon, ruecklage, trageEin } from './treue';
import type { Auftrag, Ergebnis, Minister, Partie, Staat } from './typen';
import { vorratslage } from './versorgung';
import { einkaufspreis, marktgrenze, verkaufspreis } from './weltmarkt';

/* Aufgaben für Minister: was gerade geht, wie weit jemand ist, wie ehrlich die Schätzung ist und was am Ende gilt. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const steuersatz = (s: Staat): number => STEUERLISTE.reduce((n, x) => n + s.steuern[x], 0);

/** Titel und Beschreibung mit Zahl und Ort */
export function aufgabentext(s: Staat, { was, bezirk }: Pick<Auftrag, 'was' | 'bezirk'>): { titel: string; text: string } {
  const { titel, text, menge } = aufgabenwerte(was), werte = { n: menge, im: bezirk === undefined ? '' : imBezirk(s.bezirke[bezirk].name) };
  return { titel: fuelle(titel, werte), text: fuelle(text, werte) };
}

/** Was dafür gebaut wird, wenn der Rat nichts Passendes hat */
export const BAUT: Partial<Record<Aufgabe, GebaeudeTyp>> = { wohnungen: 'wohnhaus', strom: 'kraftwerk', arbeit: 'fabrik' };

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
    case 'arbeit': return bezirkslage(p, s.nr).reduce((n, b) => n + b.stellen, 0);
    case 'ausfuhr': return s.zaehler.ausfuhr;
    case 'gesetz': return gesetzbild(s);
    case 'keinStreik': case 'polster': case 'besuche': case 'laeden': return 0;
    case 'bezirk': return s.bezirke[bezirk].zustimmung;
  }
}
/** Wie viel von der Menge geschafft ist. Bei `keinStreik` 1, solange dort niemand streikt */
export function geschafft(p: Partie, s: Staat, a: Auftrag): number {
  switch (a.was) {
    case 'keinStreik': { const { streik } = s.bezirke[a.bezirk!]; return streik && streik.ab <= monat(p) ? 0 : 1; }
    case 'polster': return s.geld;
    case 'laeden': return s.politik.gueter * 100;
    case 'besuche': return s.bezirke.filter(b => b.besuchAb - BESUCH.ruheBezirk >= a.seit).length;
    case 'gesetz': return Number(gesetzbild(s) !== a.stand);
    default: return messwert(p, s, a.was, a.bezirk) - a.stand;
  }
}
/** Alle Gesetze auf einen Blick, je Gesetz eine Stelle. Ändert sich die Zahl, ist eines durchgekommen. */
const gesetzbild = (s: Staat): number => GESETZLISTE.reduce((n, g) => n * 10 + s.politik.gesetze[g], 0);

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
  if (x.aufgabe?.was === was && (bezirk === undefined || bezirk === x.aufgabe.bezirk)) return `Daran arbeitet ${name} schon.`;
  if (was === (s.amtszeit ? 'gueter' : 'laeden')) return 'Darum geht es gerade nicht.';
  const wieder = (x.fertig[was] ?? -99) + (s.amtszeit && w.sperreSpaeter || (w.sperre ?? R.sperre));
  if (m < wieder) return `Das hat ${name} gerade erst gemacht.${s.amtszeit ? ` Ab ${datum(wieder)} geht es weiter.` : ''}`;
  if (w.nur && !w.nur.includes(m % 12)) return 'Dafür ist gerade nicht die richtige Jahreszeit.';
  if (fristende(p, s, was) - m < w.monate * R.mindestfrist) return 'Bis zur Wahl ist das nicht mehr zu schaffen.';
  const da = was === 'raeumen' ? anzahl(p, s.nr, 'ruine') < w.menge : was === 'guteHaeuser' ? gebaeudeVon(p, s.nr).filter(g => g.typ === 'wohnhaus' && !g.bau && (g.stufe ?? 1) < 2).length < w.menge
    : was === 'steuernRunter' ? STEUERLISTE.every(t => steuerProblem(p, s, t, s.steuern[t] - STEUERREGEL.schritt) && s.steuerAb[t] <= m) : was === 'arbeit' ? ohneArbeit(p, s) < w.menge : was === 'laeden' ? s.politik.gueter * 100 >= w.menge : was === 'keinStreik' && schlimmsterBezirk(p, s, was) < 0;
  if (da) return was === 'keinStreik' ? 'Es gärt gerade nirgends.' : 'Das ist längst erreicht.';
  if (was === 'polster' && s.geld < w.menge) return 'So viel liegt gerade nicht in der Kasse.';
  if (was === 'gesetz' && (s.politik.antrag || !besterAntrag(p, s, WEITBLICK.baugeld))) return s.politik.antrag ? 'Das Parlament berät schon über einen Antrag.' : 'Gerade gibt es kein Gesetz, das nützt, eine Mehrheit hat und bezahlbar ist.';
  return bezirk !== undefined && MIT_BEZIRK.includes(was) && !s.bezirke[bezirk] ? 'Diesen Bezirk gibt es nicht.' : null;
}

/** In zwei Monaten reicht die Zeit bis zur Wahl für diese Aufgabe nicht mehr. */
export const baldZuSpaet = (p: Partie, s: Staat, was: Aufgabe): boolean => !p.frei && s.politik.wahl - 1 - (monat(p) + 2) < AUFGABEN[was].monate * R.mindestfrist;

/** Menschen, die keine Stelle finden */
export const ohneArbeit = (p: Partie, s: Staat): number => bezirkslage(p, s.nr).reduce((n, b) => n + Math.max(0, b.kraefte - b.stellen), 0);

/** So viel darf im Monat dauerhaft wegfallen, ohne dass die Kasse vor der Wahl unter die Rücklage fällt. */
export const spielraum = (p: Partie, s: Staat): number => (s.geld - ruecklage(s)) / Math.max(R.kassensturz, p.frei ? 0 : s.politik.wahl - monat(p)) + dauersaldo({ p, s });

export interface Schaetzung { bis: number; /** Vorhaben, die es braucht, und Monate, die sie dauern */ vorhaben: number; monate: number; frist: number; /** Einmal und jeden Monat */ geld: number; imMonat: number; urteil: 'reicht' | 'knapp' | 'nicht'; /** So viel gibt die Kasse bis zur Wahl nicht her */ zuTeuer: boolean; /** Wer nebenher Geld braucht, das hier fehlen kann */ teilt: Amt | null }
/** Schafft er das? Die Rechnung stimmt immer, egal wer sie vorlegt. Reine Abfrage. `a`: die laufende Aufgabe, sonst eine neue */
export function schaetze(p: Partie, s: Staat, amt: Amt, was: Aufgabe, bezirk?: number, a?: Auftrag): Schaetzung {
  const x = ministerVon(s, amt)!, m = monat(p), w = aufgabenwerte(was), bis = a?.bis ?? fristende(p, s, was), frist = Math.max(0, bis - m), rest = w.menge - (a ? geschafft(p, s, a) : 0);
  const dazu = ohnehin(p, s, was, frist, a), bau = BAUT[was] ?? null, preis = bau && baukosten(p, s, bau);
  // Fehlt das Material, wird zuerst eingekauft.
  const n = Math.max(0, Math.ceil((was === 'guteHaeuser' ? ladenluecke(s, m) : rest - dazu) / w.jeVorhaben - 1e-9)), vorhaben = n + Number(n > 0 && !!preis && eintraege(preis.kosten).some(([ware, menge]) => s.vorrat[ware] < menge));
  const steuer = was === 'steuernRunter' ? STEUERLISTE.reduce((n, t) => { const f = steuerfolgen(p, s.nr, t, s.steuern[t] - STEUERREGEL.schritt); return n + f.jetzt - f.einnahme; }, 0) / STEUERLISTE.length * Math.ceil(rest / STEUERREGEL.schritt) : 0;
  // Was der Weltmarkt anfangs liefern muss. Neue Fabriken nehmen ihm nach und nach etwas ab.
  const je = einkaufspreis(p, 'gueter'), einkauf = was === 'laeden' ? je * Math.min(marktgrenze(s, 'gueter'), Math.max(0, bilanz(p, s.nr).ab.gueter * w.menge / 100 - eigenes(s.vormonat, 'gueter'))) : 0;
  const geld = was === 'raeumen' ? rest * gebaeudeWerte('ruine').raeumen!.geld : preis ? n * preis.geld : amt === 'inneres' && was !== 'gesetz' ? vorhaben * BESUCH.kosten : 0;
  // Volle Läden kosten viel. Braucht nebenher noch jemand Geld, dauert es länger.
  const teilt = was === 'guteHaeuser' && n > 0 ? besetzte(s).find(b => b.amt !== amt && (b.x.aufgabe && aufgabenwerte(b.x.aufgabe.was).bindet || b.x.richtlinien.includes('ruecklage')))?.amt ?? null : null;
  const wo = bezirk ?? a?.bezirk, sonst = (): number => {
    const arbeit = bisFertig(s, x, a, vorhaben) * (teilt ? R.teilt : 1) + (n > 0 && m < R.anlauf.bis ? w.anlauf ?? 0 : 0) + Math.min(w.danach ?? 0, a ? frist : Infinity) + (was === 'bezirk' ? bisBesuch(p, s, wo) : 0);
    return Math.ceil(Math.max(arbeit, was === 'besuche' && n ? bisBesuche(p, s, n) : 0, rest > 0 ? (w.mindestens ?? 0) - (a ? m - a.seit : 0) : 0));
  };
  // Wer nichts anfassen darf, schafft nur, was von selbst kommt.
  const { urteil, monate }: { urteil: Schaetzung['urteil'] | null; monate: number } = x.abgabe === 'ichSelbst' && vorhaben > 0 && !w.stichtag ? { urteil: 'nicht', monate: frist }
    : was === 'polster' ? { monate: frist, urteil: s.geld + Math.min(0, dauersaldo({ p, s })) * frist >= w.menge ? 'reicht' : 'knapp' }
      : w.stichtag ? streikurteil(p, s, frist, wo) : was === 'kasse' ? sparurteil(p, s, frist, rest) : { monate: sonst(), urteil: null };
  const zuTeuer = steuer > 0 && spielraum(p, s) - WEITBLICK.baugeld < steuer || einkauf > 0 && spielraum(p, s) < einkauf * R.einkaufsanteil - s.vormonat.einfuhr.gueter * je;
  return { bis, vorhaben, monate, frist, zuTeuer, teilt, geld: Math.max(0, Math.round(geld)), imMonat: Math.round(steuer + einkauf), urteil: urteil ?? (monate <= frist * R.reicht ? zuTeuer || teilt || w.schwankt ? 'knapp' : 'reicht' : monate <= frist * R.knapp ? 'knapp' : 'nicht') };
}
/** So viele der ersten `n` + 1 Vorhaben gehören der Aufgabe: das erste, dann jedes zweite. Wer gern Neues anfängt, lässt davon jedes vierte liegen. */
const anteilig = (x: Minister, n: number): number => { const alle = Math.floor(n / R.anteil) + 1; return alle - (ministerwerte(x.wer).geheimnis.art === 'jasager' ? Math.floor(alle / ABWEG.jasager) : 0); };
/** So viele Vorhaben liegt die Aufgabe zurück, das nächste mitgezählt. 0: Jetzt ist etwas anderes an der Reihe. */
export const rueckstand = (x: Minister, a: Auftrag): number => anteilig(x, seitdem(x, a)) - anteilBisher(x, a);
/** So viel Kraft kostet ein Vorhaben. Nach dem ersten Wahlsieg geht es mit einer Aufgabe schneller. */
export const vorhabenkraft = (s: Staat, mitAufgabe: boolean): number => s.amtszeit && mitAufgabe ? KRAFT.eingespielt : KRAFT.vorhaben;
/** Nach dem ersten Wahlsieg macht eine volle Kasse Tempo. */
export const kasseVoll = (s: Staat): boolean => !!s.amtszeit && s.geld >= R.volleKasse.ab;
/** Wie sehr die Aufgabe jetzt an der Reihe ist. Mit voller Kasse ist sie es immer, außer jemand fängt gerade etwas Neues an. */
export const anDerReihe = (s: Staat, x: Minister, a: Auftrag): number => { const n = rueckstand(x, a); return kasseVoll(s) && !(ministerwerte(x.wer).geheimnis.art === 'jasager' && seitdem(x, a) % ABWEG.jasager === ABWEG.jasager - 1) ? Math.max(1, n) : n; };
/** So viele Vorhaben haben der Aufgabe schon geholfen. In älteren Ständen steht das nicht, dort zählt, was ihr zustand. */
export const anteilBisher = (x: Minister, a: Auftrag): number => { const n = seitdem(x, a); return a.fuer ?? (n ? anteilig(x, n - 1) : 0); };
const seitdem = (x: Minister, a: Auftrag): number => Math.max(0, x.getan - (a.getan ?? x.getan));
/** Monate, bis so viele Vorhaben für die Aufgabe getan sind, wenn nichts dazwischenkommt */
function bisFertig(s: Staat, x: Minister, a: Auftrag | undefined, vorhaben: number): number {
  const voll = kasseVoll(s), kostet = vorhabenkraft(s, true), neues = ministerwerte(x.wer).geheimnis.art === 'jasager';
  let { kraft } = x, wochen = 0, n = a ? seitdem(x, a) : 0, fuer = a ? anteilBisher(x, a) : 0;
  for (; vorhaben > 0; wochen++) {
    kraft += ministerwerte(x.wer).koennen;
    if (kraft < kostet) continue;
    const dran = fuer < anteilig(x, n) || voll && !(neues && n % ABWEG.jasager === ABWEG.jasager - 1);
    kraft -= kostet;
    n++;
    if (dran) { fuer++; vorhaben--; }
  }
  return Math.ceil(wochen / WOCHEN.length);
}
/** Monate bis zum `n`-ten Besuch in lauter verschiedenen Bezirken, auch wenn dort gerade erst jemand war */
function bisBesuche(p: Partie, s: Staat, n: number): number {
  let am = s.politik.besuchAb - BESUCH.ruhe;
  for (const ab of s.bezirke.map(b => b.besuchAb).sort((x, y) => x - y).slice(0, n)) am = Math.max(monat(p), ab, am + BESUCH.ruhe);
  return am - monat(p) + 1;
}
/** Ein einziger Besuch bringt die Punkte, wenn wieder einer möglich ist. */
const bisBesuch = (p: Partie, s: Staat, bezirk = Math.max(0, schlimmsterBezirk(p, s, 'bezirk'))): number => Math.max(0, s.politik.besuchAb - monat(p), s.bezirke[bezirk].besuchAb - monat(p));
/** Bessere Häuser kommen von selbst, sobald genug Güter in den Läden liegen. Im ersten halben Jahr laufen die Werke erst an. */
const ladenluecke = (s: Staat, m: number): number => Math.max(0, WOHNEN.stufen[1].gueterAb - (m < R.anlauf.bis ? Math.max(R.anlauf.laden, s.politik.gueter) : s.politik.gueter));
/** Was bis zur Frist von selbst dazukommt: Baustellen, neue Innenstädte und der Überschuss der letzten Wochen */
function ohnehin(p: Partie, s: Staat, was: Aufgabe, frist: number, a?: Auftrag): number {
  switch (was) {
    case 'wohnungen': return imBau(p, s.nr).reduce((n, b) => n + b.wohnraum, 0);
    case 'gueter': return eigenes(s.vormonat, 'gueter') * frist;
    case 'laeden': return a ? 0 : s.politik.gueter * 100;
    case 'arbeit': return gebaeudeVon(p, s.nr).reduce((n, g) => n + (g.bau ? gebaeudeWerte(g.typ).arbeiter : 0), 0);
    case 'ausfuhr': return WARENLISTE.reduce((n, w) => n + s.vormonat.ausfuhr[w] * verkaufspreis(p, w), 0) * frist;
    case 'strom': return gebaeudeVon(p, s.nr).reduce((n, g) => n + (g.bau ? STROM.erzeugung[g.typ] ?? 0 : 0), 0);
    default: return 0;
  }
}
type Zeiturteil = Pick<Schaetzung, 'monate' | 'urteil'>;
/** Was im Monat übrig bleibt, schwankt mit der Jahreszeit, und solange die Aufgabe läuft, geben alle weniger aus. Sicher ist Sparen nur im ersten halben Jahr, da wächst die Kasse in jeder Partie. */
function sparurteil(p: Partie, s: Staat, frist: number, rest: number): Zeiturteil {
  const anlauf = monat(p) < R.anlauf.bis, uebrig = anlauf ? Math.max(R.anlauf.saldo, saldo(s.vormonat)) : saldo(s.vormonat) + R.sparen, monate = rest <= 0 ? 0 : uebrig > 0 ? Math.ceil(rest / uebrig) : Infinity;
  return monate > frist ? { monate: Math.min(monate, frist), urteil: 'nicht' } : { monate, urteil: anlauf ? 'reicht' : 'knapp' };
}
function streikurteil(p: Partie, s: Staat, frist: number, bezirk?: number): Zeiturteil {
  const b = s.bezirke[bezirk ?? Math.max(0, schlimmsterBezirk(p, s, 'keinStreik'))], eilt = streikgefahr(p, s, b)?.in ?? 99;
  return { monate: frist, urteil: b.streik ? 'nicht' : eilt <= 2 ? 'knapp' : 'reicht' };
}

/** Welche Aufgaben gegen das helfen, was dich gerade am meisten kostet, das Schwerste zuerst: Vorräte, die Kasse, ein Streik und die Gründe hinter der Stimmung. Reine Abfrage */
export function dringlich(p: Partie, s: Staat): Aufgabe[] {
  const wie = new Map<Aufgabe, number>(), zaehl = (was: Aufgabe, n: number): void => { wie.set(was, (wie.get(was) ?? 0) + n); }, { zustand, ware } = vorratslage(p, s);
  if (ware) zaehl(ware === 'kohle' ? 'kohle' : 'brot', zustand === 'schlecht' ? R.drang.not : R.drang.achtung);
  if (monat(p) >= R.anlauf.bis && dauersaldo({ p, s }) < 0) zaehl('polster', R.drang.achtung);
  // Eine volle Kasse hilft niemandem. Aber nur, wenn das Geld auch bis zur Wahl reicht.
  if (s.geld >= R.voll && ministerVon(s, 'finanzen') && !schaetze(p, s, 'finanzen', 'steuernRunter').zuTeuer) zaehl('steuernRunter', R.drang.achtung);
  if (s.bezirke.some(b => b.streik || streikgefahr(p, s, b))) zaehl('keinStreik', R.drang.achtung);
  for (const { thema, zahl } of landesgruende(p, s).gruende) { const was = thema && aufgabeGegen(thema, !!s.amtszeit); if (was && zahl <= -R.drang.ab) zaehl(was, -zahl); }
  // Erst die Läden, dann die Häuser. Sonst rät das Kabinett zu dem, was die Lage schlimmer macht.
  if (erstLaeden(p, s)) wie.delete('wohnungen');
  return [...wie].sort((a, b) => b[1] - a[1]).map(([was]) => was);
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
  if (was === null && !x?.aufgabe) return nein('Es läuft gerade keine Aufgabe.');
  const grund = was && auftragsproblem(p, s, amt, was, wunsch);
  if (grund) return nein(grund);
  // Zurücknehmen und Tauschen kosten nichts. Nur wer alles fertig machen wollte, nimmt es übel.
  if (x!.aufgabe && ministerwerte(x!.wer).bedingung.art === 'fertigmachen') brich(p, s, amt, x!);
  x!.aufgabe = null;
  if (!was) return { ok: true };
  const bezirk = MIT_BEZIRK.includes(was) ? wunsch ?? schlimmsterBezirk(p, s, was) : undefined;
  x!.aufgabe = { was, seit: m, bis: fristende(p, s, was), stand: messwert(p, s, was, bezirk), getan: x!.getan, fuer: 0, ...(bezirk !== undefined && { bezirk }) };
  return { ok: true };
}

/* ---------- Was hilft ---------- */

/** Bringt dieser Vorschlag die Aufgabe voran? */
export function hilftAufgabe(s: Staat, { was, bezirk }: Auftrag, { aktion: a, problem }: Vorschlag): boolean {
  switch (was) {
    case 'raeumen': return problem === 'truemmer';
    // Mit genug Gütern werden Häuser von selbst größer. Bis dahin schafft ein Werk mehr Platz als ein Haus. Nach dem ersten Wahlsieg gibt es Werke genug, dann helfen nur Häuser.
    case 'wohnungen': return !s.amtszeit && problem === 'gueter' && s.politik.gueter < WOHNEN.stufen[2].gueterAb || a.art === 'bauen' && a.typ === 'wohnhaus';
    case 'guteHaeuser': case 'gueter': case 'laeden': return problem === 'gueter';
    // Ein Flusskraftwerk allein reicht dafür nicht.
    case 'strom': return problem === 'strom' && !(a.art === 'bauen' && a.typ === 'flusskraftwerk');
    case 'brot': return problem === 'nahrung';
    case 'kohle': return problem === 'kohle';
    case 'steuernRunter': return problem === 'steuer';
    case 'kasse': case 'ausfuhr': return a.art === 'handelsregel' && a.regel?.art === 'verkaufen';
    case 'arbeit': return a.art === 'bauen' && a.typ !== 'wohnhaus';
    case 'polster': return problem === 'kasse';
    case 'gesetz': return a.art === 'antrag';
    case 'besuche': return a.art === 'besuch';
    case 'keinStreik': case 'bezirk': return a.art === 'besuch' && a.bezirk === bezirk;
  }
}

/* ---------- Monatswechsel ---------- */

/** Wie viele es danach noch betrifft */
function uebrig(p: Partie, s: Staat, was: Aufgabe): string {
  const { rest } = aufgabenwerte(was), n = was === 'raeumen' ? anzahl(p, s.nr, 'ruine') : was === 'arbeit' ? ohneArbeit(p, s) : Math.floor(s.bezirke.reduce((n, b) => n + b.suchende, 0));
  return rest && n > 0 ? ` ${fuelle(rest, { n })}` : '';
}
/** Wer ehrgeizig ist, will etwas zu tun haben. Der Ärger wächst mit jedem halben Jahr, aber nur, solange es eine Aufgabe gäbe, die zu schaffen ist. */
function warte(p: Partie, s: Staat, amt: Amt, x: Minister): void {
  const m = monat(p), seit = m - x.erfolg;
  if (x.aufgabe || ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb && !angebote(p, s, amt).some(a => a.urteil !== 'nicht')) x.erfolg = Math.min(m, x.erfolg + 1);
  else if (ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb && seit > 0 && !(seit % TREUE.stillstand)) aendereTreue(p, x, 'stillstand', { n: seit }, seit / TREUE.stillstand);
}
/** So viele Punkte Stimmung bringt es, die Aufgabe zu schaffen. */
export const bringt = (was: Aufgabe): number => aufgabenwerte(was).stimmung ?? R.stimmung;
/** Abrechnen, was fertig oder abgelaufen ist */
export function aufgabenMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  for (const { amt, x } of besetzte(s)) {
    const a = x.aufgabe;
    warte(p, s, amt, x);
    if (!a) continue;
    const { menge, stichtag, haelt } = aufgabenwerte(a.was), da = geschafft(p, s, a) >= menge;
    if (haelt) { if (da) a.voll ??= m; else delete a.voll; }
    const voll = da && (!haelt || m >= a.bis || m - a.voll! >= haelt);
    // Mit Stichtag zählt der letzte Tag. Ist es vorher schon vorbei, ist es vorbei.
    if (m < a.bis && voll === !!stichtag) continue;
    const { titel } = aufgabentext(s, a), rest = voll ? uebrig(p, s, a.was) : '';
    x.aufgabe = null;
    x.aufgabeAb = m;
    x.fertig[a.was] = m;
    trageEin(p, s, amt, { art: 'aufgabe', text: `${voll ? 'Geschafft' : 'Nicht geschafft'}: ${titel}`, gut: voll, ...(rest && { grund: rest.trim() }) });
    if (!voll) { melde(p, s.nr, `${nameVon(x)} hat es nicht geschafft: ${titel}.`, 'info'); continue; }
    x.erfolg = m;
    aendereTreue(p, x, 'geschafft', { was: titel });
    // Wie eine gute Antwort zählt das auch am Wahltag noch.
    stoss(s, `Aufgabe geschafft: ${titel}`, bringt(a.was), undefined, true);
    notiere(p, s, `${nameVon(x)} hat es geschafft: ${titel}.`, 'wende', a.bezirk ?? -1, 'gut');
    melde(p, s.nr, `${nameVon(x)} hat es geschafft: ${titel}. Das freut das ganze Land.${rest}`, 'gut');
  }
}
