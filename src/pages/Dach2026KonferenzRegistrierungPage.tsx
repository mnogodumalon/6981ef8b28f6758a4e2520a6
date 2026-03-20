import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Dach2026KonferenzRegistrierung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconTrash, IconPlus, IconSearch, IconArrowsUpDown, IconArrowUp, IconArrowDown } from '@tabler/icons-react';
import { Dach2026KonferenzRegistrierungDialog } from '@/components/dialogs/Dach2026KonferenzRegistrierungDialog';
import { Dach2026KonferenzRegistrierungViewDialog } from '@/components/dialogs/Dach2026KonferenzRegistrierungViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

export default function Dach2026KonferenzRegistrierungPage() {
  const [records, setRecords] = useState<Dach2026KonferenzRegistrierung[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Dach2026KonferenzRegistrierung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Dach2026KonferenzRegistrierung | null>(null);
  const [viewingRecord, setViewingRecord] = useState<Dach2026KonferenzRegistrierung | null>(null);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      setRecords(await LivingAppsService.getDach2026KonferenzRegistrierung());
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: Dach2026KonferenzRegistrierung['fields']) {
    await LivingAppsService.createDach2026KonferenzRegistrierungEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: Dach2026KonferenzRegistrierung['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateDach2026KonferenzRegistrierungEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteDach2026KonferenzRegistrierungEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  const filtered = records.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return Object.values(r.fields).some(v => {
      if (v == null) return false;
      if (Array.isArray(v)) return v.some(item => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
      if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
      return String(v).toLowerCase().includes(s);
    });
  });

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <PageShell
      title="DACH 2026 Konferenz Registrierung"
      subtitle={`${records.length} DACH 2026 Konferenz Registrierung im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0 rounded-full shadow-sm">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="DACH 2026 Konferenz Registrierung suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('option_anmeldung_als_aussteller')}>
                <span className="inline-flex items-center gap-1">
                  OPTION als Aussteller:
                  {sortKey === 'option_anmeldung_als_aussteller' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('mitglied_beim')}>
                <span className="inline-flex items-center gap-1">
                  Mitglied beim:
                  {sortKey === 'mitglied_beim' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_nachname')}>
                <span className="inline-flex items-center gap-1">
                  Nachname
                  {sortKey === 'reg_nachname' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_vorname')}>
                <span className="inline-flex items-center gap-1">
                  Vorname
                  {sortKey === 'reg_vorname' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_firma')}>
                <span className="inline-flex items-center gap-1">
                  Firma
                  {sortKey === 'reg_firma' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_mitgliedsnummer')}>
                <span className="inline-flex items-center gap-1">
                  Mitgliedsnummer
                  {sortKey === 'reg_mitgliedsnummer' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_email')}>
                <span className="inline-flex items-center gap-1">
                  E-Mail
                  {sortKey === 'reg_email' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_handynummer')}>
                <span className="inline-flex items-center gap-1">
                  Handynummer
                  {sortKey === 'reg_handynummer' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleit_nachname')}>
                <span className="inline-flex items-center gap-1">
                  Nachname Begleitperson
                  {sortKey === 'begleit_nachname' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleit_vorname')}>
                <span className="inline-flex items-center gap-1">
                  Vorname Begleitperson
                  {sortKey === 'begleit_vorname' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleit_email')}>
                <span className="inline-flex items-center gap-1">
                  E-Mail Begleitperson
                  {sortKey === 'begleit_email' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleit_handynummer')}>
                <span className="inline-flex items-center gap-1">
                  Handynummer Begleitperson
                  {sortKey === 'begleit_handynummer' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_fachprogramm_freitag')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität
                  {sortKey === 'teilnehmer_fachprogramm_freitag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_fachprogramm_samstag')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität
                  {sortKey === 'teilnehmer_fachprogramm_samstag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_fachprogramm_freitag')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität
                  {sortKey === 'begleitperson_fachprogramm_freitag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('reg_mitglied_fachverband')}>
                <span className="inline-flex items-center gap-1">
                  Mitgliedsstatus Teilnehmer
                  {sortKey === 'reg_mitglied_fachverband' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_come_together')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: 14 Uhr Come together mit Besichtigung Zeppelin Hangar
                  {sortKey === 'begleitperson_come_together' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_burg_meersburg')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Teilnahme Begleitprogramm Freitag
                  {sortKey === 'begleitperson_burg_meersburg' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_mittagessen_birnau')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Teilnahme Begleitprogramm Freitag
                  {sortKey === 'teilnehmer_mittagessen_birnau' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_stadtfuehrung_lindau')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Teilnahme Begleitprogramm Samstag
                  {sortKey === 'teilnehmer_stadtfuehrung_lindau' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_stadtfuehrung_lindau')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Teilnahme Begleitprogramm Samstag
                  {sortKey === 'begleitperson_stadtfuehrung_lindau' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_bregenz')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Führung "Bregenzer Stadt- und Weingeschichten"
                  {sortKey === 'begleitperson_bregenz' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_stadtheurigen')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Ausklang im Stadtheurigen Möth
                  {sortKey === 'teilnehmer_stadtheurigen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_stadtheurigen')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Ausklang im Stadtheurigen Möth
                  {sortKey === 'begleitperson_stadtheurigen' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_fruehstueck')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Gemütliches Ausklingen bei einem gemeinsamen Frühstück
                  {sortKey === 'teilnehmer_fruehstueck' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_fruehstueck')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Gemütliches Ausklingen bei einem gemeinsamen Frühstück
                  {sortKey === 'begleitperson_fruehstueck' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_fachprogramm_samstag')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität
                  {sortKey === 'begleitperson_fachprogramm_samstag' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_dorniermuseum')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Freitag, 08.05.2026 - Zeppelinmuseum
                  {sortKey === 'teilnehmer_dorniermuseum' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('begleitperson_dorniermuseum')}>
                <span className="inline-flex items-center gap-1">
                  Begleitperson: Freitag,  08.05.2026 Zeppelinmuseum
                  {sortKey === 'begleitperson_dorniermuseum' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_come_together')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: 14 Uhr Come together mit Besichtigung Zeppelin Hangar
                  {sortKey === 'teilnehmer_come_together' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('teilnehmer_bregenz')}>
                <span className="inline-flex items-center gap-1">
                  Teilnehmer: Führung "Bregenzer Stadt- und Weingeschichten"
                  {sortKey === 'teilnehmer_bregenz' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort('zustimmung_verbindlich')}>
                <span className="inline-flex items-center gap-1">
                  Ich bestätige, dass diese Anmeldung verbindlich ist und stimme der Veröffentlichung von Aufzeichnungen (Video/Foto) zu
                  {sortKey === 'zustimmung_verbindlich' ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                </span>
              </TableHead>
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors cursor-pointer" onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewingRecord(record); }}>
                <TableCell><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{record.fields.option_anmeldung_als_aussteller?.label ?? '—'}</span></TableCell>
                <TableCell>{Array.isArray(record.fields.mitglied_beim) ? record.fields.mitglied_beim.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>
                <TableCell className="font-medium">{record.fields.reg_nachname ?? '—'}</TableCell>
                <TableCell>{record.fields.reg_vorname ?? '—'}</TableCell>
                <TableCell>{record.fields.reg_firma ?? '—'}</TableCell>
                <TableCell>{record.fields.reg_mitgliedsnummer ?? '—'}</TableCell>
                <TableCell>{record.fields.reg_email ?? '—'}</TableCell>
                <TableCell>{record.fields.reg_handynummer ?? '—'}</TableCell>
                <TableCell>{record.fields.begleit_nachname ?? '—'}</TableCell>
                <TableCell>{record.fields.begleit_vorname ?? '—'}</TableCell>
                <TableCell>{record.fields.begleit_email ?? '—'}</TableCell>
                <TableCell>{record.fields.begleit_handynummer ?? '—'}</TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_fachprogramm_freitag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_fachprogramm_freitag ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_fachprogramm_samstag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_fachprogramm_samstag ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_fachprogramm_freitag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_fachprogramm_freitag ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{record.fields.reg_mitglied_fachverband?.label ?? '—'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_come_together ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_come_together ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_burg_meersburg ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_burg_meersburg ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_mittagessen_birnau ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_mittagessen_birnau ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_stadtfuehrung_lindau ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_stadtfuehrung_lindau ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_stadtfuehrung_lindau ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_stadtfuehrung_lindau ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_bregenz ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_bregenz ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_stadtheurigen ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_stadtheurigen ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_stadtheurigen ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_stadtheurigen ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_fruehstueck ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_fruehstueck ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_fruehstueck ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_fruehstueck ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_fachprogramm_samstag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_fachprogramm_samstag ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_dorniermuseum ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_dorniermuseum ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.begleitperson_dorniermuseum ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.begleitperson_dorniermuseum ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_come_together ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_come_together ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.teilnehmer_bregenz ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.teilnehmer_bregenz ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${record.fields.zustimmung_verbindlich ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{record.fields.zustimmung_verbindlich ? 'Ja' : 'Nein'}</span></TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingRecord(record)}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(record)}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={33} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine DACH 2026 Konferenz Registrierung. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dach2026KonferenzRegistrierungDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Dach2026KonferenzRegistrierung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Dach2026KonferenzRegistrierung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="DACH 2026 Konferenz Registrierung löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />

      <Dach2026KonferenzRegistrierungViewDialog
        open={!!viewingRecord}
        onClose={() => setViewingRecord(null)}
        record={viewingRecord}
        onEdit={(r) => { setViewingRecord(null); setEditingRecord(r); }}
      />
    </PageShell>
  );
}