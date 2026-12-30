import type { Folge } from '../../schnittstelle';

/** Vorschau einer Antwort, sortiert nach dem, was man wissen will */
export interface Vorschau {
  kostet: Folge[]; bringt: Folge[]; dafuer: Folge[]; dagegen: Folge[]; sonst: Folge[];
  /** An eine Bedingung geknüpft: Das Wort davor wird zur Überschrift, zum Beispiel „Gebrochen“ und „−10“. */
  wenn: { wann: string; folge: Folge }[];
}

/** Ein Vorzeichen und eine Zahl oder ausgeschrieben „kostet 33 Geld im Monat“ */
const MENGE = /^([+−]\d|(kostet|spart) \d)/, BEDINGT = /^(sofort|gehalten|gebrochen|geschafft|verfehlt|gewonnen|verloren) ([+−]\d.*)$/;

/** Wer dafür ist, wer dagegen, was es kostet und was es bringt. `gruppen` sind die Namen der Volksgruppen. */
export function vorschau(folgen: readonly Folge[], gruppen: readonly string[]): Vorschau {
  const v: Vorschau = { kostet: [], bringt: [], dafuer: [], dagegen: [], sonst: [], wenn: [] };
  for (const f of folgen) {
    if (f.text === 'keine Folgen') continue;
    const bedingt = BEDINGT.exec(f.text);
    if (bedingt) v.wenn.push({ wann: bedingt[1][0].toUpperCase() + bedingt[1].slice(1), folge: { ...f, text: bedingt[2] } });
    else if (gruppen.some(g => f.text.includes(g))) (f.gut ? v.dafuer : v.dagegen).push(f);
    // „Kostet“ und „Bringt“ stehen schon davor.
    else if (MENGE.test(f.text)) (f.gut ? v.bringt : v.kostet).push({ ...f, text: f.text.replace(/^(kostet|spart) /, '') });
    else v.sonst.push(f);
  }
  return v;
}

export const VORSCHAUTITEL = { kostet: 'Kostet', bringt: 'Bringt', dafuer: 'Dafür', dagegen: 'Dagegen', sonst: 'Außerdem' } as const satisfies Record<Exclude<keyof Vorschau, 'wenn'>, string>;
