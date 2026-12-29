/** Kantenlänge der Heimatregion in Feldern */
export const KARTENBREITE = 60;

export const GELAENDE = { wasser: 0, gras: 1, wald: 2, gebirge: 3, strand: 4, fluss: 5 } as const;
export const ROHSTOFF = { keiner: 0, erz: 1, oel: 2, kohle: 3 } as const;

export const KARTENFORM = {
  /** Feld des Regierungssitzes */
  sitz: { x: 28, y: 28 },
  /** Freies Grasland rund um den Regierungssitz */
  startWiese: 7,
  wasserBis: 0.3,
  strandBis: 0.35,
  gebirgeAb: 0.67,
  waldAb: 0.57,
  /** Die Küste liegt an der Ecke mit den höchsten Koordinaten. Anteil der Strecke von Ecke zu Ecke. */
  kuesteAb: 0.74,
  kuesteBreite: 0.14,
};

/** Der Fluss läuft vom Landesinneren zur Küste am Regierungssitz vorbei. */
export const FLUSS = {
  /** Mittlerer Abstand vom Regierungssitz und größte Abweichung davon, in Feldern */
  abstand: 11,
  schwung: 2.2,
};

/** Kosten eines Felds für die Wegsuche. Eine Brücke lohnt sich nur, wenn der Umweg länger ist. */
export const WEGKOSTEN = { weg: 0.55, bruecke: 3, offen: 1, wald: 1.5, gebirge: 2.6 };

/**
 * Vorkommen rund um den Regierungssitz. Der Winkel zählt im Bogenmaß ab der Richtung
 * ins Landesinnere, also weg von der Küste.
 */
export interface Vorkommen {
  winkel: number;
  abstand: number;
  radius: number;
  gelaende: number;
  rohstoff: number;
}

const { wald, gebirge, gras } = GELAENDE;
const { keiner, erz, oel, kohle } = ROHSTOFF;
const v = (winkel: number, abstand: number, radius: number, gelaende: number, rohstoff: number): Vorkommen =>
  ({ winkel, abstand, radius, gelaende, rohstoff });

/** Sicher vorhanden. Kohle und Erz liegen im Startgebiet, für Öl braucht es einen Vorposten. */
export const VORKOMMEN: Vorkommen[] = [
  v(2.2, 5.5, 1.6, wald, keiner),
  v(-2.4, 5.5, 1.6, wald, keiner),
  v(1.1, 6, 1.2, gebirge, keiner),
  v(-1.1, 6, 1.3, gebirge, erz),
  v(3.1, 6, 1.4, gras, kohle),
  v(0.55, 10.5, 1.1, gras, oel),
  v(-0.2, 19, 1.4, gebirge, erz),
  v(-0.75, 15, 1.5, gras, kohle),
];

/** Reiche Vorkommen am anderen Ufer: Wer den Fluss überquert, wird belohnt. */
export const VORKOMMEN_JENSEITS = [
  { entlang: 6, quer: 18, radius: 1.6, gelaende: gras, rohstoff: oel },
  { entlang: -4, quer: 20, radius: 1.5, gelaende: gebirge, rohstoff: erz },
];
