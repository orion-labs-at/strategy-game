import { laune, LAUNEN } from '../../ansicht/stimmungsbild';
import { BERATERIN, BLAETTER, datum, fuelle, ganzeProzent, GEGNERRAHMEN, WERKREGEL, WERKTEXTE, zitat, type Beratung, type Entscheidung, type Vergleichszeile } from '../../schnittstelle';
import { istNachricht } from '../titelblatt';
import { bild, ganz, h, inMonaten, menge, mitZeichen, nochMonate, pfeil } from './baustein';
import type { Buero, Seite } from './blatt';
import { draengendster } from './drang';
import { druckbild, gesicht, lampe, radio, reisszwecke, telefon } from './zeichnung';
import { launenfeld, wandkarte } from './wandkarte';

/** So viele Depeschen liegen einzeln da, der Rest steht als Zahl darunter. */
const DEPESCHEN = 3;
const HERKUNFT: Record<Entscheidung['art'], string> = { ereignis: 'Depesche', angebot: 'Angebot', ziel: 'Ziel', versprechen: 'Wahlkampf', innenstadt: 'Stadtbild', duell: 'Rundfunk' };
/** Was auf die Unterlage passt. Eine Innenstadt eilt nie: Sie macht dem Leserbrief Platz und verdeckt nicht, was als Nächstes ansteht. */
export function unterlage(fragen: readonly Entscheidung[], brief: boolean): { zeigt: readonly Entscheidung[]; termine: number } {
  const andere = fragen.filter(e => e.art !== 'innenstadt'), stadt = fragen.length > andere.length;
  return { zeigt: brief && andere.length < DEPESCHEN && fragen.length >= DEPESCHEN ? andere : fragen.slice(0, DEPESCHEN), termine: andere.length ? 0 : DEPESCHEN - (stadt ? 1 + Number(brief) : 0) };
}
const [AMTSANTRITT] = datum(0).split(' ');

/** Was sich seit dem Amtsantritt am stärksten bewegt hat. Zustimmung und Trümmer stehen immer dabei. */
export function auffaellig(zeilen: readonly Vergleichszeile[], zahl: number): Vergleichszeile[] {
  const wucht = (z: Vergleichszeile): number => (/^(Trümmer|Zustimmung)/.test(z.name) ? 100 : 0) + Math.abs(z.heute - z.damals) / Math.max(4, z.damals, z.heute);
  const vorn = [...zeilen].sort((a, b) => wucht(b) - wucht(a)).slice(0, zahl);
  return zeilen.filter(z => vorn.includes(z));
}

/** Erste Seite im Büro. Alles, was hier steht, ist von heute, und was sich anklicken lässt, hebt sich vom Tisch. */
export class Schreibtisch implements Seite {
  constructor(private readonly b: Buero) {}

  zeige(): HTMLElement {
    const { spiel, akte } = this.b.leitstand, fragen = this.b.leitstand.offeneFragen(), brief = spiel.leserbrief(), wartet = fragen.some(akte.meldetSich);
    return h('div', { class: 'bu-raum' },
      h('div', { class: 'bu-wand', 'aria-hidden': 'true' }), h('div', { class: 'bu-platte', 'aria-hidden': 'true' }),
      h('div', { class: 'bu-szene' },
        this.karte(), this.vergleich(), this.kalender(), this.staatsziel(),
        h('div', { class: `bu-ding bu-lampe${wartet ? ' an' : ''}`, 'aria-hidden': 'true', title: wartet ? 'Die Lampe brennt, solange etwas offen ist.' : '' }, lampe()),
        this.radio(), this.zeitung(), this.depeschen(fragen, brief), this.zettel(), this.akten(), this.kasse(), this.telefon()));
  }

  /* ---------- An der Wand ---------- */

  private karte(): HTMLElement {
    const { b } = this, { bezirke } = b.politik, viele = bezirke.length > 1, offen = (bezirk: number): void => b.schlageAuf('volk', { bezirk });
    const schlimm = draengendster(bezirke), sorge = b.leitstand.spiel.sorge(), eilt = sorge?.eilt ? sorge.titel : null;
    return h('section', { class: 'bu-ding bu-wandkarte', 'aria-label': 'Karte der Stimmung' },
      wandkarte(b.leitstand, -1, offen),
      h('div', {},
        h('h3', {}, viele ? 'Stimmung im Land' : 'Stimmung im Bezirk'),
        h('ul', {}, ...bezirke.map(x => h('li', { 'data-merk': `b-${x.nr}` }, h('button', { class: 'bu-zeile', 'data-merk': 'k', onclick: () => offen(x.nr) }, launenfeld(x.zustimmung), h('span', {}, x.name), h('b', {}, `${ganzeProzent(x.zustimmung)} %`), pfeil(x.trend))))),
        h('p', { class: 'bu-drang', 'data-merk': 'drang' }, h('strong', {}, eilt || schlimm ? 'Am dringendsten' : 'Alles ruhig'), eilt ? eilt : schlimm ? (schlimm.streik || schlimm.gaerung ? `${schlimm.name}: ${schlimm.streik?.text ?? schlimm.gaerung}` : schlimm.problem!.text) : 'Aus keinem Bezirk kommt eine Klage.')));
  }

  private vergleich(): HTMLElement {
    const v = this.b.leitstand.spiel.vergleich(), am = v.damals === v.heute;
    return h('button', { class: 'bu-ding bu-damals', 'data-merk': 'damals', 'aria-label': `Vergleich ${v.damals} und ${v.heute} öffnen`, onclick: () => this.b.schlageAuf('presse') },
      h('span', { class: 'bu-titel' }, `${v.damals} und heute`),
      am ? h('span', { class: 'bu-still' }, `Hier hängt bald der Vergleich. Noch ist ${AMTSANTRITT}, und alles liegt vor dir.`)
        : h('span', { class: 'bu-gegen' }, ...auffaellig(v.zeilen, 7).flatMap(z => [h('i', {}, z.name), h('span', {}, menge(z.damals, z.mio)), h('b', { class: z.besser === null ? '' : z.besser ? 'ja' : 'nein' }, `${menge(z.heute, z.mio)}${z.besser === null ? '' : z.besser ? ' ✓' : ' ✗'}`)])));
  }

  private kalender(): HTMLElement {
    const { wahl, umfrage } = this.b.politik, [monat, jahr] = this.b.leitstand.lage.zeit.datum.split(' '), ende = wahl.frei, { gegner } = this.b.leitstand;
    return h('button', { class: `bu-ding bu-kalender${umfrage ? ' eilig' : ''}`, 'data-merk': 'kalender', onclick: () => this.b.schlageAuf(gegner ? 'wahlkampf' : 'volk') },
      h('span', { class: 'bu-jahr' }, jahr), h('strong', {}, monat),
      h('span', { class: 'bu-bis' }, ende ? 'Keine Wahlen mehr' : wahl.in <= 0 ? 'Wahltag' : h('b', {}, String(wahl.in)), !ende && wahl.in > 0 && (wahl.in === 1 ? ' Monat bis zur Wahl' : ' Monate bis zur Wahl')),
      h('small', {}, ende ? 'Du regierst weiter' : gegner ? gegner.radio ? fuelle(GEGNERRAHMEN.kalenderDuell, { monat: gegner.radio }) : fuelle(GEGNERRAHMEN.kalender, { kurz: gegner.kurz }) : umfrage ? 'Es ist Wahlkampf' : wahl.datum));
  }

  /** Die leere Seite im Geschichtsbuch, solange sie leer ist */
  private seite(): string | null { const { buch, spiel } = this.b.leitstand; return buch.wartet ? fuelle(WERKTEXTE.offen, { n: spiel.amtszeit()!.nr }) : null; }

  /** Ohne Ziel gehört der Rahmen dem großen Werk: erst der leeren Seite, dann dem Bau, dann dem Band. */
  private werkrahmen(): HTMLElement | null {
    const l = this.b.leitstand, w = l.werke.at(-1), seite = this.seite(), rahmen = (f: () => void, ...inhalt: HTMLElement[]) => h('button', { class: 'bu-ding bu-ziel', 'data-merk': 'werk', onclick: f }, h('span', { class: 'bu-art' }, 'Dein Ziel'), ...inhalt);
    if (seite) return rahmen(() => l.buch.oeffne(), h('strong', {}, WERKTEXTE.termin), h('span', {}, seite), h('span', { class: 'bu-hin' }, WERKTEXTE.aufschlagen));
    if (w?.einweihen) return rahmen(() => l.einweihung.oeffne(), h('strong', {}, w.titel), h('span', {}, WERKTEXTE.band), h('span', { class: 'bu-hin' }, WERKTEXTE.schneiden));
    if (!w || w.fortschritt >= 1 || !l.spiel.amtszeit()) return null;
    return rahmen(() => { l.zeigeWerk(w.was); l.waehle(0, w.was); }, h('strong', {}, w.titel), h('span', {}, w.ruht ?? `Stufe ${w.stufe + 1} von ${WERKREGEL.stufen}: ${w.stufenname}`),
      h('span', { class: 'bu-strich', role: 'img', 'aria-label': `${Math.floor(w.fortschritt * 100)} von 100 Teilen fertig` }, h('u', { style: `width:${w.fortschritt * 100}%` })), h('span', { class: 'bu-fuss' }, w.fertig ? `Fertig ${w.fertig}` : ''));
  }

  private staatsziel(): HTMLElement {
    const z = this.b.leitstand.spiel.ziel(), werk = z ? null : this.werkrahmen();
    if (werk) return werk;
    return h('section', { class: `bu-ding bu-ziel${z ? '' : ' bu-ohne'}`, 'aria-label': 'Ziel' },
      h('h3', {}, 'Dein Ziel'),
      z ? h('strong', {}, z.titel) : h('p', {}, this.b.leitstand.entlastet ? 'Der Rahmen bleibt leer. Was fertig werden soll, sagst du deinen Ministern.' : 'Der Rahmen ist noch leer. Dein nächstes Ziel kommt als Depesche.'),
      z && h('p', {}, z.text),
      z && h('div', { class: 'bu-strich', role: 'img', 'aria-label': `${ganz(z.stand)} von ${ganz(z.menge)}` }, h('u', { style: `width:${Math.min(100, z.stand / Math.max(1, z.menge) * 100)}%` })),
      z && h('p', { class: 'bu-fuss' }, `${ganz(z.stand)} von ${ganz(z.menge)}, ${nochMonate(z.in)}`));
  }

  /* ---------- Auf dem Tisch ---------- */

  private radio(): HTMLElement {
    // Erst die Unterhaltung, wenn keine wichtige Nachricht vorgeht, dann die Nachrichten aus diesem und dem letzten Monat, sonst Tanzmusik.
    const { monat } = this.b.leitstand.lage.zeit, a = this.b.politik.zeitung.find(x => x.monat >= monat - 1 && x.texte.some(t => t.blatt === 'rundfunk')), spass = this.b.leitstand.satire.radio, t = spass ? undefined : a?.texte.find(x => x.blatt === 'rundfunk')?.text;
    return h('button', { class: 'bu-ding bu-radio', 'data-merk': 'radio', onclick: () => this.b.schlageAuf('presse') }, radio(),
      h('span', { class: 'bu-durchsage' }, h('b', {}, spass?.name ?? BLAETTER.rundfunk.name), t ? zitat(t) : spass ? spass.text : 'Im Radio läuft Tanzmusik. Nachrichten gibt es, sobald etwas geschieht.'));
  }

  private zeitung(): HTMLElement {
    const [a] = this.b.politik.zeitung, t = a && (a.texte.find(x => x.blatt !== 'rundfunk') ?? a.texte[0]), gross = a && istNachricht(a) ? a.anlass : t?.text, rest = a?.texte.filter(x => x !== t && x.blatt !== 'rundfunk') ?? [];
    return h('button', { class: `bu-ding bu-titelseite${a ? '' : ' bu-ohne'}`, 'data-merk': 'zeitung', 'aria-label': a ? `Zeitung von heute: ${gross}` : 'Zeitung', onclick: () => this.b.schlageAuf('presse') },
      h('span', { class: 'bu-mast' }, t ? BLAETTER[t.blatt].name : 'Schichtblatt'),
      h('span', { class: 'bu-datumszeile' }, h('i', {}, a ? datum(a.monat) : this.b.leitstand.lage.zeit.datum), h('i', {}, t ? BLAETTER[t.blatt].art : 'Zeitung der Arbeiter')),
      h('strong', {}, gross ?? 'Die erste Ausgabe ist noch im Druck'),
      druckbild(a?.art ?? 'fabrik'),
      ...rest.slice(0, 2).map(x => h('span', { class: 'bu-meldung' }, h('b', {}, BLAETTER[x.blatt].name), x.text)),
      !a && h('span', { class: 'bu-meldung' }, 'Sobald im Land etwas geschieht, steht es hier.'));
  }

  private depeschen(fragen: readonly Entscheidung[], brief: ReturnType<Buero['leitstand']['spiel']['leserbrief']>): HTMLElement {
    // Hängt im Rahmen ein Ziel, liegt die leere Seite oben auf der Unterlage und braucht einen Platz.
    const { b } = this, seite = b.leitstand.spiel.ziel() ? this.seite() : null, u = unterlage(fragen, !!brief), platz = u.termine, zeigt = u.zeigt.slice(0, DEPESCHEN - Number(!!seite)), termine = platz ? b.leitstand.spiel.zeitleiste().filter(t => t.art !== 'bedenkzeit').slice(0, platz) : [];
    return h('section', { class: 'bu-ding bu-unterlage', 'aria-label': 'Depeschen' },
      h('h3', {}, fragen.length ? fragen.length === 1 ? 'Eine Depesche wartet' : `${fragen.length} Depeschen warten` : 'Keine Depesche offen'),
      seite && h('button', { class: 'bu-depesche', 'data-merk': 'seite', onclick: () => b.leitstand.buch.oeffne() }, h('span', { class: 'bu-herkunft' }, h('i', {}, WERKTEXTE.termin)), h('strong', {}, seite), h('span', {}, WERKTEXTE.aufschlagen)),
      ...zeigt.map(e => {
        const eilig = e.in !== null && e.in <= 1;
        return h('button', { class: `bu-depesche${eilig ? ' eilig' : ''}`, 'data-merk': e.schluessel, onclick: () => b.leitstand.akte.oeffne(e.schluessel) },
          h('span', { class: 'bu-herkunft' }, h('i', {}, `${HERKUNFT[e.art]}${e.absender ? ` aus ${e.absender.ort}` : ''}`), e.in !== null && h('i', { class: eilig ? 'nein' : '' }, `${eilig ? 'Eilt, ' : ''}${nochMonate(e.in)}`)),
          h('strong', {}, e.titel), h('span', {}, e.absender ? `${e.absender.name}, ${e.absender.amt}` : e.text));
      }),
      fragen.length > zeigt.length && h('p', { class: 'bu-mehr' }, `Darunter ${fragen.length - zeigt.length === 1 ? 'liegt noch eine' : `liegen noch ${fragen.length - zeigt.length}`}.`),
      brief && zeigt.length < DEPESCHEN && h('button', { class: 'bu-umschlag', 'data-merk': 'brief', onclick: () => b.schlageAuf('presse') },
        h('span', { class: 'bu-herkunft' }, h('i', {}, `Leserbrief, ${brief.absender.ort}`), h('i', {}, nochMonate(brief.in))), h('strong', {}, brief.titel), h('span', {}, `${brief.absender.name}, ${brief.absender.beruf}`)),
      (!fragen.length || termine.length > 0) && h('div', { class: 'bu-vorschau', 'data-merk': 'vorschau' }, h('p', {}, termine.length ? 'Das steht als Nächstes an:' : 'Der Tisch ist leer. Genieß es, solange es dauert.'),
        ...termine.map(t => h('p', { class: 'bu-termin', 'data-merk': t.titel }, h('b', {}, `${t.etwa ? 'etwa ' : ''}${t.datum}`), t.titel))));
  }

  private zettel(): HTMLElement {
    const { gruppen } = this.b.politik;
    return h('section', { class: 'bu-ding bu-zettel', 'aria-label': 'Stimmung der drei Gruppen' }, reisszwecke(), h('h3', {}, 'Wer ist für mich?'),
      ...gruppen.map(g => { const [grund] = g.gruende; return h('button', { 'data-merk': g.nr, title: `${g.name} sind ${LAUNEN[laune(g.wert)]}. Klick zeigt die Gründe.`, onclick: () => this.b.schlageAuf('volk', { bezirk: -1, gruppe: g.nr }) },
        gesicht(laune(g.wert)), h('strong', {}, g.name), h('b', {}, `${ganzeProzent(g.wert)} %`), pfeil(this.b.tendenz.wert(-1, g.nr)), h('small', {}, h('span', {}, grund?.[0] ?? 'noch keine klare Meinung'), grund && h('i', {}, mitZeichen(grund[1])))); }));
  }

  private akten(): HTMLElement {
    const { antrag: a, gesetze } = this.b.politik;
    return h('button', { class: 'bu-ding bu-akten', 'data-merk': 'akten', onclick: () => this.b.schlageAuf('gesetze', a ? { gesetz: a.gesetz } : undefined) },
      bild('stapel', '0 0 200 40', '<path d="M8 40L16 6H192L186 40Z" fill="#8a7347"/><path d="M4 40L10 16H188L184 40Z" fill="#b59a63"/><path d="M0 40L5 25H180L178 40Z" fill="#d6bd84"/>', 'bu-stapel'),
      h('span', { class: 'bu-deckel' }, h('i', {}, 'Akte Parlament'), h('strong', {}, a ? a.text : 'Kein Antrag läuft'), h('span', { class: a ? a.ja >= a.noetig ? 'ja' : 'nein' : '' }, a ? `${a.ja} von ${a.noetig} Stimmen, ${inMonaten(a.in)}` : `${gesetze.length} Gesetze liegen bereit`)));
  }

  private kasse(): HTMLElement {
    const { saldo } = this.b.politik.haushalt, { geld } = this.b.leitstand.lage.staat;
    return h('button', { class: 'bu-ding bu-kasse', 'data-merk': 'kasse', onclick: () => this.b.schlageAuf('haushalt') }, h('i', {}, 'Kassenbuch'),
      h('span', {}, 'In der Kasse', h('b', {}, ganz(geld))), h('span', {}, 'Bleibt im Monat', h('b', { class: saldo < 0 ? 'nein' : 'ja' }, mitZeichen(saldo))));
  }

  private telefon(): HTMLElement {
    const { leitstand: l } = this.b, r = l.spiel.berater()[0] as Beratung | undefined;
    return h('button', { class: 'bu-ding bu-telefon', 'data-merk': 'telefon', disabled: !r?.ziel, title: r?.ziel ? 'Zeigen, was gemeint ist' : '', onclick: () => { if (r) l.zeigeRat(r); } },
      h('span', { class: 'bu-gespraech' }, h('i', {}, l.lage.umfang === 'land' ? `Anruf: ${BERATERIN.name}` : 'Dein Berater ruft an'), h('strong', {}, r ? r.text : 'Nichts Neues'), h('span', {}, r ? r.fehlt ?? r.grund : 'Alles läuft. Beim nächsten Klingeln gibt es mehr.')), telefon());
  }
}
