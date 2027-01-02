import { WUNSCH, WUNSCHLISTE } from '../werte/amtszeit';
import { GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { figurwerte, type Figur } from '../werte/figuren';
import { GEGNER } from '../werte/gegner';
import { gegnerfigur, GEGNERRAHMEN } from '../werte/gegnertexte';
import { GRUNDPREIS, MARKT, WELTMARKT } from '../werte/handel';
import { BESUCH, GESETZLISTE, gesetzwerte, GRUPPENLISTE, PARLAMENT, URSACHEN, VERSPRECHEN, WAHL, WAHLVERSPRECHEN, type Gesetz, type Stufe, type Versprechen } from '../werte/politik';
import { LANDRAT as R } from '../werte/rat';
import { innenstadtpreis } from '../werte/innenstadt';
import type { Amt } from '../werte/kabinett';
import { AMPEL, WEIT } from '../werte/lage';
import { STROM } from '../werte/regionen';
import { SPIELER } from '../werte/staaten';
import { STEUERLISTE, STEUERREGEL, steuerwerte } from '../werte/steuern';
import { fuelle, imBezirk, inMonaten, punkteText, zitat, type Thema } from '../werte/themen';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { HAUSHALT, WOHNEN } from '../werte/wirtschaft';
import type { Zielart } from '../werte/ziele';
import { mitAnschluss, stadtruinen } from './bauen';
import { besterPlatz, imBau } from './bauplatz';
import { bezirkslage, bezirkVon } from './bezirke';
import { bilanz } from './bilanz';
import { klemme, umkreis } from './felder';
import { gegenlauf, hofbezirk, istSorge, istStation, STEUERTHEMA, stichwort } from './gegner';
import { saldo, steuerfolgen, steuerProblem } from './haushalt';
import { innenstadtBauten, innenstadtraumBis } from './innenstadt';
import { anzahl, baukosten, betriebsart, eintraege, gebaeudeVon, monat, tempoVon, wohnraum } from './kennzahlen';
import { antragProblem, brotsoll, haltungen, istErfuellt, noetig } from './politik';
import { handelsrat, lagebild, type Lagebild, type Problemfeld, type Vorschlag } from './rat';
import { erstLaeden, landesanteil, landesgruende, wunschstand } from './stimmung';
import { strom, stromzustand, type Stromlage } from './strom';
import { ministerVon } from './treue';
import type { Aktion, Handelsregel, Partie, Staat, Vorwurf } from './typen';
import { reichtText, vorratslage, vorschau, winterNah, type Vorratslage, type Vorschau } from './versorgung';
import { besuchProblem, umsturzIn } from './wahl';
import { einkaufspreis, verkaufspreis } from './weltmarkt';
import { gesetzfaktor, sekundenProMonat } from './zeit';

/**
 * Die Beraterin in `land`. Sie denkt in Bezirken und kennt neben dem Bauen auch Steuern, Gesetze, Handel und Wahlkampf.
 * Hier wird nur gelesen, nie verändert.
 */

const TYPEN = (Object.keys(GEBAEUDE) as GebaeudeTyp[]).filter(t => !gebaeudeWerte(t).fest && !gebaeudeWerte(t).raeumen && !gebaeudeWerte(t).nurEuropa);
const gross = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Woran etwas hängt: Fehlt Mehl oder Getreide, geht es um Nahrung, fehlt Erz, um Güter. Zwei Vorschläge zum selben Problem legt sie nie zugleich vor. */
const KETTENGLIED: Partial<Record<Ware, Problemfeld>> = { mehl: 'nahrung', getreide: 'nahrung', vieh: 'nahrung', erz: 'gueter', stahl: 'gueter' };

interface Ort { name: string; im: string; leute: number; /** Anteil am ganzen Volk */ gewicht: number; ohneDach: number; /** Ein Teil davon zieht bald in eine neue Innenstadt und ist oben schon abgezogen */ neubau: boolean; kraefte: number; stellen: number; arbeiter: number }

interface Blick {
  p: Partie; s: Staat; l: Lagebild; orte: Ort[]; m: number; liste: Vorschlag[]; ruinen: number;
  /** Dieselbe Vorausrechnung wie Ampel und Warum, dazu eine ohne Handel: So lange kämst du aus eigener Kraft hin */
  v: Vorschau; eigen: Vorschau; not: Vorratslage; strom: Stromlage;
  /** Monate bis zur Wahl */
  wahl: number;
  /** So viel Nahrung verlangt ein offenes Versprechen, sonst 0. `knapp` heißt: Bis zur Abrechnung reicht es nicht sicher, und es wird Zeit, dafür einzukaufen. */
  wort: { nahrung: number; knapp: boolean };
  sicht: Sicht;
  /** Für wen gerechnet wird. Ohne Amt für dich */
  amt?: Amt;
}
/** Wie weit jemand in die Kasse schaut. `voraus`: So viele Monate vorher sieht er kommen, dass sie leer wird. `baugeld`: So viel soll im Monat übrig bleiben, wenn er ein Gesetz bezahlt oder eine Steuer senkt. `sparsam`: Für volle Läden kauft er nicht groß ein, solange das keine Aufgabe ist. */
export interface Sicht { voraus: number; baugeld: number; sparsam?: boolean }

/** Womit sich jedes Amt befasst. Ein Minister liest nur seinen Teil, das spart die teure Suche nach Bauplätzen, wenn es um Steuern oder Gesetze geht. */
const RESSORT: Record<Amt, ((b: Blick) => void)[]> = { wirtschaft: [baue, raeume, handle], finanzen: [handle, steuere], inneres: [beschliesse, besuche] };
/** Rechnet erst, wenn jemand danach fragt, und dann nur einmal */
const einmal = <T extends object>(f: () => T): (() => T) => { let x: T | undefined; return () => x ??= f(); };

/** `amt`: nur, was dieses Amt angeht, sonst alles */
export function landrat(p: Partie, sicht: Sicht = { voraus: 0, baugeld: R.baugeld }, amt?: Amt): Vorschlag[] {
  const s = p.staaten[SPIELER], bald = imBau(p, SPIELER), alle = Math.max(1, s.einwohner), neu = innenstadtBauten(p).filter(x => innenstadtpreis(x.stadt, x.stil).wohnraum).map(x => bezirkVon(p, x.feld));
  const orte = bezirkslage(p, SPIELER).map((b, i): Ort => {
    const x = s.bezirke[i];
    return { name: x.name, im: imBezirk(x.name), leute: Math.max(1, x.einwohner), gewicht: x.einwohner / alle, ohneDach: Math.max(0, x.suchende - bald[i].wohnraum), neubau: neu.includes(i), kraefte: b.kraefte, stellen: b.stellen + bald[i].stellen, arbeiter: x.anteile.arbeiter };
  });
  const m = monat(p), zusage = s.politik.versprechen, brot = zusage ? brotsoll(p, s, zusage.was) : 0, fehlt = brot * R.wortPuffer - s.vorrat.nahrung;
  const heute = einmal(() => bilanz(p, SPIELER)), l = einmal(() => lagebild(p, SPIELER)), v = einmal(() => vorschau(p, SPIELER, true, heute(), l().b)), eigen = einmal(() => vorschau(p, SPIELER, false, heute(), l().b)), not = einmal(() => vorratslage(p, s, v())), netz = einmal(() => strom(p, SPIELER));
  const b: Blick = {
    p, s, orte, m, liste: [], ruinen: anzahl(p, SPIELER, 'ruine'), wahl: p.frei ? 99 : s.politik.wahl - m, wort: { nahrung: brot, knapp: !!zusage && fehlt > 0 && zusage.bis - m <= Math.max(R.wortEilt, fehlt / WELTMARKT.hoechstens.nahrung + 1) }, sicht, amt,
    get l() { return l(); }, get v() { return v(); }, get eigen() { return eigen(); }, get not() { return not(); }, get strom() { return netz(); },
  };
  for (const teil of amt ? RESSORT[amt] : [baue, raeume, handle, steuere, beschliesse, besuche]) teil(b);
  if (!b.liste.length) return [];
  hilfDemZiel(b);
  siehVoraus(b);
  begruende(b);
  entkraefte(b);
  halteWort(b);
  // Hunger und Kälte gehen allem vor.
  if (amt !== 'inneres' && b.not.zustand !== 'gut') for (const x of b.liste) if (x.dringend && x.problem === b.not.ware) x.wert *= R.notGewicht[b.not.zustand];
  return b.liste.filter(x => x.dringend || x.vorn || x.wert > R.mindestens).sort((x, y) => Number(y.dringend) - Number(x.dringend) || y.wert - x.wert).map(x => erstEinkaufen(b, x));
}

/** Welche Vorschläge ein ausgerufenes Ziel voranbringen */
const ZIELHILFE: Partial<Record<Zielart, (v: Vorschlag) => boolean>> = {
  raeumen: v => v.problem === 'truemmer', wohnungen: v => v.aktion.art === 'bauen' && v.aktion.typ === 'wohnhaus', guteHaeuser: v => v.problem === 'gueter',
  landgueter: v => v.problem === 'gueter' && v.aktion.art === 'bauen', landstrom: v => v.problem === 'strom', brotvorrat: v => v.problem === 'nahrung',
  kuehlschrank: v => v.problem === 'gueter' && v.aktion.art === 'bauen', fliesen: v => v.problem === 'gueter', werkbank: v => hilftGegen(v, 'arbeitslos'),
};
/** Hast du ein Ziel ausgerufen, sagt sie dazu, was ihm hilft. Wichtiger wird es dadurch nicht: Satt und warm geht vor. */
function hilfDemZiel({ s, liste }: Blick): void {
  const passt = s.ziel && ZIELHILFE[s.ziel.was];
  if (passt) for (const v of liste) if (passt(v)) v.grund += ' Das bringt dich deinem Ziel näher.';
}

/** Was bald alle wollen, baut sie, bevor es zählt. Danach steht es ohnehin bei den Gründen für schlechte Stimmung. */
function siehVoraus({ p, s, m, liste }: Blick): void {
  if (!s.amtszeit) return;
  for (const was of WUNSCHLISTE) {
    const { ab, thema, titel } = WUNSCH[was], rest = s.amtszeit.erste + ab - m;
    if (rest <= 0 || rest > R.wunsch.voraus || wunschstand(p, s, was).wert >= -R.wunsch.ab) continue;
    for (const v of liste) if (v.aktion.art === 'bauen' && hilftGegen(v, thema)) { v.wert *= R.wunsch.gewicht; v.grund += ` „${titel}“ zählt ${inMonaten(rest)}.`; }
  }
}

/** Welche Vorschläge helfen, ein Versprechen zu halten. „Keine neue Steuer“ hält, wer nichts tut. */
const WORTHILFE: Partial<Record<Versprechen, (v: Vorschlag) => boolean>> = {
  truemmer: v => v.problem === 'truemmer', wohnraum: v => hilftGegen(v, 'wohnungsnot'), neubau: v => hilftGegen(v, 'wohnungsnot'),
  brot: v => v.problem === 'nahrung', brotpreis: v => v.problem === 'nahrung', gueter: v => v.problem === 'gueter', arbeit: v => hilftGegen(v, 'arbeitslos'),
};
/** Ein offenes Versprechen kommt immer mit auf den Tisch. Rückt die Abrechnung näher, eilt es, denn ein gebrochenes Wort kostet mehr als fast alles andere. */
function halteWort({ p, s, m, liste, wort }: Blick): void {
  const w = s.politik.versprechen, passt = w && WORTHILFE[w.was];
  if (!w || !passt || istErfuellt(p, s, w.was) && !wort.knapp) return;
  // Wird genug neue Innenstadt rechtzeitig fertig, ist das Wort so gut wie gehalten.
  if (w.was === 'neubau' && wohnraum(p, SPIELER) + innenstadtraumBis(p, w.bis) - w.stand >= WAHLVERSPRECHEN.wohnraum) return;
  const [v] = liste.filter(passt).sort((x, y) => Number(y.dringend) - Number(x.dringend) || y.wert - x.wert), rest = w.bis - m;
  if (!v) return;
  v.vorn = v.wort = true;
  v.wert *= R.wortGewicht;
  if (rest <= R.wortEilt) v.dringend = true;
  v.grund = `„${VERSPRECHEN[w.was].titel}“ hast du versprochen, und ${rest > 0 ? inMonaten(rest) : 'diesen Monat'} wird abgerechnet. ${v.grund}`;
}

/* ---------- Was am meisten drückt ---------- */

/** Hilft dieser Vorschlag gegen diese Ursache? */
function hilftGegen({ aktion: a, problem }: Vorschlag, thema: Thema): boolean {
  const typ = a.art === 'bauen' ? a.typ : null, betrieb = typ && gebaeudeWerte(typ).betrieb ? betriebsart(typ) : null;
  switch (thema) {
    case 'hunger': return problem === 'nahrung';
    case 'kaelte': return problem === 'kohle';
    case 'wohnungsnot': case 'enge': case 'leute': return typ === 'wohnhaus';
    case 'arbeitslos': return !!betrieb;
    case 'truemmer': return problem === 'truemmer';
    case 'gueter': case 'wohnen': return problem === 'gueter';
    case 'hoefe': return betrieb === 'hof';
    case 'werke': return betrieb === 'industrie';
    case 'strom': return problem === 'strom';
    case 'lohnsteuer': case 'gewinnsteuer': case 'brotpreis': return a.art === 'steuer' && problem === 'steuer' && STEUERTHEMA[a.was] === thema;
    case 'ereignis': case 'gegenseite': return a.art === 'besuch';
    default: return false;
  }
}

/** Der stärkste Grund für schlechte Stimmung, gegen den sich etwas tun lässt, kommt immer mit auf den Tisch, mit derselben Zahl wie in der Warum-Karte. */
function begruende({ p, s, liste }: Blick): void {
  for (const u of landesgruende(p, s).gruende) {
    if (u.zahl > -R.grundAb) continue;
    const [v] = liste.filter(x => hilftGegen(x, u.thema)).sort((x, y) => y.wert - x.wert);
    if (!v) continue;
    v.vorn = true;
    v.wert *= 1 - u.zahl * R.grundGewicht;
    v.grund = `${zitat(u.text)} kostet dich ${punkteText(-u.zahl)} Zustimmung. ${v.grund}`;
    // Steht der Umsturz vor der Tür, eilt genau das, was am meisten drückt.
    const frist = umsturzIn(p, s);
    if (frist !== null) { v.dringend = true; v.grund = `Bleibt es so, wirst du ${inMonaten(frist)} gestürzt. ${v.grund}`; }
    return;
  }
}

/** Schafft dieser Vorschlag genau diesen Vorwurf aus der Welt? */
function entkraeftet({ s }: Blick, v: Vorschlag, { art, was }: Vorwurf): boolean {
  const { aktion: a } = v;
  switch (art) {
    case 'steuer': return v.problem === 'steuer' && a.art === 'steuer' && a.was === was;
    case 'zensur': return a.art === 'antrag' && a.gesetz === 'presse' && !a.stufe;
    case 'streik': return a.art === 'besuch' && !!s.bezirke[a.bezirk].streik;
    case 'zeuge': return a.art === 'besuch' && figurwerte(was as Figur).bezirk === s.bezirke[a.bezirk].name;
    default: return (istSorge(art) || art === 'hunger' || art === 'kaelte') && hilftGegen(v, art);
  }
}
/** Ist das genau das Gesetz, das die Gegenseite verspricht? */
const uebernimmt = (s: Staat, gesetz: Gesetz, stufe: number): boolean => { const v = gegenlauf(s)?.versprechen; return v?.gesetz === gesetz && v.stufe === stufe; };
const MEHRHEIT = 'Im Parlament reicht es für eine Mehrheit.';

/**
 * Was einen offenen Vorwurf erledigt oder der Gegenseite ihr Versprechen nimmt: Das Lohnendste davon kommt mit auf den Tisch.
 * Mehr als ein Rat handelt nie von der Gegenseite, und das Hinfahren geht vor.
 */
function entkraefte(b: Blick): void {
  const { s, m, liste } = b, g = gegenlauf(s);
  if (!g || liste.some(v => v.aktion.art === 'besuch' && (v.vorn || istStation(s, v.aktion.bezirk, m)))) return;
  const offen = g.vorwuerfe.filter(w => w.weg === undefined), { kurz, sein } = gegnerfigur(g.partei);
  const [x] = liste.map(v => ({ v, w: offen.find(w => entkraeftet(b, v, w)) })).filter(({ v: { aktion: a }, w }) => w || a.art === 'antrag' && uebernimmt(s, a.gesetz, a.stufe)).sort((x, y) => y.v.wert - x.v.wert);
  if (!x) return;
  const { v, w } = x, { versprechen } = g;
  v.vorn = true;
  if (w) v.wert *= R.gegnerGewicht;
  // Beim Zeugen steht schon in `besuche`, worum es geht.
  if (w && w.art !== 'zeuge') v.grund = `${fuelle(GEGNERRAHMEN.ratGrund, { stichwort: stichwort(w), kurz })} ${v.grund}`;
  else if (!w && versprechen) v.grund = v.grund.replace(MEHRHEIT, fuelle(GEGNERRAHMEN.ratUebernehmen, { gesetz: `„${gesetzwerte(versprechen.gesetz).stufen[versprechen.stufe].beschluss}“`, kurz, sein }));
}

/** Fehlt für etwas Dringendes eine Ware, die der Weltmarkt hat, steht zuerst der Einkauf an. Ein Rat, den niemand befolgen kann, hilft nicht. */
export function erstEinkaufen({ s }: Pick<Blick, 's'>, v: Vorschlag): Vorschlag {
  if (v.aktion.art !== 'bauen' || !v.dringend && !v.vorn) return v;
  const fehlt = eintraege(v.kosten).filter(([w, n]) => s.vorrat[w] < n), [erste] = fehlt.filter(([w]) => s.regeln[w]?.art !== 'kaufen');
  if (!erste || s.geld < R.arm) return v;
  const [w, n] = erste, { name } = WAREN[w], menge = Math.ceil(n - s.vorrat[w]);
  return { ...v, aktion: { art: 'handelsregel', ware: w, regel: { art: 'kaufen', schwelle: n, preis: R.notpreis } }, text: `${name} einkaufen`, grund: `${v.text} geht erst, wenn ${menge} ${name} mehr im Lager ${menge === 1 ? 'liegt' : 'liegen'}. ${v.grund}`, kosten: {}, geld: 0 };
}

/** Nutzen geteilt durch die Wurzel des Aufwands: Ist das Geld knapp, kommen kleine Schritte zuerst. Bei voller Kasse zählt, was am meisten bewegt. */
function nimm(b: Blick, problem: Problemfeld, aktion: Aktion, nutzen: number, text: string, grund: string, dringend: boolean, kosten: Mengen = {}, geld = 0): void {
  const aufwand = eintraege(kosten).reduce((n, [w, m]) => n + m * GRUNDPREIS[w], geld);
  if (nutzen > 0) b.liste.push({ aktion, wert: nutzen / Math.sqrt(aufwand * klemme(R.knappUnter / Math.max(1, b.s.geld), 0.15, 1) + R.muehe), text, grund, dringend, kosten, geld, problem });
}

/* ---------- Bauen ---------- */

/** Wie sehr eine Ware fehlt, in Punkten, und warum */
interface Bedarf { punkte: number; grund: string; eilt: boolean }

function bedarf(b: Blick, w: Ware): Bedarf {
  const { p, s, l, v, eigen, not } = b, da = s.vorrat[w], fehlt = -l.leistung(w), name = WAREN[w].name, eilt = not.zustand !== 'gut';
  const nichts: Bedarf = { punkte: 0, grund: '', eilt: false };
  // Der Einkauf hält nur die Stellung. Wie dringend ein Betrieb ist, zeigt sich erst ohne ihn.
  // Auch wenn die Rechnung im Schnitt aufgeht: Ein fast leeres Lager ist eine Sorge.
  const duenn = not.ware === 'nahrung' && v.reicht.nahrung > AMPEL.versorgung.achtung, brot = duenn ? Math.min(R.brotSorge, eigen.reicht.nahrung) : eigen.reicht.nahrung, hunger = brot <= R.brotNot ? 14 : brot <= R.brotSorge ? 10 : brot <= 2 * R.brotSorge ? 6 : 3;
  const brotsatz = duenn ? not.text : v.reicht.nahrung > brot ? `Ohne den Einkauf ${brot < 1 ? 'ginge die Nahrung noch in diesem Monat aus' : `reicht die Nahrung nur noch ${brot === 1 ? 'einen Monat' : `${brot} Monate`}`}.` : reichtText('Die Nahrung', brot);
  switch (w) {
    case 'nahrung': return fehlt > 0 || brot <= 2 * R.brotSorge ? { punkte: hunger, grund: brot < WEIT ? brotsatz : 'Es wird mehr gegessen als gebacken.', eilt: eilt && not.ware === 'nahrung' } : fehlt > -0.08 * l.b.ab.nahrung ? { punkte: 2.4, grund: 'Mit jedem neuen Haus essen mehr Menschen mit.', eilt: false } : nichts;
    case 'mehl': case 'getreide': case 'vieh': {
      if (fehlt <= 0) return nichts;
      const wer = w === 'mehl' ? 'Den Bäckereien fehlt Mehl.' : w === 'getreide' ? 'Den Mühlen fehlt Getreide.' : 'Dem Schlachthof fehlt Vieh.', knapp = brot <= 2 * R.brotSorge && w !== 'vieh';
      return { punkte: knapp ? hunger * 0.95 : 3.4, grund: knapp ? `${wer} ${brotsatz}` : wer, eilt: knapp && eilt && not.ware === 'nahrung' };
    }
    case 'kohle': {
      const drueckt = eilt && not.ware === 'kohle';
      if (drueckt) return { punkte: not.zustand === 'schlecht' ? 13 : 10, grund: not.text, eilt: true };
      if (eigen.winter > 0) {
        const viel = Math.ceil(eigen.winter), satz = `Für den ${b.m % 12 < 2 ? 'Rest des Winters' : 'nächsten Winter'} ${viel === 1 ? 'fehlt noch 1' : `fehlen noch rund ${viel}`} Kohle.`;
        return { punkte: winterNah(p) ? 9 : 4, grund: v.winter > 0 ? `${satz} ${winterNah(p) ? 'Eine Zeche fördert das ganze Jahr.' : 'Bis dahin ist noch Zeit.'}` : `${satz} Noch gleicht das der Einkauf aus.`, eilt: false };
      }
      return l.fluss('kohle') < 0 && da < 20 ? { punkte: 6, grund: 'Öfen, Stahl und Strom brauchen mehr Kohle, als gefördert wird.', eilt: false } : nichts;
    }
    case 'holz': case 'stein': {
      const brauche = R.baubedarf[w]!, knapp = -fehlt < brauche, mal = w === 'stein' && b.ruinen > 4 ? 0.5 : 1;
      if (!knapp || da > R.bauKnapp * 2) return nichts;
      return { punkte: (da < R.bauEilt ? 10 : da < R.bauKnapp ? 5.5 : 2.2) * mal, grund: da < R.bauKnapp ? `Im Lager liegt kaum noch ${name}. Ohne ${name} steht jede Baustelle.` : `Die Baustellen brauchen mehr ${name}, als nachkommt.`, eilt: da < R.bauEilt && mal === 1 };
    }
    case 'stahl': case 'erz': return fehlt > 0 && da < Math.max(8, fehlt * 6) ? { punkte: 5, grund: w === 'stahl' ? 'Den Fabriken geht der Stahl aus.' : 'Dem Stahlwerk geht das Erz aus.', eilt: false } : nichts;
    case 'gueter': return fehlt > 0 ? { punkte: (1.05 - s.politik.gueter) * R.gueter, grund: laden(s), eilt: false } : nichts;
    case 'oel': return nichts;
  }
}
/** So voll müssen die Läden für die beste Wohnstufe sein. */
const LADENZIEL = Math.max(...WOHNEN.stufen.map(x => x.gueterAb));
/** Warum Güter zählen: Ohne sie wird aus keiner Notwohnung ein Siedlungshaus. */
const laden = (s: Staat): string => {
  const da = `Die Läden bekommen nur ${Math.floor(s.politik.gueter * 100)} % der Güter, die das Volk kaufen will.`, naechste = WOHNEN.stufen.findIndex(x => x.gueterAb > s.politik.gueter);
  if (naechste < 1) return da;
  const ab = `Ab ${Math.round(WOHNEN.stufen[naechste].gueterAb * 100)} %`;
  return `${da} ${naechste === 1 ? `${ab} werden aus Notwohnungen Siedlungshäuser.` : `${ab} werden aus Siedlungshäusern gute Wohnhäuser.`}`;
};

/** Wer in eine Innenstadt zieht, die noch entsteht, zählt hier nicht mehr. Dann muss es dabeistehen, denn der Bezirk zeigt ihn weiter als suchend. */
const wohnungssatz = (o: Ort): string => {
  const n = Math.floor(o.ohneDach);
  if (!o.neubau) return `${gross(o.im)} ${n === 1 ? 'sucht ein Mensch' : `suchen ${n} Menschen`} eine Wohnung.`;
  return n ? `${gross(o.im)} ${n === 1 ? 'bleibt ein Mensch' : `bleiben ${n} Menschen`} ohne Wohnung, auch wenn die neue Innenstadt fertig ist.` : `${gross(o.im)} reicht die neue Innenstadt für alle, die suchen. Mehr Wohnraum schadet nicht.`;
};

function baue(b: Blick): void {
  const { p, s, l, amt, strom: jetzt } = b, wirftVor = gegenlauf(s)?.vorwuerfe.some(v => v.art === 'hoefe' && v.weg === undefined), tempo = tempoVon(p, SPIELER), netz = stromzustand(jetzt), brot = b.eigen.reicht.nahrung, erst = erstLaeden(p, s), auftrag = !!amt && ministerVon(s, amt)?.aufgabe?.was === 'wohnungen';
  for (const typ of TYPEN) {
    // Erst die Läden, dann die Häuser: Dir rät sie dann gar nicht dazu. Ein Minister baut noch ein paar, und mit der Aufgabe so viele wie sonst.
    if (typ === 'wohnhaus' && erst && !amt) continue;
    // Strom ist genug da. Dann braucht auch niemand den Platz dafür zu suchen.
    if (STROM.erzeugung[typ] && l.stromluecke < -3) continue;
    const w = gebaeudeWerte(typ), { kosten, geld } = baukosten(p, s, typ), feld = besterPlatz(p, SPIELER, typ, wirftVor && betriebsart(typ) === 'hof' ? hofbezirk(p, s) : -1);
    if (feld < 0) continue;
    const nr = bezirkVon(p, feld), o = b.orte[nr], aktion: Aktion = { art: 'bauen', typ, feld }, text = `${w.name} ${o.im} bauen`;
    if (typ === 'wohnhaus') {
      const vorher = o.ohneDach / (o.leute + o.ohneDach) * 100, ein = Math.min(WOHNEN.stufen[0].wohnraum, o.ohneDach), nachher = (o.ohneDach - ein) / (o.leute + o.ohneDach) * 100, U = URSACHEN;
      // Ist die Not schon riesig, ändert ein einzelnes Haus die Stimmung kaum. Gebaut werden muss trotzdem.
      const sofort = Math.min(U.wohnungsnotHoechstens, vorher * U.wohnungsnot) - Math.min(U.wohnungsnotHoechstens, nachher * U.wohnungsnot), punkte = Math.max(sofort, (vorher - nachher) * U.wohnungsnot * R.trotzdem) * o.arbeiter + 1.5;
      // Neue Mieter wollen essen. Wo das Brot schon knapp ist, warten neue Häuser.
      const satt = brot <= R.brotNot ? 0.2 : brot <= R.brotSorge ? 0.5 : 1;
      nimm(b, 'wohnen', aktion, punkte * o.gewicht * R.punkt * satt * (erst && !auftrag ? R.erstLaeden : 1) * (o.ohneDach > 5 ? 1 : 0.3), text, wohnungssatz(o), false, kosten, geld);
      continue;
    }
    // Ein Betrieb ohne Arbeiter zieht nur Leute von den anderen ab.
    const frei = o.kraefte - o.stellen, personal = frei >= w.arbeiter ? 1 : 0.3;
    const quote = o.kraefte ? Math.max(0, 1 - o.stellen / o.kraefte) : 0, arbeit = Math.min(w.arbeiter, Math.max(0, quote - URSACHEN.arbeitslosAb) * o.kraefte) / Math.max(1, o.kraefte) * 100 * URSACHEN.arbeitslos * o.arbeiter * o.gewicht * R.punkt;
    if (STROM.erzeugung[typ]) {
      const luecke = l.stromluecke, deckung = jetzt.deckung;
      const brennt = typ === 'kraftwerk' ? l.fluss('kohle') > 2 ? 1 : 0.4 : 0.9;
      nimm(b, 'strom', aktion, (netz === 'schlecht' && luecke > 0 ? 16 : luecke > 0 ? 9 : 3) * brennt, text, deckung < 0.995 ? `Der Strom reicht nur für ${Math.floor(deckung * 100)} % des Bedarfs. Gruben und Werke laufen langsamer.` : 'Der Strom reicht gerade noch. Das nächste Werk braucht mehr.', netz === 'schlecht' && luecke > 0, kosten, geld);
      continue;
    }
    const { dauer, eingang = {}, ausgang } = w.betrieb!, ware = Object.keys(ausgang)[0] as Ware, x = bedarf(b, ware), menge = ausgang[ware]! * sekundenProMonat(p) / dauer * Math.max(0.3, tempo(typ));
    const fehlt = Math.max(0, -l.leistung(ware)), deckt = ware === 'holz' || ware === 'stein' || (ware === 'kohle' && l.winter > 0) ? 1 : klemme(fehlt / menge, 0.4, 1);
    // Was übrig ist, kauft der Weltmarkt. Davon gehen die Rohstoffe ab, die eingekauft werden müssten.
    const uebrig = Math.max(0, Math.min(menge, l.leistung(ware) + menge, WELTMARKT.hoechstens[ware] - Math.max(0, l.leistung(ware)))), einkauf = eintraege(eingang).reduce((n, [r, je]) => n + je * (l.fluss(r) > 0 ? GRUNDPREIS[r] * WELTMARKT.verkauf : einkaufspreis(p, r)), 0) * sekundenProMonat(p) / dauer;
    const erloes = (uebrig * p.markt[ware].preis * WELTMARKT.verkauf - einkauf * uebrig / menge) / 9;
    const dunkel = STROM.verbrauch[typ] && l.stromluecke + STROM.verbrauch[typ]! > 0 && jetzt.deckung < 0.9 ? 0.4 : 1;
    // Fehlt der Rohstoff ganz, hilft erst der Betrieb davor.
    const leer = eintraege(eingang).some(([r]) => l.fluss(r) < 0 && s.vorrat[r] < 6) ? 0.45 : 1;
    const stall = typ === 'schlachthof' && s.vorrat.vieh > 14 && l.fluss('vieh') > 0 && !l.imBau(typ);
    const nutzen = (x.punkte * deckt * leer + (stall ? 4 : 0) + arbeit + Math.max(0, erloes)) * personal * dunkel;
    const ohne = Math.max(0, frei), warum = stall ? 'stall' : x.punkte > 1 ? 'fehlt' : quote > URSACHEN.arbeitslosAb ? 'arbeit' : 'verkauf';
    const grund = { stall: 'Das Vieh bleibt im Stall, weil niemand es schlachtet. Das ärgert die Bauern.', fehlt: x.grund, arbeit: `${gross(o.im)} ${ohne === 1 ? 'ist ein Mensch' : `sind ${ohne} Menschen`} ohne Arbeit.`, verkauf: `${WAREN[ware].name} ${ware === 'gueter' ? 'lassen' : 'lässt'} sich gut verkaufen.` }[warum];
    nimm(b, warum === 'fehlt' ? KETTENGLIED[ware] ?? ware : warum, aktion, nutzen, text, grund, x.eilt && personal === 1, kosten, geld);
  }
}

/** Trümmer dort, wo sie am meisten stören. Bevorzugt wird, was dicht beisammen liegt und von Häusern umgeben ist. */
function raeume(b: Blick): void {
  const { p, s } = b, { geld, bringt } = gebaeudeWerte('ruine').raeumen!, U = URSACHEN;
  if (!b.ruinen) return;
  const je = b.orte.map(() => [] as number[]);
  // Mitten im Schutt führt noch kein Weg hinein. Solche Felder kommen erst später dran.
  const ruinen = gebaeudeVon(p, SPIELER).filter(g => g.typ === 'ruine'), frei = mitAnschluss(p, SPIELER, ruinen.map(g => g.feld));
  ruinen.forEach((g, i) => { if (frei[i]) je[bezirkVon(p, g.feld)].push(g.nr); });
  let wo = -1, best = 0;
  je.forEach((r, i) => {
    const o = b.orte[i], wert = r.length ? (Math.min(U.truemmerHoechstens, r.length * U.truemmer) - Math.min(U.truemmerHoechstens, (r.length - 1) * U.truemmer) + 1) * o.gewicht + r.length * 0.004 : 0;
    if (wert > best) { best = wert; wo = i; }
  });
  if (wo < 0) return;
  const nah = (nr: number) => { let n = 0; umkreis(p.gebaeude[nr].feld, 1.5, f => { if (p.bebaut[f] && p.bebaut[f] !== nr) n++; }); return n; };
  const nr = je[wo].sort((x, y) => nah(y) - nah(x) || x - y)[0], o = b.orte[wo], stein = bringt.stein ?? 0, knapp = s.vorrat.stein < R.bauKnapp, nutzen = best * R.punkt + (s.vorrat.stein < R.bauEilt ? 4 : knapp ? 2.2 : 0.6);
  const warum = knapp ? `Dein Stein wird knapp, und jedes Trümmerfeld bringt ${stein}.` : 'Aufräumen macht Mut und schafft Bauland.', stadt = stadtruinen(p, SPIELER, nr);
  // Liegt genug in der Kasse, kommt gleich die ganze Stadt dran.
  if (stadt && stadt.ruinen > 1 && stadt.bezahlbar === stadt.ruinen && s.geld - stadt.geld >= R.baugeld) nimm(b, 'truemmer', { art: 'raeumeStadt', gebaeude: nr }, nutzen * Math.sqrt(stadt.ruinen), `Trümmer in ${stadt.stadt} räumen`, `Dort liegen noch ${stadt.ruinen} Trümmerfelder. ${warum}`, false, {}, stadt.geld);
  else nimm(b, 'truemmer', { art: 'abreissen', gebaeude: nr }, nutzen, `Trümmer ${o.im} räumen`, `${gross(o.im)} ${je[wo].length === 1 ? 'liegt noch ein Trümmerfeld' : `liegen noch ${je[wo].length} Trümmerfelder`}. ${warum}`, false, {}, geld);
}

/* ---------- Handel ---------- */

function handle(b: Blick): void {
  const { p, s, l, m, v, eigen, not, wort } = b, rate = handelsrat(p, SPIELER), reicht = v.reicht.nahrung;
  for (const w of WARENLISTE) {
    // Öl braucht hier kein Betrieb. Jedes Fass geht in die Ausfuhr, aber nur, wenn du es verkaufst.
    const nurAusfuhr = w === 'oel', r: Handelsregel = nurAusfuhr ? { art: 'verkaufen', schwelle: 0, preis: R.oelpreis } : rate[w], alt = s.regeln[w], name = WAREN[w].name, rein = s.vormonat.einfuhr[w], eilt = not.zustand !== 'gut' && not.ware === w;
    // Ein Wort über Brot hält nur, wer genug im Lager hat. Kurz vor der Abrechnung hilft dafür nur noch der Weltmarkt.
    if (w === 'nahrung' && wort.knapp && !eilt && s.geld > 15 && !(alt?.art === 'kaufen' && alt.schwelle >= Math.min(wort.nahrung, MARKT.schwelleHoechstens))) {
      nimm(b, 'nahrung', { art: 'handelsregel', ware: w, regel: { art: 'kaufen', schwelle: Math.min(Math.ceil(wort.nahrung * R.wortPuffer), MARKT.schwelleHoechstens), preis: R.notpreis } }, 24, `${alt?.art === 'kaufen' ? 'Mehr ' : ''}Nahrung einkaufen`, `Im Lager liegen ${Math.floor(s.vorrat.nahrung)} Nahrung, nötig sind ${Math.ceil(wort.nahrung)}.`, false, {}, 12);
      continue;
    }
    // Nach dem ersten Wahlsieg wollen die Leute volle Läden. Dann hilft der Weltmarkt, solange das Geld reicht, auch mit dem Stahl, auf den die Fabriken warten.
    if (s.amtszeit && !b.sicht.sparsam && !eilt && s.politik.gueter < R.laeden.ziel && (w === 'gueter' ? l.leistung(w) < 0 : w === 'stahl' && l.b.ab.stahl > 0 && (alt?.art === 'kaufen' || s.vorrat.stahl < R.laeden.stahl))) {
      const schwelle = Math.ceil(w === 'gueter' ? l.b.ab.gueter : R.laeden.stahl);
      if (alt?.art === 'kaufen' && alt.preis >= R.notpreis && alt.schwelle >= schwelle * R.laeden.stark) { if (s.geld >= R.arm) continue; }
      else if (s.geld > R.laeden.ab) { nimm(b, 'gueter', { art: 'handelsregel', ware: w, regel: { art: 'kaufen', schwelle: Math.max(schwelle, alt?.art === 'kaufen' ? alt.schwelle : 0), preis: R.notpreis } }, R.laeden.wert, `${alt?.art === 'kaufen' ? 'Mehr ' : ''}${name} einkaufen`, w === 'gueter' ? laden(s) : 'Die Fabriken warten auf Stahl. Aus einem Stahl werden drei Güter.', false, {}, 12); continue; }
    }
    // Heute kaufen und morgen davon abraten: Das macht sie nicht. Eine neue Regel darf erst einmal wirken, außer es brennt.
    if (!eilt && (s.regelSeit[w] ?? -99) + R.regelruhe > m) continue;
    // Kraftwerke brauchen Stahl. Den verbauen sonst die Fabriken, bevor er für eine Baustelle reicht.
    const fuerStrom = w === 'stahl' && l.stromluecke > 0 && s.vorrat.stahl < gebaeudeWerte('kraftwerk').kosten.stahl!;
    // Ohne Güter wird kein Haus besser. Wer es sich leisten kann, kauft sie, bis die eigenen Fabriken genug liefern.
    const fuerLaeden = w === 'gueter' && m >= R.gueterAb && s.politik.gueter < LADENZIEL && l.leistung(w) < 0 && s.geld > R.reich * 0.6;
    if (alt?.art !== 'kaufen' && (r.art === 'kaufen' || fuerStrom || fuerLaeden || eilt)) {
      const noetig = eilt || fuerStrom || fuerLaeden || (w === 'holz' || w === 'stein') && s.vorrat[w] < 4 && l.fluss(w) < 2;
      if (!noetig || s.geld <= 15) continue;
      const grund = w === 'nahrung' ? `${eilt ? not.text : reichtText('Die Nahrung', reicht)} Bis neue Betriebe laufen, hilft der Weltmarkt aus.` : w === 'kohle' ? `${not.text} Kauf dazu, was fehlt.` : fuerStrom ? 'Der Strom reicht nicht, und für ein Kraftwerk fehlt der Stahl. Die Fabriken verbrauchen ihn schneller, als er kommt.' : fuerLaeden ? laden(s) : `Ohne ${name} kannst du nicht einmal einen Holzfäller bauen.`;
      const regel: Handelsregel = r.art === 'kaufen' ? r : { art: 'kaufen', schwelle: Math.ceil(w === 'stahl' ? 6 : Math.max(l.b.ab[w] * 2, w === 'kohle' ? s.vorrat.kohle + v.winter : 0)), preis: R.notpreis };
      nimm(b, w === 'stahl' ? 'strom' : KETTENGLIED[w] ?? w, { art: 'handelsregel', ware: w, regel }, fuerStrom ? 12 : 7, `${name} einkaufen`, grund, eilt, {}, 12);
    } else if (alt?.art === 'kaufen' && rein > 0.5 && !fuerStrom && !fuerLaeden && !eilt && !(w === 'nahrung' && wort.nahrung) && (w === 'nahrung' ? eigen.reicht.nahrung > 2 * R.brotSorge : w === 'kohle' ? eigen.winter < -10 : r.art === 'verkaufen' || s.geld < R.arm)) {
      const kostet = rein * einkaufspreis(p, w);
      nimm(b, `handel ${w}`, { art: 'handelsregel', ware: w, regel: null }, kostet / 4 + 1, `Einkauf von ${s.amtszeit && w === 'gueter' ? 'Gütern' : name} beenden`, `Der Einkauf kostet ${Math.round(kostet)} Geld im Monat, und ${s.geld < R.arm ? 'die Kasse ist leer' : 'du hast jetzt selbst genug'}.`, false);
    } else if (r.art === 'verkaufen' && !(w === 'nahrung' && wort.nahrung) && alt?.art !== 'verkaufen' && alt?.art !== 'kaufen' && !(w === 'kohle' && winterNah(p) && eigen.winter > -10) && (nurAusfuhr ? s.vorrat[w] > 2 : s.vorrat[w] > r.schwelle + 12 && l.leistung(w) > 1)) {
      // Liegt Ernte herum, ärgert das auch die Bauern.
      const aerger = w === 'getreide' || w === 'vieh' ? 3 : 0;
      nimm(b, `handel ${w}`, { art: 'handelsregel', ware: w, regel: r }, Math.min(WELTMARKT.hoechstens[w], s.vorrat[w] - r.schwelle) * verkaufspreis(p, w) / 4 + 0.4 + aerger, `${name} verkaufen`, nurAusfuhr ? `${Math.floor(s.vorrat[w])} Öl liegen im Lager, und im Land braucht es niemand. Der Weltmarkt nimmt bis zu ${WELTMARKT.hoechstens[w]} im Monat und zahlt dafür rund ${Math.round(WELTMARKT.hoechstens[w] * verkaufspreis(p, w))} Geld.` : `${Math.floor(s.vorrat[w])} liegen im Lager, und es werden mehr. Verkauft wird nur, was über ${r.schwelle} liegt.`, false);
    }
  }
}

/* ---------- Politik ---------- */

/** Punkte Zustimmung im Land aus der Wirkung auf die drei Gruppen */
const punkte = (s: Staat, wert: Partial<Record<(typeof GRUPPENLISTE)[number], number>>): number => GRUPPENLISTE.reduce((n, g) => n + (wert[g] ?? 0) * landesanteil(s, g), 0);

/** Was auf der hohen Kante liegt, auf die Monate bis zur Wahl verteilt. Geld in der Kasse wählt niemand. */
const polster = ({ s, wahl }: Pick<Blick, 's' | 'wahl'>): number => Math.max(0, s.geld - R.reich) / Math.min(R.polster, Math.max(R.steuerruhe, wahl));

/** Was im Monat übrig bleibt, wenn alle beschlossenen Gesetze voll bezahlt werden. Sie laufen erst über Monate an. */
export function dauersaldo({ p, s }: Pick<Blick, 'p' | 's'>): number {
  const voll = GESETZLISTE.reduce((n, g) => n + (gesetzwerte(g).stufen[s.politik.gesetze[g]].kosten ?? 0), 0) * s.einwohner * gesetzfaktor(p);
  return saldo(s.vormonat) - Math.max(0, voll - s.vormonat.ausgaben.gesetze);
}

function steuere(b: Blick): void {
  const { p, s, m } = b;
  if (m < 2) return;
  const uebrig = dauersaldo(b), knapp = s.politik.bezahlt < HAUSHALT.gesetzeKnapp, voll = s.geld > R.reich && !knapp, leer = knapp || s.geld + uebrig * b.sicht.voraus < R.arm && uebrig < 0;
  if (!voll && !leer) return;
  // Zum Wortbruch rät sie nie.
  const wort = s.politik.versprechen?.was;
  if (leer && wort === 'keineSteuer') return;
  // Kurz vor der Wahl verzeiht niemand eine höhere Steuer, und mehr als eine im Monat ist auch sonst zu viel.
  if (leer && (b.wahl <= R.steuerruhe && !knapp || STEUERLISTE.some(x => s.steuerAb[x] === m + STEUERREGEL.ruhe))) return;
  const vorwurf = gegenlauf(s)?.vorwuerfe.find(v => v.art === 'steuer' && v.weg === undefined);
  let best: { wert: number; was: (typeof STEUERLISTE)[number]; satz: number; geld: number; um: number } | null = null;
  // Erst zurück zum Üblichen, dann darüber hinaus. Sonst senkt sie die eine Steuer und hebt dafür die andere.
  const schief = STEUERLISTE.filter(x => voll ? s.steuern[x] > steuerwerte(x).ueblich : s.steuern[x] < steuerwerte(x).ueblich);
  for (const was of schief.length ? schief : STEUERLISTE) {
    const satz = s.steuern[was] + (voll ? -1 : 1) * STEUERREGEL.schritt;
    if (steuerProblem(p, s, was, satz) || leer && wort === 'brotpreis' && was === 'verbrauch') continue;
    const f = steuerfolgen(p, SPIELER, was, satz), geld = Math.abs(f.einnahme - f.jetzt), um = punkte(s, Object.fromEntries(f.gruppen.map(g => [g.gruppe, g.dauerhaft])));
    // Senken nur, was die Kasse trägt. Erhöhen dort, wo es je Geldstück am wenigsten weh tut.
    if (voll && uebrig + polster(b) - geld < b.sicht.baugeld || !voll && s.steuern[was] > steuerwerte(was).ueblich + 5) continue;
    // Hält dir jemand genau diese Steuer vor, kommt sie zuerst dran.
    const wert = voll ? um * R.punkt / Math.sqrt(geld * 4 + 4) * (vorwurf?.was === was ? R.gegnerGewicht : 1) : geld / (4 - um * R.punkt);
    if (wert > 0 && (!best || wert > best.wert)) best = { wert, was, satz, geld, um };
  }
  if (!best) return;
  const { name } = steuerwerte(best.was), aktion: Aktion = { art: 'steuer', was: best.was, satz: best.satz };
  if (voll) b.liste.push({ aktion, wert: best.wert, problem: 'steuer', text: `${name} auf ${best.satz} % senken`, grund: `In der Kasse liegen ${Math.floor(s.geld)} Geld, und jeden Monat kommt mehr dazu. Eine niedrigere Steuer kostet ${Math.round(best.geld)} im Monat und freut die Leute.`, dringend: false, kosten: {}, geld: 0 });
  else b.liste.push({ aktion, wert: Math.min(3, best.wert), problem: 'kasse', text: `${name} auf ${best.satz} % heben`, grund: `${knapp ? `Nur ${Math.round(s.politik.bezahlt * 100)} von 100 Geld für die Gesetze sind da.` : s.geld < R.arm ? 'Die Kasse ist leer, und im Monat bleibt nichts übrig.' : s.amtszeit && saldo(s.vormonat) >= 0 ? `Noch bleibt im Monat etwas übrig. Die neuen Gesetze kosten aber bald mehr, dann fehlen rund ${Math.max(1, Math.round(-uebrig))} Geld.` : 'Im Monat geht mehr hinaus, als hereinkommt. So ist die Kasse bald leer.'} Das bringt rund ${Math.round(best.geld)} Geld im Monat und kostet dich auf Dauer ${punkteText(-best.um)} Zustimmung.`, dringend: knapp || uebrig < -8, kosten: {}, geld: 0 });
}

/** Was ein schnelleres oder langsameres Land wert ist, in Punkten Zustimmung */
const tempowert = ({ tempo: t }: Stufe): number => (t?.alle ?? 0) * 30 + (t?.industrie ?? 0) * 14 + (t?.hoefe ?? 0) * 8;

export interface Antragsrat { wert: number; gesetz: Gesetz; stufe: number; kosten: number }
/** Das Gesetz, das am meisten nützt, eine Mehrheit hat und bezahlbar ist, oder null. Reine Abfrage */
export function besterAntrag(p: Partie, s: Staat, baugeld: number, wahl = p.frei ? 99 : s.politik.wahl - monat(p)): Antragsrat | null {
  const m = monat(p), q = s.politik;
  if (q.antrag || m < 2 || s.geld < R.arm || wahl <= PARLAMENT.beratung) return null;
  // Ein Gesetz wirkt erst Monate nach der Abstimmung. Kurz vor der Wahl kostet es nur noch, außer es nimmt der Gegenseite die letzten Reden.
  const zuSpaet = wahl < R.steuerruhe, reden = GEGNER.reden.filter(r => r <= wahl - PARLAMENT.beratung).length;
  const uebrig = dauersaldo({ p, s }) + polster({ s, wahl }), mal = gesetzfaktor(p) * s.einwohner;
  let best: Antragsrat | null = null;
  for (const gesetz of GESETZLISTE) {
    const { stufen } = gesetzwerte(gesetz), jetzt = stufen[q.gesetze[gesetz]];
    if ((q.gesperrt[gesetz] ?? 0) > m) continue;
    stufen.forEach((st, stufe) => {
      const ihres = uebernimmt(s, gesetz, stufe);
      if (stufe === q.gesetze[gesetz] || zuSpaet && !ihres) return;
      // Nach dem ersten Wahlsieg wünschen sich die Leute den freien Samstag. Wieder länger arbeiten zu lassen, rät dann niemand.
      if (s.amtszeit && gesetz === 'arbeitszeit' && stufe < q.gesetze[gesetz]) return;
      const kosten = ((st.kosten ?? 0) - (jetzt.kosten ?? 0)) * mal, um = punkte(s, st.stimmung) - punkte(s, jetzt.stimmung), tempo = tempowert(st) - tempowert(jetzt);
      const nutzen = (um + tempo + ((st.wohnhaus ?? 0) - (jetzt.wohnhaus ?? 0)) * 3 + (ihres ? reden * R.uebernahme : 0)) * R.punkt;
      if (nutzen <= 0 || kosten > 0 && uebrig - kosten < baugeld || !hatMehrheit(p, s, gesetz, stufe)) return;
      const wert = nutzen / Math.sqrt(Math.max(0, kosten) * 5 + 40);
      if (!best || wert > best.wert) best = { wert, gesetz, stufe, kosten };
    });
  }
  return best;
}
const hatMehrheit = (p: Partie, s: Staat, gesetz: Gesetz, stufe: number): boolean => haltungen(p, s, gesetz, stufe).reduce((n, h) => n + h.ja, 0) >= noetig(gesetz);
/** Genau dieses Gesetz, wenn es sich einbringen lässt und durchkäme */
export function pruefeAntrag(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): Antragsrat | null {
  const { stufen } = gesetzwerte(gesetz), kosten = ((stufen[stufe].kosten ?? 0) - (stufen[s.politik.gesetze[gesetz]].kosten ?? 0)) * gesetzfaktor(p) * s.einwohner;
  return antragProblem(p, s, gesetz, stufe) || !hatMehrheit(p, s, gesetz, stufe) ? null : { wert: 0, gesetz, stufe, kosten };
}
/** Ein Antrag als Vorschlag, mit dem Grund daneben */
export function antragsvorschlag(s: Staat, { gesetz, stufe, wert, kosten }: Antragsrat): Vorschlag {
  const { name, stufen } = gesetzwerte(gesetz), st = stufen[stufe], froh = GRUPPENLISTE.filter(g => (st.stimmung[g] ?? 0) > (stufen[s.politik.gesetze[gesetz]].stimmung[g] ?? 0)).map(g => ({ arbeiter: 'die Arbeiter', bauern: 'die Bauern', unternehmer: 'die Unternehmer' })[g]);
  return {
    aktion: { art: 'antrag', gesetz, stufe }, wert, problem: 'gesetz', text: `Gesetz einbringen: ${name}, ${st.name}`,
    grund: `${MEHRHEIT} Das freut vor allem ${froh.length > 1 ? `${froh.slice(0, -1).join(', ')} und ${froh.at(-1)}` : froh[0] ?? 'das ganze Land'}${kosten > 1 ? ` und kostet ${Math.round(kosten)} Geld im Monat` : ''}.`,
    dringend: false, kosten: {}, geld: 0,
  };
}
function beschliesse({ p, s, sicht, wahl, liste }: Blick): void {
  const x = besterAntrag(p, s, sicht.baugeld, wahl);
  if (x) liste.push(antragsvorschlag(s, x));
}

function besuche(b: Blick): void {
  const { p, s, orte, wahl: rest } = b, zeuge = gegenlauf(s)?.vorwuerfe.find(v => v.art === 'zeuge' && v.weg === undefined), aussage = zeuge ? figurwerte(zeuge.was as Figur) : null;
  if (rest > (aussage ? WAHL.wahlkampf : R.besuchAb) || rest < 1) return;
  const wo = orte.map((o, i) => { const station = istStation(s, i, b.m), hier = o.name === aussage?.bezirk; return { i, o, station, hier, zaehlt: o.gewicht * (station || hier ? R.stationGewicht : 1) }; }).filter(({ i, hier }) => (hier || rest <= R.besuchAb) && !besuchProblem(p, { ...s, geld: Math.max(s.geld, BESUCH.kosten) }, i)).sort((x, y) => y.zaehlt - x.zaehlt)[0];
  if (!wo) return;
  let grund = `${rest === 1 ? 'Nächsten Monat' : `In ${rest} Monaten`} wird gewählt. ${gross(wo.o.im)} leben ${Math.round(wo.o.gewicht * 100)} von 100 Wählern, und ein Besuch hebt dort die Stimmung.`;
  if (wo.station) {
    const { partei, reise } = gegenlauf(s)!, { kurz, er } = gegnerfigur(partei);
    grund = fuelle(reise.some(x => x.bezirk === wo.i && x.monat === b.m) ? GEGNERRAHMEN.ratBesuchDanach : GEGNERRAHMEN.ratBesuch, { kurz, er, im: wo.o.im });
  } else if (wo.hier) grund = fuelle(GEGNERRAHMEN.ratZeuge, { zeuge: aussage!.name, im: wo.o.im });
  nimm(b, 'besuch', { art: 'besuch', bezirk: wo.i }, BESUCH.wirkung * wo.zaehlt * R.punkt * 1.6, `${gross(wo.o.im)} auftreten`, grund, rest <= 2, {}, BESUCH.kosten);
}
