import { afterEach, describe, expect, it, vi } from 'vitest';
import { alsText, ausText, monat, offenesWort, prognose, punkteText, teuerster, ursachen, wahlstand, type Partie, type Staat } from '../src/logik';
import { fuehle } from '../src/logik/stimmung';
import { Berater } from '../src/oberflaeche/berater';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { notlagen } from '../src/oberflaeche/notlage';
import { neuesSpiel } from '../src/schnittstelle';
import { sorge } from '../src/sorgensicht';
import { kabinett } from '../src/kabinettsicht';
import { ampel } from '../src/lagesicht';
import { landberatung } from '../src/weltsicht';
import { WUNSCH } from '../src/werte/amtszeit';
import { WAHL } from '../src/werte/politik';
import { regiere, westpartie } from './amtszeithilfen';
import { setzeStimmung } from './hilfen';
import { Element, seite } from './seite';

/* Eine Niederlage sieht man kommen: wegen eines gebrochenen Worts, auf lange Sicht und beim Umsturz. */

const VORHER = alsText(regiere(westpartie(2), 'KB', 26.1)), NACHHER = alsText(regiere(westpartie(2), 'KB', 36.1));
const lade = (text: string): [Partie, Staat] => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return [e.partie, e.partie.staaten[0]]; };
/** Nichts ist knapp, und niemand hält etwas versprochen. */
const satt = (s: Staat): void => { s.geld = 900; s.vorrat.nahrung = s.vorrat.kohle = 900; s.vormonat.steuern.lohn = 300; s.politik.versprechen = null; };

describe('Ein Versprechen, das du gerade brichst', () => {
  it('steht im Wahlstand, bevor es dich die Wahl kostet', () => {
    const [p, s] = lade(VORHER), m = monat(p), q = s.politik;
    satt(s); setzeStimmung(p, 53);
    q.wahl = m + 4; q.versprechen = { was: 'gueter', bis: m + 3, stand: 0, wahl: true }; q.gueter = 0.2;
    expect(offenesWort(p, s)).toMatchObject({ titel: 'Volle Regale', in: 3, kostet: 10 });
    expect(wahlstand(p, s)).toMatchObject({ fehlt: 0, dann: 43, text: 'Heute 53 %. Brichst du „Volle Regale“ in 3 Monaten, sind es 43 %.', sorge: { art: 'wort', zahl: -10 } });
    expect(sorge(p)).toMatchObject({ eilt: true, titel: 'Versprechen „Volle Regale“: sonst kostet es 10 Punkte bei allen', ziel: { art: 'staat', reiter: 'volk' } });
    // Wer es hält, hört nichts davon.
    q.gueter = 0.9;
    expect([offenesWort(p, s), wahlstand(p, s)!.sorge?.art]).not.toContain('wort');
  });
  it('zählt zu dem dazu, was ohnehin fehlt', () => {
    const [p, s] = lade(VORHER), m = monat(p), q = s.politik;
    satt(s); setzeStimmung(p, 46);
    q.wahl = m + 4; q.versprechen = { was: 'gueter', bis: m + 3, stand: 0, wahl: true }; q.gueter = 0.2;
    expect(wahlstand(p, s)!.text).toBe('Dir fehlen noch 4 Punkte zum Wahlsieg. Brichst du „Volle Regale“ in 3 Monaten, fehlen 14.');
  });
});

describe('Der frühe Hinweis nach dem ersten Wahlsieg', () => {
  it('kommt, sobald es heute nicht reichen würde, auch drei Jahre vor der Wahl, und nennt einen Schritt', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 45); s.politik.gueter = 0.2; s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab - 6;
    expect(s.politik.wahl - monat(p)).toBeGreaterThan(WAHL.rueckstandAb);
    expect(wahlstand(p, s)!.text).toBe('Wäre heute Wahl, würdest du verlieren. Es fehlen 5 Punkte.');
    expect(wahlstand(p, s)!.sorge).toMatchObject({ art: 'grund', wunsch: 'laeden', hilft: WUNSCH.laeden.hilft });
    const x = s.kabinett!.stuehle?.wirtschaft ?? null;
    if (x) x.aufgabe = null;
    const spiel = neuesSpiel(1);
    expect(spiel.laden(alsText(p))).toEqual({ ok: true });
    const rat = spiel.sorge()!;
    expect(rat).toMatchObject({ eilt: false, knopf: 'Zum Wunschzettel', gleich: { aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'laeden' } } });
    expect(rat.text).toContain('heute 20');
    // Ein Klick, und jemand kümmert sich. Danach steht da, wer.
    expect(spiel.befehl(rat.gleich!.aktion)).toEqual({ ok: true });
    expect([spiel.sorge()!.gleich, spiel.sorge()!.text]).toEqual([null, expect.stringContaining('kümmert sich darum.')]);
  });
  it('kommt auch, wenn es heute reicht, aber so nicht bleibt', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 54); s.politik.gueter = 0.1; s.amtszeit!.erste = monat(p);
    for (const b of s.bezirke) b.nachhall = [{ text: 'Wahlsieg', wert: { arbeiter: 3, bauern: 3, unternehmer: 3 } }];
    const { dann, gruende } = prognose(p, s, 12), stand = wahlstand(p, s)!;
    expect(dann).toBeLessThan(WAHL.noetig);
    expect(stand.text).toBe(`Heute 54 %. Bleibt alles so, sind es in einem Jahr rund ${stand.dann} %.`);
    expect(gruende[0].zahl).toBeLessThan(0);
    expect(sorge(p)!.titel).toMatch(/^Das kostet uns bald /);
  });
  it('bleibt vor der ersten Wahl aus, solange sie weit weg ist, und im freien Spiel', () => {
    const [p, s] = lade(VORHER);
    satt(s); setzeStimmung(p, 40); s.politik.wahl = monat(p) + 13;
    expect(wahlstand(p, s)).toBeNull();
    s.politik.wahl = monat(p) + 3; p.frei = true;
    expect(wahlstand(p, s)).toBeNull();
  });
});

it('rechnet voraus, was die Stimmung wirklich tut, wenn sich nichts ändert', () => {
  for (const wert of [35, 50, 65]) {
    const [p, s] = lade(VORHER), alle = ursachen(p, s);
    setzeStimmung(p, wert); s.politik.verlauf.push(s.politik.zustimmung);
    const { dann } = prognose(p, s, 12, alle);
    for (let i = 0; i < 12; i++) fuehle(p, s, alle);
    expect(Math.abs(s.politik.zustimmung - dann), `aus ${wert}`).toBeLessThan(2.5);
  }
});

describe('Der Umsturz', () => {
  it('steht über allem, was sonst noch eilt, am Tisch, bei der Beraterin und als Notruf', () => {
    const [p, s] = lade(NACHHER);
    setzeStimmung(p, 12); s.politik.gefahr = 2; s.geld = 0;
    expect(sorge(p)).toMatchObject({ zuerst: true, eilt: true, titel: 'Umsturz in 3 Monaten' });
    expect(sorge(p)!.text).toMatch(/^Nur 12 von 100 sind noch für dich\. Ab 20 ist die Gefahr vorbei\. Am teuersten ist „.+“\. .+/);
    expect(kabinett(p)!.drueckt).toBe('Umsturz in 3 Monaten. Nur 12 von 100 sind noch für dich. Ab 20 ist die Gefahr vorbei.');
    const spiel = neuesSpiel(1); spiel.laden(alsText(p));
    expect(notlagen(spiel.lage(), new Set())[0]).toMatchObject({ nr: 'umsturz', text: 'Die Leute wollen dich loswerden. Der Umsturz droht in 3 Monaten.', wert: 'stimmung' });
  });
});

it('sagt nie, dass es läuft, solange oben etwas rot ist, und ändert dabei nichts', () => {
  let rot = 0;
  regiere(westpartie(5), 'K', 40, p => {
    const vorher = alsText(p), offen = sorge(p);
    expect(alsText(p)).toBe(vorher);
    if (!ampel(p).some(a => a.zustand === 'schlecht')) return;
    rot++;
    expect(offen, `Monat ${monat(p)}`).not.toBeNull();
    expect([offen!.titel.length > 0, offen!.text.length > 0]).toEqual([true, true]);
  });
  expect(rot).toBeGreaterThan(5);
});

it('nennt im Büro immer den teuersten Grund mit Zahl, auch wenn es zum Sieg reicht', () => {
  const [p, s] = lade(NACHHER);
  satt(s); setzeStimmung(p, 75);
  const x = teuerster(p, s)!, [rat] = landberatung(p, []);
  expect(rat).toMatchObject({ text: `Das kostet uns ${punkteText(Math.max(1, -x.zahl))}: „${x.text}“`, grund: x.hilft });
  expect([punkteText(1), punkteText(4.4)]).toEqual(['einen Punkt', '4 Punkte']);
});

describe('Die Beraterin auf der Karte', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const blick = (p: Partie, mitreden: 'wenig' | 'normal'): Element => {
    vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); vi.stubGlobal('window', { addEventListener: () => {} });
    const spiel = neuesSpiel(1); spiel.laden(alsText(p));
    const l = { lage: spiel.lage(), spiel, kabinett: spiel.kabinett(), mitreden, entlastet: true, gedaempft: true, einstellungen: { berater: true }, ende: { offen: false }, menue: { offen: false }, verdeckt: false, satire: { spruch: null }, schlange: { bitte: () => 'ja' }, offeneFragen: () => [] };
    const b = new Berater(l as unknown as Leitstand);
    b.aktualisiere();
    return b.kasten as unknown as Element;
  };
  it('sagt auch bei „Wenig“ nicht, dass es läuft, wenn oben etwas rot ist', () => {
    for (const mitreden of ['wenig', 'normal'] as const) {
      const [p, s] = lade(NACHHER);
      satt(s); setzeStimmung(p, 70); s.politik.gueter = 0.9; s.politik.wahl = monat(p) + 8; s.vorrat.nahrung = 0;
      const kasten = blick(p, mitreden);
      expect([ampel(p).find(a => a.wert === 'versorgung')!.zustand, kasten.hidden, kasten.text.includes('Es läuft'), kasten.text.includes('Woran liegt es?')]).toEqual(['schlecht', false, false, true]);
    }
  });
  it('kommt mit dem frühen Hinweis von selbst zurück, wenn die Zustimmung auf eine Abwahl zuläuft', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 44);
    const kasten = blick(p, 'wenig');
    expect([kasten.hidden, kasten.text.includes('Wäre heute Wahl, würdest du verlieren.')]).toEqual([false, true]);
  });
});
