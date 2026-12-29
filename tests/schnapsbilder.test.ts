import { Mesh, type Group } from 'three';
import { describe, expect, it } from 'vitest';
import { ABLAUF, blinken, dauer, flugbild, RUHE, tonnenfall, wellen, wolken } from '../src/ansicht/raketenflug';
import { Relief } from '../src/ansicht/relief';
import { flussstelle, freieWiese, istWiese, Schnapsbilder, type Schnapsauftrag } from '../src/ansicht/schnapsbilder';
import { angler, aufstockung, ausflugsboot, festzelt, masskrug, RAKETENHOEHE, raketenteile, riesenzwerg, startplatz, ZWERGHOEHE } from '../src/ansicht/schnapsmodelle';
import { gleisnetz } from '../src/ansicht/strecken';
import { GELAENDE, neuesSpiel, type Karte, type Schnapslage } from '../src/schnittstelle';

const VON = { x: 12, y: 0.4, z: 29 }, NACH = { x: 15.3, y: 0, z: 27 };
const NICHTS: Schnapslage = { laeuft: null, zwerg: null, rakete: null, biergaerten: [] };
const stadt = (k: Karte, name: string) => k.staedte.find(s => s.name === name)!;
const linien = (k: Karte) => gleisnetz(k).linien.map(l => l.punkte);

describe('Flug der Mondrakete', () => {
  it.each([[true, 'zum Mond'], [false, 'in den Rhein']] as const)('ist kurz, ohne Sprünge und beginnt aufrecht auf der Rampe (%s, %s)', (fliegt, _) => {
    const ende = dauer(fliegt);
    expect(ende).toBeGreaterThan(6);
    expect(ende).toBeLessThan(10.5);
    let vorher = flugbild(0, VON, NACH, fliegt);
    expect(vorher).toMatchObject({ x: VON.x, y: VON.y, z: VON.z, dy: 1, groesse: 1, flamme: 0 });
    for (let t = 1 / 60; t <= ende; t += 1 / 60) {
      const f = flugbild(t, VON, NACH, fliegt), wo = `bei ${t.toFixed(2)}`;
      expect(Object.values(f).every(Number.isFinite), wo).toBe(true);
      // Unter Wasser dreht sie sich um, das sieht niemand.
      if (Math.abs(t - ABLAUF.auftauchen) > 0.02) expect(Math.hypot(f.x - vorher.x, f.y - vorher.y, f.z - vorher.z), wo).toBeLessThan(0.35);
      if (t < ABLAUF.aufschlag) expect(f.y, wo).toBeGreaterThan(-0.4);
      vorher = f;
    }
  });

  it('endet oben mit einem Blinken oder als Spitze, die aus dem Wasser schaut', () => {
    expect(flugbild(ABLAUF.oben, VON, NACH, true).groesse).toBe(0);
    expect(blinken(ABLAUF.oben + 0.3)).toBeGreaterThan(0.5);
    expect(blinken(ABLAUF.mond)).toBe(0);
    const f = flugbild(ABLAUF.rhein, VON, NACH, false);
    expect(f).toMatchObject({ x: NACH.x, z: NACH.z, flamme: 0, groesse: 1 });
    expect(f.dy).toBeGreaterThan(0.95);
    expect(RAKETENHOEHE - RUHE.tief).toBeGreaterThan(0.6);
  });

  it('kommt mit einer festen Zahl Wolken aus und räumt sie wieder weg', () => {
    for (const fliegt of [true, false]) for (let t = 0; t <= dauer(fliegt); t += 0.05) {
      let rauch = 0, wasser = 0;
      wolken(t, VON, NACH, fliegt, 0.2, w => { if (w.art === 'wasser') wasser++; else rauch++; expect(w.r).toBeGreaterThanOrEqual(0); });
      expect(Math.max(rauch, wasser), String(t)).toBeLessThanOrEqual(192);
      if (fliegt) expect(wasser).toBe(0);
    }
    let rest = 0;
    wolken(ABLAUF.rhein, VON, NACH, false, 0.2, () => rest++);
    expect(rest).toBe(0);
    expect(wellen(ABLAUF.rhein)).toEqual([]);
    for (let i = 0; i < 4; i++) { expect(tonnenfall(i, 2, VON, NACH, false, 0.2)).toBeNull(); expect(tonnenfall(i, 8, VON, NACH, false, 0.2)).toMatchObject({ da: false, y: 0.2 }); }
  });
});

describe('Platz für die Bilder', () => {
  it('ist immer eigene, freie Wiese ohne Haus, Weg und Gleis, und der Rhein ist nah', () => {
    for (let i = 1; i <= 12; i++) {
      const karte = neuesSpiel(i * 7919).karte(), gleise = linien(karte), staat = karte.besitz[stadt(karte, 'Köln').feld];
      for (const name of ['Köln', 'München', 'Hamburg']) {
        const s = stadt(karte, name), f = freieWiese(karte, staat, s, 1.2, gleise, new Set());
        expect(f, `${name} bei ${i}`).toBeGreaterThanOrEqual(0);
        expect(istWiese(karte, staat, f, gleise)).toBe(true);
        expect(Math.hypot(f % karte.breite - s.x, Math.floor(f / karte.breite) - s.y)).toBeLessThan(9);
        expect(freieWiese(karte, staat, s, 1.2, gleise, new Set([f]))).not.toBe(f);
      }
      const w = flussstelle(karte, stadt(karte, 'Köln'), gleise)!;
      expect(karte.gelaende[Math.round(w.y) * karte.breite + Math.round(w.x)]).toBe(GELAENDE.fluss);
      expect(Math.hypot(w.x - stadt(karte, 'Köln').x, w.y - stadt(karte, 'Köln').y)).toBeLessThan(7);
    }
  });
});

describe('Modelle der Schnapsideen', () => {
  it('bleiben auf ihrem Feld und sind sparsam. Der Zwerg überragt jede Kirche, das aufgestockte Rathaus den Zwerg', () => {
    const alle = { angler: angler(), boot: ausflugsboot(), zelt: festzelt('#c2412f'), krug: masskrug(), zwerg: riesenzwerg(), vorher: startplatz(false), nachher: startplatz(true), zwergNeu: riesenzwerg(true), stockStadthaus: aufstockung(0, 'stadthaus'), stockHochhaus: aufstockung(0, 'hochhaus'), ...Object.fromEntries([-1, 0, 1, 2, 3, 4].map(v => [`stock${v}`, aufstockung(v)])) };
    for (const [name, m] of Object.entries(alle)) {
      const g = m.geometrie();
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!, weit = name === 'nachher' ? 0.8 : name.startsWith('zwerg') ? 0.58 : 0.56;
      for (const w of [-min.x, -min.z, max.x, max.z]) expect(w, name).toBeLessThan(weit);
      expect(g.getAttribute('position').count / 3, name).toBeLessThan(4200);
      if (name.startsWith('zwerg')) { expect(max.y).toBeGreaterThan(1.7); expect(max.y).toBeLessThanOrEqual(ZWERGHOEHE); }
      if (name.startsWith('stock')) expect(max.y, name).toBeGreaterThan(ZWERGHOEHE);
    }
    for (const vorhang of [false, true]) { const hoch = raketenteile(vorhang).map(m => { const g = m.geometrie(); g.computeBoundingBox(); return g.boundingBox!.max.y; }); expect([...hoch].sort((a, b) => a - b)).toEqual(hoch); expect(hoch[3]).toBeCloseTo(RAKETENHOEHE, 1); }
  });
});

describe('Schnapsideen auf der Karte', () => {
  const karte = neuesSpiel(614).karte(), relief = new Relief(karte), gleise = linien(karte), koeln = stadt(karte, 'Köln');
  const auftrag = (x: Partial<Schnapsauftrag>): Schnapsauftrag => ({ schnaps: NICHTS, karte, staat: karte.besitz[koeln.feld], monat: 6, sekunden: 0.1, uhr: 1, nacht: 0, ruhig: false, gleise, bauplaetze: [], frei: true, zuSehen: () => true, ...x });
  const neu = () => new Schnapsbilder(relief, { uNacht: { value: 0 }, uGross: { value: 1 } });
  const rakete = (x: Partial<NonNullable<Schnapslage['rakete']>> = {}): Schnapslage => ({ ...NICHTS, rakete: { stadt: 'Köln', feld: koeln.feld, seit: 3, start: 8, gestartet: false, fliegt: false, geborgen: false, ausflug: false, geruest: true, zweite: null, ...x } });
  const laufe = (b: Schnapsbilder, x: Partial<Schnapsauftrag>, sekunden: number) => { for (let i = 0; i < sekunden * 10; i++) b.zeichne(auftrag(x)); };
  const sichtbar = (g: Group): number => { let n = 0; g.traverseVisible(o => { if ('geometry' in o) n++; }); return n; };

  it('kosten nichts, solange es keine gibt', () => {
    const b = neu();
    laufe(b, {}, 1);
    laufe(b, { schnaps: undefined }, 1);
    expect(b.gruppe.children).toHaveLength(0);
    expect([b.hohes(), b.lichter(), b.moment]).toEqual([[], [], false]);
  });

  it('Biergärten stehen an drei Städten, weichen beim Bauen aus und verschwinden mit dem Beschluss', () => {
    const b = neu(), schnaps = { ...NICHTS, biergaerten: ['Köln', 'München', 'Hamburg'].map(name => ({ stadt: name, feld: stadt(karte, name).feld })) };
    laufe(b, { schnaps }, 0.1);
    expect(b.lichter()).toHaveLength(3);
    const feld = karte.gelaende.findIndex((_, f) => b.auf(f) === 'biergarten');
    expect(istWiese(karte, 0, feld, gleise)).toBe(true);
    laufe(b, { schnaps, bauplaetze: [feld] }, 1);
    expect(b.lichter()).toHaveLength(2);
    // Baut dort jemand, zieht das Zelt um.
    const bebaut = [...karte.bebaut];
    bebaut[feld] = 9999;
    laufe(b, { schnaps, karte: { ...karte, bebaut, stand: karte.stand + 1 } }, 1);
    expect(b.auf(feld)).toBeNull();
    expect(b.lichter()).toHaveLength(3);
    // Auch vor einem Easter Egg macht es Platz.
    const naechstes = karte.gelaende.findIndex((_, f) => b.auf(f) === 'biergarten');
    laufe(b, { schnaps, eier: [naechstes] }, 1);
    expect(b.auf(naechstes)).toBeNull();
    expect(b.lichter()).toHaveLength(3);
    laufe(b, {}, 1);
    expect(b.gruppe.children).toHaveLength(0);
  });

  it('Die Rakete wächst, startet nur vor Zuschauern und liegt danach im Rhein', () => {
    const b = neu();
    laufe(b, { schnaps: rakete(), monat: 3.1 }, 0.1);
    const frueh = sichtbar(b.gruppe);
    laufe(b, { schnaps: rakete(), monat: 7.9 }, 0.1);
    expect(sichtbar(b.gruppe)).toBeGreaterThan(frueh);
    const da = { schnaps: rakete({ gestartet: true }), monat: 8 };
    laufe(b, { ...da, frei: false }, 30);
    expect([b.flugzeit, b.moment]).toEqual([null, false]);
    laufe(b, { ...da, zuSehen: () => false }, 5);
    expect(b.flugzeit).toBeNull();
    laufe(b, da, 1);
    expect(b.flugzeit).toBeGreaterThan(0);
    expect(b.moment).toBe(true);
    laufe(b, da, ABLAUF.rhein + 0.5);
    expect(b.moment).toBe(false);
    expect(karte.gelaende.map((_, f) => b.auf(f)).filter(Boolean)).toEqual(expect.arrayContaining(['spitze', 'rampe']));
    // Noch einmal auf Wunsch, auch ohne freie Sicht
    b.zeigeStart();
    laufe(b, { ...da, frei: false }, 1);
    expect([b.flugzeit! < 2, b.moment]).toEqual([true, true]);
  });

  it('Nach dem Laden steht alles gleich richtig und nichts startet noch einmal', () => {
    const orte = (x: Partial<NonNullable<Schnapslage['rakete']>>, monat = 9) => { const b = neu(); laufe(b, { schnaps: rakete({ gestartet: true, ...x }), monat }, 0.1); expect(b.moment).toBe(false); return karte.gelaende.map((_, f) => b.auf(f)).filter(Boolean).sort(); };
    expect(orte({})).toEqual(['rampe', 'spitze']);
    expect(orte({ geruest: false }, 20)).toEqual(['spitze']);
    expect(orte({ geruest: false, geborgen: true }, 20)).toEqual([]);
    expect(orte({ geruest: false, fliegt: true }, 20)).toEqual([]);
    expect(orte({ fliegt: true, zweite: 8 }, 20)).toEqual(['zweite']);
  });

  it('Wer wenig Bewegung will, sieht ein stehendes Bild und dann das Ergebnis', () => {
    const b = neu(), da = { schnaps: rakete({ gestartet: true }), monat: 8, ruhig: true };
    laufe(b, { ...da, schnaps: rakete() }, 0.1);
    laufe(b, da, 2);
    const lage = JSON.stringify(b.gruppe.children.map(c => c.position.toArray()));
    laufe(b, da, 2);
    expect(JSON.stringify(b.gruppe.children.map(c => c.position.toArray()))).toBe(lage);
    expect(b.moment).toBe(true);
    laufe(b, da, 3);
    expect(b.moment).toBe(false);
  });

  it('Der Zwerg steht am Rathaus, wächst beim Herauszoomen mit und geht beim Abtragen', () => {
    const b = neu(), feld = koeln.feld, zwerg = { stadt: 'Köln', feld, seit: 4, rathausHoeher: false };
    laufe(b, { schnaps: { ...NICHTS, zwerg } }, 0.1);
    expect(b.auf(feld)).toBe('zwerg');
    expect(b.hohes()[0].hoehe).toBeCloseTo(ZWERGHOEHE);
    const vorher = sichtbar(b.gruppe);
    laufe(b, { schnaps: { ...NICHTS, zwerg: { ...zwerg, rathausHoeher: true } } }, 0.1);
    expect(sichtbar(b.gruppe)).toBe(vorher + 1);
    laufe(b, {}, 1);
    expect(b.gruppe.children).toHaveLength(0);
    b.gibFrei();
  });

  it('Zwerg und Aufstockung passen zum Gesicht der Stadt und werden nur neu gebaut, wenn es sich ändert', () => {
    const b = neu(), zwerg = { stadt: 'Köln', feld: koeln.feld, seit: 4, rathausHoeher: true }, netze = () => { const alle: Mesh[] = []; b.gruppe.traverse(o => { if (o instanceof Mesh) alle.push(o); }); return alle; };
    const da = (zwergstadt: Schnapsauftrag['zwergstadt']) => { laufe(b, { schnaps: { ...NICHTS, zwerg }, zwergstadt }, 0.1); return netze(); };
    const offen = da({ art: 'offen', bau: null });
    expect(offen).toHaveLength(2);
    // Entsteht die neue Stadt, ist das alte Rathaus schon weg. Der Fortschritt allein baut nichts um.
    const bau = da({ art: 'neu', bau: 0.2 });
    expect(bau).toHaveLength(1);
    expect(da({ art: 'neu', bau: 0.7 })).toEqual(bau);
    expect(da({ art: 'neu', bau: null })).toHaveLength(2);
    expect(da({ art: 'alt', bau: 0.4 })).toHaveLength(2);
    b.gibFrei();
  });
});
