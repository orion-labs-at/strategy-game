/** Die drei Gruppen des Volkes. Wie viele zu welcher gehören, hängt am Bezirk. */
export const GRUPPEN = {
  arbeiter: { name: 'Arbeiter', will: 'eine Wohnung, Arbeit, billiges Brot und niedrige Lohnsteuer' },
  bauern: { name: 'Bauern', will: 'genug Höfe, Mühlen und Schlachthöfe als Käufer, kurze Wege' },
  unternehmer: { name: 'Unternehmer', will: 'niedrige Gewinnsteuer, Strom, Kohle und Kunden mit Geld' },
} as const;
export type Gruppe = keyof typeof GRUPPEN;
export const GRUPPENLISTE = Object.keys(GRUPPEN) as Gruppe[];

export type Anteile = Record<Gruppe, number>;
const an = (arbeiter: number, bauern: number, unternehmer: number): Anteile => ({ arbeiter, bauern, unternehmer });
/** Anteile der Gruppen je Bezirk, zusammen immer 1. `europa` gilt für jede Hauptstadtregion im Testlauf. */
export const ANTEILE = {
  europa: an(0.5, 0.25, 0.25),
  Norddeutschland: an(0.42, 0.38, 0.2),
  Ruhrgebiet: an(0.74, 0.06, 0.2),
  Rheinland: an(0.48, 0.24, 0.28),
  Hessen: an(0.48, 0.27, 0.25),
  Schwaben: an(0.46, 0.28, 0.26),
  Bayern: an(0.36, 0.44, 0.2),
} as const satisfies Record<string, Anteile>;

export const PARTEIEN = {
  volksbund: { name: 'Aufbaubund', kurz: 'AB', farbe: '#2f6f9f', gruppe: null, sitze: 36 },
  arbeiterpartei: { name: 'Bund der Arbeit', kurz: 'BA', farbe: '#b8372d', gruppe: 'arbeiter', sitze: 27 },
  wirtschaft: { name: 'Freie Wirtschaft', kurz: 'FW', farbe: '#e0a21a', gruppe: 'unternehmer', sitze: 20 },
  hofbund: { name: 'Hofbund', kurz: 'HB', farbe: '#4f8f4a', gruppe: 'bauern', sitze: 17 },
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
  /** Kosten je Einwohner und Monat */
  kosten?: number;
  /** Änderung des Arbeitstempos, 0.1 = 10 % schneller */
  tempo?: { alle?: number; hoefe?: number; industrie?: number };
  /** Um diesen Anteil werden neue Wohnhäuser billiger. */
  wohnhaus?: number;
  /** Um diesen Anteil werden Streiks seltener. */
  friede?: number;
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

/** Wirkungen wachsen über mehrere Monate an. Steuern beschließt die Regierung selbst, siehe steuern.ts. */
export const GESETZE = {
  wohnungsbau: {
    name: 'Wohnungsbau', frage: 'Wer baut die Wohnungen?', start: 0,
    stufen: [
      { name: 'der Markt', stimmung: {}, programm: {} },
      { name: 'Förderung', kosten: 0.02, wohnhaus: 0.25, stimmung: { arbeiter: 4 }, programm: { volksbund: 16, arbeiterpartei: 24, wirtschaft: 6, hofbund: -4 } },
      { name: 'Bauprogramm', kosten: 0.05, wohnhaus: 0.5, stimmung: { arbeiter: 8, bauern: -2, unternehmer: -3 }, programm: { volksbund: 2, arbeiterpartei: 38, wirtschaft: -18, hofbund: -14 } },
    ],
  },
  mitbestimmung: {
    name: 'Mitbestimmung', frage: 'Reden die Arbeiter im Betrieb mit?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Betriebsräte', friede: 0.45, stimmung: { arbeiter: 5, unternehmer: -4 }, programm: { volksbund: 6, arbeiterpartei: 30, wirtschaft: -22, hofbund: -2 } },
      { name: 'volle Mitsprache', friede: 0.85, tempo: { industrie: -0.04 }, stimmung: { arbeiter: 9, unternehmer: -11 }, programm: { volksbund: -34, arbeiterpartei: 38, wirtschaft: -40, hofbund: -22 } },
    ],
  },
  arbeitszeit: {
    name: 'Arbeitszeit', frage: 'Wie lange arbeitet das Land?', start: 1,
    stufen: [
      { name: '54 Stunden', tempo: { alle: 0.1 }, stimmung: { arbeiter: -13, bauern: -2, unternehmer: 6 }, programm: { volksbund: -8, arbeiterpartei: -40, wirtschaft: 28, hofbund: 2 } },
      { name: '48 Stunden', stimmung: {}, programm: {} },
      { name: '40 Stunden', tempo: { alle: -0.1 }, stimmung: { arbeiter: 9, bauern: 1, unternehmer: -7 }, programm: { volksbund: -2, arbeiterpartei: 40, wirtschaft: -34, hofbund: -10 } },
    ],
  },
  rente: {
    name: 'Rente', frage: 'Wovon leben die Alten?', start: 0,
    stufen: [
      { name: 'kleine Hilfe', stimmung: {}, programm: {} },
      { name: 'Volksrente', kosten: 0.08, stimmung: { arbeiter: 7, bauern: 4, unternehmer: -2 }, programm: { volksbund: 10, arbeiterpartei: 36, wirtschaft: -24, hofbund: 14 } },
    ],
  },
  schule: {
    name: 'Schulen', frage: 'Was ist uns Bildung wert?', start: 0,
    stufen: [
      { name: 'Unterricht in Schichten', stimmung: {}, programm: {} },
      { name: 'neue Schulen für alle', kosten: 0.06, tempo: { alle: 0.06 }, stimmung: { arbeiter: 5, bauern: 2, unternehmer: 3 }, programm: { volksbund: 12, arbeiterpartei: 26, wirtschaft: 8, hofbund: -4 } },
    ],
  },
  hoefe: {
    name: 'Bauernhilfe', frage: 'Bekommen Höfe Geld vom Staat?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Saatgut und Maschinen', kosten: 0.05, tempo: { hoefe: 0.2 }, stimmung: { arbeiter: -1, bauern: 11, unternehmer: -1 }, programm: { volksbund: 14, arbeiterpartei: 4, wirtschaft: -14, hofbund: 40 } },
    ],
  },
  auflagen: {
    name: 'Rauchauflagen', frage: 'Wie sauber muss die Industrie sein?', start: 0,
    stufen: [
      { name: 'keine', stimmung: {}, programm: {} },
      { name: 'Filterpflicht', tempo: { industrie: -0.1 }, stimmung: { arbeiter: 5, bauern: 5, unternehmer: -7 }, programm: { volksbund: 2, arbeiterpartei: 16, wirtschaft: -34, hofbund: 24 } },
    ],
  },
  presse: {
    name: 'Pressegesetz', frage: 'Wer entscheidet, was gedruckt wird?', verfassung: true, start: 0,
    stufen: [
      { name: 'freie Presse', stimmung: { arbeiter: 1, unternehmer: 2 }, programm: { arbeiterpartei: 8, wirtschaft: 6 } },
      { name: 'Aufsicht des Staates', kosten: 0.03, stimmung: { arbeiter: -7, bauern: -2, unternehmer: -6 }, programm: { volksbund: 2, arbeiterpartei: -24, wirtschaft: -18, hofbund: 10 } },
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

export const WAHL = {
  erste: 30, alle: 48, noetig: 50,
  /** So viele Monate vorher beginnt der Wahlkampf mit Umfragen je Bezirk. */
  wahlkampf: 6,
  /** So viele Gründe je Gruppe nennt die Umfrage */
  gruende: 2,
  /** Am Wahltag weicht jeder Bezirk höchstens so weit von der Stimmung ab. */
  streuung: 1.5,
  umsturzUnter: 20, umsturzMonate: 5,
};

/** Ein Besuch hebt nur dort die Stimmung, wo du hinfährst. */
export const BESUCH = {
  kosten: 40,
  wirkung: 7,
  /** Wo gehungert oder gefroren wird, hilft ein Händedruck weniger. */
  inNot: 3,
  /** Monate bis zum nächsten Besuch irgendwo, im Wahlkampf und sonst */
  ruheWahlkampf: 1, ruhe: 3,
  /** Monate, bis derselbe Bezirk wieder etwas davon hat */
  ruheBezirk: 8,
};

export const STIMMUNG = {
  start: 54,
  grundwert: 44,
  /** So schnell folgt die Stimmung ihren Ursachen, je Monat */
  folge: 0.16,
  /** Gruppen im selben Bezirk ziehen sich gegenseitig mit. */
  ansteckung: 0.07,
  /** Eine Bewegung im Land trägt sich selbst weiter. */
  schwung: 0.22,
  /** Kleinere Ursachen zeigt das Büro nicht. */
  sichtbarAb: 0.8,
  /** Ab so viel Gewicht im ganzen Bezirk gilt etwas als dringendstes Problem */
  problemAb: 0.6,
  /** Ab diesem Monat erwarten alle bessere Wohnungen, jedes Jahr ein Stück mehr, höchstens bis `wohnenHoechstens`. */
  erwartungAb: 12,
  wohnenJeJahr: 0.3,
  wohnenHoechstens: 1.7,
  /** So viel bleibt je Monat von einem einmaligen Anlass übrig. Freude verfliegt schneller als Ärger. */
  nachhallGut: 0.72, nachhallSchlecht: 0.82,
  /** So viel bleibt je Monat vom Eindruck neuer Häuser. */
  aufbau: 0.8,
};

/** Kippt die Stimmung einer Gruppe in einem Bezirk, kündigt sie einen Streik an. Bis dahin lässt er sich abwenden. */
export const STREIK = {
  unter: 29,
  /** Ab dieser Stimmung fällt ein angekündigter Streik aus. */
  abgewendetAb: 34,
  /** Monate von der Ankündigung bis zum Streik und seine Dauer */
  vorlauf: 2, monate: 3,
  /** Wahrscheinlichkeit einer Ankündigung je Monat. Mitbestimmung senkt sie. */
  risiko: 0.4,
  /** Danach ist im Bezirk so lange Ruhe. */
  pause: 6,
  /** Arbeitstempo im Bezirk, solange gestreikt wird */
  arbeiter: { industrie: 0, hof: 1, andere: 0.7 },
  bauern: { industrie: 1, hof: 0.3, andere: 1 },
} as const;

export const VERSPRECHEN = {
  wohnraum: { titel: 'Ein Dach für alle', text: 'Höchstens 2 von 100 Menschen ohne Wohnung und 12 Plätze frei.' },
  brot: { titel: 'Brot auf Vorrat', text: 'Nahrung für drei Monate im Lager, mindestens 60.' },
  truemmer: { titel: 'Weg mit dem Schutt', text: 'Fünf Trümmerfelder räumen.' },
  arbeit: { titel: 'Arbeit für alle', text: 'Höchstens 10 von 100 ohne Arbeit.' },
  gueter: { titel: 'Volle Regale', text: 'Güter für das ganze Volk.' },
  // Diese drei gibt es nur im Wahlkampf. Gemessen wird am Tag, an dem du dein Wort gibst.
  neubau: { titel: 'Neue Wohnungen, Wort drauf', text: 'Wohnraum für 45 Menschen mehr als heute.' },
  brotpreis: { titel: 'Das Brot bleibt billig', text: 'Niemand hungert, Nahrung für zwei Monate im Lager, und die Verbrauchsteuer steigt nicht.' },
  keineSteuer: { titel: 'Keine neue Steuer', text: 'Die drei Steuern sind zusammen nicht höher als heute.' },
} as const;
export type Versprechen = keyof typeof VERSPRECHEN;
export const VERSPRECHENLISTE = Object.keys(VERSPRECHEN) as Versprechen[];
export const VERSPRECHEN_REGEL = {
  frist: 10, sofort: 8, gehalten: 7, gebrochen: -13,
  freiePlaetze: 12, ohneWohnung: 0.02, nahrungMonate: 3, nahrung: 60, truemmer: 5, ohneArbeit: 0.1, gueter: 0.8,
};

/**
 * Im Wahlkampf stehen drei Versprechen zur Wahl, die zur Lage passen. Abgerechnet wird einen Monat vor der Wahl.
 * Wer sein Wort hält, bekommt einen Bonus. Wer es bricht, zahlt doppelt.
 */
export const WAHLVERSPRECHEN = {
  auswahl: 3, nurHier: ['neubau', 'brotpreis', 'keineSteuer'] as readonly Versprechen[],
  /** So viele Monate vor der Wahl nimmt dir das noch jemand ab */
  mindestens: 3,
  sofort: 3, gehalten: 5, gebrochen: -10,
  wohnraum: 45, nahrungMonate: 2,
};

/**
 * Wie stark die Ursachen auf die Stimmung wirken, in Punkten auf den Zielwert.
 * Arbeiter, Bauern und Unternehmer haben eigene Sorgen, einiges teilen sie.
 */
export const URSACHEN = {
  satt: { arbeiter: 5, bauern: 2, unternehmer: 0 }, hunger: { arbeiter: -34, bauern: -16, unternehmer: -16 }, kaelte: { arbeiter: -26, bauern: -14, unternehmer: -12 },
  /** Je Trümmerfeld im Bezirk, höchstens */
  truemmer: 0.45, truemmerHoechstens: 6,
  /** Aufbau: je Haus und 100 Einwohner, höchstens */
  aufbau: 1.1, aufbauHoechstens: 6,
  /** Je Prozent der Menschen ohne Wohnung, höchstens. Volle Häuser ab diesem Anteil, je Prozent, höchstens */
  wohnungsnot: 0.5, wohnungsnotHoechstens: 11, engAb: 0.93, eng: 0.6, engHoechstens: 4,
  /** Arbeitslosigkeit ab diesem Anteil, je Prozent darüber. Darunter freuen sich alle. */
  arbeitslosAb: 0.15, arbeitslos: 0.2, arbeitFuerAlle: 3,
  /** Je Wohnstufe über oder unter dem, was die Leute erwarten */
  wohnen: { arbeiter: 6, bauern: 3.5, unternehmer: 0 },
  /** Volle Regale, und was die Leute nach dem ersten Jahr für selbstverständlich halten */
  gueter: { arbeiter: 12, bauern: 6, unternehmer: 9 }, gewohnt: { arbeiter: 5, bauern: 2.5, unternehmer: 4.5 },
  /** Der Strom fällt aus: je fehlendem Anteil */
  strom: 14,
  /** Rauch: je Kohlekraftwerk, höchstens. Mit Filtern bleibt nur dieser Anteil. */
  rauch: 1.1, rauchHoechstens: 5, rauchGefiltert: 0.3, rauchTrifft: { arbeiter: 1, bauern: 1, unternehmer: 0 },
  /** Bauern: So viele Bauern leben von einem Hof. Fehlende Höfe ärgern, viele freuen. */
  bauernJeHof: 11, hoefe: 9, hoefeHoechstens: 7,
  absatz: 4, keinKaeufer: -7, liegtHerum: -5,
  /** Felder bis zum Lager, die noch keinen stören, und Ärger je Feld darüber */
  hofweg: 7, jeHofweg: 0.8, hofwegHoechstens: 5,
  /** Unternehmer: So viele Unternehmer leben von einem Werk. */
  unternehmerJeWerk: 11, werke: 8, werkeHoechstens: 7, stillstand: -8,
  leute: 14, leuteHoechstens: 6,
  /** Wachstum der Wirtschaft in zwölf Monaten, das alle zufriedenstellt */
  wachstum: 0.03, jeWachstum: 25, wachstumHoechstens: 5,
  streik: -8,
} as const;
