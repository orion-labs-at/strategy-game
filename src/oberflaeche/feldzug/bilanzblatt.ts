import { KRIEGSWORTE, type Bilanzsicht } from '../../feldzugsicht';
import { ganz, h } from '../buero/baustein';
import { kopfbild, type Kopf } from './koepfe';

const W = KRIEGSWORTE.bilanz;
const saetze = (l: readonly string[]): string => l.map(x => x.endsWith('.') ? x : `${x}.`).join(' ');
export interface Bilanzgriff { heim(): void; rueckblick(): void }
/** Kein Siegesfenster: zuerst drei gleich große Zahlen. `monat`: So weit ist der Rückblick auf der Karte, sonst null */
export function bilanzblatt(b: Bilanzsicht, monat: number | null, tu: Bilanzgriff): HTMLElement {
  const zahl = (n: number, text: string): HTMLElement => h('div', {}, h('b', {}, ganz(n)), h('small', {}, text)), satz = (name: string, wert: string): HTMLElement[] => wert ? [h('dt', {}, name), h('dd', {}, wert)] : [];
  return h('section', { class: 'papier fz-blatt fz-bilanz', role: 'dialog', 'aria-label': b.titel, tabindex: -1, 'data-merk': 'bilanz' },
    h('h2', {}, b.titel), !b.ohneSchuss && h('div', { class: 'fz-opfer' }, zahl(b.gefallen, W.gefallen), zahl(b.seine, W.seine), zahl(b.zivil, W.zivil)), h('p', {}, b.satz),
    (!b.ohneSchuss || !!b.danach.length) && h('dl', {}, ...b.ohneSchuss ? [] : [...satz(W.dauer, b.monate === 1 ? '1 Monat' : `${b.monate} Monate`), ...satz(W.kosten, `${ganz(b.kosten)} Geld`), ...satz(W.vertrag, saetze(b.vertrag)), ...satz(W.gruende, saetze(b.gruende))], ...satz(W.danach, b.danach.join(' '))),
    b.general.satz && h('div', { class: 'fz-wort' }, kopfbild(b.general.id as Kopf, 'schlecht'), h('q', {}, b.general.satz)),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'taste haupt', 'data-merk': 'heim', onclick: tu.heim }, W.heim), b.verlauf.length > 1 && h('button', { class: 'taste', 'data-merk': 'rueckblick', onclick: tu.rueckblick }, monat === null ? W.rueckblick : W.stopp), monat !== null && h('small', { role: 'status' }, `${Math.min(monat + 1, b.verlauf.length)}. Monat`)));
}
