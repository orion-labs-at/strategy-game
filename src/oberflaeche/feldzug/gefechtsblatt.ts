import { GEFECHTSWORTE, type Gefechtsfolge, type Gelegenheit } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { ganz, h, type Kind } from '../buero/baustein';
import { artbild } from '../gefecht/zeichen';

const V = GEFECHTSWORTE.davor, N = GEFECHTSWORTE.danach;
const zeile = (stichwort: string, ...satz: Kind[]): HTMLElement[] => [h('dt', {}, stichwort), h('dd', {}, ...satz)];
/** Einmal je Krieg: Hier kannst du selbst kämpfen. Steht am Ort und auf der Karte des Generals */
export const selbstknopf = (g: Gelegenheit, tu: () => void): HTMLElement => h('button', { class: 'taste fz-selbst', 'data-merk': 'selbst', onclick: tu }, h('b', {}, fuelle(GEFECHTSWORTE.hier, { o: g.name }), h('kbd', { title: 'Taste F' }, 'F')), h('small', {}, fuelle(GEFECHTSWORTE.kurz, { n: g.minuten })));

export interface Davorgriff { weiter(): void; doch(): void }
/** Vor dem Gefecht: worum es geht, wie lange es dauert, was auf dem Spiel steht und wer es sonst macht. Noch ist nichts entschieden. */
export function davorblatt(g: Gelegenheit, fehler: string, tu: Davorgriff): HTMLElement {
  const [jetzt, dann] = g.fortschritt;
  return h('section', { class: 'papier fz-blatt fz-gefecht', role: 'dialog', 'aria-label': V.kopf, tabindex: -1, 'data-merk': 'davor' },
    h('small', { class: 'fz-lasche', 'data-merk': 'lasche' }, V.kopf), h('h2', {}, fuelle(V.titel, { o: g.name })), h('p', {}, g.satz),
    h('ul', { class: 'fz-trupp', 'aria-label': V.deine }, ...g.leute.map(v => h('li', {}, artbild(v.art), h('b', {}, v.name), h('span', { class: v.matt ? 'matt' : '' }, v.matt ? `▼ ${v.staerke}` : String(v.staerke))))), g.leute.some(v => v.matt) && h('small', {}, V.schwach),
    h('dl', {}, ...zeile(V.worum, g.worum), ...zeile(V.dauer, fuelle(V.minuten, { n: g.minuten })), ...zeile(V.sieg, dann >= 100 ? V.faellt : fuelle(V.voran, { a: jetzt, b: dann })), ...zeile(V.niederlage, V.bricht), ...zeile(V.immer, V.fehlt)),
    h('p', { class: 'fz-sonst' }, fuelle(V.sonst, { g: g.general })),
    fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, fehler),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'taste haupt', 'data-merk': 'weiter', onclick: tu.weiter }, V.weiter, h('kbd', { title: 'Enter' }, '⏎')), h('button', { class: 'taste', 'data-merk': 'doch', onclick: tu.doch }, GEFECHTSWORTE.doch), h('small', {}, V.steht)));
}

/** Nach dem Gefecht, wieder auf der Karte: was sich im Feldzug geändert hat. Kein Siegesfenster, Verluste stehen als Zahl da. */
export function danachblatt(f: Gefechtsfolge, weiter: () => void): HTMLElement {
  const worte = { o: f.name, g: f.general }, titel = fuelle(f.abgebrochen ? N.abgebrochen : f.faellt ? N.faellt : f.gewonnen ? N.voran : N.bricht, worte);
  return h('section', { class: 'papier fz-blatt fz-gefecht danach', role: 'dialog', 'aria-label': titel, tabindex: -1, 'data-merk': 'danach' },
    h('small', { class: 'fz-lasche', 'data-merk': 'lasche' }, N.kopf), h('h2', {}, titel), f.abgebrochen && h('p', {}, N.zaehlt),
    h('div', { class: 'fz-weg' }, h('small', {}, fuelle(N.stand, worte)), h('b', {}, fuelle(f.gewonnen ? N.vonBis : N.vonWeg, { a: f.von, b: f.bis })),
      h('span', { class: 'fz-balken', role: 'img', 'aria-label': fuelle(f.gewonnen ? N.vonBis : N.vonWeg, { a: f.von, b: f.bis }) }, h('i', { class: 'wir', style: `width:${f.gewonnen ? f.von : 0}%` }), h('i', { class: f.gewonnen ? 'neu' : 'verloren', style: `left:${f.gewonnen ? f.von : 0}%;width:${f.gewonnen ? f.bis - f.von : f.von}%` }))),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, N.verband), h('th', { scope: 'col' }, N.vorher), h('th', { scope: 'col' }, N.jetzt))),
      h('tbody', {}, ...f.leute.map(v => h('tr', {}, h('th', { scope: 'row' }, artbild(v.art), v.name), h('td', {}, String(v.vorher)), h('td', { class: v.staerke < v.vorher ? 'weniger' : '' }, v.staerke ? String(v.staerke) : N.weg))))), f.leute.some(v => v.staerke < v.vorher) && h('small', {}, fuelle(N.verteilt, worte)),
    h('dl', {}, ...f.gefallen > 0 ? zeile(N.gefallen, fuelle(N.etwa, { n: ganz(f.gefallen) })) : [], ...f.wille < 0 ? zeile(N.wille, `−${String(-f.wille).replace('.', ',')}`) : []),
    h('p', { class: 'fz-sonst' }, fuelle(f.faellt ? N.rueckt : f.gewonnen ? N.weiter : N.ruht, worte)),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'taste haupt', 'data-merk': 'weiter', onclick: weiter }, N.knopf, h('kbd', { title: 'Enter' }, '⏎'))));
}
