import type { Entscheidung } from '../schnittstelle';
import { gleiche, h, nochMonate } from './buero/baustein';
import { folgenblock } from './buero/folgenblock';
import { klammer, passbild } from './buero/zeichnung';
import { druckwaechter } from './dom';
import type { Leitstand } from './leitstand';

const VORGANG: Record<Entscheidung['art'], string> = { ereignis: 'Vorgang', angebot: 'Angebot', ziel: 'Staatsziel', versprechen: 'Wahlkampf' };
/** So lange liegt die Akte nach dem Stempel noch da */
const STEMPEL_MS = 950;

/**
 * Fragen, die nur der Spieler beantworten kann, als Akte: Ereignisse, Angebote, Staatsziel, Versprechen. Das Spiel läuft weiter.
 * Von selbst erscheint sie nur über dem freien Land. Der Schreibtisch und der Knopf oben schlagen sie auch über einem Fenster auf.
 */
export class Entscheidungskarte {
  private readonly kasten = h('section', { class: 'akte', role: 'dialog', 'aria-label': 'Entscheidung', tabindex: -1, hidden: true });
  private readonly grund = h('div', { class: 'akte-grund', hidden: true, onclick: () => this.verschiebe() });
  private readonly marke = h('button', { class: 'offene-fragen', hidden: true, onclick: () => this.oeffne() });
  /** Auf später verschobene Fragen */
  private readonly spaeter = new Set<string>();
  /** Gezielt aufgeschlagen, bleibt auch über Büro und Weltkarte liegen */
  private gewaehlt: string | null = null;
  private zeigt: Entscheidung | null = null;
  private gestempelt: { wahl: number; bis: number } | null = null;
  /** Wer die Akte geholt hat, bekommt danach den Fokus zurück. */
  private rufer: Element | null = null;
  private stand = '';
  private fehler = '';
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.grund, this.kasten, this.marke);
    this.kasten.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.verschiebe(); } });
  }

  get offen(): boolean { return !this.kasten.hidden; }

  /** Schlägt eine offene Entscheidung auf, ohne Angabe die eiligste */
  oeffne(schluessel?: string): void {
    const alle = this.leitstand.spiel.entscheidungen(), e = alle.find(x => x.schluessel === schluessel) ?? alle[0];
    if (!e) return;
    if (!this.kasten.contains(document.activeElement)) this.rufer = document.activeElement;
    this.leitstand.waehleBau(null);
    this.leitstand.schalteKarte(false);
    this.spaeter.delete(e.schluessel);
    this.gewaehlt = e.schluessel;
    this.fehler = '';
    this.gestempelt = null;
    this.aktualisiere();
    this.kasten.focus({ preventScroll: true });
  }

  aktualisiere(): void {
    const jetzt = performance.now();
    if (this.gestempelt) { if (jetzt < this.gestempelt.bis) return; this.gestempelt = null; this.stand = ''; }
    if (this.gedrueckt()) return;
    const { spiel, lage, verdeckt, bauTyp, menue } = this.leitstand, alle = lage.ende ? [] : spiel.entscheidungen(), neu = alle.filter(e => !this.spaeter.has(e.schluessel));
    if (this.gewaehlt && (bauTyp || !alle.some(e => e.schluessel === this.gewaehlt))) this.gewaehlt = null;
    // Wer gerade baut oder in einem Fenster liest, wird nicht unterbrochen. Dann wartet die Frage oben als Knopf.
    const e = alle.find(x => x.schluessel === this.gewaehlt) ?? (verdeckt || bauTyp || menue.offen ? null : neu[0] ?? null), eilig = alle.some(x => x.in !== null && x.in <= 1);
    const stand = JSON.stringify([e, alle.length, eilig, this.fehler, verdeckt, this.leitstand.staat.offen]);
    if (stand === this.stand) return;
    this.stand = stand;
    this.zeigt = e;
    const hatteFokus = this.kasten.contains(document.activeElement);
    this.kasten.hidden = !e;
    this.grund.hidden = !e || !verdeckt;
    // Im Büro liegen die offenen Fragen als Depeschen auf dem Tisch.
    this.marke.hidden = !!e || !alle.length || this.leitstand.staat.offen;
    this.marke.classList.toggle('eilig', eilig);
    this.marke.textContent = alle.length === 1 ? `Offen: ${alle[0].titel}` : `${alle.length} offene Fragen`;
    if (e) this.zeichne(e, alle.length - 1);
    else if (hatteFokus) this.gibFokusZurueck();
  }

  private gibFokusZurueck(): void {
    const ziel = this.rufer;
    this.rufer = null;
    if (ziel instanceof HTMLElement && ziel.isConnected && ziel.offsetParent) ziel.focus({ preventScroll: true });
    else this.leitstand.wurzel.querySelector<HTMLElement>('.buero:not([hidden])')?.focus({ preventScroll: true });
  }

  private zeichne(e: Entscheidung, weitere: number): void {
    const gruppen = this.leitstand.spiel.politik().gruppen.map(g => g.name), knapp = e.in !== null && e.in <= 1, a = e.absender, s = this.gestempelt;
    gleiche(this.kasten, h('section', { class: `akte${s ? ' entschieden' : ''}`, role: 'dialog', 'aria-label': `Entscheidung: ${e.titel}`, tabindex: -1, 'data-art': e.art, 'data-antworten': e.wahlen.length },
      h('div', { class: 'akte-blatt', 'data-merk': e.schluessel },
        h('div', { class: 'akte-lasche', 'data-merk': 'lasche' }, h('span', {}, `${VORGANG[e.art]}, ${this.leitstand.lage.zeit.datum}`), h('b', { class: knapp ? 'knapp' : '' }, e.in === null ? 'Eilt nicht' : knapp ? `Eilt, ${nochMonate(e.in)}` : `Antwort: ${nochMonate(e.in)}`)),
        h('header', {},
          a && h('figure', {}, klammer(), passbild(a.name, a.amt, a.figur)),
          h('div', {}, a && h('p', { class: 'akte-von' }, h('strong', {}, a.name), `${a.amt}, ${a.ort}`), h('h2', {}, e.titel), h('p', {}, e.text))),
        e.ursache && h('p', { class: 'akte-notiz' }, e.ursache),
        e.erinnerung && h('p', { class: 'akte-notiz frueher' }, h('strong', {}, 'Aus der Akte: '), e.erinnerung),
        this.fehler && h('p', { class: 'nein', role: 'alert' }, this.fehler),
        h('div', { class: 'akte-antworten', 'data-merk': 'antworten' }, ...e.wahlen.map((w, i) => h('button', { 'data-merk': `w${i}`, class: s?.wahl === i ? 'gewaehlt' : '', disabled: !!w.grund || !!s, onclick: () => this.waehle(e, i) },
          h('strong', {}, w.name), h('span', { class: 'akte-satz' }, w.text), folgenblock(w.folgen, gruppen, 'Ohne Folgen.'), w.grund && h('span', { class: 'achtung' }, w.grund), s?.wahl === i && h('span', { class: 'akte-stempel', 'aria-hidden': 'true' }, 'Entschieden')))),
        h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'bu-verweis', 'data-merk': 'spaeter', disabled: !!s, onclick: () => this.verschiebe() }, 'Später entscheiden'),
          h('span', {}, s ? '' : `${e.in === null || e.art === 'angebot' ? '' : `Ohne Antwort gilt „${e.wahlen[0].name}“. `}${weitere === 1 ? 'Danach wartet noch eine Akte.' : weitere > 1 ? `Danach warten noch ${weitere} Akten.` : ''}`)))));
  }

  /** Legt die Akte weg. Sie wartet dann als Depesche und als Knopf oben. */
  verschiebe(): void {
    if (this.gestempelt || !this.zeigt) return;
    this.spaeter.add(this.zeigt.schluessel);
    this.gewaehlt = null;
    this.fehler = '';
    this.leitstand.zeigeAn();
  }

  /** Gilt sofort. Die Akte bleibt nur noch für den Stempel liegen. */
  private waehle(e: Entscheidung, i: number): void {
    const r = this.leitstand.spiel.befehl(e.wahlen[i].aktion);
    this.fehler = r.ok ? '' : r.grund;
    if (r.ok) {
      this.spaeter.delete(e.schluessel);
      this.gewaehlt = null;
      this.gestempelt = { wahl: i, bis: performance.now() + STEMPEL_MS };
      // Gesperrte Knöpfe verlieren den Fokus, deshalb nimmt ihn die Akte.
      this.kasten.focus({ preventScroll: true });
      this.zeichne(e, 0);
    }
    this.leitstand.zeigeAn();
  }
}
