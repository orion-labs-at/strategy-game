import { BLAETTER, datum, imBezirk, type Befehl, type Gesetz, type Grund, type Haltung, type PolitikAnsicht, type Steuer } from '../schnittstelle';
import { el } from './dom';
import type { Leitstand } from './leitstand';

type Blatt = 'volk' | 'parlament' | 'presse';
const REITER: [Blatt, string][] = [['volk', 'Volk'], ['parlament', 'Parlament'], ['presse', 'Presse']];

const rund = (n: number): string => { const r = Math.round(n); return r > 0 ? `+${r}` : r < 0 ? `−${-r}` : '0'; };
const monate = (n: number): string => n === 0 ? 'diesen Monat' : n === 1 ? 'in 1 Monat' : `in ${n} Monaten`;
const SVG = 'http://www.w3.org/2000/svg';

/** Großes Fenster für alles Politische. Das Spiel läuft weiter, solange es offen ist. */
export class Staatsbuero {
  offen = false;
  private reiter: Blatt = 'parlament';
  /** Gesetz und Stufe, die gerade geprüft werden */
  private entwurf: { gesetz: Gesetz; stufe: number } | null = null;
  /** Steuer und Satz, die gerade geprüft werden */
  private satz: { was: Steuer; satz: number } | null = null;
  private fehler = '';
  private stand = '';
  private kasten = el('section', { class: 'staatsbuero', 'aria-label': 'Volk, Parlament und Presse', hidden: true });

  constructor(private leitstand: Leitstand) { leitstand.wurzel.append(this.kasten); }

  schalte(offen: boolean): void {
    if (this.offen === offen) return;
    this.offen = offen;
    this.kasten.hidden = !offen;
    this.stand = '';
    this.fehler = '';
    document.body.classList.toggle('staat-offen', offen);
  }

  aktualisiere(): void {
    if (!this.offen) return;
    const q = this.leitstand.spiel.politik();
    // Nur neu aufbauen, wenn sich etwas Sichtbares geändert hat. Sonst verlöre die Tastatur ihren Platz.
    const stand = JSON.stringify([this.reiter, this.entwurf, this.satz, this.fehler, q, Math.floor(this.leitstand.lage.staat.geld / 5)], (_, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v);
    if (stand === this.stand) return;
    this.stand = stand;
    const fokus = (document.activeElement as HTMLElement | null)?.dataset?.merk, oben = this.kasten.querySelector('.blatt')?.scrollTop ?? 0;
    this.kasten.replaceChildren(
      el('div', { class: 'reiter', role: 'tablist' },
        ...REITER.map(([nr, name]) => el('button', { role: 'tab', 'data-merk': `r-${nr}`, 'aria-selected': String(this.reiter === nr), onclick: () => { this.reiter = nr; this.fehler = ''; this.aktualisiere(); } }, name)),
        el('button', { class: 'zu', title: 'Schließen (P)', 'aria-label': 'Schließen', onclick: () => this.leitstand.schalteStaat(false) }, '×')),
      el('div', { class: 'blatt' }, this.reiter === 'volk' ? this.volk(q) : this.reiter === 'parlament' ? this.parlament(q) : this.presse(q)));
    this.kasten.querySelector('.blatt')!.scrollTop = oben;
    if (fokus) this.kasten.querySelector<HTMLElement>(`[data-merk="${fokus}"]`)?.focus();
  }

  private tue(b: Befehl): void {
    const e = this.leitstand.spiel.befehl(b);
    this.fehler = e.ok ? '' : e.grund;
    if (e.ok && b.art === 'antrag') this.entwurf = null;
    if (e.ok && b.art === 'steuer') this.satz = null;
    this.leitstand.zeigeAn();
  }

  /* ---------- Volk ---------- */

  private volk(q: PolitikAnsicht): HTMLElement {
    const v = q.versprechen;
    return el('div', { class: 'zwei' },
      el('div', {},
        el('div', { class: 'gesamt' }, el('b', {}, `${Math.round(q.zustimmung)} %`), el('div', {}, el('strong', {}, 'stehen hinter dir'), el('p', {}, `Wahl ${monate(q.wahl.in)}, ${q.wahl.datum}. Du brauchst ${q.noetig} %.`)), verlauf(q)),
        ...q.gruppen.map(g => el('article', { class: 'gruppe' },
          el('header', {}, el('strong', {}, g.name), el('span', {}, `${Math.round(g.anteil * 100)} % der Wähler`), el('b', { class: g.wert < 40 ? 'nein' : g.wert < q.noetig ? 'achtung' : 'ja' }, `${Math.round(g.wert)} %`)),
          balken(g.wert, q.noetig),
          el('p', {}, `Will: ${g.will}`),
          gruende(g.gruende.slice(0, 6)))),
        el('h3', {}, q.bezirke.length > 1 ? 'Deine Bezirke' : 'Dein Bezirk'),
        q.umfrage && el('p', { class: q.umfrage.anteil < q.umfrage.noetig ? 'achtung' : 'ja' }, `Umfrage: ${Math.round(q.umfrage.anteil)} % würden dich heute wählen.${q.bezirke.length > 1 ? ` Am wenigsten ${imBezirk(q.bezirke[q.umfrage.schwach].name)}.` : ''}`),
        q.letzteWahl && el('p', { class: 'leise' }, `Letzte Wahl, ${q.letzteWahl.datum}: ${Math.round(q.letzteWahl.anteil)} %.`),
        ...q.bezirke.map(b => this.bezirk(q, b))),
      el('div', {},
        ...this.haushalt(q),
        this.fehler && el('p', { class: 'nein', role: 'alert' }, this.fehler),
        el('h3', {}, 'Rede ans Volk'),
        el('p', { class: 'leise' }, `Ein Versprechen hebt die Stimmung sofort. Nach ${v.frist} Monaten wird abgerechnet.`),
        v.laufend
          ? el('div', { class: 'laufend' }, el('strong', {}, v.laufend.titel), el('p', {}, v.laufend.text), el('p', { class: v.laufend.erfuellt ? 'ja' : 'achtung' }, `Abrechnung ${monate(v.laufend.in)}. ${v.laufend.erfuellt ? 'Im Moment erfüllt.' : 'Noch nicht erfüllt.'}`))
          : el('div', { class: 'liste' }, ...v.angebot.map(a => el('button', { class: 'wahl', disabled: !!a.problem, 'data-merk': `v-${a.nr}`, onclick: () => this.tue({ art: 'versprechen', was: a.nr }) }, el('strong', {}, a.titel), el('span', {}, a.erfuellt ? 'Schon erreicht' : a.problem ?? a.text)))),
        el('p', { class: v.glaubwuerdig < 0.6 ? 'achtung' : 'leise' }, `Glaubwürdigkeit: ${Math.round(v.glaubwuerdig * 100)} %. ${v.glaubwuerdig < 0.6 ? 'Gebrochene Zusagen wirken nach.' : 'Man nimmt dich beim Wort.'}`),
        el('h3', {}, 'So entsteht Stimmung'),
        el('p', { class: 'leise' }, 'Die Zahlen links sind die Ursachen. Die Stimmung folgt ihnen langsam. Gruppen ziehen sich gegenseitig mit, und eine Bewegung trägt sich eine Weile selbst. Jedes Jahr erwarten die Leute etwas bessere Wohnungen.')));
  }

  private bezirk(q: PolitikAnsicht, b: PolitikAnsicht['bezirke'][number]): HTMLElement {
    return el('article', { class: 'gruppe' },
      el('header', {}, el('strong', {}, b.name), el('span', {}, `${Math.floor(b.einwohner)} Einwohner, ${b.suchende} ohne Wohnung, ${b.arbeitslose} ohne Arbeit`), el('b', { class: b.zustimmung < 40 ? 'nein' : b.zustimmung < q.noetig ? 'achtung' : 'ja' }, `${Math.round(b.zustimmung)} %`)),
      balken(b.zustimmung, q.noetig),
      el('p', {}, b.gruppen.map(g => `${g.name} ${Math.round(g.wert)} %`).join(', ')),
      b.streik && el('p', { class: 'nein' }, b.streik.text),
      b.problem && el('p', { class: 'achtung' }, `${b.problem.text} ${b.problem.hilft}`),
      el('button', { class: 'wahl', disabled: !!b.besuch, 'data-merk': `b-${b.nr}`, onclick: () => this.tue({ art: 'besuch', bezirk: b.nr }) }, el('strong', {}, 'Hinfahren und zuhören'), el('span', {}, b.besuch ?? `Hebt hier die Stimmung um ${q.besuch.wirkung}. Kostet ${q.besuch.kosten} Geld.`)));
  }

  /** Drei Steuern und die Kasse des letzten Monats */
  private haushalt(q: PolitikAnsicht): HTMLElement[] {
    const { steuern, einnahmen, ausgaben, einmalig, saldo } = q.haushalt, zeile = (z: { name: string; geld: number }, mal = 1) => el('li', { class: z.geld * mal > 0 ? 'ja' : 'nein' }, `${z.name} ${rund(z.geld * mal)}`);
    return [
      el('h3', {}, 'Steuern'),
      ...steuern.map(s => {
        const e = this.satz?.was === s.nr ? this.satz : null, probe = e && this.leitstand.spiel.pruefeSteuer(s.nr, e.satz);
        const dreh = (um: number, zeichen: string) => el('button', {
          class: 'stufe', disabled: (e?.satz ?? s.satz) + um < s.min || (e?.satz ?? s.satz) + um > s.max, 'data-merk': `s-${s.nr}-${um}`, 'aria-label': `${s.name} ${um > 0 ? 'erhöhen' : 'senken'}`,
          onclick: () => { const satz = (e?.satz ?? s.satz) + um; this.fehler = ''; this.satz = satz === s.satz ? null : { was: s.nr, satz }; this.aktualisiere(); },
        }, zeichen);
        return el('article', { class: 'gruppe steuer' },
          el('header', {}, el('strong', {}, s.name), el('span', {}, `bringt ${Math.round(s.einnahme)} Geld im Monat`), dreh(-s.schritt, '−'), el('b', { class: e ? 'achtung' : '' }, `${e?.satz ?? s.satz} %`), dreh(s.schritt, '+')),
          el('p', {}, s.zahlt),
          probe && el('ul', { class: 'folgen' }, el('li', { class: probe.mehr > 0 ? 'ja' : 'nein' }, `${rund(probe.mehr)} Geld im Monat`), ...probe.folgen.map(f => el('li', { class: f.gut ? 'ja' : 'nein' }, f.text))),
          probe && (probe.problem ? el('p', { class: 'achtung' }, probe.problem) : el('button', { class: 'taste haupt', 'data-merk': `s-${s.nr}`, onclick: () => this.tue({ art: 'steuer', was: s.nr, satz: e.satz }) }, `Auf ${e.satz} % setzen`)));
      }),
      el('h3', {}, 'Kasse im letzten Monat'),
      el('ul', { class: 'folgen' }, ...einnahmen.map(z => zeile(z)), ...ausgaben.map(z => zeile(z, -1))),
      el('p', { class: saldo < 0 ? 'nein' : 'ja' }, `Bleibt im Monat: ${rund(saldo)} Geld`),
      einmalig.length ? el('p', { class: 'leise' }, `Dazu einmalig: ${einmalig.map(z => `${z.name} ${rund(-z.geld)}`).join(', ')}`) : el('span', {}),
    ];
  }

  /* ---------- Parlament ---------- */

  private parlament(q: PolitikAnsicht): HTMLElement {
    const e = this.entwurf, a = q.antrag, lage = a ?? (e && this.leitstand.spiel.pruefeAntrag(e.gesetz, e.stufe));
    const gesetz = e && q.gesetze.find(g => g.nr === e.gesetz)!;
    return el('div', { class: 'zwei parlament' },
      el('div', {},
        halbrund(q, lage?.haltungen ?? null),
        lage ? el('p', { class: `stimmen ${lage.ja >= lage.noetig ? 'ja' : 'nein'}` }, el('b', {}, String(lage.ja)), ` von ${lage.noetig} nötigen Stimmen`) : el('p', { class: 'stimmen leise' }, 'Wähle rechts ein Gesetz. Du siehst sofort, wer zustimmt.'),
        a ? this.verhandlung(q, a) : e && gesetz ? this.vorlage(gesetz, e.stufe) : null,
        this.fehler && el('p', { class: 'nein', role: 'alert' }, this.fehler),
        el('ul', { class: 'parteien' }, ...q.parteien.map(p => {
          const h = lage?.haltungen.find(x => x.partei === p.nr);
          return el('li', {},
            el('i', { class: 'punkt', style: `--farbe:${p.farbe}` }), el('strong', {}, p.name), el('span', { class: 'sitze' }, `${p.sitze} Sitze`),
            h ? el('b', { class: h.ja === h.sitze ? 'ja' : h.ja ? 'achtung' : 'nein' }, h.ja === h.sitze ? 'Ja' : h.ja ? 'gespalten' : 'Nein') : el('span', {}),
            h ? gruende(h.gruende) : null,
            p.schuld ? el('p', { class: 'achtung' }, `Du schuldest: ${p.schuld.text}, ${monate(p.schuld.in)}`) : p.grollt ? el('p', { class: 'nein' }, 'Grollt nach deinem Wortbruch') : null);
        }))),
      el('div', { class: 'gesetze' }, ...q.gesetze.map(g => el('article', {},
        el('header', {}, el('strong', {}, g.name), el('span', {}, g.verfassung ? `${g.frage} Zwei Drittel nötig.` : g.frage)),
        el('div', { class: 'stufen' }, ...g.stufen.map((s, i) => {
          const gilt = i === g.stufe, imEntwurf = a ? a.gesetz === g.nr && a.stufe === i : e?.gesetz === g.nr && e.stufe === i;
          return el('button', {
            class: `stufe${gilt ? ' gilt' : ''}${imEntwurf ? ' entwurf' : ''}`, disabled: gilt || !!a || g.sperre > 0, 'data-merk': `g-${g.nr}-${i}`, 'aria-pressed': String(!!imEntwurf),
            onclick: () => { this.fehler = ''; this.entwurf = imEntwurf ? null : { gesetz: g.nr, stufe: i }; this.aktualisiere(); },
          }, s.name, gilt ? el('small', {}, g.anlauf < 1 ? `gilt, wirkt zu ${Math.round(g.anlauf * 100)} %` : 'gilt') : null);
        })),
        g.sperre > 0 ? el('p', { class: 'leise' }, `Neue Abstimmung ${monate(g.sperre)} möglich`) : null))));
  }

  private vorlage(g: PolitikAnsicht['gesetze'][number], stufe: number): HTMLElement {
    return el('div', { class: 'vorlage' },
      el('strong', {}, `${g.name}: ${g.stufen[stufe].name}`),
      el('ul', { class: 'folgen' }, ...g.stufen[stufe].folgen.map(f => el('li', { class: f.gut ? 'ja' : 'nein' }, f.text))),
      el('button', { class: 'taste haupt', 'data-merk': 'antrag', onclick: () => this.tue({ art: 'antrag', gesetz: g.nr, stufe }) }, 'Antrag einbringen'),
      el('p', { class: 'leise' }, 'Abgestimmt wird nach 3 Monaten. Bis dahin kannst du Stimmen gewinnen.'));
  }

  private verhandlung(q: PolitikAnsicht, a: NonNullable<PolitikAnsicht['antrag']>): HTMLElement {
    const kaeuflich = q.parteien.filter(p => p.wunsch && !p.schuld && !p.grollt && !a.zusagen.includes(p.nr) && (a.haltungen.find(h => h.partei === p.nr)!.ja < p.sitze));
    return el('div', { class: 'vorlage' },
      el('strong', {}, `${a.text}`), el('p', { class: 'achtung' }, `Abstimmung ${monate(a.in)}`),
      el('div', { class: 'liste' },
        ...kaeuflich.map(p => el('button', { class: 'wahl', 'data-merk': `z-${p.nr}`, onclick: () => this.tue({ art: 'zusage', partei: p.nr }) }, el('strong', {}, `${p.name} gewinnen`), el('span', {}, `Du versprichst ihr „${p.wunsch}“ binnen 14 Monaten`))),
        el('button', { class: 'wahl', disabled: a.rede || q.rede.sperre > 0, 'data-merk': 'rede', onclick: () => this.tue({ art: 'rede' }) }, el('strong', {}, 'Rede im Rundfunk'), el('span', {}, a.rede ? 'Gehalten. Die Straße macht Druck.' : q.rede.sperre > 0 ? `Wieder ${monate(q.rede.sperre)} möglich` : `Macht Druck auf alle Parteien. Kostet ${q.rede.kosten} Geld.`)),
        el('button', { class: 'wahl', 'data-merk': 'zurueck', onclick: () => this.tue({ art: 'zurueckziehen' }) }, el('strong', {}, 'Antrag zurückziehen'), el('span', {}, 'Du verlierst nichts außer Zeit'))));
  }

  /* ---------- Presse ---------- */

  private presse(q: PolitikAnsicht): HTMLElement {
    if (!q.zeitung.length) return el('p', { class: 'leer' }, 'Noch ist nichts geschehen, worüber die Blätter streiten. Bring ein Gesetz ein oder versprich deinem Volk etwas.');
    const [neu, ...alt] = q.zeitung;
    return el('div', { class: 'zeitungen' },
      el('p', { class: 'leise' }, `${datum(neu.monat)}: ${neu.anlass}`),
      el('div', { class: 'titelseiten' }, ...neu.texte.map((t, i) => el('article', { class: `zeitung ${t.blatt}${i ? '' : ' erste'}` }, el('header', {}, el('strong', {}, BLAETTER[t.blatt].name), el('span', {}, BLAETTER[t.blatt].art)), el('h3', {}, t.text)))),
      alt.length ? el('h3', {}, 'Frühere Ausgaben') : null,
      el('ul', { class: 'archiv' }, ...alt.slice(0, 10).map(a => el('li', {}, el('time', {}, datum(a.monat)), el('strong', {}, a.anlass), el('span', {}, a.texte.map(t => `${BLAETTER[t.blatt].name}: ${t.text}`).join(' · '))))));
  }
}

/* ---------- Bausteine ---------- */

const gruende = (liste: readonly Grund[]): HTMLElement => el('ul', { class: 'gruende' }, ...liste.map(([text, w]) => el('li', { class: w > 0 ? 'ja' : w < 0 ? 'nein' : '' }, `${text} ${rund(w)}`)));

const balken = (wert: number, marke: number): HTMLElement => el('div', { class: 'messer', 'aria-hidden': 'true' },
  el('i', { style: `width:${wert}%`, class: wert < 40 ? 'b-nein' : wert < marke ? 'b-achtung' : 'b-ja' }), el('em', { style: `left:${marke}%` }));

function svg(name: string, eig: Record<string, string | number>, ...kinder: Node[]): SVGElement {
  const e = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(eig)) e.setAttribute(k, String(v));
  e.append(...kinder);
  return e;
}

/** Kurve der letzten Monate mit der 50-%-Linie */
function verlauf(q: PolitikAnsicht): HTMLElement {
  const v = q.verlauf.slice(-48), y = (w: number) => 46 - (Math.max(20, Math.min(80, w)) - 20) / 60 * 42;
  const punkte = v.map((w, i) => `${(i / Math.max(1, v.length - 1)) * 150},${y(w).toFixed(1)}`).join(' ');
  const bild = svg('svg', { viewBox: '0 0 154 50', width: 154, height: 50, role: 'img', 'aria-label': 'Verlauf der Zustimmung' },
    svg('line', { x1: 0, x2: 150, y1: y(q.noetig), y2: y(q.noetig), stroke: '#a9b8b0', 'stroke-dasharray': '3 3' }), svg('polyline', { points: punkte, fill: 'none', stroke: '#e6b93a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  const h = el('div', { class: 'verlauf' });
  h.append(bild);
  return h;
}

/** 100 Sitze im Halbrund. Bei einem Antrag leuchten die Ja-Stimmen, Nein-Stimmen sind nur ein Ring. */
function halbrund(q: PolitikAnsicht, haltungen: readonly Haltung[] | null): HTMLElement {
  const plaetze: { x: number; y: number; w: number }[] = [], reihen = [14, 17, 20, 23, 26];
  reihen.forEach((n, r) => { const radius = 78 + r * 21; for (let i = 0; i < n; i++) { const w = Math.PI * (i / (n - 1)); plaetze.push({ x: 180 - Math.cos(w) * radius, y: 176 - Math.sin(w) * radius, w }); } });
  plaetze.sort((a, b) => a.w - b.w);
  // Von links nach rechts: Bund der Arbeit, Aufbaubund, Hofbund, Freie Wirtschaft
  const folge = ['arbeiterpartei', 'volksbund', 'hofbund', 'wirtschaft'] as const, kreise: SVGElement[] = [];
  let k = 0;
  for (const nr of folge) {
    const p = q.parteien.find(x => x.nr === nr)!, ja = haltungen ? haltungen.find(h => h.partei === nr)!.ja : p.sitze;
    for (let i = 0; i < p.sitze && k < plaetze.length; i++, k++) {
      const dafuer = i < ja, { x, y } = plaetze[k];
      kreise.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: dafuer ? 7.4 : 6, fill: dafuer ? p.farbe : '#1c2b2a', stroke: p.farbe, 'stroke-width': dafuer ? 0 : 2.4, opacity: dafuer ? 1 : 0.75 }));
    }
  }
  const text = haltungen ? q.parteien.map(p => `${p.name} ${haltungen.find(h => h.partei === p.nr)!.ja} von ${p.sitze}`).join(', ') : q.parteien.map(p => `${p.name} ${p.sitze}`).join(', ');
  const pult = svg('text', { x: 180, y: 170, 'text-anchor': 'middle', fill: '#a9b8b0', 'font-size': 13 });
  pult.textContent = '100 Sitze';
  const h = el('div', { class: 'halbrund' });
  h.append(svg('svg', { viewBox: '0 0 360 186', role: 'img', 'aria-label': `Parlament: ${text}` }, ...kreise, pult));
  return h;
}

