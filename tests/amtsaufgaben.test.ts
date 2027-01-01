import { describe, expect, it } from 'vitest';
import { alsText, auftragsproblem, ausText, fuehreAus, geschafft, kasseVoll, landrat, marktgrenze, ministerVon, monat, schaetze, schritt, schritteProMonat, stromsorge, wahlstand, type Aktion, type Partie, type Staat } from '../src/logik';
import { aufgabenMonat } from '../src/logik/auftraege';
import { handelsmenge } from '../src/logik/weltmarkt';
import { WUNSCH } from '../src/werte/amtszeit';
import { WELTMARKT } from '../src/werte/handel';
import { aufgabeGegen, AUFGABEN, KRAFT, ministerwerte } from '../src/werte/kabinett';
import { HILFT, STROMAUSFALL } from '../src/werte/lage';
import { LANDRAT } from '../src/werte/rat';
import { neuesSpiel } from '../src/schnittstelle';
import { landberatung } from '../src/weltsicht';
import { regiere, westpartie } from './amtszeithilfen';
import { setzeStimmung } from './hilfen';
import { punkteText } from '../src/werte/themen';

/* Aufgaben nach dem ersten Wahlsieg: Gemessen wird, was die Leute davon haben, und eine volle Kasse hilft. */

const JE = schritteProMonat(westpartie(1)), VORHER = alsText(regiere(westpartie(2), 'KB', 20)), NACHHER = alsText(regiere(westpartie(2), 'KB', 36 + 1 / JE));
/** Der Messspieler hat dem Minister längst eine Aufgabe gegeben. Hier fängt er ohne an. */
const lade = (text: string, frei = true): [Partie, Staat] => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); const [s] = e.partie.staaten; if (frei) ministerVon(s, 'wirtschaft')!.aufgabe = null; return [e.partie, s]; };
const mach = (p: Partie, a: Aktion): string | null => { const e = fuehreAus(p, 0, a); return e.ok ? null : e.grund; };
const LAEDEN: Aktion = { art: 'auftrag', amt: 'wirtschaft', was: 'laeden' };

describe('Volle Läden', () => {
  it('ist die Aufgabe zum Wunsch und löst nach dem Sieg die alte ab', () => {
    const [davor, s] = lade(VORHER), [danach, t] = lade(NACHHER);
    t.politik.gueter = 0.3;
    expect(auftragsproblem(davor, s, 'wirtschaft', 'laeden')).toBe('Darum geht es gerade nicht.');
    expect([auftragsproblem(danach, t, 'wirtschaft', 'gueter'), auftragsproblem(danach, t, 'wirtschaft', 'laeden')]).toEqual(['Darum geht es gerade nicht.', null]);
    expect([aufgabeGegen('gueter', false), aufgabeGegen('gueter', true), WUNSCH.laeden.aufgabe]).toEqual(['gueter', 'laeden', 'laeden']);
    expect(AUFGABEN.laeden.menge).toBeCloseTo(WUNSCH.laeden.soll * 100);
  });
  it('gilt erst, wenn die Läden drei Monate voll waren, egal wie viel hergestellt wurde', () => {
    const [p, s] = lade(NACHHER), x = ministerVon(s, 'wirtschaft')!;
    s.politik.gueter = 0.3;
    expect(mach(p, LAEDEN)).toBeNull();
    s.zaehler.gueter += 1000;
    aufgabenMonat(p, s);
    expect([x.aufgabe?.was, Math.round(geschafft(p, s, x.aufgabe!))]).toEqual(['laeden', 30]);
    const monate = (gueter: number, n: number): void => { for (let i = 0; i < n; i++) { p.takt += JE; s.politik.gueter = gueter; aufgabenMonat(p, s); } };
    monate(0.6, 3);
    expect(x.aufgabe?.voll).toBe(monat(p) - 2);
    // Der Monat, seit dem es stimmt, steht im Spielstand.
    expect(ministerVon(lade(alsText(p), false)[1], 'wirtschaft')!.aufgabe?.voll).toBe(monat(p) - 2);
    monate(0.5, 1);
    expect([x.aufgabe?.was, x.aufgabe?.voll]).toEqual(['laeden', undefined]);
    monate(0.6, 4);
    expect([x.aufgabe, s.kabinett!.buch.find(b => b.art === 'aufgabe')]).toMatchObject([null, { text: 'Geschafft: Volle Läden', gut: true }]);
  });
  it('sagt vorher, was der Einkauf kostet und ob das Geld reicht', () => {
    const [p, s] = lade(NACHHER);
    s.politik.gueter = 0.3; s.vormonat.zu.gueter = 20; s.vormonat.einfuhr.gueter = 0;
    s.geld = 5000;
    const reich = schaetze(p, s, 'wirtschaft', 'laeden');
    s.geld = 40;
    expect([reich.imMonat > 40, reich.zuTeuer, schaetze(p, s, 'wirtschaft', 'laeden').zuTeuer]).toEqual([true, false, true]);
  });
});

describe('Der Weltmarkt nach dem ersten Wahlsieg', () => {
  it('liefert mehr Güter und Stahl als vorher', () => {
    const [, s] = lade(VORHER), [, t] = lade(NACHHER);
    for (const w of ['gueter', 'stahl'] as const) expect([marktgrenze(s, w), marktgrenze(t, w)]).toEqual([WELTMARKT.hoechstens[w], WELTMARKT.spaeter[w]]);
    expect(marktgrenze(t, 'holz')).toBe(WELTMARKT.hoechstens.holz);
  });
  it('ist für die Beraterin immer einen Rat wert, für einen Minister nur mit der Aufgabe', () => {
    const [p, s] = lade(NACHHER);
    s.politik.gueter = 0.3; s.geld = 400; delete s.regeln.gueter; s.vorrat.gueter = 0;
    const kauft = (sparsam: boolean): boolean => landrat(p, { voraus: 0, baugeld: 0, sparsam }, 'finanzen').some(v => v.aktion.art === 'handelsregel' && v.aktion.ware === 'gueter' && v.aktion.regel?.art === 'kaufen' && v.aktion.regel.schwelle > 50);
    expect([kauft(false), kauft(true)]).toEqual([true, false]);
  });
  it('lässt bei Einkäufen eines Ministers etwas in der Kasse, bei deinen nicht', () => {
    const [p, s] = lade(NACHHER);
    s.vorrat.gueter = 0; s.geld = LANDRAT.laeden.rest; p.markt.gueter.preis = 3;
    expect(mach(p, { art: 'handelsregel', ware: 'gueter', regel: { art: 'kaufen', schwelle: 50, preis: 1.5 } })).toBeNull();
    expect(handelsmenge(p, s, 'gueter')).toBeGreaterThan(5);
    s.kabinett!.hand.find(h => h.was === 'handel:gueter')!.wer = 'wirtschaft';
    expect(handelsmenge(p, s, 'gueter')).toBe(0);
  });
});

it('Nach dem ersten Wahlsieg ist das Kabinett eingespielt: Mit einer Aufgabe kostet ein Vorhaben weniger Kraft', () => {
  const kosten = (sieg: boolean, aufgabe: boolean): number => {
    const [p, s] = lade(NACHHER), x = ministerVon(s, 'wirtschaft')!, { koennen } = ministerwerte(x.wer);
    s.geld = s.vorrat.holz = s.vorrat.stein = s.vorrat.kohle = s.vorrat.nahrung = 900; x.frage = null; x.abgabe = 'machDu';
    if (x.aufgabe) expect(mach(p, { art: 'auftrag', amt: 'wirtschaft', was: null })).toBeNull();
    if (aufgabe) expect(mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'wohnungen' })).toBeNull();
    if (!sieg) delete s.amtszeit;
    x.kraft = KRAFT.speicher;
    // Im selben Schritt kann die Kraft der neuen Woche dazukommen, aber nie über den Speicher hinaus.
    for (const { getan } = x; !p.ende;) { const vorher = Math.min(KRAFT.speicher, x.kraft + koennen); schritt(p); if (x.getan > getan) return vorher - x.kraft; }
    return 0;
  };
  expect([kosten(true, true), kosten(true, false), kosten(false, true)]).toEqual([KRAFT.eingespielt, KRAFT.vorhaben, KRAFT.vorhaben]);
});

it('Mit voller Kasse geht jedes zweite Vorhaben mehr in die Aufgabe, und Häuser stehen schneller', () => {
  // Gezählt wird in ganzen Monaten, bei einem einzelnen Startwert stehen beide oft gleich.
  const staende = [1, 2, 3].map(nr => nr === 2 ? NACHHER : alsText(regiere(westpartie(nr), 'KB', 36 + 1 / JE)));
  const bis = (geld: number): number[] => staende.map(stand => {
    const [p, s] = lade(stand), ab = monat(p);
    s.geld = geld;
    expect(mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'wohnungen' })).toBeNull();
    expect(kasseVoll(s)).toBe(geld >= 150);
    while (ministerVon(s, 'wirtschaft')?.aufgabe && !p.ende) { s.geld = geld; schritt(p); }
    return monat(p) - ab;
  }), summe = (x: number[]): number => x.reduce((a, b) => a + b, 0);
  const voll = bis(400), knapp = bis(90);
  expect(Math.max(...voll)).toBeLessThan(10);
  voll.forEach((x, i) => expect(x).toBeLessThanOrEqual(knapp[i]));
  expect(summe(voll)).toBeLessThan(summe(knapp));
});

it('Elsbeth nennt vor der Wahl den teuersten Grund, statt zu sagen, dass es läuft', () => {
  const [p, s] = lade(NACHHER);
  s.politik.wahl = monat(p) + 6;
  setzeStimmung(p, 30);
  const stand = wahlstand(p, s)!, [rat] = landberatung(p, []);
  expect([stand.fehlt > 0, !!stand.sorge?.hilft, stand.sorge!.zahl < 0]).toEqual([true, true, true]);
  expect(rat).toMatchObject({ text: `Das kostet uns ${punkteText(-stand.sorge!.zahl)}: „${stand.sorge!.text}“`, grund: stand.sorge!.hilft, ziel: { art: 'staat', reiter: 'volk' } });
  setzeStimmung(p, 80);
  expect(wahlstand(p, s)!.sorge).toBeNull();
});

it('ist der Strom rot, nennt Elsbeth ihn, auch wenn ein Minister dafür da ist und die Wahl gewonnen wäre', () => {
  const [p, s] = lade(NACHHER), rat = () => { const spiel = neuesSpiel(1); expect(spiel.laden(alsText(p))).toEqual({ ok: true }); return spiel.berater()[0]; };
  s.politik.wahl = monat(p) + 6;
  setzeStimmung(p, 80);
  // Der Minister hat Geld und Kraft, also legt sie dir das Kraftwerk nicht vor.
  s.vorrat.kohle = s.vorrat.nahrung = s.geld = 900; ministerVon(s, 'wirtschaft')!.kraft = KRAFT.speicher;
  const werke = Object.values(p.gebaeude).filter(g => g.typ === 'kraftwerk');
  expect([werke.length > 0, stromsorge(p, 0), rat().text === STROMAUSFALL]).toEqual([true, null, false]);
  for (const g of werke) { g.imGang = false; g.eingang = {}; }
  expect(stromsorge(p, 0)?.art).toBe('brennstoff');
  expect(rat()).toMatchObject({ text: STROMAUSFALL, dringend: true, ziel: { art: 'handel', ware: 'kohle' } });
  expect(wahlstand(p, s)).toMatchObject({ fehlt: 0, sorge: { text: STROMAUSFALL, hilft: HILFT.brennstoff } });
  for (const g of werke) { p.bebaut[g.feld] = 0; delete p.gebaeude[g.nr]; }
  expect([stromsorge(p, 0)?.art, rat().ziel?.art]).toEqual(['strom', 'bauen']);
});
