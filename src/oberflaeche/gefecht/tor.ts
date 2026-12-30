import type { Seite } from '../../schlachtsicht';
import { el } from '../dom';
import { zufaelligerStartwert, type Leitstand } from '../leitstand';
import type { Gefecht } from './gefecht';
import { WAHL } from './texte';

/** Die Tür zur Stadtschlacht. Sie lädt das Gefecht beim ersten Mal nach. Solange sie offen ist, steht die Partie, und danach ist dort alles wie vorher. */
export class Gefechtstor {
  offen = false;
  private gefecht: Gefecht | null = null;
  private readonly vorhang = el('p', { class: 'gefechtsvorhang', role: 'status', hidden: true }, WAHL.laedt);

  constructor(private readonly leitstand: Leitstand) { document.body.append(this.vorhang); }

  /** Truppen stehen im Kampf. Davor und danach kann man ohne Nachfrage gehen. */
  get kaempft(): boolean { return this.gefecht?.lauf.phase === 'gefecht'; }
  get stufe() { return this.gefecht?.stufe ?? this.leitstand.buehne.stufe; }

  async beginne(wir: Seite, startwert = zufaelligerStartwert()): Promise<void> {
    this.schalte(true);
    try {
      const { Gefecht } = await import('./gefecht');
      // Erst muss der Vorhang zu sehen sein, dann darf der Aufbau das Bild anhalten.
      await new Promise(fertig => requestAnimationFrame(() => requestAnimationFrame(fertig)));
      if (!this.offen) return;
      this.gefecht = new Gefecht(this.leitstand, wir, startwert);
      this.vorhang.hidden = true;
    } catch (fehler) { console.error(fehler); this.verlasse(WAHL.fehler); }
  }
  /** Dieselbe Lage noch einmal, auf Wunsch von der anderen Seite */
  nochmal(tauschen = false): void {
    const alt = this.gefecht;
    if (!alt) return;
    const { wir, startwert } = alt.lauf;
    this.raeume();
    void this.beginne(tauschen ? wir ? 0 : 1 : wir, startwert);
  }
  gibAuf(): void { this.gefecht?.gibAuf(); }
  verlasse(hinweis = ''): void {
    this.raeume();
    this.schalte(false);
    this.leitstand.menue.oeffne('start', hinweis);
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
