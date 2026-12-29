/** Die vier Gruppen des Volkes. Anteile ergeben zusammen 1. */
export const GRUPPEN = {
  arbeiter: { name: 'Arbeiter', anteil: 0.4, will: 'Arbeit, Essen, Güter, niedrige Steuern' },
  unternehmer: { name: 'Unternehmer', anteil: 0.2, will: 'niedrige Steuern, Industrie, kaufkräftige Kunden' },
  patrioten: { name: 'Patrioten', anteil: 0.2, will: 'Land, Ordnung, Ansehen' },
  buerger: { name: 'Bürgerbewegung', anteil: 0.2, will: 'freie Presse, Bildung, saubere Luft' },
} as const;
export type Gruppe = keyof typeof GRUPPEN;
export const GRUPPENLISTE = Object.keys(GRUPPEN) as Gruppe[];

export const PARTEIEN = {
  volksbund: { name: 'Aufbaubund', kurz: 'AB', farbe: '#2f6f9f', gruppe: null, sitze: 35 },
  arbeiterpartei: { name: 'Bund der Arbeit', kurz: 'BA', farbe: '#b8372d', gruppe: 'arbeiter', sitze: 20 },
  nationale: { name: 'Ordnungsliga', kurz: 'OL', farbe: '#6b4a2e', gruppe: 'patrioten', sitze: 18 },
  wirtschaft: { name: 'Freie Wirtschaft', kurz: 'FW', farbe: '#e0a21a', gruppe: 'unternehmer', sitze: 17 },
  buergerforum: { name: 'Bürgerkreis', kurz: 'BK', farbe: '#4f8f4a', gruppe: 'buerger', sitze: 10 },
} as const satisfies Record<string, { name: string; kurz: string; farbe: string; gruppe: Gruppe | null; sitze: number }>;
export type Partei = keyof typeof PARTEIEN;
/** Wie ein Staat regiert wird. Noch bestimmt das nur die Bots auf der Karte, siehe docs/PLAN.md. */
export type Staatsform = 'demokratie' | 'diktatur';
export const PARTEILISTE = Object.keys(PARTEIEN) as Partei[];

export interface Stufe {
  name: string;
  /** Wirkung auf den Zielwert der Stimmung */
  stimmung: Partial<Record<Gruppe, number>>;
  /** Wie sehr eine Partei diese Stufe will, -40 bis 40. Es zählt der Unterschied zur geltenden Stufe. */
  programm: Partial<Record<Partei, number>>;
  steuersatz?: number;
  /** Kosten je Einwohner und Monat */
  kosten?: number;
  /** Änderung des Arbeitstempos, 0.1 = 10 % schneller */
  tempo?: { alle?: number; hoefe?: number; industrie?: number };
  /** Anteil der Arbeitskräfte, der fehlt */
  dienst?: number;
}
export interface Gesetzwerte {
  name: string;
  frage: string;
  /** Zweidrittelmehrheit nötig */
  verfassung?: boolean;
  stufen: readonly Stufe[];
  /** Stufe, die 1950 gilt */
  start: number;
}

/** Acht Gesetze für Etappe 2. Wirkungen wachsen über mehrere Monate an. */
export const GESETZE = {
  steuern: {
    name: 'Steuern', frage: 'Wie viel nimmt der Staat?', start: 1,
    stufen: [
      { name: 'niedrig, 20 %', steuersatz: 0.2, stimmung: { arbeiter: 5, unternehmer: 8 }, programm: { volksbund: 0, arbeiterpartei: 0, nationale: 0, wirtschaft: 30, buergerforum: -12 } },
      { name: 'mittel, 30 %', steuersatz: 0.3, stimmung: {}, programm: {} },
      { name: 'hoch, 42 %', steuersatz: 0.42, stimmung: { arbeiter: -7, unternehmer: -12, patrioten: -2 }, programm: { volksbund: -18, arbeiterpartei: -20, nationale: -22, wirtschaft: -40, buergerforum: 8 } },
    ],
  },
  arbeitszeit: {
    name: 'Arbeitszeit', frage: 'Wie lange arbeitet das Land?', start: 1,
    stufen: [
      { name: '54 Stunden', tempo: { alle: 0.1 }, stimmung: { arbeiter: -13, unternehmer: 6, buerger: -5 }, programm: { volksbund: -8, arbeiterpartei: -40, nationale: 6, wirtschaft: 28, buergerforum: -26 } },
      { name: '48 Stunden', stimmung: {}, programm: {} },
      { name: '40 Stunden', tempo: { alle: -0.1 }, stimmung: { arbeiter: 9, unternehmer: -7, buerger: 4 }, programm: { volksbund: -2, arbeiterpartei: 40, nationale: -8, wirtschaft: -34, buergerforum: 22 } },
    ],
  },
  rente: {
    name: 'Rente', frage: 'Sorgt der Staat für die Alten?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Volksrente', kosten: 0.09, stimmung: { arbeiter: 7, unternehmer: -2, patrioten: 2, buerger: 4 }, programm: { volksbund: 10, arbeiterpartei: 36, nationale: 8, wirtschaft: -24, buergerforum: 20 } },
    ],
  },
  schule: {
    name: 'Schulpflicht', frage: 'Wer darf lernen?', start: 0,
    stufen: [
      { name: 'freiwillig', stimmung: {}, programm: {} },
      { name: 'acht Jahre für alle', kosten: 0.07, tempo: { alle: 0.06 }, stimmung: { arbeiter: 3, buerger: 9 }, programm: { volksbund: 12, arbeiterpartei: 18, nationale: 2, wirtschaft: -4, buergerforum: 40 } },
    ],
  },
  hoefe: {
    name: 'Bauernhilfe', frage: 'Bekommen Höfe Geld vom Staat?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Saatgut und Maschinen', kosten: 0.05, tempo: { hoefe: 0.2 }, stimmung: { arbeiter: 2, unternehmer: -1, patrioten: 4 }, programm: { volksbund: 14, arbeiterpartei: 8, nationale: 26, wirtschaft: -14, buergerforum: 2 } },
    ],
  },
  auflagen: {
    name: 'Rauchauflagen', frage: 'Wie sauber muss die Industrie sein?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Filterpflicht', tempo: { industrie: -0.1 }, stimmung: { arbeiter: 2, unternehmer: -6, buerger: 9 }, programm: { volksbund: 2, arbeiterpartei: 6, nationale: -6, wirtschaft: -32, buergerforum: 34 } },
    ],
  },
  wehrdienst: {
    name: 'Wehrdienst', frage: 'Muss jeder dienen?', start: 0,
    stufen: [
      { name: 'freiwillig', stimmung: {}, programm: {} },
      { name: 'Pflicht, 12 Monate', kosten: 0.03, dienst: 0.07, stimmung: { arbeiter: -3, unternehmer: -3, patrioten: 13, buerger: -10 }, programm: { volksbund: 4, arbeiterpartei: -14, nationale: 40, wirtschaft: -8, buergerforum: -36 } },
    ],
  },
  presse: {
    name: 'Pressegesetz', frage: 'Wer entscheidet, was gedruckt wird?', verfassung: true, start: 0,
    stufen: [
      { name: 'freie Presse', stimmung: { buerger: 6 }, programm: { buergerforum: 30, wirtschaft: 6, arbeiterpartei: 8 } },
      { name: 'Aufsicht des Staates', kosten: 0.03, stimmung: { patrioten: 5, buerger: -14, unternehmer: -3 }, programm: { volksbund: 2, arbeiterpartei: -18, nationale: 30, wirtschaft: -14, buergerforum: -40 } },
    ],
  },
} as const satisfies Record<string, Gesetzwerte>;
export type Gesetz = keyof typeof GESETZE;
export const GESETZLISTE = Object.keys(GESETZE) as Gesetz[];
export const gesetzwerte = (g: Gesetz): Gesetzwerte => GESETZE[g];

export const PARLAMENT = {
  mehrheit: 51,
  verfassungsmehrheit: 67,
  /** Monate vom Antrag bis zur Abstimmung */
  beratung: 3,
  /** Monate, bis ein Gesetz voll wirkt */
  anlauf: 6,
  /** Dasselbe Gesetz ruht nach einer Abstimmung so lange. */
  sperre: 12,
  /** Ab dieser Haltung stimmt eine halbe Fraktion zu, über 0 die ganze. */
  halbAb: -15,
  zusage: 25,
  /** Eine Zusage muss in so vielen Monaten eingelöst sein. */
  zusageFrist: 14,
  groll: -30,
  grollMonate: 24,
  rede: 16,
  redeKosten: 40,
  redeSperre: 6,
};

export const WAHL = { erste: 30, alle: 48, noetig: 50, umsturzUnter: 22, umsturzMonate: 5 };

export const STIMMUNG = {
  start: 56,
  grundwert: 52,
  /** So schnell folgt die Stimmung ihren Ursachen, je Monat */
  folge: 0.16,
  /** Gruppen ziehen sich gegenseitig mit. */
  ansteckung: 0.07,
  /** Eine Bewegung trägt sich selbst weiter. */
  schwung: 0.22,
  streikUnter: 27,
  streikMonate: 3,
  streikTempo: 0.5,
  /** Güter je Einwohner werden mit den Jahren selbstverständlich. */
  gewoehnungAb: 14,
  /** Ab diesem Monat wächst der Wunsch nach Fortschritt, bis zum Höchstwert. Nur Gesetze und Wohlstand gleichen das aus. */
  erwartungAb: 12,
  erwartungJeJahr: 1.5,
  erwartungHoechstens: 13,
};

export const VERSPRECHEN = {
  wohnraum: { titel: 'Wohnraum für alle', text: 'Mindestens 12 freie Wohnplätze.' },
  arbeit: { titel: 'Arbeit für alle', text: 'Höchstens 10 % ohne Arbeit.' },
  brot: { titel: 'Volle Speicher', text: 'Mindestens 60 Nahrung im Lager.' },
  gueter: { titel: 'Volle Regale', text: 'Güter für das ganze Volk.' },
} as const;
export type Versprechen = keyof typeof VERSPRECHEN;
export const VERSPRECHEN_REGEL = { frist: 10, sofort: 8, gehalten: 7, gebrochen: -13 };

export const BLAETTER = {
  rundfunk: { name: 'Landesrundfunk', art: 'Staatssender' },
  tagblatt: { name: 'Tagblatt', art: 'Tageszeitung' },
  rufer: { name: 'Der Rufer', art: 'Boulevard' },
  boerse: { name: 'Handelsbote', art: 'Wirtschaft' },
  flugblatt: { name: 'Flugblatt', art: 'heimlich gedruckt' },
} as const;
export type Blatt = keyof typeof BLAETTER;
