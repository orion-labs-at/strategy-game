import { afterEach, describe, expect, it, vi } from 'vitest';
import { alsText, ausText, fuehreAus, haltungen, landesgruende, landrat, ministerVon, monat, schritt, schritteProMonat, wahlversprechen, offenesWort, prognose, teuerster, ursachen, wahlstand, wunschpreis, type Partie, type Staat } from '../src/logik';
import { antreten } from '../src/logik/amtszeit';
import { fragtNebenbei, kabinettWoche, vorhaben } from '../src/logik/kabinett';
import { besterAntrag } from '../src/logik/landrat';
import { fuehle } from '../src/logik/stimmung';
import { treueMonat } from '../src/logik/treue';
import { waehle } from '../src/logik/wahl';
import { weltmarktMonat } from '../src/logik/weltmarkt';
import { Berater } from '../src/oberflaeche/berater';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { notlagen } from '../src/oberflaeche/notlage';
import { neuesSpiel } from '../src/schnittstelle';
import { mithilfe, sorge } from '../src/sorgensicht';
import { kabinett } from '../src/kabinettsicht';
import { amtszeit } from '../src/amtszeitsicht';
import { ampel, wahlabend, warum, zeitleiste } from '../src/lagesicht';
import { handelsansicht, landberatung } from '../src/weltsicht';
import { WERKREGEL, WERKTEXTE, WUNSCH } from '../src/werte/amtszeit';
import { EREIGNISLISTE, ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { MELDUNG } from '../src/werte/kabinetttexte';
import { GESETZLISTE, WAHL } from '../src/werte/politik';
import { LANDRAT, SORGE, VORAUS } from '../src/werte/rat';
import { STEUERREGEL, steuerwerte } from '../src/werte/steuern';
import { klicke, regiere, westpartie } from './amtszeithilfen';
import { setzeStimmung } from './hilfen';
import { Element, seite } from './seite';
import { punkteText } from '../src/werte/themen';

/* Eine Niederlage sieht man kommen: wegen eines gebrochenen Worts, auf lange Sicht und beim Umsturz. */

const VORHER = alsText(regiere(westpartie(2), 'KB', 26.1)), NACHHER = alsText(regiere(westpartie(2), 'KB', 36.1));
const lade = (text: string): [Partie, Staat] => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return [e.partie, e.partie.staaten[0]]; };
/** Nichts ist knapp, und niemand hält etwas versprochen. */
const satt = (s: Staat): void => { s.geld = 900; s.vorrat.nahrung = s.vorrat.kohle = 900; s.vormonat.steuern.lohn = 300; s.politik.versprechen = null; };

describe('Ein Versprechen, das du gerade brichst', () => {
  it('steht im Wahlstand, bevor es dich die Wahl kostet', () => {
    const [p, s] = lade(VORHER), m = monat(p), q = s.politik;
    satt(s); setzeStimmung(p, 53);
    q.wahl = m + 4; q.versprechen = { was: 'gueter', bis: m + 3, stand: 0, wahl: true }; q.gueter = 0.2;
    expect(offenesWort(p, s)).toMatchObject({ titel: 'Volle Regale', in: 3, kostet: 10 });
    expect(wahlstand(p, s)).toMatchObject({ fehlt: 0, dann: 44, text: 'Wäre heute Wahl, hättest du 53 %. Dein Wort „Volle Regale“ wird in 3 Monaten abgerechnet: gehalten sind es am Wahltag rund 60 %, gebrochen 44 %.', sorge: { art: 'wort', zahl: -10 } });
    expect(sorge(p)).toMatchObject({ eilt: true, titel: 'Versprechen „Volle Regale“: sonst kostet es 10 Punkte bei allen', ziel: { art: 'staat', reiter: 'volk' } });
    // Ist es nach heutigem Stand gehalten, zählt es mit, und niemand muss sich sorgen.
    q.gueter = 0.9; setzeStimmung(p, 45);
    expect([offenesWort(p, s), wahlstand(p, s)!.sorge?.art]).not.toContain('wort');
    expect(wahlstand(p, s)!.text).toMatch(/^Dir fehlen noch 5 Punkte zum Wahlsieg\. Hältst du dein Wort „Volle Regale“, sind es am Wahltag rund \d+ %\.$/);
  });
  it('zählt zu dem dazu, was ohnehin fehlt', () => {
    const [p, s] = lade(VORHER), m = monat(p), q = s.politik;
    satt(s); setzeStimmung(p, 46);
    q.wahl = m + 4; q.versprechen = { was: 'gueter', bis: m + 3, stand: 0, wahl: true }; q.gueter = 0.2;
    expect(wahlstand(p, s)!.text).toBe('Dir fehlen noch 4 Punkte zum Wahlsieg. Dein Wort „Volle Regale“ wird in 3 Monaten abgerechnet: gehalten sind es am Wahltag rund 56 %, gebrochen 40 %.');
  });
});

describe('Der frühe Hinweis nach dem ersten Wahlsieg', () => {
  it('kommt, sobald es heute nicht reichen würde, auch drei Jahre vor der Wahl, und nennt einen Schritt', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 45); s.politik.gueter = 0.2; s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab - 6;
    expect(s.politik.wahl - monat(p)).toBeGreaterThan(WAHL.rueckstandAb);
    expect(wahlstand(p, s)!.text).toMatch(/^Wäre heute Wahl, würdest du verlieren\. Es fehlen 5 Punkte\. Bleibt alles so, sind es in einem Jahr rund \d+ %\.$/);
    expect(wahlstand(p, s)!.sorge).toMatchObject({ art: 'grund', wunsch: 'laeden', hilft: WUNSCH.laeden.hilft });
    const x = s.kabinett!.stuehle?.wirtschaft ?? null;
    if (x) x.aufgabe = null;
    const spiel = neuesSpiel(1);
    expect(spiel.laden(alsText(p))).toEqual({ ok: true });
    const rat = spiel.sorge()!;
    expect(rat).toMatchObject({ eilt: false, knopf: 'Zum Wunschzettel', gleich: { aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'laeden' } } });
    expect(rat.text).toContain('heute 20');
    // Ein Klick, und jemand kümmert sich. Danach steht da, wer.
    expect(spiel.befehl(rat.gleich!.aktion)).toEqual({ ok: true });
    expect([spiel.sorge()!.gleich, spiel.sorge()!.text]).toEqual([null, expect.stringContaining('kümmert sich darum.')]);
  });
  it('führt bei einer zu hohen Steuer dorthin, wo du sie senkst, und bietet es gleich an, wenn die Kasse es trägt', () => {
    const [p, s] = lade(NACHHER), { ueblich } = steuerwerte('verbrauch'), satz = ueblich + STEUERREGEL.schritt;
    satt(s); setzeStimmung(p, 40); s.steuern.verbrauch = satz + STEUERREGEL.schritt; s.steuerAb.verbrauch = 0; s.amtszeit!.erste = monat(p);
    for (const b of s.bezirke) b.suchende = 0;
    expect(wahlstand(p, s)!.sorge).toMatchObject({ art: 'grund', thema: 'brotpreis' });
    expect(sorge(p)).toMatchObject({ ziel: { art: 'staat', reiter: 'steuern', steuer: 'verbrauch' }, knopf: SORGE.steuern, gleich: { text: `Verbrauchsteuer auf ${satz} % senken`, aktion: { art: 'steuer', was: 'verbrauch', satz } } });
    expect(fuehreAus(p, 0, sorge(p)!.gleich!.aktion).ok).toBe(true);
    const senkt = (): boolean => sorge(p)?.gleich?.aktion.art === 'steuer';
    expect(senkt()).toBe(false);
    s.steuerAb.verbrauch = 0; s.geld = LANDRAT.reich;
    expect(senkt()).toBe(false);
  });
  it('lässt bei Wohnungsnot den Minister ran, der gerade nichts tut, und sagt danach, wer sich kümmert', () => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!;
    satt(s); setzeStimmung(p, 40); s.amtszeit!.erste = monat(p); s.steuern.verbrauch = steuerwerte('verbrauch').ueblich; x.aufgabe = null; x.fertig = {};
    for (const b of s.bezirke) b.suchende = 60;
    s.politik.gueter = 0.9;
    expect(wahlstand(p, s)!.sorge).toMatchObject({ art: 'grund', thema: 'wohnungsnot' });
    const rat = sorge(p)!;
    expect(rat.gleich).toMatchObject({ aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'wohnungen' } });
    expect(fuehreAus(p, 0, rat.gleich!.aktion).ok).toBe(true);
    expect([sorge(p)!.gleich, sorge(p)!.text]).toEqual([null, expect.stringContaining('kümmert sich darum.')]);
  });
  it('rät bei Wohnungsnot erst zu vollen Läden, denn mit neuen Häusern kommen neue Kunden', () => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!, wichtig = (): string | undefined => kabinett(p)!.stuehle.find(y => y.amt === 'wirtschaft')!.angebote.find(a => a.wichtig)?.was;
    satt(s); setzeStimmung(p, 40); s.amtszeit!.erste = monat(p); s.steuern.verbrauch = steuerwerte('verbrauch').ueblich; x.aufgabe = null; x.fertig = {};
    for (const b of s.bezirke) b.suchende = 60;
    s.politik.gueter = 0.3;
    expect([wahlstand(p, s)!.sorge?.thema, sorge(p)]).toMatchObject(['wohnungsnot', { text: expect.stringContaining('Erst die Läden, dann die Häuser.'), gleich: { aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'laeden' } } }]);
    expect([wichtig() === 'wohnungen', kabinett(p)!.stuehle.find(y => y.amt === 'wirtschaft')!.angebote.at(-1)!.was]).toEqual([false, 'wohnungen']);
    expect(kabinett(p)!.stuehle.find(y => y.amt === 'wirtschaft')!.angebote.find(a => a.was === 'wohnungen')!.bringt).toContain('neue Kunden');
    // Wer Wohnungen versprochen hat, hält sein Wort. Und mit vollen Läden sind Häuser wieder dran.
    s.politik.versprechen = { was: 'wohnraum', bis: monat(p) + 20, stand: 0, wahl: false }; expect(wichtig()).toBe('wohnungen');
    s.politik.versprechen = null; s.politik.gueter = 0.9;
    expect([wichtig(), sorge(p)!.text.includes('Erst die Läden')]).toEqual(['wohnungen', false]);
  });
  it('führt beim Wunsch nach freien Samstagen gleich zum richtigen Gesetz', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 40); s.amtszeit!.erste = monat(p) - 30; s.politik.gesetze.arbeitszeit = 0; s.politik.gueter = 0.9; for (const b of s.bezirke) b.suchende = 0;
    expect([wahlstand(p, s)!.sorge, sorge(p)]).toMatchObject([{ wunsch: 'freizeit' }, { ziel: { art: 'staat', reiter: 'parlament', gesetz: 'arbeitszeit' }, knopf: SORGE.gesetze }]);
    // Das ist dein Schritt. Liegt ein Gesetz im Parlament, nennt sie den nächsten.
    expect(mithilfe(p, { ...sorge(p)!, gleich: null }, landrat(p))).toBeNull();
    expect(fuehreAus(p, 0, { art: 'antrag', gesetz: 'arbeitszeit', stufe: 1 })).toEqual({ ok: true });
    expect(mithilfe(p, { ...sorge(p)!, gleich: null }, landrat(p))?.grund).toContain('selbst tun');
  });
  it('bringt den freien Samstag bis durchs Parlament: Stimmen zählen, reden, zusagen, und wenn es ruht, der nächste Schritt', () => {
    const [p, s] = lade(NACHHER), q = s.politik, hilfe = () => mithilfe(p, sorge(p)!, landrat(p)), da = () => haltungen(p, s, 'arbeitszeit', q.antrag!.stufe).reduce((n, h) => n + h.ja, 0);
    satt(s); setzeStimmung(p, 40); s.amtszeit!.erste = monat(p) - 30; q.gesetze.arbeitszeit = 0; q.gueter = 0.9; q.redeAb = 0; q.zusagen = []; q.antrag = null; q.gesperrt = {}; for (const b of s.bezirke) b.suchende = 0;
    // Frei: Sie nennt die beste Fassung, für die es reichen kann, und der Knopf führt genau dorthin.
    const frei = sorge(p)!, ziel = frei.ziel as { stufe: number };
    expect(frei).toMatchObject({ dein: true, gleich: null, knopf: SORGE.gesetze, ziel: { gesetz: 'arbeitszeit' } });
    expect(frei.text).toMatch(/reichen heute die Stimmen|reicht es\./);
    expect(fuehreAus(p, 0, { art: 'antrag', gesetz: 'arbeitszeit', stufe: ziel.stufe })).toEqual({ ok: true });
    // Im Parlament: Solange Stimmen fehlen, bringt jeder Klick welche.
    for (let i = 0; i < 4; i++) {
      const rat = sorge(p)!, vorher = da();
      if (!rat.gleich) break;
      expect(rat.text).toMatch(/Das Parlament stimmt in 3 Monaten ab\. Es (fehlt noch eine Stimme|fehlen noch \d+ Stimmen)\./);
      expect(fuehreAus(p, 0, rat.gleich.aktion)).toEqual({ ok: true });
      expect(da()).toBeGreaterThan(vorher);
    }
    expect(sorge(p)!.text).toContain('die Stimmen reichen');
    // Gerade abgestimmt: Ein Jahr lang geht nichts. Dann steht da, bis wann, und was du sonst tun kannst.
    q.antrag = null; q.gesperrt.arbeitszeit = monat(p) + 11;
    expect([sorge(p)!.text, sorge(p)!.dein, hilfe()?.text]).toEqual([expect.stringContaining('erst in 11 Monaten wieder ins Parlament.'), undefined, expect.any(String)]);
  });
  it('hält dich nicht mit einem Gesetz auf, das gerade ruht: Zuerst kommt, was du ändern kannst, das Gesetz steht am Ende', () => {
    const [p, s] = lade(NACHHER), q = s.politik;
    satt(s); setzeStimmung(p, 40); s.amtszeit!.erste = monat(p) - 30; q.gesetze.arbeitszeit = 0; q.gueter = 0.35; q.antrag = null; q.gesperrt = {}; for (const b of s.bezirke) b.suchende = 0;
    const alle = [wahlstand(p, s)!.sorge!, ...wahlstand(p, s)!.weitere];
    expect(alle.map(x => x.zahl)).toEqual([...alle.map(x => x.zahl)].sort((x, y) => x - y));
    // Das Teuerste ist der freie Samstag. Solange er ins Parlament kann, geht es um ihn.
    q.gueter = 0.5;
    expect(wahlstand(p, s)!.sorge!.wunsch).toBe('freizeit');
    expect(sorge(p)).toMatchObject({ ziel: { gesetz: 'arbeitszeit' } });
    q.gesperrt.arbeitszeit = monat(p) + 11;
    const rat = sorge(p)!;
    expect(rat.titel).toContain('Wunsch: volle Läden');
    expect(rat.ziel).not.toMatchObject({ gesetz: 'arbeitszeit' });
    expect(rat.text).toMatch(/Mehr kostet „Wunsch: samstags frei“\. Das darf aber erst in 11 Monaten wieder ins Parlament\.$/);
  });
  it('bietet auch gegen das, was oben rot ist, die passende Aufgabe an', () => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!;
    satt(s); setzeStimmung(p, 75); s.politik.gueter = 0.9; x.aufgabe = null; x.fertig = {};
    expect([wahlstand(p, s), ampel(p).filter(a => a.zustand === 'schlecht').map(a => a.wert)]).toEqual([null, ['arbeit']]);
    expect(sorge(p)).toMatchObject({ wert: 'arbeit', eilt: false, gleich: { aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'arbeit' } } });
  });
  it('nennt kurz vor der Wahl, was noch rechtzeitig wirkt: Häuser werden nicht mehr fertig, eine niedrigere Steuer hilft sofort', () => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!, { ueblich } = steuerwerte('verbrauch');
    satt(s); setzeStimmung(p, 46); s.amtszeit!.erste = monat(p); s.politik.wahl = monat(p) + 1; s.geld = LANDRAT.reich + 100; x.aufgabe = null;
    // Sonst senkt die Finanzministerin sie von selbst.
    delete s.kabinett!.stuehle.finanzen;
    s.steuern.verbrauch = ueblich + STEUERREGEL.schritt; s.steuerAb.verbrauch = 0; for (const b of s.bezirke) b.suchende = 60;
    expect(wahlstand(p, s)!.sorge).toMatchObject({ art: 'grund', thema: 'wohnungsnot' });
    const rat = sorge(p)!;
    expect(rat).toMatchObject({ eilt: true, text: expect.stringContaining('hilft eine niedrigere Steuer schneller'), gleich: { aktion: { art: 'steuer', was: 'verbrauch', satz: ueblich } } });
    const wahl = (hilft: boolean): number => { const [q, t] = lade(alsText(p)); if (hilft) fuehreAus(q, 0, rat.gleich!.aktion); const alt = t.politik.letzteWahl; while (t.politik.letzteWahl === alt) schritt(q); return t.politik.letzteWahl!.anteil; };
    expect(wahl(true)).toBeGreaterThan(wahl(false) + 1);
    // Lange vor der Wahl geht es um die Häuser.
    s.politik.wahl = monat(p) + 30;
    expect(sorge(p)!.text).not.toContain('schneller');
  });
  it('kommt auch, wenn es heute reicht, aber so nicht bleibt', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 54); s.politik.gueter = 0.1; s.amtszeit!.erste = monat(p);
    for (const b of s.bezirke) b.nachhall = [{ text: 'Wahlsieg', wert: { arbeiter: 3, bauern: 3, unternehmer: 3 } }];
    const { dann, gruende } = prognose(p, s, 12), stand = wahlstand(p, s)!;
    expect(dann).toBeLessThan(WAHL.noetig);
    expect(stand.text).toBe(`Wäre heute Wahl, hättest du 54 %. Bleibt alles so, sind es in einem Jahr rund ${stand.dann} %.`);
    expect(gruende[0].zahl).toBeLessThan(0);
    expect(sorge(p)!.titel).toMatch(/^Das kostet uns bald /);
  });
  it('bleibt vor der ersten Wahl aus, solange sie weit weg ist, und im freien Spiel', () => {
    const [p, s] = lade(VORHER);
    satt(s); setzeStimmung(p, 40); s.politik.wahl = monat(p) + 13;
    expect(wahlstand(p, s)).toBeNull();
    s.politik.wahl = monat(p) + 3; p.frei = true;
    expect(wahlstand(p, s)).toBeNull();
  });
});

describe('Was „Bleibt alles so“ heißt', () => {
  it('rechnet die Stimmung so weiter, wie sie wirklich läuft, auch wenn Wünsche erst noch zählen', () => {
    for (const [wert, seit] of [[35, 40], [50, 6], [65, 1]]) {
      const [p, s] = lade(NACHHER), m = monat(p);
      setzeStimmung(p, wert); s.politik.verlauf.push(s.politik.zustimmung); s.amtszeit!.erste = m - seit; s.politik.gueter = 0.3;
      const { dann } = prognose(p, s, 12), auf = s.bezirke.map(b => b.aufbau);
      for (let i = 0; i < 12; i++) { p.takt += schritteProMonat(p); fuehle(p, s, ursachen(p, s)); s.bezirke.forEach((b, j) => { b.aufbau = auf[j]; }); }
      expect(Math.abs(s.politik.zustimmung - dann), `aus ${wert}`).toBeLessThan(1);
    }
  });
  it('trifft das echte Ergebnis am Wahltag, wenn niemand mehr etwas tut', () => {
    for (const rest of [1, 2, 4]) {
      const [p, s] = lade(NACHHER);
      satt(s); setzeStimmung(p, 47); s.politik.verlauf.push(s.politik.zustimmung); s.politik.wahl = monat(p) + rest; s.kabinett!.stuehle = {};
      const sagt = rest > 1 ? prognose(p, s, rest - 1).dann : s.politik.zustimmung, alt = s.politik.letzteWahl;
      while (s.politik.letzteWahl === alt) schritt(p);
      expect(Math.abs(s.politik.letzteWahl!.anteil - sagt), `noch ${rest} Monate`).toBeLessThan(2.5);
    }
  });
  it('sagt im Monat vor der Wahl nur noch, was heute gilt', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 47); s.politik.wahl = monat(p) + 1;
    expect(wahlstand(p, s)).toMatchObject({ dann: null, text: expect.not.stringContaining('Bleibt alles so') });
  });
});

it('der erfüllte Wunsch nach vollen Läden und die Ware im Laden stehen in einer Zeile', () => {
  const [p, s] = lade(NACHHER);
  s.amtszeit!.erste = monat(p) - 30; s.politik.gueter = 0.9;
  const { zeilen } = warum(p, 'stimmung'), alle = zeilen.flatMap(z => [z, ...z.posten ?? []]).filter(z => /olle Läden|Ware in den Läden/.test(z.text)), roh = landesgruende(p, s).gruende.filter(x => x.text === WUNSCH.laeden.grund || x.text === WUNSCH.laeden.titel);
  expect([roh.length, alle.map(z => z.text)]).toEqual([2, ['Volle Läden']]);
  expect(alle[0].zahl).toBeCloseTo(roh.reduce((n, x) => n + x.zahl, 0), 0);
});

it('wer nur anklickt, was dasteht, gewinnt die zweite Wahl meistens und stürzt nicht', () => {
  const ende = [6, 9, 10, 12, 16].map(i => klicke(regiere(westpartie(1_700_000 + 617 * i), 'K', 30.5), 79));
  expect(ende.map(p => p.ende?.art ?? 'da').filter(x => x === 'gestuerzt')).toEqual([]);
  expect(ende.filter(p => !p.ende && p.staaten[0].amtszeit!.nr === 3).length).toBeGreaterThanOrEqual(3);
});

describe('Der Umsturz', () => {
  it('steht über allem, was sonst noch eilt, am Tisch, bei der Beraterin und als Notruf', () => {
    const [p, s] = lade(NACHHER);
    setzeStimmung(p, 12); s.politik.gefahr = 2; s.geld = 0;
    expect(sorge(p)).toMatchObject({ zuerst: true, eilt: true, titel: 'Umsturz in 3 Monaten' });
    expect(sorge(p)!.text).toMatch(/^Nur 12 von 100 sind noch für dich\. Ab 20 ist die Gefahr vorbei\. Am teuersten ist „.+“\. .+/);
    expect(kabinett(p)!.drueckt).toBe('Umsturz in 3 Monaten. Nur 12 von 100 sind noch für dich. Ab 20 ist die Gefahr vorbei.');
    const spiel = neuesSpiel(1); spiel.laden(alsText(p));
    expect(notlagen(spiel.lage(), new Set())[0]).toMatchObject({ nr: 'umsturz', text: 'Die Leute wollen dich loswerden. Der Umsturz droht in 3 Monaten.', wert: 'stimmung' });
  });
});

it('sagt nie, dass es läuft, solange oben etwas rot ist, und ändert dabei nichts', () => {
  let rot = 0;
  regiere(westpartie(5), 'K', 40, p => {
    const vorher = alsText(p), offen = sorge(p);
    expect(alsText(p)).toBe(vorher);
    if (!ampel(p).some(a => a.zustand === 'schlecht')) return;
    rot++;
    expect(offen, `Monat ${monat(p)}`).not.toBeNull();
    expect([offen!.titel.length > 0, offen!.text.length > 0]).toEqual([true, true]);
  });
  expect(rot).toBeGreaterThan(5);
});

it('nennt nach einer Abwahl die Aufgabe beim richtigen Namen und rät nicht zu Häusern, solange die Läden zu leer sind', () => {
  const lehre = (voll: number, suchende: number): string => { const [p, s] = lade(NACHHER); satt(s); setzeStimmung(p, 30); s.politik.gueter = voll; s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab - 6; s.politik.gesetze.arbeitszeit = 2; for (const b of s.bezirke) b.suchende = suchende; waehle(p, s); return s.politik.letzteWahl!.lehre!; };
  expect(lehre(0.1, 0)).toMatch(/volle Läden.+die Aufgabe „Volle Läden“\.$/);
  const not = lehre(0.55, 400);
  expect([not.includes('Wohnungsnot'), not.includes('Ein Dach für alle')]).toEqual([true, false]);
});

it('nennt im Büro immer den teuersten Grund mit Zahl, auch wenn es zum Sieg reicht', () => {
  const [p, s] = lade(NACHHER);
  satt(s); setzeStimmung(p, 75);
  const x = teuerster(p, s)!, [rat] = landberatung(p, []);
  expect(rat).toMatchObject({ text: `Das kostet uns ${punkteText(Math.max(1, -x.zahl))}: „${x.text}“`, grund: x.hilft });
  expect([punkteText(1), punkteText(4.4)]).toEqual(['einen Punkt', '4 Punkte']);
});

describe('Die Beraterin auf der Karte', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const blick = (p: Partie, mitreden: 'wenig' | 'normal'): Element => {
    vi.stubGlobal('document', seite); vi.stubGlobal('Element', Element); vi.stubGlobal('window', { addEventListener: () => {} });
    const spiel = neuesSpiel(1); spiel.laden(alsText(p));
    const l = { lage: spiel.lage(), spiel, kabinett: spiel.kabinett(), mitreden, entlastet: true, gedaempft: true, einstellungen: { berater: true }, ende: { offen: false }, menue: { offen: false }, verdeckt: false, satire: { spruch: null }, schlange: { bitte: () => 'ja' }, offeneFragen: () => [] };
    const b = new Berater(l as unknown as Leitstand);
    b.aktualisiere();
    return b.kasten as unknown as Element;
  };
  it('sagt auch bei „Wenig“ nicht, dass es läuft, wenn oben etwas rot ist', () => {
    for (const mitreden of ['wenig', 'normal'] as const) {
      const [p, s] = lade(NACHHER);
      satt(s); setzeStimmung(p, 70); s.politik.gueter = 0.9; s.politik.wahl = monat(p) + 8; s.vorrat.nahrung = 0; s.hunger = 0.1;
      const kasten = blick(p, mitreden);
      expect([ampel(p).find(a => a.wert === 'versorgung')!.zustand, kasten.hidden, kasten.text.includes('Es läuft'), kasten.text.includes('Woran liegt es?')]).toEqual(['schlecht', false, false, true]);
    }
  });
  it('nennt etwas, das du selbst tun kannst, wenn es brennt und der zuständige Minister schon dran ist, und rät bei Hunger nicht zu Kohle', () => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!;
    satt(s); setzeStimmung(p, 44); s.vorrat.nahrung = 0; s.hunger = 0.1; x.aufgabe = null; x.fertig = {};
    expect(sorge(p)!.gleich).toMatchObject({ aktion: { art: 'auftrag', amt: 'wirtschaft', was: 'brot' } });
    expect(fuehreAus(p, 0, sorge(p)!.gleich!.aktion).ok).toBe(true);
    const rat = sorge(p)!, hilfe = mithilfe(p, rat, landrat(p));
    expect([rat.gleich, rat.text.includes('Nahrung'), rat.text.includes('Kohle'), rat.text.includes('kümmert sich darum.')]).toEqual([null, true, false, true]);
    expect(hilfe).toMatchObject({ fehlt: null, grund: expect.stringContaining('selbst tun') });
    expect(fuehreAus(p, 0, hilfe!.aktion!).ok).toBe(true);
    // Eilt es nicht, hält sie sich zurück.
    expect(mithilfe(p, { ...rat, eilt: false }, landrat(p))).toBeNull();
  });
  it('nennt bei leerer Kasse nur, was Geld bringt oder spart, und sonst nie, einen Einkauf zu beenden', () => {
    const [p, s] = lade(NACHHER), geld = { ...sorge(p)!, gleich: null, eilt: true, wert: 'geld' as const }, alle = landrat(p);
    const teuer = alle.find(v => v.aktion.art === 'bauen')!, ende = { ...teuer, geld: 0, kosten: {}, problem: 'handel nahrung' as const, text: 'Einkauf von Nahrung beenden', aktion: { art: 'handelsregel' as const, ware: 'nahrung' as const, regel: null } }, kauf = { ...ende, text: 'Nahrung einkaufen', aktion: { ...ende.aktion, regel: { art: 'kaufen' as const, schwelle: 60, preis: 1.5 } } };
    const steuer = { ...ende, problem: 'kasse' as const, text: 'Lohnsteuer auf 25 % heben', aktion: { art: 'steuer' as const, was: 'lohn' as const, satz: 25 } };
    s.geld = 0;
    expect([mithilfe(p, geld, [teuer, kauf]), mithilfe(p, geld, [teuer, kauf, ende])?.text, mithilfe(p, geld, [teuer, steuer])?.text]).toEqual([null, ende.text, steuer.text]);
    satt(s); setzeStimmung(p, 46); s.politik.wahl = monat(p) + 40;
    expect(mithilfe(p, { ...sorge(p)!, gleich: null }, [ende])).toBeNull();
  });
  it('nennt den Schritt auch lange vor der Wahl, sobald es heute nicht reicht, und kein Wohnhaus, solange die Läden leer sind', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 46); s.politik.gueter = 0.2; s.politik.wahl = monat(p) + 40; for (const b of s.bezirke) b.suchende = 60;
    const rat = { ...sorge(p)!, gleich: null }, hilfe = mithilfe(p, rat, landrat(p))!;
    expect([rat.eilt, rat.wert, landrat(p).some(v => v.problem === 'wohnen')]).toEqual([false, null, false]);
    expect(hilfe).toMatchObject({ fehlt: null, grund: expect.stringContaining('selbst tun') });
    // Geht es um die Läden, füllt ihr Schritt die Läden, auch wenn anderes weiter oben steht.
    const voll = landrat(p).find(v => v.problem === 'gueter')!, andere = landrat(p).filter(v => v.problem !== 'gueter');
    expect(mithilfe(p, { ...rat, knopf: SORGE.wunsch }, [...andere, voll])!.text).toBe(voll.text);
    expect(fuehreAus(p, 0, hilfe.aktion!).ok).toBe(true);
    // Kurz vor der Wahl wird kein Werk mehr fertig. Dann zählt nur, was sofort wirkt.
    const werk = landrat(p).find(v => v.aktion.art === 'bauen' && v.problem !== 'wohnen')!, ab = s.politik.wahl;
    expect(mithilfe(p, rat, [werk])?.text).toBe(werk.text);
    s.politik.wahl = monat(p) + VORAUS.bauschluss; expect(mithilfe(p, rat, [werk])).toBeNull(); s.politik.wahl = ab;
    // Sind die Läden voll genug, ist ein Haus wieder ein guter Rat.
    s.politik.gueter = 0.9;
    const haus = landrat(p).find(v => v.problem === 'wohnen')!;
    expect(haus.text).toMatch(/^Wohnhaus|einkaufen$/);
    expect(mithilfe(p, rat, [haus])?.text).toBe(haus.text);
    // Trägt die Kasse nichts davon, sagt sie, worauf du sparst.
    s.geld = 5; expect(mithilfe(p, rat, landrat(p))).toMatchObject({ fehlt: expect.stringContaining('Geld'), grund: expect.stringContaining('kommt als Nächstes') });
  });
  it('kommt mit dem frühen Hinweis von selbst zurück, wenn die Zustimmung auf eine Abwahl zuläuft', () => {
    const [p, s] = lade(NACHHER);
    satt(s); setzeStimmung(p, 44);
    const kasten = blick(p, 'wenig');
    expect([kasten.hidden, kasten.text.includes('Wäre heute Wahl, würdest du verlieren.')]).toEqual([false, true]);
  });
});

describe('Was der Wunschzettel kostet', () => {
  it('steht im Büro, in der Zeitleiste und wächst, bis der Wunsch voll zählt', () => {
    const [p, s] = lade(NACHHER), zeile = (): string => amtszeit(p)!.wuensche.find(w => w.was === 'laeden')!.kostet, termin = (): string => zeitleiste(p).find(t => t.titel === 'Neuer Wunsch: Volle Läden')?.text ?? '';
    satt(s); s.politik.gueter = 0.2; s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab + 2;
    const voll = punkteText(-wunschpreis(p, s, 'laeden'));
    expect(-wunschpreis(p, s, 'laeden')).toBeGreaterThan(8);
    expect([zeile(), termin()]).toEqual([`Bleibt es so, kostet dich das ${voll}.`, `Ab dann erwarten die Leute: 60 von 100 Wünschen im Laden. Bleibt es so, kostet dich das ${voll}. ${WUNSCH.laeden.hilft}`]);
    s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab - 3;
    expect(zeile()).toMatch(/^Kostet dich heute \d+ Punkte\. Bleibt es so, kostet dich das \d+ Punkte\.$/);
    // Wer die Aufgabe dazu vergibt, liest dort dieselbe Zahl.
    Object.assign(ministerVon(s, 'wirtschaft')!, { aufgabe: null, fertig: {} });
    const auf = (was: string) => kabinett(p)!.stuehle.flatMap(x => x.angebote).find(a => a.was === was)?.bringt ?? '';
    expect(auf('laeden')).toContain(`Der offene Wunsch kostet dich heute ${zeile().match(/heute (\d+ Punkte)/)![1]}.`);
    expect(auf('brotpreis') + auf('wohnungen')).not.toContain('Wunsch');
    s.amtszeit!.erste = monat(p) - WUNSCH.laeden.ab - 6;
    expect(zeile()).toBe(`Kostet dich heute ${voll}.`);
    s.politik.gueter = 0.7;
    expect(zeile()).toBe('');
  });
  it('führt nie zu einem Antrag auf längere Arbeit, wenn der freie Samstag schon da ist', () => {
    const [p, s] = lade(NACHHER), q = s.politik;
    satt(s); q.antrag = null; q.gesperrt = {}; q.gesetze.arbeitszeit = 2;
    // Alles andere ist beschlossen oder gesperrt. Übrig bleibt nur die Arbeitszeit.
    for (const g of GESETZLISTE) if (g !== 'arbeitszeit') q.gesperrt[g] = monat(p) + 9;
    setzeStimmung(p, 30);
    for (const b of s.bezirke) b.anteile = { arbeiter: 0.1, bauern: 0.1, unternehmer: 0.8 };
    expect(besterAntrag(p, s, 0)).toBeNull();
    // Vor dem ersten Wahlsieg wünscht sich das noch niemand. Dann ist es ein Vorschlag wie jeder andere.
    delete s.amtszeit;
    expect([besterAntrag(p, s, 0)?.gesetz, besterAntrag(p, s, 0)?.stufe !== 2]).toEqual(['arbeitszeit', true]);
  });
});

it('sagt beim Versprechen in der Zeitleiste und im Büro, was der Bruch kostet', () => {
  const [p, s] = lade(VORHER);
  satt(s); s.politik.versprechen = { was: 'gueter', bis: monat(p) + 3, stand: 0, wahl: true }; s.politik.gueter = 0.2;
  expect(zeitleiste(p).find(t => t.titel === 'Versprechen: Volle Regale')!.text).toBe('Noch nicht erfüllt. Mindestens 80 von 100 gewünschten Gütern liegen im Laden. Sonst kostet es dich 10 Punkte bei allen.');
  const spiel = neuesSpiel(1); spiel.laden(alsText(p));
  expect(spiel.politik().versprechen.laufend!.sonst).toBe('Sonst kostet es dich 10 Punkte bei allen.');
  s.politik.gueter = 0.9;
  expect(zeitleiste(p).find(t => t.titel === 'Versprechen: Volle Regale')!.text).toBe('Stand heute hältst du es.');
});

it('sagt dir sofort, wenn jemand für dich entscheidet und es dich viel kostet, und sonst im Lagebericht', () => {
  const [p, s] = lade(NACHHER), k = s.kabinett!, m = monat(p), wer = k.stuehle.inneres!.wer;
  satt(s); setzeStimmung(p, 60); k.akte = null; s.politik.antrag = null;
  const melde = (art: Ereignisart, wahl: number, vor = 0): string | undefined => { k.buch.unshift({ monat: m - vor, amt: 'inneres', wer, art: 'akte', text: 'Entschieden.', feld: -1, akte: { art, wahl } }); const b = kabinett(p)!.blase; k.buch.shift(); return b?.schluessel.startsWith('akte:') ? b.text : undefined; };
  const suche = (f: (n: number[]) => boolean): [Ereignisart, number] => { for (const art of EREIGNISLISTE) for (const [i, w] of ereigniswerte(art).wahlen.entries()) { const x = (w.folgen as { stimmung?: Record<string, number> }).stimmung; if (x && f(Object.values(x))) return [art, i]; } throw new Error('nichts'); };
  const [art, wahl] = suche(n => n.every(x => x < 0) && n.some(x => x <= -4)), w = ereigniswerte(art), text = melde(art, wahl)!;
  expect(text).toContain(`„${w.titel}“: Ich habe „${w.wahlen[wahl].name}“ gesagt.`);
  expect(text).toMatch(/−\d/);
  expect(melde(art, wahl, 2)).toBeUndefined();
  expect(melde(...suche(n => n.every(x => x > 0)))).toBeUndefined();
});

describe('Was im Kabinett still passiert ist', () => {
  /** Eine ruhige Lage, damit sonst niemand etwas zu sagen hat */
  const ruhe = (): [Partie, Staat] => { const [p, s] = lade(NACHHER); satt(s); setzeStimmung(p, 60); s.kabinett!.akte = null; s.politik.antrag = null; s.kabinett!.buch = []; s.werke = [{ was: 'messe', seit: monat(p), feld: -1, stand: 0, bezahlt: 0, stufen: [], ruht: 0 }]; for (const x of Object.values(s.kabinett!.stuehle)) if (x) { x.frage = null; x.treue = 60; x.erfolg = monat(p); } return [p, s]; };
  it('meldet sich, wenn jemand Steuern hebt oder nach dem Wahlsieg einen Einkauf beendet, und nur im selben Monat', () => {
    const [p, s] = ruhe(), m = monat(p), { buch, stuehle } = s.kabinett!;
    const melde = (amt: 'finanzen' | 'wirtschaft', text: string, vor = 0): string | undefined => { buch.unshift({ monat: m - vor, amt, wer: stuehle[amt]!.wer, art: 'vorhaben', text, grund: 'Darum.', feld: -1 }); const b = kabinett(p)!.blase; buch.shift(); return b?.text; };
    expect(melde('finanzen', 'Verbrauchsteuer auf 20 % gehoben')).toBe('Verbrauchsteuer auf 20 % gehoben. Darum.');
    expect(melde('finanzen', 'Verbrauchsteuer auf 20 % gehoben', 2)).not.toBe('Verbrauchsteuer auf 20 % gehoben. Darum.');
    expect(melde('wirtschaft', 'Einkauf von Nahrung beendet')).toBe('Einkauf von Nahrung beendet. Darum.');
  });
  it('erinnert einmal an das große Werk, sobald das Geld dafür reicht', () => {
    const [p, s] = ruhe(), erinnert = (): string | undefined => { const b = kabinett(p)!.blase; return b?.schluessel.startsWith('werk:') ? b.text : undefined; };
    delete s.werke; s.amtszeit!.seit = monat(p) - WERKREGEL.erinnert; s.politik.wahl = monat(p) + WERKREGEL.monate + 1;
    expect(erinnert()).toBe(MELDUNG.werk);
    expect(kabinett(p)!.blase!.knoepfe[0]).toEqual({ text: WERKTEXTE.aufschlagen, aktion: 'buch' });
    s.politik.wahl = monat(p) + WERKREGEL.monate;
    expect(erinnert()).toBe(MELDUNG.werkSpaet);
    s.geld = WERKREGEL.reserve;
    expect(erinnert()).toBeUndefined();
    s.geld = 900; s.kabinett!.mitreden = 'wenig';
    expect(erinnert()).toBeUndefined();
  });
  it('fragt dich nach dem Wahlsieg, bevor es deinen eigenen Steuersatz ändert, und senkt bei übervoller Kasse, was über dem Üblichen liegt', () => {
    const [p, s] = ruhe(), x = s.kabinett!.stuehle.finanzen!, { ueblich, schritt: um } = { ...steuerwerte('verbrauch'), schritt: STEUERREGEL.schritt };
    s.steuern.verbrauch = ueblich + um; x.aufgabe = { was: 'kasse', seit: monat(p), bis: monat(p) + 9, stand: 0, soll: 999, bezirk: -1 } as never; x.richtlinien = []; s.kabinett!.hand = [];
    const senken = (): boolean[] => vorhaben(p, s, 'finanzen', [{ aktion: { art: 'steuer', was: 'verbrauch', satz: ueblich }, wert: 5, text: '', grund: '', dringend: false, kosten: {}, geld: 0 }]).map(v => v.frag);
    s.geld = LANDRAT.reich + 1;
    expect(senken()).toEqual([false]);
    s.geld = LANDRAT.reich;
    expect(senken()).toEqual([]);
    s.geld = LANDRAT.reich + 1;
    s.kabinett!.hand = [{ was: 'steuer:verbrauch', wer: 'dir', monat: monat(p) - 30 }];
    treueMonat(p, s);
    expect(senken()).toEqual([true]);
    // Gefragt wird nebenbei: Er arbeitet weiter, und wer schweigt, überlässt es ihm. Ein Nein gilt.
    for (const nein of [false, true]) {
      const [q, t] = ruhe(), y = t.kabinett!.stuehle.finanzen!, woche = (): void => kabinettWoche(q, t, 1, a => fuehreAus(q, 0, a));
      t.steuern.verbrauch = ueblich + um; t.steuerAb.verbrauch = 0; t.kabinett!.hand = s.kabinett!.hand; y.richtlinien = []; y.abgabe = 'machDu'; y.kraft = 36; t.geld = 2000; t.vorrat.nahrung = 600;
      woche();
      expect([y.frage?.aktion, fragtNebenbei(y), t.steuern.verbrauch]).toEqual([{ art: 'steuer', was: 'verbrauch', satz: ueblich }, true, ueblich + um]);
      expect(kabinett(q)!.blase!.text).toMatch(/Sagst du zwei Monate lang nichts, mache ich es so\.$/);
      if (nein) expect(fuehreAus(q, 0, { art: 'ministerfrage', amt: 'finanzen', ja: false }).ok).toBe(true);
      q.takt += 2 * schritteProMonat(q); t.geld = 2000; y.kraft = 36;
      woche();
      expect(t.steuern.verbrauch).toBe(nein ? ueblich + um : ueblich);
    }
    // Schweigen heißt nur so lange Ja, wie du nichts anderes bestimmst: weder gegen deine Richtlinie noch gegen dein Wort im Land.
    for (const fest of [true, false]) {
      const [q, t] = ruhe(), y = t.kabinett!.stuehle.finanzen!, m = monat(q);
      Object.assign(y, { richtlinien: [], abgabe: 'machDu', kraft: 36, frage: { aktion: { art: 'steuer', was: 'verbrauch', satz: ueblich + STEUERREGEL.schritt }, text: '', grund: '', geld: 0, bis: m + 1 } });
      t.steuern.verbrauch = ueblich; t.steuerAb.verbrauch = 0; t.politik.versprechen = null;
      if (fest) expect([fuehreAus(q, 0, { art: 'richtlinie', amt: 'finanzen', was: 'steuernFest', an: true }).ok, y.frage]).toEqual([true, null]);
      else t.politik.versprechen = { was: 'keineSteuer', bis: m + 12, stand: 0, wahl: false };
      q.takt += 2 * schritteProMonat(q);
      kabinettWoche(q, t, 1, a => fuehreAus(q, 0, a));
      expect(t.steuern.verbrauch).toBe(ueblich);
    }
    const a = s.amtszeit;
    delete s.amtszeit;
    expect(senken()).toEqual([]);
    treueMonat(p, s);
    expect(s.kabinett!.hand.some(h => h.was === 'steuer:verbrauch')).toBe(false);
    s.amtszeit = a;
  });
});

describe('Brot geht vor', () => {
  it('kauft bei Hunger ab dem ersten Wahlsieg zuerst Nahrung, und der Handel sagt, wenn die Kasse leer war', () => {
    for (const [gewaehlt, gewinnt] of [[true, 'nahrung'], [false, 'erz']] as const) {
      const [p, s] = lade(NACHHER);
      if (!gewaehlt) delete s.amtszeit;
      s.regeln = { erz: { art: 'kaufen', schwelle: 900, preis: 9 }, nahrung: { art: 'kaufen', schwelle: 900, preis: 9 } };
      s.regelSeit = { erz: 1, nahrung: 1 };
      s.vorrat.erz = s.vorrat.nahrung = 0; s.hunger = 1; s.kaelte = 0; s.geld = 3;
      const vorher = { ...s.vorrat };
      weltmarktMonat(p);
      const [da, leer] = gewinnt === 'nahrung' ? ['nahrung', 'erz'] as const : ['erz', 'nahrung'] as const;
      expect(s.vorrat[da]).toBeGreaterThan(vorher[da]);
      expect(s.vorrat[da] - vorher[da]).toBeGreaterThan(s.vorrat[leer] - vorher[leer]);
      s.vormonat.einfuhr[leer] = 0; s.vormonat.einfuhr[da] = 5;
      const zeile = (w: typeof da | typeof leer): boolean => handelsansicht(p, null).waren.find(x => x.ware === w)!.leer;
      expect([zeile(leer), zeile(da)]).toEqual([true, false]);
    }
  });
});

it('lässt dasselbe Versprechen je Amtszeit nur einmal gelten', () => {
  const [p, s] = lade(NACHHER), q = s.politik, m = monat(p), sage = (): string | null => { const e = fuehreAus(p, 0, { art: 'versprechen', was: 'truemmer' }); return e.ok ? null : e.grund; };
  q.versprechen = { was: 'truemmer', bis: m + 1, stand: -99, wahl: false }; q.wahl = m + 40;
  while (q.versprechen) schritt(p);
  expect(s.amtszeit!.gehalten).toEqual(['truemmer']);
  expect(sage()).toBe('Das hast du seit der letzten Wahl schon versprochen und gehalten. Versprich etwas anderes.');
  const r = ausText(alsText(p));
  expect(r.ok && r.partie.staaten[0].amtszeit!.gehalten).toEqual(['truemmer']);
  q.wahl = monat(p) + 5;
  expect(wahlversprechen(p, s)).not.toContain('truemmer');
  // Nach der nächsten gewonnenen Wahl gilt es wieder.
  antreten(p, s, {});
  expect(s.amtszeit!.gehalten).toBeUndefined();
  s.amtszeit!.gehalten = ['brot', 'brot'];
  expect(ausText(alsText(p)).ok).toBe(false);
});

it('nennt am Wahlabend das gebrochene Versprechen und das fertige Werk, nicht die Steuer daneben', () => {
  const [p, s] = lade(NACHHER), q = s.politik, m = monat(p);
  q.verlauf = Array.from({ length: m + 1 }, (_, i) => i < m - 20 ? 60 : i < m - 8 ? 50 : 58); q.zustimmung = 58;
  p.chronik = [
    { nr: 1, monat: m - 21, text: 'Die Lohnsteuer steigt', art: 'entscheidung', bezirk: -1, wichtig: true, ton: 'beides' },
    { nr: 2, monat: m - 20, text: 'Ein gebrochenes Wort', art: 'schlagzeile', bezirk: -1, wichtig: false, ton: 'schlecht', anlass: 'gebrochen' },
  ];
  s.werke = [{ was: 'fernsehturm', seit: m - 30, feld: -1, stand: WERKREGEL.monate, bezahlt: 0, stufen: [], ruht: 0, fertig: m - 8 }];
  q.letzteWahl = { ...q.letzteWahl!, monat: m };
  const punkte = wahlabend(p)!.wendepunkte.map(x => x.text);
  expect(punkte).toEqual(['Ein gebrochenes Wort', expect.stringMatching(/Fernsehturm.* ist fertig$/)]);
});
