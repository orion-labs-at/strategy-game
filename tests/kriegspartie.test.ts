import { describe, expect, it } from 'vitest';
import { bilanz, kriegsbild, kriegsfrage } from '../src/feldzugsicht';
import { alsText, ausText, fuehreAus, monat, neuePartie, profilVon, schritt, type Kriegsbefehl, type Partie } from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { feldAuf } from '../src/logik/felder';
import { feldzugHeil, KARTEN, schlachtort, type Feldzug } from '../src/logik/feldzug';
import { beginneKrieg } from '../src/logik/krieg';
import { ereigniswerte } from '../src/werte/ereignisse';
import { KASSEN, WILLE, ZEIT } from '../src/werte/feldzug';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land'), kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const befiehl = (p: Partie, befehl: unknown) => fuehreAus(p, 0, { art: 'krieg', befehl: befehl as Kriegsbefehl });
/** Beantwortet jede Frage mit dem ersten Knopf oder dem Rat, genau wie es die Oberfläche täte. */
const antworte = (p: Partie): void => { const q = kriegsfrage(p); if (q) expect(befiehl(p, q.wahl[q.rat ?? 0].befehl)).toEqual({ ok: true }); };
const bisFrieden = (p: Partie, tu: (p: Partie) => void = antworte, hoechstens = 24): void => { for (let i = 0; i < hoechstens * ZEIT.schritte && !p.krieg!.ende; i++) { tu(p); if (!p.krieg!.ende) schritt(p); } };
const geladen = (p: Partie): Partie => { const l = ausText(alsText(p)); if (!l.ok) throw new Error(l.grund); return l.partie; };

describe('Krieg in der Partie', () => {
  it('läuft vom Kriegsrat bis zum Vertrag über die Befehle der Partie und bleibt danach als Bilanz stehen', () => {
    const p = land(); expect(befiehl(p, { art: 'auftrag', ort: 12 })).toEqual({ ok: false, grund: 'Es ist kein Krieg.' });
    beginneKrieg(p); schritt(p); expect(kriegsfrage(p)!.id).toBe('kriegsrat'); bisFrieden(p);
    const k = p.krieg!, f = k.feldzug!, e = k.ende!; expect(f.frieden).toBeTruthy(); expect(e.friede).toEqual(f.frieden); expect(e).toMatchObject({ monat: monat(p), gelesen: false }); expect(e.heimkehrer).toHaveLength(1);
    expect(e.gefallen[0]).toBeGreaterThan(0); expect(e.kosten).toBeGreaterThan(0); expect(e.dauer).toBeGreaterThanOrEqual(1);
    expect(bilanz(p)!.neu).toBe(true); expect(kriegsbild(p)).toMatchObject({ zustand: 2, gruppen: [], pfeile: [], wege: [] }); expect(kriegsbild(p)!.mahnmal).toBeTruthy();
    const nach = kopie(k); for (let i = 0; i < 200; i++) schritt(p); expect(p.krieg).toEqual(nach);
    expect(befiehl(p, { art: 'gelesen' }).ok).toBe(true); expect(bilanz(p)!.neu).toBe(false); expect(befiehl(p, { art: 'kasse', stufe: 0 }).ok).toBe(false); expect(geladen(p)).toEqual(p);
  }, 60_000);
  it('Speichern und Laden mitten im Krieg ändert nichts am Ablauf', () => {
    const p = land(11); beginneKrieg(p); let q!: Partie;
    for (let i = 0; i < 500; i++) { antworte(p); schritt(p); if (i === 250) { q = geladen(p); expect(q).toEqual(p); } else if (i > 250) { antworte(q); schritt(q); } }
    expect(q).toEqual(p);
  }, 60_000);
  it('Der Krieg trifft das Land: weniger Geld und schlechtere Stimmung als dieselbe Partie ohne ihn', () => {
    const mit = land(12), ohne = land(12); beginneKrieg(mit); for (let i = 0; i < 300; i++) { antworte(mit); schritt(mit); schritt(ohne); }
    const daheim = (p: Partie) => { const s = p.staaten[0]; return kopie([s.geld, s.vorrat, s.einwohner, s.bezirke, s.politik.stimmung, s.politik.zustimmung, Object.keys(p.gebaeude).length]); };
    expect(daheim(mit)[0]).toBeLessThan(daheim(ohne)[0] as number); expect(daheim(mit)[5]).toBeLessThan(daheim(ohne)[5] as number); expect('krieg' in ohne).toBe(false);
  }, 60_000);
  it('Solange geschossen wird, kündigt sich daheim nur Ernstes an. Im Monat nach dem Frieden steht er in der Zeitung, passend zum Ausgang', () => {
    const p = land(12), s = p.staaten[0]; beginneKrieg(p); bisFrieden(p, q => { antworte(q); if (s.naht) expect(ereigniswerte(s.naht.art).ernst, s.naht.art).toBe(true); });
    const e = p.krieg!.ende!; expect(e.friede!.sieger).toBe(0);
    for (const [sieger, art] of [[0, 'friedeGut'], [-1, 'friedeOffen'], [1, 'friedeSchlecht']] as const) {
      const q = kopie(p); q.krieg!.ende!.friede!.sieger = sieger; for (let i = 0; i < 2 * ZEIT.schritte; i++) schritt(q);
      expect(q.staaten[0].politik.zeitung.filter(a => a.art.startsWith('friede'))).toEqual([expect.objectContaining({ art, monat: e.monat + 1, schlecht: sieger === 1 })]);
    }
  }, 60_000);
  it('Die Kriegskasse gilt ab der nächsten Zahlung und ändert, was kommt. Alles für die Front kostet einmal Kriegswillen, auch über die Frage nach Reserven', () => {
    const p = land(13), f = beginneKrieg(p), zahltag = (q: Partie): void => { const m = monat(q); q.staaten[0].geld = 500; while (monat(q) === m) { antworte(q); schritt(q); } }; schritt(p); antworte(p); const wille = f.wille[0];
    // Kurz vor dem Ersten auf Sparsam und danach auf Alles: So kommt nichts an, was niemand bezahlt hat.
    expect(f.zufuhr[0]).toEqual(KASSEN[1]); befiehl(p, { art: 'kasse', stufe: 0 }); expect([p.krieg!.kasse, f.zufuhr[0], f.wille[0]]).toEqual([0, KASSEN[1], wille]); zahltag(p); expect(f.zufuhr[0]).toEqual(KASSEN[0]); const da = f.wille[0];
    befiehl(p, { art: 'kasse', stufe: 2 }); expect(f.zufuhr[0]).toEqual(KASSEN[0]); expect(f.wille[0]).toBeCloseTo(da - WILLE.ruestung); befiehl(p, { art: 'kasse', stufe: 1 }); befiehl(p, { art: 'kasse', stufe: 2 }); expect(f.wille[0]).toBeCloseTo(da - WILLE.ruestung); zahltag(p); expect(f.zufuhr[0]).toEqual(KASSEN[2]);
    expect(befiehl(p, { art: 'kasse', stufe: 3 }).ok).toBe(false);
    const q = land(13), g = beginneKrieg(q); schritt(q); antworte(q); const vorher = g.wille[0]; g.offen = { id: 'reserven', ab: g.takt }; expect(befiehl(q, { art: 'antwort', frage: 'reserven', wahl: 'alles' }).ok).toBe(true);
    expect([q.krieg!.kasse, g.zufuhr[0]]).toEqual([2, KASSEN[2]]); expect(g.wille[0]).toBeCloseTo(vorher - WILLE.ruestung);
    // Der nächste Krieg beginnt wieder auf Normal.
    expect([beginneKrieg(q).zufuhr[0], q.krieg!.kasse]).toEqual([KASSEN[1], 1]);
  });
  it('Wer wenig mitreden will, sieht nur Kriegsrat und Frieden', () => {
    let erledigt = 0;
    for (const w of [14, 15, 16]) {
      const p = land(w); expect(fuehreAus(p, 0, { art: 'mitreden', wie: 'wenig' }).ok).toBe(true); beginneKrieg(p); const k = p.krieg!;
      for (let i = 0; i < 700 && !k.ende; i++) { const q = kriegsfrage(p); if (q) { expect(['kriegsrat', 'frieden']).toContain(q.id); antworte(p); } if (!k.ende) schritt(p); }
      erledigt += k.feldzug!.fragen.filter(q => q.seite === 0 && q.rat).length;
    }
    expect(erledigt).toBeGreaterThan(0);
  }, 60_000);
  it('Ein kaputter Krieg nimmt die Partie nicht mit, und alte Stände laden wie immer', () => {
    const p = land(17); expect(geladen(p)).toEqual(p); beginneKrieg(p); for (let i = 0; i < 200; i++) { antworte(p); schritt(p); }
    expect(geladen(p).krieg).toEqual(p.krieg);
    for (const tu of [(f: Feldzug) => { f.halter = [] as never; }, (f: Feldzug) => { f.wille = null as never; }, (f: Feldzug) => { f.karte = 'mond'; }]) { const q = kopie(p); tu(q.krieg!.feldzug!); const l = geladen(q); expect(l.krieg).toBeUndefined(); const { krieg: _, ...rest } = kopie(p); expect(l).toEqual(rest); schritt(l); }
    for (const krieg of [null, 5, { kasse: 7 }, { kasse: 1, ende: { gelesen: false } }, /* Streit ohne Armee */ { kasse: 1, vorlauf: { groll: 50, stufe: 'mobil', seit: 30, seine: 8, divisionen: 1, reserve: 0, kurs: 'fordern' } }]) { const q = kopie(p) as { krieg: unknown }; q.krieg = krieg; expect(geladen(q as Partie).krieg).toBeUndefined(); }
    const ende = { friede: { sieger: 0, art: 'sieg', ziele: ['frei'] }, monat: 0, dauer: 3, gefallen: [1, 2], zivil: 0, kosten: 0, zoll: null, heimkehrer: [], gelesen: true }, mit = (neu: object): Partie => { const q = land(17); q.krieg = { kasse: 1, ende: { ...ende, ...neu } as never }; return geladen(q); };
    expect(bilanz(mit({}))!.satz).toContain('unterschrieben');
    for (const neu of [{ friede: {} }, { friede: { ...ende.friede, art: 'x' } }, { friede: { ...ende.friede, ziele: 'frei' } }, { friede: null }, { ohne: 'x' }, { ohne: 'uebergabe' }, { ohne: 'uebergabe', friede: -1 }]) expect(mit(neu).krieg, JSON.stringify(neu)).toBeUndefined();
  }, 60_000);
  it('Auch ein Angriff, der im selbst geführten Gefecht scheitert, lässt dort ein Haus in Trümmern', () => {
    const p = land(9), f = beginneKrieg(p); for (let i = 0; i < 12 * ZEIT.schritte && schlachtort(f) < 0; i++) { antworte(p); schritt(p); }
    const o = schlachtort(f), { x, y } = KARTEN.ostwald.orte[o], haeuser = [feldAuf(x + 1, y), feldAuf(x + 2, y)]; expect(o).toBeGreaterThanOrEqual(0); for (const feld of haeuser) setzeGebaeude(p, 0, 'wohnhaus', feld);
    const typen = () => haeuser.map(feld => p.gebaeude[p.bebaut[feld]].typ); befiehl(p, { art: 'selbst', ort: o }); expect(typen()).toEqual(['wohnhaus', 'wohnhaus']);
    expect(befiehl(p, { art: 'schlacht', ort: o, sieger: 1, verlust: [0.5, 0.2] }).ok).toBe(true); expect(typen()).toEqual(['ruine', 'wohnhaus']);
  }, 60_000);
  it('In Europa gibt es ihn nicht', () => {
    const p = neuePartie(3); expect(befiehl(p, { art: 'auftrag', ort: 1 }).ok).toBe(false); expect(kriegsbild(p)).toBeNull();
    p.krieg = { kasse: 1 }; beginneKrieg(p); expect(geladen(p).krieg).toBeUndefined();
  });
  it('Ist schon Krieg, sagt jemand, dass über den Streit nicht mehr geredet wird', () => {
    const p = land(18); beginneKrieg(p); for (const b of [{ art: 'kurs', kurs: 'reden' }, { art: 'mobil', wahl: 'reserve' }, { art: 'ultimatum', wahl: 'ablehnen' }, { art: 'gelesen' }]) expect(befiehl(p, b).ok).toBe(false);
    expect(feldzugHeil(p.krieg!.feldzug!)).toBe(true);
  });
});
