import { describe, expect, it } from 'vitest';
import { alsText, ausText, armeeProblem, arbeitskraefte, fuehreAus, laufendeAusgaben, monat, neuanfang, schritt, schritteProMonat, setzeDivisionen, soldaten, wehrkosten, westenProblem, westmaechte, type Aktion, type Partie, type Staat } from '../src/logik';
import { amtstermine, amtszeit, armeefeld, wehr } from '../src/amtszeitsicht';
import { armeefrage, armeenachtrag, entscheidungen } from '../src/weltsicht';
import { belege } from '../src/logik/amtszeit';
import { letzteAntwort, notiere } from '../src/logik/chronik';
import { wehrMonat } from '../src/logik/wehr';
import { ANTRITT, WEHR, WEHRSTIMMEN, WEHRTEXTE } from '../src/werte/amtszeit';
import { ARMEEBLATT, ARMEEFELD, ARMEEZEILE } from '../src/werte/armeetexte';
import { ereigniswerte } from '../src/werte/ereignisse';
import { CHRONIK } from '../src/werte/chronik';
import { GRUPPENLISTE, WAHL } from '../src/werte/politik';
import { satz, zitat } from '../src/werte/themen';
import { abdruck, regiere, westpartie } from './amtszeithilfen';

const JE = schritteProMonat(westpartie(1));
/** Startwert 2 gewinnt die erste Wahl in Monat 30 mit großem Abstand. */
const NACH_DEM_SIEG = alsText(regiere(westpartie(2), 'KB', 30 + 1 / JE));
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return e.partie; };
const mach = (p: Partie, a: Aktion): string | null => { const e = fuehreAus(p, 0, a); return e.ok ? null : e.grund; };
const warte = (p: Partie, monate: number, jeden: (s: Staat) => void = s => { s.geld = Math.max(s.geld, 500); s.vorrat.stahl = Math.max(s.vorrat.stahl, 50); }): void => { const [s] = p.staaten; for (let i = 0; i < monate * JE && !p.ende; i++) { for (const w of ['nahrung', 'gueter'] as const) s.vorrat[w] = Math.max(s.vorrat[w], 300); jeden(s); schritt(p); } };
const vergangen = (p: Partie, anlass: 'gehalten' | 'gebrochen' | 'streik', vor: number): void => { p.chronik.push({ nr: ++p.nummer, monat: monat(p) - vor, text: anlass, art: 'wende', bezirk: -1, wichtig: true, ton: 'beides', anlass }); };
const paket = (p: Partie, wahl: number | null, wer?: 'oelkers'): void => {
  const { titel, wahlen } = ereigniswerte('wiederaufbau');
  p.chronik = p.chronik.filter(x => !x.text.startsWith(satz(titel)));
  if (wahl !== null) p.chronik.push({ nr: ++p.nummer, monat: 6, text: `${satz(titel)} Deine Antwort: ${zitat(wahlen[wahl].name)}.`, art: 'entscheidung', bezirk: -1, wichtig: true, ton: 'beides', ...(wer && { wer }) });
};
/** Am Tag, an dem die Frage auf dem Tisch liegt. Sonst steht gerade nichts an. */
function frage(): [Partie, Staat] {
  const p = lade(NACH_DEM_SIEG), [s] = p.staaten;
  p.chronik = p.chronik.filter(x => !x.anlass || !['gehalten', 'gebrochen', 'streik', 'streikBauern'].includes(x.anlass));
  for (const b of s.bezirke) b.streik = null;
  s.politik.gesetze.presse = 0; s.naht = s.kabinett!.akte = null; s.nachspiel = []; s.ereignisAb = 999; s.geld = 500; s.vorrat.stahl = 50;
  s.amtszeit!.themen = [{ was: 'zuzug', ab: 30, wahl: 0, da: 30 }, { was: 'aufschwung', ab: 30, wahl: 0, da: 30 }, { was: 'armee', ab: 30 }];
  s.ereignis = { art: 'armee', bezirk: -1, ort: 'Bonn', weil: [], bis: monat(p) + 3 };
  paket(p, 2);
  return [p, s];
}
/** Die Regierung fällt, und du spielst ohne Wahlen weiter. */
function stuerze(p: Partie): void {
  const [s] = p.staaten;
  s.politik.gefahr = WAHL.umsturzMonate;
  for (const b of s.bezirke) for (const g of GRUPPENLISTE) b.stimmung[g] = 0;
  for (let i = 0; i < 2 * JE && !p.ende; i++) schritt(p);
  expect(p.ende?.art).toBe('gestuerzt');
  expect(neuanfang(p).ok).toBe(true);
}
const mitArmee = (wahl = 3): [Partie, Staat] => { const [p, s] = frage(); expect(mach(p, { art: 'entscheide', wahl })).toBeNull(); return [p, s]; };

describe('Die Westmächte', () => {
  it('rechnen mit dem, was im Geschichtsbuch und im Gesetz steht', () => {
    const [p, s] = frage(), wert = () => westmaechte(p, s).wert;
    expect([2, 1, 0, null].map(x => { paket(p, x); return wert(); })).toEqual([80, 73, 55, 65]);
    // Unterschrieben ist unterschrieben, auch wenn es ein Minister war.
    paket(p, 2, 'oelkers');
    expect(wert()).toBe(80);
    // Auch in einem vollen Buch geht die Unterschrift nicht verloren.
    for (let i = 0; i < 3 * CHRONIK.hoechstens; i++) notiere(p, s, `Eintrag ${i}`, i % 2 ? 'entscheidung' : 'wende');
    expect(p.chronik).toHaveLength(CHRONIK.hoechstens);
    expect(wert()).toBe(80);
    s.politik.gesetze.presse = 1;
    expect(wert()).toBe(50);
    s.politik.gesetze.presse = 0;
    vergangen(p, 'streik', 12);
    expect(wert()).toBe(80);
    vergangen(p, 'streik', 3);
    expect(wert()).toBe(75);
    vergangen(p, 'gebrochen', 47); vergangen(p, 'gehalten', 2); vergangen(p, 'gehalten', 48);
    expect(wert()).toBe(72);
    for (let i = 0; i < 12; i++) vergangen(p, 'gebrochen', 1);
    expect(wert()).toBe(0);
    for (let i = 0; i < 40; i++) vergangen(p, 'gehalten', 1);
    expect(wert()).toBe(100);
  });
  it('zählen ein Versprechen einmal, auch wenn es zweimal in der Chronik steht', () => {
    const [p, s] = frage(), vorher = westmaechte(p, s).wert, steht = (was: 'truemmer' | 'brot'): void => { vergangen(p, 'gehalten', 1); p.chronik.at(-1)!.was = was; };
    steht('truemmer'); steht('truemmer');
    expect(westmaechte(p, s).wert - vorher).toBe(WEHR.westen.gehalten);
    steht('brot');
    expect(westmaechte(p, s).teile.find(x => x.was === 'gehalten')).toMatchObject({ n: 2, punkte: 2 * WEHR.westen.gehalten });
  });
  it('sagen es ehrlich, wenn du auf ihre Frage nie geantwortet hast', () => {
    const [p, s] = frage(), frist = s.ereignis!.bis;
    while (s.ereignis && monat(p) <= frist + 1) schritt(p);
    const text = p.chronik.findLast(x => x.art === 'entscheidung')!.text;
    expect(text).toMatch(/^Eine eigene Armee\? Du hast nicht geantwortet\. Es blieb bei „/);
    expect(letzteAntwort(p.chronik, 'armee')).not.toBeNull();
  });
  it('sperren beide Ja und sagen, was am meisten hilft', () => {
    const [p, s] = frage(), sperre = (): string | null => { const [, , frei, pflicht] = entscheidungen(p)[0].wahlen; expect(frei.grund).toBe(pflicht.grund); return frei.grund; };
    expect(sperre()).toBeNull();
    paket(p, 0);
    expect(sperre()).toBe(`Die Westmächte sind noch nicht überzeugt: 55 von 100, nötig sind 60. ${WEHRTEXTE.hilft.wiederaufbau}`);
    vergangen(p, 'gehalten', 1);
    expect(sperre()).toBeNull();
    s.politik.gesetze.presse = 1;
    expect(sperre()).toBe(`Die Westmächte sind noch nicht überzeugt: 30 von 100, nötig sind 60. ${WEHRTEXTE.hilft.presse}`);
    s.politik.gesetze.presse = 0; paket(p, null);
    vergangen(p, 'gebrochen', 5); vergangen(p, 'gebrochen', 4);
    expect(sperre()).toBe('Die Westmächte sind noch nicht überzeugt: 54 von 100, nötig sind 60. Du hast 2 Versprechen gebrochen. Ein gehaltenes hilft, und nach vier Jahren ist es vergessen.');
    const vorher = alsText(p);
    for (const wahl of [2, 3]) expect(mach(p, { art: 'entscheide', wahl })).toBe(sperre());
    expect(alsText(p)).toBe(vorher);
    expect(entscheidungen(p)[0].wahlen.slice(0, 2).map(w => w.grund)).toEqual([null, null]);
    p.chronik = p.chronik.filter(x => x.anlass !== 'gebrochen' && x.anlass !== 'gehalten');
    vergangen(p, 'gebrochen', 5); vergangen(p, 'streik', 1);
    expect(sperre()).toBe('Die Westmächte sind noch nicht überzeugt: 52 von 100, nötig sind 60. Du hast ein Versprechen gebrochen. Ein gehaltenes hilft, und nach vier Jahren ist es vergessen.');
  });
  it('haben für jede Zahl einen Grund, und die Gründe ergeben die Zahl', () => {
    const [p, s] = frage();
    vergangen(p, 'gehalten', 1); vergangen(p, 'gehalten', 2); vergangen(p, 'gebrochen', 3);
    const f = armeefrage(p)!;
    expect(f.gruende.reduce((n, g) => n + g.punkte, WEHR.westen.grund)).toBe(f.westen);
    expect(f.gruende.map(g => g.text)).toEqual(['Die Presse ist frei', 'Du hast ihr Wiederaufbauprogramm angenommen', 'Seit einem Jahr kein Streik', 'Versprechen gehalten, 2 Mal', 'Versprechen gebrochen']);
    s.politik.gesetze.presse = 1; paket(p, 0);
    expect(armeefrage(p)!.gruende.filter(g => g.punkte < 0).map(g => g.text)).toEqual(['Die Presse steht unter Aufsicht', 'Du hast ihr Wiederaufbauprogramm abgelehnt', 'Versprechen gebrochen']);
  });
});

describe('Die Frage nach der eigenen Armee', () => {
  it('zeigt alles, was ein Ja kostet und bringt, zwei Stimmen je Seite und keinen Rat', () => {
    const [p] = frage(), e = entscheidungen(p)[0], [spaeter, nein, frei, pflicht] = e.wahlen.map(w => w.folgen.map(f => f.text).join(' | '));
    expect(e.rat).toBeUndefined();
    expect(spaeter).toBe(`Arbeiter +1 | Unternehmer −2 | ${ARMEEBLATT.offen}`);
    expect(nein).toContain('erst nach 12 Monaten und kostet 3 Punkte bei allen');
    for (const [text, geld, lohn] of [[frei, 60, '6,75'], [pflicht, 30, '4,50']] as const) for (const teil of [`−${geld} Geld`, 'kein Zurück', '3 Divisionen in 12 Monaten, zusammen 45 Geld, 9 Stahl und 6 Arbeitskräfte', `${lohn} Geld Sold und 9 Geld aus Aufträgen`]) expect(text).toContain(teil);
    expect(e.armee).toMatchObject({ westen: 80, noetig: 60, anfang: WEHR.westen.grund });
    expect([true, false].map(ja => e.armee!.stimmen.filter(x => x.dafuer === ja).length)).toEqual([2, 2]);
    expect(e.armee!.stimmen.map(x => x.figur)).toEqual(['buergermeisterin', 'unternehmer', null, null]);
  });
  it('kennt keinen Gedankenstrich, kein Wort aus der falschen Zeit und für jede Antwort drei Zeitungen', () => {
    const { wahlen } = ereigniswerte('armee'), alles = JSON.stringify([wahlen, WEHRTEXTE, WEHRSTIMMEN, ARMEEBLATT, ARMEEZEILE, ARMEEFELD]);
    expect(alles).not.toMatch(/[–—]|Gastarbeiter|Wehrmacht|Reich|Führer/);
    expect(new Set(wahlen.flatMap(w => Object.values(w.presse!))).size).toBe(12);
    expect(wahlen.map(w => !!w.westen)).toEqual([false, false, true, true]);
  });
  it('steht mit deiner Antwort in der Zeitung und im Geschichtsbuch', () => {
    for (const [nr, w] of ereigniswerte('armee').wahlen.entries()) {
      const [p, s] = frage();
      expect(mach(p, { art: 'entscheide', wahl: nr })).toBeNull();
      const ausgabe = s.politik.zeitung.at(-1)!;
      expect(ausgabe.anlass).toBe(w.schlagzeile);
      expect(Object.values(w.presse!).some(t => JSON.stringify(ausgabe).includes(t))).toBe(true);
      expect(p.chronik.at(-1)).toMatchObject({ art: 'entscheidung', wichtig: true, text: `Eine eigene Armee? Deine Antwort: ${zitat(w.name)}.` });
      expect(!!s.wehr).toBe(nr > 1);
    }
  });
});

describe('Der Aufbau', () => {
  it('beginnt vier Monate nach dem Ja und bringt alle vier Monate eine Division, drei und nicht mehr', () => {
    const [p, s] = mitArmee(), m = monat(p), kraefte = arbeitskraefte(p, 0), ab: number[] = [];
    expect(s.wehr).toEqual({ ja: m, westen: 80, form: 'pflicht', divisionen: 0, soll: 3, naechster: m + WEHR.alle, ausgaben: 30, feld: expect.any(Number) });
    expect(s.wehr!.feld).toBeGreaterThanOrEqual(0);
    expect(amtszeit(p)!.feldBeiBremen).toEqual({ feld: s.wehr!.feld, steht: 'kaserne' });
    expect(amtstermine(p).find(t => t.art === 'armee')).toMatchObject({ feld: s.wehr!.feld, titel: '1. Division', wann: m + WEHR.alle });
    let stahl = 0, war = 0;
    warte(p, 26, x => { x.geld = 500; x.vorrat.stahl = 50; if (x.wehr!.divisionen > war) { ab.push(monat(p) - m); war = x.wehr!.divisionen; stahl = 50; } });
    expect(ab).toEqual([1, 2, 3].map(n => n * WEHR.alle));
    expect(stahl).toBe(50);
    expect(soldaten(s)).toBe(3 * WEHR.kraefte);
    expect(wehrkosten(s)).toBeCloseTo(3 * (1.5 - 3), 9);
    expect(wehr(p)).toMatchObject({ divisionen: 3, naechste: null, wartet: null, kostet: 4.5, bringt: 9 });
    // Sold bis heute: erst eine, dann zwei, danach drei.
    expect(s.wehr!.ausgaben).toBeCloseTo(30 + 3 * WEHR.geld + 1.5 * (WEHR.alle * (1 + 2) + (monat(p) - m - 3 * WEHR.alle) * 3), 6);
    setzeDivisionen(s, 0);
    expect(arbeitskraefte(p, 0) - soldaten(s)).toBeGreaterThan(0);
    expect(kraefte).toBeGreaterThan(0);
  });
  it('nimmt der Arbeit die Leute und steht in der Rechnung', () => {
    const [p, s] = mitArmee(2), aus = (n: number): [number, number] => { setzeDivisionen(s, n); return [arbeitskraefte(p, 0), laufendeAusgaben(p, s).raten]; }, [ohne, mit] = [aus(0), aus(2)];
    expect(mit[1] - ohne[1]).toBeCloseTo(2 * (2.25 - 3), 9);
    // Je Bezirk wird abgerundet.
    expect(Math.abs(ohne[0] - mit[0] - 2 * WEHR.kraefte)).toBeLessThanOrEqual(1);
  });
  it('wartet auf Stahl und auf Geld, sagt es einmal und holt es nach, sobald alles da ist', () => {
    const [p, s] = mitArmee(), m = monat(p), sagt = () => p.meldungen.filter(x => x.text.startsWith('Die 1. Division wartet'));
    for (let i = 1; i < 10; i++) { p.takt = (m + i) * JE; s.geld = i === 8 ? 10 : 500; s.vorrat.stahl = i === 8 ? 50 : 0; wehrMonat(p, s); }
    expect(s.wehr!.divisionen).toBe(0);
    expect(sagt().map(x => x.text)).toEqual(['Die 1. Division wartet: Es fehlt: 3 Stahl.']);
    expect(wehr(p)!.wartet).toBe('Es fehlt: 3 Stahl.');
    p.takt = (m + 10) * JE; s.vorrat.stahl = 3; s.geld = 15;
    wehrMonat(p, s);
    expect([s.wehr!.divisionen, s.wehr!.naechster, s.vorrat.stahl, s.geld]).toEqual([1, m + 10 + WEHR.alle, 0, 0]);
    expect(p.meldungen.some(x => /^Die 1\. Division ist aufgestellt\. Die Kaserne bei (Bremen|Hamburg) ist bezogen\.$/.test(x.text))).toBe(true);
    expect(p.chronik.filter(x => x.anlass === 'division')).toHaveLength(1);
  });
  it('lässt sich anhalten und wieder aufnehmen, und niemand löst etwas auf', () => {
    const [p, s] = mitArmee();
    warte(p, WEHR.alle + 1);
    expect(mach(p, { art: 'wehrHalt', an: true })).toBeNull();
    expect(wehr(p)).toMatchObject({ halt: true, naechste: null, wartet: null });
    warte(p, 12);
    expect(s.wehr!.divisionen).toBe(1);
    expect(mach(p, { art: 'wehrHalt', an: false })).toBeNull();
    // Die Uhr stand mit: Es fehlen noch die Monate, die beim Anhalten fehlten.
    warte(p, WEHR.alle - 2);
    expect(s.wehr!.divisionen).toBe(1);
    warte(p, 2);
    expect(s.wehr!.divisionen).toBe(2);
  });
  it('hält vor der ersten Division auch die Baustelle an, und im freien Spiel bleibt der Rohbau, wie er ist', () => {
    const [p, s] = mitArmee();
    warte(p, 2);
    const vorher = armeefeld(p)!.bau;
    expect(vorher).toBeCloseTo(2 / WEHR.alle, 1);
    mach(p, { art: 'wehrHalt', an: true });
    warte(p, 9);
    expect(armeefeld(p)!.bau).toBe(vorher);
    mach(p, { art: 'wehrHalt', an: false });
    warte(p, 1);
    expect(armeefeld(p)!.bau).toBeCloseTo(vorher + 1 / WEHR.alle, 1);
    expect(s.wehr!.divisionen).toBe(0);
    stuerze(p);
    const halb = armeefeld(p)!.bau;
    expect(halb).toBeLessThan(1);
    warte(p, 12);
    expect(armeefeld(p)).toMatchObject({ steht: 'kaserne', divisionen: 0, bau: halb });
  });
  it('ruht, solange geschossen wird, und der Sold läuft weiter', () => {
    const [p, s] = mitArmee();
    warte(p, 7);
    const vorher = s.wehr!.ausgaben, m = monat(p);
    p.krieg = { kasse: 1, feldzug: { frieden: null } } as unknown as Partie['krieg'];
    for (let i = 1; i <= 7; i++) { p.takt = (m + i) * JE; wehrMonat(p, s); }
    expect(s.wehr!.divisionen).toBe(1);
    expect(s.wehr!.ausgaben - vorher).toBeCloseTo(7 * 1.5, 6);
    delete p.krieg;
    p.takt += JE;
    wehrMonat(p, s);
    expect(s.wehr!.divisionen).toBe(2);
  });
  it('gibt dem Feldzug einen einzigen Weg, und der klemmt', () => {
    const [p, s] = mitArmee(), zahl = (n: number) => { setzeDivisionen(s, n); return s.wehr!.divisionen; }, { naechster } = s.wehr!;
    expect([-2, 0, 1.4, 2, 2.6, 9].map(zahl)).toEqual([0, 0, 1, 2, 3, 3]);
    expect(s.wehr!.naechster).toBe(naechster);
    lade(alsText(p));
    delete s.wehr;
    setzeDivisionen(s, 2);
    expect(s.wehr).toBeUndefined();
  });
});

describe('Es sich anders überlegen', () => {
  it('geht nach „Später“ jederzeit, mit denselben Folgen wie in der Akte', () => {
    const [p, s] = frage(), [q, t] = frage();
    mach(p, { art: 'entscheide', wahl: 0 });
    expect(armeefrage(p)!.formen.map(f => f.grund)).toEqual([null, null]);
    const vorher = s.geld, laune = { ...s.politik.stimmung };
    expect(mach(p, { art: 'armee', form: 'freiwillige' })).toBeNull();
    expect(vorher - s.geld).toBe(60);
    mach(q, { art: 'entscheide', wahl: 2 });
    expect(s.wehr).toEqual(t.wehr);
    expect(s.politik.stimmung.unternehmer).toBeGreaterThan(laune.unternehmer);
    expect(s.amtszeit!.themen.find(x => x.was === 'armee')).toMatchObject({ wahl: 2 });
    expect(s.amtszeit!.antworten.armee).toBe(2);
    expect(armeefrage(p)).toBeNull();
    expect(mach(p, { art: 'armee', form: 'pflicht' })).toBe('Du hast schon eine Armee.');
  });
  it('geht nach einem Nein erst nach einem Jahr und kostet drei Punkte bei allen', () => {
    const [p, s] = frage(), m = monat(p);
    mach(p, { art: 'entscheide', wahl: 1 });
    s.ereignisAb = 999;
    expect(mach(p, { art: 'armee', form: 'pflicht' })).toMatch(/^Du hast Nein gesagt\. Frühestens \S+ 19\d\d kannst du es dir anders überlegen\.$/);
    warte(p, 11.5);
    expect(armeeProblem(p, s, 'pflicht')).not.toBeNull();
    warte(p, m + 12 - p.takt / JE + 0.1);
    s.politik.gesetze.presse = 0; p.chronik = p.chronik.filter(x => x.anlass !== 'gebrochen');
    expect(westenProblem(p, s)).toBeNull();
    expect(armeefrage(p)!.formen[0].folgen.some(f => /^−\d(,\d)? bei allen, weil du umfällst$/.test(f.text))).toBe(true);
    const feld = s.amtszeit!.vermessen;
    expect(mach(p, { art: 'armee', form: 'pflicht' })).toBeNull();
    for (const b of s.bezirke) for (const g of GRUPPENLISTE) expect(b.nachhall.find(x => x.text === WEHRTEXTE.umgefallen)!.wert[g]).toBeLessThan(0);
    if (feld !== undefined) expect(s.wehr!.feld).toBe(feld);
  });
  it('geht nicht, bevor gefragt wurde, und nicht ohne Geld', () => {
    const [p, s] = frage(), a = { art: 'armee', form: 'freiwillige' } as const;
    expect(mach(p, a)).toBe('Darüber wird erst noch geredet.');
    s.amtszeit!.themen.pop(); s.ereignis = null;
    // Solange sie auf dem Tisch liegt, wartet der Knopf. Hat noch niemand gefragt, geht es ab dem ersten Tag nach dem Sieg, mit denselben Bedingungen.
    s.geld = 59; expect(mach(p, a)).toBe('Dafür brauchst du 60 Geld.');
    s.amtszeit!.themen.push({ was: 'armee', ab: 30, wahl: 0, da: 30 });
    s.geld = 59;
    expect(mach(p, a)).toBe('Dafür brauchst du 60 Geld.');
    expect(mach(p, { art: 'armee', form: 'reiter' as never })).toBe('Diese Möglichkeit gibt es nicht.');
    paket(p, 0);
    expect(mach(p, a)).toMatch(/^Die Westmächte sind noch nicht überzeugt: 55 von 100, nötig sind 60\./);
    delete s.amtszeit;
    expect(mach(p, a)).toBe('Darüber wird erst noch geredet.');
    expect(mach(p, { art: 'wehrHalt', an: true })).toBe('Du hast keine Armee.');
  });
});

describe('Das Blatt, die Zeile und das Feld', () => {
  it('liegt vor der Antwort als Frage da und danach als Nachtrag, mit beiden Wegen zum Ja', () => {
    const [p, s] = frage();
    expect(armeenachtrag(p)).toBeNull();
    for (const [wahl, wort] of [[0, 'offen gelassen'], [1, 'Nein gesagt']] as const) {
      const [q] = frage();
      mach(q, { art: 'entscheide', wahl });
      const n = armeenachtrag(q)!;
      expect(n.text).toContain(wort);
      expect(n.text).toMatch(/^Im \S+ 19\d\d /);
      expect(n.wahlen.map(w => w.aktion)).toEqual([{ art: 'armee', form: 'freiwillige' }, { art: 'armee', form: 'pflicht' }]);
      expect(n.wahlen.map(w => !!w.grund)).toEqual([!!wahl, !!wahl]);
      // Auf den Schreibtisch kommt es nie.
      expect(entscheidungen(q).some(e => e.armee)).toBe(false);
    }
    mach(p, { art: 'entscheide', wahl: 2 });
    expect(armeenachtrag(p)).toBeNull();
    delete s.amtszeit;
    expect(armeenachtrag(p)).toBeNull();
  });
  it('ist ab dem ersten Wahlsieg zu finden, ohne dass jemand fragt: ein Satz bei der Vereidigung, ein Eintrag in der Zeitleiste und der Knopf im Haushalt', () => {
    const p = lade(NACH_DEM_SIEG), [s] = p.staaten, da = (): boolean[] => [!!amtszeit(p)!.armee, amtstermine(p).some(t => t.art === 'armee'), !!armeenachtrag(p)];
    expect(da()).toEqual([true, true, true]); expect(amtszeit(p)!.armee).toBe(ANTRITT.armee); expect(entscheidungen(p).some(e => e.armee)).toBe(false); expect(entscheidungen(frage()[0]).some(e => e.armee)).toBe(true);
    // Der Satz nennt das Blatt, auf dem der Knopf liegt, und verschweigt weder Bedingung noch Preis.
    for (const wort of ['Westmächte zustimmen', 'kostet', 'Blatt Haushalt']) expect(ANTRITT.armee).toContain(wort);
    // Wer schon gefragt ist oder geantwortet hat, braucht ihn nicht mehr. Der Knopf bleibt nach einem Nein.
    s.amtszeit!.themen.push({ was: 'armee', ab: 30, wahl: 1, da: 31 }); expect(da()).toEqual([false, false, true]);
    expect(amtszeit(mitArmee()[0])!.armee).toBeNull(); const q = lade(NACH_DEM_SIEG); q.staaten[0].amtszeit!.seit += WAHL.alle; expect(amtszeit(q)!.armee).toBeNull();
  });
  it('sagt immer, wie es mit dem Aufbau weitergeht', () => {
    const [p, s] = mitArmee(), aufbau = () => { const { aufbau, naechste } = wehr(p)!; return [aufbau, naechste !== null]; };
    expect(aufbau()).toEqual(['laeuft', true]);
    s.wehr!.halt = true;
    expect(aufbau()).toEqual(['ruht', false]);
    delete s.wehr!.halt;
    s.wehr!.naechster = monat(p); s.vorrat.stahl = 0;
    expect(aufbau()).toEqual(['wartet', true]);
    p.krieg = { kasse: 1, feldzug: { frieden: null } } as unknown as Partie['krieg'];
    expect(aufbau()).toEqual(['krieg', false]);
    expect(amtstermine(p).some(t => t.titel === '1. Division')).toBe(false);
    delete p.krieg;
    p.frei = true;
    expect(aufbau()).toEqual(['schluss', false]);
    setzeDivisionen(s, WEHR.soll);
    expect(aufbau()).toEqual(['fertig', false]);
  });
  it('lässt nach einem Sturz den Sportplatz stehen, räumt bloße Pflöcke mit einem Satz weg und fragt nicht mehr nach einer Armee', () => {
    const [p, s] = frage();
    s.amtszeit!.vermessen = 685; belege(p); s.nachspiel = [{ art: 'armee', ab: 999, bezirk: -1 }];
    stuerze(p);
    expect([s.ereignis, s.naht, s.nachspiel.length, armeefeld(p), p.belegt?.includes(685) ?? false]).toEqual([null, null, 0, null, false]);
    expect(p.meldungen.some(x => x.text === 'Das vermessene Feld bei Bremen wird nicht gebraucht. Die Pflöcke sind weg.')).toBe(true);
    const [q, t] = frage();
    t.amtszeit!.vermessen = 685; belege(q);
    mach(q, { art: 'entscheide', wahl: 1 });
    stuerze(q);
    expect(armeefeld(q)).toMatchObject({ steht: 'sportplatz', feld: 685, stadt: 'Bremen' });
    expect(q.belegt).toContain(685);
    expect(q.meldungen.some(x => x.text.includes('Pflöcke'))).toBe(false);
    const r = lade(alsText(q));
    expect(armeefeld(r)).toEqual(armeefeld(q));
    r.staaten[0].sportplatz = 1e6;
    expect(ausText(alsText(r)).ok).toBe(false);
  });
  it('zeigt erst Pflöcke, dann Sportplatz oder Kaserne, und die Kaserne bleibt auch im freien Spiel', () => {
    const [p, s] = frage();
    expect(armeefeld(p)).toBeNull();
    s.amtszeit!.vermessen = 685;
    expect(armeefeld(p)).toMatchObject({ steht: 'pfloecke', feld: 685, stadt: 'Bremen', divisionen: 0, bau: 1 });
    expect(armeefeld(p)!.felder).toHaveLength(4);
    mach(p, { art: 'entscheide', wahl: 1 });
    expect(armeefeld(p)!.steht).toBe('sportplatz');
    const [q, t] = mitArmee(), bau = [armeefeld(q)!.bau];
    warte(q, 3); bau.push(armeefeld(q)!.bau); warte(q, 4); bau.push(armeefeld(q)!.bau);
    expect(bau[0]).toBe(0); expect(bau[1]).toBeCloseTo(3 / WEHR.alle, 1); expect(bau[2]).toBe(1);
    setzeDivisionen(t, 0);
    expect(armeefeld(q)).toMatchObject({ steht: 'kaserne', bau: 1, divisionen: 0 });
    delete t.amtszeit;
    expect(armeefeld(q)!.steht).toBe('kaserne');
    t.wehr!.feld = -1;
    expect(armeefeld(q)).toBeNull();
  });
});

describe('Ein Stand mit Armee', () => {
  it('lädt wieder und läuft Schritt für Schritt gleich weiter', () => {
    const [p] = mitArmee(2);
    warte(p, WEHR.alle + 2);
    const q = lade(alsText(p));
    warte(p, WEHR.alle); warte(q, WEHR.alle);
    expect(q.staaten[0].wehr!.divisionen).toBe(2);
    expect(abdruck(q)).toBe(abdruck(p));
  });
  it('sperrt das Feld der Kaserne genau einmal, und nach der Amtszeit bleibt die Armee', () => {
    const [p, s] = mitArmee();
    expect(p.belegt!.filter(f => f === s.wehr!.feld)).toHaveLength(1);
    warte(p, 7);
    p.frei = true;
    const { divisionen } = s.wehr!;
    delete s.amtszeit;
    warte(p, 8);
    expect(s.wehr!.divisionen).toBe(divisionen);
    expect([wehr(p)!.naechste, armeefrage(p)]).toEqual([null, null]);
  });
});
