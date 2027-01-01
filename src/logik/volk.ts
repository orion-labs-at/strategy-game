import { NEUBAU, ZUZUG } from '../werte/amtszeit';
import { SPIELER } from '../werte/staaten';
import { AUSGABENLISTE, STEUERLISTE } from '../werte/steuern';
import { GESETZLISTE, gesetzwerte, GRUPPENLISTE } from '../werte/politik';
import { HAUSHALT, NOT, NOT_LAND, VOLK, WINTER, WOHNEN } from '../werte/wirtschaft';
import { imBezirk } from '../werte/themen';
import { WARENLISTE, type Ware } from '../werte/waren';
import { bezirkslage, bezirkVon, essen, hausstufe, jeWohnung, setzeStufe, zaehleVolk, type Bezirkslage } from './bezirke';
import { je, klemme } from './felder';
import { kasseReicht, kassiere, kauflaune } from './haushalt';
import { monat, wohnmangel } from './kennzahlen';
import { melde } from './meldungen';
import { hilf } from './nothilfe';
import { drucke } from './presse';
import { stoss } from './stimmung';
import { strom } from './strom';
import { stadtBei } from './szenario';
import type { Buch, Gebaeude, Partie, Staat } from './typen';
import { heizen, vorratslage, vorschau } from './versorgung';
import { monatsfaktor, schritteProMonat } from './zeit';

export const leer = (): Record<Ware, number> => je(WARENLISTE, () => 0);
export const neuesBuch = (): Buch => ({ zu: leer(), ab: leer(), steuern: je(STEUERLISTE, () => 0), verkauf: 0, ausgaben: je(AUSGABENLISTE, () => 0), regionen: 0, handel: 0, einfuhr: leer(), ausfuhr: leer(), fremd: leer() });

/** Monatswechsel: essen, heizen, einkaufen, Steuern zahlen, zu- oder wegziehen. Gibt zurück, welcher Anteil der gewünschten Güter da war. */
export function monatswechsel(p: Partie, s: Staat): number {
  ernaehre(p, s);
  heize(p, s);
  const versorgt = kaufe(p, s);
  bevoelkere(p, s);
  wohne(p, s);
  warne(p, s);
  hilf(p, s);
  s.vormonat = s.buch;
  s.buch = neuesBuch();
  return versorgt;
}

/** Nimmt bis zu `bedarf` aus dem Lager und gibt den gedeckten Anteil zurück. */
function verbrauche(s: Staat, ware: Ware, bedarf: number): number {
  const da = Math.min(bedarf, s.vorrat[ware]);
  s.vorrat[ware] -= da;
  s.buch.ab[ware] += da;
  return bedarf > 0 ? da / bedarf : 1;
}
/** Not wächst mit dem fehlenden Anteil und geht in drei guten Monaten vorbei. */
function not(p: Partie, jetzt: number, gedeckt: number): number {
  if (gedeckt >= 1) return Math.max(0, jetzt - NOT.erholt);
  if (p.umfang !== 'land') return klemme(jetzt + NOT.jeMangel * (1 - gedeckt) + NOT.sockel, 0, 1);
  // In `land` passt die Not zum Mangel: Fehlt ein Zehntel, wird gemurrt. Fehlt die Hälfte, ist es bitter.
  const ziel = Math.min(1, NOT_LAND.sockel + (1 - gedeckt) * NOT_LAND.jeMangel);
  return jetzt < ziel ? Math.min(ziel, jetzt + NOT_LAND.imMonat) : Math.max(ziel, jetzt - NOT.erholt);
}
const bedarf = (p: Partie, s: Staat, w: 'nahrung' | 'kohle'): number => w === 'nahrung' ? essen(p, s) : heizen(p, s);

/** Gegessen und geheizt wird jeden Tag. So sieht man das Lager schwinden, statt dass es am Monatsende auf einen Schlag leer ist. */
export function zehre(p: Partie, s: Staat): void {
  const tag = (p.takt % schritteProMonat(p) + 1) / schritteProMonat(p);
  for (const w of ['nahrung', 'kohle'] as const) {
    if (w === 'kohle' && !WINTER.monate.includes(monat(p) % 12)) continue;
    // Wer gestern nichts bekam, holt es heute nach.
    const n = Math.min(s.vorrat[w], Math.max(0, bedarf(p, s, w) * tag - s.schon[w]));
    s.vorrat[w] -= n; s.buch.ab[w] += n; s.schon[w] += n;
  }
}
/** Schließt den Monat ab: Was noch fehlt, kommt jetzt aus dem Lager. Gibt den gedeckten Anteil zurück. */
function rechneAb(p: Partie, s: Staat, w: 'nahrung' | 'kohle'): number {
  const soll = bedarf(p, s, w), da = Math.min(soll, s.schon[w]), offen = soll - da;
  s.schon[w] = 0;
  if (offen <= 1e-6) return 1;
  return (da + offen * verbrauche(s, w, offen)) / soll;
}
const zuHause = (p: Partie, s: Staat): number => p.gebaeude[s.sitz]?.feld ?? -1;

/** In der Zeitung steht schon der kleinste Mangel. Erst wenn die Not groß wird, merkt sich die Chronik, dass sie schwer war. */
function merkeNot(p: Partie, s: Staat, art: 'hunger' | 'kaelte', vorher: number): void {
  if (s.nr !== SPIELER || vorher > VOLK.hungerSchwelle || s[art] <= VOLK.hungerSchwelle) return;
  const x = p.chronik.findLast(c => c.anlass === art);
  if (x) x.was = 'schwer';
}

function ernaehre(p: Partie, s: Staat): void {
  const vorher = s.hunger;
  s.hunger = not(p, vorher, rechneAb(p, s, 'nahrung'));
  if (!vorher && s.hunger) melde(p, s.nr, 'Die Nahrung geht aus. Dein Volk hungert und arbeitet langsamer.', 'warnung', zuHause(p, s));
  if (!vorher && s.hunger) drucke(p, s, 'hunger');
  merkeNot(p, s, 'hunger', vorher);
  if (vorher && !s.hunger) melde(p, s.nr, 'Alle sind wieder satt.', 'gut');
}

/** Von November bis Februar brennt Kohle in den Öfen. Im Frühjahr ist die Kälte vergessen. */
function heize(p: Partie, s: Staat): void {
  const vorher = s.kaelte;
  s.kaelte = not(p, vorher, istWinter(p) ? rechneAb(p, s, 'kohle') : 1);
  if (!vorher && s.kaelte) melde(p, s.nr, 'Die Kohle ist verbraucht. In den Wohnungen wird gefroren, die Stimmung kippt.', 'warnung', zuHause(p, s));
  if (!vorher && s.kaelte) drucke(p, s, 'kaelte');
  merkeNot(p, s, 'kaelte', vorher);
  if (vorher && !s.kaelte && istWinter(p)) melde(p, s.nr, 'Die Öfen brennen wieder.', 'gut');
}
/** Abgerechnet wird der Monat, der gerade zu Ende geht. */
const istWinter = (p: Partie): boolean => WINTER.monate.includes((monat(p) + 11) % 12);

/** Das Volk kauft Güter, der Staat rechnet ab. Teure Läden lassen Wünsche offen, auch wenn die Lager voll sind. */
function kaufe(p: Partie, s: Staat): number {
  const wunsch = jeWohnung(p, s.nr, 'gueter') * monatsfaktor(p), lust = kauflaune(s.steuern.verbrauch), anteil = verbrauche(s, 'gueter', wunsch * lust) * lust;
  kassiere(p, s, wunsch * anteil);
  return Math.min(1, anteil);
}

/** Nach dem ersten Wahlsieg spricht sich herum, wo es Arbeit gibt: So viele kommen im Monat je Einwohner dazu. */
export function zuzug(p: Partie, { amtszeit: a }: Staat, { stellen, kraefte }: Bezirkslage): number {
  return a ? ZUZUG.anteil * klemme((monat(p) - a.erste - ZUZUG.nach) / ZUZUG.anlauf, 0, 1) * klemme((stellen / Math.max(1, kraefte) - ZUZUG.ab) / ZUZUG.spanne, 0, 1) : 0;
}

function bevoelkere(p: Partie, s: Staat): void {
  const lage = bezirkslage(p, s.nr), eingezogen = s.bezirke.map(() => 0), mindestens = VOLK.mindestens / s.bezirke.length;
  s.bezirke.forEach((b, i) => {
    const platz = lage[i].wohnraum;
    if (p.umfang === 'land') b.suchende += VOLK.suchendeFest + b.einwohner * VOLK.suchendeAnteil;
    if (s.amtszeit) b.suchende += b.einwohner * zuzug(p, s, lage[i]);
    if (s.hunger > VOLK.hungerSchwelle) b.einwohner -= b.einwohner * VOLK.abwanderung * s.hunger;
    else if (b.einwohner < platz) {
      // Wer im Bezirk eine Wohnung sucht, zieht sofort ein. Danach füllt sich der Rest langsam durch Zuzug.
      const ein = Math.min(platz - b.einwohner, b.suchende);
      b.suchende -= ein;
      eingezogen[i] = ein / (b.einwohner + ein) * 100;
      b.einwohner = ein ? b.einwohner + ein : Math.min(platz, b.einwohner + VOLK.zuzugFest + b.einwohner * VOLK.zuzugAnteil);
    } else if (b.einwohner > platz) {
      // Ohne Dach über dem Kopf: In `land` bleiben die Menschen und suchen, sonst ziehen sie nach und nach fort.
      const aus = p.umfang === 'land' ? b.einwohner - platz : Math.min(b.einwohner - platz, 1.5);
      b.einwohner -= aus;
      if (p.umfang === 'land') b.suchende += aus;
    }
    b.einwohner = Math.max(Math.min(mindestens, platz), b.einwohner);
  });
  zaehleVolk(s);
  if (s.amtszeit) eingezogen.forEach((n, i) => { if (n) stoss(s, NEUBAU.grund, je(GRUPPENLISTE, g => n * (NEUBAU.freude[g] ?? 0)), [i]); });
}

/* ---------- Lebensstandard ---------- */

/** Zählt gute und schlechte Monate. Stimmt weder das eine noch das andere, beruhigt sich der Zähler. */
const zaehle = (guete: number, gut: boolean, schlecht: boolean): number => gut ? Math.max(0, guete) + 1 : schlecht ? Math.min(0, guete) - 1 : guete - Math.sign(guete);

/** Häuser steigen nach guten Monaten auf und fallen nach schlechten zurück, je Bezirk höchstens eines im Monat. */
function wohne(p: Partie, s: Staat): void {
  const { deckung } = strom(p, s.nr), hoechste = WOHNEN.stufen.length;
  const gut = WOHNEN.stufen.map((_, i) => i + 1 < hoechste && !wohnmangel(s, deckung, i + 2)), schlecht = WOHNEN.stufen.map((_, i) => i > 0 && !!wohnmangel(s, deckung, i + 1, true));
  if (s.kern) {
    // Bots zählen im Durchschnitt: Ein Haus mehr auf der nächsten Stufe hebt ihn um 1 durch die Zahl der Häuser.
    const k = s.kern, st = Math.floor(k.stufe), je = 1 / Math.max(1, k.haeuser.wohnhaus);
    k.guete = zaehle(k.guete, k.haeuser.wohnhaus > 0 && gut[st - 1], k.stufe > 1 && schlecht[Math.ceil(k.stufe) - 1]);
    if (k.guete >= WOHNEN.aufstiegNach) setzeStufe(k, Math.min(st + 1, k.stufe + je));
    else if (k.guete <= -WOHNEN.abstiegNach) setzeStufe(k, k.stufe - je);
    return;
  }
  const auf: (Gebaeude | undefined)[] = [], ab: (Gebaeude | undefined)[] = [];
  for (const g of Object.values(p.gebaeude)) {
    if (g.staat !== s.nr || g.typ !== 'wohnhaus' || g.bau) continue;
    const st = (g.stufe ?? 1) - 1, b = bezirkVon(p, g.feld);
    g.guete = zaehle(g.guete ?? 0, gut[st], schlecht[st]);
    // Zuerst werden die einfachsten Häuser besser, und zuerst verfallen die besten.
    if (g.guete >= WOHNEN.aufstiegNach && (g.stufe ?? 1) < (auf[b]?.stufe ?? 9)) auf[b] = g;
    if (g.guete <= -WOHNEN.abstiegNach && (g.stufe ?? 1) > (ab[b]?.stufe ?? 0)) ab[b] = g;
  }
  for (const [liste, um] of [[auf, 1], [ab, -1]] as const) for (const g of reihe(p, liste, um)) {
    const b = bezirkVon(p, g.feld);
    g.stufe = (g.stufe ?? 1) + um;
    g.guete = 0;
    const wo = s.bezirke.length > 1 ? ` ${imBezirk(s.bezirke[b].name)}` : '';
    // Gefeiert wird das erste Haus einer Stufe in jedem Bezirk, in der Zeitung nur das erste im Land. Verfall steht höchstens alle halbe Jahre da, immer mit Grund.
    const { name } = hausstufe(g), ort = p.umfang === 'land' ? `In ${stadtBei(p, g.feld)}` : `Im Land${wo}`;
    if (um > 0) {
      const gleiche = Object.values(p.gebaeude).filter(x => x !== g && x.staat === s.nr && (x.stufe ?? 1) >= g.stufe!);
      if (!gleiche.some(x => bezirkVon(p, x.feld) === b)) melde(p, s.nr, `${ort} wird ${g.stufe === 2 ? 'aus einer Notwohnung ein Siedlungshaus' : 'aus einem Siedlungshaus ein gutes Wohnhaus'}. Das erste${wo}, und es passen mehr Menschen hinein.`, 'gut', g.feld);
      if (!gleiche.length) drucke(p, s, g.stufe === 2 ? 'stufe2' : 'stufe3', b);
    } else if (ruhig(p, s, 'gueter', 6)) melde(p, s.nr, `${ort} verfällt ein Haus und ist nur noch ${g.stufe === 1 ? 'eine' : 'ein'} ${name}. Es ${wohnmangel(s, deckung, g.stufe + 1, true) ?? 'fehlt an der Versorgung'}.`, 'warnung', g.feld);
  }
}

/** Welche Häuser jetzt an der Reihe sind. In `land` nur wenige im Monat: beim Ausbau zuerst dort, wo die meisten in Notwohnungen leben. */
function reihe(p: Partie, liste: readonly (Gebaeude | undefined)[], um: number): Gebaeude[] {
  const da = liste.filter(g => g !== undefined);
  if (p.umfang !== 'land') return da;
  const einfach = (g: Gebaeude): number => Object.values(p.gebaeude).filter(x => x.typ === 'wohnhaus' && !x.bau && (x.stufe ?? 1) === 1 && bezirkVon(p, x.feld) === bezirkVon(p, g.feld)).length;
  return da.sort((x, y) => um * ((x.stufe ?? 1) - (y.stufe ?? 1)) || einfach(y) - einfach(x) || x.nr - y.nr).slice(0, WOHNEN.imMonat);
}

/* ---------- Warnungen, solange noch Zeit ist ---------- */

/** Darf wieder gewarnt werden? Merkt sich dann den Monat. */
function ruhig(p: Partie, s: Staat, w: Ware | 'geld', pause: number): boolean {
  if ((s.gewarnt[w] ?? -99) + pause > monat(p)) return false;
  s.gewarnt[w] = monat(p);
  return true;
}

/** Dieselbe Rechnung wie die Ampel */
function warne(p: Partie, s: Staat): void {
  if (s.kern) return;
  const leer = kasseReicht(p, s, s.buch), kostet = GESETZLISTE.some(g => gesetzwerte(g).stufen[s.politik.gesetze[g]].kosten);
  if (leer !== null && leer < HAUSHALT.warnungAb && ruhig(p, s, 'geld', 6)) melde(p, s.nr, `${leer < 1 ? 'Die Kasse ist im nächsten Monat leer.' : 'Die Kasse ist in zwei Monaten leer.'} ${kostet ? 'Dann ruhen die Gesetze, die Geld kosten.' : 'Dann kannst du nichts mehr bauen.'}`, 'warnung');
  const v = vorschau(p, s.nr), { zustand, ware, text } = vorratslage(p, s, v);
  if (zustand === 'gut' || s.hunger || s.kaelte) return;
  if (ware === 'kohle' && v.winter > 1 && ruhig(p, s, 'kohle', 2)) melde(p, s.nr, `${text} Eine Zeche oder der Handel hilft.`, 'warnung', zuHause(p, s));
  if (ware === 'nahrung' && ruhig(p, s, 'nahrung', 6)) melde(p, s.nr, `${text} Schau nach Höfen, Mühle und Bäckerei.`, 'warnung', zuHause(p, s));
}
