import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kriegsbild, kriegsfrage, mitErstemSchuss } from '../src/feldzugsicht';
import { klangZumFunk, musikImKrieg } from '../src/klang/lage';
import { ausText, darfScherzen, fuehreAus, monat, schritt, schritteProMonat, type Partie } from '../src/logik';
import { neuesSpiel } from '../src/schnittstelle';
import { FELDZUGSTAND } from '../src/werte/feldzug';
import { SCHERZ } from '../src/werte/scherz';
import { eintrag, freierEigener, hebeAuf, neuesterPlatz, platzzustand, rettung, selbsttaetig, speichere, type Ablage } from '../src/oberflaeche/speicher';

const stand = readFileSync('src/oberflaeche/feldzug/feldzugstand.json', 'utf8'), NEU = 'Bitte neu erzeugen: node werkzeug/feldzugstand.mjs';
const lade = (text: string): Partie => { const e = ausText(text); if (!e.ok) throw new Error(`${e.grund} ${NEU}`); return e.partie; };
const imKrieg = (startwert: number): Partie => lade(mitErstemSchuss(stand, startwert)!);
const ablage = (): Ablage => { const m = new Map<string, string>(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };
const spiel = (text: string) => { const s = neuesSpiel(1); expect(s.laden(text)).toEqual({ ok: true }); return s; };

describe('Der mitgelieferte Stand hinter „Feldzug 1954“', () => {
  it('passt zu dieser Fassung des Spiels und ist eine gesunde Partie im September 1954, noch ohne Krieg', () => {
    const p = lade(stand), [s] = p.staaten;
    expect([p.startwert, monat(p), p.umfang, p.krieg, p.ende, p.frei], NEU).toEqual([FELDZUGSTAND.startwert, FELDZUGSTAND.monat, 'land', undefined, null, false]);
    expect(s.politik.zustimmung).toBeGreaterThan(55); expect(s.geld).toBeGreaterThan(200); expect(s.hunger).toBe(0); expect(s.ereignis).toBeNull();
    expect(Object.values(s.kabinett!.stuehle).map(x => x!.wer).sort()).toEqual(Object.values(FELDZUGSTAND.kabinett).sort());
    expect(spiel(stand).lage().zeit.datum).toBe('September 1954'); expect(stand.length).toBeLessThan(260_000);
  });
  it('mischt jeden Krieg neu, und derselbe Startwert gibt denselben', () => {
    const [a, b, c] = [20001, 20001, 20002].map(imKrieg); expect(a).toEqual(b); expect(c.krieg).not.toEqual(a.krieg);
    const { krieg: _, ...rest } = a; expect(rest).toEqual(lade(stand));
    expect(kriegsfrage(a)?.id ?? (schritt(a), kriegsfrage(a)!.id)).toBe('kriegsrat');
    expect(a.krieg!.feldzug!.verbaende.map(v => v.seite).sort()).toEqual([...Array(12).fill(0), ...Array(12).fill(1)]);
    expect(mitErstemSchuss('kein Stand', 1)).toBeNull();
  });
  it('schreibt nur auf seinen eigenen Platz und lässt die Partie des Spielers in Ruhe', () => {
    const a = ablage(), meine = neuesSpiel(5), krieg = spiel(mitErstemSchuss(stand, 20003)!), w = krieg.lage().startwert;
    speichere(selbsttaetig('auto', 5), meine, a); speichere(selbsttaetig('wahl', 5), meine, a); const vorher = [a.getItem('eiserne-jahre:stand:auto'), a.getItem('eiserne-jahre:stand:wahl')];
    expect([selbsttaetig('auto', w), selbsttaetig('wahl', w)]).toEqual(['feldzug', 'feldzug']);
    speichere(selbsttaetig('auto', w), krieg, a); hebeAuf(a);
    expect([a.getItem('eiserne-jahre:stand:auto'), a.getItem('eiserne-jahre:stand:wahl')]).toEqual(vorher); expect(eintrag('1', a)!.startwert).toBe(5); expect(freierEigener(a)).toBeNull();
    expect(platzzustand('feldzug', a)).toBe('gut'); expect(neuesterPlatz(a)).not.toBe('feldzug'); expect(rettung(w, 99, a)!.platz).toBe('feldzug'); expect(rettung(5, 99, a)!.platz).not.toBe('feldzug');
  });
});

describe('Im Krieg', () => {
  it('scherzt niemand, und einen Monat nach dem Vertrag auch noch nicht', () => {
    const ohne = lade(stand); expect(darfScherzen(ohne, ohne.staaten[0])).toBe(true);
    const p = imKrieg(20004), [s] = p.staaten, m = schritteProMonat(p); expect(darfScherzen(p, s)).toBe(false);
    for (let i = 0; i < 24 * m && !p.krieg!.ende; i++) { const q = kriegsfrage(p); if (q) fuehreAus(p, 0, { art: 'krieg', befehl: q.wahl[q.rat ?? 0].befehl }); if (!p.krieg!.ende) schritt(p); }
    const e = p.krieg!.ende!; expect(e).toBeTruthy(); expect(kriegsbild(p)!.zustand).toBe(2); expect(darfScherzen(p, s)).toBe(false);
    while (p.takt < (e.monat + SCHERZ.nachKrieg) * m) schritt(p); expect(darfScherzen(p, s)).toBe(false); const lacht = lade(JSON.stringify(p)); lacht.takt += m; lacht.staaten[0].ereignis = lacht.staaten[0].naht = null; lacht.staaten[0].politik.druck.zaehler = {}; lacht.staaten[0].hunger = lacht.staaten[0].kaelte = 0;
    expect(darfScherzen(lacht, lacht.staaten[0]), 'neben der ungelesenen Bilanz').toBe(false); lacht.krieg!.ende!.gelesen = true; expect(darfScherzen(lacht, lacht.staaten[0])).toBe(true);
  }, 60_000);
  it('klingt es nach Sorge, bei Gefahr für den Hauptort nach Krise und in der Stadt nach Gefecht', () => {
    const k = { wille: 60, hauptBedroht: false, stadtkampf: false };
    expect([musikImKrieg(k), musikImKrieg({ ...k, stadtkampf: true }), musikImKrieg({ ...k, stadtkampf: true, hauptBedroht: true }), musikImKrieg({ ...k, wille: 24 })]).toEqual(['sorge', 'gefecht', 'krise', 'krise']);
    const alarm = { wie: 'schlecht', alarm: true } as const, gut = { wie: 'gut' } as const;
    expect([klangZumFunk([], true), klangZumFunk([gut, alarm], true), klangZumFunk([gut, alarm], false), klangZumFunk([gut], true), klangZumFunk([{ wie: 'info' }], true)]).toEqual([null, 'sirene', 'eilmeldung', 'fertig', 'funk']);
  });
});
