import type { Mengen } from './waren';

/** Was ein Betrieb in seiner Umgebung braucht. `voll` Felder ergeben 100 % Ertrag. */
export interface Standort {
  quelle: 'gras' | 'wald' | 'gebirge' | 'erz' | 'oel' | 'fluss';
  voll: number;
  grund: string;
}

export interface GebaeudeWerte {
  name: string;
  beschreibung: string;
  /** Baumaterial, das Träger zur Baustelle bringen */
  kosten: Mengen;
  geld: number;
  /** Reine Bauzeit in Sekunden, wenn alles Material da ist. 12 Sekunden sind ein Monat, siehe docs/REGELN.md. */
  bauzeit: number;
  arbeiter: number;
  wohnraum?: number;
  /** Träger können hier Waren abgeben und holen. */
  lager?: boolean;
  /** Radius in Feldern, um den das Gebäude Gebiet beansprucht */
  gebiet?: number;
  betrieb?: { dauer: number; eingang?: Mengen; ausgang: Mengen };
  standort?: Standort;
  /** Steht am Anfang da und lässt sich weder bauen noch abreißen. */
  fest?: boolean;
}

export const GEBAEUDE = {
  sitz: {
    name: 'Regierungssitz',
    beschreibung: 'Herz deines Staates und erstes Lager.',
    kosten: {}, geld: 0, bauzeit: 0, arbeiter: 0,
    wohnraum: 40, lager: true, gebiet: 8, fest: true,
  },
  wohnhaus: {
    name: 'Wohnhaus',
    beschreibung: 'Platz für 14 Einwohner. Mehr Einwohner bedeuten mehr Arbeitskräfte und Steuern.',
    kosten: { holz: 5, stein: 3 }, geld: 10, bauzeit: 12, arbeiter: 0, wohnraum: 14,
  },
  bauernhof: {
    name: 'Bauernhof',
    beschreibung: 'Erzeugt Nahrung. Braucht freies Grasland ringsum.',
    kosten: { holz: 5 }, geld: 10, bauzeit: 12, arbeiter: 3,
    betrieb: { dauer: 13, ausgang: { nahrung: 6 } },
    standort: { quelle: 'gras', voll: 11, grund: 'Zu wenig freies Grasland ringsum.' },
  },
  holzfaeller: {
    name: 'Holzfäller',
    beschreibung: 'Schlägt Holz. Muss nah am Wald stehen.',
    kosten: { holz: 3 }, geld: 8, bauzeit: 12, arbeiter: 2,
    betrieb: { dauer: 12, ausgang: { holz: 3 } },
    standort: { quelle: 'wald', voll: 5, grund: 'Zu weit weg vom Wald.' },
  },
  steinbruch: {
    name: 'Steinbruch',
    beschreibung: 'Bricht Stein. Muss nah am Gebirge stehen.',
    kosten: { holz: 5 }, geld: 10, bauzeit: 24, arbeiter: 3,
    betrieb: { dauer: 13, ausgang: { stein: 3 } },
    standort: { quelle: 'gebirge', voll: 3, grund: 'Zu weit weg vom Gebirge.' },
  },
  erzmine: {
    name: 'Erzmine',
    beschreibung: 'Fördert Erz. Braucht ein Erzvorkommen in der Nähe.',
    kosten: { holz: 8, stein: 4 }, geld: 25, bauzeit: 36, arbeiter: 4,
    betrieb: { dauer: 15, ausgang: { erz: 3 } },
    standort: { quelle: 'erz', voll: 3, grund: 'Kein Erz in der Nähe.' },
  },
  oelfoerderung: {
    name: 'Ölförderung',
    beschreibung: 'Pumpt Öl. Braucht ein Ölfeld in der Nähe.',
    kosten: { holz: 6, stein: 6 }, geld: 40, bauzeit: 36, arbeiter: 3,
    betrieb: { dauer: 15, ausgang: { oel: 3 } },
    standort: { quelle: 'oel', voll: 2, grund: 'Kein Öl in der Nähe.' },
  },
  stahlwerk: {
    name: 'Stahlwerk',
    beschreibung: 'Schmilzt aus 2 Erz und 1 Öl 2 Stahl.',
    kosten: { holz: 8, stein: 10 }, geld: 50, bauzeit: 48, arbeiter: 5,
    betrieb: { dauer: 15, eingang: { erz: 2, oel: 1 }, ausgang: { stahl: 2 } },
  },
  fabrik: {
    name: 'Fabrik',
    beschreibung: 'Macht aus 1 Stahl und 1 Holz 3 Güter. Das Volk kauft sie und füllt die Staatskasse.',
    kosten: { holz: 8, stein: 10 }, geld: 50, bauzeit: 48, arbeiter: 5,
    betrieb: { dauer: 15, eingang: { stahl: 1, holz: 1 }, ausgang: { gueter: 3 } },
  },
  kraftwerk: {
    name: 'Kraftwerk',
    beschreibung: 'Liefert 10 Strom und verbrennt dafür Öl. Ohne Strom laufen Gruben und Werke langsamer.',
    kosten: { holz: 4, stein: 14, stahl: 4 }, geld: 50, bauzeit: 84, arbeiter: 3,
    betrieb: { dauer: 15, eingang: { oel: 1 }, ausgang: {} },
  },
  flusskraftwerk: {
    name: 'Flusskraftwerk',
    beschreibung: 'Liefert 6 Strom ganz ohne Brennstoff. Muss am Fluss stehen und dauert lange.',
    kosten: { holz: 6, stein: 22, stahl: 5 }, geld: 70, bauzeit: 144, arbeiter: 1,
    standort: { quelle: 'fluss', voll: 2, grund: 'Zu weit weg vom Fluss.' },
  },
  lagerhaus: {
    name: 'Lagerhaus',
    beschreibung: 'Verkürzt die Wege. Betriebe in der Nähe liefern hierher statt zum Regierungssitz.',
    kosten: { holz: 8, stein: 5 }, geld: 20, bauzeit: 24, arbeiter: 1, lager: true,
  },
  vorposten: {
    name: 'Vorposten',
    beschreibung: 'Erweitert dein Gebiet um 5 Felder in jede Richtung.',
    kosten: { holz: 8, stein: 6 }, geld: 30, bauzeit: 24, arbeiter: 0, gebiet: 5,
  },
} as const satisfies Record<string, GebaeudeWerte>;

export type GebaeudeTyp = keyof typeof GEBAEUDE;
/** Gleiche Tabelle, aber mit allen freiwilligen Feldern sichtbar. */
export const gebaeudeWerte = (typ: GebaeudeTyp): GebaeudeWerte => GEBAEUDE[typ];

/** Reihenfolge im Baumenü */
export const BAUMENUE: { titel: string; typen: GebaeudeTyp[] }[] = [
  { titel: 'Versorgung', typen: ['wohnhaus', 'bauernhof', 'holzfaeller', 'steinbruch'] },
  { titel: 'Industrie', typen: ['erzmine', 'oelfoerderung', 'stahlwerk', 'fabrik'] },
  { titel: 'Strom', typen: ['kraftwerk', 'flusskraftwerk'] },
  { titel: 'Ausbau', typen: ['lagerhaus', 'vorposten'] },
];

export const BAUREGELN = {
  /** Umkreis, in dem Betriebe ihre Quelle suchen */
  standortRadius: 2,
  /** Darunter lohnt sich der Standort nicht und der Bau wird abgelehnt. */
  mindestErtrag: 0.3,
  hoechstErtrag: 1.2,
  /** Mindestabstand zwischen zwei Gebäuden, die Gebiet beanspruchen */
  abstandStellungen: 2.5,
};
