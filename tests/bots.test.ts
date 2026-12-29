import { describe, expect, it } from 'vitest';
import { alsText, ausText, neuePartie, rangliste, regionenVon, schritt, strom, weltstaaten, type Partie } from '../src/logik';
import { beraterspieler } from './hilfen';

/** Eine Partie, in der niemand eingreift. Vom Spieler steht nur der Regierungssitz. */
function laufe(startwert: number, monate: number, jeden?: (p: Partie, monat: number) => void): Partie {
  const p = neuePartie(startwert);
  p.frei = true;
  for (let m = 1; m <= monate; m++) { for (let i = 0; i < 48; i++) schritt(p); jeden?.(p, m); }
  return p;
}
const stufen = (p: Partie, nr: number) => regionenVon(p, nr).reduce((n, i) => n + p.regionen[i].stufe, 0);

describe('Bots über 20 Minuten', () => {
  it('wachsen alle, handeln und bleiben nie stecken', () => {
    const letzteTat = new Array<number>(8).fill(0), pause = new Array<number>(8).fill(0), stand: string[] = [], handel = new Array<number>(8).fill(0), mitte: number[] = [];
    let hunger = 0;
    const p = laufe(11, 100, (q, m) => {
      for (const s of weltstaaten(q)) if (s.kern) {
        const jetzt = JSON.stringify([s.kern.haeuser, s.kern.bau, regionenVon(q, s.nr).map(i => q.regionen[i])]);
        if (jetzt !== stand[s.nr]) { stand[s.nr] = jetzt; letzteTat[s.nr] = m; }
        pause[s.nr] = Math.max(pause[s.nr], m - letzteTat[s.nr]);
        handel[s.nr] += Object.values(s.vormonat.ausfuhr).reduce((a, b) => a + b, 0);
        hunger = Math.max(hunger, s.hunger);
        if (m === 50) mitte[s.nr] = s.kraft;
      }
    });
    expect(hunger).toBeLessThan(0.3);
    for (const s of weltstaaten(p)) if (s.kern) {
      const wer = s.profil.name;
      expect(s.einwohner, wer).toBeGreaterThan(120);
      expect(s.kraft, wer).toBeGreaterThan(mitte[s.nr] * 1.2);
      expect(stufen(p, s.nr), wer).toBeGreaterThan(regionenVon(p, s.nr).length + 1);
      expect(handel[s.nr], wer).toBeGreaterThan(100);
      expect(pause[s.nr], `${wer} steht still`).toBeLessThanOrEqual(14);
      expect(s.taten.length, wer).toBeGreaterThan(3);
      expect(s.plan?.grund, wer).toBeTruthy();
      expect(strom(p, s.nr).deckung, wer).toBeGreaterThan(0.6);
    }
  });

  it('handeln auch untereinander, schließen Verträge und wählen verschiedene Gesetze', () => {
    let vertraege = 0, untereinander = 0;
    const p = laufe(5, 90, q => { vertraege = Math.max(vertraege, q.vertraege.length); untereinander += q.stroeme.filter(x => x.von >= 0 && x.an >= 0).length; });
    expect(vertraege).toBeGreaterThan(4);
    expect(untereinander).toBeGreaterThan(200);
    expect(new Set(p.staaten.filter(s => s.kern).map(s => JSON.stringify(s.politik.gesetze))).size).toBeGreaterThanOrEqual(5);
  });

  it('spielen mit gleichem Startwert dieselbe Partie, auch nach Speichern und Laden', () => {
    const p = laufe(23, 30), geladen = ausText(alsText(p));
    if (!geladen.ok) throw new Error(geladen.grund);
    const q = geladen.partie, r = laufe(23, 45);
    for (let i = 0; i < 15 * 48; i++) schritt(q);
    expect(alsText(q)).toBe(alsText(r));
  });
});

describe('Berater', () => {
  it('führt allein mit seinem Rat ins vordere Feld, und die Bots halten mit', () => {
    const p = beraterspieler(7, 60), platz = rangliste(p).findIndex(s => s.nr === 0) + 1;
    expect(platz).toBeLessThanOrEqual(6);
    // Bots bekommen nichts geschenkt: Wer dem Rat folgt, hält mit dem Schnitt mit.
    const bots = p.staaten.filter(s => s.kern).map(s => s.kraft), schnitt = bots.reduce((a, b) => a + b, 0) / bots.length;
    expect(p.staaten[0].kraft / schnitt).toBeGreaterThan(0.6);
    expect(p.staaten[0].kraft / schnitt).toBeLessThan(1.8);
  });
});

it('Ein Rechenschritt bleibt unter 50 ms', () => {
  const p = neuePartie(3), zeiten: number[] = [];
  p.frei = true;
  for (let i = 0; i < 60 * 48; i++) { const t = performance.now(); schritt(p); if (i > 48) zeiten.push(performance.now() - t); }
  // Ein einzelner Ausreißer kommt vom Aufräumen des Speichers, nicht von den Regeln.
  zeiten.sort((a, b) => b - a);
  expect(zeiten[2]).toBeLessThan(50);
});
