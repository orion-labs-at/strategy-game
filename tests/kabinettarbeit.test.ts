import { describe, expect, it } from 'vitest';
import { alsText, amtVon, angebote, ausText, besterPlatz, datum, fuehreAus, landrat, ministerVon, monat, neuePartie, nochDeine, offeneStaedte, profilVon, ruecklage, schaetze, schritt, schritteProMonat, vorhaben, type Aktion, type Partie, type Vorschlag } from '../src/logik';
import { aufgabenMonat, hilftAufgabe } from '../src/logik/auftraege';
import { mitAnschluss, wegZumLager } from '../src/logik/bauen';
import { notiere } from '../src/logik/chronik';
import { kabinettWoche } from '../src/logik/kabinett';
import { waehle } from '../src/logik/wahl';
import { kabinett } from '../src/kabinettsicht';
import { ampel, wahlabend } from '../src/lagesicht';
import { neuesSpiel } from '../src/schnittstelle';
import { entscheidungen } from '../src/weltsicht';
import { ABWEG, AMTLISTE, AUFGABEN, KRAFT, MINISTER, MINISTERLISTE, ministerwerte, RICHTLINIENREGEL, RUHE, STILFRAGE, TREUE, VORSCHLAG, WEITBLICK, type Amt, type Aufgabe, type MinisterNr } from '../src/werte/kabinett';
import { WAHL } from '../src/werte/politik';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');
const mach = (p: Partie, a: Aktion): void => { const e = fuehreAus(p, 0, a); if (!e.ok) throw new Error(`${a.art}: ${e.grund}`); };
const grund = (p: Partie, a: Aktion): string => { const e = fuehreAus(p, 0, a); return e.ok ? 'geht' : e.grund; };
const mit = (wer: Partial<Record<Amt, MinisterNr>> = VORSCHLAG, p = land()): Partie => { for (const amt of AMTLISTE) if (wer[amt]) mach(p, { art: 'ernenne', amt, wer: wer[amt] }); return p; };
const kopie = (p: Partie): Partie => { const e = ausText(alsText(p)); if (!e.ok) throw new Error('lädt nicht'); return e.partie; };
/** Läuft Schritt für Schritt. `danach` sieht jeden Schritt. */
const laufe = (p: Partie, monate: number, danach: () => void = () => {}): void => { for (let i = 0; i < monate * schritteProMonat(p) && !p.ende; i++) { schritt(p); danach(); } };
/** Lässt den Minister dieser Woche arbeiten und schreibt mit, welche Befehle er gibt */
const woche = (p: Partie, viertel: number): Aktion[] => { const liste: Aktion[] = []; kabinettWoche(p, p.staaten[0], viertel, a => { const e = fuehreAus(p, 0, a); if (e.ok) liste.push(a); return e; }); return liste; };

describe('Arbeit der Minister', () => {
  it('ohne Kabinett und mit lauter leeren Stühlen läuft dieselbe Partie', () => {
    const ohne = land(614), leer = land(614);
    mach(leer, { art: 'mitreden', wie: 'viel' });
    for (const p of [ohne, leer]) laufe(p, 9);
    delete leer.staaten[0].kabinett;
    expect(alsText(leer)).toBe(alsText(ohne));
  });

  it('gleicher Startwert, gleiche Partie, auch nach Speichern und Laden mitten im Monat', () => {
    const p = mit();
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    mach(p, { art: 'abgabe', amt: 'finanzen', wie: 'fragMich' });
    laufe(p, 3.4);
    const q = kopie(p);
    for (const x of [p, q]) laufe(x, 3);
    expect(alsText(q)).toBe(alsText(p));
  });

  it('Hinsehen ändert nichts: Auch wer ständig die Beraterin und das Kabinett fragt, spielt dieselbe Partie', () => {
    const still = mit(), neugierig = mit();
    for (const p of [still, neugierig]) for (let i = 0; i < 7 * schritteProMonat(p); i++) {
      schritt(p);
      if (p === neugierig && i % 7 === 3) { landrat(p); kabinett(p); }
    }
    expect(alsText(neugierig)).toBe(alsText(still));
    // Auch dann nicht, wenn eine Akte mitten im Monat neue Wohnungssuchende bringt
    const p = neugierig, [s] = p.staaten;
    for (const b of s.bezirke) { besterPlatz(p, 0, 'wohnhaus'); b.suchende += 300; expect(besterPlatz(p, 0, 'wohnhaus')).toBe(besterPlatz(kopie(p), 0, 'wohnhaus')); }
  });

  it('jeder liest nur den Teil des Rats, der sein Amt angeht, und das sind dieselben Vorschläge', () => {
    const p = land();
    laufe(p, 3);
    const wofuer = (amt?: Amt) => landrat(p, undefined, amt).map(v => JSON.stringify(v.aktion)), alles = landrat(p);
    for (const amt of AMTLISTE) {
      const seins = alles.filter(v => amtVon(v.aktion) === amt).map(v => JSON.stringify(v.aktion));
      expect(wofuer(amt), amt).toEqual(expect.arrayContaining(seins));
    }
    // Wer sich um Gesetze kümmert, sucht keine Bauplätze.
    expect(landrat(p, undefined, 'inneres').some(v => v.aktion.art === 'bauen')).toBe(false);
    // Die schnelle Frage nach dem Anschluss sagt dasselbe wie der Weg selbst.
    const ruinen = Object.values(p.gebaeude).filter(g => g.typ === 'ruine').map(g => g.feld);
    expect(mitAnschluss(p, 0, ruinen)).toEqual(ruinen.map(f => !!wegZumLager(p, 0, f)));
  });

  it('Können bringt Kraft, und Kraft sind Vorhaben: mehr als erlaubt schafft niemand', () => {
    for (const wirtschaft of ['brosig', 'vahrenkamp'] as const) {
      const p = mit({ wirtschaft }), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!;
      laufe(p, 12, () => { s.geld = Math.max(s.geld, 500); expect(x.kraft).toBeLessThanOrEqual(KRAFT.speicher); expect(x.kraft).toBeGreaterThanOrEqual(0); });
      const hoechstens = Math.floor((KRAFT.ersterTag + 12 * 4 * ministerwerte(wirtschaft).koennen) / KRAFT.vorhaben);
      expect(x.getan, wirtschaft).toBeLessThanOrEqual(hoechstens);
      expect(x.getan, wirtschaft).toBeGreaterThanOrEqual(hoechstens - 2);
    }
  });

  it('bezahlt genau, was du bezahlst: derselbe Befehl aus derselben Lage hinterlässt dasselbe Land', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' }), x = ministerVon(p.staaten[0], 'wirtschaft')!;
    laufe(p, 2);
    x.kraft = KRAFT.speicher;
    const q = kopie(p), [a] = woche(p, 0);
    expect(a).toBeDefined();
    mach(q, a);
    const [s] = p.staaten, [t] = q.staaten;
    expect([s.geld, s.vorrat, s.buch, s.politik, Object.keys(p.gebaeude)]).toEqual([t.geld, t.vorrat, t.buch, t.politik, Object.keys(q.gebaeude)]);
    // Nur steht es im Buch mit Namen und Grund, und es hat Kraft gekostet.
    expect(s.kabinett!.buch[0]).toMatchObject({ amt: 'wirtschaft', wer: 'vahrenkamp', art: 'vorhaben' });
    expect(s.kabinett!.buch[0].grund).toBeTruthy();
    expect(x.kraft).toBe(KRAFT.speicher - KRAFT.vorhaben);
  });

  it('jeder bleibt bei seinem Amt, und die Rücklage bleibt liegen', () => {
    const p = mit(), [s] = p.staaten, zahl: Partial<Record<Amt, number>> = {};
    laufe(p, 8, () => {
      const amt = AMTLISTE.find(a => s.kabinett!.stuehle[a]!.getan > (zahl[a] ?? 0));
      if (amt) { zahl[amt] = s.kabinett!.stuehle[amt]!.getan; const [e] = s.kabinett!.buch.filter(b => b.art === 'vorhaben'); expect(e.amt).toBe(amt); }
    });
    expect(Object.keys(zahl).sort()).toEqual([...AMTLISTE].sort());
    // Mit genau der Rücklage in der Kasse gibt niemand etwas für Schönes aus.
    s.geld = ruecklage(s) + 5;
    for (const v of vorhaben(p, s, 'wirtschaft', landrat(p)).filter(y => !y.v.dringend && y.v.geld > 5)) expect(s.geld - v.v.geld).toBeLessThan(ruecklage(s));
  });

  it('Richtlinien halten: kein Gesetz, keine höhere Steuer, nichts Teures ohne Frage', () => {
    const p = mit({ wirtschaft: 'vahrenkamp', finanzen: 'oelkers', inneres: 'reuschling' }), [s] = p.staaten;
    for (const [amt, was] of [['wirtschaft', 'kleinbau'], ['finanzen', 'steuernFest'], ['inneres', 'keinGesetz']] as const) mach(p, { art: 'richtlinie', amt, was, an: true });
    const steuern = JSON.stringify(s.steuern), gesetze = JSON.stringify(s.politik.gesetze);
    let fragen = 0;
    // Wer nicht mehr auf dich hört, hält sich auch daran nicht immer. Hier hören alle.
    laufe(p, 14, () => { for (const x of Object.values(s.kabinett!.stuehle)) x!.treue = 80; fragen += Number(!!s.kabinett!.stuehle.inneres?.frage || !!s.kabinett!.stuehle.wirtschaft?.frage); });
    expect(JSON.stringify(s.steuern)).toBe(steuern);
    expect(JSON.stringify(s.politik.gesetze)).toBe(gesetze);
    for (const e of s.kabinett!.buch) if (e.art === 'vorhaben' && e.amt === 'wirtschaft') expect(e.geld ?? 0, e.text).toBeLessThanOrEqual(RICHTLINIENREGEL.kleinAb);
    expect(fragen).toBeGreaterThan(0);
  });

  it('niemand gibt ein Wort, hält eine Rede oder rührt an der Presse', () => {
    for (const a of [{ art: 'versprechen', was: 'keines' }, { art: 'rede' }, { art: 'neuwahl' }, { art: 'schnapsidee', was: 'bierpreis' }] as never[]) expect(amtVon(a)).toBeNull();
    const p = mit({ inneres: 'reuschling' }), [s] = p.staaten;
    laufe(p, 6);
    const presse = [{ aktion: { art: 'antrag', gesetz: 'presse', stufe: 1 }, wert: 99, dringend: true, vorn: true, text: '', grund: '', kosten: {}, geld: 0, problem: 'gesetz' }] as never;
    expect(vorhaben(p, s, 'inneres', presse)).toEqual([]);
  });

  it('was du selbst gestellt hast, bleibt ein halbes Jahr, wie es ist', () => {
    const p = mit({ finanzen: 'klinkhammer' }), [s] = p.staaten;
    laufe(p, 2);
    const rat = { aktion: { art: 'steuer', was: 'lohn', satz: s.steuern.lohn - 5 }, wert: 9, dringend: false, text: '', grund: '', kosten: {}, geld: 0, problem: 'steuer' } as never;
    expect(vorhaben(p, s, 'finanzen', [rat])).toHaveLength(1);
    mach(p, { art: 'steuer', was: 'lohn', satz: s.steuern.lohn - 5 });
    expect(vorhaben(p, s, 'finanzen', [rat])).toEqual([]);
    p.takt += RUHE.satz * schritteProMonat(p);
    expect(vorhaben(p, s, 'finanzen', [rat])).toHaveLength(1);
  });
});

describe('Frag mich', () => {
  const frage = (): Partie => { const p = mit({ wirtschaft: 'vahrenkamp' }); mach(p, { art: 'abgabe', amt: 'wirtschaft', wie: 'fragMich' }); for (let i = 0; i < 400 && !ministerVon(p.staaten[0], 'wirtschaft')!.frage; i++) schritt(p); return p; };

  it('legt erst vor und tut es nach deinem Ja, genau so wie angekündigt', () => {
    const p = frage(), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!, f = x.frage!, haeuser = Object.keys(p.gebaeude).length;
    expect(x.getan).toBe(0);
    expect(kabinett(p)!.blase).toMatchObject({ amt: 'wirtschaft', knoepfe: [{ aktion: { art: 'ministerfrage', ja: true } }, { aktion: { art: 'ministerfrage', ja: false } }] });
    const knopf = kabinett(p)!.stuehle[0].frage!;
    expect(knopf).toMatchObject({ text: f.text, geld: f.geld });
    mach(p, knopf.ja);
    expect(x.frage).toBeNull();
    expect(x.getan).toBe(1);
    if (f.aktion.art === 'bauen') expect(Object.keys(p.gebaeude)).toHaveLength(haeuser + 1);
    expect(grund(p, { art: 'ministerfrage', amt: 'wirtschaft', ja: true })).toBe('Darüber ist schon entschieden.');
  });

  it('nach einem Nein fragt ein halbes Jahr lang niemand nach derselben Sache', () => {
    const p = frage(), x = ministerVon(p.staaten[0], 'wirtschaft')!, { aktion } = x.frage!;
    mach(p, { art: 'ministerfrage', amt: 'wirtschaft', ja: false });
    expect(x).toMatchObject({ frage: null, getan: 0 });
    expect(x.nein).toHaveLength(1);
    laufe(p, 4, () => { if (x.frage) expect(`${x.frage.aktion.art} ${'typ' in x.frage.aktion ? x.frage.aktion.typ : ''}`).not.toBe(`${aktion.art} ${'typ' in aktion ? aktion.typ : ''}`); });
  });

  it('ohne Antwort verfällt die Frage, und kein Handgriff geschieht', () => {
    const p = frage(), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!, f = x.frage;
    laufe(p, 3);
    expect(x.getan).toBe(0);
    expect(x.frage).not.toBe(f);
  });
});

describe('Aufgaben', () => {
  it('jede Ablehnung hat einen Satz', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' });
    expect(grund(p, { art: 'auftrag', amt: 'finanzen', was: 'kasse' })).toBe('Der Stuhl ist leer. Hol dir erst jemanden.');
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'kasse' })).toBe('Diese Aufgabe gibt es bei Wirtschaft und Aufbau nicht.');
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'kohle' })).toBe('Dafür ist gerade nicht die richtige Jahreszeit.');
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: null })).toBe('Es läuft gerade keine Aufgabe.');
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'brot' })).toBe('geht');
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'brot' })).toBe('Daran arbeitet Vahrenkamp schon.');
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: null });
    p.takt = 25 * schritteProMonat(p);
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' })).toBe('Bis zur Wahl ist das nicht mehr zu schaffen.');
  });

  it('geschafft freut das ganze Land und den Minister, danach ist die Aufgabe ein Jahr gesperrt', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' }), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!;
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    const { titel } = kabinett(p)!.stuehle[0].aufgabe!;
    let vorher = 0;
    for (let i = 0; i < 13 && x.aufgabe; i++) { vorher = s.politik.zustimmung; laufe(p, 1); }
    expect(x.aufgabe).toBeNull();
    expect(x.fertig.raeumen).toBe(monat(p));
    expect(s.kabinett!.buch.find(e => e.art === 'aufgabe')).toMatchObject({ gut: true, text: `Geschafft: ${titel}` });
    expect(x.gruende.some(g => g.art === 'geschafft')).toBe(true);
    expect(s.politik.zustimmung).toBeGreaterThan(vorher);
    expect(p.chronik.some(c => c.text.includes(titel))).toBe(true);
    expect(grund(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' })).toBe('Das hat Vahrenkamp gerade erst gemacht.');
  });

  it('das nächste Vorhaben nach dem Auftrag gehört immer der Aufgabe, egal wann du sie gibst', () => {
    for (const schon of [0, 1, 2, 7]) {
      const p = mit(), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!;
      x.getan = schon;
      mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
      expect(x.aufgabe!.getan).toBe(schon);
      for (let i = 0; i < 3 * schritteProMonat(p) && x.getan === schon; i++) schritt(p);
      expect(s.kabinett!.buch.find(e => e.art === 'vorhaben')!.text, `nach ${schon} Vorhaben`).toMatch(/^Trümmer/);
    }
    // Ein Zähler, den es nicht geben kann, lädt nicht.
    const p = mit();
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    ministerVon(p.staaten[0], 'wirtschaft')!.aufgabe!.getan = -1;
    expect(ausText(alsText(p)).ok).toBe(false);
  });

  it('auch wer langsam ist und dauernd Dringendes auf dem Tisch hat, wird mit den Trümmern fertig', () => {
    const fertig = [1, 2, 3, 614, 900001].filter(sw => {
      const p = mit(VORSCHLAG, land(sw)), [s] = p.staaten;
      mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
      laufe(p, AUFGABEN.raeumen.monate + 0.1);
      return s.kabinett!.buch.some(e => e.art === 'aufgabe' && e.amt === 'wirtschaft' && e.gut);
    });
    expect(fertig.length).toBeGreaterThanOrEqual(4);
  });

  it('liegt die Aufgabe zurück, wartet auch Dringendes, nur Hunger und Kälte nicht', () => {
    const p = mit(), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!;
    const rat = (aktion: Aktion, dringend: boolean): Vorschlag => ({ aktion, wert: 5, text: '', grund: '', dringend, kosten: {}, geld: 0 });
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    const ruine = +Object.keys(p.gebaeude).find(nr => p.gebaeude[+nr].typ === 'ruine')!, liste = [rat({ art: 'handelsregel', ware: 'stein', regel: { art: 'kaufen', schwelle: 9, preis: 0 } }, true), { ...rat({ art: 'abreissen', gebaeude: ruine }, false), problem: 'truemmer' as const }];
    const erstes = () => vorhaben(p, s, 'wirtschaft', liste)[0].fuer;
    expect(erstes()).toBe('land');
    // Einmal hat das Dringende den Platz der Aufgabe genommen. Beim nächsten Mal nicht mehr.
    x.getan = x.aufgabe!.getan! + 2;
    expect(erstes()).toBe('aufgabe');
    s.hunger = 0.1;
    expect(erstes()).toBe('land');
  });

  it('wird das Brot knapp, kommt zuerst der Einkauf, bei Hunger reicht dafür die Kraft für einen Brief', () => {
    const p = mit(), [s] = p.staaten, x = ministerVon(s, 'wirtschaft')!, kauft = (): boolean => woche(p, 0).some(a => a.art === 'handelsregel' && a.ware === 'nahrung' && a.regel?.art === 'kaufen');
    s.geld = 700; s.vorrat.nahrung = 0; s.regeln = {}; x.kraft = KRAFT.vorhaben - 3;
    expect(kauft()).toBe(true);
    expect(x.kraft).toBe(KRAFT.vorhaben - KRAFT.brief);
    s.regeln = {}; x.kraft = KRAFT.brief - 3;
    expect(kauft()).toBe(false);
    s.hunger = 0.1;
    expect(kauft()).toBe(true);
    expect(x.kraft).toBeLessThan(KRAFT.brief);
  });

  it('am Wahlabend bekommt kein Minister die Schuld an deinem gebrochenen Versprechen', () => {
    const wende = (wer?: MinisterNr): string[] => {
      const p = mit(), [s] = p.staaten, q = s.politik;
      p.takt = 28 * schritteProMonat(p);
      notiere(p, s, 'Versprechen gebrochen', 'wende', -1, 'schlecht');
      notiere(p, s, 'Schwarzmarkt: Razzia', 'entscheidung', -1, 'schlecht', wer && { wer });
      p.takt = WAHL.erste * schritteProMonat(p);
      q.verlauf = [...Array.from({ length: 28 }, () => 61), 49, 45]; q.zustimmung = 45;
      waehle(p, s);
      return wahlabend(p)!.wendepunkte.map(x => x.text);
    };
    expect(wende()).toEqual(['Schwarzmarkt: Razzia']);
    expect(wende('luettjohann')).toEqual(['Versprechen gebrochen']);
  });

  it('zwei Gesetze am Tisch versprochen: Vorher kommt kein anderes dazwischen, beide kommen rechtzeitig, und wer ein Gesetz bestellt, bekommt zuerst das versprochene', () => {
    const p = mit({ wirtschaft: 'brosig', finanzen: 'huesgen', inneres: 'wershoven' }), [s] = p.staaten, eingebracht: string[] = [];
    laufe(p, WEITBLICK.wortgesetz - 1);
    const q = kopie(p);
    let alt = s.politik.antrag;
    laufe(p, 14 - WEITBLICK.wortgesetz, () => { if (s.politik.antrag && s.politik.antrag !== alt) eingebracht.push(s.politik.antrag.gesetz); alt = s.politik.antrag; });
    expect(eingebracht).toEqual(['rente', 'hoefe']);
    expect((['finanzen', 'inneres'] as const).map(a => ministerVon(s, a)!.bedingung)).toEqual(['gehalten', 'gehalten']);
    q.staaten[0].geld = 3000; q.staaten[0].vormonat.steuern.lohn += 200;
    mach(q, { art: 'auftrag', amt: 'inneres', was: 'gesetz' });
    laufe(q, 1.5);
    expect(q.staaten[0].politik.antrag?.gesetz).toBe('rente');
  });

  it('solange ein versprochenes Gesetz aussteht, senkt niemand von sich aus Steuern, mit der Aufgabe dazu schon', () => {
    const p = mit({ finanzen: 'huesgen', inneres: 'wershoven' }), [s] = p.staaten;
    s.geld = 3000; s.vormonat.steuern.lohn += 400;
    mach(p, { art: 'auftrag', amt: 'finanzen', was: 'steuernRunter' });
    const [{ v }] = vorhaben(p, s, 'finanzen', landrat(p));
    expect(v.aktion).toMatchObject({ art: 'steuer' });
    mach(p, { art: 'auftrag', amt: 'finanzen', was: null });
    expect(vorhaben(p, s, 'finanzen', [v])).toEqual([]);
    s.politik.gesetze.rente = s.politik.gesetze.hoefe = 1;
    expect(vorhaben(p, s, 'finanzen', [v]).map(y => y.v.aktion)).toEqual([v.aktion]);
  });

  it('„Ein Dach für alle“ sorgt auch für Güter, solange Häuser damit noch wachsen', () => {
    const p = mit(), [s] = p.staaten, a = { was: 'wohnungen', seit: 1, bis: 15, stand: 0 } as const, dabei = (gueter: number, problem: Vorschlag['problem'], typ: 'fabrik' | 'wohnhaus' = 'fabrik'): boolean => {
      s.politik.gueter = gueter;
      return hilftAufgabe(s, a, { aktion: { art: 'bauen', typ, x: 0, y: 0 }, problem } as unknown as Vorschlag);
    };
    expect([dabei(0.3, 'gueter'), dabei(0.6, 'gueter'), dabei(0.3, 'arbeit'), dabei(0.6, 'wohnen', 'wohnhaus')]).toEqual([true, false, false, true]);
  });

  it('wer verärgert ist und für die eigenen Leute nichts findet, arbeitet weiter statt stehen zu bleiben', () => {
    const p = mit(), [s] = p.staaten, x = ministerVon(s, 'inneres')!;
    s.geld = 900;
    mach(p, { art: 'auftrag', amt: 'inneres', was: 'besuche' });
    x.treue = 40;
    x.getan = ABWEG.widerspruch - 1;
    x.aufgabe!.getan = 0; x.aufgabe!.fuer = 0;
    expect(vorhaben(p, s, 'inneres', []).map(y => [y.fuer, y.v.aktion.art])).toEqual([['aufgabe', 'besuch']]);
  });

  it('eine laufende Aufgabe lässt sich tauschen, und die anderen stehen auch währenddessen da', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' }), x = ministerVon(p.staaten[0], 'wirtschaft')!, { treue } = x, stuhl = () => kabinett(p)!.stuehle[0];
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    const { angebote } = stuhl();
    expect(angebote.length).toBeGreaterThan(1);
    expect(angebote.map(a => a.was)).not.toContain('raeumen');
    mach(p, angebote[0].aktion);
    expect(x.aufgabe).toMatchObject({ was: angebote[0].was, seit: monat(p) });
    expect(x.treue).toBe(treue);
  });

  it('wer alles selbst macht, bekommt keine Schätzung versprochen', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' });
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    expect(schaetze(p, p.staaten[0], 'wirtschaft', 'raeumen').urteil).toBe('reicht');
    mach(p, { art: 'abgabe', amt: 'wirtschaft', wie: 'ichSelbst' });
    expect(schaetze(p, p.staaten[0], 'wirtschaft', 'raeumen').urteil).toBe('nicht');
  });

  it('niemand wird ungeduldig, solange es nichts gäbe, was zu schaffen wäre', () => {
    const p = mit({ finanzen: 'oelkers' }), [s] = p.staaten, x = ministerVon(s, 'finanzen')!;
    p.takt = 27 * schritteProMonat(p);
    x.erfolg = 21;
    expect(angebote(p, s, 'finanzen')).toEqual([]);
    aufgabenMonat(p, s);
    expect(x).toMatchObject({ erfolg: 22, gruende: [] });
  });

  it('gibt es sonst nichts zu tun, geht es mit der Aufgabe weiter, und wer sparen soll, senkt keine Steuern', () => {
    const p = mit(), [s] = p.staaten, x = ministerVon(s, 'finanzen')!;
    const rat = (aktion: Aktion, dringend = false): Vorschlag => ({ aktion, wert: 5, text: '', grund: '', dringend, kosten: {}, geld: 0 });
    const verkauf = rat({ art: 'handelsregel', ware: 'holz', regel: { art: 'verkaufen', schwelle: 20, preis: 0 } }), senken = (dringend: boolean) => rat({ art: 'steuer', was: 'lohn', satz: s.steuern.lohn - 5 }, dringend);
    s.geld = 900;
    mach(p, { art: 'auftrag', amt: 'finanzen', was: 'steuernRunter' });
    x.getan = (x.aufgabe!.getan ?? 0) + 1;
    x.aufgabe!.fuer = 1;
    expect(vorhaben(p, s, 'finanzen', [verkauf]).map(y => y.fuer)).toEqual(['land']);
    expect(vorhaben(p, s, 'finanzen', []).map(y => [y.fuer, y.v.aktion.art])).toEqual([['aufgabe', 'steuer']]);
    x.aufgabe = null;
    mach(p, { art: 'auftrag', amt: 'finanzen', was: 'kasse' });
    expect(vorhaben(p, s, 'finanzen', [senken(false)])).toEqual([]);
    expect(vorhaben(p, s, 'finanzen', [senken(true)])).toHaveLength(1);
  });

  it('wer etwas geschafft hat, meldet sich und fragt nach dem Nächsten, und wer nichts anbietet, sagt warum', () => {
    const p = mit({ wirtschaft: 'vahrenkamp' }), x = ministerVon(p.staaten[0], 'wirtschaft')!, stuhl = () => kabinett(p)!.stuehle[0];
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    expect(stuhl().still).toBeNull();
    for (let i = 0; i < 13 && x.aufgabe; i++) laufe(p, 1);
    expect(stuhl().still).toBeNull();
    // Die Frage nach Alt oder neu geht vor.
    p.staaten[0].kabinett!.staedte.stil = 'frei';
    expect(kabinett(p)!.blase).toMatchObject({ amt: 'wirtschaft', text: expect.stringContaining('Räum die Trümmer weg'), knoepfe: [{ text: 'Nächste Aufgabe', aktion: 'aufgabe' }, { aktion: 'weg' }] });
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: stuhl().angebote[0].was, ...('bezirk' in stuhl().angebote[0].aktion && { bezirk: (stuhl().angebote[0].aktion as { bezirk: number }).bezirk }) });
    expect(kabinett(p)!.blase?.text ?? '').not.toContain('Räum die Trümmer weg');
    // Kurz vor der Wahl wird nichts Neues mehr fertig.
    const spaet = mit();
    spaet.takt = 29 * schritteProMonat(spaet);
    expect(kabinett(spaet)!.stuehle[2]).toMatchObject({ angebote: [], still: 'wahl' });
  });

  it('verfehlt kostet nichts, und ein Streik beendet „Kein Streik“ sofort', () => {
    const p = mit({ inneres: 'reuschling' }), [s] = p.staaten, x = ministerVon(s, 'inneres')!;
    laufe(p, 1);
    s.bezirke[1].stimmung.arbeiter = 30;
    const [a] = angebote(p, s, 'inneres').filter(y => y.was === 'keinStreik');
    mach(p, { art: 'auftrag', amt: 'inneres', was: 'keinStreik', bezirk: a.bezirk! });
    const treue = x.treue;
    s.bezirke[a.bezirk!].streik = { gruppe: 'arbeiter', ab: monat(p), bis: monat(p) + 4 } as never;
    laufe(p, 1);
    expect(x.aufgabe).toBeNull();
    expect(s.kabinett!.buch.find(e => e.art === 'aufgabe')).toMatchObject({ gut: false });
    expect(x.gruende.some(g => g.art === 'geschafft')).toBe(false);
    expect(x.treue).toBeGreaterThanOrEqual(treue - 2);
  });

  it('Zurücknehmen kostet nichts, nur Brosig hatte dein Wort', () => {
    for (const wer of ['vahrenkamp', 'brosig'] as const) {
      const p = mit({ wirtschaft: wer }), x = ministerVon(p.staaten[0], 'wirtschaft')!, { treue } = x;
      mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
      expect(!!kabinett(p)!.stuehle[0].aufgabe!.uebel).toBe(wer === 'brosig');
      mach(p, { art: 'auftrag', amt: 'wirtschaft', was: null });
      expect(x.treue < treue).toBe(wer === 'brosig');
    }
  });

  it('die Schätzung hängt am Können und nicht an der Laune, und jedes Angebot lässt sich so annehmen, wie es dasteht', () => {
    const monateBis = (wirtschaft: MinisterNr) => { const p = mit({ wirtschaft }); return schaetze(p, p.staaten[0], 'wirtschaft', 'wohnungen').monate; };
    expect(monateBis('vahrenkamp')).toBeLessThan(monateBis('rieblinger'));
    const p = mit();
    laufe(p, 4);
    const x = ministerVon(p.staaten[0], 'wirtschaft')!, vorher = JSON.stringify(angebote(p, p.staaten[0], 'wirtschaft'));
    x.treue = 21;
    expect(JSON.stringify(angebote(p, p.staaten[0], 'wirtschaft'))).toBe(vorher);
    for (const st of kabinett(p)!.stuehle) for (const a of st.angebote) {
      const q = kopie(p);
      expect(a.satz, a.titel).toMatch(/\.$/);
      expect(a.titel + a.text).not.toMatch(/[{}]/);
      mach(q, a.aktion);
      expect(kabinett(q)!.stuehle.find(y => y.amt === st.amt)!.aufgabe).toMatchObject({ was: a.was, titel: a.titel });
    }
  });

  it('die Schätzung hält, was sie sagt: „Das reicht“ gelingt, und wo nichts gelingt, steht es nicht da', () => {
    const versuch = (wirtschaft: MinisterNr, amt: Amt, was: Aufgabe) => {
      const p = mit({ ...VORSCHLAG, wirtschaft }), { urteil, bis } = angebote(p, p.staaten[0], amt).find(a => a.was === was)!;
      mach(p, { art: 'auftrag', amt, was });
      laufe(p, bis + 0.1);
      return `${was} ${urteil}: ${p.staaten[0].kabinett!.buch.some(e => e.art === 'aufgabe' && e.gut) ? 'geschafft' : 'verfehlt'}`;
    };
    expect(versuch('brosig', 'finanzen', 'kasse')).toBe('kasse reicht: geschafft');
    expect(versuch('vahrenkamp', 'wirtschaft', 'gueter')).toBe('gueter reicht: geschafft');
    expect(versuch('brosig', 'wirtschaft', 'wohnungen')).toBe('wohnungen knapp: verfehlt');
  });

  it('Sparen ist geschafft, sobald das Geld da ist, und nach dem ersten halben Jahr verspricht niemand mehr „Das reicht“', () => {
    const p = mit(), [s] = p.staaten, urteil = () => schaetze(p, s, 'finanzen', 'kasse').urteil;
    expect(urteil()).toBe('reicht');
    laufe(p, 7);
    for (const einnahme of [-400, 0, 400]) { s.vormonat.steuern.lohn += einnahme; expect(urteil()).not.toBe('reicht'); }
    mach(p, { art: 'auftrag', amt: 'finanzen', was: 'kasse' });
    s.geld += AUFGABEN.kasse.menge + 60;
    laufe(p, 1);
    expect(s.kabinett!.buch.find(e => e.art === 'aufgabe')).toMatchObject({ amt: 'finanzen', gut: true });
  });

  it('die Aufgabe hat Vorrang: Mit „Räum die Trümmer weg“ räumt jemand in derselben Zeit mehr', () => {
    const geraeumt = (auftrag: boolean): number => { const p = mit({ wirtschaft: 'rieblinger' }, land(1)); if (auftrag) mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' }); laufe(p, 10); return p.staaten[0].zaehler.geraeumt ?? 0; };
    expect(geraeumt(true)).toBeGreaterThan(geraeumt(false));
  });
});

describe('Alt oder neu, die Beraterin und der Regler', () => {
  /** Räumt alle Trümmer weg, damit die Innenstädte frei sind */
  const frei = (p: Partie): void => { for (const [nr, g] of Object.entries(p.gebaeude)) if (g.typ === 'ruine') { p.bebaut[g.feld] = 0; delete p.gebaeude[+nr]; } };

  it('eine Grundsatzfrage statt einer Akte je Stadt, vier Antworten, und danach baut der Minister', () => {
    const p = mit({ wirtschaft: 'brosig' }), [s] = p.staaten;
    frei(p);
    laufe(p, 1);
    // In den ersten Monaten redet niemand über Fassaden.
    expect(entscheidungen(p).filter(e => e.art === 'innenstadt')).toEqual([]);
    laufe(p, STILFRAGE.ab - 1);
    const staedte = offeneStaedte(p).map(x => x.name), fragen = entscheidungen(p).filter(e => e.art === 'innenstadt');
    expect(staedte.length).toBeGreaterThan(1);
    expect(fragen.map(e => e.schluessel)).toEqual(['i-stil']);
    expect(fragen[0].wahlen).toHaveLength(4);
    expect(kabinett(p)!.staedte).toMatchObject({ offen: true, stil: null });
    mach(p, { art: 'stadtvorbehalt', stadt: staedte[0], an: true });
    mach(p, fragen[0].wahlen[1].aktion);
    s.geld = 900; s.vorrat.stein = 400;
    laufe(p, 3, () => { s.geld = 900; s.vorrat.stein = 400; });
    const gebaut = s.kabinett!.buch.filter(e => e.art === 'stadt');
    expect(gebaut.length).toBeGreaterThan(0);
    // Eine im Monat, im bestimmten Stil und nie die vorbehaltene
    expect(new Set(gebaut.map(e => e.monat)).size).toBe(gebaut.length);
    for (const e of gebaut) { expect(e.text).toMatch(/ neu aufgebaut$/); expect(e.text.startsWith(staedte[0])).toBe(false); }
    expect(entscheidungen(p).filter(e => e.art === 'innenstadt').map(e => e.schluessel)).toEqual([`i-${staedte[0]}`]);
  });

  it('mit „Frag mich bei jeder Stadt“, bei Viel und ohne Minister kommt jede Stadt einzeln', () => {
    for (const wie of ['selbst', 'viel', 'leer'] as const) {
      const p = wie === 'leer' ? mit({ finanzen: 'oelkers' }) : mit({ wirtschaft: 'brosig' });
      laufe(p, 1);
      frei(p);
      if (wie === 'selbst') mach(p, { art: 'stadtfrage', stil: 'selbst' });
      if (wie === 'viel') mach(p, { art: 'mitreden', wie: 'viel' });
      expect(entscheidungen(p).filter(e => e.art === 'innenstadt').map(e => e.schluessel), wie).toEqual(offeneStaedte(p).map(x => `i-${x.name}`));
    }
  });

  it('die Beraterin schweigt zu dem, was ein Minister übernimmt, und meldet sich nur, wenn es eilt und er nicht kann', () => {
    const p = mit(), [s] = p.staaten;
    laufe(p, 3);
    const alle = landrat(p), rest = nochDeine(s, alle);
    expect(rest.every(v => amtVon(v.aktion) === null || v.dringend)).toBe(true);
    const muede = { ...alle[0], aktion: { art: 'bauen', typ: 'bauernhof', feld: 0 }, dringend: true, kosten: {}, geld: 0 } as (typeof alle)[number], x = ministerVon(s, 'wirtschaft')!;
    x.kraft = 0;
    expect(nochDeine(s, [muede])).toHaveLength(1);
    x.kraft = KRAFT.speicher;
    expect(nochDeine(s, [muede])).toHaveLength(0);
    mach(p, { art: 'abgabe', amt: 'wirtschaft', wie: 'ichSelbst' });
    expect(nochDeine(s, [muede])).toHaveLength(1);
    delete s.kabinett;
    expect(nochDeine(s, alle)).toBe(alle);
  });

  it('mit Ministern fragt niemand mehr nach einem Landesziel', () => {
    const p = land(), q = mit();
    for (const x of [p, q]) laufe(x, 3);
    expect(entscheidungen(p).some(e => e.art === 'ziel')).toBe(true);
    expect(entscheidungen(q).some(e => e.art === 'ziel')).toBe(false);
  });

  it('der Regler gilt für neue Stühle: Bei Viel fragen sie erst, sonst machen sie', () => {
    for (const [wie, abgabe] of [['wenig', 'machDu'], ['normal', 'machDu'], ['viel', 'fragMich']] as const) {
      const p = land();
      mach(p, { art: 'mitreden', wie });
      mit(VORSCHLAG, p);
      expect(ministerVon(p.staaten[0], 'finanzen')!.abgabe, wie).toBe(abgabe);
      expect(kabinett(p)!.regler.find(r => r.an)!.wie).toBe(wie);
    }
  });
});

describe('Die Ansicht', () => {
  it('ändert nie die Partie, und jeder Knopf darin ist ein gültiger Befehl', () => {
    const p = mit();
    for (let i = 0; i < 4; i++) {
      laufe(p, 3);
      const vorher = alsText(p), k = kabinett(p)!;
      expect(alsText(p)).toBe(vorher);
      const knoepfe: (Aktion | null)[] = [...k.regler.map(r => r.aktion), ...k.stuehle.flatMap(x => [...x.stufen.map(y => y.aktion), ...x.richtlinien.map(y => y.aktion), ...x.angebote.map(y => y.aktion), x.entlassen, x.aufgabe?.zurueck ?? null]), ...k.staedte.behalten.map(y => y.aktion), k.akte?.aktion ?? null];
      for (const a of knoepfe) if (a) expect(grund(kopie(p), a), JSON.stringify(a)).toBe('geht');
    }
  });

  it('Lagebericht: alle drei Monate, höchstens drei Zeilen, und erst kommt jeder einmal zu Wort', () => {
    const p = mit(), nummern: number[] = [];
    laufe(p, 2);
    expect(kabinett(p)!.bericht).toBeNull();
    for (let i = 0; i < 10; i++) {
      laufe(p, 1);
      const b = kabinett(p)!.bericht!;
      nummern.push(b.nr);
      expect(b.zeilen.length).toBeGreaterThan(0);
      // Jeder kommt einmal vor, nie zweimal.
      expect(new Set(b.zeilen.map(z => z.amt)).size).toBe(b.zeilen.length);
      expect(b.alles.reduce((n, x) => n + x.punkte.length, 0)).toBeGreaterThanOrEqual(b.zeilen.length);
      expect(b.zeilen.length).toBeLessThanOrEqual(3);
      // Der Name steht schon davor, und nach dem Doppelpunkt kommt kein zweiter.
      for (const z of b.zeilen) { expect(z.text).toMatch(/[.!?“]$/); expect(z.text).not.toMatch(/[–—{}]|^(Brosig|Klinkhammer|Lüttjohann)|^(Geschafft|Räum[^“]*):/); }
    }
    expect(nummern).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
  });

  it('bei jeder Person passen Geheimnis und Bedingung in die Karte, und das Geheimnis kommt nach einem halben Jahr heraus', () => {
    for (const wer of MINISTERLISTE) {
      const { amt } = MINISTER[wer], p = mit({ [amt]: wer }), sicht = () => kabinett(p)!.stuehle.find(x => x.amt === amt)!;
      expect(sicht().geheimnis, wer).toBeNull();
      expect(sicht().bedingung!.text, wer).toBeTruthy();
      expect(sicht().beimEntlassen.length, wer).toBeGreaterThan(1);
      const x = ministerVon(p.staaten[0], amt)!;
      x.seit = -TREUE.geheimnis - 2 * TREUE.geheimnisAbstand;
      laufe(p, 1);
      expect(sicht().geheimnis!.text, wer).not.toMatch(/[{}]/);
    }
  });

  it('was gerade drückt, steht vorn und heißt auch so: Hunger, volle Kasse, dein Wort', () => {
    const p = mit(), [s] = p.staaten, stuhl = (amt: Amt) => kabinett(p)!.stuehle.find(x => x.amt === amt)!, wichtig = (amt: Amt) => stuhl(amt).angebote.filter(a => a.wichtig).map(a => a.was);
    laufe(p, 7);
    s.geld = 60; s.hunger = 0.1;
    expect(stuhl('wirtschaft').angebote[0]).toMatchObject({ was: 'brot', wichtig: true });
    expect(wichtig('finanzen')).not.toContain('steuernRunter');
    s.hunger = 0; s.geld = 3000;
    expect(wichtig('finanzen')).toContain('steuernRunter');
    // Jede Aufgabe sagt vorher, was sie bringt.
    for (const x of kabinett(p)!.stuehle) for (const a of x.angebote) expect(a.bringt, a.was).toMatch(/Stimmung \+\d(,\d)? im.*Treue \+\d/);
  });

  it('dein Wort steht auf der Karte dessen, der es halten kann, und fünf Monate vor Schluss erinnert er daran', () => {
    const p = mit({ wirtschaft: 'brosig', finanzen: 'oelkers' }), [s] = p.staaten, stuhl = () => kabinett(p)!.stuehle[0];
    s.politik.versprechen = { was: 'truemmer', bis: 12, stand: 0, wahl: false };
    expect(stuhl().wort).toMatchObject({ nochMonate: 12, erfuellt: false });
    expect(kabinett(p)!.stuehle[1].wort).toBeNull();
    expect(kabinett(p)!.blase?.schluessel ?? '').not.toMatch(/^wort/);
    s.kabinett!.staedte.stil = 'frei';
    p.takt = 8 * schritteProMonat(p);
    expect(kabinett(p)!.blase).toMatchObject({ amt: 'wirtschaft', schluessel: expect.stringMatching(/^wort/), text: expect.stringContaining('noch 4 Monate') });
  });

  it('geht die Kasse zur Neige, sagt es, wer sie hat, und unten am Tisch steht dann nicht, alles laufe', () => {
    const p = mit({ wirtschaft: 'brosig', finanzen: 'klinkhammer' }), [s] = p.staaten;
    laufe(p, 4);
    s.kabinett!.staedte.stil = 'frei';
    expect(kabinett(p)!.blase?.schluessel).not.toBe('kasse');
    s.geld = 20;
    for (const n of ['nahrung', 'kohle'] as const) s.vorrat[n] = 900;
    s.vormonat.ausgaben.gesetze = 400;
    const k = kabinett(p)!;
    expect(k.blase).toMatchObject({ amt: 'finanzen', schluessel: 'kasse', knoepfe: [{ aktion: 'haushalt' }, { aktion: 'weg' }] });
    expect(k.drueckt).toMatch(/Kasse/);
  });

  it('solange oben eine Ampel rot ist, steht unten am Tisch nie, alles laufe', () => {
    const p = mit(VORSCHLAG);
    let rot = 0;
    for (let i = 0; i < 24; i++) {
      laufe(p, 1);
      if (!ampel(p).some(a => a.zustand === 'schlecht')) continue;
      rot++;
      expect(kabinett(p)!.drueckt, datum(monat(p))).toBeTruthy();
    }
    expect(rot).toBeGreaterThan(0);
  });

  it('bringt ein Minister ein Gesetz ein, steht da, was es kostet, und ein Klick zieht es zurück', () => {
    const p = mit({ ...VORSCHLAG, inneres: 'reuschling' }), [s] = p.staaten;
    s.kabinett!.staedte.stil = 'frei';
    for (let i = 0; i < 20 && !s.politik.antrag; i++) laufe(p, 1);
    expect(s.politik.antrag).toBeTruthy();
    const { blase } = kabinett(p)!;
    expect(blase).toMatchObject({ amt: 'inneres', schluessel: expect.stringMatching(/^gesetz/), text: expect.stringContaining('Gesetz eingebracht'), knoepfe: [{ aktion: 'weg' }, { aktion: { art: 'zurueckziehen' } }] });
    mach(p, blase!.knoepfe[1].aktion as Aktion);
    expect(s.politik.antrag).toBeNull();
  });

  it('wer gerade nicht weiterkommt, sagt warum', () => {
    const p = mit(), x = ministerVon(p.staaten[0], 'wirtschaft')!, warum = () => kabinett(p)!.stuehle[0].aufgabe!.hindernis;
    mach(p, { art: 'auftrag', amt: 'wirtschaft', was: 'raeumen' });
    expect(warum()).toBeNull();
    x.klamm = 1;
    expect(warum()).toMatch(/Geld/);
    x.klamm = 0;
    mach(p, { art: 'abgabe', amt: 'wirtschaft', wie: 'ichSelbst' });
    expect(warum()).toBeTruthy();
  });

  it('über die Schnittstelle geht alles ohne Umweg', () => {
    const spiel = neuesSpiel(7);
    for (const v of spiel.kabinett()!.vorschlag) expect(spiel.befehl(v.aktion).ok).toBe(true);
    expect(spiel.kabinett()!.stuehle.map(x => x.person)).toEqual(AMTLISTE.map(a => VORSCHLAG[a]));
    expect(spiel.kabinett()!.vorschlag).toEqual([]);
  });
});
