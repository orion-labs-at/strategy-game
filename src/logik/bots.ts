import { RAT } from '../werte/bots';
import { ereigniswerte } from '../werte/ereignisse';
import { VERTRAG } from '../werte/handel';
import { BESUCH, GESETZLISTE, gesetzwerte, GRUPPENLISTE, WAHL } from '../werte/politik';
import { STEUERLISTE, STEUERREGEL, steuerwerte, type Steuer } from '../werte/steuern';
import { WAREN, WARENLISTE, type Ware } from '../werte/waren';
import { ZIELE, type Zielart } from '../werte/ziele';
import { bilanz } from './bilanz';
import { kostenProblem, wahlwert } from './ereignisse';
import { beziehung, bewerteVertrag, vertraegeVon, vertragProblem, vertragsfluss, weltstaaten } from './handel';
import { ausgabensumme, saldo, steuerfolgen, steuerProblem } from './haushalt';
import { monat } from './kennzahlen';
import { haltungen, noetig } from './politik';
import { zielauswahl } from './rang';
import { charakterVon, handelsrat, rat, type Vorschlag } from './rat';
import { fehltDafuer } from './regionen';
import { landesanteil } from './stimmung';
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
  if ((monat(p) + s.nr) % 3 === 0) besteure(p, s, tue);
  wirb(p, s, tue);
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
    const wartet = s.plan?.text === best.text ? monat(p) - s.plan.seit : 0, ruecklage = Math.max(0, Math.min(60, reserve * Math.max(2, ausgabensumme(s.vormonat, true))) - wartet * 6);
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
  const c = charakterVon(s), neigung: Partial<Record<Zielart, number>> = { schienen: c.bahn, strassen: c.strasse, schulen: c.schule, licht: c.kraftwerk * 0.8, export: c.hafen, aufstieg: 1.1, gueter: 1, volk: 0.9 };
  const wahl = zielauswahl(p, s).sort((a, b) => (neigung[b] ?? 0) - (neigung[a] ?? 0))[0];
  if (wahl && tue({ art: 'staatsziel', was: wahl }).ok) merke(p, s, `Neues Staatsziel: ${ZIELE[wahl].titel}.`);
}

function entscheideEreignis(s: Staat, tue: Tue): void {
  if (!s.ereignis) return;
  const { wahlen } = ereigniswerte(s.ereignis.art), { reserve } = charakterVon(s);
  const beste = wahlen.map((w, i) => ({ i, w })).filter(x => !kostenProblem(s, x.w)).sort((a, b) => wahlwert(s, b.w, reserve) - wahlwert(s, a.w, reserve))[0];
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
  const { gesetze } = charakterVon(s), mutig = q.zustimmung > RAT.gesinnungAb, uebrig = saldo(s.vormonat) / s.einwohner;
  let best: { a: Aktion; wert: number; text: string } | null = null;
  for (const gesetz of GESETZLISTE) {
    const { stufen, name } = gesetzwerte(gesetz), alt = stufen[q.gesetze[gesetz]];
    stufen.forEach((neu, stufe) => {
      if (neu === alt || (q.gesperrt[gesetz] ?? 0) > monat(p)) return;
      const laune = GRUPPENLISTE.reduce((n, g) => n + ((neu.stimmung[g] ?? 0) - (alt.stimmung[g] ?? 0)) * landesanteil(s, g), 0);
      const tempo = (was: 'alle' | 'hoefe' | 'industrie') => (neu.tempo?.[was] ?? 0) - (alt.tempo?.[was] ?? 0), arbeit = tempo('alle') * 30 + tempo('industrie') * 20 + tempo('hoefe') * 5, kosten = (neu.kosten ?? 0) - (alt.kosten ?? 0);
      // Was die Kasse nicht hergibt, zählt mehrfach. Reicht es schon jetzt nicht, kommen teure Gesetze wieder weg.
      const eng = (x: number) => Math.max(0, RAT.polsterJeKopf - x), geld = ((neu.wohnhaus ?? 0) - (alt.wohnhaus ?? 0)) * 4 - kosten * 22 - (eng(uebrig - kosten) - eng(uebrig)) * 160;
      // Wer sicher im Amt sitzt, macht Politik nach seiner Art, wer wackelt, nach der Stimmung.
      const passt = !mutig || gesetze[gesetz] === undefined ? 0 : stufe === gesetze[gesetz] ? RAT.gesinnung : q.gesetze[gesetz] === gesetze[gesetz] ? -RAT.gesinnung * 2 : 0;
      const wert = laune * (q.zustimmung < 50 ? 1.6 : mutig ? 0.6 : 1) + arbeit + geld * (s.geld < 60 ? 1.5 : 0.8) + passt;
      if (wert > 1 && (!best || wert > best.wert) && haltungen(p, s, gesetz, stufe).reduce((n, h) => n + h.ja, 0) >= noetig(gesetz)) best = { a: { art: 'antrag', gesetz, stufe }, wert, text: `${name}: ${neu.name}` };
    });
  }
  const b = best as { a: Aktion; text: string } | null;
  if (b && tue(b.a).ok) merke(p, s, `Bringt ein Gesetz ein. ${b.text}.`);
}

/** Dreht höchstens an einer Steuer: Die Kasse muss stimmen, das Volk auch. Steht beides gut, geht es zurück zum Üblichen. */
function besteure(p: Partie, s: Staat, tue: Tue): void {
  const { zustimmung, wahl } = s.politik, kopf = Math.max(1, s.einwohner), uebrig = saldo(s.vormonat) / kopf, vorWahl = wahl - monat(p) <= WAHL.wahlkampf;
  // Was ein Geld mehr im Monat und was ein Punkt Zustimmung gerade wert ist
  const kasse = s.geld > 600 ? 0.15 : uebrig < 0 ? 2.2 : uebrig < RAT.polsterJeKopf || s.geld < 60 ? 1 : 0.35, laune = (zustimmung < 48 ? 6 : zustimmung < 55 ? 3.5 : 1.8) * (vorWahl ? 1.5 : 1);
  let best: { was: Steuer; satz: number; wert: number } | null = null;
  for (const was of STEUERLISTE) for (const um of [-STEUERREGEL.schritt, STEUERREGEL.schritt]) {
    const satz = s.steuern[was] + um;
    if (steuerProblem(p, s, was, satz)) continue;
    const f = steuerfolgen(p, s.nr, was, satz), leute = f.gruppen.reduce((n, x) => n + (x.dauerhaft + x.sofort * 0.3) * landesanteil(s, x.gruppe), 0);
    // Weit weg vom Üblichen wird es ungemütlich, dorthin zurück geht man gern.
    const abstand = Math.abs(satz - steuerwerte(was).ueblich) - Math.abs(s.steuern[was] - steuerwerte(was).ueblich);
    const wert = (f.einnahme - f.jetzt) / kopf * 100 * kasse + leute * laune / 3 + f.industrie * 40 - abstand * 0.12;
    if (wert > 1 && (!best || wert > best.wert)) best = { was, satz, wert };
  }
  const b = best as { was: Steuer; satz: number } | null, vorher = b && s.steuern[b.was];
  if (b && tue({ art: 'steuer', was: b.was, satz: b.satz }).ok) merke(p, s, `${b.satz > vorher! ? 'Erhöht' : 'Senkt'} die ${steuerwerte(b.was).name} auf ${b.satz} %.`);
}

/** Kurz vor einer knappen Wahl fährt auch ein Bot durchs Land. */
function wirb(p: Partie, s: Staat, tue: Tue): void {
  if (s.politik.wahl - monat(p) > 2 || s.politik.zustimmung > 53 || s.geld < BESUCH.kosten * 2.5) return;
  if (tue({ art: 'besuch', bezirk: 0 }).ok) merke(p, s, 'Reist vor der Wahl durchs Land.');
}
