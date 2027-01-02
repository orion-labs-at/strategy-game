/** Kleine Strichzeichen für Leisten und Knöpfe, alle auf einem Feld von 24 × 24 und in der Schriftfarbe */
const PFADE = {
  geld: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  stimmung: '<path d="M4 19c0-3 2-5 4.5-5s4.5 2 4.5 5M13.5 14.6c.7-.4 1.5-.6 2.3-.6 2.4 0 4.2 2 4.2 5"/><circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="9.5" r="2.5"/>',
  versorgung: '<path d="M4 13c0-4 3.5-7 8-7s8 3 8 7c0 1-.6 1.8-1.5 2v3h-13v-3C4.6 14.8 4 14 4 13Z"/><path d="m9 9.5 1.5 2.5M13 9l1.5 2.5"/>',
  arbeit: '<path d="m13 9-8.5 8.5a1.8 1.8 0 0 0 2.5 2.5L15.5 11.5"/><path d="m10.5 6.5 3-3 7 7-3 3-2-2-1.5.5-2-2 .5-1.5Z"/>',
  strom: '<path d="M13.5 3 6 13.5h5L10 21l8-11h-5.5Z"/>',
  buero: '<path d="M4 20h16M6 20v-6h12v6M9 17h2M12 14V9M8 9h8l-2-5h-4Z"/>',
  handel: '<path d="M3 16h18l-2.5 4h-13ZM6 16v-4h12v4M9 12V8h6v4M12 8V4"/>',
  karte: '<path d="m4 6 5-2 6 2 5-2v14l-5 2-6-2-5 2ZM9 4v14M15 6v14"/>',
  ebene: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z"/><path d="M8.5 14c1 1.5 2.1 2.2 3.5 2.2s2.5-.7 3.5-2.2M9 9.5v.5M15 9.5v.5"/>',
  menue: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  welt: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>',
  schaufel: '<path d="m14 10 6-6M18 3l3 3M14.5 9.5l-5-.5C6 12 4 16 3.5 20.5 8 20 12 18 15 14.5Z"/>',
  wahl: '<path d="M4 12h16v8H4ZM8 12V9M16 12V9M9 15.5h6"/><path d="m9 4 6 0v6H9Z"/>',
  abstimmung: '<path d="M7 20V11l3 1V5.5a1.5 1.5 0 0 1 3 0V11l5 1.2c1 .3 1.5 1 1.3 2L18 20Z"/>',
  bau: '<path d="M7 21V4M4 21h7M4 7h16M7 4l9 3M17 7v6M15 13h4v3h-4ZM7 7l0 0"/>',
  bedenkzeit: '<path d="M3.5 6h17v12h-17ZM3.5 7l8.5 6 8.5-6"/>',
  ankuendigung: '<path d="M7 17a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5a4 4 0 0 1 .5 8.5M11 13v4M11 20v.5"/>',
  winter: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  versprechen: '<path d="m3 9 4-3 5 2 5-2 4 3v6l-3 1-5 4-6-4-4-1Z"/><path d="m12 8-3 3.5c1.5 1.5 3 1 4.5-.5l4.5 5"/>',
  ziel: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
  wunsch: '<path d="M6 3.5h9l3.5 3.5v13.5H6Z"/><path d="M12 17.2c-2-1.4-3.2-2.6-3.2-4a1.7 1.7 0 0 1 3.2-.9 1.7 1.7 0 0 1 3.2.9c0 1.4-1.2 2.6-3.2 4Z"/>',
  werk: '<path d="M12 2v5M10.2 7h3.6M8.5 10.5c0-2 1.5-3.5 3.5-3.5s3.5 1.5 3.5 3.5ZM10.8 10.5 10 21M13.2 10.5 14 21M7 21h10"/>',
  armee: '<path d="M3 20v-8l5.5-4 5.5 4v8ZM7 20v-4h3v4M18 20V3.5M18 4.5h4v4h-4"/>',
  steuer: '<path d="M6 18 18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  raten: '<circle cx="9" cy="10" r="5.5"/><path d="M13 16.5a5.5 5.5 0 1 0 2.5-9"/>',
  streik: '<path d="M5 4h14v9H5ZM12 13v8M8 7h8M8 10h5"/>',
  zeitung: '<path d="M4 5h13v14H5.5A1.5 1.5 0 0 1 4 17.5ZM17 9h3v8.5a1.5 1.5 0 0 1-3 0M7 8.5h7M7 12h3M7 15h3M12.5 12H14M12.5 15H14"/>',
  tempo: '<path d="m5 6 7 6-7 6ZM13 6l7 6-7 6Z"/>',
  haus: '<path d="m4 12 8-7 8 7M6.5 10v10h11V10M10.5 20v-5h3v5"/>',
} as const;
export type Zeichen = keyof typeof PFADE;

export function zeichen(name: Zeichen, groesse = 20): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: groesse, height: groesse, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'zeichen', 'aria-hidden': 'true' })) s.setAttribute(k, String(v));
  s.innerHTML = PFADE[name];
  return s;
}

/** Lampe der Ampel: Haken, Ausrufezeichen oder Kreuz. So spricht nie die Farbe allein. */
export function lampe(zustand: 'gut' | 'achtung' | 'schlecht'): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 16 16', width: 15, height: 15, class: `lampe ${zustand}`, 'aria-hidden': 'true' })) s.setAttribute(k, v as string);
  s.innerHTML = { gut: '<circle cx="8" cy="8" r="7"/><path d="m4.8 8.3 2.2 2.3 4.2-4.8"/>', achtung: '<path class="form" d="M8 .8 15.5 14.5H.5Z"/><path d="M8 5.6v4M8 12v.2"/>', schlecht: '<rect class="form" x="1" y="1" width="14" height="14" rx="2.5"/><path d="m5 5 6 6M11 5l-6 6"/>' }[zustand];
  return s;
}
