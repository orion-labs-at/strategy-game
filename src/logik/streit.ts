/* Was sich um die Depots im Wald von Monat zu Monat tut: Kurs, Groll, Mobilmachung, Ultimatum, Kriegskasse und Heimkehr. */
import { KASSEN } from '../werte/feldzug';
import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { WEHR } from '../werte/amtszeit';
import { HEIMAT, KRIEGSGELD, STREIT, ZOLL } from '../werte/krieg';
import { SPIELER } from '../werte/staaten';
import { NACHSPIEL, STREITGRUENDE, STREITNEIN as N, STREITTEXTE as T } from '../werte/streittexte';
import { fuelle } from '../werte/themen';
import { zerstoere } from './bauen';
import { notiere } from './chronik';
import { KARTEN, truppe, type Feldzug } from './feldzug';
import { abstand, feldAuf, klemme } from './felder';
import { gibAus } from './haushalt';
import { gebaeudeVon, monat } from './kennzahlen';
import { ausgangVon, beginneKrieg, feldzugVon, fuehreKrieg, kriegSchritt, nachspielart, nahe, zollAb, type Kriegsbefehl, type Kriegsende, type Kurs, type Vorlauf } from './krieg';
import { melde } from './meldungen';
import { fehltDafuer } from './regionen';
import { stoss } from './stimmung';
import type { Ergebnis, Partie, Staat } from './typen';
import { divisionProblem, setzeDivisionen } from './wehr';

const JA: Ergebnis = { ok: true }, nein = (grund: string): Ergebnis => ({ ok: false, grund });
const grenze = ((o): number => feldAuf(o.x, o.y))(KARTEN.ostwald.orte.find(o => o.id === 'zollhaus')!);
const sag = (p: Partie, text: string, art: 'info' | 'gut' | 'warnung', wende = false): void => { melde(p, SPIELER, text, art, grenze); if (wende) notiere(p, p.staaten[SPIELER], text, 'wende'); };

/** Deine Verbände, die in den Krieg zögen, mit Reservisten */
export const verbaende = (divisionen: number, reserve = 0): number => 4 * divisionen + reserve;
/** So viele Verbände müssen es während der Mobilmachung sein, damit er nachgibt statt zu schießen. */
export const UEBERMACHT = Math.ceil(STREIT.uebermacht * STREIT.hoechstens);
/** Hat er seine Leute schon gerufen und steht trotzdem schwächer da, schießt er nicht. */
export const genug = (s: Staat, v: Vorlauf): boolean => verbaende(s.wehr!.divisionen, v.reserve) >= UEBERMACHT;
/** So kurz vor der Wahl macht er nicht mobil. Er wartet ab, wer gewinnt. */
const wartetAufWahl = (m: number, wahl: number): boolean => m > wahl - STREIT.vorDerWahl && m <= wahl;

/** Was dieser Kurs in einem Monat aus dem Streit macht. `divisionen` sind die, die heute stehen. */
function rechneMonat(v: Vorlauf, divisionen: number, m: number, wahl: number): 'mobil' | 'gekauft' | 'einigung' | null {
  const neu = Math.max(0, divisionen - v.divisionen); v.divisionen = divisionen;
  v.groll = klemme(v.groll + STREIT.kurse[v.kurs].groll + neu * STREIT.division, 0, 100);
  if (v.kurs === 'zahlen' && !v.groll) return 'gekauft';
  if (v.kurs !== 'reden') delete v.geredet; else if ((v.geredet = (v.geredet ?? 0) + 1) >= STREIT.einigung) return 'einigung';
  return v.kurs === 'fordern' && v.groll >= STREIT.mobil && divisionen && !wartetAufWahl(m, wahl) ? 'mobil' : null;
}
/** Was als Nächstes kommt, wenn alles so bleibt, in welchem Monat und wie viele Verbände du dann hast, bei `mobil` am Ende der Mobilmachung. `wahl`: Er wartet sie ab. null, wenn nichts kommt */
export interface Ausblick { was: 'mobil' | 'gekauft' | 'einigung' | 'wahl' | 'ultimatum' | 'uebergabe' | 'krieg'; monat: number; verbaende: number }
export function ausblick(p: Partie, s: Staat, kurs?: Kurs): Ausblick | null {
  const v = p.krieg?.vorlauf, w = s.wehr, m = monat(p); if (!v || !w) return null;
  const q = { ...v, kurs: kurs ?? v.kurs }, baut = !w.halt && ((kurs ?? v.kurs) === 'zahlen' || !divisionProblem(s)), sag = (was: Ausblick['was'], monat: number): Ausblick => ({ was, monat, verbaende: verbaende(n, v.reserve) }); let n = w.divisionen, naechste = Math.max(w.naechster, m + 1), wartet = false;
  // Er zählt am Anfang des Monats, die neue Division steht erst danach. Fehlt dafür gerade das Geld, rechnet niemand mit ihr. Nur wer zahlt, erfährt den späteren Tag, denn sie ärgert ihn, sobald sie kommt.
  const waechst = (x: number): void => { if (baut && n < w.soll && x >= naechste) { n++; naechste = x + WEHR.alle; } };
  if (v.stufe === 'ultimatum') return sag(genug(s, v) ? 'uebergabe' : 'krieg', v.seit + STREIT.frist);
  if (v.stufe === 'mobil') { for (let x = m + 1; x <= v.seit + STREIT.monate; x++) { if (verbaende(n, v.reserve) >= UEBERMACHT) return sag('uebergabe', x); waechst(x); } return sag('ultimatum', v.seit + STREIT.monate); }
  for (let x = m + 1; x <= m + STREIT.wieder; x++) {
    const was = rechneMonat(q, n, x, s.politik.wahl); if (was === 'mobil') for (let y = x; y < x + STREIT.monate; y++) waechst(y); if (was) return sag(was, x);
    wartet ||= q.kurs === 'fordern' && q.groll >= STREIT.mobil && !!n; if (wartet && x === s.politik.wahl) return sag('wahl', x);
    waechst(x);
  }
  return null;
}

function stelle(p: Partie, v: Vorlauf, stufe: Vorlauf['stufe']): void { v.stufe = stufe; v.seit = monat(p); delete v.frage; }
/** Der Streit ist vorbei, ohne dass jemand geschossen hat. */
function beigelegt(p: Partie, ohne: NonNullable<Kriegsende['ohne']>, zoll: ReturnType<typeof zollAb> | null): void {
  const k = p.krieg!; delete k.vorlauf; delete k.feldzug;
  // Nur die Übergabe bekommt ein Blatt. Wer zahlt, redet oder unterschreibt, weiß, was kommt.
  k.ende = { friede: null, ohne, monat: monat(p), dauer: 0, gefallen: [0, 0], zivil: 0, kosten: 0, zoll, heimkehrer: [], gelesen: ohne !== 'uebergabe' };
  sag(p, ohne === 'zollvertrag' && !zoll ? T.gekauft : T[ohne], ohne === 'zollvertrag' ? 'info' : 'gut', true);
}
function unterschreibe(p: Partie, s: Staat, wofuer: 'nachgeben' | 'ultimatum'): void { stoss(s, STREITGRUENDE.vertrag, ZOLL[wofuer].stimmung); beigelegt(p, 'zollvertrag', zollAb(monat(p), wofuer)); }
/** Warum sich gerade keine Reservisten rufen lassen, oder null */
export const reserveProblem = (s: Staat, v: Vorlauf): string | null => v.reserve ? N.schonDa : fehltDafuer(s, {}, STREIT.reserve.geld);
function rufeReserve(p: Partie, s: Staat, v: Vorlauf): Ergebnis {
  const R = STREIT.reserve, grund = reserveProblem(s, v); if (grund) return nein(grund);
  gibAus(s, 'entscheidungen', R.geld);
  v.reserve = R.verbaende; stoss(s, STREITGRUENDE.reserve, R.stimmung); sag(p, T.reserve, 'info'); return JA;
}
function marschiert(p: Partie, s: Staat, v: Vorlauf): void { beginneKrieg(p, { staerke: [verbaende(s.wehr!.divisionen), v.seine], reserve: v.reserve }); if (v.reserve) p.krieg!.bezahlt = STREIT.reserve.geld; sag(p, T.krieg, 'warnung', true); }

/** Ist in letzter Minute noch eine Division dazugekommen, gibt er doch nach. */
function lehneAb(p: Partie, s: Staat, v: Vorlauf): void { if (genug(s, v)) beigelegt(p, 'uebergabe', null); else marschiert(p, s, v); }

/** Alles, was der Spieler in Streit und Krieg befiehlt */
export function befiehlKrieg(p: Partie, b: Kriegsbefehl): Ergebnis {
  const s = p.staaten[SPIELER], v = p.krieg?.vorlauf, vorbei = nein(N.vorbei);
  switch (b.art) {
    case 'kurs':
      if (!v || v.stufe === 'mobil' || v.stufe === 'ultimatum') return vorbei;
      if (!Object.hasOwn(STREIT.kurse, b.kurs)) return nein(N.kurs);
      v.kurs = b.kurs; delete v.frage; return JA;
    case 'mobil':
      if (v?.stufe !== 'mobil') return vorbei;
      if (b.wahl === 'reserve') { const e = rufeReserve(p, s, v); if (!e.ok) return e; } else if (b.wahl === 'nachgeben') { unterschreibe(p, s, 'nachgeben'); return JA; } else if (b.wahl !== 'beobachten') return nein(N.antwort); else if (!v.frage) return vorbei;
      delete v.frage; return JA;
    case 'ultimatum':
      if (v?.stufe !== 'ultimatum') return vorbei;
      if (b.wahl === 'vertrag') unterschreibe(p, s, 'ultimatum'); else if (b.wahl === 'ablehnen') lehneAb(p, s, v); else return nein(N.antwort);
      return JA;
  }
  const f = feldzugVon(p); return f ? mitTruemmern(p, f, () => fuehreKrieg(p, b)) : fuehreKrieg(p, b);
}

/** Ein Schritt Krieg */
export function kriegstag(p: Partie): void { const f = feldzugVon(p); if (f) mitTruemmern(p, f, () => kriegSchritt(p)); }
/** Wo ein Ort fällt oder ein Angriff scheitert, stehen danach weniger Häuser, auch nach einem Gefecht, das du selbst geführt hast. Mit dem Vertrag geht die Armee nach Hause. */
function mitTruemmern<T>(p: Partie, f: Feldzug, tu: () => T): T {
  const alt = new Set(f.meldungen), was = tu();
  for (const m of f.meldungen) if (!alt.has(m) && (m.was === 'genommen' || m.was === 'abgewehrt')) verwueste(p, f, m.ort, HEIMAT.haeuser[m.was]);
  if (f.frieden) kehreHeim(p);
  return was;
}
const haus = (typ: GebaeudeTyp): boolean => { const w = gebaeudeWerte(typ); return !w.fest && !w.raeumen && !w.lager && !w.gebiet; };
/** Die nächsten Häuser um diesen Ort. Den Regierungssitz und die Lager trifft es nicht. */
function verwueste(p: Partie, f: Feldzug, ort: number, viele: number): void {
  const o = KARTEN[f.karte].orte[ort], hier = feldAuf(o.x, o.y), opfer = gebaeudeVon(p, SPIELER).filter(g => !g.bau && nahe(o, g.feld) && haus(g.typ)).sort((a, b) => abstand(a.feld, hier) - abstand(b.feld, hier) || a.nr - b.nr).slice(0, viele);
  for (const g of opfer) zerstoere(p, g);
  if (opfer.length) melde(p, SPIELER, fuelle(T.ruinen[+(opfer.length > 1)], { o: o.name, n: opfer.length }), 'warnung', opfer[0].feld);
}
/** Was von der Armee übrig ist, geht zurück in die Kaserne, nie mehr Divisionen als vorher: Reservisten und Freiwillige gehen nach Hause. */
function kehreHeim(p: Partie): void {
  const s = p.staaten[SPIELER], k = p.krieg!;
  setzeDivisionen(s, Math.min(s.wehr?.divisionen ?? 0, Math.round(truppe(k.feldzug!, 0).reduce((n, v) => n + v.staerke, 0) / 400)));
  // Ins Geschichtsbuch kommt das Ende mit der Zeitung des nächsten Monats.
  sag(p, T.frieden, ausgangVon(k.ende!) === 'niederlage' ? 'warnung' : 'info');
}

/** Einmal im Monat, bevor die Stimmung gerechnet wird */
export function kriegMonat(p: Partie, s: Staat): void {
  const k = p.krieg, m = monat(p), v = k?.vorlauf, e = k?.ende;
  if (feldzugVon(p)) return;
  if (e?.heimkehrer.some(h => h.monat === m)) {
    const n = HEIMAT.suchende, b = s.bezirke.find(x => x.name === HEIMAT.bezirk); if (b) b.suchende += n;
    sag(p, T.heimkehr, 'info');
  }
  // Der Brief kommt auch nach einer verlorenen Wahl noch an, dann beim Nachfolger.
  if (!v && e && m === e.monat + HEIMAT.brief) notiere(p, s, fuelle(NACHSPIEL.chronik, { text: NACHSPIEL.brief[nachspielart(e)] }), 'schlagzeile', -1, 'keiner');
  if (!s.amtszeit) { if (v) { delete k!.vorlauf; sag(p, T.vorbei, 'info'); } return; }
  if (!v) {
    if (!s.wehr || m < s.wehr.ja + STREIT.nach || e && (m < e.monat + STREIT.wieder || ['sieg', 'uebergabe'].includes(ausgangVon(e)))) return;
    (p.krieg ??= { kasse: 1 }).vorlauf = { groll: STREIT.start, stufe: 'ruhe', seit: m, seine: STREIT.seine, reserve: 0, divisionen: s.wehr.divisionen, kurs: 'reden', frage: 'zwischenland' };
    sag(p, T.beginn, 'info', true); return;
  }
  const lang = m - v.seit;
  if (v.stufe === 'mobil') {
    v.seine = Math.min(STREIT.hoechstens, v.seine + 1);
    // Wie im Krieg: Nach einem Monat ohne Antwort gilt der Rat des Generals. Fehlt das Geld, bleibt es beim Beobachten.
    if (v.frage === 'mobil') { if (s.geld >= STREIT.reserve.geld + STREIT.reserve.bleibt) rufeReserve(p, s, v); delete v.frage; }
    if (genug(s, v)) { beigelegt(p, 'uebergabe', null); return; }
    if (lang >= STREIT.monate) { stelle(p, v, 'ultimatum'); v.frage = 'ultimatum'; sag(p, T.ultimatum, 'warnung', true); }
  } else if (v.stufe === 'ultimatum') { if (lang >= STREIT.frist) lehneAb(p, s, v); }
  else {
    const was = rechneMonat(v, s.wehr!.divisionen, m, s.politik.wahl);
    if (v.frage && lang >= STREIT.antwort) delete v.frage;
    if (was === 'mobil') { stelle(p, v, 'mobil'); v.frage = 'mobil'; sag(p, T.mobil, 'warnung', true); }
    else if (was) beigelegt(p, was === 'gekauft' ? 'zollvertrag' : was, null);
    else if ((v.groll >= STREIT.spannung) !== (v.stufe === 'spannung')) stelle(p, v, v.groll >= STREIT.spannung ? 'spannung' : 'ruhe');
  }
}
/** Die Kriegskasse nimmt nach den Steuern ihren Teil und lässt wie jede große Baustelle etwas in der Kasse. Fehlt etwas, kommt an der Front entsprechend weniger an. */
export function kriegskasse(p: Partie, s: Staat): void {
  const f = feldzugVon(p); if (!f) return;
  const voll = KASSEN[p.krieg!.kasse], soll = KRIEGSGELD.stufen[p.krieg!.kasse], geld = klemme(s.geld - KRIEGSGELD.reserve, 0, soll), teil = geld / soll;
  gibAus(s, 'entscheidungen', geld); p.krieg!.bezahlt = (p.krieg!.bezahlt ?? 0) + geld;
  f.zufuhr[0] = { geld: voll.geld * teil, material: voll.material * teil, rekruten: voll.rekruten };
}
