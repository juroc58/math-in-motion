"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface CardShellProps {
  /** All rendered card slides (one per card in the deck). */
  children: React.ReactNode;
  /** Current card index (0-based). */
  index: number;
  /** Total number of cards. */
  total: number;
  /** Completion percent (0-100). */
  progress: number;
  /** Optional short-link label + url (deck-level). */
  shortLabel?: string;
  shortUrl?: string;
  /** Navigation handlers. */
  onPrev: () => void;
  onNext: () => void;
  /** Jump to a specific index. */
  onJump: (index: number) => void;
  /** Called when "Done" is tapped on the final card. */
  onDone?: () => void;
  /** Maximum card index the user may advance to (inclusive). Defaults to total - 1. */
  maxAllowedIndex?: number;
  /** True when the current card is an unanswered quiz. */
  isCurrentCardBlocked?: boolean;
  /** Called when "Reset" is tapped to reset deck progress. */
  onReset?: () => void;
}

export default function CardShell({
  children,
  index,
  total,
  progress,
  shortLabel,
  shortUrl,
  onPrev,
  onNext,
  onJump,
  onDone,
  maxAllowedIndex = total - 1,
  isCurrentCardBlocked,
  onReset,
}: CardShellProps) {
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const cardNumber = index + 1;
  const maxAllowedIndexProp = maxAllowedIndex ?? total - 1;
  const isBlocked =
    Boolean(isCurrentCardBlocked) ||
    (index >= maxAllowedIndexProp && maxAllowedIndexProp < total - 1);
  const viewportRef = useRef<HTMLElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const touchRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    startedAtTop: boolean;
    startedAtBottom: boolean;
  } | null>(null);
  const wheelAccumRef = useRef(0);
  const wheelLockedRef = useRef(false);
  const wheelResetTimerRef = useRef<number | null>(null);
  const wheelLockTimerRef = useRef<number | null>(null);

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setReduceMotion(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Reset the active slide's internal scroll when it becomes active.
  useEffect(() => {
    const slide = slideRefs.current[index];
    if (slide) slide.scrollTop = 0;
  }, [index]);

  // Clean up wheel timers on unmount.
  useEffect(() => {
    return () => {
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      if (wheelLockTimerRef.current !== null) {
        window.clearTimeout(wheelLockTimerRef.current);
      }
    };
  }, []);

  // Touch swipe paging on the viewport element.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, select, textarea, [data-no-swipe]")
      ) {
        touchRef.current = null;
        return;
      }
      const touch = e.touches[0];
      if (!touch) return;
      const slide = slideRefs.current[index];
      const scrollTop = slide?.scrollTop ?? 0;
      const clientHeight = slide?.clientHeight ?? 0;
      const scrollHeight = slide?.scrollHeight ?? 0;
      touchRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        startedAtTop: scrollTop <= 2,
        startedAtBottom: scrollTop + clientHeight >= scrollHeight - 2,
      };
    };

    const onTouchEnd = (e: TouchEvent) => {
      const start = touchRef.current;
      touchRef.current = null;
      if (!start) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dy = start.startY - touch.clientY;
      const dx = start.startX - touch.clientX;
      if (Math.abs(dx) > Math.abs(dy)) return;
      const dt = Math.max(1, Date.now() - start.startTime);
      const absDy = Math.abs(dy);
      if (absDy < 20) return;
      if (absDy < 50 && absDy / dt < 0.5) return;
      const slide = slideRefs.current[index];
      if (!slide) return;
      if (dy > 0) {
        const atBottomNow =
          slide.scrollTop + slide.clientHeight >= slide.scrollHeight - 2;
        if (!start.startedAtBottom || !atBottomNow) return;
        if (index >= maxAllowedIndexProp) return;
        onNext();
      } else if (dy < 0) {
        const atTopNow = slide.scrollTop <= 2;
        if (!start.startedAtTop || !atTopNow) return;
        if (index <= 0) return;
        onPrev();
      }
    };

    const onTouchCancel = () => {
      touchRef.current = null;
    };

    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchend", onTouchEnd, { passive: true });
    viewport.addEventListener("touchcancel", onTouchCancel, { passive: true });
    return () => {
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("touchcancel", onTouchCancel);
      touchRef.current = null;
    };
  }, [index, maxAllowedIndexProp, onNext, onPrev]);

  // Mouse wheel / trackpad paging on the viewport element.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const lockWheel = () => {
      wheelLockedRef.current = true;
      if (wheelLockTimerRef.current !== null) {
        window.clearTimeout(wheelLockTimerRef.current);
      }
      wheelLockTimerRef.current = window.setTimeout(() => {
        wheelLockedRef.current = false;
        wheelLockTimerRef.current = null;
        wheelAccumRef.current = 0;
      }, 500);
    };

    const onWheel = (e: WheelEvent) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, select, textarea, [data-no-swipe]")
      ) {
        return;
      }
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
        wheelResetTimerRef.current = null;
      }, 150);
      if (wheelLockedRef.current) {
        wheelAccumRef.current = 0;
        return;
      }
      if (e.deltaY === 0) return;
      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) < 40) return;
      const direction = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      const slide = slideRefs.current[index];
      if (!slide) return;
      if (direction > 0) {
        if (slide.scrollTop + slide.clientHeight < slide.scrollHeight - 2) {
          return;
        }
        if (index >= maxAllowedIndexProp) return;
        lockWheel();
        onNext();
      } else {
        if (slide.scrollTop > 2) return;
        if (index <= 0) return;
        lockWheel();
        onPrev();
      }
    };

    viewport.addEventListener("wheel", onWheel, { passive: true });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [index, maxAllowedIndexProp, onNext, onPrev]);

  // Keyboard paging.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, select, textarea")
      ) {
        return;
      }
      if (
        target instanceof Element &&
        target.closest("button, a") &&
        (e.key === " " || e.code === "Space" || e.key === "Enter")
      ) {
        return;
      }
      const nextKey =
        e.key === "ArrowDown" ||
        e.key === "PageDown" ||
        e.key === " " ||
        e.code === "Space";
      const prevKey = e.key === "ArrowUp" || e.key === "PageUp";
      if (!nextKey && !prevKey) return;
      e.preventDefault();
      if (nextKey) onNext();
      else onPrev();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onNext, onPrev]);

  return (
    <section className="flex flex-col h-full w-full relative">
      {/* Top bar: progress + counter + short link */}
      <div className="flex flex-col w-full px-4 sm:px-6 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onPrev}
            disabled={isFirst}
            suppressHydrationWarning
            aria-label="Previous card"
            className={cn(
              "touch-manipulation inline-flex items-center justify-center w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 disabled:opacity-40 disabled:pointer-events-none transition-colors",
              isFirst && "ml-2"
            )}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex-1 flex flex-col items-center gap-1">
            <div className="text-[0.75rem] font-medium text-zinc-400 dark:text-zinc-500 tracking-wider uppercase">
              Card {cardNumber} of {total}
            </div>
            <div className="w-full h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
            <div className="text-[0.65rem] font-semibold text-zinc-500 dark:text-zinc-400">
              {progress}% complete
            </div>
          </div>

          {shortUrl && shortLabel ? (
            <div className="flex items-center gap-2">
              <Link
                href="/explore"
                className="text-[0.7rem] text-teal-600 dark:text-teal-400 font-medium underline underline-offset-4 hover:text-teal-500 dark:hover:text-teal-300"
                aria-label="Browse all decks"
              >
                Explore
              </Link>
              {onReset && (
                <button
                  onClick={onReset}
                  className={cn(
                    "touch-manipulation inline-flex items-center justify-center px-2.5 h-8 rounded-full text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  )}
                >
                  Reset
                </button>
              )}
              <a
                href={shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={shortLabel}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.22l-3.024-4.25H5.216l4.992-8.03H4.416L.8 20.25h3.271l6.364-10.234 6.363 10.234h3.271l7.627-18h-3.308z" />
                </svg>
              </a>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/explore"
                className="text-[0.7rem] text-teal-600 dark:text-teal-400 font-medium underline underline-offset-4 hover:text-teal-500 dark:hover:text-teal-300"
                aria-label="Browse all decks"
              >
                Explore
              </Link>
              {onReset && (
                <button
                  onClick={onReset}
                  className={cn(
                    "touch-manipulation inline-flex items-center justify-center px-2.5 h-8 rounded-full text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  )}
                >
                  Reset
                </button>
              )}
              <button
                onClick={isLast ? onDone : onNext}
                disabled={isBlocked}
                aria-label={isBlocked ? "Answer to continue" : isLast ? "Finish" : "Next card"}
                className={cn(
                  "touch-manipulation inline-flex items-center justify-center w-10 h-10 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 disabled:opacity-40 disabled:pointer-events-none transition-colors",
                  isBlocked
                    ? "border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 pointer-events-none"
                    : isLast
                      ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                      : "border-teal-600 dark:border-teal-400 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/[.2]"
                )}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card body: deterministic paging driven by the active index. Each slide
          is viewport-height and scrolls internally when its content is taller. */}
      <main
        ref={viewportRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden"
      >
        <div
          className="h-full w-full will-change-transform"
          style={{
            transform: `translate3d(0, ${-index * 100}%, 0)`,
            transition: reduceMotion
              ? "none"
              : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {React.Children.toArray(children)
            .slice(0, maxAllowedIndex + 1)
            .map((child, i) => (
              <div
                key={`slide-${i}`}
                ref={(el) => {
                  slideRefs.current[i] = el;
                }}
                className="h-full w-full overflow-y-auto overscroll-contain no-scrollbar"
                data-slide
                aria-hidden={i !== index}
                inert={i !== index}
              >
                <div className="max-w-xl mx-auto w-full py-4 sm:py-5 px-4 sm:px-6">{child}</div>
              </div>
            ))}
        </div>
      </main>

      {/* Bottom quick nav (always accessible on mobile) */}
      <div className="flex items-center justify-between w-full px-4 sm:px-6 pt-3 pb-2 border-t border-zinc-100 dark:border-zinc-800 bg-white/80 dark:bg-black/[.4] backdrop-blur shrink-0">
        <button
          onClick={onPrev}
          disabled={isFirst}
          suppressHydrationWarning
          className={cn(
            "touch-manipulation text-sm font-medium px-3 py-1.5 rounded-full border transition-colors",
            isFirst
              ? "border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 pointer-events-none"
              : "border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/[.2]"
          )}
        >
          {isFirst ? "Start" : "Prev"}
        </button>
        <button
          onClick={isLast ? onDone : onNext}
          disabled={isBlocked}
          className={cn(
            "touch-manipulation text-sm font-medium px-3 py-1.5 rounded-full border transition-colors",
            isBlocked
              ? "border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 pointer-events-none"
              : isLast
                ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950"
                : "border-teal-600 dark:border-teal-400 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/[.2]"
          )}
        >
          {isBlocked ? "Answer to continue" : isLast ? "Done" : "Next"}
        </button>
      </div>

      {/* Jump dots */}
      <div className="flex w-full justify-center gap-1 px-4 sm:px-6 pt-1 pb-4 shrink-0">
        {Array.from({ length: total }).map((_, i) => (
          <button
            key={i}
            onClick={() => onJump(i)}
            disabled={i > maxAllowedIndexProp}
            aria-label={`Go to card ${i + 1}`}
            className={cn(
              "w-2 h-2 rounded-full transition-colors",
              i > maxAllowedIndexProp
                ? "bg-zinc-200 dark:bg-zinc-800 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 pointer-events-none"
                : i === index
                  ? "bg-teal-600 dark:bg-teal-400"
                  : "bg-zinc-300 dark:bg-zinc-700"
            )}
          />
        ))}
      </div>
    </section>
  );
}
