import type { AbendprogrammAnmeldungen, Begleitpersonen, BegleitprogrammAnmeldungen, FachprogrammAnmeldungen } from './app';

export type EnrichedAbendprogrammAnmeldungen = AbendprogrammAnmeldungen & {
  abend_teilnehmer_hauptteilnehmerName: string;
  abend_teilnehmer_begleitpersonName: string;
};

export type EnrichedFachprogrammAnmeldungen = FachprogrammAnmeldungen & {
  teilnehmer_hauptteilnehmerName: string;
  teilnehmer_begleitpersonName: string;
};

export type EnrichedBegleitpersonen = Begleitpersonen & {
  hauptteilnehmerName: string;
};

export type EnrichedBegleitprogrammAnmeldungen = BegleitprogrammAnmeldungen & {
  begleit_teilnehmer_begleitpersonName: string;
  begleit_teilnehmer_hauptteilnehmerName: string;
};
