import { describe, expect, it } from 'vitest';
import { alsText, angebote, ausText, bezirkslage, bilanz, dringendstes, erstLaeden, fuehreAus, landesgruende, landrat, monat, ursachen, type Partie, type Staat } from '../src/logik';
import { amtszeitMonat } from '../src/logik/amtszeit';
import { essen, gaertner } from '../src/logik/bezirke';
import { vorhaben } from '../src/logik/kabinett';
import { laufendeAusgaben } from '../src/logik/haushalt';
import { monatswechsel } from '../src/logik/volk';
import { kabinett } from '../src/kabinettsicht';
import { neuesSpiel, type Bauangebot } from '../src/schnittstelle';
import { sorge } from '../src/sorgensicht';
import { NEUBAU } from '../src/werte/amtszeit';
import { LANDRAT } from '../src/werte/rat';
import { steuerwerte } from '../src/werte/steuern';
import { THEMEN } from '../src/werte/themen';
import { VOLK } from '../src/werte/wirtschaft';
import { regiere, westpartie } from './amtszeithilfen';
import { setzeStimmung } from './hilfen';

/* Ein neues Haus darf sich nicht wie ein Fehler anfühlen, und zu Häusern rät niemand, solange erst die Läden dran sind. */

const VORHER = alsText(regiere(westpartie(2), 'KB', 26.1)), NACHHER = alsText(regiere(westpartie(2), 'KB', 36.1));
const lade = (text: string): [Partie, Staat] => { const e = ausText(text); if (!e.ok) throw new Error(e.grund); return [e.partie, e.partie.staaten[0]]; };
const haeuser = (p: Partie): number => Object.values(p.gebaeude).filter(g => g.staat === 0 && g.typ === 'wohnhaus' && !g.bau).length;
/** So, als wären `n` der Häuser erst nach dem Sieg fertig geworden */
const neu = (p: Partie, n: number): void => { p.staaten[0].amtszeit!.haeuser = haeuser(p) - n; };

describe('Neue Häuser nach dem ersten Wahlsieg', () => {
  it('haben einen Garten: Wer keine Arbeit hat, lebt davon und kostet nichts', () => {
    const [p, s] = lade(NACHHER), frei = (): number => bezirkslage(p, 0).reduce((n, b) => n + Math.max(0, b.kraefte - b.stellen), 0) / 0.3;
    neu(p, 0);
    const satt = essen(p, s), amt = laufendeAusgaben(p, s).verwaltung, ab = bilanz(p, 0).ab.nahrung;
    expect([gaertner(p, s), satt]).toEqual([0, expect.closeTo(s.einwohner * VOLK.nahrung * 2, 6)]);
    neu(p, 3);
    const leben = gaertner(p, s);
    expect(frei()).toBeGreaterThan(3 * 14);
    expect(leben).toBeGreaterThan(30); expect(leben).toBeLessThanOrEqual(3 * 14);
    expect(essen(p, s)).toBeCloseTo(satt * (1 - leben / s.einwohner), 6);
    expect(laufendeAusgaben(p, s).verwaltung).toBeCloseTo(amt * (1 - leben / s.einwohner), 6);
    // Die Vorausschau rechnet genauso, sonst warnte die Ampel vor einem Hunger, der nie kommt.
    expect(ab - bilanz(p, 0).ab.nahrung).toBeCloseTo(satt - essen(p, s), 6);
    // Mehr als alle ohne Arbeit können es nicht sein, und abgerissene Häuser nehmen niemandem den Garten weg.
    neu(p, 500); expect(gaertner(p, s)).toBeCloseTo(frei(), 6);
    neu(p, -3); expect(gaertner(p, s)).toBe(0);
  });
  it('gelten erst mit dem Sieg, und ein alter Spielstand fängt beim nächsten Monatswechsel an zu zählen', () => {
    const [v, t] = lade(VORHER);
    expect([t.amtszeit, gaertner(v, t)]).toEqual([undefined, 0]);
    const [p, s] = lade(NACHHER);
    expect(s.amtszeit!.haeuser).toBeLessThanOrEqual(haeuser(p));
    delete s.amtszeit!.haeuser;
    const [q, r] = lade(alsText(p));
    expect(gaertner(q, r)).toBe(0);
    amtszeitMonat(q, r);
    expect(r.amtszeit!.haeuser).toBe(haeuser(q));
    r.amtszeit!.haeuser = -1; expect(ausText(alsText(q)).ok).toBe(false);
  });
  it('freuen die Leute dort, wo jemand aus der Suche einzieht', () => {
    const [p, s] = lade(NACHHER), freude = (): number[] => s.bezirke.map(b => b.nachhall.find(x => x.text === NEUBAU.grund)?.wert.arbeiter ?? 0);
    for (const b of s.bezirke) { b.nachhall = []; b.suchende = 0; }
    // In einem Bezirk ist Platz, und dort sucht jemand.
    const nr = 0, platz = bezirkslage(p, 0)[nr].wohnraum;
    s.bezirke[nr].einwohner = platz - 20; s.bezirke[nr].suchende = 20;
    monatswechsel(p, s);
    // Anderswo ziehen höchstens die ein, die in diesem Monat erst gekommen sind.
    expect(freude()[nr]).toBeGreaterThan(1.5);
    expect(Math.max(...freude().filter((_, i) => i !== nr))).toBeLessThan(0.5);
  });
});

describe('Erst die Läden, dann die Häuser', () => {
  /** Alle, die etwas zu Häusern sagen, in derselben Lage. true heißt: Häuser sind ein guter Rat */
  const raete = (p: Partie): Record<string, boolean> => {
    const [s] = p.staaten, x = s.kabinett!.stuehle.wirtschaft!, spiel = neuesSpiel(1), alle = ursachen(p, s), nr = 0;
    expect(spiel.laden(alsText(p))).toEqual({ ok: true });
    const tisch = kabinett(p)!.stuehle.find(y => y.amt === 'wirtschaft')!.angebote, haus = spiel.bauangebot().find(b => b.typ === 'wohnhaus')!;
    expect(x.aufgabe).toBeNull();
    return {
      Beraterin: landrat(p).some(v => v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus'),
      Kasten: !sorge(p)!.text.includes(NEUBAU.zuerst),
      Warum: !landesgruende(p, s).gruende.find(g => g.thema === 'wohnungsnot')!.hilft.includes(NEUBAU.laeden),
      Landesteil: !dringendstes(p, s, nr, alle)!.hilft.includes(NEUBAU.laeden),
      Kabinettstisch: !tisch.find(a => a.was === 'wohnungen')!.bringt.includes(NEUBAU.laeden),
      'Jetzt wichtig': !!tisch.find(a => a.was === 'wohnungen')!.wichtig,
      Baumenü: haus.hinweise.every(h => h.gut),
    };
  };
  const lage = (gueter: number): [Partie, Staat] => {
    const [p, s] = lade(NACHHER), x = s.kabinett!.stuehle.wirtschaft!;
    s.geld = 900; s.vorrat.nahrung = s.vorrat.kohle = 900; s.vorrat.holz = s.vorrat.stein = 400; s.vormonat.steuern.lohn = 300; s.politik.versprechen = null;
    setzeStimmung(p, 40); s.amtszeit!.erste = monat(p); s.steuern.verbrauch = steuerwerte('verbrauch').ueblich; x.aufgabe = null; x.fertig = {};
    for (const b of s.bezirke) b.suchende = 60;
    s.politik.gueter = gueter;
    return [p, s];
  };
  it('sagen alle Räte im Spiel zugleich, und zugleich auch das Gegenteil', () => {
    const [leer] = lage(LANDRAT.laeden.ziel - 0.3), [voll] = lage(0.95);
    expect(new Set(Object.values(raete(leer))), JSON.stringify(raete(leer))).toEqual(new Set([false]));
    expect(new Set(Object.values(raete(voll))), JSON.stringify(raete(voll))).toEqual(new Set([true]));
  });
  it('steht im Baumenü nur am Wohnhaus und vor dem ersten Sieg gar nicht', () => {
    const spiel = neuesSpiel(1), hinweise = (text: string): Bauangebot[] => { expect(spiel.laden(text)).toEqual({ ok: true }); return spiel.bauangebot().filter(b => b.hinweise.length); };
    const [p] = lage(0.2);
    expect(hinweise(alsText(p)).map(b => [b.typ, b.hinweise.map(h => h.text)])).toEqual([['wohnhaus', [NEUBAU.gut, NEUBAU.laeden]]]);
    expect(hinweise(VORHER)).toEqual([]);
  });
  it('hält einen Minister mit der Aufgabe „Ein Dach für alle“ nicht auf', () => {
    const [p, s] = lage(0.2), baut = (): number => { const liste = vorhaben(p, s, 'wirtschaft', landrat(p, undefined, 'wirtschaft')); return liste.findIndex(x => x.v.aktion.art === 'bauen' && x.v.aktion.typ === 'wohnhaus'); };
    const ohne = baut();
    expect(angebote(p, s, 'wirtschaft').some(a => a.was === 'wohnungen')).toBe(true);
    expect(fuehreAus(p, 0, { art: 'auftrag', amt: 'wirtschaft', was: 'wohnungen' }).ok).toBe(true);
    expect([erstLaeden(p, s), baut()]).toEqual([true, 0]);
    expect(ohne).not.toBe(0);
  });
  it('gilt nicht für den, der Wohnungen versprochen hat', () => {
    const [p, s] = lage(0.2);
    s.politik.versprechen = { was: 'neubau', bis: monat(p) + 20, stand: 0, wahl: false };
    expect([erstLaeden(p, s), landrat(p).some(v => v.problem === 'wohnen'), landesgruende(p, s).gruende.find(g => g.thema === 'wohnungsnot')!.hilft]).toEqual([false, true, expect.stringContaining(THEMEN.wohnungsnot.hilft.slice(5))]);
  });
});
