import { fuelle } from '../../schnittstelle';
import { STREITBLATT as B, type Streitblattsicht, type Streitwahl } from '../../streitsicht';
import { h } from '../buero/baustein';
import { kopfbild } from '../feldzug/koepfe';

/** Halmstätt neben dem, was er dazu sagt */
export const seinWort = (satz: string): HTMLElement => h('div', { class: 'fz-wort', 'data-merk': 'er' }, kopfbild('halmstaett'), h('q', {}, satz));
/** Ein Knopf mit seiner Folge darunter. Geht es gerade nicht, steht der Grund dabei. `haken`: eine Zeile mit Häkchen */
export const antwort = (w: Streitwahl, tu: (w: Streitwahl) => void, { ziffer = 0, haken = '', an }: { ziffer?: number; haken?: string; an?: boolean } = {}): HTMLElement => h('button', { class: an ? 'an' : null, 'data-merk': w.id, 'aria-pressed': an === undefined ? null : String(an), 'aria-disabled': w.grund ? 'true' : null, onclick: () => { if (!w.grund) tu(w); } },
  ziffer > 0 && h('kbd', {}, String(ziffer)), h('strong', {}, w.name), h('span', {}, w.folge), haken && h('small', { 'data-merk': 'haken' }, `✓ ${haken}`), w.grund && h('small', { class: 'schlecht', 'data-merk': 'grund' }, w.grund));

export interface Blattgriff { waehle(w: Streitwahl): void; spaeter(): void }
/** Eines der drei Blätter vor dem Krieg, auf demselben Papier wie die Fragen im Krieg */
export function streitblatt(q: Streitblattsicht, steht: boolean, fehler: string, tu: Blattgriff): HTMLElement {
  return h('section', { class: 'papier fz-blatt streitblatt', role: 'dialog', 'aria-label': q.kopf, tabindex: -1, 'data-merk': q.id },
    h('small', { class: 'fz-lasche', 'data-merk': 'lasche' }, q.kopf, q.erfunden && h('span', {}, q.erfunden)),
    h('h2', {}, q.text), h('p', { 'data-merk': 'lage' }, q.lage), seinWort(q.er),
    h('div', { class: 'fz-antworten', 'data-merk': 'wahl' }, ...q.wahl.map((w, i) => antwort(w, tu.waehle, { ziffer: i + 1, haken: q.rat === i ? fuelle(B.raet, { g: q.ratVon }) : '' }))),
    q.meinung && h('p', { 'data-merk': 'meinung' }, q.meinung),
    fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, fehler),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'verweis', 'data-merk': 'spaeter', onclick: tu.spaeter }, B.spaeter), h('small', {}, steht ? q.steht : q.laeuft)));
}
