import { PARTEIEN, type Gegenkandidat, type Gruppe } from '../schnittstelle';

function bild(breite: number, hoehe: number, klasse: string, inhalt: string, name?: string): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', `0 0 ${breite} ${hoehe}`);
  s.setAttribute('class', klasse);
  if (name) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', name); } else s.setAttribute('aria-hidden', 'true');
  s.innerHTML = inhalt;
  return s;
}

/** Die Staatssekretärin, gezeichnet wie ein Passbild von 1950: gewelltes Haar, Brille, Kostüm mit Brosche */
export const beraterinbild = (name: string): SVGSVGElement => bild(72, 88, 'portraet', `
<rect width="72" height="88" fill="#cfc4a4"/>
<path d="M0 0h72v88H0Z" fill="#b9ad8b" opacity=".45"/><circle cx="36" cy="36" r="33" fill="#ddd3b5" opacity=".75"/>
<path d="M17 35C14 19 24 9 37 9s23 9 20 25c4 6 2 14-3 17-2 3-5 4-8 4H27c-4 0-7-2-9-5-4-3-5-10-1-15Z" fill="#4b362a"/>
<path d="M5 88c1-14 9-19 21-22l10 6 11-6c12 3 19 9 20 22Z" fill="#2f4a47"/>
<path d="M27 62h19v7c-2 5-6 8-9.5 8S29 74 27 69Z" fill="#d9ab88"/><path d="M27 62c5 5 13 6 19 0v5c-5 5-14 5-19 0Z" fill="#b98764" opacity=".55"/>
<path d="M27 66 36.5 80 46 66l5 2-14.5 20L22 68Z" fill="#f2ecd9"/><path d="m22 68 14.5 20H29L15 71ZM51 68 36.5 88H44l14-17Z" fill="#253c3a"/>
<path d="M23 34c0-10 5-15 14-15s13.5 5 13.5 15c0 6-.5 12-3 17-2.5 5-6 8.5-10.5 8.5S29 56 26 51c-2.5-5-3-11-3-17Z" fill="#ecc3a0"/>
<path d="M24 45c1 7 6 14.5 13 14.5S49 52 50 45c-3 7-7 11-13 11S27 52 24 45Z" fill="#d49f7a" opacity=".55"/>
<path d="M21 38c-1-13 4-21 16-21 7 0 12 3 14 8-8 2-14 0-19-3-1 6-5 9-9 11-1 2-1 4-2 5Z" fill="#5d4433"/><path d="M50 24c3 4 3 9 2 15-3-4-3-9-6-13Z" fill="#5d4433"/>
<path d="M26 21c5-4 14-5 20-2M23 27c2-3 5-5 8-6M19 43c-1 4 1 8 4 10M54 42c1 4-1 8-4 10" fill="none" stroke="#7a5b45" stroke-width="1.3" stroke-linecap="round"/>
<path d="M27.5 33.5c2-1.6 5-1.6 6.5-.3M40.5 33.2c1.5-1.3 4.5-1.3 6.5.3" fill="none" stroke="#4b362a" stroke-width="1.5" stroke-linecap="round"/>
<g fill="#fbf7ea" fill-opacity=".5" stroke="#3a2c24" stroke-width="1.3"><path d="M25.5 36.5h9.5c.3 4.5-1.5 7-4.7 7s-4.9-2.5-4.8-7ZM39.5 36.5H49c.1 4.5-1.6 7-4.8 7s-5-2.5-4.7-7Z"/><path d="M35 38c1.5-1 3-1 4.5 0" fill="none"/></g>
<circle cx="30.5" cy="39.5" r="1.5" fill="#2b2a24"/><circle cx="44" cy="39.5" r="1.5" fill="#2b2a24"/>
<path d="M37.5 41c-.5 3-1.8 4.5-1.5 5.5.5.9 2.2.9 3.2.4" fill="none" stroke="#b07a58" stroke-width="1.2" stroke-linecap="round"/>
<path d="M31.5 51.5c2-1.2 4-1.3 5.7-.6 1.7-.7 3.8-.6 5.8.6-1.7 2.2-3.5 3-5.8 3s-4.2-.9-5.7-3Z" fill="#a8473c"/>
<circle cx="24" cy="50" r="1.7" fill="#f5efdc"/><circle cx="50" cy="50" r="1.7" fill="#f5efdc"/>
<circle cx="53" cy="78" r="3.2" fill="#d8b24a"/><circle cx="53" cy="78" r="1.3" fill="#8f3a2f"/>
`, name);

const HUT: Record<Gruppe, string> = {
  arbeiter: '<path d="M11 17c0-8 6-11 12-11s12 3 12 10l3 3c-4 1-9 0-13-1s-10 0-14 1Z" fill="#3f4a4a"/><path d="M12 17c6-3 16-3 23 0" stroke="#2b3434" fill="none"/>',
  bauern: '<path d="M4 18c8 4 29 4 38 0-3-3-7-4-9-4 0-6-4-9-10-9s-10 3-10 9c-3 0-7 1-9 4Z" fill="#cfa84a"/><path d="M13 14c6 2 14 2 20 0" stroke="#7c5a1f" stroke-width="2" fill="none"/>',
  unternehmer: '<path d="M7 17c9 3 24 3 32 0-2-2-4-2-6-2l-1-9c-3-2-5 0-9 0s-6-2-9 0l-1 9c-2 0-4 0-6 2Z" fill="#33302c"/><path d="M13.5 12.5c6 1.5 13 1.5 19 0" stroke="#8b2f27" stroke-width="2.5" fill="none"/>',
};
const JACKE: Record<Gruppe, string> = { arbeiter: '#44606b', bauern: '#6d6a3a', unternehmer: '#3d3936' };

/** Frauen tragen Kopftuch, Strohhut über langem Haar oder ein kleines Hütchen. */
const KOPFTUCH: Record<Gruppe, string> = {
  arbeiter: '<path d="M11 24C9 11 15 5 23 5s14 6 12 19c-1-6-4-10-12-10s-11 4-12 10Z" fill="#a8473c"/><path d="M19 7c-1-4 3-5 4-2 1-3 5-2 4 2l-4 2Z" fill="#8f3a2f"/><g fill="#f0e2c4"><circle cx="16" cy="12" r="1"/><circle cx="23" cy="11" r="1"/><circle cx="30" cy="12" r="1"/></g>',
  bauern: HUT.bauern,
  unternehmer: '<ellipse cx="23" cy="17" rx="9.5" ry="5" fill="#dfb491"/><path d="M12 22C10 11 16 6 23 6s13 5 11 16c-1-4-3-6-6-7-5 1-9 0-12-1-2 2-3 4-4 8Z" fill="#6b4a33"/><path d="M14 9c4-6 14-7 19-1l-3 3c-5-2-10-2-14 1Z" fill="#33302c"/><path d="M30 7c3-3 6-2 7 0-2 2-5 3-7 0Z" fill="#8b2f27"/>',
};
const LANGES_HAAR = '<path d="M11 17c-3 8-2 17 2 22h20c4-5 5-14 2-22Z" fill="#6b4a33"/>';
/** Ob das Bild eine Frau zeigt. Die Berufe nennt die Logik fertig gebeugt, ein Test geht alle durch. */
export const istFrau = (beruf: string): boolean => /(\p{L}in|frau|schwester|magd|kraft)(?!\p{L})/iu.test(beruf);

/** Passbild eines Bürgers. Die Kopfbedeckung verrät die Gruppe, der Beruf sagt, ob es eine Frau ist. */
export const buergerbild = (gruppe: Gruppe, beruf: string): SVGSVGElement => bild(46, 52, 'passbild', `
<rect width="46" height="52" fill="#d8cda9"/>${istFrau(beruf) ? LANGES_HAAR : ''}<path d="M3 52c1-10 8-14 20-14s19 4 20 14Z" fill="${JACKE[gruppe]}"/><path d="m17 38 6 8 6-8Z" fill="#efe6cd"/>
<path d="M13 19c0 11 4 18 10 18s10-7 10-18c0-4-20-4-20 0Z" fill="#dfb491"/><path d="M14 25c1 7 4 12 9 12s8-5 9-12c-2 5-5 7-9 7s-7-2-9-7Z" fill="#b98764" opacity=".5"/><g fill="#3a2c24"><circle cx="19" cy="23.5" r="1.1"/><circle cx="27" cy="23.5" r="1.1"/></g><path d="M23 24.5l-1 4h1.5M20 32c2 1.2 4 1.2 6 0" fill="none" stroke="#8f5f42" stroke-width="1.1" stroke-linecap="round"/>${(istFrau(beruf) ? KOPFTUCH : HUT)[gruppe]}`);

/* ---------- Gegenkandidaten ---------- */

/** Hinter jeder Figur liegt ihre Farbe in einem eigenen Muster: Streifen, Punkte oder Karos. So erkennt man sie auch ohne Farbe. */
const MUSTER: Record<Gegenkandidat['partei'], string> = {
  arbeiterpartei: Array.from({ length: 10 }, (_, i) => `M${i * 17 - 88} 88l88-88h8l-88 88Z`).join(''),
  wirtschaft: Array.from({ length: 63 }, (_, i) => { const y = Math.floor(i / 7), x = i % 7 * 12 + (y % 2) * 6 - 3; return `M${x - 2.4} ${y * 10.5 + 2}a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0Z`; }).join(''),
  hofbund: Array.from({ length: 63 }, (_, i) => { const y = Math.floor(i / 7), x = i % 7 * 14 + (y % 2) * 7 - 7; return `M${x} ${y * 11 - 1}l7 11-7 11-7-11Z`; }).filter((_, i) => i % 7 < 6 && Math.floor(i / 7) % 2 === 0).join(''),
};

type Laune = Gegenkandidat['laune'];
/** Jupp Schürkamp: Schiebermütze, buschige Brauen, Ärmel hoch. Das Megafon sinkt mit der Laune. */
const schuerkamp = (gut: boolean): string => `
<path d="M1 88c0-15 6-23 21-27l14 5 14-5c15 4 21 12 21 27Z" fill="#e4d9bb"/><path d="M12 70c-3 5-4 11-4 18M60 70c3 5 4 11 4 18M36 68v20" fill="none" stroke="#b9ab84" stroke-width="1.1"/>
<path d="M20 62h5l5 26h-6ZM52 62h-5l-5 26h6Z" fill="#7a4030"/>
<path d="M28 50h16v10c-3 5-5 8-8 8s-5-3-8-8Z" fill="#c98f6b"/><path d="m27 57 9 11-8 5-7-12ZM45 57l-9 11 8 5 7-12Z" fill="#f6efda" stroke="#b9ab84" stroke-width=".6"/>
<path d="m52 66 7-1.4 1.6 10H52.6Z" fill="#fffdf2" stroke="#8b7f5f" stroke-width=".5"/><path d="m53.5 68.3 4.5-.9M53.8 70.3l4.6-.9" stroke="#8b7f5f" stroke-width=".6"/><path d="M50.5 72.5h12v9q-6 3.5-12 0Z" fill="#d6caa8" stroke="#a5976f" stroke-width=".7"/>
<circle cx="19.6" cy="37" r="3.4" fill="#d79f7b"/><circle cx="52.4" cy="37" r="3.4" fill="#d79f7b"/>
<path d="M19.5 31c0-9 6-14 16.5-14s16.5 5 16.5 14c0 9 .3 13.5-3 19-2.8 4.6-8 7.5-13.5 7.5S25.3 54.6 22.5 50c-3.3-5.5-3-10-3-19Z" fill="#e6b490"/>
<path d="M20 41c.5 10 6 16.5 16 16.5S51.5 51 52 41c-1.8 4.5-4 6.3-7.5 5.5-4-2.2-13-2.2-17 0-3.5.8-5.7-1-7.5-5.5Z" fill="#94745e" opacity=".5"/>
<path d="M24 41.5c1.3 1 3 1.4 4.5 1M48 41.5c-1.3 1-3 1.4-4.5 1" fill="none" stroke="#c4886a" stroke-width=".9" stroke-linecap="round"/>
<ellipse cx="29.5" cy="37" rx="2.6" ry="1.9" fill="#fffaf0"/><ellipse cx="42.5" cy="37" rx="2.6" ry="1.9" fill="#fffaf0"/><circle cx="29.8" cy="37.2" r="1.45" fill="#2b2a24"/><circle cx="42.2" cy="37.2" r="1.45" fill="#2b2a24"/>
<path d="${gut ? 'M23.5 34.5c1.5-4 7-5 10.5-2l-.8 2.6c-3-1.5-6-1.5-9 .3ZM48.5 34.5c-1.5-4-7-5-10.5-2l.8 2.6c3-1.5 6-1.5 9 .3Z' : 'M23.3 36.6c1.8-3.4 6.8-5.6 11-4.3l-.6 2.7c-3.6-.6-6.6.4-9.4 2.5ZM48.7 36.6c-1.8-3.4-6.8-5.6-11-4.3l.6 2.7c3.6-.6 6.6.4 9.4 2.5Z'}" fill="#3d2f25"/>
<path d="M34 37.5c-.6 3.2-3.3 4.3-2.9 6.7.9 2.1 8.9 2.1 9.8 0 .4-2.4-2.3-3.5-2.9-6.7Z" fill="#d18d69"/><path d="M31.5 45c1 .9 2.2.9 3 .3M40.5 45c-1 .9-2.2.9-3 .3" fill="none" stroke="#a5674a" stroke-width=".8" stroke-linecap="round"/>
${gut ? '<path d="M28 48.3c5 1.7 11 1.7 16 0-1 4.7-4.3 6.7-8 6.7s-7-2-8-6.7Z" fill="#6e2a22"/><path d="M29 48.7c4.5 1.3 9.5 1.3 14 0l-.7 1.9c-4 1.1-8.6 1.1-12.6 0Z" fill="#fffaf0"/>' : '<path d="M29.5 52.3c3.6-2.7 9.4-2.7 13 0" fill="none" stroke="#7a3a2c" stroke-width="1.5" stroke-linecap="round"/>'}
<g${gut ? '' : ' transform="translate(0 3.2)"'}><path d="M17 26C13.5 13 23 5 37 5c14.5 0 21.5 8 18.5 20 1.2 2.2.2 4.2-2 4.2-9-4.5-24.5-4.5-34 0-2.4 0-3.6-1.6-2.5-3.2Z" fill="#59625f"/><path d="M21 10.5c-1.5 5-1.5 10 .5 15.5M36.5 5c-1.5 6-1.5 12.5-.5 20M52 10.5c1 4.5 1 10-.5 15" fill="none" stroke="#434b49" stroke-width=".9"/><path d="M18.5 27.5c10-6 25.5-6 35 0 3 1.6 3.6 4.3 1.6 5.4-11.5-5-27.5-5-38.5 0-1.7-1.2-1-3.9 1.9-5.4Z" fill="#363d3b"/><circle cx="37" cy="5.2" r="1.7" fill="#434b49"/></g>
${gut
    ? '<path d="M6 88c0-8 1.5-15 5.5-21l7.5 2c.5 7-.5 13-2 19Z" fill="#e0ab86"/><path d="M3 88c.3-4.5.8-7.5 1.8-10l13 1.3c-.3 3.5-.7 6-1.3 8.7Z" fill="#f4ecd6" stroke="#b9ab84" stroke-width=".7"/><path d="M12.2 35.8C13.5 46 17 53 25.5 58.5L21.3 64C13.5 58.5 6 55.5-1 52.2Z" fill="#dcb354"/><path d="M12.2 35.8C13.5 46 17 53 25.5 58.5L24 60.400C14.5 55 11 46.5 10 38.5Z" fill="#a87c22"/><g transform="rotate(-51 5.6 44)"><ellipse cx="5.6" cy="44" rx="10.6" ry="4.3" fill="#f0d489"/><ellipse cx="5.6" cy="44" rx="8.6" ry="3" fill="#4a3208"/></g><path d="m25.5 58.5 2.3 1.6-3.7 5-2.8-1.100Z" fill="#6b4a10"/><path d="M8.5 64.5c1.5-4.5 7-7.5 10.5-5.5 2.7 2 2.5 6.5-.5 9-3 2-8.5 1.5-10-.5Z" fill="#e6b490"/><path d="M11 62.5c2.3-1.2 4.9-1 7 .4M10.3 65.3c2.3-1 5-.9 7.3.3" fill="none" stroke="#b97f5e" stroke-width=".8" stroke-linecap="round"/>'
    : '<path d="M2 80c0-5 1-9 4-12l10 2-1 10Z" fill="#f4ecd6" stroke="#b9ab84" stroke-width=".7"/><path d="M9.5 72h7C17 77.5 19 81.5 23.5 85H2C6.5 81.5 9 77.5 9.5 72Z" fill="#dcb354"/><path d="M13.5 72h3C17 77.5 19 81.5 23.5 85h-5C15 81 13.7 77 13.5 72Z" fill="#a87c22"/><ellipse cx="12.7" cy="85" rx="10.9" ry="2.9" fill="#f0d489"/><ellipse cx="12.7" cy="85.2" rx="8.7" ry="1.8" fill="#4a3208"/><path d="M6.5 71.5c1.5-3.7 10.5-4 13-.5 1.2 2.7-.5 5.5-3 5.8-4 .7-9.5-1.5-10-5.3Z" fill="#e6b490"/><path d="M9.3 73c2.5-1 5.8-1 8.3.2" fill="none" stroke="#b97f5e" stroke-width=".8" stroke-linecap="round"/>'}`;

/** Dr. Leonore Stüven, aufrecht und unbeeindruckt. Am Rand steht Herr Pahl, der Fahrer. */
const stueven = (gut: boolean): string => `
<path d="M58 88c0-18 3-27 14-30v30Z" fill="#3c434b"/><path d="M64 42c0-6 3-10 8-11v27c-5-2-8-7-8-16Z" fill="#d3a07d"/><path d="M61.5 36.5C60 27.5 64.5 21.5 72 20.5V34c-3.5 0-7 .8-10.5 2.5Z" fill="#23272c"/><path d="M61 37.5c3-2.3 7-3.5 11-3.5v3.6c-3.5.2-6.5 1-9.5 2.4Z" fill="#111417"/><path d="M62.3 32.5c2.8-1.6 6-2.4 9.7-2.5" fill="none" stroke="#c9a044" stroke-width="1.2"/><circle cx="68.3" cy="43" r="1" fill="#2b2a24"/><path d="M69.5 53.3h2.5" stroke="#8a4a38" stroke-width="1"/>
<circle cx="37" cy="9.8" r="6.8" fill="#7d5a38"/><path d="M32 8c3-2.5 7-2.5 10 0M33 12c2.5-1.7 5.5-1.7 8 0" fill="none" stroke="#a98457" stroke-width=".8"/>
<path d="M21 36c-3-15 4-24 15.5-24S55 21 52 36c-1 5-2.5 8-5 10H26c-2.5-2-4-5-5-10Z" fill="#7d5a38"/>
<path d="M6 88c.5-15 8-21 22-25l8.5 5 8.5-5c13 4 20 10 20.5 25Z" fill="#2f3644"/>
<path d="M31 50h11v11c-1.5 3.5-3.5 5.5-5.5 5.5S32.5 64.5 31 61Z" fill="#d9a584"/><path d="m30 59 6.5 9-6.5 20h13L36.5 68l6.5-9 5 3.5L43 88H30l-5-25.5Z" fill="#f7f1df"/><path d="M36.5 69c-3-2.5-7-3-9-1 .5 3.5 4 5 9 2.5 5 2.5 8.5 1 9-2.5-2-2-6-1.5-9 1Z" fill="#fffdf4" stroke="#c9bd97" stroke-width=".6"/><circle cx="36.5" cy="70" r="1.5" fill="#d8b24a"/>
<path d="M27.5 62.5 24 66l8 22h-5L17 67ZM45.5 62.5 49 66l-8 22h5l10-21Z" fill="#232936"/>
<path d="M24 32c0-9.5 5-15 12.5-15S49 22.5 49 32c0 7-1 12-3.7 17-2.3 4.4-5.5 6.8-8.8 6.8s-6.5-2.4-8.8-6.8C25 44 24 39 24 32Z" fill="#f0caa9"/>
<path d="M25 42c1.2 8 5.5 13.8 11.5 13.8S46.8 50 48 42c-2.5 5.5-6 8.5-11.5 8.5S27.5 47.5 25 42Z" fill="#d49f7a" opacity=".45"/><ellipse cx="28.7" cy="43.5" rx="2.6" ry="1.7" fill="#df9079" opacity=".35"/><ellipse cx="44.3" cy="43.5" rx="2.6" ry="1.7" fill="#df9079" opacity=".35"/>
<path d="M22.8 35c-2-14.5 4-21.5 13.7-21.5S52.2 20.5 50.2 35c-.6-6.5-2.4-10.7-5.4-13-4.8-2-11.8-2-16.6 0-3 2.3-4.8 6.5-5.4 13Z" fill="#93704a"/><path d="M27 21.5c1.5-3.5 4-5.5 7-6.3M46 21.5c-1.5-3.5-4-5.5-7-6.3M36.5 15v5.5" fill="none" stroke="#c29d6d" stroke-width=".9" stroke-linecap="round"/>
<ellipse cx="30.8" cy="36.5" rx="2.5" ry="1.7" fill="#fffaf0"/><ellipse cx="42.2" cy="36.5" rx="2.5" ry="1.7" fill="#fffaf0"/><circle cx="31.2" cy="36.5" r="1.45" fill="#33433c"/><circle cx="42.6" cy="36.5" r="1.45" fill="#33433c"/><path d="M27.9 36c1.6-1.9 4.4-1.9 5.9-.1M39.2 35.9c1.5-1.8 4.3-1.8 5.9.1" fill="none" stroke="#3a2c24" stroke-width="1.1" stroke-linecap="round"/>
<path d="${gut ? 'M27.3 32.3c2-1.4 4.8-1.4 6.7-.2M39 29.3c1.7-2.3 5-2.5 7.2-.2' : 'M27.3 32.4c2-1.4 4.8-1.4 6.7-.1M39 32.3c1.9-1.3 4.7-1.3 6.7.1'}" fill="none" stroke="#5e4329" stroke-width="1.5" stroke-linecap="round"/>
<path d="M36.8 37.5c-.3 3-1.8 4.6-1.5 5.9.5.9 2.3.9 3.2.3" fill="none" stroke="#b97f5e" stroke-width="1.1" stroke-linecap="round"/>
${gut ? '<path d="M32 48.7c1.7-1 3.2-1.2 4.5-.6 1.5-.7 3.5-.9 5.8-1.5-1 3.2-3 4.7-5.5 4.7-2 0-3.6-.9-4.8-2.6Z" fill="#b13f35"/><path d="M32 48.7c3.5.6 7 .1 10.3-2.1" fill="none" stroke="#7e2a22" stroke-width=".7" stroke-linecap="round"/>' : '<path d="M32.5 49.3c1.4-1.1 2.8-1.3 4-.7 1.3-.6 2.7-.4 4 .7-1.2 1-2.5 1.4-4 1.4s-2.8-.4-4-1.4Z" fill="#b13f35"/>'}
<circle cx="23.8" cy="43" r="1.5" fill="#fbf7ea" stroke="#b9ab84" stroke-width=".4"/><circle cx="49.2" cy="43" r="1.5" fill="#fbf7ea" stroke="#b9ab84" stroke-width=".4"/>
${gut
    ? '<path d="m0 71 17-3.5 4.5 20.5H0Z" fill="#8a5630"/><path d="m0 71 17-3.5 1.3 6L0 78Z" fill="#6b3f20"/><path d="m7.5 73.5 4-.9 1 4.4-4 .9Z" fill="#d8b24a"/><path d="M13 88c-.5-4 1-7.5 5-9.5 3.5-.5 5.5 2 5.5 5L22.5 88Z" fill="#f0caa9"/><path d="M15.5 81.5c2-.8 4.3-.8 6.3.3M15 84.3c2-.7 4.6-.6 6.7.4" fill="none" stroke="#c98f6b" stroke-width=".8" stroke-linecap="round"/><path d="M8 88c0-3 1.5-5.5 5-7l2 7Z" fill="#2f3644"/>'
    : '<path d="M16 72h41v16H16Z" fill="#8a5630"/><path d="M16 72h41v5.5q-20.5 4-41 0Z" fill="#6b3f20"/><path d="M34 76h5v5.5h-5Z" fill="#d8b24a"/><path d="M13 82c0-5 2.5-9.5 7-11.5 2.7-.4 4.3 1.3 4 3.5-.4 2.6-2.5 4-4 6.5ZM60 82c0-5-2.5-9.5-7-11.5-2.7-.4-4.3 1.3-4 3.5.4 2.6 2.5 4 4 6.5Z" fill="#f0caa9"/><path d="M18.5 73.5c1.3-.7 2.7-.8 4-.3M54.5 73.5c-1.3-.7-2.7-.8-4-.3" fill="none" stroke="#c98f6b" stroke-width=".8" stroke-linecap="round"/><path d="M7 88c0-5 3-9 7.5-10.5L19 88ZM66 88c0-5-3-9-7.5-10.5L54 88Z" fill="#2f3644"/>'}`;

const LODENHUT = '<path d="M20.5 21.5C20 9.5 25 4 30.5 5.5c3 1 8 1 11 0C47 4 52 9.5 51.5 21.5Z" fill="#6b7756"/><path d="M36 7.5c-1 3-1 6 0 9" fill="none" stroke="#4c5740" stroke-width="1.1"/><path d="M20.5 17.5c10 2.5 21 2.5 31 0v4.5c-10 2.5-21 2.5-31 0Z" fill="#7c5a1f"/><path d="M47.5 19.5c1-8 6-15.5 13-18.5 1.5 7-3 15-11 19.5Z" fill="#b8372d"/><path d="M48.5 19.5C51 13 55 7 59.5 2.5" fill="none" stroke="#f0ddb2" stroke-width=".8"/><path d="M9 24.5c10-6 44-6 54 0 1.5 3-3.5 5.5-8 5-11-2.7-27-2.7-38 0-4.5.5-9.5-2-8-5Z" fill="#4f5a41"/>';
/** Vitus Weidacher, zufrieden mit sich. Ist die Laune hin, sind Hut und Ordner offen. */
const weidacher = (gut: boolean): string => `
<path d="M0 88c0-15 7-23 23-27l13 4 13-4c16 4 23 12 23 27Z" fill="#5f6646"/><path d="M28 51h16v9c-3 4-5 6.5-8 6.5S31 64 28 60Z" fill="#cf936f"/><path d="m27 58 9 9-3.5 5.5L23 62ZM45 58l-9 9 3.5 5.5L49 62Z" fill="#f4ecd6"/>
<path d="M23 61.5 32.5 72 30 88h12l-2.5-16L49 61.5l5 2L45.5 88h-19L18 63.5Z" fill="#3f6b3a"/><path d="M34 71h4l1.2 17h-6.4Z" fill="#8f3a2f"/>
<circle cx="19.8" cy="38" r="3.3" fill="#dba07b"/><circle cx="52.2" cy="38" r="3.3" fill="#dba07b"/>
<path d="M20.5 32c0-9 6-13.5 15.5-13.5S51.5 23 51.5 32c0 9 0 13-3 18-2.7 4.5-7.5 7.5-12.5 7.5S26.2 54.5 23.5 50c-3-5-3-9-3-18Z" fill="#ecb795"/>
<path d="M22 43c1 9 6 14.5 14 14.5S49 52 50 43c-2.5 6-7 9.5-14 9.5S24.5 49 22 43Z" fill="#cd8f6c" opacity=".5"/><ellipse cx="26.5" cy="43" rx="3.8" ry="2.7" fill="#d8674f" opacity=".42"/><ellipse cx="45.5" cy="43" rx="3.8" ry="2.7" fill="#d8674f" opacity=".42"/>
<path d="M20.5 33c-.3-3 .2-5 1.5-7 1 2 1.5 5 1.3 9ZM51.5 33c.3-3-.2-5-1.5-7-1 2-1.5 5-1.3 9Z" fill="#8d8577"/>
${gut ? '<path d="M27 37.7c1.4-1.7 4-1.7 5.5 0M39.5 37.7c1.5-1.7 4.1-1.7 5.5 0" fill="none" stroke="#2b2a24" stroke-width="1.5" stroke-linecap="round"/><path d="M25.7 33.4c2-1.7 5.3-1.8 7.5-.4M38.8 33c2.2-1.4 5.5-1.3 7.5.4" fill="none" stroke="#8d8577" stroke-width="1.9" stroke-linecap="round"/>'
    : '<ellipse cx="29.8" cy="37.5" rx="2.4" ry="1.8" fill="#fffaf0"/><ellipse cx="42.2" cy="37.5" rx="2.4" ry="1.8" fill="#fffaf0"/><circle cx="29.8" cy="37.9" r="1.4" fill="#2b2a24"/><circle cx="42.2" cy="37.9" r="1.4" fill="#2b2a24"/><path d="M25.8 34.3c1.7-1.9 4.8-3 7.2-2.7M46.2 34.3c-1.7-1.9-4.8-3-7.2-2.7" fill="none" stroke="#8d8577" stroke-width="1.9" stroke-linecap="round"/>'}
<path d="M34.2 37c-.7 3.2-3 4.2-2.6 6.3.8 1.9 8 1.9 8.8 0 .4-2.1-1.9-3.1-2.6-6.3Z" fill="#db9570"/>
${gut ? '<path d="M30.5 51.5c3.5 2 7.5 2 11 0" fill="none" stroke="#8a3a2c" stroke-width="1.3" stroke-linecap="round"/><path d="M36 45.5c-3-1.7-6.7-1-9 1.5-1.7 1.7-3.7 1.5-5-.5-.5 4.5 3.5 7 7.5 6 3-.7 5-2.3 6.5-4 1.5 1.7 3.5 3.3 6.5 4 4 1 8-1.5 7.5-6-1.3 2-3.3 2.2-5 .5-2.3-2.5-6-3.2-9-1.5Z" fill="#8d8577"/><path d="M34 47.5c-2 1.7-4.5 2.7-7 2.7M38 47.5c2 1.7 4.5 2.7 7 2.7" fill="none" stroke="#b5ad9d" stroke-width=".8" stroke-linecap="round"/>'
    : '<path d="M36 45.5c-3.5-1.2-7.5 0-9.5 3-1 2-2 4-3.3 5.3 3.8.7 6.8-.5 9-2.5 1.5-1.3 2.7-2 3.8-2.5 1.1.5 2.3 1.2 3.8 2.5 2.2 2 5.2 3.2 9 2.5-1.3-1.3-2.3-3.3-3.3-5.3-2-3-6-4.2-9.5-3Z" fill="#8d8577"/><path d="M34 47.7c-2.5.7-4.5 2-6 4M38 47.7c2.5.7 4.5 2 6 4" fill="none" stroke="#b5ad9d" stroke-width=".8" stroke-linecap="round"/>'}
${gut ? LODENHUT : '<path d="M20.5 32C18 21 24 14.5 36 14.5S54 21 51.5 32c-.7-5-2.5-8-5-9.5-6-1.5-15-1.5-21 0-2.5 1.5-4.3 4.5-5 9.5Z" fill="#8d8577"/><path d="M27 21c6-4 14-4.5 21-1M25.5 23.5c5-3 10-4.3 15-4" fill="none" stroke="#b5ad9d" stroke-width=".9" stroke-linecap="round"/>'}
${gut
    ? '<path d="M13 65h26l2.5 20H15Z" fill="#c9a662" stroke="#8a6a2e" stroke-width=".8"/><path d="M16.5 68.5h20l.7 6.5h-20Z" fill="#fffdf2"/><text x="27" y="73.7" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="5.2" fill="#3b2f1d">Anträge</text><path d="M2 88c0-7 3-11.5 9-12 11-.5 24 .5 37 3 5 1.5 5 6 1.5 9Z" fill="#6f7752"/><path d="M70 88c0-8-3-12.5-8.5-13C50 74.5 38 77 27 82c-4 2.5-3.5 5-2 6Z" fill="#7d865e"/><path d="M33 79.5c-4 .5-9 2-11.5 4.5-1 2 .5 4 3 4h9Z" fill="#ecb795"/><path d="M24 84.3c2.5-1.5 5-2.3 8-2.8M25.5 86.7c2-.9 4-1.4 6.5-1.7" fill="none" stroke="#c4805c" stroke-width=".8" stroke-linecap="round"/><path d="M36.5 78.5 35 88" stroke="#525a3b" stroke-width="1"/>'
    : '<path d="m34 74 14-4 17 1.5V88H34Z" fill="#c9a662" stroke="#8a6a2e" stroke-width=".8"/><path d="m35.5 76 12.5-3.5V88H35.5Z" fill="#fffdf2"/><path d="m48 72.5 15.5 1.3V88H48Z" fill="#f3ead2"/><path d="m38 79 8-2.2M38 82l8-2.2M38 85l8-2.2M50.5 77l10 .8M50.5 80l10 .8M50.5 83l7 .6" stroke="#8b7f5f" stroke-width=".8"/><path d="M57 88c.5-3.5 3-6 6.5-6 2 .2 3 2 2.5 6Z" fill="#ecb795"/><g transform="translate(-4.5 63) scale(.62) rotate(-8 36 20)">' + LODENHUT + '</g><path d="M9 88c-1.5-3.5 0-7 3.5-8 3-.3 5 1.5 5 4.5L16.5 88Z" fill="#ecb795"/><path d="M12 83.5c1.3-.6 2.8-.6 4 0" fill="none" stroke="#c4805c" stroke-width=".8" stroke-linecap="round"/>'}`;

const FIGUR: Record<Gegenkandidat['partei'], (gut: boolean) => string> = { arbeiterpartei: schuerkamp, wirtschaft: stueven, hofbund: weidacher };
/** Wer gegen dich antritt, als Passbild oder Plakat. Ohne Namen ist es nur Schmuck. */
export function gegnerbild(partei: Gegenkandidat['partei'], laune: Laune, name?: string): SVGSVGElement {
  const { farbe } = PARTEIEN[partei], s = bild(72, 88, 'gegnerbild', `<rect width="72" height="88" fill="#efe3c2"/><path d="${MUSTER[partei]}" fill="${farbe}" opacity=".8"/><circle cx="36" cy="37" r="31" fill="#f3ead2" opacity=".82"/>${FIGUR[partei](laune === 'zuversichtlich')}`, name);
  // Ist der Platz zu niedrig, fehlt unten etwas, nie am Kopf.
  s.setAttribute('preserveAspectRatio', 'xMidYMin slice');
  s.setAttribute('data-fest', `gegner-${partei}-${laune}`);
  return s;
}

/* ---------- Radiostudio ---------- */

/** Tischmikrofon des Landesrundfunks. Es steht zwischen den beiden, damit es kein Gesicht verdeckt. */
const mikrofon = (x: number): string => `<g transform="translate(${x} 0)">
<ellipse cx="0" cy="87.3" rx="11" ry="2.7" fill="#1a0e06" opacity=".55"/><path d="M-9 86.5C-9 83-5 82 0 82s9 1 9 4.5C9 88.6-9 88.6-9 86.5Z" fill="#3c4244"/><path d="M-7 84.6c2-1.3 9-1.9 13-.6" fill="none" stroke="#aeb8b6" stroke-width=".8" stroke-linecap="round"/>
<path d="M-1.3 62h2.6v21h-2.6Z" fill="#747d7e"/><path d="M-.9 62h.8v21h-.8Z" fill="#d5dcd8"/><path d="M-9.5 47v7c0 6 4 9.5 9.5 9.5S9.5 60 9.5 54v-7" fill="none" stroke="#59615f" stroke-width="1.7"/>
<rect x="-7.5" y="33" width="15" height="28" rx="7.5" fill="#8d9796"/><path d="M-7.5 41v12c0 5 3 8 7.5 8-3-2-4.2-5-4.2-9V42c0-4 1.2-7 4.2-9-4.5 0-7.5 3-7.5 8Z" fill="#e8eeea" opacity=".75"/><path d="M4 34.5c2.2 1.4 3.5 3.7 3.5 6.5v12c0 3-1.3 5.3-3.5 6.7Z" fill="#4b5352" opacity=".7"/>
<path d="M-6.5 38.5h13M-7.2 41.5H7.2M-7.5 44.5h15M-7.5 52.5h15M-7.2 55.5H7.2M-6.3 58.5H6.3" stroke="#2c3232" stroke-width="1.2"/><rect x="-8.3" y="46.4" width="16.6" height="4.3" rx="1" fill="#8f2b20"/><path d="M-6 48.5H6" stroke="#f6e7bd" stroke-width="1.1" stroke-dasharray="1.7 .8"/><circle cx="-9.5" cy="47" r="1.5" fill="#c9d1cd"/><circle cx="9.5" cy="47" r="1.5" fill="#c9d1cd"/></g>`;

/** Du, von hinten gesehen: So sitzt du selbst am Tisch, und niemand muss wissen, wie du aussiehst. */
const VON_HINTEN = `
<path d="M0 88c.5-16 8-23.5 24-27l12 3 12-3c16 3.5 23.5 11 24 27Z" fill="#27363c"/><path d="M8 88c0-5 .5-9 2-13M64 88c0-5-.5-9-2-13M36 66v22" fill="none" stroke="#172226" stroke-width="1"/>
<path d="M28.5 48h15v14c-3.5 3.5-11.5 3.5-15 0Z" fill="#c08a67"/><path d="M28.5 48h15v5c-4 4-11 4-15 0Z" fill="#8f5d42" opacity=".6"/><path d="M25.5 60.5c6 4 15 4 21 0l2 4.5c-7 4.5-18 4.5-25 0Z" fill="#f2ecd9"/><path d="M25.5 63.5c6.5 4 14.5 4 21 0" fill="none" stroke="#c9bd97" stroke-width=".7"/>
<ellipse cx="19.8" cy="37" rx="2.8" ry="4.4" fill="#c98f6b"/><ellipse cx="52.2" cy="37" rx="2.8" ry="4.4" fill="#e0a982"/>
<path d="M20 33c0-13 6-20 16-20s16 7 16 20c0 8-2.5 14-6 17.5-1.5 2.5-3 5.5-5 6-2.5-1-7.5-1-10 0-2-.5-3.5-3.5-5-6C22.5 47 20 41 20 33Z" fill="#4a372c"/><path d="M52 33c0 8-2.5 14-6 17.5-1.5 2.5-3 5.5-5 6-2.5-1-7.5-1-10 0-2-.5-3.5-3.5-5-6C23.5 48 21.5 44 20.700 39.5 25 47 30 49.5 37 49.5S49.5 43 52 33Z" fill="#33251d"/>
<path d="M34.5 22c3-2 6.5-.5 6.5 2.5M31 25c-1-5 4-8.5 9-7 4.5 1.5 6.5 6 5 10.5M27.5 27c-1.5-7 3.5-13 11-12.5M36 27c1.5 4 1 9-1 13M41.5 29c.5 4-.5 8-2.5 11.5M30 30c.5 3.5 0 7-1.5 10" fill="none" stroke="#6a5041" stroke-width=".9" stroke-linecap="round"/>
<path d="M18.5 35C15.5 17 23 8.5 36 8.5S56.5 17 53.5 35" fill="none" stroke="#1b1f20" stroke-width="3"/><path d="M20.5 25C23 14.5 28 10.2 36 10.2" fill="none" stroke="#6f7a7b" stroke-width=".8" stroke-linecap="round"/><rect x="14.5" y="29" width="6.5" height="15" rx="3" fill="#1b1f20"/><rect x="51" y="29" width="6.5" height="15" rx="3" fill="#1b1f20"/>
<path d="M57.5 32v9" stroke="#ffd58a" stroke-width="1.2" stroke-linecap="round"/><path d="M52 20c1.5 2.5 2 5.5 2 8.5M50.5 46c-1 3-2.5 5.5-4.5 7.3M49 62c13 3.5 19.5 9.5 21.5 20" fill="none" stroke="#ffd58a" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`;

/** Wer im Studio am Tisch sitzt, mit Mikrofon davor. Der Tisch gehört zum Studio, dort hört die Figur auf. */
export function studiobild(wer: Gegenkandidat['partei'] | 'du', laune: Laune = 'zuversichtlich'): SVGSVGElement {
  const du = wer === 'du', s = bild(98, 88, 'studiobild', `<svg x="${du ? 0 : 26}" width="72" height="81" viewBox="0 0 72 81">${du ? VON_HINTEN : FIGUR[wer](laune === 'zuversichtlich')}</svg>${mikrofon(du ? 85 : 13)}`);
  s.setAttribute('preserveAspectRatio', `${du ? 'xMinYMax' : 'xMaxYMax'} meet`);
  s.setAttribute('data-fest', `studio-${wer}-${laune}`);
  return s;
}
