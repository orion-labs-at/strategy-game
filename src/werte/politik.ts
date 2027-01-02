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
  volksbund: { name: 'Aufbaubund', wer: 'der Aufbaubund', wen: 'den Aufbaubund', wem: 'dem Aufbaubund', kurz: 'AB', farbe: '#2f6f9f', gruppe: null, sitze: 32 },
  arbeiterpartei: { name: 'Bund der Arbeit', wer: 'der Bund der Arbeit', wen: 'den Bund der Arbeit', wem: 'dem Bund der Arbeit', kurz: 'BA', farbe: '#b8372d', gruppe: 'arbeiter', sitze: 27 },
  wirtschaft: { name: 'Freie Wirtschaft', wer: 'die Freie Wirtschaft', wen: 'die Freie Wirtschaft', wem: 'der Freien Wirtschaft', kurz: 'FW', farbe: '#e0a21a', gruppe: 'unternehmer', sitze: 22 },
  hofbund: { name: 'Hofbund', wer: 'der Hofbund', wen: 'den Hofbund', wem: 'dem Hofbund', kurz: 'HB', farbe: '#4f8f4a', gruppe: 'bauern', sitze: 19 },
} as const satisfies Record<string, { name: string; /** Mit Artikel, je nach Fall */ wer: string; wen: string; wem: string; kurz: string; farbe: string; gruppe: Gruppe | null; sitze: number }>;
export type Partei = keyof typeof PARTEIEN;
/** Aus diesen Parteien kommt, wer vor der Wahl gegen dich antritt. */
export type Oppositionspartei = Exclude<Partei, 'volksbund'>;
/** Wie ein Staat regiert wird. Noch bestimmt das nur die Bots auf der Karte, siehe docs/PLAN.md. */
export type Staatsform = 'demokratie' | 'diktatur';
export const PARTEILISTE = Object.keys(PARTEIEN) as Partei[];

export interface Stufe {
  name: string;
  /** Dasselbe als Beschluss, für Meldungen und Schlagzeilen */
  beschluss: string;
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
  /** Um diesen Anteil staut sich der Ärger der Arbeiter langsamer an. */
  friede?: number;
  /** Um diesen Anteil schaden schlechte Anlässe weniger, weil kaum jemand davon liest. */
  daempft?: number;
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
      { name: 'der Markt', beschluss: 'Der Markt baut die Wohnungen', stimmung: {}, programm: {} },
      { name: 'Förderung', beschluss: 'Förderung für neue Wohnungen', kosten: 0.02, wohnhaus: 0.25, stimmung: { arbeiter: 4 }, programm: { volksbund: 16, arbeiterpartei: 24, wirtschaft: 6, hofbund: -4 } },
      { name: 'Bauprogramm', beschluss: 'Ein Bauprogramm für das ganze Land', kosten: 0.05, wohnhaus: 0.5, stimmung: { arbeiter: 8, bauern: -2, unternehmer: -3 }, programm: { volksbund: -28, arbeiterpartei: 38, wirtschaft: -30, hofbund: -20 } },
    ],
  },
  mitbestimmung: {
    name: 'Mitbestimmung', frage: 'Reden die Arbeiter im Betrieb mit?', start: 0,
    stufen: [
      { name: 'keine', beschluss: 'Keine Mitsprache im Betrieb', stimmung: {}, programm: {} },
      { name: 'Betriebsräte', beschluss: 'Betriebsräte in allen Werken', friede: 0.45, stimmung: { arbeiter: 5, unternehmer: -4 }, programm: { volksbund: -28, arbeiterpartei: 30, wirtschaft: -36, hofbund: -20 } },
      { name: 'volle Mitsprache', beschluss: 'Volle Mitsprache in allen Werken', friede: 0.85, tempo: { industrie: -0.04 }, stimmung: { arbeiter: 9, unternehmer: -11 }, programm: { volksbund: -40, arbeiterpartei: 38, wirtschaft: -40, hofbund: -30 } },
    ],
  },
  arbeitszeit: {
    name: 'Arbeitszeit', frage: 'Wie lange arbeitet das Land?', start: 1,
    stufen: [
      { name: '54 Stunden', beschluss: '54 Stunden Arbeit in der Woche', tempo: { alle: 0.1 }, stimmung: { arbeiter: -13, bauern: -2, unternehmer: 6 }, programm: { volksbund: -30, arbeiterpartei: -40, wirtschaft: 28, hofbund: -12 } },
      { name: '48 Stunden', beschluss: '48 Stunden Arbeit in der Woche', stimmung: {}, programm: {} },
      { name: '40 Stunden', beschluss: '40 Stunden Arbeit in der Woche', tempo: { alle: -0.1 }, stimmung: { arbeiter: 9, bauern: 1, unternehmer: -7 }, programm: { volksbund: -30, arbeiterpartei: 40, wirtschaft: -40, hofbund: -20 } },
    ],
  },
  rente: {
    name: 'Rente', frage: 'Wovon leben die Alten?', start: 0,
    stufen: [
      { name: 'kleine Hilfe', beschluss: 'Für die Alten nur eine kleine Hilfe', stimmung: {}, programm: {} },
      { name: 'Volksrente', beschluss: 'Die Volksrente für alle Alten', kosten: 0.08, stimmung: { arbeiter: 7, bauern: 4, unternehmer: -2 }, programm: { volksbund: 10, arbeiterpartei: 36, wirtschaft: -24, hofbund: 14 } },
    ],
  },
  schule: {
    name: 'Schulen', frage: 'Was ist uns Bildung wert?', start: 0,
    stufen: [
      { name: 'Unterricht in Schichten', beschluss: 'Unterricht wieder in Schichten', stimmung: {}, programm: {} },
      { name: 'neue Schulen für alle', beschluss: 'Neue Schulen für alle', kosten: 0.06, tempo: { alle: 0.06 }, stimmung: { arbeiter: 5, bauern: 2, unternehmer: 3 }, programm: { volksbund: 12, arbeiterpartei: 26, wirtschaft: 8, hofbund: -4 } },
    ],
  },
  hoefe: {
    name: 'Bauernhilfe', frage: 'Bekommen Höfe Geld vom Staat?', start: 0,
    stufen: [
      { name: 'keine', beschluss: 'Keine Hilfe mehr für die Höfe', stimmung: {}, programm: {} },
      { name: 'Saatgut und Maschinen', beschluss: 'Saatgut und Maschinen für die Höfe', kosten: 0.05, tempo: { hoefe: 0.2 }, stimmung: { arbeiter: -1, bauern: 11, unternehmer: -1 }, programm: { volksbund: 14, arbeiterpartei: 4, wirtschaft: -14, hofbund: 40 } },
    ],
  },
  auflagen: {
    name: 'Rauchauflagen', frage: 'Wie sauber muss die Industrie sein?', start: 0,
    stufen: [
      { name: 'keine', beschluss: 'Keine Auflagen für die Schlote', stimmung: {}, programm: {} },
      { name: 'Filterpflicht', beschluss: 'Filterpflicht für alle Schlote', tempo: { industrie: -0.1 }, stimmung: { arbeiter: 5, bauern: 5, unternehmer: -7 }, programm: { volksbund: -28, arbeiterpartei: -8, wirtschaft: -34, hofbund: 24 } },
    ],
  },
  presse: {
    name: 'Pressegesetz', frage: 'Wer entscheidet, was gedruckt wird?', verfassung: true, start: 0,
    stufen: [
      { name: 'freie Presse', beschluss: 'Die Presse ist frei', stimmung: { arbeiter: 1, unternehmer: 2 }, programm: { arbeiterpartei: 8, wirtschaft: 6 } },
      { name: 'Aufsicht des Staates', beschluss: 'Der Staat beaufsichtigt die Presse', kosten: 0.03, daempft: 0.5, stimmung: { arbeiter: -4, bauern: -1, unternehmer: -3 }, programm: { volksbund: 2, arbeiterpartei: -24, wirtschaft: -18, hofbund: 10 } },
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
  /** Gewählt wird nach der Stimmung. Liegt sie näher als so viele Punkte an der Hälfte, zählt, wer hingeht. Mehr als das kann die Beteiligung nicht verschieben. */
  knapp: 1,
  /**
   * Beteiligung in Prozent. Wer gegen dich ist, geht zu `grund` wählen. Deine Anhänger gehen je Punkt Stimmung über 50 in ihrer Gruppe eher hin, darunter seltener.
   * Bei Hunger oder Kälte bleiben sie zu Hause, `not` Punkte, wenn gar nichts mehr da ist.
   */
  beteiligung: { grund: 78, jePunkt: 0.6, not: 40, von: 45, bis: 96 },
  umsturzUnter: 20, umsturzMonate: 5,
  /** Sitze deiner Partei nach der Wahl: Grundstock, dazu je Prozentpunkt über oder unter `beiAnteil`, in diesen Grenzen */
  sitze: { grund: 34, beiAnteil: 52, jePunkt: 0.9, von: 12, bis: 60 },
  /** Jubel nach einem Sieg, für alle Gruppen */
  sieg: 3,
  /** So viele Monate vorher sagt die Stimmungsanzeige, was noch fehlt. */
  rueckstandAb: 12,
  /** Wer um so viele Punkte verliert, hat klar verloren: Ein Monat mehr hätte nichts geändert. */
  klar: 4,
};
/** Nach Niederlage oder Sturz im freien Spiel: Darunter fällt das Vertrauen in die neue Regierung nicht, und dieser Teil der Kasse geht an die alten Schulden. */
export const NEUANFANG = { vertrauen: 45, kasse: 0.4 };

/** Ein Besuch hebt nur dort die Stimmung, wo du hinfährst. */
export const BESUCH = {
  kosten: 25,
  wirkung: 9,
  /** Wo gehungert oder gefroren wird, hilft ein Händedruck weniger. */
  inNot: 3,
  /** Monate bis zum nächsten Besuch irgendwo, im Wahlkampf und sonst */
  ruheWahlkampf: 1, ruhe: 3,
  /** Monate, bis derselbe Bezirk wieder etwas davon hat */
  ruheBezirk: 8,
};

export const STIMMUNG = {
  start: 54,
  grundwert: 47,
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
  /** Dasselbe für deine Antworten auf Ereignisse. Sie sollen am Wahltag noch zählen. */
  antwortGut: 0.9, antwortSchlecht: 0.92,
  /** So viel bleibt je Monat vom Eindruck neuer Häuser. */
  aufbau: 0.8,
};

/** Kippt die Stimmung einer Gruppe in einem Bezirk, staut sich Ärger an. Läuft er über, kündigt sie einen Streik an. Bis zum Beginn lässt er sich abwenden. */
export const STREIK = {
  unter: 29,
  /** Ab dieser Stimmung fällt ein angekündigter Streik aus. */
  abgewendetAb: 34,
  /** Monate von der Ankündigung bis zum Streik und seine Dauer */
  vorlauf: 2, monate: 3,
  /** Jeder Monat unter der Grenze staut 1 an, weit darunter `tief`. Bei `geduld` ist es so weit. Mitbestimmung bremst das, jeder ruhige Monat baut 1 ab. */
  geduld: 3, tief: 1.5, tiefUnter: 15,
  /** Danach ist im Bezirk so lange Ruhe. */
  pause: 6,
  /** Arbeitstempo im Bezirk, solange gestreikt wird */
  arbeiter: { industrie: 0, hof: 1, andere: 0.7 },
  bauern: { industrie: 1, hof: 0.3, andere: 1 },
} as const;

export const VERSPRECHEN = {
  wohnraum: { titel: 'Ein Dach für alle', text: 'Höchstens 2 von 100 Menschen ohne Wohnung und 12 Plätze frei.' },
  brot: { titel: 'Volle Speisekammern', text: 'Nahrung für drei Monate im Lager.' },
  truemmer: { titel: 'Weg mit dem Schutt', text: 'Fünf Trümmerfelder räumen.' },
  arbeit: { titel: 'Arbeit für alle', text: 'Höchstens 10 von 100 ohne Arbeit.' },
  gueter: { titel: 'Volle Regale', text: 'Mindestens 80 von 100 gewünschten Gütern liegen im Laden.' },
  // Diese drei gibt es nur im Wahlkampf. Gemessen wird am Tag, an dem du dein Wort gibst.
  neubau: { titel: 'Neue Wohnungen, Wort drauf', text: 'Wohnraum für 45 Menschen mehr als heute.' },
  brotpreis: { titel: 'Das Brot bleibt billig', text: 'Niemand hungert, Nahrung für zwei Monate im Lager, und die Verbrauchsteuer steigt nicht.' },
  keineSteuer: { titel: 'Keine neue Steuer', text: 'Die drei Steuern sind zusammen nicht höher als heute.' },
} as const;
export type Versprechen = keyof typeof VERSPRECHEN;
export const VERSPRECHENLISTE = Object.keys(VERSPRECHEN) as Versprechen[];
export const VERSPRECHEN_REGEL = {
  frist: 10, /** Der Vorschuss ist klein. Den Rest gibt es fürs Halten. */ sofort: 3, gehalten: 6, gebrochen: -10, /** Kürzer als so viele Monate gilt kein Versprechen */ kuerzestens: 4,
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
  sofort: 2, gehalten: 6, gebrochen: -10,
  wohnraum: 45, nahrungMonate: 2,
};

/** „Keine neue Steuer“ ist nur dann ein Versprechen, wenn die Kasse unter `kasse` liegt oder im Monat weniger als `saldo` übrig bleibt. */
export const STEUERDRUCK = { kasse: 80, saldo: 5 };

/** So heißt es in der Stimmung, wenn die Läden voll sind oder sich langsam füllen */
export const LADENGRUND: readonly string[] = ['Volle Läden', 'Wieder Ware in den Läden'];

/**
 * Wie stark die Ursachen auf die Stimmung wirken, in Punkten auf den Zielwert.
 * Arbeiter, Bauern und Unternehmer haben eigene Sorgen, einiges teilen sie.
 */
export const URSACHEN = {
  /** Satt ist nur, wer auch für so viele Monate Nahrung im Lager weiß */
  sattAb: 1,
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
  /** Ab diesem Anteil der gewünschten Güter heißen die Läden voll */
  gueterVoll: 0.75,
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
  /** Beschlossen, aber nicht bezahlt: Ärger bei allen, wenn gar nichts davon ankommt */
  unbezahlt: 8,
  /** Wachstum der Wirtschaft in zwölf Monaten, das alle zufriedenstellt */
  wachstum: 0.03, jeWachstum: 25, wachstumHoechstens: 5,
  streik: -8,
} as const;
