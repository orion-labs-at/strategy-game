/** Mehr brauchen die Tests von Node nicht. @types/node wäre dafür ein eigenes Paket. */
declare module 'node:fs' {
  export function readFileSync(pfad: string | URL, art: 'utf8'): string;
  export function readdirSync(pfad: string | URL, wie?: { recursive?: boolean }): string[];
}
/** Nur für Schalter wie `FELDZUG=voll npm test -- feldzugwerte` */
declare const process: { env: Record<string, string | undefined> };
