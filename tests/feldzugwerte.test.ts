import { describe, expect, it } from 'vitest';
import { besterStoss, laufe, neuerFeldzug, weise } from '../src/logik/feldzug';
import { KASSEN } from '../src/werte/feldzug';
import { dauer, fragen, guete, mittel, quote, reihe, zaehle, type Spielweise } from './feldzughilfen';

/*
 * Gemessen wird immer an denselben Startwerten ab 20000. Mit ihnen wird nie eingestellt.
 * Im normalen Lauf stehen nur vier Proben mit je 40 Kriegen und um 5 Punkte weiteren Grenzen. Vor jeder geänderten Zahl läuft der volle Satz: FELDZUG=voll npm test -- feldzugwerte
 */
const VOLL = process.env.FELDZUG === 'voll', weit = VOLL ? 0 : 5, n = (voll: number): number => VOLL ? voll : 40;
const zwischen = (wert: number, von: number, bis: number): void => { expect(wert).toBeGreaterThanOrEqual(von - weit); expect(wert).toBeLessThanOrEqual(bis + weit); };
/** Zehn Verbände, davon zwei mit Reservisten, gegen elf */
const HAUPTFALL = { staerke: [8, 11], reserve: 2 } as const;
const AUFTRAEGE: Spielweise = { auftrag: 2 };

describe('Feldzug: Messwerte an festen Startwerten', () => {
  it('General allein gewinnt etwas mehr als die Hälfte, mit Aufträgen nach Lage geht es deutlich besser', () => {
    const allein = quote(reihe(n(100))), gefuehrt = quote(reihe(n(100), AUFTRAEGE));
    zwischen(allein, 50, 75); zwischen(gefuehrt, 70, 90);
    expect(gefuehrt - allein).toBeGreaterThanOrEqual(8 - weit);
  }, 240_000);
  it('Zehn gegen elf ist offen, und Abgeben ist nicht dümmer als Stillhalten', () => {
    const allein = quote(reihe(n(60), { beginn: HAUPTFALL }));
    zwischen(allein, 30, 60); zwischen(quote(reihe(n(60), { beginn: HAUPTFALL, ...AUFTRAEGE })), 50, 78);
    expect(allein).toBeGreaterThanOrEqual(quote(reihe(n(60), { beginn: HAUPTFALL, ohne: 'halten' })) - 8 - weit);
  }, 240_000);
});

describe.runIf(VOLL)('Feldzug: der volle Satz', () => {
  it('Wer nichts tut, verliert langsam. Wer alle frontal schickt, verliert schnell', () => {
    const nichts = reihe(40, { ohne: 'nichts' });
    expect(quote(nichts)).toBeLessThan(15); expect(dauer(nichts)).toBeGreaterThan(8);
    expect(quote(reihe(40, { ohne: 'frontal' }))).toBeLessThan(20);
  }, 120_000);
  it('Keine feste Reihenfolge schlägt den Blick auf die Lage, egal, was er plant', () => {
    const plaene = ['westen', 'donau', 'sueden'], imSchnitt = (w: Spielweise): number => mittel(plaene.map(p => quote(reihe(60, { ...w, beginn: { plaene: [undefined, p] } })))), lage = imSchnitt(AUFTRAEGE);
    for (const folge of [
      /* Die beste aus sechzig, gefunden beim Nachprüfen */
      ['sperre', 'zollhaus', 'dreiwasser', 'burg', 'fuchsgrund'],
      ['sperre', 'zollhaus', 'burg', 'fuchsgrund', 'dreiwasser'], ['fuchsgrund', 'dreiwasser', 'burg', 'zollhaus', 'sperre'], ['zollhaus', 'fuchsgrund', 'burg', 'dreiwasser', 'sperre'],
      ['zollhaus', 'burg', 'fuchsgrund', 'dreiwasser', 'sperre'], ['dreiwasser', 'fuchsgrund', 'burg', 'zollhaus', 'sperre'], ['fuchsgrund', 'burg', 'dreiwasser', 'zollhaus', 'sperre'],
    ]) expect(imSchnitt({ folge }), folge.join(' ')).toBeLessThanOrEqual(lage + 4);
  }, 400_000);
  it('Friedensangebote auszuschlagen lohnt nicht: weder alle noch nur die schlechten, und verlieren kann man trotzdem', () => {
    const gut = quote(reihe(100, AUFTRAEGE)), nur = (nimmt: readonly string[]): Spielweise => ({ ...AUFTRAEGE, vor: f => { const q = f.offen; if (q?.id === 'frieden' && !nimmt.includes(q.war!)) weise(f, { art: 'antwort', frage: 'frieden', wahl: 'weiter' }); } });
    for (const w of [nur([]), nur(['sieg']), nur(['sieg', 'teilerfolg']), nur(['sieg', 'teilerfolg', 'waffenstillstand'])]) { const l = reihe(100, w); expect(quote(l)).toBeLessThanOrEqual(gut + 3); expect(zaehle(l, 'niederlage')).toBeGreaterThanOrEqual(3); }
  }, 400_000);
  it('Alle vier Ausgänge kommen vor, und ein Krieg dauert sechs bis zwölf Monate', () => {
    const l = reihe(100); for (const w of ['sieg', 'teilerfolg', 'waffenstillstand', 'niederlage']) expect(zaehle(l, w), w).toBeGreaterThanOrEqual(5);
    for (const w of [{}, AUFTRAEGE]) zwischen(dauer(reihe(100, w)), 6, 12);
  }, 240_000);
  it('Gefragt wird selten: alle zwei bis drei Monate, nie mehr als achtmal je Krieg', () => {
    for (const w of [{}, AUFTRAEGE]) { const l = reihe(100, w); zwischen(mittel(l.map(f => fragen(f))) / dauer(l), 0.3, 0.7); expect(Math.max(...l.map(f => fragen(f)))).toBeLessThanOrEqual(8); }
  }, 240_000);
  it('Das Gefecht um Dreiwasser: Wer es dem General überlässt, hat nichts verschenkt, wer es gut führt, hat mehr davon, und wer es verliert, merkt es', () => {
    /* Nur in jedem zweiten Krieg kommt es dazu. Unter 200 Kriegen ist der Unterschied nicht zu sehen. */
    const q = (gefecht?: string): number => quote(reihe(200, { gefecht })), ohne = q(), gut = q('aussen');
    expect(Math.abs(q('general') - ohne)).toBeLessThanOrEqual(5); expect(gut).toBeGreaterThanOrEqual(ohne + 2); expect(q('aufgabe')).toBeLessThanOrEqual(ohne - 3);
    expect(reihe(200, { gefecht: 'aussen' }).filter(f => f.gefecht).length).toBeGreaterThanOrEqual(60);
  }, 400_000);
  it('Kasse, Kriegswille, Nachschub und Zange zählen spürbar, und bescheidene Ziele bringen nicht mehr als große', () => {
    const [arm, , reich] = [0, 1, 2].map(i => quote(reihe(100, { vor: f => { if (!f.takt) f.zufuhr[0] = { ...KASSEN[i] }; } })));
    expect(reich).toBeGreaterThan(arm + 4);
    expect(quote(reihe(60, { beginn: { wille: 10 } }))).toBeGreaterThan(quote(reihe(60, { beginn: { wille: -15 } })) + 20);
    const viele = reihe(60, { ziele: ['frei', 'dreiwasser', 'aufloesung'] }), eins = reihe(60, { ziele: ['frei'] }), zwei = reihe(60, { ziele: ['frei', 'dreiwasser'] });
    expect(Math.abs(quote(eins) - quote(viele))).toBeLessThanOrEqual(6); expect(zaehle(eins, 'sieg')).toBe(0); expect(zaehle(zwei, 'sieg')).toBeGreaterThan(zaehle(viele, 'sieg')); expect(guete(eins)).toBeLessThanOrEqual(guete(viele) + 4);
  }, 400_000);
});

it('Feldzug: Ein Schritt samt beider Generäle kostet fast nichts', () => {
  const f = neuerFeldzug(20_001); laufe(f); besterStoss(f, 0);
  for (let i = 0; i < 200; i++) laufe(f);
  const ab = performance.now(); let schritte = 0;
  for (let i = 0; i < 4; i++) { const g = neuerFeldzug(20_002 + i); while (g.takt < 400) { laufe(g); schritte++; } }
  /* Gemessen sind 0,03 bis 0,07 ms. Die Grenze lässt Luft für einen vollen Rechner. */
  expect((performance.now() - ab) / schritte).toBeLessThan(0.4);
});
