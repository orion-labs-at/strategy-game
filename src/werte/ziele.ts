export interface Zielwerte {
  umfang: 'land' | 'europa';
  titel: string; text: string;
  menge: number; monate: number;
  /** Nur in `europa` */
  ansehen: number;
  /** Zustimmung aller Gruppen, wenn es gelingt. Ohne Angabe gilt ZIELREGEL. */
  stimmung?: number;
  /** Erst nach dem ersten Wahlsieg */
  spaeter?: true;
}

/** Staatsziele: selbst gewählt, mit Frist. Wer liefert, gewinnt Zustimmung, in `europa` auch Ansehen. Gezählt wird ab dem Tag der Wahl. */
export const ZIELE = {
  raeumen: { umfang: 'land', titel: 'Steine weg, Straße frei', text: '12 Trümmerfelder räumen', menge: 12, monate: 12, ansehen: 0, stimmung: 4 },
  wohnungen: { umfang: 'land', titel: 'Ein Schlüssel für jeden', text: 'Wohnraum für 70 Menschen mehr', menge: 70, monate: 14, ansehen: 0, stimmung: 5 },
  guteHaeuser: { umfang: 'land', titel: 'Tapete statt Dachpappe', text: '8 Häuser mehr, die besser sind als Notwohnungen', menge: 8, monate: 16, ansehen: 0, stimmung: 5 },
  landgueter: { umfang: 'land', titel: 'Töpfe, Schuhe, Radios', text: '260 Güter herstellen', menge: 260, monate: 12, ansehen: 0, stimmung: 4 },
  landstrom: { umfang: 'land', titel: 'Licht bis unters Dach', text: '16 Strom mehr als heute', menge: 16, monate: 14, ansehen: 0, stimmung: 4 },
  brotvorrat: { umfang: 'land', titel: 'Volle Speicher', text: '60 Nahrung mehr im Lager als heute', menge: 60, monate: 12, ansehen: 0, stimmung: 4 },
  schienen: { umfang: 'europa', titel: 'Ein Land auf Schienen', text: 'Bahn in 2 weiteren Regionen', menge: 2, monate: 48, ansehen: 14 },
  strassen: { umfang: 'europa', titel: 'Raus aus dem Schlamm', text: '3 neue Straßen', menge: 3, monate: 30, ansehen: 8 },
  aufstieg: { umfang: 'europa', titel: 'Kein Tal zurücklassen', text: '3 Ausbaustufen in deinen Regionen', menge: 3, monate: 48, ansehen: 14 },
  licht: { umfang: 'europa', titel: 'Licht in jedem Haus', text: '12 Strom mehr als heute', menge: 12, monate: 36, ansehen: 9 },
  export: { umfang: 'europa', titel: 'Von hier in alle Welt', text: 'Waren für 250 Geld ausführen', menge: 250, monate: 36, ansehen: 11 },
  gueter: { umfang: 'europa', titel: 'Volle Schaufenster', text: '120 Güter herstellen', menge: 120, monate: 30, ansehen: 9 },
  schulen: { umfang: 'europa', titel: 'Jedes Kind lernt lesen', text: 'Schulen in 2 weiteren Regionen', menge: 2, monate: 36, ansehen: 9 },
  volk: { umfang: 'europa', titel: 'Ein Land wächst', text: '30 Einwohner mehr in der Hauptstadt', menge: 30, monate: 36, ansehen: 8 },
  kuehlschrank: { umfang: 'land', titel: 'Ein Kühlschrank in jeder Küche', text: '400 Güter herstellen', menge: 400, monate: 12, ansehen: 0, stimmung: 5, spaeter: true },
  fliesen: { umfang: 'land', titel: 'Fliesen im Bad', text: '6 Häuser mehr auf der besten Stufe', menge: 6, monate: 18, ansehen: 0, stimmung: 5, spaeter: true },
  werkbank: { umfang: 'land', titel: 'Jede Hand hat Arbeit', text: '40 Arbeitsplätze mehr', menge: 40, monate: 16, ansehen: 0, stimmung: 5, spaeter: true },
} as const satisfies Record<string, Zielwerte>;
export type Zielart = keyof typeof ZIELE;
export const ZIELLISTE = Object.keys(ZIELE) as Zielart[];
export const zielwerte = (z: Zielart): Zielwerte => ZIELE[z];
export const ZIELREGEL = { ab: 6, /** In `land` steht die erste Frage schon früh an. */ abLand: 2, pause: 3, auswahl: 3, /** Bleibt bis zur Wahl weniger als dieser Teil der Frist, steht das Ziel nicht mehr zur Wahl. */ mindestfrist: 0.6, stimmung: 6, verfehlt: { ansehen: -4, stimmung: -3 } };

/** Aus diesen Teilen ergibt sich der Platz in der Rangliste. */
export const RANGLISTE = { jeStufe: 4, jeEinwohner: 0.15, ansehen: 1, wechselMelden: 3 };
