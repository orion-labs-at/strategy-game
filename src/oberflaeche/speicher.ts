import { FELDZUGSTAND } from '../feldzugsicht';
import { STANDFASSUNG, WAHL, type Ergebnis, type Spiel } from '../schnittstelle';

/** Vier Plätze füllt das Spiel selbst: alle paar Monate, ein Jahr und einen Monat vor jeder Wahl, und einer gehört allein dem Feldzug aus dem Menü. Drei gehören dem Spieler. */
export const PLAETZE = ['auto', 'wahl', 'jahr', 'feldzug', '1', '2', '3'] as const;
export type Platz = (typeof PLAETZE)[number];
export const PLATZNAME: Record<Platz, string> = { auto: 'Automatisch', wahl: 'Vor der Wahl', jahr: 'Ein Jahr vor der Wahl', feldzug: 'Feldzug 1954', 1: 'Platz 1', 2: 'Platz 2', 3: 'Platz 3' };
export const EIGENE = ['1', '2', '3'] as const;
/** Der mitgelieferte Feldzug schreibt nur auf seinen Platz. So überschreibt er nie die Partie, die der Spieler selbst begonnen hat. */
export const imFeldzug = (startwert: number): boolean => startwert === FELDZUGSTAND.startwert;
export const selbsttaetig = (platz: 'auto' | 'wahl', startwert: number): Platz => imFeldzug(startwert) ? 'feldzug' : platz;

export interface Eintrag {
  spieldatum: string;
  /** Fehlt bei Ständen aus Etappe 2 */
  staat?: string;
  einwohner: number;
  startwert: number;
  /** Spielmonat ab Beginn der Partie */
  monat?: number;
  /** Echte Uhrzeit des Speicherns als Zahl */
  gespeichert: number;
}
/** Was auf einem Platz liegt. Stände aus einer älteren Fassung des Spiels lassen sich nicht mehr öffnen. */
export type Platzzustand = 'leer' | 'gut' | 'alt' | 'kaputt';

/** Passt auf `window.localStorage`. Tests reichen eine eigene Ablage herein. */
export type Ablage = Pick<Storage, 'getItem' | 'setItem'>;

const name = (p: Platz) => `eiserne-jahre:stand:${p}`;

/** Gibt einen Fehlertext zurück oder null, wenn alles geklappt hat. */
export function speichere(platz: Platz, spiel: Spiel, ablage?: Ablage): string | null {
  const l = spiel.lage(), kopf: Eintrag = { spieldatum: l.zeit.datum, staat: l.staat.name, einwohner: Math.floor(l.staat.einwohner), startwert: l.startwert, monat: l.zeit.monat, gespeichert: Date.now() };
  try {
    (ablage ?? localStorage).setItem(name(platz), JSON.stringify({ kopf, stand: spiel.speichern() }));
    return null;
  } catch {
    return 'Speichern hat nicht geklappt. Der Browser erlaubt es nicht oder sein Speicher ist voll.';
  }
}

export function eintrag(platz: Platz, ablage?: Ablage): Eintrag | null {
  try {
    const kopf = JSON.parse((ablage ?? localStorage).getItem(name(platz)) ?? 'null')?.kopf;
    return kopf && typeof kopf.gespeichert === 'number' ? kopf : null;
  } catch {
    return null;
  }
}

export function platzzustand(platz: Platz, ablage?: Ablage): Platzzustand {
  let roh: string | null;
  try { roh = (ablage ?? localStorage).getItem(name(platz)); } catch { return 'leer'; }
  if (!roh) return 'leer';
  if (!eintrag(platz, ablage)) return 'kaputt';
  // Die Fassung steht im Stand ganz vorn. So muss dafür niemand den ganzen Stand auspacken.
  return Number(/"stand":"\{\\"version\\":(\d+)/.exec(roh)?.[1]) === STANDFASSUNG ? 'gut' : 'alt';
}

/** Lädt in das laufende Spiel. Schlägt es fehl, läuft die bisherige Partie weiter. */
export function lade(platz: Platz, spiel: Spiel, ablage?: Ablage): Ergebnis {
  let stand: string;
  try {
    const roh = (ablage ?? localStorage).getItem(name(platz));
    if (!roh) return { ok: false, grund: 'Dieser Speicherplatz ist leer.' };
    stand = JSON.parse(roh).stand;
  } catch {
    return { ok: false, grund: 'Der Spielstand ist beschädigt und lässt sich nicht lesen.' };
  }
  return spiel.laden(stand);
}

/** Der jüngste Stand, der sich öffnen lässt. Die eigene Partie geht vor: Zum Feldzug führt im Menü sein eigener Knopf. */
export const neuesterPlatz = (ablage?: Ablage): Platz | null =>
  PLAETZE.filter(p => platzzustand(p, ablage) === 'gut').sort((a, b) => Number(a === 'feldzug') - Number(b === 'feldzug') || eintrag(b, ablage)!.gespeichert - eintrag(a, ablage)!.gespeichert)[0] ?? null;

/** Der jüngste selbst angelegte Stand derselben Partie, der vor diesem Monat liegt. Von dort lässt sich eine Niederlage noch abwenden. */
export const rettung = (startwert: number, monat: number, ablage?: Ablage): { platz: Platz; eintrag: Eintrag } | null =>
  (['wahl', 'auto', 'jahr', 'feldzug'] as const).filter(p => platzzustand(p, ablage) === 'gut').map(platz => ({ platz, eintrag: eintrag(platz, ablage)! }))
    .filter(x => x.eintrag.startwert === startwert && (x.eintrag.monat ?? monat) < monat).sort((a, b) => b.eintrag.monat! - a.eintrag.monat!)[0] ?? null;

/** Wer klar verloren hat, holt das in einem Monat nicht auf. Dann führt der Stand ein Jahr vor dieser Wahl weiter. */
export function jahrDavor(startwert: number, monat: number, ablage?: Ablage): { platz: Platz; eintrag: Eintrag } | null {
  const e = platzzustand('jahr', ablage) === 'gut' ? eintrag('jahr', ablage) : null;
  return e && e.startwert === startwert && e.monat === monat - WAHL.rueckstandAb ? { platz: 'jahr', eintrag: e } : null;
}

/** Wohin der automatische Stand kommt, bevor eine neue Partie ihn überschreibt: ein freier Platz, `null` wenn nichts zu retten ist, `voll` wenn alles belegt ist. */
export function freierEigener(ablage?: Ablage): Platz | 'voll' | null {
  const auto = platzzustand('auto', ablage) === 'gut' ? eintrag('auto', ablage)! : null;
  if (!auto || EIGENE.some(p => { const e = eintrag(p, ablage); return e?.startwert === auto.startwert && e.gespeichert >= auto.gespeichert; })) return null;
  return EIGENE.find(p => platzzustand(p, ablage) === 'leer') ?? 'voll';
}

/** Hebt den automatischen Stand auf einem freien eigenen Platz auf. */
export function hebeAuf(ablage?: Ablage): void {
  const ziel = freierEigener(ablage);
  // Schon der Griff nach localStorage kann scheitern, wenn der Browser das Speichern verbietet. Deshalb steht er mit im try.
  if (ziel && ziel !== 'voll') try { const ort = ablage ?? localStorage; ort.setItem(name(ziel), ort.getItem(name('auto'))!); } catch { /* dann bleibt er eben nur auf dem automatischen Platz */ }
}
