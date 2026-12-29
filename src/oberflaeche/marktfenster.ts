import type { Befehl, Ware } from '../schnittstelle';
import { alle, druckwaechter, el } from './dom';
import { Handelsblatt, type Handelsrahmen } from './handelsblatt';
import type { Leitstand } from './leitstand';

/** Das Handelsblatt für Westdeutschland: Der Weltmarkt ist der einzige Partner. */
export class Marktfenster implements Handelsrahmen {
  offen = false;
  fehler = '';
  private stand = '';
  /** Zeile, zu der das Blatt beim Öffnen springt */
  private ware: Ware | null = null;
  private readonly inhalt = el('div', { class: 'marktinhalt' });
  private readonly kasten = el('section', { class: 'markt papier', 'aria-label': 'Handel mit dem Weltmarkt', hidden: true },
    el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.leitstand.schalteHandel(false) }, '×'), this.inhalt);
  private readonly blatt: Handelsblatt;
  private readonly gedrueckt = druckwaechter(this.kasten);
  private readonly neu = alle(300);

  constructor(private readonly leitstand: Leitstand) {
    this.blatt = new Handelsblatt(leitstand, this);
    leitstand.wurzel.append(this.kasten);
  }

  schalte(offen: boolean, ware: Ware | null = null): void {
    this.ware = offen ? ware : null;
    if (offen === this.offen) { if (offen) this.springe(); return; }
    this.offen = offen;
    this.fehler = this.stand = '';
    this.kasten.hidden = !offen;
    document.body.classList.toggle('markt-offen', offen);
    if (offen) { this.male(true); this.springe(); }
  }

  tue(b: Befehl): boolean {
    const e = this.leitstand.spiel.befehl(b);
    this.fehler = e.ok ? '' : e.grund;
    this.leitstand.zeigeAn();
    this.male(true);
    return e.ok;
  }

  aktualisiere(): void { if (this.offen && !this.gedrueckt()) this.male(); }

  private springe(): void {
    for (const z of this.inhalt.querySelectorAll<HTMLElement>('[data-ware]')) z.classList.toggle('gemeint', z.dataset.ware === this.ware);
    this.inhalt.querySelector('.gemeint')?.scrollIntoView({ block: 'nearest' });
  }

  private male(sofort = false): void {
    if (!this.neu(sofort)) return;
    const stand = JSON.stringify([this.fehler, this.leitstand.spiel.handel()], (k, v) => typeof v === 'number' ? k === 'vorrat' || k === 'fluss' ? Math.round(v) : Math.round(v * 100) / 100 : v);
    if (stand === this.stand) return;
    this.stand = stand;
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk, oben = this.inhalt.scrollTop;
    this.inhalt.replaceChildren(this.blatt.baue());
    this.inhalt.scrollTop = oben;
    for (const z of this.inhalt.querySelectorAll<HTMLElement>('[data-ware]')) z.classList.toggle('gemeint', z.dataset.ware === this.ware);
    if (merk) this.inhalt.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }
}
