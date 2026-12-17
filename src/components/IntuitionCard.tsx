"use client";

import type { IntuitionCard } from "@/lib/types";
import ManimMedia from "@/components/ManimMedia";

interface IntuitionCardProps {
  card: IntuitionCard;
}

export default function IntuitionCard({ card }: IntuitionCardProps) {
  return (
    <div className="max-w-xl mx-auto w-full flex flex-col gap-4 text-zinc-900 dark:text-zinc-100">
      <div className="flex items-start gap-3">
        <div className="flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 text-sm font-semibold">
          💡
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold tracking-tight">{card.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {card.hook}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
          Takeaway
        </h3>
        <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 italic">
          {card.takeaway}
        </p>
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
