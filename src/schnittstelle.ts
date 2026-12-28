/**
 * Einzige Verbindung zwischen Spiellogik und Ansicht.
 *
 * Die Ansicht liest `karte()` und `lage()`, schickt Befehle und meldet mit `vergehe()`,
 * wie viel echte Zeit vergangen ist. Den Spielstand selbst bekommt sie nie in die Hand.
 * Änderungen an dieser Datei brauchen die Zustimmung von Claude und Grok.
 */
import {
  abrissProblem, alsText, arbeitskraefte, arbeitstempo, ausText, besetzung, datum, eintraege, fuehreAus, gebaeudeVon, lage as lageVon,
  landflaeche, monat, neuePartie, neuland, pruefeBau, rundweg, schritt, spalte, standortProblem, stellen, wohnraum, zeile, FELDER,
  type Bauvorschau, type Ergebnis, type Gebaeude, type Ladung, type Lage, type Meldung, type Neuland, type Partie, type Traeger,
} from './logik';
import { BAUMENUE, gebaeudeWerte, type GebaeudeTyp } from './werte/gebaeude';
import { KARTENBREITE } from './werte/karte';
import { SPIELER, STAATEN } from './werte/staaten';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { BETRIEB, TRAEGER } from './werte/wirtschaft';
import { AUTOSPEICHERN_MONATE, SCHRITT_SEKUNDEN, SEKUNDEN_PRO_MONAT, TEMPI } from './werte/zeit';

export type { Ergebnis, GebaeudeTyp, Ladung, Lage, Mengen, Meldung, Neuland, Ware };
export { datum } from './logik';
export { GELAENDE, ROHSTOFF } from './werte/karte';
export { AUTOSPEICHERN_MONATE, TEMPI, WAREN, WARENLISTE };

export type Tempo = (typeof TEMPI)[number];

/* ---------- Was die Ansicht zu sehen bekommt ---------- */

/** Felder liegen zeilenweise: Feld = y * breite + x. */
export interface Karte {
  breite: number;
  /** Steigt bei jeder Änderung an Wegen, Gebäuden oder Gebiet. Nur dann neu zeichnen. */
  stand: number;
  /** Werte aus GELAENDE */
  gelaende: readonly number[];
  /** Werte aus ROHSTOFF */
  rohstoff: readonly number[];
  /** Staatsnummer je Feld, -1 = niemand */
  besitz: readonly number[];
  /** 1 = Weg, auf einem Flussfeld eine Brücke */
  weg: readonly number[];
  /** Gebäudenummer je Feld, 0 = frei */
  bebaut: readonly number[];
}

export interface GebaeudeAnsicht {
  nr: number;
  typ: GebaeudeTyp;
  name: string;
  staat: number;
  feld: number;
  x: number;
  y: number;
  /** Nur bei Baustellen, sonst null. Beide Werte 0 bis 1. */
  bau: { fortschritt: number; material: number } | null;
  /** Fortschritt des laufenden Arbeitsgangs, 0 bis 1. null, wenn gerade nichts läuft. */
  arbeit: number | null;
  /** Ein Satz für das Infofenster, mit Einstufung */
  lage: Lage;
  /** Woran es hängt, oder null, wenn alles läuft */
  wartegrund: string | null;
  /** Ertrag des Standorts, 1 = 100 % */
  ertrag: number;
  /** Weg zum Lager, beide Enden eingeschlossen */
  pfad: readonly number[];
  /** Waren, die gerade im Betrieb liegen */
  lager: { eingang: Mengen; ausgang: Mengen };
}

export interface TraegerAnsicht {
  nr: number;
  staat: number;
  zweck: Traeger['zweck'];
  /** Position in Feldern mit Nachkommastellen, schon zwischen den Rechenschritten geglättet */
  x: number;
  y: number;
  /** Gehrichtung in Feldern: -1, 0 oder 1 */
  dx: number;
  dy: number;
  /** Leer, wenn er nichts trägt */
  last: readonly Ladung[];
  zumLager: boolean;
  /** Gebäude, für das er arbeitet, oder 0 */
  gebaeude: number;
}

export interface Uebersicht {
  startwert: number;
  /** `anteil`: wie weit der laufende Monat ist, 0 bis 1 */
  zeit: { monat: number; anteil: number; datum: string; pause: boolean; tempo: Tempo };
  staat: {
    nr: number; name: string; farbe: string; geld: number; vorrat: Readonly<Record<Ware, number>>;
    einwohner: number; wohnraum: number; arbeitskraefte: number; stellen: number;
    /** 0 = alle satt, 1 = Hungersnot */
    hunger: number;
    /** Anteil der besetzten Stellen, 0 bis 1 */
    besetzung: number;
    /** Ergebnis des letzten vollen Monats */
    vormonat: { geld: number; steuern: number; verkauf: number; unterhalt: number; zu: Readonly<Record<Ware, number>>; ab: Readonly<Record<Ware, number>> };
  };
  gebaeude: GebaeudeAnsicht[];
  traeger: TraegerAnsicht[];
  /** Älteste zuerst. Neu ist, was eine höhere `nr` hat als die zuletzt gezeigte. */
  meldungen: readonly Readonly<Meldung>[];
}

/** Alles, was über ein einzelnes Gebäude zu sagen ist */
export interface Auskunft {
  beschreibung: string;
  /** Lässt sich nicht abreißen */
  fest: boolean;
  arbeiter: number;
  wohnraum: number;
  /** Radius des Gebiets in Feldern, 0 = keines */
  gebiet: number;
  /** Zahl der Betriebe, die hierher liefern. null, wenn es kein Lager ist. */
  kunden: number | null;
  /** Felder des Staates, nur beim Regierungssitz */
  land: number | null;
  /** Strecke zum Lager in Feldern */
  weg: number;
  material: { da: number; gesamt: number } | null;
  betrieb: {
    /** null, wenn der Betrieb keinen besonderen Standort braucht */
    ertrag: number | null;
    /** Sekunden je Arbeitsgang beim jetzigen Tempo, null = steht still */
    dauer: number | null;
    /** Sekunden, die der Träger hin und zurück braucht */
    rundweg: number;
    eingang: { ware: Ware; menge: number; da: number; platz: number }[];
    ausgang: { ware: Ware; menge: number; da: number; platz: number }[];
  } | null;
  /** Der eigene Träger, wenn er unterwegs ist */
  traeger: { last: readonly Ladung[]; zumLager: boolean } | null;
}

export interface Bauprobe extends Bauvorschau {
  /** Nur bei Gebäuden, die Gebiet bringen */
  neuland: Neuland | null;
  /** Der Weg ist so weit, dass der Träger die Arbeit bremst. */
  bremst: boolean;
  /** Braucht einen besonderen Standort, `ertrag` ist also aussagekräftig */
  standort: boolean;
}

export interface Bauangebot {
  gruppe: string;
  typ: GebaeudeTyp;
  name: string;
  beschreibung: string;
  kosten: Mengen;
  geld: number;
  /** Reine Bauzeit in Sekunden bei Tempo 1 */
  bauzeit: number;
}

/* ---------- Was die Ansicht tun kann ---------- */

export type Befehl =
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  /** Reißt ab. Bei einer Baustelle bricht der Befehl den Bau ab. */
  | { art: 'abreissen'; gebaeude: number }
  | { art: 'pause'; an: boolean }
  | { art: 'tempo'; tempo: Tempo };

export interface Spiel {
  karte(): Karte;
  lage(): Uebersicht;
  bauangebot(): Bauangebot[];
  /** Prüft einen Bauplatz, ohne etwas zu ändern. `grund` ist null, wenn der Bau geht. */
  pruefeBau(typ: GebaeudeTyp, feld: number): Bauprobe;
  /** Alle Felder, die sich vom Standort her eignen. Kosten und Wege sind nicht geprüft, dafür geht es schnell. */
  bauplaetze(typ: GebaeudeTyp): number[];
  auskunft(gebaeude: number): Auskunft | null;
  /** Grund, aus dem der Abriss nicht geht, oder null */
  pruefeAbriss(gebaeude: number): string | null;
  /** Abgelehnte Befehle ändern nichts und nennen einen deutschen Grund. */
  befehl(b: Befehl): Ergebnis;
  /** Einmal je Bild aufrufen, mit den echten Sekunden seit dem letzten Bild. */
  vergehe(sekunden: number): void;
  speichern(): string;
  /** Bei einem kaputten Stand läuft die bisherige Partie unverändert weiter. */
  laden(text: string): Ergebnis;
}

/** Längere Bildpausen (Tab im Hintergrund) werden nicht nachgeholt. */
const HOECHSTENS_SEKUNDEN = 0.25;

export function neuesSpiel(startwert: number): Spiel {
  let p: Partie = neuePartie(startwert);
  let pause = false;
  let tempo: Tempo = 1;
  /** Spielzeit in Sekunden, die noch keinen ganzen Rechenschritt ergibt */
  let rest = 0;

  return {
    karte: () => ({
      breite: KARTENBREITE, stand: p.kartenstand, gelaende: p.gelaende, rohstoff: p.rohstoff, besitz: p.besitz, weg: p.weg, bebaut: p.bebaut,
    }),
    lage: () => uebersicht(p, { pause, tempo, rest }),
    bauangebot,
    pruefeBau: (typ, feld) => probe(p, typ, feld),
    bauplaetze: typ => Array.from({ length: FELDER }, (_, f) => f).filter(f => p.besitz[f] === SPIELER && !standortProblem(p, SPIELER, typ, f)),
    auskunft: nr => p.gebaeude[nr] ? auskunft(p, p.gebaeude[nr]) : null,
    pruefeAbriss: nr => abrissProblem(p, SPIELER, nr),
    befehl(b) {
      switch (b.art) {
        case 'pause': pause = b.an; return { ok: true };
        case 'tempo':
          if (!TEMPI.includes(b.tempo)) return { ok: false, grund: 'Dieses Tempo gibt es nicht.' };
          tempo = b.tempo;
          return { ok: true };
        default: return fuehreAus(p, SPIELER, b);
      }
    },
    vergehe(sekunden) {
      if (pause || !(sekunden > 0)) return;
      rest += Math.min(sekunden, HOECHSTENS_SEKUNDEN) * tempo;
      for (; rest >= SCHRITT_SEKUNDEN; rest -= SCHRITT_SEKUNDEN) schritt(p);
    },
    speichern: () => alsText(p),
    laden(text) {
      const e = ausText(text);
      if (!e.ok) return e;
      p = e.partie;
      rest = 0;
      pause = true;
      return { ok: true };
    },
  };
}

function bauangebot(): Bauangebot[] {
  return BAUMENUE.flatMap(({ titel, typen }) => typen.map(typ => {
    const { name, beschreibung, kosten, geld, bauzeit } = gebaeudeWerte(typ);
    return { gruppe: titel, typ, name, beschreibung, kosten: { ...kosten }, geld, bauzeit };
  }));
}

function probe(p: Partie, typ: GebaeudeTyp, feld: number): Bauprobe {
  const v = pruefeBau(p, SPIELER, typ, feld), { gebiet, betrieb, standort } = gebaeudeWerte(typ);
  return {
    ...v, standort: !!standort,
    neuland: gebiet && v.pfad ? neuland(p, SPIELER, typ, feld) : null,
    bremst: !!betrieb && !!v.pfad && rundweg({ pfad: v.pfad }) > betrieb.dauer / Math.max(0.1, v.ertrag),
  };
}

function auskunft(p: Partie, g: Gebaeude): Auskunft {
  const w = gebaeudeWerte(g.typ), tempo = arbeitstempo(p, g.staat) * g.ertrag, t = p.traeger[g.traeger];
  const liste = (soll: Mengen, ist: Mengen, gaenge: number) => eintraege(soll).map(([ware, menge]) => ({ ware, menge, da: ist[ware] ?? 0, platz: menge * gaenge }));
  return {
    beschreibung: w.beschreibung, fest: !!w.fest, arbeiter: w.arbeiter, wohnraum: w.wohnraum ?? 0, gebiet: w.gebiet ?? 0,
    kunden: w.lager ? gebaeudeVon(p, g.staat).filter(x => x.pfad[x.pfad.length - 1] === g.feld && gebaeudeWerte(x.typ).betrieb).length : null,
    land: w.fest ? landflaeche(p, g.staat) : null,
    weg: Math.max(0, g.pfad.length - 1),
    material: g.bau && { da: g.bau.geliefert, gesamt: g.bau.gesamt },
    betrieb: !g.bau && w.betrieb ? {
      ertrag: w.standort ? g.ertrag : null, dauer: tempo > 0 ? w.betrieb.dauer / tempo : null, rundweg: rundweg(g),
      eingang: liste(w.betrieb.eingang ?? {}, g.eingang, BETRIEB.eingangGaenge), ausgang: liste(w.betrieb.ausgang, g.ausgang, BETRIEB.ausgangGaenge),
    } : null,
    traeger: t ? { last: t.last, zumLager: t.zumLager } : null,
  };
}

function uebersicht(p: Partie, uhr: { pause: boolean; tempo: Tempo; rest: number }): Uebersicht {
  const s = p.staaten[SPIELER], m = monat(p), { zu, ab, steuern, verkauf, unterhalt } = s.vormonat;
  return {
    startwert: p.startwert,
    zeit: { monat: m, anteil: (p.takt * SCHRITT_SEKUNDEN + uhr.rest) / SEKUNDEN_PRO_MONAT - m, datum: datum(m), pause: uhr.pause, tempo: uhr.tempo },
    staat: {
      nr: SPIELER, name: STAATEN[SPIELER].name, farbe: STAATEN[SPIELER].farbe, geld: s.geld, vorrat: { ...s.vorrat },
      einwohner: s.einwohner, wohnraum: wohnraum(p, SPIELER), arbeitskraefte: arbeitskraefte(p, SPIELER), stellen: stellen(p, SPIELER),
      hunger: s.hunger, besetzung: besetzung(p, SPIELER),
      vormonat: { geld: steuern + verkauf - unterhalt, steuern, verkauf, unterhalt, zu, ab },
    },
    gebaeude: p.staaten.flatMap(x => gebaeudeVon(p, x.nr)).map(g => gebaeudeAnsicht(p, g)),
    traeger: Object.values(p.traeger).map(t => traegerAnsicht(t, uhr.rest)),
    meldungen: p.meldungen.filter(x => x.staat === SPIELER),
  };
}

function gebaeudeAnsicht(p: Partie, g: Gebaeude): GebaeudeAnsicht {
  const werte = gebaeudeWerte(g.typ), lage = lageVon(p, g);
  return {
    nr: g.nr, typ: g.typ, name: werte.name, staat: g.staat, feld: g.feld, x: spalte(g.feld), y: zeile(g.feld),
    bau: g.bau && { fortschritt: g.bau.zeit / werte.bauzeit, material: g.bau.geliefert / g.bau.gesamt },
    arbeit: g.imGang && werte.betrieb ? g.arbeit / werte.betrieb.dauer : null,
    lage, wartegrund: lage.art === 'gut' ? null : lage.text,
    ertrag: g.ertrag, pfad: g.pfad, lager: { eingang: { ...g.eingang }, ausgang: { ...g.ausgang } },
  };
}

function traegerAnsicht(t: Traeger, rest: number): TraegerAnsicht {
  const ende = t.pfad.length - 1, pos = Math.min(ende, t.pos + TRAEGER.tempo * rest);
  const k = Math.min(Math.floor(pos), Math.max(0, ende - 1)), von = t.pfad[k], nach = t.pfad[Math.min(ende, k + 1)];
  const dx = spalte(nach) - spalte(von), dy = zeile(nach) - zeile(von), teil = pos - k;
  return {
    nr: t.nr, staat: t.staat, zweck: t.zweck, x: spalte(von) + dx * teil, y: zeile(von) + dy * teil,
    dx: Math.sign(dx), dy: Math.sign(dy), last: t.last, zumLager: t.zumLager, gebaeude: t.heim,
  };
}
