/**
 * Deck registry.
 *
 * Imports live JSON deck definitions from `content/decks/*.json` and exposes a
 * slug-keyed map plus a lookup helper. No database, no build-time generation —
 * these are plain client imports bundled with the app.
 */

import type { Deck } from "./types";

import wavesIntro from "../../content/decks/waves-intro.json";
import vectorsAndMotion from "../../content/decks/vectors-and-motion.json";
import fluidMechanics from "../../content/decks/fluid-mechanics.json";

export const DECKS: Record<string, Deck> = {
  [wavesIntro.slug]: wavesIntro as Deck,
  [vectorsAndMotion.slug]: vectorsAndMotion as Deck,
  [fluidMechanics.slug]: fluidMechanics as Deck,
};

export const DECK_SLUGS = Object.keys(DECKS);

/** Look up a deck by slug. Returns undefined if not found (404 handled by route). */
export function getDeck(slug: string): Deck | undefined {
  return DECKS[slug];
}

/** The default / starter deck (used for the "/" redirect). */
export const STARTER_DECK_SLUG = "waves-intro";
