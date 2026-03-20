import type { Begleitpersonen, Hauptteilnehmer } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface BegleitpersonenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Begleitpersonen | null;
  onEdit: (record: Begleitpersonen) => void;
  hauptteilnehmerList: Hauptteilnehmer[];
}

export function BegleitpersonenViewDialog({ open, onClose, record, onEdit, hauptteilnehmerList }: BegleitpersonenViewDialogProps) {
  function getHauptteilnehmerDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return hauptteilnehmerList.find(r => r.record_id === id)?.fields.nachname ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Begleitpersonen anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zugehöriger Hauptteilnehmer</Label>
            <p className="text-sm">{getHauptteilnehmerDisplayName(record.fields.hauptteilnehmer)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname</Label>
            <p className="text-sm">{record.fields.begleitperson_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname</Label>
            <p className="text-sm">{record.fields.begleitperson_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">E-Mail</Label>
            <p className="text-sm">{record.fields.begleitperson_email ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Handynummer</Label>
            <p className="text-sm">{record.fields.begleitperson_handynummer ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}