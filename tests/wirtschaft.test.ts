import { beforeEach, describe, expect, it } from 'vitest';
import { besetzung, lage, neuePartie, pruefeBau, schritt, wohnraum, type Partie } from '../src/logik';
import { bauplatz, baue, errichte, gesamt, insel, sekunden, setzeEinwohner } from './hilfen';

let p: Partie;
beforeEach(() => { p = insel(7); });
const fern = (typ: Parameters<typeof pruefeBau>[2]) => (f: number) => pruefeBau(p, 0, typ, f).pfad!.length;

describe('Träger', () => {
  it('zählt Ware erst bei der Ankunft im Lager', () => {
    const g = errichte(p, 'holzfaeller', fern('holzfaeller'));
    while (!g.traeger) schritt(p);
    const t = p.traeger[g.traeger], stand = p.staaten[0].vorrat.holz;
    expect(t.last).toEqual([{ ware: 'holz', menge: 3 }]);
    let schritte = 0;
    while (t.zumLager) {
      expect(p.staaten[0].vorrat.holz).toBe(stand);
      schritt(p);
      schritte++;
    }
    expect(p.staaten[0].vorrat.holz).toBe(stand + 3);
    expect(schritte).toBeGreaterThan(5);
  });

  it('geht nur über Nachbarfelder und überspringt nichts', () => {
    const g = errichte(p, 'holzfaeller', fern('holzfaeller'));
    while (!g.traeger) schritt(p);
    const t = p.traeger[g.traeger];
    t.pfad.slice(1).forEach((f, i) => expect([1, 60]).toContain(Math.abs(f - t.pfad[i])));
    expect(t.pfad.slice(1, -1).every(f => p.weg[f] === 1)).toBe(true);
  });

  it('verliert nichts, wenn während des Wegs ein Lagerhaus fertig wird', () => {
    p.staaten[0].vorrat.holz = 200;
    const h = errichte(p, 'holzfaeller', fern('holzfaeller'));
    const lager = baue(p, 'lagerhaus', f => -Math.hypot(f % 60 - h.feld % 60, Math.floor(f / 60) - Math.floor(h.feld / 60)));
    let produziert = gesamt(p, 'holz'), unterwegs = false;
    // Vom fertigen Lager an darf die Gesamtmenge nur noch steigen.
    for (let i = 0; i < 400; i++) {
      schritt(p);
      if (lager.bau) { produziert = gesamt(p, 'holz'); continue; }
      unterwegs ||= Object.values(p.traeger).some(t => t.last.length > 0);
      const jetzt = gesamt(p, 'holz');
      expect(jetzt).toBeGreaterThanOrEqual(produziert);
      produziert = jetzt;
    }
    expect(unterwegs).toBe(true);
  });

  it('macht Betriebe mit langen Wegen langsamer', () => {
    const ertragNach = (kurz: boolean) => {
      const q = neuePartie(7);
      const wege = (f: number) => pruefeBau(q, 0, 'holzfaeller', f).pfad!.length;
      const g = errichte(q, 'holzfaeller', f => kurz ? -wege(f) : wege(f));
      g.ertrag = 1;
      const vorher = q.staaten[0].vorrat.holz;
      sekunden(q, 200);
      return q.staaten[0].vorrat.holz - vorher;
    };
    expect(ertragNach(true)).toBeGreaterThan(ertragNach(false) * 1.2);
  });
});

describe('Werke', () => {
  it('macht aus 2 Erz und 1 Kohle 2 Stahl und holt die Rohstoffe per Träger', () => {
    const s = p.staaten[0];
    s.vorrat.holz = s.vorrat.stein = 100;
    const g = errichte(p, 'stahlwerk');
    // Erst jetzt, im Frühjahr: Bis dahin hätten die Öfen die Kohle verheizt.
    s.vorrat.erz = 2; s.vorrat.kohle = 1; s.vorrat.stahl = 0;
    expect(g.eingang).toEqual({});
    sekunden(p, 60);
    expect([s.vorrat.erz, s.vorrat.kohle, s.vorrat.stahl]).toEqual([0, 0, 2]);
    expect(lage(p, g)).toEqual({ text: 'Steht still: Es fehlt Erz und Kohle', art: 'problem', fehlt: 'erz' });
  });

  it('macht aus 1 Stahl und 1 Holz 3 Güter', () => {
    const s = p.staaten[0];
    s.vorrat.holz = 9; s.vorrat.stahl = 1; s.vorrat.stein = 10;
    const g = errichte(p, 'fabrik');
    while (!s.buch.zu.gueter) schritt(p);
    expect(s.buch.zu.gueter).toBe(3);
    expect(g.eingang.stahl).toBe(0);
  });
});

describe('Volk', () => {
  it('arbeitet langsamer, wenn Leute fehlen', () => {
    setzeEinwohner(p, 10); // 6 Arbeitskräfte
    const s = p.staaten[0];
    s.vorrat.holz = s.vorrat.stein = 200;
    errichte(p, 'steinbruch'); errichte(p, 'steinbruch'); errichte(p, 'steinbruch');
    setzeEinwohner(p, 10);
    expect(besetzung(p, 0)).toBeCloseTo(6 / 9);
  });

  it('wächst nur, solange Wohnraum da ist', () => {
    p.staaten[0].vorrat.nahrung = 1000;
    sekunden(p, 12 * 20);
    expect(p.staaten[0].einwohner).toBe(wohnraum(p, 0));
    errichte(p, 'wohnhaus');
    sekunden(p, 12 * 20);
    expect(p.staaten[0].einwohner).toBe(54);
  });

  it('hungert ohne Nahrung, meldet es und erholt sich wieder', () => {
    const s = p.staaten[0];
    s.vorrat.nahrung = 0;
    sekunden(p, 12 * 6);
    expect(s.hunger).toBeGreaterThan(0.5);
    expect(p.meldungen.some(m => m.art === 'warnung' && /Nahrung/.test(m.text))).toBe(true);
    s.vorrat.nahrung = 500;
    sekunden(p, 12 * 5);
    expect(s.hunger).toBe(0);
  });

  it('kommt auch aus einer völlig leeren Kasse wieder heraus', () => {
    const s = p.staaten[0];
    s.geld = 0;
    for (const w of Object.keys(s.vorrat) as (keyof typeof s.vorrat)[]) s.vorrat[w] = 0;
    setzeEinwohner(p, 8);
    let monate = 0;
    while (pruefeBau(p, 0, 'holzfaeller', bauplatz(p, 'holzfaeller')).grund && monate < 60) { sekunden(p, 12); monate++; }
    expect(monate).toBeLessThan(40);
  });
});
