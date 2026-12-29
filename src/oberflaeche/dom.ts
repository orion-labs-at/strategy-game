import { fotografiere } from '../ansicht/buehne';
import { zeichneWare } from '../ansicht/warenbilder';
import type { GebaeudeTyp, Ware } from '../schnittstelle';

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

const BILD = { breite: 168, hoehe: 136 };
let bilder: Map<GebaeudeTyp, HTMLCanvasElement> | null = null;

/** Nimmt einmal alle 3D-Modelle für Menü und Auskunft auf. */
export function nimmBilderAuf(typen: readonly GebaeudeTyp[], farbe: string): void { bilder = fotografiere(typen, farbe, BILD.breite, BILD.hoehe); }

export const gebaeudebild = (typ: GebaeudeTyp, groesse: 'klein' | 'gross' = 'klein'): HTMLCanvasElement => {
  const l = el('canvas', { width: BILD.breite, height: BILD.hoehe, class: `gebaeudebild ${groesse}`, 'aria-hidden': 'true' }), b = bilder?.get(typ);
  if (b) l.getContext('2d')!.drawImage(b, 0, 0);
  return l;
};
