/**
 * Weltteil der Schnittstelle: Karte, Regionen, Handel, Staaten, Entscheidungen und Berater.
 * Hier wird nur gelesen und übersetzt. Die Oberfläche bekommt alles über `schnittstelle.ts`.
 */
import {
  besterPlatz, beziehung, bewerteVertrag, bilanz, eintraege, fehltDafuer, handelsrat, hauptstadt, istHauptstadt, monat, neben, profilVon, projektHindernis, projektwerte, punkte, rangliste, rat,
  regionenVon, regionErtrag, routen, seewege, strom, vertraegeVon, vertragProblem, vertragsfluss, wahlProblem, weltform, weltstaaten, zielauswahl, zielFortschritt,
  type Aktion, type Ergebnis, type Handelsregel, type Partie, type Profil, type Region, type Staat, type Vorschlag,
} from './logik';
import { REKORDE, RAT, type Rekord } from './werte/bots';
import { ereigniswerte, WELTLAGEN, type Folgen } from './werte/ereignisse';
import type { GebaeudeTyp } from './werte/gebaeude';
import { GRUNDPREIS, stufeDerBeziehung, VERTRAG } from './werte/handel';
import { GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE } from './werte/politik';
import { LANDSCHAFTEN, PROJEKTE, PROJEKTREGEL, STROM, STUFEN, VERKEHR, type Projekt } from './werte/regionen';
import { SPIELER } from './werte/staaten';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { EUROPA } from './werte/europa';
import { GROESSEN, landwerte, MEERE, OFFEN, REGIONEN, STAERKEN, STAERKENLISTE, STAERKEREGEL, type Flagge, type Landschaft, type Offen, type Staerke } from './werte/welt';
import { ZIELE } from './werte/ziele';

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
    weltlage: p.weltlage && { text: WELTLAGEN[p.weltlage.nr].text, ware: WELTLAGEN[p.weltlage.nr].ware, teurer: WELTLAGEN[p.weltlage.nr].faktor > 1, in: Math.max(0, p.weltlage.bis - m) },
    rekorde: (Object.keys(REKORDE) as Rekord[]).map(r => {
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

export function regionsauskunft(p: Partie, i: number, vorschlaege: readonly Vorschlag[]): Regionsauskunft {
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
    if (was === 'kohle') f.push({ text: 'Rauch verärgert die Bürgerbewegung', gut: false });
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
  /** Überschuss im Monat ohne freien Handel, Verträge eingerechnet */
  fluss: number;
  eingefuhrt: number; ausgefuhrt: number;
  regel: Handelsregel | null;
  /** So würde es der Berater machen. */
  rat: Handelsregel;
}
export interface Vertragszeile { nr: number; partner: number; name: string; flagge: Flagge; liefert: boolean; ware: Ware; menge: number; preis: number; markt: number; in: number; stockt: boolean }
export interface Handelsansicht { waren: Handelszeile[]; vertraege: Vertragszeile[]; hoechstens: number; einnahmen: number }

export function handelsansicht(p: Partie, best: Vorschlag | null): Handelsansicht {
  const s = p.staaten[SPIELER], b = bilanz(p, SPIELER), rate = handelsrat(p, SPIELER, best ?? undefined), m = monat(p);
  return {
    waren: WARENLISTE.map(w => ({
      ware: w, name: WAREN[w].name, preis: p.markt[w].preis, ueblich: GRUNDPREIS[w], trend: p.markt[w].preis - p.markt[w].vorher, vorrat: s.vorrat[w], fluss: b.zu[w] - b.ab[w] + vertragsfluss(p, SPIELER, w),
      eingefuhrt: s.vormonat.einfuhr[w], ausgefuhrt: s.vormonat.ausfuhr[w], regel: s.regeln[w] ?? null, rat: rate[w],
    })),
    vertraege: vertraegeVon(p, SPIELER).map(v => {
      const partner = v.von === SPIELER ? v.an : v.von, { name, flagge } = p.staaten[partner].profil;
      return { nr: v.nr, partner, name, flagge, liefert: v.von === SPIELER, ware: v.ware, menge: v.menge, preis: v.preis, markt: p.markt[v.ware].preis, in: Math.max(0, v.bis - m), stockt: v.flaute > 0 };
    }),
    hoechstens: VERTRAG.jeStaat, einnahmen: s.vormonat.handel,
  };
}

export type Vertragsentwurf = Omit<Extract<Aktion, { art: 'vertrag' }>, 'art'>;
/** Was der Partner heute dazu sagen würde. Fragen kostet nichts. */
export function pruefeVertrag(p: Partie, a: Vertragsentwurf): { ja: boolean; text: string; imMonat: number } {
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
export function dossier(p: Partie, nr: number): Dossier {
  const s = p.staaten[nr], b = bilanz(p, nr), fluss = (w: Ware) => b.zu[w] - b.ab[w] + vertragsfluss(p, nr, w), weg = nr === SPIELER ? null : routen(p)[SPIELER][nr];
  return {
    ...staatszeile(p, s, rangliste(p).indexOf(s) + 1),
    beschreibung: landwerte(s.profil.land).ziel,
    staerken: STAERKENLISTE.map(k => ({ ...STAERKEN[k], wert: s.profil.staerken[k] })),
    plan: s.plan && { text: s.plan.text, grund: s.plan.grund }, taten: [...s.taten].reverse(),
    ziel: s.ziel && `${ZIELE[s.ziel.was].titel}: ${ZIELE[s.ziel.was].text}`,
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
  art: 'ereignis' | 'angebot' | 'ziel';
  titel: string; text: string;
  /** Monate Bedenkzeit, null = eilt nicht */
  in: number | null;
  wahlen: { name: string; text: string; folgen: Folge[]; grund: string | null; aktion: Aktion }[];
}

export function entscheidungen(p: Partie): Entscheidung[] {
  const s = p.staaten[SPIELER], m = monat(p), liste: Entscheidung[] = [];
  if (s.ereignis) {
    const w = ereigniswerte(s.ereignis.art);
    liste.push({
      schluessel: `e-${s.ereignis.art}-${s.ereignis.bis}`, art: 'ereignis', titel: w.titel, text: w.text, in: Math.max(0, s.ereignis.bis - m),
      wahlen: w.wahlen.map((x, i) => ({ name: x.name, text: x.text, folgen: ereignisfolgen(x.folgen), grund: wahlProblem(s, x), aktion: { art: 'entscheide', wahl: i } })),
    });
  }
  for (const a of p.angebote.filter(x => x.von === SPIELER || x.an === SPIELER)) {
    const kaufe = a.an === SPIELER, { name } = p.staaten[kaufe ? a.von : a.an].profil, ware = WAREN[a.ware].name, fracht = kaufe ? routen(p)[a.von][a.an]?.fracht ?? 0 : 0, markt = p.markt[a.ware].preis, geld = a.menge * (a.preis + fracht);
    liste.push({
      schluessel: `a-${a.nr}`, art: 'angebot', titel: `${name} schlägt einen Vertrag vor`, text: a.grund, in: Math.max(0, a.bis - m),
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
  if (!s.ziel && m >= s.zielAb) liste.push({
    schluessel: `z-${s.zielAb}`, art: 'ziel', titel: 'Wofür steht dein Land?', text: 'Ruf ein Staatsziel aus. Erreichst du es in der Frist, wächst dein Ansehen in der Welt.', in: null,
    wahlen: zielauswahl(p, s).map(z => ({ name: ZIELE[z].titel, text: `${ZIELE[z].text}, in ${ZIELE[z].monate} Monaten`, folgen: [{ text: `+${ZIELE[z].ansehen} Ansehen`, gut: true }], grund: null, aktion: { art: 'staatsziel', was: z } })),
  });
  return liste;
}
const rund2 = (n: number): string => n.toFixed(2).replace('.', ',');

function ereignisfolgen(f: Folgen): Folge[] {
  const liste: Folge[] = [], nimm = (n: number | undefined, text: string) => { if (n) liste.push({ text: `${n > 0 ? '+' : '−'}${Math.abs(n)} ${text}`, gut: n > 0 }); };
  nimm(f.geld, 'Geld');
  for (const [w, n] of eintraege(f.vorrat ?? {})) nimm(n, WAREN[w].name);
  for (const g of GRUPPENLISTE) nimm(f.stimmung?.[g], GRUPPEN[g].name);
  nimm(f.ansehen, 'Ansehen');
  if (f.tempo) liste.push({ text: `${Math.round(Math.abs(f.tempo.mehr) * 100)} % ${f.tempo.mehr > 0 ? 'schnellere' : 'langsamere'} Arbeit, ${f.tempo.monate} Monate`, gut: f.tempo.mehr > 0 });
  nimm(f.beziehung, 'Beziehungen');
  return liste.length ? liste : [{ text: 'keine Folgen', gut: true }];
}

export interface Zielstand { titel: string; text: string; stand: number; menge: number; in: number; ansehen: number }
export function zielstand(p: Partie): Zielstand | null {
  const s = p.staaten[SPIELER];
  return s.ziel && { titel: ZIELE[s.ziel.was].titel, text: ZIELE[s.ziel.was].text, stand: zielFortschritt(p, s), menge: ZIELE[s.ziel.was].menge, in: Math.max(0, s.ziel.bis - monat(p)), ansehen: ZIELE[s.ziel.was].ansehen };
}

/* ---------- Berater ---------- */

/** Wohin ein Klick auf den Rat führt */
export type Beraterziel = { art: 'bauen'; typ: GebaeudeTyp; feld: number } | { art: 'region'; region: number; was: Projekt } | { art: 'handel' } | { art: 'staat'; reiter: 'volk' | 'parlament' };
export interface Beratung { text: string; grund: string; dringend: boolean; fehlt: string | null; ziel: Beraterziel | null }

const zusammen = (a: Mengen, b: Mengen): Mengen => Object.fromEntries(WARENLISTE.map(w => [w, (a[w] ?? 0) + (b[w] ?? 0)]).filter(([, n]) => n));

/** Dieselbe Abwägung, nach der auch die Bots bauen, nur dass hier der Spieler entscheidet. */
export const vorschlaege = (p: Partie): Vorschlag[] => rat(p, SPIELER, typ => besterPlatz(p, SPIELER, typ) >= 0);

const liefertStrom = ({ aktion: a }: Vorschlag): boolean => a.art === 'kernbau' ? (STROM.erzeugung[a.typ] ?? 0) > 0 : a.art === 'projekt' && a.was in STROM.region;
const stromImBau = (p: Partie): boolean => Object.values(p.gebaeude).some(g => g.staat === SPIELER && !!g.bau && (STROM.erzeugung[g.typ] ?? 0) > 0) || p.regionen.some(r => r.staat === SPIELER && !!r.bau && r.bau.was in STROM.region);

export function beratung(p: Partie, liste: readonly Vorschlag[]): Beratung[] {
  const s = p.staaten[SPIELER], m = monat(p), rate = handelsrat(p, SPIELER, liste[0]), ergebnis: Beratung[] = [];
  const alsRat = (v: Vorschlag): Beratung => ({
    text: v.text, grund: v.grund, dringend: v.dringend, fehlt: fehltDafuer(s, v.kosten, v.geld),
    ziel: v.aktion.art === 'kernbau' ? { art: 'bauen', typ: v.aktion.typ, feld: besterPlatz(p, SPIELER, v.aktion.typ) } : v.aktion.art === 'projekt' ? { art: 'region', region: v.aktion.region, was: v.aktion.was } : null,
  });
  // Bezahlbares, das fast so gut ist, geht vor. So wartet niemand unnötig auf das eine große Vorhaben.
  const best = liste[0], machbar = best && liste.find(v => (v.dringend || v.wert >= best.wert * RAT.fastSoGut) && !fehltDafuer(s, v.kosten, v.geld));
  if (machbar) ergebnis.push(alsRat(machbar));
  // Hauptstadt und Regionen wachsen nebeneinander. Reicht es für beides, steht beides da. Nebensachen kommen erst dran, wenn Geld übrig ist.
  const daneben = machbar && liste.find(v => v.aktion.art !== machbar.aktion.art && (v.wert >= best.wert * RAT.fastSoGut || s.geld > v.geld + machbar.geld + RAT.polster) && !fehltDafuer(s, zusammen(v.kosten, machbar.kosten), v.geld + machbar.geld));
  if (daneben) ergebnis.push(alsRat(daneben));
  const uebrig = WARENLISTE.filter(w => !s.regeln[w] && rate[w].art === 'verkaufen' && s.vorrat[w] > rate[w].schwelle + 12).sort((a, b) => (s.vorrat[b] - rate[b].schwelle) * p.markt[b].preis - (s.vorrat[a] - rate[a].schwelle) * p.markt[a].preis)[0];
  if (uebrig) ergebnis.push({ text: `${WAREN[uebrig].name} verkaufen`, grund: `${Math.floor(s.vorrat[uebrig])} liegen ungenutzt im Lager. Eine Regel verkauft von selbst, was über ${rate[uebrig].schwelle} liegt.`, dringend: false, fehlt: null, ziel: { art: 'handel' } });
  const { deckung } = strom(p, SPIELER), werk = liste.find(liefertStrom);
  const dunkel = deckung < 0.85 && !!werk && werk !== machbar && werk !== daneben && !stromImBau(p);
  if (dunkel) ergebnis.push({ ...alsRat(werk), dringend: true, grund: `Der Strom reicht nur für ${Math.floor(deckung * 100)} % des Bedarfs. Industrie und Regionen arbeiten entsprechend langsamer.` });
  if (s.politik.zustimmung < 47) ergebnis.push({ text: 'Die Leute wieder gewinnen', grund: `Nur ${Math.round(s.politik.zustimmung)} % stehen hinter dir. Schau nach, was sie verärgert, und bring ein Gesetz ein.`, dringend: s.politik.wahl - m < 10, fehlt: null, ziel: { art: 'staat', reiter: 'volk' } });
  if (best && !machbar && !(dunkel && best === werk)) ergebnis.push(alsRat(best));
  if (!ergebnis.length) ergebnis.push({ text: 'Alles läuft', grund: 'Im Moment lohnt sich kein weiterer Bau. Schau in die Welt, ob jemand Verträge sucht, oder bring ein Gesetz voran.', dringend: false, fehlt: null, ziel: { art: 'handel' } });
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
