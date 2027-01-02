import { describe, expect, it } from 'vitest';
import { abstand, neuePartie, standortProblem, FELDER } from '../src/logik';
import { suche, wegDurchsGelaende } from '../src/logik/wegsuche';
import { GELAENDE, ROHSTOFF } from '../src/werte/karte';
import type { GebaeudeTyp } from '../src/werte/gebaeude';
import { vorpostenZumOel } from './hilfen';

const STARTWERTE = Array.from({ length: 80 }, (_, i) => i * 7919 + 1);

describe('Karte', () => {
  it('enthält Wasser, Wald, Gebirge, Kohle, Erz und Öl', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s);
      for (const g of [GELAENDE.wasser, GELAENDE.gras, GELAENDE.wald, GELAENDE.gebirge, GELAENDE.fluss]) expect(p.gelaende).toContain(g);
      expect(p.rohstoff).toContain(ROHSTOFF.erz);
      expect(p.rohstoff).toContain(ROHSTOFF.oel);
      expect(p.rohstoff).toContain(ROHSTOFF.kohle);
    }
  });

  it('zeigt nur die Heimatregion, die Bots stehen auf der Weltkarte', () => {
    const p = neuePartie(1);
    expect(p.staaten.filter(s => !s.kern)).toHaveLength(1);
    expect(new Set(p.besitz)).toEqual(new Set([-1, 0]));
  });

  it('hat einen lückenlosen Fluss vom Kartenrand bis ins Meer', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s), fluss = p.gelaende.flatMap((g, f) => g === GELAENDE.fluss ? [f] : []);
      const rand = fluss.filter(f => f < 60 || f % 60 === 0);
      expect(rand.length, `Quelle bei ${s}`).toBeGreaterThan(0);
      const nass = (f: number) => p.gelaende[f] === GELAENDE.fluss || p.gelaende[f] === GELAENDE.wasser;
      const weg = suche(rand[0], { istZiel: f => p.gelaende[f] === GELAENDE.wasser && f % 60 + Math.floor(f / 60) > 88, frei: nass, kosten: () => 1 });
      expect(weg, `Mündung bei ${s}`).not.toBeNull();
      expect(fluss.some(f => p.bebaut[f] || p.rohstoff[f])).toBe(false);
    }
  });

  it('hat weiter draußen mehr Kohle, Erz und Öl, zu Fuß erreichbar', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s), sitz = p.gebaeude[p.staaten[0].sitz].feld;
      for (const rohstoff of [ROHSTOFF.kohle, ROHSTOFF.erz, ROHSTOFF.oel]) {
        const drueben = (f: number) => p.rohstoff[f] === rohstoff && abstand(f, sitz) > 14;
        expect(wegDurchsGelaende(p, sitz, drueben), `Startwert ${s}`).not.toBeNull();
      }
    }
  });

  it('bietet dem Spieler Holz, Stein, Weiden, Kohle und Erz am Start und Öl nach einem Vorposten', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s);
      const plaetze = (typ: GebaeudeTyp) => Array.from({ length: FELDER }, (_, f) => f).filter(f => !standortProblem(p, 0, typ, f));
      for (const typ of ['bauernhof', 'viehhof', 'holzfaeller', 'steinbruch', 'zeche', 'erzmine'] as const) {
        expect(plaetze(typ).length, `${typ} bei Startwert ${s}`).toBeGreaterThan(3);
      }
      // Nicht nur in Reichweite: Es muss auch ein Weg hinführen.
      expect(vorpostenZumOel(p), `Öl bei Startwert ${s}`).toBeGreaterThan(0);
    }
  });

  it('legt kein Vorkommen ins Wasser', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s);
      expect(p.rohstoff.some((r, f) => r && p.gelaende[f] === GELAENDE.wasser)).toBe(false);
    }
  });
});
