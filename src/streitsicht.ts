/**
 * Teil der Schnittstelle: der Streit um die Depots im Wald, bevor geschossen wird, und was ein Krieg danach im Land hinterlässt. Den Krieg selbst zeigt `feldzugsicht.ts`.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie.
 *
 * Die Oberfläche fragt über `spiel.streit` (siehe `streitsicht` ganz unten) und handelt mit `{ art: 'krieg', befehl }`. Jeder Knopf bringt seinen fertigen Befehl mit.
 */
import { ausblick, datum, feldzugVon, ganzeProzent, genug, ministerVon, monat, nachspielart, reserveProblem, UEBERMACHT, verbaende, type Ausblick, type Kriegsbefehl, type Kurs, type Partie, type Staat, type Streitfrage, type Vorlauf } from './logik';
import { KARTEN } from './logik/feldzug';
import { feldAuf } from './logik/felder';
import { MENSCHEN } from './werte/feldzug';
import { nachname } from './werte/feldzugtexte';
import { MINISTER, type Mitreden } from './werte/kabinett';
import { WEHR } from './werte/amtszeit';
import { HEIMAT, KRIEGSGELD, STREIT, ZOLL } from './werte/krieg';
import { WAHL } from './werte/politik';
import { SPIELER } from './werte/staaten';
import { KURSTEXTE, MAHNMAL, NACHSPIEL, STREITBLATT as B, STREITKARTE as K, STREITRAT, STREITTERMINE, STREITZEILE } from './werte/streittexte';
import { fuelle } from './werte/themen';

/* Bild und Bedienung holen auch ihre Worte hier. */
export { MAHNMAL, STREITBLATT, STREITKARTE, STREITZEILE } from './werte/streittexte';
export type { Kriegsbefehl, Kurs, Streitfrage } from './logik';

/** Ein Knopf. `grund`: Warum es gerade nicht geht, sonst null */
export interface Streitwahl { id: string; name: string; folge: string; grund: string | null; befehl: Kriegsbefehl }

/** Karte links oben und Zettel dahinter. null: Es gibt keinen Streit */
export interface Streitansicht {
  stufe: Vorlauf['stufe']; /** „Gespannt“ */ wort: string;
  /** Sein Groll von 0 bis 100 und der Strich, ab dem er mobil macht. Ab der Mobilmachung null, dann zählt er nicht mehr */
  groll: { wert: number; grenze: number } | null;
  /** Was gerade ist, und was als Nächstes kommt, wenn alles so bleibt */
  ist: string; kommt: string;
  kurs: { id: Kurs; name: string };
  /** Ein Blatt ist noch offen */
  ruft: boolean;
  /* ---------- Nur auf dem Zettel ---------- */
  /** Was Halmstätt dazu sagt */
  er: string;
  /** Was den Groll bewegt, je Monat oder je Division */
  gruende: readonly { text: string; wert: number }[];
  staerke: string; uebermacht: string;
  /** Die drei Kurse, `an`: gilt jetzt. Ab der Mobilmachung leer, dann steht in `taten`, was noch geht */
  kurse: readonly (Streitwahl & { an: boolean })[];
  taten: readonly Streitwahl[];
  /** Ein Satz unter den Knöpfen */
  fuss: string;
}

/** Eines der drei Blätter */
export interface Streitblattsicht {
  id: Streitfrage; kopf: string; /** Kleines Wort rechts in der Lasche von Blatt 1 */ erfunden: string | null; text: string; lage: string;
  /** Halmstätts Satz neben seinem Bild */
  er: string;
  /** Wer was täte, eine Zeile unter den Antworten */
  meinung: string | null;
  /** Nummer der Antwort, zu der der General rät, oder null, und wer rät */
  rat: number | null; ratVon: string;
  wahl: readonly Streitwahl[];
  /** Fuß, solange die Uhr steht, und wenn sie läuft */
  steht: string; laeuft: string;
}

/** Für die Zeitleiste. `feld`: dorthin springt der Klick */
export interface Streittermin { was: keyof typeof STREITTERMINE; wann: number; titel: string; text: string; feld: number }

const spieler = (p: Partie): Staat => p.staaten[SPIELER];
const general = nachname('rettensteiner');
const feldVon = (id: string): number => { const o = KARTEN.ostwald.orte.find(x => x.id === id)!; return feldAuf(o.x, o.y); };
/** Der Ort, an dem der Streit hängt, und der Stein am Fluss */
export const STREITFELD = feldVon('zollhaus'), STEINFELD = feldAuf(Math.round(KARTEN.ostwald.mahnmal[0]), Math.round(KARTEN.ostwald.mahnmal[1]));

/** Reicht es mit Reservisten, damit er nachgibt? */
const stark = (v: Vorlauf, x: Ausblick): boolean => x.verbaende - v.reserve + STREIT.reserve.verbaende >= UEBERMACHT;
function kurse(p: Partie, v: Vorlauf): Streitansicht['kurse'] {
  return (['reden', 'zahlen', 'fordern'] as const).map(kurs => {
    const T = KURSTEXTE[kurs], x = ausblick(p, spieler(p), kurs), werte = { geld: STREIT.kurse[kurs].geld, datum: x ? datum(x.monat) : '', n: x ? x.verbaende - v.reserve + STREIT.reserve.verbaende : 0 };
    const F = KURSTEXTE.fordern.folge, folge = kurs !== 'fordern' ? T.folge as string : !x ? F.warten : x.was === 'wahl' ? F.wahl : stark(v, x) ? F.stark : F.schwach;
    return { id: kurs, name: T.name, folge: fuelle(folge, werte), grund: null, befehl: { art: 'kurs', kurs }, an: v.kurs === kurs };
  });
}
function taten(p: Partie, v: Vorlauf): Streitwahl[] {
  const s = spieler(p), W = B.mobil.wahl, { reserve: R } = STREIT, x = ausblick(p, s)!, mit = x.verbaende - v.reserve + R.verbaende, c = STREIT.hoechstens;
  const reserve = mit >= UEBERMACHT ? W.reserveStark : W.reserve, zoll = ZOLL.nachgeben;
  return [
    { id: 'reserve', name: reserve[0], folge: fuelle(reserve[1], { geld: R.geld, n: -R.stimmung, a: mit, c }), grund: reserveProblem(s, v), befehl: { art: 'mobil', wahl: 'reserve' } },
    { id: 'beobachten', name: W.beobachten[0], folge: fuelle(W.beobachten[1], { a: x.verbaende, c }), grund: null, befehl: { art: 'mobil', wahl: 'beobachten' } },
    { id: 'nachgeben', name: W.nachgeben[0], folge: fuelle(W.nachgeben[1], { geld: zoll.geld, n: -zoll.stimmung }), grund: null, befehl: { art: 'mobil', wahl: 'nachgeben' } },
  ];
}
const naechstes = (x: Ausblick | null): string => !x ? K.kommt.warten : fuelle(K.kommt[x.was], { datum: datum(x.monat) });

export function streit(p: Partie): Streitansicht | null {
  const v = p.krieg?.vorlauf, s = spieler(p); if (!v || !s.wehr) return null;
  const rede = v.stufe === 'ruhe' || v.stufe === 'spannung', wir = verbaende(s.wehr.divisionen, v.reserve), je = STREIT.kurse[v.kurs].groll;
  return {
    stufe: v.stufe, wort: K.stufen[v.stufe], groll: rede ? { wert: Math.round(v.groll), grenze: STREIT.mobil } : null, ist: K.ist[v.stufe], kommt: naechstes(ausblick(p, s)), kurs: { id: v.kurs, name: KURSTEXTE[v.kurs].name }, ruft: !!v.frage,
    er: K.er[v.stufe], gruende: rede ? [...je ? [{ text: K.gruende[v.kurs], wert: je }] : [], ...s.wehr.divisionen < s.wehr.soll ? [{ text: K.gruende.division, wert: STREIT.division }] : []] : [],
    staerke: fuelle(!wir ? K.staerkeNull : v.seine < STREIT.hoechstens ? K.staerke : K.staerkeVoll, { a: wir, b: v.seine, c: STREIT.hoechstens }), uebermacht: v.stufe === 'ultimatum' ? '' : fuelle(K.uebermacht, { n: UEBERMACHT, d: verbaende(1), r: STREIT.reserve.verbaende }),
    kurse: rede ? kurse(p, v) : [], taten: v.stufe === 'mobil' && !v.frage ? taten(p, v).filter(x => x.id !== 'beobachten' && !(x.id === 'reserve' && v.reserve)) : [], fuss: rede ? K.wechsel : v.stufe === 'mobil' ? K.zuSpaet : '',
  };
}

/** Das Blatt, das gerade auf dem Tisch liegt */
export function streitblatt(p: Partie): Streitblattsicht | null {
  const v = p.krieg?.vorlauf, s = spieler(p), id = v?.frage; if (!v || !id || !s.wehr) return null;
  const x = ministerVon(s, 'inneres'), wer = { g: general, m: x ? MINISTER[x.wer].kurz : 'Elsbeth Wiegand' }, rahmen = { id, erfunden: null, meinung: null, rat: null, ratVon: general, steht: B.steht, laeuft: '' };
  if (id === 'zwischenland') { const T = B.zwischenland; return { ...rahmen, kopf: T.kopf, erfunden: B.erfunden, text: T.text, lage: T.lage, er: T.er, meinung: fuelle(T.meinung, wer), wahl: kurse(p, v), laeuft: T.laeuft }; }
  if (id === 'mobil') {
    const T = B.mobil, wahl = taten(p, v), rat = wahl[0].grund ? null : 0;
    return { ...rahmen, kopf: T.kopf, text: T.text, lage: fuelle(T.lage, { b: v.seine, c: STREIT.hoechstens, datum: datum(v.seit + STREIT.monate) }), er: T.er, rat, wahl, laeuft: fuelle(T.laeuft, wer) };
  }
  const T = B.ultimatum, Z = ZOLL.ultimatum, nein = genug(s, v) ? T.wahl.ablehnenStark : T.wahl.ablehnen, werte = { ...wer, a: verbaende(s.wehr.divisionen, v.reserve), b: v.seine, geld: KRIEGSGELD.stufen[p.krieg!.kasse], k: -HEIMAT.krieg, kb: -HEIMAT.krieg - HEIMAT.front, z: ganzeProzent(s.politik.zustimmung) };
  return {
    ...rahmen, kopf: fuelle(T.kopf, { datum: datum(v.seit + STREIT.frist) }), text: T.text, lage: fuelle(s.politik.zustimmung < WAHL.noetig ? `${T.lage} ${T.duenn}` : T.lage, werte), er: T.er, steht: B.wartet, laeuft: B.wartet,
    wahl: [{ id: 'vertrag', name: T.wahl.vertrag[0], folge: fuelle(T.wahl.vertrag[1], { geld: Z.geld, n: -Z.stimmung }), grund: null, befehl: { art: 'ultimatum', wahl: 'vertrag' } }, { id: 'ablehnen', name: nein[0], folge: fuelle(nein[1], werte), grund: null, befehl: { art: 'ultimatum', wahl: 'ablehnen' } }],
  };
}
/** Hält das Blatt bei diesem Regler die Uhr an? Das Ultimatum immer, auch weggelegt */
export function streitHaelt(p: Partie, mitreden: Mitreden): boolean { const id = p.krieg?.vorlauf?.frage; return id === 'ultimatum' || !!id && mitreden !== 'wenig'; }

/** Die Zeile „Zwischenland“ auf dem Blatt Haushalt. `kurs`: Der Knopf zum Zettel gehört dazu */
export function streitzeile(p: Partie): { text: string; kurs: boolean } | null {
  const k = p.krieg, v = k?.vorlauf, z = k?.ende?.zoll, m = monat(p); if (!k) return null;
  if (feldzugVon(p)) return { text: fuelle(STREITZEILE.kasse, { geld: KRIEGSGELD.stufen[k.kasse] }), kurs: false };
  if (v) return { text: v.stufe === 'mobil' || v.stufe === 'ultimatum' ? fuelle(STREITZEILE.mobil, { stufe: K.stufen[v.stufe] }) : fuelle(STREIT.kurse[v.kurs].geld ? STREITZEILE.stand : STREITZEILE.umsonst, { stufe: K.stufen[v.stufe], kurs: KURSTEXTE[v.kurs].name, geld: STREIT.kurse[v.kurs].geld }), kurs: true };
  return z && m < z.bis ? { text: fuelle(z.geld > 0 ? STREITZEILE.vertrag : STREITZEILE.er, { geld: Math.abs(z.geld), datum: datum(z.bis) }), kurs: false } : null;
}

/** Was Streit und Krieg in den nächsten Monaten bringen */
export function streittermine(p: Partie): Streittermin[] {
  const k = p.krieg, e = k?.ende, m = monat(p), l: Streittermin[] = [], neu = (was: Streittermin['was'], wann: number, feld = STREITFELD, n = 0): void => { if (wann > m) l.push({ was, wann, titel: STREITTERMINE[was][0], text: fuelle(STREITTERMINE[was][1], { n }), feld }); };
  const x = k?.vorlauf && !feldzugVon(p) ? ausblick(p, spieler(p)) : null;
  // Die Frist steht schon auf dem Ultimatum, und die Wahl hat ihre eigene Zeile.
  if (x && x.was !== 'wahl' && x.was !== 'krieg') neu(x.was, x.monat);
  if (e?.zoll) neu(e.zoll.geld > 0 ? 'vertrag' : 'seins', e.zoll.bis);
  for (const h of e?.heimkehrer ?? []) neu('verwundete', h.monat, feldVon('regensburg'), Math.round(h.leute / MENSCHEN.runden) * MENSCHEN.runden);
  if (e?.friede && e.heimkehrer.length) neu('gedenken', e.monat + HEIMAT.gedenken, STEINFELD);
  return l;
}

/** Sagt, dass Fordern jetzt ohne Krieg ausgehen kann. Nur im Monat einer neuen Division und dem danach, damit die Beraterin sonst über anderes reden kann. */
export function streitrat(p: Partie): { titel: string; text: string; knopf: string } | null {
  const v = p.krieg?.vorlauf, s = spieler(p); if (!v || v.frage || v.kurs === 'fordern' || v.stufe !== 'ruhe' && v.stufe !== 'spannung') return null;
  const x = ausblick(p, s, 'fordern'), neu = !!s.wehr?.divisionen && monat(p) - (s.wehr.naechster - WEHR.alle) <= 1; if (!neu || x?.was !== 'mobil' || !stark(v, x)) return null;
  return { titel: STREITRAT.titel, text: fuelle(STREITRAT.text, { a: x.verbaende, n: x.verbaende + STREIT.reserve.verbaende, c: STREIT.hoechstens }), knopf: STREITRAT.knopf };
}

/** Der Stein am Fluss, sobald es einen gibt. Zahlen in Menschen, auf Hundert gerundet: unsere, seine, die nur hier wohnten */
export function stein(p: Partie): { titel: string; inschrift: string; seit: string; zahlen: readonly { n: number; text: string }[]; text: string } | null {
  const x = p.krieg?.stein; if (!x || feldzugVon(p)) return null;
  const rund = (n: number): number => Math.round(n / MENSCHEN.runden) * MENSCHEN.runden;
  return { titel: MAHNMAL.titel, inschrift: MAHNMAL.inschrift, seit: fuelle(MAHNMAL.seit, { datum: datum(x.seit) }), zahlen: [...x.gefallen, x.zivil].map((n, i) => ({ n: rund(n), text: MAHNMAL.zahlen[i] })), text: MAHNMAL.text };
}

/** Ein halbes Jahr nach dem Ende schreibt Halmstätt, nur in diesem einen Monat. Er fragt nichts. */
export interface Streitbrief { kopf: string; von: string; text: string; hin: string; weg: string; /** Dorthin führt der Klick: zum Waagehaus */ feld: number }
export function brief(p: Partie): Streitbrief | null {
  const k = p.krieg, e = k?.ende; if (!e || k.vorlauf || feldzugVon(p) || monat(p) !== e.monat + HEIMAT.brief) return null;
  return { kopf: NACHSPIEL.kopf, von: NACHSPIEL.von, text: NACHSPIEL.brief[nachspielart(e)], hin: NACHSPIEL.hin, weg: NACHSPIEL.weg, feld: STREITFELD };
}

/** So bekommt die Oberfläche den Streit in die Hand, ohne die Partie selbst zu sehen: `spiel.streit.ansicht()`. */
export const streitsicht = (p: () => Partie) => ({
  ansicht: () => streit(p()), blatt: () => streitblatt(p()), haelt: (mitreden: Mitreden) => streitHaelt(p(), mitreden), zeile: () => streitzeile(p()), rat: () => streitrat(p()), stein: () => stein(p()), brief: () => brief(p()),
});
export type Streitsicht = ReturnType<typeof streitsicht>;
