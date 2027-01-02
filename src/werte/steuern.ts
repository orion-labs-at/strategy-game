import type { Gruppe } from './politik';

export interface Steuerwerte {
  name: string;
  /** Wer zahlt, als Satz für die Oberfläche */
  zahlt: string;
  min: number; max: number;
  /** Bei diesem Satz ist niemand dafür oder dagegen. Er gilt 1950. */
  ueblich: number;
  /** Stimmung je Prozentpunkt über dem üblichen Satz */
  stimmung: Partial<Record<Gruppe, number>>;
  /** Name der Ursache in der Stimmung, wenn der Satz über oder unter dem üblichen liegt */
  hoch: string; tief: string;
}

/** Drei Steuern in Prozent. Die Regierung setzt sie selbst, ohne Parlament. */
export const STEUERN = {
  lohn: {
    name: 'Lohnsteuer', zahlt: 'Zahlen alle, die Arbeit haben. Trifft die Arbeiter.', min: 5, max: 45, ueblich: 20,
    stimmung: { arbeiter: -0.75, bauern: -0.1 }, hoch: 'Hohe Lohnsteuer', tief: 'Niedrige Lohnsteuer',
  },
  gewinn: {
    name: 'Gewinnsteuer', zahlt: 'Zahlen die Betriebe von dem, was sie herstellen. Trifft die Unternehmer.', min: 10, max: 60, ueblich: 30,
    stimmung: { arbeiter: 0.1, unternehmer: -0.65 }, hoch: 'Hohe Gewinnsteuer', tief: 'Niedrige Gewinnsteuer',
  },
  verbrauch: {
    name: 'Verbrauchsteuer', zahlt: 'Zahlen alle an der Ladenkasse. Trifft vor allem Arbeiter und Bauern.', min: 0, max: 25, ueblich: 10,
    stimmung: { arbeiter: -0.9, bauern: -0.75, unternehmer: -0.35 }, hoch: 'Teures Brot durch Verbrauchsteuer', tief: 'Billiges Brot',
  },
} as const satisfies Record<string, Steuerwerte>;
export type Steuer = keyof typeof STEUERN;
export const STEUERLISTE = Object.keys(STEUERN) as Steuer[];
export const steuerwerte = (s: Steuer): Steuerwerte => STEUERN[s];

export const STEUERREGEL = {
  schritt: 5,
  /** Monate, bis dieselbe Steuer wieder geändert werden kann */
  ruhe: 3,
  /** Über eine Senkung freut man sich weniger, als man sich über eine Erhöhung ärgert. */
  freude: 0.7,
  /** Wer mehr als `ab` Punkte über das Übliche geht, macht die Leute für jeden weiteren Punkt `mal` so wütend. Geld allein gewinnt keine Wahl. */
  ueberzogen: { ab: 10, mal: 1.25 },
  /** So viel von der dauerhaften Wirkung einer Änderung kommt als Schreck oder Jubel sofort dazu und verklingt. */
  schreck: 0.9, jubel: 0.6,
  /** Ab diesem Satz investieren die Betriebe weniger: Tempo der Industrie je Prozentpunkt darüber. */
  bremseAb: 40, bremse: 0.008,
  /** So viel weniger kauft das Volk je Prozentpunkt Verbrauchsteuer über dem üblichen Satz. */
  kaufunlust: 0.012,
  /** Anteil des Warenwerts, den Betriebe als Gewinn versteuern */
  gewinnanteil: 0.4,
};

/** Laufende und einmalige Ausgaben im Buch des Staates */
export const AUSGABEN = {
  verwaltung: { name: 'Verwaltung', laufend: true },
  gebaeude: { name: 'Unterhalt der Gebäude', laufend: true },
  gesetze: { name: 'Gesetze', laufend: true },
  raten: { name: 'Raten und Zuschüsse', laufend: true },
  entscheidungen: { name: 'Entscheidungen, Reden und Besuche', laufend: false },
  bauen: { name: 'Bauen und Räumen', laufend: false },
} as const;
export type Ausgabenart = keyof typeof AUSGABEN;
export const AUSGABENLISTE = Object.keys(AUSGABEN) as Ausgabenart[];
