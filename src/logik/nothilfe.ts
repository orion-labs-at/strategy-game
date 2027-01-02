import { WAREN } from '../werte/waren';
import { NOTHILFE, type Hilfsart } from '../werte/wirtschaft';
import { gibAus } from './haushalt';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { stoss } from './stimmung';
import type { Partie, Staat } from './typen';

/* Hilfe in letzter Not. Sie hat immer einen Absender und einen Grund, damit nichts vom Himmel fällt. */

/** Was in diesem Monat ankommt, wenn es nötig ist */
export function hilf(p: Partie, s: Staat): void {
  const land = p.umfang === 'land', N = land ? NOTHILFE.land : { ...NOTHILFE, nahrung: 0 };
  if (s.vorrat.holz < NOTHILFE.holzUnter) schicke(p, s, 'holz', N.holz);
  if (s.geld < NOTHILFE.geldUnter) schicke(p, s, 'geld', N.geld);
  if (land && s.hunger > 0 && s.vorrat.nahrung < 1) schicke(p, s, 'nahrung', N.nahrung);
}

function schicke(p: Partie, s: Staat, art: Hilfsart, menge: number): void {
  const m = monat(p), { von, text } = NOTHILFE.absender[art], alt = s.hilfe[art], neu = !alt || alt.gemeldet + NOTHILFE.pause <= m || alt.monat < m - 1;
  if (art === 'geld') gibAus(s, 'entscheidungen', -menge);
  else { s.vorrat[art] += menge; s.buch.zu[art] += menge; s.buch.fremd[art] += menge; }
  // Wer Monat für Monat vom Sammeln lebt, verliert immer mehr Vertrauen.
  const folge = alt && alt.monat >= m - 1 ? alt.folge + 1 : 1;
  s.hilfe[art] = { monat: m, menge, gemeldet: neu ? m : alt.gemeldet, folge };
  if (s.kern) return;
  if (neu) melde(p, s.nr, `${von}: ${text} Du bekommst ${menge} ${art === 'geld' ? 'Geld' : WAREN[art].name}.`, 'warnung', p.gebaeude[s.sitz]?.feld ?? -1);
  if (p.umfang === 'land') stoss(s, 'Auf fremde Hilfe angewiesen', NOTHILFE.stimmung * (art === 'geld' ? Math.min(NOTHILFE.hoechstens, folge) : 1));
}
