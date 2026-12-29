import { describe, expect, it } from 'vitest';
import { WESTDEUTSCHLAND as W } from '../src/werte/westdeutschland';

const N = 60, FELDER = Array.from({ length: N * N }, (_, f) => ({ x: f % N, y: Math.floor(f / N) }));
type Feld = { x: number; y: number };

const auf = (karte: readonly string[], { x, y }: Feld): string => karte[y]?.[x] ?? '';
const boden = (f: Feld) => auf(W.gelaende, f);
const land = (f: Feld) => auf(W.bezirk, f);
const schatz = (f: Feld) => auf(W.rohstoff, f);
const deutsch = (f: Feld) => /[0-5]/.test(land(f));
const zaehle = (ob: (f: Feld) => boolean) => FELDER.filter(ob).length;
/** Gleicher Kreis wie `umkreis` in der Logik */
const umkreis = (m: Feld, r: number) => FELDER.filter(f => (f.x - m.x) ** 2 + (f.y - m.y) ** 2 <= r * r + 0.5);

/** Zahl der zusammenhängenden Stücke. Mit `ecken` zählt auch die Berührung über Eck. */
function stuecke(felder: Feld[], ecken = false): number {
  const offen = new Set(felder.map(f => f.y * N + f.x));
  let zahl = 0;
  for (const start of offen) {
    zahl++;
    const rand = [start];
    offen.delete(start);
    while (rand.length) {
      const f = rand.pop()!, x = f % N;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const n = f + dy * N + dx;
        if ((!ecken && dx && dy) || x + dx < 0 || x + dx >= N || !offen.delete(n)) continue;
        rand.push(n);
      }
    }
  }
  return zahl;
}

describe('Westdeutschland', () => {
  it('hat 60 × 60 Felder und nur bekannte Zeichen', () => {
    for (const [karte, muster] of [[W.gelaende, /^[~=:.w^]{60}$/], [W.bezirk, /^[0-5 ]{60}$/], [W.rohstoff, /^[keo ]{60}$/]] as const) {
      expect(karte).toHaveLength(N);
      for (const zeile of karte) expect(zeile).toMatch(muster);
    }
    expect(W.bezirke).toEqual(['Norddeutschland', 'Ruhrgebiet', 'Rheinland', 'Hessen', 'Schwaben', 'Bayern']);
  });

  it('liegt ganz auf der Karte, mit zwei Feldern Rand', () => {
    for (const f of FELDER.filter(deutsch)) for (const v of [f.x, f.y]) expect(v >= 2 && v < N - 2, `${f.x}, ${f.y}`).toBe(true);
    // Meer im Norden, Nachbarland im Westen, Osten und Süden
    expect(W.gelaende[0]).toContain('~');
    for (const f of [{ x: 0, y: 40 }, { x: 59, y: 30 }, { x: 30, y: 59 }]) expect(boden(f)).not.toBe('~');
  });

  it('hängt zusammen, auch jeder Bezirk für sich', () => {
    expect(stuecke(FELDER.filter(deutsch))).toBe(1);
    W.bezirke.forEach((name, i) => {
      const felder = FELDER.filter(f => land(f) === `${i}`);
      expect(felder.length, name).toBeGreaterThan(60);
      expect(stuecke(felder), name).toBe(1);
    });
    // Träger gehen um Gebirge herum. Kein Tal darf eingeschlossen sein.
    expect(stuecke(FELDER.filter(f => deutsch(f) && boden(f) !== '^'))).toBe(1);
  });

  it('hat kein deutsches Wasser und keine Pixelinseln', () => {
    expect(zaehle(f => deutsch(f) && boden(f) === '~')).toBe(0);
    const inseln = FELDER.filter(f => boden(f) !== '~' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, y]) => ['~', ''].includes(boden({ x: f.x + x, y: f.y + y }))));
    expect(inseln).toEqual([]);
  });

  it('mischt Gras, Wald, Gebirge und Flüsse wie geplant', () => {
    const alle = zaehle(deutsch), anteil = (z: string) => zaehle(f => deutsch(f) && boden(f) === z) / alle;
    for (const [z, von, bis] of [['.', 0.58, 0.66], ['w', 0.18, 0.24], ['^', 0.06, 0.1], ['=', 0.03, 0.09]] as const) {
      expect(anteil(z), z).toBeGreaterThanOrEqual(von);
      expect(anteil(z), z).toBeLessThanOrEqual(bis);
    }
  });

  it('hat Flüsse, die ein Feld breit sind und nirgends abreißen', () => {
    const fluss = FELDER.filter(f => boden(f) === '=');
    for (const { x, y } of fluss) expect([[1, 0], [0, 1], [1, 1]].every(([a, b]) => boden({ x: x + a, y: y + b }) === '='), `${x}, ${y}`).toBe(false);
    // Jeder Lauf endet in einem anderen, im Wasser oder am Kartenrand, einzelne Pfützen gibt es nicht.
    const allein = fluss.filter(f => !umkreis(f, 1.3).some(n => n !== f && '=~'.includes(boden(n))));
    expect(allein).toEqual([]);
    expect(stuecke(FELDER.filter(f => '=~'.includes(boden(f))), true)).toBeLessThanOrEqual(5);
  });

  it('gibt jedem Bezirk Gras, Wald, Steinbrüche und Kohle oder Erz', () => {
    W.bezirke.forEach((name, i) => {
      const felder = FELDER.filter(f => land(f) === `${i}`), zahl = (z: string) => felder.filter(f => boden(f) === z).length;
      expect(zahl('.'), name).toBeGreaterThanOrEqual(20);
      expect(zahl('w'), name).toBeGreaterThanOrEqual(5);
      expect(zahl('^'), name).toBeGreaterThanOrEqual(2);
      expect(felder.some(f => '.w'.includes(boden(f)) && umkreis(f, 2).filter(n => boden(n) === '^').length >= 3), `Steinbruch in ${name}`).toBe(true);
      expect(felder.some(f => 'ke'.includes(schatz(f))), `Kohle oder Erz in ${name}`).toBe(true);
    });
  });

  it('verteilt die Rohstoffe von 1950', () => {
    const je = (z: string) => W.bezirke.map((_, i) => zaehle(f => land(f) === `${i}` && schatz(f) === z));
    expect(je('k')).toEqual([3, 16, 4, 3, 0, 2]);
    expect(je('e')).toEqual([6, 0, 4, 3, 2, 3]);
    expect(je('o')).toEqual([6, 0, 0, 0, 0, 0]);
    for (const f of FELDER.filter(f => schatz(f) !== ' ')) {
      expect(deutsch(f) && '.w'.includes(boden(f)), `${f.x}, ${f.y}`).toBe(true);
      const plaetze = umkreis(f, 2).filter(p => deutsch(p) && '.w'.includes(boden(p)) && umkreis(p, 2).filter(n => schatz(n) === schatz(f)).length >= 2);
      expect(plaetze.length, `Grube bei ${f.x}, ${f.y}`).toBeGreaterThan(0);
    }
  });

  it('setzt zehn Städte auf freies Grasland im richtigen Bezirk', () => {
    const lage = { Bonn: 2, Hamburg: 0, Bremen: 0, Hannover: 0, Essen: 1, Köln: 2, Frankfurt: 3, Stuttgart: 4, Nürnberg: 5, München: 5 };
    expect(W.staedte.map(s => s.name)).toEqual(Object.keys(lage));
    expect(W.staedte.filter(s => s.sitz).map(s => s.name)).toEqual(['Bonn']);
    for (const s of W.staedte) {
      expect(boden(s), s.name).toBe('.');
      expect(schatz(s), s.name).toBe(' ');
      expect(land(s), s.name).toBe(`${lage[s.name as keyof typeof lage]}`);
      const wiese = umkreis(s, 4).filter(f => deutsch(f) && boden(f) === '.' && !W.staedte.some(t => t.x === f.x && t.y === f.y));
      expect(wiese.length, `Wiese um ${s.name}`).toBeGreaterThanOrEqual(22);
      for (const t of W.staedte) if (t !== s) expect(Math.hypot(s.x - t.x, s.y - t.y), `${s.name} und ${t.name}`).toBeGreaterThanOrEqual(3);
    }
  });
});
