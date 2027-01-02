import type { Folge } from '../../schnittstelle';
import { h } from './baustein';
import { VORSCHAUTITEL, vorschau } from './folgen';

/** Folgen als Zeilen: Kostet, Bringt, Dafür, Dagegen, Außerdem und danach alles mit Bedingung. Leere Zeilen fehlen. */
export function folgenblock(folgen: readonly Folge[], gruppen: readonly string[], leer = 'Sonst ändert sich nichts.'): HTMLElement {
  const v = vorschau(folgen, gruppen), arten = (Object.keys(VORSCHAUTITEL) as (keyof typeof VORSCHAUTITEL)[]).filter(k => v[k].length);
  if (!arten.length && !v.wenn.length) return h('p', { class: 'bu-leer' }, leer);
  return h('dl', { class: 'bu-folgenblock' },
    ...arten.flatMap(k => [h('dt', { class: k }, VORSCHAUTITEL[k]), h('dd', { class: k }, ...v[k].map(f => h('span', { class: k === 'sonst' && f.gut ? 'ja' : '' }, f.text)))]),
    ...v.wenn.flatMap(({ wann, folge }) => [h('dt', {}, wann), h('dd', { class: folge.gut ? 'bringt' : 'kostet' }, h('span', {}, folge.text))]));
}
