import type { Gruppe } from '../../schnittstelle';

export interface Bezirksstand { stimmung: Readonly<Record<Gruppe, number>>; anteile: Readonly<Record<Gruppe, number>>; einwohner: number; zustimmung: number }
interface Merkblatt { stimmung: Record<Gruppe, number>; zustimmung: number }

/** Das ganze Land als Mittel seiner Bezirke, gewichtet nach Menschen */
function gesamt(bezirke: readonly Bezirksstand[]): Merkblatt {
  const gruppen = Object.keys(bezirke[0].stimmung) as Gruppe[], mittel = (gewicht: (b: Bezirksstand) => number, wert: (b: Bezirksstand) => number): number => bezirke.reduce((n, b) => n + gewicht(b) * wert(b), 0) / (bezirke.reduce((n, b) => n + gewicht(b), 0) || 1);
  return { stimmung: Object.fromEntries(gruppen.map(g => [g, mittel(b => b.einwohner * b.anteile[g], b => b.stimmung[g])])) as Record<Gruppe, number>, zustimmung: mittel(b => b.einwohner, b => b.zustimmung) };
}

/**
 * Merkt sich die Stimmung je Monat, damit Tafel und Zettel Pfeile zeigen können. Der Spielstand kennt nur das Land im Ganzen.
 * Lebt nur, solange die Seite offen ist: Bezirke und Land haben ihren Trend im Stand, einzelnen Gruppen fehlt er nach dem Laden einen Monat lang.
 */
export class Tendenz {
  private fuer = '';
  private monat = -1;
  private jetzt: Merkblatt[] = [];
  private vorher: Merkblatt[] | null = null;

  /** Mehrmals im Monat gerufen ist harmlos. Es zählt der Stand beim ersten Mal nach dem Wechsel. */
  merke(partie: string, monat: number, bezirke: readonly Bezirksstand[]): void {
    const neu = partie !== this.fuer || monat < this.monat || monat > this.monat + 1;
    if (!neu && monat === this.monat) return;
    this.vorher = neu ? null : this.jetzt;
    this.jetzt = [...bezirke.map(b => ({ stimmung: { ...b.stimmung }, zustimmung: b.zustimmung })), gesamt(bezirke)];
    this.fuer = partie;
    this.monat = monat;
  }

  /** Veränderung seit dem Vormonat, null = noch unbekannt. Bezirk -1 ist das ganze Land, ohne Gruppe zählt die Zustimmung. */
  wert(bezirk: number, gruppe?: Gruppe): number | null {
    const a = this.vorher?.at(bezirk), b = this.jetzt.at(bezirk);
    return a && b ? gruppe ? b.stimmung[gruppe] - a.stimmung[gruppe] : b.zustimmung - a.zustimmung : null;
  }
}
