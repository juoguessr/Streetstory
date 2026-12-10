export type SourceId = "gallica" | "chronam" | "europeana";
export type ModeId = "annee" | "une" | "journal" | "cinq" | "caricature" | "evenement";
export type LangId = "fr" | "en" | "de";

/** OCR line with coordinates expressed as fractions (0–1) of the page. */
export interface OcrLine {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Exact word boxes, when supplied by the archive. */
  words?: OcrLine[];
}

export interface FrontPage {
  id: string;
  source: SourceId;
  /** Short, cleaned newspaper title (used for answers). */
  title: string;
  fullTitle: string;
  place?: string;
  country: string;
  provider: string;
  date: string; // ISO date or year
  year: number;
  /** Ordered candidates; the first that loads is used. */
  imageUrls: string[];
  /** Height / width. */
  aspect: number;
  link: string;
  lines: OcrLine[] | null;
  fullText: string | null;
}

export interface Mask {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export type Challenge =
  | { kind: "annee"; answer: number; min: number; max: number }
  | {
      kind: "une";
      answer: string;
      choices: string[];
      before: string;
      after: string;
      line: OcrLine;
    }
  | { kind: "journal"; answer: string; choices: string[] }
  | { kind: "cinq"; answer: number; min: number; max: number; pages: { imageUrl: string; aspect: number; masks: Mask[] }[] }
  | { kind: "caricature"; answer: string; choices: string[]; explanation: string }
  | { kind: "evenement"; answer: string; choices: string[]; eventDate: string; qid: string; evidence: string[] };

export interface RoundData {
  page: FrontPage;
  imageUrl: string;
  challenge: Challenge;
  masks: Mask[];
  ocrText: string | null;
}

export interface RoundResult {
  round: RoundData;
  guess: string | number;
  correct: boolean;
  points: number;
}

export const MODES: Record<
  ModeId,
  { label: string; short: string; kicker: string; pitch: string; sources: SourceId[] }
> = {
  annee: {
    label: "Quelle année ?",
    short: "Année",
    kicker: "Épreuve n° 1",
    pitch:
      "La date a été caviardée. Scrutez la typographie, les réclames et les nouvelles pour dater la Une.",
    sources: ["gallica", "chronam", "europeana"],
  },
  une: {
    label: "La Une à trous",
    short: "Titre",
    kicker: "Épreuve n° 2",
    pitch: "Un mot clé a disparu du gros titre d'un grand journal. Choisissez-le parmi quatre, ou tapez-le avec un indice de proximité.",
    sources: ["chronam", "europeana"],
  },
  journal: {
    label: "Quel journal ?",
    short: "Journal",
    kicker: "Épreuve n° 3",
    pitch: "Le nom est masqué. Reconnaissez le grand quotidien national à sa mise en page et à ses opinions.",
    sources: ["gallica", "chronam", "europeana"],
  },
  cinq: {
    label: "Cinq Unes, une année",
    short: "5 Unes",
    kicker: "Épreuve n° 4",
    pitch: "Cinq Unes de journaux différents, toutes parues la même année. À vous de la retrouver.",
    sources: ["chronam"],
  },
  caricature: {
    label: "La caricature",
    short: "Caricature",
    kicker: "Épreuve n° 5",
    pitch: "Identifiez le personnage ou le sujet représenté dans un dessin de presse historique.",
    sources: [],
  },
  evenement: {
    label: "Quel événement ?",
    short: "Événement",
    kicker: "Épreuve n° 6",
    pitch: "Cette Une a été reliée automatiquement à un événement historique. Lisez-la et retrouvez lequel.",
    sources: ["chronam"],
  },
};

export const SOURCES: Record<SourceId, { label: string; org: string; country: string }> = {
  gallica: { label: "Gallica", org: "Bibliothèque nationale de France", country: "France & monde" },
  chronam: {
    label: "Chronicling America",
    org: "Library of Congress",
    country: "États-Unis",
  },
  europeana: { label: "Europeana", org: "Bibliothèques nationales d'Europe", country: "Europe" },
};

/** Available front pages per source/language (measured from the live APIs). */
export const COUNTS = {
  gallica: 446808,
  chronam: 2056,
  europeana: { total: 3370226, fr: 448127, en: 133877, de: 609891 },
  cartoons: 2500,
} as const;

export const ROUNDS_PER_GAME = 5;
export const MAX_POINTS = 5000;
export const YEAR_MIN = 1700;
export const YEAR_MAX = 1965;
