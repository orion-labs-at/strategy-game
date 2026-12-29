import type { Beratung, GebaeudeTyp, Spiel, Uebersicht } from '../schnittstelle';
import { druckwaechter, echte, el } from './dom';
import type { Leitstand } from './leitstand';

interface Schritt { text: string; warum: string; typ?: GebaeudeTyp; geh?: { name: string; hin: (l: Leitstand) => void }; geschafft: (l: Uebersicht, s: Spiel) => boolean }

const steht = (l: Uebersicht, typ: GebaeudeTyp, zahl = 1): boolean => l.gebaeude.filter(g => g.typ === typ && !g.bau).length >= zahl;
const parlament = { name: 'Parlament öffnen', hin: (l: Leitstand) => l.schalteStaat(true) };

const SCHRITTE: Schritt[] = [
  { text: 'Baue einen Holzfäller am Wald', warum: 'Ohne Holz steht bald alles still.', typ: 'holzfaeller', geschafft: l => steht(l, 'holzfaeller') },
  { text: 'Baue zwei Bauernhöfe', warum: 'Aus Getreide wird Mehl, aus Mehl wird Brot. Freies Grasland bringt den besten Ertrag.', typ: 'bauernhof', geschafft: l => steht(l, 'bauernhof', 2) },
  { text: 'Baue eine Mühle', warum: 'Sie mahlt das Getreide von zwei bis drei Höfen.', typ: 'muehle', geschafft: l => steht(l, 'muehle') },
  { text: 'Baue eine Bäckerei', warum: 'Erst Brot macht dein Volk satt. Eine Bäckerei reicht für rund 80 Leute.', typ: 'baeckerei', geschafft: l => steht(l, 'baeckerei') },
  { text: 'Baue einen Steinbruch am Gebirge', warum: 'Stein brauchst du für Häuser und Industrie.', typ: 'steinbruch', geschafft: l => steht(l, 'steinbruch') },
  { text: 'Lass deine Kaufleute handeln', warum: 'Eine Regel je Ware genügt, danach verkaufen und kaufen sie von selbst.', geh: { name: 'Handel öffnen', hin: l => l.schalteWelt(true, 'handel') }, geschafft: (_, s) => s.handel().waren.some(w => w.regel) },
  { text: 'Schaffe Platz für 54 Einwohner', warum: 'Mehr Leute bedeuten mehr Arbeitskräfte und Steuern.', typ: 'wohnhaus', geschafft: l => l.staat.wohnraum >= 54 },
  { text: 'Baue eine deiner Regionen aus', warum: 'Sie liefern jeden Monat von selbst. Fang mit einer Straße an.', geh: { name: 'Weltkarte öffnen', hin: l => l.schalteWelt(true, 'karte') }, geschafft: (l, s) => s.welt().regionen.some(r => r.staat === l.staat.nr && (r.bau || r.stufe > 1 && !!r.verkehr)) },
  { text: 'Bring dein erstes Gesetz ein', warum: 'Du brauchst 51 von 100 Stimmen. „Neue Schulen für alle“ hat gute Chancen.', geh: parlament, geschafft: l => l.meldungen.some(m => /^(Antrag im|Angenommen|Abgelehnt)/.test(m.text)) },
  { text: 'Baue eine Zeche', warum: 'Von November bis Februar heizen alle mit Kohle. Auch Stahlwerk und Kraftwerk brauchen sie.', typ: 'zeche', geschafft: l => steht(l, 'zeche') },
  { text: 'Fördere Erz und schmilz Stahl', warum: 'Ein Stahlwerk macht aus 2 Erz und 1 Kohle 2 Stahl. Es braucht Strom.', typ: 'stahlwerk', geschafft: l => steht(l, 'erzmine') && steht(l, 'stahlwerk') },
  { text: 'Beliefere dein Volk mit Gütern', warum: 'Eine Fabrik füllt die Regale und die Staatskasse.', typ: 'fabrik', geschafft: l => l.staat.vormonat.verkauf > 0 },
  { text: 'Gewinne die Wahl', warum: 'Du brauchst mindestens 50 % Zustimmung. Reformen kosten Geld, beschließe sie nacheinander.', geh: parlament, geschafft: l => l.staat.wahlIn + l.zeit.monat > 30 },
];

/**
 * Sagt immer, was jetzt am meisten bringt, und warum. Am Anfang führt er durch die Grundlagen,
 * danach wägt er ab wie die anderen Staaten auch. Ein Klick führt an die richtige Stelle, entscheiden muss der Spieler.
 */
export class Berater {
  private readonly kasten = el('section', { class: 'berater', 'aria-label': 'Berater' });
  private stand = '';
  private zu = false;
  /** Einmal geschaffte Schritte bleiben geschafft, auch wenn ein Haus wieder verschwindet. */
  private weit = 0;
  private startwert = -1;
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  aktualisiere(): void {
    const { lage, spiel } = this.leitstand;
    if (this.leitstand.verdeckt || this.gedrueckt()) return;
    if (lage.startwert !== this.startwert || !lage.zeit.monat && this.weit > 3) { this.startwert = lage.startwert; this.weit = 0; }
    while (this.weit < SCHRITTE.length && SCHRITTE[this.weit].geschafft(lage, spiel)) this.weit++;
    const s = SCHRITTE[this.weit], raete = this.zu ? [] : spiel.berater().filter(r => !s || r.dringend && !this.gleich(r, s)).slice(0, s ? 1 : 2);
    const stand = JSON.stringify([this.weit, this.zu, raete.map(r => [r.text, r.grund, r.fehlt])]);
    if (stand === this.stand) return;
    this.stand = stand;
    this.kasten.classList.toggle('zu-klein', this.zu);
    if (this.zu) { this.kasten.replaceChildren(el('button', { class: 'taste', title: 'Zeigt den nützlichsten nächsten Schritt', onclick: () => this.klappe(false) }, 'Berater')); return; }
    this.kasten.replaceChildren(...echte([
      el('div', { class: 'kopfzeile' }, el('span', {}, s ? `Berater, Schritt ${this.weit + 1} von ${SCHRITTE.length}` : 'Berater'), el('button', { class: 'zu', 'aria-label': 'Berater einklappen', title: 'Berater einklappen', onclick: () => this.klappe(true) }, '×')),
      ...raete.filter(r => s || r.dringend).map(r => this.rat(r, true)),
      s ? this.schritt(s) : null,
      ...raete.filter(r => !s && !r.dringend).map((r, i) => this.rat(r, i === 0 && !raete[0].dringend)),
    ]));
  }

  private klappe(zu: boolean): void { this.zu = zu; this.stand = ''; this.aktualisiere(); }
  private gleich = (r: Beratung, s: Schritt): boolean => r.ziel?.art === 'bauen' && r.ziel.typ === s.typ;

  private schritt(s: Schritt): HTMLElement {
    return el('article', {}, el('strong', {}, s.text), el('p', {}, s.warum),
      s.geh ? el('button', { class: 'taste', onclick: () => s.geh!.hin(this.leitstand) }, s.geh.name) : null,
      s.typ ? el('button', { class: 'taste', onclick: () => this.zeigePlatz(s.typ!) }, `${this.leitstand.angebot.get(s.typ)!.name} bauen`) : null);
  }

  private rat(r: Beratung, vorn: boolean): HTMLElement {
    const z = r.ziel;
    return el('article', { class: r.dringend ? 'dringend' : '' }, el('strong', {}, r.text), el('p', {}, r.grund), r.fehlt ? el('p', { class: 'achtung' }, r.fehlt) : null,
      z ? el('button', { class: `taste${vorn && !r.fehlt ? ' haupt' : ''}`, onclick: () => {
        if (z.art === 'bauen') this.zeigePlatz(z.typ);
        else if (z.art === 'region') this.leitstand.schalteWelt(true, 'karte', z.region);
        else if (z.art === 'handel') this.leitstand.schalteWelt(true, 'handel');
        else this.leitstand.schalteStaat(true);
      } }, z.art === 'bauen' ? 'Guten Platz zeigen' : z.art === 'region' ? 'Region zeigen' : z.art === 'handel' ? 'Handel öffnen' : 'Volk und Parlament') : null);
  }

  /** Wählt das Gebäude aus und fährt zum besten freien Feld. Gebaut wird erst mit dem Klick des Spielers. */
  private zeigePlatz(typ: GebaeudeTyp): void {
    const feld = this.leitstand.spiel.bestesFeld(typ);
    if (this.leitstand.bauTyp !== typ) this.leitstand.waehleBau(typ);
    this.leitstand.empfohlen = feld;
    if (feld >= 0) this.leitstand.zeigeFeld(feld);
  }
}
