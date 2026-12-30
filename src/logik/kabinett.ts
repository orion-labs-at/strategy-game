import { STILLISTE, type Stadtstil } from '../werte/innenstadt';
import { ABGABEN, AEMTER, AMTLISTE, KRAFT, MINISTER, MINISTERLISTE, ministerwerte, MITREDENLISTE, REGLER, RICHTLINIEN, RICHTLINIENREGEL, TREUE, type Abgabe, type Amt, type Aufgabe, type MinisterNr, type Mitreden, type Richtlinie } from '../werte/kabinett';
import { notiere } from './chronik';
import { gibAus } from './haushalt';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { drucke } from './presse';
import { stoss } from './stimmung';
import { STAEDTE } from './szenario';
import { kabinettAnlegen, kabinettVon, ministerVon, nameVon, trageEin } from './treue';
import type { Aktion, Ergebnis, Partie, Staat } from './typen';

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const OK: Ergebnis = { ok: true };
const LEER = 'Der Stuhl ist schon leer.';

/* ---------- Einstellen und entlassen ---------- */

/** Wer schon hier saß, kommt erst nach der nächsten Wahl wieder. */
const istFort = (s: Staat, wer: MinisterNr): boolean => kabinettVon(s).fort.some(f => f.wer === wer && f.monat >= (s.politik.letzteWahl?.monat ?? 0));
/** Wer sich um diesen Stuhl bewirbt. Reine Abfrage */
export const bewerber = (s: Staat, amt: Amt): MinisterNr[] => MINISTERLISTE.filter(wer => MINISTER[wer].amt === amt && ministerVon(s, amt)?.wer !== wer && !istFort(s, wer));

export function ernennungsProblem(s: Staat, amt: Amt, wer: MinisterNr): string | null {
  if (!AMTLISTE.includes(amt) || !Object.hasOwn(MINISTER, wer)) return 'Diese Person gibt es nicht.';
  if (ministerVon(s, amt)) return 'Auf diesem Stuhl sitzt schon jemand.';
  if (MINISTER[wer].amt !== amt) return `${MINISTER[wer].kurz} bewirbt sich um ein anderes Amt.`;
  return istFort(s, wer) ? `${MINISTER[wer].kurz} kommt nicht zurück.` : null;
}

export function ernenne(p: Partie, s: Staat, amt: Amt, wer: MinisterNr): Ergebnis {
  const grund = ernennungsProblem(s, amt, wer), m = monat(p), erster = !s.kabinett;
  if (grund) return nein(grund);
  const k = kabinettAnlegen(s), w = ministerwerte(wer);
  k.stuehle[amt] = {
    wer, seit: m, abgabe: REGLER[k.mitreden].neu, treue: w.treue, gruende: [], kraft: p.takt ? 0 : KRAFT.ersterTag, getan: 0, richtlinien: [], aufgabe: null, aufgabeAb: m, fertig: {}, frage: null, nein: [], erfolg: m, niederlagen: 0, klamm: 0, umgeworfen: [],
    ...(w.bedingung.art === 'gewinnsteuer' && { satz: s.steuern.gewinn }), ...(w.geheimnis.art === 'notgroschen' && { dose: 0 }),
  };
  trageEin(p, s, amt, { art: 'person', text: `${w.ganz} übernimmt: ${AEMTER[amt].name}.` });
  notiere(p, s, `${w.ganz} übernimmt im Kabinett ${AEMTER[amt].name}.`, 'wende');
  // Ein alter Stand lief bis hierher ohne Regler. Ab jetzt gilt „Normal“, und das soll niemanden überraschen.
  if (erster && p.takt) melde(p, s.nr, 'Ab jetzt landen nur noch die großen Fragen bei dir. Wie viele es sind, stellst du in den Einstellungen ein.', 'info');
  return OK;
}

export interface Entlassungsfolgen { /** Punkte im ganzen Land */ stimmung: number; /** Dazu, weil jemand Ehrgeiziges woanders weiterredet */ gegenseite: number; aufgabe: Aufgabe | null }
/** Was eine Entlassung heute kostet. Dieselbe Rechnung steht vor dem Klick da. */
export function entlassungsfolgen(p: Partie, s: Staat, amt: Amt): Entlassungsfolgen | null {
  const x = ministerVon(s, amt), { stimmung } = TREUE;
  return x && { stimmung: monat(p) - x.seit < TREUE.kurz ? stimmung.entlassungKurz : stimmung.entlassung, gegenseite: ministerwerte(x.wer).ehrgeiz >= TREUE.ehrgeizAb ? stimmung.gegenseite : 0, aufgabe: x.aufgabe?.was ?? null };
}

export function entlasse(p: Partie, s: Staat, amt: Amt): Ergebnis {
  const f = entlassungsfolgen(p, s, amt);
  if (!f) return nein(LEER);
  stoss(s, 'Entlassung im Kabinett', f.stimmung + f.gegenseite);
  verlasse(p, s, amt, 'entlassen');
  return OK;
}
/** Der Stuhl wird leer. Was in der Dose lag, gehört wieder allen, und eine angekündigte Akte landet bei dir. */
function verlasse(p: Partie, s: Staat, amt: Amt, warum: 'entlassen' | 'ruecktritt'): void {
  const k = s.kabinett!, x = k.stuehle[amt]!, { ganz, kurz } = ministerwerte(x.wer);
  if (x.dose) gibAus(s, 'entscheidungen', -x.dose);
  trageEin(p, s, amt, { art: 'person', text: warum === 'entlassen' ? `${kurz} ist entlassen.` : `${kurz} wirft hin.` });
  delete k.stuehle[amt];
  if (k.akte?.an === amt) k.akte.an = 'dir';
  k.fort.push({ wer: x.wer, amt, monat: monat(p), warum });
  drucke(p, s, warum === 'entlassen' ? 'ministerEntlassen' : 'ministerRuecktritt', -1, { ganz, kurz });
}

/* ---------- Regeln für die Zusammenarbeit ---------- */

export function setzeAbgabe(s: Staat, amt: Amt, wie: Abgabe): Ergebnis {
  const x = ministerVon(s, amt);
  if (!x) return nein(LEER);
  if (!ABGABEN.includes(wie)) return nein('Diese Stufe gibt es nicht.');
  x.abgabe = wie;
  if (wie !== 'fragMich') x.frage = null;
  return OK;
}

export function setzeRichtlinie(s: Staat, amt: Amt, was: Richtlinie, an: boolean): Ergebnis {
  const x = ministerVon(s, amt);
  if (!x) return nein(LEER);
  if (!Object.hasOwn(RICHTLINIEN, was) || RICHTLINIEN[was].amt !== amt) return nein('Diese Richtlinie gibt es hier nicht.');
  const rest = x.richtlinien.filter(r => r !== was);
  if (an && rest.length >= RICHTLINIENREGEL.hoechstens) return nein('Drei Richtlinien sind genug.');
  x.richtlinien = an ? [...rest, was] : rest;
  return OK;
}

export function redeMit(s: Staat, wie: Mitreden): Ergebnis {
  if (!MITREDENLISTE.includes(wie)) return nein('Diese Stufe gibt es nicht.');
  kabinettAnlegen(s).mitreden = wie;
  return OK;
}

export function regleStaedte(s: Staat, stil: Stadtstil | 'frei' | 'selbst'): Ergebnis {
  if (stil !== 'frei' && stil !== 'selbst' && !STILLISTE.includes(stil)) return nein('Diese Möglichkeit gibt es nicht.');
  kabinettAnlegen(s).staedte.stil = stil;
  return OK;
}
export function behalteStadt(s: Staat, stadt: string, an: boolean): Ergebnis {
  if (!STAEDTE.some(x => x.name === stadt)) return nein('Diese Stadt gibt es nicht.');
  const { staedte } = kabinettAnlegen(s), rest = staedte.behalten.filter(x => x !== stadt);
  staedte.behalten = an ? [...rest, stadt] : rest;
  return OK;
}

/* ---------- Aufgaben, Fragen, Akten ---------- */

export function gibAuftrag(_p: Partie, s: Staat, amt: Amt, was: Aufgabe | null, _bezirk?: number): Ergebnis {
  const x = ministerVon(s, amt);
  if (!x) return nein(LEER);
  return was === null ? OK : nein(`${nameVon(x)} richtet noch den Schreibtisch ein.`);
}
export function beantworteMinister(_p: Partie, s: Staat, amt: Amt, _ja: boolean, _tue: (a: Aktion) => Ergebnis): Ergebnis {
  return nein(ministerVon(s, amt) ? 'Darüber ist schon entschieden.' : LEER);
}
export function verteileAkte(_p: Partie, _s: Staat, _an: 'dir' | 'minister'): Ergebnis { return nein('Darüber ist schon entschieden.'); }
