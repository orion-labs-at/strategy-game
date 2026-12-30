import { frequenz, probe, RATE, stuetzton, type Probe } from './proben';
import type { Stimme } from './stuecke';

/** Sekunden am Anfang des Rauschens, die nur für die Naht da sind. Die Schleife springt dahinter. */
export const SCHLEIFE = 0.1;
const PROBEN: Partial<Record<Stimme, Probe>> = { klavier: 'klavier', vibraphon: 'vibraphon', gitarre: 'gitarre', bass: 'bass', pauke: 'pauke', becken: 'becken', besen: 'besen', wisch: 'wisch' };
/** Diese Töne kommen in den Stücken vor, von tief bis hoch. Alles andere wird erst gerechnet, wenn es jemand spielt. */
const VORRAT: readonly (readonly [Probe, number, number])[] = [['klavier', 36, 87], ['bass', 27, 48], ['gitarre', 48, 78], ['vibraphon', 60, 87], ['pauke', 36, 51], ['besen', 0, 0], ['wisch', 0, 0]];
/** Platz auf der Bühne von -1 links bis 1 rechts, Lautstärke und Hallanteil */
const PLATZ: Record<Stimme, { seite: number; laut: number; hall: number }> = {
  klavier: { seite: -0.28, laut: 0.4, hall: 0.24 }, vibraphon: { seite: 0.3, laut: 0.34, hall: 0.36 }, gitarre: { seite: 0.24, laut: 0.36, hall: 0.22 }, bass: { seite: 0.04, laut: 0.56, hall: 0.05 },
  fluegelhorn: { seite: -0.12, laut: 0.2, hall: 0.4 }, klarinette: { seite: 0.16, laut: 0.22, hall: 0.38 }, posaune: { seite: -0.2, laut: 0.2, hall: 0.4 }, cello: { seite: -0.16, laut: 0.24, hall: 0.36 },
  geigen: { seite: 0.08, laut: 0.13, hall: 0.5 }, streicher: { seite: 0, laut: 0.075, hall: 0.5 }, striche: { seite: -0.06, laut: 0.24, hall: 0.24 },
  besen: { seite: 0.2, laut: 0.4, hall: 0.14 }, wisch: { seite: 0.2, laut: 0.22, hall: 0.1 }, becken: { seite: 0.4, laut: 0.16, hall: 0.16 }, pauke: { seite: -0.08, laut: 0.5, hall: 0.4 },
};
type Gehalten = 'fluegelhorn' | 'klarinette' | 'posaune' | 'cello' | 'geigen' | 'streicher' | 'striche';
/** Bläser und Streicher: Teiltöne, Einschwingen, Vibrato in Cent, Filter in Hertz, Atem, zweiter Spieler etwas verstimmt */
const GEHALTEN: Record<Gehalten, { obertoene: number[]; auf: number; ab: number; vibrato: number; dumpf: number; luft: number; paar?: true }> = {
  fluegelhorn: { obertoene: [1, 0.72, 0.42, 0.22, 0.11, 0.05], auf: 0.08, ab: 0.16, vibrato: 7, dumpf: 1400, luft: 0.012 },
  klarinette: { obertoene: [1, 0.03, 0.42, 0.04, 0.17, 0.04, 0.07], auf: 0.07, ab: 0.14, vibrato: 5, dumpf: 1800, luft: 0.014 },
  posaune: { obertoene: [1, 0.7, 0.44, 0.26, 0.14, 0.07], auf: 0.11, ab: 0.2, vibrato: 5, dumpf: 1100, luft: 0.008 },
  cello: { obertoene: [1, 0.62, 0.44, 0.24, 0.18, 0.1, 0.07, 0.04], auf: 0.13, ab: 0.24, vibrato: 9, dumpf: 1500, luft: 0.006 },
  geigen: { obertoene: [1, 0.45, 0.32, 0.18, 0.12, 0.07, 0.04], auf: 0.16, ab: 0.28, vibrato: 8, dumpf: 2000, luft: 0, paar: true },
  streicher: { obertoene: [1, 0.5, 0.36, 0.22, 0.15, 0.1, 0.06], auf: 0.5, ab: 0.55, vibrato: 7, dumpf: 1500, luft: 0, paar: true },
  striche: { obertoene: [1, 0.7, 0.5, 0.34, 0.22, 0.14, 0.08], auf: 0.035, ab: 0.07, vibrato: 0, dumpf: 1200, luft: 0.01 },
};

/* ---------- Vorrat: einmal gerechnet, gilt er für Kapelle und Geräusche ---------- */

const PUFFER = new Map<string, AudioBuffer>();
function lager(name: string, rechne: () => Float32Array): AudioBuffer {
  let p = PUFFER.get(name);
  if (!p) { const d = rechne(); p = new AudioBuffer({ length: d.length, sampleRate: RATE }); p.copyToChannel(d as Float32Array<ArrayBuffer>, 0); PUFFER.set(name, p); }
  return p;
}
const zischen = (): AudioBuffer => lager('zischen', () => Float32Array.from({ length: RATE * 2 }, () => Math.random() * 2 - 1));
/** Rosa Rauschen aus drei trägen Mitläufern. Kürzer dürfte es nicht sein, sonst hört man im Wind die Schleife. */
const rauschen = (): AudioBuffer => lager('rauschen', () => {
  const d = new Float32Array(RATE * 10), naht = RATE * SCHLEIFE;
  let a = 0, b = 0, c = 0;
  for (let n = 0; n < d.length; n++) { const w = Math.random() * 2 - 1; a = 0.997 * a + w * 0.03; b = 0.96 * b + w * 0.08; c = 0.6 * c + w * 0.3; d[n] = (a + b + c + w * 0.1) * 0.6; }
  // Anfang und Ende gehen ineinander über, sonst knackt die Schleife.
  for (let n = 0; n < naht; n++) { const t = n / naht; d[d.length - naht + n] = d[d.length - naht + n] * (1 - t) + d[n] * t; }
  return d;
});
const lagerprobe = (art: Probe, ton: number): AudioBuffer => lager(`${art}${ton}`, () => probe(art, ton));

/** Rechnet nach und nach alles aus, was die Stücke brauchen, je Schritt eine Probe. Sonst stocken der erste Klick und später jeder neue Ton. */
export function* fuelleLager(): Generator<void> {
  zischen(); yield; rauschen(); yield;
  for (const [art, von, bis] of VORRAT) for (let ton = von; ton <= bis; ton += 3) if (!PUFFER.has(`${art}${stuetzton(art, ton)}`)) { lagerprobe(art, stuetzton(art, ton)); yield; }
}

/** Alle Klangerzeuger einer Tonanlage. Funktioniert im laufenden Spiel und beim Rechnen in eine Datei. */
export class Instrumente {
  private readonly wellen = new Map<string, PeriodicWave>();
  /** Rosa für Wind und Stadt, weiß für Anschläge und Papier */
  readonly rauschen = rauschen();
  readonly zischen = zischen();
  constructor(readonly ctx: BaseAudioContext, private readonly trocken: AudioNode, private readonly hall: AudioNode) {}

  private puls(art: Probe, ton: number): { puffer: AudioBuffer; tempo: number } {
    const s = stuetzton(art, ton);
    return { puffer: lagerprobe(art, s), tempo: s ? 2 ** ((ton - s) / 12) : 1 };
  }

  /** Weg eines Klangs auf die Bühne: Lautstärke, Seite, Hallanteil */
  weg(laut: number, seite: number, hall: number): GainNode {
    const g = this.ctx.createGain(), p = this.ctx.createStereoPanner(), h = this.ctx.createGain();
    g.gain.value = laut; p.pan.value = seite; h.gain.value = hall;
    g.connect(p); p.connect(this.trocken); p.connect(h); h.connect(this.hall);
    return g;
  }

  spiele(stimme: Stimme, ton: number, wann: number, dauer: number, kraft: number, ziel?: AudioNode): void {
    const { ctx } = this, { seite, laut, hall } = PLATZ[stimme], aus = ziel ?? this.buehne(stimme, seite, laut, hall), art = PROBEN[stimme];
    if (art) {
      const { puffer, tempo } = this.puls(art, ton), q = ctx.createBufferSource(), g = ctx.createGain(), bis = wann + dauer;
      q.buffer = puffer; q.playbackRate.value = tempo;
      g.gain.setValueAtTime(kraft, wann);
      // Saiten und Stäbe dämpfen am Ende der Note, Trommeln klingen aus.
      if (stuetzton(art, ton) && art !== 'pauke') g.gain.setTargetAtTime(0, bis, art === 'vibraphon' ? 0.26 : 0.12);
      q.connect(g).connect(aus);
      q.start(wann);
      q.stop(Math.min(wann + puffer.duration / tempo, bis + 1.4));
      return;
    }
    this.halte(stimme as Gehalten, frequenz(ton), wann, dauer, kraft, aus);
  }

  private readonly buehnen = new Map<Stimme, GainNode>();
  private buehne(stimme: Stimme, seite: number, laut: number, hall: number): GainNode {
    let b = this.buehnen.get(stimme);
    if (!b) { b = this.weg(laut, seite, hall); this.buehnen.set(stimme, b); }
    return b;
  }
  private welle(stimme: Gehalten): PeriodicWave {
    let w = this.wellen.get(stimme);
    if (!w) { const o = GEHALTEN[stimme].obertoene; w = this.ctx.createPeriodicWave(new Float32Array(o.length + 1), new Float32Array([0, ...o])); this.wellen.set(stimme, w); }
    return w;
  }

  private halte(stimme: Gehalten, f: number, wann: number, dauer: number, kraft: number, aus: AudioNode): void {
    const { ctx } = this, i = GEHALTEN[stimme], huelle = ctx.createGain(), filter = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), tiefe = ctx.createGain(), bis = wann + Math.max(dauer, i.auf * 1.4), ende = bis + i.ab * 5;
    filter.type = 'lowpass'; filter.Q.value = 0.4;
    // Wer anbläst, klingt erst dumpf und wird dann hell. Laute Töne sind heller.
    filter.frequency.setValueAtTime(i.dumpf * 0.45, wann);
    filter.frequency.setTargetAtTime(i.dumpf * (0.7 + kraft * 0.5), wann, i.auf);
    huelle.gain.setValueAtTime(0, wann);
    huelle.gain.linearRampToValueAtTime(kraft, wann + i.auf);
    huelle.gain.setTargetAtTime(kraft * 0.82, wann + i.auf, 0.25);
    huelle.gain.setTargetAtTime(0, bis, i.ab);
    // Vibrato setzt erst ein, wenn ein Ton steht.
    if (i.vibrato) { lfo.frequency.value = 4.6 + (f % 7) / 10; tiefe.gain.setValueAtTime(0, wann); tiefe.gain.setTargetAtTime(i.vibrato, wann + 0.3, 0.25); lfo.connect(tiefe); lfo.start(wann); lfo.stop(ende); }
    for (const v of i.paar ? [-6, 5] : [0]) {
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.welle(stimme)); o.frequency.value = f;
      if (i.luft) { o.detune.setValueAtTime(-18, wann); o.detune.setTargetAtTime(v, wann, 0.03); } else o.detune.value = v;
      if (i.vibrato) tiefe.connect(o.detune);
      o.connect(filter); o.start(wann); o.stop(ende);
    }
    if (i.luft) { const r = ctx.createBufferSource(), g = ctx.createGain(); r.buffer = this.rauschen; r.loop = true; r.loopStart = SCHLEIFE; g.gain.value = i.luft; r.connect(g).connect(filter); r.start(wann, 0.1 + (f % 200) / 100); r.stop(ende); }
    filter.connect(huelle).connect(aus);
  }
}
