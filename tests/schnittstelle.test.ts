import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { eintrag, freierEigener, hebeAuf, lade, neuesterPlatz, speichere, type Ablage } from '../src/oberflaeche/speicher';
import { neuesSpiel, type GebaeudeTyp, type Spiel, type Tempo } from '../src/schnittstelle';

let spiel: Spiel;
beforeEach(() => { spiel = neuesSpiel(7, undefined, 'europa'); });

const bild = 1 / 60;
const laufe = (s: Spiel, sekunden: number): void => { for (let i = 0; i < sekunden / bild; i++) s.vergehe(bild); };
const platz = (typ: GebaeudeTyp): number => {
  const plaetze = spiel.karte().bebaut.map((_, f) => ({ f, v: spiel.pruefeBau(typ, f) })).filter(x => !x.v.grund);
  return plaetze.sort((a, b) => b.v.pfad!.length - a.v.pfad!.length)[0].f;
};
const baue = (typ: GebaeudeTyp): number => {
  const feld = platz(typ);
  expect(spiel.befehl({ art: 'bauen', typ, feld })).toEqual({ ok: true });
  return spiel.karte().bebaut[feld];
};
const gebaeude = (nr: number) => spiel.lage().gebaeude.find(g => g.nr === nr)!;

describe('Zeit', () => {
  it('endet bei jedem Tempo nach gleicher Spielzeit im gleichen Stand', () => {
    const feld = platz('holzfaeller');
    const staende = ([1, 2, 4] as Tempo[]).map(tempo => {
      const s = neuesSpiel(7, undefined, 'europa');
      s.befehl({ art: 'bauen', typ: 'holzfaeller', feld });
      s.befehl({ art: 'tempo', tempo });
      // 0,125 s je Bild lässt sich genau darstellen, damit zählt hier nur das Tempo.
      for (let i = 0; i < (60 * 8) / tempo; i++) s.vergehe(0.125);
      return s.speichern();
    });
    expect(staende[1]).toBe(staende[0]);
    expect(staende[2]).toBe(staende[0]);
  });

  it('steht in der Pause still, nimmt aber Baubefehle an', () => {
    spiel.befehl({ art: 'pause', an: true });
    const nr = baue('wohnhaus'), vorher = spiel.speichern();
    laufe(spiel, 10);
    expect(spiel.speichern()).toBe(vorher);
    expect(gebaeude(nr).bau).toEqual({ fortschritt: 0, material: 0 });
  });

  it('holt lange Bildpausen nicht nach und verträgt unsinnige Zeiten', () => {
    spiel.vergehe(3600);
    expect(JSON.parse(spiel.speichern()).takt).toBe(1);
    const vorher = spiel.speichern();
    for (const t of [0, -5, NaN]) spiel.vergehe(t);
    expect(spiel.speichern()).toBe(vorher);
  });
});

describe('Bauen', () => {
  it('zeigt Fortschritt und Wartegrund und wird fertig', () => {
    const nr = baue('steinbruch');
    laufe(spiel, 1);
    expect(gebaeude(nr).wartegrund).toBe('Wartet auf Baumaterial');
    let vorher = 0;
    for (let i = 0; i < 300 && gebaeude(nr).bau; i++) {
      const { fortschritt, material } = gebaeude(nr).bau!;
      expect(fortschritt).toBeGreaterThanOrEqual(vorher);
      expect(fortschritt).toBeLessThanOrEqual(1);
      expect(material).toBeLessThanOrEqual(1);
      vorher = fortschritt;
      laufe(spiel, 0.5);
    }
    expect(vorher).toBeGreaterThan(0.5);
    expect(gebaeude(nr).bau).toBeNull();
  });

  it('nennt bei ungültigem Feld denselben Grund in Vorschau und Befehl', () => {
    const sitz = spiel.lage().gebaeude.find(g => g.typ === 'sitz')!;
    const grund = spiel.pruefeBau('wohnhaus', sitz.feld).grund;
    expect(grund).toBe('Hier steht schon ein Gebäude.');
    expect(spiel.befehl({ art: 'bauen', typ: 'wohnhaus', feld: sitz.feld })).toEqual({ ok: false, grund });
  });

  it('bricht eine Baustelle ab', () => {
    const nr = baue('wohnhaus');
    expect(spiel.pruefeAbriss(nr)).toBeNull();
    expect(spiel.befehl({ art: 'abreissen', gebaeude: nr }).ok).toBe(true);
    expect(gebaeude(nr)).toBeUndefined();
  });

  it('erhöht den Kartenstand, wenn sich die Karte ändert', () => {
    const vorher = spiel.karte().stand;
    baue('holzfaeller');
    expect(spiel.karte().stand).toBeGreaterThan(vorher);
  });
});

describe('Auskunft und Bauplätze', () => {
  it('schlägt nur Felder vor, die der Standort erlaubt', () => {
    const plaetze = spiel.bauplaetze('holzfaeller');
    expect(plaetze.length).toBeGreaterThan(5);
    for (const f of plaetze) expect(spiel.pruefeBau('holzfaeller', f).grund ?? '').not.toMatch(/Wald|gehört|Gebirge|Fluss/);
    expect(spiel.pruefeBau('holzfaeller', plaetze[0]).standort).toBe(true);
  });

  it('zeigt beim Vorposten das neue Land und bei Betrieben Vorräte und Wege', () => {
    expect(spiel.pruefeBau('vorposten', platz('vorposten')).neuland!.felder.length).toBeGreaterThan(5);
    const nr = baue('holzfaeller');
    expect(spiel.auskunft(nr)!.material!.gesamt).toBe(3);
    laufe(spiel, 60);
    const a = spiel.auskunft(nr)!;
    expect(a.material).toBeNull();
    expect(a.betrieb!.ausgang[0]).toMatchObject({ ware: 'holz', menge: 3 });
    expect(a.betrieb!.rundweg).toBeGreaterThan(0);
    expect(spiel.auskunft(9999)).toBeNull();
  });
});

describe('Träger', () => {
  it('bewegt sich von Bild zu Bild ohne Sprünge und trägt Material', () => {
    baue('steinbruch');
    laufe(spiel, 1);
    const erster = spiel.lage().traeger[0];
    expect(erster.last.length).toBe(1);
    let vorher = erster;
    for (let i = 0; i < 120; i++) {
      spiel.vergehe(bild);
      const jetzt = spiel.lage().traeger.find(t => t.nr === erster.nr);
      if (!jetzt) break;
      expect(Math.abs(jetzt.x - vorher.x) + Math.abs(jetzt.y - vorher.y)).toBeLessThan(0.3);
      vorher = jetzt;
    }
    expect(vorher).not.toEqual(erster);
  });
});

describe('Speichern und Laden', () => {
  const ablage = (): Ablage & { inhalt: Map<string, string> } => {
    const inhalt = new Map<string, string>();
    return { inhalt, getItem: n => inhalt.get(n) ?? null, setItem: (n, w) => void inhalt.set(n, w) };
  };

  it('stellt dieselbe Lage wieder her und startet pausiert', () => {
    baue('holzfaeller');
    laufe(spiel, 20);
    const a = ablage(), neu = neuesSpiel(99, undefined, 'europa');
    expect(speichere('1', spiel, a)).toBeNull();
    expect(eintrag('1', a)).toMatchObject({ startwert: 7, spieldatum: 'Februar 1950' });
    expect(lade('1', neu, a)).toEqual({ ok: true });
    expect(neu.speichern()).toBe(spiel.speichern());
    expect(neu.lage().zeit.pause).toBe(true);
  });

  it('behält die laufende Partie, wenn der Stand fehlt oder kaputt ist', () => {
    const a = ablage(), vorher = spiel.speichern();
    expect(lade('2', spiel, a)).toEqual({ ok: false, grund: 'Dieser Speicherplatz ist leer.' });
    speichere('2', spiel, a);
    const [platz] = a.inhalt.keys();
    for (const kaputt of ['{kaputt', '{}', JSON.stringify({ stand: '{"version":1}' })]) {
      a.inhalt.set(platz, kaputt);
      expect(lade('2', spiel, a)).toMatchObject({ ok: false });
    }
    expect(spiel.speichern()).toBe(vorher);
    expect(spiel.lage().zeit.pause).toBe(false);
  });

  it('meldet einen vollen oder gesperrten Speicher als Text', () => {
    const zu: Ablage = { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } };
    expect(speichere('1', spiel, zu)).toMatch(/nicht geklappt/);
    expect(lade('1', spiel, zu)).toMatchObject({ ok: false });
  });
});

it('Die Schnittstelle greift nicht selbst auf den Browser zu', () => {
  const code = readFileSync('src/schnittstelle.ts', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  expect(code).not.toMatch(/document|window|localStorage|Math\.random|Date\b/);
});

describe('Der Browser verbietet das Speichern', () => {
  it('eine neue Partie beginnt trotzdem', () => {
    const vorher = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('gesperrt'); } });
    try {
      expect(() => hebeAuf()).not.toThrow();
      expect(neuesterPlatz()).toBeNull();
      expect(freierEigener()).toBeNull();
    } finally {
      if (vorher) Object.defineProperty(globalThis, 'localStorage', vorher); else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});
