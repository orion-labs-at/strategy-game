import { gefechtStand, gefechtZuEnde, GEFECHTSWORTE, type Gefechtsfolge, type Gelegenheit } from '../../feldzugsicht';
import type { Ergebnis, Gefechtsauftrag, Schlacht } from '../../schlachtsicht';
import { fuelle } from '../../schnittstelle';
import type { Einsatz, Einsatzworte } from '../gefecht/einsatz';
import type { Leitstand } from '../leitstand';

/** Das Gefecht, das im Feldzug zählt: Es hängt am Angriff auf diesen Ort. Jede Meldung geht als Befehl in die Partie und wird sofort gespeichert, sonst könnte man neu laden und es besser machen. */
export class Feldzugseinsatz implements Einsatz {
  readonly worte: Einsatzworte;
  private begonnen = false; private fertig = false; private gemeldet = '';
  private folge: Gefechtsfolge | null = null;

  constructor(private readonly leitstand: Pick<Leitstand, 'spiel' | 'befiehl' | 'sichere'>, private readonly g: Gelegenheit, readonly auftrag: Gefechtsauftrag, private readonly danach: (folge: Gefechtsfolge | null, hinweis: string) => void) {
    const W = GEFECHTSWORTE, { menue: M, bericht: B } = W, satz = (t: string): string => fuelle(t, { o: g.name, g: g.general });
    this.worte = {
      zurueck: W.zurueck, zurueckFolge: M.zurueckFolge, los: W.los, general: M.general, generalFolge: satz(M.generalFolge), generalSicher: M.generalSicher, abbrechen: M.abbrechen, abbrechenFolge: satz(M.abbrechenFolge), abbrechenSicher: M.abbrechenSicher,
      akte: B.akte, karte: B.karte, folge: gewonnen => satz(gewonnen ? W.gewonnen : W.verloren), fehler: satz(W.fehler),
    };
  }
  private sende(befehl: Gelegenheit['befehl']): Ergebnis { return this.leitstand.befiehl({ art: 'krieg', befehl }); }

  beginne(): Ergebnis {
    if (this.begonnen) return { ok: true };
    const e = this.sende(this.g.befehl);
    if (e.ok) { this.begonnen = true; this.leitstand.sichere(); }
    return e;
  }
  /** Vor dem ersten Schuss ist nichts zu melden. Gespeichert wird trotzdem, denn die Seite verschwindet gerade. */
  melde(k: Schlacht): void {
    if (this.fertig) return;
    if (this.begonnen) { const b = gefechtStand(k), neu = JSON.stringify(b); if (neu === this.gemeldet) return; this.gemeldet = neu; this.sende(b); }
    this.leitstand.sichere();
  }
  schliesse(k: Schlacht): void {
    if (!this.begonnen || this.fertig) return;
    this.fertig = true;
    const { krieg } = this.leitstand.spiel, vorher = krieg.gefechtsmoment();
    this.sende(gefechtZuEnde(k, this.g.ort));
    this.folge = vorher && krieg.gefechtsfolge(vorher);
    this.leitstand.sichere();
  }
  zurueck(hinweis: string): void { this.danach(this.folge, hinweis); }
}
