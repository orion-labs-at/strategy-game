import type { Anlass } from './presse';

/** Das Geschichtsbuch einer Partie: höchstens so viele Einträge. Ist es voll, verschwindet das älteste Unwichtige. */
export const CHRONIK = { hoechstens: 72 };
/** Diese Schlagzeilen sind Wendepunkte und bleiben stehen. */
export const WENDEPUNKTE: readonly Anlass[] = ['wahlGewonnen', 'wahlVerloren', 'neuanfang', 'gehalten', 'gebrochen', 'hunger', 'kaelte', 'streik', 'streikBauern', 'geraeumt', 'stufe2', 'stufe3', 'zusageGebrochen', 'gegnerAntritt', 'duellGut', 'duellOffen', 'duellSchlecht', 'ministerRuecktritt', 'ministerEntlassen', 'einweihung', 'friedeGut', 'friedeOffen', 'friedeSchlecht', 'division'];
/** Diese Schlagzeilen berichten nur. Sie erklären nie, warum die Stimmung steigt oder fällt. Einen Monat nach dem Radioduell wird das Wahlversprechen abgerechnet, sonst hieße es am Wahlabend, das Duell sei schuld. Streit und Krieg stehen schon als eigene Wendepunkte im Buch. */
export const NUR_BERICHT: readonly Anlass[] = ['wahlkampf', 'umfrageGut', 'umfrageSchlecht', 'gegnerGeruecht', 'gegnerAntritt', 'gegnerRede', 'gegnerLeer', 'duellGut', 'duellOffen', 'duellSchlecht', 'duellAbsage', 'friedeGut', 'friedeOffen', 'friedeSchlecht', 'division', 'streitSpannung', 'streitUebergabe', 'streitVertrag', 'kriegBeginn', 'kriegZug', 'kriegPost', 'kriegHeimkehr', 'kriegGedenken', 'streitEinigung', 'waagehaus'];
/** Daraus schreibt die Geschichte ihr Urteil. Nach dem ersten Sieg fällt davon nichts aus dem Buch, solange noch anderes darin steht. */
export const UNVERGESSEN: readonly Anlass[] = ['wahlGewonnen', 'wahlVerloren', 'gehalten', 'gebrochen', 'hunger', 'kaelte', 'einweihung', 'friedeGut', 'friedeOffen', 'friedeSchlecht'];
