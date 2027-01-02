import { beforeAll, describe, expect, it } from 'vitest';
import * as sicht from '../src/amtszeitsicht';
import { verkehrIm } from '../src/ansicht/strassenfoto';
import { alsText, ausText, monat, neuePartie, profilVon, schritt, schritteProMonat, zuwachs, type Partie, type Staat, type Urteil } from '../src/logik';
import { istBilanz, notiere } from '../src/logik/chronik';
import { vergleich } from '../src/lagesicht';
import type { Chronikeintrag } from '../src/logik/typen';
import { schreibeUrteil } from '../src/logik/urteil';
import { waehle } from '../src/logik/wahl';
import { CHRONIK } from '../src/werte/chronik';
import { WAHL } from '../src/werte/politik';
import { TITEL } from '../src/werte/titel';
import { EINWAENDE, GRUENDE, URTEILE, URTEILSREGEL, URTEILSTEXTE, urteilswerte, type Urteilstitel } from '../src/werte/urteile';
import { regiere, westpartie } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1)), START = alsText(westpartie(7));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const rein = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
let nr = 9000;
/** Ein Eintrag der Chronik, wie ihn die Zeitung schreibt */
const eintrag = (p: Partie, m: number, anlass: Chronikeintrag['anlass'], was?: string, text = 'Test', mehr: Partial<Chronikeintrag> = {}): void => { p.chronik.push({ nr: nr++, monat: m, text, art: 'schlagzeile', bezirk: -1, wichtig: false, ton: 'schlecht', ...anlass && { anlass }, ...was && { was }, ...mehr } as Chronikeintrag); };
const wort = (p: Partie, ...arten: ('gehalten' | 'gebrochen')[]): void => arten.forEach((x, i) => eintrag(p, 10 + i * 6, x, ['brot', 'arbeit', 'truemmer'][i]));
const krieg = (sieger: number, m = 20, art = sieger === 0 ? 'sieg' : sieger < 0 ? 'waffenstillstand' : 'niederlage') => (p: Partie): void => { p.krieg = { kasse: 1, ende: { friede: { art, sieger } as never, monat: m, dauer: 7, gefallen: [8431, 9120], zivil: 312, kosten: 0, zoll: { geld: 0, monate: 0 } } as never }; };
const ohneSchuss = (ohne: 'uebergabe' | 'zollvertrag', m: number) => ({ friede: null, ohne, monat: m, dauer: 0, gefallen: [0, 0] as [number, number], zivil: 0, kosten: 0, zoll: ohne === 'zollvertrag' ? { geld: 6, bis: m + 24 } : null, heimkehrer: [], gelesen: true });

/** Eine Amtszeit, die im Juli 1952 endet. `aendern` stellt sie vorher ein. */
function schreibe(aendern: (p: Partie, s: Staat) => void = () => {}, ende: Urteil['ende'] = 'sieg', anteil = ende === 'sieg' ? 55.4 : 41.26, takt = 30 * JE): [Urteil, Partie, Staat] {
  const p = lade(START), [s] = p.staaten;
  p.takt = takt;
  Object.assign(s.politik, { gueter: 0.2, stimmung: { arbeiter: 40, bauern: 45, unternehmer: 50 } });
  // Ein mittelmäßiges Land: Ohne `aendern` passt kein Titel.
  p.anfang = { ...p.anfang, truemmer: 47, wohnungen: [26, 4, 0], einwohner: 500 };
  if (ende !== 'sturz') s.politik.letzteWahl = { monat: monat(p), anteil, bezirke: [], gewonnen: ende === 'sieg' } as never;
  aendern(p, s);
  schreibeUrteil(p, s, ende);
  return [s.urteile!.at(-1)!, p, s];
}
const beschluss = (p: Partie, s: Staat, m: number, g: 'wohnungsbau' | 'schule' | 'rente' | 'presse', stufe: number, text: string): void => { s.politik.gesetze[g] = stufe; s.politik.wechsel[g] = { von: 0, seit: m } as never; p.chronik.push({ nr: nr++, monat: m, text: `Beschlossen: ${text}`, art: 'wende', bezirk: -1, wichtig: true, ton: 'beides' }); };

/** Je Titel eine Amtszeit, die ihn verdient */
const FAELLE: Record<Urteilstitel, Parameters<typeof schreibe>> = {
  verjagt: [p => eintrag(p, 28, 'hunger', 'schwer'), 'sturz'],
  verloren: [krieg(1)], ohneSieger: [krieg(-1)], teilerfolg: [krieg(0, 20, 'teilerfolg')], krieg: [krieg(0)], imKrieg: [p => { p.krieg = { kasse: 1, feldzug: {} as never }; }],
  teller: [p => { eintrag(p, 14, 'hunger', 'schwer'); eintrag(p, 22, 'kaelte', 'schwer'); }],
  not: [p => { eintrag(p, 14, 'hunger', 'schwer'); eintrag(p, 22, 'hunger', 'schwer'); }],
  wortbruch: [p => wort(p, 'gebrochen', 'gebrochen')],
  rotstift: [(p, s) => beschluss(p, s, 12, 'presse', 1, 'Der Staat prüft die Zeitungen')],
  angefangen: [(_, s) => { s.werke = [{ was: 'fernsehturm', feld: 0, seit: 12, stand: 20, stufen: [15, 19] } as never]; }, 'abwahl'],
  baumeister: [p => { p.anfang.wohnungen = [3, 0, 0]; }],
  reformer: [(p, s) => { beschluss(p, s, 9, 'wohnungsbau', 2, 'Ein Bauprogramm für das ganze Land'); beschluss(p, s, 12, 'schule', 1, 'Neue Schulen für alle'); beschluss(p, s, 15, 'rente', 1, 'Die Volksrente für alle Alten'); }],
  steine: [p => { p.anfang.truemmer = 400; }],
  dach: [(_, s) => { for (const b of s.bezirke) b.suchende = 0; }],
  schaufenster: [(p, s) => { for (const g of Object.values(p.gebaeude)) if (g.staat === 0 && g.typ === 'wohnhaus') g.stufe = 3; s.politik.gueter = 0.9; }],
  geldschrank: [(_, s) => { s.geld = 900; }],
  tisch: [(_, s) => { s.politik.stimmung = { arbeiter: 70, bauern: 72, unternehmer: 71 }; }],
  waechst: [p => { p.anfang.einwohner = 250; }],
  arbeit: [(_, s) => { for (const b of s.bezirke) b.einwohner = 4; }],
  wort: [p => wort(p, 'gehalten', 'gehalten', 'gehalten')],
  schluessel: [p => { p.krieg = { kasse: 1, ende: ohneSchuss('uebergabe', 24) }; }],
  knapp: [() => {}, 'abwahl', 48.7],
  verwaltet: [],
};

describe('Der Titel', () => {
  it.each(Object.keys(URTEILE) as Urteilstitel[])('%s hat seine Amtszeit', t => {
    const [u, , s] = schreibe(...FAELLE[t]);
    expect(u.titel).toBe(t);
    expect(u.gruende.length).toBeGreaterThanOrEqual(2);
    expect(u.gruende.length).toBeLessThanOrEqual(4);
    expect(u.gruende.map(x => x.monat)).toEqual(u.gruende.map(x => x.monat).sort((x, y) => x - y));
    for (const g of u.gruende) { expect(g.text).not.toMatch(/undefined|NaN|[{}|]/); expect(g.text).toMatch(/[.!]$/); expect(g.monat).toBeGreaterThanOrEqual(u.von); expect(g.monat).toBeLessThanOrEqual(u.bis); }
    expect(new Set(u.gruende.map(x => x.monat + x.text)).size).toBe(u.gruende.length);
    expect(s.urteile).toHaveLength(1);
  });
  /** Dieselbe Partie ein Urteil später */
  const zweite = (aendern: (p: Partie, s: Staat) => void): Urteil => { const [, p, s] = schreibe(); p.takt += 48 * JE; aendern(p, s); schreibeUrteil(p, s, 'sieg'); return s.urteile![1]; };
  it('nennt ab der zweiten Amtszeit auch häufigen kleinen Mangel beim Namen, in der ersten nur schweren', () => {
    const mangel = (...was: ('hunger' | 'kaelte')[]) => (p: Partie): void => was.forEach((x, i) => eintrag(p, monat(p) - 20 + i * 5, x));
    expect(zweite(mangel('hunger', 'hunger')).titel).not.toBe('not');
    const u = zweite(mangel('hunger', 'hunger', 'hunger'));
    expect([u.titel, u.gruende.map(g => g.text)]).toEqual(['not', Array(3).fill(GRUENDE.hunger)]);
    expect(zweite(mangel('hunger', 'kaelte', 'hunger')).titel).toBe('teller');
    expect(schreibe(mangel('hunger', 'kaelte', 'hunger'))[0].titel).toBe('verwaltet');
  });
  it('gibt später „Kaum einer ohne Dach“, auch wenn dafür viele Häuser nötig waren', () => {
    const viele = (_: Partie, s: Staat): void => { s.urteile![0].bestand.wohnungen = [0, 0, 0]; for (const b of s.bezirke) b.suchende = 0; s.werke = [{ was: 'messe', feld: 0, seit: 32, stand: 40, stufen: [4, 8, 12, 16, 72], fertig: 72 } as never]; };
    const haeuser = zweite((p, s) => { viele(p, s); s.bezirke[0].suchende = 400; }), u = zweite(viele), zahl = u.bestand.wohnungen.reduce((n, x) => n + x, 0);
    expect(zahl / URTEILE.baumeister.ab[1] + URTEILSREGEL.werk).toBeGreaterThan(1 + URTEILE.dach.ab[1] * URTEILSREGEL.dach[0]);
    expect([haeuser.titel, u.titel]).toEqual(['baumeister', 'dach']);
  });
  it('heißt nie wie einer vom Wahlabend und nie zweimal gleich', () => {
    const alle = Object.values(URTEILE).map(u => u.titel);
    expect(new Set(alle).size).toBe(alle.length);
    for (const t of Object.values(TITEL)) expect(alle).not.toContain(t.name);
  });
  it('ist nach einem Sturz, einem Krieg, in großer Not und ohne freie Presse immer ernst', () => {
    for (const t of ['verjagt', 'verloren', 'ohneSieger', 'teilerfolg', 'krieg', 'imKrieg', 'teller', 'not', 'rotstift'] as const) { expect(urteilswerte(t)).toMatchObject({ schwer: true, ernst: true }); expect(urteilswerte(t).witz).toBeUndefined(); }
  });
  it('kommt ohne geschachtelte Lücken und ohne Gedankenstrich aus', () => {
    const texte: string[] = [], sammle = (x: unknown): void => { if (typeof x === 'string') texte.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(sammle); };
    [URTEILE, GRUENDE, URTEILSTEXTE].forEach(sammle);
    for (const t of texte) { expect(t).not.toMatch(/[\u2013\u2014]|\s-\s|\{[^}]*\{/); }
    for (const l of Object.values(EINWAENDE)) expect(new Set(l).size).toBe(l.length);
  });
});

describe('Die Gründe', () => {
  it.each([[1, 'schlecht', 'Der Krieg im Zwischenland ging verloren.'], [-1, 'schlecht', 'Im Zwischenland schwiegen die Waffen. Gewonnen hatte keiner.'], [0, 'gut', 'Der Krieg im Zwischenland wurde gewonnen.']])('nennen einen Krieg (%i) und seine Toten auf beiden Seiten', (sieger, ton, text) => {
    const [u] = schreibe(krieg(sieger as number));
    expect(u.gruende).toContainEqual({ text, monat: 20, ton });
    expect(u.gruende.some(g => /^8\.400 Soldaten kamen nicht zurück\. Auf der anderen Seite waren es 9\.100\. Dazu starben 300 Zivilisten\.$/.test(g.text))).toBe(true);
  });
  it('nennen einen Teilerfolg nie einen Sieg, auch wenn nur die Chronik ihn kennt', () => {
    for (const aendern of [krieg(0, 20, 'teilerfolg'), (p: Partie): void => eintrag(p, 20, 'friedeGut', 'teil')]) {
      const [u] = schreibe(aendern);
      expect(u.titel).toBe('teilerfolg'); expect(u.gruende).toContainEqual({ text: GRUENDE.krieg.teilerfolg, monat: 20, ton: 'gut' });
      expect(JSON.stringify([urteilswerte(u.titel), u.gruende])).not.toMatch(/gewonnen/);
    }
  });
  it('ein Teilerfolg in der Chronik lässt sich speichern und wieder laden', () => {
    const p = lade(START); eintrag(p, 20, 'friedeGut', 'teil'); const e = ausText(alsText(p)); expect(e.ok && e.partie.chronik.at(-1)).toMatchObject({ anlass: 'friedeGut', was: 'teil' });
  });
  it('nennen nach einem Krieg die Einwohner nur als Veränderung, denn daneben stehen Gefallene', () => {
    for (const [war, was] of [[false, /^Bilanz: 5\d\d auf \d{3} Einwohner, \d/], [true, /^Bilanz: [+−±]\d+ % Einwohner, \d/]] as const) {
      const p = lade(START), [s] = p.staaten; if (war) krieg(0)(p); schreibeUrteil(p, s, 'sieg'); const zeile = p.chronik.at(-1)!; expect(zeile.text).toMatch(was); expect(istBilanz(zeile)).toBe(true);
      expect(vergleich(p).gefallene).toBe(war);
    }
    expect([zuwachs(506, 764), zuwachs(500, 490), zuwachs(500, 501), zuwachs(0, 5)]).toEqual(['+51 %', '−2 %', '±0 %', '±0 %']);
    // Endet ein späterer Streit ohne einen Schuss, stehen die Gefallenen des ersten Krieges trotzdem noch da.
    const p = lade(START); krieg(0)(p); p.krieg!.stein = { seit: 40, gefallen: [1, 1], zivil: 0 }; p.krieg!.ende = { ...p.krieg!.ende!, friede: null, ohne: 'einigung' }; expect(vergleich(p).gefallene).toBe(true);
  });
  it('nennen keine Zustimmung, die dem Wahlergebnis darüber widerspricht', () => {
    // Die Stimmung im Land liegt unter der Hälfte, die Wahl ging trotzdem gut aus.
    const steht = (art: 'sieg' | 'abwahl') => { const [u] = schreibe((p, s) => { krieg(-1)(p); s.politik.zustimmung = 47.6; }, art); expect(u.bestand.zustimmung).toBeLessThan(WAHL.noetig); return u.gruende.some(x => x.text.startsWith('Die Zustimmung lag')); };
    expect([steht('sieg'), steht('abwahl')]).toEqual([false, true]);
  });
  it('verschweigen den Krieg auch nach einem Sturz nicht', () => {
    const [u] = schreibe(p => { krieg(1)(p); eintrag(p, 28, 'hunger', 'schwer'); }, 'sturz');
    expect(u.titel).toBe('verjagt');
    expect(u.gruende.map(g => g.text)).toContain('Der Krieg im Zwischenland ging verloren.');
  });
  it('kennen den Krieg noch, wenn nur die Chronik ihn kennt', () => {
    for (const [anlass, titel] of [['friedeGut', 'krieg'], ['friedeOffen', 'ohneSieger'], ['friedeSchlecht', 'verloren']] as const) expect(schreibe(p => eintrag(p, 21, anlass))[0].titel).toBe(titel);
  });
  it('kennen die Übergabe ohne Schuss, aber keinen Zollvertrag, und nur in der Amtszeit, in der sie geschah', () => {
    const mit = (ohne: 'uebergabe' | 'zollvertrag') => (p: Partie): void => { p.krieg = { kasse: 1, ende: ohneSchuss(ohne, 24) }; }, [u, p, s] = schreibe(mit('uebergabe')), [v] = schreibe(mit('zollvertrag'));
    expect(u.gruende).toContainEqual({ text: GRUENDE.streit, monat: 24, ton: 'gut' }); expect(urteilswerte('schluessel')).toMatchObject({ ernst: true }); expect([urteilswerte('schluessel').schwer, urteilswerte('schluessel').witz]).toEqual([undefined, undefined]);
    expect(v.titel).toBe('verwaltet'); expect(JSON.stringify(v.gruende)).not.toMatch(/Depots|Zoll|Schuss/);
    p.takt += 48 * JE; schreibeUrteil(p, s, 'sieg'); expect(s.urteile![1].titel).toBe('verwaltet'); expect(JSON.stringify(s.urteile![1].gruende)).not.toContain('Depots');
    // Große Not wiegt schwerer.
    expect(schreibe(q => { mit('uebergabe')(q); FAELLE.not[0]!(q, q.staaten[0]); })[0].titel).toBe('not');
  });
  it('lassen den Krieg der vorigen Amtszeit dort stehen', () => {
    const [, p, s] = schreibe(krieg(0));
    p.takt += 48 * JE;
    schreibeUrteil(p, s, 'sieg');
    expect(s.urteile![1]).toMatchObject({ nr: 2, von: 31, bis: 78 });
    expect(JSON.stringify(s.urteile![1].gruende)).not.toMatch(/Krieg|Soldaten/);
  });
  it('nennen ein fertiges Werk', () => {
    const [u] = schreibe((p, s) => { p.anfang.einwohner = 250; s.werke = [{ was: 'messe', feld: 0, seit: 2, stand: 40, stufen: [4, 8, 12, 16, 22], fertig: 22 } as never]; });
    expect(u.titel).toBe('waechst');
    expect(u.gruende).toContainEqual(expect.objectContaining({ monat: 22, ton: 'gut', text: expect.stringMatching(/^Messe .* steht\.$/) }));
  });
  it('stehen auch gegen einen guten Titel, und das gebrochene Wort geht vor', () => {
    const [u] = schreibe(p => { p.anfang.einwohner = 250; wort(p, 'gebrochen'); });
    expect(u.titel).toBe('waechst');
    expect(u.gruende.filter(g => g.ton === 'schlecht').map(g => g.text)).toEqual(['Versprochen und gebrochen: Volle Speisekammern.']);
  });
  it('nennen ab der zweiten Amtszeit Hunger im ganzen Land und den teuersten Posten der Wahl', () => {
    const spaeter = (aendern: (p: Partie, s: Staat) => void): Urteil => { const [, p, s] = schreibe(); p.takt += 48 * JE; aendern(p, s); schreibeUrteil(p, s, 'sieg'); return s.urteile![1]; };
    const hunger = (p: Partie): void => { eintrag(p, monat(p) - 10, 'hunger'); p.chronik.at(-1)!.bezirk = -1; }, wahl = (zahl: number) => (p: Partie, s: Staat): void => { s.politik.letzteWahl = { monat: monat(p), anteil: 51, bezirke: [], gewonnen: [], lehre: '', rechnung: { grundwert: 50, gruende: [['Volle Töpfe', 6], ['Leere Läden', zahl]], unterwegs: 0, tag: 0 } } as never; };
    expect(spaeter(hunger).gruende.map(g => g.text)).toContain(GRUENDE.hunger);
    expect(schreibe(hunger)[0].gruende.map(g => g.text)).not.toContain(GRUENDE.hunger);
    expect(spaeter(wahl(-7)).gruende).toContainEqual(expect.objectContaining({ text: 'Am Wahltag kostete nichts so viele Stimmen wie „Leere Läden“.', ton: 'schlecht' }));
    expect(spaeter(wahl(-2)).gruende.map(g => g.text).join()).not.toContain('Am Wahltag');
    expect(schreibe(wahl(-7))[0].gruende.map(g => g.text).join()).not.toContain('Am Wahltag');
  });
  it('zählen ein Gesetz nicht, dessen Anfang niemand mehr kennt', () => {
    const [u] = schreibe((p, s) => { beschluss(p, s, 9, 'wohnungsbau', 1, 'Förderung für neue Wohnungen'); beschluss(p, s, 12, 'wohnungsbau', 0, 'Der Markt baut die Wohnungen'); });
    expect(JSON.stringify(u.gruende)).not.toContain('Neues Gesetz');
  });
});

describe('Das Buch', () => {
  /** Ein Schritt vor der ersten Wahl. Startwert 2 gewinnt sie mit großem Abstand. */
  let vorher = '';
  beforeAll(() => { vorher = alsText(regiere(westpartie(2), 'KB', 30 - 1 / JE)); });

  it('schreibt nach Sieg und Abwahl, mit demselben Stand dasselbe, auch nach dem Laden', () => {
    const a = lade(vorher), b = lade(vorher);
    schritt(a); schritt(b);
    const [u] = a.staaten[0].urteile!;
    expect(u).toMatchObject({ nr: 1, von: 0, bis: 30, ende: 'sieg' });
    expect(b.staaten[0].urteile).toEqual(a.staaten[0].urteile);
    expect(rein(sicht.urteile(lade(alsText(a))))).toEqual(rein(a.staaten[0].urteile));
    expect(a.chronik.filter(x => x.text.startsWith('Bilanz: '))).toHaveLength(1);
    const c = lade(vorher), [s] = c.staaten;
    waehle(c, s, { aussicht: { anteil: 44.44, bezirke: s.bezirke.map(() => 44), beteiligung: null }, lage: { grundwert: 47, gruende: [], unterwegs: 0 } as never });
    expect(s.urteile![0]).toMatchObject({ ende: 'abwahl', anteil: 44.44 });
    expect(JSON.stringify(s.urteile![0].gruende)).toContain('Die Wahl ging mit 44,4 % verloren.');
    expect(c.ende?.art).toBe('abgewaehlt');
  });
  it('kennt auch eine Amtszeit von drei Monaten und den Testlauf Europa', () => {
    const [u] = schreibe(() => {}, 'sturz', 0, 3 * JE);
    expect(u).toMatchObject({ titel: 'verjagt', bis: 3, anteil: null });
    expect(u.gruende.length).toBeGreaterThanOrEqual(2);
    const p = neuePartie(3, profilVon('westdeutschland'), 'europa');
    p.takt = 5 * schritteProMonat(p);
    schreibeUrteil(p, p.staaten[0], 'sturz');
    expect(p.staaten[0].urteile).toHaveLength(1);
    schreibeUrteil(p, p.staaten[1], 'sturz');
    expect(p.staaten[1].urteile).toBeUndefined();
    expect(lade(alsText(p)).staaten[0].urteile).toHaveLength(1);
  });
  it('fasst zusammen, was vor dem ersten Eintrag war, und behält zwölf Seiten', () => {
    const [u, p, s] = schreibe(() => {}, 'sieg', 60, (WAHL.erste + WAHL.alle) * JE);
    expect(u).toMatchObject({ nr: 2, von: 0, bis: 78 });
    for (let i = 0; i < 13; i++) { p.takt += WAHL.alle * JE; schreibeUrteil(p, s, 'sieg'); }
    expect(s.urteile).toHaveLength(URTEILSREGEL.hoechstens);
    expect(s.urteile!.at(-1)!.nr).toBe(15);
    s.politik.letzteWahl = null;
    expect(ausText(alsText(p))).toMatchObject({ ok: true });
  });
  it('vergisst zuerst, was Minister entschieden haben, und nie eine Bilanz', () => {
    const [, p, s] = schreibe(p => wort(p, 'gehalten'));
    s.amtszeit = { erste: 30 } as never;
    p.chronik = p.chronik.slice(-2);
    for (let i = 0; i < CHRONIK.hoechstens + 20; i++) notiere(p, s, `Eintrag ${i}`, 'entscheidung', -1, 'beides', i % 3 ? {} : { wer: 'brosig' as never });
    expect(p.chronik).toHaveLength(CHRONIK.hoechstens);
    expect(p.chronik.filter(x => x.anlass === 'gehalten' || x.text.startsWith('Bilanz: '))).toHaveLength(2);
    expect(p.chronik.filter(x => !x.wer && x.text.startsWith('Eintrag'))).toHaveLength(Math.floor((CHRONIK.hoechstens + 20) * 2 / 3));
  });
});

describe('Die Straße im Buch', () => {
  it('bekommt mehr Autos mit den Jahren, aber nur mit besseren Häusern', () => {
    expect([1950, 1952.5, 1954.5, 1956.5].map(j => verkehrIm(j, [2, 10, 20]))).toEqual([0, 1, 2, 3]);
    expect(verkehrIm(1956.5, [30, 2, 0])).toBe(1);
    expect(verkehrIm(1956.5, [0, 0, 0])).toBe(1);
  });
});
