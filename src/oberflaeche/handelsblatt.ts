import { VERTRAG, type Handelsregel, type Handelszeile } from '../schnittstelle';
import { el, flaggenbild, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { monate, zahl1, type Weltfenster } from './weltfenster';

export const preis = (n: number): string => n.toFixed(2).replace('.', ',');
const mitZeichen = (n: number): string => Math.abs(n) < 0.05 ? '±0' : `${n > 0 ? '+' : '−'}${zahl1(Math.abs(n))}`;

/** Sieben Waren, sieben einfache Regeln. Darunter die festen Verträge. */
export class Handelsblatt {
  constructor(private readonly leitstand: Leitstand, private readonly fenster: Weltfenster) {}

  baue(): HTMLElement {
    const h = this.leitstand.spiel.handel(), anders = h.waren.some(w => JSON.stringify(w.regel) !== JSON.stringify(w.rat));
    return el('div', { class: 'handel' },
      el('div', { class: 'handelskopf' },
        el('div', {}, el('h2', {}, 'Freier Handel'), el('p', { class: 'leise' }, 'Sag einmal, was du abgibst und was du brauchst. Danach handeln deine Kaufleute jeden Monat von selbst.')),
        el('button', { class: `taste${anders ? ' haupt' : ''}`, 'data-merk': 'alle', disabled: !anders, title: 'Stellt alle sieben Regeln passend zu deiner Lage ein', onclick: () => { this.fenster.tue({ art: 'handelsrat' }); } }, anders ? 'Berater alles einstellen lassen' : 'Eingestellt wie vom Berater')),
      el('table', { class: 'warentafel' },
        el('thead', {}, el('tr', {}, ...['Ware', 'Weltpreis', 'Im Lager', 'Überschuss', 'Deine Regel', 'Letzter Monat'].map(t => el('th', { scope: 'col' }, t)))),
        el('tbody', {}, ...h.waren.map(w => this.zeile(w)))),
      this.fenster.fehler && el('p', { class: 'nein', role: 'alert' }, this.fenster.fehler),
      el('div', { class: 'handelskopf' }, el('div', {}, el('h2', {}, 'Verträge'), el('p', { class: 'leise' }, `Feste Menge, fester Preis, ${VERTRAG.monate} Monate lang. Verträge verbessern die Beziehung. Höchstens ${h.hoechstens} auf einmal.`)),
        el('button', { class: 'taste', 'data-merk': 'suche', onclick: () => { this.fenster.reiter = 'staaten'; this.fenster.neu(); } }, 'Partner suchen')),
      h.vertraege.length
        ? el('ul', { class: 'vertraege' }, ...h.vertraege.map(v => el('li', {},
          flaggenbild(v.flagge, 34), el('div', {}, el('strong', {}, v.name), el('span', { class: 'leise' }, `noch ${monate(v.in)}`)),
          el('span', { class: 'was' }, warenbild(v.ware, 20), v.liefert ? `Du lieferst ${v.menge} im Monat` : `Du bekommst ${v.menge} im Monat`),
          el('span', {}, `zu ${preis(v.preis)}, Markt ${preis(v.markt)}`), v.stockt ? el('span', { class: 'nein' }, v.liefert ? 'Lieferung stockt. Dir fehlt Ware.' : 'Lieferung stockt') : el('span', { class: 'ja' }, 'läuft'),
          el('button', { class: 'taste gefahr', 'data-merk': `k-${v.nr}`, title: 'Kostet Ansehen und verärgert den Partner', onclick: () => { this.fenster.tue({ art: 'kuendige', vertrag: v.nr }); } }, 'Kündigen'))))
        : el('p', { class: 'leise' }, 'Noch keine. Klick auf der Weltkarte ein Land an oder öffne die Rangliste, dort stehen fertige Vorschläge.'));
  }

  private zeile(w: Handelszeile): HTMLElement {
    const r = w.regel, setze = (regel: Handelsregel | null) => { this.fenster.tue({ art: 'handelsregel', ware: w.ware, regel }); };
    const art = (name: string, wahl: Handelsregel['art'] | null, neu: () => Handelsregel | null) => el('button', { class: 'stufe', 'aria-pressed': String((r?.art ?? null) === wahl), 'data-merk': `${w.ware}-${wahl}`, onclick: () => setze(neu()) }, name);
    const passend = (a: Handelsregel['art']): Handelsregel => w.rat.art === a ? w.rat : a === 'verkaufen' ? { art: a, schwelle: Math.max(10, Math.floor(w.vorrat * 0.6 / 5) * 5), preis: 0.7 } : { art: a, schwelle: Math.max(10, Math.ceil(w.vorrat / 5) * 5 + 5), preis: 1.5 };
    const schritt = (name: string, text: string, wert: Partial<Handelsregel>) => el('button', { class: 'taste rund', 'data-merk': `${w.ware}-${name}`, 'aria-label': name, title: name, onclick: () => setze({ ...r!, ...wert }) }, text);
    const gleich = JSON.stringify(r) === JSON.stringify(w.rat), tendenz = Math.abs(w.trend) < 0.005 ? '' : w.trend > 0 ? '▲' : '▼', guenstig = w.preis / w.ueblich;
    return el('tr', {},
      el('th', { scope: 'row' }, warenbild(w.ware, 26), w.name),
      el('td', {}, el('b', {}, preis(w.preis)), ` ${tendenz}`, el('small', { class: guenstig > 1.25 ? 'ja' : guenstig < 0.8 ? 'nein' : 'leise' }, guenstig > 1.25 ? 'teuer, gut zum Verkaufen' : guenstig < 0.8 ? 'billig, gut zum Kaufen' : 'normal')),
      el('td', {}, el('b', {}, String(Math.floor(w.vorrat)))),
      el('td', { class: w.fluss > 0.3 ? 'ja' : w.fluss < -0.3 ? 'nein' : '' }, mitZeichen(w.fluss), el('small', { class: 'leise' }, 'im Monat')),
      el('td', { class: 'regel' },
        el('div', { class: 'stufen' }, art('Behalten', null, () => null), art('Verkaufen', 'verkaufen', () => passend('verkaufen')), art('Kaufen', 'kaufen', () => passend('kaufen'))),
        r ? el('div', { class: 'einstellung' },
          el('span', {}, r.art === 'verkaufen' ? 'alles über' : 'auffüllen bis'), schritt('weniger', '−', { schwelle: Math.max(0, r.schwelle - 5) }), el('b', {}, String(r.schwelle)), schritt('mehr', '+', { schwelle: r.schwelle + 5 }),
          el('span', {}, r.art === 'verkaufen' ? 'ab Preis' : 'bis Preis'), schritt('niedrigerer Preis', '−', { preis: r.preis - 0.1 }), el('b', {}, preis(r.preis * w.ueblich)), schritt('höherer Preis', '+', { preis: r.preis + 0.1 })) : null,
        !gleich && (r || w.rat.art === 'kaufen' || w.vorrat > w.rat.schwelle || w.fluss > 0.3) ? el('button', { class: 'verweis', 'data-merk': `${w.ware}-rat`, onclick: () => setze(w.rat) }, `Berater: ${w.rat.art === 'verkaufen' ? `verkaufen, was über ${w.rat.schwelle} liegt` : `kaufen bis ${w.rat.schwelle}`}`) : null),
      el('td', {}, w.ausgefuhrt > 0.05 ? `${zahl1(w.ausgefuhrt)} verkauft` : w.eingefuhrt > 0.05 ? `${zahl1(w.eingefuhrt)} gekauft` : r ? el('span', { class: 'leise' }, this.warum(w, r)) : ''));
  }

  /** Warum die Regel im letzten Monat nichts bewegt hat */
  private warum(w: Handelszeile, r: Handelsregel): string {
    const grenze = r.preis * w.ueblich;
    if (r.art === 'verkaufen') return w.vorrat <= r.schwelle ? 'nichts übrig' : w.preis < grenze ? 'Preis zu niedrig' : 'beginnt im nächsten Monat';
    return w.vorrat >= r.schwelle ? 'Lager voll genug' : w.preis > grenze ? 'Preis zu hoch' : this.leitstand.lage.staat.geld < w.preis ? 'kein Geld' : 'Angebot zu teuer oder noch keins da';
  }
}
