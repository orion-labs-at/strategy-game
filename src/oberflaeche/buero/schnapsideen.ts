import { BERATERIN, zitat, type Schnapsansicht, type Schnapsidee, type Schnapskarte } from '../../schnittstelle';
import { h, inMonaten } from './baustein';
import type { Buero, Seite } from './blatt';
import { folgenblock } from './folgenblock';
import { schnapsbild } from './schnapsbild';

const STEMPEL: Record<Schnapskarte['stand'], string> = { offen: '', laeuft: 'Läuft', vorbei: 'Erledigt' };

/** Links die Schublade mit allen Einfällen, rechts der gewählte als Vorlage. Erst dort wird unterschrieben. */
export class Schnapsideen implements Seite {
  private gewaehlt: Schnapsidee | null = null;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.gewaehlt = null; }

  zeige(): HTMLElement {
    const a = this.b.leitstand.spiel.schnapsideen()!, karten = a.gruppen.flatMap(g => g.karten);
    // Ohne eigene Wahl liegt oben, was läuft, sonst das Erste, das heute ginge.
    const k = karten.find(x => x.nr === this.gewaehlt) ?? karten.find(x => x.stand === 'laeuft') ?? karten.find(x => !x.grund) ?? karten.find(x => x.stand === 'offen') ?? karten[0];
    // Geht gerade gar nichts, steht der Grund schon oben. Sonst sagt es jede Karte für sich.
    const frei = karten.some(x => !x.grund);
    return h('div', { class: 'bu-schnaps' },
      h('section', { class: 'bu-schublade', 'aria-label': 'Schublade' },
        h('header', {}, h('h2', {}, 'Schnapsideen'), h('p', { 'data-merk': 'lage' }, a.lage)),
        ...a.gruppen.map(g => h('div', { class: 'bu-fach', role: 'group', 'aria-label': g.name, 'data-merk': g.nr }, h('h3', {}, g.name), h('div', {}, ...g.karten.map(x => this.karte(x, x.nr === k.nr, frei)))))),
      this.vorlage(k, a.gruppen.find(g => g.karten.includes(k))!.name, a.laeuft));
  }

  private karte(k: Schnapskarte, an: boolean, frei: boolean): HTMLElement {
    const wartet = frei && k.stand === 'offen' && !!k.grund, stempel = wartet ? 'Geht noch nicht' : STEMPEL[k.stand];
    return h('button', { class: `bu-einfall ${wartet ? 'wartet' : k.stand}`, 'data-merk': k.nr, 'aria-pressed': String(an), onclick: () => { this.gewaehlt = k.nr; this.b.neu(); } },
      schnapsbild(k.nr), h('strong', {}, k.titel), stempel && h('em', {}, stempel));
  }

  /** Der Knopf ist danach weg. Der Fokus springt auf die Karte links, damit es mit der Tastatur dort weitergeht. */
  private erlasse(k: Schnapskarte, knopf: HTMLElement): void {
    const seite = knopf.closest('.bu-schnaps');
    this.gewaehlt = k.nr;
    if (this.b.tue({ art: 'schnapsidee', was: k.nr }, `Erlassen: ${k.titel}. Die Zeitungen schreiben schon darüber.`)) seite?.querySelector<HTMLElement>(`.bu-einfall[data-merk="${k.nr}"]`)?.focus();
  }

  private vorlage(k: Schnapskarte, gruppe: string, laeuft: Schnapsansicht['laeuft']): HTMLElement {
    const { b } = this, da = k.stand === 'laeuft' ? laeuft : null, akte = da?.wartet ? b.leitstand.offeneFragen().find(f => f.art === 'ereignis')?.schluessel : undefined;
    return h('section', { class: 'bu-bogen bu-kabinett', 'aria-label': k.titel, 'data-merk': 'vorlage' },
      h('header', {}, h('div', {}, h('p', { class: 'bu-still' }, `Kabinett, nach Feierabend. ${gruppe}.`), h('h2', {}, k.titel), h('p', { class: 'bu-getippt' }, k.text)), schnapsbild(k.nr)),
      h('blockquote', {}, h('p', {}, zitat(k.rat)), h('footer', {}, `${BERATERIN.name}, Staatssekretärin`)),
      k.war && h('p', { class: 'bu-war', 'data-merk': 'war' }, k.war),
      !k.war || da && !da.wartet ? folgenblock(k.folgen, b.politik.gruppen.map(x => x.name)) : null,
      k.stand === 'vorbei' || da?.wartet ? null : h('div', { class: 'bu-nachspiel', 'data-merk': 'nachspiel' },
        h('b', {}, `Nachspiel ${da ? `etwa ${inMonaten(Math.max(1, da.nachspielIn))}` : `frühestens ${inMonaten(k.nachspielIn)}`}`),
        h('p', {}, k.bedingung ? k.bedingung.text : 'Dann entscheidest du noch einmal.', k.bedingung?.heute && h('strong', {}, ` ${k.bedingung.heute}`))),
      k.stand === 'offen' && h('div', { class: 'bu-knoepfe', 'data-merk': 'knoepfe' },
        h('button', { class: 'bu-taste haupt', 'data-merk': 'erlass', disabled: !!k.grund, onclick: (e: MouseEvent) => this.erlasse(k, e.currentTarget as HTMLElement) }, 'Erlassen'),
        h('p', { class: k.grund ? 'achtung' : '' }, k.grund ?? 'Gilt sofort. Jede Schnapsidee geht nur einmal.')),
      da?.wartet && h('div', { class: 'bu-knoepfe', 'data-merk': 'knoepfe' },
        h('button', { class: 'bu-taste haupt', 'data-merk': 'akte', onclick: () => b.leitstand.zeigeEntscheidung(akte) }, 'Akte aufschlagen'), h('p', {}, 'Das Nachspiel wartet auf deine Antwort.')),
      k.stand !== 'offen' && h('i', { class: `bu-abdruck ${k.stand}`, 'aria-hidden': 'true' }, STEMPEL[k.stand]));
  }
}
