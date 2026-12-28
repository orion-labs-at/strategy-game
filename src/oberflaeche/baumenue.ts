import { eintraege } from '../logik';
import { BAUMENUE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { SPIELER } from '../werte/staaten';
import { WAREN } from '../werte/waren';
import { el, gebaeudebild, setze, warenbild } from './dom';
import type { Spiel } from './spiel';

/** Karten mit allen Gebäuden, unten in der Mitte */
export class Baumenue {
  private karten = new Map<GebaeudeTyp, { knopf: HTMLButtonElement; kosten: { feld: HTMLElement; reicht: () => boolean }[] }>();
  private hinweis = el('p', { class: 'bauhinweis' });

  constructor(private spiel: Spiel) {
    spiel.wurzel.append(el('nav', { class: 'bau', 'aria-label': 'Bauen' },
      this.hinweis,
      el('div', { class: 'gruppen' }, ...BAUMENUE.map(g => el('section', {}, el('h2', {}, g.titel), el('div', { class: 'karten' }, ...g.typen.map(t => this.karte(t)))))),
    ));
  }

  private karte(typ: GebaeudeTyp): HTMLElement {
    const w = gebaeudeWerte(typ), staat = () => this.spiel.partie.staaten[SPIELER];
    const kosten = [
      ...eintraege(w.kosten).map(([ware, n]) => ({ feld: el('span', { title: WAREN[ware].name }, warenbild(ware, 15), String(n)), reicht: () => staat().vorrat[ware] >= n })),
      { feld: el('span', { title: 'Geld' }, el('i', { class: 'muenze' }), String(w.geld)), reicht: () => staat().geld >= w.geld },
    ];
    const knopf = el('button', { class: 'karte', title: w.beschreibung, onclick: () => this.spiel.waehleBau(typ) },
      gebaeudebild(typ), el('strong', {}, w.name), el('div', { class: 'kosten' }, ...kosten.map(k => k.feld)));
    this.karten.set(typ, { knopf, kosten });
    return knopf;
  }

  aktualisiere(): void {
    const typ = this.spiel.bauTyp;
    for (const [t, { knopf, kosten }] of this.karten) {
      knopf.setAttribute('aria-pressed', String(t === typ));
      let alle = true;
      for (const k of kosten) {
        const reicht = k.reicht();
        alle &&= reicht;
        k.feld.classList.toggle('fehlt', !reicht);
      }
      knopf.classList.toggle('zu-teuer', !alle);
    }
    setze(this.hinweis, typ ? `${gebaeudeWerte(typ).beschreibung} Umschalttaste halten: mehrere bauen. Rechtsklick: abbrechen.` : '');
    this.hinweis.hidden = !typ;
  }
}
