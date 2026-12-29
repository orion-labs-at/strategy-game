/**
 * Die Noten der Hintergrundmusik, ganz ohne Browser. Themen sind ausgeschrieben, Begleitung und Soli entstehen Takt für Takt.
 * Gleiche Würfelzahl, gleiche Musik. Mit dem Spielstand hat das nichts zu tun.
 */
export type Stimme = 'klavier' | 'vibraphon' | 'bass' | 'trompete' | 'klarinette' | 'posaune' | 'streicher' | 'besen' | 'wisch' | 'becken' | 'hihat' | 'pauke';
/** `schlag` zählt im Takt ab 0, `ton` ist die übliche Notennummer mit 60 = c', `kraft` geht von 0 bis 1. */
export interface Note { stimme: Stimme; schlag: number; dauer: number; ton: number; kraft: number }
export type Stueckname = 'aufbau' | 'nacht' | 'sorge' | 'krise';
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
  m: { griff: [3, 7, 12], akkordtoene: [0, 3, 7], leiter: [0, 2, 3, 5, 7, 8, 10] },
  dur: { griff: [4, 7, 12], akkordtoene: [0, 4, 7], leiter: [0, 2, 4, 6, 7, 9, 11] },
};
const HALBTON: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Liest etwa `Bbmaj7`. B ist hier das internationale B, also das deutsche H. */
export function akkord(name: string): Akkord {
  const [, buchstabe, vorzeichen, art] = /^([A-G])([b#]?)(.*)$/.exec(name)!;
  return { grund: (HALBTON[buchstabe] + (vorzeichen === 'b' ? 11 : vorzeichen === '#' ? 1 : 0)) % 12, ...ARTEN[art || 'dur'] };
}
/** Liest etwa `Bb4` als Notennummer */
export function tonhoehe(name: string): number {
  const [, buchstabe, vorzeichen, oktave] = /^([A-G])([b#]?)(\d)$/.exec(name)!;
  return HALBTON[buchstabe] + (vorzeichen === 'b' ? -1 : vorzeichen === '#' ? 1 : 0) + (Number(oktave) + 1) * 12;
}

/* ---------- Themen ---------- */

/** Takte sind mit | getrennt. Melodie: Ton:Schläge, r ist eine Pause. */
const takte = (text: string): string[][] => text.split('|').map(t => t.trim().split(/\s+/));
interface Teil { akkorde: string[][]; melodie: string[][] }
const teil = (akkorde: string, melodie: string): Teil => ({ akkorde: takte(akkorde), melodie: takte(melodie) });

const AUFBAU = {
  A: teil('Fmaj7 | Dm7 | Gm7 | C7 | Am7 | D7 | Gm7 C7 | F6',
    'A4:1.5 C5:.5 E5:1 C5:1 | F5:2.5 E5:.5 D5:1 | Bb4:1.5 D5:.5 F5:1 D5:1 | E5:3 r:1 | C5:1.5 E5:.5 G5:1 E5:1 | F#5:2 D5:1 C5:1 | Bb4:1 D5:1 G5:1 E5:1 | F5:3 r:1'),
  E: teil('Fmaj7 | Dm7 | Gm7 | C7 | Am7 | D7 | Gm7 C7 | F6',
    'A4:1.5 C5:.5 E5:1 C5:1 | F5:2.5 E5:.5 D5:1 | Bb4:1.5 D5:.5 F5:1 D5:1 | E5:3 r:1 | C5:1.5 E5:.5 G5:1 E5:1 | F#5:2 D5:1 C5:1 | Bb4:1 D5:1 E5:1 G4:1 | F4:3 r:1'),
  B: teil('Bbmaj7 | Bbm6 | Am7 | D7 | G7 | G7 | Gm7 | C7',
    'D5:3 F5:1 | Db5:3 F5:1 | C5:2 E5:1 G5:1 | F#5:1.5 E5:.5 D5:2 | B4:1 D5:1 F5:1 A5:1 | G5:3 r:1 | F5:1.5 D5:.5 Bb4:1 G4:1 | Bb4:1 C5:1 D5:1 E5:1'),
};
const SORGE = {
  A: teil('Dm6 | Bb7 | Em7b5 | A7b9 | Dm6 | Gm7 | Em7b5 A7b9 | Dm6',
    'r:1 D5:1 F5:1 E5:1 | D5:3 r:1 | r:1 G4:1 Bb4:1 A4:1 | C#5:3 r:1 | r:1 D5:1 F5:1 A5:1 | G5:2 F5:1 D5:1 | E5:1.5 D5:.5 C#5:1 E4:1 | D5:3 r:1'),
  B: teil('Gm6 | Gm6 | Dm6 | Dm6 | Bb7 | Bb7 | Em7b5 | A7b9',
    'D5:1.5 Bb4:.5 G4:2 | r:1 Bb4:1 D5:1 E5:1 | F5:1.5 D5:.5 A4:2 | r:1 A4:1 D5:1 F5:1 | Ab5:1.5 F5:.5 D5:2 | F5:2 D5:1 Bb4:1 | G5:1 E5:1 D5:1 Bb4:1 | C#5:3 r:1'),
};
const KRISE = {
  A: teil('Cm | Cm | Ab | Ab | Fm | Fm | G7b9 | G7b9',
    'C4:3 Eb4:1 | D4:4 | Eb4:3 C4:1 | Ab3:4 | F4:3 Ab4:1 | G4:4 | F4:2 D4:2 | B3:4'),
  B: teil('Ab | Ab | Bb7 | Bb7 | Cm | Cm | G7b9 | G7b9',
    'Eb4:3 Ab4:1 | G4:2 Eb4:2 | F4:3 Bb4:1 | Ab4:2 F4:2 | G4:3 C5:1 | Bb4:2 G4:2 | Ab4:2 F4:2 | G4:4'),
};

export interface Stueck {
  /** Schläge je Minute */
  tempo: number;
  /** Wohin die zweite Achtel rutscht. 0.5 ist gerade, 0.66 ist Triole. */
  swing: number;
  teile: readonly Teil[];
  /** Wer in welchem Durchgang die Melodie hat. `solo` heißt: frei über die Akkorde. */
  runden: readonly { fuehrt: Stimme; solo?: boolean; streicher?: boolean; gehend?: boolean; schlagzeug: 0 | 1 | 2 }[];
}
export const STUECKE: Record<Stueckname, Stueck> = {
  aufbau: {
    tempo: 104, swing: 0.64, teile: [AUFBAU.A, AUFBAU.A, AUFBAU.B, AUFBAU.E],
    runden: [
      { fuehrt: 'vibraphon', schlagzeug: 1 },
      { fuehrt: 'klarinette', solo: true, gehend: true, schlagzeug: 2 },
      { fuehrt: 'trompete', streicher: true, schlagzeug: 1 },
      { fuehrt: 'klavier', solo: true, gehend: true, schlagzeug: 2 },
    ],
  },
  nacht: { tempo: 66, swing: 0.62, teile: [AUFBAU.A, AUFBAU.B, AUFBAU.E], runden: [{ fuehrt: 'klavier', schlagzeug: 0 }, { fuehrt: 'vibraphon', streicher: true, schlagzeug: 0 }] },
  sorge: { tempo: 78, swing: 0.6, teile: [SORGE.A, SORGE.B, SORGE.A], runden: [{ fuehrt: 'klarinette', schlagzeug: 1 }, { fuehrt: 'trompete', streicher: true, schlagzeug: 1 }, { fuehrt: 'vibraphon', solo: true, schlagzeug: 1 }] },
  krise: { tempo: 58, swing: 0.5, teile: [KRISE.A, KRISE.B], runden: [{ fuehrt: 'klarinette', streicher: true, schlagzeug: 0 }, { fuehrt: 'posaune', streicher: true, schlagzeug: 0 }] },
};
export const takteImStueck = (name: Stueckname): number => STUECKE[name].teile.length * 8 * STUECKE[name].runden.length;

/* ---------- Begleitung ---------- */

/** Klaviergriffe, die sich von Akkord zu Akkord so wenig wie möglich bewegen */
export function griffZu(a: Akkord, vorher: readonly number[] | null): number[] {
  let bester: number[] = [], wenigste = Infinity;
  for (let drehung = 0; drehung < a.griff.length; drehung++) for (const tief of [48, 60]) {
    const g = a.griff.map((_, i) => (a.grund + a.griff[(i + drehung) % a.griff.length]) % 12).reduce<number[]>((liste, klasse) => { let t = tief + klasse; while (liste.length && t <= liste.at(-1)!) t += 12; return [...liste, t]; }, []);
    if (g[0] < 50 || g.at(-1)! > 74) continue;
    const mitte = g.reduce((n, t) => n + t, 0) / g.length, weg = (vorher ? g.reduce((n, t, i) => n + Math.abs(t - (vorher[i] ?? vorher.at(-1)!)), 0) : 0) + Math.abs(mitte - 62) * 0.8;
    if (weg < wenigste) { wenigste = weg; bester = g; }
  }
  return bester;
}
const naechster = (klasse: number, bei: number, von: number, bis: number): number => {
  let t = bei - ((bei - klasse) % 12 + 12) % 12;
  if (bei - t > 6) t += 12;
  while (t < von) t += 12;
  while (t > bis) t -= 12;
  return t;
};
const RHYTHMEN: readonly (readonly [number, number])[][] = [
  [[0, 1.4], [2.5, 0.4]], [[1, 0.4], [2.5, 1.2]], [[0.5, 0.4], [2, 1.5]], [[1.5, 1.2], [3, 0.4]], [[0, 0.4], [1.5, 1.8]], [[1, 1.6]],
];
const UMFANG: Partial<Record<Stimme, [number, number]>> = { klarinette: [62, 84], klavier: [67, 88], vibraphon: [65, 84], trompete: [62, 80] };

type Rhythmus = readonly (readonly [schlag: number, dauer: number])[];
const EINFAELLE: readonly Rhythmus[] = [
  [[0, 0.5], [0.5, 0.5], [1, 1], [2.5, 0.5], [3, 0.8]], [[0.5, 0.5], [1, 0.5], [1.5, 1], [2.5, 1.2]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1.5]],
  [[1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 1]], [[0, 0.5], [0.5, 1], [1.5, 0.5], [2, 1.5]], [[0.5, 1], [1.5, 1], [2.5, 0.5], [3, 1]],
];
const ANTWORTEN: readonly Rhythmus[] = [
  [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]], [[0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
];
const SCHLUESSE: readonly Rhythmus[] = [[[0, 2.2]], [[0, 0.5], [0.5, 1.8]], [[0, 1], [1.5, 1.6]]];
/** Schritte auf der Leiter, vom Anfangston aus gezählt */
const BOEGEN: readonly (readonly number[])[] = [[0, 2, 4, 3, 1], [0, 1, -1, 0, 2, 4, 2, 0], [4, 2, 0, 1, -1], [0, -1, 1, 4, 3], [2, 3, 2, 0, -2, -1, 0, 2], [0, 2, 1, 3, 2, 4, 3, 5], [3, 5, 4, 2, 0, 1, 2]];
const reihe = (grund: number, klassen: readonly number[], von: number, bis: number): number[] => { const gut = new Set(klassen.map(k => (grund + k) % 12)); return Array.from({ length: bis - von + 1 }, (_, i) => von + i).filter(t => gut.has(t % 12)); };
const naheBei = (liste: readonly number[], ziel: number): number => liste.reduce((a, b) => Math.abs(b - ziel) < Math.abs(a - ziel) ? b : a);

/** Schreibt ein Stück Takt für Takt. Der Zustand reicht nur bis zum letzten Griff, Basston und Soloton. */
export class Schreiber {
  private griff: number[] | null = null;
  private basston = 38;
  private solo = 74;
  private einfall: { rhythmus: Rhythmus; bogen: readonly number[] } = { rhythmus: EINFAELLE[0], bogen: BOEGEN[0] };
  private rhythmus = -1;
  constructor(readonly name: Stueckname, private readonly w: Wuerfel) {}

  takt(nr: number): Note[] {
    const s = STUECKE[this.name], lang = s.teile.length * 8, runde = s.runden[Math.floor(nr / lang) % s.runden.length], im = nr % lang, t = s.teile[Math.floor(im / 8)], i = im % 8;
    const akkorde = t.akkorde[i].map(akkord), breite = 4 / akkorde.length, danach = akkord((t.akkorde[i + 1] ?? s.teile[(Math.floor(im / 8) + 1) % s.teile.length].akkorde[0])[0]);
    const noten: Note[] = [], setze = (stimme: Stimme, schlag: number, dauer: number, ton: number, kraft: number) => { noten.push({ stimme, schlag, dauer, ton, kraft: Math.min(1, kraft * (0.92 + this.w() * 0.16)) }); };
    akkorde.forEach((a, k) => {
      const ab = k * breite, folgt = akkorde[k + 1] ?? danach;
      this.griff = griffZu(a, this.griff);
      if (this.name === 'krise') this.krise(a, ab, breite, i, setze);
      else { this.bass(a, folgt, ab, breite, !!runde.gehend, setze); this.klavier(ab, breite, runde.fuehrt === 'klavier' && !runde.solo, setze); }
      if (runde.streicher) for (const ton of this.griff) setze('streicher', ab, breite, this.name === 'krise' ? ton - 12 : ton + 12, 0.5);
    });
    if (runde.solo) this.improvisiere(runde.fuehrt, akkorde, breite, im, setze);
    else {
      let schlag = 0;
      for (const n of t.melodie[i]) {
        const [name, laenge] = n.split(':'), dauer = Number(laenge);
        if (name !== 'r') setze(runde.fuehrt, schlag, dauer * 0.94, tonhoehe(name) - (runde.fuehrt === 'posaune' ? 12 : 0), schlag % 2 ? 0.66 : 0.76);
        schlag += dauer;
      }
    }
    this.schlagzeug(runde.schlagzeug, im, setze);
    return noten.map(n => ({ ...n, schlag: Math.floor(n.schlag) + (n.schlag % 1 === 0.5 ? s.swing : n.schlag % 1) }));
  }

  private bass(a: Akkord, folgt: Akkord, ab: number, breite: number, gehend: boolean, setze: Setzer): void {
    const grund = naechster(a.grund, this.basston, 29, 46), quinte = naechster((a.grund + a.akkordtoene[2]) % 12, grund + 3, 29, 48), ziel = naechster(folgt.grund, grund, 29, 46);
    if (!gehend || breite < 4) {
      setze('bass', ab, 1.7, grund, 0.8);
      if (breite === 4) { setze('bass', 2, 1.7, quinte, 0.7); if (this.w() < 0.3) setze('bass', 3.5, 0.45, ziel + (this.w() < 0.5 ? 1 : -1), 0.55); }
      this.basston = grund;
      return;
    }
    const terz = naechster((a.grund + a.akkordtoene[1]) % 12, grund + 2, 29, 48);
    [grund, ...(this.w() < 0.5 ? [terz, quinte] : [quinte, terz]), ziel + (this.w() < 0.6 ? -1 : 1)].forEach((ton, k) => setze('bass', k, 0.92, ton, k % 2 ? 0.72 : 0.8));
    this.basston = ziel;
  }

  private klavier(ab: number, breite: number, allein: boolean, setze: Setzer): void {
    const griff = this.griff!;
    // Führt das Klavier selbst, liegt der Griff ruhig unter der Melodie und rollt ein wenig.
    if (allein || this.name === 'nacht') { griff.forEach((t, k) => setze('klavier', ab + k * 0.06, breite * 0.95, t - (allein && t > 64 ? 12 : 0), 0.36)); return; }
    if (breite < 4) { for (const t of griff) setze('klavier', ab, 1.2, t, 0.42); return; }
    let r = Math.floor(this.w() * RHYTHMEN.length);
    if (r === this.rhythmus) r = (r + 1) % RHYTHMEN.length;
    this.rhythmus = r;
    for (const [schlag, dauer] of RHYTHMEN[r]) for (const t of griff) setze('klavier', schlag, dauer, t, 0.42);
  }

  private krise(a: Akkord, ab: number, breite: number, i: number, setze: Setzer): void {
    const tief = naechster(a.grund, 36, 30, 42);
    setze('bass', ab, breite * 0.9, tief, 0.75);
    setze('pauke', ab, 2, naechster(a.grund, 43, 38, 49), 0.6);
    if (i % 2) { setze('pauke', 3, 1, 43, 0.34); setze('pauke', 3.5, 1, 43, 0.44); }
    if (i % 4 === 3) for (let k = 0; k < 8; k++) setze('besen', 2 + k * 0.25, 0.2, 0, 0.14 + k * 0.04);
    if (i % 2 === 0) for (const t of this.griff!) setze('klavier', ab, breite, t - 12, 0.3);
  }

  /**
   * Vier Takte erzählen einen Satz: ein Einfall, derselbe Einfall über dem nächsten Akkord, eine längere Antwort, ein Schlusston und Luft holen.
   * Auf den schweren Schlägen steht immer ein Akkordton, dazwischen darf ein Halbton darauf zulaufen.
   */
  private improvisiere(stimme: Stimme, akkorde: Akkord[], breite: number, im: number, setze: Setzer): void {
    const { w } = this, [von, bis] = UMFANG[stimme]!, satz = im % 4, nimm = <T>(liste: readonly T[]): T => liste[Math.floor(w() * liste.length)];
    if (satz === 0) this.einfall = { rhythmus: nimm(EINFAELLE), bogen: nimm(BOEGEN) };
    const { rhythmus, bogen } = satz === 2 ? { rhythmus: nimm(ANTWORTEN), bogen: nimm(BOEGEN) } : satz === 3 ? { rhythmus: nimm(SCHLUESSE), bogen: [1, 0, 0] } : this.einfall;
    // Der Anfangston wandert zur Mitte zurück, sonst klettert ein Solo aus seinem Umfang.
    const mitte = (von + bis) / 2, anker = this.solo + (mitte - this.solo) * 0.35 + (satz === 2 ? (this.solo > mitte ? -4 : 5) : w() * 4 - 2);
    rhythmus.forEach(([schlag, dauer], k) => {
      const a = akkorde[Math.min(akkorde.length - 1, Math.floor(schlag / breite))], stufen = reihe(a.grund, a.leiter, von, bis), ab = naheBei(stufen, anker);
      let ton = stufen[Math.max(0, Math.min(stufen.length - 1, stufen.indexOf(ab) + bogen[k % bogen.length]))];
      if (schlag % 1 === 0 || dauer >= 1) ton = naheBei(reihe(a.grund, a.akkordtoene, von, bis), ton);
      else if (w() < 0.22 && rhythmus[k + 1]) ton = Math.max(von, ton - 1);
      if (ton === this.solo && k && schlag % 1) ton = naheBei(stufen.filter(t => t !== ton), ton + (w() < 0.5 ? 1 : -1));
      this.solo = ton;
      setze(stimme, schlag, dauer * (dauer > 1 ? 0.95 : 0.86), ton, schlag % 1 ? 0.7 : 0.6);
    });
  }

  private schlagzeug(viel: 0 | 1 | 2, im: number, setze: Setzer): void {
    if (!viel) return;
    for (const s of [0, 1, 2, 3]) setze('wisch', s, 0.9, 0, 0.3);
    for (const s of [1, 3]) { setze('besen', s, 0.2, 0, 0.36); setze('hihat', s, 0.1, 0, 0.3); }
    if (viel === 2) for (const s of [0, 1, 1.5, 2, 3, 3.5]) setze('becken', s, 1, 0, s % 1 ? 0.24 : 0.34);
    if (im % 8 === 7) for (const s of [2.5, 3.5]) setze('besen', s, 0.2, 0, 0.3);
  }
}
type Setzer = (stimme: Stimme, schlag: number, dauer: number, ton: number, kraft: number) => void;
