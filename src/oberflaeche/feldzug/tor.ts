import type { Kriegsauftrag } from '../../feldzugsicht';
import type { Lage } from '../../klang/stuecke';
import type { Leitstand } from '../leitstand';
import type { Tafel } from './feldzug';

/** Die Tür zum Krieg. Sie lädt die Bedienung, wenn der erste Schuss fällt. Ohne Krieg kostet sie nichts. */
export class Kriegstor {
  private tafel: Tafel | null = null;
  private laedt = false;
  private fehlt = false;
  constructor(private readonly leitstand: Leitstand) {}

  /** Es wird geschossen, oder die Bilanz liegt noch da. */
  get an(): boolean { const { krieg } = this.leitstand.spiel; return !!krieg.leiste() || !!krieg.bilanz()?.neu; }
  /** Eine Frage oder die Bilanz hält die Uhr an. Auch solange die Bedienung noch lädt, vergeht keine Zeit. */
  get haelt(): boolean { return this.tafel ? this.tafel.haelt : this.laedt; }
  /** Rechts liegt ein Blatt. Dann bleibt alles andere draußen. */
  get deckt(): boolean { return !!this.tafel?.deckt; }
  /** Ein Zettel, ein Blatt oder der erste Hinweis ist zu sehen. */
  get zeigt(): boolean { return !!this.tafel?.zeigt; }
  /** Was die Kapelle im Krieg spielt. null: Es gilt wieder die Lage im Land. */
  get musik(): Lage | null { return this.tafel?.musik ?? null; }
  /** Ein Wort hinter dem Datum: Im Krieg läuft die Zeit langsamer, oder sie steht. */
  get uhr(): string { return this.tafel?.uhr ?? ''; }

  aktualisiere(): void {
    if (this.tafel) { this.tafel.aktualisiere(); return; }
    if (this.laedt || this.fehlt || !this.an) return;
    this.laedt = true;
    void import('./feldzug').then(m => { this.tafel = new m.Tafel(this.leitstand); this.laedt = false; this.leitstand.zeigeAn(); }, fehler => { console.error(fehler); this.laedt = false; this.fehlt = true; });
  }
  vergiss(): void { this.tafel?.vergiss(); }
  /** In jedem Bild: was die Karte vom Krieg zeigt. Dabei rücken Zettel und Hinweis mit der Kamera mit. */
  bild(schwebt: number, ruhig: boolean): Kriegsauftrag | null {
    if (this.tafel) return this.tafel.bild(schwebt, ruhig);
    const { krieg } = this.leitstand.spiel, lage = krieg.bild();
    return lage && { lage, schwebt: krieg.ortBei(schwebt), wahl: -1, verbaende: [], ruhig };
  }
  /** `true`: Der Klick, die rechte Maustaste oder die Taste hat dem Krieg gegolten. */
  klick(x: number, y: number, dazu: boolean): boolean { return !!this.tafel?.klick(x, y, dazu); }
  rechts(x: number, y: number): boolean { return !!this.tafel?.rechts(x, y); }
  taste(e: KeyboardEvent): boolean { return !!this.tafel?.taste(e); }
  zu(): boolean { return !!this.tafel?.zu(); }
  unter(x: number, y: number): boolean { return !!this.tafel?.unter(x, y); }
}
