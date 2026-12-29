import { BAUREGELN, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GELAENDE, ROHSTOFF } from '../werte/karte';
import { ABRISS } from '../werte/wirtschaft';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { aufKarte, feldAuf, FELDER, klemme, NACHBARN, spalte, umkreis, zeile } from './felder';
import { verteileGebiet } from './gebiet';
import { eintraege, gebaeudeVon } from './kennzahlen';
import { schickeTraeger, widerrufe } from './traeger';
import type { Ergebnis, Gebaeude, Ladung, Partie } from './typen';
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
function wegZumLager(p: Partie, staat: number, feld: number): number[] | null {
  return suche(feld, {
    istZiel: f => istLager(p, staat, f),
    frei: f => p.besitz[f] === staat && !p.bebaut[f] && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge,
    kosten: f => feldkosten(p, f),
  });
}

const begehbar = (p: Partie, f: number): boolean => !p.bebaut[f] && p.gelaende[f] !== GELAENDE.wasser && p.gelaende[f] !== GELAENDE.gebirge;
const nebenan = (feld: number): number[] => NACHBARN.filter(([dx, dy]) => aufKarte(spalte(feld) + dx, zeile(feld) + dy)).map(([dx, dy]) => feldAuf(spalte(feld) + dx, zeile(feld) + dy));

/** Ringsum zugebaut käme niemand mehr in ein Lager hinein. */
const versperrtLager = (p: Partie, staat: number, feld: number): boolean =>
  nebenan(feld).some(l => istLager(p, staat, l) && !nebenan(l).some(f => f !== feld && begehbar(p, f)));

/** Warum das Feld ungeeignet ist, oder null. Prüft weder Kosten noch Wegeanschluss. */
export function standortProblem(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): string | null {
  const werte = gebaeudeWerte(typ);
  if (p.gelaende[feld] === GELAENDE.wasser) return 'Auf Wasser kannst du nicht bauen.';
  if (p.besitz[feld] !== staat) return 'Das Feld gehört dir nicht. Vorposten erweitern dein Gebiet.';
  if (p.gelaende[feld] === GELAENDE.fluss) return 'Im Fluss kannst du nicht bauen. Wege überqueren ihn mit einer Brücke.';
  if (p.bebaut[feld]) return 'Hier steht schon ein Gebäude.';
  if (p.gelaende[feld] === GELAENDE.gebirge) return 'Im Gebirge kannst du nicht bauen. Nimm ein Feld daneben.';
  if (p.weg[feld]) return 'Hier verläuft ein Weg.';
  if (versperrtLager(p, staat, feld)) return 'Das versperrt den letzten Zugang zum Lager.';
  if (werte.standort && ertragAuf(p, typ, feld) < BAUREGELN.mindestErtrag) return werte.standort.grund;
  if (werte.gebiet) {
    let zuNah = false;
    umkreis(feld, BAUREGELN.abstandStellungen, f => {
      const g = p.gebaeude[p.bebaut[f]];
      if (g && gebaeudeWerte(g.typ).gebiet) zuNah = true;
    });
    if (zuNah) return 'Zu nah an einem anderen Vorposten oder Regierungssitz.';
  }
  return null;
}

/** Was zum Bau noch fehlt, oder null, wenn alles da ist. */
export function fehlt(p: Partie, staat: number, typ: GebaeudeTyp): string | null {
  const { kosten, geld } = gebaeudeWerte(typ), s = p.staaten[staat];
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
  if (gebaeudeWerte(typ).fest) return { grund: 'Dieses Gebäude lässt sich nicht bauen.', ertrag, pfad: null, schadet: [] };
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
  vorkommen: { ware: 'erz' | 'oel'; erreichbar: boolean }[];
}

export const FOERDERER = { erz: 'erzmine', oel: 'oelfoerderung' } as const;

/** Was ein Vorposten auf diesem Feld einbringen würde. Rechnet auf einer Kopie. */
export function neuland(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Neuland {
  const danach: Partie = { ...p, gebaeude: { ...p.gebaeude }, bebaut: [...p.bebaut] };
  setzeGebaeude(danach, staat, typ, feld);
  verteileGebiet(danach);
  const felder: number[] = [];
  for (let f = 0; f < FELDER; f++) if (danach.besitz[f] === staat && p.besitz[f] !== staat) felder.push(f);
  const vorkommen = (['erz', 'oel'] as const)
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
  p.gebaeude[g.nr] = g;
  p.bebaut[feld] = g.nr;
  return g;
}

export function baue(p: Partie, staat: number, typ: GebaeudeTyp, feld: number): Ergebnis {
  const { grund, pfad } = pruefeBau(p, staat, typ, feld);
  if (grund || !pfad) return { ok: false, grund: grund ?? 'Hier geht es nicht.' };

  const { kosten, geld } = gebaeudeWerte(typ), s = p.staaten[staat];
  s.geld -= geld;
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
}

/* ---------- Wege ---------- */

/** Ein Feld ist Weg, wenn ein Gebäude ihn braucht. Verlassene Wege verschwinden von selbst. */
function zeichneWegeEin(p: Partie): void {
  const weg = new Array<number>(FELDER).fill(0);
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
    if (gebaeudeWerte(g.typ).fest) continue;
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
  if (werte.fest) return 'Der Regierungssitz bleibt stehen.';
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

  // Nicht verschicktes Material liegt noch im Lager und zählt sofort wieder.
  const verbaut: Mengen = { ...werte.kosten };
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
  s.geld += Math.floor(werte.geld * ABRISS.erstattung);
  const pfad = g.pfad;
  entferne(p, g);
  if (last.length) {
    schickeTraeger(p, { staat, zweck: 'rueckgabe', heim: 0, lager: p.bebaut[pfad[pfad.length - 1]], zumLager: true, pfad, last });
  }
  return { ok: true };
}

const lagert = (g: Gebaeude, ware: Ware): number => (g.eingang[ware] ?? 0) + (g.ausgang[ware] ?? 0);
