import { describe, expect, it } from 'vitest';
import { alsText, ausText, datum, fuehreAus, landesgruende, monat, neuanfang, neuePartie, profilVon, schritt, schritteProMonat, ursachen, type Gegenlauf, type Kriegsende, type Partie, type Staat, type Vorwurf } from '../src/logik';
import { gegner, kundgebung } from '../src/gegnersicht';
import { neuesSpiel } from '../src/schnittstelle';
import { klangZurMeldung } from '../src/klang/lage';
import { ereignisMonat } from '../src/logik/ereignisse';
import { briefMonat } from '../src/logik/leserbriefe';
import { gegnerMonat, hofbezirk, istBelegt, istErledigt, missstaende, missstand, vorwurfsgrund } from '../src/logik/gegner';
import { landrat } from '../src/logik/landrat';
import { nachspielart, schnapstermin } from '../src/logik/schnapsideen';
import { politikMonat, wunsch } from '../src/logik/politik';
import { drucke, druckeGegner } from '../src/logik/presse';
import { fasseZusammen, fuehle, stoss } from '../src/logik/stimmung';
import { reichtText, vorschau } from '../src/logik/versorgung';
import { pruefeUmsturz, wahltag as urnen } from '../src/logik/wahl';
import { gebaeudeWerte } from '../src/werte/gebaeude';
import { wahlabend, zeitleiste } from '../src/lagesicht';
import { NACHNAMEN } from '../src/werte/buerger';
import { EREIGNISLISTE, ereigniswerte } from '../src/werte/ereignisse';
import { FIGURENLISTE, figurwerte, type Figur } from '../src/werte/figuren';
import { GEGNER, SORGEN } from '../src/werte/gegner';
import { GELAENDE } from '../src/werte/karte';
import { LAGE } from '../src/werte/lage';
import { EIGENES_GESETZ, gegnerfigur, GEGNERFIGUREN, GEGNERPRESSE, GEGNERRAHMEN, GEGNERTITEL, NACHSPIEL, REDEN, REDEN_NUECHTERN, SPRUCH_NUECHTERN, UEBERNAHME, UEBERNOMMENTEXTE, VERSPRECHENTEXTE, VORWURFTEXTE, WAHLBLATT, type Vorwurfsart } from '../src/werte/gegnertexte';
import { GRUPPENLISTE, WAHL, type Oppositionspartei } from '../src/werte/politik';
import { ANLAESSE, type Anlass } from '../src/werte/presse';
import { LANDRAT } from '../src/werte/rat';
import { fuelle, imBezirk } from '../src/werte/themen';
import { setzeStimmung } from './hilfen';
import { mitArmee, spieleWeg } from './nachhallhilfen';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const kopie = (p: Partie): Partie => JSON.parse(JSON.stringify(p));
const PARTEIEN = Object.keys(GEGNERFIGUREN) as Oppositionspartei[];
const zumMonat = (p: Partie, m: number): void => { p.takt = m * schritteProMonat(p); };
/** Nur die Gegenseite rechnet ab, sonst bewegt sich nichts. */
const nurGegner = (p: Partie, m = monat(p)): void => { zumMonat(p, m); const [s] = p.staaten; gegnerMonat(p, s, ursachen(p, s), s.politik.wahl - m); };
/** Überall leere Bänke, damit in den Zahlen nur Vorwürfe stehen */
const STUMM: Gegenlauf['reise'] = GEGNER.reden.map((r, bezirk) => ({ bezirk, monat: WAHL.erste - r, leer: true }));
/** Eine Partie, in der genau diese Vorwürfe auf dem Tisch liegen */
function streit(vorwuerfe: Vorwurf[], partei: Oppositionspartei = 'arbeiterpartei', p = land()): Partie { p.staaten[0].gegner = { wahl: WAHL.erste, partei, seit: 18, vorwuerfe, reise: structuredClone(STUMM) }; return p; }
/** Was Einträge der Gegenseite im ganzen Land kosten */
const kostet = (s: Staat, passt: (text: string) => boolean = () => true): number => {
  const leute = s.bezirke.reduce((n, b) => n + b.einwohner, 0);
  return -s.bezirke.reduce((n, b) => n + b.nachhall.filter(x => x.gegner && passt(x.text)).reduce((k, x) => k + GRUPPENLISTE.reduce((j, g) => j + (x.wert[g] ?? 0) * b.anteile[g], 0), 0) * b.einwohner / leute, 0) || 0;
};
const WORT: Vorwurf = { art: 'wort', was: 'brot', war: 12, damals: 1 }, ZEUGE: Vorwurf = { art: 'zeuge', was: 'gewerkschafter', war: 12, damals: 1 }, STEUER: Vorwurf = { art: 'steuer', was: 'lohn', war: 18, damals: 45 };

/** Streit oder Krieg gingen im Monat 12 zu Ende. */
const vorbei = (p: Partie, mehr: Partial<Kriegsende>): void => { p.krieg = { kasse: 1, ende: { friede: null, monat: 12, dauer: 6, gefallen: [0, 0], zivil: 0, kosten: 0, zoll: null, heimkehrer: [], gelesen: true, ...mehr } }; };
const friede = (sieger: -1 | 0 | 1): Partial<Kriegsende> => ({ friede: { sieger } as Kriegsende['friede'], gefallen: [4230, 900], heimkehrer: [{ monat: 15, leute: 9000 }] });

describe('Antritt', () => {
  it('es tritt an, wessen Wähler am weitesten unter dem Üblichen liegen, zwölf Monate vor der Wahl', () => {
    for (const partei of PARTEIEN) {
      const p = land(), [s] = p.staaten, { gruppe } = gegnerfigur(partei);
      setzeStimmung(p, Object.fromEntries(PARTEIEN.map(x => [gegnerfigur(x).gruppe, gegnerfigur(x).ueblich + (x === partei ? -3 : 0)])));
      nurGegner(p, WAHL.erste - GEGNER.antritt - 1);
      expect(s.gegner).toBeUndefined();
      nurGegner(p, WAHL.erste - GEGNER.antritt);
      expect(s.gegner).toMatchObject({ partei, wahl: WAHL.erste, seit: 18 });
      expect(gegnerfigur(s.gegner!.partei).gruppe).toBe(gruppe);
    }
  });

  it('bei der nächsten Wahl zählt, wer seit der letzten am meisten verloren hat', () => {
    const p = land(), [s] = p.staaten, q = s.politik;
    setzeStimmung(p, { arbeiter: 60, bauern: 40, unternehmer: 60 });
    nurGegner(p, 18);
    expect(s.gegner!.partei).toBe('hofbund');
    nurGegner(p, WAHL.erste);
    expect(s.gegner!.stimmung).toEqual(q.stimmung);
    q.wahl = WAHL.erste + WAHL.alle;
    setzeStimmung(p, { arbeiter: 50, bauern: 38, unternehmer: 58 });
    nurGegner(p, q.wahl - GEGNER.antritt - 1);
    expect(s.gegner!.wahl).toBe(WAHL.erste);
    nurGegner(p, q.wahl - GEGNER.antritt);
    expect(s.gegner).toMatchObject({ partei: 'arbeiterpartei', wahl: q.wahl });
  });
});

describe('Vorwürfe', () => {
  /** Je Art: wer sie erhebt, was vorher war, und was sie erledigt. Ein verlorener Krieg lässt sich nicht beheben. */
  const FAELLE: Record<Exclude<Vorwurfsart, 'kurios' | 'krieg'>, { partei?: Oppositionspartei; war: (p: Partie, s: Staat) => void; behebe: (p: Partie, s: Staat) => void }> = (() => {
    const stilllegen = (passt: (typ: Parameters<typeof gebaeudeWerte>[0]) => boolean) => (p: Partie) => { for (const g of Object.values(p.gebaeude)) if (passt(g.typ)) g.bau = { ...(g.bau ?? { offen: [], rest: 1 }) } as never; };
    const eroeffnen = (p: Partie, s: Staat) => { for (const g of Object.values(p.gebaeude)) g.bau = null; for (const b of s.bezirke) b.einwohner *= 0.2; };
    const erlebnis = (figur: Figur) => { const art = EREIGNISLISTE.find(a => ereigniswerte(a).figur === figur && ereigniswerte(a).wahlen.some(w => w.gunst === -1))!; return { art, wahl: ereigniswerte(art).wahlen.findIndex(w => w.gunst === -1), monat: 12 }; };
    return {
      wort: { war: (p, s) => { zumMonat(p, 12); drucke(p, s, 'gebrochen', -1, { titel: 'x' }, 'brot'); }, behebe: (p, s) => drucke(p, s, 'gehalten', -1, { titel: 'x' }, 'arbeit') },
      hunger: { war: (p, s) => { zumMonat(p, 12); drucke(p, s, 'hunger'); p.chronik.at(-1)!.was = 'schwer'; s.vorrat.nahrung = 0; }, behebe: (_, s) => { s.vorrat.nahrung = 500; } },
      kaelte: { war: (p, s) => { zumMonat(p, 12); drucke(p, s, 'kaelte'); p.chronik.at(-1)!.was = 'schwer'; s.vorrat.kohle = 0; }, behebe: (_, s) => { s.vorrat.kohle = 500; } },
      streik: { war: (p, s) => { zumMonat(p, 12); drucke(p, s, 'streikBauern', 5); s.bezirke[5].streik = { gruppe: 'bauern', ab: 20, bis: 40 }; }, behebe: (_, s) => { s.bezirke[5].streik = null; } },
      steuer: { partei: 'wirtschaft', war: (_, s) => { s.steuern.gewinn = 45; }, behebe: (_, s) => { s.steuern.gewinn = 30; } },
      zensur: { war: (_, s) => { s.politik.gesetze.presse = 1; }, behebe: (_, s) => { s.politik.gesetze.presse = 0; } },
      zeuge: { war: (_, s) => { s.gedaechtnis.gewerkschafter = [erlebnis('gewerkschafter')]; }, behebe: (p, s) => { s.bezirke[1].besuchAb = s.politik.besuchAb = 0; s.geld = 100; expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 }).ok).toBe(true); } },
      schnaps: { war: (_, s) => { s.schnaps = [{ was: 'mond', seit: 16 }]; s.geld = 20; }, behebe: (_, s) => { s.geld = 150; } },
      wohnungsnot: { war: (_, s) => { for (const b of s.bezirke) b.suchende = 60; }, behebe: (_, s) => { for (const b of s.bezirke) b.suchende = 10; } },
      arbeitslos: { war: stilllegen(typ => !!gebaeudeWerte(typ).arbeiter), behebe: eroeffnen },
      truemmer: { war: () => {}, behebe: p => { for (const g of Object.values(p.gebaeude)) if (g.typ === 'ruine') delete p.gebaeude[g.nr]; } },
      hoefe: { partei: 'hofbund', war: stilllegen(typ => typ === 'bauernhof' || typ === 'viehhof'), behebe: eroeffnen },
      werkstoff: { partei: 'wirtschaft', war: (p, s) => { for (const w of Object.keys(s.vorrat) as (keyof Staat['vorrat'])[]) s.vorrat[w] = 0; for (const g of Object.values(p.gebaeude)) { g.imGang = false; g.eingang = {}; } }, behebe: p => { for (const g of Object.values(p.gebaeude)) g.imGang = true; } },
      baustelle: { war: (p, s) => { s.amtszeit = { nr: 2, seit: 0, erste: monat(p), themen: [], akten: 0, antworten: {}, dank: {}, geschlagen: [], erfolge: 0, lehre: { art: 'baustelle' } }; s.werke = [{ was: 'autobahn', seit: 1, feld: -1, stand: 6, bezahlt: 0, stufen: [], ruht: 6 }]; }, behebe: (_, s) => { s.werke![0].ruht = 0; s.werke![0].stand++; } },
      zoll: { war: p => vorbei(p, { ohne: 'zollvertrag', zoll: { geld: 6, bis: 60 } }), behebe: p => { p.krieg!.ende!.zoll!.bis = 26; } },
    };
  })();
  it.each(Object.entries(FAELLE) as [Vorwurfsart, (typeof FAELLE)['wort']][])('%s: steht auf dem Tisch, kostet, und ist nach dem Beheben ganz weg', (art, { partei = 'arbeiterpartei', war, behebe }) => {
    const p = land(), [s] = p.staaten;
    setzeStimmung(p, Object.fromEntries(GRUPPENLISTE.map(g => [g, g === gegnerfigur(partei).gruppe ? 45 : 60])));
    war(p, s);
    nurGegner(p, 18);
    expect(s.gegner!.partei).toBe(partei);
    const v = s.gegner!.vorwuerfe.find(x => x.art === art)!;
    expect(v, JSON.stringify(s.gegner!.vorwuerfe)).toBeDefined();
    // Allein auf dem Tisch, damit die Zahl unten nur von ihm kommt.
    s.gegner!.vorwuerfe = [v];
    s.gegner!.reise = structuredClone(STUMM);
    nurGegner(p, 27);
    const teuer = kostet(s);
    expect(teuer).toBeGreaterThan(0.1);
    if (art === 'zeuge') { const { zustimmung } = s.politik; behebe(p, s); expect(v.weg).toBe(27); expect(kostet(s)).toBe(0); expect(s.politik.zustimmung).toBeGreaterThan(zustimmung + teuer); return; }
    behebe(p, s);
    fasseZusammen(s);
    const { zustimmung } = s.politik;
    nurGegner(p, 28);
    expect(v.weg).toBe(28);
    expect(kostet(s)).toBe(0);
    expect(s.politik.zustimmung).toBeCloseTo(zustimmung + teuer, 9);
    expect(s.bezirke.every(b => b.nachhall.length === 0)).toBe(true);
    // Gelöst bleibt gelöst, auch wenn alles wiederkommt.
    war(p, s);
    nurGegner(p, 29);
    expect([v.weg, kostet(s)]).toEqual([28, 0]);
  });

  it('Ein verlorener Krieg steht ganz oben und geht nicht mehr weg, zugegeben zählt er halb. Wer gewinnt, sich einigt oder freikauft, hört nichts davon', () => {
    const arten = (mehr: Partial<Kriegsende> | null, tu: (s: Staat) => void = () => {}): Vorwurf[] => { const p = land(), [s] = p.staaten; if (mehr) vorbei(p, mehr); tu(s); nurGegner(p, 18); return s.gegner!.vorwuerfe; };
    expect(arten(friede(1))[0]).toEqual({ art: 'krieg', war: 12, damals: 4200 }); expect(arten({ ohne: 'zollvertrag', zoll: { geld: 6, bis: 60 } })[0]).toEqual({ art: 'zoll', war: 12, damals: 6 });
    const ohne = arten(null); for (const mehr of [friede(0), friede(-1), { ohne: 'uebergabe' }, { ohne: 'zollvertrag' }] as Partial<Kriegsende>[]) expect(arten(mehr)).toEqual(ohne);
    // Was vor der letzten Wahl geschah, ist schon abgerechnet.
    expect(arten(friede(1), s => { s.politik.letzteWahl = { monat: 13 } as never; })).toEqual(ohne);
    const p = land(), [s] = p.staaten, v: Vorwurf = { art: 'krieg', war: 12, damals: 4200 }; vorbei(p, friede(1)); streit([v], 'arbeiterpartei', p);
    nurGegner(p, 27); const voll = kostet(s); expect(voll).toBeGreaterThan(0.1); v.zu = true; nurGegner(p, 27); expect(kostet(s)).toBeCloseTo(voll / 2, 6); nurGegner(p, 29); expect(v.weg).toBeUndefined();
  });
  it('Im Radio zählt, was wirklich war: Für den Zoll fiel niemand, und nach dem Krieg sind die Verwundeten daheim', () => {
    const p = land(), g = streit([{ art: 'krieg', war: 12, damals: 4200 }, { art: 'zoll', war: 12, damals: 6 }], 'arbeiterpartei', p).staaten[0].gegner!; vorbei(p, friede(1));
    const beleg = (m: number, art: Vorwurfsart): boolean => { zumMonat(p, m); return istBelegt(p, p.staaten[0], g, art); };
    expect([beleg(14, 'krieg'), beleg(15, 'krieg'), beleg(14, 'zoll')]).toEqual([false, true, true]);
  });
  it('In einer gespielten Partie mit Zollvertrag kommt der Zoll zur Sprache, ohne Streit nicht', () => {
    const p = spieleWeg(mitArmee(), 'vertrag', 40, undefined, q => !!q.staaten[0].gegner && q.staaten[0].gegner.wahl > WAHL.erste), g = p.staaten[0].gegner!;
    expect(p.krieg!.ende!.ohne).toBe('zollvertrag'); expect(g.vorwuerfe[0]).toEqual({ art: 'zoll', war: p.krieg!.ende!.monat, damals: p.krieg!.ende!.zoll!.geld }); expect(ausText(alsText(p)).ok).toBe(true);
  });

  it('beheben lohnt sich: Jeder offene Vorwurf weniger hebt die Stimmung, in jedem Monat ab der ersten Rede', () => {
    const lagen = [0, 1, 2, 3].map(offen => streit([WORT, ZEUGE, STEUER].map((v, i) => i < offen ? { ...v } : { ...v, weg: 19 })));
    for (const p of lagen) p.staaten[0].steuern.lohn = 45;
    for (let m = WAHL.erste - GEGNER.reden[0]; m < WAHL.erste; m++) {
      for (const p of lagen) { zumMonat(p, m); p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 200; politikMonat(p, p.staaten[0], 1); }
      const werte = lagen.map(p => p.staaten[0].politik.zustimmung);
      for (let i = 1; i < werte.length; i++) expect(werte[i], `Monat ${m}, ${i} offen`).toBeLessThan(werte[i - 1] - 0.1);
    }
  });

  it('vor der ersten Rede kosten sie nichts, am Wahltag höchstens anderthalb Punkte je Vorwurf', () => {
    const p = streit([{ ...WORT }, { ...ZEUGE }, { ...STEUER }]), [s] = p.staaten;
    s.steuern.lohn = 45;
    const { zustimmung } = s.politik;
    for (let m = 18; m < 25; m++) nurGegner(p, m);
    expect(s.politik.zustimmung).toBe(zustimmung);
    expect(s.bezirke.every(b => !b.nachhall.length)).toBe(true);
    for (let m = 25; m < 30; m++) { nurGegner(p, m); expect(kostet(s)).toBeCloseTo(3 * GEGNER.jeMonat * (m - 24), 9); }
    expect(s.politik.zustimmung).toBeCloseTo(zustimmung - 4.5, 9);
    // Die eigenen Leute trifft es doppelt.
    const [{ wert }] = s.bezirke[0].nachhall;
    expect(wert.arbeiter).toBeCloseTo(2 * wert.bauern!, 9);
  });

  it('sie verklingen nicht, auch nicht die kleinen, und nach der Wahl doch', () => {
    const p = streit([{ ...WORT }]), [s] = p.staaten, text = vorwurfsgrund(s.gegner!, WORT), wert = () => s.bezirke.map(b => b.nachhall.find(x => x.text === text)?.wert ?? null);
    nurGegner(p, 25);
    const vorher = kopie(wert() as never);
    expect(Math.abs(wert()[0]!.bauern!)).toBeLessThan(0.4);
    fuehle(p, s);
    expect(wert()).toEqual(vorher);
    nurGegner(p, 29);
    const voll = wert()[0]!.arbeiter!;
    nurGegner(p, 30);
    expect(s.bezirke[0].nachhall[0]).not.toHaveProperty('gegner');
    fuehle(p, s);
    expect(wert()[0]!.arbeiter).toBeGreaterThan(voll);
    for (let i = 0; i < 12; i++) fuehle(p, s);
    expect(wert()).toEqual(s.bezirke.map(() => null));
  });

  it('ohne eigene Tat gibt es höchstens Sorgen, und keine Trümmer, wenn die Hälfte geräumt ist', () => {
    for (const startwert of [1, 7, 23]) for (const partei of PARTEIEN) {
      const p = land(startwert), [s] = p.staaten, tritt = () => { delete s.gegner; setzeStimmung(p, Object.fromEntries(GRUPPENLISTE.map(g => [g, g === gegnerfigur(partei).gruppe ? 40 : 60]))); nurGegner(p, 18); return s.gegner!.vorwuerfe.map(v => v.art); };
      expect([...SORGEN, 'kurios']).toEqual(expect.arrayContaining(tritt()));
      const ruinen = Object.values(p.gebaeude).filter(g => g.typ === 'ruine');
      for (const g of ruinen.slice(0, Math.ceil(ruinen.length / 2))) delete p.gebaeude[g.nr];
      expect(tritt()).not.toContain('truemmer');
      // Alte Taten, alte Einträge ohne Anlass und verfallene Akten sind kein Beleg.
      p.chronik.push({ nr: 1, monat: 12, text: 'Versprechen gebrochen', art: 'wende', bezirk: -1, wichtig: true, ton: 'schlecht' });
      s.politik.letzteWahl = { monat: 15 } as never;
      FAELLE.wort.war(p, s); FAELLE.zeuge.war(p, s);
      expect([...SORGEN, 'kurios']).toEqual(expect.arrayContaining(tritt()));
      s.politik.letzteWahl = null;
      for (const f of FIGURENLISTE) s.gedaechtnis[f] = s.gedaechtnis.gewerkschafter!.map(e => ({ ...e, verpasst: true }));
      expect(tritt()).not.toContain('zeuge');
    }
  });

  it('sofort gestrichen wird nach jedem Befehl und jede Woche, und zurück kommt genau, was er gekostet hat', () => {
    // Dieselbe Steuersenkung, einmal mit und einmal ohne diesen Vorwurf: Danach steht beides gleich da.
    const p = streit([{ ...STEUER }, { ...WORT }]), ohne = streit([{ ...STEUER, weg: 18 }, { ...WORT }]), [s] = p.staaten;
    for (const x of [p, ohne]) { x.staaten[0].steuern.lohn = 45; nurGegner(x, 27); }
    expect(s.politik.zustimmung).toBeLessThan(ohne.staaten[0].politik.zustimmung - 0.8);
    for (const x of [p, ohne]) expect(fuehreAus(x, 0, { art: 'steuer', was: 'lohn', satz: 20 }).ok).toBe(true);
    expect(s.gegner!.vorwuerfe.map(v => v.weg)).toEqual([27, undefined]);
    expect(p.meldungen.at(-1)!.text).toMatch(/streicht „Lohnsteuer“ aus der Rede/);
    expect(s.politik.zustimmung).toBeCloseTo(ohne.staaten[0].politik.zustimmung, 9);
    // Was von selbst besser wird, fällt spätestens nach einer Woche weg.
    const q = streit([{ art: 'truemmer', war: 18, damals: 40 }]), [u] = q.staaten;
    nurGegner(q, 26);
    for (const g of Object.values(q.gebaeude)) if (g.typ === 'ruine') delete q.gebaeude[g.nr];
    for (let i = 0; i < schritteProMonat(q) / 4; i++) { expect(u.gegner!.vorwuerfe[0].weg).toBeUndefined(); schritt(q); }
    expect(u.gegner!.vorwuerfe[0].weg).toBe(26);
  });

  it('am Wahltag zählt nur, was dann noch stimmt', () => {
    const bis = (tu: (p: Partie, s: Staat) => void, vorwurf: Vorwurf) => {
      const p = streit([{ ...vorwurf }]), [s] = p.staaten;
      s.steuern.lohn = 45;
      s.bezirke.forEach((b, i) => { b.suchende = i ? 0 : 60; });
      nurGegner(p, 29);
      expect(kostet(s)).toBeGreaterThan(0.2);
      p.takt = WAHL.erste * schritteProMonat(p) - 1;
      tu(p, s);
      s.vorrat.nahrung = s.vorrat.kohle = 200;
      schritt(p);
      return -s.politik.letzteWahl!.rechnung.gruende.filter(([text]) => text.startsWith('Schürkamp: ')).reduce((n, [, zahl]) => n + zahl, 0);
    };
    const NOT: Vorwurf = { art: 'wohnungsnot', war: 18, damals: 60 };
    expect(bis((_, s) => { s.steuern.lohn = 20; }, STEUER)).toBeCloseTo(0, 9);
    expect(bis(() => {}, STEUER)).toBeCloseTo(1.5, 1);
    // Eine Sorge, die fast vorbei ist, kostet auch am Wahltag fast nichts mehr.
    const voll = bis(() => {}, NOT), rest = bis((_, s) => { s.bezirke[0].suchende = 24; }, NOT);
    expect(rest).toBeGreaterThan(0);
    expect(rest).toBeLessThan(voll / 2);
  });

  it('gegen Hunger hilft, was die Ampel gut nennt, und der Zettel sagt dasselbe wie sie', () => {
    const p = streit([{ art: 'hunger', war: 12, damals: 1 }]), [s] = p.staaten, stand = () => gegner(p, false)!.vorwuerfe[0].loesung;
    zumMonat(p, 25);
    s.vorrat.nahrung = 5;
    const { reicht } = vorschau(p, 0);
    expect(reicht.nahrung).toBeLessThan(GEGNER.vorrat);
    expect(stand()).toBe(`Sorg dafür, dass die Nahrung noch zwei Monate reicht. ${reichtText('Die Nahrung', reicht.nahrung)}`);
    expect(istErledigt(p, s, s.gegner!.vorwuerfe[0])).toBe(false);
    s.vorrat.nahrung = 500;
    expect(istErledigt(p, s, s.gegner!.vorwuerfe[0])).toBe(true);
    s.hunger = 0.2;
    expect(istErledigt(p, s, s.gegner!.vorwuerfe[0])).toBe(false);
    expect(stand()).toMatch(/ Heute hungern Menschen\.$/);
  });

  it('fehlen Höfe, führen die Beraterin und „Zeigen, wo“ in einen Bezirk, in dem wirklich einer fehlt, und dort zählt er', () => {
    for (const startwert of [2, 7, 23]) {
      const p = streit([{ art: 'hoefe', war: 18, damals: 9 }], 'hofbund', land(startwert)), [s] = p.staaten;
      zumMonat(p, 20);
      Object.assign(s.vorrat, { holz: 200, stein: 200 }); s.geld = 500;
      for (let i = 0; i < 4; i++) {
        const fehlt = missstaende(p, s, 'hoefe'), { ziel, loesung } = gegner(p, false)!.vorwuerfe[0];
        if (!fehlt.some(Boolean)) break;
        const nr = fehlt.indexOf(Math.max(...fehlt));
        expect(loesung).toContain(imBezirk(s.bezirke[nr].name));
        if (ziel?.art !== 'bauen') throw new Error(`${startwert}: kein Platz ${loesung}`);
        expect([ziel.typ, p.bezirk[ziel.feld]]).toEqual(['bauernhof', nr]);
        const rat = landrat(p).find(v => v.aktion.art === 'bauen' && ['bauernhof', 'viehhof'].includes(v.aktion.typ));
        if (rat?.aktion.art === 'bauen') expect(p.bezirk[rat.aktion.feld]).toBe(nr);
        expect(fuehreAus(p, 0, { art: 'bauen', typ: 'bauernhof', feld: ziel.feld }).ok).toBe(true);
        // Was im Bau ist, zählt schon für den nächsten Platz.
        const danach = hofbezirk(p, s);
        if (danach >= 0) expect(fehlt[danach] - Number(danach === nr)).toBe(Math.max(...fehlt.map((n, x) => n - Number(x === nr))));
        const neu = Object.values(p.gebaeude).at(-1)!;
        neu.bau = null;
        expect(missstaende(p, s, 'hoefe')[nr]).toBeLessThan(fehlt[nr]);
      }
    }
  });

  it('eine Sorge schrumpft mit und kostet nie mehr als das Problem selbst', () => {
    const p = streit([{ art: 'wohnungsnot', war: 18, damals: 60 }]), [s] = p.staaten, text = vorwurfsgrund(s.gegner!, s.gegner!.vorwuerfe[0]), werte: number[] = [];
    for (const suchende of [600, 60, 50, 40, 30, 21]) {
      s.bezirke.forEach((b, i) => { b.suchende = i ? 0 : suchende; });
      nurGegner(p, 29);
      const selbst = -landesgruende(p, s).gruende.find(x => x.text === 'Wohnungsnot')!.zahl;
      expect(missstand(p, s, 'wohnungsnot')).toBe(suchende);
      expect(kostet(s), `${suchende}`).toBeLessThanOrEqual(selbst + 1e-9);
      werte.push(kostet(s, x => x === text));
    }
    expect(werte[0]).toBeLessThanOrEqual(GEGNER.jeMonat * 5 + 1e-9);
    expect([...werte].sort((a, b) => b - a)).toEqual(werte);
    expect(werte.at(-1)).toBeGreaterThan(0);
    expect(werte.at(-1)).toBeLessThan(0.2);
    // Läuft es anderswo gut, macht das die Lücke nicht kleiner. So steht es auch in den Gründen.
    const q = streit([{ art: 'hoefe', war: 18, damals: 3 }], 'hofbund'), [t] = q.staaten;
    for (const g of Object.values(q.gebaeude)) if (g.typ === 'bauernhof' && q.bezirk[g.feld] === 5) delete q.gebaeude[g.nr];
    nurGegner(q, 29);
    expect(kostet(t)).toBeGreaterThan(0);
    expect(kostet(t)).toBeLessThanOrEqual(-landesgruende(q, t).gruende.find(x => x.text === 'Zu wenige Höfe')!.zahl + 1e-9);
  });

  it('jeder Punkt hat einen Namen, auch wenn eine Gruppe schon am Boden liegt', () => {
    const p = streit([{ ...WORT }, { ...ZEUGE }]), [s] = p.staaten;
    setzeStimmung(p, { arbeiter: 36, bauern: 30, unternehmer: 60 });
    for (let m = 25; m < 30; m++) {
      zumMonat(p, m);
      const vorher = landesgruende(p, s);
      nurGegner(p);
      const { grundwert, gruende, unterwegs } = landesgruende(p, s);
      expect(unterwegs).toBeCloseTo(vorher.unterwegs, 9);
      expect(grundwert + unterwegs + gruende.reduce((n, x) => n + x.zahl, 0)).toBeCloseTo(s.politik.zustimmung, 9);
      expect(-gruende.filter(x => x.text.startsWith('Schürkamp: ')).reduce((n, x) => n + x.zahl, 0)).toBeCloseTo(kostet(s), 9);
      for (const b of s.bezirke) { expect(b.stimmung.arbeiter).toBeGreaterThanOrEqual(GEGNER.boden - 1e-9); expect(b.stimmung.bauern).toBe(30); }
    }
  });

  it('der Rat hinter einer Sorge schickt dich dorthin, wo sie wirklich drückt', () => {
    const p = streit([{ art: 'wohnungsnot', war: 18, damals: 60 }]), [s] = p.staaten;
    s.bezirke.forEach((b, i) => { b.suchende = i === 4 ? 60 : 0; });
    nurGegner(p, 29);
    expect(landesgruende(p, s).gruende.find(x => x.text === 'Schürkamp: Wohnungsnot')).toMatchObject({ bezirk: 4, thema: 'wohnungsnot', hilft: expect.stringMatching(/^Vor allem in Schwaben\. Dort Wohnhäuser bauen/) });
  });

  it('schwere Not steht in der Chronik, ein knapper Monat nicht', () => {
    for (const schwer of [true, false]) {
      const p = land(), [s] = p.staaten;
      for (let i = 0; i < 4 * schritteProMonat(p); i++) { s.vorrat.nahrung = schwer || i > schritteProMonat(p) * 0.8 && i < schritteProMonat(p) ? 0 : 200; schritt(p); }
      const e = p.chronik.filter(c => c.anlass === 'hunger');
      expect(e.length).toBeGreaterThan(0);
      expect(e.some(c => c.was === 'schwer')).toBe(schwer);
    }
  });
});

describe('Reisen und Reden', () => {
  /** Eine Partie im Wahlkampf. Die Vorwürfe sind leer, damit nur Reden zählen. */
  const tour = (partei: Oppositionspartei = 'arbeiterpartei', vorwuerfe: Vorwurf[] = []): Partie => { const p = streit(vorwuerfe, partei); p.staaten[0].geld = 1000; p.staaten[0].gegner!.reise = [{ bezirk: p.staaten[0].bezirke.findIndex(b => b.name === gegnerfigur(partei).heim), monat: 25 }]; return p; };
  const besuch = (p: Partie, bezirk: number) => fuehreAus(p, 0, { art: 'besuch', bezirk });
  const reden = (s: Staat, nr: number) => s.bezirke[nr].nachhall.find(x => x.gegner === 'rede');

  it('die erste Rede hält jeder daheim, jede Station steht genau einen Monat vorher fest', () => {
    for (const partei of PARTEIEN) {
      const p = land(), [s] = p.staaten, { gruppe, heim } = gegnerfigur(partei);
      setzeStimmung(p, Object.fromEntries(GRUPPENLISTE.map(g => [g, g === gruppe ? 45 : 60])));
      let vorher: Gegenlauf['reise'] = [];
      for (let m = 18; m < WAHL.erste; m++) {
        // Die Lage ändert sich ständig, eine festgelegte Station nie.
        s.bezirke.forEach((b, i) => { b.stimmung[gruppe] = 45 + (i * 7 + m * 5) % 13; });
        const leute = (i: number) => s.bezirke[i].einwohner * s.bezirke[i].anteile[gruppe] * (100 - s.bezirke[i].stimmung[gruppe]);
        nurGegner(p, m);
        s.gegner!.vorwuerfe = [];
        const { reise } = s.gegner!, rest = WAHL.erste - m;
        expect(reise.slice(0, vorher.length)).toEqual(vorher);
        expect(reise.map(r => r.monat)).toEqual(GEGNER.reden.filter((r, i) => i === 0 || r >= rest - 1).map(r => WAHL.erste - r));
        expect(s.bezirke[reise[0].bezirk].name).toBe(heim);
        if (reise.length > vorher.length && vorher.length) { const neu = reise.at(-1)!.bezirk; s.bezirke.forEach((_, i) => { if (!vorher.some(r => r.bezirk === i) && !reden(s, i)) expect(leute(neu)).toBeGreaterThanOrEqual(leute(i) - 1e-6); }); }
        vorher = structuredClone(reise);
      }
      expect(new Set(vorher.map(r => r.bezirk)).size).toBe(GEGNER.reden.length);
      for (const r of vorher) expect(reden(s, r.bezirk)?.wert).toMatchObject({ [gruppe]: -GEGNER.rede });
    }
  });

  it('eine Rede trifft die eigenen Leute mit acht, die anderen mit vier Punkten und niemanden unter 35', () => {
    const p = tour(), [s] = p.staaten;
    setzeStimmung(p, { arbeiter: 60, bauern: 37, unternehmer: 30 });
    const vorher = kopie(s.bezirke as never) as unknown as Staat['bezirke'];
    nurGegner(p, 25);
    expect(s.bezirke[1].stimmung).toEqual({ arbeiter: 52, bauern: 35, unternehmer: 30 });
    expect(reden(s, 1)).toEqual({ text: 'Schürkamp: Reden', wert: { arbeiter: -8, bauern: -2 }, gegner: 'rede', thema: 'gegenseite' });
    s.bezirke.forEach((b, i) => { if (i !== 1) expect(b.stimmung).toEqual(vorher[i].stimmung); });
    // Unter Aufsicht steht weniger davon in der Zeitung.
    const q = tour(), [t] = q.staaten;
    setzeStimmung(q, { arbeiter: 60, bauern: 60, unternehmer: 60 });
    t.politik.gesetze.presse = 1;
    nurGegner(q, 25);
    expect(t.bezirke[1].stimmung.arbeiter).toBeGreaterThan(52);
    expect(t.bezirke[1].stimmung.arbeiter).toBeLessThan(60);
  });

  it('sie verklingt wie jeder Ärger und löst keine Welle aus', () => {
    const mit = tour(), ohne = tour();
    ohne.staaten[0].gegner!.reise[0].leer = true;
    for (const p of [mit, ohne]) nurGegner(p, 25);
    // Ohne den Nachhall bleibt die Grundstimmung. Die Gruppen gleichen sich untereinander an, im Mittel eines Bezirks ändert das nichts.
    const grund = (s: Staat) => s.bezirke.map(b => GRUPPENLISTE.reduce((n, g) => n + b.anteile[g] * (b.stimmung[g] - b.nachhall.reduce((k, x) => k + (x.wert[g] ?? 0), 0)), 0));
    for (let i = 0; i < 4; i++) {
      grund(mit.staaten[0]).forEach((x, nr) => expect(x).toBeCloseTo(grund(ohne.staaten[0])[nr], 6));
      const alt = Math.abs(reden(mit.staaten[0], 1)!.wert.arbeiter!);
      for (const p of [mit, ohne]) fuehle(p, p.staaten[0]);
      expect(Math.abs(reden(mit.staaten[0], 1)!.wert.arbeiter!)).toBeLessThan(alt);
      // Ab dem zweiten Monat trägt sich die Erholung selbst ein Stück weiter, das ist die Regel für jeden Anlass.
      if (i === 0) for (const p of [mit, ohne]) p.staaten[0].politik.verlauf.push(p.staaten[0].politik.zustimmung);
      if (i === 0) break;
    }
    grund(mit.staaten[0]).forEach((x, nr) => expect(x).toBeCloseTo(grund(ohne.staaten[0])[nr], 6));
  });

  it('mehr als sechs Punkte kosten Reden und Vorwürfe zusammen nie, und jeder Punkt hat einen Namen', () => {
    const p = tour('arbeiterpartei', [{ ...WORT }, { ...ZEUGE }, { ...STEUER }]), [s] = p.staaten;
    s.steuern.lohn = 45;
    // Fast alle wohnen dort, wo geredet wird.
    s.bezirke.forEach((b, i) => { b.einwohner = i === 1 ? 900 : 10; });
    fasseZusammen(s);
    for (let m = 25; m < WAHL.erste; m++) {
      if (m > 25) s.gegner!.reise = [{ bezirk: 1, monat: m }];
      zumMonat(p, m);
      const vorher = landesgruende(p, s);
      nurGegner(p);
      const { grundwert, gruende, unterwegs } = landesgruende(p, s);
      expect(unterwegs).toBeCloseTo(vorher.unterwegs, 9);
      expect(grundwert + unterwegs + gruende.reduce((n, x) => n + x.zahl, 0)).toBeCloseTo(s.politik.zustimmung, 9);
      expect(kostet(s)).toBeLessThanOrEqual(GEGNER.deckel + 1e-9);
      if (m === 25) expect(kostet(s)).toBeCloseTo(GEGNER.deckel, 9);
    }
    // Wird nicht mehr geredet, wachsen die Vorwürfe weiter. Auch dann bleibt es bei sechs, und die alten Reden geben nach.
    const q = tour('arbeiterpartei', [{ ...WORT }, { ...ZEUGE }, { ...STEUER }]), [u] = q.staaten;
    u.steuern.lohn = 45;
    q.staaten[0].bezirke.forEach((b, i) => { b.einwohner = i === 1 ? 900 : 10; });
    fasseZusammen(u);
    for (let m = 25; m < WAHL.erste; m++) { nurGegner(q, m); expect(kostet(u), `${m}`).toBeCloseTo(GEGNER.deckel, 9); }
    expect(kostet(u, x => x === 'Schürkamp: Reden')).toBeCloseTo(GEGNER.deckel - 4.5, 9);
  });

  it('warst du im Monat davor da, redet er vor leeren Bänken', () => {
    const p = tour(), [s] = p.staaten;
    zumMonat(p, 24);
    expect(besuch(p, 1).ok).toBe(true);
    expect(s.gegner!.reise[0]).toEqual({ bezirk: 1, monat: 25, leer: true });
    nurGegner(p, 25);
    expect(reden(s, 1)).toBeUndefined();
    expect(kostet(s)).toBe(0);
    // Einmal reicht. Danach gilt wieder die Sperre des Bezirks.
    expect(besuch(p, 1)).toMatchObject({ ok: false, grund: expect.stringContaining('erst vor Kurzem') });
  });

  it('fährst du im selben Monat hinterher, ist die Rede vergessen, und zweimal geht das nicht', () => {
    const p = tour(), [s] = p.staaten;
    nurGegner(p, 25);
    const { arbeiter } = s.bezirke[1].stimmung;
    // Eben erst dort gewesen: Hinter einer Rede her darfst du trotzdem.
    s.bezirke[1].besuchAb = 30; s.bezirke[2].besuchAb = 30;
    expect(besuch(p, 2)).toMatchObject({ ok: false, grund: expect.stringContaining('erst vor Kurzem') });
    expect(besuch(p, 1).ok).toBe(true);
    expect(s.gegner!.reise[0]).toEqual({ bezirk: 1, monat: 25, beantwortet: true });
    expect(reden(s, 1)).toBeUndefined();
    expect(s.bezirke[1].stimmung.arbeiter).toBeCloseTo(arbeiter + GEGNER.rede + 9, 9);
    s.politik.besuchAb = 0;
    expect(besuch(p, 1).ok).toBe(false);
  });

  it('hinterherzufahren macht die Rede ungeschehen, mehr nicht', () => {
    const mit = tour(), ohne = tour();
    ohne.staaten[0].gegner!.reise[0].leer = true;
    for (const p of [mit, ohne]) {
      const [s] = p.staaten;
      zumMonat(p, 25);
      fuehle(p, s);
      nurGegner(p);
      expect(besuch(p, 1).ok).toBe(true);
      for (let i = 0; i < 4; i++) fuehle(p, s);
    }
    expect(mit.staaten[0].politik.zustimmung).toBeCloseTo(ohne.staaten[0].politik.zustimmung, 9);
  });

  it('einen Monat zu spät hilft es der Rede nicht mehr, und gesperrt bleibt gesperrt', () => {
    const p = tour(), [s] = p.staaten;
    nurGegner(p, 25);
    s.bezirke[1].besuchAb = 30;
    zumMonat(p, 26);
    expect(besuch(p, 1).ok).toBe(false);
    s.bezirke[1].besuchAb = 0;
    expect(besuch(p, 1).ok).toBe(true);
    expect(reden(s, 1)).toBeDefined();
    expect(s.gegner!.reise[0]).toEqual({ bezirk: 1, monat: 25 });
    // Zwei Monate vor der Rede ist zu früh, die anderen Gründe gelten auch für eine Station.
    const q = tour(), [t] = q.staaten;
    zumMonat(q, 23);
    t.bezirke[1].besuchAb = 26;
    expect(besuch(q, 1).ok).toBe(false);
    zumMonat(q, 24);
    t.geld = 5;
    expect(besuch(q, 1)).toMatchObject({ ok: false, grund: expect.stringContaining('Geld') });
    t.geld = 100;
    t.politik.besuchAb = 25;
    expect(besuch(q, 1).ok).toBe(false);
    t.politik.besuchAb = 24;
    expect(besuch(q, 1).ok).toBe(true);
  });

  it('die Beraterin schickt dich dorthin, wo geredet wird, und sagt, warum', () => {
    const p = tour(), [s] = p.staaten, rat = () => landrat(p).find(v => v.aktion.art === 'besuch')!;
    s.bezirke.forEach(b => { b.einwohner = 50; });
    // Schon zur ersten Rede, fünf Monate vor der Wahl, und keinen Monat früher
    zumMonat(p, 24);
    expect(rat()).toBeUndefined();
    zumMonat(p, 25);
    expect(rat()).toMatchObject({ aktion: { bezirk: 1 }, grund: expect.stringMatching(/^Schürkamp war gerade /) });
    s.gegner!.reise = [{ bezirk: 2, monat: 27 }];
    zumMonat(p, 26);
    expect(rat()).toMatchObject({ aktion: { bezirk: 2 }, grund: expect.stringMatching(/^Schürkamp spricht nächsten Monat .+\. Bist du vorher da, redet er vor leeren Bänken\.$/) });
    zumMonat(p, 27);
    expect(rat()).toMatchObject({ aktion: { bezirk: 2 }, grund: expect.stringMatching(/^Schürkamp war gerade .+\. Fahr hin, dann ist die Rede vergessen\.$/) });
    expect(besuch(p, 2).ok).toBe(true);
    s.politik.besuchAb = 0;
    expect(rat()).toMatchObject({ grund: expect.stringMatching(/^In 3 Monaten wird gewählt\./) });
  });

  it('ein offener Vorwurf rückt nach vorn, was ihn erledigt, und nie handelt mehr als ein Rat von der Gegenseite', () => {
    const nennt = (p: Partie) => landrat(p).filter(v => v.grund.includes('Schürkamp') || v.grund.includes('sagt gegen dich aus'));
    for (const [art, typ, wort] of [['wohnungsnot', 'wohnhaus', 'Wohnungsnot'], ['hoefe', null, 'Fehlende Höfe'], ['truemmer', null, 'Trümmer']] as const) {
      const p = streit([{ art, war: 18, damals: 500 }]), [s] = p.staaten;
      s.geld = 160;
      for (const w of ['holz', 'stein', 'stahl'] as const) s.vorrat[w] = 200;
      zumMonat(p, 19);
      const [mit, zuviel] = nennt(p);
      expect(zuviel).toBeUndefined();
      expect(mit, art).toMatchObject({ vorn: true, grund: expect.stringContaining(`${wort}: Das hält dir Schürkamp in jeder Rede vor. `) });
      if (typ) expect(mit.aktion).toMatchObject({ art: 'bauen', typ });
      s.gegner!.vorwuerfe[0].weg = 19;
      expect(nennt(p)).toEqual([]);
      // Ohne den Vorwurf wäre der Rat weniger wert oder käme gar nicht erst auf den Tisch.
      const ohne = landrat(p).find(v => v.text === mit.text);
      if (ohne) expect(mit.wert / ohne.wert, art).toBeCloseTo(LANDRAT.gegnerGewicht); else expect(mit.wert, art).toBeLessThanOrEqual(LANDRAT.mindestens * LANDRAT.gegnerGewicht);
      s.gegner!.vorwuerfe = [{ ...WORT }, { art: 'schnaps', was: 'bierpreis', war: 18, damals: 60 }, { art: 'kurios', war: 18, damals: 0 }];
      expect(nennt(p), 'dagegen hilft kein Vorschlag').toEqual([]);
    }
    // Redet nächsten Monat jemand, geht das Hinfahren vor.
    const p = streit([{ art: 'wohnungsnot', war: 18, damals: 500 }]), [s] = p.staaten;
    s.geld = 100;
    s.gegner!.reise = [{ bezirk: 2, monat: 27 }];
    zumMonat(p, 26);
    expect(nennt(p).map(v => v.aktion)).toEqual([{ art: 'besuch', bezirk: 2 }]);
    // Bei der Steuer hilft nur, genau diese zu senken.
    const q = streit([{ ...STEUER, was: 'gewinn' }]), [t] = q.staaten;
    t.geld = 900;
    t.steuern.lohn = 45;
    zumMonat(q, 19);
    expect(landrat(q).some(v => v.aktion.art === 'steuer' && v.aktion.was === 'lohn')).toBe(true);
    expect(nennt(q)).toEqual([]);
    t.gegner!.vorwuerfe[0].was = 'lohn';
    expect(nennt(q)).toEqual([expect.objectContaining({ aktion: expect.objectContaining({ was: 'lohn' }), grund: expect.stringMatching(/Lohnsteuer: Das hält dir/) })]);
    // Geht die Lohnsteuer gerade nicht herunter, steht ihr Preis nicht als Grund an einer anderen Steuer.
    nurGegner(q, 29);
    t.steuerAb.lohn = 99;
    t.steuern.verbrauch = 25;
    t.bezirke.forEach(b => { b.einwohner = 100; b.suchende = 0; });
    expect(landesgruende(q, t).gruende.find(x => x.text === 'Schürkamp: Lohnsteuer')!.zahl).toBeLessThan(-LANDRAT.grundAb);
    const andere = landrat(q).find(v => v.aktion.art === 'steuer')!;
    expect(andere.aktion).toMatchObject({ was: 'verbrauch' });
    expect(andere.grund).not.toContain('Lohnsteuer');
  });

  it('einen Zeugen besucht sie, sobald der Wahlkampf läuft', () => {
    const p = streit([{ ...ZEUGE }]), [s] = p.staaten, rat = () => landrat(p).find(v => v.aktion.art === 'besuch'), daheim = s.bezirke.findIndex(b => b.name === figurwerte('gewerkschafter').bezirk);
    s.geld = 100;
    zumMonat(p, WAHL.erste - WAHL.wahlkampf - 1);
    expect(rat()).toBeUndefined();
    zumMonat(p, WAHL.erste - WAHL.wahlkampf);
    expect(rat()).toMatchObject({ vorn: true, aktion: { bezirk: daheim }, grund: expect.stringMatching(/^Kurt Matuschek sagt gegen dich aus\. Fahr hin und hör i[nm] .+ zu, dann ist die Sache aus der Welt\.$/) });
    expect(besuch(p, daheim).ok).toBe(true);
    s.politik.besuchAb = 0;
    expect([s.gegner!.vorwuerfe[0].weg, rat()]).toEqual([24, undefined]);
  });

  it('was die Gegenseite verspricht, kannst du selbst beschließen: Erst der Beschluss halbiert die Reden, nicht der Antrag', () => {
    /** Was eine Rede in Bezirk 1 dort die eigene Gruppe kostet, wenn `vorher` geschehen ist */
    const kosten = (vorher: (p: Partie, s: Staat) => void): number => {
      const p = streit([]), [s] = p.staaten;
      Object.assign(s.gegner!, { versprechen: { gesetz: 'arbeitszeit', stufe: 2 }, reise: [{ bezirk: 1, monat: 27 }] });
      setzeStimmung(p, { arbeiter: 60, bauern: 60, unternehmer: 60 });
      vorher(p, s);
      nurGegner(p, 27);
      return s.bezirke[1].nachhall.find(x => x.gegner === 'rede')!.wert.arbeiter!;
    };
    const voll = kosten(() => {}), antrag = kosten((p, s) => { zumMonat(p, 24); s.geld = 500; expect(fuehreAus(p, 0, { art: 'antrag', gesetz: 'arbeitszeit', stufe: 2 }).ok).toBe(true); expect(s.politik.antrag).toMatchObject({ gesetz: 'arbeitszeit', stufe: 2 }); });
    expect(voll).toBeCloseTo(-GEGNER.rede);
    expect(antrag).toBe(voll);
    expect(kosten((_, s) => { s.politik.gesetze.arbeitszeit = 2; })).toBeCloseTo(voll * GEGNER.uebernommen);
    expect(kosten((_, s) => { s.politik.gesetze.arbeitszeit = 0; }), 'eine andere Stufe ist nicht ihr Versprechen').toBe(voll);
    // Über den Monatswechsel: Angenommen wird im selben Monat, in dem geredet wird, und schon diese Rede ist nur noch halb so laut.
    const p = streit([]), [s] = p.staaten;
    Object.assign(s.gegner!, { versprechen: { gesetz: 'arbeitszeit', stufe: 2 }, reise: [{ bezirk: 1, monat: 27 }] });
    s.politik.antrag = { gesetz: 'arbeitszeit', stufe: 2, am: 27, zusagen: [], rede: 0 } as unknown as Staat['politik']['antrag'];
    s.politik.sitze = { ...s.politik.sitze, volksbund: 0, arbeiterpartei: 100, wirtschaft: 0, hofbund: 0 };
    setzeStimmung(p, { arbeiter: 60, bauern: 60, unternehmer: 60 });
    zumMonat(p, 27);
    politikMonat(p, s, 1);
    expect([s.politik.gesetze.arbeitszeit, s.politik.antrag]).toEqual([2, null]);
    expect(s.bezirke[1].nachhall.find(x => x.gegner === 'rede')!.wert.arbeiter).toBeCloseTo(voll * GEGNER.uebernommen);
  });

  it('zum Übernehmen rät sie nur mit Mehrheit, mit Geld und solange die Wahl weit genug weg ist', () => {
    const p = streit([]), [s] = p.staaten, rat = () => landrat(p).find(v => v.grund.includes('verliert Schürkamp sein Versprechen'));
    const { gesetz, stufe } = s.gegner!.versprechen = wunsch(s, 'arbeiterpartei')!;
    s.politik.sitze = { ...s.politik.sitze, volksbund: 0, arbeiterpartei: 100, wirtschaft: 0, hofbund: 0 };
    s.geld = 400;
    zumMonat(p, WAHL.erste - 4);
    expect(rat()).toMatchObject({ vorn: true, aktion: { art: 'antrag', gesetz, stufe }, grund: expect.stringMatching(/^„.+“ hätte eine Mehrheit\. Beschließt du es selbst, verliert Schürkamp sein Versprechen\. Das freut /) });
    expect(landrat(p).filter(v => v.aktion.art === 'antrag')).toHaveLength(1);
    zumMonat(p, WAHL.erste - 3);
    expect(rat(), 'abgestimmt würde erst am Wahltag').toBeUndefined();
    zumMonat(p, WAHL.erste - 4);
    s.geld = LANDRAT.arm - 1;
    expect(rat()).toBeUndefined();
    s.geld = 400;
    s.politik.sitze = { ...s.politik.sitze, volksbund: 0, arbeiterpartei: 0, wirtschaft: 100 };
    expect(rat()).toBeUndefined();
    delete s.gegner!.versprechen;
    expect(landrat(p).some(v => v.aktion.art === 'antrag'), 'andere Gesetze kommen jetzt zu spät').toBe(false);
  });

  it('ihre Karte beim Antritt sagt, wer es ist und bis wann es nichts kostet', () => {
    const karte = (vorwuerfe: Vorwurf[], partei: Oppositionspartei, m = 18) => { const p = streit(vorwuerfe, partei); zumMonat(p, m); return gegner(p, true)!.karte; };
    expect(karte([{ ...WORT }], 'wirtschaft')).toEqual({ titel: 'Dr. Leonore Stüven will dein Büro', text: `Sie redet über das, was im Land fehlt. Behebst du es bis ${datum(25)}, kosten dich die Vorwürfe nichts. Reden hält sie trotzdem. Fahr hin, dann ziehen sie nicht.` });
    expect(karte([{ art: 'kurios', war: 18, damals: 0 }], 'hofbund')).toEqual({ titel: 'Vitus Weidacher will dein Büro', text: 'Er hat nichts gefunden, was bei seinen Leuten zieht. Reden hält er trotzdem. Fahr hin, dann ziehen sie nicht.' });
    // Wer sie erst später liest, bekommt keine Frist mehr genannt, die schon vorbei ist.
    for (const m of [25, 28, 29]) expect(karte([{ ...WORT }], 'wirtschaft', m).text).toBe('Sie redet über das, was im Land fehlt. Was du behebst, streicht sie sofort. Fährst du vorher oder gleich danach hin, ziehen auch ihre Reden nicht.');
    expect(karte([{ ...WORT }], 'wirtschaft', 24).text).toContain(datum(25));
  });
});

describe('Zeitung, Meldungen und Ruhe', () => {
  type Ausgabe = Staat['politik']['zeitung'][number];
  const vonGegner = (a: Ausgabe): boolean => /^(gegner|duell)/.test(a.art);
  /** Nur Politik, Monat für Monat. Gibt zurück, was in jedem Monat gedruckt wurde, das Neueste zuletzt. */
  const druck = (p: Partie, von: number, bis: number, davor: (s: Staat, m: number) => void = () => {}): Ausgabe[][] => Array.from({ length: bis - von + 1 }, (_, i) => {
    const [s] = p.staaten, nr = p.nummer;
    zumMonat(p, von + i);
    davor(s, von + i);
    politikMonat(p, s, 1);
    return s.politik.zeitung.filter(a => a.nr > nr);
  });
  const texte = (x: object): string[] => Object.values(x).flatMap(y => typeof y === 'string' ? [y] : texte(y));
  /** In jeder dieser Zeilen bekommt die Regierung etwas ab, und sei es durch zu viel Lob. */
  const TRIFFT = [
    'Die Regierung ist beliebt. Trotzdem', 'bevor es verboten wird', 'hält ihn für entschieden', 'die sie nicht braucht', 'hat leider keinen Stuhl frei', 'Es stand nur klein in der Zeitung', 'Ursache war eine Person', 'hat vorsorglich nicht zugehört',
    'auch nicht auf dem Marktplatz', 'Zwischenruf kam aus dem Ministerium', 'Das Ministerium fragt', 'Die Regierung prüft, ob sie auch eins braucht', 'Der Bezirk hat bereits eine Meinung', 'und zwar von der Regierung', 'Wer hat den Kuchen bezahlt?',
    'Sie hatte ihn nur später', 'Geerntet wird im Regierungsviertel', 'Gestern Unfug, heute Gesetz',
    'aber nicht zugehört', 'auch die ungestellten', 'Die Regierung dankt für die Ruhe', 'Seitdem hört dort niemand mehr zu',
    'Wir hatten nichts anderes gesendet', 'Der Landesrundfunk hat trotzdem einen', 'Die Regierung dankt für die Fragen und behält sie', 'trifft sich dabei selbst', 'Die Regierung nimmt das persönlich', 'Sie weiß nur noch nicht, womit',
  ];

  it('höchstens eine Ausgabe im Monat und sechs im Ganzen, obenauf, nur nicht über der Umfrage', () => {
    for (const sw of [1, 2, 3, 7]) {
      const p = land(sw), monate = druck(p, 14, 29, (s, m) => { if (m === 26) s.gegner!.reise.find(x => x.monat === 26)!.leer = true; }), eigene = monate.map(x => x.filter(vonGegner));
      expect(eigene.map(x => x.map(a => a.art))).toEqual([[], ['gegnerGeruecht'], [], [], ['gegnerAntritt'], [], [], [], [], [], [], ['gegnerRede'], ['gegnerLeer'], ['gegnerRede'], [], ['gegnerRede']]);
      monate.forEach((x, i) => { if (eigene[i].length) expect(vonGegner(x.at(-1)!), `Monat ${i + 14}`).toBe(i !== 13); });
      expect(monate[13].at(-1)!.art).toMatch(/^umfrage/);
      expect(monate[10].map(a => a.art)).toContain('wahlkampf');
      for (const [a] of eigene.slice(11).filter(x => x.length)) expect(a.bezirk).toBe(p.staaten[0].gegner!.reise.find(r => r.monat === a.monat)!.bezirk);
      expect(p.chronik.find(c => c.anlass === 'gegnerAntritt')).toMatchObject({ art: 'wende', monat: 18 });
    }
    // Beschließt du ihr Versprechen, steht das einmal in der Zeitung, aber nur, wenn in diesem Monat weder geredet noch gesendet wird.
    for (const [m, art] of [[22, 'gegnerUebernommen'], [25, 'gegnerRede'], [28, null]] as const) {
      const p = land();
      druck(p, 18, m - 1);
      const [s] = p.staaten, { gesetz, stufe } = s.gegner!.versprechen!;
      s.politik.sitze = { ...s.politik.sitze, volksbund: 100, arbeiterpartei: 0, wirtschaft: 0, hofbund: 0 };
      s.politik.gesetze[gesetz] = stufe; s.politik.wechsel[gesetz] = { von: 0, seit: m };
      expect(druck(p, m, m + 1).map(x => x.filter(vonGegner).map(a => a.art))).toEqual([art ? [art] : [], m === 22 ? [] : ['gegnerRede']]);
    }
    // Wer erst spät dazukommt, hat keinen Vorlauf. Wer gestürzt wird, liest nichts mehr davon.
    const spaet = land(), gestuerzt = land();
    expect(druck(spaet, 20, 21).flat().filter(vonGegner).map(a => [a.art, a.monat])).toEqual([['gegnerAntritt', 20]]);
    druck(gestuerzt, 18, 24);
    gestuerzt.staaten[0].politik.gefahr = 99;
    setzeStimmung(gestuerzt, { arbeiter: 1, bauern: 1, unternehmer: 1 });
    const danach = druck(gestuerzt, 25, 25).flat();
    expect([!!gestuerzt.ende, danach.some(vonGegner)]).toEqual([true, false]);
  });

  it('in jeder Ausgabe trifft mindestens ein Blatt die Regierung, auch wenn sie die Presse beaufsichtigt', () => {
    for (const presse of [0, 1]) for (const [art, reihen] of Object.entries(GEGNERPRESSE)) for (const reihe of Object.values(reihen) as Partial<Record<string, readonly string[]>>[]) for (let i = 0; i < 6; i++) {
      const hier = Object.entries(reihe).filter(([b]) => presse ? b !== 'schicht' && b !== 'feld' : b !== 'flugblatt').map(([, t]) => t![i % t!.length]);
      expect(hier.some(t => TRIFFT.some(x => t.includes(x))), `${art} ${i} Presse ${presse}: ${hier.join(' | ')}`).toBe(true);
    }
  });

  it('in einem Wahlkampf steht keine Schlagzeile zweimal, ob du hinfährst oder nicht, witzig wie nüchtern', () => {
    for (const leer of [false, true]) for (const not of [0, 0.5]) {
      const p = land(), alle = druck(p, 18, 29, (s, m) => { s.hunger = not; const r = s.gegner?.reise.find(x => x.monat === m); if (r && leer) r.leer = true; }).flat().filter(a => a.art === (leer ? 'gegnerLeer' : 'gegnerRede'));
      expect(alle).toHaveLength(GEGNER.reden.length);
      const ohneOrt = (t: string, a: Ausgabe): string => t.replace(new RegExp(imBezirk(p.staaten[0].bezirke[a.bezirk].name), 'i'), '');
      if (!leer || !not) expect(new Set(alle.map(a => ohneOrt(a.anlass, a))).size).toBe(alle.length);
      if (!not) expect(new Set(alle.flatMap(a => a.texte.map(x => ohneOrt(x.text, a)))).size).toBe(alle.length * alle[0].texte.length);
    }
  });

  it('alle drei Figuren haben gleich viele Sätze, zu jedem gibt es eine nüchterne Fassung, und keiner ist zu lang', () => {
    const zahl = (x: object): number[] => Object.values(x).map(t => (t as readonly string[]).length);
    for (const [art, x] of Object.entries(VORWURFTEXTE)) {
      expect(Object.keys(x).sort(), art).toEqual(['stichwort', 'loesung', 'nuechtern', ...PARTEIEN].sort());
      for (const partei of [...PARTEIEN, 'nuechtern'] as const) expect(x[partei].length, `${art} ${partei}`).toBeLessThanOrEqual(125);
    }
    for (const partei of PARTEIEN) {
      expect(REDEN[partei]).toHaveLength(GEGNER.reden.length);
      expect(zahl(GEGNERPRESSE.gegnerAntritt[partei])).toEqual(zahl(GEGNERPRESSE.gegnerAntritt.arbeiterpartei));
    }
    for (const art of Object.keys(GEGNERPRESSE)) expect(ANLAESSE[art as Anlass], art).toBeDefined();
    for (const t of [GEGNERFIGUREN, VORWURFTEXTE, REDEN, REDEN_NUECHTERN, { SPRUCH_NUECHTERN }, VERSPRECHENTEXTE, UEBERNOMMENTEXTE, GEGNERPRESSE, GEGNERTITEL, GEGNERRAHMEN, WAHLBLATT].flatMap(texte)) {
      expect(t).not.toMatch(/[–—]|undefined|NaN| {2}/);
      expect(t).not.toMatch(/(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr(e[nmrs]?)?)\b/);
    }
    // Eingesetzt und gedruckt: jede Rede jeder Figur in jedem Bezirk, witzig und in der Not
    const frisch = land();
    for (const partei of PARTEIEN) for (let nr = 0; nr < 6; nr++) for (const not of [0, 0.5]) for (const art of Object.keys(GEGNERPRESSE) as (keyof typeof GEGNERPRESSE)[]) {
      const p = kopie(frisch), [s] = p.staaten;
      s.hunger = not;
      s.politik.druck.zaehler[art] = nr;
      druckeGegner(p, s, art, art === 'gegnerGeruecht' ? null : partei, nr, nr % 4, 'So lang wie der längste Befund der ganzen Presse');
      const a = s.politik.zeitung.at(-1)!;
      expect(a.anlass.length, a.anlass).toBeLessThanOrEqual(78);
      for (const t of [a.anlass, ...a.texte.map(x => x.text)]) { expect(t, art).not.toMatch(/[{}–—]|undefined|NaN| {2}/); expect(t.length, t).toBeLessThanOrEqual(95); expect(t.charAt(0)).toBe(t.charAt(0).toUpperCase()); }
    }
  });

  it('nüchtern heißt nüchtern: In der Not steht nirgends ein Witz', () => {
    const muster = (t: string): RegExp => new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+')}$`), nuechtern = new Set(texte(Object.fromEntries(Object.entries(ANLAESSE).filter(([k]) => /^(gegner|duell)/.test(k)))));
    const witze = [...texte(GEGNERPRESSE), ...texte(GEGNERTITEL), GEGNERRAHMEN.meldungAntritt, GEGNERRAHMEN.meldungBesuchVorher].filter(t => !nuechtern.has(t)).map(muster), reden = PARTEIEN.flatMap(x => REDEN[x].map(r => r.kurz));
    for (const not of ['hunger', 'kaelte'] as const) for (const presse of [0, 1]) {
      const p = land(), [s] = p.staaten;
      s.politik.gesetze.presse = presse;
      const gelesen = druck(p, 14, 29, (t, m) => { t[not] = 0.5; if (m === 27) { t.geld = 100; t.politik.besuchAb = 0; expect(fuehreAus(p, 0, { art: 'besuch', bezirk: t.gegner!.reise.find(x => x.monat === 27)!.bezirk }).ok).toBe(true); } }).flat().filter(vonGegner).flatMap(a => [a.anlass, ...a.texte.map(x => x.text)]);
      expect(gelesen.length).toBeGreaterThan(10);
      for (const t of [...gelesen, ...p.meldungen.map(x => x.text)]) { expect(witze.find(w => w.test(t)), t).toBeUndefined(); expect(reden.some(r => t.includes(r)), t).toBe(false); }
    }
    const lustig = druck(land(), 14, 29).flat().filter(vonGegner).flatMap(a => [a.anlass, ...a.texte.map(x => x.text)]);
    expect(lustig.filter(t => witze.some(w => w.test(t))).length).toBeGreaterThan(10);
    expect(reden.filter(r => lustig.some(t => t.includes(r)))).toHaveLength(GEGNER.reden.length);
  });

  it('du erfährst, wer antritt, was erledigt ist und was dein Besuch bringt, und sonst nichts', () => {
    const p = streit([{ ...WORT }, { ...ZEUGE }, { ...STEUER }]), [s] = p.staaten, neu = (f: () => void): string[] => { const nr = p.nummer; f(); return p.meldungen.filter(x => x.nr > nr).map(x => x.text); };
    s.steuern.lohn = 45;
    expect(neu(() => nurGegner(p, 24))).toEqual([]);
    p.chronik.push({ nr: 1, monat: 24, text: 'x', art: 'wende', bezirk: -1, ton: 'gut', wichtig: true, anlass: 'gehalten' } as unknown as Partie['chronik'][number]);
    expect(neu(() => nurGegner(p, 25))).toEqual(['Erledigt, bevor es jemand hören konnte: Schürkamp streicht „Gebrochenes Wort“ aus der Rede.']);
    nurGegner(p, 26);
    s.steuern.lohn = 20;
    const vorher = s.politik.zustimmung, [satz] = neu(() => { s.gegner!.vorwuerfe.splice(1, 1); nurGegner(p, 27); });
    expect(satz).toMatch(/^Das zieht nicht mehr: Schürkamp streicht „.*Lohnsteuer.*“ aus der Rede\. \+0,6 Punkte\.$/);
    expect(s.politik.zustimmung).toBeCloseTo(vorher + 0.6);
    s.geld = 100;
    s.gegner!.reise = [{ bezirk: 1, monat: 27 }, { bezirk: 2, monat: 28 }];
    const besuch = (bezirk: number) => neu(() => { s.politik.besuchAb = 0; expect(fuehreAus(p, 0, { art: 'besuch', bezirk }).ok).toBe(true); });
    expect(besuch(1)).toEqual([expect.stringMatching(/^Du warst .+\. Danach stand Schürkamp dort vor leeren Bänken\.$/)]);
    expect(besuch(2)).toEqual([expect.stringMatching(/^Du warst .+, einen Monat vor ihm\. Der Kuchen ist gegessen\.$/)]);
    expect(besuch(3)).toEqual([expect.stringMatching(/und hast zugehört/)]);
    const q = land();
    nurGegner(q, 18);
    expect(q.meldungen.at(-1)!.text).toBe('Jupp Schürkamp vom Bund der Arbeit will dein Büro. Er hat schon gefragt, wo der Stift liegt.');
    expect([satz, 'Erledigt, bevor es jemand hören konnte: x', q.meldungen.at(-1)!.text].map(text => klangZurMeldung({ nr: 1, monat: 0, text, art: 'gut', staat: 0, feld: -1 }))).toEqual(['stempel', 'stempel', 'fernschreiber']);
  });

  it('die nächste Rede steht in der Zeitleiste, bis sie gehalten ist', () => {
    const p = streit([]), [s] = p.staaten, rede = () => zeitleiste(p).filter(t => t.titel.startsWith('Rede von'));
    s.gegner!.reise = [{ bezirk: 1, monat: 25 }];
    zumMonat(p, 20);
    expect(rede()).toEqual([expect.objectContaining({ art: 'ankuendigung', in: 5, bezirk: 1, titel: expect.stringMatching(/^Rede von Schürkamp i[nm] /), text: GEGNERRAHMEN.terminRedeText })]);
    s.gegner!.reise[0].leer = true;
    expect(rede()[0].text).toBe(GEGNERRAHMEN.schonDa);
    zumMonat(p, 25);
    expect(rede()).toEqual([]);
  });

  it('im Monat des Antritts und zwei Monate vor der Wahl kommt keine gewöhnliche Post, Ernstes schon', () => {
    const p = streit([]), [s] = p.staaten;
    for (const [m, kommt] of [[17, true], [18, false], [19, true], [27, true], [28, false], [29, true]] as const) {
      s.brief = null; s.briefAb = 0;
      zumMonat(p, m);
      briefMonat(p, s);
      expect(s.brief !== null, `Monat ${m}`).toBe(kommt);
    }
    // Für den Abgleich bekommt genau eine Akte volle Reife.
    const akte = (art: (typeof EREIGNISLISTE)[number], m: number, nach = false): string | undefined => {
      Object.assign(s, { naht: null, ereignis: null, ereignisAb: 0, nachspiel: nach ? [{ art, ab: 0, bezirk: 0 }] : [], reife: Object.fromEntries(EREIGNISLISTE.map(a => [a, a === art && !nach ? 1e5 : -99])) });
      zumMonat(p, m);
      ereignisMonat(p, s);
      return (s.naht as Staat['naht'])?.art;
    };
    const im = (ernst: boolean) => EREIGNISLISTE.filter(a => { const w = ereigniswerte(a); return w.umfang === 'land' && w.reift && !w.reift.braucht && !w.monate && !!w.ernst === ernst && (w.vorlauf ?? 1) === 1 && (w.ab ?? 0) + (w.streut ?? 0) < 25 && !w.verein; });
    for (const art of im(false).slice(0, 5)) expect([26, 27, 28].map(m => akte(art, m)), art).toEqual([art, undefined, art]);
    for (const art of im(true)) expect(akte(art, 27), art).toBe(art);
    const [nach] = EREIGNISLISTE.filter(a => ereigniswerte(a).umfang === 'land' && !ereigniswerte(a).reift && !ereigniswerte(a).verein && !ereigniswerte(a).ernst);
    expect([26, 27, 28].map(m => akte(nach, m, true))).toEqual([nach, undefined, nach]);
    expect(s.nachspiel).toEqual([]);
    // Auch der angekündigte Termin einer Schnapsidee rechnet mit der Pause.
    Object.assign(s, { naht: null, schnaps: [{ was: 'bierpreis', seit: 24 }], nachspiel: [{ art: nachspielart(p, s, { was: 'bierpreis', seit: 24 }), ab: 28, bezirk: 0 }] });
    zumMonat(p, 25);
    expect(schnapstermin(p, s)).toBe(29);
    s.nachspiel[0].ab = 27;
    expect(schnapstermin(p, s)).toBe(27);
    s.schnaps = []; s.nachspiel = [];
    delete s.gegner;
    expect(akte(im(false)[0], 27)).toBe(im(false)[0]);
  });
});

describe('Was die Oberfläche zu sehen bekommt', () => {
  const VORRAT: Record<Vorwurfsart, Pick<Vorwurf, 'was' | 'damals'>> = {
    wort: { was: 'brot', damals: 1 }, hunger: { damals: 1 }, kaelte: { damals: 1 }, streik: { damals: 1 }, steuer: { was: 'gewinn', damals: 45 }, zensur: { damals: 1 }, schnaps: { was: 'mond', damals: 60 }, zeuge: { was: 'reporterin', damals: 1 },
    wohnungsnot: { damals: 128 }, arbeitslos: { damals: 40 }, truemmer: { damals: 47 }, hoefe: { damals: 5 }, werkstoff: { damals: 4 }, kurios: { damals: 1 }, baustelle: { damals: 7 }, krieg: { damals: 12400 }, zoll: { damals: 6 },
  };
  it('jeder Vorwurf hat bei jeder Figur einen ganzen Satz, eine Lösung und meist einen Ort, witzig wie nüchtern', () => {
    for (const partei of PARTEIEN) for (const [art, rest] of Object.entries(VORRAT) as [Vorwurfsart, (typeof VORRAT)['wort']][]) {
      const p = streit([{ art, war: 16, ...rest }], partei), [s] = p.staaten;
      zumMonat(p, 27);
      s.gedaechtnis.reporterin = [{ art: EREIGNISLISTE.find(a => ereigniswerte(a).figur === 'reporterin' && ereigniswerte(a).wahlen.some(w => w.gunst === -1))!, wahl: 0, monat: 16 }];
      s.gedaechtnis.reporterin[0].wahl = ereigniswerte(s.gedaechtnis.reporterin[0].art).wahlen.findIndex(w => w.gunst === -1);
      const lustig = gegner(p, false)!, ernst = gegner(p, true)!, [v] = lustig.vorwuerfe, [e] = ernst.vorwuerfe;
      for (const x of [v, e]) {
        for (const t of [x.text, x.loesung, x.nachsatz ?? 'Ja.']) { expect(t, `${partei} ${art}`).not.toMatch(/undefined|NaN|[–—{}]| {2}/); expect(t, `${partei} ${art}`).toMatch(/[.!?“…]$/); }
        expect(x.stempel).toBeNull();
        expect(x.ziel === null, art).toBe(['schnaps', 'kurios', 'baustelle', 'krieg', 'zoll'].includes(art));
        expect(x.balken === null, art).toBe(!(SORGEN as readonly string[]).includes(art));
        if (x.balken) { expect(x.balken.ziel).toBe(Math.floor(rest.damals / 3)); expect(x.loesung).toContain(`${x.balken.ziel}`); }
      }
      // Über Kälte scherzt auch sonst niemand.
      if (art !== 'kaelte') expect(e.text).not.toBe(v.text);
      expect([v.nachsatz === null, e.nachsatz]).toEqual([art !== 'zeuge', null]);
      expect(lustig.spruch).not.toBe(ernst.spruch);
      // In der Not sind auch bei eingeschalteter Satire alle Texte nüchtern.
      s.hunger = 0.5;
      expect(gegner(p, false)!.vorwuerfe[0].text).toBe(gegner(p, true)!.vorwuerfe[0].text);
    }
  });

  it('auch eine Eins steht im richtigen Satz', () => {
    const loesungen = SORGEN.map(art => gegner(streit([{ art, war: 18, damals: 4 }]), false)!.vorwuerfe[0].loesung);
    expect(loesungen).toEqual(['Bau Wohnhäuser, bis nur noch 1 Mensch sucht.', 'Bau Betriebe, bis nur noch 1 Mensch ohne Arbeit ist.', 'Räum, bis nur noch 1 Feld übrig ist.', 'Bau Höfe, bis nur noch 1 fehlt. Gezählt wird je Bezirk, am meisten fehlen im Rheinland.', 'Besorg Rohstoffe, bis nur noch 1 Betrieb steht.']);
  });

  it('der Balken trifft genau die Schwelle, ab der ein Vorwurf erledigt ist', () => {
    const p = streit([{ art: 'wohnungsnot', war: 18, damals: 3 }]), [s] = p.staaten, [v] = s.gegner!.vorwuerfe;
    for (let damals = 3; damals < 400; damals++) {
      v.damals = damals;
      const { ziel } = gegner(p, true)!.vorwuerfe[0].balken!;
      for (const [suchende, weg] of [[ziel, true], [ziel + 1, false]] as const) { s.bezirke.forEach((b, i) => { b.suchende = i ? 0 : suchende; }); expect(istErledigt(p, s, v), `${suchende} von ${damals}`).toBe(weg); }
    }
  });

  it('Kosten, Schonzeit und Stempel stimmen mit der Rechnung überein, Erledigtes steht unten', () => {
    const p = streit([{ ...WORT, weg: 20 }, { ...ZEUGE }, { ...STEUER }]), [s] = p.staaten;
    s.steuern.lohn = 45;
    s.gegner!.reise = [{ bezirk: 1, monat: 25 }];
    nurGegner(p, 24);
    expect(gegner(p, false)).toMatchObject({ partei: 'arbeiterpartei', kurz: 'Schürkamp', laune: 'zuversichtlich', punkte: 0, reden: 0, schonzeit: true, gedeckelt: false, ruhe: 'Bis Februar 1952 kostet dich das nichts. Danach jeden Monat etwas mehr, am Wahltag höchstens 3 Punkte.', vorwuerfe: [{ art: 'zeuge' }, { art: 'steuer' }, { art: 'wort', stempel: 'Erledigt', loesung: '', ziel: null }] });
    nurGegner(p, 25);
    const a = gegner(p, false)!;
    expect(a).toMatchObject({ schonzeit: false, vorwuerfe: [{ punkte: 0.3 }, { punkte: 0.3 }, { punkte: 0 }] });
    expect(a.punkte).toBeCloseTo(kostet(s), 1);
    expect(a.reden).toBeCloseTo(kostet(s, t => t.endsWith(': Reden')), 1);
    s.gegner!.vorwuerfe[1].weg = 25;
    expect(gegner(p, false)!.laune).toBe('geknickt');
  });

  it('geknickt ist nur, wem du etwas weggenommen hast, und in der Not lacht niemand vom Plakat', () => {
    const p = streit([{ art: 'kurios', war: 18, damals: 1 }]), [s] = p.staaten;
    expect(gegner(p, false)).toMatchObject({ laune: 'zuversichtlich', vorwuerfe: [{ loesung: 'Das kostet dich nichts.' }] });
    expect(gegner(p, true)!.steckbrief).toBe('Kommt aus dem Ruhrgebiet und spricht für die Arbeiter.');
    s.hunger = 0.5;
    expect(gegner(p, false)).toMatchObject({ laune: 'geknickt', spruch: SPRUCH_NUECHTERN, steckbrief: 'Kommt aus dem Ruhrgebiet und spricht für die Arbeiter. Die Lage ist ernst. Darum fasst er sich gerade kurz.' });
  });

  it('unter dem Stempel steht, warum eine Schnapsidee vergessen ist', () => {
    const idee = { art: 'schnaps', was: 'gartenzwerge', damals: 34 } as unknown as Vorwurf, satz = (war: number, weg: number): string => gegner(streit([{ ...idee, war, weg }]), false)!.vorwuerfe[0].loesung;
    expect(satz(8, 20)).toBe('Das ist ein Jahr her. Darüber redet niemand mehr.');
    expect(satz(12, 20)).toBe('Die Kasse ist wieder voll genug. Danach fragt niemand mehr.');
  });

  it('eine Rede von diesem Monat geht vor, denn nächsten Monat ist sie nicht mehr zu beantworten', () => {
    const p = streit([]), [s] = p.staaten;
    s.geld = 100;
    s.gegner!.reise = [{ bezirk: 1, monat: 26 }];
    zumMonat(p, 25);
    nurGegner(p, 26);
    expect(s.gegner!.reise).toHaveLength(2);
    const ort = s.bezirke[s.gegner!.reise[1].bezirk].name;
    expect(gegner(p, false)!.naechste).toMatchObject({ bezirk: 1, in: 0, danach: `Danach: ${ort}, ${datum(27)}`, problem: null });
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 }).ok).toBe(true);
    expect(gegner(p, false)!.naechste).toMatchObject({ ort, in: 1, danach: null });
  });

  it('die Reise sagt, wo ein Besuch jetzt hilft und was davon am Wahltag bleibt', () => {
    const p = streit([]), [s] = p.staaten;
    s.geld = 100;
    s.gegner!.reise = [{ bezirk: 1, monat: 25 }];
    zumMonat(p, 18);
    expect(gegner(p, false)!.naechste).toMatchObject({ bezirk: 1, ort: 'Ruhrgebiet', datum: 'Februar 1952', in: 7, problem: 'Noch zu früh. Vor der Rede zählt ein Besuch erst ab Januar 1952.' });
    zumMonat(p, 24);
    expect(gegner(p, false)).toMatchObject({ naechste: { in: 1, heute: 9, spaeter: Math.round(9 * 0.72 ** 5), problem: null }, reise: [{ wie: 'kommt', offen: true, rede: '' }] });
    const q = kopie(p);
    expect(fuehreAus(q, 0, { art: 'besuch', bezirk: 1 }).ok).toBe(true);
    expect(gegner(q, false)).toMatchObject({ naechste: { problem: 'Du warst schon da. Dort bleibt der Platz leer.' }, reise: [{ wie: 'leer', offen: false }] });
    nurGegner(p, 25);
    expect(gegner(p, false)!.reise).toMatchObject([{ wie: 'voll', offen: true, rede: REDEN.arbeiterpartei[0].ganz }, { wie: 'kommt', offen: true }]);
    expect(gegner(p, true)!.reise[0].rede).toBe(REDEN_NUECHTERN[0].ganz);
    expect(fuehreAus(p, 0, { art: 'besuch', bezirk: 1 }).ok).toBe(true);
    expect(gegner(p, false)!.reise[0]).toMatchObject({ wie: 'beantwortet', offen: false });
    // Einen Monat vor der Wahl bleibt nur noch, der letzten Rede hinterherzufahren.
    s.gegner!.reise = [{ bezirk: 2, monat: 29 }];
    zumMonat(p, 29);
    expect(gegner(p, false)!.naechste).toMatchObject({ bezirk: 2, in: 0, heute: 9, spaeter: 9 });
  });

  it('das Versprechen nennt Stimmen und Grund, und selbst beschlossen ist es ihres nicht mehr', () => {
    for (const partei of PARTEIEN) {
      const p = streit([], partei), [s] = p.staaten;
      s.gegner!.versprechen = wunsch(s, partei)!;
      zumMonat(p, 26);
      const { versprechen: v } = gegner(p, false)!;
      expect(v).toMatchObject({ ...EIGENES_GESETZ[partei], text: VERSPRECHENTEXTE[partei], noetig: 51, problem: null, uebernommen: false });
      expect(gegner(p, true)!.versprechen!.text).toBe(`${v!.name}. Wenn die Regierung es nicht macht, mache ich es.`);
      // Drei Monate berät das Parlament. Ab dem nächsten Monat käme die Abstimmung erst am Wahltag.
      zumMonat(p, 27);
      expect(gegner(p, false)!.versprechen!.problem).toMatch(/reicht das nicht mehr/);
      zumMonat(p, 26);
      expect(fuehreAus(p, 0, { art: 'antrag', gesetz: v!.gesetz, stufe: v!.stufe }).ok).toBe(true);
      // Dein eigener Antrag ist kein Hindernis, ein anderer schon.
      expect(gegner(p, false)!.versprechen).toMatchObject({ problem: null, folge: expect.stringMatching(new RegExp(`^Dein Antrag läuft, abgestimmt wird im ${datum(29)}\\. Kommt er durch, verliert .+ (sein|ihr) Versprechen\\.$`)) });
      s.politik.antrag!.am = WAHL.erste;
      expect(gegner(p, false)!.versprechen!.problem).toMatch(/reicht das nicht mehr/);
      zumMonat(p, 24);
      s.politik.antrag = { gesetz: 'rente', stufe: 1, am: 27, rede: false, zusagen: [] };
      expect(gegner(p, false)!.versprechen!.problem).toMatch(/berät schon/);
      s.politik.gesetze[v!.gesetz] = v!.stufe as never;
      expect(gegner(p, false)!.versprechen).toMatchObject({ uebernommen: true, problem: null, text: UEBERNOMMENTEXTE[partei] });
    }
  });

  it('das Podest steht frei auf einer Wiese im richtigen Bezirk und weicht jedem Bau', () => {
    for (let bezirk = 0; bezirk < 6; bezirk++) {
      const p = streit([]), [s] = p.staaten;
      s.gegner!.reise = [{ bezirk, monat: 26 }];
      zumMonat(p, 24);
      expect(kundgebung(p)).toBeNull();
      zumMonat(p, 25);
      const k = kundgebung(p)!;
      expect(k, `Bezirk ${bezirk}`).toMatchObject({ partei: 'arbeiterpartei', bezirk, leer: false, schild: true });
      expect([p.bezirk[k.feld], p.bebaut[k.feld], p.weg[k.feld], p.gelaende[k.feld]]).toEqual([bezirk, 0, 0, GELAENDE.gras]);
      p.bebaut[k.feld] = 1;
      expect(kundgebung(p)?.feld).not.toBe(k.feld);
      zumMonat(p, 26);
      expect(kundgebung(p)).toMatchObject({ schild: false, leer: false });
      s.gegner!.reise[0].beantwortet = true;
      expect(kundgebung(p)).toMatchObject({ leer: true });
      zumMonat(p, 27);
      expect(kundgebung(p)).toBeNull();
    }
  });

  it('Fragen ändern die Partie nicht, und nach der Wahl ist niemand mehr da', { timeout: 60_000 }, () => {
    const spiel = neuesSpiel(7);
    let gesehen = 0;
    for (let m = 0; m < 31 && !spiel.lage().ende; m++) {
      const vorher = spiel.speichern();
      for (const nuechtern of [true, false]) {
        const g = spiel.gegner(nuechtern);
        expect(g !== null, `Monat ${m}`).toBe(m >= 18 && m < 30);
        if (g) { gesehen++; expect(JSON.stringify(g)).not.toMatch(/undefined|NaN|[–—]|\{\w+\}/); }
        spiel.kundgebung();
      }
      expect(spiel.speichern()).toBe(vorher);
      for (let i = 0; i < 96; i++) spiel.vergehe(0.25);
    }
    expect(gesehen).toBeGreaterThan(10);
  });
});

describe('Wahlabend', () => {
  /** Ein ganzer Monat am Wahltag. `stand` ist die Stimmung aller Gruppen am Morgen, `mehr` richtet alles andere ein. */
  function wahltag(stand: number, partei: Oppositionspartei = 'wirtschaft', mehr: (p: Partie, s: Staat) => void = () => {}): { p: Partie; s: Staat } {
    const p = streit([{ ...STEUER }, { ...WORT }, { art: 'kurios', war: 18, damals: 1 }], partei), [s] = p.staaten;
    setzeStimmung(p, { arbeiter: stand, bauern: stand, unternehmer: stand });
    for (const b of s.bezirke) b.nachhall.push({ text: `${gegnerfigur(partei).kurz}: Lohnsteuer`, wert: { arbeiter: -3, bauern: -1, unternehmer: -1 }, gegner: 'vorwurf', thema: 'lohnsteuer' });
    s.bezirke[1].nachhall.push({ text: `${gegnerfigur(partei).kurz}: Reden`, wert: { arbeiter: -2, bauern: -4 }, gegner: 'rede', thema: 'gegenseite' });
    fasseZusammen(s);
    zumMonat(p, WAHL.erste);
    mehr(p, s);
    politikMonat(p, s, 1, urnen(p, s));
    return { p, s };
  }
  const GESETZ = { gesetz: 'arbeitszeit', stufe: 0 } as const, mitGesetz = (_: Partie, s: Staat): void => { s.gegner!.versprechen = { ...GESETZ }; };

  it('eine Zeile für alles von der Gegenseite, aufgeklappt geht sie auf, und zusammen ergibt alles den Anteil', () => {
    for (const partei of PARTEIEN) for (const stand of [40, 49.6, 50.4, 62]) {
      const { p, s } = wahltag(stand, partei), w = wahlabend(p)!, { kurz } = gegnerfigur(partei), hat = s.politik.letzteWahl!.rechnung.gruende.filter(([text]) => text.startsWith(`${kurz}: `));
      expect(hat.length).toBe(2);
      expect(w.zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(w.anteil, 0);
      const [eine, ...sonst] = w.zeilen.filter(z => z.text.startsWith(kurz));
      expect(sonst).toEqual([]);
      expect(eine).toMatchObject({ text: kurz, gut: false });
      expect(eine.posten!.map(x => x.text)).toEqual(expect.arrayContaining(['Lohnsteuer', 'Reden']));
      expect(eine.posten!.reduce((n, x) => n + x.zahl, 0)).toBeCloseTo(eine.zahl, 6);
      expect(eine.zahl).toBeCloseTo(hat.reduce((n, [, x]) => n + x, 0), 0);
      // Sonst geht nur „Alles Übrige“ auf.
      expect(w.zeilen.filter(z => z !== eine && z.art !== 'rest').every(z => !z.posten)).toBe(true);
      expect(w.zeilen.length).toBeLessThanOrEqual(LAGE.zeilen + 1);
    }
  });

  it('nach dem Sieg ein Glückwunsch, nach der Abwahl das Gesetz, und beim Auszählen verrät niemand etwas', () => {
    for (const partei of PARTEIEN) {
      const sieg = wahlabend(wahltag(62, partei, mitGesetz).p)!, aus = wahlabend(wahltag(40, partei, mitGesetz).p)!, ohne = wahlabend(wahltag(40, partei).p)!;
      expect([sieg.gewonnen, aus.gewonnen]).toEqual([true, false]);
      expect(sieg.gegner!.wartet).toBe(aus.gegner!.wartet);
      expect(sieg.gegner).toMatchObject({ partei, saetze: [NACHSPIEL[partei].zusatz], weiter: null });
      expect(sieg.gegner!.sagt).toBe(fuelle(NACHSPIEL[partei].gratuliert, { p: Math.round(sieg.anteil) }));
      expect(aus.gegner!.sagt).toBeNull();
      expect(aus.gegner!.saetze[0]).toMatch(/54 Stunden/);
      expect(aus.gegner!.weiter).toBe('„54 Stunden Arbeit in der Woche“ gilt dann bereits. Im Parlament kannst du es wieder ändern.');
      expect(ohne.gegner).toMatchObject({ saetze: [`${gegnerfigur(partei).ganz} übernimmt dein Büro.`], weiter: null });
      for (const g of [sieg, aus, ohne]) expect(JSON.stringify(g)).not.toMatch(/undefined|NaN|[–—]|\{\w+\}|\bSie (haben|sind|können)\b/);
    }
  });

  it('nach dem Sieg sagt das Blatt ihrer Leute, wer verloren hat, unter Aufsicht das Flugblatt, nach der Abwahl keines', () => {
    const zeitung = (stand: number, partei: Oppositionspartei, mehr: (s: Staat) => void = () => {}) => wahltag(stand, partei, (_, s) => mehr(s)).s.politik.zeitung.findLast(a => a.art === (stand > 50 ? 'wahlGewonnen' : 'wahlVerloren'))!.texte;
    for (const [partei, blatt] of [['arbeiterpartei', 'schicht'], ['wirtschaft', 'boerse'], ['hofbund', 'feld']] as const) {
      const { kurz } = gegnerfigur(partei), mit = (texte: { blatt: string; text: string }[]) => texte.filter(t => t.text.includes(kurz));
      expect(mit(zeitung(62, partei))).toEqual([{ blatt, text: fuelle(WAHLBLATT[partei], { kurz }) }]);
      expect(mit(zeitung(62, partei, s => { s.hunger = 0.5; }))).toEqual([{ blatt, text: `${kurz} hat die Wahl verloren` }]);
      expect(mit(zeitung(62, partei, s => { s.politik.gesetze.presse = 1; })).map(t => t.blatt)).toEqual(partei === 'wirtschaft' ? ['boerse', 'flugblatt'] : ['flugblatt']);
      expect(mit(zeitung(40, partei))).toEqual([]);
      expect(fuelle(WAHLBLATT[partei], { kurz }).length).toBeLessThanOrEqual(95);
    }
    const allein = wahltag(62, 'hofbund', (_, s) => { delete s.gegner; }).s.politik.zeitung.findLast(a => a.art === 'wahlGewonnen')!;
    expect(allein.texte.map(t => t.text)).toContain(ANLAESSE.wahlGewonnen.texte.feld[0]);
  });

  it('ein Antritt erklärt am Wahlabend keinen Aufstieg, steht aber im Geschichtsbuch', () => {
    const p = streit([{ ...STEUER }]);
    druckeGegner(p, p.staaten[0], 'gegnerAntritt', 'arbeiterpartei');
    expect(p.chronik.at(-1)).toMatchObject({ text: 'Jupp Schürkamp tritt an', art: 'wende', ton: 'keiner' });
  });

  it('gefehlt hat es an der Gegenseite nur, wenn sie wirklich so viel gekostet hat', () => {
    const satz = (stand: number): string | undefined => wahlabend(wahltag(stand).p)!.gegner!.saetze.find(x => x.startsWith('Gefehlt haben'));
    expect(satz(40)).toBeUndefined();
    const knapp = wahltag(48.5), w = wahlabend(knapp.p)!, eine = w.zeilen.find(z => z.posten)!, zahl = (n: number): string => n.toFixed(1).replace('.', ',');
    expect(w.gewonnen).toBe(false);
    expect(-eine.zahl).toBeGreaterThanOrEqual(50 - w.anteil);
    expect(satz(48.5)).toBe(`Gefehlt haben ${zahl(50 - Math.round(w.anteil * 10) / 10)} Punkte. Dr. Stüven hat dir ${zahl(-eine.zahl)} genommen.`);
  });

  it('der Text nennt dieselben Posten wie die Tabelle, und gegen die teuerste Gegenseite hilft das Hinfahren', () => {
    const mehr = (_: Partie, s: Staat): void => { for (const b of s.bezirke) b.nachhall.push({ text: 'Dr. Stüven: Zensur', wert: { arbeiter: -3, bauern: -3, unternehmer: -3 }, gegner: 'vorwurf', thema: 'gegenseite' }); fasseZusammen(s); };
    const { p, s } = wahltag(40, 'wirtschaft', mehr), w = wahlabend(p)!, schlimm = w.zeilen.filter(z => z.art === 'grund' && z.zahl < 0);
    expect(schlimm[0].text).toBe('Dr. Stüven');
    expect(p.ende!.gruende.map(([t]) => t)).toEqual(schlimm.slice(0, 3).map(z => z.text));
    expect(p.ende!.text).toMatch(/Am meisten geschadet (hat|haben) dir „Dr\. Stüven“/);
    expect(p.ende!.text).not.toMatch(/Stüven: /);
    expect(w.lehre).toBe('Am teuersten war „Dr. Stüven“. Fahr hin, wo geredet wird, oder behebe, was dir vorgeworfen wird.');
    // Die Rechnung im Spielstand behält jeden Posten einzeln. Keiner davon wäre allein der teuerste.
    const [[erster], ...rest] = s.politik.letzteWahl!.rechnung.gruende.filter(([, n]) => n < 0);
    expect(erster).not.toMatch(/Stüven/);
    expect(rest.map(([t]) => t)).toEqual(expect.arrayContaining(['Dr. Stüven: Lohnsteuer', 'Dr. Stüven: Reden', 'Dr. Stüven: Zensur']));
  });

  it('wer der Gegenseite alles genommen hat, liest das am Wahlabend auch', () => {
    const ohne = (_: Partie, s: Staat): void => { s.gegner!.vorwuerfe = [{ art: 'kurios', war: 18, damals: 1 }]; for (const b of s.bezirke) b.nachhall = []; fasseZusammen(s); };
    for (const stand of [62, 40]) expect(wahlabend(wahltag(stand, 'hofbund', ohne).p)!.gegner!.saetze).toContain('Weidacher hat dich am Wahltag keinen Punkt gekostet.');
    expect(JSON.stringify(wahlabend(wahltag(62).p)!.gegner)).not.toContain('keinen Punkt gekostet');
  });

  it('in der Not und ohne Satire bleibt alles nüchtern, die Zahlen bleiben gleich', () => {
    const witze = [...PARTEIEN.flatMap(x => Object.values(NACHSPIEL[x])), ...Object.entries(UEBERNAHME).filter(([k]) => k !== 'nuechtern' && k !== 'ohne').map(([, x]) => x)].map(x => x.split(/[.{}]/).filter(y => y.length > 8).at(-1)!);
    for (const partei of PARTEIEN) for (const stand of [40, 62]) {
      const { p, s } = wahltag(stand, partei, mitGesetz), lustig = wahlabend(p)!, brav = wahlabend(p, true)!;
      s.hunger = 0.5;
      expect(wahlabend(p)).toEqual({ ...brav, gegner: { ...brav.gegner, ruhig: true } });
      expect(brav.zeilen).toEqual(lustig.zeilen);
      expect(brav.gegner).not.toEqual(lustig.gegner);
      expect(brav.gegner!.wartet).toBe(`${gegnerfigur(partei).ganz} wartet nebenan auf das Ergebnis.`);
      for (const w of witze) expect(JSON.stringify(brav.gegner)).not.toContain(w);
    }
  });

  it('wer gewinnt, wird mit der grollenden Partei wieder gut, mit den anderen nicht', () => {
    const grollt = (_: Partie, s: Staat): void => { s.politik.groll = { wirtschaft: 40, hofbund: 40 }; };
    const { p, s } = wahltag(62, 'wirtschaft', grollt);
    expect(s.politik.groll).toEqual({ hofbund: 40 });
    expect(wahlabend(p, true)!.gegner!.saetze).toEqual(['Weil du fair geblieben bist, ist der alte Groll von der Freien Wirtschaft vergessen.']);
    const e = ausText(alsText(p));
    expect(e.ok && wahlabend(e.partie)!.gegner).toEqual(wahlabend(p)!.gegner);
    expect(wahltag(40, 'wirtschaft', grollt).s.politik.groll).toEqual({ wirtschaft: 40, hofbund: 40 });
    // Was längst verjährt ist, muss auch niemand verzeihen.
    expect(wahltag(62, 'wirtschaft', (_, x) => { x.politik.groll = { wirtschaft: WAHL.erste }; }).s.gegner).not.toHaveProperty('versoehnt');
  });

  it('wer weiterspielt, findet das Gesetz in Kraft und kann es gleich wieder ändern', () => {
    const { p, s } = wahltag(40, 'wirtschaft', (x, y) => { mitGesetz(x, y); y.politik.gesperrt.arbeitszeit = 99; y.politik.antrag = { gesetz: 'arbeitszeit', stufe: 2, am: 32, zusagen: [], rede: false }; }), q = s.politik;
    expect(q.gesetze.arbeitszeit).toBe(1);
    expect(neuanfang(p).ok).toBe(true);
    expect(q.gesetze.arbeitszeit).toBe(0);
    expect(q.wechsel.arbeitszeit).toEqual({ von: 1, seit: WAHL.erste });
    expect(q.antrag).toBeNull();
    expect(p.meldungen.at(-1)!.text).toMatch(/ Das Gesetz von Dr\. Stüven bleibt: 54 Stunden Arbeit in der Woche\. Dr\. Stüven hat dir den Schlüssel zurückgegeben\./);
    expect(fuehreAus(p, 0, { art: 'antrag', gesetz: 'arbeitszeit', stufe: 1 })).toMatchObject({ ok: true });
    expect(ausText(alsText(p)).ok).toBe(true);
  });

  it('kein Gesetz, wenn es schon galt oder du gestürzt wurdest', () => {
    const schon = wahltag(40, 'wirtschaft', (x, y) => { mitGesetz(x, y); y.politik.gesetze.arbeitszeit = 0; });
    expect(wahlabend(schon.p)!.gegner!.weiter).toBeNull();
    neuanfang(schon.p);
    expect(schon.s.politik.wechsel.arbeitszeit).toBeUndefined();
    const p = streit([{ ...STEUER }], 'hofbund'), [s] = p.staaten;
    mitGesetz(p, s);
    zumMonat(p, 27);
    s.politik.gefahr = WAHL.umsturzMonate - 1;
    s.politik.zustimmung = 10;
    expect(pruefeUmsturz(p, s)).toBe(true);
    expect([gegner(p, false)!.nachSturz, gegner(p, true)!.nachSturz]).toEqual(['Vitus Weidacher hat es aus dem Radio erfahren.', null]);
    expect(wahlabend(p)).toBeNull();
    neuanfang(p);
    expect(s.politik.gesetze.arbeitszeit).toBe(1);
    expect(p.meldungen.at(-1)!.text).toMatch(/Gewählt wird nicht mehr\.$/);
  });
});

describe('Spielstand', () => {
  const lauf = (): Gegenlauf => ({
    wahl: 30, partei: 'wirtschaft', seit: 18, versprechen: { gesetz: 'arbeitszeit', stufe: 0 }, stimmung: { arbeiter: 50, bauern: 48, unternehmer: 44 },
    vorwuerfe: [{ art: 'wort', was: 'brot', war: 12, damals: 1 }, { art: 'steuer', was: 'gewinn', war: 18, damals: 45, weg: 20 }, { art: 'wohnungsnot', war: 18, damals: 40 }],
    reise: [{ bezirk: 0, monat: 25, leer: true }, { bezirk: 1, monat: 26, beantwortet: true }],
  });
  const laedt = (aendere: (g: Gegenlauf, p: Partie) => void): boolean => { const p = land(); p.staaten[0].gegner = lauf(); aendere(p.staaten[0].gegner, p); return ausText(alsText(p)).ok; };

  it('mit einer Gegenkandidatur lädt er, ohne das Feld auch', () => {
    expect(laedt(() => {})).toBe(true);
    expect(laedt((_, p) => { delete p.staaten[0].gegner; })).toBe(true);
    expect(laedt(g => { g.vorwuerfe = [{ art: 'zeuge', was: 'direktor', war: 9, damals: 1 }, { art: 'schnaps', was: 'gartenzwerge', war: 9, damals: 1 }, { art: 'kurios', war: 18, damals: 1 }]; delete g.versprechen; delete g.stimmung; g.reise = []; })).toBe(true);
  });

  it('ein kaputtes Feld lädt nicht', () => {
    const kaputt: Record<string, (g: Gegenlauf, p: Partie) => void> = {
      'eigene Partei': g => { g.partei = 'volksbund' as never; }, 'fremde Partei': g => { g.partei = 'toString' as never; },
      'Wahl ohne Monat': g => { g.wahl = null as never; }, 'Antritt ohne Monat': g => { g.seit = 'bald' as never; },
      'vier Vorwürfe': g => { g.vorwuerfe.push({ art: 'kurios', war: 18, damals: 1 }); }, 'zweimal derselbe': g => { g.vorwuerfe[2] = { ...g.vorwuerfe[1] }; }, 'keine Vorwürfe': g => { g.vorwuerfe = null as never; },
      'fremde Art': g => { g.vorwuerfe[2].art = 'wetter' as never; }, 'Steuer als Versprechen': g => { g.vorwuerfe[0].was = 'lohn'; }, 'fremde Steuer': g => { g.vorwuerfe[1].was = 'brot'; }, 'Steuer fehlt': g => { delete g.vorwuerfe[1].was; }, 'Sorge mit Zusatz': g => { g.vorwuerfe[2].was = 'lohn'; },
      'nichts war da': g => { g.vorwuerfe[2].damals = 0; }, 'ohne Tag': g => { g.vorwuerfe[2].war = null as never; }, 'erledigt ohne Monat': g => { g.vorwuerfe[2].weg = null as never; },
      'halbe Stufe': g => { g.versprechen!.stufe = 'length' as never; }, 'Bezirk als Wort': g => { g.reise[1].bezirk = '3' as never; }, 'fremdes Gesetz': g => { g.versprechen!.gesetz = 'toString' as never; }, 'fremde Stufe': g => { g.versprechen!.stufe = 9; },
      'Station ohne Bezirk': g => { g.reise[1].bezirk = 6; }, 'zweimal dort': g => { g.reise[1].bezirk = 0; }, 'Station ohne Monat': g => { g.reise[0].monat = null as never; }, 'keine Reise': g => { g.reise = {} as never; }, 'halb versöhnt': g => { g.versoehnt = false as never; },
      'Stimmung lückenhaft': g => { delete (g.stimmung as Partial<Gegenlauf['stimmung']> & Record<string, number>).bauern; },
      'freies Spiel': (_, p) => { p.frei = true; },
      'Nachhall von niemandem': (_, p) => { p.staaten[0].bezirke[0].nachhall = [{ text: 'x', wert: { bauern: -2 }, gegner: 'plakat' as never }]; }, 'Nachhall ohne Zahl': (_, p) => { p.staaten[0].bezirke[0].nachhall = [{ text: 'x', wert: { bauern: 'viel' as never } }]; }, 'Nachhall über nichts': (_, p) => { p.staaten[0].bezirke[0].nachhall = [{ text: 'x', wert: { bauern: -2 }, thema: 'toString' as never }]; },
      'Anlass unbekannt': (_, p) => { p.chronik[0] = { nr: 1, monat: 0, text: 'x', art: 'wende', bezirk: -1, wichtig: true, ton: 'gut', anlass: 'toString' as never }; }, 'Wort unbekannt': (_, p) => { p.chronik[0] = { nr: 1, monat: 0, text: 'x', art: 'wende', bezirk: -1, wichtig: true, ton: 'gut', anlass: 'gebrochen', was: 'alles' as never }; },
    };
    for (const [was, aendere] of Object.entries(kaputt)) expect(laedt(aendere), was).toBe(false);
    const p = neuePartie(7);
    p.staaten[0].gegner = lauf();
    p.staaten[0].gegner.reise = [];
    expect(ausText(alsText(p)).ok, 'Europa').toBe(false);
  });
});

describe('Alte Spielstände und andere Partien', () => {
  it('ohne Feld laden sie und spielen bis zur Wahl: Wer noch sieben Monate hat, bekommt einen Gegner, sonst keinen', { timeout: 60_000 }, () => {
    const p = land(), weiter = (x: Partie, m: number): void => { while (monat(x) < m && !x.ende) { x.staaten[0].vorrat.nahrung = x.staaten[0].vorrat.kohle = 200; schritt(x); } };
    for (const [m, ab] of [[10, 18], [20, 21], [26, null]] as const) {
      weiter(p, m);
      const alt = kopie(p);
      delete alt.staaten[0].gegner;
      for (const b of alt.staaten[0].bezirke) b.nachhall = b.nachhall.filter(x => !x.gegner);
      for (const c of alt.chronik) { delete c.anlass; delete c.was; }
      const e = ausText(alsText(alt));
      if (!e.ok) throw new Error(e.grund);
      weiter(e.partie, WAHL.erste);
      const [s] = e.partie.staaten;
      expect(s.politik.letzteWahl, `Monat ${m}`).not.toBeNull();
      expect(s.gegner?.seit ?? null).toBe(ab);
      const abend = wahlabend(e.partie)!;
      expect(!!abend.gegner, 'niemand tritt an, niemand wartet').toBe(ab !== null);
      expect(abend.zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(abend.anteil, 0);
      expect(ausText(alsText(e.partie)).ok).toBe(true);
    }
  });

  it('Europa und das freie Spiel haben nie einen', () => {
    const p = neuePartie(7);
    zumMonat(p, 18);
    for (const s of p.staaten) { stoss(s, 'x', -20); politikMonat(p, s, 1); expect(s.gegner).toBeUndefined(); }
    const q = land(), [s] = q.staaten;
    nurGegner(q, 18);
    expect(s.gegner).toBeDefined();
    q.ende = { art: 'abgewaehlt', monat: 30, text: '', gruende: [] };
    expect(neuanfang(q).ok).toBe(true);
    expect(s).not.toHaveProperty('gegner');
    nurGegner(q, 66);
    expect(s).not.toHaveProperty('gegner');
  });
});

describe('Figuren', () => {
  it('heißen wie niemand sonst im Land', () => {
    const vergeben = [...NACHNAMEN.alle, ...NACHNAMEN.bezirke.flat()] as string[];
    for (const { ganz } of Object.values(GEGNERFIGUREN)) for (const wort of ganz.split(' ')) expect(vergeben).not.toContain(wort);
    for (const f of FIGURENLISTE) expect(Object.values(GEGNERFIGUREN).some(x => figurwerte(f).name.includes(x.ganz.split(' ').at(-1)!))).toBe(false);
  });
});
