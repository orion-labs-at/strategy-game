import type { Gruppe } from '../schnittstelle';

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
