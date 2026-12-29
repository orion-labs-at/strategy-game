import { Geraeuschmacher, type Geraeusch } from './geraeusche';
import { Instrumente } from './instrumente';
import { STILL, type Umgebung } from './lage';
import { Schreiber, STUECKE, takteImStueck, wuerfelAb, type Stueckname } from './partitur';
import type { Lautstaerke } from './stufen';

const PEGEL = [0, 0.3, 0.6, 1], VORAUS = 0.6;
/** Nach einem ganzen Stück schweigt die Kapelle so viele Sekunden. Dauermusik ermüdet. */
const PAUSE = { von: 35, bis: 70 };
/** So laut ist jedes Geräusch für sich. Häufiges ist leise, Seltenes darf auffallen. */
const LAUT: Record<Geraeusch, number> = { klick: 0.8, papier: 0.7, hammer: 0.8, fertig: 0.2, schutt: 1.4, nein: 0.7, stempel: 0.5, fernschreiber: 0.45, eilmeldung: 0.45, klopfen: 0.5, glocken: 0.22, zeitung: 0.6, streik: 0.35, sieg: 0.42, niederlage: 0.42, rakete: 0.7 };
/** Bei diesen Klängen nimmt sich die Musik so viele Sekunden zurück. */
const VORRANG: Partial<Record<Geraeusch, number>> = { sieg: 5.5, niederlage: 7, streik: 4.5, eilmeldung: 2, rakete: 7 };

/** Mischpult, Kapelle und Umgebung. Läuft im Spiel genauso wie beim Rechnen in eine Datei. */
export class Anlage {
  private readonly musikregler: GainNode;
  private readonly vorrang: GainNode;
  private readonly effektregler: GainNode;
  private readonly kapelle: Instrumente;
  private readonly geraete: Instrumente;
  private readonly macher: Geraeuschmacher;
  private readonly schichten: Record<'wind' | 'stadt' | 'werke' | 'menge', GainNode>;
  private umfeld: Umgebung = STILL;
  private schreiber: Schreiber | null = null;
  private wunsch: Stueckname | null = null;
  private nr = 0;
  private zeit = 0;
  private naechstes = { voegel: 0, grillen: 0, bau: 0 };
  private readonly zuletzt = new Map<Geraeusch, number>();
  private readonly w = wuerfelAb(Math.floor(Math.random() * 2 ** 31));

  constructor(readonly ctx: BaseAudioContext) {
    const ausgang = ctx.createDynamicsCompressor();
    ausgang.threshold.value = -9; ausgang.knee.value = 8; ausgang.ratio.value = 8; ausgang.attack.value = 0.004; ausgang.release.value = 0.22;
    ausgang.connect(ctx.destination);
    this.musikregler = ctx.createGain(); this.vorrang = ctx.createGain(); this.effektregler = ctx.createGain();
    // Klang eines guten Radios um 1950: wenig Tiefbass, weiche Höhen
    const tief = ctx.createBiquadFilter(), hoch = ctx.createBiquadFilter(), warm = ctx.createBiquadFilter();
    tief.type = 'highpass'; tief.frequency.value = 55; hoch.type = 'lowpass'; hoch.frequency.value = 7200; hoch.Q.value = 0.3; warm.type = 'peaking'; warm.frequency.value = 320; warm.gain.value = 1.5; warm.Q.value = 0.7;
    this.vorrang.connect(tief).connect(hoch).connect(warm).connect(this.musikregler).connect(ausgang);
    this.effektregler.connect(ausgang);
    this.kapelle = this.stelleAuf(this.vorrang, 2.1);
    this.geraete = this.stelleAuf(this.effektregler, 1.5);
    this.macher = new Geraeuschmacher(this.geraete);
    this.schichten = this.legeSchichten();
  }

  private stelleAuf(ziel: AudioNode, nachhall: number): Instrumente {
    const { ctx } = this, raum = ctx.createConvolver(), lang = Math.floor(ctx.sampleRate * nachhall), p = ctx.createBuffer(2, lang, ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = p.getChannelData(k), w = wuerfelAb(k + 5);
      let glatt = 0;
      // Der Raum schluckt die Höhen zuerst, deshalb wird das Rauschen nach hinten dumpfer.
      for (let n = 0; n < lang; n++) { const t = n / lang; glatt += (w() * 2 - 1 - glatt) * (0.55 - 0.47 * t); d[n] = n < 260 ? 0 : glatt * Math.exp(-5.6 * t); }
    }
    raum.buffer = p; raum.connect(ziel);
    return new Instrumente(ctx, ziel, raum);
  }

  /** Vier Rauschschichten laufen immer und werden nur lauter oder leiser. */
  private legeSchichten(): Record<'wind' | 'stadt' | 'werke' | 'menge', GainNode> {
    const { ctx } = this;
    const schicht = (stimmen: { art: BiquadFilterType; hertz: number; q: number; laut: number; takt: number; tiefe: number; tempo?: number }[]): GainNode => {
      const g = ctx.createGain();
      g.gain.value = 0; g.connect(this.effektregler);
      stimmen.forEach(({ art, hertz, q, laut, takt, tiefe, tempo = 1 }, i) => {
        const r = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), t = ctx.createGain(), p = ctx.createStereoPanner();
        r.buffer = this.geraete.rauschen; r.loop = true; r.loopStart = Instrumente.SCHLEIFE; r.playbackRate.value = tempo;
        f.type = art; f.frequency.value = hertz; f.Q.value = q; v.gain.value = laut; l.frequency.value = takt; t.gain.value = laut * tiefe; p.pan.value = stimmen.length > 1 ? (i / (stimmen.length - 1) - 0.5) * 1.2 : 0;
        l.connect(t).connect(v.gain); r.connect(f).connect(v).connect(p).connect(g);
        r.start(0, 0.1 + i * 0.53); l.start();
      });
      return g;
    };
    return {
      wind: schicht([{ art: 'lowpass', hertz: 340, q: 0.6, laut: 0.3, takt: 0.07, tiefe: 0.5 }, { art: 'bandpass', hertz: 620, q: 1.4, laut: 0.12, takt: 0.11, tiefe: 0.8 }]),
      stadt: schicht([{ art: 'bandpass', hertz: 210, q: 0.6, laut: 0.4, takt: 0.13, tiefe: 0.3 }, { art: 'bandpass', hertz: 700, q: 1.2, laut: 0.07, takt: 0.31, tiefe: 0.7 }]),
      werke: schicht([{ art: 'lowpass', hertz: 150, q: 1, laut: 0.75, takt: 1.7, tiefe: 0.55 }, { art: 'bandpass', hertz: 1500, q: 2.4, laut: 0.07, takt: 1.7, tiefe: 0.95 }]),
      // Stimmengewirr: Rauschen in den Tonlagen menschlicher Vokale, jede Lage murmelt in ihrem eigenen Takt.
      menge: schicht([{ art: 'bandpass', hertz: 480, q: 4, laut: 0.9, takt: 2.9, tiefe: 0.8 }, { art: 'bandpass', hertz: 760, q: 5, laut: 0.8, takt: 3.7, tiefe: 0.85 }, { art: 'bandpass', hertz: 1150, q: 5, laut: 0.5, takt: 4.3, tiefe: 0.9 }, { art: 'bandpass', hertz: 330, q: 4, laut: 0.8, takt: 2.3, tiefe: 0.7 }]),
    };
  }

  stelle(musik: Lautstaerke, geraeusche: Lautstaerke): void {
    const t = this.ctx.currentTime;
    this.musikregler.gain.setTargetAtTime(PEGEL[musik] * 0.6, t, 0.08);
    this.effektregler.gain.setTargetAtTime(PEGEL[geraeusche] * 1.2, t, 0.08);
  }

  /* ---------- Geräusche ---------- */

  /** Dasselbe Geräusch klingt nicht doppelt, wenn zwei Anlässe zusammenfallen. */
  spiele(was: Geraeusch, { wann = this.ctx.currentTime + 0.01, laut = 1, seite = 0 } = {}): void {
    if (wann - (this.zuletzt.get(was) ?? -9) < (was === 'klick' ? 0.05 : was === 'fernschreiber' || was === 'eilmeldung' ? 2.5 : 0.25)) return;
    this.zuletzt.set(was, wann);
    this.macher.spiele(was, wann, LAUT[was] * laut, seite);
    const weg = VORRANG[was];
    if (weg) { this.vorrang.gain.setTargetAtTime(was === 'eilmeldung' ? 0.5 : 0.12, wann, 0.12); this.vorrang.gain.setTargetAtTime(1, wann + weg, 0.7); }
  }

  /** Die Umgebung ändert sich weich, wenn die Kamera fährt. */
  umgib(u: Umgebung): void {
    this.umfeld = u;
    const t = this.ctx.currentTime, laut = { wind: u.wind * 0.22, stadt: u.stadt * 0.2, werke: u.werke * 0.28, menge: u.menge * 0.3 };
    for (const k of ['wind', 'stadt', 'werke', 'menge'] as const) this.schichten[k].gain.setTargetAtTime(laut[k], t, 0.6);
  }

  private streue(bis: number): void {
    const { umfeld: u, w } = this, faellig = (k: keyof typeof this.naechstes, abstand: number, tu: (t: number) => void) => {
      if (u[k] < 0.04) { this.naechstes[k] = 0; return; }
      if (!this.naechstes[k]) this.naechstes[k] = bis + w() * abstand;
      while (this.naechstes[k] < bis) { tu(this.naechstes[k]); this.naechstes[k] += abstand * (0.5 + w()); }
    };
    faellig('voegel', 2.6 - u.voegel * 1.3, t => this.vogel(t, u.voegel));
    faellig('grillen', 0.95, t => this.grille(t, u.grillen));
    faellig('bau', 3.4 - u.bau * 1.4, t => this.macher.spiele('hammer', t, 0.1 + u.bau * 0.1, w() * 1.4 - 0.7));
  }
  private pfeife(t: number, laut: number, seite: number, toene: [number, number, number, number][]): void {
    const { ctx } = this, o = ctx.createOscillator(), g = ctx.createGain(), p = this.geraete.weg(1, seite, 0.5);
    g.gain.setValueAtTime(0, t);
    for (const [ab, dauer, von, nach] of toene) { o.frequency.setValueAtTime(von, t + ab); o.frequency.exponentialRampToValueAtTime(nach, t + ab + dauer); g.gain.setTargetAtTime(laut, t + ab, 0.008); g.gain.setTargetAtTime(0, t + ab + dauer * 0.8, 0.012); }
    o.connect(g).connect(p); o.start(t); o.stop(t + toene.at(-1)![0] + toene.at(-1)![1] + 0.1);
  }
  private vogel(t: number, laut: number): void {
    const { w } = this, f = 2300 + w() * 2300, n = 2 + Math.floor(w() * 4), kurz = 0.05 + w() * 0.07;
    this.pfeife(t, (0.012 + w() * 0.02) * laut, w() * 1.6 - 0.8, Array.from({ length: n }, (_, k) => [k * kurz * 1.7, kurz, f * (1 + (k % 2) * 0.12), f * (w() < 0.5 ? 1.22 : 0.84)] as [number, number, number, number]));
  }
  private grille(t: number, laut: number): void { this.pfeife(t, 0.009 * laut, this.w() * 1.2 - 0.6, Array.from({ length: 5 }, (_, k) => [k * 0.055, 0.03, 4150, 4210] as [number, number, number, number])); }

  /* ---------- Musik ---------- */

  /** Der Wechsel kommt am nächsten Taktstrich. null lässt die Kapelle schweigen. */
  wuensche(stueck: Stueckname | null): void { this.wunsch = stueck; }
  get spielt(): Stueckname | null { return this.schreiber?.name ?? null; }

  /** Läuft mehrmals in der Sekunde und plant Noten und kleine Geräusche ein Stück voraus. */
  plane(bis = this.ctx.currentTime + VORAUS): void {
    const jetzt = this.ctx.currentTime;
    this.streue(bis);
    if (this.wunsch !== this.spielt) {
      // Ein neues Stück beginnt nach einem Atemzug, auch wenn die Kapelle gerade Pause macht.
      this.zeit = Math.max(jetzt + 0.1, this.schreiber ? Math.min(this.zeit, jetzt + 5) + 0.5 : 0);
      this.schreiber = this.wunsch && new Schreiber(this.wunsch, wuerfelAb(Math.floor(this.w() * 2 ** 31)));
      this.nr = 0;
    }
    if (!this.schreiber) return;
    if (this.zeit < jetzt) this.zeit = jetzt + 0.1;
    const viertel = 60 / STUECKE[this.schreiber.name].tempo;
    while (this.zeit < bis) {
      // Menschen spielen nie ganz genau. Ein paar Tausendstel reichen.
      for (const n of this.schreiber.takt(this.nr)) this.kapelle.spiele(n.stimme, n.ton, Math.max(jetzt, this.zeit + n.schlag * viertel + this.w() * 0.009), n.dauer * viertel, n.kraft);
      this.zeit += 4 * viertel;
      if (++this.nr >= takteImStueck(this.schreiber.name)) { this.nr = 0; this.zeit += PAUSE.von + this.w() * (PAUSE.bis - PAUSE.von); }
    }
  }
}
