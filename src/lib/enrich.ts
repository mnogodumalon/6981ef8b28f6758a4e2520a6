import type { EnrichedAbendprogrammAnmeldungen, EnrichedBegleitpersonen, EnrichedBegleitprogrammAnmeldungen, EnrichedFachprogrammAnmeldungen } from '@/types/enriched';
import type { AbendprogrammAnmeldungen, Begleitpersonen, BegleitprogrammAnmeldungen, FachprogrammAnmeldungen, Hauptteilnehmer } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface AbendprogrammAnmeldungenMaps {
  hauptteilnehmerMap: Map<string, Hauptteilnehmer>;
  begleitpersonenMap: Map<string, Begleitpersonen>;
}

export function enrichAbendprogrammAnmeldungen(
  abendprogrammAnmeldungen: AbendprogrammAnmeldungen[],
  maps: AbendprogrammAnmeldungenMaps
): EnrichedAbendprogrammAnmeldungen[] {
  return abendprogrammAnmeldungen.map(r => ({
    ...r,
    abend_teilnehmer_hauptteilnehmerName: resolveDisplay(r.fields.abend_teilnehmer_hauptteilnehmer, maps.hauptteilnehmerMap, 'vorname', 'nachname'),
    abend_teilnehmer_begleitpersonName: resolveDisplay(r.fields.abend_teilnehmer_begleitperson, maps.begleitpersonenMap, 'begleitperson_nachname'),
  }));
}

interface FachprogrammAnmeldungenMaps {
  hauptteilnehmerMap: Map<string, Hauptteilnehmer>;
  begleitpersonenMap: Map<string, Begleitpersonen>;
}

export function enrichFachprogrammAnmeldungen(
  fachprogrammAnmeldungen: FachprogrammAnmeldungen[],
  maps: FachprogrammAnmeldungenMaps
): EnrichedFachprogrammAnmeldungen[] {
  return fachprogrammAnmeldungen.map(r => ({
    ...r,
    teilnehmer_hauptteilnehmerName: resolveDisplay(r.fields.teilnehmer_hauptteilnehmer, maps.hauptteilnehmerMap, 'vorname', 'nachname'),
    teilnehmer_begleitpersonName: resolveDisplay(r.fields.teilnehmer_begleitperson, maps.begleitpersonenMap, 'begleitperson_nachname'),
  }));
}

interface BegleitpersonenMaps {
  hauptteilnehmerMap: Map<string, Hauptteilnehmer>;
}

export function enrichBegleitpersonen(
  begleitpersonen: Begleitpersonen[],
  maps: BegleitpersonenMaps
): EnrichedBegleitpersonen[] {
  return begleitpersonen.map(r => ({
    ...r,
    hauptteilnehmerName: resolveDisplay(r.fields.hauptteilnehmer, maps.hauptteilnehmerMap, 'vorname', 'nachname'),
  }));
}

interface BegleitprogrammAnmeldungenMaps {
  begleitpersonenMap: Map<string, Begleitpersonen>;
  hauptteilnehmerMap: Map<string, Hauptteilnehmer>;
}

export function enrichBegleitprogrammAnmeldungen(
  begleitprogrammAnmeldungen: BegleitprogrammAnmeldungen[],
  maps: BegleitprogrammAnmeldungenMaps
): EnrichedBegleitprogrammAnmeldungen[] {
  return begleitprogrammAnmeldungen.map(r => ({
    ...r,
    begleit_teilnehmer_begleitpersonName: resolveDisplay(r.fields.begleit_teilnehmer_begleitperson, maps.begleitpersonenMap, 'begleitperson_nachname'),
    begleit_teilnehmer_hauptteilnehmerName: resolveDisplay(r.fields.begleit_teilnehmer_hauptteilnehmer, maps.hauptteilnehmerMap, 'vorname', 'nachname'),
  }));
}
