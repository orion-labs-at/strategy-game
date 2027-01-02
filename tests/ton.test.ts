import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tageslauf } from '../src/ansicht/licht';
import { Anlage } from '../src/klang/anlage';
import { Geraeuschmacher } from '../src/klang/geraeusche';
import { fuelleLager, Instrumente } from '../src/klang/instrumente';
import type { Umgebung } from '../src/klang/lage';
import { Schreiber, wuerfelAb } from '../src/klang/partitur';
import { Programm, STILLE } from '../src/klang/programm';
import { NAMEN, stueck, type Lage, type Stueckname } from '../src/klang/stuecke';
import type { Spielweise } from '../src/klang/stufen';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { Ton } from '../src/oberflaeche/ton';

/* ---------- Ein Browser ohne Lautsprecher ---------- */

const regler = () => { const r = { value: 1, setValueAtTime: () => r, setTargetAtTime: (w: number) => { r.value = w; return r; }, linearRampToValueAtTime: () => r, exponentialRampToValueAtTime: () => r, cancelScheduledValues: () => r }; return r; };
const knoten = () => { const k: Record<string, unknown> = {}; for (const n of ['gain', 'frequency', 'Q', 'detune', 'pan', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']) k[n] = regler(); for (const n of ['start', 'stop', 'disconnect', 'setPeriodicWave', 'addEventListener']) k[n] = () => {}; k.connect = (ziel: unknown) => ziel; return k; };
class Puffer { readonly duration: number; constructor(readonly o: { length: number; sampleRate: number }) { this.duration = o.length / o.sampleRate; } getChannelData(): Float32Array { return new Float32Array(this.o.length); } copyToChannel(): void {} }
/** Verhält sich wie ein AudioContext, gibt aber nichts aus. Die Uhr stellt der Test. */
class Stummkontext {
  currentTime = 0; readonly sampleRate = 48000; state = 'running'; readonly destination = {};
  createBuffer = (_: number, length: number, sampleRate: number) => new Puffer({ length, sampleRate });
  createGain = knoten; createBiquadFilter = knoten; createConvolver = knoten; createDynamicsCompressor = knoten; createBufferSource = knoten; createOscillator = knoten; createStereoPanner = knoten; createPeriodicWave = knoten;
  resume(): void { this.state = 'running'; }
  suspend(): void { this.state = 'suspended'; }
}
/** Nur Stummschalter und Tasten brauchen Elemente, und davon nur diese Eigenschaften */
const element = () => ({ hidden: true, textContent: '', addEventListener() {}, toggleAttribute() {}, setAttribute() {}, append() {} });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('AudioContext', Stummkontext);
  vi.stubGlobal('AudioBuffer', Puffer);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('document', { hidden: false, body: element(), createElement: element, addEventListener() {}, querySelector: () => null });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/* ---------- Mischpult ---------- */

describe('Kapelle', () => {
  type Note = { stueck: Stueckname; wann: number };
  /** Lässt die Kapelle spielen. `lage` sagt zu jeder Sekunde, wie es dem Land geht. */
  function spiele(sekunden: number, lage: (s: number, schritt: number) => Lage, { musik = 1 as 0 | 1, weise = 'normal' as Spielweise, zufall = 0.5 } = {}): Note[] {
    vi.spyOn(Math, 'random').mockReturnValue(zufall);
    const noten: Note[] = [], ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext);
    let jetzt: Stueckname | null = null;
    vi.spyOn(Schreiber.prototype, 'takt').mockImplementation(function (this: Schreiber) { jetzt = this.name; return [{ stimme: 'bass', schlag: 0, dauer: 1, ton: 40, kraft: 1 }]; });
    vi.spyOn(Instrumente.prototype, 'spiele').mockImplementation((_stimme, _ton, wann) => { noten.push({ stueck: jetzt!, wann }); });
    a.stelle(musik, 2, weise);
    for (; ctx.currentTime < sekunden; ctx.currentTime += 0.12) { a.wuensche(lage(ctx.currentTime, 0.12)); a.plane(); }
    return noten;
  }
  const pausen = (noten: Note[]): number[] => { const w = noten.map(n => n.wann).sort((a, b) => a - b); return w.slice(1).map((x, i) => x - w[i]).filter(x => x > 20); };
  const folge = (noten: Note[]): Stueckname[] => noten.map(n => n.stueck).filter((n, i, l) => n !== l[i - 1]);
  const dauer = (n: Stueckname) => { const s = new Schreiber(n, wuerfelAb(1)); return Array.from({ length: s.laenge }, (_, i) => s.sekunden(i)).reduce((a, b) => a + b, 0); };

  it.each([0.1, 0.4, 0.7])('spielt ganze Stücke mit Pausen dazwischen, auch wenn alle Minuten Nacht wird (%f)', zufall => {
    const tag = new Tageslauf(), noten = spiele(40 * 60, (_, schritt) => tag.weiter(schritt, true, true).nacht > 0.5 ? 'nacht' : 'aufbau', { zufall }), stuecke = folge(noten);
    expect(stuecke.length, 'in vierzig Minuten').toBeGreaterThanOrEqual(8);
    expect(new Set(stuecke).size).toBeGreaterThanOrEqual(6);
    stuecke.slice(0, -1).forEach((n, i) => { const w = noten.filter((x, k) => x.stueck === n && folge(noten.slice(0, k + 1)).length === i + 1).map(x => x.wann); expect(w.at(-1)! - w[0], `${n} bis zum Schluss`).toBeGreaterThan(dauer(n) - 12); });
    expect(pausen(noten).length).toBe(stuecke.length - 1);
    // Der letzte Takt hat hier nur eine Note auf der Eins, deshalb zählt er zur Pause.
    for (const p of pausen(noten)) { expect(p).toBeGreaterThan(STILLE.normal.von); expect(p).toBeLessThan(STILLE.normal.bis + 12); }
  });

  it('spielt auf Wunsch seltener oder durchgehend', () => {
    const stille = (weise: Spielweise) => pausen(spiele(30 * 60, () => 'aufbau', { weise }));
    expect(stille('durchgehend')).toEqual([]);
    vi.restoreAllMocks();
    const selten = stille('selten');
    expect(selten.length).toBeGreaterThan(1);
    for (const p of selten) expect(p).toBeGreaterThan(240);
  });

  it('wartet mit einer ernsten Lage nicht auf das Ende des Stücks, und eine Krise auch nicht auf das der Pause', () => {
    const mitten = spiele(60, s => s < 30 ? 'aufbau' : 'krise'), erste = mitten.find(n => stueck(n.stueck).lagen.includes('krise'))!;
    expect(erste.wann).toBeGreaterThan(30);
    expect(erste.wann).toBeLessThan(34);
    expect(mitten.some(n => n.wann > erste.wann && stueck(n.stueck).lagen.includes('aufbau')), 'das alte Stück klingt noch darunter aus').toBe(true);
    vi.restoreAllMocks();
    const ruhig = spiele(330, () => 'aufbau'), ende = ruhig.find((n, i) => ruhig[i + 1]?.wann - n.wann > 20)!.wann;
    vi.restoreAllMocks();
    const pause = (lage: Lage) => { const n = spiele(ende + 200, s => s < ende + 15 ? 'aufbau' : lage).find(x => stueck(x.stueck).lagen.includes(lage))!; vi.restoreAllMocks(); return n.wann - ende; };
    expect(pause('krise')).toBeGreaterThan(15);
    expect(pause('krise')).toBeLessThan(19);
    expect(pause('sorge'), 'eine Sorge weckt niemanden').toBeGreaterThan(STILLE.normal.von);
  });

  it('bricht nicht mitten im Satz ab, wenn es besser wird, und schweigt dann erst einmal', () => {
    const noten = spiele(240, s => s < 40 ? 'sorge' : 'aufbau'), sorge = noten.filter(n => stueck(n.stueck).lagen.includes('sorge')), danach = noten.find(n => stueck(n.stueck).lagen.includes('aufbau'))!;
    expect(sorge.at(-1)!.wann, 'spielt den Teil zu Ende').toBeGreaterThan(40);
    expect(sorge.at(-1)!.wann, 'aber nicht das ganze Stück').toBeLessThan(80);
    expect(danach.wann - sorge.at(-1)!.wann).toBeGreaterThan(40);
  });

  it('geht sofort ins Gefecht, danach sofort in die Stille nach dem Gefecht und erst nach einer Pause zurück', () => {
    const noten = spiele(480, s => s < 20 ? 'aufbau' : s < 200 ? 'gefecht' : s < 240 ? 'nachdemgefecht' : 'aufbau'), erste = (l: Lage, ab = 0) => noten.find(n => n.wann > ab && stueck(n.stueck).lagen.includes(l))!.wann;
    expect(erste('gefecht')).toBeLessThan(24);
    expect(erste('nachdemgefecht')).toBeLessThan(204);
    expect(erste('aufbau', 246)).toBeGreaterThan(280);
  });

  it('lässt jedes Stück auf seinem Podium ausklingen, auch wenn es zweimal kurz hintereinander ernster wird', () => {
    const frei: number[] = [], auf = new Map<unknown, number>();
    // Welches Stück kommt, würfelt die Anlage aus. Bei rund jedem vierten Wurf kommt in der Minute kein Podium ein zweites Mal dran, deshalb mehrere feste Würfe statt eines echten.
    for (const [wurf, ab] of [0.05, 0.25, 0.45, 0.65, 0.85].flatMap(w => [20, 26, 32].map(s => [w, s]))) {
      vi.spyOn(Math, 'random').mockReturnValue(wurf);
      const ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext), podium = () => (a as unknown as { heft: { podium: unknown } | null }).heft?.podium ?? null;
      let vorher: unknown = null;
      auf.clear(); a.stelle(1, 0);
      for (; ctx.currentTime < 60; ctx.currentTime += 0.12) {
        a.wuensche(ctx.currentTime < ab ? 'aufbau' : ctx.currentTime < ab + 6 ? 'sorge' : ctx.currentTime < ab + 12 ? 'krise' : 'gefecht'); a.plane();
        const jetzt = podium();
        if (jetzt === vorher) continue;
        if (vorher) auf.set(vorher, ctx.currentTime);
        if (jetzt && auf.has(jetzt)) frei.push(ctx.currentTime - auf.get(jetzt)!);
        vorher = jetzt;
      }
    }
    expect(frei.length, 'ein Podium kommt zweimal dran').toBeGreaterThan(5);
    // Ein langer Takt und sein Nachklang dauern zusammen keine zehn Sekunden.
    expect(Math.min(...frei)).toBeGreaterThan(10);
  });

  it.each([1, 2, 3])('kommt auch dann ins Gefecht, wenn es %i Takte vor dem Ende eines Stücks losgeht', rest => {
    const ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext), heft = () => (a as unknown as { heft: { nr: number; schreiber: Schreiber } | null }).heft;
    let los = Infinity;
    // Sein Schlusstakt ist kürzer als die Blende.
    vi.spyOn(Programm.prototype, 'waehle').mockReturnValueOnce('karussell');
    a.stelle(1, 0);
    for (; ctx.currentTime < Math.min(300, los + 10); ctx.currentTime += 0.12) {
      const h = heft();
      if (los === Infinity && h && h.nr >= h.schreiber.laenge - rest) los = ctx.currentTime;
      a.wuensche(los === Infinity ? 'aufbau' : 'gefecht'); a.plane();
    }
    expect(los).toBeLessThan(290);
    expect(stueck(a.spielt!).lagen).toContain('gefecht');
  });

  it('nimmt in eine neue Partie nichts Ernstes mit', () => {
    const lauf = (neu: boolean) => {
      const ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext);
      a.stelle(1, 0);
      for (; ctx.currentTime < 12; ctx.currentTime += 0.12) { a.wuensche('krise'); a.plane(); }
      if (neu) a.fangNeuAn('aufbau');
      a.wuensche('aufbau'); a.plane();
      return a.spielt;
    };
    expect(lauf(true), 'blendet gleich aus').toBeNull();
    expect(lauf(false), 'sonst spielt die Kapelle den Teil zu Ende').not.toBeNull();
  });

  it('schreibt keine Noten, solange die Musik aus ist', () => {
    expect(spiele(20, () => 'aufbau', { musik: 0 })).toEqual([]);
    vi.restoreAllMocks();
    expect(spiele(20, () => 'aufbau').length).toBeGreaterThan(5);
  });

  it('lässt Häufiges leiser werden und hält Abstand zwischen gleichen Geräuschen', () => {
    const laut: number[] = [], ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext);
    vi.spyOn(Geraeuschmacher.prototype, 'spiele').mockImplementation((_was, _wann, l = 1) => { laut.push(l); });
    for (let i = 0; i < 12; i++) { a.spiele('hammer'); ctx.currentTime += 1; }
    expect(laut.length).toBe(12);
    expect(laut.at(-1)! / laut[0]).toBeLessThan(0.65);
    ctx.currentTime += 180; a.spiele('hammer');
    expect(laut.at(-1)! / laut[0], 'nach drei ruhigen Minuten wieder wie am Anfang').toBeGreaterThan(0.8);
    laut.length = 0;
    for (let i = 0; i < 60; i++) { a.spiele('fernschreiber'); a.spiele('fertig'); ctx.currentTime += 1; }
    expect(laut.length, 'in einer Minute höchstens drei Fernschreiben und zehn Bauglocken').toBeLessThanOrEqual(13);
  });

  it('rechnet alle Proben nach und nach voraus, damit kein Takt stockt', () => {
    let gebaut = 0;
    vi.stubGlobal('AudioBuffer', class extends Puffer { constructor(o: { length: number; sampleRate: number }) { super(o); gebaut++; } });
    const lager = fuelleLager();
    while (!lager.next().done) { expect(gebaut, 'je Schritt höchstens eine').toBeLessThanOrEqual(1); gebaut = 0; }
    const i = new Instrumente(new Stummkontext() as unknown as BaseAudioContext, {} as AudioNode, knoten() as unknown as AudioNode);
    for (const name of NAMEN) for (let start = 1; start <= 20; start++) { const s = new Schreiber(name, wuerfelAb(start)); for (let nr = 0; nr < s.laenge; nr++) for (const n of s.takt(nr)) i.spiele(n.stimme, n.ton, 0, n.dauer, n.kraft); }
    expect(gebaut).toBe(0);
  });

  it('lässt Wind, Stadt und Menge nicht im Kreis laufen', () => {
    const quellen: { buffer?: Puffer; playbackRate: { value: number } }[] = [], ctx = new Stummkontext();
    ctx.createBufferSource = () => { const k = knoten(); quellen.push(k as unknown as (typeof quellen)[number]); return k; };
    new Anlage(ctx as unknown as AudioContext);
    expect(quellen.length).toBeGreaterThan(8);
    expect(new Set(quellen.map(q => q.playbackRate.value)).size, 'jede Stimme mit eigenem Tempo').toBe(quellen.length);
    for (const q of quellen) expect(q.buffer!.duration / q.playbackRate.value).toBeGreaterThan(8);
  });

  it('beginnt mit geschlossenen Reglern, damit bei Musik aus auch der erste Ton still bleibt', () => {
    const a = new Anlage(new Stummkontext() as unknown as AudioContext) as unknown as Record<'musikregler' | 'effektregler', { gain: { value: number } }>;
    expect([a.musikregler.gain.value, a.effektregler.gain.value]).toEqual([0, 0]);
  });
});

/* ---------- Was das Spiel zu hören gibt ---------- */

const M = (nr: number, text: string, art: 'info' | 'gut' | 'warnung' = 'info') => ({ nr, monat: 0, text, art, staat: 0, feld: -1 });
/** Der Teil des Leitstands, dem der Ton zuhört */
function buehne() {
  const staat = { hunger: 0, kaelte: 0, unruhe: null as string | null, zustimmung: 55, wahlIn: 20, frei: false };
  const l = {
    lage: { staat, meldungen: [M(1, 'Es geht los.')], gebaeude: [], zeit: { monat: 5, pause: false }, ende: null as object | null },
    einstellungen: { musik: 2, geraeusche: 2, spielweise: 'normal', stumm: false }, menue: { offen: false, amStart: false, erneuere() {} }, ende: { offen: false }, staat: { offen: false }, markt: { offen: false }, welt: { offen: false },
    kamera: { x: 0, y: 0, entfernung: 20, weite: 0.1 }, buehne: { nacht: 0, startLaeuft: false, startBeginnt: false, demonstranten: 0 }, spiel: { ampel: () => [] }, wurzel: { querySelector: (): object | null => l.zeitung ? {} : null },
    krieg: { musik: null as Lage | null }, verdeckt: false, laeuft: true, schautZu: false, fragen: 0, gefragt: 0, zeitung: false, offeneFragen() { l.gefragt++; return Array.from({ length: l.fragen }); },
    stelleEin(neu: object) { Object.assign(l.einstellungen, neu); ton.stelle(); },
  };
  const ton: Ton = new Ton(l as unknown as Leitstand), gehoert: string[] = [], gewuenscht: string[] = [], umgebung: Umgebung[] = [];
  const an = () => (ton as unknown as { starte(): void }).starte(), anlage = () => (ton as unknown as { anlage: Anlage | null }).anlage;
  vi.spyOn(Anlage.prototype, 'spiele').mockImplementation(was => { gehoert.push(was); });
  vi.spyOn(Anlage.prototype, 'plane').mockImplementation(() => {});
  for (const wunsch of ['wuensche', 'fangNeuAn'] as const) vi.spyOn(Anlage.prototype, wunsch).mockImplementation((s: Lage | null) => { if (gewuenscht.at(-1) !== s) gewuenscht.push(String(s)); });
  vi.spyOn(Anlage.prototype, 'umgib').mockImplementation(u => { umgebung.push(u); });
  /** Lässt Zeit vergehen, so wie der Leitstand alle 120 ms die Anzeigen auffrischt */
  const warte = (ms: number) => { for (let t = 0; t < ms; t += 120) { vi.advanceTimersByTime(120); ton.aktualisiere(); } return gehoert.splice(0); };
  return { l, ton, an, anlage, warte, gewuenscht, umgebung };
}

describe('Ton zum Spiel', () => {
  it('sieht ohne Tonanlage nicht öfter nach offenen Fragen als mit', () => {
    const { l, warte, an } = buehne();
    warte(6000);
    const ohne = l.gefragt;
    an(); l.gefragt = 0; warte(6000);
    expect([ohne <= 13, l.gefragt <= 13], `${ohne} ohne, ${l.gefragt} mit`).toEqual([true, true]);
  });

  it('spielt im Krieg die Musik der Lage und danach wieder die des Landes', () => {
    const { l, an, warte, gewuenscht } = buehne();
    an(); warte(1200); const daheim = gewuenscht.at(-1);
    l.krieg.musik = 'gefecht'; warte(30_000); expect(gewuenscht.at(-1)).toBe('gefecht');
    l.krieg.musik = null; warte(30_000); expect(gewuenscht.at(-1)).toBe(daheim); expect(daheim).not.toBe('gefecht');
  });

  it('verrät das Wahlergebnis nicht, das macht der Wahlabend selbst', () => {
    const { l, warte, an } = buehne();
    an(); warte(600);
    l.ende.offen = true; l.lage.meldungen.push(M(2, 'Wahl gewonnen mit 53,1 %.', 'gut'), M(3, 'Leserbrief aus Hamburg.'));
    expect(warte(3000)).toEqual([]);
    l.ende.offen = false;
    expect(warte(3000), 'auch danach nicht').toEqual([]);
    // Im Testlauf mit acht Staaten gibt es keinen Wahlabend, dort klingt die Meldung.
    l.lage.meldungen.push(M(4, 'Wahl gewonnen mit 51,0 %.', 'gut'));
    expect(warte(600)).toEqual(['sieg']);
  });

  it('spielt Sieg und Niederlage erst, wenn das Ergebnis dasteht, und die Niederlage auch nach einem Sturz', () => {
    const ende = readFileSync('src/oberflaeche/ende.ts', 'utf8'), [abend, schluss] = [ende.slice(ende.indexOf('private zeigeWahl'), ende.indexOf('private ergebnis')), ende.slice(ende.indexOf('private zeigeEnde'))];
    expect(abend.indexOf("spiele(w.gewonnen ? 'sieg' : 'niederlage')")).toBeGreaterThan(abend.indexOf('if (fertig.size < folge.length) return;'));
    expect(schluss).toContain("spiele('niederlage')");
  });

  it('lässt am Wahlabend die Musik stehen, das Land draußen und die Zeitung liegen', () => {
    const { l, warte, an, gewuenscht, umgebung } = buehne();
    Object.assign(l.lage.staat, { wahlIn: 1, zustimmung: 44 });
    an(); warte(3000);
    expect(umgebung.at(-1)!.voegel).toBeGreaterThan(0);
    // Die Wahl ist vorbei, die nächste kommt erst in vier Jahren. Die Zeitung ist schon gedruckt.
    l.ende.offen = l.zeitung = true; l.lage.staat.wahlIn = 48;
    expect(warte(20000)).toEqual([]);
    expect(gewuenscht, 'kein Umschlag mitten in der Auszählung').toEqual(['sorge']);
    expect(umgebung.at(-1)).toMatchObject({ voegel: 0, stadt: 0, werke: 0, menge: 0 });
    l.ende.offen = false;
    expect(warte(600)).toEqual(['zeitung']);
    warte(9000);
    expect(gewuenscht).toEqual(['sorge', 'aufbau']);
  });

  it('klopft nicht, wenn dieselbe Sache gerade als Eilmeldung kam', () => {
    const { l, warte, an } = buehne();
    an(); warte(600);
    l.lage.meldungen.push(M(2, 'Der Winter kommt früh. Deine Entscheidung ist gefragt.', 'warnung')); l.fragen = 1;
    expect(warte(3000)).toEqual(['eilmeldung']);
    l.fragen = 2;
    expect(warte(3000), 'ohne Meldung').toEqual(['klopfen']);
  });

  it('richtet sich nach dem Laden sofort nach der wirklichen Lage', () => {
    const { l, ton, warte, an, gewuenscht } = buehne();
    l.menue.offen = l.menue.amStart = true;
    an(); warte(3000);
    expect(gewuenscht).toEqual(['aufbau']);
    ton.vergiss(); l.lage.staat.unruhe = 'streik'; ton.aktualisiere();
    l.menue.offen = l.menue.amStart = false; warte(1000);
    expect(gewuenscht).toEqual(['aufbau', 'krise']);
    l.lage.staat.unruhe = null; warte(3000);
    expect(gewuenscht, 'später gilt die Bedenkzeit').toEqual(['aufbau', 'krise']);
    warte(6000);
    expect(gewuenscht).toEqual(['aufbau', 'krise', 'aufbau']);
    // Auch wer mitten im Spiel einen anderen Stand lädt, wartet nicht.
    ton.vergiss(); l.lage.staat.unruhe = 'streik'; warte(600);
    expect(gewuenscht).toEqual(['aufbau', 'krise', 'aufbau', 'krise']);
  });

  it('lässt die Rakete einmal je Start donnern und klopft erst nach der Landung', () => {
    const { l, warte, an } = buehne();
    an(); warte(600);
    l.buehne.startLaeuft = l.buehne.startBeginnt = l.schautZu = true;
    expect(warte(600)).toEqual(['rakete']);
    // Büro auf: Das Bild darunter steht still, der Flug geht danach weiter.
    l.buehne.startBeginnt = false; l.staat.offen = l.verdeckt = true; l.schautZu = false; warte(600);
    l.staat.offen = l.verdeckt = false; l.schautZu = true; l.fragen = 1;
    expect(warte(3000)).toEqual(['papier']);
    l.buehne.startLaeuft = l.schautZu = false;
    expect(warte(600)).toEqual(['klopfen']);
  });

  it('gibt den Ton im Gefecht ganz an das Gefecht und danach ohne Nachklapp an das Land zurück', () => {
    const { l, ton, warte, an, gewuenscht, umgebung } = buehne();
    an(); warte(600);
    ton.gefecht('gefecht', { panzer: 0.6 });
    expect(gewuenscht).toEqual(['aufbau', 'gefecht']);
    expect(umgebung.at(-1)).toMatchObject({ panzer: 0.6, voegel: 0, stadt: 0 });
    l.lage.meldungen.push(M(2, 'Streik in Hamburg.', 'warnung')); l.fragen = 3; l.lage.staat.unruhe = 'streik';
    expect(warte(3000), 'das Land schweigt so lange').toEqual([]);
    ton.gefecht('nachdemgefecht'); warte(3000);
    expect(gewuenscht).toEqual(['aufbau', 'gefecht', 'nachdemgefecht']);
    ton.gefecht(null);
    expect(warte(3000), 'nichts wird nachgeholt').toEqual([]);
    expect(gewuenscht.at(-1), 'jetzt gilt sofort, wie es dem Land geht').toBe('krise');
    expect(umgebung.at(-1)!.panzer).toBe(0);
  });

  it('spielt nach dem Gefecht im Feldzug gleich wieder, was der Krieg vorgibt', () => {
    const { l, ton, warte, an, gewuenscht } = buehne();
    l.krieg.musik = 'krise'; an(); warte(600);
    ton.gefecht('gefecht'); warte(3000); ton.gefecht('nachdemgefecht'); warte(3000); ton.gefecht(null); warte(600);
    expect(gewuenscht).toEqual(['krise', 'gefecht', 'nachdemgefecht', 'krise']);
  });

  it('raschelt auch beim Weltfenster', () => {
    const { l, warte, an } = buehne();
    an(); warte(600);
    l.welt.offen = true; expect(warte(600)).toEqual(['papier']);
    l.welt.offen = false; expect(warte(600)).toEqual(['papier']);
  });

  it('geht an, sobald man ihn einstellt, aber nie vor der ersten Berührung', () => {
    const { l, ton, anlage } = buehne();
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
    ton.stelle(); expect(anlage(), 'noch nichts berührt').toBeNull();
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } });
    l.einstellungen = { musik: 0, geraeusche: 0, spielweise: 'normal', stumm: false };
    ton.stelle(); expect(anlage(), 'beides aus').toBeNull();
    l.stelleEin({ musik: 3 }); expect(anlage()).not.toBeNull();
  });

  it('schaltet mit L auch im Menü und am Wahlabend, aber nicht beim Tippen', () => {
    const { l, ton } = buehne(), eingabe = readFileSync('src/oberflaeche/eingabe.ts', 'utf8'), schalter = eingabe.indexOf('ton.schalte()');
    expect(schalter).toBeGreaterThan(eingabe.indexOf('ziel instanceof HTMLInputElement'));
    expect(schalter).toBeLessThan(eingabe.indexOf('if (leitstand.menue.offen || leitstand.ende.offen'));
    ton.schalte(); expect(l.einstellungen).toMatchObject({ stumm: true, musik: 2 });
    ton.schalte(); expect(l.einstellungen).toMatchObject({ stumm: false, musik: 2 });
    l.einstellungen = { musik: 0, geraeusche: 0, spielweise: 'normal', stumm: true };
    ton.schalte(); expect(l.einstellungen).toEqual({ musik: 1, geraeusche: 2, spielweise: 'normal', stumm: false });
  });
});
