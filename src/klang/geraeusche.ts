import type { Instrumente } from './instrumente';
import type { Wuerfel } from './partitur';

/** Jedes Geräusch steht für etwas, das auch zu sehen ist. Niemand braucht den Ton zum Spielen. */
export const GERAEUSCHE = ['klick', 'papier', 'hammer', 'fertig', 'schutt', 'nein', 'stempel', 'fernschreiber', 'eilmeldung', 'klopfen', 'glocken', 'zeitung', 'streik', 'sirene', 'sieg', 'niederlage', 'rakete',
  // Für das Gefecht. Der Panzer läuft als Schicht der Umgebung mit, siehe `Umgebung.panzer`.
  'gewehr', 'geschuetz', 'einschlag', 'funk', 'flugzeug', 'pfiff', 'jubel'] as const;
export type Geraeusch = (typeof GERAEUSCHE)[number];

/** Schaltet Geräusche aus wenigen Bausteinen zusammen: Rauschstoß, Tonstoß und fertige Instrumente */
export class Geraeuschmacher {
  /** `w` ist der Würfel der Tonanlage. Damit klingt kein Geräusch zweimal genau gleich. */
  constructor(private readonly i: Instrumente, private readonly w: Wuerfel) {}
  /** Tonhöhe des laufenden Geräuschs, ein paar Hundertstel um 1 */
  private hoehe = 1;

  /** `fern` geht von 0 bis 1: Weit weg ist alles leiser und dumpfer. */
  spiele(was: Geraeusch, wann: number, laut = 1, seite = 0, fern = 0): void {
    const weg = this.i.weg(laut * (1 - fern * 0.75), seite, was === 'glocken' || was === 'streik' || was === 'sirene' ? 0.6 : was === 'klick' || was === 'papier' ? 0.03 : 0.16 + fern * 0.4);
    let aus = weg as AudioNode;
    if (fern > 0) { const f = this.i.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200 * (1 - fern) ** 2 + 320; f.connect(weg); aus = f; }
    this.hoehe = 0.95 + this.w() * 0.1;
    this[was](wann, aus);
  }

  /** Gefilterter Rauschstoß */
  private stoss(aus: AudioNode, wann: number, dauer: number, hertz: number, laut: number, { q = 1, art = 'bandpass' as BiquadFilterType, auf = 0.002, nach = hertz } = {}): void {
    const { ctx, zischen } = this.i, r = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    r.buffer = zischen; r.loop = true; f.type = art; f.Q.value = q;
    f.frequency.setValueAtTime(hertz * this.hoehe, wann);
    if (nach !== hertz) f.frequency.exponentialRampToValueAtTime(nach * this.hoehe, wann + dauer);
    g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + auf); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer);
    r.connect(f).connect(g).connect(aus);
    r.start(wann, (wann * 7.31) % 1.9); r.stop(wann + dauer + 0.02);
  }
  /** Ton, der schnell verklingt und dabei auch rutschen kann */
  private toene(aus: AudioNode, wann: number, dauer: number, hertz: number, laut: number, { nach = hertz, art = 'sine' as OscillatorType, auf = 0.002 } = {}): void {
    const { ctx } = this.i, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = art; o.frequency.setValueAtTime(hertz * this.hoehe, wann);
    if (nach !== hertz) o.frequency.exponentialRampToValueAtTime(nach * this.hoehe, wann + dauer);
    g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + auf); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer);
    o.connect(g).connect(aus);
    o.start(wann); o.stop(wann + dauer + 0.02);
  }

  /** Taste einer Schreibmaschine, nur leise und dumpf */
  private klick(t: number, a: AudioNode): void { this.stoss(a, t, 0.03, 1500, 0.3, { q: 1.1 }); this.stoss(a, t + 0.012, 0.04, 700, 0.2, { q: 2 }); this.toene(a, t, 0.03, 190, 0.1); }
  private papier(t: number, a: AudioNode): void { this.stoss(a, t, 0.17, 1500, 0.3, { q: 0.7, auf: 0.06, nach: 2900 }); this.stoss(a, t + 0.12, 0.15, 2300, 0.18, { q: 0.8, auf: 0.04, nach: 1500 }); }
  private zeitung(t: number, a: AudioNode): void { for (const [s, l] of [[0, 1], [0.17, 0.7], [0.3, 0.9]]) this.stoss(a, t + s, 0.2, 1200, 0.32 * l, { q: 0.5, auf: 0.04, nach: 2700 }); this.toene(a, t + 0.4, 0.09, 120, 0.4, { nach: 70 }); }
  /** Zimmermannshammer auf Holz, zwei oder drei Schläge, nicht ganz gleichmäßig */
  private hammer(t: number, a: AudioNode): void {
    [[0, 0.85], [0.21, 1], [0.41, 0.8]].slice(0, this.w() < 0.5 ? 2 : 3).forEach(([s, l], k) => { this.stoss(a, t + s, 0.03, 1700, 0.3 * l, { q: 1.1, auf: 0.004 }); this.toene(a, t + s, 0.09, 380 + k * 22, 0.34 * l, { nach: 280, art: 'triangle', auf: 0.004 }); });
  }
  /** Richtglocke, wenn ein Bau fertig ist: zwei weiche Schläge, jedes Mal in einem anderen Abstand */
  private fertig(t: number, a: AudioNode): void { const [tief, hoch] = [[65, 72], [67, 72], [65, 69], [70, 74]][Math.floor(this.w() * 4)]; this.i.spiele('vibraphon', tief, t, 0.5, 0.4, a); this.i.spiele('vibraphon', hoch, t + 0.17, 1.1, 0.44, a); }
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
  private anschlag(t: number, a: AudioNode, n: number): void { this.stoss(a, t, 0.02, 1700 + (n * 311) % 700, 1.1, { q: 1.8 }); this.stoss(a, t + 0.006, 0.03, 850, 1.2, { q: 3 }); }
  private fernschreiber(t: number, a: AudioNode): void {
    // Rund 13 Anschläge in der Sekunde, hier und da ein Leerzeichen, am Ende der Wagen
    const n0 = Math.floor(this.w() * 7), lang = 6 + Math.floor(this.w() * 4);
    for (let n = 0; n < lang; n++) if ((n * 5 + n0) % 7 !== 3) this.anschlag(t + n * 0.076, a, n + n0);
    this.stoss(a, t + lang * 0.076 + 0.03, 0.1, 560, 0.9, { q: 1.4, nach: 1100 });
  }
  /** Bei Warnungen schlägt vorher die Glocke im Gerät an, zweimal und nicht zu hell. */
  private eilmeldung(t: number, a: AudioNode): void { for (const s of [0, 0.2]) { this.toene(a, t + s, 0.6, 1175, 0.3, { auf: 0.005 }); this.toene(a, t + s, 0.22, 2790, 0.05, { auf: 0.004 }); } this.fernschreiber(t + 0.5, a); }
  /** Es klopft an der Tür: Eine Akte wartet auf Antwort. */
  private klopfen(t: number, a: AudioNode): void { for (const s of [0, 0.17, 0.36]) { this.toene(a, t + s, 0.11, 235, 0.7, { nach: 150, art: 'triangle' }); this.stoss(a, t + s, 0.035, 950, 0.4, { q: 1.6 }); } }
  private glocke(t: number, a: AudioNode, f: number, laut: number): void {
    // Schlagton, Unterton, Terz, Quinte und Oktave einer Kirchenglocke
    for (const [n, l, d] of [[0.5, 0.5, 4.2], [1, 0.62, 2.8], [1.19, 0.42, 2.2], [1.5, 0.2, 1.5], [2, 0.4, 1.4], [2.52, 0.12, 0.7], [3.01, 0.1, 0.5]]) this.toene(a, t, d, f * n, l * laut, { auf: 0.004 });
  }
  private glocken(t: number, a: AudioNode): void { for (let k = 0; k < 6; k++) this.glocke(t + k * 0.92 + (k % 2) * 0.06, a, k % 2 ? 349 : 415, k % 2 ? 0.34 : 0.3); }
  /** Werkssirene, die anschwillt und wieder abfällt */
  private streik(t: number, a: AudioNode): void { this.heule(t, a, 1); }
  /** Dieselbe Sirene, nur zwei Sekunden: Er greift eine Stadt an. */
  private sirene(t: number, a: AudioNode): void { this.heule(t, a, 0.47); }
  private heule(t: number, a: AudioNode, mal: number): void {
    const { ctx } = this.i, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    for (const [x, v] of [[o, 1], [o2, 1.007]] as const) { x.type = 'sawtooth'; x.frequency.setValueAtTime(130 * v, t); x.frequency.exponentialRampToValueAtTime(410 * v, t + 1.1 * mal); x.frequency.setValueAtTime(410 * v, t + 1.9 * mal); x.frequency.exponentialRampToValueAtTime(120 * v, t + 4.2 * mal); x.connect(f); x.start(t); x.stop(t + 4.3 * mal); }
    f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.9 * mal); g.gain.setValueAtTime(0.3, t + 1.9 * mal); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2 * mal);
    f.connect(g).connect(a);
  }
  /** Zündung, Donnern und was davon in der Ferne übrig bleibt */
  private rakete(t: number, a: AudioNode): void {
    this.stoss(a, t + 1.4, 6.2, 520, 0.9, { q: 0.3, art: 'lowpass', auf: 0.5, nach: 90 }); this.stoss(a, t + 1.4, 3.4, 1500, 0.28, { q: 0.5, auf: 0.3, nach: 500 });
    this.toene(a, t + 1.5, 5, 58, 0.5, { nach: 34, auf: 0.5, art: 'triangle' });
  }

  /* ---------- Gefecht: deutlich, aber nie so laut, dass man zusammenzuckt ---------- */

  /** Ein Schuss: kurzer trockener Knall und sein Nachhall zwischen den Häusern */
  private gewehr(t: number, a: AudioNode): void { this.stoss(a, t, 0.05, 1500, 1, { q: 0.6, nach: 520 }); this.toene(a, t, 0.06, 170, 0.5, { nach: 70 }); this.stoss(a, t + 0.03, 0.3, 620, 0.16, { q: 0.4, art: 'lowpass', auf: 0.02, nach: 220 }); }
  /** Abschuss weiter hinten: mehr Druck als Knall */
  private geschuetz(t: number, a: AudioNode): void { this.toene(a, t, 0.5, 96, 1, { nach: 36, auf: 0.006 }); this.stoss(a, t, 0.6, 850, 0.8, { q: 0.4, art: 'lowpass', auf: 0.005, nach: 100 }); this.stoss(a, t + 0.15, 1.5, 260, 0.3, { q: 0.4, art: 'lowpass', auf: 0.1, nach: 80 }); }
  /** Einschlag, danach rieselt Schutt */
  private einschlag(t: number, a: AudioNode): void {
    this.toene(a, t, 0.8, 72, 1, { nach: 28, auf: 0.006 }); this.stoss(a, t, 1.2, 1300, 0.9, { q: 0.4, art: 'lowpass', auf: 0.008, nach: 80 });
    for (let k = 0; k < 9; k++) this.stoss(a, t + 0.28 + k * 0.09 + this.w() * 0.07, 0.05, 500 + this.w() * 1000, 0.2 * (1 - k / 11), { q: 3, auf: 0.004 });
  }
  /** Sprechfunk: Knacken, unverständliche Silben, Knacken */
  private funk(t: number, a: AudioNode): void {
    let s = 0.09;
    this.stoss(a, t, 0.05, 1300, 0.5, { q: 1.5 });
    for (let k = 0, n = 5 + Math.floor(this.w() * 4); k < n; k++) { const lang = 0.06 + this.w() * 0.09; this.stoss(a, t + s, lang, 750 + this.w() * 650, 0.55, { q: 6, auf: 0.015 }); this.toene(a, t + s, lang, 210 + this.w() * 60, 0.05, { art: 'sawtooth', auf: 0.015 }); s += lang + 0.02 + (this.w() < 0.2 ? 0.12 : 0); }
    this.stoss(a, t + s + 0.05, 0.07, 1500, 0.4, { q: 1.2 });
  }
  /** Ein Flugzeug zieht von einer Seite zur anderen und wird beim Vorbeiflug tiefer. */
  private flugzeug(t: number, a: AudioNode): void {
    const { ctx } = this.i, seite = ctx.createStereoPanner(), g = ctx.createGain(), f = ctx.createBiquadFilter(), her = this.w() < 0.5 ? -0.8 : 0.8;
    seite.pan.setValueAtTime(her, t); seite.pan.linearRampToValueAtTime(-her, t + 6);
    f.type = 'lowpass'; f.frequency.setValueAtTime(240, t); f.frequency.linearRampToValueAtTime(700, t + 2.8); f.frequency.linearRampToValueAtTime(180, t + 6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 2.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 6);
    f.connect(g).connect(seite).connect(a);
    for (const v of [1, 1.013]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(92 * v * this.hoehe, t); o.frequency.setValueAtTime(92 * v * this.hoehe, t + 2.4); o.frequency.linearRampToValueAtTime(76 * v * this.hoehe, t + 3.4); o.connect(f); o.start(t); o.stop(t + 6.05); }
    this.stoss(seite, t, 5.8, 420, 0.3, { q: 0.5, auf: 2.8 });
  }
  /** Signalpfeife, einmal lang. Tiefer als eine echte, die ginge durch Mark und Bein. */
  private pfiff(t: number, a: AudioNode): void { this.toene(a, t, 0.42, 1320, 0.2, { nach: 1270, auf: 0.03 }); this.toene(a, t, 0.42, 1358, 0.14, { nach: 1300, auf: 0.03 }); this.stoss(a, t, 0.4, 1500, 0.1, { q: 3, auf: 0.03 }); }
  /** Erleichterte Rufe aus der Ferne, mehr Aufatmen als Triumph */
  private jubel(t: number, a: AudioNode): void {
    for (const [hertz, l] of [[430, 0.5], [720, 0.42], [1080, 0.2]]) this.stoss(a, t + this.w() * 0.15, 2.4, hertz, l, { q: 3.5, auf: 0.5, nach: hertz * 0.86 });
    for (let k = 0; k < 7; k++) { const hoch = 230 + this.w() * 190; this.toene(a, t + 0.15 + this.w() * 1.1, 0.35 + this.w() * 0.3, hoch, 0.05, { nach: hoch * 0.8, art: 'triangle', auf: 0.08 }); }
  }

  /** Kurze Bläserstücke am Wahlabend */
  private satz(t: number, a: AudioNode, viertel: number, noten: [number, number, number[]][]): void {
    for (const [ab, lang, tone] of noten) tone.forEach((ton, k) => this.i.spiele(k ? 'posaune' : 'fluegelhorn', ton, t + ab * viertel, lang * viertel * 0.92, k ? 0.3 : 0.36, a));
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
