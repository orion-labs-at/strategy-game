import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { freiesFeld, geltende, knapp, kuriosstand, umzug, type Kuriositaet } from '../src/kuriosesicht';
import { alsText, FELDER, feldAuf, gebaeudeVon, haltungen, neuePartie, noetig, pruefeBau, profilVon, spalte, STAEDTE, zeile, type Gebaeude, type Partie } from '../src/logik';
import { stelleHin } from '../src/logik/bauen';
import { zeitleiste } from '../src/lagesicht';
import { album, Kurioses, liesFunde, type Blick } from '../src/oberflaeche/kurioses';
import { neuesSpiel } from '../src/schnittstelle';
import { EREIGNISLISTE, ereigniswerte } from '../src/werte/ereignisse';
import { GEBAEUDE, type GebaeudeTyp } from '../src/werte/gebaeude';
import { GELAENDE, KARTENBREITE } from '../src/werte/karte';
import { GESETZLISTE, gesetzwerte } from '../src/werte/politik';
import { ganzerText, KURIOSITAETEN, KURIOSLISTE, KURIOSREGEL, KURIOSTEXTE, kurioswerte, type Kuriosum } from '../src/werte/kuriositaeten';

const MONAT = 96, STARTWERTE = [1, 2, 3, 4, 5, 6];
const land = (w = 1): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
/** Stellt die Uhr, ohne das Land rechnen zu lassen */
const stelle = (p: Partie, m: number): Partie => { p.takt = m * MONAT; return p; };
const jetzt = (p: Partie, name: Kuriosum): Kuriositaet[] => geltende(p).filter(k => k.name === name);
const feldVon = (p: Partie, name: Kuriosum): number => jetzt(p, name)[0]?.feld ?? -1;
/** Monate, in denen ein Text gilt */
const monate = (p: Partie, name: Kuriosum, nr = 0, bis = 60): number[] => Array.from({ length: bis + 1 }, (_, m) => m).filter(m => jetzt(stelle(p, m), name).some(k => k.nr === nr));
const von = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const haeuser = (p: Partie): Gebaeude[] => gebaeudeVon(p, 0).filter(g => g.typ === 'wohnhaus').sort((a, b) => a.nr - b.nr);
const namen = (p: Partie): string => geltende(p).map(k => k.name + k.nr).join();

/** Wächter an einer Partie ohne Bildschirm, mit denselben Handgriffen wie der Leitstand */
function tisch(p: Partie): Blick & { p: Partie; k: Kurioses; auswahl: number; schwebt: number; bauTyp: unknown; stimmung: boolean; klick(feld: number): string; haus(nr: number): string } {
  const t = {
    p, auswahl: 0, schwebt: -1, bauTyp: null as unknown, stimmung: false,
    spiel: { kuriositaeten: () => geltende(t.p), umzug: () => umzug(t.p), kuriosstand: () => kuriosstand(t.p) },
    einstellungen: { satire: true },
    get karte() { return { stand: t.p.kartenstand }; },
    get lage() { return { zeit: { monat: Math.floor(t.p.takt / MONAT) }, gebaeude: Object.values(t.p.gebaeude) }; },
    k: null as unknown as Kurioses,
    waehle(nr: number) { t.auswahl = nr; t.k.aktualisiere(); },
    klick(feld: number) { t.schwebt = feld; t.k.klicke(feld, t.p.bebaut[feld]); t.waehle(t.p.bebaut[feld]); return t.k.amZeiger()?.text ?? ''; },
    haus(nr: number) { t.klick(t.p.gebaeude[nr].feld); return t.k.imHaus(nr)?.text ?? ''; },
  };
  t.k = new Kurioses(t);
  t.k.aktualisiere();
  return t;
}

let zettel: Record<string, string> = {};
beforeEach(() => { zettel = {}; vi.stubGlobal('localStorage', { getItem: (n: string) => zettel[n] ?? null, setItem: (n: string, w: string) => { zettel[n] = w; } }); });
afterEach(() => { vi.unstubAllGlobals(); });
const ZETTEL = 'eiserne-jahre:kuriositaeten';

describe('Kuriositäten: Texte', () => {
  const alleTexte = KURIOSLISTE.flatMap(n => kurioswerte(n).texte.flatMap(z => [...typeof z.text === 'string' ? [z.text] : Object.values(z.text), ...z.danach ? [z.danach] : []]));

  it('es sind einunddreißig: neun aus der Geschichte, fünf aus Filmen, acht Spuren und neun Fundstücke der Satire', () => {
    expect(KURIOSLISTE).toHaveLength(31);
    expect(KURIOSLISTE.filter(n => KURIOSITAETEN[n].art === 'geschichte')).toHaveLength(9);
    expect(KURIOSLISTE.filter(n => KURIOSITAETEN[n].art === 'film')).toHaveLength(5);
    expect(KURIOSLISTE.filter(n => KURIOSITAETEN[n].art === 'satire').map(n => !!kurioswerte(n).verein)).toEqual([...Array<boolean>(8).fill(true), ...Array<boolean>(9).fill(false)]);
    // Neues steht hinten, sonst rückten Funde im Speicher und Easter Eggs auf der Karte.
    expect(KURIOSLISTE.findIndex(n => KURIOSITAETEN[n].art === 'satire')).toBe(14);
    // Was aus der Geschichte kommt, hat einen wahren Kern. Unter den Filmen gibt es nur einen, der belegt ist.
    expect(KURIOSLISTE.filter(n => KURIOSITAETEN[n].art === 'geschichte' && !KURIOSITAETEN[n].wahr)).toEqual([]);
    expect(KURIOSLISTE.filter(n => KURIOSITAETEN[n].art === 'film' && KURIOSITAETEN[n].wahr)).toEqual(['heide']);
  });

  it('sind kurz, ohne Gedankenstriche, und kein Text steht zweimal da', () => {
    for (const t of alleTexte) expect(t.length, t).toBeLessThanOrEqual(180);
    for (const n of KURIOSLISTE) { const { album: a } = kurioswerte(n); expect(a.length, a).toBeLessThanOrEqual(240); expect(a.split(/[.!?](?= [A-ZÄÖÜ]|$)/).filter(Boolean).length - (a.match(/\d\. [A-Z]/g)?.length ?? 0), a).toBeLessThanOrEqual(2); }
    for (const t of [...alleTexte, ...KURIOSLISTE.flatMap(n => [kurioswerte(n).titel, kurioswerte(n).album]), ...Object.values(KURIOSTEXTE)]) expect(t).not.toMatch(/[–—]/);
    expect(new Set(alleTexte).size).toBe(alleTexte.length);
  });

  it('das README verrät nichts', () => {
    const text = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    for (const n of KURIOSLISTE) expect(text).not.toContain(kurioswerte(n).titel);
    expect(text).not.toMatch(/Easter|Kuriosit/i);
  });
});

describe('Kuriositäten: nie im Weg', () => {
  it('die Frage danach ändert den Spielstand nicht', () => {
    const spiel = neuesSpiel(3);
    for (let i = 0; i < 9 * MONAT; i++) spiel.vergehe(0.25);
    const vorher = spiel.speichern();
    expect(spiel.kuriositaeten().length).toBeGreaterThan(3);
    expect(spiel.speichern()).toBe(vorher);
  });

  it('eine Partie mit Funden endet genau wie eine ohne', () => {
    const lauf = (sucht: boolean): string => {
      const spiel = neuesSpiel(4), t = { spiel, auswahl: 0, schwebt: -1, bauTyp: null, stimmung: false, einstellungen: { satire: true }, karte: spiel.karte(), lage: spiel.lage() }, k = new Kurioses(t);
      for (let i = 0; i < 10 * MONAT; i++) {
        spiel.vergehe(0.25);
        if (!sucht || i % 24) continue;
        Object.assign(t, { karte: spiel.karte(), lage: spiel.lage() });
        k.aktualisiere();
        for (const x of spiel.kuriositaeten()) if (x.feld >= 0 || x.haeuser.length) for (let n = 0; n < 5; n++) { t.schwebt = x.feld; k.klicke(x.feld, x.haeuser[0] ?? 0); }
        k.ausschnitte(); k.aufBlatt('haushalt'); k.aufBlatt('gesetze'); k.schliesse();
      }
      if (sucht) expect(Object.keys(k.funde)).toEqual(expect.arrayContaining(['nichts', 'tuer', 'hymne', 'bahn', 'marsmensch', 'elefant', 'fass', 'quittung', 'fenster']));
      return spiel.speichern();
    };
    expect(lauf(true)).toBe(lauf(false));
  });

  it('nie zwei auf einem Feld, nie auf Haus, Weg oder Vorkommen, höchstens zwei Ausschnitte', () => {
    for (const w of [1, 2, 3]) {
      const p = land(w), fluss = Array.from({ length: FELDER }, (_, f) => f).find(f => p.gelaende[f] === GELAENDE.fluss && p.besitz[f] === 0 && !p.bebaut[f] && freiesFeld(p, spalte(f), zeile(f), [GELAENDE.gebirge], 8) >= 0)!;
      stelleHin(p, 0, 'flusskraftwerk', fluss);
      for (let m = 0; m <= 120; m++) {
        const da = geltende(stelle(p, m)), felder = da.filter(k => k.feld >= 0).map(k => k.feld);
        expect(new Set(felder).size, `Startwert ${w}, Monat ${m}`).toBe(felder.length);
        expect(da.filter(k => k.wo === 'vermischtes').length).toBeLessThanOrEqual(2);
        for (const k of da) if (k.wo === 'karte') expect([p.bebaut[k.feld], p.weg[k.feld], p.rohstoff[k.feld]], `${k.name}, Monat ${m}`).toEqual([0, 0, 0]);
      }
    }
  });

  it('im Testlauf Europa gibt es keine', () => { for (const m of [0, 3, 9, 20, 40]) expect(geltende(stelle(neuePartie(1), m))).toEqual([]); });

  it('beim Bauen und in der Stimmungskarte schweigen alle', () => {
    const t = tisch(land()), feld = feldVon(t.p, 'tuer');
    expect(t.k.istHier(feld)).toBe(true);
    for (const stumm of ['bauTyp', 'stimmung'] as const) {
      Object.assign(t, { [stumm]: stumm === 'bauTyp' ? 'wohnhaus' : true });
      expect(t.k.istHier(feld)).toBe(false);
      expect(t.klick(feld)).toBe('');
      Object.assign(t, { [stumm]: false });
    }
    expect(t.k.funde).toEqual({});
  });
});

describe('Kuriositäten: Funde und Album', () => {
  it('der Browser merkt sich je Text, ob er gefunden ist, und das über Partien hinweg', () => {
    const t = tisch(stelle(land(), 12));
    t.haus(t.p.staaten[0].sitz);
    // Der zweite Text ohne den ersten
    expect(JSON.parse(zettel[ZETTEL])).toEqual({ hymne: 2 });
    const neu = tisch(land(2));
    expect(album(neu.k.funde)!.seiten.map(s => s.texte)).toEqual([[ganzerText(kurioswerte('hymne').texte[1])]]);
    neu.haus(neu.p.staaten[0].sitz);
    expect(neu.k.funde).toEqual({ hymne: 3 });
  });

  it('ein kaputter Zettel führt zu leeren Funden, nicht zu einem Fehler', () => {
    for (const kaputt of ['{', 'null', '7', '"elefant"', '[1,2]', '{"elefant":"ja"}', '{"elefant":-0.5,"gibtsnicht":1,"__proto__":3}']) {
      zettel[ZETTEL] = kaputt;
      const t = tisch(land());
      expect(t.k.funde, kaputt).toEqual({});
      expect(album(t.k.funde)).toBeNull();
    }
    expect(liesFunde({ elefant: 1, hymne: 2, gibtsnicht: 1, fass: 0, nichts: 9 })).toEqual({ elefant: 1, hymne: 2, nichts: 1 });
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('gesperrt'); } });
    const t = tisch(land());
    expect(t.klick(feldVon(t.p, 'tuer'))).toContain('Tür am Ende der Karte');
    expect(t.k.funde).toEqual({ tuer: 1 });
  });

  it('zwei offene Fenster nehmen einander nichts weg, und ein voller Speicher auch nicht', () => {
    const a = tisch(land()), b = tisch(stelle(land(), 7));
    a.klick(feldVon(a.p, 'tuer'));
    b.klick(feldVon(b.p, 'elefant'));
    // Im zweiten Fenster ist es nicht mehr der allererste Fund.
    expect(b.k.amZeiger()!.zusatz).toBe('');
    expect(JSON.parse(zettel[ZETTEL])).toEqual({ tuer: 1, elefant: 1 });
    vi.stubGlobal('localStorage', { getItem: (n: string) => zettel[n] ?? null, setItem: () => { throw new Error('voll'); } });
    b.haus(b.p.staaten[0].sitz);
    expect(b.k.funde).toEqual({ tuer: 1, elefant: 1, hymne: 1 });
    // Sobald wieder Platz ist, kommt das Fehlende mit hinein.
    vi.stubGlobal('localStorage', { getItem: (n: string) => zettel[n] ?? null, setItem: (n: string, w: string) => { zettel[n] = w; } });
    b.k.ausschnitte();
    expect(JSON.parse(zettel[ZETTEL])).toEqual({ tuer: 1, elefant: 1, hymne: 1, marsmensch: 3 });
  });

  it('nur der allererste Fund sagt, wo er landet', () => {
    const t = tisch(land());
    t.klick(feldVon(t.p, 'tuer'));
    expect(t.k.amZeiger()!.zusatz).toBe(KURIOSTEXTE.erster);
    t.haus(t.p.staaten[0].sitz);
    expect(t.k.imHaus(t.p.staaten[0].sitz)!.zusatz).toBe('');
  });

  it('das Neueste steht vorn, und erst am Ende ist Schluss', () => {
    const { seiten, schluss } = album({ tuer: 1, elefant: 1 })!;
    expect(seiten.map(s => [s.name, s.wahr])).toEqual([['elefant', true], ['tuer', false]]);
    expect(schluss).toBe(KURIOSTEXTE.mehr);
    const voll = Object.fromEntries(KURIOSLISTE.map(n => [n, (1 << kurioswerte(n).texte.length) - 1]));
    expect(album(voll)!.schluss).toBe(KURIOSTEXTE.fertig);
    expect(album({ ...voll, hymne: 5 })!.schluss).toBe(KURIOSTEXTE.mehr);
  });

  it('der Text am Zeiger steht, bis die Maus das Feld verlässt', () => {
    const t = tisch(land()), feld = feldVon(t.p, 'tuer');
    t.klick(feld);
    t.k.aktualisiere();
    expect(t.k.amZeiger()).not.toBeNull();
    t.schwebt = feld + 1;
    expect(t.k.amZeiger()).toBeNull();
    t.schwebt = feld;
    expect(t.k.amZeiger()).toBeNull();
    expect(t.klick(feld)).toContain('Tür am Ende der Karte');
  });

  it('das Fenster rechnet nur neu, wenn Monat, Karte oder Gebäude andere sind', () => {
    const t = tisch(land()), frage = vi.spyOn(t.spiel, 'kuriositaeten');
    for (let i = 0; i < 5; i++) t.k.aktualisiere();
    expect(frage).toHaveBeenCalledTimes(0);
    stelle(t.p, 1);
    t.k.aktualisiere(); t.k.aktualisiere();
    expect(frage).toHaveBeenCalledTimes(1);
  });
});

describe('Kuriositäten auf der Karte', () => {
  it('1: Das leere Schild antwortet dreimal, erst der dritte Klick zählt. Wird gebaut, rückt es weiter.', () => {
    const t = tisch(land()), feld = feldVon(t.p, 'nichts');
    expect(feld).toBe(feldAuf(23, 23));
    expect([t.klick(feld), t.k.funde]).toEqual(['Hier ist nichts.', {}]);
    expect([t.klick(feld), t.k.funde]).toEqual(['Wirklich nichts.', {}]);
    expect([t.klick(feld), t.k.funde]).toEqual(['Bitte weitergehen.', { nichts: 1 }]);
    expect(t.klick(feld)).toBe('Bitte weitergehen.');
    stelleHin(t.p, 0, 'wohnhaus', feld);
    const neu = feldVon(t.p, 'nichts');
    expect(neu).not.toBe(feld);
    expect(neu).toBeGreaterThanOrEqual(0);
    for (const w of STARTWERTE) expect(feldVon(land(w), 'nichts'), `Startwert ${w}`).toBe(feldAuf(23, 23));
  });

  it('2: Die Tür steht außerhalb des Landes, und dort baut niemand', () => {
    for (const w of STARTWERTE) {
      const p = land(w), f = feldVon(p, 'tuer');
      expect(f).toBe(feldAuf(0, 30));
      expect(p.bezirk[f]).toBe(-1);
      for (const typ of Object.keys(GEBAEUDE) as GebaeudeTyp[]) expect(pruefeBau(p, 0, typ, f).grund, typ).toBeTruthy();
    }
  });

  it('4: Nur in Nürnberg fährt die Eisenbahn, und nur in Monat 2 bis 4', () => {
    const p = land(), n = p.bebaut[STAEDTE.find(s => s.name === 'Nürnberg')!.feld];
    expect(monate(p, 'bahn')).toEqual([2, 3, 4]);
    expect(jetzt(stelle(p, 3), 'bahn')).toMatchObject([{ haeuser: [n], feld: p.gebaeude[n].feld }]);
    const t = tisch(p);
    expect(t.haus(n)).toContain('so groß wie ein Schuhkarton');
    expect(t.k.bilder.find(b => b.name === 'bahn')).toMatchObject({ haus: n, feld: p.gebaeude[n].feld });
    // Sie fährt ja noch, also antwortet sie auch beim nächsten Mal.
    t.haus(t.p.staaten[0].sitz);
    expect(t.haus(n)).toContain('Sie ist pünktlich.');
  });

  it('6: Der Elefant steht in Monat 6 bis 9 auf einem freien Feld und zieht um, wenn gebaut wird', () => {
    for (const w of STARTWERTE) {
      const p = land(w);
      expect(monate(p, 'elefant'), `Startwert ${w}`).toEqual([6, 7, 8, 9]);
      const f = feldVon(stelle(p, 7), 'elefant');
      expect([GELAENDE.gras, GELAENDE.wald]).toContain(p.gelaende[f]);
      expect(Math.hypot(spalte(f) - 17, zeile(f) - 28)).toBeLessThanOrEqual(5);
      stelleHin(p, 0, 'wohnhaus', f);
      expect(feldVon(p, 'elefant')).toBeGreaterThanOrEqual(0);
      expect(feldVon(p, 'elefant')).not.toBe(f);
    }
    const t = tisch(stelle(land(), 6)), f = feldVon(t.p, 'elefant');
    expect(t.klick(f)).toContain('Nicht am Bahnhof.');
    expect(t.klick(f)).toContain('Nicht am Bahnhof.');
  });

  it('7: Siebzehn Schläge, dann läuft es. Danach genügt einer.', () => {
    for (const w of STARTWERTE) expect(monate(land(w), 'fass'), `Startwert ${w}`).toEqual([8, 9, 20, 21, 32, 33, 44, 45, 56, 57]);
    const t = tisch(stelle(land(), 8)), feld = feldVon(t.p, 'fass'), schlaege = (n: number): string[] => Array.from({ length: n }, () => t.klick(feld));
    const bis = schlaege(5);
    expect(bis).toEqual(['Noch nicht.', '2', '3', '4', '5']);
    expect(t.k.bilder.find(b => b.name === 'fass')).toMatchObject({ klicks: 5, fertig: false });
    // Andere Partie: Die Zählung beginnt neu.
    t.k.vergiss();
    expect(t.k.bilder.find(b => b.name === 'fass')!.klicks).toBe(0);
    const alle = schlaege(17);
    expect([alle[0], alle[1], alle[8], alle[9], alle[14], alle[15], alle[16]]).toEqual(['Noch nicht.', '2', 'Das Fass wehrt sich.', '10', '15', 'Jemand fragt nach einem Fachmann.', 'Es läuft. Das Volk hat mitgezählt.']);
    expect(t.k.funde).toEqual({ fass: 1 });
    // Jetzt darf es auf der Karte laufen, in der nächsten Partie erst nach dem ersten Schlag.
    expect(t.k.bilder.find(b => b.name === 'fass')!.fertig).toBe(true);
    t.k.vergiss();
    expect(t.k.bilder.find(b => b.name === 'fass')!.fertig).toBe(false);
    expect(t.klick(feld)).toBe('Ein Schlag. Inzwischen hat jemand geübt.');
    expect(tisch(stelle(land(), 20)).klick(feld)).toBe('Ein Schlag. Inzwischen hat jemand geübt.');
  });

  it('10: Gedreht wird im Spätsommer 1951, die Premiere steht danach im Blatt', () => {
    for (const w of STARTWERTE) { const p = land(w); expect(monate(p, 'heide')).toEqual([19, 20, 21]); const f = feldVon(stelle(p, 20), 'heide'); expect(Math.hypot(spalte(f) - 28, zeile(f) - 16), `Startwert ${w}`).toBeLessThanOrEqual(5); }
    expect(monate(land(), 'heide', 1)).toEqual(von(22, 27));
  });

  it('13: Das Schiff liegt erst auf dem Berg, wenn ein Flusskraftwerk läuft', () => {
    const p = land(), felder = Array.from({ length: FELDER }, (_, f) => f).filter(f => p.gelaende[f] === GELAENDE.fluss && p.besitz[f] === 0 && !p.bebaut[f]);
    const nah = felder.find(f => freiesFeld(p, spalte(f), zeile(f), [GELAENDE.gebirge], 8) >= 0)!, fern = felder.find(f => freiesFeld(p, spalte(f), zeile(f), [GELAENDE.gebirge], 8) < 0)!;
    expect(feldVon(p, 'schiff')).toBe(-1);
    const g = stelleHin(p, 0, 'flusskraftwerk', nah);
    g.bau = { zeit: 0, geliefert: 0, gesamt: 9 } as Gebaeude['bau'];
    expect(feldVon(p, 'schiff')).toBe(-1);
    g.bau = null;
    expect(p.gelaende[feldVon(p, 'schiff')]).toBe(GELAENDE.gebirge);
    // Es zählt das älteste. Ein zweites ändert nichts.
    const vorher = feldVon(p, 'schiff'), zwei = stelleHin(p, 0, 'flusskraftwerk', fern);
    expect(feldVon(p, 'schiff')).toBe(vorher);
    p.bebaut[nah] = 0; delete p.gebaeude[g.nr];
    expect(feldVon(p, 'schiff')).toBe(-1);
    p.bebaut[fern] = 0; delete p.gebaeude[zwei.nr];
    expect(jetzt(p, 'schiff')).toEqual([]);
  });

  it('Fass, Elefant, Schild und Drehort sind von vorn zu sehen', () => {
    for (const w of STARTWERTE) for (const [m, name] of [[8, 'fass'], [7, 'elefant'], [0, 'nichts'], [20, 'heide']] as const) {
      const p = stelle(land(w), m), f = feldVon(p, name), wo = `${name}, Startwert ${w}`;
      expect([p.bebaut[f + KARTENBREITE], p.bebaut[f + KARTENBREITE + 1]], wo).toEqual([0, 0]);
      for (const n of [1, 2, 3]) for (const d of [0, 1]) expect(p.gelaende[f + n * KARTENBREITE + d], wo).not.toBe(GELAENDE.gebirge);
    }
    // Ist alles verstellt, steht es trotzdem irgendwo.
    const p = land();
    for (let f = 0; f < FELDER; f++) if (!p.bebaut[f] && zeile(f) % 2) p.bebaut[f] = 1;
    expect(feldVon(p, 'nichts')).toBeGreaterThanOrEqual(0);
  });

  it('das nächste freie Feld nimmt bei Gleichstand die kleinere Nummer', () => {
    const p = land(), mitte = feldAuf(23, 23), rund = [mitte - 60, mitte - 1, mitte + 1, mitte + 60];
    for (const f of [mitte, ...rund]) { p.bebaut[f] = p.weg[f] = p.rohstoff[f] = 0; p.gelaende[f] = GELAENDE.wald; }
    expect(freiesFeld(p, 23, 23, [GELAENDE.wald], 1)).toBe(mitte);
    p.bebaut[mitte] = 1;
    expect(freiesFeld(p, 23, 23, [GELAENDE.wald], 1)).toBe(mitte - 60);
    p.weg[mitte - 60] = 1; p.rohstoff[mitte - 1] = 1;
    expect(freiesFeld(p, 23, 23, [GELAENDE.wald], 1)).toBe(mitte + 1);
    expect(freiesFeld(p, 23, 23, [GELAENDE.wald], 1, new Set([mitte + 1, mitte + 60]))).toBe(-1);
  });
});

describe('Kuriositäten in Häusern', () => {
  it('3: Die Hymne wechselt mit der Zeit, und jede Zeile kommt einmal', () => {
    const p = land(), { sitz } = p.staaten[0];
    expect([monate(p, 'hymne', 0), monate(p, 'hymne', 1), monate(p, 'hymne', 2)]).toEqual([von(0, 11), von(12, 27), von(28, 39)]);
    const t = tisch(stelle(p, 11));
    for (const [m, anfang] of [[11, 'Eine Hymne gibt es noch nicht.'], [12, 'Es gibt einen Vorschlag'], [28, 'Es gibt jetzt eine Hymne.']] as const) {
      stelle(p, m);
      expect(t.haus(sitz), `Monat ${m}`).toContain(anfang);
      // Noch ein Klick auf dieselbe offene Karte nimmt die Zeile nicht weg, zumachen schon.
      expect(t.haus(sitz)).toContain(anfang);
      t.auswahl = 0; t.k.aktualisiere();
      expect(t.haus(sitz)).toBe('');
      t.auswahl = 0; t.k.aktualisiere();
    }
    stelle(p, 40);
    expect(t.haus(sitz)).toBe('');
    expect(t.k.funde).toEqual({ hymne: 7 });
  });

  it('9: Erst beim sechsten Blick notiert der Herr am Fenster, und jedes Haus zählt für sich', () => {
    const t = tisch(land()), [a, b] = haeuser(t.p).map(g => g.nr);
    for (let i = 0; i < 5; i++) expect([t.haus(a), t.haus(b)]).toEqual(['', '']);
    expect(t.haus(b)).toContain('Bisher sechsmal.');
    expect(t.k.funde).toEqual({ fenster: 1 });
    expect(t.haus(a)).toBe('');
  });

  it('9: In einem hungernden Haus erscheint nichts, und der Blick zählt nicht', () => {
    const t = tisch(land()), [a] = haeuser(t.p).map(g => g.nr), [s] = t.p.staaten;
    s.hunger = 1;
    for (let i = 0; i < 8; i++) expect(t.haus(a)).toBe('');
    s.hunger = 0;
    for (let i = 0; i < 5; i++) expect(t.haus(a)).toBe('');
    expect(t.haus(a)).toContain('Gipsbein');
  });

  it('14: Die Großmutter kommt ab Monat 36 mit zehn besseren Häusern, und immer nur in einem', () => {
    const p = stelle(land(), 36), alle = haeuser(p), besser = KURIOSREGEL.bessereHaeuser;
    expect(alle.length).toBeGreaterThan(besser + 1);
    alle.forEach((g, i) => { g.stufe = i > 0 && i < besser ? 2 : 1; });
    expect(jetzt(p, 'grossmutter')).toEqual([]);
    alle[besser].stufe = 3;
    expect(jetzt(p, 'grossmutter')).toMatchObject([{ haeuser: [alle[0].nr] }]);
    expect(jetzt(stelle(p, 35), 'grossmutter')).toEqual([]);
    const t = tisch(stelle(p, 36));
    expect(t.haus(alle[0].nr)).toContain('immer noch Januar 1950');
    // Wo gehungert wird, scherzt niemand.
    p.staaten[0].hunger = 1;
    expect(jetzt(p, 'grossmutter')).toEqual([]);
  });
});

describe('Kuriositäten im Büro', () => {
  it('5: Der Marsmensch steht im Blatt, die echte Zeitung und die Chronik bleiben, wie sie sind', () => {
    const p = land();
    expect([monate(p, 'marsmensch', 0), monate(p, 'marsmensch', 1)]).toEqual([von(3, 8), von(4, 8)]);
    const t = tisch(stelle(p, 4)), zeitung = JSON.stringify(p.staaten[0].politik.zeitung), vorher = alsText(p), chronik = JSON.stringify(zeitleiste(p));
    expect(t.k.ausschnitte().map(a => a.text)).toEqual(['Marsmensch in Wiesbaden gelandet. Das Finanzamt hat ihm schon geschrieben.', 'Berichtigung: Der Marsmensch war ein Aprilscherz. Der Steuerbescheid bleibt gültig.']);
    expect(t.k.funde).toEqual({ marsmensch: 3 });
    expect([JSON.stringify(p.staaten[0].politik.zeitung), alsText(p), JSON.stringify(zeitleiste(p))]).toEqual([zeitung, vorher, chronik]);
    // Der Zusatz steht nur einmal und verschwindet beim Umblättern, die Ausschnitte hängen weiter.
    expect(t.k.ausschnitte().map(a => a.zusatz)).toEqual(['', KURIOSTEXTE.erster]);
    t.k.schliesse();
    expect(t.k.ausschnitte().map(a => a.zusatz)).toEqual(['', '']);
  });

  it('Neben einer ernsten Schlagzeile und in der Not verschwinden die Ausschnitte wie jede Anzeige, danach hängen sie wieder', () => {
    const p = stelle(land(), 4), [s] = p.staaten, da = (): string[] => geltende(p).filter(k => k.wo === 'vermischtes').map(k => k.name + k.nr), ernst = EREIGNISLISTE.find(e => ereigniswerte(e).ernst && ereigniswerte(e).umfang === 'land')!;
    expect(da()).toEqual(['marsmensch0', 'marsmensch1']);
    const karte = geltende(p).filter(k => k.wo === 'karte').length;
    s.hunger = 0.2; expect(da()).toEqual([]); s.hunger = 0; expect(da()).toHaveLength(2);
    s.ereignis = { art: ernst, bis: 9, bezirk: 1, ort: 'Essen', weil: [] }; expect(da()).toEqual([]);
    // Was auf der Karte steht, bleibt. Es liegt neben keiner Schlagzeile.
    expect(geltende(p).filter(k => k.wo === 'karte')).toHaveLength(karte);
    s.ereignis = null; expect(da()).toHaveLength(2);
  });

  it('8: Die Quittung liegt nur im Oktober im Kassenbuch und ändert keine Zahl', () => {
    const p = land();
    expect(monate(p, 'quittung')).toEqual([9, 21, 33, 45, 57]);
    const t = tisch(stelle(p, 9)), vorher = alsText(p);
    expect(t.k.aufBlatt('haushalt')!.text).toContain('Quittung von 1906');
    // Sie bleibt, solange das Blatt offen ist, auch wenn der Monat wechselt. Danach steht sie nur noch im Album.
    stelle(p, 10);
    expect(t.k.aufBlatt('haushalt')).not.toBeNull();
    t.k.schliesse();
    stelle(p, 9);
    expect(t.k.aufBlatt('haushalt')).toBeNull();
    expect(alsText(p)).toBe(vorher);
  });

  it('11: Die Wandbilder stehen zweimal im Blatt, dazwischen ist es still', () => {
    const p = land();
    expect([monate(p, 'wandbilder', 0), monate(p, 'wandbilder', 1)]).toEqual([von(20, 25), von(33, 38)]);
    for (const m of von(22, 25)) expect(geltende(stelle(p, m)).filter(k => k.wo === 'vermischtes').map(k => k.name)).toEqual(['heide', 'wandbilder']);
  });

  it('12: Die eigene Stimme zählt nur, wenn es genau reicht oder eine mehr ist', () => {
    expect([-1, 0, 1, 2].map(n => knapp(51 + n, 51))).toEqual([false, true, true, false]);
    // Mit echtem Antrag: Sitze wandern zwischen einer Partei dafür und einer dagegen, bis der Abstand stimmt.
    const p = land(), [s] = p.staaten, faelle = GESETZLISTE.flatMap(gesetz => gesetzwerte(gesetz).stufen.map((_, n) => n).filter(n => n !== s.politik.gesetze[gesetz]).map(stufe => ({ gesetz, stufe, h: haltungen(p, s, gesetz, stufe) })));
    const { gesetz, stufe, h } = faelle.find(f => noetig(f.gesetz) === 51 && f.h.some(x => x.ja && x.ja === x.sitze) && f.h.some(x => !x.ja))!;
    const dafuer = h.find(x => x.ja && x.ja === x.sitze)!.partei, dagegen = h.find(x => !x.ja)!.partei, abstand = () => haltungen(p, s, gesetz, stufe).reduce((n, x) => n + x.ja, 0) - 51;
    const ruecke = (ziel: number): void => { const um = ziel - abstand(); s.politik.sitze[dafuer] += um; s.politik.sitze[dagegen] -= um; expect(abstand()).toBe(ziel); };
    ruecke(0);
    // Ein Entwurf ohne Antrag löst nichts aus.
    expect(jetzt(p, 'stimme')).toEqual([]);
    s.politik.antrag = { gesetz, stufe, am: 3, zusagen: [], rede: false } as unknown as typeof s.politik.antrag;
    for (const [n, da] of [[-1, 0], [0, 1], [1, 1], [2, 0]] as const) { ruecke(n); expect(jetzt(p, 'stimme'), `Abstand ${n}`).toHaveLength(da); }
    ruecke(1);
    const t = tisch(p);
    expect(t.k.aufBlatt('gesetze')!.text).toBe('Es reicht, aber nur knapp. Eine der Stimmen ist deine eigene.');
    // Stimmt es nicht mehr, sagt der Zettel es auch nicht mehr.
    ruecke(2);
    expect(t.k.aufBlatt('gesetze')).toBeNull();
  });
});

describe('Kuriositäten: Reihenfolge und Ruhe', () => {
  it('gleiche Partie, gleiche Fundorte', () => {
    for (const m of [0, 8, 20, 36]) expect(namen(stelle(land(5), m))).toBe(namen(stelle(land(5), m)));
    expect(geltende(stelle(land(5), 8))).toEqual(geltende(stelle(land(5), 8)));
  });

  it('elf Easter Eggs und vier Fundstücke sind in den ersten 30 Monaten sicher zu finden, die übrigen hängen am Spiel', () => {
    const p = land(), da = new Set(von(0, 29).flatMap(m => geltende(stelle(p, m)).map(k => k.name))), satire = [...da].filter(n => kurioswerte(n).art === 'satire');
    expect(da.size - satire.length).toBe(11);
    expect(satire.sort()).toEqual(['litfass', 'sockel', 'spaten', 'waldzwerg']);
    for (const spaeter of ['stimme', 'schiff', 'grossmutter'] as const) expect(da.has(spaeter)).toBe(false);
  });
});
