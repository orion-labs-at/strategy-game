import { describe, expect, it } from 'vitest';
import { ton } from '../src/ansicht/farben';
import { nachWelt, vonWelt } from '../src/ansicht/iso';
import { Kamera, ZOOM } from '../src/ansicht/kamera';

const kamera = (): Kamera => {
  const k = new Kamera();
  k.breite = 1200;
  k.hoehe = 800;
  k.springeZu(30, 30);
  return k;
};

describe('Ansicht', () => {
  it('rechnet Felder in Weltpunkte und wieder zurück', () => {
    for (const [x, y] of [[0, 0], [59, 0], [12.25, 40.5]]) {
      const w = nachWelt(x, y), f = vonWelt(w.x, w.y);
      expect(f.x).toBeCloseTo(x);
      expect(f.y).toBeCloseTo(y);
    }
  });

  it('hält beim Zoomen den Punkt unter der Maus fest', () => {
    const k = kamera(), vorher = k.schirmZuWelt(200, 650);
    k.zoome(1.8, 200, 650);
    for (let i = 0; i < 60; i++) k.aktualisiere(1 / 60, false);
    const nachher = k.schirmZuWelt(200, 650);
    expect(k.zoom).toBeGreaterThan(ZOOM.start * 1.7);
    expect(nachher.x).toBeCloseTo(vorher.x);
    expect(nachher.y).toBeCloseTo(vorher.y);
  });

  it('begrenzt Zoom und Kartenrand', () => {
    const k = kamera();
    k.zoome(100);
    k.aktualisiere(1, true);
    expect(k.zoom).toBe(ZOOM.max);
    k.verschiebe(1e6, 1e6);
    expect(vonWelt(k.x, k.y).x).toBeGreaterThan(-31);
  });

  it('kann Farbabstufungen verketten', () => {
    expect(ton(ton('#808080', 0.5), -0.5)).toBe('rgb(95,95,95)');
  });
});
