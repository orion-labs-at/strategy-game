import { album, type Spruch } from '../kurioses';
import type { Leitstand } from '../leitstand';
import { h } from './baustein';
import { reisszwecke } from './zeichnung';

/** Das Album „Kuriositäten“: je Fund ein eingeklebter Ausschnitt, ein Stempel und was daran stimmt. Es liegt erst da, wenn etwas drin ist. */
export function albumblatt(l: Leitstand): HTMLElement | null {
  const a = album(l.kurioses.funde);
  return a && h('section', { class: 'bu-bogen bu-album', 'aria-label': 'Album Kuriositäten', 'data-merk': 'album' },
    // Die Überschrift ist mit der Tabulatortaste erreichbar. Von dort rollen die Pfeiltasten weiter.
    h('header', { tabindex: 0 }, h('h2', {}, 'Kuriositäten'), h('p', {}, 'Gilt für alle deine Partien in diesem Browser.')),
    h('div', { class: 'bu-albumseiten' }, ...a.seiten.map(s => h('article', { 'data-merk': s.name },
      h('h3', {}, s.titel),
      ...s.texte.map((t, i) => h('p', { class: 'bu-ausschnitt', 'data-merk': `t${i}` }, t)),
      h('p', { class: 'bu-kern' }, h('b', { class: `bu-echt${s.wahr ? '' : ' erfunden'}` }, s.wahr ? 'Wahr' : 'Erfunden'), ' ', s.kern)))),
    h('p', { class: 'bu-still' }, a.schluss));
}

/** Loser Zettel auf einem Blatt, etwa im Kassenbuch */
export const zettelchen = (s: Spruch | null): HTMLElement | null => s && h('p', { class: 'bu-zettelchen', 'data-merk': 'kurios' }, reisszwecke(), s.text, s.zusatz && h('small', {}, s.zusatz));
