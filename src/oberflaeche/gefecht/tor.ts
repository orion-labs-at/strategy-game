import type { Seite } from '../../schlachtsicht';
import { el } from '../dom';
import { zufaelligerStartwert, type Leitstand } from '../leitstand';
import type { Einsatz } from './einsatz';
import type { Gefecht } from './gefecht';
import { WAHL } from './texte';

/** Die Tür zur Stadtschlacht. Sie lädt das Gefecht beim ersten Mal nach. Solange sie offen ist, steht die Partie, und danach ist dort alles wie vorher. */
export class Gefechtstor {
  offen = false;
  /** Woran das Gefecht hängt. null: Es ist das Manöver aus dem Menü. */
  einsatz: Einsatz | null = null;
  private gefecht: Gefecht | null = null;
  private readonly vorhang = el('p', { class: 'gefechtsvorhang', role: 'status', hidden: true }, WAHL.laedt);

  constructor(private readonly leitstand: Leitstand) { document.body.append(this.vorhang); }

  /** Truppen stehen im Kampf. Davor und danach kann man ohne Nachfrage gehen. */
  get kaempft(): boolean { return this.gefecht?.lauf.phase === 'gefecht'; }
  get titel(): string { return this.gefecht?.titel ?? ''; }
  get stufe() { return this.gefecht?.stufe ?? this.leitstand.buehne.stufe; }

  async beginne(wir: Seite, startwert = zufaelligerStartwert(), einsatz: Einsatz | null = null): Promise<void> {
    this.einsatz = einsatz;
    this.schalte(true);
    try {
      const { Gefecht } = await import('./gefecht');
      // Erst muss der Vorhang zu sehen sein, dann darf der Aufbau das Bild anhalten.
      await new Promise(fertig => requestAnimationFrame(() => requestAnimationFrame(fertig)));
      if (!this.offen) return;
      this.gefecht = new Gefecht(this.leitstand, wir, startwert, einsatz);
      this.vorhang.hidden = true;
    } catch (fehler) { console.error(fehler); this.verlasse(WAHL.fehler); }
  }
  /** Ein Gefecht, das im Feldzug zählt */
  beginneEinsatz(e: Einsatz): Promise<void> { return this.beginne(0, e.auftrag.startwert, e); }
  /** Dieselbe Lage noch einmal, auf Wunsch von der anderen Seite. Nur beim Manöver */
  nochmal(tauschen = false): void {
    const alt = this.gefecht;
    if (!alt) return;
    const { wir, startwert } = alt.lauf;
    this.raeume();
    void this.beginne(tauschen ? wir ? 0 : 1 : wir, startwert);
  }
  gibAuf(): void { this.gefecht?.gibAuf(); }
  ueberlasse(): void { this.gefecht?.ueberlasse(); }
  /** Zurück dorthin, woher man kam: ins Startmenü oder auf die Karte */
  verlasse(hinweis = ''): void {
    const { einsatz } = this;
    this.raeume();
    this.einsatz = null;
    this.schalte(false);
    if (einsatz) einsatz.zurueck(hinweis && einsatz.worte.fehler); else this.leitstand.menue.oeffne('start', hinweis);
  }

  /** Schrift oder Grafik haben sich im Menü geändert. */
  stelle(): void { this.gefecht?.stelle(); }
  bild(t: number, vergangen: number): void { this.gefecht?.bild(t, vergangen); }

  private raeume(): void { this.gefecht?.weg(); this.gefecht = null; this.leitstand.ton.gefecht(null); }
  private schalte(offen: boolean): void {
    this.offen = offen;
    this.vorhang.hidden = !offen;
    document.body.classList.toggle('im-gefecht', offen);
    this.leitstand.wurzel.inert = offen;
  }
}
