import { beforeEach, describe, expect, it } from 'vitest';
import {
  alsText, ausText, buerger, erinnerung, fuehreAus, gunst, istErfuellt, jahreswetter, lagewerte, monat, neuePartie, profilVon, reifung, schritt, umfrage, ursachen, versprechenProblem, wahlProblem, wahlversprechen, zielauswahl,
  type Partie, type Staat,
} from '../src/logik';
import { notiere } from '../src/logik/chronik';
import { ereignisMonat } from '../src/logik/ereignisse';
import { briefMonat } from '../src/logik/leserbriefe';
import { zielMonat } from '../src/logik/rang';
import { ampel, chronik, faeden, leserbrief, vergleich, warum, zeitleiste } from '../src/lagesicht';
import { neuesSpiel } from '../src/schnittstelle';
import { entscheidungen } from '../src/weltsicht';
import { AMTSTHEMEN } from '../src/werte/amtszeit';
import * as anzeigentexte from '../src/werte/anzeigen';
import * as buergertexte from '../src/werte/buerger';
import { CHRONIK } from '../src/werte/chronik';
import * as ereignistexte from '../src/werte/ereignisse';
import * as figurentexte from '../src/werte/figuren';
import * as fundtexte from '../src/werte/fundstuecke';
import * as innenstadttexte from '../src/werte/innenstadt';
import { KURIOSLISTE, kurioswerte } from '../src/werte/kuriositaeten';
import * as lagetexte from '../src/werte/lage';
import * as brieftexte from '../src/werte/leserbriefe';
import * as politiktexte from '../src/werte/politik';
import * as radiotexte from '../src/werte/radio';
import * as schnapstexte from '../src/werte/schnapsideen';
import { aktengrund, THEMEN } from '../src/werte/themen';
import * as titeltexte from '../src/werte/titel';
import * as vereinstexte from '../src/werte/vereine';
import { WARENLISTE } from '../src/werte/waren';
import * as zieltexte from '../src/werte/ziele';

const { EREIGNISLISTE, EREIGNISREGEL: R, ereigniswerte } = ereignistexte, { BRIEFREGEL, briefwerte } = brieftexte, { WAHLVERSPRECHEN, VERSPRECHEN_REGEL, GRUPPENLISTE } = politiktexte;
const LAND = EREIGNISLISTE.filter(e => ereigniswerte(e).umfang === 'land'), EUROPA = EREIGNISLISTE.filter(e => ereigniswerte(e).umfang === 'europa');
const MONAT = 96;

const land = (w: number): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
const spiele = (p: Partie, monate: number, jeMonat?: (s: Staat, m: number) => void): void => { for (let i = 0; i < monate * MONAT && !p.ende; i++) { schritt(p); if (p.takt % MONAT === 0) jeMonat?.(p.staaten[0], p.takt / MONAT); } };
/** Stellt die Uhr, ohne das Land rechnen zu lassen */
const stelle = (p: Partie, m: number): void => { p.takt = m * MONAT; };
const reich = (s: Staat): Staat => { s.geld = 5000; for (const w of WARENLISTE) s.vorrat[w] = 500; return s; };
const setze = (s: Staat, art: ereignistexte.Ereignisart, bis = 99, bezirk = 1): void => { s.ereignis = { art, bis, bezirk, ort: 'Essen', weil: [] }; };

/** Alles, was eine Gruppe in einem Bezirk gerade bewegt */
const warumImBezirk = (p: Partie, bezirk: number, gruppe: 'arbeiter' | 'bauern' | 'unternehmer'): string[] => {
  const q = p.staaten[0].bezirke[bezirk];
  return [...q.gruende[gruppe].map(([t]) => t), ...q.nachhall.map(x => x.text), ...ursachen(p, p.staaten[0])[bezirk][gruppe].map(u => u.text)];
};
const alleAbfragen = (p: Partie): void => { ampel(p); zeitleiste(p); faeden(p); vergleich(p); chronik(p); warum(p, 'stimmung'); };

let p: Partie, s: Staat;
beforeEach(() => { p = land(3); [s] = p.staaten; });

describe('Texte', () => {
  const alle: string[] = [], sammle = (x: unknown): void => { if (typeof x === 'string') alle.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(sammle); };
  [buergertexte, ereignistexte, figurentexte, innenstadttexte, lagetexte, brieftexte, politiktexte, schnapstexte, zieltexte, THEMEN, anzeigentexte, radiotexte, fundtexte, titeltexte, vereinstexte].forEach(sammle);

  it('kommen ohne Gedankenstriche und ohne Lücken aus', () => {
    expect(alle.length).toBeGreaterThan(900);
    for (const t of alle) { expect(t).not.toMatch(/[–—]|undefined|NaN| {2}/); expect(t.trim(), t).toBe(t); }
  });

  it('nennen keine echten Personen oder Parteien', () => {
    for (const t of alle) expect(t).not.toMatch(/\b(Adenauer|Erhard|Heuss|Schumacher|Ollenhauer|Reuter|Böckler|McCloy|Marshall|Ulbricht|Stalin|Truman|Eisenhower|Herberger|Rahn|Hitler|Lübke|Blücher|CDU|CSU|SPD|FDP|KPD|SED|NSDAP)/);
  });

  it('lassen Not, Krieg und Glaubenskämpfe von heute aus dem Spaß', () => {
    const spass: string[] = [], nimm = (x: unknown): void => { if (typeof x === 'string') spass.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(nimm); };
    [anzeigentexte, radiotexte, fundtexte, titeltexte, vereinstexte, brieftexte.BRIEFE.hauswand, ...brieftexte.BRIEFLISTE.map(b => briefwerte(b)).filter(b => b.verein), ...LAND.map(e => ereigniswerte(e)).filter(e => e.verein), ...KURIOSLISTE.map(k => kurioswerte(k)).filter(k => k.art === 'satire').map(({ titel, album, texte }) => [titel, album, texte])].forEach(nimm);
    expect(spass.length).toBeGreaterThan(150);
    for (const t of spass) expect(t).not.toMatch(/Impf|Virus|Vermisst|Vertrieben|\bGefallen|Grünspan|Leugner|Marsch auf|Kapitul|Lindner|Brunnen/i);
  });

  it('nutzen nur Platzhalter, die gefüllt werden', () => {
    for (const e of EREIGNISLISTE) { const w = ereigniswerte(e); expect(`${w.text} ${w.anzeichen}`.replace(/\{(im|bezirk|stadt)\}/g, ''), e).not.toMatch(/[{}]/); }
    for (const b of brieftexte.BRIEFLISTE) expect(briefwerte(b).text.replace(/\{(im|bezirk|stadt)\}/g, ''), b).not.toMatch(/[{}]/);
    for (const f of figurentexte.FIGURENLISTE) for (const t of ['dank', 'neutral', 'groll'] as const) expect(figurentexte.figurwerte(f)[t]).toContain('{merk}');
  });

  it('haben zu jedem Thema mehrere Meinungen', () => {
    expect(Object.keys(buergertexte.MEINUNGEN).sort()).toEqual(Object.keys(THEMEN).sort());
    const saetze = Object.values(buergertexte.MEINUNGEN).flatMap(m => [...m.gut ?? [], ...m.schlecht ?? []]);
    expect(saetze.length).toBeGreaterThan(90);
    expect(new Set(saetze).size).toBe(saetze.length);
  });
});

describe('Ereignisse', () => {
  it('erzählen genug: 18 fürs Land, alle geforderten, dazu die zwölf für Europa', () => {
    expect(LAND.filter(e => ereigniswerte(e).reift).length).toBeGreaterThanOrEqual(18);
    expect(LAND).toEqual(expect.arrayContaining(['wiederaufbau', 'ruhrlohn', 'vertriebene', 'winterkohle', 'ernteausfall', 'vorkaufsrecht', 'rheinbruecke', 'fabrikverlegung', 'brotpreis', 'schwarzmarkt', 'mitbestimmung', 'reportage', 'schlagwetter', 'hochwasser', 'messe', 'fussball', 'bauprogramm', 'kartoffelkaefer']));
    expect(EUROPA).toHaveLength(12);
  });

  it('sind Dilemmas: zwei bis vier Antworten, jede hat einen Haken, keine zwei sind gleich', () => {
    for (const e of LAND) {
      setze(s, e);
      const [{ wahlen, absender }] = entscheidungen(p);
      expect(wahlen.length, e).toBeGreaterThanOrEqual(2);
      expect(wahlen.length, e).toBeLessThanOrEqual(4);
      expect(absender?.name && absender.amt && absender.ort, e).toBeTruthy();
      for (const w of wahlen) expect(w.folgen.some(f => !f.gut), `${e}: ${w.name}`).toBe(true);
      expect(new Set(wahlen.map(w => w.folgen.map(f => f.text).join())).size, e).toBe(wahlen.length);
    }
  });

  it('lassen jede Antwort zu oder nennen den Grund, reich wie arm', () => {
    for (const e of LAND) for (const arm of [false, true]) ereigniswerte(e).wahlen.forEach((w, wahl) => {
      reich(s);
      if (arm) { s.geld = 0; for (const x of WARENLISTE) s.vorrat[x] = 0; }
      setze(s, e);
      const problem = wahlProblem(p, s, w), vorher = alsText(p), antwort = fuehreAus(p, 0, { art: 'entscheide', wahl });
      if (!arm) expect(problem, `${e} ${wahl}`).toBeNull();
      if (problem) { expect(problem).toMatch(/^Es fehlt/); expect(antwort).toEqual({ ok: false, grund: problem }); expect(alsText(p)).toBe(vorher); }
      else { expect(antwort).toEqual({ ok: true }); expect(s.ereignis).toBeNull(); }
      expect(s.geld).toBeGreaterThanOrEqual(0);
      for (const x of WARENLISTE) expect(s.vorrat[x], `${e} ${wahl} ${x}`).toBeGreaterThanOrEqual(0);
    });
    s.geld = 0; for (const x of WARENLISTE) s.vorrat[x] = 0;
    for (const e of LAND) expect(ereigniswerte(e).wahlen.some(w => !wahlProblem(p, s, w)), e).toBe(true);
  });

  it('halten Abstand: nichts in den ersten zwei Monaten, dann alle 2 bis 4, zuerst das Wiederaufbauprogramm', () => {
    for (const w of [1, 4, 8]) {
      p = land(w);
      const kam: [number, string][] = [];
      let offen = '';
      spiele(p, 30, (s, m) => { const k = s.ereignis ? `${s.ereignis.art}/${s.ereignis.bis}` : ''; if (k && k !== offen) kam.push([m, s.ereignis!.art]); offen = k; });
      expect(kam[0][1]).toBe('wiederaufbau');
      expect(kam[0][0]).toBeGreaterThanOrEqual(3);
      expect(kam[0][0]).toBeLessThanOrEqual(6);
      kam.slice(1).forEach(([m], i) => { expect(m - kam[i][0], `Startwert ${w}`).toBeGreaterThanOrEqual(R.land.von); expect(m - kam[i][0], `Startwert ${w}`).toBeLessThanOrEqual(R.land.bis); });
      expect(kam.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('kündigen sich an, bevor sie da sind', () => {
    let angekuendigt = 0;
    spiele(p, 16, (s, m) => {
      if (s.naht) { expect(s.naht.ab).toBeGreaterThan(m); angekuendigt++; expect(zeitleiste(p).some(t => t.art === 'ankuendigung')).toBe(true); }
      if (s.ereignis?.bis === m + R.land.bedenkzeit) expect(p.meldungen.some(x => x.text.startsWith(ereigniswerte(s.ereignis!.art).titel))).toBe(true);
    });
    expect(angekuendigt).toBeGreaterThan(3);
  });

  it('reifen aus der Lage: Wer die Ursache beseitigt, bekommt die Krise nicht', () => {
    stelle(p, 20);
    s.vorrat.kohle = 0;
    expect(reifung(p, s, 'winterkohle').zuwachs).toBeGreaterThan(10);
    expect(reifung(p, s, 'winterkohle').weil).toContain('kohleKnapp');
    s.vorrat.kohle = 9999;
    expect(reifung(p, s, 'winterkohle').zuwachs).toBeLessThan(0);
    expect(reifung(p, s, 'mitbestimmung').zuwachs).toBeGreaterThan(0);
    s.politik.gesetze.mitbestimmung = 1;
    expect(reifung(p, s, 'mitbestimmung').zuwachs).toBeLessThan(0);
    s.reife.mitbestimmung = 40;
    s.ereignisAb = 1e9;
    ereignisMonat(p, s);
    expect(s.reife.mitbestimmung).toBe(40 - R.schwund);
  });

  it('nennen den Grund, der wirklich den Ausschlag gab', () => {
    s.steuern.lohn = 45;
    expect(reifung(p, s, 'ruhrlohn').weil).toContain('lohnsteuer');
    s.ereignis = { art: 'ruhrlohn', bis: 9, bezirk: 1, ort: 'Gelsenkirchen', weil: reifung(p, s, 'ruhrlohn').weil };
    expect(entscheidungen(p)[0].ursache).toMatch(/^Warum jetzt: .*eine hohe Lohnsteuer/);
  });

  it('messen die Lage immer zwischen 0 und 1', () => {
    const pruefe = () => { for (const [k, n] of Object.entries(lagewerte(p, s))) { expect(n, k).toBeGreaterThanOrEqual(0); expect(n, k).toBeLessThanOrEqual(1); } };
    pruefe(); reich(s); pruefe(); s.geld = 0; s.hunger = 1; s.kaelte = 1; for (const x of WARENLISTE) s.vorrat[x] = 0; pruefe();
    const jahre = Array.from({ length: 40 }, (_, j) => jahreswetter(p, j));
    expect(new Set(jahre.map(j => j.sommer)).size).toBe(3);
    expect(jahreswetter(p, 2)).toEqual(jahreswetter(land(3), 2));
  });

  it('wirken im Bezirk, wo sie passieren, und auf Dauer, was dauern soll', () => {
    reich(s); setze(s, 'ruhrlohn');
    const vorher = s.bezirke.map(b => b.stimmung.arbeiter);
    fuehreAus(p, 0, { art: 'entscheide', wahl: 1 });
    const mehr = s.bezirke.map((b, i) => b.stimmung.arbeiter - vorher[i]);
    expect(mehr[1]).toBeGreaterThan(mehr[4] + 3);
    let raten = 0;
    spiele(p, 14, s => { if (s.vormonat.ausgaben.raten > 0) { raten++; expect(s.vormonat.ausgaben.raten).toBeCloseTo(7); } });
    expect(raten).toBe(12);
  });

  it('gelten ohne Antwort mit der ersten Wahl', () => {
    setze(s, 'messe', 1);
    spiele(p, 1);
    expect(p.meldungen.some(m => /Du hast nicht entschieden/.test(m.text))).toBe(true);
    expect(p.chronik.some(c => c.art === 'entscheidung' && c.text.includes(ereigniswerte('messe').wahlen[0].name))).toBe(true);
  });
});

describe('Figuren und Nachgeschichten', () => {
  it('kommen wieder: sechs Figuren, jede mit mehreren Auftritten', () => {
    expect(figurentexte.FIGURENLISTE).toHaveLength(6);
    for (const f of figurentexte.FIGURENLISTE) expect(LAND.filter(e => ereigniswerte(e).figur === f).length, f).toBeGreaterThanOrEqual(3);
  });

  it('haben mindestens vier Ketten, und jede Nachgeschichte hat einen Anfang', () => {
    const ketten = LAND.flatMap(e => ereigniswerte(e).wahlen.flatMap(w => w.folgen.danach ? [w.folgen.danach.art] : []));
    expect(new Set(ketten).size).toBeGreaterThanOrEqual(4);
    // Der Anfang ist eine frühere Antwort, eine Schnapsidee, ein Verein oder ein Wahlsieg.
    const anfang = [...ketten, ...schnapstexte.SCHNAPSLISTE.flatMap(x => schnapstexte.schnapswerte(x).nachspiele), ...LAND.filter(e => ereigniswerte(e).verein), ...AMTSTHEMEN];
    for (const e of LAND) if (!ereigniswerte(e).reift) expect(anfang, e).toContain(e);
    for (const e of anfang) expect(EREIGNISLISTE).toContain(e);
  });

  it('erinnern sich an deine Antwort und kommen darauf zurück', () => {
    reich(s); stelle(p, 6); setze(s, 'ruhrlohn');
    fuehreAus(p, 0, { art: 'entscheide', wahl: 0 });
    expect(gunst(s, 'gewerkschafter')).toBe(-1);
    expect(s.nachspiel).toEqual([{ art: 'dienstNachVorschrift', ab: 11, bezirk: 1 }]);
    s.ereignisAb = 0;
    for (let m = 7; m <= 11; m++) { stelle(p, m); ereignisMonat(p, s); }
    expect(s.ereignis?.art).toBe('dienstNachVorschrift');
    const [frage] = entscheidungen(p);
    expect(frage.absender).toMatchObject({ name: figurentexte.figurwerte('gewerkschafter').name, figur: 'gewerkschafter' });
    expect(frage.erinnerung).toContain('mit leeren Händen');
    expect(erinnerung(s, 'reportage')).toBeNull();
  });

  it('merken sich höchstens fünf Erlebnisse und reifen im Groll schneller', () => {
    const ruhig = reifung(p, s, 'ruhrlohn').zuwachs;
    for (let i = 0; i < 7; i++) { reich(s); setze(s, 'ruhrlohn'); fuehreAus(p, 0, { art: 'entscheide', wahl: 0 }); }
    expect(s.gedaechtnis.gewerkschafter).toHaveLength(R.gedaechtnis);
    expect(reifung(p, s, 'ruhrlohn').zuwachs).toBeGreaterThan(ruhig * 1.5);
  });
});

describe('Wahlkampf', () => {
  const wahlkampf = (rest = 5): void => { stelle(p, s.politik.wahl - rest); };

  it('bietet bis zu drei Versprechen an, die zur Lage passen', () => {
    expect(wahlversprechen(p, s)).toEqual([]);
    expect(versprechenProblem(p, s, 'neubau')).toMatch(/Wahlkampf/);
    wahlkampf();
    s.vorrat.nahrung = 5;
    expect(wahlversprechen(p, s)).toHaveLength(WAHLVERSPRECHEN.auswahl);
    expect(wahlversprechen(p, s)).toContain('brot');
    const frage = entscheidungen(p).find(e => e.art === 'versprechen')!;
    expect(frage.wahlen).toHaveLength(4);
    for (const w of frage.wahlen.slice(1)) expect(w.folgen.map(f => f.text).join()).toMatch(/gehalten.*gebrochen/);
    s.vorrat.nahrung = 9999;
    expect(wahlversprechen(p, s)).not.toContain('brot');
  });

  it('fragt nur einmal, auch wenn du nichts versprichst', () => {
    wahlkampf();
    expect(fuehreAus(p, 0, { art: 'versprechen', was: 'keines' })).toEqual({ ok: true });
    expect(entscheidungen(p).some(e => e.art === 'versprechen')).toBe(false);
    expect(fuehreAus(p, 0, { art: 'versprechen', was: 'keines' }).ok).toBe(false);
  });

  it('belohnt gehaltene und bestraft gebrochene deutlich stärker', () => {
    expect(WAHLVERSPRECHEN.gebrochen).toBeLessThan(-1.5 * WAHLVERSPRECHEN.gehalten);
    // Wer verspricht und bricht, steht am Ende schlechter da als einer, der geschwiegen hat.
    for (const r of [WAHLVERSPRECHEN, VERSPRECHEN_REGEL]) expect(r.sofort + r.gebrochen).toBeLessThan(0);
    const ende = (halten: boolean): number => {
      p = land(3); [s] = p.staaten;
      wahlkampf(4);
      s.politik.versprechen = { was: 'keineSteuer', bis: s.politik.wahl - 1, stand: 60, wahl: true };
      if (!halten) s.steuern.lohn += 5;
      expect(istErfuellt(p, s, 'keineSteuer')).toBe(halten);
      spiele(p, 3);
      expect(s.politik.versprechen).toBeNull();
      expect(p.chronik.some(c => c.wichtig && c.text.includes(halten ? 'gehalten' : 'gebrochen'))).toBe(true);
      return s.bezirke[0].nachhall.find(x => x.text === (halten ? 'Versprechen gehalten' : 'Versprechen gebrochen'))!.wert.arbeiter!;
    };
    const gut = ende(true), schlecht = ende(false);
    expect(gut).toBeGreaterThan(0);
    expect(schlecht).toBeLessThan(gut * -1.5);
  });

  it('nennt in der Umfrage je Gruppe die zwei stärksten Gründe als Zahl', () => {
    spiele(p, 1);
    expect(umfrage(p, 0)).toBeNull();
    wahlkampf();
    const u = umfrage(p, 0)!;
    for (const g of GRUPPENLISTE) {
      expect(u.gruende[g]).toHaveLength(2);
      expect(Math.abs(u.gruende[g][0][1])).toBeGreaterThanOrEqual(Math.abs(u.gruende[g][1][1]));
      expect(u.gruende[g]).toEqual(s.politik.gruende[g].slice(0, 2));
    }
  });
});

describe('Chronik', () => {
  it('hält Wichtiges fest und vergisst Unwichtiges zuerst', () => {
    notiere(p, s, 'Ein Wendepunkt', 'wende');
    for (let i = 0; i < 200; i++) notiere(p, s, `Meldung ${i}`, 'schlagzeile', 2);
    expect(p.chronik).toHaveLength(CHRONIK.hoechstens);
    expect(p.chronik.some(c => c.text === 'Ein Wendepunkt')).toBe(true);
    const [neu] = chronik(p);
    expect(neu).toMatchObject({ text: 'Meldung 199', ort: 'Rheinland', datum: 'Januar 1950' });
    for (let i = 0; i < 200; i++) notiere(p, s, `Wende ${i}`, 'wende');
    expect(p.chronik).toHaveLength(CHRONIK.hoechstens);
  });

  it('sammelt Schlagzeilen und Entscheidungen von selbst', () => {
    spiele(p, 12);
    expect(new Set(p.chronik.map(c => c.art))).toEqual(new Set(['wende', 'schlagzeile', 'entscheidung']));
    expect(p.chronik.every((c, i, a) => !i || c.monat >= a[i - 1].monat)).toBe(true);
  });
});

describe('Leserbriefe', () => {
  it('kommen selten und nur einer zur Zeit', () => {
    const kam: number[] = [];
    for (let m = 1; m <= 60; m++) { stelle(p, m); briefMonat(p, s); if (s.brief?.nr === m) { kam.push(m); expect(leserbrief(p)!.antworten).toHaveLength(2); } }
    expect(kam[0]).toBeGreaterThanOrEqual(BRIEFREGEL.erster);
    kam.slice(1).forEach((m, i) => { expect(m - kam[i]).toBeGreaterThanOrEqual(4); expect(m - kam[i]).toBeLessThanOrEqual(7); });
  });

  it('wirken nur im Bezirk und dürfen liegen bleiben', () => {
    stelle(p, 6); briefMonat(p, s);
    const b = leserbrief(p)!, stimmung = () => s.bezirke.map(x => JSON.stringify(x.stimmung)), vorher = stimmung();
    expect(b.absender.name).toMatch(/^\S+ \S+$/);
    expect(fuehreAus(p, 0, b.antworten[0].aktion)).toEqual({ ok: true });
    stimmung().forEach((x, i) => expect(x === vorher[i], String(i)).toBe(i !== b.bezirk));
    expect(leserbrief(p)).toBeNull();
    expect(fuehreAus(p, 0, b.antworten[0].aktion).ok).toBe(false);
    s.briefAb = 0; stelle(p, 12); briefMonat(p, s);
    const danach = stimmung();
    expect(fuehreAus(p, 0, leserbrief(p)!.weglegen)).toEqual({ ok: true });
    expect(stimmung()).toEqual(danach);
    s.briefAb = 0; stelle(p, 20); briefMonat(p, s);
    s.geld = 0;
    for (const a of leserbrief(p)!.antworten) if (a.grund) expect(fuehreAus(p, 0, a.aktion)).toEqual({ ok: false, grund: a.grund });
    stelle(p, 20 + BRIEFREGEL.bedenkzeit); briefMonat(p, s);
    expect(s.brief).toBeNull();
  });

  it('haben zu jedem Brief zwei Antworten mit Wirkung', () => {
    for (const b of brieftexte.BRIEFLISTE) for (const a of briefwerte(b).antworten) expect(Object.values(a.stimmung).some(n => n !== 0), `${b}: ${a.name}`).toBe(true);
  });
});

describe('Staatsziele fürs Land', () => {
  it('stehen früh zu dritt zur Wahl und belohnen mit Stimmung', () => {
    expect(entscheidungen(p)).toEqual([]);
    stelle(p, zieltexte.ZIELREGEL.abLand);
    const frage = entscheidungen(p).find(e => e.art === 'ziel')!;
    expect(frage.wahlen).toHaveLength(3);
    for (const z of zielauswahl(p, s)) expect(zieltexte.zielwerte(z).umfang).toBe('land');
    expect(fuehreAus(p, 0, { art: 'staatsziel', was: 'export' }).ok).toBe(false);
    const [was] = zielauswahl(p, s);
    expect(fuehreAus(p, 0, { art: 'staatsziel', was })).toEqual({ ok: true });
    s.ziel!.stand = -9999;
    const vorher = s.bezirke[0].stimmung.bauern;
    zielMonat(p, s);
    expect(s.ziel).toBeNull();
    expect(s.bezirke[0].stimmung.bauern).toBeGreaterThan(vorher + 3);
    expect(s.ansehen).toBe(0);
    stelle(p, s.zielAb);
    expect(zielauswahl(p, s)).not.toContain(was);
  });
});

describe('Abfragen für die Anzeige', () => {
  const FRAGEN = ['stimmung', 'geld', 'versorgung', 'arbeit', 'strom', 'preise'] as const;
  const alles = (p: Partie): unknown[] => [ampel(p), ...FRAGEN.map(x => warum(p, x)), zeitleiste(p), faeden(p), vergleich(p), chronik(p), leserbrief(p), entscheidungen(p), ...Object.keys(p.gebaeude).map(nr => buerger(p, Number(nr)))];

  it('verändern nichts und sagen zweimal dasselbe, in beiden Umfängen', () => {
    for (const q of [p, neuePartie(5)]) for (const monate of [0, 7]) {
      for (let i = 0; i < monate * MONAT; i++) schritt(q);
      const vorher = alsText(q), erst = JSON.stringify(alles(q));
      expect(JSON.stringify(alles(q))).toBe(erst);
      expect(alsText(q)).toBe(vorher);
      expect(erst).not.toMatch(/undefined|NaN|[–—]|\{(im|n|ware|name|bezirk|stadt|merk)\}/);
    }
  });

  it('zeigen fünf Ampeln, die auf die Lage hören', () => {
    expect(ampel(p).map(a => a.wert)).toEqual(['geld', 'stimmung', 'versorgung', 'arbeit', 'strom']);
    const zustand = (w: string) => ampel(p).find(a => a.wert === w)!.zustand;
    s.politik.zustimmung = 70; expect(zustand('stimmung')).toBe('gut');
    s.politik.zustimmung = 30; expect(zustand('stimmung')).toBe('schlecht');
    s.hunger = 0.5; expect(zustand('versorgung')).toBe('schlecht');
    for (const a of ampel(p)) { expect(a.text.length).toBeGreaterThan(8); expect(a.text.length).toBeLessThan(80); }
  });

  it('erklären jeden Wert, das Stärkste zuerst, und sagen bei Schlechtem, was hilft', () => {
    spiele(p, 5);
    for (const f of FRAGEN) {
      const w = warum(p, f);
      expect(w.stand, f).toMatch(/\.$/);
      if (f !== 'preise') expect(w.zeilen.length, f).toBeGreaterThan(1);
      for (const z of w.zeilen) { if (!z.gut && z.art !== 'rest') expect(z.hilft, `${f}: ${z.text}`).toMatch(/\.$/); expect(Number.isFinite(z.zahl)).toBe(true); }
    }
    // Erst die Gründe, der größte zuerst. Danach alles Übrige und das Grundvertrauen, und zusammen ergibt es genau die Zustimmung.
    const { zeilen } = warum(p, 'stimmung'), zahlen = zeilen.filter(z => z.art === 'grund').map(z => Math.abs(z.zahl));
    expect(zahlen.length).toBeGreaterThan(1);
    expect(zahlen).toEqual([...zahlen].sort((a, b) => b - a));
    // „Alles Übrige“ lässt sich aufklappen, und seine Posten ergeben zusammen genau die Zahl daneben.
    for (const z of zeilen) if (z.posten) expect(z.posten.reduce((n, y) => n + y.zahl, 0), z.text).toBeCloseTo(z.zahl, 1);
    expect(zeilen.at(-1)!.art).toBe('vertrauen');
    expect(zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(s.politik.zustimmung, 0);
    const geld = warum(p, 'geld').zeilen.reduce((n, z) => n + z.zahl, 0), { vormonat: b } = s;
    expect(geld).toBeCloseTo(b.steuern.lohn + b.steuern.gewinn + b.steuern.verbrauch + b.verkauf + b.handel - b.ausgaben.verwaltung - b.ausgaben.gebaeude - b.ausgaben.gesetze - b.ausgaben.raten, 0);
  });

  it('kennen die nächsten zwölf Monate', () => {
    reich(s); stelle(p, 22);
    expect(fuehreAus(p, 0, { art: 'steuer', was: 'lohn', satz: 25 })).toEqual({ ok: true });
    expect(fuehreAus(p, 0, { art: 'antrag', gesetz: 'mitbestimmung', stufe: 1 })).toEqual({ ok: true });
    fuehreAus(p, 0, { art: 'staatsziel', was: zielauswahl(p, s)[0] });
    fuehreAus(p, 0, { art: 'versprechen', was: 'truemmer' });
    setze(s, 'messe', 25);
    const liste = zeitleiste(p);
    for (const art of ['wahl', 'abstimmung', 'bedenkzeit', 'winter', 'versprechen', 'steuer'] as const) expect(liste.some(t => t.art === art), art).toBe(true);
    expect(liste.every((t, i) => t.in >= 0 && t.in <= 12 && (!i || t.in >= liste[i - 1].in))).toBe(true);
    expect(liste.find(t => t.art === 'wahl')).toMatchObject({ in: 8, datum: 'Juli 1952' });
  });

  it('schätzen Baustellen auf den Monat genau', () => {
    const spiel = neuesSpiel(4);
    let baustelle = -1, geschaetzt = -1;
    for (let i = 0; i < 6 * MONAT && baustelle < 0; i++) {
      if (i % 24 === 0) { const rat = spiel.berater().find(b => b.aktion?.art === 'bauen' && !b.fehlt); if (rat && spiel.befehl(rat.aktion!).ok) { const t = spiel.zeitleiste().find(x => x.art === 'bau')!; baustelle = t.feld; geschaetzt = t.monat; } }
      spiel.vergehe(0.25);
    }
    expect(baustelle).toBeGreaterThanOrEqual(0);
    const fertig = () => !spiel.lage().gebaeude.find(g => g.feld === baustelle)?.bau;
    for (let i = 0; i < 8 * MONAT && !fertig(); i++) spiel.vergehe(0.25);
    expect(Math.abs(spiel.lage().zeit.monat - geschaetzt)).toBeLessThanOrEqual(1);
  });

  it('verabschieden mit drei bis fünf offenen Fäden', () => {
    const pruefe = () => { const f = faeden(p); expect(f.length).toBeGreaterThanOrEqual(3); expect(f.length).toBeLessThanOrEqual(5); for (const x of f) expect(x).toMatch(/[.!?“]$/); expect(new Set(f).size).toBe(f.length); return f; };
    pruefe();
    spiele(p, 26, pruefe);
    expect(pruefe().join()).toMatch(/Wahl/);
  });

  it('vergleichen den ersten Tag mit heute', () => {
    const v = vergleich(p);
    expect(v.damals).toBe('Januar 1950');
    expect(v.zeilen.every(z => z.damals === z.heute && z.besser === null)).toBe(true);
    const ruine = Object.values(p.gebaeude).find(g => g.typ === 'ruine')!;
    reich(s); expect(fuehreAus(p, 0, { art: 'abreissen', gebaeude: ruine.nr })).toEqual({ ok: true });
    const t = vergleich(p).zeilen.find(z => z.name === 'Trümmerfelder')!;
    expect(t.heute).toBe(t.damals - 1);
    expect(t.besser).toBe(true);
    expect(v.zeilen.map(z => z.name)).toEqual(expect.arrayContaining(['Notwohnung', 'Siedlungshaus', 'Gutes Wohnhaus', 'Einwohner', 'Wohnungssuchende', 'Nahrung im Lager', 'Kohle im Lager', 'Güter im Lager', 'Strom', 'Zustimmung']));
  });

  it('stellen Bürger vor, die bleiben, wer sie sind, und aus wahren Gründen reden', () => {
    const haeuser = Object.values(p.gebaeude).filter(g => g.typ === 'wohnhaus' && !g.bau), leute = haeuser.map(g => buerger(p, g.nr)!);
    expect(leute.every(Boolean)).toBe(true);
    expect(new Set(leute.map(b => b.name)).size).toBeGreaterThan(leute.length * 0.8);
    expect(new Set(leute.map(b => b.meinung)).size).toBeGreaterThan(leute.length * 0.4);
    expect(new Set(leute.map(b => b.gruppe)).size).toBe(3);
    haeuser.forEach((g, i) => {
      const { grund, gruppe } = leute[i];
      if (grund) expect(warumImBezirk(p, p.bezirk[g.feld], gruppe), leute[i].meinung).toContain(grund.text);
    });
    // Auf der Straße sagt niemand „Akte“.
    const q = structuredClone(p);
    for (const b of q.staaten[0].bezirke) b.nachhall = [{ text: aktengrund('Es ist Kuchen übrig'), wert: { arbeiter: 40, bauern: 40, unternehmer: 40 } }];
    const kuchen = haeuser.map(g => buerger(q, g.nr)!.meinung);
    expect(kuchen.join()).toContain('Es ist Kuchen übrig');
    expect(kuchen.join()).not.toContain('Akte');
    expect(haeuser.map(g => buerger(land(3), g.nr))).toEqual(leute);
    expect(haeuser.map(g => buerger(land(4), g.nr)!.name)).not.toEqual(leute.map(b => b.name));
    spiele(p, 4);
    haeuser.forEach((g, i) => { const b = buerger(p, g.nr)!; expect([b.name, b.beruf, b.familie, b.alter]).toEqual([leute[i].name, leute[i].beruf, leute[i].familie, leute[i].alter]); });
    expect(buerger(p, Object.values(p.gebaeude).find(g => g.typ === 'ruine')!.nr)).toBeNull();
    expect(buerger(p, 99999)).toBeNull();
  });

  it('sind über die Schnittstelle erreichbar', () => {
    const spiel = neuesSpiel(2);
    expect(spiel.ampel()).toHaveLength(5);
    expect(spiel.warum('geld').titel).toBe('Geld');
    expect(spiel.chronik()).toHaveLength(1);
    expect(spiel.leserbrief()).toBeNull();
    expect(spiel.vergleich().zeilen.length).toBeGreaterThan(9);
    expect(spiel.buerger(spiel.lage().gebaeude.find(g => g.typ === 'wohnhaus')!.nr)).not.toBeNull();
  });
});

describe('Dieselbe Partie', () => {
  it('verläuft bei gleichem Startwert und gleichen Antworten gleich, auch nach dem Laden', () => {
    const lauf = (laden: boolean): string => {
      let q = land(6);
      for (let i = 0; i < 14 * MONAT; i++) {
        if (i % 48 === 0) { const [f] = entscheidungen(q); if (f) fuehreAus(q, 0, (f.wahlen.find(w => !w.grund) ?? f.wahlen[0]).aktion); const b = leserbrief(q); if (b) fuehreAus(q, 0, b.antworten[1].aktion); alleAbfragen(q); }
        if (laden && i === 7 * MONAT) { const e = ausText(alsText(q)); if (!e.ok) throw new Error(e.grund); q = e.partie; }
        schritt(q);
      }
      expect(monat(q)).toBe(14);
      return alsText(q);
    };
    const erst = lauf(false);
    expect(lauf(false)).toBe(erst);
    expect(lauf(true)).toBe(erst);
  });

  it('verweigert Spielstände mit unbekannten Geschichten', () => {
    spiele(p, 8);
    const kaputt = (aendere: (s: Staat) => void): boolean => { const q = JSON.parse(JSON.stringify(p)) as Partie; aendere(q.staaten[0]); return ausText(alsText(q)).ok; };
    expect(kaputt(() => {})).toBe(true);
    expect(kaputt(s => { s.nachspiel = [{ art: 'drache' as never, ab: 3, bezirk: 0 }]; })).toBe(false);
    expect(kaputt(s => { s.gedaechtnis = { reporterin: [{ art: 'reportage', wahl: 9, monat: 1 }] }; })).toBe(false);
    expect(kaputt(s => { s.brief = { art: 'schule', bezirk: 17, nr: 1, bis: 3 }; })).toBe(false);
  });
});
