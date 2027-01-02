import { KRIEGSWORTE, type Tischsicht } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { bild, h } from '../buero/baustein';
import { kopfbild } from './koepfe';
import { dieZeichen, wirZeichen } from './kriegsleiste';

const W = KRIEGSWORTE.tisch;
const FUSS = '<path d="M146 20h8v84h-8Z" fill="#b7913b"/><path d="M116 104h68l8 12h-84Z" fill="#8a6a22"/><circle cx="150" cy="20" r="8" fill="#d9b457" stroke="#8a6a22" stroke-width="2"/>';
const schale = (x: number, y: number, inhalt: string): string => `<g transform="translate(${x} ${y})"><path d="M0 0-30 44M0 0l30 44" stroke="#8a6a22" stroke-width="2"/>${inhalt}<path d="M-38 44h76c-4 15-19 19-38 19s-34-4-38-19Z" fill="#d9b457" stroke="#8a6a22" stroke-width="2"/></g>`;
/** Links er, rechts du. In elf festen Stellungen, damit nichts zittert. */
function waage(neigung: number): SVGElement {
  const n = Math.round(Math.max(-1, Math.min(1, neigung)) * 5), d = n * 3.4, wort = n > 0 ? 'Sie neigt sich zu dir.' : n < 0 ? 'Sie neigt sich zu ihm.' : 'Sie steht gleich.';
  const b = bild(`fz-waage${n}`, '0 0 300 118', `${FUSS}<path d="M56 ${20 - d}L244 ${20 + d}" stroke="#8a6a22" stroke-width="8" stroke-linecap="round"/><path d="M56 ${20 - d}L244 ${20 + d}" stroke="#d9b457" stroke-width="5" stroke-linecap="round"/>${schale(56, 20 - d, '<path d="m0 20 14 14L0 48-14 34Z" fill="#dc7f26" stroke="#2b2a24"/>')}${schale(244, 20 + d, '<path d="M-11 22h22v22h-22Z" fill="#3d78ad" stroke="#2b2a24"/>')}`, 'fz-waage');
  b.removeAttribute('aria-hidden'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', `Waage. ${wort}`);
  return b;
}
export interface Tischgriff { unterschreibe(): void; steheAuf(): void; spaeter(): void; streiche(ziel: string): void }

/** Die Verhandlung als ein Blatt: sein Gesicht, sein Satz, die Waage, deine Ziele. Unterschreiben musst immer du. Mit `text` hat er gefragt, dann ist Aufstehen ein Nein. */
export function tischblatt(t: Tischsicht, general: string, text: string, fehler: string, tu: Tischgriff): HTMLElement {
  const a = t.angebot, seins = a?.was === 'niederlage';
  return h('section', { class: 'papier fz-blatt fz-tisch', role: 'dialog', 'aria-label': W.kopf, tabindex: -1, 'data-merk': 'tisch' },
    h('small', { class: 'fz-lasche', 'data-merk': 'lasche' }, W.kopf),
    h('div', { class: 'fz-gegenueber', 'data-merk': 'er' }, kopfbild('halmstaett', !a ? 'schlecht' : seins ? 'froh' : 'ruhig'), h('q', {}, t.erSagt)),
    text && h('p', { 'data-merk': 'text' }, text),
    h('div', { class: 'fz-wiegt', 'data-merk': 'waage' }, h('span', {}, dieZeichen(), W.er), waage(t.waage), h('span', {}, wirZeichen(), W.du), h('b', {}, t.unterWaage)),
    seins ? h('div', { 'data-merk': 'seine' }, h('h3', {}, W.seine), h('ul', { class: 'fz-verlangt' }, ...a!.ziele.map(z => h('li', { class: 'schlecht' }, h('i', { 'aria-hidden': 'true' }, '✕'), z))))
      : h('div', { 'data-merk': 'deine' }, h('h3', {}, W.deine), h('ul', { class: 'fz-verlangt' }, ...t.deine.map(z => h('li', { class: z.geht ? 'gut' : '' }, h('i', { 'aria-hidden': 'true' }, z.geht ? '✓' : '○'), z.name, h('small', {}, z.wort), z.streichbar && h('button', { class: 'verweis', 'data-merk': `streichen ${z.id}`, title: W.streichtitel, onclick: () => tu.streiche(z.id) }, W.streichen))))),
    t.gruende.length > 0 && h('p', { class: 'fz-gruende', 'data-merk': 'gruende' }, ...t.gruende.slice(0, 3).map(g => h('span', { class: g.wert > 0 ? 'gut' : 'schlecht' }, `${g.wert > 0 ? '+' : '−'} ${g.text}`))),
    a && h('p', { 'data-merk': 'danach' }, h('b', {}, `${KRIEGSWORTE.bilanz.danach}: `), a.danach.join(' ')),
    fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, fehler),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'taste haupt', 'data-merk': 'unterschreiben', disabled: !a, onclick: tu.unterschreibe }, W.unterschreiben), !(text && t.kostet === null) && h('button', { class: 'taste', 'data-merk': 'aufstehen', onclick: tu.steheAuf }, text ? W.kaempfen : W.aufstehen, text ? !!t.kostet && h('small', {}, fuelle(W.kostet, { n: t.kostet })) : h('kbd', {}, 'Esc')), text && h('button', { class: 'verweis', 'data-merk': 'spaeter', onclick: tu.spaeter }, W.spaeter), h('small', {}, text && t.kostet === null ? W.schluss : a ? fuelle(a.rat ? W.raet : W.raetAb, { g: general }) : W.nichts)));
}
