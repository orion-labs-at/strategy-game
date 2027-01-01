/**
 * Teil der Schnittstelle: worüber die Beraterin spricht, wenn sie keinen Bau und kein Gesetz zu raten hat. Erst was sofort wehtut, dann was die Wahl kosten kann.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie.
 */
import { auftragsproblem, dauersaldo, erstLaeden, fehltDafuer, ganzeProzent, landesgruende, ministerVon, monat, schaetze, steuerfolgen, steuerProblem, STEUERTHEMA, stromsorge, umsturzIn, wahlstand, type Aktion, type Partie, type Staat, type Vorschlag } from './logik';
import { WUNSCHZETTEL } from './werte/amtszeit';
import { aufgabeGegen, aufgabenwerte, MINISTER, type Aufgabe } from './werte/kabinett';
import { WAHL } from './werte/politik';
import { LANDRAT, SORGE, VORAUS } from './werte/rat';
import { SPIELER } from './werte/staaten';
import { STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from './werte/steuern';
import { fuelle, gross, inMonaten, punkteText, THEMEN } from './werte/themen';
import { WAREN } from './werte/waren';
import { amtszeit } from './amtszeitsicht';
import { ampel, warum, type Kernwert } from './lagesicht';
import { zielVon, type Beraterziel, type Beratung } from './weltsicht';

export interface Sorge {
  titel: string; text: string;
  /** Duldet keinen Aufschub und geht jedem anderen Rat vor */
  eilt: boolean;
  /** Steht auch über dem, was sonst noch eilt */
  zuerst: boolean;
  /** Wohin der Knopf führt: an eine Stelle im Büro oder zur Warum-Karte eines Kernwerts */
  ziel: Beraterziel | null; wert: Kernwert | null; knopf: string;
  /** Der eine Schritt, der am meisten hilft, wenn ihn gerade jemand übernehmen kann */
  gleich: { text: string; aktion: Aktion } | null;
  /** Kann das gerade niemand übernehmen: etwas, das du selbst tun kannst */
  selbst?: Beratung;
}

/** Was oben rot ist, in der Reihenfolge, in der es wehtut. Die Stimmung steht hinten, denn von ihr handelt schon die Wahl. */
const ROT: readonly Kernwert[] = ['versorgung', 'geld', 'strom', 'stimmung', 'arbeit'];

/** Eine Stufe weniger, wenn die Kasse das bis zur Wahl trägt, sonst null */
function gesenkt(p: Partie, s: Staat, was: Steuer): Sorge['gleich'] {
  const satz = s.steuern[was] - STEUERREGEL.schritt, rest = Math.min(VORAUS.monate, s.politik.wahl - monat(p));
  if (s.geld <= LANDRAT.reich || steuerProblem(p, s, was, satz)) return null;
  const { einnahme, jetzt } = steuerfolgen(p, SPIELER, was, satz);
  return s.geld + (dauersaldo({ p, s }) + einnahme - jetzt) * rest < LANDRAT.arm ? null : { text: fuelle(SORGE.senken, { name: steuerwerte(was).name, satz }), aktion: { art: 'steuer', was, satz } };
}

/** Kann vor der Wahl niemand mehr helfen, wirkt eine niedrigere Steuer noch im selben Monat. Die teuerste zuerst, sonst null */
function schneller(p: Partie, s: Staat): { text: string; gleich: Sorge['gleich'] } | null {
  const { gruende } = landesgruende(p, s);
  for (const x of gruende.filter(g => g.zahl <= -VORAUS.grundAb).sort((a, b) => a.zahl - b.zahl)) {
    const was = STEUERLISTE.find(y => STEUERTHEMA[y] === x.thema), gleich = was ? gesenkt(p, s, was) : null;
    if (gleich) return { text: fuelle(SORGE.schneller, { was: x.text, punkte: punkteText(-x.zahl) }), gleich };
  }
  return null;
}

const kuemmern = (wer: keyof typeof MINISTER): string => fuelle(WUNSCHZETTEL.kuemmern, { name: MINISTER[wer].kurz });
/** Welcher Minister es dir mit dieser Aufgabe abnimmt. Wer schon etwas tut, ließe es dafür liegen, das entscheidest du am Kabinettstisch. */
function abgeben(p: Partie, s: Staat, was: Aufgabe | undefined): { gleich: Sorge['gleich']; dran: string } {
  const amt = was && aufgabenwerte(was).amt, x = amt ? ministerVon(s, amt) : null, a = amt && x && !x.aufgabe && !auftragsproblem(p, s, amt, was) ? schaetze(p, s, amt, was) : null;
  return { gleich: a && x && a.urteil !== 'nicht' && !a.zuTeuer ? { text: kuemmern(x.wer), aktion: { art: 'auftrag', amt: amt!, was: was! } } : null, dran: x?.aufgabe?.was === was && x ? fuelle(WUNSCHZETTEL.dran, { name: MINISTER[x.wer].kurz }) : '' };
}

/** Was du selbst tun kannst, wenn kein Minister frei ist: der beste Rat vom Schreibtisch, den die Kasse heute trägt, solange es eilt oder die nächste Wahl auf dem Spiel steht. Geht das Geld aus, nur, was welches bringt oder spart. */
export function mithilfe(p: Partie, x: Sorge, alle: readonly Vorschlag[]): Beratung | null {
  const s = p.staaten[SPIELER], erst = erstLaeden(p, s), klamm = x.wert === 'geld', zuSpaet = !x.wert && !p.frei && s.politik.wahl - monat(p) <= VORAUS.bauschluss;
  // Ein Gesetz einzubringen ist schon ein Schritt, den nur du tun kannst. Das Nächste nennt sie, wenn es im Parlament liegt.
  if (x.gleich || x.wert && !x.eilt || x.knopf === SORGE.gesetze && !s.politik.antrag) return null;
  const passt = ({ problem, aktion: a }: Vorschlag): boolean => {
    const spart = a.art === 'handelsregel' && a.regel?.art !== 'kaufen';
    if (klamm) return spart || problem === 'kasse';
    // Fehlt Strom, hilft kein Hof. Fehlt noch etwas in den Läden, hilft kein Haus. Und einen Einkauf zu beenden gewinnt keine Wahl.
    return (x.wert !== 'strom' || problem === 'strom') && !(erst && problem === 'wohnen') && !(a.art === 'handelsregel' && !a.regel) && !(zuSpaet && a.art === 'bauen');
  };
  // Geht es um einen Wunsch, kommt zuerst, was mehr in die Läden bringt: Davon werden auch die Häuser besser.
  const vorn = x.knopf === SORGE.wunsch ? alle.filter(y => y.problem === 'gueter') : [], v = [...vorn, ...alle].find(y => passt(y) && (klamm || s.geld - y.geld >= LANDRAT.arm) && !fehltDafuer(s, y.kosten, y.geld));
  return v ? { text: v.text, grund: fuelle(SORGE.selbst, { grund: v.grund }), dringend: false, fehlt: null, ziel: zielVon(p, v.aktion), aktion: v.aktion } : null;
}

/** Höchstens eine. null heißt: Es läuft wirklich. */
export function sorge(p: Partie): Sorge | null {
  if (p.umfang !== 'land' || p.ende) return null;
  const s = p.staaten[SPIELER], sturz = umsturzIn(p, s), rot = ampel(p).filter(a => a.zustand === 'schlecht').sort((a, b) => ROT.indexOf(a.wert) - ROT.indexOf(b.wert)), stand = wahlstand(p, s);
  const volk: Beraterziel = { art: 'staat', reiter: 'volk' }, nachMangel = { kohle: { was: 'kohle', thema: 'kaelte' }, nahrung: { was: 'brot', thema: 'hunger' } } as const;
  const ausAmpel = ({ wert, text, ware }: (typeof rot)[number], eilt: boolean): Sorge => {
    // Fehlt Brot, nennt sie nicht die Kohle.
    const mangel = ware === 'kohle' || ware === 'nahrung' ? nachMangel[ware] : null, grund = wert === 'strom' ? stromsorge(p, SPIELER)?.art : null;
    const { gleich, dran } = abgeben(p, s, mangel?.was ?? (grund === 'strom' ? 'strom' : grund === 'brennstoff' ? 'kohle' : wert === 'geld' ? 'kasse' : wert === 'arbeit' ? 'arbeit' : undefined)), nur = mangel && ware ? WAREN[ware].name : '';
    const z = wert === 'strom' ? undefined : warum(p, wert).zeilen.find(x => !x.gut && x.hilft && x.anzeige.includes(nur));
    const hilft = wert === 'strom' ? stromsorge(p, SPIELER)?.hilft ?? '' : z ? `${z.text}: ${z.anzeige}. ${z.hilft}` : mangel ? THEMEN[mangel.thema].hilft : '';
    return { titel: text, text: [hilft, dran].filter(Boolean).join(' '), eilt, zuerst: false, ziel: null, wert, knopf: SORGE.warum, gleich };
  };
  if (sturz !== null) {
    const grund = warum(p, 'stimmung').zeilen.find(z => !z.gut && z.hilft);
    return { titel: fuelle(SORGE.umsturz, { wann: inMonaten(sturz) }), text: fuelle(SORGE.umsturzText, { n: ganzeProzent(s.politik.zustimmung), ab: WAHL.umsturzUnter, grund: grund ? fuelle(SORGE.umsturzGrund, { was: grund.text, hilft: grund.hilft! }) : '' }), eilt: true, zuerst: true, ziel: volk, wert: null, knopf: SORGE.hin, gleich: null };
  }
  // Steht das nächste Kraftwerk schon im Bau, ist der Strom kein Grund, alles andere zu verschweigen.
  const imBau = stromsorge(p, SPIELER)?.art === 'imBau', wort = stand?.sorge?.art === 'wort', jetzt = rot.find(a => a.wert === 'versorgung' || !wort && (a.wert === 'geld' || a.wert === 'strom' && !imBau));
  if (jetzt) return ausAmpel(jetzt, true);
  if (stand?.sorge && stand.sorge.art !== 'strom') {
    const { art, text, zahl, hilft, wunsch, thema } = stand.sorge, steuer = wunsch ? undefined : STEUERLISTE.find(x => STEUERTHEMA[x] === thema), gesetz = !wunsch && (thema === 'gesetz' || thema === 'rauch'), zeile = wunsch && amtszeit(p)?.wuensche.find(w => w.was === wunsch), auf = zeile && zeile.aufgabe, x = auf && ministerVon(s, auf.amt), gegen = wunsch || !thema ? undefined : aufgabeGegen(thema, !!s.amtszeit), laeden = gegen === 'wohnungen' && erstLaeden(p, s), sonst = abgeben(p, s, laeden ? 'laeden' : gegen);
    const eilt = (stand.fehlt > 0 || stand.dann !== null) && stand.in <= VORAUS.eilt || wort;
    // Wer schon etwas tut, lässt es dafür liegen. Das entscheidest du auf dem Wunschzettel.
    const gleich = auf && x && !x.aufgabe ? { text: kuemmern(x.wer), aktion: { art: 'auftrag' as const, ...auf } } : steuer && gesenkt(p, s, steuer) || sonst.gleich, rasch = eilt && !gleich && !steuer ? schneller(p, s) : null;
    return {
      titel: art === 'wort' ? fuelle(SORGE.wort, { was: text, punkte: punkteText(-zahl) }) : fuelle(stand.dann !== null ? SORGE.bald : SORGE.titel, { was: text, punkte: punkteText(Math.max(1, -zahl)) }),
      text: [zeile ? `${gross(zeile.anzeige)}.` : '', zeile?.dran ? fuelle(WUNSCHZETTEL.dran, { name: zeile.dran }) : laeden ? SORGE.erstLaeden : hilft, sonst.dran, rasch?.text, art !== 'wort' && s.geld > LANDRAT.reich ? fuelle(SORGE.kasse, { n: Math.floor(s.geld) }) : ''].filter(Boolean).join(' '),
      eilt, zuerst: false, wert: null,
      // Der Knopf führt dorthin, wo es sich ändern lässt.
      ...(steuer ? { ziel: { art: 'staat', reiter: 'steuern', steuer }, knopf: SORGE.steuern } : wunsch === 'freizeit' ? { ziel: { art: 'staat', reiter: 'parlament', gesetz: 'arbeitszeit' }, knopf: SORGE.gesetze } : gesetz ? { ziel: { art: 'staat', reiter: 'parlament' }, knopf: SORGE.gesetze } : { ziel: volk, knopf: wunsch ? SORGE.wunsch : SORGE.hin }),
      gleich: gleich ?? rasch?.gleich ?? null,
    };
  }
  return rot[0] ? ausAmpel(rot[0], false) : null;
}
