import { WERKREGEL } from '../werte/amtszeit';
import { ereigniswerte } from '../werte/ereignisse';
import { MENSCHEN } from '../werte/feldzug';
import { figurwerte, type Figur } from '../werte/figuren';
import { GEGNER as R, OHNE_FLUNKERN, SORGEN, type Sorge } from '../werte/gegner';
import { ABENDTEXTE, DUELLRAHMEN, DUELLTEXTE, gegnerfigur, GEGNERRAHMEN, gegnerworte, VORWURFTEXTE, WAHLBLATT, ZUKUNFTTEXTE, type Duellfrage, type Duelltext, type Vorwurfsart } from '../werte/gegnertexte';
import { gesetzwerte, GRUPPEN, GRUPPENLISTE, PARTEILISTE, STIMMUNG, type Gruppe, type Oppositionspartei } from '../werte/politik';
import { BLAETTER, BLATTLISTE } from '../werte/presse';
import { schnapswerte, type Schnapsidee } from '../werte/schnapsideen';
import { SPIELER } from '../werte/staaten';
import { STEUERLISTE, steuerwerte, type Steuer } from '../werte/steuern';
import { fuelle, imBezirk, THEMEN, type Thema } from '../werte/themen';
import { laufendesWerk } from './amtszeit';
import { bezirkslage, bezirkVon } from './bezirke';
import { je, klemme } from './felder';
import { bestand } from './chronik';
import { betriebsart, datum, gebaeudeVon, monat } from './kennzahlen';
import { melde } from './meldungen';
import { wunsch } from './politik';
import { drucke, druckeGegner } from './presse';
import { darfScherzen } from './scherz';
import { bedarfHoefe, blicke, fasseZusammen, kommtAn, landesanteil, setzeNachhall, stoss, ursachen, type Ursachen } from './stimmung';
import type { Chronikeintrag, Duell, Ergebnis, Gegenlauf, Partie, Staat, Vorwurf } from './typen';
import { heizen, vorschau } from './versorgung';

/*
 * Vor jeder Wahl in `land` tritt jemand gegen dich an und wirft dir vor, was in deiner Amtszeit schiefging. Gewürfelt wird nicht.
 * Werte stehen in werte/gegner.ts, Texte in werte/gegnertexte.ts. Was du behebst, kostet nichts mehr.
 */

/* ---------- Vorwürfe ---------- */

export const istSorge = (art: Vorwurfsart): art is Sorge => (SORGEN as readonly string[]).includes(art);

/** Wie groß ein Missstand heute in jedem Bezirk ist */
export function missstaende(p: Partie, s: Staat, art: Sorge): number[] {
  switch (art) {
    case 'wohnungsnot': return s.bezirke.map(b => b.suchende);
    case 'arbeitslos': return bezirkslage(p, s.nr).map(l => Math.max(0, l.kraefte - l.stellen));
    case 'truemmer': { const n = s.bezirke.map(() => 0); for (const g of gebaeudeVon(p, s.nr)) if (g.typ === 'ruine' && !g.bau) n[p.bezirk[g.feld]]++; return n; }
    case 'hoefe': return blicke(p, s).map((o, i) => Math.max(0, Math.ceil(bedarfHoefe(s.bezirke[i]) - o.hoefe)));
    case 'werkstoff': return blicke(p, s).map(o => o.still);
  }
}
/** Derselbe Missstand im ganzen Land, zum Nachzählen */
export const missstand = (p: Partie, s: Staat, art: Sorge): number => Math.floor(missstaende(p, s, art).reduce((n, x) => n + x, 0));

/** Wo der nächste Hof am meisten hilft. Was schon im Bau ist, zählt mit. -1, wenn nirgends einer fehlt */
export function hofbezirk(p: Partie, s: Staat): number {
  const fehlt = missstaende(p, s, 'hoefe');
  for (const g of gebaeudeVon(p, s.nr)) if (g.bau && betriebsart(g.typ) === 'hof') fehlt[bezirkVon(p, g.feld)]--;
  const n = Math.max(...fehlt);
  return n > 0 ? fehlt.indexOf(n) : -1;
}

/** So viel Kohle im Lager macht die kalten Öfen vergessen. */
export const ofenvorrat = (p: Partie, s: Staat): number => Math.ceil(heizen(p, s) * R.vorrat);

/** Zieht dieser Vorwurf heute noch? Beim Zeugen hilft nur ein Besuch, siehe `hinterher`. */
export function istErledigt(p: Partie, s: Staat, v: Vorwurf): boolean {
  switch (v.art) {
    case 'wort': return p.chronik.some(c => c.anlass === 'gehalten' && c.monat > v.war);
    case 'hunger': return s.hunger < 0.05 && vorschau(p, s.nr).reicht.nahrung >= R.vorrat;
    case 'kaelte': return s.kaelte < 0.05 && s.vorrat.kohle >= ofenvorrat(p, s);
    case 'streik': return s.bezirke.every(b => !b.streik);
    case 'steuer': return s.steuern[v.was as Steuer] <= steuerwerte(v.was as Steuer).ueblich;
    case 'zensur': return !s.politik.gesetze.presse;
    case 'schnaps': return s.geld >= R.schnapsKasse || monat(p) - v.war >= R.schnapsMonate;
    case 'zoll': { const z = p.krieg?.ende?.zoll; return !z || monat(p) > z.bis; }
    case 'zeuge': case 'kurios': case 'krieg': return false;
    // Eine Rate muss schon bezahlt sein. Nur Weiterbauen zu sagen, reicht nicht.
    case 'baustelle': { const w = laufendesWerk(s); return !w || !w.ruht && w.stand >= v.damals; }
    default: return missstand(p, s, v.art) <= v.damals * R.geloest;
  }
}

/** Mittel der genannten Gruppen im ganzen Land, gewichtet nach den Menschen, die dahinterstehen */
function imLand(s: Staat, wert: (nr: number, g: Gruppe) => number, gruppen: readonly Gruppe[] = GRUPPENLISTE): number {
  const summe = (f: (nr: number, g: Gruppe) => number) => s.bezirke.reduce((n, b, i) => n + gruppen.reduce((k, g) => k + f(i, g) * b.einwohner * b.anteile[g], 0), 0);
  return summe(wert) / (summe(() => 1) || 1);
}
/** Was ein Thema heute kostet, in Punkten der genannten Gruppen. Ohne `verrechnet` zählt nicht dagegen, dass es anderswo gut läuft. So steht es auch in den Gründen. */
const kosten = (s: Staat, alle: Ursachen[], thema: Thema, gruppen: readonly Gruppe[], verrechnet: boolean): number => -imLand(s, (i, g) => alle[i][g].reduce((n, u) => u.thema === thema && (verrechnet || u.wert < 0) ? n + u.wert : n, 0), gruppen);
/** Was Vorwürfe und Reden zusammen heute kosten, in Punkten des ganzen Landes. Mit `text` nur, was unter diesem Namen läuft */
export const gegnerkosten = (s: Staat, text?: string): number => -imLand(s, (i, g) => s.bezirke[i].nachhall.reduce((n, x) => x.gegner && (text === undefined || x.text === text) ? n + (x.wert[g] ?? 0) : n, 0));

interface Posten { text: string; zahl: number; hilft?: string }
/** Läuft dieser Grund unter dem Namen dieser Figur? */
export const istVon = (partei: Oppositionspartei, text: string): boolean => text.startsWith(`${gegnerfigur(partei).kurz}: `);
const FUNK: readonly string[] = [GEGNERRAHMEN.duell, GEGNERRAHMEN.zugehoert, GEGNERRAHMEN.geprueft];
/** Am Wahlabend zählt die Gegenseite als ein Posten und das Radioduell als einer, im Text wie in der Tabelle, samt dem, was darin steckt. Das Größte zuerst */
export function buendle(partei: Oppositionspartei | undefined, gruende: readonly Posten[]): (Posten & { ihre?: Posten[] })[] {
  if (!partei) return [...gruende];
  const ihre = gruende.filter(x => istVon(partei, x.text)), funk = gruende.filter(x => FUNK.includes(x.text)), summe = (liste: Posten[]) => liste.reduce((n, x) => n + x.zahl, 0);
  const pakete = [{ text: gegnerfigur(partei).kurz, zahl: summe(ihre), hilft: THEMEN.gegenseite.hilft, ihre }, { text: GEGNERRAHMEN.duell, zahl: summe(funk), hilft: funk[0]?.hilft, ihre: funk }].filter(x => x.ihre.length);
  return [...gruende.filter(x => !ihre.includes(x) && !funk.includes(x)), ...pakete].sort((a, b) => Math.abs(b.zahl) - Math.abs(a.zahl));
}

/** War genau das der teuerste Vorwurf der letzten Wahl? */
export const schonWieder = ({ amtszeit }: Staat, { art, was }: Pick<Vorwurf, 'art' | 'was'>): boolean => !!amtszeit?.lehre && amtszeit.lehre.art === art && amtszeit.lehre.was === was;

/** Was es heute vorzuwerfen gibt, das Wichtigste zuerst: nur Taten seit der letzten Wahl, und nur, was noch offen ist. */
function sammleVorwuerfe(p: Partie, s: Staat, partei: Oppositionspartei, alle: Ursachen[]): Vorwurf[] {
  const m = monat(p), ab = s.politik.letzteWahl?.monat ?? 0, { gruppe, zeugen } = gegnerfigur(partei), liste: Vorwurf[] = [];
  const neu = (v: Vorwurf | null | undefined) => { if (v && v.war >= ab && !istErledigt(p, s, v)) liste.push(v); };
  const zuletzt = (passt: (c: Chronikeintrag) => boolean) => p.chronik.findLast(passt);
  const wort = zuletzt(c => c.anlass === 'gebrochen' && c.was !== undefined), streik = zuletzt(c => c.anlass === 'streik' || c.anlass === 'streikBauern');
  const ende = p.krieg?.ende, tote = ende?.friede?.sieger === 1 ? Math.round(ende.gefallen[SPIELER] / MENSCHEN.runden) * MENSCHEN.runden : 0;
  if (tote) neu({ art: 'krieg', war: ende!.monat, damals: tote });
  if (ende?.ohne && ende.zoll) neu({ art: 'zoll', war: ende.monat, damals: ende.zoll.geld });
  if (wort) neu({ art: 'wort', was: wort.was as Vorwurf['was'], war: wort.monat, damals: 1 });
  for (const art of ['hunger', 'kaelte'] as const) { const not = zuletzt(c => c.anlass === art && c.was === 'schwer'); if (not) neu({ art, war: not.monat, damals: 1 }); }
  if (streik) neu({ art: 'streik', war: streik.monat, damals: 1 });
  const ueber = (t: Steuer) => s.steuern[t] - steuerwerte(t).ueblich, [steuer] = [...STEUERLISTE].sort((a, b) => ueber(b) - ueber(a));
  if (ueber(steuer) > R.steuerAb) neu({ art: 'steuer', was: steuer, war: m, damals: s.steuern[steuer] });
  if (s.politik.gesetze.presse) neu({ art: 'zensur', war: m, damals: 1 });
  // Wer nie eine Antwort bekam, hat auch nichts zu erzählen.
  const [zeuge] = zeugen.map((was): Vorwurf | null => { const e = s.gedaechtnis[was]?.findLast(x => !x.verpasst && !x.amt && ereigniswerte(x.art).wahlen[x.wahl]?.gunst === -1); return e && e.monat >= ab && m - e.monat <= R.zeugeMonate ? { art: 'zeuge', was, war: e.monat, damals: 1 } : null; }).filter(x => x !== null);
  neu(zeuge);
  const preis = (was: Schnapsidee) => -(schnapswerte(was).folgen.geld ?? 0), idee = s.schnaps?.findLast(x => preis(x.was) >= R.schnapsAb);
  if (idee) neu({ art: 'schnaps', was: idee.was, war: idee.seit, damals: preis(idee.was) });
  const sorgen = (wert: (x: Sorge) => number): Vorwurf[] => SORGEN.map(art => ({ art, wert: wert(art), damals: missstand(p, s, art) })).filter(x => x.wert >= R.sorgeAb).sort((a, b) => b.wert - a.wert)
    // Die Trümmer sind geerbt. Wer die Hälfte geräumt hat, muss sich nichts anhören.
    .filter(({ art, damals }) => damals >= R.zahlAb && (art !== 'truemmer' || damals * 2 > p.anfang.truemmer)).map(({ art, damals }) => ({ art, war: m, damals }));
  sorgen(x => kosten(s, alle, x, [gruppe], true)).forEach(neu);
  if (s.amtszeit) {
    const w = laufendesWerk(s);
    if (w && w.ruht >= WERKREGEL.warnAb) neu({ art: 'baustelle', war: m - w.ruht, damals: w.stand + 1 });
    // Beim zweiten Mal sucht sie gründlicher: Was ihre Leute nicht drückt, drückt vielleicht das Land.
    if (!liste.length) neu(sorgen(x => kosten(s, alle, x, GRUPPENLISTE, false) * R.imLand)[0]);
    liste.sort((a, b) => Number(schonWieder(s, b)) - Number(schonWieder(s, a)));
  }
  return liste.length ? liste.slice(0, R.vorwuerfe) : [{ art: 'kurios', war: m, damals: 1 }];
}

/* ---------- Was es kostet ---------- */

export const STEUERTHEMA = { lohn: 'lohnsteuer', gewinn: 'gewinnsteuer', verbrauch: 'brotpreis' } as const satisfies Record<Steuer, Thema>;
const themaVon = ({ art, was }: Vorwurf): Thema => art === 'steuer' ? STEUERTHEMA[was as Steuer] : art in THEMEN ? art as Thema : 'gegenseite';

/** Worum es geht, in zwei Worten. So steht es in jeder Rechnung hinter dem Namen. */
export const stichwort = ({ art, was }: Vorwurf): string => fuelle(VORWURFTEXTE[art].stichwort, { steuer: art === 'steuer' ? steuerwerte(was as Steuer).name : '', titel: art === 'schnaps' ? schnapswerte(was as Schnapsidee).titel : '', zeuge: art === 'zeuge' ? figurwerte(was as Figur).name : '' });
/** Unter diesem Namen steht ein Vorwurf in jeder Rechnung. */
export const vorwurfsgrund = (g: Gegenlauf, v: Vorwurf): string => fuelle(GEGNERRAHMEN.vorwurf, { kurz: gegnerfigur(g.partei).kurz, stichwort: stichwort(v) });

/** Was ein Vorwurf in diesem Monat kosten soll, in Punkten des ganzen Landes. Eine Sorge schrumpft mit und kostet nie mehr als das Problem selbst. Zugegeben zählt die Hälfte. */
function gewicht(p: Partie, s: Staat, v: Vorwurf, alle: Ursachen[], rest: number): number {
  if (v.weg !== undefined || v.art === 'kurios' || rest > R.reden[0]) return 0;
  const halb = v.zu ? R.zugegeben : 1, voll = R.staerke * R.jeMonat * (R.reden[0] + 1 - rest);
  if (!istSorge(v.art)) return voll * halb;
  return halb * klemme(kosten(s, alle, v.art, GRUPPENLISTE, false), 0, voll * klemme((missstand(p, s, v.art) / v.damals - R.geloest) / (1 - R.geloest), 0, 1));
}

/** Setzt einen Vorwurf in allen Bezirken auf so viele Landespunkte. Die eigene Gruppe trifft es stärker, die Summe stimmt trotzdem. */
function belaste(s: Staat, g: Gegenlauf, v: Vorwurf, punkte: number): void {
  const { gruppe } = gegnerfigur(g.partei), x = -punkte / (1 + (R.eigene - 1) * landesanteil(s, gruppe)), wert = punkte > 0 ? Object.fromEntries(GRUPPENLISTE.map(k => [k, k === gruppe ? x * R.eigene : x])) : {};
  s.bezirke.forEach((_, i) => setzeNachhall(s, i, vorwurfsgrund(g, v), wert, { gegner: 'vorwurf', thema: themaVon(v) }, R.boden));
}

/** Was hier zurückkommt, ist keine Welle im Land. Sonst zählte `fuehle` es im nächsten Monat ein zweites Mal. */
function ohneWelle(s: Staat, tu: () => void): void {
  const { politik: q } = s, vorher = q.zustimmung;
  tu();
  fasseZusammen(s);
  if (q.verlauf.length) q.verlauf[q.verlauf.length - 1] += q.zustimmung - vorher;
}

/** Kürzt, was unter diesem Namen läuft, in jedem Bezirk und bei jeder Gruppe um denselben Teil. Wo die Untergrenze griff, war es weniger, und dann ist auch die Hälfte weniger. */
function kuerze(s: Staat, grund: string, teil: number): void {
  s.bezirke.forEach((b, i) => { const n = b.nachhall.find(x => x.text === grund); if (n) setzeNachhall(s, i, grund, je(GRUPPENLISTE, k => (n.wert[k] ?? 0) * teil)); });
}

/** Ein Vorwurf ist vom Tisch. Was er gekostet hat, bekommst du zurück. */
function erledige(p: Partie, s: Staat, g: Gegenlauf, v: Vorwurf): void {
  const punkte = Math.max(0, gegnerkosten(s, vorwurfsgrund(g, v))).toFixed(1).replace('.', ','), m = v.weg = monat(p);
  belaste(s, g, v, 0);
  const satz = punkte !== '0,0' ? GEGNERRAHMEN.meldungErledigt : m > g.wahl - R.reden[0] ? GEGNERRAHMEN.meldungErledigtOhne : GEGNERRAHMEN.meldungErledigtFrueh;
  melde(p, s.nr, fuelle(satz, { ...gegnerworte(g.partei), stichwort: stichwort(v).replace(/[„“]/g, ''), punkte }), 'gut');
}

/** Was du behoben hast, verschwindet sofort aus der Rede: nach jedem Befehl, jede Woche und vor dem Auszählen. Teurer wird ein Vorwurf nur am Monatswechsel. */
export function streiche(p: Partie, s: Staat): void {
  const g = mitGegner(p, s) ? gegenlauf(s) : null, weg = g?.vorwuerfe.filter(v => v.weg === undefined && istErledigt(p, s, v));
  if (g && weg?.length) ohneWelle(s, () => { for (const v of weg) erledige(p, s, g, v); });
}

/** Der letzte Blick vor dem Auszählen. Was gestrichen ist, zählt nicht mehr, und eine Sorge kostet nur noch, was von ihr übrig ist. */
export function vorDemAuszaehlen(p: Partie, s: Staat): void {
  streiche(p, s);
  const g = mitGegner(p, s) ? gegenlauf(s) : null, sorgen = g?.vorwuerfe.filter(v => v.weg === undefined && istSorge(v.art));
  if (!g || !sorgen?.length) return;
  const alle = ursachen(p, s);
  ohneWelle(s, () => { for (const v of sorgen) belaste(s, g, v, Math.min(gegnerkosten(s, vorwurfsgrund(g, v)), gewicht(p, s, v, alle, 1))); });
}

/* ---------- Reisen und Reden ---------- */

/** Unter diesem Namen stehen die Reden in jeder Rechnung. */
export const redengrund = (g: Gegenlauf): string => fuelle(GEGNERRAHMEN.reden, { kurz: gegnerfigur(g.partei).kurz });

/** Wo es sich am meisten lohnt: viele eigene Leute, die unzufrieden sind. Jeder Bezirk kommt nur einmal dran. */
function naechsteStation(s: Staat, g: Gegenlauf): number {
  const { gruppe } = gegnerfigur(g.partei), wert = (nr: number) => { const b = s.bezirke[nr]; return g.reise.some(x => x.bezirk === nr) ? -1 : b.einwohner * b.anteile[gruppe] * (100 - b.stimmung[gruppe]); };
  return s.bezirke.reduce((a, _, i) => wert(i) > wert(a) + 1e-9 ? i : a, 0);
}

/** Hast du beschlossen, was die Gegenseite versprochen hat? Ein Antrag allein zählt nicht. */
export const uebernommen = (s: Staat, { versprechen: v }: Gegenlauf): boolean => !!v && s.politik.gesetze[v.gesetz] === v.stufe;

/** Eine Rede vor vollem Platz. Sie verklingt wie jeder Ärger. */
function rede(s: Staat, g: Gegenlauf, nr: number): void {
  const { gruppe } = gegnerfigur(g.partei), voll = kommtAn(s, -R.staerke * R.rede * (uebernommen(s, g) ? R.uebernommen : 1));
  setzeNachhall(s, nr, redengrund(g), je(GRUPPENLISTE, k => voll * (k === gruppe ? 1 : R.andere)), { gegner: 'rede', thema: 'gegenseite' }, R.boden);
}

/** Mehr als `deckel` kosten Reden und Vorwürfe zusammen nie. Was zu viel ist, geht von allen Reden gleich ab, auch von den alten. */
function deckle(s: Staat, g: Gegenlauf): void {
  const grund = redengrund(g), reden = gegnerkosten(s, grund), zuviel = gegnerkosten(s) - R.deckel;
  if (zuviel > 0 && reden > 0) kuerze(s, grund, Math.max(0, 1 - zuviel / reden));
}

const LETZTE_REDE = Math.min(...R.reden);
/** Gewinnst du das Radioduell, sagt die Gegenseite ihre letzte Rede ab. */
export const faelltAus = (g: Gegenlauf, m: number): boolean => !!g.duell && m === g.wahl - LETZTE_REDE && duellstand(g.duell).ausgang === 'gut';

/** Redet hier diesen oder nächsten Monat jemand gegen dich, ohne dass du schon da warst? */
export const istStation = (s: Staat, nr: number, m: number): boolean => { const g = gegenlauf(s); return !!g?.reise.some(x => x.bezirk === nr && !x.leer && !x.beantwortet && (x.monat === m || x.monat === m + 1) && !faelltAus(g, x.monat)); };

/** Du bist in diesen Bezirk gefahren. Vor der Rede bleibt der Platz leer, danach ist sie vergessen. Auch wer dort gegen dich aussagt, hat nichts mehr zu klagen. Gibt zurück, was das für die Rede heißt. */
export function hinterher(p: Partie, s: Staat, nr: number): string | null {
  const g = gegenlauf(s), m = monat(p), hier = g?.reise.find(x => x.bezirk === nr && !x.leer && !x.beantwortet && !faelltAus(g, x.monat));
  if (!g) return null;
  const davor = hier?.monat === m + 1, danach = hier?.monat === m, { meldungBesuch, meldungBesuchVorher, meldungBesuchVorherNuechtern } = GEGNERRAHMEN;
  if (davor) hier.leer = true;
  if (danach) hier.beantwortet = true;
  ohneWelle(s, () => {
    if (danach) setzeNachhall(s, nr, redengrund(g), {});
    for (const v of g.vorwuerfe) if (v.art === 'zeuge' && v.weg === undefined && figurwerte(v.was as Figur).bezirk === s.bezirke[nr].name) erledige(p, s, g, v);
  });
  return davor || danach ? fuelle(danach ? meldungBesuch : darfScherzen(p, s) ? meldungBesuchVorher : meldungBesuchVorherNuechtern, { ...gegnerworte(g.partei), im: imBezirk(s.bezirke[nr].name) }) : null;
}

/* ---------- Radioduell ---------- */

export type Duellausgang = 'gut' | 'offen' | 'schlecht';
/** Wem eine Runde gehört. Was noch nicht beantwortet ist, bleibt offen. */
export const duellrunde = ({ belege, antworten }: Duell, i: number): 'du' | 'sie' | 'offen' => antworten[i] === 2 || antworten[i] === 0 && belege[i] ? 'du' : antworten[i] === 0 ? 'sie' : 'offen';
/** Die Runden für dich und für die Gegenseite, und wie es ausgeht, wenn nichts mehr kommt */
export function duellstand(d: Duell): { du: number; sie: number; ausgang: Duellausgang } {
  const zaehle = (wer: 'du' | 'sie') => d.fragen.filter((_, i) => duellrunde(d, i) === wer).length, du = zaehle('du'), sie = zaehle('sie');
  return { du, sie, ausgang: du >= R.studio.sieg ? 'gut' : sie >= R.studio.sieg ? 'schlecht' : 'offen' };
}
/** Was der Ausgang bis jetzt im ganzen Land bei allen bewegt. Zwei Runden schafft nur eine Seite, also ändert sich das höchstens einmal. */
export const landesecho = (d: Duell): number => R.staerke * R.studio.land * { gut: 1, offen: 0, schlecht: -1 }[duellstand(d).ausgang];
/** Wie oft du dick aufgetragen hast */
export const geflunkert = (g: Gegenlauf): number => g.duell?.antworten.filter(a => a === 2).length ?? 0;

/** Steht das Radioduell noch an? Von der Ankündigung an, bis der letzte Satz gesagt ist */
export const duellSteht = ({ wahl, duell: d }: Gegenlauf, m: number): boolean => m >= wahl - R.duell - 1 && m <= wahl - R.duell && !d?.vertreten && (!d || d.antworten.length < d.fragen.length);

/** Hast du dazu im Radio etwas vorzuweisen? Bei den Fragen der Moderation fast immer. */
export function istBelegt(p: Partie, s: Staat, g: Gegenlauf, frage: Duellfrage): boolean {
  if (frage === 'stolz') { const haeuser = (n: readonly number[]) => n.reduce((a, b) => a + b, 0); return haeuser(bestand(p, s).wohnungen) > haeuser(p.anfang.wohnungen); }
  const v = g.vorwuerfe.find(x => x.art === frage);
  // Was wirklich war: Für den Zoll ist niemand gefallen. Nach einem Krieg gibt es etwas zu sagen, wenn die Verwundeten daheim sind.
  if (v?.art === 'zoll' || v?.art === 'krieg') return v.art === 'zoll' || !!p.krieg?.ende?.heimkehrer.every(h => h.monat <= monat(p));
  return !v || v.art === 'kurios' || istVomTisch(p, s, v) || istSorge(v.art) && missstand(p, s, v.art) <= v.damals * R.beleg;
}
/** Gestrichen, oder so gut wie: Gestrichen wird erst am Monatsende. */
export const istVomTisch = (p: Partie, s: Staat, v: Vorwurf): boolean => v.weg !== undefined || istErledigt(p, s, v);
/**
 * Drei Fragen: ein offener Vorwurf, am liebsten einer, bei dem du etwas vorzuweisen hast, noch einer, bei dem es wehtut, und ihr Versprechen. Was es davon nicht gibt, ersetzt die Moderation, und nach nichts wird zweimal gefragt.
 * Was erledigt ist, kommt nur dran, wenn sonst nichts da ist. Hättest du zu allen dreien einen Beleg, geht es zuletzt um das, was noch kommt, und das belegt niemand.
 */
export function radiofragen(p: Partie, s: Staat, g: Gegenlauf): Pick<Duell, 'fragen' | 'belege'> {
  const arten = g.vorwuerfe.map(v => v.art), offen = g.vorwuerfe.filter(v => v.art !== 'kurios' && !istVomTisch(p, s, v)).map(v => v.art), belegt = (x: Duellfrage) => istBelegt(p, s, g, x), eigen = !!g.versprechen && uebernommen(s, g);
  const eins: Duellfrage = offen.find(belegt) ?? offen[0] ?? (arten.includes('kurios') ? 'kurios' : arten[0]) ?? 'kurios', andere = offen.filter(x => x !== eins), zwei: Duellfrage = andere.find(x => !belegt(x)) ?? andere[0] ?? 'stolz';
  const drei: Duellfrage = eigen ? 'uebernommen' : g.versprechen ? 'zukunft' : (['stolz', 'kurios', 'ausblick'] as const).find(x => x !== eins && x !== zwei)!, fragen = [eins, zwei, drei];
  return fragen.every(belegt) ? { fragen: [eins, zwei, drei === 'zukunft' ? drei : 'ausblick'], belege: [true, true, false] } : { fragen, belege: fragen.map(belegt) };
}

/** Was eine Antwort im ganzen Land sofort bewegt. Bei Ärger zählt noch, was davon ankommt. */
export function duellwirkung({ partei }: Gegenlauf, belegt: boolean, antwort: number): Partial<Record<Gruppe, number>> {
  const { gruppe, andere } = gegnerfigur(partei), { beleg, preis, ausweichen, zugeben, dick } = R.studio, x = R.staerke;
  return antwort === 0 ? belegt ? { [gruppe]: x * beleg, [andere]: x * preis } : { [andere]: x * ausweichen } : { [gruppe]: x * (antwort === 1 ? zugeben : dick) };
}
/** Was am Wahltag von diesen Eindrücken übrig ist, wenn so oft geflunkert wurde. Sie verklingen, die Nachprüfung kommt erst kurz davor. */
export const amWahltag = (gelogen: number, ...eindruecke: readonly number[]): number => eindruecke.reduce((n, x) => n + x * STIMMUNG[x > 0 ? 'nachhallGut' : 'nachhallSchlecht'] ** (R.duell - 1), gelogen * R.staerke * R.studio.geprueft);

/** Die Sätze zu einer Frage. Bei ihrem Versprechen hängen sie am Gesetz. */
export function duelltexte({ versprechen: v }: Gegenlauf, frage: Duellfrage, ernst: boolean): Omit<Duelltext, 'nuechtern'> {
  const gesetz = v ? `${v.gesetz}/${v.stufe}` : '', eigen = (k: string): k is keyof typeof ZUKUNFTTEXTE => Object.hasOwn(ZUKUNFTTEXTE, k);
  const { nuechtern, ...witzig }: Duelltext = frage !== 'zukunft' ? DUELLTEXTE[frage] : ZUKUNFTTEXTE[eigen(gesetz) ? gesetz : v && gesetzwerte(v.gesetz).stufen[v.stufe].kosten ? 'teuer' : 'sonst'];
  return ernst ? { ...witzig, ...nuechtern } : witzig;
}
/** Was die Presse beim ersten Mal Flunkern herausgefunden hat, für die Schlagzeile. null, wenn du bei der Wahrheit geblieben bist */
export function duellprobe(g: Gegenlauf, ernst: boolean): string | null {
  const frage = g.duell?.fragen[g.duell.antworten.indexOf(2)], zeuge = g.vorwuerfe.find(v => v.art === 'zeuge');
  return frage ? fuelle(duelltexte(g, frage, ernst).probe ?? '', { kurz: gegnerfigur(g.partei).kurz, zeuge: zeuge ? figurwerte(zeuge.was as Figur).name : '' }) : null;
}

/** Der Vorwurf hinter einer Frage, solange er noch etwas kosten kann. Zugeben halbiert ihn. */
export const zuHalbieren = (g: Gegenlauf, frage: Duellfrage): Vorwurf | undefined => g.vorwuerfe.find(v => v.art === frage && v.art !== 'kurios' && v.weg === undefined && !v.zu);

const DUELLBLATT = { gut: 'duellGut', offen: 'duellOffen', schlecht: 'duellSchlecht' } as const satisfies Record<Duellausgang, string>;
/** Einladung annehmen oder ablehnen (Runde 0) oder eine Frage beantworten. Jede Antwort gilt sofort, dazwischen darf gespeichert werden. Nach der letzten steht es in der Zeitung. */
export function duelliere(p: Partie, s: Staat, nr: number, antwort: number): Ergebnis {
  const g = mitGegner(p, s) ? gegenlauf(s) : null, d = g?.duell, T = DUELLRAHMEN.nein, nein = (text: string, n = 0): Ergebnis => ({ ok: false, grund: fuelle(text, { n, datum: g ? datum(g.wahl - R.duell) : '' }) });
  if (!g || monat(p) !== g.wahl - R.duell) return nein(g && monat(p) < g.wahl - R.duell ? T.zuFrueh : T.zu);
  if (d?.vertreten) return nein(T.vertreten);
  const n = (d?.antworten.length ?? 0) + 1;
  if (d && n > d.fragen.length) return nein(T.fertig);
  if (nr === 0) {
    if (d) return nein(T.drin, n);
    if (antwort !== 0 && antwort !== 1) return nein(T.unbekannt);
    g.duell = antwort ? { ...radiofragen(p, s, g), antworten: [], vorher: s.politik.zustimmung } : { fragen: [], belege: [], antworten: [], vertreten: true };
    return { ok: true };
  }
  if (!d) return nein(T.draussen);
  if (nr !== n) return nein(nr < n ? T.beantwortet : T.zuWeit, n);
  const frage = d.fragen[n - 1], belegt = d.belege[n - 1];
  if (![0, 1, 2].includes(antwort)) return nein(T.unbekannt);
  if (antwort === 2 && OHNE_FLUNKERN.includes(frage)) return nein(belegt ? T.ernst : T.ernstOhne);
  const v = antwort === 1 ? zuHalbieren(g, frage) : undefined, echo = landesecho(d);
  d.antworten.push(antwort);
  stoss(s, GEGNERRAHMEN.duell, duellwirkung(g, belegt, antwort));
  stoss(s, GEGNERRAHMEN.zugehoert, landesecho(d) - echo);
  if (v) { v.zu = true; ohneWelle(s, () => kuerze(s, vorwurfsgrund(g, v), R.zugegeben)); }
  if (n === d.fragen.length) druckeGegner(p, s, DUELLBLATT[duellstand(d).ausgang], g.partei);
  return { ok: true };
}

/** Der Monat danach. Wer die Einladung liegen ließ, war vertreten. Wer geflunkert hat, wird geprüft, und das dämpft auch keine Presseaufsicht. */
function nachDemDuell(p: Partie, s: Staat, g: Gegenlauf): void {
  const d = g.duell ??= { fragen: [], belege: [], antworten: [], vertreten: true }, n = geflunkert(g), { gruppe } = gegnerfigur(g.partei), punkte = n * R.staerke * R.studio.geprueft;
  if (!n || d.geprueft) return;
  d.geprueft = true;
  s.bezirke.forEach((_, i) => setzeNachhall(s, i, GEGNERRAHMEN.geprueft, { [gruppe]: punkte }));
  melde(p, s.nr, fuelle(DUELLRAHMEN.meldungGeprueft, { gruppe: GRUPPEN[gruppe].name, zahl: `−${String(-punkte).replace('.', ',')}` }), 'warnung');
}

/* ---------- Monat für Monat ---------- */

/** Wer gerade gegen dich Wahlkampf macht. Nach der Wahl null, auch wenn das Feld noch stehen bleibt */
export const gegenlauf = (s: Staat): Gegenlauf | null => s.gegner && s.gegner.wahl === s.politik.wahl ? s.gegner : null;

/** Es tritt an, wessen Gruppe am weitesten unter dem Üblichen liegt. Nach einer Wahl ist üblich, was am Wahltag war. Wer schon zweimal gegen dich verloren hat, lässt anderen den Vortritt. */
function tritAn(p: Partie, s: Staat, alle: Ursachen[]): Gegenlauf {
  const q = s.politik, damals = s.gegner?.stimmung, abstand = (x: Oppositionspartei) => { const { gruppe, ueblich } = gegnerfigur(x); return q.stimmung[gruppe] - (damals?.[gruppe] ?? ueblich); };
  const alleDrei = PARTEILISTE.filter(x => x !== 'volksbund').sort((a, b) => abstand(a) - abstand(b)), partei = alleDrei.find(x => (s.amtszeit?.geschlagen.filter(y => y === x).length ?? 0) < R.aufgabe) ?? alleDrei[0], versprechen = wunsch(s, partei);
  return { wahl: q.wahl, partei, seit: monat(p), vorwuerfe: sammleVorwuerfe(p, s, partei, alle), ...(versprechen && { versprechen }), reise: [{ bezirk: s.bezirke.findIndex(b => b.name === gegnerfigur(partei).heim), monat: q.wahl - R.reden[0] }] };
}

const mitGegner = (p: Partie, s: Staat): boolean => p.umfang === 'land' && s.nr === SPIELER && !p.frei && !!R.staerke;

/** Der Antritt und das Radioduell haben den Tisch für sich: In diesem Monat kommt keine gewöhnliche Post. */
export const gehoertGegner = (s: Staat, m: number): boolean => { const g = gegenlauf(s); return !!g && (m === g.seit || m === g.wahl - R.duell); };

/** Ein Monat Wahlkampf der Gegenseite, `rest` Monate vor der Wahl. Erst wird gestrichen, was du behoben hast, dann zählt der Rest, dann wird geredet. */
export function gegnerMonat(p: Partie, s: Staat, alle: Ursachen[], rest: number): void {
  if (!mitGegner(p, s)) return;
  const q = s.politik, m = monat(p);
  if (rest <= 0) {
    // Gewählt ist. Was bleibt, verklingt wie alles andere.
    for (const b of s.bezirke) for (const x of b.nachhall) delete x.gegner;
    if (s.gegner) s.gegner.stimmung = { ...q.stimmung };
    return;
  }
  if (rest <= R.antritt && rest >= R.spaetestens && !gegenlauf(s)) {
    s.gegner = tritAn(p, s, alle);
    melde(p, s.nr, fuelle(GEGNERRAHMEN[darfScherzen(p, s) ? 'meldungAntritt' : 'meldungAntrittNuechtern'], gegnerworte(s.gegner.partei)), 'info');
  }
  const g = gegenlauf(s);
  if (!g) return;
  for (const v of g.vorwuerfe) {
    if (v.weg !== undefined) continue;
    if (istErledigt(p, s, v)) erledige(p, s, g, v); else belaste(s, g, v, gewicht(p, s, v, alle, rest));
  }
  const heute = g.reise.find(x => x.monat === m);
  if (heute && !heute.leer && !faelltAus(g, m)) rede(s, g, heute.bezirk);
  deckle(s, g);
  if (rest === R.duell + 1) melde(p, s.nr, fuelle(GEGNERRAHMEN.meldungDuell, gegnerworte(g.partei)), 'info');
  if (rest < R.duell) nachDemDuell(p, s, g);
  // Genau einen Monat vorher steht fest, wo es weitergeht. Danach ändert sich das nicht mehr.
  if ((R.reden as readonly number[]).includes(rest - 1) && !g.reise.some(x => x.monat === m + 1)) g.reise.push({ bezirk: naechsteStation(s, g), monat: m + 1 });
  fasseZusammen(s);
  // Sonst hielte `fuehle` das im nächsten Monat für eine Welle im Land und zöge die Stimmung ein zweites Mal hinunter.
  q.verlauf[q.verlauf.length - 1] = q.zustimmung;
}

/* ---------- Nach der Wahl ---------- */

/** Du hast gewonnen. Bist du fair geblieben, endet der Groll ihrer Partei wegen einer gebrochenen Zusage. Hast du im Radio geflunkert, stimmt sie eine Weile gegen dich. */
export function nachDemSieg(s: Staat, m: number): void {
  const g = s.gegner, { groll } = s.politik;
  if (!g || g.wahl !== m) return;
  const bis = groll[g.partei] ?? -1;
  if (geflunkert(g)) { groll[g.partei] = Math.max(bis, m + R.groll); return; }
  if (bis <= m) return;
  delete groll[g.partei];
  g.versoehnt = true;
}

/** Die Zeitung nach deinem Sieg. Das Blatt ihrer Leute sagt auch, wer verloren hat. Unter Aufsicht fehlt es meist, dann steht es im Flugblatt. */
export function druckeSieg(p: Partie, s: Staat, bezirk: number, prozent: number): void {
  const g = s.gegner?.wahl === monat(p) ? s.gegner : null, blatt = g && BLATTLISTE.find(b => BLAETTER[b].gruppe === gegnerfigur(g.partei).gruppe);
  drucke(p, s, 'wahlGewonnen', bezirk, { p: prozent, ...(g && gegnerworte(g.partei)) }, undefined, blatt ? { [blatt]: [WAHLBLATT[darfScherzen(p, s) ? g.partei : 'nuechtern']], flugblatt: [WAHLBLATT.flugblatt] } : {});
}

/** Das Gesetz, das die Gegenseite nach ihrem Sieg im Monat `wahl` einführt. null, wenn sie keins hat oder es schon gilt */
export const mitbringsel = (s: Staat, wahl: number): NonNullable<Gegenlauf['versprechen']> | null => { const g = s.gegner; return g?.wahl === wahl && g.versprechen && !uebernommen(s, g) ? g.versprechen : null; };

/** Du regierst nach der Abwahl weiter und findest ihr Gesetz in Kraft. Gibt zurück, was in der Meldung dazu steht. */
export function uebernimm(p: Partie, s: Staat, wahl: number): string {
  const neu = mitbringsel(s, wahl), q = s.politik;
  if (!neu) return '';
  const { gesetz, stufe } = neu, { bleibt, schluessel } = ABENDTEXTE, worte = { ...gegnerworte(s.gegner!.partei), gesetz: gesetzwerte(gesetz).stufen[stufe].beschluss };
  q.wechsel[gesetz] = { von: q.gesetze[gesetz], seit: monat(p) };
  q.gesetze[gesetz] = stufe;
  // Du sollst es gleich wieder ändern können, und dein alter Antrag dazu ist überholt.
  delete q.gesperrt[gesetz];
  if (q.antrag?.gesetz === gesetz) q.antrag = null;
  return ` ${fuelle(darfScherzen(p, s) ? `${bleibt} ${schluessel}` : bleibt, worte)}`;
}

/** Was in diesem Monat über die Gegenseite in der Zeitung steht, höchstens eine Ausgabe. Beim Gerücht weiß noch niemand, wer es wird. Der Monat des Radioduells gehört der Sendung, siehe `duelliere`. */
export function druckeGegnerMonat(p: Partie, s: Staat, rest: number): void {
  if (!mitGegner(p, s)) return;
  const g = gegenlauf(s), m = monat(p), hier = g?.reise.find(x => x.monat === m), probe = g && rest < R.duell ? duellprobe(g, !darfScherzen(p, s)) : null;
  if (rest === R.geruecht) druckeGegner(p, s, 'gegnerGeruecht', null);
  else if (g?.seit === m) druckeGegner(p, s, 'gegnerAntritt', g.partei);
  else if (g && probe !== null) druckeGegner(p, s, 'duellGeprueft', g.partei, -1, -1, probe);
  else if (g && hier) druckeGegner(p, s, faelltAus(g, m) ? 'duellAbsage' : hier.leer ? 'gegnerLeer' : 'gegnerRede', g.partei, hier.bezirk, (R.reden as readonly number[]).indexOf(rest));
  else if (rest !== R.duell && g?.versprechen && uebernommen(s, g) && s.politik.wechsel[g.versprechen.gesetz]?.seit === m) druckeGegner(p, s, 'gegnerUebernommen', g.partei);
}
