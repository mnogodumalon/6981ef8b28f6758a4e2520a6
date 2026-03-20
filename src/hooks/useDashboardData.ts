import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Hauptteilnehmer, AbendprogrammAnmeldungen, Dach2026KonferenzRegistrierung, FachprogrammAnmeldungen, Begleitpersonen, BegleitprogrammAnmeldungen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [hauptteilnehmer, setHauptteilnehmer] = useState<Hauptteilnehmer[]>([]);
  const [abendprogrammAnmeldungen, setAbendprogrammAnmeldungen] = useState<AbendprogrammAnmeldungen[]>([]);
  const [dach2026KonferenzRegistrierung, setDach2026KonferenzRegistrierung] = useState<Dach2026KonferenzRegistrierung[]>([]);
  const [fachprogrammAnmeldungen, setFachprogrammAnmeldungen] = useState<FachprogrammAnmeldungen[]>([]);
  const [begleitpersonen, setBegleitpersonen] = useState<Begleitpersonen[]>([]);
  const [begleitprogrammAnmeldungen, setBegleitprogrammAnmeldungen] = useState<BegleitprogrammAnmeldungen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [hauptteilnehmerData, abendprogrammAnmeldungenData, dach2026KonferenzRegistrierungData, fachprogrammAnmeldungenData, begleitpersonenData, begleitprogrammAnmeldungenData] = await Promise.all([
        LivingAppsService.getHauptteilnehmer(),
        LivingAppsService.getAbendprogrammAnmeldungen(),
        LivingAppsService.getDach2026KonferenzRegistrierung(),
        LivingAppsService.getFachprogrammAnmeldungen(),
        LivingAppsService.getBegleitpersonen(),
        LivingAppsService.getBegleitprogrammAnmeldungen(),
      ]);
      setHauptteilnehmer(hauptteilnehmerData);
      setAbendprogrammAnmeldungen(abendprogrammAnmeldungenData);
      setDach2026KonferenzRegistrierung(dach2026KonferenzRegistrierungData);
      setFachprogrammAnmeldungen(fachprogrammAnmeldungenData);
      setBegleitpersonen(begleitpersonenData);
      setBegleitprogrammAnmeldungen(begleitprogrammAnmeldungenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const hauptteilnehmerMap = useMemo(() => {
    const m = new Map<string, Hauptteilnehmer>();
    hauptteilnehmer.forEach(r => m.set(r.record_id, r));
    return m;
  }, [hauptteilnehmer]);

  const begleitpersonenMap = useMemo(() => {
    const m = new Map<string, Begleitpersonen>();
    begleitpersonen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [begleitpersonen]);

  return { hauptteilnehmer, setHauptteilnehmer, abendprogrammAnmeldungen, setAbendprogrammAnmeldungen, dach2026KonferenzRegistrierung, setDach2026KonferenzRegistrierung, fachprogrammAnmeldungen, setFachprogrammAnmeldungen, begleitpersonen, setBegleitpersonen, begleitprogrammAnmeldungen, setBegleitprogrammAnmeldungen, loading, error, fetchAll, hauptteilnehmerMap, begleitpersonenMap };
}