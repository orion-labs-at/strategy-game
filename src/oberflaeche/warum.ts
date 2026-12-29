import type { Wertfrage, Warumzeile } from '../schnittstelle';
import { alle, druckwaechter, echte, el } from './dom';
import type { Leitstand } from './leitstand';

type Weg = [string, (l: Leitstand) => void];
/** Wohin man geht, um etwas zu ändern */
const WEGE: Record<Wertfrage, Weg[]> = {
  geld: [['Haushalt öffnen', l => l.schalteStaat(true, 'haushalt')], ['Handel öffnen', l => l.schalteHandel(true)]],
  stimmung: [['Gruppen und Bezirke', l => l.schalteStaat(true, 'volk')], ['Auf der Karte zeigen', l => { l.warum.zeige(null); l.zeigeStimmung(); }]],
  versorgung: [['Bäckerei bauen', l => l.zeigeBauplatz('baeckerei')], ['Zeche bauen', l => l.zeigeBauplatz('zeche')], ['Handel öffnen', l => l.schalteHandel(true)]],
  arbeit: [['Gruppen und Bezirke', l => l.schalteStaat(true, 'volk')]],
  strom: [['Kraftwerk bauen', l => l.zeigeBauplatz('kraftwerk')]],
  preise: [['Handel öffnen', l => l.schalteHandel(true)]],
};

/** Zettel unter der Ampel: woraus ein Wert gerade besteht und was dagegen hilft. Die Ursachen nennt die Logik. */
export class Warumfenster {
  wert: Wertfrage | null = null;
  private stand = '';
  private anker: HTMLElement | null = null;
  private readonly kasten = el('section', { class: 'warum papier', hidden: true });
  private readonly gedrueckt = druckwaechter(this.kasten);
  private readonly neu = alle(700);

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  /** Noch ein Klick auf denselben Wert schließt den Zettel wieder. */
  zeige(wert: Wertfrage | null, anker: HTMLElement | null = null): void {
    const zurueck = this.anker;
    if (wert === this.wert && wert) wert = null;
    this.wert = wert;
    this.anker = anker;
    this.stand = '';
    this.kasten.hidden = !wert;
    if (!wert) { if (this.kasten.contains(document.activeElement)) zurueck?.focus(); return; }
    this.male(true);
    const links = anker ? anker.getBoundingClientRect().left : innerWidth / 2 - 210;
    this.kasten.style.left = `${Math.max(10, Math.min(innerWidth - this.kasten.offsetWidth - 10, links))}px`;
  }

  aktualisiere(): void { if (this.wert && !this.gedrueckt()) this.male(); }

  private male(sofort = false): void {
    if (!this.neu(sofort)) return;
    const w = this.leitstand.spiel.warum(this.wert!), stand = JSON.stringify(w);
    if (stand === this.stand) return;
    this.stand = stand;
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk, groesste = Math.max(1, ...w.zeilen.map(z => Math.abs(z.zahl)));
    this.kasten.setAttribute('aria-label', `Warum? ${w.titel}`);
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', 'data-merk': 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.zeige(null) }, '×'),
      el('h2', {}, el('span', {}, 'Warum?'), w.titel), el('p', { class: 'stand' }, w.stand),
      w.zeilen.length ? el('ul', {}, ...w.zeilen.map(z => this.zeile(z, groesste))) : el('p', { class: 'leise' }, 'Es gibt gerade nichts, was besonders hervorsticht.'),
      el('div', { class: 'reihe' }, ...WEGE[this.wert!].map(([name, f], i) => el('button', { class: 'taste', 'data-merk': `w${i}`, onclick: () => f(this.leitstand) }, name))),
    ]));
    if (merk) this.kasten.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private zeile(z: Warumzeile, groesste: number): HTMLElement {
    const balken = el('i');
    balken.style.width = `${Math.max(3, Math.abs(z.zahl) / groesste * 100)}%`;
    return el('li', { class: z.gut ? 'gut' : 'schlecht' }, el('span', { class: 'text' }, z.text), el('b', {}, z.anzeige), el('span', { class: 'strich', 'aria-hidden': 'true' }, balken), z.hilft ? el('span', { class: 'hilft' }, z.hilft) : null);
  }
}
