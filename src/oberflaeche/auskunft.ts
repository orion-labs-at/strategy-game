import { fertigerStil } from '../ansicht/bauten';
import type { Bildname } from '../ansicht/buehne';
import { laune } from '../ansicht/stimmungsbild';
import { ALTNEU, fuelle, ganzeProzent, imBezirk, MINISTER, WAREN, zitat, type Auskunft, type GebaeudeAnsicht, type Ladung, type Ware } from '../schnittstelle';
import { druckwaechter, echte, el, gebaeudebild, setze, warenbild } from './dom';
import type { Leitstand } from './leitstand';
import { buergerbild } from './portraet';
import { lampe, zeichen } from './zeichen';
import { felder } from './zeigertext';

const sek = (n: number): string => `${Math.round(n)} s`;
const ladungText = (last: readonly Ladung[]): string => last.map(l => `${l.menge} ${WAREN[l.ware].name}`).join(' und ');
/** Bild in der Farbe und im Stil, in dem das Haus auf der Karte steht */
function bildname(g: GebaeudeAnsicht): Bildname {
  const stil = fertigerStil(g), stufe = g.stufe ?? 1;
  if (g.typ === 'wohnhaus') return stil ? `wohnhaus:${stufe}:${stil}` : stufe > 1 ? `wohnhaus:${stufe}` : 'wohnhaus';
  return g.typ === 'stadtkern' && stil ? `stadtkern:${stil}` : g.typ;
}
const STUFEN = ['Notwohnung', 'Siedlungshaus', 'Gutes Wohnhaus'];
const mengen = (m: Partial<Record<Ware, number>>): HTMLElement[] => (Object.entries(m) as [Ware, number][]).map(([w, n]) => el('span', { class: 'menge' }, warenbild(w, 19), `${n} ${WAREN[w].name}`));

/** Baut der Minister die Innenstädte, kannst du dir einzelne vorbehalten. Sonst fragt er ohnehin. */
function vorbehalt({ kabinett: k }: Leitstand, stadt: string): { stadt: string; an: boolean; wer: string } | null {
  const wer = k?.stuehle.find(x => x.amt === 'wirtschaft' && x.abgabe === 'machDu')?.person, nimmt = !!k && !!wer && k.staedte.stil !== 'selbst' && (k.mitreden !== 'viel' || k.staedte.stil !== null);
  return nimmt ? { stadt, wer: MINISTER[wer].kurz, an: k.staedte.behalten.some(x => x.stadt === stadt && x.an) } : null;
}

/** Karteikarte mit allem, was über das gewählte Gebäude zu sagen ist */
export class AuskunftKasten {
  private readonly kasten = el('aside', { class: 'auskunft papier', 'aria-label': 'Auskunft', hidden: true });
  private fuer = '';
  private readonly lage = el('p', { class: 'lage' });
  private readonly zeilen = el('dl');
  private readonly balken = el('i');
  /** Je nach Gebäude: was fehlt, die Wohnstufe, die Stadt mit ihren Tafeln, die Trümmer, ein Mensch oder etwas Kurioses */
  private readonly teile = { mangel: el('div', { class: 'mangel' }), haus: el('div', { class: 'wohnstufe' }), stadt: el('div', { class: 'stadtlage' }), tafel: el('div', { class: 'tafeln' }), ruine: el('div', { class: 'raeumung' }), mensch: el('div', { class: 'mensch' }), kurios: el('p', { class: 'kurios' }) };
  private readonly stand = new Map<HTMLElement, string>();
  private readonly abriss: HTMLButtonElement;
  private readonly zurueck = el('small');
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
    // Was zurückkommt, steht schon auf dem Knopf. Beim zweiten Klick gilt es.
    const zurueck = a.erstattung && [...(a.erstattung.geld ? [`${a.erstattung.geld} Geld`] : []), ...(Object.entries(a.erstattung.waren) as [Ware, number][]).filter(([, n]) => n).map(([w, n]) => `${n} ${WAREN[w].name}`)];
    setze(this.abriss, this.sicher ? g.bau ? 'Wirklich abbrechen?' : 'Wirklich abreißen?' : g.bau ? 'Bau abbrechen' : 'Abreißen');
    setze(this.zurueck, zurueck ? zurueck.length ? `${zurueck.join(', ')} zurück` : 'Nichts kommt zurück' : '');
  }

  private istStadt = (g: GebaeudeAnsicht): boolean => this.leitstand.imLand && (g.typ === 'stadtkern' || g.typ === 'sitz');

  private baueAuf(g: GebaeudeAnsicht, a: Auskunft): void {
    this.zeilen.replaceChildren();
    this.stand.clear();
    const { staat } = this.leitstand.lage, bezirk = staat.bezirke[this.leitstand.karte.bezirk[g.feld]]?.name, ort = this.leitstand.imLand && bezirk ? imBezirk(bezirk) : '';
    this.kasten.replaceChildren(...echte([
      el('button', { class: 'zu', title: 'Schließen (Esc)', 'aria-label': 'Schließen', onclick: () => this.leitstand.waehle(0) }, '×'),
      el('div', { class: 'titel' }, gebaeudebild(bildname(g), 'gross'), el('div', {}, el('h2', {}, g.name), ort ? el('p', { class: 'ort' }, g.typ === 'sitz' ? `Regierungssitz ${ort}` : ort) : null, this.istStadt(g) || g.typ === 'ruine' || g.stufe && !g.bau ? null : this.lage)),
      (g.bau || a.betrieb) && el('div', { class: 'balken', 'aria-hidden': 'true' }, this.balken),
      this.teile.mangel, this.teile.haus, this.teile.stadt,
      !g.bau && g.typ !== 'wohnhaus' && !this.istStadt(g) ? el('p', { class: 'beschreibung' }, a.beschreibung) : null,
      this.teile.ruine, this.zeilen, this.teile.mensch, this.teile.kurios, this.teile.tafel, this.meldung,
      !a.fest && g.typ !== 'ruine' && el('div', { class: 'abriss' }, this.abriss, this.zurueck),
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
    this.teil(this.teile.mangel, fehlt ?? null, () => [warenbild(fehlt!, 34), el('div', {}, el('strong', {}, g.stufe ? fehlt === 'kohle' ? 'Hier wird gefroren' : 'Hier wird gehungert' : `${WAREN[fehlt!].name} ${fehlt === 'gueter' ? 'fehlen' : 'fehlt'}`), el('p', {}, g.stufe ? `Dem ganzen Land fehlt ${WAREN[fehlt!].name}. Kauf schnell ein und stell mehr davon her.` : 'Stell mehr davon her oder kauf ein.')), knopf('Kaufen', 'kaufen', () => leitstand.schalteHandel(true, fehlt!))]);

    const stufe = g.bau ? null : g.stufe, hin = stufe && !fehlt ? /fehle?n?t? (Nahrung|Kohle|Güter|Strom)/.exec(g.lage.text)?.[1] : undefined, bild = ({ Nahrung: 'nahrung', Kohle: 'kohle', Güter: 'gueter' } as Record<string, Ware>)[hin ?? ''];
    this.teil(this.teile.haus, stufe ? [stufe, g.lage.text, a.wohnraum] : null, () => [
      el('ol', { class: 'stufenleiter' }, ...STUFEN.map((name, i) => el('li', { class: i + 1 < stufe! ? 'da' : i + 1 === stufe ? 'hier' : '' }, el('i', {}, String(i + 1)), name))),
      fehlt ? null : el('p', { class: 'aufstieg' }, bild ? warenbild(bild, 20) : hin === 'Strom' ? zeichen('strom', 20) : null, stufe === 3 ? 'Besser wohnt niemand im Land.' : hin ? `Damit daraus ein ${STUFEN[stufe!].replace('Gutes', 'gutes')} wird, ${hin === 'Güter' ? 'fehlen' : 'fehlt'} ${hin}.` : g.lage.art === 'gut' ? 'Alles da. Bald wird ausgebaut.' : g.lage.text.replace(/^[^:]+: /, '')),
      el('p', { class: 'leise' }, `Platz für ${a.wohnraum} Menschen`)]);

    const nr = leitstand.karte.bezirk[g.feld], b = this.istStadt(g) ? spiel.politik().bezirke[nr] : null, rund = b && ganzeProzent(b.zustimmung), trend = !b ? '' : b.trend >= 0.5 ? '▲ steigt' : b.trend <= -0.5 ? '▼ sinkt' : '', kern = b && spiel.staedte().find(x => x.feld === g.feld), eigen = kern && ['truemmer', 'offen'].includes(kern.innenstadt.stand) ? vorbehalt(leitstand, kern.name) : null;
    this.teil(this.teile.stadt, b && [rund, trend, b.einwohner, b.suchende, b.arbeitslose, b.problem, b.streik?.text, kern?.innenstadt, eigen?.an], () => [
      el('div', { class: 'anteil' }, lampe((['schlecht', 'achtung', 'gut'] as const)[laune(b!.zustimmung)]), el('b', {}, `${rund} %`), el('span', {}, `${imBezirk(b!.name)} für dich`), trend ? el('small', {}, trend) : null),
      el('div', { class: 'messer' }, el('i', { class: ['b-nein', 'b-achtung', 'b-ja'][laune(b!.zustimmung)], style: `width:${rund}%` }), el('em', { style: 'left:50%', title: 'So viel brauchst du für die Wahl' })),
      el('dl', {}, ...([['Einwohner', b!.einwohner], ['Ohne Wohnung', b!.suchende], ['Ohne Arbeit', b!.arbeitslose]] as const).map(([n, w]) => el('div', {}, el('dt', {}, n), el('dd', {}, String(Math.floor(w)))))),
      b!.streik ? el('p', { class: 'problem' }, el('strong', {}, b!.streik.text)) : null,
      b!.problem ? el('p', { class: 'problem' }, el('strong', {}, b!.problem.text), b!.problem.hilft) : el('p', { class: 'problem ruhig' }, el('strong', {}, 'Hier drückt gerade nichts.')),
      kern ? el('div', { class: 'innenstadt', 'data-stand': kern.innenstadt.stand }, el('p', {}, eigen && !eigen.an ? fuelle(ALTNEU.ihm, { name: eigen.wer }) : kern.innenstadt.text, kern.innenstadt.post ? el('small', {}, `${kern.innenstadt.post.bringt.join(', ')}. ${kern.innenstadt.post.von}: ${zitat(kern.innenstadt.post.text)}`) : null), kern.innenstadt.stand === 'offen' && (!eigen || eigen.an) ? knopf('Alt oder neu?', 'innenstadt', () => leitstand.zeigeEntscheidung(`i-${kern.name}`), 'haupt') : null) : null,
      eigen ? el('div', { class: 'reihe' }, knopf(fuelle(eigen.an ? ALTNEU.abgeben : ALTNEU.behalten, { stadt: eigen.stadt }), 'behalten', () => { leitstand.tue({ art: 'stadtvorbehalt', stadt: eigen.stadt, an: !eigen.an }); })) : null,
      el('div', { class: 'reihe' }, knopf('Im Büro ansehen', 'volk', () => leitstand.staat.schlageAuf('volk', { bezirk: nr })), leitstand.stimmung ? null : knopf('Stimmungskarte', 'karte', () => leitstand.schalteStimmung(true)))]);

    const { tafeln, bekanntmachung } = leitstand.satire, tafel = b && tafeln[g.feld], zettel = g.typ === 'sitz' ? bekanntmachung : null;
    this.teil(this.teile.tafel, tafel || zettel ? [tafel, zettel] : null, () => [tafel ? el('p', { class: 'tafel' }, tafel) : null, zettel ? el('p', { class: 'zettel' }, el('b', {}, 'Bekanntmachung'), zettel) : null]);

    const problem = a.raeumen ? spiel.pruefeAbriss(g.nr) : null, ruinen = leitstand.lage.gebaeude.filter(x => x.typ === 'ruine').length, ganz = a.raeumen?.stadt ?? null, stand = ganz && spiel.staedte().find(x => x.name === ganz.stadt);
    this.teil(this.teile.ruine, a.raeumen && [a.raeumen, problem, ruinen, stand?.text], () => [
      ganz && stand ? el('div', { class: 'fortschritt' }, el('strong', {}, ganz.stadt), el('span', {}, stand.text), el('div', { class: 'messer', 'aria-hidden': 'true' }, el('i', { class: 'b-ja', style: `width:${100 * stand.geraeumt / Math.max(1, stand.damals)}%` }))) : null,
      el('div', { class: 'tausch' }, el('span', { class: 'menge' }, el('i', { class: 'muenze gross' }), `${a.raeumen!.geld} Geld`), el('i', { class: 'pfeil' }, '→'), ...mengen(a.raeumen!.bringt)),
      problem ? el('p', { class: 'nein' }, problem) : null,
      // Alles auf einmal ist der übliche Weg. Wer sparen will, räumt Feld für Feld und kommt dabei von selbst zum nächsten.
      ganz && ganz.ruinen > 1 && ganz.bezahlbar > 1 ? el('button', { class: 'taste haupt breit', 'data-merk': 'alle', onclick: () => this.raeumeStadt(g.nr) }, ganz.bezahlbar < ganz.ruinen ? `${ganz.bezahlbar} von ${ganz.ruinen} Feldern räumen` : `Alle ${ganz.ruinen} Felder räumen`, el('small', {}, `${ganz.geld} Geld`)) : null,
      el('div', { class: 'reihe' }, el('button', { class: `taste${ganz && ganz.bezahlbar > 1 && ganz.ruinen > 1 ? '' : ' haupt'}`, 'data-merk': 'raeumen', disabled: !!problem, onclick: () => this.reisseAb() }, ganz && ganz.ruinen > 1 ? 'Nur dieses Feld' : 'Räumen'), ruinen > 1 ? knopf('Nächste Ruine', 'weiter', () => { leitstand.naechsteRuine(); }) : null)]);

    const m = stufe && leitstand.imLand ? spiel.buerger(g.nr) : null;
    this.teil(this.teile.mensch, m && [m.name, m.meinung, m.gut, m.grund], () => [
      buergerbild(m!.gruppe, m!.beruf), el('div', {}, el('strong', {}, `${m!.name}, ${m!.alter}`), el('p', { class: 'leise' }, `${m!.beruf}. ${m!.familie}.`)),
      el('blockquote', {}, zitat(m!.meinung)), m!.grund ? el('p', { class: `grund ${m!.gut ? 'ja' : 'nein'}` }, `${m!.gut ? 'Freut sich über' : 'Ärgert sich über'}: ${m!.grund.text}`) : null]);

    // Wo gebaut wird oder etwas fehlt, ist niemandem nach Scherzen.
    const k = g.bau || g.lage.art === 'problem' ? null : leitstand.kurioses.imHaus(g.nr);
    this.teil(this.teile.kurios, k && [k.text, k.zusatz], () => [el('span', {}, k!.text), k!.zusatz ? el('small', {}, k!.zusatz) : null]);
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
      if (b.dauer !== null && b.ausgang.length && b.rundweg > b.dauer) z.push(['Tipp', `Der Weg bremst: nur alle ${sek(b.rundweg)} eine Lieferung. ${this.leitstand.imLand ? 'Näher an einer Stadt gebaut, ginge es schneller.' : 'Ein Lagerhaus in der Nähe hilft.'}`]);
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
    if (!this.sicher && g.typ !== 'ruine') { this.sicher = true; this.aktualisiere(); return; }
    const e = this.leitstand.tue({ art: 'abreissen', gebaeude: g.nr });
    this.sicher = false;
    if (!e.ok) this.meldung.textContent = e.grund;
    else if (g.typ === 'ruine') this.weiter();
  }

  private raeumeStadt(nr: number): void {
    const e = this.leitstand.tue({ art: 'raeumeStadt', gebaeude: nr });
    if (!e.ok) this.meldung.textContent = e.grund;
  }

  /** Solange das Geld reicht, geht es gleich beim nächsten Feld weiter. Esc oder ein Klick daneben hört auf. */
  private weiter(): void {
    const { leitstand } = this, rest = leitstand.lage.gebaeude.find(g => g.typ === 'ruine');
    if (rest && leitstand.lage.staat.geld >= (leitstand.spiel.auskunft(rest.nr)?.raeumen?.geld ?? Infinity)) leitstand.naechsteRuine();
  }
}

function vorratsliste(liste: NonNullable<Auskunft['betrieb']>['ausgang']): HTMLElement {
  return el('span', { class: 'vorrat' }, ...liste.map(e => el('span', { title: WAREN[e.ware].name }, warenbild(e.ware, 17), ` ${e.da} / ${e.platz} `)));
}
