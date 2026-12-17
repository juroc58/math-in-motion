"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import type { Card, Deck } from "@/lib/types";
import {
  deckProgress,
  getQuizAnswer,
  resetDeckProgress,
  setLastViewed,
  setCompleted,
} from "@/lib/storage";
import CardShell from "@/components/CardShell";
import IntuitionCard from "@/components/IntuitionCard";
import FormulaCard from "@/components/FormulaCard";
import InteractivePlotCard from "@/components/InteractivePlotCard";
import QuizCard from "@/components/QuizCard";

interface SwipeDeckProps {
  slug: string;
  deck: Deck;
  /** When true, quiz answers are tracked only for this session (not persisted). */
  ephemeral?: boolean;
}

function renderCard(card: Card, deckId: string, onAnswered: (cardId: string, optionId: string) => void, ephemeral: boolean) {
  switch (card.type) {
    case "intuition":
      return <IntuitionCard key={card.id} card={card} />;
    case "formula":
      return <FormulaCard key={card.id} card={card} />;
    case "interactive":
      return <InteractivePlotCard key={card.id} card={card} />;
    case "quiz":
      return (
        <QuizCard
          key={card.id}
          deckId={deckId}
          card={card}
          onAnswered={onAnswered}
          ephemeral={ephemeral}
        />
      );
    default:
      return null;
  }
}

export default function SwipeDeck({ slug, deck, ephemeral = false }: SwipeDeckProps) {
  const { cards } = deck;
  const total = cards.length;
  const router = useRouter();

  // Always start on slide index 0 (Card 1 of 10) — never restore a stale
  // lastViewed index from localStorage.
  const [navIndex, setNavIndex] = useState<number>(0);
  const navIndexRef = useRef<number>(0);
  const cardIndex = navIndex;
  const card = cards[cardIndex];

  const setIndex = useCallback((next: number) => {
    navIndexRef.current = next;
    setNavIndex(next);
  }, []);

  const handleDone = useCallback(() => {
    const current = cards[navIndexRef.current];
    if (current) setCompleted(slug, current.id, true);
    router.push("/explore");
  }, [router, slug, cards]);

  // Read saved completion progress from localStorage only after mount so the
  // initial server/client render matches (both start at 0% complete).
  const [mounted, setMounted] = useState<boolean>(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  // Quiz version counter: incremented whenever a quiz is answered so that
  // maxAllowedIndex can be recomputed and the next card unlocked.
  const [quizVersion, setQuizVersion] = useState(0);

  // Track quiz answers for ephemeral sessions only (not persisted to localStorage).
  const [sessionAnswers, setSessionAnswers] = useState<Record<string, string>>({});

  // Determine how far the user may advance. Before mount, default to 0 if the
  // first card is a quiz (unanswered), otherwise total - 1. After mount, find
  // the first unanswered quiz card and gate there; otherwise allow the last
  // card. Recompute whenever quizVersion changes (i.e., when a quiz is answered).
  const { maxAllowedIndex, isCurrentCardBlocked } = useMemo(() => {
    if (!mounted) {
      const firstQuizIndex = cards.findIndex((c) => c.type === "quiz");
      return {
        maxAllowedIndex: firstQuizIndex >= 0 ? firstQuizIndex : total - 1,
        isCurrentCardBlocked: false,
      };
    }
    const firstUnansweredQuiz = cards.findIndex(
      (c) =>
        c.type === "quiz" &&
        !(ephemeral ? sessionAnswers[c.id] : getQuizAnswer(slug, c.id))
    );
    const maxAllowed =
      firstUnansweredQuiz >= 0 ? firstUnansweredQuiz : total - 1;
    const isCurrentBlocked =
      card.type === "quiz" &&
      !(ephemeral ? sessionAnswers[card.id] : getQuizAnswer(slug, card.id));
    return { maxAllowedIndex: maxAllowed, isCurrentCardBlocked: isCurrentBlocked };
  }, [quizVersion, mounted, cards, total, slug, card, ephemeral, sessionAnswers]);

  const progress = mounted ? deckProgress(slug, total).percent : 0;
  const done = mounted ? deckProgress(slug, total).done : 0;

  const handleReset = useCallback(() => {
    resetDeckProgress(slug);
    setIndex(0);
    setQuizVersion((v) => v + 1);
  }, [slug, setIndex, setQuizVersion]);

  // Quiz answer handler: persists to localStorage (normal mode) or session state (ephemeral mode).
  // A quiz counts as complete as soon as it is answered.
  const onAnswered = useCallback(
    (cardId: string, optionId: string) => {
      if (ephemeral) {
        setSessionAnswers((prev) => ({ ...prev, [cardId]: optionId }));
      }
      setCompleted(slug, cardId, true);
      setQuizVersion((v) => v + 1);
    },
    [ephemeral, slug, setSessionAnswers, setQuizVersion]
  );

  // Ignore rapid duplicate button presses within ~150ms so double-clicks
  // never skip a slide.
  const lastNavTimeRef = useRef<number>(0);

  const goPrev = useCallback(() => {
    const now = Date.now();
    if (now - lastNavTimeRef.current < 150) return;
    lastNavTimeRef.current = now;
    setIndex(Math.max(0, navIndexRef.current - 1));
  }, [setIndex]);

  const goNext = useCallback(() => {
    const now = Date.now();
    if (now - lastNavTimeRef.current < 150) return;
    lastNavTimeRef.current = now;
    const from = navIndexRef.current;
    const to = Math.min(maxAllowedIndex, from + 1);
    if (to > from) {
      setCompleted(slug, cards[from].id, true);
      setIndex(to);
    }
  }, [maxAllowedIndex, cards, setIndex, slug]);

  const goTo = useCallback(
    (next: number) => {
      const now = Date.now();
      if (now - lastNavTimeRef.current < 150) return;
      lastNavTimeRef.current = now;
      const from = navIndexRef.current;
      const target = Math.max(0, Math.min(maxAllowedIndex, next));
      if (target > from) {
        setCompleted(slug, cards[from].id, true);
      }
      setIndex(target);
    },
    [maxAllowedIndex, cards, setIndex, slug]
  );

  // Remember the last viewed card, but only mark cards complete when the user
  // actually moves past them (handled in navigation/answer handlers).
  useEffect(() => {
    setLastViewed(slug, card.id);
  }, [slug, card.id]);

  const goJump = useCallback((i: number) => goTo(i), [goTo]);

  if (!card) {
    notFound();
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-zinc-50 dark:bg-black">
      <CardShell
        index={cardIndex}
        total={total}
        progress={progress}
        shortLabel={deck.shortLabel}
        shortUrl={deck.shortUrl}
        maxAllowedIndex={maxAllowedIndex}
        isCurrentCardBlocked={isCurrentCardBlocked}
        onPrev={goPrev}
        onNext={goNext}
        onJump={goJump}
        onDone={handleDone}
        {...(ephemeral ? {} : { onReset: handleReset })}
      >
        {cards.map((c) =>
          renderCard(c, slug, onAnswered, ephemeral)
        )}
      </CardShell>
      <div className="text-[0.7rem] text-zinc-400 dark:text-zinc-500 text-center mx-auto mt-2">
        {done} / {total} cards complete
      </div>
    </div>
  );
}
