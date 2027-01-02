/**
 * Teil der Schnittstelle: worüber die Beraterin spricht, wenn sie keinen Bau und kein Gesetz zu raten hat. Erst was sofort wehtut, dann was die Wahl kosten kann.
 * Hier wird nur gelesen. Keine dieser Abfragen verändert die Partie.
 */
import { auftragsproblem, baukosten, besterPlatz, dauersaldo, erstLaeden, fehltDafuer, ganzeProzent, haltungen, landesgruende, ministerVon, monat, noetig, schaetze, steuerfolgen, steuerProblem, STEUERTHEMA, stromsorge, umsturzIn, wahlstand, wunsch as parteiwunsch, type Aktion, type Partie, type Staat, type Vorschlag, type Wahlsorge } from './logik';
import { WUNSCH, WUNSCHZETTEL } from './werte/amtszeit';
import { aufgabeGegen, aufgabenwerte, MINISTER, type Amt, type Aufgabe } from './werte/kabinett';
import { GESETZLISTE, gesetzwerte, PARLAMENT, PARTEIEN, PARTEILISTE, WAHL, type Gesetz, type Partei } from './werte/politik';
import { LANDRAT, SORGE, VORAUS } from './werte/rat';
import { SPIELER } from './werte/staaten';
import { AUSGABEN, STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from './werte/steuern';
import { anzahlText, fuelle, gross, imBezirk, inMonaten, punkteText, THEMEN } from './werte/themen';
import { WAREN } from './werte/waren';
import { amtszeit } from './amtszeitsicht';
import { ampel, warum, type Kernwert } from './lagesicht';
import { streitrat } from './streitsicht';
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
  /** Der Knopf selbst ist der Schritt: Hinter ihm wartet etwas, das nur du tun kannst. */
  dein?: boolean;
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
/** Wer sich in diesem Amt schon kümmert, und ob er es nach seiner eigenen Rechnung allein schafft */
function dranText(p: Partie, s: Staat, amt: Amt): string {
  const x = ministerVon(s, amt), a = x?.aufgabe;
  return x && a ? fuelle(schaetze(p, s, amt, a.was, a.bezirk, a).urteil === 'nicht' ? WUNSCHZETTEL.allein : WUNSCHZETTEL.dran, { name: MINISTER[x.wer].kurz }) : '';
}
/** Welcher Minister es dir mit dieser Aufgabe abnimmt. Wer schon etwas tut, ließe es dafür liegen, das entscheidest du am Kabinettstisch. */
function abgeben(p: Partie, s: Staat, was: Aufgabe | undefined): { gleich: Sorge['gleich']; dran: string } {
  const amt = was && aufgabenwerte(was).amt, x = amt ? ministerVon(s, amt) : null, a = amt && x && !x.aufgabe && !auftragsproblem(p, s, amt, was) ? schaetze(p, s, amt, was) : null;
  return { gleich: a && x && a.urteil !== 'nicht' && !a.zuTeuer ? { text: kuemmern(x.wer), aktion: { art: 'auftrag', amt: amt!, was: was! } } : null, dran: amt && x?.aufgabe?.was === was ? dranText(p, s, amt) : '' };
}

/** Wie ein Gesetz durchs Parlament kommt: wo es gerade steht, was im Weg ist und der Schritt, der hilft. `dein`: Du bringst es im Büro ein. */
/** `hoeher`: Gesucht ist die nächste Stufe, sonst steht dir jede andere frei. */
/** `ruht`: Bis auf Weiteres ist hier nichts zu machen, und warum */
interface Gesetzesweg { text: string; gleich: Sorge['gleich']; dein: boolean; stufe?: number; ruht?: string }
function gesetzesweg(p: Partie, s: Staat, gesetz: Gesetz, hoeher: boolean): Gesetzesweg {
  const q = s.politik, m = monat(p), a = q.antrag, n = noetig(gesetz), { stufen } = gesetzwerte(gesetz), sperre = (q.gesperrt[gesetz] ?? 0) - m, W = SORGE.weg;
  const ja = (stufe: number, rede: boolean, zusagen: Partei[]): number => haltungen(p, { ...s, politik: { ...q, antrag: { gesetz, stufe, am: m, rede, zusagen } } }, gesetz, stufe).reduce((x, h) => x + h.ja, 0);
  /** Wer für eine Zusage am meisten Stimmen bringt */
  const partner = (stufe: number, rede: boolean, zusagen: Partei[]) => PARTEILISTE.filter(x => x !== 'volksbund' && !q.zusagen.some(z => z.partei === x) && (q.groll[x] ?? -1) <= m && parteiwunsch(s, x)).map(x => ({ x, ja: ja(stufe, rede, [...zusagen, x]) })).sort((x, y) => y.ja - x.ja)[0];
  const klein = (x: string): string => x.charAt(0).toLowerCase() + x.slice(1), stimmen = (x: number, davor = 'noch '): string => klein(fuelle(x === 1 ? W.eine : W.viele, { n: x, davor })), bringt = (x: number): string => anzahlText(x, 'Stimme', 'Stimmen'), wartet = (text: string): Gesetzesweg => ({ text, gleich: null, dein: false });
  if (a?.gesetz === gesetz) {
    const da = ja(a.stufe, a.rede, a.zusagen), fehlt = n - da, wann = inMonaten(Math.max(1, a.am - m)), kopf = fuelle(W.laeuft, { wann, stimmen: stimmen(fehlt) });
    if (fehlt <= 0) return wartet(fuelle(W.reicht, { wann }));
    const mehr = !a.rede && q.redeAb <= m && s.geld >= PARLAMENT.redeKosten ? ja(a.stufe, true, a.zusagen) - da : 0, x = partner(a.stufe, a.rede, a.zusagen), will = x && parteiwunsch(s, x.x);
    if (mehr > 0) return { text: `${kopf} ${fuelle(W.redeBringt, { kosten: PARLAMENT.redeKosten, stimmen: bringt(mehr) })}`, gleich: { text: W.rede, aktion: { art: 'rede' } }, dein: false };
    if (x && will && x.ja > da) return { text: `${kopf} ${fuelle(W.zusage, { partei: gross(PARTEIEN[x.x].wer), stimmen: bringt(x.ja - da), monate: PARLAMENT.zusageFrist, gesetz: gesetzwerte(will.gesetz).stufen[will.stufe].beschluss })}`, gleich: { text: fuelle(W.zusagen, { partei: gross(PARTEIEN[x.x].wem) }), aktion: { art: 'zusage', partei: x.x } }, dein: false };
    return wartet(`${kopf} ${W.keine}`);
  }
  if (a) return wartet(fuelle(W.anderes, { name: gesetzwerte(a.gesetz).name, wann: inMonaten(Math.max(1, a.am - m)) }));
  if (sperre > 0) return { ...wartet(fuelle(W.ruht, { wann: inMonaten(sperre) })), ruht: fuelle(W.aberRuht, { wann: inMonaten(sperre) }) };
  if (!p.frei && q.wahl - m <= PARLAMENT.beratung) return { ...wartet(W.zuSpaet), ruht: W.aberZuSpaet };
  if (!hoeher) return { text: '', gleich: null, dein: true };
  // Die beste Stufe, für die es mit allem, was du tun kannst, reicht
  const rede = q.redeAb <= m + PARLAMENT.beratung - 1, weiter = stufen.map((_, i) => i).filter(i => i > q.gesetze[gesetz]).reverse();
  for (const stufe of weiter) {
    const heute = ja(stufe, false, []), geredet = ja(stufe, rede, []), x = partner(stufe, rede, []), name = stufen[stufe].name;
    if (heute >= n) return { text: fuelle(W.heute, { stufe: name }), gleich: null, dein: true, stufe };
    const fehlen = fuelle(W.fehlen, { stufe: name, stimmen: stimmen(n - heute, 'heute noch ') });
    if (geredet >= n) return { text: `${fehlen} ${W.mitRede}`, gleich: null, dein: true, stufe };
    if (x && x.ja >= n) return { text: `${fehlen} ${fuelle(rede ? W.mitBeidem : W.mitZusage, { partei: PARTEIEN[x.x].wen })}`, gleich: null, dein: true, stufe };
  }
  return weiter.length ? { ...wartet(fuelle(W.aussichtslos, { stimmen: stimmen(n - ja(weiter.at(-1)!, rede, [])) })), ruht: W.aberAussichtslos } : wartet('');
}
/** Hat ein Satz schon dagestanden, steht er nicht noch einmal da. */
function einmal(titel: string, text: string): string {
  const da = new Set([titel.replace(/[.!]$/, '')]);
  return text.split(/(?<=[a-zäöüß%][.!]) (?=[A-ZÄÖÜ„])/).filter(x => { const kern = x.replace(/[.!]$/, ''); return !da.has(kern) && !!da.add(kern); }).join(' ');
}

const BROTKETTE: readonly string[] = ['bauernhof', 'muehle', 'baeckerei'];
/** Was du selbst tun kannst, wenn kein Minister frei ist oder er es allein nicht schafft: der beste Rat vom Schreibtisch, den die Kasse heute trägt, sonst der, auf den du sparst. Geht das Geld aus, nur, was welches bringt oder spart. */
export function mithilfe(p: Partie, x: Sorge, alle: readonly Vorschlag[]): Beratung | null {
  const s = p.staaten[SPIELER], klamm = x.wert === 'geld', zuSpaet = !x.wert && !p.frei && s.politik.wahl - monat(p) <= VORAUS.bauschluss;
  if (x.gleich || x.dein || x.wert && !x.eilt) return null;
  if (x.selbst) return x.selbst;
  const passt = ({ problem, aktion: a }: Vorschlag): boolean => {
    const spart = a.art === 'handelsregel' && a.regel?.art !== 'kaufen';
    if (klamm) return spart || problem === 'kasse';
    // Fehlt Strom, hilft kein Hof. Und einen Einkauf zu beenden gewinnt keine Wahl.
    return (x.wert !== 'strom' || problem === 'strom') && !(a.art === 'handelsregel' && !a.regel) && !(zuSpaet && a.art === 'bauen');
  };
  // Geht es um einen Wunsch, kommt zuerst, was mehr in die Läden bringt: Davon werden auch die Häuser besser.
  const vorn = x.knopf === SORGE.wunsch ? alle.filter(y => y.problem === 'gueter') : [], liste = [...vorn, ...alle].filter(passt), traegt = (y: Vorschlag): boolean => klamm || s.geld - y.geld >= LANDRAT.arm, v = liste.find(y => traegt(y) && !fehltDafuer(s, y.kosten, y.geld)) ?? liste[0];
  if (!v) return null;
  const fehlt = fehltDafuer(s, v.kosten, v.geld) ?? (traegt(v) ? null : SORGE.sparen);
  const kette = v.aktion.art === 'bauen' && BROTKETTE.includes(v.aktion.typ) ? ` ${SORGE.kette}` : '';
  return { text: v.text, grund: `${fuelle(fehlt ? SORGE.naechstes : SORGE.selbst, { grund: v.grund })}${kette}`, dringend: false, fehlt, ziel: zielVon(p, v.aktion), aktion: v.aktion };
}

/** Höchstens eine. null heißt: Es läuft wirklich. */
export function sorge(p: Partie): Sorge | null {
  if (p.umfang !== 'land' || p.ende) return null;
  const s = p.staaten[SPIELER], sturz = umsturzIn(p, s), rot = ampel(p).filter(a => a.zustand === 'schlecht').sort((a, b) => ROT.indexOf(a.wert) - ROT.indexOf(b.wert)), stand = wahlstand(p, s);
  const volk: Beraterziel = { art: 'staat', reiter: 'volk' }, nachMangel = { kohle: { was: 'kohle', thema: 'kaelte' }, nahrung: { was: 'brot', thema: 'hunger' } } as const;
  const ausAmpel = ({ wert, text, ware }: (typeof rot)[number], eilt: boolean): Sorge => {
    // Fehlt Brot, nennt sie nicht die Kohle.
    const mangel = ware === 'kohle' || ware === 'nahrung' ? nachMangel[ware] : null, netz = wert === 'strom' ? stromsorge(p, SPIELER) : null, grund = netz?.art;
    const { gleich, dran } = abgeben(p, s, mangel?.was ?? (grund === 'strom' ? 'strom' : grund === 'brennstoff' ? 'kohle' : wert === 'geld' ? 'kasse' : wert === 'arbeit' ? 'arbeit' : undefined)), nur = mangel && ware ? WAREN[ware].name : '';
    // An der Verwaltung lässt sich nichts ändern. Genannt wird, was du ändern kannst.
    const offen = wert === 'strom' ? [] : warum(p, wert).zeilen.filter(x => !x.gut && x.hilft && x.anzeige.includes(nur)), z = (wert === 'geld' ? offen.find(x => x.text !== AUSGABEN.verwaltung.name && x.text !== AUSGABEN.gebaeude.name && x.text !== AUSGABEN.raten.name) : undefined) ?? offen[0];
    const hilft = netz ? netz.hilft : z ? `${z.text}: ${z.anzeige}. ${z.hilft}` : mangel ? THEMEN[mangel.thema].hilft : '';
    return { titel: text, text: einmal(text, [hilft, dran].filter(Boolean).join(' ')), eilt, zuerst: false, ziel: null, wert, knopf: SORGE.warum, gleich, ...(netz?.bezirk !== undefined && !gleich && { selbst: haus(netz.bezirk) }) };
  };
  /** Dem Kraftwerk fehlen Leute: ein Haus im selben Bezirk */
  const haus = (nr: number): Beratung | undefined => { const feld = besterPlatz(p, SPIELER, 'wohnhaus', nr), { kosten, geld } = baukosten(p, s, 'wohnhaus'), aktion: Aktion = { art: 'bauen', typ: 'wohnhaus', feld }; return feld < 0 ? undefined : { text: `Wohnhaus ${imBezirk(s.bezirke[nr].name)} bauen`, grund: fuelle(SORGE.selbst, { grund: '' }).trim(), dringend: false, fehlt: fehltDafuer(s, kosten, geld), ziel: zielVon(p, aktion), aktion }; };
  if (sturz !== null) {
    const grund = warum(p, 'stimmung').zeilen.find(z => !z.gut && z.hilft);
    return { titel: fuelle(SORGE.umsturz, { wann: inMonaten(sturz) }), text: fuelle(SORGE.umsturzText, { n: ganzeProzent(s.politik.zustimmung), ab: WAHL.umsturzUnter, grund: grund ? fuelle(SORGE.umsturzGrund, { was: grund.text, hilft: grund.hilft! }) : '' }), eilt: true, zuerst: true, ziel: volk, wert: null, knopf: SORGE.hin, gleich: null };
  }
  // Steht das nächste Kraftwerk schon im Bau, ist der Strom kein Grund, alles andere zu verschweigen.
  const imBau = stromsorge(p, SPIELER)?.art === 'imBau', wort = stand?.sorge?.art === 'wort', jetzt = rot.find(a => a.wert === 'versorgung' || !wort && (a.wert === 'geld' || a.wert === 'strom' && !imBau));
  if (jetzt) return ausAmpel(jetzt, true);
  // Mit einer neuen Division ändert sich, was Fordern bringt. Das sagt sie zwei Monate lang, danach steht es nur noch auf der Karte.
  const rat = streitrat(p); if (rat) return { ...rat, eilt: false, zuerst: false, ziel: { art: 'streit' }, wert: null, gleich: null, dein: true };
  if (stand?.sorge && stand.sorge.art !== 'strom') {
    const gesetzZu = ({ text, wunsch, thema }: Wahlsorge): Gesetz | undefined => wunsch === 'freizeit' ? 'arbeitszeit' : wunsch ? undefined : thema === 'rauch' ? 'auflagen' : thema === 'gesetz' ? GESETZLISTE.find(g => text.startsWith(`${gesetzwerte(g).name}:`)) : undefined;
    const wegZu = (x: Wahlsorge): Gesetzesweg | undefined => { const g = gesetzZu(x); return g && gesetzesweg(p, s, g, !!x.wunsch || x.thema === 'rauch'); };
    // Ruht ein Gesetz, hilft es niemandem, ein Jahr lang davor zu sitzen. Dann geht es um das Teuerste, an dem du etwas ändern kannst.
    const aber = wegZu(stand.sorge)?.ruht, statt = aber && stand.weitere.find(x => !wegZu(x)?.ruht), zuerst = statt ? `${fuelle(SORGE.weg.mehr, { was: stand.sorge.text })} ${aber}` : '', dran = statt || stand.sorge;
    const { art, text, zahl, wunsch, thema } = dran, steuer = wunsch ? undefined : STEUERLISTE.find(x => STEUERTHEMA[x] === thema), gesetz = !wunsch && (thema === 'gesetz' || thema === 'rauch'), zeile = wunsch && amtszeit(p)?.wuensche.find(w => w.was === wunsch), auf = zeile && zeile.aufgabe, x = auf && ministerVon(s, auf.amt), gegen = wunsch || !thema ? undefined : aufgabeGegen(thema, !!s.amtszeit), laeden = gegen === 'wohnungen' && erstLaeden(p, s), sonst = abgeben(p, s, laeden ? 'laeden' : gegen);
    const nr = gesetzZu(dran), weg = wegZu(dran), hilft = weg?.text || dran.hilft;
    const eilt = (stand.fehlt > 0 || stand.dann !== null) && stand.in <= VORAUS.eilt || wort;
    // Wer schon etwas tut, lässt es dafür liegen. Das entscheidest du auf dem Wunschzettel.
    const gleich = weg ? weg.gleich : auf && x && !x.aufgabe ? { text: kuemmern(x.wer), aktion: { art: 'auftrag' as const, ...auf } } : steuer && gesenkt(p, s, steuer) || sonst.gleich, rasch = eilt && !gleich && !steuer && !weg?.dein ? schneller(p, s) : null, titel = art === 'wort' ? fuelle(SORGE.wort, { was: text, punkte: punkteText(-zahl) }) : fuelle(stand.dann !== null ? SORGE.bald : SORGE.titel, { was: text, punkte: punkteText(Math.max(1, -zahl)) });
    return {
      titel,
      text: einmal(titel, [zeile ? `${gross(zeile.anzeige)}.` : '', zeile?.dran && !weg ? dranText(p, s, WUNSCH[wunsch!].amt) : hilft, sonst.dran, rasch?.text, art !== 'wort' && s.geld > LANDRAT.reich ? fuelle(SORGE.kasse, { n: Math.floor(s.geld) }) : '', zuerst].filter(Boolean).join(' ')),
      eilt, zuerst: false, wert: null,
      // Der Knopf führt dorthin, wo es sich ändern lässt.
      ...(steuer ? { ziel: { art: 'staat', reiter: 'steuern', steuer }, knopf: SORGE.steuern } : nr ? { ziel: { art: 'staat', reiter: 'parlament', gesetz: nr, ...(weg?.stufe !== undefined && { stufe: weg.stufe }) }, knopf: SORGE.gesetze, ...(weg?.dein && { dein: true }) } : gesetz ? { ziel: { art: 'staat', reiter: 'parlament' }, knopf: SORGE.gesetze, dein: true } : { ziel: volk, knopf: wunsch ? SORGE.wunsch : SORGE.hin }),
      gleich: gleich ?? rasch?.gleich ?? null,
    };
  }
  return rot[0] ? ausAmpel(rot[0], false) : null;
}
