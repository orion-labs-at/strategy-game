import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, ausText, beziehung, fuehreAus, hauptstadt, neben, neuePartie, profilProblem, profilVon, projektHindernis, projektwerte, regionenVon, regionErtrag, routen, schritt,
  strom, vertraegeVon, weltform, weltstaaten, wahlProblem, zielauswahl, type Partie,
} from '../src/logik';
import { handelsmonat } from '../src/logik/handel';
import { regionenMonat } from '../src/logik/regionen';
import { seewege } from '../src/logik/weltform';
import { EREIGNISLISTE, ereigniswerte } from '../src/werte/ereignisse';
import { GRUNDPREIS } from '../src/werte/handel';
import { STUFEN } from '../src/werte/regionen';
import { WARENLISTE } from '../src/werte/waren';
import { LAENDER, OFFEN, REGIONEN, STAERKENLISTE, STAERKEREGEL } from '../src/werte/welt';
import { ZIELE } from '../src/werte/ziele';
import { errichte, insel } from './hilfen';

let p: Partie;
beforeEach(() => { p = neuePartie(7); });
const monate = (q: Partie, n: number) => { for (let i = 0; i < n * 48; i++) schritt(q); };
const region = (name: string) => REGIONEN.findIndex(r => r.name === name);
const reich = (q: Partie, nr = 0) => { const s = q.staaten[nr]; s.geld = 5000; for (const w of WARENLISTE) s.vorrat[w] = 400; return s; };

describe('Weltkarte', () => {
  it('zeigt 36 Staaten, acht davon mit offenen Grenzen und fairen Stärken', () => {
    expect(Object.keys(LAENDER)).toHaveLength(36);
    expect(weltstaaten(p).map(s => s.profil.land).sort()).toEqual([...OFFEN].sort());
    for (const l of OFFEN) expect(STAERKENLISTE.reduce((n, k) => n + LAENDER[l].staerken[k], 0), l).toBe(STAERKEREGEL.punkte);
    expect(new Set(REGIONEN.map(r => r.name)).size).toBe(REGIONEN.length);
  });

  it('gibt jeder Region ein zusammenhängendes Stück Land', () => {
    const { zellen, nachbarn, kueste } = weltform(), groesse = new Array<number>(REGIONEN.length).fill(0);
    for (const z of zellen) if (z >= 0) groesse[z]++;
    groesse.forEach((n, i) => expect(n, REGIONEN[i].name).toBeGreaterThan(60));
    nachbarn.forEach((liste, i) => { for (const j of liste) expect(nachbarn[j]).toContain(i); expect(liste.length > 0 || kueste[i], REGIONEN[i].name).toBe(true); });
  });

  it('verbindet alle acht Hauptstädte', () => {
    const wege = routen(p);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (a !== b) {
      expect(wege[a][b], `${a}-${b}`).not.toBeNull();
      expect(wege[a][b]!.weg[0]).toBe(hauptstadt(p.staaten[a]));
      expect(wege[a][b]!.weg.at(-1)).toBe(hauptstadt(p.staaten[b]));
    }
    expect(neben(region('Rheinland'), region('Ruhrgebiet'))).toBe(true);
  });

  it('hält Meerengen offen und trennt Inseln vom Festland', () => {
    const { nachbarn, kueste } = weltform();
    // Aus Ostsee und Schwarzem Meer führt ein Seeweg bis in den Atlantik.
    for (const [a, b] of [['Schwarzmeerküste', 'Portugal'], ['Leningrad', 'Bretagne'], ['Pommern', 'Provence'], ['Nordrussland', 'Schottland']]) expect(seewege(region(a)).has(region(b)), `${a}-${b}`).toBe(true);
    for (const n of ['Schottland', 'Nordengland', 'London']) expect(nachbarn[region(n)].every(i => REGIONEN[i].land === 'grossbritannien'), n).toBe(true);
    for (const n of ['Tirol', 'Schwaben', 'Schweiz', 'Tschechoslowakei', 'Weißrussland']) expect(kueste[region(n)], n).toBe(false);
  });
});

describe('Regionen', () => {
  it('bauen gegen Geld und Waren, lehnen mit deutschem Grund ab und verändern dabei nichts', () => {
    const i = region('Ruhrgebiet'), vorher = alsText(p);
    p.staaten[0].geld = 0;
    const arm = alsText(p);
    expect(fuehreAus(p, 0, { art: 'projekt', region: i, was: 'strasse' })).toMatchObject({ ok: false, grund: expect.stringMatching(/^Es fehlt: .*Geld\.$/) });
    expect(alsText(p)).toBe(arm);
    p = (ausText(vorher) as { partie: Partie }).partie;
    const s = reich(p), w = projektwerte(p, i, 'strasse');
    expect(fuehreAus(p, 0, { art: 'projekt', region: i, was: 'strasse' }).ok).toBe(true);
    expect(s.geld).toBe(5000 - w.geld);
    expect(fuehreAus(p, 0, { art: 'projekt', region: i, was: 'schule' })).toMatchObject({ ok: false });
    expect(fuehreAus(p, 0, { art: 'projekt', region: region('Moskau'), was: 'strasse' })).toEqual({ ok: false, grund: 'Diese Region gehört dir nicht.' });
    monate(p, w.monate + 1);
    expect(p.regionen[i].verkehr).toBe(1);
  });

  it('steigen erst mit Straße, Schule und Bahn weiter auf', () => {
    const i = region('Schwaben'), r = p.regionen[i];
    r.stufe = 1; r.verkehr = 0;
    expect(projektHindernis(p, 0, i, 'stufe')).toBe('Erst braucht es eine Straße.');
    r.verkehr = 1;
    expect(projektHindernis(p, 0, i, 'stufe')).toBeNull();
    r.stufe = 3;
    expect(projektHindernis(p, 0, i, 'stufe')).toBe('Erst braucht es eine Bahn.');
    r.verkehr = 2;
    expect(projektHindernis(p, 0, i, 'stufe')).toBe('Erst braucht es Schulen.');
    r.stufe = 5;
    expect(projektHindernis(p, 0, i, 'stufe')).toBe('Höher geht es nicht.');
    expect(projektHindernis(p, 0, region('Rheinland'), 'stufe')).toBe('Die Hauptstadt wächst Haus für Haus.');
  });

  it('bringen mit jeder Stufe und besserem Verkehr mehr', () => {
    const i = region('Schwaben'), r = p.regionen[i];
    let vorher = 0;
    for (let stufe = 1; stufe <= STUFEN.length; stufe++) { r.stufe = stufe; const n = regionErtrag(p, i, 1).zu.getreide!; expect(n).toBeGreaterThan(vorher); vorher = n; }
    r.verkehr = 2;
    expect(regionErtrag(p, i, 1).zu.getreide!).toBeGreaterThan(vorher);
  });

  it('zahlen schlecht versorgt weniger Abgaben', () => {
    const s = p.staaten[0], q = (ausText(alsText(p)) as { partie: Partie }).partie, t = q.staaten[0];
    for (const x of [p, q]) for (const r of x.regionen) r.stufe = 3;
    for (const w of WARENLISTE) { s.vorrat[w] = 100; t.vorrat[w] = 0; }
    const vorher = s.geld;
    regionenMonat(p, s); regionenMonat(q, t);
    expect(s.geld).toBeGreaterThan(vorher);
    expect(t.buch.regionen).toBeLessThan(s.buch.regionen);
    for (const w of WARENLISTE) expect(t.vorrat[w]).toBeGreaterThanOrEqual(0);
  });
});

describe('Strom', () => {
  it('bremst Werke, wenn er fehlt, und ein Kraftwerk mit Kohle behebt das', () => {
    p = insel(7);
    const s = reich(p);
    for (let i = 0; i < 4; i++) { errichte(p, i % 2 ? 'fabrik' : 'stahlwerk'); reich(p); }
    const vorher = strom(p, 0);
    expect(vorher).toMatchObject({ erzeugt: 10, bedarf: 12 });
    expect(vorher.deckung).toBeCloseTo(10 / 12);
    errichte(p, 'kraftwerk');
    monate(p, 1);
    expect(strom(p, 0)).toMatchObject({ erzeugt: 20, deckung: 1 });
    s.vorrat.kohle = 0;
    for (const g of Object.values(p.gebaeude)) if (g.typ === 'kraftwerk') { g.eingang = {}; g.imGang = false; }
    expect(strom(p, 0).erzeugt).toBe(10);
  });
});

describe('Handel', () => {
  it('erfindet keine Ware und kein Geld zwischen zwei Staaten', () => {
    const [a, b] = [p.staaten[0], p.staaten[1]];
    for (const s of p.staaten) s.regeln = {};
    for (const s of [a, b]) reich(p, s.nr);
    a.regeln.holz = { art: 'verkaufen', schwelle: 380, preis: 0.3 };
    b.vorrat.holz = 0; b.regeln.holz = { art: 'kaufen', schwelle: 6, preis: 3 };
    const holz = a.vorrat.holz, geld = b.geld;
    handelsmonat(p);
    const strom = p.stroeme.find(x => x.von === 0 && x.an === 1 && x.ware === 'holz')!;
    expect(strom.menge).toBeGreaterThan(1);
    expect(b.vorrat.holz).toBeCloseTo(p.stroeme.filter(x => x.an === 1).reduce((n, x) => n + x.menge, 0));
    expect(a.vorrat.holz).toBeCloseTo(holz - p.stroeme.filter(x => x.von === 0).reduce((n, x) => n + x.menge, 0));
    expect(a.buch.handel).toBeGreaterThan(0);
    expect(b.geld).toBeCloseTo(geld + b.buch.handel);
    // Fracht zahlt der Käufer obendrauf.
    expect(-b.buch.handel).toBeGreaterThan(strom.menge * strom.preis);
  });

  it('verkauft nichts unter der Schwelle und nichts unter der Schmerzgrenze', () => {
    const s = p.staaten[0];
    s.vorrat.holz = 40;
    s.regeln = { holz: { art: 'verkaufen', schwelle: 40, preis: 0.5 } };
    handelsmonat(p);
    expect(s.vorrat.holz).toBe(40);
    s.vorrat.holz = 90; s.regeln = { holz: { art: 'verkaufen', schwelle: 40, preis: 2 } };
    p.markt.holz.preis = GRUNDPREIS.holz;
    handelsmonat(p);
    expect(s.vorrat.holz).toBe(90);
  });

  it('liefert Verträge jeden Monat, bessert das Verhältnis und lässt sie platzen, wenn nichts da ist', () => {
    const a = reich(p), b = reich(p, 1), vorher = beziehung(p, 0, 1);
    b.vorrat.nahrung = 0; b.regeln.nahrung = { art: 'kaufen', schwelle: 60, preis: 2 };
    for (const k of Object.keys(b.kern!.haeuser)) b.kern!.haeuser[k as keyof NonNullable<typeof b.kern>['haeuser']] = 0;
    const e = fuehreAus(p, 0, { art: 'vertrag', mit: 1, richtung: 'verkaufen', ware: 'nahrung', menge: 2, preis: p.markt.nahrung.preis * 0.95 });
    expect(e.ok ? '' : e.grund).toBe('');
    expect(vertraegeVon(p, 0)).toHaveLength(1);
    expect(beziehung(p, 0, 1)).toBeGreaterThan(vorher);
    handelsmonat(p);
    expect(p.stroeme.some(x => x.von === 0 && x.an === 1 && x.ware === 'nahrung' && x.menge === 2)).toBe(true);
    for (let i = 0; i < 6; i++) { a.vorrat.nahrung = 0; handelsmonat(p); }
    expect(vertraegeVon(p, 0)).toHaveLength(0);
    expect(p.meldungen.some(m => m.staat === 0 && /geplatzt/.test(m.text))).toBe(true);
  });

  it('nennt den Grund, wenn ein Staat einen Vertrag ablehnt', () => {
    reich(p);
    const e = fuehreAus(p, 0, { art: 'vertrag', mit: 2, richtung: 'kaufen', ware: 'stahl', menge: 20, preis: p.markt.stahl.preis });
    expect(e).toMatchObject({ ok: false, grund: expect.stringMatching(/lehnt ab: |Platz für/) });
  });
});

describe('Ereignisse, Ziele und Welt', () => {
  it('bieten immer eine Wahl, die nichts voraussetzt', () => {
    const s = p.staaten[0];
    s.geld = 0; for (const w of WARENLISTE) s.vorrat[w] = 0;
    for (const e of EREIGNISLISTE) {
      const { wahlen } = ereigniswerte(e);
      expect(wahlen.length, e).toBeGreaterThanOrEqual(2);
      expect(wahlen.length, e).toBeLessThanOrEqual(4);
      expect(wahlen.some(w => !wahlProblem(p, s, w)), e).toBe(e !== 'denkmal');
    }
  });

  it('wirken nach der Entscheidung und gelten nach der Bedenkzeit von selbst', () => {
    const s = reich(p);
    s.ereignis = { art: 'weltausstellung', bis: 99, bezirk: 0, ort: 'Brüssel', weil: [] };
    expect(fuehreAus(p, 0, { art: 'entscheide', wahl: 7 }).ok).toBe(false);
    expect(fuehreAus(p, 0, { art: 'entscheide', wahl: 2 }).ok).toBe(true);
    expect(s.geld).toBe(4910);
    expect(s.ansehen).toBe(12);
    expect(s.ereignis).toBeNull();
    s.ereignis = { art: 'weltausstellung', bis: 1, bezirk: 0, ort: 'Brüssel', weil: [] };
    monate(p, 1);
    expect(s.ereignis).toBeNull();
    expect(p.meldungen.some(m => /Du hast nicht entschieden/.test(m.text))).toBe(true);
  });

  it('belohnen ein erreichtes Staatsziel', () => {
    const s = reich(p);
    p.takt = s.zielAb * 48;
    const auswahl = zielauswahl(p, s);
    expect(auswahl).toHaveLength(3);
    expect(fuehreAus(p, 0, { art: 'staatsziel', was: auswahl[0] }).ok).toBe(true);
    expect(fuehreAus(p, 0, { art: 'staatsziel', was: auswahl[1] }).ok).toBe(false);
    s.ziel = { was: 'gueter', seit: 0, bis: 99, stand: 0 };
    s.zaehler.gueter = ZIELE.gueter.menge;
    const vorher = s.ansehen;
    monate(p, 1);
    expect(s.ziel).toBeNull();
    expect(s.ansehen).toBeGreaterThan(vorher);
  });
});

describe('Staatseditor', () => {
  it('prüft Name, Flagge und Punkte', () => {
    const gut = profilVon('oesterreich');
    expect(profilProblem(gut)).toBeNull();
    expect(profilProblem({ ...gut, name: ' ' })).toMatch(/Namen/);
    expect(profilProblem({ ...gut, name: 'Polen' })).toMatch(/anderer Staat/);
    expect(profilProblem({ ...gut, name: 'x'.repeat(19) })).toMatch(/zu lang/);
    expect(profilProblem({ ...gut, farbe: 'rot' })).toMatch(/Flagge/);
    expect(profilProblem({ ...gut, staerken: { ...gut.staerken, bildung: 4, industrie: 4 } })).toMatch(/zu viel/);
    expect(profilProblem({ ...gut, staerken: { ...gut.staerken, bildung: 5 } })).toMatch(/ungültig/);
  });

  it('übernimmt den eigenen Staat in Partie und Spielstand', () => {
    const profil = { ...profilVon('oesterreich'), name: ' Sonnenreich ', farbe: '#112233' };
    const q = neuePartie(5, profil), e = ausText(alsText(q));
    expect(q.staaten[0].profil).toMatchObject({ name: 'Sonnenreich', land: 'oesterreich', farbe: '#112233' });
    expect(q.staaten.map(s => s.profil.land).sort()).toEqual([...OFFEN].sort());
    expect(regionenVon(q, 0).map(i => REGIONEN[i].land)).toEqual(Array(4).fill('oesterreich'));
    expect(e.ok && e.partie.staaten[0].profil.name).toBe('Sonnenreich');
  });
});
