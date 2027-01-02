import { dauerwort, KRIEGSWORTE, type Angriffsvorschau, type Haltevorschau, type Kampfstand, type Ortsansicht } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { h } from '../buero/baustein';
import { selbstknopf } from './gefechtsblatt';
import { urteilszeichen } from './generalskarte';
import { dieZeichen, wirZeichen } from './kriegsleiste';

const W = KRIEGSWORTE.zettel;
export interface Zettelstand {
  ort: Ortsansicht; /** Nur beim Gegner */ vorschau: Angriffsvorschau | null; /** Nur bei eigenen Orten an der Linie */ halt: Haltevorschau | null;
  /** Hier gilt gerade sein Auftrag */ dran: boolean;
  /** Eigene Verbände, die hier stehen */ hier: number;
  /** „Ich selbst“: Das sind die Leute, die jetzt gehorchen. `da`: Sie stehen hier. Ohne Auswahl leer */ wahl: number; da: boolean;
  /** Hier stehen Leute, die du selbst führst */ waehlbar: boolean;
  fehler: string;
}
export interface Zettelgriff { nimm(): void; loesche(): void; abbrechen(): void; dazu(): void; spaeher(): void; angreifen(): void; hierher(): void; halt(): void; waehle(): void; weiter(): void; selbst(): void; zu(): void }
export const verbaende = (n: number): string => n === 1 ? '1 Verband' : `${n} Verbände`;
/** Was Enter tut. Es ist immer der große Knopf. */
export function haupttat(z: Zettelstand, tu: Zettelgriff): { text: string; tu(): void } | null {
  if (z.ort.wer === 'die') return !z.vorschau || z.vorschau.geht ? null : z.wahl ? { text: W.angreifen, tu: tu.angreifen } : z.dran ? null : { text: fuelle(W.nimm, { o: z.ort.name }), tu: tu.nimm };
  return z.wahl ? z.da ? null : { text: W.hierher, tu: tu.hierher } : z.waehlbar ? { text: W.waehlen, tu: tu.waehle } : z.halt && !z.dran ? { text: fuelle(W.halte, { o: z.ort.name }), tu: tu.nimm } : null;
}

const balken = (o: Ortsansicht, k: Kampfstand | null | undefined): HTMLElement[] => !o.umkaempft ? [] : [
  h('span', { class: 'fz-balken', 'data-merk': 'kampf', role: 'img', 'aria-label': `Fortschritt ${o.fortschritt} von 100` }, h('i', { class: o.greiftAn === 'wir' ? 'wir' : 'die', style: `width:${o.fortschritt}%` })),
  ...k ? [h('p', { class: `fz-stand ${k.wie}`, 'data-merk': 'stand' }, h('i', { 'aria-hidden': 'true' }, { voran: '▶', steht: '=', kippt: '!' }[k.wie]), k.satz)] : []];
/** Der Zettel am angeklickten Ort: ein Urteil, höchstens drei Gründe, ein Rat, ein großer Knopf. */
export function ortszettel(z: Zettelstand, tu: Zettelgriff): HTMLElement {
  const { ort: o, vorschau: v, halt } = z, seins = o.wer === 'die', tat = haupttat(z, tu), unser = o.umkaempft && o.greiftAn === 'wir';
  return h('section', { class: `papier fz-zettel${seins ? ' seins' : ''}`, role: 'dialog', 'aria-label': `${o.name}, ${seins ? W.seins : W.deins}`, tabindex: -1 },
    h('header', { 'data-merk': 'kopf' }, seins ? dieZeichen() : wirZeichen(), h('h2', {}, o.name), h('button', { class: 'zu', 'aria-label': 'Schließen', title: 'Schließen (Esc)', onclick: tu.zu }, '×')),
    ...seins && v ? v.geht ? [h('p', { 'data-merk': 'geht' }, v.geht)] : [
      h('p', { class: 'fz-aussicht', 'data-merk': 'urteil' }, urteilszeichen(v.urteil), !v.kampf && h('small', {}, v.dauer === null ? W.nie : fuelle(W.dauer, { n: dauerwort(v.sammeln + v.dauer * 30) }))), ...balken(o, v.kampf),
      v.faktoren.length > 0 && h('ul', { class: 'fz-faktoren', 'data-merk': 'faktoren' }, ...v.faktoren.map(f => h('li', { class: f.hilft === 'wir' ? 'gut' : 'schlecht' }, h('i', { role: 'img', 'aria-label': f.hilft === 'wir' ? 'hilft dir' : 'hilft ihm' }, f.hilft === 'wir' ? '+' : '−'), h('span', {}, f.text), h('b', {}, f.mal)))),
      v.rat && h('p', { class: 'fz-rat', 'data-merk': 'rat' }, v.rat),
      v.selbst && selbstknopf(v.selbst, tu.selbst), v.einmal && h('p', { class: 'fz-einmal', 'data-merk': 'einmal' }, v.einmal),
    ] : [
      h('p', { 'data-merk': 'hier' }, z.wahl && z.da ? fuelle(W.gewaehlt, { n: verbaende(z.wahl) }) : z.hier ? fuelle(W.hier, { n: verbaende(z.hier) }) : W.leer), o.greiftAn === 'die' && h('p', { class: 'schlecht', 'data-merk': 'not' }, W.angegriffen), ...balken(o, halt?.kampf),
      halt && !z.wahl && !z.waehlbar && h('p', { class: 'fz-aussicht', 'data-merk': 'urteil' }, urteilszeichen(halt.urteil), h('small', {}, `${fuelle(W.mit, { n: halt.leute === 1 ? '1 Verband' : `${halt.leute} Verbänden` })}${halt.kommen > 0 ? `, ${fuelle(W.kommen, { n: String(halt.kommen) })}` : ''}.`))],
    z.fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, z.fehler),
    z.dran && !z.wahl && h('p', { class: 'fz-dran', 'data-merk': 'dran' }, h('i', { class: 'fz-fahne', 'aria-hidden': 'true' }), seins ? W.dran : W.haelt),
    h('footer', { 'data-merk': 'fuss' }, tat && h('button', { class: 'taste haupt fz-nimm', 'data-merk': 'nimm', onclick: tat.tu }, tat.text, h('kbd', { title: 'Enter' }, '⏎')),
      z.wahl > 0 && z.da && h('button', { class: 'taste', 'data-merk': 'halt', onclick: tu.halt }, W.halt),
      v?.dazu && h('button', { class: 'taste', 'data-merk': 'dazu', onclick: tu.dazu }, fuelle(W.dazu, { o: v.dazu.ort })),
      unser ? h('button', { class: 'taste', 'data-merk': 'abbrechen', onclick: tu.abbrechen }, W.abbrechen) : z.dran && !z.wahl && h('button', { class: 'taste', 'data-merk': 'loeschen', onclick: tu.loesche }, W.zurueck),
      seins && v?.spaeher && (v.spaeher.genau ? h('small', { 'data-merk': 'genau' }, W.genau) : h('button', { class: 'taste', 'data-merk': 'spaeher', disabled: !v.spaeher.reicht, onclick: tu.spaeher }, W.spaeher, h('small', {}, ` ${fuelle(W.kostet, { n: v.spaeher.geld })}`))),
      !tat && !z.dran && !z.wahl && !unser && h('button', { class: 'taste', 'data-merk': 'weiter', onclick: tu.weiter }, W.weiter, h('kbd', {}, 'O'))));
}
