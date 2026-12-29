import { BAUREGELN, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { PRESSE } from '../werte/presse';
import { ABRISS } from '../werte/wirtschaft';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { aufKarte, feldAuf, FELDER, klemme, NACHBARN, spalte, umkreis, zeile } from './felder';
import { verteileGebiet } from './gebiet';
import { gibAus } from './haushalt';
import { bezirkVon } from './bezirke';
import { baukosten, eintraege, gebaeudeVon } from './kennzahlen';
import { drucke } from './presse';
import { schickeTraeger, widerrufe } from './traeger';
import type { Ergebnis, Gebaeude, Ladung, Partie, Staat } from './typen';
import { feldkosten, suche } from './wegsuche';

/* ---------- Standort ---------- */

/** Ertrag eines Standorts, 1 = 100 %. Betriebe ohne Standortbedarf haben immer 1. */
export function ertragAuf(p: Partie, typ: GebaeudeTyp, feld: number): number {
  const standort = gebaeudeWerte(typ).standort;
  if (!standort) return 1;
  let treffer = 0;
  umkreis(feld, BAUREGELN.standortRadius, f => {
    if (f === feld) return;
    const frei = !p.bebaut[f] && !p.weg[f];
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
    frei: f => p.besitz[f] === staat && !p.bebaut[f] && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge,
    kosten: f => feldkosten(p, f),
  });
}

const begehbar = (p: Partie, f: number): boolean => !p.bebaut[f] && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge;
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

/** Freie Bauplätze mit Anschluss an ein Lager, gezählt bis `genug`. Abgeschnittenes Land hilft niemandem. */
export const freiesLand = (p: Partie, staat: number, genug: number): number =>
  gebaeudeVon(p, staat).reduce((n, g) => n < genug && istLager(p, staat, g.feld) ? Math.max(n, auslauf(p, staat, g.feld, genug)) : n, 0);

/** Rings um ein Feld im Kreis, gerade Nachbarn und Ecken im Wechsel */
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;

/** Die Antwort hängt nicht vom Gebäudetyp ab und wird beim Suchen von Bauplätzen oft gebraucht. */
const sperren = new WeakMap<Partie, { stand: number; felder: Map<number, boolean> }>();
function versperrtLager(p: Partie, staat: number, feld: number): boolean {
  let m = sperren.get(p);
  if (m?.stand !== p.kartenstand) sperren.set(p, m = { stand: p.kartenstand, felder: new Map() });
  const nr = staat * FELDER + feld;
  let zu = m!.felder.get(nr);
  if (zu === undefined) m!.felder.set(nr, zu = trenntAb(p, staat, feld));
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
function trenntAb(p: Partie, staat: number, feld: number): boolean {
  const { eng, lagerDaneben } = engstelle(p, staat, feld);
  if (!eng && !lagerDaneben) return false;
  let zu = false;
  umkreis(feld, BAUREGELN.auslaufRadius, l => {
    if (zu || !istLager(p, staat, l)) return;
    zu = !nebenan(l).some(f => f !== feld && p.besitz[f] === staat && begehbar(p, f));
    if (zu || !eng) return;
    // Ein Haus darf Land verbrauchen, aber nicht den größten Teil des freien Landes abschneiden.
    const vorher = auslauf(p, staat, l, BAUREGELN.auslauf);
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
  if (p.gelaende[feld] === GELAENDE.gebirge) return 'Im Gebirge kannst du nicht bauen. Nimm ein Feld daneben.';
  if (p.weg[feld]) return 'Hier verläuft ein Weg.';
  return versperrtLager(p, staat, feld) ? 'Das versperrt den letzten Zugang zum Lager. Lass eine Lücke für den Weg.' : null;
}

/** Warum ein sonst freies Feld nicht zu diesem Gebäude passt, oder null */
export function typProblem(p: Partie, typ: GebaeudeTyp, feld: number): string | null {
  const werte = gebaeudeWerte(typ);
  if (werte.standort && ertragAuf(p, typ, feld) < BAUREGELN.mindestErtrag) return werte.standort.grund;
  if (!werte.gebiet) return null;
  if (p.umfang === 'land') return 'Die Grenzen deines Landes stehen fest.';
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
  p.staaten[g.staat].bezirke[bezirkVon(p, g.feld)].aufbau += g.typ === 'wohnhaus' ? 1.5 : 1;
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

export function reisseAb(p: Partie, staat: number, nr: number): Ergebnis {
  const problem = abrissProblem(p, staat, nr);
  if (problem) return { ok: false, grund: problem };
  const g = p.gebaeude[nr], s = p.staaten[staat], werte = gebaeudeWerte(g.typ);
  if (werte.raeumen) return raeume(p, s, g, werte.raeumen);

  // Nicht verschicktes Material liegt noch im Lager und zählt sofort wieder.
  const bezahlt = baukosten(p, s, g.typ), verbaut: Mengen = { ...bezahlt.kosten };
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
  s.bezirke[bezirk].aufbau++;
  if (PRESSE.truemmer.includes(++s.zaehler.geraeumt)) drucke(p, s, 'geraeumt', bezirk, { n: s.zaehler.geraeumt });
  return { ok: true };
}

const lagert = (g: Gebaeude, ware: Ware): number => (g.eingang[ware] ?? 0) + (g.ausgang[ware] ?? 0);
