import { RAT } from '../werte/bots';
import { ereigniswerte } from '../werte/ereignisse';
import { VERTRAG } from '../werte/handel';
import { GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE } from '../werte/politik';
import { WAREN, WARENLISTE, type Ware } from '../werte/waren';
import { ZIELE } from '../werte/ziele';
import { bilanz } from './bilanz';
import { wahlProblem, wahlwert } from './ereignisse';
import { beziehung, bewerteVertrag, vertraegeVon, vertragProblem, vertragsfluss, weltstaaten } from './handel';
import { monat } from './kennzahlen';
import { haltungen, noetig } from './politik';
import { zielauswahl } from './rang';
import { charakterVon, handelsrat, rat, type Vorschlag } from './rat';
import { fehltDafuer } from './regionen';
import type { Aktion, Ergebnis, Partie, Staat } from './typen';

/**
 * Einmal im Monat denkt jeder Bot nach: Lage, Ziel, Plan, Umsetzung.
 * Er verändert die Partie nur über `tue`, also über dieselben Aktionen und Prüfungen wie der Spieler.
 */
export type Tue = (a: Aktion, grund?: string) => Ergebnis;

export function botMonat(p: Partie, s: Staat, tue: Tue): void {
  entscheideEreignis(s, tue);
  if (!s.ziel && monat(p) >= s.zielAb) waehleStaatsziel(p, s, tue);
  const offen = baue(p, s, tue), regeln = handelsrat(p, s.nr, offen ?? undefined);
  for (const w of WARENLISTE) tue({ art: 'handelsregel', ware: w, regel: regeln[w] });
  if ((monat(p) + s.nr) % RAT.vertragAlle === 0) sucheVertrag(p, s, tue);
  if ((monat(p) + s.nr * 2) % 4 === 0) regiere(p, s, tue);
}

function merke(p: Partie, s: Staat, text: string): void {
  s.taten.push({ monat: monat(p), text });
  if (s.taten.length > 8) s.taten.shift();
}

/* ---------- Bauen ---------- */

/** Baut, was sich lohnt und bezahlbar ist. Gibt zurück, worauf der Bot gerade spart. */
function baue(p: Partie, s: Staat, tue: Tue): Vorschlag | null {
  const { reserve } = charakterVon(s);
  for (let i = 0; i < RAT.jeMonat; i++) {
    const liste = rat(p, s.nr).map(v => ({ ...v, wert: v.wert * zielhilfe(s, v.aktion) })).sort((a, b) => Number(b.dringend) - Number(a.dringend) || b.wert - a.wert);
    const best = liste[0];
    if (!best) return null;
    // Wer lange auf dasselbe spart, greift schließlich die Rücklage an.
    const wartet = s.plan?.text === best.text ? monat(p) - s.plan.seit : 0, ruecklage = Math.max(0, Math.min(60, reserve * Math.max(2, s.vormonat.unterhalt)) - wartet * 6);
    const geht = (v: Vorschlag) => !fehltDafuer(s, v.kosten, v.geld + (v.dringend ? 0 : ruecklage));
    const wahl = liste.find(v => (v.dringend || v.wert >= best.wert * RAT.fastSoGut) && geht(v));
    if (!wahl || !tue(wahl.aktion).ok) {
      if (s.plan?.text !== best.text) s.plan = { text: best.text, grund: best.grund, seit: monat(p) };
      return best;
    }
    s.plan = { text: wahl.text, grund: wahl.grund, seit: monat(p) };
    merke(p, s, `${wahl.text}. ${wahl.grund}`);
  }
  return null;
}

/** Vorhaben, die dem eigenen Staatsziel dienen, zählen mehr. */
function zielhilfe(s: Staat, a: Aktion): number {
  const z = s.ziel?.was;
  if (!z) return 1;
  if (a.art === 'projekt') return (z === 'schienen' && (a.was === 'bahn' || a.was === 'strasse')) || (z === 'strassen' && a.was === 'strasse') || (z === 'schulen' && a.was === 'schule') || (z === 'aufstieg' && (a.was === 'stufe' || a.was === 'strasse')) || (z === 'licht' && ['kohle', 'wasser', 'oel'].includes(a.was)) ? 1.8 : 1;
  if (a.art === 'kernbau') return (z === 'gueter' && (a.typ === 'fabrik' || a.typ === 'stahlwerk')) || (z === 'volk' && a.typ === 'wohnhaus') || (z === 'licht' && a.typ.includes('kraftwerk')) ? 1.5 : 1;
  return 1;
}

function waehleStaatsziel(p: Partie, s: Staat, tue: Tue): void {
  const c = charakterVon(s), neigung = { schienen: c.bahn, strassen: c.strasse, schulen: c.schule, licht: c.kraftwerk * 0.8, export: c.hafen, aufstieg: 1.1, gueter: 1, volk: 0.9 };
  const wahl = zielauswahl(p, s).sort((a, b) => neigung[b] - neigung[a])[0];
  if (wahl && tue({ art: 'staatsziel', was: wahl }).ok) merke(p, s, `Neues Staatsziel: ${ZIELE[wahl].titel}.`);
}

function entscheideEreignis(s: Staat, tue: Tue): void {
  if (!s.ereignis) return;
  const { wahlen } = ereigniswerte(s.ereignis.art), { reserve } = charakterVon(s);
  const beste = wahlen.map((w, i) => ({ i, w })).filter(x => !wahlProblem(s, x.w)).sort((a, b) => wahlwert(s, b.w, reserve) - wahlwert(s, a.w, reserve))[0];
  if (beste) tue({ art: 'entscheide', wahl: beste.i });
}

/* ---------- Verträge ---------- */

/** Dauerhafter Überschuss sucht dauerhaften Mangel, und umgekehrt. */
function sucheVertrag(p: Partie, s: Staat, tue: Tue): void {
  if (vertraegeVon(p, s.nr).length >= VERTRAG.jeStaat) return;
  const b = bilanz(p, s.nr), fluss = (w: Ware) => b.zu[w] - b.ab[w] + vertragsfluss(p, s.nr, w), fremd = new Map<number, ReturnType<typeof bilanz>>();
  const moeglich: { wert: number; a: Aktion & { art: 'vertrag' }; grund: string }[] = [];
  for (const x of weltstaaten(p)) {
    if (x === s || beziehung(p, s.nr, x.nr) < 0 || (!x.kern && monat(p) < s.angebotAb)) continue;
    if (!fremd.has(x.nr)) fremd.set(x.nr, bilanz(p, x.nr));
    const f = fremd.get(x.nr)!;
    for (const ware of WARENLISTE) {
      const hier = fluss(ware), dort = f.zu[ware] - f.ab[ware] + vertragsfluss(p, x.nr, ware), verkaufen = hier > 0, menge = Math.floor(Math.min(8, verkaufen ? Math.min(hier, -dort) : Math.min(-hier, dort)));
      if (menge < 1) continue;
      const preis = Math.round(p.markt[ware].preis * (verkaufen ? 1 : 1.02) * 100) / 100, a = { art: 'vertrag', mit: x.nr, richtung: verkaufen ? 'verkaufen' : 'kaufen', ware, menge, preis } as const;
      const v = { von: verkaufen ? s.nr : x.nr, an: verkaufen ? x.nr : s.nr, ware, menge, preis };
      if (vertragProblem(p, v) || !bewerteVertrag(p, s.nr, v).ja || (x.kern && !bewerteVertrag(p, x.nr, v).ja)) continue;
      moeglich.push({ wert: menge * preis * (1 + beziehung(p, s.nr, x.nr) / 100), a, grund: verkaufen ? `Wir haben ${WAREN[ware].name} übrig, euch fehlt es.` : `Uns fehlt ${WAREN[ware].name}, ihr habt genug davon.` });
    }
  }
  const beste = moeglich.sort((a, b) => b.wert - a.wert || a.a.mit - b.a.mit)[0];
  if (!beste || !tue(beste.a, beste.grund).ok) return;
  const { mit, ware, menge, richtung } = beste.a, partner = p.staaten[mit];
  if (!partner.kern) s.angebotAb = monat(p) + VERTRAG.ruhe;
  else merke(p, s, `Vertrag mit ${partner.profil.name}: ${menge} ${WAREN[ware].name} im Monat ${richtung === 'verkaufen' ? 'liefern' : 'kaufen'}.`);
}

/* ---------- Politik ---------- */

/** Bringt ein Gesetz ein, das ankommt und eine Mehrheit hat. */
function regiere(p: Partie, s: Staat, tue: Tue): void {
  const q = s.politik;
  if (q.antrag) return;
  const { gesetze } = charakterVon(s), mutig = q.zustimmung > RAT.gesinnungAb;
  let best: { a: Aktion; wert: number; text: string } | null = null;
  for (const gesetz of GESETZLISTE) {
    const { stufen, name } = gesetzwerte(gesetz), alt = stufen[q.gesetze[gesetz]];
    stufen.forEach((neu, stufe) => {
      if (neu === alt || (q.gesperrt[gesetz] ?? 0) > monat(p)) return;
      const laune = GRUPPENLISTE.reduce((n, g) => n + ((neu.stimmung[g] ?? 0) - (alt.stimmung[g] ?? 0)) * GRUPPEN[g].anteil, 0);
      const arbeit = ((neu.tempo?.alle ?? 0) - (alt.tempo?.alle ?? 0)) * 20, geld = ((neu.steuersatz ?? 0) - (alt.steuersatz ?? 0)) * 30 - ((neu.kosten ?? 0) - (alt.kosten ?? 0)) * 22;
      // Ein sicherer Regierungschef macht Politik nach seiner Art, ein wackliger nach der Stimmung.
      const passt = !mutig || gesetze[gesetz] === undefined ? 0 : stufe === gesetze[gesetz] ? RAT.gesinnung : q.gesetze[gesetz] === gesetze[gesetz] ? -RAT.gesinnung * 2 : 0;
      const wert = laune * (q.zustimmung < 50 ? 1.6 : mutig ? 0.6 : 1) + arbeit + geld * (s.geld < 60 ? 1.5 : 0.8) + passt;
      if (wert > 1 && (!best || wert > best.wert) && haltungen(p, s, gesetz, stufe).reduce((n, h) => n + h.ja, 0) >= noetig(gesetz)) best = { a: { art: 'antrag', gesetz, stufe }, wert, text: `${name}: ${neu.name}` };
    });
  }
  const b = best as { a: Aktion; text: string } | null;
  if (b && tue(b.a).ok) merke(p, s, `Bringt ein Gesetz ein. ${b.text}.`);
}
