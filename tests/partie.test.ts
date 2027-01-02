import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { alsText, ausText, fuehreAus, neuePartie, schritt } from '../src/logik';
import { immerWeiter, testspieler } from './hilfen';

describe('Wiederholbarkeit', () => {
  it('gleicher Startwert ergibt die gleiche Karte, anderer eine andere', () => {
    expect(alsText(neuePartie(42))).toBe(alsText(neuePartie(42)));
    expect(neuePartie(42).gelaende).not.toEqual(neuePartie(43).gelaende);
  });

  it('gleicher Startwert und gleiche Aktionen ergeben die gleiche Partie', () => {
    const { p, protokoll } = testspieler(11, 40);
    const q = neuePartie(11);
    while (q.takt < p.takt) {
      for (const [takt, aktion] of protokoll) if (takt === q.takt) expect(fuehreAus(q, 0, aktion).ok).toBe(true);
      immerWeiter(q);
    }
    expect(protokoll.length).toBeGreaterThan(5);
    expect(alsText(q)).toBe(alsText(p));
  });

  it('läuft nach dem Laden genauso weiter wie ohne Speichern', () => {
    const { p } = testspieler(5, 25);
    const geladen = ausText(alsText(p));
    if (!geladen.ok) throw new Error(geladen.grund);
    for (let i = 0; i < 2000; i++) { schritt(p); schritt(geladen.partie); }
    expect(alsText(geladen.partie)).toBe(alsText(p));
  });
});

describe('Spielstand prüfen', () => {
  const grund = (text: string) => { const e = ausText(text); return e.ok ? '' : e.grund; };
  it('lehnt kaputte, fremde und unvollständige Stände mit Grund ab', () => {
    const p = neuePartie(1);
    expect(grund('{kaputt')).toMatch(/beschädigt/);
    expect(grund('null')).toMatch(/kein Spielstand/);
    expect(grund(JSON.stringify({ ...p, version: 99 }))).toMatch(/anderen Version/);
    expect(grund(JSON.stringify({ ...p, gelaende: [1, 2] }))).toMatch(/unvollständig/);
    expect(grund(JSON.stringify({ ...p, staaten: undefined }))).toMatch(/unvollständig/);
    expect(grund(alsText(p))).toBe('');
  });
});

describe('Trennung von Logik und Darstellung', () => {
  it('Logik und Werte greifen weder auf Browser noch auf Darstellung oder echten Zufall zu', () => {
    for (const ordner of ['src/logik', 'src/werte']) for (const datei of readdirSync(ordner, { recursive: true }).filter(d => d.endsWith('.ts'))) {
      const text = readFileSync(`${ordner}/${datei}`, 'utf8');
      expect(text, datei).not.toMatch(/ansicht|oberflaeche|document\.|window\.|localStorage|Math\.random|Date\.now|new Date/);
    }
  });
});

describe('Durchlauf mit Testspieler', () => {
  // 20 Karten, in vier Teilen, damit keiner auf einem ausgelasteten Rechner an die Zeitgrenze stößt
  it.each([1, 6, 11, 16])('erreicht auf 20 Karten die ganze Warenkette bis zu den Gütern, fünf ab Karte %i', von => {
    for (let s = von; s < von + 5; s++) {
      const { p, gueterAb } = testspieler(s * 101, 90);
      expect(gueterAb, `Startwert ${s * 101}`).toBeGreaterThan(0);
      expect(p.staaten[0].hunger, `Hunger bei ${s * 101}`).toBeLessThan(0.3);
    }
  });
});
