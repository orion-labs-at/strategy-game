import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tageslauf } from '../src/ansicht/licht';
import { Anlage } from '../src/klang/anlage';
import { fuelleLager, Instrumente } from '../src/klang/instrumente';
import { Schreiber, STUECKE, takteImStueck, wuerfelAb, type Stueckname } from '../src/klang/partitur';

/* ---------- Ein Browser ohne Lautsprecher ---------- */

const regler = () => { const r = { value: 1, setValueAtTime: () => r, setTargetAtTime: (w: number) => { r.value = w; return r; }, linearRampToValueAtTime: () => r, exponentialRampToValueAtTime: () => r }; return r; };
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
  type Note = { stueck: Stueckname; stimme: string; wann: number };
  /** Lässt die Kapelle spielen. `wunsch` sagt zu jeder Sekunde, was die Lage verlangt. */
  function spiele(sekunden: number, wunsch: (s: number, schritt: number) => Stueckname, musik: 0 | 2 = 2, zufall = 0.5): Note[] {
    vi.spyOn(Math, 'random').mockReturnValue(zufall);
    const noten: Note[] = [], ctx = new Stummkontext(), a = new Anlage(ctx as unknown as AudioContext);
    vi.spyOn(Instrumente.prototype, 'spiele').mockImplementation((stimme, _ton, wann) => { noten.push({ stueck: a.spielt!, stimme, wann }); });
    a.stelle(musik, 2);
    for (; ctx.currentTime < sekunden; ctx.currentTime += 0.12) { a.wuensche(wunsch(ctx.currentTime, 0.12)); a.plane(); }
    return noten;
  }
  const pausen = (noten: Note[]): number[] => { const w = noten.map(n => n.wann).sort((a, b) => a - b); return w.slice(1).map((x, i) => x - w[i]).filter(x => x > 20); };

  it.each([0.1, 0.4, 0.7])('spielt auch dann ganze Stücke, wenn alle paar Takte die Nacht dazwischenkommt (%f)', zufall => {
    const tag = new Tageslauf(), noten = spiele(25 * 60, (_, schritt) => tag.weiter(schritt, true, true).nacht > 0.5 ? 'nacht' : 'aufbau', 2, zufall);
    for (const n of ['aufbau', 'nacht'] as const) {
      const da = new Set(noten.filter(x => x.stueck === n).map(x => x.stimme));
      for (const r of STUECKE[n].runden) { expect(da, `${n}: ${r.fuehrt} führt`).toContain(r.fuehrt); if (r.streicher) expect(da, n).toContain('streicher'); }
    }
    expect(pausen(noten).length, 'Pausen in 25 Minuten').toBeGreaterThanOrEqual(2);
    for (const p of pausen(noten)) { expect(p).toBeGreaterThan(30); expect(p, 'und keine zwei hintereinander').toBeLessThan(80); }
  });

  it('wartet mit einer ernsten Lage nicht auf das Ende der Pause', () => {
    const lang = takteImStueck('aufbau') * 4 * 60 / STUECKE.aufbau.tempo, noten = spiele(lang + 40, s => s < lang + 10 ? 'aufbau' : 'krise'), erste = noten.find(n => n.stueck === 'krise')!;
    expect(erste.wann).toBeGreaterThan(lang + 10);
    expect(erste.wann).toBeLessThan(lang + 17);
  });

  it('schreibt keine Noten, solange die Musik aus ist', () => {
    expect(spiele(20, () => 'aufbau', 0)).toEqual([]);
    vi.restoreAllMocks();
    expect(spiele(20, () => 'aufbau').length).toBeGreaterThan(100);
  });

  it('rechnet alle Proben nach und nach voraus, damit kein Takt stockt', () => {
    let gebaut = 0;
    vi.stubGlobal('AudioBuffer', class extends Puffer { constructor(o: { length: number; sampleRate: number }) { super(o); gebaut++; } });
    const lager = fuelleLager();
    while (!lager.next().done) { expect(gebaut, 'je Schritt höchstens eine').toBeLessThanOrEqual(1); gebaut = 0; }
    const i = new Instrumente(new Stummkontext() as unknown as BaseAudioContext, {} as AudioNode, knoten() as unknown as AudioNode);
    for (const name of Object.keys(STUECKE) as Stueckname[]) { const s = new Schreiber(name, wuerfelAb(77)); for (let nr = 0; nr < takteImStueck(name); nr++) for (const n of s.takt(nr)) i.spiele(n.stimme, n.ton, 0, n.dauer, n.kraft); }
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
