import { GEBAEUDE, gebaeudeWerte, type GebaeudeTyp } from '../werte/gebaeude';
import { GRUNDPREIS, WELTMARKT } from '../werte/handel';
import { BESUCH, GESETZLISTE, gesetzwerte, GRUPPENLISTE, URSACHEN, type Stufe } from '../werte/politik';
import { LANDRAT as R } from '../werte/rat';
import { STROM } from '../werte/regionen';
import { SPIELER } from '../werte/staaten';
import { STEUERLISTE, STEUERREGEL, steuerwerte } from '../werte/steuern';
import { imBezirk } from '../werte/themen';
import { WAREN, WARENLISTE, type Mengen, type Ware } from '../werte/waren';
import { WOHNEN } from '../werte/wirtschaft';
import { wegZumLager } from './bauen';
import { besterPlatz, imBau, lagerhausGewinn } from './bauplatz';
import { bezirkslage, bezirkVon } from './bezirke';
import { klemme, umkreis } from './felder';
import { saldo, steuerfolgen, steuerProblem } from './haushalt';
import { anzahl, baukosten, eintraege, gebaeudeVon, monat, tempoVon } from './kennzahlen';
import { haltungen, noetig } from './politik';
import { handelsrat, lagebild, type Lagebild, type Vorschlag } from './rat';
import { landesanteil } from './stimmung';
import { strom } from './strom';
import type { Aktion, Partie, Staat } from './typen';
import { besuchProblem } from './wahl';
import { einkaufspreis, verkaufspreis } from './weltmarkt';
import { monatsfaktor, sekundenProMonat } from './zeit';

/**
 * Die Beraterin in `land`. Sie denkt in Bezirken und kennt neben dem Bauen auch Steuern, Gesetze, Handel und Wahlkampf.
 * Hier wird nur gelesen, nie verändert.
 */

const TYPEN = (Object.keys(GEBAEUDE) as GebaeudeTyp[]).filter(t => !gebaeudeWerte(t).fest && !gebaeudeWerte(t).raeumen && !gebaeudeWerte(t).gebiet);
const zahl = (n: number): string => n === 1 ? 'einen Monat' : `${n} Monate`;
const gross = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

interface Ort { name: string; im: string; leute: number; /** Anteil am ganzen Volk */ gewicht: number; ohneDach: number; kraefte: number; stellen: number; arbeiter: number }

interface Blick { p: Partie; s: Staat; l: Lagebild; orte: Ort[]; m: number; liste: Vorschlag[]; ruinen: number; /** Monate, die das Essen noch reicht */ brot: number }

export function landrat(p: Partie): Vorschlag[] {
  const s = p.staaten[SPIELER], bald = imBau(p, SPIELER), alle = Math.max(1, s.einwohner);
  const orte = bezirkslage(p, SPIELER).map((b, i): Ort => {
    const x = s.bezirke[i];
    return { name: x.name, im: imBezirk(x.name), leute: Math.max(1, x.einwohner), gewicht: x.einwohner / alle, ohneDach: Math.max(0, x.suchende - bald[i].wohnraum), kraefte: b.kraefte, stellen: b.stellen + bald[i].stellen, arbeiter: x.anteile.arbeiter };
  });
  const l = lagebild(p, SPIELER);
  const b: Blick = { p, s, l, brot: brotReicht(s, l), orte, m: monat(p), liste: [], ruinen: anzahl(p, SPIELER, 'ruine') };
  baue(b); raeume(b); handle(b); steuere(b); beschliesse(b); besuche(b);
  return b.liste.filter(v => v.dringend || v.wert > R.mindestens).sort((x, y) => Number(y.dringend) - Number(x.dringend) || y.wert - x.wert);
}

/** Die Ernte schwankt von Monat zu Monat. Darum zählt halb der Plan und halb, was zuletzt wirklich gebacken wurde. */
function brotReicht(s: Staat, l: Lagebild): number {
  const gebacken = Math.min(l.b.zu.nahrung, (l.b.zu.nahrung + s.vormonat.zu.nahrung) / 2) + s.vormonat.einfuhr.nahrung, minus = l.b.ab.nahrung * R.brotPuffer - gebacken;
  return Math.min(minus > 0 ? s.vorrat.nahrung / minus : 99, s.vorrat.nahrung < l.b.ab.nahrung * 0.5 ? R.brotNot + 0.9 : 99);
}

/** Nutzen geteilt durch die Wurzel des Aufwands: Ist das Geld knapp, kommen kleine Schritte zuerst. Bei voller Kasse zählt, was am meisten bewegt. */
function nimm(b: Blick, aktion: Aktion, nutzen: number, text: string, grund: string, dringend: boolean, kosten: Mengen = {}, geld = 0): void {
  const aufwand = eintraege(kosten).reduce((n, [w, m]) => n + m * GRUNDPREIS[w], geld);
  if (nutzen > 0) b.liste.push({ aktion, wert: nutzen / Math.sqrt(aufwand * klemme(R.knappUnter / Math.max(1, b.s.geld), 0.15, 1) + R.muehe), text, grund, dringend, kosten, geld });
}

/* ---------- Bauen ---------- */

/** Wie sehr eine Ware fehlt, in Punkten, und warum */
interface Bedarf { punkte: number; grund: string; eilt: boolean }

function bedarf(b: Blick, w: Ware): Bedarf {
  const { s, l, m } = b, da = s.vorrat[w], fehlt = -l.leistung(w), reicht = b.brot, monatImJahr = m % 12, name = WAREN[w].name;
  const nichts: Bedarf = { punkte: 0, grund: '', eilt: false };
  const brot = reicht < R.brotNot ? 14 : reicht < R.brotSorge ? 10 : reicht < 2 * R.brotSorge ? 6 : 3, brotsatz = reicht < 1 ? 'Die Nahrung geht noch in diesem Monat aus.' : `Die Nahrung reicht nur noch ${zahl(Math.floor(reicht))}.`;
  switch (w) {
    case 'nahrung': return fehlt > 0 || reicht < 2 * R.brotSorge ? { punkte: brot, grund: reicht < 24 ? brotsatz : 'Es wird mehr gegessen als gebacken.', eilt: reicht < R.brotNot + 1 } : fehlt > -0.08 * l.b.ab.nahrung ? { punkte: 2.4, grund: 'Mit jedem neuen Haus essen mehr Menschen mit.', eilt: false } : nichts;
    case 'mehl': case 'getreide': case 'vieh': {
      if (fehlt <= 0) return nichts;
      const wer = w === 'mehl' ? 'Den Bäckereien fehlt Mehl.' : w === 'getreide' ? 'Den Mühlen fehlt Getreide.' : 'Dem Schlachthof fehlt Vieh.', knapp = reicht < 2 * R.brotSorge && w !== 'vieh';
      return { punkte: knapp ? brot * 0.95 : 3.4, grund: knapp && reicht < 24 ? `${wer} ${brotsatz}` : wer, eilt: knapp && reicht < R.brotNot + 1 };
    }
    case 'kohle': {
      if (l.winter > 0) {
        const winter = monatImJahr >= 9 || monatImJahr < 2;
        return { punkte: winter ? 13 : monatImJahr >= 4 ? 8 : 4, grund: l.winter > 9 ? `Bis zum Ende des Winters fehlen rund ${Math.ceil(l.winter)} Kohle.` : 'Bis zum Ende des Winters reicht die Kohle nur auf Kante.', eilt: monatImJahr >= 6 || winter };
      }
      return l.fluss('kohle') < 0 && da < 20 ? { punkte: 6, grund: 'Öfen, Stahl und Strom brauchen mehr Kohle, als gefördert wird.', eilt: false } : nichts;
    }
    case 'holz': case 'stein': {
      const brauche = R.baubedarf[w]!, knapp = -fehlt < brauche, mal = w === 'stein' && b.ruinen > 4 ? 0.5 : 1;
      if (!knapp || da > R.bauKnapp * 2) return nichts;
      return { punkte: (da < R.bauEilt ? 10 : da < R.bauKnapp ? 5.5 : 2.2) * mal, grund: da < R.bauKnapp ? `Im Lager liegt kaum noch ${name}. Ohne ${name} steht jede Baustelle.` : `Die Baustellen brauchen mehr ${name}, als nachkommt.`, eilt: da < R.bauEilt && mal === 1 };
    }
    case 'stahl': case 'erz': return fehlt > 0 && da < Math.max(8, fehlt * 6) ? { punkte: 5, grund: w === 'stahl' ? 'Den Fabriken geht der Stahl aus.' : 'Dem Stahlwerk geht das Erz aus.', eilt: false } : nichts;
    case 'gueter': return fehlt > 0 ? { punkte: (1.05 - s.politik.gueter) * 9, grund: `Die Läden bekommen nur ${Math.round(s.politik.gueter * 100)} % der Ware, die das Volk kaufen will.`, eilt: false } : nichts;
    case 'oel': return nichts;
  }
}

function baue(b: Blick): void {
  const { p, s, l } = b, tempo = tempoVon(p, SPIELER), jetzt = strom(p, SPIELER);
  for (const typ of TYPEN) {
    const w = gebaeudeWerte(typ), { kosten, geld } = baukosten(p, s, typ), feld = besterPlatz(p, SPIELER, typ);
    if (feld < 0) continue;
    const nr = bezirkVon(p, feld), o = b.orte[nr], aktion: Aktion = { art: 'bauen', typ, feld }, text = `${w.name} ${o.im} bauen`;
    if (typ === 'wohnhaus') {
      const vorher = o.ohneDach / (o.leute + o.ohneDach) * 100, ein = Math.min(WOHNEN.stufen[0].wohnraum, o.ohneDach), nachher = (o.ohneDach - ein) / (o.leute + o.ohneDach) * 100, U = URSACHEN;
      // Ist die Not schon riesig, ändert ein einzelnes Haus die Stimmung kaum. Gebaut werden muss trotzdem.
      const sofort = Math.min(U.wohnungsnotHoechstens, vorher * U.wohnungsnot) - Math.min(U.wohnungsnotHoechstens, nachher * U.wohnungsnot), punkte = Math.max(sofort, (vorher - nachher) * U.wohnungsnot * R.trotzdem) * o.arbeiter + 1.5;
      // Neue Mieter wollen essen. Wo das Brot schon knapp ist, warten neue Häuser.
      const satt = b.brot < R.brotNot ? 0.2 : b.brot < R.brotSorge ? 0.5 : 1;
      nimm(b, aktion, punkte * o.gewicht * R.punkt * satt * (o.ohneDach > 5 ? 1 : 0.3), text, `${gross(o.im)} suchen ${Math.floor(o.ohneDach)} Menschen eine Wohnung.`, false, kosten, geld);
      continue;
    }
    if (typ === 'lagerhaus') {
      const gewinn = l.imBau('lagerhaus') ? 0 : lagerhausGewinn(p, SPIELER);
      if (gewinn > 0.5) nimm(b, aktion, gewinn * 4, text, 'Deine Träger laufen dort weite Wege. Ein Lager in der Nähe hilft mehreren Betrieben.', false, kosten, geld);
      continue;
    }
    // Ein Betrieb ohne Arbeiter zieht nur Leute von den anderen ab.
    const frei = o.kraefte - o.stellen, personal = frei >= w.arbeiter ? 1 : 0.3;
    const quote = o.kraefte ? Math.max(0, 1 - o.stellen / o.kraefte) : 0, arbeit = Math.min(w.arbeiter, Math.max(0, quote - URSACHEN.arbeitslosAb) * o.kraefte) / Math.max(1, o.kraefte) * 100 * URSACHEN.arbeitslos * o.arbeiter * o.gewicht * R.punkt;
    if (STROM.erzeugung[typ]) {
      const luecke = l.stromluecke, deckung = jetzt.deckung;
      if (luecke < -3) continue;
      const brennt = typ === 'kraftwerk' ? l.fluss('kohle') > 2 ? 1 : 0.4 : 0.9;
      nimm(b, aktion, (deckung < 0.85 && luecke > 0 ? 16 : luecke > 0 ? 9 : 3) * brennt, text, luecke > 0 ? `Der Strom reicht nur für ${Math.floor(deckung * 100)} % des Bedarfs. Gruben und Werke laufen langsamer.` : 'Der Strom reicht gerade noch. Das nächste Werk braucht mehr.', deckung < 0.8 && luecke > 0, kosten, geld);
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
    const grund = stall ? 'Das Vieh bleibt im Stall, weil niemand es schlachtet. Das ärgert die Bauern.' : x.punkte > 1 ? x.grund : quote > URSACHEN.arbeitslosAb ? `${gross(o.im)} sind ${Math.max(0, frei)} Menschen ohne Arbeit.` : `${WAREN[ware].name} lässt sich gut verkaufen.`;
    nimm(b, aktion, nutzen, text, grund, x.eilt && personal === 1, kosten, geld);
  }
}

/** Trümmer dort, wo sie am meisten stören. Bevorzugt wird, was dicht beisammen liegt und von Häusern umgeben ist. */
function raeume(b: Blick): void {
  const { p, s } = b, { geld, bringt } = gebaeudeWerte('ruine').raeumen!, U = URSACHEN;
  if (!b.ruinen) return;
  const je = b.orte.map(() => [] as number[]);
  // Mitten im Schutt führt noch kein Weg hinein. Solche Felder kommen erst später dran.
  for (const g of gebaeudeVon(p, SPIELER)) if (g.typ === 'ruine' && wegZumLager(p, SPIELER, g.feld)) je[bezirkVon(p, g.feld)].push(g.nr);
  let wo = -1, best = 0;
  je.forEach((r, i) => {
    const o = b.orte[i], wert = r.length ? (Math.min(U.truemmerHoechstens, r.length * U.truemmer) - Math.min(U.truemmerHoechstens, (r.length - 1) * U.truemmer) + 1) * o.gewicht + r.length * 0.004 : 0;
    if (wert > best) { best = wert; wo = i; }
  });
  if (wo < 0) return;
  const nah = (nr: number) => { let n = 0; umkreis(p.gebaeude[nr].feld, 1.5, f => { if (p.bebaut[f] && p.bebaut[f] !== nr) n++; }); return n; };
  const nr = je[wo].sort((x, y) => nah(y) - nah(x) || x - y)[0], o = b.orte[wo], stein = bringt.stein ?? 0, knapp = s.vorrat.stein < R.bauKnapp;
  nimm(b, { art: 'abreissen', gebaeude: nr }, best * R.punkt + (s.vorrat.stein < R.bauEilt ? 4 : knapp ? 2.2 : 0.6), `Trümmer ${o.im} räumen`,
    `${knapp ? `Dein Stein wird knapp, und jedes Trümmerfeld bringt ${stein}.` : `${gross(o.im)} liegen noch ${je[wo].length === 1 ? 'Trümmer' : `${je[wo].length} Trümmerfelder`}.`} Aufräumen macht Mut und schafft Bauland.`, false, {}, geld);
}

/* ---------- Handel ---------- */

function handle(b: Blick): void {
  const { p, s, l, m } = b, rate = handelsrat(p, SPIELER), winter = m % 12 >= 9 || m % 12 < 2;
  for (const w of WARENLISTE) {
    const r = rate[w], alt = s.regeln[w], name = WAREN[w].name, rein = s.vormonat.einfuhr[w];
    // Kraftwerke brauchen Stahl. Den verbauen sonst die Fabriken, bevor er für eine Baustelle reicht.
    const fuerStrom = w === 'stahl' && l.stromluecke > 0 && s.vorrat.stahl < gebaeudeWerte('kraftwerk').kosten.stahl!;
    if (alt?.art !== 'kaufen' && (r.art === 'kaufen' || fuerStrom)) {
      const not = w === 'nahrung' ? b.brot < 2.5 : w === 'kohle' ? l.winter > 0 && winter : fuerStrom || (w === 'holz' || w === 'stein') && s.vorrat[w] < 4 && l.fluss(w) < 2;
      const grund = w === 'nahrung' ? 'Bis neue Bäckereien stehen, hilft der Weltmarkt aus. Er liefert aber nicht viel und nicht billig.' : w === 'kohle' ? 'Für diesen Winter kommt eine neue Zeche zu spät. Kauf dazu, was fehlt.' : fuerStrom ? 'Der Strom reicht nicht, und für ein Kraftwerk fehlt der Stahl. Die Fabriken verbrauchen ihn schneller, als er kommt.' : `Ohne ${name} kannst du nicht einmal einen Holzfäller bauen.`;
      if (not && s.geld > 15) nimm(b, { art: 'handelsregel', ware: w, regel: fuerStrom ? { art: 'kaufen', schwelle: 6, preis: 1.5 } : r }, fuerStrom ? 12 : 7, `${name} einkaufen`, grund, w === 'nahrung' || w === 'kohle', {}, 12);
    } else if (alt?.art === 'kaufen' && rein > 0.5 && !fuerStrom && (w === 'nahrung' ? b.brot > 2 * R.brotSorge : w === 'kohle' ? l.winter < -10 : r.art === 'verkaufen' || s.geld < R.arm)) {
      const kostet = rein * einkaufspreis(p, w);
      nimm(b, { art: 'handelsregel', ware: w, regel: null }, kostet / 4 + 1, `${name} nicht mehr einkaufen`, `Der Einkauf kostet ${Math.round(kostet)} Geld im Monat, und ${s.geld < R.arm ? 'die Kasse ist leer' : 'du hast jetzt selbst genug'}.`, false);
    } else if (r.art === 'verkaufen' && alt?.art !== 'verkaufen' && s.vorrat[w] > r.schwelle + 12 && l.leistung(w) > 1) {
      // Liegt Ernte herum, ärgert das auch die Bauern.
      const aerger = w === 'getreide' || w === 'vieh' ? 3 : 0;
      nimm(b, { art: 'handelsregel', ware: w, regel: r }, Math.min(WELTMARKT.hoechstens[w], s.vorrat[w] - r.schwelle) * verkaufspreis(p, w) / 4 + 0.4 + aerger, `${name} verkaufen`, `${Math.floor(s.vorrat[w])} liegen im Lager, und es werden mehr. Verkauft wird nur, was über ${r.schwelle} liegt.`, false);
    }
  }
}

/* ---------- Politik ---------- */

/** Punkte Zustimmung im Land aus der Wirkung auf die drei Gruppen */
const punkte = (s: Staat, wert: Partial<Record<(typeof GRUPPENLISTE)[number], number>>): number => GRUPPENLISTE.reduce((n, g) => n + (wert[g] ?? 0) * landesanteil(s, g), 0);

/** Was im Monat übrig bleibt, wenn alle beschlossenen Gesetze voll bezahlt werden. Sie laufen erst über Monate an. */
function dauersaldo({ p, s }: Blick): number {
  const voll = GESETZLISTE.reduce((n, g) => n + (gesetzwerte(g).stufen[s.politik.gesetze[g]].kosten ?? 0), 0) * s.einwohner * monatsfaktor(p);
  return saldo(s.vormonat) - Math.max(0, voll - s.vormonat.ausgaben.gesetze);
}

function steuere(b: Blick): void {
  const { p, s, m } = b;
  if (m < 2) return;
  const uebrig = dauersaldo(b), voll = s.geld > R.reich, leer = s.geld < R.arm && uebrig < 0;
  if (!voll && !leer) return;
  let best: { wert: number; was: (typeof STEUERLISTE)[number]; satz: number; geld: number } | null = null;
  for (const was of STEUERLISTE) {
    const satz = s.steuern[was] + (voll ? -1 : 1) * STEUERREGEL.schritt;
    if (steuerProblem(p, s, was, satz)) continue;
    const f = steuerfolgen(p, SPIELER, was, satz), geld = Math.abs(f.einnahme - f.jetzt), um = punkte(s, Object.fromEntries(f.gruppen.map(g => [g.gruppe, g.dauerhaft])));
    // Senken nur, was die Kasse trägt. Erhöhen dort, wo es je Geldstück am wenigsten weh tut.
    if (voll && uebrig - geld < R.baugeld || !voll && s.steuern[was] > steuerwerte(was).ueblich + 5) continue;
    const wert = voll ? um * R.punkt / Math.sqrt(geld * 4 + 4) : geld / (4 - um * R.punkt);
    if (wert > 0 && (!best || wert > best.wert)) best = { wert, was, satz, geld };
  }
  if (!best) return;
  const { name } = steuerwerte(best.was), aktion: Aktion = { art: 'steuer', was: best.was, satz: best.satz };
  if (voll) b.liste.push({ aktion, wert: best.wert, text: `${name} auf ${best.satz} % senken`, grund: `In der Kasse liegen ${Math.floor(s.geld)} Geld, und jeden Monat kommt mehr dazu. Eine niedrigere Steuer kostet ${Math.round(best.geld)} im Monat und freut die Leute.`, dringend: false, kosten: {}, geld: 0 });
  else b.liste.push({ aktion, wert: Math.min(3, best.wert), text: `${name} auf ${best.satz} % heben`, grund: `Die Kasse ist leer, und im Monat bleibt nichts übrig. Das bringt rund ${Math.round(best.geld)} Geld im Monat und tut am wenigsten weh.`, dringend: uebrig < -8, kosten: {}, geld: 0 });
}

/** Was ein schnelleres oder langsameres Land wert ist, in Punkten Zustimmung */
const tempowert = ({ tempo: t }: Stufe): number => (t?.alle ?? 0) * 30 + (t?.industrie ?? 0) * 14 + (t?.hoefe ?? 0) * 8;

function beschliesse(b: Blick): void {
  const { p, s, m } = b, q = s.politik;
  // Ein Gesetz wirkt erst Monate nach der Abstimmung. Kurz vor der Wahl kostet es nur noch.
  if (q.antrag || m < 2 || s.geld < R.arm || (q.wahl > m && q.wahl - m < 6)) return;
  const uebrig = dauersaldo(b) + Math.max(0, s.geld - R.reich) / 24, mal = monatsfaktor(p) * s.einwohner;
  let best: { wert: number; gesetz: (typeof GESETZLISTE)[number]; stufe: number; kosten: number } | null = null;
  for (const gesetz of GESETZLISTE) {
    const { stufen } = gesetzwerte(gesetz), jetzt = stufen[q.gesetze[gesetz]];
    if ((q.gesperrt[gesetz] ?? 0) > m) continue;
    stufen.forEach((st, stufe) => {
      if (stufe === q.gesetze[gesetz]) return;
      const kosten = ((st.kosten ?? 0) - (jetzt.kosten ?? 0)) * mal, um = punkte(s, st.stimmung) - punkte(s, jetzt.stimmung), tempo = tempowert(st) - tempowert(jetzt);
      const nutzen = (um + tempo + ((st.wohnhaus ?? 0) - (jetzt.wohnhaus ?? 0)) * 3) * R.punkt;
      if (nutzen <= 0 || kosten > 0 && uebrig - kosten < R.baugeld) return;
      if (haltungen(p, s, gesetz, stufe).reduce((n, h) => n + h.ja, 0) < noetig(gesetz)) return;
      const wert = nutzen / Math.sqrt(Math.max(0, kosten) * 5 + 40);
      if (!best || wert > best.wert) best = { wert, gesetz, stufe, kosten };
    });
  }
  const x = best as { wert: number; gesetz: (typeof GESETZLISTE)[number]; stufe: number; kosten: number } | null;
  if (!x) return;
  const { name, stufen } = gesetzwerte(x.gesetz), st = stufen[x.stufe], froh = GRUPPENLISTE.filter(g => (st.stimmung[g] ?? 0) > (stufen[q.gesetze[x.gesetz]].stimmung[g] ?? 0)).map(g => ({ arbeiter: 'die Arbeiter', bauern: 'die Bauern', unternehmer: 'die Unternehmer' })[g]);
  b.liste.push({
    aktion: { art: 'antrag', gesetz: x.gesetz, stufe: x.stufe }, wert: x.wert, text: `Gesetz einbringen: ${name}, ${st.name}`,
    grund: `Im Parlament reicht es für eine Mehrheit. Das freut vor allem ${froh.length > 1 ? `${froh.slice(0, -1).join(', ')} und ${froh.at(-1)}` : froh[0] ?? 'das ganze Land'}${x.kosten > 1 ? ` und kostet ${Math.round(x.kosten)} Geld im Monat` : ''}.`,
    dringend: false, kosten: {}, geld: 0,
  });
}

function besuche(b: Blick): void {
  const { p, s, m, orte } = b, rest = s.politik.wahl - m;
  if (rest > R.besuchAb || rest < 1) return;
  const wo = orte.map((o, i) => ({ i, o })).filter(({ i }) => { const g = besuchProblem(p, { ...s, geld: Math.max(s.geld, BESUCH.kosten) }, i); return !g; }).sort((x, y) => y.o.gewicht - x.o.gewicht)[0];
  if (!wo) return;
  nimm(b, { art: 'besuch', bezirk: wo.i }, BESUCH.wirkung * wo.o.gewicht * R.punkt * 1.6, `${gross(wo.o.im)} auftreten`, `${rest === 1 ? 'Nächsten Monat' : `In ${rest} Monaten`} wird gewählt. ${gross(wo.o.im)} leben ${Math.round(wo.o.gewicht * 100)} von 100 Wählern, und ein Besuch hebt dort die Stimmung.`, rest <= 2, {}, BESUCH.kosten);
}

