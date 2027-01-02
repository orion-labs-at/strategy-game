/** Stufen in den Einstellungen: aus, leise, mittel, laut */
export type Lautstaerke = 0 | 1 | 2 | 3;
export const LAUTSTAERKEN: readonly Lautstaerke[] = [0, 1, 2, 3];
/** Wie oft die Kapelle spielt */
export type Spielweise = 'selten' | 'normal' | 'durchgehend';
export const SPIELWEISEN: readonly Spielweise[] = ['selten', 'normal', 'durchgehend'];
