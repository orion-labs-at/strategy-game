/**
 * Teil der Schnittstelle: die zweite und jede weitere Amtszeit. Projektwahl im Geschichtsbuch, Wunschzettel, große Werke, Armee und Urteile.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie.
 */
import {
  angebote, auftragsproblem, bandfrist, darfScherzen, datum, divisionProblem, feldzugVon, imKrieg, kasernenbau, kommtAn, laufendesWerk, ministerVon, monat, quadrat, saldo, stadtBei, STUFENMONATE, wehrkosten, werkbezirk, werkplatz, werkProblem, werkrat, werkstadt, werkstoff, werkstufe, werktitel, werkwahlProblem, wiederRuhigAb, wortGilt, wunschpreis, wunschstand,
  type Grosswerk, type Partie, type Staat, type Urteil,
} from './logik';
import { AMTSTHEMEN, ANTRITT, DANK, EID, EID_NOCHMAL, EINWEIHUNG, REDNERLISTE, THEMENPLAN, WEHR, WERKGELD, WERKLISTE, WERKREGEL, WERKTEXTE, werkwerte, WORT, WUNSCH, WUNSCHLISTE, WUNSCHREGEL, WUNSCHZETTEL, type Redner, type Wehrform, type Werk, type Wunsch } from './werte/amtszeit';
import { STREITTERMINE } from './werte/streittexte';
import { AEMTER, AMTLISTE, MINISTER, type Amt, type Aufgabe, type MinisterNr } from './werte/kabinett';
import { GESETZLISTE, gesetzwerte, GRUPPENLISTE, VERSPRECHEN, WAHL } from './werte/politik';
import { SPIELER } from './werte/staaten';
import { fuelle, imBezirk, punkteText } from './werte/themen';
import { WAREN } from './werte/waren';

/** Eine Zeile vom Wunschzettel. `ist` und `soll` liegen zwischen 0 und 1 und passen zum Balken, die echte Zahl steht in `anzeige`. */
export interface Wunschzeile {
  was: Wunsch | 'dank'; titel: string;
  /** Monat, ab dem es zählt, und ob es schon so weit ist */
  ab: string; gilt: boolean;
  ist: number; soll: number; anzeige: string; steht: boolean;
  /** Beschlossen ist schon alles, die Leute müssen es nur noch merken */
  kommt: boolean;
  /** Leer, solange er noch nicht gilt oder niemand lachen mag */
  satz: string; hilft: string;
  /** Was er heute kostet oder kosten wird, als Satz. Leer, wenn er steht oder kaum etwas kostet */
  kostet: string;
  /** Wer sich darum kümmern könnte. null, wenn es steht, niemand da ist oder er es schon tut */
  aufgabe: { amt: Amt; was: Aufgabe } | null;
  /** Warum er es gerade nicht kann. Der Knopf bleibt dann stehen und sagt es. */
  warum: { amt: Amt; grund: string } | null;
  /** Wer sich schon darum kümmert */
  dran: string | null;
}
export interface Amtszeitansicht {
  /** 2, 3, … und zugleich die Seite im Buch */
  nr: number;
  /** „Juli 1952“ und der Monat der nächsten Wahl */
  seit: string; bis: string; ziel: string;
  wuensche: Wunschzeile[];
  wort: { titel: string; bis: string; steht: boolean } | null;
  /** So viele der drei großen Fragen kommen noch. */
  themenOffen: number;
  /** Nur in der zweiten Amtszeit und nur, solange niemand danach gefragt hat: dass eine eigene Armee jetzt geht und wo */
  armee: string | null;
  feldBeiBremen: { feld: number; steht: 'pfloecke' | 'sportplatz' | 'kaserne' } | null;
  /** Die drei Stühle in der Reihenfolge der Ämter, mit dem, was sie zur Vereidigung sagen */
  minister: { amt: Amt; name: string; person: MinisterNr | null; satz: string }[];
}
/** Was eine Baustufe verbraucht. Was nicht im Lager liegt, kauft der Bau zum Preis von heute dazu. */
export interface Stufenstoff { waren: readonly { ware: 'stein' | 'stahl'; menge: number; lager: number }[]; kauf: number }
export interface Werkangebot {
  was: Werk; titel: string; ort: string;
  /** Leer, wenn gerade niemandem nach Witzen ist */
  satz: string;
  bringt: string; kosten: string; rate: number;
  /** Braucht jede Stufe, die erste gleich */
  stoff: Stufenstoff;
  /** Monat der Fertigstellung, wenn der Bau nie ruht, und ob das noch vor der Wahl ist */
  fertig: string; vorDerWahl: boolean;
  /** Seit wann es schon steht, sonst null */
  steht: string | null;
  /** Warum es gerade nicht geht, oder null. Fehlt nur Geld, steht dabei, wann es reicht. */
  grund: string | null;
  /** Rat des Kabinetts. Zu einem Werk, das du nicht bezahlen kannst, rät niemand. */
  rat: boolean;
  /** Das Geld reicht für keines, und dieses kostet am wenigsten */
  guenstig: boolean;
  /** Nur wer am Tisch sitzt, sagt etwas dazu. */
  stimmen: { amt: Amt; person: MinisterNr; satz: string }[];
}
export interface Werkbild {
  was: Werk; titel: string; stadt: string;
  /** Links oben, -1 bei der Autobahn */
  feld: number;
  /** Alle Felder, auf denen es steht */
  felder: readonly number[];
  /** 0 bis 1 = bezahlte Raten durch 40 */
  fortschritt: number;
  /** Fertige Stufen, 0 bis 5, und woran gerade gebaut wird. Am Ende die letzte */
  stufe: number; stufenname: string;
  /** Summe bisher und im Monat, in Geld */
  bezahlt: number; rate: number;
  /** Was es bringt, und wie viel davon schon gilt: 0, die Hälfte oder alles */
  bringt: string; gilt: number;
  /** Was der Stolz bringt: solange gebaut wird, was er bringen wird, danach nur, solange er anhält */
  stolz: string | null;
  /** Die nächste Stufe, die Material braucht, ab wann und wie viel. null, wenn keine mehr kommt */
  naechste: { name: string; ab: string; stoff: Stufenstoff } | null;
  /** Warum der Kran steht, oder null */
  ruht: string | null; halt: boolean;
  /** Monat der letzten Rate. Solange gebaut wird, geschätzt, und null, solange der Bau ruht */
  fertig: string | null;
  /** Das Band ist noch nicht durchgeschnitten. */
  einweihen: boolean; /** Es ist fertig, aber gefeiert wird erst nach dem Krieg. */ wartet: boolean; redner: Redner | null;
}
/** Das fertige Werk, an dem noch ein Band hängt, und wer es durchschneiden kann */
export interface Einweihung {
  was: Werk; titel: string; warten: string;
  wahl: { redner: Redner; name: string; amt: string; person: MinisterNr | null; bringt: string; /** Was danach darunter steht, mit und ohne Witz */ danach: string; witz: string }[];
}
export interface Wehransicht {
  form: Wehrform; divisionen: number; soll: number;
  /** Monat der nächsten Aufstellung, null am Ende oder wenn sie angehalten ist */
  naechste: string | null;
  /** Was der nächsten fehlt, sobald sie dran ist, sonst null */
  wartet: string | null;
  /** Geld im Monat */
  kostet: number; bringt: number;
  westen: number; feld: number; halt: boolean;
  /** Wie es weitergeht. `schluss`: Im freien Spiel kommt keine mehr dazu, auch wenn noch welche fehlen. */
  aufbau: 'laeuft' | 'wartet' | 'ruht' | 'krieg' | 'fertig' | 'schluss';
}
/** Das Feld der Armee, wie es auf der Karte steht. Auch im freien Spiel, dann gibt es keine `Amtszeitansicht` mehr. */
export interface Armeefeld {
  steht: 'pfloecke' | 'sportplatz' | 'kaserne'; stadt: string;
  /** Links oben und alle vier Felder */
  feld: number; felder: readonly number[];
  /** Kaserne: 0 am Tag des Ja, 1 sobald die erste Division einzieht. Sonst immer 1 */
  bau: number; divisionen: number;
  /** Die drei Farben der Fahne aus deinem Landesprofil */
  fahne: readonly [string, string, string];
}

const spieler = (p: Partie): Staat => p.staaten[SPIELER];
const stufenstoff = (p: Partie, was: Werk): Stufenstoff => { const s = spieler(p), liste = werkstoff(p, s, was); return { waren: liste.map(({ ware, menge }) => ({ ware, menge, lager: Math.floor(s.vorrat[ware]) })), kauf: Math.ceil(liste.reduce((n, x) => n + x.kauf, 0)) }; };
const hundert = (n: number): number => Math.floor(n * 100 + 1e-9);

/** Was der Wunsch heute kostet. Zählt er noch nicht voll, steht da, was daraus wird, wenn sich nichts ändert. */
function wunschkosten(p: Partie, s: Staat, was: Wunsch, gilt: number): string {
  const voll = -wunschpreis(p, s, was), heute = voll * gilt;
  return Math.round(voll) < 1 ? '' : [Math.round(heute) < 1 ? '' : fuelle(WUNSCHZETTEL.kostet, { punkte: punkteText(heute) }), Math.round(voll) > Math.round(heute) ? fuelle(WUNSCHZETTEL.wird, { punkte: punkteText(voll) }) : ''].filter(Boolean).join(' ');
}

function wunschzeile(p: Partie, s: Staat, was: Wunsch): Wunschzeile {
  const w = WUNSCH[was], { ist, soll, wert, gilt: gewicht } = wunschstand(p, s, was), da = s.amtszeit!.erste + w.ab, gilt = gewicht > 0, steht = wert >= 0, [lang] = WUNSCHREGEL.stunden, stunden = was === 'freizeit', kommt = stunden && !steht && ist === soll;
  const heute = stunden ? ist : hundert(ist), x = ministerVon(s, w.amt), offen = !steht && !kommt && !!x && x.aufgabe?.was !== w.aufgabe, grund = offen ? auftragsproblem(p, s, w.amt, w.aufgabe) : null;
  return {
    was, titel: w.titel, ab: datum(da), gilt, steht, kommt, ist: stunden ? (lang - ist) / (lang - soll) : ist, soll: stunden ? 1 : soll, kostet: steht || kommt ? '' : wunschkosten(p, s, was, gewicht), anzeige: `${gilt ? '' : `ab ${datum(da)}: `}${w.spaeter}, heute ${heute}`,
    satz: gilt && !kommt && darfScherzen(p, s) ? steht ? w.steht : w.offen : '', hilft: steht || kommt ? '' : w.hilft, aufgabe: offen && !grund ? { amt: w.amt, was: w.aufgabe } : null, warum: grund ? { amt: w.amt, grund } : null, dran: !steht && !kommt && x?.aufgabe?.was === w.aufgabe ? MINISTER[x.wer].kurz : null,
  };
}

/** Das Gesetz, über das sich die meisten inzwischen am wenigsten freuen. null, solange alles noch neu genug ist */
function danksatz(p: Partie, s: Staat): Wunschzeile | null {
  const m = monat(p), alt = GESETZLISTE.map(k => {
    const { stufe, seit } = s.amtszeit!.dank[k]!, { name, stufen } = gesetzwerte(k), freude = GRUPPENLISTE.reduce((n, g) => n + Math.max(0, stufen[stufe].stimmung[g] ?? 0), 0);
    return { name, freude: s.politik.gesetze[k] === stufe ? freude : 0, seit, monate: m - seit };
  }).filter(x => x.freude && x.monate >= DANK.nach).sort((a, b) => Math.min(b.monate, DANK.nach + DANK.ueber) * b.freude - Math.min(a.monate, DANK.nach + DANK.ueber) * a.freude)[0];
  if (!alt) return null;
  const rest = Math.max(0, 1 - (alt.monate - DANK.nach) / DANK.ueber), x = ministerVon(s, 'inneres');
  return {
    was: 'dank', titel: DANK.titel, ab: datum(alt.seit + DANK.nach), gilt: true, steht: false, kommt: false, ist: rest, soll: 1, anzeige: fuelle(rest ? DANK.bald : DANK.offen, { gesetz: alt.name, n: alt.monate }), kostet: '', satz: '', hilft: DANK.hilft,
    aufgabe: x && x.aufgabe?.was !== 'gesetz' && angebote(p, s, 'inneres').some(a => a.was === 'gesetz') ? { amt: 'inneres', was: 'gesetz' } : null, warum: null, dran: x?.aufgabe?.was === 'gesetz' ? MINISTER[x.wer].kurz : null,
  };
}

/** Noch in der Amtszeit nach dem ersten Sieg, und über eine Armee hat noch niemand gesprochen */
const armeeNeu = (p: Partie, s: Staat): boolean => !!s.amtszeit && s.amtszeit.seit === s.amtszeit.erste && !s.wehr && !p.frei && !s.amtszeit.themen.some(t => t.was === 'armee');
/** null in Europa, vor dem ersten Sieg und im freien Spiel */
export function amtszeit(p: Partie): Amtszeitansicht | null {
  const s = spieler(p), a = s.amtszeit, dank = a && danksatz(p, s), feld = armeefeld(p);
  if (!a) return null;
  return {
    nr: a.nr, seit: datum(a.seit), bis: datum(s.politik.wahl), ziel: fuelle(ANTRITT.ziel, { monat: datum(s.politik.wahl) }),
    wuensche: [...WUNSCHLISTE.map(was => wunschzeile(p, s, was)), ...(dank ? [dank] : [])],
    wort: a.wort ? { titel: VERSPRECHEN[a.wort.was].titel, bis: datum(a.wort.bis), steht: wortGilt(p, s, a.wort) } : null,
    themenOffen: AMTSTHEMEN.length - a.themen.filter(t => t.wahl !== undefined).length,
    armee: armeeNeu(p, s) ? ANTRITT.armee : null,
    feldBeiBremen: feld && { feld: feld.feld, steht: feld.steht },
    minister: AMTLISTE.map(amt => { const x = ministerVon(s, amt); return { amt, name: x ? MINISTER[x.wer].kurz : '', person: x?.wer ?? null, satz: !x ? ANTRITT.keiner : x.treue < ANTRITT.treueUnter ? ANTRITT.untreu : (x.seit <= a!.seit - WAHL.alle && a!.nr > 2 ? EID_NOCHMAL : EID)[x.wer] }; }),
  };
}

/** Was zum Baubeginn fehlt und in welchem Monat es da ist, wenn jeder Monat so bleibt wie der letzte */
function geldaussicht(p: Partie, s: Staat, fehlt: number): string {
  const imMonat = saldo(s.vormonat);
  return `${fuelle(WERKGELD.fehlt, { n: Math.ceil(fehlt) })} ${imMonat > 0 ? fuelle(WERKGELD.reicht, { monat: datum(monat(p) + Math.ceil(fehlt / imMonat)) }) : WERKGELD.nie}`;
}

/** Die drei Karten der Projektwahl. Leer, wenn gerade nichts zu wählen ist */
export function werkangebot(p: Partie): Werkangebot[] {
  const s = spieler(p), m = monat(p), rat = werkrat(p, s), witzig = darfScherzen(p, s);
  return werkwahlProblem(p, s) ? [] : WERKLISTE.map(was => {
    const w = werkwerte(was), platz = werkplatz(p, was), stadt = platz?.stadt ?? w.staedte[0], da = s.werke?.find(x => x.was === was)?.fertig, grund = werkProblem(p, s, was, platz), fehlt = w.rate + WERKREGEL.reserve - s.geld;
    return {
      was, steht: da === undefined ? null : datum(da), titel: fuelle(w.titel, { stadt }), ort: w.seite ? stadt : w.staedte.join(' nach '), satz: witzig ? w.satz : '', bringt: `${w.bringt} ${fuelle(WERKTEXTE.stolzDann, { n: WERKREGEL.stolz })}`, kosten: w.kostet, rate: w.rate, stoff: stufenstoff(p, was), fertig: datum(m + WERKREGEL.monate), vorDerWahl: m + WERKREGEL.monate < s.politik.wahl,
      grund: grund && platz && da === undefined && fehlt > 0 ? `${grund} ${geldaussicht(p, s, fehlt)}` : grund, rat: was === rat && !grund, guenstig: was === rat && !!grund, stimmen: witzig ? AMTLISTE.flatMap(amt => { const x = ministerVon(s, amt); return x ? [{ amt, person: x.wer, satz: w.stimmen[amt] }] : []; }) : [],
    };
  });
}

function werkbild(p: Partie, w: Grosswerk): Werkbild {
  const { bringt, rate, seite, stufen } = werkwerte(w.was), stufe = werkstufe(w), steht = w.fertig !== undefined, offen = steht && !w.redner && !p.frei, ruht = steht ? null : p.frei ? WERKTEXTE.frei : w.halt ? WERKTEXTE.halt : w.ruht ? WERKTEXTE.kasse : null;
  // Zu Beginn einer Stufe wartet der Bau auf ihr eigenes Material, danach auf das der nächsten.
  const rest = (STUFENMONATE - w.stand % STUFENMONATE) % STUFENMONATE, dann = stufe + (rest ? 1 : 0);
  const s = spieler(p), stolz = s.nachwirkung.find(x => x.werk === w.was && x.text === fuelle(WERKTEXTE.stolz, { werk: werktitel(w) }) && x.bis > monat(p));
  return {
    was: w.was, titel: werktitel(w), stadt: werkstadt(w), feld: w.feld, felder: quadrat(w.feld, seite), fortschritt: w.stand / WERKREGEL.monate, stufe, stufenname: stufen[Math.min(stufe, WERKREGEL.stufen - 1)], bezahlt: Math.round(w.bezahlt), rate,
    stolz: p.frei ? null : !steht ? fuelle(WERKTEXTE.stolzDann, { n: WERKREGEL.stolz }) : stolz ? fuelle(WERKTEXTE.stolzJetzt, { n: WERKREGEL.stolz, monat: datum(stolz.bis) }) : null,
    bringt, gilt: steht ? 1 : stufe >= WERKREGEL.halbAb ? 0.5 : 0, naechste: steht || p.frei || dann >= WERKREGEL.stufen ? null : { name: stufen[dann], ab: datum(monat(p) + rest + 1), stoff: stufenstoff(p, w.was) }, ruht, halt: !!w.halt,
    fertig: steht ? datum(w.fertig!) : ruht ? null : datum(monat(p) + WERKREGEL.monate - w.stand), einweihen: offen && !imKrieg(p), wartet: offen && imKrieg(p), redner: w.redner ?? null,
  };
}
/** Alle großen Werke, das älteste zuerst, für Karte und Auskunft */
export const werke = (p: Partie): Werkbild[] => (spieler(p).werke ?? []).map(w => werkbild(p, w));

/** null, solange kein Band hängt */
export function einweihung(p: Partie): Einweihung | null {
  const s = spieler(p), w = s.werke?.at(-1), x = ministerVon(s, 'wirtschaft');
  if (!w || w.fertig === undefined || w.redner || p.frei || imKrieg(p)) return null;
  const ort = imBezirk(s.bezirke[werkbezirk(p, w)].name), name = x ? MINISTER[x.wer].kurz : '', witzig = darfScherzen(p, s), n: Record<Redner, number> = { ich: WERKREGEL.ich, minister: 0, baustelle: WERKREGEL.baustelle.arbeiter ?? 0 }, witz = { ...EINWEIHUNG.witz, baustelle: EINWEIHUNG.baustelle[w.was] };
  return {
    was: w.was, titel: fuelle(EINWEIHUNG.titel, { werk: werktitel(w) }), warten: fuelle(EINWEIHUNG.warten, { monat: datum(bandfrist(p, w)) }),
    wahl: REDNERLISTE.filter(r => r !== 'minister' || x).map(r => ({
      redner: r, name: fuelle(EINWEIHUNG.wer[r], { name }), amt: r === 'minister' ? AEMTER.wirtschaft.name : '', person: r === 'minister' ? x!.wer : null,
      bringt: fuelle(EINWEIHUNG.bringt[r], { ort, n: n[r] }), danach: fuelle(EINWEIHUNG.danach[r], { name }), witz: witzig ? fuelle(witz[r], { name }) : '',
    })),
  };
}

/** Monat, in dem frühestens die nächste Division steht, oder null. Solange geschossen wird, kommt keine dazu. */
const naechsteDivision = (p: Partie, { wehr: w }: Staat): number | null => !w || w.halt || w.divisionen >= w.soll || p.frei || feldzugVon(p) ? null : Math.max(w.naechster, monat(p) + 1);
export function wehr(p: Partie): Wehransicht | null {
  const s = spieler(p), w = s.wehr, bringt = (w?.divisionen ?? 0) * WEHR.auftraege, naechster = naechsteDivision(p, s);
  if (!w) return null;
  const wartet = naechster !== null && w.naechster <= monat(p) ? divisionProblem(s) : null;
  return {
    form: w.form, divisionen: w.divisionen, soll: w.soll, naechste: naechster === null ? null : datum(naechster), wartet, kostet: wehrkosten(s) + bringt, bringt, westen: w.westen, feld: w.feld, halt: !!w.halt,
    aufbau: w.divisionen >= w.soll ? 'fertig' : p.frei ? 'schluss' : w.halt ? 'ruht' : feldzugVon(p) ? 'krieg' : wartet ? 'wartet' : 'laeuft',
  };
}
/** null, bevor vermessen ist, und wenn sich nirgends Platz fand. Kostet fast nichts. */
export function armeefeld(p: Partie): Armeefeld | null {
  const s = spieler(p), { wehr: w, amtszeit: a, profil, sportplatz } = s, feld = w ? w.feld : a?.vermessen ?? sportplatz ?? -1;
  if (feld < 0) return null;
  // Wer im Krieg alle Divisionen verliert, behält die Gebäude.
  return {
    steht: w ? 'kaserne' : !a || a.themen.find(t => t.was === 'armee')?.wahl === 1 ? 'sportplatz' : 'pfloecke', stadt: stadtBei(p, feld), feld, felder: quadrat(feld, 2), divisionen: w?.divisionen ?? 0, fahne: profil.flagge.farben,
    bau: w ? kasernenbau(p, s, w) : 1,
  };
}

/** Die Seiten im Geschichtsbuch, die älteste zuerst */
export const urteile = (p: Partie): Urteil[] => spieler(p).urteile ?? [];

/* ---------- Für die Zeitleiste ---------- */

/** Was die Amtszeit in den nächsten Monaten bringt: neue Wünsche, die nächste Baustufe und was am Werk auf dich wartet */
export function amtstermine(p: Partie): { art: 'wunsch' | 'werk' | 'armee' | 'versprechen'; wann: number; titel: string; text: string; feld: number; etwa: boolean }[] {
  const s = spieler(p), a = s.amtszeit, m = monat(p), w = laufendesWerk(s), letztes = s.werke?.at(-1);
  if (!a) return [];
  const liste: ReturnType<typeof amtstermine> = WUNSCHLISTE.map(was => ({ was, wann: a.erste + WUNSCH[was].ab })).filter(x => x.wann > m).map(({ was, wann }) => ({ art: 'wunsch', wann, titel: `Neuer Wunsch: ${WUNSCH[was].titel}`, text: [fuelle(WUNSCHZETTEL.erwartet, { was: WUNSCH[was].spaeter }), wunschkosten(p, s, was, 0) || WUNSCHZETTEL.fast, wunschkosten(p, s, was, 0) && WUNSCH[was].hilft].filter(Boolean).join(' '), feld: -1, etwa: false }));
  if (w && !w.halt && !w.ruht) { const stufe = werkstufe(w), name = werkwerte(w.was).stufen[stufe]; liste.push({ art: 'werk', wann: m + STUFENMONATE - w.stand % STUFENMONATE, titel: `${werktitel(w)}: ${name}`, text: `Stufe ${stufe + 1} von ${WERKREGEL.stufen} steht, wenn das Geld reicht.`, feld: w.feld, etwa: true }); }
  // Solange geschossen wird, weiß niemand, wann gefeiert wird. Danach steht der Monat fest.
  if (letztes?.fertig !== undefined && !letztes.redner && !feldzugVon(p)) liste.push({ art: 'werk', wann: Math.max(m, wiederRuhigAb(p)), titel: `Einweihung: ${werktitel(letztes)}`, text: WERKTEXTE.band, feld: letztes.feld, etwa: false });
  const division = naechsteDivision(p, s);
  if (division !== null) liste.push({ art: 'armee', wann: division, titel: `${s.wehr!.divisionen + 1}. Division`, text: `Wird aufgestellt, wenn ${WEHR.geld} Geld und ${WEHR.stahl} ${WAREN.stahl.name} da sind.`, feld: s.wehr!.feld, etwa: false });
  // Die Armeefrage kommt spätestens im zweiten Fenster. Wer nicht warten will, findet das Blatt schon vorher im Haushalt.
  const frage = a.erste + THEMENPLAN.fenster[1].ab + 1;
  if (armeeNeu(p, s) && frage > m) liste.push({ art: 'armee', wann: frage, titel: STREITTERMINE.armee[0], text: STREITTERMINE.armee[1], feld: -1, etwa: true });
  if (a.wort && a.wort.bis - m <= WORT.vorher) { const { was, bis, hielt } = a.wort; liste.push({ art: 'versprechen', wann: bis, titel: fuelle(WORT.termin[hielt ? 'hielt' : 'brach'], { titel: VERSPRECHEN[was].titel }), text: wortGilt(p, s, a.wort) ? WORT.steht : fuelle(hielt ? WORT.wackelt : WORT.offen, { text: VERSPRECHEN[was].text, n: Math.round(-kommtAn(s, WORT.vorbei.wert)) }), feld: -1, etwa: false }); }
  if (!werkwahlProblem(p, s)) liste.push({ art: 'werk', wann: m, titel: WERKTEXTE.termin, text: fuelle(WERKTEXTE.offen, { n: a.nr }), feld: -1, etwa: false });
  return liste;
}
