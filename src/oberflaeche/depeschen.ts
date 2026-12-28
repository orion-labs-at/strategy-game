import { datum } from '../logik';
import { SPIELER } from '../werte/staaten';
import { el } from './dom';
import type { Spiel } from './spiel';

const ZEIGE = 4;

/** Die letzten Meldungen als Papierstreifen. Ein Klick springt zum Ort. */
export class Depeschen {
  private liste = el('ol', { class: 'depeschen', 'aria-label': 'Meldungen', 'aria-live': 'polite' });
  private letzte = '';

  constructor(private spiel: Spiel) { spiel.wurzel.append(this.liste); }

  aktualisiere(): void {
    const { partie: p } = this.spiel, neu = p.meldungen.filter(m => m.staat === SPIELER).slice(-ZEIGE);
    const stand = `${p.startwert}:${neu.map(m => m.nr)}`;
    if (stand === this.letzte) return;
    const bekannt = new Set(this.letzte.split(/[:,]/).slice(1));
    this.letzte = stand;
    this.liste.replaceChildren(...neu.map(m => el('li', { class: `${m.art}${bekannt.has(String(m.nr)) ? '' : ' neu'}` },
      el('button', { title: m.feld >= 0 ? 'Zum Ort springen' : '', disabled: m.feld < 0, onclick: () => this.spiel.zeigeFeld(m.feld) },
        el('time', {}, datum(m.monat)), m.text))));
  }
}
