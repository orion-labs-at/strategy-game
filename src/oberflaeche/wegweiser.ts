import type { GebaeudeTyp, Uebersicht } from '../schnittstelle';
import { el } from './dom';
import type { Leitstand } from './leitstand';

interface Schritt { text: string; warum: string; typ?: GebaeudeTyp; geschafft: (l: Uebersicht) => boolean }

const steht = (l: Uebersicht, typ: GebaeudeTyp, zahl = 1): boolean => l.gebaeude.filter(g => g.typ === typ && !g.bau).length >= zahl;

const SCHRITTE: Schritt[] = [
  { text: 'Baue einen Holzfäller am Wald', warum: 'Ohne Holz steht bald alles still.', typ: 'holzfaeller', geschafft: l => steht(l, 'holzfaeller') },
  { text: 'Baue zwei Bauernhöfe', warum: 'Dein Volk isst jeden Monat. Freies Grasland bringt den besten Ertrag.', typ: 'bauernhof', geschafft: l => steht(l, 'bauernhof', 2) },
  { text: 'Baue einen Steinbruch am Gebirge', warum: 'Stein brauchst du für Häuser und Industrie.', typ: 'steinbruch', geschafft: l => steht(l, 'steinbruch') },
  { text: 'Schaffe Platz für 54 Einwohner', warum: 'Mehr Leute bedeuten mehr Arbeitskräfte und Steuern.', typ: 'wohnhaus', geschafft: l => l.staat.wohnraum >= 54 },
  { text: 'Erreiche Öl mit einem Vorposten', warum: 'Suche schwarze Flecken auf der Karte. Taste M zeigt dir alles auf einmal.', typ: 'vorposten', geschafft: l => steht(l, 'oelfoerderung') },
  { text: 'Fördere Erz und schmilz Stahl', warum: 'Ein Stahlwerk macht aus 2 Erz und 1 Öl 2 Stahl.', typ: 'stahlwerk', geschafft: l => steht(l, 'erzmine') && steht(l, 'stahlwerk') },
  { text: 'Beliefere dein Volk mit Gütern', warum: 'Eine Fabrik füllt die Regale und die Staatskasse.', typ: 'fabrik', geschafft: l => l.staat.vormonat.verkauf > 0 },
];

/** Zeigt den nächsten sinnvollen Schritt. Nichts davon ist Pflicht. */
export class Wegweiser {
  private kasten = el('section', { class: 'wegweiser', 'aria-label': 'Nächster Schritt' });
  private stand = '';
  private zu = false;
  /** Einmal geschaffte Schritte bleiben geschafft, auch wenn ein Haus wieder verschwindet. */
  private weit = 0;
  private startwert = -1;

  constructor(private leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  aktualisiere(): void {
    const { lage } = this.leitstand;
    if (lage.startwert !== this.startwert) { this.startwert = lage.startwert; this.weit = 0; }
    while (this.weit < SCHRITTE.length && SCHRITTE[this.weit].geschafft(lage)) this.weit++;
    const stand = `${this.weit}:${this.zu}`;
    if (stand === this.stand) return;
    this.stand = stand;
    const s = SCHRITTE[this.weit];
    this.kasten.hidden = this.zu || !s;
    if (!s) return;
    this.kasten.replaceChildren(
      el('div', { class: 'kopfzeile' }, el('span', {}, `Aufbau, Schritt ${this.weit + 1} von ${SCHRITTE.length}`), el('button', { class: 'zu', 'aria-label': 'Hinweise ausblenden', title: 'Hinweise ausblenden', onclick: () => { this.zu = true; this.aktualisiere(); } }, '×')),
      el('strong', {}, s.text), el('p', {}, s.warum),
      ...(s.typ ? [el('button', { class: 'taste', onclick: () => { if (this.leitstand.bauTyp !== s.typ) this.leitstand.waehleBau(s.typ!); } }, `${this.leitstand.angebot.get(s.typ)!.name} auswählen`)] : []),
    );
  }
}
