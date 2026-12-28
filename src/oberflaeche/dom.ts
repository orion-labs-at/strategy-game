import type { Ware } from '../werte/waren';
import type { GebaeudeTyp } from '../werte/gebaeude';
import { zeichneWare } from '../ansicht/figuren';
import { BILDHOEHE, zeichneGebaeude } from '../ansicht/gebaeudebilder';
import { SPIELER, STAATEN } from '../werte/staaten';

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

export const gebaeudebild = (typ: GebaeudeTyp, breite = 76, hoehe = 62): HTMLCanvasElement => leinwand(breite, hoehe, 'gebaeudebild', c => {
  const m = Math.min((breite - 2) / 62, (hoehe - 2) / (BILDHOEHE[typ] + 17));
  c.translate(breite / 2, hoehe - 16 * m - 1);
  c.scale(m, m);
  zeichneGebaeude(c, typ, STAATEN[SPIELER].farbe);
});
