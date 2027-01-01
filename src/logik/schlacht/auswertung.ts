/* Nach dem Gefecht: Zahlen und die zwei Gründe, die den Ausschlag gaben. Liest nur, ändert nichts. */
import { ANLASS, ARTILLERIE, SCHLACHT, TRUPPEN, UEBLICH, type Posten, type Seite } from '../../werte/schlacht';
import { GRUENDE } from '../../werte/schlachttexte';
import { karteVon, viertelNr } from './feld';
import { andere, sekunde, stufe, takte } from './lage';
import type { Ende, Schlacht, Verband } from './typen';

/** `id` steht in GRUENDE. `punkte`: wie weit der Posten über dem Üblichen lag */
export interface Grund { id: string; punkte: number }
export interface Auswertung {
  sieger: Seite; durch: Ende; sekunden: number; gruende: Grund[];
  /** Leute je Seite. Wer gefangen ist, zählt nicht als ausgefallen. */
  ausgefallen: [number, number]; gefangen: [number, number];
  /** Verbände, die nicht mehr kämpfen, also geflohen, gefangen oder aufgerieben, und Verbände insgesamt */
  gewichen: [number, number]; verbaende: [number, number];
  ruinen: number; beschaedigt: number; opfer: number;
}
export function werteAus(k: Schlacht): Auswertung | null {
  if (!k.ausgang) return null;
  const { sieger, durch } = k.ausgang, von = (s: Seite): Verband[] => k.verbaende.filter(v => v.seite === s), stufen = k.haeuser.map(stufe);
  const paar = (f: (l: Verband[]) => number): [number, number] => [Math.round(f(von(0))), Math.round(f(von(1)))], leute = (l: Verband[], f: (v: Verband) => number): number => l.reduce((n, v) => n + f(v) * TRUPPEN[v.art].leute, 0);
  return {
    sieger, durch, sekunden: sekunde(k), gruende: durch === 'aufgabe' ? [] : gruendeFuer(k, sieger),
    ausgefallen: paar(l => leute(l, v => v.anfang - (v.zustand === 'aufgerieben' ? 0 : v.staerke))), gefangen: paar(l => leute(l, v => v.zustand === 'ergeben' ? v.staerke : 0)),
    gewichen: paar(l => l.filter(v => v.zustand !== 'kaempft' && v.zustand !== 'weicht').length), verbaende: paar(l => l.length),
    ruinen: stufen.filter(n => n === 2).length, beschaedigt: stufen.filter(n => n === 1).length, opfer: Math.round(k.opfer),
  };
}
/** Den Ausschlag gibt, was dem Sieger mehr oder dem Verlierer weniger gebracht hat als in einem durchschnittlichen Gefecht. */
function gruendeFuer(k: Schlacht, sieger: Seite): Grund[] {
  const verlierer = andere(sieger), texte = GRUENDE[sieger], liste: Grund[] = [], dazu = (id: string, punkte: number): void => { if (texte[id]) liste.push({ id, punkte }); };
  const rohre = k.verbaende.some(v => v.seite === verlierer && v.art === 'artillerie'), schossViel = k.verbaende.reduce((n, v) => v.seite === verlierer ? n + (v.salven ?? 0) : n, 0) * ARTILLERIE.pause >= ANLASS.feuer;
  for (const p of Object.keys(UEBLICH) as Posten[]) {
    dazu(p, (k.buch[sieger][p] ?? 0) - UEBLICH[p][sieger]);
    if (p !== 'entsatz' || k.wende?.art === 'entsatz') dazu(p !== 'artillerie' ? `ohne ${p}` : !rohre ? 'ohne rohre' : schossViel ? 'vorbei' : 'ohne artillerie', UEBLICH[p][verlierer] - (k.buch[verlierer][p] ?? 0));
  }
  const ziel = viertelNr(k, karteVon(k).plan.ziel), drin = k.meldungen.find(e => e.was === 'gewinnt' && e.viertel === ziel && e.wer === 0);
  if (k.ausgang!.durch === 'zeit') dazu(drin && drin.takt < takte(SCHLACHT.dauer * ANLASS.frueh) ? 'drin' : 'zeit', ANLASS.zeit * (drin || k.anteil[ziel] ? 1 : ANLASS.nieDort));
  if (!k.bruecke && k.wende?.art === 'sprengung') dazu('gesprengt', ANLASS.gesprengt);
  if (k.wende?.art === 'keinZug' || !k.wende && !k.ohneZug && k.besitzer[viertelNr(k, karteVon(k).plan.gleis.viertel)] === 0) dazu('keinZug', ANLASS.keinZug);
  liste.sort((a, b) => b.punkte - a.punkte || (a.id < b.id ? -1 : 1));
  /* Zwei Sätze zum selben Posten sagen dasselbe. Der zweite Grund kommt aus einem anderen. */
  const stamm = (g: Grund): string => g.id === 'keinZug' ? 'entsatz' : g.id === 'vorbei' || g.id === 'ohne rohre' ? 'artillerie' : g.id === 'gesprengt' ? 'bruecke' : g.id.replace('ohne ', ''), erster = liste[0];
  return [erster, liste.find(g => stamm(g) !== stamm(erster))!];
}
