import { datum } from '../schnittstelle';
import { el } from './dom';
import type { Leitstand } from './leitstand';

const ZEIGE = 3;
/** Nach so vielen Monaten räumt sich eine Meldung selbst weg. Wichtiges steht in der Chronik. */
const BLEIBT = 2;

/** Die letzten Meldungen als Papierstreifen. Ein Klick springt zum Ort. */
export class Depeschen {
  private liste = el('ol', { class: 'depeschen', 'aria-label': 'Meldungen', 'aria-live': 'polite' });
  private letzte = '';

  constructor(private leitstand: Leitstand) { leitstand.wurzel.append(this.liste); }

  aktualisiere(): void {
    const { lage } = this.leitstand, neu = lage.meldungen.slice(-ZEIGE).filter(m => lage.zeit.monat - m.monat <= BLEIBT);
    const stand = `${lage.startwert}:${neu.map(m => m.nr)}`;
    if (stand === this.letzte) return;
    const bekannt = new Set(this.letzte.split(/[:,]/).slice(1));
    this.letzte = stand;
    this.liste.replaceChildren(...neu.map(m => el('li', { class: `${m.art}${bekannt.has(String(m.nr)) ? '' : ' neu'}` },
      el('button', { title: m.feld >= 0 ? 'Zum Ort springen' : '', disabled: m.feld < 0, onclick: () => this.leitstand.zeigeFeld(m.feld) },
        el('time', {}, datum(m.monat)), m.text))));
  }
}
