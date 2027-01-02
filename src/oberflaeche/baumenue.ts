import { WAREN, type Bauangebot, type GebaeudeTyp, type Mengen, type Ware } from '../schnittstelle';
import { echte, el, gebaeudebild, setze, warenbild } from './dom';
import { KETTEN, kettensatz } from './ketten';
import type { Leitstand } from './leitstand';
import { zeichen, type Zeichen } from './zeichen';

const GRUPPENBILD: Record<string, Zeichen> = { 'Wohnen und Lager': 'haus', Nahrung: 'versorgung', Rohstoffe: 'schaufel', Industrie: 'arbeit', Strom: 'strom' };
interface Karte { knopf: HTMLButtonElement; angebot: Bauangebot; kosten: { feld: HTMLElement; ware: Ware | 'geld'; menge: number }[]; fuss: HTMLElement; kein: string | null }

/** „Es fehlen 3 Holz und 20 Geld.“ Leer, wenn alles da ist */
export function wasFehlt(kosten: Mengen, geld: number, staat: { vorrat: Readonly<Record<Ware, number>>; geld: number }): string {
  const fehlt = (Object.entries(kosten) as [Ware, number][]).filter(([w, n]) => staat.vorrat[w] < n).map(([w, n]) => `${Math.ceil(n - staat.vorrat[w])} ${WAREN[w].name}`);
  if (staat.geld < geld) fehlt.push(`${Math.ceil(geld - staat.geld)} Geld`);
  return fehlt.length ? `Es ${fehlt.length === 1 && fehlt[0].startsWith('1 ') ? 'fehlt' : 'fehlen'} ${fehlt.length > 1 ? `${fehlt.slice(0, -1).join(', ')} und ${fehlt.at(-1)}` : fehlt[0]}` : '';
}

/** Karteikasten unten in der Mitte: fünf Reiter mit Gebäuden, davor der Knopf für die Trümmer */
export class Baumenue {
  private readonly karten = new Map<GebaeudeTyp, Karte>();
  private readonly hinweis = el('div', { class: 'bauhinweis papier', role: 'status', hidden: true });
  private readonly register = el('div', { class: 'register', role: 'tablist', 'aria-label': 'Was willst du bauen?' });
  private readonly fach = el('div', { class: 'fach', role: 'tabpanel' });
  private readonly truemmer: HTMLButtonElement;
  private readonly ruinen = el('b');
  private gruppen = new Map<string, Bauangebot[]>();
  private gruppe = '';
  private bildfarbe = '';
  private fuer: Leitstand['angebot'] | null = null;
  private schwebt: GebaeudeTyp | null = null;
  private gezeigt = '';
  private bauTyp: GebaeudeTyp | null = null;

  constructor(private readonly leitstand: Leitstand) {
    this.truemmer = el('button', { class: 'truemmer', title: 'Zeigt die nächste Ruine (R). Räumen bringt Stein und etwas Stahl.', onclick: () => { leitstand.naechsteRuine(); } }, zeichen('schaufel', 20), el('span', {}, 'Trümmer räumen'), this.ruinen);
    leitstand.wurzel.append(el('nav', { class: 'bau', 'aria-label': 'Bauen' }, this.hinweis, el('div', { class: 'kasten' }, this.truemmer, this.register), this.fach));
    this.register.addEventListener('keydown', e => {
      const namen = [...this.gruppen.keys()], um = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!um) return;
      e.preventDefault(); e.stopPropagation();
      this.oeffne(namen[(namen.indexOf(this.gruppe) + um + namen.length) % namen.length]);
      this.register.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    });
  }

  private richteEin(): void {
    const { leitstand } = this;
    this.fuer = leitstand.angebot;
    this.gruppen = new Map();
    this.karten.clear();
    for (const b of this.fuer.values()) { this.gruppen.set(b.gruppe, [...this.gruppen.get(b.gruppe) ?? [], b]); this.karten.set(b.typ, this.karte(b)); }
    this.gezeigt = '';
    this.oeffne(this.gruppen.has(this.gruppe) ? this.gruppe : [...this.gruppen.keys()][0]);
  }

  private oeffne(gruppe: string): void {
    this.gruppe = gruppe;
    this.schwebt = null;
    this.register.replaceChildren(...[...this.gruppen.keys()].map(g => el('button', { role: 'tab', 'aria-selected': String(g === gruppe), tabindex: g === gruppe ? 0 : -1, onclick: () => { if (this.leitstand.stimmung) this.leitstand.schalteStimmung(false); this.oeffne(g); } }, zeichen(GRUPPENBILD[g] ?? 'bau', 17), el('span', {}, this.titel(g)))));
    this.fach.setAttribute('aria-label', gruppe);
    const hier = this.gruppen.get(gruppe)!;
    // Bei wenigen Gebäuden ist Platz für ganze Sätze.
    this.fach.classList.toggle('weit', hier.length < 4);
    this.fach.replaceChildren(...hier.map(b => this.karten.get(b.typ)!.knopf));
    this.aktualisiere();
  }

  /** In `land` gibt es kein Lager zu bauen. Dann soll der Reiter auch keins versprechen. */
  private titel(gruppe: string): string { return this.gruppen.get(gruppe)!.every(b => b.typ === 'wohnhaus') ? 'Wohnen' : gruppe; }

  private karte(w: Bauangebot): Karte {
    const { typ } = w, fuss = el('span', { class: 'fuss' }), k = KETTEN[typ];
    const bild = (x: Ware | 'strom') => x === 'strom' ? zeichen('strom', 15) : warenbild(x, 15);
    // Macht ein Gesetz das Bauen billiger, steht der alte Preis durchgestrichen daneben.
    const sonst = (alt: number | undefined, jetzt: number) => alt && alt !== jetzt ? el('s', {}, String(alt)) : null;
    const kosten = [
      ...(Object.entries(w.kosten) as [Ware, number][]).map(([ware, menge]) => ({ feld: el('span', {}, warenbild(ware, 16), sonst(w.sonst?.kosten[ware], menge), String(menge)), ware, menge })),
      { feld: el('span', {}, el('i', { class: 'muenze' }), sonst(w.sonst?.geld, w.geld), String(w.geld)), ware: 'geld' as const, menge: w.geld },
    ];
    const knopf = el('button', { class: 'karte', onclick: () => this.leitstand.waehleBau(typ) }, gebaeudebild(typ), el('strong', {}, w.name), el('span', { class: 'kosten' }, ...kosten.map(x => x.feld)), fuss, el('span', { class: 'satz' }, w.beschreibung));
    if (k) fuss.append(...echte([...(k.braucht ?? []).map(bild), k.braucht ? el('i', { class: 'pfeil' }, '→') : null, k.liefert ? bild(k.liefert) : null]));
    const zeige = (an: boolean) => { this.schwebt = an ? typ : this.schwebt === typ ? null : this.schwebt; this.zeigeHinweis(); };
    knopf.addEventListener('pointerenter', () => zeige(true)); knopf.addEventListener('pointerleave', () => zeige(false));
    knopf.addEventListener('focus', () => { if (knopf.matches(':focus-visible')) zeige(true); }); knopf.addEventListener('blur', () => zeige(false));
    return { knopf, angebot: w, kosten, fuss, kein: this.leitstand.spiel.bauplaetze(typ).length ? null : 'Hier gibt es keinen Platz dafür' };
  }

  aktualisiere(): void {
    const { leitstand } = this, { bauTyp, lage: { staat, gebaeude } } = leitstand;
    if (this.fuer !== leitstand.angebot) { this.richteEin(); return; }
    if (this.bildfarbe !== leitstand.bildfarbe) {
      if (this.bildfarbe) for (const [t, { knopf }] of this.karten) knopf.querySelector('.gebaeudebild')!.replaceWith(gebaeudebild(t));
      this.bildfarbe = leitstand.bildfarbe;
    }
    // Wählt der Berater ein Gebäude, springt der Kasten zu seinem Reiter.
    if (bauTyp !== this.bauTyp) { this.bauTyp = bauTyp; const g = bauTyp && leitstand.angebot.get(bauTyp)!.gruppe; if (g && g !== this.gruppe) { this.oeffne(g); return; } }
    const ruinen = gebaeude.filter(g => g.typ === 'ruine').length;
    this.truemmer.hidden = !leitstand.imLand;
    this.truemmer.disabled = !ruinen;
    setze(this.ruinen, String(ruinen));
    for (const { typ } of this.gruppen.get(this.gruppe)!) {
      const { knopf, angebot, kosten, kein } = this.karten.get(typ)!, fehlt = kein ?? wasFehlt(angebot.kosten, angebot.geld, staat);
      knopf.setAttribute('aria-pressed', String(typ === bauTyp));
      for (const k of kosten) k.feld.classList.toggle('fehlt', (k.ware === 'geld' ? staat.geld : staat.vorrat[k.ware]) < k.menge);
      knopf.classList.toggle('zu-teuer', !!fehlt);
      if (knopf.dataset.fehlt !== fehlt) { knopf.dataset.fehlt = fehlt; knopf.setAttribute('aria-label', [`${angebot.name}.`, kettensatz(typ), `${fehlt || 'Bezahlbar'}.`].filter(Boolean).join(' ')); }
    }
    this.zeigeHinweis();
  }

  private zeigeHinweis(): void {
    const typ = this.schwebt ?? this.leitstand.bauTyp, k = typ && this.karten.get(typ), fehlt = k ? k.kein ?? wasFehlt(k.angebot.kosten, k.angebot.geld, this.leitstand.lage.staat) : '', baut = !!typ && typ === this.leitstand.bauTyp;
    const stand = `${typ}|${fehlt}|${baut}`;
    if (stand === this.gezeigt) return;
    this.gezeigt = stand;
    this.hinweis.hidden = !k;
    if (!k) return;
    const { name, beschreibung, bauzeit, hinweise } = k.angebot, kette = kettensatz(typ);
    this.hinweis.replaceChildren(...echte([
      el('p', {}, el('strong', {}, name), kette ? el('b', {}, kette) : null, el('span', { class: 'leise' }, `Bauzeit ${bauzeit} Sekunden`)),
      el('p', {}, beschreibung), ...hinweise.map(x => el('p', { class: x.gut ? 'ja' : 'achtung' }, x.text)), fehlt ? el('p', { class: 'nein' }, `${fehlt}.`) : null,
      baut ? el('p', { class: 'tun' }, 'Klick auf ein grünes Feld. Umschalttaste: mehrere bauen. Rechtsklick: abbrechen.') : null]));
  }
}
