import { besprechung, schlussbericht, stadtzustand, type Frage } from '../../schlachtsicht';
import { h, type Kind } from '../buero/baustein';
import type { Gefecht } from './gefecht';
import { generalname } from './rat';
import { malePlan } from './skizze';
import { BESPRECHUNG, SCHLUSS } from './texte';

/** Ein neues Blatt nimmt so lange keinen Klick an. Sonst gibt der zweite Klick eines Doppelklicks gleich die Antwort. */
const SCHONFRIST_MS = 600;
const fuelle = (text: string, werte: Record<string, string | number>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => String(werte[k]));

/** Schriftstücke über dem Gefecht: Lagebesprechung, Frage am Wendepunkt und Manöverbericht. Solange eines offen ist, steht alles. */
export class Blatt {
  private readonly dialog = h('dialog', { class: 'gdecke' });
  private frischBis = 0;
  private zu = true;

  constructor(private readonly g: Gefecht) {
    this.dialog.addEventListener('cancel', e => e.preventDefault());
    // Beim zweiten Esc schließt der Browser auch gegen den Willen der Seite.
    this.dialog.addEventListener('close', () => { if (!this.zu) this.dialog.showModal(); });
    this.dialog.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
    this.dialog.addEventListener('click', e => { if (performance.now() < this.frischBis) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
    g.wurzel.append(this.dialog);
  }
  get offen(): boolean { return !this.zu; }
  schliesse(): void { this.zu = true; this.dialog.close(); }

  /** `fokus`: Knopf, auf dem die Eingabetaste liegt. Ohne ihn liegt sie auf der Überschrift, und niemand bestätigt blind. */
  private lege(titel: string, inhalt: HTMLElement, fokus = 'h1'): void {
    this.zu = false;
    this.dialog.setAttribute('aria-label', titel);
    this.dialog.replaceChildren(inhalt);
    if (!this.dialog.open) this.dialog.showModal();
    this.frischBis = performance.now() + SCHONFRIST_MS;
    inhalt.querySelector<HTMLElement>(fokus)?.focus({ preventScroll: true });
    inhalt.scrollTop = 0;
  }

  zeigeBesprechung(): void {
    const { g } = this, { lauf } = g, { k, wir, stadt } = lauf, b = besprechung(k, wir), skizze = h('canvas', { role: 'img', 'aria-label': `${BESPRECHUNG.plan}: ${b.plan.schritte.map(s => s[0]).join(' ')}` });
    malePlan(skizze, stadt, wir, b.plan, lauf.eigene().map(v => ({ art: v.art, name: v.name, ort: v.lage })), stadtzustand(k, wir));
    this.lege(BESPRECHUNG.akte, h('section', { class: 'papier gblatt' },
      h('figure', {}, skizze, h('figcaption', {}, wir ? BESPRECHUNG.halten : BESPRECHUNG.legende)),
      h('div', { class: 'gtext' }, h('small', { class: 'kopfzeile' }, BESPRECHUNG.akte), h('h1', { tabindex: -1 }, b.titel), h('p', {}, b.text),
        h('h2', {}, `${BESPRECHUNG.plan}: ${b.plan.name}`), h('ol', {}, ...b.plan.schritte.map(([fett, dann]) => h('li', {}, h('b', {}, fett), ` ${dann}`))),
        b.plaene.length > 1 && h('div', { class: 'reihe plaene', role: 'group', 'aria-label': BESPRECHUNG.andere }, h('small', {}, BESPRECHUNG.andere), ...b.plaene.map(p => h('button', { class: 'taste', 'aria-pressed': String(p.id === b.plan.id), onclick: () => { lauf.nimmPlan(p.id); this.zeigeBesprechung(); this.frischBis = 0; this.dialog.querySelector<HTMLElement>('.plaene [aria-pressed="true"]')?.focus(); } }, p.name))),
        h('p', { class: 'merke' }, h('b', {}, BESPRECHUNG.merke), ` ${b.merke}`),
        h('div', { class: 'reihe unten' }, h('button', { class: 'taste haupt', onclick: () => g.stelleAuf() }, BESPRECHUNG.weiter), h('button', { class: 'taste', onclick: () => g.lassMachen() }, BESPRECHUNG.allein), h('button', { class: 'verweis', onclick: () => g.verlasse() }, g.einsatz?.worte.zurueck ?? BESPRECHUNG.zurueck)), g.einsatz && h('p', { class: 'zaehlt' }, g.einsatz.worte.los))), '.haupt');
  }

  zeigeFrage(f: Frage): void {
    this.lege(f.titel, h('section', { class: 'papier gblatt schmal frage' }, h('h1', { tabindex: -1 }, f.titel), h('p', {}, f.text),
      h('div', { class: 'antworten' }, ...f.antworten.map(a => h('button', { class: 'taste gross', onclick: () => this.g.antworte(a.ja) }, a.name, h('small', {}, a.folge))))));
  }

  zeigeAuswertung(): void {
    const { g } = this, b = schlussbericht(g.lauf.k, g.lauf.wir), w = g.einsatz?.worte;
    if (!b) return;
    const zeile = (name: string, [du, er]: readonly Kind[]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, du), h('td', {}, er)), von = (i: 0 | 1): string => fuelle(SCHLUSS.von, { n: b.gewichen[i], alle: b.verbaende[i] });
    /* Wer den General hat machen lassen, soll seinen Sieg nicht für den eigenen halten. */
    const anteil = g.lauf.gefuehrt / (b.sekunden || 1), fuehrte = anteil < 0.1 ? null : fuelle(anteil > 0.9 ? SCHLUSS.general : SCHLUSS.beide, { g: generalname(g.lauf), m: Math.max(1, Math.round(g.lauf.gefuehrt / 60)), alle: Math.round(b.sekunden / 60) });
    this.lege(b.titel, h('section', { class: 'papier gblatt schmal' },
      h('small', { class: 'kopfzeile' }, fuelle(w ? SCHLUSS.einsatz : SCHLUSS.akte, { m: Math.floor(b.sekunden / 60), s: String(b.sekunden % 60).padStart(2, '0') })), h('h1', { tabindex: -1 }, b.titel), h('p', {}, b.satz), fuehrte && h('p', {}, fuehrte),
      b.gruende.length ? h('h2', {}, SCHLUSS.warum) : null, b.gruende.length ? h('ol', { class: 'gruende' }, ...b.gruende.map(x => h('li', {}, h('b', {}, x.titel), ` ${x.satz}`))) : null,
      h('table', {}, h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, SCHLUSS.du), h('th', { scope: 'col' }, SCHLUSS.gegner))), h('tbody', {}, zeile(SCHLUSS.ausgefallen, b.ausgefallen.map(String)), zeile(SCHLUSS.gefangen, b.gefangen.map(String)), zeile(SCHLUSS.gewichen, [von(0), von(1)]))),
      h('p', { class: 'ernst' }, h('b', {}, SCHLUSS.preis), ` ${b.preis.saetze.join(' ')}`),
      w && h('p', { class: 'aufderkarte' }, h('b', {}, w.karte), ` ${w.folge(b.gewonnen)}`),
      h('div', { class: 'reihe unten' }, ...w ? [h('button', { class: 'taste haupt', onclick: () => g.verlasse() }, w.zurueck)] : [h('button', { class: 'taste haupt', onclick: () => g.nochmal() }, SCHLUSS.nochmal), h('button', { class: 'taste', onclick: () => g.nochmal(true) }, SCHLUSS.tauschen), h('button', { class: 'taste', onclick: () => g.verlasse() }, SCHLUSS.menue)])), w ? '.haupt' : 'h1');
  }
}
