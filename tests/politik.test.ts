import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, ausText, baukosten, betriebstempo, fuehreAus, gebaeudeVon, haltungen, istErfuellt, neuePartie, schritt, versprechenProblem, versprechenStand, type Aktion, type Partie } from '../src/logik';
import { setzeGebaeude } from '../src/logik/bauen';
import { ANTEILE, GESETZE, GESETZLISTE, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, VERSPRECHEN_REGEL, WAHL, type Gesetz } from '../src/werte/politik';
import { GEBAEUDE } from '../src/werte/gebaeude';
import { neuesSpiel } from '../src/schnittstelle';
import { bauplatz, errichte, setzeStimmung, testspieler } from './hilfen';

let p: Partie;
beforeEach(() => { p = neuePartie(7); });
const q = (x = p) => x.staaten[0].politik;
const tue = (a: Aktion, x = p) => fuehreAus(x, 0, a);
const monate = (n: number, x = p): void => { for (let i = 0; i < n * 48; i++) { x.staaten[0].vorrat.nahrung = Math.max(x.staaten[0].vorrat.nahrung, 50); schritt(x); } };
const ja = (g: Gesetz, stufe: number) => haltungen(p, p.staaten[0], g, stufe).reduce((n, h) => n + h.ja, 0);

describe('Werte', () => {
  it('ergeben 100 Sitze und ganze Gruppen', () => {
    expect(PARTEILISTE.reduce((n, x) => n + PARTEIEN[x].sitze, 0)).toBe(100);
    for (const [ort, a] of Object.entries(ANTEILE)) expect(GRUPPENLISTE.reduce((n, g) => n + a[g], 0), ort).toBeCloseTo(1);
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
    expect(ja('mitbestimmung', 2)).toBeLessThan(PARLAMENT.mehrheit);
    tue({ art: 'antrag', gesetz: 'presse', stufe: 1 });
    const stimmen = ja('presse', 1);
    expect(stimmen).toBeGreaterThanOrEqual(PARLAMENT.mehrheit);
    expect(stimmen).toBeLessThan(PARLAMENT.verfassungsmehrheit);
    monate(3);
    expect(q().gesetze.presse).toBe(0);
    expect(p.meldungen.some(m => /Abgelehnt: .*Beim Gesetz Pressegesetz bleibt alles, wie es ist/.test(m.text))).toBe(true);
  });

  it('nennt bei unmöglichen Anträgen den Grund und ändert nichts', () => {
    const vorher = alsText(p);
    for (const a of [{ art: 'antrag', gesetz: 'arbeitszeit', stufe: 1 }, { art: 'antrag', gesetz: 'arbeitszeit', stufe: 9 }, { art: 'antrag', gesetz: 'steuern', stufe: 1 }, { art: 'zusage', partei: 'wirtschaft' }, { art: 'rede' }, { art: 'zurueckziehen' }] as Aktion[]) {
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
    const haltung = () => haltungen(p, p.staaten[0], 'arbeitszeit', 2).find(h => h.partei === 'hofbund')!.wert, vorher = haltung();
    expect(tue({ art: 'zusage', partei: 'hofbund' }).ok).toBe(true);
    expect(haltung()).toBe(vorher + PARLAMENT.zusage);
    const geld = p.staaten[0].geld;
    expect(tue({ art: 'rede' }).ok).toBe(true);
    expect(p.staaten[0].geld).toBe(geld - PARLAMENT.redeKosten);
    expect(haltung()).toBeGreaterThan(vorher + PARLAMENT.zusage);
    monate(3);
    expect(q().gesetze.arbeitszeit).toBe(2);
    expect(q().zusagen).toHaveLength(1);
    const { gesetz, stufe } = q().zusagen[0], davor = haltungen(p, p.staaten[0], gesetz, stufe).find(h => h.partei === 'hofbund')!.wert;
    monate(PARLAMENT.zusageFrist);
    expect(q().zusagen).toHaveLength(0);
    expect(haltungen(p, p.staaten[0], gesetz, stufe).find(h => h.partei === 'hofbund')!.wert).toBeLessThan(davor - 20);
    expect(tue({ art: 'antrag', gesetz: 'schule', stufe: 1 }).ok).toBe(true);
    expect(tue({ art: 'zusage', partei: 'hofbund' })).toMatchObject({ ok: false });
  });

  it('löst eine Zusage ein, wenn das versprochene Gesetz kommt', () => {
    tue({ art: 'antrag', gesetz: 'hoefe', stufe: 1 });
    expect(tue({ art: 'zusage', partei: 'arbeiterpartei' }).ok).toBe(true);
    expect(q().zusagen[0]).toMatchObject({ gesetz: 'arbeitszeit', stufe: 2 });
    monate(3);
    // Umstritten ist das Gesetz auch mit der Zusage. Erst ein beliebter Kanzler und eine Rede bringen es durch.
    expect(tue({ art: 'antrag', gesetz: 'arbeitszeit', stufe: 2 }).ok).toBe(true);
    expect(ja('arbeitszeit', 2)).toBeLessThan(PARLAMENT.mehrheit);
    monate(2);
    setzeStimmung(p, 90);
    p.staaten[0].geld = 200;
    expect(tue({ art: 'rede' }).ok).toBe(true);
    monate(1);
    expect(q().gesetze.arbeitszeit).toBe(2);
    expect(q().zusagen).toHaveLength(0);
    monate(14);
    expect(q().groll.arbeiterpartei).toBeUndefined();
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

  it('macht Wohnhäuser billiger, und beim Abriss verdient trotzdem niemand', () => {
    const s = p.staaten[0], voll = baukosten(p, s, 'wohnhaus');
    q().gesetze.wohnungsbau = 2;
    const billig = baukosten(p, s, 'wohnhaus');
    expect(voll).toEqual({ kosten: GEBAEUDE.wohnhaus.kosten, geld: GEBAEUDE.wohnhaus.geld });
    expect(billig.geld).toBe(Math.ceil(voll.geld / 2));
    expect(billig.kosten.holz).toBe(Math.ceil(voll.kosten.holz! / 2));
    expect(baukosten(p, s, 'muehle').geld).toBe(GEBAEUDE.muehle.geld);
    s.vorrat.holz = s.vorrat.stein = s.geld = 500;
    const { geld } = s;
    expect(tue({ art: 'bauen', typ: 'wohnhaus', feld: bauplatz(p, 'wohnhaus') }).ok).toBe(true);
    expect(s.geld).toBe(geld - billig.geld);
    const haus = Object.values(p.gebaeude).at(-1)!;
    for (let i = 0; haus.bau; i++) { expect(i).toBeLessThan(2000); schritt(p); }
    const danach = s.geld;
    expect(tue({ art: 'abreissen', gebaeude: haus.nr }).ok).toBe(true);
    expect(s.geld - danach).toBeLessThanOrEqual(billig.geld);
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
    setzeStimmung(p, 65);
    monate(1);
    expect(p.ende).toBeNull();
    expect(q().wahl).toBe(WAHL.erste + WAHL.alle);
    expect(PARTEILISTE.reduce((n, x) => n + q().sitze[x], 0)).toBe(100);
  });

  it('beendet die Amtszeit nach schlechter Politik, im freien Spiel geht es weiter', () => {
    const spiel = neuesSpiel(7, undefined, 'europa'), stand = JSON.parse(spiel.speichern());
    Object.assign(stand.staaten[0].politik.gesetze, { arbeitszeit: 0, presse: 1 });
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
    for (let i = 0; i < 8 && !p.ende; i++) { setzeStimmung(p, 10); monate(1); }
    expect(p.ende).toMatchObject({ art: 'gestuerzt' });
    expect(p.ende!.gruende.length).toBeGreaterThan(0);
    for (const [grund, wert] of p.ende!.gruende) { expect(wert).toBeLessThan(0); expect(p.ende!.text).toContain(grund); }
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
    // Das Schulgesetz kommt durch: Das Wirtschaftsblatt darf unter Aufsicht nur gute Nachrichten bringen.
    const blaetter = (aufsicht: number) => {
      p = neuePartie(7);
      q().gesetze.presse = aufsicht;
      tue({ art: 'antrag', gesetz: 'schule', stufe: 1 });
      monate(3);
      return q().zeitung.at(-1)!.texte.map(t => t.blatt);
    };
    expect(blaetter(0)).toEqual(['rundfunk', 'schicht', 'feld', 'boerse']);
    expect(blaetter(1)).toEqual(['rundfunk', 'boerse', 'flugblatt']);
  });

  it('hebt die Stimmung sofort und prüft das Versprechen nach zehn Monaten', () => {
    const vorher = q().zustimmung;
    expect(tue({ art: 'versprechen', was: 'gueter' }).ok).toBe(true);
    expect(q().zustimmung).toBeCloseTo(vorher + VERSPRECHEN_REGEL.sofort);
    expect(tue({ art: 'versprechen', was: 'brot' })).toMatchObject({ ok: false });
    monate(10);
    expect(q().versprechen).toBeNull();
    expect(p.meldungen.some(m => /Versprechen gebrochen/.test(m.text))).toBe(true);
    expect(q().glaubwuerdig).toBeLessThan(0.7);
  });

  it('zählt beim Räumen erst, was nach dem Versprechen verschwindet', () => {
    const s = p.staaten[0];
    s.geld = 500;
    expect(versprechenProblem(p, s, 'truemmer')).toMatch(/so viele Trümmer/i);
    const ruinen = Array.from({ length: 7 }, () => setzeGebaeude(p, 0, 'ruine', bauplatz(p, 'wohnhaus'))), raeume = (n: number) => { for (const g of ruinen.splice(0, n)) expect(tue({ art: 'abreissen', gebaeude: g.nr }).ok).toBe(true); };
    raeume(1);
    expect(tue({ art: 'versprechen', was: 'truemmer' }).ok).toBe(true);
    raeume(VERSPRECHEN_REGEL.truemmer - 1);
    expect(istErfuellt(p, s, 'truemmer')).toBe(false);
    raeume(1);
    expect(istErfuellt(p, s, 'truemmer')).toBe(true);
    monate(VERSPRECHEN_REGEL.frist);
    expect(p.meldungen.some(m => /Versprechen gehalten/.test(m.text))).toBe(true);
  });

  it('dasselbe Wort noch einmal kostet wieder fünf neue Felder, und das steht vorher da', () => {
    const s = p.staaten[0], T = VERSPRECHEN_REGEL.truemmer;
    s.geld = 900;
    for (let n = 0; n < 2 * T; n++) setzeGebaeude(p, 0, 'ruine', bauplatz(p, 'wohnhaus'));
    const raeume = (n: number): void => { for (const g of gebaeudeVon(p, 0).filter(g => g.typ === 'ruine').slice(0, n)) expect(tue({ art: 'abreissen', gebaeude: g.nr }).ok).toBe(true); };
    expect(versprechenStand(p, s, 'truemmer')).toBe(`Heute liegen noch ${2 * T} Felder da.`);
    expect(tue({ art: 'versprechen', was: 'truemmer' }).ok).toBe(true);
    raeume(T);
    q().versprechen = null;
    expect(versprechenStand(p, s, 'truemmer')).toBe(`Heute liegen noch ${T} Felder da. Gezählt wird erst ab heute.`);
    expect(tue({ art: 'versprechen', was: 'truemmer' }).ok).toBe(true);
    expect(istErfuellt(p, s, 'truemmer')).toBe(false);
    expect(versprechenStand(p, s, 'truemmer')).toBe(`Bisher sind 0 von ${T} Feldern geräumt.`);
    raeume(T);
    expect(istErfuellt(p, s, 'truemmer')).toBe(true);
  });
});

it('Speichern und Laden mit Politik verändert den Verlauf nicht', () => {
  tue({ art: 'antrag', gesetz: 'rente', stufe: 1 });
  tue({ art: 'zusage', partei: 'hofbund' });
  tue({ art: 'steuer', was: 'lohn', satz: 25 });
  monate(1);
  const e = ausText(alsText(p));
  if (!e.ok) throw new Error(e.grund);
  monate(34);
  monate(34, e.partie);
  expect(alsText(e.partie)).toBe(alsText(p));
  const kaputt = JSON.parse(alsText(p));
  delete kaputt.staaten[0].politik.sitze;
  expect(ausText(JSON.stringify(kaputt)).ok).toBe(false);
  const schaeden: ((x: Partie['staaten'][number]) => void)[] = [
    x => { x.steuern.lohn = 99; }, x => { delete (x.steuern as Partial<typeof x.steuern>).gewinn; }, x => { x.bezirke[0].stimmung.bauern = null!; }, x => { delete (x.bezirke[0] as Partial<typeof x.bezirke[0]>).anteile; },
    x => { delete (x.politik as Partial<typeof x.politik>).druck; }, x => { delete (x.vormonat.ausgaben as Partial<typeof x.vormonat.ausgaben>).bauen; }, x => { x.bezirke[0].streik = { gruppe: 'niemand' as never, ab: 1, bis: 2 }; },
  ];
  for (const schaden of schaeden) { const x = JSON.parse(alsText(p)) as Partie; schaden(x.staaten[0]); expect(ausText(JSON.stringify(x)).ok, String(schaden)).toBe(false); }
});
