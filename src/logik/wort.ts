import type { Amtszeit, Partie, Staat } from './typen';

/** Was von dieser Wahl nicht vergessen wird: das Versprechen und der teuerste offene Vorwurf. Gefragt am Wahlabend, bevor die Vorwürfe verschwinden. Noch leer. */
export const wahlerinnerung = (_p: Partie, _s: Staat): Pick<Amtszeit, 'wort' | 'lehre'> => ({});

/** Prüft das Versprechen der letzten Wahl ein Jahr danach noch einmal. Noch leer. */
export function wortMonat(_p: Partie, _s: Staat): void {}
