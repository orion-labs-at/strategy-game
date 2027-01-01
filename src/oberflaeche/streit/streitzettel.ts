import { fuelle } from '../../schnittstelle';
import { STREITKARTE as K, type Streitansicht, type Streitwahl } from '../../streitsicht';
import { h, mitZeichen } from '../buero/baustein';
import { antwort, seinWort } from './streitblatt';
import { grollbalken } from './streitkarte';

export interface Zettelgriff { waehle(w: Streitwahl): void; blatt(): void; zeige(): void; zu(): void }
/** Alles zum Streit auf einem Zettel: wie er dazu steht, was ihn reizt, wie stark ihr seid, was kommt. Ein Klick wechselt den Kurs. */
export function streitzettel(a: Streitansicht, fehler: string, tu: Zettelgriff): HTMLElement {
  const wahl = a.ruft ? [h('button', { 'data-merk': 'blatt', onclick: tu.blatt }, h('strong', {}, K.ruft))] : [...a.kurse.map(w => antwort(w, tu.waehle, { an: w.an, haken: w.an ? K.gilt : '' })), ...a.taten.map(w => antwort(w, tu.waehle))];
  return h('section', { class: 'papier fz-zettel streitzettel', role: 'dialog', 'aria-label': K.titel, tabindex: -1, 'data-merk': 'streit' },
    h('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', 'data-merk': 'zu', onclick: tu.zu }, '×'),
    h('header', {}, h('h2', {}, K.titel)),
    seinWort(a.er),
    a.groll && h('div', { class: 'streitgroll', 'data-merk': 'groll' }, h('b', {}, fuelle(K.groll, { n: a.groll.wert })), grollbalken(a.groll), h('small', {}, fuelle(K.marke, { n: a.groll.grenze }))),
    a.gruende.length > 0 && h('ul', { class: 'fz-faktoren', 'data-merk': 'gruende' }, ...a.gruende.map(g => h('li', {}, h('i', { class: g.wert > 0 ? 'schlecht' : 'gut', 'aria-hidden': 'true' }, g.wert > 0 ? '▲' : '▼'), h('span', {}, g.text), h('b', {}, mitZeichen(g.wert))))),
    h('p', { 'data-merk': 'staerke' }, a.uebermacht ? `${a.staerke} ${a.uebermacht}` : a.staerke),
    h('p', { class: 'fz-dran', 'data-merk': 'kommt' }, a.kommt),
    wahl.length > 0 && h('div', { class: 'fz-antworten', 'data-merk': 'wahl' }, ...wahl),
    fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, fehler),
    h('footer', { 'data-merk': 'fuss' }, a.fuss && h('small', {}, a.fuss), h('button', { class: 'verweis', 'data-merk': 'zeigen', onclick: tu.zeige }, K.zeigen)));
}
