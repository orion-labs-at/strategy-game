import { MAHNMAL, type Streitsicht } from '../../streitsicht';
import { ganz, h } from '../buero/baustein';

/** Der Stein am Fluss, an derselben Stelle wie die Auskunft über ein Haus. Kein Bild, kein Ton, drei gleich große Zahlen. */
export const steinblatt = ({ titel, inschrift, seit, zahlen, text }: NonNullable<ReturnType<Streitsicht['stein']>>, zu: () => void): HTMLElement => h('section', { class: 'auskunft papier steinblatt', role: 'dialog', 'aria-label': titel, tabindex: -1, 'data-merk': 'stein' },
  h('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', 'data-merk': 'zu', onclick: zu }, '×'),
  h('h2', {}, titel), h('p', { class: 'inschrift' }, inschrift),
  h('ul', {}, ...zahlen.map(z => h('li', {}, h('b', {}, ganz(z.n)), h('span', {}, z.text)))),
  h('p', { class: 'leise' }, seit), h('p', {}, text),
  h('button', { class: 'taste', 'data-merk': 'weiter', onclick: zu }, MAHNMAL.zu));
