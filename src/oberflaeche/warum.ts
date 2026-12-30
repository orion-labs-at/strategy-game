import type { Wertfrage, Warumzeile } from '../schnittstelle';
import { alle, druckwaechter, echte, el } from './dom';
import { einkaufshilfe } from './handelsblatt';
import type { Leitstand } from './leitstand';

type Weg = [string, (l: Leitstand) => void];
/** Die Bezirke auf der Karte gibt es nur im Land, in Europa fehlt dieser Weg. */
const STIMMUNGSKARTE = 'Auf der Karte zeigen';
/** Wohin man geht, um etwas zu ändern */
const WEGE: Record<Wertfrage, Weg[]> = {
  geld: [['Haushalt öffnen', l => l.schalteStaat(true, 'haushalt')], ['Handel öffnen', l => l.schalteHandel(true)]],
  stimmung: [['Gruppen und Bezirke', l => l.schalteStaat(true, 'volk')], [STIMMUNGSKARTE, l => l.schalteStimmung(true)]],
  versorgung: [['Bäckerei bauen', l => l.zeigeBauplatz('baeckerei')], ['Zeche bauen', l => l.zeigeBauplatz('zeche')], ['Handel öffnen', l => l.schalteHandel(true)]],
  arbeit: [['Gruppen und Bezirke', l => l.schalteStaat(true, 'volk')]],
  strom: [['Kraftwerk bauen', l => l.zeigeBauplatz('kraftwerk')]],
  preise: [['Handel öffnen', l => l.schalteHandel(true)]],
};

const istGrund = (z: Warumzeile): boolean => !z.art || z.art === 'grund';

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
    // Ein Zettel über einer Akte ließe sich nicht lesen. Die Akte wartet solange oben als Knopf.
    if (wert) this.leitstand.akte.aktualisiere();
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
    const { leitstand } = this, w = leitstand.spiel.warum(this.wert!), kauf = this.wert === 'versorgung' ? einkaufshilfe(leitstand) : null, stand = JSON.stringify([w, kauf?.text]);
    if (stand === this.stand) return;
    this.stand = stand;
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk, groesste = Math.max(1, ...w.zeilen.filter(istGrund).map(z => Math.abs(z.zahl)));
    this.kasten.setAttribute('aria-label', `Warum? ${w.titel}`);
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', 'data-merk': 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.zeige(null) }, '×'),
      el('h2', {}, el('span', {}, 'Warum?'), w.titel), el('p', { class: 'stand' }, w.stand),
      w.zeilen.length ? el('ul', {}, ...w.zeilen.map(z => this.zeile(z, groesste))) : el('p', { class: 'leise' }, 'Es gibt gerade nichts, was besonders hervorsticht.'),
      kauf ? el('button', { class: 'taste haupt breit', 'data-merk': 'kauf', onclick: () => { kauf.tu(); this.stand = ''; this.male(true); } }, 'Einkauf einrichten', el('small', {}, kauf.text)) : null,
      el('div', { class: 'reihe' }, ...WEGE[this.wert!].filter(([name]) => leitstand.imLand || name !== STIMMUNGSKARTE).map(([name, f], i) => el('button', { class: 'taste', 'data-merk': `w${i}`, onclick: () => f(this.leitstand) }, name))),
    ]));
    if (merk) this.kasten.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private zeile(z: Warumzeile, groesste: number): HTMLElement {
    const balken = el('i');
    balken.style.width = `${Math.max(3, Math.abs(z.zahl) / groesste * 100)}%`;
    // Was die Rechnung nur voll macht, steht klein darunter. Seine Länge würde die Gründe erdrücken.
    return el('li', { class: `${z.gut ? 'gut' : 'schlecht'}${istGrund(z) ? '' : ' neben'}` }, el('span', { class: 'text' }, z.text), el('b', {}, z.anzeige), istGrund(z) ? el('span', { class: 'strich', 'aria-hidden': 'true' }, balken) : null, z.hilft ? el('span', { class: 'hilft' }, z.hilft) : z.posten ? el('span', { class: 'hilft' }, `Darin: ${z.posten.map(x => `${x.text} ${x.anzeige}`).join(', ')}.`) : null);
  }
}
