import { beforeEach, describe, expect, it } from 'vitest';
import {
  abstand, alsText, arbeitskraefte, ausText, besetzung, besetzungsauskunft, betriebstempo, bezirkslage, fehltDafuer, fuehreAus, lage, landrat, lebensstandard, monat, neuePartie, profilVon, pruefeBau, schritt, schritteProMonat, stellen, wegauskunft, winterluecke, wohnraum,
  type Gebaeude, type Partie,
} from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { zaehleVolk } from '../src/logik/bezirke';
import { besterPlatz } from '../src/logik/bauplatz';
import { neuerBezirk } from '../src/logik/stimmung';
import { neuesSpiel } from '../src/schnittstelle';
import { beratung, dossier, entscheidungen, handelsansicht, weltansicht, zielstand } from '../src/weltsicht';
import { WOHNEN } from '../src/werte/wirtschaft';
import { bauplatz, errichte, insel, sekunden, setzeEinwohner, teile, westlich } from './hilfen';

let p: Partie;
beforeEach(() => { p = insel(7); p.frei = true; });
const s = () => p.staaten[0];
const monate = (n: number, jeMonat: () => void = () => {}): void => { for (let i = 0; i < n; i++) { jeMonat(); sekunden(p, 12); } };
/** Alles da, was eine gute Wohnung braucht */
const versorge = (): void => { for (const w of ['nahrung', 'kohle', 'gueter'] as const) s().vorrat[w] = 300; };
const stelle = (typ: Gebaeude['typ'], west: boolean, n = 1): Gebaeude[] => Array.from({ length: n }, () => setzeGebaeude(p, 0, typ, bauplatz(p, typ, f => westlich(p, f) === west ? -pruefeBau(p, 0, typ, f).pfad!.length : -999)));

describe('Zwei Bezirke', () => {
  it('besetzen ihre Stellen nur mit eigenen Leuten', () => {
    teile(p, 40, 5); // 24 und 3 Arbeitskräfte
    const [ost] = stelle('holzfaeller', false), [west] = stelle('holzfaeller', true, 3);
    expect(p.bezirk[ost.feld]).toBe(0);
    expect(p.bezirk[west.feld]).toBe(1);
    const [o, w] = bezirkslage(p, 0);
    expect(o).toMatchObject({ stellen: 2, kraefte: 24, besetzung: 1, wohnraum: 40 });
    expect(w).toMatchObject({ stellen: 6, kraefte: 3, besetzung: 0.5, wohnraum: 0 });
    // Im ganzen Land wären genug Leute da, trotzdem steht im Westen die Hälfte leer.
    expect(arbeitskraefte(p, 0)).toBeGreaterThan(stellen(p, 0));
    expect(besetzung(p, 0)).toBeCloseTo(5 / 8);
    ost.ertrag = west.ertrag = 1;
    expect(betriebstempo(p, west) / wegauskunft(p, west)!.tempo).toBeCloseTo(betriebstempo(p, ost) / wegauskunft(p, ost)!.tempo / 2);
  });

  it('sagen es in Zahl und Satz', () => {
    teile(p, 40, 5);
    const [ost] = stelle('holzfaeller', false), [west] = stelle('holzfaeller', true, 3);
    expect(besetzungsauskunft(p, west)).toEqual({ anteil: 0.5, bezirk: 'Westen', text: 'Westen: Nur 3 Arbeiter für 6 Stellen. Mehr Wohnungen dort bringen mehr Leute.' });
    expect(besetzungsauskunft(p, ost)).toEqual({ anteil: 1, bezirk: 'Osten', text: 'Alle Stellen sind besetzt. Osten: 22 Arbeiter frei.' });
    expect(besetzungsauskunft(p, stelle('wohnhaus', true)[0])).toBeNull();
    setzeEinwohner(p, 0, 1);
    expect(lage(p, west)).toMatchObject({ text: 'Steht still: Es fehlen Arbeitskräfte', art: 'problem' });
    expect(lage(p, ost).text).toBe('Arbeitet');
  });

  it('füllen sich, wo Wohnungen stehen, und die Landeszahl ist immer ihre Summe', () => {
    teile(p, 40, 0);
    stelle('wohnhaus', true, 2);
    monate(24, versorge);
    const [o, w] = s().bezirke;
    expect(o.einwohner).toBe(40);
    expect(w.einwohner).toBeGreaterThan(20);
    expect(s().einwohner).toBe(o.einwohner + w.einwohner);
    expect(s().einwohner).toBeLessThanOrEqual(wohnraum(p, 0));
  });

  it('bauen neue Betriebe dort, wo Arbeiter frei sind', () => {
    teile(p, 40, 4);
    stelle('wohnhaus', true);
    expect(westlich(p, besterPlatz(p, 0, 'muehle'))).toBe(false);
    teile(p, 1, 40);
    p.kartenstand++;
    expect(westlich(p, besterPlatz(p, 0, 'muehle'))).toBe(true);
  });
});

describe('Arbeitsweg', () => {
  it('kostet bis vier Felder nichts, danach je Feld zehn Prozent und höchstens die Hälfte', () => {
    const sitz = p.gebaeude[s().sitz].feld;
    let voll = 0;
    p.besitz = p.besitz.map(() => 0);
    for (const [felder, tempo] of [[3, 1], [4, 1], [6, 0.8], [9, 0.5], [14, 0.5]] as const) {
      const g = setzeGebaeude(p, 0, 'muehle', sitz - felder);
      expect(abstand(g.feld, sitz)).toBe(felder);
      expect(wegauskunft(p, g)).toMatchObject({ felder, tempo: expect.closeTo(tempo, 6) });
      voll ||= betriebstempo(p, g);
      expect(betriebstempo(p, g) / voll).toBeCloseTo(tempo, 5);
      delete p.gebaeude[g.nr];
      p.bebaut[g.feld] = 0;
      p.kartenstand++;
    }
  });

  it('wird kürzer, sobald in der Nähe ein Haus bezugsfertig ist, und sagt es verständlich', () => {
    const g = errichte(p, 'holzfaeller', f => pruefeBau(p, 0, 'holzfaeller', f).pfad!.length), vorher = wegauskunft(p, g)!;
    expect(vorher.tempo).toBeLessThan(1);
    expect(vorher.text).toMatch(/^Der weite Weg zur Arbeit kostet \d+ % Leistung\. Ein Wohnhaus in der Nähe hilft\.$/);
    p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = 100;
    errichte(p, 'wohnhaus', f => -abstand(f, g.feld));
    expect(wegauskunft(p, g)).toMatchObject({ tempo: 1, text: 'Die Arbeiter wohnen nah genug.' });
  });
});

describe('Lebensstandard', () => {
  const haus = (n = 1): Gebaeude[] => { s().vorrat.holz = s().vorrat.stein = 200; s().geld = 500; return Array.from({ length: n }, () => errichte(p, 'wohnhaus')); };

  it('macht aus einer Notwohnung erst ein Siedlungshaus, dann mit Strom ein gutes Wohnhaus', () => {
    const [g] = haus(), platz = wohnraum(p, 0), stufen: number[] = [];
    expect(g.stufe).toBe(1);
    monate(14, () => { versorge(); stufen.push(g.stufe!); });
    expect(stufen).toContain(2);
    expect(g.stufe).toBe(3);
    expect(wohnraum(p, 0)).toBe(platz + WOHNEN.stufen[2].wohnraum - WOHNEN.stufen[0].wohnraum);
    expect(lebensstandard(p, 0)).toBe(3);
    expect(p.meldungen.some(m => m.art === 'gut' && /wird aus einer Notwohnung ein Siedlungshaus/.test(m.text))).toBe(true);
  });

  it('bleibt ohne Güter stehen und sagt, was fehlt', () => {
    const [g] = haus();
    monate(14, () => { versorge(); s().vorrat.gueter = 0; });
    expect(g.stufe).toBe(1);
    expect(lage(p, g).text).toBe(`Notwohnung: Für ein besseres Haus fehlen Güter. 0 von 100 gewünschten sind da, nötig sind ${WOHNEN.stufen[1].gueterAb * 100}`);
  });

  it('fällt nach langem Mangel zurück, aber nicht nach einem schlechten Monat', () => {
    const [g] = haus();
    monate(14, versorge);
    expect(g.stufe).toBe(3);
    monate(2, () => { versorge(); s().vorrat.gueter = 0; });
    monate(4, versorge);
    expect(g.stufe).toBe(3);
    monate(18, () => { versorge(); s().vorrat.gueter = 0; });
    expect(g.stufe).toBeLessThan(3);
    expect(p.meldungen.some(m => m.art === 'warnung' && /verfällt ein Haus und ist nur noch ein.*Es fehlen Güter/.test(m.text))).toBe(true);
  });

  it('baut in Westdeutschland höchstens zwei Häuser im Monat aus, und zwar schon im ersten Jahr', () => {
    p = neuePartie(7, profilVon('westdeutschland'), 'land');
    const bessere = (): number => Object.values(p.gebaeude).filter(g => g.typ === 'wohnhaus' && (g.stufe ?? 1) > 1).length, anfang = bessere();
    let vorher = anfang;
    for (let i = 0; i < 12 * schritteProMonat(p); i++) {
      Object.assign(p.staaten[0].vorrat, { nahrung: 500, kohle: 500, gueter: 200 });
      schritt(p);
      if ((i + 1) % schritteProMonat(p)) continue;
      expect(bessere() - vorher).toBeLessThanOrEqual(WOHNEN.imMonat);
      vorher = bessere();
    }
    expect(bessere()).toBeGreaterThan(anfang + 8);
  });

  it('hebt je Bezirk höchstens ein Haus im Monat', () => {
    const haeuser = haus(4), summe = () => haeuser.reduce((n, g) => n + g.stufe!, 0);
    let vorher = summe();
    monate(16, () => { versorge(); expect(summe() - vorher).toBeLessThanOrEqual(1); vorher = summe(); });
    expect(summe()).toBeGreaterThan(8);
  });

  it('bringt mehr Steuern und verlangt mehr Güter', () => {
    const [g] = haus();
    monate(6, versorge);
    const messe = (stufe: number) => { const q: Partie = JSON.parse(JSON.stringify(p)); q.gebaeude[g.nr].stufe = stufe; q.staaten[0].vorrat.gueter = 300; sekunden(q, 12); return q.staaten[0].vormonat; };
    const einfach = messe(1), gut = messe(3);
    expect(gut.steuern.verbrauch).toBeGreaterThan(einfach.steuern.verbrauch * 1.2);
    expect(gut.ab.gueter).toBeGreaterThan(einfach.ab.gueter);
  });
});

describe('Winter', () => {
  /** Spielt bis zum Beginn des Kalendermonats, 0 ist Januar. */
  const bis = (m: number, jeMonat: () => void = () => {}): void => { do monate(1, jeMonat); while (monat(p) % 12 !== m); };
  const meldungen = (muster: RegExp) => p.meldungen.filter(m => muster.test(m.text));

  it('verheizt von November bis Februar Kohle und sonst keine', () => {
    const verbrauch: number[] = [];
    bis(2, versorge);
    for (let m = 2; m < 14; m++) { versorge(); sekunden(p, 12); verbrauch.push(s().vormonat.ab.kohle); }
    expect(verbrauch.map(n => n > 0)).toEqual([false, false, false, false, false, false, false, false, true, true, true, true]);
  });

  it('warnt im Sommer, solange noch Zeit ist, und lässt ohne Kohle frieren', () => {
    bis(5, () => { versorge(); s().vorrat.kohle = 0; });
    expect(meldungen(/Für den Winter/)).toHaveLength(0);
    monate(4, () => { s().vorrat.nahrung = 300; s().vorrat.kohle = 0; });
    expect(meldungen(/Für den Winter fehl(t|en) \d+ Kohle\. Eine Zeche oder der Handel hilft/).length).toBeGreaterThan(0);
    expect(winterluecke(p, 0)).toBeGreaterThan(3);
    expect(s().kaelte).toBe(0);
    monate(3, () => { s().vorrat.nahrung = 300; s().vorrat.kohle = 0; });
    expect(s().kaelte).toBeGreaterThan(0.4);
    expect(meldungen(/wird gefroren/).length).toBeGreaterThan(0);
    expect(s().politik.gruende.arbeiter.find(([name]) => name === 'Kalte Wohnungen')![1]).toBeLessThan(-8);
  });

  it('warnt niemanden, der vorgesorgt hat, und ist im Frühjahr vergessen', () => {
    bis(8, versorge);
    bis(0, versorge);
    expect(meldungen(/über den Winter|gefroren/).filter(m => m.monat > 2)).toHaveLength(0);
    monate(2, () => { s().vorrat.nahrung = 300; s().vorrat.kohle = 0; });
    expect(s().kaelte).toBeGreaterThan(0);
    monate(4, () => { s().vorrat.nahrung = 300; });
    expect(s().kaelte).toBe(0);
  });

  it('kühlt eine zufriedene Stimmung spürbar ab', () => {
    bis(9, versorge);
    const q: Partie = JSON.parse(JSON.stringify(p));
    for (let i = 0; i < 4 * 48; i++) for (const x of [p, q]) { x.staaten[0].vorrat.nahrung = 300; x.staaten[0].vorrat.kohle = x === p ? 0 : 300; schritt(x); }
    expect(s().politik.zustimmung).toBeLessThan(q.staaten[0].politik.zustimmung - 3);
  });
});

describe('Umfang land', () => {
  const land = (): Partie => { const q = neuePartie(7, profilVon('westdeutschland'), 'land'); q.frei = true; return q; };

  it('kommt mit einem Staat, ohne Regionen und ohne Nachbarn aus', () => {
    p = land();
    expect([p.staaten.length, p.regionen.length, p.umfang]).toEqual([1, 0, 'land']);
    const haeuser = Object.keys(p.gebaeude).length;
    for (let i = 0; i < schritteProMonat(p) * 15; i++) {
      schritt(p);
      if (i % 48) continue;
      // Auch wer nur fragt, darf nicht stolpern.
      const best = landrat(p), [erster] = best.filter(v => v.aktion.art === 'bauen' && !fehltDafuer(s(), v.kosten, v.geld));
      if (erster) expect(fuehreAus(p, 0, erster.aktion)).toEqual({ ok: true });
      expect(best.some(v => ['kernbau', 'projekt', 'vertrag'].includes(v.aktion.art) || v.aktion.art === 'bauen' && v.aktion.typ === 'vorposten')).toBe(false);
      beratung(p, best); weltansicht(p); handelsansicht(p, best[0] ?? null); entscheidungen(p); zielstand(p); dossier(p, 0);
    }
    expect(Object.keys(p.gebaeude).length).toBeGreaterThan(haeuser + 5);
  });

  it('gibt Wohnungssuchenden sofort ein neues Haus', () => {
    p = land();
    for (let i = 0; i < schritteProMonat(p); i++) schritt(p);
    // Der Regierungssitz liegt im Rheinland, `bauplatz` sucht in seiner Nähe.
    const feld = bauplatz(p, 'wohnhaus'), nr = p.bezirk[feld], b = s().bezirke[nr], { wohnraum: platz } = bezirkslage(p, 0)[nr];
    expect(b.suchende).toBeGreaterThan(14);
    expect(b.einwohner).toBe(platz);
    const vorher = b.suchende;
    setzeGebaeude(p, 0, 'wohnhaus', feld);
    for (let i = 0; i < schritteProMonat(p); i++) schritt(p);
    expect(b.einwohner).toBe(platz + 14);
    expect(b.suchende).toBeLessThan(vorher - 12);
  });

  it('hält die Grenzen fest und lehnt Vorposten ab', () => {
    p = land();
    expect(pruefeBau(p, 0, 'vorposten', bauplatz(p, 'wohnhaus')).grund).toBe('Die Grenzen deines Landes stehen fest.');
  });

  it('lässt sich speichern, laden und genauso weiterspielen', () => {
    p = land();
    monate(3);
    const e = ausText(alsText(p));
    if (!e.ok) throw new Error(e.grund);
    for (let i = 0; i < 200; i++) { schritt(p); schritt(e.partie); }
    expect(alsText(e.partie)).toBe(alsText(p));
  });
});

describe('Spielstand', () => {
  it('lehnt Stände mit kaputten Bezirken, Stufen oder Kerndaten ab', () => {
    setzeGebaeude(p, 0, 'wohnhaus', bauplatz(p, 'wohnhaus'));
    const haus = Object.values(p.gebaeude).find(g => g.typ === 'wohnhaus')!.nr;
    expect(ausText(alsText(p)).ok).toBe(true);
    const kaputt: ((q: Partie) => void)[] = [
      q => { q.staaten[0].bezirke = []; }, q => { q.bezirk.pop(); }, q => { q.bezirk[q.gebaeude[haus].feld] = 4; }, q => { q.gebaeude[haus].stufe = 7; }, q => { (q.staaten[0] as { kaelte?: number }).kaelte = undefined; },
      q => { q.staaten[1].kern!.stufe = 9; }, q => { (q as { umfang: string }).umfang = 'mond'; }, q => { q.umfang = 'land'; },
    ];
    for (const mach of kaputt) { const q: Partie = JSON.parse(JSON.stringify(p)); mach(q); expect(ausText(alsText(q)).ok, mach.toString()).toBe(false); }
  });
});

describe('Schnittstelle', () => {
  it('zeigt Bezirke, Stufe, Arbeitsweg und Besetzung fertig für das Fenster', () => {
    const spiel = neuesSpiel(7, undefined, 'europa'), { staat } = spiel.lage();
    expect(spiel.lage().umfang).toBe('europa');
    expect(staat.bezirke).toMatchObject([{ name: 'Rheinland', einwohner: 34, suchende: 0, wohnraum: 40, besetzung: 1 }]);
    expect(staat).toMatchObject({ kaelte: 0, lebensstandard: 1, suchende: 0 });
    expect(spiel.karte().bezirk).toHaveLength(3600);
    const feld = spiel.bestesFeld('bauernhof');
    expect(spiel.befehl({ art: 'bauen', typ: 'bauernhof', feld }).ok).toBe(true);
    const nr = spiel.karte().bebaut[feld];
    expect(spiel.auskunft(nr)).toMatchObject({ arbeitsweg: null, besetzung: null });
    for (let i = 0; i < 48 * 4; i++) spiel.vergehe(0.25);
    expect(spiel.auskunft(nr)!.arbeitsweg!.felder).toBeGreaterThan(0);
    expect(spiel.auskunft(nr)!.besetzung).toMatchObject({ anteil: 1, bezirk: 'Rheinland' });
  });
});

it('zählt die Einwohner nur an einer Stelle', () => {
  s().bezirke.push(neuerBezirk('Zweiter', 7));
  zaehleVolk(s());
  expect(s().einwohner).toBe(41);
});
