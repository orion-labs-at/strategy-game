import { describe, expect, it } from 'vitest';
import { InstancedMesh } from 'three';
import { Armeebild, feldstand } from '../src/ansicht/armeebild';
import { BAHN, BAUSTELLE_BIS, HOF, kaserne, LAEUFER, MAST, oval, pfloecke, sportplatz, TURNER } from '../src/ansicht/armeemodelle';
import { antreten } from '../src/ansicht/gaeste';
import { Modell } from '../src/ansicht/modell';
import { Relief } from '../src/ansicht/relief';
import { neuesSpiel, type Armeefeld } from '../src/schnittstelle';
import { WEHR } from '../src/werte/amtszeit';

const FAHNE: Armeefeld['fahne'] = ['#1d1d1b', '#b3261e', '#e0aa2e'];
const punkte = (bau: (m: Modell) => void): { x: number; y: number; z: number; reife: number }[] => {
  const m = new Modell(); bau(m);
  const g = m.geometrie(true), p = g.getAttribute('position'), r = g.getAttribute('reife');
  return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), z: p.getZ(i), reife: r.getX(i) }));
};
const KASERNE = punkte(m => { kaserne(m, FAHNE); }), SPORT = punkte(sportplatz);
/** Wie der Shader: bis hierhin gebaut, und unter -2 liegt die Baustelle */
const zuSehen = (fortschritt: number): number => KASERNE.filter(p => p.reife > -1.5 ? p.reife <= fortschritt : fortschritt < -2 - p.reife).length;
const feld = (steht: Armeefeld['steht'], divisionen = 0, bau = 1): Armeefeld => ({ steht, stadt: 'Bremen', feld: 685, felder: [685, 686, 745, 746], bau, divisionen, fahne: FAHNE });

describe('Die Modelle auf dem Feld bei Bremen', () => {
  it.each([['Pflöcke', punkte(m => { pfloecke(m); }), 800], ['Sportplatz', SPORT, 4200], ['Kaserne', KASERNE, 4500]] as const)('bleiben auf ihren vier Feldern und sparsam: %s', (_, alle, dreiecke) => {
    expect(alle.length / 3).toBeLessThan(dreiecke);
    for (const p of alle) expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(1);
  });
  it('wird mit jeder Division belebter und verliert dabei nichts, nur die Baustelle wird weggeräumt', () => {
    const fertig = Array.from({ length: WEHR.soll }, (_, i) => zuSehen(feldstand(feld('kaserne', i + 1))));
    for (let i = 1; i < fertig.length; i++) expect(fertig[i]).toBeGreaterThan(fertig[i - 1] + 100);
    const m = new Modell(), bleibt = kaserne(m, FAHNE);
    expect(KASERNE.slice(0, bleibt).every(p => p.reife > -1.5)).toBe(true);
    expect(KASERNE.slice(bleibt).every(p => Math.abs(p.reife + 2 + BAUSTELLE_BIS) < 1e-6)).toBe(true);
    expect(m.ecken).toBeGreaterThan(bleibt);
    let vorher = 0;
    for (let i = 0; i < 9; i++) { const n = zuSehen(i / 10); expect(n).toBeGreaterThanOrEqual(vorher); vorher = n; }
  });
  it('lässt nur Fahne, Turner und Läufer bewegen', () => {
    // 7 Streifen, 3 Farben, 2 Seiten, 2 Dreiecke. Steht dort noch etwas anderes, weht es mit.
    expect(KASERNE.filter(p => p.y > MAST.ab && p.x > MAST.x + 0.0079 && Math.abs(p.z - MAST.z) < 0.003)).toHaveLength(7 * 3 * 2 * 2 * 3);
    const wartet = SPORT.filter(p => p.y > LAEUFER.ab - 0.01 && p.y < LAEUFER.ab + 0.2);
    expect(wartet.length % LAEUFER.zahl).toBe(0);
    expect(new Set(wartet.map(p => Math.floor(p.x / LAEUFER.abstand + LAEUFER.zahl / 2))).size).toBe(LAEUFER.zahl);
    const huepft = SPORT.filter(p => Math.abs(p.x) < TURNER.x && p.z > TURNER.von && p.z < TURNER.bis && p.y > TURNER.ab);
    expect(huepft.length % 13).toBe(0);
    expect(huepft.every(p => p.y < 0.16 && p.reife === huepft[0].reife)).toBe(true);
  });
  it('schließt die Aschenbahn', () => {
    for (const r of [BAHN.innen, BAHN.aussen]) for (let i = 0; i < 100; i++) { const [a, b] = oval(i / 100, BAHN.gerade, r), [c, d] = oval((i + 1) / 100, BAHN.gerade, r); expect(Math.hypot(a - c, b - d)).toBeLessThan(0.06); }
  });
});

describe('Der Hof der Kaserne', () => {
  it('hält alle auf dem Pflaster, und niemand läuft in den anderen hinein', () => {
    for (let uhr = 0; uhr < 40; uhr += 0.7) {
      const alle = Array.from({ length: WEHR.soll * 6 }, (_, i) => antreten({ x: 0, y: 0 }, i, uhr));
      for (const a of alle) { expect(Math.abs(a.x - HOF.x)).toBeLessThan(HOF.breit / 2 + 0.03); expect(Math.abs(a.y - HOF.z)).toBeLessThan(HOF.tief / 2); }
      alle.forEach((a, i) => alle.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.045)));
    }
  });
});

describe('Das Feld auf der Karte', () => {
  const karte = neuesSpiel(2).karte(), licht = { uNacht: { value: 0 }, uGross: { value: 1 } };
  const neu = (): [Armeebild, (a: Armeefeld | null, ruhig?: boolean) => void] => { const b = new Armeebild(new Relief(karte), licht); return [b, (armee, ruhig = true) => b.zeichne({ armee, karte, sekunden: 0.1, uhr: 2, ruhig })]; };
  const netze = (b: Armeebild): InstancedMesh[] => b.gruppe.children.filter((n): n is InstancedMesh => n instanceof InstancedMesh);
  it('zeigt nichts, dann je Zustand genau ein Netz, und räumt das alte weg', () => {
    const [b, zeige] = neu(), weg: string[] = [];
    zeige(null); expect([netze(b).length, b.auf(685), b.leute()]).toEqual([0, false, []]);
    for (const steht of ['pfloecke', 'sportplatz', 'kaserne'] as const) {
      zeige(feld(steht)); expect(netze(b)).toHaveLength(1);
      netze(b)[0].geometry.addEventListener('dispose', () => weg.push(steht));
      expect([685, 686, 745, 746, 687].map(f => b.auf(f))).toEqual([true, true, true, true, false]);
    }
    expect(weg).toEqual(['pfloecke', 'sportplatz']);
    b.gibFrei(); expect(weg).toEqual(['pfloecke', 'sportplatz', 'kaserne']);
  });
  it('lässt erst antreten, wenn es Divisionen gibt, und macht nachts erst dann Licht', () => {
    const [b, zeige] = neu();
    zeige(feld('kaserne', 0, 0.4)); expect([b.leute(), b.lichter()]).toEqual([[], []]);
    zeige(feld('kaserne', 1)); const [eine] = b.leute();
    zeige(feld('kaserne', 3)); expect(b.leute()[0].zahl).toBe(eine.zahl * 3);
    expect(b.lichter()).toHaveLength(1);
    b.gibFrei();
  });
  it('wächst ruhig hin und steht bei wenig Bewegung sofort', () => {
    const [b, zeige] = neu(), stand = (): number => netze(b)[0].geometry.getAttribute('aHaus').getY(0);
    zeige(null); zeige(feld('sportplatz'), false); const anfang = stand(); expect(anfang).toBeLessThan(0.3);
    for (let i = 0; i < 80; i++) zeige(feld('sportplatz'), false);
    expect(stand()).toBe(1);
    const [c, ruhig] = neu(); ruhig(null); ruhig(feld('sportplatz')); expect(netze(c)[0].geometry.getAttribute('aHaus').getY(0)).toBe(1);
  });
});
