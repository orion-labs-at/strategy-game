import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, arbeitskraefte, ausText, betriebstempo, fuehreAus, haltungen, neuePartie, schritt, type Aktion, type Partie } from '../src/logik';
import { GESETZE, GESETZLISTE, GRUPPEN, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, WAHL, type Gesetz } from '../src/werte/politik';
import { neuesSpiel } from '../src/schnittstelle';
import { errichte, testspieler } from './hilfen';

let p: Partie;
beforeEach(() => { p = neuePartie(7); });
const q = (x = p) => x.staaten[0].politik;
const tue = (a: Aktion, x = p) => fuehreAus(x, 0, a);
const monate = (n: number, x = p): void => { for (let i = 0; i < n * 48; i++) { x.staaten[0].vorrat.nahrung = Math.max(x.staaten[0].vorrat.nahrung, 50); schritt(x); } };
const ja = (g: Gesetz, stufe: number) => haltungen(p, p.staaten[0], g, stufe).reduce((n, h) => n + h.ja, 0);

describe('Werte', () => {
  it('ergeben 100 Sitze und ganze Gruppen', () => {
    expect(PARTEILISTE.reduce((n, x) => n + PARTEIEN[x].sitze, 0)).toBe(100);
    expect(GRUPPENLISTE.reduce((n, g) => n + GRUPPEN[g].anteil, 0)).toBeCloseTo(1);
    expect(GESETZLISTE).toHaveLength(8);
    for (const g of GESETZLISTE) expect(GESETZE[g].stufen.length).toBeGreaterThan(1);
  });
});

describe('Parlament', () => {
  it('stimmt nach drei Monaten ab und sperrt das Gesetz danach für ein Jahr', () => {
    expect(ja('schule', 1)).toBeGreaterThanOrEqual(PARLAMENT.mehrheit);
    expect(tue({ art: 'antrag', gesetz: 'schule', stufe: 1 }).ok).toBe(true);
    monate(2);
    expect(q().gesetze.schule).toBe(0);
    monate(1);
    expect(q().gesetze.schule).toBe(1);
    expect(q().antrag).toBeNull();
    expect(tue({ art: 'antrag', gesetz: 'schule', stufe: 0 })).toMatchObject({ ok: false, grund: expect.stringMatching(/12 Monaten/) });
  });

  it('lehnt ab, was keine Mehrheit hat, und verlangt für das Pressegesetz zwei Drittel', () => {
    expect(ja('steuern', 2)).toBeLessThan(PARLAMENT.mehrheit);
    tue({ art: 'antrag', gesetz: 'presse', stufe: 1 });
    const stimmen = ja('presse', 1);
    expect(stimmen).toBeGreaterThanOrEqual(PARLAMENT.mehrheit);
    expect(stimmen).toBeLessThan(PARLAMENT.verfassungsmehrheit);
    monate(3);
    expect(q().gesetze.presse).toBe(0);
    expect(p.meldungen.some(m => /Abgelehnt: Pressegesetz/.test(m.text))).toBe(true);
  });

  it('nennt bei unmöglichen Anträgen den Grund und ändert nichts', () => {
    const vorher = alsText(p);
    for (const a of [{ art: 'antrag', gesetz: 'steuern', stufe: 1 }, { art: 'antrag', gesetz: 'steuern', stufe: 9 }, { art: 'zusage', partei: 'wirtschaft' }, { art: 'rede' }, { art: 'zurueckziehen' }] as Aktion[]) {
      const e = tue(a);
      expect(e.ok, a.art).toBe(false);
      if (!e.ok) expect(e.grund.length).toBeGreaterThan(10);
    }
    expect(alsText(p)).toBe(vorher);
    tue({ art: 'antrag', gesetz: 'rente', stufe: 1 });
    expect(tue({ art: 'antrag', gesetz: 'schule', stufe: 1 })).toMatchObject({ ok: false });
  });

  it('gewinnt Stimmen durch Zusagen und Reden, eine gebrochene Zusage rächt sich', () => {
    tue({ art: 'antrag', gesetz: 'arbeitszeit', stufe: 2 });
    const haltung = () => haltungen(p, p.staaten[0], 'arbeitszeit', 2).find(h => h.partei === 'nationale')!.wert, vorher = haltung();
    expect(tue({ art: 'zusage', partei: 'nationale' }).ok).toBe(true);
    expect(haltung()).toBe(vorher + PARLAMENT.zusage);
    const geld = p.staaten[0].geld;
    expect(tue({ art: 'rede' }).ok).toBe(true);
    expect(p.staaten[0].geld).toBe(geld - PARLAMENT.redeKosten);
    expect(haltung()).toBeGreaterThan(vorher + PARLAMENT.zusage);
    monate(3);
    expect(q().gesetze.arbeitszeit).toBe(2);
    expect(q().zusagen).toHaveLength(1);
    const { gesetz, stufe } = q().zusagen[0], davor = haltungen(p, p.staaten[0], gesetz, stufe).find(h => h.partei === 'nationale')!.wert;
    monate(PARLAMENT.zusageFrist);
    expect(q().zusagen).toHaveLength(0);
    expect(haltungen(p, p.staaten[0], gesetz, stufe).find(h => h.partei === 'nationale')!.wert).toBeLessThan(davor - 20);
    expect(tue({ art: 'antrag', gesetz: 'schule', stufe: 1 }).ok).toBe(true);
    expect(tue({ art: 'zusage', partei: 'nationale' })).toMatchObject({ ok: false });
  });

  it('löst eine Zusage ein, wenn das versprochene Gesetz kommt', () => {
    tue({ art: 'antrag', gesetz: 'hoefe', stufe: 1 });
    expect(tue({ art: 'zusage', partei: 'buergerforum' }).ok).toBe(true);
    expect(q().zusagen[0]).toMatchObject({ gesetz: 'schule', stufe: 1 });
    monate(3);
    tue({ art: 'antrag', gesetz: 'schule', stufe: 1 });
    monate(3);
    expect(q().zusagen).toHaveLength(0);
    monate(14);
    expect(q().groll.buergerforum).toBeUndefined();
  });
});

describe('Wirkung der Gesetze', () => {
  it('läuft über sechs Monate an', () => {
    p.staaten[0].vorrat.holz = p.staaten[0].vorrat.stein = 200;
    const hof = errichte(p, 'bauernhof'), vorher = betriebstempo(p, hof);
    q().gesetze.hoefe = 1;
    q().wechsel.hoefe = { von: 0, seit: Math.floor(p.takt / 48) };
    expect(betriebstempo(p, hof)).toBeCloseTo(vorher);
    monate(3);
    expect(betriebstempo(p, hof) / vorher).toBeCloseTo(1.1, 1);
    monate(6);
    expect(betriebstempo(p, hof) / vorher).toBeCloseTo(1.2, 1);
  });

  it('bringt der Staatskasse mehr Steuern und zieht Dienstpflichtige von der Arbeit ab', () => {
    const s = p.staaten[0], frei = arbeitskraefte(p, 0);
    monate(1);
    const mittel = s.vormonat.steuern;
    q().gesetze.steuern = 2;
    q().gesetze.wehrdienst = 1;
    monate(1);
    expect(s.vormonat.steuern).toBeGreaterThan(mittel * 1.3);
    s.einwohner = 34;
    expect(arbeitskraefte(p, 0)).toBeLessThan(frei);
  });
});

describe('Volk und Wahl', () => {
  it('nennt zu jeder Gruppe Gründe mit Zahlen', () => {
    monate(2);
    for (const g of GRUPPENLISTE) {
      expect(q().stimmung[g]).toBeGreaterThan(0);
      for (const [text, wert] of q().gruende[g]) { expect(text.length).toBeGreaterThan(3); expect(Math.abs(wert)).toBeGreaterThanOrEqual(0.8); }
    }
  });

  it('wählt nach 30 und dann alle 48 Monate, immer mit 100 Sitzen', () => {
    monate(WAHL.erste - 1);
    for (const g of GRUPPENLISTE) q().stimmung[g] = 65;
    monate(1);
    expect(p.ende).toBeNull();
    expect(q().wahl).toBe(WAHL.erste + WAHL.alle);
    expect(PARTEILISTE.reduce((n, x) => n + q().sitze[x], 0)).toBe(100);
  });

  it('beendet die Amtszeit nach schlechter Politik, im freien Spiel geht es weiter', () => {
    const spiel = neuesSpiel(7), stand = JSON.parse(spiel.speichern());
    Object.assign(stand.staaten[0].politik.gesetze, { steuern: 2, arbeitszeit: 0, presse: 1 });
    spiel.laden(JSON.stringify(stand));
    spiel.befehl({ art: 'pause', an: false });
    for (let i = 0; i < 48 * 40 && !spiel.lage().ende; i++) spiel.vergehe(0.25);
    expect(['abgewaehlt', 'gestuerzt']).toContain(spiel.lage().ende!.art);
    const { monat } = spiel.lage().zeit;
    for (let i = 0; i < 100; i++) spiel.vergehe(0.25);
    expect(spiel.lage().zeit.monat).toBe(monat);
    expect(spiel.befehl({ art: 'antrag', gesetz: 'rente', stufe: 1 }).ok).toBe(false);
    expect(spiel.befehl({ art: 'weiterspielen' }).ok).toBe(true);
    for (let i = 0; i < 100; i++) spiel.vergehe(0.25);
    expect(spiel.lage().zeit.monat).toBeGreaterThan(monat);
  });

  it('stürzt eine Regierung, der niemand mehr folgt', () => {
    for (let i = 0; i < 8 && !p.ende; i++) { for (const g of GRUPPENLISTE) q().stimmung[g] = 10; monate(1); }
    expect(p.ende).toMatchObject({ art: 'gestuerzt' });
  });

  it('belohnt gute Politik und bestraft Untätigkeit auf Dauer', { timeout: 60_000 }, () => {
    const untaetig = testspieler(303, 130).p, klug = testspieler(303, 130, x => {
      const s = x.staaten[0].politik;
      // Reformen kosten: erst muss die Wirtschaft tragen, dann kommt eins nach dem anderen.
      if (s.antrag || x.staaten[0].geld < 250) return;
      const offen = s.zusagen[0];
      if (offen && tue({ art: 'antrag', gesetz: offen.gesetz, stufe: offen.stufe }, x).ok) return;
      for (const [gesetz, stufe] of [['schule', 1], ['rente', 1], ['arbeitszeit', 2], ['hoefe', 1], ['auflagen', 1]] as [Gesetz, number][]) {
        if (s.gesetze[gesetz] !== stufe && tue({ art: 'antrag', gesetz, stufe }, x).ok) return;
      }
    }).p;
    const wahlen = (x: Partie) => x.meldungen.filter(m => /^Wahl/.test(m.text)).map(m => /gewonnen/.test(m.text));
    expect(wahlen(untaetig).at(-1)).toBe(false);
    expect(wahlen(klug).at(-1)).toBe(true);
    // Der Monat vor der letzten Wahl, denn nach einer Niederlage beginnt im freien Spiel die Stimmung neu.
    const vorWahl = (x: Partie) => q(x).verlauf.at(-6)!;
    expect(vorWahl(klug)).toBeGreaterThan(vorWahl(untaetig) + 6);
  });
});

describe('Presse und Versprechen', () => {
  it('druckt ein Ereignis in mehreren Blättern, unter Aufsicht ohne Kritik, dafür mit Flugblatt', () => {
    // Die Schulpflicht kommt durch: Das Wirtschaftsblatt darf unter Aufsicht nur gute Nachrichten bringen.
    const blaetter = (aufsicht: number) => {
      p = neuePartie(7);
      q().gesetze.presse = aufsicht;
      tue({ art: 'antrag', gesetz: 'schule', stufe: 1 });
      monate(3);
      return q().zeitung.at(-1)!.texte.map(t => t.blatt);
    };
    expect(blaetter(0)).toEqual(['rundfunk', 'tagblatt', 'rufer', 'boerse']);
    expect(blaetter(1)).toEqual(['rundfunk', 'boerse', 'flugblatt']);
  });

  it('hebt die Stimmung sofort und prüft das Versprechen nach zehn Monaten', () => {
    const vorher = q().zustimmung;
    expect(tue({ art: 'versprechen', was: 'gueter' }).ok).toBe(true);
    expect(q().zustimmung).toBeGreaterThan(vorher + 5);
    expect(tue({ art: 'versprechen', was: 'brot' })).toMatchObject({ ok: false });
    monate(10);
    expect(q().versprechen).toBeNull();
    expect(p.meldungen.some(m => /Versprechen gebrochen/.test(m.text))).toBe(true);
    expect(q().glaubwuerdig).toBeLessThan(0.7);
  });
});

it('Speichern und Laden mit Politik verändert den Verlauf nicht', () => {
  tue({ art: 'antrag', gesetz: 'rente', stufe: 1 });
  tue({ art: 'zusage', partei: 'buergerforum' });
  monate(1);
  const e = ausText(alsText(p));
  if (!e.ok) throw new Error(e.grund);
  monate(34);
  monate(34, e.partie);
  expect(alsText(e.partie)).toBe(alsText(p));
  const kaputt = JSON.parse(alsText(p));
  delete kaputt.staaten[0].politik.sitze;
  expect(ausText(JSON.stringify(kaputt)).ok).toBe(false);
});
