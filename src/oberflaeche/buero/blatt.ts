import type { Befehl, Gesetz, Gruppe, PolitikAnsicht, Steuer } from '../../schnittstelle';
import type { Bueroblatt, Leitstand } from '../leitstand';
import type { Tendenz } from './tendenz';

/** Worauf ein Blatt gleich zeigen soll, wenn es von woanders aufgeschlagen wird */
export interface Ziel { bezirk?: number; gruppe?: Gruppe; gesetz?: Gesetz; stufe?: number; steuer?: Steuer; satz?: number; /** Nummer einer Zeitung */ ausgabe?: number }

/** Was jedes Blatt vom Büro bekommt */
export interface Buero {
  readonly leitstand: Leitstand;
  readonly tendenz: Tendenz;
  /** Stand dieses Durchgangs, einmal gelesen und für alle Teile gleich */
  readonly politik: PolitikAnsicht;
  /** Führt aus und meldet unten, was geschah oder warum es nicht ging */
  tue(b: Befehl, erfolg?: string): boolean;
  /** Fährt in einen Bezirk und erzählt danach, wie es war */
  besuche(bezirk: number, ort: string): void;
  /** Zeichnet sofort neu, etwa nach einer Auswahl */
  neu(): void;
  schlageAuf(blatt: Bueroblatt, ziel?: Ziel): void;
}
export interface Seite { zeige(): HTMLElement; ziele?(z: Ziel): void; /** Neue Partie: Auswahl und Entwürfe gelten nicht mehr */ vergiss?(): void }
