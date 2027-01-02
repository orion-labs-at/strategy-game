import type { Mengen } from './waren';

/** Was ein Betrieb in seiner Umgebung braucht. `voll` Felder ergeben 100 % Ertrag. */
export interface Standort {
  quelle: 'gras' | 'wald' | 'gebirge' | 'kohle' | 'erz' | 'oel' | 'fluss';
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
  /** Steht am Anfang da und lässt sich nur räumen. Das kostet Geld und bringt Baumaterial. */
  raeumen?: { geld: number; bringt: Mengen };
  /** Fehlt in `land`: Dort liegt überall eine Stadt mit Lager in der Nähe, und die Grenzen stehen fest. */
  nurEuropa?: true;
}

export const GEBAEUDE = {
  sitz: {
    name: 'Regierungssitz',
    beschreibung: 'Herz deines Staates und erstes Lager.',
    kosten: {}, geld: 0, bauzeit: 0, arbeiter: 0,
    wohnraum: 40, lager: true, gebiet: 8, fest: true,
  },
  stadtkern: {
    name: 'Rathaus und Markt',
    beschreibung: 'Herz einer Stadt und ihr Lager. Betriebe in der Nähe liefern hierher.',
    kosten: {}, geld: 0, bauzeit: 0, arbeiter: 0,
    wohnraum: 10, lager: true, fest: true,
  },
  ruine: {
    name: 'Trümmer',
    beschreibung: 'Vom Krieg zerstört. Räumen hebt die Stimmung, macht Bauland frei und bringt Stein und Stahl.',
    kosten: {}, geld: 0, bauzeit: 0, arbeiter: 0,
    raeumen: { geld: 6, bringt: { stein: 7, stahl: 1 } },
  },
  wohnhaus: {
    name: 'Wohnhaus',
    beschreibung: 'Notwohnungen für 14 Menschen. Sind Nahrung, Kohle, Güter und Strom da, werden sie von selbst besser und größer.',
    kosten: { holz: 5, stein: 3 }, geld: 10, bauzeit: 12, arbeiter: 0, wohnraum: 14,
  },
  bauernhof: {
    name: 'Bauernhof',
    beschreibung: 'Baut Getreide an. Braucht freies Grasland ringsum. Zwei bis drei Höfe lasten eine Mühle aus.',
    kosten: { holz: 5 }, geld: 10, bauzeit: 12, arbeiter: 3,
    betrieb: { dauer: 13, ausgang: { getreide: 4 } },
    standort: { quelle: 'gras', voll: 11, grund: 'Zu wenig freies Grasland ringsum.' },
  },
  muehle: {
    name: 'Mühle',
    beschreibung: 'Mahlt 8 Getreide zu 8 Mehl. Das reicht für zwei Bäckereien.',
    kosten: { holz: 5, stein: 3 }, geld: 12, bauzeit: 24, arbeiter: 2,
    betrieb: { dauer: 12, eingang: { getreide: 8 }, ausgang: { mehl: 8 } },
  },
  baeckerei: {
    name: 'Bäckerei',
    beschreibung: 'Backt aus 4 Mehl 9 Nahrung. Eine Bäckerei macht rund 80 Einwohner satt.',
    kosten: { holz: 4, stein: 3 }, geld: 12, bauzeit: 24, arbeiter: 2,
    betrieb: { dauer: 13, eingang: { mehl: 4 }, ausgang: { nahrung: 9 } },
  },
  viehhof: {
    name: 'Viehhof',
    beschreibung: 'Zieht auf Weiden Vieh auf. Braucht freies Grasland und etwas Getreide als Futter.',
    kosten: { holz: 6 }, geld: 14, bauzeit: 24, arbeiter: 2,
    betrieb: { dauer: 13, eingang: { getreide: 1 }, ausgang: { vieh: 3 } },
    standort: { quelle: 'gras', voll: 11, grund: 'Zu wenig freies Grasland ringsum.' },
  },
  schlachthof: {
    name: 'Schlachthof',
    beschreibung: 'Macht aus 5 Vieh 9 Nahrung, haltbar in Dosen. Zwei Viehhöfe lasten ihn aus.',
    kosten: { holz: 5, stein: 5 }, geld: 20, bauzeit: 24, arbeiter: 3,
    betrieb: { dauer: 13, eingang: { vieh: 5 }, ausgang: { nahrung: 9 } },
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
  zeche: {
    name: 'Zeche',
    beschreibung: 'Fördert Kohle für warme Wohnungen, Stahl und Strom. Braucht ein Kohlevorkommen in der Nähe.',
    kosten: { holz: 8, stein: 4 }, geld: 22, bauzeit: 36, arbeiter: 4,
    betrieb: { dauer: 13, ausgang: { kohle: 4 } },
    standort: { quelle: 'kohle', voll: 3, grund: 'Keine Kohle in der Nähe.' },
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
    beschreibung: 'Pumpt Öl für die Ausfuhr. Geld bringt es, wenn du es im Handel verkaufst. Braucht ein Ölfeld in der Nähe.',
    kosten: { holz: 6, stein: 6 }, geld: 40, bauzeit: 36, arbeiter: 3,
    betrieb: { dauer: 15, ausgang: { oel: 3 } },
    standort: { quelle: 'oel', voll: 2, grund: 'Kein Öl in der Nähe.' },
  },
  stahlwerk: {
    name: 'Stahlwerk',
    beschreibung: 'Schmilzt aus 2 Erz und 1 Kohle 2 Stahl.',
    kosten: { holz: 8, stein: 10 }, geld: 50, bauzeit: 48, arbeiter: 5,
    betrieb: { dauer: 15, eingang: { erz: 2, kohle: 1 }, ausgang: { stahl: 2 } },
  },
  fabrik: {
    name: 'Fabrik',
    beschreibung: 'Macht aus 1 Stahl und 1 Holz 3 Güter. Ohne Güter wird kein Haus besser.',
    kosten: { holz: 8, stein: 10 }, geld: 50, bauzeit: 48, arbeiter: 5,
    betrieb: { dauer: 15, eingang: { stahl: 1, holz: 1 }, ausgang: { gueter: 3 } },
  },
  kraftwerk: {
    name: 'Kraftwerk',
    beschreibung: 'Liefert 10 Strom und verbrennt dafür Kohle. Ohne Strom laufen Gruben und Werke langsamer.',
    kosten: { holz: 4, stein: 14, stahl: 4 }, geld: 50, bauzeit: 84, arbeiter: 3,
    betrieb: { dauer: 15, eingang: { kohle: 2 }, ausgang: {} },
  },
  flusskraftwerk: {
    name: 'Flusskraftwerk',
    beschreibung: 'Liefert 6 Strom ganz ohne Brennstoff. Muss am Fluss stehen und dauert lange.',
    kosten: { holz: 6, stein: 22, stahl: 5 }, geld: 70, bauzeit: 144, arbeiter: 1,
    standort: { quelle: 'fluss', voll: 2, grund: 'Zu weit weg vom Fluss.' },
  },
  lagerhaus: {
    name: 'Lagerhaus',
    beschreibung: 'Verkürzt die Wege. Betriebe in der Nähe liefern hierher statt in die Stadt.',
    kosten: { holz: 8, stein: 5 }, geld: 20, bauzeit: 24, arbeiter: 1, lager: true, nurEuropa: true,
  },
  vorposten: {
    name: 'Vorposten',
    beschreibung: 'Erweitert dein Gebiet um 5 Felder in jede Richtung.',
    kosten: { holz: 8, stein: 6 }, geld: 30, bauzeit: 24, arbeiter: 0, gebiet: 5, nurEuropa: true,
  },
} as const satisfies Record<string, GebaeudeWerte>;

export type GebaeudeTyp = keyof typeof GEBAEUDE;
/** Gleiche Tabelle, aber mit allen freiwilligen Feldern sichtbar. */
export const gebaeudeWerte = (typ: GebaeudeTyp): GebaeudeWerte => GEBAEUDE[typ];

/** Reihenfolge im Baumenü */
export const BAUMENUE: { titel: string; typen: GebaeudeTyp[] }[] = [
  { titel: 'Wohnen und Lager', typen: ['wohnhaus', 'lagerhaus', 'vorposten'] },
  { titel: 'Nahrung', typen: ['bauernhof', 'muehle', 'baeckerei', 'viehhof', 'schlachthof'] },
  { titel: 'Rohstoffe', typen: ['holzfaeller', 'steinbruch', 'zeche', 'erzmine', 'oelfoerderung'] },
  { titel: 'Industrie', typen: ['stahlwerk', 'fabrik'] },
  { titel: 'Strom', typen: ['kraftwerk', 'flusskraftwerk'] },
];

/** Alle Betriebe mit Ware in Verarbeitungsreihenfolge: Wer etwas braucht, kommt nach dem, der es herstellt. */
export const KETTE: GebaeudeTyp[] = (() => {
  const offen = (Object.keys(GEBAEUDE) as GebaeudeTyp[]).filter(t => Object.keys(gebaeudeWerte(t).betrieb?.ausgang ?? {}).length), reihe: GebaeudeTyp[] = [];
  while (offen.length) {
    const da = (w: string) => !offen.some(t => w in gebaeudeWerte(t).betrieb!.ausgang);
    const i = offen.findIndex(t => Object.keys(gebaeudeWerte(t).betrieb!.eingang ?? {}).every(da));
    reihe.push(...offen.splice(Math.max(0, i), 1));
  }
  return reihe;
})();

export const BAUREGELN = {
  /** Umkreis, in dem Betriebe ihre Quelle suchen */
  standortRadius: 2,
  /** Darunter lohnt sich der Standort nicht und der Bau wird abgelehnt. */
  mindestErtrag: 0.3,
  hoechstErtrag: 1.2,
  /** Mindestabstand zwischen zwei Gebäuden, die Gebiet beanspruchen */
  abstandStellungen: 2.5,
  /** Von den freien Feldern, die man von einem Lager aus erreicht, muss dieser Anteil offen bleiben. Gezählt wird bis `auslauf`, geprüft für Lager in diesem Umkreis. */
  auslaufAnteil: 0.6, auslauf: 60, auslaufRadius: 9,
};
