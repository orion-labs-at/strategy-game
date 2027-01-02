import { EINWEIHUNG, fuelle, WAREN, WERKREGEL, WERKTEXTE, type Stufenstoff, type Werkbild } from '../schnittstelle';
import './werk.css';
import { druckwaechter, echte, el, warenbild } from './dom';
import type { Leitstand } from './leitstand';

/** „8 Stein und 3 Stahl“ */
export const stoffsatz = ({ waren }: Stufenstoff): string => waren.map(w => `${w.menge} ${WAREN[w.ware].name}`).join(' und ');

/** Auskunft über ein großes Werk: wie weit es ist, was die nächste Stufe braucht und ob weitergebaut wird. Liegt an derselben Stelle wie die Auskunft über Häuser. */
export class Werktafel {
  private readonly kasten = el('aside', { class: 'auskunft papier werktafel', 'aria-label': 'Auskunft über das große Werk', hidden: true });
  private stand = '';
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  aktualisiere(): void {
    const { leitstand: l } = this, w = l.werke.find(x => x.was === l.werkwahl), stand = w ? JSON.stringify([w, l.lage.startwert]) : '';
    this.kasten.hidden = !w;
    if (stand === this.stand || this.gedrueckt()) return;
    const neu = !this.stand, merk = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    this.stand = stand;
    this.kasten.replaceChildren(...w ? this.blatt(w) : []);
    if (!neu && merk) this.kasten.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private blatt(w: Werkbild): (Node | string)[] {
    const { leitstand: l } = this, steht = w.fortschritt >= 1, knopf = (name: string, merk: string, f: () => void, haupt = false) => el('button', { class: `taste${haupt ? ' haupt' : ''}`, 'data-merk': merk, onclick: f }, name);
    const zeile = (name: string, wert: string) => el('div', {}, el('dt', {}, name), el('dd', {}, wert)), { gilt, naechste: n } = w;
    return echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', 'data-merk': 'zu', onclick: () => l.waehle(0) }, '×'),
      el('div', { class: 'titel' }, l.buch.foto(w.was), el('div', {}, el('h2', {}, w.titel), el('p', { class: 'lage', 'data-art': w.ruht ? 'warten' : 'gut' }, steht ? `Steht seit ${w.fertig}` : `Stufe ${w.stufe + 1} von ${WERKREGEL.stufen}: ${w.stufenname}`))),
      !steht && el('div', { class: 'raten', role: 'img', 'aria-label': `${Math.floor(w.fortschritt * 100)} von 100 Teilen fertig` }, ...Array.from({ length: WERKREGEL.stufen }, (_, i) => el('i', { style: `--voll:${Math.max(0, Math.min(1, w.fortschritt * WERKREGEL.stufen - i))}` }))),
      w.ruht && el('p', { class: 'mangel' }, w.ruht),
      n && el('section', { class: 'stoff' }, el('h3', {}, fuelle(WERKTEXTE.naechste, { name: n.name, monat: n.ab })),
        el('ul', {}, ...n.stoff.waren.map(x => el('li', {}, warenbild(x.ware, 24), el('b', {}, `${x.menge} ${WAREN[x.ware].name}`), el('span', { class: x.lager < x.menge ? 'knapp' : '' }, x.lager < x.menge ? `nur ${x.lager} im Lager` : `${x.lager} im Lager`)))),
        el('p', { class: 'leise' }, n.stoff.kauf ? fuelle(WERKTEXTE.zukauf, { n: n.stoff.kauf }) : WERKTEXTE.reicht)),
      el('dl', {}, ...echte([
        zeile('Bringt', `${w.bringt}${steht ? '' : ` ${gilt ? WERKTEXTE.halb : fuelle(WERKTEXTE.halbAb, { n: WERKREGEL.halbAb })}`}`),
        w.stolz && zeile('Stolz', w.stolz),
        zeile('Bezahlt', steht ? `${w.bezahlt} Geld` : `${w.bezahlt} Geld, ${w.rate} im Monat`),
        !steht && zeile('Fertig', w.fertig ? `${w.fertig}, wenn das Geld reicht` : 'erst, wenn es weitergeht'),
        w.redner && zeile('Eingeweiht', EINWEIHUNG.von[w.redner]),
      ])),
      w.wartet ? el('p', { class: 'leise' }, WERKTEXTE.nachKrieg) : w.einweihen ? el('div', { class: 'reihe' }, knopf(WERKTEXTE.schneiden, 'band', () => l.einweihung.oeffne(), true))
        : !steht && !l.lage.staat.frei ? el('div', { class: 'reihe' }, knopf(w.halt ? 'Weiterbauen' : 'Bau anhalten', 'halt', () => { l.tue({ art: 'werkHalt', an: !w.halt }); }, w.halt), el('small', {}, w.halt ? '' : WERKTEXTE.haltKostet)) : null,
    ]);
  }
}
