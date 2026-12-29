import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, ausText, briefVon, buendnisVon, fahrplan, fuehreAus, gegnerVon, groesse, hoehepunktVon, lagewerte, monat, neuePartie, profilVon, STAEDTE, vereinsort, zulauf, type Partie, type Schnapslauf, type Staat, type Vereinslauf,
} from '../src/logik';
import { chronik, leserbrief, zeitleiste } from '../src/lagesicht';
import { ereignisMonat } from '../src/logik/ereignisse';
import { beantworte, briefMonat } from '../src/logik/leserbriefe';
import { druckeEntscheidung } from '../src/logik/presse';
import { hatVerein } from '../src/logik/scherz';
import { gruendungsMonat, vereinMonat } from '../src/logik/vereine';
import { registerzeilen } from '../src/logik/verzierung';
import { neuesSpiel } from '../src/schnittstelle';
import { vereinsregister } from '../src/vereinssicht';
import { entscheidungen } from '../src/weltsicht';
import { anzeigenwerte } from '../src/werte/anzeigen';
import { EREIGNISLISTE, ereigniswerte, LAGEWERTE, type Lagewert } from '../src/werte/ereignisse';
import { BRIEFLISTE, briefwerte } from '../src/werte/leserbriefe';
import { GRUPPENLISTE, WAHL } from '../src/werte/politik';
import type { Vereinsart } from '../src/werte/scherz';
import { GROESSEN, REGISTER, SCHRUMPFT, VEREINE, VEREINSLISTE, VEREINSPAARE, VEREINSREGEL as R, WAECHST, WORTFUEHRER } from '../src/werte/vereine';
import { setzeStimmung } from './hilfen';

const MONAT = 96, AKTEN = EREIGNISLISTE.filter(e => ereigniswerte(e).verein), BRIEFE = BRIEFLISTE.filter(b => briefwerte(b).verein);
const land = (w: number): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
const stelle = (m: number): void => { p.takt = m * MONAT; };
const verein = (art: Vereinsart, stand = 50, mehr: Partial<Vereinslauf> = {}): Vereinslauf => ({ art, seit: 6, stand, vormonat: stand, ...mehr });
const kopie = (x: Partie): Partie => { const e = ausText(alsText(x)); if (!e.ok) throw new Error(e.grund); return e.partie; };
/** Gewicht der Gruppen bei der Wahl */
const ANTEIL = { arbeiter: 0.48, bauern: 0.29, unternehmer: 0.23 };
/** Spielt nur, was Vereine, Akten und Briefe am Monatswechsel tun. Das Land steht still. Gibt zurück, was auf den Tisch kam. */
function lauf(bis: number, antwort: { akte?: number; brief?: number } = {}, vorher?: (m: number) => void): { m: number; art: string }[] {
  const seen: { m: number; art: string }[] = [];
  let akte = s.ereignis, brief = s.brief;
  for (let m = monat(p) + 1; m <= bis; m++) {
    stelle(m); vorher?.(m); vereinMonat(p, s); ereignisMonat(p, s); gruendungsMonat(p, s); briefMonat(p, s);
    if (s.ereignis && s.ereignis !== akte) { seen.push({ m, art: s.ereignis.art }); s.geld = 5000; fuehreAus(p, 0, { art: 'entscheide', wahl: antwort.akte ?? 0 }); }
    if (s.brief && s.brief !== brief) { seen.push({ m, art: s.brief.art }); if (antwort.brief !== undefined) { s.geld = 5000; beantworte(s, antwort.brief); } }
    akte = s.ereignis; brief = s.brief;
  }
  return seen;
}
const vonVereinen = (x: { art: string }[]): string[] => x.map(y => y.art).filter(a => (AKTEN as string[]).includes(a) || (BRIEFE as string[]).includes(a));

let p: Partie, s: Staat;
beforeEach(() => { p = land(3); [s] = p.staaten; });

describe('Acht Vereine in vier Paaren', () => {
  it('haben je einen Gegner, einen Brief, eine eigene Akte und eine zusammen mit dem Gegner', () => {
    expect(VEREINSLISTE).toHaveLength(8); expect(VEREINSPAARE.flatMap(x => x.arten).sort()).toEqual([...VEREINSLISTE].sort());
    expect(BRIEFE).toHaveLength(8); expect(AKTEN).toHaveLength(12);
    for (const v of VEREINSLISTE) { expect(gegnerVon(gegnerVon(v)), v).toBe(v); expect(briefwerte(briefVon(v)).verein).toBe(v); expect(ereigniswerte(hoehepunktVon(v)).verein).toEqual([v]); expect(buendnisVon(v)).toBe(buendnisVon(gegnerVon(v))); }
    expect(new Set([...VEREINSLISTE.map(hoehepunktVon), ...VEREINSLISTE.map(buendnisVon)]).size).toBe(12);
  });

  it('stehen am Ende ihrer Listen, hinter den Schnapsideen und den gewöhnlichen Briefen. Die Stelle geht in den Würfel ein.', () => {
    expect(EREIGNISLISTE.slice(-AKTEN.length)).toEqual(AKTEN); expect(BRIEFLISTE.slice(-BRIEFE.length)).toEqual(BRIEFE);
    // Diese Stellen galten schon ohne Vereine. Rutscht eine, spielt jeder alte Startwert eine andere Partie.
    expect(EREIGNISLISTE.indexOf('suendenbock')).toBe(EREIGNISLISTE.length - AKTEN.length - 1); expect(EREIGNISLISTE.length - AKTEN.length).toBe(56);
    expect(BRIEFLISTE.indexOf('hauswand')).toBe(12); expect(BRIEFLISTE.length - BRIEFE.length).toBe(13);
  });

  it('sitzen in Städten der Karte, und dort steht auch ihre Akte', () => {
    for (const v of VEREINSLISTE) { const { stadt } = WORTFUEHRER[v]; expect(STAEDTE.some(x => x.name === stadt), v).toBe(true); expect(ereigniswerte(hoehepunktVon(v)).wo, v).toBe(vereinsort(p, v).bezirk); expect(ereigniswerte(buendnisVon(v)).wo).toBe(-1); }
  });

  it('kommen nur über ihren Verein, und der Brief trägt die Hand des Wortführers', () => {
    for (const e of AKTEN) expect(ereigniswerte(e), e).toMatchObject({ umfang: 'land', reift: null });
    for (const b of BRIEFE) expect(briefwerte(b).absender?.name, b).toBe(WORTFUEHRER[briefwerte(b).verein!].name);
  });

  it('wiegen wenig: Grenzen je Antwort, gewichtet höchstens ein Punkt, die erste Antwort kostet nichts und ärgert ein wenig', () => {
    const summe = (st: Partial<Record<(typeof GRUPPENLISTE)[number], number>> = {}): number => GRUPPENLISTE.reduce((x, g) => x + (st[g] ?? 0) * ANTEIL[g], 0);
    for (const b of BRIEFE) for (const a of briefwerte(b).antworten) {
      expect([WAECHST, SCHRUMPFT], `${b} ${a.name}`).toContain(a.stand); expect(Math.abs(a.geld ?? 0)).toBeLessThanOrEqual(12);
      for (const n of Object.values(a.stimmung)) expect(Math.abs(n)).toBeLessThanOrEqual(5);
    }
    for (const b of BRIEFE) expect(new Set(briefwerte(b).antworten.map(a => a.stand)).size, b).toBe(2);
    for (const e of AKTEN) ereigniswerte(e).wahlen.forEach(({ name, folgen: f }, i) => {
      const da = `${e}: ${name}`;
      expect(Math.abs(f.geld ?? 0), da).toBeLessThanOrEqual(20);
      for (const n of Object.values(f.stimmung ?? {})) expect(Math.abs(n), da).toBeLessThanOrEqual(5);
      expect(Math.abs(summe(f.stimmung)), da).toBeLessThanOrEqual(1);
      if (f.tempo) { expect(f.tempo.monate, da).toBeLessThanOrEqual(3); expect(Math.abs(f.tempo.mehr), da).toBeLessThanOrEqual(0.02); }
      expect(f.laufend, da).toBeUndefined();
      if (!i) { expect(f.geld ?? 0, da).toBe(0); expect(summe(f.stimmung), da).toBeLessThan(0); }
    });
  });
});

describe('Wachsen', () => {
  it('kommt aus der Lage, und wer keinen Anlass mehr hat, schrumpft', () => {
    const null0 = Object.fromEntries(Object.keys(LAGEWERTE).map(k => [k, 0])) as Record<Lagewert, number>;
    for (const v of VEREINSLISTE) {
      const { stark, schwach } = VEREINE[v];
      expect(zulauf(v, null0)).toEqual({ punkte: 0, grund: [] });
      expect(zulauf(v, { ...null0, [stark]: 1 }).punkte, v).toBeGreaterThan(zulauf(v, { ...null0, [schwach]: 1 }).punkte);
      expect(zulauf(v, { ...null0, [stark]: 1, [schwach]: 1 }).grund).toEqual([stark, schwach]);
    }
    s.vereine = [verein('apothekerin', 50)]; stelle(5); s.politik.zustimmung = 20;
    const l = lagewerte(p, s); expect(l.zuversicht + l.frost).toBe(0);
    vereinMonat(p, s);
    expect(s.vereine[0]).toMatchObject({ vormonat: 50, stand: 50 + R.zuwachs.ohneAnlass });
  });

  it('geht schneller, sobald der Gegner einen vollen Saal hat', () => {
    const um = (gegner: number): number => { s.vereine = [verein('geradelinie', 50, { brief: 7 }), verein('kreisdenker', gegner, { brief: 7 })]; stelle(8); vereinMonat(p, s); return s.vereine[0].stand - 50; };
    expect(um(R.protest.ab) - um(R.protest.ab - 1)).toBeCloseTo(R.protest.mehr);
  });

  it('bleibt in den Grenzen, und jede Größe hat ihren Namen', () => {
    s.vereine = [verein('geradelinie', 99, { brief: 7 }), verein('kreisdenker', R.von, { brief: 7 })]; stelle(12); s.nachspiel = [{ art: 'eisgang', ab: 13, bezirk: 1 }];
    for (let i = 0; i < 5; i++) vereinMonat(p, s);
    expect(s.vereine[0].stand).toBe(R.bis);
    expect([R.von, 24, 25, 45, 60, 100].map(n => groesse(n).name)).toEqual(['ein Stammtisch', 'ein Stammtisch', 'ein voller Saal', 'eine Halle', 'ein Marktplatz', 'ein Marktplatz']);
    expect(GROESSEN.find(g => g.unter > R.gross)!.name).toBe('ein Marktplatz');
  });
});

describe('Fahrplan', () => {
  it('Monat 6 der erste, Monat 12 sein Gegner, jeder mit Meldung und Eintrag in der Chronik', () => {
    const neu: number[] = [];
    s.ereignisAb = 99;
    lauf(14, {}, m => { if ((s.vereine?.length ?? 0) > neu.length) neu.push(m - 1); });
    expect(neu).toEqual([R.erster, R.zweiter]);
    const [a, b] = s.vereine!; expect(gegnerVon(a.art)).toBe(b.art);
    for (const v of s.vereine!) {
      expect(p.meldungen.some(m => m.text === VEREINE[v.art].gruendung), v.art).toBe(true); expect(hatVerein(s, v.art)).toBe(true);
      expect(chronik(p).find(c => c.text === VEREINE[v.art].gruendung)).toMatchObject({ art: 'verein', wichtig: false, ort: expect.any(String) });
    }
  });

  it('In einer Wahlperiode kommen höchstens zwei Briefe und eine Akte, ab Monat 27 ist Ruhe', () => {
    for (let w = 1; w <= 40; w++) for (const brief of [undefined, 0, 1]) {
      p = land(w); [s] = p.staaten;
      const kam = lauf(WAHL.erste - 1, { brief }).filter(x => vonVereinen([x]).length), akten = kam.filter(x => (AKTEN as string[]).includes(x.art));
      expect(akten.length, `${w}`).toBeLessThanOrEqual(1); expect(kam.length - akten.length).toBeLessThanOrEqual(2);
      for (const { m, art } of kam) expect(m, art).toBeLessThan(R.ruhe);
      expect(s.vereine!.length).toBeLessThanOrEqual(2); expect(s.vereine!.every(v => v.ende)).toBe(true);
    }
  });

  it('Sie nehmen nur vorhandene Plätze: gleich viele Akten und Briefe wie ohne Vereine', () => {
    const zahl = (ohne: boolean): number[] => { p = land(9); [s] = p.staaten; const seen = lauf(29, { brief: 0 }, () => { if (ohne) s.vereine = [...VEREINSLISTE.map(v => verein(v, 0, { ende: 'schlaeft' }))]; }), b = seen.filter(x => (BRIEFLISTE as string[]).includes(x.art)).length; return [seen.length - b, b]; };
    const [akten, briefe] = zahl(false), [akten0, briefe0] = zahl(true);
    expect(Math.abs(akten - akten0)).toBeLessThanOrEqual(1); expect(briefe).toBe(briefe0);
  });

  it('Nach einer gewonnenen Wahl kommt ein anderes Paar, gestreckt auf die längere Zeit, und vor der Wahl ist wieder Ruhe', () => {
    lauf(29);
    const erste = s.vereine!.map(v => v.art);
    s.politik.letzteWahl = { ...s.politik.letzteWahl!, monat: 30 }; s.politik.wahl = 30 + WAHL.alle;
    stelle(30); expect(fahrplan(p, s)).toEqual({ jetzt: 0, mal: WAHL.erste / WAHL.alle });
    stelle(54); expect(fahrplan(p, s).jetzt).toBeCloseTo(15);
    stelle(30);
    const kam = lauf(30 + WAHL.alle - 1), [c, d] = s.vereine!.slice(2);
    expect(s.vereine).toHaveLength(4); expect(gegnerVon(c.art)).toBe(d.art); expect(erste).not.toContain(c.art);
    // Ist gerade niemandem zum Lachen, wird später gegründet, nie früher.
    expect(c.seit).toBeGreaterThanOrEqual(30 + Math.ceil(R.erster / 0.625)); expect(d.seit).toBeGreaterThanOrEqual(30 + Math.ceil(R.zweiter / 0.625)); expect(d.seit).toBeLessThan(30 + R.spaetestens / 0.625);
    for (const { m, art } of kam.filter(x => vonVereinen([x]).length)) expect(m, art).toBeLessThan(30 + R.ruhe / 0.625);
    expect(vereinsregister(p)!.frueher).toEqual(erste.map(v => VEREINE[v].name));
  });

  it('Sind alle vier Paare durch, bleibt es dabei', () => {
    s.vereine = VEREINSLISTE.map(v => verein(v, 40, { ende: 'schlaeft' })); lauf(20);
    expect(s.vereine).toHaveLength(8);
  });

  it('Wer ohne Wahlen weiterregiert, hat trotzdem Perioden', () => {
    s.politik.wahl = 30; stelle(30); expect(fahrplan(p, s).jetzt).toBe(0); stelle(29 + WAHL.alle); expect(fahrplan(p, s).jetzt).toBeCloseTo(47 * 0.625); stelle(30 + WAHL.alle); expect(fahrplan(p, s).jetzt).toBe(0);
  });

  it('Nicht jede Partie beginnt mit demselben Paar', () => {
    const paare = new Set<string>();
    for (let w = 1; w <= 60; w++) { p = land(w); [s] = p.staaten; stelle(R.erster); gruendungsMonat(p, s); const [v] = s.vereine!; paare.add([v.art, gegnerVon(v.art)].sort().join()); }
    expect(paare.size).toBeGreaterThanOrEqual(2);
  });
});

describe('Brief, Höhepunkt und Bündnis', () => {
  const paar = (a: number, b: number): void => { s.vereine = [verein('kreisdenker', a, { brief: 9 }), verein('geradelinie', b, { brief: 14, seit: 12 })]; s.ereignisAb = 0; };
  const kreise = (): Vereinslauf[] => s.vereine!;

  it('Der Brief sagt, wer schreibt, was er will und was aus jeder Antwort wird', () => {
    s.vereine = [verein('kreisdenker', 45)]; s.briefAb = 0; stelle(8); briefMonat(p, s);
    const b = leserbrief(p)!;
    expect(b.absender).toMatchObject({ name: WORTFUEHRER.kreisdenker.name }); expect(b.absender.ort).toContain(WORTFUEHRER.kreisdenker.stadt);
    expect(b.verein).toMatchObject({ name: 'Die Kreisdenker', groesse: 'eine Halle' });
    expect(b.verein!.danach).toMatch(/^Füllt der Verein erst einen ganzen Marktplatz/); expect(b.verein!.danach).toContain(ereigniswerte('wanderung').titel);
    s.vereine[0].stand = R.gross; expect(leserbrief(p)!.verein).toMatchObject({ groesse: 'einen Marktplatz' }); expect(leserbrief(p)!.verein!.danach).toMatch(/^Bleibt der Verein so groß/); s.vereine[0].stand = 45;
    expect(b.antworten.map(a => a.verein)).toEqual(expect.arrayContaining(['Der Verein wächst', 'Der Verein schrumpft']));
    s.vereine.push(verein('geradelinie', 30)); expect(leserbrief(p)!.verein!.danach).toMatch(/^Füllt der Verein.*„Die große Wanderung nach Bonn“\. Wird auch der Gegner so groß.*„Die Spirale“\.$/);
    s.vereine[1].stand = R.gross; expect(leserbrief(p)!.verein!.danach).toMatch(/^Der Gegner füllt schon.*„Die Spirale“\. Sonst kommt: „Ein zweiter Rhein“\.$/);
    s.vereine[0].stand = R.gross; expect(leserbrief(p)!.verein!.danach).toMatch(/^Beide Gegner füllen schon.*„Die Spirale“\.$/); s.vereine[0].stand = 45; s.vereine[1].stand = 30;
    expect(p.meldungen.at(-1)!.text).toMatch(/^Die Kreisdenker schreiben dir\./);
    s.brief = { ...s.brief!, art: 'moped' }; expect(leserbrief(p)!.verein).toBeNull(); expect(leserbrief(p)!.antworten.every(a => a.verein === null)).toBe(true);
  });

  it.each(VEREINSLISTE)('%s: Die Antwort lässt den Verein wachsen oder schrumpfen', v => {
    const b = briefVon(v);
    briefwerte(b).antworten.forEach((a, i) => {
      s.vereine = [verein(v, 45)]; s.geld = 500; s.brief = { art: b, bezirk: 1, bis: 99, ort: 'Köln' } as never;
      expect(fuehreAus(p, 0, { art: 'leserbrief', antwort: i })).toEqual({ ok: true });
      expect(s.vereine[0].stand).toBe(Math.max(R.von, 45 + a.stand!));
    });
  });

  it('Ein Marktplatz macht eine Akte im Bezirk des Vereins, der Gegner schläft ein', () => {
    paar(70, 40); stelle(17);
    const kam = lauf(22, { akte: 1 });
    expect(vonVereinen(kam)).toEqual(['wanderung']);
    expect(kreise()[0]).toMatchObject({ ende: 'gross', da: kam.find(x => x.art === 'wanderung')!.m, bezirk: vereinsort(p, 'kreisdenker').bezirk, wahl: 1 });
    expect(kreise()[1]).toMatchObject({ ende: 'schlaeft' }); expect(kreise()[1].da).toBeUndefined();
    expect(hatVerein(s, 'kreisdenker')).toBe(true); expect(hatVerein(s, 'geradelinie')).toBe(false);
    const r = vereinsregister(p)!;
    expect(r.zeilen[0].text).toContain(ereigniswerte('wanderung').titel.replace(/[„“]/g, '')); expect(r.zeilen[1].text).toBe(REGISTER.schlaeft);
  });

  it('Über jede Akte schreibt jedes der drei Blätter seinen eigenen Satz, der Rundfunk bleibt trocken', () => {
    // Auf der Titelseite im Büro haben die beiden Meldungen unten nur zwei Zeilen.
    const saetze = AKTEN.flatMap(e => Object.values(ereigniswerte(e).presse ?? {})), kurz = AKTEN.flatMap(e => { const { feld = '', boerse = '' } = ereigniswerte(e).presse ?? {}; return [feld, boerse]; });
    for (const t of kurz) expect(t.length, t).toBeLessThanOrEqual(70);
    expect(saetze).toHaveLength(3 * AKTEN.length); expect(new Set(saetze).size).toBe(saetze.length); for (const t of saetze) { expect(t.length, t).toBeLessThanOrEqual(95); expect(t).not.toMatch(/[{}]/); }
    for (const art of AKTEN) for (const antwort of ereigniswerte(art).wahlen.keys()) {
      p = land(3); [s] = p.staaten; stelle(20); s.geld = 500; s.ereignis = { art, bis: 99, bezirk: 1, ort: 'Essen', weil: [] };
      expect(fuehreAus(p, 0, { art: 'entscheide', wahl: antwort }), art).toEqual({ ok: true });
      const a = s.politik.zeitung.at(-1)!, { presse, wahlen } = ereigniswerte(art), von = (b: string) => a.texte.find(t => t.blatt === b)!.text;
      expect(a.anlass).toBe(wahlen[antwort].schlagzeile); expect({ schicht: von('schicht'), feld: von('feld'), boerse: von('boerse') }).toEqual(presse); expect(von('rundfunk')).toBeTruthy();
    }
  });

  it('Zwei Marktplätze machen ein Bündnis im ganzen Land', () => {
    paar(70, 70); stelle(17);
    expect(vonVereinen(lauf(22, { akte: 0 }))).toEqual(['spirale']);
    for (const v of kreise()) expect(v).toMatchObject({ ende: 'buendnis', bezirk: -1, wahl: 0 });
  });

  it('Wer klein bleibt, schläft vor der Wahl ein', () => {
    paar(R.von, R.von); stelle(20);
    expect(vonVereinen(lauf(24))).toEqual([]);
    expect(kreise().map(v => v.ende)).toEqual(['schlaeft', 'schlaeft']);
  });

  it('Die Akte kündigt sich an und sagt, warum sie kommt', () => {
    paar(70, 40); stelle(18); vereinMonat(p, s); expect(s.nachspiel).toEqual([{ art: 'wanderung', ab: 19, bezirk: vereinsort(p, 'kreisdenker').bezirk }]);
    ereignisMonat(p, s); expect(s.naht?.art).toBe('wanderung'); expect(zeitleiste(p).find(t => t.art === 'ankuendigung')!.text.length).toBeGreaterThan(20);
    for (let m = 19; m < 22 && !s.ereignis; m++) { stelle(m); ereignisMonat(p, s); }
    expect(entscheidungen(p)[0]).toMatchObject({ titel: ereigniswerte('wanderung').titel, ursache: 'Warum jetzt: Die Kreisdenker füllen inzwischen einen Marktplatz.' });
    s.ereignis!.art = 'spirale'; expect(entscheidungen(p)[0].ursache).toBe('Warum jetzt: Die Kreisdenker und der Bund für die gerade Linie füllen inzwischen je einen Marktplatz und haben sich verbündet.');
  });

  it('In der Not gibt es keinen Verein, keinen Brief und keine Akte, danach geht es weiter', () => {
    s.hunger = 0.4; stelle(5); lauf(10); expect(s.vereine).toBeUndefined();
    paar(70, 40); kreise()[1].brief = undefined; s.briefAb = 0; stelle(17);
    expect(vonVereinen(lauf(21))).toEqual([]); expect(s.nachspiel.some(x => x.art === 'wanderung')).toBe(false);
    s.hunger = 0; expect((AKTEN as string[]).includes(vonVereinen(lauf(26)).at(-1)!)).toBe(true);
  });

  it('Kommt die Not nach der Ankündigung, wartet die Akte. Reicht die Zeit nicht mehr, fällt sie aus.', () => {
    paar(70, 40); stelle(18); vereinMonat(p, s); ereignisMonat(p, s); expect(s.naht?.art).toBe('wanderung');
    s.kaelte = 0.5; stelle(19); ereignisMonat(p, s); expect(s.naht?.art).not.toBe('wanderung'); expect(s.nachspiel.map(x => x.art)).toContain('wanderung');
    expect(vonVereinen(lauf(27))).toEqual([]); expect(kreise().every(v => v.ende === 'schlaeft')).toBe(true); expect(s.nachspiel.some(x => x.art === 'wanderung')).toBe(false);
  });

  it('Kündigt sich im selben Monat etwas Ernstes an, gründet niemand einen Verein', () => {
    // Der Weizen steht im Monat 6 schlecht. Bis die Akte beantwortet ist, und drei Monate danach, bleibt es still.
    s.reife = { ernteausfall: 1000 }; s.ereignisAb = 0; stelle(5);
    lauf(6); expect(s.naht?.art).toBe('ernteausfall'); expect(s.vereine).toBeUndefined();
    s.naht = null; lauf(7); expect(s.vereine).toHaveLength(1);
  });

  it('Etwas Ernstes, das reif ist und jetzt kommen kann, geht vor. Danach ist der Verein dran.', () => {
    const steht = (monat_: number): void => { p = land(3); [s] = p.staaten; paar(70, 40); s.nachspiel = [{ art: 'wanderung', ab: 18, bezirk: 1 }]; s.reife = { hochwasser: 1000 }; stelle(monat_); ereignisMonat(p, s); };
    const { monate } = ereigniswerte('hochwasser'), da = [...Array(12).keys()].map(i => 17 + i), jetzt = da.find(m => monate!.includes((m + 1) % 12))!, spaeter = da.find(m => !monate!.includes((m + 1) % 12))!;
    steht(jetzt); expect(s.naht?.art).toBe('hochwasser'); expect(s.nachspiel.map(x => x.art)).toEqual(['wanderung']);
    // Außer der Zeit kann es noch gar nicht kommen, dann blockiert es auch nichts.
    steht(spaeter); expect(s.naht?.art).toBe('wanderung');
  });

  it('Schrumpft der Verein, bevor sich seine Akte ankündigt, fällt sie aus. Aus dem Bündnis wird die Akte des Größeren.', () => {
    paar(70, 70); s.ereignisAb = 99; stelle(18); vereinMonat(p, s); expect(s.nachspiel.map(x => x.art)).toEqual(['spirale']);
    kreise()[0].stand = 20; stelle(19); vereinMonat(p, s); expect(s.nachspiel.map(x => x.art)).toEqual([hoehepunktVon('geradelinie')]);
    kreise()[1].stand = 20; stelle(20); vereinMonat(p, s); expect(s.nachspiel).toEqual([]);
  });

  it('Kostet ihn dein Brief nach der Ankündigung den Marktplatz, gibt es Entwarnung. Der Größere der beiden bekommt danach seine eigene Akte.', () => {
    const b = briefVon('geradelinie'), schrumpft = briefwerte(b).antworten.findIndex(a => a.stand === SCHRUMPFT);
    paar(70, 70); stelle(R.hoehepunkt.warten); s.geld = 500; s.brief = { art: b, bezirk: 1, nr: 20, bis: 99 };
    vereinMonat(p, s); ereignisMonat(p, s); expect(s.naht?.art).toBe('spirale');
    expect(fuehreAus(p, 0, { art: 'leserbrief', antwort: schrumpft })).toEqual({ ok: true });
    stelle(R.hoehepunkt.warten + 1); vereinMonat(p, s); ereignisMonat(p, s);
    expect(s.ereignis).toBeNull(); expect(p.meldungen.some(m => m.text.startsWith(`Entwarnung: „${ereigniswerte('spirale').titel}“`))).toBe(true);
    expect(vonVereinen(lauf(R.verfall))).toEqual(['wanderung']); expect(kreise().map(v => v.ende)).toEqual(['gross', 'schlaeft']);
    // Ohne Antwort bleibt es beim Bündnis.
    p = land(3); [s] = p.staaten; paar(70, 70); stelle(R.hoehepunkt.warten - 1); expect(vonVereinen(lauf(R.verfall))).toEqual(['spirale']);
  });

  it('Liegt eine andere Akte zu lange auf dem Tisch, kommt die angekündigte nicht mehr. Vor der Wahl bleibt Ruhe.', () => {
    const bis = (monat_: number): void => { p = land(3); [s] = p.staaten; paar(70, 40); s.ereignisAb = 99; s.ereignis = { art: 'brotpreis', bezirk: 1, ort: 'Essen', weil: [], bis: monat_ }; s.naht = { art: 'wanderung', bezirk: 1, ort: 'Köln', weil: [], ab: R.verfall }; stelle(R.verfall - 1); };
    const weiter = (m: number): void => { stelle(m); vereinMonat(p, s); ereignisMonat(p, s); };
    bis(R.verfall); weiter(R.verfall); expect(s.ereignis?.art).toBe('wanderung');
    bis(R.ruhe); weiter(R.verfall); expect(s.naht?.art).toBe('wanderung'); weiter(R.ruhe); expect(s.ereignis).toBeNull(); expect(s.naht?.art).not.toBe('wanderung');
    expect(p.meldungen.some(m => m.text === `Entwarnung: „${ereigniswerte('wanderung').titel}“ bleibt dir erspart. Dafür ist es inzwischen zu spät.`)).toBe(true);
    weiter(R.ruhe + 1); expect(kreise().map(v => v.ende)).toEqual(['schlaeft', 'schlaeft']);
  });

  it('Ist der Verein fertig, bevor du seinen Brief beantwortest, verspricht der Brief nichts mehr über ihn', () => {
    s.vereine = [verein('kreisdenker', 45, { brief: 20, ende: 'schlaeft' })]; s.brief = { art: briefVon('kreisdenker'), bezirk: 1, nr: 20, bis: 23 };
    const b = leserbrief(p)!;
    expect(b.verein).toBeNull(); expect(b.antworten.every(a => a.verein === null)).toBe(true); expect(b.antworten.some(a => a.folgen.length > 0)).toBe(true);
    s.geld = 500; expect(beantworte(s, 0).ok).toBe(true); expect(kreise()[0].stand).toBe(45);
  });

  it('Eine laufende Schnapsidee geht vor', () => {
    paar(70, 70); s.schnaps = [{ was: 'mond', ab: 15 } as never]; stelle(18); vereinMonat(p, s); expect(s.nachspiel).toEqual([]);
  });

  it('Auch was erst kommt, während die Akte schon wartet, geht vor: eine neue Schnapsidee oder eine Nachgeschichte', () => {
    const wartet = (tu: () => void): string[] => { p = land(3); [s] = p.staaten; paar(70, 70); s.ereignisAb = 19; stelle(18); vereinMonat(p, s); expect(s.nachspiel.map(x => x.art)).toEqual(['spirale']); tu(); stelle(19); vereinMonat(p, s); ereignisMonat(p, s); return [s.naht?.art === 'spirale' ? 'angekündigt' : 'wartet', ...s.nachspiel.map(x => x.art)]; };
    expect(wartet(() => {})).toEqual(['angekündigt']);
    expect(wartet(() => { s.schnaps = [{ was: 'mond', seit: 18 } as never]; })).toEqual(['wartet', 'spirale']);
    expect(wartet(() => { s.nachspiel.push({ art: 'schwarzmarkt', ab: 22, bezirk: 1 }); })).toEqual(['wartet', 'spirale', 'schwarzmarkt']);
  });

  it('Vereinsakte und Nachspiel einer Schnapsidee kommen beide, egal was zuerst da war', () => {
    const spiele = (wann: (m: number) => boolean): { kam: string[]; idee: Schnapslauf } => {
      p = land(3); [s] = p.staaten; paar(70, 70); stelle(12); s.geld = 5000; let da = false;
      const kam = lauf(29, {}, m => { if (!da && wann(m)) { expect(fuehreAus(p, 0, { art: 'schnapsidee', was: 'mittagsschlaf' })).toEqual({ ok: true }); da = true; } }).map(x => x.art);
      return { kam: kam.filter(a => a === 'dreiUhr' || (AKTEN as string[]).includes(a)), idee: s.schnaps![0] };
    };
    // Die Idee läuft schon, wenn der Verein groß genug ist, oder sie kommt, während seine Akte wartet: Er lässt ihr den Vortritt.
    const vorher = spiele(m => m === 14), wartend = spiele(m => { if (m === 18) { s.naht = null; s.ereignisAb = 20; } return s.nachspiel.some(x => x.art === 'spirale'); });
    for (const { kam } of [vorher, wartend]) expect(kam).toEqual(['dreiUhr', 'spirale']);
    // Ist seine Akte schon angekündigt, bleibt sie, und das Nachspiel kommt danach.
    const danach = spiele(() => s.naht?.art === 'spirale');
    expect(danach.kam).toEqual(['spirale', 'dreiUhr']);
    for (const { idee } of [vorher, wartend, danach]) { expect(idee.nach).toBe('dreiUhr'); expect(idee.ende).toBeDefined(); }
    expect(s.vereine!.map(v => v.ende)).toEqual(['buendnis', 'buendnis']);
  });
});

describe('Vereinsregister', () => {
  it('ist vor Monat 6 nicht leer: zwei oder drei kleine Vereine und die Regierung', () => {
    const r = vereinsregister(p)!;
    expect(r.zeilen.map(z => `${z.name}. ${z.text}`)).toEqual(registerzeilen(p).map(a => anzeigenwerte(a).text)); expect(r.zeilen.length).toBeGreaterThanOrEqual(2);
    expect(r.regierung).toEqual(REGISTER.regierung);
    s.hunger = 0.4; expect(vereinsregister(p)).toBeNull();
  });

  it('nennt Größe, Richtung und Grund und verschwindet auch in der Not nicht', () => {
    s.vereine = [verein('kreisdenker', 45, { vormonat: 40 }), verein('geradelinie', 20, { vormonat: 22 })]; stelle(13);
    const l = lagewerte(p, s), r = vereinsregister(p)!;
    expect(r.zeilen.map(z => [z.name, z.ort, z.groesse, Math.sign(z.trend!)])).toEqual([['Die Kreisdenker', WORTFUEHRER.kreisdenker.stadt, 'eine Halle', 1], [VEREINE.geradelinie.name, WORTFUEHRER.geradelinie.stadt, 'ein Stammtisch', -1]]);
    const grund = zulauf('kreisdenker', l).grund; expect(grund.length).toBeGreaterThan(0); for (const g of grund) expect(r.zeilen[0].text).toContain(LAGEWERTE[g]);
    expect(r.zeilen[1].text).toContain('Wut auf die Kreisdenker');
    s.hunger = 0.4; const not = vereinsregister(p)!; expect(not.zeilen).toHaveLength(2); expect(not.regierung).toBeNull(); expect(not.zeilen.every(z => z.zusatz === null)).toBe(true);
  });

  it('sagt nicht, die Leute seien weg, solange er noch wächst', () => {
    stelle(15); setzeStimmung(p, 40); s.politik.zustimmung = 40; const art = VEREINSLISTE.find(v => !zulauf(v, lagewerte(p, s)).grund.length)!;
    const text = (stand: number): string => { s.vereine = [verein(art, stand, { vormonat: 40 })]; return vereinsregister(p)!.zeilen[0].text; };
    expect(text(45)).toBe(REGISTER.ohneAnlassNoch); expect(text(35)).toBe(REGISTER.ohneAnlass);
  });

  it('gibt es im Testlauf Europa nicht', () => { const e = neuePartie(1, profilVon('westdeutschland')); expect(vereinsregister(e)).toBeNull(); e.takt = 10 * MONAT; vereinMonat(e, e.staaten[0]); gruendungsMonat(e, e.staaten[0]); expect(e.staaten[0].vereine).toBeUndefined(); });
});

describe('Spielstand', () => {
  it('lädt Stände ohne Vereine und trägt sie mitten drin weiter', () => {
    expect(s.vereine).toBeUndefined(); expect(alsText(p)).not.toContain('vereine'); kopie(p);
    lauf(16); const q = kopie(p); expect(q.staaten[0].vereine).toEqual(s.vereine);
    const weiter = (x: Partie): string => { p = x; [s] = p.staaten; lauf(29); return alsText(p); }, a = p;
    expect(weiter(q)).toBe(weiter(a));
  });

  it('lehnt verbogene Stände ab', () => {
    const heil = (v: unknown): boolean => { const x = JSON.parse(alsText(p)); (x.partie ?? x).staaten[0].vereine = v; return ausText(JSON.stringify(x)).ok; };
    expect(heil([verein('kreisdenker'), verein('geradelinie')])).toBe(true);
    expect(heil([verein('kreisdenker', 70, { ende: 'gross', da: 20, bezirk: 1, wahl: 0 }), verein('geradelinie', 3, { ende: 'schlaeft' }), verein('autoclub')])).toBe(true);
    expect(heil({})).toBe(false); expect(heil([verein('kreisdenker'), verein('kreisdenker')])).toBe(false); for (const art of ['gibtsnicht', 'toString', 'constructor', '__proto__']) expect(heil([verein(art as never, 5, { ende: 'schlaeft' })]), art).toBe(false); expect(heil([verein('kreisdenker', 101)])).toBe(false); expect(heil([verein('kreisdenker', null as never)])).toBe(false);
    expect(heil([verein('kreisdenker'), verein('autoclub')]), 'keine Gegner').toBe(false); expect(heil([verein('kreisdenker', 70, { ende: 'gross' })]), 'ohne Monat').toBe(false); expect(heil([verein('kreisdenker', 70, { ende: 'gross', da: 20, bezirk: 99 })])).toBe(false);
    expect(heil([verein('kreisdenker', 70, { ende: 'gross', da: 20, bezirk: 1, wahl: 9 })])).toBe(false); expect(heil([verein('kreisdenker', 70, { ende: 'weg' as never })])).toBe(false);
  });

  it('lehnt halbe Angaben ab, die später Unsinn anzeigen würden', () => {
    const laedt = (tu: (x: Staat) => void): boolean => { const x = JSON.parse(alsText(p)) as Partie; tu(x.staaten[0]); return ausText(JSON.stringify(x)).ok; };
    const gross = (mehr: object) => (x: Staat): void => { x.vereine = [verein('kreisdenker', 70, { ende: 'gross', da: 20, bezirk: 1, ...mehr })]; };
    expect(laedt(gross({}))).toBe(true); expect(laedt(gross({ da: -1 }))).toBe(false); expect(laedt(gross({ da: 1.5 }))).toBe(false); expect(laedt(gross({ seit: 6.5 }))).toBe(false);
    expect(laedt(x => { x.vereine = [verein('kreisdenker', 70, { bezirk: 1 })]; }), 'Ort ohne großen Tag').toBe(false);
    const brief = (mehr: object) => (x: Staat): void => { x.brief = { art: 'moped', bezirk: 1, nr: 3, bis: 6, ...mehr }; };
    expect(laedt(brief({}))).toBe(true); for (const mehr of [{ art: 'toString' }, { bezirk: 'constructor' }, { bezirk: 99 }]) expect(laedt(brief(mehr)), JSON.stringify(mehr)).toBe(false);
    const wartet = (mehr: object) => (x: Staat): void => { x.nachspiel = [{ art: 'spirale', ab: 20, bezirk: -1, ...mehr }]; };
    expect(laedt(wartet({}))).toBe(true); for (const mehr of [{ art: 'toString' }, { bezirk: null }]) expect(laedt(wartet(mehr as object)), JSON.stringify(mehr)).toBe(false);
  });

  it('Was schon gedruckt ist, bleibt stehen: Auch ein Name, den es inzwischen nicht mehr gibt, stört beim Laden nicht', () => {
    lauf(14); druckeEntscheidung(p, s, 'Freibier', {});
    const x = JSON.parse(alsText(p)) as Partie, satz = 'Zechendirektor Niemand war da.', q = x.staaten[0];
    x.meldungen.at(-1)!.text = satz; q.politik.zeitung.at(-1)!.texte[0].text = satz; x.chronik.at(-1)!.text = satz;
    const e = ausText(JSON.stringify(x)); expect(e.ok).toBe(true);
    expect(alsText((e as { partie: Partie }).partie).split(satz)).toHaveLength(4);
  });

  it('gleicher Startwert, gleiche Vereine, und Nachsehen ändert nichts', () => {
    const spiele = (nachsehen: boolean): string => { const a = neuesSpiel(4); for (let i = 0; i < 13 * MONAT; i++) { a.vergehe(0.25); if (nachsehen && i % 48 === 0) { a.vereinsregister(); a.leserbrief(); } } return a.speichern(); };
    const a = spiele(true); expect(a).toBe(spiele(false)); expect(a).toContain('"vereine":[{');
  }, 60_000);
});
