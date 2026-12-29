import { BRIEFLISTE, BRIEFREGEL as R, briefwerte, type Briefart } from '../werte/leserbriefe';
import { SPIELER } from '../werte/staaten';
import { ausBezirk } from '../werte/themen';
import { VEREINE, VEREINSREGEL } from '../werte/vereine';
import { klemme } from './felder';
import { gehoertGegner } from './gegner';
import { gibAus } from './haushalt';
import { monat } from './kennzahlen';
import { lagewerte } from './lagewerte';
import { melde } from './meldungen';
import { darfScherzen } from './scherz';
import { stoss } from './stimmung';
import { STAEDTE } from './szenario';
import type { Ergebnis, Partie, Staat } from './typen';
import { vereinsbrief } from './vereine';
import { waehleAus, wuerfel } from './zufall';

/* Leserbriefe gibt es nur für den Spieler in `land`. Sie eilen nie und wirken nur im Bezirk des Absenders. */

const naechster = (p: Partie, s: Staat): number => R.von + Math.floor(wuerfel(p.startwert, monat(p), s.bezirke.length, 7) * (R.bis - R.von + 1));

export function briefMonat(p: Partie, s: Staat): void {
  if (p.umfang !== 'land' || s.nr !== SPIELER) return;
  const m = monat(p);
  if (s.brief && m >= s.brief.bis) s.brief = null;
  if (s.brief || m < s.briefAb || gehoertGegner(s, m)) return;
  const lage = lagewerte(p, s), gab = s.politik.druck.zaehler, darf = darfScherzen(p, s), moeglich = BRIEFLISTE.filter(b => !briefwerte(b).verein && (darf || !briefwerte(b).scherz)), wert = (b: Briefart) => { const { weil } = briefwerte(b); return (weil ? lage[weil] : R.immer) + wuerfel(p.startwert, m, BRIEFLISTE.indexOf(b)) * R.gleichstand - (gab[`brief-${b}`] ?? 0) * 2; };
  const art = vereinsbrief(p, s) ?? moeglich.reduce((a, b) => wert(b) > wert(a) ? b : a), { gruppe, absender } = briefwerte(art), daheim = absender ? p.bezirk[STAEDTE.find(x => x.name === absender.stadt)!.feld] : -1;
  // Er kommt dorther, wo diese Gruppe zu Hause ist. Wer einen festen Sitz hat, schreibt von dort.
  const stark = [...s.bezirke.keys()].sort((a, b) => s.bezirke[b].anteile[gruppe] - s.bezirke[a].anteile[gruppe]).slice(0, 3);
  gab[`brief-${art}`] = (gab[`brief-${art}`] ?? 0) + 1;
  s.brief = { art, bezirk: s.bezirke[daheim] ? daheim : waehleAus(stark, p.startwert, m, 9), nr: m, bis: m + R.bedenkzeit };
  s.briefAb = m + naechster(p, s);
  const { titel, verein } = briefwerte(art), v = verein && VEREINE[verein];
  melde(p, s.nr, v ? `${v.wer} ${v.mehrere ? 'schreiben' : 'schreibt'} dir. ${titel}.` : `Leserbrief ${ausBezirk(s.bezirke[s.brief.bezirk].name)}. ${titel}.`, 'info');
}

/** Warum eine Antwort nicht geht, oder null */
export function briefProblem(s: Staat, nr: number): string | null {
  const a = s.brief && briefwerte(s.brief.art).antworten[nr];
  if (!s.brief) return 'Es liegt kein Leserbrief auf dem Tisch.';
  if (!a) return 'Diese Antwort gibt es nicht.';
  const fehlt = -(a.geld ?? 0) - s.geld;
  return fehlt > 0 ? `Es fehlt: ${Math.ceil(fehlt)} Geld.` : null;
}

export function beantworte(s: Staat, nr: number | null): Ergebnis {
  if (nr === null && s.brief) { s.brief = null; return { ok: true }; }
  const grund = briefProblem(s, nr ?? -1);
  if (grund) return { ok: false, grund };
  const { bezirk, art } = s.brief!, { verein, antworten } = briefwerte(art), a = antworten[nr!];
  if (a.geld) gibAus(s, 'entscheidungen', -a.geld);
  stoss(s, 'Antwort auf einen Leserbrief', a.stimmung, [bezirk]);
  const von = a.stand && s.vereine?.find(v => v.art === verein && v.ende === undefined);
  if (von) von.stand = klemme(von.stand + a.stand!, VEREINSREGEL.von, VEREINSREGEL.bis);
  s.brief = null;
  return { ok: true };
}
