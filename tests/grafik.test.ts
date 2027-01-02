import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTOMATIK, dichteFuer, GRAFIKWAHL, miss, neueMessung, STUFEN, type Messung } from '../src/ansicht/grafikstufen';
import { ladeEinstellungen, merkeEinstellungen } from '../src/oberflaeche/einstellungen';

/** Lässt so viele Sekunden lang Bilder kommen, die jeweils `ms` Millisekunden brauchen. */
const laufe = (m: Messung, sekunden: number, ms: number): Messung => { for (let t = 0; t < sekunden; t += ms / 1000) m = miss(m, ms / 1000); return m; };
const { ruhe, messung, hintereinander } = AUTOMATIK, STUFENZEIT = ruhe + messung * hintereinander;

describe('Automatische Grafikstufe', () => {
  it('beginnt bei Schön und bleibt dort, solange die Bilder schnell kommen', () => {
    expect(neueMessung().stufe).toBe('schoen');
    for (const ms of [4, 8.3, 16.7, 25]) expect(laufe(neueMessung(), 600, ms).stufe, `${ms} ms`).toBe('schoen');
  });

  it('geht bei dauerhaft langsamen Bildern Stufe für Stufe herunter und bleibt bei Einfach', () => {
    for (const ms of [30, 50, 120, 250]) {
      const stufen: string[] = [];
      let m = neueMessung();
      for (let t = 0; t < 120; t += ms / 1000) { m = miss(m, ms / 1000); if (stufen.at(-1) !== m.stufe) stufen.push(m.stufe); }
      expect(stufen, `${ms} ms`).toEqual(['schoen', 'mittel', 'einfach']);
    }
  });

  it('wartet nach jedem Wechsel, ob die neue Stufe reicht', () => {
    const m = laufe(neueMessung(), STUFENZEIT + 1, 40);
    expect(m.stufe).toBe('mittel');
    expect(laufe(m, 600, 16.7).stufe).toBe('mittel');
  });

  it('springt nicht wieder hinauf, auch wenn danach alles schnell läuft', () => {
    const m = laufe(neueMessung(), 60, 60);
    expect(m.stufe).toBe('einfach');
    expect(laufe(m, 600, 5).stufe).toBe('einfach');
  });

  it('übergeht einzelne Aussetzer, kurze Lasten und einen Tab im Hintergrund', () => {
    let m = neueMessung();
    for (let i = 0; i < 100; i++) m = miss(laufe(m, 4, 16.7), 0.25);
    expect(m.stufe, 'alle vier Sekunden ein Aussetzer').toBe('schoen');
    for (let i = 0; i < 20; i++) m = laufe(laufe(m, 4, 60), 6, 16.7);
    expect(m.stufe, 'immer wieder vier zähe Sekunden').toBe('schoen');
    m = laufe(miss(laufe(neueMessung(), 10, 16.7), 3600), 60, 16.7);
    expect(m.stufe, 'eine Stunde im Hintergrund').toBe('schoen');
  });

  it('stört sich nicht an Bildern ohne Dauer', () => {
    const m = laufe(neueMessung(), 5, 16.7);
    for (const s of [0, -1, NaN]) expect(miss(m, s)).toBe(m);
  });
});

describe('Grafikstufen', () => {
  it('Schön ist das volle Bild, jede tiefere Stufe zeichnet überall weniger', () => {
    expect(STUFEN.schoen).toEqual({ anteil: 1, hoechstens: 2, schatten: 2048, natur: 1, leben: 1 });
    for (const [mehr, weniger] of [[STUFEN.schoen, STUFEN.mittel], [STUFEN.mittel, STUFEN.einfach]]) for (const k of Object.keys(mehr) as (keyof typeof mehr)[]) expect(weniger[k], k).toBeLessThan(mehr[k]);
    // Wald, Rauch und Lastwagen verschwinden nie ganz.
    expect(Math.min(STUFEN.einfach.natur, STUFEN.einfach.leben)).toBeGreaterThanOrEqual(0.5);
  });

  it('richtet die Auflösung nach dem Bildschirm', () => {
    expect([1, 1.5, 2, 3].map(d => dichteFuer('schoen', d))).toEqual([1, 1.5, 2, 2]);
    expect([1, 2, 3].map(d => dichteFuer('einfach', d))).toEqual([0.75, 1, 1]);
    for (const d of [1, 1.25, 1.5, 2, 3]) { expect(dichteFuer('einfach', d)).toBeLessThan(dichteFuer('mittel', d)); expect(dichteFuer('mittel', d)).toBeLessThan(dichteFuer('schoen', d)); }
    expect(dichteFuer('schoen', undefined as unknown as number)).toBe(1);
  });

  it('kommen ohne Gedankenstriche aus', () => { for (const d of ['src/ansicht/grafikstufen.ts', 'src/oberflaeche/menue.ts']) expect(readFileSync(d, 'utf8').replace("'Mausrad, + und −'", ''), d).not.toMatch(/[–—]/); });
});

describe('Einstellung Grafik', () => {
  const mitSpeicher = (roh?: string): Map<string, string> => {
    const m = new Map<string, string>(roh === undefined ? [] : [['eiserne-jahre:einstellungen', roh]]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, w: string) => { m.set(k, w); } });
    return m;
  };
  afterEach(() => { vi.unstubAllGlobals(); });

  it('merkt sich jede Wahl', () => {
    mitSpeicher();
    for (const grafik of GRAFIKWAHL) { merkeEinstellungen({ ...ladeEinstellungen(), grafik }); expect(ladeEinstellungen().grafik).toBe(grafik); }
  });

  it('fällt bei fehlenden und unbekannten Werten auf Automatisch zurück und behält den Rest', () => {
    mitSpeicher('{"tagnacht":false,"schrift":3,"berater":false}');
    expect(ladeEinstellungen()).toEqual({ tagnacht: false, schrift: 3, grafik: 'auto', berater: false, ruhig: false, satire: true, musik: 1, geraeusche: 2, spielweise: 'normal', stumm: false, mitreden: 'normal', anhalten: true });
    for (const roh of ['{"grafik":"ultra"}', '{"grafik":2}', '{"grafik":null}', '{}', 'kaputt', 'null']) { mitSpeicher(roh); expect(ladeEinstellungen().grafik, roh).toBe('auto'); }
  });
});
