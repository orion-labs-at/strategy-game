/* Was dich die nächste Wahl kosten kann, so früh wie möglich gesagt. Nur Abfragen, hier ändert sich nichts. */
import { WUNSCH, WUNSCHLISTE, WUNSCHREGEL, type Wunsch } from '../werte/amtszeit';
import { HEIMAT } from '../werte/krieg';
import { GRUPPENLISTE, VERSPRECHEN, VERSPRECHEN_REGEL, WAHL, WAHLVERSPRECHEN, type Versprechen } from '../werte/politik';
import { fuelle, inMonaten, zitat, type Thema } from '../werte/themen';
import { VORAUS, VORAUSTEXTE as T } from '../werte/rat';
import { monat } from './kennzahlen';
import { feldzugVon } from './krieg';
import { istErfuellt, versprechenStand } from './politik';
import { fuehle, kommtAn, landesanteil, landesgruende, stoss, ursachen, wunschstand, type Landesgrund } from './stimmung';
import { stromsorge } from './strom';
import type { Partie, Staat } from './typen';
import { schritteProMonat } from './zeit';
import { ganzeProzent, schlimmste, wahlaussicht } from './wahl';

/** Was ein Wunsch im ganzen Land kostet oder bringt, sobald er voll zählt und sich bis dahin nichts ändert */
export const wunschpreis = (p: Partie, s: Staat, was: Wunsch): number => GRUPPENLISTE.reduce((n, g) => n + landesanteil(s, g) * WUNSCH[was].wert[g] * dauerwert(p, s, was), 0);
/** Ein beschlossenes Gesetz zählt so, wie es sein wird, wenn es sich herumgesprochen hat. */
const dauerwert = (p: Partie, s: Staat, was: Wunsch): number => was === 'freizeit' ? WUNSCHREGEL.arbeitszeit[s.politik.gesetze.arbeitszeit] : wunschstand(p, s, was).wert;

/** Ein Abzug von Stimmung und Nachhall, an dem sich die Monate ausprobieren lassen, ohne die Partie zu ändern */
const abzug = (s: Staat): Staat => ({ ...s, politik: { ...s.politik, verlauf: s.politik.verlauf.slice(-1), stimmung: { ...s.politik.stimmung }, gruende: { ...s.politik.gruende } }, bezirke: s.bezirke.map(b => ({ ...b, stimmung: { ...b.stimmung }, gruende: { ...b.gruende }, nachhall: b.nachhall.map(x => ({ ...x, wert: { ...x.wert } })) })) });
/**
 * Die Zustimmung nach `n` Monatsenden, wenn alles so bleibt, wie es ist. Sie rechnet mit denselben Regeln wie das Spiel: Jubel und Ärger verklingen, beschlossene Gesetze werden normal, angekündigte Wünsche zählen mit, und die Stimmung folgt ihren Ursachen.
 * `wort`: wie dein offenes Versprechen bis dahin ausgeht, null zählt es nicht mit. `gruende`: was die Stimmung dann drückt, das Schlimmste zuerst.
 */
export function prognose(p: Partie, s: Staat, n: number, wort: 'gehalten' | 'gebrochen' | null = null): { dann: number; gruende: Landesgrund[] } {
  const k = abzug(s), m = monat(p), v = s.politik.versprechen, laeuft = !!feldzugVon(p);
  // Kein Krieg dauert ewig: Nach einem halben Jahr rechnet sie wieder mit Frieden.
  const spaeter = (i: number): Partie => ({ ...p, takt: p.takt + i * schritteProMonat(p), ...(laeuft && i > HEIMAT.absehbar && { krieg: { ...p.krieg!, feldzug: undefined } }) });
  let alle = ursachen(p, s);
  for (let i = 1; i <= n; i++) {
    // Die Ursachen ändern sich langsam. Alle paar Monate neu nachsehen genügt.
    if (i % VORAUS.schritt === 1) alle = ursachen(spaeter(Math.min(n, i + 1)), k);
    if (wort && v && v.bis === m + i) stoss(k, `Versprechen ${wort}`, (v.wahl ? WAHLVERSPRECHEN : VERSPRECHEN_REGEL)[wort]);
    fuehle(p, k, alle);
    // Gebaut wird auch weiter.
    k.bezirke.forEach((b, j) => { b.aufbau = s.bezirke[j].aufbau; });
  }
  return { dann: k.politik.zustimmung, gruende: landesgruende(spaeter(n), k, alle).gruende.filter(x => x.zahl < 0).sort((a, b) => a.zahl - b.zahl) };
}

/** Ein Versprechen, das du nach heutigem Stand brichst, und was das bei allen kostet. null, wenn keines offen ist oder du es hältst */
export function offenesWort(p: Partie, s: Staat): { was: Versprechen; titel: string; in: number; bis: number; kostet: number } | null {
  const v = s.politik.versprechen;
  return !v || istErfuellt(p, s, v.was) ? null : { was: v.was, titel: VERSPRECHEN[v.was].titel, in: Math.max(0, v.bis - monat(p)), bis: v.bis, kostet: -Math.round(kommtAn(s, (v.wahl ? WAHLVERSPRECHEN : VERSPRECHEN_REGEL).gebrochen)) };
}

/** Woran es liegt: ein Versprechen, das du gerade brichst, ein Grund aus der Stimmung oder der Strom. `zahl` in Punkten Zustimmung */
export interface Wahlsorge { art: 'wort' | 'grund' | 'strom'; text: string; hilft: string; zahl: number; /** Geht es um einen Wunsch vom Wunschzettel, steht hier, um welchen */ wunsch: Wunsch | null; thema?: Thema }
const alsSorge = ({ text, hilft, zahl, thema }: { text: string; hilft?: string; zahl: number; thema?: Thema }): Wahlsorge => { const wunsch = WUNSCHLISTE.find(w => WUNSCH[w].grund === text) ?? null; return { art: 'grund', text, hilft: wunsch ? WUNSCH[wunsch].hilft : hilft ?? '', zahl, wunsch, ...(thema && { thema }) }; };
/** Was heute am meisten Zustimmung kostet, auch wenn es trotzdem reicht. null, solange nichts der Rede wert ist */
export function teuerster(p: Partie, s: Staat): Wahlsorge | null {
  const [x] = landesgruende(p, s).gruende.filter(y => y.zahl <= -VORAUS.grundAb);
  return x ? alsSorge(x) : null;
}

/** Wo du für die nächste Wahl stehst. null, solange sie weit weg ist und nichts dagegen spricht, oder wenn keine mehr kommt */
export interface Wahlstand {
  in: number; heute: number; noetig: number;
  /** Punkte bis zur Hälfte, 0 = heute würde es reichen */
  fehlt: number;
  /** So knapp, dass zählt, wer wählen geht */
  knapp: boolean;
  /** Warum es anders ausgeht, als die Stimmung vermuten lässt, sonst null */
  warum: string | null;
  /** Was gerade am meisten kostet, solange etwas fehlt oder zu fehlen droht */
  sorge: Wahlsorge | null;
  /** Was danach kommt, das Teuerste zuerst */
  weitere: Wahlsorge[];
  /** So viel Prozent sind es am Wahltag oder in einem Jahr, wenn alles so bleibt, sonst null. Steht nur da, wenn es heute reicht und dann nicht mehr. */
  dann: number | null;
  text: string;
}
/** Im letzten Jahr steht er immer da, davor nur, wenn es nach heutigem Stand nicht reicht: nach dem ersten Wahlsieg von Anfang an, und wenn du dein Wort brichst. */
export function wahlstand(p: Partie, s: Staat): Wahlstand | null {
  const m = monat(p), rest = s.politik.wahl - m, nah = rest <= WAHL.rueckstandAb;
  if (p.frei) return null;
  const { anteil, beteiligung } = wahlaussicht(s), heute = ganzeProzent(anteil), fehlt = Math.max(0, WAHL.noetig - heute), mehr = heute - WAHL.noetig;
  // Gezählt wird, bevor die Stimmung im Monat der Wahl weiterzieht. Im letzten Monat gilt deshalb, was heute gilt.
  const v = s.politik.versprechen, n = nah ? Math.max(0, rest - 1) : VORAUS.monate, rechne = n > 0 && (nah || !!s.amtszeit);
  const offen = offenesWort(p, s), wort = offen && offen.bis <= s.politik.wahl && offen.in <= VORAUS.wort ? offen : null, haelt = v && !offen && v.bis <= m + n ? VERSPRECHEN[v.was].titel : null;
  const kommt = rechne ? prognose(p, s, n, haelt ? 'gehalten' : wort ? 'gebrochen' : null) : null, dann = kommt ? ganzeProzent(kommt.dann) : wort ? ganzeProzent(anteil - wort.kostet) : heute, faellt = !fehlt && (kommt?.dann ?? dann) < WAHL.noetig - VORAUS.luft;
  if (!nah && !wort && !(s.amtszeit && (fehlt || faellt))) return null;
  // Nur wenn die Beteiligung das Ergebnis wirklich dreht, braucht es eine Erklärung.
  const gedreht = !!beteiligung && anteil >= WAHL.noetig !== anteil - beteiligung.punkte >= WAHL.noetig, warum = gedreht ? fehlt ? 'viele deiner Anhänger bleiben zu Hause' : 'deine Anhänger gehen eher hin' : null;
  const wo = nah ? T.wahltag : T.jahr, stand = fehlt ? nah ? `Dir ${fehlt === 1 ? 'fehlt noch ein Punkt' : `fehlen noch ${fehlt} Punkte`} zum Wahlsieg.` : fuelle(fehlt === 1 ? T.fruehEins : T.frueh, { n: fehlt })
    : faellt ? fuelle(T.heute, { heute }) : mehr ? `Heute würdest du gewinnen, mit ${mehr === 1 ? 'einem Punkt' : `${mehr} Punkten`} Vorsprung.` : 'Heute würdest du gerade so gewinnen.';
  // Ein Rückstand allein sagt nicht, wohin es geht. Deshalb steht daneben, was daraus wird.
  const weiter = wort ? fuelle(T.wort, { titel: wort.titel, wann: wort.in ? inMonaten(wort.in) : 'in diesem Monat', wo, dann, halte: kommt ? ganzeProzent(prognose(p, s, n, 'gehalten').dann) : heute })
    : haelt && kommt ? fuelle(T.haelt, { titel: haelt, wo, dann }) : kommt && (faellt || fehlt && Math.abs(dann - heute) >= VORAUS.luft) ? fuelle(dann < WAHL.noetig ? T.bleibt : T.reicht, { wo, dann }) : '';
  // Wer gewinnen würde, hört trotzdem, wenn das Licht ausgeht.
  const dunkel = fehlt ? null : stromsorge(p, s.nr), lage = fehlt || dunkel ? landesgruende(p, s).gruende : [], schlimme = fehlt ? schlimmste(s, lage) : [], [schlimm] = schlimme, gruende = kommt?.gruende.filter(x => x.text !== 'Versprechen gebrochen') ?? [], [grund] = gruende;
  const sorge = wort && (fehlt || faellt) && !(schlimm && -schlimm.zahl > wort.kostet) ? wortsorge(p, s, wort)
    : schlimm ? alsSorge(schlimm) : faellt && grund ? alsSorge(grund)
    : dunkel && dunkel.art !== 'imBau' ? { art: 'strom' as const, text: dunkel.text, hilft: dunkel.hilft, zahl: lage.find(x => x.text === dunkel.text)?.zahl ?? 0, wunsch: null } : null;
  const weitere = sorge?.art === 'grund' ? (schlimm ? schlimme : gruende).slice(1).filter(x => x.zahl <= -VORAUS.grundAb).map(alsSorge) : [];
  return { in: Math.max(0, rest), heute, noetig: WAHL.noetig, fehlt, knapp: !!beteiligung, warum, sorge, weitere, dann: faellt ? dann : null, text: `${stand}${beteiligung && !faellt ? ` So knapp zählt, wer wählen geht${warum ? `, und ${warum}` : ''}.` : ''}${weiter && ` ${weiter}`}` };
}
const wortsorge = (p: Partie, s: Staat, w: NonNullable<ReturnType<typeof offenesWort>>): Wahlsorge => ({ art: 'wort', text: `Versprechen ${zitat(w.titel)}`, hilft: `${VERSPRECHEN[w.was].text} ${versprechenStand(p, s, w.was)}`, zahl: -w.kostet, wunsch: null });
/** „einen Punkt“, „4 Punkte“ */
