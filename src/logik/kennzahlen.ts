import { BETRIEB, TRAEGER, VOLK, WOHNEN } from '../werte/wirtschaft';
import { GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { STROM } from '../werte/regionen';
import { STAERKEREGEL, type Staerke } from '../werte/welt';
import { STARTJAHR } from '../werte/zeit';
import { STREITTEXTE } from '../werte/streittexte';
import { imBezirk } from '../werte/themen';
import { WAREN, type Mengen, type Ware } from '../werte/waren';
import { arbeitsweg, bezirkslage, bezirkVon, hausstufe, wegtempo, type Bezirkslage } from './bezirke';
import { kampfgebiet } from './krieg';
import { politikTempo, wirkung } from './politik';
import { streikt, streiktempo } from './stimmung';
import { strom } from './strom';
import type { Gebaeude, Partie, Staat } from './typen';
import { monat } from './zeit';

/* Reine Abfragen: Nichts hier verändert den Spielstand. */

export { monat };
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const datum = (m: number): string => `${MONATE[m % 12]} ${STARTJAHR + Math.floor(m / 12)}`;

export const eintraege = (m: Mengen): [Ware, number][] => Object.entries(m) as [Ware, number][];
export const gebaeudeVon = (p: Partie, staat: number): Gebaeude[] => Object.values(p.gebaeude).filter(g => g.staat === staat);

const TYPEN = Object.keys(GEBAEUDE) as GebaeudeTyp[];
/** Fertige Gebäude eines Typs, gezählt auf der Karte oder im Kern eines Bots */
export function anzahl(p: Partie, staat: number, typ: GebaeudeTyp): number {
  const { kern } = p.staaten[staat];
  return kern ? kern.haeuser[typ] : gebaeudeVon(p, staat).reduce((n, g) => n + (g.typ === typ && !g.bau ? 1 : 0), 0);
}
/** Alle Gebäude, die Unterhalt kosten. Baustellen zählen mit, Trümmer nicht. */
export function hauszahl(p: Partie, staat: number): number {
  const { kern } = p.staaten[staat];
  return kern ? TYPEN.reduce((n, t) => n + kern.haeuser[t], kern.bau.length) : gebaeudeVon(p, staat).reduce((n, g) => n + (g.typ === 'ruine' ? 0 : 1), 0);
}

/** Was ein Gebäude jetzt kostet. Das Gesetz zum Wohnungsbau macht neue Wohnhäuser billiger. */
export function baukosten(p: Partie, s: Staat, typ: GebaeudeTyp): { kosten: Mengen; geld: number } {
  const { kosten, geld } = gebaeudeWerte(typ), rabatt = typ === 'wohnhaus' ? wirkung(p, s, st => st.wohnhaus) : 0;
  return rabatt ? { kosten: Object.fromEntries(eintraege(kosten).map(([w, n]) => [w, Math.ceil(n * (1 - rabatt) - 1e-9)])), geld: Math.ceil(geld * (1 - rabatt) - 1e-9) } : { kosten, geld };
}

/* Landeswerte sind die Summe der Bezirke. */
const summe = (p: Partie, staat: number, f: (b: Bezirkslage) => number): number => bezirkslage(p, staat).reduce((n, b) => n + f(b), 0);
export const wohnraum = (p: Partie, staat: number): number => summe(p, staat, b => b.wohnraum);
export const stellen = (p: Partie, staat: number): number => summe(p, staat, b => b.stellen);
export const arbeitskraefte = (p: Partie, staat: number): number => summe(p, staat, b => b.kraefte);
/** Menschen mit Arbeit im eigenen Bezirk */
export const beschaeftigte = (p: Partie, staat: number): number => summe(p, staat, b => Math.min(b.kraefte, b.stellen));

/** Anteil der besetzten Stellen im ganzen Land, 0 bis 1 */
export function besetzung(p: Partie, staat: number, lage = bezirkslage(p, staat)): number {
  const n = lage.reduce((n, b) => n + b.stellen, 0);
  return n ? lage.reduce((n, b) => n + Math.min(b.kraefte, b.stellen), 0) / n : 1;
}

/** Arbeitstempo aller Betriebe eines Staates im Mittel: Personal mal Ernährungslage */
export const arbeitstempo = (p: Partie, staat: number): number =>
  besetzung(p, staat) * (1 - VOLK.hungerBremse * p.staaten[staat].hunger);

/** Für Gesetze, die nur Höfe oder nur die Industrie treffen */
export const betriebsart = (typ: Gebaeude['typ']): 'hof' | 'industrie' | 'andere' =>
  gebaeudeWerte(typ).standort?.quelle === 'gras' ? 'hof' : typ === 'stahlwerk' || typ === 'fabrik' ? 'industrie' : 'andere';

/** Faktor aus den Stärken eines Staates. Stufe 2 ist der Durchschnitt. */
export const staerke = (s: Staat, was: Staerke): number => 1 + (s.profil.staerken[was] - STAERKEREGEL.mittel) * STAERKEREGEL.jeStufe;
const VOM_LAND: readonly Ware[] = ['getreide', 'mehl', 'vieh', 'nahrung'];
export const staerkeFuer = (ware: Ware): Staerke => VOM_LAND.includes(ware) ? 'landwirtschaft' : ware === 'stahl' || ware === 'gueter' ? 'industrie' : 'rohstoffe';

/**
 * Arbeitstempo je Gebäudetyp: Hunger, Gesetze, Streik, Stärken, Strom und befristete Folgen von Ereignissen.
 * Für ein bestimmtes Gebäude zählen die Arbeiter seines Bezirks, ihr Arbeitsweg und ein Streik dort, sonst der Schnitt des Landes.
 */
export function tempoVon(p: Partie, staat: number): (typ: GebaeudeTyp, g?: Gebaeude) => number {
  const s = p.staaten[staat], m = monat(p), sonder = s.sonder.reduce((n, x) => n + (x.bis > m ? x.mehr : 0), 1);
  const bezirke = bezirkslage(p, staat), schnitt = besetzung(p, staat, bezirke), grund = (1 - VOLK.hungerBremse * s.hunger) * Math.max(0.2, sonder), { deckung } = strom(p, staat);
  const je = { hof: politikTempo(p, s, 'hof'), industrie: politikTempo(p, s, 'industrie'), andere: politikTempo(p, s, 'andere') };
  const volk = Math.max(1, s.einwohner), ruhe = s.bezirke.some(b => streikt(b, m)), im = (art: ReturnType<typeof betriebsart>) => s.bezirke.reduce((n, b) => n + b.einwohner * streiktempo(b, m, art), 0) / volk;
  const kampf = kampfgebiet(p);
  return (typ, g) => {
    if (g && kampf(g.feld)) return 0;
    const nr = g ? bezirkVon(p, g.feld) : 0, art = betriebsart(typ), streik = !ruhe ? 1 : g ? streiktempo(s.bezirke[nr], m, art) : im(art);
    const personal = (g ? bezirke[nr].besetzung * wegtempo(arbeitsweg(p, g)) : schnitt) * streik;
    const ausgang = gebaeudeWerte(typ).betrieb?.ausgang, ware = ausgang && (Object.keys(ausgang)[0] as Ware | undefined);
    return personal * grund * je[art] * (ware ? staerke(s, staerkeFuer(ware)) : 1) * (STROM.verbrauch[typ] ? deckung : 1);
  };
}

/** Tatsächliches Tempo eines Betriebs samt Standort */
export const betriebstempo = (p: Partie, g: Gebaeude): number => tempoVon(p, g.staat)(g.typ, g) * g.ertrag;

/** Sekunden, die der Träger eines Betriebs für Hin- und Rückweg braucht */
export const rundweg = (g: Pick<Gebaeude, 'pfad'>): number => (2 * Math.max(0, g.pfad.length - 1)) / TRAEGER.tempo;

export const passtInAusgang = (g: Gebaeude): boolean => {
  const b = gebaeudeWerte(g.typ).betrieb;
  return !b || eintraege(b.ausgang).every(([w, n]) => (g.ausgang[w] ?? 0) + n <= n * BETRIEB.ausgangGaenge);
};

export const fehlendeRohstoffe = (g: Gebaeude): Ware[] => {
  const b = gebaeudeWerte(g.typ).betrieb;
  return b?.eingang ? eintraege(b.eingang).filter(([w, n]) => (g.eingang[w] ?? 0) < n).map(([w]) => w) : [];
};

export const warenText = (waren: Ware[]): string => waren.map(w => WAREN[w].name).join(' und ');
export const ladungText = (last: { ware: Ware; menge: number }[]): string =>
  last.map(l => `${l.menge} ${WAREN[l.ware].name}`).join(' und ');

export interface Lage {
  text: string;
  art: 'gut' | 'warten' | 'problem';
  /** Die Ware, an der es hängt. Nur bei einem Problem. */
  fehlt?: Ware;
}

/** Was viele Gebäude eines Staates gemeinsam betrifft. Einmal rechnen, dann für alle verwenden. */
export interface Umfeld { bezirke: Bezirkslage[]; deckung: number }
export const umfeld = (p: Partie, staat: number): Umfeld => ({ bezirke: bezirkslage(p, staat), deckung: strom(p, staat).deckung });

/** Sagt in einem Satz, was ein Gebäude gerade tut oder woran es hängt. */
export function lage(p: Partie, g: Gebaeude, u = umfeld(p, g.staat)): Lage {
  const werte = gebaeudeWerte(g.typ), s = p.staaten[g.staat];
  if (g.bau) {
    const anteil = g.bau.zeit / werte.bauzeit, material = g.bau.geliefert / g.bau.gesamt;
    return anteil >= material
      ? { text: 'Wartet auf Baumaterial', art: 'warten' }
      : { text: `Im Bau: ${Math.floor(anteil * 100)} %`, art: 'gut' };
  }
  if (kampfgebiet(p)(g.feld)) return { text: STREITTEXTE.still, art: 'problem' };
  if (werte.raeumen) return { text: `Räumen kostet ${werte.raeumen.geld} Geld und bringt ${warenText(Object.keys(werte.raeumen.bringt) as Ware[])}`, art: 'warten' };
  if (g.typ === 'wohnhaus') return wohnlage(s, g, u.deckung);
  if (!werte.betrieb) return { text: 'In Betrieb', art: 'gut' };
  if (streiktempo(s.bezirke[bezirkVon(p, g.feld)], monat(p), betriebsart(g.typ)) < 0.5) return { text: `Steht still: Streik ${imBezirk(s.bezirke[bezirkVon(p, g.feld)].name)}`, art: 'problem' };
  if (u.bezirke[bezirkVon(p, g.feld)].besetzung <= 0) return { text: 'Steht still: Es fehlen Arbeitskräfte', art: 'problem' };
  if (!g.imGang) {
    if (!passtInAusgang(g)) return { text: 'Steht still: Der Träger kommt nicht hinterher', art: 'problem' };
    const fehlt = fehlendeRohstoffe(g);
    if (fehlt.length) {
      const leer = fehlt.filter(w => s.vorrat[w] < 1);
      return leer.length
        ? { text: `Steht still: Es fehlt ${warenText(leer)}`, art: 'problem', fehlt: leer[0] }
        : { text: `Wartet auf ${warenText(fehlt)}, Träger ist unterwegs`, art: 'warten' };
    }
  }
  return { text: 'Arbeitet', art: 'gut' };
}

/** Not zuerst, sonst die Stufe und was bis zur nächsten fehlt */
function wohnlage(s: Staat, g: Gebaeude, deckung: number): Lage {
  if (s.hunger > 0) return { text: 'Hier wird gehungert: Es fehlt Nahrung', art: 'problem', fehlt: 'nahrung' };
  if (s.kaelte > 0) return { text: 'Hier wird gefroren: Es fehlt Kohle', art: 'problem', fehlt: 'kohle' };
  const stufe = g.stufe ?? 1, { name } = hausstufe(g);
  const verfall = (g.guete ?? 0) < 0 && wohnmangel(s, deckung, stufe, true);
  if (verfall) return { text: `${name}: Es ${verfall}, das Haus verfällt`, art: 'warten' };
  if (stufe === WOHNEN.stufen.length) return { text: `${name}: Besser wohnt niemand`, art: 'gut' };
  const fehlt = wohnmangel(s, deckung, stufe + 1), prozent = (n: number): number => Math.floor(n * 100), ab = WOHNEN.stufen[stufe].gueterAb;
  if (fehlt && s.politik.gueter < ab) return { text: `${name}: Für ein besseres Haus fehlen Güter. ${prozent(s.politik.gueter)} von 100 gewünschten sind da, nötig sind ${prozent(ab)}`, art: 'gut' };
  return { text: fehlt ? `${name}: Für ein besseres Haus ${fehlt}` : `${name}: Wird bald ausgebaut`, art: 'gut' };
}

/** Was für eine Wohnstufe fehlt, etwa „fehlt Strom“, oder null. Für den Aufstieg ist mehr nötig als zum Halten. */
export function wohnmangel(s: Staat, deckung: number, stufe: number, halten = false): string | null {
  if (s.hunger > 0) return 'fehlt Nahrung';
  if (s.kaelte > 0) return 'fehlt Kohle';
  if (stufe >= 2 && s.politik.gueter < (halten ? WOHNEN.gueterMangel : WOHNEN.stufen[stufe - 1].gueterAb)) return 'fehlen Güter';
  return stufe >= 3 && deckung < WOHNEN.stromAb ? 'fehlt Strom' : null;
}

/* ---------- Auskunft über Arbeiter ---------- */

export interface Wegauskunft { felder: number; /** 0,5 bis 1 */ tempo: number; text: string }
/** Wie weit es die Arbeiter haben. null ohne Arbeiter und auf Baustellen. */
export function wegauskunft(p: Partie, g: Gebaeude): Wegauskunft | null {
  if (!gebaeudeWerte(g.typ).arbeiter || g.bau) return null;
  const felder = arbeitsweg(p, g), tempo = wegtempo(felder);
  return { felder, tempo, text: tempo >= 1 ? 'Die Arbeiter wohnen nah genug.' : `Der weite Weg zur Arbeit kostet ${Math.round((1 - tempo) * 100)} % Leistung. Ein Wohnhaus in der Nähe hilft.` };
}

export interface Besetzungsauskunft { /** 0 bis 1 */ anteil: number; bezirk: string; text: string }
/** Ob im Bezirk genug Arbeiter wohnen. null ohne Arbeiter und auf Baustellen. */
export function besetzungsauskunft(p: Partie, g: Gebaeude): Besetzungsauskunft | null {
  if (!gebaeudeWerte(g.typ).arbeiter || g.bau) return null;
  const nr = bezirkVon(p, g.feld), { besetzung: anteil, kraefte, stellen } = bezirkslage(p, g.staat)[nr], bezirk = p.staaten[g.staat].bezirke[nr].name;
  return {
    anteil, bezirk,
    text: anteil >= 1 ? `Alle Stellen sind besetzt. ${bezirk}: ${kraefte - stellen} Arbeiter frei.` : `${bezirk}: Nur ${kraefte} Arbeiter für ${stellen} Stellen. Mehr Wohnungen dort bringen mehr Leute.`,
  };
}
