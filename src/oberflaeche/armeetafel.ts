import { ARMEEFELD as T, ARMEEZEILE, fuelle, type Armeefeld } from '../schnittstelle';
import './werk.css';
import { druckwaechter, echte, el } from './dom';
import type { Leitstand } from './leitstand';
import { wehrzeile } from './wehrzeile';

/** Auskunft über das Feld bei Bremen: Pflöcke, Sportplatz oder Kaserne. Liegt an derselben Stelle wie die Auskunft über Häuser. */
export class Armeetafel {
  private readonly kasten = el('aside', { class: 'auskunft papier werktafel armeetafel', 'aria-label': 'Auskunft über das Feld', hidden: true });
  private stand = '';
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  aktualisiere(): void {
    const { leitstand: l } = this, a = l.werkwahl === 'armee' ? l.armee : null, stand = a ? JSON.stringify([a, l.spiel.wehr(), l.lage.zeit.monat, l.spiel.entscheidungen().length, l.lage.startwert]) : '';
    this.kasten.hidden = !a;
    if (stand === this.stand || this.gedrueckt()) return;
    const neu = !this.stand, merk = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    this.stand = stand;
    this.kasten.replaceChildren(...a ? this.blatt(a) : []);
    if (!neu && merk) this.kasten.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private blatt({ steht, stadt, bau, divisionen }: Armeefeld): (Node | string)[] {
    const { leitstand: l } = this, { spiel } = l, w = steht === 'kaserne' ? spiel.wehr() : null, zeile = w && wehrzeile(w), t = T[steht], frage = steht === 'pfloecke' ? spiel.entscheidungen().find(e => e.armee) : undefined;
    const knopf = (name: string, merk: string, f: () => void) => el('button', { class: 'taste', 'data-merk': merk, onclick: f }, name);
    return echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', 'data-merk': 'zu', onclick: () => l.waehle(0) }, '×'),
      el('h2', {}, fuelle(t.titel, { stadt })),
      w && el('div', { class: 'raten', role: 'img', 'aria-label': fuelle(T.von, { n: divisionen, soll: w.soll }) }, ...Array.from({ length: w.soll }, (_, i) => el('i', { style: `--voll:${i < divisionen ? 1 : i || divisionen ? 0 : bau}` }))),
      zeile && el('p', { class: 'feldstand' }, zeile.stand),
      zeile && el('p', {}, zeile.aufbau),
      el('p', { class: 'leise' }, w && !divisionen ? T.kaserne.bau : t.text),
      el('div', { class: 'reihe' }, ...echte([
        zeile?.knopf && knopf(zeile.knopf.text, 'halt', () => { l.tue(zeile.knopf!.befehl); }),
        frage ? knopf(ARMEEZEILE.aufschlagen, 'frage', () => l.zeigeEntscheidung(frage.schluessel)) : (w || spiel.armeenachtrag()) && knopf(T.haushalt, 'haushalt', () => l.schalteStaat(true, 'haushalt')),
      ])),
    ]);
  }
}
