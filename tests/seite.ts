/** Gerade so viel Seite, dass sich ein Fenster angleichen, bedienen und lesen lässt */
export class Knoten {
  parentNode: Element | null = null; nodeValue: string | null = null; readonly childNodes: Knoten[] = [];
  constructor(readonly nodeName: string, readonly nodeType = 1) {}
  get nextSibling(): Knoten | null { const reihe = this.parentNode?.childNodes ?? []; return reihe[reihe.indexOf(this) + 1] ?? null; }
  get text(): string { return this.nodeValue ?? this.childNodes.map(k => k.text).join(' '); }
  remove(): void { const reihe = this.parentNode?.childNodes; reihe?.splice(reihe.indexOf(this), 1); this.parentNode = null; }
}
export class Element extends Knoten {
  private readonly merkmale = new Map<string, string>(); private readonly hoerer = new Map<string, ((e: object) => void)[]>();
  readonly dataset: Record<string, string> = {}; innerHTML = ''; scrollTop = 0; open = false; onclick: (() => void) | null = null;
  get attributes(): { name: string; value: string }[] { return [...this.merkmale].map(([name, value]) => ({ name, value })); }
  get firstChild(): Knoten | null { return this.childNodes[0] ?? null; }
  getAttribute(k: string): string | null { return this.merkmale.get(k) ?? null; }
  hasAttribute(k: string): boolean { return this.merkmale.has(k); }
  setAttribute(k: string, v: string): void { this.merkmale.set(k, v); }
  removeAttribute(k: string): void { this.merkmale.delete(k); }
  get hidden(): boolean { return this.hasAttribute('hidden'); }
  set hidden(an: boolean) { this.toggleAttribute('hidden', an); }
  toggleAttribute(k: string, an: boolean): void { if (an) this.setAttribute(k, ''); else this.removeAttribute(k); }
  readonly classList = { toggle: (): void => {} };
  append(...neue: (Knoten | string)[]): void { for (const k of neue) this.insertBefore(typeof k === 'string' ? Object.assign(new Knoten('#text', 3), { nodeValue: k }) : k, null); }
  replaceChildren(...neue: (Knoten | string)[]): void { for (const k of [...this.childNodes]) k.remove(); this.append(...neue); }
  insertBefore(k: Knoten, vor: Knoten | null): void { k.remove(); k.parentNode = this; this.childNodes.splice(vor ? this.childNodes.indexOf(vor) : this.childNodes.length, 0, k); }
  cloneNode(): Element { const k = new Element(this.nodeName); for (const a of this.attributes) k.setAttribute(a.name, a.value); k.innerHTML = this.innerHTML; return k; }
  contains(k: Knoten | null): boolean { return !!k && (k === this || this.contains(k.parentNode)); }
  alle(klasse: string): Element[] { return this.childNodes.flatMap(k => k instanceof Element ? [...` ${k.getAttribute('class')} ${k.nodeName} `.includes(` ${klasse} `) ? [k] : [], ...k.alle(klasse)] : []); }
  /** Versteht nur Klassen, durch Kommas getrennt. */
  querySelector(wahl: string): Element | null { return wahl.split(', ').flatMap(w => this.alle(w.replace(/^\./, '').replace(/:not.*$/, '')))[0] ?? null; }
  querySelectorAll(wahl: string): Element[] { return this.alle(wahl.replace(/^\./, '')); }
  focus(): void { seite.activeElement = this; }
  addEventListener(art: string, f: (e: object) => void): void { this.hoerer.set(art, [...this.hoerer.get(art) ?? [], f]); }
  melde(art: string, e: object = {}): void { for (const f of this.hoerer.get(art) ?? []) f(e); }
  showModal(): void { this.open = true; }
  close(): void { this.open = false; this.melde('close'); }
}
export const seite = { documentElement: { dataset: {} as Record<string, string> }, body: new Element('body'), activeElement: null as Element | null, createElement: (n: string) => new Element(n), createElementNS: (_: string, n: string) => new Element(n) };
