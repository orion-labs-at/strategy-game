/* Was dich die nächste Wahl kosten kann, so früh wie möglich gesagt. Nur Abfragen, hier ändert sich nichts. */
import { WUNSCH, WUNSCHLISTE, WUNSCHREGEL, type Wunsch } from '../werte/amtszeit';
import { GRUPPENLISTE, STIMMUNG, VERSPRECHEN, VERSPRECHEN_REGEL, WAHL, WAHLVERSPRECHEN, type Versprechen } from '../werte/politik';
import { fuelle, inMonaten, zitat } from '../werte/themen';
import { VORAUS, VORAUSTEXTE as T } from '../werte/rat';
import { je, klemme } from './felder';
import { monat } from './kennzahlen';
import { istErfuellt, versprechenStand } from './politik';
import { kommtAn, landesanteil, landesgruende, ursachen, wunschstand, type Landesgrund } from './stimmung';
import { stromsorge } from './strom';
import type { Partie, Staat } from './typen';
import { ganzeProzent, schlimmste, wahlaussicht } from './wahl';

/** Was ein Wunsch im ganzen Land kostet oder bringt, sobald er voll zählt und sich bis dahin nichts ändert */
export const wunschpreis = (p: Partie, s: Staat, was: Wunsch): number => GRUPPENLISTE.reduce((n, g) => n + landesanteil(s, g) * WUNSCH[was].wert[g] * dauerwert(p, s, was), 0);
/** Ein beschlossenes Gesetz zählt so, wie es sein wird, wenn es sich herumgesprochen hat. */
const dauerwert = (p: Partie, s: Staat, was: Wunsch): number => was === 'freizeit' ? WUNSCHREGEL.arbeitszeit[s.politik.gesetze.arbeitszeit] : wunschstand(p, s, was).wert;
/** Wie voll ein Wunsch in `n` Monaten zählt, 0 bis 1 */
const giltIn = (p: Partie, s: Staat, was: Wunsch, n: number): number => s.amtszeit ? klemme((monat(p) + n - s.amtszeit.erste - WUNSCH[was].ab) / WUNSCHREGEL.anlauf, 0, 1) : 0;

/**
 * Die Zustimmung in `n` Monaten, wenn alles so bleibt, wie es ist. Jubel und Ärger verklingen, angekündigte Wünsche zählen mit, und die Stimmung folgt ihren Ursachen.
 * `gruende`: was sie dann drückt, das Schlimmste zuerst.
 */
export function prognose(p: Partie, s: Staat, n: number, alle = ursachen(p, s)): { dann: number; gruende: Landesgrund[] } {
  const volk = s.bezirke.reduce((x, b) => x + b.einwohner, 0) || 1, bleibt = (1 - STIMMUNG.folge) ** n, mehr = je(GRUPPENLISTE, g => s.amtszeit ? WUNSCHLISTE.reduce((x, was) => x + WUNSCH[was].wert[g] * (dauerwert(p, s, was) * giltIn(p, s, was, n) - wunschstand(p, s, was).wert * giltIn(p, s, was, 0)), 0) : 0);
  let dann = 0;
  s.bezirke.forEach((b, i) => {
    for (const g of GRUPPENLISTE) {
      const jetzt = b.nachhall.reduce((x, h) => x + (h.wert[g] ?? 0), 0), ziel = STIMMUNG.grundwert + alle[i][g].reduce((x, u) => x + u.wert, 0) + mehr[g];
      const hallt = b.nachhall.reduce((x, h) => { const w = h.wert[g] ?? 0; return x + (h.gegner === 'vorwurf' ? w : w * (w > 0 ? STIMMUNG[h.antwort ? 'antwortGut' : 'nachhallGut'] : STIMMUNG[h.antwort ? 'antwortSchlecht' : 'nachhallSchlecht']) ** n); }, 0);
      dann += b.einwohner * b.anteile[g] / volk * klemme(ziel + (b.stimmung[g] - jetzt - ziel) * bleibt + hallt, 0, 100);
    }
  });
  const heute = landesgruende(p, s, alle).gruende, wuensche = s.amtszeit ? WUNSCHLISTE.map((was): Landesgrund => ({ text: WUNSCH[was].grund, zahl: wunschpreis(p, s, was) * giltIn(p, s, was, n), thema: WUNSCH[was].thema, hilft: WUNSCH[was].hilft, bezirk: 0 })) : [];
  return { dann, gruende: [...heute.filter(x => !wuensche.some(w => w.text === x.text)), ...wuensche].filter(x => x.zahl < 0).sort((a, b) => a.zahl - b.zahl) };
}

/** Ein Versprechen, das du nach heutigem Stand brichst, und was das bei allen kostet. null, wenn keines offen ist oder du es hältst */
export function offenesWort(p: Partie, s: Staat): { was: Versprechen; titel: string; in: number; bis: number; kostet: number } | null {
  const v = s.politik.versprechen;
  return !v || istErfuellt(p, s, v.was) ? null : { was: v.was, titel: VERSPRECHEN[v.was].titel, in: Math.max(0, v.bis - monat(p)), bis: v.bis, kostet: -Math.round(kommtAn(s, (v.wahl ? WAHLVERSPRECHEN : VERSPRECHEN_REGEL).gebrochen)) };
}

/** Woran es liegt: ein Versprechen, das du gerade brichst, ein Grund aus der Stimmung oder der Strom. `zahl` in Punkten Zustimmung */
export interface Wahlsorge { art: 'wort' | 'grund' | 'strom'; text: string; hilft: string; zahl: number; /** Geht es um einen Wunsch vom Wunschzettel, steht hier, um welchen */ wunsch: Wunsch | null }
const alsSorge = ({ text, hilft, zahl }: { text: string; hilft?: string; zahl: number }): Wahlsorge => { const wunsch = WUNSCHLISTE.find(w => WUNSCH[w].grund === text) ?? null; return { art: 'grund', text, hilft: wunsch ? WUNSCH[wunsch].hilft : hilft ?? '', zahl, wunsch }; };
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
  /** So viel Prozent sind es, wenn du dein Wort brichst oder alles so bleibt, sonst null. Steht nur da, wenn es dann nicht mehr reicht. */
  dann: number | null;
  text: string;
}
/** Im letzten Jahr steht er immer da, davor nur, wenn es nach heutigem Stand nicht reicht: nach dem ersten Wahlsieg von Anfang an, und wenn du dein Wort brichst. */
export function wahlstand(p: Partie, s: Staat): Wahlstand | null {
  const rest = s.politik.wahl - monat(p), nah = rest <= WAHL.rueckstandAb;
  if (p.frei) return null;
  const { anteil, beteiligung } = wahlaussicht(s), heute = ganzeProzent(anteil), fehlt = Math.max(0, WAHL.noetig - heute), mehr = heute - WAHL.noetig;
  const offen = offenesWort(p, s), wort = offen && offen.bis <= s.politik.wahl && offen.in <= VORAUS.wort ? offen : null, weit = Math.max(1, Math.min(rest, VORAUS.monate));
  const kommt = nah || s.amtszeit ? prognose(p, s, weit) : null, faellt = kommt && !fehlt && kommt.dann < WAHL.noetig - VORAUS.luft ? kommt : null;
  if (!nah && !wort && !(s.amtszeit && (fehlt || faellt))) return null;
  // Nur wenn die Beteiligung das Ergebnis wirklich dreht, braucht es eine Erklärung.
  const gedreht = !!beteiligung && anteil >= WAHL.noetig !== anteil - beteiligung.punkte >= WAHL.noetig, warum = gedreht ? fehlt ? 'viele deiner Anhänger bleiben zu Hause' : 'deine Anhänger gehen eher hin' : null;
  const gebrochen = wort ? ganzeProzent(anteil - wort.kostet) : heute, kippt = wort && !fehlt && gebrochen < WAHL.noetig, wann = wort?.in ? inMonaten(wort.in) : 'in diesem Monat';
  const stand = fehlt ? nah ? `Dir ${fehlt === 1 ? 'fehlt noch ein Punkt' : `fehlen noch ${fehlt} Punkte`} zum Wahlsieg.` : fuelle(T.frueh, { punkte: punkteText(fehlt) })
    : kippt ? fuelle(T.wort, { heute, titel: wort.titel, wann, dann: gebrochen })
    : faellt ? fuelle(nah ? T.faelltNah : T.faellt, { heute, n: weit, dann: ganzeProzent(faellt.dann) })
    : mehr ? `Heute würdest du gewinnen, mit ${mehr === 1 ? 'einem Punkt' : `${mehr} Punkten`} Vorsprung.` : 'Heute würdest du gerade so gewinnen.';
  // Wer gewinnen würde, hört trotzdem, wenn das Licht ausgeht.
  const dunkel = fehlt ? null : stromsorge(p, s.nr), lage = fehlt || dunkel ? landesgruende(p, s).gruende : [], schlimm = fehlt ? schlimmste(s, lage)[0] : undefined;
  const sorge = wort && (fehlt || kippt) && !(schlimm && -schlimm.zahl > wort.kostet) ? wortsorge(p, s, wort)
    : schlimm ? alsSorge(schlimm) : faellt?.gruende[0] ? alsSorge(faellt.gruende[0])
    : dunkel && dunkel.art !== 'imBau' ? { art: 'strom' as const, text: dunkel.text, hilft: dunkel.hilft, zahl: lage.find(x => x.text === dunkel.text)?.zahl ?? 0, wunsch: null } : null;
  const dazu = wort && fehlt ? ` ${fuelle(T.wortDazu, { titel: wort.titel, wann, n: fehlt + wort.kostet })}` : '';
  return { in: Math.max(0, rest), heute, noetig: WAHL.noetig, fehlt, knapp: !!beteiligung, warum, sorge, dann: kippt ? gebrochen : faellt ? ganzeProzent(faellt.dann) : null, text: `${stand}${beteiligung && !kippt && !faellt ? ` So knapp zählt, wer wählen geht${warum ? `, und ${warum}` : ''}.` : ''}${dazu}` };
}
const wortsorge = (p: Partie, s: Staat, w: NonNullable<ReturnType<typeof offenesWort>>): Wahlsorge => ({ art: 'wort', text: `Versprechen ${zitat(w.titel)}`, hilft: `${VERSPRECHEN[w.was].text} ${versprechenStand(p, s, w.was)}`, zahl: -w.kostet, wunsch: null });
/** „einen Punkt“, „4 Punkte“ */
export const punkteText = (n: number): string => Math.round(n) === 1 ? 'einen Punkt' : `${Math.round(n)} Punkte`;
