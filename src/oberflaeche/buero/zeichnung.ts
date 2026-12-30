import { bild } from './baustein';
import { istFrau } from '../portraet';

/* Gezeichnete Dinge auf dem Schreibtisch und kleine Bilder für Akten und Zeitungen. Alles entsteht hier im Code. */

export const telefon = (): SVGElement => bild('telefon', '0 0 170 128', `
<defs><linearGradient id="tel-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4b50"/><stop offset=".35" stop-color="#1d1e21"/><stop offset="1" stop-color="#0b0b0d"/></linearGradient>
<linearGradient id="tel-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5b61"/><stop offset=".3" stop-color="#202125"/><stop offset="1" stop-color="#101113"/></linearGradient></defs>
<ellipse cx="86" cy="117" rx="78" ry="9" fill="#000" opacity=".38"/>
<path d="M20 112Q17 100 30 82L50 50Q54 43 63 43H107Q116 43 120 50L140 82Q153 100 150 112Q149 117 143 117H27Q21 117 20 112Z" fill="url(#tel-a)"/>
<path d="M31 85L52 52Q56 46 64 46H106" fill="none" stroke="#8b8c93" stroke-width="1.5" opacity=".7"/>
<path d="M52 44V33H62V44M108 44V33H118V44" stroke="#2a2b2f" stroke-width="5" fill="none"/>
<path d="M12 36Q12 13 35 13H135Q158 13 158 36V45Q158 52 150 52H131Q124 52 124 45Q122 32 111 31H59Q48 32 46 45Q46 52 39 52H20Q12 52 12 45Z" fill="url(#tel-b)"/>
<path d="M18 33Q20 18 36 17H134Q147 18 151 28" fill="none" stroke="#a9aab0" stroke-width="2" opacity=".55" stroke-linecap="round"/>
<circle cx="85" cy="84" r="28" fill="#17181a" stroke="#c9a044" stroke-width="1.6"/>
${Array.from({ length: 10 }, (_, i) => { const w = (i * 29 - 120) * Math.PI / 180; return `<circle cx="${(85 + Math.cos(w) * 19.5).toFixed(1)}" cy="${(84 + Math.sin(w) * 19.5).toFixed(1)}" r="4" fill="#efe6cd" stroke="#000" stroke-width=".8"/>`; }).join('')}
<circle cx="85" cy="84" r="10" fill="#efe6cd"/><path d="M79 81H91M79 85H91M81 89H89" stroke="#7a705a" stroke-width="1.1"/>
<path d="M150 108Q166 108 164 96Q162 86 168 80" fill="none" stroke="#17181a" stroke-width="3"/>`);

export const radio = (): SVGElement => bild('radio', '0 0 230 124', `
<defs><linearGradient id="rad-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8683a"/><stop offset=".2" stop-color="#7d4726"/><stop offset="1" stop-color="#4b2713"/></linearGradient>
<linearGradient id="rad-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a0"/><stop offset="1" stop-color="#d99a35"/></linearGradient>
<pattern id="rad-t" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#c5a878"/><path d="M0 0L4 4M4 0L0 4" stroke="#8d6d42" stroke-width=".8"/></pattern></defs>
<ellipse cx="115" cy="116" rx="110" ry="7" fill="#000" opacity=".35"/>
<path d="M6 30Q6 6 32 6H198Q224 6 224 30V108Q224 113 219 113H11Q6 113 6 108Z" fill="url(#rad-h)"/>
<path d="M12 30Q13 11 33 11H197Q217 11 218 30" fill="none" stroke="#e0a872" stroke-width="1.6" opacity=".7"/>
<rect x="18" y="20" width="194" height="52" rx="8" fill="url(#rad-t)" stroke="#3a1e0e" stroke-width="2"/>
<path d="M50 20V72M82 20V72M114 20V72M146 20V72M178 20V72" stroke="#7a4a27" stroke-width="2.4"/>
<rect x="54" y="79" width="122" height="26" rx="4" fill="url(#rad-s)" stroke="#c9a044" stroke-width="2"/>
<path d="M62 87H168M62 95H168" stroke="#6b4310" stroke-width=".8"/><path d="${Array.from({ length: 21 }, (_, i) => `M${64 + i * 5.1} 84V${i % 5 ? 87 : 90}`).join('')}" stroke="#6b4310" stroke-width="1"/>
<path d="M128 80V104" stroke="#b8372d" stroke-width="2"/>
${[34, 196].map(x => `<circle cx="${x}" cy="92" r="12" fill="#2a1a10"/><circle cx="${x}" cy="91" r="9.5" fill="#e6d6ae"/><circle cx="${x}" cy="91" r="4" fill="#c9a044"/>`).join('')}`);

export const lampe = (): SVGElement => bild('lampe', '0 0 150 214', `
<defs><linearGradient id="lam-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0a0"/><stop offset=".4" stop-color="#2e8b62"/><stop offset="1" stop-color="#145237"/></linearGradient>
<linearGradient id="lam-m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a18"/><stop offset=".4" stop-color="#f3d684"/><stop offset="1" stop-color="#8a6518"/></linearGradient></defs>
<ellipse cx="76" cy="202" rx="52" ry="9" fill="#000" opacity=".4"/>
<path d="M69 70H81V176H69Z" fill="url(#lam-m)"/><path d="M75 34V20" stroke="url(#lam-m)" stroke-width="7" stroke-linecap="round"/>
<path d="M34 196Q34 180 62 175H88Q116 180 116 196Q116 201 110 201H40Q34 201 34 196Z" fill="url(#lam-m)"/>
<path d="M8 72Q10 34 42 30H108Q140 34 142 72Q142 76 137 76H13Q8 76 8 72Z" fill="url(#lam-g)"/>
<path d="M18 62Q21 40 44 36H84" fill="none" stroke="#dff7e6" stroke-width="4" opacity=".55" stroke-linecap="round"/>
<path d="M10 76H140V80H10Z" fill="url(#lam-m)"/><path class="bu-schein" d="M18 80H132V86Q75 96 18 86Z" fill="#fff0b8"/>
<path d="M104 80V108" stroke="#c9a044" stroke-width="1.4"/><circle cx="104" cy="111" r="3.6" fill="#f3d684"/>`);

export const reisszwecke = (): SVGElement => bild('zwecke', '0 0 16 16', '<circle cx="8.6" cy="9" r="6" fill="#000" opacity=".3"/><circle cx="8" cy="7.6" r="5.6" fill="#b8372d"/><circle cx="6.4" cy="6" r="1.8" fill="#f0a89b"/>', 'bu-zwecke');
export const klammer = (): SVGElement => bild('klammer', '0 0 18 44', '<path d="M5 12V34Q5 40 9.5 40T14 34V9Q14 3 8.5 3T3 9V29" fill="none" stroke="#6d7276" stroke-width="2.2"/><path d="M4.4 12V34" stroke="#dfe3e4" stroke-width=".8"/>', 'bu-klammer');

const GESICHT = {
  2: '<path d="M10 19Q16 25 22 19"/>', 1: '<path d="M10.5 21H21.5"/>', 0: '<path d="M10 23Q16 17 22 23"/>',
} as const;
/** Gesicht wie mit Tinte gemalt */
export const gesicht = (art: 0 | 1 | 2): SVGElement => bild(`gesicht-${art}`, '0 0 32 32', `<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="16" cy="16" r="12.5"/>${GESICHT[art]}</g><circle cx="11.6" cy="12.5" r="1.8" fill="currentColor"/><circle cx="20.4" cy="12.5" r="1.8" fill="currentColor"/>`, 'bu-gesicht');

/* ---------- Passbilder ---------- */

const KOPF: Record<string, string> = {
  muetze: '<path d="M17 27Q16 13 31 13Q47 13 46 25Q53 26 54 30Q42 28 17 29Z" fill="#4d4335"/><path d="M19 29V35M44 29V35" stroke="#5d5140" stroke-width="2.5"/>',
  tuch: '<path d="M14 40Q11 12 31 11Q51 12 48 40Q46 50 40 54L42 38Q42 22 31 22Q20 22 20 38L22 54Q16 50 14 40Z" fill="#7d6a4c"/><path d="M18 24L22 30M24 15L28 20M36 15L34 20M44 24L41 30" stroke="#c3ae85" stroke-width="1.6"/>',
  hut: '<path d="M10 28Q31 22 52 28Q52 31 46 31H16Q10 31 10 28Z" fill="#3f372c"/><path d="M18 27Q18 9 27 11Q31 13 36 11Q45 9 44 27Z" fill="#4d4335"/><path d="M18 23Q31 20 44 23V27Q31 24 18 27Z" fill="#2b251c"/>',
  dutt: '<circle cx="31" cy="11" r="7" fill="#5d5140"/><path d="M17 36Q14 15 31 15Q48 15 45 36Q44 25 36 23Q25 22 20 27Q18 30 17 36Z" fill="#5d5140"/>',
  glatze: '<path d="M17 34Q15 28 18 25L20 36ZM45 34Q47 28 44 25L42 36Z" fill="#8d8069"/>',
  bob: '<path d="M16 44Q12 13 31 13Q50 13 46 44L41 45Q43 28 38 24Q26 26 21 31L21 45Z" fill="#4d4335"/>',
  scheitel: '<path d="M18 32Q15 14 31 14Q47 14 44 32Q43 24 38 22Q27 24 22 21Q19 25 18 32Z" fill="#4d4335"/>',
  wellen: '<path d="M15 42Q10 34 15 28Q12 18 22 17Q26 9 36 14Q47 13 46 25Q52 33 46 42L42 40Q44 28 37 24Q28 27 21 26Q18 32 20 41Z" fill="#6b5c45"/>',
};
const EXTRA: Record<string, string> = {
  bart: '<path d="M25 43Q31 38 37 43Q34 45 31 43.5Q28 45 25 43Z" fill="#4d4335"/>', brille: '<g fill="none" stroke="#2b251c" stroke-width="1.3"><circle cx="25.5" cy="35" r="4"/><circle cx="36.5" cy="35" r="4"/><path d="M29.5 35H32.5"/></g>', nichts: '',
};
/** Figur: Kopf, Zutat und ob eine Krawatte zum Anzug gehört */
const FIGUR: Record<string, [string, string, boolean]> = { reporterin: ['bob', 'nichts', false], direktor: ['glatze', 'bart', true], baeuerin: ['tuch', 'nichts', false], unternehmer: ['hut', 'brille', true], buergermeisterin: ['dutt', 'brille', false], gewerkschafter: ['muetze', 'bart', false] };
/** Wer noch lernt, hat weder Glatze noch Bart noch Krawatte. */
const JUNG = /lehrling|schul|student/i;
const summe = (t: string): number => [...t].reduce((n, z) => (n * 31 + z.charCodeAt(0)) % 9973, 7);

/** Vergilbtes Passbild. Bekannte Figuren sehen immer gleich aus, alle anderen nach Name und Amt. */
export function passbild(name: string, amt: string, figur: string | null = null): SVGElement {
  const n = summe(name), frau = istFrau(amt.split(/[ ,]/)[0]), [kopf, extra, schlips] = FIGUR[figur ?? ''] ?? (JUNG.test(amt) ? [frau ? 'bob' : 'scheitel', 'nichts', false] as const : null) ?? [(frau ? ['bob', 'dutt', 'wellen'] : ['scheitel', 'hut', 'glatze', 'muetze'])[n % (frau ? 3 : 4)], (frau ? ['nichts', 'brille'] : ['nichts', 'bart', 'brille'])[(n >> 3) % (frau ? 2 : 3)], !frau];
  return bild(`pass-${kopf}-${extra}-${schlips}`, '0 0 62 74', `
<rect width="62" height="74" fill="#f4ecd6"/><rect x="4" y="4" width="54" height="66" fill="#cbb98f"/><path d="M4 4H58V40Q31 26 4 44Z" fill="#dccba3"/>
<g clip-path="inset(4px 4px 4px 4px)"><path d="M4 74Q6 58 22 55L31 60L40 55Q56 58 58 74Z" fill="${schlips ? '#3f372c' : '#75664c'}"/><path d="M25 48H37V57L31 62L25 57Z" fill="#c9a981"/>
${schlips ? '<path d="M23 54L31 63L39 54L36 74H26Z" fill="#efe6cd"/><path d="M29 60H33L34 74H28Z" fill="#6b2a20"/>' : '<path d="M22 55L31 66L40 55L37 53L31 60L25 53Z" fill="#a8956c"/>'}
<ellipse cx="31" cy="35" rx="12.6" ry="15.5" fill="#e2c39b"/><path d="M36 21Q44 27 43 38Q42 48 33 50.4Q40 42 36 21Z" fill="#c9a57a" opacity=".7"/>
<path d="M22.6 31Q25.5 29.4 28 31M34 31Q36.5 29.4 39.4 31" stroke="#4d4335" stroke-width="1.5" fill="none"/><circle cx="25.5" cy="34.6" r="1.3" fill="#2b251c"/><circle cx="36.5" cy="34.6" r="1.3" fill="#2b251c"/>
<path d="M31 35L29.6 40H32.4M27.5 45Q31 47 34.5 45" stroke="#7a5638" stroke-width="1.2" fill="none"/>${KOPF[kopf]}${EXTRA[extra]}</g>`, 'bu-pass');
}

/* ---------- Bilder in der Zeitung ---------- */

const MOTIV: Record<string, string> = {
  haus: '<path d="M14 64V34L34 20L54 34V64ZM60 64V38L78 26L96 38V64Z"/><path class="w" d="M20 40H28V48H20ZM38 40H46V48H38ZM20 53H28V61H20ZM38 53H46V64H38ZM66 43H73V50H66ZM82 43H89V50H82ZM66 54H73V60H66ZM82 54H89V64H82Z"/><path d="M100 64V22H103V64ZM98 22H118V25H98Z"/>',
  truemmer: '<path d="M8 64V30L14 34V26L22 30V44L30 40V64ZM42 64V46L50 36L54 44V64ZM86 64V18L92 24L98 20V34L106 40V64Z"/><path class="w" d="M13 40H18V48H13ZM91 30H96V38H91ZM91 46H96V54H91Z"/><path d="M26 64L36 54L46 58L58 50L70 60L82 54L92 64Z"/>',
  brot: '<path d="M22 46Q20 26 44 24H80Q102 26 100 46Q100 58 90 58H32Q22 58 22 46Z"/><path class="s" d="M40 30L46 44M56 28L62 42M72 28L78 42M86 31L90 44"/><path d="M10 60H112V64H10Z"/>',
  ofen: '<path d="M40 64V26H74V64ZM52 26V6H60V26Z"/><path class="w" d="M46 34H68V48H46Z"/><path d="M50 47Q50 40 55 38Q55 43 59 36Q65 42 64 47Z"/><path d="M82 64Q84 52 94 50Q104 52 106 64ZM16 64Q18 56 25 55Q32 56 34 64Z"/>',
  fabrik: '<path d="M10 64V40L26 30V40L42 30V40L58 30V40H70V64ZM78 64L81 14H89L92 64ZM97 64L99 24H106L109 64Z"/><path class="w" d="M18 48H26V56H18ZM34 48H42V56H34ZM50 48H58V56H50Z"/><path class="r" d="M85 11Q74 6 62 10T36 8M102 21Q94 16 88 18"/>',
  hof: '<path d="M12 64V42L34 26L56 42V64Z"/><path class="w" d="M26 48H42V64H26Z"/><path d="M66 58Q66 44 80 44H98Q104 38 110 42Q112 48 106 50V64H101V56H80V64H75V58ZM4 64H116V67H4Z"/>',
  laden: '<path d="M14 64V26H106V64Z"/><path class="w" d="M22 38H60V58H22ZM70 38H92V64H70Z"/><path d="M10 26H110L106 14H14Z"/><path class="s" d="M26 14L24 26M42 14L41 26M58 14V26M74 14L75 26M90 14L92 26"/><path d="M28 58V48H36V58ZM42 58V44H52V58Z"/>',
  geld: '<ellipse cx="38" cy="56" rx="22" ry="7"/><path class="s" d="M16 52Q38 64 60 52M16 46Q38 58 60 46"/><path d="M16 36H60V56H16Z"/><ellipse cx="38" cy="36" rx="22" ry="7"/><ellipse class="w" cx="38" cy="36" rx="15" ry="4"/><path d="M70 24H110V60H70Z"/><path class="s" d="M76 32H104M76 40H104M76 48H94"/>',
  menge: `${[[14, 30], [32, 24], [52, 28], [72, 23], [92, 29], [108, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y + 12}" r="6"/><path d="M${x - 9} 66V${y + 28}Q${x - 9} ${y + 19} ${x} ${y + 19}T${x + 9} ${y + 28}V66Z"/>`).join('')}<path d="M22 6H64V22H22ZM42 22H45V44H42Z"/><path class="s" d="M28 11H58M28 16H50"/>`,
  urne: '<path d="M30 34H90V64H30Z"/><path d="M26 28H94V34H26Z"/><path class="w" d="M46 30H74V32H46Z"/><path d="M50 8H74V28H50Z"/><path class="s" d="M56 14L60 20L68 10"/>',
  parlament: '<path d="M10 64V56H110V64ZM18 56V34H102V56ZM14 34L60 14L106 34Z"/><path class="w" d="M24 38H29V56H24ZM37 38H42V56H37ZM50 38H55V56H50ZM65 38H70V56H65ZM78 38H83V56H78ZM91 38H96V56H91Z"/><path d="M59 14V2H61V14ZM61 3H72V9H61Z"/>',
  mikro: '<path d="M45 15Q45 4 60 4T75 15V30Q75 42 60 42T45 30ZM57 42H63V58H57ZM42 64Q44 56 60 56T78 64Z"/><path class="w" d="M50 13H70V16H50ZM50 20H70V23H50ZM50 27H70V30H50Z"/><path class="r" d="M36 12Q28 23 36 34M27 6Q15 23 27 40M84 12Q92 23 84 34M93 6Q105 23 93 40"/>',
};
const ZU: Record<string, readonly string[]> = {
  haus: ['wohnungsnot', 'enge', 'wohnen', 'wohnenGut', 'aufbau', 'stufe2', 'stufe3'], truemmer: ['truemmer', 'geraeumt'], brot: ['hunger', 'brotpreis', 'sattGut'], ofen: ['kaelte', 'strom'],
  fabrik: ['arbeitslos', 'leute', 'werke', 'werkstoff', 'rauch', 'wachstum', 'werkeGut', 'wachstumGut'], hof: ['hoefe', 'getreide', 'vieh', 'hofwege', 'hoefeGut', 'streikBauern'], laden: ['gueter', 'gueterGut'],
  geld: ['lohnsteuer', 'gewinnsteuer', 'steuerGut', 'lohnHoch', 'lohnTief', 'gewinnHoch', 'gewinnTief', 'verbrauchHoch', 'verbrauchTief'], menge: ['streik', 'streikDroht', 'streikAbgewendet', 'besuch', 'versprochen', 'gehalten', 'gebrochen', 'entscheidung', 'gegnerRede', 'gegnerLeer'],
  urne: ['wahlkampf', 'umfrageGut', 'umfrageSchlecht', 'wahlGewonnen', 'wahlVerloren', 'gegnerGeruecht', 'gegnerAntritt'], mikro: ['duellGut', 'duellOffen', 'duellSchlecht', 'duellAbsage', 'duellGeprueft'],
};
/** Rasterbild zum Anlass der Ausgabe */
export function druckbild(anlass: string): SVGElement {
  const m = Object.keys(ZU).find(k => ZU[k].includes(anlass)) ?? 'parlament';
  return bild(`druck-${m}`, '0 0 120 70', `<defs><pattern id="raster" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.5" cy="1.5" r=".62"/></pattern></defs><g class="grund"><rect x="-600" y="-40" width="1320" height="104" fill="url(#raster)"/><path d="M-600 64H720" stroke="currentColor" stroke-width="1.4"/></g><g class="motiv">${MOTIV[m]}</g>`, 'bu-druckbild');
}
