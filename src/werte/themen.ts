/**
 * Alles, was die Leute bewegt. Jede Ursache in der Stimmung gehört zu einem Thema.
 * `satz` sagt, was los ist, `hilft`, was der Spieler tun kann. Platzhalter füllt `fuelle`.
 */
export interface Themenwerte { satz: string; /** Für die Einzahl */ eins?: string; hilft: string }

export const THEMEN = {
  hunger: { satz: '{bezirk} hungert.', hilft: 'Mehr Höfe, Mühlen und Bäckereien, oder Nahrung im Handel kaufen.' },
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
  hofwege: { satz: 'Von den Höfen {im} ist es zu weit bis zum Lager.', hilft: 'Ein Lagerhaus in die Nähe der Höfe stellen.' },
  leute: { satz: 'Den Betrieben {im} fehlen Arbeiter.', hilft: 'Dort Wohnhäuser bauen.' },
  werke: { satz: 'Unternehmer {im} finden kaum Werke, in die sie Geld stecken können.', hilft: 'Dort Mühlen, Bäckereien, Stahlwerke oder Fabriken bauen.' },
  werkstoff: { satz: 'Den Werken {im} fehlt {ware}.', hilft: 'Mehr {ware} erzeugen oder kaufen.' },
  rauch: { satz: 'Der Rauch der Kohlekraftwerke zieht über {bezirk}.', hilft: 'Rauchauflagen beschließen oder Strom aus Wasser gewinnen.' },
  strom: { satz: '{im} geht immer wieder das Licht aus.', hilft: 'Ein Kraftwerk bauen und genug Kohle bereithalten.' },
  wachstum: { satz: 'Die Wirtschaft wächst nicht mehr.', hilft: 'Neue Betriebe bauen und stehende versorgen.' },
  streik: { satz: '{im} wird gestreikt.', hilft: 'Den Bezirk besuchen und den Grund für den Ärger beheben.' },
  gesetz: { satz: 'Ein Gesetz verärgert die Leute {im}: {gesetz}.', hilft: 'Das Gesetz im Parlament ändern.' },
  ereignis: { satz: '{im} redet man noch über: {titel}.', hilft: 'Das legt sich mit der Zeit. Ein Besuch hilft.' },
} as const satisfies Record<string, Themenwerte>;
export type Thema = keyof typeof THEMEN;

const VORWORT: Partial<Record<string, string>> = { Rheinland: 'im', Ruhrgebiet: 'im', 'Pariser Becken': 'im', 'Mälaren': 'am' };
/** „im Ruhrgebiet“, aber „in Bayern“ */
export const imBezirk = (name: string): string => `${VORWORT[name] ?? 'in'} ${name}`;

/** „aus dem Ruhrgebiet“, aber „aus Bayern“ */
export const ausBezirk = (name: string): string => `${VORWORT[name] ? 'aus dem' : 'aus'} ${name}`;

/** Setzt Werte in geschweifte Klammern ein. Am Satzanfang wird groß geschrieben. */
export function fuelle(text: string, werte: Partial<Record<string, string | number>>): string {
  const fertig = text.replace(/\{(\w+)\}/g, (_, k: string) => String(werte[k] ?? ''));
  return fertig.charAt(0).toUpperCase() + fertig.slice(1);
}
