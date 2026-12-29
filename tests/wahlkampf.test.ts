import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Buero } from '../src/oberflaeche/buero/blatt';
import { Wahlkampf } from '../src/oberflaeche/buero/wahlkampf';
import { gegnerbild } from '../src/oberflaeche/portraet';
import { neuesSpiel, type Gegenkandidat, type Spiel } from '../src/schnittstelle';

/** Gerade so viel Seite, dass sich die Bauteile zusammensetzen und lesen lassen */
class Knoten {
  readonly merkmale: Record<string, string> = {}; readonly kinder: (Knoten | string)[] = []; innerHTML = ''; onclick?: () => void;
  constructor(readonly name: string) {}
  setAttribute(k: string, v: string): void { this.merkmale[k] = v; }
  append(...k: (Knoten | string)[]): void { this.kinder.push(...k); }
  cloneNode(): Knoten { const k = new Knoten(this.name); Object.assign(k.merkmale, this.merkmale); k.innerHTML = this.innerHTML; return k; }
  get text(): string { return this.kinder.map(k => typeof k === 'string' ? k : k.text).join(' '); }
  alle(passt: (k: Knoten) => boolean): Knoten[] { return [...passt(this) ? [this] : [], ...this.kinder.flatMap(k => typeof k === 'string' ? [] : k.alle(passt))]; }
  merk(m: string): Knoten[] { return this.alle(k => k.merkmale['data-merk'] === m); }
}
beforeAll(() => { vi.stubGlobal('document', { createElement: (n: string) => new Knoten(n), createElementNS: (_: string, n: string) => new Knoten(n), querySelector: () => null }); });

const PARTEIEN = ['arbeiterpartei', 'hofbund', 'wirtschaft'] as const;
describe('Porträts', () => {
  it('drei Figuren, zwei Launen, sechs verschiedene Bilder, und keins bringt eine Kennung doppelt auf die Seite', () => {
    const bilder = PARTEIEN.flatMap(p => (['zuversichtlich', 'geknickt'] as const).map(l => gegnerbild(p, l) as unknown as Knoten));
    expect(new Set(bilder.map(b => b.innerHTML)).size).toBe(6);
    expect(new Set(bilder.map(b => b.merkmale['data-fest'])).size).toBe(6);
    for (const b of bilder) { expect(b.innerHTML).not.toMatch(/ id=|url\(|undefined|NaN/); expect(b.merkmale['aria-hidden']).toBe('true'); }
  });
  it('mit Namen wird es ein Bild zum Vorlesen', () => { expect((gegnerbild('hofbund', 'geknickt', 'Vitus Weidacher') as unknown as Knoten).merkmale).toMatchObject({ role: 'img', 'aria-label': 'Vitus Weidacher' }); });
});

describe('Reiter Wahlkampf', () => {
  /** Das Blatt, dazu eine Liste, wohin seine Knöpfe führen */
  function blatt(spiel: Spiel, g: Gegenkandidat): { seite: Knoten; wege: unknown[][]; neu(): Knoten } {
    const wege: unknown[][] = [], merke = (was: string) => (...a: unknown[]): boolean => { wege.push([was, ...a]); return true; };
    const leitstand = { gegner: g, karte: spiel.karte(), lage: spiel.lage(), zeigeBezirk: merke('bezirk'), zeigeRat: merke('rat') };
    const w = new Wahlkampf({ leitstand, politik: spiel.politik(), tue: merke('tue'), schlageAuf: merke('blatt'), neu: merke('neu') } as unknown as Buero);
    const zeige = (): Knoten => w.zeige() as unknown as Knoten;
    return { seite: zeige(), wege, neu: zeige };
  }

  it('zeigt jeden Monat bis zur Wahl ganze Sätze, und jeder Knopf führt irgendwohin', { timeout: 60_000 }, () => {
    const spiel = neuesSpiel(1227);
    let blaetter = 0;
    for (let m = 0; m < 30; m++) {
      for (const nuechtern of [false, true]) {
        const g = spiel.gegner(nuechtern);
        if (!g) continue;
        blaetter++;
        const { seite, wege, neu } = blatt(spiel, g), zettel = seite.merk('zettel')[0].kinder as Knoten[];
        expect(seite.text).not.toMatch(/undefined|NaN|null|[–—{}]/);
        expect(zettel.length).toBe(g.vorwuerfe.length);
        expect(zettel.length).toBeLessThanOrEqual(3);
        expect(seite.merk('ruhe').length > 0).toBe(g.schonzeit && g.vorwuerfe.some(v => !v.stempel && v.art !== 'kurios'));
        for (const k of seite.alle(k => k.name === 'button' && !('disabled' in k.merkmale))) { const n = wege.length; k.onclick!(); expect(wege.length, k.text).toBe(n + 1); }
        // Was man zählen kann, behebt man auf der Karte: dorthin, nicht auf ein Blatt mit Zahlen.
        expect(wege.filter(w => w[0] === 'bezirk').length).toBe(g.vorwuerfe.filter(v => v.balken && v.ziel?.art === 'staat').length);
        expect(wege.filter(w => w[0] === 'rat').length).toBe(g.vorwuerfe.filter(v => v.ziel && !(v.balken && v.ziel.art === 'staat')).length);
        // Die Rechnung ist jetzt aufgeklappt und geht auf.
        const posten = neu().merk('posten').flatMap(p => p.kinder as Knoten[]).map(z => Number((z.kinder[1] as Knoten).text.replace('−', '').replace(',', '.')));
        expect(Math.round(posten.reduce((n, x) => n + x, 0) * 10)).toBe(Math.round(g.punkte * 10));
      }
      for (let i = 0; i < 96; i++) spiel.vergehe(0.25);
    }
    expect(blaetter).toBeGreaterThan(20);
  });

  it('Erledigtes trägt einen Stempel und weder Knopf noch Balken', () => {
    const spiel = neuesSpiel(1227);
    for (let i = 0; i < 96 * 19; i++) spiel.vergehe(0.25);
    const g = spiel.gegner(false)!, [v] = g.vorwuerfe;
    const { seite } = blatt(spiel, { ...g, vorwuerfe: [{ ...v, stempel: 'Erledigt', ziel: null, balken: null, loesung: '', punkte: 0 }] }), [z] = seite.merk('zettel')[0].kinder as Knoten[];
    expect(z.merkmale.class).toBe('bu-vorwurf weg');
    expect(z.text).toMatch(/Erledigt$/);
    expect(z.alle(k => k.name === 'button')).toEqual([]);
  });
});
