import { EREIGNISREGEL, ereigniswerte, type Ereignisart, type Folgen } from '../werte/ereignisse';
import { AKTENREGEL, aktenamt, BLICK, ministerwerte, REGLER, RUECKLAGE, WERTNAMEN, type Amt, type Richtlinie } from '../werte/kabinett';
import { satz, zitat } from '../werte/themen';
import { entscheide, kostenProblem, wahlwert } from './ereignisse';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { kriegszeit } from './krieg';
import { istThema, themenplan } from './themen';
import { besetzte, istSitzung, ministerVon, nameVon, ruecklage, sitzungOffen, sitzungsart, trageEin, vertretungen, type Fuersprache } from './treue';
import type { Ergebnis, Partie, Staat } from './typen';

/* Welche Akte dir gehört und welche ein Minister beantwortet. Beantwortet wird sie mit derselben Regel und denselben Folgen wie von dir. */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const LEER = 'Der Stuhl ist leer. Das musst du selbst entscheiden.';

/** Das Amt, das für eine Akte zuständig ist. null: Sie gehört immer dir. */
const amtFuer = (art: Ereignisart): Amt | null => aktenamt(art)?.amt ?? null;

const gilt = (s: Staat, r: Richtlinie): boolean => besetzte(s).some(b => b.x.richtlinien.includes(r));
/** Was in der Kasse bleiben soll, gibt auch für eine Akte niemand aus. */
const bleibt = (s: Staat): number => Math.max(ruecklage(s, true), gilt(s, 'ruecklage') ? RUECKLAGE.richtlinie : 0);

/** Was eine Antwort in der Kasse macht. `genau`: Auch was sie erst Monat für Monat kostet, zählt. Ins Buch kommt das ab dem ersten Wahlsieg. */
function geldsatz({ geld = 0, laufend }: Folgen, genau: boolean): string {
  const g = geld || (genau ? laufend?.geld ?? 0 : 0);
  return g < 0 ? 'Das ist das Geld wert.' : g ? 'Das bringt Geld in die Kasse.' : 'Das kostet kein Geld.';
}

/** Wie jemand die Antworten sieht, die beste zuerst. Nur was heute geht. Reine Abfrage */
export function reihung(s: Staat, art: Ereignisart, amt: Amt, genau = !!s.amtszeit): { nr: number; wert: number; weil: string }[] {
  const x = ministerVon(s, amt)!, w = ministerwerte(x.wer), haltung = aktenamt(art)?.haltung ?? [], sparsam = w.werte.includes('sparsamkeit');
  const blick = { geld: sparsam ? BLICK.geld : 1, lager: w.lager, dauer: w.koennen >= BLICK.dauerAb, nachspiel: w.koennen >= BLICK.nachspielAb };
  const alle = ereigniswerte(art).wahlen.map((wahl, nr) => ({ nr, wahl, t: haltung[nr] ?? null })).filter(y => !kostenProblem(s, y.wahl));
  // Harte Hand und tiefe Taschen fallen weg, solange es etwas anderes gibt.
  const sieb = (liste: typeof alle, geht: (y: (typeof alle)[number]) => boolean) => { const rest = liste.filter(geht); return rest.length ? rest : liste; };
  const hat = (r: Richtlinie) => gilt(s, r), geld = (y: (typeof alle)[number]) => y.wahl.folgen.geld ?? 0;
  const ohnePolizei = hat('ohnePolizei') ? sieb(alle, y => y.t !== 'ordnung') : alle, bezahlbar = w.geheimnis.art === 'igel' ? sieb(ohnePolizei, y => geld(y) >= -BLICK.igel) : ohnePolizei;
  return sieb(bezahlbar, y => geld(y) >= 0 || s.geld + geld(y) >= bleibt(s)).map(({ nr, wahl, t }) => {
    const passt = !!t && w.werte.includes(t);
    return { nr, wert: wahlwert(s, wahl, 2, blick) + (passt ? BLICK.haltung[w.koennen] : 0), weil: passt ? `Das passt zu ${WERTNAMEN[t]}.` : geldsatz(wahl.folgen, genau) };
  }).sort((a, b) => b.wert - a.wert || a.nr - b.nr);
}

/** Was der zuständige Minister zur offenen Akte rät. null bei leerem Stuhl, bei deinen eigenen Schnapsideen, bei der Armee und in der Sitzung, dort redet jeder selbst */
export function aktenrat(s: Staat): { amt: Amt; wahl: number; weil: string } | null {
  const art = s.ereignis?.art, amt = art && art !== 'armee' && !istSitzung(s) ? amtFuer(art) : null, [erste] = amt && ministerVon(s, amt) ? reihung(s, art!, amt, true) : [];
  return erste ? { amt: amt!, wahl: erste.nr, weil: erste.weil } : null;
}

/** Wer zur offenen Akte was geraten hat: in der Sitzung jeder am Tisch, sonst der zuständige Minister. Reine Abfrage */
export function fuersprache(s: Staat): Fuersprache {
  const rat = aktenrat(s);
  return istSitzung(s) ? { tagt: true, liste: vertretungen(s) } : { tagt: false, liste: rat ? [{ amt: rat.amt, wahl: rat.wahl, auch: [] }] : [] };
}

/** Warum heute nicht geht, was du bei dieser Akte schon einmal geantwortet hast, oder null */
function hindert(s: Staat, art: Ereignisart, nr: number): string | null {
  const wahl = ereigniswerte(art).wahlen[nr], geld = wahl.folgen.geld ?? 0;
  return kostenProblem(s, wahl) ?? (gilt(s, 'ohnePolizei') && aktenamt(art)?.haltung[nr] === 'ordnung' ? 'Die Polizei soll zu Hause bleiben.' : geld < 0 && s.geld + geld < bleibt(s) ? 'Die Rücklage soll bleiben.' : null);
}
/** Der Minister beantwortet die offene Akte. `sechste`: Eigentlich hätte sie zu dir gehört, aber deine Plätze waren voll. `meine`: So hast du sie selbst schon beantwortet, und so macht er es wieder, wenn es geht. */
function beantworte(p: Partie, s: Staat, amt: Amt, sechste = false, meine?: number): Ergebnis {
  const { art } = s.ereignis!, [rat] = reihung(s, art, amt), w = ereigniswerte(art), problem = meine === undefined ? null : hindert(s, art, meine), wieder = meine !== undefined && !problem;
  if (!rat && !wieder) return nein('Dafür reicht gerade nichts, was wir haben.');
  const nr = wieder ? meine : rat.nr, e = entscheide(p, s, nr, amt);
  if (!e.ok) return e;
  const antwort = zitat(w.wahlen[nr].name);
  trageEin(p, s, amt, { art: 'akte', text: `Bei ${zitat(w.titel)} entschieden: ${antwort}${wieder ? ', wie du beim letzten Mal' : ''}.${problem && meine !== nr ? ` ${zitat(w.wahlen[meine!].name)} ging diesmal nicht. ${problem}` : ''}`, grund: wieder ? 'Das war deine letzte Antwort.' : rat.weil, akte: { art, wahl: nr, ...(sechste && { sechste }) } });
  melde(p, s.nr, `${satz(w.titel)} ${nameVon(ministerVon(s, amt)!)} hat entschieden: ${antwort}${wieder ? ', wie du beim letzten Mal' : ''}.`, 'info');
  return e;
}

/** Wie viele Plätze bis zur Obergrenze im Monat `da` noch frei sind. Einer davon gehört der Sitzung, solange sie aussteht. Nach dem ersten Wahlsieg zählt die Amtszeit statt der letzten Monate, und im Krieg kommt nichts dazu. */
export function freiePlaetze(p: Partie, s: Staat, da: number): number {
  const k = s.kabinett!;
  if (s.amtszeit) return kriegszeit(p) ? 0 : REGLER[k.mitreden].dazu - s.amtszeit.akten;
  return REGLER[k.mitreden].akten - k.akten.filter(x => da - x < AKTENREGEL.fenster).length - (sitzungOffen(s) ? 1 : 0);
}

/** Entscheidet bei der Ankündigung, wem die Akte gehört. Ernstes wartet einmal, damit es Platz bekommt. Die großen Fragen und die Sitzung gehören immer dir, und was du schon einmal beantwortet hast, fragt niemand zweimal. */
function teileZu(p: Partie, s: Staat): void {
  const k = s.kabinett!, n = s.naht!, a = aktenamt(n.art), x = a && ministerVon(s, a.amt), regler = REGLER[k.mitreden], deine = istThema(n.art) || n.art === sitzungsart(s) && sitzungOffen(s);
  const minister = a && x?.abgabe === 'machDu' && k.mitreden !== 'viel' ? a.amt : null;
  k.akte = { art: n.art, an: 'dir' };
  if (!minister || deine) return;
  if (s.amtszeit?.antworten[n.art] !== undefined) { k.akte.an = minister; return; }
  const frei = freiePlaetze(p, s, n.ab);
  if (a!.klasse === 'A' && frei > 0) {
    // Über den Monat hinaus, in dem eine große Frage dran ist, wartet nichts.
    const ab = Math.max(n.ab, Math.min(n.ab + AKTENREGEL.verschieben, k.letzte + regler.abstand, themenplan(p, s)?.ab ?? Infinity));
    if (ab > n.ab) { n.ab = ab; k.akte.verschoben = true; }
  // Der letzte freie Platz bleibt für Ernstes.
  } else if (a!.klasse !== 'B' || !regler.persoenlich || frei < 2 || n.ab - k.letzte < regler.abstand) k.akte.an = minister;
}

/** Vor `ereignisMonat`: Wer wenig entscheiden will, bei dem gilt nach der Frist der Rat des Ministers und nicht „Es bleibt, wie es ist“. Eine große Frage beantwortet niemand für dich. */
export function fristMonat(p: Partie, s: Staat): void {
  const rat = s.kabinett?.mitreden === 'wenig' && s.ereignis && !istThema(s.ereignis.art) && monat(p) >= s.ereignis.bis ? aktenrat(s) : null;
  if (rat) beantworte(p, s, rat.amt);
}
/** Direkt nach `ereignisMonat`: Eingetroffenes zählen oder vom Minister beantworten lassen, Angekündigtes zuteilen */
export function aktenMonat(p: Partie, s: Staat): void {
  const k = s.kabinett, m = monat(p), e = s.ereignis;
  if (!k) return;
  k.akten = k.akten.filter(x => m - x < AKTENREGEL.fenster);
  if (e && e.bis === m + EREIGNISREGEL.land.bedenkzeit) {
    const akte = k.akte?.art === e.art ? k.akte : null, amt = amtFuer(e.art), x = amt && ministerVon(s, amt);
    // Den Lohnstreit gibt es einmal, auch wenn du ihn abgegeben hast.
    if (e.art === sitzungsart(s) && sitzungOffen(s)) k.sitzung = m;
    const meine = s.amtszeit?.antworten[e.art];
    if (akte && akte.an !== 'dir' && ministerVon(s, akte.an)) beantworte(p, s, akte.an, !akte.selbst && meine === undefined && aktenamt(e.art)?.klasse === 'A', meine);
    if (s.ereignis) {
      // Nach dem ersten Wahlsieg zählt auch, was vor einem leeren Stuhl liegen bleibt.
      if (s.amtszeit && !akte?.selbst && !istThema(e.art) && aktenamt(e.art)?.klasse !== 'C' && (!x || x.abgabe === 'machDu')) s.amtszeit.akten++;
      // Was du ohnehin selbst machst oder an dich gezogen hast, zählt nicht auf die Obergrenze, hält aber Abstand zur nächsten.
      if (k.sitzung === m || !akte?.selbst && x?.abgabe === 'machDu' && k.mitreden !== 'viel') k.akten.push(m);
      k.letzte = m;
    }
    k.akte = null;
  }
  if (!s.naht) k.akte = null; else if (k.akte?.art !== s.naht.art) teileZu(p, s);
}

/** Zieht die angekündigte Akte an dich oder gibt die offene oder angekündigte ab. Kostet nichts und ändert keine Treue. */
export function verteileAkte(p: Partie, s: Staat, an: 'dir' | 'minister'): Ergebnis {
  const k = s.kabinett, offen = an === 'minister' && s.ereignis, art = offen ? offen.art : s.naht?.art;
  if (!k || !art) return nein('Darüber ist schon entschieden.');
  const amt = amtFuer(art);
  if (!amt) return nein('Die hast du dir selbst eingebrockt.');
  if (istThema(art)) return nein('Das ist deine Frage. Die nimmt dir keiner ab.');
  if (!ministerVon(s, amt)) return nein(LEER);
  if (offen) return beantworte(p, s, amt);
  k.akte = { art, an: an === 'dir' ? an : amt, selbst: true };
  return { ok: true };
}
