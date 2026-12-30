import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deins, ratsamt } from '../src/oberflaeche/berater';
import { arme, koerper, ministerbild } from '../src/oberflaeche/minister';
import { PLATZ, tischbild } from '../src/oberflaeche/buero/tischbild';
import { AEMTER, AMTLISTE, BEWERBER, MINISTER, MINISTERLISTE, neuesSpiel, type Befehl, type Spiel } from '../src/schnittstelle';
import { Element, seite } from './seite';

beforeEach(() => { vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); });
const neu = (): Spiel => { const s = neuesSpiel(7); s.befehl({ art: 'mitreden', wie: 'normal' }); return s; };
const lies = (datei: string): string => readFileSync(new URL(`../src/${datei}`, import.meta.url), 'utf8');

describe('Neun Gesichter', () => {
  it('jede Miene sieht anders aus, und nichts Halbes steht darin', () => {
    for (const w of MINISTERLISTE) {
      const mienen = (['gut', 'ruhig', 'schlecht'] as const).map(l => koerper(w, l) + arme(w, l));
      expect(new Set(mienen).size, w).toBe(3);
      for (const x of mienen) expect(x).not.toMatch(/undefined|NaN|null/);
    }
    expect(new Set(MINISTERLISTE.map(w => koerper(w, 'ruhig'))).size).toBe(MINISTERLISTE.length);
  });

  it('ein kleines Bild wird nur neu gezeichnet, wenn sich Kopf oder Laune ändern', () => {
    const fest = (l: 'gut' | 'schlecht') => ministerbild('brosig', l).getAttribute('data-fest');
    expect(fest('gut')).toBe(fest('gut'));
    expect(fest('gut')).not.toBe(fest('schlecht'));
  });

  it('am Tisch steht je Amt ein Stuhl mit Namensschild', () => {
    expect(PLATZ).toHaveLength(AMTLISTE.length);
    const bild = tischbild(AMTLISTE.map(a => ({ name: AEMTER[a].name, wer: null, laune: 'ruhig' as const })), 0, false, 'leer') as unknown as Element;
    expect(bild.getAttribute('aria-label')).toBe('leer');
    expect(bild.alle('kb-stuhl')).toHaveLength(3);
  });
});

describe('Der erste Auftritt', () => {
  it('bringt je Stuhl drei Bewerber, die sich vorstellen können', () => {
    const k = neu().kabinett()!;
    for (const s of k.stuehle) { expect(s.bewerber).toHaveLength(3); for (const b of s.bewerber) { expect(MINISTER[b.wer].amt).toBe(s.amt); expect(BEWERBER[b.wer].elsbeth.length).toBeGreaterThan(10); } }
    expect(k.vorschlag.map(v => v.amt)).toEqual(AMTLISTE);
  });

  it('„Such du alle drei aus“ besetzt mit einem Klick jeden Stuhl', () => {
    const s = neu();
    for (const v of s.kabinett()!.vorschlag) expect(s.befehl(v.aktion).ok).toBe(true);
    expect(s.kabinett()!.stuehle.every(x => x.person)).toBe(true);
    expect(s.kabinett()!.vorschlag).toEqual([]);
  });

  it('wer sich vor dem ersten Tag umentscheidet, steht da wie jemand, der gleich so gewählt hat', () => {
    const [erst, dann] = MINISTERLISTE.filter(w => MINISTER[w].amt === 'finanzen'), aufbau: Befehl = { art: 'ernenne', amt: 'wirtschaft', wer: 'brosig' }, um = neu(), gleich = neu(), anfang = um.speichern();
    um.befehl(aufbau); um.befehl({ art: 'ernenne', amt: 'finanzen', wer: erst });
    um.laden(anfang);
    for (const s of [um, gleich]) { s.befehl({ art: 'pause', an: false }); s.befehl(aufbau); s.befehl({ art: 'ernenne', amt: 'finanzen', wer: dann }); }
    expect(um.speichern()).toBe(gleich.speichern());
  });
});

describe('Elsbeth schweigt, wo jemand sitzt', () => {
  it('kennt zu jedem Rat das Amt', () => {
    expect(ratsamt({ ziel: { art: 'bauen', typ: 'wohnhaus', feld: 3 }, aktion: null } as never)).toBe('wirtschaft');
    expect(ratsamt({ ziel: null, aktion: { art: 'steuer' } } as never)).toBe('finanzen');
    expect(ratsamt({ ziel: { art: 'staat', reiter: 'parlament' }, aktion: null } as never)).toBe('inneres');
  });

  it('spricht für leere Stühle und für „Ich selbst“', () => {
    const s = neu();
    expect(AMTLISTE.every(a => deins(s.kabinett(), a))).toBe(true);
    s.befehl({ art: 'ernenne', amt: 'finanzen', wer: 'klinkhammer' });
    expect(deins(s.kabinett(), 'finanzen')).toBe(false);
    s.befehl({ art: 'abgabe', amt: 'finanzen', wie: 'ichSelbst' });
    expect(deins(s.kabinett(), 'finanzen')).toBe(true);
  });
});

/** Brief auf dem Stuhl und Zeile am Wahlabend hängen an diesen Worten im Buch und in der Chronik. */
it('Rücktritt und geschaffte Aufgabe heißen so, wie die Oberfläche sie sucht', () => {
  expect(lies('logik/kabinett.ts') + lies('logik/treue.ts')).toContain(' wirft hin.`');
  expect(lies('oberflaeche/buero/kabinett.ts')).toContain("endsWith('wirft hin.')");
  expect(lies('logik/auftraege.ts')).toContain(' hat es geschafft: ');
  expect(lies('oberflaeche/ende.ts')).toContain("' hat es geschafft: '");
});
