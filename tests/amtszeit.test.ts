import { describe, expect, it } from 'vitest';
import { autobahn, fernsehturm, messe, TURM } from '../src/ansicht/werkmodelle';
import { trassiere } from '../src/ansicht/trasse';
import { modellstand } from '../src/ansicht/werke';
import { Modell } from '../src/ansicht/modell';
import * as sicht from '../src/amtszeitsicht';
import { alsText, ausText, besterPlatz, fuehreAus, laufendesWerk, monat, muedigkeit, neuanfang, neuePartie, profilVon, schritt, schritteProMonat, standortProblem, ursachen, werkplatz, werkrat, werkrate, werkstufe, wunschstand, type Aktion, type Partie, type Staat } from '../src/logik';
import { amtszeitMonat } from '../src/logik/amtszeit';
import { datum } from '../src/logik/kennzahlen';
import { dankrest } from '../src/logik/stimmung';
import { neuesBuch, zuzug } from '../src/logik/volk';
import { ANTRITT, DANK, EID, MUEDE, WERKE, WERKLISTE, WERKREGEL, WERKTEXTE, WUNSCH, WUNSCHLISTE, WUNSCHREGEL, ZUZUG, type Werk } from '../src/werte/amtszeit';
import { EREIGNISSE } from '../src/werte/ereignisse';
import { VORWURFTEXTE } from '../src/werte/gegnertexte';
import { ANLAESSE } from '../src/werte/presse';
import { URTEILE } from '../src/werte/urteile';
import { ZIELE } from '../src/werte/ziele';
import { Schlange } from '../src/oberflaeche/schlange';
import { abdruck, regiere, vorUndNach, westpartie } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1));
/** Startwert 2 gewinnt die erste Wahl mit großem Abstand. Jede Prüfung bekommt ihre eigene Kopie vom Tag danach. */
const NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const gewonnen = (): [Partie, Staat] => { const p = lade(NACH_DEM_SIEG); return [p, p.staaten[0]]; };
/** Lässt Monate vergehen, ohne zu regieren. An Geld und Material soll es nicht liegen. */
const warte = (p: Partie, monate: number, reich = true): void => { const [s] = p.staaten; for (let i = 0; i < monate * JE && !p.ende; i++) { if (reich) { s.geld = Math.max(s.geld, 500); s.vorrat.stein = Math.max(s.vorrat.stein, 40); s.vorrat.stahl = Math.max(s.vorrat.stahl, 40); s.vorrat.nahrung = Math.max(s.vorrat.nahrung, 300); } schritt(p); } };
const mach = (p: Partie, a: Aktion): string | null => { const e = fuehreAus(p, 0, a); return e.ok ? null : e.grund; };
/** Eine Partie mit diesem Werk nach so vielen Monaten */
const mitWerk = (was: Werk, monate = 0): [Partie, Staat] => { const [p, s] = gewonnen(); s.geld = 500; expect(mach(p, { art: 'grosswerk', was })).toBeNull(); warte(p, monate); return [p, s]; };

describe('Bis zur ersten Wahl ändert sich nichts', () => {
  // Gemessen, bevor es eine zweite Amtszeit gab. Startwert, Spielweise und Fingerabdruck der ganzen Partie einen Schritt vor dem Wahlmonat.
  it.each([[1, 'KB', 'b8163869edf5a864'], [614, 'KB', 'f86800ec6c5ac1c6'], [1227, 'KB', '1bf3213b35a7d135'], [1840, 'K', 'b326c45d42d37e03'], [2453, 'K', 'e75fc9e02f8d7179'], [3066, 'K', '7d4e7bccb1670577'], [3679, 'N', 'a1ab960112011caa'], [4292, 'N', 'aadeddc68bba8a32']] as const)('Startwert %i, %s', (wert, weise, soll) => {
    const p = westpartie(wert);
    regiere(p, weise, 29);
    expect(abdruck(p)).toBe(soll);
  });
  it('gilt auch für Abwahl und Sturz', () => {
    expect(vorUndNach(3066, 'K', 30)).toEqual(['930e26b4146bb836', '02046b88e5393355']);
    expect(vorUndNach(1, 'T', 12)).toEqual(['64837f6aaf7ceef1', 'ac43f93de542e35c']);
  });
});

describe('Die Listen', () => {
  // Reihenfolge und Namen stehen in Spielständen und bestimmen, was wann an der Reihe ist. Neues kommt deshalb ans Ende.
  it.each([['EREIGNISSE', EREIGNISSE, 68, 'c87db19b6bf0a508'], ['ZIELE', ZIELE, 14, '1d0c6deb6d4c3756'], ['ANLAESSE', ANLAESSE, 67, 'e5b2e424353e6628'], ['VORWURFTEXTE', VORWURFTEXTE, 14, 'f41a66736e9b6cf3']] as const)('%s beginnt wie vor der zweiten Amtszeit', (_, liste, anzahl, soll) => {
    expect(abdruck(Object.keys(liste).slice(0, anzahl))).toBe(soll);
  });
  it('schreibt vor dem ersten Sieg nichts Neues in den Stand', () => {
    const p = westpartie(5), alle = JSON.stringify(p);
    for (const feld of ['amtszeit', 'werke', 'wehr', 'urteile', 'belegt']) expect(alle).not.toContain(`"${feld}"`);
    expect(p.version).toBe(10);
  });
});

describe('Der Antritt', () => {
  it('folgt auf den ersten Sieg und lässt ein Vierteljahr Ruhe', () => {
    const [p, s] = gewonnen(), a = s.amtszeit!;
    expect([a.nr, a.seit, a.erste, a.themen, a.erfolge]).toEqual([2, 30, 30, [], 0]);
    expect(s.ereignisAb).toBeGreaterThanOrEqual(30 + ANTRITT.ruhe);
    expect(sicht.amtszeit(p)).toMatchObject({ nr: 2, themenOffen: 3, wort: null, feldBeiBremen: null });
    expect(sicht.werkangebot(p).map(w => w.was)).toEqual(WERKLISTE);
  });
  it('gibt es nicht in Europa und nicht vor dem Sieg', () => {
    for (const p of [westpartie(1), neuePartie(1, profilVon('westdeutschland'))]) { expect(sicht.amtszeit(p)).toBeNull(); expect(sicht.werkangebot(p)).toEqual([]); expect(sicht.werke(p)).toEqual([]); expect(mach(p, { art: 'grosswerk', was: 'messe' })).toBeTruthy(); }
  });
  it('endet mit einer Abwahl, nach der es frei weitergeht', () => {
    const [p, s] = mitWerk('fernsehturm', 30);
    for (const x of ['arbeiter', 'bauern', 'unternehmer'] as const) for (const b of s.bezirke) b.stimmung[x] = 0;
    s.politik.wahl = monat(p) + 1;
    while (!p.ende) { for (const b of s.bezirke) for (const x of ['arbeiter', 'bauern', 'unternehmer'] as const) b.stimmung[x] = 0; schritt(p); }
    expect(neuanfang(p).ok).toBe(true);
    warte(p, 3);
    const w = s.werke![0], stand = w.stand;
    warte(p, 3);
    expect([s.amtszeit, w.stand, w.halt, sicht.werke(p)[0].ruht]).toEqual([undefined, stand, true, WERKTEXTE.frei]);
    lade(alsText(p));
  });
});

describe('Das große Werk', () => {
  it('kostet jeden Monat die Rate und braucht 40 Monate', () => {
    const [p, s] = mitWerk('messe'), beginn = monat(p), w = laufendesWerk(s)!;
    let raten = 0;
    while (w.fertig === undefined) {
      const vorher = w.stand, bezahlt = w.bezahlt;
      warte(p, 1 / JE);
      if (w.stand > vorher) { raten++; expect(w.bezahlt - bezahlt).toBeCloseTo(WERKE.messe.rate, 9); }
    }
    expect([raten, w.bezahlt, w.stufen.length, w.fertig - beginn]).toEqual([WERKREGEL.monate, WERKREGEL.monate * WERKE.messe.rate, WERKREGEL.stufen, WERKREGEL.monate]);
  });
  it('steht mit jeder Rate im Buch', () => {
    const [p, s] = mitWerk('fernsehturm', 2), q = lade(alsText(p));
    q.staaten[0].werke![0].halt = true;
    while (s.werke![0].stand === 2 && monat(p) < 60) for (const x of [p, q]) schritt(x);
    const ab = (x: Partie) => x.staaten[0].geld;
    expect(s.werke![0].stand).toBe(3);
    expect(ab(q) - ab(p)).toBeCloseTo(WERKE.fernsehturm.rate, 6);
  });
  it('zahlt nur, wenn danach noch 20 Geld in der Kasse bleiben', () => {
    const [p, s] = mitWerk('fernsehturm', 1), w = laufendesWerk(s)!, davor = w.stand, genug = WERKREGEL.reserve + WERKE.fernsehturm.rate;
    s.geld = genug - 1;
    amtszeitMonat(p, s);
    amtszeitMonat(p, s);
    expect([w.stand, w.ruht, s.geld]).toEqual([davor, 2, genug - 1]);
    expect(p.meldungen.at(-1)!.text).toContain('Das Geld ist knapp');
    expect(sicht.werke(p)[0]).toMatchObject({ ruht: WERKTEXTE.kasse, fertig: null });
    s.geld = genug;
    amtszeitMonat(p, s);
    expect([w.stand, w.ruht, s.geld]).toEqual([davor + 1, 0, WERKREGEL.reserve]);
  });
  it('kauft Material dazu, das im Lager fehlt', () => {
    const [p, s] = mitWerk('autobahn'), w = laufendesWerk(s)!, voll = werkrate(p, s, w);
    expect(voll).toEqual({ preis: WERKE.autobahn.rate, nimm: WERKE.autobahn.material });
    s.vorrat.stein = 2; s.vorrat.stahl = 0;
    const leer = werkrate(p, s, w);
    expect(leer.nimm).toEqual({ stein: 2, stahl: 0 });
    expect(leer.preis).toBeGreaterThan(voll.preis);
    // Mitten in einer Stufe braucht der Bau nichts.
    w.stand = 3;
    expect(werkrate(p, s, w)).toEqual({ preis: WERKE.autobahn.rate, nimm: { stein: 0, stahl: 0 } });
  });
  it('gibt für Anhalten und Weiterbauen nichts, und je Stufe genau einmal Beifall', () => {
    const [p, s] = mitWerk('fernsehturm', 12), w = laufendesWerk(s)!, davor = [w.stand, w.stufen.length];
    expect(mach(p, { art: 'werkHalt', an: true })).toBeNull();
    warte(p, 4);
    expect([w.stand, w.stufen.length]).toEqual(davor);
    expect(mach(p, { art: 'werkHalt', an: false })).toBeNull();
    let beifall = 0;
    for (let i = 0; i < 40 * JE && w.fertig === undefined; i++) { const n = w.stufen.length; warte(p, 1 / JE); beifall += w.stufen.length - n; }
    expect([beifall + davor[1], w.stufen.length, new Set(w.stufen).size]).toEqual([5, 5, 5]);
  });
  it('bringt den halben Vorteil ab der dritten Stufe und den ganzen am Ende', () => {
    const [p, s] = mitWerk('messe'), w = laufendesWerk(s)!, bringt = () => s.nachwirkung.filter(x => x.werk === 'messe').reduce((n, x) => n + x.geld, 0), aerger = () => s.nachwirkung.find(x => x.werk === 'messe')?.stimmung.bauern ?? 0;
    expect([bringt(), aerger()]).toEqual([0, -1]);
    while (werkstufe(w) < 3) { expect(bringt()).toBe(0); warte(p, 1 / JE); }
    expect(bringt()).toBe(5);
    while (w.fertig === undefined) warte(p, 1 / JE);
    expect(bringt()).toBe(10);
    // Der Ärger ist weg, und bis zum Wahltag sind alle stolz.
    expect(s.nachwirkung.filter(x => x.werk)).toEqual([expect.objectContaining({ geld: 10, stimmung: {} }), expect.objectContaining({ text: 'Stolz: Messe Hannover', bis: s.politik.wahl, stimmung: { arbeiter: WERKREGEL.stolz, bauern: WERKREGEL.stolz, unternehmer: WERKREGEL.stolz } })]);
  });
  it('findet in jeder Partie einen Platz und rodet ihn', () => {
    for (let wert = 1; wert <= 48; wert++) {
      const p = regiere(westpartie(wert * 97), 'N', wert % 3);
      for (const was of WERKLISTE) { const platz = werkplatz(p, was); expect(platz, `${was} bei Startwert ${wert * 97}`).not.toBeNull(); expect(platz!.stadt).toBe(was === 'fernsehturm' ? 'Stuttgart' : was === 'messe' ? 'Hannover' : 'Frankfurt'); }
    }
  });
  it('sperrt seine Felder für alle, auch für Kabinett und Beraterin', () => {
    const [p, s] = mitWerk('messe'), felder = p.belegt!;
    expect(felder).toHaveLength(4);
    for (const f of felder) { expect(standortProblem(p, 0, 'wohnhaus', f)).toBe('Hier baut das Land schon etwas Großes.'); expect(mach(p, { art: 'bauen', typ: 'wohnhaus', feld: f })).toBeTruthy(); }
    regiere(p, 'KB', 50, q => { for (const typ of ['wohnhaus', 'bauernhof', 'fabrik'] as const) expect(felder).not.toContain(besterPlatz(q, 0, typ)); });
    expect(p.belegt).toEqual(expect.arrayContaining(felder));
    expect(p.belegt!.filter(f => p.bebaut[f])).toEqual([]);
    expect(s.werke).toHaveLength(1);
  });
  it('beantwortet eine Akte, die genau danach fragt', () => {
    const [p, s] = gewonnen(), offen = { ort: '', bezirk: 0, weil: [], bis: monat(p) + 2 };
    s.geld = 500;
    s.ereignis = { art: 'messe', ...offen };
    expect(mach(p, { art: 'grosswerk', was: 'autobahn' })).toBeNull();
    expect(s.ereignis?.art).toBe('messe');
    const [q, t] = gewonnen();
    t.geld = 500;
    t.ereignis = { art: 'messe', ...offen };
    expect(mach(q, { art: 'grosswerk', was: 'messe' })).toBeNull();
    expect(t.ereignis).toBeNull();
    expect(ausText(alsText(q)).ok).toBe(true);
  });
  it('steht noch, wenn das nächste beginnt', () => {
    const [p, s] = mitWerk('fernsehturm', 41);
    expect(s.werke![0].fertig).toBeDefined();
    expect(mach(p, { art: 'grosswerk', was: 'messe' })).toMatch(/nächsten gewonnenen Wahl/);
    expect(mach(p, { art: 'einweihung', redner: 'ich' })).toBeNull();
    s.amtszeit!.seit = monat(p); s.amtszeit!.nr = 3;
    expect(werkrat(p, s)).toBe('messe');
    expect(mach(p, { art: 'grosswerk', was: 'fernsehturm' })).toBe('Das steht schon.');
    expect(mach(p, { art: 'grosswerk', was: 'messe' })).toBeNull();
    warte(p, 2);
    expect(s.werke!.map(w => [w.was, w.stand])).toEqual([['fernsehturm', 40], ['messe', 2]]);
    // Dazu kommt das Feld, das für die Kaserne vermessen ist.
    expect(p.belegt).toHaveLength(5 + 4);
    expect(s.nachwirkung.find(x => x.werk === 'fernsehturm')!.stimmung).toEqual(WERKE.fernsehturm.vorteil.stimmung);
    lade(alsText(p));
  });
});

describe('Die Wünsche', () => {
  const gruende = (p: Partie, s: Staat, grund: string): number => ursachen(p, s).flatMap(b => b.arbeiter).filter(x => x.text.startsWith(grund)).reduce((n, x) => n + x.wert, 0);
  it('zählen vor dem Sieg nicht und nach sechs Monaten ganz', () => {
    const p = regiere(westpartie(3), 'N', 12), [q, s] = gewonnen();
    for (const was of WUNSCHLISTE) {
      expect(wunschstand(p, p.staaten[0], was).gilt).toBe(0);
      const takt = q.takt, ab = (n: number) => { q.takt = (s.amtszeit!.erste + WUNSCH[was].ab + n) * JE; return wunschstand(q, s, was).gilt; };
      expect([ab(0), ab(3), ab(6), ab(20)]).toEqual([0, 0.5, 1, 1]);
      q.takt = takt;
    }
    expect(gruende(p, p.staaten[0], 'Wunsch')).toBe(0);
  });
  it('strafen nie, wer das Soll erreicht', () => {
    const [p, s] = gewonnen();
    for (const [gueter, soll] of [[WUNSCH.laeden.soll, 0], [1, 0.25], [WUNSCH.laeden.soll - WUNSCH.laeden.spanne, -1], [0, -1]]) { s.politik.gueter = gueter; expect(wunschstand(p, s, 'laeden').wert).toBeCloseTo(soll, 9); }
    s.politik.gesetze.arbeitszeit = 2; delete s.politik.wechsel.arbeitszeit;
    expect(wunschstand(p, s, 'freizeit')).toMatchObject({ ist: 40, soll: 40, wert: 0 });
  });
  it('lassen sich nicht im letzten Monat vor der Wahl kaufen', () => {
    const [p, s] = gewonnen(), [lang, , kurz] = WUNSCHREGEL.arbeitszeit;
    s.politik.gesetze.arbeitszeit = 2; s.politik.wechsel.arbeitszeit = { von: 0, seit: monat(p) - 1 };
    expect(wunschstand(p, s, 'freizeit').wert).toBeCloseTo(lang + (kurz - lang) / 6, 9);
  });
  it('machen ein altes Gesetz nicht wieder neu', () => {
    const [p, s] = gewonnen(), k = 'schule', stufe = s.politik.gesetze[k];
    expect(dankrest(p, s, k, stufe)).toBe(1);
    warte(p, DANK.nach + DANK.ueber + 1);
    expect(dankrest(p, s, k, stufe)).toBeCloseTo(DANK.rest, 9);
    if (stufe > 0) {
      s.politik.gesetze[k] = 0; s.politik.wechsel[k] = { von: stufe, seit: monat(p) };
      warte(p, 2);
      s.politik.gesetze[k] = stufe; s.politik.wechsel[k] = { von: 0, seit: monat(p) };
      warte(p, 2);
      expect(dankrest(p, s, k, stufe)).toBeCloseTo(DANK.rest, 9);
    }
  });
});

describe('Zuzug und Müdigkeit', () => {
  it('ziehen erst nach dem Sieg Leute an, und nur zu freien Stellen', () => {
    const [p, s] = gewonnen(), l = (stellen: number) => ({ wohnraum: 0, stellen, kraefte: 100, besetzung: 1 });
    expect(zuzug(p, s, l(200))).toBe(0);
    p.takt = (s.amtszeit!.erste + ZUZUG.nach + ZUZUG.anlauf) * JE;
    expect([zuzug(p, s, l(60)), zuzug(p, s, l(90)), zuzug(p, s, l(300))]).toEqual([0, ZUZUG.anteil, ZUZUG.anteil]);
    expect(zuzug(westpartie(1), westpartie(1).staaten[0], l(300))).toBe(0);
  });
  it('drücken ab der dritten Amtszeit, und jeder Erfolg nimmt einen Punkt zurück', () => {
    const [p, s] = gewonnen(), a = s.amtszeit!;
    a.seit = monat(p);
    p.takt += 20 * JE;
    expect(muedigkeit(p, s)).toBe(0);
    a.nr = MUEDE.abNr;
    expect(muedigkeit(p, s)).toBeCloseTo(2, 9);
    a.erfolge = 1;
    expect(muedigkeit(p, s)).toBeCloseTo(1, 9);
    p.takt += 200 * JE; a.erfolge = 0;
    expect(muedigkeit(p, s)).toBe(MUEDE.hoechstens);
  });
});

describe('Spielstände', () => {
  it('von früher holen den Antritt beim nächsten Monatswechsel nach, ohne Strafe', () => {
    for (const bis of [31, 50]) {
      const alt = lade(NACH_DEM_SIEG);
      warte(alt, bis - 30 - 2 / JE);
      delete alt.staaten[0].amtszeit; delete alt.belegt;
      const p = lade(alsText(alt)), [s] = p.staaten;
      expect(sicht.amtszeit(p)).toBeNull();
      schritt(p); schritt(p);
      expect(s.amtszeit).toMatchObject({ nr: 2, seit: 30, erste: bis });
      for (const was of WUNSCHLISTE) expect(wunschstand(p, s, was).gilt).toBe(0);
      for (const k of Object.keys(s.amtszeit!.dank) as (keyof NonNullable<Staat['amtszeit']>['dank'])[]) expect(dankrest(p, s, k, s.politik.gesetze[k])).toBe(1);
    }
  });
  it('lassen bei „Wenig“ ein halbes Jahr Zeit für das Buch, gerechnet ab dem Laden', () => {
    const alt = lade(NACH_DEM_SIEG);
    warte(alt, 10);
    delete alt.staaten[0].amtszeit;
    alt.staaten[0].kabinett!.mitreden = 'wenig';
    const p = lade(alsText(alt)), [s] = p.staaten;
    warte(p, WERKREGEL.wenigAb);
    expect(s.werke).toBeUndefined();
    warte(p, 2);
    expect(s.werke).toHaveLength(1);
  });
  it('laden auch vor der Wahl, im freien Spiel und in Europa', () => {
    for (const p of [regiere(westpartie(4), 'K', 20), neuePartie(3, profilVon('westdeutschland'))]) expect(alsText(lade(alsText(p)))).toBe(alsText(p));
    const p = regiere(westpartie(1), 'T', 40);
    expect(p.ende).toBeTruthy();
    expect(neuanfang(p).ok).toBe(true);
    warte(p, 2);
    expect(p.staaten[0].amtszeit).toBeUndefined();
    expect(alsText(lade(alsText(p)))).toBe(alsText(p));
  });
  it('gehen im Bau und danach genau so weiter, als wäre nie gespeichert worden', () => {
    const [p] = mitWerk('messe', 7), q = lade(alsText(p));
    for (const x of [p, q]) regiere(x, 'KB', 48);
    expect(abdruck(q)).toBe(abdruck(p));
  });
  type Kaputt = [string, (p: Partie, s: Staat) => void];
  const kaputt: Kaputt[] = [
    ['Amtszeit: erste Nummer', (_, s) => { s.amtszeit!.nr = 1; }],
    ['Amtszeit: Zukunft', (p, s) => { s.amtszeit!.seit = monat(p) + 5; }],
    ['Amtszeit: Gesetz fehlt', (_, s) => { delete (s.amtszeit!.dank as Record<string, unknown>).schule; }],
    ['Amtszeit: Thema doppelt', (_, s) => { s.amtszeit!.themen = [{ was: 'armee', ab: 40 }, { was: 'armee', ab: 41 }]; }],
    ['Amtszeit: vermessen im Nichts', (_, s) => { s.amtszeit!.vermessen = 1e6; }],
    ['Werk: gibt es nicht', (_, s) => { (s.werke![0] as { was: string }).was = 'pyramide'; }],
    ['Werk: mehr als bezahlt', (_, s) => { s.werke![0].stand = 41; }],
    ['Werk: Stufe ohne Monat', (_, s) => { s.werke![0].stufen = []; }],
    ['Werk: fertig, aber nicht gebaut', (p, s) => { s.werke![0].fertig = monat(p); }],
    ['Werk: Feld neben der Karte', (_, s) => { s.werke![0].feld = -3; }],
    ['Armee: zu viele Divisionen', (p, s) => { s.wehr = { ...WEHRSTAND(p), divisionen: 9 }; }],
    ['Armee: unbekannte Form', (p, s) => { s.wehr = { ...WEHRSTAND(p), form: 'reiter' as never }; }],
    ['Armee: Westen über 100', (p, s) => { s.wehr = { ...WEHRSTAND(p), westen: 140 }; }],
    ['Armee: Kosten keine Zahl', (p, s) => { s.wehr = { ...WEHRSTAND(p), ausgaben: null as never }; }],
    ['Urteil: unbekannter Titel', (_, s) => { s.urteile = [{ ...URTEIL, titel: 'kaiser' as never, bestand: JSON.parse(JSON.stringify(ANFANG())) }]; }],
    ['Urteil: endet vor dem Anfang', (_, s) => { s.urteile = [{ ...URTEIL, von: 20, bis: 10, bestand: JSON.parse(JSON.stringify(ANFANG())) }]; }],
    ['Urteil: Sieg ohne Ergebnis', (_, s) => { s.urteile = [{ ...URTEIL, anteil: null, bestand: JSON.parse(JSON.stringify(ANFANG())) }]; }],
    ['Urteil: Bestand fehlt', (_, s) => { s.urteile = [{ ...URTEIL, bestand: {} as never }]; }],
    ['Felder: nicht gesperrt', p => { delete p.belegt; }],
    ['Felder: zu viele gesperrt', p => { p.belegt = [...p.belegt!, 100]; }],
    ['Felder: falsche Reihenfolge', p => { p.belegt!.reverse(); }],
    ['Felder: ein Haus darauf', p => { p.bebaut[p.belegt![0]] = Number(Object.keys(p.gebaeude)[0]); }],
  ];
  const WEHRSTAND = (p: Partie): NonNullable<Staat['wehr']> => ({ ja: monat(p), westen: 70, form: WEHR_FORM, divisionen: 1, soll: 3, naechster: monat(p) + 6, ausgaben: 15, feld: -1 });
  const WEHR_FORM = 'pflicht' as const;
  const URTEIL = { nr: 1, von: 0, bis: 30, titel: Object.keys(URTEILE)[0] as never, gruende: [], ende: 'sieg' as const, anteil: 60 };
  const ANFANG = () => westpartie(2).anfang;
  const stand = (() => { const p = lade(NACH_DEM_SIEG); p.staaten[0].geld = 500; fuehreAus(p, 0, { art: 'grosswerk', was: 'messe' }); warte(p, 10); return alsText(p); })();
  it.each(kaputt)('mit Fehlern laden nicht: %s', (_, brich) => {
    const p = lade(stand);
    brich(p, p.staaten[0]);
    expect(ausText(alsText(p)).ok).toBe(false);
  });
  it('mit heiler Armee und heilem Urteil laden', () => {
    const p = lade(stand), [s] = p.staaten;
    s.wehr = WEHRSTAND(p);
    s.urteile = [{ ...URTEIL, bestand: ANFANG() }];
    const e = ausText(alsText(p));
    expect(e.ok).toBe(true);
    expect(sicht.urteile(lade(alsText(p)))).toHaveLength(1);
  });
});

describe('Die Sicht', () => {
  it('ändert nichts und bleibt bei Zahlen, die in einen Balken passen', () => {
    const [p] = mitWerk('fernsehturm', 9);
    for (let i = 0; i < 6; i++) {
      const vorher = abdruck(p), a = sicht.amtszeit(p)!;
      sicht.werkangebot(p); sicht.werke(p); sicht.wehr(p); sicht.urteile(p); sicht.amtstermine(p);
      expect(abdruck(p)).toBe(vorher);
      for (const w of a.wuensche) { expect(w.ist).toBeGreaterThanOrEqual(0); expect(w.ist).toBeLessThanOrEqual(1); expect(w.gilt || w.satz === '').toBe(true); }
      warte(p, 6);
    }
  });
  it('rät zu genau einem Werk und sagt, warum ein anderes nicht geht', () => {
    const [p, s] = gewonnen();
    s.geld = WERKE.fernsehturm.rate + WERKREGEL.reserve;
    const liste = sicht.werkangebot(p);
    expect(liste.filter(w => w.rat).map(w => w.was)).toEqual(['fernsehturm']);
    expect(liste.map(w => !!w.grund)).toEqual([true, false, true]);
    expect(liste.every(w => w.vorDerWahl)).toBe(true);
    s.politik.wahl = monat(p) + 20;
    expect(sicht.werkangebot(p).some(w => w.vorDerWahl)).toBe(false);
    // In der dritten Amtszeit steht an der Seite von damals, seit wann es das Werk gibt.
    expect(liste.map(w => w.steht)).toEqual([null, null, null]);
    s.amtszeit = { ...s.amtszeit!, nr: 3, seit: 78 };
    s.werke = [{ was: 'messe', seit: 31, feld: 988, stand: WERKREGEL.monate, bezahlt: 320, stufen: [], ruht: 0, fertig: 70, redner: 'ich' }];
    expect(sicht.werkangebot(p).map(w => w.steht)).toEqual([null, null, 'November 1955']);
  });
  it('rät zu keinem Werk, das du nicht bezahlen kannst, sondern sagt, wann das Geld reicht', () => {
    const [p, s] = gewonnen(), turm = (): sicht.Werkangebot => sicht.werkangebot(p).find(w => w.was === 'fernsehturm')!;
    s.geld = WERKE.fernsehturm.rate + WERKREGEL.reserve - 9.5;
    s.vormonat = { ...neuesBuch(), verkauf: 4 };
    expect(sicht.werkangebot(p).map(w => [w.rat, w.guenstig])).toEqual([[false, false], [false, true], [false, false]]);
    expect(turm().grund).toBe(`Dafür brauchst du 27 Geld in der Kasse. Es fehlen noch 10. Wenn es so weitergeht, reicht es im ${datum(monat(p) + 3)}.`);
    s.vormonat.verkauf = -1;
    expect(turm().grund).toContain('mehr hinaus, als hereinkommt');
    s.geld += 9.5;
    expect([turm().rat, turm().guenstig, turm().grund]).toEqual([true, false, null]);
  });
  it('schweigt mit den Späßen, wenn jemand hungert', () => {
    const [p, s] = gewonnen();
    expect(sicht.werkangebot(p)[0].satz).not.toBe('');
    s.hunger = 1;
    expect(sicht.werkangebot(p).map(w => [w.satz, w.stimmen.length])).toEqual([['', 0], ['', 0], ['', 0]]);
  });
});

describe('Die Texte', () => {
  it('kommen ohne Gedankenstrich und ohne belastete Wörter aus', () => {
    const texte: string[] = [], sammle = (x: unknown): void => { if (typeof x === 'string') texte.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(sammle); };
    [ANTRITT, EID, WERKE, WERKTEXTE, WUNSCH, DANK, MUEDE, URTEILE].forEach(sammle);
    expect(texte.length).toBeGreaterThan(60);
    for (const t of texte) { expect(t).not.toMatch(/[\u2013\u2014]|\s-\s/); expect(t).not.toMatch(/Gastarbeiter|Wehrmacht|\bReich\b|Führer/); }
  });
});

describe('Das Bild', () => {
  it('lässt mit dem Fortschritt nur Teile dazukommen, und am Ende steht alles', () => {
    const strecke = Array.from({ length: 12 }, (_, i) => ({ x: i * 0.5, y: 0 }));
    for (const bau of [fernsehturm, messe, (m: Modell) => autobahn(m, trassiere(strecke, () => 0))]) {
      const m = new Modell();
      bau(m);
      const reife = m.geometrie(true).getAttribute('reife');
      const werte = Array.from(reife.array as ArrayLike<number>);
      expect(Math.max(...werte)).toBeLessThanOrEqual(1);
      expect(werte.filter(x => x > 0.05).length).toBeGreaterThan(werte.length / 2);
    }
  });
  it('zeigt am Turm die Stufe, die in der Auskunft steht', () => {
    let vorher = -1;
    for (let i = 0; i <= 40; i++) { const x = modellstand('fernsehturm', i / 40); expect(x).toBeGreaterThan(vorher); vorher = x; }
    // Am Ende der zweiten Stufe ist der Schaft oben, am Ende der vierten der Mast.
    expect([0, 0.4, 0.8, 1].map(x => modellstand('fernsehturm', x))).toEqual([0, 0.64, 0.95, 1]);
    expect(modellstand('messe', 0.3)).toBe(0.3);
    // Und wo der Korb gebaut wird, ist auch der Korb zu sehen.
    const m = new Modell();
    fernsehturm(m);
    const g = m.geometrie(true), reife = g.getAttribute('reife'), hoch = g.getAttribute('position');
    const ab = (unten: number, oben: number) => { const l = Array.from({ length: reife.count }, (_, i) => i).filter(i => hoch.getY(i) > unten && hoch.getY(i) < oben).map(i => reife.getX(i)); return [Math.min(...l), Math.max(...l)]; };
    const [korb, korbVoll] = ab(TURM.korb + 0.05, TURM.korb + 0.3), [mast] = ab(TURM.korb + 0.4, 9);
    expect(korb).toBeGreaterThan(modellstand('fernsehturm', 0.4));
    expect(korbVoll).toBeCloseTo(modellstand('fernsehturm', 0.6), 5);
    expect(mast).toBeGreaterThan(modellstand('fernsehturm', 0.6));
  });
});

describe('Die Ruhe nach dem ersten Spatenstich', () => {
  it('hält alles zurück, was nicht brennt', () => {
    let t = 0;
    const s = new Schlange(() => true, () => false, () => t), bitte = (art: 'akte' | 'dringend') => { const erst = s.bitte(art, art, 1); t += 500; return erst === 'ja' ? erst : s.bitte(art, art, 1); };
    s.ruhe(30_000);
    t = 7000;
    expect(bitte('akte')).toBe('warte');
    expect(bitte('dringend')).toBe('ja');
    t = 31_000;
    expect(bitte('akte')).toBe('ja');
  });
});
