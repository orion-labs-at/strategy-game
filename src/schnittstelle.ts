/**
 * Einzige Verbindung zwischen Spiellogik und Ansicht.
 *
 * Die Ansicht liest `karte()` und `lage()`, schickt Befehle und meldet mit `vergehe()`,
 * wie viel echte Zeit vergangen ist. Den Spielstand selbst bekommt sie nie in die Hand.
 * Änderungen an dieser Datei brauchen die Zustimmung von Claude und Grok.
 */
import {
  abrissProblem, alsText, arbeitskraefte, ausText, besetzung, betriebstempo, datum, eintraege, fuehreAus, gebaeudeVon, haltungen, istErfuellt, lage as lageVon,
  landflaeche, monat, neuePartie, neuland, noetig, pruefeBau, rundweg, schritt, spalte, standortProblem, stellen, wohnraum, wunsch, zeile, FELDER,
  besterPlatz, profilVon,
  type Aktion, type Ausgabe, type Bauvorschau, type Ende, type Ergebnis, type Gebaeude, type Grund, type Haltung, type Ladung, type Lage, type Meldung, type Neuland, type Partie, type Profil, type Traeger, type Vorschlag,
} from './logik';
import { BAUMENUE, gebaeudeWerte, type GebaeudeTyp } from './werte/gebaeude';
import { KARTENBREITE } from './werte/karte';
import {
  GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, VERSPRECHEN, VERSPRECHEN_REGEL, WAHL,
  type Gesetz, type Gruppe, type Partei, type Stufe, type Versprechen,
} from './werte/politik';
import { STROM } from './werte/regionen';
import { SPIELER } from './werte/staaten';
import { WAREN, WARENLISTE, type Mengen, type Ware } from './werte/waren';
import { BETRIEB, TRAEGER } from './werte/wirtschaft';
import { AUTOSPEICHERN_MONATE, SCHRITT_SEKUNDEN, SEKUNDEN_PRO_MONAT, TEMPI } from './werte/zeit';
import {
  beratung, dossier, eigenerPlatz, entscheidungen, handelsansicht, heimat, pruefeVertrag, regionsauskunft, stromlage, uebernimmHandelsrat, vorschlaege, weltansicht, weltkarte, zahlDerStaaten, zielstand,
  type Beratung, type Dossier, type Entscheidung, type Folge, type Handelsansicht, type Regionsauskunft, type Vertragsentwurf, type Weltansicht, type Weltkarte, type Zielstand,
} from './weltsicht';

export type { Ausgabe, Ende, Gesetz, Grund, Gruppe, Haltung, Partei, Versprechen };
export { BLAETTER, PARTEIEN } from './werte/politik';
export type { Ergebnis, GebaeudeTyp, Ladung, Lage, Mengen, Meldung, Neuland, Ware };
export { datum } from './logik';
export { GELAENDE, ROHSTOFF } from './werte/karte';
export { AUTOSPEICHERN_MONATE, TEMPI, WAREN, WARENLISTE };
export type * from './weltsicht';
export { staatsauswahl, staerkewirkung } from './weltsicht';
export { FLAGGENFARBEN, MUSTER, STAERKEN, STAERKENLISTE, STAERKEREGEL, ZEICHEN, type Flagge, type Landschaft, type Muster, type Offen, type Staerke, type Zeichen } from './werte/welt';
export { VERTRAG } from './werte/handel';
export type { Handelsregel, Profil } from './logik';
export { profilProblem as pruefeProfil } from './logik';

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
    /** Hinter der Regierung stehen so viele Prozent. */
    zustimmung: number;
    /** Veränderung gegenüber dem Vormonat */
    trend: number;
    /** Monate bis zur Wahl */
    wahlIn: number;
    /** Läuft gerade ein Streik oder droht ein Umsturz? */
    unruhe: 'streik' | 'umsturz' | null;
    /** Anteil der besetzten Stellen, 0 bis 1 */
    besetzung: number;
    strom: { erzeugt: number; bedarf: number; /** 0 bis 1 */ deckung: number };
    /** Platz in der Weltrangliste und Zahl der Staaten */
    platz: number; von: number;
    /** Ergebnis des letzten vollen Monats */
    vormonat: { geld: number; steuern: number; regionen: number; verkauf: number; handel: number; unterhalt: number; zu: Readonly<Record<Ware, number>>; ab: Readonly<Record<Ware, number>> };
  };
  gebaeude: GebaeudeAnsicht[];
  traeger: TraegerAnsicht[];
  /** Gesetzt, wenn das Amt verloren ist. Mit `weiterspielen` geht es ohne Wahlen weiter. */
  ende: Ende | null;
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
  /** Über 0: liefert so viel Strom. Unter 0: braucht so viel. */
  strom: number;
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

export interface Abstimmungslage { haltungen: Haltung[]; ja: number; noetig: number }

export interface PolitikAnsicht {
  zustimmung: number;
  /** Ab so viel Prozent gewinnst du die Wahl. */
  noetig: number;
  verlauf: readonly number[];
  wahl: { in: number; datum: string };
  gruppen: { nr: Gruppe; name: string; anteil: number; will: string; wert: number; gruende: readonly Grund[] }[];
  parteien: {
    nr: Partei; name: string; kurz: string; farbe: string; sitze: number;
    /** Gesetz, für das sich die Partei kaufen lässt */
    wunsch: string | null;
    /** Offene Zusage an diese Partei */
    schuld: { text: string; in: number } | null;
    grollt: boolean;
  }[];
  gesetze: {
    nr: Gesetz; name: string; frage: string; verfassung: boolean; stufe: number;
    stufen: { name: string; folgen: Folge[] }[];
    /** Monate, bis wieder darüber abgestimmt werden kann */
    sperre: number;
    /** Wie weit die Wirkung angelaufen ist, 0 bis 1 */
    anlauf: number;
  }[];
  antrag: (Abstimmungslage & { gesetz: Gesetz; stufe: number; text: string; in: number; rede: boolean; zusagen: readonly Partei[] }) | null;
  rede: { kosten: number; sperre: number };
  versprechen: { laufend: { titel: string; text: string; in: number; erfuellt: boolean } | null; angebot: { nr: Versprechen; titel: string; text: string; erfuellt: boolean }[]; frist: number; glaubwuerdig: number };
  /** Neueste zuerst */
  zeitung: readonly Ausgabe[];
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
  | Exclude<Aktion, { art: 'bauen' | 'abreissen' }>
  /** Nach einer Niederlage im freien Spiel weitermachen */
  | { art: 'weiterspielen' }
  | { art: 'bauen'; typ: GebaeudeTyp; feld: number }
  /** Reißt ab. Bei einer Baustelle bricht der Befehl den Bau ab. */
  | { art: 'abreissen'; gebaeude: number }
  /** Stellt alle Handelsregeln so ein, wie der Berater es täte. */
  | { art: 'handelsrat' }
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
  /** Der beste freie Platz nach Ertrag und Wegen, oder -1 */
  bestesFeld(typ: GebaeudeTyp): number;
  auskunft(gebaeude: number): Auskunft | null;
  politik(): PolitikAnsicht;
  /** Gestalt der Welt. Ändert sich nie. */
  weltkarte(): Weltkarte;
  welt(): Weltansicht;
  region(nr: number): Regionsauskunft;
  handel(): Handelsansicht;
  dossier(staat: number): Dossier;
  /** Was der Partner heute zu diesem Vertrag sagen würde. Fragen kostet nichts. */
  pruefeVertrag(v: Vertragsentwurf): { ja: boolean; text: string; /** Geld im Monat, negativ beim Kaufen */ imMonat: number };
  /** Offene Fragen an den Spieler, die eiligste zuerst */
  entscheidungen(): Entscheidung[];
  ziel(): Zielstand | null;
  /** Nützlichste Schritte zuerst, nie leer */
  berater(): Beratung[];
  /** Region der eigenen Hauptstadt */
  heimat(): number;
  profil(): Profil;
  /** Wie das Parlament heute über dieses Gesetz abstimmen würde */
  pruefeAntrag(gesetz: Gesetz, stufe: number): Abstimmungslage;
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

export function neuesSpiel(startwert: number, profil: Profil = profilVon('westdeutschland')): Spiel {
  let p: Partie = neuePartie(startwert, profil);
  let pause = false;
  let tempo: Tempo = 1;
  /** Spielzeit in Sekunden, die noch keinen ganzen Rechenschritt ergibt */
  let rest = 0;
  /** Der Berater rechnet nur neu, wenn sich etwas geändert hat oder ein paar Sekunden vergangen sind. */
  let merk: { fuer: string; liste: Vorschlag[] } = { fuer: '', liste: [] };
  const raete = (): Vorschlag[] => {
    const fuer = `${p.takt >> 4}/${p.kartenstand}/${Object.keys(p.gebaeude).length}/${p.regionen.reduce((n, r) => n + (r.bau ? 1 : 0), 0)}`;
    if (fuer !== merk.fuer) merk = { fuer, liste: vorschlaege(p) };
    return merk.liste;
  };

  return {
    karte: () => ({
      breite: KARTENBREITE, stand: p.kartenstand, gelaende: p.gelaende, rohstoff: p.rohstoff, besitz: p.besitz, weg: p.weg, bebaut: p.bebaut,
    }),
    lage: () => uebersicht(p, { pause, tempo, rest }),
    bauangebot,
    pruefeBau: (typ, feld) => probe(p, typ, feld),
    bauplaetze: typ => Array.from({ length: FELDER }, (_, f) => f).filter(f => p.besitz[f] === SPIELER && !standortProblem(p, SPIELER, typ, f)),
    bestesFeld: typ => besterPlatz(p, SPIELER, typ),
    politik: () => politikAnsicht(p),
    weltkarte,
    welt: () => weltansicht(p),
    region: nr => regionsauskunft(p, nr, raete()),
    handel: () => handelsansicht(p, raete()[0] ?? null),
    dossier: nr => dossier(p, nr),
    pruefeVertrag: v => pruefeVertrag(p, v),
    entscheidungen: () => entscheidungen(p),
    ziel: () => zielstand(p),
    berater: () => beratung(p, raete()),
    heimat: () => heimat(p),
    profil: () => p.staaten[SPIELER].profil,
    pruefeAntrag: (gesetz, stufe) => abstimmungslage(p, gesetz, stufe),
    auskunft: nr => p.gebaeude[nr] ? auskunft(p, p.gebaeude[nr]) : null,
    pruefeAbriss: nr => abrissProblem(p, SPIELER, nr),
    befehl(b) {
      switch (b.art) {
        case 'pause': pause = b.an; return { ok: true };
        case 'tempo':
          if (!TEMPI.includes(b.tempo)) return { ok: false, grund: 'Dieses Tempo gibt es nicht.' };
          tempo = b.tempo;
          return { ok: true };
        case 'weiterspielen':
          p.frei = true;
          p.ende = null;
          return { ok: true };
        case 'handelsrat': return uebernimmHandelsrat(p, raete()[0] ?? null, a => fuehreAus(p, SPIELER, a));
        default: return p.ende ? { ok: false, grund: 'Deine Amtszeit ist vorbei.' } : fuehreAus(p, SPIELER, b);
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
      merk.fuer = '';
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
    bremst: !!betrieb && Object.keys(betrieb.ausgang).length > 0 && !!v.pfad && rundweg({ pfad: v.pfad }) > betrieb.dauer / Math.max(0.1, v.ertrag),
  };
}

function auskunft(p: Partie, g: Gebaeude): Auskunft {
  const w = gebaeudeWerte(g.typ), tempo = betriebstempo(p, g), t = p.traeger[g.traeger];
  const liste = (soll: Mengen, ist: Mengen, gaenge: number) => eintraege(soll).map(([ware, menge]) => ({ ware, menge, da: ist[ware] ?? 0, platz: menge * gaenge }));
  return {
    beschreibung: w.beschreibung, fest: !!w.fest, arbeiter: w.arbeiter, wohnraum: w.wohnraum ?? 0, gebiet: w.gebiet ?? 0,
    strom: g.bau ? 0 : (STROM.erzeugung[g.typ] ?? (g.typ === 'sitz' ? STROM.sitz : 0)) - (STROM.verbrauch[g.typ] ?? 0),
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
  const s = p.staaten[SPIELER], m = monat(p), { zu, ab, steuern, regionen, verkauf, handel, unterhalt } = s.vormonat;
  return {
    startwert: p.startwert,
    zeit: { monat: m, anteil: (p.takt * SCHRITT_SEKUNDEN + uhr.rest) / SEKUNDEN_PRO_MONAT - m, datum: datum(m), pause: uhr.pause, tempo: uhr.tempo },
    staat: {
      nr: SPIELER, name: s.profil.name, farbe: s.profil.farbe, geld: s.geld, vorrat: { ...s.vorrat },
      einwohner: s.einwohner, wohnraum: wohnraum(p, SPIELER), arbeitskraefte: arbeitskraefte(p, SPIELER), stellen: stellen(p, SPIELER),
      zustimmung: s.politik.zustimmung, trend: s.politik.verlauf.length > 1 ? s.politik.zustimmung - s.politik.verlauf[s.politik.verlauf.length - 2] : 0,
      wahlIn: Math.max(0, s.politik.wahl - m), unruhe: s.politik.gefahr ? 'umsturz' : s.politik.streik ? 'streik' : null,
      hunger: s.hunger, besetzung: besetzung(p, SPIELER),
      strom: stromlage(p), platz: eigenerPlatz(p), von: zahlDerStaaten(p),
      vormonat: { geld: steuern + regionen + verkauf + handel - unterhalt, steuern, regionen, verkauf, handel, unterhalt, zu, ab },
    },
    gebaeude: p.staaten.flatMap(x => gebaeudeVon(p, x.nr)).map(g => gebaeudeAnsicht(p, g)),
    traeger: Object.values(p.traeger).map(t => traegerAnsicht(t, uhr.rest)),
    ende: p.ende,
    meldungen: p.meldungen.filter(x => x.staat === SPIELER),
  };
}

function abstimmungslage(p: Partie, gesetz: Gesetz, stufe: number): Abstimmungslage {
  const h = haltungen(p, p.staaten[SPIELER], gesetz, stufe);
  return { haltungen: h, ja: h.reduce((n, x) => n + x.ja, 0), noetig: noetig(gesetz) };
}

/** Folgen einer Stufe im Vergleich zu dem, was gerade gilt */
function folgen(neu: Stufe, alt: Stufe, einwohner: number): Folge[] {
  const f: Folge[] = [], zahl = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
  for (const g of GRUPPENLISTE) { const d = (neu.stimmung[g] ?? 0) - (alt.stimmung[g] ?? 0); if (d) f.push({ text: `${GRUPPEN[g].name} ${zahl(d)}`, gut: d > 0 }); }
  const prozent = (n: number) => Math.round(n * 100), tempo = (t: (s: Stufe) => number | undefined, was: string) => { const d = prozent((t(neu) ?? 0) - (t(alt) ?? 0)); if (d) f.push({ text: `${was} ${zahl(d)} %`, gut: d > 0 }); };
  tempo(s => s.tempo?.alle, 'Arbeitstempo'); tempo(s => s.tempo?.hoefe, 'Bauernhöfe'); tempo(s => s.tempo?.industrie, 'Industrie');
  const satz = prozent((neu.steuersatz ?? 0) - (alt.steuersatz ?? 0));
  if (satz) f.push({ text: `Steuersatz ${zahl(satz)} %`, gut: satz > 0 });
  const kosten = ((neu.kosten ?? 0) - (alt.kosten ?? 0)) * einwohner;
  if (Math.abs(kosten) > 0.05) f.push({ text: `${kosten > 0 ? 'kostet' : 'spart'} ${Math.abs(kosten).toFixed(1).replace('.', ',')} Geld im Monat`, gut: kosten < 0 });
  const dienst = prozent((neu.dienst ?? 0) - (alt.dienst ?? 0));
  if (dienst) f.push({ text: `Arbeitskräfte ${zahl(-dienst)} %`, gut: dienst < 0 });
  return f;
}

function politikAnsicht(p: Partie): PolitikAnsicht {
  const s = p.staaten[SPIELER], q = s.politik, m = monat(p);
  const gesetzText = (g: Gesetz, stufe: number) => `${gesetzwerte(g).name}: ${gesetzwerte(g).stufen[stufe].name}`;
  return {
    zustimmung: q.zustimmung, noetig: WAHL.noetig, verlauf: q.verlauf, wahl: { in: Math.max(0, q.wahl - m), datum: datum(q.wahl) },
    gruppen: GRUPPENLISTE.map(nr => ({ nr, name: GRUPPEN[nr].name, anteil: GRUPPEN[nr].anteil, will: GRUPPEN[nr].will, wert: q.stimmung[nr], gruende: q.gruende[nr] })),
    parteien: PARTEILISTE.map(nr => {
      const { name, kurz, farbe } = PARTEIEN[nr], w = nr === 'volksbund' ? null : wunsch(s, nr), z = q.zusagen.find(x => x.partei === nr);
      return { nr, name, kurz, farbe, sitze: q.sitze[nr], wunsch: w && gesetzText(w.gesetz, w.stufe), schuld: z ? { text: gesetzText(z.gesetz, z.stufe), in: Math.max(0, z.bis - m) } : null, grollt: (q.groll[nr] ?? -1) > m };
    }),
    gesetze: GESETZLISTE.map(nr => {
      const w = gesetzwerte(nr), stufe = q.gesetze[nr], seit = q.wechsel[nr]?.seit;
      return {
        nr, name: w.name, frage: w.frage, verfassung: !!w.verfassung, stufe, sperre: Math.max(0, (q.gesperrt[nr] ?? 0) - m),
        anlauf: seit === undefined ? 1 : Math.min(1, (m - seit) / PARLAMENT.anlauf), stufen: w.stufen.map(st => ({ name: st.name, folgen: folgen(st, w.stufen[stufe], s.einwohner) })),
      };
    }),
    antrag: q.antrag && { ...abstimmungslage(p, q.antrag.gesetz, q.antrag.stufe), gesetz: q.antrag.gesetz, stufe: q.antrag.stufe, text: gesetzText(q.antrag.gesetz, q.antrag.stufe), in: Math.max(0, q.antrag.am - m), rede: q.antrag.rede, zusagen: q.antrag.zusagen },
    rede: { kosten: PARLAMENT.redeKosten, sperre: Math.max(0, q.redeAb - m) },
    versprechen: {
      laufend: q.versprechen && { ...VERSPRECHEN[q.versprechen.was], in: Math.max(0, q.versprechen.bis - m), erfuellt: istErfuellt(p, s, q.versprechen.was) },
      angebot: (Object.keys(VERSPRECHEN) as Versprechen[]).map(nr => ({ nr, ...VERSPRECHEN[nr], erfuellt: istErfuellt(p, s, nr) })),
      frist: VERSPRECHEN_REGEL.frist, glaubwuerdig: q.glaubwuerdig,
    },
    zeitung: [...q.zeitung].reverse(),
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
