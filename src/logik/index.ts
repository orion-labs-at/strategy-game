/** Öffentliche Seite der Spiellogik. Darstellung und Oberfläche greifen nur hierüber zu. */
export * from './typen';
export { neuePartie, fuehreAus, schritt, profilProblem, profilVon, VERSION } from './partie';
export { alsText, ausText, type Ladeergebnis } from './spielstand';
export { erstattung, pruefeBau, stadtruinen, type Stadtruinen, neuland, standortProblem, ertragAuf, abrissProblem, fehlt, type Bauvorschau, type Neuland } from './bauen';
export { bezirkslage, hausstufe, lebensstandard, raumVon, type Bezirkslage } from './bezirke';
export { landflaeche } from './gebiet';
export { stadtBei, stadtlagen, STAEDTE, type Stadtlage } from './szenario';
export { arbeitsfaehig, gesetzfaktor, monatsfaktor, schritteProMonat, sekundenProMonat } from './zeit';
export { amWahltag, buendle, duellprobe, duellrunde, duellstand, duellSteht, duelltexte, duellwirkung, faelltAus, geflunkert, gegenlauf, gegnerkosten, hofbezirk, istBelegt, istErledigt, istSorge, istStation, istVomTisch, istVon, landesecho, missstaende, missstand, mitbringsel, ofenvorrat, redengrund, stichwort, vorwurfsgrund, zuHalbieren, type Duellausgang } from './gegner';
export { antragProblem, haltungen, istErfuellt, noetig, politikTempo, streikgefahr, versprechenProblem, versprechenStand, wahlredeOffen, wahlversprechen, wirkung, wortfolgen, wunsch, imWahlkampf, type Haltung, type Wortfolgen } from './politik';
export { ausgabensumme, giltJetzt, gewinnbremse, kauflaune, laufendeAusgaben, saldo, steuereinnahme, steuerfolgen, steuerlaune, steuerProblem, steuersumme, type Steuerfolgen } from './haushalt';
export { dringendstes, kommtAn, landesanteil, landesgruende, type Landesgrund, neuerBezirk, streikt, ursachen, type Problem, type Ursache, type Ursachen } from './stimmung';
export { besuchProblem, besuchswirkung, ganzeProzent, neuanfang, umfrage, umsturzIn, wahlaussicht, wahlstand, zehntelProzent, type Umfrage, type Wahlaussicht, type Wahlstand } from './wahl';
export {
  arbeitskraefte, arbeitstempo, baukosten, besetzungsauskunft, betriebstempo, besetzung, datum, eintraege, gebaeudeVon, ladungText, lage, monat, rundweg, stellen, umfeld, wegauskunft, wohnraum,
  type Besetzungsauskunft, type Lage, type Umfeld, type Wegauskunft,
} from './kennzahlen';
export { spalte, zeile, feldAuf, aufKarte, abstand, umkreis, FELDER } from './felder';
export { anzahl, tempoVon } from './kennzahlen';
export { weltform, seewege, type Weltform, type Seeweg } from './weltform';
export { hauptstadt, istHauptstadt, projektHindernis, projektwerte, regionenVon, regionErtrag, fehltDafuer } from './regionen';
export { kraftwerke, strom, stromzustand, type Stromlage } from './strom';
export { routen, neben, type Route } from './routen';
export { bilanz } from './bilanz';
export { reichtText, vorratslage, vorschau, winterluecke, winterNah, type Vorratslage, type Vorschau, type Zustand } from './versorgung';
export { beziehung, bewerteVertrag, sindNachbarn, vertragProblem, vertraegeVon, vertragsfluss, weltstaaten } from './handel';
export { einkaufspreis, preisziel, verkaufspreis } from './weltmarkt';
export { duerre, konjunktur, weltlageFuer, type Konjunktur } from './weltlage';
export { rat, handelsrat, type Vorschlag } from './rat';
export { landrat } from './landrat';
export { punkte, rangliste, zielaussicht, zielauswahl, zielFortschritt, type Zielaussicht } from './rang';
export { bekannte, erinnerung, gunst, reifung, stadtIn, vorbei, vorfalltext, wahlProblem, wahlwert, zeugensatz } from './ereignisse';
export { biergaerten, nachspielIn, rakete, riesenzwerg, schnapsfolgen, schnapsProblem, schnapstermin, type Rakete, type Riesenzwerg } from './schnapsideen';
export { besetzte, entlassungsfolgen, handVon, istSitzung, kabinettVon, letzterBesuch, ministerVon, nameVon, antworttreue, ruecklage, sitzungOffen, treuewert, vertretungen, type Entlassungsfolgen, type Vertretung } from './treue';
export { amtVon, bewerber, eigenerStil, ernennungsProblem, nochDeine, staedteBeimMinister, stilfrageOffen, vorhaben, type Vorhaben } from './kabinett';
export { aktenrat, freiePlaetze, fuersprache, reihung } from './akten';
export { dauersaldo } from './landrat';
export { angebote, aufgabentext, auftragsproblem, bringt, dringlich, geschafft, rueckstand, schaetze, type Auftragsangebot, type Schaetzung } from './auftraege';
export { hausstil, innenstadtBauten, innenstadtProblem, offeneStaedte, stadtgesicht, type Stadtgesicht } from './innenstadt';
export { aerger, jahreswetter, lagewerte, type Jahreswetter } from './lagewerte';
export { bestand } from './chronik';
export { briefProblem } from './leserbriefe';
export { briefschreiber, buerger, type Buerger } from './buerger';
export { waehleAus, wuerfel } from './zufall';
export { besterPlatz, imBau } from './bauplatz';
export { darfScherzen, hatVerein, inNot } from './scherz';
export { briefVon, buendnisVon, fahrplan, gegnerVon, groesse, hoehepunktVon, imStreit, laufende, vereinsort, zulauf } from './vereine';
export { bekanntmachung, druckt, nachrichtGehtVor, radioart, rauchbezirk, registerzeilen, spruch, streikbezirk, titel } from './verzierung';
