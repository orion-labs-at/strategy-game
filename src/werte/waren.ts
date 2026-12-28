/** Alle Waren der Etappe 1. Waffen kommen mit Etappe 4 dazu. */
export const WAREN = {
  holz: { name: 'Holz' },
  stein: { name: 'Stein' },
  nahrung: { name: 'Nahrung' },
  erz: { name: 'Erz' },
  oel: { name: 'Öl' },
  stahl: { name: 'Stahl' },
  gueter: { name: 'Güter' },
} as const;

export type Ware = keyof typeof WAREN;
export const WARENLISTE = Object.keys(WAREN) as Ware[];
export type Mengen = Partial<Record<Ware, number>>;
