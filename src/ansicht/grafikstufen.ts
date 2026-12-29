/** Alles zu den Grafikstufen: was jede Stufe weglässt und wann „Automatisch“ eine Stufe heruntergeht. Läuft ohne Browser. */
export type Grafikstufe = 'einfach' | 'mittel' | 'schoen';
export type Grafikwahl = 'auto' | Grafikstufe;
export const GRAFIKWAHL: readonly Grafikwahl[] = ['auto', 'einfach', 'mittel', 'schoen'];

export interface Stufenwerte {
  /** Auflösung: Anteil der Bildpunkte des Bildschirms je Richtung und die Obergrenze für sehr feine Bildschirme */
  anteil: number; hoechstens: number;
  /** Kantenlänge des Schattenbilds, 0 heißt ohne Schatten */
  schatten: 0 | 1024 | 2048;
  /** Anteil der Bäume im Wald. Erz, Kohle und Öl bleiben immer vollzählig. */
  natur: number;
  /** Anteil der Lastwagen und des Rauchs aus Wohnhäusern. Fabrikrauch, Träger, Züge und Kähne bleiben ganz. */
  leben: number;
}

/**
 * Am meisten kosten die Bildpunkte, dann die Schatten, denn dafür wird alles ein zweites Mal gezeichnet, dann die Bäume.
 * „Schön“ ist das volle Bild.
 */
export const STUFEN: Readonly<Record<Grafikstufe, Stufenwerte>> = {
  einfach: { anteil: 0.75, hoechstens: 1, schatten: 0, natur: 0.5, leben: 0.5 },
  mittel: { anteil: 0.85, hoechstens: 1.25, schatten: 1024, natur: 0.75, leben: 0.75 },
  schoen: { anteil: 1, hoechstens: 2, schatten: 2048, natur: 1, leben: 1 },
};

/** Gezeichnete Bildpunkte je Bildpunkt der Seite */
export const dichteFuer = (stufe: Grafikstufe, geraet: number): number => Math.min(STUFEN[stufe].hoechstens, STUFEN[stufe].anteil * (geraet || 1));

/* ---------- Automatisch ---------- */

/** Sekunden Ruhe nach jedem Wechsel, Länge einer Messung, wie viele Messungen hintereinander zu langsam sein müssen, und ab welcher mittleren Bildzeit in Sekunden */
export const AUTOMATIK = { ruhe: 2, messung: 2.5, hintereinander: 3, grenze: 0.027 };
const TIEFER: Partial<Record<Grafikstufe, Grafikstufe>> = { schoen: 'mittel', mittel: 'einfach' };

export interface Messung {
  stufe: Grafikstufe;
  /** Sekunden in der laufenden Messung. Unter 0 ist noch Ruhe. */
  zeit: number;
  bilder: number;
  /** So viele Messungen hintereinander waren schon zu langsam. */
  langsam: number;
}
export const neueMessung = (stufe: Grafikstufe = 'schoen'): Messung => ({ stufe, zeit: -AUTOMATIK.ruhe, bilder: 0, langsam: 0 });

/**
 * Zählt ein Bild dazu, das so viele Sekunden gebraucht hat. Nach einem Aussetzer oder einer Pause im Hintergrund ist die
 * nächste Messung wieder gut und alles beginnt von vorn. Hinauf geht es nie von selbst, sonst spränge das Bild hin und her.
 */
export function miss(m: Messung, sekunden: number): Messung {
  if (!(sekunden > 0)) return m;
  const zeit = m.zeit + sekunden, bilder = m.bilder + 1;
  if (zeit <= 0) return { ...m, zeit };
  if (zeit < AUTOMATIK.messung) return { ...m, zeit, bilder };
  const langsam = zeit / bilder > AUTOMATIK.grenze ? m.langsam + 1 : 0, tiefer = TIEFER[m.stufe];
  return langsam >= AUTOMATIK.hintereinander && tiefer ? neueMessung(tiefer) : { ...m, zeit: 0, bilder: 0, langsam };
}
