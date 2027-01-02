import type { Kuriosbild } from '../ansicht/kurioses';
import { ganzerText, KURIOSLISTE, KURIOSTEXTE, kurioswerte, type Kuriositaet, type Kuriosort, type Kuriosum, type Kurioszeile, type Spiel, type Umzug } from '../schnittstelle';
import { liesZettel, schreibZettel } from './einstellungen';

/** Je Fund eine Zahl, in der jeder Text sein Bit hat: 1 = der erste, 2 = der zweite, 3 = beide. Die Reihenfolge ist die der Funde. */
export type Funde = Partial<Record<Kuriosum, number>>;
/** Was gerade zu lesen ist. Der Zusatz kommt nur beim allerersten Fund. */
export interface Spruch { text: string; zusatz: string }
export interface Albumseite { name: Kuriosum; titel: string; wahr: boolean; texte: string[]; kern: string }

const ZETTEL = 'kuriositaeten';
const zeile = (k: Pick<Kuriositaet, 'name' | 'nr'>): Kurioszeile => kurioswerte(k.name).texte[k.nr];
const alle = (name: Kuriosum): number => (1 << kurioswerte(name).texte.length) - 1;

/** Was im Browser steht, kann jeder ändern. Es zählt nur, was es wirklich gibt. */
export function liesFunde(roh: unknown): Funde {
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return {};
  return Object.fromEntries(Object.entries(roh).flatMap(([name, n]) => {
    const gut = KURIOSLISTE.includes(name as Kuriosum) && Number.isInteger(n) ? (n as number) & alle(name as Kuriosum) : 0;
    return gut > 0 ? [[name, gut]] : [];
  }));
}

/** Das Album, der neueste Fund zuerst. Ohne Fund gibt es keins. */
export function album(funde: Funde): { seiten: Albumseite[]; schluss: string } | null {
  const namen = (Object.keys(funde) as Kuriosum[]).reverse();
  if (!namen.length) return null;
  return {
    seiten: namen.map(name => { const { titel, wahr, album: kern, texte } = kurioswerte(name); return { name, titel, wahr, kern, texte: texte.filter((_, i) => funde[name]! >> i & 1).map(ganzerText) }; }),
    schluss: KURIOSLISTE.every(n => funde[n] === alle(n)) ? KURIOSTEXTE.fertig : KURIOSTEXTE.mehr,
  };
}

/** Was der Wächter vom Leitstand braucht */
export interface Blick {
  readonly spiel: Pick<Spiel, 'kuriositaeten' | 'umzug' | 'kuriosstand'>;
  /** Der Schalter „Satire“ blendet Fundstücke, Spuren und Umzüge aus. Die Easter Eggs bleiben, und was gefunden ist, klebt weiter im Album. */
  readonly einstellungen: { readonly satire: boolean };
  readonly karte: { readonly stand: number };
  readonly lage: { readonly zeit: { readonly monat: number }; readonly gebaeude: readonly { readonly bau?: unknown }[] };
  readonly auswahl: number;
  readonly schwebt: number;
  readonly bauTyp: unknown;
  readonly stimmung: boolean;
}

/** Wacht über Easter Eggs, Fundstücke, Spuren und Umzüge: was gerade gilt, was schon gefunden ist und was nach einem Klick zu lesen ist. Den Spielstand fasst er nie an. */
export class Kurioses {
  funde: Funde = liesFunde(liesZettel<unknown>(ZETTEL, null));
  /** Für die Karte. Entsteht nur neu, wenn sich etwas ändert. */
  bilder: readonly Kuriosbild[] = [];
  /** Wer gerade durch die Straßen zieht. Dasselbe Objekt, solange sich nichts ändert */
  umzug: Umzug | null = null;
  private liste: readonly Kuriositaet[] = [];
  private fuer = '';
  /** Klicks je Ei und je Haus. Nur für diese Sitzung und diese Partie */
  private readonly klicks = new Map<string, number>();
  private feldspruch: Spruch & { feld: number } | null = null;
  private hausspruch: Spruch & { nr: number } | null = null;
  private readonly blaetter = new Map<Kuriosort, Spruch & { k: Kuriositaet }>();
  /** Zusatz unter dem letzten Ausschnitt, bis zum Umblättern */
  private darunter = '';

  constructor(private readonly l: Blick) {}

  /** Neue oder geladene Partie. Die Funde bleiben. */
  vergiss(): void {
    this.klicks.clear();
    this.feldspruch = this.hausspruch = null;
    this.schliesse();
    this.fuer = '';
    this.aktualisiere();
  }

  /** Läuft mit den Anzeigen. Gerechnet wird nur, wenn Monat, Karte, Gebäude, Akte oder Schalter andere sind. */
  aktualisiere(): void {
    const { zeit, gebaeude } = this.l.lage, fuer = `${zeit.monat}:${this.l.karte.stand}:${gebaeude.length}:${gebaeude.filter(g => g.bau).length}:${this.l.spiel.kuriosstand()}:${this.l.einstellungen.satire}`;
    if (fuer !== this.fuer) this.lies(fuer);
    // Karte zu oder ein anderes Haus: Die Zeile war einmal da, ab jetzt steht sie im Album.
    if (this.hausspruch?.nr !== this.l.auswahl) this.hausspruch = null;
  }

  private lies(fuer = this.fuer): readonly Kuriositaet[] {
    this.fuer = fuer;
    const { satire } = this.l.einstellungen;
    this.liste = this.l.spiel.kuriositaeten().filter(k => satire || !k.satire);
    this.umzug = satire ? this.l.spiel.umzug() : null;
    this.male();
    return this.liste;
  }
  private male(): void { this.bilder = this.liste.filter(k => k.feld >= 0).map(k => ({ name: k.name, feld: k.feld, haus: k.haeuser[0] ?? 0, klicks: this.klicks.get(k.name) ?? 0, fertig: this.klicks.has(k.name) && this.kennt(k) })); }

  /** Beim Bauen und in der Stimmungskarte schweigen alle. */
  private get schweigt(): boolean { return !!this.l.bauTyp || this.l.stimmung; }
  /** Hat die Maus ein Feld unter sich, auf dem etwas zu finden ist? */
  istHier(feld: number): boolean { return feld >= 0 && !this.schweigt && this.liste.some(k => k.feld === feld && !k.stumm); }
  /** Text am Zeiger. Er steht, bis die Maus das Feld verlässt. */
  amZeiger(): Spruch | null {
    if (this.feldspruch && (this.schweigt || this.feldspruch.feld !== this.l.schwebt)) this.feldspruch = null;
    return this.feldspruch;
  }
  /** Zeile in der Auskunft des gewählten Hauses */
  imHaus(nr: number): Spruch | null { return this.hausspruch?.nr === nr ? this.hausspruch : null; }

  /** Klick auf die Karte, `nr` ist das Haus auf dem Feld oder 0 */
  klicke(feld: number, nr: number): void {
    if (this.schweigt) return;
    if (nr) this.klickeHaus(nr); else this.klickeFeld(feld);
  }

  private klickeFeld(feld: number): void {
    const k = this.lies().find(x => x.wo === 'karte' && x.feld === feld && !x.stumm);
    this.feldspruch = null;
    if (!k) return;
    const { text, danach } = zeile(k), n = this.zaehle(k.name), folge = typeof text === 'string' ? { 1: k.text } : text, letzter = Math.max(...Object.keys(folge).map(Number));
    this.feldspruch = danach && this.kennt(k) ? { feld, text: danach, zusatz: '' } : { feld, text: folge[Math.min(n, letzter)] ?? String(n), zusatz: n >= letzter ? this.finde(k) : '' };
    this.male();
  }

  /** Wo etwas fehlt oder gebaut wird, steht das Haus gar nicht erst in der Liste. Dann zählt auch der Klick nicht. */
  private klickeHaus(nr: number): void {
    const da = this.lies().filter(k => k.haeuser.includes(nr));
    if (!da.length) return;
    const n = this.zaehle(`haus:${nr}`), k = da.find(x => n >= (zeile(x).nach ?? 1) && (zeile(x).steht || !this.kennt(x)));
    if (k && this.hausspruch?.nr !== nr) this.hausspruch = { nr, text: k.text, zusatz: this.finde(k) };
  }

  /** Zeile auf einem Blatt im Büro. Einmal gezeigt, bleibt sie bis zum Umblättern. */
  aufBlatt(wo: 'haushalt' | 'gesetze'): Spruch | null {
    const k = this.lies().find(x => x.wo === wo), da = this.blaetter.get(wo);
    if (da) return k || !zeile(da.k).solange ? da : null;
    if (!k || this.kennt(k)) return null;
    const neu = { k, text: k.text, zusatz: this.finde(k) };
    this.blaetter.set(wo, neu);
    return neu;
  }

  /** Ausschnitte unter „Vermischtes“. Sie hängen, solange sie gelten, und sind gefunden, sobald das Blatt offen liegt. */
  ausschnitte(): (Spruch & { schluessel: string })[] {
    const da = this.lies().filter(k => k.wo === 'vermischtes');
    for (const k of da) this.darunter = this.finde(k) || this.darunter;
    return da.map((k, i) => ({ schluessel: `${k.name}${k.nr}`, text: k.text, zusatz: i === da.length - 1 ? this.darunter : '' }));
  }

  /** Umgeblättert oder Büro verlassen */
  schliesse(): void { this.blaetter.clear(); this.darunter = ''; }

  private zaehle(was: string): number { const n = (this.klicks.get(was) ?? 0) + 1; this.klicks.set(was, n); return n; }
  private kennt = (k: Kuriositaet): boolean => !!((this.funde[k.name] ?? 0) >> k.nr & 1);
  /** Merkt sich den Fund. Zurück kommt der Zusatz, wenn es der allererste ist. */
  private finde(k: Kuriositaet): string {
    if (this.kennt(k)) return '';
    // Ein zweites Fenster kann inzwischen mehr gefunden haben. Nichts davon geht verloren.
    const da = liesFunde(liesZettel<unknown>(ZETTEL, null));
    for (const n of Object.keys(this.funde) as Kuriosum[]) da[n] = (da[n] ?? 0) | this.funde[n]!;
    const erster = !Object.keys(da).length;
    this.funde = { ...da, [k.name]: (da[k.name] ?? 0) | 1 << k.nr };
    schreibZettel(ZETTEL, this.funde);
    return erster ? KURIOSTEXTE.erster : '';
  }
}
