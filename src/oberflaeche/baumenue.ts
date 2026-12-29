import { WAREN, type Bauangebot, type GebaeudeTyp, type Ware } from '../schnittstelle';
import { el, gebaeudebild, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';

/** Karten mit allen Gebäuden, unten in der Mitte */
export class Baumenue {
  private karten = new Map<GebaeudeTyp, { knopf: HTMLButtonElement; kosten: { feld: HTMLElement; reicht: () => boolean }[] }>();
  private hinweis = el('p', { class: 'bauhinweis' });
  private bildfarbe = '';

  constructor(private leitstand: Leitstand) {
    const gruppen = new Map<string, Bauangebot[]>();
    for (const b of leitstand.angebot.values()) gruppen.set(b.gruppe, [...gruppen.get(b.gruppe) ?? [], b]);
    leitstand.wurzel.append(el('nav', { class: 'bau', 'aria-label': 'Bauen' },
      this.hinweis,
      el('div', { class: 'gruppen' }, ...[...gruppen].map(([titel, liste]) => el('section', {}, el('h2', {}, titel), el('div', { class: 'karten' }, ...liste.map(b => this.karte(b)))))),
    ));
  }

  private karte(w: Bauangebot): HTMLElement {
    const typ = w.typ, staat = () => this.leitstand.lage.staat;
    const kosten = [
      ...(Object.entries(w.kosten) as [Ware, number][]).map(([ware, n]) => ({ feld: el('span', { title: WAREN[ware].name }, warenbild(ware, 15), String(n)), reicht: () => staat().vorrat[ware] >= n })),
      { feld: el('span', { title: 'Geld' }, el('i', { class: 'muenze' }), String(w.geld)), reicht: () => staat().geld >= w.geld },
    ];
    const knopf = el('button', { class: 'karte', title: `${w.beschreibung}\nBauzeit ${w.bauzeit} Sekunden`, onclick: () => this.leitstand.waehleBau(typ) },
      gebaeudebild(typ), el('strong', {}, w.name), el('div', { class: 'kosten' }, ...kosten.map(k => k.feld)));
    this.karten.set(typ, { knopf, kosten });
    return knopf;
  }

  aktualisiere(): void {
    const typ = this.leitstand.bauTyp;
    if (this.bildfarbe !== this.leitstand.bildfarbe) {
      if (this.bildfarbe) for (const [t, { knopf }] of this.karten) knopf.querySelector('.gebaeudebild')!.replaceWith(gebaeudebild(t));
      this.bildfarbe = this.leitstand.bildfarbe;
    }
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
    setze(this.hinweis, typ ? `${this.leitstand.angebot.get(typ)!.beschreibung} Grüne Felder eignen sich. Umschalttaste halten: mehrere bauen. Rechtsklick: abbrechen.` : '');
    this.hinweis.hidden = !typ;
  }
}
