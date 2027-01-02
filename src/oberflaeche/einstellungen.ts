import { GRAFIKWAHL, type Grafikwahl } from '../ansicht/grafikstufen';
import { LAUTSTAERKEN, SPIELWEISEN, type Lautstaerke, type Spielweise } from '../klang/stufen';
import { MITREDENLISTE, type Mitreden } from '../schnittstelle';

/** Was sich der Browser unabhängig vom Spielstand merkt */
export interface Einstellungen { tagnacht: boolean; schrift: 1 | 2 | 3; grafik: Grafikwahl; berater: boolean; /** Anzeigen, Radiowitze und andere Späße. Die Partie bleibt dieselbe. */ satire: boolean; /** Im Gefecht: Blitze gedämpft, keine Kamerafahrt von selbst */ ruhig: boolean; musik: Lautstaerke; geraeusche: Lautstaerke; /** Wie oft die Kapelle spielt */ spielweise: Spielweise; /** Taste L. Die gewählten Lautstärken bleiben dabei erhalten. */ stumm: boolean;
  /** Wie viel zur Regierung kommt. Es gilt, was in der Partie steht. Hier steht der Vorschlag für die nächste. */ mitreden: Mitreden; /** Bei großen Fragen und Notlagen steht die Uhr. */ anhalten: boolean }
const NAME = 'eiserne-jahre:einstellungen', NORMAL: Einstellungen = { tagnacht: true, schrift: 1, grafik: 'auto', berater: true, satire: true, ruhig: false, musik: 1, geraeusche: 2, spielweise: 'normal', stumm: false, mitreden: 'normal', anhalten: true };
const stufe = (roh: unknown, sonst: Lautstaerke): Lautstaerke => LAUTSTAERKEN.includes(roh as Lautstaerke) ? roh as Lautstaerke : sonst;
/** Vor der Zeile „Musik spielt“ stand die Musik von selbst auf Mittel. Wer sie nie angefasst hat, bekommt den leiseren Anfang. */
const musikstufe = (roh: Partial<Einstellungen>): Lautstaerke => roh.spielweise === undefined && roh.musik === 2 ? NORMAL.musik : stufe(roh.musik, NORMAL.musik);

export function ladeEinstellungen(): Einstellungen {
  try {
    const roh = JSON.parse(localStorage.getItem(NAME) ?? '{}') as Partial<Einstellungen>;
    return { tagnacht: roh.tagnacht !== false, schrift: roh.schrift === 2 || roh.schrift === 3 ? roh.schrift : 1, grafik: GRAFIKWAHL.includes(roh.grafik!) ? roh.grafik! : 'auto', berater: roh.berater !== false, satire: roh.satire !== false, ruhig: roh.ruhig === true, musik: musikstufe(roh), geraeusche: stufe(roh.geraeusche, NORMAL.geraeusche), spielweise: SPIELWEISEN.includes(roh.spielweise!) ? roh.spielweise! : NORMAL.spielweise, stumm: roh.stumm === true, mitreden: MITREDENLISTE.includes(roh.mitreden!) ? roh.mitreden! : NORMAL.mitreden, anhalten: roh.anhalten !== false };
  } catch { return { ...NORMAL }; }
}

/** Ohne Speicher im Browser gelten sie eben nur bis zum Schließen der Seite. */
export function merkeEinstellungen(e: Einstellungen): void { try { localStorage.setItem(NAME, JSON.stringify(e)); } catch { /* geht auch so */ } }

/** Kleine Merkzettel, etwa welche Schritte der Einführung schon erledigt sind */
export function liesZettel<T>(name: string, sonst: T): T { try { return JSON.parse(localStorage.getItem(`eiserne-jahre:${name}`) ?? 'null') as T ?? sonst; } catch { return sonst; } }
export function schreibZettel(name: string, wert: unknown): void { try { localStorage.setItem(`eiserne-jahre:${name}`, JSON.stringify(wert)); } catch { /* geht auch so */ } }
