import { beforeEach, describe, expect, it } from 'vitest';
import { alsText, ausText, darfScherzen, inNot, monat, neuePartie, profilVon, type Partie, type Staat } from '../src/logik';
import { entscheide } from '../src/logik/ereignisse';
import { drucke } from '../src/logik/presse';
import { hatVerein } from '../src/logik/scherz';
import { radioart, radioMonat, registerzeilen, waehleAnzeige } from '../src/logik/verzierung';
import { satire } from '../src/satiresicht';
import { neuesSpiel, OHNE_SATIRE, type Spiel } from '../src/schnittstelle';
import { ANZEIGENLISTE, anzeigenwerte, PLAKATE, type Anzeigenart } from '../src/werte/anzeigen';
import { EREIGNISLISTE, ereigniswerte, type Ereignisart } from '../src/werte/ereignisse';
import { PARTEILISTE } from '../src/werte/politik';
import { RADIO_NOT, RADIOLISTE, radiowerte, SENDUNGEN } from '../src/werte/radio';
import { SCHERZ } from '../src/werte/scherz';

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
    s.hunger = 0.5; expect(satire(p).anzeigen[a.nr], 'gedruckt bleibt gedruckt').toEqual(t);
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

  it('heben die Zeile auf, wenn der Rundfunk ohnehin eine Nachricht hat', () => {
    stelle(2); drucke(p, s, 'wahlkampf', -1, { p: 50 }); radioMonat(p, s);
    expect(radioart(p, s)).toBeNull();
    stelle(3); radioMonat(p, s); expect(radioart(p, s)).toBe('hollerstett');
  });

  it('spotten über alle vier Parteien zugleich oder über keine', () => {
    for (let m = 0; m < 30; m++) { stelle(m); const n = satire(p).plakate.length; expect(n, `Monat ${m}`).toBe(m >= s.politik.wahl - 6 ? PARTEILISTE.length : 0); }
    expect(new Set(Object.values(PLAKATE)).size).toBe(4);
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
    vergehe(a, 5); vergehe(b, 5);
    expect(kern(b.speichern())).toEqual(kern(a.speichern()));
  }, 60_000);

  it('und Nachsehen erst recht nicht', () => {
    const a = neuesSpiel(5), b = neuesSpiel(5);
    vergehe(a, 6, () => { a.satire(); a.satire(); }); vergehe(b, 6);
    expect(a.speichern()).toBe(b.speichern());
    expect(a.satire()).toEqual(b.satire());
  }, 60_000);

  it('ohne Schalter bleibt nur Leere übrig', () => { expect(OHNE_SATIRE.radio).toBeNull(); expect(Object.keys(OHNE_SATIRE.anzeigen)).toEqual([]); expect(OHNE_SATIRE.plakate).toEqual([]); });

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
