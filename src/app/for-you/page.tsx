"use client";

import { useEffect, useMemo, useState } from "react";
import { DECKS, DECK_SLUGS } from "@/lib/decks";
import { getForYouPrefs } from "@/lib/storage";
import SwipeDeck from "@/components/SwipeDeck";
import type { Deck, Card } from "@/lib/types";

const FOR_YOU_DECK: Deck = {
  id: "for-you",
  slug: "for-you",
  title: "For You",
  shortLabel: "Watch the Short",
  cards: [],
};

/**
 * Deterministically interleave cards from multiple decks so topics alternate.
 * Round-robins across decks: card 0 from deck 0, card 0 from deck 1, etc.
 */
function interleaveCards(decks: { deck: { slug: string; title: string }; cards: Card[] }[]) {
  const maxLen = Math.max(...decks.map((d) => d.cards.length));
  const mixed: Card[] = [];
  for (let i = 0; i < maxLen; i++) {
    for (const d of decks) {
      if (i < d.cards.length) {
        mixed.push(d.cards[i]);
      }
    }
  }
  return mixed;
}

export default function ForYouPage() {
  // ---- Mount guard: read persisted prefs only after hydration ----
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  const savedForYou = useMemo(
    () => (mounted ? getForYouPrefs() : { deckSlugs: [], enabled: false }),
    [mounted]
  );

  const deckEntries = useMemo(() => {
    const sel = savedForYou.deckSlugs.length > 0 ? savedForYou.deckSlugs : [...DECK_SLUGS];
    return DECK_SLUGS
      .filter((s) => sel.includes(s))
      .map((s) => {
        const d = DECKS[s]!;
        return { deck: { slug: d.slug, title: d.title }, cards: d.cards };
      });
  }, [savedForYou.deckSlugs]);

  const mixedCards = useMemo(() => interleaveCards(deckEntries), [deckEntries]);

  const virtualDeck: Deck = {
    ...FOR_YOU_DECK,
    cards: mixedCards,
  };

  if (!mounted) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-zinc-500 dark:text-zinc-400">
        Preparing For You feed…
      </div>
    );
  }

  if (mixedCards.length === 0) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-zinc-900 dark:text-zinc-100">
        <h2 className="text-xl font-bold mb-2">No cards in your For You feed</h2>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">
          Select at least one deck on the{" "}
          <a
            href="/explore"
            className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Explore
          </a>{" "}
          page to build your swipe feed.
        </p>
        <a
          href="/explore"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-indigo-600 bg-indigo-50/60 text-indigo-700 font-medium hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/40 transition-colors"
        >
          Browse decks →
        </a>
      </div>
    );
  }

  return <SwipeDeck slug="for-you" deck={virtualDeck} ephemeral />;
}
