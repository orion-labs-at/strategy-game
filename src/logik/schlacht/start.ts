/* Wie ein Gefecht beginnt und was davon für das nächste bleibt. */
import { MORAL, type Ankunft, type Seite } from '../../werte/schlacht';
import { zufall } from '../zufall';
import { sehe } from './bewegung';
import { karteVon, viertelNr } from './feld';
import { neuerGeneral, plaeneFuer, planVon, uebernimm } from './plan';
import { grundstellung } from './stellung';
import type { Gefechtsauftrag, Schlacht, Stadtstand, Verband } from './typen';

/** Nummer der Form. Ältere gespeicherte Gefechte werden abgelehnt. */
export const SCHLACHTVERSION = 1;

export function neuerVerband(nr: number, seite: Seite, t: Ankunft): Verband {
  const staerke = t.staerke ?? 100, { x = 0, y = 0 } = t;
  return {
    nr, seite, art: t.art, name: t.name, x, y, vor: [x, y], blick: [0, seite ? -1 : 1], staerke, anfang: staerke, moral: t.moral ?? MORAL.start + seite * MORAL.boden, zustand: 'kaempft',
    befehl: 'halten', ziel: -1, weg: [], seit: 0, steht: 0, feuert: -1, schuss: -99, getroffen: -99, beschossen: -99, kessel: false, eigen: false,
  };
}
export function neueSchlacht(a: Gefechtsauftrag): Schlacht {
  const stadt = a.stadt ?? 'wien', m = karteVon({ stadt }), k: Schlacht = {
    version: SCHLACHTVERSION, stadt, startwert: a.startwert, zufall: a.startwert | 0, takt: 0, phase: 'aufstellung', verbaende: [], barrikaden: [], granaten: [], einstuerze: [],
    haeuser: a.stand?.haeuser.slice() ?? new Array<number>(m.haeuser.length).fill(0), schutt: a.stand?.schutt.slice() ?? [], bruecke: (a.stand?.bruecke ?? true) && !!m.plan.bruecke,
    anteil: [], besitzer: a.stand?.besitzer.slice() ?? m.plan.viertel.map(v => m.plan.seiten[0].haelt.includes(v.id) ? 0 : 1),
    gesehen: [[], []], generaele: [neuerGeneral(), neuerGeneral()], opfer: 0, buch: [{}, {}], meldungen: [], ...a.ohneZug && { ohneZug: a.ohneZug }, ...a.general && { general: a.general },
  };
  /* Auch im nächsten Gefecht in derselben Stadt hält am Anfang der Verteidiger, worum es geht. */
  k.besitzer[viertelNr(k, m.plan.ziel)] = 1;
  k.anteil = k.besitzer.map(b => b ? 0 : 100);
  for (const s of [0, 1] as const) {
    const truppen: readonly Ankunft[] = a.truppen?.[s] ?? m.plan.seiten[s].truppen;
    for (const t of truppen) k.verbaende.push(neuerVerband(k.verbaende.length, s, t));
    if (truppen.some(t => t.x === undefined || t.y === undefined)) grundstellung(k, s);
  }
  for (const s of [0, 1] as const) {
    const wurf = zufall(k);
    if (plaeneFuer(k, s).length) uebernimm(k, s, { wurf, fest: a.plaene?.[s] ?? (s === a.selbst ? plaeneFuer(k, s).find(n => planVon(k, n).vorschlag) : undefined) });
    k.generaele[s].an = s !== a.selbst;
  }
  sehe(k);
  return k;
}
/** Schäden und Viertel, wie sie jetzt sind. Als `stand` beginnt damit das nächste Gefecht in derselben Stadt. */
export const stadtstand = (k: Schlacht): Stadtstand => ({ haeuser: k.haeuser.slice(), schutt: k.schutt.slice(), bruecke: k.bruecke, besitzer: k.besitzer.slice() });

export const alsText = (k: Schlacht): string => JSON.stringify(k);
/** Liest ein gespeichertes Gefecht. Was nicht passt, wird abgelehnt statt geraten. */
export function ausText(text: string): Schlacht | null {
  try {
    const k = JSON.parse(text) as Schlacht;
    if (k?.version !== SCHLACHTVERSION || typeof k.stadt !== 'string') return null;
    const m = karteVon(k), muster = neueSchlacht({ startwert: 1, stadt: k.stadt }), listen = ['verbaende', 'barrikaden', 'granaten', 'einstuerze', 'schutt', 'meldungen'] as const;
    const passt = (Object.keys(muster) as (keyof Schlacht)[]).every(n => typeof k[n] === typeof muster[n]) && listen.every(n => Array.isArray(k[n])) && k.haeuser.length === m.haeuser.length && k.anteil.length === m.plan.viertel.length && k.besitzer.length === m.plan.viertel.length && k.gesehen.length === 2 && k.generaele.length === 2;
    return passt && k.verbaende.every((v, i) => v.nr === i && v.x >= 0 && v.x < m.breite && v.y >= 0 && v.y < m.hoehe && Array.isArray(v.weg)) ? k : null;
  } catch { return null; }
}
