/** Öffentliche Seite der Spiellogik. Darstellung und Oberfläche greifen nur hierüber zu. */
export * from './typen';
export { neuePartie, fuehreAus, schritt, profilProblem, profilVon, VERSION } from './partie';
export { alsText, ausText, type Ladeergebnis } from './spielstand';
export { pruefeBau, neuland, standortProblem, ertragAuf, abrissProblem, fehlt, type Bauvorschau, type Neuland } from './bauen';
export { landflaeche } from './gebiet';
export { haltungen, istErfuellt, noetig, politikTempo, wirkung, wunsch, type Haltung } from './politik';
export {
  arbeitskraefte, arbeitstempo, betriebstempo, besetzung, datum, eintraege, gebaeudeVon, ladungText, lage, monat, rundweg, stellen, wohnraum, type Lage,
} from './kennzahlen';
export { spalte, zeile, feldAuf, aufKarte, abstand, umkreis, FELDER } from './felder';
export { anzahl, tempoVon } from './kennzahlen';
export { weltform, seewege, type Weltform, type Seeweg } from './weltform';
export { hauptstadt, istHauptstadt, projektHindernis, projektwerte, regionenVon, regionErtrag, fehltDafuer } from './regionen';
export { strom, type Stromlage } from './strom';
export { routen, neben, type Route } from './routen';
export { bilanz } from './bilanz';
export { beziehung, bewerteVertrag, sindNachbarn, vertragProblem, vertraegeVon, vertragsfluss, weltstaaten } from './handel';
export { rat, handelsrat, type Vorschlag } from './rat';
export { punkte, rangliste, zielauswahl, zielFortschritt } from './rang';
export { wahlProblem } from './ereignisse';
export { besterPlatz } from './bauplatz';
