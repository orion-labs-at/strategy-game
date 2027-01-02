import { ERFUNDEN, FRAGENTEXTE, KRIEGSWORTE, type Kriegsfrage } from '../../feldzugsicht';
import { fuelle } from '../../schnittstelle';
import { h, type Kind } from '../buero/baustein';
import { kopfbild, type Kopf } from './koepfe';

const W = KRIEGSWORTE.blatt;
export interface Blattgriff { waehle(i: number): void; schau(plan: string): void; ziel(id: string): void; spaeter(): void }
/** Mehr Ziele nimmt der Kriegsrat nicht an, und eines muss bleiben. */
export const ZIELE_HOECHSTENS = 3;

/** Zwei Generäle tragen vor. Zeigen oder Tab legt ihren Pfeil auf die Karte, der Klick gilt. */
function kriegsrat(q: Kriegsfrage, plan: string | null, ziele: readonly string[], tu: Blattgriff): Kind[] {
  return [
    h('p', {}, `${q.text} ${W.schau}`),
    h('div', { class: 'fz-plaene', 'data-merk': 'wahl' }, ...q.wahl.map((w, i) => h('button', { class: `fz-plan${plan === w.plan ? ' an' : ''}`, 'data-merk': w.id, onpointerenter: () => tu.schau(w.plan!), onfocus: () => tu.schau(w.plan!), onclick: () => tu.waehle(i) },
      kopfbild(w.wer!.id as Kopf, plan === w.plan ? 'froh' : 'ruhig'), h('span', { class: 'fz-planwer' }, h('strong', {}, w.name), h('small', {}, w.wer!.name)), h('q', {}, w.satz), h('span', { class: 'fz-planfolge' }, w.folge), h('span', { class: 'fz-plannimm' }, h('kbd', {}, String(i + 1)), W.nimm)))),
    q.einmal && h('p', { class: 'fz-einmal', 'data-merk': 'einmal' }, q.einmal),
    h('fieldset', { class: 'fz-kriegsziele', 'data-merk': 'ziele' }, h('legend', {}, W.ziele), h('div', { class: 'reihe' }, ...q.ziele!.map(z => { const an = ziele.includes(z.id), fest = an ? ziele.length <= 1 : ziele.length >= ZIELE_HOECHSTENS; return h('button', { class: 'fz-haken', 'data-merk': z.id, role: 'checkbox', 'aria-checked': String(an), 'aria-disabled': String(fest), title: z.name, onclick: () => { if (!fest) tu.ziel(z.id); } }, h('i', { 'aria-hidden': 'true' }, an ? '✓' : ''), z.kurz ?? z.name); })), h('small', {}, FRAGENTEXTE.kriegsrat.ziele)),
  ];
}
/** Alle Fragen des Kriegs auf demselben Blatt rechts. Die Karte bleibt links frei. */
export function kriegsblatt(q: Kriegsfrage, plan: string | null, ziele: readonly string[], haelt: boolean, fehler: string, tu: Blattgriff): HTMLElement {
  return h('section', { class: `papier fz-blatt ${q.id}`, role: 'dialog', 'aria-label': q.kopf, tabindex: -1, 'data-merk': q.id },
    h('small', { class: 'fz-lasche', 'data-merk': 'lasche' }, q.kopf),
    ...q.id === 'kriegsrat' ? kriegsrat(q, plan, ziele, tu) : [h('h2', {}, q.text), h('div', { class: 'fz-antworten', 'data-merk': 'wahl' }, ...q.wahl.map((w, i) => h('button', { 'data-merk': w.id, onclick: () => tu.waehle(i) }, h('kbd', {}, String(i + 1)), h('strong', {}, w.name), h('span', {}, w.folge), q.rat === i && h('small', {}, `✓ ${fuelle(W.raet, { g: q.ratVon })}`))))],
    fehler && h('p', { class: 'fz-nein', role: 'alert', 'data-merk': 'nein' }, fehler),
    h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'verweis', 'data-merk': 'spaeter', onclick: tu.spaeter }, W.spaeter), h('small', {}, q.id === 'kriegsrat' ? ERFUNDEN : haelt ? W.steht : W.laeuft)));
}
