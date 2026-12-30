import { NEUTRAL, RAT } from '../werte/bots';
import { GEBAEUDE, gebaeudeWerte, KETTE, type GebaeudeTyp } from '../werte/gebaeude';
import { GRUNDPREIS } from '../werte/handel';
import { LANDRAT } from '../werte/rat';
import { KERN, KOHLEREVIER, LANDSCHAFTEN, STROM, STUFEN, VERKEHR, type Projekt } from '../werte/regionen';
import { STEUERREGEL } from '../werte/steuern';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { HAUSHALT, VOLK, WOHNEN } from '../werte/wirtschaft';
import { landwerte, REGIONEN, type Charakter } from '../werte/welt';
import { freiesLand } from './bauen';
import { lagerhausGewinn } from './bauplatz';
import { bilanz, type Bilanz } from './bilanz';
import { vertragsfluss } from './handel';
import { klemme } from './felder';
import { anzahl, arbeitskraefte, baukosten, eintraege, gebaeudeVon, stellen, tempoVon, wohnraum } from './kennzahlen';
import { kernProblem, plaetze } from './kern';
import { hauptstadt, projektHindernis, projektwerte, regionenVon, regionErtrag } from './regionen';
import { strom } from './strom';
import type { Aktion, Handelsregel, Partie, Staat } from './typen';
import { weltform } from './weltform';
import { vorschau, winterluecke } from './versorgung';
import { sekundenProMonat } from './zeit';

/**
 * Lagebild und Abwägung. Bots setzen das beste Ergebnis um, dem Spieler zeigt es der Berater.
 * Hier wird nur gelesen, nie verändert.
 */
export interface Vorschlag {
  aktion: Aktion;
  /** Gewinn im Monat je 100 Geld Einsatz, gewichtet nach Dringlichkeit und Charakter */
  wert: number;
  text: string;
  grund: string;
  dringend: boolean;
  kosten: Mengen;
  geld: number;
  /** Nur in `land`: worum es geht. Zum selben Problem liegt nie mehr als ein Vorschlag auf dem Tisch. */
  problem?: Problemfeld;
  /** Hilft gegen den stärksten Grund für schlechte Stimmung und liegt deshalb immer mit auf dem Tisch */
  vorn?: boolean;
  /** Löst ein, was du versprochen hast */
  wort?: true;
}
export type Problemfeld = Ware | 'wohnen' | 'truemmer' | 'strom' | 'wege' | 'stall' | 'arbeit' | 'verkauf' | 'steuer' | 'kasse' | 'gesetz' | 'besuch' | `handel ${Ware}`;

export const charakterVon = (s: Staat): Charakter => s.kern ? landwerte(s.profil.land).charakter ?? NEUTRAL : NEUTRAL;
const TYPEN = (Object.keys(GEBAEUDE) as GebaeudeTyp[]).filter(t => !gebaeudeWerte(t).fest && !gebaeudeWerte(t).raeumen && t !== 'lagerhaus');
const zahl = (n: number): string => (Math.round(n * 10) / 10).toString().replace('.', ',');

export interface Lagebild {
  b: Bilanz;
  /** Überschuss im Monat samt Verträgen */
  fluss: (w: Ware) => number;
  /** Überschuss, wenn kein Betrieb auf Rohstoffe warten müsste. Unter 0 fehlen Betriebe und nicht nur deren Rohstoffe. */
  leistung: (w: Ware) => number;
  reicht: (w: Ware) => number;
  /** Was eine Ware hier wert ist: am Markt oder als das, was sich daraus machen lässt */
  wert: (w: Ware) => number;
  /** Waren in Not, samt allem, was für ihre Herstellung fehlt */
  not: Set<Ware>;
  /** Kohle, die für den Winter fehlt */
  winter: number;
  /** Was die Baustellen im Monat brauchen */
  baubedarf: (w: Ware) => number;
  imBau: (t: GebaeudeTyp) => number;
  stromluecke: number;
}

export function lagebild(p: Partie, nr: number): Lagebild {
  const s = p.staaten[nr], b = bilanz(p, nr, true), fluss = (w: Ware) => b.zu[w] - b.ab[w] + vertragsfluss(p, nr, w);
  const reicht = (w: Ware) => fluss(w) < 0 ? s.vorrat[w] / -fluss(w) : 99, leistung = (w: Ware) => b.voll[w] - b.ab[w] + vertragsfluss(p, nr, w), winter = winterluecke(p, nr, b, false);
  const imBau = (t: GebaeudeTyp) => s.kern ? s.kern.bau.filter(x => x.typ === t).length : gebaeudeVon(p, nr).filter(g => g.bau && g.typ === t).length;
  const jetzt = strom(p, nr);
  let stromluecke = jetzt.bedarf - jetzt.erzeugt;
  for (const t of TYPEN) stromluecke += imBau(t) * ((STROM.verbrauch[t] ?? 0) - (STROM.erzeugung[t] ?? 0));
  for (const i of regionenVon(p, nr)) {
    const r = p.regionen[i];
    if (r.bau?.was === 'stufe') stromluecke += STUFEN[r.stufe].strom - STUFEN[r.stufe - 1].strom;
    else if (r.bau && r.bau.was in STROM.region) stromluecke -= STROM.region[r.bau.was as keyof typeof STROM.region];
  }
  // Was fehlt, ist mehr wert. Was sich stapelt, bringt nur noch den Ausfuhrpreis.
  // Ob die Welt noch mehr davon abnimmt, zeigt das Verhältnis von Nachfrage und Angebot.
  const absatz = (w: Ware) => klemme((p.markt[w].nachfrage + 8) / (p.markt[w].angebot * 0.3 + Math.max(0, fluss(w)) + 8), 0.12, 1);
  const werte = Object.fromEntries(WARENLISTE.map(w => [w, Math.min(p.markt[w].preis, GRUNDPREIS[w] * 1.8) * (fluss(w) < 0 && s.vorrat[w] < 60 ? 1.3 : 0.85 * absatz(w))])) as Record<Ware, number>;
  // Wer Geld hat, baut mehr. Fehlt Baumaterial, steht jedes Vorhaben, dann zählt es mehr.
  const baubedarf = (w: Ware) => RAT.baulager[w] ? RAT.baubedarf[w]! * (1 + s.einwohner / 90) * (1 + Math.min(1, s.geld / RAT.vielGeld)) : 0;
  for (const w of WARENLISTE) if (RAT.baulager[w] && s.vorrat[w] < RAT.baulager[w]! * 0.4 && fluss(w) < baubedarf(w)) werte[w] *= RAT.knappesMaterial;
  const not = new Set<Ware>();
  if (reicht('nahrung') < RAT.notMonate) not.add('nahrung');
  if (winter > 0 || (s.brennstoff < 0.95 && fluss('kohle') < 0)) not.add('kohle');
  if (s.brennstoff < 0.95 && fluss('oel') < 0) not.add('oel');
  // Von hinten durch die Ketten: Fehlt einem Betrieb ein Rohstoff, ist der so viel wert wie das, was daraus wird,
  // und die Not an der fertigen Ware wird zur Not am Rohstoff.
  for (const typ of [...KETTE].reverse()) {
    const { eingang, ausgang } = gebaeudeWerte(typ).betrieb!;
    if (!eingang || !(anzahl(p, nr, typ) + imBau(typ))) continue;
    const erloes = eintraege(ausgang).reduce((n, [w, m]) => n + m * werte[w], 0), einkauf = eintraege(eingang).reduce((n, [w, m]) => n + m * werte[w], 0);
    for (const [w] of eintraege(eingang)) {
      if (fluss(w) >= 0) continue;
      werte[w] *= klemme(erloes / einkauf * 0.85, 1, 2.5);
      if (eintraege(ausgang).some(([a]) => not.has(a))) not.add(w);
    }
  }
  return { b, fluss, leistung, reicht, wert: w => werte[w], not, winter, baubedarf, imBau, stromluecke };
}

/** Was ein Vorhaben wirklich kostet. Material, das im Lager liegt und keiner kauft, ist fast geschenkt. */
const aufwand = (s: Staat, l: Lagebild, kosten: Mengen, geld: number): number => eintraege(kosten).reduce((n, [w, m]) => n + m * l.wert(w) * (s.vorrat[w] >= m ? 1 : 1.4), geld);

export function rat(p: Partie, nr: number, moeglich: (typ: GebaeudeTyp) => boolean = () => true): Vorschlag[] {
  const s = p.staaten[nr], l = lagebild(p, nr), c = charakterVon(s), liste: Vorschlag[] = [];
  heimat(p, s, l, c, moeglich, liste);
  if (hauptstadt(s) >= 0) for (const i of regionenVon(p, nr)) region(p, s, i, l, c, liste);
  return liste.filter(v => v.wert > RAT.mindestens).sort((a, b) => Number(b.dringend) - Number(a.dringend) || b.wert - a.wert);
}

/* ---------- Heimatregion ---------- */

function heimat(p: Partie, s: Staat, l: Lagebild, c: Charakter, moeglich: (t: GebaeudeTyp) => boolean, liste: Vorschlag[]): void {
  const tempo = tempoVon(p, s.nr), lohn = HAUSHALT.lohn * s.steuern.lohn / 100, gewinn = HAUSHALT.wertJeStelle * STEUERREGEL.gewinnanteil * s.steuern.gewinn / 100;
  const frei = arbeitskraefte(p, s.nr) - stellen(p, s.nr) - TYPEN.reduce((n, t) => n + l.imBau(t) * gebaeudeWerte(t).arbeiter, 0);
  const [einfach] = WOHNEN.stufen, suchende = s.bezirke.reduce((n, b) => n + b.suchende, 0), platz = wohnraum(p, s.nr) + l.imBau('wohnhaus') * einfach.wohnraum - s.einwohner - suchende;
  const kopf = VOLK.arbeitsfaehig * (lohn + gewinn) + einfach.einkauf * s.steuern.verbrauch / 100 - HAUSHALT.unterhaltEinwohner - VOLK.nahrung * p.markt.nahrung.preis + einfach.gueter * VOLK.gueterPreis * s.politik.gueter;
  if (!s.kern && !l.imBau('lagerhaus')) {
    const gewinn = lagerhausGewinn(p, s.nr), { kosten, geld } = gebaeudeWerte('lagerhaus');
    if (gewinn > 0.6) liste.push({ aktion: { art: 'kernbau', typ: 'lagerhaus' }, wert: gewinn * 3.2 / aufwand(s, l, kosten, geld) * 100, text: 'Lagerhaus bauen', grund: 'Deine Träger laufen weite Wege. Ein Lager in der Nähe hilft vielen Betrieben.', dringend: false, kosten, geld });
  }
  const geht = (t: GebaeudeTyp) => s.kern ? plaetze(s, t) > 0 && !kernProblem(s, t) : moeglich(t), ware1 = (t: GebaeudeTyp) => Object.keys(gebaeudeWerte(t).betrieb?.ausgang ?? {})[0] as Ware | undefined;
  for (const typ of TYPEN) {
    if (!geht(typ)) continue;
    const w = gebaeudeWerte(typ), name = w.name, { kosten, geld } = baukosten(p, s, typ);
    let wert = 0, grund = '', dringend = false;
    if (typ === 'wohnhaus') {
      if (platz > 9) continue;
      wert = Math.max(0.6, kopf * einfach.wohnraum) * (suchende > 5 ? 1.5 : frei > 8 ? 0.3 : frei > 3 ? 0.8 : 1.5);
      grund = suchende > 5 ? `${Math.floor(suchende)} Menschen suchen eine Wohnung.` : frei <= 3 ? 'Es fehlen Arbeitskräfte und Wohnungen.' : 'Der Wohnraum ist fast voll.';
    } else if (typ === 'vorposten') {
      if (l.imBau('vorposten')) continue;
      // Was gebraucht wird, aber im eigenen Gebiet keinen Platz mehr hat
      const eng = TYPEN.filter(t => (t === 'wohnhaus' ? platz <= 9 : ware1(t) && l.leistung(ware1(t)!) < l.baubedarf(ware1(t)!)) && !geht(t));
      const felder = s.kern ? 99 : freiesLand(p, s.nr, RAT.landKnapp);
      dringend = felder < RAT.landFastVoll;
      wert = eng.length || felder < RAT.landKnapp ? 5 : 1.1;
      grund = eng.length ? `Im eigenen Gebiet fehlt ein Platz für: ${gebaeudeWerte(eng[0]).name}.` : felder < RAT.landKnapp ? 'Dein Land ist bald zugebaut.' : 'Neues Land bringt neue Bauplätze.';
    } else if (typ === 'kraftwerk' || typ === 'flusskraftwerk') {
      if (l.stromluecke < -1) continue;
      wert = (l.stromluecke > 0 ? 9 : 3.5) * c.kraftwerk * (typ === 'kraftwerk' ? 1 : 0.95);
      grund = l.stromluecke > 0 ? `Es fehlen ${zahl(l.stromluecke)} Strom, die Werke laufen langsamer.` : 'Der Strom reicht gerade noch.';
      dringend = l.stromluecke > 2;
      // Ein weiteres Kraftwerk ohne Kohle steht nur herum.
      if (typ === 'kraftwerk' && l.fluss('kohle') < 1.2 && l.reicht('kohle') < 20) { wert *= 0.05; dringend = false; }
    } else {
      const { dauer, eingang = {}, ausgang } = w.betrieb!, gaenge = (KERN.ertrag[typ] ?? 1) * tempo(typ) * sekundenProMonat(p) / dauer, ware = ware1(typ)!;
      // `jetzt` rechnet, als hätten alle Betriebe ihre Rohstoffe: Fehlt nur Mehl, hilft keine zweite Bäckerei.
      const jetzt = l.leistung(ware), reicht = l.reicht(ware), not = l.not.has(ware) && (jetzt < 0 || (ware === 'kohle' && l.winter > 0));
      const strombremse = !STROM.verbrauch[typ] || l.stromluecke + STROM.verbrauch[typ]! <= 0 ? 1 : l.stromluecke > 8 ? 0.1 : 0.55;
      const einkauf = eintraege(eingang).reduce((n, [x, je]) => n + je * (l.fluss(x) < je * gaenge ? Math.max(p.markt[x].preis * 1.15, l.wert(x)) : l.wert(x)), 0);
      wert = (eintraege(ausgang).reduce((n, [x, je]) => n + je * l.wert(x), 0) - einkauf) * gaenge * strombremse;
      const bauware = RAT.baulager[ware], bedarf = l.baubedarf(ware);
      // Ohne freie Hände zieht ein neuer Betrieb nur Leute von den anderen ab. Das lohnt sich allein, wo etwas fehlt.
      const mangel = jetzt < bedarf || (reicht < 12 && jetzt < 0);
      wert *= frei >= w.arbeiter ? 1 : mangel ? 0.5 : 0.06;
      if (frei >= w.arbeiter) wert += w.arbeiter * lohn * 0.7;
      if (not) { dringend = true; wert = Math.max(1, wert) * 4; grund = notgrund(s, l, ware); }
      else if (bauware && jetzt < bedarf && s.vorrat[ware] < bauware) { dringend = ware !== 'stahl' && s.vorrat[ware] < 14; wert *= 2.6; grund = `${WAREN[ware].name} fehlt auf den Baustellen.`; }
      else if (jetzt < 0) { wert *= 1.3; grund = `Das Land verbraucht ${zahl(-jetzt)} ${WAREN[ware].name} im Monat mehr, als es erzeugt.`; }
      else grund = frei >= w.arbeiter ? `${WAREN[ware].name} bringt Arbeit und Einnahmen.` : `${WAREN[ware].name} lässt sich gut verkaufen.`;
    }
    liste.push({ aktion: { art: 'kernbau', typ }, wert: wert / aufwand(s, l, kosten, geld) * 100, text: `${name} bauen`, grund, dringend, kosten, geld });
  }
}

/** Warum es eilt. Bei Rohstoffen nennt der Satz die Ware, für die sie gebraucht werden. */
function notgrund(s: Staat, l: Lagebild, ware: Ware): string {
  const { name } = WAREN[ware], reicht = l.reicht(ware);
  if (ware === 'nahrung') return reicht < 1 ? 'Die Nahrung geht noch in diesem Monat aus.' : reicht < 2 ? 'Die Nahrung reicht nur noch einen Monat.' : `Die Nahrung reicht nur noch ${Math.floor(reicht)} Monate.`;
  if (ware === 'kohle' && l.winter > 0) return 'Die Kohle reicht nicht über den Winter.';
  if (s.brennstoff < 0.95 && (ware === 'kohle' || ware === 'oel')) return `Den Kraftwerken fehlt ${name}, deshalb fällt der Strom aus.`;
  const fuer = KETTE.find(t => ware in (gebaeudeWerte(t).betrieb!.eingang ?? {}) && Object.keys(gebaeudeWerte(t).betrieb!.ausgang).some(a => l.not.has(a as Ware)));
  return fuer ? `Ohne ${name} steht die Kette still: Gebäude „${gebaeudeWerte(fuer).name}“ wartet darauf.` : `Es fehlt ${name}.`;
}

/* ---------- Regionen ---------- */

function region(p: Partie, s: Staat, i: number, l: Lagebild, c: Charakter, liste: Vorschlag[]): void {
  const r = p.regionen[i], w = REGIONEN[i], haupt = i === hauptstadt(s), nimm = (was: Projekt, wert: number, grund: string, dringend = false) => {
    if (projektHindernis(p, s.nr, i, was)) return;
    const { kosten, geld, name } = projektwerte(p, i, was);
    liste.push({ aktion: { art: 'projekt', region: i, was }, wert: wert / aufwand(s, l, kosten, geld) * 100, text: `${w.name}: ${name}`, grund, dringend, kosten, geld });
  };
  if (r.bau) return;
  const ertrag = regionErtrag(p, i), warenwert = eintraege(ertrag.zu).reduce((n, [x, m]) => n + m * l.wert(x), 0);
  const aufstieg = haupt ? 0 : stufenwert(p, i, l), handel = eintraege(s.vormonat.einfuhr).reduce((n, [, m]) => n + m, 0) + eintraege(s.vormonat.ausfuhr).reduce((n, [, m]) => n + m, 0);

  nimm('stufe', aufstieg * (l.stromluecke + STUFEN[Math.min(4, r.stufe)].strom - STUFEN[r.stufe - 1].strom > 0 ? 0.75 : 1), r.stufe === 1 ? 'Mehr Ertrag und Abgaben aus eigenem Land.' : 'Mehr Werke, mehr Wohlstand, mehr Abgaben.');
  nimm('strasse', (warenwert * 0.18 + aufstieg * 0.45) * c.strasse, r.stufe === 1 ? 'Ohne Straße kommt diese Region nicht voran.' : 'Kürzere Wege, mehr Ertrag.');
  nimm('bahn', (haupt ? 1 + handel * 0.14 : warenwert * 0.15 + (r.stufe >= 3 ? aufstieg * 0.4 : 0.3) + handel * 0.03) * c.bahn, haupt ? 'Billigere Fracht für den ganzen Handel.' : 'Billigere Fracht und Voraussetzung für Wohlstand.');
  nimm('schule', (ertrag.steuern * 0.15 + (r.stufe >= 3 ? aufstieg * 0.4 : 0.25)) * c.schule, 'Wer lesen kann, verdient mehr und zahlt mehr.');
  if (weltform().kueste[i]) {
    const hatHafen = regionenVon(p, s.nr).some(j => p.regionen[j].hafen);
    nimm('hafen', (hatHafen ? 0.4 : 1.6 + handel * 0.22) * c.hafen * (haupt ? 1.4 : 1), hatHafen ? 'Ein zweiter Hafen kürzt die Wege.' : 'Über See ist Fracht am billigsten.');
  }
  if (l.stromluecke >= -1) for (const k of ['wasser', 'kohle', 'oel'] as const) {
    const druck = l.stromluecke > 0 ? 11 : 3.5, brennstoff = k === 'oel' ? STROM.oelJeMonat * p.markt.oel.preis : 0;
    nimm(k, (druck * (k === 'wasser' ? 1.35 : 1.2) - brennstoff) * c.kraftwerk * (k === 'oel' && l.fluss('oel') < 1.5 ? 0.1 : 1), l.stromluecke > 0 ? `Es fehlen ${zahl(l.stromluecke)} Strom.` : 'Der Strom reicht gerade noch.', l.stromluecke > 3 && k !== 'oel');
  }
}

/** Was eine Stufe mehr im Monat einbringt */
function stufenwert(p: Partie, i: number, l: Lagebild): number {
  const r = p.regionen[i], jetzt = STUFEN[r.stufe - 1], neu = STUFEN[r.stufe];
  if (!neu) return 0;
  const land = LANDSCHAFTEN[REGIONEN[i].art], weg = VERKEHR[r.verkehr].ertrag;
  const roh: Mengen = REGIONEN[i].kohle ? { ...land.roh, kohle: KOHLEREVIER } : land.roh;
  const waren = eintraege(roh).reduce((n, [w, m]) => n + m * (neu.roh - jetzt.roh) * l.wert(w), 0) + eintraege(land.werk).reduce((n, [w, m]) => n + m * (neu.werk - jetzt.werk) * l.wert(w), 0);
  const mehr = (w: Ware) => ((neu.bedarf as Mengen)[w] ?? 0) - ((jetzt.bedarf as Mengen)[w] ?? 0);
  return waren * weg + neu.steuern - jetzt.steuern - mehr('nahrung') * p.markt.nahrung.preis - mehr('gueter') * p.markt.gueter.preis * 0.7 - mehr('oel') * p.markt.oel.preis * 0.7;
}

/* ---------- Handel ---------- */

/** Alles, was Betriebe oder Kraftwerke verarbeiten */
const ZULIEFERUNG = new Set<Ware>(TYPEN.flatMap(t => Object.keys(gebaeudeWerte(t).betrieb?.eingang ?? {}) as Ware[]).concat('oel'));

/**
 * Sinnvolle Handelsregeln: Überschuss verkaufen, Mangel decken und für das nächste Vorhaben einkaufen.
 * Wer spart, gibt das Gesparte nicht für Vorräte aus, sonst kommt das Vorhaben nie zustande.
 */
export function handelsrat(p: Partie, nr: number, vorhaben: Pick<Vorschlag, 'kosten' | 'geld'> = { kosten: {}, geld: 0 }): Record<Ware, Handelsregel> {
  const s = p.staaten[nr], b = bilanz(p, nr), c = charakterVon(s), regeln = {} as Record<Ware, Handelsregel>, frei = s.geld - vorhaben.geld, winter = winterluecke(p, nr, b, false);
  // Die Beraterin nennt den Einkauf dann unnötig. Hier darf nichts anderes stehen.
  const satt = p.umfang === 'land' && vorschau(p, nr, false, b).reicht.nahrung > 2 * LANDRAT.brotSorge;
  for (const w of WARENLISTE) {
    const fluss = b.zu[w] - b.ab[w] + vertragsfluss(p, nr, w), brauche = vorhaben.kosten[w] ?? 0, da = s.vorrat[w], lager = Math.max(RAT.baulager[w] ?? 0, b.ab[w] * RAT.lagerMonate, brauche, w === 'kohle' ? da + winter : 0, 4);
    const kaufe = (schwelle: number, preis: number) => { regeln[w] = { art: 'kaufen', schwelle: Math.ceil(schwelle), preis }; };
    if (w === 'nahrung' && !satt && da < b.ab[w] * 2) kaufe(b.ab[w] * RAT.lagerMonate, c.schmerz * 1.25);
    else if (w === 'kohle' && winter > 0 && s.geld > 20) kaufe(da + winter, c.schmerz);
    else if (brauche > da && s.geld > 20) kaufe(brauche, c.schmerz * 1.25);
    // Rohstoffe für laufende Werke kommen mit Gewinn wieder herein, Güter nur zum Teil.
    else if (ZULIEFERUNG.has(w) && fluss < 0 && da < b.ab[w] * 1.5 && s.geld > 20) kaufe(b.ab[w] * 2, Math.min(c.schmerz, 1.5));
    else if (w === 'gueter' && fluss < 0 && frei > 40 && s.politik.zustimmung < 52) kaufe(b.ab[w], 1.4);
    // Einen kleinen Vorrat gibt es nur von dem, was jemand braucht. In `land` gehört Öl nicht dazu.
    else if (da < lager && fluss < 0.8 && frei > 60 && !(w === 'nahrung' && satt) && !(w === 'oel' && p.umfang === 'land')) kaufe(Math.min(lager, da + 6), 1.15);
    // Schwindet die Nahrung, bleibt mehr davon im Lager.
    else regeln[w] = { art: 'verkaufen', schwelle: Math.ceil(lager * 1.3 + 4 + (w === 'nahrung' ? Math.max(0, -fluss) * 5 : 0)), preis: da > lager * 2.5 ? 0.3 : p.umfang === 'land' ? 0.6 : 0.7 };
  }
  return regeln;
}
