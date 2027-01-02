import { AMPEL, WEIT, WINTER_ZAEHLT_AB } from '../werte/lage';
import { WARENLISTE, type Ware } from '../werte/waren';
import { VOLK, WINTER } from '../werte/wirtschaft';
import { bilanz, type Bilanz } from './bilanz';
import { je } from './felder';
import type { Partie, Staat } from './typen';
import { handelsmenge } from './weltmarkt';
import { monat, monatsfaktor, schritteProMonat } from './zeit';

/*
 * Die eine Vorausrechnung für alle Vorräte. Ampel, Warum, Kopfleiste, Handelsblatt, Beraterin, Warnungen und Zeitleiste fragen hier.
 * Wer selbst rechnet, sagt früher oder später etwas anderes als der Rest.
 */

export interface Vorschau {
  /** Ein ganzer Monat wie der laufende, nach Plan: Betriebe, Verbrauch samt Heizen und die Handelsregeln */
  zu: Record<Ware, number>; ab: Record<Ware, number>; einfuhr: Record<Ware, number>; ausfuhr: Record<Ware, number>;
  /** Was davon am Ende im Lager dazukommt oder fehlt */
  imMonat: Record<Ware, number>;
  /** So viele Monate nach dem laufenden kommt der Vorrat noch aus. 0 = er geht in diesem Monat zu Ende, höchstens WEIT */
  reicht: Record<Ware, number>;
  /** Kohle, die bis zum Ende des Winters fehlt. Unter 0 bleibt etwas übrig. */
  winter: number;
}

/** Kohle, die alle Öfen des Landes in einem Wintermonat brauchen */
export const heizen = (p: Partie, s: Staat): number => s.einwohner * VOLK.kohle * monatsfaktor(p);
const istKalt = (m: number): boolean => WINTER.monate.includes(m % 12);
/** Monate bis zum Ende des nächsten Winters, der laufende mitgezählt */
const bisFruehjahr = (m: number): number => (14 - m % 12) % 12 || 12;

/** Der Winter zählt ab dem Herbst. Vorher bleibt genug Zeit, und niemand soll sich im März davor fürchten. */
export const winterNah = (p: Partie): boolean => { const m = monat(p) % 12; return m >= WINTER_ZAEHLT_AB || m <= WINTER.monate[WINTER.monate.length - 1]; };

/** Rechnet Monat für Monat voraus. Ohne `handel` gilt, was die eigenen Betriebe allein schaffen. */
export function vorschau(p: Partie, staat: number, handel = true, jetzt: Bilanz = bilanz(p, staat), mitBau?: Bilanz): Vorschau {
  const s = p.staaten[staat], m = monat(p), rest = 1 - (p.takt / schritteProMonat(p) - m), ofen = heizen(p, s), schnitt = ofen * WINTER.monate.length / 12, bis = bisFruehjahr(m);
  // Was gerade gebaut wird, zählt ab dem nächsten Monat mit.
  const spaeter = p.staaten[staat].kern ? jetzt : mitBau ?? bilanz(p, staat, true);
  const ab = (b: Bilanz, w: Ware, wann: number) => w === 'kohle' ? b.ab.kohle - schnitt + (istKalt(wann) ? ofen : 0) : b.ab[w];
  const tausch = (w: Ware, da: number) => !handel ? 0 : p.umfang === 'land' ? handelsmenge(p, s, w, da) : s.vormonat.einfuhr[w] - s.vormonat.ausfuhr[w];
  const leer = () => je(WARENLISTE, () => 0), v: Vorschau = { zu: { ...jetzt.zu }, ab: je(WARENLISTE, w => ab(jetzt, w, m)), einfuhr: leer(), ausfuhr: leer(), imMonat: leer(), reicht: leer(), winter: 0 };
  for (const w of WARENLISTE) {
    let da = s.vorrat[w], reicht = -1, fehlt = 0;
    for (let i = 0; i < WEIT; i++) {
      const b = i ? spaeter : jetzt, netto = b.zu[w] - ab(b, w, m + i);
      da += netto * (i ? 1 : rest);
      const um = tausch(w, da);
      if (!i) { v.einfuhr[w] = Math.max(0, um); v.ausfuhr[w] = Math.max(0, -um); v.imMonat[w] = netto + um; }
      da += um;
      if (da < -0.05) { if (reicht < 0) reicht = i; fehlt -= da; da = 0; }
      if (w === 'kohle' && i === bis - 1) v.winter = fehlt > 0 ? fehlt : -da;
      if (reicht >= 0 && (w !== 'kohle' || i >= bis - 1)) break;
    }
    v.reicht[w] = reicht < 0 ? WEIT : reicht;
  }
  return v;
}

/** Kohle, die bis zum Ende des Winters voraussichtlich fehlt. Unter 0 bleibt etwas übrig. */
export function winterluecke(p: Partie, staat: number, b = bilanz(p, staat), handel = true): number {
  if (p.umfang === 'land') return vorschau(p, staat, handel, b).winter;
  const s = p.staaten[staat], m = monat(p), bis = bisFruehjahr(m), heizmonate = Array.from({ length: bis }, (_, i) => m + i).filter(istKalt).length;
  return heizen(p, s) * heizmonate + (b.ab.kohle - heizen(p, s) * WINTER.monate.length / 12 - b.zu.kohle - s.vormonat.einfuhr.kohle) * bis - s.vorrat.kohle;
}

/* ---------- Was daraus folgt ---------- */

export type Zustand = 'gut' | 'achtung' | 'schlecht';
export interface Vorratslage { zustand: Zustand; /** Worum es geht. null, wenn alles reicht */ ware: 'nahrung' | 'kohle' | null; text: string }

/** Wie lange etwas reicht, überall im selben Satz */
export function reichtText(was: string, n: number): string {
  if (n <= 0) return `${was} geht noch in diesem Monat aus.`;
  if (n >= WEIT) return `${was} reicht lange.`;
  return `${was} reicht ${n <= AMPEL.versorgung.achtung ? 'nur ' : ''}noch ${n === 1 ? 'einen Monat' : `${n} Monate`}.`;
}

/** Einstufung von Nahrung und Kohle. Ampel, Warnung und Beraterin richten sich danach, damit keiner mehr oder weniger Angst hat als der andere. */
export function vorratslage(p: Partie, s: Staat, v = vorschau(p, s.nr)): Vorratslage {
  const A = AMPEL.versorgung, zustand = (n: number): Zustand => n <= A.schlecht ? 'schlecht' : n <= A.achtung ? 'achtung' : 'gut', brot = v.reicht.nahrung, kohle = v.reicht.kohle, luecke = Math.ceil(v.winter);
  if (s.hunger > 0.02) return { zustand: 'schlecht', ware: 'nahrung', text: `Es fehlt Nahrung, die Leute hungern. ${v.imMonat.nahrung >= 0 ? 'Es kommt aber wieder genug nach.' : `Im Monat fehlen ${Math.ceil(-v.imMonat.nahrung)}.`}` };
  if (s.kaelte > 0.02) return { zustand: 'schlecht', ware: 'kohle', text: 'Es fehlt Kohle, die Leute frieren.' };
  const eng = zustand(brot), kalt: Zustand = winterNah(p) && v.winter > 1 && kohle <= A.schlecht ? 'schlecht' : winterNah(p) && v.winter > 1 ? 'achtung' : 'gut';
  if (eng === 'schlecht' || eng === 'achtung' && kalt !== 'schlecht') return { zustand: eng, ware: 'nahrung', text: reichtText('Die Nahrung', brot) };
  if (kalt !== 'gut') return { zustand: kalt, ware: 'kohle', text: `Für den Winter ${luecke === 1 ? 'fehlt 1' : `fehlen ${luecke}`} Kohle.` };
  // Im Schnitt geht es auf, aber es liegt fast nichts da. Kommt eine Lieferung später, hungern die Leute.
  const polster = A.polster * v.ab.nahrung;
  if (p.umfang === 'land' && s.vorrat.nahrung < polster && v.imMonat.nahrung < polster) return { zustand: 'achtung', ware: 'nahrung', text: `Im Lager liegt nur Nahrung für ${s.vorrat.nahrung < polster / 2 ? 'eine Woche' : 'zwei Wochen'}.` };
  if (kohle <= A.achtung) return { zustand: zustand(kohle), ware: 'kohle', text: reichtText('Die Kohle', kohle) };
  // Am Ende des Winters darf das Lager leer sein, im Frühling heizt keiner mehr. Dann soll aber niemand lesen, Kohle sei genug da.
  if (p.umfang === 'land' && winterNah(p) && s.vorrat.kohle < -2 * v.imMonat.kohle) return { zustand: 'gut', ware: null, text: 'Die Kohle reicht gerade bis zum Frühling.' };
  return { zustand: 'gut', ware: null, text: brot >= WEIT ? 'Nahrung und Kohle reichen.' : reichtText('Die Nahrung', brot) };
}
