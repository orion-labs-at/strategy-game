import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, bilanz, betriebstempo, fuehreAus, gewinnbremse, kauflaune, saldo, schritt, steuerfolgen, steuerProblem, type Partie } from '../src/logik';
import { neuesSpiel } from '../src/schnittstelle';
import { GRUPPENLISTE, type Gruppe } from '../src/werte/politik';
import { AUSGABENLISTE, STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from '../src/werte/steuern';
import { errichte, insel, testspieler } from './hilfen';

let p: Partie;
beforeEach(() => { p = insel(7); p.frei = true; });
const s = (x = p) => x.staaten[0];
/** Volle Lager, damit nur die Steuer den Unterschied macht */
const monate = (n: number, x = p): void => { for (let i = 0; i < n * 48; i++) { for (const w of ['nahrung', 'kohle', 'gueter'] as const) s(x).vorrat[w] = Math.max(s(x).vorrat[w], 100); schritt(x); } };
const kopie = (): Partie => JSON.parse(JSON.stringify(p));
/** Hebt oder senkt eine Steuer über die erlaubten Schritte bis zum Ziel und spielt danach weiter. */
function mitSatz(was: Steuer, satz: number, dauer = 14): Partie {
  const x = kopie();
  for (let i = 0; i < 40 && s(x).steuern[was] !== satz; i++) { fuehreAus(x, 0, { art: 'steuer', was, satz: s(x).steuern[was] + Math.sign(satz - s(x).steuern[was]) * STEUERREGEL.schritt }); monate(1, x); }
  expect(s(x).steuern[was]).toBe(satz);
  monate(dauer, x);
  return x;
}

describe('Steuern', () => {
  it('gelten 1950 mit ihrem üblichen Satz und ändern dann nichts an der Stimmung', () => {
    monate(1);
    for (const t of STEUERLISTE) { const w = steuerwerte(t); expect(s().steuern[t]).toBe(w.ueblich); expect(GRUPPENLISTE.flatMap(g => s().bezirke[0].gruende[g]).some(([x]) => x === w.hoch || x === w.tief)).toBe(false); }
  });

  it('gehen nur in Schritten, in Grenzen und mit Ruhezeit, und jede Ablehnung nennt den Grund', () => {
    const vorher = alsText(p);
    for (const [was, satz, muster] of [['lohn', 22, /Schritten von 5/], ['lohn', 50, /Über 45 %/], ['gewinn', 5, /Unter 10 %/], ['verbrauch', 10, /gilt schon/], ['luft', 10, /gibt es nicht/], ['lohn', NaN, /Schritten/]] as [Steuer, number, RegExp][]) {
      const e = fuehreAus(p, 0, { art: 'steuer', was, satz });
      expect(e, `${was} ${satz}`).toMatchObject({ ok: false, grund: expect.stringMatching(muster) });
      if (was in s().steuern) expect(steuerProblem(p, s(), was, satz)).toMatch(muster);
    }
    expect(alsText(p)).toBe(vorher);
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'lohn', satz: 25 })).toEqual({ ok: true });
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'lohn', satz: 30 })).toMatchObject({ ok: false, grund: expect.stringMatching(/in 3 Monaten/) });
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'gewinn', satz: 35 }).ok).toBe(true);
    monate(STEUERREGEL.ruhe);
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'lohn', satz: 30 }).ok).toBe(true);
  });

  it('treffen jede Gruppe spürbar und in die richtige Richtung', () => {
    // Wen eine hohe Steuer ärgert und wen sie höchstens am Rand berührt
    const erwartet: Record<Steuer, { hoch: number; tief: number; trifft: Gruppe[]; kaum: Gruppe[] }> = {
      lohn: { hoch: 40, tief: 5, trifft: ['arbeiter'], kaum: ['unternehmer'] }, gewinn: { hoch: 50, tief: 10, trifft: ['unternehmer'], kaum: ['bauern'] }, verbrauch: { hoch: 25, tief: 0, trifft: ['arbeiter', 'bauern', 'unternehmer'], kaum: [] },
    };
    monate(2);
    for (const was of STEUERLISTE) {
      const { hoch, tief, trifft, kaum } = erwartet[was], oben = s(mitSatz(was, hoch)).politik.stimmung, unten = s(mitSatz(was, tief)).politik.stimmung;
      for (const g of trifft) expect(unten[g] - oben[g], `${was} ${g}`).toBeGreaterThan(5);
      for (const g of kaum) expect(Math.abs(unten[g] - oben[g]), `${was} ${g}`).toBeLessThan(Math.min(...trifft.map(x => unten[x] - oben[x])) * 0.6);
    }
  });

  it('erschrecken am ersten Tag mehr als auf Dauer', () => {
    monate(6);
    const { arbeiter } = s().bezirke[0].stimmung, x = kopie();
    fuehreAus(x, 0, { art: 'steuer', was: 'lohn', satz: 25 });
    expect(s(x).bezirke[0].stimmung.arbeiter).toBeLessThan(arbeiter - 2);
    expect(s(x).bezirke[0].gruende.arbeiter.some(([t, w]) => t === 'Lohnsteuer erhöht' && w < 0)).toBe(true);
    monate(12, x);
    expect(s(x).bezirke[0].gruende.arbeiter.some(([t]) => t === 'Lohnsteuer erhöht')).toBe(false);
    expect(s(x).bezirke[0].gruende.arbeiter.some(([t, w]) => t === 'Hohe Lohnsteuer' && w < 0)).toBe(true);
  });

  it('bremsen von oben: Hohe Gewinnsteuer kostet Tempo, hohe Verbrauchsteuer Verkauf', () => {
    s().vorrat.holz = s().vorrat.stein = 300;
    s().vorrat.stahl = 300;
    const werk = errichte(p, 'stahlwerk'), hof = errichte(p, 'bauernhof'), tempo = betriebstempo(p, werk), langsam = betriebstempo(p, hof);
    s().steuern.gewinn = 60;
    expect(betriebstempo(p, werk) / tempo).toBeCloseTo(1 - gewinnbremse(60));
    expect(gewinnbremse(60)).toBeGreaterThan(0.1);
    expect(betriebstempo(p, hof)).toBe(langsam);
    s().steuern.gewinn = 30;
    monate(1);
    const normal = s().vormonat.ab.gueter;
    s().steuern.verbrauch = 25;
    monate(1);
    expect(s().vormonat.ab.gueter / normal).toBeCloseTo(kauflaune(25), 1);
    expect(kauflaune(25)).toBeLessThan(0.9);
    expect(bilanz(p, 0).ab.gueter).toBeGreaterThan(0);
  });
});

describe('Steuerfolgen', () => {
  it('sagen Einnahme und Stimmung voraus, ohne etwas zu ändern', { timeout: 30_000 }, () => {
    const { p: x } = testspieler(7, 24), vorher = alsText(x);
    for (const was of STEUERLISTE) {
      const { ueblich } = steuerwerte(was), satz = ueblich + 5, f = steuerfolgen(x, 0, was, satz);
      expect(f.einnahme, was).toBeGreaterThan(f.jetzt);
      expect(f.gruppen.length).toBeGreaterThan(0);
      const q: Partie = JSON.parse(vorher), alt = { ...q.staaten[0].politik.stimmung };
      expect(alsText(x)).toBe(vorher);
      expect(fuehreAus(q, 0, { art: 'steuer', was, satz }).ok).toBe(true);
      for (const { gruppe, sofort } of f.gruppen) expect(q.staaten[0].politik.stimmung[gruppe] - alt[gruppe], `${was} ${gruppe}`).toBeCloseTo(sofort);
      for (let i = 0; i < 48; i++) schritt(q);
      expect(q.staaten[0].vormonat.steuern[was] / f.einnahme, was).toBeGreaterThan(0.7);
      expect(q.staaten[0].vormonat.steuern[was] / f.einnahme, was).toBeLessThan(1.4);
    }
  });
});

describe('Haushalt', () => {
  it('geht im Monat ohne Bauten auf', () => {
    monate(1);
    const { geld } = s();
    monate(1);
    expect(s().geld - geld).toBeCloseTo(saldo(s().vormonat));
    for (const x of AUSGABENLISTE) expect(s().vormonat.ausgaben[x], x).toBeGreaterThanOrEqual(0);
  });

  it('steht fertig in der Schnittstelle: Zeilen, Summe und Saldo passen zusammen', () => {
    const spiel = neuesSpiel(7, undefined, 'europa');
    spiel.befehl({ art: 'pause', an: false });
    expect(spiel.befehl({ art: 'steuer', was: 'gewinn', satz: 35 })).toEqual({ ok: true });
    for (let i = 0; i < 48 * 2 + 4; i++) spiel.vergehe(0.25);
    const { steuern, einnahmen, ausgaben, saldo: rest } = spiel.politik().haushalt, summe = (z: { geld: number }[]) => z.reduce((n, x) => n + x.geld, 0);
    expect(steuern.map(x => [x.nr, x.satz, x.ruhe])).toEqual([['lohn', 20, 0], ['gewinn', 35, 1], ['verbrauch', 10, 0]]);
    // Beträge unter 5 Hundertsteln fehlen in den Zeilen.
    expect(Math.abs(summe(einnahmen) - summe(ausgaben) - rest)).toBeLessThan(0.3);
    expect(spiel.lage().staat.vormonat.geld).toBeCloseTo(rest);
    const probe = spiel.pruefeSteuer('verbrauch', 15);
    expect(probe).toMatchObject({ problem: null });
    expect(probe.mehr).toBeGreaterThan(0);
    expect(probe.folgen.map(f => f.text).join(' ')).toMatch(/Arbeiter −\d.*Bauern −\d.*Verkaufte Güter −6 %/);
    expect(spiel.pruefeSteuer('gewinn', 40).problem).toMatch(/gerade erst/);
  });
});

it('Überzogene Steuern verlieren die Wahl, die gewöhnliche Politik gewinnt sie', { timeout: 60_000 }, () => {
  const erste = (x: Partie) => x.meldungen.find(m => /^Wahl/.test(m.text))!.text;
  for (const sw of [1, 23]) {
    const teuer = testspieler(sw, 31, x => { for (const [was, max] of [['lohn', 40], ['gewinn', 50], ['verbrauch', 25]] as const) fuehreAus(x, 0, { art: 'steuer', was, satz: Math.min(max, x.staaten[0].steuern[was] + 5) }); }).p;
    expect(erste(teuer), `teuer ${sw}`).toMatch(/verloren/);
    expect(erste(testspieler(sw, 31).p), `üblich ${sw}`).toMatch(/gewonnen/);
  }
});
