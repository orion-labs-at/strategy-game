import type { Entscheidung } from '../schnittstelle';
import { druckwaechter, echte, el, folgenliste } from './dom';
import type { Leitstand } from './leitstand';

/** Fragen, die nur der Spieler beantworten kann: Ereignisse, Angebote anderer Staaten, das Staatsziel. Das Spiel läuft weiter. */
export class Entscheidungskarte {
  private readonly kasten = el('section', { class: 'entscheidung', 'aria-label': 'Entscheidung', hidden: true });
  private readonly marke = el('button', { class: 'offene-fragen', hidden: true, onclick: () => this.zeige() });
  /** Auf später verschobene Fragen */
  private readonly spaeter = new Set<string>();
  private stand = '';
  private fehler = '';
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(this.kasten, this.marke); }

  private zeige(): void {
    this.spaeter.clear();
    this.leitstand.schalteWelt(false);
    this.leitstand.schalteStaat(false);
    this.leitstand.waehleBau(null);
  }

  aktualisiere(): void {
    if (this.gedrueckt()) return;
    const { spiel, lage, verdeckt, bauTyp } = this.leitstand, alle = lage.ende ? [] : spiel.entscheidungen(), neu = alle.filter(e => !this.spaeter.has(e.schluessel));
    // Wer gerade baut oder in einem Fenster liest, wird nicht unterbrochen. Dann wartet die Frage oben als Knopf.
    const e = verdeckt || bauTyp ? undefined : neu[0], eilig = alle.some(x => x.in !== null && x.in <= 1);
    const stand = JSON.stringify([e, alle.length, eilig, this.fehler]);
    if (stand === this.stand) return;
    this.stand = stand;
    this.kasten.hidden = !e;
    this.marke.hidden = !!e || !alle.length;
    this.marke.classList.toggle('eilig', eilig);
    this.marke.textContent = alle.length === 1 ? `Offen: ${alle[0].titel}` : `${alle.length} offene Fragen`;
    if (!e) return;
    this.kasten.dataset.art = e.art;
    this.kasten.replaceChildren(...echte([
      el('header', {}, el('h2', {}, e.titel), el('span', { class: e.in !== null && e.in <= 1 ? 'nein' : 'frist' }, e.in === null ? '' : e.in === 0 ? 'letzter Monat' : e.in === 1 ? 'noch 1 Monat' : `noch ${e.in} Monate`)),
      el('p', {}, e.text),
      this.fehler && el('p', { class: 'nein', role: 'alert' }, this.fehler),
      el('div', { class: 'liste' }, ...e.wahlen.map(w => el('button', { class: 'wahl', disabled: !!w.grund, onclick: () => this.waehle(e, w) },
        el('strong', {}, w.name), el('span', {}, w.text), w.folgen.length ? folgenliste(w.folgen) : null, w.grund ? el('span', { class: 'achtung' }, w.grund) : null))),
      el('footer', {}, el('button', { class: 'verweis', onclick: () => { this.spaeter.add(e.schluessel); this.fehler = ''; this.aktualisiere(); } }, 'Später entscheiden'), neu.length > 1 && el('span', { class: 'leise' }, neu.length === 2 ? 'Danach wartet noch eine Frage.' : `Danach warten noch ${neu.length - 1} Fragen.`)),
    ]));
  }

  private waehle(e: Entscheidung, w: Entscheidung['wahlen'][number]): void {
    const r = this.leitstand.spiel.befehl(w.aktion);
    this.fehler = r.ok ? '' : r.grund;
    this.spaeter.delete(e.schluessel);
    this.leitstand.zeigeAn();
  }
}
