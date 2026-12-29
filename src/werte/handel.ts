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
