"use client";

import katex from "katex";
import type { FormulaCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import ManimMedia from "@/components/ManimMedia";

interface FormulaCardProps {
  card: FormulaCard;
}

export default function FormulaCard({ card }: FormulaCardProps) {
  const html = katex.renderToString(card.equation, {
    displayMode: true,
    throwOnError: false,
  });

  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-4 text-zinc-900 dark:text-zinc-100">
      <div className="flex items-start gap-3">
        <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 text-sm font-semibold">
          ∑
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold tracking-tight">{card.title}</h2>
        </div>
      </div>

      {/* Equation: block math in a horizontally-scrollable container so narrow
          mobile screens never overflow the page. Rendered server-side via
          katex.renderToString so there is no hydration mismatch. */}
      <div className="mt-2 overflow-x-auto rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3">
        <div
          className={cn("text-sm sm:text-base sm:leading-7 max-w-full katex")}
          dangerouslySetInnerHTML={{ __html: html }}
        ></div>
      </div>

      <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
          Variables
        </h3>
        <div className="grid gap-1.5 text-sm">
          {card.variables.map((v) => {
            const symbolHtml = katex.renderToString(v.symbol, {
              displayMode: false,
              throwOnError: false,
            }) || v.symbol;
            return (
              <div key={v.symbol} className="flex items-baseline gap-2">
                <span
                  className="font-mono text-indigo-600 dark:text-indigo-400 text-xs"
                  dangerouslySetInnerHTML={{ __html: symbolHtml }}
                ></span>
                <span className="text-zinc-600 dark:text-zinc-400">{v.meaning}</span>
              </div>
            );
          })}
        </div>
      </div>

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
