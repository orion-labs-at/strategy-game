import type { Bezirksname } from './szenarien';

/**
 * Wiederkehrende Personen in `land`. Alle sind erfunden. Sie merken sich, was du ihnen geantwortet hast, und kommen darauf zurück.
 * `merk` aus der früheren Antwort steht als Nebensatz in `dank`, `neutral` oder `groll`.
 */
export interface Figurwerte { name: string; amt: string; ort: string; /** Wo man sie besucht */ bezirk: Bezirksname; dank: string; neutral: string; groll: string }

export const FIGUREN = {
  reporterin: {
    name: 'Marlene Osterkamp', amt: 'Reporterin beim Schichtblatt', ort: 'Frankfurt', bezirk: 'Hessen',
    dank: 'In ihrem Notizbuch steht noch, {merk}. Daneben ein Häkchen.', neutral: 'In ihrem Notizbuch steht noch, {merk}. Daneben ein Fragezeichen.', groll: 'In ihrem Notizbuch steht noch, {merk}. Zweimal unterstrichen.',
  },
  direktor: {
    name: 'Hugo Haldenbrock', amt: 'Zechendirektor', ort: 'Essen', bezirk: 'Ruhrgebiet',
    dank: 'Er erinnert sich gern daran, {merk}. Die Zigarre bietet er dir trotzdem erst nach dem Gespräch an.', neutral: 'Er weiß noch genau, {merk}. Was er davon hält, sagt er nicht.', groll: 'Er hat nicht verziehen, {merk}. Der Händedruck ist kurz.',
  },
  baeuerin: {
    name: 'Therese Aumüller', amt: 'Bäuerin und Sprecherin der Höfe', ort: 'Nürnberg', bezirk: 'Bayern',
    dank: 'Auf dem Dorf weiß man noch, {merk}. Es gibt Kuchen.', neutral: 'Auf dem Dorf weiß man noch, {merk}. Der Kaffee ist dünn.', groll: 'Auf dem Dorf weiß man noch, {merk}. Kuchen gibt es keinen.',
  },
  unternehmer: {
    name: 'Eugen Dachtler', amt: 'Bauherr und Fabrikant', ort: 'Stuttgart', bezirk: 'Schwaben',
    dank: 'Er hat sich gemerkt, {merk}, und bucht es als Guthaben.', neutral: 'Er hat sich gemerkt, {merk}, und bucht es unter Verschiedenes.', groll: 'Er hat sich gemerkt, {merk}, und bucht es als Verlust.',
  },
  buergermeisterin: {
    name: 'Wilhelmine Kessenich', amt: 'Bürgermeisterin', ort: 'Köln', bezirk: 'Rheinland',
    dank: 'Sie rechnet dir hoch an, {merk}.', neutral: 'Sie hat nicht vergessen, {merk}.', groll: 'Sie trägt dir nach, {merk}. Sie sagt es auch.',
  },
  gewerkschafter: {
    name: 'Kurt Matuschek', amt: 'Gewerkschafter und früher Hauer', ort: 'Gelsenkirchen', bezirk: 'Ruhrgebiet',
    dank: 'In der Kaue erzählt man sich noch, {merk}. Er nickt dir zu.', neutral: 'In der Kaue erzählt man sich noch, {merk}. Er wartet ab.', groll: 'In der Kaue erzählt man sich noch, {merk}. Er bleibt stehen, obwohl ein Stuhl frei ist.',
  },
} as const satisfies Record<string, Figurwerte>;
export type Figur = keyof typeof FIGUREN;
export const FIGURENLISTE = Object.keys(FIGUREN) as Figur[];
export const figurwerte = (f: Figur): Figurwerte => FIGUREN[f];
