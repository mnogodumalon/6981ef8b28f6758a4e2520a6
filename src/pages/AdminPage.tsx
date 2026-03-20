import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Hauptteilnehmer, AbendprogrammAnmeldungen, Dach2026KonferenzRegistrierung, FachprogrammAnmeldungen, Begleitpersonen, BegleitprogrammAnmeldungen } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { HauptteilnehmerDialog } from '@/components/dialogs/HauptteilnehmerDialog';
import { HauptteilnehmerViewDialog } from '@/components/dialogs/HauptteilnehmerViewDialog';
import { AbendprogrammAnmeldungenDialog } from '@/components/dialogs/AbendprogrammAnmeldungenDialog';
import { AbendprogrammAnmeldungenViewDialog } from '@/components/dialogs/AbendprogrammAnmeldungenViewDialog';
import { Dach2026KonferenzRegistrierungDialog } from '@/components/dialogs/Dach2026KonferenzRegistrierungDialog';
import { Dach2026KonferenzRegistrierungViewDialog } from '@/components/dialogs/Dach2026KonferenzRegistrierungViewDialog';
import { FachprogrammAnmeldungenDialog } from '@/components/dialogs/FachprogrammAnmeldungenDialog';
import { FachprogrammAnmeldungenViewDialog } from '@/components/dialogs/FachprogrammAnmeldungenViewDialog';
import { BegleitpersonenDialog } from '@/components/dialogs/BegleitpersonenDialog';
import { BegleitpersonenViewDialog } from '@/components/dialogs/BegleitpersonenViewDialog';
import { BegleitprogrammAnmeldungenDialog } from '@/components/dialogs/BegleitprogrammAnmeldungenDialog';
import { BegleitprogrammAnmeldungenViewDialog } from '@/components/dialogs/BegleitprogrammAnmeldungenViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconPencil, IconTrash, IconPlus, IconFilter, IconX, IconArrowsUpDown, IconArrowUp, IconArrowDown, IconSearch, IconCopy } from '@tabler/icons-react';

// Field metadata per entity for bulk edit and column filters
const HAUPTTEILNEHMER_FIELDS = [
  { key: 'nachname', label: 'Nachname', type: 'string/text' },
  { key: 'vorname', label: 'Vorname', type: 'string/text' },
  { key: 'firma', label: 'Firma', type: 'string/text' },
  { key: 'mitgliedsnummer', label: 'Mitgliedsnummer', type: 'string/text' },
  { key: 'email', label: 'E-Mail', type: 'string/email' },
  { key: 'handynummer', label: 'Handynummer', type: 'string/tel' },
];
const ABENDPROGRAMMANMELDUNGEN_FIELDS = [
  { key: 'abend_teilnehmer_hauptteilnehmer', label: 'Hauptteilnehmer', type: 'applookup/select', targetEntity: 'hauptteilnehmer', targetAppId: 'HAUPTTEILNEHMER', displayField: 'nachname' },
  { key: 'abend_teilnehmer_begleitperson', label: 'Begleitperson', type: 'applookup/select', targetEntity: 'begleitpersonen', targetAppId: 'BEGLEITPERSONEN', displayField: 'begleitperson_nachname' },
  { key: 'besichtigung_dorniermuseum', label: 'Freitag, 08.05.2026 - Besichtigung Dorniermuseum', type: 'bool' },
  { key: 'thermografie_kuechenparty', label: 'Freitag, 08.05.2026 - Thermografie Küchenparty - Zeppelinmuseum', type: 'bool' },
];
const DACH2026KONFERENZREGISTRIERUNG_FIELDS = [
  { key: 'option_anmeldung_als_aussteller', label: 'OPTION als Aussteller:', type: 'lookup/select', options: [{ key: 'ich_bin_mitglied_und_moechte_aussteller_sein', label: 'Ich bin Mitglied und möchte Aussteller sein' }, { key: 'option_3', label: 'Ich bin kein Mitglied, möchte aber austellen.' }] },
  { key: 'mitglied_beim', label: 'Mitglied beim:', type: 'multiplelookup/checkbox', options: [{ key: 'vath', label: 'VATH' }, { key: 'oegfth', label: 'ÖGfTh' }, { key: 'thech', label: 'theCh' }, { key: 'kein_mitglied', label: 'kein Mitglied' }] },
  { key: 'reg_nachname', label: 'Nachname', type: 'string/text' },
  { key: 'reg_vorname', label: 'Vorname', type: 'string/text' },
  { key: 'reg_firma', label: 'Firma', type: 'string/text' },
  { key: 'reg_mitgliedsnummer', label: 'Mitgliedsnummer', type: 'string/text' },
  { key: 'reg_email', label: 'E-Mail', type: 'string/email' },
  { key: 'reg_handynummer', label: 'Handynummer', type: 'string/tel' },
  { key: 'begleit_nachname', label: 'Nachname Begleitperson', type: 'string/text' },
  { key: 'begleit_vorname', label: 'Vorname Begleitperson', type: 'string/text' },
  { key: 'begleit_email', label: 'E-Mail Begleitperson', type: 'string/email' },
  { key: 'begleit_handynummer', label: 'Handynummer Begleitperson', type: 'string/tel' },
  { key: 'teilnehmer_fachprogramm_freitag', label: 'Teilnehmer: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'teilnehmer_fachprogramm_samstag', label: 'Teilnehmer: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'begleitperson_fachprogramm_freitag', label: 'Begleitperson: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'reg_mitglied_fachverband', label: 'Mitgliedsstatus Teilnehmer', type: 'lookup/radio', options: [{ key: 'mitglied', label: 'Mitglied der Fachverbände (350 € brutto)' }, { key: 'nichtmitglied', label: 'Nichtmitglied (550 € brutto)' }] },
  { key: 'begleitperson_come_together', label: 'Begleitperson: 14 Uhr Come together mit Besichtigung Zeppelin Hangar', type: 'bool' },
  { key: 'begleitperson_burg_meersburg', label: 'Begleitperson: Teilnahme Begleitprogramm Freitag', type: 'bool' },
  { key: 'teilnehmer_mittagessen_birnau', label: 'Teilnehmer: Teilnahme Begleitprogramm Freitag', type: 'bool' },
  { key: 'teilnehmer_stadtfuehrung_lindau', label: 'Teilnehmer: Teilnahme Begleitprogramm Samstag', type: 'bool' },
  { key: 'begleitperson_stadtfuehrung_lindau', label: 'Begleitperson: Teilnahme Begleitprogramm Samstag', type: 'bool' },
  { key: 'begleitperson_bregenz', label: 'Begleitperson: Führung "Bregenzer Stadt- und Weingeschichten"', type: 'bool' },
  { key: 'teilnehmer_stadtheurigen', label: 'Teilnehmer: Ausklang im Stadtheurigen Möth', type: 'bool' },
  { key: 'begleitperson_stadtheurigen', label: 'Begleitperson: Ausklang im Stadtheurigen Möth', type: 'bool' },
  { key: 'teilnehmer_fruehstueck', label: 'Teilnehmer: Gemütliches Ausklingen bei einem gemeinsamen Frühstück', type: 'bool' },
  { key: 'begleitperson_fruehstueck', label: 'Begleitperson: Gemütliches Ausklingen bei einem gemeinsamen Frühstück', type: 'bool' },
  { key: 'begleitperson_fachprogramm_samstag', label: 'Begleitperson: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'teilnehmer_dorniermuseum', label: 'Teilnehmer: Freitag, 08.05.2026 - Zeppelinmuseum', type: 'bool' },
  { key: 'begleitperson_dorniermuseum', label: 'Begleitperson: Freitag,  08.05.2026 Zeppelinmuseum', type: 'bool' },
  { key: 'teilnehmer_come_together', label: 'Teilnehmer: 14 Uhr Come together mit Besichtigung Zeppelin Hangar', type: 'bool' },
  { key: 'teilnehmer_bregenz', label: 'Teilnehmer: Führung "Bregenzer Stadt- und Weingeschichten"', type: 'bool' },
  { key: 'zustimmung_verbindlich', label: 'Ich bestätige, dass diese Anmeldung verbindlich ist und stimme der Veröffentlichung von Aufzeichnungen (Video/Foto) zu', type: 'bool' },
];
const FACHPROGRAMMANMELDUNGEN_FIELDS = [
  { key: 'teilnehmer_hauptteilnehmer', label: 'Hauptteilnehmer', type: 'applookup/select', targetEntity: 'hauptteilnehmer', targetAppId: 'HAUPTTEILNEHMER', displayField: 'nachname' },
  { key: 'teilnehmer_begleitperson', label: 'Begleitperson', type: 'applookup/select', targetEntity: 'begleitpersonen', targetAppId: 'BEGLEITPERSONEN', displayField: 'begleitperson_nachname' },
  { key: 'fachprogramm_freitag', label: 'Teilnahme Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'fachprogramm_samstag', label: 'Teilnahme Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität', type: 'bool' },
  { key: 'mitglied_fachverband', label: 'Mitgliedsstatus', type: 'lookup/radio', options: [{ key: 'mitglied', label: 'Mitglied der Fachverbände (350 € brutto)' }, { key: 'nichtmitglied', label: 'Nichtmitglied (550 € brutto)' }] },
];
const BEGLEITPERSONEN_FIELDS = [
  { key: 'hauptteilnehmer', label: 'Zugehöriger Hauptteilnehmer', type: 'applookup/select', targetEntity: 'hauptteilnehmer', targetAppId: 'HAUPTTEILNEHMER', displayField: 'nachname' },
  { key: 'begleitperson_nachname', label: 'Nachname', type: 'string/text' },
  { key: 'begleitperson_vorname', label: 'Vorname', type: 'string/text' },
  { key: 'begleitperson_email', label: 'E-Mail', type: 'string/email' },
  { key: 'begleitperson_handynummer', label: 'Handynummer', type: 'string/tel' },
];
const BEGLEITPROGRAMMANMELDUNGEN_FIELDS = [
  { key: 'begleit_teilnehmer_begleitperson', label: 'Begleitperson', type: 'applookup/select', targetEntity: 'begleitpersonen', targetAppId: 'BEGLEITPERSONEN', displayField: 'begleitperson_nachname' },
  { key: 'come_together_zeppelin_hangar', label: '14 Uhr Come together mit anschließender Besichtigung und Führung im Zeppelin Hangar', type: 'bool' },
  { key: 'begleit_teilnehmer_hauptteilnehmer', label: 'Hauptteilnehmer', type: 'applookup/select', targetEntity: 'hauptteilnehmer', targetAppId: 'HAUPTTEILNEHMER', displayField: 'nachname' },
  { key: 'burg_meersburg', label: 'Besichtigung der Burg Meersburg mit Führung', type: 'bool' },
  { key: 'mittagessen_birnau', label: 'Mittagessen in Birnau', type: 'bool' },
  { key: 'basilika_birnau', label: 'Besichtigung der Basilika Birnau mit Führung', type: 'bool' },
  { key: 'pfahlbauten_uhldingen', label: 'Besichtigung der Pfahlbauten in Uhldingen', type: 'bool' },
  { key: 'thermografie_kuechenparty_abends', label: 'Abends: Thermografie Küchenparty im Zeppelinmuseum', type: 'bool' },
  { key: 'stadtfuehrung_lindau', label: 'Stadtführung "Lindau sprichwörtlich erkunden"', type: 'bool' },
  { key: 'pfaender_mittagessen', label: 'Fahrt auf den Pfänder mit Mittagessen', type: 'bool' },
  { key: 'bregenz_stadt_weingeschichten', label: 'Führung "Bregenzer Stadt- und Weingeschichten"', type: 'bool' },
  { key: 'ausklang_stadtheurigen', label: 'Ausklang im Stadtheurigen Möth', type: 'bool' },
  { key: 'gemeinsames_fruehstueck', label: 'Gemütliches Ausklingen bei einem gemeinsamen Frühstück', type: 'bool' },
];

const ENTITY_TABS = [
  { key: 'hauptteilnehmer', label: 'Hauptteilnehmer', pascal: 'Hauptteilnehmer' },
  { key: 'abendprogramm_anmeldungen', label: 'Abendprogramm Anmeldungen', pascal: 'AbendprogrammAnmeldungen' },
  { key: 'dach_2026_konferenz_registrierung', label: 'DACH 2026 Konferenz Registrierung', pascal: 'Dach2026KonferenzRegistrierung' },
  { key: 'fachprogramm_anmeldungen', label: 'Fachprogramm Anmeldungen', pascal: 'FachprogrammAnmeldungen' },
  { key: 'begleitpersonen', label: 'Begleitpersonen', pascal: 'Begleitpersonen' },
  { key: 'begleitprogramm_anmeldungen', label: 'Begleitprogramm Anmeldungen', pascal: 'BegleitprogrammAnmeldungen' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('hauptteilnehmer');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    hauptteilnehmer: new Set(),
    abendprogramm_anmeldungen: new Set(),
    dach_2026_konferenz_registrierung: new Set(),
    fachprogramm_anmeldungen: new Set(),
    begleitpersonen: new Set(),
    begleitprogramm_anmeldungen: new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    hauptteilnehmer: {},
    abendprogramm_anmeldungen: {},
    dach_2026_konferenz_registrierung: {},
    fachprogramm_anmeldungen: {},
    begleitpersonen: {},
    begleitprogramm_anmeldungen: {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'hauptteilnehmer': return (data as any).hauptteilnehmer as Hauptteilnehmer[] ?? [];
      case 'abendprogramm_anmeldungen': return (data as any).abendprogrammAnmeldungen as AbendprogrammAnmeldungen[] ?? [];
      case 'dach_2026_konferenz_registrierung': return (data as any).dach2026KonferenzRegistrierung as Dach2026KonferenzRegistrierung[] ?? [];
      case 'fachprogramm_anmeldungen': return (data as any).fachprogrammAnmeldungen as FachprogrammAnmeldungen[] ?? [];
      case 'begleitpersonen': return (data as any).begleitpersonen as Begleitpersonen[] ?? [];
      case 'begleitprogramm_anmeldungen': return (data as any).begleitprogrammAnmeldungen as BegleitprogrammAnmeldungen[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'abendprogramm_anmeldungen':
        lists.hauptteilnehmerList = (data as any).hauptteilnehmer ?? [];
        lists.begleitpersonenList = (data as any).begleitpersonen ?? [];
        break;
      case 'fachprogramm_anmeldungen':
        lists.hauptteilnehmerList = (data as any).hauptteilnehmer ?? [];
        lists.begleitpersonenList = (data as any).begleitpersonen ?? [];
        break;
      case 'begleitpersonen':
        lists.hauptteilnehmerList = (data as any).hauptteilnehmer ?? [];
        break;
      case 'begleitprogramm_anmeldungen':
        lists.begleitpersonenList = (data as any).begleitpersonen ?? [];
        lists.hauptteilnehmerList = (data as any).hauptteilnehmer ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'abendprogramm_anmeldungen' && fieldKey === 'abend_teilnehmer_hauptteilnehmer') {
      const match = (lists.hauptteilnehmerList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.nachname ?? '—';
    }
    if (entity === 'abendprogramm_anmeldungen' && fieldKey === 'abend_teilnehmer_begleitperson') {
      const match = (lists.begleitpersonenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.begleitperson_nachname ?? '—';
    }
    if (entity === 'fachprogramm_anmeldungen' && fieldKey === 'teilnehmer_hauptteilnehmer') {
      const match = (lists.hauptteilnehmerList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.nachname ?? '—';
    }
    if (entity === 'fachprogramm_anmeldungen' && fieldKey === 'teilnehmer_begleitperson') {
      const match = (lists.begleitpersonenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.begleitperson_nachname ?? '—';
    }
    if (entity === 'begleitpersonen' && fieldKey === 'hauptteilnehmer') {
      const match = (lists.hauptteilnehmerList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.nachname ?? '—';
    }
    if (entity === 'begleitprogramm_anmeldungen' && fieldKey === 'begleit_teilnehmer_begleitperson') {
      const match = (lists.begleitpersonenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.begleitperson_nachname ?? '—';
    }
    if (entity === 'begleitprogramm_anmeldungen' && fieldKey === 'begleit_teilnehmer_hauptteilnehmer') {
      const match = (lists.hauptteilnehmerList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.nachname ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'hauptteilnehmer': return HAUPTTEILNEHMER_FIELDS;
      case 'abendprogramm_anmeldungen': return ABENDPROGRAMMANMELDUNGEN_FIELDS;
      case 'dach_2026_konferenz_registrierung': return DACH2026KONFERENZREGISTRIERUNG_FIELDS;
      case 'fachprogramm_anmeldungen': return FACHPROGRAMMANMELDUNGEN_FIELDS;
      case 'begleitpersonen': return BEGLEITPERSONEN_FIELDS;
      case 'begleitprogramm_anmeldungen': return BEGLEITPROGRAMMANMELDUNGEN_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'hauptteilnehmer': return {
        create: (fields: any) => LivingAppsService.createHauptteilnehmerEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateHauptteilnehmerEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteHauptteilnehmerEntry(id),
      };
      case 'abendprogramm_anmeldungen': return {
        create: (fields: any) => LivingAppsService.createAbendprogrammAnmeldungenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateAbendprogrammAnmeldungenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteAbendprogrammAnmeldungenEntry(id),
      };
      case 'dach_2026_konferenz_registrierung': return {
        create: (fields: any) => LivingAppsService.createDach2026KonferenzRegistrierungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateDach2026KonferenzRegistrierungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteDach2026KonferenzRegistrierungEntry(id),
      };
      case 'fachprogramm_anmeldungen': return {
        create: (fields: any) => LivingAppsService.createFachprogrammAnmeldungenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateFachprogrammAnmeldungenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteFachprogrammAnmeldungenEntry(id),
      };
      case 'begleitpersonen': return {
        create: (fields: any) => LivingAppsService.createBegleitpersonenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateBegleitpersonenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteBegleitpersonenEntry(id),
      };
      case 'begleitprogramm_anmeldungen': return {
        create: (fields: any) => LivingAppsService.createBegleitprogrammAnmeldungenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateBegleitprogrammAnmeldungenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteBegleitprogrammAnmeldungenEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <IconFilter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <IconPencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <IconCopy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <IconTrash className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <IconX className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'hauptteilnehmer' || dialogState?.entity === 'hauptteilnehmer') && (
        <HauptteilnehmerDialog
          open={createEntity === 'hauptteilnehmer' || dialogState?.entity === 'hauptteilnehmer'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'hauptteilnehmer' ? handleUpdate : (fields: any) => handleCreate('hauptteilnehmer', fields)}
          defaultValues={dialogState?.entity === 'hauptteilnehmer' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Hauptteilnehmer']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Hauptteilnehmer']}
        />
      )}
      {(createEntity === 'abendprogramm_anmeldungen' || dialogState?.entity === 'abendprogramm_anmeldungen') && (
        <AbendprogrammAnmeldungenDialog
          open={createEntity === 'abendprogramm_anmeldungen' || dialogState?.entity === 'abendprogramm_anmeldungen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'abendprogramm_anmeldungen' ? handleUpdate : (fields: any) => handleCreate('abendprogramm_anmeldungen', fields)}
          defaultValues={dialogState?.entity === 'abendprogramm_anmeldungen' ? dialogState.record?.fields : undefined}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['AbendprogrammAnmeldungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['AbendprogrammAnmeldungen']}
        />
      )}
      {(createEntity === 'dach_2026_konferenz_registrierung' || dialogState?.entity === 'dach_2026_konferenz_registrierung') && (
        <Dach2026KonferenzRegistrierungDialog
          open={createEntity === 'dach_2026_konferenz_registrierung' || dialogState?.entity === 'dach_2026_konferenz_registrierung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'dach_2026_konferenz_registrierung' ? handleUpdate : (fields: any) => handleCreate('dach_2026_konferenz_registrierung', fields)}
          defaultValues={dialogState?.entity === 'dach_2026_konferenz_registrierung' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Dach2026KonferenzRegistrierung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Dach2026KonferenzRegistrierung']}
        />
      )}
      {(createEntity === 'fachprogramm_anmeldungen' || dialogState?.entity === 'fachprogramm_anmeldungen') && (
        <FachprogrammAnmeldungenDialog
          open={createEntity === 'fachprogramm_anmeldungen' || dialogState?.entity === 'fachprogramm_anmeldungen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'fachprogramm_anmeldungen' ? handleUpdate : (fields: any) => handleCreate('fachprogramm_anmeldungen', fields)}
          defaultValues={dialogState?.entity === 'fachprogramm_anmeldungen' ? dialogState.record?.fields : undefined}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['FachprogrammAnmeldungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['FachprogrammAnmeldungen']}
        />
      )}
      {(createEntity === 'begleitpersonen' || dialogState?.entity === 'begleitpersonen') && (
        <BegleitpersonenDialog
          open={createEntity === 'begleitpersonen' || dialogState?.entity === 'begleitpersonen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'begleitpersonen' ? handleUpdate : (fields: any) => handleCreate('begleitpersonen', fields)}
          defaultValues={dialogState?.entity === 'begleitpersonen' ? dialogState.record?.fields : undefined}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Begleitpersonen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Begleitpersonen']}
        />
      )}
      {(createEntity === 'begleitprogramm_anmeldungen' || dialogState?.entity === 'begleitprogramm_anmeldungen') && (
        <BegleitprogrammAnmeldungenDialog
          open={createEntity === 'begleitprogramm_anmeldungen' || dialogState?.entity === 'begleitprogramm_anmeldungen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'begleitprogramm_anmeldungen' ? handleUpdate : (fields: any) => handleCreate('begleitprogramm_anmeldungen', fields)}
          defaultValues={dialogState?.entity === 'begleitprogramm_anmeldungen' ? dialogState.record?.fields : undefined}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['BegleitprogrammAnmeldungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['BegleitprogrammAnmeldungen']}
        />
      )}
      {viewState?.entity === 'hauptteilnehmer' && (
        <HauptteilnehmerViewDialog
          open={viewState?.entity === 'hauptteilnehmer'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'hauptteilnehmer', record: r }); }}
        />
      )}
      {viewState?.entity === 'abendprogramm_anmeldungen' && (
        <AbendprogrammAnmeldungenViewDialog
          open={viewState?.entity === 'abendprogramm_anmeldungen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'abendprogramm_anmeldungen', record: r }); }}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
        />
      )}
      {viewState?.entity === 'dach_2026_konferenz_registrierung' && (
        <Dach2026KonferenzRegistrierungViewDialog
          open={viewState?.entity === 'dach_2026_konferenz_registrierung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'dach_2026_konferenz_registrierung', record: r }); }}
        />
      )}
      {viewState?.entity === 'fachprogramm_anmeldungen' && (
        <FachprogrammAnmeldungenViewDialog
          open={viewState?.entity === 'fachprogramm_anmeldungen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'fachprogramm_anmeldungen', record: r }); }}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
        />
      )}
      {viewState?.entity === 'begleitpersonen' && (
        <BegleitpersonenViewDialog
          open={viewState?.entity === 'begleitpersonen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'begleitpersonen', record: r }); }}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
        />
      )}
      {viewState?.entity === 'begleitprogramm_anmeldungen' && (
        <BegleitprogrammAnmeldungenViewDialog
          open={viewState?.entity === 'begleitprogramm_anmeldungen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'begleitprogramm_anmeldungen', record: r }); }}
          begleitpersonenList={(data as any).begleitpersonen ?? []}
          hauptteilnehmerList={(data as any).hauptteilnehmer ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}