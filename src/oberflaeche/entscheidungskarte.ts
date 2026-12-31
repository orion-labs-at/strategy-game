import { fotografiereStadt } from '../ansicht/stadtfoto';
import { AKTE, ARMEEBLATT, fuelle, GEGNERRAHMEN, zitat, type Armeefrage, type Befehl, type Entscheidung, type Stadtstil } from '../schnittstelle';
import { armeeblatt } from './armeeblatt';
import { gleiche, h, nochMonate } from './buero/baustein';
import { draengt, nachEile, vonSelbst } from './buero/drang';
import { folgenblock } from './buero/folgenblock';
import { treuefolgen } from './buero/ministerteile';
import { klammer, passbild } from './buero/zeichnung';
import { druckwaechter, zeigeRest } from './dom';
import type { Leitstand } from './leitstand';

const VORGANG: Record<Entscheidung['art'], string> = { ereignis: 'Vorgang', angebot: 'Angebot', ziel: 'Ziel', versprechen: 'Wahlkampf', innenstadt: 'Stadtbild', duell: 'Einladung' };
/** So lange liegt die Akte nach dem Stempel noch da */
const STEMPEL_MS = 950;
/** Eine frisch aufgegangene Akte nimmt so lange keine Antwort an. Sonst trifft der zweite Klick eines Doppelklicks eine Entscheidung. */
const SCHONFRIST_MS = 700;
/** So lange nach dem letzten Klick auf das Land legt sich von selbst keine Akte unter die Maus. */
const RUHE_MS = 1500;
/** Bilder der beiden Stadtbilder. Die Pause lässt die Akte zuerst aufgehen, denn die Aufnahme hält das Spiel kurz an. */
const FOTO = { breite: 840, hoehe: 330 }, FOTO_MS = 60;
const FOTOTEXT: Record<Stadtstil, string> = { alt: 'So sieht die Stadt danach aus: Marktplatz mit Brunnen, Giebelhäuser mit roten Ziegeldächern', neu: 'So sieht die Stadt danach aus: breite Straße mit Autos, helle Häuser mit flachen Dächern' };

/** Bei diesen Fragen steht die Uhr, solange sie offen daliegen. Stadtbild und Angebote eilen nie. */
const GROSS: readonly Entscheidung['art'][] = ['ereignis', 'versprechen'];

/** „Alt oder neu?“ für alle Städte fragt der Minister selbst, als Blase neben seinem Gesicht. Hier wartet sie still. */
const grundsatz = (e: Entscheidung): boolean => e.wahlen[0]?.aktion.art === 'stadtfrage';
const merkschluessel = (e: Entscheidung): string => draengt(e) ? `${e.schluessel}!` : e.schluessel;

/**
 * Fragen, die nur der Spieler beantworten kann, als Akte: Ereignisse, Angebote, Ziele, Versprechen, Innenstädte. Nur bei großen Fragen steht die Uhr.
 * Von selbst erscheint nur, was eine Frist hat, und nur über dem freien Land. Alles andere wartet als Knopf oben und als Depesche auf dem Schreibtisch.
 */
export class Entscheidungskarte {
  private readonly kasten = h('section', { class: 'akte', role: 'dialog', 'aria-label': 'Entscheidung', tabindex: -1, hidden: true });
  private readonly grund = h('div', { class: 'akte-grund', hidden: true, onclick: () => this.verschiebe() });
  private readonly marke = h('button', { class: 'offene-fragen', hidden: true, onclick: () => { const { duell } = this.leitstand; if (duell.wartet) duell.oeffne(); else this.oeffne(); } });
  /** Auf später verschobene Fragen. Im letzten Monat der Bedenkzeit zählt ein eigener Schlüssel, damit sich jede Frage noch einmal meldet. */
  private readonly spaeter = new Set<string>();
  /** Gezielt aufgeschlagen, bleibt auch über Büro und Weltkarte liegen */
  private gewaehlt: string | null = null;
  private zeigt: Entscheidung | null = null;
  private gestempelt: { wahl: number; bis: number } | null = null;
  /** Ein Ziel gilt erst beim zweiten Klick, denn es lässt sich nicht zurücknehmen. */
  private vorgemerkt = -1;
  private frischBis = 0;
  /** Nach „Später“ schiebt sich bis zu diesem Monat keine andere Akte nach, außer sie drängt. */
  private ruheBis = 0;
  /** Wer die Akte geholt hat, bekommt danach den Fokus zurück. */
  private rufer: Element | null = null;
  /** Bilderpaare je Stadt. null: wird gerade aufgenommen */
  private readonly fotos = new Map<string, Record<Stadtstil, HTMLCanvasElement> | null>();
  private readonly gemalt = new WeakSet<HTMLCanvasElement>();
  private stand = '';
  private fehler = '';
  private readonly gedrueckt = druckwaechter(this.kasten);

  constructor(private readonly leitstand: Leitstand) {
    leitstand.wurzel.append(this.grund, this.kasten, this.marke);
    this.kasten.addEventListener('scroll', () => this.rolle(), true);
    new ResizeObserver(() => this.rolle()).observe(this.kasten);
    this.kasten.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.verschiebe(); } });
  }

  private nimmZurueck(e: Entscheidung): void { this.spaeter.delete(e.schluessel); this.spaeter.delete(`${e.schluessel}!`); }

  get offen(): boolean { return !this.kasten.hidden; }
  /** Vor einer großen Frage wartet das Land, bis geantwortet oder „Später“ gewählt ist. Das Studio wartet nur diesen einen Monat, deshalb gilt das für die Einladung auch bei „Viel“. */
  private wartetDasLand(e: Entscheidung): boolean { return e.art === 'duell' ? this.leitstand.einstellungen.anhalten : this.leitstand.haeltAn && GROSS.includes(e.art); }
  get haelt(): boolean { return !!this.zeigt && this.offen && !this.gestempelt && this.wartetDasLand(this.zeigt); }
  /** Eine Innenstadt eilt nie. Wer sie weglegt, wird nicht weiter an sie erinnert. Sie bleibt auf dem Schreibtisch und an ihrem Rathaus. */
  readonly meldetSich = (e: Entscheidung): boolean => e.art !== 'innenstadt' || !this.spaeter.has(e.schluessel) && !grundsatz(e);
  /** Alles, was sich aufschlagen lässt: was offen ist und das spätere Ja zur Armee, das nie von selbst kommt */
  private finde(schluessel: string | null | undefined): Entscheidung | undefined { return schluessel === 'armee' ? this.leitstand.spiel.armeenachtrag() ?? undefined : this.leitstand.spiel.entscheidungen().find(e => e.schluessel === schluessel); }
  private rolle(): void { zeigeRest(this.kasten.querySelector('.akte-mitte')); }

  /** Neue oder geladene Partie: Dieselben Schlüssel stehen dort für andere Fragen. */
  vergiss(): void {
    this.spaeter.clear();
    this.gewaehlt = this.gestempelt = this.zeigt = null;
    this.fotos.clear();
    this.fehler = this.stand = '';
    this.vorgemerkt = -1;
    this.ruheBis = 0;
    this.kasten.hidden = this.grund.hidden = true;
  }

  /** Darüber wird am Kabinettstisch beraten. Dort liegt sie, nicht hier. */
  private readonly amTisch = (e: Entscheidung): boolean => e.art === 'ereignis' && !e.armee && !!this.leitstand.kabinett?.sitzung;

  /** Schlägt eine offene Entscheidung auf, ohne Angabe die eiligste */
  oeffne(schluessel?: string): void {
    const e = this.finde(schluessel) ?? nachEile(this.leitstand.offeneFragen())[0];
    if (!e) return;
    if (this.amTisch(e)) { this.leitstand.staat.schlageAuf('kabinett'); return; }
    if (!this.kasten.contains(document.activeElement)) this.rufer = document.activeElement;
    this.leitstand.waehleBau(null);
    this.leitstand.waehle(0);
    this.leitstand.schalteKarte(false);
    this.leitstand.warum.zeige(null);
    this.nimmZurueck(e);
    this.gewaehlt = e.schluessel;
    this.fehler = '';
    this.gestempelt = null;
    this.aktualisiere();
    this.kasten.focus({ preventScroll: true });
  }

  aktualisiere(): void {
    const jetzt = performance.now();
    if (this.gestempelt) { if (jetzt < this.gestempelt.bis) return; this.gestempelt = null; this.stand = ''; }
    if (this.gedrueckt()) return;
    const { leitstand } = this, { lage, verdeckt, bauTyp, menue, ende, stimmung, warum } = leitstand, alle = leitstand.offeneFragen(), laut = alle.filter(x => this.meldetSich(x) && !(this.amTisch(x) && leitstand.leiste.spricht)), war = this.zeigt?.schluessel;
    // Gezielt aufschlagen lässt sich auch, was nicht bei den offenen Fragen steht, etwa die zweite Stadt ohne Trümmer.
    const gewaehlt = this.gewaehlt && !lage.ende && !bauTyp && !warum.wert ? this.finde(this.gewaehlt) : undefined;
    if (!gewaehlt) this.gewaehlt = null;
    // Wer gerade baut, ein Gebäude oder einen Minister ansieht oder in einem Fenster liest, wird nicht unterbrochen. Dann wartet die Frage oben als Knopf.
    // Nur im letzten Monat der Bedenkzeit geht sie auch neben einer offenen Auskunft oder über der Stimmungskarte auf, sonst verfiele die Antwort unbemerkt.
    const stoert = verdeckt || bauTyp || menue.offen || ende.offen || warum.wert, schaut = leitstand.schautHin || stimmung || !!leitstand.leiste.offen, geklickt = jetzt - leitstand.zuletztGeklickt <= RUHE_MS;
    const selbst = stoert ? null : vonSelbst(alle.filter(x => !this.amTisch(x)), war, lage.zeit.monat < this.ruheBis, e => (!schaut || draengt(e)) && !this.spaeter.has(merkschluessel(e)) && (!geklickt || e.schluessel === war));
    const { schautZu } = leitstand, studio = leitstand.duell.wartet, darf = !!selbst && (selbst.schluessel === war || !schautZu && !leitstand.einweihung.feiert && !gewaehlt && leitstand.schlange.bitte('akte', merkschluessel(selbst), lage.zeit.monat) === 'ja'), e = schautZu ? null : gewaehlt ?? (darf ? selbst : null), eilig = alle.some(draengt);
    if (e && e.schluessel !== war) { this.frischBis = jetzt + SCHONFRIST_MS; this.vorgemerkt = -1; }
    const stand = JSON.stringify([e, laut.length, laut[0]?.titel, eilig, this.fehler, verdeckt, leitstand.staat.offen, schautZu, this.vorgemerkt, jetzt < this.frischBis, studio]);
    if (stand === this.stand) return;
    this.stand = stand;
    // Wer gerade geantwortet hat, soll nicht sofort das Nächste lesen müssen.
    if (this.zeigt && this.zeigt.schluessel !== e?.schluessel) leitstand.schlange.ruhe();
    this.zeigt = e;
    const hatteFokus = this.kasten.contains(document.activeElement);
    this.kasten.hidden = !e;
    this.grund.hidden = !e || !verdeckt && !e.armee;
    // Im Büro liegen die offenen Fragen als Depeschen auf dem Tisch. Wer mitten in der Sendung gegangen ist, findet hier zurück.
    this.marke.hidden = !!e || !laut.length && !studio || leitstand.staat.offen || schautZu;
    this.marke.classList.toggle('eilig', eilig || studio);
    this.marke.textContent = studio ? GEGNERRAHMEN.studio : laut.length === 1 ? `Offen: ${laut[0].titel}` : `${laut.length} offene Fragen`;
    if (e) this.zeichne(e, laut.filter(x => x.schluessel !== e.schluessel).length);
    else if (hatteFokus) this.gibFokusZurueck();
  }

  private gibFokusZurueck(): void {
    const ziel = this.rufer;
    this.rufer = null;
    if (ziel instanceof HTMLElement && ziel.isConnected && ziel.offsetParent) ziel.focus({ preventScroll: true });
    else this.leitstand.fangeFokus();
  }

  private zeichne(e: Entscheidung, weitere: number): void {
    if (e.armee) { this.zeichneArmee(e, e.armee); return; }
    const gruppen = this.leitstand.spiel.politik().gruppen.map(g => g.name), knapp = draengt(e), a = e.absender, s = this.gestempelt;
    const { akte: wem, rat } = this.leitstand.kabinett ?? {}, minister = !s && e.art === 'ereignis' && wem?.in === 0 && rat ? { rat, aktion: wem.aktion } : null;
    gleiche(this.kasten, h('section', { class: `akte${s ? ' entschieden' : ''}${performance.now() < this.frischBis ? ' frisch' : ''}`, role: 'dialog', 'aria-label': `Entscheidung: ${e.titel}`, tabindex: -1, 'data-art': e.art, 'data-antworten': e.wahlen.length },
      h('div', { class: 'akte-blatt', 'data-merk': e.schluessel },
        h('div', { class: 'akte-lasche', 'data-merk': 'lasche' }, h('span', {}, `${VORGANG[e.art]}, ${this.leitstand.lage.zeit.datum}`), h('b', { class: knapp ? 'knapp' : '' }, e.in === null ? 'Eilt nicht' : knapp ? `Eilt, ${nochMonate(e.in)}` : `Antwort: ${nochMonate(e.in)}`)),
        h('div', { class: 'akte-mitte', 'data-merk': 'mitte' }, h('header', {},
          a && !a.ohneBild && h('figure', {}, klammer(), passbild(a.name, a.amt, a.figur)),
          h('div', {}, a && h('p', { class: 'akte-von' }, h('strong', {}, a.name), `${a.amt}, ${a.ort}`), h('h2', {}, e.titel), h('p', {}, e.text))),
        e.ursache && h('p', { class: 'akte-notiz' }, e.ursache),
        minister && h('p', { class: 'akte-notiz' }, fuelle(AKTE.rat, { name: minister.rat.name, antwort: zitat(e.wahlen[minister.rat.wahl].name), weil: minister.rat.weil })),
        e.erinnerung && h('p', { class: 'akte-notiz frueher' }, h('strong', {}, 'Aus der Akte: '), e.erinnerung),
        this.fehler && h('p', { class: 'nein', role: 'alert' }, this.fehler),
        e.art === 'innenstadt' && !grundsatz(e) && h('p', { class: 'akte-ewig' }, h('strong', {}, `Wie soll ${a!.ort} aussehen?`), ' Das bleibt so. Für immer.'),
        h('div', { class: 'akte-antworten', 'data-merk': 'antworten' }, ...e.wahlen.map((w, i) => h('button', { 'data-merk': `w${i}`, class: s?.wahl === i ? 'gewaehlt' : this.vorgemerkt === i ? 'vorgemerkt' : '', disabled: !!w.grund || !!s, onclick: () => this.waehle(e, i) },
          w.aktion.art === 'innenstadt' && h('canvas', { class: 'akte-foto', width: FOTO.breite, height: FOTO.hoehe, role: 'img', 'aria-label': FOTOTEXT[w.aktion.stil], 'data-fest': `${w.aktion.stadt}:${w.aktion.stil}` }),
          h('strong', {}, w.name), h('span', { class: 'akte-satz' }, w.text), folgenblock(w.folgen, gruppen, 'Ohne Folgen.'), e.art === 'ereignis' && treuefolgen(this.leitstand.kabinett?.aktentreue[i] ?? [], this.leitstand.kabinett?.stuehle ?? []), w.grund && h('span', { class: 'achtung' }, w.grund), !s && this.vorgemerkt === i && h('span', { class: 'akte-noch' }, 'Noch einmal klicken, dann gilt es.'), s?.wahl === i && h('span', { class: 'akte-stempel', 'aria-hidden': 'true' }, 'Entschieden'))))),
        h('footer', { 'data-merk': 'fuss' }, h('button', { class: 'bu-verweis', 'data-merk': 'spaeter', disabled: !!s, onclick: () => this.verschiebe() }, 'Später entscheiden'),
          minister?.aktion && h('button', { class: 'bu-verweis', 'data-merk': 'gib', onclick: () => this.gib(minister.aktion!) }, fuelle(AKTE.du, { name: minister.rat.name })),
          e.schauplatz && h('button', { class: 'bu-verweis', 'data-merk': 'schauplatz', disabled: !!s, onclick: () => this.zeige(e) }, e.schauplatz === 'rakete' ? 'Den Start ansehen' : 'Auf der Karte ansehen'),
          h('span', {}, s ? '' : `${this.wartetDasLand(e) ? 'Die Uhr steht so lange. ' : ''}${e.in === null || e.art === 'angebot' ? '' : `Ohne Antwort gilt ${zitat(e.wahlen[0].name)}. `}${weitere === 1 ? 'Danach wartet noch eine Akte.' : weitere > 1 ? `Danach warten noch ${weitere} Akten.` : ''}`)))));
    this.malFotos();
    this.rolle();
  }

  /** Über die Armee entscheidet niemand nebenbei: ein eigenes Blatt, ankreuzen und dann unterschreiben, und kein Minister rät. */
  /** Während der Klick noch läuft, zeichnet sich die Akte nicht neu. Deshalb kommt der Haken an der Antwort einen Augenblick danach. */
  private zeichneArmee(e: Entscheidung, f: Armeefrage): void {
    const { leitstand, gestempelt: s } = this, T = ARMEEBLATT;
    gleiche(this.kasten, armeeblatt(e, f, {
      datum: leitstand.lage.zeit.datum, gruppen: leitstand.spiel.politik().gruppen.map(g => g.name), gewaehlt: this.vorgemerkt, gestempelt: s?.wahl ?? null, fehler: this.fehler, klasse: `${s ? ' entschieden' : ''}${performance.now() < this.frischBis ? ' frisch' : ''}`,
      frist: e.in === null ? '' : draengt(e) ? `Eilt, ${nochMonate(e.in)}` : `Antwort: ${nochMonate(e.in)}`, hinweis: s ? '' : `${this.wartetDasLand(e) ? T.uhr : ''}${e.in === null ? '' : ` ${fuelle(T.frist, { antwort: zitat(e.wahlen[0].name) })}`}`,
    }, { merke: i => { if (performance.now() < this.frischBis) return; this.vorgemerkt = i; setTimeout(() => this.aktualisiere()); }, nimm: () => { const da = this.vorgemerkt >= 0; if (da) this.waehle(e, this.vorgemerkt); return da; }, weg: () => this.verschiebe() }));
    this.rolle();
  }

  /** Zu jeder Antwort ein Bild, wie die Stadt danach aussieht. Die Akte liegt schon offen, bevor aufgenommen wird, und jede Stadt steht nur einmal Modell. */
  private malFotos(): void {
    for (const l of this.kasten.querySelectorAll<HTMLCanvasElement>('.akte-foto')) {
      const [stadt, stil] = l.dataset.fest!.split(':') as [string, Stadtstil], paar = this.fotos.get(stadt);
      if (this.gemalt.has(l)) continue;
      if (!paar) { if (!this.fotos.has(stadt)) { this.fotos.set(stadt, null); setTimeout(() => this.nimmAuf(stadt), FOTO_MS); } continue; }
      l.getContext('2d')!.drawImage(paar[stil], 0, 0);
      if (!this.leitstand.ruhig.matches) l.animate([{ opacity: 0.2 }, { opacity: 1 }], 260);
      this.gemalt.add(l);
    }
  }

  private nimmAuf(stadt: string): void {
    if (!this.fotos.has(stadt)) return;
    // Mehr als drei Städte liegen selten auf dem Tisch. Ältere Bilder machen Platz.
    for (const alt of this.fotos.keys()) if (this.fotos.size > 3 && alt !== stadt) this.fotos.delete(alt);
    this.fotos.set(stadt, fotografiereStadt(stadt, this.leitstand.lage.staat.farbe, FOTO.breite, FOTO.hoehe));
    this.malFotos();
  }

  /** Führt dorthin, wo es passiert ist. Nach dem Raketenstart kommt die Akte von selbst zurück, sonst wartet sie oben als Knopf. */
  private zeige(e: Entscheidung): void {
    if (e.schauplatz !== 'rakete') this.verschiebe();
    this.leitstand.zeigeSchnapsidee(e.schauplatz!);
    if (e.schauplatz === 'rakete') this.gewaehlt = e.schluessel;
    this.leitstand.zeigeAn();
  }

  /** Legt die Akte weg. Sie wartet dann als Depesche und als Knopf oben. */
  verschiebe(): void {
    if (this.gestempelt || !this.zeigt) return;
    this.spaeter.add(merkschluessel(this.zeigt));
    // Eine Innenstadt eilt nie. Wer sie weglegt, soll deshalb keine Akte mit Frist später sehen.
    if (this.zeigt.art !== 'innenstadt') this.ruheBis = this.leitstand.lage.zeit.monat + 1;
    this.gewaehlt = null;
    this.fehler = '';
    this.leitstand.zeigeAn();
  }

  /** Ein Minister nimmt sie dir ab. Was er antwortet, steht im Buch am Tisch. */
  private gib(a: Befehl): void {
    if (performance.now() < this.frischBis) return;
    const r = this.leitstand.befiehl(a);
    this.fehler = r.ok ? '' : r.grund;
    if (r.ok) this.gewaehlt = null;
    this.stand = '';
    this.leitstand.zeigeAn();
  }

  /** Gilt sofort. Die Akte bleibt nur noch für den Stempel liegen. */
  private waehle(e: Entscheidung, i: number): void {
    if (performance.now() < this.frischBis) return;
    if (e.art === 'ziel' && this.vorgemerkt !== i) { this.vorgemerkt = i; this.frischBis = performance.now() + SCHONFRIST_MS / 2; this.aktualisiere(); return; }
    const a = e.wahlen[i].aktion, r = this.leitstand.befiehl(a);
    this.fehler = r.ok ? '' : r.grund;
    if (r.ok) {
      this.nimmZurueck(e);
      this.gewaehlt = null;
      this.gestempelt = { wahl: i, bis: performance.now() + STEMPEL_MS };
      // Gesperrte Knöpfe verlieren den Fokus, deshalb nimmt ihn die Akte.
      this.kasten.focus({ preventScroll: true });
      this.zeichne(e, 0);
    }
    this.leitstand.zeigeAn();
    if (a.art === 'duell' && a.antwort) this.leitstand.duell.oeffne();
  }
}
