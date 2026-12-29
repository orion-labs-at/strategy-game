import {
  BLAETTER, GESETZE, GESETZLISTE, gesetzwerte, GRUPPEN, GRUPPENLISTE, PARLAMENT, PARTEIEN, PARTEILISTE, STIMMUNG, VERSPRECHEN, VERSPRECHEN_REGEL, WAHL,
  type Gesetz, type Gruppe, type Partei, type Stufe, type Versprechen,
} from '../werte/politik';
import { STROM } from '../werte/regionen';
import { klemme } from './felder';
import { anzahl, arbeitskraefte, monat, stellen, wohnraum } from './kennzahlen';
import { landflaeche } from './gebiet';
import { melde } from './meldungen';
import { kohlekraftwerke, strom } from './strom';
import { zufall } from './zufall';
import type { Ausgabe, Ergebnis, Grund, Partie, Politik, Staat } from './typen';

const je = <K extends string, W>(liste: readonly K[], f: (k: K) => W): Record<K, W> => Object.fromEntries(liste.map(k => [k, f(k)])) as Record<K, W>;

export function neuePolitik(): Politik {
  return {
    stimmung: je(GRUPPENLISTE, () => STIMMUNG.start), gruende: je(GRUPPENLISTE, () => []), zustimmung: STIMMUNG.start, verlauf: [STIMMUNG.start], gueter: 0,
    gesetze: je(GESETZLISTE, g => GESETZE[g].start), wechsel: {}, gesperrt: {}, sitze: je(PARTEILISTE, p => PARTEIEN[p].sitze),
    antrag: null, zusagen: [], groll: {}, redeAb: 0, versprechen: null, glaubwuerdig: 1, streik: 0, wahl: WAHL.erste, gefahr: 0, zeitung: [],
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

/** Faktor auf das Arbeitstempo eines Betriebs */
export function politikTempo(p: Partie, s: Staat, art: 'hof' | 'industrie' | 'andere'): number {
  const mehr = wirkung(p, s, st => (st.tempo?.alle ?? 0) + (art === 'hof' ? st.tempo?.hoefe ?? 0 : art === 'industrie' ? st.tempo?.industrie ?? 0 : 0));
  return (1 + mehr) * (s.politik.streik > 0 ? STIMMUNG.streikTempo : 1);
}

/* ---------- Stimmung ---------- */

function ursachen(p: Partie, s: Staat): Record<Gruppe, Grund[]> {
  const q = s.politik, m = monat(p), kraefte = arbeitskraefte(p, s.nr), ohne = kraefte ? 1 - Math.min(kraefte, stellen(p, s.nr)) / kraefte : 0;
  const eng = klemme((s.einwohner / Math.max(1, wohnraum(p, s.nr)) - 0.93) * 60, 0, 4), anspruch = m > STIMMUNG.gewoehnungAb ? 5 : 0;
  const industrie = anzahl(p, s.nr, 'stahlwerk') + anzahl(p, s.nr, 'fabrik'), { deckung } = strom(p, s.nr), dunkel = deckung < STROM.ausfallUnter ? (1 - deckung) * 14 : 0;
  const jahre = Math.max(0, m - STIMMUNG.erwartungAb) / 12, erwartung = Math.min(STIMMUNG.erwartungHoechstens, jahre * STIMMUNG.erwartungJeJahr);
  const land = landflaeche(p, s.nr), rauch = Math.min(8, Math.max(0, industrie - 1) * 1.6 + kohlekraftwerke(p, s.nr) * 1.5) * (q.gesetze.auflagen ? 0.35 : 1);
  const gesetze = (g: Gruppe): Grund[] => GESETZLISTE.map((k): Grund => {
    const { stufen, name } = gesetzwerte(k), jetzt = stufen[q.gesetze[k]].stimmung[g] ?? 0, w = q.wechsel[k];
    const anteil = w ? Math.min(1, (m - w.seit) / PARLAMENT.anlauf) : 1;
    return [`${name}: ${stufen[q.gesetze[k]].name}`, (w ? (stufen[w.von].stimmung[g] ?? 0) * (1 - anteil) : 0) + jetzt * anteil];
  });
  return {
    arbeiter: [['Versorgung mit Nahrung', s.hunger > 0.05 ? -34 * s.hunger : 5], ['Arbeitslosigkeit', -Math.max(0, ohne - 0.2) * 16], ['Güter im Alltag', q.gueter * 14 - anspruch], ['Enge Wohnungen', -eng], ['Der Strom fällt aus', -dunkel], ['Erwartet ein besseres Leben', -erwartung], ...gesetze('arbeiter')],
    unternehmer: [['Kaufkraft', q.gueter * 9 - anspruch * 0.6], ['Industrie', Math.min(12, industrie * 3)], ['Erwartet Wachstum', -erwartung * 0.8], ['Leere Kasse', s.geld < 15 ? -8 : 0], ['Der Strom fällt aus', -dunkel], ['Arbeiter fehlen', kraefte < stellen(p, s.nr) ? -4 : 0], ['Streik', q.streik ? -7 : 0], ['Hunger', -12 * s.hunger], ...gesetze('unternehmer')],
    patrioten: [['Größe des Landes', klemme((land - 200) / 22, -2, 14)], ['Erwartet Stärke und Land', -erwartung * 0.9], ['Volle Kasse', s.geld > 400 ? 3 : 0], ['Ansehen in der Welt', klemme(s.ansehen / 8, -4, 6)], ['Hunger', -14 * s.hunger], ...gesetze('patrioten')],
    buerger: [['Versorgung mit Nahrung', s.hunger > 0.05 ? -20 * s.hunger : 2], ['Rauch über der Stadt', -rauch], ['Güter im Alltag', q.gueter * 5], ['Enge Wohnungen', -eng * 0.7], ['Erwartet mehr Rechte', -erwartung], ...gesetze('buerger')],
  };
}

export const schnitt = (stimmung: Record<Gruppe, number>): number => GRUPPENLISTE.reduce((n, g) => n + GRUPPEN[g].anteil * stimmung[g], 0);

/** Sofortige Wirkung auf die Stimmung, klingt von selbst wieder ab */
export function stoss(q: Politik, wert: number, gruppen: readonly Gruppe[] = GRUPPENLISTE): void {
  for (const g of gruppen) q.stimmung[g] = klemme(q.stimmung[g] + wert, 0, 100);
  q.zustimmung = schnitt(q.stimmung);
}

function fuehle(p: Partie, s: Staat): void {
  const q = s.politik, alle = ursachen(p, s), mittel = schnitt(q.stimmung), vorher = q.verlauf[q.verlauf.length - 1];
  const welle = klemme((mittel - vorher) * STIMMUNG.schwung, -3, 3);
  for (const g of GRUPPENLISTE) {
    const ziel = STIMMUNG.grundwert + alle[g].reduce((n, [, w]) => n + w, 0), jetzt = q.stimmung[g];
    q.stimmung[g] = klemme(jetzt + (ziel - jetzt) * STIMMUNG.folge + (mittel - jetzt) * STIMMUNG.ansteckung + welle, 0, 100);
    q.gruende[g] = alle[g].filter(([, w]) => Math.abs(w) >= 0.8).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  }
  q.zustimmung = schnitt(q.stimmung);
  q.verlauf.push(q.zustimmung);
  if (q.verlauf.length > 60) q.verlauf.shift();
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
  s.geld -= PARLAMENT.redeKosten;
  q.redeAb = m + PARLAMENT.redeSperre;
  q.antrag.rede = true;
  return { ok: true };
}

export function versprich(p: Partie, s: Staat, was: Versprechen): Ergebnis {
  const q = s.politik;
  if (!VERSPRECHEN[was]) return nein('Dieses Versprechen gibt es nicht.');
  if (q.versprechen) return nein('Löse erst dein laufendes Versprechen ein.');
  if (istErfuellt(p, s, was)) return nein('Das ist längst erreicht. Damit beeindruckst du niemanden.');
  q.versprechen = { was, bis: monat(p) + VERSPRECHEN_REGEL.frist };
  stoss(q, VERSPRECHEN_REGEL.sofort * q.glaubwuerdig);
  drucke(p, s, `Du versprichst: ${VERSPRECHEN[was].titel}`, {
    rundfunk: `Regierung verspricht: ${VERSPRECHEN[was].titel}`, tagblatt: `„${VERSPRECHEN[was].titel}“: Was hinter der Zusage steckt`, rufer: q.glaubwuerdig < 0.6 ? 'Schon wieder ein Versprechen!' : `Endlich! ${VERSPRECHEN[was].titel}!`,
  });
  return { ok: true };
}

export function istErfuellt(p: Partie, s: Staat, was: Versprechen): boolean {
  if (was === 'wohnraum') return wohnraum(p, s.nr) - s.einwohner >= 12;
  if (was === 'brot') return s.vorrat.nahrung >= 60;
  if (was === 'gueter') return s.politik.gueter >= 0.8;
  const k = arbeitskraefte(p, s.nr);
  return k > 0 && 1 - Math.min(k, stellen(p, s.nr)) / k <= 0.1;
}

/* ---------- Presse ---------- */

/** Schreibt eine Ausgabe. Unter staatlicher Aufsicht verschwinden die kritischen Blätter, dafür kursiert ein Flugblatt. */
function drucke(p: Partie, s: Staat, anlass: string, texte: Partial<Record<keyof typeof BLAETTER, string>>, schlecht = false): void {
  const zensur = s.politik.gesetze.presse > 0, a: Ausgabe = { nr: ++p.nummer, monat: monat(p), anlass, texte: [] };
  for (const [blatt, text] of Object.entries(texte) as [keyof typeof BLAETTER, string][]) {
    if (blatt === 'flugblatt' ? !zensur : zensur && blatt !== 'rundfunk' && (schlecht || blatt !== 'boerse')) continue;
    a.texte.push({ blatt, text });
  }
  s.politik.zeitung.push(a);
  if (s.politik.zeitung.length > 16) s.politik.zeitung.shift();
}

/* ---------- Monatswechsel ---------- */

function stimmeAb(p: Partie, s: Staat): void {
  const q = s.politik, a = q.antrag!, w = gesetzwerte(a.gesetz), h = haltungen(p, s, a.gesetz, a.stufe), ja = h.reduce((n, x) => n + x.ja, 0), brauche = noetig(a.gesetz), durch = ja >= brauche;
  const m = monat(p), name = `${w.name}, ${w.stufen[a.stufe].name}`;
  q.antrag = null;
  q.gesperrt[a.gesetz] = m + PARLAMENT.sperre;
  if (durch) {
    q.wechsel[a.gesetz] = { von: q.gesetze[a.gesetz], seit: m };
    q.gesetze[a.gesetz] = a.stufe;
    q.zusagen = q.zusagen.filter(z => !(z.gesetz === a.gesetz && z.stufe === a.stufe));
  } else {
    // Wer trotz Zusage gescheitert ist, schuldet nichts.
    q.zusagen = q.zusagen.filter(z => !a.zusagen.includes(z.partei));
    stoss(q, -2);
  }
  const wirk = w.stufen[a.stufe].stimmung, freut = GRUPPENLISTE.filter(g => (wirk[g] ?? 0) > 2), aergert = GRUPPENLISTE.filter(g => (wirk[g] ?? 0) < -2);
  melde(p, s.nr, `${durch ? 'Angenommen' : 'Abgelehnt'}: ${name}. ${ja} von ${brauche} nötigen Stimmen.`, durch ? 'gut' : 'warnung');
  drucke(p, s, `Abstimmung: ${name}`, durch ? {
    rundfunk: `Parlament stimmt zu: ${name}`,
    tagblatt: `${ja} Stimmen für ${name}. ${aergert.length ? `${GRUPPEN[aergert[0]].name} kündigen Widerstand an` : 'Kaum Gegenwehr'}`,
    rufer: aergert.length ? `Wer zahlt die Zeche? ${w.name} spaltet das Land` : `Jubel über ${w.name}!`,
    boerse: (wirk.unternehmer ?? 0) < 0 ? `${w.name} belastet die Betriebe` : (wirk.unternehmer ?? 0) > 0 ? 'Kurse steigen nach der Abstimmung' : 'Märkte nehmen Beschluss gelassen',
    flugblatt: freut.length ? 'Sie geben mit einer Hand und nehmen mit der anderen!' : 'Fragt euch, wer davon hat!',
  } : {
    rundfunk: `Beratung über ${w.name} vertagt`, tagblatt: `Niederlage im Parlament: Nur ${ja} Stimmen für ${name}`, rufer: 'Regierung geht baden!', boerse: 'Unsicherheit nach gescheiterter Abstimmung', flugblatt: 'Nicht einmal ihr eigenes Parlament folgt ihnen!',
  }, !durch);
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
    if (gruppe) stoss(q, -9, [gruppe]);
    melde(p, s.nr, `Zusage gebrochen: ${name} wartet noch auf ${was} und stimmt vorerst gegen dich.`, 'warnung');
    drucke(p, s, 'Gebrochene Zusage', { rundfunk: 'Gespräche der Parteien dauern an', tagblatt: `${name} wirft Regierung Wortbruch vor`, rufer: 'Wortbruch!', flugblatt: 'Ihr Wort ist nichts wert!' }, true);
  }
  if (q.versprechen && m >= q.versprechen.bis) {
    const { was } = q.versprechen, { titel } = VERSPRECHEN[was], gehalten = istErfuellt(p, s, was);
    q.versprechen = null;
    stoss(q, gehalten ? VERSPRECHEN_REGEL.gehalten : VERSPRECHEN_REGEL.gebrochen);
    q.glaubwuerdig = klemme(q.glaubwuerdig + (gehalten ? 0.25 : -0.4), 0.1, 1);
    melde(p, s.nr, gehalten ? `Versprechen gehalten: ${titel}.` : `Versprechen gebrochen: ${titel}. Das Vertrauen bröckelt.`, gehalten ? 'gut' : 'warnung');
    drucke(p, s, gehalten ? 'Versprechen gehalten' : 'Versprechen gebrochen', gehalten
      ? { rundfunk: `Wort gehalten: ${titel}`, tagblatt: `Bilanz: Die Regierung hat geliefert`, rufer: 'Geht doch!', boerse: 'Vertrauen in die Regierung wächst' }
      : { rundfunk: 'Regierung zieht Zwischenbilanz', tagblatt: `„${titel}“: Was daraus wurde`, rufer: 'Alles gelogen!', boerse: 'Zweifel an der Regierung', flugblatt: 'Versprochen, gebrochen, vergessen!' }, !gehalten);
  }
}

function waehle(p: Partie, s: Staat): void {
  const q = s.politik, m = monat(p), ergebnis = klemme(q.zustimmung + (zufall(p) - 0.5) * 3, 1, 99), text = ergebnis.toFixed(1).replace('.', ',');
  q.wahl = m + WAHL.alle;
  // Sitze: Der Aufbaubund folgt der Zustimmung, der Rest verteilt sich nach Größe und Unmut der Wähler.
  const eigen = Math.round(klemme(35 + (ergebnis - 52) * 0.9, 12, 60)), andere = PARTEILISTE.filter(x => x !== 'volksbund');
  const gewicht = je(andere, x => PARTEIEN[x].sitze * klemme(1.6 - q.stimmung[PARTEIEN[x].gruppe as Gruppe] / 85, 0.5, 1.6)), summe = andere.reduce((n, x) => n + gewicht[x as keyof typeof gewicht], 0);
  let rest = 100 - eigen;
  q.sitze.volksbund = eigen;
  andere.forEach((x, i) => { const n = i === andere.length - 1 ? rest : Math.round((100 - eigen) * gewicht[x as keyof typeof gewicht] / summe); q.sitze[x] = n; rest -= n; });
  if (ergebnis >= WAHL.noetig) {
    stoss(q, 3);
    melde(p, s.nr, `Wahl gewonnen mit ${text} %. Der Aufbaubund hat jetzt ${eigen} Sitze.`, 'gut');
    drucke(p, s, 'Wahl gewonnen', { rundfunk: `Klares Zeichen: ${text} % für die Regierung`, tagblatt: `Regierung bestätigt, Aufbaubund mit ${eigen} Sitzen`, rufer: ergebnis < 53 ? 'Zitterpartie bis zuletzt!' : 'Triumph an der Urne!', boerse: 'Händler erwarten ruhige Jahre' });
  } else verliere(p, s, 'abgewaehlt', `Nur ${text} % haben für dich gestimmt. Nötig waren ${WAHL.noetig} %.`);
}

function verliere(p: Partie, s: Staat, art: 'abgewaehlt' | 'gestuerzt', text: string): void {
  melde(p, s.nr, art === 'abgewaehlt' ? `Wahl verloren. ${text}` : text, 'warnung');
  if (s.nr !== 0 || p.frei) { for (const g of GRUPPENLISTE) s.politik.stimmung[g] = Math.max(s.politik.stimmung[g], STIMMUNG.start); s.politik.zustimmung = schnitt(s.politik.stimmung); s.politik.gefahr = 0; return; }
  p.ende = { art, monat: monat(p), text };
}

/** Politischer Teil des Monatswechsels, nach Verbrauch und Steuern */
export function politikMonat(p: Partie, s: Staat, gueterAnteil: number): void {
  const q = s.politik, m = monat(p);
  q.gueter = q.gueter * 0.6 + gueterAnteil * 0.4;
  q.glaubwuerdig = klemme(q.glaubwuerdig + 0.015, 0, 1);
  if (q.streik) q.streik--;
  if (q.antrag && m >= q.antrag.am) stimmeAb(p, s);
  pruefeZusagen(p, s);
  fuehle(p, s);

  const zornig = GRUPPENLISTE.filter(g => g !== 'patrioten' && q.stimmung[g] < STIMMUNG.streikUnter);
  if (zornig.length && !q.streik && zufall(p) < 0.3) {
    q.streik = STIMMUNG.streikMonate;
    melde(p, s.nr, `Streik der ${zornig[0] === 'buerger' ? 'Bürgerbewegung' : GRUPPEN[zornig[0]].name}: Alle Betriebe arbeiten drei Monate nur halb so schnell.`, 'warnung');
    drucke(p, s, 'Streik', { rundfunk: 'Einzelne Betriebe melden Ausfälle', tagblatt: 'Streik legt halbes Land lahm', rufer: 'Nichts geht mehr!', boerse: 'Streik kostet Millionen', flugblatt: 'Alle Räder stehen still!' }, true);
  }
  if (q.zustimmung < WAHL.umsturzUnter) {
    q.gefahr++;
    if (q.gefahr >= WAHL.umsturzMonate) { verliere(p, s, 'gestuerzt', 'Das Volk hat den Regierungssitz gestürmt. Deine Regierung ist Geschichte.'); return; }
    melde(p, s.nr, `Umsturz droht ${in_(WAHL.umsturzMonate - q.gefahr)}, wenn die Zustimmung so niedrig bleibt.`, 'warnung');
  } else q.gefahr = 0;

  if (m >= q.wahl) waehle(p, s);
  else if (q.wahl - m === 6) {
    melde(p, s.nr, `In sechs Monaten wird gewählt. Umfragen sehen dich bei ${Math.round(q.zustimmung)} %.`, q.zustimmung >= WAHL.noetig ? 'info' : 'warnung');
    drucke(p, s, 'Wahlkampf beginnt', { rundfunk: 'Regierung blickt zuversichtlich auf die Wahl', tagblatt: `Umfrage: ${Math.round(q.zustimmung)} % für die Regierung`, rufer: q.zustimmung < 50 ? 'Wackelt der Stuhl?' : 'Wer soll ihn schlagen?', flugblatt: 'Am Wahltag zählt eure Stimme!' });
  }
}
