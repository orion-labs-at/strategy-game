import type { Gesetz, Haltung, Partei, PolitikAnsicht } from '../../schnittstelle';
import { zettelchen } from './album';
import { h, inMonaten, mitZeichen, nochMonate, svg } from './baustein';
import type { Buero, Seite, Ziel } from './blatt';
import { folgenblock } from './folgenblock';

/** Sitzordnung von links nach rechts und Plätze je Reihe, zusammen 100 */
const SITZORDNUNG: readonly Partei[] = ['arbeiterpartei', 'volksbund', 'hofbund', 'wirtschaft'], REIHEN = [14, 17, 20, 23, 26];
type Gesetzansicht = PolitikAnsicht['gesetze'][number];

/** Links alle Gesetze, rechts das Parlament. Wer links eine Fassung antippt, sieht rechts Folgen und Stimmen. */
export class Gesetze implements Seite {
  private entwurf: { gesetz: Gesetz; stufe: number } | null = null;

  constructor(private readonly b: Buero) {}
  vergiss(): void { this.entwurf = null; }
  ziele({ gesetz, stufe }: Ziel): void {
    const g = this.b.leitstand.spiel.politik().gesetze.find(x => x.nr === gesetz);
    if (!g) return;
    const s = stufe ?? (g.stufe + 1 < g.stufen.length ? g.stufe + 1 : g.stufe - 1);
    this.entwurf = s === g.stufe ? null : { gesetz: g.nr, stufe: s };
  }

  zeige(): HTMLElement {
    const q = this.b.politik, a = q.antrag;
    // Was inzwischen gilt, ist kein Entwurf mehr.
    if (this.entwurf && q.gesetze.find(g => g.nr === this.entwurf!.gesetz)!.stufe === this.entwurf.stufe) this.entwurf = null;
    const e = a ? { gesetz: a.gesetz, stufe: a.stufe } : this.entwurf, lage = a ?? (e && this.b.leitstand.spiel.pruefeAntrag(e.gesetz, e.stufe)), g = e && q.gesetze.find(x => x.nr === e.gesetz)!;
    return h('div', { class: 'bu-gesetze' },
      h('section', { class: 'bu-bogen bu-register', 'aria-label': 'Gesetze' },
        h('header', {}, h('h2', {}, 'Gesetze'), h('p', {}, a ? 'Ein Antrag läuft. Danach ist das nächste Gesetz dran.' : 'Tipp eine Fassung an. Rechts siehst du Folgen und Stimmen.')),
        ...q.gesetze.map(x => this.gesetz(x, e?.gesetz === x.nr ? e.stufe : null, !!a))),
      h('section', { class: 'bu-bogen bu-saal', 'aria-label': 'Parlament' },
        h('div', { class: 'bu-abstimmung' }, halbrund(q, lage?.haltungen ?? null), this.ergebnis(lage), e && g ? this.vorlage(g, e.stufe) : h('p', { class: 'bu-still', 'data-merk': 'vorlage' }, 'Kein Antrag auf dem Tisch. Such dir links ein Gesetz aus, dann zeigt jede Partei, wie sie stimmen würde.')),
        a && this.werkzeug(a),
        h('ul', { class: 'bu-parteien' }, ...SITZORDNUNG.map(nr => this.partei(q.parteien.find(p => p.nr === nr)!, lage?.haltungen.find(x => x.partei === nr)))),
        !lage && h('ol', { class: 'bu-weg', 'data-merk': 'weg' }, h('li', {}, h('b', {}, 'Antippen'), 'Du siehst Folgen und Stimmen. Das kostet nichts.'), h('li', {}, h('b', {}, 'Einbringen'), 'Drei Monate wird geredet. Du kannst Zusagen machen und im Rundfunk sprechen.'), h('li', {}, h('b', {}, 'Abstimmen'), 'Reicht die Mehrheit, wächst die Wirkung über Monate.'))));
  }

  private gesetz(g: Gesetzansicht, gewaehlt: number | null, laeuft: boolean): HTMLElement {
    return h('article', { class: `bu-gesetz${gewaehlt === null ? '' : ' an'}`, 'data-merk': g.nr },
      h('div', {}, h('h3', {}, g.name), h('p', {}, g.sperre > 0 ? `Ruht ${nochMonate(g.sperre)}.` : g.frage, g.verfassung && ' Braucht zwei Drittel.')),
      h('div', { class: 'bu-fassungen', role: 'group', 'aria-label': g.name }, ...g.stufen.map((s, i) => {
        const gilt = i === g.stufe;
        return h('button', { class: gilt ? 'gilt' : '', 'data-merk': `s${i}`, 'aria-pressed': String(gewaehlt === i), disabled: gilt || laeuft || g.sperre > 0, onclick: () => { this.entwurf = gewaehlt === i ? null : { gesetz: g.nr, stufe: i }; this.b.neu(); } },
          s.name, gilt && h('small', {}, g.anlauf < 1 ? `gilt, wirkt erst zu ${Math.round(g.anlauf * 100)} %` : 'gilt'));
      })));
  }

  private ergebnis(lage: { ja: number; noetig: number } | null): HTMLElement {
    return h('div', { class: `bu-ergebnis${lage ? lage.ja >= lage.noetig ? ' ja' : ' nein' : ''}`, 'data-merk': 'ergebnis' },
      h('p', {}, h('b', {}, lage ? String(lage.ja) : '100'), h('span', {}, lage ? `von ${lage.noetig} nötigen Stimmen` : 'Sitze im Parlament')),
      lage && h('div', { class: 'bu-mehrheit', 'aria-hidden': 'true' }, h('u', { style: `width:${lage.ja}%` }), h('i', { style: `left:${lage.noetig}%` })),
      lage && h('p', {}, h('strong', {}, lage.ja >= lage.noetig ? 'Es käme durch' : `Es fehlen ${lage.noetig - lage.ja}`)));
  }

  private vorlage(g: Gesetzansicht, stufe: number): HTMLElement {
    const { b } = this, a = b.politik.antrag, titel = `${g.name}: ${g.stufen[stufe].name}`;
    return h('div', { class: 'bu-vorlage', 'data-merk': 'vorlage' },
      h('h3', {}, titel), a ? h('p', { class: 'achtung' }, `Abstimmung ${inMonaten(a.in)}. Bis dahin kannst du Stimmen gewinnen.`) : null,
      folgenblock(g.stufen[stufe].folgen, b.politik.gruppen.map(x => x.name)),
      !a && h('div', { class: 'bu-knoepfe' }, h('button', { class: 'bu-taste haupt', 'data-merk': 'antrag', onclick: () => b.tue({ art: 'antrag', gesetz: g.nr, stufe }, `Eingebracht: ${titel}. In drei Monaten wird abgestimmt.`) }, 'Antrag einbringen'), h('p', {}, 'Abgestimmt wird nach 3 Monaten.')),
      // Neben dem Ergebnis ist Platz. Darunter schöbe der Zettel mitten im Werben um Stimmen alle Knöpfe weg.
      zettelchen(b.leitstand.kurioses.aufBlatt('gesetze')));
  }

  private werkzeug(a: NonNullable<PolitikAnsicht['antrag']>): HTMLElement {
    const { rede } = this.b.politik, fehlt = Math.ceil(rede.kosten - this.b.leitstand.lage.staat.geld), problem = a.rede ? 'Gehalten. Die Straße macht Druck.' : rede.sperre > 0 ? `Wieder möglich ${inMonaten(rede.sperre)}.` : fehlt > 0 ? `Eine Rede kostet ${rede.kosten} Geld. Es ${fehlt === 1 ? 'fehlt' : 'fehlen'} ${fehlt}.` : null;
    return h('div', { class: 'bu-werkzeug', 'data-merk': 'werkzeug' },
      h('div', {}, h('button', { class: 'bu-taste', 'data-merk': 'rede', disabled: !!problem, onclick: () => this.b.tue({ art: 'rede' }, 'Deine Rede lief im Rundfunk. Jetzt reden alle darüber.') }, 'Rede im Rundfunk'), h('p', {}, problem ?? `Macht Druck auf alle Parteien. Kostet ${rede.kosten} Geld.`)),
      h('div', {}, h('button', { class: 'bu-taste', 'data-merk': 'zurueck', onclick: () => this.b.tue({ art: 'zurueckziehen' }, 'Der Antrag ist vom Tisch.') }, 'Antrag zurückziehen'), h('p', {}, 'Kostet dich nur Zeit.')));
  }

  private partei(p: PolitikAnsicht['parteien'][number], x: Haltung | undefined): HTMLElement {
    const a = this.b.politik.antrag, kaeuflich = a && p.wunsch && !p.schuld && !p.grollt && !a.zusagen.includes(p.nr) && !!x && x.ja < p.sitze, urteil = x && (x.ja === x.sitze ? ['ja', 'Ja'] : x.ja ? ['achtung', `${x.ja} Ja`] : ['nein', 'Nein']);
    return h('li', { 'data-merk': p.nr, style: `--farbe:${p.farbe}` },
      h('div', { class: 'bu-partei' }, h('strong', {}, p.name), h('span', {}, `${p.sitze} Sitze`), urteil && h('b', { class: urteil[0] }, urteil[1])),
      x && h('ul', { class: 'bu-motive' }, ...x.gruende.slice(0, 3).map(([t, w]) => h('li', { class: w < 0 ? 'nein' : 'ja' }, h('b', {}, mitZeichen(w)), t))),
      p.schuld ? h('p', { class: 'achtung' }, `Du schuldest: ${p.schuld.text}, ${nochMonate(p.schuld.in)}`) : p.grollt ? h('p', { class: 'nein' }, 'Grollt nach deinem Wortbruch') : !x && p.wunsch ? h('p', {}, `Wünscht sich ${p.wunsch}`) : null,
      kaeuflich && h('button', { class: 'bu-taste klein', 'data-merk': 'zusage', title: `Du musst das Gesetz binnen 14 Monaten einbringen.`, onclick: () => this.b.tue({ art: 'zusage', partei: p.nr }, `Zugesagt: ${p.wunsch}. Du hast 14 Monate.`) }, `Zusagen: ${p.wunsch}`));
  }
}

/** 100 Sitze im Halbrund. Bei einem Antrag sind Ja-Stimmen voll, Nein-Stimmen nur ein Ring. */
function halbrund(q: PolitikAnsicht, haltungen: readonly Haltung[] | null): SVGElement {
  const plaetze = REIHEN.flatMap((n, r) => Array.from({ length: n }, (_, i) => { const w = Math.PI * i / (n - 1), radius = 78 + r * 21; return { x: 180 - Math.cos(w) * radius, y: 176 - Math.sin(w) * radius, w }; })).sort((a, b) => a.w - b.w);
  const farben = SITZORDNUNG.flatMap(nr => { const p = q.parteien.find(x => x.nr === nr)!, ja = haltungen?.find(x => x.partei === nr)?.ja ?? p.sitze; return Array.from({ length: p.sitze }, (_, i) => ({ farbe: p.farbe, ja: i < ja })); });
  const text = q.parteien.map(p => haltungen ? `${p.name} ${haltungen.find(x => x.partei === p.nr)!.ja} von ${p.sitze}` : `${p.name} ${p.sitze}`).join(', ');
  return svg('svg', { class: 'bu-halbrund', viewBox: '0 0 360 186', role: 'img', 'aria-label': `Parlament: ${text}` },
    ...plaetze.slice(0, farben.length).map(({ x, y }, i) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: farben[i].ja ? 7.6 : 6.2, class: farben[i].ja ? 'ja' : 'nein', style: `--farbe:${farben[i].farbe}` })),
    svg('path', { d: 'M140 184Q142 158 180 158T220 184Z', class: 'pult' }));
}
