/**
 * localStorage persistence for Math in Motion.
 *
 * Completeness, last-viewed card, and quiz answers are stored under namespaced
 * keys so they never collide with other apps on the same origin. All reads and
 * writes degrade gracefully if localStorage is unavailable (e.g. private mode).
 */

import type { PersistedState } from "./types";
import { emptyState } from "./types";
import { LS_PREFIX, deckLastViewedKey, lsKey } from "./types";

const STORAGE_AVAILABLE = (() => {
  try {
    const key = "__mim_test__";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
})();

function saveJSON(key: string, value: unknown): void {
  if (!STORAGE_AVAILABLE) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or private mode — silently ignore.
  }
}

/** Load the whole persisted state, or a fresh empty state. */
export function loadState(): PersistedState {
  if (!STORAGE_AVAILABLE) return { ...emptyState };
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}:state`);
    return raw ? (JSON.parse(raw) as PersistedState) : { ...emptyState };
  } catch {
    return { ...emptyState };
  }
}

/** Persist the whole state. */
export function saveState(state: PersistedState): void {
  saveJSON(`${LS_PREFIX}:state`, state);
}

/* ------------------------------------------------------------------ */
/* Convenience accessors                                              */
/* ------------------------------------------------------------------ */

/** Has the user marked this card complete? */
export function isCompleted(deckId: string, cardId: string): boolean {
  const state = loadState();
  return !!state.completed[deckId]?.[cardId];
}

/** Mark a card complete (or incomplete). */
export function setCompleted(deckId: string, cardId: string, done: boolean): void {
  const state = loadState();
  state.completed[deckId] = state.completed[deckId] || {};
  state.completed[deckId][cardId] = done;
  saveState(state);
}

/** Get the last viewed card id for a deck. */
export function getLastViewed(deckId: string): string | undefined {
  const state = loadState();
  return state.lastViewed[deckId] || undefined;
}

/** Record the last viewed card id for a deck. */
export function setLastViewed(deckId: string, cardId: string): void {
  const state = loadState();
  state.lastViewed[deckId] = cardId;
  saveState(state);
}

/** Get the user's quiz answer for a card. */
export function getQuizAnswer(deckId: string, cardId: string): string | undefined {
  const state = loadState();
  return state.quizAnswers[deckId]?.[cardId];
}

/** Record the user's quiz answer for a card. */
export function setQuizAnswer(deckId: string, cardId: string, optionId: string): void {
  const state = loadState();
  state.quizAnswers[deckId] = state.quizAnswers[deckId] || {};
  state.quizAnswers[deckId][cardId] = optionId;
  saveState(state);
}

/** Completion progress for a deck: { done, total, percent }. */
export function deckProgress(deckId: string, totalCards: number) {
  const state = loadState();
  const done = Object.values(state.completed[deckId] || {}).filter(Boolean).length;
  return { done, total: totalCards, percent: totalCards ? Math.round((done / totalCards) * 100) : 0 };
}

/** Reset all persisted progress for a deck (completion, last-viewed, quiz answers). */
export function resetDeckProgress(deckId: string): void {
  const state = loadState();
  delete state.completed[deckId];
  delete state.lastViewed[deckId];
  delete state.quizAnswers[deckId];
  saveState(state);
}

/* ------------------------------------------------------------------ */
/* Explore / "For You" preferences                                    */
/* ------------------------------------------------------------------ */

export interface ExplorePrefs {
  /** Selected subject filter (undefined = all). */
  subject?: string;
  /** Selected grade level filter (undefined = all). */
  gradeLevel?: string;
  /** Selected tag filters. */
  tags: string[];
}

export interface ForYouPrefs {
  /** Deck slugs included in the mixed "For You" sequence. */
  deckSlugs: string[];
  /** Whether "For You" mode is active. */
  enabled: boolean;
}

const EXPLORE_PREFS_KEY = `${LS_PREFIX}:explore:prefs`;
const FOR_YOU_PREFS_KEY = `${LS_PREFIX}:forYou:prefs`;

const defaultExplorePrefs: ExplorePrefs = { tags: [] };
const defaultForYouPrefs: ForYouPrefs = { deckSlugs: [], enabled: false };

/** Read persisted explore filter preferences (client only after mount). */
export function getExplorePrefs(): ExplorePrefs {
  if (!STORAGE_AVAILABLE) return { ...defaultExplorePrefs };
  try {
    const raw = localStorage.getItem(EXPLORE_PREFS_KEY);
    return raw ? { ...defaultExplorePrefs, ...(JSON.parse(raw) as ExplorePrefs) } : { ...defaultExplorePrefs };
  } catch {
    return { ...defaultExplorePrefs };
  }
}

/** Persist explore filter preferences. */
export function saveExplorePrefs(prefs: ExplorePrefs): void {
  saveJSON(EXPLORE_PREFS_KEY, prefs);
}

/** Read persisted "For You" preferences (client only after mount). */
export function getForYouPrefs(): ForYouPrefs {
  if (!STORAGE_AVAILABLE) return { ...defaultForYouPrefs };
  try {
    const raw = localStorage.getItem(FOR_YOU_PREFS_KEY);
    return raw ? { ...defaultForYouPrefs, ...(JSON.parse(raw) as ForYouPrefs) } : { ...defaultForYouPrefs };
  } catch {
    return { ...defaultForYouPrefs };
  }
}

/** Persist "For You" preferences. */
export function saveForYouPrefs(prefs: ForYouPrefs): void {
  saveJSON(FOR_YOU_PREFS_KEY, prefs);
}

export { LS_PREFIX, deckLastViewedKey, lsKey };
