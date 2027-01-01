import { WEHR, WEHRFORMEN, WEHRTEXTE as T, type Wehrform } from '../werte/amtszeit';
import { ereigniswerte } from '../werte/ereignisse';
import type { Anlass } from '../werte/presse';
import { fuelle } from '../werte/themen';
import { letzteAntwort } from './chronik';
import { vollziehe } from './ereignisse';
import { klemme } from './felder';
import { gibAus } from './haushalt';
import { datum, monat } from './kennzahlen';
import { feldzugVon } from './krieg';
import { melde } from './meldungen';
import { drucke } from './presse';
import { fehltDafuer } from './regionen';
import { stoss } from './stimmung';
import { stadtBei } from './szenario';
import type { Ergebnis, Partie, Staat, Wehr } from './typen';

/* Die eigene Armee: wer zustimmen muss, was sie kostet und wie sie wächst. Die Frage danach steht in themen.ts, der Krieg in krieg.ts. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });

/** Arbeitskräfte, die in der Kaserne statt im Betrieb sind */
export const soldaten = (s: Staat): number => (s.wehr?.divisionen ?? 0) * WEHR.kraefte;
/** Sold einer Division im Monat */
export const sold = (form: Wehrform): number => WEHR.sold * (form === 'freiwillige' ? WEHR.freiwillige : 1);
/** Sold weniger Aufträge aus dem Westen, in Geld im Monat. Unter 0 bleibt etwas übrig. */
export const wehrkosten = (s: Staat): number => s.wehr ? s.wehr.divisionen * (sold(s.wehr.form) - WEHR.auftraege) : 0;
/** Der einzige Weg, auf dem der Feldzug die Zahl der Divisionen ändert. Der Monat der nächsten Aufstellung bleibt stehen. */
export function setzeDivisionen(s: Staat, n: number): void { if (s.wehr) s.wehr.divisionen = klemme(Math.round(n), 0, WEHR.soll); }

/* ---------- Die Westmächte ---------- */

export type Westgrund = keyof typeof T.weil;
/** Wie viele von 100 bei den Westmächten für eine eigene Armee sind, und warum. Reine Abfrage aus Geschichtsbuch und Gesetzen */
export function westmaechte(p: Partie, s: Staat): { wert: number; teile: { was: Westgrund; punkte: number; n: number }[] } {
  const W = WEHR.westen, m = monat(p), war = (monate: number, ...anlaesse: Anlass[]) => p.chronik.filter(x => x.anlass && anlaesse.includes(x.anlass) && m - x.monat < monate);
  // Ein Versprechen vor der Wahl steht zweimal in der Chronik: wenn es eingelöst ist und bei der Prüfung ein Jahr danach. Hier zählt es einmal.
  const worte = (wie: 'gehalten' | 'gebrochen'): number => { const l = war(W.gedaechtnis, wie); return new Set(l.map((x, i) => x.was ?? i)).size; };
  const paket = letzteAntwort(p.chronik, 'wiederaufbau'), ruhig = !war(W.streikfrei, 'streik', 'streikBauern').length && !s.bezirke.some(b => b.streik && b.streik.ab <= m), gehalten = worte('gehalten'), gebrochen = worte('gebrochen');
  const teile = ([
    { was: 'presse', punkte: W.presse[s.politik.gesetze.presse], n: 1 }, { was: 'wiederaufbau', punkte: paket ? W.wiederaufbau[paket.nr] : 0, n: 1 }, { was: 'streik', punkte: ruhig ? W.ohneStreik : 0, n: 1 },
    { was: 'gehalten', punkte: W.gehalten * gehalten, n: gehalten }, { was: 'gebrochen', punkte: W.gebrochen * gebrochen, n: gebrochen },
  ] as const).filter(x => x.punkte);
  return { wert: klemme(teile.reduce((n, x) => n + x.punkte, W.grund), 0, 100), teile };
}
/** Warum die Westmächte ein Ja heute nicht mittragen und was am meisten hilft, oder null */
export function westenProblem(p: Partie, s: Staat): string | null {
  const { wert, teile } = westmaechte(p, s), W = WEHR.westen, hat = (was: Westgrund): number => teile.find(x => x.was === was)?.punkte ?? 0;
  if (wert >= WEHR.noetig) return null;
  const [[was]] = [...([['presse', W.presse[0] - hat('presse')], ['wiederaufbau', -hat('wiederaufbau')], ['gebrochen', -hat('gebrochen')], ['streik', W.ohneStreik - hat('streik')]] as const)].sort((a, b) => b[1] - a[1]), n = teile.find(x => x.was === 'gebrochen')?.n;
  return fuelle(T.dagegen, { n: wert, noetig: WEHR.noetig, hilft: fuelle(T.hilft[was], { n: n === 1 ? 'ein' : n ?? 0 }) });
}

/* ---------- Ja sagen ---------- */

/** Ab heute hat das Land eine Armee, auch wenn noch niemand in der Kaserne ist. Bezahlt wird das Ja mit der Antwort. */
export function gruendeArmee(p: Partie, s: Staat, form: Wehrform, feld: number): void {
  const m = monat(p);
  s.wehr = { ja: m, westen: westmaechte(p, s).wert, form, divisionen: 0, soll: WEHR.soll, naechster: m + WEHR.alle, ausgaben: jaPreis(form), feld };
}
/** Die Antwort auf die Armeefrage, die zu dieser Form gehört */
export const wehrwahl = (form: Wehrform): number => WEHRFORMEN.indexOf(form) + 2;
const jaPreis = (form: Wehrform): number => -(ereigniswerte('armee').wahlen[wehrwahl(form)].folgen.geld ?? 0);

/** Warum ein späteres Ja heute nicht geht, oder null */
export function armeeProblem(p: Partie, s: Staat, form: Wehrform): string | null {
  const t = s.amtszeit?.themen.find(x => x.was === 'armee'), frei = (t?.da ?? 0) + WEHR.umfallenAb;
  if (s.wehr) return 'Du hast schon eine Armee.';
  // Nach dem ersten Wahlsieg muss niemand warten, bis ihn jemand fragt.
  if (!s.amtszeit || p.frei || t && t.wahl === undefined) return 'Darüber wird erst noch geredet.';
  if (!WEHRFORMEN.includes(form)) return 'Diese Möglichkeit gibt es nicht.';
  if (t?.wahl === 1 && monat(p) < frei) return `Du hast Nein gesagt. Frühestens ${datum(frei)} kannst du es dir anders überlegen.`;
  return westenProblem(p, s) ?? (s.geld < jaPreis(form) ? `Dafür brauchst du ${jaPreis(form)} Geld.` : null);
}
/** Später doch Ja: dieselben Folgen wie in der Akte. Nach einem Nein nehmen es dir alle übel. */
export function stelleArmeeAuf(p: Partie, s: Staat, form: Wehrform): Ergebnis {
  const grund = armeeProblem(p, s, form);
  if (grund) return nein(grund);
  const t = s.amtszeit!.themen.find(x => x.was === 'armee');
  if (!t) s.amtszeit!.themen.push({ was: 'armee', ab: monat(p) });
  if (t?.wahl === 1) stoss(s, T.umgefallen, WEHR.umfallen);
  vollziehe(p, s, 'armee', -1, wehrwahl(form));
  return { ok: true };
}
export function halteWehrAn(s: Staat, an: boolean): Ergebnis {
  if (!s.wehr) return nein('Du hast keine Armee.');
  if (an) s.wehr.halt = true; else delete s.wehr.halt;
  return { ok: true };
}

/* ---------- Aufbau ---------- */

/** Wie weit die Kaserne ist: 0 am Tag des Ja, 1 sobald je eine Division eingezogen ist. Wer den Aufbau anhält oder abgewählt wird, hält auch die Baustelle an. Reine Abfrage */
export function kasernenbau(p: Partie, s: Staat, w: Wehr): number {
  const heute = p.frei ? s.urteile?.at(-1)?.bis ?? monat(p) : monat(p);
  return w.divisionen || w.ausgaben > jaPreis(w.form) ? 1 : klemme((WEHR.alle - (w.naechster - heute)) / WEHR.alle, 0, 0.9);
}

/** Was der nächsten Division fehlt, oder null */
export const divisionProblem = (s: Staat): string | null => fehltDafuer(s, { stahl: WEHR.stahl }, WEHR.geld);

/** Zählt den Sold mit und stellt eine Division nach der anderen auf. Fehlt Geld oder Stahl, wartet sie. Ruht der Aufbau, ruht auch die Uhr. Solange geschossen wird, kommt keine dazu. */
export function wehrMonat(p: Partie, s: Staat): void {
  const w = s.wehr, m = monat(p);
  if (!w) return;
  w.ausgaben += w.divisionen * sold(w.form);
  if (w.halt) { w.naechster++; return; }
  if (w.divisionen >= w.soll || m < w.naechster || feldzugVon(p)) return;
  const n = w.divisionen + 1, fehlt = divisionProblem(s);
  if (fehlt) { if (m === w.naechster) melde(p, s.nr, fuelle(T.wartet, { n, was: fehlt }), 'warnung', w.feld); return; }
  gibAus(s, 'entscheidungen', WEHR.geld);
  s.vorrat.stahl -= WEHR.stahl;
  s.buch.ab.stahl += WEHR.stahl;
  Object.assign(w, { divisionen: n, naechster: m + WEHR.alle, ausgaben: w.ausgaben + WEHR.geld } satisfies Partial<Wehr>);
  const stadt = w.feld < 0 ? WEHR.staedte[0] : stadtBei(p, w.feld);
  melde(p, s.nr, `${fuelle(T.division, { n })}${n === 1 && w.feld >= 0 ? ` ${fuelle(T.kaserne, { stadt })}` : ''}`, 'info', w.feld);
  if (n === 1) drucke(p, s, 'division', -1, { stadt });
}
