import {
  GESETZE, GESETZLISTE, gesetzwerte, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, STIMMUNG, STEUERDRUCK, STREIK, VERSPRECHEN, VERSPRECHEN_REGEL, VERSPRECHENLISTE, WAHL, WAHLVERSPRECHEN,
  type Gesetz, type Partei, type Stufe, type Versprechen,
} from '../werte/politik';
import { PRESSE } from '../werte/presse';
import { anzahlText, gross, imBezirk, inMonaten as in_ } from '../werte/themen';
import { VOLK, WOHNEN } from '../werte/wirtschaft';
import { zaehleErfolg } from './amtszeit';
import { je, klemme } from './felder';
import { druckeGegnerMonat, gegnerMonat } from './gegner';
import { gewinnbremse, gibAus, saldo } from './haushalt';
import { anzahl, arbeitskraefte, monat, stellen, wohnraum } from './kennzahlen';
import { lagewerte } from './lagewerte';
import { melde } from './meldungen';
import { drucke, druckeGesetz, presseMonat } from './presse';
import { fuehle, stoss, ursachen } from './stimmung';
import { merkeGesetz, treueMonat } from './treue';
import { pruefeUmsturz, wahlMonat, type Urnen } from './wahl';
import type { Bezirk, Ergebnis, Grund, Partie, Politik, Staat } from './typen';
import { monatsfaktor } from './zeit';

export function neuePolitik(): Politik {
  return {
    stimmung: je(GRUPPENLISTE, () => STIMMUNG.start), gruende: je(GRUPPENLISTE, () => []), zustimmung: STIMMUNG.start, verlauf: [STIMMUNG.start], gueter: 0,
    gesetze: je(GESETZLISTE, g => GESETZE[g].start), bezahlt: 1, wechsel: {}, gesperrt: {}, sitze: je(PARTEILISTE, p => PARTEIEN[p].sitze),
    antrag: null, zusagen: [], groll: {}, redeAb: 0, versprechen: null, wahlrede: -1, glaubwuerdig: 1, wahl: WAHL.erste, letzteWahl: null, besuchAb: 0, gefahr: 0,
    zeitung: [], druck: { naechste: PRESSE.lageAlle - 1, themen: [], zaehler: {} },
  };
}

/* ---------- Wirkung der Gesetze ---------- */

/** Was von einem Gesetz ankommt: Kostet es Geld, das nicht da ist, wirkt nur der bezahlte Teil. */
export const bezahlterTeil = (s: Staat, st: Stufe): number => st.kosten ? s.politik.bezahlt : 1;

/** Summe einer Wirkung über alle Gesetze. Neue Gesetze laufen über sechs Monate an, alte klingen genauso aus. */
export const wirkung = (p: Partie, s: Staat, wert: (st: Stufe) => number | undefined): number => summiere(p, s, st => (wert(st) ?? 0) * bezahlterTeil(s, st));
/** Was alle Gesetze im Monat je Einwohner kosten, ob die Kasse es hergibt oder nicht */
export const gesetzkosten = (p: Partie, s: Staat): number => summiere(p, s, st => st.kosten ?? 0);

function summiere(p: Partie, s: Staat, wert: (st: Stufe) => number): number {
  let summe = 0;
  for (const g of GESETZLISTE) {
    const { stufen } = gesetzwerte(g), jetzt = wert(stufen[s.politik.gesetze[g]]), w = s.politik.wechsel[g];
    if (!w) { summe += jetzt; continue; }
    const anteil = Math.min(1, (monat(p) - w.seit) / PARLAMENT.anlauf);
    summe += wert(stufen[w.von]) * (1 - anteil) + jetzt * anteil;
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

/** Warum ein Antrag gerade nicht geht, oder null */
export function antragProblem(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): string | null {
  const q = s.politik, m = monat(p);
  if (!gesetzwerte(gesetz)?.stufen[stufe]) return 'Dieses Gesetz gibt es nicht.';
  if (q.antrag) return 'Das Parlament berät schon über einen Antrag. Warte die Abstimmung ab oder zieh ihn zurück.';
  if (q.gesetze[gesetz] === stufe) return 'Das gilt bereits.';
  return (q.gesperrt[gesetz] ?? 0) > m ? `Darüber wurde gerade erst abgestimmt. Wieder möglich ${in_(q.gesperrt[gesetz]! - m)}.` : null;
}

export function stelleAntrag(p: Partie, s: Staat, gesetz: Gesetz, stufe: number): Ergebnis {
  const q = s.politik, m = monat(p), w = gesetzwerte(gesetz), grund = antragProblem(p, s, gesetz, stufe);
  if (grund) return nein(grund);
  q.antrag = { gesetz, stufe, am: m + PARLAMENT.beratung, rede: false, zusagen: [] };
  melde(p, s.nr, `Antrag im Parlament: ${w.stufen[stufe].beschluss}. Abstimmung ${in_(PARLAMENT.beratung)}.`, 'info');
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

/** Bis wann ein heute gegebenes Wort gehalten sein muss. Vor einer Wahl wird immer abgerechnet. */
const fristEnde = (p: Partie, s: Staat): number => { const m = monat(p), bis = m + VERSPRECHEN_REGEL.frist; return p.frei ? bis : Math.min(bis, s.politik.wahl - 1); };
export const imWahlkampf = (p: Partie, s: Staat): boolean => !p.frei && s.politik.wahl - monat(p) <= WAHL.wahlkampf;

export interface Wortfolgen { /** Sofort bei allen, dann beim Halten oder Brechen */ sofort: number; gehalten: number; gebrochen: number; /** Monate bis zur Abrechnung */ in: number }
/** Was es bringt und kostet, heute sein Wort zu geben. Reine Abfrage. */
export function wortfolgen(p: Partie, s: Staat): Wortfolgen {
  const { sofort, gehalten, gebrochen } = imWahlkampf(p, s) ? WAHLVERSPRECHEN : VERSPRECHEN_REGEL;
  return { sofort: sofort * s.politik.glaubwuerdig, gehalten, gebrochen, in: fristEnde(p, s) - monat(p) };
}

/** Warum du das gerade nicht versprechen kannst, oder null */
export function versprechenProblem(p: Partie, s: Staat, was: Versprechen): string | null {
  const rest = p.frei ? Infinity : s.politik.wahl - monat(p);
  if (!VERSPRECHEN[was]) return 'Dieses Versprechen gibt es nicht.';
  if (s.politik.versprechen) return 'Löse erst dein laufendes Versprechen ein.';
  if (s.amtszeit?.gehalten?.includes(was)) return 'Das hast du seit der letzten Wahl schon versprochen und gehalten. Versprich etwas anderes.';
  if (was === 'truemmer' && anzahl(p, s.nr, 'ruine') < VERSPRECHEN_REGEL.truemmer) return 'So viele Trümmerfelder gibt es gar nicht mehr.';
  if (istErfuellt(p, s, was)) return 'Das ist längst erreicht. Damit beeindruckst du niemanden.';
  if (rest > WAHL.wahlkampf) return WAHLVERSPRECHEN.nurHier.includes(was) ? 'Das hebst du dir für den Wahlkampf auf.' : fristEnde(p, s) - monat(p) < VERSPRECHEN_REGEL.kuerzestens ? 'Bis zur Wahl ist das nicht mehr zu schaffen.' : null;
  if (rest < WAHLVERSPRECHEN.mindestens) return 'So kurz vor der Wahl nimmt dir das niemand mehr ab.';
  return wahlversprechen(p, s).includes(was) ? null : 'Danach fragt im Wahlkampf gerade niemand.';
}

/** Wie leicht ein Versprechen nach heutigem Stand zu halten ist, 0 bis 1. Wer nur stillhalten muss, steht bei 1. */
function aussicht(p: Partie, s: Staat, was: Versprechen): number {
  const R = VERSPRECHEN_REGEL, essen = Math.max(1, s.einwohner * VOLK.nahrung * monatsfaktor(p)), k = Math.max(1, arbeitskraefte(p, s.nr));
  switch (was) {
    case 'keineSteuer': return 1;
    case 'brotpreis': return s.vorrat.nahrung / essen >= WAHLVERSPRECHEN.nahrungMonate * 1.3 ? 0.95 : 0.4;
    case 'brot': return Math.min(0.9, s.vorrat.nahrung / Math.max(R.nahrung, essen * R.nahrungMonate));
    case 'gueter': return Math.min(0.9, s.politik.gueter / R.gueter);
    case 'arbeit': return Math.min(0.9, stellen(p, s.nr) / k);
    case 'truemmer': return 0.5;
    case 'neubau': return 0.3;
    case 'wohnraum': return 0.1;
  }
}

/** So viel Nahrung muss für dieses Wort im Lager liegen. 0, wenn es dabei nicht ums Essen geht */
export function brotsoll(p: Partie, s: Staat, was: Versprechen): number {
  const R = VERSPRECHEN_REGEL, essen = s.einwohner * VOLK.nahrung * monatsfaktor(p);
  return was === 'brot' ? Math.max(R.nahrung, essen * R.nahrungMonate) : was === 'brotpreis' ? essen * WAHLVERSPRECHEN.nahrungMonate : 0;
}

/** Wo ein Versprechen heute steht, damit niemand blind sein Wort gibt und jeder sieht, was noch fehlt */
export function versprechenStand(p: Partie, s: Staat, was: Versprechen): string {
  const R = VERSPRECHEN_REGEL, W = WAHLVERSPRECHEN, k = Math.max(1, arbeitskraefte(p, s.nr)), offen = s.politik.versprechen?.was === was ? s.politik.versprechen : null, jetzt = offen ? standFuer(p, s, was) : 0;
  const brot = `Heute liegen ${Math.floor(s.vorrat.nahrung)} Nahrung im Lager, nötig sind ${Math.ceil(brotsoll(p, s, was))}.`;
  if (offen) switch (was) {
    case 'keineSteuer': return `Heute sind es zusammen ${jetzt} %, erlaubt sind ${offen.stand} %.`;
    case 'brotpreis': if (jetzt > offen.stand) return `Die Verbrauchsteuer liegt bei ${jetzt} %, erlaubt sind ${offen.stand} %.`; break;
    case 'truemmer': return `Bisher sind ${Math.min(R.truemmer, jetzt - offen.stand)} von ${R.truemmer} Feldern geräumt.`;
    case 'neubau': return `Bisher ist Wohnraum für ${Math.round(klemme(jetzt - offen.stand, 0, W.wohnraum))} von ${W.wohnraum} Menschen dazugekommen.`;
  }
  switch (was) {
    case 'keineSteuer': return `Heute sind es zusammen ${standFuer(p, s, was)} %.`;
    case 'brotpreis': case 'brot': return brot;
    case 'gueter': return `Heute gibt es ${Math.round(s.politik.gueter * 100)} von 100 gewünschten Gütern. Nötig sind ${Math.round(R.gueter * 100)}.`;
    case 'arbeit': return `Heute sind ${Math.round(Math.max(0, 1 - stellen(p, s.nr) / k) * 100)} von 100 ohne Arbeit. Erlaubt sind ${Math.round(R.ohneArbeit * 100)}.`;
    case 'truemmer': return `Heute liegen noch ${anzahlText(anzahl(p, s.nr, 'ruine'), 'Feld', 'Felder')} da.${s.zaehler.geraeumt ? ' Gezählt wird erst ab heute.' : ''}`;
    case 'neubau': return `Das sind ${Math.ceil(W.wohnraum / WOHNEN.stufen[0].wohnraum)} neue Notwohnungen, oder weniger, wenn Häuser aufsteigen oder eine neue Innenstadt fertig wird.`;
    case 'wohnraum': { const ohne = Math.floor(s.bezirke.reduce((n, b) => n + b.suchende, 0)); return `Heute ${ohne === 1 ? 'sucht noch ein Mensch' : `suchen ${ohne} Menschen`} eine Wohnung. Erlaubt sind ${Math.floor(s.einwohner * R.ohneWohnung)}.`; }
  }
}

/** Die drei Versprechen, die im Wahlkampf zur Lage passen, das am leichtesten zu haltende zuerst. Außerhalb des Wahlkampfs leer. Reine Abfrage. */
export function wahlversprechen(p: Partie, s: Staat): Versprechen[] {
  if (!imWahlkampf(p, s)) return [];
  const l = lagewerte(p, s), essen = Math.max(1, s.einwohner * VOLK.nahrung * monatsfaktor(p)), brotSicher = s.vorrat.nahrung >= essen * WAHLVERSPRECHEN.nahrungMonate * 1.5 && !l.brotTeuer;
  // Was ohnehin gelingt, ist kein Versprechen: Steuern nur, wenn die Kasse drückt, Brot nur, wenn es knapp werden kann.
  const steuerDruck = s.geld < STEUERDRUCK.kasse || saldo(s.vormonat) < STEUERDRUCK.saldo;
  const drang: Record<Versprechen, number> = {
    neubau: l.wohnungsnot, wohnraum: l.wohnungsnot < 0.2 ? 0.2 : 0, brot: l.nahrungKnapp * 0.9, brotpreis: brotSicher ? 0 : 0.3 + l.brotTeuer * 0.6, truemmer: anzahl(p, s.nr, 'ruine') < VERSPRECHEN_REGEL.truemmer ? 0 : 0.2 + l.truemmer * 0.7,
    arbeit: l.arbeitslos, gueter: l.ladenLeer * 0.6, keineSteuer: steuerDruck ? 0.28 + l.aergerUnternehmer * 0.3 : 0,
  };
  return VERSPRECHENLISTE.filter(x => drang[x] > 0.02 && !istErfuellt(p, s, x) && !s.amtszeit?.gehalten?.includes(x)).sort((a, b) => drang[b] - drang[a]).slice(0, WAHLVERSPRECHEN.auswahl).sort((a, b) => aussicht(p, s, b) - aussicht(p, s, a));
}
/** Steht noch aus, womit du in die Wahl gehst? */
export const wahlredeOffen = (p: Partie, s: Staat): boolean => { const q = s.politik, rest = q.wahl - monat(p); return imWahlkampf(p, s) && rest >= WAHLVERSPRECHEN.mindestens && q.wahlrede !== q.wahl && !q.versprechen; };

/** Woran ein Versprechen gemessen wird: der Stand von heute */
function standFuer(p: Partie, s: Staat, was: Versprechen): number {
  return was === 'neubau' ? wohnraum(p, s.nr) : was === 'brotpreis' ? s.steuern.verbrauch : was === 'keineSteuer' ? s.steuern.lohn + s.steuern.gewinn + s.steuern.verbrauch : s.zaehler.geraeumt;
}

export function versprich(p: Partie, s: Staat, was: Versprechen | 'keines'): Ergebnis {
  const q = s.politik, m = monat(p), wahl = imWahlkampf(p, s);
  if (was === 'keines') {
    if (!wahlredeOffen(p, s)) return nein('Danach fragt gerade niemand.');
    q.wahlrede = q.wahl;
    return { ok: true };
  }
  const grund = versprechenProblem(p, s, was);
  if (grund) return nein(grund);
  const { sofort } = wortfolgen(p, s);
  q.versprechen = { was, bis: fristEnde(p, s), stand: standFuer(p, s, was), wahl };
  if (wahl) q.wahlrede = q.wahl;
  stoss(s, 'Dein Versprechen', sofort);
  drucke(p, s, 'versprochen', -1, { titel: VERSPRECHEN[was].titel, n: q.versprechen.bis - m });
  return { ok: true };
}

/** `ab`: der Stand, von dem an gezählt wird. Ohne Angabe der deines offenen Versprechens */
export function istErfuellt(p: Partie, s: Staat, was: Versprechen, ab = s.politik.versprechen?.was === was ? s.politik.versprechen.stand : null): boolean {
  const R = VERSPRECHEN_REGEL, k = arbeitskraefte(p, s.nr);
  switch (was) {
    case 'wohnraum': return s.bezirke.reduce((n, b) => n + b.suchende, 0) <= s.einwohner * R.ohneWohnung && wohnraum(p, s.nr) - s.einwohner >= R.freiePlaetze;
    case 'brot': return s.vorrat.nahrung >= brotsoll(p, s, was);
    case 'gueter': return s.politik.gueter >= R.gueter;
    case 'arbeit': return k > 0 && 1 - Math.min(k, stellen(p, s.nr)) / k <= R.ohneArbeit;
    // Gezählt wird erst ab dem Versprechen.
    case 'truemmer': return ab !== null && s.zaehler.geraeumt - ab >= R.truemmer;
    case 'neubau': return ab !== null && wohnraum(p, s.nr) - ab >= WAHLVERSPRECHEN.wohnraum;
    case 'brotpreis': return ab !== null && s.hunger < 0.05 && s.vorrat.nahrung >= brotsoll(p, s, was) && s.steuern.verbrauch <= ab;
    case 'keineSteuer': return ab !== null && standFuer(p, s, was) <= ab;
  }
}

/* ---------- Monatswechsel ---------- */

function stimmeAb(p: Partie, s: Staat): void {
  const q = s.politik, a = q.antrag!, w = gesetzwerte(a.gesetz), h = haltungen(p, s, a.gesetz, a.stufe), ja = h.reduce((n, x) => n + x.ja, 0), brauche = noetig(a.gesetz), durch = ja >= brauche;
  const m = monat(p), { beschluss } = w.stufen[a.stufe], stimmen = `${ja === 1 ? 'Eine Stimme' : `${ja} Stimmen`} dafür, ${brauche} ${durch ? 'waren' : 'wären'} nötig${durch ? '' : ' gewesen'}`, von = q.gesetze[a.gesetz];
  q.antrag = null;
  q.gesperrt[a.gesetz] = m + PARLAMENT.sperre;
  melde(p, s.nr, durch ? `Angenommen: ${beschluss}. ${stimmen}.` : `Abgelehnt: ${beschluss}. ${stimmen}. Beim Gesetz ${w.name} bleibt alles, wie es ist.`, durch ? 'gut' : 'warnung');
  if (durch) {
    q.wechsel[a.gesetz] = { von, seit: m };
    q.gesetze[a.gesetz] = a.stufe;
    q.zusagen = q.zusagen.filter(z => !(z.gesetz === a.gesetz && z.stufe === a.stufe));
    druckeGesetz(p, s, a.gesetz, von, a.stufe);
    merkeGesetz(p, s, a.gesetz, a.stufe);
  } else {
    // Wer trotz Zusage gescheitert ist, schuldet nichts.
    q.zusagen = q.zusagen.filter(z => !a.zusagen.includes(z.partei));
    stoss(s, 'Niederlage im Parlament', -2);
    drucke(p, s, 'abgelehnt', -1, { titel: beschluss, n: ja });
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
    const { wer, wen, wem, gruppe } = PARTEIEN[z.partei], was = gesetzwerte(z.gesetz).name;
    if (gruppe) stoss(s, 'Gebrochene Zusage', { [gruppe]: -9 });
    melde(p, s.nr, `Zusage gebrochen: ${gross(wer)} wartet noch auf das Gesetz ${was} und stimmt vorerst gegen dich.`, 'warnung');
    drucke(p, s, 'zusageGebrochen', -1, { pwer: wer, pwen: wen, pwem: wem });
  }
  if (q.versprechen && m >= q.versprechen.bis) {
    const { was, wahl, stand } = q.versprechen, { titel } = VERSPRECHEN[was], gehalten = istErfuellt(p, s, was), regel = wahl ? WAHLVERSPRECHEN : VERSPRECHEN_REGEL;
    q.versprechen = null;
    if (wahl && p.umfang === 'land') q.wahlwort = { was, stand, hielt: gehalten };
    if (gehalten) zaehleErfolg(s);
    if (gehalten && s.amtszeit) s.amtszeit.gehalten = [...new Set([...s.amtszeit.gehalten ?? [], was])];
    stoss(s, gehalten ? 'Versprechen gehalten' : 'Versprechen gebrochen', gehalten ? regel.gehalten : regel.gebrochen);
    q.glaubwuerdig = klemme(q.glaubwuerdig + (gehalten ? 0.25 : -0.4), 0.1, 1);
    melde(p, s.nr, gehalten ? `Versprechen gehalten: ${titel}.` : `Versprechen gebrochen: ${titel}. Das Vertrauen bröckelt.`, gehalten ? 'gut' : 'warnung');
    drucke(p, s, gehalten ? 'gehalten' : 'gebrochen', -1, { titel }, was);
  }
}

/** Wer streiken kann. Jede Gruppe staut ihren eigenen Ärger an. */
const STREIKER = ['arbeiter', 'bauern'] as const;
type Streiker = (typeof STREIKER)[number];
const ZORNIG: Record<Streiker, string> = { arbeiter: 'Arbeitern', bauern: 'Bauern' };

/** So viel Ärger staut sich bei dieser Gruppe gerade je Monat an, 0 = keiner */
const staut = (p: Partie, s: Staat, b: Bezirk, g: Streiker): number =>
  b.streik || monat(p) < b.streikAb || b.stimmung[g] >= STREIK.unter ? 0 : (b.stimmung[g] < STREIK.tiefUnter ? STREIK.tief : 1) * (g === 'arbeiter' ? 1 - wirkung(p, s, st => st.friede) : 1);

/** Wer im Bezirk zuerst mit Streik droht und in wie vielen Monaten, wenn alles so bleibt. null, solange niemand unter der Grenze liegt */
export function streikgefahr(p: Partie, s: Staat, b: Bezirk): { gruppe: Streiker; staut: number; in: number } | null {
  const [zuerst] = STREIKER.map(gruppe => ({ gruppe, staut: staut(p, s, b, gruppe) })).filter(x => x.staut > 0)
    .map(x => ({ ...x, in: Math.max(1, Math.ceil((STREIK.geduld - (b.zorn?.[x.gruppe] ?? 0)) / x.staut - 1e-9)) })).sort((x, y) => x.in - y.in);
  return zuerst ?? null;
}

/** Kippt die Stimmung in einem Bezirk, staut sich Ärger an, bis ein Streik angekündigt wird. Wer sie rechtzeitig hebt, wendet ihn ab. */
function streikMonat(p: Partie, s: Staat): void {
  const m = monat(p);
  s.bezirke.forEach((b, i) => {
    const wo = imBezirk(b.name);
    if (!b.streik) {
      const alt = b.zorn ?? {}, neu: Partial<Record<Streiker, number>> = {};
      for (const g of STREIKER) {
        const mehr = staut(p, s, b, g), jetzt = Math.max(0, (alt[g] ?? 0) + (mehr || -1));
        if (jetzt) neu[g] = jetzt;
      }
      b.zorn = neu;
      const [gruppe] = STREIKER.filter(g => (neu[g] ?? 0) >= STREIK.geduld - 1e-9).sort((x, y) => neu[y]! - neu[x]!);
      if (!gruppe) {
        const frisch = STREIKER.filter(g => neu[g] && !alt[g]);
        if (frisch.length) melde(p, s.nr, `Es gärt unter den ${frisch.map(g => ZORNIG[g]).join(' und ')} ${wo}. Bleibt die Stimmung so schlecht, drohen sie bald mit Streik.`, 'warnung');
        return;
      }
      b.zorn = {};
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

/** Politischer Teil des Monatswechsels, nach Verbrauch und Steuern. `urnen` ist am Wahltag schon vor der Abrechnung ausgezählt. */
export function politikMonat(p: Partie, s: Staat, gueterAnteil: number, urnen: Urnen | null = null): void {
  // Die Wahl setzt gleich den nächsten Termin. Die Gegenseite rechnet noch mit diesem.
  const q = s.politik, m = monat(p), rest = q.wahl - m;
  q.gueter = q.gueter * 0.6 + gueterAnteil * 0.4;
  q.glaubwuerdig = klemme(q.glaubwuerdig + 0.015, 0, 1);
  if (q.antrag && m >= q.antrag.am) stimmeAb(p, s);
  pruefeZusagen(p, s);
  const alle = ursachen(p, s);
  fuehle(p, s, alle);
  gegnerMonat(p, s, alle, rest);
  streikMonat(p, s);
  treueMonat(p, s);
  if (pruefeUmsturz(p, s)) return;
  // Obenauf liegt die Gegenseite, nur nicht über der Umfrage.
  if (rest === 3) druckeGegnerMonat(p, s, rest);
  presseMonat(p, s, alle);
  wahlMonat(p, s, urnen);
  if (rest !== 3) druckeGegnerMonat(p, s, rest);
}
