import { useState, useEffect, useRef, useCallback } from 'react';
import type { Dach2026KonferenzRegistrierung } from '@/types/app';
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
import { lookupKey, lookupKeys } from '@/lib/formatters';

interface Dach2026KonferenzRegistrierungDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Dach2026KonferenzRegistrierung['fields']) => Promise<void>;
  defaultValues?: Dach2026KonferenzRegistrierung['fields'];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

export function Dach2026KonferenzRegistrierungDialog({ open, onClose, onSubmit, defaultValues, enablePhotoScan = false, enablePhotoLocation = true }: Dach2026KonferenzRegistrierungDialogProps) {
  const [fields, setFields] = useState<Partial<Dach2026KonferenzRegistrierung['fields']>>({});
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
      const clean = cleanFieldsForApi({ ...fields }, 'dach_2026_konferenz_registrierung');
      await onSubmit(clean as Dach2026KonferenzRegistrierung['fields']);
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
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "option_anmeldung_als_aussteller": LookupValue | null, // OPTION als Aussteller: (select one key: "ich_bin_mitglied_und_moechte_aussteller_sein" | "option_3") mapping: ich_bin_mitglied_und_moechte_aussteller_sein=Ich bin Mitglied und möchte Aussteller sein, option_3=Ich bin kein Mitglied, möchte aber austellen.\n  "mitglied_beim": LookupValue[] | null, // Mitglied beim: (select one or more keys: "vath" | "oegfth" | "thech" | "kein_mitglied") mapping: vath=VATH, oegfth=ÖGfTh, thech=theCh, kein_mitglied=kein Mitglied\n  "reg_nachname": string | null, // Nachname\n  "reg_vorname": string | null, // Vorname\n  "reg_firma": string | null, // Firma\n  "reg_mitgliedsnummer": string | null, // Mitgliedsnummer\n  "reg_email": string | null, // E-Mail\n  "reg_handynummer": string | null, // Handynummer\n  "begleit_nachname": string | null, // Nachname Begleitperson\n  "begleit_vorname": string | null, // Vorname Begleitperson\n  "begleit_email": string | null, // E-Mail Begleitperson\n  "begleit_handynummer": string | null, // Handynummer Begleitperson\n  "teilnehmer_fachprogramm_freitag": boolean | null, // Teilnehmer: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität\n  "teilnehmer_fachprogramm_samstag": boolean | null, // Teilnehmer: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität\n  "begleitperson_fachprogramm_freitag": boolean | null, // Begleitperson: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität\n  "reg_mitglied_fachverband": LookupValue | null, // Mitgliedsstatus Teilnehmer (select one key: "mitglied" | "nichtmitglied") mapping: mitglied=Mitglied der Fachverbände (350 € brutto), nichtmitglied=Nichtmitglied (550 € brutto)\n  "begleitperson_come_together": boolean | null, // Begleitperson: 14 Uhr Come together mit Besichtigung Zeppelin Hangar\n  "begleitperson_burg_meersburg": boolean | null, // Begleitperson: Teilnahme Begleitprogramm Freitag\n  "teilnehmer_mittagessen_birnau": boolean | null, // Teilnehmer: Teilnahme Begleitprogramm Freitag\n  "teilnehmer_stadtfuehrung_lindau": boolean | null, // Teilnehmer: Teilnahme Begleitprogramm Samstag\n  "begleitperson_stadtfuehrung_lindau": boolean | null, // Begleitperson: Teilnahme Begleitprogramm Samstag\n  "begleitperson_bregenz": boolean | null, // Begleitperson: Führung "Bregenzer Stadt- und Weingeschichten"\n  "teilnehmer_stadtheurigen": boolean | null, // Teilnehmer: Ausklang im Stadtheurigen Möth\n  "begleitperson_stadtheurigen": boolean | null, // Begleitperson: Ausklang im Stadtheurigen Möth\n  "teilnehmer_fruehstueck": boolean | null, // Teilnehmer: Gemütliches Ausklingen bei einem gemeinsamen Frühstück\n  "begleitperson_fruehstueck": boolean | null, // Begleitperson: Gemütliches Ausklingen bei einem gemeinsamen Frühstück\n  "begleitperson_fachprogramm_samstag": boolean | null, // Begleitperson: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität\n  "teilnehmer_dorniermuseum": boolean | null, // Teilnehmer: Freitag, 08.05.2026 - Zeppelinmuseum\n  "begleitperson_dorniermuseum": boolean | null, // Begleitperson: Freitag,  08.05.2026 Zeppelinmuseum\n  "teilnehmer_come_together": boolean | null, // Teilnehmer: 14 Uhr Come together mit Besichtigung Zeppelin Hangar\n  "teilnehmer_bregenz": boolean | null, // Teilnehmer: Führung "Bregenzer Stadt- und Weingeschichten"\n  "zustimmung_verbindlich": boolean | null, // Ich bestätige, dass diese Anmeldung verbindlich ist und stimme der Veröffentlichung von Aufzeichnungen (Video/Foto) zu\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema, photoContext, DIALOG_INTENT);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        for (const [k, v] of Object.entries(raw)) {
          if (v != null) merged[k] = v;
        }
        return merged as Partial<Dach2026KonferenzRegistrierung['fields']>;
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

  const DIALOG_INTENT = defaultValues ? 'DACH 2026 Konferenz Registrierung bearbeiten' : 'DACH 2026 Konferenz Registrierung hinzufügen';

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
            <Label htmlFor="option_anmeldung_als_aussteller">OPTION als Aussteller:</Label>
            <Select
              value={lookupKey(fields.option_anmeldung_als_aussteller) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, option_anmeldung_als_aussteller: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="option_anmeldung_als_aussteller"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="ich_bin_mitglied_und_moechte_aussteller_sein">Ich bin Mitglied und möchte Aussteller sein</SelectItem>
                <SelectItem value="option_3">Ich bin kein Mitglied, möchte aber austellen.</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mitglied_beim">Mitglied beim:</Label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="mitglied_beim_vath"
                  checked={lookupKeys(fields.mitglied_beim).includes('vath')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.mitglied_beim);
                      const next = checked ? [...current, 'vath'] : current.filter(k => k !== 'vath');
                      return { ...f, mitglied_beim: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="mitglied_beim_vath" className="font-normal">VATH</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="mitglied_beim_oegfth"
                  checked={lookupKeys(fields.mitglied_beim).includes('oegfth')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.mitglied_beim);
                      const next = checked ? [...current, 'oegfth'] : current.filter(k => k !== 'oegfth');
                      return { ...f, mitglied_beim: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="mitglied_beim_oegfth" className="font-normal">ÖGfTh</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="mitglied_beim_thech"
                  checked={lookupKeys(fields.mitglied_beim).includes('thech')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.mitglied_beim);
                      const next = checked ? [...current, 'thech'] : current.filter(k => k !== 'thech');
                      return { ...f, mitglied_beim: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="mitglied_beim_thech" className="font-normal">theCh</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="mitglied_beim_kein_mitglied"
                  checked={lookupKeys(fields.mitglied_beim).includes('kein_mitglied')}
                  onCheckedChange={(checked) => {
                    setFields(f => {
                      const current = lookupKeys(f.mitglied_beim);
                      const next = checked ? [...current, 'kein_mitglied'] : current.filter(k => k !== 'kein_mitglied');
                      return { ...f, mitglied_beim: next.length ? next as any : undefined };
                    });
                  }}
                />
                <Label htmlFor="mitglied_beim_kein_mitglied" className="font-normal">kein Mitglied</Label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_nachname">Nachname</Label>
            <Input
              id="reg_nachname"
              value={fields.reg_nachname ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_nachname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_vorname">Vorname</Label>
            <Input
              id="reg_vorname"
              value={fields.reg_vorname ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_vorname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_firma">Firma</Label>
            <Input
              id="reg_firma"
              value={fields.reg_firma ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_firma: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_mitgliedsnummer">Mitgliedsnummer</Label>
            <Input
              id="reg_mitgliedsnummer"
              value={fields.reg_mitgliedsnummer ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_mitgliedsnummer: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_email">E-Mail</Label>
            <Input
              id="reg_email"
              type="email"
              value={fields.reg_email ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_email: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_handynummer">Handynummer</Label>
            <Input
              id="reg_handynummer"
              value={fields.reg_handynummer ?? ''}
              onChange={e => setFields(f => ({ ...f, reg_handynummer: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleit_nachname">Nachname Begleitperson</Label>
            <Input
              id="begleit_nachname"
              value={fields.begleit_nachname ?? ''}
              onChange={e => setFields(f => ({ ...f, begleit_nachname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleit_vorname">Vorname Begleitperson</Label>
            <Input
              id="begleit_vorname"
              value={fields.begleit_vorname ?? ''}
              onChange={e => setFields(f => ({ ...f, begleit_vorname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleit_email">E-Mail Begleitperson</Label>
            <Input
              id="begleit_email"
              type="email"
              value={fields.begleit_email ?? ''}
              onChange={e => setFields(f => ({ ...f, begleit_email: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleit_handynummer">Handynummer Begleitperson</Label>
            <Input
              id="begleit_handynummer"
              value={fields.begleit_handynummer ?? ''}
              onChange={e => setFields(f => ({ ...f, begleit_handynummer: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_fachprogramm_freitag">Teilnehmer: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_fachprogramm_freitag"
                checked={!!fields.teilnehmer_fachprogramm_freitag}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_fachprogramm_freitag: !!v }))}
              />
              <Label htmlFor="teilnehmer_fachprogramm_freitag" className="font-normal">Teilnehmer: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_fachprogramm_samstag">Teilnehmer: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_fachprogramm_samstag"
                checked={!!fields.teilnehmer_fachprogramm_samstag}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_fachprogramm_samstag: !!v }))}
              />
              <Label htmlFor="teilnehmer_fachprogramm_samstag" className="font-normal">Teilnehmer: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_fachprogramm_freitag">Begleitperson: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_fachprogramm_freitag"
                checked={!!fields.begleitperson_fachprogramm_freitag}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_fachprogramm_freitag: !!v }))}
              />
              <Label htmlFor="begleitperson_fachprogramm_freitag" className="font-normal">Begleitperson: Fachprogramm Freitag, 08.05.2026 - Zeppelinuniversität</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reg_mitglied_fachverband">Mitgliedsstatus Teilnehmer</Label>
            <Select
              value={lookupKey(fields.reg_mitglied_fachverband) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, reg_mitglied_fachverband: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="reg_mitglied_fachverband"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="mitglied">Mitglied der Fachverbände (350 € brutto)</SelectItem>
                <SelectItem value="nichtmitglied">Nichtmitglied (550 € brutto)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_come_together">Begleitperson: 14 Uhr Come together mit Besichtigung Zeppelin Hangar</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_come_together"
                checked={!!fields.begleitperson_come_together}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_come_together: !!v }))}
              />
              <Label htmlFor="begleitperson_come_together" className="font-normal">Begleitperson: 14 Uhr Come together mit Besichtigung Zeppelin Hangar</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_burg_meersburg">Begleitperson: Teilnahme Begleitprogramm Freitag</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_burg_meersburg"
                checked={!!fields.begleitperson_burg_meersburg}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_burg_meersburg: !!v }))}
              />
              <Label htmlFor="begleitperson_burg_meersburg" className="font-normal">Begleitperson: Teilnahme Begleitprogramm Freitag</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_mittagessen_birnau">Teilnehmer: Teilnahme Begleitprogramm Freitag</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_mittagessen_birnau"
                checked={!!fields.teilnehmer_mittagessen_birnau}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_mittagessen_birnau: !!v }))}
              />
              <Label htmlFor="teilnehmer_mittagessen_birnau" className="font-normal">Teilnehmer: Teilnahme Begleitprogramm Freitag</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_stadtfuehrung_lindau">Teilnehmer: Teilnahme Begleitprogramm Samstag</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_stadtfuehrung_lindau"
                checked={!!fields.teilnehmer_stadtfuehrung_lindau}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_stadtfuehrung_lindau: !!v }))}
              />
              <Label htmlFor="teilnehmer_stadtfuehrung_lindau" className="font-normal">Teilnehmer: Teilnahme Begleitprogramm Samstag</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_stadtfuehrung_lindau">Begleitperson: Teilnahme Begleitprogramm Samstag</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_stadtfuehrung_lindau"
                checked={!!fields.begleitperson_stadtfuehrung_lindau}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_stadtfuehrung_lindau: !!v }))}
              />
              <Label htmlFor="begleitperson_stadtfuehrung_lindau" className="font-normal">Begleitperson: Teilnahme Begleitprogramm Samstag</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_bregenz">Begleitperson: Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_bregenz"
                checked={!!fields.begleitperson_bregenz}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_bregenz: !!v }))}
              />
              <Label htmlFor="begleitperson_bregenz" className="font-normal">Begleitperson: Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_stadtheurigen">Teilnehmer: Ausklang im Stadtheurigen Möth</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_stadtheurigen"
                checked={!!fields.teilnehmer_stadtheurigen}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_stadtheurigen: !!v }))}
              />
              <Label htmlFor="teilnehmer_stadtheurigen" className="font-normal">Teilnehmer: Ausklang im Stadtheurigen Möth</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_stadtheurigen">Begleitperson: Ausklang im Stadtheurigen Möth</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_stadtheurigen"
                checked={!!fields.begleitperson_stadtheurigen}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_stadtheurigen: !!v }))}
              />
              <Label htmlFor="begleitperson_stadtheurigen" className="font-normal">Begleitperson: Ausklang im Stadtheurigen Möth</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_fruehstueck">Teilnehmer: Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_fruehstueck"
                checked={!!fields.teilnehmer_fruehstueck}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_fruehstueck: !!v }))}
              />
              <Label htmlFor="teilnehmer_fruehstueck" className="font-normal">Teilnehmer: Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_fruehstueck">Begleitperson: Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_fruehstueck"
                checked={!!fields.begleitperson_fruehstueck}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_fruehstueck: !!v }))}
              />
              <Label htmlFor="begleitperson_fruehstueck" className="font-normal">Begleitperson: Gemütliches Ausklingen bei einem gemeinsamen Frühstück</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_fachprogramm_samstag">Begleitperson: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_fachprogramm_samstag"
                checked={!!fields.begleitperson_fachprogramm_samstag}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_fachprogramm_samstag: !!v }))}
              />
              <Label htmlFor="begleitperson_fachprogramm_samstag" className="font-normal">Begleitperson: Fachprogramm Samstag, 09.05.2026 - Zeppelinuniversität</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_dorniermuseum">Teilnehmer: Freitag, 08.05.2026 - Zeppelinmuseum</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_dorniermuseum"
                checked={!!fields.teilnehmer_dorniermuseum}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_dorniermuseum: !!v }))}
              />
              <Label htmlFor="teilnehmer_dorniermuseum" className="font-normal">Teilnehmer: Freitag, 08.05.2026 - Zeppelinmuseum</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="begleitperson_dorniermuseum">Begleitperson: Freitag,  08.05.2026 Zeppelinmuseum</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="begleitperson_dorniermuseum"
                checked={!!fields.begleitperson_dorniermuseum}
                onCheckedChange={(v) => setFields(f => ({ ...f, begleitperson_dorniermuseum: !!v }))}
              />
              <Label htmlFor="begleitperson_dorniermuseum" className="font-normal">Begleitperson: Freitag,  08.05.2026 Zeppelinmuseum</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_come_together">Teilnehmer: 14 Uhr Come together mit Besichtigung Zeppelin Hangar</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_come_together"
                checked={!!fields.teilnehmer_come_together}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_come_together: !!v }))}
              />
              <Label htmlFor="teilnehmer_come_together" className="font-normal">Teilnehmer: 14 Uhr Come together mit Besichtigung Zeppelin Hangar</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="teilnehmer_bregenz">Teilnehmer: Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="teilnehmer_bregenz"
                checked={!!fields.teilnehmer_bregenz}
                onCheckedChange={(v) => setFields(f => ({ ...f, teilnehmer_bregenz: !!v }))}
              />
              <Label htmlFor="teilnehmer_bregenz" className="font-normal">Teilnehmer: Führung "Bregenzer Stadt- und Weingeschichten"</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="zustimmung_verbindlich">Ich bestätige, dass diese Anmeldung verbindlich ist und stimme der Veröffentlichung von Aufzeichnungen (Video/Foto) zu</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="zustimmung_verbindlich"
                checked={!!fields.zustimmung_verbindlich}
                onCheckedChange={(v) => setFields(f => ({ ...f, zustimmung_verbindlich: !!v }))}
              />
              <Label htmlFor="zustimmung_verbindlich" className="font-normal">Ich bestätige, dass diese Anmeldung verbindlich ist und stimme der Veröffentlichung von Aufzeichnungen (Video/Foto) zu</Label>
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