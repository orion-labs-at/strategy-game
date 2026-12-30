/* Der Krieg in der Partie: Er hängt den Feldzug ein, bezahlt ihn und hält fest, was er gekostet hat. */
import type { Feldzug, Feldzugbefehl, Friede } from './feldzug';
import type { Ergebnis, Partie } from './typen';

export type Kurs = 'fordern' | 'reden' | 'zahlen';
/** Der Streit vor dem Krieg */
export interface Vorlauf { groll: number; stufe: 'ruhe' | 'spannung' | 'mobil' | 'ultimatum'; /** Monat, seit dem die Stufe gilt */ seit: number; ab: number; seine: number; reserve: 0 | 2; stark: number; kurs: Kurs; gruende: Record<string, number>; frage?: 'zwischenland' | 'mobil' | 'ultimatum' }
/** Was vom Krieg bleibt. `gefallen` und `zivil` in Menschen */
export interface Kriegsende { friede: Friede | null; /** Übergabe ohne Schuss oder Zollvertrag */ ohne?: 'uebergabe' | 'zollvertrag'; monat: number; dauer: number; gefallen: [number, number]; zivil: number; kosten: number; zoll: { geld: number; bis: number } | null; heimkehrer: { monat: number; leute: number }[]; gelesen: boolean }
export interface Krieg { vorlauf?: Vorlauf; feldzug?: Feldzug; /** Kriegskasse: sparsam, normal, alles */ kasse: 0 | 1 | 2; ende?: Kriegsende }
export type Kriegsbefehl = Feldzugbefehl | { art: 'kurs'; kurs: Kurs } | { art: 'kasse'; stufe: 0 | 1 | 2 } | { art: 'mobil'; wahl: 'reserve' | 'beobachten' | 'nachgeben' } | { art: 'ultimatum'; wahl: 'vertrag' | 'ablehnen' } | { art: 'gelesen' };

export function fuehreKrieg(_p: Partie, _b: Kriegsbefehl): Ergebnis { return { ok: false, grund: 'Es ist kein Krieg.' }; }
