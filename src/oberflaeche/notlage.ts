import { fuelle, inMonaten, type Kernwert, type Uebersicht } from '../schnittstelle';

/** Was keinen Aufschub duldet. Es meldet sich je Ursache einmal und erst wieder, wenn sie behoben war. */
export interface Notlage { nr: string; text: string; /** Dorthin führt ein Klick */ wert: Kernwert }

/** Unter `ab` Geld und im Minus brennt es. Wer sein Geld gerade verbaut hat, weiß das selbst. */
const KASSE = { ab: 15, behoben: 40 };
/** Hunger und Kälte unter dieser Grenze sieht niemand. Dieselbe wie in der Kopfleiste */
const SPUERBAR = 0.02;
const UMSTURZ = 'Die Leute wollen dich loswerden. Der Umsturz droht {wann}.';

/** `gemeldet`: Was schon gemeldet ist, gilt erst als behoben, wenn wirklich Luft ist. */
export function notlagen({ staat: s }: { staat: Pick<Uebersicht['staat'], 'hunger' | 'kaelte' | 'geld'> & Partial<Pick<Uebersicht['staat'], 'umsturzIn'>> & { vormonat: Pick<Uebersicht['staat']['vormonat'], 'geld'> } }, gemeldet: { has(nr: string): boolean }): Notlage[] {
  const liste: (Notlage | false)[] = [
    typeof s.umsturzIn === 'number' && { nr: 'umsturz', text: fuelle(UMSTURZ, { wann: inMonaten(s.umsturzIn) }), wert: 'stimmung' },
    s.hunger > SPUERBAR && { nr: 'hunger', text: 'Die Nahrung ist alle. Dein Volk hungert.', wert: 'versorgung' },
    s.kaelte > SPUERBAR && { nr: 'kaelte', text: 'Die Kohle ist alle. In den Wohnungen wird gefroren.', wert: 'versorgung' },
    (gemeldet.has('kasse') ? s.geld < KASSE.behoben : s.geld < KASSE.ab && s.vormonat.geld < 0) && { nr: 'kasse', text: 'Die Kasse ist fast leer, und jeden Monat wird es weniger.', wert: 'geld' },
  ];
  return liste.filter(x => !!x);
}
