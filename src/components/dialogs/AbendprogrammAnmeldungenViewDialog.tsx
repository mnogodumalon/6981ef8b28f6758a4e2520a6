import type { AbendprogrammAnmeldungen, Hauptteilnehmer, Begleitpersonen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface AbendprogrammAnmeldungenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: AbendprogrammAnmeldungen | null;
  onEdit: (record: AbendprogrammAnmeldungen) => void;
  hauptteilnehmerList: Hauptteilnehmer[];
  begleitpersonenList: Begleitpersonen[];
}

export function AbendprogrammAnmeldungenViewDialog({ open, onClose, record, onEdit, hauptteilnehmerList, begleitpersonenList }: AbendprogrammAnmeldungenViewDialogProps) {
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
          <DialogTitle>Abendprogramm Anmeldungen anzeigen</DialogTitle>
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
            <p className="text-sm">{getHauptteilnehmerDisplayName(record.fields.abend_teilnehmer_hauptteilnehmer)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Begleitperson</Label>
            <p className="text-sm">{getBegleitpersonenDisplayName(record.fields.abend_teilnehmer_begleitperson)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Freitag, 08.05.2026 - Besichtigung Dorniermuseum</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.besichtigung_dorniermuseum ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.besichtigung_dorniermuseum ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Freitag, 08.05.2026 - Thermografie Küchenparty - Zeppelinmuseum</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.thermografie_kuechenparty ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.thermografie_kuechenparty ? 'Ja' : 'Nein'}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}