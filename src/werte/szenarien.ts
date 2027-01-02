import type { GebaeudeTyp } from './gebaeude';
import type { Anteile } from './politik';
import type { Ware } from './waren';

/** Was zu Beginn in und um eine Stadt steht. `haeuser` zählt je Wohnstufe, `betriebe` laufen vom ersten Tag an. */
export interface Startstadt {
  haeuser: readonly [number, number];
  ruinen: number;
  betriebe: readonly GebaeudeTyp[];
}
export interface Startbezirk {
  /** Menschen ohne Wohnung im Januar 1950 */
  suchende: number;
  /** Stimmung der drei Gruppen am ersten Tag */
  stimmung: Anteile;
}

/**
 * Westdeutschland, Januar 1950: zehn Städte, halb zerstört, halb schon wieder am Arbeiten.
 * Die Lage passt zur Gegend: Kohle und Stahl an der Ruhr, Höfe im Norden und in Bayern, Fabriken in Hessen und Schwaben.
 * Der Startwert verteilt nur, wo genau Häuser und Trümmer liegen.
 */
export const WESTDEUTSCHLAND_1950 = {
  geld: 240,
  vorrat: { holz: 34, stein: 14, kohle: 67, erz: 10, oel: 0, stahl: 6, getreide: 20, mehl: 10, vieh: 6, nahrung: 80, gueter: 12 } satisfies Record<Ware, number>,
  staedte: {
    Bonn: { haeuser: [0, 1], ruinen: 2, betriebe: ['baeckerei'] },
    Hamburg: { haeuser: [2, 1], ruinen: 6, betriebe: ['muehle', 'baeckerei', 'bauernhof', 'holzfaeller'] },
    Bremen: { haeuser: [2, 0], ruinen: 3, betriebe: ['bauernhof', 'viehhof', 'schlachthof'] },
    Hannover: { haeuser: [3, 0], ruinen: 5, betriebe: ['bauernhof', 'bauernhof', 'baeckerei'] },
    Essen: { haeuser: [4, 0], ruinen: 8, betriebe: ['zeche', 'zeche', 'stahlwerk', 'kraftwerk'] },
    Köln: { haeuser: [3, 0], ruinen: 7, betriebe: ['baeckerei', 'erzmine', 'fabrik'] },
    Frankfurt: { haeuser: [2, 1], ruinen: 5, betriebe: ['fabrik', 'baeckerei', 'steinbruch', 'holzfaeller'] },
    Stuttgart: { haeuser: [2, 1], ruinen: 5, betriebe: ['fabrik', 'bauernhof', 'holzfaeller'] },
    Nürnberg: { haeuser: [2, 0], ruinen: 4, betriebe: ['bauernhof', 'viehhof', 'holzfaeller'] },
    München: { haeuser: [2, 0], ruinen: 2, betriebe: ['bauernhof', 'bauernhof', 'muehle', 'baeckerei'] },
  } satisfies Record<string, Startstadt>,
  /** Bezirke mit Wohnungsnot, Trümmern und schlechten Straßen sind unzufriedener. */
  bezirke: {
    Norddeutschland: { suchende: 30, stimmung: { arbeiter: 46, bauern: 52, unternehmer: 52 } },
    Ruhrgebiet: { suchende: 18, stimmung: { arbeiter: 47, bauern: 50, unternehmer: 56 } },
    Rheinland: { suchende: 14, stimmung: { arbeiter: 50, bauern: 51, unternehmer: 54 } },
    Hessen: { suchende: 10, stimmung: { arbeiter: 50, bauern: 50, unternehmer: 54 } },
    Schwaben: { suchende: 8, stimmung: { arbeiter: 52, bauern: 52, unternehmer: 57 } },
    Bayern: { suchende: 14, stimmung: { arbeiter: 49, bauern: 54, unternehmer: 50 } },
  } satisfies Record<string, Startbezirk>,
  /** Landstraßen zwischen den Städten. Die ersten liegen zuerst, spätere nutzen sie mit. */
  strassen: [
    ['Essen', 'Köln'], ['Köln', 'Bonn'], ['Bonn', 'Frankfurt'], ['Hannover', 'Essen'], ['Hamburg', 'Hannover'], ['Bremen', 'Hamburg'], ['Bremen', 'Hannover'],
    ['Frankfurt', 'Stuttgart'], ['Frankfurt', 'Nürnberg'], ['Hannover', 'Frankfurt'], ['Nürnberg', 'München'], ['Stuttgart', 'München'],
  ],
  meldung: 'Viele Städte liegen in Trümmern, und in 30 Monaten wird gewählt. Zuerst brauchen alle Brot und ein Dach über dem Kopf.',
} as const;
export type Bezirksname = keyof typeof WESTDEUTSCHLAND_1950.bezirke;

/** Wo im Umkreis einer Stadt gebaut wird, in Feldern */
export const STARTLAGE = {
  betrieb: 6, haus: 3, ruine: 3,
  /** Ist dort alles voll, wird bis zu dieser Entfernung weitergesucht. */
  hoechstens: 9,
  /** Auch wenn der Boden bei der Stadt weniger als diesen Ertrag bringt */
  ertrag: 0.6,
  /** Abzug je Feld Abstand zum Rathaus bei Betrieben, die einen besonderen Standort brauchen */
  fern: 0.25,
  /** Abzug für einen Platz auf dem Land, das ein Hof oder Holzfäller nutzt */
  acker: 2.5,
  /** So weit würfelt der Startwert die Plätze durcheinander */
  streuung: 1.6,
};
