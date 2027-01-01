import { ANTRITT, DANK, MUEDE, REDNERLISTE, WERKLISTE, WERKREGEL as W, WEHRTEXTE, WERKTEXTE, werkwerte, type Redner, type Werk } from '../werte/amtszeit';
import { EREIGNISLISTE, ereigniswerte } from '../werte/ereignisse';
import { GELAENDE } from '../werte/karte';
import { GESETZLISTE, GRUPPENLISTE, WAHL } from '../werte/politik';
import { BLATTLISTE } from '../werte/presse';
import { SPIELER } from '../werte/staaten';
import { fuelle } from '../werte/themen';
import { standortProblem, zeichneWegeEin } from './bauen';
import { bezirkVon } from './bezirke';
import { letzteAntwort, notiere } from './chronik';
import { abstand, aufKarte, feldAuf, je, laenge, spalte, umkreis, zeile } from './felder';
import { gibAus } from './haushalt';
import { anzahl, monat } from './kennzahlen';
import { melde } from './meldungen';
import { drucke } from './presse';
import { dankrest, stoss } from './stimmung';
import { darfScherzen, imKrieg, wiederRuhigAb } from './scherz';
import { STAEDTE, stadtBei } from './szenario';
import { themenMonat } from './themen';
import { aendereTreue, kabinettVon, ministerVon, trageEin } from './treue';
import type { Amtszeit, Ergebnis, Grosswerk, Partie, Staat } from './typen';
import { wehrMonat } from './wehr';
import { einkaufspreis } from './weltmarkt';
import { wortMonat } from './wort';

/* Was mit dem ersten Wahlsieg beginnt: der Antritt und das große Werk. Themen, Armee und Wort haben eigene Dateien. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund }), JA: Ergebnis = { ok: true };

/* ---------- Antritt ---------- */

/** Was du in der ersten Amtszeit geantwortet hast, steht im Geschichtsbuch. Verstrichene Fristen kennt nur, wer gefragt hat. */
function fruehereAntworten(p: Partie, s: Staat): Amtszeit['antworten'] {
  const antworten: Amtszeit['antworten'] = {}, eigene = p.chronik.filter(x => x.wer === undefined);
  for (const art of EREIGNISLISTE) {
    const { figur } = ereigniswerte(art), letzte = letzteAntwort(eigene, art);
    if (letzte && !(figur && s.gedaechtnis[figur]?.some(e => e.art === art && e.verpasst && e.monat === letzte.monat))) antworten[art] = letzte.nr;
  }
  return antworten;
}

/** Legt die Amtszeit nach dem ersten Sieg an. Gesetze, die es da schon gab, gelten seit höchstens `DANK.nach` Monaten als neu. */
function ersteAmtszeit(p: Partie, s: Staat, nr: number, seit: number): Amtszeit {
  const erste = monat(p), { gesetze, wechsel } = s.politik;
  return { nr, seit, erste, haeuser: anzahl(p, s.nr, 'wohnhaus'), themen: [], akten: 0, antworten: fruehereAntworten(p, s), dank: Object.fromEntries(GESETZLISTE.map(k => [k, { stufe: gesetze[k], seit: Math.max(wechsel[k]?.seit ?? 0, erste - DANK.nach) }])), geschlagen: [], erfolge: 0 };
}

/** Am Abend eines Wahlsiegs. Danach ist ein Vierteljahr Ruhe. `merkt`: was von dieser Wahl nicht vergessen wird */
export function antreten(p: Partie, s: Staat, merkt: Pick<Amtszeit, 'wort' | 'lehre'>): void {
  if (s.nr !== SPIELER || p.umfang !== 'land' || p.frei) return;
  const m = monat(p), a = s.amtszeit ?? ersteAmtszeit(p, s, 1, m);
  delete a.wort;
  delete a.lehre;
  delete a.gehalten;
  s.amtszeit = Object.assign(a, { nr: a.nr + 1, seit: m, akten: 0, erfolge: 0 }, merkt);
  if (s.gegner?.wahl === m) a.geschlagen.push(s.gegner.partei);
  s.ereignisAb = Math.max(s.ereignisAb, m + ANTRITT.ruhe);
  if (s.naht) s.naht.ab = Math.max(s.naht.ab, m + ANTRITT.ruhe);
}

/** Nach einer Abwahl im freien Spiel: Wünsche und Themen sind vorbei. Ein Rohbau bleibt stehen, ein fertiges Werk behält seinen Vorteil. Hängt dort noch ein Band, schneidet es die Baustelle. Auf dem Sportplatz wird weiter gespielt, bloße Pflöcke verschwinden mit einem Satz, und nach einer Armee fragt niemand mehr. */
export function raeumeAmt(p: Partie, s: Staat): void {
  const w = laufendesWerk(s), letztes = s.werke?.at(-1), feld = s.wehr ? undefined : s.amtszeit?.vermessen;
  if (feld !== undefined && s.amtszeit!.themen.find(t => t.was === 'armee')?.wahl === 1) s.sportplatz = feld;
  else if (feld !== undefined) melde(p, s.nr, fuelle(WEHRTEXTE.geraeumt, { stadt: stadtBei(p, feld) }), 'info', feld);
  if (s.ereignis?.art === 'armee') s.ereignis = null;
  if (s.naht?.art === 'armee') s.naht = null;
  s.nachspiel = s.nachspiel.filter(x => x.art !== 'armee');
  delete s.amtszeit;
  if (letztes?.fertig !== undefined) letztes.redner ??= 'baustelle';
  if (w) { w.halt = true; wirkt(p, s, w); }
  if (p.belegt) belege(p);
}

/** Ein sichtbarer Erfolg. Ab der dritten Amtszeit vertreibt er die Müdigkeit. */
export const zaehleErfolg = (s: Staat): void => { if (s.amtszeit && s.amtszeit.nr >= MUEDE.abNr) s.amtszeit.erfolge++; };

/** Monatswechsel, vor den Ereignissen. So kommt ein Thema noch am selben Tag auf den Weg. */
export function amtszeitMonat(p: Partie, s: Staat): void {
  if (p.umfang !== 'land' || p.frei || p.ende || s.nr !== SPIELER) return;
  const { letzteWahl, gesetze, wechsel } = s.politik, m = monat(p);
  // Ein alter Stand nach einem Sieg holt den Antritt nach, ohne Fest und ohne Strafe: Die Wünsche zählen ab heute.
  if (!s.amtszeit && letzteWahl?.gewonnen) s.amtszeit = ersteAmtszeit(p, s, 2 + Math.max(0, Math.round((letzteWahl.monat - WAHL.erste) / WAHL.alle)), letzteWahl.monat);
  const a = s.amtszeit;
  if (!a) return;
  a.haeuser ??= anzahl(p, s.nr, 'wohnhaus');
  // Neu ist nur, was es noch nie gab. Wer ein Gesetz abschafft und wieder einführt, macht nichts frisch.
  for (const k of GESETZLISTE) { const d = a.dank[k], stufe = gesetze[k]; if (!d || stufe > d.stufe) a.dank[k] = { stufe, seit: wechsel[k]?.seit ?? m, ...(d && { vorher: dankrest(p, s, k, d.stufe) }) }; }
  themenMonat(p, s);
  werkMonat(p, s);
  wehrMonat(p, s);
  wortMonat(p, s);
}

/* ---------- Platz ---------- */

/** Felder eines Quadrats mit dieser Ecke links oben, oder keine, wenn es über den Rand ragt */
export function quadrat(feld: number, seite: number): number[] {
  const x = spalte(feld), y = zeile(feld);
  return !seite || feld < 0 || !aufKarte(x + seite - 1, y + seite - 1) ? [] : Array.from({ length: seite * seite }, (_, i) => feldAuf(x + i % seite, y + Math.floor(i / seite)));
}

/** Nächstes freies Quadrat bei einem Stadtkern im selben Bezirk, seine Ecke links oben, oder -1. Wald wird gerodet. Bodenschätze, Wege und der letzte Zugang zu einem Lager bleiben frei. */
export function freierPlatz(p: Partie, kern: number, seite: number): number {
  const plaetze: [number, number][] = [], passt = (q: Partie, f: number): boolean => !p.rohstoff[f] && p.bezirk[f] === p.bezirk[kern] && !standortProblem(q, SPIELER, 'wohnhaus', f);
  umkreis(kern, W.umkreis, f => { const felder = quadrat(f, seite); if (felder.length && felder.every(x => passt(p, x))) plaetze.push([laenge(spalte(f) + (seite - 1) / 2 - spalte(kern), zeile(f) + (seite - 1) / 2 - zeile(kern)), f]); });
  plaetze.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // Vier Felder zusammen können versperren, was jedes für sich offen lässt.
  return plaetze.find(([, f]) => quadrat(f, seite).every((x, i, alle) => !i || passt({ ...p, belegt: [...p.belegt ?? [], ...alle.slice(0, i)] }, x)))?.[1] ?? -1;
}

/** Wo dieses Werk stünde, oder null, wenn nirgends Platz ist. Die Autobahn läuft auf vorhandener Straße und braucht keinen. */
export function werkplatz(p: Partie, was: Werk): { feld: number; stadt: string } | null {
  const { seite, staedte } = werkwerte(was);
  if (!seite) return { feld: -1, stadt: staedte.at(-1)! };
  for (const stadt of staedte) { const feld = freierPlatz(p, kernVon(stadt), seite); if (feld >= 0) return { feld, stadt }; }
  return null;
}
const kernVon = (stadt: string): number => STAEDTE.find(x => x.name === stadt)!.feld;
/** Die Stadt, zu der ein Werk gehört. Bei der Autobahn ihr Ende */
export const werkstadt = (w: Pick<Grosswerk, 'was' | 'feld'>): string => { const { staedte } = werkwerte(w.was); return w.feld < 0 ? staedte.at(-1)! : [...staedte].sort((a, b) => abstand(kernVon(a), w.feld) - abstand(kernVon(b), w.feld))[0]; };
export const werktitel = (w: Pick<Grosswerk, 'was' | 'feld'>): string => fuelle(werkwerte(w.was).titel, { stadt: werkstadt(w) });
export const werkbezirk = (p: Partie, w: Grosswerk): number => bezirkVon(p, w.feld < 0 ? kernVon(werkstadt(w)) : w.feld);

/** Was `p.belegt` enthalten muss: große Werke und das Feld der Armee, 2×2 */
export function belegteFelder(p: Partie): number[] {
  const { werke = [], wehr, amtszeit, sportplatz } = p.staaten[SPIELER];
  return [...werke.flatMap(w => quadrat(w.feld, werkwerte(w.was).seite)), ...quadrat(wehr ? wehr.feld : amtszeit?.vermessen ?? sportplatz ?? -1, 2)].sort((a, b) => a - b);
}
/** Nach jeder Änderung an Werk, Kaserne oder Sportplatz: Das Land sperrt die Felder, rodet sie, und wer dort Acker oder Wald hatte, erntet weniger. */
export function belege(p: Partie): void {
  const felder = belegteFelder(p);
  if (felder.length) p.belegt = felder; else delete p.belegt;
  for (const f of felder) if (p.gelaende[f] === GELAENDE.wald) p.gelaende[f] = GELAENDE.gras;
  zeichneWegeEin(p);
}

/* ---------- Das große Werk ---------- */

/** Monate je Stufe */
export const STUFENMONATE = W.monate / W.stufen;
export const werkstufe = (w: Pick<Grosswerk, 'stand'>): number => Math.floor(w.stand / STUFENMONATE);
export const laufendesWerk = (s: Staat): Grosswerk | null => { const w = s.werke?.at(-1); return w && w.fertig === undefined ? w : null; };

/** Warum gerade gar kein Werk zu wählen ist, oder null */
export function werkwahlProblem(p: Partie, s: Staat): string | null {
  const a = s.amtszeit, w = s.werke?.at(-1);
  if (!a || p.frei) return 'Erst nach einer gewonnenen Wahl.';
  if (w && w.fertig === undefined) return 'Du baust schon an einem großen Werk.';
  return w && (!w.redner || a.seit < w.fertig!) || (s.werke?.length ?? 0) >= W.hoechstens ? 'Das nächste große Werk gibt es nach der nächsten gewonnenen Wahl.' : null;
}
/** Warum dieses Werk nicht geht, oder null */
export function werkProblem(p: Partie, s: Staat, was: Werk, platz = werkplatz(p, was)): string | null {
  const warten = werkwahlProblem(p, s), { rate, staedte } = werkwerte(was);
  if (s.werke?.some(w => w.was === was && w.fertig !== undefined)) return 'Das steht schon.';
  if (warten) return warten;
  return !platz ? `Bei ${staedte[0]} ist kein Platz mehr frei.` : s.geld < rate + W.reserve ? `Dafür brauchst du ${rate + W.reserve} Geld in der Kasse.` : null;
}
/** Rat des Kabinetts: das günstigste Werk, das es noch nicht gibt und für das Platz ist */
export const werkrat = (p: Partie, s: Staat): Werk | null => WERKLISTE.filter(w => !s.werke?.some(x => x.was === w) && werkplatz(p, w)).sort((a, b) => werkwerte(a).rate - werkwerte(b).rate)[0] ?? null;

export function beginneWerk(p: Partie, s: Staat, was: Werk): Ergebnis {
  if (!WERKLISTE.includes(was)) return nein('Dieses Werk gibt es nicht.');
  const platz = werkplatz(p, was), grund = werkProblem(p, s, was, platz);
  if (grund || !platz) return nein(grund!);
  const w: Grosswerk = { was, seit: monat(p), feld: platz.feld, stand: 0, bezahlt: 0, stufen: [], ruht: 0 }, titel = werktitel(w);
  (s.werke ??= []).push(w);
  if (w.feld >= 0) belege(p);
  // Dieselbe Frage kommt nicht noch einmal als Akte, und liegt sie schon da, ist sie hiermit beantwortet.
  s.nachspiel = s.nachspiel.filter(x => x.art !== was);
  if (s.ereignis?.art === was) s.ereignis = null;
  if (s.naht?.art === was) { s.naht = null; if (s.kabinett) s.kabinett.akte = null; }
  wirkt(p, s, w);
  notiere(p, s, `Baubeginn: ${titel}.`, 'wende', werkbezirk(p, w));
  melde(p, s.nr, `Baubeginn: ${titel}. ${W.monate} Monate, ${werkwerte(was).rate} Geld im Monat.`, 'gut', w.feld);
  return JA;
}

export function halteWerkAn(p: Partie, s: Staat, an: boolean): Ergebnis {
  const w = laufendesWerk(s);
  if (!w || p.frei) return nein('Hier wird nichts gebaut.');
  // Was wegen der Pause ruhte, lag nicht am Geld.
  if (an) w.halt = true; else { delete w.halt; w.ruht = 0; }
  wirkt(p, s, w);
  return JA;
}

/** Setzt, was ein Werk heute bringt und kostet: Ärger nur, solange gebaut wird, den halben Vorteil ab der dritten Stufe, den ganzen am Ende und dazu den Stolz. */
function wirkt(p: Partie, s: Staat, w: Grosswerk): void {
  const { bau, vorteil: { tempo = 0, geld = 0, stimmung = {} } } = werkwerte(w.was), text = werktitel(w), ab = monat(p) - 1, fertig = w.fertig !== undefined, teil = fertig ? 1 : werkstufe(w) >= W.halbAb ? 0.5 : 0;
  const laune = Object.fromEntries(GRUPPENLISTE.map((g): [string, number] => [g, (fertig || w.halt ? 0 : bau[g] ?? 0) + (stimmung[g] ?? 0) * teil]).filter(([, n]) => n));
  s.sonder = s.sonder.filter(x => x.werk !== w.was);
  s.nachwirkung = s.nachwirkung.filter(x => x.werk !== w.was);
  if (tempo * teil) s.sonder.push({ mehr: tempo * teil, bis: W.immer, text, werk: w.was });
  if (geld * teil || Object.keys(laune).length) s.nachwirkung.push({ text, ab, bis: W.immer, geld: geld * teil, stimmung: laune, werk: w.was });
  // Eingeweiht wird für die Wähler: Der Stolz hält bis zum nächsten Wahltag.
  if (fertig) s.nachwirkung.push({ text: fuelle(WERKTEXTE.stolz, { werk: text }), ab, bis: s.politik.wahl, geld: 0, stimmung: je(GRUPPENLISTE, () => W.stolz), werk: w.was });
}

/** Was eine Baustufe braucht. `nimm` kommt aus dem Lager, den Rest kauft der Bau zum Preis von heute. */
export const werkstoff = (p: Partie, s: Staat, was: Werk): { ware: 'stein' | 'stahl'; menge: number; nimm: number; kauf: number }[] => (['stein', 'stahl'] as const).map(ware => {
  const menge = werkwerte(was).material[ware], nimm = Math.min(menge, Math.floor(s.vorrat[ware]));
  return { ware, menge, nimm, kauf: (menge - nimm) * einkaufspreis(p, ware) };
});

/** Was die nächste Rate kostet: Zu Beginn jeder Stufe kommt das Material dazu. */
export function werkrate(p: Partie, s: Staat, w: Grosswerk): { preis: number; nimm: { stein: number; stahl: number } } {
  const stoff = w.stand % STUFENMONATE ? [] : werkstoff(p, s, w.was), nimm = { stein: 0, stahl: 0 };
  for (const x of stoff) nimm[x.ware] = x.nimm;
  return { preis: stoff.reduce((n, x) => n + x.kauf, werkwerte(w.was).rate), nimm };
}

function werkMonat(p: Partie, s: Staat): void {
  const m = monat(p), a = s.amtszeit!, w = laufendesWerk(s), letztes = s.werke?.at(-1);
  if (letztes?.fertig !== undefined && !letztes.redner && !imKrieg(p) && m >= bandfrist(p, letztes)) weiheEin(p, s, 'baustelle');
  if (!w) {
    // Bei „Wenig“ wartet die leere Seite nicht ewig auf dich. Ein alter Stand zählt ab dem Laden, vorher gab es kein Buch.
    const x = ministerVon(s, 'wirtschaft'), was = kabinettVon(s).mitreden === 'wenig' && x && m >= Math.max(a.seit, a.erste) + W.wenigAb && !werkwahlProblem(p, s) ? werkrat(p, s) : null;
    if (was && beginneWerk(p, s, was).ok) trageEin(p, s, 'wirtschaft', { art: 'vorhaben', text: `Baubeginn: ${werktitel(laufendesWerk(s)!)}`, grund: 'Du hast ein halbes Jahr nichts ausgesucht', feld: laufendesWerk(s)!.feld });
    return;
  }
  const { preis, nimm } = werkrate(p, s, w), titel = werktitel(w);
  if (w.halt || s.geld < preis + W.reserve) {
    if (++w.ruht === 2 && !w.halt) melde(p, s.nr, `${titel}: Das Geld ist knapp, der Kran steht still.`, 'warnung', w.feld);
    return;
  }
  w.ruht = 0;
  gibAus(s, 'entscheidungen', preis);
  for (const x of ['stein', 'stahl'] as const) { s.vorrat[x] -= nimm[x]; s.buch.ab[x] += nimm[x]; }
  w.bezahlt += preis;
  if (++w.stand % STUFENMONATE) return;
  const stufe = werkstufe(w), name = werkwerte(w.was).stufen[stufe - 1], ort = werkbezirk(p, w);
  w.stufen.push(m);
  zaehleErfolg(s);
  if (w.stand >= W.monate) {
    w.fertig = m;
    stoss(s, `${titel} ist fertig`, W.fertig);
    drucke(p, s, 'einweihung', ort, { werk: titel, schlagzeile: fuelle(werkwerte(w.was).schlagzeile, { stadt: werkstadt(w) }) }, undefined, darfScherzen(p, s) ? {} : Object.fromEntries(BLATTLISTE.map(b => [b, [WERKTEXTE.nuechtern[b]]])));
    melde(p, s.nr, `${titel} ist fertig. ${imKrieg(p) ? WERKTEXTE.nachKrieg : WERKTEXTE.band}`, 'gut', w.feld);
  } else {
    stoss(s, `${titel} wächst`, W.stufe);
    notiere(p, s, `${titel}: ${name} steht. Das ist Stufe ${stufe} von ${W.stufen}.`, 'wende', ort, 'gut');
    melde(p, s.nr, `${titel}: ${name} steht.`, 'gut', w.feld);
  }
  wirkt(p, s, w);
}

/** Bis dahin darfst du sagen, wer das Band durchschneidet. Der Krieg zählt nicht mit. */
export const bandfrist = (p: Partie, w: Pick<Grosswerk, 'fertig'>): number => Math.max(w.fertig!, wiederRuhigAb(p)) + W.einweihen;

export function weiheEin(p: Partie, s: Staat, redner: Redner): Ergebnis {
  const w = s.werke?.at(-1), x = ministerVon(s, 'wirtschaft');
  if (!w || w.fertig === undefined || w.redner || p.frei) return nein('Es gibt nichts einzuweihen.');
  if (imKrieg(p)) return nein(WERKTEXTE.nachKrieg);
  if (!REDNERLISTE.includes(redner)) return nein('Das kann niemand übernehmen.');
  if (redner === 'minister' && !x) return nein('Der Stuhl für Wirtschaft ist leer.');
  w.redner = redner;
  if (redner === 'minister') aendereTreue(p, x!, 'einweihung', { was: werktitel(w) }); else stoss(s, `Einweihung: ${werktitel(w)}`, W[redner], [werkbezirk(p, w)]);
  return JA;
}
