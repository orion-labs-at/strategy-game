/** Ein Rechenschritt der Spiellogik in Sekunden. Nicht ändern, ohne Spielstände zu verwerfen. */
export const SCHRITT_SEKUNDEN = 0.25;
/** So lange dauert ein Spielmonat bei einfacher Geschwindigkeit. */
export const SEKUNDEN_PRO_MONAT = 12;
export const STARTJAHR = 1950;
/** Die drei Geschwindigkeiten: Vielfache der Echtzeit. */
export const TEMPI = [1, 2, 4] as const;
/** Alle so viele Spielmonate wird automatisch gespeichert. */
export const AUTOSPEICHERN_MONATE = 6;
