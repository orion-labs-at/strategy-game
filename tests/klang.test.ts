import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GERAEUSCHE } from '../src/klang/geraeusche';
import { klangZumBefehl, klangZurMeldung, musikZu, STILL, umgebungZu, WICHTIG, wichtigstes } from '../src/klang/lage';
import { akkord, griffZu, Schreiber, tonhoehe, UMFANG, wuerfelAb, type Note } from '../src/klang/partitur';
import { Programm, SPERRE, STILLE } from '../src/klang/programm';
import { NAMEN, stueck, type Lage, type Stimme, type Stueck, type Stueckname } from '../src/klang/stuecke';
import { SPIELWEISEN, type Spielweise } from '../src/klang/stufen';
import { frequenz, probe, RATE, stuetzton, type Probe } from '../src/klang/proben';
import { ladeEinstellungen, merkeEinstellungen } from '../src/oberflaeche/einstellungen';
import { profilVon } from '../src/logik';
import { fuelle } from '../src/werte/themen';
import { STAEDTE } from '../src/logik/szenario';
import { STADTSTILE, STILLISTE } from '../src/werte/innenstadt';
import { neuesSpiel, type Kernwert, type Spiel } from '../src/schnittstelle';

const schreibe = (name: Stueckname, start: number): Note[][] => { const s = new Schreiber(name, wuerfelAb(start)); return Array.from({ length: s.laenge }, (_, i) => s.takt(i)); };
const teile = NAMEN.flatMap(name => Object.entries(stueck(name).teile).map(([b, teil]) => ({ wo: `${name} ${b}`, name, teil, schlaege: stueck(name).schlaege })));
const LAGEN: readonly Lage[] = ['aufbau', 'nacht', 'sorge', 'krise', 'gefecht', 'nachdemgefecht'];
/** Töne der Melodie ohne Pausen, dazu Schlag und Länge */
const toene = (takt: readonly string[]) => { let ab = 0; return takt.flatMap(m => { const [name, l] = m.split(':'), da = ab; ab += Number(l); return name === 'r' ? [] : [{ ton: tonhoehe(name), ab: da, lang: Number(l) }]; }); };

describe('Partitur', () => {
  it('liest Akkorde und Töne', () => {
    expect([tonhoehe('C4'), tonhoehe('A4'), tonhoehe('Bb4'), tonhoehe('F#5')]).toEqual([60, 69, 70, 78]);
    expect(akkord('Bbmaj7').grund).toBe(10);
    expect(akkord('Em7b5')).toMatchObject({ grund: 4, akkordtoene: [0, 3, 6, 10] });
    expect([akkord('C', -2).grund, akkord('B7', 2).grund], 'umgesetzt').toEqual([10, 1]);
  });

  it('kann jeden Akkord lesen und greifen, in jeder Tonart, in der er vorkommen kann', () => {
    for (const { wo, teil } of teile) for (const name of teil.akkorde.flat()) for (let v = -2; v <= 2; v++) {
      const a = akkord(name, v), g = griffZu(a, null);
      expect(a.akkordtoene, `${wo}: ${name}`).toBeDefined();
      expect(g.length, `${wo}: ${name}`).toBeGreaterThanOrEqual(3);
      expect([...g], `${wo}: ${name}`).toEqual([...g].sort((x, y) => x - y));
    }
  });

  it('schreibt jeden Teil mit vollen Takten und gleich vielen Akkorden', () => {
    for (const { wo, teil, schlaege } of teile) {
      expect(teil.akkorde.length, wo).toBe(teil.melodie.length);
      expect(teil.akkorde.length % 4, wo).toBe(0);
      for (const takt of teil.melodie) expect(takt.reduce((x, m) => x + Number(m.split(':')[1]), 0), `${wo}: ${takt.join(' ')}`).toBe(schlaege);
    }
  });

  it('setzt auf den ersten Schlag jedes Thementakts einen Ton, der zum Akkord passt', () => {
    for (const { wo, teil } of teile) teil.melodie.forEach((takt, i) => {
      const [erster] = toene(takt);
      if (!erster || erster.ab) return;
      const a = akkord(teil.akkorde[i][0]);
      expect([...a.leiter], `${wo}, Takt ${i + 1} über ${teil.akkorde[i][0]}`).toContain(((erster.ton - a.grund) % 12 + 12) % 12);
    });
  });

  it('hat für die ruhige Lage mindestens sechs verschiedene Stücke und für jede ernste mindestens zwei', () => {
    const zu = (l: Lage) => NAMEN.filter(n => stueck(n).lagen.includes(l));
    expect(zu('aufbau').length).toBeGreaterThanOrEqual(6);
    for (const l of ['nacht', 'sorge', 'krise', 'gefecht'] as const) expect(zu(l).length, l).toBeGreaterThanOrEqual(2);
    expect(zu('nachdemgefecht').length).toBeGreaterThanOrEqual(1);
    const ruhig = zu('aufbau').map(n => ({ n, tonart: akkord(stueck(n).teile.A.akkorde[0][0]).grund, tempo: stueck(n).tempo, takt: stueck(n).schlaege, fuehrt: stueck(n).runden[0].fuehrt }));
    expect(new Set(ruhig.map(r => r.tonart)).size, 'jedes in seiner eigenen Tonart').toBe(ruhig.length);
    expect(new Set(ruhig.map(r => r.tempo)).size, 'jedes in seinem eigenen Tempo').toBe(ruhig.length);
    expect(new Set(ruhig.map(r => r.takt))).toEqual(new Set([3, 4]));
    expect(new Set(ruhig.map(r => r.fuehrt)).size).toBeGreaterThanOrEqual(5);
  });

  it('hat in jedem Stück eine eigene Melodie', () => {
    const schritte = (n: Stueckname) => Object.values(stueck(n).teile).map(t => t.melodie.flatMap(toene).map(x => x.ton)).map(t => t.slice(1).map((x, i) => x - t[i]));
    for (const a of NAMEN) for (const b of NAMEN) if (a < b) for (const x of schritte(a)) for (const y of schritte(b)) for (let i = 0; i + 8 <= x.length; i++) for (let j = 0; j + 8 <= y.length; j++) expect(x.slice(i, i + 8).join() === y.slice(j, j + 8).join(), `${a} und ${b}`).toBe(false);
  });

  it('fängt in ruhiger Lage jedes Stück anders an: andere Stufen, anderer Rhythmus', () => {
    const ruhig = NAMEN.filter(n => stueck(n).lagen.includes('aufbau')).map(n => stueck(n)), stufen = (s: Stueck) => s.teile.A.melodie.flatMap(toene).slice(0, 3).map(x => (x.ton - akkord(s.teile.A.akkorde[0][0]).grund + 12) % 12).join();
    expect(new Set(ruhig.map(stufen)).size).toBe(ruhig.length);
    expect(new Set(ruhig.map(s => s.teile.A.melodie.slice(0, 2).flatMap(t => t.map(x => (x[0] === 'r' ? 'r' : '') + x.split(':')[1])).join())).size).toBe(ruhig.length);
  });

  it('klingt mit gleichem Würfel gleich und mit anderem anders', () => {
    for (const n of NAMEN) expect(schreibe(n, 5), n).toEqual(schreibe(n, 5));
    for (const n of NAMEN) expect(new Set([1, 2, 3, 4].map(i => JSON.stringify(schreibe(n, i)))).size, n).toBe(4);
  });

  it('spielt dasselbe Stück beim nächsten Mal anders: Tonart, Besetzung oder Begleitung', () => {
    for (const n of NAMEN) {
      const fassungen = Array.from({ length: 24 }, (_, i) => { const s = new Schreiber(n, wuerfelAb(i + 1)); return `${s.versatz} ${[...new Set(Array.from({ length: s.laenge }, (_, k) => s.takt(k)).flat().map(x => x.stimme))].sort().join()}`; });
      expect(new Set(fassungen).size, n).toBeGreaterThanOrEqual(5);
    }
  });

  it('bleibt in jeder Fassung im Umfang der Instrumente und im Takt', () => {
    const umfang: Partial<Record<Stimme, readonly [number, number]>> = { ...UMFANG, bass: [28, 49], klavier: [36, 86], vibraphon: [60, 87], gitarre: [48, 78], streicher: [36, 76], striche: [36, 56], pauke: [36, 50] };
    for (const n of NAMEN) for (let start = 1; start <= 16; start++) schreibe(n, start).forEach((takt, nr) => {
      expect(takt.length, `${n}, Takt ${nr + 1}`).toBeGreaterThan(0);
      for (const x of takt) {
        expect(x.schlag >= 0 && x.schlag < stueck(n).schlaege && x.dauer > 0 && x.kraft > 0 && x.kraft <= 1, `${n}: ${JSON.stringify(x)}`).toBe(true);
        const u = umfang[x.stimme];
        if (u) expect(x.ton >= u[0] && x.ton <= u[1], `${n}: ${x.stimme} spielt ${x.ton}`).toBe(true);
      }
    });
  });

  it('beginnt mit zwei Takten Begleitung, wird zum Schluss breiter und dauert ein bis drei Minuten', () => {
    for (const n of NAMEN) {
      const s = new Schreiber(n, wuerfelAb(3)), sekunden = Array.from({ length: s.laenge }, (_, i) => s.sekunden(i));
      expect(sekunden.at(-1)!, n).toBeGreaterThan(sekunden[0]);
      const ganz = sekunden.reduce((a, b) => a + b, 0);
      expect(ganz > 60 && ganz < 180, `${n}: ${Math.round(ganz)} Sekunden`).toBe(true);
    }
  });

  it('lässt die Begleitung ausweichen, wo die Melodie einen Halbton daneben liegt', () => {
    let paare = 0, reibt = 0;
    for (const n of NAMEN) for (let start = 1; start <= 6; start++) { const s = new Schreiber(n, wuerfelAb(start)); for (let i = 0; i < s.laenge; i++) {
      const takt = s.takt(i).filter(x => ['gitarre', 'klavier', 'streicher', 'vibraphon'].includes(x.stimme)), oben = takt.filter(x => x.ton > 64 && x.dauer > 0.9);
      for (const a of oben) for (const b of takt) { if (Math.min(a.schlag + a.dauer, b.schlag + b.dauer) - Math.max(a.schlag, b.schlag) < 0.9) continue; paare++; if (a.ton - b.ton === 1 || a.ton - b.ton === 13) reibt++; }
    } }
    expect(reibt / paare, `${reibt} von ${paare}`).toBeLessThan(0.03);
  });

  it('spielt Soli, die auf schweren Schlägen zum Akkord passen, Luft holen und nicht nur Tonleitern sind', () => {
    for (const name of ['feierabend', 'spaziergang', 'zwielicht'] as const) for (let start = 1; start <= 8; start++) {
      const { runden, teile } = stueck(name), solo = runden.findIndex(r => r.solo), vor = 2 + runden.slice(0, solo).flatMap(r => [...r.teile]).length * 8, s = new Schreiber(name, wuerfelAb(start)), alle = Array.from({ length: s.laenge }, (_, i) => s.takt(i)).slice(vor, vor + runden[solo].teile.length * 8), linie: number[] = [];
      const stimme = runden[solo].fuehrt!.split('|').map(x => x.trim()).find(x => alle[0].concat(alle[1]).some(n => n.stimme === x))!;
      alle.forEach((takt, i) => {
        const t = teile[runden[solo].teile[Math.floor(i / 8)]].akkorde[i % 8].map(x => akkord(x, s.versatz));
        for (const x of takt.filter(y => y.stimme === stimme)) {
          linie.push(x.ton);
          if (x.schlag % 1) continue;
          const a = t[Math.min(t.length - 1, Math.floor(x.schlag / (4 / t.length)))];
          expect(a.akkordtoene.map(k => (a.grund + k) % 12), `${name}, Takt ${i + 1}, Schlag ${x.schlag}`).toContain(x.ton % 12);
        }
      });
      const schritte = linie.slice(1).map((t, i) => t - linie[i]), wenden = schritte.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(schritte[i])).length;
      expect(linie.length / alle.length, 'nicht mehr als fünf Töne je Takt').toBeLessThan(5);
      expect(wenden / schritte.length, `${name}, Startwert ${start}`).toBeGreaterThan(0.3);
      expect(Math.max(...schritte.map(Math.abs)), `${name}, Startwert ${start}`).toBeLessThanOrEqual(14);
    }
  });

  it('führt die Klaviergriffe mit kleinen Bewegungen', () => {
    let vorher: number[] | null = null;
    for (const name of Object.values(stueck('feierabend').teile).flatMap(t => t.akkorde.flat())) {
      const g = griffZu(akkord(name), vorher);
      if (vorher) expect(g.reduce((n, t, i) => n + Math.abs(t - vorher![i]), 0) / g.length, name).toBeLessThanOrEqual(5);
      vorher = g;
    }
  });
});

describe('Programm', () => {
  /** Ein ganzer Abend ohne Ton: Jedes Stück dauert zwei Minuten, danach kommt die Stille. */
  function abend(lage: (minute: number) => Lage, weise: Spielweise, start: number, minuten = 180): { name: Stueckname; ab: number; bis: number }[] {
    const p = new Programm(wuerfelAb(start)), liste: { name: Stueckname; ab: number; bis: number }[] = [];
    for (let t = 0; t < minuten * 60;) {
      const l = lage(t / 60), name = p.waehle(l, t, weise);
      if (!name) { t += 10; continue; }
      expect(stueck(name).lagen, name).toContain(l);
      liste.push({ name, ab: t, bis: t + 120 });
      t += 120 + p.stille(l, weise);
    }
    return liste;
  }
  const tagUndNacht = (minute: number): Lage => minute % 1.5 > 1.1 ? 'nacht' : 'aufbau';

  it('spielt nie dasselbe Stück zweimal hintereinander und bringt keine Melodie vor Ablauf einer Viertelstunde wieder', () => {
    for (const weise of SPIELWEISEN) for (let start = 1; start <= 12; start++) {
      const l = abend(tagUndNacht, weise, start), zuletzt = new Map<Stueckname, number>();
      l.forEach((x, i) => {
        expect(x.name, `${weise}, ${i}. Stück`).not.toBe(l[i - 1]?.name);
        // Durchgehend hieße sonst Stille. Dort reicht etwa eine Viertelstunde.
        if (zuletzt.has(x.name)) expect(x.ab - zuletzt.get(x.name)!, `${weise}: ${x.name}`).toBeGreaterThanOrEqual(weise === 'durchgehend' ? SPERRE * 0.9 : SPERRE);
        zuletzt.set(x.name, x.ab);
      });
      expect(new Set(l.map(x => x.name)).size, 'in drei Stunden kommt alles dran').toBeGreaterThanOrEqual(weise === 'selten' ? 7 : 9);
      const oft = [...zuletzt.keys()].filter(n => stueck(n).lagen.join() === 'aufbau').map(n => l.filter(x => x.name === n).length);
      expect(Math.max(...oft) - Math.min(...oft), 'keine Melodie viel öfter als die anderen').toBeLessThanOrEqual(1);
    }
  });

  it('macht zwischen den Stücken anderthalb bis drei Minuten Pause, wenn nichts anderes eingestellt ist', () => {
    for (let start = 1; start <= 12; start++) { const l = abend(() => 'aufbau', 'normal', start), pausen = l.slice(1).map((x, i) => x.ab - l[i].bis); for (const p of pausen) { expect(p).toBeGreaterThanOrEqual(90); expect(p).toBeLessThanOrEqual(180); } expect(Math.max(...pausen) - Math.min(...pausen), 'nicht immer gleich lang').toBeGreaterThan(20); }
    const anteil = (w: Spielweise) => { const l = abend(tagUndNacht, w, 4); return l.length * 120 / (180 * 60); };
    expect(anteil('selten')).toBeLessThan(0.35);
    expect(anteil('normal'), 'höchstens die Hälfte der Zeit Musik').toBeLessThan(0.52);
    expect(anteil('durchgehend')).toBeGreaterThan(0.9);
    expect(STILLE.selten.von).toBeGreaterThan(STILLE.normal.bis);
  });

  it('schweigt in einer langen Krise lieber, als sich zu wiederholen', () => {
    for (const lage of ['sorge', 'krise'] as const) for (let start = 1; start <= 6; start++) {
      const l = abend(() => lage, 'normal', start);
      l.forEach((x, i) => { const v = l.slice(0, i).findLast(y => y.name === x.name); if (v) expect(x.ab - v.ab, `${lage}: ${x.name}`).toBeGreaterThanOrEqual(SPERRE); });
    }
  });

  it('lässt ein Gefecht nicht ohne Musik und wechselt dabei ab', () => {
    for (const weise of ['normal', 'durchgehend'] as const) { const l = abend(() => 'gefecht', weise, 2, 12); l.slice(1).forEach((x, i) => { expect(x.ab - l[i].bis).toBeLessThanOrEqual(20); expect(x.name).not.toBe(l[i].name); }); expect(l.length).toBeGreaterThanOrEqual(5); }
  });

  it('gibt jeder Lage, die das Spiel kennt, etwas zu spielen', () => { for (const l of LAGEN) expect(new Programm(wuerfelAb(1)).waehle(l, 0, 'normal'), l).not.toBeNull(); });
});

describe('Klangproben', () => {
  /** Stärke einer Frequenz nach Goertzel */
  const staerke = (d: Float32Array, f: number): number => { const k = 2 * Math.cos(2 * Math.PI * f / RATE); let a = 0, b = 0; for (let n = 2000; n < Math.min(d.length, 22000); n++) { const c = d[n] + k * a - b; b = a; a = c; } return a * a + b * b - k * a * b; };

  it('sind sauber gestimmt', () => {
    for (const [art, toene] of [['klavier', [51, 60, 72]], ['vibraphon', [66, 78]], ['gitarre', [51, 60, 72]], ['bass', [30, 36, 45]]] as [Probe, number[]][]) for (const ton of toene) {
      const d = probe(art, ton), f = frequenz(ton);
      let bester = 0, wert = 0;
      for (let cent = -60; cent <= 60; cent += 4) { const s = staerke(d, f * 2 ** (cent / 1200)); if (s > wert) { wert = s; bester = cent; } }
      expect(Math.abs(bester), `${art} ${ton}: ${bester} Cent daneben`).toBeLessThanOrEqual(12);
    }
  });

  it('sind ausgesteuert, ohne Knacken am Rand und ohne Gleichanteil', () => {
    for (const art of ['klavier', 'vibraphon', 'gitarre', 'bass', 'pauke', 'becken', 'besen', 'wisch'] as Probe[]) {
      const d = probe(art, stuetzton(art, 45));
      let spitze = 0, summe = 0;
      for (const x of d) { spitze = Math.max(spitze, Math.abs(x)); summe += x; }
      expect(spitze, art).toBeCloseTo(1, 3);
      expect(Math.abs(d[0]) + Math.abs(d.at(-1)!), art).toBeLessThan(0.01);
      expect(Math.abs(summe / d.length), art).toBeLessThan(0.02);
    }
  });
});

describe('Was zu hören ist', () => {
  const ruhig = { hunger: 0, kaelte: 0, unruhe: null, zustimmung: 55, wahlIn: 20, frei: false } as const, gut = [{ wert: 'geld', zustand: 'gut' }, { wert: 'stimmung', zustand: 'achtung' }] as const, rot = (wert: Kernwert) => ({ wert, zustand: 'schlecht' }) as const;

  it('lässt eine Innenstadt hören: Stempel bei der Wahl, Bauglocke bei der Fertigstellung', () => {
    expect(klangZumBefehl('innenstadt', true)).toBe('stempel');
    for (const s of STILLISTE) for (const { name } of STAEDTE) expect(klangZurMeldung({ nr: 1, monat: 0, text: fuelle(STADTSTILE[s].fertig, { stadt: name }), art: 'gut', staat: 0, feld: -1 }), `${name}, ${s}`).toBe('fertig');
  });

  it('folgt der Lage: ruhig, nachts leiser, angespannt, ernst', () => {
    expect(musikZu(ruhig, gut, 0)).toBe('aufbau');
    expect(musikZu(ruhig, gut, 1)).toBe('nacht');
    expect(musikZu(ruhig, [rot('versorgung')], 1)).toBe('sorge');
    expect(musikZu(ruhig, [rot('arbeit'), rot('strom')], 0), 'fehlende Arbeit und knapper Strom allein').toBe('aufbau');
    expect(musikZu({ ...ruhig, unruhe: 'streikDroht' }, gut, 0)).toBe('sorge');
    expect(musikZu({ ...ruhig, wahlIn: 2, zustimmung: 44 }, gut, 0)).toBe('sorge');
    expect(musikZu({ ...ruhig, wahlIn: 2, zustimmung: 44, frei: true }, gut, 0)).toBe('aufbau');
    for (const s of [{ unruhe: 'umsturz' }, { unruhe: 'streik' }, { hunger: 0.5 }, { kaelte: 0.6 }] as const) expect(musikZu({ ...ruhig, ...s }, gut, 0), JSON.stringify(s)).toBe('krise');
    expect(musikZu(ruhig, [rot('versorgung'), rot('stimmung'), rot('geld')], 0)).toBe('krise');
  });

  it('erzählt den Verlauf einer Partie: wer sich kümmert, hört meist die ruhige Musik, wer nichts tut, bald keine mehr', () => {
    const verlauf = (kuemmert: boolean): string => {
      const s: Spiel = neuesSpiel(3, profilVon('westdeutschland'), 'land');
      let z = '';
      for (let i = 0; i < 30 * 96 && !s.lage().ende; i++) {
        if (kuemmert && i % 12 === 0) {
          const [frage] = s.entscheidungen(), wahl = frage?.wahlen.find(w => !w.grund), rat = s.berater().find(b => b.aktion && !b.fehlt);
          if (wahl && frage.art !== 'versprechen') s.befehl(wahl.aktion);
          if (rat) s.befehl(rat.aktion!);
        }
        s.vergehe(0.25);
        if (i % 96 === 50) z += musikZu(s.lage().staat, s.ampel(), 0)[0];
      }
      return z;
    };
    const klug = verlauf(true), faul = verlauf(false), ruhe = (z: string) => [...z].filter(x => x === 'a').length / z.length;
    expect(klug[0] + faul[0], 'der erste Monat').toBe('aa');
    expect(ruhe(klug), klug).toBeGreaterThan(0.55);
    expect(ruhe(faul), faul).toBeLessThan(0.35);
    expect(faul, 'am Ende ist es ernst').toContain('k');
  });

  it('gibt jeder Meldung und jedem Befehl ein bekanntes Geräusch', () => {
    const m = (text: string, art: 'info' | 'gut' | 'warnung' = 'info') => klangZurMeldung({ nr: 1, monat: 0, text, art, staat: 0, feld: -1 });
    expect([m('Wohnhaus fertig.', 'gut'), m('Vorposten fertig. Dein Gebiet wächst um 12 Felder.', 'gut'), m('Streik im Ruhrgebiet: Drei Monate lang stehen dort Stahlwerke und Fabriken still.', 'warnung'), m('Wahl gewonnen mit 53,1 %.', 'gut'), m('Wahl verloren. Schade.', 'warnung'), m('Angenommen: Kindergeld. 60 Stimmen.', 'gut'), m('Die Kasse ist leer.', 'warnung'), m('Leserbrief aus Hamburg.')])
      .toEqual(['fertig', 'fertig', 'streik', 'sieg', 'niederlage', 'stempel', 'eilmeldung', 'fernschreiber']);
    for (const w of WICHTIG) expect(GERAEUSCHE).toContain(w);
    expect(wichtigstes(['fernschreiber', 'fertig', 'eilmeldung'])).toBe('eilmeldung');
    expect(wichtigstes([])).toBeNull();
    expect([klangZumBefehl('bauen', true), klangZumBefehl('bauen', false), klangZumBefehl('steuer', true), klangZumBefehl('pause', true)]).toEqual(['hammer', 'nein', 'stempel', null]);
  });

  it('kennt die Sätze, mit denen die Logik Streik, Wahl, Abstimmung und Bauende meldet', () => {
    const politik = readFileSync('src/logik/politik.ts', 'utf8'), wahl = readFileSync('src/logik/wahl.ts', 'utf8'), betriebe = readFileSync('src/logik/betriebe.ts', 'utf8');
    for (const [text, satz] of [[politik, '`Streik ${wo}'], [politik, '`Bauernstreik ${wo}'], [politik, '`Angenommen: '], [politik, '`Abgelehnt: '], [wahl, '`Wahl gewonnen'], [wahl, '`Wahl verloren'], [betriebe, ' fertig.`']]) expect(text, satz).toContain(satz);
  });

  it('hört nah am Boden Häuser und von weitem nur Wind', () => {
    const l = neuesSpiel(7).lage(), sitz = l.gebaeude.find(g => g.typ === 'sitz')!, vorher = JSON.stringify(l);
    const nah = umgebungZu(l, { x: sitz.x, y: sitz.y, entfernung: 14, weite: 0.1 }, 0), weit = umgebungZu(l, { x: sitz.x, y: sitz.y, entfernung: 110, weite: 1 }, 0);
    expect(nah.stadt).toBeGreaterThan(weit.stadt);
    expect(weit).toMatchObject({ stadt: 0, werke: 0, voegel: 0, bau: 0, menge: 0 });
    expect(weit.wind).toBeGreaterThan(nah.wind);
    for (const u of [nah, weit]) for (const [k, v] of Object.entries(u)) expect(v >= 0 && v <= 1, `${k}: ${v}`).toBe(true);
    expect(Object.keys(nah).sort()).toEqual(Object.keys(STILL).sort());
    expect(JSON.stringify(l)).toBe(vorher);
  });

  it('murmelt nur dort, wo wirklich Leute stehen, und je mehr, desto lauter', () => {
    const l = neuesSpiel(7).lage(), sitz = l.gebaeude.find(g => g.typ === 'sitz')!, weg = (g: { x: number; y: number }) => Math.hypot(g.x - sitz.x, g.y - sitz.y);
    const fern = l.gebaeude.filter(g => g.typ === 'stadtkern').sort((a, b) => weg(b) - weg(a))[0], menge = (g: { x: number; y: number }, leute: number) => umgebungZu(l, { x: g.x, y: g.y, entfernung: 14, weite: 0.1 }, 0, leute).menge;
    expect([menge(sitz, 0), menge(fern, 26)]).toEqual([0, 0]);
    expect(menge(sitz, 6)).toBeGreaterThan(0.05);
    expect(menge(sitz, 26)).toBeGreaterThan(menge(sitz, 6) * 3);
    expect(menge(sitz, 99)).toBeLessThanOrEqual(1);
  });
});

describe('Einstellungen zum Ton', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('merkt sich Lautstärken und Spielweise und fällt bei Unsinn auf den Anfang zurück: Musik leise, Geräusche mittel', () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, w: string) => { m.set(k, w); } });
    expect(ladeEinstellungen()).toMatchObject({ musik: 1, geraeusche: 2, spielweise: 'normal' });
    merkeEinstellungen({ ...ladeEinstellungen(), musik: 0, geraeusche: 3, spielweise: 'selten', stumm: true });
    expect(ladeEinstellungen()).toMatchObject({ musik: 0, geraeusche: 3, spielweise: 'selten', stumm: true });
    m.set('eiserne-jahre:einstellungen', '{"musik":9,"geraeusche":"laut","spielweise":"immerzu","stumm":1}');
    expect(ladeEinstellungen()).toMatchObject({ musik: 1, geraeusche: 2, spielweise: 'normal', stumm: false });
  });
  it('stellt die alte Voreinstellung einmal leiser, aber nie eine eigene Wahl', () => {
    const lade = (e: object) => { vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(e) }); return ladeEinstellungen().musik; };
    expect(lade({ musik: 2, geraeusche: 2 }), 'gespeichert, bevor es „Musik spielt“ gab').toBe(1);
    expect([lade({ musik: 3 }), lade({ musik: 0 }), lade({ musik: 2, spielweise: 'normal' })]).toEqual([3, 0, 2]);
  });
});

it('Der Klang liest das Spiel nur über die Schnittstelle, und die Logik kennt ihn nicht', () => {
  for (const d of readdirSync('src/klang')) expect(readFileSync(`src/klang/${d}`, 'utf8'), d).not.toMatch(/from '\.\.\/(logik|werte|ansicht|oberflaeche)/);
  for (const ordner of ['src/logik', 'src/werte']) for (const d of readdirSync(ordner, { recursive: true }).filter(n => n.endsWith('.ts'))) expect(readFileSync(`${ordner}/${d}`, 'utf8'), d).not.toMatch(/from '(\.\.\/)+klang/);
});

it('Jeder Befehl des Spielers kommt beim Ton an, auch aus Büro, Akte, Handel und Welt', () => {
  const dateien = readdirSync('src/oberflaeche', { recursive: true }).filter(d => d.endsWith('.ts'));
  const stellen = dateien.flatMap(d => readFileSync(`src/oberflaeche/${d}`, 'utf8').split('\n').filter(z => /\bspiel\.befehl\(/.test(z)).map(z => `${d}: ${z.trim()}`));
  expect(stellen).toEqual(['leitstand.ts: const e = this.spiel.befehl(b);']);
  expect(readFileSync('src/oberflaeche/leitstand.ts', 'utf8')).toMatch(/const e = this\.spiel\.befehl\(b\);\s+this\.ton\.zuBefehl\(b, e\);/);
});
