import type { Laune, MinisterNr } from '../../schnittstelle';
import { arme, koerper, mantel } from '../minister';
import { svg } from './baustein';

/* Der Kabinettstisch, 1400 mal 312. Drei Plätze, also genau über den drei Karten darunter. Ist der Kasten höher, sieht man mehr Wand, ist er breiter, mehr Tisch. */
export const BREITE = 1400, HOEHE = 312, PLATZ = [233, 700, 1167] as const;
/** `setzt`: Diese Person setzt sich gerade, als wievielte. `brief`: Hier hat jemand hingeworfen. */
export interface Platz { name: string; wer: MinisterNr | null; laune: Laune; setzt?: number; brief?: boolean }

const stuhl = (frei: boolean): string => `<path d="M-62 250V96c0-26 26-36 62-36s62 10 62 36v154Z" fill="#5a3218"/><path class="kb-polster" d="M-50 250V100c0-18 20-26 50-26s50 8 50 26v150Z"/><path d="M-50 100c0-18 20-26 50-26s50 8 50 26" fill="none" stroke="#a9503f" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return `<circle cx="${(56 * Math.cos(a)).toFixed(1)}" cy="${(99 - 31 * Math.sin(a)).toFixed(1)}" r="2.6" fill="#d8b24a"/>`; }).join('')}${frei ? '<g fill="#4d1a15"><circle cx="-22" cy="118" r="2.5"/><circle cx="0" cy="112" r="2.5"/><circle cx="22" cy="118" r="2.5"/><circle cx="-11" cy="140" r="2.5"/><circle cx="11" cy="140" r="2.5"/></g>' : ''}`;
const ZETTEL = '<g transform="rotate(-3)"><path d="M-27 158h54v34h-54Z" fill="#f6efda" stroke="#b9ab84"/><text y="181" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="19" fill="#2b2a24">frei</text><circle cy="161" r="2.5" fill="#b8372d"/></g>';
/** Wer sitzt, füllt den Platz. Größe, Neigung und Höhe machen die Haltung. */
const HALTUNG = { gut: [2.5, 0, 0, 20], ruhig: [2.36, 0, 0, 30], schlecht: [2.24, 12, 2.5, 42], offen: [2.24, 12, 2.5, 42] } as const;
const mensch = (wer: MinisterNr, laune: Laune): string => { const [s, dx, r, y] = HALTUNG[laune]; return `<g transform="translate(${dx} ${y}) rotate(${r}) scale(${s}) translate(-36 0)">${koerper(wer, laune)}${arme(wer, laune)}</g>`; };
/** Der Mantel hängt schon über der Lehne, der Hut liegt auf dem Tisch. */
const reisefertig = (wer: MinisterNr): string => { const [f, d] = mantel(wer); return `<path d="M-70 92c6-20 26-31 52-33 10 8 12 20 6 30-12 8-20 24-22 48l-4 113h-40c-2-60-2-112 8-158Z" fill="${d}"/><path d="M-60 100c8-14 20-22 36-25M-54 250c-2-46 0-92 14-128M-34 126l-8 20 9 4" fill="none" stroke="${f}" stroke-width="2.5"/>`; };
const HUT = '<ellipse cx="0" cy="22" rx="37" ry="7" fill="#2a1408" opacity=".35"/><path d="M-36 14c0-6 16-8 36-8s36 2 36 8-16 8-36 8-36-2-36-8Z" fill="#3a3a34"/><path d="M-21 13c-1-14 1-25 7-29 5-3 9 1 14 1s9-4 14-1c6 4 8 15 7 29-11 4-31 4-42 0Z" fill="#4b4b42"/><path d="M-21.5 6c12 4 31 4 43 0l.2 7c-12 4-31 4-43.5 0Z" fill="#8f2b30"/><path d="M-8-15c3 4 13 4 16 0" fill="none" stroke="#33332d" stroke-width="2"/>';
const BRIEF = '<ellipse cx="2" cy="252" rx="42" ry="5" fill="#2a1408" opacity=".4"/><g transform="rotate(-4 0 230)"><path d="M-34 206h68v44h-68Z" fill="#fbf4df" stroke="#b9ab84"/><path d="m-34 206 34 25 34-25" fill="none" stroke="#b9ab84" stroke-width="1.5"/><circle cy="231" r="7" fill="#b8372d"/><path d="M-3 231h6M0 228v6" stroke="#e08a80" stroke-width="1.2"/></g>';
const schild = (name: string): string => `<path class="kb-glanz" d="M-112-5h224l11 41h-246Z" fill="#ffe08a"/><path d="M-104 4h208l8 27h-224Z" fill="#8a6a22"/><path d="M-104 2h208l6 24h-220Z" fill="#d9b457"/><path d="M-104 2h208" stroke="#f4dc93" stroke-width="2"/><text y="20" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-weight="700" font-size="16" fill="#2f2208">${name}</text>`;
const FENSTER = `<g transform="translate(466 26)"><path d="M-84-8H84v172H-84Z" fill="#5a3218"/><path d="M-74 2H74v150H-74Z" fill="#b8cdbf"/><path d="M-74 2H74v60H-74Z" fill="#dcd9b4"/><path d="M-74 152v-42l14-3v-22l16 5v-14l9-4v28l14 3v-34h20v18l12-4v31l16-12v-20l14 4v26l12-7v-19l21-5v71Z" fill="#7f8f84"/><path d="M-74 152v-24l22 5 10-14 20 12 26-6 14-12 22 10 34-8v37Z" fill="#57695f"/><path d="M28 118V30M28 34h42M28 34H8M28 30l30 4M28 30 12 34M62 34v26" stroke="#8a5a1c" stroke-width="3" fill="none"/><path d="M56 60h13v9H56Z" fill="#b8372d"/><path d="M-3 2h6v150h-6ZM-74 70H74v6H-74Z" fill="#5a3218"/><path d="M-92-14h34c4 60-4 120-16 184h-18ZM92-14H58c-4 60 4 120 16 184h18Z" fill="#7a3a30"/><path d="M-80-14c2 60-1 120-6 180M80-14c-2 60 1 120 6 180" stroke="#5f2a22" stroke-width="3" fill="none"/></g>`;
/** Kuh Liesel, Ministerin für Landwirtschaft. Durch die Tür passt sie nicht. */
const KUH = '<g transform="translate(466 26)"><path d="M-40 150c-2-34 10-56 40-56s42 22 40 56Z" fill="#7a4c30"/><path d="M-32 62c-14-10-26-6-32 4 8 10 22 12 34 8ZM32 62c14-10 26-6 32 4-8 10-22 12-34 8Z" fill="#8a5a3a"/><path d="M-20 46c-10-4-14-14-12-24 6 8 14 12 22 16ZM20 46c10-4 14-14 12-24-6 8-14 12-22 16Z" fill="#efe2bf"/><path d="M-30 52c4-14 56-14 60 0 4 22-2 44-10 62-8 10-32 10-40 0-8-18-14-40-10-62Z" fill="#8a5a3a"/><path d="M-9 42h18c3 22 4 44 12 64h-42c8-20 9-42 12-64Z" fill="#f6eedd"/><path d="M-26 106c0-13 52-13 52 0 2 18-12 25-26 25s-28-7-26-25Z" fill="#e3a99a"/><g fill="#7a3a30"><ellipse cx="-11" cy="112" rx="4" ry="5"/><ellipse cx="11" cy="112" rx="4" ry="5"/></g><g fill="#fffaf0"><circle cx="-19" cy="72" r="6"/><circle cx="19" cy="72" r="6"/></g><g fill="#2b2a24"><circle cx="-17.5" cy="73" r="3.6"/><circle cx="17.5" cy="73" r="3.6"/></g><path d="M-12 123c8 5 16 5 24 0" fill="none" stroke="#7a3a30" stroke-width="2"/><path d="m8 125 36-12M10 127l32-3M8 126l26 9" stroke="#d8b24a" stroke-width="2.5"/><path d="M-84 146H84v14H-84Z" fill="#5a3218"/></g>';
const LANDKARTE = `<g transform="translate(933 22) rotate(.6)"><path d="M-66-4H66v170H-66Z" fill="#8a5a2c"/><path d="M-58 4H58v154H-58Z" fill="#cfdcd2"/><path d="M-8 12l16 3 3 14 22 2 10 14-9 16 6 13-20 9-6 17 13 12-2 12 14 20-9 5-33 1-26-3 3-22-11-15-6-22 5-20 10-9-2-14 12-5 2-14Z" fill="#dcc98c" stroke="#8a7a45" stroke-width="1.5"/><path d="M-26 50c14 8 22 20 16 40s-14 30-10 56" fill="none" stroke="#5f8fa3" stroke-width="2"/><g fill="#8f2b20"><circle cx="4" cy="26" r="3"/><circle cx="8" cy="42" r="3"/><circle cx="-22" cy="66" r="3"/><circle cx="-17" cy="78" r="3"/><circle cx="-4" cy="98" r="3"/><circle cx="24" cy="142" r="3"/><circle cx="16" cy="112" r="3"/><circle cx="-6" cy="124" r="3"/><circle cx="12" cy="74" r="3"/></g></g>`;
const RAUM = `<defs><linearGradient id="kb-wand" x2="0" y2="1"><stop stop-color="#1d302d"/><stop offset="1" stop-color="#3a5a53"/></linearGradient><linearGradient id="kb-holz" x2="0" y2="1"><stop stop-color="#a8683a"/><stop offset=".25" stop-color="#8a5029"/><stop offset="1" stop-color="#5a3118"/></linearGradient><radialGradient id="kb-schein"><stop stop-color="#ffe7a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient></defs><path d="M-2000-2600h5400v2850h-5400Z" fill="#1d302d"/><path d="M-2000-60h5400v310h-5400Z" fill="url(#kb-wand)"/><path d="M-2000 176h5400" stroke="#1d302d" stroke-width="5"/><path d="M-2000 180h5400" stroke="#55786f" stroke-width="1.5"/>${Array.from({ length: 60 }, (_, i) => `<path d="M${i * 60 - 1100} 188h46v70h-46Z" fill="#2f4c46"/>`).join('')}${FENSTER}${LANDKARTE}`;
const TISCH = `<path d="M-2000 246h5400v400h-5400Z" fill="url(#kb-holz)"/><path d="M-2000 247h5400" stroke="#d39a62" stroke-width="3"/><path d="M-2000 266h5400M-2000 288h5400M-2000 305h5400" stroke="#4a2712" stroke-width="1" opacity=".35"/>`;
const PAPIERE = `<g transform="translate(466 262)"><path d="M-46 8 24-1l16 26-70 11Z" fill="#f6efda"/><path d="M-34 12 18 5M-30 18 24 10M-26 24 28 16" stroke="#8b7f5f" stroke-width="1.5"/><ellipse cx="70" cy="18" rx="20" ry="7" fill="#e9e2cb"/><path d="M58 4h24c0 10-4 15-12 15S58 14 58 4Z" fill="#fbf7ea"/><ellipse cx="70" cy="4.5" rx="12" ry="3.5" fill="#4a2a18"/><path d="M82 6c7-1 7 8-2 8" fill="none" stroke="#fbf7ea" stroke-width="2.5"/></g>
<g transform="translate(933 262)"><path d="M-60 4h64l6 27h-76Z" fill="#c9a662"/><path d="M-56 1h62l5 26h-72Z" fill="#f3ead2"/><path d="M-46 8h40M-47 14h42M-48 20h30" stroke="#8b7f5f" stroke-width="1.5"/><path d="M40 20c0-9 8-14 20-14s20 5 20 14v4H40Z" fill="#1f2524"/><path d="M36 8c8-8 40-8 48 0l-3 6c-8-6-34-6-42 0Z" fill="#2c3533"/><circle cx="60" cy="16" r="6" fill="#d9d2ba"/></g>`;
/** Die Lampe über dem Tisch. In der Sitzung hängt sie tiefer, sonst sieht man nur ihren Rand. */
const LAMPE = '<path d="M-3-2000h6V-46h-6Z" fill="#141f1d"/><path d="M-10-50h20l6 12h-32Z" fill="#b7913b"/><path d="M-150 10C-140-24-70-40 0-40S140-24 150 10Z" fill="#24544a"/><path d="M-150 10c40 8 260 8 300 0l2 6c-40 9-264 9-304 0Z" fill="#b7913b"/><ellipse cy="15" rx="112" ry="5" fill="#ffe9ad"/>';

const vorlagen = new Map<string, SVGElement>();
/** Außen steht der Platz, innen das Bild, das nur einmal gelesen wird. So darf der Stil das Innere bewegen. */
function teil(merk: string, fest: string, inhalt: string, x = 0, klasse = ''): SVGElement {
  let v = vorlagen.get(fest);
  if (!v) { v = svg('g', { 'data-fest': fest }); v.innerHTML = inhalt; vorlagen.set(fest, v); }
  const innen = v.cloneNode(true) as SVGElement;
  if (klasse) innen.setAttribute('class', klasse);
  return svg('g', { 'data-merk': merk, transform: `translate(${x} 0)` }, innen);
}

/** `licht`: Dieser Platz steht im Licht, die anderen im Halbdunkel. −1: alle gleich */
export function tischbild(plaetze: readonly Platz[], licht: number, sitzung: boolean, beschreibung: string, kuh = false): SVGElement {
  const an = (i: number): string => licht < 0 ? '' : licht === i ? ' an' : ' aus', je = (f: (p: Platz, i: number) => (SVGElement | false)[]): SVGElement[] => plaetze.flatMap(f).filter(e => !!e);
  return svg('svg', { class: `kb-bild${sitzung ? ' sitzung' : ''}`, viewBox: `0 0 ${BREITE} ${HOEHE}`, preserveAspectRatio: 'xMidYMax meet', role: 'img', 'aria-label': beschreibung },
    teil('raum', 'raum', RAUM), ...kuh ? [teil('kuh', 'kuh', KUH)] : [],
    ...je((_, i) => [teil(`schein${i}`, 'schein', '<ellipse cy="130" rx="205" ry="165" fill="url(#kb-schein)"/>', PLATZ[i], `kb-schein${an(i)}`)]),
    ...je((p, i) => [
      teil(`stuhl${i}`, `stuhl-${!p.wer}`, stuhl(!p.wer), PLATZ[i], `kb-stuhl${an(i)}`),
      !p.wer && !p.brief && teil(`zettel${i}`, 'zettel', ZETTEL, PLATZ[i]),
      !!p.wer && teil(`mensch${i}`, `mensch-${p.wer}-${p.laune}`, (p.laune === 'offen' ? reisefertig(p.wer) : '') + mensch(p.wer, p.laune), PLATZ[i], `kb-mensch${p.setzt === undefined ? '' : ` setzt n${p.setzt}`}`),
    ]),
    teil('tisch', 'tisch', TISCH), teil('papiere', 'papiere', PAPIERE),
    ...je((p, i) => [
      !!p.brief && teil(`brief${i}`, 'brief', BRIEF, PLATZ[i]), p.wer !== null && p.laune === 'offen' && teil(`hut${i}`, 'hut', `<g transform="translate(150 246)">${HUT}</g>`, PLATZ[i]),
      teil(`schild${i}`, `schild-${p.name}`, `<g transform="translate(0 262)">${schild(p.name)}</g>`, PLATZ[i], `kb-schild${an(i)}`),
    ]),
    teil('lampe', 'lampe', LAMPE, 700, 'kb-lampe'));
}
