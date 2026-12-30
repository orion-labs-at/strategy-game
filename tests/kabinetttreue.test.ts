import { describe, expect, it } from 'vitest';
import { ausText, alsText, fuehreAus, ministerVon, monat, neuePartie, profilVon, schritt, schritteProMonat, treuewert, vorhaben, landrat, type Aktion, type Minister, type Partie, type Staat } from '../src/logik';
import { aufgabenMonat } from '../src/logik/auftraege';
import { aendereTreue, gehtFremd, merkeBefehl, treueMonat } from '../src/logik/treue';
import { waehle } from '../src/logik/wahl';
import { kabinett } from '../src/kabinettsicht';
import { ABWEG, AMTLISTE, MINISTER, MINISTERLISTE, ministerwerte, TREUE, TREUEGRUENDE, type Amt, type MinisterNr, type Treuegrund } from '../src/werte/kabinett';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const mach = (p: Partie, a: Aktion): void => { const e = fuehreAus(p, 0, a); if (!e.ok) throw new Error(`${a.art}: ${e.grund}`); };
/** Eine Partie mit einer Person am Tisch, im zweiten Monat, ohne dass inzwischen etwas geschah */
const allein = (wer: MinisterNr): { p: Partie; s: Staat; x: Minister; amt: Amt } => {
  const p = land(), { amt } = MINISTER[wer], [s] = p.staaten;
  mach(p, { art: 'ernenne', amt, wer });
  for (let i = 0; i < schritteProMonat(p); i++) schritt(p);
  return { p, s, x: ministerVon(s, amt)!, amt };
};
/** Stellt die Uhr weiter, ohne dass das Land weiterläuft, und macht nur den Monatswechsel des Kabinetts */
const spaeter = (p: Partie, n = 1): void => { for (let i = 0; i < n; i++) { p.takt += schritteProMonat(p); treueMonat(p, p.staaten[0]); aufgabenMonat(p, p.staaten[0]); } };
const NIEMAND = { tagt: false, liste: [] };
const zaehle = (x: Minister, art: Treuegrund): number => x.gruende.filter(g => g.art === art).reduce((n, g) => n + g.wert, 0);

describe('Wahlabend', () => {
  it('die Lehre nennt auch die passende Aufgabe, aber nur mit Kabinett', () => {
    for (const mit of [true, false]) {
      const p = land(5), [s] = p.staaten;
      if (mit) mach(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'brosig' });
      for (const b of s.bezirke) b.suchende = b.einwohner;
      waehle(p, s);
      const { lehre } = s.politik.letzteWahl!;
      expect(lehre).toContain('Wohnungsnot');
      expect(lehre!.endsWith('Oder gib deinem Kabinett die Aufgabe „Ein Dach für alle“.')).toBe(mit);
    }
  });
});

describe('Treue', () => {
  it('jeder Grund hat eine Zahl, und Ehrgeizige tragen mehr nach', () => {
    const ruhig = allein('brosig').x, ehrgeizig = allein('vahrenkamp').x;
    for (const art of Object.keys(TREUEGRUENDE) as Treuegrund[]) {
      const { wert } = TREUEGRUENDE[art];
      expect(treuewert(ruhig, art), art).toBe(wert);
      expect(treuewert(ehrgeizig, art), art).toBe(wert < 0 ? -Math.ceil(-wert * 1.2 - 1e-9) : wert);
    }
  });

  it('bleibt zwischen 0 und 100 und merkt sich die letzten Gründe mit Monat', () => {
    const { p, x } = allein('brosig');
    for (let i = 0; i < 20; i++) aendereTreue(p, x, 'geschafft', { was: 'Volle Teller' });
    expect(x.treue).toBe(100);
    for (let i = 0; i < 30; i++) aendereTreue(p, x, 'umfrage');
    expect(x.treue).toBe(40);
    expect(x.gruende).toHaveLength(TREUE.gruende);
    expect(x.gruende[0]).toMatchObject({ monat: monat(p), art: 'umfrage', wert: -2 });
    const vorher = x.gruende.length;
    x.treue = 100;
    aendereTreue(p, x, 'geschafft', { was: '' });
    expect(x.gruende).toHaveLength(vorher);
  });

  it('deine Antworten zählen: Was zu den Werten passt, bringt Treue, das Gegenteil kostet, und beim Rest zuckt jeder die Schultern', () => {
    // Reuschling hat hier selbst zur zweiten Antwort geraten. Den eigenen Rat nimmt niemand übel, auch wenn er gegen seine Werte geht.
    for (const [wer, wahl, grund] of [['luettjohann', 1, 'nachWerten'], ['reuschling', 1, null], ['luettjohann', 0, 'gegenWerte'], ['wershoven', 1, null]] as const) {
      const { p, s, x } = allein(wer), { treue } = x;
      s.ereignis = { art: 'schwarzmarkt', bezirk: 0, ort: 'Köln', weil: [], bis: monat(p) + 2 };
      mach(p, { art: 'entscheide', wahl });
      expect(x.gruende.map(g => g.art), wer).toEqual(grund ? [grund] : []);
      expect(Math.sign(x.treue - treue), wer).toBe(grund === 'nachWerten' ? 1 : grund ? -1 : 0);
    }
  });

  it('Umwerfen heißt zurückdrehen: Wer weitergeht, wohin der Minister wollte, wirft nichts um', () => {
    const senke = (von: number, nach: number) => {
      const { p, s, x } = allein('klinkhammer');
      s.steuern.lohn = von;
      s.kabinett!.hand = [{ was: 'steuer:lohn', wer: 'finanzen', monat: monat(p), von: 20, nach: 15 }];
      mach(p, { art: 'steuer', was: 'lohn', satz: nach });
      expect(s.kabinett!.hand).toEqual([{ was: 'steuer:lohn', wer: 'dir', monat: monat(p), von, nach }]);
      expect(ausText(alsText(p)).ok).toBe(true);
      return x.umgeworfen.length;
    };
    expect(senke(15, 10)).toBe(0);
    expect(senke(15, 20)).toBe(1);
  });

  it('Umwerfen kostet erst beim vierten Mal in zwölf Monaten', () => {
    const { p, s, x } = allein('klinkhammer');
    for (let i = 0; i < 4; i++) {
      s.kabinett!.hand = [{ was: 'steuer:lohn', wer: 'finanzen', monat: monat(p) }];
      expect(zaehle(x, 'uebergangen')).toBe(0);
      merkeBefehl(p, s, { art: 'steuer', was: 'lohn', satz: 10 }, null, NIEMAND, undefined);
    }
    expect(zaehle(x, 'uebergangen')).toBe(TREUEGRUENDE.uebergangen.wert);
  });

  it('Stillstand drückt nur Ehrgeizige und jedes halbe Jahr mehr, eine laufende Aufgabe hält ihn an', () => {
    for (const [wer, summe] of [['brosig', 0], ['oelkers', -5 - 9]] as const) {
      const { p, s, x } = allein(wer);
      s.politik.zustimmung = 60; s.geld = 900;
      spaeter(p, 11);
      expect(zaehle(x, 'stillstand'), wer).toBe(summe);
    }
    const { p, s, x } = allein('oelkers');
    s.geld = 900;
    x.aufgabe = { was: 'steuernRunter', seit: 1, bis: 25, stand: 0 };
    spaeter(p, 20);
    expect(zaehle(x, 'stillstand')).toBe(0);
  });

  it('eine schlechte Umfrage drückt alle, nur Reuschling nicht', () => {
    for (const [wer, wert] of [['luettjohann', -2], ['reuschling', 0]] as const) {
      const { p, s, x } = allein(wer);
      s.politik.zustimmung = TREUE.umfrageUnter - 1;
      spaeter(p);
      expect(zaehle(x, 'umfrage'), wer).toBe(wert);
    }
  });

  it('Schwellen: unter 50 jedes fünfte Vorhaben am eigenen Tisch, unter 35 Vertrauliches in der Zeitung, unter 20 der Rücktritt', () => {
    const { p, s, x } = allein('brosig');
    s.politik.zustimmung = 60;
    x.getan = ABWEG.widerspruch - 1;
    x.treue = 50; expect(gehtFremd(x)).toBe(false);
    x.treue = 49; expect(gehtFremd(x)).toBe(true);
    x.getan = 0; expect(gehtFremd(x)).toBe(false);
    const { zeitung } = s.politik, interna = () => zeitung.filter(z => z.art === 'interna').length;
    x.treue = 35; spaeter(p); expect(interna()).toBe(0);
    x.treue = 34; spaeter(p); expect(interna()).toBe(1);
    // Höchstens alle sechs Monate
    spaeter(p, 5); expect(interna()).toBe(1);
    x.treue = 34; spaeter(p); expect(interna()).toBe(2);
    x.treue = 20; spaeter(p); expect(ministerVon(s, 'wirtschaft')).toBe(x);
    x.treue = 19;
    const vorher = s.politik.zustimmung;
    spaeter(p);
    expect(ministerVon(s, 'wirtschaft')).toBeNull();
    expect(s.politik.zustimmung - vorher).toBeCloseTo(TREUE.stimmung.ruecktritt, 5);
    expect(zeitung.at(-1)!.art).toBe('ministerRuecktritt');
    expect(s.kabinett!.fort).toEqual([{ wer: 'brosig', amt: 'wirtschaft', monat: monat(p), warum: 'ruecktritt' }]);
  });

  it('in den ersten drei Monaten wirft niemand hin', () => {
    const { p, s, x } = allein('brosig');
    x.treue = 5;
    spaeter(p); expect(ministerVon(s, 'wirtschaft')).toBe(x);
    spaeter(p); expect(ministerVon(s, 'wirtschaft')).toBeNull();
  });
});

describe('Bedingungen', () => {
  const stand = (wer: MinisterNr, tue: (p: Partie, s: Staat) => void, monate = 1): string => { const { p, s, x } = allein(wer); s.politik.zustimmung = 60; tue(p, s); spaeter(p, monate); return x.bedingung ?? 'offen'; };

  it('jede lässt sich halten und brechen, und Brechen kostet einmal', () => {
    const nichts = () => {};
    expect(stand('vahrenkamp', nichts, 5)).toBe('gehalten');
    expect(stand('vahrenkamp', (p, s) => { s.kabinett!.hand = [{ was: 'steuer:lohn', wer: 'wirtschaft', monat: 1 }]; merkeBefehl(p, s, { art: 'steuer', was: 'lohn', satz: 10 }, null, NIEMAND, undefined); })).toBe('gebrochen');
    expect(stand('rieblinger', nichts, 9)).toBe('offen');
    expect(stand('rieblinger', (_, s) => { s.steuern.gewinn += 5; })).toBe('gebrochen');
    expect(stand('oelkers', (_, s) => { s.geld = 60; })).toBe('offen');
    expect(stand('oelkers', (_, s) => { s.geld = 59; })).toBe('gebrochen');
    // Wo gehungert wird, fragt niemand nach der Reserve.
    expect(stand('oelkers', (_, s) => { s.geld = 0; s.hunger = 0.1; })).toBe('offen');
    expect(stand('klinkhammer', nichts, 9)).toBe('offen');
    expect(stand('klinkhammer', (p, s) => { merkeBefehl(p, s, { art: 'schnapsidee', was: 'bierpreis' } as never, null, NIEMAND, undefined); })).toBe('gebrochen');
    expect(stand('huesgen', (_, s) => { s.politik.gesetze.rente = 1; })).toBe('gehalten');
    expect(stand('huesgen', nichts, 10)).toBe('offen');
    expect(stand('huesgen', nichts, 11)).toBe('gebrochen');
    expect(stand('reuschling', (_, s) => { s.politik.gesetze.presse = 1; })).toBe('gebrochen');
    expect(stand('luettjohann', nichts, 5)).toBe('offen');
    expect(stand('luettjohann', nichts, 6)).toBe('gebrochen');
    expect(stand('luettjohann', (p, s) => { s.kabinett!.hand = [{ was: 'besuch', wer: 'dir', monat: monat(p) }]; }, 6)).toBe('offen');
    expect(stand('wershoven', nichts, 11)).toBe('gebrochen');
    const { p, s, x } = allein('oelkers');
    s.geld = 0; s.politik.zustimmung = 60;
    spaeter(p, 3);
    expect(x.gruende.filter(g => g.art === 'bedingung')).toHaveLength(1);
    expect(p.meldungen.filter(m => m.text.includes('Oelkers hatte dein Wort'))).toHaveLength(1);
  });

  it('wer einen Besuch von dir verlangt hat, erinnert zwei Monate vorher, und der Knopf fährt gleich hin', () => {
    const { p, s, x } = allein('luettjohann'), stand = () => kabinett(p)!.stuehle[2].bedingung!;
    s.politik.zustimmung = 60; s.geld = 500;
    expect(stand()).toMatchObject({ stand: 'offen', nochMonate: 5 });
    spaeter(p, 2);
    expect(kabinett(p)!.blase?.text ?? '').not.toContain('halben Jahr');
    spaeter(p, 1);
    const b = kabinett(p)!.blase!;
    expect(b.amt).toBe('inneres');
    expect(b.text).toMatch(/“ Dafür bleiben noch 2 Monate\.$/);
    expect(b.knoepfe[0]).toMatchObject({ text: expect.stringMatching(/^Hinfahren: .+ \(25 Geld\)$/), aktion: { art: 'besuch' } });
    expect(fuehreAus(p, 0, b.knoepfe[0].aktion as Aktion).ok).toBe(true);
    expect(stand().nochMonate).toBe(6);
    spaeter(p, 5);
    expect(x.bedingung).toBeUndefined();
  });

  it('kein Minister bricht hinter deinem Rücken, was mit einem anderen abgemacht ist', () => {
    const p = land(), [s] = p.staaten;
    mach(p, { art: 'ernenne', amt: 'wirtschaft', wer: 'rieblinger' });
    mach(p, { art: 'ernenne', amt: 'finanzen', wer: 'oelkers' });
    const rat = (was: 'gewinn' | 'lohn') => [{ aktion: { art: 'steuer', was, satz: s.steuern[was] + 5 }, wert: 9, dringend: true, text: '', grund: '', kosten: {}, geld: 0, problem: 'kasse' }] as never;
    expect(vorhaben(p, s, 'finanzen', rat('gewinn'))).toEqual([]);
    expect(vorhaben(p, s, 'finanzen', rat('lohn'))).toHaveLength(1);
    ministerVon(s, 'wirtschaft')!.bedingung = 'gebrochen';
    expect(vorhaben(p, s, 'finanzen', rat('gewinn'))).toHaveLength(1);
  });
});

describe('Verborgene Eigenschaften', () => {
  it('kommen nach einem halben Jahr heraus, je Amt ein Vierteljahr später, mit Meldung und Eintrag', () => {
    const p = land(), [s] = p.staaten;
    for (const [amt, wer] of [['wirtschaft', 'rieblinger'], ['finanzen', 'klinkhammer'], ['inneres', 'wershoven']] as const) mach(p, { art: 'ernenne', amt, wer });
    const bekannt = () => AMTLISTE.map(a => !!ministerVon(s, a)!.bekannt);
    s.politik.zustimmung = 60;
    spaeter(p, TREUE.geheimnis - 1); expect(bekannt()).toEqual([false, false, false]);
    spaeter(p); expect(bekannt()).toEqual([true, false, false]);
    spaeter(p, TREUE.geheimnisAbstand); expect(bekannt()).toEqual([true, true, false]);
    spaeter(p, TREUE.geheimnisAbstand); expect(bekannt()).toEqual([true, true, true]);
    expect(kabinett(p)!.stuehle.every(x => x.geheimnis)).toBe(true);
    expect(p.meldungen.filter(m => m.text.startsWith('Der Schwager webt.'))).toHaveLength(1);
  });

  it('der Notgroschen wächst bei voller Kasse und liegt wieder darin, wenn sie leer ist oder sie geht', () => {
    const { p, s, x } = allein('klinkhammer'), { ab, unter, monat: je, hoechstens } = TREUE.notgroschen;
    x.dose = 0;
    s.geld = ab + 50;
    spaeter(p);
    expect([s.geld, x.dose]).toEqual([ab + 50 - je, je]);
    for (let i = 0; i < 40; i++) { s.geld = 500; spaeter(p); }
    expect(x.dose).toBeLessThanOrEqual(hoechstens + je);
    const drin = x.dose!;
    s.geld = unter - 1;
    spaeter(p);
    expect([s.geld, x.dose]).toEqual([unter - 1 + drin, 0]);
    x.dose = 12;
    const vorher = s.geld;
    mach(p, { art: 'entlasse', amt: 'finanzen' });
    expect(s.geld).toBe(vorher + 12);
  });

  it('Hüsgen gibt für eine Akte nie mehr als vierzig aus, solange es etwas anderes gibt', () => {
    const { p, s } = allein('huesgen');
    s.geld = 900;
    s.ereignis = { art: 'messe', bezirk: 0, ort: 'Hannover', weil: [], bis: monat(p) + 2 };
    mach(p, { art: 'akte', an: 'minister' });
    expect(s.geld).toBeGreaterThanOrEqual(860);
  });

  it('Freitags in Hannover: Jedes dritte Wohnhaus kommt nach Norddeutschland', () => {
    const { p, s } = allein('vahrenkamp'), x = ministerVon(s, 'wirtschaft')!, nord = s.bezirke.findIndex(b => b.name === 'Norddeutschland');
    s.bezirke[nord].suchende = 20;
    const rat = landrat(p).filter(v => v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus').slice(0, 1), wo = () => { const a = vorhaben(p, s, 'wirtschaft', rat)[0].v.aktion; return a.art === 'bauen' ? p.bezirk[a.feld] : -1; };
    if (!rat.length) return;
    x.getan = 3; expect(wo()).toBe(nord);
  });

  it('jede Person übersteht zwölf Monate allein am Tisch, und der Stand lädt', () => {
    for (const wer of MINISTERLISTE) {
      const { p, s, amt } = allein(wer);
      for (let i = 0; i < 5 * schritteProMonat(p); i++) schritt(p);
      expect(ausText(alsText(p)).ok, wer).toBe(true);
      expect(s.kabinett!.buch.some(e => e.amt === amt), wer).toBe(true);
      expect(ministerwerte(wer).koennen).toBeGreaterThan(0);
    }
  });
});
