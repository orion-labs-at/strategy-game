import { BAUREGELN, GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { PRESSE } from '../werte/presse';
import { ABRISS, AUFBAU } from '../werte/wirtschaft';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { abstand, aufKarte, feldAuf, FELDER, klemme, NACHBARN, spalte, umkreis, zeile } from './felder';
import { verteileGebiet } from './gebiet';
import { gibAus } from './haushalt';
import { bezirkVon } from './bezirke';
import { baukosten, eintraege, gebaeudeVon } from './kennzahlen';
import { melde } from './meldungen';
import { drucke } from './presse';
import { stadtBei } from './szenario';
import { schickeTraeger, widerrufe } from './traeger';
import type { Ergebnis, Gebaeude, Ladung, Partie, Staat } from './typen';
import { feldkosten, suche } from './wegsuche';

/* ---------- Standort ---------- */

/** Baut hier das Land selbst: das große Werk, die Kaserne, der Sportplatz? */
export const landBaut = (p: Partie, feld: number): boolean => !!p.belegt?.includes(feld);

/** Ertrag eines Standorts, 1 = 100 %. Betriebe ohne Standortbedarf haben immer 1. */
export function ertragAuf(p: Partie, typ: GebaeudeTyp, feld: number): number {
  const standort = gebaeudeWerte(typ).standort;
  if (!standort) return 1;
  let treffer = 0;
  umkreis(feld, BAUREGELN.standortRadius, f => {
    if (f === feld) return;
    const frei = !p.bebaut[f] && !p.weg[f] && !landBaut(p, f);
    const passt = standort.quelle === 'gras' ? p.gelaende[f] === GELAENDE.gras && frei
      : standort.quelle === 'wald' ? p.gelaende[f] === GELAENDE.wald && frei
      : standort.quelle === 'gebirge' ? p.gelaende[f] === GELAENDE.gebirge
      : standort.quelle === 'fluss' ? p.gelaende[f] === GELAENDE.fluss
      : p.rohstoff[f] === ROHSTOFF[standort.quelle];
    if (passt) treffer++;
  });
  return klemme(treffer / standort.voll, 0, BAUREGELN.hoechstErtrag);
}

export const istLager = (p: Partie, staat: number, feld: number): boolean => {
  const g = p.gebaeude[p.bebaut[feld]];
  return !!g && g.staat === staat && !g.bau && !!gebaeudeWerte(g.typ).lager;
};

/** Weg für Träger: nur im eigenen Gebiet, um Gebäude, Meer und Gebirge herum, gern auf vorhandenen Wegen. Über den Fluss führt eine Brücke. */
export function wegZumLager(p: Partie, staat: number, feld: number): number[] | null {
  return suche(feld, {
    istZiel: f => istLager(p, staat, f),
    frei: f => p.besitz[f] === staat && !p.bebaut[f] && !landBaut(p, f) && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge,
    kosten: f => feldkosten(p, f),
  });
}

const begehbar = (p: Partie, f: number): boolean => !p.bebaut[f] && !landBaut(p, f) && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge;
const nebenan = (feld: number): number[] => NACHBARN.filter(([dx, dy]) => aufKarte(spalte(feld) + dx, zeile(feld) + dy)).map(([dx, dy]) => feldAuf(spalte(feld) + dx, zeile(feld) + dy));

const gesehen = new Int32Array(FELDER), offen = new Int32Array(FELDER);
let runde = 0;
/** Freie Bauplätze, die man von einem Lager aus zu Fuß erreicht. Wege tragen einen weiter, zählen aber nicht mit. Gezählt wird bis `genug`. */
function auslauf(p: Partie, staat: number, lager: number, genug: number, gesperrt = -1): number {
  let n = 0, ende = 1;
  gesehen[lager] = ++runde;
  if (gesperrt >= 0) gesehen[gesperrt] = runde;
  offen[0] = lager;
  for (let i = 0; i < ende && n < genug; i++) for (const [dx, dy] of NACHBARN) {
    const x = spalte(offen[i]) + dx, y = zeile(offen[i]) + dy, f = feldAuf(x, y);
    if (!aufKarte(x, y) || gesehen[f] === runde || p.besitz[f] !== staat || !begehbar(p, f)) continue;
    gesehen[f] = runde;
    offen[ende++] = f;
    if (!p.weg[f]) n++;
  }
  return n;
}

/** Welche dieser Felder einen Weg zu einem Lager haben, wie `wegZumLager`, nur ohne die Wege selbst. Für viele Felder auf einmal ist das weit billiger. */
export function mitAnschluss(p: Partie, staat: number, felder: number[]): boolean[] {
  let ende = 0;
  runde++;
  for (const g of gebaeudeVon(p, staat)) if (istLager(p, staat, g.feld)) { gesehen[g.feld] = runde; offen[ende++] = g.feld; }
  for (let i = 0; i < ende; i++) for (const [dx, dy] of NACHBARN) {
    const x = spalte(offen[i]) + dx, y = zeile(offen[i]) + dy, f = feldAuf(x, y);
    if (!aufKarte(x, y) || gesehen[f] === runde || p.besitz[f] !== staat || !begehbar(p, f)) continue;
    gesehen[f] = runde;
    offen[ende++] = f;
  }
  return felder.map(feld => nebenan(feld).some(f => gesehen[f] === runde));
}

/** Freie Bauplätze mit Anschluss an ein Lager, gezählt bis `genug`. Abgeschnittenes Land hilft niemandem. */
export const freiesLand = (p: Partie, staat: number, genug: number): number =>
  gebaeudeVon(p, staat).reduce((n, g) => n < genug && istLager(p, staat, g.feld) ? Math.max(n, auslauf(p, staat, g.feld, genug)) : n, 0);

/** Rings um ein Feld im Kreis, gerade Nachbarn und Ecken im Wechsel */
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;

/** Die Antwort hängt nicht vom Gebäudetyp ab und wird beim Suchen von Bauplätzen oft gebraucht. */
const sperren = new WeakMap<Partie, { stand: number; felder: Map<number, boolean>; /** So viel freies Land hat jedes Lager vor der Tür */ auslauf: Map<number, number> }>();
function versperrtLager(p: Partie, staat: number, feld: number): boolean {
  let m = sperren.get(p);
  if (m?.stand !== p.kartenstand) sperren.set(p, m = { stand: p.kartenstand, felder: new Map(), auslauf: new Map() });
  const nr = staat * FELDER + feld;
  let zu = m!.felder.get(nr);
  if (zu === undefined) m!.felder.set(nr, zu = trenntAb(p, staat, feld, m!.auslauf));
  return zu;
}

/** Hängen die Nachbarn eines Felds auch ohne dieses Feld zusammen? Sonst könnte ein Haus hier Land abschneiden. */
export function engstelle(p: Partie, staat: number, feld: number): { eng: boolean; lagerDaneben: boolean } {
  let lagerDaneben = false;
  const frei = RING.map(([dx, dy], i) => {
    const x = spalte(feld) + dx, y = zeile(feld) + dy, f = feldAuf(x, y);
    if (!aufKarte(x, y) || p.besitz[f] !== staat) return false;
    const lager = istLager(p, staat, f);
    if (lager && i % 2 === 0) lagerDaneben = true;
    return lager || begehbar(p, f);
  });
  let teile = 0;
  for (let i = 0; i < 8; i += 2) if (frei[i] && !(frei[i + 1] && frei[(i + 2) % 8])) teile++;
  return { eng: teile > 1, lagerDaneben };
}

/** Ringsum zugebaut käme niemand mehr in ein Lager hinein, und kein neuer Weg mehr heraus. */
function trenntAb(p: Partie, staat: number, feld: number, gemerkt: Map<number, number>): boolean {
  const { eng, lagerDaneben } = engstelle(p, staat, feld);
  if (!eng && !lagerDaneben) return false;
  let zu = false;
  umkreis(feld, BAUREGELN.auslaufRadius, l => {
    if (zu || !istLager(p, staat, l)) return;
    zu = !nebenan(l).some(f => f !== feld && p.besitz[f] === staat && begehbar(p, f));
    if (zu || !eng) return;
    // Ein Haus darf Land verbrauchen, aber nicht den größten Teil des freien Landes abschneiden.
    const vorher = gemerkt.get(l) ?? auslauf(p, staat, l, BAUREGELN.auslauf);
    gemerkt.set(l, vorher);
    zu = vorher > 4 && auslauf(p, staat, l, BAUREGELN.auslauf, feld) < vorher * BAUREGELN.auslaufAnteil;
  });
  return zu;
}

/** Warum auf diesem Feld gar nichts stehen kann, oder null */
export function feldProblem(p: Partie, staat: number, feld: number): string | null {
  if (p.gelaende[feld] === GELAENDE.wasser) return 'Auf Wasser kannst du nicht bauen.';
  if (p.besitz[feld] !== staat) return p.umfang === 'land' ? 'Das Feld liegt jenseits der Grenze.' : 'Das Feld gehört dir nicht. Vorposten erweitern dein Gebiet.';
  if (p.gelaende[feld] === GELAENDE.fluss) return 'Im Fluss kannst du nicht bauen. Wege überqueren ihn mit einer Brücke.';
  if (p.bebaut[feld]) return p.gebaeude[p.bebaut[feld]].typ === 'ruine' ? 'Hier liegen Trümmer. Räum sie zuerst weg.' : 'Hier steht schon ein Gebäude.';
  if (landBaut(p, feld)) return 'Hier baut das Land schon etwas Großes.';
  if (p.gelaende[feld] === GELAENDE.gebirge) return 'Im Gebirge kannst du nicht bauen. Nimm ein Feld daneben.';
  if (p.weg[feld]) return 'Hier verläuft ein Weg.';
  return versperrtLager(p, staat, feld) ? 'Das versperrt den letzten Zugang zum Lager. Lass eine Lücke für den Weg.' : null;
}

/** Warum ein sonst freies Feld nicht zu diesem Gebäude passt, oder null */
export function typProblem(p: Partie, typ: GebaeudeTyp, feld: number, ertrag = ertragAuf(p, typ, feld)): string | null {
  const werte = gebaeudeWerte(typ);
  if (werte.standort && ertrag < BAUREGELN.mindestErtrag) return werte.standort.grund;
  if (p.umfang === 'land' && werte.nurEuropa) return werte.gebiet ? 'Die Grenzen deines Landes stehen fest.' : 'Hier lagert jede Stadt selbst. Ein weiteres Lager brauchst du nicht.';
  if (!werte.gebiet) return null;
  let zuNah = false;
  umkreis(feld, BAUREGELN.abstandStellungen, f => {
    const g = p.gebaeude[p.bebaut[f]];
    if (g && gebaeudeWerte(g.typ).gebiet) zuNah = true;
  });
  return zuNah ? 'Zu nah an einem anderen Vorposten oder Regierungssitz.' : null;
}

/** Warum das Feld ungeeignet ist, oder null. Prüft weder Kosten noch Wegeanschluss. */
export const standortProblem = (p: Partie, staat: number, typ: GebaeudeTyp, feld: number): string | null => feldProblem(p, staat, feld) ?? typProblem(p, typ, feld);

/** Was zum Bau noch fehlt, oder null, wenn alles da ist. */
export function fehlt(p: Partie, staat: number, typ: GebaeudeTyp): string | null {
  const s = p.staaten[staat], { kosten, geld } = baukosten(p, s, typ);
  const luecken = eintraege(kosten)
    .filter(([w, n]) => s.vorrat[w] < n)
    .map(([w, n]) => `${Math.ceil(n - s.vorrat[w])} ${WAREN[w].name}`);
  if (s.geld < geld) luecken.push(`${Math.ceil(geld - s.geld)} Geld`);
  return luecken.length ? `Es fehlt: ${luecken.join(', ')}.` : null;
}

export interface Bauvorschau {
  /** Grund, aus dem der Bau nicht geht, oder null */
  grund: string | null;
  ertrag: number;
  /** Weg, der beim Bau entsteht */
  pfad: number[] | null;
  /** Eigene Betriebe, denen Gebäude und Weg Land wegnehmen */
  schadet: { gebaeude: number; vorher: number; nachher: number }[];
}

/** Vollständige Prüfung eines Bauplatzes. Die Oberfläche zeigt sie an, `baue` setzt sie durch. */
export function pruefeBau(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Bauvorschau {
  const ertrag = ertragAuf(p, typ, feld);
  if (gebaeudeWerte(typ).fest || gebaeudeWerte(typ).raeumen) return { grund: 'Dieses Gebäude lässt sich nicht bauen.', ertrag, pfad: null, schadet: [] };
  const problem = standortProblem(p, staat, typ, feld);
  if (problem) return { grund: problem, ertrag, pfad: null, schadet: [] };
  const pfad = wegZumLager(p, staat, feld);
  if (!pfad) return { grund: 'Von hier führt kein Weg zu einem Lager.', ertrag, pfad, schadet: [] };
  return { grund: fehlt(p, staat, typ), ertrag, pfad, schadet: schaden(p, staat, [feld, ...pfad.slice(1, -1)]) };
}

function schaden(p: Partie, staat: number, felder: number[]): Bauvorschau['schadet'] {
  // Nur die Wege werden ausgetauscht, der Spielstand selbst bleibt unberührt.
  const danach = { ...p, weg: [...p.weg] };
  for (const f of felder) danach.weg[f] = 1;
  return gebaeudeVon(p, staat)
    .map(g => ({ gebaeude: g.nr, vorher: g.ertrag, nachher: ertragAuf(danach, g.typ, g.feld) }))
    .filter(s => s.nachher < s.vorher);
}

export interface Neuland {
  /** Felder, die dazukommen */
  felder: number[];
  /** Vorkommen im neuen Land. `erreichbar`: Es gibt dort einen Bauplatz mit Weg zum Lager. */
  vorkommen: { ware: Bodenschatz; erreichbar: boolean }[];
}

export const FOERDERER = { kohle: 'zeche', erz: 'erzmine', oel: 'oelfoerderung' } as const;
export type Bodenschatz = keyof typeof FOERDERER;
export const BODENSCHAETZE = Object.keys(FOERDERER) as Bodenschatz[];

/** Was ein Vorposten auf diesem Feld einbringen würde. Rechnet auf einer Kopie. */
export function neuland(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Neuland {
  const danach: Partie = { ...p, gebaeude: { ...p.gebaeude }, bebaut: [...p.bebaut] };
  setzeGebaeude(danach, staat, typ, feld);
  verteileGebiet(danach);
  const felder: number[] = [];
  for (let f = 0; f < FELDER; f++) if (danach.besitz[f] === staat && p.besitz[f] !== staat) felder.push(f);
  const vorkommen = BODENSCHAETZE
    .filter(ware => felder.some(f => p.rohstoff[f] === ROHSTOFF[ware]))
    .map(ware => ({
      ware,
      erreichbar: felder.some(f => !standortProblem(danach, staat, FOERDERER[ware], f) && wegZumLager(danach, staat, f)),
    }));
  return { felder, vorkommen };
}

/* ---------- Bauen ---------- */

export function setzeGebaeude(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Gebaeude {
  const g: Gebaeude = {
    nr: ++p.nummer, staat, typ, feld, bau: null, pfad: [], ertrag: ertragAuf(p, typ, feld),
    arbeit: 0, imGang: false, eingang: {}, ausgang: {}, traeger: 0,
  };
  if (typ === 'wohnhaus') { g.stufe = 1; g.guete = 0; }
  p.gebaeude[g.nr] = g;
  p.bebaut[feld] = g.nr;
  p.kartenstand++;
  return g;
}

/** Stellt ein fertiges Gebäude samt Weg hin, ohne Kosten. Nur für den Aufbau eines Szenarios. */
export function stelleHin(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Gebaeude {
  const pfad = gebaeudeWerte(typ).raeumen ? [] : wegZumLager(p, staat, feld) ?? [], g = setzeGebaeude(p, staat, typ, feld);
  g.pfad = pfad;
  if (p.gelaende[feld] === GELAENDE.wald) p.gelaende[feld] = GELAENDE.gras;
  zeichneWegeEin(p);
  return g;
}

export function baue(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Ergebnis {
  if (!Object.hasOwn(GEBAEUDE, typ)) return { ok: false, grund: 'Dieses Gebäude gibt es nicht.' };
  if (!Number.isInteger(feld) || feld < 0 || feld >= FELDER) return { ok: false, grund: 'Dieses Feld gibt es nicht.' };
  const { grund, pfad } = pruefeBau(p, staat, typ, feld);
  if (grund || !pfad) return { ok: false, grund: grund ?? 'Hier geht es nicht.' };

  const s = p.staaten[staat], { kosten, geld } = baukosten(p, s, typ);
  gibAus(s, 'bauen', geld);
  for (const [w, n] of eintraege(kosten)) {
    s.vorrat[w] -= n;
    s.buch.ab[w] += n;
  }
  const offen: Ladung[] = eintraege(kosten).map(([ware, menge]) => ({ ware, menge }));
  const g = setzeGebaeude(p, staat, typ, feld);
  g.pfad = pfad;
  g.bezahlt = { geld, kosten: { ...kosten } };
  g.bau = { offen, geliefert: 0, gesamt: offen.reduce((n, l) => n + l.menge, 0), warten: 0, zeit: 0 };
  if (p.gelaende[feld] === GELAENDE.wald) p.gelaende[feld] = GELAENDE.gras;
  zeichneWegeEin(p);
  return { ok: true };
}

/** Wird aufgerufen, wenn der letzte Handgriff an einer Baustelle getan ist. */
export function vollende(p: Partie, g: Gebaeude): void {
  g.bau = null;
  const werte = gebaeudeWerte(g.typ);
  if (werte.gebiet) verteileGebiet(p);
  if (werte.lager) legeWegeNeu(p, g.staat);
  p.kartenstand++;
  // Neue Häuser machen Mut, neue Wohnungen am meisten.
  p.staaten[g.staat].bezirke[bezirkVon(p, g.feld)].aufbau += g.typ === 'wohnhaus' ? AUFBAU.wohnhaus : AUFBAU.sonst;
}

/* ---------- Wege ---------- */

/** Ein Feld ist Weg, wenn ein Gebäude ihn braucht oder eine Landstraße darüberführt. Verlassene Wege verschwinden von selbst. */
export function zeichneWegeEin(p: Partie): void {
  const weg = new Array<number>(FELDER).fill(0);
  for (const f of p.strasse) weg[f] = 1;
  for (const g of Object.values(p.gebaeude)) for (const f of g.pfad.slice(1, -1)) weg[f] = 1;
  p.weg = weg;
  for (const g of Object.values(p.gebaeude)) g.ertrag = ertragAuf(p, g.typ, g.feld);
  p.kartenstand++;
}

/**
 * Sucht für alle Gebäude den nächsten Lagerplatz neu. Träger, die schon unterwegs sind,
 * gehen ihren alten Weg zu Ende, damit keine Ware verloren geht.
 * Gibt die Gebäude zurück, die keinen Weg mehr finden.
 */
function legeWegeNeu(p: Partie, staat: number): Gebaeude[] {
  const abgeschnitten: Gebaeude[] = [];
  for (const g of gebaeudeVon(p, staat)) {
    // Trümmer haben keinen Weg. Ihren sucht erst, wer sie räumt.
    if (gebaeudeWerte(g.typ).fest || gebaeudeWerte(g.typ).raeumen) continue;
    const pfad = wegZumLager(p, staat, g.feld);
    if (pfad) g.pfad = pfad; else abgeschnitten.push(g);
  }
  zeichneWegeEin(p);
  return abgeschnitten;
}

/* ---------- Abriss ---------- */

const kopie = (p: Partie): Partie => JSON.parse(JSON.stringify(p));

/** Warum sich ein Gebäude nicht abreißen lässt, oder null. */
export function abrissProblem(p: Partie, staat: number, nr: number): string | null {
  const g = p.gebaeude[nr];
  if (!g || g.staat !== staat) return 'Dieses Gebäude gehört dir nicht.';
  const werte = gebaeudeWerte(g.typ);
  if (werte.fest) return g.typ === 'sitz' ? 'Der Regierungssitz bleibt stehen.' : 'Das Rathaus bleibt stehen.';
  if (werte.raeumen) {
    const fehlt = Math.ceil(werte.raeumen.geld - p.staaten[staat].geld);
    if (fehlt > 0) return `Räumen kostet ${werte.raeumen.geld} Geld. Es fehlt: ${fehlt} Geld.`;
    return wegZumLager(p, staat, g.feld) ? null : 'Von hier führt kein Weg zu einem Lager. Räum zuerst die Trümmer davor.';
  }
  if (g.bau || !(werte.gebiet || werte.lager)) return null;

  // An einer Kopie ausprobieren, was der Abriss anrichten würde.
  const probe = kopie(p);
  const abgeschnitten = entferne(probe, probe.gebaeude[nr]);
  const ausserhalb = gebaeudeVon(probe, staat).filter(x => probe.besitz[x.feld] !== staat).length;
  if (ausserhalb) return `Geht nicht: ${zahl(ausserhalb)} dann außerhalb deines Gebiets.`;
  if (abgeschnitten.length) return `Geht nicht: ${zahl(abgeschnitten.length)} dann ohne Weg zu einem Lager.`;
  return null;
}

const zahl = (n: number): string => n === 1 ? 'Ein Gebäude stünde' : `${n} Gebäude stünden`;

function entferne(p: Partie, g: Gebaeude): Gebaeude[] {
  delete p.gebaeude[g.nr];
  p.bebaut[g.feld] = 0;
  if (!g.bau && gebaeudeWerte(g.typ).gebiet) verteileGebiet(p);
  return legeWegeNeu(p, g.staat);
}

/** Im Krieg zerstört. Was darin lag, ist weg, und das Feld muss erst geräumt werden. */
export function zerstoere(p: Partie, g: Gebaeude): void { widerrufe(p, g); entferne(p, g); setzeGebaeude(p, g.staat, 'ruine', g.feld); }

/** Zurück gibt es nur, was wirklich bezahlt wurde. Für alles, was am ersten Tag schon stand, zählt der Listenpreis. */
const bezahltFuer = (g: Gebaeude): { geld: number; kosten: Mengen } => g.bezahlt ?? { geld: gebaeudeWerte(g.typ).geld, kosten: gebaeudeWerte(g.typ).kosten };
/** Was ein Abriss zurückbringt, damit es vorher auf dem Knopf stehen kann. Bei Trümmern null */
export function erstattung(g: Gebaeude): { geld: number; kosten: Mengen } | null {
  const { fest, raeumen } = gebaeudeWerte(g.typ), b = bezahltFuer(g), offen = new Map((g.bau?.offen ?? []).map(l => [l.ware, l.menge]));
  if (fest || raeumen) return null;
  return { geld: Math.floor(b.geld * ABRISS.erstattung), kosten: Object.fromEntries(eintraege(b.kosten).map(([w, n]) => { const rest = offen.get(w) ?? 0; return [w, rest + Math.floor((n - rest) * ABRISS.erstattung)]; }).filter(([, n]) => n)) };
}

export function reisseAb(p: Partie, staat: number, nr: number): Ergebnis {
  const problem = abrissProblem(p, staat, nr);
  if (problem) return { ok: false, grund: problem };
  const g = p.gebaeude[nr], s = p.staaten[staat], werte = gebaeudeWerte(g.typ);
  if (werte.raeumen) return raeume(p, s, g, werte.raeumen);

  // Nicht verschicktes Material liegt noch im Lager und zählt sofort wieder.
  const bezahlt = bezahltFuer(g), verbaut: Mengen = { ...bezahlt.kosten };
  for (const l of g.bau?.offen ?? []) {
    s.vorrat[l.ware] += l.menge;
    verbaut[l.ware]! -= l.menge;
  }
  for (const l of widerrufe(p, g)) verbaut[l.ware]! -= l.menge;

  // Den Rest bringt ein Träger zurück: die Hälfte des Materials und alles, was im Betrieb lag.
  const last: Ladung[] = [];
  for (const ware of WARENLISTE) {
    const menge = Math.floor((verbaut[ware] ?? 0) * ABRISS.erstattung) + lagert(g, ware);
    if (menge > 0) last.push({ ware, menge });
  }
  gibAus(s, 'bauen', -Math.floor(bezahlt.geld * ABRISS.erstattung));
  const pfad = g.pfad;
  entferne(p, g);
  if (last.length) {
    schickeTraeger(p, { staat, zweck: 'rueckgabe', heim: 0, lager: p.bebaut[pfad[pfad.length - 1]], zumLager: true, pfad, last });
  }
  return { ok: true };
}

/** Trümmer weichen sofort. Was noch taugt, trägt jemand ins nächste Lager. */
function raeume(p: Partie, s: Staat, g: Gebaeude, { geld, bringt }: { geld: number; bringt: Mengen }): Ergebnis {
  const pfad = wegZumLager(p, s.nr, g.feld)!;
  gibAus(s, 'bauen', geld);
  const bezirk = bezirkVon(p, g.feld);
  entferne(p, g);
  schickeTraeger(p, { staat: s.nr, zweck: 'rueckgabe', heim: 0, lager: p.bebaut[pfad[pfad.length - 1]], zumLager: true, pfad, last: eintraege(bringt).map(([ware, menge]) => ({ ware, menge })) });
  s.bezirke[bezirk].aufbau += AUFBAU.sonst;
  if (PRESSE.truemmer.includes(++s.zaehler.geraeumt)) drucke(p, s, 'geraeumt', bezirk, { n: s.zaehler.geraeumt });
  if (p.umfang === 'land' && !inStadt(p, s.nr, g.feld).length) melde(p, s.nr, `${stadtBei(p, g.feld)} ist wieder frei. Das letzte Trümmerfeld ist geräumt. Baust du alt oder neu auf?`, 'gut', g.feld);
  return { ok: true };
}

/** Trümmer derselben Stadt wie dieses Feld und was davon heute geht. `bezahlbar` zählt, wie viele die Kasse hergibt. */
export interface Stadtruinen { stadt: string; ruinen: number; bezahlbar: number; geld: number }
const inStadt = (p: Partie, staat: number, feld: number): Gebaeude[] => { const stadt = stadtBei(p, feld); return gebaeudeVon(p, staat).filter(g => g.typ === 'ruine' && stadtBei(p, g.feld) === stadt); };
export function stadtruinen(p: Partie, staat: number, nr: number): Stadtruinen | null {
  const g = p.gebaeude[nr], { geld } = gebaeudeWerte('ruine').raeumen!;
  if (p.umfang !== 'land' || g?.typ !== 'ruine' || g.staat !== staat) return null;
  const ruinen = inStadt(p, staat, g.feld).length, bezahlbar = Math.min(ruinen, Math.floor(p.staaten[staat].geld / geld));
  return { stadt: stadtBei(p, g.feld), ruinen, bezahlbar, geld: bezahlbar * geld };
}

/** Räumt alles, was von einer Stadt noch in Trümmern liegt, soweit Geld und Wege reichen. Von außen nach innen, denn jedes freie Feld macht den Weg zum nächsten auf. */
export function raeumeStadt(p: Partie, staat: number, nr: number): Ergebnis {
  const lage = stadtruinen(p, staat, nr), s = p.staaten[staat], { raeumen } = gebaeudeWerte('ruine');
  if (!lage) return { ok: false, grund: 'Hier liegen keine Trümmer.' };
  if (!lage.bezahlbar) return { ok: false, grund: abrissProblem(p, staat, nr) ?? 'Dafür fehlt Geld.' };
  const { feld } = p.gebaeude[nr];
  let n = 0;
  for (let i = 0; i < lage.bezahlbar; i++) {
    const g = inStadt(p, staat, feld).find(x => wegZumLager(p, staat, x.feld));
    if (!g) break;
    raeume(p, s, g, raeumen!);
    n++;
  }
  return n ? { ok: true } : { ok: false, grund: 'Von hier führt kein Weg zu einem Lager. Räum zuerst die Trümmer davor.' };
}

/** Ein Bauherr räumt auf eigene Rechnung: bis zu `n` Trümmerfelder im Bezirk, dicht beieinander. */
export function raeumeBezirk(p: Partie, s: Staat, bezirk: number, n: number): void {
  const da = gebaeudeVon(p, s.nr).filter(g => g.typ === 'ruine' && bezirkVon(p, g.feld) === bezirk);
  if (!da.length) return;
  for (const g of da.sort((a, b) => abstand(a.feld, da[0].feld) - abstand(b.feld, da[0].feld) || a.nr - b.nr).slice(0, n)) { entferne(p, g); s.bezirke[bezirk].aufbau += AUFBAU.sonst; }
}

const lagert = (g: Gebaeude, ware: Ware): number => (g.eingang[ware] ?? 0) + (g.ausgang[ware] ?? 0);
