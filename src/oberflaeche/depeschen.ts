import { datum } from '../schnittstelle';
import { alle, druckwaechter, el } from './dom';
import { einkaufshilfe } from './handelsblatt';
import type { Leitstand } from './leitstand';

const ZEIGE = 3;
/** Nach so vielen Monaten räumt sich eine Meldung selbst weg. Wichtiges steht in der Chronik. */
const BLEIBT = 2;

/** Die letzten Meldungen als Papierstreifen. Ein Klick springt zum Ort. Was keinen hat, legt er weg. */
export class Depeschen {
  private liste = el('ol', { class: 'depeschen', 'aria-label': 'Meldungen', 'aria-live': 'polite' });
  private letzte = '';
  private platz = '';
  private weg = new Set<string>();
  private kauf: ReturnType<typeof einkaufshilfe> = null;
  private readonly prueft = alle(900);
  private readonly gedrueckt = druckwaechter(this.liste);

  constructor(private leitstand: Leitstand) { leitstand.wurzel.append(this.liste); }

  aktualisiere(): void {
    this.fuelle();
    this.passeEin();
  }

  /** In kleinen Fenstern reicht die Notiz der Staatssekretärin weit nach oben. Dann weichen die ältesten Streifen. */
  private passeEin(): void {
    const unten = this.leitstand.wurzel.querySelector('.berater:not([hidden])')?.getBoundingClientRect().top ?? innerHeight, platz = `${this.letzte}|${Math.round(unten)}|${document.documentElement.style.getPropertyValue('--kopf')}`;
    if (platz === this.platz) return;
    this.platz = platz;
    const streifen = [...this.liste.children] as HTMLElement[];
    for (const s of streifen) s.hidden = false;
    for (const s of streifen) { if (this.liste.getBoundingClientRect().bottom <= unten - 6) break; s.hidden = true; }
  }

  private fuelle(): void {
    const { leitstand } = this, { lage } = leitstand, name = (nr: number) => `${lage.startwert}/${nr}`, neu = lage.meldungen.slice(-ZEIGE).filter(m => lage.zeit.monat - m.monat <= BLEIBT && !this.weg.has(name(m.nr)));
    // Wer ohne die Staatssekretärin spielt, bekommt die Hilfe hier. Mit ihr stünde sie doppelt da.
    if (this.prueft(this.letzte === '')) this.kauf = leitstand.imLand && !leitstand.einstellungen.berater && !lage.ende ? einkaufshilfe(leitstand) : null;
    const stand = `${lage.startwert}:${neu.map(m => m.nr)}:${this.kauf?.text ?? ''}`;
    if (stand === this.letzte || this.gedrueckt()) return;
    const bekannt = new Set(this.letzte.split(/[:,]/).slice(1));
    this.letzte = stand;
    this.liste.replaceChildren(...neu.map(m => el('li', { class: `${m.art}${bekannt.has(String(m.nr)) ? '' : ' neu'}` },
      el('button', { title: m.feld >= 0 ? 'Zum Ort springen' : 'Weglegen', onclick: () => { if (m.feld >= 0) leitstand.zeigeFeld(m.feld); else { this.weg.add(name(m.nr)); this.aktualisiere(); } } },
        el('time', {}, datum(m.monat)), m.text))), ...this.kauf ? [this.hilfe(this.kauf)] : []);
  }

  private hilfe({ lage, text, tu }: NonNullable<ReturnType<typeof einkaufshilfe>>): HTMLElement {
    return el('li', { class: 'warnung hilfe' }, el('button', { title: 'Kauft jeden Monat nach', onclick: () => { tu(); this.kauf = null; this.letzte = '?'; this.leitstand.zeigeAn(); } }, lage, el('b', {}, 'Einkauf einrichten'), el('small', {}, text)));
  }
}
