/**
 * Alles, was Bild und Bedienung über eine Stadtschlacht wissen. Hier wird nur gelesen, keine Abfrage verändert das Gefecht.
 * `k` ist das Gefecht, `wir` die Seite des Spielers. Über den Gegner steht hier nie mehr, als eigene Leute sehen oder gesehen haben.
 *
 * Ablauf für die Oberfläche: `neueSchlacht`, `befiehl` für Aufstellung und `los`, dann je Viertelsekunde (`SCHRITT`) einmal `schritt`, danach `ereignisse`.
 * Dazwischen zeichnet das Bild zwischen `vorher` und `lage` weich weiter. Bei einer offenen Frage steht `schritt` von selbst still.
 */
import {
  aufstellungProblem, aussicht, drueben, feldVon, gefahren, gefragt, haltNachPlan, hatBeobachter, imGefecht, istMatt, istRad, istSichtbar, kaempft, kampfkraft, karteVon, kostenfeld, naechsterSchritt, offen, ort, ortswert, planVon, plane, plaeneFuer, punkt, schweigt, sekunde, stufe, suche, takte, viertelVon, weitZu, wegzeit, werteAus,
  type Haus, type Schlacht, type Truppenbefehl, type Verband, type Zustand,
} from './logik/schlacht';
import { ARTILLERIE, GENERAL, KAMPF, SCHLACHT, TRUPPEN, VIERTELKAMPF, WENDE, type Befehlsart, type Punkt, type Seite, type Truppenart } from './werte/schlacht';
import { ANLAESSE, ANSAGEN, ENDEN, FRAGEN, FUNK, GEFECHT, GENERALNAME, GRUENDE, HINWEISE, KNAPP, LAGEFUNK, MARKEN, OHNE, PREIS, SCHRITTE, ZAHLWORT } from './werte/schlachttexte';
import { fuelle } from './werte/themen';

export { alsText, ausText, befiehl, gefragt, neueSchlacht, schritt, sichtfeld, stadtstand } from './logik/schlacht';
export type { Befehl, Ergebnis, Gefechtsauftrag, Haus, Schlacht, Stadtstand, Truppenbefehl, Zustand } from './logik/schlacht';
export { BEFEHLSTEXTE } from './werte/schlachttexte';
export { OBERGRENZEN, SCHLACHTBILD, STADTBILDER, VORRAT } from './werte/schlachtbild';
export type { Hausart, Rechteck, Schmuckart, Stadtbild } from './werte/schlachtbild';
export type { Befehlsart, Punkt, Seite, Truppenart } from './werte/schlacht';
/** Ein Rechenschritt und die längste Dauer eines Gefechts in Sekunden, Reichweiten in Feldern */
export const SCHRITT = SCHLACHT.schritt, DAUER = SCHLACHT.dauer, REICHWEITE: Readonly<Record<Truppenart, number>> = { infanterie: TRUPPEN.infanterie.weit, panzer: TRUPPEN.panzer.weit, artillerie: ARTILLERIE.weit };

/* ---------- Die Stadt ---------- */

export interface Stadtansicht {
  name: string; breite: number; hoehe: number;
  /** Zeichen je Feld, Bedeutung in `werte/schlachtstadt.ts` */
  zeilen: readonly string[];
  viertel: readonly { nr: number; name: string; felder: readonly number[]; mitte: Punkt }[];
  haeuser: readonly Haus[]; bruecke: readonly number[];
  orte: Readonly<Record<string, Punkt>>;
  /** Straßenstellen, an denen eine Barrikade stehen darf */
  stellen: readonly { nr: number; name: string; felder: readonly Punkt[] }[];
  /** Hier hält der Zug, darum geht es, und hier kommt man drüben von der Brücke */
  gleis: Punkt; kern: Punkt; kopf: Punkt | null;
}
/** Was sich im Gefecht nie ändert. Einmal beim Aufbau lesen. */
export function stadtansicht(k: Schlacht): Stadtansicht {
  const m = karteVon(k), alle = Array.from({ length: m.felder }, (_, f) => f);
  return {
    name: m.plan.name, breite: m.breite, hoehe: m.hoehe, zeilen: m.plan.zeilen, haeuser: m.haeuser, bruecke: alle.filter(f => m.zeichen[f] === '='), orte: m.plan.orte,
    viertel: m.plan.viertel.map((v, nr) => { const felder = alle.filter(f => m.viertel[f] === nr), orte = felder.map(f => punkt(k, f)); return { nr, name: v.name, felder, mitte: [orte.reduce((n, p) => n + p[0], 0) / orte.length, orte.reduce((n, p) => n + p[1], 0) / orte.length] as const }; }),
    stellen: m.plan.stellen.map((s, nr) => ({ nr, name: s.name, felder: s.felder })), gleis: m.plan.orte[m.plan.gleis.ort], kern: m.plan.orte[m.plan.kern], kopf: m.plan.bruecke ? m.plan.orte[m.plan.bruecke.kopf] : null,
  };
}
export interface Stadtzustand {
  /** Je Haus 0 heil, 1 beschädigt, 2 Ruine */
  haeuser: (0 | 1 | 2)[];
  /** Straßenfelder mit Schutt: gesperrt für Panzer und Geschütze, Deckung für Infanterie */
  schutt: readonly number[];
  bruecke: 'heil' | 'geladen' | 'weg';
  /** Nur die, von denen die eigene Seite weiß. `heil` 0 bis 100 */
  barrikaden: { stelle: number; heil: number }[];
}
export const stadtzustand = (k: Schlacht, wir: Seite): Stadtzustand => ({
  haeuser: k.haeuser.map(stufe), schutt: k.schutt, bruecke: !k.bruecke ? 'weg' : k.wende?.bis !== undefined ? 'geladen' : 'heil',
  barrikaden: k.barrikaden.filter(b => wir === 1 || b.bekannt).map(b => ({ stelle: b.stelle, heil: b.heil })),
});
export interface Viertelstand { nr: number; name: string; /** 0 bis 100 */ deinAnteil: number; deins: boolean; umkaempft: boolean; /** Der Gegner nimmt es gerade, seit ein paar Sekunden */ wankt: boolean; /** Um dieses Viertel geht es */ ziel: boolean }
/** Wie es um ein Viertel steht, wissen beide Seiten immer: Die Anwohner melden es. Wer dort gerade steht, wissen sie nicht. */
export const viertelstaende = (k: Schlacht, wir: Seite): Viertelstand[] => karteVon(k).plan.viertel.map((v, nr) => {
  const da = (s: Seite): boolean => k.verbaende.some(x => x.seite === s && x.art === 'infanterie' && kaempft(x) && viertelVon(k, feldVon(k, x)) === nr && (s === wir || istSichtbar(k, wir, x.nr)));
  return { nr, name: v.name, deinAnteil: wir ? 100 - k.anteil[nr] : k.anteil[nr], deins: k.besitzer[nr] === wir, umkaempft: da(0) && da(1), wankt: k.meldungen.some(e => e.was === 'gewinnt' && e.viertel === nr && e.an === wir && k.takt - e.takt < takte(KAMPF_MELDUNG)), ziel: v.id === karteVon(k).plan.ziel };
});

/** Was von der eigenen Infanterie noch da ist, in Prozent, und unter welcher Marke die Seite weicht */
export const kraftstand = (k: Schlacht, wir: Seite): { kraft: number; weicht: number; knapp: boolean } => { const kraft = kampfkraft(k, wir); return { kraft: Math.min(100, kraft * 100), weicht: VIERTELKAMPF.weicht * 100, knapp: kraft < VIERTELKAMPF.warnt }; };
/** In dieser letzten Minute entscheidet nur noch, wem das Zielviertel gehört. */
export const letzteMinute = (k: Schlacht): boolean => k.phase === 'gefecht' && sekunde(k) >= DAUER - VIERTELKAMPF.schluss;

/* ---------- Die Verbände ---------- */

export type Haltung = 'steht' | 'geht' | 'kniet' | 'duckt' | 'weicht' | 'flieht' | 'ergeben';
export interface Verbandsansicht {
  nr: number; deiner: boolean; art: Truppenart; name: string;
  /** Lage in Feldern, jetzt und vor dem letzten Schritt. Blick als Richtung der Länge 1 */
  lage: Punkt; vorher: Punkt; blick: Punkt;
  /** 0 bis 100. Beim Gegner ist die Moral auf Zwanziger geschätzt und fehlt, wenn ihn gerade niemand sieht. */
  staerke: number; moral: number | null; leute: number;
  haltung: Haltung;
  /** Sekunden, seit man ihn zuletzt sah. 0 heißt: jetzt. Alles darüber blass zeichnen */
  gesehenVor: number;
  /** Lage dessen, auf den er schießt, für Turm und Mündungsfeuer. Artillerie: ihr Ziel, solange sie feuert */
  feuertAuf: Punkt | null;
  unterBeschuss: boolean;
  /** Deckung 0 bis 3 an diesem Ort */
  deckung: 0 | 1 | 2 | 3;
  /** Nur bei eigenen Verbänden: laufender Befehl mit Weg, ob er angeschlagen oder abgeschnitten ist und ob ihn der Spieler führt, obwohl der General an ist */
  befehl: Befehlsart | null; zustand: Zustand | null; weg: Punkt[]; ziel: Punkt | null; matt: boolean; abgeschnitten: boolean; vonDir: boolean;
}
/** Alle Verbände, die zu sehen sind: eigene, sichtbare Gegner, zuletzt gesehene und wer die weiße Fahne zeigt */
export function verbandsansichten(k: Schlacht, wir: Seite): Verbandsansicht[] {
  const liste: Verbandsansicht[] = [];
  for (const v of k.verbaende) {
    const deiner = v.seite === wir, sicht = deiner ? undefined : k.gesehen[wir].find(e => e.nr === v.nr), jetzt = deiner || sicht?.takt === k.takt;
    const fahne = v.zustand === 'ergeben' && (deiner || k.meldungen.some(e => e.was === 'ergeben' && e.verband === v.nr && e.an !== v.seite));
    if (!fahne && (deiner ? !imGefecht(v) : !sicht)) continue;
    const offen = jetzt || fahne, o = offen ? v : sicht!, leute = Math.round((offen ? v.staerke : sicht!.staerke) * TRUPPEN[v.art].leute);
    const rohr = v.art === 'artillerie' && v.befehl === 'unterstuetzen' && k.takt - v.schuss < takte(ARTILLERIE.pause), auf = !offen ? null : v.feuert >= 0 ? k.verbaende[v.feuert] : null;
    liste.push({
      nr: v.nr, deiner, art: v.art, name: v.name, lage: [o.x, o.y], vorher: offen ? v.vor : [o.x, o.y], blick: offen ? v.blick : [0, wir ? 1 : -1],
      staerke: offen ? v.staerke : sicht!.staerke, moral: deiner ? v.moral : offen ? Math.round(v.moral / 20) * 20 : null, leute,
      haltung: offen ? haltung(k, v) : 'steht', gesehenVor: offen ? 0 : (k.takt - sicht!.takt) * SCHRITT, feuertAuf: auf ? [auf.x, auf.y] : rohr && offen ? punkt(k, v.ziel) : null,
      unterBeschuss: offen && k.takt - Math.max(v.getroffen, v.beschossen) < takte(2), deckung: deckung(k, v.seite, feldVon(k, o)),
      befehl: deiner ? v.befehl : null, zustand: deiner ? v.zustand : null, weg: deiner ? v.weg.map(f => punkt(k, f)) : [], ziel: deiner && v.ziel >= 0 && (v.weg.length || v.befehl === 'unterstuetzen') ? punkt(k, v.ziel) : null,
      matt: deiner && istMatt(v), abgeschnitten: deiner && v.kessel, vonDir: deiner && v.eigen && k.generaele[wir].an,
    });
  }
  return liste;
}
function haltung(k: Schlacht, v: Verband): Haltung {
  if (v.zustand === 'ergeben' || v.zustand === 'flieht' || v.zustand === 'weicht') return v.zustand;
  if (v.steht < 0) return 'geht';
  return k.takt - v.beschossen < takte(ARTILLERIE.druckDauer) ? 'duckt' : deckung(k, v.seite, feldVon(k, v)) ? 'kniet' : 'steht';
}
/** Schilde bei Aufstellung und Vorschau: 0 offene Straße bis 3 bester Ort */
export function deckung(k: Schlacht, seite: Seite, feld: number): 0 | 1 | 2 | 3 {
  const { haus, barrikade } = ortswert(k, seite, feld), wert = haus + barrikade;
  return wert >= 0.45 ? 3 : wert >= 0.25 ? 2 : wert > 0 ? 1 : 0;
}
/** Granaten: eigene in der Luft mit den Sekunden bis zum Einschlag, danach alle, seit `vor` Sekunden */
export const granaten = (k: Schlacht, wir: Seite): { feld: number; in: number; vor: number }[] =>
  k.granaten.filter(g => g.takt <= k.takt || k.verbaende[g.von].seite === wir).map(g => ({ feld: g.feld, in: Math.max(0, g.takt - k.takt) * SCHRITT, vor: Math.max(0, k.takt - g.takt) * SCHRITT }));

/* ---------- Ereignisse für Bild und Ton ---------- */

export type Ereignis =
  /** Gewehre oder Panzerkanone. Der Takt der Salven ist nur fürs Auge und Ohr. */
  | { art: 'salve'; womit: Truppenart; wo: Punkt; auf: Punkt; deine: boolean }
  /** Geschütze feuern. `wo` fehlt, wenn man sie nicht sieht. */
  | { art: 'abschuss'; wo: Punkt | null; deine: boolean }
  | { art: 'einschlag'; wo: Punkt } | { art: 'einsturz'; was: 'haus' | 'barrikade' | 'bruecke'; nr: number; wo: Punkt }
  /** Eine neue Zeile im Funk */
  | { art: 'funk'; meldung: Funkspruch };
/** Was im letzten Schritt geschah. Nach jedem `schritt` einmal lesen, dann geht nichts verloren. */
export function ereignisse(k: Schlacht, wir: Seite): Ereignis[] {
  const liste: Ereignis[] = [];
  if (k.phase !== 'aufstellung') for (const v of k.verbaende) {
    const deine = v.seite === wir, da = deine || istSichtbar(k, wir, v.nr), wo: Punkt = [v.x, v.y];
    if (v.feuert >= 0 && da && (k.takt + v.nr * 3) % takte(SCHLACHT.salve[v.art]) === 0) liste.push({ art: 'salve', womit: v.art, wo, auf: [k.verbaende[v.feuert].x, k.verbaende[v.feuert].y], deine });
    if (v.art === 'artillerie' && v.befehl === 'unterstuetzen' && v.schuss === k.takt) liste.push({ art: 'abschuss', wo: da ? wo : null, deine });
  }
  for (const g of k.granaten) if (g.fertig && g.takt === k.takt) liste.push({ art: 'einschlag', wo: punkt(k, g.feld) });
  for (const e of k.einstuerze) if (e.takt === k.takt) liste.push({ art: 'einsturz', was: e.was, nr: e.nr, wo: punkt(k, e.feld) });
  for (const meldung of funk(k, wir, k.takt)) liste.push({ art: 'funk', meldung });
  return liste;
}

/* ---------- Funk und Zeitleiste ---------- */

export interface Funkspruch { takt: number; sekunde: number; text: string; art: string; /** Ein Verlust oder eine Gefahr für dich. Das soll auffallen. */ schwer: boolean; /** 0 ist am wichtigsten */ rang: number; /** Wohin ein Klick führt */ wo: Punkt | null }
/** So viele Sekunden blinkt ein Viertel, das der Gegner gerade nimmt */
const KAMPF_MELDUNG = 8;
const VERLUSTE = ['ergeben', 'aufgerieben', 'geflohen', 'flieht', 'schwach'], GENOMMEN = ['genommen', 'zurueckerobert', 'gewinnt'];
const istSchwer = (was: string, unser: boolean, wir: Seite): boolean => VERLUSTE.includes(was) ? unser || was === 'schwach' : GENOMMEN.includes(was) ? !unser : was === (wir ? 'keinZug' : 'entsatz') || was === 'kabel' && !wir;
const RANG = [...Object.keys(LAGEFUNK), ...Object.keys(FUNK)];
/** Funksprüche seit einem Takt, in zeitlicher Folge */
export function funk(k: Schlacht, wir: Seite, abTakt = 0): Funkspruch[] {
  const m = karteVon(k), liste: Funkspruch[] = [];
  for (const e of k.meldungen) if (e.takt >= abTakt && (e.an === 2 || e.an === wir)) {
    const v = e.verband === undefined ? undefined : k.verbaende[e.verband], text = e.was in LAGEFUNK ? LAGEFUNK[e.was as keyof typeof LAGEFUNK][wir] : FUNK[e.was as keyof typeof FUNK][(e.wer ?? v?.seite) === wir ? 0 : 1];
    if (!text) continue;
    const mitte = e.viertel !== undefined && e.viertel >= 0 && !v ? Object.values(m.plan.orte).find(([x, y]) => m.viertel[y * m.breite + x] === e.viertel) : undefined;
    liste.push({ takt: e.takt, sekunde: e.takt * SCHRITT, art: e.was, rang: RANG.indexOf(e.was), schwer: istSchwer(e.was, (e.wer ?? v?.seite) === wir, wir), text: fuelle(text, { ...stadtworte(k), v: v?.name, o: m.plan.viertel[e.viertel ?? -1]?.name ?? m.plan.name }), wo: v && (v.seite === wir || istSichtbar(k, wir, v.nr)) ? [v.x, v.y] : mitte ?? null });
  }
  return liste;
}
export interface Marke { sekunde: number; text: string; art: string; /** Nützt es dir? null, wenn es beide trifft */ gut: boolean | null }
export function zeitleiste(k: Schlacht, wir: Seite): Marke[] {
  const m = karteVon(k), liste: Marke[] = [{ sekunde: 0, text: MARKEN.beginn, art: 'beginn', gut: null }];
  for (const e of k.meldungen) if (e.was in MARKEN) {
    const gut = e.wer !== undefined ? e.wer === wir : e.was === 'entsatz' ? wir === 1 : e.was === 'keinZug' ? wir === 0 : null;
    liste.push({ sekunde: e.takt * SCHRITT, text: fuelle(MARKEN[e.was as keyof typeof MARKEN], { o: m.plan.viertel[e.viertel ?? -1]?.name }), art: e.was, gut });
  }
  if (k.ausgang) liste.push({ sekunde: sekunde(k), text: MARKEN.ende, art: 'ende', gut: k.ausgang.sieger === wir });
  return liste;
}

/* ---------- Befehle ---------- */

export interface Marschvorschau { nr: number; weg: Punkt[]; sekunden: number; /** Deckung am Ziel */ deckung: 0 | 1 | 2 | 3 }
/** `sekunden`: bis der Letzte da ist oder die Geschütze bereit sind. `hinweise`: was daran heikel ist */
/** Wie ein Sturm dort vermutlich ausgeht, gemessen an dem, was man vom Gegner weiß. null, wenn dort niemand bekannt ist */
export type Aussicht = 'gut' | 'eng' | 'schlecht' | null;
export type Vorschau = { ok: true; wege: Marschvorschau[]; sekunden: number; hinweise: string[]; aussicht: Aussicht } | { ok: false; grund: string };
const wieEsSteht = (k: Schlacht, wir: Seite, leute: readonly Verband[], ziel: number): Aussicht => { const n = aussicht(k, wir, leute, ziel); return n === null ? null : n >= GENERAL.gut ? 'gut' : n >= GENERAL.eng ? 'eng' : 'schlecht'; };
/** Was ein Befehl auslösen würde, für den Pfeil vor dem Loslassen */
export function vorschau(k: Schlacht, wir: Seite, b: Truppenbefehl): Vorschau {
  const plan = plane(k, wir, b);
  if (!plan.ok) return plan;
  const wege = plan.wege.map(w => ({ nr: w.v.nr, weg: w.weg.map(f => punkt(k, f)), sekunden: Math.round(wegzeit(k, w.v, w.weg)), deckung: deckung(k, wir, w.ziel) })), hinweise: string[] = [];
  if (b.art === 'unterstuetzen') {
    if (plan.wege.some(w => schweigt(k, w.v, w.ziel) === 'eigene')) hinweise.push(HINWEISE.eigene);
    else if (!plan.wege.some(w => hatBeobachter(k, w.v, w.ziel))) hinweise.push(HINWEISE.blind);
    return { ok: true, wege, sekunden: Math.max(...plan.wege.map(({ v }) => ARTILLERIE.bereit - (v.steht < 0 ? 0 : Math.min(ARTILLERIE.bereit, (k.takt - v.steht) * SCHRITT)))), hinweise, aussicht: null };
  }
  const gefahr = gefahren(k, wir), sperren = new Set(k.barrikaden.filter(x => x.bekannt && wir === 0).flatMap(x => karteVon(k).stellen[x.stelle]));
  if (plan.wege.some(w => w.weg.some(f => sperren.has(f)))) hinweise.push(HINWEISE.barrikade);
  if (plan.wege.some(w => w.weg.filter(f => gefahr[f]).length > KAMPF.nah)) hinweise.push(HINWEISE.feuer);
  const steht = b.art === 'vorruecken' && b.ziel !== undefined ? wieEsSteht(k, wir, plan.wege.map(w => w.v), b.ziel) : null;
  if (steht === 'schlecht' || steht === 'eng') hinweise.unshift(HINWEISE[wir ? steht === 'eng' ? 'engWehr' : 'schlechtWehr' : steht]);
  if (wege.every(w => !w.deckung)) hinweise.push(HINWEISE.offen);
  return { ok: true, wege, sekunden: Math.max(...wege.map(w => w.sekunden)), hinweise, aussicht: steht };
}
/** Darf ein Verband hier aufgestellt werden? null heißt ja, sonst steht hier, warum nicht. */
export const aufstellungsgrund = (k: Schlacht, wir: Seite, nr: number, feld: number): string | null => aufstellungProblem(k, wir, nr, feld);
/** Felder der eigenen Aufstellungszone */
export function zone(k: Schlacht, wir: Seite): Uint8Array {
  const m = karteVon(k), erlaubt = m.plan.seiten[wir].zone, zuFuss = offen(k, false);
  return Uint8Array.from(m.viertel, (v, f) => v >= 0 && erlaubt.includes(m.plan.viertel[v].id) && zuFuss[f] ? 1 : 0);
}
/** Ein Verband im Schusswechsel mit jemandem, der besser gedeckt ist, ohne Übermacht und ohne dass die Artillerie hilft */
function verliert(k: Schlacht, v: Verband): boolean {
  const g = k.verbaende[v.feuert], ort = feldVon(k, g);
  return k.takt - v.getroffen < takte(2) && k.takt - v.seit > takte(10) && k.takt - g.beschossen > takte(10) && deckung(k, g.seite, ort) > Math.max(1, deckung(k, v.seite, feldVon(k, v))) && wieEsSteht(k, v.seite, [v], ort) !== 'gut';
}
const reihum = (namen: readonly string[]): string => namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}` : namen[0];
/** Was der General mit den eigenen Leuten gerade vorhat, in einem Satz. null, wenn er nicht führt */
export function ansage(k: Schlacht, wir: Seite): string | null {
  const kopf = k.generaele[wir], plan = planVon(k, kopf.plan), stadt = karteVon(k).plan;
  if (!kopf.an || k.phase !== 'gefecht') return null;
  const da = kopf.trupps.map((tr, i) => ({ tr, t: plan.trupps[i], namen: tr.verbaende.map(nr => k.verbaende[nr]).filter(kaempft).map(v => v.name) })).filter(x => x.namen.length), anzahl = da.reduce((n, x) => n + x.namen.length, 0), wer = (namen: readonly string[]): string => namen.length > 1 && namen.length === anzahl ? ANSAGEN.alle : reihum(namen);
  if (!da.length) return null;
  const sturm = da.filter(x => x.tr.sturm), hilft = da.find(x => x.tr.hilft !== undefined), uhu = k.verbaende.find(v => v.seite === wir && v.art === 'artillerie' && kaempft(v) && v.befehl === 'unterstuetzen');
  if (da[0].t.halten) return sturm.length ? fuelle(ANSAGEN.kern, { ...stadtworte(k), v: wer(sturm.flatMap(x => x.namen)) }) : hilft ? fuelle(ANSAGEN.hilfe, { v: wer(hilft.namen), b: stadt.viertel[viertelVon(k, ort(k, plan.trupps[hilft.tr.hilft!].etappen[0]))]?.name }) : ANSAGEN.posten;
  const { tr, t, namen } = sturm[0] ?? da[0], steht = tr.verbaende.map(nr => k.verbaende[nr]).filter(kaempft).every(v => !v.weg.length);
  if (tr.sturm && tr.gegen !== undefined) return fuelle(ANSAGEN.sturm, { v: wer(namen), g: k.verbaende[tr.gegen].name });
  return tr.gegen !== undefined && steht && uhu ? fuelle(ANSAGEN.feuer, { u: uhu.name }) : fuelle(ANSAGEN.marsch, { v: wer(namen), b: hin(k, t.etappen[tr.etappe], tr.verbaende) });
}
/** Wohin es geht. Wer schon drüben ist, geht nicht noch einmal über die Brücke. */
const hin = (k: Schlacht, o: string, leute: readonly number[]): string => { const [weg, , von] = karteVon(k).plan.wohin[o]; return von && drueben(k, leute.map(nr => k.verbaende[nr]).filter(kaempft)) ? von : weg; };
export interface Planzeile { text: string; /** Leer, solange nur zu warten ist */ befehle: Truppenbefehl[]; /** Wer als Nächstes wohin geht */ leute: number[]; ziel: number }
/** Was der Plan aus der Besprechung als Nächstes vorsieht. null, solange die Leute laufen oder kämpfen, und für den, der hält */
export function planschritt(k: Schlacht, wir: Seite): Planzeile | null {
  const p = naechsterSchritt(k, wir);
  if (!p) return null;
  const alle = k.verbaende.filter(v => v.seite === wir && v.art !== 'artillerie' && kaempft(v)), namen = p.leute.map(nr => k.verbaende[nr].name), worauf = karteVon(k).plan.wohin[p.ort][1];
  /* In Zehnerschritten: Die Zeile wird vorgelesen, und jede Sekunde ein neuer Satz lenkt nur ab */
  const art = p.art === 'warte' && !p.noch ? 'faehrt' : p.art, v = namen.length === alle.length && namen.length > 1 ? SCHRITTE.alle : reihum(namen);
  return { text: fuelle(SCHRITTE[art], { v, u: p.geschuetz === undefined ? undefined : k.verbaende[p.geschuetz].name, n: Math.ceil(p.noch / 10) * 10, b: art === 'vor' || art === 'rohre' ? hin(k, p.ort, p.leute) : worauf }), befehle: p.befehle, leute: p.leute, ziel: p.ziel };
}
export interface Anlass { nr: number; art: keyof typeof ANLAESSE; text: string }
/** Eigene Verbände, für die gerade etwas zu entscheiden ist, das Dringendste zuerst */
export function anlaesse(k: Schlacht, wir: Seite): Anlass[] {
  if (k.phase !== 'gefecht') return [];
  const liste: Anlass[] = [], halt = wir === 0 ? haltNachPlan(k, wir) : [], feinde = k.gesehen[wir].filter(e => e.art !== 'artillerie'), dazu = (v: Verband, art: Anlass['art'], g?: Verband): void => { liste.push({ nr: v.nr, art, text: fuelle(ANLAESSE[art], { v: v.name, g: g?.name }) }); };
  for (const v of k.verbaende) if (v.seite === wir && kaempft(v)) {
    const ruhig = k.takt - Math.max(v.getroffen, v.beschossen) > takte(8), still = !v.weg.length && v.feuert < 0 && k.takt - v.seit > takte(15);
    if (v.kessel) dazu(v, 'umgangen');
    else if (istMatt(v) && !ruhig && v.befehl !== 'zurueck') dazu(v, 'matt');
    else if (wir === 0 && v.art !== 'artillerie' && v.feuert >= 0 && !v.weg.length && verliert(k, v)) dazu(v, 'offen', k.verbaende[v.feuert]);
    else if (v.art === 'artillerie') { if (v.befehl === 'unterstuetzen' ? schweigt(k, v) === 'eigene' : still && feinde.some(e => weitZu(k, v, feldVon(k, e)) <= ARTILLERIE.weit)) dazu(v, v.befehl === 'unterstuetzen' ? 'eigeneNah' : 'rohre'); }
    else if (istRad(v) && still && k.barrikaden.some(b => b.bekannt && karteVon(k).stellen[b.stelle].some(f => weitZu(k, v, f) < 4))) dazu(v, 'steckt');
    else if (still && ruhig && wir === 0 && !halt.includes(v.nr) && !feinde.some(e => weitZu(k, v, feldVon(k, e)) < 12)) dazu(v, v.staerke < 85 && v.moral < 55 && v.befehl === 'halten' && v.getroffen > 0 ? 'ruht' : 'frei');
  }
  const rang = Object.keys(ANLAESSE);
  return liste.sort((a, b) => rang.indexOf(a.art) - rang.indexOf(b.art) || a.nr - b.nr);
}

/* ---------- Besprechung, Wendepunkt, Auswertung ---------- */

export interface Plananblick { id: string; name: string; schritte: readonly (readonly [string, string])[]; /** Je Trupp ein Pfeil durch die Stadt */ pfeile: { punkte: Punkt[]; verbaende: string[]; haelt: boolean }[] }
export interface Besprechungsansicht { titel: string; text: string; merke: string; general: string; plan: Plananblick; /** Alle Pläne, die der General für diese Seite kennt */ plaene: { id: string; name: string }[] }
/** Die Lagebesprechung. Sie verrät nichts über den Plan des Gegners. */
export function besprechung(k: Schlacht, wir: Seite): Besprechungsansicht {
  const stadt = karteVon(k).plan, kopf = k.generaele[wir], plan = planVon(k, kopf.plan), b = stadt.besprechung[wir], eigene = (art: Truppenart): string | undefined => k.verbaende.find(v => v.seite === wir && v.art === art)?.name, uhu = eigene('artillerie');
  const schritte = (!uhu && plan.ohneRohre || plan.schritte).map(z => z.map(t => fuelle(t, { uhu: uhu ?? OHNE.uhu, panzer: eigene('panzer') ?? OHNE.panzer })) as [string, string]);
  return {
    titel: b.titel, text: fuelle(k.ohneZug && b.ohneZug || b.text, zahlen(k, wir)), merke: b.merke, general: k.general ?? GENERALNAME, plaene: plaeneFuer(k, wir).map(id => ({ id, name: planVon(k, id).name })),
    plan: { id: kopf.plan, name: plan.name, schritte, pfeile: plan.trupps.flatMap((t, i) => {
      const leute = kopf.trupps[i].verbaende.map(nr => k.verbaende[nr]), n = leute.length;
      return !n ? [] : { punkte: [[leute.reduce((x, v) => x + v.x, 0) / n, leute.reduce((y, v) => y + v.y, 0) / n] as Punkt, ...t.etappen.map(o => stadt.orte[o])], verbaende: leute.map(v => v.name), haelt: !!t.halten };
    }) },
  };
}
/** Die Wege des Plans auf den Straßen der Stadt, je Trupp einer, vom vordersten Verband an. Wer hält, hat keinen. */
export function planwege(k: Schlacht, wir: Seite): Punkt[][] {
  const kopf = k.generaele[wir], frei = kostenfeld(k, false, wir, undefined, true);
  return planVon(k, kopf.plan).trupps.flatMap((t, i) => {
    const orte = t.etappen.map(o => ort(k, o)), erster = kopf.trupps[i].verbaende.map(nr => k.verbaende[nr]).sort((a, b) => weitZu(k, a, orte[0]) - weitZu(k, b, orte[0]))[0];
    if (t.halten || !erster) return [];
    const felder = [feldVon(k, erster)];
    for (const o of orte) felder.push(...suche(k, felder.at(-1)!, frei, f => f === o) ?? []);
    return [felder.map(f => punkt(k, f))];
  });
}
/** Wie in dieser Stadt heißt, wovon die Texte reden */
const stadtworte = (k: Schlacht): Record<string, string> => { const { viertel, ziel, amKern, gleis, bruecke } = karteVon(k).plan; return { ziel: viertel.find(v => v.id === ziel)!.name, kern: amKern, sonst: bruecke?.sonst ?? '', zug: gleis.truppe, uhu: k.verbaende.find(v => v.seite === 0 && v.art === 'artillerie')?.name ?? OHNE.uhu }; };
const wort = (n: number): string => ZAHLWORT[n] ?? String(n);
const zahlen = (k: Schlacht, wir: Seite): Record<string, string> => { const n = (s: Seite): string => wort(k.verbaende.filter(v => v.seite === s).length); return { eigene: n(wir), gegner: n(wir ? 0 : 1), barrikaden: wort(karteVon(k).plan.seiten[1].barrikaden), minuten: wort(DAUER / 60), stadt: karteVon(k).plan.name }; };
/** Titel des Gefechts und je Seite eine Zeile für das Menü */
export const menuetexte = (k: Schlacht): { titel: string; satz: string; seiten: { name: string; satz: string }[] } => ({
  titel: fuelle(GEFECHT.titel, zahlen(k, 0)), satz: fuelle(GEFECHT.satz, zahlen(k, 0)), seiten: ([0, 1] as const).map(s => ({ name: s ? 'Verteidigen' : 'Angreifen', satz: fuelle(karteVon(k).plan.besprechung[s].kurz, zahlen(k, s)) })),
});
export interface Frage { art: 'anbieten' | 'annehmen' | 'sprengen'; titel: string; text: string; /** Antwort mit `{ art: 'antwort', ja }`. Die Folge steht vor dem Klick da. */ antworten: { ja: boolean; name: string; folge: string }[] }
/** Die offene Frage am Wendepunkt. Solange sie da ist, steht das Gefecht. Führt der General, antwortet er selbst, und hier steht null. */
export function frage(k: Schlacht, wir: Seite): Frage | null {
  if (gefragt(k) !== wir) return null;
  const art = k.wende!.art === 'sprengung' ? 'sprengen' : wir ? 'annehmen' : 'anbieten', t = FRAGEN[art];
  return { art, titel: t.titel, text: fuelle(t.text, stadtworte(k)), antworten: [t.ja, t.nein].map(([name, folge], i) => ({ ja: i === 0, name, folge: fuelle(folge, { ...stadtworte(k), vorlauf: WENDE.vorlauf }) })) };
}
/** Sekunden bis zur Sprengung, solange die Ladung scharf ist */
export const sprengungIn = (k: Schlacht): number | null => k.bruecke && k.wende?.bis !== undefined && k.phase === 'gefecht' ? Math.max(0, k.wende.bis - k.takt) * SCHRITT : null;

export interface Schlussbericht {
  gewonnen: boolean; titel: string; satz: string; sekunden: number;
  /** Die zwei Gründe, die den Ausschlag gaben, der stärkste zuerst. Leer, wenn jemand aufgab */
  gruende: { titel: string; satz: string }[];
  /** Leute und Verbände, jeweils du und der Gegner */
  ausgefallen: [number, number]; gefangen: [number, number]; gewichen: [number, number]; verbaende: [number, number];
  /** Der Preis für die Stadt. Ernst zeigen, ohne Farbe und ohne Klang */
  preis: { ruinen: number; beschaedigt: number; opfer: number; saetze: [string, string] };
}
export function schlussbericht(k: Schlacht, wir: Seite): Schlussbericht | null {
  const w = werteAus(k);
  if (!w) return null;
  const gewonnen = w.sieger === wir, i = gewonnen ? 0 : 1, dreh = <T>(p: [T, T]): [T, T] => wir ? [p[1], p[0]] : p, sag = (t: string): string => fuelle(t, { ...zahlen(k, wir), ...stadtworte(k) });
  const [titel, satz] = w.durch === 'zeit' && w.sieger === 0 ? KNAPP[i] : ENDEN[w.durch][i];
  return {
    gewonnen, titel: sag(titel), satz: sag(satz), sekunden: Math.round(w.sekunden), gruende: w.gruende.map(g => { const [t, s] = GRUENDE[w.sieger][g.id][i]; return { titel: sag(t), satz: sag(s) }; }),
    ausgefallen: dreh(w.ausgefallen), gefangen: dreh(w.gefangen), gewichen: dreh(w.gewichen), verbaende: dreh(w.verbaende),
    preis: { ruinen: w.ruinen, beschaedigt: w.beschaedigt, opfer: w.opfer, saetze: [w.ruinen + w.beschaedigt ? fuelle(PREIS.haeuser, { ruinen: w.ruinen, beschaedigt: w.beschaedigt }) : PREIS.heil, w.opfer > 1 ? fuelle(PREIS.opfer, { opfer: w.opfer }) : w.opfer ? PREIS.einer : PREIS.keiner] },
  };
}
