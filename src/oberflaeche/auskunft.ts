import { laune } from '../ansicht/stimmungsbild';
import { imBezirk, WAREN, type Auskunft, type GebaeudeAnsicht, type Ladung, type Ware } from '../schnittstelle';
import { druckwaechter, echte, el, gebaeudebild, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { buergerbild } from './portraet';
import { lampe, zeichen } from './zeichen';
import { felder } from './zeigertext';

const sek = (n: number): string => `${Math.round(n)} s`;
const ladungText = (last: readonly Ladung[]): string => last.map(l => `${l.menge} ${WAREN[l.ware].name}`).join(' und ');
const STUFEN = ['Notwohnung', 'Siedlungshaus', 'Gutes Wohnhaus'];
const mengen = (m: Partial<Record<Ware, number>>): HTMLElement[] => (Object.entries(m) as [Ware, number][]).map(([w, n]) => el('span', { class: 'menge' }, warenbild(w, 19), `${n} ${WAREN[w].name}`));

/** Karteikarte mit allem, was über das gewählte Gebäude zu sagen ist */
export class AuskunftKasten {
  private readonly kasten = el('aside', { class: 'auskunft papier', 'aria-label': 'Auskunft', hidden: true });
  private fuer = '';
  private readonly lage = el('p', { class: 'lage' });
  private readonly zeilen = el('dl');
  private readonly balken = el('i');
  /** Je nach Gebäude: was fehlt, die Wohnstufe, die Stadt, die Trümmer oder ein Mensch */
  private readonly teile = { mangel: el('div', { class: 'mangel' }), haus: el('div', { class: 'wohnstufe' }), stadt: el('div', { class: 'stadtlage' }), ruine: el('div', { class: 'raeumung' }), mensch: el('div', { class: 'mensch' }) };
  private readonly stand = new Map<HTMLElement, string>();
  private readonly abriss: HTMLButtonElement;
  private readonly meldung = el('p', { class: 'nein', role: 'alert' });
  private sicher = false;
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) {
    this.abriss = el('button', { class: 'taste gefahr', onclick: () => this.reisseAb() }, 'Abreißen');
    leitstand.wurzel.append(this.kasten);
  }

  aktualisiere(): void {
    const { lage, auswahl, spiel } = this.leitstand, g = lage.gebaeude.find(x => x.nr === auswahl), a = g && spiel.auskunft(g.nr);
    const fuer = g ? `${g.nr}:${!!g.bau}:${g.stufe}:${lage.startwert}` : '';
    if (fuer !== this.fuer) {
      this.fuer = fuer;
      this.sicher = false;
      this.meldung.textContent = '';
      if (g && a) this.baueAuf(g, a);
      this.kasten.hidden = !g;
      document.body.classList.toggle('auskunft-offen', !!g);
    }
    if (!g || !a) return;
    setze(this.lage, g.lage.text);
    this.lage.dataset.art = g.lage.art;
    this.fuelleZeilen(g.typ === 'ruine' || this.istStadt(g) ? [] : this.angaben(a));
    this.fuelleTeile(g, a);
    this.balken.style.transform = `scaleX(${g.bau ? g.bau.fortschritt : g.arbeit ?? 0})`;
    setze(this.abriss, this.sicher ? 'Wirklich abreißen?' : g.bau ? 'Bau abbrechen' : 'Abreißen');
  }

  private istStadt = (g: GebaeudeAnsicht): boolean => this.leitstand.imLand && (g.typ === 'stadtkern' || g.typ === 'sitz');

  private baueAuf(g: GebaeudeAnsicht, a: Auskunft): void {
    this.zeilen.replaceChildren();
    this.stand.clear();
    const { staat } = this.leitstand.lage, bezirk = staat.bezirke[this.leitstand.karte.bezirk[g.feld]]?.name, ort = this.leitstand.imLand && bezirk ? imBezirk(bezirk) : '';
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.leitstand.waehle(0) }, '×'),
      el('div', { class: 'titel' }, gebaeudebild(g.stufe && g.stufe > 1 ? `wohnhaus:${g.stufe}` : g.typ, 'gross'), el('div', {}, el('h2', {}, g.name), ort ? el('p', { class: 'ort' }, g.typ === 'sitz' ? `Regierungssitz ${ort}` : ort) : null, this.istStadt(g) || g.typ === 'ruine' || g.stufe && !g.bau ? null : this.lage)),
      (g.bau || a.betrieb) && el('div', { class: 'balken', 'aria-hidden': 'true' }, this.balken),
      this.teile.mangel, this.teile.haus, this.teile.stadt,
      !g.bau && g.typ !== 'wohnhaus' && !this.istStadt(g) ? el('p', { class: 'beschreibung' }, a.beschreibung) : null,
      this.teile.ruine, this.zeilen, this.teile.mensch, this.meldung,
      !a.fest && g.typ !== 'ruine' && this.abriss,
    ]));
  }

  /** Baut einen Teil nur neu, wenn sich etwas geändert hat. So bleibt der Rest ruhig stehen. */
  private teil(e: HTMLElement, daten: unknown, baue: () => (Node | null)[]): void {
    const stand = JSON.stringify(daten ?? null);
    if (this.stand.get(e) === stand || this.gedrueckt() && this.stand.has(e)) return;
    this.stand.set(e, stand);
    e.hidden = !daten;
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    e.replaceChildren(...daten ? echte(baue()) : []);
    if (merk) e.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  private fuelleTeile(g: GebaeudeAnsicht, a: Auskunft): void {
    const { leitstand } = this, { spiel } = leitstand, { fehlt } = g.lage, knopf = (name: string, merk: string, f: () => void, klasse = '') => el('button', { class: `taste ${klasse}`, 'data-merk': merk, onclick: f }, name);
    this.teil(this.teile.mangel, fehlt && !g.stufe ? fehlt : null, () => [warenbild(fehlt!, 34), el('div', {}, el('strong', {}, `${WAREN[fehlt!].name} ${fehlt === 'gueter' ? 'fehlen' : 'fehlt'}`), el('p', {}, 'Stell mehr davon her oder kauf ein.')), knopf('Kaufen', 'kaufen', () => leitstand.schalteHandel(true, fehlt!))]);

    const stufe = g.bau ? null : g.stufe, hin = stufe ? /fehle?n?t? (Nahrung|Kohle|Güter|Strom)/.exec(g.lage.text)?.[1] : undefined, bild = ({ Nahrung: 'nahrung', Kohle: 'kohle', Güter: 'gueter' } as Record<string, Ware>)[hin ?? ''];
    this.teil(this.teile.haus, stufe ? [stufe, g.lage.text, a.wohnraum] : null, () => [
      el('ol', { class: 'stufenleiter' }, ...STUFEN.map((name, i) => el('li', { class: i + 1 < stufe! ? 'da' : i + 1 === stufe ? 'hier' : '' }, el('i', {}, String(i + 1)), name))),
      el('p', { class: 'aufstieg' }, bild ? warenbild(bild, 20) : hin === 'Strom' ? zeichen('strom', 20) : null, stufe === 3 ? 'Besser wohnt niemand im Land.' : hin ? `Damit daraus ein ${STUFEN[stufe!].replace('Gutes', 'gutes')} wird, ${hin === 'Güter' ? 'fehlen' : 'fehlt'} ${hin}.` : g.lage.art === 'gut' ? 'Alles da. Bald wird ausgebaut.' : g.lage.text.replace(/^[^:]+: /, '')),
      el('p', { class: 'leise' }, `Platz für ${a.wohnraum} Menschen`)]);

    const nr = leitstand.karte.bezirk[g.feld], b = this.istStadt(g) ? spiel.politik().bezirke[nr] : null, rund = b && Math.round(b.zustimmung);
    this.teil(this.teile.stadt, b && [rund, b.einwohner, b.suchende, b.arbeitslose, b.problem, b.streik?.text], () => [
      el('div', { class: 'anteil' }, lampe((['schlecht', 'achtung', 'gut'] as const)[laune(b!.zustimmung)]), el('b', {}, `${rund} %`), el('span', {}, `${imBezirk(b!.name)} für dich`)),
      el('div', { class: 'messer' }, el('i', { class: ['b-nein', 'b-achtung', 'b-ja'][laune(b!.zustimmung)], style: `width:${rund}%` }), el('em', { style: 'left:50%', title: 'So viel brauchst du für die Wahl' })),
      el('dl', {}, ...([['Einwohner', b!.einwohner], ['Ohne Wohnung', b!.suchende], ['Ohne Arbeit', b!.arbeitslose]] as const).map(([n, w]) => el('div', {}, el('dt', {}, n), el('dd', {}, String(Math.floor(w)))))),
      b!.streik ? el('p', { class: 'problem' }, el('strong', {}, b!.streik.text)) : null,
      b!.problem ? el('p', { class: 'problem' }, el('strong', {}, b!.problem.text), b!.problem.hilft) : el('p', { class: 'problem ruhig' }, el('strong', {}, 'Hier drückt gerade nichts.')),
      el('div', { class: 'reihe' }, knopf('Im Büro ansehen', 'volk', () => leitstand.schalteStaat(true, 'volk')), leitstand.stimmung ? null : knopf('Stimmungskarte', 'karte', () => leitstand.schalteStimmung(true)))]);

    const problem = a.raeumen ? spiel.pruefeAbriss(g.nr) : null, ruinen = leitstand.lage.gebaeude.filter(x => x.typ === 'ruine').length;
    this.teil(this.teile.ruine, a.raeumen && [a.raeumen, problem, ruinen], () => [
      el('div', { class: 'tausch' }, el('span', { class: 'menge' }, el('i', { class: 'muenze gross' }), `${a.raeumen!.geld} Geld`), el('i', { class: 'pfeil' }, '→'), ...mengen(a.raeumen!.bringt)),
      problem ? el('p', { class: 'nein' }, problem) : null,
      el('div', { class: 'reihe' }, el('button', { class: 'taste haupt', 'data-merk': 'raeumen', disabled: !!problem, onclick: () => this.reisseAb() }, 'Räumen'), ruinen > 1 ? knopf('Nächste Ruine', 'weiter', () => { leitstand.naechsteRuine(); }) : null)]);

    const m = stufe && leitstand.imLand ? spiel.buerger(g.nr) : null;
    this.teil(this.teile.mensch, m && [m.name, m.meinung, m.gut, m.grund], () => [
      buergerbild(m!.gruppe, m!.beruf), el('div', {}, el('strong', {}, `${m!.name}, ${m!.alter}`), el('p', { class: 'leise' }, `${m!.beruf}. ${m!.familie}.`)),
      el('blockquote', {}, `„${m!.meinung}“`), m!.grund ? el('p', { class: `grund ${m!.gut ? 'ja' : 'nein'}` }, `${m!.gut ? 'Freut sich über' : 'Ärgert sich über'}: ${m!.grund.text}`) : null]);
  }

  private angaben(a: Auskunft): [string, string | Node][] {
    const z: [string, string | Node][] = [];
    if (a.material) return [['Material', `${a.material.da} von ${a.material.gesamt} angekommen`], ['Weg vom Lager', felder(a.weg)]];
    if (a.betrieb) {
      const b = a.betrieb;
      if (b.ertrag !== null) z.push(['Ertrag', `${Math.round(b.ertrag * 100)} %`]);
      if (b.eingang.length) z.push(['Rohstoffe', vorratsliste(b.eingang)]);
      if (b.ausgang.length) {
        z.push(['Fertig', vorratsliste(b.ausgang)]);
        z.push(['Arbeitsgang', b.dauer === null ? 'steht still' : `${ladungText(b.ausgang)} in ${sek(b.dauer)}`]);
      } else z.push(['Verbraucht', b.dauer === null ? 'steht still' : `${ladungText(b.eingang)} alle ${sek(b.dauer)}`]);
      z.push(['Träger', `${felder(a.weg)}, hin und zurück ${sek(b.rundweg)}`]);
      if (b.dauer !== null && b.ausgang.length && b.rundweg > b.dauer) z.push(['Tipp', `Der Weg bremst: nur alle ${sek(b.rundweg)} eine Lieferung. Ein Lagerhaus in der Nähe hilft.`]);
    }
    if (a.besetzung) z.push(['Arbeiter', `${a.arbeiter} ${a.arbeiter === 1 ? 'Stelle' : 'Stellen'}${a.besetzung.anteil < 0.995 ? `, ${Math.round(a.besetzung.anteil * 100)} % besetzt` : ''}. ${a.besetzung.text}`]);
    if (a.arbeitsweg) z.push(['Arbeitsweg', `${felder(Math.max(1, Math.round(a.arbeitsweg.felder)))}. ${a.arbeitsweg.text}`]);
    if (a.strom) z.push(['Strom', `${a.strom > 0 ? 'liefert' : 'braucht'} ${String(Math.abs(a.strom)).replace('.', ',')}`]);
    if (a.wohnraum && !this.leitstand.lage.gebaeude.find(g => g.nr === this.leitstand.auswahl)?.stufe) z.push(['Wohnraum', `${a.wohnraum} Einwohner`]);
    if (a.gebiet) z.push(['Gebiet', `${felder(a.gebiet)} in jede Richtung`]);
    if (a.kunden !== null) z.push(['Beliefert von', a.kunden === 1 ? '1 Betrieb' : `${a.kunden} Betrieben`]);
    if (a.land !== null) z.push(['Dein Land', felder(a.land)]);
    return z;
  }

  private fuelleZeilen(z: [string, string | Node][]): void {
    // Zeilen behalten und nur Texte tauschen, damit nichts flackert.
    while (this.zeilen.children.length > z.length) this.zeilen.lastChild!.remove();
    z.forEach(([name, wert], i) => {
      const zeile = this.zeilen.children[i] ?? this.zeilen.appendChild(el('div', {}, el('dt'), el('dd')));
      setze(zeile.children[0], name);
      if (typeof wert === 'string') { if (zeile.children[1].childElementCount) zeile.children[1].replaceChildren(); setze(zeile.children[1], wert); }
      else if (zeile.children[1].textContent !== wert.textContent || !zeile.children[1].childElementCount) zeile.children[1].replaceChildren(wert);
    });
  }

  private reisseAb(): void {
    const g = this.leitstand.lage.gebaeude.find(x => x.nr === this.leitstand.auswahl);
    if (!g) return;
    if (!this.sicher && !g.bau && g.typ !== 'ruine') {
      this.sicher = true;
      this.meldung.textContent = 'Die Hälfte der Kosten kommt zurück.';
      this.aktualisiere();
      return;
    }
    const e = this.leitstand.tue({ art: 'abreissen', gebaeude: g.nr });
    this.sicher = false;
    if (!e.ok) this.meldung.textContent = e.grund;
  }
}

function vorratsliste(liste: NonNullable<Auskunft['betrieb']>['ausgang']): HTMLElement {
  return el('span', { class: 'vorrat' }, ...liste.map(e => el('span', { title: WAREN[e.ware].name }, warenbild(e.ware, 17), ` ${e.da} / ${e.platz} `)));
}
