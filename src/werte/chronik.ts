import type { Anlass } from './presse';

/** Das Geschichtsbuch einer Partie: höchstens so viele Einträge. Ist es voll, verschwindet das älteste Unwichtige. */
export const CHRONIK = { hoechstens: 72 };
/** Diese Schlagzeilen sind Wendepunkte und bleiben stehen. */
export const WENDEPUNKTE: readonly Anlass[] = ['wahlGewonnen', 'wahlVerloren', 'neuanfang', 'gehalten', 'gebrochen', 'hunger', 'kaelte', 'streik', 'geraeumt', 'stufe2', 'stufe3', 'zusageGebrochen'];
/** Diese Schlagzeilen berichten nur. Sie erklären nie, warum die Stimmung steigt oder fällt. */
export const NUR_BERICHT: readonly Anlass[] = ['wahlkampf', 'umfrageGut', 'umfrageSchlecht'];
