import { datum, VERTRAG, WAREN, WARENLISTE, type Dossier, type Vertragsentwurf, type Ware, type Weltansicht, type Weltstaat } from '../schnittstelle';
import { el, flaggenbild, warenbild } from './dom';
import { preis } from './handelsblatt';
import type { Leitstand } from './leitstand';
import { monate, zahl1, type Weltfenster } from './weltfenster';

const NS = 'http://www.w3.org/2000/svg';
const waren = (liste: readonly Ware[]): Node => liste.length ? el('span', { class: 'warenreihe' }, ...liste.map(w => el('span', {}, warenbild(w, 17), WAREN[w].name))) : document.createTextNode('nichts Bestimmtes');

/** Rangliste mit Dossier, Vertragsentwurf und Staatsziel */
export class Staatenblatt {
  staat = 0;
  /** Vertrag, den der Spieler gerade selbst aufsetzt. Der Preis steht als Vielfaches des Marktpreises. */
  private entwurf: { richtung: 'kaufen' | 'verkaufen'; ware: Ware; menge: number; faktor: number } | null = null;
  private meldung = '';

  constructor(private readonly leitstand: Leitstand, private readonly fenster: Weltfenster) {}

  vergiss(): void { this.staat = 0; this.entwurf = null; this.meldung = ''; }
  daten(nr = this.staat): unknown { return [nr, this.leitstand.spiel.dossier(nr), this.entwurf, this.meldung, this.entwurf && this.leitstand.spiel.pruefeVertrag(this.alsVertrag(nr))]; }

  baue(welt: Weltansicht): HTMLElement {
    const best = Math.max(...welt.staaten.map(s => s.punkte), 1);
    return el('div', { class: 'zwei staaten' },
      el('div', {}, el('h2', {}, 'Die stärksten Länder der Welt'), el('p', { class: 'leise' }, 'Punkte gibt es für Wirtschaftskraft, Ansehen, Einwohner und ausgebaute Regionen.'),
        el('ol', { class: 'rangliste' }, ...welt.staaten.map(s => el('li', {}, el('button', { class: `rang${s.eigen ? ' eigen' : ''}`, 'aria-pressed': String(s.nr === this.staat), 'data-merk': `s-${s.nr}`, onclick: () => { this.staat = s.nr; this.entwurf = null; this.meldung = ''; this.fenster.fehler = ''; this.fenster.neu(); } },
          el('b', {}, `${s.platz}.`), flaggenbild(s.flagge, 40), el('div', {}, el('strong', {}, s.name), el('span', { class: 'messer' }, el('i', { style: `width:${(s.punkte / best * 100).toFixed(1)}%;background:${s.farbe}` }))),
          el('span', { class: 'punkte' }, el('b', {}, String(Math.round(s.punkte))), el('small', { class: s.trend > 0.02 ? 'ja' : s.trend < -0.02 ? 'nein' : 'leise' }, trend(s))), el('small', { class: 'bez' }, s.eigen ? 'dein Land' : s.beziehungstext)))))),
      el('div', { class: 'dossier' }, ...this.dossier(this.leitstand.spiel.dossier(this.staat), true)));
  }

  /** Fürs Seitenfeld der Karte */
  kurz(nr: number): (Node | null)[] { return this.dossier(this.leitstand.spiel.dossier(nr), false); }

  private dossier(d: Dossier, lang: boolean): (Node | null)[] {
    const zeile = (name: string, wert: Node | string) => el('div', {}, el('dt', {}, name), el('dd', {}, wert));
    return [
      el('header', { class: 'staatskopf' }, flaggenbild(d.flagge, 72), el('div', {}, el('h2', {}, d.name), el('p', { class: 'leise' }, d.fuehrung), el('p', {}, `Platz ${d.platz}${d.eigen ? '' : `, Verhältnis zu dir: ${d.beziehungstext} (${Math.round(d.beziehung)})`}`))),
      el('p', { class: 'beschreibung' }, d.beschreibung),
      d.plan && el('div', { class: 'plan' }, el('h3', {}, 'Was sie gerade vorhaben'), el('strong', {}, d.plan.text), el('p', {}, d.plan.grund)),
      d.eigen ? null : this.vertrag(d),
      el('dl', { class: 'daten' },
        zeile('Hat übrig', waren(d.hatUebrig)), zeile('Braucht', waren(d.braucht)), zeile('Staatsziel', d.ziel ?? 'keines ausgerufen'),
        ...(lang ? [zeile('Einwohner', `${Math.floor(d.einwohner)} in der Hauptstadt, ${d.regionen} Regionen`), zeile('Strom', `${Math.round(d.strom.erzeugt)} erzeugt, ${d.strom.bedarf} gebraucht`)] : []),
        ...(d.fracht === null ? [] : [zeile('Fracht', `${preis(d.fracht)} je Stück, Platz für ${Math.round(d.wegmenge)} im Monat`)])),
      lang ? el('div', {}, el('h3', {}, 'Wirtschaftskraft'), kurve(d.verlauf, d.farbe)) : null,
      lang ? el('div', {}, el('h3', {}, 'Stärken'), el('dl', { class: 'daten' }, ...d.staerken.map(s => zeile(s.name, el('span', {}, el('span', { class: 'kaestchen' }, ...[1, 2, 3, 4].map(i => el('i', { class: i <= s.wert ? 'an' : '' }))), ` ${s.text}`))))) : null,
      lang && d.taten.length ? el('div', {}, el('h3', {}, 'Letzte Entscheidungen'), el('ul', { class: 'taten' }, ...d.taten.slice(0, 6).map(t => el('li', {}, el('time', {}, datum(t.monat)), t.text)))) : null,
      lang && !d.eigen ? el('div', {}, el('h3', {}, 'Gesetze'), el('p', { class: 'leise' }, d.gesetze.join(', '))) : null,
      lang ? null : el('button', { class: 'taste', 'data-merk': 'dossier', onclick: () => this.fenster.oeffneStaat(d.nr) }, 'Ganzes Dossier'),
    ];
  }

  /* ---------- Vertrag ---------- */

  private alsVertrag(mit: number): Vertragsentwurf {
    const e = this.entwurf!, markt = this.leitstand.spiel.handel().waren.find(w => w.ware === e.ware)!.preis;
    return { mit, richtung: e.richtung, ware: e.ware, menge: e.menge, preis: Math.round(markt * e.faktor * 100) / 100 };
  }

  private biete(v: Vertragsentwurf): void {
    if (this.fenster.tue({ art: 'vertrag', ...v })) { this.meldung = `Unterschrieben: ${v.menge} ${WAREN[v.ware].name} im Monat.`; this.entwurf = null; this.fenster.neu(); }
  }

  private vertrag(d: Dossier): HTMLElement {
    const { spiel } = this.leitstand, e = this.entwurf, aendere = (n: Partial<NonNullable<typeof e>>) => { this.entwurf = { ...e!, ...n }; this.meldung = ''; this.fenster.fehler = ''; this.fenster.neu(); };
    const schritt = (name: string, text: string, n: Partial<NonNullable<typeof e>>) => el('button', { class: 'taste rund', 'aria-label': name, title: name, 'data-merk': `v-${name}`, onclick: () => aendere(n) }, text);
    const v = e && this.alsVertrag(d.nr), antwort = v && spiel.pruefeVertrag(v);
    return el('div', { class: 'vorlage' },
      el('h3', {}, 'Vertrag vorschlagen'),
      ...d.ideen.map(i => { const p = spiel.pruefeVertrag(i); return el('button', { class: 'wahl idee', 'data-merk': `i-${i.ware}`, onclick: () => this.biete(i) }, el('strong', {}, warenbild(i.ware, 19), `${i.menge} ${WAREN[i.ware].name} im Monat ${i.richtung === 'kaufen' ? 'kaufen' : 'liefern'}`), el('span', {}, `${p.imMonat > 0 ? 'Bringt' : 'Kostet'} dir ${zahl1(Math.abs(p.imMonat))} Geld im Monat. ${d.name} würde zustimmen.`)); }),
      !d.ideen.length && !e ? el('p', { class: 'leise' }, d.beziehung < -15 ? 'Das Verhältnis ist zu schlecht. Handel über den freien Markt bessert es langsam.' : 'Gerade passt nichts von selbst zusammen: Was du übrig hast, wird dort nicht gebraucht, und umgekehrt.') : null,
      e && v && antwort ? el('div', { class: 'entwurf' },
        el('div', { class: 'stufen' }, ...(['verkaufen', 'kaufen'] as const).map(r => el('button', { class: 'stufe', 'aria-pressed': String(e.richtung === r), 'data-merk': `v-${r}`, onclick: () => aendere({ richtung: r }) }, r === 'verkaufen' ? 'Ich liefere' : 'Ich kaufe'))),
        el('div', { class: 'warenwahl' }, ...WARENLISTE.map(w => el('button', { class: 'stufe', title: WAREN[w].name, 'aria-label': WAREN[w].name, 'aria-pressed': String(e.ware === w), 'data-merk': `v-${w}`, onclick: () => aendere({ ware: w }) }, warenbild(w, 21)))),
        el('div', { class: 'einstellung' }, el('span', {}, `${WAREN[e.ware].name} im Monat`), schritt('weniger', '−', { menge: Math.max(1, e.menge - 1) }), el('b', {}, String(e.menge)), schritt('mehr', '+', { menge: Math.min(VERTRAG.mengeHoechstens, e.menge + 1) })),
        el('div', { class: 'einstellung' }, el('span', {}, 'Preis je Stück'), schritt('billiger', '−', { faktor: Math.max(VERTRAG.preisVon, e.faktor - 0.05) }), el('b', {}, preis(v.preis)), schritt('teurer', '+', { faktor: Math.min(VERTRAG.preisBis, e.faktor + 0.05) })),
        el('p', { class: antwort.ja ? 'ja' : 'achtung' }, antwort.text),
        el('button', { class: 'taste haupt', 'data-merk': 'biete', disabled: !antwort.ja, onclick: () => this.biete(v) }, 'Vertrag unterschreiben'))
        : el('button', { class: 'verweis', 'data-merk': 'selbst', onclick: () => { this.entwurf = { richtung: 'verkaufen', ware: d.braucht[0] ?? 'holz', menge: 3, faktor: 1 }; this.meldung = ''; this.fenster.neu(); } }, 'Eigenen Vertrag aufsetzen'),
      this.meldung ? el('p', { class: 'ja', role: 'status' }, this.meldung) : null,
      this.fenster.fehler ? el('p', { class: 'nein', role: 'alert' }, this.fenster.fehler) : null);
  }

  /* ---------- Staatsziel ---------- */

  ziele(welt: Weltansicht): HTMLElement {
    const z = this.leitstand.spiel.ziel(), wahl = this.leitstand.spiel.entscheidungen().find(e => e.art === 'ziel'), eigen = welt.staaten.find(s => s.eigen)!;
    return el('div', { class: 'zwei staaten' },
      el('div', {}, el('h2', {}, 'Dein Staatsziel'),
        z ? el('div', { class: 'laufend' }, el('strong', {}, z.titel), el('p', {}, z.text), el('div', { class: 'messer' }, el('i', { class: 'b-ja', style: `width:${Math.min(100, z.stand / z.menge * 100).toFixed(1)}%` })), el('p', {}, `${zahl1(z.stand)} von ${z.menge}. Noch ${monate(z.in)}. Bringt ${z.ansehen} Ansehen.`))
          : wahl ? el('div', { class: 'liste' }, el('p', { class: 'leise' }, wahl.text), ...wahl.wahlen.map((w, i) => el('button', { class: 'wahl', 'data-merk': `z-${i}`, onclick: () => { this.fenster.tue(w.aktion); } }, el('strong', {}, w.name), el('span', {}, `${w.text}. ${w.folgen.map(f => f.text).join(', ')}`))))
            : el('p', { class: 'leise' }, 'Dein Land atmet durch. In ein paar Monaten kannst du ein neues Ziel ausrufen.'),
        el('p', {}, `Ansehen in der Welt: ${Math.round(eigen.ansehen)}. Es zählt in der Rangliste.`)),
      el('div', {}, el('h2', {}, 'Weltneuheiten'), el('p', { class: 'leise' }, 'Wer etwas als Erster schafft, wird in der ganzen Welt bekannt.'),
        el('ul', { class: 'rekorde' }, ...welt.rekorde.map(r => el('li', { class: r.eigen ? 'eigen' : r.wer ? 'vergeben' : '' }, el('strong', {}, r.wer ?? 'Noch niemand'), el('span', {}, r.text), el('b', {}, r.wer ? '' : `+${r.ansehen}`))))));
  }
}

const trend = (s: Weltstaat): string => Math.abs(s.trend) < 0.02 ? 'stabil' : `${s.trend > 0 ? '▲' : '▼'} ${Math.round(Math.abs(s.trend) * 100)} % im Jahr`;

function kurve(werte: readonly number[], farbe: string): HTMLElement {
  const v = werte.slice(-120), hoch = Math.max(...v, 1), svg = document.createElementNS(NS, 'svg'), linie = document.createElementNS(NS, 'polyline'), h = el('div', { class: 'kurve' });
  svg.setAttribute('viewBox', '0 0 300 64'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Wirtschaftskraft, zuletzt ${Math.round(v[v.length - 1] ?? 0)}`); svg.setAttribute('preserveAspectRatio', 'none');
  linie.setAttribute('points', v.map((w, i) => `${(i / Math.max(1, v.length - 1) * 300).toFixed(1)},${(60 - w / hoch * 54).toFixed(1)}`).join(' '));
  for (const [k, w] of Object.entries({ fill: 'none', stroke: farbe, 'stroke-width': '3', 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' })) linie.setAttribute(k, w);
  svg.append(linie);
  h.append(svg, el('small', { class: 'leise' }, `zuletzt ${Math.round(v[v.length - 1] ?? 0)}`));
  return h;
}
