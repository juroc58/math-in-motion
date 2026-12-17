/**
 * Math in Motion — v1 data model.
 *
 * Deck definitions live as JSON in `content/decks/*.json`. Completion state,
 * last-viewed card, and quiz answers are persisted in `localStorage` (zero
 * database, zero auth).
 */

export type CardType = "intuition" | "formula" | "interactive" | "quiz";

/* ------------------------------------------------------------------ */
/* Shared base                                                        */
/* ------------------------------------------------------------------ */

export interface BaseCard {
  /** Stable id used for localStorage keys and progress tracking. */
  id: string;
  type: CardType;
  /** Short heading shown at the top of the card. */
  title: string;
  /** Optional pre-rendered Manim media asset (video or image) served from /media/. */
  mediaUrl?: string;
  /** Type of media asset. Defaults to "video". */
  mediaType?: "video" | "image";
  /** Alt text for media accessibility. */
  mediaAlt?: string;
}

/* ------------------------------------------------------------------ */
/* Card variants                                                      */
/* ------------------------------------------------------------------ */

export interface IntuitionCard extends BaseCard {
  type: "intuition";
  /** Plain-language visual hook (1–2 sentences). */
  hook: string;
  /** Short takeaway (the "so what"). */
  takeaway: string;
}

export interface FormulaCard extends BaseCard {
  type: "formula";
  /** LaTeX source rendered with KaTeX. */
  equation: string;
  /** Concise variable legend. */
  variables: Array<{
    symbol: string;
    meaning: string;
  }>;
}

export interface InteractiveSlider {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface InteractiveCard extends BaseCard {
  type: "interactive";
  /** Which built-in simulation to render (matches a key in InteractivePlotCard). */
  variant: string;
  /** Touch-friendly range sliders that drive the live readout + visual. */
  sliders: InteractiveSlider[];
  /** One-line plain-language summary of what the sliders do. */
  description: string;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface QuizCard extends BaseCard {
  type: "quiz";
  question: string;
  options: QuizOption[];
  correctId: string;
  /** Shown immediately after the user taps an option. */
  explanation: string;
}

export type Card = IntuitionCard | FormulaCard | InteractiveCard | QuizCard;

/* ------------------------------------------------------------------ */
/* Deck                                                               */
/* ------------------------------------------------------------------ */

export interface Deck {
  id: string;
  slug: string;
  title: string;
  /** Optional real Short video URL for this deck. */
  shortLabel?: string;
  shortUrl?: string;
  /** Subject area (e.g. "Physics", "Calculus"). */
  subject?: string;
  /** Grade / education level (e.g. "High School", "Undergraduate"). */
  gradeLevel?: string;
  /** Filter tags (e.g. ["vectors", "kinematics"]). */
  tags?: string[];
  /** Short plain-language description for discovery listings. */
  description?: string;
  cards: Card[];
}

/* ------------------------------------------------------------------ */
/* localStorage persistence shape                                     */
/* ------------------------------------------------------------------ */

export const LS_PREFIX = "mim_v1";

export interface PersistedState {
  /** deckId -> cardId -> "1" */
  completed: Record<string, Record<string, boolean>>;
  /** deckId -> cardId (last viewed) */
  lastViewed: Record<string, string>;
  /** deckId -> cardId -> optionId (quiz answer) */
  quizAnswers: Record<string, Record<string, string>>;
}

export const emptyState: PersistedState = {
  completed: {},
  lastViewed: {},
  quizAnswers: {},
};

/**
 * Build a namespaced localStorage key so multiple decks / future versions
 * never collide with other apps on the same origin.
 */
export function lsKey(deckId: string, cardId: string, field: string): string {
  return `${LS_PREFIX}:${deckId}:${cardId}:${field}`;
}

export function deckLastViewedKey(deckId: string): string {
  return `${LS_PREFIX}:deck:${deckId}:lastViewed`;
}
