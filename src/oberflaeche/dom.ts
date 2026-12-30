import { fotografiere, type Bilder, type Bildname } from '../ansicht/buehne';
import { zeichneFlagge } from '../ansicht/flagge';
import { zeichneWare } from '../ansicht/warenbilder';
import { WAREN, type Flagge, type Folge, type GebaeudeTyp, type Mengen, type Ware } from '../schnittstelle';

type Kind = Node | string | null | undefined | false;

/** Baut ein HTML-Element. Eigenschaften mit `on` werden Ereignisse, der Rest Attribute. */
export function el<K extends keyof HTMLElementTagNameMap>(
  name: K, eigenschaften: Record<string, string | number | boolean | ((e: never) => void)> = {}, ...kinder: Kind[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(name);
  for (const [k, v] of Object.entries(eigenschaften)) {
    if (typeof v === 'function') e.addEventListener(k.slice(2), v as unknown as EventListener);
    else if (typeof v === 'boolean') e.toggleAttribute(k, v);
    else e.setAttribute(k, String(v));
  }
  e.append(...echte(kinder));
  return e;
}

/** Lässt weg, was eine Bedingung ausgeblendet hat. `append` schriebe sonst das Wort „null“ hin. */
export const echte = (kinder: Kind[]): (Node | string)[] => kinder.filter((k): k is Node | string => !!k);

/** Schreibt nur, wenn sich etwas ändert. Schont die Seite bei vielen Aufrufen pro Sekunde. */
export function setze(e: Element, text: string): void {
  if (e.textContent !== text) e.textContent = text;
}

function leinwand(breite: number, hoehe: number, klasse: string, male: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const dichte = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  const l = el('canvas', { width: breite * dichte, height: hoehe * dichte, class: klasse, 'aria-hidden': 'true' });
  l.style.width = `${breite}px`;
  l.style.height = `${hoehe}px`;
  const c = l.getContext('2d')!;
  c.scale(dichte, dichte);
  male(c);
  return l;
}

export const warenbild = (ware: Ware, groesse = 24): HTMLCanvasElement => leinwand(groesse, groesse, 'warenbild', c => {
  c.translate(groesse / 2, groesse / 2);
  c.scale(groesse / 17, groesse / 17);
  zeichneWare(c, ware);
});

export const flaggenbild = (flagge: Flagge, breite = 36): HTMLCanvasElement => leinwand(breite, Math.round(breite * 0.64), 'flagge', c => zeichneFlagge(c, flagge, 0, 0, breite, Math.round(breite * 0.64)));

/** Waren und Geld als kleine Bilder. Mit `vorhanden` wird rot, was fehlt. */
export const kostenzeile = (mengen: Mengen, geld: number, vorhanden?: { vorrat: Readonly<Record<Ware, number>>; geld: number }): HTMLElement => el('span', { class: 'kosten' },
  ...(Object.entries(mengen) as [Ware, number][]).map(([w, n]) => el('span', { title: WAREN[w].name, class: vorhanden && vorhanden.vorrat[w] < n ? 'fehlt' : '' }, warenbild(w, 15), String(n))),
  !!geld && el('span', { title: 'Geld', class: vorhanden && vorhanden.geld < geld ? 'fehlt' : '' }, el('i', { class: 'muenze' }), String(geld)));

export const folgenliste = (folgen: readonly Folge[]): HTMLElement => el('ul', { class: 'folgen' }, ...folgen.map(f => el('li', { class: f.gut ? 'ja' : 'nein' }, f.text)));

/** Solange eine Maustaste gedrückt ist, darf ein Fenster nicht neu entstehen. Sonst ginge der Klick ins Leere. */
export function druckwaechter(kasten: HTMLElement): () => boolean {
  let gedrueckt = false;
  kasten.addEventListener('pointerdown', () => { gedrueckt = true; });
  for (const e of ['pointerup', 'pointercancel'] as const) window.addEventListener(e, () => setTimeout(() => { gedrueckt = false; }));
  return () => gedrueckt;
}

/** So weit darf ein Doppelklick verrutschen, in Pixeln. */
const DOPPELKLICK_WEIT = 24;
/**
 * Fängt den zweiten Klick eines Doppelklicks ab, wenn an derselben Stelle gerade neue Knöpfe entstanden sind.
 * Wer die Maus woandershin bewegt hat, meint es so: Dort zählt der Klick sofort. Ohne Maus gilt allein die Zeit.
 */
export class Schonfrist {
  private bis = -Infinity;
  private x = 0;
  private y = 0;
  private maus = { x: 0, y: 0 };
  constructor(private readonly ms: number) {
    globalThis.window?.addEventListener?.('pointerdown', e => { this.maus = { x: e.clientX, y: e.clientY }; }, true);
  }
  beginne(): void { this.bis = performance.now() + this.ms; ({ x: this.x, y: this.y } = this.maus); }
  get gilt(): boolean { return performance.now() < this.bis && Math.hypot(this.maus.x - this.x, this.maus.y - this.y) <= DOPPELKLICK_WEIT; }
}

/** Lässt teure Abfragen nur alle paar Millisekunden durch. Mit `sofort` gilt es in jedem Fall. */
export function alle(ms: number): (sofort?: boolean) => boolean {
  let zuletzt = -Infinity;
  return (sofort = false) => { const t = performance.now(); if (!sofort && t - zuletzt < ms) return false; zuletzt = t; return true; };
}

const BILD = { breite: 168, hoehe: 136 };
let bilder: Bilder | null = null;

/** Nimmt einmal alle 3D-Modelle für Menü und Auskunft auf. */
export function nimmBilderAuf(typen: readonly GebaeudeTyp[], farbe: string): void { bilder = fotografiere(typen, farbe, BILD.breite, BILD.hoehe); }

/** Bild des Modells. Wohnhäuser haben je Stufe ein eigenes, etwa `wohnhaus:3`. */
export const gebaeudebild = (name: Bildname, groesse: 'klein' | 'gross' = 'klein'): HTMLCanvasElement => {
  const l = el('canvas', { width: BILD.breite, height: BILD.hoehe, class: `gebaeudebild ${groesse}`, 'aria-hidden': 'true' }), b = bilder?.get(name) ?? bilder?.get(name.split(':')[0] as GebaeudeTyp);
  if (b) l.getContext('2d')!.drawImage(b, 0, 0);
  return l;
};

/** Merkt am Kasten an, dass es weiter unten noch etwas gibt. Der Stil zeigt dann einen weichen Verlauf. */
export function zeigeRest(rolle: HTMLElement | null): void { rolle?.toggleAttribute('data-mehr', rolle.scrollHeight - rolle.clientHeight - rolle.scrollTop > 8); }
