import { WAREN, type GebaeudeTyp, type Ware } from '../schnittstelle';

interface Kette { braucht?: Ware[]; liefert?: Ware | 'strom' }
/** Was hinein- und was herausgeht, nur für die Anzeige im Baumenü. Mengen und Dauer kennt allein die Logik. */
export const KETTEN: Partial<Record<GebaeudeTyp, Kette>> = {
  bauernhof: { liefert: 'getreide' }, muehle: { braucht: ['getreide'], liefert: 'mehl' }, baeckerei: { braucht: ['mehl'], liefert: 'nahrung' },
  viehhof: { braucht: ['getreide'], liefert: 'vieh' }, schlachthof: { braucht: ['vieh'], liefert: 'nahrung' },
  holzfaeller: { liefert: 'holz' }, steinbruch: { liefert: 'stein' }, zeche: { liefert: 'kohle' }, erzmine: { liefert: 'erz' }, oelfoerderung: { liefert: 'oel' },
  stahlwerk: { braucht: ['erz', 'kohle'], liefert: 'stahl' }, fabrik: { braucht: ['stahl', 'holz'], liefert: 'gueter' },
  kraftwerk: { braucht: ['kohle'], liefert: 'strom' }, flusskraftwerk: { liefert: 'strom' },
};

const name = (w: Ware | 'strom', typ: GebaeudeTyp): string => w === 'strom' ? 'Strom' : typ === 'baeckerei' && w === 'nahrung' ? 'Brot' : WAREN[w].name;

/** „Braucht Mehl, liefert Brot.“ Leer bei Häusern und Lagern */
export function kettensatz(typ: GebaeudeTyp): string {
  const k = KETTEN[typ];
  if (!k) return '';
  const teile = [k.braucht && `braucht ${k.braucht.map(w => name(w, typ)).join(' und ')}`, k.liefert && `liefert ${name(k.liefert, typ)}`].filter(Boolean).join(', ');
  return `${teile[0].toUpperCase()}${teile.slice(1)}.`;
}
