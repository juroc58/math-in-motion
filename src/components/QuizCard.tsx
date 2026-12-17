"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { QuizCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LS_PREFIX, getQuizAnswer, setQuizAnswer } from "@/lib/storage";
import ManimMedia from "@/components/ManimMedia";

interface QuizCardProps {
  deckId: string;
  card: QuizCard;
  /** Called when the user answers this quiz card. */
  onAnswered?: (cardId: string, optionId: string) => void;
  /** When true, ignores persisted answers and does not persist new answers. */
  ephemeral?: boolean;
}

// Cached immutable server snapshot (primitive) so getServerSnapshot returns
// the same value every call — avoids the "result of getServerSnapshot should
// be cached to avoid an infinite loop" error from useSyncExternalStore.
const quizServerSnapshot: string | undefined = undefined;

export default function QuizCard({ deckId, card, onAnswered, ephemeral = false }: QuizCardProps) {
  // Persisted quiz answer read from localStorage after mount only. Initial
  // render is deterministic and unanswered — matches SSR exactly.
  // Returns a primitive (string | undefined) so React's Object.is equality
  // check doesn't see a new object reference on every call.
  // When ephemeral, always return undefined (never read persisted answer).
  const restoredSelectedId: string | undefined = useSyncExternalStore(
    useCallback((onStoreChange) => {
      const handleStorage = (e: StorageEvent) => {
        if (e.key && e.key.startsWith(`${LS_PREFIX}:`)) onStoreChange();
      };
      window.addEventListener("storage", handleStorage);
      return () => window.removeEventListener("storage", handleStorage);
    }, []),
    () => (ephemeral ? undefined : getQuizAnswer(deckId, card.id)),
    () => quizServerSnapshot
  );

  // Local state for immediate UI feedback on user tap (event handler, not
  // inside an effect body — safe to call setState here).
  const [userSelectedId, setUserSelectedId] = useState<string | undefined>(
    undefined
  );

  // Displayed answer: user tap takes precedence over restored persisted value.
  const selectedId = ephemeral ? userSelectedId : (userSelectedId ?? restoredSelectedId);
  const isCorrect = selectedId === card.correctId;
  const alreadyAnswered = selectedId !== undefined;
  const showFeedback = alreadyAnswered;

  const handleSelect = useCallback(
    (id: string) => {
      setUserSelectedId(id);
      if (!ephemeral) {
        setQuizAnswer(deckId, card.id, id);
      }
      onAnswered?.(card.id, id);
    },
    [deckId, card.id, ephemeral, onAnswered]
  );

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-4 text-zinc-900 dark:text-zinc-100">
      <div className="flex items-start gap-3">
        <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-400 text-sm font-semibold">
          ❓
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold tracking-tight">{card.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {card.question}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {card.options.map((opt) => {
          const selected = selectedId === opt.id;
          const correct = opt.id === card.correctId;
          const showResult = showFeedback && selected;
          const isWrong = showResult && selected && !correct;

          return (
            <button
              key={opt.id}
              onClick={() => handleSelect(opt.id)}
              disabled={alreadyAnswered}
              aria-pressed={selected}
              className={cn(
                "flex items-center justify-between w-full px-4 py-3 rounded-xl border text-left transition-colors",
                alreadyAnswered
                  ? correct
                    ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-900/20 text-emerald-900 dark:text-emerald-200"
                    : isWrong
                      ? "border-rose-500 bg-rose-50/60 dark:bg-rose-900/20 text-rose-900 dark:text-rose-200"
                      : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              )}
            >
              <span className={cn("font-medium", selected && "font-semibold")}>
                {opt.text}
              </span>
              {showResult && selected ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  {correct ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  )}
                </svg>
              ) : null}
            </button>
          );
        })}
      </div>

      {showFeedback && selectedId !== undefined && (
        <div
          className={cn(
            "mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 rounded-lg p-3",
            isCorrect
              ? "bg-emerald-50/60 dark:bg-emerald-900/10 border-emerald-200/50 dark:border-emerald-900/30"
              : "bg-rose-50/60 dark:bg-rose-900/10 border-rose-200/50 dark:border-rose-900/30"
          )}
        >
          <div className="flex items-start gap-2 mb-1">
            <span className={cn("font-semibold", isCorrect ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>
              {isCorrect ? "Correct!" : "Not quite."}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {card.explanation}
          </p>
        </div>
      )}

      {card.mediaUrl && (
        <div className="mt-4">
          <ManimMedia
            mediaUrl={card.mediaUrl}
            mediaType={card.mediaType}
            mediaAlt={card.mediaAlt}
          />
        </div>
      )}
    </div>
  );
}
