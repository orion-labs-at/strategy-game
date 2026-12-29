/** Staatsziele: selbst gewählt, mit Frist. Wer liefert, gewinnt Ansehen und Zustimmung. */
export const ZIELE = {
  schienen: { titel: 'Ein Land auf Schienen', text: 'Bahn in 2 weiteren Regionen', menge: 2, monate: 48, ansehen: 14 },
  strassen: { titel: 'Raus aus dem Schlamm', text: '3 neue Straßen', menge: 3, monate: 30, ansehen: 8 },
  aufstieg: { titel: 'Kein Tal zurücklassen', text: '3 Ausbaustufen in deinen Regionen', menge: 3, monate: 48, ansehen: 14 },
  licht: { titel: 'Licht in jedem Haus', text: '12 Strom mehr als heute', menge: 12, monate: 36, ansehen: 9 },
  export: { titel: 'Von hier in alle Welt', text: 'Waren für 250 Geld ausführen', menge: 250, monate: 36, ansehen: 11 },
  gueter: { titel: 'Volle Schaufenster', text: '120 Güter herstellen', menge: 120, monate: 30, ansehen: 9 },
  schulen: { titel: 'Jedes Kind lernt lesen', text: 'Schulen in 2 weiteren Regionen', menge: 2, monate: 36, ansehen: 9 },
  volk: { titel: 'Ein Land wächst', text: '30 Einwohner mehr in der Hauptstadt', menge: 30, monate: 36, ansehen: 8 },
} as const satisfies Record<string, { titel: string; text: string; menge: number; monate: number; ansehen: number }>;
export type Zielart = keyof typeof ZIELE;
export const ZIELLISTE = Object.keys(ZIELE) as Zielart[];
export const ZIELREGEL = { ab: 6, pause: 3, auswahl: 3, stimmung: 6, verfehlt: { ansehen: -4, stimmung: -3 } };

/** Aus diesen Teilen ergibt sich der Platz in der Rangliste. */
export const RANGLISTE = { jeStufe: 4, jeEinwohner: 0.15, ansehen: 1, wechselMelden: 3 };
