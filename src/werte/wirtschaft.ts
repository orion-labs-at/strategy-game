import type { Ware } from './waren';

/** Was jeder Staat zu Beginn besitzt. Gilt für Spieler und Bots gleich. */
export const START = {
  geld: 260,
  einwohner: 34,
  vorrat: { holz: 52, stein: 38, kohle: 14, erz: 6, oel: 4, stahl: 4, getreide: 8, mehl: 8, vieh: 0, nahrung: 40, gueter: 0 } satisfies Record<Ware, number>,
};

export const TRAEGER = {
  /** Felder pro Sekunde */
  tempo: 1.1,
  /** So viel trägt ein Träger auf einmal zur Baustelle. */
  lastBau: 4,
  /** Abstand in Sekunden, in dem ein Lager Träger zu derselben Baustelle losschickt. */
  abstandBau: 1.25,
};

export const BETRIEB = {
  /** Fertige Ware für so viele Arbeitsgänge passt in den Betrieb, dann steht er still. */
  ausgangGaenge: 2,
  /** Rohstoffe für so viele Arbeitsgänge hält ein Werk vor. */
  eingangGaenge: 2,
};

export const VOLK = {
  /** Anteil der Einwohner, der arbeiten kann */
  arbeitsfaehig: 0.62,
  /** Nahrung je Einwohner und Monat */
  nahrung: 0.1,
  /** Kohle, mit der ein Einwohner in einem Wintermonat heizt */
  kohle: 0.04,
  /** Geld, das der Staat je verkauftem Gut einnimmt */
  gueterPreis: 2.5,
  /** Zuzug im Monat: fester Teil plus Anteil der Einwohner */
  zuzugFest: 0.5,
  zuzugAnteil: 0.035,
  /** Ab diesem Hunger (0 bis 1) zieht niemand mehr zu, stattdessen wandern Leute ab. */
  hungerSchwelle: 0.3,
  abwanderung: 0.03,
  /** Unter diese Zahl fällt kein Staat. */
  mindestens: 8,
  /** Im Umfang `land` kommen je Monat und Bezirk so viele Wohnungssuchende dazu: fester Teil plus Anteil der Einwohner. */
  suchendeFest: 0.3,
  suchendeAnteil: 0.006,
  /** So stark bremst voller Hunger die Arbeit. */
  hungerBremse: 0.5,
};

/**
 * Abweichungen in `land`. Zehn Städte haben viel mehr Menschen als eine Hauptstadt mit drei Höfen.
 * Damit nicht das halbe Land ohne Arbeit ist und das Geld knapp bleibt, arbeiten dort weniger Menschen, und die Verwaltung kostet mehr.
 * Gesetze kosten je Kopf nur `gesetze` mal so viel. Sonst frisst ein einziges Gesetz den ganzen Überschuss, und regieren lohnt sich nicht.
 */
export const VOLK_LAND = { arbeitsfaehig: 0.3, unterhaltEinwohner: 0.14, gesetze: 0.5 };
/** Hunger und Kälte, von 0 bis 1: So viel davon vergeht in einem guten Monat. In `europa` wächst die Not Monat für Monat, je nach fehlendem Anteil. */
export const NOT = { erholt: 0.34, jeMangel: 0.4, sockel: 0.1 };
/** Hunger und Kälte in `land`: 0 bis 1, je nachdem, wie viel fehlt, und höchstens so viel mehr je Monat */
export const NOT_LAND = { sockel: 0.05, jeMangel: 0.55, imMonat: 0.1 };

/** Monate, in denen geheizt wird: November bis Februar */
export const WINTER = { monate: [10, 11, 0, 1] as readonly number[] };

/** Je weiter der Weg zur Arbeit, desto weniger wird geschafft. Gezählt wird bis zum nächsten bewohnten Haus. */
export const ARBEITSWEG = { voll: 4, jeFeld: 0.1, mindestens: 0.5 };

/**
 * Lebensstandard: Aus Notwohnungen werden Siedlungshäuser und gute Wohnhäuser, wenn die Versorgung eine Weile stimmt.
 * `gueter` kauft ein Bewohner im Monat, `einkauf` gibt er im Laden aus, darauf zahlt er Verbrauchsteuer. `strom` braucht das ganze Haus.
 * `gueterAb` ist der Anteil der gewünschten Güter, der im Laden liegen muss, damit ein Haus auf diese Stufe steigt.
 * Bessere Häuser kaufen mehr. So bremst sich der Aufstieg selbst, bis neue Fabriken liefern.
 */
export const WOHNEN = {
  stufen: [
    { name: 'Notwohnung', wohnraum: 14, gueter: 0.04, einkauf: 1, strom: 0, gueterAb: 0 },
    { name: 'Siedlungshaus', wohnraum: 17, gueter: 0.06, einkauf: 1.4, strom: 0, gueterAb: 0.45 },
    { name: 'Gutes Wohnhaus', wohnraum: 20, gueter: 0.09, einkauf: 1.8, strom: 0.5, gueterAb: 0.5 },
  ],
  /** So viele gute Monate braucht der Aufstieg, so viele schlechte der Abstieg */
  aufstiegNach: 4, abstiegNach: 5,
  /** So viele Häuser werden in `land` im Monat höchstens besser oder schlechter. So sieht man das Land Haus für Haus wachsen. */
  imMonat: 2,
  /** Liegt weniger als dieser Anteil der gewünschten Güter im Laden, verfallen die besseren Häuser. */
  gueterMangel: 0.25,
  /** Stromdeckung für die dritte Stufe */
  stromAb: 0.9,
} as const;

export const HAUSHALT = {
  /** Monatslohn, auf den Lohnsteuer anfällt. Der Einkauf hängt an der Wohnung, siehe WOHNEN. */
  lohn: 1.1,
  /** Warenwert, den ein Arbeiter im Monat ungefähr herstellt. Damit schätzt der Berater, was ein Mensch mehr einbringt. */
  wertJeStelle: 2,
  /** Unterhalt je Einwohner und je Gebäude */
  unterhaltEinwohner: 0.05,
  unterhaltGebaeude: 0.25,
  /** Kommt von den Gesetzen weniger als dieser Anteil an, steht es in den Meldungen. */
  gesetzeKnapp: 0.9,
  /** So viele Monate vorher warnt eine Meldung vor der leeren Kasse */
  warnungAb: 2,
};

/**
 * Damit sich niemand festbaut: Unter diesen Grenzen kommt im Monat etwas Holz und Geld dazu.
 * Das reicht nach einer Pleite für den nächsten Holzfäller und gilt für alle Staaten gleich.
 * Hilfe ist nie namenlos: Wer sie bekommt, liest, von wem und warum. In `land` kostet sie etwas Vertrauen.
 */
export const NOTHILFE = {
  holzUnter: 6, holz: 1, geldUnter: 12, geld: 1,
  /** In `land` ist alles größer. Dort kommt bei Hunger auch eine Spende. */
  land: { holz: 4, geld: 10, nahrung: 14 },
  /** Vertrauen je Monat mit Hilfe, und so viele Monate schweigt die Meldung danach. Der Notgroschen kostet mit jedem Monat in Folge mehr, bis zum Sechsfachen. */
  stimmung: -0.4, pause: 4, hoechstens: 6,
  absender: {
    holz: { von: 'Gemeindehilfe', text: 'Die Dörfer sammeln Bauholz für dich, weil dein Lager leer ist.' },
    geld: { von: 'Notgroschen', text: 'Der Aufbaubund legt zusammen, weil die Staatskasse leer ist.' },
    nahrung: { von: 'Spende aus Übersee', text: 'Hilfsvereine schicken Kisten mit Essen, weil dein Volk hungert.' },
  },
} as const;
export type Hilfsart = keyof typeof NOTHILFE.absender;

/** Eindruck, den ein neues Haus oder ein geräumtes Feld im Bezirk macht. Neue Wohnungen machen am meisten Mut. */
export const AUFBAU = { wohnhaus: 1.5, sonst: 1 };

export const ABRISS = {
  /** Anteil der Kosten, der bei einem Abriss zurückkommt */
  erstattung: 0.5,
};
/** So viele Monate soll ein Vorrat reichen, wenn er fehlenden Nachschub ersetzt */
export const VORRAT_STRECKT = 6;
