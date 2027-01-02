import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, betriebstempo, dringendstes, fuehreAus, lage, landesanteil, monat, neuePartie, schritt, umfrage, ursachen, type Gebaeude, type Partie,
} from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { waehle } from '../src/logik/wahl';
import { neuesSpiel } from '../src/schnittstelle';
import { ANTEILE, BESUCH, GRUPPENLISTE, STREIK, WAHL } from '../src/werte/politik';
import { THEMEN } from '../src/werte/themen';
import { bauplatz, immerWeiter, insel, setzeStimmung, teile, testspieler, westlich } from './hilfen';

let p: Partie;
beforeEach(() => { p = insel(7); });
const s = (x = p) => x.staaten[0];
const monate = (n: number, jeMonat: () => void = () => {}, x = p): void => { for (let i = 0; i < n * 48; i++) { for (const w of ['nahrung', 'kohle'] as const) s(x).vorrat[w] = Math.max(s(x).vorrat[w], 100); if (i % 48 === 47) jeMonat(); immerWeiter(x); } };
const stelle = (typ: Gebaeude['typ'], west: boolean, n = 1): Gebaeude[] => Array.from({ length: n }, () => setzeGebaeude(p, 0, typ, bauplatz(p, typ, f => westlich(p, f) === west ? 0 : -999)));
const texte = (nr: number, g: (typeof GRUPPENLISTE)[number]) => ursachen(p, s())[nr][g].map(u => u.text);

describe('Stimmung je Bezirk', () => {
  it('ergibt gewichtet genau die Landeswerte', () => {
    teile(p, 30, 60);
    s().bezirke[1].anteile = { ...ANTEILE.Bayern };
    monate(4);
    const { bezirke, politik, einwohner } = s();
    expect(politik.zustimmung).toBeCloseTo(bezirke.reduce((n, b) => n + b.zustimmung * b.einwohner, 0) / einwohner);
    for (const b of bezirke) expect(b.zustimmung).toBeCloseTo(GRUPPENLISTE.reduce((n, g) => n + b.anteile[g] * b.stimmung[g], 0));
    for (const g of GRUPPENLISTE) {
      const gewicht = bezirke.map(b => b.einwohner * b.anteile[g]), alle = gewicht[0] + gewicht[1];
      expect(politik.stimmung[g]).toBeCloseTo((bezirke[0].stimmung[g] * gewicht[0] + bezirke[1].stimmung[g] * gewicht[1]) / alle);
      expect(landesanteil(s(), g)).toBeCloseTo(alle / einwohner);
    }
  });

  it('unterscheidet sich, wo die Lage sich unterscheidet', () => {
    teile(p, 40, 40);
    stelle('wohnhaus', true, 3); stelle('muehle', false, 3); stelle('holzfaeller', false, 3);
    monate(8);
    const [ost, west] = s().bezirke;
    expect(texte(1, 'arbeiter')).toContain('Arbeitslosigkeit');
    expect(texte(0, 'unternehmer')).toContain('Gut laufende Werke');
    expect(ost.stimmung.arbeiter).toBeGreaterThan(west.stimmung.arbeiter + 4);
    expect(ost.stimmung.unternehmer).toBeGreaterThan(west.stimmung.unternehmer + 4);
  });

  it('nennt jede Ursache mit Zahl, und jedes Thema sagt, was hilft', () => {
    teile(p, 40, 40);
    stelle('bauernhof', true);
    expect(texte(1, 'bauern')).toContain('Kein Käufer für das Getreide');
    // Ein Viehhof kauft Getreide als Futter, braucht aber selbst einen Käufer.
    stelle('viehhof', true);
    expect(texte(1, 'bauern')).not.toContain('Kein Käufer für das Getreide');
    expect(texte(1, 'bauern')).toContain('Kein Käufer für das Vieh');
    s().bezirke[1].suchende = 12;
    expect(texte(1, 'arbeiter')).toContain('Wohnungsnot');
    expect(texte(0, 'arbeiter')).not.toContain('Wohnungsnot');
    for (const b of ursachen(p, s())) for (const g of GRUPPENLISTE) for (const u of b[g]) { expect(Number.isFinite(u.wert), u.text).toBe(true); expect(THEMEN[u.thema].hilft.length).toBeGreaterThan(5); }
    // Der Schlachthof schafft Abhilfe.
    stelle('schlachthof', false);
    expect(texte(1, 'bauern')).not.toContain('Kein Käufer für das Vieh');
  });

  it('macht aus dem dringendsten Problem einen fertigen Satz', () => {
    teile(p, 40, 40);
    s().bezirke[1].name = 'Ruhrgebiet';
    s().bezirke[1].suchende = 30.4;
    stelle('muehle', true, 4); stelle('wohnhaus', true, 2); stelle('bauernhof', true, 2);
    const vorher = alsText(p), alle = ursachen(p, s());
    expect(dringendstes(p, s(), 1, alle)).toMatchObject({ thema: 'wohnungsnot', gruppe: 'arbeiter', text: '30 Menschen im Ruhrgebiet suchen eine Wohnung.' });
    s().hunger = 1;
    expect(dringendstes(p, s(), 1, ursachen(p, s()))).toMatchObject({ thema: 'hunger', text: 'Das Ruhrgebiet hungert.' });
    s().hunger = 0;
    expect(alsText(p)).toBe(vorher);
  });
});

describe('Besuch', () => {
  it('hebt nur dort die Stimmung, kostet Geld und braucht eine Pause', () => {
    teile(p, 40, 40);
    const [ost, west] = s().bezirke.map(b => ({ ...b.stimmung })), { geld } = s();
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 })).toEqual({ ok: true });
    for (const g of GRUPPENLISTE) { expect(s().bezirke[1].stimmung[g]).toBeCloseTo(west[g] + BESUCH.wirkung); expect(s().bezirke[0].stimmung[g]).toBe(ost[g]); }
    expect(s().geld).toBe(geld - BESUCH.kosten);
    expect(s().politik.zustimmung).toBeCloseTo(54 + BESUCH.wirkung / 2);
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 0 })).toMatchObject({ ok: false, grund: expect.stringMatching(/gerade erst zurück/) });
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 9 })).toMatchObject({ ok: false });
    monate(BESUCH.ruhe);
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 })).toMatchObject({ ok: false, grund: expect.stringMatching(/erst vor Kurzem in Westen/) });
    s().geld = 5;
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 0 })).toMatchObject({ ok: false, grund: 'Ein Besuch kostet 25 Geld. Es fehlt: 20 Geld.' });
  });

  it('wirkt in der Not kaum', () => {
    s().hunger = 0.5;
    const vorher = s().politik.zustimmung;
    fuehreAus(p, 0, { art: 'besuch', bezirk: 0 });
    expect(s().politik.zustimmung - vorher).toBeCloseTo(BESUCH.inNot);
  });
});

describe('Streik', () => {
  it('kündigt sich an und legt nur im eigenen Bezirk die Industrie lahm', () => {
    teile(p, 40, 40);
    const [ost] = stelle('stahlwerk', false), [west] = stelle('stahlwerk', true), [hof] = stelle('bauernhof', true);
    const elend = () => { setzeStimmung(p, 60, 0); setzeStimmung(p, { arbeiter: 5, bauern: 55, unternehmer: 40 }, 1); };
    for (let i = 0; i < 20 && !s().bezirke[1].streik; i++) monate(1, elend);
    const { streik } = s().bezirke[1], start = monat(p);
    expect(streik).toEqual({ gruppe: 'arbeiter', ab: start + STREIK.vorlauf, bis: start + STREIK.vorlauf + STREIK.monate });
    expect(p.meldungen.some(m => /Arbeiter in Westen drohen mit Streik in 2 Monaten/.test(m.text))).toBe(true);
    expect(s().bezirke[0].streik).toBeNull();
    const [o, w, h] = [ost, west, hof].map(g => betriebstempo(p, g));
    monate(STREIK.vorlauf, elend);
    expect(betriebstempo(p, west)).toBeLessThan(w * 0.5);
    expect(betriebstempo(p, ost)).toBeGreaterThan(o * 0.9);
    expect(betriebstempo(p, hof)).toBeGreaterThan(h * 0.5);
    expect(lage(p, west).text).toBe('Steht still: Streik in Westen');
    monate(STREIK.monate, elend);
    expect(betriebstempo(p, west)).toBeGreaterThan(w * 0.8);
    expect(p.meldungen.some(m => /Der Streik in Westen ist vorbei/.test(m.text))).toBe(true);
  });

  it('fällt aus, wenn die Stimmung vorher steigt', () => {
    s().bezirke[0].streik = { gruppe: 'arbeiter', ab: monat(p) + 2, bis: monat(p) + 5 };
    setzeStimmung(p, STREIK.abgewendetAb + 10);
    monate(1);
    expect(s().bezirke[0].streik).toBeNull();
    expect(p.meldungen.some(m => /abgewendet/.test(m.text))).toBe(true);
  });
});

describe('Wahl', () => {
  it('kündigt sich sechs Monate vorher mit Umfragen an', () => {
    s().politik.wahl = WAHL.wahlkampf + 2;
    monate(1);
    expect(umfrage(p, 0)).toBeNull();
    monate(1);
    expect(umfrage(p, 0)).toMatchObject({ in: WAHL.wahlkampf, noetig: 50, schwach: 0 });
    expect(p.meldungen.some(m => /In sechs Monaten wird gewählt/.test(m.text))).toBe(true);
  });

  it('merkt sich das Ergebnis jedes Bezirks, und große Bezirke zählen mehr', () => {
    teile(p, 20, 80);
    setzeStimmung(p, 70, 0); setzeStimmung(p, 40, 1);
    waehle(p, s());
    const { letzteWahl } = s().politik;
    expect(letzteWahl!.bezirke).toHaveLength(2);
    expect(letzteWahl!.bezirke[0]).toBeGreaterThan(65);
    expect(letzteWahl).toMatchObject({ gewonnen: false, monat: monat(p) });
    expect(letzteWahl!.anteil).toBeCloseTo(letzteWahl!.bezirke[0] * 0.2 + letzteWahl!.bezirke[1] * 0.8);
  });

  it('wird je nach Politik gewonnen oder verloren, und das Ende nennt die wahren Gründe', { timeout: 60_000 }, () => {
    // Nichts tun: Das Land hungert, und die Regierung fällt vor oder an der Wahl.
    const faul = neuePartie(7);
    for (let i = 0; i < 31 * 48 && !faul.ende; i++) schritt(faul);
    expect(faul.ende).not.toBeNull();
    expect(faul.ende!.gruende[0][0]).toBe('Hunger');
    expect(faul.ende!.text).toMatch(/Hunger/);
    const fleissig = testspieler(7, 31).p;
    expect(fleissig.staaten[0].politik.letzteWahl).toMatchObject({ gewonnen: true, monat: WAHL.erste });
  });
});

it('Die Schnittstelle zeigt Bezirke fertig zum Lesen', () => {
  const spiel = neuesSpiel(7, undefined, 'europa'), stand = JSON.parse(spiel.speichern()) as Partie;
  teile(stand, 30, 50);
  stand.staaten[0].politik.wahl = 4;
  stand.staaten[0].bezirke[1].streik = { gruppe: 'bauern', ab: 2, bis: 5 };
  expect(spiel.laden(JSON.stringify(stand))).toEqual({ ok: true });
  const { bezirke, umfrage: u, besuch, letzteWahl, gruppen } = spiel.politik();
  expect(bezirke.map(b => b.name)).toEqual(['Osten', 'Westen']);
  expect(bezirke[1]).toMatchObject({ nr: 1, einwohner: 50, streik: { gruppe: 'Bauern', in: 2, noch: 5, text: 'Bauern drohen mit Streik in 2 Monaten.' }, besuch: null });
  expect(bezirke[1].arbeitslose).toBeGreaterThan(25);
  expect(bezirke[1].problem!.text).toMatch(/in Westen/);
  expect(bezirke[1].gruppen.reduce((n, g) => n + g.anteil, 0)).toBeCloseTo(1);
  expect(gruppen.reduce((n, g) => n + g.anteil, 0)).toBeCloseTo(1);
  expect(u).toMatchObject({ in: 4, noetig: 50 });
  expect(besuch).toEqual({ kosten: BESUCH.kosten, wirkung: BESUCH.wirkung, sperre: 0, kuchen: true });
  expect(letzteWahl).toBeNull();
  expect(spiel.lage().staat.unruhe).toBe('streikDroht');
  expect(spiel.befehl({ art: 'besuch', bezirk: 1 })).toEqual({ ok: true });
  expect(spiel.politik().besuch.sperre).toBe(1);
});
