/**
 * Titel, die ein Geschichtsbuch einer Amtszeit gibt. Trifft ein schwerer zu, gewinnt der erste der Liste, sonst der mit dem größten Wert.
 * Noch ohne Schwellen, Sätze und Gründe: Die kommen mit `schreibeUrteil`.
 */
export interface Urteilswerte { titel: string; schwer?: true }
export const URTEILE = {
  verjagt: { titel: 'Aus dem Amt gejagt', schwer: true },
  teller: { titel: 'Leere Teller, kalte Öfen', schwer: true },
  wortbruch: { titel: 'Das gebrochene Wort', schwer: true },
  rotstift: { titel: 'Die mit dem Rotstift', schwer: true },
  angefangen: { titel: 'Vieles angefangen', schwer: true },
  baumeister: { titel: 'Die Baumeister' },
  reformer: { titel: 'Die Reformer' },
  steine: { titel: 'Die Steine sind weg' },
  dach: { titel: 'Ein Dach für alle' },
  schaufenster: { titel: 'Volle Schaufenster' },
  geldschrank: { titel: 'Der volle Geldschrank' },
  tisch: { titel: 'Alle an einem Tisch' },
  waechst: { titel: 'Das Land wächst' },
  arbeit: { titel: 'Arbeit für jeden' },
  wort: { titel: 'Versprochen und gehalten' },
  verwaltet: { titel: 'Ordentlich verwaltet' },
} as const satisfies Record<string, Urteilswerte>;
export type Urteilstitel = keyof typeof URTEILE;
export const URTEILSREGEL = { hoechstens: 12 };
