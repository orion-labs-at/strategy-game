import type { Befehlsart, Truppenart } from '../../schlachtsicht';
import { bild } from '../buero/baustein';

/** Eigene Truppen blau mit Quadrat, der Gegner orange mit Raute. Auf Papier dunkler */
export const FARBE = { wir: '#3d78ad', die: '#dc7f26', wirHell: '#8cc0ee', dieHell: '#ffb25e', wirTinte: '#2f6496', gewaehlt: '#ffd84a' };
/** Zeichen der Waffengattung in einem Kasten von 24 mal 18, dieselbe Form in der Liste und auf der Skizze */
export const ARTBILD: Readonly<Record<Truppenart, string>> = {
  infanterie: 'M12 2.5c-3.6 0-6 2.4-6.2 5.6H4.6v1.7h14.8V8.1h-1.2C18 4.900 15.600 2.500 12 2.500zM8.200 11.200h7.600v1.600c0 2-1.600 3.200-3.800 3.200s-3.800-1.200-3.800-3.200z',
  panzer: 'M8 4.200h7l1.200 2.100h6.300v1.500h-5.900l.5 1.400H6.600zM3.600 10h15.600c1.500 0 2.600 1 2.600 2.500S20.700 15 19.200 15H4.800C3.300 15 2.200 14 2.200 12.500S2.400 10 3.600 10z',
  artillerie: 'M9.400 8.300 20.600 2.200l1 1.800-10.700 6zM8.500 7.700a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM5 13.500 1.500 15.700v1h4.700z',
};
const BARRIKADE = 'M2 15 9 4h3L5 15zM9 15l7-11h3l-7 11zM16 15l4-6.500V15zM2 15.500h20V17H2z';
const BEFEHL: Readonly<Record<Befehlsart, string>> = {
  vorruecken: 'M3 9h11V4l8 7-8 7v-5H3z', halten: 'M12 1.500 21 4v6c0 5-3.500 8.500-9 10.500C6.500 18.500 3 15 3 10V4zM12 5 6.500 6.500V10c0 3 2 5.200 5.500 6.800z', umgehen: 'M3 19V9c0-4 3-6.500 7-6.500h5V0l7 4.500L15 9V6.500h-5c-2 0-3 1-3 2.800V19z',
  unterstuetzen: 'M11 1h2v4h-2zM11 17h2v4h-2zM1 10h4v2H1zM19 10h4v2h-4zM12 5.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11zm0 2.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', zurueck: 'M21 9H10V4l-8 7 8 7v-5h11z',
};
const flaeche = (d: string): string => `<path fill="currentColor" fill-rule="evenodd" d="${d}"/>`;
export const artbild = (art: Truppenart | 'barrikade'): SVGElement => bild(`gefecht-${art}`, '0 0 24 18', flaeche(art === 'barrikade' ? BARRIKADE : ARTBILD[art]), 'gart');
export const befehlsbild = (art: Befehlsart): SVGElement => bild(`befehl-${art}`, '0 0 24 22', flaeche(BEFEHL[art]), 'gfeder');
