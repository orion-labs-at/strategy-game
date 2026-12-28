/** Kantenlänge der quadratischen Karte in Feldern */
export const KARTENBREITE = 60;

export const GELAENDE = { wasser: 0, gras: 1, wald: 2, gebirge: 3, strand: 4 } as const;
export const ROHSTOFF = { keiner: 0, erz: 1, oel: 2 } as const;

export const KARTENFORM = {
  /** Abstand der Hauptstädte von der Kartenmitte */
  startAbstand: 19.5,
  /** Freies Grasland rund um jede Hauptstadt */
  startWiese: 7,
  wasserBis: 0.3,
  strandBis: 0.35,
  gebirgeAb: 0.67,
  waldAb: 0.57,
};

/**
 * Vorkommen rund um eine Hauptstadt. Der Winkel zählt ab der Richtung zur Kartenmitte,
 * im Bogenmaß. Die Verteilung ist absichtlich ungleich: Niemand hat alles.
 */
export interface Vorkommen {
  winkel: number;
  abstand: number;
  radius: number;
  gelaende: number;
  rohstoff: number;
}

const { wald, gebirge, gras } = GELAENDE;
const { keiner, erz, oel } = ROHSTOFF;
const v = (winkel: number, abstand: number, radius: number, gelaende: number, rohstoff: number): Vorkommen =>
  ({ winkel, abstand, radius, gelaende, rohstoff });

/** Bekommt jeder Staat: zwei Wälder und ein Gebirge. */
export const VORKOMMEN_ALLE: Vorkommen[] = [
  v(2.2, 5.5, 1.6, wald, keiner),
  v(-2.4, 5.5, 1.6, wald, keiner),
  v(1.1, 6, 1.2, gebirge, keiner),
];

/** Zusätzlich je Staat, in der Reihenfolge aus staaten.ts */
export const VORKOMMEN_STAAT: Vorkommen[][] = [
  [v(-1.1, 6, 1.3, gebirge, erz), v(0.55, 10.5, 1.1, gras, oel)],
  [v(-1.1, 6, 1.3, gebirge, erz), v(0.3, 11.5, 0.8, gras, oel)],
  [v(-0.5, 10, 1.2, gebirge, erz), v(0.5, 10, 0.8, gras, oel)],
  [v(-1.1, 6, 1.3, gebirge, erz), v(-0.1, 6.5, 0.8, gras, oel)],
  [v(-0.1, 6.5, 1.4, gras, oel), v(-1.1, 6, 1, gras, oel), v(0.3, 11, 1.1, gebirge, erz)],
];

/** Umkämpfte Vorkommen in der Kartenmitte */
export const VORKOMMEN_MITTE = [
  { x: 30, y: 30, radius: 1.6, gelaende: gras, rohstoff: oel },
  { x: 26, y: 33, radius: 1.4, gelaende: gebirge, rohstoff: erz },
  { x: 33, y: 26, radius: 1.4, gelaende: gebirge, rohstoff: erz },
];
