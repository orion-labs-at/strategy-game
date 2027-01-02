import { Geraeuschmacher, type Geraeusch } from './geraeusche';
import { Instrumente, SCHLEIFE } from './instrumente';
import { STILL, type Umgebung } from './lage';
import { Schreiber, wuerfelAb } from './partitur';
import { eilt, ernster, passt, Programm, weckt } from './programm';
import type { Lautstaerke, Spielweise } from './stufen';
import { stueck, type Lage, type Stueckname } from './stuecke';

const PEGEL = [0, 0.3, 0.6, 1], VORAUS = 0.6;
/** Sekunden: So lange blendet ein Stück aus, wenn es ernster wird, und so viel früher als dessen Ende beginnt das nächste. */
const BLENDE = 5, UEBERLAPPT = 2.4;
/** Findet sich gerade kein Stück, fragt die Kapelle nach so vielen Sekunden wieder nach. */
const NACHFRAGE = 10;
/** So laut ist jedes Geräusch für sich. Häufiges ist leise, Seltenes darf auffallen. */
const LAUT: Record<Geraeusch, number> = { klick: 0.55, papier: 0.6, hammer: 0.55, fertig: 0.1, schutt: 0.8, nein: 0.55, stempel: 0.32, fernschreiber: 0.32, eilmeldung: 0.42, klopfen: 0.36, glocken: 0.16, zeitung: 0.6, streik: 0.26, sirene: 0.18, sieg: 0.22, niederlage: 0.24, rakete: 0.6, gewehr: 0.35, geschuetz: 0.45, einschlag: 0.45, funk: 0.8, flugzeug: 0.35, pfiff: 0.4, jubel: 0.75 };
/** Bei diesen Klängen nimmt sich die Musik so viele Sekunden zurück. */
const VORRANG: Partial<Record<Geraeusch, number>> = { sieg: 5.5, niederlage: 7, streik: 4.5, sirene: 2.2, eilmeldung: 2, rakete: 7 };
/** So viele Sekunden liegen mindestens zwischen zwei gleichen Geräuschen, sonst 0,25 */
const ABSTAND: Partial<Record<Geraeusch, number>> = { klick: 0.08, fertig: 6, fernschreiber: 20, eilmeldung: 2.5, gewehr: 0.06, geschuetz: 0.15, einschlag: 0.15, funk: 6, flugzeug: 8, jubel: 6 };
/** Ein Geräusch, das oft kommt, wird jedes Mal leiser. Nach dieser Zeit in Sekunden ist die Gewöhnung auf ein Drittel gefallen. */
const GEWOEHNUNG = 25;

/** Ein Musiker-Podium. Ein Stück kann ausblenden, während das nächste schon beginnt. Das dritte Podium lässt auch dann alles ausklingen, wenn es gleich noch einmal ernster wird. */
interface Podium { blende: GainNode; hall: GainNode; kapelle: Instrumente }
/** Ein Stück, das gerade läuft: wer es schreibt, der nächste Takt und wann er kommt */
interface Heft { schreiber: Schreiber; nr: number; zeit: number; lage: Lage; podium: Podium }

/** Mischpult, Kapelle und Umgebung. Läuft im Spiel genauso wie beim Rechnen in eine Datei. */
export class Anlage {
  private readonly musikregler: GainNode;
  private readonly vorrang: GainNode;
  private readonly effektregler: GainNode;
  private readonly podien: readonly Podium[];
  private platz = 0;
  private readonly geraete: Instrumente;
  private readonly macher: Geraeuschmacher;
  private readonly schichten: Record<Schicht, GainNode>;
  private umfeld: Umgebung = STILL;
  private heft: Heft | null = null;
  /** Das vorige Stück, solange es ausblendet */
  private alt: { heft: Heft; bis: number } | null = null;
  private wunsch: Lage | null = null;
  /** Die Lage, zu der zuletzt gespielt oder geschwiegen wurde */
  private stand: Lage | null = null;
  /** Frühestens dann beginnt das nächste Stück */
  private frei = 1.5;
  private weise: Spielweise = 'normal';
  private an = { musik: false, geraeusche: false };
  private naechstes = { voegel: 0, grillen: 0, bau: 0 };
  private readonly zuletzt = new Map<Geraeusch, { wann: number; oft: number }>();
  private readonly w = wuerfelAb(Math.floor(Math.random() * 2 ** 31));
  private readonly programm = new Programm(this.w);

  constructor(readonly ctx: BaseAudioContext) {
    const ausgang = ctx.createDynamicsCompressor();
    ausgang.threshold.value = -9; ausgang.knee.value = 8; ausgang.ratio.value = 8; ausgang.attack.value = 0.004; ausgang.release.value = 0.22;
    ausgang.connect(ctx.destination);
    this.musikregler = ctx.createGain(); this.vorrang = ctx.createGain(); this.effektregler = ctx.createGain();
    // Klang eines guten Radios um 1950: wenig Tiefbass, weiche Höhen. Zwei Filter hintereinander, damit oben wirklich Ruhe ist.
    const tief = ctx.createBiquadFilter(), hoch = ctx.createBiquadFilter(), hoeher = ctx.createBiquadFilter(), warm = ctx.createBiquadFilter();
    tief.type = 'highpass'; tief.frequency.value = 55; hoch.type = hoeher.type = 'lowpass'; hoch.frequency.value = 3400; hoch.Q.value = 0.3; hoeher.frequency.value = 5200; hoeher.Q.value = 0.3; warm.type = 'peaking'; warm.frequency.value = 320; warm.gain.value = 1; warm.Q.value = 0.7;
    this.vorrang.connect(tief).connect(hoch).connect(hoeher).connect(warm).connect(this.musikregler).connect(ausgang);
    this.effektregler.connect(ausgang);
    // Beide Regler sind zu, bis die Einstellungen da sind.
    this.musikregler.gain.value = this.effektregler.gain.value = 0;
    const saal = this.raum(this.vorrang, 2.1);
    this.podien = [0, 1, 2].map(() => { const blende = ctx.createGain(), hall = ctx.createGain(); blende.gain.value = hall.gain.value = 0; blende.connect(this.vorrang); hall.connect(saal); return { blende, hall, kapelle: new Instrumente(ctx, blende, hall) }; });
    this.geraete = new Instrumente(ctx, this.effektregler, this.raum(this.effektregler, 1.5));
    this.macher = new Geraeuschmacher(this.geraete, this.w);
    this.schichten = this.legeSchichten();
  }

  private raum(ziel: AudioNode, nachhall: number): ConvolverNode {
    const { ctx } = this, raum = ctx.createConvolver(), lang = Math.floor(ctx.sampleRate * nachhall), p = ctx.createBuffer(2, lang, ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = p.getChannelData(k), w = wuerfelAb(k + 5);
      let glatt = 0;
      // Der Raum schluckt die Höhen zuerst, deshalb wird das Rauschen nach hinten dumpfer.
      for (let n = 0; n < lang; n++) { const t = n / lang; glatt += (w() * 2 - 1 - glatt) * (0.55 - 0.47 * t); d[n] = n < 260 ? 0 : glatt * Math.exp(-5.6 * t); }
    }
    raum.buffer = p; raum.connect(ziel);
    return raum;
  }

  /** Fünf Rauschschichten laufen immer und werden nur lauter oder leiser. */
  private legeSchichten(): Record<Schicht, GainNode> {
    const { ctx } = this, tief = ctx.createBiquadFilter();
    // Wenig Tiefbass wie bei der Kapelle. Sonst läge bei Wind und Werken fast die halbe Kraft dort, wo kaum ein Lautsprecher etwas wiedergibt.
    tief.type = 'highpass'; tief.frequency.value = 55; tief.connect(this.effektregler);
    let nr = 0;
    const schicht = (stimmen: { art: BiquadFilterType; hertz: number; q: number; laut: number; takt: number; tiefe: number }[]): GainNode => {
      const g = ctx.createGain();
      g.gain.value = 0; g.connect(tief);
      stimmen.forEach(({ art, hertz, q, laut, takt, tiefe }, i) => {
        const r = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), t = ctx.createGain(), p = ctx.createStereoPanner();
        r.buffer = this.geraete.rauschen; r.loop = true; r.loopStart = SCHLEIFE;
        // Jede Stimme läuft etwas anders schnell, damit sich ihre Schleifen nie an derselben Stelle treffen.
        r.playbackRate.value = 0.8 + nr++ * 0.033;
        f.type = art; f.frequency.value = hertz; f.Q.value = q; v.gain.value = laut; l.frequency.value = takt; t.gain.value = laut * tiefe; p.pan.value = stimmen.length > 1 ? (i / (stimmen.length - 1) - 0.5) * 1.2 : 0;
        l.connect(t).connect(v.gain); r.connect(f).connect(v).connect(p).connect(g);
        r.start(0, 0.1 + nr * 0.53); l.start();
      });
      return g;
    };
    return {
      wind: schicht([{ art: 'lowpass', hertz: 340, q: 0.6, laut: 0.3, takt: 0.07, tiefe: 0.5 }, { art: 'bandpass', hertz: 620, q: 1.4, laut: 0.12, takt: 0.11, tiefe: 0.8 }]),
      stadt: schicht([{ art: 'bandpass', hertz: 210, q: 0.6, laut: 0.4, takt: 0.13, tiefe: 0.3 }, { art: 'bandpass', hertz: 700, q: 1.2, laut: 0.07, takt: 0.31, tiefe: 0.7 }]),
      werke: schicht([{ art: 'lowpass', hertz: 150, q: 1, laut: 0.75, takt: 1.7, tiefe: 0.55 }, { art: 'bandpass', hertz: 1500, q: 2.4, laut: 0.07, takt: 1.7, tiefe: 0.95 }]),
      // Stimmengewirr: Rauschen in den Tonlagen menschlicher Vokale, jede Lage murmelt in ihrem eigenen Takt.
      menge: schicht([{ art: 'bandpass', hertz: 480, q: 4, laut: 0.9, takt: 2.9, tiefe: 0.8 }, { art: 'bandpass', hertz: 760, q: 5, laut: 0.8, takt: 3.7, tiefe: 0.85 }, { art: 'bandpass', hertz: 1150, q: 5, laut: 0.5, takt: 4.3, tiefe: 0.9 }, { art: 'bandpass', hertz: 330, q: 4, laut: 0.8, takt: 2.3, tiefe: 0.7 }]),
      // Dieselmotor, der stampft, und Ketten, die darüber klappern
      panzer: schicht([{ art: 'bandpass', hertz: 95, q: 3, laut: 1.5, takt: 11, tiefe: 0.8 }, { art: 'bandpass', hertz: 190, q: 3, laut: 0.9, takt: 11.7, tiefe: 0.6 }, { art: 'bandpass', hertz: 820, q: 2.2, laut: 0.12, takt: 6.3, tiefe: 0.95 }]),
    };
  }

  stelle(musik: Lautstaerke, geraeusche: Lautstaerke, weise: Spielweise = 'normal'): void {
    const t = this.ctx.currentTime;
    this.an = { musik: musik > 0, geraeusche: geraeusche > 0 };
    // Wer mehr Musik will, wartet nicht erst die alte lange Stille ab.
    if (weise !== this.weise) { this.weise = weise; this.frei = Math.min(this.frei, t + this.programm.stille('aufbau', weise)); }
    this.musikregler.gain.setTargetAtTime(PEGEL[musik] * 0.6, t, 0.08);
    this.effektregler.gain.setTargetAtTime(PEGEL[geraeusche] * 1.2, t, 0.08);
  }

  /* ---------- Geräusche ---------- */

  /** Dasselbe Geräusch klingt nicht doppelt, wenn zwei Anlässe zusammenfallen, und wird leiser, wenn es oft kommt. `fern` geht von 0 bis 1. */
  spiele(was: Geraeusch, { wann = this.ctx.currentTime + 0.01, laut = 1, seite = 0, fern = 0 } = {}): void {
    const { wann: vorher, oft } = this.zuletzt.get(was) ?? { wann: -99, oft: 0 };
    if (wann - vorher < (ABSTAND[was] ?? 0.25)) return;
    const gewohnt = oft * Math.exp((vorher - wann) / GEWOEHNUNG);
    this.zuletzt.set(was, { wann, oft: gewohnt + 1 });
    this.macher.spiele(was, wann, LAUT[was] * laut * (0.92 + this.w() * 0.16) / (1 + Math.min(4, gewohnt) * 0.22), seite, fern);
    const weg = VORRANG[was];
    if (weg) { this.vorrang.gain.setTargetAtTime(was === 'eilmeldung' ? 0.5 : 0.12, wann, 0.12); this.vorrang.gain.setTargetAtTime(1, wann + weg, 0.7); }
  }

  /** Die Umgebung ändert sich weich, wenn die Kamera fährt. */
  umgib(u: Umgebung): void {
    this.umfeld = u;
    const t = this.ctx.currentTime, laut: Record<Schicht, number> = { wind: u.wind * 0.22, stadt: u.stadt * 0.2, werke: u.werke * 0.22, menge: u.menge * 0.3, panzer: u.panzer * 0.3 };
    for (const k of Object.keys(laut) as Schicht[]) this.schichten[k].gain.setTargetAtTime(laut[k], t, 0.6);
  }

  private streue(bis: number): void {
    const { umfeld: u, w } = this, faellig = (k: keyof typeof this.naechstes, abstand: number, tu: (t: number) => void) => {
      if (u[k] < 0.04) { this.naechstes[k] = 0; return; }
      if (!this.naechstes[k]) this.naechstes[k] = bis + w() * abstand;
      while (this.naechstes[k] < bis) { tu(this.naechstes[k]); this.naechstes[k] += abstand * (0.5 + w()); }
    };
    // Seltener, als man denkt: Was alle zwei Sekunden kommt, hört man nach zehn Minuten nur noch als Störung.
    faellig('voegel', 6.5 - u.voegel * 2.5, t => this.vogel(t, u.voegel));
    faellig('grillen', 2.4, t => this.grille(t, u.grillen));
    faellig('bau', 9 - u.bau * 3, t => this.macher.spiele('hammer', t, 0.06 + u.bau * 0.06, w() * 1.4 - 0.7, 0.35));
  }
  private pfeife(t: number, laut: number, seite: number, toene: [number, number, number, number][]): void {
    const { ctx } = this, o = ctx.createOscillator(), g = ctx.createGain(), p = this.geraete.weg(1, seite, 0.5);
    g.gain.setValueAtTime(0, t);
    for (const [ab, dauer, von, nach] of toene) { o.frequency.setValueAtTime(von, t + ab); o.frequency.exponentialRampToValueAtTime(nach, t + ab + dauer); g.gain.setTargetAtTime(laut, t + ab, 0.008); g.gain.setTargetAtTime(0, t + ab + dauer * 0.8, 0.012); }
    o.connect(g).connect(p); o.start(t); o.stop(t + toene.at(-1)![0] + toene.at(-1)![1] + 0.1);
  }
  private vogel(t: number, laut: number): void {
    const { w } = this, f = 1800 + w() * 1500, n = 2 + Math.floor(w() * 4), kurz = 0.05 + w() * 0.07;
    this.pfeife(t, (0.01 + w() * 0.014) * laut, w() * 1.6 - 0.8, Array.from({ length: n }, (_, k) => [k * kurz * 1.7, kurz, f * (1 + (k % 2) * 0.12), f * (w() < 0.5 ? 1.22 : 0.84)] as [number, number, number, number]));
  }
  private grille(t: number, laut: number): void { this.pfeife(t, 0.006 * laut, this.w() * 1.2 - 0.6, Array.from({ length: 5 }, (_, k) => [k * 0.06, 0.035, 3300, 3350] as [number, number, number, number])); }

  /* ---------- Musik ---------- */

  /** null lässt die Kapelle schweigen. Was gespielt wird, entscheidet das Programm. */
  wuensche(lage: Lage | null): void { this.wunsch = lage; }
  /** Eine andere Partie: Was zu ernst für sie ist, blendet aus, statt den Teil zu Ende zu spielen. */
  fangNeuAn(lage: Lage): void { this.wunsch = lage; if (this.heft && ernster(lage, this.heft.lage) && !passt(this.heft.schreiber.name, lage)) this.blendeAus(this.heft, this.ctx.currentTime); }
  get spielt(): Stueckname | null { return this.heft?.schreiber.name ?? null; }

  /** Läuft mehrmals in der Sekunde und plant Noten und kleine Geräusche ein Stück voraus. */
  plane(bis = this.ctx.currentTime + VORAUS): void {
    const jetzt = this.ctx.currentTime, { wunsch, heft } = this;
    if (this.an.geraeusche) this.streue(bis);
    if (!this.an.musik) return;
    if (heft && wunsch && passt(heft.schreiber.name, wunsch)) heft.lage = wunsch;
    else if (heft && (!wunsch || eilt(heft.lage, wunsch))) this.blendeAus(heft, jetzt);
    else if (!heft && wunsch && this.stand && weckt(this.stand, wunsch)) this.frei = Math.min(this.frei, jetzt + 2);
    this.stand = wunsch ?? this.stand;
    if (this.alt) { this.schreibe(this.alt.heft, Math.min(bis, this.alt.bis), jetzt); if (jetzt > this.alt.bis) this.alt = null; }
    if (this.heft) this.schreibe(this.heft, bis, jetzt);
    else if (wunsch && this.frei < bis) this.beginne(wunsch, Math.max(this.frei, jetzt + 0.15));
  }

  private beginne(lage: Lage, wann: number): void {
    const name = this.programm.waehle(lage, wann, this.weise);
    if (!name) { this.frei = wann + NACHFRAGE; return; }
    const podium = this.podien[this.platz = (this.platz + 1) % this.podien.length];
    for (const g of [podium.blende.gain, podium.hall.gain]) { g.cancelScheduledValues(wann - 0.1); g.setTargetAtTime(stueck(name).laut, wann - 0.1, 0.03); }
    this.heft = { schreiber: new Schreiber(name, wuerfelAb(Math.floor(this.w() * 2 ** 31))), nr: 0, zeit: wann, lage, podium };
  }
  /** Das Stück spielt leiser werdend weiter. Wird es ernster, setzt das nächste schon ein, bevor es ganz weg ist. Sonst kommt erst einmal Stille. */
  private blendeAus(heft: Heft, jetzt: number): void {
    for (const g of [heft.podium.blende.gain, heft.podium.hall.gain]) { g.cancelScheduledValues(jetzt); g.setTargetAtTime(0, jetzt, BLENDE / 4); }
    this.alt = { heft, bis: jetzt + BLENDE };
    this.heft = null;
    this.frei = jetzt + BLENDE + (this.wunsch && !ernster(this.wunsch, heft.lage) ? -UEBERLAPPT : this.programm.stille(this.wunsch ?? heft.lage, this.weise));
  }

  private schreibe(heft: Heft, bis: number, jetzt: number): void {
    const { schreiber, podium: { kapelle } } = heft, { schlaege } = stueck(schreiber.name);
    if (heft.zeit < jetzt) heft.zeit = jetzt + 0.1;
    // Ein Stück, das ausblendet, kann dabei zu Ende gehen.
    while (heft.zeit < bis && heft.nr < schreiber.laenge) {
      const lang = schreiber.sekunden(heft.nr), viertel = lang / schlaege;
      // Menschen spielen nie ganz genau. Ein paar Tausendstel reichen.
      for (const n of schreiber.takt(heft.nr)) kapelle.spiele(n.stimme, n.ton, Math.max(jetzt, heft.zeit + n.schlag * viertel + this.w() * 0.011), n.dauer * viertel, n.kraft);
      heft.zeit += lang;
      // Hat sich die Lage beruhigt, hört das Stück am Ende des Teils auf und springt zum Schlusstakt.
      heft.nr = this.heft === heft && this.wunsch && ernster(this.wunsch, heft.lage) && schreiber.teilende(heft.nr) ? schreiber.laenge - 1 : heft.nr + 1;
      if (heft.nr < schreiber.laenge) continue;
      if (this.heft === heft) { this.heft = null; this.frei = heft.zeit + this.programm.stille(this.wunsch ?? heft.lage, this.weise); }
      return;
    }
  }
}
type Schicht = 'wind' | 'stadt' | 'werke' | 'menge' | 'panzer';
