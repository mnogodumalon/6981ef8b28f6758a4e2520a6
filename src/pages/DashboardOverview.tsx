import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAbendprogrammAnmeldungen, enrichFachprogrammAnmeldungen, enrichBegleitpersonen, enrichBegleitprogrammAnmeldungen } from '@/lib/enrich';
import type { Dach2026KonferenzRegistrierung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Dach2026KonferenzRegistrierungDialog } from '@/components/dialogs/Dach2026KonferenzRegistrierungDialog';
import {
  IconAlertCircle,
  IconSearch,
  IconPencil,
  IconTrash,
  IconPlus,
  IconUsers,
  IconBuilding,
  IconUserCheck,
  IconCertificate,
} from '@tabler/icons-react';

export default function DashboardOverview() {
  const {
    abendprogrammAnmeldungen, dach2026KonferenzRegistrierung, fachprogrammAnmeldungen, begleitpersonen, begleitprogrammAnmeldungen,
    hauptteilnehmerMap, begleitpersonenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // Keep enriched calls before early returns (Rules of Hooks)
  const enrichedAbendprogrammAnmeldungen = enrichAbendprogrammAnmeldungen(abendprogrammAnmeldungen, { hauptteilnehmerMap, begleitpersonenMap });
  const enrichedFachprogrammAnmeldungen = enrichFachprogrammAnmeldungen(fachprogrammAnmeldungen, { hauptteilnehmerMap, begleitpersonenMap });
  const enrichedBegleitpersonen = enrichBegleitpersonen(begleitpersonen, { hauptteilnehmerMap });
  const enrichedBegleitprogrammAnmeldungen = enrichBegleitprogrammAnmeldungen(begleitprogrammAnmeldungen, { begleitpersonenMap, hauptteilnehmerMap });

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Dach2026KonferenzRegistrierung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Dach2026KonferenzRegistrierung | null>(null);

  // Suppress unused warnings from enriched data — available for future use
  void enrichedAbendprogrammAnmeldungen;
  void enrichedFachprogrammAnmeldungen;
  void enrichedBegleitpersonen;
  void enrichedBegleitprogrammAnmeldungen;

  const sortedAndFiltered = useMemo(() => {
    const q = search.toLowerCase();
    return dach2026KonferenzRegistrierung
      .filter(r => {
        if (!q) return true;
        const nachname = (r.fields.reg_nachname ?? '').toLowerCase();
        const vorname = (r.fields.reg_vorname ?? '').toLowerCase();
        const firma = (r.fields.reg_firma ?? '').toLowerCase();
        const email = (r.fields.reg_email ?? '').toLowerCase();
        return nachname.includes(q) || vorname.includes(q) || firma.includes(q) || email.includes(q);
      })
      .sort((a, b) => {
        const na = (a.fields.reg_nachname ?? '').toLowerCase();
        const nb = (b.fields.reg_nachname ?? '').toLowerCase();
        if (na < nb) return -1;
        if (na > nb) return 1;
        return 0;
      });
  }, [dach2026KonferenzRegistrierung, search]);

  const totalRegistrierungen = dach2026KonferenzRegistrierung.length;
  const mitglieder = dach2026KonferenzRegistrierung.filter(r => r.fields.reg_mitglied_fachverband?.key === 'mitglied').length;
  const mitBegleitperson = dach2026KonferenzRegistrierung.filter(r => r.fields.begleit_nachname).length;
  const aussteller = dach2026KonferenzRegistrierung.filter(r => r.fields.option_anmeldung_als_aussteller).length;

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleCreate = async (fields: Dach2026KonferenzRegistrierung['fields']) => {
    await LivingAppsService.createDach2026KonferenzRegistrierungEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: Dach2026KonferenzRegistrierung['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateDach2026KonferenzRegistrierungEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteDach2026KonferenzRegistrierungEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Registrierungen"
          value={String(totalRegistrierungen)}
          description="Gesamt"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mitglieder"
          value={String(mitglieder)}
          description="Fachverbände"
          icon={<IconCertificate size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit Begleitperson"
          value={String(mitBegleitperson)}
          description="inkl. Begleitung"
          icon={<IconUserCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Aussteller"
          value={String(aussteller)}
          description="Option gewählt"
          icon={<IconBuilding size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Registrierungsliste */}
      <div className="bg-card border rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 border-b">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">Registrierungen</h2>
            <p className="text-xs text-muted-foreground mt-0.5">DACH 2026 Konferenz · {sortedAndFiltered.length} Einträge</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Suchen…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 h-8 w-48 text-sm"
              />
            </div>
            <Button size="sm" className="h-8 gap-1.5" onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
              <IconPlus size={14} className="shrink-0" />
              <span className="hidden sm:inline">Neu</span>
            </Button>
          </div>
        </div>

        {/* List */}
        {sortedAndFiltered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <IconUsers size={40} stroke={1.5} className="text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {search ? 'Keine Ergebnisse für diese Suche' : 'Noch keine Registrierungen vorhanden'}
            </p>
            {!search && (
              <Button size="sm" variant="outline" onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
                Erste Registrierung anlegen
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap">Nachname</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap">Vorname</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap hidden sm:table-cell">Firma</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap hidden md:table-cell">Mitgliedsnr.</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap hidden lg:table-cell">E-Mail</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap hidden xl:table-cell">Status</th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 whitespace-nowrap hidden xl:table-cell">Begleitperson</th>
                  <th className="px-4 py-2.5 w-20"></th>
                </tr>
              </thead>
              <tbody>
                {sortedAndFiltered.map((reg, idx) => {
                  const hasBegleit = !!reg.fields.begleit_nachname;
                  const isMitglied = reg.fields.reg_mitglied_fachverband?.key === 'mitglied';
                  return (
                    <tr
                      key={reg.record_id}
                      className={`border-b last:border-0 hover:bg-muted/30 transition-colors ${idx % 2 === 0 ? '' : 'bg-muted/10'}`}
                    >
                      <td className="px-4 py-3 font-medium text-foreground truncate max-w-[120px]">
                        {reg.fields.reg_nachname ?? <span className="text-muted-foreground italic">—</span>}
                      </td>
                      <td className="px-4 py-3 text-foreground truncate max-w-[120px]">
                        {reg.fields.reg_vorname ?? <span className="text-muted-foreground italic">—</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px] hidden sm:table-cell">
                        {reg.fields.reg_firma ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                        {reg.fields.reg_mitgliedsnummer ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[180px] hidden lg:table-cell">
                        {reg.fields.reg_email ?? '—'}
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell">
                        {isMitglied ? (
                          <Badge variant="secondary" className="text-xs font-normal">Mitglied</Badge>
                        ) : reg.fields.reg_mitglied_fachverband ? (
                          <Badge variant="outline" className="text-xs font-normal">Nichtmitglied</Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell">
                        {hasBegleit ? (
                          <span className="text-foreground text-sm">
                            {reg.fields.begleit_nachname}
                            {reg.fields.begleit_vorname ? `, ${reg.fields.begleit_vorname}` : ''}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => { setEditRecord(reg); setDialogOpen(true); }}
                            title="Bearbeiten"
                          >
                            <IconPencil size={14} className="shrink-0" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteTarget(reg)}
                            title="Löschen"
                          >
                            <IconTrash size={14} className="shrink-0" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <Dach2026KonferenzRegistrierungDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Dach2026KonferenzRegistrierung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Registrierung löschen"
        description={`Soll die Registrierung von ${deleteTarget?.fields.reg_nachname ?? 'diesem Teilnehmer'} wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
