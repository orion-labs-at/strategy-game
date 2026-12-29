import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, fuehreAus, gebaeudeVon, landflaeche, neuland, pruefeBau, umkreis, FELDER, type Partie } from '../src/logik';
import { BAUMENUE, gebaeudeWerte } from '../src/werte/gebaeude';
import { GELAENDE } from '../src/werte/karte';
import { setzeGebaeude } from '../src/logik/bauen';
import { bauplatz, baue, errichte, gesamt, insel, nachbar, sekunden, vorpostenZumOel } from './hilfen';

let p: Partie;
beforeEach(() => { p = insel(7); nachbar(p); });
const suche = (f: (feld: number) => boolean) => Array.from({ length: FELDER }, (_, i) => i).find(f)!;
const grund = (typ: Parameters<typeof pruefeBau>[2], feld: number) => pruefeBau(p, 0, typ, feld).grund;

describe('Bauplatz prüfen', () => {
  it('bietet genau siebzehn Gebäude an', () => {
    expect(BAUMENUE.flatMap(g => g.typen).sort()).toEqual([
      'baeckerei', 'bauernhof', 'erzmine', 'fabrik', 'flusskraftwerk', 'holzfaeller', 'kraftwerk', 'lagerhaus', 'muehle', 'oelfoerderung', 'schlachthof', 'stahlwerk', 'steinbruch', 'viehhof', 'vorposten', 'wohnhaus', 'zeche',
    ]);
  });

  it('nennt zu jedem ungültigen Feld den passenden Grund', () => {
    expect(grund('wohnhaus', suche(f => p.gelaende[f] === GELAENDE.wasser))).toMatch(/Wasser/);
    expect(grund('wohnhaus', suche(f => p.besitz[f] === 0 && p.gelaende[f] === GELAENDE.gebirge))).toMatch(/Gebirge/);
    const fluss = suche(f => p.gelaende[f] === GELAENDE.fluss);
    p.besitz[fluss] = 0;
    expect(grund('wohnhaus', fluss)).toMatch(/Fluss/);
    expect(grund('wohnhaus', suche(f => p.besitz[f] === -1 && p.gelaende[f] === GELAENDE.gras))).toMatch(/gehört dir nicht/);
    expect(grund('wohnhaus', suche(f => p.besitz[f] === 1 && !p.bebaut[f] && p.gelaende[f] === GELAENDE.gras))).toMatch(/gehört dir nicht/);
    expect(grund('wohnhaus', p.gebaeude[p.staaten[0].sitz].feld)).toMatch(/schon ein Gebäude/);
    const neben = p.gebaeude[p.staaten[0].sitz].feld + 1;
    expect(grund('holzfaeller', neben)).toMatch(/Wald/);
    expect(grund('steinbruch', neben)).toMatch(/Gebirge/);
    expect(grund('erzmine', neben)).toMatch(/Erz/);
    expect(grund('oelfoerderung', neben)).toMatch(/Öl/);
    expect(grund('zeche', neben)).toMatch(/Kohle/);
    expect(grund('vorposten', neben)).toMatch(/Zu nah/);
  });

  it('nennt fehlendes Material und Geld mit Menge', () => {
    p.staaten[0].vorrat.holz = 3;
    p.staaten[0].geld = 0;
    const feld = bauplatz(p, 'wohnhaus');
    expect(grund('wohnhaus', feld)).toBe('Es fehlt: 2 Holz, 10 Geld.');
    const vorher = JSON.stringify(p);
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld })).toEqual({ ok: false, grund: 'Es fehlt: 2 Holz, 10 Geld.' });
    expect(JSON.stringify(p)).toBe(vorher);
  });

  it('verbietet Bauen auf Wegen und neben fremden Regeln für Bots und Spieler gleich', () => {
    const g = baue(p, 'holzfaeller');
    expect(g.pfad.length).toBeGreaterThan(2);
    expect(grund('wohnhaus', g.pfad[1])).toMatch(/Weg/);
    // Ein anderer Staat bekommt auf Spielerland denselben Bescheid.
    expect(pruefeBau(p, 1, 'wohnhaus', bauplatz(p, 'wohnhaus')).grund).toMatch(/gehört dir nicht/);
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'sitz', feld: bauplatz(p, 'wohnhaus') }).ok).toBe(false);
  });
});

describe('Vorschau', () => {
  it('kündigt an, wenn ein Neubau einem Bauernhof Land wegnimmt, und trifft den späteren Wert', () => {
    const hof = errichte(p, 'bauernhof');
    // Erst so viel zubauen, dass kein Grasland mehr übrig ist.
    p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = p.staaten[0].geld = 500;
    const nah = (f: number) => -Math.hypot(f % 60 - hof.feld % 60, Math.floor(f / 60) - Math.floor(hof.feld / 60));
    let angekuendigt = 0;
    for (let i = 0; i < 12; i++) {
      const feld = bauplatz(p, 'wohnhaus', nah), v = pruefeBau(p, 0, 'wohnhaus', feld);
      const s = v.schadet.find(x => x.gebaeude === hof.nr);
      const vorher = hof.ertrag;
      fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld });
      expect(hof.ertrag).toBe(s ? s.nachher : vorher);
      if (s) angekuendigt++;
    }
    expect(angekuendigt).toBeGreaterThan(2);
  });
});

describe('Baustelle', () => {
  it('zieht die Kosten sofort ab und baut erst, wenn Träger Material bringen', () => {
    const s = p.staaten[0], holz = s.vorrat.holz, geld = s.geld;
    const g = baue(p, 'wohnhaus', f => pruefeBau(p, 0, 'wohnhaus', f).pfad!.length);
    expect(s.vorrat.holz).toBe(holz - 5);
    expect(s.geld).toBe(geld - 10);
    sekunden(p, 1);
    expect(g.bau!.zeit).toBe(0);
    expect(Object.values(p.traeger).filter(t => t.heim === g.nr).length).toBeGreaterThan(0);
    sekunden(p, 60);
    expect(g.bau).toBeNull();
  });
});

describe('Bauzeit', () => {
  // Aus docs/REGELN.md, Abschnitt 3. Bewusst hier wiederholt, damit eine Abweichung auffällt.
  const MONATE = {
    wohnhaus: 1, bauernhof: 1, holzfaeller: 1, steinbruch: 2, lagerhaus: 2, vorposten: 2, muehle: 2, baeckerei: 2, viehhof: 2, schlachthof: 2,
    zeche: 3, erzmine: 3, oelfoerderung: 3, stahlwerk: 4, fabrik: 4,
  } as const;

  it('dauert ab vollständigem Material genau so lange wie in den Regeln', () => {
    for (const [typ, monate] of Object.entries(MONATE) as [keyof typeof MONATE, number][]) {
      const q = insel(7), feld = q.gebaeude[q.staaten[0].sitz].feld + 4;
      const g = setzeGebaeude(q, 0, typ, feld);
      g.bau = { offen: [], geliefert: 1, gesamt: 1, warten: 0, zeit: 0 };
      let schritte = 0;
      while (g.bau) { sekunden(q, 0.25); schritte++; }
      expect(schritte / 4 / 12, typ).toBe(monate);
    }
  });
});

describe('Brücken', () => {
  it('führt Wege nur dann über den Fluss, wenn es sein muss, und Träger liefern auch drüben', () => {
    p = insel(7);
    const istFluss = (f: number) => p.gelaende[f] === GELAENDE.fluss;
    // Das ganze Land gehört dem Spieler, damit nur das Gelände zählt.
    p.besitz = p.gelaende.map(g => g === GELAENDE.wasser ? -1 : 0);
    const drueben = suche(f => {
      const pfad = pruefeBau(p, 0, 'wohnhaus', f).pfad;
      return !!pfad && pfad.some(istFluss);
    });
    const nah = p.gebaeude[p.staaten[0].sitz].feld + 5;
    expect(pruefeBau(p, 0, 'wohnhaus', nah).pfad!.some(istFluss)).toBe(false);
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld: drueben }).ok).toBe(true);
    const g = p.gebaeude[p.bebaut[drueben]];
    expect(g.pfad.filter(istFluss).every(f => p.weg[f] === 1)).toBe(true);
    for (let i = 0; g.bau && i < 200; i++) sekunden(p, 1);
    expect(g.bau).toBeNull();
  });
});

describe('Vorposten und Lagerhaus', () => {
  it('erweitert das Gebiet erst, wenn der Vorposten fertig ist', () => {
    const vorher = landflaeche(p, 0);
    const g = baue(p, 'vorposten', f => pruefeBau(p, 0, 'vorposten', f).pfad!.length);
    expect(landflaeche(p, 0)).toBe(vorher);
    while (g.bau) sekunden(p, 1);
    expect(landflaeche(p, 0)).toBeGreaterThan(vorher + 10);
    umkreis(g.feld, 1.5, f => { if (p.gelaende[f]) expect(p.besitz[f]).toBe(0); });
    expect(p.meldungen.at(-1)!.text).toMatch(/Dein Gebiet wächst um \d+ Felder/);
  });

  it('nimmt anderen Staaten kein Land weg', () => {
    const fremd = p.besitz.map((b, f) => b > 0 ? f : -1).filter(f => f >= 0);
    errichte(p, 'vorposten', f => pruefeBau(p, 0, 'vorposten', f).pfad!.length);
    expect(fremd.every(f => p.besitz[f] > 0)).toBe(true);
  });

  it('verkürzt mit einem Lagerhaus den Weg des Holzfällers', () => {
    const h = errichte(p, 'holzfaeller', f => pruefeBau(p, 0, 'holzfaeller', f).pfad!.length);
    const vorher = h.pfad.length;
    const nah = (f: number) => -Math.hypot(f % 60 - h.feld % 60, Math.floor(f / 60) - Math.floor(h.feld / 60));
    const lager = errichte(p, 'lagerhaus', nah);
    expect(h.pfad.length).toBeLessThan(vorher);
    expect(h.pfad.at(-1)).toBe(lager.feld);
  });
});

it('lässt den letzten Zugang zu einem Lager frei', () => {
  const s = p.staaten[0], sitz = p.gebaeude[s.sitz].feld;
  s.geld = 999; s.vorrat.holz = s.vorrat.stein = 200;
  const ergebnisse = [1, -1, 60, -60].map(d => fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld: sitz + d }));
  expect(ergebnisse.filter(e => e.ok).length).toBeLessThan(4);
  expect(ergebnisse.some(e => !e.ok && e.grund === 'Das versperrt den letzten Zugang zum Lager. Lass eine Lücke für den Weg.' || !e.ok && e.grund === 'Hier verläuft ein Weg.')).toBe(true);
  expect(fuehreAus(p, 0, { art: 'bauen', typ: 'wohnhaus', feld: bauplatz(p, 'wohnhaus') }).ok).toBe(true);
});

it('lässt auch dann einen Weg nach draußen, wenn alles dicht an dicht am Regierungssitz steht', () => {
  p.staaten[0].geld = 9999; p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = 9999;
  // Immer der Platz mit dem kürzesten Weg: So baut, wer es besonders eng mag.
  for (let i = 0; i < 25; i++) baue(p, 'wohnhaus');
  const wald = bauplatz(p, 'holzfaeller', f => pruefeBau(p, 0, 'holzfaeller', f).pfad!.length);
  expect(pruefeBau(p, 0, 'holzfaeller', wald).pfad!.length).toBeGreaterThan(5);
});

describe('Abriss', () => {
  it('gibt bei einer frischen Baustelle das ganze Material zurück', () => {
    const vorher = { ...p.staaten[0].vorrat };
    const g = baue(p, 'stahlwerk', f => pruefeBau(p, 0, 'stahlwerk', f).pfad!.length);
    sekunden(p, 2);
    expect(g.bau!.offen.length).toBeGreaterThan(0);
    expect(g.bau!.geliefert).toBe(0);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr }).ok).toBe(true);
    sekunden(p, 30);
    expect(Object.keys(p.traeger)).toHaveLength(0);
    expect(p.staaten[0].vorrat.holz).toBe(vorher.holz);
    expect(p.staaten[0].vorrat.stein).toBe(vorher.stein);
    expect(p.weg.includes(1)).toBe(false);
  });

  it('bringt bei fertigen Gebäuden die Hälfte per Träger zurück', () => {
    const g = errichte(p, 'wohnhaus'), holz = p.staaten[0].vorrat.holz;
    sekunden(p, 20);
    fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr });
    expect(p.staaten[0].vorrat.holz).toBe(holz);
    sekunden(p, 20);
    expect(p.staaten[0].vorrat.holz).toBe(holz + 2);
  });

  it('lehnt ab, wenn andere Gebäude das Gebiet verlören, und verändert dabei nichts', () => {
    p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = 200;
    const sitz = p.gebaeude[p.staaten[0].sitz].feld;
    const weit = (f: number) => Math.hypot(f % 60 - sitz % 60, Math.floor(f / 60) - Math.floor(sitz / 60));
    const v = errichte(p, 'vorposten', weit);
    errichte(p, 'wohnhaus', weit);
    const vorher = JSON.stringify(p);
    const e = fuehreAus(p, 0, { art: 'abreissen', gebaeude: v.nr });
    expect(e.ok).toBe(false);
    expect(!e.ok && e.grund).toMatch(/außerhalb deines Gebiets/);
    expect(JSON.stringify(p)).toBe(vorher);
  });

  it('schützt Regierungssitz und fremde Gebäude', () => {
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: p.staaten[0].sitz }).ok).toBe(false);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: p.staaten[1].sitz }).ok).toBe(false);
  });

  it('lässt nach dem Abriss eines Lagers keine Ware verschwinden', () => {
    p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = 200;
    const h = errichte(p, 'holzfaeller', f => pruefeBau(p, 0, 'holzfaeller', f).pfad!.length);
    const nah = (f: number) => -Math.hypot(f % 60 - h.feld % 60, Math.floor(f / 60) - Math.floor(h.feld / 60));
    const lager = errichte(p, 'lagerhaus', nah);
    while (!Object.values(p.traeger).some(t => t.heim === h.nr && t.zumLager && t.lager === lager.nr)) sekunden(p, 0.25);
    const vorher = gesamt(p, 'holz');
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: lager.nr }).ok).toBe(true);
    // Hälfte von 8 Holz kommt zurück, sonst ändert sich nichts.
    expect(gesamt(p, 'holz')).toBe(vorher + 4);
    sekunden(p, 0.25);
    const t = Object.values(p.traeger).find(x => x.heim === h.nr)!;
    expect(gebaeudeVon(p, 0).some(g => g.nr === t.lager && gebaeudeWerte(g.typ).lager)).toBe(true);
  });
});

describe('Vorschau für Vorposten', () => {
  it('sagt das neue Land richtig voraus und ändert dabei nichts', () => {
    p = insel(7);
    const feld = vorpostenZumOel(p), vorher = alsText(p);
    const n = neuland(p, 0, 'vorposten', feld);
    expect(alsText(p)).toBe(vorher);
    expect(n.vorkommen).toContainEqual({ ware: 'oel', erreichbar: true });

    const alt = [...p.besitz];
    errichte(p, 'vorposten', f => f === feld ? 1 : 0);
    const dazu = p.besitz.flatMap((b, f) => b === 0 && alt[f] !== 0 ? [f] : []);
    expect(dazu).toEqual(n.felder);
  });

  it('warnt, wenn das Öl hinter Gebirge liegt', () => {
    p = insel(7);
    const feld = vorpostenZumOel(p);
    // Ein Ring aus Gebirge um das Öl macht es unerreichbar, sichtbar bleibt es trotzdem.
    p.rohstoff.forEach((r, f) => { if (r === 2) umkreis(f, 3, j => { if (p.rohstoff[j] !== 2 && j !== feld && p.besitz[j] !== 0) p.gelaende[j] = GELAENDE.gebirge; }); });
    p.rohstoff.forEach((r, f) => { if (r === 2) p.gelaende[f] = GELAENDE.gebirge; });
    expect(neuland(p, 0, 'vorposten', feld).vorkommen).toContainEqual({ ware: 'oel', erreichbar: false });
  });
});
