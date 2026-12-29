import type { Leitstand } from '../leitstand';
import { h } from './baustein';

/** Eine Zeile unter „Vermischtes“. Am Schlüssel erkennt das Blatt sie beim Neuzeichnen wieder. */
export interface Kurzmeldung { schluessel: string; text: string; /** Klein darunter */ zusatz?: string }

/** Wer etwas zu melden hat, trägt hier eine Quelle ein. Gezeigt wird in dieser Reihenfolge, die Eier liefern höchstens zwei Zeilen zugleich. */
const QUELLEN: readonly ((l: Leitstand) => readonly Kurzmeldung[])[] = [
  l => l.kurioses.ausschnitte(),
];

/** Ausschnitte unter den Titelseiten. Gibt es nichts zu melden, fehlt der Abschnitt ganz. */
export function vermischtes(l: Leitstand): HTMLElement | null {
  const zeilen = QUELLEN.flatMap(q => q(l));
  if (!zeilen.length) return null;
  return h('section', { class: 'bu-vermischtes', 'aria-label': 'Vermischtes', 'data-merk': 'vermischtes' }, h('h2', {}, 'Vermischtes'),
    h('ul', {}, ...zeilen.map(z => h('li', { class: 'bu-ausschnitt', 'data-merk': z.schluessel }, z.text, z.zusatz && h('small', {}, z.zusatz)))));
}
