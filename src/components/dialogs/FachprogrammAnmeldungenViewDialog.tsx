import type { FachprogrammAnmeldungen, Hauptteilnehmer, Begleitpersonen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface FachprogrammAnmeldungenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: FachprogrammAnmeldungen | null;
  onEdit: (record: FachprogrammAnmeldungen) => void;
  hauptteilnehmerList: Hauptteilnehmer[];
  begleitpersonenList: Begleitpersonen[];
}

export function FachprogrammAnmeldungenViewDialog({ open, onClose, record, onEdit, hauptteilnehmerList, begleitpersonenList }: FachprogrammAnmeldungenViewDialogProps) {
  function getHauptteilnehmerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return hauptteilnehmerList.find(r => r.record_id === id)?.fields.nachname ?? '—';
  }

  function getBegleitpersonenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return begleitpersonenList.find(r => r.record_id === id)?.fields.begleitperson_nachname ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Fachprogramm Anmeldungen anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Hauptteilnehmer</Label>
            <p className="text-sm">{getHauptteilnehmerDisplayName(record.fields.teilnehmer_hauptteilnehmer)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Begleitperson</Label>
            <p className="text-sm">{getBegleitpersonenDisplayName(record.fields.teilnehmer_begleitperson)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Teilnahme Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.fachprogramm_freitag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.fachprogramm_freitag ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Teilnahme Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.fachprogramm_samstag ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.fachprogramm_samstag ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Mitgliedsstatus</Label>
            <Badge variant="secondary">{record.fields.mitglied_fachverband?.label ?? '—'}</Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}