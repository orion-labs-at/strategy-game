import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tageslauf } from '../src/ansicht/licht';
import { Anlage } from '../src/klang/anlage';
import { fuelleLager, Instrumente } from '../src/klang/instrumente';
import type { Umgebung } from '../src/klang/lage';
import { Schreiber, STUECKE, takteImStueck, wuerfelAb, type Stueckname } from '../src/klang/partitur';
import type { Leitstand } from '../src/oberflaeche/leitstand';
import { Ton } from '../src/oberflaeche/ton';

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

/* ---------- Was das Spiel zu hören gibt ---------- */

const M = (nr: number, text: string, art: 'info' | 'gut' | 'warnung' = 'info') => ({ nr, monat: 0, text, art, staat: 0, feld: -1 });
/** Der Teil des Leitstands, dem der Ton zuhört */
function buehne() {
  const staat = { hunger: 0, kaelte: 0, unruhe: null as string | null, zustimmung: 55, wahlIn: 20, frei: false };
  const l = {
    lage: { staat, meldungen: [M(1, 'Es geht los.')], gebaeude: [], zeit: { monat: 5, pause: false }, ende: null as object | null },
    einstellungen: { musik: 2, geraeusche: 2, stumm: false }, menue: { offen: false, amStart: false, erneuere() {} }, ende: { offen: false }, staat: { offen: false }, markt: { offen: false }, welt: { offen: false },
    kamera: { x: 0, y: 0, entfernung: 20, weite: 0.1 }, buehne: { nacht: 0, startLaeuft: false, startBeginnt: false, demonstranten: 0 }, spiel: { ampel: () => [] }, wurzel: { querySelector: (): object | null => l.zeitung ? {} : null },
    verdeckt: false, laeuft: true, schautZu: false, fragen: 0, gefragt: 0, zeitung: false, offeneFragen() { l.gefragt++; return Array.from({ length: l.fragen }); },
    stelleEin(neu: object) { Object.assign(l.einstellungen, neu); ton.stelle(); },
  };
  const ton: Ton = new Ton(l as unknown as Leitstand), gehoert: string[] = [], gewuenscht: string[] = [], umgebung: Umgebung[] = [];
  const an = () => (ton as unknown as { starte(): void }).starte(), anlage = () => (ton as unknown as { anlage: Anlage | null }).anlage;
  vi.spyOn(Anlage.prototype, 'spiele').mockImplementation(was => { gehoert.push(was); });
  vi.spyOn(Anlage.prototype, 'plane').mockImplementation(() => {});
  vi.spyOn(Anlage.prototype, 'wuensche').mockImplementation(s => { if (gewuenscht.at(-1) !== s) gewuenscht.push(String(s)); });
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
    l.einstellungen = { musik: 0, geraeusche: 0, stumm: false };
    ton.stelle(); expect(anlage(), 'beides aus').toBeNull();
    l.stelleEin({ musik: 3 }); expect(anlage()).not.toBeNull();
  });

  it('schaltet mit L auch im Menü und am Wahlabend, aber nicht beim Tippen', () => {
    const { l, ton } = buehne(), eingabe = readFileSync('src/oberflaeche/eingabe.ts', 'utf8'), schalter = eingabe.indexOf('ton.schalte()');
    expect(schalter).toBeGreaterThan(eingabe.indexOf('ziel instanceof HTMLInputElement'));
    expect(schalter).toBeLessThan(eingabe.indexOf('if (leitstand.menue.offen || leitstand.ende.offen) return;'));
    ton.schalte(); expect(l.einstellungen).toMatchObject({ stumm: true, musik: 2 });
    ton.schalte(); expect(l.einstellungen).toMatchObject({ stumm: false, musik: 2 });
    l.einstellungen = { musik: 0, geraeusche: 0, stumm: true };
    ton.schalte(); expect(l.einstellungen).toEqual({ musik: 2, geraeusche: 2, stumm: false });
  });
});
