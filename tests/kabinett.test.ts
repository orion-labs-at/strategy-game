import { describe, expect, it } from 'vitest';
import { alsText, ausText, bewerber, entlassungsfolgen, fuehreAus, kabinettVon, ministerVon, neuanfang, neuePartie, profilVon, schritt, schritteProMonat, type Aktion, type Partie, type Staat } from '../src/logik';
import { verliere } from '../src/logik/wahl';
import { neuesSpiel } from '../src/schnittstelle';
import { EREIGNISLISTE, ereigniswerte } from '../src/werte/ereignisse';
import { FIGUREN } from '../src/werte/figuren';
import { AKTENAMT, aktenamt, AMTLISTE, AUFGABEN, KRAFT, MINISTER, MINISTERLISTE, ministerwerte, RICHTLINIEN, STREIKHALTUNG, VORSCHLAG, WERTNAMEN, type Amt, type MinisterNr } from '../src/werte/kabinett';
import { NACHNAMEN } from '../src/werte/buerger';
import { ideeZu } from '../src/werte/schnapsideen';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const monate = (p: Partie, n: number): void => { for (let i = 0; i < n * schritteProMonat(p) && !p.ende; i++) schritt(p); };
const mach = (p: Partie, a: Aktion): void => { const e = fuehreAus(p, 0, a); if (!e.ok) throw new Error(`${a.art}: ${e.grund}`); };
const grund = (p: Partie, a: Aktion): string => { const e = fuehreAus(p, 0, a); return e.ok ? 'geht' : e.grund; };
const mit = (wer: Partial<Record<Amt, MinisterNr>> = VORSCHLAG, p = land()): Partie => { for (const amt of AMTLISTE) if (wer[amt]) mach(p, { art: 'ernenne', amt, wer: wer[amt] }); return p; };
const kopie = (p: Partie): Partie => JSON.parse(alsText(p));

describe('Personen und Akten in Zahlen', () => {
  it('neun Bewerber, drei je Amt, jeder mit Können, Ehrgeiz, zwei Werten und eigenem Namen', () => {
    for (const amt of AMTLISTE) expect(MINISTERLISTE.filter(w => MINISTER[w].amt === amt)).toHaveLength(3);
    for (const wer of MINISTERLISTE) {
      const w = ministerwerte(wer);
      for (const n of [w.koennen, w.ehrgeiz]) { expect(n, wer).toBeGreaterThan(0); expect(n, wer).toBeLessThan(6); }
      expect(new Set(w.werte).size, wer).toBe(2);
      expect(w.ganz.endsWith(w.kurz), wer).toBe(true);
      expect(STREIKHALTUNG[wer][0][0], wer).not.toBe(STREIKHALTUNG[wer][1][0]);
    }
    const namen = MINISTERLISTE.map(w => MINISTER[w].kurz as string);
    expect(new Set(namen).size).toBe(9);
    // Niemand heißt wie ein Briefschreiber oder eine Figur, sonst glaubt man, ihn schon zu kennen.
    expect(JSON.stringify([NACHNAMEN, FIGUREN])).not.toMatch(new RegExp(namen.join('|')));
  });

  it('Texte sind kurz, ohne Gedankenstriche und ohne offene Klammern', () => {
    const texte = [...MINISTERLISTE.flatMap(w => { const x = ministerwerte(w); return [x.bedingungText, x.geheimnis.titel, x.geheimnis.text, x.einhandeln, STREIKHALTUNG[w][0][1], STREIKHALTUNG[w][1][1]]; }), ...Object.values(AUFGABEN).flatMap(a => [a.titel, a.text]), ...Object.values(RICHTLINIEN).flatMap(r => [r.name, r.text]), ...Object.values(WERTNAMEN)];
    for (const t of texte) { expect(t).not.toMatch(/[–—]/); expect(t.length, t).toBeLessThan(140); }
  });

  it('jede Akte aus Westdeutschland gehört zu einem Amt und hat zu jeder Antwort eine Haltung, nur Schnapsideen löffelst du selbst aus', () => {
    for (const art of EREIGNISLISTE.filter(a => ereigniswerte(a).umfang === 'land')) {
      const w = ereigniswerte(art), a = aktenamt(art);
      expect(a === null, art).toBe(ideeZu(art) !== null);
      if (!a) continue;
      expect(!!AKTENAMT[art], art).toBe(!w.verein);
      if (w.verein) expect(a.haltung.every(h => h === null), art).toBe(true); else expect(a.haltung, art).toHaveLength(w.wahlen.length);
      if (w.ernst) expect(a.klasse, art).toBe('A');
    }
    expect(Object.keys(AKTENAMT).every(a => ereigniswerte(a as keyof typeof AKTENAMT).umfang === 'land')).toBe(true);
  });
});

describe('Einstellen und entlassen', () => {
  it('ohne Befehl gibt es kein Kabinett, und Lesen legt keines an', () => {
    const p = land(), vorher = alsText(p), spiel = neuesSpiel(7);
    expect(p.staaten[0].kabinett).toBeUndefined();
    expect(kabinettVon(p.staaten[0])).toMatchObject({ mitreden: 'viel', stuehle: {} });
    expect(alsText(p)).toBe(vorher);
    const stand = spiel.speichern();
    expect(spiel.kabinett()!.stuehle.map(x => x.person)).toEqual([null, null, null]);
    expect(spiel.speichern()).toBe(stand);
  });

  it('setzt jemanden auf den Stuhl seines Amts und lehnt alles andere mit einem Satz ab', () => {
    const p = land(), [s] = p.staaten;
    expect(grund(p, { art: 'ernenne', amt: 'finanzen', wer: 'brosig' })).toBe('Brosig bewirbt sich um ein anderes Amt.');
    expect(grund(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'niemand' as MinisterNr })).toBe('Diese Person gibt es nicht.');
    expect(s.kabinett).toBeUndefined();
    mach(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'brosig' });
    expect(ministerVon(s, 'wirtschaft')).toMatchObject({ wer: 'brosig', seit: 0, treue: 70, abgabe: 'machDu', kraft: KRAFT.ersterTag });
    expect(kabinettVon(s).mitreden).toBe('normal');
    expect(grund(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'vahrenkamp' })).toBe('Auf diesem Stuhl sitzt schon jemand.');
    expect(p.chronik.at(-1)!.text).toBe('Leopold Brosig übernimmt im Kabinett Wirtschaft und Aufbau.');
  });

  it('ein Amt, das es nicht gibt, wird abgelehnt und ändert nichts, auch wenn es wie ein geerbtes Feld heißt', () => {
    const p = land();
    mach(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'brosig' });
    const vorher = alsText(p);
    for (const amt of ['__proto__', 'constructor', 'toString'] as unknown as Amt[]) for (const a of [{ art: 'abgabe', amt, wie: 'ichSelbst' }, { art: 'auftrag', amt, was: 'brot' }, { art: 'entlasse', amt }, { art: 'richtlinie', amt, was: 'kleinbau', an: true }, { art: 'ministerfrage', amt, ja: true }] as Aktion[]) expect(fuehreAus(p, 0, a).ok, `${amt} ${a.art}`).toBe(false);
    expect(alsText(p)).toBe(vorher);
    expect('abgabe' in {}).toBe(false);
  });

  it('Entlassen kostet genau, was vorher dasteht, und wer geht, kommt vor der nächsten Wahl nicht wieder', () => {
    for (const [wer, seit, punkte] of [['brosig', 0, -2], ['brosig', 6, -1], ['vahrenkamp', 6, -2], ['vahrenkamp', 0, -3]] as const) {
      const p = mit({ wirtschaft: wer }), [s] = p.staaten;
      p.takt = seit * schritteProMonat(p);
      const f = entlassungsfolgen(p, s, 'wirtschaft')!, vorher = s.politik.zustimmung;
      expect(f.stimmung + f.gegenseite, `${wer} ${seit}`).toBe(punkte);
      mach(p, { art: 'entlasse', amt: 'wirtschaft' });
      expect(s.politik.zustimmung - vorher, `${wer} ${seit}`).toBeCloseTo(punkte, 5);
      expect(ministerVon(s, 'wirtschaft')).toBeNull();
      expect(s.politik.zeitung.at(-1)!.art).toBe('ministerEntlassen');
      expect(grund(p, { art: 'entlasse', amt: 'wirtschaft' })).toBe('Der Stuhl ist schon leer.');
      expect(grund(p, { art: 'ernenne', amt: 'wirtschaft', wer })).toBe(`${MINISTER[wer].kurz} kommt nicht zurück.`);
      expect(bewerber(s, 'wirtschaft')).toHaveLength(2);
      s.politik.letzteWahl = { monat: seit + 1, anteil: 55, bezirke: [], gewonnen: true, rechnung: { grundwert: 55, gruende: [], unterwegs: 0, tag: 0 }, lehre: null };
      expect(bewerber(s, 'wirtschaft')).toHaveLength(3);
    }
  });

  it('nach einer Niederlage sind alle Stühle leer, und jeder darf sich wieder bewerben', () => {
    const p = mit(), [s] = p.staaten;
    mach(p, { art: 'entlasse', amt: 'inneres' });
    verliere(p, s, 'abgewaehlt', 'Abgewählt.');
    expect(neuanfang(p).ok).toBe(true);
    expect(AMTLISTE.map(a => ministerVon(s, a))).toEqual([null, null, null]);
    expect(bewerber(s, 'inneres')).toHaveLength(3);
  });

  it('im Testlauf Europa gibt es kein Kabinett, und jeder Befehl dazu sagt es', () => {
    const p = neuePartie(7), vorher = alsText(p);
    const befehle: Aktion[] = [{ art: 'ernenne', amt: 'finanzen', wer: 'oelkers' }, { art: 'entlasse', amt: 'finanzen' }, { art: 'abgabe', amt: 'finanzen', wie: 'machDu' }, { art: 'richtlinie', amt: 'finanzen', was: 'ruecklage', an: true }, { art: 'auftrag', amt: 'finanzen', was: 'kasse' }, { art: 'ministerfrage', amt: 'finanzen', ja: true }, { art: 'akte', an: 'dir' }, { art: 'stadtfrage', stil: 'alt' }, { art: 'stadtvorbehalt', stadt: 'Köln', an: true }, { art: 'mitreden', wie: 'viel' }];
    for (const a of befehle) expect(grund(p, a), a.art).toBe('Ein Kabinett gibt es nur, wenn du Westdeutschland allein regierst.');
    expect(alsText(p)).toBe(vorher);
    expect(neuesSpiel(7, undefined, 'europa').kabinett()).toBeNull();
  });
});

describe('Speichern und Laden', () => {
  it('ein Stand mit Kabinett lädt unverändert, auch einer ohne', () => {
    for (const p of [land(), mit()]) {
      monate(p, 2);
      const e = ausText(alsText(p));
      expect(e.ok && alsText(e.partie)).toBe(alsText(p));
    }
  });

  it('kaputte Werte fallen auf', () => {
    const p = mit();
    monate(p, 1);
    expect(ausText(alsText(p)).ok).toBe(true);
    const kaputt: [string, (s: Staat) => void][] = [
      ['Regler', s => { s.kabinett!.mitreden = 'egal' as never; }],
      ['fremdes Amt', s => { (s.kabinett!.stuehle as Record<string, unknown>).krieg = s.kabinett!.stuehle.inneres; }],
      ['falscher Stuhl', s => { s.kabinett!.stuehle.inneres!.wer = 'brosig'; }],
      ['unbekannte Person', s => { s.kabinett!.stuehle.inneres!.wer = 'niemand' as never; }],
      ['Treue', s => { s.kabinett!.stuehle.inneres!.treue = 101; }],
      ['Kraft', s => { s.kabinett!.stuehle.inneres!.kraft = 37; }],
      ['Zukunft', s => { s.kabinett!.stuehle.inneres!.seit = 99; }],
      ['Richtlinie', s => { s.kabinett!.stuehle.inneres!.richtlinien = ['kleinbau']; }],
      ['Aufgabe', s => { s.kabinett!.stuehle.inneres!.aufgabe = { was: 'raeumen', seit: 0, bis: 9, stand: 0 }; }],
      ['Bezirk fehlt', s => { s.kabinett!.stuehle.inneres!.aufgabe = { was: 'bezirk', seit: 0, bis: 9, stand: 40 }; }],
      ['Frist', s => { s.kabinett!.stuehle.wirtschaft!.aufgabe = { was: 'raeumen', seit: 1, bis: 0, stand: 0 }; }],
      ['Frage', s => { s.kabinett!.stuehle.wirtschaft!.frage = { aktion: { art: 'rede' }, text: '', grund: '', geld: 0, bis: 2 }; }],
      ['Grund', s => { s.kabinett!.stuehle.wirtschaft!.gruende = [{ monat: 0, art: 'laune' as never, text: '', wert: 1 }]; }],
      ['Akte ohne Ankündigung', s => { s.naht = null; s.kabinett!.akte = { art: 'brotpreis', an: 'finanzen' }; }],
      ['Stadt', s => { s.kabinett!.staedte.behalten = ['Atlantis']; }],
      ['Buch', s => { s.kabinett!.buch = Array.from({ length: 41 }, () => s.kabinett!.buch[0]); }],
      ['Abgang', s => { s.kabinett!.fort = [{ wer: 'niemand' as never, amt: 'inneres', monat: 0, warum: 'entlassen' }]; }],
      ['Hand', s => { s.kabinett!.hand = [{ was: 'haus:1', wer: 'niemand' as never, monat: 0 }]; }],
    ];
    for (const [was, wie] of kaputt) { const q = kopie(p); wie(q.staaten[0]); expect(ausText(alsText(q)).ok, was).toBe(false); }
    const europa = neuePartie(7);
    europa.staaten[0].kabinett = kopie(p).staaten[0].kabinett;
    expect(ausText(alsText(europa)).ok).toBe(false);
  });
});
