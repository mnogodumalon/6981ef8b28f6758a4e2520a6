import { useState, useEffect, useRef, useCallback } from 'react';
import type { BegleitprogrammAnmeldungen, Begleitpersonen, Hauptteilnehmer } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, getUserProfile } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconCamera, IconCircleCheck, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromPhoto, extractPhotoMeta, reverseGeocode } from '@/lib/ai';

interface BegleitprogrammAnmeldungenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: BegleitprogrammAnmeldungen['fields']) => Promise<void>;
  defaultValues?: BegleitprogrammAnmeldungen['fields'];
  begleitpersonenList: Begleitpersonen[];
  hauptteilnehmerList: Hauptteilnehmer[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function BegleitprogrammAnmeldungenDialog({ open, onClose, onSubmit, defaultValues, begleitpersonenList, hauptteilnehmerList, enablePhotoScan = false, enablePhotoLocation = true }: BegleitprogrammAnmeldungenDialogProps) {
  const [fields, setFields] = useState<Partial<BegleitprogrammAnmeldungen['fields']>>({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setFields(defaultValues ?? {});
      setPreview(null);
      setScanSuccess(false);
    }
  }, [open, defaultValues]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const clean = cleanFieldsForApi({ ...fields }, 'begleitprogramm_anmeldungen');
      await onSubmit(clean as BegleitprogrammAnmeldungen['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    setScanSuccess(false);
    try {
      const [uri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
      if (file.type.startsWith('image/')) setPreview(uri);
      const gps = enablePhotoLocation ? meta?.gps ?? null : null;
      const parts: string[] = [];
      let geoAddr = '';
      if (gps) {
        geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
        parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
        if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
      }
      if (meta?.dateTime) {
        parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      contextParts.push(`<available-records field="begleit_teilnehmer_begleitperson" entity="Begleitpersonen">\n${JSON.stringify(begleitpersonenList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      contextParts.push(`<available-records field="begleit_teilnehmer_hauptteilnehmer" entity="Hauptteilnehmer">\n${JSON.stringify(hauptteilnehmerList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "begleit_teilnehmer_begleitperson": string | null, // Display name from Begleitpersonen (see <available-records>)\n  "come_together_zeppelin_hangar": boolean | null, // 14 Uhr Come together mit anschließender Besichtigung und Führung im Zeppelin Hangar\n  "begleit_teilnehmer_hauptteilnehmer": string | null, // Display name from Hauptteilnehmer (see <available-records>)\n  "burg_meersburg": boolean | null, // Besichtigung der Burg Meersburg mit Führung\n  "mittagessen_birnau": boolean | null, // Mittagessen in Birnau\n  "basilika_birnau": boolean | null, // Besichtigung der Basilika Birnau mit Führung\n  "pfahlbauten_uhldingen": boolean | null, // Besichtigung der Pfahlbauten in Uhldingen\n  "thermografie_kuechenparty_abends": boolean | null, // Abends: Thermografie Küchenparty im Zeppelinmuseum\n  "stadtfuehrung_lindau": boolean | null, // Stadtführung "Lindau sprichwörtlich erkunden"\n  "pfaender_mittagessen": boolean | null, // Fahrt auf den Pfänder mit Mittagessen\n  "bregenz_stadt_weingeschichten": boolean | null, // Führung "Bregenzer Stadt- und Weingeschichten"\n  "ausklang_stadtheurigen": boolean | null, // Ausklang im Stadtheurigen Möth\n  "gemeinsames_fruehstueck": boolean | null, // Gemütliches Ausklingen bei einem gemeinsamen Frühstück\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema, photoContext, DIALOG_INTENT);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["begleit_teilnehmer_begleitperson", "begleit_teilnehmer_hauptteilnehmer"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const begleit_teilnehmer_begleitpersonName = raw['begleit_teilnehmer_begleitperson'] as string | null;
        if (begleit_teilnehmer_begleitpersonName) {
          const begleit_teilnehmer_begleitpersonMatch = begleitpersonenList.find(r => matchName(begleit_teilnehmer_begleitpersonName!, [String(r.fields.begleitperson_nachname ?? '')]));
          if (begleit_teilnehmer_begleitpersonMatch) merged['begleit_teilnehmer_begleitperson'] = createRecordUrl(APP_IDS.BEGLEITPERSONEN, begleit_teilnehmer_begleitpersonMatch.record_id);
        }
        const begleit_teilnehmer_hauptteilnehmerName = raw['begleit_teilnehmer_hauptteilnehmer'] as string | null;
        if (begleit_teilnehmer_hauptteilnehmerName) {
          const begleit_teilnehmer_hauptteilnehmerMatch = hauptteilnehmerList.find(r => matchName(begleit_teilnehmer_hauptteilnehmerName!, [[r.fields.vorname ?? '', r.fields.nachname ?? ''].filter(Boolean).join(' ')]));
          if (begleit_teilnehmer_hauptteilnehmerMatch) merged['begleit_teilnehmer_hauptteilnehmer'] = createRecordUrl(APP_IDS.HAUPTTEILNEHMER, begleit_teilnehmer_hauptteilnehmerMatch.record_id);
        }
        return merged as Partial<BegleitprogrammAnmeldungen['fields']>;
      });
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error('Scan fehlgeschlagen:', err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handlePhotoScan(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handlePhotoScan(file);
    }
  }, []);

  const DIALOG_INTENT = defaultValues ? 'Begleitprogramm Anmeldungen bearbeiten' : 'Begleitprogramm Anmeldungen hinzufügen';

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{DIALOG_INTENT}</DialogTitle>
        </DialogHeader>

        {enablePhotoScan && (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 font-medium">
                <IconSparkles className="h-4 w-4 text-primary" />
                KI-Assistent
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Versteht deine Fotos / Dokumente und füllt alles für dich aus</p>
            </div>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  KI-Assistent darf zusätzlich Informationen zu meiner Person verwenden
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? 'Lade...' : '(mehr Infos)'}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">Folgende Infos über dich können von der KI genutzt werden:</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">Profil konnte nicht geladen werden</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-green-500/40 bg-green-50/50 dark:bg-green-950/20'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">KI analysiert...</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Felder werden automatisch ausgefüllt</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Felder ausgefüllt!</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Prüfe die Werte und passe sie ggf. an</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">Foto oder Dokument hierher ziehen oder auswählen</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1.5" />Kamera
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1.5" />Foto wählen
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1.5" />Dokument
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="begleit_teilnehmer_begleitperson">Begleitperson</Label>
            <Select
              value={extractRecordId(fields.begleit_teilnehmer_begleitperson) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, begleit_teilnehmer_begleitperson: v === 'none' ? undefined : createRecordUrl(APP_IDS.BEGLEITPERSONEN, v) }))}
            >
              <SelectTrigger id="begleit_teilnehmer_begleitperson"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {begleitpersonenList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.begleitperson_nachname ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="come_together_zeppelin_hangar">14 Uhr Come together mit anschließender Besichtigung und Führung im Zeppelin Hangar</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="come_together_zeppelin_hangar"
                checked={!!fields.come_together_zeppelin_hangar}
                onCheckedChange={(v) => setFields(f => ({ ...f, come_together_zeppelin_hangar: !!v }))}
              />
              <Label htmlFor="come_together_zeppelin_hangar" className="font-normal">14 Uhr Come together mit anschließender Besichtigung und Führung im Zeppelin Hangar</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleit_teilnehmer_hauptteilnehmer">Hauptteilnehmer</Label>
            <Select
              value={extractRecordId(fields.begleit_teilnehmer_hauptteilnehmer) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, begleit_teilnehmer_hauptteilnehmer: v === 'none' ? undefined : createRecordUrl(APP_IDS.HAUPTTEILNEHMER, v) }))}
            >
              <SelectTrigger id="begleit_teilnehmer_hauptteilnehmer"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {hauptteilnehmerList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.nachname ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="burg_meersburg">Besichtigung der Burg Meersburg mit Führung</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="burg_meersburg"
                checked={!!fields.burg_meersburg}
                onCheckedChange={(v) => setFields(f => ({ ...f, burg_meersburg: !!v }))}
              />
              <Label htmlFor="burg_meersburg" className="font-normal">Besichtigung der Burg Meersburg mit Führung</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mittagessen_birnau">Mittagessen in Birnau</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="mittagessen_birnau"
                checked={!!fields.mittagessen_birnau}
                onCheckedChange={(v) => setFields(f => ({ ...f, mittagessen_birnau: !!v }))}
              />
              <Label htmlFor="mittagessen_birnau" className="font-normal">Mittagessen in Birnau</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="basilika_birnau">Besichtigung der Basilika Birnau mit Führung</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="basilika_birnau"
                checked={!!fields.basilika_birnau}
                onCheckedChange={(v) => setFields(f => ({ ...f, basilika_birnau: !!v }))}
              />
              <Label htmlFor="basilika_birnau" className="font-normal">Besichtigung der Basilika Birnau mit Führung</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pfahlbauten_uhldingen">Besichtigung der Pfahlbauten in Uhldingen</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="pfahlbauten_uhldingen"
                checked={!!fields.pfahlbauten_uhldingen}
                onCheckedChange={(v) => setFields(f => ({ ...f, pfahlbauten_uhldingen: !!v }))}
              />
              <Label htmlFor="pfahlbauten_uhldingen" className="font-normal">Besichtigung der Pfahlbauten in Uhldingen</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="thermografie_kuechenparty_abends">Abends: Thermografie Küchenparty im Zeppelinmuseum</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="thermografie_kuechenparty_abends"
                checked={!!fields.thermografie_kuechenparty_abends}
                onCheckedChange={(v) => setFields(f => ({ ...f, thermografie_kuechenparty_abends: !!v }))}
              />
              <Label htmlFor="thermografie_kuechenparty_abends" className="font-normal">Abends: Thermografie Küchenparty im Zeppelinmuseum</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="stadtfuehrung_lindau">Stadtführung "Lindau sprichwörtlich erkunden"</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="stadtfuehrung_lindau"
                checked={!!fields.stadtfuehrung_lindau}
                onCheckedChange={(v) => setFields(f => ({ ...f, stadtfuehrung_lindau: !!v }))}
              />
              <Label htmlFor="stadtfuehrung_lindau" className="font-normal">Stadtführung "Lindau sprichwörtlich erkunden"</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pfaender_mittagessen">Fahrt auf den Pfänder mit Mittagessen</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="pfaender_mittagessen"
                checked={!!fields.pfaender_mittagessen}
                onCheckedChange={(v) => setFields(f => ({ ...f, pfaender_mittagessen: !!v }))}
              />
              <Label htmlFor="pfaender_mittagessen" className="font-normal">Fahrt auf den Pfänder mit Mittagessen</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bregenz_stadt_weingeschichten">Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="bregenz_stadt_weingeschichten"
                checked={!!fields.bregenz_stadt_weingeschichten}
                onCheckedChange={(v) => setFields(f => ({ ...f, bregenz_stadt_weingeschichten: !!v }))}
              />
              <Label htmlFor="bregenz_stadt_weingeschichten" className="font-normal">Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ausklang_stadtheurigen">Ausklang im Stadtheurigen Möth</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="ausklang_stadtheurigen"
                checked={!!fields.ausklang_stadtheurigen}
                onCheckedChange={(v) => setFields(f => ({ ...f, ausklang_stadtheurigen: !!v }))}
              />
              <Label htmlFor="ausklang_stadtheurigen" className="font-normal">Ausklang im Stadtheurigen Möth</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="gemeinsames_fruehstueck">Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="gemeinsames_fruehstueck"
                checked={!!fields.gemeinsames_fruehstueck}
                onCheckedChange={(v) => setFields(f => ({ ...f, gemeinsames_fruehstueck: !!v }))}
              />
              <Label htmlFor="gemeinsames_fruehstueck" className="font-normal">Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Speichern...' : defaultValues ? 'Speichern' : 'Erstellen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}