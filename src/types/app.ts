// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Hauptteilnehmer {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    nachname?: string;
    vorname?: string;
    firma?: string;
    mitgliedsnummer?: string;
    email?: string;
    handynummer?: string;
  };
}

export interface AbendprogrammAnmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    abend_teilnehmer_hauptteilnehmer?: string; // applookup -> URL zu 'Hauptteilnehmer' Record
    abend_teilnehmer_begleitperson?: string; // applookup -> URL zu 'Begleitpersonen' Record
    besichtigung_dorniermuseum?: boolean;
    thermografie_kuechenparty?: boolean;
  };
}

export interface Dach2026KonferenzRegistrierung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    option_anmeldung_als_aussteller?: LookupValue;
    mitglied_beim?: LookupValue[];
    reg_nachname?: string;
    reg_vorname?: string;
    reg_firma?: string;
    reg_mitgliedsnummer?: string;
    reg_email?: string;
    reg_handynummer?: string;
    begleit_nachname?: string;
    begleit_vorname?: string;
    begleit_email?: string;
    begleit_handynummer?: string;
    teilnehmer_fachprogramm_freitag?: boolean;
    teilnehmer_fachprogramm_samstag?: boolean;
    begleitperson_fachprogramm_freitag?: boolean;
    reg_mitglied_fachverband?: LookupValue;
    begleitperson_come_together?: boolean;
    begleitperson_burg_meersburg?: boolean;
    teilnehmer_mittagessen_birnau?: boolean;
    teilnehmer_stadtfuehrung_lindau?: boolean;
    begleitperson_stadtfuehrung_lindau?: boolean;
    begleitperson_bregenz?: boolean;
    teilnehmer_stadtheurigen?: boolean;
    begleitperson_stadtheurigen?: boolean;
    teilnehmer_fruehstueck?: boolean;
    begleitperson_fruehstueck?: boolean;
    begleitperson_fachprogramm_samstag?: boolean;
    teilnehmer_dorniermuseum?: boolean;
    begleitperson_dorniermuseum?: boolean;
    teilnehmer_come_together?: boolean;
    teilnehmer_bregenz?: boolean;
    zustimmung_verbindlich?: boolean;
  };
}

export interface FachprogrammAnmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer_hauptteilnehmer?: string; // applookup -> URL zu 'Hauptteilnehmer' Record
    teilnehmer_begleitperson?: string; // applookup -> URL zu 'Begleitpersonen' Record
    fachprogramm_freitag?: boolean;
    fachprogramm_samstag?: boolean;
    mitglied_fachverband?: LookupValue;
  };
}

export interface Begleitpersonen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    hauptteilnehmer?: string; // applookup -> URL zu 'Hauptteilnehmer' Record
    begleitperson_nachname?: string;
    begleitperson_vorname?: string;
    begleitperson_email?: string;
    begleitperson_handynummer?: string;
  };
}

export interface BegleitprogrammAnmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    begleit_teilnehmer_begleitperson?: string; // applookup -> URL zu 'Begleitpersonen' Record
    come_together_zeppelin_hangar?: boolean;
    begleit_teilnehmer_hauptteilnehmer?: string; // applookup -> URL zu 'Hauptteilnehmer' Record
    burg_meersburg?: boolean;
    mittagessen_birnau?: boolean;
    basilika_birnau?: boolean;
    pfahlbauten_uhldingen?: boolean;
    thermografie_kuechenparty_abends?: boolean;
    stadtfuehrung_lindau?: boolean;
    pfaender_mittagessen?: boolean;
    bregenz_stadt_weingeschichten?: boolean;
    ausklang_stadtheurigen?: boolean;
    gemeinsames_fruehstueck?: boolean;
  };
}

export const APP_IDS = {
  HAUPTTEILNEHMER: '6981ef2ae46ef1c838bff832',
  ABENDPROGRAMM_ANMELDUNGEN: '6981ef32f2bcd0a8c0b82562',
  DACH_2026_KONFERENZ_REGISTRIERUNG: '6981ef33d0d95d3f4b60cc9a',
  FACHPROGRAMM_ANMELDUNGEN: '6981ef31e0b49a3e18b5683b',
  BEGLEITPERSONEN: '6981ef3178707103db1be896',
  BEGLEITPROGRAMM_ANMELDUNGEN: '6981ef3358ea3d820d7f9fc0',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  dach_2026_konferenz_registrierung: {
    option_anmeldung_als_aussteller: [{ key: "ich_bin_mitglied_und_moechte_aussteller_sein", label: "Ich bin Mitglied und möchte Aussteller sein" }, { key: "option_3", label: "Ich bin kein Mitglied, möchte aber austellen." }],
    mitglied_beim: [{ key: "vath", label: "VATH" }, { key: "oegfth", label: "ÖGfTh" }, { key: "thech", label: "theCh" }, { key: "kein_mitglied", label: "kein Mitglied" }],
    reg_mitglied_fachverband: [{ key: "mitglied", label: "Mitglied der Fachverbände (350 € brutto)" }, { key: "nichtmitglied", label: "Nichtmitglied (550 € brutto)" }],
  },
  fachprogramm_anmeldungen: {
    mitglied_fachverband: [{ key: "mitglied", label: "Mitglied der Fachverbände (350 € brutto)" }, { key: "nichtmitglied", label: "Nichtmitglied (550 € brutto)" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'hauptteilnehmer': {
    'nachname': 'string/text',
    'vorname': 'string/text',
    'firma': 'string/text',
    'mitgliedsnummer': 'string/text',
    'email': 'string/email',
    'handynummer': 'string/tel',
  },
  'abendprogramm_anmeldungen': {
    'abend_teilnehmer_hauptteilnehmer': 'applookup/select',
    'abend_teilnehmer_begleitperson': 'applookup/select',
    'besichtigung_dorniermuseum': 'bool',
    'thermografie_kuechenparty': 'bool',
  },
  'dach_2026_konferenz_registrierung': {
    'option_anmeldung_als_aussteller': 'lookup/select',
    'mitglied_beim': 'multiplelookup/checkbox',
    'reg_nachname': 'string/text',
    'reg_vorname': 'string/text',
    'reg_firma': 'string/text',
    'reg_mitgliedsnummer': 'string/text',
    'reg_email': 'string/email',
    'reg_handynummer': 'string/tel',
    'begleit_nachname': 'string/text',
    'begleit_vorname': 'string/text',
    'begleit_email': 'string/email',
    'begleit_handynummer': 'string/tel',
    'teilnehmer_fachprogramm_freitag': 'bool',
    'teilnehmer_fachprogramm_samstag': 'bool',
    'begleitperson_fachprogramm_freitag': 'bool',
    'reg_mitglied_fachverband': 'lookup/radio',
    'begleitperson_come_together': 'bool',
    'begleitperson_burg_meersburg': 'bool',
    'teilnehmer_mittagessen_birnau': 'bool',
    'teilnehmer_stadtfuehrung_lindau': 'bool',
    'begleitperson_stadtfuehrung_lindau': 'bool',
    'begleitperson_bregenz': 'bool',
    'teilnehmer_stadtheurigen': 'bool',
    'begleitperson_stadtheurigen': 'bool',
    'teilnehmer_fruehstueck': 'bool',
    'begleitperson_fruehstueck': 'bool',
    'begleitperson_fachprogramm_samstag': 'bool',
    'teilnehmer_dorniermuseum': 'bool',
    'begleitperson_dorniermuseum': 'bool',
    'teilnehmer_come_together': 'bool',
    'teilnehmer_bregenz': 'bool',
    'zustimmung_verbindlich': 'bool',
  },
  'fachprogramm_anmeldungen': {
    'teilnehmer_hauptteilnehmer': 'applookup/select',
    'teilnehmer_begleitperson': 'applookup/select',
    'fachprogramm_freitag': 'bool',
    'fachprogramm_samstag': 'bool',
    'mitglied_fachverband': 'lookup/radio',
  },
  'begleitpersonen': {
    'hauptteilnehmer': 'applookup/select',
    'begleitperson_nachname': 'string/text',
    'begleitperson_vorname': 'string/text',
    'begleitperson_email': 'string/email',
    'begleitperson_handynummer': 'string/tel',
  },
  'begleitprogramm_anmeldungen': {
    'begleit_teilnehmer_begleitperson': 'applookup/select',
    'come_together_zeppelin_hangar': 'bool',
    'begleit_teilnehmer_hauptteilnehmer': 'applookup/select',
    'burg_meersburg': 'bool',
    'mittagessen_birnau': 'bool',
    'basilika_birnau': 'bool',
    'pfahlbauten_uhldingen': 'bool',
    'thermografie_kuechenparty_abends': 'bool',
    'stadtfuehrung_lindau': 'bool',
    'pfaender_mittagessen': 'bool',
    'bregenz_stadt_weingeschichten': 'bool',
    'ausklang_stadtheurigen': 'bool',
    'gemeinsames_fruehstueck': 'bool',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateHauptteilnehmer = StripLookup<Hauptteilnehmer['fields']>;
export type CreateAbendprogrammAnmeldungen = StripLookup<AbendprogrammAnmeldungen['fields']>;
export type CreateDach2026KonferenzRegistrierung = StripLookup<Dach2026KonferenzRegistrierung['fields']>;
export type CreateFachprogrammAnmeldungen = StripLookup<FachprogrammAnmeldungen['fields']>;
export type CreateBegleitpersonen = StripLookup<Begleitpersonen['fields']>;
export type CreateBegleitprogrammAnmeldungen = StripLookup<BegleitprogrammAnmeldungen['fields']>;