import type { Instrumente } from './instrumente';

/** Jedes Geräusch steht für etwas, das auch zu sehen ist. Niemand braucht den Ton zum Spielen. */
export const GERAEUSCHE = ['klick', 'papier', 'hammer', 'fertig', 'schutt', 'nein', 'stempel', 'fernschreiber', 'eilmeldung', 'klopfen', 'glocken', 'zeitung', 'streik', 'sieg', 'niederlage', 'rakete'] as const;
export type Geraeusch = (typeof GERAEUSCHE)[number];

/** Schaltet Geräusche aus wenigen Bausteinen zusammen: Rauschstoß, Tonstoß und fertige Instrumente */
export class Geraeuschmacher {
  constructor(private readonly i: Instrumente) {}

  spiele(was: Geraeusch, wann: number, laut = 1, seite = 0): void {
    const aus = this.i.weg(laut, seite, was === 'glocken' || was === 'streik' ? 0.6 : was === 'klick' || was === 'papier' ? 0.03 : 0.16);
    this[was](wann, aus);
  }

  /** Gefilterter Rauschstoß */
  private stoss(aus: AudioNode, wann: number, dauer: number, hertz: number, laut: number, { q = 1, art = 'bandpass' as BiquadFilterType, auf = 0.002, nach = hertz } = {}): void {
    const { ctx, zischen } = this.i, r = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    r.buffer = zischen; r.loop = true; f.type = art; f.Q.value = q;
    f.frequency.setValueAtTime(hertz, wann);
    if (nach !== hertz) f.frequency.exponentialRampToValueAtTime(nach, wann + dauer);
    g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + auf); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer);
    r.connect(f).connect(g).connect(aus);
    r.start(wann, (wann * 7.31) % 1.9); r.stop(wann + dauer + 0.02);
  }
  /** Ton, der schnell verklingt und dabei auch rutschen kann */
  private toene(aus: AudioNode, wann: number, dauer: number, hertz: number, laut: number, { nach = hertz, art = 'sine' as OscillatorType, auf = 0.002 } = {}): void {
    const { ctx } = this.i, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = art; o.frequency.setValueAtTime(hertz, wann);
    if (nach !== hertz) o.frequency.exponentialRampToValueAtTime(nach, wann + dauer);
    g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + auf); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer);
    o.connect(g).connect(aus);
    o.start(wann); o.stop(wann + dauer + 0.02);
  }

  /** Taste einer Schreibmaschine, nur leise */
  private klick(t: number, a: AudioNode): void { this.stoss(a, t, 0.022, 3400, 0.32, { q: 1.4 }); this.stoss(a, t + 0.012, 0.04, 900, 0.22, { q: 2 }); this.toene(a, t, 0.03, 210, 0.1); }
  private papier(t: number, a: AudioNode): void { this.stoss(a, t, 0.16, 2400, 0.3, { q: 0.7, auf: 0.05, nach: 5200 }); this.stoss(a, t + 0.12, 0.14, 4200, 0.2, { q: 0.8, auf: 0.03, nach: 2600 }); }
  private zeitung(t: number, a: AudioNode): void { for (const [s, l] of [[0, 1], [0.17, 0.7], [0.3, 0.9]]) this.stoss(a, t + s, 0.2, 1700, 0.34 * l, { q: 0.5, auf: 0.03, nach: 4400 }); this.toene(a, t + 0.4, 0.09, 120, 0.4, { nach: 70 }); }
  /** Zimmermannshammer auf Holz, dreimal, nicht ganz gleichmäßig */
  private hammer(t: number, a: AudioNode): void {
    [[0, 0.8], [0.21, 0.9], [0.4, 1]].forEach(([s, l], k) => { this.stoss(a, t + s, 0.03, 2600, 0.4 * l, { q: 1.2 }); this.toene(a, t + s, 0.09, 420 + k * 26, 0.34 * l, { nach: 300, art: 'triangle' }); this.toene(a, t + s, 0.05, 1240, 0.1 * l); });
  }
  /** Richtglocke: zwei helle Schläge, wenn ein Bau fertig ist */
  private fertig(t: number, a: AudioNode): void { this.i.spiele('vibraphon', 77, t, 0.5, 0.44, a); this.i.spiele('vibraphon', 84, t + 0.15, 1.1, 0.5, a); this.stoss(a, t, 0.02, 3000, 0.12); }
  private schutt(t: number, a: AudioNode): void {
    this.stoss(a, t, 1.1, 420, 0.9, { q: 0.4, art: 'lowpass', auf: 0.03, nach: 130 });
    for (let k = 0; k < 11; k++) { const s = 0.04 + k * 0.075 + (k * 37 % 11) * 0.006; this.stoss(a, t + s, 0.05, 700 + (k * 271) % 1500, 0.4 * (1 - k / 14), { q: 3 }); }
  }
  private nein(t: number, a: AudioNode): void { for (const s of [0, 0.12]) this.toene(a, t + s, 0.1, 150, 0.5, { nach: 104, art: 'triangle' }); }
  /** Amtsstempel: erst das Kissen, dann das Papier auf der Tischplatte */
  private stempel(t: number, a: AudioNode): void {
    this.stoss(a, t, 0.05, 700, 0.3, { q: 0.8 });
    this.toene(a, t + 0.24, 0.2, 128, 0.95, { nach: 56 }); this.stoss(a, t + 0.24, 0.05, 1500, 0.7, { q: 0.7 }); this.stoss(a, t + 0.24, 0.14, 300, 0.7, { art: 'lowpass' });
  }
  private anschlag(t: number, a: AudioNode, n: number): void { this.stoss(a, t, 0.018, 2700 + (n * 311) % 900, 1.5, { q: 2.2 }); this.stoss(a, t + 0.006, 0.03, 1050, 1.3, { q: 3 }); }
  private fernschreiber(t: number, a: AudioNode, zeilen = 1): void {
    // Rund 13 Anschläge in der Sekunde, hier und da ein Leerzeichen, am Ende der Wagen
    for (let z = 0; z < zeilen; z++) { for (let n = 0; n < 11; n++) if ((n * 5 + z) % 7 !== 3) this.anschlag(t + z * 0.95 + n * 0.074, a, n + z); this.stoss(a, t + z * 0.95 + 0.83, 0.1, 620, 1.1, { q: 1.4, nach: 1500 }); }
  }
  /** Bei Warnungen schlägt vorher die Glocke im Gerät an. */
  private eilmeldung(t: number, a: AudioNode): void { for (const s of [0, 0.16, 0.32]) { this.toene(a, t + s, 0.5, 2093, 0.2); this.toene(a, t + s, 0.24, 5020, 0.07); } this.fernschreiber(t + 0.5, a); }
  /** Es klopft an der Tür: Eine Akte wartet auf Antwort. */
  private klopfen(t: number, a: AudioNode): void { for (const s of [0, 0.17, 0.36]) { this.toene(a, t + s, 0.11, 235, 0.7, { nach: 150, art: 'triangle' }); this.stoss(a, t + s, 0.035, 950, 0.4, { q: 1.6 }); } }
  private glocke(t: number, a: AudioNode, f: number, laut: number): void {
    // Schlagton, Unterton, Terz, Quinte und Oktave einer Kirchenglocke
    for (const [n, l, d] of [[0.5, 0.5, 4.2], [1, 0.62, 2.8], [1.19, 0.42, 2.2], [1.5, 0.2, 1.5], [2, 0.4, 1.4], [2.52, 0.12, 0.7], [3.01, 0.1, 0.5]]) this.toene(a, t, d, f * n, l * laut, { auf: 0.004 });
  }
  private glocken(t: number, a: AudioNode): void { for (let k = 0; k < 6; k++) this.glocke(t + k * 0.92 + (k % 2) * 0.06, a, k % 2 ? 349 : 415, k % 2 ? 0.34 : 0.3); }
  /** Werkssirene, die anschwillt und wieder abfällt */
  private streik(t: number, a: AudioNode): void {
    const { ctx } = this.i, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    for (const [x, v] of [[o, 1], [o2, 1.007]] as const) { x.type = 'sawtooth'; x.frequency.setValueAtTime(130 * v, t); x.frequency.exponentialRampToValueAtTime(410 * v, t + 1.1); x.frequency.setValueAtTime(410 * v, t + 1.9); x.frequency.exponentialRampToValueAtTime(120 * v, t + 4.2); x.connect(f); x.start(t); x.stop(t + 4.3); }
    f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.9); g.gain.setValueAtTime(0.3, t + 1.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
    f.connect(g).connect(a);
  }
  /** Zündung, Donnern und was davon in der Ferne übrig bleibt */
  private rakete(t: number, a: AudioNode): void {
    this.stoss(a, t + 1.4, 6.2, 520, 0.9, { q: 0.3, art: 'lowpass', auf: 0.5, nach: 90 }); this.stoss(a, t + 1.4, 3.4, 1500, 0.28, { q: 0.5, auf: 0.3, nach: 500 });
    this.toene(a, t + 1.5, 5, 58, 0.5, { nach: 34, auf: 0.5, art: 'triangle' });
  }

  /** Kurze Bläserstücke am Wahlabend */
  private satz(t: number, a: AudioNode, viertel: number, noten: [number, number, number[]][]): void {
    for (const [ab, lang, tone] of noten) tone.forEach((ton, k) => this.i.spiele(k ? 'posaune' : 'trompete', ton, t + ab * viertel, lang * viertel * 0.92, k ? 0.3 : 0.36, a));
  }
  private sieg(t: number, a: AudioNode): void {
    this.satz(t, a, 0.46, [[0, 0.66, [72, 57, 53]], [0.66, 0.34, [72, 57, 53]], [1, 1, [74, 58, 53]], [2, 0.66, [77, 60, 57]], [2.66, 0.34, [74, 58, 55]], [3, 1, [76, 60, 58]], [4, 3.4, [81, 65, 60, 57, 53]]]);
    for (const [s, k] of [[0, 0.6], [2, 0.6], [4, 0.9]]) this.i.spiele('pauke', 41, t + s * 0.46, 1.6, k, a);
    this.i.spiele('becken', 0, t + 4 * 0.46, 1.4, 0.4, a);
  }
  private niederlage(t: number, a: AudioNode): void {
    this.satz(t, a, 0.74, [[0, 1, [69, 53, 50]], [1, 1, [67, 52, 48]], [2, 1, [65, 50, 46]], [3, 1, [64, 49, 45]], [4, 3.4, [62, 53, 45, 38]]]);
    this.i.spiele('pauke', 38, t + 4 * 0.74, 2, 0.7, a);
  }
}
