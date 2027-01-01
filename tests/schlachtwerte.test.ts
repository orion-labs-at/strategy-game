import { describe, expect, it } from 'vitest';
import { befiehl, neueSchlacht, schritt, type Schlacht } from '../src/logik/schlacht';
import { besprechung } from '../src/schlachtsicht';
import { sekunde } from '../src/logik/schlacht/lage';
import type { Seite } from '../src/werte/schlacht';
import { DREIWASSER, WIEN } from '../src/werte/schlachtstadt';
import { befehle, beobachte, reihe, siegquote, verluste, type Auffaellig } from './schlachthilfen';

/* Gemessen wird immer an festen Startwerten. Wer Werte oder den General ändert, sieht hier, was es am Spiel ändert. */
const N = 40, mittel = (l: readonly number[]): number => l.reduce((n, x) => n + x, 0) / (l.length || 1);
const gemerkt = new Map<string, Schlacht[]>();
const messe = (a: string, b = 'general', n = N): Schlacht[] => { const name = `${a}:${b}`; if (!gemerkt.has(name)) gemerkt.set(name, reihe(n, { a, b })); return gemerkt.get(name)!; };
const plaeneVon = (s: Seite): string[] => Object.keys(WIEN.plaene).filter(p => WIEN.plaene[p].seite === s);
/** Jeder Angriffsplan gegen jeden Verteidigungsplan, je `n` Gefechte. Siege des Angreifers in Prozent, eine Zeile je Angriffsplan */
const neunerfeld = (a: string, b: string, n: number, ab = 100): number[][] => plaeneVon(0).map((pa, i) => plaeneVon(1).map((pb, j) => siegquote(reihe(n, { a, b, plaene: [pa, pb] }, ab + (i * 3 + j) * n))));
const quote = (a: string, b = 'general', n = N): number => siegquote(messe(a, b, n));

describe('Stadtschlacht: Messwerte an 40 Startwerten', () => {
  it('General gegen General ist offen und dauert fünf bis acht Minuten', () => {
    const l = messe('general'), dauer = l.map(sekunde), quote = mittel(neunerfeld('general', 'general', 14).flat());
    expect(quote).toBeGreaterThanOrEqual(38);
    expect(quote).toBeLessThanOrEqual(60);
    expect(mittel(dauer)).toBeGreaterThan(330);
    expect(Math.max(...dauer)).toBeLessThanOrEqual(480);
    expect(Math.min(...dauer)).toBeGreaterThan(200);
    /* Es endet nicht immer gleich. */
    expect(new Set(l.map(k => `${k.ausgang!.sieger} ${k.ausgang!.durch}`)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(l.map(k => k.wende?.art)).size).toBeGreaterThanOrEqual(3);
  }, 120_000);
  it('Ein guter Plan gewinnt meist, frontal über die Brücke ohne Artillerie fast nie', () => {
    expect(quote('aussen')).toBeGreaterThanOrEqual(45);
    expect(quote('frontal')).toBeLessThanOrEqual(25);
    expect(quote('blind')).toBeLessThanOrEqual(25);
    expect(quote('beschuss')).toBeLessThanOrEqual(25);
  }, 180_000);
  it('Wer den vorgeschlagenen Plan mit rund zehn Befehlen nachspielt, hat eine gute Aussicht', () => {
    const l = messe('skizzeAussen');
    expect(siegquote(l)).toBeGreaterThanOrEqual(40);
    expect(siegquote(l)).toBeLessThanOrEqual(75);
    expect(mittel(l.map(k => befehle.get(k)!))).toBeLessThan(12);
    expect(besprechung(neueSchlacht({ startwert: 1, selbst: 0 }), 0).plan.id).toBe('aussen');
    expect(WIEN.plaene.aussen.trupps[0].etappen).toEqual(['hafen', 'werk', 'halle', 'dom']);
  }, 120_000);
  it('Wer immer nur „Nach Plan“ drückt, gewinnt den vorgeschlagenen Plan etwa jedes zweite Mal', () => {
    const l = reihe(N, { a: 'knopf', plaene: ['aussen', undefined] });
    expect(siegquote(l)).toBeGreaterThanOrEqual(40);
    expect(siegquote(l)).toBeLessThanOrEqual(75);
    /* Der Knopf ist kein Freifahrtschein: Über die Brücke scheitert er an einem, der sich in der Altstadt eingräbt. */
    expect(siegquote(reihe(20, { a: 'knopf', b: 'igel', plaene: ['bruecke', undefined] }))).toBeLessThan(30);
  }, 120_000);
  it('„Nach Plan“ taugt für alle drei Pläne, und keiner ist gegen jeden der beste', () => {
    const feld = neunerfeld('knopf', 'general', 24), bester = [0, 1, 2].map(j => feld.map(z => z[j]).indexOf(Math.max(...feld.map(z => z[j]))));
    feld.forEach((z, i) => { expect(mittel(z), plaeneVon(0)[i]).toBeGreaterThanOrEqual(30); expect(mittel(z), plaeneVon(0)[i]).toBeLessThanOrEqual(70); });
    expect(new Set(bester).size).toBeGreaterThan(1);
  }, 180_000);
  it('Verteidigen: Wer nach einem Klick zuschaut, verliert meist, wer vernünftig führt, hält die Stadt meist', () => {
    const haelt = (b: string): number => 100 - mittel(neunerfeld('general', b, 10).flat()), schaut = haelt('nichts'), fuehrt = haelt('fuehrt');
    expect(schaut).toBeGreaterThanOrEqual(20); expect(schaut).toBeLessThanOrEqual(48);
    expect(fuehrt).toBeGreaterThanOrEqual(57); expect(fuehrt).toBeLessThanOrEqual(85);
    expect(fuehrt - schaut).toBeGreaterThanOrEqual(20);
  }, 240_000);
  it('Wer nichts tut, verliert, auf beiden Seiten', () => {
    expect(quote('nichts')).toBe(0);
    expect(quote('general', 'nichts')).toBeGreaterThanOrEqual(60);
  }, 120_000);
  it('Keine Taktik ist immer die beste: Gegen jede gibt es eine Antwort', () => {
    /* Der gute Plan scheitert, wenn drüben jemand genau darauf wartet, und dann ist die Brücke frei. */
    expect(quote('aussen', 'sperre', 20)).toBeLessThan(40);
    expect(quote('mitte', 'sperre', 20)).toBeGreaterThan(70);
    expect(quote('mitte')).toBeLessThan(40);
    /* Alle vier in der Altstadt halten Brücke und Tor, aber nicht den Weg über den Bahnhof. */
    expect(quote('tor', 'igel', 20)).toBeLessThan(50);
    expect(quote('aussen', 'igel', 20)).toBeGreaterThan(70);
    /* Kein Plan des Generals steht für sich allein, weder zu gut noch zu schlecht. */
    neunerfeld('general', 'general', 8).forEach((z, i) => { expect(mittel(z), plaeneVon(0)[i]).toBeGreaterThan(25); expect(mittel(z), plaeneVon(0)[i]).toBeLessThan(75); });
  }, 240_000);
  it('Ein Rechenschritt dauert im Mittel unter einer Tausendstelsekunde', () => {
    const k = neueSchlacht({ startwert: 9 }); befiehl(k, 0, { art: 'los' });
    const los = performance.now(); let n = 0;
    while (k.phase === 'gefecht') { schritt(k); n++; }
    expect(n).toBeGreaterThan(800);
    expect((performance.now() - los) / n).toBeLessThan(1);
  });
});

/* Dieselben Regeln und dieselben Grenzen wie in Wien, aber andere Antworten: Der kurze Weg führt durch die Speicher, der lange über den Bahnhof und von der Seite über die Brücke. */
describe('Stadtschlacht: Messwerte für Dreiwasser', () => {
  const stadt = 'dreiwasser', plaene = (s: Seite): string[] => Object.keys(DREIWASSER.plaene).filter(p => DREIWASSER.plaene[p].seite === s);
  const feld = (a: string, b: string, n: number): number[][] => plaene(0).map((pa, i) => plaene(1).map((pb, j) => siegquote(reihe(n, { stadt, a, b, plaene: [pa, pb] }, 100 + (i * 3 + j) * n))));
  const quote = (a: string, b = 'general', n = 24): number => siegquote(reihe(n, { stadt, a, b }));
  it('General gegen General ist offen, und kein Plan steht für sich allein', () => {
    const zeilen = feld('general', 'general', 10), l = reihe(24, { stadt });
    expect(mittel(zeilen.flat())).toBeGreaterThanOrEqual(38); expect(mittel(zeilen.flat())).toBeLessThanOrEqual(60);
    zeilen.forEach((z, i) => { expect(mittel(z), plaene(0)[i]).toBeGreaterThan(25); expect(mittel(z), plaene(0)[i]).toBeLessThan(75); });
    expect(Math.max(...l.map(sekunde))).toBeLessThanOrEqual(480); expect(mittel(l.map(sekunde))).toBeGreaterThan(300); expect(new Set(l.map(k => `${k.ausgang!.sieger} ${k.ausgang!.durch}`)).size).toBeGreaterThanOrEqual(3); expect(new Set(l.map(k => k.wende?.art)).size).toBeGreaterThanOrEqual(3);
  }, 120_000);
  it('Frontal ohne Plan scheitert, ein guter Plan gewinnt meist', () => {
    for (const a of ['frontal', 'blind']) expect(quote(a), a).toBeLessThanOrEqual(25);
    /* Fünf Minuten beschießen und dann los, gemessen an je 100 Gefechten: 50, 17 und 5 % gegen die drei Verteidigungen. Weil hier kein Wasser im Weg ist, geht das öfter gut als in Wien, aber meist nicht. */
    expect(mittel(plaene(1).map(p => siegquote(reihe(16, { stadt, a: 'beschuss', plaene: [undefined, p] }))))).toBeLessThanOrEqual(35);
    expect(quote('aussen')).toBeGreaterThanOrEqual(45); const skizze = quote('skizzeAussen', 'general', 40); expect(skizze).toBeGreaterThanOrEqual(40); expect(skizze).toBeLessThanOrEqual(75);
  }, 120_000);
  it('„Nach Plan“ taugt für alle drei Pläne, und keiner ist gegen jeden der beste', () => {
    const zeilen = feld('knopf', 'general', 14), bester = [0, 1, 2].map(j => zeilen.map(z => z[j]).indexOf(Math.max(...zeilen.map(z => z[j]))));
    zeilen.forEach((z, i) => { expect(mittel(z), plaene(0)[i]).toBeGreaterThanOrEqual(30); expect(mittel(z), plaene(0)[i]).toBeLessThanOrEqual(70); });
    expect(new Set(bester).size).toBeGreaterThan(1);
  }, 120_000);
  it('Jeder Weg hat seine Antwort: Wer den Bahnhof sichert, hält die Speicher auf, aber nicht die Brücke', () => {
    const gegen = (a: string, plan: string): number => siegquote(reihe(20, { stadt, a, plaene: [undefined, plan] }));
    expect(gegen('aussen', 'bahn')).toBeLessThan(45); expect(gegen('tor', 'bahn')).toBeGreaterThan(55); expect(gegen('aussen', 'riegel')).toBeGreaterThan(55);
  }, 120_000);
  it('Verteidigen: Wer zuschaut, verliert meist, wer vernünftig führt, hält die Stadt meist', () => {
    const haelt = (b: string): number => 100 - mittel(feld('general', b, 7).flat()), schaut = haelt('nichts'), fuehrt = haelt('fuehrt');
    expect(schaut).toBeGreaterThanOrEqual(20); expect(schaut).toBeLessThanOrEqual(48); expect(fuehrt).toBeGreaterThanOrEqual(57); expect(fuehrt - schaut).toBeGreaterThanOrEqual(20);
  }, 120_000);
});

describe('Stadtschlacht: Der General wirkt nicht dumm', () => {
  const zaehle = (s: Seite): { je: Record<string, number>; alle: Auffaellig[]; entscheidungen: number } => {
    const alle: Auffaellig[] = []; let n = 0, zeit = 0;
    for (let i = 1; i <= 24; i++) { const b = beobachte(i, s); alle.push(...b.auffaellig); n += b.entscheidungen.length; zeit += sekunde(b.k); }
    const je: Record<string, number> = {};
    for (const a of alle) je[a.was] = (je[a.was] ?? 0) + 1 / 24;
    return { je, alle, entscheidungen: n / (zeit / 30) };
  };
  /* Grenzen je Gefecht für alle Verbände einer Seite zusammen, also für etwa fünf Verbände in sieben Minuten */
  for (const s of [0, 1] as const) it(`${s ? 'Verteidiger' : 'Angreifer'}: läuft kaum hin und her, steht nicht untätig im Feuer, stürmt nicht allein, sieht selten zu`, () => {
    const { je, alle, entscheidungen } = zaehle(s), liste = alle.map(a => `${a.startwert} ${a.sekunde} s ${a.verband} ${a.was}: ${a.mehr}`).join('\n');
    expect(je.untaetig ?? 0, liste).toBeLessThan(0.2);
    expect(je.allein ?? 0, liste).toBeLessThan(0.5);
    expect(je.pendelt ?? 0, liste).toBeLessThan(1.5);
    expect(je.zappelt ?? 0, liste).toBeLessThan(2);
    expect(je['schaut zu'] ?? 0, liste).toBeLessThan(1);
    /* Etwa jede halbe Minute gibt es für den Einzelnen etwas zu entscheiden, für die ganze Seite also mehrfach. */
    expect(entscheidungen).toBeGreaterThan(1);
    expect(entscheidungen).toBeLessThan(12);
  }, 120_000);
  it('Selbst führen lohnt sich, aber der General verheizt niemanden', () => {
    const siege = (l: Schlacht[]): number => mittel(l.filter(k => k.ausgang!.sieger === 0).map(k => verluste(k, 0)));
    expect(siege(messe('general')) / siege(messe('aussen'))).toBeLessThan(1.5);
  }, 120_000);
});
