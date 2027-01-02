import './armeeblatt.css';
import { ARMEEBLATT as T, fuelle, zitat, type Armeefrage, type Entscheidung } from '../schnittstelle';
import { h, mitZeichen } from './buero/baustein';
import { folgenblock } from './buero/folgenblock';
import { passbild } from './buero/zeichnung';
import { lampe } from './zeichen';

export interface Blattlage {
  datum: string; gruppen: readonly string[];
  /** Die angekreuzte Antwort, -1 = noch keine, und die gestempelte */
  gewaehlt: number; gestempelt: number | null;
  /** Klassen der Akte, etwa solange sie noch keinen Klick annimmt */
  klasse: string;
  fehler: string; frist: string; hinweis: string;
}
export interface Blattgriffe { merke(i: number): void; /** false: Es ist noch nichts gewählt. */ nimm(): boolean; weg(): void }
type Stimme = Armeefrage['stimmen'][number];

/**
 * Die Frage nach der eigenen Armee liegt nicht als Akte da, sondern als Doppelblatt über allem: links das Schreiben, vier Stimmen und die Westmächte, rechts die Antworten.
 * Beide Seiten bekommen gleich viel Platz, und niemand rät. Gerollt wird nur die Mitte, der Knopf unten bleibt stehen.
 */
export function armeeblatt(e: Entscheidung, f: Armeefrage, l: Blattlage, tu: Blattgriffe): HTMLElement {
  const fertig = l.gestempelt !== null, frei = e.wahlen.flatMap((w, i) => w.grund ? [] : [i]), hier = l.gewaehlt >= 0 ? l.gewaehlt : frei[0] ?? 0, a = e.absender;
  const pfeil = (k: KeyboardEvent, i: number): void => {
    const um = k.key === 'ArrowRight' || k.key === 'ArrowDown' ? 1 : k.key === 'ArrowLeft' || k.key === 'ArrowUp' ? -1 : 0;
    if (!um || !frei.length) return;
    // Die Pfeile gehören jetzt der Antwort, nicht der Kamera dahinter.
    k.preventDefault();
    k.stopPropagation();
    const ziel = frei[(Math.max(0, frei.indexOf(i)) + um + frei.length) % frei.length], gruppe = (k.currentTarget as HTMLElement).parentElement!;
    tu.merke(ziel);
    gruppe.querySelector<HTMLElement>(`[data-merk="w${ziel}"]`)?.focus();
  };
  return h('section', { class: `akte armeeblatt${l.klasse}`, role: 'dialog', 'aria-label': e.titel, tabindex: -1 },
    h('div', { class: 'ar-bogen', 'data-merk': e.schluessel },
      h('div', { class: 'akte-mitte ar-mitte', 'data-merk': 'mitte' },
        h('div', { class: 'ar-seite' },
          h('p', { class: 'ar-kopf' }, h('span', {}, a ? `${a.name}, ${a.amt}` : l.datum), a && h('span', {}, `${a.ort}, ${l.datum}`)),
          h('h2', {}, e.titel), h('p', { class: 'ar-unten' }, T.unten), h('p', { class: 'ar-brief' }, e.text),
          h('div', { class: 'ar-stimmen' }, ...[true, false].map(ja => h('section', {}, h('h3', {}, ja ? T.dafuer : T.dagegen), ...f.stimmen.filter(s => s.dafuer === ja).map(stimme)))),
          westmaechte(f)),
        h('div', { class: 'ar-seite' },
          h('p', { class: 'ar-kopf' }, h('span', {}, T.antwort), h('span', {}, l.frist)),
          l.fehler && h('p', { class: 'nein', role: 'alert' }, l.fehler),
          h('div', { class: 'ar-antworten', role: 'radiogroup', 'aria-label': T.antwort }, ...e.wahlen.map((w, i) => h('button', { role: 'radio', 'data-merk': `w${i}`, 'aria-checked': String(i === (l.gestempelt ?? l.gewaehlt)), tabindex: i === hier ? 0 : -1, class: w.grund ? 'gesperrt' : '', disabled: !!w.grund || fertig, onclick: () => tu.merke(i), onkeydown: (k: KeyboardEvent) => pfeil(k, i) },
            h('strong', {}, w.name), h('span', { class: 'ar-satz' }, w.text),
            w.grund ? h('span', { class: 'ar-grund' }, lampe('schlecht'), w.grund) : null, folgenblock(w.folgen, l.gruppen, 'Ohne Folgen.'),
            l.gestempelt === i && h('span', { class: 'akte-stempel', 'aria-hidden': 'true' }, 'Entschieden')))))),
      h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'bu-verweis', 'data-merk': 'weg', disabled: fertig, onclick: tu.weg }, e.in === null ? T.zurueck : T.weglegen), h('span', {}, l.hinweis),
        h('button', { class: `ar-nimm${l.gewaehlt < 0 ? ' offen' : ''}`, 'data-merk': 'nimm', disabled: fertig, onclick: (k: MouseEvent) => { if (!tu.nimm()) zeigeAntworten(k); } }, l.gewaehlt < 0 ? T.waehle : fuelle(T.nimm, { antwort: zitat(e.wahlen[l.gewaehlt].name) })))));
}

/** Solange nichts angekreuzt ist, führt der Knopf zu den Antworten. In kleinen Fenstern liegen sie weiter unten. */
function zeigeAntworten(k: MouseEvent): void {
  const [erste] = (k.currentTarget as HTMLElement).closest('.ar-bogen')!.querySelectorAll<HTMLElement>('[role=radio][tabindex="0"]');
  erste?.parentElement!.scrollIntoView({ block: 'end' });
  erste?.focus({ preventScroll: true });
}

const stimme = ({ name, amt, figur, satz }: Stimme): HTMLElement => h('figure', {}, passbild(name, amt || name.replace(/^Eine? /, ''), figur),
  h('div', {}, h('blockquote', {}, `„${satz}“`), h('figcaption', {}, amt ? h('b', {}, name) : name, amt && ` ${amt}`)));

/** Die Zahl, die Marke, ab der es reicht, und jeder Grund mit seinem Vorzeichen. Zusammen ergeben sie die Zahl. */
function westmaechte({ westen, noetig, anfang, gruende }: Armeefrage): HTMLElement {
  const reicht = westen >= noetig;
  return h('section', { class: 'ar-westen' }, h('h3', {}, T.westen),
    h('p', {}, lampe(reicht ? 'gut' : 'schlecht'), fuelle(T.stand[Number(reicht)], { n: westen, noetig })),
    h('div', { class: `ar-waage${reicht ? '' : ' knapp'}`, 'aria-hidden': 'true' }, h('i', { style: `width:${westen}%` }), h('u', { style: `left:${noetig}%` }, h('small', {}, fuelle(T.marke, { n: noetig })))),
    h('ul', {}, ...[{ text: T.anfang, punkte: anfang }, ...gruende].map((g, i) => h('li', {}, h('b', { class: !i ? '' : g.punkte < 0 ? 'nein' : 'ja' }, i ? mitZeichen(g.punkte) : String(g.punkte)), g.text))));
}
