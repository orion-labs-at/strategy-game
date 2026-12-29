import type { Ware } from './waren';

/** Üblicher Preis je Einheit. Angebot und Nachfrage bewegen ihn. */
export const GRUNDPREIS: Record<Ware, number> = { holz: 1.2, stein: 1.2, kohle: 1.6, erz: 1.9, oel: 2.6, stahl: 4, getreide: 0.9, mehl: 1.1, vieh: 1.1, nahrung: 1.3, gueter: 3.2 };

export const MARKT = {
  /** So weit entfernt sich ein Preis höchstens vom üblichen */
  tiefst: 0.5, hoechst: 2.6,
  /** Größte Bewegung in einem Monat und Rückkehr zum üblichen Preis */
  schritt: 0.07, rueckkehr: 0.03,
  /** Volle Lager drücken den Preis nur zum Teil, denn nicht alles davon kommt in einem Monat auf den Markt. */
  angebotZaehlt: 0.35,
  /**
   * Die übrigen Staaten der Welt handeln noch nicht selbst, wohl aber ihre Zwischenhändler:
   * Ist eine Ware billig, kaufen sie mehr davon, ist sie teuer, verkaufen sie mehr. Das hält die Märkte in Bewegung.
   * Sie zahlen `spanneKauf` vom Weltpreis und verlangen `spanneVerkauf`. Mit jedem Jahr werden es mehr.
   */
  haendler: {
    kauft: { holz: 20, stein: 16, kohle: 9, erz: 7, oel: 8, stahl: 5, getreide: 12, mehl: 8, vieh: 8, nahrung: 18, gueter: 8 } as Record<Ware, number>,
    verkauft: { holz: 6, stein: 6, kohle: 7, erz: 5, oel: 6, stahl: 4, getreide: 8, mehl: 5, vieh: 4, nahrung: 8, gueter: 5 } as Record<Ware, number>,
    jeJahr: 0.1, spanneKauf: 0.85, spanneVerkauf: 1.2,
    /** Von großen Überschüssen nehmen sie zusätzlich diesen Anteil ab, fast geschenkt. */
    ramsch: 0.06, ramschpreis: 0.25,
  },
  /** Größte Schwelle, die eine Handelsregel haben kann */
  schwelleHoechstens: 400,
};

/** Antwort in `land` auf alles, was einen Vertragspartner braucht */
export const NUR_WELTMARKT = 'In dieser Partie handelst du nur mit dem Weltmarkt.';

/**
 * Handel in `land`: Partner ist der namenlose Weltmarkt. Er nimmt und gibt immer etwas, aber wenig und nie zum besten Preis.
 * So steckt niemand fest, und selbst herstellen lohnt sich trotzdem mehr.
 */
export const WELTMARKT = {
  /** Aufschlag beim Einkauf und Abschlag beim Verkauf gegenüber dem Weltpreis */
  einkauf: 1.25, verkauf: 0.7,
  /** So viel geht je Ware und Monat höchstens hinein oder hinaus. */
  hoechstens: { holz: 12, stein: 12, kohle: 14, erz: 8, oel: 6, stahl: 6, getreide: 16, mehl: 12, vieh: 8, nahrung: 20, gueter: 10 } as Record<Ware, number>,
  /** So schnell folgt der Preis im Monat seinem Ziel, dazu ein kleiner Zufall */
  folge: 0.3, zufall: 0.02,
  /** Wer jeden Monat die Höchstmenge kauft oder verkauft, bewegt den Preis um diesen Anteil. */
  druck: 0.25, gedaechtnis: 0.7,
  /** So viele Monate Preisverlauf bleiben gespeichert. */
  verlauf: 24,
};
/** Jahreszeiten am Weltmarkt: `monate` zählen ab Januar = 0. Der Satz erklärt den Preis im Handelsblatt. */
export const SAISON: Partial<Record<Ware, readonly { monate: readonly number[]; faktor: number; text: string }[]>> = {
  kohle: [{ monate: [9, 10, 11, 0], faktor: 1.35, text: 'Im Winter will jeder Kohle.' }, { monate: [4, 5, 6], faktor: 0.88, text: 'Im Sommer heizt niemand.' }],
  getreide: [{ monate: [7, 8, 9], faktor: 0.78, text: 'Die Ernte ist eingebracht.' }, { monate: [3, 4, 5], faktor: 1.25, text: 'Vor der neuen Ernte sind die Speicher leer.' }],
  mehl: [{ monate: [8, 9, 10], faktor: 0.85, text: 'Nach der Ernte mahlen die Mühlen rund um die Uhr.' }, { monate: [3, 4, 5], faktor: 1.15, text: 'Vor der neuen Ernte ist Mehl knapp.' }],
  nahrung: [{ monate: [2, 3, 4], faktor: 1.15, text: 'Im Frühjahr gehen überall die Vorräte aus.' }],
  holz: [{ monate: [3, 4, 5, 6], faktor: 1.15, text: 'Im Frühjahr wird überall gebaut.' }],
  stein: [{ monate: [3, 4, 5, 6], faktor: 1.12, text: 'Im Frühjahr wird überall gebaut.' }],
  gueter: [{ monate: [10, 11], faktor: 1.15, text: 'Vor Weihnachten sind Güter gefragt.' }],
};

export const VERTRAG = {
  monate: 12, mengeHoechstens: 20,
  /** Spielraum beim Preis gegenüber dem Markt */
  preisVon: 0.6, preisBis: 1.6,
  /** Angebote verfallen nach so vielen Monaten. */
  frist: 4,
  /** Nach so vielen Monaten mit weniger als der halben Menge platzt der Vertrag. */
  geduld: 2,
  jeStaat: 6,
  /** So lange lässt derselbe Bot den Spieler nach einem Angebot in Ruhe. */
  ruhe: 8,
};

/** Beziehungen laufen von -100 bis 100. */
export const BEZIEHUNG = {
  start: 10, nachbar: -6,
  jeHandel: 0.12, hoechstensDurchHandel: 1.2, durchHandelBis: 45,
  vertrag: 5, vertragMonat: 0.35, abgelehnt: -1, gekuendigt: -14, geplatzt: -18,
  /** Alles kehrt langsam zum Ausgangswert zurück. */
  rueckkehr: 0.012,
  /** Darunter handelt niemand mehr miteinander. */
  handelAb: -50,
  /** Darunter unterschreibt niemand mehr einen Vertrag. */
  vertragAb: -15,
};

export const stufeDerBeziehung = (n: number): string => n >= 60 ? 'eng verbunden' : n >= 30 ? 'freundlich' : n > -10 ? 'sachlich' : n > -40 ? 'kühl' : 'feindselig';
