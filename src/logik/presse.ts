import type { Ereigniswerte } from '../werte/ereignisse';
import { MENSCHEN, ZEIT } from '../werte/feldzug';
import { GEGNERPRESSE, GEGNERTITEL, gegnerworte, REDEN, REDEN_NUECHTERN } from '../werte/gegnertexte';
import { HEIMAT, STREIT } from '../werte/krieg';
import { GRUPPENLISTE, gesetzwerte, type Gesetz, type Gruppe, type Oppositionspartei } from '../werte/politik';
import {
  anlasswerte, ANLAESSE, BLAETTER, BLATTLISTE, ENTSCHEIDUNG_ALLGEMEIN, ENTSCHEIDUNG_ERNST, ENTSCHEIDUNG_FLUGBLATT, ENTSCHEIDUNG_RUNDFUNK, GESETZ_ALLGEMEIN, GESETZTEXTE, OHNE_ANZEIGE, PRESSE, type Anlass, type Blatt,
} from '../werte/presse';
import { SPIELER } from '../werte/staaten';
import { NACHSPIEL } from '../werte/streittexte';
import { bezirksworte, fuelle, tausender, THEMEN } from '../werte/themen';
import { WAREN } from '../werte/waren';
import { NUR_BERICHT, WENDEPUNKTE } from '../werte/chronik';
import { notiere } from './chronik';
import { monat } from './kennzahlen';
import { ausgangVon, feldzugVon, nachspielart } from './krieg';
import { darfScherzen } from './scherz';
import type { Ursache, Ursachen } from './stimmung';
import type { Ausgabe, Chronikeintrag, Partie, Staat } from './typen';
import { druckt, waehleAnzeige } from './verzierung';

/* Dieselbe Nachricht, drei Sichtweisen. Texte stehen in werte/presse.ts, hier steht, wann was gedruckt wird. */

type Fuellung = Partial<Record<string, string | number>>;
type Vorlagen = Partial<Record<Blatt, readonly string[]>>;

/** Wie oft gab es diesen Anlass schon? Beginnt je Partie woanders, damit nicht jede mit derselben Schlagzeile anfängt. */
function zaehle(p: Partie, s: Staat, art: string): number {
  const { zaehler } = s.politik.druck, n = zaehler[art] ?? 0;
  zaehler[art] = n + 1;
  return Math.abs(p.startwert) % 7 + n;
}

/** Setzt eine Ausgabe. Unter staatlicher Aufsicht verschwinden die kritischen Blätter, dafür kursiert ein Flugblatt. Bots lesen keine Zeitung. */
function setze(p: Partie, s: Staat, kopf: Pick<Ausgabe, 'art' | 'anlass' | 'schlecht' | 'bezirk'>, vorlagen: Vorlagen, werte: Fuellung, nr: number, was?: Chronikeintrag['was']): void {
  if (s.kern) return;
  const alles = { ...bezirksworte(s.bezirke[kopf.bezirk]?.name), chef: s.profil.fuehrung, ...werte };
  const aufsicht = s.politik.gesetze.presse > 0, erlaubt = (b: Blatt) => b === 'flugblatt' ? aufsicht : !aufsicht || b === 'rundfunk' || (b === 'boerse' && !kopf.schlecht);
  const texte = BLATTLISTE.filter(b => vorlagen[b]?.length && erlaubt(b)).map(blatt => ({ blatt, text: fuelle(vorlagen[blatt]![nr % vorlagen[blatt]!.length], alles) }));
  // Ohne Zeitung in der Ausgabe gibt es keinen Platz für eine Anzeige. Dann bleibt sie für später.
  const anzeige = texte.some(t => druckt(t.blatt)) && !OHNE_ANZEIGE.includes(kopf.art as Anlass) ? waehleAnzeige(p, s, kopf.schlecht) : undefined;
  s.politik.zeitung.push({
    nr: ++p.nummer, monat: monat(p), ...kopf, anlass: fuelle(kopf.anlass, alles),
    texte, ...(anzeige && { anzeige }),
  });
  if (s.politik.zeitung.length > PRESSE.archiv) s.politik.zeitung.shift();
  // Entscheidungen schreibt ereignisse.ts selbst in die Chronik, dort steht auch die Antwort.
  if (kopf.art === 'entscheidung') return;
  const { art } = kopf, text = fuelle(kopf.anlass, alles);
  if (art === 'gesetz') notiere(p, s, text, 'wende', kopf.bezirk);
  else notiere(p, s, text, WENDEPUNKTE.includes(art) ? 'wende' : 'schlagzeile', kopf.bezirk, NUR_BERICHT.includes(art) ? 'keiner' : kopf.schlecht ? 'schlecht' : 'gut', { anlass: art, ...(was && { was }) });
}

/** Schlagzeile zu einem Anlass. `bezirk` -1 meint das ganze Land. `was` merkt sich nur die Chronik. `eigene` ersetzt die Sätze einzelner Blätter. */
export function drucke(p: Partie, s: Staat, art: Anlass, bezirk = -1, werte: Fuellung = {}, was?: Chronikeintrag['was'], eigene: Vorlagen = {}): void {
  if (s.kern) return;
  const w = anlasswerte(art);
  setze(p, s, { art, anlass: w.titel, schlecht: !!w.schlecht, bezirk }, { ...w.texte, ...eigene }, werte, zaehle(p, s, art), was);
  if (art in THEMEN || Object.values(LAGE).includes(art)) merke(s, art);
}

/** Wie die Leser eines Blatts zu etwas stehen, das ihre Gruppe trifft */
const urteil = (blatt: 'schicht' | 'feld' | 'boerse', wirkung: Partial<Record<Gruppe, number>>, ab: number): 'gut' | 'schlecht' | 'egal' => { const w = wirkung[BLAETTER[blatt].gruppe] ?? 0; return w >= ab ? 'gut' : w <= -ab ? 'schlecht' : 'egal'; };

/** Ein Gesetz ist durch. Neue Stufen haben eigene Texte, sonst entscheidet, wer gewinnt und wer verliert. */
export function druckeGesetz(p: Partie, s: Staat, gesetz: Gesetz, von: number, stufe: number): void {
  const { stufen } = gesetzwerte(gesetz), titel = stufen[stufe].beschluss, eigene = GESETZTEXTE[gesetz]?.[stufe];
  const wirkung = Object.fromEntries(GRUPPENLISTE.map(g => [g, (stufen[stufe].stimmung[g] ?? 0) - (stufen[von].stimmung[g] ?? 0)])) as Record<Gruppe, number>;
  const allgemein: Vorlagen = { rundfunk: ['Das Parlament stimmt zu: {titel}'], flugblatt: ['{titel}: Fragt euch, wer davon hat!'] };
  for (const b of ['schicht', 'feld', 'boerse'] as const) allgemein[b] = GESETZ_ALLGEMEIN[b][urteil(b, wirkung, 2)];
  const vorlagen = eigene ? Object.fromEntries(Object.entries(eigene).map(([b, t]) => [b, [t]])) as Vorlagen : allgemein;
  setze(p, s, { art: 'gesetz', anlass: `Beschlossen: ${titel}`, schlecht: false, bezirk: -1 }, vorlagen, { titel }, 0);
}

/** Der Spieler hat entschieden, und jedes Blatt fragt: Was heißt das für unsere Leser? Nach einem Unglück schreiben alle nüchtern, und zu manchen Akten hat jedes seinen eigenen Satz. */
export function druckeEntscheidung(p: Partie, s: Staat, schlagzeile: string, wirkung: Partial<Record<Gruppe, number>>, bezirk = -1, ernst = false, eigene?: Ereigniswerte['presse']): void {
  if (s.kern) return;
  const vorlagen: Vorlagen = { rundfunk: ENTSCHEIDUNG_RUNDFUNK, flugblatt: ENTSCHEIDUNG_FLUGBLATT }, texte = ernst ? ENTSCHEIDUNG_ERNST : ENTSCHEIDUNG_ALLGEMEIN;
  for (const b of ['schicht', 'feld', 'boerse'] as const) vorlagen[b] = eigene ? [eigene[b]] : texte[b][urteil(b, wirkung, 2)];
  setze(p, s, { art: 'entscheidung', anlass: schlagzeile, schlecht: GRUPPENLISTE.reduce((n, g) => n + (wirkung[g] ?? 0), 0) < -4, bezirk }, vorlagen, {}, zaehle(p, s, 'entscheidung'));
}

/** Neues von der Gegenseite. Darf gescherzt werden, hat sie eigene Sätze, sonst gilt die nüchterne Reihe. `nr`: die wievielte Rede es ist. `probe`: was die Presse nachgerechnet hat */
export function druckeGegner(p: Partie, s: Staat, art: keyof typeof GEGNERPRESSE, partei: Oppositionspartei | null, bezirk = -1, nr = -1, probe = ''): void {
  const w = anlasswerte(art), witzig = darfScherzen(p, s), eigene: Partial<Record<Oppositionspartei | 'alle', Vorlagen>> = GEGNERPRESSE[art], n = zaehle(p, s, art), titel = witzig && GEGNERTITEL[art];
  const rede = ((witzig && partei ? REDEN[partei] : REDEN_NUECHTERN)[nr] ?? REDEN_NUECHTERN[0]).kurz;
  setze(p, s, { art, anlass: titel ? titel[n % titel.length] : w.titel, schlecht: !!w.schlecht, bezirk }, witzig ? partei && eigene[partei] || eigene.alle! : w.texte, { ...(partei && gegnerworte(partei)), rede, probe }, n);
}

/* ---------- Lagebericht ---------- */

/** Zu welcher Schlagzeile eine Ursache wird, wenn sie die Leute freut. Ärger heißt in der Zeitung wie das Thema selbst. */
const LAGE: Partial<Record<Ursache['thema'], Anlass>> = {
  hunger: 'sattGut', wohnen: 'wohnenGut', gueter: 'gueterGut', hoefe: 'hoefeGut', getreide: 'hoefeGut', werke: 'werkeGut', arbeitslos: 'werkeGut', wachstum: 'wachstumGut',
  lohnsteuer: 'steuerGut', gewinnsteuer: 'steuerGut', brotpreis: 'steuerGut', aufbau: 'aufbau',
};
const anlassFuer = (u: Ursache): Anlass | null => u.wert > 0 ? LAGE[u.thema] ?? null : u.thema !== 'aufbau' && u.thema in ANLAESSE ? u.thema as Anlass : null;

/** Themen, die gerade in der Zeitung standen, kommen eine Weile nicht wieder. */
function merke(s: Staat, art: Anlass): void {
  const { themen } = s.politik.druck;
  themen.push(art);
  if (themen.length > PRESSE.themenpause) themen.shift();
}

/**
 * Was Streit und Krieg auf den Titel bringen, höchstens eins im Monat und jedes je Streit oder Krieg nur einmal. Dann steht dort nichts anderes.
 * Die Wendepunkte schreibt streit.ts selbst in die Chronik.
 */
function vomStreit(p: Partie, s: Staat): boolean {
  const { vorlauf: v, ende: e } = p.krieg ?? {}, f = feldzugVon(p), { zaehler } = s.politik.druck, m = monat(p), her = e ? m - e.monat : -1;
  const titel = (art: Anlass, werte: Fuellung = {}): true => { drucke(p, s, art, -1, werte); return true; };
  /** Hat es sich seit diesem Monat schon jemand gemerkt? Dann war es schon in der Zeitung. */
  const neu = (art: Anlass, seit: number): boolean => { const name = `zuletzt-${art}`, war = zaehler[name]; if (war !== undefined && war >= seit) return false; zaehler[name] = m; return true; };
  if (f) {
    const lang = Math.floor(f.takt / ZEIT.schritte);
    // Wer gleich am Monatswechsel marschiert, hat beim nächsten schon einen ganzen Monat Krieg hinter sich.
    if (f.takt <= ZEIT.schritte && neu('kriegBeginn', m - lang)) return titel('kriegBeginn');
    return lang === 2 ? titel('kriegZug') : lang === 4 && titel('kriegPost');
  }
  // Groll schwankt um seine Schwelle. Eine Nachricht ist es nur beim ersten Mal.
  if (v) return v.stufe === 'spannung' && v.seit === m && neu('streitSpannung', m - STREIT.wieder) && titel('streitSpannung');
  if (!e) return false;
  if (her === HEIMAT.besuch) return titel('waagehaus', { wort: NACHSPIEL.wort[nachspielart(e)] });
  if (e.ohne) return her === 1 && (e.ohne === 'zollvertrag' ? !!e.zoll && titel('streitVertrag', { n: e.zoll.geld }) : titel(e.ohne === 'uebergabe' ? 'streitUebergabe' : 'streitEinigung'));
  const [heim] = e.heimkehrer;
  if (her === 1) { drucke(p, s, e.friede!.sieger === SPIELER ? 'friedeGut' : e.friede!.sieger < 0 ? 'friedeOffen' : 'friedeSchlecht', -1, {}, ausgangVon(e) === 'teilerfolg' ? 'teil' : undefined); return true; }
  if (heim?.monat === m) return titel('kriegHeimkehr', { n: tausender(Math.max(MENSCHEN.runden, Math.round(heim.leute / MENSCHEN.runden) * MENSCHEN.runden)) });
  return !!heim && her === HEIMAT.gedenken && titel('kriegGedenken');
}

/** Alle drei Monate steht in der Zeitung, was die Leute gerade am meisten bewegt, und wo. */
export function presseMonat(p: Partie, s: Staat, alle: Ursachen[]): void {
  const { druck } = s.politik, volk = Math.max(1, s.einwohner);
  if (p.krieg && s.nr === SPIELER && vomStreit(p, s)) return;
  if (s.kern || monat(p) < druck.naechste) return;
  let best: { art: Anlass; bezirk: number; u: Ursache } | null = null, wert = 0;
  s.bezirke.forEach((b, bezirk) => { for (const g of GRUPPENLISTE) for (const u of alle[bezirk][g]) {
    const art = anlassFuer(u);
    if (!art || druck.themen.includes(art)) continue;
    // Was viele trifft, zählt mehr. Große Bezirke bestimmen aber nicht allen Gesprächsstoff.
    const gewicht = Math.abs(u.wert) * (u.wert < 0 ? 1.25 : 1) * b.anteile[g] * (0.4 + b.einwohner / volk);
    if (gewicht > wert) { wert = gewicht; best = { art, bezirk, u }; }
  } });
  const b = best as { art: Anlass; bezirk: number; u: Ursache } | null;
  if (!b) return;
  druck.naechste = monat(p) + PRESSE.lageAlle;
  drucke(p, s, b.art, b.bezirk, { n: b.u.n, ware: b.u.ware && WAREN[b.u.ware].name });
}
