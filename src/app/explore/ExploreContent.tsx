"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DECKS, DECK_SLUGS } from "@/lib/decks";
import {
  getExplorePrefs,
  saveExplorePrefs,
  getForYouPrefs,
  saveForYouPrefs,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import Link from "next/link";

export default function ExploreContent() {
  const decks = DECK_SLUGS.map((s) => DECKS[s]!).filter(Boolean);

  // ---- Mount guard: read persisted prefs only after hydration ----
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(t);
  }, []);

  const savedExplore = mounted ? getExplorePrefs() : { tags: [] };
  const savedForYou = mounted ? getForYouPrefs() : { deckSlugs: [], enabled: false };

  const [subject, setSubject] = useState<string | undefined>(savedExplore.subject);
  const [gradeLevel, setGradeLevel] = useState<string | undefined>(savedExplore.gradeLevel);
  const [tags, setTags] = useState<string[]>(savedExplore.tags);
  const [forYouEnabled, setForYouEnabled] = useState<boolean>(savedForYou.enabled);
  const [forYouDeckSlugs, setForYouDeckSlugs] = useState<string[]>(savedForYou.deckSlugs);

  // Persist explore prefs whenever they change (after mount).
  useEffect(() => {
    if (!mounted) return;
    saveExplorePrefs({ subject, gradeLevel, tags });
  }, [mounted, subject, gradeLevel, tags]);

  // Persist forYou prefs whenever they change (after mount).
  useEffect(() => {
    if (!mounted) return;
    saveForYouPrefs({ deckSlugs: forYouDeckSlugs, enabled: forYouEnabled });
  }, [mounted, forYouEnabled, forYouDeckSlugs]);

  // ---- Unique filter options across all decks ----
  const subjects = useMemo(
    () => [...new Set(decks.map((d) => d.subject).filter(Boolean))] as string[],
    [decks]
  );
  const gradeLevels = useMemo(
    () => [...new Set(decks.map((d) => d.gradeLevel).filter(Boolean))] as string[],
    [decks]
  );
  const allTags = useMemo(
    () => [...new Set(decks.flatMap((d) => d.tags ?? []))],
    [decks]
  );

  // ---- Filtered decks ----
  const filteredDecks = useMemo(
    () =>
      decks.filter((d) => {
        if (subject && d.subject !== subject) return false;
        if (gradeLevel && d.gradeLevel !== gradeLevel) return false;
        if (tags.length && !tags.some((t) => (d.tags ?? []).includes(t))) return false;
        return true;
      }),
    [decks, subject, gradeLevel, tags]
  );

  // ---- "For You" mixed card sequence ----
  const forYouDecks = useMemo(
    () => decks.filter((d) => forYouDeckSlugs.includes(d.slug)),
    [decks, forYouDeckSlugs]
  );

  const forYouCards = useMemo(
    () =>
      forYouDecks.map((d) => {
        const card = d.cards.find((c) => c.type !== "intuition") ?? d.cards[0];
        return { deck: d, card };
      }),
    [forYouDecks]
  );

  const toggleTag = useCallback((t: string) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }, []);

  const toggleForYouDeck = useCallback((slug: string) => {
    setForYouDeckSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }, []);

  // When enabling "For You" for the first time with no decks selected,
  // pre-select all available decks so the feed is immediately ready.
  useEffect(() => {
    if (!mounted) return;
    if (forYouEnabled && forYouDeckSlugs.length === 0) {
      const t = setTimeout(() => setForYouDeckSlugs([...DECK_SLUGS]), 0);
      return () => clearTimeout(t);
    }
  }, [forYouEnabled, mounted, forYouDeckSlugs.length]);

  const clearFilters = useCallback(() => {
    setSubject(undefined);
    setGradeLevel(undefined);
    setTags([]);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-zinc-500 dark:text-zinc-400">
        Preparing explore…
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-zinc-50 dark:bg-black">
      <header className="px-4 sm:px-6 pt-4 pb-2 shrink-0">
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Explore</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Browse decks by subject, grade level, or tag. Start a mixed “For You”
          sequence across your chosen decks.
        </p>
      </header>

      {/* Filter bar */}
      <div className="px-4 sm:px-6 pt-2 pb-3 shrink-0 bg-zinc-50 dark:bg-black/[.4] border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex flex-wrap gap-2">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Subject</label>
          {subjects.map((s) => (
            <button
              key={s}
              onClick={() => setSubject(s === subject ? undefined : s)}
              className={cn(
                "text-xs px-2 py-1 rounded border transition-colors",
                subject === s
                  ? "border-teal-600 bg-teal-50/60 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Grade</label>
          {gradeLevels.map((g) => (
            <button
              key={g}
              onClick={() => setGradeLevel(g === gradeLevel ? undefined : g)}
              className={cn(
                "text-xs px-2 py-1 rounded border transition-colors",
                gradeLevel === g
                  ? "border-teal-600 bg-teal-50/60 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Tags</label>
          {allTags.map((t) => (
            <button
              key={t}
              onClick={() => toggleTag(t)}
              className={cn(
                "text-xs px-2 py-1 rounded border transition-colors",
                tags.includes(t)
                  ? "border-teal-600 bg-teal-50/60 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        { (subject || gradeLevel || tags.length) && (
          <button
            key="clear"
            onClick={clearFilters}
            className="mt-2 text-xs text-teal-600 dark:text-teal-400 underline underline-offset-4"
          >
            Clear filters
          </button>
        )}
      </div>

      <main className="flex-1 px-4 sm:px-6 py-4">
        {/* For You feed */}
        {forYouEnabled && forYouCards.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
              For You
            </h2>
            <div className="space-y-3">
              {forYouCards.map(({ deck, card }) => (
                <div
                  key={card.id}
                  className="flex items-start gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3"
                >
                  <div className="flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-600 dark:text-teal-400 text-xs font-semibold">
                    ❯
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      {deck.title}
                    </div>
                    <div className="text-sm text-zinc-900 dark:text-zinc-100">{card.title}</div>
                    <div className="text-[0.7rem] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {card.type}
                    </div>
                  </div>
                  <Link
                    href={`/deck/${deck.slug}`}
                    className="text-xs text-teal-600 dark:text-teal-400 font-medium mt-0.5"
                  >
                    Open deck →
                  </Link>
                </div>
              ))}
            </div>
            <Link
              href="/for-you"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-teal-600 bg-teal-50/60 text-teal-700 font-medium text-sm hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:bg-teal-900/40 transition-colors"
            >
              → Start For You Swipe Feed
            </Link>
          </section>
        )}

        {/* Filtered deck list */}
        <section>
          <h2 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
            Decks ({filteredDecks.length})
          </h2>
          <div className="space-y-2">
            {filteredDecks.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
                No decks match your filters.
              </p>
            ) : (
              filteredDecks.map((d) => (
                <div
                  key={d.slug}
                  className="flex items-start gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3"
                >
                  <div className="flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-600 dark:text-teal-400 text-xs font-semibold">
                    📚
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/deck/${d.slug}`} className="block">
                      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {d.title}
                      </div>
                    </Link>
                    <div className="text-[0.7rem] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {d.subject} · {d.gradeLevel}
                    </div>
                    <div className="text-[0.7rem] text-zinc-400 dark:text-zinc-500 mt-0.5">
                      {d.description}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(d.tags ?? []).map((t) => (
                        <span
                          key={t}
                          className="text-[0.65rem] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* For You toggle + deck picker (bottom, always visible when not in For You mode or as control)} */}
      <div className="px-4 sm:px-6 pt-3 pb-4 shrink-0 bg-zinc-50 dark:bg-black/[.4] border-t border-zinc-100 dark:border-zinc-800">
        <div className="flex items-start gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={forYouEnabled}
              onChange={() => setForYouEnabled(!forYouEnabled)}
              className="accent-teal-600"
            />
            For You mode — mixed cards across chosen decks
          </label>
        </div>
        {forYouEnabled && (
          <div className="mt-3">
            <Link
              href="/for-you"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-teal-600 bg-teal-50/60 text-teal-700 font-medium text-sm hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:bg-teal-900/40 transition-colors"
            >
              → Start For You Swipe Feed
            </Link>
          </div>
        )}
        {forYouEnabled && forYouDecks.length > 0 && (
          <div className="mt-2">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
              Decks in sequence
            </div>
            <div className="flex flex-wrap gap-1">
              {DECK_SLUGS.map((s) => {
                const d = DECKS[s]!;
                const included = forYouDeckSlugs.includes(s);
                return (
                  <button
                    key={s}
                    onClick={() => toggleForYouDeck(s)}
                    className={cn(
                      "text-xs px-2 py-1 rounded border transition-colors",
                      included
                        ? "border-teal-600 bg-teal-50/60 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    )}
                  >
                    {d.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
