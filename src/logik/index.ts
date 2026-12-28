/** Öffentliche Seite der Spiellogik. Darstellung und Oberfläche greifen nur hierüber zu. */
export * from './typen';
export { neuePartie, fuehreAus, schritt, VERSION } from './partie';
export { alsText, ausText, type Ladeergebnis } from './spielstand';
export { pruefeBau, neuland, standortProblem, ertragAuf, abrissProblem, fehlt, type Bauvorschau, type Neuland } from './bauen';
export { landflaeche } from './gebiet';
export { haltungen, istErfuellt, noetig, politikTempo, wirkung, wunsch, type Haltung } from './politik';
export {
  arbeitskraefte, arbeitstempo, betriebstempo, besetzung, datum, eintraege, gebaeudeVon, ladungText, lage, monat, rundweg, stellen, wohnraum, type Lage,
} from './kennzahlen';
export { spalte, zeile, feldAuf, aufKarte, abstand, umkreis, FELDER } from './felder';
