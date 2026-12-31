/** Ein Rechenschritt der Spiellogik in Sekunden. Nicht ändern, ohne Spielstände zu verwerfen. */
export const SCHRITT_SEKUNDEN = 0.25;
/**
 * So lange dauert ein Spielmonat im Testlauf `europa` bei einfacher Geschwindigkeit.
 * Alle Werte „je Monat“ in src/werte sind für diese Länge gemacht. Dauert ein Monat länger, wird entsprechend mehr verbraucht und verdient.
 */
export const SEKUNDEN_PRO_MONAT = 12;
/** In `land` füllen 30 Monate bis zur ersten Wahl rund 12 Minuten. */
export const SEKUNDEN_PRO_MONAT_LAND = 24;
export const STARTJAHR = 1950;
/** Die drei Geschwindigkeiten: Vielfache der Echtzeit. */
export const TEMPI = [1, 2, 4] as const;
/** Alle so viele Spielmonate wird automatisch gespeichert. */
export const AUTOSPEICHERN_MONATE = 6;
/** Im Krieg dauert ein Monat dreimal so lange, deshalb öfter. */
export const AUTOSPEICHERN_KRIEG = 2;
