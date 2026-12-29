import { GRAFIKWAHL, type Grafikwahl } from '../ansicht/grafikstufen';

/** Was sich der Browser unabhängig vom Spielstand merkt */
export interface Einstellungen { tagnacht: boolean; schrift: 1 | 2 | 3; grafik: Grafikwahl; berater: boolean; /** Anzeigen, Radiowitze und andere Späße. Die Partie bleibt dieselbe. */ satire: boolean }
const NAME = 'eiserne-jahre:einstellungen', NORMAL: Einstellungen = { tagnacht: true, schrift: 1, grafik: 'auto', berater: true, satire: true };

export function ladeEinstellungen(): Einstellungen {
  try {
    const roh = JSON.parse(localStorage.getItem(NAME) ?? '{}') as Partial<Einstellungen>;
    return { tagnacht: roh.tagnacht !== false, schrift: roh.schrift === 2 || roh.schrift === 3 ? roh.schrift : 1, grafik: GRAFIKWAHL.includes(roh.grafik!) ? roh.grafik! : 'auto', berater: roh.berater !== false, satire: roh.satire !== false };
  } catch { return { ...NORMAL }; }
}

/** Ohne Speicher im Browser gelten sie eben nur bis zum Schließen der Seite. */
export function merkeEinstellungen(e: Einstellungen): void { try { localStorage.setItem(NAME, JSON.stringify(e)); } catch { /* geht auch so */ } }

/** Kleine Merkzettel, etwa welche Schritte der Einführung schon erledigt sind */
export function liesZettel<T>(name: string, sonst: T): T { try { return JSON.parse(localStorage.getItem(`eiserne-jahre:${name}`) ?? 'null') as T ?? sonst; } catch { return sonst; } }
export function schreibZettel(name: string, wert: unknown): void { try { localStorage.setItem(`eiserne-jahre:${name}`, JSON.stringify(wert)); } catch { /* geht auch so */ } }
