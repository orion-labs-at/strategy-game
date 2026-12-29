import {
  GESETZE, GESETZLISTE, gesetzwerte, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, STIMMUNG, STREIK, VERSPRECHEN, VERSPRECHEN_REGEL, WAHL,
  type Gesetz, type Partei, type Stufe, type Versprechen,
} from '../werte/politik';
import { PRESSE } from '../werte/presse';
import { imBezirk } from '../werte/themen';
import { VOLK } from '../werte/wirtschaft';
import { je, klemme } from './felder';
import { gewinnbremse, gibAus } from './haushalt';
import { anzahl, arbeitskraefte, monat, stellen, wohnraum } from './kennzahlen';
import { melde } from './meldungen';
import { drucke, druckeGesetz, presseMonat } from './presse';
import { fuehle, stoss, ursachen } from './stimmung';
import { pruefeUmsturz, wahlMonat } from './wahl';
import { zufall } from './zufall';
import type { Ergebnis, Grund, Partie, Politik, Staat } from './typen';

export function neuePolitik(): Politik {
  return {
    stimmung: je(GRUPPENLISTE, () => STIMMUNG.start), gruende: je(GRUPPENLISTE, () => []), zustimmung: STIMMUNG.start, verlauf: [STIMMUNG.start], gueter: 0,
    gesetze: je(GESETZLISTE, g => GESETZE[g].start), wechsel: {}, gesperrt: {}, sitze: je(PARTEILISTE, p => PARTEIEN[p].sitze),
    antrag: null, zusagen: [], groll: {}, redeAb: 0, versprechen: null, glaubwuerdig: 1, wahl: WAHL.erste, letzteWahl: null, besuchAb: 0, gefahr: 0,
    zeitung: [], druck: { naechste: PRESSE.lageAlle - 1, themen: [], zaehler: {} },
  };
}

/* ---------- Wirkung der Gesetze ---------- */

/** Summe einer Wirkung über alle Gesetze. Neue Gesetze laufen über sechs Monate an, alte klingen genauso aus. */
export function wirkung(p: Partie, s: Staat, wert: (st: Stufe) => number | undefined): number {
  let summe = 0;
  for (const g of GESETZLISTE) {
    const { stufen } = gesetzwerte(g), jetzt = wert(stufen[s.politik.gesetze[g]]) ?? 0, w = s.politik.wechsel[g];
    if (!w) { summe += jetzt; continue; }
    const anteil = Math.min(1, (monat(p) - w.seit) / PARLAMENT.anlauf);
    summe += (wert(stufen[w.von]) ?? 0) * (1 - anteil) + jetzt * anteil;
  }
  return summe;
}

/** Faktor aus Gesetzen und Gewinnsteuer auf das Arbeitstempo eines Betriebs */
export function politikTempo(p: Partie, s: Staat, art: 'hof' | 'industrie' | 'andere'): number {
  const mehr = wirkung(p, s, st => (st.tempo?.alle ?? 0) + (art === 'hof' ? st.tempo?.hoefe ?? 0 : art === 'industrie' ? st.tempo?.industrie ?? 0 : 0));
  return 1 + mehr - (art === 'industrie' ? gewinnbremse(s.steuern.gewinn) : 0);
}

/* ---------- Parlament ---------- */

export interface Haltung { partei: Partei; sitze: number; wert: number; ja: number; gruende: Grund[] }

export function haltungen(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): Haltung[] {
  const q = s.politik, m = monat(p), { stufen } = gesetzwerte(gesetz), antrag = q.antrag?.gesetz === gesetz && q.antrag.stufe === stufe ? q.antrag : null;
  return PARTEILISTE.map(partei => {
    const { gruppe } = PARTEIEN[partei];
    const gruende: Grund[] = [['Programm', klemme((stufen[stufe].programm[partei] ?? 0) - (stufen[q.gesetze[gesetz]].programm[partei] ?? 0), -40, 40)]];
    // Die eigene Partei steht hinter dir, solange du oben bist.
    gruende.push(gruppe ? ['Laune der Wähler', klemme((q.stimmung[gruppe] - 50) * 0.7, -20, 20)] : ['Deine Partei', klemme(20 + (q.zustimmung - 45), 0, 25)]);
    if (antrag?.zusagen.includes(partei)) gruende.push(['Deine Zusage', PARLAMENT.zusage]);
    if (antrag?.rede) gruende.push(['Druck der Straße', PARLAMENT.rede * klemme((q.zustimmung - 35) / 25, 0, 1.25)]);
    if ((q.groll[partei] ?? -1) > m) gruende.push(['Gebrochene Zusage', PARLAMENT.groll]);
    const wert = gruende.reduce((n, [, w]) => n + w, 0), sitze = q.sitze[partei];
    return { partei, sitze, wert, ja: wert > 0 ? sitze : wert >= PARLAMENT.halbAb ? Math.floor(sitze / 2) : 0, gruende };
  });
}

export const noetig = (g: Gesetz): number => gesetzwerte(g).verfassung ? PARLAMENT.verfassungsmehrheit : PARLAMENT.mehrheit;

/** Das Gesetz, das eine Partei am liebsten hätte und noch nicht hat */
export function wunsch(s: Staat, partei: Partei): { gesetz: Gesetz; stufe: number } | null {
  let best: { gesetz: Gesetz; stufe: number } | null = null, wert = 15;
  for (const gesetz of GESETZLISTE) {
    if (gesetz === s.politik.antrag?.gesetz) continue;
    const { stufen } = gesetzwerte(gesetz), jetzt = stufen[s.politik.gesetze[gesetz]].programm[partei] ?? 0;
    stufen.forEach((st, stufe) => { const w = (st.programm[partei] ?? 0) - jetzt; if (stufe !== s.politik.gesetze[gesetz] && w > wert) { wert = w; best = { gesetz, stufe }; } });
  }
  return best;
}

const nein = (grund: string): Ergebnis => ({ ok: false, grund });
const in_ = (n: number): string => n === 1 ? 'in einem Monat' : `in ${n} Monaten`;

export function stelleAntrag(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): Ergebnis {
  const q = s.politik, m = monat(p), w = gesetzwerte(gesetz);
  if (!w || !w.stufen[stufe]) return nein('Dieses Gesetz gibt es nicht.');
  if (q.antrag) return nein('Das Parlament berät schon über einen Antrag. Warte die Abstimmung ab oder zieh ihn zurück.');
  if (q.gesetze[gesetz] === stufe) return nein('Das gilt bereits.');
  if ((q.gesperrt[gesetz] ?? 0) > m) return nein(`Darüber wurde gerade erst abgestimmt. Wieder möglich ${in_(q.gesperrt[gesetz]! - m)}.`);
  q.antrag = { gesetz, stufe, am: m + PARLAMENT.beratung, rede: false, zusagen: [] };
  melde(p, s.nr, `Antrag im Parlament: ${w.name}, ${w.stufen[stufe].name}. Abstimmung ${in_(PARLAMENT.beratung)}.`, 'info');
  return { ok: true };
}

export function zieheZurueck(p: Partie, s: Staat): Ergebnis {
  const q = s.politik;
  if (!q.antrag) return nein('Es gibt keinen Antrag.');
  // Zusagen, die nur für diesen Antrag galten, sind hinfällig.
  const weg = q.antrag.zusagen;
  q.zusagen = q.zusagen.filter(z => !weg.includes(z.partei));
  q.gesperrt[q.antrag.gesetz] = monat(p) + 2;
  q.antrag = null;
  return { ok: true };
}

export function sageZu(p: Partie, s: Staat, partei: Partei): Ergebnis {
  const q = s.politik;
  if (!q.antrag) return nein('Ohne Antrag gibt es nichts zu verhandeln.');
  if (partei === 'volksbund' || !PARTEIEN[partei]) return nein('Deine eigene Partei musst du nicht kaufen.');
  if (q.zusagen.some(z => z.partei === partei)) return nein('Dieser Partei schuldest du schon ein Gesetz.');
  if ((q.groll[partei] ?? -1) > monat(p)) return nein('Diese Partei glaubt dir nach dem Wortbruch nichts mehr.');
  const w = wunsch(s, partei);
  if (!w) return nein('Diese Partei hat gerade keinen Wunsch offen.');
  q.zusagen.push({ partei, ...w, bis: monat(p) + PARLAMENT.zusageFrist });
  q.antrag.zusagen.push(partei);
  return { ok: true };
}

export function halteRede(p: Partie, s: Staat): Ergebnis {
  const q = s.politik, m = monat(p);
  if (!q.antrag) return nein('Eine Rede hilft nur, solange ein Antrag läuft.');
  if (q.antrag.rede) return nein('Du hast zu diesem Antrag schon gesprochen.');
  if (q.redeAb > m) return nein(`Zu viele Reden nutzen sich ab. Wieder möglich ${in_(q.redeAb - m)}.`);
  if (s.geld < PARLAMENT.redeKosten) return nein(`Eine Rede im Rundfunk kostet ${PARLAMENT.redeKosten} Geld.`);
  gibAus(s, 'entscheidungen', PARLAMENT.redeKosten);
  q.redeAb = m + PARLAMENT.redeSperre;
  q.antrag.rede = true;
  return { ok: true };
}

/* ---------- Versprechen ---------- */

/** Warum du das gerade nicht versprechen kannst, oder null */
export function versprechenProblem(p: Partie, s: Staat, was: Versprechen): string | null {
  if (!VERSPRECHEN[was]) return 'Dieses Versprechen gibt es nicht.';
  if (s.politik.versprechen) return 'Löse erst dein laufendes Versprechen ein.';
  if (was === 'truemmer' && anzahl(p, s.nr, 'ruine') < VERSPRECHEN_REGEL.truemmer) return 'So viele Trümmerfelder gibt es gar nicht mehr.';
  return istErfuellt(p, s, was) ? 'Das ist längst erreicht. Damit beeindruckst du niemanden.' : null;
}

export function versprich(p: Partie, s: Staat, was: Versprechen): Ergebnis {
  const q = s.politik, grund = versprechenProblem(p, s, was);
  if (grund) return nein(grund);
  q.versprechen = { was, bis: monat(p) + VERSPRECHEN_REGEL.frist, stand: s.zaehler.geraeumt };
  stoss(s, 'Dein Versprechen', VERSPRECHEN_REGEL.sofort * q.glaubwuerdig);
  drucke(p, s, 'versprochen', -1, { titel: VERSPRECHEN[was].titel });
  return { ok: true };
}

export function istErfuellt(p: Partie, s: Staat, was: Versprechen): boolean {
  const R = VERSPRECHEN_REGEL, k = arbeitskraefte(p, s.nr);
  switch (was) {
    case 'wohnraum': return s.bezirke.reduce((n, b) => n + b.suchende, 0) <= s.einwohner * R.ohneWohnung && wohnraum(p, s.nr) - s.einwohner >= R.freiePlaetze;
    case 'brot': return s.vorrat.nahrung >= Math.max(R.nahrung, s.einwohner * VOLK.nahrung * R.nahrungMonate);
    case 'gueter': return s.politik.gueter >= R.gueter;
    case 'arbeit': return k > 0 && 1 - Math.min(k, stellen(p, s.nr)) / k <= R.ohneArbeit;
    // Gezählt wird erst ab dem Versprechen.
    case 'truemmer': return s.politik.versprechen?.was === 'truemmer' && s.zaehler.geraeumt - s.politik.versprechen.stand >= R.truemmer;
  }
}

/* ---------- Monatswechsel ---------- */

function stimmeAb(p: Partie, s: Staat): void {
  const q = s.politik, a = q.antrag!, w = gesetzwerte(a.gesetz), h = haltungen(p, s, a.gesetz, a.stufe), ja = h.reduce((n, x) => n + x.ja, 0), brauche = noetig(a.gesetz), durch = ja >= brauche;
  const m = monat(p), name = `${w.name}, ${w.stufen[a.stufe].name}`, von = q.gesetze[a.gesetz];
  q.antrag = null;
  q.gesperrt[a.gesetz] = m + PARLAMENT.sperre;
  melde(p, s.nr, `${durch ? 'Angenommen' : 'Abgelehnt'}: ${name}. ${ja} von ${brauche} nötigen Stimmen.`, durch ? 'gut' : 'warnung');
  if (durch) {
    q.wechsel[a.gesetz] = { von, seit: m };
    q.gesetze[a.gesetz] = a.stufe;
    q.zusagen = q.zusagen.filter(z => !(z.gesetz === a.gesetz && z.stufe === a.stufe));
    druckeGesetz(p, s, a.gesetz, von, a.stufe);
  } else {
    // Wer trotz Zusage gescheitert ist, schuldet nichts.
    q.zusagen = q.zusagen.filter(z => !a.zusagen.includes(z.partei));
    stoss(s, 'Niederlage im Parlament', -2);
    drucke(p, s, 'abgelehnt', -1, { titel: name, n: ja });
  }
}

function pruefeZusagen(p: Partie, s: Staat): void {
  const q = s.politik, m = monat(p);
  for (const z of q.zusagen.filter(x => m >= x.bis)) {
    // Wer den versprochenen Antrag gerade verhandelt, bekommt Aufschub bis zur Abstimmung.
    if (q.antrag?.gesetz === z.gesetz && q.antrag.stufe === z.stufe) { z.bis = q.antrag.am + 1; continue; }
    q.zusagen = q.zusagen.filter(x => x !== z);
    q.groll[z.partei] = m + PARLAMENT.grollMonate;
    q.glaubwuerdig = klemme(q.glaubwuerdig - 0.2, 0.1, 1);
    const { name, gruppe } = PARTEIEN[z.partei], was = gesetzwerte(z.gesetz).name;
    if (gruppe) stoss(s, 'Gebrochene Zusage', { [gruppe]: -9 });
    melde(p, s.nr, `Zusage gebrochen: ${name} wartet noch auf ${was} und stimmt vorerst gegen dich.`, 'warnung');
    drucke(p, s, 'zusageGebrochen', -1, { titel: name });
  }
  if (q.versprechen && m >= q.versprechen.bis) {
    const { was } = q.versprechen, { titel } = VERSPRECHEN[was], gehalten = istErfuellt(p, s, was);
    q.versprechen = null;
    stoss(s, gehalten ? 'Versprechen gehalten' : 'Versprechen gebrochen', gehalten ? VERSPRECHEN_REGEL.gehalten : VERSPRECHEN_REGEL.gebrochen);
    q.glaubwuerdig = klemme(q.glaubwuerdig + (gehalten ? 0.25 : -0.4), 0.1, 1);
    melde(p, s.nr, gehalten ? `Versprechen gehalten: ${titel}.` : `Versprechen gebrochen: ${titel}. Das Vertrauen bröckelt.`, gehalten ? 'gut' : 'warnung');
    drucke(p, s, gehalten ? 'gehalten' : 'gebrochen', -1, { titel });
  }
}

/** Kippt die Stimmung in einem Bezirk, wird ein Streik angekündigt. Wer sie rechtzeitig hebt, wendet ihn ab. */
function streikMonat(p: Partie, s: Staat): void {
  const m = monat(p), friede = wirkung(p, s, st => st.friede);
  s.bezirke.forEach((b, i) => {
    const wo = imBezirk(b.name);
    if (!b.streik) {
      if (m < b.streikAb) return;
      const gruppe = (['arbeiter', 'bauern'] as const).find(g => b.stimmung[g] < STREIK.unter);
      if (!gruppe || zufall(p) >= STREIK.risiko * (gruppe === 'arbeiter' ? 1 - friede : 1)) return;
      b.streik = { gruppe, ab: m + STREIK.vorlauf, bis: m + STREIK.vorlauf + STREIK.monate };
      melde(p, s.nr, `${gruppe === 'arbeiter' ? 'Die Arbeiter' : 'Die Bauern'} ${wo} drohen mit Streik ${in_(STREIK.vorlauf)}. Hebst du dort die Stimmung, fällt er aus.`, 'warnung');
      drucke(p, s, 'streikDroht', i);
      return;
    }
    const { gruppe, ab, bis } = b.streik;
    if (m <= ab && b.stimmung[gruppe] >= STREIK.abgewendetAb) {
      b.streik = null;
      b.streikAb = m + STREIK.pause;
      melde(p, s.nr, `Der Streik ${wo} ist abgewendet.`, 'gut');
      drucke(p, s, 'streikAbgewendet', i);
    } else if (m === ab) {
      melde(p, s.nr, gruppe === 'arbeiter' ? `Streik ${wo}: Drei Monate lang stehen dort Stahlwerke und Fabriken still.` : `Bauernstreik ${wo}: Drei Monate lang liefern die Höfe kaum noch etwas.`, 'warnung');
      drucke(p, s, gruppe === 'arbeiter' ? 'streik' : 'streikBauern', i);
    } else if (m >= bis) {
      b.streik = null;
      b.streikAb = m + STREIK.pause;
      melde(p, s.nr, `Der Streik ${wo} ist vorbei. Es wird wieder gearbeitet.`, 'info');
    }
  });
}

/** Politischer Teil des Monatswechsels, nach Verbrauch und Steuern */
export function politikMonat(p: Partie, s: Staat, gueterAnteil: number): void {
  const q = s.politik, m = monat(p);
  q.gueter = q.gueter * 0.6 + gueterAnteil * 0.4;
  q.glaubwuerdig = klemme(q.glaubwuerdig + 0.015, 0, 1);
  if (q.antrag && m >= q.antrag.am) stimmeAb(p, s);
  pruefeZusagen(p, s);
  const alle = ursachen(p, s);
  fuehle(p, s, alle);
  streikMonat(p, s);
  if (pruefeUmsturz(p, s)) return;
  presseMonat(p, s, alle);
  wahlMonat(p, s);
}
