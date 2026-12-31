/* Der General. Eine Denkweise für beide Seiten. Er weiß nur, was seine Leute sehen oder gesehen haben, und gibt dieselben Befehle wie der Spieler. */
import { ARTILLERIE as A, GENERAL as G, TRUPPEN, WENDE, type Seite } from '../../werte/schlacht';
import { schweigt } from './artillerie';
import { befiehl, plane } from './befehle';
import { aufBruecke, deckt, feldVon, freieSicht, istRad, karteVon, ort, punkt, umkreis, viertelNr, viertelVon, weit, weitZu } from './feld';
import { andere, istSichtbar, kaempft, kraft, moralfaktor, ortswert, steht, takte, uhr } from './lage';
import { planVon, rohrplatz, uebernimm } from './plan';
import { besetzt } from './stellung';
import type { Schlacht, Sichtung, Trupp, Verband } from './typen';
import { kostenfeld } from './wege';

const meine = (k: Schlacht, s: Seite): Verband[] => k.verbaende.filter(v => v.seite === s && steht(v));

/** Was ein bekannter Gegner dort aufbringt, wo er zuletzt stand. Alte Meldungen zählen weniger. */
function schaetze(k: Schlacht, s: Seite, e: Sichtung): number {
  const f = feldVon(k, e), v = viertelVon(k, f), daheim = v >= 0 && k.besitzer[v] !== s, t = TRUPPEN[e.art];
  const wert = e.art === 'artillerie' || daheim ? t.abwehr * (deckt(k, f) ? 1 + ortswert(k, andere(s), f).haus : 1) : t.angriff * (e.art === 'panzer' ? 0.5 : 1);
  return wert * e.staerke / 100 * Math.max(0.3, 1 - (k.takt - e.takt) / takte(120));
}
/** Was der eigene Verband aufbringt, wo er steht, und was, wenn er losstürmt */
const hier = (k: Schlacht, v: Verband): number => kraft(k, v).gesamt * v.staerke / 100;
const imSturm = (v: Verband): number => TRUPPEN[v.art].angriff * (v.art === 'panzer' ? 0.5 : 1) * moralfaktor(v) * v.staerke / 100;

/** Wie ein Angriff auf diesen Ort vermutlich steht: eigene Kraft im Sturm geteilt durch das, was man vom Gegner dort weiß. null, wenn man dort niemanden kennt */
export function aussicht(k: Schlacht, s: Seite, leute: readonly Verband[], ziel: number): number | null {
  const da = k.gesehen[s].filter(e => e.art !== 'artillerie' && weitZu(k, e, ziel) <= G.nachbarn);
  if (!da.length) return null;
  const mit = meine(k, s).filter(v => kaempft(v) && v.art !== 'artillerie' && (leute.includes(v) || weitZu(k, v, ziel) <= G.umkreis));
  return mit.reduce((n, v) => n + imSturm(v), 0) / da.reduce((n, e) => n + schaetze(k, s, e) * (istSichtbar(k, s, e.nr) && k.takt - k.verbaende[e.nr].beschossen < takte(A.druckDauer) ? G.unterFeuer : 1), 0);
}

export function denke(k: Schlacht, s: Seite): void {
  const kopf = k.generaele[s], stadt = karteVon(k).plan;
  if (kopf.neu || !k.bruecke && planVon(k, kopf.plan).trupps.some((t, i) => t.bruecke && kopf.trupps[i].verbaende.length)) uebernimm(k, s);
  const plan = planVon(k, kopf.plan), boden = stadt.seiten[andere(s)].haelt.map(v => viertelNr(k, v)), t = uhr(k), kern = viertelNr(k, stadt.ziel);
  /* Wer hält, kümmert sich nicht um Gegner, die noch auf ihrem eigenen Boden stehen. */
  const feinde = k.gesehen[s].filter(e => e.art !== 'artillerie' && !(plan.trupps[0].halten && boden.includes(viertelVon(k, feldVon(k, e)))));
  const frei = (v: Verband): boolean => kaempft(v) && !v.eigen, posten = (i: number): number => ort(k, plan.trupps[i].etappen[kopf.trupps[i].etappe]);
  const druck = (o: number): number => feinde.reduce((n, e) => weitZu(k, e, o) <= G.umkreis ? n + schaetze(k, s, e) : n, 0);
  /* Wer angreift, dem läuft die Zeit davon. Er wagt mit jeder Minute mehr. */
  const mut = s === 0 ? G.mut - G.eile * t : G.mutAbwehr;

  /* Matte Verbände aus dem Feuer ziehen und ruhen lassen. */
  const ruht = new Set<number>();
  for (const v of meine(k, s)) if (frei(v) && v.art !== 'artillerie') {
    if (v.moral < (s ? G.mattWehr : G.matt) && k.takt - v.getroffen < takte(3) && v.befehl !== 'zurueck' && !(s === 1 && k.anteil[kern] > G.letzte)) befiehl(k, s, { art: 'zurueck', verbaende: [v.nr] }, true);
    if (v.befehl === 'zurueck' && v.moral < G.erholt || !v.weg.length && v.moral < G.erholt && !v.kessel && k.takt - v.getroffen > takte(3)) ruht.add(v.nr);
  }
  /* Liegen Kabel an der Brücke, geht niemand mehr hinauf, und wer darauf steht, läuft zum näheren Ufer. */
  if (k.bruecke && k.wende?.bis !== undefined) for (const v of meine(k, s)) if (frei(v)) {
    const { ufer, kopf: drueben } = stadt.bruecke!, [a, b] = [ort(k, ufer), ort(k, drueben)], darauf = aufBruecke(k, feldVon(k, v));
    if (!darauf && !v.weg.some(f => aufBruecke(k, f)) && weitZu(k, v, a) > G.umkreis) continue;
    ruht.add(v.nr);
    if (darauf) schicke(k, s, v, 'vorruecken', weitZu(k, v, a) < weitZu(k, v, b) ? a : b); else if (v.weg.some(f => aufBruecke(k, f))) befiehl(k, s, { art: 'halten', verbaende: [v.nr] }, true);
  }
  const truppen = kopf.trupps.map(tr => tr.verbaende.map(nr => k.verbaende[nr]).filter(v => frei(v) && !ruht.has(v.nr)));
  const not = kopf.trupps.map((_, i) => plan.trupps[i].reserve ? 0 : druck(posten(i)) - truppen[i].reduce((n, v) => n + hier(k, v), 0) * 0.5);
  /* Die Reserve bleibt für den Posten, vor dem sich die meisten ballen, auch wenn sie noch drüben am Ufer stehen. Ein einzelner Gegner lockt sie nicht weg. */
  const ballt = plan.trupps.findIndex((p, i) => !p.reserve && k.gesehen[s].filter(e => e.art !== 'artillerie' && k.takt - e.takt < takte(20) && weitZu(k, e, posten(i)) <= 1.5 * G.umkreis).length >= G.ballung);
  const inNot = ballt >= 0 ? ballt : not.reduce((b, n, i) => n > 0 && n > (b < 0 ? 0 : not[b]) ? i : b, -1), imKern = feinde.filter(e => viertelVon(k, feldVon(k, e)) === kern).length;

  /** Steht der Trupp schon an diesem Ort seines Wegs? */
  const erreicht = (i: number, n: number): boolean => kopf.trupps[i].etappe > n || kopf.trupps[i].etappe === n && truppen[i].filter(v => weitZu(k, v, posten(i)) <= G.umkreis).length >= truppen[i].length * G.beisammen;
  kopf.trupps.forEach((tr, i) => {
    const p = plan.trupps[i], leute = truppen[i], letzte = p.etappen.length - 1;
    if (!leute.length) return;
    const wechsle = (n: number): void => { tr.etappe = n; tr.seit = k.takt; tr.sturm = false; };
    let o = posten(i);
    /* Läuft die Zeit davon, geht es ohne weitere Umwege in die Altstadt. */
    if (!p.halten && t > G.eilig && tr.etappe < letzte && !tr.sturm) { wechsle(letzte); o = posten(i); }
    /* Wer einmal losgeschickt ist, geht auch hin. Zurück kommt er erst, wenn dort Ruhe ist. */
    const treu = k.takt - tr.seit < takte(G.treue), hilf = (n: number): void => { tr.hilft = n; tr.seit = k.takt; };
    if (tr.hilft !== undefined && tr.hilft !== ballt && !treu && !feinde.some(e => weitZu(k, e, posten(tr.hilft!)) <= 2 * G.umkreis)) delete tr.hilft;
    if (p.reserve) { if (inNot >= 0 && inNot !== tr.hilft && (tr.hilft === undefined || !treu && !druck(posten(tr.hilft)))) hilf(inNot); if (tr.hilft !== undefined) o = posten(tr.hilft); }
    /* Wer im Sturm schon weit genug zurückgeworfen ist, wird nicht verfolgt. */
    const da = feinde.filter(e => weitZu(k, e, o) <= (tr.sturm && !p.halten ? G.verfolgt : G.umkreis) + (e.nr === tr.gegen ? 3 : 0)), naechster = (v: Verband): Sichtung => [...da].sort((a, b) => weit(v, a) - weit(v, b) || a.nr - b.nr)[0];
    const feind = druck(o), beide = meine(k, s).filter(v => kaempft(v) && !ruht.has(v.nr) && v.art !== 'artillerie' && weitZu(k, v, o) <= 13), unsere = beide.reduce((n, v) => n + imSturm(v), 0);

    if (p.halten) {
      if (da.length && feind > beide.reduce((n, v) => n + hier(k, v), 0) * G.druck && tr.etappe < letzte && !p.reserve) { wechsle(tr.etappe + 1); for (const v of leute) schicke(k, s, v, 'zurueck', posten(i)); return; }
      /* Ist der Gegner in der Altstadt, kommen alle, die draußen nichts zu tun haben, und bleiben, bis er weg ist. Droht sie zu fallen, kommen alle. */
      const zumDom = k.anteil[kern] > (tr.sturm ? 0 : G.rettung) || !da.length && imKern >= (p.wache && t < WENDE.halb ? 3 : 2) || tr.sturm && (treu || imKern > 0);
      if (zumDom && !tr.sturm) tr.seit = k.takt;
      tr.sturm = zumDom;
      /* Wo niemand kommt, wird auch niemand gebraucht: Er geht dorthin, wo sich der Gegner ballt. Der Letzte in der Altstadt bleibt. */
      const letzter = viertelVon(k, o) === kern && !meine(k, s).some(v => v.art === 'infanterie' && !leute.includes(v) && viertelVon(k, feldVon(k, v)) === kern);
      if (tr.sturm || !p.reserve && (letzter || da.length)) delete tr.hilft;
      else if (!p.reserve && tr.hilft === undefined && !(p.wache && t < WENDE.halb) && !feinde.some(e => weitZu(k, e, o) <= 2 * G.umkreis)) {
        const n = kopf.trupps.findIndex((_, n) => n !== i && !plan.trupps[n].reserve && feinde.filter(e => weitZu(k, e, posten(n)) <= G.umkreis).length >= G.ballung);
        if (n >= 0) hilf(n);
      }
      const heim = tr.sturm ? ort(k, stadt.kern) : tr.hilft !== undefined ? posten(tr.hilft) : o, stoss = beide.length > 1 && da.some(e => viertelVon(k, feldVon(k, e)) >= 0) && unsere > feind * (k.besitzer[viertelVon(k, o)] === s ? G.stoss : mut);
      for (const v of leute) {
        if (stoss && !(tr.sturm && viertelVon(k, feldVon(k, v)) !== kern)) { schicke(k, s, v, 'vorruecken', feldVon(k, naechster(v))); continue; }
        if (v.feuert >= 0) continue;
        /* Wer lange genug unter Granaten sitzt, wechselt das Haus, solange kein Gegner nah ist, und geht nicht gleich wieder zurück. */
        const anders = k.takt - v.beschossen < takte(2) && v.steht >= 0 && k.takt - v.steht > takte(G.duldet) && !k.gesehen[s].some(e => weit(v, e) <= G.umkreis) ? anderesHaus(k, v, heim) : -1;
        if (anders >= 0) schicke(k, s, v, 'umgehen', anders); else if (weitZu(k, v, heim) > (k.takt - v.beschossen < takte(60) ? G.umkreis : 4)) schicke(k, s, v, 'umgehen', heim);
      }
      return;
    }
    const nah = leute.filter(v => weitZu(k, v, o) <= (tr.sturm ? 10 : 5)).length, bis = p.wartet?.[tr.etappe + 1], wartet = bis !== undefined && t < G.wartet && truppen[1 - i].length > 0 && !erreicht(1 - i, bis);
    /* Ein begonnener Sturm wird zu Ende gegangen, auch wenn der Gegner gerade nicht zu sehen ist. */
    if (!da.length && tr.sturm && leute.some(v => v.weg.length && v.befehl === 'vorruecken' && weitZu(k, { x: punkt(k, v.ziel)[0], y: punkt(k, v.ziel)[1] }, o) <= 4)) return;
    if (!da.length && nah >= leute.length * G.beisammen && tr.etappe < letzte && !wartet) { wechsle(tr.etappe + 1); o = posten(i); }
    if (!da.length || wartet) { tr.sturm = false; delete tr.gegen; for (const v of leute) if (weitZu(k, v, o) > 4) schicke(k, s, v, 'vorruecken', o); return; }
    /* Sammeln, die Artillerie wirken lassen, dann alle zugleich auf den nächsten Gegner. */
    const opfer = da.find(e => e.nr === tr.gegen) ?? naechster(leute[0]), mit = meine(k, s).filter(v => kaempft(v) && !ruht.has(v.nr) && v.art !== 'artillerie' && weit(v, opfer) <= 14), stark = mit.reduce((n, v) => n + imSturm(v), 0), vorn = leute.filter(v => weit(v, opfer) <= 13).length >= leute.length * 0.7, gewartet = k.takt - tr.seit, geschuetz = meine(k, s).find(v => v.befehl === 'unterstuetzen' && weitZu(k, opfer, v.ziel) <= 3);
    tr.gegen = opfer.nr;
    const reif = geschuetz ? k.takt - geschuetz.seit > takte(G.vorbereitung) : !meine(k, s).some(v => v.art === 'artillerie');
    /* Steht schon einer im Feuer, gehen die anderen dorthin, wo auch sie schießen können, statt zuzusehen. */
    const kontakt = leute.some(v => k.takt - v.getroffen < takte(4));
    if (!tr.sturm && vorn && gewartet > takte(G.beharrt) && (mit.length > 1 || da.length < 2) && stark > feind * mut * (reif ? 1 : G.ungeduld) && (reif || kontakt || gewartet > takte(G.geduld))) { tr.sturm = true; tr.seit = k.takt; }
    if (tr.sturm && stark < feind * mut * G.abbruch && k.takt - tr.seit > takte(G.beharrt)) { tr.sturm = false; tr.seit = k.takt; }
    for (const v of leute) {
      const d = weit(v, opfer);
      if (tr.sturm) schicke(k, s, v, 'vorruecken', feldVon(k, opfer));
      else if (d > (v.befehl === 'halten' ? 15 : 13)) schicke(k, s, v, 'vorruecken', o);
      else if (kontakt && v.feuert < 0 && !v.weg.length && stark > feind * G.mit) { const f = schussplatz(k, v, opfer); if (f >= 0) schicke(k, s, v, 'vorruecken', f); }
      else if (kontakt && v.befehl === 'vorruecken' && v.weg.length && da.some(e => trifft(k, v, v.ziel, e))) continue;
      else if (d <= 11 && v.weg.length && v.befehl !== 'zurueck') befiehl(k, s, { art: 'halten', verbaende: [v.nr] }, true);
    }
  });
  for (const v of meine(k, s)) if (frei(v) && v.art === 'artillerie') richte(k, s, v, truppen, kopf.trupps);

  /* Kommt der wichtigste Trupp nicht voran, gilt einmal der andere Plan. */
  const erster = kopf.trupps[0];
  if (!plan.trupps[0].halten && !kopf.gewechselt && k.takt - erster.seit > takte(G.stau) && t < 0.6 && erster.etappe < plan.trupps[0].etappen.length - 1) { uebernimm(k, s, { ohne: kopf.plan }); kopf.gewechselt = true; }
}
const trifft = (k: Schlacht, v: Verband, f: number, e: Sichtung): boolean => weitZu(k, e, f) <= TRUPPEN[v.art].weit && freieSicht(k, f, feldVon(k, e));
/** Der nächste freie Platz mit Schussfeld, für Infanterie ein Haus. -1, wenn es keinen gibt oder der Weg weit ist oder über die Brücke führt */
function schussplatz(k: Schlacht, v: Verband, e: Sichtung): number {
  const frei = kostenfeld(k, istRad(v), v.seite), belegt = besetzt(k, v).map(f => { const [x, y] = punkt(k, f); return { x, y }; });
  const f = umkreis(k, feldVon(k, e), TRUPPEN[v.art].weit).filter(f => frei[f] && (istRad(v) || deckt(k, f)) && !aufBruecke(k, f) && trifft(k, v, f, e) && belegt.every(b => weitZu(k, b, f) >= 2)).sort((a, b) => weitZu(k, v, a) - weitZu(k, v, b) || a - b)[0] ?? -1;
  const p = f < 0 ? undefined : plane(k, v.seite, { art: 'vorruecken', verbaende: [v.nr], ziel: f });
  return p?.ok && p.wege[0].weg.length <= G.umkreis && !p.wege[0].weg.some(x => aufBruecke(k, x)) ? f : -1;
}
/** Ein freies Haus im eigenen Viertel, weit genug weg von hier und noch nah am Posten. -1, wenn es keins gibt */
function anderesHaus(k: Schlacht, v: Verband, posten: number): number {
  const frei = kostenfeld(k, false, v.seite), belegt = besetzt(k, v).map(f => { const [x, y] = punkt(k, f); return { x, y }; });
  return umkreis(k, feldVon(k, v), G.umkreis).find(f => frei[f] && deckt(k, f) && weitZu(k, v, f) >= A.schutz + 1 && k.besitzer[viertelVon(k, f)] === v.seite && weitZu(k, { x: punkt(k, posten)[0], y: punkt(k, posten)[1] }, f) <= G.umkreis && belegt.every(b => weitZu(k, b, f) >= 3)) ?? -1;
}
/** Denselben Befehl gibt er nicht zweimal, sonst sucht jeder Verband ständig neue Wege. */
function schicke(k: Schlacht, s: Seite, v: Verband, art: 'vorruecken' | 'umgehen' | 'zurueck', ziel: number): void {
  if (v.befehl === art && v.weg.length) { const [x, y] = punkt(k, v.ziel); if (weitZu(k, { x, y }, ziel) <= 4 || k.takt - v.seit < takte(G.bleibt)) return; }
  /* Panzer warten, bis die Infanterie die Straße frei hat, statt allein außen herum zu fahren. */
  if (v.art === 'panzer' && art === 'vorruecken') { const p = plane(k, s, { art, verbaende: [v.nr], ziel }); if (p.ok && p.wege[0].weg.length > G.umweg * weitZu(k, v, ziel) + 8) return; }
  befiehl(k, s, { art, verbaende: [v.nr], ziel }, true);
}
/** Die Geschütze nehmen den Gegner, an dem die meisten eigenen Leute stehen, und bleiben eine Weile dabei. Unterwegs fahren sie erst zu Ende. */
function richte(k: Schlacht, s: Seite, g: Verband, truppen: Verband[][], trupps: Trupp[]): void {
  if (g.weg.length && g.befehl === 'vorruecken' || g.befehl === 'unterstuetzen' && k.takt - g.seit < takte(G.beharrt) && !schweigt(k, g)) return;
  const leute = truppen.flat(), wert = (e: Sichtung): number => leute.reduce((n, x) => { const d = weit(x, e); return d < A.schutz ? n - 9 : d < 13 ? n + 1 + (trupps[0].verbaende.includes(x.nr) ? 1 : 0) : n; }, 0);
  const ziele = k.gesehen[s].filter(e => e.art !== 'artillerie' && k.takt - e.takt < takte(60)).map(e => ({ e, w: wert(e) + (weitZu(k, e, g.ziel) <= 2.5 ? 1.5 : 0) })).filter(z => z.w > 0).sort((a, b) => b.w - a.w || a.e.nr - b.e.nr);
  /* Auf dem Marsch schießt er schon dorthin, wo der Gegner vermutlich sitzt. Ist dort niemand, hört er auf und schont die Häuser. */
  const erster = planVon(k, k.generaele[s].plan).trupps[0], marsch = trupps[0].etappe === 0 && !erster.halten, e = ziele[0]?.e, ziel = e ? feldVon(k, e) : marsch ? ort(k, erster.etappen[1]) : -1;
  if (ziel < 0) { if (g.befehl === 'unterstuetzen') befiehl(k, s, { art: 'halten', verbaende: [g.nr] }, true); return; }
  if (weitZu(k, g, ziel) <= A.weit) { if (g.befehl !== 'unterstuetzen' || weitZu(k, { x: punkt(k, g.ziel)[0], y: punkt(k, g.ziel)[1] }, ziel) > 2.5) befiehl(k, s, { art: 'unterstuetzen', verbaende: [g.nr], ziel }, true); return; }
  const platz = rohrplatz(k, s, g, ziel);
  if (platz !== undefined) befiehl(k, s, { art: 'vorruecken', verbaende: [g.nr], ziel: platz }, true);
}
