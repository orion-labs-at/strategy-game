import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ton } from '../src/ansicht/farben';
import { bauwerk, geruest, warenmodell } from '../src/ansicht/gebaeudemodelle';
import { ENTFERNUNG, Kamera } from '../src/ansicht/kamera';
import { BRUECKENHOEHE, Relief } from '../src/ansicht/relief';
import { GELAENDE, neuesSpiel, WARENLISTE } from '../src/schnittstelle';

const kamera = (): Kamera => {
  const k = new Kamera(60);
  k.groesse(1200, 800);
  k.springeZu(30, 30, true);
  return k;
};
const laufe = (k: Kamera): void => { for (let i = 0; i < 200; i++) k.aktualisiere(1 / 60, false); };

describe('Kamera', () => {
  it('rechnet Felder in Bildpunkte und wieder zurück', () => {
    const k = kamera();
    for (const [x, y] of [[30, 30], [25.5, 33], [34, 27.25]]) {
      const s = k.aufSchirm(x, 0.3, y), f = k.feldUnter(s.x, s.y);
      expect(s.vorn).toBe(true);
      expect(f.x).toBeCloseTo(x);
      expect(f.y).toBeCloseTo(y);
    }
  });

  it('hält beim Zoomen und Ziehen den Punkt unter der Maus fest', () => {
    const k = kamera(), vorher = k.feldUnter(300, 600);
    k.zoome(1.6, 300, 600);
    laufe(k);
    expect(k.entfernung).toBeLessThan(ENTFERNUNG.start * 0.7);
    const nachher = k.feldUnter(300, 600);
    expect(nachher.x).toBeCloseTo(vorher.x, 1);
    expect(nachher.y).toBeCloseTo(vorher.y, 1);
    k.ziehe({ x: 300, y: 600 }, { x: 420, y: 520 });
    expect(k.feldUnter(420, 520).x).toBeCloseTo(nachher.x);
    expect(k.feldUnter(420, 520).y).toBeCloseTo(nachher.y);
  });

  it('begrenzt Entfernung und Kartenrand und dreht in Achteln', () => {
    const k = kamera();
    k.zoome(1000);
    laufe(k);
    expect(k.entfernung).toBeCloseTo(ENTFERNUNG.min, 1);
    k.springeZu(-500, 900, true);
    expect([k.x, k.y]).toEqual([0, 59]);
    k.kreise(3);
    k.drehe(1);
    laufe(k);
    expect(Math.sin(k.drehung * 4)).toBeCloseTo(0, 1);
  });
});

describe('Relief', () => {
  it('legt Wasser unter und Land über den Wasserspiegel, Berge ragen heraus', () => {
    for (const s of [1, 7, 42]) {
      const karte = neuesSpiel(s).karte(), r = new Relief(karte), n = karte.breite;
      let land = 0, berg = 0, berge = 0, felder = 0;
      karte.gelaende.forEach((g, f) => {
        const h = r.hoehe(f % n, Math.floor(f / n));
        if (g === GELAENDE.wasser || g === GELAENDE.fluss) expect(h).toBeLessThan(-0.1);
        else expect(h).toBeGreaterThan(0.03);
        if (g === GELAENDE.gebirge) { berg += h; berge++; } else if (g === GELAENDE.gras) { land += h; felder++; }
      });
      expect(berg / berge).toBeGreaterThan((land / felder) * 2);
    }
  });

  it('hebt Träger auf der Brücke über den Fluss', () => {
    const karte = neuesSpiel(7).karte(), n = karte.breite, f = karte.gelaende.indexOf(GELAENDE.fluss), weg = [...karte.weg];
    weg[f] = 1;
    const r = new Relief({ ...karte, weg });
    expect(r.hoehe(f % n, Math.floor(f / n))).toBeLessThan(0);
    expect(r.gehhoehe(f % n, Math.floor(f / n))).toBeCloseTo(BRUECKENHOEHE);
  });
});

describe('Modelle', () => {
  it('gibt es für jedes Gebäude und jede Ware, und Häuser bleiben auf ihrem Feld', () => {
    for (const typ of ['sitz', ...neuesSpiel(1).bauangebot().map(b => b.typ)] as const) {
      const { modell } = bauwerk(typ, '#2f6f9f'), g = modell.geometrie();
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(max.y, typ).toBeGreaterThan(0.3);
      for (const w of [-min.x, -min.z, max.x, max.z]) expect(w, typ).toBeLessThan(0.53);
      expect(g.getAttribute('position').array.every(Number.isFinite), typ).toBe(true);
      expect(geruest(modell.hoehe).hoehe).toBeGreaterThan(0.3);
    }
    for (const w of WARENLISTE) expect(warenmodell(w).geometrie().getAttribute('position').count, w).toBeGreaterThan(10);
  });

  it('kann Farbabstufungen verketten', () => {
    expect(ton(ton('#808080', 0.5), -0.5)).toBe('rgb(95,95,95)');
  });
});

it('Ansicht und Oberfläche lesen das Spiel nur über die Schnittstelle', () => {
  for (const ordner of ['src/ansicht', 'src/oberflaeche']) for (const datei of readdirSync(ordner).filter(d => d.endsWith('.ts'))) {
    expect(readFileSync(`${ordner}/${datei}`, 'utf8'), datei).not.toMatch(/from '\.\.\/(logik|werte)/);
  }
});
