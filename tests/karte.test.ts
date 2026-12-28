import { describe, expect, it } from 'vitest';
import { neuePartie, standortProblem, FELDER } from '../src/logik';
import { wegDurchsGelaende } from '../src/logik/wegsuche';
import { GELAENDE, ROHSTOFF } from '../src/werte/karte';
import type { GebaeudeTyp } from '../src/werte/gebaeude';
import { vorpostenZumOel } from './hilfen';

const STARTWERTE = Array.from({ length: 80 }, (_, i) => i * 7919 + 1);

describe('Karte', () => {
  it('enthält Wasser, Wald, Gebirge, Erz und Öl', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s);
      for (const g of [GELAENDE.wasser, GELAENDE.gras, GELAENDE.wald, GELAENDE.gebirge]) expect(p.gelaende).toContain(g);
      expect(p.rohstoff).toContain(ROHSTOFF.erz);
      expect(p.rohstoff).toContain(ROHSTOFF.oel);
    }
  });

  it('verbindet alle fünf Hauptstädte auf dem Landweg', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s), [start, ...andere] = p.staaten.map(x => p.gebaeude[x.sitz].feld);
      expect(andere).toHaveLength(4);
      for (const ziel of andere) expect(wegDurchsGelaende(p, start, f => f === ziel), `Startwert ${s}`).not.toBeNull();
    }
  });

  it('bietet dem Spieler Holz, Stein, Nahrung und Erz am Start und Öl nach einem Vorposten', () => {
    for (const s of STARTWERTE) {
      const p = neuePartie(s);
      const plaetze = (typ: GebaeudeTyp) => Array.from({ length: FELDER }, (_, f) => f).filter(f => !standortProblem(p, 0, typ, f));
      for (const typ of ['bauernhof', 'holzfaeller', 'steinbruch', 'erzmine'] as const) {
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
