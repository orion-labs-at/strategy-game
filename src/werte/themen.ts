/**
 * Alles, was die Leute bewegt. Jede Ursache in der Stimmung gehört zu einem Thema.
 * `satz` sagt, was los ist, `hilft`, was der Spieler tun kann. Platzhalter füllt `fuelle`.
 */
export interface Themenwerte { satz: string; /** Für die Einzahl */ eins?: string; hilft: string }

export const THEMEN = {
  hunger: { satz: '{wer} hungert.', hilft: 'Mehr Höfe, Mühlen und Bäckereien, oder Nahrung im Handel kaufen.' },
  kaelte: { satz: 'In den Wohnungen {im} wird gefroren.', hilft: 'Eine Zeche bauen oder Kohle kaufen.' },
  wohnungsnot: { satz: '{n} Menschen {im} suchen eine Wohnung.', eins: 'Ein Mensch {im} sucht noch eine Wohnung.', hilft: 'Dort Wohnhäuser bauen. Das Gesetz Wohnungsbau macht sie billiger.' },
  enge: { satz: 'Die Wohnungen {im} sind voll belegt.', hilft: 'Dort ein weiteres Wohnhaus bauen.' },
  arbeitslos: { satz: '{n} Menschen {im} haben keine Arbeit.', eins: 'Ein Mensch {im} sucht noch Arbeit.', hilft: 'Dort Betriebe bauen.' },
  lohnsteuer: { satz: 'Die Lohnsteuer ist den Arbeitern {im} zu hoch.', hilft: 'Lohnsteuer senken.' },
  gewinnsteuer: { satz: 'Die Gewinnsteuer ist den Unternehmern {im} zu hoch.', hilft: 'Gewinnsteuer senken.' },
  brotpreis: { satz: 'Brot und Butter sind den Leuten {im} zu teuer.', hilft: 'Verbrauchsteuer senken.' },
  gueter: { satz: 'In den Läden {im} fehlen Schuhe, Töpfe und Radios.', hilft: 'Stahlwerk und Fabrik bauen oder Güter kaufen.' },
  wohnen: { satz: 'Die Leute {im} warten auf bessere Wohnungen.', hilft: 'Nahrung, Güter und Strom sichern, dann werden aus Notwohnungen bessere Häuser.' },
  truemmer: { satz: '{n} Trümmerfelder liegen noch {im}.', eins: 'Ein letztes Trümmerfeld liegt noch {im}.', hilft: 'Trümmer anklicken und räumen.' },
  aufbau: { satz: '{im} wird gebaut, und alle sehen es.', hilft: 'Weiterbauen.' },
  hoefe: { satz: 'Für die Bauern {im} gibt es zu wenige Höfe.', hilft: 'Dort Bauernhöfe oder Viehhöfe bauen.' },
  getreide: { satz: 'Niemand kauft den Bauern {im} das Getreide ab.', hilft: 'Eine Mühle bauen oder Getreide verkaufen.' },
  vieh: { satz: 'Kein Käufer für das Vieh {im}.', hilft: 'Einen Schlachthof bauen oder Vieh verkaufen.' },
  hofwege: { satz: 'Von den Höfen {im} ist es zu weit bis zum Lager.', hilft: 'Neue Höfe näher an ein Lager bauen.' },
  leute: { satz: 'Den Betrieben {im} fehlen Arbeiter.', hilft: 'Dort Wohnhäuser bauen.' },
  werke: { satz: 'Unternehmer {im} finden kaum Werke, in die sie Geld stecken können.', hilft: 'Dort Mühlen, Bäckereien, Stahlwerke oder Fabriken bauen.' },
  werkstoff: { satz: 'Den Werken {im} fehlt {ware}.', hilft: 'Mehr {ware} erzeugen oder kaufen.' },
  rauch: { satz: 'Der Rauch der Kohlekraftwerke zieht über {wen}.', hilft: 'Rauchauflagen beschließen oder Strom aus Wasser gewinnen.' },
  strom: { satz: '{im} geht immer wieder das Licht aus.', hilft: 'Ein Kraftwerk bauen und genug Kohle bereithalten.' },
  wachstum: { satz: 'Die Wirtschaft wächst nicht mehr.', hilft: 'Neue Betriebe bauen und stehende versorgen.' },
  streik: { satz: '{im} wird gestreikt.', hilft: 'Den Bezirk besuchen und den Grund für den Ärger beheben.' },
  gesetz: { satz: 'Ein Gesetz verärgert die Leute {im}: {gesetz}.', hilft: 'Das Gesetz im Parlament ändern.' },
  unbezahlt: { satz: 'Für beschlossene Gesetze fehlt das Geld.', hilft: 'Eine Steuer heben oder im Parlament eine günstigere Stufe beschließen.' },
  ereignis: { satz: '{im} redet man noch über: {titel}.', hilft: 'Das legt sich mit der Zeit. Ein Besuch hilft.' },
  innenstadt: { satz: 'Das Stadtbild {im} gefällt nicht jedem.', hilft: 'Weitere Innenstädte aufbauen, sobald dort alle Trümmer weg sind.' },
  gegenseite: { satz: '{im} redet man über {titel}.', hilft: 'Fahr hin, wo geredet wird, oder behebe, was dir vorgeworfen wird.' },
  werk: { satz: '{im} murrt man über die große Baustelle: {titel}.', hilft: 'Das vergeht, sobald das Werk steht. Du kannst den Bau auch anhalten.' },
  krieg: { satz: 'Es ist Krieg. Auch {im} warten Familien auf Post.', hilft: 'Den Krieg beenden. Am Tisch geht das ab dem dritten Monat.' },
  nachkrieg: { satz: '{im} redet man noch über das Zwischenland.', hilft: 'Das braucht Zeit. Nach der nächsten Wahl reden die Leute über anderes.' },
  muede: { satz: '{im} kennt man deine Reden schon auswendig.', hilft: 'Eine Baustufe fertigstellen, ein Ziel erreichen oder dein Wort halten.' },
} as const satisfies Record<string, Themenwerte>;
export type Thema = keyof typeof THEMEN;

/** So steht eine beantwortete Akte unter den Gründen für die Stimmung. Nur „Das Brot wird teurer +5“ versteht niemand. */
export const aktengrund = (titel: string): string => `Akte: ${titel}`;
/** So redet, wer nicht im Büro sitzt. */
export const ohneAkte = (grund: string): string => grund.replace(/^Akte: /, '');

const VORWORT: Partial<Record<string, string>> = { Rheinland: 'im', Ruhrgebiet: 'im', 'Pariser Becken': 'im', 'Mälaren': 'am' };
/** „im Ruhrgebiet“, aber „in Bayern“ */
export const imBezirk = (name: string): string => `${VORWORT[name] ?? 'in'} ${name}`;

/** „aus dem Ruhrgebiet“, aber „aus Bayern“ */
export const ausBezirk = (name: string): string => `${VORWORT[name] ? 'aus dem' : 'aus'} ${name}`;

/** Ein Bezirk in jedem Fall, den ein Satz braucht: {wer} „das Ruhrgebiet“, {wem} „dem Ruhrgebiet“, {im}, {aus}. Ohne Namen ist das ganze Land gemeint. */
export function bezirksworte(name: string | undefined): Record<'bezirk' | 'wer' | 'wen' | 'wem' | 'im' | 'aus', string> {
  if (!name) return { bezirk: 'Das Land', wer: 'das Land', wen: 'das Land', wem: 'dem Land', im: 'im ganzen Land', aus: 'aus dem ganzen Land' };
  const mit = VORWORT[name] === 'im', wer = mit ? `das ${name}` : name;
  return { bezirk: name, wer, wen: wer, wem: mit ? `dem ${name}` : name, im: imBezirk(name), aus: ausBezirk(name) };
}

/** „einen Punkt“ oder „3 Punkte“ */
export const punkteText = (n: number): string => { const p = Math.max(1, Math.round(n)); return p === 1 ? 'einen Punkt' : `${p} Punkte`; };

/** Zahl und Wort zusammen: „1 Feld“, „3 Felder“ */
export const anzahlText = (n: number, eins: string, viele: string): string => `${n} ${n === 1 ? eins : viele}`;
/** „in einem Monat“ oder „in 3 Monaten“ */
export const inMonaten = (n: number): string => n === 1 ? 'in einem Monat' : `in ${n} Monaten`;
/** Ein Titel als ganzer Satz. Wer schon mit einem Satzzeichen endet, bekommt keines dazu. */
export const satz = (titel: string): string => /[.?!…][“‘]?$/.test(titel) ? titel : `${titel}.`;
/** Anführungszeichen innerhalb von Anführungszeichen werden einfach. */
export const innen = (text: string): string => text.replace(/„/g, '‚').replace(/“/g, '‘');
/** Setzt einen Text in Anführungszeichen, auch wenn er selbst welche enthält */
export const zitat = (text: string): string => `„${innen(text)}“`;
/** Der erste Buchstabe groß */
export const gross = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Setzt Werte in geschweifte Klammern ein: {im} den Wert, {n|Feld|Felder} das Wort, das zur Zahl passt.
 * Am Anfang eines Satzes wird groß geschrieben.
 */
export function fuelle(text: string, werte: Partial<Record<string, string | number>>): string {
  const fertig = text.replace(/(^|[.:!?] )?\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, davor: string | undefined, k: string, eins?: string, viele?: string) => {
    const wert = eins === undefined ? String(werte[k] ?? '') : werte[k] === 1 ? eins : viele!;
    return davor === undefined ? wert : davor + gross(wert);
  });
  return gross(fertig);
}
/** 12400 wird 12.400 */
export const tausender = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
