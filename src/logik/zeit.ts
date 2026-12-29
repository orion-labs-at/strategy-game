import { SCHRITT_SEKUNDEN, SEKUNDEN_PRO_MONAT, SEKUNDEN_PRO_MONAT_LAND } from '../werte/zeit';
import { HAUSHALT, VOLK, VOLK_LAND } from '../werte/wirtschaft';
import type { Partie } from './typen';

/* Was am Umfang der Partie hängt: wie lang ein Monat dauert und wie das Volk rechnet. Wer je Monat rechnet, fragt hier. */

type Mit = Pick<Partie, 'umfang'>;
export const sekundenProMonat = (p: Mit): number => p.umfang === 'land' ? SEKUNDEN_PRO_MONAT_LAND : SEKUNDEN_PRO_MONAT;
export const schritteProMonat = (p: Mit): number => sekundenProMonat(p) / SCHRITT_SEKUNDEN;
/** Werte „je Monat“ aus src/werte gelten für 12 Sekunden. Mal diesen Faktor stimmen sie für den Monat dieser Partie. */
export const monatsfaktor = (p: Mit): number => sekundenProMonat(p) / SEKUNDEN_PRO_MONAT;
/** Anteil der Einwohner, der arbeiten kann, und was die Verwaltung je Einwohner in 12 Sekunden kostet */
export const arbeitsfaehig = (p: Mit): number => (p.umfang === 'land' ? VOLK_LAND : VOLK).arbeitsfaehig;
export const verwaltung = (p: Mit): number => (p.umfang === 'land' ? VOLK_LAND : HAUSHALT).unterhaltEinwohner;
/** Die Kosten eines Gesetzes gelten je Einwohner. Mal Einwohner und diesen Faktor ergibt sich das Geld im Monat. */
export const gesetzfaktor = (p: Mit): number => monatsfaktor(p) * (p.umfang === 'land' ? VOLK_LAND.gesetze : 1);
export const monat = (p: Pick<Partie, 'umfang' | 'takt'>): number => Math.floor(p.takt / schritteProMonat(p));
