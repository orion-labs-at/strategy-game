/**
 * Alles, was Bild und Bedienung über den Krieg auf der Karte wissen. Hier wird nur gelesen, keine Abfrage verändert die Partie.
 * Über den Gegner steht hier nie mehr, als eigene Leute sehen: nur Orte neben eigenen, nur geschätzte Zahlen, nie ein Marsch in seinem Hinterland.
 *
 * Die Oberfläche fragt über `spiel.krieg` (siehe `kriegssicht` ganz unten) und handelt mit `{ art: 'krieg', befehl }`. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import { alsText, ausgangVon, ausText, datum, feldzugVon, folgen, gefallene, monat as jetzt, nachwirkung, spalte, zeile, type Kriegsbefehl, type Kriegsende, type Partie } from './logik';
import type { Gefechtsauftrag, Schlacht } from './logik/schlacht';
import {
  abschnittVon, angebot, angriffskraft, antworten, armee, blick, deckung, druck, durchsetzbar, gefechtsauftrag, gefechtsergebnis, halt, haltetrupp, imGefecht, inOrt, kaempfer, irrtum, istFront, kannStossen, kennt, linien, marschtage, nachschubfaktor, nebenan, netz, ort, planVon, rechne, schaetzung, schlachtort, stosstrupp, streckenwert, truppe, ueberFluss, verbunden, vorgabe, vormarsch, wege, zielpreis, zielwerte, zwischen,
  type Abschnitt, type Feldzug, type Feldzugbefehl, type Frageart, type Richtlinie, type Seite, type Verband, type Waffe,
} from './logik/feldzug';
import { feldAuf, klemme, laenge } from './logik/felder';
import { BODEN, EIGEN, ERSATZ, FRIEDEN, GENERAL, HALTURTEIL, KAMPF, KASSEN, KRIEGSTEMPO, KRIEGSZIELE, MENSCHEN, RICHTLINIENLISTE, SICHT, STADTSCHLACHT, URTEIL, WAFFEN, WAFFENLISTE, WILLE, ZEIT, type Druckgrund, type Willegrund } from './werte/feldzug';
import { beginneKrieg } from './logik/krieg';
import { SCHLACHT } from './werte/schlacht';
import { STAEDTE } from './werte/schlachtstadt';
import { OSTWALD, type Feldzugkarte } from './werte/feldzugkarte';
import { ABSCHIED, ANTWORTTEXTE, AUFTRAG, AUFTRAGSAETZE, BEI_IHM, BILANZ, DANACH, DRUCKGRUENDE, FAKTOREN, FELDZUGSMENUE, FRAGENTEXTE, GEFECHTSWORTE, GEHT_NICHT, GENERALSNAMEN, KAMPFSAETZE, KASSENNAMEN, KRIEGSFUNK, KRIEGSWORTE, LAGESAETZE, LINIE_BLEIBT, nachname, PLANTEXTE, RATFUNK, RATSAETZE, RICHTLINIENTEXTE, SCHEITERT, SEIN_WILLE, TISCH, WAFFENNAMEN, WILLEGRUENDE, WILLEWORTE, ZIELKURZ, ZIELNAMEN } from './werte/feldzugtexte';
import type { Abgabe, Mitreden } from './werte/kabinett';
import { HEIMAT, KRIEGSGELD } from './werte/krieg';
import { STREITBLATT } from './werte/streittexte';
import { fuelle } from './werte/themen';

/* Bild und Bedienung holen auch ihre Worte hier, denn `werte/feldzug…` kennen sie nicht. */
export { ERFUNDEN, FELDZUGSMENUE, FELDZUGSTASTEN, FRAGENTEXTE, FUEHRTEXTE, GEFECHTSWORTE, GENERALSNAMEN, KASSENNAMEN, KRIEGSWORTE, nachname, URTEILSWORTE } from './werte/feldzugtexte';
export { FELDZUGSTAND } from './werte/feldzug';
export type { Abgabe } from './werte/kabinett';
export type { Abschnitt, Feldzugbefehl, Frageart, Kriegsbefehl, Richtlinie, Waffe };

/** Felder der Heimatkarte, Mitte des Felds ist die ganze Zahl */
export type Punkt = readonly [number, number];
export type Wer = 'wir' | 'die';
export type Urteil = 'gelingt' | 'eng' | 'scheitert';
/** Dasselbe für einen eigenen Ort */
export type Halturteil = 'haelt' | 'eng' | 'faellt';

const WER = ['wir', 'die'] as const, monate = (f: Feldzug): number => f.takt / ZEIT.schritte, ortsname = (f: Feldzug, o: number): string => ort(f, o).name;
const rund = (menschen: number, auf = MENSCHEN.runden): number => Math.round(menschen / auf) * auf;
const urteile = (verhaeltnis: number): Urteil => verhaeltnis >= URTEIL.gelingt ? 'gelingt' : verhaeltnis >= URTEIL.eng ? 'eng' : 'scheitert';
/** Was gemeldet wurde und höchstens so viele Monate her ist */
const juengst = (f: Feldzug, was: string, wer: Seite, bis: number): number[] => f.meldungen.filter(m => m.was === was && m.wer === wer && f.takt - m.takt < bis * ZEIT.schritte).map(m => m.ort);

/* ---------- Fürs Bild ---------- */

export interface Ortsansicht {
  nr: number; id: string; name: string; ort: Punkt; wer: Wer; umkaempft: boolean; stadt: boolean; haupt: boolean; lager: boolean;
  /** 0 bis 100, nur wenn gekämpft wird */
  fortschritt: number;
  /** Wer dort angreift */
  greiftAn: Wer | null; sturm: boolean;
  /** Zu welchem Abschnitt der Ort gehört */ abschnitt?: Abschnitt;
  /** Im Frieden ein Ort wie jeder andere: kein Schild, keine Fahne */ leise?: true;
}
/** Eine Gruppe je Ort, Seite und Richtung. Nie ein Schild je Verband. */
export interface Gruppe {
  /** Kleinste Verbandsnummer darin, bleibt beim Marsch gleich. Beim Gegner eine eigene Zahl ab 1000, die nichts verrät */
  nr: number; wer: Wer; ort: number;
  /** Wie viele Verbände. Beim Gegner geschätzt, `genau` sagt, ob aufgeklärt */
  zahl: number; genau: boolean;
  /** Beim Gegner leer, solange er nicht aufgeklärt ist */
  arten: readonly Waffe[];
  /** 0 bis 1, beim Gegner null */
  staerke: number | null; moral: number | null;
  tut: 'steht' | 'greiftAn' | 'marschiert';
  /** Nachbarort, zu dem es geht oder den sie angreift */
  nach: number | null;
  /** 0 bis 1 auf der Strecke dorthin */
  unterwegs: number;
  /** Kein Weg zu einem eigenen Lager */
  kessel: boolean;
  /** Beim Gegner immer leer */
  verbaende: readonly number[];
}
export interface Nachschubweg { von: number; nach: number; wer: Wer; /** 0 bis 1, ab 1 staut es sich. Beim Gegner immer 0,5, denn wie viel dort fährt, weiß niemand */ last: number }
export interface Kriegsbildlage {
  /** Ändert sich nur, wenn sich Besitz, Kämpfe, Wege oder Pfeile ändern, und steigt dabei. Erst dann baut das Bild Linie und Bänder neu */
  stand: number;
  /** Linien zwischen den Seiten, der Gegner liegt in Laufrichtung links. Null bis vier Linien */
  linien: readonly (readonly Punkt[])[];
  /** Nur in diesem Fenster gibt es Krieg: x0, y0, x1, y1 */
  fenster: readonly [number, number, number, number];
  orte: readonly Ortsansicht[]; gruppen: readonly Gruppe[]; wege: readonly Nachschubweg[];
  /** Wo der Nachschub abreißt: je Kessel die eine Strecke, auf der er am kürzesten wieder hineinkäme. `von` liegt im Kessel */
  abgerissen?: readonly { von: number; nach: number; wer: Wer }[];
  /** Pfeile auf dem Land: laufende Angriffe, der offene Vorschlag, der gezeigte Plan */
  pfeile: readonly { wer: Wer; orte: readonly number[]; art: 'angriff' | 'vorschlag' | 'plan' }[];
  /** Gelber Wimpel auf dem Ort, den der General nehmen oder halten soll */
  auftrag: number | null;
  /** 0 Frieden im Streit, 1 Krieg, 2 Waffen schweigen */
  zustand: 0 | 1 | 2;
  mahnmal: Punkt | null;
  /** Im ersten Monat fahren die Soldaten ab, drei Monate nach dem Vertrag kommen die Verwundeten heim. Dann stehen Leute am Gleis. */
  amGleis?: true;
  /** Wenn es vorbei ist, kehrt im Wald der Alltag zurück: Markt, Rauch und Wagen auf diesen Wegen. `offen`: Die Schranke am Waagehaus steht oben */
  alltag?: { offen: boolean; wege: readonly (readonly [number, number])[] };
}
export interface Kriegsauftrag { lage: Kriegsbildlage; /** Ort unter dem Zeiger oder -1 */ schwebt: number; wahl: number; /** Ausgewählte Verbände bei „Ich selbst“ */ verbaende: readonly number[]; ruhig: boolean }

/** Was sich selten ändert, wird je Feldzug gemerkt, nie im Spielstand. Der Schlüssel sagt, wofür es noch gilt. */
interface Gemerkt { besitz: string; linien: Punkt[][]; netz: string; wege: Nachschubweg[]; ab: NonNullable<Kriegsbildlage['abgerissen']>; bild: string; stand: number }
const gemerkt = new WeakMap<object, Gemerkt>(); let stand = 0;
/** Geschätzte Zahl, solange dort niemand nachgesehen hat */
const schaetze = (f: Feldzug, o: number, n: number): number => n && Math.max(1, Math.round(n * irrtum(f, 0, o, kennt(f, 0, o) ? SICHT.genau : SICHT.fehler)));

/** Deine Wege tragen, was wirklich fährt. Seine folgen nur aus dem Besitz: von jedem Ort an der Linie zum nächsten Lager. */
function nachschubwege(f: Feldzug): Nachschubweg[] {
  const { karte: { orte, strecken }, nr } = netz(f), baum = (s: Seite): { d: number[]; her: number[] } => orte.reduce((best, o, i) => {
    if (!o.lager || f.halter[i] !== s) return best;
    const neu = wege(f, s, i, x => streckenwert(f, x).kostet); return { d: best.d.map((d, x) => Math.min(d, neu.d[x])), her: best.her.map((h, x) => neu.d[x] < best.d[x] ? neu.her[x] : h) };
  }, { d: orte.map(() => Infinity), her: orte.map(() => -1) });
  const { d } = baum(0), { her } = baum(1), seine = new Map<number, Nachschubweg>();
  orte.forEach((_, i) => { if (f.halter[i] === 1 && istFront(f, i)) for (let x = i; her[x] >= 0; x = her[x]) seine.set(zwischen(f, her[x], x), { von: her[x], nach: x, wer: 'die', last: 0.5 }); });
  return [...strecken.flatMap((x, i): Nachschubweg[] => { const a = nr[x.von], b = nr[x.nach]; return f.halter[a] || f.halter[b] || f.last[i] < 0.01 ? [] : [{ ...d[a] <= d[b] ? { von: a, nach: b } : { von: b, nach: a }, wer: 'wir', last: Math.min(1, f.last[i]) }]; }), ...seine.values()];
}
/** Von jedem Kessel die Strecke hinaus, die dem versorgten Land am nächsten kommt */
function abgerissen(f: Feldzug): NonNullable<Kriegsbildlage['abgerissen']> {
  const { karte: { orte }, an } = netz(f), fertig: { von: number; nach: number; wer: Wer }[] = [], weit = (a: number, b: number): number => laenge(orte[a].x - orte[b].x, orte[a].y - orte[b].y);
  for (const s of [0, 1] as const) {
    const da = verbunden(f, s), war = new Set<number>(), heim = orte.flatMap((_, i) => da[i] ? [i] : []);
    orte.forEach((_, i) => {
      if (f.halter[i] !== s || da[i] || war.has(i)) return;
      const kessel = [i]; war.add(i); for (const a of kessel) for (const { ort: b } of an[a]) if (f.halter[b] === s && !war.has(b)) { war.add(b); kessel.push(b); }
      const raus = kessel.flatMap(a => an[a].filter(x => f.halter[x.ort] !== s).map(x => ({ von: a, nach: x.ort, d: weit(a, x.ort) + Math.min(99, ...heim.map(h => weit(h, x.ort))) }))).sort((a, b) => a.d - b.d || a.nach - b.nach)[0];
      if (raus) fertig.push({ von: raus.von, nach: raus.nach, wer: WER[s] });
    });
  }
  return fertig;
}
function gruppen(f: Feldzug): Gruppe[] {
  const da = [verbunden(f, 0), verbunden(f, 1)], je = new Map<string, Verband[]>(), fertig: Gruppe[] = [], schnitt = (l: readonly Verband[], was: 'staerke' | 'moral'): number => l.reduce((n, v) => n + v[was], 0) / l.length / 100;
  for (const v of truppe(f, 0)) { const k = `${v.ort} ${v.weg[0] ?? ''} ${v.greift}`, l = je.get(k); if (l) l.push(v); else je.set(k, [v]); }
  for (const l of je.values()) {
    const v = l[0], geht = v.weg.length > 0, greift = !geht && v.greift >= 0;
    fertig.push({ nr: v.nr, wer: 'wir', ort: v.ort, zahl: l.length, genau: true, arten: WAFFENLISTE.filter(a => l.some(x => x.art === a)), staerke: schnitt(l, 'staerke'), moral: schnitt(l, 'moral'), tut: geht ? 'marschiert' : greift ? 'greiftAn' : 'steht', nach: geht ? v.weg[0] : greift ? v.greift : null, unterwegs: v.unterwegs, kessel: !geht && !da[0][v.ort], verbaende: l.map(x => x.nr) });
  }
  f.halter.forEach((_, o) => {
    const b = blick(f, 0, o); if (!b?.zahl) return;
    const l = inOrt(f, o, 1);
    for (const ziel of new Set(l.map(v => v.greift))) {
      const teil = l.filter(v => v.greift === ziel);
      fertig.push({ nr: 1000 + 100 * o + ziel + 1, wer: 'die', ort: o, zahl: schaetze(f, o, teil.length), genau: b.genau, arten: b.genau ? WAFFENLISTE.filter(a => teil.some(x => x.art === a)) : [], staerke: null, moral: null, tut: ziel < 0 ? 'steht' : 'greiftAn', nach: ziel < 0 ? null : ziel, unterwegs: 0, kessel: !da[1][o], verbaende: [] });
    }
  });
  return fertig;
}
/** Die Stöße eines eigenen Plans, aneinandergehängt, wo einer weiterführt. So wird aus dem Keil ein langer Pfeil und aus der Zange zwei. */
function planpfeile(f: Feldzug, id: string): number[][] {
  const { karte, nr } = netz(f), l: number[][] = [];
  for (const { ziel, aus } of karte.plaene.find(p => p.id === id && p.seite === 0)?.stoesse ?? []) {
    const z = nr[ziel], von = aus.map(x => nr[x]), weiter = l.filter(x => von.includes(x.at(-1)!)), ab = von.find(o => f.halter[o] === 0);
    if (weiter.length) for (const x of weiter) x.push(z); else if (ab !== undefined) l.push([ab, z]);
  }
  return l;
}
function pfeile(f: Feldzug, plan?: string | null): Kriegsbildlage['pfeile'] {
  const da = new Map<string, Kriegsbildlage['pfeile'][number]>(), v = f.vorschlag;
  for (const x of f.verbaende) if (!x.aus && x.greift >= 0) da.set(`${x.ort} ${x.greift}`, { wer: WER[x.seite], orte: [x.ort, x.greift], art: 'angriff' });
  const aus = v ? nebenan(f, v.ort, 0) : [], voll = aus.filter(o => inOrt(f, o, 0).length);
  return [...da.values(), ...(voll.length ? voll : aus.slice(0, 1)).map(o => ({ wer: 'wir', orte: [o, v!.ort], art: 'vorschlag' } as const)), ...plan ? planpfeile(f, plan).map(orte => ({ wer: 'wir', orte, art: 'plan' } as const)) : []];
}
/** Im Streit fahren seine Laster von Dreiwasser nach Rauhenfels: gespannt ab und zu einer, ab der Mobilmachung ein Zug nach dem anderen. */
const STREITWEG = ['dreiwasser', 'fuchsgrund', 'burg'], STREITORTE = ['schwandorf', 'regensburg', 'straubing', 'landau'], AN_DER_LINIE = { ruhe: 0, spannung: 0.1, mobil: 0.9, ultimatum: 0.9 };
function streitwege(k: NonNullable<Partie['krieg']>): Nachschubweg[] {
  const last = k.vorlauf ? AN_DER_LINIE[k.vorlauf.stufe] : 0, nr = (id: string): number => OSTWALD.orte.findIndex(o => o.id === id);
  return last ? STREITWEG.slice(1).map((id, i) => ({ von: nr(STREITWEG[i]), nach: nr(id), wer: 'die', last })) : [];
}
/** Der Weg der Händler, hin und zurück. Ohne Vertrag und nach einer Niederlage bleibt die Schranke unten. */
const HANDELSWEG = ['regensburg', 'zollhaus', 'fuchsgrund', 'dreiwasser'].map(id => OSTWALD.orte.findIndex(o => o.id === id)), HANDELSWEGE = HANDELSWEG.slice(1).flatMap((o, i) => [[HANDELSWEG[i], o], [o, HANDELSWEG[i]]] as const);
function alltag(p: Partie): Kriegsbildlage['alltag'] {
  const k = p.krieg, e = k?.ende; if (!e || k.vorlauf || jetzt(p) < e.monat + (e.friede ? HEIMAT.verwundete : 1)) return undefined;
  return { offen: !['waffenstillstand', 'niederlage'].includes(ausgangVon(e)), wege: HANDELSWEGE };
}
/** `monat`: für den Rückblick, wie es am Ende dieses Monats stand. Geht nur, solange der Feldzug noch in der Partie liegt */
export function kriegsbild(p: Partie, zeigtPlan?: string | null, monat?: number): Kriegsbildlage | null {
  const k = p.krieg, f = k?.feldzug, laeuft = f && !f.frieden ? f : null; if (!k || !f && !k.vorlauf && !k.ende) return null;
  const { orte, fenster, mahnmal }: Feldzugkarte = f ? netz(f).karte : OSTWALD, halter = f?.buch.verlauf[monat ?? -1] ?? f?.halter ?? orte.map(o => k.ende?.ohne === 'uebergabe' ? 0 : o.heimat);
  const besitz = halter.join(''), takte = laeuft ? `${besitz} ${Math.floor(laeuft.takt / ZEIT.denkt)}` : k.vorlauf?.stufe ?? '', nah = !!k.vorlauf && k.vorlauf.stufe !== 'ruhe', pf = laeuft ? pfeile(laeuft, zeigtPlan) : [];
  let m = gemerkt.get(k); if (!m) gemerkt.set(k, m = { besitz: '', linien: [], netz: '', wege: [], ab: [], bild: '', stand: 0 });
  if (m.besitz !== besitz) { m.besitz = besitz; m.linien = linien(orte.map((o, i) => ({ x: o.x, y: o.y, wir: halter[i] === 0 })), fenster, (x, y) => p.bezirk[feldAuf(Math.round(x), Math.round(y))] >= 0); }
  if (m.netz !== takte) { m.netz = takte; m.wege = laeuft ? nachschubwege(laeuft) : streitwege(k); m.ab = laeuft ? abgerissen(laeuft) : []; }
  const wieder = laeuft ? undefined : alltag(p), bild = `${besitz}|${wieder?.offen}|${laeuft?.kaempfe.map(x => `${x.ort} ${x.sturm ?? ''}`)}|${m.wege.map(w => `${w.von} ${w.nach} ${w.last >= 1}`)}|${pf.map(x => `${x.art} ${x.orte}`)}`;
  if (m.bild !== bild) { m.bild = bild; m.stand = ++stand; }
  return {
    stand: m.stand, linien: m.linien, fenster, wege: m.wege, abgerissen: m.ab, pfeile: pf, gruppen: laeuft ? gruppen(laeuft) : [], auftrag: laeuft && laeuft.auftrag >= 0 ? laeuft.auftrag : null, zustand: laeuft ? 1 : f || k.ende ? 2 : 0, mahnmal: !laeuft && (k.stein || f?.frieden) ? mahnmal : null, ...(laeuft ? laeuft.takt < ZEIT.schritte : k.ende?.heimkehrer[0]?.monat === jetzt(p)) && { amGleis: true as const }, ...wieder && { alltag: wieder },
    orte: orte.map((o, nr) => { const x = laeuft?.kaempfe.find(y => y.ort === nr); return { nr, id: o.id, name: o.name, ort: [o.x, o.y], wer: WER[halter[nr]], umkaempft: !!x, stadt: o.boden === 'stadt', haupt: !!o.haupt, lager: !!o.lager, fortschritt: x ? Math.round(x.fortschritt) : 0, greiftAn: x ? WER[x.von] : null, sturm: !!x?.sturm, abschnitt: o.abschnitt, ...!laeuft && k.ende?.gelesen !== false && !o.heimat && !(nah && STREITORTE.includes(o.id)) && { leise: true as const } }; }),
  };
}
/** Ort in Reichweite von 0,9 Feldern um dieses Feld oder -1 */
export function ortBei(p: Partie, feld: number): number {
  const f = p.krieg?.feldzug, weit = (o: { x: number; y: number }): number => laenge(o.x - spalte(feld), o.y - zeile(feld));
  return p.krieg && feld >= 0 ? (f ? netz(f).karte : OSTWALD).orte.findIndex(o => weit(o) <= 0.9) : -1;
}

/* ---------- Für die Bedienung ---------- */

/** Wie es in einem umkämpften Ort steht, in einem Satz */
export interface Kampfstand { wie: 'voran' | 'steht' | 'kippt'; satz: string }
function kampfstand(f: Feldzug, o: number): Kampfstand | null {
  const k = f.kaempfe.find(x => x.ort === o); if (!k) return null;
  const wartet = (f.takt - k.hochAb) / ZEIT.schritte, rest = 100 - k.fortschritt, sag = (wie: Kampfstand['wie'], monate = 0): Kampfstand => ({ wie, satz: fuelle(KAMPFSAETZE[WER[k.von]][wie], { n: dauerwort(monate * ZEIT.tage) }) });
  if (k.von) {
    /* Von ihm sieht man nur, wie weit er gekommen ist. */
    const jeMonat = k.fortschritt / Math.max(0.1, (f.takt - k.seit) / ZEIT.schritte);
    return wartet > KAMPF.geduld / 2 ? sag('kippt') : jeMonat < KAMPF.schritt / KAMPF.geduld || wartet > KAMPF.geduld / 4 ? sag('steht') : sag('voran', rest / jeMonat);
  }
  const an = f.verbaende.filter(v => !v.aus && v.greift === o), r = rechne(f, 0, o, an)!, jeMonat = 100 * Math.min(KAMPF.hoechstens, vormarsch(f, o, r.kraft / r.abwehr, EIGEN[f.generaele[0].eigen].tempo));
  return jeMonat >= KAMPF.schritt / KAMPF.geduld ? sag('voran', rest / jeMonat) : jeMonat < 0 || wartet > KAMPF.geduld / 2 ? sag('kippt', Math.max(0, KAMPF.geduld - wartet)) : sag('steht');
}
/** Was aus „Halte {Ort}“ würde. Null, wo der Ort nicht dir gehört oder niemand davorsteht */
export interface Haltevorschau { ort: number; name: string; urteil: Halturteil; /** Verbände, die dann dort stehen, und wie viele davon erst kommen */ leute: number; kommen: number; kampf: Kampfstand | null }
export function haltevorschau(p: Partie, o: number): Haltevorschau | null {
  const f = feldzugVon(p); if (!f || f.halter[o] !== 0 || !istFront(f, o)) return null;
  const l = haltetrupp(f, 0, o, vorgabe(f)), h = halt(f, 0, o, l), k = f.kaempfe.find(x => x.ort === o)?.fortschritt ?? 0, sicher = h.abwehr >= HALTURTEIL.sicher * h.angriff;
  return { ort: o, name: ortsname(f, o), urteil: k < HALTURTEIL.eng || sicher ? 'haelt' : k < HALTURTEIL.faellt ? 'eng' : 'faellt', leute: l.length, kommen: l.length - inOrt(f, o, 0).length, kampf: kampfstand(f, o) };
}

export interface Faktor { text: string; /** „1,3-fach“ */ mal: string; hilft: Wer }
export interface Angriffsvorschau {
  ort: number; name: string; urteil: Urteil;
  /** Eigene Kraft und seine Schätzung */
  wir: number; die: readonly [number, number];
  /** Höchstens drei, der stärkste zuerst */
  faktoren: readonly Faktor[];
  /** Tage, bis genug Leute da sind, und Monate, bis der Ort wohl fällt, null wenn nie */
  sammeln: number; dauer: number | null;
  /** Genau ein Rat oder leer. `dazu`: Diese Leute machen ihn wahr, nur bei „Ich selbst“ */
  rat: string; dazu?: { ort: string; verbaende: readonly number[] };
  /** Nur wenn dort schon gekämpft wird */
  kampf: Kampfstand | null;
  /** Warum es gar nicht geht, sonst null */
  geht: string | null;
  /** Was Späher dort kosten und ob sie schon da waren. Fehlt, wo es nichts zu sehen gibt */
  spaeher?: { geld: number; reicht: boolean; genau: boolean };
  /** Nur da, solange du um diesen Ort selbst kämpfen kannst */
  selbst?: Gelegenheit;
  /** Davor: Hier kannst du einmal selbst kämpfen, sobald dein Angriff steht */
  einmal?: string;
}
/** Ein eigener Verband im Gefecht, Stärke wie auf der Karte */
export interface Mitkaempfer { nr: number; name: string; art: Waffe; staerke: number }
/** Einmal je Krieg kannst du um eine Stadt selbst kämpfen. Solange das geht, steht es hier, auch ohne Frage und bei „Wenig“ */
export interface Gelegenheit {
  ort: number; name: string;
  /** Der Knopf, was er heißt und wer dabei wäre. Seine Zahl ist geschätzt */
  knopf: string; folge: string; satz: string; wir: number; die: number; /** Mit den Wachen sind sie so viele wie ihr */ schwer: boolean;
  /** Stärke, mit der sie ins Gefecht gehen. Wem Nachschub fehlt, der bringt weniger mit als auf der Karte */ leute: readonly (Mitkaempfer & { matt: boolean })[]; /** So viele Minuten dauert es höchstens, als Wort */ minuten: string; /** Worum es geht, in einem Satz */ worum: string; /** Wer sonst führt */ general: string;
  /** Erst senden, wenn es wirklich losgeht, also nach Besprechung und Aufstellung. Danach gibt es kein zweites Mal */
  befehl: Feldzugbefehl;
}
const mitkaempfer = (v: Verband): Mitkaempfer => ({ nr: v.nr, name: v.name, art: v.art, staerke: v.aus ? 0 : Math.round(v.staerke) });
export function gelegenheit(p: Partie): Gelegenheit | null {
  const f = feldzugVon(p), o = f ? schlachtort(f) : -1; if (!f || o < 0) return null;
  const G = GEFECHTSWORTE, truppen = gefechtsauftrag(f, o).truppen![0]!, leute = kaempfer(f, o)[0].map((v, i) => ({ ...mitkaempfer(v), staerke: truppen[i].staerke!, matt: truppen[i].staerke! < Math.round(v.staerke) })), wir = leute.length, /* Mehr als so viele passen auch bei ihm nicht in die Stadt. */ die = Math.min(STADTSCHLACHT.wehr, schaetze(f, o, inOrt(f, o, 1).length)), schwer = wir <= die + 1, { kurz } = STAEDTE[ort(f, o).id].besprechung[0];
  return { ort: o, name: ortsname(f, o), knopf: G.knopf, folge: G.einmal, satz: `${fuelle(G.mit[die > 1 ? 1 : 0], { a: zahlwort(wir).toLowerCase(), b: zahlwort(die).toLowerCase() })}${schwer ? ` ${G.schwer}` : ''}`, wir, die, schwer, leute, minuten: zahlwort(SCHLACHT.dauer / 60).toLowerCase(), worum: kurz, general: nachname(f.generaele[0].id), befehl: { art: 'selbst', ort: o } };
}
/** Die Stadt, um die du in diesem Krieg noch selbst kämpfen kannst, sobald dein Angriff dort steht, sonst -1 */
const nochOffen = (f: Feldzug): number => f.gefecht ? -1 : f.halter.findIndex((s, o) => s === 1 && !!ort(f, o).schlacht && (f.kaempfe.find(k => k.ort === o)?.fortschritt ?? 0) < STADTSCHLACHT.von);
/** Wie es im Feldzug steht, bevor das Ergebnis kommt. Nur solange ein Gefecht läuft */
export interface Gefechtsmoment { ort: number; fortschritt: number; wille: number; gefallen: number; leute: readonly Mitkaempfer[] }
export function gefechtsmoment(p: Partie): Gefechtsmoment | null {
  const f = feldzugVon(p); if (!f || !imGefecht(f)) return null;
  const o = f.gefecht!.ort; return { ort: o, fortschritt: Math.round(f.kaempfe.find(k => k.ort === o)?.fortschritt ?? 0), wille: f.wille[0], gefallen: gefallene(f.buch.verlust[0]), leute: kaempfer(f, o)[0].map(mitkaempfer) };
}
/** Was das Gefecht im Feldzug geändert hat, auf einen Blick */
export interface Gefechtsfolge { ort: number; name: string; gewonnen: boolean; /** Mittendrin gegangen */ abgebrochen: boolean; von: number; bis: number; /** In Punkten, 0 oder weniger */ wille: number; /** In Menschen, auf Zehner gerundet */ gefallen: number; leute: readonly (Mitkaempfer & { vorher: number })[]; general: string }
export function gefechtsfolge(p: Partie, m: Gefechtsmoment, abgebrochen = false): Gefechtsfolge | null {
  const f = feldzugVon(p), g = f?.gefecht; if (!f || g?.sieger === undefined) return null;
  const bis = Math.round(f.kaempfe.find(k => k.ort === m.ort)?.fortschritt ?? 0), gewonnen = g.sieger === 0;
  return { ort: m.ort, name: ortsname(f, m.ort), gewonnen, abgebrochen, von: m.fortschritt, bis, wille: Math.round((f.wille[0] - m.wille) * 10) / 10, gefallen: rund(gefallene(f.buch.verlust[0]) - m.gefallen, 10), leute: m.leute.map(v => ({ ...mitkaempfer(f.verbaende[v.nr]), vorher: v.staerke })), general: nachname(f.generaele[0].id) };
}
/** Jemand hat mitten im Gefecht die Seite geschlossen. Mit diesem Befehl ist es zu Ende, mit dem letzten gemeldeten Stand. Sonst täte es der nächste Schritt der Uhr. */
export function liegengeblieben(p: Partie): Feldzugbefehl | null { const f = feldzugVon(p); return f && imGefecht(f) ? { art: 'schlacht', ort: f.gefecht!.ort, sieger: 1, verlust: [...f.gefecht!.verlust] } : null; }
/** Womit `neueSchlacht` aus `schlachtsicht` dieses Gefecht aufbaut. Du greifst an. Gleiche Lage, gleiches Gefecht */
export const gefechtFuer = (p: Partie): Gefechtsauftrag | null => { const f = feldzugVon(p), o = f ? schlachtort(f) : -1; return f && o >= 0 ? gefechtsauftrag(f, o, 0) : null; };
/** Das Ergebnis, sobald es zu Ende ist. Gehst du vorher, ist es verloren mit dem, was bis dahin fehlt */
export const gefechtZuEnde = (k: Schlacht, o: number): Feldzugbefehl => ({ art: 'schlacht', ort: o, ...gefechtsergebnis(k) });
/** Der Stand zwischendurch. Er zählt, wenn jemand die Seite schließt */
export const gefechtStand = (k: Schlacht): Feldzugbefehl => ({ art: 'gefechtsstand', verlust: gefechtsergebnis(k).verlust });
/** Ohne `mit`: was der General dafür zusammenzieht. Mit `mit`: genau diese Verbände */
export function vorschau(p: Partie, o: number, mit?: readonly number[]): Angriffsvorschau {
  const f = feldzugVon(p), nichts = (geht: string): Angriffsvorschau => ({ ort: o, name: f && f.halter[o] !== undefined ? ortsname(f, o) : '', urteil: 'scheitert', wir: 0, die: [0, 0], faktoren: [], sammeln: 0, dauer: null, rat: '', kampf: null, geht });
  if (!f || f.halter[o] === undefined) return nichts('Hier ist kein Krieg.');
  if (f.halter[o] === 0) return nichts(GEHT_NICHT.eigen);
  const aus = nebenan(f, o, 0); if (!aus.length) return nichts(GEHT_NICHT.weit);
  if (f.wille[0] <= WILLE.ende) return nichts(GEHT_NICHT.matt);
  const neu = mit?.map(i => f.verbaende[i]).filter(v => v && !v.aus && v.seite === 0 && !v.weg.length && zwischen(f, v.ort, o) >= 0); if (neu && !neu.length) return nichts(GEHT_NICHT.weit);
  /* Wer dort schon angreift, zählt mit. */
  const von = neu ? [...neu, ...truppe(f, 0).filter(v => v.greift === o && !neu.includes(v))] : stosstrupp(f, 0, o, vorgabe(f));
  const r = rechne(f, 0, o, von)!, gut = r.kraft / r.abwehr, ruf = gelegenheit(p), irrt = r.blick.genau ? SICHT.genau : SICHT.fehler, v = vormarsch(f, o, gut, EIGEN[f.generaele[0].eigen].tempo), rat = rate(f, o, von, aus, r, !!mit);
  return {
    ort: o, name: ortsname(f, o), urteil: urteile(gut), wir: Math.round(r.kraft), die: [Math.round(r.abwehr / (1 + irrt)), Math.round(r.abwehr / (1 - irrt))], faktoren: von.length ? faktoren(f, o, von, r) : [],
    sammeln: Math.ceil(Math.max(0, ...von.map(x => marschtage(f, f.verbaende[x.nr], x.ort)))), dauer: v > KAMPF.schritt / 100 / KAMPF.geduld ? Math.round(10 / Math.min(v, KAMPF.hoechstens)) / 10 : null, ...rat, kampf: kampfstand(f, o), geht: null,
    spaeher: { geld: SICHT.geld, reicht: f.mittel[0].geld >= SICHT.geld, genau: kennt(f, 0, o) }, ...ruf?.ort === o ? { selbst: ruf } : nochOffen(f) === o && { einmal: GEFECHTSWORTE.vorab[1] },
  };
}
/** Woraus das Verhältnis besteht. Alle zusammen malgenommen ergeben es, der Rest heißt „Mehr Leute“ oder „Weniger Leute“. */
function faktoren(f: Feldzug, o: number, von: readonly Verband[], r: NonNullable<ReturnType<typeof rechne>>): Faktor[] {
  const { boden } = ort(f, o), graben = r.blick.graben, summe = (g: (v: Verband) => number): number => von.reduce((n, v) => n + angriffskraft(f, v, o) / g(v), 0) / von.reduce((n, v) => n + angriffskraft(f, v, o), 0);
  /* Wachen graben sich nicht ein. Steht sonst niemand dort, zählt keine Deckung. */
  const leer = !r.blick.abwehr, deckt = leer ? 1 : deckung(f, o, graben, false), ohneRohre = !leer && von.some(v => v.art === 'artillerie') ? deckt / deckung(f, o, graben, true) : 1, truppen = r.blick.abwehr * deckt / ohneRohre * (r.orte > 1 ? KAMPF.zange : 1);
  const l: [keyof typeof FAKTOREN, number][] = [
    ['zange', r.orte > 1 ? 1 / KAMPF.zange : 1], ['artillerie', ohneRohre], ['fluss', 1 / summe(v => ueberFluss(f, v.ort, o) ? KAMPF.fluss : 1)], ['panzer', 1 / summe(v => v.art === 'panzer' ? BODEN[boden].panzer : 1)],
    ['mangel', 1 / summe(v => nachschubfaktor(v.mangel))], [boden === 'flach' || graben > BODEN[boden].wert ? 'graben' : boden, 1 / deckt], ['wachen', leer ? 1 : truppen / r.abwehr],
  ];
  const rest = r.kraft / r.abwehr / l.reduce((n, x) => n * x[1], 1); l.push([leer && rest >= 1 ? 'nurWachen' : rest >= 1 ? 'zahl' : 'wenig', rest]);
  const mal = (x: number): number => Math.max(x, 1 / x);
  return l.filter(x => mal(x[1]) >= 1.05).sort((a, b) => mal(b[1]) - mal(a[1])).slice(0, 3).map(([was, x]) => ({ text: FAKTOREN[was], mal: `${mal(x).toFixed(1).replace('.', ',')}-fach`, hilft: x > 1 ? 'wir' : 'die' }));
}
/** Genau ein Rat, der wichtigste zuerst, und nur, wenn er am Urteil etwas ändert */
function rate(f: Feldzug, o: number, von: readonly Verband[], aus: readonly number[], r: NonNullable<ReturnType<typeof rechne>>, selbst: boolean): Pick<Angriffsvorschau, 'rat' | 'dazu'> {
  const gut = r.kraft / r.abwehr, jetzt = urteile(gut), da = verbunden(f, 0), besser = (l: readonly Verband[]): boolean => { const x = rechne(f, 0, o, l)!, y = x.kraft / x.abwehr; return y > gut && urteile(y) !== jetzt; };
  if (!von.length) return { rat: GEHT_NICHT.niemand };
  if (von.some(v => !da[v.ort])) return { rat: RATSAETZE.kessel };
  if (jetzt === 'gelingt') return { rat: '' };
  if (besser(von.map(v => ({ ...v, mangel: 0 })))) return { rat: RATSAETZE.mangel };
  if (selbst) for (const i of aus) { const dort = inOrt(f, i, 0).filter(v => kannStossen(v) && v.greift < 0 && !von.includes(v)); if (dort.length && besser([...von, ...dort])) return { rat: fuelle(RATSAETZE.dazu, { o: ortsname(f, i) }), dazu: { ort: ortsname(f, i), verbaende: dort.map(v => v.nr) } }; }
  if (!kennt(f, 0, o) && f.mittel[0].geld >= SICHT.geld && urteile(gut * (1 - SICHT.fehler)) !== urteile(gut * (1 + SICHT.fehler))) return { rat: RATSAETZE.spaeher };
  const zuletzt = f.meldungen.findLast(m => m.ort === o && m.was === 'abgewehrt' && m.wer === 1 && f.takt - m.takt < ZEIT.schritte)?.warum;
  return { rat: zuletzt ? SCHEITERT[zuletzt] : jetzt === 'scheitert' ? RATSAETZE.halt : '' };
}

export interface Generalsicht { id: string; name: string; satz: string; plan: string; /** Orte, die sein Plan als Nächstes angreifen kann */ naechste: readonly number[]; miene: 'ruhig' | 'froh' | 'schlecht' }
export interface Abschnittsicht {
  nr: Abschnitt; name: string; stufe: Abgabe;
  /** Ein Wort */
  lage: 'hält' | 'greift an' | 'Kampf' | 'weicht' | 'eingekesselt' | 'ruhig';
  /** Verbände. Seine sind geschätzt */
  wir: number; die: number; satz: string;
  vorschlag: { ort: number; name: string; urteil: Urteil; nochTage: number } | null;
}
export interface Willensicht { wert: number; richtung: -1 | 0 | 1; wort: string; /** Beim Gegner leer */ gruende: readonly { text: string; wert: number }[] }
export interface Kriegsleiste {
  monat: number; ziele: readonly { id: string; name: string; offen: boolean; kurz?: string }[];
  /** Seiner ist auf Fünfer geschätzt */
  wir: Willensicht; die: Willensicht;
  /** In vollen Verbänden */
  staerke: number; seine: readonly [number, number];
  /** Menschen, auf Hundert gerundet */
  gefallen: number; seineGefallen: number; zivil: number;
  /** Was der Haushalt im Monat zahlt, den Rest und die Waffen stellen die Westmächte. `leute` in Menschen */
  kasse: 0 | 1 | 2; kosten: { geld: number; leute: number };
  auftrag: { ort: number; name: string; satz: string; /** Ein eigener Ort, den er halten soll */ halten?: true } | null;
  general: Generalsicht; abschnitte: readonly [Abschnittsicht, Abschnittsicht, Abschnittsicht]; richtlinien: readonly { id: Richtlinie; name: string; an: boolean }[];
  /** Darf jetzt am Tisch etwas unterschrieben werden? Dann leuchtet der Knopf */
  tischRuft: boolean;
}
/** null, solange kein Schuss fällt */
export function kriegsleiste(p: Partie): Kriegsleiste | null {
  const f = feldzugVon(p); if (!f) return null;
  const { verlust, zivil, rueckwille } = f.buch, stufe = p.krieg!.kasse, kasse = KASSEN[stufe], dort = schaetzung(f, 0) / 100, geht = reicht(f, 0), teile = ([0, 1, 2] as const).map(nr => abschnitt(f, nr)) as unknown as Kriegsleiste['abschnitte'];
  const richtung = (s: Seite): -1 | 0 | 1 => { const n = f.vormonat ? f.wille[s] - f.vormonat[s] : 0; return n > 0.5 ? 1 : n < -0.5 ? -1 : 0; }, wort = (l: typeof WILLEWORTE, wert: number): string => l.find(([ab]) => wert > ab)![1];
  return {
    monat: Math.floor(monate(f)) + 1, ziele: f.ziele[0].map(id => ({ id, name: ZIELNAMEN[id], kurz: ZIELKURZ[id], offen: !geht.includes(id) })),
    wir: { wert: Math.round(f.wille[0]), richtung: richtung(0), wort: wort(WILLEWORTE, f.wille[0]), gruende: gruende(rueckwille[0], WILLEGRUENDE as Record<Willegrund, string>) }, die: { wert: seinWille(f), richtung: richtung(1), wort: wort(SEIN_WILLE, seinWille(f)), gruende: [] },
    staerke: Math.round(armee(f, 0) / 10) / 10, seine: [Math.round(dort / (1 + SICHT.gesamt)), Math.round(dort / (1 - SICHT.gesamt))], gefallen: rund(gefallene(verlust[0])), seineGefallen: rund(gefallene(verlust[1]), MENSCHEN.seine), zivil: rund(zivil * 1000),
    kasse: stufe, kosten: { geld: KRIEGSGELD.stufen[stufe], leute: kasse.rekruten * MENSCHEN.verband },
    auftrag: f.auftrag < 0 ? null : { ort: f.auftrag, name: ortsname(f, f.auftrag), satz: auftragssatz(p, f), ...f.halten && { halten: f.halten } }, general: general(f, teile), abschnitte: teile, richtlinien: RICHTLINIENLISTE.map(id => ({ id, name: RICHTLINIENTEXTE[id], an: f.richtlinien.includes(id) })), tischRuft: !!angebot(f, 0),
  };
}
/** Leiste und Tisch zählen gleich: was im Vertrag stünde, sonst, wofür es reicht. */
const reicht = (f: Feldzug, s: Seite, a = angebot(f, 0)): string[] => !a ? durchsetzbar(f, s) : (a.was === 'niederlage') === (s === 1) ? a.ziele : [];
/** Mehr als eine runde Zahl weiß man von seinem Kriegswillen nicht. */
const seinWille = (f: Feldzug): number => Math.round(f.wille[1] / SICHT.wille) * SICHT.wille;
/** Gründe in ganzen Punkten, der größte zuerst */
const gruende = <K extends string>(l: Readonly<Partial<Record<K, number>>>, texte: Readonly<Record<K, string>>): { text: string; wert: number }[] => (Object.entries(l) as [K, number][]).map(([k, n]) => ({ text: texte[k], wert: Math.round(n) })).filter(x => x.wert).sort((a, b) => Math.abs(b.wert) - Math.abs(a.wert));
/** Was er zu seinem Auftrag sagt: der Kampf, sonst woran es noch liegt */
function auftragssatz(p: Partie, f: Feldzug): string {
  const o = f.auftrag, name = ortsname(f, o), kampf = kampfstand(f, o), viele = ([einer, mehr]: readonly string[], a: number, n = 0): string => fuelle(a === 1 ? einer : mehr, { o: name, a: zahlwort(a), n: dauerwort(n) });
  if (kampf) return kampf.satz;
  if (f.halter[o] === 0 && !f.halten) return fuelle(AUFTRAG.fertig, { o: name });
  if (f.halten) { const k = truppe(f, 0).filter(v => v.weg.at(-1) === o).length; return k ? viele(AUFTRAG.kommen, k) : fuelle(AUFTRAG.halte, { o: name }); }
  const v = vorschau(p, o), leute = (f.trupp ?? []).map(i => f.verbaende[i]).filter(x => !x.aus), fern = leute.filter(x => x.weg.length), b = GENERAL.bereit;
  if (v.dauer === null || v.urteil === 'scheitert') return AUFTRAG.zuSchwach;
  if (fern.length) return viele(AUFTRAG.unterwegs, fern.length, Math.max(...fern.map(x => marschtage(f, x, x.weg.at(-1)!))));
  if (leute.length && leute.filter(x => x.moral >= b.moral && x.staerke >= b.staerke).length < b.verbaende) return AUFTRAG.muede;
  if (leute.reduce((n, x) => n + x.mangel, 0) > leute.length * EIGEN[f.generaele[0].eigen].mangel) return AUFTRAG.mangel;
  return v.urteil === 'eng' ? AUFTRAG.eng : fuelle(AUFTRAGSAETZE[f.generaele[0].id as keyof typeof AUFTRAGSAETZE], { o: name, n: dauerwort(Math.max(14, v.sammeln + v.dauer * ZEIT.tage)) });
}
const zahlwort = (n: number): string => ['Kein', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn'][n] ?? String(n);
function abschnitt(f: Feldzug, nr: Abschnitt): Abschnittsicht {
  const hier = (o: number): boolean => abschnittVon(f, o) === nr, da = verbunden(f, 0), leute = truppe(f, 0).filter(v => hier(v.ort)), zuletzt = f.meldungen.findLast(m => m.was === 'genommen' && hier(m.ort)), weg = zuletzt?.wer === 1 && f.takt - zuletzt.takt < ZEIT.schritte / 4 ? zuletzt.ort : undefined, v = f.vorschlag;
  const kampf = f.kaempfe.find(k => k.von === 1 && hier(k.ort)), stoss = f.kaempfe.find(k => k.von === 0 && (hier(k.ort) || leute.some(x => x.greift === k.ort))), kessel = leute.find(x => !x.weg.length && !da[x.ort]), front = f.halter.some((s, i) => s === 0 && hier(i) && istFront(f, i));
  const [lage, satz, wo] = kessel ? ['eingekesselt', LAGESAETZE.kessel, kessel.ort] as const : weg !== undefined || kampf && kampf.fortschritt >= GENERAL.raeumt ? ['weicht', LAGESAETZE.weicht, weg ?? kampf!.ort] as const : kampf ? ['Kampf', LAGESAETZE.kampf, kampf.ort] as const
    : stoss ? ['greift an', LAGESAETZE.angriff, stoss.ort] as const : front ? ['hält', LAGESAETZE.haelt, -1] as const : ['ruhig', LAGESAETZE.ruhig, -1] as const;
  return {
    nr, name: netz(f).karte.abschnitte[nr], stufe: f.stufen[nr], lage, satz: fuelle(satz, { o: wo < 0 ? '' : ortsname(f, wo) }), wir: leute.length, die: f.halter.reduce<number>((n, _, o) => n + (hier(o) ? schaetze(f, o, blick(f, 0, o)?.zahl ?? 0) : 0), 0),
    vorschlag: v && hier(v.ort) ? { ort: v.ort, name: ortsname(f, v.ort), urteil: urteile(aussichtFuer(f, v.ort)), nochTage: Math.max(0, Math.ceil((v.bis - f.takt) / ZEIT.schritte * ZEIT.tage)) } : null,
  };
}
const aussichtFuer = (f: Feldzug, o: number): number => { const r = rechne(f, 0, o, stosstrupp(f, 0, o, vorgabe(f))); return r ? r.kraft / r.abwehr : 0; };
/** Der General sagt das Schlimmste zuerst. */
function general(f: Feldzug, teile: readonly Abschnittsicht[]): Generalsicht {
  const g = f.generaele[0], arg = (['eingekesselt', 'weicht', 'Kampf', 'greift an'] as const).map(l => teile.find(t => t.lage === l)).find(t => t), schwach = f.auftrag < 0 && armee(f, 0) < GENERAL.halten.unter * schaetzung(f, 0);
  return {
    id: g.id, name: GENERALSNAMEN[g.id], plan: PLANTEXTE[g.plan].name, naechste: planVon(f, 0).stoesse.map(x => netz(f).nr[x.ziel]).filter(o => f.halter[o] === 1 && nebenan(f, o, 0).length), satz: f.wille[0] <= WILLE.ende ? LAGESAETZE.matt : arg?.satz ?? (schwach ? LAGESAETZE.schwach : LAGESAETZE.haelt),
    miene: arg?.lage === 'eingekesselt' || arg?.lage === 'weicht' || f.wille[0] < WILLE.drang ? 'schlecht' : juengst(f, 'genommen', 0, 0.5).length ? 'froh' : 'ruhig',
  };
}

/** Was unter „Mehr“ liegt: Kriegskasse, Ausbildung, Pläne. Man muss nie hinein. */
export interface Kriegsstube {
  da: { geld: number; material: number; rekruten: number };
  kassen: readonly { stufe: 0 | 1 | 2; name: string; /** Was der Haushalt im Monat zahlt */ geld: number; leute: number; an: boolean; /** Kriegswille, den das Umstellen einmal kostet */ kostet: number }[];
  /** `grund`: Warum es gerade noch nicht geht, sonst null */
  waffen: readonly { was: Waffe; name: string; geld: number; material: number; monate: number; grund: string | null; /** Dann spart er darauf. Der Befehl merkt vor oder nimmt es zurück */ wunsch: boolean; geht: boolean; befehl: Feldzugbefehl }[];
  /** In den Kasernen */
  kommt: readonly { name: string; monate: number }[];
  plaene: readonly { id: string; name: string; folge: string; an: boolean }[];
}
export function kriegsstube(p: Partie): Kriegsstube | null {
  const f = feldzugVon(p); if (!f) return null;
  const { karte } = netz(f), { geld, material, rekruten } = f.mittel[0], kaserne = karte.orte.findIndex((o, i) => o.quelle && !o.heimat && f.halter[i] === 0);
  const M = KRIEGSWORTE.mehr, fehlt = (was: Waffe): string | null => {
    const w = WAFFEN[was], l = ([[w.geld - geld, 'Geld'], [w.material - material, 'Material'], [ERSATZ.rekruten - rekruten, 'Rekruten']] as const).filter(x => x[0] > 0);
    return kaserne < 0 ? M.keine : f.ausbildung.filter(x => x.seite === 0).length >= ERSATZ.kasernen ? M.voll : l.length ? fuelle(M.fehlt, { n: l.map(([n, name]) => name === 'Rekruten' ? name : `${Math.ceil(n)} ${name}`).join(' und ') }) : null;
  };
  return {
    da: { geld: Math.floor(geld), material: Math.floor(material), rekruten: Math.floor(rekruten * 10) / 10 },
    kassen: KASSEN.map((k, stufe) => ({ stufe: stufe as 0 | 1 | 2, name: KASSENNAMEN[stufe], geld: KRIEGSGELD.stufen[stufe], leute: k.rekruten * MENSCHEN.verband, an: p.krieg!.kasse === stufe, kostet: stufe === 2 && !f.buch.rueckwille[0].ruestung ? WILLE.ruestung : 0 })),
    waffen: WAFFENLISTE.map(was => { const w = WAFFEN[was], grund = fehlt(was), wunsch = f.wunsch === was; return { was, name: WAFFENNAMEN[was], geld: w.geld, material: w.material, monate: w.monate, grund, wunsch, geht: kaserne >= 0, befehl: wunsch ? { art: 'wunsch', was: null } : grund ? { art: 'wunsch', was } : { art: 'ausbilden', was, ort: kaserne } }; }),
    kommt: f.ausbildung.filter(x => x.seite === 0).map(x => ({ name: WAFFENNAMEN[x.art], monate: Math.max(1, Math.ceil((x.fertig - f.takt) / ZEIT.schritte)) })),
    plaene: karte.plaene.filter(x => x.seite === 0).map(x => ({ id: x.id, name: PLANTEXTE[x.id].name, folge: PLANTEXTE[x.id].folge, an: f.generaele[0].plan === x.id })),
  };
}

export interface Kriegsfrage {
  id: Frageart | 'zwischenland' | 'mobil' | 'ultimatum'; kopf: string; text: string; ort: number | null;
  /** Antwort, zu der `ratVon` rät, oder null */
  rat: number | null; ratVon: string;
  wahl: readonly { id: string; name: string; folge: string; befehl: Feldzugbefehl | Kriegsbefehl; plan?: string; /** Hier führst du selbst: erst `gefechtFuer`, der Befehl geht hinaus, wenn es losgeht */ gefecht?: true; /** Nur Kriegsrat: wer den Plan vorträgt und was er dazu sagt */ wer?: { id: string; name: string }; satz?: string }[];
  /** Nur Kriegsrat. Die gewählten gehören als `ziele` in den Befehl, ohne sie gilt die Vorgabe */
  ziele?: readonly { id: string; name: string; preis: number; vorgabe: boolean; kurz?: string }[];
  /** Nur Kriegsrat: um welche Stadt du einmal selbst kämpfen kannst */ einmal?: string;
}
export function kriegsfrage(p: Partie): Kriegsfrage | null {
  const f = feldzugVon(p), q = f?.offen, a = q ? antworten(f, 0, q) : null; if (!f || !q || !a?.wahl.length) return null;
  const { kopf } = FRAGENTEXTE[q.id], stadt = nochOffen(f), antwort = (wahl: string): Feldzugbefehl => ({ art: 'antwort', frage: q.id, wahl }), rahmen = { id: q.id, kopf, ort: q.ort ?? null };
  if (q.id === 'kriegsrat') return {
    ...rahmen, text: `${STREITBLATT.kriegsrat} ${FRAGENTEXTE.kriegsrat.text}`, rat: null, ratVon: '', wahl: a.wahl.map(id => { const g = netz(f).karte.plaene.find(x => x.id === id)!.general; return { id, name: PLANTEXTE[id].name, folge: PLANTEXTE[id].folge, befehl: antwort(id), plan: id, wer: { id: g, name: GENERALSNAMEN[g] }, satz: PLANTEXTE[id].satz }; }),
    ...stadt >= 0 && { einmal: fuelle(GEFECHTSWORTE.vorab[0], { o: ortsname(f, stadt) }) },
    ziele: KRIEGSZIELE.filter(z => z.seite === 0).map(z => ({ id: z.id, name: ZIELNAMEN[z.id], kurz: ZIELKURZ[z.id], preis: z.preis, vorgabe: !!z.vorgabe })),
  };
  const vertrag = q.id === 'frieden' ? angebot(f, 0) : null, text = vertrag ? FRAGENTEXTE.frieden.text[vertrag.was] : fuelle(FRAGENTEXTE[q.id as 'stadt'].text, { o: q.ort === undefined ? '' : ortsname(f, q.ort) });
  return { ...rahmen, text, rat: a.rat, ratVon: nachname(f.generaele[0].id), wahl: a.wahl.map(id => ({ id, name: ANTWORTTEXTE[id][0], folge: id === 'unterschreiben' ? vertragstext(vertrag!.ziele) : vertrag?.rat ? fuelle(ANTWORTTEXTE.weiterTeuer[1], { n: WILLE.weiter }) : ANTWORTTEXTE[id][1], befehl: antwort(id), ...id === 'selbst' && { gefecht: true } })) };
}
const vertragstext = (ziele: readonly string[]): string => ziele.length ? `${ziele.map(id => ZIELNAMEN[id]).join('. ')}.` : LINIE_BLEIBT;
/** Hält diese Frage bei diesem Regler die Uhr an? */
export function haeltAn(p: Partie, mitreden: Mitreden): boolean {
  const f = feldzugVon(p), q = f && kriegsfrage(p); if (!f) return false;
  return !!q && (q.id === 'kriegsrat' || q.id === 'frieden' || mitreden !== 'wenig') || !!f.vorschlag && mitreden === 'viel';
}
/** 1 normal, 3 gestreckt: solange du etwas führst oder gerade selbst führen könntest */
export function kriegstempo(p: Partie): 1 | 3 { const f = feldzugVon(p); return f && (f.auftrag >= 0 || schlachtort(f) >= 0 || f.stufen.some(s => s !== 'machDu')) ? KRIEGSTEMPO : 1; }

/** So viel ist ein Ort im Schnitt wert */
const EIN_ORT = OSTWALD.orte.reduce((n, o) => n + o.wert, 0) / OSTWALD.orte.length;
/** Wer nach dem Vertrag zahlt und wie die Leute es sehen, mit Datum */
const danach = (z: Kriegsende['zoll'], n: { wert: number; bis: number } | null): string[] => [...z ? [fuelle(z.geld > 0 ? DANACH.du : DANACH.er, { geld: Math.abs(z.geld), datum: datum(z.bis) })] : [], ...n ? [fuelle(Math.abs(n.wert) === 1 ? DANACH.punkt : DANACH.punkte, { n: `${n.wert < 0 ? '−' : '+'}${Math.abs(n.wert)}`, datum: datum(n.bis) })] : []];

export interface Tischsicht {
  deine: readonly { id: string; name: string; preis: number; geht: boolean; /** Wie es darum steht oder was noch fehlt */ wort: string; /** Darauf kann man verzichten */ streichbar: boolean }[]; seine: readonly { id: string; name: string; geht: boolean }[];
  /** −1 bis 1, über 0 neigt sie sich zu dir */
  waage: number; gruende: readonly { text: string; wert: number }[];
  /** Was `unterschreiben` jetzt bringt. `ziele` sind Namen, `rat`: Der General würde unterschreiben */
  angebot: { was: 'sieg' | 'teilerfolg' | 'niederlage' | 'waffenstillstand'; ziele: readonly string[]; rat: boolean; /** Wer danach zahlt und wie die Leute es sehen */ danach: readonly string[] } | null;
  erSagt: string; unterWaage: string;
  /** Kriegswille, den ein Nein auf sein Angebot kostet. 0, wenn er nicht gerade gefragt hat oder der General auch weitermachte, null, wenn niemand mehr kämpfen will */
  kostet: number | null;
}
export function tisch(p: Partie): Tischsicht | null {
  const f = feldzugVon(p); if (!f) return null;
  /* Was auf der Waage liegt, steht in runden Zahlen da. Sonst könnte man seinen Kriegswillen zurückrechnen. */
  const a = angebot(f, 0), grob: Feldzug = { ...f, wille: [f.wille[0], seinWille(f)] }, kosten = (s: Seite): number => f.ziele[s].reduce((n, id) => n + zielpreis(f, id), 0), zug = (s: Seite): number => Math.max(0, druck(grob, s).summe) / kosten(s);
  const d = a && folgen(p, a.was), geht = reicht(f, 0), rest = druck(f, 0).summe - geht.reduce((n, id) => n + zielpreis(f, id), 0), W = KRIEGSWORTE.tisch;
  const wort = (id: string): string => {
    const { ort: wo, preis } = zielwerte(id); if (geht.includes(id)) return a ? W.geht : W.steht; if (a && a.was !== 'teilerfolg') return W.heute;
    return wo && f.halter[netz(f).nr[wo]] ? fuelle(W.erst, { o: ortsname(f, netz(f).nr[wo]) }) : preis - rest <= FRIEDEN.land * EIN_ORT ? W.einer : W.mehrere;
  };
  /* Was ihm zum Nachgeben fehlt, steht als Zahl da: Sein Kriegswille ist oben geschätzt. */
  const fehlt = (): string => { const alles = geht.length === f.ziele[0].length, n = alles ? FRIEDEN.mild : WILLE.drang; return monate(f) < FRIEDEN.ab ? TISCH.frueh : !geht.length ? TISCH.zuWenig : f.wille[1] < n ? TISCH.gleich : fuelle(alles ? TISCH.alleAb : TISCH.teilAb, { n }); };
  return {
    deine: f.ziele[0].map(id => ({ id, name: ZIELNAMEN[id], preis: zielpreis(f, id), geht: geht.includes(id), wort: wort(id), streichbar: !geht.includes(id) && f.ziele[0].length > 1 })), seine: f.ziele[1].map(id => ({ id, name: ZIELNAMEN[id], geht: reicht(f, 1).includes(id) })),
    waage: klemme(zug(0) - zug(1), -1, 1), gruende: gruende(Object.fromEntries(druck(grob, 0).gruende) as Record<Druckgrund, number>, DRUCKGRUENDE),
    angebot: a && { was: a.was, ziele: a.ziele.map(id => ZIELNAMEN[id]), rat: a.rat, danach: danach(d!.zoll, d!.wirkung) }, erSagt: !a ? durchsetzbar(f, 0).length ? TISCH.offen : TISCH.stur : a.was === 'waffenstillstand' ? TISCH.matt : a.was === 'niederlage' ? TISCH.offen : TISCH.gibtNach,
    unterWaage: !a ? fehlt() : a.was === 'niederlage' ? TISCH.seins : a.was === 'sieg' ? TISCH.alles : a.was === 'waffenstillstand' ? LINIE_BLEIBT : TISCH.koennte, kostet: f.offen?.id !== 'frieden' || !a?.rat ? 0 : f.wille[0] > 0 ? WILLE.weiter : null,
  };
}

export interface Bilanzsicht {
  titel: string; satz: string; gefallen: number; seine: number; zivil: number; monate: number; kosten: number; vertrag: readonly string[]; gruende: readonly string[]; general: { id: string; satz: string };
  /** Wer jetzt zahlt und wie die Leute es sehen, mit Datum. Leer, wenn nichts bleibt */
  danach: readonly string[];
  /** Halter je Monat, für den Rückblick auf der Karte */
  verlauf: readonly (readonly Wer[])[];
  /** Noch nicht weggelegt. `{ art: 'gelesen' }` legt sie weg */
  neu?: boolean;
  /** Er hat nachgegeben, oder es blieb beim Zoll. Dann gibt es keine Toten, keine Dauer und keine Kosten zu zeigen */
  ohneSchuss?: true;
}
export function bilanz(p: Partie): Bilanzsicht | null {
  const k = p.krieg, e = k?.ende, f = k?.feldzug; if (!e) return null;
  const w = e.friede, wie = !w ? e.ohne! : w.sieger === 1 ? 'niederlage' : w.ziele.includes('aufloesung') ? 'frei' : w.art === 'teilerfolg' && f && !f.gestrichen && w.ziele.length === f.ziele[0].length ? 'klein' : w.art, namen = (w?.ziele ?? []).map(id => ZIELNAMEN[id]), g = f?.generaele[0].id ?? 'rettensteiner', z = e.zoll, n = nachwirkung(p, e);
  return {
    titel: BILANZ[wie][0], satz: fuelle(BILANZ[wie][1], { ziele: namen.join(', ') }), gefallen: rund(e.gefallen[0]), seine: rund(e.gefallen[1]), zivil: rund(e.zivil), monate: e.dauer, kosten: e.kosten, /* Was schon im Satz steht, kommt nicht noch einmal. */ vertrag: BILANZ[wie][1].includes('{ziele}') ? [] : namen,
    /* Wer gewinnt, liest, was ihn mürbe gemacht hat. Sonst steht da, was uns gekostet hat. */
    gruende: f ? gruende(f.buch.rueckwille[w?.sieger === 0 ? 1 : 0], WILLEGRUENDE).filter(x => x.wert < 0).slice(0, 2).map((x, i) => w?.sieger === 0 && !i ? fuelle(BEI_IHM, { was: x.text }) : x.text) : [], general: { id: g, satz: !f ? '' : g === 'rettensteiner' ? ABSCHIED.rettensteiner : e.gefallen[0] >= MENSCHEN.viele ? ABSCHIED.polterauerTeuer : ABSCHIED.polterauer },
    danach: danach(z, n),
    verlauf: f ? f.buch.verlauf.map(l => l.map(s => WER[s])) : [], neu: !e.gelesen, ...!w && { ohneSchuss: true as const },
  };
}

export interface Kriegsmeldung { schluessel: string; ort: number | null; text: string; schwer: boolean; /** Für wen es gut ist, von dir aus gesehen */ wie: 'gut' | 'schlecht' | 'info'; /** Er greift eine deiner Städte an. */ alarm?: true }
/** Tage als Wochen, lange Zeiten als Monate */
export function dauerwort(tage: number): string { const w = Math.max(1, Math.round(tage / 7)), m = Math.round(tage / 30); return w < 9 ? w === 1 ? 'eine Woche' : `${w} Wochen` : `${m} Monate`; }
/** Neu seit diesem Takt der Partie, neueste zuerst, höchstens vier */
export function funk(p: Partie, seit: number): Kriegsmeldung[] {
  const f = feldzugVon(p); if (!f) return [];
  const g = nachname(f.generaele[0].id), ab = seit - (p.takt - f.takt), l: (Kriegsmeldung & { takt: number })[] = [], sieht = (o: number): boolean => f.halter[o] === 0 || !!blick(f, 0, o);
  for (const [i, m] of f.meldungen.entries()) if (m.takt > ab) {
    const wir = m.wer === 0, sag = (text: string, wie: Kriegsmeldung['wie'] = 'info', schwer = false): void => { l.push({ takt: m.takt, schluessel: `${m.takt} ${m.was} ${m.ort} ${m.nr ?? ''}`, ort: m.ort, text: fuelle(text, { o: ortsname(f, m.ort), v: m.nr === undefined ? '' : f.verbaende[m.nr].name, g }), schwer, wie }); };
    switch (m.was) {
      /* War es sein Auftrag, meldet er es gleich selbst und fragt nach dem nächsten. */
      case 'genommen': if (wir && (f.auftrag === m.ort || f.meldungen.some(x => x.was === 'auftragFertig' && x.ort === m.ort && x.takt >= m.takt))) break; sag(wir ? KRIEGSFUNK.genommen : KRIEGSFUNK.verloren, wir ? 'gut' : 'schlecht', !wir); break;
      case 'abgewehrt': sag(wir ? KRIEGSFUNK.gehalten : m.warum ? `${KRIEGSFUNK.gescheitert} ${SCHEITERT[m.warum]}` : KRIEGSFUNK.gescheitert, wir ? 'gut' : 'schlecht'); break;
      /* Wer schon gefragt ist oder schon geantwortet hat, weiß es. */
      case 'vorDerStadt': if (schlachtort(f) === m.ort && !(f.offen?.id === 'stadt' && f.offen.ort === m.ort) && !f.fragen.some(q => q.seite === 0 && q.id === 'stadt' && q.ort === m.ort && !q.rat && q.takt >= m.takt)) sag(KRIEGSFUNK.vorDerStadt); break;
      case 'gefechtGewonnen': sag(KRIEGSFUNK.gefechtGewonnen, 'gut'); break;
      case 'geraeumt': if (wir) sag(KRIEGSFUNK.geraeumt, 'schlecht'); break;
      case 'auftragFertig': sag(AUFTRAG.fertig, 'gut'); break;
      case 'auftragVerbaut': sag(AUFTRAG.verbaut); break;
      case 'auftragSicher': sag(AUFTRAG.sicher, 'gut'); break;
      /* Was drüben geschieht, erfährt nur, wer daneben steht. */
      case 'kessel': if (wir) sag(KRIEGSFUNK.kessel, 'schlecht', true); else if (sieht(m.ort)) sag(KRIEGSFUNK.seinKessel, 'gut'); break;
      case 'zerschlagen': if (wir) sag(KRIEGSFUNK.zerschlagen, 'schlecht', true); else if (sieht(m.ort)) sag(KRIEGSFUNK.seinZerschlagen, 'gut'); break;
      case 'ergeben': if (wir) sag(KRIEGSFUNK.ergeben, 'schlecht', true); /* Geben an einem Ort mehrere auf, ist das eine Meldung. */
        else if (!f.meldungen.slice(0, i).some(x => x.was === 'ergeben' && x.wer === m.wer && x.ort === m.ort && m.takt - x.takt < ZEIT.schritte)) sag(KRIEGSFUNK.seinErgeben, 'gut'); break;
    }
  }
  for (const q of f.fragen) if (q.takt > ab && q.seite === 0 && q.rat && RATFUNK[q.wahl]) l.push({ takt: q.takt, schluessel: `${q.takt} ${q.wahl}`, ort: q.ort ?? null, text: fuelle(RATFUNK[q.wahl], { g, o: q.ort === undefined ? '' : ortsname(f, q.ort) }), schwer: false, wie: 'info' });
  for (const k of f.kaempfe) if (k.von === 1 && k.seit > ab) l.push({ takt: k.seit, schluessel: `${k.seit} angriff ${k.ort}`, ort: k.ort, text: fuelle(KRIEGSFUNK.angriff, { o: ortsname(f, k.ort) }), schwer: true, wie: 'schlecht', ...(ort(f, k.ort).boden === 'stadt' && { alarm: true }) });
  return l.sort((a, b) => b.takt - a.takt).slice(0, 4).map(({ takt: _, ...m }) => m);
}

/** Wer mitten im Krieg aufhört, liest hier, wo er weitermacht. */
export function kriegsfaden(p: Partie): string | null {
  const f = feldzugVon(p), q = kriegsfrage(p); if (!f) return null;
  const M = FELDZUGSMENUE; return [fuelle(M.faden, { n: Math.floor(monate(f)) + 1 }), f.auftrag >= 0 && fuelle(f.halten ? M.halten : M.nehmen, { o: ortsname(f, f.auftrag) }), q && fuelle(M.frage, { a: q.kopf })].filter(Boolean).join(' ');
}
/** Der mitgelieferte Stand mit dem ersten Schuss darin. Der Startwert mischt den Krieg: Aufstellung und Plan drüben sind jedes Mal andere. `null`: Er passt nicht zu dieser Fassung des Spiels. */
export function mitErstemSchuss(stand: string, startwert: number): string | null {
  const e = ausText(stand); if (!e.ok) return null;
  beginneKrieg(e.partie, {}, startwert); return alsText(e.partie);
}
/** So bekommt die Oberfläche den Krieg in die Hand, ohne die Partie selbst zu sehen: `spiel.krieg.leiste()`. */
export const kriegssicht = (p: () => Partie) => ({
  bild: (zeigtPlan?: string | null, monat?: number) => kriegsbild(p(), zeigtPlan, monat), ortBei: (feld: number) => ortBei(p(), feld), vorschau: (ort: number, mit?: readonly number[]) => vorschau(p(), ort, mit), haltevorschau: (ort: number) => haltevorschau(p(), ort),
  leiste: () => kriegsleiste(p()), stube: () => kriegsstube(p()), frage: () => kriegsfrage(p()), haeltAn: (mitreden: Mitreden) => haeltAn(p(), mitreden), tempo: () => kriegstempo(p()),
  tisch: () => tisch(p()), bilanz: () => bilanz(p()), gelegenheit: () => gelegenheit(p()), gefechtFuer: () => gefechtFuer(p()), gefechtsmoment: () => gefechtsmoment(p()), gefechtsfolge: (m: Gefechtsmoment, abgebrochen = false) => gefechtsfolge(p(), m, abgebrochen), liegengeblieben: () => liegengeblieben(p()), faden: () => kriegsfaden(p()), funk: (seit: number) => funk(p(), seit),
});
export type Kriegssicht = ReturnType<typeof kriegssicht>;
