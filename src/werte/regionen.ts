import type { Mengen } from './waren';
import type { Landschaft, Staerke } from './welt';

/**
 * Regionen außerhalb der Heimatkarte wachsen über Ausbaustufen, nicht Haus für Haus.
 * Alle Werte gelten für Spieler und Bots gleich.
 */
export const STUFEN = [
  { name: 'Agrarland', roh: 0.5, werk: 0, steuern: 1, einwohner: 40, strom: 0, bedarf: {} },
  { name: 'Aufbau', roh: 1.1, werk: 0.25, steuern: 3.5, einwohner: 90, strom: 1, bedarf: { nahrung: 0.4, gueter: 0.3 } },
  { name: 'Industrie', roh: 2, werk: 1, steuern: 8, einwohner: 180, strom: 3, bedarf: { nahrung: 1.2, gueter: 1, oel: 0.3 } },
  { name: 'Wohlstand', roh: 3.2, werk: 2.2, steuern: 15, einwohner: 320, strom: 6, bedarf: { nahrung: 2.4, gueter: 2.2, oel: 0.7 } },
  { name: 'Spitzentechnik', roh: 5, werk: 4, steuern: 26, einwohner: 520, strom: 10, bedarf: { nahrung: 4, gueter: 4, oel: 1.5 } },
] as const satisfies readonly { name: string; roh: number; werk: number; steuern: number; einwohner: number; strom: number; bedarf: Mengen }[];
export const HOECHSTE_STUFE = STUFEN.length;

/** Was eine Landschaft im Monat bringt. `roh` wächst mit dem Land, `werk` entsteht erst mit Industrie und braucht Strom. */
export const LANDSCHAFTEN: Record<Landschaft, { name: string; roh: Mengen; werk: Mengen }> = {
  kernland: { name: 'Kernland', roh: {}, werk: {} },
  ebene: { name: 'Ackerland', roh: { getreide: 2.6, vieh: 0.8, holz: 0.2 }, werk: { nahrung: 0.8, gueter: 0.7 } },
  wald: { name: 'Waldland', roh: { holz: 1.7, vieh: 0.5 }, werk: { gueter: 0.9 } },
  berge: { name: 'Bergland', roh: { stein: 1, erz: 1.1 }, werk: { stahl: 1.1 } },
  kueste: { name: 'Küste', roh: { nahrung: 1.7, stein: 0.3 }, werk: { gueter: 1.2 } },
  oelfeld: { name: 'Ölfelder', roh: { oel: 1.5 }, werk: { gueter: 0.6 } },
  oedland: { name: 'Ödland', roh: { stein: 0.8, erz: 0.7 }, werk: { stahl: 0.7 } },
};

/** Was ein Kohlerevier zusätzlich zu seiner Landschaft fördert. Wächst mit dem Land. */
export const KOHLEREVIER = 1.2;

/** Ohne Güter und Nahrung zahlt eine Region nur diesen Anteil ihrer Abgaben. */
export const ABGABEN_OHNE_VERSORGUNG = 0.4;

export const VERKEHR = [
  { name: 'Feldweg', fracht: 2, menge: 6, ertrag: 0.85 },
  { name: 'Straße', fracht: 1, menge: 14, ertrag: 1 },
  { name: 'Bahn', fracht: 0.5, menge: 36, ertrag: 1.15 },
] as const;
export const SEEVERKEHR = { fracht: 0.3, ohneHafen: { umladen: 26, menge: 6 }, mitHafen: { umladen: 8, menge: 36 }, gebirge: 2 };

/** Preis je Ware, Entfernungseinheit (26 km) und Kostenpunkt aus der Tabelle oben */
export const FRACHT_JE_EINHEIT = 0.0055;

/* ---------- Projekte ---------- */

export type Kraftwerksart = 'kohle' | 'wasser' | 'oel';
export type Projekt = 'stufe' | 'strasse' | 'bahn' | 'hafen' | 'schule' | 'kohle' | 'wasser' | 'oel';
export interface Projektwerte { name: string; text: string; kosten: Mengen; geld: number; monate: number }

export const PROJEKTE: Record<Exclude<Projekt, 'stufe'>, Projektwerte> = {
  strasse: { name: 'Straße', text: 'Halbiert die Fracht, mehr Ertrag. Nötig für Stufe 2.', kosten: { stein: 10 }, geld: 25, monate: 6 },
  bahn: { name: 'Bahn', text: 'Günstigste Fracht an Land, noch mehr Ertrag. Nötig für Stufe 4.', kosten: { holz: 12, stein: 14, stahl: 10 }, geld: 70, monate: 12 },
  hafen: { name: 'Hafen', text: 'Große Schiffe legen an: billige Fracht über See.', kosten: { holz: 16, stein: 16, stahl: 4 }, geld: 80, monate: 12 },
  schule: { name: 'Schulen', text: '15 % mehr Abgaben. Nötig für Stufe 4.', kosten: { holz: 8, stein: 10 }, geld: 45, monate: 8 },
  kohle: { name: 'Kohlekraftwerk', text: '14 Strom. Billig, aber der Rauch ärgert Arbeiter und Bauern.', kosten: { stein: 14, stahl: 6 }, geld: 60, monate: 10 },
  oel: { name: 'Ölkraftwerk', text: '14 Strom für 1,5 Öl im Monat.', kosten: { stein: 12, stahl: 6 }, geld: 55, monate: 10 },
  wasser: { name: 'Wasserkraftwerk', text: '12 Strom ohne Brennstoff und Rauch. Teuer und langwierig.', kosten: { stein: 30, stahl: 10 }, geld: 110, monate: 20 },
};
/** Aufstieg zur nächsten Entwicklungsstufe. Der erste Eintrag führt von Stufe 1 zu Stufe 2. */
export const AUFSTIEG: readonly { kosten: Mengen; geld: number; monate: number }[] = [
  { kosten: { holz: 18, stein: 16 }, geld: 60, monate: 10 },
  { kosten: { holz: 24, stein: 30, stahl: 10 }, geld: 150, monate: 14 },
  { kosten: { holz: 30, stein: 45, stahl: 26 }, geld: 380, monate: 20 },
  { kosten: { stein: 70, stahl: 50, oel: 20 }, geld: 850, monate: 30 },
];
export const PROJEKTREGEL = {
  /** Straße ab Zielstufe, Bahn und Schulen ab Zielstufe, Zustimmung für die letzte Stufe */
  strasseAb: 2, bahnAb: 4, schuleAb: 4, zustimmungAb: 5, zustimmung: 45,
  schulbonus: 0.15,
  /** Monate kürzer je Punkt Infrastruktur und beim Aufstieg je Punkt Bildung über dem Mittel */
  staerkeTempo: 0.08,
};

/* ---------- Strom ---------- */

export const STROM = {
  /** Das kleine Werk am Regierungssitz trägt die ersten Betriebe. */
  sitz: 10,
  verbrauch: { zeche: 1, erzmine: 1, oelfoerderung: 1, schlachthof: 1, stahlwerk: 3, fabrik: 3 } as Partial<Record<string, number>>,
  erzeugung: { kraftwerk: 10, flusskraftwerk: 6 } as Partial<Record<string, number>>,
  region: { kohle: 14, oel: 14, wasser: 12 } as Record<Kraftwerksart, number>,
  oelJeMonat: 1.5,
  /** Unter dieser Deckung fallen Bahn und Radio aus. */
  ausfallUnter: 0.7,
};

/* ---------- Heimatregion der Bots ---------- */

/**
 * Bots bauen dieselben Gebäude zu denselben Kosten, aber ohne Karte: Ihre Betriebe arbeiten mit Durchschnittswerten.
 * Die Werte stammen aus Messungen am Testspieler, siehe tests/welt.test.ts.
 */
export const KERN = {
  /** Mittlerer Ertrag eines Standorts samt Wegezeit */
  ertrag: { bauernhof: 0.62, viehhof: 0.62, muehle: 0.85, baeckerei: 0.9, schlachthof: 0.9, holzfaeller: 0.75, steinbruch: 0.85, zeche: 0.85, erzmine: 0.85, oelfoerderung: 0.6, stahlwerk: 0.9, fabrik: 0.9 } as Partial<Record<string, number>>,
  /** Zusätzliche Monate, bis das Material auf der Baustelle ist */
  anlieferung: 1,
  baustellen: 3,
  /** Bauplätze am Regierungssitz und je Vorposten */
  plaetze: { bauernhof: [5, 2], viehhof: [2, 1], muehle: [2, 1], baeckerei: [4, 2], schlachthof: [1, 1], holzfaeller: [4, 2], steinbruch: [3, 1], zeche: [2, 1], erzmine: [2, 1], oelfoerderung: [0, 1], flusskraftwerk: [1, 0], vorposten: [6, 0], wohnhaus: [12, 5], stahlwerk: [3, 1], fabrik: [3, 1], kraftwerk: [2, 1], lagerhaus: [0, 1] } as Record<string, readonly [number, number]>,
  /** Zusätzliche Plätze je Punkt einer Stärke über oder unter dem Mittel */
  jeStaerke: { bauernhof: 'landwirtschaft', viehhof: 'landwirtschaft', zeche: 'rohstoffe', erzmine: 'rohstoffe', oelfoerderung: 'rohstoffe', stahlwerk: 'industrie', fabrik: 'industrie' } as Partial<Record<string, Staerke>>,
  land: 200, landJeVorposten: 55,
};
