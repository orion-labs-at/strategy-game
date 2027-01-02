/** Was gerade klingen soll. Reine Entscheidungen ohne Tonausgabe, damit Tests sie prüfen können. */
import type { Ampelwert, Kernwert, Uebersicht } from '../schnittstelle';
import type { Geraeusch } from './geraeusche';
import type { Lage } from './stuecke';

type Staat = Pick<Uebersicht['staat'], 'hunger' | 'kaelte' | 'unruhe' | 'zustimmung' | 'wahlIn' | 'frei'>;

/** Wie schwer eine rote Ampel für die Musik wiegt. Fehlende Arbeit gehört 1950 zum Alltag, leere Teller nicht. */
const GEWICHT: Record<Kernwert, number> = { versorgung: 2, stimmung: 1, geld: 1, strom: 0.5, arbeit: 0.5 };
const SORGE_AB = 2, KRISE_AB = 4;

/** Die Musik folgt denselben Zeichen, die der Spieler in der Ampel sieht: ruhig, angespannt oder ernst. */
export function musikZu(s: Staat, ampel: readonly Pick<Ampelwert, 'wert' | 'zustand'>[], nacht: number): Lage {
  const wahlnot = !s.frei && s.wahlIn <= 3 && s.zustimmung < 50, druck = ampel.reduce((n, a) => n + (a.zustand === 'schlecht' ? GEWICHT[a.wert] : 0), 0);
  if (s.unruhe === 'umsturz' || s.unruhe === 'streik' || s.hunger > 0.25 || s.kaelte > 0.35 || druck >= KRISE_AB) return 'krise';
  if (s.unruhe === 'streikDroht' || wahlnot || druck >= SORGE_AB) return 'sorge';
  return nacht > 0.5 ? 'nacht' : 'aufbau';
}

/** Musik im Krieg. Kein Marsch: Es klingt nach Sorge, und im Kampf um eine Stadt nach Gefecht. */
export const musikImKrieg = (k: { wille: number; hauptBedroht: boolean; stadtkampf: boolean }): Lage => k.hauptBedroht || k.wille < 25 ? 'krise' : k.stadtkampf ? 'gefecht' : 'sorge';
/** Von allem, was gerade über Funk kommt, klingt nur das Wichtigste. Die Sirene heult höchstens einmal im Monat. */
export const klangZumFunk = (neu: readonly { wie: 'gut' | 'schlecht' | 'info'; alarm?: true }[], darfHeulen: boolean): Geraeusch | null =>
  !neu.length ? null : darfHeulen && neu.some(m => m.alarm) ? 'sirene' : neu.some(m => m.wie === 'schlecht') ? 'eilmeldung' : neu.some(m => m.wie === 'gut') ? 'fertig' : 'funk';

/** Lautstärken der Umgebung von 0 bis 1 */
export interface Umgebung { wind: number; voegel: number; grillen: number; stadt: number; werke: number; menge: number; bau: number; /** Motoren und Ketten im Gefecht */ panzer: number }
export const STILL: Umgebung = { wind: 0, voegel: 0, grillen: 0, stadt: 0, werke: 0, menge: 0, bau: 0, panzer: 0 };

const WERKSTAETTEN = new Set(['stahlwerk', 'fabrik', 'kraftwerk', 'flusskraftwerk', 'erzmine', 'zeche', 'oelfoerderung', 'steinbruch']);
/** So viele Demonstranten passen vor den Regierungssitz. Dann ist das Stimmengewirr am lautesten. */
const PLATZ_VOLL = 26;
/** Nah dran hört man Häuser und Baustellen, von weitem nur Wind. `leute` sind die Demonstranten, die gerade zu sehen sind. */
export function umgebungZu(l: Pick<Uebersicht, 'gebaeude' | 'zeit'>, blick: { x: number; y: number; entfernung: number; weite: number }, nacht: number, leute = 0): Umgebung {
  const reichweite = 4 + blick.entfernung * 0.28, nah = Math.max(0, 1 - blick.weite * 1.25), winter = [11, 0, 1].includes(l.zeit.monat % 12);
  let haeuser = 0, werke = 0, bau = 0, sitz = 0;
  for (const g of l.gebaeude) {
    const k = 1 - Math.hypot(g.x - blick.x, g.y - blick.y) / reichweite;
    if (k <= 0 || g.typ === 'ruine') continue;
    if (g.bau) { if (g.bau.fortschritt > 0) bau += k; continue; }
    if (g.typ === 'sitz') sitz = Math.max(sitz, k);
    if (WERKSTAETTEN.has(g.typ)) { if (!g.wartegrund) werke += k; } else haeuser += k;
  }
  const voll = (n: number, ab: number) => 1 - Math.exp(-n / ab), still = 1 - voll(haeuser + werke * 2, 9);
  return {
    wind: 0.25 + blick.weite * 0.6 + (winter ? 0.15 : 0),
    voegel: winter ? 0 : nah * (1 - nacht) * (0.35 + still * 0.65),
    grillen: winter ? 0 : nah * nacht * (0.3 + still * 0.7),
    stadt: nah * voll(haeuser, 6) * (1 - nacht * 0.65),
    werke: nah * voll(werke, 2.2),
    menge: nah * sitz * Math.min(1, leute / PLATZ_VOLL),
    bau: l.zeit.pause ? 0 : nah * voll(bau, 1.6),
    panzer: 0,
  };
}

/** Eine neue Meldung klingt nach ihrem Gewicht. Fertige Bauten haben ihre eigene Glocke. */
export function klangZurMeldung(m: Uebersicht['meldungen'][number]): Geraeusch {
  if (/\bfertig\.|hat sein altes Gesicht wieder\.|^\S+ ist neu\. /.test(m.text)) return 'fertig';
  if (/^(Streik|Bauernstreik) /.test(m.text)) return 'streik';
  if (/^Wahl gewonnen/.test(m.text)) return 'sieg';
  if (/^Wahl verloren/.test(m.text)) return 'niederlage';
  // Ein erledigter Vorwurf bekommt im Büro denselben Stempel.
  if (/^(Angenommen|Abgelehnt|Das zieht nicht mehr): |^Erledigt, bevor es jemand hören konnte: /.test(m.text)) return 'stempel';
  return m.art === 'warnung' ? 'eilmeldung' : 'fernschreiber';
}

/** Kommen mehrere Meldungen auf einmal, spricht nur die wichtigste. Sonst rattert es minutenlang. */
export const WICHTIG: readonly Geraeusch[] = ['sieg', 'niederlage', 'streik', 'eilmeldung', 'stempel', 'fertig', 'fernschreiber'];
export const wichtigstes = (liste: readonly Geraeusch[]): Geraeusch | null => WICHTIG.find(w => liste.includes(w)) ?? null;

/** Was ein Befehl des Spielers sofort hören lässt. Abgelehntes klingt dumpf, stille Befehle sind null. */
export function klangZumBefehl(art: string, ok: boolean): Geraeusch | null {
  if (!ok) return 'nein';
  if (art === 'bauen' || art === 'projekt' || art === 'grosswerk') return 'hammer';
  if (art === 'abreissen' || art === 'raeumeStadt') return 'schutt';
  if (['antrag', 'steuer', 'entscheide', 'schnapsidee', 'zusage', 'vertrag', 'antworte', 'staatsziel', 'versprechen', 'innenstadt', 'duell', 'ernenne', 'entlasse', 'stadtfrage'].includes(art)) return 'stempel';
  return ['leserbrief', 'auftrag', 'ministerfrage', 'akte'].includes(art) ? 'papier' : null;
}
