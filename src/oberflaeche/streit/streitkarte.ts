import { fuelle } from '../../schnittstelle';
import { STREITBLATT, STREITKARTE as K, type Streitansicht } from '../../streitsicht';
import { h } from '../buero/baustein';

/** Sein Groll als Balken. Der Strich steht dort, wo er mobil macht, am rechten Ende steht der Krieg. */
export const grollbalken = ({ wert, grenze }: NonNullable<Streitansicht['groll']>): HTMLElement => h('span', { class: 'streitbalken', 'data-merk': 'groll' },
  h('span', { class: 'fz-balken', role: 'img', 'aria-label': `${fuelle(K.groll, { n: wert })}. ${fuelle(K.marke, { n: grenze })}` }, h('i', { class: 'die', style: `width:${wert}%` }), h('u', { style: `left:${grenze}%` })), h('small', { 'aria-hidden': 'true' }, K.krieg));

export interface Kartengriff { auf(): void; klappe(): void }
/** Die kleine Karte links oben, solange der Streit läuft. Ganz ist sie ein Knopf zum Zettel. `fest`: Gerade reicht der Platz nur für die kleine. `steht`: Auf die Antwort wartet auch die Uhr */
export function streitkarte(a: Streitansicht, klein: boolean, fest: boolean, steht: boolean, tu: Kartengriff): HTMLElement {
  return h('section', { class: `papier fz-karte streitkarte${klein ? ' klein' : ''}${fest ? ' fest' : ''}`, 'aria-label': K.titel, 'data-stufe': a.stufe },
    h('button', { class: 'streitauf', 'data-merk': 'auf', onclick: tu.auf },
      h('span', { class: 'streitkopf', 'data-merk': 'kopf' }, h('b', {}, K.name), h('span', {}, a.wort)),
      a.groll && grollbalken(a.groll),
      !klein && h('span', { 'data-merk': 'ist' }, a.ist), !klein && h('span', { class: 'fz-dran', 'data-merk': 'kommt' }, a.kommt),
      a.ruft ? h('span', { class: steht ? 'streitruf steht' : 'streitruf', 'data-merk': 'ruft' }, steht ? `${K.ruft} ${STREITBLATT.wartet}` : K.ruft) : !klein && a.kurse.length > 0 && h('small', { 'data-merk': 'kurs' }, `${fuelle(K.kurs, { kurs: a.kurs.name })} ›`)),
    !fest && h('button', { class: 'streitklappe', 'data-merk': 'klappe', 'aria-expanded': String(!klein), 'aria-label': klein ? K.gross : K.klein, title: klein ? K.gross : K.klein, onclick: tu.klappe }, '›'));
}
