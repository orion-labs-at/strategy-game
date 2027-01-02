import { KRIEGSWORTE, type Kriegsleiste, type Willensicht } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { ganz, h } from '../buero/baustein';

const W = KRIEGSWORTE.leiste;
/** Blaues Quadrat und orange Raute, dieselben Zeichen wie auf der Karte. Farbe allein sagt es nie. */
export const wirZeichen = (): HTMLElement => h('i', { class: 'fz-z wir', role: 'img', 'aria-label': 'Deins' });
export const dieZeichen = (): HTMLElement => h('i', { class: 'fz-z die', role: 'img', 'aria-label': 'Seins' });

/** Rille mit Marken bei 50 und 25. Seine ist schraffiert, denn genau kennt sie niemand. */
function mut(name: string, w: Willensicht, geschaetzt = false): HTMLElement {
  const zahl = geschaetzt ? `${W.wohl} ${w.wert}` : String(w.wert), titel = [`${name}: ${zahl} von 100. ${w.wort}`, ...w.gruende.map(g => `${g.text} ${g.wert > 0 ? '+' : '−'}${Math.abs(g.wert)}`)].join('\n');
  return h('div', { class: `fz-mut${w.wert <= 25 ? ' knapp' : ''}`, 'data-merk': geschaetzt ? 'seiner' : 'deiner', role: 'img', 'aria-label': titel, title: titel },
    h('span', {}, geschaetzt ? dieZeichen() : wirZeichen(), h('span', { class: 'name' }, name), ' ', h('b', {}, zahl), h('em', {}, { '-1': ' ▼', 0: '', 1: ' ▲' }[w.richtung])),
    h('span', { class: `rille${geschaetzt ? ' ungefaehr' : ''}` }, h('i', { style: `width:${Math.max(0, Math.min(100, w.wert))}%` }), h('u', { style: 'left:50%' }), h('u', { style: 'left:25%' })));
}
export interface Leistengriff { tisch(): void; waren(): void }
/** Zweite Zeile des Kopfs im Krieg. `daheim`: Die Vorräte sind zurück, hier bleibt nur der Weg zum Krieg. `ruft`: Dort wartet etwas */
export function kriegsleiste(l: Kriegsleiste, daheim: boolean, ruft: boolean, amTisch: boolean, tu: Leistengriff): HTMLElement {
  if (daheim) return h('section', { class: 'fz-leiste daheim', 'aria-label': W.name }, h('button', { class: 'taste haupt', 'data-merk': 'waren', 'aria-label': W.zurueck.join(''), onclick: tu.waren }, h('span', { class: 'lang' }, W.zurueck[0]), W.zurueck[1], ruft && h('b', {}, ' !')));
  const da = l.ziele.filter(z => !z.offen).length;
  return h('section', { class: 'fz-leiste', 'aria-label': W.name },
    h('div', { class: 'fz-titel', 'data-merk': 'titel' }, h('b', {}, W.krieg), h('small', {}, fuelle(W.monat, { n: l.monat }))),
    h('ul', { class: 'fz-ziele', 'data-merk': 'ziele', 'aria-label': W.ziele, title: l.ziele.map(z => `${z.offen ? '○' : '✓'} ${z.name}`).join('\n') }, h('li', { class: 'kurz', 'aria-hidden': 'true' }, `${W.ziele} ${da}/${l.ziele.length}`), ...l.ziele.map(z => h('li', { class: z.offen ? '' : 'da' }, h('i', { role: 'img', 'aria-label': z.offen ? 'offen' : 'erreicht' }, z.offen ? '○' : '✓'), z.kurz ?? z.name))),
    mut(W.deinWille, l.wir), mut(W.seinWille, l.die, true),
    h('div', { class: 'fz-tote', 'data-merk': 'tote' }, h('span', {}, h('b', {}, ganz(l.gefallen)), h('small', {}, W.gefallen)), h('span', {}, h('b', {}, ganz(l.zivil)), h('small', {}, W.zivil))),
    h('button', { class: `taste fz-tischknopf${l.tischRuft ? ' ruft' : ''}`, 'data-merk': 'tisch', 'aria-expanded': String(amTisch), title: `${l.tischRuft ? W.ruft : W.tisch} (N)`, onclick: tu.tisch }, l.tischRuft ? W.ruft : W.tisch, h('kbd', {}, 'N')),
    h('button', { class: 'taste', 'data-merk': 'waren', title: W.warenTitel, onclick: tu.waren }, W.waren));
}
