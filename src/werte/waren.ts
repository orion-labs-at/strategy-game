/** Alle Waren der ersten Version: Rohstoffe, dann die Nahrungskette, dann Fertiges. Waffen kommen später dazu. */
export const WAREN = {
  holz: { name: 'Holz' },
  stein: { name: 'Stein' },
  kohle: { name: 'Kohle' },
  erz: { name: 'Erz' },
  oel: { name: 'Öl' },
  stahl: { name: 'Stahl' },
  getreide: { name: 'Getreide' },
  mehl: { name: 'Mehl' },
  vieh: { name: 'Vieh' },
  nahrung: { name: 'Nahrung' },
  gueter: { name: 'Güter' },
} as const;

export type Ware = keyof typeof WAREN;
export const WARENLISTE = Object.keys(WAREN) as Ware[];
export type Mengen = Partial<Record<Ware, number>>;
