import { BERATERIN, fuelle, GEGNERRAHMEN, SCHRITTE_NEU, SORGE, type Amt, type Beratung, type Entscheidung, type GebaeudeTyp, type Gegenkandidat, type Kabinettsansicht, type Sorge, type Spiel, type Uebersicht } from '../schnittstelle';
import { alle, druckwaechter, echte, el } from './dom';
import { liesZettel, schreibZettel } from './einstellungen';
import type { Leitstand } from './leitstand';
import { beraterinbild } from './portraet';
import { zeichen } from './zeichen';

const KETTE: readonly GebaeudeTyp[] = ['bauernhof', 'muehle', 'baeckerei', 'viehhof', 'schlachthof'];
/** Bestand am ersten Tag. Ein Schritt ist geschafft, wenn etwas dazugekommen ist, auch wenn es noch im Bau ist. */
interface Anfang { ruinen: number; haeuser: number; kette: number; zechen: number }
interface Merkzettel { startwert: number; anfang: Anfang; /** Erledigte Schritte und gelesene Erklärungen */ fertig: string[]; vorbei: boolean; /** In diesem Monat war zuletzt ein Schritt fertig. */ monat?: number; /** Seit dem ersten Wahlsieg ist die Einführung vorbei, außer du willst sie noch einmal. */ gewaehlt?: boolean }
interface Blick { lage: Uebersicht; spiel: Spiel; leitstand: Leitstand; anfang: Anfang; raete: Beratung[]; fragen: Entscheidung[] }
interface Schritt {
  nr: string; titel: string | ((b: Blick) => string); text: (b: Blick) => string;
  /** Erst zeigen, wenn es gebraucht wird */
  dran?: (b: Blick) => boolean;
  geschafft?: (b: Blick) => boolean;
  /** Sitzt dort jemand, der es dir abnimmt, fällt der Schritt weg. */
  amt?: Amt;
  hin: (b: Blick) => void;
}

const titelVon = ({ titel }: Schritt, b: Blick): string => typeof titel === 'string' ? titel : titel(b);
const gegner = ({ spiel, einstellungen }: Leitstand): Gegenkandidat | null => spiel.gegner(!einstellungen.satire);
const zaehle = (l: Uebersicht, ...typen: GebaeudeTyp[]): number => l.gebaeude.filter(g => typen.includes(g.typ)).length;
const bestand = (l: Uebersicht): Anfang => ({ ruinen: zaehle(l, 'ruine'), haeuser: zaehle(l, 'wohnhaus'), kette: zaehle(l, ...KETTE), zechen: zaehle(l, 'zeche') });
const kettenrat = (b: Blick): Beratung | undefined => b.raete.find(r => r.ziel?.art === 'bauen' && KETTE.includes(r.ziel.typ));
const dringt = (e: Entscheidung): boolean => e.art === 'ereignis' || e.art === 'angebot';
const kohlerat = (r: Beratung): boolean => r.ziel?.art === 'bauen' && r.ziel.typ === 'zeche' || r.ziel?.art === 'handel' && r.ziel.ware === 'kohle';

/** Acht Schritte für die ersten Monate. Was gerade niemand braucht, wartet. */
const EINFUEHRUNG: Schritt[] = [
  { nr: 'truemmer', titel: 'Räum die ersten Trümmer', text: () => 'Das kostet wenig, bringt Stein und Stahl und schafft Platz. Die Nachbarn atmen auf.', geschafft: b => zaehle(b.lage, 'ruine') < b.anfang.ruinen, hin: b => { b.leitstand.naechsteRuine(); } },
  { nr: 'brot', amt: 'wirtschaft', titel: 'Sorg für Nahrung', text: b => `Der Hof liefert Getreide, die Mühle macht Mehl daraus, die Bäckerei Nahrung. ${kettenrat(b)?.grund ?? 'Fehlt eins davon, bleiben die Teller leer.'}`, geschafft: b => zaehle(b.lage, ...KETTE) > b.anfang.kette, hin: b => { const z = kettenrat(b)?.ziel; if (z) b.leitstand.geheZu(z); else b.leitstand.zeigeBauplatz('baeckerei'); } },
  { nr: 'haus', amt: 'wirtschaft', titel: 'Bau ein Wohnhaus', text: b => `${Math.round(b.lage.staat.suchende)} Menschen suchen eine Wohnung. Jedes Haus bringt Arbeitskräfte, Steuern und Zustimmung.`, geschafft: b => zaehle(b.lage, 'wohnhaus') > b.anfang.haeuser, hin: b => b.leitstand.zeigeBauplatz('wohnhaus') },
  { nr: 'handel', amt: 'finanzen', titel: 'Lass deine Kaufleute handeln', text: () => 'Sag je Ware einmal, was du verkaufst und was du brauchst. Danach läuft es jeden Monat von selbst.', geschafft: b => b.spiel.handel().waren.some(w => w.regel), hin: b => b.leitstand.schalteHandel(true) },
  { nr: 'stimmung', amt: 'inneres', titel: 'Schau, wo es drückt', text: b => b.leitstand.stimmung ? 'Rot heißt verärgert, Grün zufrieden. Klick jetzt auf eine Stadt oder ein Schild. Dort steht, was die Leute am meisten drückt.' : 'Die Stimmungskarte färbt jeden Bezirk. Ein Klick auf eine Stadt nennt ihr größtes Problem.', geschafft: b => b.leitstand.nachgefragt, hin: b => b.leitstand.schalteStimmung(true) },
  { nr: 'buero', titel: 'Komm in dein Büro', text: () => 'Hier liegen Depeschen, Haushalt, Gesetze und die Zeitung. Du regierst vom Schreibtisch aus.', geschafft: b => b.leitstand.staat.offen, hin: b => b.leitstand.schalteStaat(true, 'schreibtisch') },
  { nr: 'kohle', amt: 'finanzen', titel: 'Sorg für den Winter vor', text: b => b.raete.find(kohlerat)?.grund ?? 'Von November bis Februar heizen alle mit Kohle. Auch Stahlwerk und Kraftwerk brauchen sie.', dran: b => b.raete.some(kohlerat), geschafft: b => zaehle(b.lage, 'zeche') > b.anfang.zechen || b.spiel.handel().waren.some(w => w.ware === 'kohle' && w.regel?.art === 'kaufen'), hin: b => { const z = b.raete.find(kohlerat)?.ziel; if (z) b.leitstand.geheZu(z); else b.leitstand.zeigeBauplatz('zeche'); } },
  { nr: 'gesetz', amt: 'inneres', titel: 'Bring dein erstes Gesetz ein', text: () => 'Du brauchst eine Mehrheit im Parlament. Vorher siehst du, wer dafür ist und wer dagegen.', dran: b => b.lage.zeit.monat >= 4, geschafft: b => !!b.spiel.politik().antrag, hin: b => b.leitstand.schalteStaat(true, 'gesetze') },
];

/** Mit Ministern reichen drei. Den ersten erledigt man schon, bevor es losgeht. */
const KURZ: Schritt[] = [
  { nr: 'stuehle', ...SCHRITTE_NEU.stuehle, text: () => SCHRITTE_NEU.stuehle.text, geschafft: b => !!b.leitstand.kabinett?.stuehle.every(s => s.person || !s.bewerber.length), hin: b => b.leitstand.staat.schlageAuf('kabinett') },
  { nr: 'aufgabe', ...SCHRITTE_NEU.aufgabe, text: () => SCHRITTE_NEU.aufgabe.text, geschafft: b => !!b.leitstand.kabinett?.stuehle.some(s => s.aufgabe), hin: b => b.leitstand.leiste.oeffne(b.leitstand.kabinett?.stuehle.find(s => s.person)?.amt ?? null) },
  // Hier zählt nur, was du selbst räumst. Deine Leute räumen auch.
  { ...EINFUEHRUNG[0], ...SCHRITTE_NEU.bauen, text: () => SCHRITTE_NEU.bauen.text, geschafft: b => !zaehle(b.lage, 'ruine') },
];
/** Darum kümmert sich in diesem Amt niemand: Der Stuhl ist leer, oder du machst es selbst. */
export const deins = (k: Kabinettsansicht | null, amt: Amt): boolean => { const s = k?.stuehle.find(x => x.amt === amt); return !s?.person || s.abgabe === 'ichSelbst'; };
/** In wessen Amt ein Rat fällt */
export const ratsamt = ({ ziel, aktion }: Pick<Beratung, 'ziel' | 'aktion'>): Amt => ziel?.art === 'bauen' || ziel?.art === 'raeumen' || aktion?.art === 'raeumeStadt' ? 'wirtschaft' : ziel?.art === 'handel' || aktion?.art === 'handelsregel' || aktion?.art === 'steuer' || ziel?.art === 'staat' && ziel.reiter === 'steuern' ? 'finanzen' : 'inneres';

/** Neues wird einmal erklärt, wenn es zum ersten Mal auftaucht. */
const NEU: Schritt[] = [
  { nr: 'gegner', titel: b => gegner(b.leitstand)!.karte.titel, text: b => gegner(b.leitstand)!.karte.text, dran: b => !!gegner(b.leitstand), hin: b => b.leitstand.schalteStaat(true, 'wahlkampf') },
  { nr: 'depesche', titel: 'Deine erste Depesche', text: () => 'Jemand braucht eine Entscheidung. Lies, was jede Antwort kostet und wen sie freut. Du hast ein paar Wochen Zeit, das Spiel läuft weiter.', dran: b => b.fragen.some(dringt) && !b.spiel.chronik().some(x => x.art === 'entscheidung'), hin: b => b.leitstand.zeigeEntscheidung(b.fragen.find(dringt)?.schluessel) },
  { nr: 'ziel', titel: 'Gib dem Land ein Ziel', text: () => 'Such dir aus, was zu deiner Lage passt. Schaffst du es rechtzeitig, dankt es dir das ganze Land. Verfehlst du es, nehmen sie es dir übel.', dran: b => b.fragen.some(e => e.art === 'ziel'), hin: b => b.leitstand.zeigeEntscheidung(b.fragen.find(e => e.art === 'ziel')?.schluessel) },
  { nr: 'wahlkampf', titel: 'Der Wahlkampf beginnt', text: b => `${b.lage.staat.wahlIn === 1 ? 'Nächsten Monat' : `In ${b.lage.staat.wahlIn} Monaten`} wird gewählt, du brauchst 50 von 100.${b.spiel.wahlstand() ? ` ${b.spiel.wahlstand()!.text}` : ''} Fahr in die Bezirke, die wanken, und versprich nur, was du halten kannst.`, dran: b => !b.lage.staat.frei && b.lage.staat.wahlIn <= 6 && b.lage.staat.wahlIn > 0, hin: b => b.leitstand.schalteStaat(true, 'volk') },
  { nr: 'streik', titel: 'Ein Streik liegt in der Luft', text: () => 'Wer streikt, liefert nicht. Hebst du dort vorher die Stimmung, fällt er aus. Ein Besuch wirkt schnell.', dran: b => b.lage.staat.unruhe === 'streikDroht' || b.lage.staat.unruhe === 'streik', hin: b => b.leitstand.staat.schlageAuf('volk', { bezirk: b.spiel.politik().bezirke.find(x => x.streik)?.nr }) },
  { nr: 'winter', titel: 'Der Winter steht vor der Tür', text: () => 'Von November bis Februar braucht jede Wohnung Kohle. Reicht sie nicht, frieren die Leute, und das merken sie sich.', dran: b => [9, 10, 11].includes(b.lage.zeit.monat % 12), hin: b => { b.leitstand.warum.zeige(null); b.leitstand.warum.zeige('versorgung', document.querySelector<HTMLElement>('[data-kern="versorgung"]')); } },
];

/** Das bleibt auch mit Ministern deine Sache. */
const IMMER = ['gegner', 'wahlkampf'];

/** Wer die Einführung liegen lässt, bekommt trotzdem irgendwann alles zu sehen. */
const EINFUEHRUNG_BIS = 6;
/** Ab diesem Monat rät sie auch dann, wenn noch ein Schritt oder eine Erklärung offen ist. */
const RAT_NEBEN_SCHRITT = 3;

/**
 * Die Staatssekretärin sagt, was jetzt am meisten bringt, und warum. Erst führt sie durch die Grundlagen, danach rät sie laufend.
 * „Zeig es mir“ führt an die richtige Stelle, entscheiden muss der Spieler.
 */
export class Berater {
  readonly kasten = el('section', { class: 'berater', 'aria-label': `${BERATERIN.name}, ${BERATERIN.amt}` });
  private readonly bild = beraterinbild(BERATERIN.name);
  private readonly inhalt = el('div', { class: 'notiz' });
  private stand = '';
  /** Warum der letzte Klick nichts bewirkt hat. Im nächsten Monat ist das vergessen. */
  private warum = { text: '', monat: -1 };
  private zu = false;
  private zettel: Merkzettel | null = null;
  /** Räte und Erklärungen, die gerade dastehen. Der nächste kommt durch die Schlange, sonst lösen sie sich ab, bevor sie jemand gelesen hat. */
  private drin: string[] = [];
  private readonly gedrueckt = druckwaechter(this.kasten);
  private readonly neu = alle(350);

  constructor(private readonly leitstand: Leitstand) {}

  /** Eine neue Partie beginnt mit der Einführung. Wer einen älteren Stand lädt, kennt sich aus. Gesichert wird erst, wenn etwas abgehakt ist. */
  private hole(lage: Uebersicht): Merkzettel {
    if (this.zettel?.startwert === lage.startwert) return this.zettel;
    const alt = liesZettel<Merkzettel | null>('einfuehrung', null), spaet = lage.zeit.monat > 0;
    return this.zettel = alt?.startwert === lage.startwert ? alt : { startwert: lage.startwert, anfang: bestand(lage), fertig: spaet ? NEU.map(x => x.nr) : [], vorbei: spaet || lage.umfang !== 'land' };
  }
  /** Solange die ersten Schritte laufen, bleibt der Tisch leerer als sonst. */
  get fuehrtEin(): boolean { const { lage, einstellungen } = this.leitstand; return einstellungen.berater && lage.zeit.monat < EINFUEHRUNG_BIS && !this.hole(lage).vorbei && (!this.kurz || KURZ.some(s => !this.hole(lage).fertig.includes(s.nr))); }
  /** Deine Leute machen die Arbeit. Dann sagt sie nur noch etwas, wo niemand sitzt. */
  private get kurz(): boolean { const { entlastet, gedaempft } = this.leitstand; return entlastet && gedaempft; }
  private sichere(): void { schreibZettel('einfuehrung', this.zettel); }

  /** Noch einmal von vorn, aus den Einstellungen */
  vonVorn(): void { const { lage } = this.leitstand; this.zettel = { startwert: lage.startwert, anfang: bestand(lage), fertig: [], vorbei: lage.umfang !== 'land', gewaehlt: true }; this.zu = false; this.stand = ''; this.sichere(); }

  aktualisiere(): void { if (!this.gedrueckt()) this.male(); }
  erneuere(): void { this.stand = ''; this.male(true); }
  /** Du hast selbst ein Trümmerfeld geräumt. */
  geraeumt(): void { const { fertig, vorbei } = this.hole(this.leitstand.lage); if (!vorbei && !fertig.includes('truemmer')) this.hake('truemmer'); }

  private male(sofort = false): void {
    const { leitstand } = this, { lage, spiel } = leitstand;
    // Am Wahlabend und nach dem Ende einer Amtszeit hat sie nichts mehr zu raten.
    const weg = !leitstand.einstellungen.berater || leitstand.ende.offen || !!lage.ende;
    if (weg) this.kasten.hidden = true;
    if (weg || leitstand.menue.offen || !this.neu(sofort || !this.stand)) return;
    const z = this.hole(lage), b: Blick = { lage, spiel, leitstand, anfang: z.anfang, raete: spiel.berater(), fragen: leitstand.offeneFragen() };
    // Wer eine Wahl gewonnen hat, braucht keine Erklärungen mehr.
    if (!z.gewaehlt && spiel.amtszeit()) {
      const offen = NEU.filter(x => !z.fertig.includes(x.nr)).map(x => x.nr), neuling = !z.vorbei || offen.length > 0;
      z.gewaehlt = z.vorbei = true; z.fertig.push(...offen);
      if (neuling) this.sichere();
    }
    const { kurz } = this, { kabinett, mitreden } = leitstand, liste = kurz ? [...KURZ, ...EINFUEHRUNG.filter(s => s.amt && deins(kabinett, s.amt))] : EINFUEHRUNG;
    const geschafft = z.vorbei ? [] : liste.filter(s => !z.fertig.includes(s.nr) && s.geschafft!(b));
    if (geschafft.length) { z.fertig.push(...geschafft.map(s => s.nr)); z.monat = lage.zeit.monat; if (EINFUEHRUNG.every(s => z.fertig.includes(s.nr))) z.vorbei = true; this.sichere(); }
    if (leitstand.verdeckt) return;
    const naechstes = NEU.find(s => (!kurz || IMMER.includes(s.nr)) && !z.fertig.includes(s.nr) && s.dran!(b)), neu = naechstes && this.herein([naechstes.nr])[0] ? naechstes : undefined, schritt = z.vorbei ? undefined : liste.find(s => !z.fertig.includes(s.nr) && (!s.dran || s.dran(b)) && (!kurz || KURZ.includes(s) || lage.zeit.monat > (z.monat ?? 0)));
    // In den ersten Monaten steht neben einer Erklärung nur, was wirklich brennt. Später bleibt daneben immer Platz für einen Rat.
    const rat = kurz || mitreden === 'wenig' ? neu || schritt || mitreden === 'wenig' ? [] : b.raete.filter(r => deins(kabinett, ratsamt(r))).slice(0, 1) : neu ? b.raete.filter(r => (r.dringend || lage.zeit.monat >= RAT_NEBEN_SCHRITT) && !(neu.nr === 'winter' && kohlerat(r))).slice(0, 1) : schritt ? lage.zeit.monat < 2 ? [] : b.raete.filter(r => (r.dringend || lage.zeit.monat >= RAT_NEBEN_SCHRITT) && !(schritt.nr === 'brot' && r === kettenrat(b)) && !(schritt.nr === 'kohle' && kohlerat(r))).slice(0, 1) : b.raete.slice(0, mitreden === 'viel' ? 2 : 1), da = this.herein(rat.map(r => r.text)), raete = rat.filter((_, i) => da[i]);
    this.drin = [...neu ? [neu.nr] : [], ...raete.map(r => r.text)];
    // Was brennt, geht jedem anderen Rat vor. Sonst steht es da, wo sie nichts zu raten hat, damit sie nie sagt, es laufe, während oben etwas rot ist.
    const wahl = neu || schritt ? null : spiel.wahlstand(), sorge = neu || schritt ? null : spiel.sorge(), not = sorge && (sorge.zuerst || !raete.some(r => r.dringend) && (sorge.eilt || !raete.some(r => r.aktion))) ? sorge : null, zeige = not ? raete.filter(r => not.zuerst && r.dringend).slice(0, 1) : raete;
    // Selten rutscht ihr etwas heraus, aber nur in der Pause und nie, wenn es brennt.
    const spruch = lage.zeit.pause && !neu && !raete.some(r => r.dringend) ? leitstand.satire.spruch : null;
    // Hat sie nichts zu sagen, gehört der Platz der Karte. Nur was eilt, holt sie zurück.
    if (kurz && !neu && !schritt && !raete.length && !wahl && !not?.eilt) { this.kasten.hidden = true; this.stand = ''; return; }
    this.kasten.hidden = false;
    const warum = this.warum.monat === lage.zeit.monat ? this.warum.text : '', stand = JSON.stringify([lage.startwert, spruch, warum, this.zu, neu && [neu.nr, neu.text(b)], wahl?.in, wahl?.text, schritt && [schritt.nr, schritt.text(b), z.fertig.length], not, zeige.map(r => [r.text, r.grund, r.fehlt])]);
    if (stand === this.stand) return;
    this.stand = stand;
    this.kasten.classList.toggle('zu-klein', this.zu);
    if (this.zu) { this.kasten.replaceChildren(el('button', { class: 'beraterknopf', title: `${BERATERIN.name} hat einen Rat für dich`, 'aria-label': 'Rat aufklappen', onclick: () => this.klappe(false) }, this.bild)); return; }
    const merk = (document.activeElement as HTMLElement | null)?.dataset?.merk;
    this.inhalt.replaceChildren(...echte([
      wahl ? el('p', { class: `wahlstand ${wahl.fehlt ? 'fehlt' : wahl.dann !== null ? 'faellt' : 'reicht'}` }, zeichen('wahl', 17), el('span', {}, el('b', {}, wahl.in ? wahl.in === 1 ? 'Wahl nächsten Monat. ' : `Wahl in ${wahl.in} Monaten. ` : 'Diesen Monat ist Wahl. '), wahl.text.replaceAll(' %', '\u00a0%'))) : null,
      neu ? this.karte(neu.nr, 'Neu', titelVon(neu, b), neu.text(b), () => { this.hake(neu.nr); neu.hin(b); }, ['Verstanden', () => this.hake(neu.nr)]) : null,
      !neu && schritt ? this.karte(schritt.nr, kurz ? KURZ.includes(schritt) ? `Schritt ${KURZ.indexOf(schritt) + 1} von ${KURZ.length}` : 'Das machst du selbst' : `Schritt ${EINFUEHRUNG.indexOf(schritt) + 1} von ${EINFUEHRUNG.length}`, titelVon(schritt, b), schritt.text(b), () => schritt.hin(b), ['Überspringen', () => this.hake(schritt.nr)]) : null,
      not ? this.sorge(not) : null,
      ...(!zeige.length && not?.selbst ? [not.selbst] : zeige).map((r, i) => this.rat(r, i)),
      warum ? el('p', { class: 'achtung', role: 'alert' }, warum) : null,
      !neu && !schritt && !raete.length && !spruch && !not ? el('p', { class: 'leise' }, SORGE.ruhig) : null,
      spruch ? el('p', { class: 'spruch' }, spruch) : null,
      !neu && schritt ? el('button', { class: 'verweis schluss', 'data-merk': 'schluss', onclick: () => { z.vorbei = true; this.sichere(); this.male(true); } }, 'Einführung beenden') : null,
    ]));
    this.kasten.replaceChildren(el('header', {}, this.bild, el('div', {}, el('strong', {}, BERATERIN.name), el('span', {}, BERATERIN.amt)), el('button', { class: 'zu', 'data-merk': 'zu', 'aria-label': 'Rat einklappen', title: 'Rat einklappen', onclick: () => this.klappe(true) }, '×')), this.inhalt);
    if (merk) this.kasten.querySelector<HTMLElement>(`[data-merk="${merk}"]`)?.focus({ preventScroll: true });
  }

  /** Was davon dastehen darf: was schon da ist und höchstens eines mehr */
  private herein(was: string[]): boolean[] {
    const { gedaempft, schlange, lage: { zeit } } = this.leitstand, neu = gedaempft ? was.find(x => !this.drin.includes(x)) : undefined, darf = !!neu && schlange.bitte('rat', neu, zeit.monat) === 'ja';
    return was.map(x => !gedaempft || this.drin.includes(x) || darf && x === neu);
  }

  private klappe(zu: boolean): void { this.zu = zu; this.stand = ''; this.male(true); }
  private hake(nr: string): void { const z = this.zettel!; if (!z.fertig.includes(nr)) z.fertig.push(nr); z.monat = this.leitstand.lage.zeit.monat; if (EINFUEHRUNG.every(s => z.fertig.includes(s.nr))) z.vorbei = true; this.sichere(); this.stand = ''; this.male(true); }

  private karte(nr: string, marke: string, titel: string, text: string, hin: () => void, [name, weg]: [string, () => void]): HTMLElement {
    return el('article', { class: 'schritt' }, el('small', {}, marke), el('strong', {}, titel), el('p', {}, text),
      el('div', { class: 'reihe' }, el('button', { class: 'taste haupt', 'data-merk': `h-${nr}`, onclick: hin }, 'Zeig es mir'), el('button', { class: 'taste', 'data-merk': `s-${nr}`, onclick: weg }, name)));
  }

  /** Was sie drückt, wenn sie nichts zu bauen rät: warum, was hilft und der eine Schritt, der am meisten bringt */
  private sorge({ titel, text, eilt, ziel, wert, knopf, gleich, selbst }: Sorge): HTMLElement {
    const { leitstand } = this, hin = (): void => { if (wert) leitstand.warum.zeige(wert, document.querySelector<HTMLElement>(`[data-kern="${wert}"]`)); else if (ziel) leitstand.zeigeRat({ ziel, aktion: null }); };
    return el('article', { class: eilt ? 'dringend' : '' }, el('strong', {}, eilt ? el('i', { class: 'eilt' }, 'Eilt') : null, titel), el('p', {}, text),
      el('div', { class: 'reihe' },
        gleich ? el('button', { class: 'taste haupt', 'data-merk': 'gleich', onclick: () => { leitstand.tue(gleich.aktion); this.male(true); } }, gleich.text) : null,
        el('button', { class: `taste${gleich || selbst ? '' : ' haupt'}`, 'data-merk': 'sorge', onclick: hin }, knopf)));
  }

  private rat(r: Beratung, i: number): HTMLElement {
    const { leitstand } = this, { ziel, aktion } = r, tu = (name: string, f: () => void): [string, () => void] => [name, () => { this.warum.text = ''; f(); this.male(true); }];
    // Was sich mit einem Klick erledigen lässt, ohne dass etwas zu entscheiden bliebe. Gesetze gehören ins Büro, Besuche auch, außer die Gegenseite redet dort.
    const sofort = aktion?.art === 'handelsregel' || aktion?.art === 'steuer' ? tu('So machen', () => { leitstand.tue(aktion); })
      : r.fehlt ? null : aktion?.art === 'besuch' && gegner(leitstand)?.reise.some(x => x.offen && x.bezirk === aktion.bezirk) ? tu(fuelle(GEGNERRAHMEN.hinfahren, { ort: leitstand.lage.staat.bezirke[aktion.bezirk].name, kosten: leitstand.spiel.politik().besuch.kosten }), () => { leitstand.tue(aktion); })
      : aktion?.art === 'raeumeStadt' ? tu('Alles räumen', () => { if (ziel?.art === 'raeumen') leitstand.zeigeFeld(ziel.feld); leitstand.tue(aktion); })
      : ziel?.art === 'bauen' && ziel.feld >= 0 ? tu('Hier bauen', () => { this.warum = { text: leitstand.baueGleich(ziel.typ, ziel.feld) ?? '', monat: leitstand.lage.zeit.monat }; }) : null;
    return el('article', { class: r.dringend ? 'dringend' : '' }, el('strong', {}, r.dringend ? el('i', { class: 'eilt' }, 'Eilt') : null, r.text), el('p', {}, r.grund), r.fehlt ? el('p', { class: 'achtung' }, r.fehlt) : null,
      ziel || sofort ? el('div', { class: 'reihe' },
        ziel ? el('button', { class: `taste${i || r.fehlt ? '' : ' haupt'}`, 'data-merk': `r-${i}`, onclick: () => leitstand.zeigeRat(r) }, 'Zeig es mir') : null,
        sofort ? el('button', { class: 'taste', 'data-merk': `m-${i}`, onclick: sofort[1] }, sofort[0]) : null) : null);
  }
}
