/**
 * Einzige Verbindung zwischen Spiellogik und Ansicht.
 *
 * Die Ansicht liest `karte()` und `lage()`, schickt Befehle und meldet mit `vergehe()`,
 * wie viel echte Zeit vergangen ist. Den Spielstand selbst bekommt sie nie in die Hand.
 * Änderungen an dieser Datei brauchen die Zustimmung von Claude und Grok.
 */
import {
  abrissProblem, alsText, arbeitskraefte, ausText, datum, fuehreAus, gebaeudeVon, lage as lageVon, monat, neuePartie, pruefeBau,
  schritt, spalte, stellen, wohnraum, zeile, type Bauvorschau, type Ergebnis, type Gebaeude, type Ladung, type Lage, type Meldung,
  type Partie, type Traeger,
} from './logik';
import { BAUMENUE, gebaeudeWerte, type GebaeudeTyp } from './werte/gebaeude';
import { KARTENBREITE } from './werte/karte';
import { SPIELER, STAATEN } from './werte/staaten';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { TRAEGER } from './werte/wirtschaft';
import { SCHRITT_SEKUNDEN, TEMPI } from './werte/zeit';

export type { Bauvorschau, Ergebnis, GebaeudeTyp, Ladung, Lage, Mengen, Meldung, Ware };
export { GELAENDE, ROHSTOFF } from './werte/karte';
export { TEMPI, WAREN, WARENLISTE };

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
  /** Gebäude, für das er arbeitet, oder 0 */
  gebaeude: number;
}

export interface Uebersicht {
  zeit: { monat: number; datum: string; pause: boolean; tempo: Tempo };
  staat: {
    nr: number; name: string; farbe: string; geld: number; vorrat: Readonly<Record<Ware, number>>;
    einwohner: number; wohnraum: number; arbeitskraefte: number; stellen: number;
    /** 0 = alle satt, 1 = Hungersnot */
    hunger: number;
    /** Ergebnis des letzten vollen Monats */
    vormonat: { geld: number; waren: Record<Ware, number> };
  };
  gebaeude: GebaeudeAnsicht[];
  traeger: TraegerAnsicht[];
  /** Älteste zuerst. Neu ist, was eine höhere `nr` hat als die zuletzt gezeigte. */
  meldungen: readonly Readonly<Meldung>[];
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
  pruefeBau(typ: GebaeudeTyp, feld: number): Bauvorschau;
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
    pruefeBau: (typ, feld) => pruefeBau(p, SPIELER, typ, feld),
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

function uebersicht(p: Partie, uhr: { pause: boolean; tempo: Tempo; rest: number }): Uebersicht {
  const s = p.staaten[SPIELER], m = monat(p), { zu, ab, steuern, verkauf, unterhalt } = s.vormonat;
  return {
    zeit: { monat: m, datum: datum(m), pause: uhr.pause, tempo: uhr.tempo },
    staat: {
      nr: SPIELER, name: STAATEN[SPIELER].name, farbe: STAATEN[SPIELER].farbe, geld: s.geld, vorrat: { ...s.vorrat },
      einwohner: s.einwohner, wohnraum: wohnraum(p, SPIELER), arbeitskraefte: arbeitskraefte(p, SPIELER), stellen: stellen(p, SPIELER),
      hunger: s.hunger,
      vormonat: {
        geld: steuern + verkauf - unterhalt,
        waren: Object.fromEntries(WARENLISTE.map(w => [w, zu[w] - ab[w]])) as Record<Ware, number>,
      },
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
    dx: Math.sign(dx), dy: Math.sign(dy), last: t.last, gebaeude: t.heim,
  };
}

/* ---------- Speicherplatz im Browser ---------- */

/** Passt auf `window.localStorage`. Die Ansicht reicht ihn herein, damit hier nichts vom Browser abhängt. */
export interface Ablage {
  getItem(name: string): string | null;
  setItem(name: string, wert: string): void;
}
export const SPEICHERPLATZ = 'eiserne-jahre.spielstand';

export function sichere(spiel: Spiel, ablage: Ablage): Ergebnis {
  try {
    ablage.setItem(SPEICHERPLATZ, spiel.speichern());
    return { ok: true };
  } catch {
    return { ok: false, grund: 'Der Browser lässt das Speichern nicht zu oder der Speicher ist voll.' };
  }
}

export function hole(spiel: Spiel, ablage: Ablage): Ergebnis {
  let text: string | null;
  try {
    text = ablage.getItem(SPEICHERPLATZ);
  } catch {
    return { ok: false, grund: 'Der Browser lässt das Laden nicht zu.' };
  }
  return text === null ? { ok: false, grund: 'Es gibt noch keinen Spielstand.' } : spiel.laden(text);
}
