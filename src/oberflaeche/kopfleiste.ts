import { TEMPI, WAREN, WARENLISTE } from '../schnittstelle';
import { el, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';

const zahl = (n: number): string => Math.floor(n + 1e-6).toLocaleString('de-DE');
const vorzeichen = (n: number): string => { const r = Math.round(n); return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : '±0'; };

/** Datum, Vorräte, Volk, Geld und Geschwindigkeit */
export class Kopfleiste {
  private datum = el('span', { class: 'datum' });
  private werte = new Map<string, { wert: HTMLElement; trend: HTMLElement; feld: HTMLElement }>();
  private tempo: HTMLButtonElement[];
  private pause: HTMLButtonElement;
  private staat: HTMLButtonElement;
  private anteil = el('b');
  private wahl = el('small');

  constructor(private leitstand: Leitstand) {
    this.pause = el('button', { class: 'taste', title: 'Pause (Leertaste)', 'aria-label': 'Pause', onclick: () => leitstand.schaltePause() }, el('i', { class: 'z-pause' }));
    this.tempo = TEMPI.map((t, i) => el('button', { class: 'taste', title: `Geschwindigkeit ${t}-fach (Taste ${i + 1})`, onclick: () => leitstand.setzeTempo(i) }, `${t}×`));
    this.staat = el('button', { class: 'taste staatsknopf', title: 'Volk, Parlament und Presse (P)', onclick: () => leitstand.schalteStaat() }, el('span', {}, 'Zustimmung'), this.anteil, this.wahl);
    const waren = el('div', { class: 'waren', role: 'group', 'aria-label': 'Vorräte' }, ...WARENLISTE.map(w => this.feld(w, WAREN[w].name, warenbild(w))));
    leitstand.wurzel.append(el('header', { class: 'kopf' },
      el('div', { class: 'staat' }, el('i', { class: 'wappen', style: `--farbe:${leitstand.lage.staat.farbe}` }), el('div', {}, el('strong', {}, leitstand.lage.staat.name), this.datum)),
      waren,
      el('div', { class: 'waren volk', role: 'group', 'aria-label': 'Staat' },
        this.feld('geld', 'Geld'), this.feld('einwohner', 'Einwohner'), this.feld('arbeit', 'Arbeit')),
      this.staat,
      el('div', { class: 'tempo', role: 'group', 'aria-label': 'Geschwindigkeit' }, this.pause, ...this.tempo),
      el('button', { class: 'taste breit', title: 'Lagekarte (M)', onclick: () => leitstand.schalteKarte() }, 'Karte'),
      el('button', { class: 'taste breit', title: 'Menü (Esc)', onclick: () => leitstand.menue.oeffne('pause') }, 'Menü'),
    ));
  }

  private feld(schluessel: string, name: string, bild?: HTMLElement): HTMLElement {
    const wert = el('b'), trend = el('small');
    const feld = el('div', { class: 'wert', tabindex: 0 }, bild ?? null, el('span', { class: 'name' }, name), wert, trend);
    this.werte.set(schluessel, { wert, trend, feld });
    return feld;
  }

  private zeige(schluessel: string, wert: string, trend: string, art: string, hinweis: string): void {
    const w = this.werte.get(schluessel)!;
    setze(w.wert, wert);
    setze(w.trend, trend);
    if (w.feld.dataset.art !== art) w.feld.dataset.art = art;
    if (w.feld.title !== hinweis) w.feld.title = hinweis;
  }

  aktualisiere(): void {
    const { zeit, staat: s } = this.leitstand.lage, v = s.vormonat;
    setze(this.datum, zeit.datum);
    for (const w of WARENLISTE) {
      const n = v.zu[w] - v.ab[w], knapp = w === 'nahrung' && (s.hunger > 0 || s.vorrat.nahrung + n * 3 < 0);
      this.zeige(w, zahl(s.vorrat[w]), vorzeichen(n), knapp ? 'schlecht' : Math.round(n) > 0 ? 'gut' : '',
        `${WAREN[w].name}: ${zahl(s.vorrat[w])} im Lager\nLetzter Monat: ${vorzeichen(v.zu[w])} geliefert, ${vorzeichen(-v.ab[w])} verbraucht${knapp ? '\nBald leer. Bau Bauernhöfe auf freiem Grasland.' : ''}`);
    }
    const saldo = v.geld;
    this.zeige('geld', zahl(s.geld), vorzeichen(saldo), saldo < -0.5 ? 'schlecht' : saldo > 0.5 ? 'gut' : '',
      `Letzter Monat:\nSteuern ${vorzeichen(v.steuern)}\nVerkauf von Gütern ${vorzeichen(v.verkauf)}\nUnterhalt ${vorzeichen(-v.unterhalt)}`);
    const platz = s.wohnraum, voll = s.einwohner >= platz - 0.5;
    this.zeige('einwohner', `${zahl(s.einwohner)} / ${platz}`, s.hunger > 0 ? 'Hunger' : voll ? 'alles voll' : 'Platz frei', s.hunger > 0 ? 'schlecht' : voll ? 'achtung' : 'gut',
      `${zahl(s.einwohner)} Einwohner, Platz für ${platz}.${voll ? '\nWohnhäuser schaffen Platz für mehr.' : ''}${s.hunger > 0 ? '\nHunger bremst die Arbeit und vertreibt Leute.' : ''}`);
    const kraefte = s.arbeitskraefte, jobs = s.stellen, quote = s.besetzung;
    this.zeige('arbeit', `${Math.min(jobs, kraefte)} / ${jobs}`, quote < 1 ? `nur ${Math.floor(quote * 100)} % besetzt` : `${kraefte - jobs} frei`, quote < 1 ? 'schlecht' : '',
      `${kraefte} Arbeitskräfte für ${jobs} Stellen.${quote < 1 ? '\nEs fehlen Leute, deshalb arbeiten alle Betriebe langsamer.' : ''}`);
    const pfeil = s.trend > 0.25 ? ' ▲' : s.trend < -0.25 ? ' ▼' : '';
    setze(this.anteil, `${Math.round(s.zustimmung)} %${pfeil}`);
    setze(this.wahl, s.unruhe === 'umsturz' ? 'Umsturz droht!' : s.unruhe === 'streik' ? 'Streik!' : s.wahlIn === 0 ? 'Wahl diesen Monat' : s.wahlIn === 1 ? 'Wahl in 1 Monat' : `Wahl in ${s.wahlIn} Monaten`);
    this.staat.dataset.art = s.unruhe || s.zustimmung < 45 ? 'schlecht' : s.zustimmung < 52 ? 'achtung' : 'gut';
    this.staat.setAttribute('aria-expanded', String(this.leitstand.staat.offen));
    this.pause.setAttribute('aria-pressed', String(zeit.pause));
    this.tempo.forEach((t, i) => t.setAttribute('aria-pressed', String(!zeit.pause && zeit.tempo === TEMPI[i])));
    document.body.classList.toggle('pausiert', zeit.pause);
  }
}
