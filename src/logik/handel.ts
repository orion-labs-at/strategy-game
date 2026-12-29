import { BEZIEHUNG, GRUNDPREIS, MARKT, VERTRAG, WELTMARKT } from '../werte/handel';
import { WELTLAGEN, WELTLAGE_REGEL } from '../werte/ereignisse';
import { WAREN, WARENLISTE, type Ware } from '../werte/waren';
import { OFFEN } from '../werte/welt';
import { bilanz } from './bilanz';
import { klemme } from './felder';
import { monat } from './kennzahlen';
import { melde } from './meldungen';
import { regionenVon } from './regionen';
import { neben, routen } from './routen';
import type { Ergebnis, Handelsregel, Markt, Partie, Staat, Vertrag } from './typen';
import { zufall } from './zufall';

const N = OFFEN.length;
/** Staaten der Weltkarte. Tests stellen manchmal noch einen weiteren auf die Heimatkarte. */
export const weltstaaten = (p: Partie): Staat[] => p.staaten.slice(0, N);

/* ---------- Beziehungen ---------- */

export const beziehung = (p: Partie, a: number, b: number): number => p.beziehungen[a * N + b] ?? 0;
export function aendereBeziehung(p: Partie, a: number, b: number, um: number): void {
  if (a === b) return;
  p.beziehungen[a * N + b] = p.beziehungen[b * N + a] = klemme(beziehung(p, a, b) + um, -100, 100);
}
export const sindNachbarn = (p: Partie, a: number, b: number): boolean => regionenVon(p, a).some(i => regionenVon(p, b).some(j => neben(i, j)));
export const ausgangswert = (p: Partie, a: number, b: number): number => BEZIEHUNG.start + (sindNachbarn(p, a, b) ? BEZIEHUNG.nachbar : 0);

/* ---------- Regeln ---------- */

export function setzeRegel(p: Partie, s: Staat, ware: Ware, regel: Handelsregel | null): Ergebnis {
  if (!WAREN[ware]) return { ok: false, grund: 'Diese Ware gibt es nicht.' };
  if (s.regeln[ware]?.art !== regel?.art) s.regelSeit[ware] = monat(p);
  if (!regel) { delete s.regeln[ware]; return { ok: true }; }
  if ((regel.art !== 'kaufen' && regel.art !== 'verkaufen') || !Number.isFinite(regel.schwelle) || !Number.isFinite(regel.preis)) return { ok: false, grund: 'Diese Regel ist ungültig.' };
  s.regeln[ware] = { art: regel.art, schwelle: Math.round(klemme(regel.schwelle, 0, MARKT.schwelleHoechstens)), preis: klemme(regel.preis, 0.3, MARKT.hoechst * 1.5) };
  return { ok: true };
}

/* ---------- Verträge ---------- */

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
type Entwurf = Pick<Vertrag, 'von' | 'an' | 'ware' | 'menge' | 'preis'>;
export const vertraegeVon = (p: Partie, nr: number): Vertrag[] => p.vertraege.filter(v => v.von === nr || v.an === nr);
/** Vereinbarte Mengen im Monat: Zufluss minus Abfluss */
export const vertragsfluss = (p: Partie, nr: number, ware: Ware): number => p.vertraege.reduce((n, v) => n + (v.ware !== ware ? 0 : v.an === nr ? v.menge : v.von === nr ? -v.menge : 0), 0);

export function vertragProblem(p: Partie, v: Entwurf): string | null {
  const r = routen(p)[v.von]?.[v.an];
  if (!p.staaten[v.von] || !p.staaten[v.an] || v.von === v.an || !WAREN[v.ware]) return 'Dieser Vertrag ergibt keinen Sinn.';
  if (!Number.isInteger(v.menge) || v.menge < 1 || v.menge > VERTRAG.mengeHoechstens) return `Möglich sind 1 bis ${VERTRAG.mengeHoechstens} im Monat.`;
  if (!r) return 'Dorthin führt kein Weg.';
  const belegt = p.vertraege.reduce((n, x) => n + ((x.von === v.von && x.an === v.an) || (x.von === v.an && x.an === v.von) ? x.menge : 0), 0);
  if (belegt + v.menge > r.menge) return `Auf dem Weg ist nur noch Platz für ${Math.max(0, Math.floor(r.menge - belegt))} im Monat. Straßen, Bahn und Häfen schaffen mehr.`;
  if (p.vertraege.some(x => x.ware === v.ware && ((x.von === v.von && x.an === v.an) || (x.von === v.an && x.an === v.von)))) return `Über ${WAREN[v.ware].name} habt ihr schon einen Vertrag.`;
  if ([v.von, v.an].some(nr => vertraegeVon(p, nr).length >= VERTRAG.jeStaat)) return 'Mehr Verträge lassen sich nicht überblicken.';
  return null;
}

/** Wie ein Staat über einen Vertrag denkt. Der Grund steht so auch in der Oberfläche. */
export function bewerteVertrag(p: Partie, nr: number, v: Entwurf): { ja: boolean; grund: string } {
  const anderer = v.von === nr ? v.an : v.von, bez = beziehung(p, nr, anderer), s = p.staaten[nr], ware = WAREN[v.ware].name;
  if (bez < BEZIEHUNG.vertragAb) return { ja: false, grund: `Unser Verhältnis ist zu schlecht für Verträge.` };
  const b = bilanz(p, nr, true), rest = b.zu[v.ware] - b.ab[v.ware] + vertragsfluss(p, nr, v.ware), markt = p.markt[v.ware].preis, monate = 6;
  if (v.von === nr) {
    if (rest + s.vorrat[v.ware] / (monate * 2) < v.menge) return { ja: false, grund: `So viel ${ware} haben wir nicht übrig.` };
    return v.preis >= markt * (0.96 - bez / 500) ? { ja: true, grund: 'Der Preis stimmt.' } : { ja: false, grund: 'Dafür bekommen wir anderswo mehr.' };
  }
  const fracht = routen(p)[v.von][nr]?.fracht ?? 0, braucht = Math.max(0, -rest) + Math.max(0, (s.regeln[v.ware]?.art === 'kaufen' ? s.regeln[v.ware]!.schwelle : 0) - s.vorrat[v.ware]) / monate;
  if (braucht < v.menge * 0.6) return { ja: false, grund: `Wir brauchen nicht so viel ${ware}.` };
  if (s.geld < (v.preis + fracht) * v.menge * 2) return { ja: false, grund: 'Das können wir uns nicht leisten.' };
  return v.preis <= markt * (1.06 + bez / 500) ? { ja: true, grund: 'Das hilft uns.' } : { ja: false, grund: 'Das ist uns zu teuer.' };
}

function unterschreibe(p: Partie, v: Entwurf): void {
  p.vertraege.push({ nr: ++p.nummer, von: v.von, an: v.an, ware: v.ware, menge: v.menge, preis: v.preis, bis: monat(p) + VERTRAG.monate, flaute: 0 });
  aendereBeziehung(p, v.von, v.an, BEZIEHUNG.vertrag);
}

export function bieteVertrag(p: Partie, s: Staat, a: { mit: number; richtung: 'kaufen' | 'verkaufen'; ware: Ware; menge: number; preis: number }, grund = ''): Ergebnis {
  const v: Entwurf = { von: a.richtung === 'verkaufen' ? s.nr : a.mit, an: a.richtung === 'verkaufen' ? a.mit : s.nr, ware: a.ware, menge: a.menge, preis: a.preis };
  const problem = vertragProblem(p, v), ueblich = p.markt[a.ware]?.preis ?? 0;
  if (problem) return nein(problem);
  if (!(a.preis >= ueblich * (VERTRAG.preisVon - 0.01) && a.preis <= ueblich * (VERTRAG.preisBis + 0.01))) return nein('Dieser Preis ist abwegig.');
  const m = p.staaten[a.mit];
  if (m.kern) {
    const w = bewerteVertrag(p, a.mit, v);
    if (!w.ja) { aendereBeziehung(p, s.nr, a.mit, BEZIEHUNG.abgelehnt); return nein(`${m.profil.name} lehnt ab: ${w.grund}`); }
    unterschreibe(p, v);
    return { ok: true };
  }
  if (p.angebote.some(x => x.von === v.von && x.an === v.an)) return nein('Ein Angebot liegt schon auf dem Tisch.');
  p.angebote.push({ nr: ++p.nummer, ...v, bis: monat(p) + VERTRAG.frist, grund });
  melde(p, m.nr, `${s.profil.name} bietet einen Vertrag an: ${v.menge} ${WAREN[v.ware].name} im Monat ${v.von === s.nr ? 'liefern' : 'kaufen'}.`, 'info');
  return { ok: true };
}

export function antworte(p: Partie, s: Staat, nr: number, ja: boolean): Ergebnis {
  const a = p.angebote.find(x => x.nr === nr && (x.von === s.nr || x.an === s.nr));
  if (!a) return nein('Dieses Angebot gilt nicht mehr.');
  const problem = ja ? vertragProblem(p, a) : null;
  if (problem) return nein(problem);
  p.angebote = p.angebote.filter(x => x !== a);
  if (ja) unterschreibe(p, a); else aendereBeziehung(p, a.von, a.an, BEZIEHUNG.abgelehnt);
  return { ok: true };
}

export function kuendige(p: Partie, s: Staat, nr: number): Ergebnis {
  const v = p.vertraege.find(x => x.nr === nr && (x.von === s.nr || x.an === s.nr));
  if (!v) return nein('Diesen Vertrag gibt es nicht mehr.');
  const anderer = v.von === s.nr ? v.an : v.von;
  p.vertraege = p.vertraege.filter(x => x !== v);
  aendereBeziehung(p, s.nr, anderer, BEZIEHUNG.gekuendigt);
  s.ansehen -= 3;
  melde(p, anderer, `${s.profil.name} kündigt den Vertrag über ${WAREN[v.ware].name}.`, 'warnung');
  return { ok: true };
}

/* ---------- Monat ---------- */

/** Liefert Ware von einem Staat zum anderen und rechnet ab. Gibt zurück, wie viel wirklich ging. */
function liefere(p: Partie, von: Staat, an: Staat, ware: Ware, menge: number, preis: number, fracht: number): number {
  const n = Math.min(menge, von.vorrat[ware], an.geld / (preis + fracht));
  if (!(n > 0.05)) return 0;
  von.vorrat[ware] -= n; an.vorrat[ware] += n;
  von.geld += n * preis; an.geld -= n * (preis + fracht);
  von.buch.ab[ware] += n; von.buch.ausfuhr[ware] += n; von.buch.handel += n * preis; von.zaehler.ausfuhr += n * preis;
  an.buch.zu[ware] += n; an.buch.einfuhr[ware] += n; an.buch.handel -= n * (preis + fracht);
  p.stroeme.push({ von: von.nr, an: an.nr, ware, menge: n, preis });
  return n;
}

export function handelsmonat(p: Partie): void {
  const wege = routen(p), m = monat(p), staaten = weltstaaten(p), platz = staaten.map((_, a) => staaten.map((_, b) => wege[a][b]?.menge ?? 0));
  p.stroeme = [];
  const nimmPlatz = (a: number, b: number, n: number) => { platz[a][b] -= n; platz[b][a] -= n; };

  for (const v of [...p.vertraege]) {
    const route = wege[v.von][v.an], n = route ? liefere(p, p.staaten[v.von], p.staaten[v.an], v.ware, Math.min(v.menge, platz[v.von][v.an]), v.preis, route.fracht) : 0;
    nimmPlatz(v.von, v.an, n);
    v.flaute = n < v.menge / 2 ? v.flaute + 1 : 0;
    aendereBeziehung(p, v.von, v.an, v.flaute ? 0 : BEZIEHUNG.vertragMonat);
    if (v.flaute >= VERTRAG.geduld) {
      const schuld = p.staaten[v.von].vorrat[v.ware] < 1 ? v.von : v.an;
      p.vertraege = p.vertraege.filter(x => x !== v);
      aendereBeziehung(p, v.von, v.an, BEZIEHUNG.geplatzt);
      p.staaten[schuld].ansehen -= 4;
      for (const nr of [v.von, v.an]) melde(p, nr, `Vertrag über ${WAREN[v.ware].name} mit ${p.staaten[nr === v.von ? v.an : v.von].profil.name} geplatzt: ${schuld === nr ? 'Du konntest' : 'Die Gegenseite konnte'} nicht ${schuld === v.von ? 'liefern' : 'zahlen'}.`, 'warnung');
    } else if (m >= v.bis) {
      p.vertraege = p.vertraege.filter(x => x !== v);
      for (const nr of [v.von, v.an]) melde(p, nr, `Vertrag über ${WAREN[v.ware].name} mit ${p.staaten[nr === v.von ? v.an : v.von].profil.name} ist ausgelaufen.`, 'info');
    }
  }
  p.angebote = p.angebote.filter(a => a.bis > m);

  for (const ware of WARENLISTE) markte(p, ware, staaten, wege, platz, nimmPlatz);
  for (let a = 0; a < staaten.length; a++) for (let b = a + 1; b < staaten.length; b++) {
    const n = p.stroeme.reduce((x, s) => x + ((s.von === a && s.an === b) || (s.von === b && s.an === a) ? s.menge : 0), 0), jetzt = beziehung(p, a, b);
    if (n && jetzt < BEZIEHUNG.durchHandelBis) aendereBeziehung(p, a, b, Math.min(BEZIEHUNG.hoechstensDurchHandel, n * BEZIEHUNG.jeHandel));
    aendereBeziehung(p, a, b, (ausgangswert(p, a, b) - jetzt) * BEZIEHUNG.rueckkehr);
  }
}

/** Hängt den neuen Preis an den Verlauf und lässt den ältesten fallen. */
export function merkePreis(m: Markt): void {
  m.verlauf.push(Math.round(m.preis * 100) / 100);
  if (m.verlauf.length > WELTMARKT.verlauf) m.verlauf.shift();
}

/** Weltmarkt einer Ware: Wer am billigsten liefern kann, liefert zuerst. Danach bewegt sich der Preis. */
function markte(p: Partie, ware: Ware, staaten: Staat[], wege: ReturnType<typeof routen>, platz: number[][], nimmPlatz: (a: number, b: number, n: number) => void): void {
  const markt = p.markt[ware], ueblich = GRUNDPREIS[ware], { preis } = markt;
  const bietet = staaten.map(s => { const r = s.regeln[ware]; return r?.art === 'verkaufen' && preis >= r.preis * ueblich ? Math.max(0, s.vorrat[ware] - r.schwelle) : 0; });
  const sucht = staaten.map(s => { const r = s.regeln[ware]; return r?.art === 'kaufen' ? Math.max(0, r.schwelle - s.vorrat[ware]) : 0; });
  markt.angebot = bietet.reduce((a, b) => a + b, 0);
  markt.nachfrage = sucht.reduce((a, b) => a + b, 0);
  const paare: { a: number; b: number; fracht: number; rang: number }[] = [];
  bietet.forEach((n, a) => { if (n) sucht.forEach((m, b) => {
    const r = wege[a][b], bez = beziehung(p, a, b);
    if (m && r && bez >= BEZIEHUNG.handelAb) paare.push({ a, b, fracht: r.fracht, rang: r.fracht * (1 - bez / 250) });
  }); });
  for (const { a, b, fracht } of paare.sort((x, y) => x.rang - y.rang || x.a - y.a || x.b - y.b)) {
    if (preis + fracht > staaten[b].regeln[ware]!.preis * ueblich) continue;
    const n = liefere(p, staaten[a], staaten[b], ware, Math.min(bietet[a], sucht[b], platz[a][b]), preis, fracht);
    bietet[a] -= n; sucht[b] -= n; nimmPlatz(a, b, n);
  }
  const { kauft, verkauft } = haendler(p, ware, staaten, bietet, sucht);
  const rauf = markt.nachfrage + kauft, runter = markt.angebot * MARKT.angebotZaehlt + verkauft, druck = (rauf - runter) / Math.max(4, rauf + runter);
  const lage = weltlageFuer(p, ware)?.faktor ?? 1, ziel = ueblich * lage;
  markt.vorher = preis;
  markt.preis = klemme(preis * (1 + MARKT.schritt * druck) + (ziel - preis) * (lage === 1 ? MARKT.rueckkehr : 0.18), ueblich * MARKT.tiefst, ueblich * MARKT.hoechst);
  merkePreis(markt);
}

/** Was danach noch übrig ist oder fehlt, geht über Zwischenhändler. Alle bekommen denselben Anteil. */
function haendler(p: Partie, ware: Ware, staaten: Staat[], bietet: number[], sucht: number[]): { kauft: number; verkauft: number } {
  const h = MARKT.haendler, ueblich = GRUNDPREIS[ware], { preis } = p.markt[ware], hoch = preis / ueblich, mehr = 1 + monat(p) / 12 * h.jeJahr;
  const kauft = h.kauft[ware] * mehr * klemme(2 - hoch, 0, 1.6), verkauft = h.verkauft[ware] * mehr * klemme(hoch - 0.6, 0, 1.6);
  const uebrig = bietet.filter(n => n > 0.1).length, fehlt = sucht.filter(n => n > 0.1).length, teuer = preis * h.spanneVerkauf;
  staaten.forEach((s, i) => {
    if (bietet[i] > 0.1) {
      const gut = Math.min(bietet[i], kauft / uebrig), rest = (bietet[i] - gut) * h.ramsch, n = gut + rest, erloes = gut * preis * h.spanneKauf + rest * ueblich * h.ramschpreis;
      if (n < 0.05) return;
      s.vorrat[ware] -= n; s.geld += erloes; s.buch.ab[ware] += n; s.buch.ausfuhr[ware] += n; s.buch.handel += erloes; s.zaehler.ausfuhr += erloes;
      p.stroeme.push({ von: s.nr, an: -1, ware, menge: n, preis: erloes / n });
    }
    if (sucht[i] > 0.1 && teuer <= s.regeln[ware]!.preis * ueblich) {
      const n = Math.min(sucht[i], verkauft / fehlt, s.geld / teuer);
      if (n < 0.05) return;
      s.vorrat[ware] += n; s.geld -= n * teuer; s.buch.zu[ware] += n; s.buch.einfuhr[ware] += n; s.buch.handel -= n * teuer;
      p.stroeme.push({ von: -1, an: s.nr, ware, menge: n, preis: teuer });
    }
  });
  return { kauft, verkauft };
}

/** Die Weltlage, die den Preis dieser Ware gerade bewegt, oder null. Eine nur angekündigte zählt noch nicht. */
export function weltlageFuer(p: Partie, w: Ware): (typeof WELTLAGEN)[number] | null {
  const l = p.weltlage;
  return l && monat(p) >= l.ab && WELTLAGEN[l.nr].ware === w ? WELTLAGEN[l.nr] : null;
}

/** Alle paar Jahre gerät der Weltmarkt durcheinander. Anzeichen gibt es vorher, damit man sich eindecken kann. */
export function weltlageMonat(p: Partie): void {
  const m = monat(p), sage = (text: string, art: 'warnung' | 'info') => { for (const s of weltstaaten(p)) melde(p, s.nr, `Weltmarkt: ${text}`, art); };
  if (p.weltlage && m >= p.weltlage.bis) p.weltlage = null;
  if (p.weltlage) {
    const w = WELTLAGEN[p.weltlage.nr];
    if (m === p.weltlage.ab) sage(w.text, w.faktor > 1 ? 'warnung' : 'info');
    return;
  }
  if (m < p.weltlageAb - WELTLAGE_REGEL.vorher) return;
  const nr = Math.floor(zufall(p) * WELTLAGEN.length), w = WELTLAGEN[nr], ab = p.weltlageAb;
  p.weltlage = { nr, ab, bis: ab + w.monate };
  p.weltlageAb = ab + w.monate + WELTLAGE_REGEL.von + Math.floor(zufall(p) * (WELTLAGE_REGEL.bis - WELTLAGE_REGEL.von));
  sage(`${w.vorbote} In ${WELTLAGE_REGEL.vorher} Monaten könnte ${WAREN[w.ware].name} ${w.faktor > 1 ? 'teurer' : 'billiger'} werden.`, 'info');
}

