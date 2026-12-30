import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GERAEUSCHE } from '../src/klang/geraeusche';
import { klangZumBefehl, klangZurMeldung, musikZu, STILL, umgebungZu, WICHTIG, wichtigstes } from '../src/klang/lage';
import { akkord, griffZu, Schreiber, STUECKE, takteImStueck, tonhoehe, wuerfelAb, type Note, type Stueckname } from '../src/klang/partitur';
import { frequenz, probe, RATE, stuetzton, type Probe } from '../src/klang/proben';
import { ladeEinstellungen, merkeEinstellungen } from '../src/oberflaeche/einstellungen';
import { profilVon } from '../src/logik';
import { fuelle } from '../src/werte/themen';
import { STAEDTE } from '../src/logik/szenario';
import { STADTSTILE, STILLISTE } from '../src/werte/innenstadt';
import { neuesSpiel, type Kernwert, type Spiel } from '../src/schnittstelle';

const NAMEN = Object.keys(STUECKE) as Stueckname[];
const schreibe = (name: Stueckname, start: number, takte = takteImStueck(name)): Note[][] => { const s = new Schreiber(name, wuerfelAb(start)); return Array.from({ length: takte }, (_, i) => s.takt(i)); };

describe('Partitur', () => {
  it('liest Akkorde und Töne', () => {
    expect([tonhoehe('C4'), tonhoehe('A4'), tonhoehe('Bb4'), tonhoehe('F#5')]).toEqual([60, 69, 70, 78]);
    expect(akkord('Bbmaj7').grund).toBe(10);
    expect(akkord('Em7b5')).toMatchObject({ grund: 4, akkordtoene: [0, 3, 6, 10] });
  });

  it('schreibt jedes Thema mit acht vollen Takten je Teil', () => {
    for (const n of NAMEN) for (const t of STUECKE[n].teile) {
      expect([t.akkorde.length, t.melodie.length], n).toEqual([8, 8]);
      for (const takt of t.melodie) expect(takt.reduce((x, m) => x + Number(m.split(':')[1]), 0), `${n}: ${takt.join(' ')}`).toBe(4);
    }
  });

  it('setzt auf den ersten Schlag jedes Thementakts einen Ton, der zum Akkord passt', () => {
    for (const n of NAMEN) for (const t of STUECKE[n].teile) t.melodie.forEach((takt, i) => {
      const [ton] = takt[0].split(':');
      if (ton === 'r') return;
      const a = akkord(t.akkorde[i][0]), klasse = ((tonhoehe(ton) - a.grund) % 12 + 12) % 12;
      expect([...a.leiter], `${n}, Takt ${i + 1}: ${ton} über ${t.akkorde[i][0]}`).toContain(klasse);
    });
  });

  it('klingt mit gleichem Würfel gleich und mit anderem anders', () => {
    expect(schreibe('aufbau', 5)).toEqual(schreibe('aufbau', 5));
    expect(schreibe('aufbau', 5)).not.toEqual(schreibe('aufbau', 6));
  });

  it('bleibt in jedem Durchgang im Umfang der Instrumente und im Takt', () => {
    const umfang: Record<string, [number, number]> = { bass: [28, 49], klavier: [36, 90], vibraphon: [60, 90], klarinette: [55, 88], trompete: [55, 86], posaune: [40, 72], streicher: [36, 88], pauke: [36, 50] };
    for (const n of NAMEN) for (let start = 1; start <= 6; start++) for (const takt of schreibe(n, start)) {
      expect(takt.length, n).toBeGreaterThan(0);
      for (const x of takt) {
        expect(x.schlag >= 0 && x.schlag < 4 && x.dauer > 0 && x.kraft > 0 && x.kraft <= 1, `${n}: ${JSON.stringify(x)}`).toBe(true);
        const u = umfang[x.stimme];
        if (u) expect(x.ton >= u[0] && x.ton <= u[1], `${n}: ${x.stimme} spielt ${x.ton}`).toBe(true);
      }
    }
  });

  it('spielt Soli, die auf schweren Schlägen zum Akkord passen, Luft holen und nicht nur Tonleitern sind', () => {
    for (let start = 1; start <= 8; start++) {
      const takte = schreibe('aufbau', start).slice(32, 64), linie: number[] = [];
      takte.forEach((takt, i) => {
        const t = STUECKE.aufbau.teile[Math.floor(i / 8)].akkorde[i % 8].map(akkord);
        for (const x of takt.filter(y => y.stimme === 'klarinette')) {
          linie.push(x.ton);
          if (x.schlag % 1) continue;
          const a = t[Math.min(t.length - 1, Math.floor(x.schlag / (4 / t.length)))];
          expect(a.akkordtoene.map(k => (a.grund + k) % 12), `Takt ${i + 1}, Schlag ${x.schlag}`).toContain(x.ton % 12);
        }
      });
      const schritte = linie.slice(1).map((t, i) => t - linie[i]), wenden = schritte.slice(1).filter((s, i) => Math.sign(s) !== Math.sign(schritte[i])).length;
      expect(wenden / schritte.length, `Startwert ${start}`).toBeGreaterThan(0.35);
      expect(Math.max(...schritte.map(Math.abs)), `Startwert ${start}`).toBeLessThanOrEqual(14);
    }
  });

  it('führt die Klaviergriffe mit kleinen Bewegungen', () => {
    let vorher: number[] | null = null;
    for (const name of STUECKE.aufbau.teile.flatMap(t => t.akkorde.flat())) {
      const g = griffZu(akkord(name), vorher);
      expect(g.length, name).toBeGreaterThanOrEqual(3);
      if (vorher) expect(g.reduce((n, t, i) => n + Math.abs(t - vorher![i]), 0) / g.length, name).toBeLessThanOrEqual(5);
      vorher = g;
    }
  });
});

describe('Klangproben', () => {
  /** Stärke einer Frequenz nach Goertzel */
  const staerke = (d: Float32Array, f: number): number => { const k = 2 * Math.cos(2 * Math.PI * f / RATE); let a = 0, b = 0; for (let n = 2000; n < Math.min(d.length, 22000); n++) { const c = d[n] + k * a - b; b = a; a = c; } return a * a + b * b - k * a * b; };

  it('sind sauber gestimmt', () => {
    for (const [art, toene] of [['klavier', [51, 60, 72]], ['vibraphon', [66, 78]], ['bass', [30, 36, 45]]] as [Probe, number[]][]) for (const ton of toene) {
      const d = probe(art, ton), f = frequenz(ton);
      let bester = 0, wert = 0;
      for (let cent = -60; cent <= 60; cent += 4) { const s = staerke(d, f * 2 ** (cent / 1200)); if (s > wert) { wert = s; bester = cent; } }
      expect(Math.abs(bester), `${art} ${ton}: ${bester} Cent daneben`).toBeLessThanOrEqual(12);
    }
  });

  it('sind ausgesteuert, ohne Knacken am Rand und ohne Gleichanteil', () => {
    for (const art of ['klavier', 'vibraphon', 'bass', 'pauke', 'becken', 'besen', 'wisch', 'hihat'] as Probe[]) {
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
  it('merkt sich Lautstärken und fällt bei Unsinn auf Mittel zurück', () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, w: string) => { m.set(k, w); } });
    merkeEinstellungen({ ...ladeEinstellungen(), musik: 0, geraeusche: 3, stumm: true });
    expect(ladeEinstellungen()).toMatchObject({ musik: 0, geraeusche: 3, stumm: true });
    m.set('eiserne-jahre:einstellungen', '{"musik":9,"geraeusche":"laut","stumm":1}');
    expect(ladeEinstellungen()).toMatchObject({ musik: 2, geraeusche: 2, stumm: false });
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
