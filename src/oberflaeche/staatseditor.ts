import { FLAGGENFARBEN, MUSTER, pruefeProfil, staatsauswahl, STAERKEN, STAERKENLISTE, STAERKEREGEL, staerkewirkung, ZEICHEN, type Muster, type Offen, type Profil, type Zeichen } from '../schnittstelle';
import { echte, el, flaggenbild } from './dom';

const FARBNAMEN = ['Blau', 'Dunkelblau', 'Dunkelrot', 'Rot', 'Orange', 'Gold', 'Grün', 'Türkis', 'Violett', 'Rosa', 'Schwarz', 'Creme'];

/** Wahl des Landes und, wer mag, eigener Name, eigene Flagge und eigene Stärken */
export class Staatseditor {
  readonly auswahl = staatsauswahl();
  profil: Profil = structuredClone(this.auswahl[0].profil);
  /** Aufgeklappt, wenn der Spieler selbst gestalten will */
  private eigen = false;
  /** Welche der drei Flaggenfarben gerade gewählt wird */
  private platz = 0;
  readonly kasten = el('div', { class: 'staatseditor' });

  constructor(private readonly geaendert: () => void) { this.male(); }

  get problem(): string | null { return pruefeProfil(this.profil); }
  private get frei(): number { return STAERKEREGEL.punkte - STAERKENLISTE.reduce((n, k) => n + this.profil.staerken[k], 0); }

  private nimm(land: Offen): void { this.profil = structuredClone(this.auswahl.find(a => a.land === land)!.profil); this.male(); }

  private male(): void {
    const w = this.auswahl.find(a => a.land === this.profil.land)!, { flagge, staerken } = this.profil, fokus = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    const text = (name: string, feld: 'name' | 'fuehrung', laenge: number) => el('label', {}, name, el('input', { type: 'text', maxlength: laenge, value: this.profil[feld], autocomplete: 'off', oninput: (e: InputEvent) => { this.profil[feld] = (e.target as HTMLInputElement).value; this.geaendert(); } }));
    const tausche = (n: Partial<Profil['flagge']>) => { delete flagge.ton; Object.assign(flagge, n); this.profil.farbe = this.leitfarbe(); this.male(); };
    this.kasten.replaceChildren(
      el('div', { class: 'laenderwahl', role: 'group', 'aria-label': 'Land' }, ...this.auswahl.map(a => el('button', { type: 'button', class: 'land', 'aria-pressed': String(a.land === w.land), 'data-merk': `l-${a.land}`, onclick: () => this.nimm(a.land) },
        flaggenbild(a.land === w.land ? flagge : a.profil.flagge, 52), el('strong', {}, a.profil.name), el('span', {}, a.groesse)))),
      el('div', { class: 'landblatt' },
        el('div', { class: 'landkopf' }, flaggenbild(flagge, 132), el('div', {}, el('h2', {}, this.profil.name || 'Ohne Namen'), el('p', { class: 'leise' }, `${w.lage}, ${w.regionen} Regionen. ${w.rat}.`), el('p', {}, w.beschreibung))),
        ...echte(this.eigen ? [
          el('div', { class: 'felder' }, text('Name des Staates', 'name', 18), text('Wer regiert', 'fuehrung', 32)),
          el('div', { class: 'felder' },
            el('div', {}, el('h3', {}, 'Flagge'),
              el('div', { class: 'flaggenwahl', role: 'group', 'aria-label': 'Muster' }, ...(Object.keys(MUSTER) as Muster[]).map(m => el('button', { type: 'button', title: MUSTER[m], 'aria-label': MUSTER[m], 'aria-pressed': String(flagge.muster === m), 'data-merk': `m-${m}`, onclick: () => tausche({ muster: m }) }, flaggenbild({ ...flagge, muster: m, zeichen: 'keins' }, 36)))),
              el('div', { class: 'flaggenwahl', role: 'group', 'aria-label': 'Zeichen' }, ...(Object.keys(ZEICHEN) as Zeichen[]).map(z => el('button', { type: 'button', title: ZEICHEN[z], 'aria-label': `Zeichen ${ZEICHEN[z]}`, 'aria-pressed': String(flagge.zeichen === z), 'data-merk': `z-${z}`, onclick: () => tausche({ zeichen: z }) }, flaggenbild({ muster: 'rand', farben: ['#f4ecd8', '#f4ecd8', '#2b2a24'], zeichen: z }, 30)))),
              el('div', { class: 'farbplaetze' }, ...flagge.farben.map((f, i) => el('button', { type: 'button', class: 'farbplatz', style: `--farbe:${f}`, 'aria-pressed': String(this.platz === i), 'data-merk': `f-${i}`, onclick: () => { this.platz = i; this.male(); } }, `Farbe ${i + 1}`))),
              el('div', { class: 'farben', role: 'group', 'aria-label': `Farbe ${this.platz + 1}` }, ...FLAGGENFARBEN.map((f, i) => el('button', { type: 'button', style: `--farbe:${f}`, title: FARBNAMEN[i], 'aria-label': FARBNAMEN[i], 'aria-pressed': String(flagge.farben[this.platz] === f), 'data-merk': `c-${i}`, onclick: () => { const farben = [...flagge.farben] as Profil['flagge']['farben']; farben[this.platz] = f; tausche({ farben }); } })))),
            el('div', {}, el('h3', {}, 'Stärken ', el('span', { class: this.frei < 0 ? 'nein' : 'leise' }, this.frei === 0 ? 'alle Punkte verteilt' : this.frei === 1 ? 'noch 1 Punkt frei' : `noch ${this.frei} Punkte frei`)),
              ...STAERKENLISTE.map(k => {
                const n = staerken[k], schritt = (um: number, zeichen: string, name: string) => el('button', { type: 'button', class: 'taste rund', disabled: um > 0 ? n >= STAERKEREGEL.hoechstens || this.frei <= 0 : n <= 0, 'aria-label': `${STAERKEN[k].name} ${name}`, 'data-merk': `s-${k}-${um}`, onclick: () => { staerken[k] += um; this.male(); } }, zeichen);
                return el('div', { class: 'staerke', title: STAERKEN[k].text }, el('span', {}, el('strong', {}, STAERKEN[k].name), el('small', { class: 'leise' }, STAERKEN[k].text)), schritt(-1, '−', 'senken'),
                  el('span', { class: 'kaestchen' }, ...[1, 2, 3, 4].map(i => el('i', { class: i <= n ? 'an' : '' }))), schritt(1, '+', 'erhöhen'), el('small', { class: n > STAERKEREGEL.mittel ? 'ja' : n < STAERKEREGEL.mittel ? 'nein' : 'leise' }, staerkewirkung(k, n)));
              }))),
          el('button', { type: 'button', class: 'verweis', 'data-merk': 'zurueck', onclick: () => this.nimm(w.land) }, 'Alles wieder wie vorgesehen'),
        ] : [
          el('ul', { class: 'folgen' }, ...STAERKENLISTE.filter(k => staerken[k] !== STAERKEREGEL.mittel).map(k => el('li', { class: staerken[k] > STAERKEREGEL.mittel ? 'ja' : 'nein' }, `${STAERKEN[k].name} ${staerkewirkung(k, staerken[k])}`)), STAERKENLISTE.every(k => staerken[k] === STAERKEREGEL.mittel) ? el('li', {}, 'In allem ausgewogen') : null),
          el('button', { type: 'button', class: 'taste', 'data-merk': 'eigen', onclick: () => { this.eigen = true; this.male(); } }, 'Name, Flagge und Stärken ändern'),
        ])));
    if (fokus) this.kasten.querySelector<HTMLElement>(`[data-merk="${fokus}"]`)?.focus();
    this.geaendert();
  }

  /** Auf der Karte trägt das Land die kräftigste Farbe seiner Flagge. */
  private leitfarbe(): string {
    const satt = (f: string) => { const n = parseInt(f.slice(1), 16), k = [n >> 16, (n >> 8) & 255, n & 255]; return Math.max(...k) - Math.min(...k); };
    return [...this.profil.flagge.farben].sort((a, b) => satt(b) - satt(a))[0];
  }
}
