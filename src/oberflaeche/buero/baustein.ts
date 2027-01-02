import { millionen, type Folge, type Grund } from '../../schnittstelle';

type Wert = string | number | boolean | ((e: never) => void) | null | undefined;
export type Kind = Node | string | null | undefined | false;
/** Ereignisse, die ein Bauteil haben darf. Sie liegen als Eigenschaft am Element, damit `gleiche` sie übertragen kann. */
const HOERER = ['onclick', 'onkeydown', 'onpointerenter', 'onpointermove', 'onpointerleave', 'onfocus', 'onblur'] as const;
const SVG = 'http://www.w3.org/2000/svg';

function baue<T extends Element>(e: T, eig: Record<string, Wert>, kinder: Kind[]): T {
  for (const [k, v] of Object.entries(eig)) {
    if (typeof v === 'function') (e as unknown as Record<string, unknown>)[k] = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, String(v));
  }
  e.append(...kinder.filter((k): k is Node | string => !!k));
  return e;
}
export const h = <K extends keyof HTMLElementTagNameMap>(name: K, eig: Record<string, Wert> = {}, ...kinder: Kind[]): HTMLElementTagNameMap[K] => baue(document.createElement(name), eig, kinder);
export const svg = (name: string, eig: Record<string, Wert> = {}, ...kinder: Kind[]): SVGElement => baue(document.createElementNS(SVG, name) as SVGElement, eig, kinder);

const vorlagen = new Map<string, SVGElement>();
/** Gezeichnetes Bild, das sich nie ändert. Es wird einmal gelesen und dann kopiert. */
export function bild(name: string, kasten: string, inhalt: string, klasse = ''): SVGElement {
  let v = vorlagen.get(name);
  if (!v) { v = svg('svg', { viewBox: kasten, 'aria-hidden': 'true', 'data-fest': name }); v.innerHTML = inhalt; vorlagen.set(name, v); }
  const e = v.cloneNode(true) as SVGElement;
  if (klasse) e.setAttribute('class', klasse);
  return e;
}

/* ---------- Angleichen statt neu bauen ---------- */

const name = (n: Node | null): string => n instanceof Element ? n.getAttribute('data-merk') ?? '' : '';
const passt = (a: Node, b: Node): boolean => a.nodeType === b.nodeType && a.nodeName === b.nodeName && name(a) === name(b);

/**
 * Macht aus dem alten Element das neue und fasst nur an, was sich unterscheidet.
 * So bleiben Fokus, Mauszeiger, Bildlauf und laufende Übergänge erhalten, und nichts flackert.
 * Was über Monate dasselbe Ding bleibt, trägt ein `data-merk`.
 */
export function gleiche(alt: Element, neu: Element): void {
  for (const a of [...alt.attributes]) if (!neu.hasAttribute(a.name)) alt.removeAttribute(a.name);
  for (const a of [...neu.attributes]) if (alt.getAttribute(a.name) !== a.value) alt.setAttribute(a.name, a.value);
  for (const x of HOERER) { const v = (neu as HTMLElement)[x]; if ((alt as HTMLElement)[x] !== v) (alt as unknown as Record<string, unknown>)[x] = v; }
  if (neu.hasAttribute('data-fest')) { if (alt.childNodes.length) return; }
  const bekannt = new Map<string, Node>(), kommt = new Set([...neu.childNodes].map(name));
  for (const k of alt.childNodes) if (name(k)) bekannt.set(name(k), k);
  let stelle = alt.firstChild;
  for (const k of [...neu.childNodes]) {
    // Benanntes, das es nicht mehr gibt, macht Platz.
    while (stelle && name(stelle) && !kommt.has(name(stelle))) { const weg = stelle; stelle = stelle.nextSibling; weg.remove(); }
    const da = name(k) ? bekannt.get(name(k)) ?? null : stelle;
    if (!da || !passt(da, k) || da instanceof Element && k instanceof Element && da.getAttribute('data-fest') !== k.getAttribute('data-fest')) { alt.insertBefore(k, stelle); continue; }
    if (da === stelle) stelle = stelle!.nextSibling; else alt.insertBefore(da, stelle);
    if (da instanceof Element) gleiche(da, k as Element);
    else if (da.nodeValue !== k.nodeValue) da.nodeValue = k.nodeValue;
  }
  while (stelle) { const weg = stelle; stelle = stelle.nextSibling; weg.remove(); }
}

/* ---------- Zahlen und kleine Teile ---------- */

/** Einwohner nach einem Krieg stehen in Millionen da, alles andere als ganze Zahl. */
export const menge = (n: number, mio?: boolean): string => mio ? `${millionen(n)} Mio.` : ganz(n);
export const ganz = (n: number): string => Math.floor(n + 1e-6).toLocaleString('de-DE');
/** Betrag ohne Vorzeichen mit einer Stelle, für das Kassenbuch */
export const zehntel = (n: number): string => Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const mitZeichen = (n: number): string => { const r = Math.round(n); return r > 0 ? `+${r.toLocaleString('de-DE')}` : r < 0 ? `−${(-r).toLocaleString('de-DE')}` : '0'; };
export const inMonaten = (n: number): string => n <= 0 ? 'diesen Monat' : n === 1 ? 'nächsten Monat' : `in ${n} Monaten`;
export const nochMonate = (n: number): string => n <= 0 ? 'letzter Monat' : n === 1 ? 'noch 1 Monat' : `noch ${n} Monate`;
/** Veränderung zum Vormonat als Zeichen mit Text für Vorleser. null = noch kein Vergleich */
export function pfeil(d: number | null): HTMLElement {
  const art = d === null ? 'neu' : d >= 0.5 ? 'auf' : d <= -0.5 ? 'ab' : 'gleich', text = { neu: 'noch kein Vergleich', auf: 'steigt', ab: 'fällt', gleich: 'gleich' }[art];
  return h('i', { class: `bu-pfeil ${art}`, role: 'img', 'aria-label': text, title: d === null ? 'Der Vergleich zum Vormonat kommt mit dem nächsten Monat.' : `${mitZeichen(d)} seit dem Vormonat` }, { neu: '', auf: '▲', ab: '▼', gleich: '=' }[art]);
}

/** Ursachen als Balken nach links und rechts, die Zahl daneben */
export const gruendeliste = (liste: readonly Grund[], hilft?: (text: string) => string | null): HTMLElement => {
  const groesste = Math.max(8, ...liste.map(([, w]) => Math.abs(w)));
  return h('ul', { class: 'bu-gruende' }, ...liste.map(([text, w]) => { const rat = w < 0 ? hilft?.(text) : null; return h('li', { class: w < 0 ? 'nein' : 'ja' }, h('span', {}, text, rat && h('small', {}, rat)), h('i', { 'aria-hidden': 'true' }, h('u', { style: `width:${Math.abs(w) / groesste * 50}%` })), h('b', {}, mitZeichen(w))); }));
};
export const folgenzeile = (folgen: readonly Folge[]): HTMLElement => h('ul', { class: 'bu-folgen' }, ...folgen.map(f => h('li', { class: f.gut ? 'ja' : 'nein' }, f.text)));
