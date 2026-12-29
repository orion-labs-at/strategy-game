import { frequenz, probe, RATE, stuetzton, type Probe } from './proben';
import { Schreiber, STUECKE, takteImStueck, wuerfelAb, type Stimme, type Stueckname } from './partitur';

/** Sekunden am Anfang des Rauschens, die nur für die Naht da sind. Die Schleife springt dahinter. */
export const SCHLEIFE = 0.1;
const PROBEN: Partial<Record<Stimme, Probe>> = { klavier: 'klavier', vibraphon: 'vibraphon', bass: 'bass', pauke: 'pauke', becken: 'becken', besen: 'besen', wisch: 'wisch', hihat: 'hihat' };
/** Platz auf der Bühne von -1 links bis 1 rechts, Lautstärke und Hallanteil */
const PLATZ: Record<Stimme, { seite: number; laut: number; hall: number }> = {
  klavier: { seite: -0.32, laut: 0.32, hall: 0.2 }, vibraphon: { seite: 0.34, laut: 0.4, hall: 0.34 }, bass: { seite: 0.04, laut: 0.62, hall: 0.05 },
  trompete: { seite: -0.12, laut: 0.2, hall: 0.36 }, klarinette: { seite: 0.18, laut: 0.24, hall: 0.34 }, posaune: { seite: -0.2, laut: 0.26, hall: 0.36 }, streicher: { seite: 0, laut: 0.075, hall: 0.5 },
  besen: { seite: 0.22, laut: 0.46, hall: 0.12 }, wisch: { seite: 0.22, laut: 0.2, hall: 0.08 }, becken: { seite: 0.42, laut: 0.2, hall: 0.16 }, hihat: { seite: 0.3, laut: 0.26, hall: 0.08 }, pauke: { seite: -0.08, laut: 0.6, hall: 0.4 },
};
/** Bläser und Streicher: Teiltöne, Anblasen, Vibrato in Cent, Filter in Hertz */
const GEHALTEN: Record<'trompete' | 'klarinette' | 'posaune' | 'streicher', { obertoene: number[]; auf: number; ab: number; vibrato: number; dumpf: number; kern: number; luft: number }> = {
  // Der Dämpfer nimmt der Trompete die Tiefe und lässt eine schmale helle Stelle stehen.
  trompete: { obertoene: [0.5, 0.6, 0.85, 1, 0.8, 0.5, 0.34, 0.2, 0.12, 0.07], auf: 0.035, ab: 0.09, vibrato: 13, dumpf: 3600, kern: 1500, luft: 0.012 },
  klarinette: { obertoene: [1, 0.03, 0.55, 0.05, 0.28, 0.07, 0.16, 0.06, 0.07, 0.03], auf: 0.045, ab: 0.1, vibrato: 7, dumpf: 3000, kern: 0, luft: 0.02 },
  posaune: { obertoene: [1, 0.85, 0.62, 0.42, 0.26, 0.15, 0.08, 0.04], auf: 0.09, ab: 0.16, vibrato: 6, dumpf: 1500, kern: 0, luft: 0.01 },
  streicher: { obertoene: [1, 0.55, 0.42, 0.3, 0.22, 0.17, 0.12, 0.09, 0.06, 0.04], auf: 0.42, ab: 0.5, vibrato: 9, dumpf: 2100, kern: 0, luft: 0 },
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

/** Rechnet nach und nach alles aus, was die vier Stücke brauchen, je Schritt eine Probe. Sonst stocken der erste Klick und später jeder neue Ton. */
export function* fuelleLager(): Generator<void> {
  zischen(); yield; rauschen(); yield;
  for (const name of Object.keys(STUECKE) as Stueckname[]) {
    const s = new Schreiber(name, wuerfelAb(1));
    for (let nr = 0; nr < takteImStueck(name); nr++) for (const n of s.takt(nr)) {
      const art = PROBEN[n.stimme], ton = art && stuetzton(art, n.ton);
      if (art && !PUFFER.has(`${art}${ton}`)) { lagerprobe(art, ton!); yield; }
    }
  }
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
      // Klavier, Vibraphon und Bass dämpfen am Ende der Note, Trommeln klingen aus.
      if (stimme === 'klavier' || stimme === 'vibraphon' || stimme === 'bass') g.gain.setTargetAtTime(0, bis, stimme === 'vibraphon' ? 0.22 : 0.07);
      q.connect(g).connect(aus);
      q.start(wann);
      q.stop(Math.min(wann + puffer.duration / tempo, bis + 1.4));
      return;
    }
    this.halte(stimme as keyof typeof GEHALTEN, frequenz(ton), wann, dauer, kraft, aus);
  }

  private readonly buehnen = new Map<Stimme, GainNode>();
  private buehne(stimme: Stimme, seite: number, laut: number, hall: number): GainNode {
    let b = this.buehnen.get(stimme);
    if (!b) { b = this.weg(laut, seite, hall); this.buehnen.set(stimme, b); }
    return b;
  }
  private welle(stimme: keyof typeof GEHALTEN): PeriodicWave {
    let w = this.wellen.get(stimme);
    if (!w) { const o = GEHALTEN[stimme].obertoene; w = this.ctx.createPeriodicWave(new Float32Array(o.length + 1), new Float32Array([0, ...o])); this.wellen.set(stimme, w); }
    return w;
  }

  private halte(stimme: keyof typeof GEHALTEN, f: number, wann: number, dauer: number, kraft: number, aus: AudioNode): void {
    const { ctx } = this, i = GEHALTEN[stimme], huelle = ctx.createGain(), filter = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), tiefe = ctx.createGain(), bis = wann + Math.max(dauer, i.auf * 1.4), ende = bis + i.ab * 5;
    filter.type = 'lowpass'; filter.Q.value = 0.4;
    // Wer anbläst, klingt erst dumpf und wird dann hell. Laute Töne sind heller.
    filter.frequency.setValueAtTime(i.dumpf * 0.45, wann);
    filter.frequency.setTargetAtTime(i.dumpf * (0.7 + kraft * 0.5), wann, i.auf);
    huelle.gain.setValueAtTime(0, wann);
    huelle.gain.linearRampToValueAtTime(kraft, wann + i.auf);
    huelle.gain.setTargetAtTime(kraft * 0.82, wann + i.auf, 0.25);
    huelle.gain.setTargetAtTime(0, bis, i.ab);
    lfo.frequency.value = 4.8 + (f % 7) / 10;
    // Vibrato setzt erst ein, wenn ein Ton steht.
    tiefe.gain.setValueAtTime(0, wann); tiefe.gain.setTargetAtTime(i.vibrato, wann + 0.28, 0.2);
    lfo.connect(tiefe); lfo.start(wann); lfo.stop(ende);
    for (const v of stimme === 'streicher' ? [-7, 6] : [0]) {
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.welle(stimme)); o.frequency.value = f;
      if (stimme !== 'streicher') { o.detune.setValueAtTime(-28, wann); o.detune.setTargetAtTime(v, wann, 0.022); } else o.detune.value = v;
      tiefe.connect(o.detune); o.connect(filter); o.start(wann); o.stop(ende);
    }
    if (i.luft) { const r = ctx.createBufferSource(), g = ctx.createGain(); r.buffer = this.rauschen; r.loop = true; r.loopStart = SCHLEIFE; g.gain.value = i.luft; r.connect(g).connect(filter); r.start(wann, 0.1 + (f % 200) / 100); r.stop(ende); }
    if (i.kern) { const k = ctx.createBiquadFilter(); k.type = 'peaking'; k.frequency.value = i.kern; k.gain.value = 9; k.Q.value = 1.1; filter.connect(k).connect(huelle); } else filter.connect(huelle);
    huelle.connect(aus);
  }
}
