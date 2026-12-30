/**
 * Macht aus den Stücken in `stuecke.ts` Noten, ganz ohne Browser. Melodien sind ausgeschrieben, Begleitung und Soli entstehen Takt für Takt.
 * Gleiche Würfelzahl, gleiche Musik. Mit dem Spielstand hat das nichts zu tun.
 */
import { stueck, type Satz, type Stimme, type Stueck, type Stueckname, type Teil } from './stuecke';

/** `schlag` zählt im Takt ab 0, `ton` ist die übliche Notennummer mit 60 = c', `kraft` geht von 0 bis 1. */
export interface Note { stimme: Stimme; schlag: number; dauer: number; ton: number; kraft: number }
export type Wuerfel = () => number;

export function wuerfelAb(start: number): Wuerfel {
  let a = start >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- Akkorde ---------- */

export interface Akkord { grund: number; /** Töne der Begleitung über dem Grundton, der selbst dem Bass gehört */ griff: readonly number[]; akkordtoene: readonly number[]; leiter: readonly number[] }
const ARTEN: Record<string, Omit<Akkord, 'grund'>> = {
  maj7: { griff: [4, 7, 11, 14], akkordtoene: [0, 4, 7, 11], leiter: [0, 2, 4, 5, 7, 9, 11] },
  '6': { griff: [4, 7, 9, 14], akkordtoene: [0, 4, 7, 9], leiter: [0, 2, 4, 5, 7, 9, 11] },
  m7: { griff: [3, 7, 10, 14], akkordtoene: [0, 3, 7, 10], leiter: [0, 2, 3, 5, 7, 9, 10] },
  m6: { griff: [3, 7, 9, 14], akkordtoene: [0, 3, 7, 9], leiter: [0, 2, 3, 5, 7, 9, 11] },
  '7': { griff: [4, 9, 10, 14], akkordtoene: [0, 4, 7, 10], leiter: [0, 2, 4, 5, 7, 9, 10] },
  '7b9': { griff: [4, 7, 10, 13], akkordtoene: [0, 4, 7, 10], leiter: [0, 1, 4, 5, 7, 8, 10] },
  m7b5: { griff: [3, 6, 10, 12], akkordtoene: [0, 3, 6, 10], leiter: [0, 1, 3, 5, 6, 8, 10] },
  dim7: { griff: [3, 6, 9, 12], akkordtoene: [0, 3, 6, 9], leiter: [0, 2, 3, 5, 6, 8, 9, 11] },
  m: { griff: [3, 7, 12], akkordtoene: [0, 3, 7], leiter: [0, 2, 3, 5, 7, 8, 10] },
  dur: { griff: [4, 7, 12], akkordtoene: [0, 4, 7], leiter: [0, 2, 4, 6, 7, 9, 11] },
};
const HALBTON: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Liest etwa `Bbmaj7` und setzt es um `versatz` Halbtöne um. B ist hier das internationale B, also das deutsche H. */
export function akkord(name: string, versatz = 0): Akkord {
  const [, buchstabe, vorzeichen, art] = /^([A-G])([b#]?)(.*)$/.exec(name)!;
  return { grund: (HALBTON[buchstabe] + (vorzeichen === 'b' ? 11 : vorzeichen === '#' ? 1 : 0) + versatz + 12) % 12, ...ARTEN[art || 'dur'] };
}
/** Liest etwa `Bb4` als Notennummer */
export function tonhoehe(name: string): number {
  const [, buchstabe, vorzeichen, oktave] = /^([A-G])([b#]?)(\d)$/.exec(name)!;
  return HALBTON[buchstabe] + (vorzeichen === 'b' ? -1 : vorzeichen === '#' ? 1 : 0) + (Number(oktave) + 1) * 12;
}

/** Klaviergriffe, die sich von Akkord zu Akkord so wenig wie möglich bewegen */
export function griffZu(a: Akkord, vorher: readonly number[] | null): number[] {
  let bester: number[] = [], wenigste = Infinity;
  for (let drehung = 0; drehung < a.griff.length; drehung++) for (const tief of [48, 60]) {
    const g = a.griff.map((_, i) => (a.grund + a.griff[(i + drehung) % a.griff.length]) % 12).reduce<number[]>((liste, klasse) => { let t = tief + klasse; while (liste.length && t <= liste.at(-1)!) t += 12; return [...liste, t]; }, []);
    if (g[0] < 50 || g.at(-1)! > 74) continue;
    const mitte = g.reduce((n, t) => n + t, 0) / g.length, weg = (vorher ? g.reduce((n, t, i) => n + Math.abs(t - (vorher[i] ?? vorher.at(-1)!)), 0) : 0) + Math.abs(mitte - 61) * 0.8;
    if (weg < wenigste) { wenigste = weg; bester = g; }
  }
  return bester;
}
/** Lässt Töne weg, die einen Halbton neben der Melodie liegen. Zwei bleiben immer stehen. */
const reibt = (griff: readonly number[], melodie: readonly { ton: number }[]): readonly number[] => { const gut = griff.filter(t => !melodie.some(m => [1, 11].includes(((m.ton - t) % 12 + 12) % 12))); return gut.length > 1 ? gut : griff; };
const naechster = (klasse: number, bei: number, von: number, bis: number): number => {
  let t = bei - ((bei - klasse) % 12 + 12) % 12;
  if (bei - t > 6) t += 12;
  while (t < von) t += 12;
  while (t > bis) t -= 12;
  return t;
};
const reihe = (grund: number, klassen: readonly number[], von: number, bis: number): number[] => { const gut = new Set(klassen.map(k => (grund + k) % 12)); return Array.from({ length: bis - von + 1 }, (_, i) => von + i).filter(t => gut.has(t % 12)); };
const naheBei = (liste: readonly number[], ziel: number): number => liste.reduce((a, b) => Math.abs(b - ziel) < Math.abs(a - ziel) ? b : a);

/* ---------- Besetzung ---------- */

/** So weit reicht jedes Instrument, wenn es eine Melodie führt. Oben bleibt Luft, dort wird es schrill. */
export const UMFANG: Partial<Record<Stimme, readonly [number, number]>> = { klavier: [58, 84], vibraphon: [60, 84], gitarre: [50, 78], klarinette: [54, 82], fluegelhorn: [54, 79], posaune: [41, 66], cello: [43, 69], geigen: [58, 82] };
/** Um wie viele Halbtöne ein Stück höher oder tiefer gespielt wird */
const VERSATZ = [-2, -1, 0, 1, 2];
const VORSPIEL = 2;

type Rhythmus = readonly (readonly [schlag: number, dauer: number])[];
/** Griffe des Klaviers. Leere Takte gehören dazu, dann atmet die Begleitung. */
const RHYTHMEN: readonly Rhythmus[] = [[[0, 1.4], [2.5, 0.4]], [[1, 0.6], [2.5, 1.2]], [[0.5, 0.5], [2, 1.5]], [[1.5, 1.8]], [[0, 2.6]], [[1, 1.6]], []];
const EINFAELLE: readonly Rhythmus[] = [
  [[0, 1], [1, 0.5], [1.5, 1.5]], [[0.5, 0.5], [1, 0.5], [1.5, 1.5]], [[1, 0.5], [1.5, 0.5], [2, 1.5]], [[0, 0.5], [0.5, 1], [2, 1.5]], [[1, 1], [2.5, 0.5], [3, 0.8]],
];
const ANTWORTEN: readonly Rhythmus[] = [
  [[0, 0.5], [0.5, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 0.8]], [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.8]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.5]],
];
const SCHLUESSE: readonly Rhythmus[] = [[[0, 2.2]], [[0, 0.5], [0.5, 1.8]], [[0, 1], [1.5, 1.6]]];
/** Schritte auf der Leiter, vom Anfangston aus gezählt */
const BOEGEN: readonly (readonly number[])[] = [[0, 2, 4, 3, 1], [0, 1, -1, 0, 2, 1], [4, 2, 0, 1, -1], [0, -1, 1, 4, 3], [2, 3, 2, 0, -2, -1], [0, 2, 1, 3, 2, 4], [3, 5, 4, 2, 0, 1]];

/** Ein Takt der Aufführung. Vorspiel und Schlusstakt haben keine Melodie. */
interface Platz { teil: Teil; i: number; satz: readonly Satz[]; fuehrt: Stimme | null; solo: boolean; hoch: number; /** Der Teil war schon einmal dran. Dann darf die Melodie ein wenig anders fallen. */ wieder: boolean; schluss: boolean; kraft: number }
/** Was die Bausteine der Begleitung über ihren Takt wissen */
interface Lauf { akkorde: readonly Akkord[]; griffe: readonly (readonly number[])[]; folgt: Akkord; breite: number; schlaege: number; i: number; fuehrt: Stimme | null; setze: Setzer }
type Setzer = (stimme: Stimme, schlag: number, dauer: number, ton: number, kraft: number) => void;

/** Eine Aufführung eines Stücks. Der Würfel wählt vorher Tonart, Besetzung und Begleitung, dann entsteht Takt für Takt. */
export class Schreiber {
  readonly laenge: number;
  /** Halbtöne gegenüber der ausgeschriebenen Tonart */
  readonly versatz: number;
  private readonly s: Stueck;
  private readonly plan: Platz[] = [];
  private griff: number[] | null = null;
  private basston = 38;
  private solo = 72;
  private linie = 55;
  private einfall: { rhythmus: Rhythmus; bogen: readonly number[] } = { rhythmus: EINFAELLE[0], bogen: BOEGEN[0] };
  private rhythmus = -1;

  constructor(readonly name: Stueckname, private readonly w: Wuerfel) {
    const s = this.s = stueck(name), nimm = (text: string): string => { const l = text.split('|'); return l[Math.floor(w() * l.length)].trim(); }, da = new Set<string>();
    this.versatz = VERSATZ[Math.floor(w() * VERSATZ.length)];
    for (const r of s.runden) {
      const satz = nimm(r.satz).split(' ') as Satz[], fuehrt = r.fuehrt ? nimm(r.fuehrt) as Stimme : null, teile = [...r.teile].map(b => [b, s.teile[b]] as const), hoch = fuehrt && !r.solo ? this.oktave(fuehrt, teile.map(([, t]) => t)) : 0;
      for (const [b, teil] of teile) { teil.akkorde.forEach((_, i) => this.plan.push({ teil, i, satz, fuehrt, solo: !!r.solo, hoch, wieder: da.has(b), schluss: false, kraft: r.solo ? 0.85 : 1 })); da.add(b); }
    }
    const [erster] = this.plan, letzter = this.plan.at(-1)!;
    this.plan.unshift(...Array.from({ length: VORSPIEL }, (_, i) => ({ ...erster, i, fuehrt: null, solo: false, kraft: 0.7 + i * 0.12 })));
    this.plan.push({ ...letzter, teil: erster.teil, i: 0, fuehrt: null, solo: false, schluss: true, kraft: 0.8 });
    this.laenge = this.plan.length;
  }

  /** Oktave, in der das Instrument die Melodie bequem spielt */
  private oktave(stimme: Stimme, teile: readonly Teil[]): number {
    const toene = teile.flatMap(t => t.melodie.flat()).map(n => n.split(':')[0]).filter(n => n !== 'r').map(n => tonhoehe(n) + this.versatz), [von, bis] = UMFANG[stimme]!, tief = Math.min(...toene), hoch = Math.max(...toene);
    return [0, -12, -24, 12].reduce((a, b) => { const fehlt = (k: number) => Math.max(0, von - tief - k) + Math.max(0, hoch + k - bis); return fehlt(b) < fehlt(a) ? b : a; });
  }

  /** Sekunden, die dieser Takt dauert. Zum Schluss wird es breiter. */
  sekunden(nr: number): number { return this.s.schlaege * 60 / this.s.tempo * (nr === this.laenge - 1 ? 1.5 : nr === this.laenge - 2 ? 1.14 : nr === this.laenge - 3 ? 1.05 : 1); }
  /** Hier endet ein Teil. Wer früher aufhören will, tut es an so einer Stelle und spielt nur noch den Schlusstakt. */
  teilende(nr: number): boolean { return this.plan[nr + 1]?.i === 0; }

  takt(nr: number): Note[] {
    const { s, w } = this, p = this.plan[nr], { teil: t, i, fuehrt } = p, { schlaege } = s, namen = p.schluss ? t.akkorde[0].slice(0, 1) : t.akkorde[i], nach = this.plan[nr + 1];
    const akkorde = namen.map(n => akkord(n, this.versatz)), breite = schlaege / akkorde.length, folgt = nach ? akkord((nach.schluss ? nach.teil.akkorde[0] : nach.teil.akkorde[nach.i])[0], this.versatz) : akkorde[0];
    const noten: Note[] = [], setze: Setzer = (stimme, schlag, dauer, ton, kraft) => { noten.push({ stimme, schlag, dauer, ton, kraft: Math.min(1, kraft * p.kraft * (0.9 + w() * 0.2)) }); };
    const lange = p.solo || p.schluss || !fuehrt ? [] : this.lange(t.melodie[i]);
    const griffe = akkorde.map((a, k) => { const g = this.griff = griffZu(a, this.griff); return reibt(g, lange.filter(n => n.ab < (k + 1) * breite && n.ab + n.lang > k * breite)); }), lauf: Lauf = { akkorde, griffe, folgt, breite, schlaege, i, fuehrt: p.solo ? null : fuehrt, setze };
    if (p.schluss) this.schluss(lauf, p.satz);
    else {
      for (const b of p.satz) this[b](lauf);
      if (fuehrt && p.solo) this.improvisiere(fuehrt, lauf, nr);
      else if (fuehrt) this.melodie(fuehrt, t.melodie[i], p, setze);
    }
    return noten.map(n => ({ ...n, schlag: Math.floor(n.schlag) + (n.schlag % 1 === 0.5 ? s.swing : n.schlag % 1) }));
  }

  /** Die Töne der Melodie, die lange genug stehen, dass die Begleitung ihnen ausweichen muss */
  private lange(takt: readonly string[]): { ton: number; ab: number; lang: number }[] {
    let ab = 0;
    return takt.flatMap(n => { const [name, l] = n.split(':'), da = ab; ab += Number(l); return name === 'r' || Number(l) < 1 ? [] : [{ ton: tonhoehe(name) + this.versatz, ab: da, lang: Number(l) }]; });
  }
  /** Die Melodie steht fest. Beim zweiten Mal kommt ein langer Ton auch einmal später, oder eine kurze Note fällt weg. */
  private melodie(stimme: Stimme, takt: readonly string[], p: Platz, setze: Setzer): void {
    const noten: { ton: number; ab: number; lang: number }[] = [];
    let ab = 0;
    for (const n of takt) { const [name, l] = n.split(':'), lang = Number(l); if (name !== 'r') noten.push({ ton: tonhoehe(name) + this.versatz + p.hoch, ab, lang }); ab += lang; }
    const [erste] = noten, letzte = noten.at(-1), wurf = this.w();
    if (p.wieder && erste && letzte) {
      if (wurf < 0.22 && erste.lang >= 1.5) { erste.ab += 0.5; erste.lang -= 0.5; }
      else if (wurf < 0.4 && noten.length > 2 && letzte.lang <= 0.5) { noten.at(-2)!.lang += letzte.lang; noten.pop(); }
    }
    // Über vier Takte ein Bogen: leise herein, in der Mitte etwas mehr, leise hinaus. Die Gitarre zupft kräftiger, sonst geht sie unter.
    const bogen = [0.9, 1, 1, 0.92][p.i % 4] * (stimme === 'gitarre' ? 1.25 : 1);
    for (const n of noten) setze(stimme, n.ab, n.lang * 0.96, n.ton, (n.ab % 2 ? 0.58 : 0.66) * bogen);
  }

  /** Letzter Takt: ein Akkord, der ausklingt */
  private schluss({ griffe: [griff], akkorde: [a], setze, schlaege }: Lauf, satz: readonly Satz[]): void {
    const stimme: Stimme = satz.includes('zupf') || satz.includes('schrumm') ? 'gitarre' : 'klavier';
    setze('bass', 0, schlaege, naechster(a.grund, this.basston, 29, 46), 0.5);
    griff.forEach((t, k) => setze(stimme, k * 0.12, schlaege * 1.3, t, 0.32));
    if (satz.some(b => b === 'flaeche' || b === 'tief')) for (const t of griff) setze('streicher', 0, schlaege, t, 0.34);
  }

  /* ---------- Begleitung ---------- */

  private grund(a: Akkord): number { return this.basston = naechster(a.grund, this.basston, 29, 46); }
  private klopfe(stimme: Stimme, wann: readonly number[], dauer: number, kraft: number, setze: Setzer): void { for (const s of wann) setze(stimme, s, dauer, 0, kraft); }

  /** Ein Basston je Akkord */
  private lang({ akkorde, breite, setze }: Lauf): void { akkorde.forEach((a, k) => setze('bass', k * breite, breite * 0.96, this.grund(a), 0.62)); }
  /** Bass auf der Eins und in der Mitte, im Dreier nur auf der Eins */
  private zwei({ akkorde, folgt, breite, schlaege, i, setze }: Lauf): void {
    if (akkorde.length > 1) { akkorde.forEach((a, k) => setze('bass', k * breite, breite * 0.9, this.grund(a), 0.64)); return; }
    const [a] = akkorde, grund = this.grund(a), quinte = naechster((a.grund + a.akkordtoene[2]) % 12, grund + 3, 29, 48);
    if (schlaege === 3) { setze('bass', 0, 2.5, i % 2 && this.w() < 0.6 ? quinte : grund, 0.62); return; }
    setze('bass', 0, 1.8, grund, 0.66); setze('bass', 2, 1.7, quinte, 0.54);
    if (this.w() < 0.2) setze('bass', 3.5, 0.45, naechster(folgt.grund, grund, 30, 45) + (this.w() < 0.5 ? 1 : -1), 0.4);
  }
  /** Gehender Bass, nur im Vierer */
  private gehend(l: Lauf): void {
    if (l.breite < 4) { this.zwei(l); return; }
    const [a] = l.akkorde, grund = this.grund(a), quinte = naechster((a.grund + a.akkordtoene[2]) % 12, grund + 3, 29, 48), terz = naechster((a.grund + a.akkordtoene[1]) % 12, grund + 2, 29, 48), ziel = naechster(l.folgt.grund, grund, 30, 45);
    [grund, ...(this.w() < 0.5 ? [terz, quinte] : [quinte, terz]), ziel + (this.w() < 0.6 ? -1 : 1)].forEach((ton, k) => l.setze('bass', k, 0.92, ton, k % 2 ? 0.56 : 0.64));
    this.basston = ziel;
  }
  /** Klavier: kurze Griffe zwischen den Schlägen */
  private griffe({ griffe, breite, schlaege, setze }: Lauf): void {
    if (breite < 4) { griffe.forEach((g, k) => { for (const t of g) setze('klavier', k * breite + (schlaege === 3 ? 1 : 0), 1.2, t, 0.21); }); return; }
    let r = Math.floor(this.w() * RHYTHMEN.length);
    if (r === this.rhythmus) r = (r + 1) % RHYTHMEN.length;
    this.rhythmus = r;
    for (const [schlag, dauer] of RHYTHMEN[r]) for (const t of griffe[0]) setze('klavier', schlag, dauer, t, 0.21);
  }
  /** Ein gerollter Akkord, der liegen bleibt. Führt das Klavier selbst, bleibt er unter der Melodie. */
  private rollen({ griffe, akkorde, breite, fuehrt, setze }: Lauf): void {
    griffe.forEach((g, k) => { if (fuehrt === 'klavier') setze('klavier', k * breite, breite * 0.98, this.grund(akkorde[k]) + 12, 0.3); g.forEach((t, n) => setze('klavier', k * breite + 0.1 + n * 0.08, breite * 0.92, fuehrt === 'klavier' && t > 62 ? t - 12 : t, 0.24)); });
  }
  /** Linke Hand am Klavier: Grundton, dann einzelne Töne auf und ab, mal in Achteln, mal ruhiger */
  private brechung({ akkorde, breite, setze }: Lauf): void {
    akkorde.forEach((a, k) => {
      const tief = this.grund(a) + (this.basston < 36 ? 12 : 0), leiter = reihe(a.grund, a.akkordtoene, tief + 5, 64), weg = [0, 2, 3, 4, 3, 2, 1], halb = this.w() < 0.35 ? 1 : 0.5;
      setze('klavier', k * breite, breite * 0.98, tief, 0.36);
      for (let n = 0; (n + 1) * halb < breite; n++) { const ab = (n + 1) * halb; setze('klavier', k * breite + ab, Math.min(2, breite - ab), leiter[Math.min(leiter.length - 1, weg[n % weg.length])], 0.22 - (n % 2) * 0.03); }
    });
  }
  /** Gitarre: im Vierer jeder Schlag, im Dreier nur zwei und drei */
  private schrumm({ griffe, breite, schlaege, setze }: Lauf): void {
    for (let s = schlaege === 3 ? 1 : 0; s < schlaege; s++) griffe[Math.floor(s / breite)].slice(0, 3).forEach((t, n) => setze('gitarre', s + n * 0.02, schlaege === 3 ? 0.8 : 0.6, t, s % 2 ? 0.22 : 0.18));
  }
  /** Gitarre gezupft, Ton für Ton */
  private zupf({ griffe, breite, setze }: Lauf): void {
    griffe.forEach((g, k) => { const weg = this.w() < 0.5 ? [0, 2, 1, 3, 2, 1] : [0, 1, 2, 3, 1, 2]; for (let n = 0; n * 0.5 < breite; n++) if (n < 1 || n % 4 !== 3 || this.w() < 0.5) setze('gitarre', k * breite + n * 0.5, 1.4, g[weg[n % weg.length] % g.length], n ? 0.24 : 0.32); });
  }
  private flaeche({ griffe, breite, setze }: Lauf): void { griffe.forEach((g, k) => { for (const t of g) setze('streicher', k * breite, breite, t, 0.38); }); }
  /** Tiefe Streicher: Grundton und Quinte */
  private tief({ akkorde, breite, setze }: Lauf): void {
    akkorde.forEach((a, k) => { const g = naechster(a.grund, 41, 36, 48); setze('streicher', k * breite, breite, g, 0.5); setze('streicher', k * breite, breite, g + a.akkordtoene[2], 0.4); });
  }
  /** Zweite Stimme im Cello: Terz oder Septime, immer der nächste Weg. Führt das Cello, schweigt sie. */
  private gegen({ akkorde, breite, fuehrt, setze }: Lauf): void {
    if (fuehrt === 'cello') return;
    akkorde.forEach((a, k) => { this.linie = naheBei(reihe(a.grund, [a.akkordtoene[1], a.akkordtoene.at(-1)!], 47, 64), this.linie + (this.w() < 0.5 ? 1 : -1)); setze('cello', k * breite, breite * 0.97, this.linie, 0.34); });
  }
  /** Jeden zweiten Takt ein einzelner Ton im Vibraphon */
  private schimmer({ griffe, schlaege, i, setze }: Lauf): void { if (i % 2) setze('vibraphon', schlaege - 1.5, 1.4, griffe.at(-1)!.at(-1)! + 12, 0.17); }
  private feger({ schlaege, setze }: Lauf): void {
    this.klopfe('wisch', schlaege === 3 ? [0] : [0, 2], 0.9, 0.18, setze);
    this.klopfe('besen', schlaege === 3 ? [1, 2] : [1, 3], 0.2, 0.12, setze);
  }
  /** Ein Besen, der nur über das Fell streicht */
  private kreisen({ schlaege, setze }: Lauf): void { this.klopfe('wisch', schlaege === 3 ? [0] : [0, 2], 0.9, 0.2, setze); }
  /** Ferne Pauke, alle zwei Takte */
  private grollen({ akkorde: [a], i, setze }: Lauf): void { if (i % 2 === 0) setze('pauke', 0, 2, naechster(a.grund, 43, 38, 49), 0.42); }

  /* ---------- Gefecht ---------- */

  /** Kurze tiefe Striche in Achteln, betont in Gruppen von drei, drei und zwei. Manche fallen aus, sonst rattert es. */
  private puls({ akkorde: [a], i, setze }: Lauf): void {
    const tief = naechster(a.grund, 41, 36, 47), quinte = tief + a.akkordtoene[2];
    for (let n = 0; n < 8; n++) {
      const schwer = n === 0 || n === 3 || n === 6;
      if (!schwer && this.w() < 0.16) continue;
      setze('striche', n * 0.5, schwer ? 0.4 : 0.26, n === 6 ? quinte : n === 3 && i % 2 ? tief + a.akkordtoene[1] : tief, schwer ? 0.6 : 0.3);
      if (n === 0) setze('bass', 0, 1.4, naechster(a.grund, 34, 29, 40), 0.5);
    }
  }
  /** Klavier in rollenden Achteln, dazu tiefe Striche, die gegen den Dreier laufen */
  private wogen({ akkorde: [a], i, setze }: Lauf): void {
    const tief = naechster(a.grund, 41, 36, 47), q = a.akkordtoene[2];
    [0, q, 12, 12 + a.akkordtoene[1], 12, q].forEach((t, n) => setze('klavier', n * 0.5, 0.9, tief + t, n ? 0.22 : 0.34));
    for (const s of i % 2 ? [1] : [0, 2]) setze('striche', s, 0.6, tief, 0.5);
  }
  /** Zwei leise Paukenschläge wie ein Puls */
  private herz({ akkorde: [a], i, setze }: Lauf): void { if (i % 2) return; const t = naechster(a.grund, 43, 38, 49); setze('pauke', 0, 1, t, 0.4); setze('pauke', 0.5, 1, t, 0.26); }

  /* ---------- Soli ---------- */

  /**
   * Vier Takte erzählen einen Satz: ein Einfall, derselbe Einfall über dem nächsten Akkord, eine längere Antwort, ein Schlusston und Luft holen.
   * Auf den schweren Schlägen steht immer ein Akkordton, dazwischen darf ein Halbton darauf zulaufen.
   */
  private improvisiere(stimme: Stimme, { akkorde, breite, setze }: Lauf, nr: number): void {
    const { w } = this, [von, bis] = UMFANG[stimme]!, satz = (nr - VORSPIEL) % 4, nimm = <T>(liste: readonly T[]): T => liste[Math.floor(w() * liste.length)];
    if (satz === 0) this.einfall = { rhythmus: nimm(EINFAELLE), bogen: nimm(BOEGEN) };
    const { rhythmus, bogen } = satz === 2 ? { rhythmus: nimm(ANTWORTEN), bogen: nimm(BOEGEN) } : satz === 3 ? { rhythmus: nimm(SCHLUESSE), bogen: [1, 0, 0] } : this.einfall;
    // Der Anfangston wandert zur Mitte zurück, sonst klettert ein Solo aus seinem Umfang.
    const mitte = (von + bis) / 2, anker = this.solo + (mitte - this.solo) * 0.35 + (satz === 2 ? (this.solo > mitte ? -4 : 5) : w() * 4 - 2);
    rhythmus.forEach(([schlag, dauer], k) => {
      const a = akkorde[Math.min(akkorde.length - 1, Math.floor(schlag / breite))], stufen = reihe(a.grund, a.leiter, von, bis), ab = naheBei(stufen, anker);
      let ton = stufen[Math.max(0, Math.min(stufen.length - 1, stufen.indexOf(ab) + bogen[k % bogen.length]))];
      if (schlag % 1 === 0 || dauer >= 1) ton = naheBei(reihe(a.grund, a.akkordtoene, von, bis), ton);
      else if (w() < 0.15 && rhythmus[k + 1]) ton = Math.max(von, ton - 1);
      if (ton === this.solo && k && schlag % 1) ton = naheBei(stufen.filter(t => t !== ton), ton + (w() < 0.5 ? 1 : -1));
      this.solo = ton;
      setze(stimme, schlag, dauer * 0.95, ton, schlag % 1 ? 0.64 : 0.7);
    });
  }
}
