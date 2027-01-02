import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, ausText, darfScherzen, inNot, monat, neuePartie, profilVon, type Partie, type Staat } from '../src/logik';
import { entscheide, ereignisMonat } from '../src/logik/ereignisse';
import { drucke, druckeEntscheidung, druckeGesetz } from '../src/logik/presse';
import { hatVerein } from '../src/logik/scherz';
import { bekanntmachung, radioart, radioMonat, registerzeilen, spruch, titel, waehleAnzeige } from '../src/logik/verzierung';
import { briefMonat } from '../src/logik/leserbriefe';
import { waehle } from '../src/logik/wahl';
import { leserbrief } from '../src/lagesicht';
import { satire } from '../src/satiresicht';
import { neuesSpiel, OHNE_SATIRE, type Spiel } from '../src/schnittstelle';
import { ANZEIGENLISTE, anzeigenwerte, PLAKATE, type Anzeigenart } from '../src/werte/anzeigen';
import { EREIGNISLISTE, ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { BEKANNTMACHUNGEN, SPRUECHE, TAFELN } from '../src/werte/fundstuecke';
import { ganzerText, KURIOSLISTE, KURIOSTEXTE, kurioswerte } from '../src/werte/kuriositaeten';
import { BRIEFLISTE } from '../src/werte/leserbriefe';
import { PARTEILISTE, WAHL } from '../src/werte/politik';
import { RADIO_NOT, RADIOLISTE, radiowerte, SENDUNGEN } from '../src/werte/radio';
import { SCHERZ, type Vereinsart } from '../src/werte/scherz';
import { TITEL, TITELREGEL } from '../src/werte/titel';
import { VEREINE } from '../src/werte/vereine';
import { setzeStimmung } from './hilfen';

const MONAT = 96, ERNST = EREIGNISLISTE.filter(e => ereigniswerte(e).ernst && ereigniswerte(e).umfang === 'land');
const land = (w: number): Partie => neuePartie(w, profilVon('westdeutschland'), 'land');
const stelle = (m: number): void => { p.takt = m * MONAT; };
const setze = (art: Ereignisart): void => { s.ereignis = { art, bis: 99, bezirk: 1, ort: 'Essen', weil: [] }; };
const zaehler = (): Record<string, number> => s.politik.druck.zaehler as Record<string, number>;
/** Setzt um, was die Beraterin rät, und beantwortet jede Akte mit der ersten Möglichkeit. */
const folge = (spiel: Spiel): void => {
  const [frage] = spiel.entscheidungen(), rat = spiel.berater().find(b => b.aktion && !b.fehlt);
  if (frage?.wahlen[0].grund === null) spiel.befehl(frage.wahlen[0].aktion);
  if (rat) spiel.befehl(rat.aktion!);
};
const vergehe = (spiel: Spiel, monate: number, jeMonat?: () => void): void => { for (let i = 0; i < monate * MONAT; i++) { if (i % 48 === 0) folge(spiel); spiel.vergehe(0.25); if (i % MONAT === MONAT - 1) jeMonat?.(); } };

let p: Partie, s: Staat;
beforeEach(() => { p = land(3); [s] = p.staaten; });

describe('Der Schalter für jeden Witz', () => {
  it('ist an, wenn es allen gut geht', () => { expect(inNot(s)).toBe(false); expect(darfScherzen(p, s)).toBe(true); });

  it('geht aus, sobald Menschen hungern oder frieren', () => {
    for (const was of ['hunger', 'kaelte'] as const) {
      s[was] = SCHERZ.not; expect(darfScherzen(p, s), was).toBe(true);
      s[was] = SCHERZ.not + 0.01; expect(darfScherzen(p, s), was).toBe(false); expect(inNot(s)).toBe(true);
      s[was] = 0;
    }
  });

  it('geht aus neben jedem ernsten Ereignis, auch wenn es sich erst ankündigt', () => {
    expect(ERNST.length).toBeGreaterThanOrEqual(5);
    for (const art of [...ERNST, ...SCHERZ.still]) {
      setze(art); expect(darfScherzen(p, s), art).toBe(false);
      s.ereignis = null; s.naht = { art, ab: 3, bezirk: 1, ort: 'Essen', weil: [] }; expect(darfScherzen(p, s), art).toBe(false);
      s.naht = null; expect(darfScherzen(p, s), art).toBe(true);
    }
    setze(EREIGNISLISTE.find(e => ereigniswerte(e).umfang === 'land' && !ereigniswerte(e).ernst && !SCHERZ.still.includes(e))!);
    expect(darfScherzen(p, s)).toBe(true);
  });

  it('bleibt nach der Antwort auf ein ernstes Ereignis drei Monate aus', () => {
    stelle(10); s.geld = 9999;
    for (const w of Object.keys(s.vorrat) as (keyof typeof s.vorrat)[]) s.vorrat[w] = 999;
    setze(ERNST[0]);
    expect(entscheide(p, s, 0).ok).toBe(true);
    expect(s.politik.zeitung.at(-1)!.anzeige).toBeUndefined();
    for (const m of [10, 11, 12]) { stelle(m); expect(darfScherzen(p, s), `Monat ${m}`).toBe(false); expect(waehleAnzeige(p, s, false)).toBeUndefined(); }
    stelle(13); expect(darfScherzen(p, s)).toBe(true);
  });

  it('macht das Radio in der Not nüchtern und die Plakatwand leer', () => {
    stelle(s.politik.wahl - 3);
    expect(satire(p).plakate).toHaveLength(4);
    s.hunger = 0.2;
    expect(satire(p)).toMatchObject({ plakate: [], radio: { text: RADIO_NOT } });
    radioMonat(p, s);
    expect(Object.keys(zaehler()).filter(k => k.startsWith('radio-'))).toEqual([]);
  });
});

describe('Anzeigen', () => {
  const drucken = (m: number, schlecht = false): Anzeigenart | undefined => { stelle(m); return waehleAnzeige(p, s, schlecht); };

  it('stehen nie neben einer schlechten Nachricht', () => {
    drucke(p, s, 'streik', 1, {}); expect(s.politik.zeitung.at(-1)).toMatchObject({ schlecht: true }); expect(s.politik.zeitung.at(-1)!.anzeige).toBeUndefined();
    drucke(p, s, 'wahlkampf', -1, { p: 50 }); expect(s.politik.zeitung.at(-1)!.anzeige).toBeDefined();
  });

  it('kommen jede nur einmal, und ist nichts mehr da, bleibt die Stelle leer', () => {
    const seen: Anzeigenart[] = [];
    for (let m = 0; m < 400; m++) { const a = drucken(m); if (a) seen.push(a); }
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.length).toBeGreaterThan(25);
    expect(drucken(401)).toBeUndefined();
    const [a, b, c] = ['ursula1', 'ursula2', 'ursula3'].map(k => zaehler()[`anzeige-${k}`]);
    expect(a).toBeLessThan(b); expect(b).toBeLessThan(c);
    expect(zaehler()['anzeige-beinahe1']).toBeDefined();
  });

  it('bringen „Aus aller Welt“ höchstens alle drei Monate', () => {
    for (let m = 0; m < 60; m++) for (let i = 0; i < 4; i++) drucken(m);
    const welt = Object.entries(zaehler()).filter(([k]) => k.startsWith('welt-')).map(([, m]) => m).sort((a, b) => a - b);
    expect(welt).toHaveLength(ANZEIGENLISTE.filter(a => anzeigenwerte(a).rubrik === 'welt').length);
    for (let i = 1; i < welt.length; i++) expect(welt[i] - welt[i - 1]).toBeGreaterThanOrEqual(SCHERZ.weltAlle);
  });

  it('kommen nie zwei Monate hintereinander von derselben Firma, und die Welt meldet sich, sobald sie wieder dran ist', () => {
    let vorher: string | undefined, zuletzt = -SCHERZ.weltAlle;
    for (let m = 0; m < 30; m++) {
      const a = drucken(m), w = a && anzeigenwerte(a);
      if (w?.von) expect(w.von, `Monat ${m}`).not.toBe(vorher);
      if (w?.rubrik === 'welt') { expect(m - zuletzt).toBeGreaterThanOrEqual(SCHERZ.weltAlle); expect(m - zuletzt).toBeLessThanOrEqual(SCHERZ.weltAlle + 4); zuletzt = m; }
      vorher = w?.von;
    }
    expect(zuletzt).toBeGreaterThan(20);
  });

  it('warten auf ihren Anlass, und wer einen Verein braucht, wartet weiter', () => {
    for (let m = 0; m < 100; m++) drucken(m);
    for (const a of ANZEIGENLISTE) { const { wann } = anzeigenwerte(a); if (wann?.verein || wann?.brief || wann?.wahl === 'danach') expect(zaehler()[`anzeige-${a}`], a).toBeUndefined(); }
    expect(hatVerein(s, 'millionaere')).toBe(false);
    s.politik.druck.zaehler['brief-posaune'] = 1;
    expect(drucken(101)).toBe('posaune');
  });

  it('lassen zwei oder drei Vereinszeilen für das Vereinsregister übrig', () => {
    const viele = new Set<number>();
    for (let w = 1; w < 30; w++) { const r = registerzeilen(land(w)); viele.add(r.length); expect(r.every(a => anzeigenwerte(a).rubrik === 'verein')).toBe(true); expect(registerzeilen(land(w))).toEqual(r); }
    expect([...viele].sort()).toEqual([2, 3]);
    for (let m = 0; m < 200; m++) drucken(m);
    for (const a of ANZEIGENLISTE.filter(x => anzeigenwerte(x).rubrik === 'verein')) expect(zaehler()[`anzeige-${a}`] === undefined, a).toBe(registerzeilen(p).includes(a));
  });

  it('stehen in genau einer Zeitung der Ausgabe, nie im Rundfunk', () => {
    drucke(p, s, 'wahlkampf', -1, { p: 50 });
    const a = s.politik.zeitung.at(-1)!, t = satire(p).anzeigen[a.nr];
    expect(a.texte.map(x => x.blatt)).toContain(t.blatt); expect(t.blatt).not.toBe('rundfunk');
    expect(t.text).toBe(anzeigenwerte(a.anzeige!).text);
    // Auch die von gestern schweigt neben dem Hunger. Ist er vorbei, steht sie wieder da.
    s.hunger = 0.5; expect(satire(p).anzeigen).toEqual({}); s.hunger = 0; expect(satire(p).anzeigen[a.nr]).toEqual(t);
    s.naht = { art: ERNST[0], ab: 3, bezirk: 1, ort: 'Essen', weil: [] }; expect(satire(p).anzeigen).toEqual({});
  });

  it('gehen nicht verloren, wenn keine Zeitung erscheint: Über die neue Aufsicht berichten nur Rundfunk und Flugblatt', () => {
    s.politik.gesetze.presse = 1; druckeGesetz(p, s, 'presse', 0, 1);
    const a = s.politik.zeitung.at(-1)!;
    expect(a.texte.map(x => x.blatt).sort()).toEqual(['flugblatt', 'rundfunk']); expect(a.anzeige).toBeUndefined(); expect(Object.keys(zaehler()).filter(k => /^(anzeige|welt)-/.test(k))).toEqual([]);
  });
});

describe('Radio und Plakate', () => {
  it('halten sich an die Länge, die im Büro Platz hat', () => {
    for (const r of RADIOLISTE) expect(radiowerte(r).text.replace('{n}', '999').replace('{im}', 'in Norddeutschland').length, r).toBeLessThanOrEqual(150);
    for (const a of ANZEIGENLISTE) { const { von = '', text } = anzeigenwerte(a); expect(text.length, a).toBeLessThanOrEqual(130); expect(von.length, a).toBeLessThanOrEqual(45); }
  });

  it('bringen jede Zeile einmal, den Kreisdenker-Funk höchstens alle zwei Monate', () => {
    const gehoert: string[] = [];
    for (let m = 0; m < 40; m++) { stelle(m); radioMonat(p, s); const r = radioart(p, s); if (r) gehoert.push(r); }
    expect(gehoert[0]).toBe('hollerstett');
    expect(new Set(gehoert).size).toBe(gehoert.length);
    expect(gehoert.some(r => radiowerte(r as typeof RADIOLISTE[number]).wann?.verein)).toBe(false);
    expect(SENDUNGEN.kreis.alle).toBe(2);
  });

  it('zählen die Folgen mit dem Monat', () => {
    stelle(1); radioMonat(p, s);
    expect(satire(p).radio!.text).toContain(`Folge ${SENDUNGEN.hollerstett.folge! + 1}.`);
    expect(satire(p).radio!.text).not.toMatch(/[{}]/);
  });

  it('heben die Zeile auf, wenn der Rundfunk etwas Schlechtes oder eine Entscheidung meldet, sonst nicht', () => {
    stelle(0); drucke(p, s, 'wahlGewonnen', -1, { p: 61 }); radioMonat(p, s); expect(satire(p).radio).toBeNull();
    stelle(1); drucke(p, s, 'streik', 1, {}); radioMonat(p, s);
    expect(radioart(p, s)).toBeNull(); expect(satire(p).radio).toBeNull();
    stelle(2); drucke(p, s, 'wahlkampf', -1, { p: 50 }); radioMonat(p, s);
    expect(radioart(p, s)).toBe('hollerstett'); expect(satire(p).radio).not.toBeNull();
    druckeEntscheidung(p, s, 'Freibier', {}); expect(satire(p).radio).toBeNull();
  });

  it('losen unter allem, was keinen Anlass braucht, und die Kurzwelle kommt höchstens alle sieben Monate', () => {
    const wellen = new Set<string>(), rest = new Set<string>();
    for (let w = 1; w < 25; w++) {
      p = land(w); [s] = p.staaten;
      const jetzt = Array.from({ length: 30 }, (_, m) => { stelle(m); radioMonat(p, s); return radioart(p, s); }), ohne = jetzt.filter(r => r && !radiowerte(r).wann), welle = jetzt.flatMap((r, m) => r && radiowerte(r).sendung === 'kurzwelle' ? [m] : []);
      wellen.add(jetzt[welle[0]]!); rest.add(ohne.find(r => radiowerte(r!).sendung !== 'kurzwelle')!);
      expect(welle.length).toBeGreaterThan(2); welle.forEach((m, i) => expect(m - (welle[i - 1] ?? -99)).toBeGreaterThanOrEqual(SENDUNGEN.kurzwelle.alle!));
    }
    expect(wellen.size).toBeGreaterThan(3); expect(rest.size).toBeGreaterThan(3);
  });

  it('spotten über alle vier Parteien zugleich oder über keine', () => {
    for (let m = 0; m < 30; m++) { stelle(m); const n = satire(p).plakate.length; expect(n, `Monat ${m}`).toBe(m >= s.politik.wahl - 6 ? PARTEILISTE.length : 0); }
    expect(new Set(Object.values(PLAKATE)).size).toBe(4);
  });
});

describe('Tafeln, Zettel und die Staatssekretärin', () => {
  it('hängen an jedem Rathaus, und der Zettel wechselt jedes Halbjahr', () => {
    const { tafeln } = satire(p), rathaeuser = Object.values(p.gebaeude).filter(g => g.typ === 'stadtkern' || g.typ === 'sitz');
    expect(rathaeuser).toHaveLength(Object.keys(TAFELN).length);
    for (const g of rathaeuser) expect(tafeln[g.feld], g.name).toBe(TAFELN[g.name as keyof typeof TAFELN]);
    const zettel = Array.from({ length: 30 }, (_, m) => { stelle(m); return bekanntmachung(p, s); });
    expect([0, 6, 12].map(m => zettel[m])).toEqual(BEKANNTMACHUNGEN.slice(0, 3).map(x => x.text));
    expect(zettel[5]).toBe(zettel[0]); expect(zettel[24]).toBeNull();
  });

  it('verbieten die Trümmer erst, wenn es keine mehr gibt', () => {
    stelle(18); expect(bekanntmachung(p, s)).toBeNull();
    for (const g of Object.values(p.gebaeude)) if (g.typ === 'ruine') delete p.gebaeude[g.nr];
    expect(bekanntmachung(p, s)).toBe(BEKANNTMACHUNGEN[3].text);
  });

  it('sagt jeden Satz einmal: beim Amtsantritt, dazwischen und vor der ersten Wahl', () => {
    for (let w = 1; w < 12; w++) {
      p = land(w); [s] = p.staaten;
      const monate = Array.from({ length: 31 }, (_, m) => { stelle(m); return spruch(p, s); }), wann = (t: string) => monate.flatMap((x, m) => x === t ? [m] : []);
      expect(wann(SPRUECHE.antritt)).toEqual([0]);
      for (const t of [...SPRUECHE.dazwischen, SPRUECHE.wahlkampf]) expect(wann(t), t).toHaveLength(SCHERZ.spruch);
      expect(wann(SPRUECHE.wahlkampf)[0]).toBeGreaterThanOrEqual(WAHL.erste - WAHL.wahlkampf); expect(wann(SPRUECHE.wahlkampf)[1]).toBeLessThan(WAHL.erste);
    }
  });

  it('schweigen in der Not', () => { s.kaelte = 0.3; expect(satire(p)).toMatchObject({ tafeln: {}, bekanntmachung: null, spruch: null, titel: [] }); });
});

describe('Der Brief von Haus Huschhusch', () => {
  const nurDieser = (): void => { for (const b of BRIEFLISTE) if (b !== 'hauswand') zaehler()[`brief-${b}`] = 9; s.briefAb = 0; };
  it('kommt aus Nürnberg, mit festem Absender und einem Haken an jeder Antwort', () => {
    nurDieser(); stelle(9); briefMonat(p, s);
    const b = leserbrief(p)!;
    expect(b).toMatchObject({ titel: 'Betrifft: Ihre schöne Hauswand', absender: { name: 'Haus Huschhusch', beruf: 'Fertighäuser', ort: 'Nürnberg' } });
    expect(s.bezirke[b.bezirk].name).toBe('Bayern');
    for (const a of b.antworten) { expect(a.grund).toBeNull(); expect(a.folgen.some(f => f.gut)).toBe(true); expect(a.folgen.some(f => !f.gut)).toBe(true); }
  });
  it('wartet, solange niemandem zum Lachen ist', () => { nurDieser(); stelle(9); s.hunger = 0.4; briefMonat(p, s); expect(s.brief?.art).not.toBe('hauswand'); });
});

describe('Titel am Wahlabend', () => {
  const waehlen = (stimmung: number): void => { stelle(WAHL.erste); setzeStimmung(p, stimmung); waehle(p, s); };

  it('gibt es nur an diesem Abend, höchstens zwei', () => {
    expect(titel(p, s)).toEqual([]);
    waehlen(70);
    expect(titel(p, s)).toEqual(['denkmalpfleger']);
    expect(satire(p).titel).toEqual([TITEL.denkmalpfleger]);
    zaehler().gebrochen = TITELREGEL.gebrochen; zaehler().versaeumt = TITELREGEL.versaeumt; s.politik.gesetze.presse = 1;
    expect(titel(p, s)).toEqual(['denkmalpfleger', 'unsichtbar']);
    expect(satire(p).titel[1].text).toBe('30 Monate im Amt. Niemand hat dich beim Entscheiden erwischt.');
    zaehler().selbst = 1; s.zaehler.geraeumt = 3;
    expect(titel(p, s)).toEqual(['ehrenwort', 'chefredakteur']);
    stelle(WAHL.erste + 1); expect(titel(p, s)).toEqual([]);
  });

  it('nennt einen knappen Sieg einen klaren Auftrag, eine Niederlage nicht', () => {
    s.zaehler.geraeumt = 3; waehlen(60);
    const w = s.politik.letzteWahl!;
    w.anteil = 50.34; expect(satire(p).titel).toEqual([{ name: TITEL.erdrutsch.name, text: 'Gewonnen mit 50,3 Prozent. Du sprichst von einem klaren Auftrag.' }]);
    w.anteil = 49.9; w.gewonnen = false; expect(titel(p, s)).toEqual([]);
    w.anteil = 51; w.gewonnen = true; expect(titel(p, s)).toEqual([]);
  });

  it('verleiht sonst der Verein, der in dieser Wahlperiode seinen großen Tag hatte', () => {
    const akten = EREIGNISLISTE.filter(e => ereigniswerte(e).verein), v = (art: Vereinsart, mehr: object) => ({ art, seit: 6, stand: 70, vormonat: 70, brief: 9, ...mehr });
    s.zaehler.geraeumt = 3; waehlen(60);
    expect(titel(p, s)).toEqual([]);
    for (const art of akten) {
      const { verein } = ereigniswerte(art), zuZweit = verein!.length > 1;
      s.vereine = verein!.map(x => v(x, { ende: zuZweit ? 'buendnis' : 'gross', da: 20, bezirk: 1, wahl: 0 }));
      expect(titel(p, s), art).toEqual([art]); expect(satire(p).titel[0].text.length).toBeLessThanOrEqual(85);
    }
    s.politik.gesetze.presse = 1; expect(titel(p, s)).toEqual(['chefredakteur']); s.politik.gesetze.presse = 0;
    s.vereine = [v('kreisdenker', { ende: 'schlaeft' })]; expect(titel(p, s)).toEqual([]);
    // Vier Jahre später zählt nur, was seit der letzten Wahl war.
    s.vereine = [v('kreisdenker', { ende: 'gross', da: 20, bezirk: 1, wahl: 0 })]; stelle(WAHL.erste + WAHL.alle); s.politik.letzteWahl!.monat = WAHL.erste + WAHL.alle; expect(titel(p, s)).toEqual([]);
  });

  it('zählt, was du selbst entschieden und was du liegen gelassen hast', () => {
    setze('messe'); s.geld = 9999; expect(entscheide(p, s, 0).ok).toBe(true); expect(zaehler().selbst).toBe(1);
    setze('messe'); s.ereignis!.bis = 0; ereignisMonat(p, s); expect(zaehler().versaeumt).toBe(1); expect(zaehler().selbst).toBe(1);
  });
});

describe('Satire und Easter Eggs', () => {
  it('erzählen nie denselben Witz: kein gleicher Anfang und keine gemeinsame Wendung aus vier Wörtern', () => {
    const eier = [...KURIOSLISTE.flatMap(k => [kurioswerte(k).titel, kurioswerte(k).album, ...kurioswerte(k).texte.map(ganzerText)]), ...Object.values(KURIOSTEXTE)];
    const scherze = [...ANZEIGENLISTE.map(a => anzeigenwerte(a).text), ...RADIOLISTE.map(r => radiowerte(r).text), RADIO_NOT, ...Object.values(PLAKATE), ...Object.values(TAFELN), ...BEKANNTMACHUNGEN.map(b => b.text), SPRUECHE.antritt, ...SPRUECHE.dazwischen, SPRUECHE.wahlkampf, ...Object.values(TITEL).flatMap(t => [t.name, t.text]), ...Object.values(VEREINE).flatMap(v => [v.name, v.gruendung, v.spruch ?? '', v.zusatz ?? ''])].filter(Boolean);
    const anfang = (t: string): string => t.split(/[.:!?]/)[0].toLowerCase(), worte = (t: string): string[] => t.toLowerCase().match(/[a-zäöüß0-9]+/g) ?? [];
    const wendungen = (t: string): string[] => { const w = worte(t); return w.slice(3).map((_, i) => w.slice(i, i + 4).join(' ')); };
    expect(scherze.length).toBeGreaterThan(130);
    const anfaenge = new Set(eier.map(anfang)), alle = new Set(eier.flatMap(wendungen));
    expect(scherze.filter(t => anfaenge.has(anfang(t)) || wendungen(t).some(w => alle.has(w)))).toEqual([]);
  });
});

describe('Verzierung verändert die Partie nicht', () => {
  /** Der Stand ohne alles, was nur Zierde ist */
  const kern = (text: string): unknown => {
    const x = (JSON.parse(text) as { partie: Partie }).partie ?? JSON.parse(text), q = x.staaten[0].politik;
    for (const k of Object.keys(q.druck.zaehler)) if (/^(anzeige|welt|radio)-/.test(k)) delete q.druck.zaehler[k];
    for (const a of q.zeitung) delete a.anzeige;
    return x;
  };

  it('auch nicht, wenn alle Anzeigen und Radiozeilen verschwinden', () => {
    const a = neuesSpiel(11); vergehe(a, 9);
    const text = a.speichern(), roh = JSON.parse(text), stand = roh.partie ?? roh, q = stand.staaten[0].politik;
    expect(Object.keys(q.druck.zaehler).some(k => k.startsWith('radio-')) && q.zeitung.some((x: { anzeige?: string }) => x.anzeige)).toBe(true);
    for (const k of Object.keys(q.druck.zaehler)) if (/^(anzeige|welt|radio)-/.test(k)) delete q.druck.zaehler[k];
    for (const x of q.zeitung) delete x.anzeige;
    const b = neuesSpiel(1); expect(b.laden(JSON.stringify(roh)).ok).toBe(true); expect(a.laden(text).ok).toBe(true);
    // Nach dem Laden steht die Zeit. Ohne diesen Befehl vergliche der Test zweimal denselben Stand.
    const da = a.lage().zeit.monat; for (const x of [a, b]) expect(x.befehl({ art: 'pause', an: false }).ok).toBe(true);
    vergehe(a, 5); vergehe(b, 5);
    expect(a.lage().zeit.monat).toBe(da + 5);
    expect(kern(b.speichern())).toEqual(kern(a.speichern()));
  }, 60_000);

  it('und Nachsehen erst recht nicht', () => {
    const a = neuesSpiel(5), b = neuesSpiel(5);
    vergehe(a, 6, () => { a.satire(); a.satire(); }); vergehe(b, 6);
    expect(a.speichern()).toBe(b.speichern());
    expect(a.satire()).toEqual(b.satire());
  }, 60_000);

  it('ohne Schalter bleibt nur Leere übrig', () => {
    expect(Object.keys(OHNE_SATIRE).sort()).toEqual(Object.keys(satire(p)).sort());
    for (const x of Object.values(OHNE_SATIRE)) expect(x === null || Object.keys(x).length === 0).toBe(true);
  });

  it('alte Stände laden, unbekannte Anzeigen fallen durch', () => {
    drucke(p, s, 'wahlkampf', -1, { p: 50 });
    const alt = JSON.parse(alsText(p)), q = (alt.partie ?? alt).staaten[0].politik;
    delete q.zeitung[0].anzeige; q.druck.zaehler = {};
    expect(ausText(JSON.stringify(alt)).ok).toBe(true);
    q.zeitung[0].anzeige = 'gibtsnicht';
    expect(ausText(JSON.stringify(alt)).ok).toBe(false);
    expect(monat(p)).toBe(0);
  });
});
