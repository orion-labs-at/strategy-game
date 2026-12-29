import { GRUPPENLISTE, type Gruppe } from '../werte/politik';
import { GRUNDPREIS } from '../werte/handel';
import { AUSGABEN, AUSGABENLISTE, STEUERLISTE, STEUERREGEL, steuerwerte, type Ausgabenart, type Steuer } from '../werte/steuern';
import { WARENLISTE, type Ware } from '../werte/waren';
import { HAUSHALT, VOLK } from '../werte/wirtschaft';
import { jeWohnung } from './bezirke';
import { je } from './felder';
import { beschaeftigte, hauszahl, monat } from './kennzahlen';
import { melde } from './meldungen';
import { wirkung } from './politik';
import { drucke } from './presse';
import { stoss } from './stimmung';
import type { Buch, Ergebnis, Partie, Staat } from './typen';
import { monatsfaktor, verwaltung } from './zeit';

/* ---------- Buch ---------- */

export const neueSteuern = (): Record<Steuer, number> => je(STEUERLISTE, x => steuerwerte(x).ueblich);
export const steuersumme = (b: Buch): number => STEUERLISTE.reduce((n, x) => n + b.steuern[x], 0);
export const ausgabensumme = (b: Buch, laufend: boolean): number => AUSGABENLISTE.reduce((n, x) => n + (AUSGABEN[x].laufend === laufend ? b.ausgaben[x] : 0), 0);
/** Was in einem gewöhnlichen Monat übrig bleibt, ohne Bauten und einzelne Entscheidungen */
export const saldo = (b: Buch): number => steuersumme(b) + b.verkauf + b.regionen + b.handel - ausgabensumme(b, true);

/** Einmalige Ausgabe. Unter 0 ist es eine Einnahme. */
export function gibAus(s: Staat, wofuer: Ausgabenart, geld: number): void {
  s.geld = Math.max(0, s.geld - geld);
  s.buch.ausgaben[wofuer] += geld;
}

/** Raten und Haltungen früherer Entscheidungen gelten nach Ablauf von `ab`, der letzte Monat ist `bis`. */
export const giltJetzt = (x: { ab: number; bis: number }, m: number): boolean => x.ab < m && m <= x.bis;
/** Laufende Ausgaben eines Monats beim jetzigen Stand */
export function laufendeAusgaben(p: Partie, s: Staat): Record<'verwaltung' | 'gebaeude' | 'gesetze' | 'raten', number> {
  const mal = monatsfaktor(p), m = monat(p);
  return { verwaltung: s.einwohner * verwaltung(p) * mal, gebaeude: hauszahl(p, s.nr) * HAUSHALT.unterhaltGebaeude * mal, gesetze: s.einwohner * wirkung(p, s, st => st.kosten) * mal, raten: s.nachwirkung.reduce((n, x) => n - (giltJetzt(x, m) ? x.geld : 0), 0) };
}

/* ---------- Steuern ---------- */

/** Ernte und Vieh sind Sache der Höfe. Gewinnsteuer zahlen Gruben und Werke. */
const VOM_HOF: readonly Ware[] = ['getreide', 'vieh'];
/** Teure Läden, leere Körbe: Anteil der Güter, den das Volk bei diesem Satz kauft */
export const kauflaune = (satz: number): number => 1 - (satz - steuerwerte('verbrauch').ueblich) * STEUERREGEL.kaufunlust;
/** Um so viel arbeitet die Industrie langsamer, weil niemand mehr investiert. */
export const gewinnbremse = (satz: number): number => Math.max(0, satz - STEUERREGEL.bremseAb) * STEUERREGEL.bremse;

/** Was eine Steuer im Monat einbringt. `buch` ist der Monat, dessen Herstellung zählt. */
export function steuereinnahme(p: Partie, s: Staat, was: Steuer, satz = s.steuern[was], buch = s.vormonat): number {
  if (was === 'lohn') return beschaeftigte(p, s.nr) * HAUSHALT.lohn * monatsfaktor(p) * satz / 100;
  if (was === 'verbrauch') return jeWohnung(p, s.nr, 'einkauf') * monatsfaktor(p) * kauflaune(satz) * satz / 100;
  const hergestellt = WARENLISTE.reduce((n, w) => VOM_HOF.includes(w) ? n : n + Math.max(0, buch.zu[w] - buch.einfuhr[w]) * GRUNDPREIS[w], 0);
  return hergestellt * STEUERREGEL.gewinnanteil * satz / 100;
}

/** Dauerhafte Wirkung eines Satzes auf die Stimmung einer Gruppe. Beim üblichen Satz 0. */
export function steuerlaune(was: Steuer, satz: number, g: Gruppe): number {
  const { ueblich, stimmung } = steuerwerte(was), wert = (stimmung[g] ?? 0) * (satz - ueblich);
  return wert > 0 ? wert * STEUERREGEL.freude : wert;
}
/** Schreck oder Jubel am Tag der Änderung */
function erregung(was: Steuer, von: number, auf: number, g: Gruppe): number {
  const um = steuerlaune(was, auf, g) - steuerlaune(was, von, g);
  return um * (um < 0 ? STEUERREGEL.schreck : STEUERREGEL.jubel);
}

export interface Steuerfolgen {
  /** Geschätzte Einnahme im Monat beim neuen und beim jetzigen Satz */
  einnahme: number; jetzt: number;
  /** Änderung der Stimmung: `dauerhaft`, solange der Satz gilt, `sofort` kommt am ersten Tag dazu und verklingt */
  gruppen: { gruppe: Gruppe; dauerhaft: number; sofort: number }[];
  /** Änderung des Arbeitstempos der Industrie und der verkauften Güter, 0.1 = 10 % */
  industrie: number; gueter: number;
}
/** Reine Abfrage: Was würde passieren, wenn dieser Satz gälte? */
export function steuerfolgen(p: Partie, staat: number, was: Steuer, satz: number): Steuerfolgen {
  const s = p.staaten[staat], alt = s.steuern[was];
  return {
    einnahme: steuereinnahme(p, s, was, satz), jetzt: steuereinnahme(p, s, was, alt),
    gruppen: GRUPPENLISTE.map(gruppe => ({ gruppe, dauerhaft: steuerlaune(was, satz, gruppe) - steuerlaune(was, alt, gruppe), sofort: erregung(was, alt, satz, gruppe) })).filter(x => x.dauerhaft),
    industrie: was === 'gewinn' ? gewinnbremse(alt) - gewinnbremse(satz) : 0, gueter: was === 'verbrauch' ? kauflaune(satz) / kauflaune(alt) - 1 : 0,
  };
}

/** Warum sich ein Satz nicht einstellen lässt, oder null */
export function steuerProblem(p: Partie, s: Staat, was: Steuer, satz: number): string | null {
  const w = STEUERLISTE.includes(was) ? steuerwerte(was) : null, ruhe = w ? s.steuerAb[was] - monat(p) : 0;
  if (!w) return 'Diese Steuer gibt es nicht.';
  if (!Number.isInteger(satz) || satz % STEUERREGEL.schritt) return `Steuern änderst du in Schritten von ${STEUERREGEL.schritt} %.`;
  if (satz < w.min) return `Unter ${w.min} % geht die ${w.name} nicht.`;
  if (satz > w.max) return `Über ${w.max} % geht die ${w.name} nicht.`;
  if (satz === s.steuern[was]) return 'Dieser Satz gilt schon.';
  return ruhe > 0 ? `Die ${w.name} wurde gerade erst geändert. Wieder möglich ${ruhe === 1 ? 'in einem Monat' : `in ${ruhe} Monaten`}.` : null;
}

export function setzeSteuer(p: Partie, s: Staat, was: Steuer, satz: number): Ergebnis {
  const grund = steuerProblem(p, s, was, satz);
  if (grund) return { ok: false, grund };
  const alt = s.steuern[was], hoch = satz > alt, { name } = steuerwerte(was);
  stoss(s, `${name} ${hoch ? 'erhöht' : 'gesenkt'}`, je(GRUPPENLISTE, g => erregung(was, alt, satz, g)));
  s.steuern[was] = satz;
  s.steuerAb[was] = monat(p) + STEUERREGEL.ruhe;
  melde(p, s.nr, `${name} ${hoch ? 'steigt' : 'sinkt'} von ${alt} auf ${satz} %.`, 'info');
  drucke(p, s, `${was}${hoch ? 'Hoch' : 'Tief'}`, -1, { satz });
  return { ok: true };
}

/* ---------- Monatswechsel ---------- */

/** Rechnet Steuern, Verkauf und laufende Ausgaben ab. `verkauft` sind die Güter, die das Volk gekauft hat. */
export function kassiere(p: Partie, s: Staat, verkauft: number): void {
  const b = s.buch, aus = laufendeAusgaben(p, s);
  b.verkauf = verkauft * VOLK.gueterPreis;
  for (const x of STEUERLISTE) b.steuern[x] = steuereinnahme(p, s, x, s.steuern[x], b);
  Object.assign(b.ausgaben, aus);
  s.geld = Math.max(0, s.geld + b.verkauf + steuersumme(b) - ausgabensumme(b, true));
}
