import { describe, expect, it } from 'vitest';
import { alsText, ausText, konjunktur, landesgruende, monat, neuePartie, profilVon, schritteProMonat, streikgefahr, umfrage, wahlaussicht, type Partie } from '../src/logik';
import { waehle } from '../src/logik/wahl';
import { weltlageMonat } from '../src/logik/weltlage';
import { jahreswetter } from '../src/logik/lagewerte';
import { wahlabend } from '../src/lagesicht';
import { WELTLAGE_REGEL, WELTLAGEN } from '../src/werte/ereignisse';
import { STREIK, WAHL } from '../src/werte/politik';
import { immerWeiter, insel, setzeStimmung, teile } from './hilfen';

const land = (startwert = 7): Partie => neuePartie(startwert, profilVon('westdeutschland'), 'land');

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
  });
});

describe('Weltmarkt mit Ursache', () => {
  /** Nur der Weltmarkt vergeht, der Rest der Partie steht still. */
  const verlauf = (startwert: number, bis: number): { nr: number; angesagt: number }[] => {
    const p = land(startwert), liste: { nr: number; angesagt: number }[] = [];
    for (let m = 1; m <= bis; m++) { p.takt = m * schritteProMonat(p); const vorher = p.weltlage; weltlageMonat(p, p.staaten); if (p.weltlage && p.weltlage !== vorher) liste.push({ nr: p.weltlage.nr, angesagt: m }); }
    return liste;
  };

  it('jede Weltlage folgt auf eine Ursache, die man vorher sieht', () => {
    const gesehen = new Set<number>();
    for (let w = 1; w <= 40; w++) {
      const p = land(w), liste = verlauf(w, 120);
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
      const p = land(w), launen = Array.from({ length: 200 }, (_, m) => konjunktur(p, m).laune), wechsel = launen.filter((x, i) => i && x !== launen[i - 1]);
      wechsel.forEach((x, i) => { if (i) expect(`${wechsel[i - 1]} ${x}`).toMatch(/^(hochbetrieb abschwung|abschwung flaute|flaute aufschwung|aufschwung hochbetrieb)$/); });
    }
  });

  it('wer viel Erz kauft, bekommt die Knappheit zuerst beim Erz zu spüren', () => {
    const p = land(1);
    p.markt.erz.nachfrage = 5;
    for (let m = 1; m <= 60 && !p.weltlage; m++) { p.takt = m * schritteProMonat(p); weltlageMonat(p, p.staaten); }
    expect(WELTLAGEN[p.weltlage!.nr]).toMatchObject({ ware: 'erz', ursache: 'hochbetrieb' });
  });
});

describe('Streik ohne Würfel', () => {
  const laufe = (p: Partie, stimmung: number, monate: number, vorher: (x: Partie) => void = () => {}): number | null => {
    for (let m = 0; m < monate; m++) {
      for (let i = 0; i < 48; i++) { if (i === 0) { vorher(p); p.staaten[0].vorrat.nahrung = p.staaten[0].vorrat.kohle = 200; setzeStimmung(p, { arbeiter: stimmung, bauern: 55, unternehmer: 55 }); } immerWeiter(p); }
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
    expect(s.bezirke[0].zorn).toBe(2);
    expect(ausText(alsText(p)).ok).toBe(true);
    laufe(p, 60, 2);
    expect(s.bezirke[0].zorn).toBe(0);
    expect(streikgefahr(p, s, s.bezirke[0])).toBeNull();
    expect(monat(p)).toBe(4);
  });
});
