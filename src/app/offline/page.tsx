import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Offline — Math in Motion",
};

export default function OfflinePage() {
  return (
    <main className="min-h-[100dvh] flex flex-col items-center justify-center bg-zinc-50 dark:bg-black px-6 py-10 text-center text-zinc-900 dark:text-zinc-100">
      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900 text-2xl mb-4">
        📡
      </div>
      <h1 className="text-2xl font-bold tracking-tight">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        This page isn&apos;t available offline yet. Open Explore or a deck
        you&apos;ve already visited to keep learning.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/explore"
          className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-teal-600 bg-teal-50/60 text-teal-700 font-medium text-sm hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300"
        >
          Explore decks
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-medium text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          Start a lesson
        </Link>
      </div>
    </main>
  );
}
