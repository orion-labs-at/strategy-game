import { beforeEach, describe, expect, it } from 'vitest';
import { abrissProblem, ausgabensumme, bilanz, fuehreAus, gebaeudeVon, lage, neuePartie, pruefeBau, schritt, standortProblem, wohnraum, FELDER, type Gebaeude, type Partie } from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { GEBAEUDE, gebaeudeWerte, KETTE, type GebaeudeTyp } from '../src/werte/gebaeude';
import { WARENLISTE, type Ware } from '../src/werte/waren';
import { HAUSHALT, START, VOLK } from '../src/werte/wirtschaft';
import { bauplatz, baue, errichte, gesamt, insel, sekunden } from './hilfen';

let p: Partie;
// Ohne Wahlen, damit lange Bauzeiten nicht in einer Niederlage enden.
beforeEach(() => { p = insel(7); p.frei = true; });
const s = () => p.staaten[0];
/** Genug zum Bauen. Lebensmittel und Kohle bleiben, wie sie sind. */
const baustoff = (): void => { s().geld = 2000; s().vorrat.holz = s().vorrat.stein = s().vorrat.stahl = 400; };
const leere = (...waren: Ware[]): void => { for (const w of waren) s().vorrat[w] = 0; };
const errichteAlle = (...typen: GebaeudeTyp[]): Gebaeude[] => typen.map(t => { baustoff(); s().vorrat.nahrung = Math.max(60, s().vorrat.nahrung); return errichte(p, t); });
/** Volle Leistung in Einheiten je Monat bei bestem Standort */
const jeMonat = (typ: GebaeudeTyp, richtung: 'eingang' | 'ausgang', ware: Ware): number => { const b = gebaeudeWerte(typ).betrieb!; return (b[richtung]?.[ware] ?? 0) * 12 / b.dauer; };

describe('Vom Acker zum Brot', () => {
  it('macht aus Getreide Mehl und aus Mehl Nahrung, jede Ware über das Lager', () => {
    baustoff();
    leere('getreide', 'mehl');
    s().vorrat.nahrung = 100;
    for (const t of ['bauernhof', 'bauernhof', 'muehle', 'baeckerei'] as const) baue(p, t);
    const erst: Partial<Record<Ware, number>> = {};
    for (let i = 0; i < 48 * 14; i++) { schritt(p); for (const w of ['getreide', 'mehl', 'nahrung'] as const) if (s().buch.zu[w]) erst[w] ??= p.takt; }
    expect(erst.getreide).toBeLessThan(erst.mehl!);
    expect(erst.mehl).toBeLessThan(erst.nahrung!);
  });

  it('ernährt mit einer Bäckerei spürbar viele Menschen', () => {
    errichteAlle('baeckerei');
    s().vorrat.mehl = 1000;
    sekunden(p, 12);
    let gebacken = 0;
    for (let i = 0; i < 10; i++) { sekunden(p, 12); gebacken += s().vormonat.zu.nahrung; }
    expect(gebacken / 10 / VOLK.nahrung).toBeGreaterThan(60);
  });

  it('lastet eine Mühle mit zwei bis drei Höfen und zwei Bäckereien aus', () => {
    const hoefe = jeMonat('muehle', 'eingang', 'getreide') / jeMonat('bauernhof', 'ausgang', 'getreide'), baecker = jeMonat('muehle', 'ausgang', 'mehl') / jeMonat('baeckerei', 'eingang', 'mehl');
    expect(hoefe).toBeGreaterThan(1.9);
    expect(hoefe).toBeLessThan(3);
    expect(baecker).toBeCloseTo(2, 0);
  });

  it('lässt sich mit dem Startvorrat sofort und vollständig bauen und verhindert den Hunger', () => {
    const kette = ['holzfaeller', 'bauernhof', 'bauernhof', 'muehle', 'baeckerei'] as const, q = p = insel(7);
    for (const w of WARENLISTE) expect(kette.reduce((n, t) => n + ((GEBAEUDE[t].kosten as Partial<Record<Ware, number>>)[w] ?? 0), 0), w).toBeLessThanOrEqual(START.vorrat[w]);
    expect(kette.reduce((n, t) => n + GEBAEUDE[t].geld, 0)).toBeLessThan(START.geld / 2);
    for (const t of kette) baue(q, t);
    for (let i = 0; i < 30; i++) { sekunden(q, 12); expect(q.staaten[0].hunger, `Monat ${i}`).toBe(0); }
    // Auch die Kasse trägt die Kette: Unterhalt frisst nicht mehr, als hereinkommt.
    expect(q.staaten[0].geld).toBeGreaterThan(HAUSHALT.unterhaltGebaeude);
  });
});

describe('Von der Weide in die Dose', () => {
  it('macht aus Getreide Vieh und aus Vieh Nahrung, ganz ohne Mühle und Bäckerei', () => {
    errichteAlle('viehhof', 'viehhof', 'schlachthof');
    leere('vieh', 'mehl');
    s().vorrat.getreide = 300; s().vorrat.nahrung = 100;
    let vieh = 0, nahrung = 0, futter = 0;
    for (let i = 0; i < 14; i++) { sekunden(p, 12); vieh += s().vormonat.zu.vieh; nahrung += s().vormonat.zu.nahrung; futter += s().vormonat.ab.getreide; }
    expect(vieh).toBeGreaterThan(20);
    expect(futter).toBeGreaterThan(0);
    expect(nahrung).toBeGreaterThan(20);
    expect(nahrung % 9).toBe(0);
  });
});

describe('Warenerhaltung', () => {
  it('lässt in allen Ketten nichts verschwinden und nichts von selbst entstehen', () => {
    s().regeln = {};
    errichteAlle('bauernhof', 'viehhof', 'muehle', 'baeckerei', 'schlachthof', 'zeche', 'erzmine', 'stahlwerk', 'fabrik');
    for (const w of WARENLISTE) s().vorrat[w] = 60;
    const betriebe = gebaeudeVon(p, 0).filter(g => gebaeudeWerte(g.typ).betrieb), gelaufen = new Set<GebaeudeTyp>();
    let stand = Object.fromEntries(WARENLISTE.map(w => [w, gesamt(p, w)])) as Record<Ware, number>;
    for (let i = 0; i < 48 * 20; i++) {
      const lief = betriebe.map(g => g.imGang), soll = { ...stand };
      schritt(p);
      betriebe.forEach((g, k) => {
        const b = gebaeudeWerte(g.typ).betrieb!;
        if (!lief[k] && g.imGang) for (const [w, n] of Object.entries(b.eingang ?? {})) soll[w as Ware] -= n;
        if (lief[k] && !g.imGang) { gelaufen.add(g.typ); for (const [w, n] of Object.entries(b.ausgang)) soll[w as Ware] += n; }
      });
      stand = Object.fromEntries(WARENLISTE.map(w => [w, gesamt(p, w)])) as Record<Ware, number>;
      // Zum Monatswechsel isst, heizt und kauft das Volk. Alles andere muss immer aufgehen.
      const volk: Ware[] = p.takt % 48 === 0 ? ['nahrung', 'kohle', 'gueter'] : [];
      for (const w of WARENLISTE) if (volk.includes(w)) expect(stand[w]).toBeLessThanOrEqual(soll[w] + 1e-6); else expect(stand[w], `${w} bei Schritt ${i}`).toBeCloseTo(soll[w], 6);
    }
    expect([...gelaufen].sort()).toEqual(['baeckerei', 'bauernhof', 'erzmine', 'fabrik', 'muehle', 'schlachthof', 'stahlwerk', 'viehhof', 'zeche']);
  });

  it('zählt in der Bilanz nur, was mit den vorhandenen Rohstoffen wirklich herauskommt', () => {
    errichteAlle('baeckerei');
    leere('mehl', 'getreide');
    expect(bilanz(p, 0).zu.nahrung).toBe(0);
    expect(bilanz(p, 0).voll.nahrung).toBeGreaterThan(5);
    s().vorrat.mehl = 100;
    expect(bilanz(p, 0).zu.nahrung).toBeCloseTo(bilanz(p, 0).voll.nahrung);
  });
});

describe('Engpässe', () => {
  it('nennt an jedem stehenden Haus die fehlende Ware', () => {
    const erwartet: [GebaeudeTyp, Ware][] = [['muehle', 'getreide'], ['baeckerei', 'mehl'], ['viehhof', 'getreide'], ['schlachthof', 'vieh'], ['stahlwerk', 'erz'], ['fabrik', 'stahl'], ['kraftwerk', 'kohle']];
    for (const [typ, ware] of erwartet) {
      const [g] = errichteAlle(typ);
      s().bezirke[0].streikAb = 1e9; // Ohne Kohle und Güter würde sonst irgendwann gestreikt.
      for (const w of WARENLISTE) if (w !== 'nahrung') s().vorrat[w] = 0;
      sekunden(p, 40);
      for (const w of WARENLISTE) if (w !== 'nahrung') s().vorrat[w] = 0;
      g.eingang = {}; g.ausgang = {}; g.imGang = false;
      expect(lage(p, g), typ).toMatchObject({ art: 'problem', fehlt: ware });
      expect(lage(p, g).text).toMatch(/Es fehlt/);
    }
  });

  it('nennt die Ware auch an Häusern, in denen gehungert oder gefroren wird', () => {
    const [g] = errichteAlle('wohnhaus');
    s().hunger = 0.5;
    expect(lage(p, g)).toMatchObject({ art: 'problem', fehlt: 'nahrung' });
    s().hunger = 0; s().kaelte = 0.5;
    expect(lage(p, g)).toMatchObject({ art: 'problem', fehlt: 'kohle' });
  });

  it('führt jede Ware einer Kette auf einen Betrieb zurück, den man bauen kann', () => {
    const quellen = new Set(KETTE.flatMap(t => Object.keys(gebaeudeWerte(t).betrieb!.ausgang)));
    expect(quellen).toEqual(new Set(WARENLISTE));
    // Erst die Rohstoffe, dann was daraus wird.
    KETTE.forEach((t, i) => { for (const w of Object.keys(gebaeudeWerte(t).betrieb!.eingang ?? {})) expect(KETTE.slice(0, i).some(v => w in gebaeudeWerte(v).betrieb!.ausgang), `${t} vor ${w}`).toBe(true); });
  });
});

describe('Trümmer', () => {
  /** Eine Ruine ein paar Felder neben dem Regierungssitz */
  const ruine = (): Gebaeude => setzeGebaeude(p, 0, 'ruine', bauplatz(p, 'wohnhaus', f => -Math.abs(pruefeBau(p, 0, 'wohnhaus', f).pfad!.length - 6)));

  it('versperren ihr Feld, bis sie geräumt sind', () => {
    const g = ruine(), feld = g.feld;
    expect(standortProblem(p, 0, 'wohnhaus', feld)).toBe('Hier liegen Trümmer. Räum sie zuerst weg.');
    expect(lage(p, g).text).toContain(`Räumen kostet ${GEBAEUDE.ruine.raeumen.geld} Geld`);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr })).toEqual({ ok: true });
    expect(p.gebaeude[g.nr]).toBeUndefined();
    expect(standortProblem(p, 0, 'wohnhaus', feld)).toBeNull();
  });

  it('kosten wenig Geld, und der Stein zählt erst, wenn ihn ein Träger ins Lager bringt', () => {
    const g = ruine(), { geld } = s(), { stein, stahl } = s().vorrat, { raeumen } = GEBAEUDE.ruine;
    fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr });
    expect(s().geld).toBe(geld - raeumen.geld);
    expect(s().vorrat.stein).toBe(stein);
    const [t] = Object.values(p.traeger);
    expect(t).toMatchObject({ zumLager: true, last: [{ ware: 'stein', menge: raeumen.bringt.stein }, { ware: 'stahl', menge: raeumen.bringt.stahl }] });
    sekunden(p, 11);
    expect(s().vorrat.stein).toBe(stein + raeumen.bringt.stein);
    expect(s().vorrat.stahl).toBe(stahl + raeumen.bringt.stahl);
    expect(p.traeger).toEqual({});
  });

  it('lehnt verständlich ab und ändert dabei nichts', () => {
    const g = ruine();
    s().geld = 2;
    const vorher = JSON.stringify(p);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: g.nr })).toEqual({ ok: false, grund: `Räumen kostet ${GEBAEUDE.ruine.raeumen.geld} Geld. Es fehlt: ${GEBAEUDE.ruine.raeumen.geld - 2} Geld.` });
    expect(JSON.stringify(p)).toBe(vorher);
    s().geld = 100;
    // Ringsum weitere Trümmer: Von außen nach innen räumen.
    const ringsum = [-61, -60, -59, -1, 1, 59, 60, 61].map(d => g.feld + d).filter(f => !p.bebaut[f]);
    for (const f of ringsum) setzeGebaeude(p, 0, 'ruine', f);
    expect(abrissProblem(p, 0, g.nr)).toMatch(/kein Weg.*Trümmer davor/);
  });

  it('lassen sich nicht bauen, kosten keinen Unterhalt und stören keinen Weg eines anderen Betriebs', () => {
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'ruine', feld: bauplatz(p, 'wohnhaus') })).toMatchObject({ ok: false });
    const q: Partie = JSON.parse(JSON.stringify(p));
    ruine();
    sekunden(p, 12); sekunden(q, 12);
    expect(ausgabensumme(s().vormonat, true)).toBe(ausgabensumme(q.staaten[0].vormonat, true));
    const g = errichte(p, 'holzfaeller');
    expect(g.pfad.every(f => f === g.feld || f === g.pfad.at(-1) || !p.bebaut[f])).toBe(true);
  });
});

describe('Rathaus und Markt', () => {
  it('ist ein festes Lager mit Wohnungen und verkürzt die Wege ringsum', () => {
    const wald = bauplatz(p, 'holzfaeller', f => pruefeBau(p, 0, 'holzfaeller', f).pfad!.length), weit = pruefeBau(p, 0, 'holzfaeller', wald).pfad!.length, platz = wohnraum(p, 0);
    const abstandZu = (f: number) => Math.hypot(f % 60 - wald % 60, Math.floor(f / 60) - Math.floor(wald / 60));
    const kern = setzeGebaeude(p, 0, 'stadtkern', bauplatz(p, 'wohnhaus', f => abstandZu(f) > 2 ? -abstandZu(f) : -99));
    expect(wohnraum(p, 0)).toBe(platz + GEBAEUDE.stadtkern.wohnraum);
    expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: kern.nr })).toEqual({ ok: false, grund: 'Das Rathaus bleibt stehen.' });
    expect(fuehreAus(p, 0, { art: 'bauen', typ: 'stadtkern', feld: bauplatz(p, 'wohnhaus') }).ok).toBe(false);
    const h = errichte(p, 'holzfaeller', f => f === wald ? 1 : 0), { holz } = s().vorrat;
    expect(h.pfad.length).toBeLessThan(weit);
    expect(h.pfad.at(-1)).toBe(kern.feld);
    sekunden(p, 40);
    expect(s().vorrat.holz).toBeGreaterThan(holz);
  });
});

describe('Rohstoffe der Heimatkarte', () => {
  it('bietet Kohle im Startgebiet, sodass die erste Zeche keinen Vorposten braucht', () => {
    for (const wert of [1, 7, 11, 23, 4711]) {
      const q = neuePartie(wert), g = bauplatz(q, 'zeche');
      expect(g, `Startwert ${wert}`).toBeGreaterThanOrEqual(0);
      expect(pruefeBau(q, 0, 'zeche', g).ertrag).toBeGreaterThan(0.6);
      expect(q.rohstoff.filter(r => r === 3).length).toBeLessThan(FELDER / 20);
    }
  });
});
