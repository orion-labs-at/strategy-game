import { describe, expect, it } from 'vitest';
import { alsText, ausText, konjunktur, landesgruende, monat, neuePartie, profilVon, schritt, schritteProMonat, streikgefahr, umfrage, ursachen, wahlaussicht, wahlstand, zehntelProzent, type Partie, type Staat } from '../src/logik';
import { gegnerMonat } from '../src/logik/gegner';
import { waehle } from '../src/logik/wahl';
import { weltlageMonat } from '../src/logik/weltlage';
import { jahreswetter } from '../src/logik/lagewerte';
import { ampel, wahlabend } from '../src/lagesicht';
import { handelsansicht } from '../src/weltsicht';
import { TROCKEN, WELTLAGE_REGEL, WELTLAGEN } from '../src/werte/ereignisse';
import { STREIK, WAHL } from '../src/werte/politik';
import { immerWeiter, insel, setzeStimmung, teile } from './hilfen';

/** Schnitt der Bezirke, gewichtet nach Einwohnern */
const imSchnitt = (s: Staat, werte: readonly number[], leute = s.bezirke.map(b => b.einwohner)): number => leute.reduce((n, x, i) => n + x * werte[i], 0) / leute.reduce((n, x) => n + x, 0);
const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');

describe('Gegenkandidatur ohne Würfel', () => {
  it('gleicher Startwert und gleiche Befehle ergeben dieselbe Figur, dieselben Vorwürfe und dieselbe Reise, und der Zufall bleibt unberührt', { timeout: 60_000 }, () => {
    const spiele = (): Partie => { const p = land(); while (monat(p) < WAHL.erste - 1) { p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 200; schritt(p); } return p; };
    const p = spiele(), [s] = p.staaten;
    expect(s.gegner!.reise).toHaveLength(4);
    expect(spiele().staaten[0].gegner).toEqual(s.gegner);
    // Auch ein anderer Würfelstand ändert daran nichts.
    const antritt = (zufall: number) => { const q = land(), [t] = q.staaten; q.takt = 18 * schritteProMonat(q); q.zufall = zufall; gegnerMonat(q, t, ursachen(q, t), 12); expect(q.zufall).toBe(zufall); return t.gegner; };
    expect(antritt(1)).toEqual(antritt(99999));
  });
});

describe('Wahl ohne Würfel', () => {
  it('das Ergebnis ist die Stimmung, gleich wie der Zufall steht', () => {
    for (const wert of [35, 48.9, 51.1, 62]) {
      const p = land(), [s] = p.staaten;
      setzeStimmung(p, wert);
      p.zufall = 12345;
      waehle(p, s);
      expect(s.politik.letzteWahl).toMatchObject({ gewonnen: wert >= WAHL.noetig, rechnung: { tag: 0 } });
      expect(s.politik.letzteWahl!.anteil).toBeCloseTo(wert);
      expect(p.zufall).toBe(12345);
    }
  });

  it('bei knappem Stand entscheidet, wer hingeht: Zufriedene eher, Hungernde seltener', () => {
    const p = land(), [s] = p.staaten;
    // Je Gruppe weit auseinander, im ganzen Land fast genau die Hälfte
    setzeStimmung(p, { arbeiter: 62, bauern: 40, unternehmer: 40 });
    setzeStimmung(p, { arbeiter: 62 + (49.9 - s.politik.zustimmung) * 2, bauern: 40, unternehmer: 40 });
    const satt = wahlaussicht(s);
    expect(Math.abs(s.politik.zustimmung - WAHL.noetig)).toBeLessThan(WAHL.knapp);
    expect(satt.beteiligung!.anhaenger).toBeGreaterThan(satt.beteiligung!.gegner);
    expect(satt.beteiligung!.punkte).toBeGreaterThan(0);
    expect(satt.anteil).toBeGreaterThanOrEqual(WAHL.noetig);
    s.hunger = 0.3;
    const hungrig = wahlaussicht(s);
    expect(hungrig.beteiligung!.anhaenger).toBeLessThan(hungrig.beteiligung!.gegner);
    expect(hungrig.anteil).toBeLessThan(WAHL.noetig);
    s.hunger = 1;
    expect(wahlaussicht(s).beteiligung!.punkte).toBe(-WAHL.knapp);
  });

  it('die letzte Umfrage sagt genau das Ergebnis voraus, und am Wahlabend geht die Rechnung auf', () => {
    const p = land(), [s] = p.staaten;
    s.hunger = 0.1;
    p.takt = WAHL.erste * schritteProMonat(p);
    setzeStimmung(p, { arbeiter: 58, bauern: 44, unternehmer: 43 });
    setzeStimmung(p, { arbeiter: 58 + (50.2 - s.politik.zustimmung) * 2, bauern: 44, unternehmer: 43 });
    s.politik.verlauf = [50, 50, 50];
    const u = umfrage(p, 0)!;
    waehle(p, s);
    expect(s.politik.letzteWahl!.anteil).toBeCloseTo(u.anteil);
    expect(s.politik.letzteWahl!.rechnung.tag).toBeCloseTo(u.beteiligung!.punkte);
    const { grundwert, gruende, unterwegs } = landesgruende(p, s);
    expect(grundwert + gruende.reduce((n, g) => n + g.zahl, 0) + unterwegs + u.beteiligung!.punkte).toBeCloseTo(u.anteil);
    const abend = wahlabend(p)!;
    expect(abend.zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(abend.anteil, 0);
    expect(abend.zeilen.some(z => z.text === 'Viele deiner Anhänger blieben zu Hause')).toBe(true);
    expect(imSchnitt(s, s.politik.letzteWahl!.bezirke)).toBeCloseTo(abend.anteil);
  });

  it('die Umfrage vom letzten Tag gilt auch dann, wenn die Abrechnung am selben Abend alles ändert', () => {
    for (const umfang of ['land', 'europa'] as const) for (const [wert, hunger] of [[49.6, 0], [50.4, 0], [50.4, 0.2], [44, 0], [58, 0]]) {
      const p = neuePartie(3, profilVon('westdeutschland'), umfang), [s] = p.staaten;
      s.ereignisAb = 1e9;
      p.takt = WAHL.erste * schritteProMonat(p) - 1;
      setzeStimmung(p, { arbeiter: wert + 6, bauern: wert - 6, unternehmer: wert - 6 });
      setzeStimmung(p, { arbeiter: wert + 6 + wert - s.politik.zustimmung, bauern: wert - 6 + wert - s.politik.zustimmung, unternehmer: wert - 6 + wert - s.politik.zustimmung });
      s.hunger = hunger;
      // Ab jetzt ist nichts mehr zu essen da. Das spürt das Land am Monatsende, die Wahl ist da schon gelaufen.
      s.vorrat.nahrung = 0;
      s.politik.verlauf = [wert, wert];
      const u = umfrage(p, 0)!, leute = s.bezirke.map(b => b.einwohner);
      expect(u.in).toBe(1);
      schritt(p);
      const w = s.politik.letzteWahl!;
      expect(w.anteil, `${umfang} ${wert} ${hunger}`).toBeCloseTo(u.anteil, 9);
      expect(w.bezirke).toEqual(u.bezirke);
      expect(imSchnitt(s, w.bezirke, leute)).toBeCloseTo(w.anteil);
      expect(!!p.ende).toBe(!w.gewonnen);
      const abend = wahlabend(p)!;
      expect(abend.kurve.at(-1)).toMatchObject({ monat: WAHL.erste, wert: w.anteil });
      expect(abend.zeilen.reduce((n, z) => n + z.zahl, 0)).toBeCloseTo(zehntelProzent(w.anteil));
    }
  });

  it('49,97 sind verloren und stehen auch mit einer Stelle nie als 50,0 da', () => {
    const p = land(), [s] = p.staaten;
    p.takt = WAHL.erste * schritteProMonat(p);
    setzeStimmung(p, 49.97);
    waehle(p, s, { aussicht: { ...wahlaussicht(s), anteil: 49.97 }, lage: landesgruende(p, s) });
    expect(p.ende!.text).toMatch(/^Nur 49,9 % haben für dich gestimmt\. Nötig waren 50 %\./);
    expect([49.94, 49.97, 50, 50.04, 50.06].map(zehntelProzent)).toEqual([49.9, 49.9, 50, 50, 50.1]);
  });

  it('dreht die Beteiligung das Ergebnis, sagt die Anzeige warum', () => {
    const p = land(), [s] = p.staaten, text = () => ampel(p).find(a => a.wert === 'stimmung')!.text;
    p.takt = (WAHL.erste - 2) * schritteProMonat(p);
    setzeStimmung(p, 50.6);
    expect(wahlstand(p, s)).toMatchObject({ fehlt: 0, knapp: true, warum: null });
    s.hunger = 0.3;
    expect(wahlstand(p, s)).toMatchObject({ fehlt: 1, knapp: true, warum: 'viele deiner Anhänger bleiben zu Hause' });
    expect(text()).toBe('51 von 100 sind für dich. Zur Wahl in 2 Monaten fehlt ein Punkt, denn viele deiner Anhänger bleiben zu Hause.');
    s.hunger = 0;
    setzeStimmung(p, { arbeiter: 72, bauern: 30, unternehmer: 30 });
    setzeStimmung(p, { arbeiter: 72 + (49.8 - s.politik.zustimmung) * 2, bauern: 30, unternehmer: 30 });
    expect(wahlstand(p, s)).toMatchObject({ fehlt: 0, warum: 'deine Anhänger gehen eher hin' });
    expect(text()).toMatch(/^49 von 100 sind für dich\. Die Wahl ist in 2 Monaten\. Es reicht knapp, denn deine Anhänger gehen eher hin\.$/);
  });
});

describe('Weltmarkt mit Ursache', () => {
  // Karte und Volk zählen hier nicht. Eine Partie genügt für alle Startwerte, eine neue Karte kostet jedes Mal Zeit.
  const grund = JSON.stringify(land());
  const welt = (startwert: number): Partie => { const p: Partie = JSON.parse(grund); p.startwert = startwert; return p; };
  /** Nur der Weltmarkt vergeht, der Rest der Partie steht still. */
  const verlauf = (startwert: number, bis: number): { nr: number; angesagt: number }[] => {
    const p = welt(startwert), liste: { nr: number; angesagt: number }[] = [];
    for (let m = 1; m <= bis; m++) { p.takt = m * schritteProMonat(p); const vorher = p.weltlage; weltlageMonat(p, p.staaten); if (p.weltlage && p.weltlage !== vorher) liste.push({ nr: p.weltlage.nr, angesagt: m }); }
    return liste;
  };

  it('jede Weltlage folgt auf eine Ursache, die man vorher sieht', () => {
    const gesehen = new Set<number>();
    for (let w = 1; w <= 40; w++) {
      const p = welt(w), liste = verlauf(w, 120);
      liste.forEach(({ nr, angesagt }, i) => {
        const { ursache } = WELTLAGEN[nr], k = konjunktur(p, angesagt);
        gesehen.add(nr);
        if (ursache === 'duerre') { expect(jahreswetter(p, Math.floor(angesagt / 12)).sommer).toBe('trocken'); expect(angesagt % 12).toBeGreaterThanOrEqual(5); expect(angesagt % 12).toBeLessThanOrEqual(8); }
        else { expect(k.laune).toBe(ursache); expect(k.seit).toBeGreaterThanOrEqual(WELTLAGE_REGEL.anlauf); }
        expect(angesagt + WELTLAGE_REGEL.vorher).toBeGreaterThanOrEqual(WELTLAGE_REGEL.erste);
        if (i) expect(nr).not.toBe(liste[i - 1].nr);
      });
      // Es wird weder still noch hektisch.
      expect(liste.length, `Startwert ${w}`).toBeGreaterThanOrEqual(4);
      expect(liste.length, `Startwert ${w}`).toBeLessThanOrEqual(7);
    }
    expect(gesehen.size).toBe(WELTLAGEN.length);
  });

  it('auf Hochbetrieb folgt nie sofort Flaute, dazwischen liegt immer eine Zeit zum Umstellen', () => {
    for (let w = 1; w <= 40; w++) {
      const p = welt(w), launen = Array.from({ length: 200 }, (_, m) => konjunktur(p, m).laune), wechsel = launen.filter((x, i) => i && x !== launen[i - 1]);
      wechsel.forEach((x, i) => { if (i) expect(`${wechsel[i - 1]} ${x}`).toMatch(/^(hochbetrieb abschwung|abschwung flaute|flaute aufschwung|aufschwung hochbetrieb)$/); });
    }
  });

  it('wer viel Erz kauft, bekommt die Knappheit zuerst beim Erz zu spüren', () => {
    const p = land(1);
    p.markt.erz.nachfrage = 5;
    for (let m = 1; m <= 60 && !p.weltlage; m++) { p.takt = m * schritteProMonat(p); weltlageMonat(p, p.staaten); }
    expect(WELTLAGEN[p.weltlage!.nr]).toMatchObject({ ware: 'erz', ursache: 'hochbetrieb' });
  });

  it('das Handelsblatt trennt, wie die Geschäfte laufen, von dem, was gerade einen Preis bewegt', () => {
    const p = land(1), blatt = () => handelsansicht(p, null);
    for (let m = 1; m <= 60 && !p.weltlage; m++) { p.takt = m * schritteProMonat(p); weltlageMonat(p, p.staaten); }
    const w = WELTLAGEN[p.weltlage!.nr];
    expect(blatt()).toMatchObject({ weltlage: null, anzeichen: expect.stringContaining(w.vorbote) });
    expect(blatt().anzeichen).toMatch(/In 2 Monaten wird \S+ (teurer|billiger)\.$/);
    p.takt = p.weltlage!.ab * schritteProMonat(p);
    expect(blatt()).toMatchObject({ weltlage: { text: w.text }, anzeichen: null });
    expect(blatt().konjunktur.text).not.toBe(w.text);
  });

  it('ein trockener Sommer steht ab April im Handelsblatt, ein anderer nie', () => {
    const p = land();
    for (let w = 1; w <= 12; w++) for (let m = 0; m < 24; m++) {
      p.startwert = w;
      p.takt = m * schritteProMonat(p);
      const trocken = jahreswetter(p, Math.floor(m / 12)).sommer === 'trocken' && m % 12 >= 3 && m % 12 <= 8;
      expect(handelsansicht(p, null).anzeichen, `${w} ${m}`).toBe(trocken ? TROCKEN : null);
    }
  });

  it('jeder Startwert gibt eine gültige Weltwirtschaft, auch 0 und negative', () => {
    const p = land();
    for (const w of [0, -1, -12345, 2 ** 31]) {
      p.startwert = w;
      for (let m = 0; m < 120; m++) { const { seit, laune } = konjunktur(p, m); expect(seit).toBeGreaterThanOrEqual(1); expect(['hochbetrieb', 'aufschwung', 'abschwung', 'flaute']).toContain(laune); }
      // Auch der erste Monat hat eine Vorgeschichte, und die geht ohne Sprung weiter.
      const vorher = Array.from({ length: 48 }, (_, i) => konjunktur(p, i - 24).laune).filter((x, i, a) => i && x !== a[i - 1]);
      expect(new Set(vorher).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('mitten in einer Krise gespeichert, geht es genauso weiter, und verdorbene Stände fallen auf', () => {
    const p = land(1);
    for (let m = 1; m <= 60 && !p.weltlage; m++) { p.takt = m * schritteProMonat(p); weltlageMonat(p, p.staaten); }
    const geladen = ausText(alsText(p));
    expect(geladen.ok && geladen.partie).toEqual(p);
    const kaputt = (aendere: (x: Partie) => void): boolean => { const x: Partie = JSON.parse(JSON.stringify(p)); aendere(x); return ausText(alsText(x)).ok; };
    expect(kaputt(() => {})).toBe(true);
    expect(kaputt(x => { delete x.weltlagenBisher; })).toBe(true);
    expect(kaputt(x => { (x.weltlage as { nr: unknown }).nr = 'length'; })).toBe(false);
    expect(kaputt(x => { x.weltlage!.nr = WELTLAGEN.length; })).toBe(false);
    expect(kaputt(x => { (x.weltlagenBisher as unknown[]) = ['map']; })).toBe(false);
    expect(kaputt(x => { x.staaten[0].bezirke[0].zorn = { arbeiter: 2 }; })).toBe(true);
    expect(kaputt(x => { x.staaten[0].bezirke[0].zorn = { arbeiter: -50 }; })).toBe(false);
    expect(kaputt(x => { (x.staaten[0].bezirke[0].zorn as unknown) = 2; })).toBe(false);
  });
});

describe('Streik ohne Würfel', () => {
  const laufe = (p: Partie, stimmung: number, monate: number, bauern = 55): number | null => {
    for (let m = 0; m < monate; m++) {
      for (let i = 0; i < 48; i++) { if (i === 0) { p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 200; setzeStimmung(p, { arbeiter: stimmung, bauern, unternehmer: 55 }); } immerWeiter(p); }
      if (p.staaten[0].bezirke[0].streik) return m + 1;
    }
    return null;
  };

  it('Ärger staut sich an, die Vorhersage stimmt auf den Monat, und Mitbestimmung schiebt ihn hinaus', () => {
    const p = insel(7), [s] = p.staaten;
    teile(p, 40, 40);
    laufe(p, 20, 1);
    expect(p.meldungen.some(m => /Es gärt unter den Arbeitern in Osten/.test(m.text))).toBe(true);
    const gefahr = streikgefahr(p, s, s.bezirke[0])!;
    expect(gefahr).toMatchObject({ gruppe: 'arbeiter', in: STREIK.geduld - 1 });
    expect(laufe(p, 20, 10)).toBe(gefahr.in);
    const q = insel(7);
    teile(q, 40, 40);
    q.staaten[0].politik.gesetze.mitbestimmung = 1;
    expect(laufe(q, 20, 12)).toBeGreaterThan(STREIK.geduld);
  });

  it('ruhige Monate bauen den Ärger wieder ab, und beides übersteht das Speichern', () => {
    const p = insel(7), [s] = p.staaten;
    teile(p, 40, 40);
    laufe(p, 20, 2);
    expect(s.bezirke[0].zorn).toEqual({ arbeiter: 2 });
    expect(ausText(alsText(p)).ok).toBe(true);
    laufe(p, 60, 2);
    expect(s.bezirke[0].zorn).toEqual({});
    expect(streikgefahr(p, s, s.bezirke[0])).toBeNull();
    expect(monat(p)).toBe(4);
  });

  it('jede Gruppe staut ihren eigenen Ärger an: Wütende Arbeiter schützen nicht vor den Bauern', () => {
    const p = insel(7), [s] = p.staaten;
    teile(p, 40, 40);
    s.politik.gesetze.mitbestimmung = 2;
    // Volle Mitsprache bremst nur die Arbeiter. Die Bauern sind nach drei Monaten so weit.
    laufe(p, 20, 1, 20);
    expect(p.meldungen.some(m => /Es gärt unter den Arbeitern und Bauern in Osten/.test(m.text))).toBe(true);
    expect(streikgefahr(p, s, s.bezirke[0])).toMatchObject({ gruppe: 'bauern', in: STREIK.geduld - 1 });
    expect(laufe(p, 20, 10, 20)).toBe(STREIK.geduld - 1);
    expect(s.bezirke[0].streik).toMatchObject({ gruppe: 'bauern' });
  });

  it('beruhigen sich die einen und kochen die anderen hoch, fängt deren Ärger bei null an', () => {
    const p = insel(7), [s] = p.staaten;
    teile(p, 40, 40);
    laufe(p, 20, 2);
    expect(laufe(p, 55, 1, 20)).toBeNull();
    expect(s.bezirke[0].zorn).toEqual({ arbeiter: 1, bauern: 1 });
    expect(streikgefahr(p, s, s.bezirke[0])).toMatchObject({ gruppe: 'bauern', in: STREIK.geduld - 1 });
  });
});
