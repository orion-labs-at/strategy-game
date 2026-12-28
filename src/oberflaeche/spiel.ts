import { Kamera } from '../ansicht/kamera';
import { Kartenbild } from '../ansicht/kartenbild';
import { fuehreAus, monat, neuePartie, neuland, pruefeBau, schritt, spalte, zeile, type Aktion, type Bauvorschau, type Ergebnis, type Neuland, type Partie } from '../logik';
import { gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { SPIELER } from '../werte/staaten';
import { AUTOSPEICHERN_MONATE, SCHRITT_SEKUNDEN, TEMPI } from '../werte/zeit';
import { Auskunft } from './auskunft';
import { Baumenue } from './baumenue';
import { Depeschen } from './depeschen';
import { richteEingabeEin } from './eingabe';
import { Kopfleiste } from './kopfleiste';
import { Menue } from './menue';
import { lade, speichere, type Platz } from './speicher';
import { Zeigertext } from './zeigertext';

/** Hält Partie, Zeit und Auswahl zusammen und verteilt sie an Karte und Anzeigen. */
export class Spiel {
  partie: Partie;
  tempo = 0;
  pausiert = false;
  bauTyp: GebaeudeTyp | null = null;
  auswahl = 0;
  /** Feld unter der Maus oder -1 */
  schwebt = -1;
  /** Mausposition über der Karte, sonst null */
  maus: { x: number; y: number } | null = null;
  vorschau: Bauvorschau | null = null;
  /** Nur beim Setzen eines Vorpostens */
  neuland: Neuland | null = null;
  readonly kamera = new Kamera();
  readonly bild: Kartenbild;
  /** Gedrückte Richtungstasten */
  readonly richtung = { x: 0, y: 0 };
  readonly menue: Menue;

  private rest = 0;
  private letzteZeit = 0;
  private naechsteAnzeige = 0;
  private vorschauFuer = '';
  private readonly ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly anzeigen: { aktualisiere(): void }[];
  private readonly zeigertext: Zeigertext;

  constructor(readonly leinwand: HTMLCanvasElement, readonly wurzel: HTMLElement) {
    this.bild = new Kartenbild(leinwand.getContext('2d', { alpha: false })!, this.kamera);
    this.partie = neuePartie(zufaelligerStartwert());
    this.menue = new Menue(this);
    this.zeigertext = new Zeigertext(this);
    this.anzeigen = [new Kopfleiste(this), new Baumenue(this), new Auskunft(this), new Depeschen(this)];
  }

  starte(): void {
    richteEingabeEin(this);
    this.zurHauptstadt();
    this.menue.oeffne('start');
    // Beim Schließen oder Wechseln der Seite geht nichts verloren.
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.partie.takt > 0) speichere('auto', this.partie); });
    requestAnimationFrame(t => { this.letzteZeit = t; this.bildlauf(t); });
  }

  /* ---------- Zeit ---------- */

  get laeuft(): boolean { return !this.pausiert && !this.menue.offen; }

  private bildlauf = (t: number): void => {
    const vergangen = Math.min(0.1, (t - this.letzteZeit) / 1000);
    this.letzteZeit = t;
    if (this.laeuft) {
      this.rest += vergangen * TEMPI[this.tempo];
      while (this.rest >= SCHRITT_SEKUNDEN) {
        this.rest -= SCHRITT_SEKUNDEN;
        const vorher = monat(this.partie);
        schritt(this.partie);
        const jetzt = monat(this.partie);
        if (jetzt !== vorher && jetzt % AUTOSPEICHERN_MONATE === 0) speichere('auto', this.partie);
      }
    }
    if (this.richtung.x || this.richtung.y) this.kamera.verschiebe(-this.richtung.x * 900 * vergangen, -this.richtung.y * 900 * vergangen);
    this.kamera.aktualisiere(vergangen, this.ruhig.matches);
    this.passeGroesseAn();
    this.sucheFeld();
    this.pruefeVorschau();
    this.bild.zeichne({
      partie: this.partie, rest: this.rest, uhr: this.ruhig.matches ? 2 : t / 1000,
      schwebt: this.schwebt, auswahl: this.auswahl, bauTyp: this.bauTyp, vorschau: this.vorschau, neuland: this.neuland?.felder ?? [],
    });
    this.zeigertext.aktualisiere();
    if (t >= this.naechsteAnzeige) this.zeigeAn(t);
    requestAnimationFrame(this.bildlauf);
  };

  /** In jedem Bild neu, denn auch die Karte kann sich unter der Maus bewegen. */
  sucheFeld(): void {
    this.schwebt = this.maus ? this.bild.feldUnter(this.maus.x, this.maus.y, this.partie, !!this.bauTyp) : -1;
  }

  /** Texte und Zahlen brauchen keine 60 Bilder pro Sekunde. */
  zeigeAn(t = performance.now()): void {
    this.naechsteAnzeige = t + 120;
    if (this.auswahl && !this.partie.gebaeude[this.auswahl]) this.auswahl = 0;
    for (const a of this.anzeigen) a.aktualisiere();
  }

  private passeGroesseAn(): void {
    const dichte = Math.min(2, window.devicePixelRatio || 1), l = this.leinwand, b = window.innerWidth, h = window.innerHeight;
    this.kamera.breite = b;
    this.kamera.hoehe = h;
    if (l.width !== Math.round(b * dichte) || l.height !== Math.round(h * dichte)) {
      l.width = Math.round(b * dichte);
      l.height = Math.round(h * dichte);
    }
  }

  setzeTempo(stufe: number): void {
    this.tempo = stufe;
    this.pausiert = false;
    this.zeigeAn();
  }

  schaltePause(): void {
    this.pausiert = !this.pausiert;
    this.zeigeAn();
  }

  /* ---------- Bauen und Auswählen ---------- */

  waehleBau(typ: GebaeudeTyp | null): void {
    this.bauTyp = this.bauTyp === typ ? null : typ;
    this.auswahl = 0;
    this.vorschauFuer = '';
    this.leinwand.classList.toggle('baut', !!this.bauTyp);
    this.zeigeAn();
  }

  waehle(nr: number): void {
    this.auswahl = nr;
    this.zeigeAn();
  }

  /** Rechnet die Vorschau nur neu, wenn sich Feld, Gebäude oder Lage geändert haben. */
  private pruefeVorschau(): void {
    const s = this.partie.staaten[SPIELER];
    const fuer = this.bauTyp && this.schwebt >= 0
      ? `${this.bauTyp}:${this.schwebt}:${this.partie.kartenstand}:${Math.floor(s.geld)}:${Object.values(s.vorrat).map(Math.floor)}` : '';
    if (fuer === this.vorschauFuer) return;
    this.vorschauFuer = fuer;
    this.vorschau = fuer ? pruefeBau(this.partie, SPIELER, this.bauTyp!, this.schwebt) : null;
    this.neuland = this.vorschau?.pfad && gebaeudeWerte(this.bauTyp!).gebiet ? neuland(this.partie, SPIELER, this.bauTyp!, this.schwebt) : null;
  }

  tue(aktion: Aktion): Ergebnis {
    const e = fuehreAus(this.partie, SPIELER, aktion);
    this.vorschauFuer = '';
    this.zeigeAn();
    return e;
  }

  klick(feld: number, weiterbauen: boolean): void {
    if (feld < 0) return;
    if (!this.bauTyp) {
      this.waehle(this.partie.bebaut[feld]);
      return;
    }
    const e = this.tue({ art: 'bauen', typ: this.bauTyp, feld });
    if (!e.ok) this.zeigertext.ruettle();
    else if (!weiterbauen) this.waehleBau(null);
  }

  zurHauptstadt(): void {
    const feld = this.partie.gebaeude[this.partie.staaten[SPIELER].sitz].feld;
    this.zeigeFeld(feld);
  }

  zeigeFeld(feld: number): void {
    this.kamera.springeZu(spalte(feld), zeile(feld));
  }

  /* ---------- Partie wechseln ---------- */

  private uebernimm(p: Partie): void {
    this.partie = p;
    this.rest = 0;
    this.auswahl = 0;
    this.bauTyp = null;
    this.leinwand.classList.remove('baut');
    this.vorschauFuer = '';
    this.vorschau = this.neuland = null;
    this.zurHauptstadt();
    this.zeigeAn();
  }

  neu(startwert: number): void {
    this.uebernimm(neuePartie(startwert));
    this.tempo = 0;
    this.pausiert = false;
  }

  /** Gibt einen Fehlertext zurück oder null. Geladene Partien starten in Pause. */
  ladePlatz(platz: Platz): string | null {
    const e = lade(platz);
    if (!e.ok) return e.grund;
    this.uebernimm(e.partie);
    this.pausiert = true;
    return null;
  }

  /** Klartext für Anzeigen */
  name(nr: number): string { return gebaeudeWerte(this.partie.gebaeude[nr].typ).name; }
}

export const zufaelligerStartwert = (): number => 1 + Math.floor(Math.random() * 999_999);
