import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { angebote, ministerfrage } from '../src/oberflaeche/buero/ministerteile';
import { Berater, deins, ratsamt } from '../src/oberflaeche/berater';
import { Kabinettsleiste } from '../src/oberflaeche/leiste';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { Schonfrist } from '../src/oberflaeche/dom';
import { arme, koerper, ministerbild } from '../src/oberflaeche/minister';
import { PLATZ, tischbild } from '../src/oberflaeche/buero/tischbild';
import { AEMTER, AMTLISTE, BEWERBER, MINISTER, MINISTERLISTE, neuesSpiel, type Befehl, type Blase, type Kabinettsansicht, type Spiel } from '../src/schnittstelle';
import { kabinett } from '../src/kabinettsicht';
import { fuehreAus, monat, schritt, type Partie } from '../src/logik';
import { mithilfe, sorge } from '../src/sorgensicht';
import { HEIMAT, STREIT } from '../src/werte/krieg';
import { STREITRAT, STREITSTIMMEN } from '../src/werte/streittexte';
import { mitArmee, spieleWeg } from './nachhallhilfen';
import { Element, seite } from './seite';

beforeEach(() => { vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); vi.stubGlobal('window', { addEventListener: () => {} }); });
const neu = (): Spiel => { const s = neuesSpiel(7); s.befehl({ art: 'mitreden', wie: 'normal' }); return s; };
const lies = (datei: string): string => readFileSync(new URL(`../src/${datei}`, import.meta.url), 'utf8');

it('fängt den Doppelklick ab, aber keinen Klick an anderer Stelle', () => {
  let druck = (_: { clientX: number; clientY: number }): void => {}, jetzt = 0;
  vi.stubGlobal('window', { addEventListener: (_: string, f: typeof druck) => { druck = f; } });
  const uhr = vi.spyOn(performance, 'now').mockImplementation(() => jetzt), frist = new Schonfrist(700);
  expect(frist.gilt).toBe(false);
  druck({ clientX: 300, clientY: 200 }); frist.beginne();
  jetzt = 150; druck({ clientX: 304, clientY: 198 }); expect(frist.gilt, 'zweiter Klick eines Doppelklicks').toBe(true);
  druck({ clientX: 300, clientY: 520 }); expect(frist.gilt, 'Klick auf einen anderen Knopf').toBe(false);
  druck({ clientX: 300, clientY: 200 }); jetzt = 699; expect(frist.gilt).toBe(true);
  jetzt = 700; expect(frist.gilt).toBe(false);
  uhr.mockRestore();
});

describe('Neun Gesichter', () => {
  it('jede Miene sieht anders aus, und nichts Halbes steht darin', () => {
    for (const w of MINISTERLISTE) {
      const mienen = (['gut', 'ruhig', 'schlecht'] as const).map(l => koerper(w, l) + arme(w, l));
      expect(new Set(mienen).size, w).toBe(3);
      for (const x of mienen) expect(x).not.toMatch(/undefined|NaN|null/);
    }
    expect(new Set(MINISTERLISTE.map(w => koerper(w, 'ruhig'))).size).toBe(MINISTERLISTE.length);
  });

  it('ein kleines Bild wird nur neu gezeichnet, wenn sich Kopf oder Laune ändern', () => {
    const fest = (l: 'gut' | 'schlecht') => ministerbild('brosig', l).getAttribute('data-fest');
    expect(fest('gut')).toBe(fest('gut'));
    expect(fest('gut')).not.toBe(fest('schlecht'));
  });

  it('am Tisch steht je Amt ein Stuhl mit Namensschild', () => {
    expect(PLATZ).toHaveLength(AMTLISTE.length);
    const bild = tischbild(AMTLISTE.map(a => ({ name: AEMTER[a].name, wer: null, laune: 'ruhig' as const })), 0, false, 'leer') as unknown as Element;
    expect(bild.getAttribute('aria-label')).toBe('leer');
    expect(bild.alle('kb-stuhl')).toHaveLength(3);
  });
});

describe('Der erste Auftritt', () => {
  it('bringt je Stuhl drei Bewerber, die sich vorstellen können', () => {
    const k = neu().kabinett()!;
    for (const s of k.stuehle) { expect(s.bewerber).toHaveLength(3); for (const b of s.bewerber) { expect(MINISTER[b.wer].amt).toBe(s.amt); expect(BEWERBER[b.wer].elsbeth.length).toBeGreaterThan(10); } }
    expect(k.vorschlag.map(v => v.amt)).toEqual(AMTLISTE);
  });

  it('„Such du alle drei aus“ besetzt mit einem Klick jeden Stuhl', () => {
    const s = neu();
    for (const v of s.kabinett()!.vorschlag) expect(s.befehl(v.aktion).ok).toBe(true);
    expect(s.kabinett()!.stuehle.every(x => x.person)).toBe(true);
    expect(s.kabinett()!.vorschlag).toEqual([]);
  });

  it('wer sich vor dem ersten Tag umentscheidet, steht da wie jemand, der gleich so gewählt hat', () => {
    const [erst, dann] = MINISTERLISTE.filter(w => MINISTER[w].amt === 'finanzen'), aufbau: Befehl = { art: 'ernenne', amt: 'wirtschaft', wer: 'brosig' }, um = neu(), gleich = neu(), anfang = um.speichern();
    um.befehl(aufbau); um.befehl({ art: 'ernenne', amt: 'finanzen', wer: erst });
    um.laden(anfang);
    for (const s of [um, gleich]) { s.befehl({ art: 'pause', an: false }); s.befehl(aufbau); s.befehl({ art: 'ernenne', amt: 'finanzen', wer: dann }); }
    expect(um.speichern()).toBe(gleich.speichern());
  });
});

describe('Elsbeth schweigt, wo jemand sitzt', () => {
  it('kennt zu jedem Rat das Amt', () => {
    expect(ratsamt({ ziel: { art: 'bauen', typ: 'wohnhaus', feld: 3 }, aktion: null } as never)).toBe('wirtschaft');
    expect(ratsamt({ ziel: null, aktion: { art: 'steuer' } } as never)).toBe('finanzen');
    expect(ratsamt({ ziel: { art: 'staat', reiter: 'parlament' }, aktion: null } as never)).toBe('inneres');
  });

  it('taucht unter dem Pausenmenü nicht mit etwas wieder auf, das schon erledigt ist', () => {
    const spiel = neu();
    for (const v of spiel.kabinett()!.vorschlag) spiel.befehl(v.aktion);
    spiel.vergehe(0.1);
    const l = { lage: spiel.lage(), spiel, kabinett: spiel.kabinett(), mitreden: 'normal', entlastet: true, gedaempft: true, einstellungen: { berater: true }, ende: { offen: false }, menue: { offen: false }, verdeckt: false, satire: { spruch: null }, schlange: { bitte: () => 'ja' }, offeneFragen: () => [] };
    const b = new Berater(l as unknown as Leitstand), kasten = b.kasten as unknown as Element;
    b.aktualisiere();
    expect([kasten.hidden, kasten.text.includes('Einführung beenden')]).toEqual([false, true]);
    kasten.alle('schluss')[0].melde('click');
    expect(kasten.hidden).toBe(true);
    l.menue.offen = true;
    b.aktualisiere();
    expect(kasten.hidden).toBe(true);
  });

  it('spricht für leere Stühle und für „Ich selbst“', () => {
    const s = neu();
    expect(AMTLISTE.every(a => deins(s.kabinett(), a))).toBe(true);
    s.befehl({ art: 'ernenne', amt: 'finanzen', wer: 'klinkhammer' });
    expect(deins(s.kabinett(), 'finanzen')).toBe(false);
    s.befehl({ art: 'abgabe', amt: 'finanzen', wie: 'ichSelbst' });
    expect(deins(s.kabinett(), 'finanzen')).toBe(true);
  });
});

describe('Aufgaben und Fragen', () => {
  const besetzt = (): Kabinettsansicht => { const s = neu(); for (const v of s.kabinett()!.vorschlag) s.befehl(v.aktion); return s.kabinett()!; };

  it('zeigt drei Aufgaben und den Rest auf Wunsch, jede mit Urteil und einem Klick', () => {
    const s = besetzt().stuehle[0], getan: Befehl[] = [], mehr = vi.fn();
    expect(s.angebote.length).toBeGreaterThan(3);
    const kurz = angebote(s, b => { getan.push(b); }, '', mehr) as unknown as Element, alle = angebote(s, () => {}) as unknown as Element;
    expect(kurz.alle('button')).toHaveLength(4);
    expect(alle.alle('button')).toHaveLength(s.angebote.length);
    kurz.alle('button')[0].onclick!();
    kurz.alle('button')[3].onclick!();
    expect(getan).toEqual([s.angebote[0].aktion]);
    expect(mehr).toHaveBeenCalledOnce();
  });

  it('fragt mit Fragezeichen, was, warum und was es kostet', () => {
    const s = { ...besetzt().stuehle[1], frage: { text: 'Stein verkaufen', grund: 'Das Lager ist voll.', geld: 12, ja: { art: 'ministerfrage', amt: 'finanzen', ja: true }, nein: { art: 'ministerfrage', amt: 'finanzen', ja: false } } as const };
    expect((ministerfrage(s, () => {}) as unknown as Element).text).toMatch(/Stein verkaufen\? .*Das Lager ist voll\..*etwa 12 Geld/i);
  });

  /** Gerade so viel Leitstand, dass die Leiste daneben stehen kann */
  const leiste = (k: Kabinettsansicht, fuehrtEin = false) => {
    const wurzel = new Element('div'), befehle: Befehl[] = [], monat = { monat: 0 };
    const l = { wurzel, kabinett: k, lage: { startwert: 1, ende: null, zeit: monat }, berater: { kasten: new Element('aside'), fuehrtEin }, ende: { offen: false }, akte: { offen: false }, menue: { offen: false }, streit: { deckt: false }, krieg: { deckt: false, an: false }, fensterOffen: false, get verdeckt() { return this.fensterOffen || this.streit.deckt || this.krieg.deckt; }, auswahl: 0, bauTyp: null, schlange: { bitte: () => 'ja' }, waehle: () => {}, tue: (b: Befehl) => { befehle.push(b); return { ok: true }; }, staat: { schlageAuf: vi.fn(), zeigeAmt: vi.fn() }, spiel: { entscheidungen: () => [] } };
    const x = new Kabinettsleiste(l as unknown as Leitstand), blase = (): Element => wurzel.alle('kl-blase')[0];
    return { x, l, befehle, monat, blase, da: () => { x.aktualisiere(); return x.spricht; } };
  };
  const mit = (blase: Blase | null): Kabinettsansicht => ({ ...besetzt(), blase });
  const hinweis: Blase = { amt: 'finanzen', schluessel: 'wartet:finanzen', text: 'Ich habe seit 6 Monaten keine Aufgabe.', knoepfe: [{ text: 'Zum Tisch', aktion: 'tisch' }, { text: 'Später', aktion: 'weg' }] };

  it('ein weggeklickter Hinweis ruht ein halbes Jahr, auch wenn sich darin die Zahl ändert', () => {
    const p = leiste(mit(hinweis));
    expect(p.da()).toBe(true);
    p.blase().alle('button')[1].onclick!();
    expect(p.da()).toBe(false);
    p.monat.monat = 3;
    p.l.kabinett = mit({ ...hinweis, text: 'Ich habe seit 9 Monaten keine Aufgabe.' });
    expect(p.da()).toBe(false);
    p.monat.monat = 6;
    expect(p.da()).toBe(true);
  });

  it('ein Blatt des Streits legt den Ministerzettel nur beiseite, und neben ihm steht keine Blase', () => {
    const p = leiste(mit(hinweis)); p.x.oeffne('inneres'); p.x.aktualisiere(); expect([p.x.offen, p.x.spricht]).toEqual(['inneres', true]);
    p.l.streit.deckt = true; expect([p.da(), p.x.offen]).toEqual([false, null]); p.x.aktualisiere();
    p.l.streit.deckt = false; expect([p.da(), p.x.offen]).toEqual([true, 'inneres']);
    // Ein Fenster schließt ihn wie immer ganz, auch wenn danach noch ein Blatt liegt.
    p.l.fensterOffen = true; p.x.aktualisiere(); p.l.streit.deckt = true; p.l.fensterOffen = false; p.x.aktualisiere(); p.l.streit.deckt = false; p.x.aktualisiere(); expect(p.x.offen).toBeNull();
    // Wird aus dem Blatt ein Krieg, bleibt er zu.
    p.x.oeffne('inneres'); p.l.streit.deckt = true; p.x.aktualisiere(); p.l.streit.deckt = false; p.l.krieg.an = true; p.x.aktualisiere(); p.l.krieg.an = false; p.x.aktualisiere(); expect(p.x.offen).toBeNull();
  });
  it('ohne Frist schrumpft die Blase nach einem Monat zu einem Zeichen am Gesicht, und ein Klick darauf holt sie zurück', () => {
    const p = leiste(mit(hinweis)), zeichen = (): Element[] => p.l.wurzel.alle('kl-ruf').filter(x => x.text === '!');
    p.monat.monat = 1;
    expect([p.da(), zeichen().length]).toEqual([true, 0]);
    p.monat.monat = 2;
    expect(p.da()).toBe(true);
    p.monat.monat = 3;
    expect([p.da(), zeichen().length, p.x.offen]).toEqual([false, 1, null]);
    p.l.wurzel.alle('kl-kopf').find(x => x.text.includes('!'))!.onclick!();
    expect([p.da(), zeichen().length, p.x.offen]).toEqual([true, 0, null]);
    // Was eine Frist hat, bleibt stehen.
    const f = leiste(mit({ ...hinweis, schluessel: 'wort:Brot' }));
    f.da(); f.monat.monat = 5;
    expect(f.da()).toBe(true);
  });

  it('„Nächste Aufgabe“ klappt gleich den richtigen Kopf auf', () => {
    const p = leiste(mit({ amt: 'inneres', schluessel: 'fertig', text: 'Der Fall ist abgeschlossen. Geschafft: Gewinn sie zurück.', knoepfe: [{ text: 'Nächste Aufgabe', aktion: 'aufgabe' }, { text: 'Später', aktion: 'weg' }] }));
    expect(p.da()).toBe(true);
    p.blase().alle('button')[0].onclick!();
    expect(p.x.offen).toBe('inneres');
    expect(p.befehle).toEqual([]);
    expect(p.da()).toBe(false);
  });

  it('eine Frist mit Gesetz führt gleich zu den Gesetzen', () => {
    const p = leiste(mit({ amt: 'finanzen', schluessel: 'abgemacht', text: '„In zwölf Monaten gibt es die Volksrente.“ Dafür bleiben noch 3 Monate.', ziel: { gesetz: 'rente', stufe: 1 }, knoepfe: [{ text: 'Zu den Gesetzen', aktion: 'gesetze' }, { text: 'Später', aktion: 'weg' }] })), auf: unknown[] = [];
    Object.assign(p.l, { staat: { schlageAuf: (...r: unknown[]) => { auf.push(...r); } } });
    expect(p.da()).toBe(true);
    p.blase().alle('button')[0].onclick!();
    expect(auf).toEqual(['gesetze', { gesetz: 'rente', stufe: 1 }]);
  });

  it('„Alt oder neu?“ wartet die Einführung ab, ein drohender Rücktritt nicht', () => {
    const k = besetzt(), wahlen = k.staedte.wahlen.map(w => ({ text: w.name, aktion: w.aktion }));
    expect(leiste({ ...k, staedte: { ...k.staedte, offen: true }, blase: { amt: 'wirtschaft', schluessel: 'stadt', text: 'Alt oder neu?', knoepfe: wahlen } }, true).da()).toBe(false);
    expect(leiste(mit(hinweis), true).da()).toBe(true);
  });

  it('dieselbe Frage steht nie zweimal da', () => {
    const p = leiste(mit({ amt: 'finanzen', schluessel: 'Stein verkaufen', text: 'Stein verkaufen?', knoepfe: [{ text: 'Mach das', aktion: { art: 'ministerfrage', amt: 'finanzen', ja: true } }] }));
    expect(p.da()).toBe(true);
    p.x.offen = 'finanzen';
    expect(p.da()).toBe(false);
    p.x.offen = 'inneres';
    expect(p.da()).toBe(true);
    p.blase().alle('button')[0].onclick!();
    expect(p.befehle).toEqual([{ art: 'ministerfrage', amt: 'finanzen', ja: true }]);
  });
});

/** Brief auf dem Stuhl und Zeile am Wahlabend hängen an diesen Worten im Buch und in der Chronik. */
it('Rücktritt und geschaffte Aufgabe heißen so, wie die Oberfläche sie sucht', () => {
  expect(lies('logik/kabinett.ts') + lies('logik/treue.ts')).toContain(' wirft hin.`');
  expect(lies('kabinettsicht.ts')).toContain('wirft hin.');
  expect(lies('logik/auftraege.ts')).toContain(' hat es geschafft: ');
  expect(lies('oberflaeche/ende.ts')).toContain("' hat es geschafft: '");
});

describe('Streit und Heimkehr am Kabinettstisch', () => {
  /** Ohne alles, was vorher dran wäre: offene Fragen, Ärger, Abmachungen und leere Kasse */
  const nurStreit = (p: Partie): Blase | null => { const q = JSON.parse(JSON.stringify(p)) as Partie, [s] = q.staaten; s.geld = 9000; s.politik.antrag = null; s.kabinett!.buch = []; for (const x of Object.values(s.kabinett!.stuehle)) if (x) { x.frage = null; x.treue = 90; x.abgabe = 'ichSelbst'; } return kabinett(q)!.blase; };
  const gespannt = (): Partie => spieleWeg(mitArmee(), 'krieg', 0, () => {}, q => q.krieg?.vorlauf?.stufe === 'spannung'), weiter = (p: Partie, monate: number): Partie => { for (let i = 0; i < monate * 96; i++) { p.staaten[0].geld = 500; schritt(p); } return p; };
  const setze = (p: Partie, amt: 'inneres' | 'wirtschaft', wer: string): void => { p.staaten[0].kabinett!.stuehle[amt]!.wer = wer as never; };
  it('Inneres zeigt zwei Monate lang auf die Schranke, wenn du forderst, und nur, wenn dort jemand sitzt', () => {
    const p = gespannt();
    for (const wer of ['reuschling', 'luettjohann', 'wershoven'] as const) { setze(p, 'inneres', wer); expect(nurStreit(p), wer).toEqual({ amt: 'inneres', schluessel: 'streit', text: STREITSTIMMEN[wer].spannung, knoepfe: [{ text: 'Ansehen', aktion: 'streit' }, { text: 'Später', aktion: 'weg' }] }); }
    const leer = JSON.parse(JSON.stringify(p)) as Partie; leer.staaten[0].kabinett!.stuehle.inneres = null as never; expect(nurStreit(leer)?.schluessel).not.toBe('streit');
    const redet = JSON.parse(JSON.stringify(p)) as Partie; expect(fuehreAus(redet, 0, { art: 'krieg', befehl: { art: 'kurs', kurs: 'reden' } }).ok).toBe(true); expect(nurStreit(redet)?.schluessel).not.toBe('streit');
    expect(nurStreit(weiter(p, 1))?.schluessel).toBe('streit'); expect(nurStreit(weiter(p, 1))?.schluessel).not.toBe('streit');
  });
  it('Wirtschaft sagt es, wenn die Verwundeten daheim sind, im selben Monat und im nächsten', () => {
    const p = spieleWeg(mitArmee(), 'krieg', 0), heim = p.krieg!.ende!.heimkehrer[0].monat; expect(heim).toBe(p.krieg!.ende!.monat + HEIMAT.verwundete);
    const da: number[] = []; while (monat(p) < heim + 3) { weiter(p, 1); for (const wer of ['vahrenkamp', 'brosig', 'rieblinger'] as const) { setze(p, 'wirtschaft', wer); const b = nurStreit(p); if (b?.schluessel === 'heimkehr') { da.push(monat(p)); expect(b).toMatchObject({ amt: 'wirtschaft', text: STREITSTIMMEN[wer].heim.replace('{n}', String(HEIMAT.suchende)), knoepfe: [{ text: 'Gut', aktion: 'weg' }] }); } } }
    expect(da).toEqual([heim, heim, heim, heim + 1, heim + 1, heim + 1]);
  });
  it('die Beraterin rät zum Fordern, wenn eine neue Division es möglich macht, und nie neben etwas Dringendem', () => {
    const p = spieleWeg(mitArmee(), 'uebergabe', 0, () => {}, q => q.staaten[0].wehr!.divisionen === STREIT.hoechstens / 5), x = sorge(p)!;
    expect(x).toEqual({ titel: STREITRAT.titel, text: expect.stringMatching(/hast du \d+ Verbände\. Mit Reservisten sind es \d+/), knopf: STREITRAT.knopf, eilt: false, zuerst: false, ziel: { art: 'streit' }, wert: null, gleich: null, dein: true }); expect(mithilfe(p, x, [])).toBeNull();
    const not = JSON.parse(JSON.stringify(p)) as Partie; not.staaten[0].vorrat.nahrung = 0; not.staaten[0].hunger = 0.6; expect(sorge(not)).toMatchObject({ wert: 'versorgung', eilt: true });
    const ohne = JSON.parse(JSON.stringify(p)) as Partie; delete ohne.krieg; expect(sorge(ohne)?.ziel?.art).not.toBe('streit');
    expect(sorge(weiter(p, 2))?.ziel?.art).not.toBe('streit');
  });
});
