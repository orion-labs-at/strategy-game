/**
 * Weltteil der Schnittstelle: Karte, Regionen, Handel, Staaten, Entscheidungen und Berater.
 * Hier wird nur gelesen und übersetzt. Die Oberfläche bekommt alles über `schnittstelle.ts`.
 */
import {
  aktenrat, besetzte, besterPlatz, beziehung, bewerteVertrag, bilanz, einkaufspreis, eintraege, duerre, fehltDafuer, handelsrat, hauptstadt, istHauptstadt, konjunktur, lagewerte, landrat, marktgrenze, monat, neben, preisziel, profilVon, projektHindernis, projektwerte, punkte, rangliste, rat, versprechenStand, wortfolgen, datum, kommtAn, zielaussicht,
  regionenVon, regionErtrag, routen, seewege, strom, verkaufspreis, vertraegeVon, vertragProblem, vertragsfluss, erinnerung, vorfalltext, vorschau, wahlProblem, wahlredeOffen, wahlversprechen, weltform, weltstaaten, zielauswahl, zielFortschritt,
  gebaeudeVon, ganzeProzent, gegenlauf, imBau, istSitzung, ministerVon, nameVon, staedteBeimMinister, eigenerStil, stilfrageOffen, innenstadtProblem, nachspielIn, offeneStaedte, schnapsfolgen, schnapsProblem, schnapstermin, teuerster, wahlstand, armeeProblem, sold, wehrwahl, westmaechte, type Aktion, type Ergebnis, type Gegenlauf, type Handelsregel, type Partie, type Profil, type Region, type Staat, type Vorschlag,
} from './logik';
import { WEHR, WEHRFORMEN, WEHRSTIMMEN, WEHRTEXTE, type Wehrform } from './werte/amtszeit';
import { ARMEEBLATT } from './werte/armeetexte';
import { REKORDE, RAT, type Rekord } from './werte/bots';
import { ereigniswerte, LAGEWERTE, TROCKEN, WELTLAGEN, WELTLAUNEN, type Ereignisart, type Folgen } from './werte/ereignisse';
import { FIGUREN, figurwerte, type Figur } from './werte/figuren';
import type { GebaeudeTyp } from './werte/gebaeude';
import { GEGNER } from './werte/gegner';
import { DUELLRAHMEN, gegnerworte } from './werte/gegnertexte';
import { INNENSTAEDTE, innenstadtpreis, STADTSTILE, STILLISTE, type Innenstadt, type Innenstadtwerte, type Stadtstil } from './werte/innenstadt';
import { AEMTER, ministerwerte, STILFRAGE, type Amt } from './werte/kabinett';
import { GRUNDPREIS, NUR_WELTMARKT, stufeDerBeziehung, VERTRAG } from './werte/handel';
import { GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE, VERSPRECHEN, WAHLVERSPRECHEN, type Gesetz } from './werte/politik';
import { LANDRAT, SORGE } from './werte/rat';
import { LANDSCHAFTEN, PROJEKTE, PROJEKTREGEL, STROM, STUFEN, VERKEHR, type Projekt } from './werte/regionen';
import { ideeZu, SCHAUPLATZ, SCHNAPSGRUPPEN, SCHNAPSLISTE, SCHNAPSREGEL, schnapswerte, type Schauplatz, type Schnapsgruppe, type Schnapsidee } from './werte/schnapsideen';
import { SPIELER } from './werte/staaten';
import type { Steuer } from './werte/steuern';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { EUROPA } from './werte/europa';
import { GROESSEN, landwerte, MEERE, OFFEN, REGIONEN, STAERKEN, STAERKENLISTE, STAERKEREGEL, type Flagge, type Landschaft, type Offen, type Staerke } from './werte/welt';
import { anzahlText, fuelle, gross, imBezirk, inMonaten, satz, zitat, punkteText } from './werte/themen';
import { ZIELREGEL, zielwerte } from './werte/ziele';
import { vereinsursache } from './vereinssicht';

export interface Punkt { x: number; y: number }
export interface Folge { text: string; gut: boolean }

const rund = (n: number): string => (Math.round(Math.abs(n) * 10) / 10).toString().replace('.', ',');
const zahl = (n: number): string => `${n >= 0 ? '+' : '−'}${rund(n)}`;

/* ---------- Karte ---------- */

/** Unveränderliche Gestalt der Welt */
export interface Weltkarte {
  /** Maße in Zellen und Zellen je Einheit. Alle Orte stehen in Einheiten. */
  breite: number; hoehe: number; feinheit: number;
  /** Nummer der Region, -1 Meer, -2 See */
  zellen: Int16Array;
  regionen: { name: string; x: number; y: number; land: string; art: Landschaft; landschaft: string; kohle: boolean; fluss: boolean; kueste: boolean; hauptstadt: boolean; nachbarn: number[] }[];
  laender: Record<string, { name: string; farbe: string; flagge: Flagge; fuehrung: string; ziel: string; offen: boolean }>;
  meere: { name: string; x: number; y: number }[];
  /** Echte Flussläufe. `stark` sind die großen Ströme. */
  fluesse: { name: string; stark: boolean; punkte: Punkt[] }[];
}
const STROEME = new Set(['Rhein', 'Donau', 'Wolga', 'Dnjepr', 'Don', 'Weichsel', 'Elbe', 'Rhône', 'Dwina', 'Petschora', 'Kama']);
let karte: Weltkarte | null = null;
export function weltkarte(): Weltkarte {
  if (karte) return karte;
  const { breite, hoehe, zellen, kueste, nachbarn } = weltform();
  return karte = {
    breite, hoehe, zellen, feinheit: EUROPA.feinheit,
    regionen: REGIONEN.map((r, i) => ({ ...r, landschaft: LANDSCHAFTEN[r.art].name, kueste: kueste[i], hauptstadt: istHauptstadt(i), nachbarn: nachbarn[i] })),
    laender: Object.fromEntries([...new Set(REGIONEN.map(r => r.land))].map(l => { const { name, farbe, flagge, fuehrung, ziel, staerken } = landwerte(l); return [l, { name, farbe, flagge, fuehrung, ziel, offen: !!staerken }]; })),
    meere: MEERE,
    fluesse: EUROPA.fluesse.map(([name, p]) => ({ name, stark: STROEME.has(name), punkte: p.flatMap((x, i) => i % 2 ? [] : [{ x, y: p[i + 1] }]) })),
  };
}

/* ---------- Lage der Welt ---------- */

export interface Weltstaat {
  nr: number; name: string; land: string; farbe: string; flagge: Flagge; fuehrung: string; eigen: boolean;
  platz: number; punkte: number; kraft: number;
  /** Veränderung der Wirtschaftskraft in einem Jahr, 0.1 = 10 % */
  trend: number;
  ansehen: number; einwohner: number; regionen: number;
  /** Zum eigenen Staat, -100 bis 100. Beim eigenen Staat 100. */
  beziehung: number; beziehungstext: string;
  verlauf: readonly number[];
  vertraege: number;
}
export interface Weltregion extends Pick<Region, 'staat' | 'stufe' | 'verkehr' | 'hafen' | 'schule'> { kraftwerke: readonly string[]; bau: { name: string; anteil: number; in: number } | null }
export interface Handelsweg { von: number; an: number; waren: { ware: Ware; menge: number }[]; linie: Punkt[]; eigen: boolean }
export interface Weltansicht {
  monat: number;
  /** Bester zuerst */
  staaten: Weltstaat[];
  regionen: Weltregion[];
  /** Wo im letzten Monat Waren über Grenzen gingen */
  wege: Handelsweg[];
  weltlage: { text: string; ware: Ware; teurer: boolean; in: number } | null;
  /** Wer etwas als Erster geschafft hat */
  rekorde: { text: string; wer: string | null; eigen: boolean; ansehen: number }[];
}

const linien = new Map<string, Punkt[]>();
/** Strecke zwischen zwei Hauptstädten. Übers Meer folgt sie dem Seeweg. */
function linie(weg: number[]): Punkt[] {
  const schluessel = weg.join(), da = linien.get(schluessel);
  if (da) return da;
  const p: Punkt[] = [];
  weg.forEach((r, i) => {
    p.push({ x: REGIONEN[r].x, y: REGIONEN[r].y });
    if (i < weg.length - 1 && !neben(r, weg[i + 1])) seewege(r).get(weg[i + 1])?.punkte.forEach(([x, y], k) => { if (k % 3 === 0) p.push({ x, y }); });
  });
  linien.set(schluessel, p);
  return p;
}

export function weltansicht(p: Partie): Weltansicht {
  const m = monat(p), wege = new Map<string, Handelsweg>(), alle = routen(p);
  for (const s of p.stroeme) {
    const r = s.von >= 0 && s.an >= 0 ? alle[s.von]?.[s.an] : null;
    if (!r) continue;
    const k = `${s.von}-${s.an}`, w = wege.get(k) ?? { von: s.von, an: s.an, waren: [], linie: linie(r.weg), eigen: s.von === SPIELER || s.an === SPIELER }, da = w.waren.find(x => x.ware === s.ware);
    if (da) da.menge += s.menge; else w.waren.push({ ware: s.ware, menge: s.menge });
    wege.set(k, w);
  }
  return {
    monat: m,
    staaten: rangliste(p).map((s, i) => staatszeile(p, s, i + 1)),
    regionen: p.regionen.map((r, i) => ({ staat: r.staat, stufe: r.stufe, verkehr: r.verkehr, hafen: r.hafen, schule: r.schule, kraftwerke: r.kraftwerke, bau: baustand(p, i) })),
    wege: [...wege.values()],
    weltlage: weltlage(p),
    rekorde: (p.umfang === 'land' ? [] : Object.keys(REKORDE) as Rekord[]).map(r => {
      const wer = p.rekorde[r];
      return { text: REKORDE[r].text, ansehen: REKORDE[r].ansehen, wer: wer === undefined ? null : p.staaten[wer].profil.name, eigen: wer === SPIELER };
    }),
  };
}

function staatszeile(p: Partie, s: Staat, platz: number): Weltstaat {
  const { name, land, farbe, flagge, fuehrung } = s.profil, v = s.verlauf, frueher = v[Math.max(0, v.length - 13)] ?? 0, bez = s.nr === SPIELER ? 100 : beziehung(p, SPIELER, s.nr);
  return {
    nr: s.nr, name, land, farbe, flagge, fuehrung, eigen: s.nr === SPIELER, platz, punkte: punkte(p, s), kraft: s.kraft, trend: frueher > 0 ? s.kraft / frueher - 1 : 0,
    ansehen: s.ansehen, einwohner: s.einwohner, regionen: regionenVon(p, s.nr).length, beziehung: bez, beziehungstext: stufeDerBeziehung(bez), verlauf: v, vertraege: vertraegeVon(p, s.nr).length,
  };
}

function baustand(p: Partie, i: number): Weltregion['bau'] {
  const { bau } = p.regionen[i], m = monat(p);
  return bau && { name: projektwerte(p, i, bau.was).name, anteil: Math.min(1, (m - bau.seit) / Math.max(1, bau.fertig - bau.seit)), in: Math.max(0, bau.fertig - m) };
}

/* ---------- Eine Region ---------- */

export interface Projektangebot {
  was: Projekt; name: string; text: string; kosten: Mengen; geld: number; monate: number;
  /** Was sich dadurch im Monat ändert */
  folgen: Folge[];
  /** Warum es gerade nicht geht, oder null */
  grund: string | null;
  /** Es scheitert nur an Waren oder Geld. */
  nurKosten: boolean;
  /** Der Berater rät dazu */
  rat: boolean;
}
export interface Regionsauskunft {
  nr: number; name: string; landschaft: string; hauptstadt: boolean; eigen: boolean;
  staat: string; offen: boolean; stufe: number; stufenname: string; verkehr: string;
  schaetze: string[]; einrichtungen: string[];
  bau: Weltregion['bau'];
  ertrag: Mengen; bedarf: Mengen; abgaben: number;
  projekte: Projektangebot[];
}
const KRAFTWERK = { kohle: PROJEKTE.kohle.name, wasser: PROJEKTE.wasser.name, oel: PROJEKTE.oel.name };

/** Ohne Regionen, also in `land`, gibt es nichts zu sagen. Die Ansicht bekommt dann ein leeres Blatt statt eines Fehlers. */
const leereRegion = (nr: number): Regionsauskunft => ({
  nr, name: '', landschaft: '', hauptstadt: false, eigen: false, staat: '', offen: false, stufe: 1, stufenname: '', verkehr: '', schaetze: [], einrichtungen: [], bau: null, ertrag: {}, bedarf: {}, abgaben: 0, projekte: [],
});

export function regionsauskunft(p: Partie, i: number, vorschlaege: readonly Vorschlag[]): Regionsauskunft {
  if (!p.regionen[i]) return leereRegion(i);
  const r = p.regionen[i], w = REGIONEN[i], eigen = r.staat === SPIELER, e = r.staat < 0 ? null : regionErtrag(p, i), kueste = weltform().kueste[i];
  const reihe: Projekt[] = ['stufe', 'strasse', 'bahn', 'schule', 'hafen', 'wasser', 'kohle', 'oel'];
  return {
    nr: i, name: w.name, landschaft: LANDSCHAFTEN[w.art].name, hauptstadt: istHauptstadt(i), eigen, staat: r.staat < 0 ? landwerte(w.land).name : p.staaten[r.staat].profil.name, offen: r.staat >= 0,
    stufe: r.stufe, stufenname: STUFEN[r.stufe - 1].name, verkehr: VERKEHR[r.verkehr].name,
    schaetze: [w.kohle && 'Kohle', w.fluss && 'Fluss mit Gefälle', kueste && 'Küste'].filter((x): x is string => !!x),
    einrichtungen: [VERKEHR[r.verkehr].name, r.schule && 'Schulen', r.hafen && 'Hafen', ...r.kraftwerke.map(k => KRAFTWERK[k])].filter((x): x is string => !!x),
    bau: baustand(p, i), ertrag: e?.zu ?? {}, bedarf: e?.ab ?? {}, abgaben: e?.steuern ?? 0,
    projekte: eigen ? reihe.filter(was => passt(p, i, was)).map(was => projektangebot(p, i, was, vorschlaege)) : [],
  };
}

/** Erledigtes und Unmögliches steht gar nicht erst in der Liste. */
function passt(p: Partie, i: number, was: Projekt): boolean {
  const r = p.regionen[i], w = REGIONEN[i];
  switch (was) {
    case 'stufe': return !istHauptstadt(i) && r.stufe < STUFEN.length;
    case 'strasse': return !r.verkehr;
    case 'bahn': return r.verkehr < 2;
    case 'schule': return !r.schule;
    case 'hafen': return !r.hafen && weltform().kueste[i];
    case 'kohle': return w.kohle && !r.kraftwerke.includes('kohle');
    case 'wasser': return w.fluss && !r.kraftwerke.includes('wasser');
    case 'oel': return !r.kraftwerke.includes('oel');
  }
}

function projektangebot(p: Partie, i: number, was: Projekt, vorschlaege: readonly Vorschlag[]): Projektangebot {
  const w = projektwerte(p, i, was), s = p.staaten[SPIELER], hindernis = projektHindernis(p, SPIELER, i, was), fehlt = fehltDafuer(s, w.kosten, w.geld);
  return {
    was, name: w.name, text: w.text, kosten: w.kosten, geld: w.geld, monate: w.monate, folgen: projektfolgen(p, i, was), grund: hindernis ?? fehlt, nurKosten: !hindernis && !!fehlt,
    rat: lohnt(p, i, was, vorschlaege),
  };
}

/** Markiert wird, was der Berater nennt oder was fast so viel bringt wie das beste Projekt im Land. */
function lohnt(p: Partie, i: number, was: Projekt, vorschlaege: readonly Vorschlag[]): boolean {
  const projekte = vorschlaege.filter(v => v.aktion.art === 'projekt'), v = projekte.find(({ aktion: a }) => a.art === 'projekt' && a.region === i && a.was === was);
  return !!v && (v.wert >= projekte[0].wert * RAT.fastSoGut || beratung(p, vorschlaege).some(({ ziel: z }) => z?.art === 'region' && z.region === i && z.was === was));
}

/** Rechnet auf einer Kopie nach, was das fertige Projekt im Monat ändert. */
function projektfolgen(p: Partie, i: number, was: Projekt): Folge[] {
  if (was in STROM.region) {
    const f: Folge[] = [{ text: `+${STROM.region[was as keyof typeof STROM.region]} Strom`, gut: true }];
    if (was === 'oel') f.push({ text: `−${rund(STROM.oelJeMonat)} Öl`, gut: false });
    if (was === 'kohle') f.push({ text: 'Rauch ärgert Arbeiter und Bauern', gut: false });
    return f;
  }
  const r = p.regionen[i], neu: Region = { ...r, stufe: was === 'stufe' ? Math.min(STUFEN.length, r.stufe + 1) : r.stufe, verkehr: was === 'strasse' ? 1 : was === 'bahn' ? 2 : r.verkehr, schule: r.schule || was === 'schule' };
  const danach = { ...p, regionen: p.regionen.map((x, k) => k === i ? neu : x) }, a = regionErtrag(p, i, 1), b = regionErtrag(danach, i, 1), f: Folge[] = [];
  const mehr = b.steuern - a.steuern;
  if (mehr > 0.05) f.push({ text: `${zahl(mehr)} Geld`, gut: true });
  for (const w of WARENLISTE) { const d = (b.zu[w] ?? 0) - (a.zu[w] ?? 0); if (d > 0.05) f.push({ text: `${zahl(d)} ${WAREN[w].name}`, gut: true }); }
  for (const w of WARENLISTE) { const d = (b.ab[w] ?? 0) - (a.ab[w] ?? 0); if (d > 0.05) f.push({ text: `braucht ${rund(d)} ${WAREN[w].name}`, gut: false }); }
  const saft = STUFEN[neu.stufe - 1].strom - STUFEN[r.stufe - 1].strom;
  if (saft) f.push({ text: `braucht ${saft} Strom`, gut: false });
  if (was === 'hafen' || (was === 'bahn' || was === 'strasse') && istHauptstadt(i)) f.push({ text: 'billigere Fracht', gut: true });
  return f;
}

/* ---------- Handel ---------- */

export interface Handelszeile {
  ware: Ware; name: string; preis: number; ueblich: number;
  /** Bewegung im letzten Monat */
  trend: number;
  vorrat: number;
  /** Was im laufenden Monat dazukommt oder fehlt, Handel eingerechnet. In `land` dieselbe Zahl wie `imMonat` in der Kopfleiste. */
  fluss: number;
  eingefuhrt: number; ausgefuhrt: number;
  regel: Handelsregel | null;
  /** Die Einkaufsregel gilt schon länger und hätte greifen müssen, aber am Monatsende lag dafür kein Geld mehr in der Kasse. */
  leer: boolean;
  /** So würde es der Berater machen. */
  rat: Handelsregel;
  /** Was eine Einheit beim Kauf kostet und beim Verkauf bringt. Die Grenze einer Regel gilt in `land` für `preis`, in `europa` kommt die Fracht dazu. */
  einkauf: number; verkauf: number;
  /** So viel nimmt oder gibt der Weltmarkt in `land` höchstens im Monat. null = keine feste Grenze */
  hoechstens: number | null;
  /** Warum der Preis gerade steigt oder fällt, oder null */
  grund: string | null;
  /** Preise der letzten bis zu 24 Monate, der jetzige zuletzt */
  verlauf: number[];
}
export interface Vertragszeile { nr: number; partner: number; name: string; flagge: Flagge; liefert: boolean; ware: Ware; menge: number; preis: number; markt: number; in: number; stockt: boolean }
export interface Handelsansicht { waren: Handelszeile[]; vertraege: Vertragszeile[]; hoechstens: number; einnahmen: number; /** Was den Weltmarkt gerade durcheinanderbringt, oder null */ weltlage: Weltansicht['weltlage']; /** Wie es der Weltwirtschaft geht und wie lange schon */ konjunktur: { name: string; text: string; seit: number }; /** Woran man merkt, dass sich bald ein Preis bewegt, oder null */ anzeichen: string | null }

const kasseWarLeer = (p: Partie, s: Staat, w: Ware): boolean => { const r = s.regeln[w], { preis, vorher } = p.markt[w]; return p.umfang === 'land' && r?.art === 'kaufen' && (s.regelSeit[w] ?? 0) < monat(p) && s.vormonat.einfuhr[w] <= 0.05 && s.vorrat[w] < r.schwelle && Math.max(preis, vorher) <= r.preis * GRUNDPREIS[w]; };
/** Was den Weltmarkt gerade durcheinanderbringt, oder null */
const weltlage = (p: Partie): Weltansicht['weltlage'] => { const w = p.weltlage && monat(p) >= p.weltlage.ab && WELTLAGEN[p.weltlage.nr]; return w ? { text: w.text, ware: w.ware, teurer: w.faktor > 1, in: Math.max(0, p.weltlage!.bis - monat(p)) } : null; };

const weltwirtschaft = (p: Partie): Handelsansicht['konjunktur'] => { const { laune, seit } = konjunktur(p); return { ...WELTLAUNEN[laune], seit }; };

/** Was angekündigt ist, zählt zuerst. Sonst fällt höchstens auf, dass der Regen ausbleibt. */
const anzeichen = (p: Partie): string | null => {
  const l = p.weltlage && WELTLAGEN[p.weltlage.nr], in_ = p.weltlage ? p.weltlage.ab - monat(p) : 0;
  return l && in_ > 0 ? `${l.vorbote} ${gross(inMonaten(in_))} wird ${WAREN[l.ware].name} ${l.faktor > 1 ? 'teurer' : 'billiger'}.` : !l && duerre(p) ? TROCKEN : null;
};

export function handelsansicht(p: Partie, best: Vorschlag | null): Handelsansicht {
  const s = p.staaten[SPIELER], b = bilanz(p, SPIELER), rate = handelsrat(p, SPIELER, best ?? undefined), m = monat(p), land = p.umfang === 'land', v = vorschau(p, SPIELER, true, b);
  return {
    waren: WARENLISTE.map(w => ({
      ware: w, name: WAREN[w].name, preis: p.markt[w].preis, ueblich: GRUNDPREIS[w], trend: p.markt[w].preis - p.markt[w].vorher, vorrat: s.vorrat[w], fluss: land ? v.imMonat[w] : b.zu[w] - b.ab[w] + vertragsfluss(p, SPIELER, w),
      eingefuhrt: s.vormonat.einfuhr[w], ausgefuhrt: s.vormonat.ausfuhr[w], regel: s.regeln[w] ?? null, leer: kasseWarLeer(p, s, w), rat: rate[w],
      einkauf: land ? einkaufspreis(p, w) : p.markt[w].preis, verkauf: land ? verkaufspreis(p, w) : p.markt[w].preis, hoechstens: land ? marktgrenze(p.staaten[SPIELER], w) : null, grund: land ? preisziel(p, w).grund : null, verlauf: [...p.markt[w].verlauf],
    })),
    vertraege: vertraegeVon(p, SPIELER).map(v => {
      const partner = v.von === SPIELER ? v.an : v.von, { name, flagge } = p.staaten[partner].profil;
      return { nr: v.nr, partner, name, flagge, liefert: v.von === SPIELER, ware: v.ware, menge: v.menge, preis: v.preis, markt: p.markt[v.ware].preis, in: Math.max(0, v.bis - m), stockt: v.flaute > 0 };
    }),
    hoechstens: VERTRAG.jeStaat, einnahmen: s.vormonat.handel, weltlage: weltlage(p), konjunktur: weltwirtschaft(p), anzeichen: anzeichen(p),
  };
}

export type Vertragsentwurf = Omit<Extract<Aktion, { art: 'vertrag' }>, 'art'>;
/** Was der Partner heute dazu sagen würde. Fragen kostet nichts. */
export function pruefeVertrag(p: Partie, a: Vertragsentwurf): { ja: boolean; text: string; imMonat: number } {
  if (p.umfang === 'land') return { ja: false, text: NUR_WELTMARKT, imMonat: 0 };
  const v = { von: a.richtung === 'verkaufen' ? SPIELER : a.mit, an: a.richtung === 'verkaufen' ? a.mit : SPIELER, ware: a.ware, menge: a.menge, preis: a.preis };
  const problem = vertragProblem(p, v), fracht = routen(p)[v.von]?.[v.an]?.fracht ?? 0, imMonat = a.richtung === 'verkaufen' ? a.menge * a.preis : -a.menge * (a.preis + fracht);
  if (problem) return { ja: false, text: problem, imMonat };
  const w = bewerteVertrag(p, a.mit, v);
  return { ja: w.ja, text: w.ja ? `Würde annehmen: „${w.grund}“` : `Würde ablehnen: „${w.grund}“`, imMonat };
}

/** Fertige Vorschläge, die beide Seiten heute unterschreiben würden */
function vertragsideen(p: Partie, mit: number): Vertragsentwurf[] {
  const ich = bilanz(p, SPIELER), er = bilanz(p, mit), s = p.staaten[SPIELER], ideen: { wert: number; a: Vertragsentwurf }[] = [];
  for (const ware of WARENLISTE) {
    const fluss = ich.zu[ware] - ich.ab[ware] + vertragsfluss(p, SPIELER, ware), richtung = fluss > 0.8 ? 'verkaufen' : fluss < -0.4 ? 'kaufen' : null;
    // Wem die Ware selbst fehlt, der soll sie nicht liefern, auch wenn er es aus dem Lager könnte.
    if (!richtung || richtung === 'kaufen' && er.zu[ware] < er.ab[ware]) continue;
    const preis = Math.round(p.markt[ware].preis * (richtung === 'verkaufen' ? 1.03 : 0.98) * 20) / 20;
    for (let menge = Math.min(8, Math.ceil(richtung === 'verkaufen' ? fluss + s.vorrat[ware] / 24 : -fluss)); menge >= 1; menge--) {
      const a = { mit, richtung, ware, menge, preis } as const;
      if (!pruefeVertrag(p, a).ja) continue;
      ideen.push({ wert: menge * preis, a });
      break;
    }
  }
  return ideen.sort((a, b) => b.wert - a.wert).slice(0, 3).map(x => x.a);
}

/* ---------- Dossier ---------- */

export interface Dossier extends Weltstaat {
  beschreibung: string;
  staerken: { name: string; text: string; wert: number }[];
  /** Was der Bot gerade vorhat und warum. null beim eigenen Staat. */
  plan: { text: string; grund: string } | null;
  taten: { monat: number; text: string }[];
  ziel: string | null;
  gesetze: string[];
  hatUebrig: Ware[]; braucht: Ware[];
  strom: { erzeugt: number; bedarf: number };
  fracht: number | null; wegmenge: number;
  ideen: Vertragsentwurf[];
}
/** Für einen Staat, den es in dieser Partie nicht gibt */
const leeresDossier = (nr: number): Dossier => ({
  nr, name: '', land: '', farbe: '#8a8578', flagge: { muster: 'quer', farben: ['#8a8578', '#8a8578', '#8a8578'], zeichen: 'keins' }, fuehrung: '', eigen: false, platz: 0, punkte: 0, kraft: 0, trend: 0, ansehen: 0, einwohner: 0, regionen: 0,
  beziehung: 0, beziehungstext: '', verlauf: [], vertraege: 0, beschreibung: '', staerken: [], plan: null, taten: [], ziel: null, gesetze: [], hatUebrig: [], braucht: [], strom: { erzeugt: 0, bedarf: 0 }, fracht: null, wegmenge: 0, ideen: [],
});

export function dossier(p: Partie, nr: number): Dossier {
  if (!p.staaten[nr]) return leeresDossier(nr);
  const s = p.staaten[nr], b = bilanz(p, nr), fluss = (w: Ware) => b.zu[w] - b.ab[w] + vertragsfluss(p, nr, w), weg = nr === SPIELER ? null : routen(p)[SPIELER][nr];
  return {
    ...staatszeile(p, s, rangliste(p).indexOf(s) + 1),
    beschreibung: landwerte(s.profil.land).ziel,
    staerken: STAERKENLISTE.map(k => ({ ...STAERKEN[k], wert: s.profil.staerken[k] })),
    plan: s.plan && { text: s.plan.text, grund: s.plan.grund }, taten: [...s.taten].reverse(),
    ziel: s.ziel && `${zielwerte(s.ziel.was).titel}: ${zielwerte(s.ziel.was).text}`,
    gesetze: GESETZLISTE.map(g => `${gesetzwerte(g).name}: ${gesetzwerte(g).stufen[s.politik.gesetze[g]].name}`),
    hatUebrig: WARENLISTE.filter(w => fluss(w) > 1), braucht: WARENLISTE.filter(w => fluss(w) < -0.5),
    strom: strom(p, nr), fracht: weg?.fracht ?? null, wegmenge: weg?.menge ?? 0,
    ideen: nr === SPIELER ? [] : vertragsideen(p, nr),
  };
}

/* ---------- Entscheidungen ---------- */

export interface Entscheidung {
  /** Bleibt gleich, solange dieselbe Frage offen ist */
  schluessel: string;
  art: 'ereignis' | 'angebot' | 'ziel' | 'versprechen' | 'innenstadt' | 'duell';
  titel: string; text: string;
  /** Wer dir schreibt. `figur` ist gesetzt, wenn du ihn wiedertriffst, `ohneBild` bei einem Brief von vielen. */
  absender: { name: string; amt: string; ort: string; figur: string | null; ohneBild?: true } | null;
  /** Nummer des Bezirks, in dem es passiert, -1 = das ganze Land */
  bezirk: number;
  /** Warum das gerade jetzt kommt, in einem Satz */
  ursache: string | null;
  /** Woran sich der Absender erinnert */
  erinnerung: string | null;
  /** Monate Bedenkzeit, null = eilt nicht */
  in: number | null;
  wahlen: { name: string; text: string; folgen: Folge[]; grund: string | null; aktion: Aktion }[];
  /** Davon ist auf der Karte etwas zu sehen. */
  schauplatz?: Schauplatz;
  /** Was der zuständige Minister rät: Nummer der Antwort und warum */
  rat?: { amt: Amt; name: string; wahl: number; weil: string };
  /** Nur bei der Frage nach der eigenen Armee */
  armee?: Armeefrage;
  /** Darüber streiten deine Minister am Tisch. Wer was vertritt, steht in `kabinett().sitzung`. */
  sitzung?: true;
}

/** Alles rund um das Ja zur Armee, für die Frage selbst und für den Knopf danach */
export interface Armeefrage {
  /** So viele von 100 bei den Westmächten sind dafür, so viele braucht es, und woraus sich das ergibt */
  westen: number; noetig: number; anfang: number; gruende: { text: string; punkte: number }[];
  /** Vier Leute aus dem Land. `figur` ist gesetzt, wenn du sie kennst. */
  stimmen: { name: string; amt: string; figur: Figur | null; satz: string; dafuer: boolean }[];
  /** Die beiden Wege zum Ja über den Befehl `armee`, wenn schon geantwortet ist. `grund`: warum es heute nicht geht */
  formen: { form: Wehrform; name: string; text: string; folgen: Folge[]; grund: string | null }[];
}
/** Ab dem ersten Wahlsieg, auch bevor jemand fragt. null, solange die Frage angekündigt ist, und sobald es eine Armee gibt */
export function armeefrage(p: Partie): Armeefrage | null {
  const s = p.staaten[SPIELER], t = s.amtszeit?.themen.find(x => x.was === 'armee');
  if (s.wehr || !s.amtszeit || p.frei || t && t.wahl === undefined && s.ereignis?.art !== 'armee') return null;
  const { wert, teile } = westmaechte(p, s);
  return {
    westen: wert, noetig: WEHR.noetig, anfang: WEHR.westen.grund, gruende: teile.map(({ was, punkte, n }) => ({ text: `${WEHRTEXTE.weil[was][punkte < 0 ? 1 : 0]}${n > 1 ? `, ${n} Mal` : ''}`, punkte })),
    stimmen: WEHRSTIMMEN.map(({ wer, satz, dafuer }) => { const f = Object.hasOwn(FIGUREN, wer) ? figurwerte(wer as Figur) : null; return { name: f?.name ?? wer, amt: f?.amt ?? '', figur: f ? wer as Figur : null, satz, dafuer }; }),
    formen: WEHRFORMEN.map(form => { const nr = wehrwahl(form), w = ereigniswerte('armee').wahlen[nr]; return { form, name: w.name, text: w.text, folgen: [...ereignisfolgen(p, s, w.folgen, -1), ...wehrfolgen(p, s, nr)], grund: armeeProblem(p, s, form) }; }),
  };
}
/** Ein Ja, bevor jemand fragt oder nachdem du „Später“ oder „Nein“ gesagt hast, in derselben Form wie die Frage selbst. Liegt nie auf dem Schreibtisch, sondern wartet im Haushalt. */
export function armeenachtrag(p: Partie): Entscheidung | null {
  const f = armeefrage(p), t = p.staaten[SPIELER].amtszeit?.themen.find(x => x.was === 'armee'), { titel, frueh, spaeter, nein } = ARMEEBLATT.nachtrag;
  if (!f || t && t.wahl === undefined) return null;
  return {
    schluessel: 'armee', art: 'ereignis', titel: t ? titel : ARMEEBLATT.nachtrag.neu, text: t ? fuelle(t.wahl === 1 ? nein : spaeter, { datum: datum(t.da ?? t.ab) }) : frueh, absender: null, bezirk: -1, ursache: null, erinnerung: null, in: null, armee: f,
    wahlen: f.formen.map(({ form, name, text, folgen, grund }) => ({ name, text, folgen, grund, aktion: { art: 'armee', form } })),
  };
}
/** Was eine Antwort auf die Armeefrage über den Tag hinaus bedeutet. Die Zahl der Westmächte steht daneben auf dem Blatt. */
function wehrfolgen(p: Partie, s: Staat, nr: number): Folge[] {
  if (!nr) return [{ text: ARMEEBLATT.offen, gut: true }];
  if (nr === 1) return [{ text: `doch noch Ja sagen geht erst nach ${WEHR.umfallenAb} Monaten und kostet ${-WEHR.umfallen} Punkte bei allen`, gut: false }];
  const n = WEHR.soll;
  // Ist das Ja gesperrt, zählt nur der Grund, und der soll ohne Blättern zu sehen sein.
  if (westmaechte(p, s).wert < WEHR.noetig) return [];
  const liste: Folge[] = [
    { text: 'es gibt kein Zurück', gut: false }, { text: ARMEEBLATT.streit, gut: false },
    { text: `${n} Divisionen in ${n * WEHR.alle} Monaten, zusammen ${n * WEHR.geld} Geld, ${n * WEHR.stahl} Stahl und ${n * WEHR.kraefte} Arbeitskräfte`, gut: false },
    { text: `danach im Monat ${rund2(n * sold(WEHRFORMEN[nr - 2]))} Geld Sold und ${n * WEHR.auftraege} Geld aus Aufträgen`, gut: true },
  ];
  if (s.amtszeit?.themen.some(t => t.was === 'armee' && t.wahl === 1)) liste.unshift({ text: `${zahl(kommtAn(s, WEHR.umfallen))} bei allen, weil du umfällst`, gut: false });
  return liste;
}

/** Was ein Wort bringt und kostet, in derselben Form für Wahlkampf und Büro */
export function versprechensfolgen(p: Partie, s: Staat): Folge[] {
  const { sofort, gehalten, gebrochen } = wortfolgen(p, s);
  return [{ text: `sofort +${rund(sofort)} bei allen`, gut: true }, { text: `gehalten +${rund(gehalten)} bei allen`, gut: true }, { text: `gebrochen −${rund(kommtAn(s, gebrochen))} bei allen`, gut: false }];
}

/** Was im Radioduell auf dem Spiel steht, so wie es heute ankäme, für die Einladung und fürs Studio */
export function duelleinsatz(s: Staat, g: Gegenlauf) {
  const T = DUELLRAHMEN.einladung, letzte = g.reise.find(r => r.monat === g.wahl - 1), punkte = GEGNER.staerke * GEGNER.studio.land;
  const worte = { ...gegnerworte(g.partei), plus: `+${rund(punkte)}`, minus: `−${rund(kommtAn(s, -punkte))}`, im: letzte ? imBezirk(s.bezirke[letzte.bezirk].name) : '' };
  return { worte, leer: letzte?.leer, einsatz: fuelle(T.einsatz, { ...worte, rede: letzte && !letzte.leer ? fuelle(T.rede, worte) : '' }) };
}

export function entscheidungen(p: Partie): Entscheidung[] {
  const s = p.staaten[SPIELER], m = monat(p), liste: Entscheidung[] = [], allein = p.umfang === 'land';
  const ohne = { absender: null, bezirk: -1, ursache: null, erinnerung: null };
  if (s.ereignis) {
    const v = s.ereignis, w = ereigniswerte(v.art), wer = w.figur ? figurwerte(w.figur) : w.absender, rat = aktenrat(s);
    // Was im Text steht, muss heute stimmen. Ein Grund, den es nicht mehr gibt, steht dann auch nicht da.
    const lage = w.gegen && lagewerte(p, s), schief = !!lage && lage[w.gegen!.lage] > w.gegen!.ab, weil = schief ? v.weil.filter(x => lage[x] > 0) : v.weil;
    liste.push({
      schluessel: `e-${s.ereignis.art}-${s.ereignis.bis}`, art: 'ereignis', titel: w.titel, text: vorfalltext(p, s, v, w.sonst && (schief || !weil.length) ? w.sonst : w.text), in: Math.max(0, s.ereignis.bis - m),
      absender: wer ? { name: wer.name, amt: wer.amt, ort: v.ort, figur: w.figur ?? null, ...(w.absender?.ohneBild && { ohneBild: true as const }) } : null, bezirk: s.bezirke.length > 1 ? v.bezirk : -1, erinnerung: erinnerung(s, v.art) ?? schnapserinnerung(s, v.art),
      schauplatz: SCHAUPLATZ[v.art],
      ursache: weil.length ? `Warum jetzt: ${weil.map(x => LAGEWERTE[x]).join(' und ')}.` : vereinsursache(v.art),
      wahlen: w.wahlen.map((x, i) => ({ name: x.name, text: x.text, folgen: [...ereignisfolgen(p, s, x.folgen, v.bezirk), ...v.art === 'armee' ? wehrfolgen(p, s, i) : []], grund: wahlProblem(p, s, x), aktion: { art: 'entscheide', wahl: i } })),
      ...(rat && { rat: { ...rat, name: nameVon(ministerVon(s, rat.amt)!) } }), ...(istSitzung(s) && { sitzung: true as const }), ...(v.art === 'armee' && { armee: armeefrage(p)! }),
    });
  }
  for (const a of p.angebote.filter(x => x.von === SPIELER || x.an === SPIELER)) {
    const kaufe = a.an === SPIELER, { name } = p.staaten[kaufe ? a.von : a.an].profil, ware = WAREN[a.ware].name, fracht = kaufe ? routen(p)[a.von][a.an]?.fracht ?? 0 : 0, markt = p.markt[a.ware].preis, geld = a.menge * (a.preis + fracht);
    liste.push({
      schluessel: `a-${a.nr}`, art: 'angebot', titel: `${name} schlägt einen Vertrag vor`, text: a.grund, in: Math.max(0, a.bis - m), ...ohne,
      wahlen: [
        {
          name: kaufe ? `${a.menge} ${ware} im Monat kaufen` : `${a.menge} ${ware} im Monat liefern`, text: `Zum festen Preis von ${rund2(a.preis)}, ein Jahr lang. Der Markt zahlt gerade ${rund2(markt)}.${kaufe ? ` Fracht ${rund2(fracht)}.` : ''}`,
          folgen: [{ text: kaufe ? `−${rund(geld)} Geld im Monat` : `+${rund(geld)} Geld im Monat`, gut: !kaufe }, { text: kaufe ? `+${a.menge} ${ware}` : `−${a.menge} ${ware}`, gut: kaufe }, { text: 'bessere Beziehung', gut: true }],
          grund: vertragProblem(p, a), aktion: { art: 'antworte', angebot: a.nr, ja: true },
        },
        { name: 'Ablehnen', text: 'Höflich, aber bestimmt.', folgen: [], grund: null, aktion: { art: 'antworte', angebot: a.nr, ja: false } },
      ],
    });
  }
  if (wahlredeOffen(p, s)) {
    const { in: frist } = wortfolgen(p, s);
    liste.push({
      schluessel: `w-${s.politik.wahl}`, art: 'versprechen', titel: 'Der Wahlkampf beginnt', text: `Die Halle ist voll, das Mikrofon pfeift, und alle warten auf ein Wort von dir. Abgerechnet wird ${inMonaten(frist)}, kurz vor der Wahl.`, in: Math.max(0, s.politik.wahl - WAHLVERSPRECHEN.mindestens - m), ...ohne,
      wahlen: [
        { name: 'Nichts versprechen', text: 'Du sprichst über das, was schon steht. Höflicher Beifall.', folgen: [{ text: 'keine Folgen', gut: true }], grund: null, aktion: { art: 'versprechen', was: 'keines' } },
        ...wahlversprechen(p, s).map(was => ({
          name: VERSPRECHEN[was].titel, text: `${VERSPRECHEN[was].text} ${versprechenStand(p, s, was)}`, grund: null, aktion: { art: 'versprechen' as const, was },
          folgen: versprechensfolgen(p, s),
        })),
      ],
    });
  }
  const gegen = gegenlauf(s);
  if (gegen && !gegen.duell && m === gegen.wahl - GEGNER.duell) {
    const T = DUELLRAHMEN.einladung, [wer] = [...GRUPPENLISTE].sort((a, b) => s.politik.stimmung[a] - s.politik.stimmung[b]), { worte, leer, einsatz } = duelleinsatz(s, gegen);
    liste.push({
      schluessel: `d-${gegen.wahl}`, art: 'duell', titel: T.titel, text: fuelle(`${T.text} ${einsatz}${leer ? ` ${T.redeLeer}` : ''}`, worte), in: 1, ...ohne, ursache: fuelle(T.ursache, { gruppe: GRUPPEN[wer].name, n: ganzeProzent(s.politik.stimmung[wer]) }),
      wahlen: [
        { name: T.weg, text: T.wegText, folgen: [{ text: 'keine Folgen', gut: true }], grund: null, aktion: { art: 'duell', runde: 0, antwort: 0 } },
        { name: T.hin, text: T.hinText, folgen: [{ text: `gewonnen ${worte.plus} bei allen`, gut: true }, { text: `verloren ${worte.minus} bei allen`, gut: false }], grund: null, aktion: { art: 'duell', runde: 0, antwort: 1 } },
      ],
    });
  }
  // Wer Minister hat, gibt ihnen Aufgaben. Ein Landesziel obendrauf wäre dieselbe Frage noch einmal.
  if (!s.ziel && m >= s.zielAb && !besetzte(s).length && zielauswahl(p, s).length) liste.push({
    schluessel: `z-${s.zielAb}`, art: 'ziel', titel: allein ? 'Wohin soll es gehen?' : 'Wofür steht dein Land?', in: null, ...ohne,
    text: allein ? 'Such dir ein Ziel. Erreichst du es in der Frist, vergisst dir das Land das nicht so schnell.' : 'Ruf ein Staatsziel aus. Erreichst du es in der Frist, wächst dein Ansehen in der Welt.',
    wahlen: zielauswahl(p, s).map(z => {
      const { titel, text, ansehen, stimmung = ZIELREGEL.stimmung } = zielwerte(z), a = zielaussicht(p, s, z);
      return {
        name: titel, text: allein ? `${text}, bis ${datum(a.bis)}. ${a.aufwand}` : `${text}, in ${a.in} Monaten`, grund: null, aktion: { art: 'staatsziel', was: z },
        folgen: allein ? [{ text: `geschafft +${stimmung} bei allen`, gut: true }, { text: `verfehlt −${rund(kommtAn(s, ZIELREGEL.verfehlt.stimmung))} bei allen`, gut: false }] : [{ text: `+${ansehen} Ansehen`, gut: true }],
      };
    }),
  });
  return [...liste, ...stadtfragen(p, s)];
}

/** Was ein Stadtbild bringt, sobald es steht. Die Stimmung gilt dort für immer. */
function stadtgewinn(stadt: string, stil: Stadtstil, wo: string): Folge[] {
  const { wohnraum, stimmung } = innenstadtpreis(stadt, stil);
  return [...wohnraum ? [{ text: `+${wohnraum} Wohnraum`, gut: true }] : [], ...GRUPPENLISTE.filter(g => stimmung[g]).map(g => ({ text: `${GRUPPEN[g].name} ${wo} ${zahl(stimmung[g])}`, gut: stimmung[g] > 0 }))];
}
const schreiber = (von: Innenstadtwerte['von']) => typeof von === 'string' ? figurwerte(von) : von;

/** Post aus einer fertigen Stadt, von der Person, die nach alt oder neu gefragt hat */
export interface Stadtpost { text: string; von: string; amt: string; /** Was die Antwort gebracht hat, etwa „+24 Wohnraum“ */ bringt: readonly string[] }
export function stadtpost(p: Partie, stadt: string, bezirk: number, stil: Stadtstil): Stadtpost {
  const { von, post } = INNENSTAEDTE[stadt as Innenstadt], { name, amt } = schreiber(von);
  return { text: post[stil], von: name, amt, bringt: stadtgewinn(stadt, stil, imBezirk(p.staaten[SPIELER].bezirke[bezirk].name)).map(f => f.text) };
}

/** Alt oder neu: eine Akte je Stadt ohne Trümmer, ganz hinten, denn sie eilt nie. Welche davon oben als Knopf wartet, entscheidet die Oberfläche. */
function stadtfragen(p: Partie, s: Staat): Entscheidung[] {
  const bald = imBau(p, s.nr), x = ministerVon(s, 'wirtschaft'), abgegeben = staedteBeimMinister(s);
  const grundsatz: Entscheidung[] = stilfrageOffen(p, s) ? [{
    schluessel: 'i-stil', art: 'innenstadt', titel: STILFRAGE.titel, text: STILFRAGE.text, in: null, bezirk: -1, erinnerung: null, ursache: null, absender: { name: ministerwerte(x!.wer).ganz, amt: AEMTER.wirtschaft.name, ort: 'dein Land', figur: null },
    wahlen: STILFRAGE.wahlen.map(({ stil, name, text }) => ({ name, text: fuelle(text, { stil: eigenerStil(x!) }), folgen: [], grund: null, aktion: { art: 'stadtfrage', stil } })),
  }] : [];
  return [...grundsatz, ...offeneStaedte(p).filter(y => !abgegeben || s.kabinett!.staedte.behalten.includes(y.name)).map(({ name: stadt, bezirk }): Entscheidung => {
    const { von, titel, text, alt, neu } = INNENSTAEDTE[stadt as Innenstadt], wo = imBezirk(s.bezirke[bezirk].name), ohne = Math.floor(s.bezirke[bezirk].suchende), entsteht = Math.floor(bald[bezirk].wohnraum), wer = schreiber(von);
    // Was am Wahltag erst fertig wird, zählt bei dieser Wahl nicht mehr mit.
    const zuSpaet = p.frei ? [] : STILLISTE.filter(x => monat(p) + innenstadtpreis(stadt, x).monate >= s.politik.wahl);
    const not = ohne > 1 ? `${gross(wo)} suchen ${ohne} Menschen eine Wohnung.` : ohne ? `${gross(wo)} sucht noch ein Mensch eine Wohnung.` : `${gross(wo)} hat jeder ein Dach über dem Kopf.`, schon = ohne && entsteht ? entsteht < ohne ? ` Für ${entsteht} wird dort schon gebaut.` : ' Dort wird schon genug gebaut.' : '';
    return {
      schluessel: `i-${stadt}`, art: 'innenstadt', titel, text, in: null, bezirk, erinnerung: null, absender: { name: wer.name, amt: wer.amt, ort: stadt, figur: typeof von === 'string' ? von : null },
      ursache: `${not}${schon}${zuSpaet.length > 1 ? ' Vor der Wahl wird beides nicht mehr fertig.' : zuSpaet.length ? ` ${STADTSTILE[zuSpaet[0]].name} wird erst nach der Wahl fertig.` : ''}`,
      wahlen: STILLISTE.map(stil => {
        const { geld, stein, monate } = innenstadtpreis(stadt, stil), folgen: Folge[] = [];
        if (geld) folgen.push({ text: `−${geld} Geld`, gut: false });
        if (stein) folgen.push({ text: `−${stein} ${WAREN.stein.name}`, gut: false });
        folgen.push(...stadtgewinn(stadt, stil, wo), { text: `fertig in ${anzahlText(monate, 'Monat', 'Monaten')}`, gut: false });
        return { name: STADTSTILE[stil].name, text: { alt, neu }[stil], folgen, grund: innenstadtProblem(p, s, stadt, stil), aktion: { art: 'innenstadt', stadt, stil } };
      }),
    };
  })];
}
const rund2 = (n: number): string => n.toFixed(2).replace('.', ',');

/**
 * Was eine Antwort wirklich ändert, in immer derselben Form: Mengen als „−10 Kohle“, Stimmung als „Arbeiter im Ruhrgebiet +3“.
 * Gezeigt wird, was ankommt. Aus dem Lager verschwindet höchstens, was dort liegt. Ansehen und Beziehungen zählen nur, wenn es andere Staaten gibt.
 */
function ereignisfolgen(p: Partie, s: Staat, f: Folgen, bezirk: number): Folge[] {
  const allein = p.umfang === 'land', name = s.bezirke[bezirk]?.name, wo = allein && name ? ` ${imBezirk(name)}` : '', liste: Folge[] = [];
  const sag = (text: string, gut: boolean) => { liste.push({ text, gut }); }, menge = (n: number | undefined, was: string) => { if (n) sag(`${zahl(n)} ${was}`, n > 0); }, laune = (n: number | undefined, wer: string, dahinter = '') => { if (n) sag(`${wer} ${zahl(n)}${dahinter}`, n > 0); };
  menge(f.geld, 'Geld');
  for (const [w, n] of eintraege(f.vorrat ?? {})) menge(n, WAREN[w].name);
  for (const [w, n] of eintraege(f.verlust ?? {})) menge(-Math.min(n, Math.floor(s.vorrat[w])), WAREN[w].name);
  for (const g of GRUPPENLISTE) laune(kommtAn(s, f.stimmung?.[g] ?? 0), GRUPPEN[g].name);
  for (const g of GRUPPENLISTE) laune(kommtAn(s, f.hier?.[g] ?? 0), `${GRUPPEN[g].name}${wo}`);
  if (f.suchende) { const n = Math.abs(f.suchende); sag(f.suchende > 0 ? `${anzahlText(n, 'Mensch sucht', 'Menschen suchen')}${wo || ' dort'} zusätzlich eine Wohnung` : `${anzahlText(n, 'Mensch', 'Menschen')} weniger auf Wohnungssuche`, f.suchende < 0); }
  if (f.raeumt) { const n = Math.min(f.raeumt, gebaeudeVon(p, SPIELER).filter(g => g.typ === 'ruine' && p.bezirk[g.feld] === bezirk).length); if (n) sag(`${anzahlText(n, 'Trümmerfeld wird', 'Trümmerfelder werden')} geräumt`, true); }
  if (!allein) menge(f.ansehen, 'Ansehen');
  if (f.tempo) sag(`${Math.round(Math.abs(f.tempo.mehr) * 100)} % ${f.tempo.mehr > 0 ? 'schnellere' : 'langsamere'} Arbeit, ${anzahlText(f.tempo.monate, 'Monat', 'Monate')} lang`, f.tempo.mehr > 0);
  if (!allein) menge(f.beziehung, 'Beziehungen');
  if (f.laufend) {
    const { geld, stimmung = {}, monate, ab = 0 } = f.laufend, dauer = `, ${ab ? `ab dem ${ab + 1}. Monat, ` : ''}${anzahlText(monate, 'Monat', 'Monate')} lang`;
    if (geld) sag(`${zahl(geld)} Geld im Monat${dauer}`, geld > 0);
    for (const g of GRUPPENLISTE) laune(stimmung[g], GRUPPEN[g].name, dauer);
  }
  if (f.danach) sag(`das hat etwa ${inMonaten(f.danach.monate)} ein Nachspiel`, false);
  return liste.length ? liste : [{ text: 'keine Folgen', gut: true }];
}

/* ---------- Schnapsideen ---------- */

export interface Schnapskarte {
  nr: Schnapsidee;
  titel: string; text: string;
  /** Was die Beraterin dazu sagt */
  rat: string;
  folgen: Folge[];
  /** Monate bis zum Nachspiel, wenn du heute unterschreibst. Was es ist, verrät niemand. */
  nachspielIn: number;
  /** Wovon das Nachspiel abhängt, und wie es heute darum steht */
  bedingung: { text: string; heute: string | null } | null;
  stand: 'offen' | 'laeuft' | 'vorbei';
  /** Warum es gerade nicht geht, oder null */
  grund: string | null;
  /** Was daraus wurde, sobald es sie gab */
  war: string | null;
}
export interface Schnapsansicht {
  gruppen: { nr: Schnapsgruppe; name: string; karten: Schnapskarte[] }[];
  /** Ein Satz, wie es um die Schublade steht */
  lage: string;
  /** Es darf wieder eine erlassen werden. Kosten sind nicht geprüft. */
  frei: boolean;
  /** `wartet`: Das Nachspiel liegt auf dem Tisch. `nachspielIn` ist geschätzt, solange noch etwas anderes ansteht. */
  laeuft: { nr: Schnapsidee; titel: string; seit: string; nachspielIn: number; wartet: boolean } | null;
}

/** Woran ein Nachspiel erinnert */
function schnapserinnerung(s: Staat, art: Ereignisart): string | null {
  const nr = ideeZu(art), x = nr && s.schnaps?.find(l => l.was === nr);
  return x ? `${datum(x.seit)}, deine Schnapsidee: ${satz(schnapswerte(x.was).titel)}` : null;
}

/** Alle Schnapsideen mit Folgen und Stand. null im Testlauf Europa */
export function schnapsansicht(p: Partie): Schnapsansicht | null {
  if (p.umfang !== 'land') return null;
  const s = p.staaten[SPIELER], m = monat(p), letzte = s.schnaps?.at(-1), offen = letzte && letzte.ende === undefined ? letzte : null, termin = schnapstermin(p, s), ruhe = letzte?.ende === undefined ? 0 : letzte.ende + SCHNAPSREGEL.ruhe - m;
  const laeuft = offen && { nr: offen.was, titel: schnapswerte(offen.was).titel, seit: datum(offen.seit), nachspielIn: Math.max(0, termin! - m), wartet: offen.da !== undefined };
  const karte = (nr: Schnapsidee): Schnapskarte => {
    const { titel, text, rat, bedingung } = schnapswerte(nr), x = s.schnaps?.find(l => l.was === nr), { danach: _, ...folgen } = schnapsfolgen(p, nr, x?.seit);
    return {
      nr, titel, text, rat, folgen: ereignisfolgen(p, s, folgen, -1), nachspielIn: nachspielIn(p, nr), stand: !x ? 'offen' : x.ende === undefined ? 'laeuft' : 'vorbei', grund: schnapsProblem(p, s, nr),
      bedingung: bedingung ? { text: bedingung, heute: nr === 'mond' ? s.politik.gesetze.schule ? 'Zurzeit gilt es.' : 'Zurzeit gilt es nicht.' : null } : null,
      war: !x ? null : x.ende === undefined ? `Erlassen im ${datum(x.seit)}.` : `Erlassen im ${datum(x.seit)}. ${satz(ereigniswerte(x.nach!).titel)} Deine Antwort: ${zitat(ereigniswerte(x.nach!).wahlen[x.wahl!].name)}. Darauf die Zeitung: ${zitat(ereigniswerte(x.nach!).wahlen[x.wahl!].schlagzeile!)}`,
    };
  };
  return {
    gruppen: (Object.keys(SCHNAPSGRUPPEN) as Schnapsgruppe[]).map(nr => ({ nr, name: SCHNAPSGRUPPEN[nr], karten: SCHNAPSLISTE.filter(x => schnapswerte(x).gruppe === nr).map(karte) })),
    lage: laeuft ? laeuft.wartet ? `Das Nachspiel von ${zitat(laeuft.titel)} wartet auf deine Antwort.` : `Es läuft: ${zitat(laeuft.titel)}. Das Nachspiel kommt etwa ${inMonaten(Math.max(1, laeuft.nachspielIn))}.`
      : m < SCHNAPSREGEL.ab ? `Das Kabinett ist noch nüchtern. Ab ${datum(SCHNAPSREGEL.ab)} geht hier etwas.` : ruhe > 0 ? `Das Kabinett muss erst wieder nüchtern werden. Weiter geht es ${inMonaten(ruhe)}.`
        : s.schnaps?.length === SCHNAPSLISTE.length ? 'Die Schublade ist leer. Mehr Ideen hat niemand.' : 'Eine darf es sein. Danach braucht das Kabinett Ruhe.',
    frei: !laeuft && m >= SCHNAPSREGEL.ab && ruhe <= 0, laeuft,
  };
}

export interface Zielstand { titel: string; text: string; stand: number; menge: number; in: number; /** Monat der Abrechnung */ bis: string; /** Nur in `europa` */ ansehen: number; /** Zustimmung bei allen, wenn es gelingt */ stimmung: number }
export function zielstand(p: Partie): Zielstand | null {
  const s = p.staaten[SPIELER];
  if (!s.ziel) return null;
  const { titel, text, menge, ansehen, stimmung = ZIELREGEL.stimmung } = zielwerte(s.ziel.was);
  return { titel, text, stand: zielFortschritt(p, s), menge, in: Math.max(0, s.ziel.bis - monat(p)), bis: datum(s.ziel.bis), ansehen, stimmung };
}

/* ---------- Berater ---------- */

/** Wohin ein Klick auf den Rat führt */
export type Beraterziel =
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  /** Ein Feld auf der Karte, auf dem schon etwas steht. Bisher sind das Trümmer. */
  | { art: 'raeumen'; gebaeude: number; feld: number }
  | { art: 'region'; region: number; was: Projekt }
  | { art: 'handel'; ware?: Ware }
  /** Ein Reiter im Büro und was dort gemeint ist */
  | { art: 'staat'; reiter: 'volk' | 'parlament' | 'steuern' | 'bezirke'; steuer?: Steuer; gesetz?: Gesetz; stufe?: number; bezirk?: number }
  /** Der Zettel zum Streit um die Depots */
  | { art: 'streit' };
export interface Beratung {
  text: string; grund: string; dringend: boolean; fehlt: string | null; ziel: Beraterziel | null;
  /** Der Befehl, mit dem der Rat sofort umgesetzt ist. null, wenn es nur ein Hinweis ist */
  aktion: Aktion | null;
}

const zusammen = (a: Mengen, b: Mengen): Mengen => Object.fromEntries(WARENLISTE.map(w => [w, (a[w] ?? 0) + (b[w] ?? 0)]).filter(([, n]) => n));

/** Dieselbe Abwägung, nach der auch die Bots bauen, nur dass hier der Spieler entscheidet. */
export const vorschlaege = (p: Partie): Vorschlag[] => p.umfang === 'land' ? landrat(p) : rat(p, SPIELER, typ => besterPlatz(p, SPIELER, typ) >= 0);

const liefertStrom = ({ aktion: a }: Vorschlag): boolean => a.art === 'kernbau' ? (STROM.erzeugung[a.typ] ?? 0) > 0 : a.art === 'projekt' && a.was in STROM.region;
const stromImBau = (p: Partie): boolean => Object.values(p.gebaeude).some(g => g.staat === SPIELER && !!g.bau && (STROM.erzeugung[g.typ] ?? 0) > 0) || p.regionen.some(r => r.staat === SPIELER && !!r.bau && r.bau.was in STROM.region);

/** Wohin ein Klick führt: aufs Feld, ins Handelsblatt oder auf den passenden Reiter im Büro */
export function zielVon(p: Partie, a: Aktion): Beraterziel | null {
  switch (a.art) {
    case 'bauen': return { art: 'bauen', typ: a.typ, feld: a.feld };
    case 'kernbau': return { art: 'bauen', typ: a.typ, feld: besterPlatz(p, SPIELER, a.typ) };
    case 'abreissen': case 'raeumeStadt': return p.gebaeude[a.gebaeude] ? { art: 'raeumen', gebaeude: a.gebaeude, feld: p.gebaeude[a.gebaeude].feld } : null;
    case 'projekt': return { art: 'region', region: a.region, was: a.was };
    case 'handelsregel': return { art: 'handel', ware: a.ware };
    case 'steuer': return { art: 'staat', reiter: 'steuern', steuer: a.was };
    case 'antrag': return { art: 'staat', reiter: 'parlament', gesetz: a.gesetz };
    case 'besuch': return { art: 'staat', reiter: 'bezirke', bezirk: a.bezirk };
    default: return null;
  }
}
/** Nur was der Spieler mit einem Klick bestätigen kann. Auf seiner Karte wird auf einem Feld gebaut, nicht im Kern. */
function befehlVon(p: Partie, a: Aktion): Aktion | null {
  if (a.art !== 'kernbau') return a;
  const feld = besterPlatz(p, SPIELER, a.typ);
  return feld < 0 ? null : { art: 'bauen', typ: a.typ, feld };
}

const artVon = ({ aktion: a, problem }: Vorschlag): string => problem ?? (a.art === 'bauen' ? a.typ : a.art);

/**
 * Was in `land` auf dem Tisch der Beraterin liegt: das Dringende zuerst, dann was sich gleich umsetzen lässt.
 * Nie zweimal dieselbe Art, damit es eine echte Wahl ist. `alt` lag schon da, dazu kommen höchstens `neue`.
 */
export function landauswahl(p: Partie, liste: readonly Vorschlag[], alt: readonly Vorschlag[] = [], neue: number = LANDRAT.hoechstens): Vorschlag[] {
  const s = p.staaten[SPIELER], wahl: Vorschlag[] = [];
  let frei = neue;
  // Fehlt für etwas Dringendes noch Geld, steht es trotzdem oben: Dann weiß man, wofür man spart.
  // Das Dringendste oder Lohnendste steht zuerst, an zweiter Stelle spätestens das, was gegen den größten Ärger hilft.
  const bezahlbar = liste.filter(v => v.dringend || !fehltDafuer(s, v.kosten, v.geld));
  for (const v of [...bezahlbar.slice(0, 1), ...liste.filter(v => v.vorn), ...bezahlbar, ...liste.slice(0, 1)]) {
    if (wahl.length >= LANDRAT.hoechstens || wahl.some(x => artVon(x) === artVon(v)) || !alt.some(x => x.text === v.text) && frei-- <= 0) continue;
    wahl.push(v);
  }
  return wahl;
}

/** Die Auswahl als Blatt für die Oberfläche. Was noch fehlt, wird jedes Mal frisch gerechnet. */
export function landberatung(p: Partie, auswahl: readonly Vorschlag[]): Beratung[] {
  const s = p.staaten[SPIELER];
  // Ohne eigenen Rat nennt sie, was gerade am meisten kostet, auch wenn es zum Sieg reicht.
  const sorge = !auswahl.length && (wahlstand(p, s)?.sorge ?? teuerster(p, s));
  if (sorge) return [{ text: fuelle(SORGE.titel, { was: sorge.text, punkte: punkteText(Math.max(1, -sorge.zahl)) }), grund: sorge.hilft, dringend: false, fehlt: null, ziel: { art: 'staat', reiter: 'volk' }, aktion: null }];
  if (!auswahl.length) return [{ text: 'Heute kein neuer Rat', grund: 'Schau in die Bezirke, dort steht, was die Leute bewegt.', dringend: false, fehlt: null, ziel: { art: 'staat', reiter: 'bezirke' }, aktion: null }];
  return auswahl.map(v => ({ text: v.text, grund: v.grund, dringend: v.dringend, fehlt: fehltDafuer(s, v.kosten, v.geld), ziel: zielVon(p, v.aktion), aktion: v.aktion }));
}

export function beratung(p: Partie, liste: readonly Vorschlag[]): Beratung[] {
  if (p.umfang === 'land') return landberatung(p, landauswahl(p, liste));
  const s = p.staaten[SPIELER], m = monat(p), rate = handelsrat(p, SPIELER, liste[0]), ergebnis: Beratung[] = [];
  const alsRat = (v: Vorschlag): Beratung => ({
    text: v.text, grund: v.grund, dringend: v.dringend, fehlt: fehltDafuer(s, v.kosten, v.geld),
    ziel: zielVon(p, v.aktion), aktion: befehlVon(p, v.aktion),
  });
  // Bezahlbares, das fast so gut ist, geht vor. So wartet niemand unnötig auf das eine große Vorhaben.
  const best = liste[0], machbar = best && liste.find(v => (v.dringend || v.wert >= best.wert * RAT.fastSoGut) && !fehltDafuer(s, v.kosten, v.geld));
  if (machbar) ergebnis.push(alsRat(machbar));
  // Hauptstadt und Regionen wachsen nebeneinander. Reicht es für beides, steht beides da. Nebensachen kommen erst dran, wenn Geld übrig ist.
  const daneben = machbar && liste.find(v => v.aktion.art !== machbar.aktion.art && (v.wert >= best.wert * RAT.fastSoGut || s.geld > v.geld + machbar.geld + RAT.polster) && !fehltDafuer(s, zusammen(v.kosten, machbar.kosten), v.geld + machbar.geld));
  if (daneben) ergebnis.push(alsRat(daneben));
  const uebrig = WARENLISTE.filter(w => !s.regeln[w] && rate[w].art === 'verkaufen' && s.vorrat[w] > rate[w].schwelle + 12).sort((a, b) => (s.vorrat[b] - rate[b].schwelle) * p.markt[b].preis - (s.vorrat[a] - rate[a].schwelle) * p.markt[a].preis)[0];
  if (uebrig) ergebnis.push({ text: `${WAREN[uebrig].name} verkaufen`, grund: `${Math.floor(s.vorrat[uebrig])} liegen ungenutzt im Lager. Eine Regel verkauft von selbst, was über ${rate[uebrig].schwelle} liegt.`, dringend: false, fehlt: null, ziel: { art: 'handel', ware: uebrig }, aktion: { art: 'handelsregel', ware: uebrig, regel: rate[uebrig] } });
  const { deckung } = strom(p, SPIELER), werk = liste.find(liefertStrom);
  const dunkel = deckung < 0.85 && !!werk && werk !== machbar && werk !== daneben && !stromImBau(p);
  if (dunkel) ergebnis.push({ ...alsRat(werk), dringend: true, grund: `Der Strom reicht nur für ${Math.floor(deckung * 100)} % des Bedarfs. Industrie und Regionen arbeiten entsprechend langsamer.` });
  if (s.politik.zustimmung < 47) ergebnis.push({ text: 'Die Leute wieder gewinnen', grund: `Nur ${Math.round(s.politik.zustimmung)} % stehen hinter dir. Schau nach, was sie verärgert, und bring ein Gesetz ein.`, dringend: s.politik.wahl - m < 10, fehlt: null, ziel: { art: 'staat', reiter: 'volk' }, aktion: null });
  if (best && !machbar && !(dunkel && best === werk)) ergebnis.push(alsRat(best));
  if (!ergebnis.length) ergebnis.push({ text: 'Alles läuft', grund: 'Im Moment lohnt sich kein weiterer Bau. Schau in die Welt, ob jemand Verträge sucht, oder bring ein Gesetz voran.', dringend: false, fehlt: null, ziel: { art: 'handel' }, aktion: null });
  return ergebnis.sort((a, b) => Number(b.dringend) - Number(a.dringend));
}

/* ---------- Staatseditor ---------- */

export interface Staatswahl { land: Offen; groesse: string; rat: string; beschreibung: string; lage: string; regionen: number; profil: Profil }
export const staatsauswahl = (): Staatswahl[] => OFFEN.map(land => {
  const w = landwerte(land);
  return { land, groesse: GROESSEN[w.groesse].name, rat: GROESSEN[w.groesse].rat, beschreibung: w.ziel, lage: w.lage, regionen: REGIONEN.filter(r => r.land === land).length, profil: profilVon(land) };
});

/** Was eine Stärke auf dieser Stufe bewirkt */
export function staerkewirkung(k: Staerke, wert: number): string {
  const tempo = k === 'infrastruktur' || k === 'bildung', n = Math.round((wert - STAERKEREGEL.mittel) * (tempo ? PROJEKTREGEL.staerkeTempo : STAERKEREGEL.jeStufe) * 100);
  return !n ? 'Durchschnitt' : tempo ? `${Math.abs(n)} % ${n > 0 ? 'schneller' : 'langsamer'}` : `${n > 0 ? '+' : '−'}${Math.abs(n)} %`;
}

/** Übernimmt für alle Waren, was der Berater einstellen würde. */
export function uebernimmHandelsrat(p: Partie, best: Vorschlag | null, tue: (a: Aktion) => Ergebnis): Ergebnis {
  const rate = handelsrat(p, SPIELER, best ?? undefined);
  for (const w of WARENLISTE) tue({ art: 'handelsregel', ware: w, regel: rate[w] });
  return { ok: true };
}

export const stromlage = (p: Partie) => strom(p, SPIELER);
export const eigenerPlatz = (p: Partie): number => rangliste(p).findIndex(s => s.nr === SPIELER) + 1;
export const heimat = (p: Partie): number => hauptstadt(p.staaten[SPIELER]);
export const zahlDerStaaten = (p: Partie): number => weltstaaten(p).length;
